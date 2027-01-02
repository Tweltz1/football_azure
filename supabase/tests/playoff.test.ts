// Playoff league API against in-memory storage: `node --test supabase/tests/playoff.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Ctx } from '../functions/_shared/handlers.ts';
import type { ChatHistoryRow } from '../functions/_shared/chatEdits.ts';
import { getPlayoffPlayers } from '../functions/_shared/playoffPlayers.ts';
import { fullPoints, scoreStats, scoringTable } from '../functions/_shared/playoffScoring.ts';
import { loadNflRace, parseGamesLeft, parseOdds, parseStandings, type NflRace } from '../functions/_shared/nflRace.ts';
import { draftGrades, expectedGames, ROAST_LINES, SAVAGE_LINES } from '../functions/_shared/playoffGrades.ts';
import { gradesFor, bestAvailable, forgetPlayoffUser, bowlOrder, withBowlEdits, cleanBowlName, parseBowlBoard, parseTotalYards, playoffRoute, syncBowls, syncNflResults, autoChallenges, wildCardStart, roundAlerts, PHOTO_LIMITS, draftReminders, kickoffAlerts, organizerNudges, newClinches, clinchAlerts, clinchQuiet, playoffTick, bowlAlerts, bowlEventAlerts, bowlSnap, mergeByPerson, type PlayoffLeague, type PlayoffStore } from '../functions/_shared/playoff.ts';
import type { PurchaseStore } from '../functions/_shared/playoffExtras.ts';
import { view as playoffView, liveCardState } from '../functions/_shared/playoff.ts';
const fakeJpeg = (tag: number, side = 10) => btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, side >> 8, side & 255, side >> 8, side & 255, ...new Array(19).fill(0), tag, ...new Array(200).fill(0)));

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

function world(extra: Record<string, unknown> = {}) {
  const rows = new Map<string, { league: PlayoffLeague; version: number; members: string[] }>();
  const saved: { id: number; savedAt: string; league: PlayoffLeague }[] = [];
  let failRate = 0;
  let rand = Math.random;
  let clock = Date.parse('2027-01-08T23:00:00Z');
  const store: PlayoffStore = {
    async get(id) { const r = rows.get(id); return r ? { league: clone(r.league), version: r.version } : null; },
    async put(league, version, members) {
      if (failRate && rand() < failRate) throw new Error('database hiccup');
      const r = rows.get(league.id);
      if (version == null) { rows.set(league.id, { league: clone(league), version: 1, members }); return true; }
      if (!r || r.version !== version) return false;
      saved.push({ id: saved.length + 1, savedAt: new Date(clock).toISOString(), league: clone(r.league) });
      rows.set(league.id, { league: clone(league), version: version + 1, members });
      return true;
    },
    async findByCode(code) { const r = [...rows.values()].find((x) => x.league.joinCode === code); return r ? { league: clone(r.league), version: r.version } : null; },
    async listFor(userId) { return [...rows.values()].filter((r) => r.members.includes(userId)).map((r) => clone(r.league)); },
    async listFeatured() { return [...rows.values()].filter((r) => r.league.featured).map((r) => clone(r.league)); },
    async remove(id) { const r = rows.get(id); if (r) saved.push({ id: saved.length + 1, savedAt: new Date(clock).toISOString(), league: clone(r.league) }); rows.delete(id); },
    async backups(id, limit) { return saved.filter((b) => b.league.id === id).reverse().slice(0, limit).map(clone); },
  };
  let stats: Record<number, unknown[]> = {};
  let race: NflRace | null = null;
  const chatKept: ChatHistoryRow[] = [];
  const deps = { store, newShortId: () => 'league123', newJoinCode: () => 'ABC234', nflRace: async () => race, demoLeagueId: 'league123', ...extra };
  const ctxFor = (user: string | null) => ({
      userId: user, displayName: user ? `Name ${user}` : null, now: () => new Date(clock),
      playerPool: () => clone(POOL),
      fetchJson: async (url: string) => { const w = Number(/\/(\d)\?season_type=post/.exec(url)?.[1]); if (!stats[w]) throw new Error('no'); return stats[w]; },
      log: { info() {}, warn() {}, error() {} },
      chatHistory: { async save(r: ChatHistoryRow) { chatKept.push(clone(r)); } },
    } as unknown as Ctx);
  const call = async (user: string | null, method: string, path: string, body?: unknown) =>
    playoffRoute(ctxFor(user), deps, method, path.split('/').filter(Boolean), body);
  const forget = (user: string) => forgetPlayoffUser(ctxFor(user), deps, user);
  return { call, forget, rows, chatKept, setStats: (s: typeof stats) => { stats = s; }, tick: (ms: number) => { clock += ms; }, setRace: (r: NflRace | null) => { race = r; }, crashes: (rate: number, rng: () => number) => { failRate = rate; rand = rng; } };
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

  // Anyone signed in with the link can view; it shows in their list only once they have a team.
  assert.equal((await w.call('pat', 'GET', `playoff/${id}`))!.status, 200);
  assert.equal(((await w.call('pat', 'GET', 'playoff'))!.body as unknown[]).length, 0);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: pat.id }))!.status, 200);
  assert.equal(((await w.call('pat', 'GET', 'playoff'))!.body as unknown[]).length, 1);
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
  // Guests: nothing without the organizer's OK; view-only with it, and no account ids.
  assert.equal((await w.call(null as unknown as string, 'GET', `playoff/${id}`))!.status, 401);
  await w.call('boss', 'POST', `playoff/${id}/settings`, { publicView: true });
  const g = (await w.call(null as unknown as string, 'GET', `playoff/${id}`))!;
  assert.equal(g.status, 200);
  assert.ok(!JSON.stringify(g.body).includes('"pat"') && (g.body as { guest: boolean }).guest);
  assert.equal((await w.call('stranger', 'POST', `playoff/${id}/chat`, { text: 'hi' }))!.status, 403);
  assert.equal((await w.call(null as unknown as string, 'GET', `playoff/${id}/mock`))!.status, 200);
  await w.call('boss', 'POST', `playoff/${id}/settings`, { publicView: false });
  // Featured: shows in every signed-in person's list (once), view only.
  await w.call('boss', 'POST', `playoff/${id}/settings`, { featured: true });
  const theirs = (await w.call('newbie', 'GET', 'playoff'))!.body as { id: string; featured?: boolean }[];
  assert.deepEqual(theirs.map((x) => [x.id, x.featured]), [[id, true]]);
  assert.equal(((await w.call('boss', 'GET', 'playoff'))!.body as unknown[]).length, 1);
  assert.equal((await w.call('newbie', 'POST', `playoff/${id}/chat`, { text: 'hi' }))!.status, 403);
  await w.call('boss', 'POST', `playoff/${id}/settings`, { featured: false });
  // Only the demo league's organizer may feature a league; one marked featured some other way is not listed.
  const w2 = world({ demoLeagueId: 'demo-elsewhere' });
  const other = ((await w2.call('sneaky', 'POST', 'playoff', { name: 'Spam league' }))!.body as PlayoffLeague).id;
  const tried = (await w2.call('sneaky', 'POST', `playoff/${other}/settings`, { featured: true }))!;
  assert.equal(tried.status, 403);
  w2.rows.get(other)!.league.featured = true;
  assert.deepEqual((await w2.call('newbie', 'GET', 'playoff'))!.body, []);
  assert.equal(((await w2.call('sneaky', 'GET', `playoff/${other}`))!.body as { canFeature?: boolean }).canFeature, false);
  // Owners rename their own team; others can't.
  const patTeam = (await w.call('pat', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  const pid = patTeam.myTeamId!;
  assert.equal((await w.call('john', 'POST', `playoff/${id}/rename`, { teamId: pid, name: 'Nope' }))!.status, 403);
  const rn = await w.call('pat', 'POST', `playoff/${id}/rename`, { teamId: pid, name: 'Pat Pending' });
  assert.equal(rn!.status, 200);
  assert.equal((rn!.body as PlayoffLeague).teams.find((t) => t.id === pid)!.name, 'Pat Pending');
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/rename`, { teamId: pid, name: '' }))!.status, 400);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/rename`, { teamId: pid, name: 'Pat' }))!.status, 200);
  // Ranks are renumbered 1, 2, 3... among playoff-team players.
  assert.deepEqual((pool as unknown as { rank: number }[]).map((p) => p.rank).sort((a, b) => a - b), pool.map((_, i) => i + 1));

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
  // ...and its winner fills in on its own once the final score is in.
  assert.deepEqual((r!.body as PlayoffLeague).challenges['sb-guess'].winners, [pat.id]);
  assert.equal((r!.body as PlayoffLeague).challenges['sb-guess'].auto, true);

  // NFL results from ESPN: the round ends, losers are out, and the round's challenges go to the stats leaders.
  const lg = clone(view) as PlayoffLeague;
  lg.plays = { 'sleeper-1': { DIV: { td: 44, game: 12 } }, 'sleeper-3': { DIV: { td: 61, game: 6 } } };
  const game = (a: string, b: string, done: boolean) => ({ status: { type: { completed: done } }, competitions: [{ competitors: [
    { team: { abbreviation: a }, winner: done, score: '30' }, { team: { abbreviation: b }, winner: done ? false : undefined, score: '20' }] }] });
  const espn = (done: boolean) => async (url: string) => (/week=2&/.test(url) ? { events: [game('BUF', 'WSH', true), game('KC', 'HOU', done)] } : { events: [] });
  assert.ok(await syncNflResults(lg, espn(false)));
  assert.equal(lg.roundsFinal?.DIV, undefined);
  assert.deepEqual(lg.eliminated, ['WAS']);
  assert.equal(autoChallenges(lg), false);
  await syncNflResults(lg, espn(true));
  assert.equal(lg.roundsFinal?.DIV, true);
  assert.deepEqual(lg.eliminated, ['WAS', 'HOU']);
  assert.equal(autoChallenges(lg), true);
  assert.deepEqual(lg.challenges['div-yds'].winners, [john.id]);
  assert.deepEqual(lg.challenges['div-td'], { winners: [john.id], auto: true, why: 'James Cook 61-yard TD',
    hits: [{ teamId: john.id, label: 'James Cook 61-yard TD' }],
    runnerUp: { teamIds: lg.challenges['div-td'].runnerUp!.teamIds, why: 'Josh Allen 44-yard TD', hits: lg.challenges['div-td'].runnerUp!.hits } });
  assert.ok(!lg.challenges['div-td'].runnerUp!.teamIds.includes(john.id));
  // Super Bowl kickoff comes from ESPN's schedule (guesses lock then).
  await syncNflResults(lg, async (url: string) => (/week=5&/.test(url) ? { events: [{ date: '2027-02-14T23:30Z', status: { type: { completed: false } } }] } : { events: [] }));
  assert.equal(lg.sbKickoff, '2027-02-14T23:30:00.000Z');
  // Every game is kept for the app's Game Day screen: kickoff, ESPN's status line and the score once it starts.
  await syncNflResults(lg, async (url: string) => (/week=2&/.test(url) ? { events: [
    { id: '9', date: '2027-01-17T18:00Z', status: { type: { state: 'in', completed: false, shortDetail: '3rd 4:12' } }, competitions: [{ competitors: [
      { homeAway: 'home', team: { abbreviation: 'BUF' }, score: '17' }, { homeAway: 'away', team: { abbreviation: 'WSH' }, score: '14' }] }] },
    { id: '10', date: '2027-01-18T01:15Z', status: { type: { state: 'pre', completed: false, shortDetail: 'Sun 7:15 PM' } }, competitions: [{ competitors: [
      { homeAway: 'home', team: { abbreviation: 'KC' }, score: '0' }, { homeAway: 'away', team: { abbreviation: 'HOU' }, score: '0' }] }] }] } : { events: [] }));
  assert.deepEqual(lg.nflGames!.filter((g) => g.round === 'DIV').map((g) => [g.away, g.awayScore, g.home, g.homeScore, g.state, g.detail]),
    [['WAS', 14, 'BUF', 17, 'in', '3rd 4:12'], ['HOU', null, 'KC', null, 'pre', 'Sun 7:15 PM']]);
  // The organizer's own pick stays put.
  lg.challenges['div-yds'] = { winners: [pat.id] };
  autoChallenges(lg);
  assert.deepEqual(lg.challenges['div-yds'].winners, [pat.id]);

  // Undo reopens the draft.
  r = await w.call('boss', 'POST', `playoff/${id}/undo`);
  assert.equal((r!.body as PlayoffLeague).draft.status, 'live');
});

test('bowl games: random draw, member trade offers, organizer swap', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'a' }] }))!.status, 400);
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

test('join by code: finds the league, adds a team for you, or takes a listed one', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'Pat' }] });
  assert.equal((await w.call('ann', 'GET', 'playoff/code/abc-234'))!.status, 200);
  // Works signed out too (the join page shows the league name before sign-in).
  assert.equal(((await w.call(null, 'GET', 'playoff/code/ABC234'))!.body as { name: string }).name, 'P');
  assert.equal(((await w.call('ann', 'GET', 'playoff/code/abc234'))!.body as { id: string }).id, id);
  assert.equal((await w.call('ann', 'GET', 'playoff/code/ZZZZZZ'))!.status, 404);
  let r = await w.call('ann', 'POST', `playoff/${id}/join`, {});
  let l = r!.body as PlayoffLeague & { myTeamId: string };
  assert.equal(l.teams.length, 2);
  assert.equal(l.teams.find((t) => t.id === l.myTeamId)!.name, 'Name ann');
  assert.ok(l.draft.order.includes(l.myTeamId));
  // Joining twice does nothing.
  r = await w.call('ann', 'POST', `playoff/${id}/join`, {});
  assert.equal((r!.body as PlayoffLeague).teams.length, 2);
  // Same name as a listed team is refused; picking it claims it.
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/join`, { name: 'pat' }))!.status, 400);
  r = await w.call('pat', 'POST', `playoff/${id}/join`, { teamId: (l.teams.find((t) => t.name === 'Pat'))!.id });
  assert.equal((r!.body as PlayoffLeague).teams.find((t) => t.name === 'Pat')!.ownerId, 'pat');
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  assert.equal((await w.call('zed', 'POST', `playoff/${id}/join`, {}))!.status, 400);
});

test('team invite links: organizer only, one team, used up, never takes a claimed team', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  type V = PlayoffLeague & { myTeamId: string; teams: (PlayoffLeague['teams'][number] & { reserved?: boolean })[] };
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'Spot 1' }, { name: 'Spot 2' }] }))!.body as V;
  const [s1, s2] = l.teams;
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/invite`, { teamId: s1.id }))!.status, 403);
  l = (await w.call('boss', 'POST', `playoff/${id}/invite`, { teamId: s1.id }))!.body as V;
  const token = l.teams.find((t) => t.id === s1.id)!.invite!;
  assert.match(token, /^[a-z0-9]{12}$/);
  // Same link when asked again; members never see it, they just see the team is saved.
  assert.equal(((await w.call('boss', 'POST', `playoff/${id}/invite`, { teamId: s1.id }))!.body as V).teams.find((t) => t.id === s1.id)!.invite, token);
  const seen = (await w.call('ann', 'GET', `playoff/${id}`))!.body as V;
  assert.equal(seen.teams.find((t) => t.id === s1.id)!.invite, undefined);
  assert.equal(seen.teams.find((t) => t.id === s1.id)!.reserved, true);
  // The join page learns which team (works signed out).
  assert.deepEqual(((await w.call(null, 'GET', `playoff/code/ABC234/${token}`))!.body as { invite: unknown }).invite, { teamId: s1.id, team: 'Spot 1' });
  // A saved team can't be grabbed from the list without the link.
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/claim`, { teamId: s1.id }))!.status, 400);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/join`, { teamId: s1.id }))!.status, 400);
  // Works after the draft started (the organizer filled every slot ahead of time).
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  const joined = (await w.call('ann', 'POST', `playoff/${id}/join`, { invite: token }))!.body as V;
  assert.equal(joined.myTeamId, s1.id);
  assert.equal(joined.teams.find((t) => t.id === s1.id)!.ownerId, 'ann');
  // Used up: the same link can't move the team to someone else, and the page says it's gone.
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/join`, { invite: token }))!.status, 400);
  assert.deepEqual(((await w.call(null, 'GET', `playoff/code/ABC234/${token}`))!.body as { invite: unknown }).invite, { gone: true });
  assert.equal((await w.call('boss', 'GET', `playoff/${id}`))!.body && ((await w.call('boss', 'GET', `playoff/${id}`))!.body as V).teams.find((t) => t.id === s1.id)!.ownerId, 'ann');
  // No link for a claimed team; a reset link replaces the old one; one team per person.
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/invite`, { teamId: s1.id }))!.status, 400);
  const old = ((await w.call('boss', 'POST', `playoff/${id}/invite`, { teamId: s2.id }))!.body as V).teams.find((t) => t.id === s2.id)!.invite!;
  const fresh = ((await w.call('boss', 'POST', `playoff/${id}/invite`, { teamId: s2.id, reset: true }))!.body as V).teams.find((t) => t.id === s2.id)!.invite!;
  assert.notEqual(old, fresh);
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/join`, { invite: old }))!.status, 400);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/join`, { invite: fresh }))!.status, 400);
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/join`, { invite: 'bad token!' }))!.status, 400);
  assert.equal(((await w.call('bob', 'POST', `playoff/${id}/join`, { invite: fresh }))!.body as V).myTeamId, s2.id);
  // The new owner renames it.
  assert.equal(((await w.call('bob', 'POST', `playoff/${id}/rename`, { teamId: s2.id, name: 'Bob Squad' }))!.body as V).teams.find((t) => t.id === s2.id)!.name, 'Bob Squad');
});

test('pick clock: auto-picks the best player left when time runs out; pause holds it; chat', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB'], pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  w.tick(30_000);
  let l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { clockLeft: number };
  assert.equal(l.draft.picks.length, 0);
  w.tick(31_000);
  l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { clockLeft: number };
  assert.equal(l.draft.picks.length, 1);
  assert.equal(l.draft.picks[0].player.id, 'sleeper-1');
  assert.equal(l.draft.picks[0].auto, true);
  // Pause: time passes, nothing is picked; resume keeps the seconds that were left.
  w.tick(20_000);
  l = (await w.call('boss', 'POST', `playoff/${id}/pause`))!.body as PlayoffLeague & { paused: boolean };
  assert.equal(l.paused, true);
  w.tick(600_000);
  l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.picks.length, 1);
  await w.call('boss', 'POST', `playoff/${id}/pause`, { resume: true });
  w.tick(39_000);
  assert.equal(((await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague).draft.picks.length, 1);
  w.tick(2_000);
  l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.picks.length, 2);
  // Team B's second pick (snake) must be a RB since QB is filled: auto-pick respects open spots.
  w.tick(61_000);
  l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.picks[2].player.position, 'RB');
  // Chat
  l = (await w.call('ann', 'POST', `playoff/${id}/chat`, { text: 'nice pick' }))!.body as PlayoffLeague;
  assert.equal(l.chat!.at(-1)!.text, 'nice pick');
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat`, { text: 'again' }))!.status, 400);
  // Chat safety (App Store 1.2): slurs are refused; a reported message leaves the chat and is kept for review only.
  w.tick(2000);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat`, { text: 'just kys' }))!.status, 400);
  const line = l.chat!.at(-1)!;
  l = (await w.call('boss', 'POST', `playoff/${id}/chat/report`, { messageId: line.id }))!.body as PlayoffLeague;
  assert.ok(!l.chat!.some((c) => c.id === line.id));
  assert.equal((l as unknown as { chatReports?: unknown }).chatReports, undefined);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/chat/delete`, { messageId: line.id }))!.status, 400);
});

