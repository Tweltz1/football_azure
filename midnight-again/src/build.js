import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surfaces } from './textures.js';
import { lit } from './light.js';

// Hundreds of small painted pieces, joined into one mesh per material so phones can draw them quickly.
export const clock = { value: 0 };
const V = THREE.Vector3;

let mats;
export function materials() {
  if (mats) return mats;
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const bulb = new THREE.MeshBasicMaterial({ vertexColors: true });
  // Fairground bulbs, chasing each other along the strings.
  bulb.onBeforeCompile = (s) => {
    s.uniforms.uT = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\n#ifdef USE_INSTANCING\n#define INST instanceMatrix\n#else\n#define INST mat4(1.)\n#endif').replace('#include <color_vertex>', '#include <color_vertex>\nvec3 wp = (modelMatrix * vec4((INST * vec4(position, 1.)).xyz, 1.)).xyz; float ph = floor(wp.x * 1.7) + floor(wp.y * 2.3) * 3. + floor(wp.z * 1.7) * 5.; vColor.rgb *= 1.55 + .75 * sin(uT * 2.6 + ph * 1.9);');
  };
  bulb.customProgramCacheKey = () => 'bulb';
  const leaves = lit(std({ ...surfaces.sprig(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.4 }), 'leaves', 0);
  { const was = leaves.onBeforeCompile; leaves.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; }
  const N = (k) => new THREE.Vector2(k, k);
  return (mats = {
    paint: lit(std({ ...surfaces.paint(), normalScale: N(0.8) }), 'paint'),
    gloss: lit(std({ roughness: 0.34 }), 'gloss'),
    cloth: lit(std({ ...surfaces.cloth(), normalScale: N(0.9), side: THREE.DoubleSide }), 'cloth', 0.35),
    leaf: lit(std({ ...surfaces.leaf(), envMapIntensity: 0.35, normalScale: N(1.2) }), 'leaf', 0),
    leaves,
    boards: lit(std({ ...surfaces.boards() }), 'boards'),
    brass: lit(std({ metalness: 1, ...surfaces.brass(), normalScale: N(0.6) }), 'brass', 0.2),
    iron: lit(std({ metalness: 0.5, ...surfaces.iron(), normalScale: N(0.9) }), 'iron'),
    bulb,
  });
}

// Lays each material flat over a piece at its real size, with the grain along its longest side.
const REPEAT = { paint: 0.8, cloth: 0.5, leaf: 0.55, boards: 0.25, brass: 1, iron: 0.8 };
function wrapped(g, k, sx, sy, sz, seed) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), S = [sx, sy, sz]; g.computeBoundingBox(); const b = g.boundingBox, L = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz], q = [new V(), new V(), new V()], e = new V(), f = new V(), o = (seed * 0.618) % 1;
  for (let i = 0; i < p.count; i += 3) {
    for (let j = 0; j < 3; j++) q[j].set(p.getX(i + j) * sx, p.getY(i + j) * sy, p.getZ(i + j) * sz); e.subVectors(q[1], q[0]).cross(f.subVectors(q[2], q[0]));
    const n = [Math.abs(e.x), Math.abs(e.y), Math.abs(e.z)], ax = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2; let [u, v] = [0, 1, 2].filter((a) => a !== ax); if (L[v] > L[u]) [u, v] = [v, u];
    for (let j = 0; j < 3; j++) { const a = [q[j].x, q[j].y, q[j].z]; uv[(i + j) * 2] = a[u] * k + o; uv[(i + j) * 2 + 1] = a[v] * k + o * 1.7; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export class Batch {
  constructor() { this.g = {}; }
  // color: a hex, or fn(x, y, z) in the piece's own space
  add(mat, geo, color, at = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); const p = g.attributes.position, K = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { if (typeof color === 'function') c.set(color(p.getX(i), p.getY(i), p.getZ(i), i)); else if (i === 0) c.set(color); K.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(K, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(new V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), Array.isArray(scale) ? new V(...scale) : new V(scale, scale, scale));
    if (REPEAT[mat]) { const s = Array.isArray(scale) ? scale : [scale, scale, scale]; wrapped(g, REPEAT[mat], ...s, Math.abs(at[0] * 7.1 + at[1] * 3.3 + at[2] * 5.7)); }
    g.applyMatrix4(m); if (this.under) g.applyMatrix4(this.under); (this.g[mat] ||= []).push(g); return this;
  }
  // Everything added inside fn is moved together.
  group(at, rotY, scale, fn) {
    const was = this.under, m = new THREE.Matrix4().compose(new V(...at), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), rotY), new V(scale, scale, scale));
    this.under = was ? was.clone().multiply(m) : m; fn(this); this.under = was; return this;
  }
  mesh(shadows = true) {
    const out = new THREE.Group(), M = materials();
    for (const [k, list] of Object.entries(this.g)) { const m = new THREE.Mesh(mergeGeometries(list), M[k]); m.castShadow = shadows && k !== 'bulb'; m.receiveShadow = k !== 'bulb'; out.add(m); }
    return out;
  }
}

