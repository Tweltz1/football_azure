// First screen of the Fantasy Playoff Showdown app when nobody is signed in: what the app does, Sign in with Apple
// first (Apple's own sheet), then Google and email, and a way to look around the demo league without an account.
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { signIn } from '../AuthContext';
import { hasAppleSheet } from '../native/authSession';
import EmailSignIn from '../components/EmailSignIn';
import { usePlayoffTheme } from '../components/playoffTheme';
import { APP_NAME, haptic } from './native';
import { AppMark, AppleLogo, ChartIcon, ClockIcon, EyeIcon, GoogleLogo, UsersIcon } from './icons';
import './PlayoffApp.css';

// The public demo league (a replay of last season's playoffs). View only, no sign-in needed.
export const DEMO_LEAGUE = 'rcd9bwnzbd28';
// Pages that open in Safari from the app: privacy and terms.
export const SITE = 'https://hood-league.com';

const FEATURES = [
  [ClockIcon, 'Draft night, on your phone', 'Snake draft from playoff teams only, with a pick clock and a buzz when you are up.'],
  [ChartIcon, 'Points every round', 'Wild Card to the Super Bowl, with live standings and weekly challenges.'],
  [UsersIcon, 'Your crew, one code', 'Start a league, or join with your organizer\'s 6-letter code.'],
];

export default function PlayoffWelcome() {
  usePlayoffTheme();
  const [email, setEmail] = useState(false);
  const [league, setLeague] = useState(null);
  const code = (/^\/playoffs\/join\/([a-z0-9-]+)/i.exec(window.location.pathname) || [])[1];

  useEffect(() => {
    if (!code) return;
    axios.get(`${API_BASE_URL}/playoff/code/${encodeURIComponent(code)}`).then((r) => setLeague(r.data)).catch(() => {});
  }, [code]);

  const go = (provider) => { haptic('light'); signIn(provider); };
  const demo = () => { haptic('light'); window.location.assign(`/playoffs/${DEMO_LEAGUE}`); };

  return (
    <div className="pa-welcome">
      <div className="pa-welcome-glow" aria-hidden="true" />
      <div className="pa-welcome-inner">
        <header className="pa-welcome-head">
          <AppMark size={60} />
          <h1>{APP_NAME}</h1>
          {league ? (
            <p className="pa-welcome-tag"><strong>{league.commissionerName}</strong> invited you to <strong>{league.name}</strong>. Sign in to grab your team.</p>
          ) : (
            <p className="pa-welcome-tag">Draft the NFL playoff field with your friends and ride your team to the Super Bowl.</p>
          )}
        </header>

        {!email && (
          <ul className="pa-features">
            {FEATURES.map(([Icon, title, text]) => (
              <li key={title}>
                <span className="pa-feature-icon"><Icon size={22} /></span>
                <span><strong>{title}</strong><small>{text}</small></span>
              </li>
            ))}
          </ul>
        )}

        <div className="pa-signin">
          {hasAppleSheet() && (
            <button type="button" className="pa-btn pa-btn-apple" onClick={() => go('apple')}>
              <AppleLogo /> Sign in with Apple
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
            <EyeIcon size={18} /> Just looking? Open the demo league
          </button>
        )}

        <p className="pa-legal">
          Free. Not affiliated with the NFL. <a href={`${SITE}/privacy.html`}>Privacy</a> · <a href={`${SITE}/terms.html`}>Terms</a>
        </p>
      </div>
    </div>
  );
}
