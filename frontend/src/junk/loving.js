// "Loving Curbsy?" pop-up (iPhone app only): after about 10 minutes of total use, the next time Curbsy is opened
// it asks once, with Leave a review (opens the App Store review page) or Close. Close asks one more time 60 days
// later; a review or a second Close ends it. Only on app open, never on the post form or in a chat.
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { inJunkApp } from './device';

const REVIEW_URL = 'https://apps.apple.com/app/id6832274125?action=write-review';
const USE_KEY = 'curbsy.lovingUseMs';
const STATE_KEY = 'curbsy.lovingState'; // { asks, lastAt, done }
const NEED_MS = 10 * 60 * 1000;
const AGAIN_MS = 60 * 24 * 60 * 60 * 1000;
const MAX_ASKS = 2;
const BUSY = /^\/junk\/(chat|post|edit)\b/;

const read = (key, fallback) => {
  try { return JSON.parse(window.localStorage.getItem(key) || 'null') ?? fallback; } catch (error) { return fallback; }
};
const write = (key, value) => {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* private mode */ }
};

/** True when the pop-up should show now. */
export function shouldAsk(usedMs, state, now) {
  const s = state || {};
  const asks = Number(s.asks) || 0;
  if (s.done || asks >= MAX_ASKS || !(usedMs >= NEED_MS)) return false;
  if (asks > 0 && now - (Number(s.lastAt) || 0) < AGAIN_MS) return false;
  return true;
}

function addUse(ms) {
  if (!(ms > 0) || ms > 6 * 60 * 60 * 1000) return; // ignore clock jumps
  write(USE_KEY, (Number(read(USE_KEY, 0)) || 0) + ms);
}

export function LovingPrompt({ blocked }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [opens, setOpens] = useState(1); // bumps each time the app comes back to the front

  useEffect(() => {
    if (!inJunkApp()) return undefined;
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
  }, []);

  useEffect(() => {
    if (!inJunkApp() || blocked || BUSY.test(pathname)) return undefined;
    const t = window.setTimeout(() => {
      const state = read(STATE_KEY, {});
      if (!shouldAsk(Number(read(USE_KEY, 0)) || 0, state, Date.now())) return;
      const asks = (Number(state.asks) || 0) + 1;
      write(STATE_KEY, { asks, lastAt: Date.now(), done: asks >= MAX_ASKS });
      setOpen(true);
    }, 2500);
    return () => window.clearTimeout(t);
    // Only checked when the app opens or comes back, not on every screen change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opens]);

  if (!open) return null;
  const close = () => setOpen(false);
  const review = () => {
    write(STATE_KEY, { ...read(STATE_KEY, {}), done: true });
    setOpen(false);
    window.location.assign(REVIEW_URL);
  };
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={close}>
      <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Loving Curbsy?" onClick={(e) => e.stopPropagation()}>
        <div className="jk-sheet-mark" aria-hidden="true">C</div>
        <h2>Loving Curbsy?</h2>
        <p className="jk-muted">We're Weltzcraft Studios, a brand-new little studio, and a quick review really helps neighbors find Curbsy. More neighbors means more free stuff near you.</p>
        <div className="jk-loving-buttons">
          <button type="button" className="jk-btn jk-btn-primary" onClick={review}>Leave a review</button>
          <button type="button" className="jk-btn" onClick={close}>Close</button>
        </div>
      </div>
    </div>
  );
}
