// Fantasy Playoff Showdown iPhone app (ios-playoff-app/): the playoff league pages with an app look, native haptics,
// Apple's own sign-in sheet and "you're on the clock" alerts. Its web view adds "PlayoffApp" to the user agent
// (capacitor.config.json appendUserAgent), which is how the pages know they're inside it.
import axios from 'axios';
import { API_BASE_URL } from '../api';

export const APP_NAME = 'Fantasy Playoff Showdown';

/** True inside the Fantasy Playoff Showdown iPhone app. */
export const inPlayoffApp = () => typeof navigator !== 'undefined' && /\bPlayoffApp\b/.test(navigator.userAgent || '');

const plugins = () => (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins) || {};

/** A tap you can feel. style: light | medium | heavy | success | warning | error | select. Does nothing on the web. */
export function haptic(style = 'light') {
  try {
    const h = inPlayoffApp() && plugins().Haptics;
    if (h && h.tap) Promise.resolve(h.tap({ style })).catch(() => {});
  } catch (e) { /* older build without haptics */ }
}

const Push = () => (inPlayoffApp() && plugins().Push) || null;

/** 'granted', 'denied', 'ask', or 'none' (not available here). */
export async function alertStatus() {
  const p = Push();
  if (!p) return 'none';
  try { return (await p.status()).status; } catch (error) { return 'none'; }
}

/** Asks for permission (once) and saves this phone's token for draft alerts. Resolves { ok, reason? }. */
export async function turnOnDraftAlerts() {
  const p = Push();
  if (!p) return { ok: false, reason: 'Alerts work in the iPhone app.' };
  try {
    const r = await p.register();
    if (!r || !r.granted) return { ok: false, reason: `Notifications are off. Turn them on in Settings > Notifications > ${APP_NAME}.` };
    await axios.post(`${API_BASE_URL}/league/push-token`, { token: r.token, sandbox: !!r.sandbox, app: 'playoffs' });
    try { window.localStorage.setItem('playoff-alerts-token', r.token); } catch (e) { /* private mode */ }
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error?.message || "Couldn't turn on alerts." };
  }
}

/** Stops alerts to this phone (the token is forgotten on the server). */
export async function turnOffDraftAlerts() {
  let token = '';
  try { token = window.localStorage.getItem('playoff-alerts-token') || ''; } catch (e) { /* private mode */ }
  if (!token) return;
  await axios.delete(`${API_BASE_URL}/league/push-token`, { data: { token } }).catch(() => {});
  try { window.localStorage.removeItem('playoff-alerts-token'); } catch (e) { /* private mode */ }
}

/** True when this phone has alerts on for the signed-in account. */
export const alertsSaved = () => { try { return !!window.localStorage.getItem('playoff-alerts-token'); } catch (e) { return false; } };

/** Keeps the saved token current once permission was given (Apple can change it). */
export async function refreshDraftAlerts() {
  if (alertsSaved() && (await alertStatus()) === 'granted') await turnOnDraftAlerts();
}

/** A tapped alert: `go(path)` opens that page in the app. */
export function onDraftAlertOpen(go) {
  const p = Push();
  if (!p || !p.addListener) return () => {};
  const handle = p.addListener('open', ({ path }) => { if (path && path.startsWith('/playoffs') && !path.startsWith('//')) go(path); });
  return () => { Promise.resolve(handle).then((h) => h && h.remove && h.remove()).catch(() => {}); };
}
