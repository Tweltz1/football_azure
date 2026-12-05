const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36' };
const g = async (u) => { const r = await fetch(u, { headers: UA }); console.log('==', u, r.status); return r.json(); };
const s = await g('https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/CLE/schedule?season=2026');
console.log(Object.keys(s));
const ev = s.events || [];
console.log(ev.length);
for (const e of ev) { const c = e.competitions?.[0]; console.log(e.date, e.seasonType?.type ?? e.seasonType?.id, e.week?.number, c?.status?.type?.state, c?.competitors?.map((x) => `${x.homeAway}:${x.team?.abbreviation}:${x.score?.displayValue ?? x.score}:${x.winner}`).join(' ')); }
console.log(JSON.stringify(ev[ev.length - 1]).slice(0, 1500));
const sb = await g('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=14&dates=2026');
console.log((sb.events || []).length, (sb.events||[]).map(e=>e.shortName+' '+e.date).join(', '));
