// Playoff league: a separate, simple fantasy league for the NFL playoffs (Tyler's group runs one every January).
// One snake draft (one player per roster spot, no bench, no waivers), only players from playoff teams, points
// for every playoff round added up through the Super Bowl, weekly challenges, and a buy-in tracker (Venmo link
// to the organizer plus "I paid" / "Got it"). Built beside the regular auction leagues and their draft room,
// which it does not touch.
//
// Routes (all need sign-in): GET/POST playoff, GET/DELETE playoff/:id, POST playoff/:id/<action>.
// Anyone signed in who has the league's link can view it (and it then shows in their list).

import type { Ctx, Res } from './handlers.ts';
import type { Player } from './models.ts';

export const ROUNDS = ['WC', 'DIV', 'CONF', 'SB'] as const;
export type Round = typeof ROUNDS[number];
export const ROUND_NAMES: Record<Round, string> = { WC: 'Wild Card', DIV: 'Divisional', CONF: 'Conference', SB: 'Super Bowl' };
export const DEFAULT_SLOTS = ['QB', 'RB', 'WR', 'WR', 'TE', 'FLX', 'FLX', 'K', 'DEF'];
const SLOT_TYPES = ['QB', 'RB', 'WR', 'TE', 'FLX', 'K', 'DEF'];
const FLEX_OK = ['RB', 'WR', 'TE'];
export const NFL_TEAMS = [
  'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE', 'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV', 'MIA', 'MIN', 'NE', 'NO', 'NYG', 'NYJ', 'PHI', 'PIT', 'SEA', 'SF', 'TB', 'TEN', 'WAS',
];

export interface Challenge { key: string; round: Round; title: string }
// From the league's rules sheet: two $10 challenges each round.
export const DEFAULT_CHALLENGES: Challenge[] = [
  { key: 'wc-def', round: 'WC', title: 'Highest fantasy scoring defense' },
  { key: 'wc-elim', round: 'WC', title: 'Highest fantasy scoring eliminated player' },
  { key: 'div-td', round: 'DIV', title: 'Longest TD scoring play (passing yards do not count)' },
  { key: 'div-yds', round: 'DIV', title: 'Player with the most rush + receiving yards' },
  { key: 'conf-pts', round: 'CONF', title: 'Player to score the most game points (D/ST players count for DEF, not the kicker)' },
  { key: 'conf-low', round: 'CONF', title: 'Lowest weekly total fantasy score (needs at least 1 active player)' },
  { key: 'sb-guess', round: 'SB', title: 'Closest Super Bowl score prediction (right winner, then closest total)' },
  { key: 'sb-late', round: 'SB', title: 'Lowest drafted player to score fantasy points (negative counts)' },
];

// Rules sheet: each team is randomly given one of the last bowl games; its total score sets the draft order.
export const DEFAULT_BOWLS = [
  'Citrus Bowl', 'Sugar Bowl', "Duke's Mayo Bowl", 'Armed Forces Bowl', 'ReliaQuest Bowl', 'Las Vegas Bowl', 'Alamo Bowl',
  'Rose Bowl', 'Independence Bowl', 'Cotton Bowl', 'Liberty Bowl', 'Sun Bowl', 'Holiday Bowl', 'Orange Bowl',
];

export interface BowlOffer { id: string; fromTeam: string; toTeam: string; at: string }

export interface PlayoffTeamSeed { team: string; seed: number; conf: 'AFC' | 'NFC' }
export interface PickedPlayer { id: string; name: string; position: string; team: string }
export interface Pick { n: number; round: number; teamId: string; player: PickedPlayer; slot: string; at: string; by: string }
export interface FantasyTeam {
  id: string;
  name: string;
  ownerId: string | null;
  ownerName: string | null;
  bowl: string;
  /** The bowl the random draw gave this team, when it was traded away since. */
  bowlDrawn?: string;
  bowlPoints: number | null;
  bowlHigh: number | null;
  paid: 'no' | 'marked' | 'yes';
  paidAt: string | null;
  prediction: { winner: string; winnerScore: number; loserScore: number } | null;
}
export interface Settings {
  draftAt: string;
  slots: string[];
  scoring: 'std' | 'half' | 'ppr';
  buyIn: number;
  payouts: number[];
  challengePrize: number;
  venmo: string;
  playoffTeams: PlayoffTeamSeed[];
  sleeperWeeks: Record<Round, number>;
  challenges: Challenge[];
  notes: string;
  bowls: string[];
  /** Members may offer and accept bowl swaps (organizer closes it once the games start). */
  bowlTradesOpen: boolean;
}
export interface PlayoffLeague {
  id: string;
  name: string;
  season: number;
  commissionerId: string;
  commissionerName: string;
  createdAt: string;
  updatedAt: string;
  settings: Settings;
  teams: FantasyTeam[];
  draft: { status: 'setup' | 'live' | 'done'; order: string[]; picks: Pick[]; startedAt: string | null; doneAt: string | null };
  eliminated: string[];
  /** Fantasy points by player id and round, from Sleeper's playoff stats. */
  points: Record<string, Partial<Record<Round, number>>>;
  /** Organizer's fixes, which win over Sleeper's numbers. */
  manualPoints: Record<string, Partial<Record<Round, number>>>;
  /** Rush + receiving yards by player id and round (for the yards challenge). */
  yards: Record<string, Partial<Record<Round, number>>>;
  pointsUpdatedAt: string | null;
  challenges: Record<string, { winners: string[] }>;
  finalScore: { winner: string; winnerScore: number; loserScore: number } | null;
  bowlOffers: BowlOffer[];
  /** Everyone who opened the league's link (so it shows in their list). */
  viewers: string[];
}

