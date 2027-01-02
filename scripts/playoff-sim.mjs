// Plays whole made-up playoff leagues (Fantasy Playoff Showdown) through the real server code, with no network and no
// database: join, bowl order, a messy snake draft, then the NFL playoffs to the Super Bowl. Every step is compared
// with the script's own book-keeping. Nothing here touches real leagues.
//   node scripts/playoff-sim.mjs [leagues=120] [first seed=1]
// SIM_STATS=<folder with s1..s4.json from api.sleeper.app/v1/stats/nfl/post/2025/N> uses real stat lines.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fork } from 'node:child_process';
import os from 'node:os';
import { playoffRoute, playoffTick, ROUNDS } from '../supabase/functions/_shared/playoff.ts';
import { getPlayoffPlayers } from '../supabase/functions/_shared/playoffPlayers.ts';

const clone = (v) => JSON.parse(JSON.stringify(v));
const POOL = getPlayoffPlayers();
const AFC = ['BAL', 'BUF', 'CIN', 'CLE', 'DEN', 'HOU', 'IND', 'JAX', 'KC', 'LAC', 'LV', 'MIA', 'NE', 'NYJ', 'PIT', 'TEN'];
const NFC = ['ARI', 'ATL', 'CAR', 'CHI', 'DAL', 'DET', 'GB', 'LAR', 'MIN', 'NO', 'NYG', 'PHI', 'SEA', 'SF', 'TB', 'WAS'];
const ESPN_NAME = { WAS: 'WSH' };
const posOf = (p) => (p === 'DST' ? 'DEF' : p);
const r2 = (n) => Math.round(n * 100) / 100;

// The app's own bracket rules, lifted out of the page component.
const src = fs.readFileSync(new URL('../frontend/src/components/PlayoffBracket.js', import.meta.url), 'utf8');
const grab = (name) => { const at = src.indexOf(`export function ${name}(`); return src.slice(at + 7, src.indexOf('\n}\n', at) + 2); };
const { playConference, favorite } = new Function(`${grab('playConference')}\n${grab('favorite')}\nreturn { playConference, favorite };`)();

const LINES = { QB: [], RB: [], WR: [], TE: [], K: [], DEF: [] };
if (process.env.SIM_STATS) {
  for (const w of [1, 2, 3, 4]) {
    for (const [id, s] of Object.entries(JSON.parse(fs.readFileSync(`${process.env.SIM_STATS}/s${w}.json`, 'utf8')))) {
      if (!s.gp || s.pts_std == null) continue;
      const pos = /^[A-Z]{2,3}$/.test(id) ? 'DEF' : s.fga || s.xpa ? 'K' : s.pass_att > 5 ? 'QB' : s.bonus_rec_te ? 'TE' : s.bonus_rec_rb || s.rush_att > 4 ? 'RB' : s.bonus_rec_wr ? 'WR' : null;
      if (pos) LINES[pos].push(s);
    }
  }
}

