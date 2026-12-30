// What the season recap video says, scene by scene. Pure, so it can be tested without a canvas.
const best = (list, score) => list.reduce((top, x) => (top == null || score(x) > score(top) ? x : top), null);
const pts = (n) => `${Math.round(n * 10) / 10}`;

/** Scenes for a league whose draft is done: [{ kind, title, ... }]. Scenes with nothing to say are left out. */
export function recapScenes(league) {
  const picks = league.draft.picks || [];
  const name = (id) => league.teams.find((t) => t.id === id)?.name || '';
  const over = !!league.seasonOver;
  const table = league.standings || [];
  const scored = table.some((r) => r.total > 0);
  const scenes = [{ kind: 'title', title: league.name, sub: `${league.season}-${String(league.season + 1).slice(2)} ${over ? 'season recap' : scored ? 'season so far' : 'draft recap'}`, teams: league.teams.map((t) => t.id) }];
  if (picks[0]) scenes.push({ kind: 'pick', kicker: 'First off the board', title: picks[0].player.name, pos: picks[0].player.position, teamId: picks[0].teamId, sub: `to ${name(picks[0].teamId)}` });
  const grades = league.grades || [];
  if (grades.length > 1) scenes.push({ kind: 'grades', kicker: 'Draft grades', top: { teamId: grades[0].teamId, name: name(grades[0].teamId), grade: grades[0].grade }, low: { teamId: grades[grades.length - 1].teamId, name: name(grades[grades.length - 1].teamId), grade: grades[grades.length - 1].grade } });
  const trash = league.awards?.trash;
  const trashed = trash && picks.find((p) => p.n === trash.n);
  if (trashed) scenes.push({ kind: 'pick', kicker: 'Most trashed pick', title: trashed.player.name, pos: trashed.player.position, teamId: trashed.teamId, sub: `${trash.count} ${trash.count === 1 ? 'vote' : 'votes'} against ${name(trashed.teamId)}` });
  if (scored) {
    const totals = picks.map((p) => ({ p, total: playerTotal(league, p) })).filter((x) => x.total > 0);
    const star = best(totals, (x) => x.total);
    if (star) scenes.push({ kind: 'pick', kicker: over ? 'Player of the playoffs' : 'Top scorer so far', title: star.p.player.name, pos: star.p.player.position, teamId: star.p.teamId, sub: `${pts(star.total)} points for ${name(star.p.teamId)}` });
    // The steal: the most points from the second half of the draft, when that isn't the top scorer again.
    const steal = best(totals.filter((x) => x.p.n >= picks.length / 2 && x !== star), (x) => x.total);
    if (steal) scenes.push({ kind: 'pick', kicker: 'Steal of the draft', title: steal.p.player.name, pos: steal.p.player.position, teamId: steal.p.teamId, sub: `Pick ${steal.p.n + 1}, ${pts(steal.total)} points for ${name(steal.p.teamId)}` });
    scenes.push({ kind: 'table', kicker: over ? 'Final standings' : 'Standings', rows: table.slice(0, 6).map((r) => ({ teamId: r.teamId, name: r.name, place: r.place, total: r.total })), max: Math.max(...table.map((r) => r.total), 1) });
    const last = table[table.length - 1];
    if (over && last.place > 1) scenes.push({ kind: 'last', kicker: 'Last place', title: last.name, teamId: last.teamId, sub: `${pts(last.total)} points. Better luck next year` });
    const top = table.filter((r) => r.place === 1);
    scenes.push({ kind: 'champ', kicker: over ? 'Your champion' : 'In the lead', title: top.map((r) => r.name).join(' and '), teamId: top[0].teamId, sub: `${pts(top[0].total)} points`, over });
  }
  return scenes;
}

/** A drafted player's points across every round (a number typed in by the organizer beats the automatic one). */
export function playerTotal(league, pick) {
  const auto = league.points?.[pick.player.id] || {};
  const typed = league.manualPoints?.[pick.player.id] || {};
  return ['WC', 'DIV', 'CONF', 'SB'].reduce((sum, r) => sum + (Number(typed[r] ?? auto[r]) || 0), 0);
}

export const sceneSeconds = (s) => ({ title: 2.6, grades: 3.4, table: 4.4, champ: 4 })[s.kind] || 2.8;
