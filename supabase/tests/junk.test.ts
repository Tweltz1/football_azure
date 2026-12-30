// Junk App API against in-memory storage: `node --test supabase/tests/junk.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Ctx } from '../functions/_shared/handlers.ts';
import {
  cleanDetection, distanceKm, junkRoute, searchWords,
  type JunkDetection, type JunkDeps, type JunkItem, type JunkMessage, type JunkStore,
} from '../functions/_shared/junk.ts';
import type { JunkClaim } from '../functions/_shared/junkClaims.ts';
import { alertDue, isOutside, readForecast, type JunkRain } from '../functions/_shared/junkRain.ts';
import type { ChatHistoryRow } from '../functions/_shared/chatEdits.ts';
import type { JunkLabelFix, JunkReview, JunkWant } from '../functions/_shared/junk.ts';
import type { JunkPartner, JunkPlus, JunkSaved } from '../functions/_shared/junkPlus.ts';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const CARL = '33333333-3333-4333-8333-333333333333';
// Minneapolis, and a spot about 5 km north of it.
const HOME = { lat: 44.9778, lng: -93.265 };
const NORTH = { lat: 45.0228, lng: -93.265 };
const JPEG = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');

function world(detection: JunkDetection | null = null) {
  const items = new Map<string, JunkItem>();
  const messages: JunkMessage[] = [];
  const reports = new Set<string>();
  const reportLog: { reporterId: string; at: string }[] = [];
  const blocks = new Set<string>();
  const uploads: { userId: string; path: string; at: string }[] = [];
  const stored = new Set<string>();
  const deletedAccounts: string[] = [];
  const claims: JunkClaim[] = [];
  const reviews: JunkReview[] = [];
  let founders = 0;
  let filter: 'ok' | 'blocked' | 'down' | null = null;
  const checked: number[] = [];
  // Everyone in these tests agreed to the Terms already, unless a test says otherwise.
  const members = new Map<string, { termsAt: string | null; termsVersion?: number; bannedAt: string | null; joinedAt?: string | null; provider?: string | null }>(
    [ALICE, BOB, CARL].map((id) => [id, { termsAt: '2026-11-01T00:00:00Z', termsVersion: 2, bannedAt: null }]),
  );
  const feedback: { userId: string; body: string; createdAt: string; kind?: string; itemId?: string | null; aboutId?: string | null }[] = [];
  const wants: JunkWant[] = [];
  const labelFixes: JunkLabelFix[] = [];
  const devices = new Map<string, { banned: boolean; at: string }>();
  const phoneSends: { userId: string; hash: string; at: string }[] = [];
  const texted: { to: string; code: string }[] = [];
  let phoneOn = false;
  const isOpen = (c: JunkClaim) => c.status === 'active' || c.status === 'arrived';
  const plusRows: JunkPlus[] = [];
  const tips: { transactionId: string; userId: string; productId: string }[] = [];
  const saved: JunkSaved[] = [];
  const tokens: { userId: string; token: string; sandbox: boolean }[] = [];
  const partners: JunkPartner[] = [];
  const taps: { partnerId: string; userId: string | null; itemId: string | null }[] = [];
  const pushed: { tokens: string[]; title: string; body: string; path?: string }[] = [];
  const chatKept: ChatHistoryRow[] = [];
  const freeAlerts = new Map<string, string>();
  // Rain alerts: off until a test sets a forecast (hourly chance of rain from the current hour).
  let sky: ((nowMs: number) => unknown) | 'down' | null = null;
  const rainRows = new Map<string, JunkRain & { owner?: string; neighbors?: string }>();
  const rainTold = new Map<string, string>();
  const lookups: string[] = [];
  let clock = Date.parse('2026-11-08T15:00:00Z');
  let seq = 0;

  const store: JunkStore = {
    async getItem(id) { const r = items.get(id); return r ? clone(r) : null; },
    async putItem(item) { items.set(item.id, clone(item)); },
    async deleteItem(id) { items.delete(id); },
    async search(q) {
      return [...items.values()]
        .filter((i) => (i.status === 'available' || i.status === 'pending') && i.updatedAt >= q.since)
        .filter((i) => !q.category || i.category === q.category)
        .filter((i) => q.words.every((w) => i.searchText.includes(w)))
        .map((i) => ({ ...clone(i), km: distanceKm(q.lat, q.lng, i.lat, i.lng) }))
        .filter((i) => i.km <= q.km)
        .sort((a, b) => Number(a.status === 'pending') - Number(b.status === 'pending')
          || (q.sort === 'new' ? b.createdAt.localeCompare(a.createdAt) : 0) || a.km - b.km)
        .slice(0, q.limit);
    },
    async byOwner(ownerId) { return [...items.values()].filter((i) => i.ownerId === ownerId).map(clone); },
    async countItemsSince(ownerId, since) { return [...items.values()].filter((i) => i.ownerId === ownerId && i.createdAt >= since).length; },
    async addReport(r) { const k = `${r.itemId}/${r.reporterId}`; if (reports.has(k)) return false; reports.add(k); reportLog.push({ reporterId: r.reporterId, at: r.createdAt }); return true; },
    async reportersOf(itemId) { return [...reports].filter((k) => k.startsWith(`${itemId}/`)).map((k) => k.split('/')[1]); },
    async countReportsSince(reporterId, since) { return reportLog.filter((r) => r.reporterId === reporterId && r.at >= since).length; },
    async block(userId, blockedId) { blocks.add(`${userId}/${blockedId}`); },
    async blocked(userId) { return [...blocks].filter((k) => k.startsWith(`${userId}/`)).map((k) => k.split('/')[1]); },
    async addMessage(m) { messages.push(clone(m)); },
    async updateMessage(m) { const i = messages.findIndex((x) => x.id === m.id); if (i >= 0) messages[i] = clone(m); },
    async messagesFor(userId, limit) {
      return messages.filter((m) => m.fromId === userId || m.toId === userId).slice().reverse().slice(0, limit).map(clone);
    },
    async markRead(userId, itemId, otherId, at) {
      messages.forEach((m) => { if (m.toId === userId && m.itemId === itemId && m.fromId === otherId && !m.readAt) m.readAt = at; });
    },
    async countUploadsSince(userId, since) { return uploads.filter((u) => u.userId === userId && u.at >= since).length; },
    async logUpload(userId, path, at) { uploads.push({ userId, path, at }); },
    async insertClaim(c) {
      if (claims.some((x) => isOpen(x) && ((x.itemId === c.itemId && !x.shared && !c.shared) || x.claimerId === c.claimerId))) return false;
      claims.push(clone(c));
      return true;
    },
    async updateClaim(c) { const k = claims.findIndex((x) => x.id === c.id); if (k >= 0) claims[k] = clone(c); },
    async openClaimsForItems(ids) { return claims.filter((x) => ids.includes(x.itemId) && isOpen(x)).map(clone); },
    async latestClaimForUser(userId) {
      const mine = claims.filter((x) => x.claimerId === userId);
      return mine.length ? clone(mine[mine.length - 1]) : null;
    },
    async countClaimsSince(userId, since) { return claims.filter((x) => x.claimerId === userId && x.createdAt >= since).length; },
    async lastEndedClaim(userId, itemId) {
      const ended = claims.filter((x) => x.claimerId === userId && x.itemId === itemId && x.endedAt);
      return ended.length ? clone(ended[ended.length - 1]) : null;
    },
    async deleteUserData(userId) {
      for (let k = claims.length - 1; k >= 0; k--) if (claims[k].claimerId === userId || claims[k].ownerId === userId) claims.splice(k, 1);
      for (let k = reviews.length - 1; k >= 0; k--) if (reviews[k].reviewerId === userId || reviews[k].subjectId === userId) reviews.splice(k, 1);
      const paths = [...uploads.filter((u) => u.userId === userId).map((u) => u.path)];
      for (const [id, i] of items) if (i.ownerId === userId) items.delete(id);
      for (let k = messages.length - 1; k >= 0; k--) if (messages[k].fromId === userId || messages[k].toId === userId) messages.splice(k, 1);
      for (let k = labelFixes.length - 1; k >= 0; k--) if (labelFixes[k].userId === userId) labelFixes.splice(k, 1);
      return paths;
    },
    // Members set up in a test agreed to the current Terms unless the test says otherwise.
    async member(userId) { const m = members.get(userId); return m ? { termsVersion: 2, ...clone(m) } : null; },
    async acceptTerms(userId, at, version) { members.set(userId, { bannedAt: null, ...members.get(userId), termsAt: at, termsVersion: version }); },
    async setName(userId, name) { members.set(userId, { termsAt: null, bannedAt: null, ...members.get(userId), name } as never); },
    async seeDevice(userId, deviceId, at, since) {
      devices.set(`${deviceId}/${userId}`, { banned: devices.get(`${deviceId}/${userId}`)?.banned ?? false, at });
      const rows = [...devices].filter(([k]) => k.startsWith(`${deviceId}/`));
      return { banned: rows.some(([, v]) => v.banned), accounts: rows.filter(([, v]) => v.at >= since).length };
    },
    async finishedPickups(userId) {
      return claims.filter((c) => c.status === 'picked_up' && (c.claimerId === userId || c.ownerId === userId)).reverse().map(clone);
    },
    async addReview(r) {
      if (reviews.some((x) => x.claimId === r.claimId && x.reviewerId === r.reviewerId)) return false;
      reviews.push(clone(r));
      return true;
    },
    async reviewedClaims(reviewerId) { return reviews.filter((r) => r.reviewerId === reviewerId).map((r) => r.claimId); },
    async reviewsBy(reviewerId) { return reviews.filter((r) => r.reviewerId === reviewerId).map((r) => ({ claimId: r.claimId, stars: r.stars })); },
    async rateSkipped(claimId, reviewerId, stars, at) {
      const r = reviews.find((x) => x.claimId === claimId && x.reviewerId === reviewerId && x.stars === 0);
      if (!r) return false;
      r.stars = stars; r.createdAt = at;
      return true;
    },
    async reviewsAbout(subjectId) {
      return reviews.filter((r) => r.subjectId === subjectId && r.stars > 0).reverse().map((r) => ({ reviewerId: r.reviewerId, stars: r.stars }));
    },
    async devicesOf(userId) { return [...devices.keys()].filter((k) => k.endsWith(`/${userId}`)).map((k) => k.split('/')[0]); },
    async countPhoneSendsSince(q, since) {
      return phoneSends.filter((x) => x.at >= since && (!q.userId || x.userId === q.userId) && (!q.phoneHash || x.hash === q.phoneHash)).length;
    },
    async logPhoneSend(userId, hash, at) { phoneSends.push({ userId, hash, at }); },
    async phoneOwners(hash) {
      return [...members].filter(([, m]) => (m as { phoneHash?: string }).phoneHash === hash).map(([userId, m]) => ({ userId, banned: !!m.bannedAt }));
    },
    async setPhone(userId, phoneHash, phoneTail, phoneAt) { members.set(userId, { termsAt: null, bannedAt: null, ...members.get(userId), phoneHash, phoneTail, phoneAt } as never); },
    async claimFounder(userId, slots) {
      const m = members.get(userId) as { founderNo?: number | null; bannedAt: string | null } | undefined;
      if (m?.founderNo) return m.founderNo;
      if (founders >= slots || m?.bannedAt) return null;
      founders += 1;
      members.set(userId, { termsAt: null, bannedAt: null, ...members.get(userId), founderNo: founders } as never);
      return founders;
    },
    async touchMember(userId, joinedAt, provider) { members.set(userId, { termsAt: null, bannedAt: null, ...members.get(userId), joinedAt, provider } as never); },
    async addFeedback(f) { feedback.push({ userId: f.userId, body: f.body, createdAt: f.createdAt, kind: f.kind ?? 'contact', itemId: f.itemId ?? null, aboutId: f.aboutId ?? null }); },
    async countFeedbackSince(userId, since) { return feedback.filter((f) => f.userId === userId && f.createdAt >= since).length; },
    async myFeedback(userId) { return feedback.filter((f) => f.userId === userId).map((f, i) => ({ id: String(i), body: f.body, kind: f.kind ?? 'contact', createdAt: f.createdAt, reply: null, repliedAt: null })); },
    async addWant(w) { wants.push(w); },
    async getWant(id) { return wants.find((w) => w.id === id) ?? null; },
    async wantsNear(lat, lng, km, limit) { return wants.filter((w) => w.status === 'open').map((w) => ({ ...w, km: distanceKm(lat, lng, w.lat, w.lng) })).filter((w) => w.km <= km).slice(0, limit); },
    async closeWant(id) { const w = wants.find((x) => x.id === id); if (w) w.status = 'closed'; },
    async openWantsOf(ownerId, since) { return wants.filter((w) => w.ownerId === ownerId && w.status === 'open' && w.createdAt >= since).reverse(); },
    async countWantsSince(ownerId, since) { return wants.filter((w) => w.ownerId === ownerId && w.createdAt >= since).length; },
    async addLabelFix(f) { labelFixes.push(clone(f)); },
    async countLabelFixesSince(userId, since) { return labelFixes.filter((f) => f.userId === userId && f.createdAt >= since).length; },
    async plusRows(userId) { return plusRows.filter((r) => r.userId === userId).map(clone); },
    async savePlus(row) {
      const k = plusRows.findIndex((r) => r.originalTransactionId === row.originalTransactionId);
      if (k >= 0 && plusRows[k].userId !== row.userId) return 'taken';
      if (k >= 0) plusRows[k] = clone(row); else plusRows.push(clone(row));
      return 'ok';
    },
    async addTip(t) { if (tips.some((x) => x.transactionId === t.transactionId)) return false; tips.push(clone(t)); return true; },
    async countTips(userId) { return tips.filter((t) => t.userId === userId).length; },
    async savedSearches(userId) { return saved.filter((s) => s.userId === userId).map(clone); },
    async addSavedSearch(s) { saved.push(clone(s)); },
    async deleteSavedSearch(userId, id) { const k = saved.findIndex((s) => s.userId === userId && s.id === id); if (k >= 0) saved.splice(k, 1); },
    async seeSavedSearch(userId, id, at) { saved.forEach((s) => { if (s.userId === userId && s.id === id) s.seenAt = at; }); },
    async savedSearchesNear() { return saved.map(clone); },
    async savePushToken(userId, token, sandbox) { const k = tokens.findIndex((t) => t.token === token); if (k >= 0) tokens.splice(k, 1); tokens.push({ userId, token, sandbox }); },
    async removePushToken(userId, token) { const k = tokens.findIndex((t) => t.token === token && t.userId === userId); if (k >= 0) tokens.splice(k, 1); },
    async pushTokens(userIds) { return tokens.filter((t) => userIds.includes(t.userId)).map(clone); },
    async dropPushTokens(list) { for (let k = tokens.length - 1; k >= 0; k--) if (list.includes(tokens[k].token)) tokens.splice(k, 1); },
    async partnersNear(kind) { return partners.filter((p) => p.kind === kind).map(clone); },
    async getPartner(id) { const p = partners.find((x) => x.id === id); return p ? clone(p) : null; },
    async logPartnerTap(t) { taps.push({ partnerId: t.partnerId, userId: t.userId, itemId: t.itemId }); },
    async itemsPostedBetween(from, to) {
      return [...items.values()].filter((i) => i.status === 'available' && i.createdAt >= from && i.createdAt < to)
        .sort((x, y) => x.createdAt.localeCompare(y.createdAt)).map(clone);
    },
    async usedFreeAlerts(userIds) { return userIds.filter((id) => freeAlerts.has(id)); },
    async claimFreeAlert(userId, itemId) { if (freeAlerts.has(userId)) return false; freeAlerts.set(userId, itemId); return true; },
  };
  const deps: JunkDeps = {
    store,
    photos: {
      async put(path) { stored.add(path); },
      async remove(paths) { paths.forEach((p) => stored.delete(p)); },
      url: (path) => `https://cdn.test/${path}`,
    },
    detector: detection ? { async detect() { return detection; } } : null,
    // Stand-in for the photo-check function.
    get photoCheck() {
      return filter ? {
        async check(jpeg: Uint8Array) { checked.push(jpeg.length); if (filter === 'down') throw new Error('photo-check 546'); return filter as 'ok' | 'blocked'; },
      } : null;
    },
    deleteAccount: async (id) => { deletedAccounts.push(id); },
    // Stand-in for Twilio Verify: the code is always the last 6 digits reversed.
    get phone() {
      return phoneOn ? {
        async start(to: string) { texted.push({ to, code: to.slice(-6).split('').reverse().join('') }); },
        async check(to: string, code: string) { return texted.some((t) => t.to === to && t.code === code); },
      } : null;
    },
    phonePepper: 'test',
    // Stand-in for Apple's signature check: "signed.<base64 JSON>" passes, anything else is refused.
    verifyPurchase: async (jws) => {
      if (!jws.startsWith('signed.')) throw new Error('not signed by Apple');
      return JSON.parse(Buffer.from(jws.slice(7), 'base64').toString());
    },
    get rain() {
      return sky ? {
        store: {
          async outdoorItems(since: string) { return [...items.values()].filter((i) => (i.status === 'available' || i.status === 'pending') && i.updatedAt >= since).map(clone); },
          async rainFor(ids: string[]) { return ids.flatMap((id) => (rainRows.has(id) ? [clone(rainRows.get(id)!)] : [])); },
          async saveRain(rows: JunkRain[]) { rows.forEach((r) => rainRows.set(r.itemId, { ...rainRows.get(r.itemId), ...clone(r) })); },
          async claimRainAlert(id: string, who: 'owner' | 'neighbors', at: string, before: string) {
            const r = rainRows.get(id);
            if (!r || (r[who] && r[who]! >= before)) return false;
            r[who] = at;
            return true;
          },
          async claimRainTold(u: string, at: string, before: string) { if ((rainTold.get(u) ?? '') >= before) return false; rainTold.set(u, at); return true; },
        },
        async fetchJson(url: string) {
          lookups.push(url);
          if (sky === 'down') throw new Error('forecast 500');
          if (url.includes('/points/')) return { properties: { forecastHourly: 'https://api.weather.gov/gridpoints/MPX/1,1/forecast/hourly' } };
          return (sky as (n: number) => unknown)(clock);
        },
      } : null;
    },
    push: {
      async send(targets, note) {
        pushed.push({ tokens: targets.map((t) => t.token), ...note });
        return targets.filter((t) => t.token.startsWith('dead')).map((t) => t.token);
      },
    },
  };
  const joined = new Map<string, string>();
  let phone: string | null = null;
  const providers = new Map<string, string>();
  const names = new Map<string, string>();
  let termsReady = false;
  const call = (who: string | null, method: string, path: string, body?: unknown, query: Record<string, unknown> = {}) => {
    clock += 60_000;
    const ctx = {
      termsReady,
      userCreatedAt: who ? joined.get(who) ?? '2026-01-01T00:00:00Z' : null,
      userProvider: who ? providers.get(who) ?? 'apple' : null,
      deviceId: phone,
      userId: who, displayName: who && names.has(who) ? names.get(who) : who === ALICE ? 'Alice' : who === BOB ? 'Bob' : 'Carl',
      now: () => new Date(clock), newId: () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
      log: { info() {}, warn() {}, error() {} },
      chatHistory: { async save(r: ChatHistoryRow) { chatKept.push(clone(r)); } },
    } as unknown as Ctx;
    const params = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]));
    return junkRoute(ctx, deps, method, path.split('/'), body ?? null, params);
  };
  const post = async (who: string, fields: Record<string, unknown> = {}) => {
    const up = await call(who, 'POST', 'junk/photos', { image: JPEG });
    const res = await call(who, 'POST', 'junk/items', {
      title: 'Oak dresser', description: 'Six drawers, one sticks.', category: 'furniture', tags: ['chest of drawers', 'bedroom'],
      condition: 'good', pickup: 'On the curb', photos: [(up?.body as { path: string }).path], ...HOME, ...fields,
    });
    assert.equal(res?.status, 200, String(res?.body));
    const out = res!.body as { id: string; photos: string[] };
    // Posted a while ago (past Plus members' early look), so everyone can find it.
    const saved = items.get(out.id);
    if (saved && !fields.fresh) saved.createdAt = new Date(Date.parse(saved.createdAt) - 45 * 60_000).toISOString();
    return out;
  };
  return { lookups, rainRows, weather: (v: typeof sky) => { sky = v; }, freeAlerts, photoFilter: (v: typeof filter) => { filter = v; }, checked, uploads, chatKept, reviews, names, plusRows, tips, saved, tokens, partners, taps, pushed, call, post, items, stored, messages, deletedAccounts, claims, members, feedback, wants, labelFixes, joined, devices, providers, usePhone: (id: string | null) => { phone = id; }, newApp: (on: boolean) => { termsReady = on; }, phoneSends, texted, textingOn: (on: boolean) => { phoneOn = on; }, now: () => new Date(clock).toISOString(), tick: (ms: number) => { clock += ms; } };
}

