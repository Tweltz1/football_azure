// NFL playoff bracket for the Playoff League, played all the way to the Super Bowl. Uses the league's playoff
// teams once the organizer has all 14, otherwise the teams in playoff position today (live standings).
// Every game starts on the likelier winner (ESPN odds, then the better seed); tap a team to send it through.
// Picks are saved on this device only. Games already played (a team in the league's eliminated list) lock to the real winner.
import React, { useEffect, useState } from 'react';
import { useNflRace } from './PlayoffRace';
import TeamMark from './TeamMark';
import { readAccountPref, savePref } from '../playoffapp/syncedPrefs';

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

// One team line in a game. Tap to send it through; a played game can't be changed.
function TeamLine({ t, info, out, mine, win, decided, locked, onPick }) {
  if (!t) return <div className="bk-team is-tbd"><span className="bk-seed" /><strong>TBD</strong></div>;
  const cls = `bk-team${win ? ' is-win' : ''}${decided && !win ? ' is-lose' : ''}${out ? ' is-out' : ''}`;
  return (
    <button type="button" className={cls} onClick={locked ? undefined : onPick} aria-pressed={!!win} disabled={locked}
      title={locked ? 'Already played' : `Send ${t.team} through`}>
      <span className="bk-seed">{t.seed}</span>
      <TeamMark team={t.team} size={16} />
      <strong>{t.team}</strong>
      {info?.record && <small className="bk-record">{info.record}</small>}
      {mine > 0 && <span className="bk-mine" title={`${mine} of your players`}>{mine}</span>}
    </button>
  );
}

// A conference half: Wild Card, Divisional and Conference columns joined by bracket lines.
// The lines show positions; who plays whom follows NFL reseeding (the 1 seed gets the lowest seed left).
function Half({ conf, teams, played, byTeam, eliminated, mine, pick, on }) {
  const team = (seed) => teams.find((t) => t.seed === seed);
  const isOut = (t) => !!t && eliminated.includes(t.team);
  const game = (g, col, row, span) => {
    const ta = team(g.a);
    const tb = team(g.b);
    const locked = isOut(ta) || isOut(tb);
    const line = (t) => (
      <TeamLine key={t?.team || `${g.key}-${t === ta ? 'a' : 'b'}`} t={t} info={t && byTeam[t.team]} out={isOut(t)} mine={t ? mine[t.team] || 0 : 0}
        win={t && g.win === t.seed} decided={!!(ta && tb)} locked={locked} onPick={() => t && pick(`${conf}-${g.key}`, t.team)} />
    );
    return (
      <div key={g.key} className={`bk-game${locked ? ' is-final' : ''}`} style={{ gridColumn: col, gridRow: `${row} / span ${span}` }}>
        {line(ta)}{line(tb)}
      </div>
    );
  };
  const bye = team(1);
  return (
    <div className={`bk-half bk-${conf.toLowerCase()}${on ? ' is-on' : ''}`}>
      <p className="bk-col-label" style={{ gridColumn: 1 }}>Wild Card</p>
      <p className="bk-col-label" style={{ gridColumn: 3 }}>Divisional</p>
      <p className="bk-col-label" style={{ gridColumn: 5 }}>{conf}</p>
      <div className="bk-game is-bye" style={{ gridColumn: 1, gridRow: 2 }}>
        {bye ? <TeamLine t={bye} info={byTeam[bye.team]} out={isOut(bye)} mine={mine[bye.team] || 0} win locked /> : <TeamLine />}
      </div>
      {played.wc.map((g, i) => game(g, 1, i + 3, 1))}
      <span className="bk-join" style={{ gridColumn: 2, gridRow: '2 / span 2' }} />
      <span className="bk-join" style={{ gridColumn: 2, gridRow: '4 / span 2' }} />
      {played.div.map((g, i) => game(g, 3, i * 2 + 2, 2))}
      <span className="bk-join" style={{ gridColumn: 4, gridRow: '2 / span 4' }} />
      {game(played.conf, 5, 2, 4)}
      <span className="bk-link" style={{ gridColumn: 6, gridRow: '2 / span 4' }} />
    </div>
  );
}

