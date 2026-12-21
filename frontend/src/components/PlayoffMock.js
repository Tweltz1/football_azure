// Practice mock draft for the Playoff League. Uses the league's NFL playoff teams once they're set, otherwise
// the 14 teams in playoff position today. Runs on this device against computer drafters and is saved there.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import PlayoffBracket from './PlayoffBracket';
import { InjuryCard, InjuryTag, TeamFilters, byTeam, matchesSearch, teamsIn } from './playerFilters';
import TeamMark from './TeamMark';

const POSITIONS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF'];
const FLEX = ['RB', 'WR', 'TE'];

/** The roster spot a player would fill: his own position first, then a flex spot. */
export function mockSlotFor(slots, used, position) {
  const own = slots.findIndex((s, i) => s === position && !used.includes(i));
  if (own >= 0) return own;
  if (FLEX.includes(position)) {
    const flx = slots.findIndex((s, i) => s === 'FLX' && !used.includes(i));
    if (flx >= 0) return flx;
  }
  return -1;
}

/** Team on the clock for pick n (0-based) of a snake draft. */
export const snakeTeam = (n, teams) => { const r = Math.floor(n / teams); const i = n % teams; return r % 2 === 0 ? i : teams - 1 - i; };

/** A computer drafter's pick: one of the best few players that fits, kickers and defenses saved for late rounds. */
export function computerPick(available, slots, used, round, rand = Math.random) {
  const lateOnly = (p) => (p.position === 'K' || p.position === 'DEF') && round < slots.length - 2;
  const fitting = available.filter((p) => mockSlotFor(slots, used, p.position) >= 0);
  const choices = fitting.filter((p) => !lateOnly(p));
  const list = (choices.length ? choices : fitting).slice(0, 3);
  if (!list.length) return null;
  const roll = rand();
  return roll < 0.6 ? list[0] : roll < 0.85 ? list[1] || list[0] : list[2] || list[0];
}

