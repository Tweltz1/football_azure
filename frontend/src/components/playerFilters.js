// Team picker and "team, then position" sort for the Playoff League player lists (real and mock draft).
import React from 'react';
import TeamMark from './TeamMark';
import { inPlayoffApp } from '../playoffapp/native';

const POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'];
const posRank = (p) => { const i = POS_ORDER.indexOf(p === 'DST' ? 'DEF' : p); return i < 0 ? 9 : i; };

/** NFL teams that have players in the list, A to Z. */
export const teamsIn = (players) => [...new Set(players.map((p) => p.team).filter(Boolean))].sort();

/** Keeps one team's players (or all), and with sort 'team' orders by team, then position, then the list's own order. */
export function byTeam(players, team, sort) {
  const list = team ? players.filter((p) => p.team === team) : players;
  if (sort !== 'team') return list;
  const at = new Map(players.map((p, i) => [p, i]));
  return [...list].sort((a, b) => String(a.team).localeCompare(String(b.team)) || posRank(a.position) - posRank(b.position) || at.get(a) - at.get(b));
}

export function TeamFilters({ teams, team, setTeam, sort, setSort }) {
  // In the iPhone app: every team button in view at once (wrapping rows, no sideways swiping); tap one, tap again to clear.
  if (inPlayoffApp()) {
    return (
      <div className="pa-chips pa-chips-wrap" role="group" aria-label="NFL team">
        <button type="button" className={!team ? 'is-on' : ''} onClick={() => setTeam('')}>All teams</button>
        {teams.map((t) => <button key={t} type="button" className={team === t ? 'is-on' : ''} onClick={() => setTeam(team === t ? '' : t)}><TeamMark team={t} size={10} />{t}</button>)}
        <button type="button" className={sort === 'team' ? 'is-on' : ''} onClick={() => setSort(sort === 'team' ? 'best' : 'team')}>Sort by team</button>
      </div>
    );
  }
  return (
    <div className="playoff-row playoff-team-filters">
      <select value={team} onChange={(e) => setTeam(e.target.value)} aria-label="NFL team">
        <option value="">All NFL teams</option>
        {teams.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort players">
        <option value="best">Best first</option>
        <option value="team">By team</option>
      </select>
    </div>
  );
}

const day = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? '' : x.toLocaleDateString([], { month: 'short', day: 'numeric' }); };

/** The injury tag on a player row; tap it to open the details. */
export function InjuryTag({ p, open, onToggle }) {
  if (!p.injury) return null;
  return (
    <button type="button" className="playoff-injury playoff-injury-btn" aria-expanded={open} onClick={onToggle} title="Injury details">
      {' · '}{p.injury} <span aria-hidden="true">{open ? '▴' : 'ⓘ'}</span>
    </button>
  );
}

/** Injury details for a player (refreshed daily from Sleeper and ESPN's injury report). */
export function InjuryCard({ p }) {
  const i = p.injuryInfo || {};
  return (
    <li className="playoff-injury-card">
      <p><strong>{p.name}</strong> <small className="playoff-muted">{p.team} · {p.position}</small></p>
      <p><span className="playoff-injury">{p.injury}</span>{i.body ? ` · ${i.body}` : ''}{i.since ? ` · since ${day(i.since)}` : ''}</p>
      {i.practice && <p className="playoff-muted">Practice: {i.practice}</p>}
      {i.returnDate && <p>Expected back: <strong>{day(i.returnDate)}</strong></p>}
      {i.note && <p>{i.note}{i.date ? <small className="playoff-muted"> ({day(i.date)})</small> : null}</p>}
      {i.more && i.more !== i.note && <p className="playoff-muted">{i.more}</p>}
      {!i.note && !i.more && <p className="playoff-muted">No news yet beyond the injury tag. Checked every morning.</p>}
      {i.link && <p><a href={i.link} target="_blank" rel="noopener noreferrer">More news on ESPN</a></p>}
    </li>
  );
}

/** Player search that forgives what a phone keyboard does: case, accents, dots and dashes, extra or trailing spaces. */
const squash = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function matchesSearch(query, ...fields) {
  const words = squash(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const hay = ` ${squash(fields.join(' '))} `;
  const joined = hay.replace(/ /g, '');
  return words.every((w) => hay.includes(w) || joined.includes(w));
}
