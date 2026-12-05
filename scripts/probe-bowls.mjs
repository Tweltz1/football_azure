const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36' };
for (const q of ['seasontype=3&dates=2026&groups=80&limit=300', 'seasontype=3&dates=2026&limit=300', 'dates=20261201-20270131&groups=80&limit=300', 'seasontype=3&week=1&dates=2026&groups=80&limit=300']) {
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?${q}`, { headers: UA });
  const j = await r.json();
  const ev = j.events || [];
  console.log('==', q, r.status, ev.length);
  for (const e of ev) console.log(e.date, '|', e.competitions?.[0]?.notes?.[0]?.headline || e.name, '|', e.shortName);
}
