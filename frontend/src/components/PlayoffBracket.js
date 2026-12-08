// NFL playoff bracket for the Playoff League, played all the way to the Super Bowl. Uses the league's playoff
// teams once the organizer has all 14, otherwise the teams in playoff position today (live standings).
// Every game starts on the likelier winner (ESPN odds, then the better seed); tap a team to send it through.
// Picks are saved on this device only. Games already played (a team in the league's eliminated list) lock to the real winner.
import React, { useEffect, useState } from 'react';
import { useNflRace } from './PlayoffRace';
import TeamMark from './TeamMark';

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

/**
 * Plays one conference. pickOf(key, seedA, seedB) returns the winning seed. NFL reseeding: the 1 seed hosts the
 * lowest seed left in the Divisional round, the other two winners meet, higher seed hosts.
 */
export function playConference(pickOf) {
  const wc = [[2, 7], [3, 6], [4, 5]].map(([a, b], i) => ({ key: `WC${i}`, a, b, win: pickOf(`WC${i}`, a, b) }));
  const alive = [1, ...wc.map((g) => g.win)].sort((x, y) => x - y);
  const div = [{ key: 'DIV0', a: alive[0], b: alive[3] }, { key: 'DIV1', a: alive[1], b: alive[2] }]
    .map((g) => ({ ...g, win: pickOf(g.key, g.a, g.b) }));
  const [ca, cb] = div.map((g) => g.win).sort((x, y) => x - y);
  const conf = { key: 'CONF', a: ca, b: cb, win: pickOf('CONF', ca, cb) };
  return { wc, div, conf, champ: conf.win };
}

/** Likelier winner of two teams: not eliminated, then ESPN title odds, then odds to reach the Super Bowl, then seed. */
export function favorite(a, b, byTeam, eliminated) {
  const outA = eliminated.includes(a.team);
  const outB = eliminated.includes(b.team);
  if (outA !== outB) return outA ? b : a;
  // Both out: the list grows round by round, so the team knocked out later won this game.
  if (outA && outB) return eliminated.indexOf(a.team) > eliminated.indexOf(b.team) ? a : b;
  const ia = byTeam[a.team] || {};
  const ib = byTeam[b.team] || {};
  for (const k of ['winSuperBowlPct', 'superBowlPct']) {
    if (ia[k] != null && ib[k] != null && ia[k] !== ib[k]) return ia[k] > ib[k] ? a : b;
  }
  return a.seed <= b.seed ? a : b;
}

const loadPicks = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
};

function TeamButton({ t, info, out, mine, home, win, lose, onPick }) {
  if (!t) return <div className="bracket-team is-tbd">TBD</div>;
  const cls = `bracket-team${out ? ' is-out' : ''}${win ? ' is-win' : ''}${lose ? ' is-lose' : ''}`;
  return (
    <button type="button" className={cls} onClick={onPick} aria-pressed={win} title={`Send ${t.team} through`}>
      <span className="bracket-seed">{t.seed}</span>
      <TeamMark team={t.team} />
      <strong>{t.team}</strong>
      {info?.record && <small>{info.record}</small>}
      {home && <small className="bracket-home">home</small>}
      {mine > 0 && <span className="race-chip is-mine">{mine}</span>}
      {win && <span className="bracket-check" aria-hidden="true">✓</span>}
    </button>
  );
}

function Game({ label, g, team, line }) {
  return (
    <div className="bracket-game">
      {label && <p className="bracket-game-label">{label}</p>}
      {line(team(g.a), g, true)}
      {line(team(g.b), g, false)}
    </div>
  );
}

function Conference({ conf, teams, played, byTeam, eliminated, mine, pick }) {
  const team = (seed) => teams.find((t) => t.seed === seed);
  const line = (t, g, home) => (
    <TeamButton
      key={t?.team || `${g.key}-${home}`}
      t={t}
      info={t && byTeam[t.team]}
      out={t && eliminated.includes(t.team)}
      mine={t ? mine[t.team] || 0 : 0}
      home={home}
      win={t && g.win === t.seed}
      lose={t && g.win !== t.seed}
      onPick={() => t && pick(`${conf}-${g.key}`, t.team)}
    />
  );
  const champ = team(played.champ);
  return (
    <section className="bracket-conf">
      <h3>{conf}</h3>
      <div className="bracket-rounds">
        <div className="bracket-round">
          <p className="bracket-label">Wild Card</p>
          <div className="bracket-bye-chip">
            <span className="bracket-seed">1</span>
            <TeamMark team={team(1)?.team} />
            <strong>{team(1)?.team || 'TBD'}</strong>
            <small>bye week</small>
          </div>
          {played.wc.map((g) => <Game key={g.key} g={g} team={team} line={line} />)}
        </div>
        <div className="bracket-round">
          <p className="bracket-label">Divisional</p>
          {played.div.map((g) => <Game key={g.key} g={g} team={team} line={line} />)}
        </div>
        <div className="bracket-round">
          <p className="bracket-label">{conf} Championship</p>
          <Game g={played.conf} team={team} line={line} />
          {champ && <p className="bracket-champ">{champ.team} goes to the Super Bowl</p>}
        </div>
      </div>
    </section>
  );
}

