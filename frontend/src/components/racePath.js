// "What needs to happen" for one team in the NFL playoff race: games back, who it has to pass, its games left,
// who to root against, and roughly how many wins it takes. Plain math on the standings; tiebreakers aren't modeled.

const played = (t) => t.wins + t.losses + t.ties;
const winPct = (t) => (played(t) ? (t.wins + t.ties / 2) / played(t) : 0.5);
/** Games team a is ahead of team b (negative = behind). */
export const gamesAhead = (a, b) => ((a.wins - b.wins) + (b.losses - a.losses)) / 2;
const gbText = (n) => {
  const a = Math.abs(n);
  const s = Number.isInteger(a) ? String(a) : `${Math.floor(a) || ''}½`;
  return `${s} game${a === 1 ? '' : 's'}`;
};

export function gamesLeftFor(team, race) {
  const t = race.teams.find((x) => x.team === team);
  if (race.games?.length) return race.games.filter((g) => g.home === team || g.away === team);
  return Array.from({ length: Math.max(0, 17 - (t ? played(t) : 17)) }, () => null);
}

/** Wins a team is on pace for at season's end (its win rate so far over its games left). */
const pace = (t, left) => t.wins + left * winPct(t);

/**
 * { title, lines: [string], games: [{ opp, home, week, date, rival, division }], rootAgainst: [{ team, opps }] }
 */