export interface PlayoffStore {
  get(id: string): Promise<{ league: PlayoffLeague; version: number } | null>;
  /** Saves when the stored version still matches; false means someone else saved first. */
  put(league: PlayoffLeague, version: number | null, members: string[]): Promise<boolean>;
  listFor(userId: string): Promise<PlayoffLeague[]>;
  remove(id: string): Promise<void>;
}

type Body = Record<string, unknown>;
const ok = (body?: unknown): Res => ({ status: 200, body });
const bad = (message: string): Res => ({ status: 400, body: message });
const forbidden = (message = 'Only the league organizer can do that.'): Res => ({ status: 403, body: message });
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const numOrNull = (v: unknown): number | null => {
  if (v === '' || v == null) return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const round1 = (n: number) => Math.round(n * 100) / 100;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export const venmoHandle = (raw: string) => raw.trim().replace(/^https?:\/\/(www\.)?venmo\.com\/(u\/)?/i, '').replace(/^@/, '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);

export function newLeague(id: string, name: string, season: number, userId: string, userName: string, now: string): PlayoffLeague {
  return {
    id, name, season, commissionerId: userId, commissionerName: userName, createdAt: now, updatedAt: now,
    settings: {
      draftAt: '', slots: [...DEFAULT_SLOTS], scoring: 'half', buyIn: 30, payouts: [250, 60, 30], challengePrize: 10, venmo: '',
      playoffTeams: [], sleeperWeeks: { WC: 1, DIV: 2, CONF: 3, SB: 4 }, challenges: clone(DEFAULT_CHALLENGES), notes: '',
      bowls: [...DEFAULT_BOWLS], bowlTradesOpen: true,
    },
    teams: [],
    draft: { status: 'setup', order: [], picks: [], startedAt: null, doneAt: null },
    eliminated: [], points: {}, manualPoints: {}, yards: {}, pointsUpdatedAt: null, challenges: {}, finalScore: null, bowlOffers: [], viewers: [],
  };
}

const membersOf = (l: PlayoffLeague) => [...new Set([l.commissionerId, ...l.teams.map((t) => t.ownerId).filter(Boolean) as string[], ...l.viewers])];

// ---- Draft logic ---------------------------------------------------------------

export const totalPicks = (l: PlayoffLeague) => l.draft.order.length * l.settings.slots.length;

/** Snake order: round 1 goes 1..N, round 2 goes N..1, and so on. */
export function teamOnClock(l: PlayoffLeague, n = l.draft.picks.length): string | null {
  const t = l.draft.order.length;
  if (!t || l.draft.status !== 'live' || n >= totalPicks(l)) return null;
  const round = Math.floor(n / t);
  const idx = n % t;
  return l.draft.order[round % 2 === 0 ? idx : t - 1 - idx];
}

const slotPos = (position: string) => (position === 'DST' ? 'DEF' : position);

/** The roster spot a player fills: his own position first, then a flex spot (RB/WR/TE). */
export function openSlotFor(l: PlayoffLeague, teamId: string, position: string): string | null {
  const pos = slotPos(position);
  const used = l.draft.picks.filter((p) => p.teamId === teamId).map((p) => p.slot);
  const remaining = [...l.settings.slots];
  for (const s of used) { const i = remaining.indexOf(s); if (i >= 0) remaining.splice(i, 1); }
  if (remaining.includes(pos)) return pos;
  if (FLEX_OK.includes(pos) && remaining.includes('FLX')) return 'FLX';
  return null;
}

// ---- Scoring -------------------------------------------------------------------

export function playerRoundPoints(l: PlayoffLeague, playerId: string, round: Round): number | null {
  const manual = l.manualPoints[playerId]?.[round];
  if (typeof manual === 'number') return manual;
  const auto = l.points[playerId]?.[round];
  return typeof auto === 'number' ? auto : null;
}

export function standings(l: PlayoffLeague) {
  const rows = l.teams.map((team) => {
    const picks = l.draft.picks.filter((p) => p.teamId === team.id);
    const byRound = Object.fromEntries(ROUNDS.map((r) => [r, round1(picks.reduce((s, p) => s + (playerRoundPoints(l, p.player.id, r) ?? 0), 0))])) as Record<Round, number>;
    const total = round1(ROUNDS.reduce((s, r) => s + byRound[r], 0));
    const alive = picks.filter((p) => !l.eliminated.includes(p.player.team)).length;
    return { teamId: team.id, name: team.name, byRound, total, alive };
  });
  rows.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return rows.map((r, i) => ({ ...r, place: i + 1 }));
}

/** Leaders the organizer can accept for the challenges that can be worked out from the stats. */
export function challengeSuggestions(l: PlayoffLeague): Record<string, { teamIds: string[]; why: string }> {
  const out: Record<string, { teamIds: string[]; why: string }> = {};
  const picks = l.draft.picks;
  const best = (rows: { teamId: string; value: number; label: string }[], low = false) => {
    if (!rows.length) return null;
    const target = low ? Math.min(...rows.map((r) => r.value)) : Math.max(...rows.map((r) => r.value));
    const hits = rows.filter((r) => r.value === target);
    return { teamIds: [...new Set(hits.map((h) => h.teamId))], why: hits.map((h) => h.label).join(', ') };
  };
  const pts = (id: string, r: Round) => playerRoundPoints(l, id, r);
  const defs = picks.filter((p) => slotPos(p.player.position) === 'DEF' && pts(p.player.id, 'WC') != null)
    .map((p) => ({ teamId: p.teamId, value: pts(p.player.id, 'WC')!, label: `${p.player.name} ${pts(p.player.id, 'WC')} pts` }));
  const wcDef = best(defs); if (wcDef) out['wc-def'] = wcDef;
  // Eliminated on Wild Card weekend: played that round, team is out, and no Divisional game.
  const elim = picks.filter((p) => l.eliminated.includes(p.player.team) && pts(p.player.id, 'WC') != null && pts(p.player.id, 'DIV') == null)
    .map((p) => ({ teamId: p.teamId, value: pts(p.player.id, 'WC')!, label: `${p.player.name} ${pts(p.player.id, 'WC')} pts` }));
  const wcElim = best(elim); if (wcElim) out['wc-elim'] = wcElim;
  const yds = picks.filter((p) => typeof l.yards[p.player.id]?.DIV === 'number')
    .map((p) => ({ teamId: p.teamId, value: l.yards[p.player.id].DIV!, label: `${p.player.name} ${l.yards[p.player.id].DIV} yds` }));
  const divYds = best(yds); if (divYds) out['div-yds'] = divYds;
  const confTeams = l.teams.filter((t) => picks.some((p) => p.teamId === t.id && pts(p.player.id, 'CONF') != null))
    .map((t) => ({ teamId: t.id, value: round1(picks.filter((p) => p.teamId === t.id).reduce((s, p) => s + (pts(p.player.id, 'CONF') ?? 0), 0)), label: t.name }));
  const confLow = best(confTeams.map((r) => ({ ...r, label: `${r.label} ${r.value} pts` })), true); if (confLow) out['conf-low'] = confLow;
  // Latest pick whose player got any Super Bowl points (negative counts).
  const late = [...picks].reverse().find((p) => { const v = pts(p.player.id, 'SB'); return v != null && v !== 0; });
  if (late) out['sb-late'] = { teamIds: [late.teamId], why: `${late.player.name} (pick ${late.n + 1}) ${pts(late.player.id, 'SB')} pts` };
  const f = l.finalScore;
  if (f) {
    const total = f.winnerScore + f.loserScore;
    const guesses = l.teams.filter((t) => t.prediction && t.prediction.winner === f.winner).map((t) => {
      const p = t.prediction!;
      // Closest total, then closest winner score, then closest loser score.
      const value = Math.abs(p.winnerScore + p.loserScore - total) * 10000 + Math.abs(p.winnerScore - f.winnerScore) * 100 + Math.abs(p.loserScore - f.loserScore);
      return { teamId: t.id, value, label: `${t.name} (${p.winner} ${p.winnerScore}-${p.loserScore})` };
    });
    const g = best(guesses, true); if (g) out['sb-guess'] = g;
  }
  return out;
}

type FetchJson = (url: string) => Promise<unknown>;
const SLEEPER_STATS = 'https://api.sleeper.com/stats/nfl';
const POS_QUERY = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].map((p) => `position[]=${p}`).join('&');
const REFRESH_MS = 10 * 60 * 1000;

/** Pulls each playoff round's stats from Sleeper for the drafted players. Rounds Sleeper can't serve are left alone. */
export async function refreshPoints(l: PlayoffLeague, fetchJson: FetchJson): Promise<boolean> {
  const ids = new Set(l.draft.picks.map((p) => p.player.id));
  if (!ids.size) return false;
  const key = l.settings.scoring === 'ppr' ? 'pts_ppr' : l.settings.scoring === 'std' ? 'pts_std' : 'pts_half_ppr';
  let changed = false;
  for (const round of ROUNDS) {
    const week = l.settings.sleeperWeeks[round];
    let rows: unknown;
    try { rows = await fetchJson(`${SLEEPER_STATS}/${l.season}/${week}?season_type=post&${POS_QUERY}`); } catch { continue; }
    if (!Array.isArray(rows)) continue;
    for (const raw of rows) {
      const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const id = `sleeper-${String(row.player_id ?? '')}`;
      if (!ids.has(id)) continue;
      const stats = (row.stats && typeof row.stats === 'object' ? row.stats : {}) as Record<string, unknown>;
      const played = stats.gp != null ? Number(stats.gp) > 0 : Object.keys(stats).some((k) => k.startsWith('pts_'));
      if (!played) continue;
      const std = Number(stats.pts_std) || 0;
      const rec = Number(stats.rec) || 0;
      const value = stats[key] != null ? Number(stats[key]) || 0 : key === 'pts_ppr' ? std + rec : key === 'pts_half_ppr' ? std + rec / 2 : std;
      const pts = round1(value);
      if (l.points[id]?.[round] !== pts) { (l.points[id] ??= {})[round] = pts; changed = true; }
      const yds = round1((Number(stats.rush_yd) || 0) + (Number(stats.rec_yd) || 0));
      if (yds && l.yards[id]?.[round] !== yds) { (l.yards[id] ??= {})[round] = yds; changed = true; }
    }
  }
  return changed;
}

// ---- What the page gets --------------------------------------------------------

export function view(l: PlayoffLeague, userId: string) {
  const myTeam = l.teams.find((t) => t.ownerId === userId) ?? null;
  return {
    ...l,
    viewers: undefined,
    // Only the organizer sees who else is following; everyone sees owners' display names.
    isCommissioner: l.commissionerId === userId,
    myTeamId: myTeam?.id ?? null,
    onClock: teamOnClock(l),
    totalPicks: totalPicks(l),
    standings: standings(l),
    suggestions: challengeSuggestions(l),
    venmo: l.settings.venmo,
  };
}

const summary = (l: PlayoffLeague, userId: string) => ({
  id: l.id, name: l.name, season: l.season, status: l.draft.status, teams: l.teams.length,
  isCommissioner: l.commissionerId === userId, myTeam: l.teams.find((t) => t.ownerId === userId)?.name ?? null,
  draftAt: l.settings.draftAt, updatedAt: l.updatedAt,
});

// ---- Routes --------------------------------------------------------------------

export interface PlayoffDeps { store: PlayoffStore; newShortId?: () => string }

function shortId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => chars[b % chars.length]).join('');
}