test('chat: edit within 15 minutes, unsend within 2, GIFs only unsend, originals kept privately', async () => {
  const w = world({ gifs: { search: async () => [], byId: async (gid: string) => ({ id: gid, url: `https://gif/${gid}`, w: 10, h: 10, rating: 'g' }) } });
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  type L = PlayoffLeague;
  const say = async (who: string, text: string) => { w.tick(2000); return ((await w.call(who, 'POST', `playoff/${id}/chat`, { text }))!.body as L).chat!.at(-1)!; };
  const line = await say('ann', 'Bills in 4');
  // Only the writer edits; the new text shows as edited; nobody gets the original back.
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/chat/edit`, { messageId: line.id, text: 'hacked' }))!.status, 403);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/chat/edit`, { messageId: line.id, text: 'hacked' }))!.status, 403, 'not even the organizer');
  let r = await w.call('ann', 'POST', `playoff/${id}/chat/edit`, { messageId: line.id, text: 'Bills in 5' });
  assert.equal(r!.status, 200, String(r!.body));
  let l = (await w.call('bob', 'GET', `playoff/${id}`))!.body as L;
  const shown = l.chat!.find((c) => c.id === line.id)!;
  assert.equal(shown.text, 'Bills in 5');
  assert.ok(shown.editedAt);
  assert.equal(JSON.stringify(l).includes('Bills in 4'), false);
  assert.deepEqual(w.chatKept.map((k) => [k.app, k.kind, k.userId, k.original.text]), [['playoff', 'edited', 'ann', 'Bills in 4']]);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat/edit`, { messageId: line.id, text: 'you all kys' }))!.status, 400, 'filter applies to edits');
  // Unsend: 2 minutes. Edit: 15 minutes (from sending, not from the last edit).
  w.tick(2 * 60_000 + 1000);
  r = await w.call('ann', 'POST', `playoff/${id}/chat/unsend`, { messageId: line.id });
  assert.equal(r!.status, 400);
  assert.match(String(r!.body), /2 minutes/);
  // Older app versions' Delete on your own message is an unsend, so it can't skip the 2 minutes either.
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat/delete`, { messageId: line.id }))!.status, 400);
  w.tick(13 * 60_000);
  r = await w.call('ann', 'POST', `playoff/${id}/chat/edit`, { messageId: line.id, text: 'Bills in 6' });
  assert.equal(r!.status, 400);
  assert.match(String(r!.body), /15 minutes/);

  // A GIF can be unsent, not edited. Unsent leaves "Message unsent" for everyone (older apps show that text too).
  w.tick(2000);
  l = (await w.call('ann', 'POST', `playoff/${id}/chat`, { gifId: 'g1', text: 'lol' }))!.body as L;
  const gif = l.chat!.at(-1)!;
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat/edit`, { messageId: gif.id, text: 'nope' }))!.status, 400);
  r = await w.call('ann', 'POST', `playoff/${id}/chat/unsend`, { messageId: gif.id });
  assert.equal(r!.status, 200, String(r!.body));
  l = (await w.call('bob', 'GET', `playoff/${id}`))!.body as L;
  const gone = l.chat!.find((c) => c.id === gif.id)!;
  assert.deepEqual([gone.text, gone.unsent, gone.gif], ['Message unsent', true, undefined]);
  assert.equal(w.chatKept.at(-1)!.kind, 'unsent');
  assert.equal((w.chatKept.at(-1)!.original.gif as { id: string }).id, 'g1');
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat/unsend`, { messageId: gif.id }))!.status, 400);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/chat/edit`, { messageId: gif.id, text: 'back' }))!.status, 400);
  // The organizer can still take any message down; the original is kept for review.
  const rude = await say('bob', 'meh');
  w.tick(10 * 60_000);
  r = await w.call('boss', 'POST', `playoff/${id}/chat/delete`, { messageId: rude.id });
  assert.equal(r!.status, 200);
  assert.deepEqual([w.chatKept.at(-1)!.kind, w.chatKept.at(-1)!.original.removedBy], ['removed', 'boss']);
  // No private copy, no change.
  const bare = world();
  await bare.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const own = ((await bare.call('boss', 'POST', `playoff/${id}/chat`, { text: 'hi' }))!.body as L).chat!.at(-1)!;
  const ctxless = await playoffRoute({ userId: 'boss', displayName: 'B', now: () => new Date(Date.parse('2027-01-08T23:00:01Z')), playerPool: () => [], log: console } as unknown as Ctx,
    { store: { get: async () => ({ league: (await bare.call('boss', 'GET', `playoff/${id}`))!.body as L, version: 1 }) } } as never, 'POST', ['playoff', id, 'chat', 'edit'], { messageId: own.id, text: 'yo' });
  assert.equal(ctxless!.status, 502);
});

test('bowl games from ESPN: last games by date, finals fill scores, draft order follows', async () => {
  const ev = (id: string, date: string, headline: string, scores: [number, number] | null) => ({
    id, date, name: 'X at Y', competitions: [{ notes: [{ headline }], competitors: [
      { homeAway: 'home', team: { abbreviation: 'HOM' }, score: scores ? String(scores[0]) : '0' },
      { homeAway: 'away', team: { abbreviation: 'AWY' }, score: scores ? String(scores[1]) : '0' }] }],
    status: { type: { completed: !!scores, state: scores ? 'post' : 'pre' } },
  });
  const board = { events: [
    ev('1', '2026-12-20T18:00Z', 'Early Bowl', [10, 7]),
    ev('3', '2027-01-01T18:00Z', 'Rose Bowl Game Presented by Prudential', [31, 24]),
    ev('2', '2026-12-30T18:00Z', 'Sugar Bowl', [20, 17]),
    ev('4', '2027-01-02T18:00Z', 'Orange Bowl', null),
    ev('5', '2027-01-15T00:30Z', 'College Football Playoff Semifinal at the Allstate Sugar Bowl', null),
    ev('6', '2026-12-31T19:00Z', 'Tony the Tiger Sun Bowl', null),
  ] };
  const games = parseBowlBoard(board);
  assert.deepEqual(games.map((g) => g.name), ['Early Bowl', 'Sugar Bowl', 'Tony the Tiger Sun Bowl', 'Rose Bowl', 'Orange Bowl', 'Allstate Sugar Bowl (CFP Semifinal)']);
  assert.equal(games[3].total, 55);
  assert.equal(games[3].high, 31);
  // NFL Wild Card weekend: second Saturday of January.
  assert.equal(new Date(wildCardStart(2026)).toISOString(), '2027-01-09T00:00:00.000Z');
  assert.equal(new Date(wildCardStart(2025)).toISOString(), '2026-01-10T00:00:00.000Z');
  assert.equal(parseTotalYards({ boxscore: { teams: [{ statistics: [{ name: 'totalYards', displayValue: '400' }] }, { statistics: [{ name: 'totalYards', displayValue: '350' }] }] } }), 750);

  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const league = (await w.call('boss', 'POST', 'playoff/league123/teams', { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const fetchJson = async (url: string) => (url.includes('/summary') ? { boxscore: { teams: [] } } : board);
  // A bowl handed out under the old short name moves to ESPN's game.
  league.teams[0].bowl = 'Sun Bowl';
  await syncBowls(league, fetchJson);
  // Every game before the NFL playoffs is in the draw; the semifinal (after Wild Card weekend) is not.
  assert.deepEqual(league.settings.bowls, ['Early Bowl', 'Sugar Bowl', 'Tony the Tiger Sun Bowl', 'Rose Bowl', 'Orange Bowl']);
  assert.equal(league.teams[0].bowl, 'Tony the Tiger Sun Bowl');
  assert.equal(league.bowlGames!.length, 6);
  // A list typed by hand stays until the organizer asks ESPN again.
  league.settings.bowls = ['Mine']; league.settings.bowlsManual = true;
  await syncBowls(league, fetchJson);
  assert.deepEqual(league.settings.bowls, ['Mine']);
  league.settings.bowlsManual = false;
  league.teams[0].bowl = 'Sugar Bowl';
  league.teams[1].bowl = 'Rose Bowl';
  await syncBowls(league, fetchJson);
  assert.equal(league.teams[1].bowlPoints, 55);
  assert.deepEqual(league.draft.order, [league.teams[1].id, league.teams[0].id]);
});

test('bowl names: CFP games read clearly and repeated names stay unique', () => {
  assert.equal(cleanBowlName('College Football Playoff Quarterfinal at the Rose Bowl Presented by Prudential'), 'Rose Bowl (CFP Quarterfinal)');
  assert.equal(cleanBowlName('College Football Playoff National Championship Presented by AT&T'), 'CFP National Championship');
  const ev = (id: string, headline: string, home: string) => ({
    id, date: `2026-12-2${id}T18:00Z`, name: 'X at Y', competitions: [{ notes: [{ headline }], competitors: [
      { homeAway: 'home', team: { abbreviation: home }, score: '0' }, { homeAway: 'away', team: { abbreviation: 'AWY' }, score: '0' }] }],
    status: { type: { completed: false, state: 'pre' } },
  });
  const games = parseBowlBoard({ events: [ev('1', 'College Football Playoff First Round Game', 'AAA'), ev('2', 'College Football Playoff First Round Game', 'BBB')] });
  assert.equal(new Set(games.map((g) => g.name)).size, 2);
});

// ESPN-shaped fixtures (field names as seen on the live APIs, Dec 2026).
const TEAMS32 = {
  AFC: ['BUF', 'KC', 'JAX', 'CIN', 'DEN', 'PIT', 'NE', 'CLE', 'HOU', 'LV', 'NYJ', 'BAL', 'IND', 'MIA', 'LAC', 'TEN'],
  NFC: ['SF', 'CHI', 'NYG', 'CAR', 'DET', 'MIN', 'LAR', 'GB', 'SEA', 'WSH', 'DAL', 'PHI', 'TB', 'ATL', 'NO', 'ARI'],
};
function espnStandings(games = 11, clinch: Record<string, string> = {}) {
  const conf = (name: string, abbreviation: string, list: string[]) => ({ name, abbreviation, standings: { entries: list.map((team, i) => ({
    team: { abbreviation: team, displayName: `${team} team` },
    stats: [
      { name: 'wins', type: 'wins', value: games - i % 8 }, { name: 'losses', type: 'losses', value: i % 8 }, { name: 'ties', type: 'ties', value: 0 },
      { name: 'playoffSeed', type: 'playoffseed', value: i + 1 },
      ...(clinch[team] ? [{ name: 'clincher', type: 'clincher', displayValue: clinch[team] }] : []),
    ] })) } });
  return { children: [conf('American Football Conference', 'AFC', TEAMS32.AFC), conf('National Football Conference', 'NFC', TEAMS32.NFC)] };
}
const espnDivisions = { children: [{ name: 'AFC', children: [{ name: 'AFC East', standings: { entries: [{ team: { abbreviation: 'BUF' } }] } }] }] };
const espnFpi = {
  categories: [{ name: 'projections', names: ['projectedw', 'projectedl', 'probwinout', 'probwinconf', 'probwindiv', 'probmakeplayoffs', 'probmakedivplayoffs', 'probmaketitlegame', 'probwintitle', 'probmakeconfchamp'] }],
  teams: [...TEAMS32.AFC, ...TEAMS32.NFC].map((team, i) => ({ team: { abbreviation: team }, categories: [{ name: 'projections',
    values: [12, 5, 1, null, 50, Math.max(0, 100 - (i % 16) * 9), 40, 20, 10, 30] }] })),
};

test('NFL playoff race: seeds, wild cards, the hunt, odds and clinch marks from ESPN', async () => {
  const teams = parseStandings(espnStandings(11, { BUF: 'z', MIA: 'e' }), espnDivisions);
  assert.equal(teams.length, 32);
  assert.equal(teams.find((t) => t.team === 'WAS')?.conf, 'NFC');
  assert.equal(teams.find((t) => t.team === 'BUF')?.division, 'AFC East');
  const odds = parseOdds(espnFpi);
  assert.equal(odds.get('BUF')?.playoff, 100);
  assert.equal(odds.get('BUF')?.superBowl, 20);
  const fetchJson = async (url: string) => (url.includes('powerindex') ? espnFpi : url.includes('level=3') ? espnDivisions : espnStandings(11, { BUF: 'z', MIA: 'e' }));
  const race = (await loadNflRace(fetchJson, 2026, new Date('2026-12-05T00:00:00Z')))!;
  const by = (t: string) => race.teams.find((x) => x.team === t)!;
  assert.equal(by('BUF').status, 'bye');
  assert.equal(by('BUF').clinch, 'z');
  assert.equal(by('KC').status, 'division');
  assert.equal(by('NE').status, 'wildcard');
  assert.equal(by('CLE').status, 'hunt');
  assert.equal(by('MIA').status, 'out');
  assert.equal(by('MIA').playoffPct, 0);
});

test('custom scoring: changed values adjust Sleeper points, defense included', () => {
  const qb = { pts_half_ppr: 20, pass_td: 2, pass_yd: 250, rec: 0 };
  assert.equal(scoreStats(qb, 'half', {}, false, 20), 20);
  // 6-point passing TDs: +2 per TD.
  assert.equal(scoreStats(qb, 'half', { pass_td: 6 }, false, 20), 24);
  const wr = { pts_half_ppr: 12, rec: 6 };
  // Full PPR on top of a half-PPR league.
  assert.equal(scoreStats(wr, 'half', { rec: 1 }, false, 12), 15);
  const def = { sack: 3, int: 1, pts_allow: 10 };
  // Sacks worth 2 and 7-13 points allowed worth 6 (tier worked out from raw points allowed).
  assert.equal(scoreStats(def, 'half', { sack: 2, pts_allow_7_13: 6 }, true, 9), 9 + 3 + 2);
  // Defense values don't touch offensive players and the other way round.
  assert.equal(scoreStats({ sack: 1 }, 'half', { sack: 5 }, false, 0), 0);
  assert.equal(scoreStats({ pass_td: 1 }, 'half', { pass_td: 6 }, true, 0), 0);
  const table = scoringTable('ppr', { int: 3 });
  const rows = table.flatMap((g) => g.rules);
  assert.equal(rows.find((r) => r.key === 'rec')!.value, 1);
  assert.equal(rows.find((r) => r.key === 'int')!.value, 3);
  assert.ok(table.some((g) => g.who === 'def'));
});

test('custom scoring: long TD bonuses, tight end catches, fumbles and 4th down stops', () => {
  const custom = { pass_int: -1, pass_td_40p: 2, rush_td_40p: 4, rec_td_40p: 2, bonus_rec_te: 0.5, fum: -1, fum_lost: -1,
    sack: 2, int: 4, fum_rec: 3, def_st_fum_rec: 3, def_4_and_stop: 1, pts_allow_7_13: 5, pts_allow_14_20: 3, pts_allow_21_27: 1, pts_allow_28_34: 0, pts_allow_35p: 0 };
  const both = (stats: Record<string, number>, isDef: boolean, sleeper: number, want: number) => {
    assert.equal(scoreStats(stats, 'ppr', custom, isDef, sleeper), want);
    assert.equal(fullPoints(stats, 'ppr', custom, isDef), want);
    // A league that never touched these keeps Sleeper's number.
    assert.equal(scoreStats(stats, 'ppr', {}, isDef, sleeper), sleeper);
    assert.equal(fullPoints(stats, 'ppr', {}, isDef), sleeper);
  };
  // Tight end: 6 catches at 1.5, 80 yards, a 45-yard TD worth 8.
  both({ rec: 6, bonus_rec_te: 6, rec_yd: 80, rec_td: 1, rec_td_40p: 1 }, false, 20, 9 + 8 + 8);
  // Running back: 100 yards, two TDs (one of 40+), one fumble kept (-1) and one lost (-2).
  both({ rush_yd: 100, rush_td: 2, rush_td_40p: 1, fum: 2, fum_lost: 1 }, false, 20, 10 + 16 - 3);
  both({ pass_yd: 250, pass_td: 2, pass_td_40p: 1, pass_int: 1 }, false, 17, 10 + 10 - 1);
  // Defense: 3 sacks, 1 pick, 1 recovery, 2 stops on 4th down, 17 allowed.
  both({ sack: 3, int: 1, fum_rec: 1, def_4_and_stop: 2, pts_allow: 17, pts_allow_14_20: 1 }, true, 7, 6 + 4 + 3 + 2 + 3);
  both({ sack: 1, pts_allow: 38, pts_allow_35p: 1 }, true, -3, 2);
});

test('custom scoring saved by the organizer and used on refresh', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  let r = await w.call('boss', 'POST', 'playoff/league123/settings', { scoring: 'ppr', scoringCustom: { pass_td: 6, rec: 1, sack: 'x' } });
  assert.equal(r!.status, 400);
  r = await w.call('boss', 'POST', 'playoff/league123/settings', { scoring: 'ppr', scoringCustom: { pass_td: 6, rec: 1, bogus: 3 } });
  const l = r!.body as PlayoffLeague & { scoringTable: { rules: { key: string; value: number }[] }[] };
  // rec 1 is the PPR default, so only the TD change is kept.
  assert.deepEqual(l.settings.scoringCustom, { pass_td: 6 });
  assert.equal(l.scoringTable.flatMap((g) => g.rules).find((x) => x.key === 'pass_td')!.value, 6);
  // A custom catch value belongs to the preset it was typed over: another preset sets its own. Other values stay.
  await w.call('boss', 'POST', 'playoff/league123/settings', { scoring: 'half', scoringCustom: { pass_td: 6, rec: 0.75 } });
  let q = (await w.call('boss', 'POST', 'playoff/league123/settings', { scoring: 'half', name: 'Same preset' }))!.body as any;
  assert.deepEqual(q.settings.scoringCustom, { pass_td: 6, rec: 0.75 });
  q = (await w.call('boss', 'POST', 'playoff/league123/settings', { scoring: 'ppr' }))!.body as any;
  assert.deepEqual(q.settings.scoringCustom, { pass_td: 6 });
  assert.equal(q.scoringTable.flatMap((g: any) => g.rules).find((x: any) => x.key === 'rec').value, 1);
  assert.equal((await w.call('pat', 'POST', 'playoff/league123/settings', { scoringCustom: {} }))!.status, 403);
});

test('NFL games left from ESPN scoreboards: only games not final, by week', () => {
  const ev = (home: string, away: string, state: string) => ({ date: '2026-12-13T18:00Z', status: { type: { state, completed: state === 'post' } },
    competitions: [{ competitors: [{ homeAway: 'home', team: { abbreviation: home } }, { homeAway: 'away', team: { abbreviation: away } }] }] });
  const games = parseGamesLeft({ week: { number: 14 }, events: [ev('CLE', 'ATL', 'pre'), ev('WSH', 'HOU', 'in'), ev('NE', 'MIN', 'post')] });
  assert.deepEqual(games.map((g) => [g.week, g.home, g.away, g.state]), [[14, 'CLE', 'ATL', 'pre'], [14, 'WAS', 'HOU', 'in']]);
});

test('NFL race route, auto playoff teams once clinched, and the mock draft pool', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  assert.equal((await w.call('boss', 'GET', 'playoff/nfl/2026'))!.status, 503);
  const fetchFor = (games: number) => async (url: string) => (url.includes('powerindex') ? espnFpi : url.includes('level=3') ? espnDivisions : espnStandings(games));
  const midSeason = (await loadNflRace(fetchFor(11), 2026, new Date()))!;
  w.setRace(midSeason);
  const r = (await w.call('pat', 'GET', 'playoff/nfl/2026'))!.body as NflRace & { clinched: boolean };
  assert.equal(r.teams.length, 32);
  assert.equal(r.clinched, false);
  // Mid-season the league's playoff teams stay empty; the mock draft uses the 14 teams in position today.
  let l = (await w.call('boss', 'GET', 'playoff/league123'))!.body as PlayoffLeague;
  assert.equal(l.settings.playoffTeams.length, 0);
  const mock = (await w.call('pat', 'GET', 'playoff/league123/mock'))!.body as { source: string; field: unknown[]; players: { team: string }[] };
  assert.equal(mock.source, 'projected');
  assert.equal(mock.field.length, 14);
  assert.ok(mock.players.every((p) => ['BUF', 'KC'].includes(p.team)));
  assert.ok(!mock.players.some((p) => p.team === 'NYJ'));
  // Season over: the 14 teams fill in on their own.
  w.setRace((await loadNflRace(fetchFor(17), 2026, new Date()))!);
  l = (await w.call('boss', 'GET', 'playoff/league123'))!.body as PlayoffLeague;
  assert.equal(l.settings.playoffTeams.length, 14);
  assert.deepEqual(l.settings.playoffTeams.find((t) => t.team === 'LAR'), { team: 'LAR', seed: 7, conf: 'NFC' });
  assert.equal(((await w.call('pat', 'GET', 'playoff/league123/mock'))!.body as { source: string }).source, 'league');
  // An organizer's own pick sticks.
  await w.call('boss', 'POST', 'playoff/league123/settings', { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  l = (await w.call('boss', 'GET', 'playoff/league123'))!.body as PlayoffLeague;
  assert.equal(l.settings.playoffTeams.length, 1);
  // A field only part filled in doesn't shrink the mock to those teams' players.
  const m2 = (await w.call('pat', 'GET', 'playoff/league123/mock'))!.body as { source: string; partial?: number; players: { team: string }[] };
  assert.equal(m2.source, 'projected');
  assert.equal(m2.partial, 1);
});

test('mock draft still works when NFL standings are down; the race says why', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const mock = (await w.call('pat', 'GET', 'playoff/league123/mock'))!.body as { source: string; players: unknown[] };
  assert.equal(mock.source, 'all');
  assert.ok(mock.players.length > 0);
  // The race is public (no sign-in) and a failure names its cause.
  const failing = Object.assign(async () => null, { lastError: 'ESPN 403' });
  const ctx = { userId: null, now: () => new Date(), playerPool: () => [], fetchJson: async () => null, log: console } as unknown as Ctx;
  const r = await playoffRoute(ctx, { store: {} as PlayoffStore, nflRace: failing }, 'GET', ['playoff', 'nfl', '2026'], {});
  assert.equal(r!.status, 503);
  assert.match(String(r!.body), /ESPN 403/);
});

test('full 15-team league: join by code, bowls, timed draft with auto-picks, shared defenses, points, payments', async () => {
  const w = world({ players: getPlayoffPlayers });
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'Hood Playoffs', season: 2026 });
  const field = [['BUF', 1, 'AFC'], ['KC', 2, 'AFC'], ['JAX', 3, 'AFC'], ['CIN', 4, 'AFC'], ['DEN', 5, 'AFC'], ['PIT', 6, 'AFC'], ['NE', 7, 'AFC'],
    ['SF', 1, 'NFC'], ['CHI', 2, 'NFC'], ['NYG', 3, 'NFC'], ['CAR', 4, 'NFC'], ['DET', 5, 'NFC'], ['MIN', 6, 'NFC'], ['LAR', 7, 'NFC']]
    .map(([team, seed, conf]) => ({ team, seed, conf }));
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: field, pickSeconds: 60, buyIn: 30, venmo: 'Tyler-W' }))!.status, 200);
  const users = ['boss', ...Array.from({ length: 14 }, (_, i) => `u${i + 1}`)];
  for (const u of users) {
    const found = (await w.call(u, 'GET', 'playoff/code/ABC234'))!.body as { id: string };
    const r = await w.call(u, 'POST', `playoff/${found.id}/join`, { name: `Team ${u}` });
    assert.equal(r!.status, 200, String(r!.body));
  }
  let l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.teams.length, 15);
  // 15 bowls for 15 teams, random draw, one trade.
  await w.call('boss', 'POST', `playoff/${id}/settings`, { bowls: Array.from({ length: 15 }, (_, i) => `Bowl ${i + 1}`) });
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/random`))!.body as PlayoffLeague;
  assert.equal(new Set(l.teams.map((t) => t.bowl)).size, 15);
  const t1 = l.teams.find((t) => t.ownerId === 'u1')!, t2 = l.teams.find((t) => t.ownerId === 'u2')!;
  l = (await w.call('u1', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: t2.id }))!.body as PlayoffLeague;
  l = (await w.call('u2', 'POST', `playoff/${id}/bowls/answer`, { offerId: l.bowlOffers[0].id, accept: true }))!.body as PlayoffLeague;
  assert.equal(l.teams.find((t) => t.id === t1.id)!.bowl, t2.bowl);
  // Organizer puts a game in (typed with a date) and takes one out; members can't; a held game can't go.
  assert.equal((await w.call('u1', 'POST', `playoff/${id}/bowls/add`, { name: 'Backyard Bowl', date: '2027-01-03T18:00:00Z' }))!.status, 403);
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/add`, { name: 'Backyard Bowl', date: '2027-01-03T18:00:00Z' }))!.body as PlayoffLeague;
  assert.ok(l.settings.bowls.includes('Backyard Bowl'));
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/bowls/add`, { name: 'No Date Bowl' }))!.status, 400);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/bowls/remove`, { name: t1.bowl }))!.status, 400);
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/remove`, { name: 'Backyard Bowl' }))!.body as PlayoffLeague;
  assert.ok(!l.settings.bowls.includes('Backyard Bowl'));
  assert.deepEqual(withBowlEdits({ ...l.settings, bowlsRemoved: ['A'], bowlsAdded: [{ name: 'Z', date: '' }] }, ['A', 'B']), ['B', 'Z']);
  // Bowl scores in, order by bowl.
  const teamsBody = l.teams.map((t, i) => ({ id: t.id, name: t.name, ownerId: t.ownerId, ownerName: t.ownerName, bowl: t.bowl, bowlPoints: 30 + i * 3, bowlHigh: 20 + i }));
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: teamsBody });
  l = (await w.call('boss', 'POST', `playoff/${id}/order`, { mode: 'bowl' }))!.body as PlayoffLeague;
  assert.equal(l.draft.order.length, 15);
  // Payments.
  for (const u of users.slice(1, 6)) {
    const mine = l.teams.find((t) => t.ownerId === u)!;
    assert.equal((await w.call(u, 'POST', `playoff/${id}/paid`, { teamId: mine.id, status: 'marked' }))!.status, 200);
  }
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/start`))!.status, 200);
  await w.call('u3', 'POST', `playoff/${id}/chat`, { text: 'good luck all' });

  // Draft: owners pick their own best fit; every 10th pick the clock runs out instead (auto-pick).
  const owner = (teamId: string) => l.teams.find((t) => t.id === teamId)!.ownerId!;
  let autos = 0;
  for (let n = 0; n < 15 * 9; n++) {
    const v = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { onClock: string };
    assert.equal(v.draft.status, 'live', `stopped at pick ${n + 1}`);
    if (n % 10 === 9) {
      w.tick(61_000);
      const after = (await w.call(owner(v.onClock), 'GET', `playoff/${id}`))!.body as PlayoffLeague;
      assert.equal(after.draft.picks.length, n + 1, `auto-pick at ${n + 1}`);
      assert.equal(after.draft.picks.at(-1)!.auto, true);
      autos++;
      continue;
    }
    const list = (await w.call(owner(v.onClock), 'GET', `playoff/${id}/players`))!.body as { id: string; position: string }[];
    let ok = false;
    for (const p of list) {
      const r = await w.call(owner(v.onClock), 'POST', `playoff/${id}/pick`, { playerId: p.id });
      if (r!.status === 200) { ok = true; break; }
    }
    assert.ok(ok, `no pick possible at ${n + 1}`);
  }
  l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.status, 'done');
  assert.equal(l.draft.picks.length, 135);
  assert.ok(autos >= 13);
  for (const t of l.teams) {
    const mine = l.draft.picks.filter((p) => p.teamId === t.id);
    assert.deepEqual(mine.map((p) => p.slot).sort(), ['DEF', 'FLX', 'FLX', 'K', 'QB', 'RB', 'TE', 'WR', 'WR']);
    assert.equal(new Set(mine.map((p) => p.player.id)).size, 9);
  }
  // 14 playoff defenses for 15 teams: one defense is shared.
  const defs = l.draft.picks.filter((p) => p.slot === 'DEF').map((p) => p.player.id);
  assert.equal(defs.length, 15);
  assert.equal(new Set(defs).size, 14);
  // Points for one player show in standings.
  const first = l.draft.picks[0];
  const r = await w.call('boss', 'POST', `playoff/${id}/points`, { playerId: first.player.id, round: 'WC', points: 25 });
  const st = (r!.body as { standings: { teamId: string; total: number }[] }).standings;
  assert.equal(st[0].teamId, first.teamId);
  assert.equal(st[0].total, 25);
  assert.equal(st.length, 15);
});

test('backups: every save keeps the old copy; organizer restores a draft after a mistake', async () => {
  const w = world({ players: getPlayoffPlayers });
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/settings`, { pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  for (let i = 0; i < 3; i++) {
    const list = (await w.call('boss', 'GET', `playoff/${id}/players`))!.body as { id: string }[];
    assert.equal((await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: list[0].id }))!.status, 200);
  }
  // Oops: the draft gets cleared.
  await w.call('boss', 'POST', `playoff/${id}/reset`);
  assert.equal(((await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague).draft.picks.length, 0);
  assert.equal((await w.call('pat', 'GET', `playoff/${id}/backups`))!.status, 403);
  const backups = (await w.call('boss', 'GET', `playoff/${id}/backups`))!.body as { id: number; picks: number; status: string }[];
  const before = backups.find((b) => b.picks === 3)!;
  assert.ok(before);
  w.tick(5 * 60_000);
  const r = await w.call('boss', 'POST', `playoff/${id}/restore`, { backupId: before.id });
  const l = r!.body as PlayoffLeague & { clockLeft: number | null };
  assert.equal(l.draft.status, 'live');
  assert.equal(l.draft.picks.length, 3);
  assert.equal(l.joinCode, 'ABC234');
  // The clock restarts instead of auto-picking for the team that's up.
  assert.equal(((await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague).draft.picks.length, 3);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/restore`, { backupId: before.id }))!.status, 403);
});

test('draft simulations: 12 random drafts (8-20 teams) with crashes, clashing picks, undo, pause and the clock', async () => {
  let seed = 12345;
  const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const field = [['BUF', 1, 'AFC'], ['KC', 2, 'AFC'], ['JAX', 3, 'AFC'], ['CIN', 4, 'AFC'], ['DEN', 5, 'AFC'], ['PIT', 6, 'AFC'], ['NE', 7, 'AFC'],
    ['SF', 1, 'NFC'], ['CHI', 2, 'NFC'], ['NYG', 3, 'NFC'], ['CAR', 4, 'NFC'], ['DET', 5, 'NFC'], ['MIN', 6, 'NFC'], ['LAR', 7, 'NFC']]
    .map(([team, seed, conf]) => ({ team, seed, conf }));
  for (let sim = 0; sim < 12; sim++) {
    const w = world({ players: getPlayoffPlayers });
    const id = 'league123';
    const size = 8 + Math.floor(rng() * 13);
    // Retries like a phone would after an error (a crash mid-save loses nothing that was confirmed).
    const call = async (u: string, m: string, path: string, body?: unknown) => {
      for (let i = 0; i < 20; i++) {
        try { return (await w.call(u, m, path, body))!; } catch { /* database hiccup: try again */ }
      }
      throw new Error('kept failing');
    };
    await call('boss', 'POST', 'playoff', { name: `Sim ${sim}`, season: 2026 });
    await call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: field, pickSeconds: 45 });
    const users = Array.from({ length: size }, (_, i) => (i === 0 ? 'boss' : `p${i}`));
    for (const u of users) assert.equal((await call(u, 'POST', `playoff/${id}/join`, {})).status, 200);
    await call('boss', 'POST', `playoff/${id}/order`, { mode: 'random' });
    assert.equal((await call('boss', 'POST', `playoff/${id}/start`)).status, 200);
    w.crashes(0.15, rng);
    let steps = 0;
    for (;;) {
      if (++steps > size * 9 * 4) assert.fail(`sim ${sim}: draft never finished`);
      const v = (await call('boss', 'GET', `playoff/${id}`)).body as PlayoffLeague & { onClock: string; paused: boolean };
      if (v.draft.status === 'done') break;
      const up = v.teams.find((t) => t.id === v.onClock)!.ownerId!;
      const roll = rng();
      if (v.paused) { await call('boss', 'POST', `playoff/${id}/pause`, { resume: true }); continue; }
      if (roll < 0.05 && v.draft.picks.length) { await call('boss', 'POST', `playoff/${id}/undo`); continue; }
      if (roll < 0.08) { await call('boss', 'POST', `playoff/${id}/pause`); continue; }
      if (roll < 0.2) { w.tick(46_000); continue; } // clock runs out; next view auto-picks
      if (roll < 0.25) { await call(up, 'POST', `playoff/${id}/chat`, { text: `pick ${v.draft.picks.length}` }); w.tick(1000); continue; }
      const list = (await call(up, 'GET', `playoff/${id}/players`)).body as { id: string }[];
      const choice = list[Math.floor(rng() * Math.min(6, list.length))];
      // The owner and the organizer both press Draft at the same moment: exactly one pick lands.
      const before = v.draft.picks.length;
      const both = await Promise.all([call(up, 'POST', `playoff/${id}/pick`, { playerId: choice.id }), call('boss', 'POST', `playoff/${id}/pick`, { playerId: list.find((p) => p.id !== choice.id)?.id ?? choice.id })]);
      const after = ((await call('boss', 'GET', `playoff/${id}`)).body as PlayoffLeague).draft.picks.length;
      if (!both.some((r) => r.status === 200) && after === before) {
        // Fine only when neither player fits an open spot; then make a real pick from the list.
        assert.ok(both.every((r) => /no open spot|already has|already drafted/.test(String(r.body))), `sim ${sim}: ${both.map((r) => r.body).join(' | ')}`);
        for (const p of list) if ((await call(up, 'POST', `playoff/${id}/pick`, { playerId: p.id })).status === 200) break;
      }
      w.tick(2000);
    }
    w.crashes(0, rng);
    const l = (await call('boss', 'GET', `playoff/${id}`)).body as PlayoffLeague;
    assert.equal(l.draft.picks.length, size * 9, `sim ${sim}`);
    l.draft.picks.forEach((p, n) => assert.equal(p.n, n));
    for (const t of l.teams) {
      const mine = l.draft.picks.filter((p) => p.teamId === t.id);
      assert.deepEqual(mine.map((p) => p.slot).sort(), ['DEF', 'FLX', 'FLX', 'K', 'QB', 'RB', 'TE', 'WR', 'WR'], `sim ${sim} ${t.name}`);
      assert.equal(new Set(mine.map((p) => p.player.id)).size, 9);
    }
    const counts = new Map<string, number>();
    for (const p of l.draft.picks) counts.set(p.player.id, (counts.get(p.player.id) ?? 0) + 1);
    for (const p of l.draft.picks) if (counts.get(p.player.id)! > 1) assert.ok(['K', 'DEF'].includes(p.slot), `sim ${sim}: ${p.player.name} drafted twice`);
    // Snake order held throughout.
    const t = l.draft.order.length;
    l.draft.picks.forEach((p, n) => { const r = Math.floor(n / t); const i = n % t; assert.equal(p.teamId, l.draft.order[r % 2 === 0 ? i : t - 1 - i]); });
  }
});

test('bowl picks: switch to any open game, no repeats, locked once it kicks off and the score sticks', async () => {
  const w = world();
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/join`, { name: 'Boss' });
  await w.call('ann', 'POST', `playoff/${id}/join`, { name: 'Ann' });
  await w.call('bob', 'POST', `playoff/${id}/join`, { name: 'Bob' });
  const g = (gid: string, name: string, date: string, state: 'pre' | 'in' | 'post', total: number | null = null) =>
    ({ id: gid, name, date, matchup: 'A vs B', state, total, high: total ? total - 10 : null, yards: null });
  // Seed ESPN games straight into the stored league (clock is 2027-01-08T23:00Z).
  const row = w.rows.get(id)!;
  row.league.bowlGames = [g('1', 'Early Bowl', '2026-12-20T18:00Z', 'post', 41), g('2', 'Sugar Bowl', '2027-01-09T01:00Z', 'pre'),
    g('3', 'Rose Bowl', '2027-01-09T18:00Z', 'pre'), g('4', 'Orange Bowl', '2027-01-10T18:00Z', 'pre')];
  row.league.settings.bowls = ['Sugar Bowl', 'Rose Bowl', 'Orange Bowl'];
  let l = (await w.call('boss', 'POST', `playoff/${id}/bowls/random`))!.body as PlayoffLeague;
  const ann = l.teams.find((t) => t.ownerId === 'ann')!;
  const bob = l.teams.find((t) => t.ownerId === 'bob')!;
  const free = ['Sugar Bowl', 'Rose Bowl', 'Orange Bowl'].find((b) => !l.teams.some((t) => t.bowl === b));
  assert.equal(free, undefined); // 3 teams, 3 games
  // Taken by someone else: refused. Already played: refused for members.
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: bob.bowl }))!.status, 400);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Early Bowl' }))!.status, 400);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Fake Bowl' }))!.status, 400);
  // Free up a game: the organizer moves himself to the finished Early Bowl (organizer can), then Ann takes his old one.
  const bossTeam = l.teams.find((t) => t.ownerId === 'boss')!;
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Early Bowl' }))!.body as PlayoffLeague;
  assert.equal(l.teams.find((t) => t.id === bossTeam.id)!.bowlPoints, 41);
  const opened = bossTeam.bowl!;
  const annBefore = ann.bowl;
  l = (await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: opened }))!.body as PlayoffLeague;
  assert.equal(l.teams.find((t) => t.id === ann.id)!.bowl, opened);
  assert.equal(l.teams.find((t) => t.id === ann.id)!.bowlDrawn, annBefore);
  // And back again: as often as you like.
  l = (await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: annBefore }))!.body as PlayoffLeague;
  assert.equal(l.teams.find((t) => t.id === ann.id)!.bowlDrawn, undefined);
  assert.equal(new Set(l.teams.map((t) => t.bowl)).size, 3);
  // Bob can't change Ann's game.
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/bowls/pick`, { teamId: ann.id, bowl: opened }))!.status, 403);
  // Every game has kicked off: Ann's game is locked in, and nobody can trade into or out of a started game.
  l = (await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: opened }))!.body as PlayoffLeague;
  w.tick(4 * 24 * 3600_000);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: annBefore }))!.status, 400);
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: ann.id }))!.status, 400);
  assert.equal(l.teams.find((t) => t.id === ann.id)!.bowl, opened);
});

test('phone alerts: draft start tells every owner, each pick tells whoever is now on the clock, auto-picks too', async () => {
  const sent: { userIds: string[]; title: string; path?: string }[] = [];
  const w = world({ notify: async (userIds: string[], note: { title: string; path?: string }) => { sent.push({ userIds, ...note }); } });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB'], pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const ann = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: [ann.teams.find((t) => t.ownerId === 'boss')!.id, ann.myTeamId] });
  assert.equal(sent.length, 0, 'setup changes send nothing');
  await w.call('boss', 'POST', `playoff/${id}/start`);
  // Start: Ann hears the draft is on (the organizer started it, so not him). Boss picks first: no alert to himself.
  assert.deepEqual(sent.map((s) => [s.userIds.join(), s.title]), [['ann', 'Fam: the draft is on']]);
  assert.equal(sent[0].path, `/playoffs/${id}`);
  sent.length = 0;
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' });
  assert.deepEqual(sent.map((s) => [s.userIds.join(), s.title]), [['ann', "You're on the clock in Fam"]]);
  sent.length = 0;
  // Snake turn: Ann picks twice in a row, so her own pick doesn't ping her.
  await w.call('ann', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  assert.equal(sent.length, 0);
  // Chat doesn't move the clock, but the other members hear the message, at most once every 10 minutes each.
  await w.call('ann', 'POST', `playoff/${id}/chat`, { text: 'hi' });
  assert.deepEqual(sent.map((s) => [s.userIds.join(), s.title, (s as { body?: string }).body]), [['boss', 'Fam chat', `${ann.teams.find((t) => t.ownerId === 'ann')!.name}: hi`]]);
  sent.length = 0;
  w.tick(2000);
  await w.call('ann', 'POST', `playoff/${id}/chat`, { text: 'again' });
  assert.equal(sent.length, 0);
  // Time runs out on Ann's 2nd pick: the auto-pick puts Boss on the clock.
  w.tick(59_000);
  await w.call('zed', 'GET', `playoff/${id}`);
  assert.deepEqual(sent.map((s) => [s.userIds.join(), s.title]), [['boss', "You're on the clock in Fam"]]);
});

test('round alerts: each owner hears their place when a round goes final; the last round names the champion', () => {
  const l = { id: 'x', name: 'Fam', featured: false, eliminated: [], points: {}, manualPoints: {}, roundsFinal: { WC: true },
    settings: { slots: ['QB'] }, draft: { picks: [] },
    teams: [{ id: 'a', name: 'Aces', ownerId: 'u1' }, { id: 'b', name: 'Bees', ownerId: 'u2' }, { id: 'c', name: 'Cats', ownerId: null }] } as unknown as PlayoffLeague;
  assert.deepEqual(roundAlerts({ WC: true }, l), []);
  const notes = roundAlerts({}, l);
  assert.deepEqual(notes.map((n) => [n.userIds.join(), n.title]), [['u1', 'Wild Card round is final'], ['u2', 'Wild Card round is final']]);
  assert.match(notes[0].body, /^You're 1st of 3 with 0 points/);
  l.roundsFinal = { WC: true, DIV: true, CONF: true, SB: true };
  assert.equal(roundAlerts({ WC: true, DIV: true, CONF: true }, l)[0].title, 'Fam is final');
});

test('organizer draft controls: pause without a timer, pick for a team, fix a wrong pick', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'FLX'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const [a] = l.teams;
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: l.teams.map((t) => t.id) });
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: a.id });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  // Pause works with no pick timer; the member can't pick, the organizer can pick for them.
  l = (await w.call('boss', 'POST', `playoff/${id}/pause`))!.body as PlayoffLeague;
  assert.equal((l as PlayoffLeague & { paused: boolean }).paused, true);
  const held = await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' });
  assert.equal(held!.status, 400);
  assert.match(String(held!.body), /paused/);
  l = (await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' }))!.body as PlayoffLeague;
  assert.equal(l.draft.picks[0].teamId, a.id);
  assert.equal((l as PlayoffLeague & { paused: boolean }).paused, true);
  await w.call('boss', 'POST', `playoff/${id}/pause`, { resume: true });
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  l = (await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-3' }))!.body as PlayoffLeague;
  // Fix: only the organizer; swap the QB for another QB; a taken player or a wrong-position player is refused.
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/fix`, { n: 0, playerId: 'sleeper-4' }))!.status, 403);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/fix`, { n: 0, playerId: 'sleeper-2' }))!.status, 400);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/fix`, { n: 0, playerId: 'sleeper-BUF' }))!.status, 400);
  // B's FLX pick (James Cook) becomes Rashee Rice (WR fits FLX); B's QB pick stays.
  l = (await w.call('boss', 'POST', `playoff/${id}/fix`, { n: 2, playerId: 'sleeper-6' }))!.body as PlayoffLeague;
  assert.equal(l.draft.picks[2].player.name, 'Rashee Rice');
  assert.equal(l.draft.picks[2].fixedFrom, 'James Cook');
  assert.equal(l.draft.picks[2].slot, 'FLX');
  // James Cook is back on the list.
  const pool = (await w.call('pat', 'GET', `playoff/${id}/players`))!.body as { id: string }[];
  assert.ok(pool.some((p) => p.id === 'sleeper-3'));
});