export function racePath(team, race) {
  const t = race.teams.find((x) => x.team === team);
  if (!t) return null;
  const conf = race.teams.filter((x) => x.conf === t.conf);
  const left = (x) => gamesLeftFor(x.team, race).length;
  const myLeft = left(t);
  const best = `${t.wins + myLeft}-${t.losses}${t.ties ? `-${t.ties}` : ''}`;
  const field = conf.filter((x) => x.seed && x.seed <= 7).sort((a, b) => a.seed - b.seed);
  const outside = conf.filter((x) => !(x.seed && x.seed <= 7)).sort((a, b) => winPct(b) - winPct(a) || b.wins - a.wins);
  const divTeams = conf.filter((x) => x.division && x.division === t.division && x !== t);
  const divLeader = conf.filter((x) => x.division === t.division).sort((a, b) => (a.seed ?? 99) - (b.seed ?? 99))[0];
  const seven = field.find((x) => x.seed === 7);
  const firstOut = outside[0];
  const lines = [];
  let title;
  const rivals = new Set();

  if (t.clinch === 'e' || t.status === 'out') {
    title = `${t.team} is out`;
    lines.push("They can't make the playoffs anymore, even by winning out.");
  } else if (t.clinch === '*') {
    title = `${t.team} clinched the top seed`;
    lines.push('They have the only bye and home field all the way through the AFC/NFC playoffs.'.replace('AFC/NFC', t.conf));
  } else if (t.clinch && t.clinch !== 'e') {
    title = `${t.team} is in`;
    lines.push(t.clinch === 'z' ? `They clinched the ${t.division}.` : 'They clinched a playoff spot.');
    const top = field[0];
    if (top && top !== t && top.clinch !== '*') {
      lines.push(`Still playing for seeding: ${gbText(gamesAhead(top, t))} behind ${top.team} for the 1 seed and the only bye.`);
      rivals.add(top.team);
    }
  } else if (t.seed && t.seed <= 4) {
    title = `${t.team} leads the ${t.division || 'division'}`;
    const chaser = divTeams.sort((a, b) => winPct(b) - winPct(a))[0];
    if (chaser) {
      const lead = gamesAhead(t, chaser);
      lines.push(`They lead ${chaser.team} by ${gbText(lead)} with ${myLeft} to play.`);
      const magic = Math.max(0, chaser.wins + left(chaser) - t.wins + 1);
      if (magic > 0) lines.push(`Magic number ${magic}: any mix of ${t.team} wins and ${chaser.team} losses adding up to ${magic} wins the division outright.`);
      rivals.add(chaser.team);
    }
    if (firstOut) lines.push(`Even without the division, they're ${gbText(gamesAhead(t, firstOut))} ahead of ${firstOut.team}, the first team out of the wild cards.`);
  } else if (t.seed && t.seed <= 7) {
    title = `${t.team} holds the ${t.seed} seed`;
    if (firstOut) {
      lines.push(`They're ${gbText(gamesAhead(t, firstOut))} ahead of ${firstOut.team}, the first team out, with ${myLeft} to play.`);
      const magic = Math.max(0, firstOut.wins + left(firstOut) - t.wins + 1);
      if (magic > 0) lines.push(`Magic number vs ${firstOut.team}: ${magic} (${t.team} wins plus ${firstOut.team} losses).`);
      outside.slice(0, 3).forEach((x) => rivals.add(x.team));
    }
    if (divLeader && divLeader !== t) lines.push(`They could still win the ${t.division}: ${gbText(gamesAhead(divLeader, t))} behind ${divLeader.team}.`);
  } else {
    title = `What ${t.team} needs`;
    if (seven) {
      const back = gamesAhead(seven, t);
      lines.push(back > 0 ? `${gbText(back)} behind ${seven.team} (the 7 seed) for the last wild card, with ${myLeft} to play.`
        : `Tied with ${seven.team} for the last wild card on record, but behind on tiebreakers.`);
      const ahead = outside.filter((x) => x !== t && winPct(x) >= winPct(t));
      const pass = [...ahead, seven];
      if (ahead.length) lines.push(`They also have to pass ${ahead.map((x) => x.team).join(', ')}, who are ahead of them outside the top 7.`);
      pass.forEach((x) => rivals.add(x.team));
      const sevenPace = pace(seven, left(seven));
      const need = Math.max(0, Math.floor(sevenPace) + 1 - t.wins);
      if (need <= myLeft) {
        lines.push(`${seven.team} is on pace for about ${Math.round(sevenPace)} wins, so ${t.team} likely needs ${need} of its last ${myLeft} (${t.wins + need}-${t.losses + myLeft - need}${t.ties ? `-${t.ties}` : ''}) to pass them.`);
      } else {
        const collapse = Math.max(1, seven.wins + left(seven) - (t.wins + myLeft) + 1);
        lines.push(`Winning out gets them to ${best}. ${seven.team} would also have to lose at least ${Math.min(collapse, left(seven))} of its last ${left(seven)}.`);
      }
    }
    if (divLeader && divLeader !== t) {
      const back = gamesAhead(divLeader, t);
      if (back <= myLeft) lines.push(`Or win the ${t.division}: ${gbText(back)} behind ${divLeader.team}.`);
      rivals.add(divLeader.team);
    }
  }

  const games = gamesLeftFor(t.team, race).filter(Boolean).map((g) => {
    const opp = g.home === t.team ? g.away : g.home;
    const o = race.teams.find((x) => x.team === opp);
    return { opp, home: g.home === t.team, week: g.week, date: g.date, rival: rivals.has(opp), division: !!o && o.division === t.division };
  });
  if (games.some((g) => g.rival)) lines.push('Games against a team they are chasing count twice: a win also hands that team a loss.');
  if (myLeft && !t.clinch) lines.push(`Best they can finish: ${best}.`);
  if (t.playoffPct != null && t.clinch !== 'e' && !t.clinch) lines.push(`ESPN's odds to make it: ${t.playoffPct >= 99.95 ? '100%' : t.playoffPct < 1 ? 'under 1%' : `${Math.round(t.playoffPct)}%`}.`);

  const rootAgainst = [...rivals].map((r) => ({
    team: r,
    opps: (race.games || []).filter((g) => (g.home === r || g.away === r) && g.home !== t.team && g.away !== t.team)
      .map((g) => (g.home === r ? g.away : `@${g.home}`)),
  }));
  return { title, lines, games, rootAgainst };
}