test('ignores routes that are not the Junk App', async () => {
  const { call } = world();
  assert.equal(await call(null, 'GET', 'cards/games'), null);
});

test('posts an item and finds it nearby by search word, but not far away', async () => {
  const w = world();
  const item = await w.post(ALICE);
  assert.match(item.photos[0], /^https:\/\/cdn\.test\/11111111-.*\.jpg$/);

  // Guests can browse.
  let res = await w.call(null, 'GET', 'junk/items', undefined, { ...NORTH, km: 10, q: 'dressers' });
  const list = res?.body as { id: string; km: number; mine: boolean; lat?: number }[];
  assert.equal(list.length, 1);
  assert.ok(list[0].km > 4 && list[0].km < 6, `km ${list[0].km}`);
  assert.equal(list[0].mine, false);
  assert.equal(list[0].lat, undefined, 'location is not shown to others');

  res = await w.call(null, 'GET', 'junk/items', undefined, { ...NORTH, km: 2 });
  assert.equal((res?.body as unknown[]).length, 0);
  res = await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10, q: 'couch' });
  assert.equal((res?.body as unknown[]).length, 0);
  res = await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10, q: 'chest drawers' });
  assert.equal((res?.body as unknown[]).length, 1, 'tags are searchable');
  res = await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10, category: 'tools' });
  assert.equal((res?.body as unknown[]).length, 0);
});

test('rounds the saved location to about 100 m', async () => {
  const w = world();
  const item = await w.post(ALICE, { lat: 44.977812345, lng: -93.265098765 });
  const saved = w.items.get(item.id)!;
  assert.equal(saved.lat, 44.978);
  assert.equal(saved.lng, -93.265);
});

test('posting, photos and messages need a sign-in', async () => {
  const { call } = world();
  assert.equal((await call(null, 'POST', 'junk/photos', { image: JPEG }))?.status, 401);
  assert.equal((await call(null, 'POST', 'junk/items', { title: 'x' }))?.status, 401);
  assert.equal((await call(null, 'GET', 'junk/inbox'))?.status, 401);
});

test('Gemini fills in the item from the first photo, and refuses photos it should', async () => {
  const detection = cleanDetection({ allowed: true, title: 'Wood dresser', category: 'furniture', description: 'A dresser.', tags: ['Dresser', 'bureau'], condition: 'fair' });
  let w = world(detection);
  const res = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG, detect: true });
  const body = res?.body as { detected: JunkDetection; path: string };
  assert.equal(body.detected.title, 'Wood dresser');
  assert.deepEqual(body.detected.tags, ['dresser', 'bureau']);
  assert.ok(w.stored.has(body.path));

  w = world(cleanDetection({ allowed: false, reason: 'Only items can be posted.', title: '', category: 'other', description: '', tags: [], condition: 'good' }));
  const refused = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG, detect: true });
  assert.equal(refused?.status, 422);
  assert.equal(refused?.body, 'Only items can be posted.');
  assert.equal(w.stored.size, 0, 'refused photos are not saved');
});

test('every photo goes through the photo filter before it is saved', async () => {
  const w = world();
  w.photoFilter('ok');
  const up = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG });
  assert.equal(up?.status, 200);
  assert.equal(w.checked.length, 1);
  assert.equal(w.stored.size, 1);
  assert.equal(w.uploads.length, 1, 'counted once');

  w.photoFilter('blocked');
  const blocked = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG });
  assert.equal(blocked?.status, 422);
  assert.match(String(blocked?.body), /can't be posted/);
  assert.equal(w.stored.size, 1, 'blocked photos are not saved');
  assert.equal(w.uploads.length, 2, 'blocked photos use up the day\'s uploads');

  w.photoFilter('down');
  const down = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG });
  assert.equal(down?.status, 502);
  assert.equal(w.stored.size, 1, 'nothing is saved when the filter is not answering');

  // A JPEG bigger than the filter takes (1600 x 1200 in its SOF0 header) is refused before the check.
  w.photoFilter('ok');
  const n = w.checked.length;
  const big = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0x04, 0xb0, 0x06, 0x40, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);
  const tooBig = await w.call(ALICE, 'POST', 'junk/photos', { image: 'data:image/jpeg;base64,' + big.toString('base64') });
  assert.equal(tooBig?.status, 400);
  assert.equal(w.checked.length, n);
});

test('rejects photos that are not JPEGs and photos from other people', async () => {
  const w = world();
  assert.equal((await w.call(ALICE, 'POST', 'junk/photos', { image: 'data:image/png;base64,iVBORw0KGgo=' }))?.status, 400);
  const res = await w.call(BOB, 'POST', 'junk/items', { title: 'Chair', photos: [`${ALICE}/00000000-0000-4000-8000-000000000001.jpg`], ...HOME });
  assert.equal(res?.status, 400);
});

test('only the owner can edit, mark taken, or delete; deleting removes photos', async () => {
  const w = world();
  const item = await w.post(ALICE);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}`, { status: 'gone' }))?.status, 403);
  let res = await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'gone', title: 'Oak dresser (taken)' });
  assert.equal((res?.body as { status: string }).status, 'gone');
  res = await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10 });
  assert.equal((res?.body as unknown[]).length, 0, 'taken items leave the feed');

  assert.equal(w.stored.size, 1);
  assert.equal((await w.call(ALICE, 'DELETE', `junk/items/${item.id}`))?.status, 200);
  assert.equal(w.stored.size, 0);
  assert.equal((await w.call(null, 'GET', `junk/items/${item.id}`))?.status, 404);
});

test('three reports hide a listing', async () => {
  const w = world();
  const item = await w.post(ALICE);
  w.usePhone('b0b0b0b0-0000-4000-8000-000000000001');
  await w.call(BOB, 'POST', `junk/items/${item.id}/report`, { reason: 'spam' });
  await w.call(BOB, 'POST', `junk/items/${item.id}/report`, { reason: 'spam again' });
  assert.equal(w.items.get(item.id)!.status, 'available', 'one person counts once');
  w.usePhone('ca7ca7ca-0000-4000-8000-000000000002');
  await w.call(CARL, 'POST', `junk/items/${item.id}/report`, { reason: 'spam' });
  const dave = '44444444-4444-4444-8444-444444444444';
  w.usePhone('da7eda7e-0000-4000-8000-000000000003');
  await w.call(dave, 'POST', `junk/items/${item.id}/report`, { reason: 'spam' });
  assert.equal(w.items.get(item.id)!.status, 'hidden');
  assert.equal((await w.call(BOB, 'GET', `junk/items/${item.id}`))?.status, 404);
});

test('throwaway accounts on one phone, or with no Curbsy phone, cannot report a listing down', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const fakes = ['55555555-5555-4555-8555-555555555551', '55555555-5555-4555-8555-555555555552', '55555555-5555-4555-8555-555555555553'];
  // A script calling the API with no phone id: saved for review, never counted.
  w.usePhone(null);
  for (const f of fakes) assert.equal((await w.call(f, 'POST', `junk/items/${item.id}/report`, { reason: 'spam' }))?.status, 200);
  assert.equal(w.items.get(item.id)!.status, 'available');
  assert.equal(w.items.get(item.id)!.reports, 0);
  // Three accounts taking turns on one phone: only the first counts.
  const w2 = world();
  const item2 = await w2.post(ALICE);
  w2.usePhone('f00df00d-0000-4000-8000-000000000009');
  for (const f of fakes) await w2.call(f, 'POST', `junk/items/${item2.id}/report`, { reason: 'spam' });
  assert.equal(w2.items.get(item2.id)!.status, 'available');
  assert.equal(w2.items.get(item2.id)!.reports, 1);
  assert.equal((await w2.call(BOB, 'POST', 'junk/items/not-an-id/report', { reason: 'spam' }))?.status, 404);
});

test('messages: ask the owner, owner answers, inbox counts unread, blocking hides', async () => {
  const w = world();
  const item = await w.post(ALICE);
  // The owner can't start a conversation with a stranger.
  assert.equal((await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}`, { body: 'hi' }))?.status, 403);
  // Bob can't message Carl about Alice's item.
  assert.equal((await w.call(BOB, 'POST', `junk/chat/${item.id}/${CARL}`, { body: 'hi' }))?.status, 403);

  assert.equal((await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' }))?.status, 200);
  let inbox = (await w.call(ALICE, 'GET', 'junk/inbox'))?.body as { otherId: string; otherName: string; unread: number; item: { title: string } }[];
  assert.equal(inbox.length, 1);
  assert.deepEqual([inbox[0].otherId, inbox[0].otherName, inbox[0].unread, inbox[0].item.title], [BOB, 'Bob', 1, 'Oak dresser']);

  const chat = (await w.call(ALICE, 'GET', `junk/chat/${item.id}/${BOB}`))?.body as { messages: { body: string; mine: boolean }[] };
  assert.deepEqual(chat.messages.map((m) => [m.body, m.mine]), [['Still there?', false]]);
  inbox = (await w.call(ALICE, 'GET', 'junk/inbox'))?.body as typeof inbox;
  assert.equal(inbox[0].unread, 0, 'opening the chat marks it read');

  assert.equal((await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}`, { body: 'Yes! Grab it anytime.' }))?.status, 200);

  await w.call(ALICE, 'POST', 'junk/block', { userId: BOB });
  inbox = (await w.call(ALICE, 'GET', 'junk/inbox'))?.body as typeof inbox;
  assert.equal(inbox.length, 0);
  assert.equal((await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'hello?' }))?.status, 403);
  const feed = (await w.call(ALICE, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as unknown[];
  assert.equal(feed.length, 1, 'your own items still show');
});

test('blocked people\'s listings drop out of your feed', async () => {
  const w = world();
  await w.post(ALICE);
  await w.call(BOB, 'POST', 'junk/block', { userId: ALICE });
  const feed = (await w.call(BOB, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as unknown[];
  assert.equal(feed.length, 0);
});

test('old listings fall out of the feed', async () => {
  const w = world();
  await w.post(ALICE);
  w.tick(46 * 86_400_000);
  const feed = (await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as unknown[];
  assert.equal(feed.length, 0);
});

test('deleting the account removes listings, photos and messages', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'hi' });
  assert.equal((await w.call(ALICE, 'DELETE', 'junk/account'))?.status, 200);
  assert.equal(w.items.size, 0);
  assert.equal(w.stored.size, 0);
  assert.equal(w.messages.length, 0);
  assert.deepEqual(w.deletedAccounts, [ALICE]);
});

test('search words drop wildcards and plurals', () => {
  assert.deepEqual(searchWords('Dressers %_ and  TABLES!'), ['dresser', 'table']);
  assert.deepEqual(searchWords('glass'), ['glass']);
  assert.deepEqual(searchWords('I want to find a free dresser'), ['dresser']);
});

// ---- "I'm on my way" claims ----

// Points due north of HOME, `km` away (1 degree of latitude is about 111.2 km).
const north = (km: number) => ({ lat: HOME.lat + km / 111.2, lng: HOME.lng });
type ClaimOut = { state: string; open: boolean; etaMin: number; mine: boolean; reason?: string; km?: number; claimerName?: string; trend?: string };
const MIN = 60_000;
/** The member answer without the member card (tested on its own). */
const noCard = (b: unknown) => { const { card: _card, phoneCheck: _p, phone: _n, ...rest } = b as Record<string, unknown>; return rest; };

test('claiming: the item shows as on the way, the poster gets a message, others cannot claim it', async () => {
  const w = world();
  const item = await w.post(ALICE);
  assert.equal((await w.call(null, 'POST', `junk/items/${item.id}/claim`, north(5)))?.status, 401);
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}/claim`, north(5)))?.status, 400, 'not your own');
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, {}))?.status, 400, 'needs a location');

  const res = await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(5));
  assert.equal(res?.status, 200, String(res?.body));
  const claim = (res?.body as { claim: ClaimOut }).claim;
  assert.deepEqual([claim.state, claim.mine, claim.etaMin], ['active', true, 8]);

  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(1)))?.status, 409);
  const seen = (await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: ClaimOut & { claimerName?: string } };
  assert.equal(seen.claim.state, 'active');
  assert.equal(seen.claim.claimerName, undefined, 'strangers do not see who');
  assert.equal(seen.claim.km, undefined);

  const owner = (await w.call(ALICE, 'GET', `junk/items/${item.id}`))?.body as { claim: ClaimOut };
  assert.equal(owner.claim.claimerName, 'Bob');
  // The poster gets a status and a rough arrival time, never a distance or a position.
  assert.equal(owner.claim.km, undefined);
  assert.equal(owner.claim.etaMin, 10);
  assert.equal((owner.claim as Record<string, unknown>).lat, undefined);
  assert.equal(((owner.claim as { card?: { pickups: number } }).card)?.pickups, 0, 'the poster sees who is coming');
  assert.match(w.messages[0].body, /about 10 min/);
  assert.match(w.messages[0].body, /on my way/);
  assert.equal(w.messages[0].toId, ALICE);

  // Items someone is driving to go after the rest of the feed.
  const other = await w.post(CARL, { title: 'Bike' , lat: north(3).lat });
  const feed = (await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as { id: string; claim: ClaimOut | null }[];
  assert.deepEqual(feed.map((f) => f.id), [other.id, item.id]);
  assert.equal(feed[1].claim?.state, 'active');
});

