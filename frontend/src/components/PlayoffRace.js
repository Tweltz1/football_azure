// NFL playoff race for the Playoff League: who's in (seeds 1-7), who has clinched, who's in the hunt, and each
// team's chance of making the playoffs (ESPN's Football Power Index). Refreshes on its own every few minutes.
import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { racePath } from './racePath';
import TeamMark from './TeamMark';

const STATUS = {
  bye: ['Top seed', 'is-bye'],
  division: ['Division lead', 'is-div'],
  wildcard: ['Wild card', 'is-wc'],
  hunt: ['In the hunt', 'is-hunt'],
  longshot: ['Long shot', 'is-long'],
  out: ['Eliminated', 'is-out'],
};
const CLINCH = { z: 'Clinched division', y: 'Clinched wild card', x: 'Clinched playoffs', '*': 'Clinched top seed', e: 'Eliminated' };

const pct = (n) => (n == null ? '–' : n >= 99.95 ? '100%' : n > 0 && n < 1 ? '<1%' : `${Math.round(n)}%`);

/** Loads the live race; refreshes every 5 minutes while the page is open. */
export function useNflRace(season) {
  const [race, setRace] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const r = await axios.get(`${API_BASE_URL}/playoff/nfl/${season}`);
      setRace(r.data); setError('');
    } catch (e) {
      setError((typeof e?.response?.data === 'string' && e.response.data) || 'NFL standings are not available right now.');
    }
  }, [season]);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [load]);
  return { race, error, reload: load };
}

export default function NflRace({ season, myTeams = {} }) {
  const { race, error } = useNflRace(season);
  const [conf, setConf] = useState('AFC');
  const [openTeam, setOpenTeam] = useState('');
  if (!race) return <section className="playoff-card"><p className="playoff-muted">{error || 'Loading the NFL playoff race...'}</p></section>;
  const teams = race.teams.filter((t) => t.conf === conf);
  const inField = teams.filter((t) => t.seed && t.seed <= 7);
  const rest = teams.filter((t) => !(t.seed && t.seed <= 7));
  const row = (t) => {
    const [label, cls] = STATUS[t.status] || STATUS.hunt;
    const mine = myTeams[t.team];
    const isOpen = openTeam === t.team;
    const toggle = () => setOpenTeam(isOpen ? '' : t.team);
    return (
      <React.Fragment key={t.team}>
      <li
        className={`race-row ${cls}${isOpen ? ' is-open' : ''}`}
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        title="What needs to happen"
        onClick={toggle}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }}
      >
        <span className="race-seed">{t.seed && t.seed <= 7 ? t.seed : ''}</span>
        <span className="race-team">
          <TeamMark team={t.team} size={22} /><strong>{t.team}</strong> <small>{t.record}</small>
          <span className="race-tags">
            <span className={`race-chip ${cls}`}>{label}</span>
            {t.clinch && <span className={`race-chip ${t.clinch === 'e' ? 'is-out' : 'is-clinch'}`} title={CLINCH[t.clinch]}>{t.clinch === 'e' ? 'Out' : '✓ Clinched'}</span>}
            {mine > 0 && <span className="race-chip is-mine">{mine} of your players</span>}
          </span>
        </span>
        <span className="race-odds" title="Chance to make the playoffs">
          <span className="race-bar"><span style={{ width: `${Math.max(2, Math.min(100, t.playoffPct ?? 0))}%` }} /></span>
          <strong>{pct(t.playoffPct)}</strong>
        </span>
        <span className="race-sb playoff-hide-sm" title="Chance to reach the Super Bowl">{pct(t.superBowlPct)}</span>
      </li>
      {isOpen && <TeamPath team={t.team} race={race} />}
      </React.Fragment>
    );
  };
  return (
    <section className="playoff-card race-card">
      <div className="playoff-head">
        <h2>NFL playoff race</h2>
        <div className="rank-segmented" role="tablist" aria-label="Conference">
          {['AFC', 'NFC'].map((c) => (
            <button key={c} type="button" role="tab" aria-selected={conf === c} className={conf === c ? 'active' : ''} onClick={() => setConf(c)}>{c}</button>
          ))}
        </div>
      </div>
      <p className="playoff-muted">
        {race.clinched ? 'All 14 playoff spots are set.' : 'If the season ended today. Updates on its own.'} Updated {new Date(race.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.
      </p>
      <div className="race-head"><span /><span>Team</span><span>Playoffs</span><span className="playoff-hide-sm">Super Bowl</span></div>
      <ol className="race-list">{inField.map(row)}</ol>
      <p className="race-line">In the hunt</p>
      <ol className="race-list">{rest.map(row)}</ol>
      <p className="playoff-muted race-foot">
        Tap a team to see what it needs. Seeds 1-4 lead their division (1 gets the only bye), 5-7 are wild cards. Odds{race.oddsFrom ? ` from ${race.oddsFrom}` : ''}.
      </p>
    </section>
  );
}

const shortDate = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? '' : x.toLocaleDateString([], { month: 'short', day: 'numeric' }); };

function TeamPath({ team, race }) {
  const p = racePath(team, race);
  if (!p) return null;
  return (
    <li className="race-path">
      <h3>{p.title}</h3>
      <ul className="race-path-lines">{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      {p.games.length > 0 && (
        <>
          <p className="bracket-label">Games left</p>
          <div className="race-path-games">
            {p.games.map((g) => (
              <span key={`${g.week}${g.opp}`} className={`race-path-game${g.rival ? ' is-rival' : ''}`} title={g.rival ? 'Against a team in the race' : ''}>
                <small>Wk {g.week} · {shortDate(g.date)}</small>
                <strong>{g.home ? 'vs' : '@'} {g.opp}</strong>
                {(g.rival || g.division) && <small>{g.rival ? 'big one' : 'division'}</small>}
              </span>
            ))}
          </div>
        </>
      )}
      {p.rootAgainst.some((r) => r.opps.length) && (
        <>
          <p className="bracket-label">Root against</p>
          <ul className="race-path-lines">
            {p.rootAgainst.filter((r) => r.opps.length).map((r) => <li key={r.team}><strong>{r.team}</strong> <small className="playoff-muted">plays {r.opps.join(', ')}</small></li>)}
          </ul>
        </>
      )}
      <p className="playoff-muted race-path-note">Ties on record go to NFL tiebreakers (head-to-head, division record, conference record), so treat this as a guide.</p>
    </li>
  );
}
