const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', Accept: 'application/json' };
for (const u of ['https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2', 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard', 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week=14']) {
  const r = await fetch(u, { headers: UA }); const j = await r.json();
  console.log('SB', u, r.status, 'week', JSON.stringify(j.week), 'season', JSON.stringify(j.season), 'events', j.events?.length, j.events?.[0]?.seasonType ? JSON.stringify(j.events[0].seasonType) : 'no seasonType', JSON.stringify(j.events?.[0]?.week), j.events?.[0]?.status?.type?.state);
}