test('team look: owner or organizer picks a badge color and picture from the built-in lists', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const [a, b] = l.teams;
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: a.id });
  l = (await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: a.id, color: '#E03131', badge: 'bolt' }))!.body as PlayoffLeague;
  assert.equal(l.teams[0].color, '#e03131');
  assert.equal(l.teams[0].badge, 'bolt');
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: b.id, color: '#e03131' }))!.status, 403);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: a.id, color: 'red' }))!.status, 400);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: a.id, badge: 'https://x/y.png' }))!.status, 400);
  l = (await w.call('boss', 'POST', `playoff/${id}/look`, { teamId: a.id, badge: '' }))!.body as PlayoffLeague;
  assert.equal(l.teams[0].badge, undefined);
  // Saving the team list keeps the look.
  l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: l.teams.map((t) => ({ id: t.id, name: t.name })) }))!.body as PlayoffLeague;
  assert.equal(l.teams[0].color, '#e03131');
});

test('team drawings: checked by the photo filter, saved as the team picture, reportable', async () => {
  const stored: string[] = [];
  const removed: string[] = [];
  const w = world({
    photos: {
      check: async (jpeg: Uint8Array) => (jpeg[30] === 0x01 ? 'blocked' : 'ok'),
      put: async (path: string) => { stored.push(path); return `https://cdn/${path}`; },
      remove: async (paths: string[]) => { removed.push(...paths); },
    },
  });
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const id = 'league123';
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const [a, b] = l.teams;
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: a.id });
  await w.call('ann', 'POST', `playoff/${id}/claim`, { teamId: b.id });
  // Can't pick "drawn" without a drawing, can't draw for someone else's team, blocked drawings never get stored.
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: a.id, badge: 'drawn' }))!.status, 400);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/drawing`, { teamId: b.id, image: fakeJpeg(2) }))!.status, 403);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/drawing`, { teamId: a.id, image: fakeJpeg(1) }))!.status, 400);
  assert.equal(stored.length, 0);
  l = (await w.call('pat', 'POST', `playoff/${id}/drawing`, { teamId: a.id, image: fakeJpeg(2) }))!.body as PlayoffLeague;
  let t = l.teams.find((x) => x.id === a.id)!;
  assert.equal(t.badge, 'drawn');
  assert.equal(t.drawing!.url, `https://cdn/${stored[0]}`);
  assert.equal((t.drawing as { by?: string }).by, undefined, 'who drew it stays private');
  // Switching to a built-in picture and back keeps the drawing.
  await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: a.id, badge: 'taco' });
  l = (await w.call('pat', 'POST', `playoff/${id}/look`, { teamId: a.id, badge: 'drawn' }))!.body as PlayoffLeague;
  assert.equal(l.teams.find((x) => x.id === a.id)!.badge, 'drawn');
  // A new drawing replaces the old file.
  l = (await w.call('pat', 'POST', `playoff/${id}/drawing`, { teamId: a.id, image: fakeJpeg(3) }))!.body as PlayoffLeague;
  assert.deepEqual(removed, [stored[0]]);
  // The owner can't report their own; strangers can't report; a league member can, and it comes off the team.
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/drawing/report`, { teamId: a.id }))!.status, 400);
  assert.equal((await w.call('stranger', 'POST', `playoff/${id}/drawing/report`, { teamId: a.id }))!.status, 403);
  l = (await w.call('ann', 'POST', `playoff/${id}/drawing/report`, { teamId: a.id }))!.body as PlayoffLeague;
  t = l.teams.find((x) => x.id === a.id)!;
  assert.equal(t.drawing, undefined);
  assert.equal(t.badge, undefined);
  assert.equal((l as unknown as { picReports?: unknown }).picReports, undefined, 'reports are hidden from the page');
  const saved = w.rows.get(id)!.league;
  assert.equal(saved.picReports!.length, 1);
  assert.equal(saved.picReports![0].drawing.path, stored[1]);
  assert.equal(saved.picReports![0].by, 'ann');
  // Without photo keys there's no drawing route.
  const bare = world();
  await bare.call('boss', 'POST', 'playoff', { name: 'B', season: 2026 });
  await bare.call('boss', 'POST', `playoff/${id}/join`, {});
  assert.equal((await bare.call('boss', 'POST', `playoff/${id}/drawing`, { teamId: 'x', image: fakeJpeg(2) }))!.status, 503);
});

test('draft queue: only you see it; auto-pick takes your top queued player that fits', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'Q', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB'], pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const ann = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: [ann.myTeamId, ann.teams.find((t) => t.ownerId === 'boss')!.id] });
  // Ann queues Pacheco (RB), then Mahomes (QB); a made-up id is dropped.
  let v = (await w.call('ann', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-4', 'nope', 'sleeper-2'] }))!.body as PlayoffLeague & { myQueue: string[] };
  assert.deepEqual(v.myQueue, ['sleeper-4', 'sleeper-2']);
  const bossView = (await w.call('boss', 'GET', `playoff/${id}`))!.body as { myQueue: string[]; queues?: unknown };
  assert.deepEqual(bossView.myQueue, []);
  assert.equal(bossView.queues, undefined);
  await w.call('boss', 'POST', `playoff/${id}/start`);
  w.tick(61_000);
  v = (await w.call('zed', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { myQueue: string[] };
  assert.equal(v.draft.picks[0].player.id, 'sleeper-4', 'top of the queue, not the best ranked (Josh Allen)');
});

test('chat @mentions: the named team hears right away, even inside the 10-minute spacing', async () => {
  const sent: { userIds: string[]; title: string }[] = [];
  const w = world({ notify: async (userIds: string[], note: { title: string }) => { sent.push({ userIds, ...note }); } });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const a = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  await w.call('ann', 'POST', `playoff/${id}/rename`, { teamId: a.myTeamId, name: 'Ann Arbor' });
  await w.call('boss', 'POST', `playoff/${id}/chat`, { text: 'first' });
  assert.deepEqual(sent.map((s) => [s.userIds.join(), s.title]), [['ann', 'Fam chat']]);
  sent.length = 0;
  w.tick(2000);
  await w.call('boss', 'POST', `playoff/${id}/chat`, { text: 'hey @ann arbor nice pick' });
  assert.deepEqual(sent.map((s) => [s.userIds.join(), s.title]), [['ann', `${a.teams.find((t) => t.ownerId === 'boss')!.name} mentioned you in Fam`]]);
  sent.length = 0;
  w.tick(2000);
  await w.call('boss', 'POST', `playoff/${id}/chat`, { text: '@Ann Arborite is not a team' });
  assert.equal(sent.length, 0);
});

test('chat GIFs and photos: family-safe GIFs only, photos checked first, buttons off without keys', async () => {
  const stored: string[] = [];
  const removed: string[] = [];
  const w = world({
    gifs: {
      search: async (q: string) => [{ id: 'g1', url: 'https://media.giphy.com/g1.gif', w: 200, h: 150, title: q }],
      byId: async (id: string) => (id === 'g1' ? { id, url: 'https://media.giphy.com/g1.gif', w: 200, h: 150, rating: 'pg' } : id === 'r1' ? { id, url: 'x', w: 1, h: 1, rating: 'r' } : null),
    },
    photos: {
      check: async (jpeg: Uint8Array) => (jpeg[30] === 0x01 ? 'blocked' : 'ok'),
      put: async (path: string) => { stored.push(path); return `https://cdn/${path}`; },
      remove: async (paths: string[]) => { removed.push(...paths); },
    },
  });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  let v = (await w.call('boss', 'GET', `playoff/${id}`))!.body as { chatMedia: { gifs: boolean; photos: boolean } };
  assert.deepEqual(v.chatMedia, { gifs: true, photos: true });
  assert.equal(((await w.call('boss', 'POST', `playoff/${id}/chat/gifs`, { q: 'touchdown' }))!.body as unknown[]).length, 1);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/chat`, { gifId: 'r1' }))!.status, 400);
  let l = (await w.call('boss', 'POST', `playoff/${id}/chat`, { gifId: 'g1' }))!.body as PlayoffLeague;
  assert.equal(l.chat!.at(-1)!.gif!.id, 'g1');
  const jpeg = (tag: number) => fakeJpeg(tag);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/chat/photo`, { image: jpeg(1), w: 10, h: 10 }))!.status, 400);
  assert.equal(stored.length, 0);
  assert.equal((await w.call('stranger', 'POST', `playoff/${id}/chat/photo`, { image: jpeg(2), w: 10, h: 10 }))!.status, 403);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/chat/photo`, { image: fakeJpeg(2, 3000), w: 3000, h: 3000 }))!.status, 400); // bigger than the app sends
  w.tick(2000);
  l = (await w.call('boss', 'POST', `playoff/${id}/chat/photo`, { image: jpeg(2), w: 10, h: 10 }))!.body as PlayoffLeague;
  const line = l.chat!.at(-1)!;
  assert.equal(line.photo!.url, `https://cdn/${stored[0]}`);
  await w.call('boss', 'POST', `playoff/${id}/chat/delete`, { messageId: line.id });
  assert.deepEqual(removed, [stored[0]]);
  // Without keys: no buttons, and the routes say so.
  const bare = world();
  await bare.call('boss', 'POST', 'playoff', { name: 'B', season: 2026 });
  v = (await bare.call('boss', 'GET', `playoff/${id}`))!.body as { chatMedia: { gifs: boolean; photos: boolean } };
  assert.deepEqual(v.chatMedia, { gifs: false, photos: false });
  assert.equal((await bare.call('boss', 'POST', `playoff/${id}/chat/gifs`, { q: 'x' }))!.status, 503);
});

