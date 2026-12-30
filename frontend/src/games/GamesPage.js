import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SoundToggle from '../components/SoundToggle';
import { signIn } from '../AuthContext';
import { CREW } from '../data/crew';
import { GAME_KINDS, GAMES } from './sim.generated';
import GamePlayer from './GamePlayer';
import Leaderboards from './Leaderboards';
import { practiceRunner, readBests } from './gameRunners';
import './Games.css';
import { themeInfo } from '../party/season';

// The party games card follows the holiday on now (Halloween, Holiday, Valentine’s...).
const PARTY = themeInfo();

// Which crew member shows on each game's card.
export const GAME_ART = { climb: 8, shred: 9, fieldgoal: 4, penalty: 5, price: 7, nameplayer: 1 };

/** The Games tab: practice any lobby game as often as you like, and the leaderboards. */
const GamesPage = ({ guest = false }) => {
  const [params, setParams] = useSearchParams();
  const game = GAME_KINDS.includes(params.get('game')) ? params.get('game') : null;
  const [round, setRound] = useState(0);
  // A fresh runner (new random seed) for every round.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const runner = useMemo(() => (game ? practiceRunner(game, { guest }) : null), [game, round, guest]);
  const bests = readBests();

  const [recent, setRecent] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('wc.practice.recent') || '[]');
      return Array.isArray(saved) ? GAME_KINDS.filter((k) => saved.includes(k)).sort((a,b) => saved.indexOf(a) - saved.indexOf(b)).slice(0, 3) : [];
    } catch { return []; }
  });
  const pick = (kind) => {
    if (kind) {
      const next = [kind, ...recent.filter((k) => k !== kind)].slice(0, 3);
      setRecent(next);
      try { window.localStorage.setItem('wc.practice.recent', JSON.stringify(next)); } catch { /* Private browsing */ }
    }
    setParams(kind ? { game: kind } : {});
  };
  const shuffle = () => {
    const choices = GAME_KINDS.filter((k) => k !== recent[0]);
    pick(choices[Math.floor(Math.random() * choices.length)] || GAME_KINDS[0]);
  };

  return (
    <div className="games-page">
      <div className="games-header">
        <div>
          <p className="section-kicker">Draft games</p>
          <h2>Games</h2>
          <p className="games-sub">{guest && 'Playing as a guest: sign in with Google to get on the leaderboards. '}Practice here as much as you want. In the draft lobby the commissioner can put up a game for extra draft dollars, and everyone gets one official try.</p>
        </div>
        <SoundToggle />
      </div>
      {!game && GAME_KINDS.length > 0 && (
        <div className="practice-shortcuts" role="group" aria-label="Practice shortcuts">
          <button type="button" onClick={shuffle}>Pick a random game</button>
          {recent.length > 0 && <span>Recently played</span>}
          {recent.map((kind) => <button type="button" key={kind} onClick={() => pick(kind)}>{GAMES[kind].title}</button>)}
        </div>
      )}
      {game ? (
        <GamePlayer
          key={`${game}-${round}`}
          game={game}
          runner={runner}
          onDone={() => pick(null)}
          onAgain={() => setRound((n) => n + 1)}
        />
      ) : (
        <div className="games-grid">
          {/* Guests come from the Weltzcraft Games hub, which already links the party games and Hood Quest. */}
          {!guest && (
          <>
          <a href="/games-night" className="game-card is-race">
            <span className="game-card-emoji" aria-hidden="true">{PARTY.icon}</span>
            <span className="game-card-text">
              <strong>{PARTY.id === 'classic' ? 'Games Night' : `${PARTY.name} Games Night`} (party games)</strong>
              <span>Put it on the TV and up to 12 friends join on their phones and dress up. Play together or race each other in the {PARTY.quiz.title}.</span>
            </span>
          </a>
          <a href="/dnd" className="game-card is-race">
            <span className="game-card-emoji" aria-hidden="true">🐉</span>
            <span className="game-card-text">
              <strong>Hood Quest (fantasy tabletop adventure)</strong>
              <span>Host a tabletop adventure on the TV: 3D maps, an AI narrator with a human co-DM, and heroes that save to your Google account.</span>
            </span>
          </a>
          </>
          )}
          {!guest && (
          <Link to="/games/race" className="game-card is-race">
            <img src={CREW[6].art} alt="" />
            <span className="game-card-text">
              <strong>Crew Fun Run (live race)</strong>
              <span>Up to 10 phones race the crew course at once, with power-ups like Logan's Mountain Dew and Evan's Bionic Legs. Practice against bots any time.</span>
            </span>
          </Link>
          )}
          {GAME_KINDS.map((kind) => (
            <button type="button" key={kind} className="game-card" onClick={() => pick(kind)}>
              <img src={CREW[GAME_ART[kind]].art} alt="" />
              <span className="game-card-text">
                <strong>{GAMES[kind].title}</strong>
                <span>{GAMES[kind].blurb}</span>
                {bests[kind] != null && <span className="game-card-best">Your best: {bests[kind]} {GAMES[kind].unit}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
      {/* The leaderboards need an account (the server answers 401 to guests). */}
      {!game && !guest && <Leaderboards />}
      {!game && guest && (
        <section className="leaderboards" aria-label="Leaderboards">
          <div className="leaderboards-head"><h3>Leaderboards</h3></div>
          <p className="games-sub">Sign in with Google to see the leaderboards and get your scores on them.</p>
          <button type="button" onClick={() => signIn('google')}>Sign in with Google</button>
        </section>
      )}
    </div>
  );
};

export default GamesPage;
