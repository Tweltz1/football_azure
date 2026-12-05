// Playoff league API against in-memory storage: `node --test supabase/tests/playoff.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Ctx } from '../functions/_shared/handlers.ts';
import { loadNflRace, parseOdds, parseStandings, type NflRace } from '../functions/_shared/nflRace.ts';
import { cleanBowlName, parseBowlBoard, parseTotalYards, playoffRoute, syncBowls, type PlayoffLeague, type PlayoffStore } from '../functions/_shared/playoff.ts';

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
    async findByCode(code) { const r = [...rows.values()].find((x) => x.league.joinCode === code); return r ? { league: clone(r.league), version: r.version } : null; },
    async listFor(userId) { return [...rows.values()].filter((r) => r.members.includes(userId)).map((r) => clone(r.league)); },
    async remove(id) { rows.delete(id); },
  };
  let stats: Record<number, unknown[]> = {};
  let clock = Date.parse('2027-01-08T23:00:00Z');
  let race: NflRace | null = null;
  const deps = { store, newShortId: () => 'league123', newJoinCode: () => 'ABC234', nflRace: async () => race };
  const call = async (user: string | null, method: string, path: string, body?: unknown) => {
    const ctx = {
      userId: user, displayName: user ? `Name ${user}` : null, now: () => new Date(clock),
      playerPool: () => clone(POOL),
      fetchJson: async (url: string) => { const w = Number(/\/(\d)\?season_type=post/.exec(url)?.[1]); if (!stats[w]) throw new Error('no'); return stats[w]; },
      log: { info() {}, warn() {}, error() {} },
    } as unknown as Ctx;
    return playoffRoute(ctx, deps, method, path.split('/').filter(Boolean), body);
  };
  return { call, rows, setStats: (s: typeof stats) => { stats = s; }, tick: (ms: number) => { clock += ms; }, setRace: (r: NflRace | null) => { race = r; } };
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
  ] };
  const games = parseBowlBoard(board);
  assert.deepEqual(games.map((g) => g.name), ['Early Bowl', 'Sugar Bowl', 'Rose Bowl', 'Orange Bowl']);
  assert.equal(games[2].total, 55);
  assert.equal(games[2].high, 31);
  assert.equal(parseTotalYards({ boxscore: { teams: [{ statistics: [{ name: 'totalYards', displayValue: '400' }] }, { statistics: [{ name: 'totalYards', displayValue: '350' }] }] } }), 750);

  const w = world();
  await w.call('boss', 'POST', 'playoff', { name: 'P', season: 2026 });
  const league = (await w.call('boss', 'POST', 'playoff/league123/teams', { teams: [{ name: 'A' }, { name: 'B' }] }))!.body as PlayoffLeague;
  const fetchJson = async (url: string) => (url.includes('/summary') ? { boxscore: { teams: [] } } : board);
  await syncBowls(league, fetchJson);
  assert.equal(league.settings.bowls.length, 4);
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
  // An organizer's own pick sticks.
  await w.call('boss', 'POST', 'playoff/league123/settings', { playoffTeams: [{ team: 'BUF', seed: 1, conf: 'AFC' }] });
  l = (await w.call('boss', 'GET', 'playoff/league123'))!.body as PlayoffLeague;
  assert.equal(l.settings.playoffTeams.length, 1);
  const m2 = (await w.call('pat', 'GET', 'playoff/league123/mock'))!.body as { source: string };
  assert.equal(m2.source, 'league');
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