test('chat photo spend guard: per person and per league each day, a monthly ceiling, every check counted', async () => {
  const log: { u: string; l: string; at: number }[] = [];
  let checks = 0;
  let nowMs = 0;
  const w = world({
    photos: {
      check: async () => { checks++; return 'ok'; },
      put: async (path: string) => `https://cdn/${path}`,
      remove: async () => {},
      used: async (u: string, l: string, now: number) => {
        nowMs = now;
        const day = log.filter((r) => now - r.at < 86_400_000);
        return { person: day.filter((r) => r.u === u).length, league: day.filter((r) => r.l === l).length, month: log.length };
      },
      log: async (u: string, l: string) => { log.push({ u, l, at: nowMs }); },
      perMonth: 12,
    },
  });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const jpeg = fakeJpeg(2);
  const send = async () => { w.tick(2000); return (await w.call('boss', 'POST', `playoff/${id}/chat/photo`, { image: jpeg, w: 10, h: 10 }))!; };
  for (let i = 0; i < PHOTO_LIMITS.personPerDay; i++) assert.equal((await send()).status, 200);
  const r = await send();
  assert.equal(r.status, 429);
  assert.match(String(r.body), /tomorrow/);
  assert.equal(checks, PHOTO_LIMITS.personPerDay);
  assert.equal(log.length, PHOTO_LIMITS.personPerDay);
  w.tick(86_400_000);
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 200);
  const capped = await send();
  assert.equal(capped.status, 429);
  assert.match(String(capped.body), /1st of next month/);
  assert.equal(checks, 12);
});

test('opening a league answers right away; slow outside refreshes run after the answer', async () => {
  const jobs: Promise<unknown>[] = [];
  const w = world({ later: (j: Promise<unknown>) => { jobs.push(j); } });
  await w.call('boss', 'POST', 'playoff', { name: 'Fast', season: 2026 });
  const id = 'league123';
  w.rows.get(id)!.league.bowlsTriedAt = undefined;
  const r = await w.call('boss', 'GET', `playoff/${id}`);
  assert.equal(r!.status, 200);
  assert.equal(jobs.length, 1);
  assert.equal(w.rows.get(id)!.league.bowlsTriedAt, undefined);
  await Promise.all(jobs);
  assert.ok(w.rows.get(id)!.league.bowlsTriedAt);
  // A new viewer's own save lands first; the background refresh still saves after it.
  w.rows.get(id)!.league.bowlsTriedAt = undefined;
  jobs.length = 0;
  await w.call('newbie', 'GET', `playoff/${id}`);
  await Promise.all(jobs);
  assert.ok(w.rows.get(id)!.league.viewers.includes('newbie'));
  assert.ok(w.rows.get(id)!.league.bowlsTriedAt);
});

test('organizer nudge: a day-old league with no draft time, once per organizer, daytime only', () => {
  const now = Date.parse('2026-12-17T18:00:00Z'); // noon Central
  const mk = (id: string, boss: string, hoursOld: number, extra: Record<string, unknown> = {}) => ({ version: 1, league: {
    id, name: `League ${id}`, commissionerId: boss, createdAt: new Date(now - hoursOld * 3600e3).toISOString(),
    draft: { status: 'setup', picks: [], order: [] }, settings: {}, teams: [{ id: 't1', ownerId: boss, name: 'B' }], ...extra,
  } as unknown as PlayoffLeague });
  const rows = [
    mk('A', 'pat', 30), mk('B', 'pat', 50), // two of Pat's leagues: one note
    mk('C', 'sam', 30, { teams: [{ id: 't1', ownerId: 'sam' }, { id: 't2', ownerId: 'kim' }] }),
    mk('D', 'lee', 5), // too new
    mk('E', 'ann', 30, { settings: { draftStartAt: '2027-01-09T00:00:00Z' } }), // has a time
    mk('F', 'bo', 30, { draft: { status: 'done', picks: [], order: [] } }),
    mk('G', 'cy', 30, { reminders: { nudged: '2026-12-16T18:00:00Z' } }), // already nudged
    mk('rcd9bwnzbd28', 'demo', 300), // demo league
    mk('H', 'old', 24 * 60), // old test league
  ];
  const out = organizerNudges(rows, now);
  assert.deepEqual(out.map((o) => o.userId).sort(), ['pat', 'sam']);
  const pat = out.find((o) => o.userId === 'pat')!;
  assert.equal(pat.rows.length, 2);
  assert.match(pat.note.body, /League A and 1 more league have no draft time yet/);
  assert.match(pat.note.body, /just you so far/);
  assert.equal(pat.note.link, 'https://hood-league.com/playoffs/A');
  const sam = out.find((o) => o.userId === 'sam')!;
  assert.doesNotMatch(sam.note.body, /just you/);
  // 3 AM Central: wait for daytime.
  assert.equal(organizerNudges(rows, Date.parse('2026-12-17T09:00:00Z')).length, 0);
});

test('timed alerts: draft day, one hour before, kickoffs for owners with players in the game, each once', () => {
  const at = Date.parse('2027-01-10T01:00:00Z');
  const l = {
    id: 'L', name: 'Dads', commissionerId: 'boss', draft: { status: 'setup', picks: [], order: [] },
    settings: { draftStartAt: new Date(at).toISOString(), draftTz: 'America/Chicago' },
    teams: [{ id: 't1', ownerId: 'pat', name: 'P' }, { id: 't2', ownerId: 'sam', name: 'S' }],
  } as unknown as PlayoffLeague;
  assert.equal(draftReminders(l, at - 10 * 3600e3).length, 0);
  let n = draftReminders(l, at - 7 * 3600e3);
  assert.equal(n.length, 1);
  assert.match(n[0].body, /7:00 PM/);
  assert.deepEqual(n[0].userIds.sort(), ['boss', 'pat', 'sam']);
  assert.equal(draftReminders(l, at - 3 * 3600e3).length, 0);
  n = draftReminders(l, at - 50 * 60e3);
  assert.match(n[0].title, /1 hour/);
  assert.equal(draftReminders(l, at - 40 * 60e3).length, 0);
  // A new start time starts over.
  l.settings.draftStartAt = new Date(at + 86_400_000).toISOString();
  assert.equal(draftReminders(l, at + 86_400_000 - 30 * 60e3).length, 1);
  // Kickoffs.
  const k = Date.parse('2027-01-11T18:00:00Z');
  Object.assign(l, { draft: { status: 'done', order: [], picks: [
    { n: 1, round: 1, teamId: 't1', player: { id: 'a', name: 'Josh Allen', position: 'QB', team: 'BUF' } },
    { n: 2, round: 1, teamId: 't2', player: { id: 'b', name: 'Patrick Mahomes', position: 'QB', team: 'KC' } },
  ] }, nflGames: [{ id: 'g1', round: 'WC', date: new Date(k).toISOString(), state: 'pre', detail: '', home: 'BUF', away: 'DEN', homeScore: null, awayScore: null }] });
  assert.equal(kickoffAlerts(l, k - 40 * 60e3).length, 0);
  n = kickoffAlerts(l, k - 25 * 60e3);
  assert.equal(n.length, 1);
  assert.deepEqual(n[0].userIds, ['pat']);
  assert.match(n[0].body, /Allen/);
  assert.equal(kickoffAlerts(l, k - 20 * 60e3).length, 0);
});

