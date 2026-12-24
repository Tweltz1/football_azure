// Once the last game is final: a shirt for the league's champion and one for last place, made to order on
// weltzcraft.com. A real product people wear, so it's bought on the website with a card, not through Apple.
import React from 'react';
import './ChampionGear.css';

const SHOP = 'https://weltzcraft.com/showdown/gear';

export const gearLink = (league, design, team) => `${SHOP}?${new URLSearchParams({ design, team, league: league.name, year: String(Number(league.season) + 1) })}`;

/** First and last in the final standings, or null while the season is still going (or nobody has points). */
export function finalPlaces(league) {
  const rows = league.standings || [];
  if (league.draft?.status !== 'done' || !league.roundsFinal?.SB || rows.length < 2) return null;
  const top = rows[0], bottom = rows[rows.length - 1];
  if (!(top.total > bottom.total)) return null;
  return { champs: rows.filter((r) => r.total === top.total).slice(0, 3), last: rows.filter((r) => r.total === bottom.total).slice(-3) };
}

export default function ChampionGear({ league }) {
  const places = finalPlaces(league);
  if (!places) return null;
  const link = (row, design, label) => (
    <a key={row.teamId} className="gear-link" href={gearLink(league, design, row.name)} target="_blank" rel="noopener noreferrer">
      <strong>{row.name}</strong><span>{label}</span>
    </a>
  );
  return (
    <section className="playoff-card champion-gear">
      <h2>Wear the result</h2>
      <p className="playoff-muted">Shirts and hoodies with the team name on them, shipped from weltzcraft.com.</p>
      {places.champs.map((r) => link(r, 'champ', 'Champion shirt'))}
      {places.last.map((r) => link(r, 'last', 'Last place shirt'))}
    </section>
  );
}
