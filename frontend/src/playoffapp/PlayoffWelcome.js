// First screen of the Fantasy Playoff Showdown app when nobody is signed in: a slice of a draft board as the art,
// what the app does, Sign in with Apple first (Apple's own sheet), then Google and email, and the demo league.
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { signIn } from '../AuthContext';
import { hasAppleSheet, inApp } from '../native/authSession';
import EmailSignIn from '../components/EmailSignIn';
import { usePlayoffTheme } from '../components/playoffTheme';
import { APP_NAME, haptic, inPlayoffApp } from './native';
import { GoogleLogo } from './icons';
import { AppleGlyph } from '../party/AppleSignIn';
import './PlayoffApp.css';

// The public demo league (a replay of last season's playoffs). View only, no sign-in needed.
export const DEMO_LEAGUE = 'rcd9bwnzbd28';
// Pages that open in Safari from the app: privacy and terms.
export const SITE = 'https://hood-league.com';

// The art: three rounds of a draft board, colored by position like the real board in the app.
const BOARD = [
  ['Allen', 'QB'], ['McCaffrey', 'RB'], ['Chase', 'WR'], ['Hurts', 'QB'], ['Henry', 'RB'], ['Kelce', 'TE'],
  ['Cook', 'RB'], ['Barkley', 'RB'], ['Lamb', 'WR'], ['Gibbs', 'RB'], ['Jefferson', 'WR'], ['Mahomes', 'QB'],
  ['Nacua', 'WR'], ['Kittle', 'TE'], ['Brown', 'WR'], ['Hill', 'WR'], ['Jacobs', 'RB'], ['Williams', 'RB'],
];

export default function PlayoffWelcome() {
  usePlayoffTheme();
  const [email, setEmail] = useState(false);
  const [league, setLeague] = useState(null);
  // Join link (join/CODE), or a team invite link (join/CODE/TOKEN) that also names the team saved for you.
  const [, code, invite] = /^\/playoffs\/join\/([a-z0-9-]+)(?:\/([a-z0-9]+))?/i.exec(window.location.pathname) || [];

  useEffect(() => {
    if (!code) return;
    axios.get(`${API_BASE_URL}/playoff/code/${encodeURIComponent(code)}${invite ? `/${encodeURIComponent(invite)}` : ''}`).then((r) => setLeague(r.data)).catch(() => {});
  }, [code, invite]);

  const go = (provider) => { haptic('light'); signIn(provider); };
  const demo = () => { haptic('light'); window.location.assign(`/playoffs/${DEMO_LEAGUE}`); };

  return (
    <div className="pa-welcome">
      <div className="pa-welcome-inner">
        {!email && (
          <div className="pa-board-art" aria-hidden="true">
            {BOARD.map(([name, pos], i) => <span key={i} className={`pa-cell pos-${pos.toLowerCase()}`}>{name}<small>{pos}</small></span>)}
          </div>
        )}
        <header className="pa-welcome-head">
          <h1>{APP_NAME}</h1>
          {league ? (
            league.invite?.team ? (
              <>
                <p className="pa-welcome-tag"><strong>{league.commissionerName}</strong> saved you a spot in <strong>{league.name}</strong> as <strong>{league.invite.team}</strong>. Sign in to join.</p>
                {!inApp() && !inPlayoffApp() && /iPhone|iPad|iPod/.test(navigator.userAgent || '') && (
                  <p className="pa-welcome-tag">Have the Showdown app? <a href={`showdown://playoffs/join/${code}/${invite}`}>Open this in the app</a></p>
                )}
              </>
            ) : (
              <p className="pa-welcome-tag"><strong>{league.commissionerName}</strong> invited you to <strong>{league.name}</strong>. Sign in to grab your team.</p>
            )
          ) : (
            <p className="pa-welcome-tag">Draft NFL playoff players with your group, then follow every game together.</p>
          )}
        </header>

        <div className="pa-signin">
          {(hasAppleSheet() || (!inApp() && !inPlayoffApp())) && (
            <button type="button" className="pa-btn pa-btn-apple" onClick={() => go('apple')}>
              <AppleGlyph className="pa-apple-logo" />Sign in with Apple
            </button>
          )}
          <button type="button" className="pa-btn pa-btn-google" onClick={() => go('google')}>
            <GoogleLogo /> Continue with Google
          </button>
          {email ? (
            <div className="pa-email">
              <EmailSignIn />
              <button type="button" className="pa-text-btn" onClick={() => setEmail(false)}>Back</button>
            </div>
          ) : (
            <button type="button" className="pa-text-btn" onClick={() => { haptic('select'); setEmail(true); }}>Use email instead</button>
          )}
        </div>

        {!email && (
          <button type="button" className="pa-demo-link" onClick={demo}>
            Look around the demo league
          </button>
        )}

        <p className="pa-legal">
          By continuing, you agree to the <a href={`${SITE}/terms.html`}>Terms</a> and <a href={`${SITE}/privacy.html`}>Privacy Policy</a>. No tolerance for objectionable content or abusive users. Free. Not affiliated with the NFL.
        </p>
      </div>
    </div>
  );
}
