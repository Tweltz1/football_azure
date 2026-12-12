// Pull down at the top of Browse to check for new stuff. The Curbsy "+" tile grows with the pull and pops while it loads.
import React, { useEffect, useRef, useState } from 'react';
import { IconPlus } from './icons';

const TRIGGER = 72; // px of pull that starts a refresh
const MAX = 110;
const MIN_SPIN_MS = 900; // one full pop, even when the answer is quick

export default function PullRefresh({ onRefresh }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef(null);
  const pullRef = useRef(0);
  const busyRef = useRef(false);
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;

  useEffect(() => {
    const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
    const down = (e) => {
      if (busyRef.current || e.touches.length !== 1 || !atTop()) { start.current = null; return; }
      // Not from inside something that scrolls or types on its own (sheets, search box).
      if (e.target.closest && e.target.closest('.jk-sheet, input, textarea, select')) { start.current = null; return; }
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const move = (e) => {
      if (start.current == null) return;
      const dx = e.touches[0].clientX - start.current.x;
      const dy = e.touches[0].clientY - start.current.y;
      if (dy <= 0 || !atTop() || (!pullRef.current && Math.abs(dx) > dy)) {
        if (pullRef.current) { pullRef.current = 0; setPull(0); }
        if (Math.abs(dx) > Math.abs(dy)) start.current = null; // a sideways swipe, not a pull
        return;
      }
      e.preventDefault();
      const d = Math.min(MAX, dy * 0.5);
      pullRef.current = d;
      setPull(d);
    };
    const up = async () => {
      if (start.current == null) return;
      start.current = null;
      const go = pullRef.current >= TRIGGER;
      pullRef.current = 0;
      if (!go) { setPull(0); return; }
      busyRef.current = true;
      setBusy(true);
      setPull(TRIGGER);
      const minTime = new Promise((r) => setTimeout(r, MIN_SPIN_MS));
      await Promise.all([Promise.resolve(refreshRef.current && refreshRef.current()).catch(() => {}), minTime]);
      busyRef.current = false;
      setBusy(false);
      setPull(0);
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);
    window.addEventListener('touchcancel', up);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
    };
  }, []);

  const show = busy || pull > 4;
  const progress = Math.min(1, pull / TRIGGER);
  return (
    <div className={`jk-pr${show ? ' is-on' : ''}${busy ? ' is-busy' : ''}`} style={{ height: show ? pull : 0 }} aria-live="polite">
      {show && (
        <span
          className={`jk-pr-tile${progress >= 1 ? ' is-ready' : ''}`}
          style={busy ? undefined : { transform: `scale(${0.4 + progress * 0.6}) rotate(${progress * 180}deg)` }}
          aria-hidden="true"
        >
          <IconPlus size={22} />
        </span>
      )}
      {busy && <span className="jk-sr">Checking for new stuff</span>}
    </div>
  );
}