// The open fair has thousands of pieces in view, so its copies use fewer triangles.
let LIGHT = false;
export const lightly = (fn) => { LIGHT = true; try { return fn(); } finally { LIGHT = false; } };
const box = (x, y, z, r = 0.03) => (LIGHT && Math.min(x, y, z) < 0.12 ? new THREE.BoxGeometry(x, y, z) : new RoundedBoxGeometry(x, y, z, LIGHT ? 1 : 2, Math.min(r, x / 2.1, y / 2.1, z / 2.1)));
const cyl = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, LIGHT ? Math.min(n, a > 1 ? 32 : 10) : n, 1, open);
const orb = (r, n = 1) => new THREE.IcosahedronGeometry(r, LIGHT && r < 0.06 ? 0 : n);
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const geo = { box, cyl, orb, lathe };
const WARM = 0xffb45e;

export function rope(b, a, c, sag, { color = WARM, every = 0.42, size = 0.05 } = {}) {
  const A = new V(...a), C = new V(...c), pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = A.clone().lerp(C, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
  const k = new THREE.CatmullRomCurve3(pts), L = k.getLength(), n = Math.max(2, Math.round(L / every));
  b.add('iron', new THREE.TubeGeometry(k, 14, 0.012, 4), 0x1a1420);
  for (let i = 1; i < n; i++) { const p = k.getPointAt(i / n); b.add('bulb', orb(size), Array.isArray(color) ? color[i % color.length] : color, [p.x, p.y - 0.07, p.z]); }
}

export function lampPost(b, x, z, h = 3.6, col = 0x2c2340) {
  b.add('iron', lathe([[0.2, 0], [0.2, 0.08], [0.13, 0.14], [0.13, 0.32], [0.07, 0.42], [0.05, h * 0.6], [0.07, h * 0.62], [0.045, h * 0.65], [0.04, h - 0.3], [0.1, h - 0.2], [0.12, h - 0.12], [0, h - 0.1]], 14), col, [x, 0, z]);
  b.add('bulb', new THREE.SphereGeometry(0.17, 16, 12), 0xffc478, [x, h + 0.06, z]);
  b.add('brass', lathe([[0.001, 0.32], [0.03, 0.3], [0.03, 0.24], [0.15, 0.2], [0.16, 0.17], [0, 0.17]], 14), 0xd9a14a, [x, h + 0.04, z]);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.78; b.add('brass', cyl(0.008, 0.008, 0.34, 5), 0xd9a14a, [x + Math.cos(a) * 0.17, h + 0.05, z + Math.sin(a) * 0.17]); }
}

// A round striped tent with a sagging roof, scalloped edge and a flag.
export function tent(b, x, z, r, h, A, B, seed = 1) {
  const n = 16, seg = n * 6, roof = [], uv = [], idx = [], rows = 9, wall = h * 0.52;
  for (let i = 0; i <= rows; i++) for (let s = 0; s <= seg; s++) {
    const t = i / rows, a = (s / seg) * Math.PI * 2, rib = Math.abs(Math.sin((s / seg) * Math.PI * n)), rad = r * 1.08 * (0.03 + 0.97 * Math.pow(t, 1.35)), y = h - (h - wall) * Math.pow(t, 0.72) - rib * 0.07 * r * 0.25 * Math.sin(t * 3.14);
    roof.push(Math.cos(a) * rad, y, Math.sin(a) * rad); uv.push((s / seg) * 6, t * 2);
  }
  for (let i = 0; i < rows; i++) for (let s = 0; s < seg; s++) { const p = i * (seg + 1) + s, q = p + seg + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(roof, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const stripe = () => { let k = 0, c = A; return (px, py, pz, i) => { if (i % 6 === 0) k = i / 6; c = Math.floor((k % seg) / 6) % 2 ? A : B; return c; }; };
  b.group([x, 0, z], seed, 1, () => {
    b.add('cloth', g, stripe());
    // Hanging scallops
    const sp = [], su = [], sc = []; for (let i = 0; i < n * 2; i++) { const a0 = (i / (n * 2)) * 6.2832, a1 = ((i + 1) / (n * 2)) * 6.2832; for (let k = 0; k < 5; k++) { const t0 = k / 5, t1 = (k + 1) / 5, y = (t) => wall - 0.02 - 0.3 * Math.sin(t * Math.PI) - 0.08, P = (t, yy) => { const a = a0 + (a1 - a0) * t; return [Math.cos(a) * r * 1.085, yy, Math.sin(a) * r * 1.085]; }; const q = [P(t0, wall + 0.02), P(t1, wall + 0.02), P(t0, y(t0)), P(t0, y(t0)), P(t1, wall + 0.02), P(t1, y(t1))]; q.forEach((v) => { sp.push(...v); su.push(0, 0); }); sc.push(i); } }
    const s2 = new THREE.BufferGeometry(); s2.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); s2.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); s2.computeVertexNormals();
    b.add('cloth', s2, (a, c, d, i) => (sc[Math.floor(i / 6)] % 2 ? A : B));
    const w = cyl(r, r, wall, n * 6, true); b.add('cloth', w, (px, py, pz) => (Math.floor(((Math.atan2(pz, px) / 6.2832 + 1) % 1) * n + 0.001) % 2 ? A : B), [0, wall / 2, 0]);
    b.add('brass', lathe([[0.001, 0], [0.07, 0.02], [0.03, 0.1], [0.09, 0.2], [0.001, 0.32]], 12), 0xe0a850, [0, h - 0.04, 0]);
    b.add('iron', cyl(0.02, 0.02, 1, 6), 0x2c2340, [0, h + 0.6, 0]); const f = new THREE.PlaneGeometry(0.7, 0.34, 8, 1); f.translate(0.36, 0, 0); { const p = f.attributes.position; for (let i = 0; i < p.count; i++) { p.setZ(i, Math.sin(p.getX(i) * 7) * 0.05); p.setY(i, p.getY(i) * (1 - p.getX(i) * 0.9)); } } b.add('cloth', f, A, [0, h + 0.92, 0]);
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.2832; b.add('bulb', orb(0.055), WARM, [Math.cos(a) * r * 1.1, wall + 0.05, Math.sin(a) * r * 1.1]); }
  });
}

