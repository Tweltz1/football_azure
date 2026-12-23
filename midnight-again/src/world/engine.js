import { FOLK } from './folk.js';
import { QUESTS, quest, ITEMS } from './story.js';
import { AREAS, SPOTS, DOORS, RACES, LANTERNS, ARCHES, areaAt } from './map.js';
import { CAN } from './masks.js';

// Plays the quests: what is offered, what happens when you talk to somebody, and what counts as done.
// It knows nothing about graphics, so tools/story.mjs can finish the whole campaign on its own.
export const GAMES = { striker: 'striker', bottles: 'bottles', rope: 'rope', organ: 'organ', cups: 'cups', fishing: 'dock', fireflies: 'gardenSouth' };
export const MEDALS = { striker: [60, 78, 92], bottles: [8, 14, 20], rope: [15, 35, 60], organ: [4, 7, 10], cups: [3, 5, 8], fishing: [3, 5, 8], fireflies: [8, 14, 20] };
export const NIGHT = 360;
export const fresh = (mask = 0) => ({ q: {}, chimes: [], masks: [mask], hats: [], coats: [], coat: 0, hat: 0, tickets: 0, minutes: [], secrets: [], twins: [], lanterns: ['square'], races: {}, best: {}, flags: [], items: {}, met: [], woke: [], track: 'pip', t: 0, pos: null, talks: {} });

export class Story {
  // w: the saved world. on(name, data): tells the page what to show. mask(): which mask is on, as an id. can(): its ability.
  constructor(w, on = () => {}, wearing = () => ({ id: 'fox', can: 'sniff' })) { this.w = w; this.on = on; this.wearing = wearing; }
  state(id) { return this.w.q[id]; }
  done(id) { return this.w.q[id] === 'done'; }
  get active() { return QUESTS.filter((q) => this.w.q[q.id] && !this.done(q.id)); }
  step(q) { const s = this.w.q[q.id]; return s && s !== 'done' ? q.steps[s.i] : null; }
  offered(q) { return !this.w.q[q.id] && (q.after || []).every((a) => this.done(a)) && this.w.chimes.length >= (q.chimes || 0); }
  get offers() { return QUESTS.filter((q) => this.offered(q)); }
  woke(id) { return this.w.woke.includes(id); }
  flag(f) { return this.w.flags.includes(f); }
  medals() { return Object.entries(this.w.best).filter(([g, s]) => MEDALS[g] && s >= MEDALS[g][0]).length; }
  tally(of) { const w = this.w; return { lanterns: w.lanterns.length, minutes: w.minutes.length, secrets: w.secrets.length, twins: w.twins.length, races: Object.keys(w.races).length, silvers: Object.values(w.races).filter((r) => r.medal >= 2).length, medals: this.medals() }[of]; }
  inTime(s, t) { return !s.night || (t >= s.night[0] && t <= s.night[1]); }
  person(q, s) { return s.who || q.who; }

