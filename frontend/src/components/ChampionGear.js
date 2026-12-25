// Once the last game is final: the champion and last place each see their own shirt, with their team name on it, made to
// order on weltzcraft.com. A real product people wear, so it's bought on the website with a card, not through Apple.
// Everyone else finds the shop under More > Champion gear.
import React, { useState } from 'react';
import { CloseX, usePromo } from './extras/promos';
import './ChampionGear.css';

const SITE = 'https://weltzcraft.com';
const yearOf = (league) => String(Number(league.season) + 1);

// The tour shirt lists the team's points each round down the back.
const ROUNDS = ['WC', 'DIV', 'CONF', 'SB'];
const roundPoints = (row) => ROUNDS.map((r) => (row.byRound?.[r] >= 0 ? String(row.byRound[r]) : ''));

/** The shop page, opened on this team's tour shirt (it has the other designs too), or empty without a team. */
export const gearLink = (league, design, row) => `${SITE}/showdown/gear?${new URLSearchParams({
  design, league: league.name, year: yearOf(league),
  ...(row ? { team: row.name, look: 'tour', scores: roundPoints(row).join('_'), teams: String(league.standings.length) } : {}),
})}`;

/** First and last in the final standings, or null while the season is still going (or nobody has points). */
export function finalPlaces(league) {
  const rows = league.standings || [];
  if (league.draft?.status !== 'done' || !league.roundsFinal?.SB || rows.length < 2) return null;
  const top = rows[0], bottom = rows[rows.length - 1];
  if (!(top.total > bottom.total)) return null;
  return { champs: rows.filter((r) => r.total === top.total).slice(0, 3), last: rows.filter((r) => r.total === bottom.total).slice(-3) };
}

/** The shirt this person earned: { design, name, byRound }, or null. */
export function myGear(league) {
  const places = finalPlaces(league);
  if (!places || !league.myTeamId) return null;
  const mine = (rows) => rows.find((r) => r.teamId === league.myTeamId);
  const row = mine(places.champs) || mine(places.last);
  return row ? { design: mine(places.champs) ? 'champ' : 'last', name: row.name, byRound: row.byRound } : null;
}

/** More > Champion gear: opens on the champion's name once there is one. */
export const gearShop = (league) => gearLink(league, 'champ', finalPlaces(league)?.champs[0]);

// Emoji don't print; same rule and lengths as the shop page.
const tidy = (t, max) => Array.from(String(t || '').replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();
/** The shop's own drawing of the back of the tour shirt. It answers with an error for names it can't print. */
export function printUrl(league, gear) {
  const bytes = new TextEncoder().encode(JSON.stringify([gear.design, 'tee', 'black', yearOf(league), tidy(gear.name, 28), tidy(league.name, 32), 'playoff', 'tour', roundPoints(gear)]));
  return `${SITE}/api/gear/art/${btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.back.svg`;
}

export default function ChampionGear({ league }) {
  const [closed, close] = usePromo(`gear-${league.id}-${league.season}`);
  const [noPrint, setNoPrint] = useState(false);
  const gear = myGear(league);
  if (!gear || closed) return null;
  const champ = gear.design === 'champ';
  return (
    <section className="playoff-card champion-gear">
      <CloseX label="Hide this shirt for good" onClick={close} />
      {!noPrint && (
        <div className="gear-shirt">
          <img src={`${SITE}/img/gear/tee-black-blank-back.jpg`} alt="" width="1000" height="1000" onError={() => setNoPrint(true)} />
          <img className="gear-print" src={printUrl(league, gear)} alt={`Back of a black shirt with a ${champ ? 'champion' : 'last place'} print for ${gear.name}`} onError={() => setNoPrint(true)} />
        </div>
      )}
      <div>
        <h2>{champ ? 'You won. Wear it.' : 'Last place gets a shirt too'}</h2>
        <p className="playoff-muted">{noPrint ? 'A shirt or hoodie with the name you choose' : 'Your team name, on a shirt or hoodie'}, printed and shipped by Weltzcraft.</p>
        <a className="gear-button" href={gearLink(league, gear.design, gear)} target="_blank" rel="noopener noreferrer">See the shirt</a>
      </div>
    </section>
  );
}
