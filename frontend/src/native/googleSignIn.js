// "Sign in with Google" straight with Google, so Google's account chooser says "to continue to hood-league.com"
// instead of the database's own nkwed….supabase.co address.
//
// Google sends the sign-in back to hood-league.com/auth/google (public/auth/google.html) with an ID token, and
// Supabase turns that token into a session (signInWithIdToken). The website goes there and back in the same tab;
// the iPhone apps open it in Apple's sign-in sheet and the page hands the token back to the app. Curbsy (and Stork
// View) come back through weltzcraft.com/auth/google instead, so their screen names weltzcraft.com.
//
// Turned on by public/auth/google-config.json ("direct": true) once both /auth/google addresses are Authorized
// redirect URIs on the Google web client below. Until then, and if that file can't be read, the old Supabase page is used.
import { supabase } from '../supabaseClient';
import { inJunkApp } from '../junk/device';

// The Google web client Supabase already uses (public: it is in every Google sign-in link).
export const GOOGLE_CLIENT_ID = '702751253649-jb32iprmrugdkg2b3qclkoc0atkb5jvd.apps.googleusercontent.com';
const SITE = 'https://hood-league.com';
const SITE_ORIGINS = [SITE, 'https://www.hood-league.com'];
const PENDING = 'hl-google';
const BACK = 'hl-google-back';

const randomHex = (bytes = 32) => Array.from(window.crypto.getRandomValues(new Uint8Array(bytes)))
  .map((b) => b.toString(16).padStart(2, '0')).join('');

const sha256Hex = async (text) => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
};

let configPromise = null;
/** True when direct Google sign-in is switched on (cached for this page load). */
const directOn = () => {
  if (!configPromise) {
    const timeout = new Promise((resolve) => { window.setTimeout(() => resolve(false), 2500); });
    const read = fetch(`${SITE}/auth/google-config.json`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((config) => Boolean(config && config.direct === true))
      .catch(() => false);
    configPromise = Promise.race([read, timeout]).then((on) => {
      if (!on) configPromise = null; // try again next time
      return on;
    });
  }
  return configPromise;
};

/** Whether this page can use direct sign-in: the real website (Google only sends people back there) or an iPhone app. */
export const canUseDirect = async ({ app = false } = {}) => {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return false;
  if (!app && !SITE_ORIGINS.includes(window.location.origin)) return false;
  return directOn();
};

/** Google's sign-in address. kind: 'web', or the app the page should hand the token back to ('app'). */
const googleUrl = ({ redirectUri, nonceHash, state }) => {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: nonceHash,
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

/** Website: go to Google; it comes back to /auth/google, then to returnTo (a path on this site). */
export const startWebSignIn = async (returnTo) => {
  const rawNonce = randomHex();
  const state = `web.${randomHex(16)}`;
  let path = '/';
  try {
    const target = new URL(returnTo || window.location.href, window.location.href);
    if (target.origin === window.location.origin) path = target.pathname + target.search;
  } catch (error) { /* keep '/' */ }
  window.sessionStorage.setItem(PENDING, JSON.stringify({ state, rawNonce, returnTo: path }));
  window.location.assign(googleUrl({
    redirectUri: `${window.location.origin}/auth/google`,
    nonceHash: await sha256Hex(rawNonce),
    state,
  }));
  return { data: { provider: 'google', url: null }, error: null };
};

const readToken = (text) => {
  const params = new URLSearchParams(String(text || '').replace(/^[^#]*#/, ''));
  return {
    idToken: params.get('id_token'),
    state: params.get('state'),
    error: params.get('error_description') || params.get('error'),
  };
};

/**
 * Website, on every page load: if the page is back from Google, finish signing in before the app draws.
 * Resolves when done (or right away when there's nothing to finish).
 */
export const finishWebSignIn = async () => {
  let back = null;
  let pending = null;
  try {
    back = window.sessionStorage.getItem(BACK);
    if (!back) return;
    pending = JSON.parse(window.sessionStorage.getItem(PENDING) || 'null');
    window.sessionStorage.removeItem(BACK);
    window.sessionStorage.removeItem(PENDING);
  } catch (error) {
    return;
  }
  const result = readToken(back);
  if (result.error === 'access_denied') return; // they closed Google's page
  if (!result.idToken || !pending || result.state !== pending.state) {
    if (result.error) window.alert(`Couldn't sign in with Google: ${result.error}`);
    return;
  }
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: result.idToken, nonce: pending.rawNonce });
  if (error) window.alert(`Couldn't sign in with Google: ${error.message || error}`);
};

/**
 * iPhone app: open Google in Apple's sign-in sheet (openSignIn from authSession.js), then sign in here.
 * Resolves with the Supabase result, or null if cancelled.
 */
export const appSignIn = async (openSignIn) => {
  const rawNonce = randomHex();
  const state = `app.${randomHex(16)}`;
  // Curbsy is a Weltzcraft app, so its Google screen names weltzcraft.com (weltzcraft-site/auth/google.html).
  const site = inJunkApp() ? 'https://weltzcraft.com' : SITE;
  const back = await openSignIn(googleUrl({
    redirectUri: `${site}/auth/google`,
    nonceHash: await sha256Hex(rawNonce),
    state,
  }));
  if (!back) return null;
  const result = readToken(back);
  if (result.error === 'access_denied') return null;
  if (!result.idToken || result.state !== state) throw new Error(result.error || 'Sign-in didn\'t finish.');
  const signedIn = await supabase.auth.signInWithIdToken({ provider: 'google', token: result.idToken, nonce: rawNonce });
  if (signedIn.error) throw signedIn.error;
  return signedIn;
};
