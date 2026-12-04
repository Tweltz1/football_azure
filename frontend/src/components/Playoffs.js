// Playoff league tab: the January NFL playoff fantasy league. Anyone signed in with the league's link can
// follow it; the organizer sets it up, runs the snake draft from this page, and tracks who paid the buy-in
// (Venmo link). Separate from the regular auction leagues and their draft room.
//
// Inside the iPhone app the money parts (buy-in, payouts, prizes, Venmo) are left out: real-money pools are
// a gambling risk at App Review. They stay on the website.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { inApp } from '../native/authSession';
import { siteOrigin } from '../native/gamesApp';
import './Playoffs.css';

const ROUNDS = ['WC', 'DIV', 'CONF', 'SB'];
const ROUND_NAMES = { WC: 'Wild Card', DIV: 'Divisional', CONF: 'Conference', SB: 'Super Bowl' };
const NFL_TEAMS = [
  'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE', 'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV', 'MIA', 'MIN', 'NE', 'NO', 'NYG', 'NYJ', 'PHI', 'PIT', 'SEA', 'SF', 'TB', 'TEN', 'WAS',
];
const AFC = ['BAL', 'BUF', 'CIN', 'CLE', 'DEN', 'HOU', 'IND', 'JAX', 'KC', 'LAC', 'LV', 'MIA', 'NE', 'NYJ', 'PIT', 'TEN'];
const NFC = NFL_TEAMS.filter((t) => !AFC.includes(t));
const POSITIONS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF'];
const money = (n) => `$${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const errText = (e) => (typeof e?.response?.data === 'string' && e.response.data) || e?.message || 'Something went wrong.';
const api = (path) => `${API_BASE_URL}/playoff${path}`;
const showMoney = () => !inApp();

export const venmoLink = (handle, amount, note) => `https://venmo.com/${encodeURIComponent(handle)}?txn=pay&amount=${encodeURIComponent(amount)}&note=${encodeURIComponent(note)}`;

// ---- League list ---------------------------------------------------------------

