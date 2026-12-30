// Curbsy rain alerts. Free stuff sitting outside is worthless once it's soaked, so:
// - every outdoor listing shows when rain (or snow) is due,
// - its poster gets a heads-up a few hours before (at most once a day for a listing),
// - neighbors whose saved search matches get one "grab it before the rain" alert (one per listing, one per person a day).
//
// The forecast is the National Weather Service's free hourly one (US only, no key). It only ever gets a spot rounded
// to about a kilometer, never who posted or what. Runs from the database's cron (POST junk/tick).

import type { Ctx } from './handlers.ts';
import type { PlusDeps, PlusStore } from './junkPlus.ts';
import { MAX_ALERTS, isEarly, savedSearchWants } from './junkPlus.ts';
import type { JunkItem } from './junk.ts';

export type WetKind = 'rain' | 'snow';
/** The next rain or snow: when it starts, and that time on the clock where the item is ("6 PM"). */
export interface Wet { at: string; clock: string; kind: WetKind }

export interface JunkRain {
  itemId: string;
  checkedAt: string;
  wet: Wet | null;
}

export interface RainStore {
  /** Listings still up that may be outside, posted since `since` (newest first). */
  outdoorItems(since: string): Promise<JunkItem[]>;
  rainFor(itemIds: string[]): Promise<JunkRain[]>;
  saveRain(rows: JunkRain[]): Promise<void>;
  /** Marks this alert as sent for the listing; false when it already went out since `before` (two runs can't both send). */
  claimRainAlert(itemId: string, who: 'owner' | 'neighbors', at: string, before: string): Promise<boolean>;
  /** Marks that this person got a neighbor rain alert; false when they already had one since `before`. */
  claimRainTold(userId: string, at: string, before: string): Promise<boolean>;
}

export interface RainDeps {
  rain?: { store: RainStore; fetchJson: (url: string) => Promise<unknown> } | null;
}

const HOUR = 3_600_000;
/** A chance of rain or snow this high counts. */
export const WET_PERCENT = 50;
/** How far ahead a listing shows rain. */
export const SHOW_HOURS = 24;
/** Alerts go out when it's this close. In the evening they look further, so nobody wakes up to a soaked couch. */
export const LEAD_HOURS = 3;
export const EVENING_LEAD_HOURS = 12;
/** Each spot's forecast is looked up at most this often. */
export const RECHECK_MIN = 55;
/** A forecast older than this isn't shown. */
export const STALE_HOURS = 4;
/** Most spots looked up in one run (the rest wait for the next one, 5 minutes later). */
export const SPOTS_PER_RUN = 25;

const OUTSIDE_WORDS = /\b(curb|curbside|outside|outdoors?|driveway|lawn|yard|sidewalk|alley|street)\b/i;
/** Whether a listing is sitting outside: what the poster ticked, or the pickup note on posts from older apps. */
export function isOutside(i: Pick<JunkItem, 'outside' | 'handoff' | 'placeName' | 'pickup'>): boolean {
  if (i.handoff === 'meet' || i.placeName) return false;
  return i.outside ?? OUTSIDE_WORDS.test(i.pickup);
}

const obj = (v: unknown) => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
/** "2026-12-22T18:00:00-06:00" is 18 where the item is (the weather service writes local times). */
const localHour = (iso: string) => Number(iso.slice(11, 13));
const clockText = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

export interface Forecast { wet: Wet | null; wetNow: boolean; hour: number }

