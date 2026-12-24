// League Pass: every season's champion on a shelf, newest first. The current season fills in after the Super Bowl;
// the organizer can add champions from before the league was here.
import React, { useState } from 'react';

export function Cup({ size = 54 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path d="M13 9H6c0 8 4 12 10 12M35 9h7c0 8-4 12-10 12" fill="none" stroke="#c99700" strokeWidth="3" />
      <path d="M12 5h24v10c0 9-5 15-12 15S12 24 12 15z" fill="#ffd43b" />
      <path d="M30 5h6v10c0 7-3 12-8 14 2-4 2-8 2-14z" fill="#f0b400" />
      <path d="M22 30h4v6h-4z" fill="#f0b400" />
      <path d="M14 36h20v7H14z" fill="#7a4a21" />
      <path d="M18 38.5h12v2H18z" fill="#ffd43b" />
    </svg>
  );
}

const seasonName = (y) => `${y}-${String(y + 1).slice(2)}`;

/** The cups themselves. extra: anything to add under one, such as a Remove button. */
export function TrophyShelf({ trophies, extra }) {
  return (
    <ul>
      {trophies.map((t) => (
        <li key={t.season}>
          <Cup />
          <strong>{t.team}</strong>
          <span>{seasonName(t.season)}{t.points ? `, ${t.points} points` : ''}</span>
          {t.last && <span>Last place: {t.last}</span>}
          {extra?.(t)}
        </li>
      ))}
    </ul>
  );
}

export default function TrophyCase({ league, act, edit = false }) {
  const trophies = league.trophies || [];
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ season: '', team: '', last: '' });
  if (!league.pass || (!trophies.length && !edit)) return null;
  const save = async (e) => {
    e.preventDefault();
    if (await act('trophies', { season: Number(form.season), team: form.team, last: form.last }, 'Added to the trophy case.')) { setForm({ season: '', team: '', last: '' }); setAdding(false); }
  };
  const remove = (t) => { if (window.confirm(`Take the ${seasonName(t.season)} champion out of the trophy case?`)) act('trophies', { season: t.season, remove: true }, 'Taken out.'); };
  return (
    <section className="playoff-card sdx-trophies">
      <h2>Trophy case</h2>
      {trophies.length > 0 ? (
        // This season's champion comes from the standings, so there is nothing to take out.
        <TrophyShelf trophies={trophies} extra={(t) => edit && !(league.seasonOver && t.season === league.season) && <button type="button" className="playoff-link" onClick={() => remove(t)}>Remove</button>} />
      ) : <p className="playoff-muted">This season's champion goes here after the Super Bowl. Add past champions now if your league goes back further.</p>}
      {edit && (adding ? (
        <form className="sdx-trophy-form" onSubmit={save}>
          <label>Season started in<input type="number" inputMode="numeric" min="1960" max={new Date().getFullYear()} value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} placeholder={String(league.season - 1)} required /></label>
          <label>Champion<input value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} maxLength={60} required /></label>
          <label>Last place, if anyone remembers<input value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} maxLength={60} /></label>
          <div className="playoff-row">
            <button type="submit" className="playoff-primary">Add champion</button>
            <button type="button" className="playoff-link" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      ) : <button type="button" onClick={() => setAdding(true)}>Add a past champion</button>)}
    </section>
  );
}