export default function MockDraft({ league }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  // Saved on this device, so a refresh or a closed app picks up where you left off.
  const saveKey = `playoff-mock-${league.id}`;
  const saved = useMemo(() => { try { return JSON.parse(window.localStorage.getItem(saveKey) || 'null'); } catch (e) { return null; } }, [saveKey]);
  const [teams, setTeams] = useState(saved?.teams || Math.min(20, Math.max(4, league.teams.length || 10)));
  const [mySpot, setMySpot] = useState(saved?.mySpot || 1);
  const [picks, setPicks] = useState(saved?.picks ?? null); // null = not started
  useEffect(() => {
    try { window.localStorage.setItem(saveKey, JSON.stringify({ teams, mySpot, picks, at: Date.now() })); } catch (e) { /* storage full or private mode */ }
  }, [saveKey, teams, mySpot, picks]);
  const [pos, setPos] = useState('ALL');
  const [query, setQuery] = useState('');
  const [nflTeam, setNflTeam] = useState('');
  const [sortBy, setSortBy] = useState('best');
  const [hurt, setHurt] = useState('');
  const [view, setView] = useState('players');
  const timer = useRef(null);

  useEffect(() => {
    axios.get(`${API_BASE_URL}/playoff/${league.id}/mock`).then((r) => setData(r.data))
      .catch((e) => setError((typeof e?.response?.data === 'string' && e.response.data) || 'Could not load players for a mock draft.'));
  }, [league.id]);

  const slots = data?.slots || league.settings.slots;
  const total = teams * slots.length;
  const me = mySpot - 1;
  const n = picks ? picks.length : 0;
  const done = picks && n >= total;
  const onClock = picks && !done ? snakeTeam(n, teams) : null;
  const taken = useMemo(() => new Set((picks || []).map((p) => p.player.id)), [picks]);
  // With more teams than playoff kickers or defenses, those can be taken twice once all are gone (same as the real draft).
  const available = useMemo(() => {
    const all = (data?.players || []).slice().sort((a, b) => a.rank - b.rank);
    const left = all.filter((p) => !taken.has(p.id));
    const shared = ['K', 'DEF'].filter((pos) => !left.some((p) => p.position === pos));
    return shared.length ? [...left, ...all.filter((p) => taken.has(p.id) && shared.includes(p.position))] : left;
  }, [data, taken]);
  const usedBy = (team) => (picks || []).filter((p) => p.team === team).map((p) => p.slot);

  // Computer teams pick on their own, a beat apart so you can follow along.
  useEffect(() => {
    if (!picks || done || onClock === me) return undefined;
    timer.current = setTimeout(() => {
      const round = Math.floor(n / teams);
      const p = computerPick(available, slots, usedBy(onClock), round);
      if (!p) { setPicks([...picks, { team: onClock, player: { id: `skip-${n}`, name: '(no player left)', position: '', team: '' }, slot: -1 }]); return; }
      setPicks([...picks, { team: onClock, player: p, slot: mockSlotFor(slots, usedBy(onClock), p.position) }]);
    }, 450);
    return () => clearTimeout(timer.current);
  });

  if (error) return <section className="playoff-card"><h2>Mock draft</h2><p className="playoff-error">{error}</p></section>;
  if (!data) return <section className="playoff-card"><p className="playoff-muted">Loading players...</p></section>;

  const partialNote = data.partial ? `Your league has only ${data.partial} of the 14 NFL playoff teams set, so the mock skips that list. ` : '';
  const fieldNote = partialNote + (data.source === 'all'
    ? "NFL standings didn't load, so this mock uses players from every NFL team."
    : data.source === 'projected'
    ? `Uses the 14 teams in playoff position today (${data.field.map((t) => t.team).join(', ')}). Changes as the race does.`
    : `Uses your league's ${data.field.length} NFL playoff teams.`);

  if (!picks) {
    return (
      <section className="playoff-card mock-setup">
        <h2>Mock draft</h2>
        <p>Practice the draft against the computer. It's saved on this device (pick up where you left off) and nobody else sees it.</p>
        <p className="playoff-muted">{fieldNote}</p>
        <div className="mock-fields">
          <label>Teams
            <select value={teams} onChange={(e) => { const v = Number(e.target.value); setTeams(v); if (mySpot > v) setMySpot(v); }}>
              {Array.from({ length: 17 }, (_, i) => i + 4).map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <label>Your pick
            <select value={mySpot} onChange={(e) => setMySpot(Number(e.target.value))}>
              {Array.from({ length: teams }, (_, i) => i + 1).map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        </div>
        <div className="playoff-row">
          <button type="button" className="playoff-primary mock-start" onClick={() => setPicks([])}>Start mock draft</button>
          <button type="button" onClick={() => { setMySpot(1 + Math.floor(Math.random() * teams)); setPicks([]); }}>Random spot</button>
        </div>
      </section>
    );
  }

  const myPicks = picks.filter((p) => p.team === me);
  const myUsed = myPicks.map((p) => p.slot);
  const fits = (p) => mockSlotFor(slots, myUsed, p.position) >= 0;
  const matching = byTeam(available, nflTeam, sortBy)
    .filter((p) => pos === 'ALL' || p.position === pos)
    .filter((p) => matchesSearch(query, p.name, p.team));
  // Players who fit one of your open spots come first.
  const shown = (sortBy === 'team' ? matching : [...matching.filter(fits), ...matching.filter((p) => !fits(p))]).slice(0, nflTeam ? 400 : 120);
  const myTurn = onClock === me;
  const draft = (p) => { if (myTurn && fits(p)) setPicks([...picks, { team: me, player: p, slot: mockSlotFor(slots, myUsed, p.position) }]); };
  const name = (t) => (t === me ? 'You' : `Team ${t + 1}`);
  const untilMe = (() => { if (done) return null; for (let k = n; k < total; k++) if (snakeTeam(k, teams) === me) return k - n; return null; })();

  return (
    <div className="mock-wrap">
      <section className={`playoff-card mock-status ${myTurn ? 'is-me' : ''}`}>
        <div>
          <p className="section-kicker">Mock draft · pick {Math.min(n + 1, total)} of {total}</p>
          <h2>{done ? 'Mock draft done' : myTurn ? "You're up. Pick a player." : `${name(onClock)} is picking...`}</h2>
          {!done && !myTurn && untilMe != null && <p className="playoff-muted">{untilMe} pick{untilMe === 1 ? '' : 's'} until you.</p>}
        </div>
        <div className="playoff-row">
          <button type="button" onClick={() => setPicks([])}>Start over</button>
          <button type="button" className="playoff-link" onClick={() => setPicks(null)}>Change settings</button>
        </div>
      </section>

      <div className="rank-segmented playoff-segment" role="tablist" aria-label="Mock draft view">
        {[['players', 'Players'], ['mine', `My team (${myPicks.length}/${slots.length})`], ['board', 'Board'], ['bracket', 'Bracket']].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? 'active' : ''} onClick={() => setView(k)}>{label}</button>
        ))}
      </div>

      {view === 'players' && (
        <section className="playoff-card">
          <div className="playoff-row playoff-filters">
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search players" aria-label="Search players" />
            <div className="rank-segmented" role="tablist" aria-label="Position">
              {POSITIONS.map((p) => <button key={p} type="button" className={pos === p ? 'active' : ''} onClick={() => setPos(p)}>{p}</button>)}
            </div>
          </div>
          <TeamFilters teams={teamsIn(data?.players || [])} team={nflTeam} setTeam={setNflTeam} sort={sortBy} setSort={setSortBy} />
          <ul className="playoff-players">
            {shown.map((p) => [
              <li key={`${p.id}${taken.has(p.id) ? '-again' : ''}`} className={fits(p) ? '' : 'no-fit'}>
                <span className="pl-rank">{p.rank}</span>
                <span className={`playoff-pos pos-${p.position.toLowerCase()}`}>{p.position}</span>
                <span className="playoff-pname">{p.name} <small><TeamMark team={p.team} size={16} />{p.team}<InjuryTag p={p} open={hurt === p.id} onToggle={() => setHurt(hurt === p.id ? '' : p.id)} /></small></span>
                {myTurn && fits(p) && <button type="button" className="playoff-primary" onClick={() => draft(p)}>Draft</button>}
              </li>,
              hurt === p.id && <InjuryCard key={`${p.id}-injury`} p={p} />,
            ])}
          </ul>
        </section>
      )}

      {view === 'mine' && (
        <section className="playoff-card">
          <h2>Your mock team</h2>
          <table className="playoff-roster-table">
            <tbody>
              {slots.map((s, i) => {
                const p = myPicks.find((x) => x.slot === i);
                return <tr key={`${s}${i}`}><td className="playoff-slot">{s}</td><td>{p ? <>{p.player.name} <small><TeamMark team={p.player.team} size={16} />{p.player.team}</small></> : <span className="playoff-muted">open</span>}</td></tr>;
              })}
            </tbody>
          </table>
        </section>
      )}

      {view === 'bracket' && (
        <PlayoffBracket season={league.season} playoffTeams={data.source === 'league' ? data.field : []}
          myTeams={myPicks.reduce((m, p) => ({ ...m, [p.player.team]: (m[p.player.team] || 0) + 1 }), {})} />
      )}

      {view === 'board' && (
        <section className="playoff-card">
          <div className="playoff-board-wrap">
            <table className="playoff-board">
              <thead><tr><th>Rd</th>{Array.from({ length: teams }, (_, t) => <th key={t} className={t === onClock ? 'on-clock' : ''}>{name(t)}</th>)}</tr></thead>
              <tbody>
                {slots.map((_, r) => (
                  <tr key={r}>
                    <td>{r + 1}</td>
                    {Array.from({ length: teams }, (_, t) => {
                      const p = picks.find((x, k) => x.team === t && Math.floor(k / teams) === r);
                      return <td key={t} className={p ? `has-pick pos-${(p.player.position || '').toLowerCase()}` : ''}>{p ? <><strong>{p.player.name}</strong><small>{p.player.position} {p.player.team}</small></> : ''}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
