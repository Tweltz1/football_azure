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
/** Account > Send a test alert. Re-saves this phone first when nothing went out (Apple can drop an old token). */
export async function sendTestAlert() {
  const send = async () => Number((await axios.post(`${API_BASE_URL}/playoff/alerts-test`, {})).data?.sent) || 0;
  let sent = await send();
  if (!sent) { const r = await turnOnDraftAlerts(); if (r.ok) sent = await send(); }
  return sent;
}

export const alertsSaved = () => { try { return !!window.localStorage.getItem('playoff-alerts-token'); } catch (e) { return false; } };

// ---- Asking to turn on alerts, more than once ----------------------------------------
// "Not now" is not forever: the ask comes back after 3 days, and again inside the last day before a draft
// (at most every 6 hours), up to 5 times in all. Turning alerts on ends it.
const ASK_KEY = 'playoff-alerts-ask'; // { n, at }
const OLD_ASK_KEY = 'playoff-alerts-asked'; // the earlier one-time flag
export const ALERT_ASK_MAX = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Pure rule. state: { n, at } (how many asks were dismissed, and when the last one was). draftMs: the draft's
 *  start time or null. */
export function alertAskDue(state, draftMs, nowMs) {
  const n = Number(state?.n) || 0;
  const at = Number(state?.at) || 0;
  if (!n) return true;
  if (n >= ALERT_ASK_MAX) return false;
  const soon = !!draftMs && draftMs > nowMs && draftMs - nowMs <= DAY_MS;
  return nowMs - at >= (soon ? 6 * 60 * 60 * 1000 : 3 * DAY_MS);
}
export function alertAskState() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(ASK_KEY) || 'null');
    if (saved) return saved;
    // People who tapped "Not now" on the old one-time ask get asked again, starting the 3-day wait now.
    if (window.localStorage.getItem(OLD_ASK_KEY)) { const s = { n: 1, at: Date.now() }; window.localStorage.setItem(ASK_KEY, JSON.stringify(s)); return s; }
  } catch (e) { /* private mode */ }
  return { n: 0, at: 0 };
}
/** "Not now" was tapped. */
export function alertAskDismissed() {
  const s = alertAskState();
  try { window.localStorage.setItem(ASK_KEY, JSON.stringify({ n: (Number(s.n) || 0) + 1, at: Date.now() })); } catch (e) { /* private mode */ }
}
/** True when it's a good moment to ask: in the app, alerts not on (and not blocked in Settings), and the rule says so. */
export async function shouldAskAlerts(draftMs) {
  if (!inPlayoffApp()) return false;
  const st = await alertStatus();
  const canAsk = st === 'ask' || st === 'prompt' || (st === 'granted' && !alertsSaved());
  return canAsk && alertAskDue(alertAskState(), draftMs, Date.now());
}

/** The link that puts a league's draft on the phone's calendar (with reminders 1 hour and 10 minutes ahead). */
export const draftCalendarUrl = (leagueId) => `${API_BASE_URL}/playoff/${encodeURIComponent(leagueId)}/draft.ics`;
/** Opens the calendar's own "Add event" sheet (the iPhone app hands the link to Safari, which shows it). */
export function addDraftToCalendar(leagueId) {
  haptic('select');
  window.location.assign(draftCalendarUrl(leagueId));
}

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

// ---- Lock Screen draft card (Live Activity, iOS 16.2+) ----
const Card = () => (inPlayoffApp() && plugins().DraftCard) || null;
const cardListening = new Set();

/** Same fields as the server's liveCardState (playoff.ts) and the app's DraftActivityAttributes.ContentState. */
export function draftCardState(league) {
  const { draft, teams } = league;
  const n = draft.picks.length;
  const t = draft.order.length;
  const total = league.totalPicks || 0;
  const teamAt = (k) => { const r = Math.floor(k / t); const i = k % t; return draft.order[r % 2 === 0 ? i : t - 1 - i]; };
  let until = -1;
  if (league.myTeamId && t) for (let k = n; k < total; k++) if (teamAt(k) === league.myTeamId) { until = k - n; break; }
  const last = draft.picks[n - 1];
  const mine = teams.find((x) => x.id === league.myTeamId);
  const name = (id) => teams.find((x) => x.id === id)?.name || '';
  const left = league.clockLeft == null ? null : Math.max(0, league.clockLeft - Math.floor((Date.now() - (league.loadedAt || Date.now())) / 1000));
  return {
    onClock: name(league.onClock), isMe: !!league.myTeamId && league.onClock === league.myTeamId,
    pick: Math.min(n + 1, total), total, round: t ? Math.floor(Math.min(n, total - 1) / t) + 1 : 1, picksUntilMe: until,
    ...(left != null && !league.paused ? { endsAt: Math.floor(Date.now() / 1000) + left } : {}),
    lastPick: last ? `${last.player.name} to ${name(last.teamId)}` : '', paused: !!league.paused, done: draft.status === 'done',
    ...(mine?.cardStyle ? { style: mine.cardStyle } : {}),
  };
}

/** Starts or updates this league's Lock Screen card during a live draft, ends it when the draft is done. */
export async function syncDraftCard(league, apiBase) {
  const c = Card();
  if (!c || !league.myTeamId || league.guest) return;
  const state = draftCardState(league);
  try {
    if (league.draft.status === 'done') { await c.end({ leagueId: league.id, state }); return; }
    if (league.draft.status !== 'live') return;
    if (!cardListening.has(league.id) && c.addListener) {
      cardListening.add(league.id);
      c.addListener('token', ({ leagueId, token, sandbox }) => {
        if (leagueId && token) axios.post(`${apiBase}/${leagueId}/livecard`, { token, sandbox: !!sandbox }).catch(() => {});
      });
    }
    const myTeam = league.teams.find((x) => x.id === league.myTeamId)?.name || '';
    const r = await c.start({ leagueId: league.id, leagueName: league.name, myTeam, state });
    lastCardResult = r || null;
  } catch (e) { lastCardResult = { started: false, reason: String(e?.message || e) }; }
}
let lastCardResult = null;

/** Plain words for why the Lock Screen card didn't start (native reason codes from DraftCardPlugin.start). */
export function cardReasonText(reason) {
  if (reason === 'off') return 'Live Activities are off for Showdown. Turn them on in Settings > Showdown > Live Activities.';
  if (reason === 'old-ios') return 'The Lock Screen card needs iOS 16.2 or newer.';
  if (reason === 'unavailable') return 'This version of the app has no Lock Screen card. Update the app.';
  return `The card did not start${reason ? ` (${reason})` : ''}.`;
}

/** Account > "Show a sample draft card": puts a sample card on the Lock Screen for a minute, so people (and App Review) can see it without a live draft. */
export async function showSampleDraftCard(style = '') {
  const c = Card();
  if (!c) return { started: false, reason: 'unavailable' };
  const state = { onClock: 'You', isMe: true, pick: 12, total: 135, round: 1, picksUntilMe: 0, endsAt: Math.floor(Date.now() / 1000) + 90, lastPick: 'Josh Allen to Mahomes Alone', paused: false, done: false, ...(style ? { style } : {}) };
  try {
    const r = await c.start({ leagueId: 'sample-card', leagueName: 'Sample draft', myTeam: 'Your team', state });
    if (r?.started) setTimeout(() => { c.end({ leagueId: 'sample-card', state: { ...state, done: true } }).catch(() => {}); }, 2 * 60 * 1000);
    return r || { started: false };
  } catch (e) { return { started: false, reason: String(e?.message || e) }; }
}
export const lastDraftCardResult = () => lastCardResult;
