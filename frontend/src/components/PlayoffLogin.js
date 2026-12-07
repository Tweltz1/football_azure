// Sign-in page for playoff league links (hood-league.com/playoffs/...). Neutral, playoff-themed, and shows
// which league you're joining before you sign in. After sign-in you land back on the same link.
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { signIn } from '../AuthContext';
import { hasAppleSheet, inApp } from '../native/authSession';
import EmailSignIn from './EmailSignIn';
import './Playoffs.css';
import { usePlayoffTheme } from './playoffTheme';

export default function PlayoffLogin() {
  const [league, setLeague] = useState(null);
  usePlayoffTheme();
  const code = (/^\/playoffs\/join\/([a-z0-9-]+)/i.exec(window.location.pathname) || [])[1];

  useEffect(() => {
    if (!code) return;
    axios.get(`${API_BASE_URL}/playoff/code/${encodeURIComponent(code)}`).then((r) => setLeague(r.data)).catch(() => {});
  }, [code]);

  return (
    <div className="playoff-login">
      <div className="playoff-login-card">
        <div className="playoff-login-mark" aria-hidden="true">🏆</div>
        <p className="playoff-login-kicker">NFL playoff fantasy league</p>
        {league ? (
          <>
            <h1>Join {league.name}</h1>
            <p className="playoff-login-sub">{league.commissionerName} invited you{league.teams ? ` · ${league.teams} team${league.teams === 1 ? '' : 's'} in so far` : ''}{code ? ` · code ${code.toUpperCase()}` : ''}</p>
          </>
        ) : (
          <>
            <h1>Playoff League</h1>
            <p className="playoff-login-sub">{code ? `Joining with code ${code.toUpperCase()}` : 'Draft a team from the NFL playoff teams and follow it to the Super Bowl.'}</p>
          </>
        )}
        <ol className="playoff-login-steps">
          <li>Sign in (free, takes a few seconds)</li>
          <li>Tap <strong>Join league</strong> to add your team</li>
          <li>Show up for the draft</li>
        </ol>
        <div className="playoff-login-buttons">
          <button type="button" className="playoff-google" onClick={() => signIn('google')}>
            <span aria-hidden="true" className="playoff-g">G</span> Continue with Google
          </button>
          {(!inApp() || hasAppleSheet()) && <button type="button" className="playoff-apple" onClick={() => signIn('apple')}> Continue with Apple</button>}
        </div>
        <p className="playoff-login-or">or use your email</p>
        <EmailSignIn />
        <p className="playoff-login-legal">Runs on Hood League · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></p>
      </div>
    </div>
  );
}
