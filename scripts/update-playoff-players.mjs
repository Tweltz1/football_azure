#!/usr/bin/env node
// Writes the Playoff League player list: every active QB/RB/WR/TE/K on an NFL team plus all 32 defenses,
// so late-season starters and backups are draftable.
// Rank = playoff value: projected half-PPR points per game (Sleeper's weekly projections for the rest of the
// regular season, blended with this season's points per game) x the playoff games the player's team is expected
// to play (ESPN FPI odds: Wild Card unless a bye, Divisional, Conference, Super Bowl), compared with a
// replacement-level player at the same position so QBs, kickers and defenses line up with everyone else.
// Falls back to the old order (main player pool, then Sleeper's search rank) if those sources fail.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.join('supabase', 'functions', '_shared', 'playoffPlayers.ts');
const POOL = path.join('supabase', 'functions', '_shared', 'playerData.ts');
const NFL = new Set(['ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE', 'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV', 'MIA', 'MIN', 'NE', 'NO', 'NYG', 'NYJ', 'PHI', 'PIT', 'SEA', 'SF', 'TB', 'TEN', 'WAS']);
const ALIAS = { JAC: 'JAX', WSH: 'WAS', LA: 'LAR' };
const team = (t) => ALIAS[t] ?? t;
const AFC = new Set(['BAL', 'BUF', 'CIN', 'CLE', 'DEN', 'HOU', 'IND', 'JAX', 'KC', 'LAC', 'LV', 'MIA', 'NE', 'NYJ', 'PIT', 'TEN']);
/** Replacement level per position: the Nth best among the 14 likeliest playoff teams. Kickers and defenses can be
 *  shared once all are taken, so their bar is the middle of the pack (they drop behind skill players). */
const REPLACEMENT = { QB: 12, RB: 24, WR: 36, TE: 12, K: 7, DST: 7 };

const poolText = await readFile(POOL, 'utf8');
const poolRank = new Map();
for (const m of poolText.matchAll(/id: "([^"]+)", rank: (\d+)/g)) poolRank.set(m[1], Number(m[2]));

const res = await fetch('https://api.sleeper.app/v1/players/nfl');
if (!res.ok) { console.error(`Sleeper ${res.status}`); process.exit(1); }
const all = Object.values(await res.json());

// ESPN's injury report (one list for the whole league): latest note, longer update, date and a news link.
const TEAM_NAMES = { 'Arizona Cardinals': 'ARI', 'Atlanta Falcons': 'ATL', 'Baltimore Ravens': 'BAL', 'Buffalo Bills': 'BUF',
  'Carolina Panthers': 'CAR', 'Chicago Bears': 'CHI', 'Cincinnati Bengals': 'CIN', 'Cleveland Browns': 'CLE', 'Dallas Cowboys': 'DAL',
  'Denver Broncos': 'DEN', 'Detroit Lions': 'DET', 'Green Bay Packers': 'GB', 'Houston Texans': 'HOU', 'Indianapolis Colts': 'IND',
  'Jacksonville Jaguars': 'JAX', 'Kansas City Chiefs': 'KC', 'Los Angeles Chargers': 'LAC', 'Los Angeles Rams': 'LAR',
  'Las Vegas Raiders': 'LV', 'Miami Dolphins': 'MIA', 'Minnesota Vikings': 'MIN', 'New England Patriots': 'NE', 'New Orleans Saints': 'NO',
  'New York Giants': 'NYG', 'New York Jets': 'NYJ', 'Philadelphia Eagles': 'PHI', 'Pittsburgh Steelers': 'PIT', 'Seattle Seahawks': 'SEA',
  'San Francisco 49ers': 'SF', 'Tampa Bay Buccaneers': 'TB', 'Tennessee Titans': 'TEN', 'Washington Commanders': 'WAS' };
const nameKey = (n) => String(n || '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, '').replace(/[^a-z]/g, '');
const espnInjury = new Map();
try {
  const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/injuries', {
    headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15' },
  });
  if (!r.ok) throw new Error(`ESPN injuries ${r.status}`);
  for (const t of (await r.json()).injuries || []) {
    const abbr = TEAM_NAMES[t.displayName];
    for (const i of t.injuries || []) {
      const a = i.athlete || {};
      const link = (a.links || []).find((l) => (l.rel || []).includes('news') && (l.rel || []).includes('desktop'))?.href;
      const d = i.details || {};
      espnInjury.set(`${abbr}|${nameKey(a.displayName)}`, {
        note: i.shortComment || '', more: i.longComment || '', date: i.date || '', link: link || '',
        returnDate: d.returnDate || '', type: [d.type, d.location, d.detail, d.side && d.side !== 'Not Specified' ? d.side : ''].filter(Boolean).join(', '),
      });
    }
  }
  console.log(`ESPN injury report: ${espnInjury.size} players.`);
} catch (e) { console.warn(`ESPN injury report skipped: ${e.message}`); }

