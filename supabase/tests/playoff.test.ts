// Playoff league API against in-memory storage: `node --test supabase/tests/playoff.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Ctx } from '../functions/_shared/handlers.ts';
import { playoffRoute, type PlayoffLeague, type PlayoffStore } from '../functions/_shared/playoff.ts';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const POOL = [
  { id: 'sleeper-1', name: 'Josh Allen', team: 'BUF', position: 'QB' },
  { id: 'sleeper-2', name: 'Patrick Mahomes', team: 'KC', position: 'QB' },
  { id: 'sleeper-3', name: 'James Cook', team: 'BUF', position: 'RB' },
  { id: 'sleeper-4', name: 'Isiah Pacheco', team: 'KC', position: 'RB' },
  { id: 'sleeper-5', name: 'Khalil Shakir', team: 'BUF', position: 'WR' },
  { id: 'sleeper-6', name: 'Rashee Rice', team: 'KC', position: 'WR' },
  { id: 'sleeper-7', name: 'Nobody', team: 'NYJ', position: 'WR' },
  { id: 'sleeper-BUF', name: 'Buffalo Bills', team: 'BUF', position: 'DST' },
].map((p, i) => ({ ...p, rank: i + 1, bye: 7, isDrafted: false, price: 0 }));

function world() {
  const rows = new Map<string, { league: PlayoffLeague; version: number; members: string[] }>();
  const store: PlayoffStore = {
    async get(id) { const r = rows.get(id); return r ? { league: clone(r.league), version: r.version } : null; },
    async put(league, version, members) {
      const r = rows.get(league.id);
      if (version == null) { rows.set(league.id, { league: clone(league), version: 1, members }); return true; }
      if (!r || r.version !== version) return false;
      rows.set(league.id, { league: clone(league), version: version + 1, members });
      return true;
    },
    async listFor(userId) { return [...rows.values()].filter((r) => r.members.includes(userId)).map((r) => clone(r.league)); },
    async remove(id) { rows.delete(id); },
  };
  let stats: Record<number, unknown[]> = {};
  const deps = { store, newShortId: () => 'league123' };
  const call = async (user: string | null, method: string, path: string, body?: unknown) => {
    const ctx = {
      userId: user, displayName: user ? `Name ${user}` : null, now: () => new Date('2027-01-08T23:00:00Z'),
      playerPool: () => clone(POOL),
      fetchJson: async (url: string) => { const w = Number(/\/(\d)\?season_type=post/.exec(url)?.[1]); if (!stats[w]) throw new Error('no'); return stats[w]; },
      log: { info() {}, warn() {}, error() {} },
    } as unknown as Ctx;
    return playoffRoute(ctx, deps, method, path.split('/').filter(Boolean), body);
  };
  return { call, rows, setStats: (s: typeof stats) => { stats = s; } };
}

test('needs sign-in and ignores other paths', async () => {
  const w = world();
  assert.equal((await w.call(null, 'GET', 'playoff'))!.status, 401);
  assert.equal(await w.call('a', 'GET', 'leagues'), null);
});