export function stall(b, x, z, rot, A, B, kind = 0) { // kind: 0 cans, 1 balloons, 2 toffee apples, 3 doughnuts, 4 lanterns, 5 cocoa and cakes
  b.group([x, 0, z], rot, 1, () => {
    for (let i = 0; i < 8; i++) b.add('paint', box(0.36, 1, 0.08, 0.02), i % 2 ? A : B, [(i - 3.5) * 0.37, 0.5, 0.9]);
    b.add('paint', box(3.2, 0.09, 0.62), 0xb9733c, [0, 1.05, 0.95]); b.add('paint', box(3, 2.5, 0.1), 0x4a2a44, [0, 1.25, -0.8]);
    for (const s of [-1, 1]) { b.add('paint', box(0.1, 1, 1.7), A, [s * 1.48, 0.5, 0.05]); for (const q of [0.9, -0.75]) b.add('paint', box(0.1, 2.75, 0.1), 0xf0dcb4, [s * 1.48, 1.37, q]); }
    const n = 10, g = new THREE.CylinderGeometry(1.35, 1.35, 3.4, n * 1, 1, true, 0.25, 1.15); for (let i = 0; i < 10; i++) { const p = new THREE.PlaneGeometry(0.34, 2.3, 1, 8), a = p.attributes.position; for (let k = 0; k < a.count; k++) { const t = 0.5 - a.getY(k) / 2.3; a.setXYZ(k, a.getX(k), 3.05 - t * t * 0.75, -0.95 + t * 2.35); } p.computeVertexNormals(); b.add('cloth', p, i % 2 ? A : B, [(i - 4.5) * 0.34, 0, 0]); const e = new THREE.CircleGeometry(0.17, 12, Math.PI, Math.PI); b.add('cloth', e, i % 2 ? A : B, [(i - 4.5) * 0.34, 2.3, 1.4]); b.add('bulb', orb(0.045), WARM, [(i - 4.5) * 0.34, 2.36, 1.44]); }
    if (kind === 0) for (let i = 0; i < 9; i++) b.add('paint', cyl(0.1, 0.085, 0.26, 12), [0xe35d4f, 0xf4c25b, 0x3f9c94][i % 3], [((i % 5) - 2) * 0.3 + (i > 4 ? 0.15 : 0), 1.72 + (i > 4 ? 0.27 : 0), -0.55]); 
    if (kind === 0) b.add('paint', box(1.8, 0.08, 0.4), 0xb9733c, [0, 1.55, -0.55]);
    if (kind === 1) for (let i = 0; i < 7; i++) { const c = [0xe35d4f, 0xf4c25b, 0x5ab3a4, 0xb78be0, 0xf08fa0][i % 5]; b.add('gloss', new THREE.SphereGeometry(0.24, 18, 14), c, [(i - 3) * 0.42, 1.75 + (i % 2) * 0.45, -0.5], [0, 0, 0], [1, 1.18, 1]); }
    if (kind === 2) for (let i = 0; i < 5; i++) { b.add('gloss', orb(0.16, 3), 0xc63a32, [(i - 2) * 0.42, 1.36, 0.95]); b.add('paint', cyl(0.014, 0.014, 0.3, 6), 0xf0dcb4, [(i - 2) * 0.42, 1.58, 0.95]); }
    if (kind === 3) { for (let i = 0; i < 11; i++) b.add('gloss', new THREE.TorusGeometry(0.11, 0.05, 8, 14), [0xc98a4a, 0xf08fa0, 0x6a3a26][i % 3], [((i % 6) - 2.5) * 0.4, 1.15 + (i > 5 ? 0.1 : 0), 0.95 + (i > 5 ? 0.08 : 0)], [Math.PI / 2, 0, 0]); b.add('gloss', new THREE.TorusGeometry(0.6, 0.27, 12, 26), 0xf08fa0, [0, 3.75, 0.4]); for (let i = 0; i < 16; i++) b.add('bulb', orb(0.05), WARM, [Math.cos(i * 0.3927) * 0.95, 3.75 + Math.sin(i * 0.3927) * 0.95, 0.45]); }
    if (kind === 4) for (let i = 0; i < 7; i++) { const y = 1.75 + (i % 2) * 0.4, X = (i - 3) * 0.42; b.add('paint', lathe([[0.001, 0.2], [0.1, 0.17], [0.17, 0], [0.1, -0.17], [0.001, -0.2]], 12), [0xe35d4f, 0xf4c25b, 0x5ab3a4][i % 3], [X, y, 0.7]); b.add('bulb', orb(0.09), WARM, [X, y - 0.2, 0.7]); }
    if (kind === 5) { for (let i = 0; i < 6; i++) b.add('paint', lathe([[0.001, 0], [0.06, 0], [0.075, 0.13], [0.06, 0.13], [0.055, 0.1], [0.001, 0.1]], 12), i % 2 ? 0xf6ead2 : 0x5ab3a4, [(i - 2.5) * 0.4, 1.1, 1.05]); b.add('brass', lathe([[0.001, 0], [0.2, 0], [0.24, 0.12], [0.2, 0.5], [0.08, 0.58], [0.001, 0.66]], 18), 0xe0a850, [0.9, 1.1, 0.75]); b.add('paint', lathe([[0.001, 0.2], [0.17, 0.18], [0.18, 0], [0.001, 0]], 18), 0xf08fa0, [-0.9, 1.1, 0.75]); }
  });
}

