// NFL playoff bracket for the Playoff League: the bye team and the Wild Card matchups in each conference, then
// how the later rounds line up. Uses the league's playoff teams once the organizer has all 14, otherwise the
// teams in playoff position today (live standings).
import React from 'react';
import { useNflRace } from './PlayoffRace';

const pct = (n) => (n == null ? '' : n >= 99.95 ? '100%' : n < 1 ? '<1%' : `${Math.round(n)}%`);

/** { AFC: [{ team, seed }...7], NFC: [...] } from the league's teams if complete, else the live race. */
export function bracketField(playoffTeams, race) {
  const fromLeague = (conf) => playoffTeams.filter((t) => t.conf === conf && t.seed >= 1 && t.seed <= 7);
  if (fromLeague('AFC').length === 7 && fromLeague('NFC').length === 7) {
    return { source: 'league', AFC: fromLeague('AFC'), NFC: fromLeague('NFC') };
  }
  if (!race) return null;
  const fromRace = (conf) => race.teams.filter((t) => t.conf === conf && t.seed && t.seed <= 7).map((t) => ({ team: t.team, seed: t.seed, conf }));
  return { source: 'projected', AFC: fromRace('AFC'), NFC: fromRace('NFC') };
}

function TeamLine({ t, info, out, mine, home }) {
  return (
    <div className={`bracket-team${out ? ' is-out' : ''}`}>
      <span className="bracket-seed">{t.seed}</span>
      <strong>{t.team}</strong>
      {info?.record && <small>{info.record}</small>}
      {home && <small className="bracket-home">home</small>}
      {mine > 0 && <span className="race-chip is-mine">{mine}</span>}
      {info?.playoffPct != null && info.playoffPct < 99.95 && !out && <small className="bracket-odds">{pct(info.playoffPct)} in</small>}
    </div>
  );
}

function Conference({ conf, teams, byTeam, eliminated, mine }) {
  const seed = (n) => teams.find((t) => t.seed === n);
  const line = (n, home) => {
    const t = seed(n);
    return t ? <TeamLine t={t} info={byTeam[t.team]} out={eliminated.includes(t.team)} mine={mine[t.team] || 0} home={home} /> : <div className="bracket-team is-tbd">TBD</div>;
  };
  return (
    <section className="bracket-conf">
      <h3>{conf}</h3>
      <div className="bracket-bye">
        <p className="bracket-label">Bye week</p>
        {line(1)}
        <p className="playoff-muted bracket-note">Skips Wild Card weekend. Hosts the lowest seed left in the Divisional round.</p>
      </div>
      <p className="bracket-label">Wild Card games</p>
      {[[2, 7], [3, 6], [4, 5]].map(([a, b]) => (
        <div key={a} className="bracket-game">
          {line(a, true)}
          {line(b)}
        </div>
      ))}
      <p className="bracket-label">Divisional round</p>
      <ul className="bracket-next">
        <li><strong>{seed(1)?.team || 'The 1 seed'}</strong> hosts the lowest seed left after Wild Card weekend.</li>
        <li>The other two winners play each other; the higher seed hosts.</li>
      </ul>
      <p className="bracket-label">Conference championship</p>
      <ul className="bracket-next"><li>The two Divisional winners; the higher seed hosts. Winner goes to the Super Bowl.</li></ul>
    </section>
  );
}

export default function PlayoffBracket({ season, playoffTeams = [], eliminated = [], myTeams = {} }) {
  const { race, error } = useNflRace(season);
  const field = bracketField(playoffTeams, race);
  if (!field) return <section className="playoff-card"><p className="playoff-muted">{error || 'Loading the playoff bracket...'}</p></section>;
  const byTeam = Object.fromEntries((race?.teams || []).map((t) => [t.team, t]));
  return (
    <section className="playoff-card bracket-card">
      <div className="playoff-head">
        <h2>Playoff bracket</h2>
      </div>
      <p className="playoff-muted">
        {field.source === 'league' ? "Your league's 14 playoff teams." : 'If the season ended today. Changes with the standings.'}
        {Object.keys(myTeams).length > 0 ? ' Purple numbers are how many of your players are on each team.' : ''}
      </p>
      <div className="bracket-grid">
        <Conference conf="AFC" teams={field.AFC} byTeam={byTeam} eliminated={eliminated} mine={myTeams} />
        <Conference conf="NFC" teams={field.NFC} byTeam={byTeam} eliminated={eliminated} mine={myTeams} />
      </div>
      <p className="bracket-sb">🏆 Super Bowl: AFC champion vs NFC champion</p>
    </section>
  );
}
