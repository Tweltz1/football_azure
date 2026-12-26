import * as THREE from 'three';
import { lit } from './light.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { surfaces } from './textures.js';

// Fairgoers: a long coat, boots, mittens and a painted papier-mache animal head. The clothes are shaped
// here, in the rig's T-pose (metres, facing +z), and move with Quaternius' free (CC0) motion clips.
export const MASKS = [
  { id: 'fox', name: 'Fox', coat: 0x1f8f88, trim: 0xf4c25b },
  { id: 'rabbit', name: 'Rabbit', coat: 0xe0708f, trim: 0xfff0dc },
  { id: 'owl', name: 'Owl', coat: 0xe8952f, trim: 0x6a4fa8 },
  { id: 'cat', name: 'Cat', coat: 0xe0483f, trim: 0xf6e3b4 },
  { id: 'bear', name: 'Bear', coat: 0x5fa045, trim: 0xffc85a },
  { id: 'moth', name: 'Moth', coat: 0x7a80dc, trim: 0xfff0b8 },
  // The rest are earned by helping the people who wear them.
  { id: 'mouse', name: 'Mouse', coat: 0xd8404c, trim: 0xffe6b0 },
  { id: 'crow', name: 'Crow', coat: 0x3a86c8, trim: 0xffcf5a },
  { id: 'stag', name: 'Stag', coat: 0x2f9a72, trim: 0xffcf6a },
  { id: 'frog', name: 'Frog', coat: 0xa05cc8, trim: 0xffd05a },
  { id: 'badger', name: 'Badger', coat: 0x3a9ab0, trim: 0xff7a5c },
  { id: 'goose', name: 'Goose', coat: 0x3a78c8, trim: 0xfff2d8 },
  { id: 'hedgehog', name: 'Hedgehog', coat: 0x86b048, trim: 0xffd890 },
  { id: 'lion', name: 'Lion', coat: 0xd0364c, trim: 0xffdc7a },
  { id: 'elephant', name: 'Elephant', coat: 0xf0a040, trim: 0xd0486a },
  { id: 'moon', name: 'Moon', coat: 0x5a5cc8, trim: 0xf4e6ff },
  { id: 'sun', name: 'Sun', coat: 0xf0902e, trim: 0xfff2d2 },
  { id: 'ram', name: 'Ram', coat: 0xa070c8, trim: 0xffe2a8 },
];
export const COATS = [['Your own', null], ['Teal', 0x1f7a78], ['Plum', 0x6d2f5c], ['Marigold', 0xd99a2b], ['Forest', 0x2f6a45], ['Ruby', 0xb3202f], ['Midnight', 0x232a5c], ['Rose', 0xd9778a], ['Cream', 0xe9d8b4], ['Copper', 0xb0603a], ['Seafoam', 0x6fb8a4], ['Ink', 0x25202e]];
export const HATS = [['No hat', null], ['Bowler', 'bowler'], ['Top hat', 'tophat'], ['Conductor\'s cap', 'cap'], ['Sailor\'s hat', 'sailor'], ['Baker\'s hat', 'chef'], ['Flower crown', 'flowers'], ['Party cone', 'cone'], ['Beret', 'beret'], ['Pointed hat', 'pointed'], ['Jester\'s bells', 'jester'], ['Gold crown', 'crown']];
// What a visitor is wearing: a mask, plus the coat and hat they picked.
export const wear = (mask, coat = 0, hat = 0) => { const m = MASKS[mask] || MASKS[0], c = COATS[coat]?.[1]; return { ...m, coat: c ?? m.coat, hat: HATS[hat]?.[1] || null }; };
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
  const key = [m.id, m.coat, m.trim, m.hat, m.style, m.prop, m.apron].join(); if (coatGeo[key]) return coatGeo[key];
  const coat = C(m.coat), dark = coat.clone().multiplyScalar(0.55), trim = C(m.trim), stripe = coat.clone().lerp(C(0xffffff), 0.12), trousers = coat.clone().lerp(C(0x4a4270), 0.6), boot = C(0x8a4e34), sole = C(0x4a2c28), parts = [];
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
    if (m.apron && z > 0.02 && Math.abs(x) < 0.16 + (y < 1.02 ? 0.06 : 0) && y < 1.36) return C(m.apron);
    if (z > 0.05 && Math.abs(x) < 0.016) return dark;
    if (m.style === 'sash') return Math.abs((y - 1.22) - x * 1.5) < 0.05 ? trim : coat;
    if (m.style === 'stripes') return Math.floor((Math.atan2(z, x) / 6.2832 + 1) * 14 + 0.5) % 2 ? coat : trim;
    if (m.style === 'motley') return (x > 0) === (y > 1.06) ? coat : trim;
    return coat;
  };
  parts.push(skin(tube(rings, 40, 'y', (i, t) => 1 + 0.045 * S(6, 10, i) * Math.cos(t * 9)), shade, body));
  for (const y of [1.36, 1.25, 1.15, 0.94, 0.84]) { const g = new THREE.SphereGeometry(0.018, 10, 8); g.scale(1, 1, 0.6); g.translate(0.045, y, y > 1.06 ? 0.128 : y > 0.9 ? 0.168 : 0.203); parts.push(skin(g, C(0xffd27a), body)); }
  const buckle = new THREE.BoxGeometry(0.06, 0.05, 0.02); buckle.translate(0, 1.06, 0.135); parts.push(skin(buckle, C(0xffd27a), body));
  // Collar and scarf.
  const col = new THREE.TorusGeometry(0.105, 0.045, 12, 28); col.rotateX(Math.PI / 2 - 0.12); col.scale(1.08, 0.95, 1); col.translate(0, 1.495, 0.004); parts.push(skin(col, trim, only('spine_03')));
  const tail = tube([[0.09, 1.49, 0.1, 0.03, 0.02], [0.1, 1.42, 0.135, 0.042, 0.016], ...[1.4, 1.399, 1.365, 1.364, 1.33, 1.329, 1.295, 1.294, 1.26, 1.259, 1.225, 1.224].map((y) => [0.1 + (1.42 - y) * 0.045, y, 0.15 - (y - 1.3) * 0.1 * (y > 1.3), 0.043 + (1.42 - y) * 0.04, 0.014]), [0.11, 1.19, 0.15, 0.052, 0.012], [0.11, 1.185, 0.15, 0.001, 0.001]], 12); parts.push(skin(tail, (x, y) => (y < 1.4 && Math.floor((1.3995 - y) / 0.035) % 2 === 0 ? stripe : trim), only('spine_03')));
  for (const s of [1, -1]) {
    const q = s > 0 ? 'l' : 'r', flip = (g) => { if (s < 0) { g.scale(-1, 1, 1); const i = g.index; if (i) for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 2)); i.setX(k + 2, a); } g.computeVertexNormals(); } return g; };
    // Sleeve, with a turned-up cuff and a mitten.
    const sl = tube([[0.1, 1.43, -0.05, 0.075, 0.08], [0.17, 1.435, -0.06, 0.088, 0.088], [0.25, 1.44, -0.066, 0.08, 0.08], [0.38, 1.441, -0.07, 0.068, 0.068], [0.46, 1.441, -0.07, 0.066, 0.066], [0.55, 1.441, -0.069, 0.066, 0.066], [0.635, 1.441, -0.067, 0.068, 0.068], [0.64, 1.441, -0.067, 0.084, 0.084], [0.72, 1.441, -0.065, 0.088, 0.088], [0.725, 1.441, -0.065, 0.06, 0.06], [0.7, 1.441, -0.065, 0.04, 0.04]], 20, 'x', () => 1);
    const armW = (x) => { x = Math.abs(x); const a = S(0.11, 0.24, x), b = S(0.4, 0.53, x); return [['spine_03', 0.6 * (1 - a) + 0.0005], ['clavicle_' + q, 0.4 * (1 - a) + 0.0005], ['upperarm_' + q, a * (1 - b) + 0.0005], ['lowerarm_' + q, b + 0.0005]]; };
    parts.push(skin(flip(sl), (x) => (Math.abs(x) > 0.637 ? trim : coat), armW));
    const mit = new THREE.SphereGeometry(0.062, 18, 14); mit.scale(1.32, 0.78, 1); mit.translate(0.805, 1.436, -0.06);
    const th = new THREE.SphereGeometry(0.028, 12, 10); th.scale(1.5, 0.9, 1); th.rotateY(-0.7); th.translate(0.79, 1.42, 0.008);
    for (const g of [mit, th]) parts.push(skin(flip(g), trim, only('hand_' + q)));
    // Trousers tucked into chunky boots.
    const leg = tube([[0.092, 0.92, 0, 0.085, 0.09], [0.09, 0.7, 0, 0.082, 0.085], [0.089, 0.54, 0, 0.07, 0.072], [0.089, 0.4, -0.01, 0.07, 0.074], [0.089, 0.3, -0.016, 0.068, 0.072]], 18);
    parts.push(skin(flip(leg), trousers, (x, y) => { const k = S(0.62, 0.45, y); return [['thigh_' + q, 1 - k + 0.001], ['calf_' + q, k + 0.001]]; }));
    const shaft = tube([[0.089, 0.335, -0.016, 0.06, 0.06], [0.089, 0.345, -0.016, 0.088, 0.092], [0.089, 0.3, -0.018, 0.088, 0.092], [0.089, 0.29, -0.018, 0.078, 0.082], [0.089, 0.2, -0.024, 0.072, 0.078], [0.089, 0.1, -0.02, 0.078, 0.095]], 20);
    parts.push(skin(flip(shaft), (x, y) => (y > 0.292 ? trim : boot), (x, y) => { const k = S(0.2, 0.1, y); return [['calf_' + q, 1 - k + 0.001], ['foot_' + q, k + 0.001]]; }));
    const foot = new THREE.SphereGeometry(1, 24, 16); { const p = foot.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.35) p.setY(i, -0.35 + (y + 0.35) * 0.15); } foot.computeVertexNormals(); } foot.scale(0.084, 0.105, 0.17); foot.translate(0.092, 0.062, 0.055);
    parts.push(skin(flip(foot), (x, y) => (y < 0.032 ? sole : boot), (x, y, z) => { const k = S(0.08, 0.16, z); return [['foot_' + q, 1 - k + 0.001], ['ball_' + q, k + 0.001]]; }));
  }
  if (m.hat) for (const [q, c] of hat(m)) parts.push(skin(BIG(q), C(c), only('Head')));
  if (m.prop) for (const [q, c, b] of prop(m)) parts.push(skin(q, C(c), only(b)));
  const g = mergeGeometries(parts.map((p) => { p = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight'].includes(k)) p.deleteAttribute(k); return p; }));
  return (coatGeo[key] = g);
}

// ---- Hats and things to carry, shaped in the same pose as the coat ----
const spin = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const SIT = { frog: 0.04, elephant: 0.01, moon: 0.0, crow: -0.01, goose: -0.012, lion: 0.03 };
function hat(m) {
  const c = m.hatCol ?? m.coat, t = m.trim, out = [], put = (g, col, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); out.push([g, col]); };
  if (m.hat === 'tophat') { put(spin([[0.001, 0.25], [0.125, 0.25], [0.13, 0.24], [0.115, 0.03], [0.2, 0.02], [0.21, 0.035], [0.2, 0], [0.001, 0]]), c); put(spin([[0.121, 0.04], [0.124, 0.085]]), t); }
  if (m.hat === 'bowler') { put(spin([[0.001, 0.14], [0.07, 0.13], [0.12, 0.08], [0.13, 0.02], [0.19, 0.015], [0.2, 0.035], [0.19, 0], [0.001, 0]]), c); put(spin([[0.134, 0.02], [0.131, 0.05]]), t); }
  if (m.hat === 'cap') { put(spin([[0.001, 0.11], [0.15, 0.105], [0.165, 0.09], [0.14, 0.05], [0.14, 0], [0.001, 0]]), c); put(spin([[0.144, 0.004], [0.144, 0.04]]), t); const v = new THREE.CylinderGeometry(0.12, 0.13, 0.014, 24, 1, false, -1.2, 2.4); put(v, 0x1a1420, 0, 0.005, 0.07, 0.25); }
  if (m.hat === 'sailor') { put(spin([[0.001, 0.08], [0.1, 0.075], [0.12, 0.05], [0.12, 0.02]]), 0xf6ead2); put(spin([[0.13, 0], [0.165, 0.02], [0.17, 0.075], [0.155, 0.08], [0.125, 0.02]]), 0xf6ead2); put(spin([[0.171, 0.04], [0.172, 0.06]]), 0x27507c); }
  if (m.hat === 'chef') { put(spin([[0.115, 0], [0.12, 0.1]]), 0xf6ead2); for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(0.075, 14, 10); put(g, 0xfff6e2, i < 6 ? Math.cos(i * 1.047) * 0.09 : 0, i < 6 ? 0.14 : 0.18, i < 6 ? Math.sin(i * 1.047) * 0.09 : 0); } }
  if (m.hat === 'flowers') for (let i = 0; i < 12; i++) { const a = i * 0.5236, g = new THREE.IcosahedronGeometry(i % 2 ? 0.045 : 0.034, 1); put(g, [0xf08fa0, 0xf4c25b, 0xf6ead2, 0xb78be0][i % 4], Math.cos(a) * 0.155, -0.005 + (i % 3) * 0.012, Math.sin(a) * 0.155); if (i % 2) put(new THREE.IcosahedronGeometry(0.018, 1), 0xffd27a, Math.cos(a) * 0.19, 0.01, Math.sin(a) * 0.19); else put(new THREE.IcosahedronGeometry(0.03, 0), 0x4f7a3f, Math.cos(a + 0.2) * 0.17, -0.02, Math.sin(a + 0.2) * 0.17); }
  if (m.hat === 'cone') { put(spin([[0.001, 0.27], [0.105, 0]]), t); for (let i = 0; i < 9; i++) put(new THREE.IcosahedronGeometry(0.014, 1), c, Math.cos(i * 2.4) * 0.1 * (1 - i / 11), 0.02 + i * 0.026, Math.sin(i * 2.4) * 0.1 * (1 - i / 11)); put(new THREE.IcosahedronGeometry(0.035, 1), c, 0, 0.28, 0); }
  if (m.hat === 'beret') { const g = spin([[0.001, 0.085], [0.1, 0.08], [0.18, 0.045], [0.17, 0.015], [0.11, 0], [0.001, 0]]); g.translate(0.03, 0, 0); put(g, c, 0, 0, 0, 0, -0.18); put(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), c, 0.035, 0.1, 0); }
  if (m.hat === 'pointed') { put(spin([[0.001, 0.4], [0.03, 0.31], [0.07, 0.18], [0.125, 0.03], [0.25, 0.01], [0.26, 0.02], [0.25, -0.005], [0.001, 0]]), c, 0, 0, 0, -0.1); put(spin([[0.126, 0.032], [0.108, 0.08]]), t, 0, 0, 0, -0.1); }
  if (m.hat === 'jester') for (const s of [-1, 0, 1]) { const k = new THREE.CatmullRomCurve3([[0, 0, 0], [s * 0.1, 0.13, s ? 0 : -0.06], [s * 0.21, 0.13, s ? 0 : -0.17], [s * 0.26, 0.03, s ? 0 : -0.24]].map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(k, 16, 0.075, 12), p = g.attributes.position; for (let i = 0; i <= 16; i++) { const o = k.getPointAt(i / 16), w = 1.15 - i / 16; for (let j = 0; j <= 12; j++) { const q = i * 13 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * w, o.y + (p.getY(q) - o.y) * w, o.z + (p.getZ(q) - o.z) * w); } } g.computeVertexNormals(); put(g, s ? c : t); const e = k.getPointAt(1); put(new THREE.IcosahedronGeometry(0.032, 1), 0xffd27a, e.x, e.y - 0.02, e.z); }
  if (m.hat === 'crown') { put(spin([[0.13, 0], [0.142, 0.07], [0.135, 0.07], [0.123, 0]]), 0xffd27a); for (let i = 0; i < 8; i++) { const a = i * 0.785; put(new THREE.ConeGeometry(0.03, 0.08, 8), 0xffd27a, Math.cos(a) * 0.138, 0.105, Math.sin(a) * 0.138); put(new THREE.IcosahedronGeometry(0.014, 1), i % 2 ? 0xe35d4f : 0x5ab3a4, Math.cos(a) * 0.14, 0.15, Math.sin(a) * 0.14); } }
  for (const [g] of out) { g.rotateX(-0.06); g.translate(0, 1.905 + (SIT[m.id] || 0), 0); } return out;
}
// In this pose the arms are straight out, so a cane that hangs down is a cane that points sideways here.
function prop(m) {
  const out = [], X = (r0, r1, l, x, y, z, c, b = 'hand_r', n = 10) => { const g = new THREE.CylinderGeometry(r0, r1, l, n); g.rotateZ(Math.PI / 2); g.translate(x, y, z); out.push([g, c, b]); };
  if (m.prop === 'cane') { X(0.014, 0.014, 0.8, -1.2, 1.42, 0.0, 0x4a2b22); const g = new THREE.SphereGeometry(0.035, 12, 10); g.translate(-0.8, 1.42, 0); out.push([g, 0xffd27a, 'hand_r']); }
  if (m.prop === 'broom') { X(0.016, 0.016, 1.3, -0.95, 1.42, 0.0, 0xb9733c); X(0.03, 0.12, 0.3, -1.62, 1.42, 0, 0xe0b45e, 'hand_r', 9); }
  if (m.prop === 'spanner') { X(0.02, 0.02, 0.3, -0.98, 1.42, 0, 0xb8b0c4); const g = new THREE.TorusGeometry(0.045, 0.018, 8, 14, 4.6); g.translate(-1.16, 1.42, 0); out.push([g, 0xb8b0c4, 'hand_r']); }
  if (m.prop === 'bag') { const g = new THREE.BoxGeometry(0.3, 0.22, 0.09, 2, 2, 1); g.translate(0.22, 0.9, 0.02); out.push([g, 0x8a5a3a, 'pelvis']); const s = new THREE.TorusGeometry(0.26, 0.014, 6, 26); s.scale(0.86, 1.25, 1); s.rotateY(0.1); s.rotateZ(0.5); s.translate(0.02, 1.2, 0.02); out.push([s, 0x5a3626, 'spine_02']); }
  if (m.prop === 'accordion') { for (let i = 0; i < 9; i++) { const g = new THREE.BoxGeometry(i % 8 ? 0.03 : 0.06, i % 2 ? 0.25 : 0.29, 0.15); g.translate((i - 4) * 0.042, 1.17, 0.21); out.push([g, i % 8 ? (i % 2 ? 0x7d1f3a : 0xf6ead2) : 0x3f2a5c, 'spine_02']); } }
  if (m.prop === 'cape') { const g = tube([[0, 1.47, -0.08, 0.17, 0.09], [0, 1.3, -0.12, 0.26, 0.13], [0, 1.0, -0.14, 0.3, 0.17], [0, 0.7, -0.17, 0.35, 0.2], [0, 0.42, -0.2, 0.39, 0.22]], 30, 'y', (i, t) => (Math.sin(t) > 0.15 ? 0.55 : 1 + 0.05 * Math.cos(t * 11))); out.push([g, m.capeCol ?? 0x3b1f4a, 'spine_02']); }
  return out;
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
  mouse: (d) => { const n = G(d, 0, -0.3, 1, 0.1); return [1.0, 0.92, 0.94 + 0.5 * n, -0.03 * n]; },
  crow: (d) => { const n = G(d, 0, -0.1, 1, 0.12); return [0.92, 0.96, 0.96 + 0.12 * n, 0]; },
  stag: (d) => { const n = G(d, 0, -0.34, 1, 0.15); return [0.88 - 0.1 * n, 1.02, 0.95 + 0.62 * n, -0.05 * n]; },
  frog: (d) => { const n = G(d, 0, -0.3, 1, 0.5); return [1.2, 0.82, 0.98 + 0.12 * n, -0.05]; },
  badger: (d) => { const n = G(d, 0, -0.26, 1, 0.12); return [1.04, 0.94, 0.95 + 0.62 * n, -0.03 * n]; },
  goose: (d) => { const n = G(d, 0, -0.1, 1, 0.1); return [0.9, 1.04, 0.96 + 0.1 * n, 0]; },
  hedgehog: (d) => { const n = G(d, 0, -0.26, 1, 0.09); return [1.0, 0.92, 0.94 + 0.66 * n, 0]; },
  lion: (d) => { const n = G(d, 0, -0.28, 1, 0.16); return [1.02, 0.98, 0.94 + 0.34 * n, 0]; },
  elephant: (d) => { const n = G(d, 0, 0.55, 0.8, 0.2); return [1.06, 1.05, 0.98 + 0.08 * n, 0]; },
  moon: (d) => { const n = G(d, 0, -0.12, 1, 0.02); return [1.1, 1.1, 0.8 + 0.2 * n, 0]; },
  sun: (d) => { const n = G(d, 0, -0.12, 1, 0.02); return [1.02, 1.02, 0.8 + 0.2 * n, 0]; },
  ram: (d) => { const n = G(d, 0, -0.32, 1, 0.17); return [0.9 - 0.06 * n, 1.0, 0.95 + 0.5 * n, -0.03 * n]; },
};

