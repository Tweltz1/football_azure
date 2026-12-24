import { createContext, useContext } from 'react';

// Built-in team badge colors and pictures (the API only accepts these; no uploads, so nothing to moderate).
export const TEAM_COLORS = ['#5b3fe0', '#0f8a57', '#d9480f', '#1971c2', '#c2255c', '#2b8a3e', '#e67700', '#7048e8', '#0c8599', '#a61e4d', '#5c940d', '#364fc7', '#e03131', '#212529', '#f08c00', '#862e9c'];

// Simple filled shapes on a 24x24 grid, drawn white on the team color.
export const TEAM_BADGES = {
  football: { label: 'Football', paths: ['M5.6 5.6c-2.8 2.8-3.4 8.6-2.1 12.9 4.3 1.3 10.1.7 12.9-2.1 2.8-2.8 3.4-8.6 2.1-12.9-4.3-1.3-10.1-.7-12.9 2.1z', 'M8.5 14.1l5.6-5.6M9.9 9.9l1.4 1.4M11.3 8.5l1.4 1.4M8.5 11.3l1.4 1.4M12.7 12.7l1.4 1.4'] },
  star: { label: 'Star', paths: ['M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z'] },
  bolt: { label: 'Bolt', paths: ['M13.5 2 4.5 13.5h6L9.5 22l9-11.5h-6z'] },
  flame: { label: 'Flame', paths: ['M12 2c1 3.5 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.3 2.6-5.6.2 1.7.9 2.9 2.1 3.6C11 8.5 11 5 12 2z'] },
  crown: { label: 'Crown', paths: ['M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z', 'M5 19.5h14V21H5z'] },
  trophy: { label: 'Trophy', paths: ['M7 3h10v2h3v2.5a4.5 4.5 0 0 1-4.1 4.5A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.1 12 4.5 4.5 0 0 1 4 7.5V5h3zm0 4H6v.5c0 1.2.8 2.2 1.9 2.4A5 5 0 0 1 7 8zm10 0v1c0 .7-.1 1.3-.4 1.9 1.1-.2 1.9-1.2 1.9-2.4V7z'] },
  mountain: { label: 'Peak', paths: ['M2 20 9 7l3.5 6.2L15 9l7 11z'] },
  wave: { label: 'Wave', paths: ['M2 15c2.5 0 3-2 5-2s2.5 2 5 2 3-2 5-2 2.5 2 5 2v5H2z', 'M2 9c2.5 0 3-2 5-2s2.5 2 5 2 3-2 5-2 2.5 2 5 2v3c-2.5 0-3-2-5-2s-2.5 2-5 2-3-2-5-2-2.5 2-5 2z'] },
  paw: { label: 'Paw', paths: ['M12 12c3 0 6 3.5 6 6.2 0 1.8-1.5 2.3-3 2.3-1.2 0-2-.6-3-.6s-1.8.6-3 .6c-1.5 0-3-.5-3-2.3C6 15.5 9 12 12 12z', 'M7.2 7.5a2 2.4 0 1 1-4 0 2 2.4 0 1 1 4 0zM20.8 7.5a2 2.4 0 1 1-4 0 2 2.4 0 1 1 4 0zM11 4.4a2 2.4 0 1 1-4 0 2 2.4 0 1 1 4 0zM17 4.4a2 2.4 0 1 1-4 0 2 2.4 0 1 1 4 0z'] },
  target: { label: 'Target', rule: 'evenodd', paths: ['M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'] },
  anchor: { label: 'Anchor', paths: ['M12 2a2.5 2.5 0 0 1 1 4.8V9h3v2h-3v8.4c2.8-.4 5-2.5 5.5-5.4H16l3.5-4 3.5 4h-2.5c-.6 4.4-4.4 8-8.5 8s-7.9-3.6-8.5-8H1l3.5-4L8 14H5.5c.5 2.9 2.7 5 5.5 5.4V11H8V9h3V6.8A2.5 2.5 0 0 1 12 2z'] },
  skull: { label: 'Skull', rule: 'evenodd', paths: ['M12 2c5 0 8.5 3.5 8.5 8 0 2.6-1.2 4.5-3 5.6V19a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-3.4c-1.8-1.1-3-3-3-5.6C3.5 5.5 7 2 12 2zM8.5 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 14l-1.2 2.4h2.4z'] },
};

/** Draws a badge picture in white (or the given color). */
export function BadgeIcon({ name, size = 16, color = '#fff' }) {
  const b = TEAM_BADGES[name];
  if (!b) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={color} fillRule={b.rule || 'nonzero'}>
      {name === 'football'
        ? <><path d={b.paths[0]} /><path d={b.paths[1]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" style={{ color: 'var(--team-color, #000)' }} /></>
        : b.paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

/** Every team in the league page, by id, so any TeamAvatar can find its team's color and picture. */
export const TeamLooks = createContext({});
export const useTeamLook = (id) => useContext(TeamLooks)[id] || null;

const AVATAR_COLORS = TEAM_COLORS.slice(0, 12);
/** A team's own badge color, or one picked from its id. */
export function teamColor(id, look) {
  if (look?.color) return look.color;
  const key = String(id || '?');
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
