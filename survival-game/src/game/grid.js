// Walk grid over the whole map, built lazily in 64x64-tile blocks (1 tile = 2 m).
export const TILE = 2;
const HALF = 4096;
export const GW = (HALF * 2) / TILE; // tiles across
const BS = 64;                       // tiles per block side
const NB = GW / BS;

export class Grid {
  constructor(heightAt, slopeAt, solidAt = () => false) {
    this.heightAt = heightAt; this.slopeAt = slopeAt; this.solidAt = solidAt;
    this.blocks = new Map();
    this.talls = [];      // footprints of things tall enough to hide the camera (houses, towers)
    this.blockers = [];   // {x0,z0,x1,z1,test(x,z)->bool}
    this.openers = [];    // walkable overrides (docks)
  }
  toTile(x, z) { return [Math.floor((x + HALF) / TILE), Math.floor((z + HALF) / TILE)]; }
  center(i, j) { return { x: -HALF + (i + 0.5) * TILE, z: -HALF + (j + 0.5) * TILE }; }
  inside(i, j) { return i >= 0 && j >= 0 && i < GW && j < GW; }

  #block(bi, bj) {
    const k = bj * NB + bi;
    let b = this.blocks.get(k);
    if (b) return b;
    b = new Uint8Array(BS * BS);
    const x0 = -HALF + bi * BS * TILE, z0 = -HALF + bj * BS * TILE;
    for (let j = 0; j < BS; j++) for (let i = 0; i < BS; i++) {
      const x = x0 + (i + 0.5) * TILE, z = z0 + (j + 0.5) * TILE;
      const y = this.heightAt(x, z);
      let v = 0;
      if (y < 0.4) v = 1; else if (this.solidAt(x, z, y)) v = 2;
      b[j * BS + i] = v;
    }
    const x1 = x0 + BS * TILE, z1 = z0 + BS * TILE;
    for (const o of this.openers) if (o.x1 >= x0 && o.x0 <= x1 && o.z1 >= z0 && o.z0 <= z1) this.#apply(b, x0, z0, o, 0);
    for (const o of this.blockers) if (o.x1 >= x0 && o.z1 >= z0 && o.x0 <= x1 && o.z0 <= z1) this.#apply(b, x0, z0, o, 3);
    this.blocks.set(k, b);
    return b;
  }
  #apply(b, x0, z0, o, v) {
    for (let j = 0; j < BS; j++) for (let i = 0; i < BS; i++) {
      const x = x0 + (i + 0.5) * TILE, z = z0 + (j + 0.5) * TILE;
      if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue;
      if (o.test(x, z)) b[j * BS + i] = v;
    }
  }
  #restamp(o, v) {
    for (const [k, b] of this.blocks) {
      const bi = k % NB, bj = Math.floor(k / NB);
      const x0 = -HALF + bi * BS * TILE, z0 = -HALF + bj * BS * TILE;
      if (o.x1 >= x0 && o.z1 >= z0 && o.x0 <= x0 + BS * TILE && o.z0 <= z0 + BS * TILE) this.#apply(b, x0, z0, o, v);
    }
  }
  get(i, j) {
    if (!this.inside(i, j)) return 9;
    const b = this.#block((i / BS) | 0, (j / BS) | 0);
    return b[(j % BS) * BS + (i % BS)];
  }
  set(i, j, v) {
    if (!this.inside(i, j)) return;
    const b = this.#block((i / BS) | 0, (j / BS) | 0);
    b[(j % BS) * BS + (i % BS)] = v;
  }
  walkable(i, j) { return this.get(i, j) === 0; }

  // Is this spot inside a building's walls?
  tallAt(x, z) { for (const o of this.talls) if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && o.test(x, z)) return true; return false; }
  addCircle(x, z, r) {
    const o = { x0: x - r - 1, x1: x + r + 1, z0: z - r - 1, z1: z + r + 1, test: (px, pz) => Math.hypot(px - x, pz - z) <= r + 0.5 };
    this.blockers.push(o); this.#restamp(o, 3); return o;
  }
  addRect(x, z, w, d, rot = 0, opener = false) {
    const R = Math.hypot(w, d) / 2 + 1;
    const c = Math.cos(rot), s = Math.sin(rot);
    const o = { x, z, w, d, rot, x0: x - R, x1: x + R, z0: z - R, z1: z + R, test: (px, pz) => { const dx = px - x, dz = pz - z; const lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= w / 2 + 0.3 && Math.abs(lz) <= d / 2 + 0.3; } };
    if (opener) { this.openers.push(o); this.#restamp(o, 0); } else { this.blockers.push(o); this.#restamp(o, 3); }
    return o;
  }
  // Temporary single tile (fires).
  blockTile(x, z) { const [i, j] = this.toTile(x, z); const prev = this.get(i, j); this.set(i, j, 3); return () => this.set(i, j, prev); }

  // A*, 8 directions, no corner cutting. goal: {i,j,near:tiles} -> any walkable tile within `near` (Chebyshev) of target.
  findPath(si, sj, gi, gj, { near = 0, maxNodes = 30000 } = {}) {
    const goal = (i, j) => (near ? Math.max(Math.abs(i - gi), Math.abs(j - gj)) <= near && !(i === gi && j === gj && !this.walkable(gi, gj)) : i === gi && j === gj);
    if (!near && !this.walkable(gi, gj)) {
      let best = null, bd = 1e9;
      for (let r = 1; r < 10 && !best; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (this.walkable(gi + di, gj + dj)) { const d = di * di + dj * dj; if (d < bd) { bd = d; best = [gi + di, gj + dj]; } }
      }
      if (!best) return null;
      [gi, gj] = best;
    }
    if (goal(si, sj) && this.walkable(si, sj)) return [];
    const K = (i, j) => j * GW + i;
    const g = new Map(), came = new Map();
    const open = new MinHeap();
    const h = (i, j) => { const dx = Math.max(0, Math.abs(i - gi) - near), dz = Math.max(0, Math.abs(j - gj) - near); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const s = K(si, sj);
    g.set(s, 0); open.push(s, h(si, sj));
    let nodes = 0, bestK = s, bestH = h(si, sj);
    while (open.size && nodes++ < maxNodes) {
      const k = open.pop();
      const i = k % GW, j = (k / GW) | 0;
      if (goal(i, j)) return this.#rebuild(came, k);
      const gk = g.get(k);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (!this.walkable(ni, nj)) continue;
        if (di && dj && (!this.walkable(i + di, j) || !this.walkable(i, j + dj))) continue;
        const nk = K(ni, nj);
        const ng = gk + (di && dj ? 1.414 : 1);
        if (ng < (g.get(nk) ?? 1e9)) {
          g.set(nk, ng); came.set(nk, k);
          const hh = h(ni, nj);
          if (hh < bestH) { bestH = hh; bestK = nk; }
          open.push(nk, ng + hh);
        }
      }
    }
    return bestK === s ? null : this.#rebuild(came, bestK);
  }
  #rebuild(came, k) {
    const out = [];
    while (came.has(k)) { out.push([k % GW, (k / GW) | 0]); k = came.get(k); }
    return out.reverse();
  }
  // Straight line of sight on the grid (for archery).
  clearLine(i0, j0, i1, j1) {
    const n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0));
    for (let t = 1; t < n; t++) { const i = Math.round(i0 + (i1 - i0) * t / n), j = Math.round(j0 + (j1 - j0) * t / n); if (this.get(i, j) === 3) return false; }
    return true;
  }
}

class MinHeap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(k, p) {
    const a = this.k, b = this.p; a.push(k); b.push(p);
    let i = a.length - 1;
    while (i > 0) { const q = (i - 1) >> 1; if (b[q] <= b[i]) break; [a[q], a[i]] = [a[i], a[q]]; [b[q], b[i]] = [b[i], b[q]]; i = q; }
  }
  pop() {
    const a = this.k, b = this.p; const top = a[0];
    const lk = a.pop(), lp = b.pop();
    if (a.length) {
      a[0] = lk; b[0] = lp; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && b[l] < b[m]) m = l;
        if (r < a.length && b[r] < b[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; [b[m], b[i]] = [b[i], b[m]]; i = m;
      }
    }
    return top;
  }
}
