import React, { useCallback, useState } from 'react';

export const REPORT_EMAIL = 'hoodgames@weltzcraft.com';

/** mailto link for reporting someone at a table. Reports go to a person who reads them within a day. */
export const reportHref = (who, where) => `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(`Report a player: ${who}`)}`
  + `&body=${encodeURIComponent(`Player name: ${who}\nRoom or table code: ${where || ''}\nWhat happened:\n`)}`;

// Blocked players are remembered on this device by name, so they stay blocked in every future room.
const BLOCK_KEY = 'hoodgames.blocked';
const norm = (name) => String(name || '').trim().toLowerCase();
const readBlocked = () => {
  try {
    const list = JSON.parse(window.localStorage.getItem(BLOCK_KEY) || '[]');
    return Array.isArray(list) ? list.filter((n) => typeof n === 'string') : [];
  } catch {
    return [];
  }
};

/** The device's block list: { list, isBlocked(name), toggle(name) }. */
export function useBlocked() {
  const [list, setList] = useState(readBlocked);
  const toggle = useCallback((name) => {
    const n = norm(name);
    if (!n) return;
    setList((old) => {
      const next = old.includes(n) ? old.filter((x) => x !== n) : [...old, n];
      try { window.localStorage.setItem(BLOCK_KEY, JSON.stringify(next)); } catch { /* storage off: block lasts this session */ }
      return next;
    });
  }, []);
  const isBlocked = useCallback((name) => list.includes(norm(name)), [list]);
  return { list, isBlocked, toggle };
}

/** Everyone this device should not hear or see: muted for now, plus anyone blocked. */
export const withBlocked = (silenced, people, blocked) => {
  const out = new Set(silenced);
  (people || []).forEach((p) => { if (blocked.isBlocked(p.name)) out.add(p.cid); });
  return [...out];
};

/**
 * Per-person controls for voice and video chat: mute someone just for you, block them
 * (never hear or see them again on this device, in any room), and report them.
 * people: [{ cid, name }], silenced: [cid], onToggle(cid), blocked: useBlocked().
 */
export default function VoiceSafety({ people, silenced, onToggle, code, blocked, className = 'vs' }) {
  if (!people.length) return null;
  return (
    <div className={className}>
      {people.map((p) => {
        const isBlocked = Boolean(blocked && blocked.isBlocked(p.name));
        const off = silenced.includes(p.cid);
        return (
          <span key={p.cid} className={`vs-person${isBlocked ? ' is-blocked' : ''}`}>
            <b>{isBlocked ? 'Blocked player' : p.name}</b>
            {!isBlocked && (
              <button type="button" className="vs-btn" onClick={() => onToggle(p.cid)} aria-label={off ? `Unmute ${p.name} for me` : `Mute ${p.name} for me`}>
                {off ? '🔈 Unmute' : '🔇 Mute'}
              </button>
            )}
            {blocked && (
              <button type="button" className="vs-btn" onClick={() => blocked.toggle(p.name)} aria-label={isBlocked ? `Unblock ${p.name}` : `Block ${p.name}`}>
                {isBlocked ? 'Unblock' : '⛔ Block'}
              </button>
            )}
            <a className="vs-btn" href={reportHref(p.name, code)}>⚑ Report</a>
          </span>
        );
      })}
    </div>
  );
}

/** Small hook-free helper: toggles a cid in a list. */
export const toggleIn = (list, cid) => (list.includes(cid) ? list.filter((c) => c !== cid) : [...list, cid]);
