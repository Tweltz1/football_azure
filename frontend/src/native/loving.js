// "Loving Hood League?" / "Loving Weltzcraft Games?" pop-up for those two iPhone apps (Curbsy and Fantasy Playoff
// Showdown have their own, see junk/loving.js and playoffapp/loving.js). Does nothing on the website.
// Same rules as the other apps: after about 10 minutes of total use, the next time the app is opened on a calm
// screen (the home or leagues list, or the games hub) it asks once, with Leave a review (opens the App Store review
// page) or Close. Close asks one more time 60 days later; a review or a second Close ends it. Never in a draft,
// a chat or a game. Both buttons are neutral on purpose: Apple doesn't allow only sending happy people to review.
import React, { useEffect, useState } from 'react';
import { shouldAsk } from '../junk/loving';
import { inApp } from './authSession';
import { HOOD_GAMES_PATH } from './gamesApp';
import './appUpdate.css';

const APPS = {
  hoodleague: {
    name: 'Hood League',
    url: 'https://apps.apple.com/app/id6823646596?action=write-review',
    who: 'other leagues',
    calm: /^\/(leagues|profile|history)?$/,
  },
  games: {
    name: 'Weltzcraft Games',
    url: 'https://apps.apple.com/app/id6830993432?action=write-review',
    who: 'other players',
    calm: new RegExp(`^${HOOD_GAMES_PATH}$`),
  },
};
const USE_KEY = 'hood.lovingUseMs';
const STATE_KEY = 'hood.lovingState'; // { asks, lastAt, done }

/** Which of the two apps this is, or null (website, Curbsy, Showdown). */
export function whichApp(ua, isApp) {
  if (!isApp || /\b(JunkApp|PlayoffApp)\b/.test(ua || '')) return null;
  return /\bHoodGames\b/.test(ua || '') ? 'games' : 'hoodleague';
}

/** The pop-up's words. */
export const lovingText = (app) => ({
  title: `Loving ${APPS[app].name}?`,
  body: `We're Weltzcraft Studios, a brand-new little studio, and a quick review really helps ${APPS[app].who} find ${APPS[app].name}.`,
});

/** True on a screen where the pop-up may show (not a draft, chat or game). */
export const isCalm = (app, path) => APPS[app].calm.test((path || '/').replace(/(.)\/$/, '$1'));

const read = (key, fallback) => {
  try { return JSON.parse(window.localStorage.getItem(key) || 'null') ?? fallback; } catch (error) { return fallback; }
};
const write = (key, value) => {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* private mode */ }
};
const addUse = (ms) => {
  if (!(ms > 0) || ms > 6 * 60 * 60 * 1000) return; // ignore clock jumps
  write(USE_KEY, (Number(read(USE_KEY, 0)) || 0) + ms);
};

export default function HoodLovingPrompt() {
  const app = typeof navigator === 'undefined' ? null : whichApp(navigator.userAgent, inApp());
  const [open, setOpen] = useState(false);
  const [opens, setOpens] = useState(1); // bumps each time the app comes back to the front

  useEffect(() => {
    if (!app) return undefined;
    let since = document.visibilityState === 'visible' ? Date.now() : 0;
    const onChange = () => {
      if (document.visibilityState === 'visible') {
        if (!since) { since = Date.now(); setOpens((n) => n + 1); }
      } else if (since) {
        addUse(Date.now() - since);
        since = 0;
      }
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      if (since) addUse(Date.now() - since);
    };
  }, [app]);

  useEffect(() => {
    if (!app) return undefined;
    // Waits a few seconds so the app has settled and any update pop-up has had its turn.
    const t = window.setTimeout(() => {
      if (!isCalm(app, window.location.pathname) || document.querySelector('.au-backdrop')) return;
      const state = read(STATE_KEY, {});
      if (!shouldAsk(Number(read(USE_KEY, 0)) || 0, state, Date.now())) return;
      const asks = (Number(state.asks) || 0) + 1;
      write(STATE_KEY, { asks, lastAt: Date.now(), done: asks >= 2 });
      setOpen(true);
    }, 4000);
    return () => window.clearTimeout(t);
  }, [app, opens]);

  if (!open || !app) return null;
  const { title, body } = lovingText(app);
  const review = () => {
    write(STATE_KEY, { ...read(STATE_KEY, {}), done: true });
    setOpen(false);
    window.location.assign(APPS[app].url);
  };
  return (
    <div className="au-backdrop" role="presentation">
      <div className="au-alert" role="alertdialog" aria-modal="true" aria-labelledby="hl-loving-title" aria-describedby="hl-loving-body">
        <div className="au-text">
          <h2 id="hl-loving-title">{title}</h2>
          <p id="hl-loving-body">{body}</p>
        </div>
        <div className="au-buttons">
          <button type="button" onClick={() => setOpen(false)}>Close</button>
          <button type="button" className="au-main" onClick={review}>Leave a review</button>
        </div>
      </div>
    </div>
  );
}