test('organizer resets bowl games and assigns any game by hand', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'B', season: 2026 });
  const id = 'league123';
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/random`, {}))!.body as PlayoffLeague;
  assert.ok(l.teams.every((t) => t.bowl));
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/bowls/reset`, {}))!.status, 403);
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/reset`, {}))!.body as PlayoffLeague;
  assert.ok(l.teams.every((t) => !t.bowl && t.bowlPoints == null));
  l = (await w.call('boss', 'POST', `playoff/${id}/bowls/pick`, { teamId: l.teams[0].id, bowl: l.settings.bowls[2] }))!.body as PlayoffLeague;
  assert.equal(l.teams[0].bowl, l.settings.bowls[2]);
});

test('members leave a league; the organizer removes a team; after the draft starts the team and its picks stay', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'L', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  const b = (await w.call('boss', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  const a = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  await w.call('pat', 'POST', `playoff/${id}/join`, {});
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/leave`, { teamId: b.myTeamId }))!.status, 403, 'members cannot remove others');
  let l = (await w.call('pat', 'POST', `playoff/${id}/leave`, {}))!.body as PlayoffLeague;
  assert.equal(l.teams.length, 2, 'before the draft the team is deleted');
  assert.equal(l.draft.order.length, 2);
  await w.call('cal', 'POST', `playoff/${id}/join`, {});
  l = (await w.call('boss', 'POST', `playoff/${id}/start`))!.body as PlayoffLeague;
  l = (await w.call('boss', 'POST', `playoff/${id}/leave`, { teamId: a.myTeamId }))!.body as PlayoffLeague;
  assert.equal(l.teams.length, 3, 'after the start the team stays');
  assert.equal(l.teams.find((t) => t.id === a.myTeamId)!.ownerId, null);
});

test('"Delete my Showdown data": teams leave, the organizer role passes on, a league nobody else is in is deleted', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'L', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  const b = (await w.call('boss', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  await w.call('ann', 'POST', `playoff/${id}/join`, {});
  await w.call('pat', 'POST', `playoff/${id}/join`, {});
  await w.call('boss', 'POST', `playoff/${id}/start`);
  assert.equal(await w.forget('boss'), 1);
  let l = w.rows.get(id)!.league;
  assert.equal(l.commissionerId, 'ann', 'the next team owner runs the league');
  assert.equal(l.teams.length, 3, 'after the start the team stays');
  assert.equal(l.teams.find((t) => t.id === b.myTeamId)!.ownerId, null);
  assert.ok(!w.rows.get(id)!.members.includes('boss'));
  assert.equal((await w.call('boss', 'GET', 'playoff'))!.status, 200);
  assert.equal(await w.forget('boss'), 0, 'running it twice is harmless');

  // A league only they are in is deleted.
  const w2 = world();
  await w2.call('solo', 'POST', 'playoff', { name: 'Mine', season: 2026 });
  await w2.call('solo', 'POST', 'playoff/league123/join', {});
  assert.equal(await w2.forget('solo'), 1);
  assert.equal(w2.rows.size, 0);
  l = w.rows.get(id)!.league;
  await w.forget('pat');
  assert.equal(w.rows.get(id)!.league.commissionerId, 'ann', 'a member leaving keeps the organizer');
});

test('draft room opens 30 minutes early; the draft starts itself at the set time', async () => {
  const seen: Record<string, string> = {};
  const w = world({ lobby: { seen: async (_l: string, t: string) => { seen[t] = 'now'; }, list: async () => ({ ...seen }) } });
  await w.call('boss', 'POST', 'playoff', { name: 'L', season: 2026 });
  const id = 'league123';
  const start = new Date(Date.parse('2027-01-08T23:00:00Z') + 60 * 60 * 1000).toISOString();
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], draftStartAt: start, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const a = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/here`, {}))!.status, 400, 'room not open an hour early');
  w.tick(31 * 60 * 1000);
  const r = (await w.call('ann', 'POST', `playoff/${id}/here`, {}))!.body as { lobby: Record<string, string> };
  assert.ok(r.lobby[a.myTeamId]);
  assert.equal((await w.call('stranger', 'POST', `playoff/${id}/here`, {}))!.status, 403);
  let l = (await w.call('ann', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { lobby?: Record<string, string> };
  assert.equal(l.draft.status, 'setup');
  assert.ok(l.lobby?.[a.myTeamId], 'lobby comes with the league while the room is open');
  w.tick(30 * 60 * 1000);
  l = (await w.call('ann', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.status, 'live', 'starts on its own at the set time');
});

test('auto-start can be turned off, and never fires hours late', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'L', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], draftStartAt: '2027-01-08T22:00:00Z', autoStart: false, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  await w.call('ann', 'POST', `playoff/${id}/join`, {});
  let l = (await w.call('ann', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.status, 'setup');
  await w.call('boss', 'POST', `playoff/${id}/settings`, { autoStart: true, draftStartAt: '2027-01-08T18:00:00Z' });
  l = (await w.call('ann', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.status, 'setup', '5 hours late: left for the organizer');
});

test('Lock Screen draft card: members save a token; each pick pushes everyone their own card; the end closes it', async () => {
  const pushed: { token: string; event: string; state: Record<string, unknown> }[][] = [];
  const w = world({ liveCard: { send: async (t: { token: string; event: string; state: Record<string, unknown> }[]) => { pushed.push(t); return []; } } });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  const b = (await w.call('boss', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  const a = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: [b.myTeamId, a.myTeamId] });
  assert.equal((await w.call('stranger', 'POST', `playoff/${id}/livecard`, { token: 'ab'.repeat(32) }))!.status, 403);
  const v = (await w.call('ann', 'POST', `playoff/${id}/livecard`, { token: 'ab'.repeat(32), sandbox: true }))!.body as { liveCards?: unknown };
  assert.equal(v.liveCards, undefined, 'tokens never go to the page');
  await w.call('boss', 'POST', `playoff/${id}/start`);
  pushed.length = 0;
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' });
  assert.equal(pushed.length, 1);
  assert.equal(pushed[0][0].event, 'update');
  assert.equal(pushed[0][0].state.isMe, true);
  assert.equal(pushed[0][0].state.lastPick, `Josh Allen to ${b.teams.find((t) => t.id === b.myTeamId)!.name}`);
  assert.equal(typeof pushed[0][0].state.endsAt, 'number');
  pushed.length = 0;
  await w.call('ann', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  assert.equal(pushed[0][0].event, 'end');
  assert.equal(pushed[0][0].state.done, true);
});

test('nobody sees an email address: owner, organizer, team and chat names', async () => {
  const w = world();
  const id = ((await w.call('boss', 'POST', 'playoff', { name: 'Mail Test', season: 2026 }))!.body as PlayoffLeague).id;
  await w.call('pat', 'POST', `playoff/${id}/join`, { name: 'Pat Team' });
  // An older league saved names from accounts that had no name, so the email was used.
  const row = w.rows.get(id)!;
  row.league.commissionerName = 'boss.person@gmail.com';
  row.league.teams[0].ownerName = 'pat.smith@gmail.com';
  row.league.teams[0].name = 'pat.smith@gmail.com';
  row.league.chat = [{ id: 'c1', userId: 'pat', name: 'pat.smith@gmail.com', text: 'hi', at: '2027-01-01T00:00:00Z' }];
  const code = (await w.call(null, 'GET', `playoff/code/${row.league.joinCode}`))!.body as { commissionerName: string };
  assert.equal(code.commissionerName, 'boss.person');
  const seen = (await w.call('boss', 'GET', `playoff/${id}`))!.body;
  assert.ok(!JSON.stringify(seen).includes('@gmail.com'), 'league view leaks an email');
  // Opening the league puts your current account name back on your team.
  await w.call('pat', 'GET', `playoff/${id}`);
  assert.equal(w.rows.get(id)!.league.teams[0].ownerName, 'Name pat');
});

test('draft order follows bowl scores the moment the last score is in, typed by hand included; a hand-set order stays', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'O', season: 2026 });
  const id = 'league123';
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A', bowl: 'X', bowlPoints: 20 }, { name: 'B', bowl: 'Y', bowlPoints: 50 }, { name: 'C', bowl: 'Z' }] }))!.body as PlayoffLeague;
  const [a, b, c] = l.teams.map((t) => t.id);
  // One score still missing: the order stays as it was.
  assert.deepEqual(l.draft.order, [a, b, c]);
  // The organizer types the last score in Setup: the order is the bowl-score order right away.
  l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: l.teams.map((t) => ({ id: t.id, name: t.name, bowl: t.bowl, bowlPoints: t.id === c ? 35 : t.bowlPoints })) }))!.body as PlayoffLeague;
  assert.deepEqual(l.draft.order, [b, c, a]);
  assert.equal(l.orderSetBy, 'bowl');
  // A hand-set order is never replaced, and the draft starts in it.
  l = (await w.call('boss', 'POST', `playoff/${id}/order`, { order: [a, b, c] }))!.body as PlayoffLeague;
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  l = (await w.call('boss', 'POST', `playoff/${id}/start`, {}))!.body as PlayoffLeague;
  assert.deepEqual(l.draft.order, [a, b, c]);
});

test('bowl tiebreaks: same total goes to the higher single-team score (45-5 beats 25-25), then the most total yards', () => {
  const l = { teams: [
    { id: 'even', bowlPoints: 50, bowlHigh: 25, bowlYards: 900 },
    { id: 'blowout', bowlPoints: 50, bowlHigh: 45, bowlYards: 500 },
    { id: 'yardsA', bowlPoints: 40, bowlHigh: 30, bowlYards: 700 },
    { id: 'yardsB', bowlPoints: 40, bowlHigh: 30, bowlYards: 810 },
    { id: 'top', bowlPoints: 70, bowlHigh: 40, bowlYards: 600 },
  ] } as unknown as PlayoffLeague;
  assert.deepEqual(bowlOrder(l), ['top', 'blowout', 'even', 'yardsB', 'yardsA']);
});

test('bowl picks: one team locked in by kickoff, the others can still switch to games that have not started', async () => {
  const w = world();
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/join`, { name: 'Boss' });
  await w.call('ann', 'POST', `playoff/${id}/join`, { name: 'Ann' });
  await w.call('bob', 'POST', `playoff/${id}/join`, { name: 'Bob' });
  const g = (gid: string, name: string, date: string, state: 'pre' | 'in' | 'post') => ({ id: gid, name, date, matchup: 'A vs B', state, total: null, high: null, yards: null });
  const row = w.rows.get(id)!;
  // Clock is 2027-01-08T23:00Z: the Sugar Bowl is being played, the rest are later.
  row.league.bowlGames = [g('1', 'Sugar Bowl', '2027-01-08T22:00Z', 'in'), g('2', 'Rose Bowl', '2027-01-09T18:00Z', 'pre'),
    g('3', 'Orange Bowl', '2027-01-10T18:00Z', 'pre'), g('4', 'Cotton Bowl', '2027-01-10T22:00Z', 'pre'), g('5', 'Fiesta Bowl', '2027-01-11T01:00Z', 'pre')];
  row.league.settings.bowls = ['Sugar Bowl', 'Rose Bowl', 'Orange Bowl', 'Cotton Bowl', 'Fiesta Bowl'];
  const l = row.league;
  const team = (u: string) => l.teams.find((t) => t.ownerId === u)!;
  team('ann').bowl = 'Sugar Bowl'; team('bob').bowl = 'Rose Bowl'; team('boss').bowl = 'Orange Bowl';
  // Ann's game kicked off: she is locked in.
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Cotton Bowl' }))!.status, 400);
  // Bob still switches to an open game, and again, but not into the game that started.
  let r = await w.call('bob', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Cotton Bowl' });
  assert.equal(r!.status, 200);
  r = await w.call('bob', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Fiesta Bowl' });
  assert.equal((r!.body as PlayoffLeague).teams.find((t) => t.ownerId === 'bob')!.bowl, 'Fiesta Bowl');
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/bowls/pick`, { bowl: 'Sugar Bowl' }))!.status, 400);
  // Trades between two teams whose games haven't started still work.
  assert.equal((await w.call('bob', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: team('boss').id }))!.status, 200);
});

test('chat @mentions also find people by name (full, or a first name nobody shares) and the organizer without a team', async () => {
  const sent: { userIds: string[]; title: string }[] = [];
  const w = world({ notify: async (userIds: string[], note: { title: string }) => { sent.push({ userIds, ...note }); return userIds.length; } });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('ann', 'POST', `playoff/${id}/join`, {});
  await w.call('bob', 'POST', `playoff/${id}/join`, {});
  const row = w.rows.get(id)!;
  row.league.commissionerName = 'Tyler W';
  row.league.teams.find((t) => t.ownerId === 'ann')!.ownerName = 'Ann Lee';
  row.league.teams.find((t) => t.ownerId === 'bob')!.ownerName = 'Bob Ray';
  const mentioned = async (text: string) => { sent.length = 0; w.tick(2000); await w.call('bob', 'POST', `playoff/${id}/chat`, { text }); return sent.filter((s) => s.title.includes('mentioned')).flatMap((s) => s.userIds).sort(); };
  assert.deepEqual(await mentioned('@Ann Lee nice'), ['ann']);
  assert.deepEqual(await mentioned('hey @ann what up'), ['ann']);
  assert.deepEqual(await mentioned('@tyler when is the draft'), ['boss']);
  assert.deepEqual(await mentioned('@annie hi'), []);
  // Test alert from Account says how many phones it reached.
  const t = await w.call('ann', 'POST', 'playoff/alerts-test', {});
  assert.deepEqual(t!.body, { sent: 1 });
});

test('draft grades: value vs reach, curved A to D/F, a different roast for every team, ranks saved with each pick', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'G', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'FLX', 'DEF'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: l.teams.map((t) => t.id) });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  w.setRace({ teams: [{ team: 'BUF', superBowlPct: 35 }, { team: 'KC', superBowlPct: 35 }] } as unknown as NflRace);
  // A reaches (DEF first), B takes the best players.
  for (const pid of ['sleeper-BUF', 'sleeper-1', 'sleeper-3', 'sleeper-2', 'sleeper-4', 'sleeper-BUF']) {
    l = (await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: pid }))!.body as PlayoffLeague;
  }
  assert.equal(l.draft.status, 'done');
  assert.equal(l.draft.picks[1].rank, 1);
  assert.ok(l.draft.teamGames && l.draft.teamGames.BUF > 1);
  const v = l as PlayoffLeague & { grades: { teamId: string; grade: string; line: string }[] };
  assert.equal(v.grades.length, 2);
  assert.equal(v.grades[0].teamId, l.teams[1].id);
  assert.ok(v.grades[0].grade < v.grades[1].grade, `${v.grades[0].grade} vs ${v.grades[1].grade}`);
  assert.notEqual(v.grades[0].line, v.grades[1].line);
  assert.ok(v.grades.every((g) => g.line.length > 10 && !/[{}]/.test(g.line)));
});

test('draft grades: 20-team league gets 20 different lines; the lines are unique and family-safe', () => {
  const seeds = ['BUF', 'KC', 'BAL', 'HOU', 'PIT', 'LAC', 'DEN', 'PHI', 'DET', 'LAR', 'TB', 'SF', 'GB', 'MIN'].map((team, i) => ({ team, seed: (i % 7) + 1, conf: (i < 7 ? 'AFC' : 'NFC') as 'AFC' | 'NFC' }));
  const games = expectedGames(seeds, { teams: [{ team: 'KC', superBowlPct: 40 }, { team: 'BUF', superBowlPct: 30 }] });
  assert.ok(games.KC > games.DEN);
  assert.ok(games.BUF < 3.01 && games.BUF > 1);
  const teams = Array.from({ length: 20 }, (_, i) => ({ id: `t${i}` }));
  const slots = ['QB', 'RB', 'WR', 'WR', 'TE', 'FLX', 'FLX', 'K', 'DEF'];
  const positions = ['QB', 'RB', 'WR', 'WR', 'TE', 'RB', 'WR', 'K', 'DEF'];
  let rnd = 7;
  const rand = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
  const picks = [];
  for (let n = 0; n < 180; n++) {
    const round = Math.floor(n / 20) + 1;
    const idx = n % 20;
    const teamId = `t${round % 2 ? idx : 19 - idx}`;
    const team = seeds[Math.floor(rand() * seeds.length)].team;
    picks.push({ n, round, teamId, player: { id: `p${n}`, name: `Player ${n}`, position: positions[round - 1], team }, auto: rand() < 0.08, rank: Math.max(1, Math.round(n + 1 + (rand() - 0.5) * 60)) });
  }
  const grades = draftGrades({ id: 'big', teams, slots, picks, seeds, games });
  assert.equal(grades.length, 20);
  assert.equal(new Set(grades.map((g) => g.line)).size, 20);
  assert.ok(grades.some((g) => g.grade.startsWith('A')));
  assert.ok(grades.some((g) => g.grade.startsWith('D') || g.grade === 'F'));
  // Another league with the same draft words its lines differently.
  const other = draftGrades({ id: 'other', teams, slots, picks, seeds, games });
  assert.ok(other.filter((g, i) => g.line !== grades.find((x) => x.teamId === g.teamId)!.line).length >= 5);
  const all = Object.values(ROAST_LINES).flat();
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.length >= 70);
  for (const line of all) assert.doesNotMatch(line, /\b(beer|drunk|drink|weed|damn|hell|crap|stupid|idiot|sucks?)\b/i, line);
});

test('pick reactions: league teams react once per pick, the same one again takes it back, most trashed pick award', async () => {
  const rows: { leagueId: string; n: number; playerId: string; userId: string; kind: string }[] = [];
  const w = world({
    reactions: {
      set: async (leagueId: string, n: number, playerId: string, userId: string, kind: string | null) => {
        const i = rows.findIndex((r) => r.leagueId === leagueId && r.n === n && r.userId === userId);
        if (i >= 0) rows.splice(i, 1);
        if (kind) rows.push({ leagueId, n, playerId, userId, kind });
      },
      list: async (leagueId: string) => rows.filter((r) => r.leagueId === leagueId),
      clear: async (leagueId: string) => { for (let i = rows.length - 1; i >= 0; i--) if (rows[i].leagueId === leagueId) rows.splice(i, 1); },
    },
  });
  await w.call('boss', 'POST', 'playoff', { name: 'R', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'FLX'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: l.teams[0].id });
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: l.teams.map((t) => t.id) });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' });
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  type V = { reactions: Record<number, { fire: number; laugh: number; trash: number; mine?: string }>; awards: { trash: { n: number; count: number } | null } };
  assert.equal((await w.call('stranger', 'POST', `playoff/${id}/react`, { n: 0, kind: 'trash' }))!.status, 403);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/react`, { n: 0, kind: 'poop' }))!.status, 400);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/react`, { n: 9, kind: 'fire' }))!.status, 400);
  await w.call('boss', 'POST', `playoff/${id}/react`, { n: 1, kind: 'trash' });
  let v = (await w.call('pat', 'POST', `playoff/${id}/react`, { n: 1, kind: 'trash' }))!.body as V;
  assert.deepEqual(v.reactions[1], { fire: 0, laugh: 0, trash: 2, mine: 'trash' });
  assert.deepEqual(v.awards.trash, { n: 1, count: 2 });
  // Switching changes your one reaction; clearing takes it back.
  v = (await w.call('pat', 'POST', `playoff/${id}/react`, { n: 1, kind: 'laugh' }))!.body as V;
  assert.deepEqual(v.reactions[1], { fire: 0, laugh: 1, trash: 1, mine: 'laugh' });
  v = (await w.call('pat', 'POST', `playoff/${id}/react`, { n: 1, kind: null }))!.body as V;
  assert.equal(v.reactions[1].mine, undefined);
  // The organizer fixes that pick: reactions to the old player no longer count.
  v = (await w.call('boss', 'POST', `playoff/${id}/fix`, { n: 1, playerId: 'sleeper-4' }))!.body as V;
  assert.equal(v.reactions[1], undefined);
  assert.equal(v.awards.trash, null);
  await w.call('boss', 'POST', `playoff/${id}/reset`);
  assert.equal(rows.length, 0);
});

test('walk-up GIF: owner or organizer picks a family-safe GIF; clearing removes it', async () => {
  const w = world({
    gifs: {
      search: async () => [],
      byId: async (gid: string) => (gid === 'g1' ? { id: gid, url: 'https://media.giphy.com/g1.gif', w: 200, h: 150, rating: 'g' } : gid === 'r1' ? { id: gid, url: 'x', w: 1, h: 1, rating: 'r' } : null),
    },
  });
  await w.call('boss', 'POST', 'playoff', { name: 'W', season: 2026 });
  const id = 'league123';
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const [a, b] = l.teams;
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: a.id });
  l = (await w.call('pat', 'POST', `playoff/${id}/walkup`, { teamId: a.id, gifId: 'g1' }))!.body as PlayoffLeague;
  assert.equal(l.teams[0].walkup!.url, 'https://media.giphy.com/g1.gif');
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/walkup`, { teamId: a.id, gifId: 'r1' }))!.status, 400);
  assert.equal((await w.call('pat', 'POST', `playoff/${id}/walkup`, { teamId: b.id, gifId: 'g1' }))!.status, 403);
  l = (await w.call('boss', 'POST', `playoff/${id}/walkup`, { teamId: b.id, gifId: 'g1' }))!.body as PlayoffLeague;
  assert.ok(l.teams[1].walkup);
  l = (await w.call('pat', 'POST', `playoff/${id}/walkup`, { teamId: a.id, gifId: null }))!.body as PlayoffLeague;
  assert.equal(l.teams[0].walkup, undefined);
});

