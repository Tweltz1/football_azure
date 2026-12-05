const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36' };
const POS = ['QB','RB','WR','TE','K','DEF'].map((p) => `position[]=${p}`).join('&');
const rows = await (await fetch(`https://api.sleeper.com/stats/nfl/2025/1?season_type=post&${POS}`)).json();
const keys = new Set(); for (const r of rows) for (const k of Object.keys(r.stats || {})) keys.add(k);
console.log('KEYS', [...keys].filter((k) => /td|lng|2pt|safe|ret|pts_std|gp/.test(k)).sort().join(' '));
const show = (k) => rows.filter((r) => r.stats?.[k]).sort((a, b) => b.stats[k] - a.stats[k]).slice(0, 3).map((r) => `${r.player?.first_name} ${r.player?.last_name} ${r.player_id} ${r.stats[k]}`).join(' | ');
for (const k of ['rush_td_lng','rec_td_lng','pass_td_lng','rush_lng','rec_lng','def_td','def_st_td','st_td','pr_td','kr_td','rush_2pt','rec_2pt','fum_rec_td','int_ret_td','def_2pt','safe']) console.log(k, '=>', show(k));
const def = rows.find((r) => r.player_id === 'BUF' || r.player?.position === 'DEF'); console.log('DEF', JSON.stringify(def).slice(0, 1200));
for (const w of [1, 2, 3, 4, 5]) {
  const r = await (await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=3&week=${w}&dates=2025`, { headers: UA })).json();
  console.log('ESPN week', w, r.week?.number, (r.events || []).map((e) => `${e.shortName} ${e.status?.type?.completed} ${e.competitions?.[0]?.competitors?.map((c) => c.team.abbreviation + ':' + c.winner).join(',')}`).join(' ; '));
}