test('claiming: one trip at a time', async () => {
  const w = world();
  const a = await w.post(ALICE);
  const b = await w.post(CARL);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${a.id}/claim`, north(5)))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${b.id}/claim`, north(5)))?.status, 409);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${a.id}/claim`, north(5)))?.status, 200, 'claiming again is a no-op');
  assert.equal(w.claims.length, 1);
});

test('driving toward it: closer and closer, then arrive and tap Got it', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(8));
  // Before Bob gets any closer, the poster must not be told he's getting closer.
  const before = (await w.call(ALICE, 'GET', `junk/items/${item.id}`))?.body as { claim?: ClaimOut; claims?: ClaimOut[] };
  const seen = before.claim ?? before.claims?.[0];
  assert.equal(seen?.trend, 'not_started');
  w.tick(MIN);
  const still = (await w.call(BOB, 'POST', 'junk/claim/ping', north(8)))?.body as { claim: ClaimOut };
  assert.equal(still.claim.trend, 'not_started');
  for (const km of [7, 5.5, 4, 2.5, 1]) {
    w.tick(2 * MIN);
    const r = (await w.call(BOB, 'POST', 'junk/claim/ping', north(km)))?.body as { claim: ClaimOut; tracking: boolean };
    assert.equal(r.tracking, true, `still tracking at ${km} km`);
    assert.equal(r.claim.trend, 'closer');
  }
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/done'))?.status, 400, 'not there yet');
  w.tick(2 * MIN);
  const r = (await w.call(BOB, 'POST', 'junk/claim/ping', north(0.1)))?.body as { claim: ClaimOut };
  assert.equal(r.claim.state, 'arrived');
  const done = (await w.call(BOB, 'POST', 'junk/claim/done'))?.body as { claim: ClaimOut };
  assert.equal(done.claim.state, 'picked_up');
  assert.equal(w.items.get(item.id)!.status, 'gone');
});

test('heading the other way releases the claim', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(4));
  w.tick(MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(4.5));
  w.tick(MIN);
  let r = (await w.call(BOB, 'POST', 'junk/claim/ping', north(5.5)))?.body as { claim: ClaimOut; tracking: boolean };
  assert.equal(r.tracking, true, 'no judging in the first few minutes');
  w.tick(3 * MIN);
  r = (await w.call(BOB, 'POST', 'junk/claim/ping', north(6.5)))?.body as typeof r;
  assert.equal(r.tracking, false);
  assert.equal(r.claim.state, 'released');
  assert.match(r.claim.reason!, /heading away/);
  const seen = (await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: unknown };
  assert.equal(seen.claim, null, 'up for grabs again');
  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(1)))?.status, 200);
});

test('not getting closer releases the claim', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(5.5));
  w.tick(MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(5)); // got going, then stuck
  for (let k = 0; k < 6; k++) {
    w.tick(2 * MIN);
    await w.call(BOB, 'POST', 'junk/claim/ping', north(5.1));
  }
  w.tick(2 * MIN);
  const r = (await w.call(BOB, 'POST', 'junk/claim/ping', north(5)))?.body as { claim: ClaimOut; tracking: boolean };
  assert.equal(r.claim.state, 'released');
  assert.match(r.claim.reason!, /closer/);
});

test('no location from the phone releases the claim, even if nobody pings', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(5));
  w.tick(13 * MIN);
  const seen = (await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: unknown };
  assert.equal(seen.claim, null);
  const mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'released');
  assert.match(mine.claim.reason!, /location/);
  // A released claimer waits before claiming the same item again.
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(1)))?.status, 429);
  w.tick(31 * MIN);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(1)))?.status, 200);
});

test('a slow trip is released at the deadline, an arrival without pickup after the window', async () => {
  let w = world();
  let item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(2)); // 21 minutes allowed
  for (const km of [1.7, 1.4, 1.1, 0.8, 0.55, 0.32]) {
    w.tick(4 * MIN);
    await w.call(BOB, 'POST', 'junk/claim/ping', north(km));
  }
  let mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'released');
  assert.match(mine.claim.reason!, /too long/);

  w = world();
  item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(0.1));
  mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'arrived');
  w.tick(46 * MIN);
  mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'released');
});

test('the poster can release a claim; cancelling tells the poster; marking taken ends it', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(5));
  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/release`))?.status, 403);
  await w.call(ALICE, 'POST', `junk/items/${item.id}/release`);
  let mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'owner_released');

  await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(3));
  await w.call(CARL, 'POST', 'junk/claim/cancel');
  assert.match(w.messages[w.messages.length - 1].body, /not coming/);
  mine = (await w.call(CARL, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'cancelled');
  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(3)))?.status, 200, 'no wait after cancelling yourself');

  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'gone' });
  mine = (await w.call(CARL, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'item_gone');
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(3)))?.status, 409, 'taken items cannot be claimed');
});

test('ended claims stop showing to the claimer after an hour', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(5));
  await w.call(BOB, 'POST', 'junk/claim/cancel');
  w.tick(61 * MIN);
  assert.equal(((await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: unknown }).claim, null);
});

test('first come, first served: several people can be on the way, the listing stays up', async () => {
  const w = world();
  const item = await w.post(ALICE, { firstCome: true });
  assert.equal(w.items.get(item.id)!.firstCome, true);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(3)))?.status, 200);
  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(2)))?.status, 200);

  const dave = '44444444-4444-4444-8444-444444444444';
  const seen = (await w.call(dave, 'GET', `junk/items/${item.id}`))?.body as { claim: unknown; onTheWay: number; firstCome: boolean };
  assert.deepEqual([seen.claim, seen.onTheWay, seen.firstCome], [null, 2, true]);
  const mine = (await w.call(BOB, 'GET', `junk/items/${item.id}`))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.mine, true);
  const owner = (await w.call(ALICE, 'GET', `junk/items/${item.id}`))?.body as { claimers: (ClaimOut & { id: string; claimerName: string })[] };
  assert.deepEqual(owner.claimers.map((c) => c.claimerName), ['Bob', 'Carl']);
  // Both get going (a claim nobody starts driving for lapses after 5 minutes).
  await w.call(BOB, 'POST', 'junk/claim/ping', north(2.5));
  await w.call(CARL, 'POST', 'junk/claim/ping', north(1.5));

  // Shown in place in the feed, not pushed to the end.
  const other = await w.post(CARL, { title: 'Bike', lat: north(3).lat });
  const feed = (await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as { id: string }[];
  assert.deepEqual(feed.map((f) => f.id), [item.id, other.id]);

  // Picking some up doesn't take the pile down.
  w.tick(2 * MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(0.1));
  assert.equal(((await w.call(BOB, 'POST', 'junk/claim/done'))?.body as { claim: ClaimOut }).claim.state, 'picked_up');
  assert.equal(w.items.get(item.id)!.status, 'available');

  // The poster can cancel one person's claim.
  await w.call(ALICE, 'POST', `junk/items/${item.id}/release`, { claimId: owner.claimers[1].id });
  assert.equal(((await w.call(CARL, 'GET', 'junk/claim'))?.body as { claim: ClaimOut }).claim.state, 'owner_released');
});

test('multi-item post: claim some things or take it all, each is taken on its own, the post goes when all are', async () => {
  const w = world();
  const item = await w.post(ALICE, {
    title: '', category: undefined,
    pieces: [{ title: 'Chair', category: 'furniture', box: { x: 0.1, y: 0.2, w: 0.3, h: 0.4 } }, { title: 'Lamp', category: 'home' }, { title: 'Box fan', category: 'appliances' }, { title: 'x' }],
  });
  type Piece = { id: string; title: string; gone: boolean; held: boolean; mine: boolean; box: unknown };
  type Out = { title: string; category: string; status: string; pieces: Piece[]; claim: ClaimOut | null; onTheWay: number };
  const saved = w.items.get(item.id)!;
  assert.equal(saved.title, 'Chair, lamp and box fan');
  assert.equal(saved.category, 'furniture');
  assert.deepEqual(saved.pieces.map((p) => p.id), ['p1', 'p2', 'p3']);
  assert.deepEqual(saved.pieces[0].box, { x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
  assert.match(saved.searchText, /box fan/);
  // Found by a word from any thing in it.
  const found = (await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10, q: 'lamp' }))?.body as { id: string }[];
  assert.deepEqual(found.map((f) => f.id), [item.id]);

  // Bob heads over for the lamp only; Carl can still come for the rest, but not the lamp.
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, { ...north(3), pieces: ['p2'] }))?.status, 200);
  assert.match(w.messages.at(-1)!.body, /pick up Lamp,/);
  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, { ...north(2), pieces: ['p2'] }))?.status, 409);
  const carl = await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(2)); // "Take it all" = everything left
  assert.equal(carl?.status, 200);
  assert.deepEqual((carl?.body as { claim: ClaimOut & { pieceIds: string[] } }).claim.pieceIds, ['p1', 'p3']);
  const dave = '44444444-4444-4444-8444-444444444444';
  w.members.set(dave, { termsAt: '2026-11-01T00:00:00Z', bannedAt: null });
  assert.equal((await w.call(dave, 'POST', `junk/items/${item.id}/claim`, north(2)))?.status, 409);
  const seen = (await w.call(BOB, 'GET', `junk/items/${item.id}`))?.body as Out;
  assert.deepEqual(seen.pieces.map((p) => [p.held, p.mine]), [[true, false], [true, true], [true, false]]);
  assert.equal(seen.onTheWay, 2);
  assert.equal(seen.claim?.mine, true);

  // Bob picks up the lamp: just the lamp is taken. (Carl is driving over meanwhile.)
  w.tick(2 * MIN);
  await w.call(CARL, 'POST', 'junk/claim/ping', north(1.5));
  await w.call(BOB, 'POST', 'junk/claim/ping', north(0.1));
  await w.call(BOB, 'POST', 'junk/claim/done');
  let now = w.items.get(item.id)!;
  assert.deepEqual([now.status, now.pieces.map((p) => p.gone)], ['available', [false, true, false]]);

  // The poster marks the fan taken by hand; Carl's trip for chair and fan keeps going.
  const edit = await w.call(ALICE, 'POST', `junk/items/${item.id}`, { pieces: now.pieces.map((p) => (p.id === 'p3' ? { ...p, gone: true } : p)) });
  assert.equal(edit?.status, 200);
  assert.equal(((await w.call(CARL, 'GET', 'junk/claim'))?.body as { claim: ClaimOut }).claim.state, 'active');

  // Carl gets the chair: everything is gone, so the post is.
  await w.call(CARL, 'POST', 'junk/claim/ping', north(0.1));
  await w.call(CARL, 'POST', 'junk/claim/done');
  now = w.items.get(item.id)!;
  assert.deepEqual([now.status, now.pieces.every((p) => p.gone)], ['gone', true]);
});

test('refuses listings for things that can\'t be given away, and lets lookalikes through', async () => {
  const w = world();
  const refused = async (fields: Record<string, unknown>, why: RegExp) => {
    const up = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG });
    const res = await w.call(ALICE, 'POST', 'junk/items', {
      title: 'Thing', description: '', category: 'other', tags: [], pickup: '', photos: [(up?.body as { path: string }).path], ...HOME, ...fields,
    });
    assert.equal(res?.status, 400, JSON.stringify(fields));
    assert.match(String(res?.body), why);
  };
  await refused({ title: 'Hunting rifle' }, /Weapons/);
  await refused({ title: 'Old dresser', description: 'Also have some w33d edibles' }, /Drugs/);
  await refused({ title: 'Free puppies' }, /Live animals/);
  await refused({ title: 'Kitchen stuff', tags: ['vape'] }, /Tobacco/);
  await refused({ title: 'Box of stuff', pieces: [{ title: 'Lamp' }, { title: 'Case of beer' }] }, /Alcohol/);
  await refused({ title: 'Drop side crib' }, /Recalled/);
  await refused({ title: 'Couch', labels: [{ label: 'handgun', confidence: 0.9 }] }, /Weapons/);

  for (const title of ['Hot glue gun', 'Dog crate', 'Wine rack', 'Weed eater', 'Medicine cabinet', 'Nerf gun blaster', 'Fish tank', 'Cat5 cable', 'Drain snake']) {
    await w.post(ALICE, { title });
  }
  // A dog in the description, or a low-confidence photo label, is fine.
  await w.post(ALICE, { title: 'Recliner', description: 'My dog chewed one corner.', labels: [{ label: 'gun', confidence: 0.1 }] });

  // Editing a listing is checked too.
  const item = await w.post(ALICE);
  const res = await w.call(ALICE, 'POST', `junk/items/${item.id}`, { title: 'Pistol' });
  assert.equal(res?.status, 400);
});

test('posting and messaging need the Terms agreed to, and banned people can\'t do either', async () => {
  const w = world();
  w.members.delete(BOB);
  let res = await w.call(BOB, 'GET', 'junk/member');
  assert.deepEqual(noCard(res?.body), { terms: false, banned: false, strikes: 0, name: 'Bob', customName: false });
  res = await w.call(BOB, 'POST', 'junk/items', { title: 'Lamp', photos: [], ...HOME });
  assert.equal(res?.status, 428);
  const item = await w.post(ALICE);
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' });
  assert.equal(res?.status, 428);

  res = await w.call(BOB, 'POST', 'junk/terms', { agree: true });
  assert.equal(res?.status, 200);
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' });
  assert.equal(res?.status, 200);
  // Slurs don't go through in chat.
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'you r3tard' });
  assert.equal(res?.status, 400);

  w.members.set(BOB, { termsAt: '2026-11-01T00:00:00Z', bannedAt: '2026-11-08T00:00:00Z' });
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Hello?' });
  assert.equal(res?.status, 403);
  res = await w.call(BOB, 'GET', 'junk/member');
  assert.deepEqual(noCard(res?.body), { terms: true, banned: true, strikes: 0, name: 'Bob', customName: false });
});

test('Contact Curbsy saves the message, a few a day', async () => {
  const w = world();
  for (let k = 0; k < 5; k++) assert.equal((await w.call(BOB, 'POST', 'junk/contact', { body: `Problem ${k}` }))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', 'junk/contact', { body: 'One more' }))?.status, 429);
  assert.equal(w.feedback.length, 5);
  assert.equal((await w.call(null, 'POST', 'junk/contact', { body: 'Hi' }))?.status, 401);
});

test('name fixes are saved for retraining, the item picture only when sent, and go with the account', async () => {
  const w = world();
  const guess = { label: 'suitcase', title: 'Suitcase', source: 'detector', confidence: 0.62 };
  assert.equal((await w.call(null, 'POST', 'junk/labels', { guess, title: 'Tape measure' }))?.status, 401);
  assert.equal((await w.call(BOB, 'POST', 'junk/labels', { guess, title: '' }))?.status, 400);
  assert.equal((await w.call(BOB, 'POST', 'junk/labels', { guess, title: 'Tape measure', crop: 'not a jpeg' }))?.status, 400);
  let res = await w.call(BOB, 'POST', 'junk/labels', { guess, title: 'Tape measure', category: 'tools' });
  assert.deepEqual(res?.body, { saved: true });
  res = await w.call(BOB, 'POST', 'junk/labels', { app: 'totetrack', guess, title: 'Box fan', crop: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' });
  assert.deepEqual(res?.body, { saved: true });
  assert.equal(w.labelFixes.length, 2);
  assert.equal(w.labelFixes[0].crop, null);
  assert.equal(w.labelFixes[0].guessLabel, 'suitcase');
  assert.equal(w.labelFixes[0].finalCategory, 'tools');
  assert.equal(w.labelFixes[1].app, 'totetrack');
  assert.equal(w.labelFixes[1].crop, '/9j/4AAQSkZJRg==');
  await w.call(BOB, 'DELETE', 'junk/account');
  assert.equal(w.labelFixes.length, 0);
});

test('the pickup address stays private until someone is coming, and addresses can\'t go in the public text', async () => {
  const w = world();
  let res = await w.call(ALICE, 'POST', 'junk/items', { title: 'Lamp', pickup: 'At 1234 Maple St, side door', photos: [], ...HOME });
  assert.equal(res?.status, 400);
  assert.match(String(res?.body), /pickup pin/);
  res = await w.call(ALICE, 'POST', 'junk/items', { title: 'Lamp', description: 'Text me 612-555-1234', photos: [], ...HOME });
  assert.equal(res?.status, 400);

  const item = await w.post(ALICE, { spot: '1234 Maple St, side door', handoff: 'porch' });
  const look = async (who: string | null) => (await w.call(who, 'GET', `junk/items/${item.id}`))?.body as Record<string, unknown>;
  assert.equal((await look(ALICE)).spot, '1234 Maple St, side door');
  let bob = await look(BOB);
  assert.equal(bob.spot, undefined);
  assert.equal(bob.lat, undefined);
  assert.equal(bob.hasSpot, true);
  assert.equal(bob.handoff, 'porch');
  assert.equal(JSON.stringify(await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 5 })).includes('Maple'), false);

  // Bob asks; still private until Alice writes back.
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' });
  assert.equal((await look(BOB)).spot, undefined);
  await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}`, { body: 'Yes, come by' });
  bob = await look(BOB);
  assert.equal(bob.spot, '1234 Maple St, side door');
  assert.equal(typeof bob.lat, 'number');

  // Carl sees it once he's on his way.
  assert.equal((await look(CARL)).spot, undefined);
  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { firstCome: true });
  res = await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, NORTH);
  assert.equal(res?.status, 200, String(res?.body));
  assert.equal((await look(CARL)).spot, '1234 Maple St, side door');
});

test('the pickup pin is only directions for whoever is on the way, and goes away after pickup', async () => {
  const w = world();
  const CURB = { lat: 44.977812, lng: -93.265047 };
  const item = await w.post(ALICE, { pin: CURB, spot: 'Left of the driveway' });
  const look = async (who: string | null) => (await w.call(who, 'GET', `junk/items/${item.id}`))?.body as Record<string, unknown>;
  const raw = (o: unknown) => JSON.stringify(o);
  // The poster sees their own exact pin.
  assert.deepEqual((await look(ALICE)).pin, CURB);
  // Before a claim: only the distance, no point at all, in the list or on the listing.
  const before = await look(BOB);
  assert.equal(before.lat, undefined);
  assert.equal(before.pin, undefined);
  assert.equal(before.hasSpot, true);
  assert.equal(typeof (await w.call(BOB, 'GET', `junk/items/${item.id}`, undefined, NORTH))?.body, 'object');
  const list = await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 5 });
  assert.equal(raw(list).includes('44.977812'), false);
  assert.equal(raw(list).includes('"lat"'), false);
  assert.equal(raw(await look(BOB)).includes('44.977812'), false);
  // On the way: the exact pin, for directions.
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(2)))?.status, 200);
  const going = await look(BOB);
  assert.equal(going.lat, CURB.lat);
  assert.equal(going.lng, CURB.lng);
  assert.equal(going.pinned, true);
  assert.equal(going.spot, 'Left of the driveway');
  // Cancel: gone again.
  await w.call(BOB, 'POST', 'junk/claim/cancel');
  assert.equal((await look(BOB)).lat, undefined);
  // Carl claims and picks it up: hidden again afterwards, even for someone the poster wrote to.
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' });
  await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}`, { body: 'Yes' });
  assert.equal((await look(BOB)).lat, CURB.lat);
  await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(1));
  w.tick(2 * MIN);
  await w.call(CARL, 'POST', 'junk/claim/ping', north(0.1));
  assert.equal(((await w.call(CARL, 'POST', 'junk/claim/done'))?.body as { claim: ClaimOut }).claim.state, 'picked_up');
  for (const who of [BOB, CARL]) {
    const after = await look(who);
    assert.equal(after.lat, undefined, who);
    assert.equal(after.spot, undefined, who);
  }
  assert.deepEqual((await look(ALICE)).pin, CURB);
});

