// "Loving Fantasy Playoff Showdown?" pop-up (iPhone app only), same rules as Curbsy's (junk/loving.js): after about
// 10 minutes of total use, the next time the Leagues screen opens it asks once, with Leave a review (opens the App
// Store review page) or Close. Close asks one more time 60 days later; a review or a second Close ends it.
// Only ever on the Leagues screen, never in a draft, a chat or while you're on the clock.
import { useEffect, useState } from 'react';
import { shouldAsk } from '../junk/loving';
import { inPlayoffApp } from './native';

export const REVIEW_URL = 'https://apps.apple.com/app/id6843855410?action=write-review';
const USE_KEY = 'playoff.lovingUseMs';
const STATE_KEY = 'playoff.lovingState'; // { asks, lastAt, done }

const read = (key, fallback) => {
  try { return JSON.parse(window.localStorage.getItem(key) || 'null') ?? fallback; } catch (error) { return fallback; }
};
const write = (key, value) => {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* private mode */ }
};

// Time with the app on screen, counted from the first screen for as long as the app runs.
let since = 0;
let counting = false;
function countUse() {
  if (counting || typeof document === 'undefined' || !inPlayoffApp()) return;
  counting = true;
  since = document.visibilityState === 'visible' ? Date.now() : 0;
  const bank = () => {
    const ms = since ? Date.now() - since : 0;
    since = document.visibilityState === 'visible' ? Date.now() : 0;
    if (ms > 0 && ms < 6 * 60 * 60 * 1000) write(USE_KEY, (Number(read(USE_KEY, 0)) || 0) + ms); // ignore clock jumps
  };
  document.addEventListener('visibilitychange', bank);
  window.setInterval(bank, 60 * 1000);
}

/** For the Leagues screen. ready: leagues are loaded, the person has one, and nothing else is open.
 *  Returns { open, close, review }. */
export function useLovingPrompt(ready) {
  const [open, setOpen] = useState(false);
  useEffect(() => { countUse(); }, []);
  useEffect(() => {
    if (!ready || !inPlayoffApp()) return undefined;
    const t = window.setTimeout(() => {
      const state = read(STATE_KEY, {});
      const used = (Number(read(USE_KEY, 0)) || 0) + (since ? Date.now() - since : 0);
      if (!shouldAsk(used, state, Date.now())) return;
      const asks = (Number(state.asks) || 0) + 1;
      write(STATE_KEY, { asks, lastAt: Date.now(), done: asks >= 2 });
      setOpen(true);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [ready]);
  return {
    open,
    close: () => setOpen(false),
    review: () => {
      write(STATE_KEY, { ...read(STATE_KEY, {}), done: true });
      setOpen(false);
      window.location.assign(REVIEW_URL);
    },
  };
}
