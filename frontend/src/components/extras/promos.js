// The few places the app mentions something for sale. Each shows where it's useful, never as a pop-up or an alert, one per
// screen, and closing it hides it for good (on every device the account uses).
import React, { useEffect, useState } from 'react';
import { readAccountPref, readLocalPref, savePref } from '../../playoffapp/syncedPrefs';

const KEY = 'showdown_promos_hidden';
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
let hidden = null;
let synced = false;
const watching = new Set();
const set = (ids) => { hidden = [...new Set(ids)]; watching.forEach((fn) => fn(hidden)); };
const now = () => { if (!hidden) hidden = list(readLocalPref(KEY)); return hidden; };

/** [closed, close] for one promo. */
export function usePromo(id) {
  const [ids, setIds] = useState(now);
  useEffect(() => {
    watching.add(setIds);
    if (!synced) { synced = true; readAccountPref(KEY).then((v) => { if (list(v).length) set([...now(), ...list(v)]); }); }
    return () => { watching.delete(setIds); };
  }, []);
  return [ids.includes(id), () => { set([...now(), id]); savePref(KEY, hidden); }];
}

export const CloseX = ({ label, onClick }) => (
  <button type="button" className="sdx-close" aria-label={label} onClick={onClick}>
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  </button>
);