const rows = [];
for (const p of all) {
  const pos = p.position === 'DEF' ? 'DST' : p.position;
  if (!['QB', 'RB', 'WR', 'TE', 'K', 'DST'].includes(pos)) continue;
  const t = team(p.team ?? (pos === 'DST' ? p.player_id : ''));
  if (!NFL.has(t)) continue;
  // Injured reserve: Sleeper marks them Inactive with an injury status. They can come back for the playoffs, so they
  // stay draftable, last in the list. Kickers are left out: their team's replacement takes the spot.
  const ir = p.status === 'Inactive' && !!p.injury_status && pos !== 'K';
  if (pos !== 'DST' && (p.active === false || (p.status !== 'Active' && !ir))) continue;
  const id = `sleeper-${p.player_id}`;
  const name = pos === 'DST' ? `${[p.first_name, p.last_name].filter(Boolean).join(' ') || t} DST` : (p.full_name || `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim());
  if (!name) continue;
  const search = Number(p.search_rank) > 0 ? Number(p.search_rank) : 99999;
  const row = { id, name, position: pos, team: t, sort: poolRank.get(id) ?? 1000 + search, injury: p.injury_status || '', ir };
  if (row.injury) {
    const e = espnInjury.get(`${t}|${nameKey(name)}`) || {};
    const info = {
      body: [p.injury_body_part, e.type && !String(e.type).toLowerCase().includes(String(p.injury_body_part || '').toLowerCase()) ? e.type : ''].filter(Boolean).join(' · '),
      since: p.injury_start_date || '', practice: p.practice_participation || p.practice_description || '',
      note: e.note || p.injury_notes || '', more: e.more || '', date: e.date || '', returnDate: e.returnDate || '', link: e.link || '',
    };
    const clean = Object.fromEntries(Object.entries(info).filter(([, v]) => v).map(([k, v]) => [k, String(v).slice(0, 600)]));
    if (Object.keys(clean).length) row.injuryInfo = clean;
  }
  rows.push(row);
}
await addPlayoffValue(rows);
rows.sort((a, b) => Number(a.ir) - Number(b.ir) || (b.vor ?? -1e9) - (a.vor ?? -1e9) || a.sort - b.sort || a.name.localeCompare(b.name));
rows.forEach((r, i) => { r.rank = i + 1; });
console.log('Top 40 by playoff value:');
for (const r of rows.slice(0, 40)) console.log(`${r.rank}. ${r.name} ${r.position} ${r.team}: ${(r.perGame ?? 0).toFixed(1)} pts/game x ${(r.games ?? 0).toFixed(2)} games`);
if (rows.length < 500 || rows.filter((r) => r.position === 'DST').length < 32) {
  console.error(`Only ${rows.length} players; not writing.`); process.exit(1);
}
const line = (r) => `  { id: ${JSON.stringify(r.id)}, rank: ${r.rank}, name: ${JSON.stringify(r.name)}, team: "${r.team}", position: "${r.position}"${r.injury ? `, injury: ${JSON.stringify(r.injury)}` : ''}${r.ir ? ', ir: true' : ''}${r.injuryInfo ? `, injuryInfo: ${JSON.stringify(r.injuryInfo)}` : ''} },`;
await writeFile(OUT, `// <auto-generated by scripts/update-playoff-players.mjs>
// Source: Sleeper player list. Generated ${new Date().toISOString()}.

import type { Player } from './models.ts';

export interface InjuryInfo { body?: string; since?: string; practice?: string; note?: string; more?: string; date?: string; returnDate?: string; link?: string }
export interface PlayoffPlayer { id: string; rank: number; name: string; team: string; position: string; injury?: string; ir?: boolean; injuryInfo?: InjuryInfo }

const rows: PlayoffPlayer[] = [
${rows.map(line).join('\n')}
];

/** Every draftable player for the Playoff League, best first. */
export const getPlayoffPlayers = (): (Player & { injury?: string; injuryInfo?: InjuryInfo })[] =>
  rows.map((r) => ({ ...r, bye: 0, isDrafted: false, price: 0 }));
`, 'utf8');
console.log(`Playoff player list: ${rows.length} players.`);

// ---- Playoff value ---------------------------------------------------------------------------------------
async function getJson(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15' } });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json();
}


/** Expected playoff games per team from ESPN FPI odds (percent). Exported shape: Map team -> games. */
function expectedGames(fpi) {
  const cat = (fpi.categories || []).find((c) => /projection/i.test(c.name));
  if (!cat) return new Map();
  const at = (n) => cat.names.indexOf(n);
  const iPo = at('probmakeplayoffs'), iDiv = at('probmakedivplayoffs'), iConf = at('probmakeconfchamp'), iSb = at('probmaketitlegame');
  if ([iPo, iDiv, iConf, iSb].some((i) => i < 0)) return new Map();
  const odds = [];
  for (const t of fpi.teams || []) {
    const v = (t.categories || []).find((c) => /projection/i.test(c.name))?.values || [];
    const pct = (i) => Math.min(1, Math.max(0, Number(v[i]) / 100 || 0));
    odds.push({ team: team(t.team?.abbreviation), po: pct(iPo), div: pct(iDiv), conf: pct(iConf), sb: pct(iSb) });
  }
  // Byes aren't in FPI. Reaching the Divisional round = bye, or no bye and a Wild Card win (call it a coin flip),
  // so bye ~ 2*div - playoffs, scaled so each conference hands out at most one bye.
  for (const conf of [true, false]) {
    const list = odds.filter((o) => AFC.has(o.team) === conf);
    list.forEach((o) => { o.bye = Math.min(o.po, Math.max(0, 2 * o.div - o.po)); });
    const sum = list.reduce((a, o) => a + o.bye, 0);
    if (sum > 1) list.forEach((o) => { o.bye /= sum; });
  }
  return new Map(odds.map((o) => [o.team, Math.max(0, o.po - o.bye) + o.div + o.conf + o.sb]));
}

async function addPlayoffValue(rows) {
  try {
    const state = await getJson('https://api.sleeper.app/v1/state/nfl');
    const season = Number(state.season) || new Date().getUTCFullYear();
    const games = expectedGames(await getJson(`https://site.web.api.espn.com/apis/fitt/v3/sports/football/nfl/powerindex?region=us&lang=en&season=${season}`));
    if (games.size < 30) throw new Error(`ESPN FPI odds for ${games.size} teams`);
    const pos = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].map((p) => `position%5B%5D=${p}`).join('&');
    const key = (r) => `sleeper-${r.player_id}`;
    // This season's points per game.
    const ppg = new Map();
    for (const r of await getJson(`https://api.sleeper.com/stats/nfl/${season}?season_type=regular&${pos}`)) {
      const gp = Number(r.stats?.gp) || 0, pts = Number(r.stats?.pts_half_ppr) || 0;
      if (gp >= 2) ppg.set(key(r), pts / gp);
    }
    // Sleeper's projections for each regular-season week left (weeks a player is out or on bye count as missing).
    const proj = new Map();
    const weeks = state.season_type === 'regular' ? Array.from({ length: Math.max(0, 19 - Math.max(1, Number(state.week) || 1)) }, (_, i) => Math.max(1, Number(state.week) || 1) + i) : [];
    for (const w of weeks) {
      for (const r of await getJson(`https://api.sleeper.com/projections/nfl/${season}/${w}?season_type=regular&${pos}`)) {
        const pts = Number(r.stats?.pts_half_ppr) || 0;
        if (pts <= 0) continue;
        const k = key(r), cur = proj.get(k) || { sum: 0, n: 0 };
        proj.set(k, { sum: cur.sum + pts, n: cur.n + 1 });
      }
    }
    for (const r of rows) {
      const p = proj.get(r.id), seasonPpg = ppg.get(r.id);
      const projPpg = p ? p.sum / p.n : null;
      const perGame = projPpg != null && seasonPpg != null ? 0.7 * projPpg + 0.3 * seasonPpg : projPpg ?? seasonPpg ?? 0;
      r.perGame = perGame;
      r.games = games.get(r.team) ?? 0;
      r.value = perGame * r.games;
    }
    if (process.env.PLAYOFF_RANK_DUMP) console.log(`DUMP ${JSON.stringify(rows.filter((r) => r.value > 0).map((r) => [r.name, r.position, r.team, +r.perGame.toFixed(2), +r.games.toFixed(3)]))}`);
    // Value over a replacement-level starter at the same position.
    const field = new Set([...games].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t]) => t));
    const base = {};
    for (const p of Object.keys(REPLACEMENT)) {
      const vals = rows.filter((r) => !r.ir && r.position === p && field.has(r.team)).map((r) => r.value).sort((a, b) => b - a);
      base[p] = vals[REPLACEMENT[p]] ?? 0;
    }
    for (const r of rows) r.vor = r.value > 0 ? r.value - base[r.position] : null;
    console.log(`Playoff value: ${games.size} teams' odds, ${ppg.size} season averages, projections for weeks ${weeks.join(',') || 'none'} (${proj.size} players).`);
    console.log(`Replacement level (points over the playoffs): ${Object.entries(base).map(([p, v]) => `${p} ${v.toFixed(1)}`).join(', ')}`);
  } catch (e) {
    console.warn(`Playoff value skipped, keeping the old order: ${e.message}`);
  }
}
