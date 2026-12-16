import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tube, paint } from './animals.js';

// Worn armour, built in code in the body's rest pose (metres, y up, +x the wearer's left, +z forward).
// Every set is its own design: a bronze scout's cap and strip skirt, an iron footman's kettle helm
// over mail, a steel knight's visored helm and full harness, and three rarer suits beyond those.
// A suit is many overlapping plates with darker tucked edges, trim, rivets, straps and buckles, so it
// reads as worked metal instead of one smooth shell. Each part rides one bone.

const lin = (hex) => new THREE.Color(hex).toArray();
const k = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const VOID = [0.012, 0.012, 0.014];
const LEATHER = lin(0x5a3a22), STRAP = lin(0x3e2814), MAIL = lin(0x7d8187), BRASS = lin(0xc9a24a);

// plate, trim, cloth and which shapes each metal wears
const STYLES = {
  dragonscale: { plate: 0x2f6a3e, trim: 0xc9a24a, cloth: 0x1a2a1a, helm: 'great', lames: 4, shield: 'kite', full: true, ribs: true },
  bronze: { plate: 0xa86c32, trim: 0x8a5426, cloth: 0x7a2e24, helm: 'cap', lames: 1, shield: 'round' },
  iron: { plate: 0x8f9296, trim: 0x55585c, cloth: 0x3a4a5a, helm: 'kettle', lames: 2, shield: 'heater', mail: true },
  steel: { plate: 0x8c949c, trim: 0xc9a24a, cloth: 0x2a4a8a, helm: 'sallet', lames: 3, shield: 'heater', mail: true, full: true, plume: 0xa82a26 },
  duskite: { plate: 0x242e58, trim: 0xd0d4dc, cloth: 0x1a1c3a, helm: 'barbute', lames: 3, shield: 'kite', full: true, ribs: true },
  emberite: { plate: 0x6e2016, trim: 0xdcae3c, cloth: 0x241614, helm: 'crested', lames: 4, shield: 'kite', full: true, flare: 0.02 },
  starmetal: { plate: 0xc8c2a4, trim: 0xe2b23c, cloth: 0xf2f0ea, helm: 'great', lames: 4, shield: 'kite', full: true, tabard: true, plume: 0xf6f4ee },
};
const HIDE_SETS = ['leather', 'studded', 'wolfhide', 'bogscale', 'ashweave'], ROBE_SETS = ['linen', 'mooncloth', 'starweave'];
// Which design an item wears: a metal's own suit, a hide set or a robe set.
export function styleOf(id) {
  const pre = id.split('_')[0];
  return STYLES[pre] ? pre : HIDE_SETS.includes(pre) ? 'hide:' + pre : ROBE_SETS.includes(pre) ? 'robe:' + pre : null;
}

// ---------- shapes ----------
function both(g) {
  // Thin shells are seen from inside too (the back of a shield, under a neck guard).
  const b = g.clone(), idx = b.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const N = b.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  return mergeGeometries([g, b], false);
}
// A band of plate round an upright axis at (cx, cz). rows: [y, rx, rz]; angle 0 faces forward, pi/2 the wearer's left.
function shellC(cx, cz, rows, mid, half, n, col) {
  const pos = [], idx = [];
  for (const [y, rx, rz = rx] of rows) for (let j = 0; j <= n; j++) { const a = mid - half + (2 * half * j) / n; pos.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const p = i * (n + 1) + j, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return both(paint(g, col));
}
// One overlapping plate: tucked and shadowed at the top, flared with a bright worked edge at the bottom.
function lame(cx, cz, y0, y1, rx, rz, mid, half, n, c, edge, flare = 0.012) {
  const h = y0 - y1;
  return shellC(cx, cz, [[y0, rx - 0.003, rz - 0.003], [y0 - h * 0.3, rx + flare * 0.35, rz + flare * 0.35], [y1 + h * 0.16, rx + flare * 0.9, rz + flare * 0.9], [y1, rx + flare, rz + flare]], mid, half, n,
    (p) => (p.y > y0 - h * 0.1 ? k(c, 0.42) : p.y < y1 + h * 0.08 ? edge : c));
}
const rivet = (p, r, c) => { const g = new THREE.SphereGeometry(r, 5, 3); g.deleteAttribute('uv'); g.translate(...p); return paint(g, c); };
const ball = (p, r, c, seg = 10) => { const g = new THREE.SphereGeometry(1, seg, Math.max(5, seg - 3)); g.deleteAttribute('uv'); g.scale(...(Array.isArray(r) ? r : [r, r, r])); g.translate(...p); g.computeVertexNormals(); return paint(g, c); };
const box = (w, h, d, p, c, rot, seg = 1) => { const g = new THREE.BoxGeometry(w, h, d, seg, seg, 1); g.deleteAttribute('uv'); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.translate(...p); return paint(g, c); };
function warp(g, fn) { const P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { fn(v.fromBufferAttribute(P, i)); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
function flat(pts, c, z = 0) { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); g.deleteAttribute('uv'); g.translate(0, 0, z); return paint(g, c); }
const ringOf = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));

// A set under construction: parts collect per bone, metal apart from leather, cloth and mail.
function kit() {
  const o = {};
  const at = (bone) => (o[bone] ||= { metal: [], soft: [] });
  const M = (bone, ...gs) => at(bone).metal.push(...gs.flat().filter(Boolean));
  // fx: 0 leather or cloth, 1 mail, 2 scales
  const F = (bone, fx, ...gs) => { for (const g of gs.flat().filter(Boolean)) { g.setAttribute('fx', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(fx), 1)); at(bone).soft.push(g); } };
  const done = () => Object.entries(o).map(([bone, e]) => ({ bone, metal: e.metal.length ? mergeGeometries(e.metal, false) : null, soft: e.soft.length ? mergeGeometries(e.soft, false) : null }));
  return { M, F, done };
}
const HX = 0.141, HZ = 0.179, ZC = -0.008;   // a helm's half width and depth over the head
function dome(y0, c, sx = 1, band = null) {
  const r = [[0, 1, 1], [0.06, 0.99, 0.99], [0.105, 0.89, 0.9], [0.14, 0.66, 0.67], [0.16, 0.36, 0.37], [0.168, 0.07, 0.07]];
  return tube(r.map(([dy, a, b]) => [0, y0 + dy, ZC, HX * a * sx, HZ * b * sx]), (p) => (band && p.y < y0 + 0.03 ? band : c), { seg: 18, up: [0, 0, -1] });
}
const crest = (c, y0 = 1.7, r = 0.009) => tube([[0, y0, 0.172, r * 0.8], [0, y0 + 0.11, 0.12, r], [0, y0 + 0.158, ZC, r * 1.1], [0, y0 + 0.11, -0.136, r], [0, y0, -0.184, r * 0.8]], c, { seg: 5, up: [1, 0, 0] });
function plume(c, tall = 0.12) {
  const out = [];
  for (const [dx, s] of [[0, 1], [-0.022, 0.86], [0.022, 0.86]]) out.push(tube([[dx, 1.845, -0.04, 0.012], [dx, 1.85 + tall * s, -0.085, 0.03 * s], [dx * 1.6, 1.86 + tall * s, -0.19, 0.042 * s], [dx * 1.8, 1.8 + tall * 0.4 * s, -0.285, 0.034 * s], [dx, 1.7, -0.31, 0.012]],
    (p) => k(c, 0.72 + 0.5 * Math.max(0, Math.min(1, (p.y - 1.7) / (0.2 + tall)))), { seg: 7, sub: 3 }));
  return out;
}

