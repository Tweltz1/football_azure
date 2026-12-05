#!/usr/bin/env node
// Writes the Playoff League player list: every active QB/RB/WR/TE/K on an NFL team plus all 32 defenses,
// so late-season starters and backups are draftable. Ranks follow the main player pool, then Sleeper's search rank.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.join('supabase', 'functions', '_shared', 'playoffPlayers.ts');
const POOL = path.join('supabase', 'functions', '_shared', 'playerData.ts');
const NFL = new Set(['ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE', 'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV', 'MIA', 'MIN', 'NE', 'NO', 'NYG', 'NYJ', 'PHI', 'PIT', 'SEA', 'SF', 'TB', 'TEN', 'WAS']);
const ALIAS = { JAC: 'JAX', WSH: 'WAS', LA: 'LAR' };
const team = (t) => ALIAS[t] ?? t;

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
  if (pos !== 'DST' && (p.active === false || p.status !== 'Active')) continue;
  const id = `sleeper-${p.player_id}`;
  const name = pos === 'DST' ? `${[p.first_name, p.last_name].filter(Boolean).join(' ') || t} DST` : (p.full_name || `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim());
  if (!name) continue;
  const search = Number(p.search_rank) > 0 ? Number(p.search_rank) : 99999;
  const row = { id, name, position: pos, team: t, sort: poolRank.get(id) ?? 1000 + search, injury: p.injury_status || '' };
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
rows.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
rows.forEach((r, i) => { r.rank = i + 1; });
if (rows.length < 500 || rows.filter((r) => r.position === 'DST').length < 32) {
  console.error(`Only ${rows.length} players; not writing.`); process.exit(1);
}
const line = (r) => `  { id: ${JSON.stringify(r.id)}, rank: ${r.rank}, name: ${JSON.stringify(r.name)}, team: "${r.team}", position: "${r.position}"${r.injury ? `, injury: ${JSON.stringify(r.injury)}` : ''}${r.injuryInfo ? `, injuryInfo: ${JSON.stringify(r.injuryInfo)}` : ''} },`;
await writeFile(OUT, `// <auto-generated by scripts/update-playoff-players.mjs>
// Source: Sleeper player list. Generated ${new Date().toISOString()}.

import type { Player } from './models.ts';

export interface InjuryInfo { body?: string; since?: string; practice?: string; note?: string; more?: string; date?: string; returnDate?: string; link?: string }
export interface PlayoffPlayer { id: string; rank: number; name: string; team: string; position: string; injury?: string; injuryInfo?: InjuryInfo }

const rows: PlayoffPlayer[] = [
${rows.map(line).join('\n')}
];

/** Every draftable player for the Playoff League, best first. */
export const getPlayoffPlayers = (): (Player & { injury?: string; injuryInfo?: InjuryInfo })[] =>
  rows.map((r) => ({ ...r, bye: 0, isDrafted: false, price: 0 }));
`, 'utf8');
console.log(`Playoff player list: ${rows.length} players.`);