test('meet somewhere public: the place and its pin, never the poster\'s home', async () => {
  const w = world();
  const PARK = { lat: 44.99, lng: -93.27 };
  let res = await w.call(ALICE, 'POST', 'junk/items', { title: 'Bike', photos: [], ...HOME, placeName: 'Loring Park lot' });
  assert.equal(res?.status, 400);
  assert.match(String(res?.body), /public spot/);
  res = await w.call(ALICE, 'POST', 'junk/items', { title: 'Bike', photos: [], ...HOME, pin: { lat: 46.5, lng: -93.27 } });
  assert.equal(res?.status, 400, 'too far away');
  const item = await w.post(ALICE, { pin: PARK, placeName: 'Loring Park lot', handoff: 'porch' });
  const stored = w.items.get(item.id)!;
  assert.equal(stored.handoff, 'meet');
  // Distances are from the park, not home.
  assert.equal(stored.lat, 44.99);
  const look = async (who: string) => (await w.call(who, 'GET', `junk/items/${item.id}`))?.body as Record<string, unknown>;
  const bob = await look(BOB);
  assert.equal(bob.publicSpot, true);
  assert.equal(bob.placeName, undefined);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(2));
  const going = await look(BOB);
  assert.equal(going.placeName, 'Loring Park lot');
  assert.equal(going.lat, PARK.lat);
  // Switching back to porch pickup drops the public place.
  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { handoff: 'porch' });
  assert.equal(w.items.get(item.id)!.placeName, '');
});

test('brand-new accounts get tighter limits, and listings show a member card', async () => {
  const w = world();
  w.joined.set(BOB, w.now());
  for (let k = 0; k < 3; k++) await w.post(BOB, { title: `Chair ${k}` });
  const up = await w.call(BOB, 'POST', 'junk/photos', { image: JPEG });
  const res = await w.call(BOB, 'POST', 'junk/items', { title: 'Chair 4', photos: [(up?.body as { path: string }).path], ...HOME });
  assert.equal(res?.status, 429);
  const item = await w.post(ALICE);
  const card = ((await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { owner: { provider: string; isNew: boolean; given: number } }).owner;
  assert.equal(card.provider, 'apple');
  assert.equal(card.isNew, false);
  assert.equal(card.given, 0);
  assert.equal((card as { verified?: boolean }).verified, false);
  const bobs = (await w.call(CARL, 'GET', 'junk/mine'))?.body;
  assert.ok(bobs);
});

test('chat refuses money asks and flags phone numbers', async () => {
  const w = world();
  const item = await w.post(ALICE);
  let res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Can I venmo you for it?' });
  assert.equal(res?.status, 400);
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Text me at 612-555-1234' });
  assert.equal(res?.status, 200);
  assert.equal((res?.body as { offApp?: boolean }).offApp, true);
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'send nudes' });
  assert.equal(res?.status, 400);
  assert.match(String(res?.body), /Adult or sexual/);
  res = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Are the nude heels a size 8?' });
  assert.equal(res?.status, 200);
});

test('a banned phone stays banned for new accounts, and a crowded phone gets new-account limits', async () => {
  const w = world();
  const PHONE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  w.usePhone(PHONE);
  await w.post(BOB);
  w.devices.set(`${PHONE}/${BOB}`, { banned: true, at: w.now() });
  // Carl (another account) on the same phone can't post.
  const res = await w.call(CARL, 'POST', 'junk/items', { title: 'Lamp', photos: [], ...HOME });
  assert.equal(res?.status, 403);

  const w2 = world();
  w2.usePhone(PHONE);
  for (const id of ['44444444-4444-4444-8444-444444444441', '44444444-4444-4444-8444-444444444442', '44444444-4444-4444-8444-444444444443']) {
    w2.members.set(id, { termsAt: '2026-11-01T00:00:00Z', bannedAt: null });
    await w2.call(id, 'POST', 'junk/items', { title: 'x', photos: [], ...HOME });
  }
  w2.members.set(ALICE, { termsAt: '2026-11-01T00:00:00Z', bannedAt: null });
  for (let k = 0; k < 3; k++) await w2.post(ALICE, { title: `Chair ${k}` });
  const up = await w2.call(ALICE, 'POST', 'junk/photos', { image: JPEG });
  const fourth = await w2.call(ALICE, 'POST', 'junk/items', { title: 'Chair 4', photos: [(up?.body as { path: string }).path], ...HOME });
  assert.equal(fourth?.status, 429);
});

test('banned or warned people can appeal, and see where they stand', async () => {
  const w = world();
  const item = await w.post(BOB);
  w.members.set(BOB, { termsAt: '2026-11-01T00:00:00Z', bannedAt: '2026-11-08T00:00:00Z', strikes: 2, banReason: 'second strike' } as never);
  let res = await w.call(BOB, 'GET', 'junk/member');
  assert.deepEqual(noCard(res?.body), { terms: true, banned: true, strikes: 2, reason: 'second strike', name: 'Bob', customName: false });
  // Still allowed while banned.
  res = await w.call(BOB, 'POST', 'junk/appeal', { body: 'That was a toy gun, not a real one.', itemId: item.id });
  assert.equal(res?.status, 200);
  assert.equal(w.feedback[0].kind, 'appeal');
  assert.equal(w.feedback[0].itemId, item.id);
  // Only about your own listing.
  const alices = await w.post(ALICE);
  res = await w.call(BOB, 'POST', 'junk/appeal', { body: 'Please look', itemId: alices.id });
  assert.equal(res?.status, 404);
});

// ---- Curbsy Plus, tips, saved searches, haulers and sponsors (junkPlus.ts) ----

const signed = (t: Record<string, unknown>) => `signed.${Buffer.from(JSON.stringify(t)).toString('base64')}`;
const plusFor = (who: string, extra: Record<string, unknown> = {}) => signed({
  bundleId: 'com.hoodleague.junk', productId: 'com.hoodleague.junk.plus.monthly', transactionId: `t-${who}`, originalTransactionId: `o-${who}`,
  expiresDate: Date.parse('2026-12-08T15:00:00Z'), environment: 'Sandbox', appAccountToken: who, ...extra,
});

test('Curbsy Plus: an Apple-signed subscription for this account unlocks it; fakes and other accounts do not', async () => {
  const w = world();
  let res = await w.call(BOB, 'GET', 'junk/plus');
  assert.deepEqual([(res?.body as { plus: boolean }).plus, (res?.body as { maxMiles: number }).maxMiles], [false, 25]);
  assert.equal((await w.call(null, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] }))?.status, 401);

  res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: ['forged', plusFor(BOB, { bundleId: 'com.other.app' }), plusFor(ALICE)] });
  assert.equal((res?.body as { plus: boolean }).plus, false, 'forged, wrong app, or bought by another account');
  assert.match((res?.body as { note: string }).note, /different Curbsy account/);

  res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  assert.deepEqual([(res?.body as { plus: boolean }).plus, (res?.body as { maxMiles: number }).maxMiles, (res?.body as { savedSearches: number }).savedSearches], [true, 100, 10]);
  // The same Apple subscription can't also unlock a second account.
  res = await w.call(CARL, 'POST', 'junk/purchases', { transactions: [plusFor(CARL, { originalTransactionId: `o-${BOB}` })] });
  assert.equal((res?.body as { plus: boolean }).plus, false);
  // Refunded, or run out.
  w.plusRows.length = 0;
  res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB, { revocationDate: 1 })] });
  assert.equal((res?.body as { plus: boolean }).plus, false);
  res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB, { expiresDate: Date.parse('2026-11-01T00:00:00Z') })] });
  assert.equal((res?.body as { plus: boolean }).plus, false);
});

test('Curbsy Plus from a promo code (no account tag) goes to the signed-in account, once', async () => {
  const w = world();
  const code = plusFor(BOB, { appAccountToken: undefined, offerType: 3, offerIdentifier: 'LAUNCH' });
  let res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: [code] });
  assert.equal((res?.body as { plus: boolean }).plus, true);
  // Another account on the same Apple ID can't take it over.
  res = await w.call(CARL, 'POST', 'junk/purchases', { transactions: [code] });
  assert.equal((res?.body as { plus: boolean }).plus, false);
  assert.match((res?.body as { note: string }).note, /different Curbsy account/);
  // Tips always come from inside the app, so an untagged tip still doesn't count.
  const tip = signed({ bundleId: 'com.hoodleague.junk', productId: 'com.hoodleague.junk.tip.small', transactionId: 'tip-untagged' });
  res = await w.call(CARL, 'POST', 'junk/purchases', { transactions: [tip] });
  assert.equal((res?.body as { tips: number }).tips, 0);
});

test('free (comp) Curbsy Plus given by Curbsy counts as Plus, never runs out, and is marked comp', async () => {
  const w = world();
  w.plusRows.push({ userId: BOB, originalTransactionId: 'comp', productId: 'comp', expiresAt: '9999-12-31T00:00:00.000Z', environment: 'Comp', updatedAt: w.now() });
  let res = await w.call(BOB, 'GET', 'junk/plus');
  const s = res?.body as { plus: boolean; comp: boolean; expiresAt: string | null; maxMiles: number; savedSearches: number };
  assert.deepEqual([s.plus, s.comp, s.expiresAt, s.maxMiles, s.savedSearches], [true, true, null, 100, 10]);
  res = await w.call(CARL, 'GET', 'junk/plus');
  assert.deepEqual([(res?.body as { plus: boolean }).plus, (res?.body as { comp: boolean }).comp], [false, false]);
  // A comp with an end date stops then.
  w.plusRows.length = 0;
  w.plusRows.push({ userId: BOB, originalTransactionId: 'comp', productId: 'comp', expiresAt: '2026-01-01T00:00:00.000Z', environment: 'Comp', updatedAt: w.now() });
  res = await w.call(BOB, 'GET', 'junk/plus');
  assert.deepEqual([(res?.body as { plus: boolean }).plus, (res?.body as { comp: boolean }).comp], [false, false]);
});

test('tips are recorded once each', async () => {
  const w = world();
  const tip = signed({ bundleId: 'com.hoodleague.junk', productId: 'com.hoodleague.junk.tip.small', transactionId: 'tip1', appAccountToken: BOB });
  let res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: [tip] });
  assert.deepEqual([(res?.body as { thanks: boolean }).thanks, (res?.body as { tips: number }).tips], [true, 1]);
  res = await w.call(BOB, 'POST', 'junk/purchases', { transactions: [tip] });
  assert.deepEqual([(res?.body as { thanks: boolean }).thanks, (res?.body as { tips: number }).tips], [false, 1]);
});

test('Plus searches up to 100 miles and sees new listings first; everyone else gets 25 miles after 30 minutes', async () => {
  const w = world();
  // About 60 miles north.
  const far = await w.post(ALICE, { title: 'Far table', lat: HOME.lat + 0.87 });
  const fresh = await w.post(ALICE, { title: 'Fresh lamp', fresh: true });
  const ids = async (who: string | null, km: number) => ((await w.call(who, 'GET', 'junk/items', undefined, { ...HOME, km }))?.body as { id: string; early?: boolean }[]);

  assert.deepEqual((await ids(BOB, 160)).map((i) => i.id), [], 'free: 25 miles, and the new lamp is still Plus-only');
  assert.deepEqual((await ids(ALICE, 10)).map((i) => i.id), [fresh.id], 'your own listing always shows');
  await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  const plus = await ids(BOB, 160);
  assert.deepEqual(plus.map((i) => i.id), [fresh.id, far.id]);
  assert.equal(plus[0].early, true);
  w.tick(11 * MIN);
  assert.deepEqual((await ids(CARL, 30)).map((i) => i.id), [], 'still Plus-only after 11 minutes');
  w.tick(20 * MIN);
  assert.deepEqual((await ids(CARL, 30)).map((i) => i.id), [fresh.id], 'everyone sees it after 30 minutes');
});

test('saved searches: 1 free, 10 with Plus; new matches are counted, and Plus members get an alert', async () => {
  const w = world();
  assert.equal((await w.call(BOB, 'POST', 'junk/searches', { q: '', ...HOME }))?.status, 400);
  assert.equal((await w.call(BOB, 'POST', 'junk/searches', { q: 'dresser', ...HOME, miles: 10 }))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', 'junk/searches', { q: 'dresser', ...HOME }))?.status, 200, 'same search again is fine');
  assert.equal((await w.call(BOB, 'POST', 'junk/searches', { q: 'bike', ...HOME }))?.status, 402, 'free accounts get one');
  await w.call(BOB, 'POST', 'junk/push', { token: 'c'.repeat(64) });
  await w.call(CARL, 'POST', 'junk/searches', { category: 'furniture', ...HOME });
  await w.call(CARL, 'POST', 'junk/push', { token: 'dead'.padEnd(64, 'e') });

  // Bob isn't Plus: no alert, but the match shows as new in the app (after Plus members' early look).
  await w.post(ALICE, { fresh: true });
  assert.equal(w.pushed.length, 0);
  assert.equal(((await w.call(BOB, 'GET', 'junk/searches'))?.body as { newCount: number }[])[0].newCount, 0);
  w.tick(31 * MIN);
  let list = (await w.call(BOB, 'GET', 'junk/searches'))?.body as { id: string; newCount: number; miles: number }[];
  assert.deepEqual([list.length, list[0].newCount, list[0].miles], [1, 1, 10]);
  await w.call(BOB, 'POST', `junk/searches/${list[0].id}/seen`);
  list = (await w.call(BOB, 'GET', 'junk/searches'))?.body as { id: string; newCount: number }[];
  assert.equal(list[0].newCount, 0);

  // With Plus: an alert right away, only for matching listings; tokens Apple refuses are dropped.
  await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  await w.call(CARL, 'POST', 'junk/purchases', { transactions: [plusFor(CARL)] });
  assert.equal((await w.call(BOB, 'POST', 'junk/searches', { q: 'bike', ...HOME }))?.status, 200);
  const item = await w.post(ALICE, { title: 'Pine dresser', fresh: true });
  assert.equal(w.pushed.length, 2);
  assert.deepEqual(w.pushed.find((p) => p.tokens[0] === 'c'.repeat(64)), {
    tokens: ['c'.repeat(64)], title: 'Free: Pine dresser', body: 'Right nearby · matches your “dresser” search', path: `/junk/item/${item.id}`,
  });
  assert.equal(w.tokens.some((t) => t.token.startsWith('dead')), false);
  await w.post(ALICE, { title: 'Garden hose', category: 'outdoor', tags: [] });
  assert.equal(w.pushed.length, 2, 'no match, no alert');
  // Not your own listings, and not from someone you blocked.
  await w.call(BOB, 'POST', 'junk/block', { userId: ALICE });
  await w.post(ALICE, { title: 'Bike' });
  assert.equal(w.pushed.length, 2);

  await w.call(BOB, 'DELETE', `junk/searches/${list[0].id}`);
  assert.equal(((await w.call(BOB, 'GET', 'junk/searches'))?.body as unknown[]).length, 1);
});

test('free first alert: one alert ever for free accounts, after the early look, for the first new match', async () => {
  const w = world();
  // Bob (free) taps "Notify me" on an empty area; Carl (free) saves one but has notifications off.
  const saved = (await w.call(BOB, 'POST', 'junk/searches', { anything: true, ...HOME, miles: 10 }))?.body as { freeAlert: boolean };
  assert.equal(saved.freeAlert, true);
  await w.call(BOB, 'POST', 'junk/push', { token: 'b'.repeat(64) });
  await w.call(CARL, 'POST', 'junk/searches', { anything: true, ...HOME, miles: 10 });

  // Nothing at post time (Plus members' early look), nothing on a tick inside those 30 minutes.
  const first = await w.post(ALICE, { title: 'Oak dresser', fresh: true });
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.pushed.length, 0);
  w.tick(31 * MIN);
  const second = await w.post(ALICE, { title: 'Pine table', fresh: true });
  const tick = await w.call(null, 'POST', 'junk/tick');
  assert.deepEqual(tick?.body, { freeAlerts: 1 });
  assert.deepEqual(w.pushed, [{
    tokens: ['b'.repeat(64)], title: 'Free: Oak dresser',
    body: 'Right nearby · the first new post near you. This was your free alert. Curbsy Plus alerts you every time.',
    path: `/junk/item/${first.id}`,
  }]);
  assert.equal(w.freeAlerts.get(BOB), first.id);
  assert.equal(w.freeAlerts.has(CARL), false, 'no phone to send to: Carl keeps his free alert');

  // Only ever once: later listings and repeated ticks send nothing more to Bob.
  w.tick(31 * MIN);
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.pushed.length, 1);
  assert.equal(((await w.call(BOB, 'POST', 'junk/searches', { anything: true, ...HOME }))?.body as { freeAlert: boolean }).freeAlert, false);

  // Carl turns notifications on: he gets his one alert for the next new match (the earliest still unseen).
  await w.call(CARL, 'POST', 'junk/push', { token: 'c'.repeat(64) });
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.pushed.length, 2);
  assert.equal(w.pushed[1].path, `/junk/item/${first.id}`);
  void second;

  // Plus members never use up the free one (they hear right away instead); old listings past 6 hours don't count.
  const x = world();
  await x.call(BOB, 'POST', 'junk/searches', { anything: true, ...HOME });
  await x.call(BOB, 'POST', 'junk/push', { token: 'b'.repeat(64) });
  await x.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  await x.post(ALICE, { fresh: true });
  assert.equal(x.pushed.length, 1, 'the Plus alert at post time');
  x.tick(31 * MIN);
  await x.call(null, 'POST', 'junk/tick');
  assert.equal(x.pushed.length, 1);
  assert.equal(x.freeAlerts.size, 0);
  const y = world();
  await y.call(BOB, 'POST', 'junk/searches', { anything: true, ...HOME });
  await y.call(BOB, 'POST', 'junk/push', { token: 'b'.repeat(64) });
  await y.post(ALICE, { fresh: true });
  y.tick(7 * 60 * MIN);
  await y.call(null, 'POST', 'junk/tick');
  assert.equal(y.pushed.length, 0);
  // Searches saved after a listing went up, or ones already opened since, don't alert about it.
  await y.post(ALICE, { fresh: true, title: 'Lamp' });
  const id = ((await y.call(BOB, 'GET', 'junk/searches'))?.body as { id: string }[])[0].id;
  y.tick(31 * MIN);
  await y.call(BOB, 'POST', `junk/searches/${id}/seen`);
  await y.call(null, 'POST', 'junk/tick');
  assert.equal(y.pushed.length, 0);
});