// ---------- head ----------
function head(K, S, P, T) {
  const D = k(P, 0.55), b = 'head';
  if (S.helm !== 'kettle') {
    // under every helm: a padded cap or mail hood that closes the back of the head and the neck, so no skin shows between helm and collar
    const C = S.helm === 'cap' ? k(LEATHER, 1.15) : MAIL, fx = S.helm === 'cap' ? 0 : 1;
    K.F(b, fx, shellC(0, ZC, [[1.72, HX - 0.004, HZ - 0.004], [1.62, HX - 0.002, HZ], [1.55, 0.12, 0.138], [1.5, 0.108, 0.118]], Math.PI, 2.3, 18, C));
    K.F('chest', fx, tube([[0, 1.4, -0.012, 0.17, 0.136], [0, 1.44, -0.012, 0.128, 0.118], [0, 1.49, -0.012, 0.104, 0.106], [0, 1.53, -0.012, 0.1, 0.104]], C, { seg: 18, up: [0, 0, -1], sub: 3 }));
  }
  if (S.helm === 'cap') {
    // open cap with a riveted brow band, nose bar, leather cheek and neck flaps
    K.M(b, dome(1.69, P), lame(0, ZC, 1.716, 1.672, HX + 0.002, HZ + 0.002, 0, Math.PI, 20, T, k(T, 1.5), 0.004), box(0.024, 0.105, 0.012, [0, 1.638, 0.172], P), rivet([0, 1.862, ZC], 0.014, T));
    K.M(b, ringOf(12, (a) => rivet([Math.sin(a) * (HX + 0.007), 1.694, ZC + Math.cos(a) * (HZ + 0.007)], 0.0075, k(P, 1.25))));
    for (const s of [-1, 1]) K.F(b, 0, shellC(0, ZC, [[1.69, HX, HZ], [1.64, HX - 0.001, HZ - 0.003], [1.585, HX - 0.012, HZ - 0.016]], s * 1.42, 0.5, 5, (p) => (p.y < 1.6 ? STRAP : LEATHER)));
    K.F(b, 0, shellC(0, ZC, [[1.69, HX, HZ], [1.63, HX + 0.002, HZ + 0.004], [1.585, HX + 0.01, HZ + 0.014]], Math.PI, 0.95, 8, (p) => (p.y < 1.6 ? STRAP : LEATHER)));
  } else if (S.helm === 'kettle') {
    // wide-brimmed iron hat over a mail hood that falls onto the shoulders
    K.M(b, dome(1.722, P, 0.97, T), crest(T, 1.73));
    K.M(b, shellC(0, ZC, [[1.742, HX, HZ], [1.722, HX + 0.045, HZ + 0.045], [1.704, HX + 0.078, HZ + 0.078]], 0, Math.PI, 22, (p) => (p.y < 1.712 ? k(P, 1.3) : p.y > 1.735 ? k(P, 0.5) : P)));
    K.M(b, ringOf(10, (a) => rivet([Math.sin(a) * (HX * 0.985), 1.756, ZC + Math.cos(a) * (HZ * 0.985)], 0.007, k(P, 1.3))));
    K.F(b, 1, shellC(0, ZC, [[1.735, HX - 0.002, HZ - 0.002], [1.62, HX + 0.002, HZ + 0.004], [1.55, 0.122, 0.14], [1.515, 0.112, 0.124]], Math.PI, 2.36, 18, MAIL));
    K.F('chest', 1, tube([[0, 1.375, -0.012, 0.202, 0.156], [0, 1.405, -0.012, 0.184, 0.144], [0, 1.445, -0.012, 0.132, 0.12], [0, 1.495, -0.012, 0.104, 0.106], [0, 1.52, -0.012, 0.102, 0.106]], MAIL, { seg: 18, up: [0, 0, -1], sub: 3 }));
  } else if (S.helm === 'sallet') {
    // rounded skull with a swept tail, a visor with an eye slit, a chin guard and a plume
    K.M(b, dome(1.7, P), crest(T, 1.71, 0.008));
    K.M(b, shellC(0, ZC, [[1.705, HX, HZ], [1.66, HX + 0.004, HZ + 0.022], [1.622, HX + 0.008, HZ + 0.06]], Math.PI, 1.55, 12, (p) => (p.y < 1.632 ? T : P)));
    K.M(b, shellC(0, ZC, [[1.742, HX + 0.004, HZ + 0.004], [1.7, HX + 0.007, HZ + 0.008], [1.648, HX + 0.004, HZ + 0.005], [1.636, HX + 0.004, HZ + 0.005]], 0, 1.6, 14, (p) => (p.y < 1.642 || p.y > 1.738 ? T : P)));
    K.F(b, 0, shellC(0, ZC, [[1.701, HX + 0.0095, HZ + 0.0105], [1.689, HX + 0.0095, HZ + 0.0105]], 0, 0.95, 10, VOID));
    K.M(b, shellC(0, ZC, [[1.618, 0.124, 0.166], [1.565, 0.118, 0.156], [1.505, 0.128, 0.142]], 0, 1.15, 10, (p) => (p.y > 1.608 ? T : P)));
    for (const s of [-1, 1]) K.M(b, rivet([s * (HX + 0.006), 1.695, ZC + 0.02], 0.012, T));
    K.M(b, tube([[0, 1.835, -0.05, 0.012], [0, 1.87, -0.045, 0.01]], T, { seg: 6, sub: 1 }));
    K.F(b, 0, plume(lin(S.plume)));
  } else {
    // closed helms: the face is cut as dark openings edged in trim
    const great = S.helm === 'great';
    const body = great
      ? tube([[0, 1.535, ZC, 0.152, 0.187], [0, 1.6, ZC, 0.15, 0.185], [0, 1.7, ZC, 0.148, 0.184], [0, 1.8, ZC, 0.144, 0.179], [0, 1.838, ZC, 0.13, 0.163], [0, 1.856, ZC, 0.088, 0.108], [0, 1.862, ZC, 0.01, 0.012]], (p) => (p.y < 1.552 ? T : P), { seg: 20, up: [0, 0, -1], sub: 2 })
      : tube([[0, 1.55, ZC, 0.154, 0.19], [0, 1.6, ZC, 0.145, 0.181], [0, 1.69, ZC, 0.143, 0.181], [0, 1.76, ZC, 0.14, 0.177], [0, 1.805, ZC, 0.125, 0.16], [0, 1.84, ZC, 0.092, 0.118], [0, 1.86, ZC, 0.05, 0.064], [0, 1.868, ZC, 0.01, 0.012]], (p) => (p.y < 1.566 ? T : P), { seg: 20, up: [0, 0, -1] });
    K.M(b, body);
    const R = great ? [0.152, 0.188] : [0.147, 0.185];
    const strip = (y0, y1, mid, half, off, c) => shellC(0, ZC, [[y0, R[0] + off, R[1] + off], [y1, R[0] + off, R[1] + off]], mid, half, Math.max(3, Math.round(half * 10)), c);
    if (great) {
      // a gold cross on the face with an eye slit either side and breath holes below
      K.M(b, strip(1.83, 1.545, 0, 0.11, 0.003, T), strip(1.712, 1.684, 0, 1.0, 0.003, T));
      for (const s of [-1, 1]) K.F(b, 0, strip(1.732, 1.718, s * 0.5, 0.33, 0.004, VOID));
      K.F(b, 0, [-1, 1].flatMap((s) => [0, 1, 2, 3, 4, 5].map((i) => { const a = s * (0.3 + (i % 3) * 0.16), y = 1.64 - Math.floor(i / 3) * 0.035; return rivet([Math.sin(a) * (R[0] + 0.002), y, ZC + Math.cos(a) * (R[1] + 0.002)], 0.0075, VOID); })));
      K.M(b, lame(0, ZC, 1.83, 1.798, 0.146, 0.182, 0, Math.PI, 20, T, k(T, 1.4), 0.003), ringOf(8, (a) => rivet([Math.sin(a) * 0.149, 1.842, ZC + Math.cos(a) * 0.185], 0.014, k(T, 1.3))));
      K.F(b, 0, plume(lin(S.plume), 0.2));
    } else {
      // a T-shaped opening; the dearer suit adds a tall fin over the crown
      K.M(b, strip(1.716, 1.664, 0, 0.72, 0.003, T), strip(1.69, 1.553, 0, 0.2, 0.003, T));
      K.F(b, 0, strip(1.707, 1.673, 0, 0.64, 0.0045, VOID), strip(1.69, 1.56, 0, 0.125, 0.0045, VOID));
      K.M(b, crest(T, 1.71), ringOf(10, (a, i) => (i === 0 ? null : rivet([Math.sin(a) * 0.1445, 1.745, ZC + Math.cos(a) * 0.1815], 0.0075, k(T, 1.2)))));
      if (S.helm === 'crested') {
        const pos = [], idx = [], col = [], n = 12;
        for (let i = 0; i <= n; i++) { const a = -0.75 + (i / n) * 2.75, hgt = 0.05 + 0.1 * Math.sin((i / n) * Math.PI) ** 0.7; for (const [r, c] of [[0.166, D], [0.166 + hgt, T]]) { pos.push(0, 1.7 + Math.cos(a) * r, ZC - Math.sin(a) * r * 1.12); col.push(...c); } }
        for (let i = 0; i < n; i++) { const p = i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        K.M(b, both(g));
      }
    }
  }
}

// ---------- body ----------
function pauldron(K, S, P, T, s) {
  const b = s > 0 ? 'upperArmL' : 'upperArmR', E = k(T, 1.25), n = S.lames, big = S.full ? 1.08 : 1;
  // shoulder cap, then lames stepping down the arm
  K.M(b, warp(ball([s * 0.232, 1.398, -0.004], [0.07 * big, 0.046 * big, 0.08 * big], (p) => (p.y < 1.385 ? E : p.y > 1.43 ? k(P, 1.12) : P), 18), (p) => { if (S.flare && p.y > 1.4) p.y += Math.max(0, s * (p.x - s * 0.2)) * 0.5; }));
  for (let i = 0; i < n; i++) {
    const y0 = 1.392 - i * 0.043;
    K.M(b, lame(s * (0.236 + i * 0.004), -0.004, y0, y0 - 0.056, 0.06 * big - i * 0.003, 0.07 * big - i * 0.004, s * Math.PI / 2, 2.05, 18, P, i === n - 1 ? E : k(P, 1.3), 0.01 + (S.flare || 0)));
  }
  K.M(b, rivet([s * 0.288, 1.4, 0.03], 0.008, E), rivet([s * 0.288, 1.4, -0.04], 0.008, E));
  if (S.tabard) K.M(b, ball([s * 0.298, 1.4, -0.004], [0.01, 0.026, 0.026], E, 8));
  if (S.mail) K.F(b, 1, tube([[s * 0.222, 1.38, -0.004, 0.064], [s * 0.24, 1.25, -0.004, 0.06], [s * 0.256, 1.12, -0.004, 0.056]], MAIL, { seg: 10, sub: 2 }));
  else if (!S.full) K.F(b, 0, tube([[s * 0.232, 1.31, -0.004, 0.058], [s * 0.24, 1.262, -0.004, 0.057]], (p) => STRAP, { seg: 10, sub: 1 }));
  if (S.full) {
    // upper arm plate and a winged elbow cop
    K.M(b, tube([[s * 0.243, 1.262, -0.004, 0.06], [s * 0.247, 1.24, -0.004, 0.057], [s * 0.254, 1.15, -0.004, 0.053], [s * 0.257, 1.125, -0.004, 0.056]], (p) => (p.y > 1.25 || p.y < 1.135 ? E : P), { seg: 10, sub: 2 }));
    K.M(b, ball([s * 0.262, 1.092, -0.014], [0.057, 0.05, 0.062], (p) => (Math.abs(p.y - 1.092) > 0.036 ? E : P), 10), ball([s * 0.318, 1.092, -0.006], [0.01, 0.046, 0.046], E, 8));
  }
}
// The forearm runs from the elbow out and forward to the wrist; cuffs follow that line.
const fa = (s, y, r, r2 = r) => [s * (0.26 + (1.088 - y) * 0.083), y, -0.005 + (1.088 - y) * 0.06, r, r2];
function vambrace(K, S, P, T, s) {
  const b = s > 0 ? 'foreArmL' : 'foreArmR', x = s * 0.26, E = k(T, 1.25);
  K.M(b, tube([fa(s, 1.035, 0.058), fa(s, 1.0, 0.053), fa(s, 0.93, 0.05), fa(s, 0.875, 0.044), fa(s, 0.858, 0.048)], (p) => (p.y > 1.01 || p.y < 0.872 ? E : P), { seg: 10, sub: 2 }));
  for (const y of [0.985, 0.9]) { const c = fa(s, y, 0); K.F(b, 0, shellC(c[0], c[2], [[y + 0.009, 0.057 - (0.985 - y) * 0.06, 0.057 - (0.985 - y) * 0.06], [y - 0.009, 0.056 - (0.985 - y) * 0.06, 0.056 - (0.985 - y) * 0.06]], -s * Math.PI / 2, 1.5, 6, STRAP)); }
}
function body(K, S, P, T) {
  const D = k(P, 0.55), E = k(T, 1.25), z = -0.006;
  // breastplate: a swelling chest with a raised keel, trimmed at the neck and waist
  const cuirass = tube([[0, 0.985, z, 0.197, 0.163], [0, 1.03, z, 0.197, 0.163], [0, 1.1, z, 0.21, 0.174], [0, 1.25, z + 0.006, 0.228, 0.192], [0, 1.35, z, 0.216, 0.168], [0, 1.41, z, 0.135, 0.122], [0, 1.447, z, 0.096, 0.098]],
    (p) => (p.y > 1.408 || p.y < 1.004 ? E : Math.abs(p.x) < 0.014 && p.z > 0 ? k(P, 1.22) : Math.abs(p.z - z) < 0.016 && p.y < 1.3 ? D : P), { seg: 22, up: [0, 0, -1], sub: 3 });
  warp(cuirass, (p) => { if (p.z > 0 && p.y < 1.4) { const by = Math.max(0, 1 - ((p.y - 1.2) / 0.2) ** 2); p.z += by * (0.02 * Math.max(0, 1 - (p.x / 0.14) ** 2) + 0.008 * Math.max(0, 1 - Math.abs(p.x) / 0.03)); } });
  K.M('chest', cuirass);
  K.M('chest', ringOf(14, (a) => rivet([Math.sin(a) * 0.2, 1.018, z + Math.cos(a) * 0.166], 0.0075, k(P, 1.3))));
  if (S.full) {
    // a second plate over the belly rising to a point, and a neck guard
    const pl = lame(0, z, 1.13, 1.0, 0.218, 0.21, 0, 1.15, 16, P, E, 0.002);
    K.M('chest', warp(pl, (p) => { if (p.y > 1.08) p.y += 0.045 * Math.max(0, 1 - Math.abs(p.x) / 0.15) - 0.02; }));
    K.M('chest', tube([[0, 1.418, z, 0.142, 0.128], [0, 1.452, z, 0.104, 0.104], [0, 1.5, z - 0.004, 0.084, 0.092], [0, 1.514, z - 0.004, 0.09, 0.098]], (p) => (p.y > 1.498 ? E : P), { seg: 16, up: [0, 0, -1], sub: 2 }));
  }
  if (S.ribs) for (const s of [-1, 1]) for (const t of [0.35, 0.72]) K.M('chest', tube([[s * 0.02, 1.19, 0.2, 0.005], [s * (0.03 + t * 0.07), 1.27, 0.216 - t * 0.01, 0.006], [s * (0.05 + t * 0.12), 1.345, 0.176 - t * 0.03, 0.005]], E, { seg: 5, sub: 3 }));
  // leather shoulder straps with buckles, and side straps under the arms
  for (const s of [-1, 1]) {
    K.F('chest', 0, tube([[s * 0.118, 1.36, 0.148, 0.018, 0.005], [s * 0.126, 1.408, 0.09, 0.018, 0.005], [s * 0.128, 1.42, 0, 0.018, 0.005], [s * 0.126, 1.4, -0.1, 0.018, 0.005]], STRAP, { seg: 6, sub: 2, up: [s, 0, 0] }));
    K.M('chest', box(0.034, 0.022, 0.008, [s * 0.118, 1.368, 0.151], BRASS, [-0.5, 0, 0]));
    for (const y of [1.08, 1.2]) { const r = y > 1.15 ? [0.228, 0.19] : [0.21, 0.173]; K.F('chest', 0, shellC(0, z, [[y + 0.011, r[0] + 0.004, r[1] + 0.004], [y - 0.011, r[0] + 0.003, r[1] + 0.003]], s * Math.PI / 2, 0.45, 5, STRAP)); K.M('chest', box(0.008, 0.028, 0.026, [s * (r[0] + 0.007), y, z + 0.03], BRASS)); }
  }
  // belt and buckle on the hips, then the skirt of plates (or leather strips on the lightest suit)
  K.F('hips', 0, shellC(0, z, [[1.0, 0.203, 0.169], [0.962, 0.206, 0.172]], 0, Math.PI, 20, (p) => (p.y > 0.99 ? k(LEATHER, 0.7) : LEATHER)));
  K.M('hips', box(0.05, 0.046, 0.01, [0, 0.981, z + 0.174], BRASS), box(0.026, 0.024, 0.012, [0, 0.981, z + 0.176], k(BRASS, 0.45)));
  if (S.helm === 'cap') {
    K.F('hips', 0, ringOf(14, (a, i) => { const g = box(0.062, 0.17, 0.008, [0, 0.882, 0], i % 2 ? LEATHER : k(lin(S.cloth), 1), [0.1, 0, 0]); g.rotateY(a); g.translate(Math.sin(a) * 0.207, 0, z + Math.cos(a) * 0.174); return g; }));
    K.M('hips', ringOf(14, (a) => rivet([Math.sin(a) * 0.218, 0.822, z + Math.cos(a) * 0.185], 0.009, P)));
  } else {
    if (S.mail) K.F('hips', 1, shellC(0, z, [[0.99, 0.2, 0.166], [0.9, 0.222, 0.186], [0.78, 0.238, 0.2]], 0, Math.PI, 22, MAIL));
    const nf = Math.min(3, S.lames);
    for (let i = 0; i < nf; i++) K.M('hips', lame(0, z, 0.972 - i * 0.04, 0.918 - i * 0.04, 0.204 + i * 0.008, 0.17 + i * 0.008, 0, Math.PI, 22, P, i === nf - 1 ? E : k(P, 1.3), 0.008 + (S.flare || 0) * 0.5));
    if (S.full) for (const s of [-1, 1]) {
      // hanging thigh plates
      const y = 0.972 - nf * 0.04;
      for (let i = 0; i < 2; i++) K.M('hips', lame(s * 0.098, 0.004, y - i * 0.07 + 0.012, y - i * 0.07 - 0.08, 0.092, 0.1 + nf * 0.006, s * 0.3, 1.05, 8, P, i ? E : k(P, 1.3), 0.006 + (S.flare || 0) * 0.6));
    }
    if (S.tabard) {
      // a white cloth panel front and back, hemmed in gold
      const C = lin(S.cloth);
      for (const f of [1, -1]) K.F('hips', 0, warp(box(0.17, 0.4, 0.006, [0, 0.79, z + f * 0.208], (p) => (p.y < 0.63 || Math.abs(p.x) > 0.07 ? k(T, 0.9) : C), null, 8), (p) => { p.z += f * (0.99 - p.y) * 0.035; }));
    }
  }
  for (const s of [-1, 1]) { pauldron(K, S, P, T, s); if (S.full) vambrace(K, S, P, T, s); }
}

// ---------- legs ----------
function legs(K, S, P, T) {
  const E = k(T, 1.25);
  for (const s of [-1, 1]) {
    const x = s * 0.084, sh = s > 0 ? 'shinL' : 'shinR', th = s > 0 ? 'thighL' : 'thighR';
    // shin plate with a keel, a knee cop with a side wing, straps round the calf
    K.M(sh, tube([[x, 0.465, 0.006, 0.066, 0.07], [x, 0.38, 0, 0.068, 0.075], [x, 0.26, 0.004, 0.056, 0.061], [x, 0.17, 0.006, 0.05, 0.055], [x, 0.152, 0.006, 0.055, 0.06]], (p) => (p.y < 0.168 || p.y > 0.452 ? E : Math.abs(p.x - x) < 0.011 && p.z > 0 ? k(P, 1.22) : p.z < -0.03 ? k(P, 0.6) : P), { seg: 12, sub: 2 }));
    K.M(sh, ball([x, 0.498, 0.05], [0.06, 0.066, 0.042], (p) => (Math.hypot(p.x - x, p.y - 0.498) > 0.046 ? E : P), 10));
    if (S.lames > 1) K.M(sh, ball([x + s * 0.062, 0.498, 0.012], [0.01, 0.048, 0.048], E, 8), lame(x, 0.01, 0.462, 0.42, 0.064, 0.072, 0, 1.4, 8, P, E, 0.005));
    for (const y of [0.4, 0.24]) K.F(sh, 0, shellC(x, 0.002, [[y + 0.01, 0.07 - (0.4 - y) * 0.07, 0.076 - (0.4 - y) * 0.07], [y - 0.01, 0.069 - (0.4 - y) * 0.07, 0.075 - (0.4 - y) * 0.07]], Math.PI, 1.3, 6, STRAP));
    if (S.full) {
      // thigh plate over the front, lames above the knee, straps behind
      K.M(th, shellC(s * 0.09, 0.004, [[0.845, 0.094, 0.1], [0.83, 0.097, 0.103], [0.72, 0.089, 0.095], [0.615, 0.079, 0.085], [0.6, 0.082, 0.088]], s * 0.35, 1.95, 12, (p) => (p.y > 0.835 || p.y < 0.612 ? E : Math.abs(p.x - s * 0.095) < 0.012 && p.z > 0.05 ? k(P, 1.2) : P)));
      K.M(th, lame(s * 0.088, 0.006, 0.61, 0.555, 0.08, 0.087, s * 0.2, 1.6, 8, P, E, 0.006));
      for (const y of [0.78, 0.66]) K.F(th, 0, shellC(s * 0.09, 0.004, [[y + 0.011, 0.094 - (0.78 - y) * 0.08, 0.1 - (0.78 - y) * 0.08], [y - 0.011, 0.093 - (0.78 - y) * 0.08, 0.099 - (0.78 - y) * 0.08]], Math.PI + s * 0.35, 1.25, 6, STRAP));
    } else if (S.mail) K.F(th, 1, tube([[s * 0.094, 0.84, 0, 0.09, 0.095], [s * 0.09, 0.7, 0.002, 0.082, 0.088], [s * 0.086, 0.56, 0.006, 0.07, 0.076]], MAIL, { seg: 10, sub: 2 }));
  }
}

// ---------- shield ----------
function shield(K, S, P, T) {
  const E = k(T, 1.25), kind = S.shield, parts = { metal: [], soft: [] };
  const H = kind === 'round' ? 0.5 : kind === 'heater' ? 0.58 : 0.7, W = kind === 'round' ? 0.25 : kind === 'heater' ? 0.225 : 0.21, curve = kind === 'round' ? 0.55 : 1.5;
  const hw = (v) => (kind === 'round' ? W * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2))
    : kind === 'heater' ? (v < 0.3 ? W : W * Math.max(0, 1 - ((v - 0.3) / 0.7) ** 2) ** 0.62)
      : (v < 0.16 ? W * Math.sqrt(1 - ((0.16 - v) / 0.16) ** 2 * 0.72) : W * Math.max(0, 1 - (v - 0.16) / 0.84) ** 0.8));
  const zAt = (x, y) => -curve * x * x - (kind === 'round' ? curve * y * y : 0);
  const rows = 16, cols = 10, pos = [], idx = [];
  for (let i = 0; i <= rows; i++) { const v = i / rows, y = H / 2 - v * H, w = hw(v); for (let j = 0; j <= cols; j++) { const x = (-1 + (2 * j) / cols) * w; pos.push(x, y, zAt(x, y)); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const p = i * (cols + 1) + j, q = p + cols + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); face.setIndex(idx); face.computeVertexNormals();
  // the field: boards on the plain shields, enamel or dark plate on the rare ones
  const wood = lin(0x6e4a2a), field = { bronze: wood, iron: lin(0x4e3a28), steel: lin(S.cloth), duskite: k(P, 0.5), emberite: lin(S.cloth), starmetal: lin(S.cloth), dragonscale: k(P, 0.62) }[S.name];
  const metalField = S.name === 'duskite' || S.name === 'emberite' || S.name === 'dragonscale';
  parts[metalField ? 'metal' : 'soft'].push(both(paint(face, (p) => k(field, 0.86 + 0.28 * Math.abs(Math.sin(p.x * 46 + 0.6))))));
  // rim: a bead of metal round the whole edge
  const edge = [];
  for (let i = 0; i <= 24; i++) { const v = i / 24; edge.push([-hw(v), H / 2 - v * H]); }
  for (let i = 23; i >= 0; i--) { const v = i / 24; edge.push([hw(v), H / 2 - v * H]); }
  if (kind !== 'round') edge.push([0, H / 2], edge[0]); else edge.push(edge[0]);
  parts.metal.push(tube(edge.map(([x, y]) => [x, y, zAt(x, y) + 0.002, 0.011]), E, { seg: 6, sub: 1 }));
  const on = (g) => warp(g, (p) => { p.z += zAt(p.x, p.y) + 0.007; });
  const stud = (x, y, r = 0.01, c = k(P, 1.3)) => rivet([x, y, zAt(x, y) + 0.008], r, c);
  if (kind === 'round') {
    parts.metal.push(ball([0, 0, 0.012], [0.07, 0.07, 0.05], (p) => (Math.hypot(p.x, p.y) > 0.056 ? E : P), 12), ...ringOf(10, (a) => stud(Math.cos(a) * 0.2, Math.sin(a) * 0.2)));
    parts.metal.push(on(flat(ringOf(24, (a) => [Math.cos(a) * 0.135, Math.sin(a) * 0.135]), k(T, 1.1))), on(flat(ringOf(24, (a) => [Math.cos(a) * 0.118, Math.sin(a) * 0.118]), field, 0.002)));
  } else if (S.name === 'iron') {
    // iron-bound boards: an upright bar and a cross bar, riveted
    parts.metal.push(on(box(0.05, H * 0.9, 0.004, [0, 0.012, 0], P)), on(box(W * 1.9, 0.05, 0.004, [0, 0.12, 0.001], P)));
    for (const [x, y] of [[0, 0.24], [0, 0], [0, -0.14], [-0.15, 0.12], [0.15, 0.12], [-0.075, 0.12], [0.075, 0.12]]) parts.metal.push(stud(x, y, 0.012));
  } else if (S.name === 'steel') {
    // blue field, a white chevron and a brass stud in each corner
    const a = 0.19, d = 0.15, t = 0.07, w = W - 0.014;
    parts.soft.push(on(flat([[-w, a], [0, a - d], [w, a], [w, a - t], [0, a - d - t], [-w, a - t]], lin(0xe8e6e0))));
    for (const [x, y] of [[-0.18, 0.255], [0.18, 0.255], [0, -0.2]]) parts.metal.push(stud(x, y, 0.012, E));
  } else if (S.name === 'duskite') {
    // a silver crescent moon
    const pts = []; for (let i = 0; i <= 18; i++) { const an = (49.9 + (260.2 * i) / 18) * Math.PI / 180; pts.push([Math.cos(an) * 0.13, Math.sin(an) * 0.13 + 0.08]); }
    for (let i = 0; i <= 14; i++) { const an = (288.8 - (217.6 * i) / 14) * Math.PI / 180; pts.push([0.05 + Math.cos(an) * 0.105, Math.sin(an) * 0.105 + 0.08]); }
    parts.metal.push(on(flat(pts, E)), stud(0.05, -0.16, 0.012, E), stud(-0.03, -0.25, 0.009, E));
  } else if (S.name === 'emberite') {
    // a gold flame
    parts.metal.push(on(flat([[0, -0.13], [0.085, -0.07], [0.105, 0.02], [0.07, 0.1], [0.082, 0.2], [0.03, 0.14], [0, 0.26], [-0.035, 0.13], [-0.082, 0.18], [-0.07, 0.08], [-0.105, 0.01], [-0.085, -0.07]].map(([x, y]) => [x, y + 0.04]), E)));
    parts.metal.push(on(flat([[0, -0.06], [0.04, -0.02], [0.035, 0.05], [0, 0.13], [-0.035, 0.05], [-0.04, -0.02]].map(([x, y]) => [x, y + 0.03]), k(P, 1.1), 0.002)));
  } else if (S.name === 'dragonscale') {
    // rows of overlapping scales, each a raised green plate with a darker edge
    for (let y = 0.27; y > -0.3; y -= 0.055) for (let x = -0.2 + ((Math.round(y / 0.055) & 1) ? 0.03 : 0); x <= 0.2; x += 0.06) {
      if (y > H / 2 - 0.02 || y < -H / 2 + 0.03 || Math.abs(x) > hw((H / 2 - y) / H) - 0.03) continue;
      parts.metal.push(warp(ball([x, y, 0], [0.03, 0.034, 0.008], (p) => (p.y < y - 0.02 ? k(P, 0.6) : k(P, 1.2)), 6), (p) => { p.z += zAt(p.x, p.y) + 0.006; }));
    }
  } else {
    // a gold eight-pointed star on white
    parts.metal.push(on(flat(ringOf(16, (an, i) => { const r = i % 2 ? 0.05 : i % 4 ? 0.105 : 0.16; return [Math.sin(an) * r, Math.cos(an) * r + 0.07]; }), E)), stud(0, 0.07, 0.016, k(E, 1.2)));
  }
  // faces out from the left forearm
  // a kite is turned on the arm so its point hangs down when the shield is raised across the body
  const KITE_TURN = (typeof window !== 'undefined' && window.__KITE) ?? 1.35;
  const place = (g) => { if (kind === 'kite') g.rotateZ(KITE_TURN); g.rotateY(Math.PI / 2); g.translate(0.412, kind === 'kite' ? 0.84 : 0.87, 0.015); return g; };
  K.M('foreArmL', parts.metal.map(place)); K.F('foreArmL', 0, parts.soft.map(place));
}