// Where the eyes sit on each face (across, up) and how big they are.
const EYES = { fox: [0.42, 0.17, 0.052], rabbit: [0.36, 0.1, 0.054], owl: [0.36, 0.06, 0.07], cat: [0.38, 0.08, 0.055], bear: [0.36, 0.12, 0.046], moth: [0.38, 0.04, 0.062], mouse: [0.37, 0.12, 0.05], crow: [0.38, 0.14, 0.054], stag: [0.42, 0.16, 0.05], frog: [0, 0, 0.055], badger: [0.36, 0.14, 0.047], goose: [0.38, 0.2, 0.05], hedgehog: [0.36, 0.14, 0.05], lion: [0.36, 0.12, 0.05], elephant: [0.4, 0.14, 0.048], moon: [0.34, 0.12, 0.05], sun: [0.34, 0.12, 0.052], ram: [0.4, 0.14, 0.05] };
// Heads are a size up on the bodies, like a cartoon's. Hats grow with them.
const BIG = (g) => { g.translate(0, -1.55, 0); g.scale(1.24, 1.24, 1.24); g.translate(0, 1.55, 0); return g; };

function headShape(m) {
  const hk = m.id + (m.lo ? '-lo' : ''); if (headGeo[hk]) return headGeo[hk];
  const g = new THREE.IcosahedronGeometry(1, m.lo ? 15 : 26), p = g.attributes.position, uv = g.attributes.uv, d = new THREE.Vector3();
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
  const pipe = (pts, r0, r1, u, n = 14) => { for (const s of [1, -1]) { const k = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), t = new THREE.TubeGeometry(k, n, 1, 8), q = t.attributes.position; for (let i = 0; i <= n; i++) { const o = k.getPointAt(i / n), w = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= 8; j++) { const e = i * 9 + j; q.setXYZ(e, o.x + (q.getX(e) - o.x) * w, o.y + (q.getY(e) - o.y) * w, o.z + (q.getZ(e) - o.z) * w); } } t.computeVertexNormals(); parts.push(flat(t, ...sw(u))); if (pts.every((p) => !p[0])) return; } };
  const cone = (x, y, z, r, l, u, dir, flatten = 1, n = 12) => { const b = new THREE.ConeGeometry(r, l, n); b.scale(1, 1, flatten); b.translate(0, l / 2, 0); b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize())); b.translate(x, y, z); parts.push(flat(b, ...sw(u))); };
  if (m.id === 'mouse') { for (const s of [1, -1]) { ball(s * 0.17, 0.15, -0.02, 0.105, 0, 1, 0.35); ball(s * 0.168, 0.148, 0.012, 0.075, 3, 1, 0.35); } ball(0, -0.066, 0.302, 0.02, 4, 0.85); }
  if (m.id === 'crow') { pipe([[0, -0.03, 0.17], [0, -0.03, 0.23], [0, -0.04, 0.29], [0, -0.06, 0.33]], 0.06, 0.012, 3); for (let i = 0; i < 7; i++) cone((i - 3) * 0.03, 0.17, -0.02 - Math.abs(i - 3) * 0.01, 0.022, 0.12, i % 2 ? 0 : 2, [(i - 3) * 0.16, 1, -0.7], 0.5); }
  if (m.id === 'stag') { ear(0.15, 0.06, -0.02, 0.045, 0.17, 0.03, 1.15, false, 0, 1); pipe([[0.06, 0.18, 0], [0.12, 0.3, -0.03], [0.22, 0.4, -0.03], [0.21, 0.56, 0.02]], 0.022, 0.007, 3); pipe([[0.14, 0.33, -0.03], [0.12, 0.42, 0.05], [0.13, 0.48, 0.09]], 0.015, 0.005, 3, 8); pipe([[0.21, 0.42, -0.03], [0.3, 0.47, 0], [0.33, 0.55, 0.03]], 0.014, 0.005, 3, 8); ball(0, -0.07, 0.31, 0.034, 4, 0.75, 0.6); }
  if (m.id === 'frog') for (const s of [1, -1]) { ball(s * 0.125, 0.14, 0.05, 0.075, 0); }
  if (m.id === 'badger') { for (const s of [1, -1]) { ball(s * 0.15, 0.125, -0.02, 0.05, 2, 1, 0.6); ball(s * 0.15, 0.125, 0.006, 0.03, 1, 1, 0.5); } ball(0, -0.055, 0.335, 0.03, 4, 0.75, 0.8); }
  if (m.id === 'goose') { const b = new THREE.SphereGeometry(1, 20, 14); b.scale(0.062, 0.034, 0.17); b.rotateX(0.16); b.translate(0, -0.05, 0.27); parts.push(flat(b, ...sw(3))); const c = new THREE.SphereGeometry(1, 20, 14); c.scale(0.05, 0.02, 0.12); c.rotateX(0.3); c.translate(0, -0.087, 0.24); parts.push(flat(c, ...sw(4))); ball(0, -0.005, 0.2, 0.04, 3, 0.8, 0.8); }
  if (m.id === 'hedgehog') { for (let i = 0; i < 130; i++) { const y = 1 - (i / 130) * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.3 - y * 0.25) continue; cone(x * 0.19, y * 0.18, z * 0.185, 0.026, 0.085, i % 3 ? 0 : 3, [x, y + 0.25, z - 0.4], 1, 6); } for (const s of [1, -1]) ball(s * 0.155, 0.09, 0.07, 0.045, 1, 1, 0.5); ball(0, -0.05, 0.335, 0.03, 4, 0.9); }
  if (m.id === 'lion') { for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) { const a = (i + r * 0.5) * 0.349; ball(Math.cos(a) * (0.2 + r * 0.03), Math.sin(a) * (0.195 + r * 0.03), -0.02 - r * 0.07, 0.062, r ? 2 : 3, 1, 0.8); } for (const s of [1, -1]) ball(s * 0.12, 0.165, 0.05, 0.045, 0, 1, 0.5); ball(0, -0.04, 0.268, 0.028, 4, 0.7); }
  if (m.id === 'elephant') { for (const s of [1, -1]) { ball(s * 0.27, 0.0, -0.04, 0.17, 0, 1.15, 0.16); ball(s * 0.27, -0.01, -0.012, 0.13, 3, 1.15, 0.08); cone(s * 0.085, -0.12, 0.16, 0.02, 0.07, 1, [s * 0.25, -0.3, 1]); } pipe([[0, -0.03, 0.17], [0, -0.08, 0.26], [0, -0.17, 0.3], [0, -0.21, 0.37], [0, -0.16, 0.43]], 0.064, 0.034, 0, 18); }
  if (m.id === 'sun') for (let i = 0; i < 16; i++) { const a = i * 0.3927; cone(Math.cos(a) * 0.195, Math.sin(a) * 0.195, -0.01, 0.042, i % 2 ? 0.1 : 0.16, i % 2 ? 3 : 0, [Math.cos(a), Math.sin(a), 0], 0.4, 10); }
  if (m.id === 'moon') { pipe([[0, 0.21, 0], [0, 0.3, 0.02], [0, 0.34, 0.08]], 0.006, 0.004, 2, 8); cone(0, 0.34, 0.09, 0.035, 0.05, 3, [0, 1, 0], 0.4, 4); cone(0, 0.34, 0.09, 0.035, 0.05, 3, [0, -1, 0], 0.4, 4); }
  if (m.id === 'ram') { const P = []; for (let i = 0; i <= 16; i++) { const a = -0.6 + i * 0.36, r = 0.13 - i * 0.0055; P.push([0.13 + i * 0.0085, 0.05 + Math.cos(a) * r, -0.05 - Math.sin(a) * r]); } pipe(P, 0.05, 0.012, 3, 34); ball(0, -0.065, 0.29, 0.024, 4, 0.7); for (let i = 0; i < 16; i++) ball(Math.cos(i * 2.4) * 0.09 * Math.sqrt(i / 16), 0.17 - (i % 3) * 0.012, 0.03 + Math.sin(i * 2.4) * 0.09 * Math.sqrt(i / 16), 0.042, 1); }
  // Big round eyes that stand out from the face, looking a little inward, each with a spark of light.
  const E = EYES[m.id], ey = new THREE.Vector3(E[0], E[1], 0); if (m.id !== 'frog') { ey.z = Math.sqrt(Math.max(0.05, 1 - E[0] ** 2 - E[1] ** 2)); const [a, b, c, e] = SHAPE[m.id](ey); ey.set(ey.x * a * RAD, (ey.y * b + e) * RAD, ey.z * c * RAD); } else ey.set(0.13, 0.152, 0.112);
  const R = E[2]; for (const s of [1, -1]) { const X = s * ey.x, z = ey.z - R * 0.05; ball(X, ey.y, z, R, 5, 1.12, 0.8); ball(X, ey.y - R * 0.03, z + R * 0.36, R * 0.68, 6, 1.14, 0.72); ball(X + R * 0.24, ey.y + R * 0.34, z + R * 0.74, R * 0.2, 8, 1, 0.6); ball(X - R * 0.2, ey.y - R * 0.32, z + R * 0.74, R * 0.1, 8, 1, 0.6); }
  const all = mergeGeometries(parts.map((q) => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv1'); return q; }));
  all.translate(0, CY, 0.015); BIG(all); all.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(all.attributes.position.count * 4).map((_, i) => (i % 4 ? 0 : bones.Head)), 4));
  all.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(all.attributes.position.count * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  return (headGeo[hk] = all);
}

