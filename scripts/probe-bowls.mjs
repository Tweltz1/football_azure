const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36' };
for (const u of ['https://site.api.espn.com/apis/site/v2/sports/football/nfl/injuries', 'https://site.web.api.espn.com/apis/site/v2/sports/football/nfl/injuries']) {
  const r = await fetch(u, { headers: UA }); const t = await r.text(); console.log('==', u, r.status, t.length);
  try { const j = JSON.parse(t); console.log(Object.keys(j)); const teams = j.injuries || []; console.log('teams', teams.length, 'total', teams.reduce((s, x) => s + (x.injuries || []).length, 0)); console.log(JSON.stringify(teams[0]).slice(0, 3000)); } catch { console.log(t.slice(0, 200)); }
}