test('haulers and sponsors: shown by area, taps are logged, and Plus members skip sponsor cards', async () => {
  const w = world();
  const base = { blurb: '', phone: '612-555-0100', url: 'https://example.com', active: true };
  w.partners.push(
    { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', kind: 'hauler', name: 'Near Hauling', lat: HOME.lat, lng: HOME.lng, km: 30, ...base },
    { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', kind: 'hauler', name: 'Far Hauling', lat: 40, lng: -100, km: 30, ...base },
    { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', kind: 'sponsor', name: 'Thrift Co', lat: HOME.lat, lng: HOME.lng, km: 30, ...base },
    { id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', kind: 'hauler', name: 'Paused', lat: HOME.lat, lng: HOME.lng, km: 30, ...base, active: false },
  );
  const haulers = (await w.call(null, 'GET', 'junk/partners', undefined, { kind: 'hauler', ...NORTH }))?.body as { name: string; km: number }[];
  assert.deepEqual(haulers.map((h) => h.name), ['Near Hauling']);
  assert.equal((await w.call(null, 'GET', 'junk/partners', undefined, { kind: 'nope', ...HOME }))?.status, 400);
  let sponsors = (await w.call(BOB, 'GET', 'junk/partners', undefined, { kind: 'sponsor', ...HOME }))?.body as { name: string }[];
  assert.deepEqual(sponsors.map((s) => s.name), ['Thrift Co']);
  await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  sponsors = (await w.call(BOB, 'GET', 'junk/partners', undefined, { kind: 'sponsor', ...HOME }))?.body as { name: string }[];
  assert.deepEqual(sponsors, []);

  const item = await w.post(ALICE);
  await w.call(ALICE, 'POST', 'junk/partners/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/tap', { itemId: item.id });
  await w.call(null, 'POST', 'junk/partners/cccccccc-cccc-4ccc-8ccc-cccccccccccc/tap');
  assert.deepEqual(w.taps, [
    { partnerId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', userId: ALICE, itemId: item.id },
    { partnerId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', userId: null, itemId: null },
  ]);
});

test('GitHub sign-ins keep new-account limits (Curbsy is Apple or Google only)', async () => {
  const w = world();
  w.providers.set(CARL, 'github');
  for (let k = 0; k < 3; k++) await w.post(CARL, { title: `Chair ${k}` });
  const up = await w.call(CARL, 'POST', 'junk/photos', { image: JPEG });
  const res = await w.call(CARL, 'POST', 'junk/items', { title: 'Chair 4', photos: [(up?.body as { path: string }).path], ...HOME });
  assert.equal(res?.status, 429);
});

test('never shows an email address as a public name, and people can pick their own name', async () => {
  const w = world();
  w.names.set(ALICE, 'alice.smith@privaterelay.appleid.com');
  await w.call(ALICE, 'POST', 'junk/terms', { agree: true });
  const item = await w.post(ALICE);
  assert.equal(w.items.get(item.id)?.ownerName, 'Neighbor');
  w.names.set(BOB, 'Bob Jones');
  await w.call(BOB, 'POST', 'junk/terms', { agree: true });
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' });
  assert.equal(w.messages.at(-1)?.fromName, 'Bob');
  assert.equal((await w.call(ALICE, 'POST', 'junk/name', { name: 'call 612-555-1234' }))?.status, 400);
  const named = await w.call(ALICE, 'POST', 'junk/name', { name: 'Ali' });
  assert.deepEqual(named?.body, { name: 'Ali', customName: true });
  assert.equal(w.items.get(item.id)?.ownerName, 'Ali');
  assert.equal(((await w.call(ALICE, 'GET', 'junk/member'))?.body as { name: string }).name, 'Ali');
  const reset = await w.call(ALICE, 'POST', 'junk/name', { name: '' });
  assert.deepEqual(reset?.body, { name: 'Neighbor', customName: false });
});

test('a banned account can mark its listing taken but not rewrite it or upload photos', async () => {
  const w = world();
  await w.call(ALICE, 'POST', 'junk/terms', { agree: true });
  const item = await w.post(ALICE);
  w.members.set(ALICE, { ...w.members.get(ALICE)!, bannedAt: w.now() });
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}`, { title: 'Something else' }))?.status, 403);
  assert.equal((await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG }))?.status, 403);
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'gone' }))?.status, 200);
});

test('a shared listing has a public page without the poster or the spot', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const res = await w.call(null, 'GET', `junk/public/${item.id}`);
  assert.equal(res?.status, 200);
  const out = res?.body as Record<string, unknown>;
  assert.equal(out.title, 'Oak dresser');
  assert.equal((out.photos as string[]).length, 1);
  assert.equal(out.lat, undefined);
  assert.equal(out.ownerId, undefined);
  assert.equal(out.ownerName, undefined);
  assert.equal((await w.call(null, 'GET', 'junk/public/nope'))?.status, 404);
});

test('"Looking for" posts: ask, neighbors see it, posting one tells the asker, asker closes it', async () => {
  const w = world();
  let res = await w.call(BOB, 'POST', 'junk/wants', { title: 'Crib', note: 'For a new baby', category: 'kids', ...HOME });
  assert.equal(res?.status, 200, String(res?.body));
  const want = res?.body as { id: string };
  res = await w.call(null, 'GET', 'junk/wants', undefined, NORTH);
  const list = res?.body as { id: string; title: string; mine: boolean; lat?: number }[];
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'Crib');
  assert.equal(list[0].lat, undefined);
  const item = await w.post(ALICE, { title: 'Wooden crib', wantId: want.id });
  const note = w.messages.find((m) => m.itemId === item.id);
  assert.ok(note, 'the asker gets a message');
  assert.equal(note!.toId, BOB);
  assert.equal((await w.call(ALICE, 'POST', `junk/wants/${want.id}/close`, {}))?.status, 404, 'only the asker can close it');
  assert.equal((await w.call(BOB, 'POST', `junk/wants/${want.id}/close`, {}))?.status, 200);
  assert.equal(((await w.call(null, 'GET', 'junk/wants', undefined, NORTH))?.body as unknown[]).length, 0);
});

test('"Looking for": 2 open requests free, 5 with Plus; closing one frees a spot', async () => {
  const w = world();
  const ask = (who: string, title: string) => w.call(who, 'POST', 'junk/wants', { title, ...HOME });
  assert.equal((await ask(BOB, 'Crib'))?.status, 200);
  assert.equal((await ask(BOB, 'Boxes'))?.status, 200);
  const third = await ask(BOB, 'Lamp');
  assert.equal(third?.status, 409);
  assert.match(String(third?.body), /Curbsy Plus/);
  const mine = (await w.call(BOB, 'GET', 'junk/wants/mine'))?.body as { limit: number; plus: boolean; wants: { id: string; title: string }[] };
  assert.equal(mine.limit, 2);
  assert.equal(mine.plus, false);
  assert.deepEqual(mine.wants.map((x) => x.title), ['Boxes', 'Crib']);
  assert.equal((await w.call(BOB, 'POST', `junk/wants/${mine.wants[0].id}/close`, {}))?.status, 200);
  assert.equal((await ask(BOB, 'Lamp'))?.status, 200, 'closing one frees a spot');
  // Requests older than 30 days closed on their own and don't count.
  w.tick(31 * 86_400_000);
  assert.equal(((await w.call(BOB, 'GET', 'junk/wants/mine'))?.body as { wants: unknown[] }).wants.length, 0);
  assert.equal((await w.call(null, 'GET', 'junk/wants/mine'))?.status, 401);

  const p = world();
  await p.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  assert.equal(((await p.call(BOB, 'GET', 'junk/wants/mine'))?.body as { limit: number }).limit, 5);
  for (const t of ['Desk', 'Chair', 'Rug', 'Bike', 'Sled']) assert.equal((await p.call(BOB, 'POST', 'junk/wants', { title: t, ...HOME }))?.status, 200, t);
  p.tick(86_400_000 + 1000);
  const sixth = await p.call(BOB, 'POST', 'junk/wants', { title: 'Tent', ...HOME });
  assert.equal(sixth?.status, 409, 'Plus tops out at 5 open');
  assert.doesNotMatch(String(sixth?.body), /get Curbsy Plus/);
});

test('"I have this": offer one of your listings to a request, which starts a chat the asker can answer', async () => {
  const w = world();
  const want = (await w.call(BOB, 'POST', 'junk/wants', { title: 'Dresser', ...HOME }))?.body as { id: string };
  const dresser = await w.post(ALICE, { title: 'Oak dresser' });
  const carls = await w.post(CARL, { title: 'Lamp' });
  const offer = (who: string, itemId: string, note?: string) => w.call(who, 'POST', `junk/wants/${want.id}/offer`, { itemId, ...(note ? { note } : {}) });
  assert.equal((await offer(ALICE, carls.id))?.status, 400, 'only your own listing');
  assert.equal((await offer(BOB, dresser.id))?.status, 400, 'not your own request');
  const res = await offer(ALICE, dresser.id, 'Pick up any evening.');
  assert.equal(res?.status, 200, String(res?.body));
  assert.deepEqual(res?.body, { itemId: dresser.id, otherId: BOB });
  const msg = w.messages.find((m) => m.itemId === dresser.id && m.toId === BOB);
  assert.ok(msg);
  assert.match(msg!.body, /looking for dresser\. I have this oak dresser if you want it\. Pick up any evening\./);
  assert.equal((await offer(ALICE, dresser.id))?.status, 409, 'once per listing');
  assert.equal(((await w.call(ALICE, 'GET', `junk/chat/${dresser.id}/${BOB}`))?.body as { otherName: string }).otherName, 'Bob', 'the chat shows who asked');
  // The asker can answer in that chat, and then the poster can reply.
  assert.equal((await w.call(BOB, 'POST', `junk/chat/${dresser.id}/${ALICE}`, { body: 'Yes please!' }))?.status, 200);
  assert.equal((await w.call(ALICE, 'POST', `junk/chat/${dresser.id}/${BOB}`, { body: 'Great' }))?.status, 200);
  // Blocked people can't offer, and closed requests can't take offers.
  const lamp2 = await w.post(CARL, { title: 'Dresser too' });
  await w.call(BOB, 'POST', 'junk/block', { userId: CARL });
  assert.equal((await offer(CARL, lamp2.id))?.status, 403);
  await w.call(BOB, 'POST', `junk/wants/${want.id}/close`, {});
  const other = await w.post(ALICE, { title: 'Second dresser' });
  assert.equal((await offer(ALICE, other.id))?.status, 404);
});

test('contact messages come back with their replies', async () => {
  const w = world();
  await w.call(ALICE, 'POST', 'junk/contact', { body: 'How do I edit a post?' });
  const res = await w.call(ALICE, 'GET', 'junk/contact');
  assert.equal((res?.body as { body: string }[])[0].body, 'How do I edit a post?');
});

// ---- Stars after a pickup ----

test('Me > Rate your recent pickups: lists the last two weeks, and a skipped pickup can still be rated once', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(0.1));
  await w.call(BOB, 'POST', 'junk/claim/done');
  const claimId = w.claims[0].id;
  type Recent = { recent: { claimId: string; role: string; otherName: string; stars: number | null }[] };
  const recent = async (who: string) => ((await w.call(who, 'GET', 'junk/reviews/recent'))?.body as Recent).recent;
  assert.deepEqual((await recent(ALICE)).map((p) => [p.claimId, p.role, p.otherName, p.stars]), [[claimId, 'gave', 'Bob', null]]);
  assert.deepEqual(await recent(CARL), []);
  // Skipped from the pop-up, then rated later from the Me tab.
  assert.equal((await w.call(ALICE, 'POST', 'junk/reviews', { claimId, skip: true }))?.status, 200);
  assert.equal((await recent(ALICE))[0].stars, 0);
  assert.equal((await w.call(ALICE, 'POST', 'junk/reviews', { claimId, skip: true }))?.status, 409);
  assert.equal((await w.call(ALICE, 'POST', 'junk/reviews', { claimId, stars: 5 }))?.status, 200);
  assert.equal((await recent(ALICE))[0].stars, 5);
  // A real rating is final.
  assert.equal((await w.call(ALICE, 'POST', 'junk/reviews', { claimId, stars: 1 }))?.status, 409);
  const bobCard = ((await w.call(BOB, 'GET', 'junk/member'))?.body as { card: Record<string, unknown> }).card;
  assert.deepEqual([bobCard.rating, bobCard.ratings], [5, 1]);
  assert.equal(w.reviews.length, 1);
  // Gone from the list after two weeks.
  w.tick(15 * 86_400_000);
  assert.deepEqual(await recent(ALICE), []);
});

test('after a pickup both sides can rate each other once, and cards show stars, pickups and badges', async () => {
  const w = world();
  const item = await w.post(ALICE);
  assert.deepEqual(((await w.call(BOB, 'GET', 'junk/reviews'))?.body as { pending: unknown[] }).pending, []);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(0.1));
  const claimId = w.claims[0].id;
  // Not done yet: nothing to rate.
  assert.equal((await w.call(BOB, 'POST', 'junk/reviews', { claimId, stars: 5 }))?.status, 404);
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/done'))?.status, 200);

  const bobs = ((await w.call(BOB, 'GET', 'junk/reviews'))?.body as { pending: { claimId: string; role: string; otherName: string }[] }).pending;
  assert.deepEqual(bobs.map((p) => [p.claimId, p.role, p.otherName]), [[claimId, 'got', 'Alice']]);
  const alices = ((await w.call(ALICE, 'GET', 'junk/reviews'))?.body as { pending: { role: string; otherName: string }[] }).pending;
  assert.deepEqual(alices.map((p) => [p.role, p.otherName]), [['gave', 'Bob']]);

  assert.equal((await w.call(CARL, 'POST', 'junk/reviews', { claimId, stars: 5 }))?.status, 404, 'only the two people in it');
  assert.equal((await w.call(BOB, 'POST', 'junk/reviews', { claimId, stars: 7 }))?.status, 400);
  assert.equal((await w.call(BOB, 'POST', 'junk/reviews', { claimId, stars: 4 }))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', 'junk/reviews', { claimId, stars: 1 }))?.status, 409, 'once per pickup');
  assert.deepEqual(((await w.call(BOB, 'GET', 'junk/reviews'))?.body as { pending: unknown[] }).pending, []);
  // Skipping counts as answered but not as a rating.
  assert.equal((await w.call(ALICE, 'POST', 'junk/reviews', { claimId, skip: true }))?.status, 200);
  assert.deepEqual(((await w.call(ALICE, 'GET', 'junk/reviews'))?.body as { pending: unknown[] }).pending, []);

  const other = await w.post(ALICE, { title: 'Lamp' });
  const card = ((await w.call(CARL, 'GET', `junk/items/${other.id}`))?.body as { owner: Record<string, unknown> }).owner;
  assert.equal(card.rating, 4);
  assert.equal(card.ratings, 1);
  assert.equal(card.pickups, 1);
  assert.equal(card.accountVerified, true, 'Apple sign-in');
  const bobCard = ((await w.call(BOB, 'GET', 'junk/member'))?.body as { card: Record<string, unknown> }).card;
  assert.deepEqual([bobCard.rating, bobCard.ratings, bobCard.pickups], [null, 0, 1]);

  // Too late to rate after two weeks.
  const item3 = await w.post(ALICE, { title: 'Rake' });
  await w.call(CARL, 'POST', `junk/items/${item3.id}/claim`, north(0.1));
  await w.call(CARL, 'POST', 'junk/claim/done');
  w.tick(15 * 86_400_000);
  assert.deepEqual(((await w.call(CARL, 'GET', 'junk/reviews'))?.body as { pending: unknown[] }).pending, []);
  assert.equal((await w.call(CARL, 'POST', 'junk/reviews', { claimId: w.claims[1].id, stars: 5 }))?.status, 400);

  // Deleting an account removes the stars it gave and got.
  assert.equal(w.reviews.length, 2);
  await w.call(BOB, 'DELETE', 'junk/account');
  assert.equal(w.reviews.length, 0);
});

test('Verified badge: Apple sign-in counts, Google needs a confirmed phone', async () => {
  const w = world();
  w.providers.set(BOB, 'google');
  // Saves how each signs in (done when they post).
  await w.post(ALICE);
  await w.post(BOB);
  const card = async (who: string) => ((await w.call(who, 'GET', 'junk/member'))?.body as { card: Record<string, unknown> }).card;
  assert.equal((await card(ALICE)).accountVerified, true);
  assert.equal((await card(BOB)).accountVerified, false);
  assert.equal((await card(BOB)).phoneVerified, false);
});

test('phone check: switched off until texting is set up', async () => {
  const w = world();
  const member = (await w.call(BOB, 'GET', 'junk/member'))?.body as { phoneCheck: boolean; phone: unknown };
  assert.equal(member.phoneCheck, false);
  assert.equal(member.phone, null);
  assert.equal((await w.call(BOB, 'POST', 'junk/phone/start', { phone: '715-555-2671' }))?.status, 503);
});

test('phone check: code by text earns Verified, one number per account, caps and bans', async () => {
  const w = world();
  w.textingOn(true);
  w.providers.set(BOB, 'google');
  w.providers.set(CARL, 'google');
  assert.equal((await w.call(BOB, 'POST', 'junk/phone/start', { phone: '12345' }))?.status, 400);
  assert.equal((await w.call(BOB, 'POST', 'junk/phone/start', { phone: '+44 20 7946 0958' }))?.status, 400, 'US/Canada only');
  assert.equal((await w.call(BOB, 'POST', 'junk/phone/start', { phone: '(876) 555-0199' }))?.status, 400, 'Jamaica (+1 876) is international');
  assert.equal((await w.call(BOB, 'POST', 'junk/phone/start', { phone: '(715) 555-0171' }))?.status, 200);
  assert.equal(w.texted[0].to, '+17155550171');
  assert.equal((await w.call(BOB, 'POST', 'junk/phone/check', { phone: '7155550171', code: '000000' }))?.status, 400);
  const done = await w.call(BOB, 'POST', 'junk/phone/check', { phone: '7155550171', code: w.texted[0].code });
  assert.equal(done?.status, 200, String(done?.body));
  assert.equal((done?.body as { card: { accountVerified: boolean } }).card.accountVerified, true);
  const member = (await w.call(BOB, 'GET', 'junk/member'))?.body as { phone: string; card: { phoneVerified: boolean } };
  assert.equal(member.phone, '0171');
  assert.equal(member.card.phoneVerified, true);
  // Only a hash is stored, never the number.
  assert.ok(!JSON.stringify([...w.members.values()]).includes('7155550171'));

  // Same number on another account: refused.
  assert.equal((await w.call(CARL, 'POST', 'junk/phone/start', { phone: '715 555 0171' }))?.status, 409);
  // A banned account's number can't be reused.
  w.members.get(BOB)!.bannedAt = w.now();
  assert.equal((await w.call(CARL, 'POST', 'junk/phone/start', { phone: '715 555 0171' }))?.status, 403);

  // Three texts a day per account.
  for (const n of ['7155550201', '7155550202']) assert.equal((await w.call(CARL, 'POST', 'junk/phone/start', { phone: n }))?.status, 200);
  assert.equal((await w.call(CARL, 'POST', 'junk/phone/start', { phone: '7155550203' }))?.status, 200);
  assert.equal((await w.call(CARL, 'POST', 'junk/phone/start', { phone: '7155550204' }))?.status, 429);
});

// Anti-faking: pickups, stars and Trusted neighbor only count with real, separate, Verified people.
const D1 = 'aaaaaaaa-0000-4000-8000-000000000001';
const D2 = 'aaaaaaaa-0000-4000-8000-000000000002';
const pickup = async (w: ReturnType<typeof world>, giver: string, taker: string, giverPhone: string | null, takerPhone: string | null, stars = 5, fromKm = 0.1) => {
  w.usePhone(giverPhone);
  const item = await w.post(giver, { title: `Thing ${Math.random()}` });
  w.usePhone(takerPhone);
  assert.equal((await w.call(taker, 'POST', `junk/items/${item.id}/claim`, north(fromKm)))?.status, 200);
  if (fromKm > 0.5) { w.tick(2 * MIN); await w.call(taker, 'POST', 'junk/claim/ping', north(0.05)); }
  assert.equal((await w.call(taker, 'POST', 'junk/claim/done'))?.status, 200);
  const claimId = w.claims[w.claims.length - 1].id;
  assert.equal((await w.call(taker, 'POST', 'junk/reviews', { claimId, stars }))?.status, 200);
  w.usePhone(null);
};
const cardOf = async (w: ReturnType<typeof world>, who: string) =>
  ((await w.call(CARL, 'GET', `junk/items/${(await w.post(who, { title: 'Peek' })).id}`))?.body as { owner: Record<string, unknown> }).owner;

test('pickups and stars between two accounts on the same phone do not count', async () => {
  const w = world();
  await pickup(w, ALICE, BOB, D1, D1);
  const card = await cardOf(w, ALICE);
  assert.deepEqual([card.pickups, card.ratings, card.rating, card.given], [0, 0, null, 0]);
});

test('a real pickup counts; several ratings from one person count once', async () => {
  const w = world();
  await pickup(w, ALICE, BOB, D1, D2, 5);
  await pickup(w, ALICE, BOB, D1, D2, 1);
  const card = await cardOf(w, ALICE);
  assert.deepEqual([card.pickups, card.ratings, card.rating, card.given], [2, 1, 1, 2]);
  // Banned partners stop counting.
  w.members.get(BOB)!.bannedAt = w.now();
  assert.equal((await cardOf(w, ALICE)).pickups, 0);
});

test('Trusted neighbor needs Verified partners: a ring of Gmail accounts gets nothing', async () => {
  const w = world();
  const ids = ['44444444-4444-4444-8444-444444444441', '44444444-4444-4444-8444-444444444442', '44444444-4444-4444-8444-444444444443'];
  ids.forEach((id) => w.members.set(id, { termsAt: '2026-11-01T00:00:00Z', bannedAt: null }));
  ids.forEach((id) => w.providers.set(id, 'google'));
  for (const [k, id] of ids.entries()) await pickup(w, ALICE, id, D1, `bbbbbbbb-0000-4000-8000-00000000000${k}`);
  let card = await cardOf(w, ALICE);
  assert.equal(card.pickups, 3);
  assert.equal(card.verified, false, 'partners are only Google sign-ins');
  // Same three people signed in with Apple: now it counts.
  ids.forEach((id) => w.providers.set(id, 'apple'));
  w.usePhone('bbbbbbbb-0000-4000-8000-000000000000');
  for (const id of ids) await w.post(id, { title: 'Refresh' });
  w.usePhone(null);
  card = await cardOf(w, ALICE);
  assert.equal(card.verified, true);
  // And a Google-only member never gets Trusted neighbor, however many pickups.
  w.providers.set(ALICE, 'google');
  assert.equal((await cardOf(w, ALICE)).verified, false);
});

test('not Verified: new-account limits stay until the first real pickup', async () => {
  const w = world();
  w.providers.set(BOB, 'google');
  for (let k = 0; k < 3; k++) await w.post(BOB, { title: `Chair ${k}` });
  const up = await w.call(BOB, 'POST', 'junk/photos', { image: JPEG });
  assert.equal((await w.call(BOB, 'POST', 'junk/items', { title: 'Chair 4', photos: [(up?.body as { path: string }).path], ...HOME }))?.status, 429);
  // Apple sign-in (older than 48 hours) gets the normal limits.
  for (let k = 0; k < 4; k++) await w.post(ALICE, { title: `Lamp ${k}` });
});

test('Mark available undoes an accidental Taken, also on a multi-item post where everything was marked taken', async () => {
  const w = world();
  const item = await w.post(ALICE, {});
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'pending' }))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(2)))?.status, 409, 'pending pickup holds it');
  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'gone' });
  assert.equal(w.items.get(item.id)!.status, 'gone');
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'available' }))?.status, 200);
  assert.equal(w.items.get(item.id)!.status, 'available');
  const found = (await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as { id: string }[];
  assert.ok(found.some((f) => f.id === item.id), 'back in the feed');

  const multi = await w.post(ALICE, { title: '', category: undefined, pieces: [{ title: 'Chair', category: 'furniture' }, { title: 'Lamp', category: 'home' }] });
  const saved = w.items.get(multi.id)!;
  await w.call(ALICE, 'POST', `junk/items/${multi.id}`, { pieces: saved.pieces.map((p) => ({ ...p, gone: true })) });
  assert.equal(w.items.get(multi.id)!.status, 'gone');
  await w.call(ALICE, 'POST', `junk/items/${multi.id}`, { status: 'available' });
  const back = w.items.get(multi.id)!;
  assert.deepEqual([back.status, back.pieces.map((p) => p.gone)], ['available', [false, false]]);
});

test('"tell me when something is posted near me" saves an anything search', async () => {
  const w = world();
  assert.equal((await w.call(BOB, 'POST', 'junk/searches', { anything: true, ...HOME, miles: 25 }))?.status, 200);
  await w.call(BOB, 'POST', 'junk/purchases', { transactions: [plusFor(BOB)] });
  await w.call(BOB, 'POST', 'junk/push', { token: 'c'.repeat(64) });
  await w.post(ALICE, { title: 'Pine dresser', fresh: true });
  assert.equal(w.pushed.length, 1);
  assert.equal(w.pushed[0].body, 'Right nearby · new near you');
});

// ---- Start within 5 minutes, or "Hold it for me" ----

type HoldOut = ClaimOut & { held?: boolean; heldUntil?: string | null; startBy?: string | null; canHold?: boolean };

test('a claim nobody starts driving for goes back up after about 5 minutes', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const res = await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(3));
  const c = (res?.body as { claim: HoldOut }).claim;
  assert.ok(c.startBy, 'the claimer is told when to get going by');
  assert.equal(c.held, false);
  w.tick(3 * MIN);
  assert.equal(((await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: ClaimOut }).claim.state, 'active', 'still theirs at 4 minutes');
  w.tick(3 * MIN);
  const seen = (await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: unknown };
  assert.equal(seen.claim, null, 'up for grabs again');
  const mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.match(mine.claim.reason!, /within 5 minutes/);

  // Getting going in time keeps it, and the start-by time goes away.
  const w2 = world();
  const item2 = await w2.post(ALICE);
  await w2.call(BOB, 'POST', `junk/items/${item2.id}/claim`, north(3));
  w2.tick(2 * MIN);
  const r = (await w2.call(BOB, 'POST', 'junk/claim/ping', north(2.6)))?.body as { claim: HoldOut; tracking: boolean };
  assert.equal(r.tracking, true);
  assert.equal(r.claim.startBy, null);
  assert.equal(r.claim.canHold, false, 'no holding once on the way');
  w2.tick(4 * MIN);
  assert.equal(((await w2.call(BOB, 'POST', 'junk/claim/ping', north(1.8)))?.body as { claim: ClaimOut }).claim.state, 'active');
});

test('hold it for me: nothing is judged during the hold, then 5 minutes to get going', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const res = await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, { ...north(3), holdMin: 30 });
  assert.equal(res?.status, 200);
  const c = (res?.body as { claim: HoldOut }).claim;
  assert.equal(c.held, true);
  assert.ok(c.heldUntil);
  assert.equal(c.startBy, null);
  assert.match(w.messages.at(-1)!.body, /hold it for me\? I'll head over in about 30 min/);
  // The poster sees the hold and a rough time, never a distance.
  const owner = (await w.call(ALICE, 'GET', `junk/items/${item.id}`))?.body as { claim: HoldOut };
  assert.equal(owner.claim.held, true);
  assert.ok(owner.claim.heldUntil);
  assert.equal(owner.claim.km, undefined);
  assert.ok(owner.claim.etaMin >= 30);
  // Others only learn it's held.
  const other = (await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: HoldOut };
  assert.equal(other.claim.held, true);
  assert.equal(other.claim.heldUntil, undefined);
  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, north(1)))?.status, 409);

  // Phone off, sitting still, even wandering off for errands: all fine during the hold.
  w.tick(15 * MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(8));
  w.tick(10 * MIN);
  assert.equal(((await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: ClaimOut }).claim.state, 'active');
  // Hold over (about 30 min in): the trip starts from where he is, with 5 minutes to get going.
  w.tick(5 * MIN);
  let mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: HoldOut };
  assert.equal(mine.claim.state, 'active');
  assert.equal(mine.claim.held, false);
  assert.ok(mine.claim.startBy);
  w.tick(2 * MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(7.4));
  w.tick(4 * MIN);
  mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: HoldOut };
  assert.equal(mine.claim.state, 'active', 'heading over after the hold keeps it');

  // Not heading over after a hold releases it.
  const w2 = world();
  const item2 = await w2.post(ALICE);
  await w2.call(BOB, 'POST', `junk/items/${item2.id}/claim`, { ...north(3), holdMin: 15 });
  w2.tick(15 * MIN);
  assert.equal(((await w2.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut }).claim.state, 'active');
  w2.tick(7 * MIN);
  mine = (await w2.call(BOB, 'GET', 'junk/claim'))?.body as { claim: HoldOut };
  assert.equal(mine.claim.state, 'released');
  assert.match(mine.claim.reason!, /within 5 minutes/);
  assert.equal((await w2.call(CARL, 'POST', `junk/items/${item2.id}/claim`, north(1)))?.status, 200);
});

test('a listing the poster marked Pending for someone on the way goes back up when that trip ends', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(3));
  w.tick(MIN);
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'pending' }))?.status, 200);
  w.tick(7 * MIN);
  // Bob never headed over: the first look at the feed releases him and shows the listing up for grabs again.
  const feed = (await w.call(CARL, 'GET', 'junk/items', undefined, { ...NORTH, km: 10 }))?.body as { id: string; status: string }[];
  assert.equal(feed.find((i) => i.id === item.id)?.status, 'available');
  assert.equal(((await w.call(ALICE, 'GET', `junk/items/${item.id}`))?.body as { status: string }).status, 'available');

  // Cancelling the trip does the same.
  const item2 = await w.post(ALICE);
  w.tick(60 * MIN);
  await w.call(CARL, 'POST', `junk/items/${item2.id}/claim`, north(3));
  await w.call(ALICE, 'POST', `junk/items/${item2.id}`, { status: 'pending' });
  await w.call(CARL, 'POST', 'junk/claim/cancel');
  assert.equal(((await w.call(ALICE, 'GET', `junk/items/${item2.id}`))?.body as { status: string }).status, 'available');

  // Pending set before anyone was on the way (held for a friend) stays pending.
  const item3 = await w.post(ALICE);
  await w.call(ALICE, 'POST', `junk/items/${item3.id}`, { status: 'pending' });
  assert.equal(((await w.call(ALICE, 'GET', `junk/items/${item3.id}`))?.body as { status: string }).status, 'pending');
});

test('need more time: holds can be added up to 30 minutes in all, and "Leaving now" ends one', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(3));
  w.tick(2 * MIN);
  // Still at home: ask for 15 more minutes.
  let r = await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: 15 });
  assert.equal(r?.status, 200);
  let c = (r?.body as { claim: HoldOut }).claim;
  assert.equal(c.held, true);
  assert.match(w.messages.at(-1)!.body, /more time/);
  // And more, stacked on the hold, but never past 30 minutes after the claim (longer needs the poster's OK).
  r = await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: 60 });
  c = (r?.body as { claim: HoldOut }).claim;
  const claimedAt = Date.parse(w.claims[0].createdAt);
  assert.equal(Date.parse(c.heldUntil!) - claimedAt, 30 * MIN);
  assert.equal(c.canHold, false);
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: 15 }))?.status, 400, 'that is the longest');
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: -3 }))?.status, 400);
  assert.equal((await w.call(CARL, 'POST', 'junk/claim/hold', { holdMin: 15 }))?.status, 409, 'no claim to hold');
  // Leaving now ends the hold and starts the trip clock.
  r = await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: 0 });
  c = (r?.body as { claim: HoldOut }).claim;
  assert.equal(c.held, false);
  assert.ok(c.startBy);
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: 0 }))?.status, 400, 'already leaving');
  w.tick(MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(2.5));
  // On the way: no more holding.
  r = await w.call(BOB, 'POST', 'junk/claim/hold', { holdMin: 15 });
  assert.equal(r?.status, 400);
  assert.match(String(r?.body), /already on your way/);
  // Arriving during the trip works as always.
  w.tick(3 * MIN);
  await w.call(BOB, 'POST', 'junk/claim/ping', north(0.1));
  assert.equal(((await w.call(BOB, 'POST', 'junk/claim/done'))?.body as { claim: ClaimOut }).claim.state, 'picked_up');
});

test('ask for more time: the poster says yes (hold runs longer) or no (usual rules)', async () => {
  type AskOut = HoldOut & { askMin: number; canAsk?: boolean };
  const w = world();
  const item = await w.post(ALICE);
  // Old apps asking to hold an hour get 30 minutes.
  let r = await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, { ...north(3), holdMin: 60 });
  let c = (r?.body as { claim: AskOut }).claim;
  assert.equal(Date.parse(c.heldUntil!) - Date.parse(w.claims[0].createdAt), 30 * MIN);
  assert.equal(c.canAsk, true);
  assert.equal(c.askMin, 0);
  // Odd amounts aren't asked; 2 hours is.
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/ask', { min: 1000 }))?.status, 400);
  r = await w.call(BOB, 'POST', 'junk/claim/ask', { min: 120 });
  assert.equal(r?.status, 200);
  c = (r?.body as { claim: AskOut }).claim;
  assert.equal(c.askMin, 120);
  assert.equal(c.canAsk, false, 'one request at a time');
  assert.match(w.messages.at(-1)!.body, /about 2 hours longer/);
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/ask', { min: 60 }))?.status, 400);
  // The poster sees the request; others don't.
  const owner = (await w.call(ALICE, 'GET', `junk/items/${item.id}`))?.body as { claim: AskOut };
  assert.equal(owner.claim.askMin, 120);
  const other = (await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: AskOut };
  assert.equal(other.claim.askMin, undefined);
  // Only the poster answers.
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/more-time`, { yes: true }))?.status, 403);
  // Yes: held 2 hours past the end of the 30-minute hold, and nothing is judged until then.
  w.tick(10 * MIN);
  const ans = (await w.call(ALICE, 'POST', `junk/items/${item.id}/more-time`, { claimId: w.claims[0].id, yes: true }))?.body as { claim: AskOut };
  assert.equal(ans.claim.askMin, 0);
  assert.equal(Date.parse(ans.claim.heldUntil!) - Date.parse(w.claims[0].createdAt), 150 * MIN);
  assert.match(w.messages.at(-1)!.body, /hold it about 2 hours longer/);
  assert.equal(w.messages.at(-1)!.toId, BOB);
  assert.equal((await w.call(ALICE, 'POST', `junk/items/${item.id}/more-time`, { yes: true }))?.status, 409, 'already answered');
  w.tick(130 * MIN);
  let mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: AskOut };
  assert.equal(mine.claim.state, 'active');
  assert.equal(mine.claim.held, true);
  // He can ask once more (up to 4 hours extra in all), then no more.
  r = await w.call(BOB, 'POST', 'junk/claim/ask', { min: 240 });
  assert.equal((r?.body as { claim: AskOut }).claim.askMin, 120, 'capped at what is left');
  await w.call(ALICE, 'POST', `junk/items/${item.id}/more-time`, { yes: true });
  assert.equal((await w.call(BOB, 'POST', 'junk/claim/ask', { min: 60 }))?.status, 400, 'that is the most extra time');
  mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: AskOut };
  assert.equal(Date.parse(mine.claim.heldUntil!) - Date.parse(w.claims[0].createdAt), 270 * MIN);

  // No: the claim carries on under the usual rules and the hold ends on time.
  const w2 = world();
  const item2 = await w2.post(ALICE);
  await w2.call(BOB, 'POST', `junk/items/${item2.id}/claim`, { ...north(3), askMin: 60 });
  assert.match(w2.messages.at(-1)!.body, /I can't make it right away. Could you hold it for me about 1 hour longer\?/);
  assert.equal(w2.claims[0].askMin, 60);
  assert.ok(w2.claims[0].holdUntil, 'held 30 minutes while the poster decides');
  await w2.call(ALICE, 'POST', `junk/items/${item2.id}/more-time`, { yes: false });
  assert.match(w2.messages.at(-1)!.body, /can't hold it that long/);
  assert.equal(w2.claims[0].askMin, null);
  w2.tick(37 * MIN);
  mine = (await w2.call(BOB, 'GET', 'junk/claim'))?.body as { claim: AskOut };
  assert.equal(mine.claim.state, 'released');

  // On the way already: nothing to ask for.
  const w3 = world();
  const item3 = await w3.post(ALICE);
  await w3.call(BOB, 'POST', `junk/items/${item3.id}/claim`, north(3));
  w3.tick(MIN);
  await w3.call(BOB, 'POST', 'junk/claim/ping', north(2.5));
  assert.equal((await w3.call(BOB, 'POST', 'junk/claim/ask', { min: 60 }))?.status, 400);
});

test('holds: arriving early during a hold is fine, cancel and re-claim gets no fresh hold', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, { ...north(3), holdMin: 30 });

  // Showing up during the hold: arrived, and Got it works.
  w.tick(5 * MIN);
  const r = (await w.call(BOB, 'POST', 'junk/claim/ping', north(0.1)))?.body as { claim: ClaimOut };
  assert.equal(r.state, undefined);
  assert.equal(r.claim.state, 'arrived');
  assert.equal(((await w.call(BOB, 'POST', 'junk/claim/done'))?.body as { claim: ClaimOut }).claim.state, 'picked_up');

  // Cancel a hold and claim again: no new hold (leaving now is fine).
  const w2 = world();
  const item2 = await w2.post(ALICE);
  await w2.call(CARL, 'POST', `junk/items/${item2.id}/claim`, { ...north(3), holdMin: 60 });
  w2.tick(50 * MIN);
  await w2.call(CARL, 'POST', 'junk/claim/cancel');
  const again = await w2.call(CARL, 'POST', `junk/items/${item2.id}/claim`, { ...north(3), holdMin: 60 });
  assert.equal(again?.status, 400);
  assert.match(String(again?.body), /held this one/);
  assert.equal((await w2.call(CARL, 'POST', `junk/items/${item2.id}/claim`, north(3)))?.status, 200);
});

