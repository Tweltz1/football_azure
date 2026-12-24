// League Pass: draft room looks. While the draft room is open, a class on <html> swaps the app's colors and puts a
// flat pattern behind everything (extras.css). Each look is light or dark on its own, whatever the phone is set to.
import { useEffect } from 'react';
import { applyPlayoffTheme } from '../playoffTheme';

export const DRAFT_LOOKS = [
  { id: 'lights', name: 'Under the lights', dark: true, swatch: ['#0b1830', '#17294a', '#8fb4ff'] },
  { id: 'snow', name: 'Snow game', dark: false, swatch: ['#d9e6f0', '#ffffff', '#1c5d8f'] },
  { id: 'chalk', name: 'Chalkboard', dark: true, swatch: ['#20362c', '#2b4539', '#f1efe4'] },
  { id: 'throwback', name: 'Throwback', dark: false, swatch: ['#efe0bf', '#fbf3df', '#b5451c'] },
  { id: 'turf', name: 'Turf', dark: true, swatch: ['#1c5a30', '#123c20', '#ffffff'] },
];

/** Wears a league's draft room look for as long as the caller is on screen. */
export function useDraftLook(league) {
  const id = league?.pass ? league.settings.theme : '';
  useEffect(() => {
    const look = DRAFT_LOOKS.find((l) => l.id === id);
    if (!look) return undefined;
    const root = document.documentElement;
    const wear = () => {
      root.classList.add('sd-look', `sd-look-${look.id}`);
      root.classList.toggle('playoff-light', !look.dark);
      root.style.colorScheme = look.dark ? 'dark' : 'light';
      try { Promise.resolve(window.Capacitor?.Plugins?.Haptics?.appearance?.({ style: look.dark ? 'dark' : 'light' })).catch(() => {}); } catch (e) { /* older build */ }
    };
    wear();
    // The phone switching between light and dark puts the regular look back; keep the league's.
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    const again = () => setTimeout(wear, 0);
    mq?.addEventListener?.('change', again);
    return () => {
      mq?.removeEventListener?.('change', again);
      root.classList.remove('sd-look', `sd-look-${look.id}`);
      applyPlayoffTheme();
    };
  }, [id]);
  return id === 'snow';
}