// ---------- hide and cloth sets ----------
function hide(K, slot, set, C) {
  const dark = k(C, 0.6), light = k(C, 1.25), fur = lin(0xb8b4a8), fx = set === 'bogscale' ? 2 : 0, z = -0.006;
  const glow = set === 'ashweave' ? lin(0xd8642a) : dark;
  if (slot === 'head') {
    // a hood that hugs the head, with a short cape over the shoulders
    K.F('head', 0, tube([[0, 1.7, ZC - 0.004, 0.146, 0.185], [0, 1.775, ZC - 0.008, 0.142, 0.181], [0, 1.826, ZC - 0.012, 0.122, 0.16], [0, 1.858, ZC - 0.016, 0.084, 0.112], [0, 1.872, ZC - 0.018, 0.03, 0.04]], C, { seg: 18, up: [0, 0, -1], sub: 2 }));
    K.F('head', 0, shellC(0, ZC - 0.004, [[1.715, 0.147, 0.186], [1.64, 0.146, 0.184], [1.57, 0.126, 0.15], [1.53, 0.114, 0.126], [1.5, 0.11, 0.118]], Math.PI, 2.3, 20, C));
    K.F('head', 0, tube(Array.from({ length: 9 }, (_, i) => { const a = Math.PI - 2.3 + (i / 8) * 4.6, t = Math.abs(i - 4) / 4; return [Math.sin(a) * 0.148, Math.max(1.52, 1.56 + 0.17 * (1 - t ** 2)), ZC + Math.cos(a) * 0.187, set === 'wolfhide' ? 0.02 : 0.01]; }), set === 'wolfhide' ? fur : dark, { seg: 6, sub: 2 }));
    // a cowl in soft folds round the neck, lying on the shoulders
    K.F('chest', 0, tube([[0, 1.372, -0.012, 0.2, 0.15], [0, 1.402, -0.012, 0.186, 0.142], [0, 1.44, -0.012, 0.142, 0.124], [0, 1.475, -0.012, 0.118, 0.114], [0, 1.51, -0.014, 0.11, 0.112], [0, 1.53, -0.014, 0.114, 0.116]], (p) => (p.y < 1.385 ? glow : C), { seg: 18, up: [0, 0, -1], sub: 3 }));
  } else if (slot === 'body') {
    // a fitted jerkin with a stitched front, shoulder pieces and a belt
    const j = tube([[0, 0.93, z, 0.208, 0.174], [0, 0.99, z, 0.196, 0.162], [0, 1.1, z, 0.208, 0.172], [0, 1.25, z + 0.004, 0.224, 0.186], [0, 1.35, z, 0.214, 0.166], [0, 1.41, z, 0.132, 0.12], [0, 1.44, z, 0.098, 0.1]],
      (p) => (p.y > 1.405 || p.y < 0.945 ? glow : Math.abs(p.x) < 0.012 && p.z > 0 ? dark : Math.abs(Math.abs(p.x) - 0.11) < 0.012 && p.z > 0 ? k(C, 0.82) : C), { seg: 22, up: [0, 0, -1], sub: 3 });
    K.F('chest', fx, j);
    K.F('chest', 0, [0, 1, 2, 3].flatMap((i) => [box(0.05, 0.006, 0.006, [0, 1.06 + i * 0.075, z + 0.168 + (i === 2 ? 0.016 : i === 1 || i === 3 ? 0.01 : 0)], light, [0, 0, 0.5]), box(0.05, 0.006, 0.006, [0, 1.06 + i * 0.075, z + 0.168 + (i === 2 ? 0.016 : i === 1 || i === 3 ? 0.01 : 0)], light, [0, 0, -0.5])]));
    K.F('hips', 0, shellC(0, z, [[1.0, 0.217, 0.183], [0.962, 0.22, 0.186]], 0, Math.PI, 20, STRAP));
    K.M('hips', box(0.046, 0.042, 0.01, [0, 0.981, z + 0.188], BRASS));
    for (const s of [-1, 1]) {
      const b = s > 0 ? 'upperArmL' : 'upperArmR';
      K.F(b, fx, tube([[s * 0.215, 1.405, -0.005, 0.062, 0.066], [s * 0.226, 1.37, -0.005, 0.064, 0.068], [s * 0.234, 1.31, -0.005, 0.058, 0.06], [s * 0.238, 1.285, -0.005, 0.06, 0.062]], (p) => (p.y < 1.298 ? glow : C), { seg: 10, sub: 3 }));
      if (set === 'wolfhide') K.F(b, 0, ball([s * 0.225, 1.425, -0.004], [0.08, 0.04, 0.09], fur, 8));
      if (set === 'studded') K.M(b, [-1, 0, 1].map((i) => rivet([s * 0.312, 1.345, i * 0.045 - 0.004], 0.009, lin(0x9a9da0))));
    }
    if (set === 'wolfhide') K.F('chest', 0, tube(ringOf(10, (a) => [Math.sin(a) * 0.125, 1.425 + Math.cos(a) * 0.012, z + Math.cos(a) * 0.115, 0.03]).concat([[0, 1.437, z + 0.115, 0.03]]), fur, { seg: 6, sub: 2 }));
    if (set === 'studded') K.M('chest', [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => rivet([s * 0.11, 1.06 + i * 0.075, z + 0.162 + (i === 2 ? 0.014 : i % 2 ? 0.008 : 0)], 0.009, lin(0x9a9da0)))));
  } else if (slot === 'legs') {
    for (const s of [-1, 1]) {
      const x = s * 0.084, sh = s > 0 ? 'shinL' : 'shinR', th = s > 0 ? 'thighL' : 'thighR';
      K.F(th, fx, shellC(s * 0.09, 0.004, [[0.84, 0.093, 0.099], [0.72, 0.088, 0.094], [0.6, 0.078, 0.084], [0.57, 0.08, 0.086]], s * 0.5, 1.9, 12, (p) => (p.y < 0.585 || p.y > 0.828 ? glow : C)));
      K.F(sh, 0, ball([x, 0.498, 0.046], [0.056, 0.06, 0.038], (p) => (Math.hypot(p.x - x, p.y - 0.498) > 0.044 ? glow : C), 10));
      for (const y of [0.78, 0.66]) K.F(th, 0, shellC(s * 0.09, 0.004, [[y + 0.01, 0.094 - (0.78 - y) * 0.08, 0.1 - (0.78 - y) * 0.08], [y - 0.01, 0.093 - (0.78 - y) * 0.08, 0.099 - (0.78 - y) * 0.08]], Math.PI + s * 0.5, 1.3, 6, STRAP));
    }
  } else if (slot === 'hands') {
    for (const s of [-1, 1]) {
      const b = s > 0 ? 'foreArmL' : 'foreArmR', x = s * 0.26;
      K.F(b, fx, tube([fa(s, 1.0, 0.052), fa(s, 0.975, 0.049), fa(s, 0.92, 0.046), fa(s, 0.872, 0.042), fa(s, 0.858, 0.045)], (p) => (p.y > 0.985 || p.y < 0.872 ? glow : C), { seg: 10, sub: 2 }));
      K.F(b, 0, [0, 1, 2].map((i) => { const c = fa(s, 0.955 - i * 0.03, 0); return box(0.004, 0.005, 0.028, [c[0] + s * (0.049 - i * 0.002), c[1], c[2]], light, [0.5 * (i % 2 ? 1 : -1), 0, 0]); }));
      // the glove itself over the back of the hand and the fingers
      K.F(b, 0, tube([fa(s, 0.865, 0.034, 0.046), fa(s, 0.83, 0.03, 0.05), fa(s, 0.79, 0.027, 0.048), fa(s, 0.75, 0.024, 0.042), fa(s, 0.725, 0.016, 0.026)], (p) => (p.y > 0.85 ? dark : C), { seg: 10, sub: 2 }));
    }
  } else if (slot === 'feet') {
    // boots: a shaft up the shin and leather over the foot
    for (const s of [-1, 1]) {
      const x = s * 0.1, sh = s > 0 ? 'shinL' : 'shinR', ft = s > 0 ? 'footL' : 'footR';
      K.F(sh, fx, tube([[x, 0.34, 0.0, 0.056, 0.06], [x, 0.29, 0.0, 0.052, 0.058], [x, 0.18, 0.0, 0.05, 0.056], [x, 0.11, 0.004, 0.052, 0.06]], (p) => (p.y > 0.325 ? k(C, 0.45) : k(C, 0.7)), { seg: 12, sub: 2 }));
      K.F(sh, fx, ball([x, 0.06, 0.06], [0.046, 0.05, 0.11], (p) => (p.y < 0.02 ? k(C, 0.35) : k(C, 0.7)), 12));
    }
  }
}
function robe(K, slot, set, C) {
  const T = set === 'linen' ? lin(0x8a6a3a) : set === 'mooncloth' ? lin(0xd0d4dc) : lin(0xe2b23c), dark = k(C, 0.62), z = -0.006;
  if (slot === 'head') {
    // a hat pulled down to the brow: a dipping brim and a tall crown that bends over near the tip
    K.F('head', 0, shellC(0, ZC, [[1.72, 0.122, 0.154], [1.704, 0.205, 0.24], [1.678, 0.285, 0.317]], 0, Math.PI, 22, (p) => (Math.hypot(p.x, p.z) > 0.275 ? dark : C)));
    // the crown is as wide as the head it sits on, and a band inside closes it against the hair
    K.F('head', 0, tube([[0, 1.682, ZC, 0.112, 0.143], [0, 1.69, ZC, 0.126, 0.159], [0, 1.736, ZC, 0.124, 0.157], [0, 1.821, ZC, 0.1, 0.126], [0, 1.921, ZC - 0.01, 0.066, 0.078], [0, 2.006, ZC - 0.035, 0.036, 0.04], [0, 2.051, ZC - 0.08, 0.014, 0.014], [0, 2.061, ZC - 0.11, 0.004, 0.004]], (p) => (p.y < 1.756 && p.y > 1.714 ? T : C), { seg: 16, up: [0, 0, -1], sub: 3 }));
    K.M('head', box(0.04, 0.034, 0.008, [0, 1.735, ZC + 0.158], BRASS));
  } else if (slot === 'body') {
    // a mantle over the shoulders, a trimmed collar and a sash
    K.F('chest', 0, tube([[0, 1.345, z, 0.208, 0.158], [0, 1.375, z, 0.2, 0.152], [0, 1.41, z, 0.176, 0.138], [0, 1.445, z, 0.124, 0.114], [0, 1.47, z, 0.1, 0.102], [0, 1.495, z - 0.004, 0.097, 0.101]], (p) => (p.y < 1.36 || p.y > 1.478 ? T : C), { seg: 20, up: [0, 0, -1], sub: 3 }));
    K.F('hips', 0, shellC(0, z, [[1.02, 0.2, 0.167], [0.95, 0.207, 0.173]], 0, Math.PI, 20, T), warp(box(0.07, 0.3, 0.008, [0.06, 0.82, z + 0.176], (p) => (p.y < 0.7 ? k(T, 0.8) : T)), (p) => { p.z += (0.97 - p.y) * 0.06; }));
    K.M('chest', ball([0, 1.4, z + 0.132], [0.022, 0.022, 0.012], BRASS, 8));
    // the robe's body falls from the chest to the hips and flares a little below the sash
    K.F('chest', 0, tube([[0, 1.36, z, 0.2, 0.152], [0, 1.25, z, 0.206, 0.166], [0, 1.1, z, 0.198, 0.16]], C, { seg: 22, up: [0, 0, -1], sub: 2 }));
    K.F('hips', 0, tube([[0, 1.12, z, 0.198, 0.16], [0, 0.99, z, 0.205, 0.17], [0, 0.88, z, 0.218, 0.182], [0, 0.8, z, 0.226, 0.19]], (p) => (p.y < 0.81 ? k(C, 0.85) : C), { seg: 22, up: [0, 0, -1], sub: 2 }));
  } else if (slot === 'legs') {
    // the skirt of the robe, falling to the ankles in a panel round each leg so it moves when you walk
    for (const s of [-1, 1]) {
      const x = s * 0.1, th = s > 0 ? 'thighL' : 'thighR', sh = s > 0 ? 'shinL' : 'shinR';
      K.F(th, 0, tube([[x, 0.86, -0.004, 0.11, 0.128], [x, 0.72, -0.004, 0.112, 0.13], [x, 0.55, 0, 0.11, 0.128]], C, { seg: 14, sub: 2 }));
      K.F(sh, 0, tube([[x, 0.57, 0, 0.11, 0.128], [x, 0.36, 0.004, 0.116, 0.134], [x, 0.15, 0.01, 0.124, 0.142], [x, 0.13, 0.01, 0.124, 0.142]], (p) => (p.y < 0.17 ? T : C), { seg: 14, sub: 2 }));
    }
  }
}