// Sprays of leaves standing off a shape. at(i) gives a point and which way is out.
export function foliage(b, n, size, at, tone, seed = 1) {
  const P = [], N = [], U = [], C = [], c = new V(), o = new V(), x = new V(), y = new V(), up = new V(0, 1, 0), h = (i) => { const s = Math.sin(i * 91.7 + seed * 13.1) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < n; i++) {
    at(i, c, o); const k = tone(c) * (0.82 + h(i + 0.3) * 0.36), s = size * (0.75 + h(i + 0.7) * 0.5), a = h(i) * 6.283, t = new V(h(i + 0.1) - 0.5, h(i + 0.2) - 0.5, h(i + 0.4) - 0.5).multiplyScalar(1.1).add(o).normalize(); x.crossVectors(Math.abs(t.y) > 0.95 ? new V(1, 0, 0) : up, t).normalize(); y.crossVectors(t, x); const u = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)), v = new V().crossVectors(t, u);
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(c.x + (u.x * p + v.x * q) * s, c.y + (u.y * p + v.y * q) * s, c.z + (u.z * p + v.z * q) * s); N.push(o.x, o.y, o.z); U.push((p + 1) / 2, (q + 1) / 2); C.push(k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const k = new THREE.Color(); b.add('leaves', g, (x_, y_, z_, i) => k.setScalar(C[i]));
}