  // Which quest somebody would talk to you about, and why not if it isn't the moment.
  topic(who, t) {
    const L = this.active.sort((a, b) => (a.main ? 0 : 1) - (b.main ? 0 : 1)); let late = null;
    for (const q of L) {
      const s = this.step(q);
      if (s.do === 'talk' && this.person(q, s) === who) { if (s.as && this.wearing().id !== s.as) { late ||= { q, s, lines: s.wait }; continue; } if (!this.inTime(s, t)) { late ||= { q, s, lines: s.wait || ['Not yet. Come back a little later in the night.'] }; continue; } return { q, s, lines: s.say }; }
      if (s.do === 'run' && s.who === who) { if (this.w.items[s.take]) return { q, s, lines: s.say }; }
      if (s.do === 'run' && s.from === who && !this.w.items[s.take]) return { q, s, lines: s.again, again: true };
      if (s.do === 'all' && s.who[who] && !this.w.q[q.id].got.includes(who)) return { q, s, lines: s.who[who], one: who };
    }
    const o = this.offers.filter((q) => q.who === who).sort((a, b) => (a.main ? 0 : 1) - (b.main ? 0 : 1))[0]; if (o) return { q: o, s: o.steps[0], lines: o.steps[0].say, start: true };
    return late && late.lines ? { ...late, idle: true } : null;
  }
  // What they say. Call finish() with the same thing once it has all been said.
  talk(who, t) {
    const T = this.topic(who, t); if (T) return T; const f = FOLK[who]; if (!f) return { idle: true, lines: ['(The echo waves.)'] };
    const list = this.woke(who) ? f.woke : f.lost, n = (this.w.talks[who] = (this.w.talks[who] ?? -1) + 1); return { idle: true, lines: [list[n % list.length]] };
  }
  finish(T, who) {
    if (who && !this.w.met.includes(who)) this.w.met.push(who); if (T.idle) return; const q = T.q;
    if (T.start) { this.w.q[q.id] = { i: 0, got: [] }; if (q.main || !this.w.track || this.done(this.w.track)) this.w.track = q.id; this.on('quest', q); }
    if (T.again) { this.w.items[T.s.take] = 1; this.on('timer', T.s.secs); return; }
    if (T.one) { const st = this.w.q[q.id]; st.got.push(T.one); if (T.s.item) this.lose(T.s.item, 1); if (st.got.length < Object.keys(T.s.who).length) { this.on('step', q); return; } }
    this.next(q);
  }
  lose(item, n = null) { for (const i of [].concat(item || [])) { const h = this.w.items[i] || 0; if (n === null || h - n <= 0) delete this.w.items[i]; else this.w.items[i] = h - n; } }
  next(q) {
    const st = this.w.q[q.id], s = q.steps[st.i]; if (s.take) this.lose(s.take); if (s.give) this.w.items[s.give] = s.give === 'letter' ? 6 : 1; const then = s.then || {}; st.i++; st.got = [];
    if (then.flag) this.raise(then.flag); if (then.mask) this.gain({ mask: then.mask }); if (then.timer) this.on('timer', then.timer);
    if (st.i >= q.steps.length) this.complete(q); else { const n = q.steps[st.i]; this.on('step', q); if (n.do === 'count' && this.tally(n.of) >= n.n) this.next(q); else if (n.do === 'ride' && (this.w.rides || []).includes(n.n)) this.next(q); else if (n.do === 'game' && this.w.best[n.id] >= n.score) this.next(q); }
    if (then.midnight) this.on('midnight', then.midnight);
  }
  raise(f) { if (!this.flag(f)) { this.w.flags.push(f); this.on('flag', f); } }
  gain(e) {
    const w = this.w, got = []; if (e.tickets) { w.tickets += e.tickets; got.push(['tickets', e.tickets]); } if (e.mask && !w.masks.includes(e.mask)) { w.masks.push(e.mask); got.push(['mask', e.mask]); }
    if (e.hat && !w.hats.includes(e.hat)) { w.hats.push(e.hat); got.push(['hat', e.hat]); } if (e.coat && !w.coats.includes(e.coat)) { w.coats.push(e.coat); got.push(['coat', e.coat]); } return got;
  }
  complete(q) {
    this.w.q[q.id] = 'done'; const e = q.end || {}; for (const p of e.wakes || []) if (!this.woke(p)) this.w.woke.push(p); if (e.flag) this.raise(e.flag); const got = this.gain(e); if (e.chime && !this.w.chimes.includes(e.chime)) this.w.chimes.push(e.chime);
    if (this.w.track === q.id) this.w.track = (this.offers.find((x) => x.follows === q.id) || this.active.find((x) => x.main) || this.offers.find((x) => x.main) || this.active[0] || this.offers[0])?.id || null; this.on('done', { q, got, chime: e.chime });
  }