test('review fixes: a stale pick is refused, ties share a place, the done alert goes once', async () => {
  const sent: { title: string }[] = [];
  const w = world({ notify: async (_u: string[], n: { title: string }) => { sent.push(n); } });
  await w.call('boss', 'POST', 'playoff', { name: 'Z', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: l.teams[1].id });
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: l.teams.map((t) => t.id) });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  // Ties before any points: everyone is 1st.
  const v = (await w.call('boss', 'GET', `playoff/${id}`))!.body as { standings: { place: number }[] };
  assert.deepEqual(v.standings.map((r) => r.place), [1, 1]);
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1', n: 0 });
  // The organizer's screen still showed pick 1: refused, not given to team B.
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2', n: 0 }))!.status, 409);
  l = (await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2', n: 1 }))!.body as PlayoffLeague;
  assert.equal(l.draft.status, 'done');
  assert.equal(sent.filter((n) => /grades are in/.test(n.title)).length, 1);
  w.tick(5000);
  await w.call('boss', 'POST', `playoff/${id}/undo`);
  w.tick(5000);
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  assert.equal(sent.filter((n) => /grades are in/.test(n.title)).length, 1);
});

test('draft hardening: a changed auto-pick is no longer auto; leaving mid-draft takes your queue and walk-up GIF with you', async () => {
  const w = world();
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'H', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }], pickSeconds: 30 });
  await w.call('boss', 'POST', `playoff/${id}/join`, { name: 'Boss' });
  const a = (await w.call('ann', 'POST', `playoff/${id}/join`, { name: 'Ann' }))!.body as PlayoffLeague & { myTeamId: string };
  const row = w.rows.get(id)!;
  row.league.draft.order = [a.myTeamId, row.league.teams.find((t) => t.ownerId === 'boss')!.id];
  await w.call('ann', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-5'] });
  row.league.teams.find((t) => t.id === a.myTeamId)!.walkup = { id: 'g', url: 'https://media.giphy.com/x.gif', w: 1, h: 1 } as never;
  await w.call('boss', 'POST', `playoff/${id}/start`, {});
  w.tick(31_000);
  let l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.picks[0].auto, true);
  assert.equal(l.draft.picks[0].player.id, 'sleeper-5');
  l = (await w.call('boss', 'POST', `playoff/${id}/fix`, { n: 0, playerId: 'sleeper-6' }))!.body as PlayoffLeague;
  assert.equal(l.draft.picks[0].auto, undefined);
  assert.equal(l.draft.picks[0].fixedFrom, 'Khalil Shakir');
  await w.call('ann', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-3'] });
  await w.call('ann', 'POST', `playoff/${id}/leave`, {});
  const stored = w.rows.get(id)!.league;
  const team = stored.teams.find((t) => t.id === a.myTeamId)!;
  assert.equal(team.ownerId, null);
  assert.equal(team.walkup, undefined);
  assert.equal(stored.queues?.[a.myTeamId], undefined);
  const bob = (await w.call('bob', 'POST', `playoff/${id}/claim`, { teamId: a.myTeamId }))!.body as PlayoffLeague & { myQueue: string[]; myTeamId: string };
  assert.equal(bob.myTeamId, a.myTeamId);
  assert.deepEqual(bob.myQueue, []);
});

test('scoring matches Sleeper: 14-20 points allowed is worth 0, and a game sent without points is worked out from its stats', async () => {
  // A real 2025 Wild Card defense line: 5 sacks, 1 INT, 1 fumble recovery, 2 forced fumbles, 16 allowed -> Sleeper 11.
  const lac = { sack: 5, int: 1, fum_rec: 1, ff: 2, pts_allow: 16, pts_allow_14_20: 1, gp: 1 };
  assert.equal(scoreStats({ ...lac, pts_std: 11 }, 'std', { pts_allow_14_20: 3 }, true, 11), 14);
  const w = world({ notify: async () => 0 });
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'S', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, { name: 'Boss' });
  const row = w.rows.get(id)!;
  row.league.draft.status = 'done';
  row.league.draft.picks = [{ n: 0, round: 1, teamId: row.league.teams[0].id, player: { id: 'sleeper-BUF', name: 'Buffalo Bills', position: 'DEF', team: 'BUF' }, slot: 'DEF', at: '', by: 'boss' }];
  w.setStats({ 1: [{ player_id: 'BUF', stats: { ...lac }, player: { position: 'DEF' } }] });
  await w.call('boss', 'POST', `playoff/${id}/refresh`, {});
  assert.equal(w.rows.get(id)!.league.points['sleeper-BUF']?.WC, 11);
});

test('one QB spot: a second QB is refused for own picks, organizer picks, auto-pick with a queue, and pick fixes', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'QB', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB', 'FLX'], pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  let l = (await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const [a] = l.teams;
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: l.teams.map((t) => t.id) });
  await w.call('pat', 'POST', `playoff/${id}/claim`, { teamId: a.id });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-1' }); // A: Josh Allen (QB)
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-3' }); // B: James Cook
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-5' }); // B: Khalil Shakir (FLX)
  // A already has a QB: Mahomes is refused whether A picks him or the organizer picks him for A.
  const own = await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  assert.equal(own!.status, 400);
  const forA = await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2' });
  assert.equal(forA!.status, 400);
  l = (await w.call('pat', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-6' }))!.body as PlayoffLeague; // A: Rashee Rice (FLX)
  assert.equal(l.draft.picks.length, 4);
  // Auto-pick skips the queued QB and takes the queued RB.
  await w.call('pat', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-2', 'sleeper-4'] });
  w.tick(61_000);
  l = (await w.call('zed', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.draft.picks[4].player.id, 'sleeper-4');
  // The organizer can't fix A's RB pick into a second QB either.
  const fix = await w.call('boss', 'POST', `playoff/${id}/fix`, { n: 4, playerId: 'sleeper-2' });
  assert.equal(fix!.status, 400);
  const qbs = l.draft.picks.filter((p) => p.teamId === a.id && p.player.position === 'QB');
  assert.equal(qbs.length, 1);
});

test('the draft calendar file: no sign-in, name and time only, two reminders; 404 until a time is set', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'Hood, Playoffs', season: 2026 });
  const id = 'league123';
  assert.equal((await w.call(null, 'GET', `playoff/${id}/draft.ics`))!.status, 404);
  assert.equal((await w.call(null, 'GET', 'playoff/nope/draft.ics'))!.status, 404);
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], draftStartAt: '2027-01-08T22:00:00Z', playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  const r = (await w.call(null, 'GET', `playoff/${id}/draft.ics`))!;
  assert.equal(r.status, 200);
  assert.match(r.headers!['Content-Type'], /^text\/calendar/);
  const file = String(r.body);
  assert.ok(file.includes('DTSTART:20270108T220000Z') && file.includes('DTEND:20270108T230000Z'));
  assert.ok(file.includes('SUMMARY:Hood\\, Playoffs draft'));
  assert.equal(file.split('BEGIN:VALARM').length - 1, 2);
  assert.ok(!file.includes('boss') && !file.includes('ABC234'));
});

test('pick clock by round: round 1 gets 2 hours a pick, round 2 gets 5 minutes; the alert says the time', async () => {
  const sent: { userIds: string[]; title: string; body: string }[] = [];
  const w = world({ notify: async (userIds: string[], note: { title: string; body: string }) => { sent.push({ userIds, ...note }); } });
  await w.call('boss', 'POST', 'playoff', { name: 'Slow', season: 2026 });
  const id = 'league123';
  // Bad round times are refused; 24 hours is the longest.
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/settings`, { roundSeconds: [90000] }))!.status, 400);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/settings`, { pickSeconds: 86401 }))!.status, 400);
  const r = await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB', 'WR'], pickSeconds: 300, roundSeconds: [7200, null, null], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  assert.equal(r!.status, 200);
  assert.deepEqual((r!.body as PlayoffLeague).settings.roundSeconds, [7200], 'trailing "same" rounds are dropped');
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const ann = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  const bossTeam = ann.teams.find((t) => t.ownerId === 'boss')!.id;
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: [ann.myTeamId, bossTeam] });
  type V = PlayoffLeague & { clockLeft: number | null; clockTotal: number | null };
  let v = (await w.call('boss', 'POST', `playoff/${id}/start`))!.body as V;
  assert.equal(v.clockTotal, 7200);
  assert.equal(v.clockLeft, 7200);
  // An hour in: still Ann's pick (the old flat clock would have auto-picked long ago).
  w.tick(3600_000);
  v = (await w.call('zed', 'GET', `playoff/${id}`))!.body as V;
  assert.equal(v.draft.picks.length, 0);
  assert.equal(v.clockLeft, 3600);
  w.tick(3601_000);
  v = (await w.call('zed', 'GET', `playoff/${id}`))!.body as V;
  assert.equal(v.draft.picks.length, 1, 'auto-picked after 2 hours');
  assert.equal(v.clockTotal, 7200, 'pick 2 is still round 1');
  assert.ok(sent.some((n) => n.userIds.includes('boss') && /2 hours to choose/.test(n.body)), JSON.stringify(sent.map((n) => n.body)));
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-4', n: 1 });
  v = (await w.call('zed', 'GET', `playoff/${id}`))!.body as V;
  // Round 2 (snake: boss picks again first) falls back to the league's 5 minutes.
  assert.equal(v.clockTotal, 300);
  assert.equal(v.clockLeft, 300);
  // Pause and resume keep the round's own time.
  await w.call('boss', 'POST', `playoff/${id}/pause`, {});
  w.tick(60_000);
  v = (await w.call('boss', 'POST', `playoff/${id}/pause`, { resume: true }))!.body as V;
  assert.equal(v.clockLeft, 300);
  w.tick(301_000);
  v = (await w.call('zed', 'GET', `playoff/${id}`))!.body as V;
  assert.equal(v.draft.picks.length, 3, 'auto-picked after 5 minutes in round 2');
  // Clearing the round times goes back to one clock for every pick.
  v = (await w.call('boss', 'POST', `playoff/${id}/settings`, { roundSeconds: null }))!.body as V;
  assert.equal(v.settings.roundSeconds, undefined);
});