/** Runs a change against the newest saved copy, retrying if someone else saved in between. */
async function mutate(ctx: Ctx, deps: PlayoffDeps, id: string, change: (l: PlayoffLeague) => Res | null | void): Promise<Res> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    const league = found.league;
    const refusal = change(league);
    if (refusal) return refusal;
    league.updatedAt = ctx.now().toISOString();
    if (await deps.store.put(league, found.version, membersOf(league))) return ok(view(league, ctx.userId!));
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
  }
  return { status: 409, body: 'Someone else changed the league at the same time. Please try again.' };
}

function parseSettings(body: Body, current: Settings, draftStarted: boolean): Settings | string {
  const s = clone(current);
  if ('draftAt' in body) s.draftAt = str(body.draftAt, 40);
  if ('scoring' in body) {
    const sc = str(body.scoring);
    if (!['std', 'half', 'ppr'].includes(sc)) return 'Scoring must be standard, half PPR or PPR.';
    s.scoring = sc as Settings['scoring'];
  }
  if ('buyIn' in body) { const n = numOrNull(body.buyIn); if (n == null || n < 0 || n > 10000) return 'Buy-in must be a dollar amount.'; s.buyIn = round1(n); }
  if ('challengePrize' in body) { const n = numOrNull(body.challengePrize); if (n == null || n < 0 || n > 10000) return 'Challenge prize must be a dollar amount.'; s.challengePrize = round1(n); }
  if ('payouts' in body) {
    if (!Array.isArray(body.payouts) || body.payouts.length > 10) return 'Payouts must be a list of amounts.';
    const list = body.payouts.map(numOrNull);
    if (list.some((n) => n == null || n < 0)) return 'Payouts must be dollar amounts.';
    s.payouts = (list as number[]).map(round1);
  }
  if ('venmo' in body) s.venmo = venmoHandle(str(body.venmo, 120));
  if ('notes' in body) s.notes = str(body.notes, 4000);
  if ('slots' in body) {
    if (draftStarted) return 'Roster spots are locked once the draft starts.';
    if (!Array.isArray(body.slots) || body.slots.length < 1 || body.slots.length > 20) return 'Pick 1 to 20 roster spots.';
    const slots = body.slots.map((x) => str(x).toUpperCase());
    if (slots.some((x) => !SLOT_TYPES.includes(x))) return 'Unknown roster spot.';
    s.slots = slots;
  }
  if ('playoffTeams' in body) {
    if (!Array.isArray(body.playoffTeams) || body.playoffTeams.length > 32) return 'Pick the playoff teams.';
    const seen = new Set<string>();
    const teams: PlayoffTeamSeed[] = [];
    for (const raw of body.playoffTeams) {
      const t = (raw && typeof raw === 'object' ? raw : {}) as Body;
      const team = str(t.team).toUpperCase();
      if (!NFL_TEAMS.includes(team) || seen.has(team)) return `Unknown or repeated team ${team}.`;
      seen.add(team);
      const seed = Math.trunc(Number(t.seed)) || 0;
      teams.push({ team, seed: seed >= 1 && seed <= 7 ? seed : 0, conf: t.conf === 'NFC' ? 'NFC' : 'AFC' });
    }
    s.playoffTeams = teams;
  }
  if ('sleeperWeeks' in body && body.sleeperWeeks && typeof body.sleeperWeeks === 'object') {
    const w = body.sleeperWeeks as Body;
    for (const r of ROUNDS) if (r in w) { const n = Math.trunc(Number(w[r])); if (n >= 1 && n <= 6) s.sleeperWeeks[r] = n; }
  }
  if ('bowlTradesOpen' in body) s.bowlTradesOpen = body.bowlTradesOpen === true;
  if ('bowls' in body) {
    if (!Array.isArray(body.bowls) || body.bowls.length > 60) return 'Up to 60 bowl games.';
    s.bowls = [...new Set(body.bowls.map((b) => str(b, 80)).filter(Boolean))];
  }
  if ('challenges' in body) {
    if (!Array.isArray(body.challenges) || body.challenges.length > 20) return 'Bad challenge list.';
    s.challenges = body.challenges.map((raw, i) => {
      const c = (raw && typeof raw === 'object' ? raw : {}) as Body;
      const round = (ROUNDS as readonly string[]).includes(str(c.round)) ? str(c.round) as Round : 'WC';
      return { key: str(c.key, 40) || `c${i}`, round, title: str(c.title, 200) || 'Challenge' };
    }).filter((c) => c.title);
  }
  return s;
}