export function hedge(b, x, z, w, d, h, lights = true) {
  const g = new RoundedBoxGeometry(w, h, d, LIGHT ? 2 : 4, 0.16), p = g.attributes.position, n = g.attributes.normal; const N = (a, c, e) => Math.sin(a * 7.1 + c * 3) * Math.sin(c * 6.3 + e * 5) * Math.sin(e * 7.7 + a * 2);
  for (let i = 0; i < p.count; i++) { const k = 0.05 * N(p.getX(i) + x, p.getY(i), p.getZ(i) + z); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); }
  { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); u.setXY(i, ax > 0.7 ? p.getZ(i) : p.getX(i), ay > 0.7 ? p.getZ(i) : p.getY(i)); } }
  b.add('leaf', g, (px, py) => new THREE.Color().setScalar(0.35 + 0.65 * (py / h + 0.5)), [x, h / 2 + 0.12, z]);
  b.add('paint', box(w + 0.06, 0.26, d + 0.06), 0x7a3b4c, [x, 0.13, z]);
  { const R = (i, k) => { const s = Math.sin(i * 57.3 + k * 19.1 + x * 3 + z) * 43758.5; return s - Math.floor(s); }, side = w * h * 2, end = d * h * 2, all = side + end + w * d, n = Math.round(all * (LIGHT ? 5 : 7));
    foliage(b, n, 0.17, (i, c, o) => { const t = R(i, 1) * all, s = R(i, 2) > 0.5 ? 1 : -1, p = R(i, 3) - 0.5, q = R(i, 4) - 0.5; if (t < side) { c.set(p * w, q * h, (s * d) / 2); o.set(0, 0.25, s); } else if (t < side + end) { c.set((s * w) / 2, q * h, p * d); o.set(s, 0.25, 0); } else { c.set(p * w, h / 2, q * d); o.set(0, 1, 0); } o.normalize(); c.x += x; c.z += z; c.y += h / 2 + 0.12; }, (c) => 0.4 + 0.7 * Math.min(1, c.y / h), x + z); }
  if (lights) for (let i = 0; i < 14; i++) { const a = i * 2.4 + x, s = i % 2 ? 1 : -1; b.add('bulb', orb(0.032), [WARM, 0xff7a6a, 0x7fe0d0][i % 3], i % 3 ? [x + Math.sin(a) * w * 0.46, 0.4 + ((i * 0.37) % 1) * (h - 0.35), z + s * d * 0.505] : [x + s * w * 0.505, 0.4 + ((i * 0.37) % 1) * (h - 0.35), z + Math.sin(a) * d * 0.46]); }
}

// One panel of striped fence from (x, z), running along x (or z when turned).
export function fence(b, x, z, turn, A, B, h) {
  b.group([x, 0, z], turn ? Math.PI / 2 : 0, 1, () => {
    for (let i = 0; i < 6; i++) { const k = h - 0.12 + 0.07 * Math.sin(((i + 0.5) / 6) * Math.PI); b.add('paint', box(0.315, k, 0.07, 0.02), i % 2 ? A : B, [(i - 2.5) * 0.333, 0.08 + k / 2, 0]); }
    b.add('paint', box(2, 0.07, 0.13, 0.02), 0xf0dcb4, [0, 0.16, 0]); b.add('brass', cyl(0.028, 0.028, 2, 10), 0xe0a850, [0, h + 0.02, 0], [0, 0, Math.PI / 2]);
  });
}
export function post(b, x, z, h, lit) {
  b.add('paint', box(0.2, h + 0.1, 0.2, 0.04), 0x7d1f3a, [x, (h + 0.1) / 2, z]); b.add('brass', lathe([[0.15, 0], [0.15, 0.05], [0.06, 0.09], [0.06, 0.12], [0, 0.12]], 12), 0xe0a850, [x, h + 0.1, z]);
  if (lit) b.add('bulb', new THREE.SphereGeometry(0.085, 14, 10), 0xffc070, [x, h + 0.28, z]); else b.add('brass', new THREE.SphereGeometry(0.075, 14, 10), 0xe0a850, [x, h + 0.27, z]);
}

export function balloons(b, x, z, y = 2.6) {
  const cols = [0xe35d4f, 0xf4c25b, 0x5ab3a4, 0xb78be0, 0xf08fa0, 0xf6ead2];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.18 + (i % 3) * 0.17, p = [x + Math.cos(a) * r, y + ((i * 0.37) % 1) * 0.7, z + Math.sin(a) * r]; b.add('gloss', new THREE.SphereGeometry(0.21, 18, 14), cols[i % 6], p, [0, 0, 0], [1, 1.2, 1]); const g = new THREE.TubeGeometry(new THREE.LineCurve3(new V(...p), new V(x, 0.9, z)), 1, 0.006, 4); b.add('iron', g, 0xcccccc); }
  b.add('paint', box(0.5, 0.9, 0.5), 0x3f7f86, [x, 0.45, z]);
}
export function crates(b, x, z) { b.add('boards', box(0.9, 0.9, 0.9, 0.04), 0xffffff, [x, 0.45, z], [0, 0.3, 0]); b.add('boards', box(0.7, 0.7, 0.7, 0.04), 0xe8d8c8, [x + 0.95, 0.35, z + 0.2], [0, -0.25, 0]); b.add('boards', box(0.6, 0.6, 0.6, 0.04), 0xffffff, [x + 0.12, 1.2, z], [0, 0.9, 0]); }

