// Pull down at the top of a screen to refresh it. While it loads, a football sails through the uprights.
import React, { useEffect, useRef, useState } from 'react';
import { haptic } from './native';

const TRIGGER = 72; // px of pull that starts a refresh
const MAX = 110;

function FieldGoal({ progress, kicking }) {
  // Ball sits beside the post while pulling (rising with the pull), then flies through on release.
  const ballY = 74 - progress * 12;
  return (
    <svg className={`pr-goal${kicking ? ' is-kicking' : ''}`} viewBox="0 0 64 80" width="44" height="55" aria-hidden="true">
      <g className="pr-post" fill="none" strokeLinecap="round">
        <path d="M32 78V46M14 46h36M14 46V6M50 46V6" strokeWidth="4" />
      </g>
      <g className="pr-ball" style={kicking ? undefined : { transform: `translate(18px, ${ballY}px) rotate(${progress * 220}deg)` }}>
        <ellipse cx="0" cy="0" rx="9" ry="5.6" className="pr-ball-skin" />
        <path d="M-4 0h8M-2-1.6v3.2M0-1.6v3.2M2-1.6v3.2" className="pr-ball-laces" strokeWidth="1" fill="none" />
      </g>
    </svg>
  );
}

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
      // Not from inside something that scrolls on its own (chat list, sheets).
      if (e.target.closest && e.target.closest('.playoff-chat-list, .pa-sheet, .playoff-more-sheet, input, textarea')) { start.current = null; return; }
      start.current = e.touches[0].clientY;
    };
    const move = (e) => {
      if (start.current == null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || !atTop()) { if (pullRef.current) { pullRef.current = 0; setPull(0); } return; }
      e.preventDefault();
      const d = Math.min(MAX, dy * 0.5);
      if (pullRef.current < TRIGGER && d >= TRIGGER) haptic('light');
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
      const minTime = new Promise((r) => setTimeout(r, 1100)); // one full kick, even when the answer is quick
      await Promise.all([Promise.resolve(refreshRef.current && refreshRef.current()).catch(() => {}), minTime]);
      haptic('success');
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
  return (
    <div className={`pr-wrap${show ? ' is-on' : ''}${busy ? ' is-busy' : ''}`} style={{ height: show ? pull : 0 }} aria-live="polite">
      {show && <FieldGoal progress={Math.min(1, pull / TRIGGER)} kicking={busy} />}
      {busy && <span className="pr-sr">Refreshing</span>}
    </div>
  );
}
