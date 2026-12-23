import * as THREE from 'three';
import { Person, MASKS, COATS } from '../people.js';
import { FOLK, LOOK, MURMURS } from './folk.js';
import { SPOTS, WALKS, areaAt } from './map.js';

// Where everybody is. A person's place depends only on the time of night, so every night is the same.
const AMBER = new THREE.Color(1, 0.62, 0.24), PACE = 1.5, TOWER = [0, -101];
export class Crowd {
  // me: what the player is wearing, for the echo that waits under the clock
  constructor(ground, scene, story, me) {
    this.me = me;
    this.g = ground; this.scene = scene; this.story = story; this.bodies = new Map(); this.ways = {};
    const was = ground.chimes; ground.setChimes(99);
    for (const [id, f] of Object.entries(FOLK)) this.ways[id] = f.way.map(([at, spot], i) => { const to = SPOTS[spot]; if (!i) return { at, to, path: null, len: 0 }; const from = SPOTS[f.way[i - 1][1]], path = [from, ...ground.route(ground.field(...to), ...from)]; let len = 0; const c = path.map((p, k) => (k ? (len += Math.hypot(p[0] - path[k - 1][0], p[1] - path[k - 1][1])) : 0)); return { at, to, path, c, len }; });
    ground.setChimes(was);
    // Visitors stroll up and down the paths.
    this.visitors = WALKS.map((w) => { let len = 0; const c = w.map((p, k) => (k ? (len += Math.hypot(p[0] - w[k - 1][0], p[1] - w[k - 1][1])) : 0)); return { path: w, c, len }; }).filter((w) => w.len > 26).flatMap((w, i) => [0, 1].map((k) => ({ ...w, id: `v${i}${k}`, off: k * w.len * 0.9 + i * 7, pace: 1.05 + ((i * 7 + k * 3) % 5) * 0.12, side: k ? 1.1 : -1.1, n: i * 2 + k })));
  }
  along(w, d) { let i = 1; while (i < w.c.length - 1 && w.c[i] < d) i++; const a = w.path[i - 1], b = w.path[i], k = Math.min(1, Math.max(0, (d - w.c[i - 1]) / (w.c[i] - w.c[i - 1] || 1))); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0], b[1] - a[1]]; }
  // Somebody's place at a time of night, or null if they aren't about.
  place(id, t) {
    const S = this.story; if (id === 'you') return S.done('ottoline') && !S.done('you') ? TOWER : null;
    if (id === 'vane') { if (S.done('vane')) return SPOTS.hands; const q = S.w.q.vane; return q && q.i >= 4 ? SPOTS.hands : null; }
    if (S.flag('gathered') && !S.flag('dawn') && S.woke(id)) { const L = S.w.woke, i = L.indexOf(id), a = -0.35 + (i / Math.max(1, L.length - 1)) * (Math.PI + 0.7), r = this.party ? 4 + (i % 2) * 1.5 : 8 + (i % 2) * 1.7; return [Math.cos(a) * r, -94 + Math.sin(a) * r * 0.8]; }
    if (S.flag('twins') && (id === 'jot' || id === 'tittle')) return [SPOTS.fire[0] + (id === 'jot' ? -0.8 : 0.8), SPOTS.fire[1]];
    if (S.flag('waltz') && (id === 'edie' || id === 'tom')) return [SPOTS.bandstand[0] + (id === 'edie' ? -0.55 : 0.55), SPOTS.bandstand[1]];
    let w = this.ways[id][0]; for (const s of this.ways[id]) if (s.at <= t) w = s; if (!w.path) return w.to; const d = (t - w.at) * PACE; return d >= w.len ? w.to : this.along(w, d);
  }
  body(id, look) { let b = this.bodies.get(id); if (!b) { b = id === 'you' ? new Person(this.me(), { echo: AMBER }) : new Person(look()); b.root.visible = false; this.scene.add(b.root); this.bodies.set(id, b); this.made = true; } return b; }
  hide() { for (const b of this.bodies.values()) b.root.visible = false; }
  // near: who is close enough to draw, nearest first
  update(dt, t, x, z, talking, all = false) {
    const L = []; for (const id of [...Object.keys(FOLK), 'you']) { const p = this.place(id, t); if (!p) { const b = this.bodies.get(id); if (b) b.root.visible = false; continue; } const a = areaAt(p[0], p[1]); L.push({ id, x: p[0], z: p[1], d: Math.hypot(p[0] - x, p[1] - z), open: !a || a.need <= this.story.w.chimes.length }); }
    const V = this.visitors.map((v) => { const s = v.off + t * v.pace, k = s % (2 * v.len), d = k < v.len ? k : 2 * v.len - k, [a, b, dx, dz] = this.along(v, d), l = Math.hypot(dx, dz) || 1; return { id: v.id, v, x: a - (dz / l) * v.side, z: b + (dx / l) * v.side }; }).map((o) => ({ ...o, d: Math.hypot(o.x - x, o.z - z) })).filter((o) => { const a = areaAt(o.x, o.z); return a && a.need <= this.story.w.chimes.length; });
    L.sort((a, b) => a.d - b.d); V.sort((a, b) => a.d - b.d); const show = [...L.filter((o) => o.d < 40).slice(0, all ? 28 : 9), ...(all ? [] : V.filter((o) => o.d < 30).slice(0, 5))], seen = new Set(show.map((o) => o.id)); this.made = false;
    for (const [id, b] of this.bodies) if (!seen.has(id)) b.root.visible = false;
    for (const o of show) {
      if (this.made && !this.bodies.has(o.id) && o.d > 6) continue; const fresh = !this.bodies.get(o.id)?.root.visible, b = this.body(o.id, () => (o.v ? { ...MASKS[(o.v.n * 5 + 1) % 18], coat: COATS[1 + (o.v.n * 3) % 11][1], hat: [null, 'bowler', null, 'beret', 'cone', null, 'flowers'][o.v.n % 7], size: [0.94 + (o.v.n % 3) * 0.05, 0.92 + (o.v.n % 4) * 0.05], lo: true } : LOOK(o.id))); o.b = b; b.root.visible = true; if (fresh) b.place(o.x, o.z);
      b.dancing = (this.story.flag('waltz') && (o.id === 'edie' || o.id === 'tom')) || (o.id === 'sol' && Math.floor(t / 20) % 2 === 0) || !!this.party; b.folded = ['grimble', 'bruno', 'bramble'].includes(o.id) && !talking;
      const face = this.party ? null : this.lookTo?.id === o.id ? this.lookTo.a : o.d < 5.5 ? Math.atan2(x - o.x, z - o.z) : o.id === 'edie' && this.story.flag('waltz') ? Math.PI / 2 : o.id === 'tom' && this.story.flag('waltz') ? -Math.PI / 2 : b.home ?? 0; b.update(dt, o.x, o.z, { face });
    }
    return (this.show = show.filter((o) => o.b));
  }
  murmur(n) { return MURMURS[n % MURMURS.length]; }
}
