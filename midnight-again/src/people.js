import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { surfaces } from './textures.js';

// Fairgoers: a long coat, boots, mittens and a painted papier-mache animal head. The clothes are shaped
// here, in the rig's T-pose (metres, facing +z), and move with Quaternius' free (CC0) motion clips.
export const MASKS = [
  { id: 'fox', name: 'Fox', coat: 0x1f7a78, trim: 0xf4c25b },
  { id: 'rabbit', name: 'Rabbit', coat: 0x8c3b5e, trim: 0xf2d9c4 },
  { id: 'owl', name: 'Owl', coat: 0xc9822f, trim: 0x3c2a4d },
  { id: 'cat', name: 'Cat', coat: 0xc03a3a, trim: 0xf6e3b4 },
  { id: 'bear', name: 'Bear', coat: 0x4f7a3f, trim: 0xe9b04a },
  { id: 'moth', name: 'Moth', coat: 0x5b63a8, trim: 0xe8dcff },
];
const C = (h) => new THREE.Color(h);
let rig, bones, clips, coatGeo = {}, headGeo = {}, headTex = {};

export async function loadPeople(url) {
  const g = await new GLTFLoader().loadAsync(url);
  rig = g.scene; clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
  let sk; rig.traverse((o) => { if (o.isSkinnedMesh) sk ||= o; });
  bones = Object.fromEntries(sk.skeleton.bones.map((b, i) => [b.name, i]));
  // Only the carrying arm of the lantern clip is used, on top of whatever the legs are doing.
  const arm = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)\w*_r\./;
  const L = clips.Idle_Lantern_Loop.clone(); L.name = 'hold'; L.tracks = L.tracks.filter((t) => arm.test(t.name)); clips.hold = L;
}