export function PlayoffsHome() {
  const navigate = useNavigate();
  const [leagues, setLeagues] = useState(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios.get(api('')).then((r) => setLeagues(r.data)).catch((e) => { setLeagues([]); setError(errText(e)); });
  }, []);

  const create = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const r = await axios.post(api(''), { name: name.trim() });
      navigate(`/playoffs/${r.data.id}`);
    } catch (e) { setError(errText(e)); setBusy(false); }
  };

  const open = (event) => {
    event.preventDefault();
    const match = /([a-z0-9]{6,40})\/?\s*$/i.exec(link.trim());
    if (match) navigate(`/playoffs/${match[1].toLowerCase()}`);
  };

  return (
    <div className="page-shell playoff-page">
      <section className="page-hero">
        <p className="page-kicker">NFL playoffs</p>
        <h1>Playoff league</h1>
        <p>One snake draft of players from playoff teams, no bench and no waivers. Points add up every round through the Super Bowl.</p>
      </section>

      {error && <p className="playoff-error">{error}</p>}

      <section className="playoff-card">
        <h2>Your playoff leagues</h2>
        {leagues === null && <p className="playoff-muted">Loading...</p>}
        {leagues && !leagues.length && <p className="playoff-muted">None yet. Open a link from your league's organizer, or start one below.</p>}
        <ul className="playoff-list">
          {(leagues || []).map((l) => (
            <li key={l.id}>
              <Link to={`/playoffs/${l.id}`}>
                <strong>{l.name}</strong>
                <span>{l.season} season · {l.teams} teams · {l.status === 'setup' ? 'Draft not started' : l.status === 'live' ? 'Drafting now' : 'Drafted'}
                  {l.myTeam ? ` · You: ${l.myTeam}` : ''}{l.isCommissioner ? ' · Organizer' : ''}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="playoff-two">
        <form className="playoff-card" onSubmit={open}>
          <h2>Open a league link</h2>
          <p className="playoff-muted">Paste the link your organizer sent.</p>
          <div className="playoff-row">
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://hood-league.com/playoffs/..." aria-label="League link" />
            <button type="submit" disabled={!link.trim()}>Open</button>
          </div>
        </form>
        <form className="playoff-card" onSubmit={create}>
          <h2>Start a playoff league</h2>
          <p className="playoff-muted">You'll be the organizer: you set it up and run the draft.</p>
          <div className="playoff-row">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="League name" maxLength={80} aria-label="League name" />
            <button type="submit" className="playoff-primary" disabled={busy || !name.trim()}>Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---- One league ----------------------------------------------------------------

export function PlayoffLeaguePage() {
  const { leagueId } = useParams();
  const [league, setLeague] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await axios.get(api(`/${leagueId}`));
      setLeague(r.data);
      setError('');
    } catch (e) { setError(errText(e)); }
  }, [leagueId]);

  useEffect(() => { load(); }, [load]);

  // Live draft: check for new picks every few seconds while the page is open.
  const live = league?.draft?.status === 'live';
  useEffect(() => {
    const ms = live ? 3000 : 60000;
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, ms);
    return () => clearInterval(timer);
  }, [live, load]);

  const act = useCallback(async (action, body, done) => {
    try {
      const r = await axios.post(api(`/${leagueId}/${action}`), body || {});
      setLeague(r.data);
      setError('');
      if (done) { setNotice(done); setTimeout(() => setNotice(''), 2500); }
      return true;
    } catch (e) { setError(errText(e)); return false; }
  }, [leagueId]);

  if (!league) {
    return (
      <div className="page-shell playoff-page">
        {error ? <p className="playoff-error">{error} <Link to="/playoffs">Back to playoff leagues</Link></p> : <p className="playoff-muted">Loading playoff league...</p>}
      </div>
    );
  }

  const tabs = [
    ['standings', 'Standings'],
    ['draft', 'Draft'],
    ['rosters', 'Rosters'],
    ['challenges', 'Challenges'],
    ['bowls', 'Bowl games'],
    ...(showMoney() ? [['pay', 'Buy-in']] : []),
    ...(league.isCommissioner ? [['setup', 'Setup']] : []),
  ];
  const defaultTab = league.draft.status === 'live' ? 'draft'
    : league.draft.status === 'setup' ? (league.isCommissioner ? 'setup' : 'draft') : 'standings';
  const current = tabs.some(([k]) => k === tab) ? tab : defaultTab;
  const teamName = (id) => league.teams.find((t) => t.id === id)?.name || '?';
  const props = { league, act, teamName };

  return (
    <div className="page-shell playoff-page">
      <section className="page-hero playoff-hero">
        <p className="page-kicker">{league.season} season playoffs (Jan {league.season + 1})</p>
        <h1>{league.name}</h1>
        <p>
          Organizer: {league.commissionerName}
          {league.settings.draftAt ? ` · Draft: ${league.settings.draftAt}` : ''}
          {league.myTeamId ? ` · Your team: ${teamName(league.myTeamId)}` : ''}
        </p>
        {league.draft.status === 'live' && (
          <p className="playoff-live">Drafting now: pick {league.draft.picks.length + 1} of {league.totalPicks}, {teamName(league.onClock)} is up</p>
        )}
      </section>

      <div className="rank-segmented playoff-tabs" role="tablist" aria-label="Playoff league sections">
        {tabs.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={current === key} className={current === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {error && <p className="playoff-error" role="alert">{error}</p>}
      {notice && <p className="playoff-notice" role="status">{notice}</p>}

      {!league.myTeamId && league.draft.status !== 'done' && league.teams.some((t) => !t.ownerId) && <ClaimTeam {...props} />}

      {current === 'standings' && <Standings {...props} />}
      {current === 'draft' && <DraftRoom {...props} />}
      {current === 'rosters' && <Rosters {...props} />}
      {current === 'challenges' && <Challenges {...props} />}
      {current === 'bowls' && <Bowls {...props} />}
      {current === 'pay' && <BuyIn {...props} />}
      {current === 'setup' && <Setup {...props} reload={load} />}
    </div>
  );
}

function ClaimTeam({ league, act }) {
  const [teamId, setTeamId] = useState('');
  const open = league.teams.filter((t) => !t.ownerId);
  return (
    <section className="playoff-card playoff-claim">
      <p>Are you in this league? Pick your team so you can make your own picks{showMoney() ? ' and mark your buy-in paid' : ''}.</p>
      <div className="playoff-row">
        <select value={teamId} onChange={(e) => setTeamId(e.target.value)} aria-label="Your team">
          <option value="">Choose your team</option>
          {open.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button type="button" className="playoff-primary" disabled={!teamId} onClick={() => act('claim', { teamId }, 'That team is yours.')}>This is me</button>
      </div>
    </section>
  );
}

// ---- Standings -----------------------------------------------------------------

function Standings({ league, act }) {
  const s = league.settings;
  const payout = (place) => (showMoney() && s.payouts[place - 1] ? money(s.payouts[place - 1]) : '');
  if (!league.draft.picks.length) return <section className="playoff-card"><p className="playoff-muted">Standings show up once the draft starts.</p></section>;
  return (
    <section className="playoff-card">
      <div className="playoff-head">
        <h2>Standings</h2>
        <span className="playoff-muted">
          {league.pointsUpdatedAt ? `Points updated ${new Date(league.pointsUpdatedAt).toLocaleString()}` : 'Points fill in once playoff games are played.'}
          {league.isCommissioner && league.draft.status === 'done' && <> · <button type="button" className="playoff-link" onClick={() => act('refresh', {}, 'Points updated.')}>Update now</button></>}
        </span>
      </div>
      <div className="rank-table-wrap">
        <table className="rank-table playoff-table">
          <thead>
            <tr><th>#</th><th>Team</th>{ROUNDS.map((r) => <th key={r} className="num" title={ROUND_NAMES[r]}>{r}</th>)}<th className="num">Total</th><th className="num" title="Players whose NFL team is still alive">Alive</th></tr>
          </thead>
          <tbody>
            {league.standings.map((row) => (
              <tr key={row.teamId} className={row.teamId === league.myTeamId ? 'mine' : ''}>
                <td className="rank-num"><strong>{row.place}</strong></td>
                <td>{row.name}{payout(row.place) && <span className="playoff-chip">{payout(row.place)}</span>}</td>
                {ROUNDS.map((r) => <td key={r} className="num">{row.byRound[r] || '–'}</td>)}
                <td className="num"><strong>{row.total}</strong></td>
                <td className="num">{row.alive}/{league.settings.slots.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {league.eliminated.length > 0 && <p className="playoff-muted">Eliminated: {league.eliminated.join(', ')}</p>}
      {league.isCommissioner && <Eliminated league={league} act={act} />}
    </section>
  );
}

function Eliminated({ league, act }) {
  const teams = league.settings.playoffTeams.map((t) => t.team);
  if (!teams.length) return null;
  const toggle = (team) => {
    const next = league.eliminated.includes(team) ? league.eliminated.filter((t) => t !== team) : [...league.eliminated, team];
    act('eliminated', { teams: next });
  };
  return (
    <div className="playoff-sub">
      <h3>Knocked out (organizer)</h3>
      <p className="playoff-muted">Tap an NFL team when it loses. Its players get greyed out; their points so far still count.</p>
      <div className="playoff-chips">
        {teams.map((t) => (
          <button key={t} type="button" className={`playoff-toggle ${league.eliminated.includes(t) ? 'is-out' : ''}`} onClick={() => toggle(t)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

// ---- Draft ---------------------------------------------------------------------

function DraftRoom({ league, act, teamName }) {
  const [players, setPlayers] = useState([]);
  const [pos, setPos] = useState('ALL');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState({ name: '', position: 'QB', team: '' });
  const { draft, settings } = league;
  const pickCount = draft.picks.length;

  useEffect(() => {
    if (draft.status === 'setup' && !settings.playoffTeams.length) return;
    axios.get(api(`/${league.id}/players`)).then((r) => setPlayers(r.data)).catch(() => {});
  }, [league.id, pickCount, draft.status, settings.playoffTeams.length]);

  const canPick = draft.status === 'live' && (league.isCommissioner || league.onClock === league.myTeamId);
  const shown = useMemo(() => players
    .filter((p) => pos === 'ALL' || p.position === pos)
    .filter((p) => !query || `${p.name} ${p.team}`.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 150), [players, pos, query]);

  const pick = async (body) => {
    setBusy(true);
    await act('pick', body);
    setBusy(false);
  };

  const order = draft.order;
  const rounds = settings.slots.length;
  const cell = (round, team) => draft.picks.find((p) => p.round === round && p.teamId === team);

  return (
    <>
      {draft.status === 'setup' && (
        <section className="playoff-card">
          <h2>Draft hasn't started</h2>
          <p className="playoff-muted">{settings.draftAt ? `Planned for ${settings.draftAt}. ` : ''}{rounds}-round snake draft, one player for each spot: {settings.slots.join(', ')}. Only players on NFL playoff teams.</p>
          {order.length > 0 && <ol className="playoff-order">{order.map((id) => <li key={id}>{teamName(id)}</li>)}</ol>}
        </section>
      )}

      {draft.status === 'live' && (
        <section className="playoff-card playoff-clock">
          <div>
            <p className="section-kicker">On the clock · round {Math.floor(pickCount / Math.max(1, order.length)) + 1}, pick {pickCount + 1}</p>
            <h2>{teamName(league.onClock)}{league.onClock === league.myTeamId ? ' (you)' : ''}</h2>
            <p className="playoff-muted">Needs: {openSlots(league, league.onClock).join(', ') || 'nothing'}</p>
          </div>
          {league.isCommissioner && pickCount > 0 && (
            <button type="button" onClick={() => act('undo', {}, 'Last pick undone.')}>Undo last pick</button>
          )}
        </section>
      )}

      {draft.status === 'live' && (
        <section className="playoff-card">
          <div className="playoff-head">
            <h2>Available players</h2>
            {!canPick && <span className="playoff-muted">You can pick when your team is up{league.myTeamId ? '' : ' (pick your team first)'}.</span>}
          </div>
          <div className="playoff-row playoff-filters">
            <div className="rank-segmented" role="tablist" aria-label="Position">
              {POSITIONS.map((p) => <button key={p} type="button" className={pos === p ? 'active' : ''} onClick={() => setPos(p)}>{p}</button>)}
            </div>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search player or team" aria-label="Search players" />
          </div>
          <p className="playoff-muted">1 seeds have a bye on Wild Card weekend (marked BYE).</p>
          <ul className="playoff-players">
            {shown.map((p) => (
              <li key={p.id}>
                <span className={`playoff-pos pos-${p.position.toLowerCase()}`}>{p.position}</span>
                <span className="playoff-pname">{p.name} <small>{p.team}{p.bye ? ' · BYE' : ''}</small></span>
                <button type="button" disabled={!canPick || busy} onClick={() => pick({ playerId: p.id })}>Draft</button>
              </li>
            ))}
            {!shown.length && <li className="playoff-muted">No players match.</li>}
          </ul>
          {league.isCommissioner && (
            <details className="playoff-sub">
              <summary>Player not on the list?</summary>
              <div className="playoff-row">
                <input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="Name" aria-label="Player name" />
                <select value={custom.position} onChange={(e) => setCustom({ ...custom, position: e.target.value })} aria-label="Position">
                  {POSITIONS.slice(1).map((p) => <option key={p}>{p}</option>)}
                </select>
                <select value={custom.team} onChange={(e) => setCustom({ ...custom, team: e.target.value })} aria-label="NFL team">
                  <option value="">Team</option>
                  {settings.playoffTeams.map((t) => <option key={t.team}>{t.team}</option>)}
                </select>
                <button type="button" disabled={!canPick || busy || !custom.name || !custom.team} onClick={async () => { await pick({ custom }); setCustom({ name: '', position: 'QB', team: '' }); }}>Draft</button>
              </div>
              <p className="playoff-muted">Points for added players are entered by hand on the Rosters tab.</p>
            </details>
          )}
        </section>
      )}

      {draft.status === 'done' && <section className="playoff-card"><h2>Draft complete</h2><p className="playoff-muted">All {draft.picks.length} picks are in.{showMoney() && league.settings.venmo ? ' Buy-ins go to the organizer on the Buy-in tab.' : ''}</p></section>}

      {order.length > 0 && draft.status !== 'setup' && (
        <section className="playoff-card">
          <h2>Draft board</h2>
          <div className="playoff-board-wrap">
            <table className="playoff-board">
              <thead><tr><th>Rd</th>{order.map((id) => <th key={id}>{teamName(id)}</th>)}</tr></thead>
              <tbody>
                {Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
                  <tr key={round}>
                    <td className="playoff-muted">{round}</td>
                    {order.map((id) => {
                      const p = cell(round, id);
                      return (
                        <td key={id} className={p ? `has-pick pos-${p.player.position.toLowerCase()}` : ''}>
                          {p ? <><strong>{p.player.name}</strong><small>{p.player.position} · {p.player.team}</small></> : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function openSlots(league, teamId) {
  const left = [...league.settings.slots];
  league.draft.picks.filter((p) => p.teamId === teamId).forEach((p) => { const i = left.indexOf(p.slot); if (i >= 0) left.splice(i, 1); });
  return left;
}

// ---- Rosters -------------------------------------------------------------------

function Rosters({ league, act }) {
  const [editing, setEditing] = useState(false);
  const pts = (id, r) => {
    const manual = league.manualPoints[id]?.[r];
    if (typeof manual === 'number') return manual;
    const auto = league.points[id]?.[r];
    return typeof auto === 'number' ? auto : null;
  };
  const order = league.draft.order.length ? league.draft.order : league.teams.map((t) => t.id);
  return (
    <>
      {league.isCommissioner && league.draft.picks.length > 0 && (
        <div className="playoff-row playoff-right">
          <button type="button" onClick={() => setEditing(!editing)}>{editing ? 'Done fixing points' : 'Fix points by hand'}</button>
        </div>
      )}
      <div className="playoff-rosters">
        {order.map((teamId) => {
          const team = league.teams.find((t) => t.id === teamId);
          if (!team) return null;
          const picks = league.draft.picks.filter((p) => p.teamId === teamId);
          const row = league.standings.find((s) => s.teamId === teamId);
          return (
            <section key={teamId} className={`playoff-card playoff-roster ${teamId === league.myTeamId ? 'mine' : ''}`}>
              <div className="playoff-head">
                <h3>{team.name}</h3>
                <strong>{row?.total ?? 0} pts</strong>
              </div>
              <p className="playoff-muted">{team.ownerName ? `Signed in: ${team.ownerName}` : 'Not claimed yet'}{team.bowl ? ` · ${team.bowl}` : ''}</p>
              <table className="playoff-roster-table">
                <thead><tr><th>Spot</th><th>Player</th>{ROUNDS.map((r) => <th key={r} className="num">{r}</th>)}</tr></thead>
                <tbody>
                  {league.settings.slots.map((slot, i) => {
                    const sameBefore = league.settings.slots.slice(0, i).filter((s) => s === slot).length;
                    const p = picks.filter((x) => x.slot === slot)[sameBefore];
                    const out = p && league.eliminated.includes(p.player.team);
                    return (
                      <tr key={i} className={out ? 'is-out' : ''}>
                        <td className="playoff-slot">{slot}</td>
                        <td>{p ? <>{p.player.name} <small>{p.player.position} · {p.player.team}</small></> : <span className="playoff-muted">–</span>}</td>
                        {ROUNDS.map((r) => (
                          <td key={r} className="num">
                            {p && editing ? (
                              <input className="playoff-pts-input" type="number" step="0.1" defaultValue={league.manualPoints[p.player.id]?.[r] ?? ''} placeholder={String(league.points[p.player.id]?.[r] ?? '')}
                                aria-label={`${p.player.name} ${ROUND_NAMES[r]} points`}
                                onBlur={(e) => act('points', { playerId: p.player.id, round: r, points: e.target.value === '' ? null : Number(e.target.value) })} />
                            ) : (p && pts(p.player.id, r) != null ? pts(p.player.id, r) : '–')}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
      {editing && <p className="playoff-muted">A number you type wins over the automatic one. Clear the box to go back to automatic.</p>}
    </>
  );
}

// ---- Challenges ----------------------------------------------------------------

function Challenges({ league, act, teamName }) {
  const s = league.settings;
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const [guess, setGuess] = useState({ winner: myTeam?.prediction?.winner || '', winnerScore: myTeam?.prediction?.winnerScore ?? '', loserScore: myTeam?.prediction?.loserScore ?? '' });
  const [final, setFinal] = useState({ winner: league.finalScore?.winner || '', winnerScore: league.finalScore?.winnerScore ?? '', loserScore: league.finalScore?.loserScore ?? '' });
  const playoffTeams = s.playoffTeams.map((t) => t.team);

  const setWinners = (key, winners) => act('challenge', { key, winners });

  return (
    <>
      {ROUNDS.map((round) => {
        const list = s.challenges.filter((c) => c.round === round);
        if (!list.length) return null;
        return (
          <section key={round} className="playoff-card">
            <h2>{ROUND_NAMES[round]}</h2>
            {list.map((c) => {
              const winners = league.challenges[c.key]?.winners || [];
              const tip = league.suggestions[c.key];
              return (
                <div key={c.key} className="playoff-challenge">
                  <div className="playoff-head">
                    <strong>{c.title}</strong>
                    {showMoney() && <span className="playoff-chip">{money(s.challengePrize)}{winners.length > 1 ? ' split' : ''}</span>}
                  </div>
                  <p>{winners.length ? `Winner: ${winners.map(teamName).join(' and ')}` : <span className="playoff-muted">No winner yet</span>}</p>
                  {tip && <p className="playoff-muted">From the stats: {tip.teamIds.map(teamName).join(' and ')} ({tip.why})</p>}
                  {league.isCommissioner && (
                    <div className="playoff-chips">
                      {tip && !sameSet(tip.teamIds, winners) && <button type="button" className="playoff-primary" onClick={() => setWinners(c.key, tip.teamIds)}>Use that</button>}
                      {league.teams.map((t) => (
                        <button key={t.id} type="button" className={`playoff-toggle ${winners.includes(t.id) ? 'is-on' : ''}`}
                          onClick={() => setWinners(c.key, winners.includes(t.id) ? winners.filter((x) => x !== t.id) : [...winners, t.id])}>{t.name}</button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}

      <section className="playoff-card">
        <h2>Super Bowl score guesses</h2>
        {myTeam && !league.finalScore && (
          <form className="playoff-row" onSubmit={(e) => { e.preventDefault(); act('prediction', { teamId: myTeam.id, ...guess }, 'Guess saved.'); }}>
            <select value={guess.winner} onChange={(e) => setGuess({ ...guess, winner: e.target.value })} aria-label="Winner">
              <option value="">Winner</option>
              {playoffTeams.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input type="number" min="0" value={guess.winnerScore} onChange={(e) => setGuess({ ...guess, winnerScore: e.target.value })} placeholder="Winner score" aria-label="Winner score" />
            <input type="number" min="0" value={guess.loserScore} onChange={(e) => setGuess({ ...guess, loserScore: e.target.value })} placeholder="Loser score" aria-label="Loser score" />
            <button type="submit">Save my guess</button>
          </form>
        )}
        <ul className="playoff-plain">
          {league.teams.filter((t) => t.prediction).map((t) => (
            <li key={t.id}>{t.name}: {t.prediction.winner} {t.prediction.winnerScore}-{t.prediction.loserScore}</li>
          ))}
          {!league.teams.some((t) => t.prediction) && <li className="playoff-muted">No guesses yet.</li>}
        </ul>
        {league.finalScore && <p><strong>Final: {league.finalScore.winner} won {league.finalScore.winnerScore}-{league.finalScore.loserScore}</strong></p>}
        {league.isCommissioner && (
          <form className="playoff-row playoff-sub" onSubmit={(e) => { e.preventDefault(); act('final', final, 'Final score saved.'); }}>
            <span className="playoff-muted">Final score (organizer):</span>
            <select value={final.winner} onChange={(e) => setFinal({ ...final, winner: e.target.value })} aria-label="Super Bowl winner">
              <option value="">Winner</option>
              {playoffTeams.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input type="number" min="0" value={final.winnerScore} onChange={(e) => setFinal({ ...final, winnerScore: e.target.value })} placeholder="Winner" aria-label="Winner final score" />
            <input type="number" min="0" value={final.loserScore} onChange={(e) => setFinal({ ...final, loserScore: e.target.value })} placeholder="Loser" aria-label="Loser final score" />
            <button type="submit">Save</button>
          </form>
        )}
      </section>
    </>
  );
}

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// ---- Bowl games (draft order) ------------------------------------------------

function Bowls({ league, act, teamName }) {
  const s = league.settings;
  const offers = league.bowlOffers || [];
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const [target, setTarget] = useState('');
  const [list, setList] = useState((s.bowls || []).join('\n'));
  const [swap, setSwap] = useState({ a: '', b: '' });
  const open = league.draft.status === 'setup' && s.bowlTradesOpen !== false;
  const assigned = league.teams.some((t) => t.bowl);
  const sorted = [...league.teams].sort((a, b) => (b.bowlPoints ?? -1) - (a.bowlPoints ?? -1) || (b.bowlHigh ?? -1) - (a.bowlHigh ?? -1));
  const draw = () => {
    if (assigned && !window.confirm('Draw new bowl games for every team? This replaces the current ones and any trades.')) return;
    act('bowls/random', {}, 'Bowl games drawn.');
  };
  return (
    <>
      <section className="playoff-card">
        <div className="playoff-head">
          <h2>Bowl games</h2>
          <span className="playoff-muted">{open ? 'Trades open' : 'Trades closed'}</span>
        </div>
        <p className="playoff-muted">Each team gets one bowl game. The highest total score picks first; ties go to the higher single-team score, then total offense. Bowl games can be traded before the games start.</p>
        {!assigned && <p className="playoff-muted">No bowl games handed out yet.</p>}
        {assigned && (
          <div className="rank-table-wrap">
            <table className="rank-table playoff-table">
              <thead><tr><th>Team</th><th>Bowl game</th><th className="num">Total</th><th className="num">High</th></tr></thead>
              <tbody>
                {sorted.map((t) => (
                  <tr key={t.id} className={t.id === league.myTeamId ? 'mine' : ''}>
                    <td>{t.name}</td>
                    <td>{t.bowl || '–'}{t.bowlDrawn && <small className="playoff-muted"> (traded for {t.bowlDrawn})</small>}</td>
                    <td className="num">{t.bowlPoints ?? '–'}</td>
                    <td className="num">{t.bowlHigh ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {league.isCommissioner && <p className="playoff-muted">Enter each game's scores under Setup, Fantasy teams, then use "Order by bowl scores".</p>}
      </section>

      {(offers.length > 0 || (myTeam && open && assigned)) && (
        <section className="playoff-card">
          <h2>Bowl trades</h2>
          {myTeam && open && assigned && (
            <div className="playoff-row">
              <span>Trade my {myTeam.bowl || 'bowl'} with</span>
              <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Team to trade with">
                <option value="">choose a team</option>
                {league.teams.filter((t) => t.id !== myTeam.id && t.bowl).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.bowl})</option>)}
              </select>
              <button type="button" className="playoff-primary" disabled={!target} onClick={async () => { if (await act('bowls/offer', { toTeamId: target }, 'Trade offered.')) setTarget(''); }}>Offer trade</button>
            </div>
          )}
          <ul className="playoff-paylist">
            {offers.map((o) => {
              const from = league.teams.find((t) => t.id === o.fromTeam);
              const to = league.teams.find((t) => t.id === o.toTeam);
              const forMe = to?.id === league.myTeamId;
              const mine = from?.id === league.myTeamId;
              return (
                <li key={o.id}>
                  <span>{teamName(o.fromTeam)} ({from?.bowl}) offers to trade with {teamName(o.toTeam)} ({to?.bowl})</span>
                  {(forMe || league.isCommissioner) && <button type="button" className="playoff-primary" onClick={() => act('bowls/answer', { offerId: o.id, accept: true }, 'Bowl games traded.')}>Accept</button>}
                  {(forMe || mine || league.isCommissioner) && <button type="button" onClick={() => act('bowls/answer', { offerId: o.id, accept: false })}>{mine ? 'Cancel' : 'No thanks'}</button>}
                </li>
              );
            })}
            {!offers.length && <li className="playoff-muted">No open trade offers.</li>}
          </ul>
        </section>
      )}

      {league.isCommissioner && (
        <section className="playoff-card">
          <h2>Organizer</h2>
          {league.draft.status === 'setup' && (
            <>
              <label className="playoff-block">Bowl games to draw from (one per line; you need at least one per team)
                <textarea rows={6} value={list} onChange={(e) => setList(e.target.value)} />
              </label>
              <div className="playoff-row">
                <button type="button" onClick={() => act('settings', { bowls: list.split('\n').map((b) => b.trim()).filter(Boolean) }, 'Bowl list saved.')}>Save bowl list</button>
                <button type="button" className="playoff-primary" disabled={!league.teams.length} onClick={draw}>Randomly assign bowl games</button>
                <button type="button" onClick={() => act('settings', { bowlTradesOpen: !open }, open ? 'Trades closed.' : 'Trades open.')}>{open ? 'Close trades' : 'Open trades'}</button>
              </div>
              <div className="playoff-row">
                <span>Swap two teams' bowls:</span>
                {['a', 'b'].map((k) => (
                  <select key={k} value={swap[k]} onChange={(e) => setSwap({ ...swap, [k]: e.target.value })} aria-label="Team">
                    <option value="">team</option>
                    {league.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                ))}
                <button type="button" disabled={!swap.a || !swap.b || swap.a === swap.b} onClick={async () => { if (await act('bowls/swap', swap, 'Swapped.')) setSwap({ a: '', b: '' }); }}>Swap</button>
              </div>
            </>
          )}
          {league.draft.status !== 'setup' && <p className="playoff-muted">Bowl games are locked now that the draft has started.</p>}
        </section>
      )}
    </>
  );
}

// ---- Buy-in (website only) -----------------------------------------------------

function BuyIn({ league, act }) {
  const s = league.settings;
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const confirmed = league.teams.filter((t) => t.paid === 'yes').length;
  const pot = s.buyIn * league.teams.length;
  const note = `${league.name} buy-in${myTeam ? ` - ${myTeam.name}` : ''}`;
  const status = (t) => (t.paid === 'yes' ? 'Paid' : t.paid === 'marked' ? 'Says paid' : 'Not paid');
  return (
    <>
      <section className="playoff-card playoff-pay">
        <h2>Buy-in: {money(s.buyIn)}</h2>
        <p className="playoff-muted">
          Pot {money(pot)} · {confirmed} of {league.teams.length} paid
          {s.payouts.length ? ` · Payouts: ${s.payouts.map((p, i) => `${i + 1}${['st', 'nd', 'rd'][i] || 'th'} ${money(p)}`).join(', ')}` : ''}
          {s.challenges.length ? ` · Weekly challenges ${money(s.challengePrize)} each` : ''}
        </p>
        {s.venmo ? (
          <a className="playoff-venmo" href={venmoLink(s.venmo, s.buyIn, note)} target="_blank" rel="noopener noreferrer">Pay @{s.venmo} on Venmo</a>
        ) : (
          <p className="playoff-muted">The organizer hasn't added a Venmo name yet.</p>
        )}
        {myTeam && myTeam.paid === 'no' && <button type="button" onClick={() => act('paid', { teamId: myTeam.id, status: 'marked' }, 'Marked. The organizer will confirm.')}>I paid</button>}
        {myTeam && myTeam.paid === 'marked' && <p>You said you paid. Waiting for the organizer to confirm. <button type="button" className="playoff-link" onClick={() => act('paid', { teamId: myTeam.id, status: 'no' })}>Undo</button></p>}
        {myTeam && myTeam.paid === 'yes' && <p className="playoff-paid">The organizer got your buy-in.</p>}
        <p className="playoff-muted">Venmo opens with the amount and note filled in. Payments go straight to the organizer; Hood League never touches the money.</p>
      </section>

      <section className="playoff-card">
        <h2>Who's paid</h2>
        <ul className="playoff-paylist">
          {league.teams.map((t) => (
            <li key={t.id}>
              <span>{t.name}{t.ownerName ? <small> · {t.ownerName}</small> : ''}</span>
              <span className={`playoff-status is-${t.paid}`}>{status(t)}</span>
              {league.isCommissioner && (
                t.paid === 'yes'
                  ? <button type="button" onClick={() => act('paid', { teamId: t.id, status: 'no' })}>Undo</button>
                  : <button type="button" className="playoff-primary" onClick={() => act('paid', { teamId: t.id, status: 'yes' })}>Got it</button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// ---- Setup (organizer) ---------------------------------------------------------

function Setup({ league, act }) {
  const navigate = useNavigate();
  const s = league.settings;
  const [basics, setBasics] = useState({
    name: league.name, season: league.season, draftAt: s.draftAt, scoring: s.scoring, venmo: s.venmo,
    buyIn: s.buyIn, payouts: s.payouts.join(', '), challengePrize: s.challengePrize, notes: s.notes,
  });
  const seeded = (conf) => Array.from({ length: 7 }, (_, i) => s.playoffTeams.find((t) => t.conf === conf && t.seed === i + 1)?.team || '');
  const [afc, setAfc] = useState(seeded('AFC'));
  const [nfc, setNfc] = useState(seeded('NFC'));
  const [teams, setTeams] = useState(league.teams.map((t) => ({ id: t.id, name: t.name, bowl: t.bowl, bowlPoints: t.bowlPoints ?? '', bowlHigh: t.bowlHigh ?? '', ownerName: t.ownerName, ownerId: t.ownerId })));
  const [weeks, setWeeks] = useState(s.sleeperWeeks);
  const [copied, setCopied] = useState(false);
  const started = league.draft.status !== 'setup';
  const link = `${siteOrigin()}/playoffs/${league.id}`;

  // Keep the team rows in step when the saved league changes (after a save, say).
  useEffect(() => {
    setTeams(league.teams.map((t) => ({ id: t.id, name: t.name, bowl: t.bowl, bowlPoints: t.bowlPoints ?? '', bowlHigh: t.bowlHigh ?? '', ownerName: t.ownerName, ownerId: t.ownerId })));
  }, [league.teams]);

  const saveBasics = (e) => {
    e.preventDefault();
    const body = {
      name: basics.name, season: Number(basics.season), draftAt: basics.draftAt, scoring: basics.scoring, notes: basics.notes,
      ...(showMoney() ? {
        venmo: basics.venmo, buyIn: Number(basics.buyIn) || 0, challengePrize: Number(basics.challengePrize) || 0,
        payouts: basics.payouts.split(/[,\s]+/).filter(Boolean).map((x) => Number(x.replace(/\$/g, ''))),
      } : {}),
    };
    act('settings', body, 'League saved.');
  };
  const saveNfl = () => {
    const list = [
      ...afc.map((team, i) => team && { team, seed: i + 1, conf: 'AFC' }),
      ...nfc.map((team, i) => team && { team, seed: i + 1, conf: 'NFC' }),
    ].filter(Boolean);
    act('settings', { playoffTeams: list, sleeperWeeks: Object.fromEntries(ROUNDS.map((r) => [r, Number(weeks[r]) || 1])) }, 'Playoff teams saved.');
  };
  const saveTeams = () => act('teams', { teams: teams.filter((t) => t.name.trim()).map(({ ownerName, ownerId, ...t }) => t) }, 'Teams saved.');
  const move = (i, d) => {
    const order = [...league.draft.order];
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    act('order', { order });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { /* shown below */ }
  };
  const seedPicker = (conf, list, setList) => (
    <div>
      <h3>{conf}</h3>
      {list.map((team, i) => (
        <label key={i} className="playoff-seed">
          <span>{i + 1}{i === 0 ? ' (bye)' : ''}</span>
          <select value={team} disabled={started} onChange={(e) => { const next = [...list]; next[i] = e.target.value; setList(next); }}>
            <option value="">–</option>
            {(conf === 'AFC' ? AFC : NFC).map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      ))}
    </div>
  );

  return (
    <>
      <section className="playoff-card">
        <h2>Share with the league</h2>
        <p className="playoff-muted">Anyone who signs in with this link can follow the league and claim their team.</p>
        <div className="playoff-row">
          <input readOnly value={link} aria-label="League link" onFocus={(e) => e.target.select()} />
          <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
        </div>
      </section>

      <form className="playoff-card" onSubmit={saveBasics}>
        <h2>1. League</h2>
        <div className="playoff-grid">
          <label>League name<input value={basics.name} onChange={(e) => setBasics({ ...basics, name: e.target.value })} maxLength={80} /></label>
          <label>NFL season<input type="number" value={basics.season} onChange={(e) => setBasics({ ...basics, season: e.target.value })} /></label>
          <label>Draft date and time<input value={basics.draftAt} onChange={(e) => setBasics({ ...basics, draftAt: e.target.value })} placeholder="Thu Jan 8, 6 pm" /></label>
          <label>Scoring<select value={basics.scoring} onChange={(e) => setBasics({ ...basics, scoring: e.target.value })}>
            <option value="half">Half PPR</option><option value="ppr">PPR</option><option value="std">Standard (no PPR)</option>
          </select></label>
          {showMoney() && <>
            <label>Your Venmo username<input value={basics.venmo} onChange={(e) => setBasics({ ...basics, venmo: e.target.value })} placeholder="@your-venmo" /></label>
            <label>Buy-in ($)<input type="number" min="0" value={basics.buyIn} onChange={(e) => setBasics({ ...basics, buyIn: e.target.value })} /></label>
            <label>Payouts, 1st 2nd 3rd ($)<input value={basics.payouts} onChange={(e) => setBasics({ ...basics, payouts: e.target.value })} placeholder="250, 60, 30" /></label>
            <label>Each weekly challenge ($)<input type="number" min="0" value={basics.challengePrize} onChange={(e) => setBasics({ ...basics, challengePrize: e.target.value })} /></label>
          </>}
        </div>
        <label className="playoff-block">League notes (rules, house rules)<textarea rows={3} value={basics.notes} onChange={(e) => setBasics({ ...basics, notes: e.target.value })} /></label>
        <p className="playoff-muted">Roster: {s.slots.join(', ')} (FLX = RB, WR or TE).</p>
        <button type="submit" className="playoff-primary">Save league</button>
      </form>

      <section className="playoff-card">
        <h2>2. NFL playoff teams</h2>
        <p className="playoff-muted">Only players on these teams can be drafted. Each 1 seed sits out Wild Card weekend.</p>
        <div className="playoff-two">{seedPicker('AFC', afc, setAfc)}{seedPicker('NFC', nfc, setNfc)}</div>
        <details className="playoff-sub">
          <summary>Stats weeks (advanced)</summary>
          <p className="playoff-muted">Points come from Sleeper's playoff stats. These are Sleeper's playoff week numbers for each round; leave them unless points land in the wrong round.</p>
          <div className="playoff-row">
            {ROUNDS.map((r) => (
              <label key={r} className="playoff-seed"><span>{r}</span><input type="number" min="1" max="6" value={weeks[r]} onChange={(e) => setWeeks({ ...weeks, [r]: e.target.value })} /></label>
            ))}
          </div>
        </details>
        <button type="button" className="playoff-primary" onClick={saveNfl}>Save playoff teams</button>
      </section>

      <section className="playoff-card">
        <h2>3. Fantasy teams</h2>
        <p className="playoff-muted">Add everyone in the league. Their bowl game decides the draft order (highest total points picks first; ties go to the higher single-team score).</p>
        <div className="playoff-team-rows">
          {teams.map((t, i) => (
            <div key={t.id || `new-${i}`} className="playoff-team-row">
              <input value={t.name} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Team / person" aria-label="Team name" />
              <input value={t.bowl} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, bowl: e.target.value } : x)))} placeholder="Bowl game" aria-label="Bowl game" />
              <input type="number" value={t.bowlPoints} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, bowlPoints: e.target.value } : x)))} placeholder="Total pts" aria-label="Bowl total points" />
              <input type="number" value={t.bowlHigh} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, bowlHigh: e.target.value } : x)))} placeholder="High score" aria-label="Bowl high team score" />
              <span className="playoff-muted playoff-owner">
                {t.ownerName || 'Unclaimed'}
                {t.ownerId && <button type="button" className="playoff-link" onClick={() => act('unclaim', { teamId: t.id })}>Remove</button>}
              </span>
              {!started && <button type="button" aria-label={`Delete ${t.name || 'team'}`} onClick={() => setTeams(teams.filter((_, j) => j !== i))}>✕</button>}
            </div>
          ))}
        </div>
        <div className="playoff-row">
          {!started && <button type="button" onClick={() => setTeams([...teams, { name: '', bowl: '', bowlPoints: '', bowlHigh: '' }])}>Add team</button>}
          <button type="button" className="playoff-primary" onClick={saveTeams}>Save teams</button>
        </div>
      </section>

      <section className="playoff-card">
        <h2>4. Draft order</h2>
        {!started && (
          <div className="playoff-row">
            <button type="button" onClick={() => act('order', { mode: 'bowl' }, 'Ordered by bowl scores.')}>Order by bowl scores</button>
            <button type="button" onClick={() => act('order', { mode: 'random' }, 'Shuffled.')}>Random</button>
          </div>
        )}
        <ol className="playoff-order">
          {league.draft.order.map((id, i) => {
            const t = league.teams.find((x) => x.id === id);
            return (
              <li key={id}>
                <span>{t?.name}{t?.bowl ? <small> · {t.bowl}{t.bowlPoints != null ? ` ${t.bowlPoints} pts` : ''}{t.bowlHigh != null ? ` (high ${t.bowlHigh})` : ''}</small> : ''}</span>
                {!started && <span><button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button> <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === league.draft.order.length - 1}>↓</button></span>}
              </li>
            );
          })}
        </ol>
        {!started && <button type="button" className="playoff-primary" onClick={() => act('start', {}, 'The draft is on.')}>Start the draft</button>}
        {started && <p className="playoff-muted">The draft {league.draft.status === 'live' ? 'is running' : 'is done'}. Run it from the Draft tab: you can pick for any team, and members can pick for their own team when it's up.</p>}
      </section>

      <section className="playoff-card playoff-danger">
        <h2>Start over</h2>
        {started && <button type="button" onClick={() => { if (window.confirm('Clear every pick and go back to setup?')) act('reset', {}, 'Draft cleared.'); }}>Clear the draft</button>}
        <button type="button" onClick={async () => {
          if (!window.confirm(`Delete ${league.name} for everyone?`)) return;
          try { await axios.delete(api(`/${league.id}`)); navigate('/playoffs'); } catch (e) { alert(errText(e)); }
        }}>Delete league</button>
      </section>
    </>
  );
}

export default PlayoffsHome;
