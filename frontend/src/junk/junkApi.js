import { SUPABASE_URL, supabase } from '../supabaseClient';

// Junk App calls go to the site's API (/api/junk/*). Browsing works signed out; the rest sends the
// sign-in token so the server knows who's posting.

export const API_BASE = process.env.REACT_APP_API_URL
  || (SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/api` : 'http://localhost:54321/functions/v1/api');

export const token = async () => {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch (error) {
    return null;
  }
};

/**
 * A sign-in token good for at least `minutes` more (refreshed first when it isn't). The trip sender keeps
 * using the token it was given while the app is in the background, where the page can't refresh it.
 */
export const freshToken = async (minutes = 45) => {
  try {
    const { data } = await supabase.auth.getSession();
    const session = data?.session;
    if (!session) return null;
    if (session.expires_at && session.expires_at * 1000 - Date.now() > minutes * 60_000) return session.access_token;
    const { data: next } = await supabase.auth.refreshSession();
    return next?.session?.access_token || session.access_token;
  } catch (error) {
    return token();
  }
};

// The phone's lasting id from the iPhone app (keeps banned people off that phone); none on the website.
let deviceIdPromise = null;
const deviceId = () => {
  if (!deviceIdPromise) {
    const plugin = typeof window !== 'undefined' && window.Capacitor?.Plugins?.DeviceTrust;
    deviceIdPromise = plugin ? plugin.deviceId().then((r) => (r && r.id) || null).catch(() => null) : Promise.resolve(null);
  }
  return deviceIdPromise;
};

// Apple DeviceCheck token from the iPhone app, made once per launch (see junkDeviceCheck.ts on the server).
let dcPromise = null;
const deviceCheckToken = () => {
  if (!dcPromise) {
    const plugin = typeof window !== 'undefined' && window.Capacitor?.Plugins?.DeviceTrust;
    dcPromise = plugin && plugin.deviceCheckToken
      ? Promise.race([plugin.deviceCheckToken().then((r) => (r && r.token) || null), new Promise((resolve) => { setTimeout(() => resolve(null), 3000); })]).catch(() => null)
      : Promise.resolve(null);
  }
  return dcPromise;
};

// The Terms sheet, shown by the app shell from any screen when the server answers 428 (the Terms are new or
// changed). It resolves true once they tap I agree, then the call is sent again.
let termsPrompt = null;
export const setTermsPrompt = (fn) => { termsPrompt = fn; };

const call = async (method, path, body, retried = false) => {
  const headers = { 'X-Curbsy-Terms': '2' };
  const t = await token();
  if (t) headers.Authorization = `Bearer ${t}`;
  const device = await deviceId();
  if (device) headers['X-Curbsy-Device'] = device;
  const dc = method !== 'GET' || path === 'member' ? await deviceCheckToken() : null;
  if (dc) headers['X-Curbsy-DC'] = dc;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${API_BASE}/${path.startsWith('/') ? path.slice(1) : `junk/${path}`}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (error) {
    throw new Error('No connection. Check your internet and try again.');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (error) { data = text; }
  if (res.status === 428 && path !== 'terms' && !retried && termsPrompt) {
    if (await termsPrompt()) return call(method, path, body, true);
    const err = new Error('Agree to the Curbsy Terms to do that.');
    err.needsTerms = true;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(typeof data === 'string' && data ? data : `Something went wrong (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
};

const qs = (params) => new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();

export const searchItems = ({ lat, lng, km, q, category, sort }) => call('GET', `items?${qs({ lat, lng, km, q, category, sort })}`);
// Brand-new posts nearby a free account can't see yet (Plus early look): { count, opensAt }.
export const earlyItems = ({ lat, lng, km, q, category }) => call('GET', `items/early?${qs({ lat, lng, km, q, category })}`);
export const getItem = (id, here) => call('GET', `items/${encodeURIComponent(id)}${here ? `?${qs({ lat: here.lat, lng: here.lng })}` : ''}`);
export const uploadPhoto = (image, detect) => call('POST', 'photos', { image, detect });
export const createItem = (fields) => call('POST', 'items', fields);
export const updateItem = (id, fields) => call('POST', `items/${encodeURIComponent(id)}`, fields);
export const deleteItem = (id) => call('DELETE', `items/${encodeURIComponent(id)}`);
export const reportItem = (id, reason) => call('POST', `items/${encodeURIComponent(id)}/report`, { reason });
export const myItems = () => call('GET', 'mine');
export const blockUser = (userId) => call('POST', 'block', { userId });
export const inbox = () => call('GET', 'inbox');
export const getChat = (itemId, otherId) => call('GET', `chat/${encodeURIComponent(itemId)}/${encodeURIComponent(otherId)}`);
export const sendMessage = (itemId, otherId, body) => call('POST', `chat/${encodeURIComponent(itemId)}/${encodeURIComponent(otherId)}`, { body });
// Your own messages: edit for 15 minutes, unsend for 2 (the server checks; it keeps the original privately for 30 days).
const msgPath = (itemId, otherId, id) => `chat/${encodeURIComponent(itemId)}/${encodeURIComponent(otherId)}/${encodeURIComponent(id)}`;
export const editMessage = (itemId, otherId, id, body) => call('POST', msgPath(itemId, otherId, id), { body });
export const unsendMessage = (itemId, otherId, id) => call('POST', msgPath(itemId, otherId, id), { unsend: true });
export const MESSAGE_UNSEND_MS = 2 * 60_000;
export const MESSAGE_EDIT_MS = 15 * 60_000;
// The sign-in is shared by Hood League, Weltzcraft Games, Curbsy, Fantasy Playoff Showdown and Stork View.
// deleteAppData clears one app's data and keeps the sign-in; deleteAccount clears every app's data and the sign-in.
export const deleteAccount = () => call('DELETE', '/me/account');
export const deleteAppData = (app) => call('DELETE', `/me/apps/${encodeURIComponent(app)}`);
// "I'm on my way" claims (see trip.js).
// pieces: on a multi-item post, the ids of the things you're coming for (leave out to take all that's left).
// holdMin: "Hold it for me" minutes before heading over (leave out for leaving now).
// askMin: "Longer? Ask the poster": held 30 minutes, and the poster is asked to hold it this much longer.
export const claimItem = (id, here, pieces, holdMin, askMin) => call('POST', `items/${encodeURIComponent(id)}/claim`, {
  lat: here.lat, lng: here.lng, ...(pieces ? { pieces } : {}), ...(holdMin ? { holdMin } : {}), ...(askMin ? { askMin } : {}),
});
// "Ask for more time": ask the poster to hold it this many more minutes (they say yes or no).
export const askMoreTime = (min) => call('POST', 'claim/ask', { min });
// The poster's answer to that.
export const answerMoreTime = (id, claimId, yes) => call('POST', `items/${encodeURIComponent(id)}/more-time`, { claimId, yes });
// "Need more time?" (minutes more) or "Leaving now" (0) on my open claim.
export const holdClaim = (holdMin) => call('POST', 'claim/hold', { holdMin });
// claimId: one person's trip; leave out to release everyone's.
export const releaseClaim = (id, claimId) => call('POST', `items/${encodeURIComponent(id)}/release`, claimId ? { claimId } : {});
export const myClaim = () => call('GET', 'claim');
export const pingClaim = (here) => call('POST', 'claim/ping', { lat: here.lat, lng: here.lng });
export const cancelClaim = () => call('POST', 'claim/cancel', {});
export const finishClaim = () => call('POST', 'claim/done', {});
// Stars after a pickup: the finished pickups you haven't rated yet, and rating (or skipping) one.
export const pendingReviews = () => call('GET', 'reviews');
export const recentPickups = () => call('GET', 'reviews/recent');
export const rateMember = (claimId, stars) => call('POST', 'reviews', stars ? { claimId, stars } : { claimId, skip: true });

/** Signs out on this phone and stays in the Junk App (Hood League's sign-out goes to its own front page). */
export const junkSignOut = async () => {
  // This phone stops getting this account's alerts (they can show messages) before the sign-in goes.
  const token = localStorage.getItem(ALERT_TOKEN_KEY);
  if (token) {
    await Promise.race([removePushToken(token).catch(() => {}), new Promise((resolve) => { window.setTimeout(resolve, 2000); })]);
    localStorage.removeItem(ALERT_TOKEN_KEY);
  }
  try {
    await Promise.race([
      supabase.auth.signOut({ scope: 'local' }),
      new Promise((resolve) => { window.setTimeout(resolve, 2000); }),
    ]);
  } catch (error) { /* signed out locally anyway */ }
  window.location.assign('/junk');
};

// Safety (App Store guideline 1.2): Terms agreement, bans, and "Contact Curbsy".
export const ALERT_TOKEN_KEY = 'junk.alertToken';
export const getMember = () => call('GET', 'member');
export const agreeToTerms = () => call('POST', 'terms', { agree: true });
// The name neighbors see ('' goes back to the sign-in first name).
export const setCurbsyName = (name) => call('POST', 'name', { name });
// Phone check: text a code to a US/Canada number, then confirm it (earns ✓ Verified). Off until texting is set up.
export const sendPhoneCode = (phone) => call('POST', 'phone/start', { phone });
export const checkPhoneCode = (phone, code) => call('POST', 'phone/check', { phone, code });
/** `about`: { userId, itemId } for "Report this person" in a chat, so Curbsy knows who and which conversation. */
export const contactCurbsy = (body, about) => call('POST', 'contact', about ? { body, aboutId: about.userId, itemId: about.itemId } : { body });
// Appeal a ban, a strike, or (with itemId) a listing hidden after reports.
export const appealCurbsy = (body, itemId) => call('POST', 'appeal', itemId ? { body, itemId } : { body });
export const sendLabelFix = (fix) => call('POST', 'labels', fix);
// Your "Contact Curbsy" messages and appeals, with any reply.
export const myContactMessages = () => call('GET', 'contact');
// "Looking for" posts near a spot; ask for something; close your own.
export const nearbyWants = (here) => call('GET', `wants?${qs({ lat: here.lat, lng: here.lng })}`);
export const askForItem = (fields) => call('POST', 'wants', fields);
export const myWants = () => call('GET', 'wants/mine');
// "I have this": offer one of your listings to a request; answers { itemId, otherId } for the chat it starts.
export const offerForWant = (id, itemId, note) => call('POST', `wants/${encodeURIComponent(id)}/offer`, note ? { itemId, note } : { itemId });
export const closeWant = (id) => call('POST', `wants/${encodeURIComponent(id)}/close`, {});

// Curbsy Plus, tips, saved searches and partners (supabase/functions/_shared/junkPlus.ts).
export const getPlus = () => call('GET', 'plus');
// Apple-signed transactions from the phone (see store.js); the server checks them before unlocking anything.
export const sendPurchases = (transactions) => call('POST', 'purchases', { transactions });
export const savedSearches = () => call('GET', 'searches');
// { q, category, lat, lng, miles }
export const saveSearch = (s) => call('POST', 'searches', s);
export const deleteSavedSearch = (id) => call('DELETE', `searches/${encodeURIComponent(id)}`);
export const seeSavedSearch = (id) => call('POST', `searches/${encodeURIComponent(id)}/seen`, {});
export const savePushToken = (token, sandbox) => call('POST', 'push', { token, sandbox });
export const removePushToken = (token) => call('POST', 'push/off', { token });
// kind: 'hauler' or 'sponsor'
export const getPartners = (kind, here) => call('GET', `partners?${qs({ kind, lat: here.lat, lng: here.lng })}`);
export const tapPartner = (id, itemId) => call('POST', `partners/${encodeURIComponent(id)}/tap`, itemId ? { itemId } : {});