test('queue vs auto-pick: a queued player taken by someone else is skipped, the next queued one is picked', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'Q2', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB'], pickSeconds: 60, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const ann = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  const bossTeam = ann.teams.find((t) => t.ownerId === 'boss')!.id;
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: [bossTeam, ann.myTeamId] });
  // Ann wants Mahomes, then Pacheco.
  await w.call('ann', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-2', 'sleeper-4'] });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  await w.call('boss', 'POST', `playoff/${id}/pick`, { playerId: 'sleeper-2', n: 0 });
  // Mahomes is gone: the queue drops him on its next save, and auto-pick takes Pacheco.
  let v = (await w.call('ann', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { myQueue: string[] };
  w.tick(61_000);
  v = (await w.call('ann', 'GET', `playoff/${id}`))!.body as PlayoffLeague & { myQueue: string[] };
  assert.equal(v.draft.picks[1].player.id, 'sleeper-4');
  assert.equal(v.draft.picks[1].auto, true);
  const saved = (await w.call('ann', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-2', 'sleeper-4', 'sleeper-3'] }))!.body as { myQueue: string[] };
  assert.deepEqual(saved.myQueue, ['sleeper-3'], 'drafted players are not kept in a queue');
});

test('before the field is set, people can queue players on any team still alive in the race', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'Early', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  type P = { id: string; team: string; outside?: boolean }[];
  // No race data and no field: every NFL team.
  let list = (await w.call('boss', 'GET', `playoff/${id}/players`))!.body as P;
  assert.ok(list.some((p) => p.team === 'KC') && list.some((p) => p.team === 'NYJ'));
  // Mid-season: KC in a spot, BUF chasing, NYJ eliminated.
  w.setRace({ season: 2026, updatedAt: '', oddsFrom: null, teams: [
    { team: 'KC', conf: 'AFC', seed: 3, clinch: '', wins: 9, losses: 5, ties: 0 },
    { team: 'BUF', conf: 'AFC', seed: null, clinch: '', wins: 8, losses: 6, ties: 0 },
    { team: 'NYJ', conf: 'AFC', seed: null, clinch: 'e', wins: 3, losses: 11, ties: 0 },
  ] } as unknown as NflRace);
  list = (await w.call('boss', 'GET', `playoff/${id}/players`))!.body as P;
  assert.ok(list.find((p) => p.id === 'sleeper-2' && p.team === 'KC' && !p.outside), 'Mahomes is searchable');
  assert.ok(list.find((p) => p.team === 'BUF')?.outside, 'chasing teams are marked');
  assert.ok(!list.some((p) => p.team === 'NYJ'), 'eliminated teams are left out');
  // Once the draft starts, only the league's playoff teams.
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  await w.call('ann', 'POST', `playoff/${id}/join`, {});
  await w.call('boss', 'POST', `playoff/${id}/start`);
  list = (await w.call('boss', 'GET', `playoff/${id}/players`))!.body as P;
  assert.ok(list.length > 0 && list.every((p) => p.team === 'BUF' && !p.outside));
});

test('organizer "Auto-pick now": picks the top queued player who fits right away; members cannot', async () => {
  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'Skip', season: 2026 });
  const id = 'league123';
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB', 'RB'], pickSeconds: 7200, playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  await w.call('boss', 'POST', `playoff/${id}/join`, {});
  const ann = (await w.call('ann', 'POST', `playoff/${id}/join`, {}))!.body as PlayoffLeague & { myTeamId: string };
  const bossTeam = ann.teams.find((t) => t.ownerId === 'boss')!.id;
  await w.call('boss', 'POST', `playoff/${id}/order`, { order: [ann.myTeamId, bossTeam] });
  await w.call('ann', 'POST', `playoff/${id}/queue`, { ids: ['sleeper-4'] });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  assert.equal((await w.call('ann', 'POST', `playoff/${id}/pick`, { auto: true, n: 0 }))!.status, 403);
  let v = (await w.call('boss', 'POST', `playoff/${id}/pick`, { auto: true, n: 0 }))!.body as PlayoffLeague;
  assert.equal(v.draft.picks[0].teamId, ann.myTeamId);
  assert.equal(v.draft.picks[0].player.id, 'sleeper-4', 'her queued player, not the best ranked');
  assert.equal(v.draft.picks[0].auto, true);
  // No queue: the best player left who fits.
  v = (await w.call('boss', 'POST', `playoff/${id}/pick`, { auto: true, n: 1 }))!.body as PlayoffLeague;
  assert.equal(v.draft.picks[1].teamId, bossTeam);
  assert.equal(v.draft.picks[1].player.id, 'sleeper-1');
  // A stale screen can't skip the next team by accident.
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/pick`, { auto: true, n: 1 }))!.status, 409);
});

test('clinch alerts: first look only remembers, new clinches tell everyone once, grouped per person', async () => {
  const team = (team: string, name: string, clinch: string) => ({ team, name, conf: 'AFC', division: '', seed: null, wins: 10, losses: 4, ties: 0, record: '10-4', clinch, status: 'hunt', playoffPct: null, superBowlPct: null, winSuperBowlPct: null });
  const race = (teams: ReturnType<typeof team>[]) => ({ season: 2026, updatedAt: '', teams, oddsFrom: null }) as unknown as NflRace;
  const mk = (id: string, owners: string[], draftStartAt?: string) => ({
    id, name: `League ${id}`, season: 2026, commissionerId: 'boss', draft: { status: 'setup', picks: [], order: [] },
    settings: { draftTz: 'America/Chicago', ...(draftStartAt ? { draftStartAt } : {}) },
    teams: owners.map((o, i) => ({ id: `t${i}`, ownerId: o, name: o })), createdAt: '2026-12-01T00:00:00Z',
    viewers: [],
  }) as unknown as PlayoffLeague;
  const a = mk('A', ['pat', 'sam'], '2027-01-10T01:00:00Z');
  const r1 = race([team('KC', 'Kansas City Chiefs', 'z'), team('BUF', 'Buffalo Bills', ''), team('NYJ', 'New York Jets', 'e')]);
  assert.deepEqual(newClinches(a, r1), []);
  assert.deepEqual(a.reminders?.clinched, ['KC']);
  const r2 = race([team('KC', 'Kansas City Chiefs', '*'), team('BUF', 'Buffalo Bills', 'x'), team('NYJ', 'New York Jets', 'e')]);
  assert.deepEqual(newClinches(a, r2), ['BUF']);
  assert.deepEqual(newClinches(a, r2), []);
  // After the draft, nothing.
  const done = mk('D', ['pat']); (done.draft as { status: string }).status = 'done';
  assert.deepEqual(newClinches(done, r2), []);

  const b = mk('B', ['pat']);
  const notes = clinchAlerts([{ league: a, teams: ['BUF'], race: r2 }, { league: b, teams: ['BUF'], race: r2 }]);
  assert.deepEqual(notes.map((n) => n.userIds[0]).sort(), ['boss', 'pat', 'sam']);
  const sam = notes.find((n) => n.userIds[0] === 'sam')!;
  assert.equal(sam.title, 'Bills clinched a playoff spot');
  assert.match(sam.body, /2 of 14 playoff spots are locked\. League A drafts Sat, Jan 9 at 7:00 PM\./);
  assert.equal(sam.path, '/playoffs/A');
  const pat = notes.find((n) => n.userIds[0] === 'pat')!;
  assert.match(pat.body, /Your 2 leagues/);
  assert.equal(pat.path, '/playoffs');
  const two = clinchAlerts([{ league: b, teams: ['KC', 'BUF'], race: r2 }]);
  assert.equal(two.find((n) => n.userIds[0] === 'boss')!.title, 'Chiefs and Bills clinched playoff spots');
  assert.match(two.find((n) => n.userIds[0] === 'boss')!.body, /no draft time yet/);

  // Quiet hours: 9 AM to 8 PM Central only.
  assert.equal(clinchQuiet(Date.parse('2026-12-21T04:00:00Z')), true);
  assert.equal(clinchQuiet(Date.parse('2026-12-21T16:00:00Z')), false);

  // Through the tick: seeds, then alerts once when a team clinches.
  const rows = new Map<string, { league: PlayoffLeague; version: number }>([['A', { league: clone(mk('A', ['pat'])), version: 1 }]]);
  const store = {
    async get(id: string) { const r = rows.get(id); return r ? clone(r) : null; },
    async put(l: PlayoffLeague, v: number) { const r = rows.get(l.id)!; if (r.version !== v) return false; rows.set(l.id, { league: clone(l), version: v + 1 }); return true; },
    async listActive() { return [...rows.values()].map(clone); },
  } as unknown as PlayoffStore;
  let current = r1;
  const sent: { userIds: string[]; title: string }[] = [];
  const deps = { store, nflRace: async () => current, notify: async (userIds: string[], n: { title: string }) => { sent.push({ userIds, title: n.title }); } };
  let t = Date.parse('2026-12-20T18:00:00Z');
  const tick = () => { t += 60_000; return playoffTick({ now: () => new Date(t), fetchJson: async () => { throw new Error('no'); } }, deps); };
  await tick();
  assert.equal(sent.length, 0);
  current = r2;
  await tick();
  assert.deepEqual(sent.map((s) => s.title).sort(), ['Bills clinched a playoff spot', 'Bills clinched a playoff spot']);
  await tick();
  assert.equal(sent.length, 2);
});

test('bowl alerts: game day, final with rank, draft order once; quiet at night; nothing for old news', () => {
  const g = (id: string, name: string, date: string, state: 'pre' | 'post', total: number | null = null, high: number | null = null) =>
    ({ id, name, date, matchup: 'OSU vs ORE', state, total, high, yards: null });
  const mk = () => ({
    id: 'L', name: 'Couch Crew', season: 2026, commissionerId: 'boss', draft: { status: 'setup', picks: [], order: ['a', 'b'] },
    settings: { draftTz: 'America/Chicago', bowlTradesOpen: true, bowls: [], draftStartAt: '2027-01-10T01:00:00Z' },
    teams: [
      { id: 'a', name: 'Ann', ownerId: 'ann', bowl: 'Rose Bowl', bowlPoints: null, bowlHigh: null },
      { id: 'b', name: 'Bo', ownerId: 'bo', bowl: 'Sugar Bowl', bowlPoints: null, bowlHigh: null },
    ],
    bowlGames: [g('1', 'Rose Bowl', '2027-01-01T21:00:00Z', 'pre'), g('2', 'Sugar Bowl', '2027-01-02T01:00:00Z', 'pre')],
    bowlOffers: [], createdAt: '2026-12-01T00:00:00Z', viewers: [],
  }) as unknown as PlayoffLeague;
  const l = mk();
  // 9 PM Central the night before: quiet.
  assert.deepEqual(bowlAlerts(l, Date.parse('2027-01-01T03:00:00Z')), []);
  // 9:30 AM Central on game day: both games kick off within 12 hours.
  const morning = bowlAlerts(l, Date.parse('2027-01-01T15:30:00Z'));
  assert.deepEqual(morning.map((n) => n.title), ['Your Rose Bowl is today', 'Your Sugar Bowl is today']);
  assert.match(morning[0].body, /OSU vs ORE kicks off at 3:00 PM\. Its total points set your draft spot in Couch Crew\. You can still switch/);
  assert.deepEqual(bowlAlerts(l, Date.parse('2027-01-01T16:00:00Z')), []);

  // Rose Bowl final: Ann hears the score and her rank so far.
  Object.assign(l.teams[0], { bowlPoints: 45, bowlHigh: 28 });
  Object.assign(l.bowlGames![0], { state: 'post', total: 45, high: 28 });
  const fin = bowlAlerts(l, Date.parse('2027-01-02T00:30:00Z'));
  assert.equal(fin.length, 1);
  assert.equal(fin[0].title, 'Rose Bowl final: 45 points');
  assert.equal(fin[0].body, "OSU vs ORE ended 28-17. That's 1st of 1 bowl totals so far in Couch Crew. Highest total picks first.");

  // Sugar Bowl ends late at night: waits for the morning, then final + draft order go out together.
  Object.assign(l.teams[1], { bowlPoints: 51, bowlHigh: 30 });
  Object.assign(l.bowlGames![1], { state: 'post', total: 51, high: 30 });
  l.draft.order = ['b', 'a']; l.orderSetBy = 'bowl';
  assert.deepEqual(bowlAlerts(l, Date.parse('2027-01-02T05:00:00Z')), []);
  const next = bowlAlerts(l, Date.parse('2027-01-02T15:05:00Z'));
  assert.deepEqual(next.map((n) => n.title), ['Sugar Bowl final: 51 points', 'Couch Crew: draft order is set', 'Couch Crew: draft order is set', 'Couch Crew: draft order is set']);
  assert.equal(next[0].body, 'OSU vs ORE ended 30-21.');
  assert.match(next.find((n) => n.userIds[0] === 'ann' && /order/.test(n.title))!.body, /You pick 2nd of 2\. The draft is Sat, Jan 9 at 7:00 PM\./);
  assert.equal(next.filter((n) => n.userIds[0] === 'boss').length, 1);
  assert.deepEqual(bowlAlerts(l, Date.parse('2027-01-02T16:00:00Z')), []);
  // Merged: Bo gets one alert, not two.
  const merged = mergeByPerson(next);
  const bo = merged.find((n) => n.userIds[0] === 'bo')!;
  assert.equal(bo.title, 'Bowl game updates');
  assert.equal(bo.body, 'Sugar Bowl final: 51 points. Couch Crew: draft order is set.');
  assert.equal(merged.length, 3);

  // A league first seen after the bowls are long over stays quiet (no old news).
  const old = mk();
  Object.assign(old.teams[0], { bowlPoints: 45 }); Object.assign(old.teams[1], { bowlPoints: 51 });
  old.orderSetBy = 'bowl';
  assert.deepEqual(bowlAlerts(old, Date.parse('2027-01-06T16:00:00Z')), []);
  assert.equal(old.reminders?.bowlOrder, 'a,b');
  // After the draft starts, nothing.
  const live = mk(); (live.draft as { status: string }).status = 'live';
  assert.deepEqual(bowlAlerts(live, Date.parse('2027-01-01T15:30:00Z')), []);
});

test('bowl event alerts: draw, trade offer, accepted, turned down; never to the person who did it', async () => {
  const sent: { userIds: string[]; title: string; body: string }[] = [];
  const w = world({ notify: async (userIds: string[], note: { title: string; body: string }) => { sent.push({ userIds, ...note }); } });
  await w.call('boss', 'POST', 'playoff', { name: 'Fam', season: 2026 });
  const id = 'league123';
  await w.call('ann', 'POST', `playoff/${id}/join`, {});
  await w.call('bo', 'POST', `playoff/${id}/join`, {});
  assert.equal(sent.length, 0);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/bowls/random`, {}))!.status, 200);
  const drew = sent.filter((n) => /^You drew the /.test(n.title));
  assert.deepEqual(drew.flatMap((n) => n.userIds).sort(), ['ann', 'bo']);
  assert.match(drew[0].body, /Its total points set your draft spot in Fam/);
  let l = w.rows.get(id)!.league;
  const ann = l.teams.find((t) => t.ownerId === 'ann')!; const bo = l.teams.find((t) => t.ownerId === 'bo')!;
  sent.length = 0;
  await w.call('ann', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: bo.id });
  assert.deepEqual(sent.map((n) => [n.userIds[0], n.title]), [['bo', 'Bowl trade offer']]);
  assert.match(sent[0].body, new RegExp(`${ann.name} wants to swap their ${ann.bowl} for your ${bo.bowl}`));
  l = w.rows.get(id)!.league;
  sent.length = 0;
  await w.call('bo', 'POST', `playoff/${id}/bowls/answer`, { offerId: l.bowlOffers[0].id, accept: false });
  assert.deepEqual(sent.map((n) => [n.userIds[0], n.title]), [['ann', 'Bowl trade turned down']]);
  await w.call('ann', 'POST', `playoff/${id}/bowls/offer`, { toTeamId: bo.id });
  l = w.rows.get(id)!.league;
  sent.length = 0;
  await w.call('bo', 'POST', `playoff/${id}/bowls/answer`, { offerId: l.bowlOffers[0].id, accept: true });
  assert.deepEqual(sent.map((n) => [n.userIds[0], n.title]), [['ann', `Your bowl game is now the ${bo.bowl}`]]);
  assert.match(sent[0].body, new RegExp(`${bo.name} has your ${ann.bowl} now`));

  // Pure check: an ESPN rename isn't news, and a featured league is quiet.
  const snap = { teams: [{ id: 'a', bowl: 'Alamo Bowl' }], offers: [] };
  const after = { id: 'X', name: 'X', draft: { status: 'setup' }, settings: {}, teams: [{ id: 'a', name: 'A', ownerId: 'u', bowl: 'Valero Alamo Bowl' }], bowlOffers: [] } as unknown as PlayoffLeague;
  assert.deepEqual(bowlEventAlerts(snap, after, null), []);
  assert.equal(typeof bowlSnap(after).teams[0].bowl, 'string');
});

test('bowl alerts through the tick: ESPN pulled once per pass for every league, one alert per person', async () => {
  const ev = (id: string, date: string, headline: string, scores: [number, number] | null) => ({
    id, date, name: 'X at Y', competitions: [{ notes: [{ headline }], competitors: [
      { homeAway: 'home', team: { abbreviation: 'HOM' }, score: scores ? String(scores[0]) : '0' },
      { homeAway: 'away', team: { abbreviation: 'AWY' }, score: scores ? String(scores[1]) : '0' }] }],
    status: { type: { completed: !!scores, state: scores ? 'post' : 'pre' } },
  });
  let rose: [number, number] | null = null;
  let boards = 0;
  const fetchJson = async (url: string) => {
    if (url.includes('/scoreboard')) { boards++; return { events: [ev('1', '2026-12-31T21:00:00Z', 'Rose Bowl', rose), ev('2', '2027-01-01T01:00:00Z', 'Sugar Bowl', null)] }; }
    throw new Error('no');
  };
  const mk = (id: string, team: string, bowl: string) => ({
    id, name: `League ${id}`, season: 2026, commissionerId: 'boss', draft: { status: 'setup', picks: [], order: [] },
    settings: { bowlTradesOpen: true, bowls: ['Rose Bowl', 'Sugar Bowl'] },
    teams: [{ id: `${id}1`, name: 'Pat', ownerId: 'pat', bowl, bowlPoints: null, bowlHigh: null }, { id: `${id}2`, name: team, ownerId: team, bowl: bowl === 'Rose Bowl' ? 'Sugar Bowl' : 'Rose Bowl', bowlPoints: null, bowlHigh: null }],
    bowlOffers: [], createdAt: '2026-12-01T00:00:00Z', viewers: [],
  }) as unknown as PlayoffLeague;
  const rows = new Map<string, { league: PlayoffLeague; version: number }>([['A', { league: mk('A', 'sam', 'Rose Bowl'), version: 1 }], ['B', { league: mk('B', 'kim', 'Rose Bowl'), version: 1 }]]);
  const store = {
    async get(id: string) { const r = rows.get(id); return r ? clone(r) : null; },
    async put(l: PlayoffLeague, v: number) { const r = rows.get(l.id)!; if (r.version !== v) return false; rows.set(l.id, { league: clone(l), version: v + 1 }); return true; },
    async listActive() { return [...rows.values()].map(clone); },
  } as unknown as PlayoffStore;
  const sent: { userIds: string[]; title: string; body: string }[] = [];
  const deps = { store, notify: async (userIds: string[], n: { title: string; body: string }) => { sent.push({ userIds, ...n }); } };
  let t = Date.parse('2026-12-31T15:30:00Z'); // 9:30 AM Central, Rose Bowl day
  const tick = (ms: number) => { t += ms; return playoffTick({ now: () => new Date(t), fetchJson }, deps); };
  await tick(0);
  assert.equal(boards, 1, 'one ESPN pull shared by both leagues');
  // Pat has the Rose Bowl in both leagues: one merged alert.
  const pat = sent.filter((s) => s.userIds[0] === 'pat');
  assert.equal(pat.length, 1);
  assert.equal(pat[0].title, 'Bowl game updates');
  assert.deepEqual(sent.map((s) => s.userIds[0]).sort(), ['kim', 'pat', 'sam']);
  sent.length = 0;
  await tick(5 * 60_000);
  assert.equal(boards, 1, 'not again within 15 minutes');
  assert.equal(sent.length, 0);
  // Rose Bowl ends 31-24 at 7 PM Central; the next ESPN pull sends the finals.
  rose = [31, 24];
  t = Date.parse('2027-01-01T01:00:00Z');
  await tick(0);
  assert.equal(boards, 2);
  assert.ok(sent.some((s) => s.userIds[0] === 'pat' && /Rose Bowl final: 55 points/.test(s.body)));
  assert.deepEqual(sent.map((s) => s.userIds[0]), ['pat']);
  assert.equal(rows.get('A')!.league.teams[0].bowlPoints, 55);
});

test('after-game alerts: only teams with players in that game, once, after stats settle, with their points', async () => {
  const kick = Date.parse('2027-01-16T21:30:00Z');
  let state: 'in' | 'post' = 'in';
  const board = () => ({ events: [
    { id: 'g1', date: new Date(kick).toISOString(), status: { type: { state, completed: state === 'post', shortDetail: 'Final' } },
      competitions: [{ competitors: [{ homeAway: 'home', team: { abbreviation: 'BUF' }, score: '27', winner: true }, { homeAway: 'away', team: { abbreviation: 'DEN' }, score: '20', winner: false }] }] },
    { id: 'g2', date: new Date(kick + 86_400_000).toISOString(), status: { type: { state: 'pre', completed: false } },
      competitions: [{ competitors: [{ homeAway: 'home', team: { abbreviation: 'KC' } }, { homeAway: 'away', team: { abbreviation: 'LAC' } }] }] },
  ] });
  const fetchJson = async (url: string) => {
    if (url.includes('scoreboard')) { if (url.includes('week=1&')) return board(); return { events: [] }; }
    if (url.includes('/19?') || url.includes('week=19') || /\/2026\/1\b/.test(url)) return [
      { player_id: '1', stats: { gp: 1, pts_ppr: 28.4, pts_half_ppr: 28.4, pts_std: 28.4 } },
      { player_id: '2', stats: { gp: 1, pts_ppr: 6, pts_half_ppr: 6, pts_std: 6 } },
    ];
    return [];
  };
  const pick = (n: number, teamId: string, id: string, name: string, team: string) => ({ n, round: 1, teamId, slot: 'QB', player: { id: `sleeper-${id}`, name, position: 'QB', team } });
  const league = {
    id: 'L', name: 'Dads', season: 2026, commissionerId: 'boss', viewers: [], bowlOffers: [], createdAt: '2026-12-01T00:00:00Z',
    settings: { scoring: 'ppr', slots: ['QB'], sleeperWeeks: { WC: 1, DIV: 2, CONF: 3, SB: 4 }, challenges: [], playoffTeams: [] },
    draft: { status: 'done', order: [], teamGames: { BUF: 1 }, picks: [pick(1, 't1', '1', 'Josh Allen', 'BUF'), pick(2, 't1', '2', 'Bo Nix', 'DEN'), pick(3, 't2', '3', 'Patrick Mahomes', 'KC')] },
    teams: [{ id: 't1', ownerId: 'pat', name: 'P' }, { id: 't2', ownerId: 'sam', name: 'S' }],
    points: {}, yards: {}, plays: {}, manualPoints: {}, eliminated: [], challenges: {}, chat: [],
  } as unknown as PlayoffLeague;
  let row = { league, version: 1 };
  const store = {
    async get() { return clone(row); }, async listActive() { return [clone(row)]; },
    async put(l: PlayoffLeague, v: number) { if (row.version !== v) return false; row = { league: clone(l), version: v + 1 }; return true; },
  } as unknown as PlayoffStore;
  const sent: { userIds: string[]; title: string; body: string }[] = [];
  const deps = { store, notify: async (userIds: string[], n: { title: string; body: string }) => { sent.push({ userIds, ...n }); } };
  let t = kick + 3600_000;
  const tick = async (min: number) => { t += min * 60_000; await playoffTick({ now: () => new Date(t), fetchJson }, deps); };
  await tick(1);
  assert.equal(sent.length, 0, 'nothing while the game is on');
  state = 'post';
  await tick(120);
  await tick(5);
  assert.equal(sent.length, 0, 'waits for the stats');
  await tick(6);
  assert.deepEqual(sent, [{ userIds: ['pat'], title: 'BUF beat DEN 27-20: you got 34.4 points', body: "Josh Allen 28.4, Bo Nix 6. You're 1st of 2 with 34.4. Dads.", path: '/playoffs/L' }]);
  await tick(5);
  assert.equal(sent.length, 1, 'once');
  // A league that finishes its draft later isn't told about old games.
  row.league.reminders = {};
  await tick(24 * 60);
  await tick(30);
  assert.equal(sent.filter((s) => s.title.startsWith('BUF')).length, 1);
});

// ---- League Pass and team packs ----
function purchaseWorld() {
  type Row = { transactionId: string; userId: string; productId: string; leagueId: string | null; environment: string; boughtAt: string; revoked?: string | null };
  const rows = new Map<string, Row>();
  const store: PurchaseStore = {
    async add(p) { if (!rows.has(p.transactionId)) rows.set(p.transactionId, clone(p)); const r = rows.get(p.transactionId)!; return r.userId !== p.userId ? 'taken' : r.revoked ? 'revoked' : 'ok'; },
    async get(tx) { const r = rows.get(tx); return r && !r.revoked ? clone(r) : null; },
    async list(u) { return [...rows.values()].filter((r) => r.userId === u && !r.revoked).map(clone); },
    async claim(tx, leagueId) { const r = rows.get(tx); if (!r || r.leagueId || r.revoked) return false; r.leagueId = leagueId; return true; },
    async release(tx) { const r = rows.get(tx); if (r) r.leagueId = null; },
    async setRevoked(tx, at) { const r = rows.get(tx); if (!r) return null; r.revoked = at; return clone(r); },
  };
  let n = 0;
  const ids = ['league123', 'league456', 'league789'];
  const w = world({ newShortId: () => ids[n++] ?? `leaguex${n}`, purchases: { store, verify: async (jws: string) => { if (jws.startsWith('bad')) throw new Error('not apple'); return JSON.parse(jws); } } });
  const tx = (user: string, product: string, id: string, o: Record<string, unknown> = {}) => JSON.stringify({ bundleId: 'com.weltzcraft.playoffs', productId: `com.weltzcraft.playoffs.${product}`, transactionId: id, originalTransactionId: id, appAccountToken: user.toUpperCase(), purchaseDate: Date.parse('2027-01-08T00:00:00Z'), environment: 'Production', ...o });
  const buy = async (user: string, jws: string[], leagueId?: string) => (await w.call(user, 'POST', 'playoff/purchases', { transactions: jws, leagueId }))!;
  const league = async (user: string, id: string) => (await w.call(user, 'GET', `playoff/${id}`))!.body as ReturnType<typeof playoffView>;
  return { ...w, rows2: rows, tx, buy, league };
}

