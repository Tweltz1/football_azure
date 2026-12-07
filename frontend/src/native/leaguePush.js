// Phone alerts in the Hood League iPhone app: "the draft room is open", "a new season started", the weekly
// start/sit and the August "run it back" reminder. Uses the app's PushPlugin (ios-app/ios/App/App/
// HoodViewController.swift); on the website and in the Weltzcraft Games app there's nothing to show.
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { inApp } from './authSession';
import { inGamesApp } from './gamesApp';

const Push = () => (typeof window !== 'undefined' && inApp() && !inGamesApp() && !/\bPlayoffApp\b/.test(navigator.userAgent || '') && window.Capacitor?.Plugins?.Push) || null;

export const canAlert = () => !!Push();

/** 'granted', 'denied', 'ask', or 'none' (not available here). */
export async function alertStatus() {
  const p = Push();
  if (!p) return 'none';
  try { return (await p.status()).status; } catch (error) { return 'none'; }
}

/** Asks for permission (once) and saves this phone's token. Resolves { ok, reason? }. */
export async function turnOnLeagueAlerts() {
  const p = Push();
  if (!p) return { ok: false, reason: 'Alerts work in the Hood League iPhone app.' };
  try {
    const r = await p.register();
    if (!r || !r.granted) return { ok: false, reason: 'Notifications are off for Hood League. Turn them on in Settings > Notifications > Hood League.' };
    await axios.post(`${API_BASE_URL}/league/push-token`, { token: r.token, sandbox: !!r.sandbox });
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error?.message || "Couldn't turn on alerts." };
  }
}

/** Keeps the saved token current once permission was given (Apple can change it). */
export async function refreshLeagueAlerts() {
  if ((await alertStatus()) === 'granted') await turnOnLeagueAlerts();
}

/** A tapped alert: `go(path)` opens that page in the app. */
export function onLeagueAlertOpen(go) {
  const p = Push();
  if (!p || !p.addListener) return () => {};
  const handle = p.addListener('open', ({ path }) => { if (path && path.startsWith('/') && !path.startsWith('//')) go(path); });
  return () => { Promise.resolve(handle).then((h) => h && h.remove && h.remove()).catch(() => {}); };
}