export default function PlayoffBracket({ season, playoffTeams = [], eliminated = [], myTeams = {}, saveKey = 'playoff-bracket' }) {
  const { race, error } = useNflRace(season);
  const storeKey = `${saveKey}-${season}`;
  const [picks, setPicks] = useState(() => loadPicks(storeKey));
  const [side, setSide] = useState('AFC');
  // The league bracket follows your account between the website and the app; the mock draft's stays on this device.
  const synced = saveKey === 'playoff-bracket';
  const accountKey = `playoff_bracket_${season}`;
  useEffect(() => {
    setPicks(loadPicks(storeKey));
    if (!synced) return undefined;
    let live = true;
    readAccountPref(accountKey).then((v) => {
      if (!live || !v || typeof v !== 'object') return;
      setPicks(v);
      try { localStorage.setItem(storeKey, JSON.stringify(v)); } catch { /* private mode */ }
    });
    return () => { live = false; };
  }, [storeKey, synced, accountKey]);
  const field = bracketField(playoffTeams, race);
  if (!field) return <section className="playoff-card"><p className="playoff-muted">{error || 'Loading the playoff bracket...'}</p></section>;
  const byTeam = Object.fromEntries((race?.teams || []).map((t) => [t.team, t]));

  const save = (next) => {
    setPicks(next);
    if (synced) savePref(accountKey, next);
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
  const sbLocked = !!(afcChamp && nfcChamp) && (eliminated.includes(afcChamp.team) || eliminated.includes(nfcChamp.team));
  const sbLine = (t) => (
    <TeamLine key={t?.team || 'tbd'} t={t} info={t && byTeam[t.team]} out={t && eliminated.includes(t.team)} mine={t ? myTeams[t.team] || 0 : 0}
      win={t && sbWinner === t} decided={!!(afcChamp && nfcChamp)} locked={sbLocked} onPick={() => t && pick('SB', t.team)} />
  );
  const winOdds = sbWinner && byTeam[sbWinner.team]?.winSuperBowlPct;
  const halfProps = { byTeam, eliminated, mine: myTeams, pick };

  return (
    <section className="playoff-card bracket-card">
      <div className="playoff-head">
        <h2>Playoff bracket</h2>
        {custom && <button type="button" className="playoff-link" onClick={() => save({})}>Back to the favorites</button>}
      </div>
      <p className="playoff-muted">
        Pick the winners and the next rounds fill in with who they'd really play.
        {' '}{field.source === 'league' ? "Teams are the 14 your league's organizer picked." : 'Teams are in playoff position today.'}
        {' '}Played games lock to the real winner.
        {Object.keys(myTeams).length > 0 ? ' The yellow number is how many of your players a team has.' : ''}
      </p>
      <div className="rank-segmented bk-switch" role="tablist" aria-label="Conference">
        {['AFC', 'NFC'].map((c) => <button key={c} type="button" role="tab" aria-selected={side === c} className={side === c ? 'active' : ''} onClick={() => setSide(c)}>{c}</button>)}
      </div>
      <div className="bk">
        <Half conf="AFC" teams={field.AFC} played={afc} on={side === 'AFC'} {...halfProps} />
        <div className="bk-sb">
          <p className="bk-col-label">Super Bowl</p>
          <div className="bk-sb-body">
            <div className={`bk-game${sbLocked ? ' is-final' : ''}`}>{sbLine(afcChamp)}{sbLine(nfcChamp)}</div>
            {sbWinner && (
              <p className="bk-champ">
                <TeamMark team={sbWinner.team} size={22} />
                <strong>{sbWinner.team}</strong> {sbLocked ? 'won the Super Bowl' : 'wins it all'}
                {!sbLocked && !custom && winOdds != null ? <small>{pct(winOdds)} title odds today</small> : null}
              </p>
            )}
          </div>
        </div>
        <Half conf="NFC" teams={field.NFC} played={nfc} on={side === 'NFC'} {...halfProps} />
      </div>
    </section>
  );
}
