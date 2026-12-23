import { API, tag } from './net.js';

// ---- The optional Apple login (iPhone app only). It keeps your progress for another phone, and a list of friends ----
// Apple is asked for no name and no email. Everything here works, or quietly doesn't, without stopping the game.
const KEY = 'ma-account', app = () => window.Capacitor, wait = 45000;
export const canSignIn = () => location.protocol === 'capacitor:' || !!window.__maApple;

export class Account {
  // save: the game's own save. on.people(): the friends list changed. on.asked(friend): somebody wants you in their room.
  // on.other(theirs): the account holds different progress. Returns a promise of true to use it, false to keep this phone's.
  constructor(save, on) {
    this.save = save; this.on = on; this.friends = []; this.asks = []; this.asked = []; this.told = new Set(); this.dirty = false;
    try { this.me = JSON.parse(localStorage.getItem(KEY)); } catch { this.me = null; }
    if (this.me && !this.me.key) this.me = null; this.dirty = !!this.me?.dirty;
    addEventListener('visibilitychange', () => { if (!this.me) return; if (document.hidden) this.push(true); else this.sync(); });
    setInterval(() => { if (!this.me || document.hidden) return; if (this.dirty) this.push(); if (++this.beat % 2 === 0) this.sync(); }, wait);
  }
  beat = 0;
  busy = () => false;
  get in() { return !!this.me; }
  #keep() { try { if (this.me) localStorage.setItem(KEY, JSON.stringify({ ...this.me, dirty: this.dirty })); else localStorage.removeItem(KEY); } catch (e) { console.warn('account', e?.message); } }
  async #call(what, body = {}, leaving = false) {
    const me = this.me, c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try {
      const r = await fetch(API + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(me && { key: me.key }), ...body }), signal: c.signal, keepalive: leaving }), d = await r.json().catch(() => ({}));
      if (r.status === 401 && me && this.me === me) this.#forget();   // signed out, or deleted on another phone
      return { ok: r.ok, status: r.status, ...d };
    } catch { return { ok: false, status: 0 }; } finally { clearTimeout(t); }
  }
  #forget() { this.me = null; this.friends = []; this.asks = []; this.asked = []; this.dirty = false; this.#keep(); this.on.people(); }
  #body() { const { word, mask } = this.save; return { save: this.save, word, mask, rev: this.me.rev }; }

  // Something changed in the save.
  touch() { if (!this.me || this.dirty) return; this.dirty = true; this.#keep(); }

  // 'in', 'cancelled' or 'failed'
  async signIn() {
    const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); let token;
    try { token = (await (window.__maApple ? window.__maApple({ nonce }) : app().nativePromise('AppleLogin', 'signIn', { nonce }))).token; } catch (e) { if (e?.code === 'CANCELLED') return 'cancelled'; console.warn('apple', e?.message); return 'failed'; }
    const r = await this.#call('login', { token, nonce, word: this.save.word, mask: this.save.mask }); if (!r.ok || !r.key) return 'failed';
    this.me = { key: r.key, code: r.code, rev: r.rev }; this.dirty = true; this.#keep();
    if (r.save) await this.#settle(r); else await this.push();
    await this.sync(); return 'in';
  }
  // The account has a save this phone hasn't seen.
  async #settle({ save, rev }) {
    if (this.settling || !save) return; this.settling = true;
    try {
      const fresh = !this.save.w.met.length && !this.save.w.rides?.length, same = JSON.stringify(save) === JSON.stringify(this.save);
      const take = !same && (fresh || !this.dirty || (await this.on.other(save)));
      if (!this.me) return; this.me.rev = rev;
      if (take) { this.dirty = false; this.#keep(); this.on.take(save); } else { this.dirty = !same; this.#keep(); }
    } finally { this.settling = false; }
    if (this.dirty) await this.push();
  }
  async push(leaving = false) {
    if (!this.me || !this.dirty || this.pushing || this.settling) return; this.pushing = true; this.dirty = false; let r;
    try { r = await this.#call('save', this.#body(), leaving); } finally { this.pushing = false; }
    if (!this.me) return; if (r.ok && r.rev) { this.me.rev = r.rev; this.#keep(); return; }
    this.dirty = true; this.#keep(); if (r.status === 409 && !this.busy()) await this.#settle(r);
  }
  // A nudge from somebody in the room: they asked, or said yes.
  nudge() { if (this.nudged) return; this.nudged = setTimeout(() => { this.nudged = 0; this.sync(); }, 1500); }
  async sync() {
    if (!this.me) return; const me = this.me, r = await this.#call('sync', { rev: me.rev }); if (!r.ok || !Array.isArray(r.friends) || this.me !== me) return;
    me.code = r.code; Object.assign(this, { friends: r.friends, asks: r.asks, asked: r.asked }); this.#keep();
    if (r.rev > me.rev && r.save && !this.pushing && !this.busy()) await this.#settle(r);
    this.on.people(); for (const f of this.asks) if (!this.told.has(f.code)) { this.told.add(f.code); this.on.wants(f); } for (const f of this.friends) if (f.room && !this.told.has(f.code + f.room)) { this.told.add(f.code + f.room); this.on.asked(f); }
  }
  async befriend(code) { const r = await this.#call('befriend', { code }); await this.sync(); return r.ok ? r.is : null; }
  async unfriend(code) { const r = await this.#call('unfriend', { code }); await this.sync(); return r.ok; }
  async invite(code, room) { return !!(await this.#call('invite', { code, room })).ok; }
  async signOut() { await this.push(); await this.#call('logout'); this.#forget(); }
  async erase() { const r = await this.#call('erase', { tag: tag() }); if (r.ok) this.#forget(); return r.ok; }
}
