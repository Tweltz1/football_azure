// Light or dark look for the Playoff League pages. Follows the phone/computer setting until someone picks one.
import { useEffect, useState } from 'react';

const KEY = 'playoff-theme';

export function playoffTheme() {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (e) { /* private mode */ }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

/** Puts the class on <html> so the page background and form controls switch too. */
export function applyPlayoffTheme(theme = playoffTheme()) {
  const root = document.documentElement;
  // pa-html turns on the Fantasy Playoff Showdown look (playoffapp/PlayoffApp.css), on the website too.
  root.classList.add('pa-html');
  root.classList.toggle('playoff-light', theme === 'light');
  root.style.colorScheme = theme;
  // iPhone app: match the status bar (clock, battery) and system sheets to the chosen look.
  try {
    const h = window.Capacitor?.Plugins?.Haptics;
    if (h && h.appearance) Promise.resolve(h.appearance({ style: playoffThemeChoice() })).catch(() => {});
  } catch (e) { /* older build */ }
}

/** 'light', 'dark', or 'auto' (follow the phone). */
export function playoffThemeChoice() {
  try { const saved = window.localStorage.getItem(KEY); if (saved === 'light' || saved === 'dark') return saved; } catch (e) { /* private mode */ }
  return 'auto';
}

// Playoff pages on screen right now. Several use this hook at once (page shell, Account), so the look comes off
// only when the last one closes (website: leaving for another Hood League page).
let mounted = 0;
const inShowdownApp = () => typeof navigator !== 'undefined' && /\bPlayoffApp\b/.test(navigator.userAgent || '');

export function usePlayoffTheme() {
  const [theme, setTheme] = useState(playoffTheme);
  const [choice, setChoiceState] = useState(playoffThemeChoice);
  useEffect(() => { applyPlayoffTheme(theme); }, [theme]);
  useEffect(() => {
    mounted += 1;
    return () => {
      mounted -= 1;
      // The iPhone app is playoff pages only, so its look stays put between screens (Account -> Leagues).
      if (mounted > 0 || inShowdownApp()) return;
      const root = document.documentElement;
      root.classList.remove('playoff-light', 'pa-html');
      root.style.colorScheme = '';
    };
  }, []);
  // On Auto, follow the phone or computer when it switches between light and dark.
  useEffect(() => {
    if (choice !== 'auto' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => { if (playoffThemeChoice() === 'auto') { setTheme(playoffTheme()); applyPlayoffTheme(); } };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', onChange); else if (mq.removeListener) mq.removeListener(onChange); };
  }, [choice]);
  const toggle = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    try { window.localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
    setTheme(next);
    setChoiceState(next);
  };
  const choose = (c) => {
    try { if (c === 'auto') window.localStorage.removeItem(KEY); else window.localStorage.setItem(KEY, c); } catch (e) { /* private mode */ }
    setChoiceState(c);
    const next = playoffTheme();
    applyPlayoffTheme(next);
    setTheme(next);
  };
  return [theme, toggle, choose, choice];
}
