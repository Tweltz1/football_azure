// Pulls Sleeper's 2025 stats (postseason weeks 1-4, regular weeks 1-18) the same way the app does, played rows only.
import { writeFileSync, mkdirSync } from 'node:fs';
const POS = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].map((p) => `position[]=${p}`).join('&');
mkdirSync('scoring-data', { recursive: true });
const get = async (url) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(url); if (r.ok) return r.json(); } catch {} await new Promise((r) => setTimeout(r, 2000)); } throw new Error(url); };
for (const [type, weeks] of [['post', [1, 2, 3, 4]], ['regular', Array.from({ length: 18 }, (_, i) => i + 1)]]) {
  for (const w of weeks) {
    const rows = await get(`https://api.sleeper.com/stats/nfl/2025/${w}?season_type=${type}&${POS}`);
    const keep = rows.filter((r) => r.stats && (r.stats.gp > 0 || Object.keys(r.stats).some((k) => k.startsWith('pts_'))))
      .map((r) => ({ id: r.player_id, pos: r.player?.position, name: `${r.player?.first_name ?? ''} ${r.player?.last_name ?? ''}`.trim(), team: r.team, stats: r.stats }));
    writeFileSync(`scoring-data/${type}-${w}.json`, JSON.stringify(keep));
    console.log(type, w, rows.length, 'rows,', keep.length, 'played');
  }
}
// Sleeper's own scoring settings for each preset come from a public league of that format; record the stat keys seen.
