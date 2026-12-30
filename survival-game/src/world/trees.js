import * as THREE from 'three';
import { makePaintTexture } from './textures.js';
import { height, slope, lakeR, SPOTS } from './heightfield.js';
import { rand, noise, fbm } from './noise.js';

// ---------------------------------------------------------------------------------------------
// Trees are built from a trunk with bark plus many small alpha-cut "cards" (branch sprays of
// needles or clusters of leaves) painted into one texture atlas, the way real-time foliage is
// usually done. Atlas layout (u, v):
//   needles  u 0..0.5, v 0.5..1     leaves  u 0..0.5, v 0..0.5
//   bark     u 0.5..1, v 0.25..1    white   u 0.5..1, v 0..0.25 (for plain vertex-coloured parts)
const ATLAS = { needle: [0, 0.5, 0.5, 1], leaf: [0, 0, 0.5, 0.5], bark: [0.5, 0.25, 1, 1], white: [0.62, 0.05, 0.88, 0.2] };

function makeAtlas() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // white block
  g.fillStyle = '#fff'; g.fillRect(N / 2, N * 0.75, N / 2, N / 4);
  // bark: vertical furrows
  const bx = N / 2, bw = N / 2, by = 0, bh = N * 0.75;
  g.fillStyle = '#8a7a68'; g.fillRect(bx, by, bw, bh);
  for (let i = 0; i < 900; i++) {
    const x = bx + r() * bw, y = by + r() * bh, len = 20 + r() * 90, w = 2 + r() * 7, k = r();
    g.fillStyle = k < 0.5 ? `rgba(40,30,22,${0.25 + r() * 0.4})` : `rgba(190,175,155,${0.1 + r() * 0.25})`;
    g.fillRect(x, y, w, len);
  }
  // needle bough: a twig running left to right with side twigs raking forward, each one bristling
  // with short needles. The gaps between side twigs stay clear, so sky shows through the bough.
  const nx = 0, ny = 0, nw = N / 2, nh = N / 2, mid = ny + nh / 2;
  const needles = (x0, y0, x1, y1, len, count) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    for (let i = 0; i < count; i++) {
      const t = r(), px = x0 + dx * t, py = y0 + dy * t, sidek = r() < 0.5 ? -1 : 1;
      const a = Math.atan2(uy, ux) + sidek * (0.55 + r() * 0.5), l = len * (0.6 + r() * 0.6);
      const gr = 70 + r() * 62;
      g.strokeStyle = `rgb(${28 + r() * 22},${gr},${36 + r() * 22})`;
      g.lineWidth = 2.6 + r() * 2.2;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
    }
  };
  const twig = (x0, y0, x1, y1, w) => { g.strokeStyle = '#4a3726'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const SIDE = 11;
  for (let k = 0; k < SIDE; k++) {
    const t = 0.08 + (k / SIDE) * 0.8 + r() * 0.03, bx = nx + 6 + t * (nw - 20);
    const reachT = (1 - t * 0.6) * nh * 0.4 * (0.8 + r() * 0.35);
    for (const sgn of [-1, 1]) {
      const ex = bx + reachT * 0.75, ey = mid + sgn * reachT;
      needles(bx, mid, ex, ey, 20, 230);
      twig(bx, mid, ex, ey, 2.2);
      // a few small shoots off each side twig
      const mx = (bx + ex) / 2, my = (mid + ey) / 2;
      needles(mx, my, mx + reachT * 0.5, my + sgn * reachT * 0.12, 16, 90);
    }
  }
  needles(nx + 6, mid, nx + nw * 0.96, mid, 18, 380);
  twig(nx, mid, nx + nw * 0.94, mid, 5);
  // leaf clusters: many small rounded leaves in a loose ball
  const lx = 0, ly = N / 2, lw = N / 2, lh = N / 2;
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * lw * 0.42;
    const x = lx + lw / 2 + Math.cos(a) * d, y = ly + lh / 2 + Math.sin(a) * d * 0.9;
    const sz = 14 + r() * 12, rot = r() * Math.PI;
    const light = 0.75 + r() * 0.5 - d / (lw * 0.42) * 0.25;
    g.fillStyle = `rgb(${Math.floor(76 * light)},${Math.floor(118 * light)},${Math.floor(46 * light)})`;
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, sz, sz * 0.5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(30,50,20,0.5)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-sz, 0); g.lineTo(sz, 0); g.stroke(); g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// Small mesh builder: collects positions, normals, uvs and colours, then makes one geometry.
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.idx = []; }
  vert(p, n, uv, col) { this.p.push(...p); this.n.push(...n); this.uv.push(...uv); this.c.push(...col); return this.p.length / 3 - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
  // A solid low-poly lump: any three.js geometry, flat shaded, one colour with a little per-face variation.
  solid(geo, matrix, col, vary = 0.07, seed = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matrix); g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal;
    const uv = [(ATLAS.white[0] + ATLAS.white[2]) / 2, (ATLAS.white[1] + ATLAS.white[3]) / 2];
    let s = seed * 7919 + 13;
    for (let i = 0; i < P.count; i += 3) {
      s = (s * 9301 + 49297) % 233280;
      // faces that look up are lighter, faces that look down darker, like a painted model
      const k = 1 + (s / 233280 - 0.5) * 2 * vary + N.getY(i) * 0.16;
      const base = this.p.length / 3;
      for (let j = 0; j < 3; j++) this.vert([P.getX(i + j), P.getY(i + j), P.getZ(i + j)], [N.getX(i + j), N.getY(i + j), N.getZ(i + j)], uv, col.map((x) => x * k));
      this.idx.push(base, base + 1, base + 2);
    }
    g.dispose();
  }
  // A tapered trunk or limb from a to b, with bark UVs.
  limb(a, b, r0, r1, col, sides = 7, region = ATLAS.bark) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const dir = B.clone().sub(A).normalize();
    const side = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(dir, side).normalize(), v = new THREE.Vector3().crossVectors(dir, u);
    const base = this.p.length / 3;
    const [u0, v0, u1, v1] = region;
    for (let ring = 0; ring < 2; ring++) {
      const C = ring ? B : A, R = ring ? r1 : r0;
      for (let k = 0; k <= sides; k++) {
        const ang = k / sides * Math.PI * 2;
        const n = u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(v, Math.sin(ang));
        const P = C.clone().addScaledVector(n, R);
        const shade = ring ? 1 : 0.7;
        this.vert(P.toArray(), n.toArray(), [u0 + (u1 - u0) * k / sides, v0 + (v1 - v0) * ring], col.map((x) => x * shade));
      }
    }
    for (let k = 0; k < sides; k++) {
      const a0 = base + k, a1 = base + k + 1, b0 = base + sides + 1 + k, b1 = b0 + 1;
      this.idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  // A flat card spanning from `o` along `along` (length L) and `across` (width W), centred across.
  card(o, along, across, L, W, region, nrm, colIn, colOut, mirror = false) {
    const [u0, v0, u1, v1] = region;
    const O = new THREE.Vector3(...o), D = along.clone().normalize().multiplyScalar(L), X = across.clone().normalize().multiplyScalar(W / 2);
    const corners = [O.clone().sub(X), O.clone().add(X), O.clone().add(D).add(X), O.clone().add(D).sub(X)];
    const uvs = mirror ? [[u0, v1], [u0, v0], [u1, v0], [u1, v1]] : [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
    const base = this.p.length / 3;
    corners.forEach((P, i) => this.vert(P.toArray(), nrm(P).toArray(), uvs[i], i < 2 ? colIn : colOut));
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // A square card centred on c, facing roughly `face`.
  blob(c, size, face, up, region, nrm, col) {
    const C = new THREE.Vector3(...c);
    const X = new THREE.Vector3().crossVectors(up, face).normalize().multiplyScalar(size / 2), Y = up.clone().normalize().multiplyScalar(size / 2);
    const corners = [C.clone().sub(X).sub(Y), C.clone().add(X).sub(Y), C.clone().add(X).add(Y), C.clone().sub(X).add(Y)];
    const [u0, v0, u1, v1] = region;
    const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const base = this.p.length / 3;
    corners.forEach((P, i) => this.vert(P.toArray(), nrm(P).toArray(), uvs[i], col.map((x) => x * (i < 2 ? 0.8 : 1.08))));
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
// A colour as [r, g, b] times k. Pass a hex, or an array of multipliers (these may go past 1 to push the leaf texture toward yellow or red).
const rgb = (hex, k = 1) => { if (Array.isArray(hex)) return hex.map((v) => v * k); const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const prng = (seed) => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// Conifers: a straight trunk with whorls of needle sprays. Each kind has its own outline:
// pine is open with a bare lower trunk, spruce is a narrow dark spire with drooping boughs,
// fir is a full, even cone. Boughs vary in length and some are missing, so no two rings match.
// Height is 1 unit; instances scale it up. Normals point out from the crown so it lights softly.
export function pineGeometry(seed = 1, whorls = 9, perWhorl = 5, o = {}) {
  const { start = 0.2, reach = 0.27, droop = 0.25, tint = 0xffffff, bark = 0x6a5848, taper = 0.95, trunk = 0.016, gaps = 0.12, lift = 0.35, snow = false } = o;
  const r = prng(seed), b = new Builder(), T = (k) => rgb(tint, k);
  b.limb([0, -0.02, 0], [0, 0.5, 0], trunk, trunk * 0.62, rgb(bark), 7);
  b.limb([0, 0.5, 0], [0, 0.98, 0], trunk * 0.62, 0.003, rgb(bark), 6);
  const crownN = (P) => new THREE.Vector3(P.x, (P.y - 0.45) * 0.55 + 0.35, P.z).normalize();
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1);
    const y = start + t * (0.96 - start) + (r() - 0.5) * 0.02;
    const L0 = 0.05 + reach * Math.pow(1 - t, taper);
    const n = Math.max(3, Math.round(perWhorl * (1 - t * 0.4)));
    for (let k = 0; k < n; k++) {
      if (t < 0.85 && r() < gaps) { r(); r(); continue; }
      const a = (k / n) * Math.PI * 2 + w * 0.9 + r() * 0.5;
      const L = L0 * (0.75 + r() * 0.45);
      const dr = -droop - (1 - t) * droop + r() * 0.1;
      const along = new THREE.Vector3(Math.cos(a), dr, Math.sin(a));
      const across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      const dark = 0.55 + t * 0.25, lite = 0.95 + t * 0.2;
      b.card([0, y, 0], along, across, L, L * 0.95, ATLAS.needle, crownN, T(dark), T(lite), k % 2 === 1);
      // a second spray tipped up a little so the tree has body seen from the side
      const along2 = along.clone(); along2.y += lift;
      const across2 = new THREE.Vector3().crossVectors(along2, across).normalize();
      b.card([0, y + 0.01, 0], along2, across2, L * 0.9, L * 0.7, ATLAS.needle, crownN, T(dark), T(lite));
      // snow lying along the top of the bough
      if (snow) { const e = [along.x * L * 0.85, y + along.y * L * 0.85 + 0.012, along.z * L * 0.85]; b.limb([0, y + 0.014, 0], e, 0.018, 0.006, rgb(0xf4f8ff, 1.15), 5, ATLAS.white); }
    }
  }
  // a leader spike at the top
  b.card([0, 0.93, 0], new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), 0.08, 0.05, ATLAS.needle, crownN, T(0.9), T(1.1));
  b.card([0, 0.93, 0], new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), 0.08, 0.05, ATLAS.needle, crownN, T(0.9), T(1.1));
  return b.geometry();
}
const SPRUCE = { start: 0.1, reach: 0.17, droop: 0.42, tint: 0xb4d4d2, bark: 0x5a4a40, taper: 0.8, gaps: 0.05, lift: 0.2 };
const FIR = { start: 0.12, reach: 0.24, droop: 0.12, tint: 0xd8f0b8, bark: 0x77695c, taper: 1.15, gaps: 0.04, lift: 0.45, trunk: 0.02 };
const PINE = { start: 0.34, reach: 0.25, droop: 0.12, tint: 0xf0e8c0, bark: 0x8a5a40, taper: 0.55, gaps: 0.25, trunk: 0.02 };
export function spruceGeometry(seed = 6, whorls = 12, per = 5) { return pineGeometry(seed, whorls, per, SPRUCE); }
// Frosthelm conifers carry snow on every bough.
export function snowSpruceGeometry(seed = 6, whorls = 12, per = 5) { return pineGeometry(seed, whorls, per, { ...SPRUCE, tint: 0xa8c4c8, snow: true }); }
export function snowFirGeometry(seed = 8, whorls = 10, per = 6) { return pineGeometry(seed, whorls, per, { ...FIR, tint: 0xb8d0b0, snow: true }); }
export function firGeometry(seed = 8, whorls = 10, per = 6) { return pineGeometry(seed, whorls, per, FIR); }
// The marked pine groves keep the classic full shape; wild pines are the tall, open, red-barked kind.
export function scotsPineGeometry(seed = 2, whorls = 7, per = 5) { return pineGeometry(seed, whorls, per, PINE); }

// Broadleaf: a trunk that forks into limbs, with leaf clusters gathered into a few lobes so the
// crown has dips and bulges like a real one. Options shape each kind (oak, birch, maple, poplar, willow).
function leafTree(seed, { trunkH = 0.42, crown = [0, 0.66, 0], R = 0.32, squash = 0.8, clusters = 28, size = 0.23, bark = 0x7a6450, hang = 0, leaf = 0xffffff, lobes = 4, trunkR = 0.045, limbs = 5, lean = 0 }) {
  const r = prng(seed), b = new Builder(), T = (k) => rgb(leaf, k);
  const top = [lean * 0.5, trunkH, 0];
  b.limb([0, -0.02, 0], top, trunkR, trunkR * 0.66, rgb(bark), 8);
  const C = new THREE.Vector3(...crown); C.x += lean;
  // lobes: off-centre heaps of leaves, each on its own limb
  const L = [];
  for (let i = 0; i < lobes; i++) {
    const a = i / lobes * Math.PI * 2 + r() * 0.9, d = lobes > 1 ? R * (0.35 + r() * 0.3) : 0;
    L.push({ c: new THREE.Vector3(C.x + Math.cos(a) * d, C.y + (r() - 0.4) * R * squash * 0.7, C.z + Math.sin(a) * d), r: R * (lobes > 1 ? 0.55 + r() * 0.25 : 1) });
  }
  for (let i = 0; i < limbs; i++) {
    const l = L[i % L.length], k = 0.75 + r() * 0.2;
    const mid = [top[0] + (l.c.x - top[0]) * 0.5, trunkH + (l.c.y - trunkH) * 0.45, (l.c.z) * 0.5];
    b.limb([top[0], trunkH * 0.9, 0], mid, trunkR * 0.58, trunkR * 0.3, rgb(bark), 5);
    b.limb(mid, [top[0] + (l.c.x - top[0]) * k, l.c.y + l.r * 0.2, l.c.z * k], trunkR * 0.3, trunkR * 0.12, rgb(bark), 4);
  }
  b.limb([top[0], trunkH * 0.9, 0], [C.x, C.y + R * squash * 0.6, C.z], trunkR * 0.5, trunkR * 0.12, rgb(bark), 5);
  // Normals lean well upward, so the whole crown catches the sky and the underside is never black.
  const nrm = (P) => new THREE.Vector3((P.x - C.x) * 0.6, Math.abs(P.y - C.y) / squash * 0.5 + R * 0.9, (P.z - C.z) * 0.6).normalize();
  // A shaded leafy core inside each lobe, so sky never shows straight through the middle of a crown.
  if (!hang) for (const l of L) {
    const core = new THREE.IcosahedronGeometry(1, 0), cp = core.attributes.position, base = b.p.length / 3;
    const [u0, v0, u1, v1] = ATLAS.white, uv = [(u0 + u1) / 2, (v0 + v1) / 2];
    for (let k = 0; k < cp.count; k++) {
      const wob = 0.56 + 0.06 * Math.sin(cp.getX(k) * 7.1 + l.r * 40) * Math.cos(cp.getZ(k) * 6.3 + cp.getY(k) * 5.2);   // same for shared corners, so no cracks
      const P = new THREE.Vector3(l.c.x + cp.getX(k) * l.r * wob, l.c.y + cp.getY(k) * l.r * wob * squash, l.c.z + cp.getZ(k) * l.r * wob);
      const hgt = THREE.MathUtils.clamp((P.y - (C.y - R * squash)) / (2 * R * squash), 0, 1);
      // lit only by the sky from below, like the shade deep inside real foliage
      const n = new THREE.Vector3(cp.getX(k) * 0.35, -1, cp.getZ(k) * 0.35).normalize();
      b.vert(P.toArray(), n.toArray(), uv, T(0.55 + 0.35 * hgt).map((v, j) => v * [0.3, 0.46, 0.22][j]));
    }
    const ix = core.index ? core.index.array : [...Array(cp.count).keys()];
    for (const v of ix) b.idx.push(base + v);
  }
  clusters = Math.round(clusters * 1.7);
  for (let i = 0; i < clusters; i++) {
    const l = L[i % L.length];
    // points spread through the lobe, biased to the outside
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rad = l.r * (0.5 + 0.5 * Math.sqrt(r()));
    const sn = Math.sqrt(1 - u * u);
    const P = [l.c.x + Math.cos(th) * sn * rad, l.c.y + u * rad * squash, l.c.z + Math.sin(th) * sn * rad];
    const out = new THREE.Vector3(P[0] - C.x, P[1] - C.y, P[2] - C.z).normalize();
    const hgt = THREE.MathUtils.clamp((P[1] - (C.y - R * squash)) / (2 * R * squash), 0, 1);
    const shade = (0.62 + 0.5 * hgt) * (0.9 + r() * 0.2);
    const sz = size * (0.8 + r() * 0.5);
    b.blob(P, sz, out, new THREE.Vector3(r() - 0.5, 1, r() - 0.5), ATLAS.leaf, nrm, T(shade));
    // crossed partner so clusters have depth from any angle
    const side = new THREE.Vector3().crossVectors(out, new THREE.Vector3(0, 1, 0)).normalize();
    if (side.lengthSq() > 0.01) b.blob(P, sz * 0.9, side, new THREE.Vector3(0, 1, 0), ATLAS.leaf, nrm, T(shade * 0.95));
    if (hang) {
      // willow: trailing curtains of leaves
      const tp = [P[0] * 1.05, P[1], P[2] * 1.05];
      b.card(tp, new THREE.Vector3(0, -1, 0), new THREE.Vector3(-out.z, 0, out.x), hang * (0.6 + r() * 0.6), sz * 0.6, ATLAS.leaf, nrm, T(shade), T(shade * 0.8));
    }
  }
  return b.geometry();
}
const OAK = { trunkH: 0.36, R: 0.36, squash: 0.72, clusters: 34, size: 0.28, leaf: [1.15, 1.15, 1.0], trunkR: 0.055, bark: 0x6e5a48, lobes: 5, limbs: 6 };
const BIRCH = { trunkH: 0.46, crown: [0, 0.72, 0], R: 0.24, squash: 1.1, clusters: 26, size: 0.2, trunkR: 0.022, bark: [2.3, 2.3, 2.2], leaf: [1.75, 1.6, 0.7], lobes: 3, limbs: 3, lean: 0.05 };
const MAPLE = { trunkH: 0.34, crown: [0, 0.64, 0], R: 0.34, squash: 0.9, clusters: 32, size: 0.28, trunkR: 0.045, bark: 0x6a5a52, leaf: [2.5, 1.05, 0.5], lobes: 4, limbs: 5 };
const POPLAR = { trunkH: 0.22, crown: [0, 0.6, 0], R: 0.14, squash: 2.6, clusters: 28, size: 0.2, trunkR: 0.03, bark: [1.5, 1.5, 1.35], leaf: [1.3, 1.45, 0.8], lobes: 1, limbs: 2 };
export function oakGeometry(seed = 3) { return leafTree(seed, OAK); }
export function birchGeometry(seed = 11) { return leafTree(seed, BIRCH); }
export function mapleGeometry(seed = 13) { return leafTree(seed, MAPLE); }
export function poplarGeometry(seed = 17) { return leafTree(seed, POPLAR); }

// Shared by every tree: fades (dithers) trees that sit between the camera and the player.
// Wind clock shared by every tree (the game advances it each frame).
export const WIND = { value: 0 };
export const SEE_THROUGH = { cam: { value: new THREE.Vector3() }, target: { value: new THREE.Vector3(0, -1e5, 0) } };
export function addSeeThrough(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.stCam = SEE_THROUGH.cam; sh.uniforms.stTarget = SEE_THROUGH.target; sh.uniforms.stWind = WIND;
    // Wind: the whole tree leans and rocks from the root, boughs bob, and the leaves at the tips flutter.
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        #ifdef USE_INSTANCING
          vec2 wo = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 wo = vec2(modelMatrix[3][0], modelMatrix[3][2]);
        #endif
        float ph = wo.x * 0.11 + wo.y * 0.13;
        float gust = sin(stWind * 0.9 - (wo.x * 0.8 + wo.y * 0.6) * 0.035) * 0.5 + 0.5;
        float hgt = max(position.y, 0.0), out_ = length(position.xz);
        float lean = hgt * hgt * 0.0011 * (0.35 + gust) + sin(stWind * 1.3 + ph) * hgt * hgt * 0.0005;
        transformed.x += lean * 0.8 + sin(stWind * 2.6 + ph + position.y * 0.9) * out_ * 0.03 * (0.4 + gust);
        transformed.z += lean * 0.6 + cos(stWind * 2.2 + ph * 1.3 + position.y * 1.1) * out_ * 0.025 * (0.4 + gust);
        transformed.y += sin(stWind * 1.8 + ph + out_ * 1.6 + position.y * 0.5) * out_ * 0.035 * (0.4 + gust)
          + sin(stWind * 5.3 + position.x * 3.1 + position.z * 2.7 + ph) * smoothstep(0.6, 2.4, out_) * 0.022;
      }`);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStW; uniform float stWind;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n vStW = (modelMatrix * wq).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vStW; uniform vec3 stCam; uniform vec3 stTarget;')
      .replace('void main() {', `void main() {
        {
          vec3 seg = stTarget - stCam; float L2 = dot(seg, seg);
          float t = clamp(dot(vStW - stCam, seg) / L2, 0.0, 1.0);
          float dl = length(vStW - (stCam + seg * t));
          float fade = (1.0 - smoothstep(3.0, 6.5, dl)) * step(t, 0.93) * smoothstep(0.0, 0.05, t);
          fade = max(fade, 1.0 - smoothstep(6.0, 15.0, length(vStW - stCam)));
          vec2 q = floor(gl_FragCoord.xy);
          float dith = fract(q.x * 0.5 + q.y * 0.25 + fract(q.y * 0.5) * 0.5) ;
          if (fade > 0.0 && dith < fade * 1.2) discard;
        }`);
  };
  mat.customProgramCacheKey = () => 'seethrough';
  return mat;
}
let _treeMat = null, _atlas = null;
export function treeAtlas() { return (_atlas ||= makeAtlas()); }
export function treeMaterial() {
  return (_treeMat ||= addSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: treeAtlas(), alphaTest: 0.45, side: THREE.DoubleSide })));
}

export function deadGeometry(seed = 5) {
  const r = prng(seed), b = new Builder();
  b.limb([0, -0.02, 0], [0.02, 0.9, 0], 0.04, 0.008, rgb(0x6a6058), 7);
  for (let i = 0; i < 7; i++) {
    const y = 0.35 + i * 0.08, a = i * 2.3 + r();
    const L = 0.28 * (1 - i / 9);
    const end = [Math.cos(a) * L, y + L * (0.4 + r() * 0.5), Math.sin(a) * L];
    b.limb([0, y, 0], end, 0.014, 0.003, rgb(0x6a6058), 5);
    const mid = [end[0] * 0.6, (y + end[1]) / 2, end[2] * 0.6];
    b.limb(mid, [end[0] * 0.9 + Math.cos(a + 1) * 0.08, end[1] + 0.06, end[2] * 0.9 + Math.sin(a + 1) * 0.08], 0.007, 0.002, rgb(0x6a6058), 4);
  }
  return b.geometry();
}

export function willowGeometry(seed = 9) {
  return leafTree(seed, { trunkH: 0.4, crown: [0, 0.62, 0], R: 0.36, squash: 0.6, clusters: 30, size: 0.18, bark: 0x6a5a48, hang: 0.38, leaf: [1.25, 1.45, 0.95], lobes: 3 });
}

export function cactusGeometry() {
  const b = new Builder(), col = rgb(0x5a8a42);
  b.limb([0, 0, 0], [0, 1, 0], 0.09, 0.075, col, 10, ATLAS.white);
  for (const [sx, y, h] of [[1, 0.42, 0.3], [-1, 0.58, 0.25]]) {
    b.limb([0, y, 0], [sx * 0.17, y + 0.02, 0], 0.05, 0.05, col, 8, ATLAS.white);
    b.limb([sx * 0.17, y, 0], [sx * 0.17, y + h, 0], 0.05, 0.042, col, 8, ATLAS.white);
  }
  return b.geometry();
}

export function bushGeometry(color = 0xffffff, seed = 4) {
  // low leafy mound of crossed leaf cards (colour tints the leaves)
  const r = prng(seed), b = new Builder(), C = new THREE.Vector3(0, 0.3, 0);
  const tint = new THREE.Color(color === 0xffffff ? 0xffffff : color).multiplyScalar(color === 0xffffff ? 1 : 2.2);
  const nrm = (P) => new THREE.Vector3(P.x, (P.y - 0.1) * 1.2, P.z).normalize();
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.38, y = 0.18 + r() * 0.3;
    const P = [Math.cos(a) * d, y, Math.sin(a) * d];
    const out = new THREE.Vector3(P[0], 0.3, P[2]).normalize();
    const k = 0.7 + y * 0.8;
    const col = [Math.min(1.4, tint.r * k), Math.min(1.4, tint.g * k), Math.min(1.4, tint.b * k)];
    b.blob(P, 0.34 + r() * 0.15, out, new THREE.Vector3(0, 1, 0), ATLAS.leaf, nrm, col);
    b.blob(P, 0.3, new THREE.Vector3(-out.z, 0, out.x), new THREE.Vector3(0, 1, 0), ATLAS.leaf, nrm, col);
  }
  void C;
  return b.geometry();
}

// Far-off pine: same look with far fewer sprays.
// Palm: a slender ringed trunk that leans and curves, with a head of long drooping fronds.
export function palmGeometry(seed = 21) {
  const r = prng(seed), b = new Builder(), lean = 0.08 + r() * 0.1;
  let p = [0, -0.02, 0];
  for (let i = 1; i <= 6; i++) { const t = i / 6, q = [lean * t * t, t * 0.86, 0]; b.limb(p, q, 0.026 - t * 0.008, 0.024 - t * 0.008, rgb(0x8a7a60), 7); p = q; }
  const top = p, nrm = (P) => new THREE.Vector3(P.x - top[0], 0.6, P.z - top[2]).normalize();
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * Math.PI * 2 + r() * 0.4, up = 0.25 - (k % 3) * 0.2, L = 0.22 + r() * 0.08;
    const d1 = new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize(), across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const mid = [top[0] + d1.x * L, top[1] + d1.y * L, top[2] + d1.z * L];
    b.card(top, d1, across, L, 0.11, ATLAS.leaf, nrm, rgb([0.9, 1.25, 0.6], 0.8), rgb([0.9, 1.25, 0.6], 1.1));
    const d2 = new THREE.Vector3(Math.cos(a), up - 0.9, Math.sin(a)).normalize();
    b.card(mid, d2, across, L * 0.8, 0.09, ATLAS.leaf, nrm, rgb([0.9, 1.25, 0.6], 1.0), rgb([0.9, 1.25, 0.6], 1.2));
  }
  for (let i = 0; i < 4; i++) b.blob([top[0] + Math.cos(i * 1.6) * 0.025, top[1] - 0.035, top[2] + Math.sin(i * 1.6) * 0.025], 0.03, new THREE.Vector3(Math.cos(i * 1.6), 0, Math.sin(i * 1.6)), new THREE.Vector3(0, 1, 0), ATLAS.bark, nrm, rgb(0x6a5030));
  return b.geometry();
}
// Jungle giant: a tall straight trunk and a wide, flat, dark crown.
const JUNGLE = { trunkH: 0.58, crown: [0, 0.8, 0], R: 0.44, squash: 0.42, clusters: 44, size: 0.3, leaf: [0.75, 1.2, 0.55], trunkR: 0.05, bark: 0x8a7a66, lobes: 6, limbs: 7 };
export function jungleGeometry(seed = 23) { return leafTree(seed, JUNGLE); }

export function farPineGeometry() { return pineGeometry(1, 6, 4); }

const few = (o, clusters, size) => ({ ...o, clusters, size, limbs: 2 });
export const FLORA = {
  pine: { geo: () => scotsPineGeometry(2), far: () => scotsPineGeometry(2, 5, 4), size: [13, 24] },
  spruce: { geo: () => spruceGeometry(6), far: () => spruceGeometry(6, 7, 4), size: [12, 26] },
  fir: { geo: () => firGeometry(8), far: () => firGeometry(8, 6, 4), size: [10, 20] },
  oak: { geo: () => oakGeometry(3), far: () => leafTree(3, few(OAK, 14, 0.32)), size: [9, 15] },
  birch: { geo: () => birchGeometry(11), far: () => leafTree(11, few(BIRCH, 10, 0.22)), size: [9, 15] },
  maple: { geo: () => mapleGeometry(13), far: () => leafTree(13, few(MAPLE, 13, 0.32)), size: [8, 14] },
  poplar: { geo: () => poplarGeometry(17), far: () => leafTree(17, few(POPLAR, 12, 0.22)), size: [13, 21] },
  dead: { geo: deadGeometry, far: deadGeometry, size: [5, 9] },
  willow: { geo: willowGeometry, far: willowGeometry, size: [7, 11] },
  snowspruce: { geo: () => snowSpruceGeometry(6), far: () => snowSpruceGeometry(6, 7, 4), size: [11, 22] },
  snowfir: { geo: () => snowFirGeometry(8), far: () => snowFirGeometry(8, 6, 4), size: [9, 18] },
  palm: { geo: () => palmGeometry(21), far: () => palmGeometry(21), size: [9, 15] },
  jungle: { geo: () => jungleGeometry(23), far: () => leafTree(23, few(JUNGLE, 16, 0.36)), size: [16, 26] },
  cactus: { geo: cactusGeometry, far: cactusGeometry, size: [2.5, 5] },
  bush: { geo: () => bushGeometry(), far: () => bushGeometry(), size: [1.2, 2.4] },
  scrub: { geo: () => bushGeometry(0x8a7a4a), far: () => bushGeometry(0x8a7a4a), size: [0.8, 1.6] },
};
// Every kind that counts as a tree (for forest shading, chopping and shade).
export const TREE_KINDS = new Set(['pine', 'spruce', 'fir', 'oak', 'birch', 'maple', 'poplar', 'willow', 'snowspruce', 'snowfir', 'palm', 'jungle']);

// Forest scattered over the valley (scenery only: the trees you can chop are separate).
export function buildForest({ avoid = [] } = {}) {
  const geos = [pineGeometry(1), pineGeometry(2)];
  const mat = treeMaterial();
  const spots = [];
  const tries = 60000;
  for (let i = 0; i < tries && spots.length < 14000; i++) {
    const x = (rand() * 2 - 1) * 1100, z = (rand() * 2 - 1) * 1100;
    const y = height(x, z);
    if (y < 2.2 || y > 230) continue;
    const s = slope(x, z);
    if (s > 0.42) continue;
    const dens = fbm(x * 0.008, z * 0.008, 3) + 0.25 - (y > 160 ? (y - 160) / 120 : 0);
    if (dens < rand() * 0.6) continue;
    if (lakeR(x, z) < 1.08 && rand() < 0.75) continue;  // keep shores open
    if (avoid.some((a) => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
    spots.push([x, y, z]);
  }
  const groups = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  geos.forEach((g, gi) => {
    const mine = spots.filter((_, i) => i % geos.length === gi);
    const inst = new THREE.InstancedMesh(g, mat, mine.length);
    const col = new THREE.Color();
    mine.forEach(([x, y, z], i) => {
      const h = 11 + rand() * 13 + noise(x * 0.01, z * 0.01) * 4;
      e.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
      q.setFromEuler(e);
      sc.set(h * (0.85 + rand() * 0.3), h, h * (0.85 + rand() * 0.3));
      p.set(x, y - 0.4, z);
      m.compose(p, q, sc);
      inst.setMatrixAt(i, m);
      const v = 0.82 + rand() * 0.3;
      col.setRGB(v * (0.95 + rand() * 0.1), v, v * (0.9 + rand() * 0.1));
      inst.setColorAt(i, col);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    groups.push(inst);
  });
  return groups;
}

export const FOREST_AVOID = [
  { x: SPOTS.village.x, z: SPOTS.village.z, r: 85 },
  { x: SPOTS.camp.x, z: SPOTS.camp.z, r: 45 },
];