const PAINT = {
  fox: ['#f07a2e', '#fff3dc', '#5a2c30', '#ffce62', '#3a2028'], rabbit: ['#e2cbbf', '#f0e2d8', '#a8506e', '#f6a6b6', '#e0708a'], owl: ['#a8683c', '#ffeccb', '#5a3450', '#ffb03e', '#3a2028'],
  cat: ['#6a62b0', '#fbeee0', '#3a3270', '#ff9d98', '#ff8f96'], bear: ['#b0703f', '#fbe2ba', '#5a3228', '#eda86a', '#3a2028'], moth: ['#e2d6fa', '#ffffff', '#6a5cae', '#ffc9a4', '#6a5cae'],
  mouse: ['#c2b2b4', '#fbefe4', '#6a5262', '#ffb4b8', '#ef7f92'], crow: ['#4a62ac', '#8fa6e6', '#2a386e', '#ffbe48', '#2a386e'], stag: ['#c07a46', '#fff0d2', '#6a3a2a', '#f0d6aa', '#4a2a2a'], frog: ['#7fc04e', '#fbf8cc', '#3a5a28', '#ffce62', '#3a5a28'],
  badger: ['#8a8698', '#fffaf0', '#3c364e', '#d8ccdc', '#3a2a34'], goose: ['#ddd4c4', '#efe8dc', '#5a5468', '#ee9a3a', '#c9742a'], hedgehog: ['#a06c42', '#ffe8c6', '#5a382c', '#d8a468', '#3a2028'], lion: ['#f2b450', '#fff3d8', '#a85424', '#dd7a30', '#5a2c22'],
  elephant: ['#9fb0d4', '#fffaec', '#4c5684', '#f2b0b8', '#4c5684'], moon: ['#f6eeff', '#ffffff', '#5a52a8', '#ffce62', '#5a52a8'], sun: ['#ffbe42', '#fff0b0', '#a84c1c', '#f28038', '#a84c1c'], ram: ['#dcc8a8', '#efe4d2', '#6a4e62', '#d0a468', '#d0788a'],
};
// Smiles: how wide, how high up the face, how far the corners lift. Beaks and trunks do their own smiling.
const SMILE = { fox: [0.36, -0.52, 0.16], rabbit: [0.3, -0.46, 0.13], cat: [0.3, -0.46, 0.13], bear: [0.3, -0.5, 0.13], moth: [0.26, -0.42, 0.12], mouse: [0.28, -0.52, 0.13], stag: [0.26, -0.6, 0.12], badger: [0.28, -0.52, 0.13], hedgehog: [0.28, -0.5, 0.13], lion: [0.32, -0.5, 0.14], moon: [0.3, -0.44, 0.14], ram: [0.24, -0.56, 0.12] };
const CHEEK = { fox: [0.62, -0.16], owl: [0.66, -0.32], moth: [0.62, -0.3], crow: [0.62, -0.2], badger: [0.66, -0.24] };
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
  if (m.id === 'cat') { fill(light, (g) => P(g, 0, -0.1, 0.32, -0.12, 0.4, -0.4, 0.2, -0.8, 0, -0.85)); line(light, 0.016, (g) => { g.moveTo(0.4, -0.24); g.lineTo(0.86, -0.14); g.moveTo(0.4, -0.32); g.lineTo(0.86, -0.36); }); line(acc, 0.022, (g) => P(g, 0, -0.3, 0.05, -0.44, 0.17, -0.38)); for (const a of [0, 0.14]) line(dark, 0.035, (g) => P(g, a, 0.5, a, 0.62, a * 1.2, 0.78)); }
  if (m.id === 'bear') { fill(light, (g) => g.ellipse(0, -0.3, 0.38, 0.3, 0, 0, 7)); line(dark, 0.026, (g) => P(g, 0, -0.26, 0.02, -0.46, 0.17, -0.42)); fill(acc, (g) => g.ellipse(0.62, -0.16, 0.14, 0.1, 0, 0, 7)); line(light, 0.035, (g) => P(g, 0.03, 0.4, 0.18, 0.6, 0.06, 0.8)); }
  if (m.id === 'moth') { fill('#b7a6dd', (g) => P(g, 0, -0.2, 0.7, -0.3, 0.95, 0.3, 0.6, 0.98, 0, 0.7)); fill(acc, (g) => g.ellipse(0.5, 0.52, 0.13, 0.13, 0, 0, 7)); fill(dark, (g) => g.arc(0.5, 0.52, 0.06, 0, 7)); line(dark, 0.02, (g) => P(g, 0, -0.42, 0.06, -0.5, 0.13, -0.44)); for (let i = 0; i < 5; i++) for (const b of [false, true]) line(light, 0.022, (g) => g.arc(0, b ? 0.9 : -1.1, 0.5 + i * 0.12, 0, 3.14), b); }
  if (m.id === 'mouse') { fill(light, (g) => P(g, 0, -0.05, 0.3, -0.1, 0.42, -0.4, 0.2, -0.85, 0, -0.9)); line(dark, 0.013, (g) => { for (const k of [-0.2, -0.3, -0.4]) { g.moveTo(0.34, -0.3); g.lineTo(0.86, k); } }); line(acc, 0.03, (g) => P(g, 0.05, 0.5, 0.2, 0.7, 0.05, 0.85)); fill(acc, (g) => g.ellipse(0.55, -0.2, 0.13, 0.09, 0, 0, 7)); }
  if (m.id === 'crow') { for (let r = 0; r < 6; r++) for (let q = 0; q < 7; q++) for (const b of [false, true]) line(light, 0.016, (g) => { const a = q * 0.17 + (r % 2) * 0.08, t = b ? 0.7 - r * 0.24 : -0.35 - r * 0.12; g.arc(a, t, 0.075, Math.PI, 0); }, b); line(acc, 0.022, (g) => P(g, 0.1, 0.42, 0.4, 0.62, 0.72, 0.34)); }
  if (m.id === 'stag') { fill(light, (g) => P(g, 0, 0.72, 0.12, 0.4, 0.1, 0, 0.18, -0.4, 0, -0.5)); for (const [a, b, r] of [[0.5, 0.5, 0.045], [0.36, 0.66, 0.035], [0.66, 0.36, 0.035], [0.62, 0.6, 0.028], [0.7, -0.05, 0.035]]) fill(light, (g) => g.arc(a, b, r, 0, 7)); line(dark, 0.02, (g) => P(g, 0, -0.44, 0.06, -0.56, 0.16, -0.5)); }
  if (m.id === 'frog') { fill(light, (g) => P(g, 0, -0.3, 0.6, -0.26, 0.86, -0.12, 0.7, -0.85, 0, -0.95)); line(dark, 0.03, (g) => P(g, 0, -0.32, 0.5, -0.34, 0.86, -0.08)); for (const [a, b, r] of [[0.7, 0.35, 0.07], [0.5, 0.6, 0.05], [0.2, 0.75, 0.06]]) fill('#557e38', (g) => g.arc(a, b, r, 0, 7)); for (const a of [0.06]) fill(dark, (g) => g.ellipse(a, -0.08, 0.018, 0.03, 0.3, 0, 7)); fill('#e6a27a', (g) => g.ellipse(0.66, -0.2, 0.12, 0.07, 0, 0, 7)); }
  if (m.id === 'badger') { fill(light, (g) => P(g, 0, 1, 0.16, 0.5, 0.14, 0, 0.2, -0.4, 0, -0.5)); fill(dark, (g) => P(g, 0.17, 0.95, 0.5, 0.7, 0.56, 0.1, 0.4, -0.3, 0.2, -0.4, 0.16, 0.1, 0.17, 0.95)); fill(light, (g) => P(g, 0.6, 0.7, 0.75, 0.2, 0.55, -0.45, 0.9, -0.5, 0.98, 0.1, 0.8, 0.5, 0.6, 0.7)); }
  if (m.id === 'goose') { fill('#f0c9a8', (g) => g.ellipse(0.58, -0.2, 0.13, 0.09, 0, 0, 7)); line('#d9cdbb', 0.02, (g) => { P(g, 0.1, 0.6, 0.3, 0.75, 0.5, 0.6); P(g, 0.1, 0.75, 0.25, 0.86, 0.4, 0.75); }); }
  if (m.id === 'hedgehog') { fill(light, (g) => P(g, 0, 0.42, 0.35, 0.5, 0.62, 0.3, 0.8, 0, 0.6, -0.6, 0.3, -0.95, 0, -0.95)); line(dark, 0.022, (g) => P(g, 0, -0.42, 0.06, -0.54, 0.18, -0.48)); fill('#e6a98a', (g) => g.ellipse(0.56, -0.22, 0.12, 0.09, 0, 0, 7)); }
  if (m.id === 'lion') { fill(light, (g) => P(g, 0, -0.08, 0.34, -0.1, 0.42, -0.4, 0.2, -0.8, 0, -0.85)); line(dark, 0.022, (g) => P(g, 0, -0.3, 0.06, -0.46, 0.2, -0.4)); fill('#b8622a', (g) => P(g, 0, 0.35, 0.05, 0.6, 0, 0.85, 0.1, 0.6, 0.12, 0.42, 0.05, 0.36, 0, 0.35)); for (const [a, b] of [[0.2, -0.3], [0.28, -0.24], [0.26, -0.36]]) fill(dark, (g) => g.arc(a, b, 0.013, 0, 7)); }
  if (m.id === 'elephant') { for (let i = 0; i < 4; i++) line('#747a94', 0.018, (g) => P(g, 0, 0.45 + i * 0.12, 0.15, 0.5 + i * 0.12, 0.26, 0.42 + i * 0.12)); fill('#f4c25b', (g) => P(g, 0, 0.55, 0.08, 0.68, 0, 0.82)); fill('#d9a0a8', (g) => g.ellipse(0.6, -0.22, 0.12, 0.08, 0, 0, 7)); }
  if (m.id === 'moon') { x.save(); face(x); x.beginPath(); x.arc(-0.42, 0.12, 0.98, 0, 7); x.fillStyle = '#8f86e0'; x.fill(); x.restore(); for (const [a, b, r] of [[0.7, 0.5, 0.05], [0.78, -0.3, 0.07], [0.62, -0.66, 0.045]]) { x.save(); face(x); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = '#cfc4e4'; x.fill(); x.restore(); } line(dark, 0.024, (g) => P(g, 0, -0.44, 0.1, -0.5, 0.2, -0.4)); fill('#e8a8b8', (g) => g.ellipse(0.52, -0.24, 0.1, 0.07, 0, 0, 7)); }
  if (m.id === 'sun') { for (let i = 0; i < 12; i++) line(acc, 0.02, (g) => { const a = i * 0.27 - 1.5; g.moveTo(Math.cos(a) * 0.78, Math.sin(a) * 0.78); g.lineTo(Math.cos(a) * 0.95, Math.sin(a) * 0.95); }); fill(acc, (g) => g.ellipse(0.52, -0.24, 0.14, 0.11, 0, 0, 7)); line(dark, 0.03, (g) => P(g, 0, -0.52, 0.2, -0.52, 0.34, -0.34)); }
  if (m.id === 'ram') { fill(light, (g) => P(g, 0, 0.0, 0.24, -0.04, 0.3, -0.36, 0.2, -0.72, 0, -0.75)); line(dark, 0.024, (g) => P(g, 0, -0.44, 0.06, -0.52, 0.14, -0.47)); fill('#e6b49a', (g) => g.ellipse(0.5, -0.2, 0.11, 0.08, 0, 0, 7)); }
  // Rosy cheeks for everybody, and an easy smile.
  if (!['frog', 'moon', 'sun'].includes(m.id)) { x.globalAlpha = 0.55; fill('#ff8f8a', (g) => g.ellipse(...(CHEEK[m.id] || [0.6, -0.2]), 0.12, 0.085, 0, 0, 7)); x.globalAlpha = 1; }
  const Q = SMILE[m.id]; if (Q) line(Q[3] || dark, 0.045, (g) => P(g, 0, Q[1], Q[0] * 0.6, Q[1] - 0.02, Q[0], Q[1] + Q[2]));
  // Hand-painted wear.
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${i % 2 ? '40,20,30' : '255,240,220'},${0.018 + (i % 7) * 0.003})`; const a = (i * 97.3) % 1024, b = (i * 53.7) % 480; x.fillRect(a, b, 2 + (i % 5), 1 + (i % 3)); }
  [fur, light, dark, acc, nose, '#fffaf0', '#2b1a26', '#7a4a2c'].forEach((k, i) => { x.fillStyle = k; x.fillRect(1024 * (0.022 + i * 0.04), 494, 36, 18); }); for (const k of [0, 1]) { y.fillStyle = ['#4a453c', '#fff6e4'][k]; y.fillRect(1024 * (0.022 + (k ? 8 : 5) * 0.04), 494, 36, 18); x.fillStyle = '#fffaf0'; x.fillRect(1024 * (0.022 + (k ? 8 : 5) * 0.04), 494, 36, 18); }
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
  // who: the number of a mask, or a whole look (see wear() above and world/folk.js)
  constructor(who, { echo = null } = {}) {
    const m = typeof who === 'object' ? who : MASKS[who] || MASKS[0]; this.mask = who; this.size = m.size || [1, 1];
    this.root = cloneRig(rig); let first; const old = [];
    this.root.traverse((o) => { if (o.isSkinnedMesh) { first ||= o; old.push(o); } });
    this.power = { value: 1 };
    const add = (geo, mat) => { const q = new THREE.SkinnedMesh(geo, mat); q.bind(first.skeleton, first.bindMatrix); q.frustumCulled = false; q.castShadow = !echo; q.receiveShadow = !echo; first.parent.add(q); return q; };
    if (echo) { const g = ghostMat(echo, this.power); this.meshes = [add(outfit(m), g), add(headShape(m), g)]; this.meshes[0].material.vertexColors = false; } else {
      const s = surfaces.cloth(); coatMat ||= new THREE.MeshStandardMaterial({ ...s, vertexColors: true, normalScale: new THREE.Vector2(0.4, 0.4), side: THREE.DoubleSide }); if (!coatMat.userData.lit) { lit(coatMat, 'coat', 0, 0.4); coatMat.userData.lit = true; }
      const [t, e] = paintHead(m); headMats[m.id] ||= lit(new THREE.MeshStandardMaterial({ map: t, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.42 }), 'head', 0, 0.35);
      this.meshes = [add(outfit(m), coatMat), add(headShape(m), headMats[m.id])];
    }
    old.forEach((o) => o.removeFromParent());
    this.root.scale.set(this.size[0], this.size[1], this.size[0]); this.b = {}; this.root.traverse((o) => { if (o.isBone) this.b[o.name] = o; });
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
    const fold = this.folded && !this.emote ? 1 : 0, T = { idle: (1 - move) * (1 - dance) * (1 - fold) * (this.dancing ? 0 : 1), walk: move * (1 - jog), jog: move * jog, dance: Math.max(dance, this.dancing ? 1 - move : 0), fold: fold * (1 - move), hold: holding ? 14 : 0 };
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
  dispose() { this.root.removeFromParent(); this.mixer.stopAllAction(); if (this.meshes[0].material !== coatMat) this.meshes[0].material.dispose(); this.meshes.forEach((q) => q.skeleton !== undefined && q.removeFromParent()); }
}