// weights: fn(x, y, z) -> [[bone, w], ...] (up to 4)
function skin(geo, color, weights) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, J = new Uint16Array(n * 4), W = new Float32Array(n * 4), K = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = weights(x, y, z), c = typeof color === 'function' ? color(x, y, z) : color;
    const sum = w.reduce((s, q) => s + q[1], 0);
    w.forEach(([b, k], q) => { J[i * 4 + q] = bones[b]; W[i * 4 + q] = k / sum; });
    K.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  return g;
}
const only = (b) => () => [[b, 1]];
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A tube through rings [cx, cy, cz, rx, rz]; `axis` y (torso, legs) or x (sleeves).
function tube(rings, seg, axis = 'y', bump = () => 1) {
  const pos = [], uv = [], idx = [];
  rings.forEach(([cx, cy, cz, a, b], i) => {
    for (let s = 0; s <= seg; s++) {
      const t = (s / seg) * Math.PI * 2, k = bump(i, t), u = Math.cos(t) * a * k, v = Math.sin(t) * b * k;
      axis === 'y' ? pos.push(cx + u, cy, cz + v) : pos.push(cx, cy + u, cz + v);
      uv.push((s / seg) * 2, i / 3);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) { const a = i * (seg + 1) + s, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // Smooth across the seam.
  const n = g.attributes.normal;
  for (let i = 0; i < rings.length; i++) { const a = i * (seg + 1), b = a + seg, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

function outfit(m) {
  if (coatGeo[m.id]) return coatGeo[m.id];
  const coat = C(m.coat), dark = coat.clone().multiplyScalar(0.45), trim = C(m.trim), trousers = C(0x2b2436), boot = C(0x4a2b22), sole = C(0x1a1216), parts = [];
  // Coat body: narrow shoulders, belted waist, a swinging hem with folds.
  const rings = [[0, 1.5, 0, 0.075, 0.07], [0, 1.485, -0.005, 0.12, 0.095], [0, 1.44, -0.02, 0.185, 0.12], [0, 1.37, -0.02, 0.2, 0.135], [0, 1.25, -0.01, 0.19, 0.138], [0, 1.13, -0.005, 0.175, 0.135], [0, 1.06, -0.005, 0.17, 0.135], [0, 1.0, 0, 0.185, 0.15], [0, 0.88, 0, 0.225, 0.185], [0, 0.75, 0, 0.262, 0.222], [0, 0.64, 0, 0.29, 0.25], [0, 0.625, 0, 0.29, 0.25], [0, 0.63, 0, 0.255, 0.215]];
  const body = (x, y) => {
    if (y > 1.38) return [['spine_03', 1]];
    if (y > 1.02) { const a = S(1.02, 1.2, y), b = S(1.2, 1.38, y); return [['spine_01', (1 - a) + 0.001], ['spine_02', a * (1 - b) + 0.001], ['spine_03', b + 0.001]]; }
    const k = 0.72 * S(1.0, 0.66, y), side = S(-0.12, 0.12, x); return [['pelvis', 1 - k], ['thigh_l', k * side], ['thigh_r', k * (1 - side)]];
  };
  const shade = (x, y, z) => {
    if (y < 0.655) return trim;
    if (Math.abs(y - 1.06) < 0.02) return C(0x3a2219);
    if (z > 0.05 && Math.abs(x) < 0.016) return dark;
    return coat;
  };
  parts.push(skin(tube(rings, 40, 'y', (i, t) => 1 + 0.045 * S(6, 10, i) * Math.cos(t * 9)), shade, body));
  for (const y of [1.36, 1.25, 1.15, 0.94, 0.84]) { const g = new THREE.SphereGeometry(0.018, 10, 8); g.scale(1, 1, 0.6); g.translate(0.045, y, y > 1.06 ? 0.128 : y > 0.9 ? 0.168 : 0.203); parts.push(skin(g, C(0xffd27a), body)); }
  const buckle = new THREE.BoxGeometry(0.06, 0.05, 0.02); buckle.translate(0, 1.06, 0.135); parts.push(skin(buckle, C(0xffd27a), body));
  // Collar and scarf.
  const col = new THREE.TorusGeometry(0.105, 0.045, 12, 28); col.rotateX(Math.PI / 2 - 0.12); col.scale(1.08, 0.95, 1); col.translate(0, 1.495, 0.004); parts.push(skin(col, trim, only('spine_03')));
  const tail = tube([[0.09, 1.49, 0.1, 0.03, 0.02], [0.1, 1.42, 0.135, 0.042, 0.016], [0.105, 1.3, 0.15, 0.047, 0.013], [0.11, 1.19, 0.15, 0.052, 0.012], [0.11, 1.185, 0.15, 0.001, 0.001]], 12); parts.push(skin(tail, (x, y) => (y < 1.23 ? coat.clone().multiplyScalar(1.5) : trim), only('spine_03')));
  for (const s of [1, -1]) {
    const q = s > 0 ? 'l' : 'r', flip = (g) => { if (s < 0) { g.scale(-1, 1, 1); const i = g.index; if (i) for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 2)); i.setX(k + 2, a); } g.computeVertexNormals(); } return g; };
    // Sleeve, with a turned-up cuff and a mitten.
    const sl = tube([[0.1, 1.43, -0.05, 0.075, 0.08], [0.17, 1.435, -0.06, 0.088, 0.088], [0.25, 1.44, -0.066, 0.08, 0.08], [0.38, 1.441, -0.07, 0.068, 0.068], [0.46, 1.441, -0.07, 0.066, 0.066], [0.55, 1.441, -0.069, 0.066, 0.066], [0.635, 1.441, -0.067, 0.068, 0.068], [0.64, 1.441, -0.067, 0.084, 0.084], [0.72, 1.441, -0.065, 0.088, 0.088], [0.725, 1.441, -0.065, 0.06, 0.06], [0.7, 1.441, -0.065, 0.04, 0.04]], 20, 'x', () => 1);
    const armW = (x) => { x = Math.abs(x); const a = S(0.11, 0.24, x), b = S(0.4, 0.53, x); return [['spine_03', 0.6 * (1 - a) + 0.0005], ['clavicle_' + q, 0.4 * (1 - a) + 0.0005], ['upperarm_' + q, a * (1 - b) + 0.0005], ['lowerarm_' + q, b + 0.0005]]; };
    parts.push(skin(flip(sl), (x) => (Math.abs(x) > 0.637 ? trim : coat), armW));
    const mit = new THREE.SphereGeometry(0.062, 18, 14); mit.scale(1.32, 0.78, 1); mit.translate(0.805, 1.436, -0.06);
    const th = new THREE.SphereGeometry(0.028, 12, 10); th.scale(1.5, 0.9, 1); th.rotateY(-0.7); th.translate(0.79, 1.42, 0.008);
    for (const g of [mit, th]) parts.push(skin(flip(g), dark, only('hand_' + q)));
    // Trousers tucked into chunky boots.
    const leg = tube([[0.092, 0.92, 0, 0.085, 0.09], [0.09, 0.7, 0, 0.082, 0.085], [0.089, 0.54, 0, 0.07, 0.072], [0.089, 0.4, -0.01, 0.07, 0.074], [0.089, 0.3, -0.016, 0.068, 0.072]], 18);
    parts.push(skin(flip(leg), trousers, (x, y) => { const k = S(0.62, 0.45, y); return [['thigh_' + q, 1 - k + 0.001], ['calf_' + q, k + 0.001]]; }));
    const shaft = tube([[0.089, 0.335, -0.016, 0.06, 0.06], [0.089, 0.345, -0.016, 0.088, 0.092], [0.089, 0.3, -0.018, 0.088, 0.092], [0.089, 0.29, -0.018, 0.078, 0.082], [0.089, 0.2, -0.024, 0.072, 0.078], [0.089, 0.1, -0.02, 0.078, 0.095]], 20);
    parts.push(skin(flip(shaft), (x, y) => (y > 0.292 ? trim : boot), (x, y) => { const k = S(0.2, 0.1, y); return [['calf_' + q, 1 - k + 0.001], ['foot_' + q, k + 0.001]]; }));
    const foot = new THREE.SphereGeometry(1, 24, 16); { const p = foot.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.35) p.setY(i, -0.35 + (y + 0.35) * 0.15); } foot.computeVertexNormals(); } foot.scale(0.084, 0.105, 0.17); foot.translate(0.092, 0.062, 0.055);
    parts.push(skin(flip(foot), (x, y) => (y < 0.032 ? sole : boot), (x, y, z) => { const k = S(0.08, 0.16, z); return [['foot_' + q, 1 - k + 0.001], ['ball_' + q, k + 0.001]]; }));
  }
  const g = mergeGeometries(parts.map((p) => { for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight'].includes(k)) p.deleteAttribute(k); return p; }));
  return (coatGeo[m.id] = g);
}

// ---- Heads ----
const CY = 1.735, RAD = 0.205;
const G = (d, x, y, z, s) => Math.exp(-((d.x - x) ** 2 + (d.y - y) ** 2 + (d.z - z) ** 2) / s);
const SHAPE = {
  fox: (d) => { const n = G(d, 0, -0.28, 1, 0.13); return [1.06 + 0.16 * G(Object.assign(d, {}), 0.85, -0.25, 0.35, 0.2) + 0.16 * G(d, -0.85, -0.25, 0.35, 0.2), 0.92, 0.95 + 0.85 * n, -0.02 * n]; },
  rabbit: (d) => { const n = G(d, 0, -0.3, 1, 0.16); return [0.94, 1.04, 0.96 + 0.26 * n, 0]; },
  owl: (d) => { const n = G(d, 0.36, 0.08, 0.9, 0.12) + G(d, -0.36, 0.08, 0.9, 0.12); return [1.08, 1.0, 0.94 + 0.1 * n, 0]; },
  cat: (d) => { const n = G(d, 0, -0.28, 1, 0.12); return [1.1, 0.92, 0.95 + 0.22 * n, 0]; },
  bear: (d) => { const n = G(d, 0, -0.26, 1, 0.17); return [1.08, 0.98, 0.94 + 0.42 * n, 0]; },
  moth: (d) => { const n = G(d, 0, -0.35, 1, 0.1); return [1.0, 1.0, 0.98 + 0.1 * n, 0]; },
};

function headShape(m) {
  if (headGeo[m.id]) return headGeo[m.id];
  const g = new THREE.IcosahedronGeometry(1, 26), p = g.attributes.position, uv = g.attributes.uv, d = new THREE.Vector3();
  const nz = []; for (let i = 0; i < p.count; i++) nz.push(p.getZ(i));
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i); const [a, b, c, e] = SHAPE[m.id](d);
    const back = nz[i - (i % 3)] + nz[i - (i % 3) + 1] + nz[i - (i % 3) + 2] < 0;
    uv.setXY(i, (back ? 0.75 : 0.25) + d.x * 0.235, 0.5 + d.y * 0.47);
    p.setXYZ(i, d.x * a * RAD, (d.y * b + e) * RAD, d.z * c * RAD);
  }
  // The icosphere has separate corners per triangle; average the normals so it shades as one smooth shell.
  const acc = new Map(), key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join(); g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = acc.get(k) || new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); acc.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = acc.get(key(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  const parts = [g], flat = (geo, u, v) => { geo = geo.index ? geo.toNonIndexed() : geo; const q = geo.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, u, v); return geo; };
  // Swatches along the bottom edge of the paint sheet: 0 fur, 1 light, 2 dark, 3 accent, 4 nose
  const sw = (i) => [0.04 + i * 0.04, 0.012];
  const ear = (x, y, z, rx, h, rz, lean, tw, a, b, tipDark) => {
    for (const s of [1, -1]) for (const inner of [0, 1]) {
      const e = new THREE.ConeGeometry(1, 1, 4 * 6, 10, false); const q = e.attributes.position;
      for (let i = 0; i < q.count; i++) { const t = q.getY(i) + 0.5; const w = Math.sqrt(Math.max(0, 1 - t)) * (tw ? 1.15 + 0.5 * Math.sin(t * 3) : 1) * (tw ? 0.8 : Math.sqrt(Math.max(0, 1 - t))); const r = Math.hypot(q.getX(i), q.getZ(i)) || 1; const full = t > 0.999 ? 0 : w; q.setX(i, (q.getX(i) / r) * full * (r > 0.0001 ? 1 : 0)); q.setZ(i, (q.getZ(i) / r) * full); }
      e.scale(rx * (inner ? 0.68 : 1), h * (inner ? 0.84 : 1), rz); if (inner) e.translate(0, -h * 0.03, rz * 0.42);
      e.computeVertexNormals(); e.translate(0, h * 0.42, 0); e.rotateZ(-lean); e.translate(x, y, z); if (s < 0) { e.scale(-1, 1, 1); const ix = e.index; for (let k = 0; k < ix.count; k += 3) { const o = ix.getX(k); ix.setX(k, ix.getX(k + 2)); ix.setX(k + 2, o); } e.computeVertexNormals(); }
      parts.push(flat(e, ...sw(inner ? b : a)));
    }
  };
  const ball = (x, y, z, r, u, sy = 1, sz = 1) => { const b = new THREE.SphereGeometry(r, 18, 14); b.scale(1, sy, sz); b.translate(x, y, z); parts.push(flat(b, ...sw(u))); };
  if (m.id === 'fox') { ear(0.115, 0.13, -0.01, 0.078, 0.23, 0.045, 0.24, false, 0, 2); ball(0, -0.066, 0.372, 0.024, 4, 0.8); }
  if (m.id === 'rabbit') { ear(0.072, 0.17, -0.02, 0.055, 0.4, 0.035, 0.16, true, 0, 3); ball(0, -0.045, 0.254, 0.017, 4, 0.75); }
  if (m.id === 'cat') { ear(0.12, 0.125, 0, 0.082, 0.17, 0.045, 0.2, false, 0, 3); ball(0, -0.048, 0.243, 0.017, 4, 0.7); }
  if (m.id === 'owl') { ear(0.135, 0.13, 0.02, 0.05, 0.14, 0.035, 0.62, false, 2, 0); const b = new THREE.ConeGeometry(0.03, 0.085, 14); b.scale(1, 1, 0.8); b.rotateX(Math.PI - 0.35); b.translate(0, -0.052, 0.212); parts.push(flat(b, ...sw(3))); }
  if (m.id === 'bear') { for (const s of [1, -1]) { ball(s * 0.15, 0.145, -0.01, 0.072, 0, 1, 0.6); ball(s * 0.148, 0.143, 0.026, 0.045, 3, 1, 0.5); } ball(0, -0.03, 0.29, 0.032, 4, 0.72, 0.7); }
  if (m.id === 'moth') for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([[0.05, 0.17, 0.09], [0.1, 0.3, 0.1], [0.2, 0.36, 0.07], [0.29, 0.33, 0.03]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    parts.push(flat(new THREE.TubeGeometry(c, 20, 0.008, 7), ...sw(2)));
    for (let i = 3; i < 20; i++) { const t = i / 20, q = c.getPoint(t), l = 0.06 * Math.sin(t * 3); for (const k of [1, -1]) { const f = new THREE.CapsuleGeometry(0.0055, l, 3, 6); f.rotateZ(s * (-0.75 - t * 0.9) + (k > 0 ? 0 : Math.PI * 0.62 * s)); f.translate(q.x + k * l * 0.32 * s * Math.cos(t * 1.8), q.y - k * l * 0.4, q.z); parts.push(flat(f, ...sw(3))); } }
  }
  const all = mergeGeometries(parts.map((q) => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv1'); return q; }));
  all.translate(0, CY, 0.015); all.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(all.attributes.position.count * 4).map((_, i) => (i % 4 ? 0 : bones.Head)), 4));
  all.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(all.attributes.position.count * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  return (headGeo[m.id] = all);
}

const PAINT = {
  fox: ['#d9662b', '#fbeed6', '#3a2030', '#f4c25b', '#20141c'], rabbit: ['#f3e7dc', '#ffffff', '#7d3c56', '#e79aa6', '#c2566c'], owl: ['#8a5a3a', '#f6e4c0', '#3b2636', '#f0a63a', '#20141c'],
  cat: ['#2e2a44', '#f3e6d6', '#17142a', '#ef8f8a', '#ef8f8a'], bear: ['#8c5836', '#f0d6ae', '#40241e', '#d99a63', '#20141c'], moth: ['#d8cdee', '#ffffff', '#4a3f76', '#f3c1a0', '#4a3f76'],
};
function paintHead(m) {
  if (headTex[m.id]) return headTex[m.id];
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = 1024; c.height = e.height = 512;
  const x = c.getContext('2d'), y = e.getContext('2d'), [fur, light, dark, acc, nose] = PAINT[m.id];
  x.fillStyle = fur; x.fillRect(0, 0, 1024, 512); y.fillStyle = '#000'; y.fillRect(0, 0, 1024, 512);
  // Face coordinates: -1..1 each way, y up, drawn on both sides.
  const face = (g, back = false) => { g.save(); g.translate(back ? 768 : 256, 256); g.scale(240, -240); };
  const both = (g, fn, back) => { for (const s of [1, -1]) { face(g, back); g.scale(s, 1); g.beginPath(); fn(g); g.restore(); } };
  const P = (g, ...a) => { g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 4) g.quadraticCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3]); };
  const fill = (col, fn, back) => both(x, (g) => { fn(g); g.fillStyle = col; g.fill(); }, back);
  const line = (col, w, fn, back) => both(x, (g) => { fn(g); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }, back);
  if (m.id === 'fox') { fill(light, (g) => P(g, 0, -0.08, 0.2, -0.14, 0.42, 0.02, 0.8, 0.12, 1, -0.05, 1, -0.9, 0, -1)); fill(light, (g) => P(g, 0.12, 0.5, 0.4, 0.62, 0.5, 0.4, 0.35, 0.44, 0.12, 0.5)); line(acc, 0.03, (g) => P(g, 0, 0.35, 0.03, 0.6, 0, 0.85)); fill(acc, (g) => P(g, 0.08, 0.62, 0.2, 0.75, 0.1, 0.92, 0.02, 0.78, 0.08, 0.62)); }
  if (m.id === 'rabbit') { fill('#e9c9c4', (g) => g.ellipse(0.56, -0.24, 0.17, 0.12, 0, 0, 7)); line(dark, 0.022, (g) => P(g, 0, -0.32, 0.06, -0.48, 0.2, -0.42)); line(acc, 0.03, (g) => { P(g, 0.15, 0.55, 0.3, 0.75, 0.12, 0.88); }); for (const [a, b] of [[0.3, 0.62], [0.42, 0.52], [0.2, 0.42]]) fill(acc, (g) => g.arc(a, b, 0.028, 0, 7)); }
  if (m.id === 'owl') { fill(light, (g) => g.ellipse(0.36, 0.06, 0.4, 0.44, 0, 0, 7)); for (let i = 0; i < 26; i++) line(acc, 0.014, (g) => { const a = (i / 26) * 6.283; g.moveTo(0.36 + Math.cos(a) * 0.29, 0.06 + Math.sin(a) * 0.31); g.lineTo(0.36 + Math.cos(a) * 0.38, 0.06 + Math.sin(a) * 0.42); }); fill(dark, (g) => P(g, 0, 0.32, 0.18, 0.6, 0.62, 0.72, 0.2, 0.86, 0, 0.62)); }
  if (m.id === 'owl') for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) for (const b of [false, true]) line(light, 0.02, (g) => { const a = q * 0.2 + (r % 2) * 0.1, t = b ? 0.55 - r * 0.3 : -0.52 - r * 0.13; g.arc(a, t, 0.07, Math.PI, 0); }, b);
  if (m.id === 'cat') { fill(light, (g) => P(g, 0, -0.1, 0.32, -0.12, 0.4, -0.4, 0.2, -0.8, 0, -0.85)); line(light, 0.016, (g) => { g.moveTo(0.4, -0.24); g.lineTo(0.86, -0.14); g.moveTo(0.4, -0.32); g.lineTo(0.86, -0.36); }); line(acc, 0.022, (g) => P(g, 0, -0.3, 0.05, -0.44, 0.17, -0.38)); for (const [a, b, t] of [[0, 0.62, 0.05], [0.13, 0.55, 0.035], [0.24, 0.62, 0.028]]) fill('#f4c25b', (g) => g.arc(a, b, t, 0, 7)); line('#f4c25b', 0.02, (g) => g.arc(0, 0.62, 0.11, 0, 7)); }
  if (m.id === 'bear') { fill(light, (g) => g.ellipse(0, -0.3, 0.38, 0.3, 0, 0, 7)); line(dark, 0.026, (g) => P(g, 0, -0.26, 0.02, -0.46, 0.17, -0.42)); fill(acc, (g) => g.ellipse(0.62, -0.16, 0.14, 0.1, 0, 0, 7)); line(light, 0.035, (g) => P(g, 0.03, 0.4, 0.18, 0.6, 0.06, 0.8)); }
  if (m.id === 'moth') { fill('#b7a6dd', (g) => P(g, 0, -0.2, 0.7, -0.3, 0.95, 0.3, 0.6, 0.98, 0, 0.7)); fill(acc, (g) => g.ellipse(0.5, 0.52, 0.13, 0.13, 0, 0, 7)); fill(dark, (g) => g.arc(0.5, 0.52, 0.06, 0, 7)); line(dark, 0.02, (g) => P(g, 0, -0.42, 0.06, -0.5, 0.13, -0.44)); for (let i = 0; i < 5; i++) for (const b of [false, true]) line(light, 0.022, (g) => g.arc(0, b ? 0.9 : -1.1, 0.5 + i * 0.12, 0, 3.14), b); }
  // Eyes: a dark carved almond with a light burning inside.
  const E = { fox: [0.37, 0.12, 0.19, 0.115, 0.42], rabbit: [0.42, 0.1, 0.15, 0.19, 0.1], owl: [0.36, 0.06, 0.21, 0.21, 0], cat: [0.42, 0.1, 0.21, 0.145, 0.32], bear: [0.36, 0.12, 0.12, 0.13, 0], moth: [0.4, 0.04, 0.22, 0.25, -0.25] }[m.id];
  const eye = (g, k) => g.ellipse(E[0], E[1], E[2] * k, E[3] * k, E[4], 0, 7);
  fill(dark, (g) => eye(g, 1.22)); fill('#120a16', (g) => eye(g, 1));
  for (const [k, col] of [[0.74, '#7a3a10'], [0.6, '#ffb84a'], [0.36, '#fff0c0']]) both(y, (g) => { eye(g, k); g.fillStyle = col; g.fill(); });
  // Hand-painted wear.
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${i % 2 ? '40,20,30' : '255,240,220'},${0.05 + (i % 7) * 0.006})`; const a = (i * 97.3) % 1024, b = (i * 53.7) % 480; x.fillRect(a, b, 2 + (i % 5), 1 + (i % 3)); }
  [fur, light, dark, acc, nose].forEach((k, i) => { x.fillStyle = k; x.fillRect(1024 * (0.022 + i * 0.04), 494, 36, 18); }); y.fillStyle = '#000'; y.fillRect(0, 490, 1024, 22);
  const t = [c, e].map((q) => { const k = new THREE.CanvasTexture(q); k.colorSpace = THREE.SRGBColorSpace; k.anisotropy = 4; return k; });
  return (headTex[m.id] = t);
}

// Echoes are made of light: bright at the edges, see-through in the middle, dissolving at the feet.
export const ghostTime = { value: 0 };
function ghostMat(color, power) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = ghostTime; s.uniforms.uP = power;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGn; varying vec3 vGp; varying float vGy;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_SKINNING\nvec3 gN = normalize((skinMatrix * vec4(normal, 0.)).xyz);\n#else\nvec3 gN = normal;\n#endif\nvGn = normalize(normalMatrix * gN); vGp = -mvPosition.xyz; vGy = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGn; varying vec3 vGp; varying float vGy; uniform float uT; uniform float uP;')
      .replace('#include <opaque_fragment>', `float rim = pow(1. - abs(dot(normalize(vGn), normalize(vGp))), 1.7);
        float band = .5 + .5 * sin(vGy * 46. - uT * 5.);
        float foot = smoothstep(-.05, .55, vGy);
        outgoingLight = diffuse * (.42 + rim * 2.1 + band * .1) * uP; diffuseColor.a = (.3 + rim * .75) * mix(.35, 1., foot) * min(1., uP);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'echo';
  return m;
}
let coatMat, headMats = {};