test('League Pass: organizer buys it for one league, once; extras need it; a refund takes it away', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One' });
  await w.call('boss', 'POST', 'playoff', { name: 'Two' });
  await w.call('pat', 'POST', 'playoff/league123/join', { name: 'Pats Team' });
  assert.equal((await w.call('boss', 'POST', 'playoff/league123/extras', { theme: 'snow' }))!.status, 402);
  assert.equal((await w.league('boss', 'league123')).pass, null);
  // Faked, unsigned, another app's or another account's transactions unlock nothing.
  assert.deepEqual((await w.buy('boss', ['bad'], 'league123')).body, { packs: [], unusedPasses: 0, done: [], passAdded: false });
  assert.equal(((await w.buy('boss', [w.tx('boss', 'leaguepass', 'x', { bundleId: 'com.other' })], 'league123')).body as { passAdded: boolean }).passAdded, false);
  const other = (await w.buy('boss', [w.tx('pat', 'leaguepass', 'y')], 'league123')).body as { done: string[]; note: string };
  assert.deepEqual(other.done, []);
  assert.match(other.note, /different account/);
  // The real one.
  const jws = w.tx('boss', 'leaguepass', 'T1');
  const got = (await w.buy('boss', [jws], 'league123')).body as { done: string[]; passAdded: boolean; unusedPasses: number };
  assert.deepEqual([got.done, got.passAdded, got.unusedPasses], [['T1'], true, 0]);
  // Sent again (a dropped connection), and for a second league: still one pass on one league.
  await w.buy('boss', [jws], 'league123');
  await w.buy('boss', [jws], 'league456');
  assert.ok((await w.league('pat', 'league123')).pass);
  assert.equal((await w.league('boss', 'league456')).pass, null);
  assert.equal('tx' in ((await w.league('pat', 'league123')).pass as object), false);
  // Only the organizer changes the look; bad values are refused.
  assert.equal((await w.call('pat', 'POST', 'playoff/league123/extras', { theme: 'snow' }))!.status, 403);
  assert.equal((await w.call('boss', 'POST', 'playoff/league123/extras', { theme: 'nope' }))!.status, 400);
  const themed = (await w.call('boss', 'POST', 'playoff/league123/extras', { theme: 'snow', roast: 'savage' }))!.body as PlayoffLeague;
  assert.deepEqual([themed.settings.theme, themed.settings.roast], ['snow', 'savage']);
  // Saving other settings keeps them.
  const kept = (await w.call('boss', 'POST', 'playoff/league123/settings', { pickSeconds: 60 }))!.body as PlayoffLeague;
  assert.deepEqual([kept.settings.theme, kept.settings.roast], ['snow', 'savage']);
  // Rolling back to a copy from before the pass keeps the pass.
  const first = ((await w.call('boss', 'GET', 'playoff/league123/backups'))!.body as { id: number }[]).at(-1)!;
  assert.ok(((await w.call('boss', 'POST', 'playoff/league123/restore', { backupId: first.id }))!.body as PlayoffLeague).pass);
  // Refund, then the refund taken back.
  const note = (type: string, o = {}) => JSON.stringify({ notificationType: type, data: { signedTransactionInfo: w.tx('boss', 'leaguepass', 'T1', o) } });
  assert.equal((await w.call(null, 'POST', 'playoff/apple-notify', { signedPayload: 'bad' }))!.status, 400);
  await w.call(null, 'POST', 'playoff/apple-notify', { signedPayload: note('REFUND', { revocationDate: 1 }) });
  assert.equal((await w.league('boss', 'league123')).pass, null);
  assert.equal(((await w.buy('boss', [jws], 'league123')).body as { passAdded: boolean }).passAdded, false);
  await w.call(null, 'POST', 'playoff/apple-notify', { signedPayload: note('REFUND_REVERSED') });
  assert.ok((await w.league('boss', 'league123')).pass);
});

test('without the League Pass each grade carries only the start of its savage roast', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One' });
  const l = w.rows.get('league123')!.league;
  assert.deepEqual(gradesFor(l), []);
  const p = (n: number, teamId: string, position: string) => ({ n, round: Math.floor(n / 2) + 1, teamId, player: { id: `p${n}`, name: `Player ${n}`, position, team: 'BUF' }, at: '', by: 'x' });
  const done = { ...l, teams: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], draft: { ...l.draft, status: 'done', picks: [p(0, 'a', 'QB'), p(1, 'b', 'K'), p(2, 'b', 'RB'), p(3, 'a', 'WR')] } } as unknown as typeof l;
  const free = gradesFor(done);
  const full = gradesFor({ ...done, pass: { at: '', by: 'boss', txn: 'x' }, settings: { ...done.settings, roast: 'savage' } } as unknown as typeof l);
  assert.equal(free.length, 2);
  for (const g of free) {
    const line = full.find((f) => f.teamId === g.teamId)!.line;
    assert.ok(g.tease && line.startsWith(g.tease) && g.tease.length < line.length * 0.8, `${g.tease} / ${line}`);
    assert.notEqual(g.line, line);
  }
  assert.ok(full.every((g) => g.tease === undefined));
});

test('a purchase refunded before the app sent it in unlocks nothing later; a refund taken back does', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One' });
  const note = (type: string, what: string, id: string, o = {}) => w.call(null, 'POST', 'playoff/apple-notify', { signedPayload: JSON.stringify({ notificationType: type, data: { signedTransactionInfo: w.tx('boss', what, id, o) } }) });
  await note('REFUND', 'leaguepass', 'R1', { revocationDate: 1 });
  await note('REFUND', 'pack.ice', 'R2', { revocationDate: 1 });
  const late = (await w.buy('boss', [w.tx('boss', 'leaguepass', 'R1'), w.tx('boss', 'pack.ice', 'R2')], 'league123')).body as { packs: string[]; unusedPasses: number; passAdded: boolean };
  assert.deepEqual([late.packs, late.unusedPasses, late.passAdded], [[], 0, false]);
  assert.equal((await w.league('boss', 'league123')).pass, null);
  await note('REFUND_REVERSED', 'pack.ice', 'R2');
  assert.deepEqual(((await w.call('boss', 'GET', 'playoff/purchases'))!.body as { packs: string[] }).packs, ['ice']);
});

test('League Pass: a member cannot put one on the league; an unused pass waits and comes back when a league is deleted early', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One' });
  await w.call('pat', 'POST', 'playoff', { name: 'Two' });
  const r = (await w.buy('pat', [w.tx('pat', 'leaguepass', 'T2')], 'league123')).body as { unusedPasses: number; passAdded: boolean; note: string; done: string[] };
  assert.deepEqual([r.unusedPasses, r.passAdded, r.done], [1, false, ['T2']]);
  assert.match(r.note, /organizer/);
  assert.equal(((await w.call('pat', 'POST', 'playoff/purchases', { useCredit: true, leagueId: 'league456' }))!.body as { passAdded: boolean }).passAdded, true);
  assert.equal((await w.call('pat', 'POST', 'playoff/purchases', { useCredit: true, leagueId: 'league456' }))!.status, 400);
  await w.call('pat', 'DELETE', 'playoff/league456');
  assert.equal(((await w.call('pat', 'GET', 'playoff/purchases'))!.body as { unusedPasses: number }).unusedPasses, 1);
});

test('two requests at once put one pass on one league only', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One' });
  await w.call('boss', 'POST', 'playoff', { name: 'Two' });
  const jws = w.tx('boss', 'leaguepass', 'T3');
  await Promise.all([w.buy('boss', [jws], 'league123'), w.buy('boss', [jws], 'league456')]);
  const on = [await w.league('boss', 'league123'), await w.league('boss', 'league456')].filter((l) => l.pass);
  assert.equal(on.length, 1);
});

test('team packs: pictures, walk-up effect and card style need the owner to have the pack, in every league; refunds strip them', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One' });
  const l = (await w.call('pat', 'POST', 'playoff/league123/join', { name: 'Pats Team' }))!.body as PlayoffLeague;
  const teamId = l.teams[0].id;
  const look = (user: string, body: object) => w.call(user, 'POST', 'playoff/league123/look', { teamId, ...body });
  assert.equal((await look('pat', { badge: 'fire-dragon' }))!.status, 402);
  await w.buy('pat', [w.tx('pat', 'pack.fire', 'P1')]);
  assert.deepEqual(((await w.call('pat', 'GET', 'playoff/purchases'))!.body as { packs: string[] }).packs, ['fire']);
  assert.equal((await look('pat', { badge: 'fire-dragon', effect: 'fire', cardStyle: 'fire' }))!.status, 200);
  assert.equal((await look('pat', { effect: 'ice' }))!.status, 402);
  assert.equal((await look('pat', { effect: 'gold' }))!.status, 400);
  // The organizer can set the owner's pack picture for them, but not one the owner doesn't have. Free pictures always work.
  assert.equal((await look('boss', { badge: 'fire-ball' }))!.status, 200);
  assert.equal((await look('boss', { badge: 'ice-yeti' }))!.status, 402);
  assert.equal((await look('pat', { badge: 'taco' }))!.status, 200);
  await look('pat', { badge: 'fire-ball' });
  assert.equal(liveCardState(w.rows.get('league123')!.league, 'pat', Date.now()).style, 'fire');
  // Someone else restoring the same Apple purchase on another account doesn't get it.
  assert.match(((await w.buy('sam', [w.tx('pat', 'pack.fire', 'P1')])).body as { note: string }).note, /different account/);
  await w.call(null, 'POST', 'playoff/apple-notify', { signedPayload: JSON.stringify({ notificationType: 'REFUND', data: { signedTransactionInfo: w.tx('pat', 'pack.fire', 'P1', { revocationDate: 1 }) } }) });
  const team = (await w.league('pat', 'league123')).teams[0];
  assert.deepEqual([team.badge, team.effect, team.cardStyle], [undefined, undefined, undefined]);
});

test('trophy case and next season: the champion is kept, teams stay, everything else starts over', async () => {
  const w = purchaseWorld();
  await w.call('boss', 'POST', 'playoff', { name: 'One', season: 2026 });
  await w.buy('boss', [w.tx('boss', 'leaguepass', 'T1')], 'league123');
  assert.equal((await w.call('boss', 'POST', 'playoff/league123/trophies', { season: 2099, team: 'X' }))!.status, 400);
  await w.call('boss', 'POST', 'playoff/league123/trophies', { season: 2024, team: 'Old Champs', last: 'Old Losers' });
  await w.call('boss', 'POST', 'playoff/league123/trophies', { season: 2025, team: 'Typo' });
  await w.call('boss', 'POST', 'playoff/league123/trophies', { season: 2025, team: 'Fixed' });
  assert.equal((await w.call('boss', 'POST', 'playoff/league123/next-season'))!.status, 400);
  const row = w.rows.get('league123')!;
  row.league.teams = ['A', 'B', 'C'].map((name, i) => ({ id: `t${i}`, name, ownerId: ['boss', 'pat', 'sam'][i], ownerName: `Owner ${name}`, bowl: 'Rose Bowl', bowlPoints: 40, bowlHigh: 30, paid: 'yes', paidAt: 'x', prediction: null }));
  row.league.draft = { status: 'done', order: ['t0', 't1', 't2'], startedAt: null, doneAt: 'x', firstDoneAt: 'x', picks: ['t0', 't1', 't2'].map((teamId, n) => ({ n, round: 1, teamId, player: { id: `p${n}`, name: `P${n}`, position: 'RB', team: 'BUF' }, slot: 'RB', at: 'x', by: 'x' })) };
  row.league.points = { p0: { WC: 5 }, p1: { WC: 20 }, p2: { WC: 1 } };
  row.league.pointsUpdatedAt = new Date('2027-01-08T23:00:00Z').toISOString();
  row.league.roundsFinal = { WC: true, DIV: true, CONF: true, SB: true };
  const view = await w.league('pat', 'league123');
  assert.equal(view.seasonOver, true);
  assert.deepEqual(view.trophies.map((t) => [t.season, t.team, t.last]), [[2026, 'B', 'C'], [2025, 'Fixed', undefined], [2024, 'Old Champs', 'Old Losers']]);
  assert.equal((await w.call('pat', 'POST', 'playoff/league123/next-season'))!.status, 403);
  const next = (await w.call('boss', 'POST', 'playoff/league123/next-season'))!.body as ReturnType<typeof playoffView>;
  assert.deepEqual([next.season, next.draft.status, next.draft.picks.length, next.teams.length, next.teams[1].ownerId, next.teams[1].paid, next.teams[1].bowl], [2027, 'setup', 0, 3, 'pat', 'no', '']);
  assert.deepEqual(next.trophies.map((t) => t.season), [2026, 2025, 2024]);
  assert.equal(next.trophies[0].owner, 'Name pat'); // the name on their account today
  assert.ok(next.pass);
  assert.equal((await w.call('boss', 'POST', 'playoff/league123/next-season'))!.status, 400);
});

test('savage roasts: every situation covered, no repeats with the free lines, clean words, off without the switch', () => {
  assert.deepEqual(Object.keys(SAVAGE_LINES).sort(), Object.keys(ROAST_LINES).sort());
  const all = Object.values(SAVAGE_LINES).flat();
  assert.equal(new Set([...all, ...Object.values(ROAST_LINES).flat()]).size, all.length + Object.values(ROAST_LINES).flat().length);
  for (const line of all) assert.doesNotMatch(line, /\b(beer|drunk|drink|weed|damn|hell|crap|stupid|idiot|sucks?|bet|gambl\w*|kill|die|dead)\b/i, line);
  const teams = Array.from({ length: 14 }, (_, i) => ({ id: `t${i}` }));
  const picks = Array.from({ length: 14 * 5 }, (_, n) => ({ n, round: Math.floor(n / 14) + 1, teamId: `t${n % 14}`, player: { id: `p${n}`, name: `P${n}`, position: ['RB', 'WR', 'QB', 'K', 'DEF'][Math.floor(n / 14)], team: n % 2 ? 'BUF' : 'KC' }, rank: ((n * 37) % 90) + 1 }));
  const input = { id: 'x', teams, slots: ['RB', 'WR', 'QB', 'K', 'DEF'], picks, seeds: [{ team: 'BUF', seed: 1, conf: 'AFC' as const }, { team: 'KC', seed: 2, conf: 'AFC' as const }], games: { BUF: 3, KC: 2 } };
  const mild = draftGrades(input); const savage = draftGrades({ ...input, savage: true });
  assert.deepEqual(savage.map((g) => [g.teamId, g.grade]), mild.map((g) => [g.teamId, g.grade]));
  assert.ok(savage.every((g) => !mild.some((m) => m.line === g.line)));
  assert.equal(new Set(savage.map((g) => g.line)).size, 14);
  for (const g of savage) assert.doesNotMatch(g.line, /[{}]|undefined/);
});

test('injured reserve: auto-pick takes one only from the queue, and the list puts them last', async () => {
  const l = {
    settings: { playoffTeams: [{ team: 'KC', seed: 1 }, { team: 'BUF', seed: 2 }], slots: ['RB', 'WR'] },
    draft: { picks: [] }, queues: { a: ['sleeper-4', 'sleeper-6'] },
  } as unknown as PlayoffLeague;
  assert.equal(bestAvailable(l, 'a', POOL)!.id, 'sleeper-4');
  const hurt = POOL.map((p) => (p.id === 'sleeper-4' ? { ...p, ir: true, rank: 99 } : p));
  assert.equal(bestAvailable(l, 'a', hurt)!.id, 'sleeper-4', 'queued on purpose');
  assert.equal(bestAvailable({ ...l, queues: {} }, 'a', hurt)!.id, 'sleeper-3', 'on its own it takes the best healthy player');

  const listed = getPlayoffPlayers() as { rank: number; ir?: boolean; position: string }[];
  const reserve = listed.filter((p) => p.ir);
  const healthyLast = Math.max(...listed.filter((p) => !p.ir).map((p) => p.rank));
  assert.ok(reserve.every((p) => p.rank > healthyLast && p.position !== 'K'), 'injured reserve sits below everyone healthy');
});

const SEEDS14 = ['BUF', 'KC', 'JAX', 'CIN', 'DEN', 'PIT', 'NE'].map((team, i) => ({ team, seed: i + 1, conf: 'AFC' as const }))
  .concat(['SF', 'CHI', 'NYG', 'CAR', 'DET', 'MIN', 'LAR'].map((team, i) => ({ team, seed: i + 1, conf: 'NFC' as const })) as never);
const fullRace = (seeds = SEEDS14) => ({ season: 2026, updatedAt: '', oddsFrom: null, teams: seeds.map((s) => ({ ...s, name: s.team, division: '', wins: 11, losses: 6, ties: 0, record: '11-6', clinch: 'x', status: 'wildcard', playoffPct: 100, superBowlPct: null, winSuperBowlPct: null })) }) as unknown as NflRace;
const nTeams = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `T${i + 1}` }));

test('too few NFL teams set: the draft says why instead of starting, and the field fills in once it is final', async () => {
  const w = world({ players: getPlayoffPlayers });
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: nTeams(12) });
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: [{ team: 'SF', seed: 0, conf: 'NFC' }] });
  const r = await w.call('boss', 'POST', `playoff/${id}/start`);
  assert.equal(r!.status, 400);
  assert.match(String(r!.body), /12 teams need 12 quarterbacks .* only has \d+\. Fill in the rest/);
  w.setRace(fullRace());
  const l = (await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague;
  assert.equal(l.settings.playoffTeams.length, 14);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/start`))!.status, 200);
  // Eight teams picked on purpose (a league that starts in the Divisional round) stay as set.
  await w.call('boss', 'POST', `playoff/${id}/reset`);
  await w.call('boss', 'POST', `playoff/${id}/settings`, { playoffTeams: SEEDS14.filter((s) => s.seed <= 4) });
  assert.equal(((await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague).settings.playoffTeams.length, 8);
  assert.equal((await w.call('boss', 'POST', `playoff/${id}/start`))!.status, 200);
});

test('a 40-team league never freezes: a position with nobody left can be drafted twice, never twice on one team', async () => {
  const w = world({ players: getPlayoffPlayers });
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: nTeams(40) });
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['TE', 'TE', 'FLX', 'K'], playoffTeams: SEEDS14 });
  await w.call('boss', 'POST', `playoff/${id}/start`);
  let l!: PlayoffLeague;
  for (let i = 0; i < 160; i++) { const r = await w.call('boss', 'POST', `playoff/${id}/pick`, { auto: true }); assert.equal(r!.status, 200, String(r!.body)); l = r!.body as PlayoffLeague; }
  assert.equal(l.draft.status, 'done');
  for (const t of l.teams) { const ids = l.draft.picks.filter((p) => p.teamId === t.id).map((p) => p.player.id); assert.equal(new Set(ids).size, 4); }
});

test('clearing the draft after its set time does not start it again on its own; a new time does', async () => {
  const w = world();
  const id = 'league123';
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  await w.call('boss', 'POST', `playoff/${id}/teams`, { teams: [{ name: 'A' }, { name: 'B' }] });
  await w.call('boss', 'POST', `playoff/${id}/settings`, { slots: ['QB'], draftStartAt: '2027-01-08T22:59:00Z', playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }, { team: 'KC', seed: 2, conf: 'AFC' }] });
  const status = async () => ((await w.call('boss', 'GET', `playoff/${id}`))!.body as PlayoffLeague).draft.status;
  assert.equal(await status(), 'live');
  w.tick(5 * 60_000);
  await w.call('boss', 'POST', `playoff/${id}/reset`);
  w.tick(60_000);
  assert.equal(await status(), 'setup');
  await w.call('boss', 'POST', `playoff/${id}/settings`, { draftStartAt: '2027-01-08T23:30:00Z' });
  assert.equal(await status(), 'setup');
  w.tick(30 * 60_000);
  assert.equal(await status(), 'live');
});

test('knocked-out teams stay in the order they lost when ESPN misses a round', async () => {
  const g = (id: string, win: string, lose: string) => ({ id, date: '2027-01-16T18:00:00Z', status: { type: { completed: true, state: 'post' } }, competitions: [{ competitors: [{ homeAway: 'home', winner: true, score: '24', team: { abbreviation: win } }, { homeAway: 'away', winner: false, score: '10', team: { abbreviation: lose } }] }] });
  const boards: Record<string, unknown[]> = { 1: [g('1', 'BUF', 'NE')], 2: [g('2', 'KC', 'BUF')] };
  const l = { season: 2026, eliminated: [] as string[], nflGames: [] } as unknown as PlayoffLeague;
  const from = (down: string) => async (url: string) => { const w = /week=(\d)/.exec(url)![1]; if (w === down) throw new Error('offline'); return { events: boards[w] ?? [] }; };
  await syncNflResults(l, from('1'));
  assert.deepEqual(l.eliminated, ['BUF']);
  await syncNflResults(l, from(''));
  assert.deepEqual(l.eliminated, ['NE', 'BUF']);
});