// ---- Breaking the pickup flow on purpose ----

test('poster marks it taken by mistake and undoes it: the person who was coming can claim again right away', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(3));
  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'gone' });
  const ping = (await w.call(BOB, 'POST', 'junk/claim/ping', north(2.5)))?.body as { claim: ClaimOut; tracking: boolean };
  assert.equal(ping.tracking, false, 'the phone stops tracking');
  assert.equal(ping.claim.state, 'item_gone');
  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'available' });
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(2.5)))?.status, 200);
});

test('poster marks it taken while the claimer is there: counts as a pickup', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, north(0.1));
  await w.call(ALICE, 'POST', `junk/items/${item.id}`, { status: 'gone' });
  const mine = (await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut };
  assert.equal(mine.claim.state, 'picked_up');
  // While someone only on the way just loses it.
  const item2 = await w.post(ALICE, { title: 'Bike' });
  await w.call(CARL, 'POST', `junk/items/${item2.id}/claim`, north(3));
  await w.call(ALICE, 'POST', `junk/items/${item2.id}`, { status: 'gone' });
  assert.equal(((await w.call(CARL, 'GET', 'junk/claim'))?.body as { claim: ClaimOut }).claim.state, 'item_gone');
});

test('blocking ends a trip between the two people, either way', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, { ...north(3), holdMin: 30 });
  await w.call(ALICE, 'POST', 'junk/block', { userId: BOB });
  assert.equal(((await w.call(BOB, 'GET', 'junk/claim'))?.body as { claim: ClaimOut }).claim.state, 'owner_released');
  assert.equal(((await w.call(CARL, 'GET', `junk/items/${item.id}`))?.body as { claim: unknown }).claim, null);

  const item2 = await w.post(ALICE, { title: 'Bike' });
  await w.call(CARL, 'POST', `junk/items/${item2.id}/claim`, north(3));
  await w.call(CARL, 'POST', 'junk/block', { userId: ALICE });
  assert.equal(((await w.call(CARL, 'GET', 'junk/claim'))?.body as { claim: ClaimOut }).claim.state, 'cancelled');
});