// ---- The big rides ----
export function wheel(r = 9) {
  const spin = new THREE.Group(), b = new Batch(), n = 14, cols = [0xe35d4f, 0xf4c25b, 0x3f9c94, 0x8c5bb0];
  for (const z of [-0.7, 0.7]) {
    for (const k of [1, 0.9]) b.add('iron', new THREE.TorusGeometry(r * k, 0.06, 6, 72), 0xb9708a, [0, 0, z]);
    for (let i = 0; i < n * 5; i++) { const a = (i / (n * 5)) * 6.2832; b.add('bulb', orb(0.1), i % 5 ? 0xff9a50 : 0x7fe0d0, [Math.cos(a) * r, Math.sin(a) * r, z * 1.12]); }
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; b.add('iron', cyl(0.035, 0.05, r, 6), 0xb9708a, [Math.cos(a) * r / 2, Math.sin(a) * r / 2, z], [0, 0, a - Math.PI / 2]); for (let k = 2; k < 9; k++) b.add('bulb', orb(0.065), 0xffc070, [Math.cos(a) * r * k / 9.6, Math.sin(a) * r * k / 9.6, z * 1.1]); }
  }
  b.add('brass', cyl(0.5, 0.5, 2, 20), 0xe0a850, [0, 0, 0], [Math.PI / 2, 0, 0]); spin.add(b.mesh(false));
  const cars = [], sets = []; for (let i = 0; i < 4; i++) { const c = new Batch(), col = cols[i]; c.add('paint', lathe([[0.001, -1.5], [0.5, -1.45], [0.68, -1.1], [0.66, -0.9]], 18), col); c.add('cloth', lathe([[0.001, 0.12], [0.3, -0.05], [0.78, -0.28], [0.8, -0.36]], 18), (x, y, z) => (Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 10) % 2 ? col : 0xf6ead2)); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; c.add('brass', cyl(0.02, 0.02, 0.75, 6), 0xe0a850, [Math.cos(a) * 0.62, -0.62, Math.sin(a) * 0.62]); } c.add('bulb', orb(0.08), 0xffc070, [0, -0.45, 0]); for (const q of c.mesh(false).children) { const m = new THREE.InstancedMesh(q.geometry, q.material, Math.ceil((n - i) / 4)); m.frustumCulled = false; sets.push([i, m]); } }
  for (let i = 0; i < n; i++) cars.push({ a: (i / n) * 6.2832 });
  const out = new THREE.Group(), M = new THREE.Matrix4(); out.add(spin, ...sets.map((s) => s[1])); const legs = new Batch(); for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) legs.add('iron', cyl(0.13, 0.2, Math.hypot(r + 1.6, 4.5), 8), 0x6a4a78, [s * 2.25, -(r + 1.6) / 2, z], [0, 0, s * Math.atan2(4.5, r + 1.6)]); out.add(legs.mesh(false));
  out.userData.tick = (t) => { spin.rotation.z = t * 0.09; for (const [c, m] of sets) { for (let i = c, k = 0; i < n; i += 4, k++) { const a = cars[i].a + t * 0.09; m.setMatrixAt(k, M.makeRotationZ(Math.sin(t * 1.3 + a * 3) * 0.05).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0)); } m.instanceMatrix.needsUpdate = true; } };
  out.position.y = r + 1.6; return out;
}