test('organizer sets up, members claim, snake draft fills roster spots, points and payments', async () => {
  const w = world();
  const created = await w.call('boss', 'POST', 'playoff', { name: 'Hood Playoffs', season: 2026 });
  assert.equal(created!.status, 200);
  const id = 'league123';
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/settings`, { venmo: 'x' }))!.status, 403);
  let r = await w.call('boss', 'POST', `playoff/${id}/settings`, {
    slots: ['QB', 'RB', 'FLX', 'DEF'], venmo: '@Tyler-W', scoring: 'ppr',
    playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }],
  });
  assert.equal((r!.body as { settings: { venmo: string } }).settings.venmo, 'Tyler-W');
  r = await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'John', bowlPoints: 50, bowlHigh: 30 }, { name: 'Pat', bowlPoints: 73, bowlHigh: 39 }] });
  const teams = (r!.body as PlayoffLeague).teams;
  const [john, pat] = teams;
  r = await w.call('boss', 'POST', `playoff/${id}/order`, { mode: 'bowl' });
  assert.deepEqual((r!.body as PlayoffLeague).draft.order, [pat.id, john.id]);

  // Anyone signed in with the link can view, and it shows in their list.
  assert.equal((await w.call('pat', 'GET', `playoff/${id}`))!.status, 200);
  assert.equal(((await w.call('pat', 'GET', 'playoff'))!.body as unknown[]).length, 1);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: pat.id }))!.status, 200);
  assert.equal((await w.call('zed', 'POST', `playoff/${id}/claim`, { teamId: pat.id }))!.status, 400);

  // Payments: member says paid, can't confirm; organizer confirms.
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/paid`, { teamId: pat.id, status: 'yes' }))!.status, 403);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/paid`, { teamId: pat.id, status: 'marked' }))!.status, 200);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/paid`, { teamId: john.id, status: 'marked' }))!.status, 403);
  r = await w.call('boss', 'POST', `playoff/${id}/paid`, { teamId: pat.id, status: 'yes' });
  assert.equal((r!.body as PlayoffLeague).teams.find((t) => t.id === pat.id)!.paid, 'yes');

  assert.equal((await w.call('boss', 'POST', `playoff/${id}/start`))!.status, 200);
  // Players list only has playoff teams.
  const pool = (await w.call('pat', 'GET', `playoff/${id}/players`))!.body as { id: string; bye: boolean }[];
  assert.ok(!pool.some((p) => p.id === 'sleeper-7'));
  assert.ok(pool.find((p) => p.id === 'sleeper-1')!.bye);

  // Pat (pick 1) on the clock; John can't pick for Pat.
  assert.equal((await w.call('john', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' }))!.status, 403);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-7' }))!.status, 400);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' }))!.status, 200);
  // Snake: John has picks 2 and 3 (organizer picks for him).
  r = await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  assert.equal((r!.body as { onClock: string }).onClock, john.id);
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-3' });
  // John has QB + RB; another RB goes to FLX.
  await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-4' });
  r = await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-6' });
  assert.equal((r!.body as PlayoffLeague).draft.picks.at(-1)!.slot, 'FLX');
  // Pat has QB, RB, FLX filled; a WR doesn't fit... John is on the clock now (round 3 starts with Pat? 2 teams: P J J P P J J P)
  r = await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-5' });
  assert.equal((r!.body as PlayoffLeague).draft.picks.at(-1)!.teamId, john.id);
  r = await w.call('boss', 'POST', `playoff/${id}/pick`, { custom: { name: 'KC D/ST', position: 'DEF', team: 'KC' } });
  r = await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-BUF' });
  const done = r!.body as PlayoffLeague & { standings: { name: string; total: number }[] };
  assert.equal(done.draft.status, 'done');

  // Points come from Sleeper's playoff stats on the next view.
  w.setStats({ 2: [{ player_id: '1', stats: { gp: 1, pts_ppr: 20.5, pts_std: 18, rush_yd: 30 } }, { player_id: '3', stats: { gp: 1, pts_ppr: 9, rec_yd: 40, rush_yd: 70 } }] });
  const view = (await w.call('john', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { standings: { name: string; total: number }[]; suggestions: Record<string, { teamIds: string[] }> };
  assert.deepEqual(view.standings.map((s) => [s.name, s.total]), [['Pat', 20.5], ['John', 9]]);
  assert.deepEqual(view.suggestions['div-yds'].teamIds, [john.id]);
  // Organizer fixes a number by hand.
  r = await w.call('boss', 'POST', `playoff/${id}/points`, { playerId: 'sleeper-3', round: 'DIV', points: 30 });
  assert.equal((r!.body as { standings: { name: string }[] }).standings[0].name, 'John');

  // Super Bowl guess challenge.
  await w.call('pat', 'POST', `playoff/${id}/prediction`, { teamId: pat.id, winner: 'BUF', winnerScore: 27, loserScore: 24 });
  r = await w.call('boss', 'POST', `playoff/${id}/final`, { winner: 'BUF', winnerScore: 28, loserScore: 21 });
  assert.deepEqual((r!.body as { suggestions: Record<string, { teamIds: string[] }> }).suggestions['sb-guess'].teamIds, [pat.id]);

  // Undo reopens the draft.
  r = await w.call('boss', 'POST', `playoff/${id}/undo`);
  assert.equal((r!.body as PlayoffLeague).draft.status, 'live');
});

test('bowl games: random draw, member trade offers, organizer swap', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  let r = await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] });
  const [a, b, c] = (r!.body as PlayoffLeague).teams;
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/settings`, { bowls: ['Rose', 'Sugar'] }))!.status, 200);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/bowls/random`))!.status, 400);
  await w.call('boss', 'POST', `playoff/${id}/settings`, { bowls: ['Rose', 'Sugar', 'Orange', 'Cotton'] });
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/bowls/random`))!.status, 403);
  r = await w.call('boss', 'POST', `playoff/${id}/bowls/random`);
  const drawn = Object.fromEntries((r!.body as PlayoffLeague).teams.map((t) => [t.id, t.bowl]));
  assert.equal(new Set(Object.values(drawn)).size, 3);

  await w.call('ann', 'POST', `playoff/${id}/claim`, { teamId: a.id });
  await w.call('bob', 'POST', `playoff/${id}/claim`, { teamId: b.id });
  r = await w.call('ann', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: b.id });
  const offer = (r!.body as PlayoffLeague).bowlOffers[0];
  assert.equal(offer.fromTeam, a.id);
  // Ann can't accept her own offer; Bob can.
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/answer`, { offerId: offer.id, accept: true }))!.status, 403);
  r = await w.call('bob', 'POST', `playoff/${id}/bowls/answer`, { offerId: offer.id, accept: true });
  let teams = (r!.body as PlayoffLeague).teams;
  assert.equal(teams.find((t) => t.id === a.id)!.bowl, drawn[b.id]);
  assert.equal(teams.find((t) => t.id === a.id)!.bowlDrawn, drawn[a.id]);
  // Organizer swaps A back: drawn note goes away.
  r = await w.call('boss', 'POST', `playoff/${id}/bowls/swap`, { a: a.id, b: b.id });
  teams = (r!.body as PlayoffLeague).teams;
  assert.equal(teams.find((t) => t.id === a.id)!.bowl, drawn[a.id]);
  assert.equal(teams.find((t) => t.id === a.id)!.bowlDrawn, undefined);
  // Closed trades stop members.
  await w.call('boss', 'POST', `playoff/${id}/settings`, { bowlTradesOpen: false });
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: c.id }))!.status, 400);
});