/** Reads the weather service's hourly forecast: the next wet hour, whether it's wet already, and the local hour now. */
export function readForecast(raw: unknown, nowMs: number): Forecast | null {
  const periods = obj(obj(raw).properties).periods;
  if (!Array.isArray(periods)) return null;
  const hours = periods.map(obj).filter((p) => typeof p.startTime === 'string' && Date.parse(p.startTime as string) + HOUR > nowMs);
  if (!hours.length) return null;
  const isWet = (p: Record<string, unknown>) => Number(obj(p.probabilityOfPrecipitation).value ?? 0) >= WET_PERCENT;
  const start = hours[0].startTime as string;
  const p = hours.find((h) => isWet(h) && Date.parse(h.startTime as string) - nowMs <= SHOW_HOURS * HOUR);
  const at = p ? p.startTime as string : '';
  return {
    hour: localHour(start),
    wetNow: isWet(hours[0]) && Date.parse(start) <= nowMs,
    wet: p ? {
      at: new Date(at).toISOString(), clock: clockText(localHour(at)),
      kind: /snow|flurr|sleet|ice|wintry|blizzard/i.test(String(p.shortForecast ?? '')) && !/rain|shower(?!.*snow)|storm/i.test(String(p.shortForecast ?? '').replace(/snow showers?/i, 'snow').replace(/snowstorm/i, 'snow')) ? 'snow' : 'rain',
    } : null,
  };
}

/** Whether to send alerts now: 8 AM to 9 PM where the item is, when it's about to get wet and isn't already. */
export function alertDue(f: Forecast, nowMs: number): boolean {
  if (!f.wet || f.wetNow || f.hour < 8 || f.hour >= 21) return false;
  const lead = Date.parse(f.wet.at) - nowMs;
  return lead > 0 && lead <= (f.hour >= 18 ? EVENING_LEAD_HOURS : LEAD_HOURS) * HOUR;
}

/** What a listing shows about rain (null: dry, not outside, or no fresh forecast). */
export function wetOut(item: JunkItem, r: JunkRain | undefined, now: Date): Wet | null {
  if (!r?.wet || !isOutside(item) || item.status === 'gone') return null;
  if (now.getTime() - Date.parse(r.checkedAt) > STALE_HOURS * HOUR) return null;
  return r.wet;
}

const spotKey = (i: Pick<JunkItem, 'lat' | 'lng'>) => `${i.lat.toFixed(2)},${i.lng.toFixed(2)}`;
/** The weather service's own address for a spot never changes, so it's looked up once. */
const gridUrls = new Map<string, string>();

async function forecastAt(spot: string, fetchJson: (url: string) => Promise<unknown>, nowMs: number): Promise<Forecast | null> {
  let url = gridUrls.get(spot);
  if (!url) {
    const found = obj(obj(await fetchJson(`https://api.weather.gov/points/${spot}`)).properties).forecastHourly;
    if (typeof found !== 'string' || !found.startsWith('https://api.weather.gov/')) return null;
    url = found;
    gridUrls.set(spot, url);
  }
  return readForecast(await fetchJson(url), nowMs);
}

const listed = (titles: string[]) => (titles.length === 1 ? `Your ${titles[0]} is` : `${titles.length} things you posted are`);