export function carousel() {
  const out = new THREE.Group(), base = new Batch(), n = 24;
  base.add('paint', lathe([[4.1, 0], [4.1, 0.34], [3.9, 0.42], [0, 0.42]], 48), 0x7d1f3a); base.add('brass', new THREE.TorusGeometry(4.08, 0.05, 8, 64), 0xe0a850, [0, 0.36, 0], [Math.PI / 2, 0, 0]);
  out.add(base.mesh(false));
  const top = new Batch(), cc = (x, y, z) => (Math.floor(((Math.atan2(z, x) / 6.2832 + 1) % 1) * n + 0.01) % 2 ? 0xc8434a : 0xf6ead2);
  top.add('cloth', lathe([[0.05, 6.3], [0.5, 5.7], [2, 5.05], [4.3, 4.55]], 96), cc); top.add('paint', lathe([[4.32, 4.6], [4.42, 4.2], [4.3, 3.95], [4.2, 3.95]], 48), 0x3f7f86); top.add('gloss', lathe([[1, 0.4], [1.1, 0.7], [0.8, 1.2], [0.75, 3.4], [1.1, 4], [1.2, 4.5]], 24), 0xf0c878);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; top.add('bulb', orb(0.075), i % 2 ? 0xffc070 : 0xff8a6a, [Math.cos(a) * 4.45, 4.22, Math.sin(a) * 4.45]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; top.add('paint', lathe([[0.001, 0.36], [0.24, 0], [0.001, -0.36]], 4), 0xf4c25b, [Math.cos(a) * 4.42, 4.28, Math.sin(a) * 4.42], [0, -a, 0], [0.3, 0.6, 1]); for (let k = 1; k < 5; k++) top.add('bulb', orb(0.05), 0xffc070, [Math.cos(a) * k * 0.95, 4.42 + (4 - k) * 0.24, Math.sin(a) * k * 0.95]); }
  const ring = new THREE.Group(); ring.add(top.mesh(false)); const horses = [], tint = [0xf6ead2, 0x8c5bb0, 0xf6ead2, 0x3f9c94, 0xf6ead2, 0xe35d4f, 0xf6ead2, 0xf4c25b];
  for (let i = 0; i < 8; i++) { const h = new Batch(); horse(h, tint[i]); const m = h.mesh(false), a = (i / 8) * 6.2832; m.position.set(Math.cos(a) * 3.05, 1.5, Math.sin(a) * 3.05); m.rotation.y = -a; m.userData.a = a; horses.push(m); ring.add(m); } out.userData.horses = horses;
  out.add(ring); out.userData.tick = (t) => { ring.rotation.y = -t * 0.35; horses.forEach((h, i) => { h.position.y = 1.45 + Math.sin(t * 2 + i * 1.6) * 0.25; }); };
  return out;
}
// One horse on its own, off its pole. Its feet are 0.68 below its middle.
export function looseHorse(col = 0x3f9c94) { const b = new Batch(); horse(b, col, false); return b.mesh(); }
function horse(b, col, pole = true) {
  const tube = (pts, r) => { const k = new THREE.CatmullRomCurve3(pts.map((p) => new V(...p))), n = 14, g = new THREE.TubeGeometry(k, n, 1, 12), p = g.attributes.position; for (let i = 0; i <= n; i++) { const c = k.getPointAt(i / n), q = (i / n) * (r.length - 1), j = Math.min(r.length - 2, Math.floor(q)), w = r[j] + (r[j + 1] - r[j]) * (q - j); for (let s = 0; s <= 12; s++) { const x = i * 13 + s; p.setXYZ(x, c.x + (p.getX(x) - c.x) * w, c.y + (p.getY(x) - c.y) * w, c.z + (p.getZ(x) - c.z) * w); } } g.computeVertexNormals(); return g; };
  if (pole) b.add('brass', cyl(0.035, 0.035, 5, 10), 0xe0a850, [0, 0.4, 0]);
  b.add('gloss', tube([[0, 0, -0.75], [0, 0.04, -0.4], [0, -0.02, 0.05], [0, 0.06, 0.45], [0, 0.3, 0.68]], [0.05, 0.27, 0.24, 0.28, 0.17]), col); b.add('gloss', tube([[0, 0.12, 0.5], [0, 0.5, 0.72], [0, 0.8, 0.82]], [0.23, 0.15, 0.12]), col); b.add('gloss', tube([[0, 0.9, 0.74], [0, 0.82, 0.94], [0, 0.66, 1.14]], [0.07, 0.125, 0.07]), col);
  for (const s of [-1, 1]) { b.add('gloss', new THREE.ConeGeometry(0.035, 0.14, 8), col, [s * 0.06, 0.98, 0.76]); b.add('gloss', tube([[s * 0.13, -0.1, 0.42], [s * 0.14, -0.32, 0.72], [s * 0.14, -0.6, 0.62]], [0.11, 0.065, 0.045]), col); b.add('gloss', tube([[s * 0.13, -0.05, -0.5], [s * 0.14, -0.4, -0.62], [s * 0.14, -0.62, -0.92]], [0.14, 0.065, 0.045]), col); b.add('brass', orb(0.06, 2), 0xe0a850, [s * 0.14, -0.62, 0.61]); b.add('brass', orb(0.06, 2), 0xe0a850, [s * 0.14, -0.64, -0.95]); b.add('gloss', orb(0.02, 1), 0x1a1016, [s * 0.1, 0.84, 0.92]); }
  b.add('gloss', tube([[0, 1.0, 0.72], [0, 0.72, 0.56], [0, 0.35, 0.4]], [0.05, 0.1, 0.05]), 0xe0a850); b.add('gloss', tube([[0, 0.08, -0.72], [0, 0.05, -1], [0, -0.4, -1.08]], [0.06, 0.11, 0.03]), 0xe0a850); b.add('cloth', new RoundedBoxGeometry(0.58, 0.16, 0.52, 3, 0.07), 0xc8434a, [0, 0.2, -0.05]); b.add('gloss', new THREE.TorusGeometry(0.29, 0.03, 8, 24), 0xc8434a, [0, 0.03, 0.34]);
}

