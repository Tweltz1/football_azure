import React, { useEffect, useState } from 'react';
import Person from './Person';
import { randomLook, seasonCostume } from './look';
import { currentUser, firstName, signInWithGoogle, signOutHere } from './account';
import { homeHref, homeLabel } from '../native/gamesApp';
import AppleSignIn from './AppleSignIn';
import { themeInfo, fontsHref } from './season';
import './party.css';
import ThemeSky from './ThemeSky';

/** Games night landing: host on a TV or join on a phone, signed in with Google or as a guest. */
export default function PartyHome() {
  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [looks] = useState(() => [1, 2, 3, 4, 0].map((k) => ({ ...randomLook(), costume: seasonCostume(k) })));

  useEffect(() => {
    document.title = 'Games Night · Weltzcraft Games';
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontsHref();
    document.head.appendChild(link);
    currentUser().then((u) => { setUser(u); setChecked(true); });
    return () => link.remove();
  }, []);

  return (
    <div className="lcp lch">
      <ThemeSky />
      <a className="lch-back" href={homeHref()}>← {homeLabel()}</a>
      <p className="lch-kicker">Weltzcraft Games</p>
      <h1 className="lc-title">Games Night</h1>
      <p className="lch-sub">{themeInfo().id !== 'spooky'
        ? `${themeInfo().party} for one TV and up to 12 phones. Race the family in the ${themeInfo().quiz.title}, write the funniest answers in the ${themeInfo().mash.title}, or team up in Last Candle.`
        : 'Halloween party games for one TV and up to 12 phones. Team up in Last Candle, or race your friends in Fright Quiz.'}</p>
      <div className="lch-crew">{looks.map((l, i) => <Person key={i} look={l} pose={i === 2 ? 'wave' : 'stand'} className={`lc-bob lc-d${i % 4}`} />)}</div>
      <div className="lch-actions">
        <a className="lch-card" href="/party">
          <span className="lch-icon">📺</span>
          <b>Host on a TV</b>
          <small>Open this on the TV or a laptop. You get a room code.</small>
        </a>
        <a className="lch-card" href="/play">
          <span className="lch-icon">📱</span>
          <b>Join on your phone</b>
          <small>Type the room code from the TV and dress up your character.</small>
        </a>
      </div>
      <p className="lch-sub wg-more-ways">No TV? Try the <a href="/daily">Daily 5</a>, <a href="/pass-play">pass the phone</a>, or <a href="/my-questions">make your own questions</a>.</p>
      {checked && (
        <div className="lch-account">
          {user ? (
            <>
              <span>Signed in as <b>{firstName(user) || user.email}</b>. Your character saves to your account.</span>
              <button type="button" className="lcp-link" onClick={() => signOutHere().then(() => setUser(null))}>Sign out</button>
            </>
          ) : (
            <>
              <button type="button" className="lcp-google" onClick={() => signInWithGoogle(`${window.location.origin}/games-night`)}>
                <span className="lcp-g">G</span> Sign in with Google
              </button>
              <AppleSignIn />
              <span>or just pick a button above to play as a guest. Signing in only saves your character.</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