function rngOf(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export async function simLeague(seed, season) {
  const rnd = rngOf(seed);
  const int = (n) => Math.floor(rnd() * n);
  const pick = (a) => a[int(a.length)];
  const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = int(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const problems = [];
  const fail = (what, more = '') => { if (problems.length < 25) problems.push(`${what}${more ? `: ${more}` : ''}`); };
  const count = {};
  const did = (k) => { count[k] = (count[k] ?? 0) + 1; };

  // ---- a tiny server
  let clock = Date.UTC(season + 1, 0, 8, 18);
  let row = null; const saved = [];
  let dbFail = 0; let netFail = 0;
  const store = {
    async get(id) { return row && row.league.id === id ? { league: clone(row.league), version: row.version } : null; },
    async put(league, version, members) {
      if (dbFail && rnd() < dbFail) return false;
      if (version == null) { row = { league: clone(league), version: 1, members }; return true; }
      if (row.version !== version) return false;
      saved.push({ id: saved.length + 1, savedAt: new Date(clock).toISOString(), league: row.league });
      row = { league: clone(league), version: version + 1, members };
      return true;
    },
    async listFor() { return [clone(row.league)]; },
    async listActive() { return [{ league: clone(row.league), version: row.version }]; },
    async findByCode(c) { return row.league.joinCode === c ? { league: clone(row.league), version: row.version } : null; },
    async remove() { row = null; },
    async backups(id, n) { return saved.slice(-n).reverse().map(clone); },
  };
  const notes = [];
  let race = null;
  const boards = { 1: [], 2: [], 3: [], 5: [] };
  const stats = { 1: {}, 2: {}, 3: {}, 4: {} };
  const fetchJson = async (url) => {
    if (netFail && rnd() < netFail) throw new Error('offline');
    let m = /stats\/nfl\/\d+\/(\d)\?season_type=post/.exec(url);
    if (m) return Object.entries(stats[m[1]]).map(([id, s]) => ({ player_id: id.replace('sleeper-', ''), stats: s }));
    m = /football\/nfl\/scoreboard\?seasontype=3&week=(\d)/.exec(url);
    if (m) return { events: clone(boards[m[1]]) };
    throw new Error('not here');
  };
  const deps = { store, players: () => POOL, newShortId: () => `sim-${seed}-league`, nflRace: async () => race, demoLeagueId: 'nodemo', notify: async (ids, n) => { notes.push({ ids, ...n }); return ids.length; } };
  const ctxFor = (user) => ({ userId: user, displayName: user && `Person ${user}`, now: () => new Date(clock), playerPool: () => POOL, fetchJson, log: { info() {}, warn() {}, error() {} } });
  const call = async (user, method, path, body) => {
    const res = await playoffRoute(ctxFor(user), deps, method, ['playoff', ...path.split('/').filter(Boolean)], body);
    if (res.status >= 500) fail('server error', `${path} ${res.status}`);
    return res;
  };
  const good = async (user, method, path, body) => { const r = await call(user, method, path, body); if (r.status !== 200) fail(`${path.replace(/^sim-[^/]+/, '')} refused`, `${r.status} ${r.body}`); return r.body; };
  const tick = () => playoffTick({ now: () => new Date(clock), fetchJson }, deps);

  // ---- set up
  const teamCount = pick([2, 4, 6, 8, 8, 10, 10, 10, 12, 12, 12, 12, 14, 14, 15, 15, 16, 18, 20, 24, 30, 40]);
  const slots = pick([null, null, null, null, ['QB', 'QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'FLX', 'K', 'DEF'], ['QB', 'RB', 'WR', 'TE', 'FLX'], ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'TE', 'FLX', 'FLX', 'K', 'DEF'], ['FLX', 'FLX', 'FLX', 'FLX', 'FLX', 'FLX']]);
  const scoring = pick(['std', 'half', 'half', 'ppr']);
  const custom = rnd() < 0.35 ? { pass_td: 6, bonus_rec_te: 0.5, rush_td_40p: 2, def_4_and_stop: 1, fum_lost: -3 } : {};
  const pickSeconds = pick([0, 30, 60, 90, 90, 7200]);
  const field = { AFC: shuffle(AFC).slice(0, 7), NFC: shuffle(NFC).slice(0, 7) };
  const seeds = ['AFC', 'NFC'].flatMap((conf) => field[conf].map((team, i) => ({ team, seed: i + 1, conf })));
  const fieldSet = new Set(seeds.map((s) => s.team));
  const boss = 'boss';
  const lg = await good(boss, 'POST', '', { name: `Sim ${seed}`, season });
  const id = lg.id;
  const bossPlays = rnd() < 0.8;
  const joiners = shuffle(Array.from({ length: teamCount }, (_, i) => i));
  const placeholders = Math.min(teamCount - 1, rnd() < 0.5 ? int(4) : 0);
  for (const i of joiners.slice(placeholders)) await good(bossPlays && i === 0 ? boss : `u${i}`, 'POST', `${id}/join`, { name: `Team ${i}` });
  if (placeholders) {
    const body = (await good(boss, 'GET', id)).teams.map((t) => ({ id: t.id, name: t.name }));
    const L = await good(boss, 'POST', `${id}/teams`, { teams: [...body, ...joiners.slice(0, placeholders).map((i) => ({ name: `Team ${i}` }))] });
    if (rnd() < 0.6) {
      const t = L.teams.find((x) => !x.ownerId);
      const inv = (await good(boss, 'POST', `${id}/invite`, { teamId: t.id })).teams.find((x) => x.id === t.id).invite;
      await good('guestA', 'POST', `${id}/join`, { invite: inv });
      if ((await call('guestB', 'POST', `${id}/join`, { invite: inv })).status === 200) fail('a used invite link worked twice');
      did('invite');
    }
  }
  await good(boss, 'POST', `${id}/settings`, { scoring, scoringCustom: custom, pickSeconds, ...(slots ? { slots } : {}), ...(rnd() < 0.3 ? { roundSeconds: [120, null, 45] } : {}) });
  const raceTeams = () => [...AFC, ...NFC].map((team) => { const s = seeds.find((x) => x.team === team); return { team, name: team, conf: AFC.includes(team) ? 'AFC' : 'NFC', division: '', seed: s?.seed ?? 8 + int(8), wins: 9, losses: 8, ties: 0, record: '9-8', clinch: s ? 'x' : 'e', status: 'hunt', playoffPct: s ? 100 : 0, superBowlPct: s ? 15 - s.seed : 0, winSuperBowlPct: s ? 8 - s.seed : 0 }; });
  const manual = rnd() < 0.5;
  const slip = !manual && teamCount >= 6 && rnd() < 0.2; // one NFL team saved by mistake: the rest must fill in on their own
  race = { season, updatedAt: '', teams: raceTeams(), oddsFrom: 'x' };
  if (manual) await good(boss, 'POST', `${id}/settings`, { playoffTeams: seeds });
  else {
    if (slip) { await good(boss, 'POST', `${id}/settings`, { playoffTeams: [{ ...seeds[0], seed: 0 }] }); did('one NFL team saved by mistake'); }
    clock += 60_000; if (rnd() < 0.5) await tick(); else await good(boss, 'GET', id);
  }
  const have = row.league.settings.playoffTeams.map((t) => t.conf + t.seed + t.team).sort().join();
  if (have !== seeds.map((t) => t.conf + t.seed + t.team).sort().join()) fail('playoff field is wrong', have);
  // draft order
  const how = pick(['bowl', 'random', 'manual', 'join']);
  let L = (await good(boss, 'GET', id));
  let wantOrder = null;
  if (how === 'bowl') {
    const scored = L.teams.map((t) => ({ id: t.id, name: t.name, bowl: '', bowlPoints: 20 + int(60), bowlHigh: 10 + int(40) }));
    L = await good(boss, 'POST', `${id}/teams`, { teams: scored });
    const s = new Map(scored.map((t) => [t.id, t]));
    for (let i = 1; i < L.draft.order.length; i++) { const a = s.get(L.draft.order[i - 1]), b = s.get(L.draft.order[i]); if (a.bowlPoints < b.bowlPoints || (a.bowlPoints === b.bowlPoints && a.bowlHigh < b.bowlHigh)) fail('bowl order is wrong'); }
    wantOrder = L.draft.order;
  } else if (how === 'random') wantOrder = (await good(boss, 'POST', `${id}/order`, { mode: 'random' })).draft.order;
  else if (how === 'manual') { wantOrder = shuffle(L.teams.map((t) => t.id)); await good(boss, 'POST', `${id}/order`, { order: wantOrder }); }
  const ownerOf = (tid) => row.league.teams.find((t) => t.id === tid)?.ownerId;
  const queueFor = async (tid) => { const o = ownerOf(tid); if (!o) return; const ids = shuffle(POOL.filter((p) => fieldSet.has(p.team)).slice(0, 250)).slice(0, 1 + int(12)).map((p) => p.id); await good(o, 'POST', `${id}/queue`, { ids }); did('queue'); };
  for (const t of L.teams) if (rnd() < 0.3) await queueFor(t.id);

  // ---- draft
  const auto = rnd() < 0.3;
  if (auto) {
    await good(boss, 'POST', `${id}/settings`, { draftStartAt: new Date(clock + 3600_000).toISOString(), draftTz: 'America/Chicago' });
    clock += 3600_000 + 30_000; await tick(); did('started itself');
  } else await call(boss, 'POST', `${id}/start`);
  const info = { teams: teamCount, slots: (slots ?? row.league.settings.slots).length, how, manual };
  if (row.league.draft.status !== 'live') {
    info.refused = (await call(boss, 'POST', `${id}/start`)).body;
    // Only right when the rosters really can't be filled from the 14 teams.
    const sl = row.league.settings.slots; const n = (...pos) => POOL.filter((p) => fieldSet.has(p.team) && pos.includes(posOf(p.position))).length; const w = (...t) => sl.filter((x) => t.includes(x)).length * teamCount;
    if (['QB', 'RB', 'WR', 'TE'].every((p) => w(p) <= n(p)) && w('RB', 'WR', 'TE', 'FLX') <= n('RB', 'WR', 'TE')) fail('the draft would not start', info.refused);
    return { seed, info, problems, count, refused: true };
  }
  if (wantOrder && wantOrder.join() !== row.league.draft.order.join()) fail('the draft started in a different order', how);
  const order = row.league.draft.order;
  const mySlots = row.league.settings.slots;
  const total = order.length * mySlots.length;
  const byId = new Map(POOL.map((p) => [p.id, p]));
  const upAt = (n) => { const r = Math.floor(n / order.length), i = n % order.length; return order[r % 2 ? order.length - 1 - i : i]; };
  const room = (l, tid, pos) => { const left = [...mySlots]; for (const p of l.draft.picks) if (p.teamId === tid) left.splice(left.indexOf(p.slot), 1); return left.includes(pos) || (['RB', 'WR', 'TE'].includes(pos) && left.includes('FLX')); };
  const audit = () => {
    const l = row.league; const seen = new Map();
    l.draft.picks.forEach((p, n) => {
      if (p.n !== n || p.round !== Math.floor(n / order.length) + 1) fail('pick numbers are off', `${n}`);
      if (p.teamId !== upAt(n)) fail('a pick went to the wrong team', `pick ${n + 1}`);
      if (!fieldSet.has(p.player.team)) fail('player not on a playoff team', p.player.name);
      const pos = p.player.position;
      if (!(p.slot === pos || (p.slot === 'FLX' && ['RB', 'WR', 'TE'].includes(pos)))) fail('player in the wrong roster spot', `${pos} in ${p.slot}`);
      const who = seen.get(p.player.id) ?? []; 
      if (who.includes(p.teamId)) fail('one team has the same player twice', p.player.name);
      seen.set(p.player.id, [...who, p.teamId]);
    });
    for (const t of l.teams) { const left = [...mySlots]; for (const p of l.draft.picks) if (p.teamId === t.id) { const i = left.indexOf(p.slot); if (i < 0) fail('a roster spot was filled twice', p.slot); else left.splice(i, 1); } }
    // A player is shared only once everyone at his position is gone.
    for (const pos of ['QB', 'RB', 'WR', 'TE', 'K', 'DEF']) { const all = POOL.filter((p) => posOf(p.position) === pos && fieldSet.has(p.team)).length; const got = l.draft.picks.filter((p) => p.player.position === pos); const uniq = new Set(got.map((p) => p.player.id)).size; if (got.length > uniq && uniq < all && !l.draft.picks.some((p) => p.fixedFrom)) fail('shared too early', pos); }
  };
  const messy = rnd() < 0.75;
  let guard = 0; let held = false;
  while (row.league.draft.status === 'live' && guard++ < total * 6) {
    const l = row.league; const n = l.draft.picks.length; const tid = upAt(n); const owner = ownerOf(tid);
    const shown = (await good(owner ?? boss, 'GET', `${id}/players`));
    const fits = shown.filter((p) => room(l, tid, p.position) && !l.draft.picks.some((x) => x.teamId === tid && x.player.id === p.id));
    if (!fits.length) { info.stuck = { pick: n + 1, of: total, need: mySlots.filter((s) => true).join(' ') }; fail('STUCK: nobody left who fits', `${teamCount} teams, pick ${n + 1} of ${total}`); break; }
    if (shown.some((p) => l.draft.picks.some((x) => x.player.id === p.id) && POOL.some((o) => posOf(o.position) === p.position && fieldSet.has(o.team) && !l.draft.picks.some((x) => x.player.id === o.id)))) fail('a drafted player is still on the list');
    const want = rnd() < 0.8 ? fits[Math.min(fits.length - 1, int(6))] : pick(fits);
    clock += 1000 * (1 + int(20));
    const x = messy ? rnd() : 1;
    const before = n;
    if (held) { await good(boss, 'POST', `${id}/pause`, { resume: true }); held = false; }
    if (x < 0.04 && n) { const k = Math.min(n, 1 + int(3)); for (let i = 0; i < k; i++) await good(boss, 'POST', `${id}/undo`, {}); if (row.league.draft.picks.length !== before - k) fail('undo took back the wrong number'); did('undo'); }
    else if (x < 0.08 && n) {
      const p = pick(l.draft.picks); const cand = shown.find((c) => c.position === p.player.position && c.id !== p.player.id && !l.draft.picks.some((q) => q.player.id === c.id));
      if (cand) { await good(boss, 'POST', `${id}/fix`, { n: p.n, playerId: cand.id }); if (row.league.draft.picks[p.n].player.id !== cand.id) fail('fix did not stick'); did('fix'); }
    } else if (x < 0.12) {
      await good(boss, 'POST', `${id}/pause`, {}); held = true; clock += 20 * 60_000; await tick();
      if (row.league.draft.picks.length !== before) fail('the clock picked while paused');
      if (owner && owner !== boss && (await call(owner, 'POST', `${id}/pick`, { playerId: want.id, n })).status === 200) fail('a member picked while paused');
      did('pause');
    } else if (x < 0.17) {
      const two = fits.find((c) => c.id !== want.id) ?? want;
      const out = await Promise.all([call(owner ?? boss, 'POST', `${id}/pick`, { playerId: want.id, n }), call(boss, 'POST', `${id}/pick`, { playerId: two.id, n })]);
      if (out.filter((o) => o.status === 200).length !== 1 || row.league.draft.picks.length !== before + 1) fail('two taps at once', out.map((o) => o.status).join());
      did('two at once');
    } else if (x < 0.20) {
      const other = row.league.teams.find((t) => t.ownerId && t.ownerId !== owner && t.ownerId !== boss);
      if (other && (await call(other.ownerId, 'POST', `${id}/pick`, { playerId: want.id, n })).status === 200) fail('someone picked out of turn');
      if (n) { const gone = l.draft.picks.find((p) => !shown.some((x) => x.id === p.player.id)); if (gone && (await call(owner ?? boss, 'POST', `${id}/pick`, { playerId: gone.player.id, n })).status === 200) fail('a taken player was drafted again'); }
      did('bad tries');
    } else if (x < 0.22) await queueFor(tid);
    else if (x < 0.24) { await good(boss, 'POST', `${id}/pick`, { auto: true, n }); did('organizer auto-pick'); }
    else if (x < 0.245 && owner && owner !== boss && row.league.teams.filter((t) => t.ownerId).length > 2) { await good(owner, 'POST', `${id}/leave`, {}); did('left mid-draft'); }
    else if (x < 0.25 && saved.length > 3) { const b = saved.filter((s) => s.league.draft.status === 'live').at(-3); if (b) { await good(boss, 'POST', `${id}/restore`, { backupId: b.id }); if (row.league.draft.picks.length !== b.league.draft.picks.length) fail('restore came back wrong'); held = row.league.draft.hold === true; did('restore'); } }
    else if (x < 0.55 && pickSeconds && pickSeconds < 7000) {
      // Time runs out: with the page open, or with nobody watching.
      const q = (row.league.queues?.[tid] ?? []).map((i) => byId.get(i)).find((p) => p && fits.some((f) => f.id === p.id));
      clock += 130_000;
      if (rnd() < 0.5) { await tick(); did('clock, nobody watching'); } else { await good(pick(row.league.teams.filter((t) => t.ownerId)).ownerId, 'GET', id); did('clock, page open'); }
      if (row.league.draft.picks.length !== before + 1) fail('the clock did not pick');
      else { const got = row.league.draft.picks[before].player.id; if (q && got !== q.id) fail('auto-pick skipped the queue'); if (!q && got !== fits.filter((f) => true).sort((a, b) => a.rank - b.rank)[0].id) fail('auto-pick was not the best left', byId.get(got).name); }
    } else {
      await good(owner ?? boss, 'POST', `${id}/pick`, { playerId: want.id, n });
      if (row.league.draft.picks[before]?.player.id !== want.id) fail('the wrong player was saved');
      did('pick');
    }
    audit();
  }
  if (held) await good(boss, 'POST', `${id}/pause`, { resume: true });
  if (row.league.draft.status !== 'done') { if (!info.stuck) fail('the draft never finished'); return { seed, info, problems, count }; }
  if (row.league.draft.picks.length !== total) fail('wrong number of picks');
  const done = await good(boss, 'GET', id);
  if (done.grades.length !== teamCount || done.grades.some((g) => !g.line || !g.grade)) fail('draft grades missing');

  // ---- the NFL playoffs, with NFL reseeding worked out here on its own
  const elimTruth = new Set(); const truth = { AFC: {}, NFC: {} };
  const expect = {}; // player id -> round -> points
  const key = { std: 'pts_std', half: 'pts_half_ppr', ppr: 'pts_ppr' }[scoring];
  const defaults = { pass_td: 4, bonus_rec_te: 0, rush_td_40p: 0, def_4_and_stop: 0, fum_lost: -2 };
  const fakeLine = (pos) => { const rec = int(8); const std = r2(rnd() * 20 - 1); return { gp: 1, rec, pts_std: std, pts_half_ppr: std + rec / 2, pts_ppr: std + rec, pass_td: pos === 'QB' ? int(4) : 0 }; };
  const play = (team, ri) => {
    for (const p of row.league.draft.picks.filter((x) => x.player.team === team)) {
      const pid = p.player.id; const wk = ri + 1;
      if (stats[wk][pid] || rnd() < 0.07) continue; // some sit out
      const pos = p.player.position; const s = LINES[pos].length ? pick(LINES[pos]) : fakeLine(pos);
      stats[wk][pid] = s;
      let v = Number(s[key]) || 0;
      for (const [k, to] of Object.entries(custom)) if (pos === 'DEF' ? k === 'def_4_and_stop' : k !== 'def_4_and_stop') v += (Number(s[k]) || 0) * (to - defaults[k]);
      (expect[pid] ??= {})[ROUNDS[ri]] = r2(v);
    }
  };
  const same = (a, b) => Math.abs(a - b) < 0.011;
  const checkTable = (when) => {
    const l = row.league;
    const mine = l.teams.map((t) => ({ id: t.id, pts: r2(l.draft.picks.filter((p) => p.teamId === t.id).reduce((s, p) => s + ROUNDS.reduce((q, r) => q + (expect[p.player.id]?.[r] ?? 0), 0), 0)) }));
    return good(boss, 'GET', id).then((v) => {
      for (const m of mine) { const row2 = v.standings.find((r) => r.teamId === m.id); if (!same(row2.total, m.pts)) fail(`${when}: wrong points`, `${row2.total} should be ${m.pts}`); const place = 1 + mine.filter((o) => o.pts > m.pts + 0.011).length; if (Math.abs(row2.place - place) > 0 && !mine.some((o) => o !== m && same(o.pts, m.pts))) fail(`${when}: wrong place`, `${row2.place} should be ${place}`); }
      if ([...elimTruth].sort().join() !== [...v.eliminated].sort().join()) fail(`${when}: knocked-out teams are wrong`, `${v.eliminated} should be ${[...elimTruth]}`);
      // The bracket page: every game already played shows the real matchup and winner.
      for (const conf of ['AFC', 'NFC']) {
        const bySeed = (s) => seeds.find((t) => t.conf === conf && t.seed === s);
        const shown = playConference((k, a, b) => favorite(bySeed(a), bySeed(b), {}, v.eliminated).seed);
        for (const g of [...shown.wc, ...shown.div, shown.conf]) { const t = truth[conf][g.key]; if (t && (t.a !== g.a || t.b !== g.b || t.win !== g.win)) fail(`${when}: the bracket is wrong`, `${conf} ${g.key} shows ${g.a} v ${g.b} won by ${g.win}, really ${t.a} v ${t.b} won by ${t.win}`); }
      }
      return v;
    });
  };
  const guess = {};
  for (const t of row.league.teams) if (t.ownerId && rnd() < 0.8) { const a = 14 + int(28); guess[t.id] = { winner: pick(seeds).team, winnerScore: a, loserScore: int(a) }; await good(t.ownerId, 'POST', `${id}/prediction`, { teamId: t.id, ...guess[t.id] }); }
  netFail = rnd() < 0.5 ? 0.25 : 0;
  const alive = { AFC: field.AFC.map((team, i) => ({ team, seed: i + 1 })), NFC: field.NFC.map((team, i) => ({ team, seed: i + 1 })) };
  let day = Date.UTC(season + 1, 0, 16, 18); let gid = 1; let sb = null;
  for (let ri = 0; ri < 4; ri++) {
    const wk = ri === 3 ? 5 : ri + 1;
    const games = [];
    if (ri < 3) for (const conf of ['AFC', 'NFC']) {
      const s = alive[conf].sort((a, b) => a.seed - b.seed);
      const pairs = ri === 0 ? [[s[1], s[6], 'WC0'], [s[2], s[5], 'WC1'], [s[3], s[4], 'WC2']] : ri === 1 ? [[s[0], s[3], 'DIV0'], [s[1], s[2], 'DIV1']] : [[s[0], s[1], 'CONF']];
      for (const [a, b, k] of pairs) games.push({ conf, a, b, k });
    } else games.push({ conf: null, a: { team: alive.AFC[0].team }, b: { team: alive.NFC[0].team }, k: 'SB' });
    games.forEach((g, i) => { g.at = day + i * 4 * 3600_000; g.ev = { id: String(gid++), date: new Date(g.at).toISOString(), status: { type: { completed: false, state: 'pre', shortDetail: '' } }, competitions: [{ competitors: [g.a, g.b].map((t, j) => ({ homeAway: j ? 'away' : 'home', team: { abbreviation: ESPN_NAME[t.team] ?? t.team }, score: '0' })) }] }; });
    boards[wk] = games.map((g) => g.ev);
    for (const g of rnd() < 0.5 ? games : shuffle(games)) {
      clock = Math.max(clock + 60_000, g.at + 3.5 * 3600_000);
      const aWins = rnd() < 0.55; const hi = 17 + int(25), lo = int(hi);
      const [w, x] = aWins ? [g.a, g.b] : [g.b, g.a];
      play(g.a.team, ri); play(g.b.team, ri);
      g.ev.status.type = { completed: true, state: 'post', shortDetail: 'Final' };
      g.ev.competitions[0].competitors.forEach((c, j) => { const t = j ? g.b : g.a; c.winner = t === w; c.score = String(t === w ? hi : lo); });
      elimTruth.add(x.team);
      if (g.conf) { alive[g.conf] = alive[g.conf].filter((t) => t !== x); truth[g.conf][g.k] = { a: g.a.seed, b: g.b.seed, win: w.seed }; } else sb = { winner: w.team, winnerScore: hi, loserScore: lo };
      // Some leagues are watched after every game, some only now and then.
      if (rnd() < 0.5) { await tick(); clock += 11 * 60_000; await tick(); }
      if (rnd() < 0.3) { await good(boss, 'GET', id); }
      if (!netFail && rnd() < 0.3) { clock += 11 * 60_000; await checkTable(`${ROUNDS[ri]} game day`); did('table check'); }
    }
    if (rnd() < 0.5) { const was = netFail; netFail = 0; clock += 12 * 60_000; await good(boss, 'GET', id); clock += 12 * 60_000; await checkTable(`after ${ROUNDS[ri]}`); netFail = was; did('table check'); }
    day += 7 * 86_400_000;
  }
  netFail = 0; clock += 12 * 60_000; await good(boss, 'GET', id); clock += 12 * 60_000;
  const end = await checkTable('final');
  if (!end.seasonOver) fail('the season did not finish');
  const f = end.finalScore; if (!f || f.winner !== sb.winner || f.winnerScore !== sb.winnerScore || f.loserScore !== sb.loserScore) fail('Super Bowl score is wrong');
  // Super Bowl guess winner, worked out here.
  const right = Object.entries(guess).filter(([, g]) => g.winner === sb.winner).map(([t, g]) => [t, Math.abs(g.winnerScore + g.loserScore - sb.winnerScore - sb.loserScore) * 1e4 + Math.abs(g.winnerScore - sb.winnerScore) * 100 + Math.abs(g.loserScore - sb.loserScore)]).sort((a, b) => a[1] - b[1]);
  const won = end.challenges['sb-guess']?.winners ?? [];
  if (right.length ? !won.includes(right[0][0]) : won.length) fail('wrong Super Bowl guess winner');
  for (const c of end.settings.challenges) if (!end.challenges[c.key] && !['sb-guess', 'wc-def', 'wc-elim', 'div-td', 'div-yds', 'conf-pts', 'conf-low', 'sb-late'].includes(c.key)) fail('challenge has no winner', c.key);
  const defs = mySlots.includes('DEF') ? row.league.draft.picks.filter((p) => p.player.position === 'DEF' && expect[p.player.id]?.WC != null) : [];
  if (defs.length) { const top = Math.max(...defs.map((p) => expect[p.player.id].WC)); const w = [...new Set(defs.filter((p) => same(expect[p.player.id].WC, top)).map((p) => p.teamId))].sort().join(); if ([...(end.challenges['wc-def']?.winners ?? [])].sort().join() !== w) fail('wrong Wild Card defense winner'); }
  if (rnd() < 0.3) { const nx = await good(boss, 'POST', `${id}/next-season`, {}); if (nx.draft.status !== 'setup' || nx.teams.length !== teamCount || nx.trophyCount !== 1) fail('next season came up wrong'); did('next season'); }
  did('season');
  return { seed, info, problems, count, picks: total };
}

// ---- run many, a few at a time
const me = fileURLToPath(import.meta.url);
if (process.send && process.env.SIM_CHILD) {
  process.on('message', async ({ seeds }) => {
    let season = 2026;
    for (const s of seeds) { const r = await simLeague(s, season++).catch((e) => ({ seed: s, info: {}, problems: [`crashed: ${e.stack?.split('\n').slice(0, 3).join(' ')}`], count: {} })); process.send(r); }
    process.exit(0);
  });
} else if (process.argv[1] === me) {
  const many = Number(process.argv[2]) || 120; const first = Number(process.argv[3]) || 1;
  const jobs = Math.max(1, Math.min(os.cpus().length, 8, many)); const results = [];
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((ok) => {
    const c = fork(me, [], { env: { ...process.env, SIM_CHILD: '1' } });
    c.on('message', (r) => results.push(r)); c.on('exit', ok);
    c.send({ seeds: Array.from({ length: many }, (_, i) => first + i).filter((_, i) => i % jobs === j) });
  })));
  const bad = results.filter((r) => r.problems.length).sort((a, b) => a.seed - b.seed);
  const sum = {}; for (const r of results) for (const [k, v] of Object.entries(r.count)) sum[k] = (sum[k] ?? 0) + v;
  for (const r of bad) console.log(`league ${r.seed} ${JSON.stringify(r.info)}\n   ${[...new Set(r.problems)].slice(0, 6).join('\n   ')}`);
  const sizes = {}; for (const r of results) sizes[r.info.teams] = (sizes[r.info.teams] ?? 0) + 1;
  for (const r of results.filter((x) => x.refused)) console.log(`league ${r.seed} ${r.info.teams} teams would not start: ${r.info.refused}`);
  console.log(JSON.stringify({ leagues: results.length, clean: results.length - bad.length, wouldNotStart: results.filter((r) => r.refused).length, picks: results.reduce((s, r) => s + (r.picks ?? 0), 0), teamSizes: sizes, did: sum }, null, 1));
  process.exitCode = bad.length ? 1 : 0;
}
