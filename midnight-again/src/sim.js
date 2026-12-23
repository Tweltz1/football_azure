import { TILE, HZ } from './levels.js';

// The rules of the game, with no graphics. The page, the tests and the stranger checks all run this.
export const SPEED = 5;
const R = 0.34;                       // how wide a person is, for bumping into things
const TRAIN = { speed: 17, len: 13, lead: 12, half: 1.25 };

export class Sim {
  constructor(level, { shared = false } = {}) {
    this.level = level; this.shared = shared;
    this.h = level.map.length; this.w = level.map[0].length;
    this.cells = []; this.parts = [];
    level.map.forEach((row, r) => [...row].forEach((c, q) => {
      const k = level.key[c];
      const cell = { q, r, x: (q - (this.w - 1) / 2) * TILE, z: (r - (this.h - 1) / 2) * TILE, c, ...(k || {}) };
      if (!k) cell.t = c === '#' ? 'wall' : c === ' ' ? 'water' : c === '=' ? 'track' : c === 'X' ? 'exit' : 'floor';
      if (c === 'P') this.start = cell;
      if (c === 'X') this.exit = cell;
      if (cell.t === 'flame') this.home = cell;
      if (cell.t === 'track') this.trackZ = cell.z;
      if (k) this.parts.push(cell);
      this.cells.push(cell);
    }));
    this.reset();
  }

  reset() {
    this.t = 0; this.won = false; this.hit = new Set();
    this.on = {};
    for (const p of this.parts) { p.down = false; p.lit = false; p.open = false; p.wrong = false; }
    this.flame = this.home ? { by: null, last: null, since: 9, left: 0, x: this.home.x, z: this.home.z } : null;
  }

  cell(x, z) {
    const q = Math.round(x / TILE + (this.w - 1) / 2), r = Math.round(z / TILE + (this.h - 1) / 2);
    return q < 0 || r < 0 || q >= this.w || r >= this.h ? null : this.cells[r * this.w + q];
  }
  blocked(cell, from, can) {
    if (!cell || cell.t === 'wall' || cell.t === 'water') return true;
    if (cell.t === 'gate' || cell.t === 'bridge') return !cell.open && cell !== from;
    if (cell.t === 'pass') return cell.can !== can && cell !== from;
    return false;
  }
  // Slide a body along fences instead of sticking to them.
  move(b, dx, dz) {
    const from = this.cell(b.x, b.z);
    const free = (x, z) => ![[-R, -R], [R, -R], [-R, R], [R, R]].some(([a, c]) => this.blocked(this.cell(x + a, z + c), from, b.can));
    if (free(b.x + dx, b.z)) b.x += dx;
    if (free(b.x, b.z + dz)) b.z += dz;
  }

  // Seconds until the next train reaches the middle, and where its nose is now (null when it's away).
  train(t = this.t) {
    if (!this.level.train) return null;
    const reach = (this.w * TILE) / 2 + TRAIN.lead;
    for (const at of this.level.train) {
      const nose = (t - at) * TRAIN.speed;
      if (nose > -reach && nose - TRAIN.len < reach) return { nose, tail: nose - TRAIN.len, soon: at - t };
      if (at > t) return { nose: null, soon: at - t };
    }
    return { nose: null, soon: 99 };
  }

  // bodies: [{ id, x, z, can: what their mask can do, who: 'me' | 'echo' | 'stranger' | 'live' }]
  step(dt, bodies) {
    this.t += dt; const t = this.t; this.hit.clear();
    const near = (b, c, d) => Math.hypot(b.x - c.x, b.z - c.z) < d;
    for (const p of this.parts) {
      if (p.t !== 'plate') continue;
      const here = bodies.filter((b) => near(b, p, 0.95));
      const ok = p.other && !this.shared ? here.filter((b) => b.who === 'stranger') : p.can ? here.filter((b) => b.can === p.can) : here;
      p.down = ok.length > 0; p.wrong = !ok.length && here.length > 0;
    }
    for (const p of this.parts) if (p.t === 'lamp' && p.can && !p.lit && bodies.some((b) => b.can === p.can && near(b, p, 1.6))) p.lit = true;
    const f = this.flame;
    if (f) {
      f.since += dt;
      const carrier = f.by && bodies.find((b) => b.id === f.by);
      const take = (b) => { f.last = f.by; f.by = b.id; f.since = 0; f.left = this.level.life; f.x = b.x; f.z = b.z; };
      if (f.by && !carrier) f.by = null;
      if (!f.by) {
        f.x = this.home.x; f.z = this.home.z;
        // Friends on other phones say for themselves when they take it (see net.js).
        const b = f.since > 0.6 && bodies.find((o) => o.who !== 'live' && near(o, f, 1.15));
        if (b) take(b);
      } else {
        f.left -= dt; f.x = carrier.x; f.z = carrier.z;
        const lamp = this.parts.find((p) => p.t === 'lamp' && !p.lit && near(carrier, p, 1.35));
        const b = f.since > 0.35 && bodies.find((o) => o.who !== 'live' && o.id !== f.by && !(o.id === f.last && f.since < 2.5) && near(o, f, 1.1));
        if (lamp) { lamp.lit = true; f.by = null; f.last = null; f.since = 0; }
        else if (b) take(b);
        else if (f.left <= 0) { f.by = null; f.last = null; f.since = 0; }
      }
    }
    const all = {};
    for (const p of this.parts) if (p.g && (p.t === 'plate' || p.t === 'lamp')) all[p.g] = (all[p.g] ?? true) && (p.down || p.lit);
    this.on = all;
    for (const p of this.parts) {
      if (p.t === 'gate') p.open = !!all[p.g];
      if (p.t === 'bridge') p.open = p.on ? p.on.some(([a, b]) => t >= a && t < b) : !!all[p.g];
    }
    const tr = this.train();
    for (const b of bodies) {
      if (b.who !== 'me') continue;
      const c = this.cell(b.x, b.z);
      if (tr && tr.nose !== null && Math.abs(b.z - this.trackZ) < TRAIN.half && b.x < tr.nose + 0.4 && b.x > tr.tail - 0.4) this.hit.add(b.id);
      if (c && c.t === 'bridge' && !c.open) this.hit.add(b.id);
      if (near(b, this.exit, 0.9)) this.won = true;
    }
  }
}

// ---- Echoes: a night, ten samples a second, as whole numbers (5 cm steps) ----
export class Recorder {
  constructor() { this.a = []; }
  add(t, b) { while (this.a.length / 2 <= t * HZ) this.a.push(Math.round(b.x * 20), Math.round(b.z * 20)); }
}
export function at(track, t, out = {}) {
  const n = track.length / 2, f = Math.max(0, Math.min(n - 1, t * HZ)), i = Math.floor(f), j = Math.min(n - 1, i + 1);
  let k = f - i;
  const ax = track[i * 2] / 20, az = track[i * 2 + 1] / 20, bx = track[j * 2] / 20, bz = track[j * 2 + 1] / 20;
  if (Math.hypot(bx - ax, bz - az) > 1.5) k = k < 0.5 ? 0 : 1;   // sent back to the entrance: jump, don't slide
  out.x = ax + (bx - ax) * k; out.z = az + (bz - az) * k;
  return out;
}

// Is this a possible night on this ride? The server runs the same checks before it keeps a stranger's echo.
export function helps(level, track) {
  const s = new Sim(level), p = s.parts.find((q) => q.other);
  let n = 0;
  for (let i = 0; i < track.length; i += 2) if (p && Math.hypot(track[i] / 20 - p.x, track[i + 1] / 20 - p.z) < 0.95) n++;
  return n / HZ;
}
