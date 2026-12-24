// Team pack walk-up effects: a few seconds of flames, snow or confetti over the draft clock when a team comes up.
// Plain shapes moved by extras.css. Hidden for people who turned on Reduce Motion.
import React, { useEffect, useState } from 'react';

const COUNT = { fire: 13, ice: 26, party: 30 };
const COLORS = ['#ffd43b', '#f783ac', '#4dabf7', '#63e6be', '#ff922b', '#b197fc'];
// Same spread every time, without looking lined up.
const mix = (i, m) => ((i * 7919 + 13) % m) / m;

export default function WalkupEffect({ kind, loop = false }) {
  const [on, setOn] = useState(true);
  useEffect(() => { if (loop) return undefined; const t = setTimeout(() => setOn(false), 6500); return () => clearTimeout(t); }, [loop]);
  if (!on || !COUNT[kind]) return null;
  return (
    <div className={`sdx-walkup is-${kind}${loop ? ' is-loop' : ''}`} aria-hidden="true">
      {Array.from({ length: COUNT[kind] }, (_, i) => {
        const delay = `${(mix(i, 97) * (kind === 'fire' ? 0.7 : 2.2)).toFixed(2)}s`;
        if (kind === 'fire') {
          return (
            <svg key={i} viewBox="0 0 30 60" preserveAspectRatio="none" style={{ left: `${(i / COUNT.fire) * 100 - 2}%`, height: `${32 + mix(i, 31) * 42}%`, animationDelay: delay }}>
              <path d="M15 0c2 14 14 22 14 40 0 12-6 20-14 20S1 52 1 40C1 28 7 24 8 14c3 3 4 6 4 10 3-6 4-14 3-24z" fill="#ff6b1a" />
              <path d="M15 24c1 8 8 12 8 21 0 8-4 13-8 13s-8-5-8-13c0-7 4-9 4-15 2 2 3 4 3 6 1-3 1-7 1-12z" fill="#ffc53d" />
            </svg>
          );
        }
        const size = kind === 'ice' ? 4 + mix(i, 23) * 7 : 6 + mix(i, 19) * 5;
        return <i key={i} style={{ left: `${mix(i, 101) * 100}%`, width: size, height: kind === 'ice' ? size : size * 1.6, animationDelay: delay, ...(kind === 'party' ? { background: COLORS[i % COLORS.length] } : {}) }} />;
      })}
    </div>
  );
}
