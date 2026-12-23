import { LEVELS, HZ } from './levels.js';
import seeds from './seeds.json';

// ---- Strangers: echoes left by real people, kept by weltzcraft.com (see /api/midnight in weltzcraft-site/_worker.js) ----
export const API = location.protocol !== 'capacitor:' && /weltzcraft\.com$|\.pages\.dev$|^localhost$/.test(location.hostname) ? '/api/midnight/' : 'https://weltzcraft.com/api/midnight/';
const store = (k, make) => { let v = null; try { v = localStorage.getItem(k); if (!v && make) localStorage.setItem(k, (v = make())); } catch { v = make?.(); } return v; };
// A random tag, only used to tell you when somebody used your echo.
export const tag = () => store('ma-tag', () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''));
async function call(path, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 4500);
  try { const r = await fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); }
}
export async function stranger(level) {
  const r = await call(`echo?ride=${level}&not=${tag()}`), n = Math.ceil(LEVELS[level].time * HZ) + 20;
  if (r?.id && Array.isArray(r.track) && r.track.length >= 20 && r.track.length <= n * 2 && r.track.every(Number.isInteger)) return { id: r.id, word: r.word | 0, mask: r.mask | 0, track: r.track };
  return seeds[level] ? { keeper: true, word: 0, mask: 4, track: seeds[level] } : null;
}
export const leaveEcho = (ride, word, mask, track) => call('echo', { ride, word, mask, track, tag: tag() });
export const usedEcho = (id, thanks) => call('used', { id, thanks });
export const news = () => call('me?tag=' + tag());

// ---- Friends: a room with a code, phone to phone over Supabase Realtime. No accounts, no chat, no typed names ----
// p    where somebody walked, five samples at a time    trk  a whole finished night, so echoes match exactly
// go   (host) a night begins    rw  ready to wind back    f  somebody took the firefly    win  somebody is out    em  a wave
// The free plan counts every message once for each phone that gets it, so people standing still send almost nothing.
const URL_ = 'https://nkwedlskhnojseeroezm.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5rd2VkbHNraG5vanNlZXJvZXptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4MjU1NjQsImV4cCI6MjEwNzQwMTU2NH0.EkQlX9lCkh77PH3n0nxvQva5_qrERVwQIAHopylLCj4';
export const MAX_FRIENDS = 4;
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => ABC[b % ABC.length]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

class Local {   // two tabs on one computer, for tests (?net=local)
  constructor(topic, key) { this.key = key; this.bc = new BroadcastChannel(topic); this.p = new Map(); this.bc.onmessage = ({ data: d }) => { if (d.t === 'm') this.fn(d.e, d.d); else if (d.t === 'here') { const isNew = !this.p.has(d.key); this.p.set(d.key, d.meta); if (isNew && this.meta) this.#say(); this.sync([...this.p.values(), this.meta].filter(Boolean)); } else if (d.t === 'bye') { this.p.delete(d.key); this.sync([...this.p.values(), this.meta].filter(Boolean)); } }; }
  #say() { this.bc.postMessage({ t: 'here', key: this.key, meta: this.meta }); }
  async open(meta, fn, sync) { this.fn = fn; this.sync = sync; this.meta = meta; this.#say(); sync([meta]); }
  track(meta) { this.meta = meta; this.#say(); this.sync([...this.p.values(), meta]); }
  send(e, d) { this.bc.postMessage({ t: 'm', e, d: JSON.parse(JSON.stringify(d)) }); }
  close() { this.bc.postMessage({ t: 'bye', key: this.key }); this.bc.close(); }
}
class Live {
  constructor(topic, key) { this.topic = topic; this.key = key; }
  async open(meta, fn, sync) {
    const { createClient } = await import('@supabase/supabase-js'); this.sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const ch = (this.ch = this.sb.channel(this.topic, { config: { broadcast: { self: false }, presence: { key: this.key } } }));
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => p && typeof p === 'object' && fn(p.e, p.d || {})); ch.on('presence', { event: 'sync' }, () => sync(Object.values(ch.presenceState()).map((m) => m[0]).filter(Boolean)));
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), 12000); ch.subscribe((s) => { if (s === 'SUBSCRIBED') { clearTimeout(t); ok(); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { clearTimeout(t); no(new Error(s)); } }); }); await ch.track(meta);
  }
  track(meta) { this.ch.track(meta); }
  send(e, d) { this.ch.send({ type: 'broadcast', event: 'm', payload: { e, d } }); }
  close() { this.sb?.removeChannel(this.ch); }
}

export class Room {
  constructor(code, me, on) { this.code = code; this.key = Math.random().toString(36).slice(2, 10); this.me = { key: this.key, at: Date.now(), ...me }; this.on = on; this.people = []; this.link = new URLSearchParams(location.search).get('net') === 'local' ? new Local('ma-' + code, this.key) : new Live('ma-' + code, this.key); }
  async open() {
    await this.link.open(this.me, (e, d) => this.people.some((p) => p.key === d.k) && this.on[e]?.(d), (list) => {
      this.people = list.filter((p) => typeof p.key === 'string' && Number.isInteger(p.word) && Number.isInteger(p.mask)).sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1)).slice(0, MAX_FRIENDS); this.on.people?.(this.people);
    });
  }
  get host() { return this.people[0]?.key === this.key; }
  get full() { return this.people.length >= MAX_FRIENDS && !this.people.some((p) => p.key === this.key); }
  others() { return this.people.filter((p) => p.key !== this.key); }
  send(e, d = {}) { this.link.send(e, { k: this.key, ...d }); }
  set(meta) { Object.assign(this.me, meta); this.link.track(this.me); }
  close() { this.link.close(); }
}
