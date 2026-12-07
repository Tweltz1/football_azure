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
  root.classList.toggle('playoff-light', theme === 'light');
  root.style.colorScheme = theme;
}

/** 'light', 'dark', or 'auto' (follow the phone). */
export function playoffThemeChoice() {
  try { const saved = window.localStorage.getItem(KEY); if (saved === 'light' || saved === 'dark') return saved; } catch (e) { /* private mode */ }
  return 'auto';
}

export function usePlayoffTheme() {
  const [theme, setTheme] = useState(playoffTheme);
  const [choice, setChoiceState] = useState(playoffThemeChoice);
  useEffect(() => {
    applyPlayoffTheme(theme);
    return () => { document.documentElement.classList.remove('playoff-light'); document.documentElement.style.colorScheme = ''; };
  }, [theme]);
  const toggle = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    try { window.localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
    setTheme(next);
    setChoiceState(next);
  };
  const choose = (c) => {
    try { if (c === 'auto') window.localStorage.removeItem(KEY); else window.localStorage.setItem(KEY, c); } catch (e) { /* private mode */ }
    setChoiceState(c);
    setTheme(playoffTheme());
  };
  return [theme, toggle, choose, choice];
}