/** One pass over outdoor listings: refresh forecasts that are due, then tell posters and neighbors. */
export async function rainPass(
  ctx: Ctx, deps: PlusDeps & RainDeps, since: string, onTheWay: (itemId: string) => Promise<boolean>,
): Promise<{ checked: number; owners: number; neighbors: number }> {
  const out = { checked: 0, owners: 0, neighbors: 0 };
  if (!deps.rain) return out;
  const { store: rain, fetchJson } = deps.rain;
  const { push } = deps;
  const store: PlusStore = deps.store;
  const now = ctx.now();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const ago = (hours: number) => new Date(nowMs - hours * HOUR).toISOString();

  const items = (await rain.outdoorItems(since)).filter(isOutside);
  if (!items.length) return out;
  const known = new Map((await rain.rainFor(items.map((i) => i.id))).map((r) => [r.itemId, r]));
  const spots = new Map<string, JunkItem[]>();
  for (const i of items) spots.set(spotKey(i), [...(spots.get(spotKey(i)) ?? []), i]);
  const stillAhead = (w: Wet | null | undefined) => (w && Date.parse(w.at) > nowMs ? w : null);
  const checkedMs = (i: JunkItem) => Date.parse(known.get(i.id)?.checkedAt ?? '') || 0;
  const due = [...spots]
    .map(([spot, list]) => ({ spot, list, oldest: Math.min(...list.map(checkedMs)) }))
    .filter((s) => nowMs - s.oldest >= RECHECK_MIN * 60_000)
    .sort((a, b) => a.oldest - b.oldest)
    .slice(0, SPOTS_PER_RUN);

  const toOwner = new Map<string, { item: JunkItem; wet: Wet }[]>();
  for (const { spot, list } of due) {
    const f = await forecastAt(spot, fetchJson, nowMs).catch((error) => { ctx.log.warn('junk: forecast failed', error); return null; });
    // The service has short outages: keep what it said last time. A failed lookup counts as checked, so a spot the service doesn't cover isn't asked about every 5 minutes.
    await rain.saveRain(list.map((i) => ({ itemId: i.id, checkedAt: nowIso, wet: f ? f.wet : stillAhead(known.get(i.id)?.wet) })));
    out.checked += 1;
    if (!f?.wet || !push || !alertDue(f, nowMs)) continue;
    for (const item of list) {
      // Covered: the listing still shows the forecast, but there's nothing to warn anyone about.
      if (item.coveredAt) continue;
      // No phone to tell: nothing is marked as sent, so turning alerts on later still works.
      const phones = await store.pushTokens([item.ownerId]);
      if (phones.length && await rain.claimRainAlert(item.id, 'owner', nowIso, ago(20))) {
        toOwner.set(item.ownerId, [...(toOwner.get(item.ownerId) ?? []), { item, wet: f.wet }]);
      }
      out.neighbors += await tellNeighbors(item, f.wet);
    }
  }

  for (const [ownerId, list] of toOwner) {
    const { wet } = list[0];
    const phones = await store.pushTokens([ownerId]);
    const dead = await push!.send(phones.map((t) => ({ token: t.token, sandbox: t.sandbox })), {
      title: `${wet.kind === 'snow' ? 'Snow' : 'Rain'} expected around ${wet.clock}`,
      body: `${listed(list.map((x) => x.item.title))} still outside. Cover ${list.length === 1 ? 'it' : 'them'} up or bring ${list.length === 1 ? 'it' : 'them'} in.`,
      path: list.length === 1 ? `/junk/item/${list[0].item.id}` : '/junk/me',
    });
    if (dead.length) await store.dropPushTokens(dead);
    out.owners += 1;
  }
  return out;

  async function tellNeighbors(item: JunkItem, wet: Wet): Promise<number> {
    // Still up for grabs, nobody on the way, and past Plus members' early look.
    if (item.status !== 'available' || isEarly(item.createdAt, now)) return 0;
    if (await onTheWay(item.id)) return 0;
    const wanted = new Map<string, true>();
    for (const s of await store.savedSearchesNear(item.lat, item.lng)) if (savedSearchWants(s, item)) wanted.set(s.userId, true);
    if (!wanted.size) return 0;
    const ownerBlocked = new Set(await store.blocked(item.ownerId));
    const tokens = await store.pushTokens([...wanted.keys()].filter((u) => !ownerBlocked.has(u)).slice(0, MAX_ALERTS));
    const people: string[] = [];
    for (const userId of new Set(tokens.map((t) => t.userId))) {
      if (!(await store.blocked(userId)).includes(item.ownerId)) people.push(userId);
    }
    // Once per listing, ever.
    if (!people.length || !(await rain.claimRainAlert(item.id, 'neighbors', nowIso, '1970-01-01T00:00:00.000Z'))) return 0;
    let sent = 0;
    for (const userId of people) {
      if (!(await rain.claimRainTold(userId, nowIso, ago(20)))) continue;
      const dead = await push!.send(tokens.filter((t) => t.userId === userId).map((t) => ({ token: t.token, sandbox: t.sandbox })), {
        title: `Grab it before the ${wet.kind}: ${item.title}`,
        body: `It's free, it's outside, and ${wet.kind} is expected around ${wet.clock}.`,
        path: `/junk/item/${item.id}`,
      });
      if (dead.length) await store.dropPushTokens(dead);
      sent += 1;
    }
    return sent;
  }
}