  // Something happened in the world. Every quest that was waiting for it moves on.
  event(type, d = {}) {
    const w = this.w; if (type === 'ride') { w.rides ||= []; if (!w.rides.includes(d.n)) w.rides.push(d.n); } if (type === 'game') w.best[d.id] = Math.max(w.best[d.id] || 0, d.score); let hit = false;
    for (const q of this.active) {
      const s = this.step(q), st = w.q[q.id]; if (!s) continue; let ok = false;
      if (s.do === 'ride' && type === 'ride') ok = s.n === d.n; if (s.do === 'game' && type === 'game') ok = s.id === d.id && d.score >= s.score; if (s.do === 'dance' && type === 'dance') ok = this.close(s, d); if (s.do === 'go' && type === 'at') ok = this.close(s, d) && this.inTime(s, d.t);
      if (s.do === 'use' && type === 'use') ok = d.q === q.id; if (s.do === 'count' && type === 'count') ok = this.tally(s.of) >= s.n;
      if (s.do === 'get' && type === 'get' && d.q === q.id && !st.got.includes(d.i)) { st.got.push(d.i); if (s.item) w.items[s.item] = (w.items[s.item] || 0) + 1; ok = st.got.length >= s.at.length; if (!ok) this.on('step', q); hit = true; }
      if (ok) { hit = true; if (s.text || s.done) this.on('text', s.text || s.done); this.next(q); }
    } return hit;
  }
  close(s, d) { const [x, z] = typeof s.at === 'string' ? SPOTS[s.at] : s.at; return Math.hypot(d.x - x, d.z - z) < (s.r || 4); }
  // The score somebody is waiting for at this stall, if anybody is.
  wants(id) { return Math.max(0, ...this.active.map((q) => this.step(q)).filter((s) => s?.do === 'game' && s.id === id).map((s) => s.score)); }
  // Things lying about for the quests you're on.
  things() { const out = []; for (const q of this.active) { const s = this.step(q), st = this.w.q[q.id]; if (s.do === 'get') s.at.forEach(([x, z], i) => { if (!st.got.includes(i)) out.push({ q: q.id, i, x, z, item: s.item, can: s.can, act: s.act, show: s.show }); }); if (s.do === 'use') out.push({ q: q.id, use: true, x: s.at[0], z: s.at[1], can: s.can, act: s.act, show: s.show }); } return out; }

  // Where to go next, for the lights on the ground, the map and the line at the top.
  open(x, z) { const a = areaAt(x, z); return !a || a.need <= this.w.chimes.length; }
  goal(q, { t = 0, x = 0, z = 0, where }) {
    const s = this.w.q[q.id] ? this.step(q) : { ...q.steps[0], do: 'talk' }; if (!s) return null; const spot = (a) => (typeof a === 'string' ? SPOTS[a] : a), near = (L) => L.filter(([a, b]) => this.open(a, b)).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0], out = { text: s.goal, at: null };
    if (s.do === 'talk') out.at = where(this.person(q, s)); if (s.do === 'run') out.at = where(this.w.items[s.take] ? s.who : s.from); if (s.do === 'go' || s.do === 'dance' || s.do === 'use') out.at = spot(s.at); if (s.do === 'ride') out.at = DOORS[s.n].at; if (s.do === 'game') out.at = SPOTS[GAMES[s.id]];
    if (s.do === 'get') { const got = this.w.q[q.id].got; out.at = near(s.at.filter((_, i) => !got.includes(i))); if (s.at.length > 1) out.n = [got.length, s.at.length]; } if (s.do === 'all') { const got = this.w.q[q.id].got, left = Object.keys(s.who).filter((k) => !got.includes(k)); out.at = near(left.map(where)); out.n = [got.length, Object.keys(s.who).length]; }
    if (s.do === 'count') { if (s.at) out.at = s.at; out.n = [Math.min(this.tally(s.of), s.n), s.n]; if (s.n === 1) delete out.n; if (s.of === 'lanterns') out.at = near(LANTERNS.filter((l) => !this.w.lanterns.includes(l.id)).map((l) => [l.x, l.z])); if (s.of === 'races' || s.of === 'silvers') out.at = near(RACES.map((r, i) => [r, i]).filter(([, i]) => (s.of === 'races' ? !this.w.races[i] : !(this.w.races[i]?.medal >= 2))).map(([r]) => r.start)); if (s.of === 'medals') out.at = near(Object.entries(GAMES).filter(([g]) => !(this.w.best[g] >= MEDALS[g][0])).map(([, a]) => SPOTS[a])); }
    if (s.can && this.wearing().can !== s.can) out.can = s.can; if (s.as && this.wearing().id !== s.as) out.as = s.as; if (s.night) out.night = s.night; return out;
  }
}
export const itemName = (i) => ITEMS[i]?.[0] || i;