export function train() {
  const out = new THREE.Group(), b = new Batch(), D = 0x274a58, T = 0x5fd8c8;
  // Nose at x = 0, cars trailing behind.
  b.add('paint', cyl(0.62, 0.62, 2.5, 28), D, [-1.6, 1.25, 0], [0, 0, Math.PI / 2]); b.add('brass', cyl(0.66, 0.66, 0.12, 28), 0xe0a850, [-0.4, 1.25, 0], [0, 0, Math.PI / 2]); b.add('brass', cyl(0.65, 0.65, 0.08, 28), 0xe0a850, [-1.6, 1.25, 0], [0, 0, Math.PI / 2]);
  b.add('bulb', new THREE.SphereGeometry(0.26, 18, 14), 0xbffff0, [-0.28, 1.4, 0]); b.add('iron', lathe([[0.16, 0], [0.14, 0.5], [0.3, 0.8], [0.3, 0.86], [0.2, 0.86]], 18), 0x20202c, [-0.95, 1.8, 0]); b.add('brass', new THREE.SphereGeometry(0.22, 16, 10), 0xe0a850, [-1.9, 1.85, 0]);
  b.add('paint', box(1.5, 1.5, 1.5, 0.08), 0x7d1f3a, [-3.5, 1.45, 0]); b.add('paint', box(1.8, 0.1, 1.8), 0x20202c, [-3.5, 2.55, 0]); for (const s of [-1, 1]) b.add('bulb', box(0.7, 0.5, 0.04), T, [-3.5, 1.75, s * 0.76]);
  b.add('iron', new THREE.ConeGeometry(0.8, 0.9, 4), 0xe0a850, [-0.05, 0.42, 0], [0, 0, -Math.PI / 2], [1, 1, 1.1]);
  for (let c = 0; c < 2; c++) { const x = -6.4 - c * 3.5; b.add('paint', box(3.1, 1.1, 1.5, 0.08), c ? 0x7d1f3a : D, [x, 1.15, 0]); b.add('paint', box(3.3, 0.12, 1.75), 0xf0dcb4, [x, 2.6, 0]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { b.add('brass', cyl(0.03, 0.03, 1, 6), 0xe0a850, [x - 1.35 + i * 0.9, 2.1, s * 0.68]); b.add('bulb', orb(0.06), T, [x - 1.2 + i * 0.8, 2.48, s * 0.88]); } b.add('bulb', box(2.6, 0.05, 1.1), 0x2f8c80, [x, 1.72, 0]); }
  for (const x of [-0.9, -1.7, -2.5, -3.9, -5.4, -7.4, -8.9, -10.9]) for (const s of [-1, 1]) b.add('iron', cyl(0.36, 0.36, 0.1, 20), 0x20202c, [x, 0.42, s * 0.62], [Math.PI / 2, 0, 0]);
  out.add(b.mesh()); return out;
}

export function tower(face) {
  const out = new THREE.Group(), b = new Batch();
  b.add('paint', box(3.4, 9, 3.4, 0.1), 0x5b3560, [0, 4.5, 0]); for (const x of [-1.72, 1.72]) for (const z of [-1.72, 1.72]) b.add('paint', box(0.34, 9.4, 0.34, 0.05), 0xf0dcb4, [x, 4.7, z]);
  for (const y of [2.6, 5.2, 9]) b.add('paint', box(3.9, 0.24, 3.9, 0.05), 0xf0dcb4, [0, y, 0]); for (const y of [3.2, 6]) b.add('bulb', box(0.7, 1.3, 0.06, 0.02), 0xc9702c, [0, y + 0.6, 1.72]);
  b.add('paint', box(4.2, 3.6, 4.2, 0.12), 0x7d1f3a, [0, 10.9, 0]); b.add('paint', box(4.6, 0.26, 4.6, 0.06), 0xf0dcb4, [0, 12.8, 0]); b.add('paint', new THREE.ConeGeometry(3.3, 3.6, 4), 0x2f6f74, [0, 14.7, 0], [0, Math.PI / 4, 0]); b.add('brass', lathe([[0.001, 1.4], [0.05, 0.6], [0.2, 0.4], [0.05, 0.2], [0.1, 0]], 12), 0xe0a850, [0, 16.4, 0]);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { b.add('bulb', orb(0.08), 0xffc070, [(i - 5.5) * 0.4, 12.62, s * 2.36]); b.add('bulb', orb(0.08), 0xffc070, [s * 2.36, 12.62, (i - 5.5) * 0.4]); }
  b.add('brass', new THREE.TorusGeometry(1.6, 0.1, 10, 48), 0xe0a850, [0, 10.9, 2.13]); out.add(b.mesh(false));
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.56, 48), new THREE.MeshBasicMaterial({ map: face })); dial.material.color.setScalar(1.15); dial.position.set(0, 10.9, 2.13); out.add(dial);
  const hand = (w, l) => { const g = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-w, -0.25], [w, -0.25], [w * 0.7, l * 0.8], [0, l], [-w * 0.7, l * 0.8]].map(([x, y]) => new THREE.Vector2(x, y)))), new THREE.MeshBasicMaterial({ color: 0x2a1424 })); g.position.set(0, 10.9, 2.17); out.add(g); return g; };
  const H = hand(0.07, 0.85), M = hand(0.05, 1.25), S = hand(0.02, 1.4); S.material.color.set(0xb3202a); M.position.z += 0.01; S.position.z += 0.02;
  out.userData.time = (left) => { const s = 60 - left; S.rotation.z = -(s / 60) * 6.2832; M.rotation.z = (1 + (left - 60) / 60) * 0 + (left / 3600) * 6.2832; H.rotation.z = (left / 43200) * 6.2832; };
  return out;
}
