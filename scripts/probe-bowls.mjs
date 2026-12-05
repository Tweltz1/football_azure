const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36' };
const all = await (await fetch('https://api.sleeper.app/v1/players/nfl')).json();
const p = all['11564'];
const keep = Object.fromEntries(Object.entries(p).filter(([k]) => /injur|practice|news|espn|status|depth|yahoo|sportradar|rotowire|rotoworld/.test(k)));
console.log(JSON.stringify(keep));
const inj = Object.values(all).filter((x) => x.injury_status && x.active && ['QB','RB','WR','TE','K'].includes(x.position));
console.log('injured', inj.length, 'with notes', inj.filter((x) => x.injury_notes).length, 'with body', inj.filter((x) => x.injury_body_part).length, 'with espn', inj.filter((x) => x.espn_id).length);
for (const x of inj.slice(0, 8)) console.log(x.full_name, x.injury_status, x.injury_body_part, x.injury_notes, x.injury_start_date, x.practice_participation, x.espn_id);
const id = p.espn_id;
for (const u of [`https://site.api.espn.com/apis/site/v2/sports/football/nfl/news?athletes=${id}&limit=5`,
  `https://site.web.api.espn.com/apis/common/v3/sports/football/nfl/athletes/${id}/overview`,
  `https://sports.core.api.espn.com/v2/sports/football/leagues/nfl/athletes/${id}/injuries`]) {
  const r = await fetch(u, { headers: UA });
  const t = await r.text();
  console.log('==', u, r.status, t.length);
  try { const j = JSON.parse(t); console.log(Object.keys(j)); console.log(JSON.stringify(j.articles?.slice(0,2) ?? j.news ?? j.rotowire ?? j.items ?? j).slice(0, 2500)); } catch { console.log(t.slice(0, 300)); }
}