export async function playoffRoute(ctx: Ctx, deps: PlayoffDeps | null, method: string, parts: string[], data: unknown): Promise<Res | null> {
  if (parts[0] !== 'playoff') return null;
  if (!deps) return { status: 503, body: 'Playoff leagues are not available here.' };
  const userId = ctx.userId;
  if (!userId) return { status: 401, body: 'Sign in first.' };
  const body = (data && typeof data === 'object' ? data : {}) as Body;
  const me = (ctx.displayName || ctx.userEmail || 'Player').slice(0, 60);
  const id = parts[1];
  const action = parts[2];

  if (!id && method === 'GET') {
    const list = await deps.store.listFor(userId);
    return ok(list.map((l) => summary(l, userId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  }
  if (!id && method === 'POST') {
    const name = str(body.name, 80);
    if (!name) return bad('Give the league a name.');
    const season = Math.trunc(Number(body.season)) || (ctx.now().getUTCMonth() >= 7 ? ctx.now().getUTCFullYear() : ctx.now().getUTCFullYear() - 1);
    const league = newLeague((deps.newShortId ?? shortId)(), name, season, userId, me, ctx.now().toISOString());
    await deps.store.put(league, null, membersOf(league));
    return ok(view(league, userId));
  }
  if (!/^[a-z0-9-]{6,40}$/.test(id)) return bad('Bad league id.');

  if (!action && method === 'GET') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    const league = found.league;
    let dirty = false;
    // Opening the link adds the league to your list.
    if (!membersOf(league).includes(userId)) { league.viewers.push(userId); dirty = true; }
    const stale = !league.pointsUpdatedAt || ctx.now().getTime() - Date.parse(league.pointsUpdatedAt) > REFRESH_MS;
    if (league.draft.status === 'done' && stale) {
      await refreshPoints(league, ctx.fetchJson).catch(() => false);
      league.pointsUpdatedAt = ctx.now().toISOString();
      dirty = true;
    }
    // A clash here only means someone else saved first; their copy is just as good to show.
    if (dirty) await deps.store.put(league, found.version, membersOf(league)).catch(() => false);
    return ok(view(league, userId));
  }
  if (!action && method === 'DELETE') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    if (found.league.commissionerId !== userId) return forbidden();
    await deps.store.remove(id);
    return ok({ deleted: true });
  }

  if (action === 'players' && method === 'GET') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    const l = found.league;
    const teams = new Set(l.settings.playoffTeams.map((t) => t.team));
    const taken = new Set(l.draft.picks.map((p) => p.player.id));
    const byes = new Set(l.settings.playoffTeams.filter((t) => t.seed === 1).map((t) => t.team));
    const pool = ctx.playerPool()
      .filter((p: Player) => teams.has(p.team) && !taken.has(p.id))
      .map((p: Player) => ({ id: p.id, name: p.name, position: slotPos(p.position), team: p.team, rank: p.rank, bye: byes.has(p.team) }));
    return ok(pool);
  }

  if (method !== 'POST') return { status: 404, body: 'Not found.' };
  const isComm = (l: PlayoffLeague) => l.commissionerId === userId;
  const now = () => ctx.now().toISOString();

  switch (action) {
    case 'settings':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if ('name' in body) { const n = str(body.name, 80); if (!n) return bad('Give the league a name.'); l.name = n; }
        if ('season' in body) { const s = Math.trunc(Number(body.season)); if (s >= 2020 && s <= 2100) l.season = s; }
        const s = parseSettings(body, l.settings, l.draft.status !== 'setup');
        if (typeof s === 'string') return bad(s);
        l.settings = s;
      });
    case 'teams':
      // Organizer adds, renames and removes fantasy teams, with each team's bowl game for the draft order.
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!Array.isArray(body.teams) || body.teams.length > 32) return bad('Up to 32 teams.');
        const next: FantasyTeam[] = [];
        for (const raw of body.teams) {
          const t = (raw && typeof raw === 'object' ? raw : {}) as Body;
          const name = str(t.name, 60);
          if (!name) return bad('Every team needs a name.');
          const prev = l.teams.find((x) => x.id === t.id);
          next.push({
            ...(prev ?? { id: shortId(), ownerId: null, ownerName: null, paid: 'no', paidAt: null, prediction: null }),
            name, bowl: str(t.bowl, 80), bowlPoints: numOrNull(t.bowlPoints), bowlHigh: numOrNull(t.bowlHigh),
          } as FantasyTeam);
          const added = next[next.length - 1];
          if (prev && prev.bowl !== added.bowl) delete added.bowlDrawn;
        }
        const removed = l.teams.filter((t) => !next.some((n) => n.id === t.id));
        if (l.draft.status !== 'setup' && (removed.length || next.length !== l.teams.length)) return bad('Teams can only be added or removed before the draft starts.');
        l.teams = next;
        // Keep the draft order in step: new teams go to the end.
        l.draft.order = [...l.draft.order.filter((tid) => next.some((t) => t.id === tid)), ...next.map((t) => t.id).filter((tid) => !l.draft.order.includes(tid))];
      });
    case 'claim':
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId && team.ownerId !== userId) return bad('Someone already claimed that team.');
        if (l.teams.some((t) => t.ownerId === userId && t.id !== team.id)) return bad('You already have a team in this league.');
        team.ownerId = userId; team.ownerName = me;
      });
    case 'unclaim':
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        team.ownerId = null; team.ownerName = null;
      });
    case 'order':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (l.draft.status !== 'setup') return bad('The draft order is locked once the draft starts.');
        const mode = str(body.mode);
        if (mode === 'bowl') {
          // Rules sheet: highest bowl total picks first; ties go to the higher single-team score.
          l.draft.order = [...l.teams].sort((a, b) => (b.bowlPoints ?? -1) - (a.bowlPoints ?? -1) || (b.bowlHigh ?? -1) - (a.bowlHigh ?? -1)).map((t) => t.id);
        } else if (mode === 'random') {
          const order = l.teams.map((t) => t.id);
          for (let i = order.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
          l.draft.order = order;
        } else {
          const order = Array.isArray(body.order) ? body.order.map((x) => str(x)) : [];
          if (order.length !== l.teams.length || new Set(order).size !== order.length || order.some((tid) => !l.teams.some((t) => t.id === tid))) return bad('The order must list every team once.');
          l.draft.order = order;
        }
      });
    case 'start':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (l.draft.status !== 'setup') return bad('The draft already started.');
        if (l.teams.length < 2) return bad('Add at least 2 teams first.');
        if (!l.settings.playoffTeams.length) return bad('Pick the NFL playoff teams first.');
        l.draft.order = [...l.draft.order.filter((tid) => l.teams.some((t) => t.id === tid))];
        if (l.draft.order.length !== l.teams.length) l.draft.order = l.teams.map((t) => t.id);
        l.draft.status = 'live'; l.draft.startedAt = now();
      });
    case 'pick':
      return mutate(ctx, deps, id, (l) => {
        if (l.draft.status !== 'live') return bad('The draft is not running.');
        const teamId = teamOnClock(l);
        const team = l.teams.find((t) => t.id === teamId);
        if (!team) return bad('Nobody is on the clock.');
        if (!isComm(l) && team.ownerId !== userId) return forbidden(`It's ${team.name}'s pick.`);
        let player: PickedPlayer | null = null;
        const custom = body.custom && typeof body.custom === 'object' ? body.custom as Body : null;
        if (custom) {
          if (!isComm(l)) return forbidden('Only the organizer can add a player who is not on the list.');
          const name = str(custom.name, 60);
          const position = slotPos(str(custom.position).toUpperCase());
          const nfl = str(custom.team).toUpperCase();
          if (!name || !['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(position) || !NFL_TEAMS.includes(nfl)) return bad('Give the player a name, position and NFL team.');
          player = { id: `custom-${shortId()}`, name, position, team: nfl };
        } else {
          const p = ctx.playerPool().find((x: Player) => x.id === str(body.playerId));
          if (!p) return bad('Pick a player from the list.');
          player = { id: p.id, name: p.name, position: slotPos(p.position), team: p.team };
        }
        if (!l.settings.playoffTeams.some((t) => t.team === player!.team)) return bad(`${player.team} is not a playoff team.`);
        if (l.draft.picks.some((p) => p.player.id === player!.id)) return bad(`${player.name} was already drafted.`);
        const slot = openSlotFor(l, team.id, player.position);
        if (!slot) return bad(`${team.name} has no open spot for a ${player.position}.`);
        const n = l.draft.picks.length;
        l.draft.picks.push({ n, round: Math.floor(n / l.draft.order.length) + 1, teamId: team.id, player, slot, at: now(), by: userId });
        if (l.draft.picks.length >= totalPicks(l)) { l.draft.status = 'done'; l.draft.doneAt = now(); l.pointsUpdatedAt = null; }
      });
    case 'undo':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!l.draft.picks.length) return bad('No picks to undo.');
        const last = l.draft.picks.pop()!;
        delete l.points[last.player.id]; delete l.yards[last.player.id];
        if (l.draft.status === 'done') { l.draft.status = 'live'; l.draft.doneAt = null; }
      });
    case 'reset':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        l.draft = { status: 'setup', order: l.draft.order, picks: [], startedAt: null, doneAt: null };
        l.points = {}; l.yards = {}; l.pointsUpdatedAt = null;
      });
    case 'paid':
      // Members say "I paid"; the organizer marks it received (or not).
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        const status = str(body.status);
        if (!['no', 'marked', 'yes'].includes(status)) return bad('Bad status.');
        if (!isComm(l)) {
          if (team.ownerId !== userId) return forbidden('You can only mark your own team.');
          if (status === 'yes') return forbidden('The organizer confirms payments.');
          if (team.paid === 'yes') return bad('The organizer already marked this paid.');
        }
        team.paid = status as FantasyTeam['paid'];
        team.paidAt = status === 'no' ? null : now();
      });
    case 'eliminated':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!Array.isArray(body.teams)) return bad('List the eliminated teams.');
        l.eliminated = [...new Set(body.teams.map((t) => str(t).toUpperCase()).filter((t) => NFL_TEAMS.includes(t)))];
      });
    case 'points':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const playerId = str(body.playerId, 60);
        const round = str(body.round) as Round;
        if (!l.draft.picks.some((p) => p.player.id === playerId) || !ROUNDS.includes(round)) return bad('Pick a drafted player and a round.');
        const value = numOrNull(body.points);
        if (value == null) { if (l.manualPoints[playerId]) delete l.manualPoints[playerId][round]; }
        else (l.manualPoints[playerId] ??= {})[round] = round1(value);
      });
    case 'refresh': {
      const found = await deps.store.get(id);
      if (!found) return { status: 404, body: 'That playoff league was not found.' };
      if (!isComm(found.league)) return forbidden();
      // Fetch outside the save loop (slow), then save the numbers.
      const copy = clone(found.league);
      await refreshPoints(copy, ctx.fetchJson);
      return mutate(ctx, deps, id, (l) => { l.points = copy.points; l.yards = copy.yards; l.pointsUpdatedAt = now(); });
    }
    case 'challenge':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const key = str(body.key, 40);
        if (!l.settings.challenges.some((c) => c.key === key)) return bad('Unknown challenge.');
        const winners = Array.isArray(body.winners) ? [...new Set(body.winners.map((x) => str(x)))].filter((tid) => l.teams.some((t) => t.id === tid)) : [];
        if (winners.length) l.challenges[key] = { winners }; else delete l.challenges[key];
      });
    case 'prediction':
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden('You can only guess for your own team.');
        if (l.finalScore && !isComm(l)) return bad('The Super Bowl is over.');
        const winner = str(body.winner).toUpperCase();
        const ws = Math.trunc(Number(body.winnerScore));
        const ls = Math.trunc(Number(body.loserScore));
        if (!NFL_TEAMS.includes(winner) || !(ws >= 0 && ws < 150) || !(ls >= 0 && ls < 150) || ls > ws) return bad('Pick the winner and both scores (winner first).');
        team.prediction = { winner, winnerScore: ws, loserScore: ls };
      });
    case 'final':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (body.clear) { l.finalScore = null; return; }
        const winner = str(body.winner).toUpperCase();
        const ws = Math.trunc(Number(body.winnerScore));
        const ls = Math.trunc(Number(body.loserScore));
        if (!NFL_TEAMS.includes(winner) || !(ws >= 0) || !(ls >= 0) || ls > ws) return bad('Enter the winner and the final score.');
        l.finalScore = { winner, winnerScore: ws, loserScore: ls };
      });
    case 'bowls': {
      // bowls/random, bowls/offer, bowls/answer, bowls/swap
      const sub = parts[3];
      const swapBowls = (l: PlayoffLeague, a: FantasyTeam, b: FantasyTeam) => {
        for (const t of [a, b]) t.bowlDrawn ??= t.bowl;
        [a.bowl, b.bowl] = [b.bowl, a.bowl];
        [a.bowlPoints, b.bowlPoints] = [b.bowlPoints, a.bowlPoints];
        [a.bowlHigh, b.bowlHigh] = [b.bowlHigh, a.bowlHigh];
        for (const t of [a, b]) if (t.bowlDrawn === t.bowl) delete t.bowlDrawn;
        // Other offers involving either team were for the old bowls.
        l.bowlOffers = l.bowlOffers.filter((o) => ![a.id, b.id].includes(o.fromTeam) && ![a.id, b.id].includes(o.toTeam));
      };
      return mutate(ctx, deps, id, (l) => {
        l.bowlOffers ??= [];
        if (sub === 'random') {
          if (!isComm(l)) return forbidden();
          if (l.draft.status !== 'setup') return bad('Bowl games are locked once the draft starts.');
          if (!l.teams.length) return bad('Add the teams first.');
          const bowls = [...(l.settings.bowls ?? [])];
          if (bowls.length < l.teams.length) return bad(`Add at least ${l.teams.length} bowl games (one per team).`);
          for (let i = bowls.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [bowls[i], bowls[j]] = [bowls[j], bowls[i]]; }
          l.teams.forEach((t, i) => { t.bowl = bowls[i]; delete t.bowlDrawn; t.bowlPoints = null; t.bowlHigh = null; });
          l.bowlOffers = [];
          return;
        }
        if (sub === 'swap') {
          if (!isComm(l)) return forbidden();
          const a = l.teams.find((t) => t.id === str(body.a));
          const b = l.teams.find((t) => t.id === str(body.b));
          if (!a || !b || a === b) return bad('Pick two teams.');
          swapBowls(l, a, b);
          return;
        }
        if (!l.settings.bowlTradesOpen && !isComm(l)) return bad('Bowl trades are closed.');
        if (l.draft.status !== 'setup') return bad('Bowl trades are closed once the draft starts.');
        if (sub === 'offer') {
          const from = l.teams.find((t) => t.id === str(body.fromTeamId)) ?? l.teams.find((t) => t.ownerId === userId);
          const to = l.teams.find((t) => t.id === str(body.toTeamId));
          if (!from || !to || from === to) return bad('Pick the team to trade with.');
          if (from.ownerId !== userId && !isComm(l)) return forbidden('You can only offer your own bowl game.');
          if (!from.bowl || !to.bowl) return bad('Both teams need a bowl game first.');
          if (l.bowlOffers.some((o) => o.fromTeam === from.id && o.toTeam === to.id)) return bad('You already offered that trade.');
          if (l.bowlOffers.length >= 100) return bad('Too many open offers.');
          l.bowlOffers.push({ id: shortId(), fromTeam: from.id, toTeam: to.id, at: now() });
          return;
        }
        if (sub === 'answer') {
          const offer = l.bowlOffers.find((o) => o.id === str(body.offerId));
          if (!offer) return bad('That offer is gone (one of the teams already traded).');
          const from = l.teams.find((t) => t.id === offer.fromTeam);
          const to = l.teams.find((t) => t.id === offer.toTeam);
          const accept = body.accept === true;
          const mayAnswer = isComm(l) || to?.ownerId === userId || (!accept && from?.ownerId === userId);
          if (!mayAnswer) return forbidden('Only the team being offered can accept.');
          if (accept && from && to) swapBowls(l, from, to);
          else l.bowlOffers = l.bowlOffers.filter((o) => o.id !== offer.id);
          return;
        }
        return bad('Unknown bowl action.');
      });
    }
    default:
      return { status: 404, body: 'Not found.' };
  }
}