test('free accounts learn how many brand-new posts nearby are in the Plus early look, and when they open', async () => {
  const w = world();
  await w.post(ALICE, { fresh: true, category: 'home', title: 'Rug' });
  const feed = (await w.call(BOB, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as unknown[];
  assert.equal(feed.length, 0, 'hidden from free accounts at first');
  const early = (await w.call(BOB, 'GET', 'junk/items/early', undefined, { ...HOME, km: 10 }))?.body as { count: number; opensAt: string };
  assert.equal(early.count, 1);
  assert.ok(Date.parse(early.opensAt) > Date.parse(w.now()));
  assert.equal(((await w.call(BOB, 'GET', 'junk/items/early', undefined, { ...HOME, km: 10, category: 'electronics' }))?.body as { count: number }).count, 0, 'same filters as the feed');
  assert.equal(((await w.call(ALICE, 'GET', 'junk/items/early', undefined, { ...HOME, km: 10 }))?.body as { count: number }).count, 0, 'your own always show');
  assert.equal((await w.call(BOB, 'GET', 'junk/items/early', undefined, {}))?.status, 400);
  w.tick(31 * MIN);
  assert.equal(((await w.call(BOB, 'GET', 'junk/items/early', undefined, { ...HOME, km: 10 }))?.body as { count: number }).count, 0);
  assert.equal(((await w.call(BOB, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as unknown[]).length, 1);
});

test('messages: edit within 15 minutes, unsend within 2, originals kept privately', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const sent = (await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' }))?.body as { id: string; canEdit?: boolean };
  assert.equal(sent.canEdit, true);
  const url = `junk/chat/${item.id}/${ALICE}/${sent.id}`;
  // Only the sender.
  assert.equal((await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}/${sent.id}`, { body: 'Hacked' }))?.status, 403);
  const edited = await w.call(BOB, 'POST', url, { body: 'Still there? I can come at 5.' });
  assert.equal(edited?.status, 200, String(edited?.body));
  assert.ok((edited!.body as { editedAt?: string }).editedAt);
  assert.equal((await w.call(BOB, 'POST', url, { body: 'Still there? I can come at 5.' }))?.status, 400, 'no change');
  // The other person sees the new text marked edited, never the original.
  const chat = (await w.call(ALICE, 'GET', `junk/chat/${item.id}/${BOB}`))?.body as { messages: { body: string; editedAt?: string; canEdit?: boolean }[] };
  assert.equal(chat.messages[0].body, 'Still there? I can come at 5.');
  assert.ok(chat.messages[0].editedAt);
  assert.equal(chat.messages[0].canEdit, undefined);
  assert.deepEqual(w.chatKept.map((r) => [r.app, r.kind, r.original.body, r.userId]), [['curbsy', 'edited', 'Still there?', BOB]]);
  // Past 2 minutes: no unsend. Past 15: no edit.
  const late = await w.call(BOB, 'POST', url, { unsend: true });
  assert.equal(late?.status, 400);
  assert.match(String(late?.body), /2 minutes/);
  w.tick(15 * 60_000);
  const lateEdit = await w.call(BOB, 'POST', url, { body: 'changed my mind' });
  assert.equal(lateEdit?.status, 400);
  assert.match(String(lateEdit?.body), /15 minutes/);

  // Unsend a fresh one: everyone sees "Message unsent", the inbox too.
  const second = (await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'oops wrong chat' }))?.body as { id: string };
  const gone = await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}/${second.id}`, { unsend: true });
  assert.equal(gone?.status, 200, String(gone?.body));
  assert.deepEqual(gone!.body, { id: second.id, body: 'Message unsent', mine: true, createdAt: (gone!.body as { createdAt: string }).createdAt, unsent: true });
  const after = (await w.call(ALICE, 'GET', `junk/chat/${item.id}/${BOB}`))?.body as { messages: { body: string; unsent?: boolean }[] };
  assert.deepEqual(after.messages.at(-1), { ...after.messages.at(-1), body: 'Message unsent', unsent: true });
  assert.equal(JSON.stringify(after).includes('oops wrong chat'), false);
  const inbox = (await w.call(ALICE, 'GET', 'junk/inbox'))?.body as { last: { body: string } }[];
  assert.equal(inbox[0].last.body, 'Message unsent');
  assert.equal(w.chatKept.at(-1)!.original.body, 'oops wrong chat');
  assert.equal((await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}/${second.id}`, { body: 'again' }))?.status, 400, 'unsent can\'t be edited');
});

test('messages: rude edits are refused and Curbsy trip messages can only be unsent', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const sent = (await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'hi' }))?.body as { id: string };
  const url = `junk/chat/${item.id}/${ALICE}/${sent.id}`;
  assert.equal((await w.call(BOB, 'POST', url, { body: 'hi (sent by Curbsy)' }))?.status, 400);
  const id = '00000000-0000-4000-8000-00000000abcd';
  w.messages.push({ id, itemId: item.id, fromId: BOB, toId: ALICE, fromName: 'Bob', body: "I'm on my way to pick up this, about 5 min out. (sent by Curbsy)", createdAt: w.now(), readAt: null });
  const auto = `junk/chat/${item.id}/${ALICE}/${id}`;
  assert.equal((await w.call(BOB, 'POST', auto, { body: 'I am a robot' }))?.status, 400);
  assert.equal((await w.call(BOB, 'POST', auto, { unsend: true }))?.status, 200);
});

test('Terms: agreeing to the older Terms asks once more; Report this person says who and which chat', async () => {
  const w = world();
  w.members.set(BOB, { termsAt: '2026-11-01T00:00:00Z', termsVersion: 1, bannedAt: null });
  assert.equal((await w.call(BOB, 'GET', 'junk/member'))?.body && ((await w.call(BOB, 'GET', 'junk/member'))!.body as { terms: boolean }).terms, false);
  const item = await w.post(ALICE);
  assert.equal((await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' }))?.status, 428);
  assert.equal((await w.call(BOB, 'POST', 'junk/terms', { agree: true }))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Still there?' }))?.status, 200);

  assert.equal((await w.call(ALICE, 'POST', 'junk/contact', { body: 'He asked me for a gift card', aboutId: BOB, itemId: item.id }))?.status, 200);
  const f = w.feedback.at(-1)!;
  assert.equal(f.kind, 'person');
  assert.equal(f.aboutId, BOB);
  assert.equal(f.itemId, item.id);
  // A plain Contact message stays a contact message.
  await w.call(ALICE, 'POST', 'junk/contact', { body: 'How do I change my name?' });
  assert.equal(w.feedback.at(-1)!.kind, 'contact');
  assert.equal(w.feedback.at(-1)!.aboutId, null);
});

test('Terms v2: older App Store builds aren\'t stuck on screens that can\'t show the Terms sheet', async () => {
  const w = world();
  w.members.set(BOB, { termsAt: '2026-11-01T00:00:00Z', termsVersion: 1, bannedAt: null });
  const member = (await w.call(BOB, 'GET', 'junk/member'))?.body as { terms: boolean; termsUpdated?: boolean };
  assert.equal(member.terms, false);
  assert.equal(member.termsUpdated, true, 'the app pops up the updated Terms');
  const want = { title: 'Free dresser', category: 'furniture', ...HOME };
  // Old build: "Ask neighbors" works on the older agreement; posting still asks (its sheet shows there).
  assert.equal((await w.call(BOB, 'POST', 'junk/wants', want))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', 'junk/items', { title: 'Lamp', category: 'furniture', ...HOME }))?.status, 428);
  // New build says it can show the sheet anywhere, so the newest Terms are needed everywhere.
  w.newApp(true);
  const res = await w.call(BOB, 'POST', 'junk/wants', want);
  assert.equal(res?.status, 428);
  assert.match(String(res?.body), /tap I agree/);
  assert.equal((await w.call(BOB, 'POST', 'junk/terms', { agree: true }))?.status, 200);
  assert.equal((await w.call(BOB, 'POST', 'junk/wants', want))?.status, 200);
  assert.equal(((await w.call(BOB, 'GET', 'junk/member'))?.body as { termsUpdated?: boolean }).termsUpdated, undefined);
  // Never agreed: asked everywhere, old build or new.
  w.newApp(false);
  assert.equal((await w.call(CARL, 'POST', 'junk/terms', { agree: true }))?.status, 200);
  w.members.delete(CARL);
  assert.equal((await w.call(CARL, 'POST', 'junk/wants', want))?.status, 428);
});

test('badges: first 50 posters are Founders (numbered once), giver levels come from real giveaways', async () => {
  const w = world();
  const first = await w.call(ALICE, 'POST', 'junk/items', { title: 'x' }); // bad post (no photo): no badge
  assert.notEqual(first?.status, 200);
  const alice = await w.call(ALICE, 'POST', 'junk/items', await (async () => {
    const up = await w.call(ALICE, 'POST', 'junk/photos', { image: JPEG });
    return { title: 'Lamp', photos: [(up?.body as { path: string }).path], ...HOME };
  })());
  assert.equal((alice?.body as { newFounder: number | null }).newFounder, 1);
  await w.post(ALICE, { title: 'Second' });
  assert.equal((w.members.get(ALICE) as { founderNo?: number }).founderNo, 1, 'still #1, not a new number');
  await w.post(BOB, { title: 'Chair' });
  let card = await cardOf(w, ALICE);
  assert.deepEqual([card.founderNo, card.giverLevel], [1, 0]);
  assert.equal((await cardOf(w, BOB)).founderNo, 2);
  // Giveaways with a real partner who actually travelled count toward Giver (same-phone pickups never count, tested
  // above). A "pickup" by someone already at the giver's place counts as a pickup but not toward badges.
  await pickup(w, ALICE, BOB, D1, D2, 5, 0.1);
  card = await cardOf(w, ALICE);
  assert.deepEqual([card.given, card.badgeGiven, card.giverLevel], [1, 0, 0]);
  // One person counts at most 3 times.
  for (let k = 0; k < 4; k++) await pickup(w, ALICE, BOB, D1, D2, 5, 2);
  card = await cardOf(w, ALICE);
  assert.deepEqual([card.given, card.badgeGiven, card.giverLevel], [5, 3, 0]);
  w.members.set(CARL, { termsAt: '2026-11-01T00:00:00Z', termsVersion: 2, bannedAt: null } as never);
  await pickup(w, ALICE, CARL, D1, 'aaaaaaaa-0000-4000-8000-000000000003', 5, 2);
  card = await cardOf(w, ALICE);
  assert.deepEqual([card.badgeGiven, card.giverLevel], [4, 0]);
  await pickup(w, ALICE, CARL, D1, 'aaaaaaaa-0000-4000-8000-000000000003', 5, 2);
  card = await cardOf(w, ALICE);
  assert.deepEqual([card.badgeGiven, card.giverLevel], [5, 1]);
  // Takers don't earn giver badges.
  assert.equal((await cardOf(w, BOB)).giverLevel, 0);
  // Curbsy Plus: "+" badge only while it's on.
  assert.equal(card.plus, false);
  w.plusRows.push({ userId: ALICE, productId: 'comp', expiresAt: '2099-01-01T00:00:00Z' } as never);
  assert.equal((await cardOf(w, ALICE)).plus, true);
  // Banned: no Founder badge shown.
  w.members.get(ALICE)!.bannedAt = w.now();
  assert.equal((await cardOf(w, BOB)).founderNo, 2);
});

test('badges: Founder numbers stop at 50', async () => {
  const w = world();
  const ids = Array.from({ length: 51 }, (_, k) => `66666666-0000-4000-8000-${String(k).padStart(12, '0')}`);
  ids.forEach((id) => w.members.set(id, { termsAt: '2026-11-01T00:00:00Z', termsVersion: 2, bannedAt: null } as never));
  for (const [k, id] of ids.entries()) {
    w.usePhone(`cccccccc-0000-4000-8000-${String(k).padStart(12, '0')}`);
    await w.post(id, { title: `Thing ${k}` });
  }
  w.usePhone(null);
  const nos = ids.map((id) => (w.members.get(id) as { founderNo?: number }).founderNo ?? null);
  assert.equal(nos[0], 1);
  assert.equal(nos[49], 50);
  assert.equal(nos[50], null);
});

/** An hourly forecast in Central time: `wet` maps hours from now to a chance of rain. */
const hourly = (wet: Record<number, number>, words = 'Rain Likely') => (nowMs: number) => {
  const first = Math.floor(nowMs / 3_600_000) * 3_600_000;
  return { properties: { periods: Array.from({ length: 48 }, (_, h) => ({
    startTime: `${new Date(first + (h - 6) * 3_600_000).toISOString().slice(0, 19)}-06:00`,
    probabilityOfPrecipitation: { value: wet[h] ?? 0 }, shortForecast: wet[h] ? words : 'Sunny',
  })) } };
};

test('rain forecast: next wet hour on the local clock, snow, already raining, and when alerts go out', () => {
  const now = Date.parse('2026-11-08T18:20:00Z'); // 12:20 PM Central
  let f = readForecast(hourly({ 2: 60 })(now), now)!;
  assert.deepEqual(f, { hour: 12, wetNow: false, wet: { at: '2026-11-08T20:00:00.000Z', clock: '2 PM', kind: 'rain' } });
  assert.equal(alertDue(f, now), true);
  f = readForecast(hourly({ 6: 90 }, 'Heavy Snow Showers')(now), now)!;
  assert.equal(f.wet!.kind, 'snow');
  assert.equal(readForecast(hourly({ 6: 90 }, 'Rain And Snow Likely')(now), now)!.wet!.kind, 'rain');
  assert.equal(alertDue(f, now), false, 'too far off at noon');
  assert.equal(readForecast(hourly({ 3: 40 })(now), now)!.wet, null, 'a small chance is not rain');
  assert.equal(readForecast(hourly({ 30: 90 })(now), now)!.wet, null, 'tomorrow night is too far off');
  f = readForecast(hourly({ 0: 90, 1: 90 })(now), now)!;
  assert.equal(f.wetNow, true);
  assert.equal(alertDue(f, now), false, 'too late');
  // 7 PM looks through the night; 2 AM never wakes anyone.
  const evening = Date.parse('2026-11-09T01:10:00Z');
  assert.equal(alertDue(readForecast(hourly({ 8: 80 })(evening), evening)!, evening), true);
  const night = Date.parse('2026-11-09T08:10:00Z');
  assert.equal(alertDue(readForecast(hourly({ 1: 80 })(night), night)!, night), false);
  assert.equal(readForecast({ title: 'Not Found' }, now), null);
  const base = { handoff: 'porch' as const, placeName: '', pickup: '' };
  assert.equal(isOutside({ ...base, outside: null, pickup: 'On the curb, any time' }), true);
  assert.equal(isOutside({ ...base, outside: null }), false);
  assert.equal(isOutside({ ...base, outside: false, pickup: 'On the curb' }), false);
  assert.equal(isOutside({ ...base, outside: true, handoff: 'meet' }), false);
});

test('rain alerts: the poster and neighbors who want it each hear once; indoor stuff and people on the way stay quiet', async () => {
  const w = world();
  for (const [who, c] of [[ALICE, 'a'], [BOB, 'b'], [CARL, 'c']]) await w.call(who, 'POST', 'junk/push', { token: c.repeat(64) });
  await w.call(BOB, 'POST', 'junk/searches', { q: 'dresser', ...HOME, miles: 10 });
  await w.call(CARL, 'POST', 'junk/searches', { q: 'piano', ...HOME, miles: 10 });
  w.freeAlerts.set(BOB, 'x');
  const dresser = await w.post(ALICE, { outside: true });
  const chair = await w.post(ALICE, { title: 'Desk chair', tags: [], description: '', outside: true });
  await w.post(ALICE, { title: 'Oak dresser two', outside: false });
  w.tick(3 * 3_600_000); // noon Central
  w.pushed.length = 0;
  w.weather(hourly({ 2: 70 }));
  const res = await w.call(null, 'POST', 'junk/tick');
  assert.deepEqual((res?.body as { rain: unknown }).rain, { checked: 1, owners: 1, neighbors: 1 });
  assert.equal(w.lookups.length, 2, 'one spot, one lookup for everything in it');
  assert.match(w.lookups[0], /points\/44\.98,-93\.2[67]$/);
  const bob = w.pushed.find((p) => p.tokens[0].startsWith('b'))!;
  assert.equal(bob.title, 'Grab it before the rain: Oak dresser');
  assert.equal(bob.path, `/junk/item/${dresser.id}`);
  const alice = w.pushed.find((p) => p.tokens[0].startsWith('a'))!;
  assert.match(alice.title, /^Rain expected around 2 PM$/);
  assert.equal(alice.body, '2 things you posted are still outside. Cover them up or bring them in.');
  assert.equal(w.pushed.length, 2, 'Carl wants a piano');

  // Browse and the listing show it; indoor listings don't.
  const list = (await w.call(null, 'GET', 'junk/items', undefined, { ...HOME, km: 10 }))?.body as { title: string; wet: { clock: string } | null }[];
  assert.deepEqual(list.map((i) => `${i.title}: ${i.wet?.clock ?? 'dry'}`).sort(), ['Desk chair: 2 PM', 'Oak dresser two: dry', 'Oak dresser: 2 PM']);
  assert.equal(((await w.call(null, 'GET', `junk/items/${chair.id}`))?.body as { wet: { kind: string } }).wet.kind, 'rain');

  // Checked again only after an hour, and nobody is told twice.
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.lookups.length, 2);
  w.tick(60 * MIN);
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.lookups.length, 3);
  assert.equal(w.pushed.length, 2);
  // Someone is already on the way: neighbors aren't sent after it.
  const y = world();
  await y.call(BOB, 'POST', 'junk/push', { token: 'b'.repeat(64) });
  await y.call(BOB, 'POST', 'junk/searches', { q: 'dresser', ...HOME, miles: 10 });
  y.freeAlerts.set(BOB, 'x');
  const taken = await y.post(ALICE, { outside: true });
  y.tick(3 * 3_600_000);
  await y.call(CARL, 'POST', `junk/items/${taken.id}/claim`, { ...NORTH });
  y.weather(hourly({ 2: 70 }));
  y.pushed.length = 0;
  await y.call(null, 'POST', 'junk/tick');
  assert.equal(y.claims.length, 1);
  assert.equal(y.pushed.length, 0);

  // An outage keeps the last answer and never breaks the tick.
  w.weather('down');
  w.tick(20 * MIN);
  w.tick(40 * MIN);
  assert.equal((await w.call(null, 'POST', 'junk/tick'))?.status, 200);
});

test('"It\'s covered now": neighbors see it is covered, the rain alerts stop, and editing keeps it', async () => {
  type Out = { outside: boolean; wet: { clock: string } | null; covered: { at: string; wet: { clock: string } | null } | null };
  const w = world();
  for (const [who, c] of [[ALICE, 'a'], [BOB, 'b']]) await w.call(who, 'POST', 'junk/push', { token: c.repeat(64) });
  await w.call(BOB, 'POST', 'junk/searches', { q: 'dresser', ...HOME, miles: 10 });
  w.freeAlerts.set(BOB, 'x');
  const item = await w.post(ALICE, { outside: true });
  const url = `junk/items/${item.id}`;
  const seen = async (who: string) => (await w.call(who, 'GET', url))?.body as Out;
  w.tick(3 * 3_600_000); // noon Central
  w.weather(hourly({ 8: 70 }));
  await w.call(null, 'POST', 'junk/tick');
  assert.equal((await seen(BOB)).wet?.clock, '8 PM');
  assert.equal((await seen(BOB)).covered, null);

  // Only the poster can say so. The answer carries the forecast, so the page doesn't lose it.
  assert.equal((await w.call(BOB, 'POST', url, { covered: true }))?.status, 403);
  const done = (await w.call(ALICE, 'POST', url, { covered: true }))?.body as Out;
  assert.equal(done.wet, null, 'older apps stop warning');
  assert.equal(done.covered?.wet?.clock, '8 PM');
  assert.equal((await seen(BOB)).covered?.wet?.clock, '8 PM');
  assert.equal((await seen(BOB)).outside, false);

  // Rain gets close: nobody is alerted, and the forecast stays fresh.
  w.pushed.length = 0;
  w.tick(6 * 3_600_000);
  w.weather(hourly({ 2: 70 }));
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.pushed.length, 0);
  assert.equal((await seen(BOB)).covered?.wet?.clock, '8 PM');

  // The edit form sends its unticked "outside, not covered": still covered. Other changes keep it too.
  await w.call(ALICE, 'POST', url, { outside: false, handoff: 'porch' });
  await w.call(ALICE, 'POST', url, { status: 'pending' });
  assert.ok((await seen(ALICE)).covered);
  // Uncovered again: the warning is back and the alerts go out.
  const off = (await w.call(ALICE, 'POST', url, { covered: false, status: 'available' }))?.body as Out;
  assert.equal(off.covered, null);
  assert.equal(off.wet?.clock, '8 PM');
  w.tick(60 * MIN);
  w.weather(hourly({ 1: 70 }));
  await w.call(null, 'POST', 'junk/tick');
  assert.equal(w.pushed.length, 2);
  // Ticking the box, or switching to meeting up, clears it; something that isn't outside can't be covered.
  await w.call(ALICE, 'POST', url, { covered: true });
  assert.equal(((await w.call(ALICE, 'POST', url, { outside: true }))?.body as Out).covered, null);
  await w.call(ALICE, 'POST', url, { covered: true });
  assert.equal(((await w.call(ALICE, 'POST', url, { handoff: 'meet' }))?.body as Out).covered, null);
  assert.equal(((await w.call(ALICE, 'POST', url, { covered: true }))?.body as Out).covered, null);
});

test('message alerts: both people hear about new messages, with alerts on, and never your own', async () => {
  const w = world();
  const item = await w.post(ALICE);
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'Is this still available?' });
  assert.equal(w.pushed.length, 0, 'alerts off: nothing sent, the message still saves');
  assert.equal(w.messages.length, 1);

  await w.call(ALICE, 'POST', 'junk/push', { token: 'a'.repeat(64) });
  await w.call(BOB, 'POST', 'junk/push', { token: 'b'.repeat(64) });
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: `Hello\n\n${'x'.repeat(400)}` });
  assert.equal(w.pushed.length, 1);
  assert.deepEqual([w.pushed[0].tokens, w.pushed[0].title, w.pushed[0].path], [['a'.repeat(64)], 'Bob · Oak dresser', `/junk/chat/${item.id}/${BOB}`]);
  assert.equal([...w.pushed[0].body].length, 160);
  assert.match(w.pushed[0].body, /^Hello x+…$/);

  await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}`, { body: 'Yes, come by!' });
  assert.deepEqual(w.pushed[1], { tokens: ['b'.repeat(64)], title: 'Alice · Oak dresser', body: 'Yes, come by!', path: `/junk/chat/${item.id}/${ALICE}` });

  // Blocked people can't reach you, and a signed-out phone hears nothing more (only that account's own token goes).
  await w.call(BOB, 'POST', 'junk/push/off', { token: 'a'.repeat(64) });
  assert.equal(w.tokens.length, 2);
  await w.call(ALICE, 'POST', 'junk/push/off', { token: 'a'.repeat(64) });
  await w.call(BOB, 'POST', `junk/chat/${item.id}/${ALICE}`, { body: 'On Tuesday?' });
  assert.equal(w.pushed.length, 2);
  await w.call(BOB, 'POST', 'junk/block', { userId: ALICE });
  assert.equal((await w.call(ALICE, 'POST', `junk/chat/${item.id}/${BOB}`, { body: 'Hi' }))?.status, 403);
  assert.equal(w.pushed.length, 2);
});

test('trip alerts: the poster hears when someone is on the way, holds, asks for time, leaves or cancels', async () => {
  const w = world();
  const item = await w.post(ALICE);
  const path = `/junk/item/${item.id}`;
  await w.call(ALICE, 'POST', 'junk/push', { token: 'a'.repeat(64) });
  const near = { lat: HOME.lat + 0.05, lng: HOME.lng };
  assert.equal((await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, near))?.status, 200);
  assert.deepEqual(w.pushed, [{ tokens: ['a'.repeat(64)], title: 'Bob is on the way', body: 'About 10 min out, picking up: Oak dresser', path }]);
  await w.call(BOB, 'POST', `junk/items/${item.id}/claim`, near);
  await w.call(BOB, 'POST', 'junk/claim/ping', near);
  assert.equal(w.pushed.length, 1, 'tapping again or a position update sends nothing');
  await w.call(BOB, 'POST', 'junk/claim/cancel');
  assert.deepEqual([w.pushed[1].title, w.pushed[1].body], ['Bob isn\'t coming after all', 'They cancelled their trip for: Oak dresser']);

  assert.equal((await w.call(CARL, 'POST', `junk/items/${item.id}/claim`, { ...near, holdMin: 15 }))?.status, 200);
  assert.deepEqual([w.pushed[2].title, w.pushed[2].body], ['Carl is coming in a bit', 'They\'ll head over in about 15 min for: Oak dresser']);
  await w.call(CARL, 'POST', 'junk/claim/ask', { min: 60 });
  assert.deepEqual([w.pushed[3].title, w.pushed[3].body], ['Carl asked for more time', 'Can you hold your Oak dresser about 1 hour longer? Tap to say yes or no.']);
  await w.call(CARL, 'POST', 'junk/push', { token: 'c'.repeat(64) });
  await w.call(ALICE, 'POST', `junk/items/${item.id}/more-time`, { yes: true });
  assert.deepEqual(w.pushed[4], { tokens: ['c'.repeat(64)], title: 'Alice · Oak dresser', body: 'Sure, I\'ll hold it about 1 hour longer for you.', path: `/junk/chat/${item.id}/${ALICE}` });
  await w.call(CARL, 'POST', 'junk/claim/hold', { holdMin: 0 });
  assert.deepEqual(w.pushed[5], { tokens: ['a'.repeat(64)], title: 'Carl is on the way', body: 'About 10 min out, picking up: Oak dresser', path });
  assert.equal(w.pushed.length, 6);
});
