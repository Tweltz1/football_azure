// Small personal settings that follow your account between the website and the iPhone app (your bracket picks,
// people you hid in chat). Saved on this device right away and in your account's profile (Supabase user metadata),
// so signing in on another device brings them along. Signed out: this device only.
import { supabase } from '../supabaseClient';

const local = (key) => { try { return JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (e) { return null; } };
const putLocal = (key, value) => { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } };

/** This device's copy, right away. */
export const readLocalPref = (key) => local(key);

/** The account's copy (fresh from the server), or null when signed out or offline. */
export async function readAccountPref(key) {
  try {
    const { data } = await supabase.auth.getUser();
    const v = data?.user?.user_metadata?.[key];
    return v === undefined ? null : v;
  } catch (e) { return null; }
}

/** Saves on this device and to the account (quietly: offline or signed out keeps the device copy). */
export function savePref(key, value) {
  putLocal(key, value);
  supabase.auth.getSession().then(({ data }) => {
    if (data?.session) supabase.auth.updateUser({ data: { [key]: value } }).catch(() => {});
  }).catch(() => {});
}
