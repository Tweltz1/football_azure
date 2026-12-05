// Builds a finished 15-team Playoff League demo by replaying a real NFL postseason through the real API code
// (bowl draw, draft order, snake draft, chat, Super Bowl guesses, then points + challenges from Sleeper/ESPN).
// Writes the league JSON to OUT (default playoff-demo.json). Run: node --experimental-strip-types scripts/playoff-demo.mjs
// Env: SEASON (default 2025), OWNER_ID (organizer's user id), OWNER_NAME, OFFLINE=1 to skip the network.
import fs from 'node:fs';
import { playoffRoute, projectedField, bestAvailable, openSlotFor, teamOnClock } from '../supabase/functions/_shared/playoff.ts';
import { getPlayoffPlayers } from '../supabase/functions/_shared/playoffPlayers.ts';
import { getInitialPlayerPool } from '../supabase/functions/_shared/playerData.ts';
import { makeNflRace } from '../supabase/functions/_shared/nflRace.ts';

const SEASON = Number(process.env.SEASON || 2025);
const OWNER = process.env.OWNER_ID || 'tyler';
const OWNER_NAME = process.env.OWNER_NAME || 'Tyler';
const OFFLINE = process.env.OFFLINE === '1';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const calls = [];
async function fetchJson(url) {
  if (OFFLINE) throw new Error('offline');
  calls.push(url);
  const r = await fetch(url, { headers: { Accept: 'application/json', ...(url.includes('espn.com') ? { 'User-Agent': UA } : {}) }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`GET ${url} ${r.status}`);
  return r.json();
}

const rows = new Map();
const clone = (v) => JSON.parse(JSON.stringify(v));
const store = {
  async get(id) { const r = rows.get(id); return r ? { league: clone(r.league), version: r.version } : null; },
  async put(league, version, members) { const r = rows.get(league.id); if (version != null && (!r || r.version !== version)) return false; rows.set(league.id, { league: clone(league), version: (version ?? 0) + 1, members }); return true; },
  async listFor(u) { return [...rows.values()].filter((r) => r.members.includes(u)).map((r) => clone(r.league)); },
  async remove(id) { rows.delete(id); },
  async backups() { return []; },
  async findByCode(c) { const r = [...rows.values()].find((x) => x.league.joinCode === c); return r ? { league: clone(r.league), version: r.version } : null; },
};
const nflRace = makeNflRace(fetchJson);
const deps = { store, nflRace, players: getPlayoffPlayers };
let clock = Date.now() - 3 * 3600 * 1000; // the draft "happened" over the last few hours
const call = async (user, name, method, path, body) => {
  clock += 20_000 + Math.floor(Math.random() * 40_000);
  const ctx = { userId: user, displayName: name, now: () => new Date(clock), playerPool: getInitialPlayerPool, fetchJson, log: console };
  const out = await playoffRoute(ctx, deps, method, ['playoff', ...path.split('/').filter(Boolean)], body ?? {});
  if (out.status >= 400) throw new Error(`${method} ${path}: ${out.status} ${typeof out.body === 'string' ? out.body : JSON.stringify(out.body)}`);
  return out.body;
};

const FRIENDS = [
  ['Mike', 'Mahomes Alone'], ['Connor', 'Connor Corner'], ['Pat', 'Pat Pending'], ['Dan', 'Dan the Man'],
  ['Jake', 'Bushwood Ballers'], ['Nick', 'Chrome Domes'], ['Sam', 'Sam I Am'], ['Ben', 'Big Ben Energy'],
  ['Alex', 'Hail Mary Club'], ['Chris', 'Fourth and Wrong'], ['Josh', 'Josh Allen Fan Club'], ['Kyle', 'Kyle Shanahanigans'],
  ['Matt', 'Sack Lunch'], ['Ryan', 'Red Zone Rejects'],
];
const say = [
  ['Mike', "Let's goooo, playoff szn"], ['Pat', 'Who took my guy?? 😤'], ['Dan', 'That pick is a reach'],
  [OWNER_NAME, 'Clock is running, pick fast'], ['Connor', 'Defense wins championships'], ['Jake', 'Bold strategy'],
  ['Sam', 'Kicker in round 5 is crazy'], ['Alex', 'Already planning my trophy speech'], ['Kyle', 'gg everyone'],
];

(async () => {
  const L = await call(OWNER, OWNER_NAME, 'POST', '', { name: `DEMO: ${SEASON}-${String(SEASON + 1).slice(2)} playoffs replay (15 teams)`, season: SEASON });
  const id = L.id;
  await call(OWNER, OWNER_NAME, 'POST', `${id}/join`, { name: 'Weltzin Warriors' });
  const ids = FRIENDS.map((_, i) => `demo-${id}-${i + 1}`);
  for (const [i, [name, team]] of FRIENDS.entries()) await call(ids[i], name, 'POST', `${id}/join`, { name: team });

  // NFL playoff field from the final standings that season.
  const race = OFFLINE ? JSON.parse(fs.readFileSync(process.env.RACE || '/tmp/pw/race.json', 'utf8')) : await nflRace(SEASON);
  if (!race) throw new Error(`No NFL standings for ${SEASON}: ${nflRace.lastError || ''}`);
  const field = projectedField(race);
  console.log('field', field.map((t) => `${t.conf}${t.seed} ${t.team}`).join(', '));
  await call(OWNER, OWNER_NAME, 'POST', `${id}/settings`, { playoffTeams: field, pickSeconds: 90, buyIn: 20, venmo: 'Tyler-Weltzin' });

  // Bowl games: ESPN's list, random draw, then draft order by bowl scores.
  let order = 'random';
  try {
    await call(OWNER, OWNER_NAME, 'POST', `${id}/bowls/refresh`);
    await call(OWNER, OWNER_NAME, 'POST', `${id}/bowls/random`);
    await call(OWNER, OWNER_NAME, 'POST', `${id}/bowls/refresh`); // fills scores for the drawn games
    const l = (await store.get(id)).league;
    if (l.teams.every((t) => t.bowlPoints != null)) order = 'bowl';
    console.log('bowls', l.teams.map((t) => `${t.name}: ${t.bowl} ${t.bowlPoints ?? '?'}`).join(' | '));
  } catch (e) { console.log('bowls skipped:', e.message); }
  await call(OWNER, OWNER_NAME, 'POST', `${id}/order`, { mode: order });
  await call(OWNER, OWNER_NAME, 'POST', `${id}/start`);

  // Snake draft: each team takes one of the best three players that fit, with chat along the way.
  const pool = getPlayoffPlayers();
  const who = (l, teamId) => { const t = l.teams.find((x) => x.id === teamId); return t.ownerId === OWNER ? [OWNER, OWNER_NAME] : [t.ownerId, FRIENDS[ids.indexOf(t.ownerId)][0]]; };
  for (let k = 0; ; k++) {
    const l = (await store.get(id)).league;
    if (l.draft.status !== 'live') break;
    const teamId = teamOnClock(l);
    const options = [];
    let copy = clone(l);
    for (let j = 0; j < 3; j++) { const p = bestAvailable(copy, teamId, pool); if (!p) break; options.push(p); copy.draft.picks.push({ n: -1, teamId, player: { id: p.id }, slot: openSlotFor(copy, teamId, p.position) }); }
    const p = options[Math.floor(Math.random() * options.length)];
    const [u, n] = who(l, teamId);
    await call(u, n, 'POST', `${id}/pick`, { playerId: p.id });
    if (k % 12 === 5 && say.length) { const [nm, text] = say.shift(); const uid = nm === OWNER_NAME ? OWNER : ids[FRIENDS.findIndex((f) => f[0] === nm)]; await call(uid, nm, 'POST', `${id}/chat`, { text }); }
  }

  // Super Bowl guesses + some paid buy-ins (web only).
  const l = (await store.get(id)).league;
  const teamsIn = field.map((t) => t.team);
  for (const t of l.teams) {
    const [u, n] = who(l, t.id);
    const w = teamsIn[Math.floor(Math.random() * teamsIn.length)];
    const ws = 20 + Math.floor(Math.random() * 18);
    await call(u, n, 'POST', `${id}/prediction`, { teamId: t.id, winner: w, winnerScore: ws, loserScore: ws - 3 - Math.floor(Math.random() * 10) });
  }
  for (const t of l.teams.slice(0, 11)) await call(OWNER, OWNER_NAME, 'POST', `${id}/paid`, { teamId: t.id, status: 'yes' });

  // Season: points for every round, results, eliminated teams, Super Bowl score, challenges.
  try { await call(OWNER, OWNER_NAME, 'POST', `${id}/refresh`); } catch (e) { console.log('refresh:', e.message); }
  const final = await store.get(id);
  const f = final.league;
  console.log('rounds final', JSON.stringify(f.roundsFinal), 'eliminated', (f.eliminated || []).join(' '), 'SB', JSON.stringify(f.finalScore));
  console.log('challenges', JSON.stringify(f.challenges));
  const view = await call(OWNER, OWNER_NAME, 'GET', `${id}`);
  console.log('standings', view.standings.map((s) => `${s.place}. ${s.name} ${s.total}`).join(' | '));
  console.log('fetches', calls.length);
  const members = rows.get(id).members;
  fs.writeFileSync(process.env.OUT || 'playoff-demo.json', JSON.stringify({ league: f, members, version: final.version }));
  console.log('wrote league', id);
})().catch((e) => { console.error(e); process.exit(1); });