export class Person {
  constructor(maskIndex, { echo = null } = {}) {
    const m = MASKS[maskIndex] || MASKS[0]; this.mask = maskIndex;
    this.root = cloneRig(rig); let first; const old = [];
    this.root.traverse((o) => { if (o.isSkinnedMesh) { first ||= o; old.push(o); } });
    this.power = { value: 1 };
    const add = (geo, mat) => { const q = new THREE.SkinnedMesh(geo, mat); q.bind(first.skeleton, first.bindMatrix); q.frustumCulled = false; q.castShadow = !echo; q.receiveShadow = !echo; first.parent.add(q); return q; };
    if (echo) { const g = ghostMat(echo, this.power); this.meshes = [add(outfit(m), g), add(headShape(m), g)]; this.meshes[0].material.vertexColors = false; } else {
      const s = surfaces.cloth(); coatMat ||= new THREE.MeshStandardMaterial({ ...s, vertexColors: true, normalScale: new THREE.Vector2(0.7, 0.7), side: THREE.DoubleSide });
      const [t, e] = paintHead(m); headMats[m.id] ||= new THREE.MeshStandardMaterial({ map: t, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 2.4, roughness: 0.38 });
      this.meshes = [add(outfit(m), coatMat), add(headShape(m), headMats[m.id])];
    }
    old.forEach((o) => o.removeFromParent());
    this.b = {}; this.root.traverse((o) => { if (o.isBone) this.b[o.name] = o; });
    this.mixer = new THREE.AnimationMixer(this.root);
    const A = (n) => { const a = this.mixer.clipAction(clips[n]); a.play(); a.setEffectiveWeight(0); return a; };
    this.a = { idle: A('Idle_Loop'), walk: A('Walk_Loop'), jog: A('Jog_Fwd_Loop'), dance: A('Dance_Loop'), fold: A('Idle_FoldArms_Loop'), hold: A('hold') };
    this.a.idle.setEffectiveWeight(1); this.a.idle.time = Math.random() * 2;
    this.w = { idle: 1, walk: 0, jog: 0, dance: 0, fold: 0, hold: 0 }; this.yaw = Math.PI; this.sp = 0; this.wave = 0; this.emote = null; this.x = this.z = null;
    this.holder = new THREE.Vector3();
  }
  play(e) { this.emote = { e, t: 0 }; }
  place(x, z) { this.x = x; this.z = z; this.root.position.set(x, 0, z); this.sp = 0; }
  // Stand at (x, z), working out speed and heading from how far that is.
  update(dt, x, z, { holding = false, face = null } = {}) {
    if (this.x === null) this.place(x, z);
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d > 1.5) { this.place(x, z); }
    const v = d > 1.5 || !dt ? 0 : d / dt; this.sp += (v - this.sp) * Math.min(1, dt * 14); this.x = x; this.z = z; this.root.position.set(x, this.root.position.y, z);
    const want = d > 0.004 && d < 1.5 ? Math.atan2(dx, dz) : face; if (want !== null) { let q = want - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += q * Math.min(1, dt * 13); }
    this.root.rotation.y = this.yaw;
    if (this.emote && (this.emote.t += dt) > (this.emote.e === 'dance' ? 3 : 1.8) || this.sp > 1.2) this.emote = null;
    const jog = Math.min(1, Math.max(0, (this.sp - 1.6) / 1.8)), move = Math.min(1, this.sp / 0.9), dance = this.emote?.e === 'dance' ? 1 : 0;
    const T = { idle: (1 - move) * (1 - dance), walk: move * (1 - jog), jog: move * jog, dance, fold: 0, hold: holding ? 14 : 0 };
    for (const k in T) { this.w[k] += (T[k] - this.w[k]) * Math.min(1, dt * 11); this.a[k].setEffectiveWeight(this.w[k]); }
    this.a.jog.setEffectiveTimeScale(Math.max(0.6, this.sp / 4.1)); this.a.walk.setEffectiveTimeScale(Math.max(0.6, this.sp / 1.5));
    this.mixer.update(dt);
    this.wave += ((this.emote?.e === 'wave' ? 1 : 0) - this.wave) * Math.min(1, dt * 9);
    if (this.wave > 0.02) { this.root.updateMatrixWorld(true); const c = Math.sin(this.emote?.t * 11 || 0) * 0.5, s = Math.sin(this.yaw), k = Math.cos(this.yaw); this.#aim('upperarm_l', [k * 0.75, 0.62, -s * 0.75]); this.#aim('lowerarm_l', [k * (0.1 + c), 1, -s * (0.1 + c)]); }
  }
  #aim(name, dir) {
    const b = this.b[name], q = new THREE.Quaternion(), p = new THREE.Quaternion(), v = new THREE.Vector3(...dir).normalize();
    b.getWorldQuaternion(q); const y = new THREE.Vector3(0, 1, 0).applyQuaternion(q), turn = new THREE.Quaternion().setFromUnitVectors(y, v); b.parent.getWorldQuaternion(p).invert();
    b.quaternion.slerp(p.multiply(turn).multiply(q), this.wave); b.updateMatrixWorld(true);
  }
  hand(out) { return this.b.hand_r.getWorldPosition(out); }
  dispose() { this.root.removeFromParent(); this.mixer.stopAllAction(); if (this.meshes[0].material !== coatMat) this.meshes[0].material.dispose(); }
}
