import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, API_URL } from './config.js';

// Accounts: shared Weltzcraft sign-in (Apple, Google, email). Each account has one
// Hearthreach (first called Lakebound) save in the lakebound_saves table. Saves also stay on the device, so the
// game keeps working offline and syncs the newer copy when it can.

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'lakebound-auth', flowType: 'pkce' },
});

// Inside the iPhone app the page has no web address, so email links come back to the website.
export const IN_APP = typeof navigator !== 'undefined' && /HearthreachApp/.test(navigator.userAgent);
const returnTo = () => (IN_APP ? 'https://weltzcraft.com/hearthreach/' : location.origin + location.pathname);
export const NAME_RULE = /^[A-Za-z0-9 ]{3,16}$/;

export class Account {
  constructor() {
    this.user = null;
    this.lastCloud = 0;
    this.pending = null;
    this.status = '';
  }

  async restore() {
    const { data } = await supabase.auth.getSession();
    this.user = data.session?.user || null;
    supabase.auth.onAuthStateChange((_e, s) => { this.user = s?.user || null; });
    return this.user;
  }

  signInWith(provider) {
    return supabase.auth.signInWithOAuth({ provider, options: { redirectTo: returnTo() } });
  }
  async signInEmail(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendly(error));
    this.user = data.user; return data.user;
  }
  async signUpEmail(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: returnTo() } });
    if (error) throw new Error(friendly(error));
    if (!data.session) return 'confirm';
    this.user = data.user; return 'ok';
  }
  async resetPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: returnTo() + '?set-password=1' });
    if (error) throw new Error(friendly(error));
  }
  async setPassword(password) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(friendly(error));
  }
  async signOut() { await supabase.auth.signOut(); this.user = null; }

  // true = free, false = taken, null = could not check (offline, or not signed in to a reachable server).
  async nameFree(name) {
    try {
      const { data, error } = await supabase.rpc('lakebound_name_free', { p_name: name });
      return error ? null : !!data;
    } catch (e) { return null; }
  }
  async rename(name) {
    const { error } = await supabase.from('lakebound_saves').update({ name }).eq('user_id', this.user.id);
    if (error) throw new Error(error.code === '23505' ? 'That name is taken. Try another.' : 'Could not change your name. Try again in a moment.');
  }

  // Cloud save: returns { name, data, updated_at } or null.
  async load() {
    if (!this.user) return null;
    const { data, error } = await supabase.from('lakebound_saves').select('name,data,updated_at').eq('user_id', this.user.id).maybeSingle();
    if (error) throw new Error('Could not load your save. Check your connection.');
    return data;
  }
  async create(name, save) {
    const { error } = await supabase.from('lakebound_saves').insert({ user_id: this.user.id, name, data: save, play_seconds: Math.round(save.playSeconds || 0) });
    if (error) {
      if (error.code === '23505') throw new Error('That name is taken. Try another.');
      throw new Error('Could not create your character. Try again.');
    }
    this.lastCloud = Date.now();
  }
  // Throttled upload: at most every 30 seconds, plus a final push when the page hides.
  push(save, force = false) {
    if (!this.user || !this.hasRow) return;
    this.pending = save;
    const wait = 30000 - (Date.now() - this.lastCloud);
    if (force || wait <= 0) return this.#flush();
    if (!this.timer) this.timer = setTimeout(() => { this.timer = null; this.#flush(); }, wait);
  }
  async #flush() {
    const save = this.pending; if (!save || !this.user) return;
    this.pending = null; this.lastCloud = Date.now();
    const { error } = await supabase.from('lakebound_saves').update({ data: save, play_seconds: Math.round(save.playSeconds || 0) }).eq('user_id', this.user.id);
    this.status = error ? 'offline' : 'saved';
  }

  async deleteGameData() {
    if (!this.user) return;
    const { error } = await supabase.from('lakebound_saves').delete().eq('user_id', this.user.id);
    if (error) throw new Error('Could not delete. Try again.');
  }
  // Removes the whole shared Weltzcraft account (all apps).
  async deleteEverything() {
    const { data } = await supabase.auth.getSession();
    const r = await fetch(API_URL + '/me/account', { method: 'DELETE', headers: { Authorization: 'Bearer ' + data.session.access_token, apikey: SUPABASE_ANON_KEY } });
    if (!r.ok) throw new Error('Could not delete your account. Try again later.');
    await this.signOut();
  }
}

function friendly(e) {
  const m = (e.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'Wrong email or password.';
  if (m.includes('email not confirmed')) return 'Check your email and tap the confirm link first.';
  if (m.includes('already registered')) return 'That email already has an account. Sign in instead.';
  if (m.includes('password')) return 'Passwords need at least 6 characters.';
  if (m.includes('rate')) return 'Too many tries. Wait a minute and try again.';
  return 'Something went wrong. Try again.';
}