const cache = new Map();
// The parts worn in one slot: [{ bone, metal, soft }], shapes in the man's rest pose. colour only matters for hide and cloth.
export function armourFor(style, slot, color = 0x888888) {
  if (!style) return [];
  const key = `${style}|${slot}|${style.includes(':') ? color : ''}`;
  if (cache.has(key)) return cache.get(key);
  const K = kit(), [fam, set] = style.split(':');
  if (fam === 'hide') hide(K, slot, set, lin(color));
  else if (fam === 'robe') robe(K, slot, set, lin(color));
  else {
    const S = { ...STYLES[fam], name: fam }, P = lin(S.plate), T = lin(S.trim);
    if (slot === 'head') head(K, S, P, T); else if (slot === 'body') body(K, S, P, T); else if (slot === 'legs') legs(K, S, P, T); else if (slot === 'shield') shield(K, S, P, T);
  }
  const out = K.done();
  cache.set(key, out);
  return out;
}

// Metal takes its shine from a small painted sky; leather, cloth and mail share one soft material
// that draws mail rings and scales where a part asks for them.
export const METAL = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.88, roughness: 0.34, envMapIntensity: 0.6 });
// cloth, leather and mail lie under plate: where two layers are close the plate always wins
export const SOFT = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
SOFT.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fx; varying float vFx; varying vec3 vRestP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = fx; vRestP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFx; varying vec3 vRestP;').replace('#include <color_fragment>', `#include <color_fragment>
    if (vFx > 0.5) {
      float f = vFx > 1.5 ? 120.0 : 250.0;
      vec2 q = vec2((vRestP.x + vRestP.z * 0.7) * f, vRestP.y * f);
      float row = floor(q.y / 3.14159);
      q.x += mod(row, 2.0) * 1.5708;
      float far = smoothstep(0.7, 2.0, max(fwidth(q.x), fwidth(q.y)));
      float pat = vFx > 1.5 ? 0.5 + 0.75 * fract(q.y / 3.14159) * (0.55 + 0.45 * abs(sin(q.x))) : 0.42 + 0.95 * abs(sin(q.x)) * abs(sin(q.y));
      diffuseColor.rgb *= mix(pat, 0.86, far);
    }`);
};
SOFT.customProgramCacheKey = () => 'armour-soft';
export function armourEnv(renderer) {
  if (METAL.envMap) return;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#9fc0e6'); g.addColorStop(0.42, '#e6eef6'); g.addColorStop(0.5, '#f4efe2'); g.addColorStop(0.56, '#6e6a58'); g.addColorStop(1, '#2c2a24');
  x.fillStyle = g; x.fillRect(0, 0, 128, 64);
  const sun = x.createRadialGradient(40, 16, 0, 40, 16, 14); sun.addColorStop(0, 'rgba(255,250,235,1)'); sun.addColorStop(1, 'rgba(255,250,235,0)');
  x.fillStyle = sun; x.fillRect(0, 0, 128, 64);
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer);
  METAL.envMap = pm.fromEquirectangular(tex).texture; METAL.needsUpdate = true;
  pm.dispose(); tex.dispose();
}
// A slot's parts as one model, for pack pictures.
export function armourModel(style, slot, color) {
  const g = new THREE.Group();
  for (const pc of armourFor(style, slot, color)) { if (pc.metal) g.add(new THREE.Mesh(pc.metal, METAL)); if (pc.soft) g.add(new THREE.Mesh(pc.soft, SOFT)); }
  return g;
}