export default function PlayoffBracket({ season, playoffTeams = [], eliminated = [], myTeams = {}, saveKey = 'playoff-bracket' }) {
  const { race, error } = useNflRace(season);
  const storeKey = `${saveKey}-${season}`;
  const [picks, setPicks] = useState(() => loadPicks(storeKey));
  useEffect(() => { setPicks(loadPicks(storeKey)); }, [storeKey]);
  const field = bracketField(playoffTeams, race);
  if (!field) return <section className="playoff-card"><p className="playoff-muted">{error || 'Loading the playoff bracket...'}</p></section>;
  const byTeam = Object.fromEntries((race?.teams || []).map((t) => [t.team, t]));

  const save = (next) => {
    setPicks(next);
    try { localStorage.setItem(storeKey, JSON.stringify(next)); } catch { /* private mode: picks just aren't kept */ }
  };
  const pick = (key, teamName) => save({ ...picks, [key]: teamName });

  const play = (conf) => {
    const teams = field[conf];
    const bySeed = (s) => teams.find((t) => t.seed === s);
    return playConference((key, a, b) => {
      const ta = bySeed(a);
      const tb = bySeed(b);
      if (!ta || !tb) return ta ? a : b;
      // A game already played (a team in it is out) shows the real winner; taps only change games still to come.
      if (eliminated.includes(ta.team) || eliminated.includes(tb.team)) return favorite(ta, tb, byTeam, eliminated).seed;
      const chosen = picks[`${conf}-${key}`];
      if (chosen === ta.team) return a;
      if (chosen === tb.team) return b;
      return favorite(ta, tb, byTeam, eliminated).seed;
    });
  };
  const afc = play('AFC');
  const nfc = play('NFC');
  const afcChamp = field.AFC.find((t) => t.seed === afc.champ);
  const nfcChamp = field.NFC.find((t) => t.seed === nfc.champ);
  let sbWinner = null;
  if (afcChamp && nfcChamp) {
    const played = eliminated.includes(afcChamp.team) || eliminated.includes(nfcChamp.team);
    sbWinner = played ? favorite(afcChamp, nfcChamp, byTeam, eliminated) : picks.SB === afcChamp.team ? afcChamp : picks.SB === nfcChamp.team ? nfcChamp : favorite(afcChamp, nfcChamp, byTeam, eliminated);
  }
  const custom = Object.keys(picks).length > 0;
  const sbLine = (t, home) => (
    <TeamButton
      key={t?.team || String(home)}
      t={t}
      info={t && byTeam[t.team]}
      out={t && eliminated.includes(t.team)}
      mine={t ? myTeams[t.team] || 0 : 0}
      win={t && sbWinner === t}
      lose={t && sbWinner !== t}
      onPick={() => t && pick('SB', t.team)}
    />
  );
  const winOdds = sbWinner && byTeam[sbWinner.team]?.winSuperBowlPct;

  return (
    <section className="playoff-card bracket-card">
      <div className="playoff-head">
        <h2>Playoff bracket</h2>
        {custom && <button type="button" className="playoff-link" onClick={() => save({})}>Back to the favorites</button>}
      </div>
      <p className="playoff-muted">
        Play out the playoffs to see how far your players could go.
        {' '}{field.source === 'league' ? "These are the 14 teams your league's organizer picked." : 'Teams are in playoff position today and change with the standings.'}
        {' '}Tap a team to move it on. Games already played lock in the real winner.
        {Object.keys(myTeams).length > 0 ? ' The small number next to a team is how many of your players are on it.' : ''}
      </p>
      <div className="bracket-grid">
        <Conference conf="AFC" teams={field.AFC} played={afc} byTeam={byTeam} eliminated={eliminated} mine={myTeams} pick={pick} />
        <Conference conf="NFC" teams={field.NFC} played={nfc} byTeam={byTeam} eliminated={eliminated} mine={myTeams} pick={pick} />
      </div>
      <div className="bracket-sb-card">
        <p className="bracket-label">🏆 Super Bowl</p>
        <div className="bracket-game bracket-sb-game">
          {sbLine(afcChamp)}
          {sbLine(nfcChamp)}
        </div>
        {sbWinner && (
          <p className="bracket-sb">
            🏆 {sbWinner.team} wins it all
            {!custom && winOdds != null ? <small className="playoff-muted"> ({pct(winOdds)} title odds today)</small> : null}
          </p>
        )}
      </div>
    </section>
  );
}
