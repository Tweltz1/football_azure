import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makePaintTexture } from '../world/textures.js';

// Natural animals for the realistic look. Every body is swept along a spine (a tube whose width and
// depth change along its length), so a deer has a deep chest, a tucked belly and a tapering neck
// instead of a stack of blocks. Legs are jointed at the knee or hock, heads nod and graze, tails flick.
// Coats are painted per vertex (dark back, pale belly, markings) and a shader adds hair and a soft rim.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hexToArr = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function paint(g, col) {
  const P = g.attributes.position, N = g.attributes.normal, out = new Float32Array(P.count * 3);
  const p = V(), n = V();
  for (let i = 0; i < P.count; i++) {
    const c = typeof col === 'function' ? col(p.fromBufferAttribute(P, i), n.fromBufferAttribute(N, i)) : col;
    out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

// A tube through `pts` ([x, y, z, rx, ry]); rx is the half width, ry the half depth of each ring.
export function tube(ctrl, col, { seg = 10, up = null, sub = 3 } = {}) {
  seg = Math.round(seg * 1.7);   // rounder rings: no facets at the shoulders and hips
  // Round the spine off: a smooth curve through the control rings, so nothing looks folded from card.
  let pts = ctrl.map((p) => (p.length < 5 ? [p[0], p[1], p[2], p[3], p[3]] : p));
  if (sub > 1 && pts.length > 2) {
    const out = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < sub; k++) { const t = k / sub; out.push([0, 1, 2, 3, 4].map((j) => (j > 2 ? Math.max(0.002, Math.min(Math.max(b[j], c[j]) * 1.08, cr(a[j], b[j], c[j], d[j], t))) : cr(a[j], b[j], c[j], d[j], t)))); }
    }
    out.push(pts[pts.length - 1]); pts = out;
  }
  const n = pts.length, pos = [], idx = [];
  const t = V(), side = V(), upv = V(), a = V(), b = V();
  for (let i = 0; i < n; i++) {
    a.set(...pts[Math.max(0, i - 1)].slice(0, 3)); b.set(...pts[Math.min(n - 1, i + 1)].slice(0, 3));
    t.subVectors(b, a).normalize();
    const u = up ? V(...up) : Math.abs(t.y) > 0.9 ? V(0, 0, -1) : V(0, 1, 0);
    side.crossVectors(u, t).normalize(); upv.crossVectors(t, side).normalize();
    const [x, y, z, rx, ry = rx] = pts[i];
    for (let j = 0; j < seg; j++) {
      const an = (j / seg) * Math.PI * 2, cx = Math.cos(an) * rx, cy = Math.sin(an) * ry;
      pos.push(x + side.x * cx + upv.x * cy, y + side.y * cx + upv.y * cy, z + side.z * cx + upv.z * cy);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const p0 = i * seg + j, p1 = i * seg + ((j + 1) % seg), q0 = p0 + seg, q1 = p1 + seg;
    idx.push(p0, q0, p1, p1, q0, q1);
  }
  const c0 = pos.length / 3; pos.push(...pts[0].slice(0, 3)); const c1 = c0 + 1; pos.push(...pts[n - 1].slice(0, 3));
  for (let j = 0; j < seg; j++) { idx.push(c0, j, (j + 1) % seg); idx.push(c1, (n - 1) * seg + ((j + 1) % seg), (n - 1) * seg + j); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // Make sure the faces point outward whichever way the spine runs.
  const mid = Math.floor(n / 2) * seg, N = g.attributes.normal;
  const out = V(pos[mid * 3] - pts[Math.floor(n / 2)][0], pos[mid * 3 + 1] - pts[Math.floor(n / 2)][1], pos[mid * 3 + 2] - pts[Math.floor(n / 2)][2]);
  if (out.dot(V(N.getX(mid), N.getY(mid), N.getZ(mid))) < 0) { for (let i = 0; i < idx.length; i += 3) { const s = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = s; } g.setIndex(idx); g.computeVertexNormals(); }
  return paint(g, col);
}

export function blob(p, r, col, rot = null, seg = 10) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg - 3)); g.deleteAttribute('uv');
  g.scale(...(Array.isArray(r) ? r : [r, r, r])); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  g.translate(...p); g.computeVertexNormals();
  return paint(g, col);
}

let fur = null;
const mats = {};
function coatMat(kind) {
  if (mats[kind]) return mats[kind];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'shell' ? 0.34 : kind === 'hide' ? 0.62 : 0.95, metalness: 0, side: kind === 'wing' ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.furMap = { value: (fur ||= makePaintTexture()) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoatP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoatP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoatP; uniform sampler2D furMap;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          ${kind === 'hide' || kind === 'shell'
    ? `float sc = texture2D(furMap, vCoatP.xz * 2.4 + vCoatP.y).b; float sc2 = texture2D(furMap, vCoatP.zy * 5.0).r;
               diffuseColor.rgb *= 0.74 + 0.36 * sc + 0.16 * sc2;`
    : `// hair lying along the body: long thin streaks, finer ones over them, and soft patches
               float h1 = texture2D(furMap, vec2(vCoatP.z * 0.9 + vCoatP.y * 0.35, vCoatP.y * 7.0 + vCoatP.x * 6.0)).g;
               float h2 = texture2D(furMap, vec2(vCoatP.z * 2.1 - vCoatP.x * 0.5, vCoatP.y * 17.0 + vCoatP.x * 15.0)).g;
               float blotch = texture2D(furMap, vCoatP.zy * 0.8 + vCoatP.x * 0.6).b;
               diffuseColor.rgb *= 0.66 + 0.3 * h1 + 0.22 * h2 + 0.16 * blotch;`}
        }`)
      .replace('#include <lights_physical_fragment>', `
        { float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6); diffuseColor.rgb += diffuseColor.rgb * rim * ${kind === 'fur' ? '0.7' : '0.25'}; }
        #include <lights_physical_fragment>`);
  };
  m.customProgramCacheKey = () => 'coat' + kind;
  return (mats[kind] = m);
}

const mesh = (parts, kind) => { const m = new THREE.Mesh(mergeGeometries(parts, false), coatMat(kind)); m.castShadow = true; return m; };

// ---- four-legged animals --------------------------------------------------------------------

const QUADS = {
  deer: { len: 1.3, back: 1.12, chest: [0.2, 0.27], belly: [0.19, 0.23], rump: [0.2, 0.25], neck: [0.5, 1.0, 0.12, 0.085], head: [0.32, 0.085, 0.09, 0.045, 0.2], ear: [0.17, 0.06, 1.1], tail: [0.16, 0.045, 0.5], leg: [0.085, 0.036, 0.03], foot: 'hoof', pale: 0xe8dcc0, dark: 0.62, rumpPatch: true, antlers: true, graze: 1.25 },
  goat: { len: 0.95, back: 0.82, chest: [0.2, 0.25], belly: [0.21, 0.24], rump: [0.19, 0.23], neck: [0.3, 0.85, 0.12, 0.09], head: [0.27, 0.085, 0.09, 0.05, 0.25], ear: [0.11, 0.045, 1.5], tail: [0.1, 0.04, -0.7], leg: [0.085, 0.045, 0.036], foot: 'hoof', pale: 0xf4eee0, dark: 0.8, horns: true, beard: true, shag: true, graze: 1.0 },
  wolf: { len: 1.15, back: 0.8, chest: [0.17, 0.23], belly: [0.14, 0.17], rump: [0.16, 0.19], neck: [0.3, 0.5, 0.15, 0.115], head: [0.3, 0.1, 0.1, 0.04, 0.1], ear: [0.13, 0.05, 0.2], tail: [0.55, 0.075, 0.75], leg: [0.075, 0.04, 0.034], foot: 'paw', pale: 0xd8d4cc, dark: 0.55, saddle: true },
  bear: { len: 1.6, back: 1.12, chest: [0.4, 0.44], belly: [0.4, 0.42], rump: [0.37, 0.41], neck: [0.3, 0.15, 0.3, 0.23], head: [0.42, 0.2, 0.19, 0.085, 0.18], ear: [0.085, 0.07, 0.6], tail: [0.1, 0.06, 0.6], leg: [0.17, 0.115, 0.09], foot: 'paw', pale: 0x8a6a48, dark: 0.75, hump: 0.12, muzzlePale: true },
  boar: { len: 1.15, back: 0.8, chest: [0.27, 0.34], belly: [0.25, 0.28], rump: [0.22, 0.26], neck: [0.14, 0.0, 0.25, 0.2], head: [0.44, 0.15, 0.17, 0.065, 0.3], ear: [0.1, 0.06, 0.5], tail: [0.2, 0.018, 0.9], leg: [0.1, 0.045, 0.036], foot: 'hoof', pale: 0x6a5444, dark: 0.6, hump: 0.07, tusks: true, mane: true, snout: true, graze: 0.5 },
  hare: { len: 0.4, back: 0.3, chest: [0.085, 0.1], belly: [0.1, 0.115], rump: [0.115, 0.13], neck: [0.06, 0.7, 0.07, 0.06], head: [0.14, 0.058, 0.06, 0.032, 0.1], ear: [0.19, 0.035, 0.12], tail: [0.05, 0.045, -0.9], leg: [0.04, 0.02, 0.018], foot: 'paw', pale: 0xe8e0d0, dark: 0.75, hindBig: true, puff: true, graze: 0.7 },
  cat: { len: 1.2, back: 0.82, chest: [0.15, 0.2], belly: [0.13, 0.15], rump: [0.145, 0.18], neck: [0.2, 0.5, 0.115, 0.1], head: [0.21, 0.105, 0.1, 0.055, 0.1], ear: [0.085, 0.05, 0.3], tail: [0.85, 0.04, 0.95], leg: [0.07, 0.042, 0.036], foot: 'paw', pale: 0xe8dcc0, dark: 0.7, spots: true, tufts: true },
  dragon: { len: 2.6, back: 2.15, chest: [0.55, 0.6], belly: [0.5, 0.5], rump: [0.45, 0.5], neck: [1.25, 0.75, 0.34, 0.2], head: [0.95, 0.25, 0.22, 0.13, 0.3], ear: null, tail: [3.0, 0.3, 0.25], leg: [0.3, 0.17, 0.13], foot: 'paw', pale: 0xd8c080, dark: 0.55, hide: true, ridge: true, wings: true, dragonHorns: true, glow: true },
  lurker: { len: 2.0, back: 0.5, chest: [0.36, 0.2], belly: [0.42, 0.21], rump: [0.34, 0.19], neck: [0.2, -0.05, 0.26, 0.22], head: [0.8, 0.2, 0.11, 0.11, 0.0], ear: null, tail: [1.7, 0.2, 1.45], leg: [0.11, 0.07, 0.06], foot: 'paw', pale: 0xa8a070, dark: 0.6, hide: true, splay: 0.22, ridge: true, flatHead: true },
};

const hashN = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };

function quadruped(look, color) {
  const o = QUADS[look], kind = o.hide ? 'hide' : 'fur';
  const base = hexToArr(color), pale = mixc(base, hexToArr(o.pale), 0.75), dark = mul(base, o.dark), black = [0.07, 0.06, 0.055];
  const L = o.len, ys = o.back - o.chest[1];           // spine height at the chest
  const yb = o.back - o.rump[1] - (o.hump || 0) * 0.3;
  const coat = (p, n) => {
    // dark along the back, pale under the belly, the animal's own colour between
    let c = mixc(base, dark, sstep(0.25, 0.95, n.y) * 0.75);
    c = mixc(c, pale, sstep(-0.2, -0.85, n.y) * 0.9);
    if (o.rumpPatch && p.z < -L * 0.4) c = mixc(c, pale, sstep(-L * 0.4, -L * 0.5, p.z) * (n.y < 0.5 ? 1 : 0.3));
    if (o.saddle) c = mixc(c, mul(base, 0.42), sstep(0.55, 1, n.y) * sstep(L * 0.45, 0, Math.abs(p.z)) * 0.8);
    if (o.spots) {
      // rosettes: dark rings with the coat's own colour inside, scattered over the back and flanks
      const q = [p.x * 7, p.y * 7, p.z * 7], cell = q.map(Math.floor), f = q.map((v, i) => v - cell[i] - 0.5);
      const r = Math.hypot(f[0] * 1.2, f[1], f[2]), h = hashN(cell[0], cell[1], cell[2]);
      if (n.y > -0.35 && h > 0.25) { const ring = sstep(0.14, 0.22, r) * sstep(0.46, 0.36, r); c = mixc(c, mul(base, 0.18), ring); if (r < 0.2) c = mul(c, 0.9); }
    }
    if (o.shag) c = mul(c, 0.9 + hashN(Math.round(p.x * 14), Math.round(p.y * 14), Math.round(p.z * 14)) * 0.16);
    return c;
  };

  // --- torso ---
  const hump = o.hump || 0;
  const torso = [tube([
    [0, yb + 0.02, -L * 0.52, 0.02, 0.02],
    [0, yb, -L * 0.46, o.rump[0] * 0.72, o.rump[1] * 0.72],
    [0, yb, -L * 0.3, o.rump[0], o.rump[1]],
    [0, (yb + ys) / 2 + (o.back - o.belly[1] - (yb + ys) / 2) * 1.0, -L * 0.02, o.belly[0], o.belly[1]],
    [0, ys + hump * 0.6, L * 0.26, o.chest[0], o.chest[1] + hump * 0.5],
    [0, ys + hump * 0.4 + o.chest[1] * 0.12, L * 0.42, o.chest[0] * 0.8, o.chest[1] * 0.84],
    [0, ys + o.chest[1] * 0.2, L * 0.52, o.chest[0] * 0.4, o.chest[1] * 0.45],
  ], coat, { seg: 11, sub: 2 })];
  if (o.mane) torso.push(tube([[0, o.back - 0.04, -L * 0.3, 0.01, 0.01], [0, o.back + 0.0, 0, 0.03, 0.04], [0, o.back + hump + 0.03, L * 0.3, 0.035, 0.06], [0, o.back + 0.03, L * 0.46, 0.02, 0.03]], mul(base, 0.45), { seg: 6 }));
  if (o.ridge) for (let i = 0; i < 9; i++) { const z = -L * 0.42 + i * L * 0.1, k = look === 'dragon' ? 2.4 : 1; torso.push(tube([[0, o.back - 0.06 * k, z - 0.05 * k, 0.03 * k, 0.05 * k], [0, o.back + 0.07 * k, z - 0.05 * k, 0.004]], dark, { seg: 5, up: [0, 0, 1], sub: 1 })); }

  // --- neck and head (one group, pivoted where the neck leaves the chest) ---
  const [nl, na, nr0, nr1] = o.neck;
  const np = [0, ys + o.chest[1] * 0.25 + hump * 0.3, L * 0.4];
  const nd = [0, Math.sin(na), Math.cos(na)];
  const headG = new THREE.Group(); headG.position.set(...np);
  const ne = [0, nd[1] * nl, nd[2] * nl];           // neck end, in the group's space
  const parts = [tube([[0, -nd[1] * 0.12, -nd[2] * 0.12 - 0.04, nr0 * 0.9, nr0 * 1.0], [0, ne[1] * 0.4, ne[2] * 0.4, nr0 * 0.95, nr0], [0, ne[1], ne[2], nr1, nr1 * 1.05], [0, ne[1] + nd[1] * 0.05, ne[2] + nd[2] * 0.05, nr1 * 0.6, nr1 * 0.6]], coat, { seg: 9, sub: 2, up: [0, Math.cos(na), -Math.sin(na)] })];
  const [hl, sx, sy, mr, drop] = o.head;
  const hd = [0, -Math.sin(drop), Math.cos(drop)], hp = (k, lift = 0) => [0, ne[1] + sy * 0.25 + hd[1] * hl * k + lift, ne[2] + hd[2] * hl * k];
  const headCoat = (p, n) => {
    let c = coat(p, n);
    const along = ((p.z - ne[2]) * hd[2] + (p.y - ne[1]) * hd[1]) / hl;
    if (o.muzzlePale || look === 'wolf' || look === 'deer' || look === 'hare') c = mixc(c, pale, sstep(0.5, 0.9, along) * (o.muzzlePale ? 0.8 : 0.5));
    if (look === 'boar' || look === 'bear') c = mixc(c, mul(base, 0.6), sstep(0.75, 1, along) * (look === 'boar' ? 0.6 : 0));
    return c;
  };
  const fh = o.flatHead ? 0.55 : 1;
  parts.push(tube([
    [...hp(-0.22), sx * 0.45, sy * 0.45],
    [...hp(-0.05), sx * 0.95, sy * 0.95],
    [...hp(0.18, sy * 0.05), sx, sy],
    [...hp(0.42, -sy * 0.12), sx * 0.66, sy * 0.62 * fh + mr * 0.2],
    [...hp(0.72, -sy * 0.2), mr * 1.15, mr * 1.1],
    [...hp(0.95, -sy * 0.22), mr * (o.snout ? 1.15 : 0.9), mr * (o.snout ? 1.1 : 0.85)],
    [...hp(1.0, -sy * 0.22), mr * (o.snout ? 0.9 : 0.4), mr * (o.snout ? 0.9 : 0.4)],
  ], headCoat, { seg: 9, sub: 2, up: [0, hd[2], -hd[1]] }));
  const tip = hp(1.0, -sy * 0.22);
  parts.push(blob([0, tip[1] + mr * 0.25, tip[2] + mr * 0.05], o.snout ? [mr * 0.8, mr * 0.75, mr * 0.25] : [mr * 0.5, mr * 0.4, mr * 0.4], o.snout ? mul(base, 0.5) : black, null, 6));
  const eye = hp(0.24, sy * 0.3);
  for (const s of [-1, 1]) {
    parts.push(blob([s * sx * 0.82, eye[1], eye[2]], Math.max(0.014, sx * 0.17), o.glow ? [3.2, 1.7, 0.3] : black, null, 6));
    if (o.dragonHorns) { const h0 = hp(0.0, sy * 0.7); parts.push(tube([[s * sx * 0.55, h0[1], h0[2], 0.06], [s * sx * 0.8, h0[1] + 0.2, h0[2] - 0.3, 0.045], [s * sx * 0.9, h0[1] + 0.3, h0[2] - 0.62, 0.008]], [0.85, 0.8, 0.66], { seg: 6, up: [1, 0, 0] })); }
    if (o.ear) {
      const [el, ew, tilt] = o.ear, ep = hp(0.0, sy * 0.75);
      // a leaf-shaped ear: thin, cupped forward, pointed for hunters and round for bears
      const round = look === 'bear' || look === 'boar';
      const g = round ? new THREE.SphereGeometry(1, 8, 6) : new THREE.ConeGeometry(1, 2, 8, 3);
      g.deleteAttribute('uv'); g.scale(ew, el * 0.5, ew * 0.32); g.translate(0, el * 0.45, 0);
      if (!round) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = P.getY(i) / el; P.setX(i, P.getX(i) * (1 + Math.sin(Math.min(1, Math.max(0, k)) * 3.14) * 0.5)); } }
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.15, s * 0.5, -s * tilt)));
      g.translate(s * sx * 0.62, ep[1], ep[2] - sx * 0.15); g.computeVertexNormals();
      parts.push(paint(g, (p, n) => (n.z > 0.35 ? mixc(pale, [0.75, 0.5, 0.45], 0.4) : dark)));
      if (o.tufts) parts.push(tube([[s * sx * 0.62 + s * Math.sin(tilt) * el * 0.85, ep[1] + el * 0.8, ep[2] - sx * 0.15, 0.012], [s * sx * 0.62 + s * Math.sin(tilt) * el * 1.25, ep[1] + el * 1.2, ep[2] - sx * 0.15, 0.003]], black, { seg: 4, up: [0, 0, 1] }));
    }
    if (o.antlers) {
      const bone = [0.8, 0.72, 0.55], a0 = hp(0.05, sy * 0.85);
      const beam = [[s * 0.05, a0[1], a0[2], 0.022], [s * 0.14, a0[1] + 0.2, a0[2] - 0.07, 0.02], [s * 0.26, a0[1] + 0.4, a0[2] - 0.06, 0.017], [s * 0.3, a0[1] + 0.58, a0[2] + 0.04, 0.008]];
      parts.push(tube(beam, bone, { seg: 5, up: [0, 0, 1] }));
      for (const [k, dz, dy] of [[1, 0.16, 0.1], [2, 0.14, 0.14], [1, -0.02, 0.2]]) parts.push(tube([[beam[k][0], beam[k][1], beam[k][2], 0.015], [beam[k][0] + s * 0.04, beam[k][1] + dy, beam[k][2] + dz, 0.005]], bone, { seg: 4, up: [1, 0, 0] }));
    }
    if (o.horns) {
      const h0 = hp(0.02, sy * 0.85), hc = [0.3, 0.27, 0.24];
      parts.push(tube([[s * 0.04, h0[1], h0[2], 0.026], [s * 0.06, h0[1] + 0.13, h0[2] - 0.03, 0.022], [s * 0.09, h0[1] + 0.22, h0[2] - 0.11, 0.015], [s * 0.12, h0[1] + 0.25, h0[2] - 0.2, 0.005]], hc, { seg: 5, up: [1, 0, 0] }));
    }
    if (o.tusks) { const t0 = hp(0.78, -sy * 0.45); parts.push(tube([[s * mr * 1.05, t0[1], t0[2], 0.016], [s * mr * 1.5, t0[1] + 0.05, t0[2] + 0.03, 0.012], [s * mr * 1.6, t0[1] + 0.12, t0[2], 0.003]], [0.9, 0.86, 0.74], { seg: 4, up: [0, 0, 1] })); }
  }
  if (o.beard) { const b0 = hp(0.7, -sy * 0.75); parts.push(tube([[0, b0[1], b0[2], 0.03, 0.02], [0, b0[1] - 0.08, b0[2] - 0.01, 0.022], [0, b0[1] - 0.15, b0[2], 0.004]], pale, { seg: 5 })); }
  headG.add(mesh(parts, kind));

  // --- tail ---
  const tailG = new THREE.Group(); tailG.position.set(0, yb + o.rump[1] * 0.45, -L * 0.48);
  const [tl, tr, ta] = o.tail;
  const td = [0, -Math.sin(ta), -Math.cos(ta)];
  const tailParts = [];
  if (o.puff) tailParts.push(blob([0, 0.01, -0.02], tr, [0.95, 0.93, 0.88], null, 7));
  else {
    const fat = look === 'wolf' ? 1.5 : look === 'lurker' ? 1 : 1;
    const pts = [[0, 0.02, 0.05, tr * 0.8]];
    for (let i = 1; i <= 5; i++) { const k = i / 5, curl = look === 'cat' ? Math.sin(k * 2.6) * tl * 0.22 : 0; pts.push([0, td[1] * tl * k + curl, td[2] * tl * k, tr * (look === 'lurker' || look === 'dragon' ? 1 - k * 0.92 : (0.75 + Math.sin(k * 3.1) * 0.5 * fat) * (k > 0.9 ? 0.4 : 1))]); }
    tailParts.push(tube(pts, (p, n) => (o.rumpPatch && n.y < 0.2 ? pale : look === 'wolf' && p.z < td[2] * tl * 0.8 ? mul(base, 0.5) : coat(p, n)), { seg: 7, up: [1, 0, 0] }));
  }
  tailG.add(mesh(tailParts, kind));

  // --- legs: upper part on the hip or shoulder, lower part on the knee or hock ---
  const legs = [], knees = [];
  const [r0, r1, r2] = o.leg, footC = o.foot === 'hoof' ? [0.12, 0.1, 0.09] : mul(base, 0.6);
  const legCoat = (h) => (p, n) => mixc(coat(p, n), dark, sstep(-h * 0.35, -h * 0.9, p.y) * 0.55);
  for (const [s, f] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const front = f > 0, big = !front && o.hindBig ? 1.5 : 1;
    const hy = (front ? ys : yb) - (front ? o.chest[1] : o.rump[1]) * 0.25;
    const hipW = (front ? o.chest[0] : o.rump[0]) * 0.62 + (o.splay || 0);
    const g = new THREE.Group(); g.position.set(s * hipW, hy, f * L * 0.31 + (front ? 0 : -L * 0.02));
    const h = hy, kz = front ? -0.02 * h : -0.13 * h, ky = -h * (front ? 0.52 : 0.6);
    const thigh = front ? r0 : r0 * 1.35 * big;
    g.add(mesh([tube([
      [-s * hipW * 0.25, h * 0.08, 0, thigh * 0.7, thigh * 0.9],
      [0, -h * 0.12, front ? 0 : 0.04 * h, thigh, thigh * (front ? 1.15 : 1.5)],
      [0, -h * 0.36, front ? -0.03 * h : 0.08 * h, (thigh + r1) * 0.5, (thigh + r1) * (front ? 0.55 : 0.7)],
      [0, ky, kz, r1 * 1.1, r1 * 1.15],
      [0, ky - 0.02, kz, r1 * 0.5, r1 * 0.5],
    ], legCoat(h), { seg: 7, sub: 2 })], kind));
    const k = new THREE.Group(); k.position.set(0, ky, kz); g.add(k);
    const low = h + ky, fz = front ? 0.02 * h : 0.1 * h;
    const lower = [tube([
      [0, 0.015, 0, r1 * 0.9, r1 * 0.95],
      [0, -low * 0.45, fz * 0.5, r2, r2 * 1.05],
      [0, -low * 0.86, fz, r2 * 1.05, r2 * 1.1],
      [0, -low * 0.9, fz, r2 * 0.6, r2 * 0.6],
    ], (p, n) => mixc(coat(p, n), dark, 0.55), { seg: 6, sub: 2 })];
    if (o.foot === 'hoof') lower.push(tube([[0, -low * 0.82, fz, r2 * 1.1, r2 * 1.2], [0, -low + 0.005, fz + r2 * 0.35, r2 * 1.25, r2 * 1.6], [0, -low, fz + r2 * 0.35, r2 * 0.8, r2 * 1.1]], footC, { seg: 6, sub: 1 }));
    else lower.push(blob([0, -low + r2 * 0.75, fz + r2 * (o.hindBig && !front ? 2.2 : 0.6)], [r2 * 1.25, r2 * 0.75, r2 * (o.hindBig && !front ? 3.4 : 1.7)], (p, n) => mixc(coat(p, n), dark, 0.5), null, 8));
    k.add(mesh(lower, kind));
    k.userData.fold = front ? 1 : -0.75;
    legs.push(g); knees.push(k);
  }

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(mesh(torso, kind), headG, tailG, ...legs);
  let wings = null;
  if (o.wings) {
    wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(s * o.chest[0] * 0.6, ys + o.chest[1] * 0.7, L * 0.2); body.add(w);
      const el = [s * 1.0, 0.55, -0.1], wr = [s * 2.0, 0.3, 0.15], tips = [[s * 3.5, 0.1, 0.3], [s * 3.2, -0.05, -1.0], [s * 2.2, -0.1, -1.7]], rear = [s * 0.1, -0.15, -1.5];
      const bones = [tube([[0, 0, 0, 0.11], [...el, 0.085], [...wr, 0.06]], coat, { seg: 6, up: [0, 0, 1] }), ...tips.map((t) => tube([[...wr, 0.05], [(wr[0] + t[0]) / 2, (wr[1] + t[1]) / 2 + 0.08, (wr[2] + t[2]) / 2, 0.035], [...t, 0.006]], dark, { seg: 5, up: [0, 1, 0] }))];
      w.add(mesh(bones, kind));
      const g = new THREE.BufferGeometry(), T = [[0, 0, 0], el, rear, el, wr, tips[2], el, tips[2], rear, wr, tips[0], tips[1], wr, tips[1], tips[2]].flat();
      g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals(); paint(g, mixc(dark, [0.5, 0.2, 0.12], 0.25));
      const m = new THREE.Mesh(g, coatMat('wing')); m.castShadow = true; w.add(m);
      wings.push({ g: w, s });
    }
  }
  return { root, body, legs, knees, wings, head: headG, tail: tailG, graze: o.graze || 0, height: o.back + nl * Math.max(0, Math.sin(na)) + sy + (o.antlers ? 0.5 : 0.1) };
}

// ---- birds, seals and toads -----------------------------------------------------------------

function bird(def) {
  const base = hexToArr(def.color), dark = mul(base, 0.55), pale = mixc(base, [1, 1, 1], 0.5), bat = /bat/i.test(def.name), gull = /gull/i.test(def.name);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const coat = (p, n) => (gull ? (n.y > 0.35 && p.z < 0.12 ? [0.55, 0.57, 0.6] : [0.95, 0.95, 0.93]) : mixc(mixc(base, dark, sstep(0.2, 0.9, n.y) * 0.6), pale, sstep(-0.2, -0.9, n.y) * 0.7));
  const y0 = bat ? 1.5 : gull ? 0.24 : 0.17;
  const parts = [tube([[0, y0 + 0.06, -0.3, 0.01], [0, y0 + 0.03, -0.2, 0.07, 0.05], [0, y0, -0.04, 0.13, 0.12], [0, y0 + 0.03, 0.1, 0.11, 0.115], [0, y0 + 0.12, 0.2, 0.065, 0.07], [0, y0 + 0.2, 0.25, 0.06, 0.06], [0, y0 + 0.22, 0.31, 0.02]], coat, { seg: 9 })];
  parts.push(blob([0, y0 + 0.21, 0.26], [0.062, 0.06, 0.07], coat, null, 8));
  if (bat) for (const s of [-1, 1]) parts.push(blob([s * 0.04, y0 + 0.29, 0.25], [0.02, 0.05, 0.012], dark, null, 5));
  else parts.push(tube([[0, y0 + 0.2, 0.31, 0.02, 0.018], [0, y0 + 0.185, 0.39, 0.004]], gull ? [0.9, 0.7, 0.2] : [0.3, 0.26, 0.2], { seg: 5 }));
  for (const s of [-1, 1]) parts.push(blob([s * 0.045, y0 + 0.225, 0.29], 0.011, [0.05, 0.05, 0.05], null, 5));
  // tail fan
  if (!bat) parts.push(blob([0, y0 + 0.05, -0.3], [0.07, 0.012, 0.12], (p, n) => (gull ? [0.95, 0.95, 0.93] : dark), [0.25, 0, 0], 7));
  body.add(mesh(parts, 'fur'));
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.1, y0 + 0.06, 0.02); body.add(w);
    if (bat) {
      // open skin wings with finger bones
      const g = new THREE.BufferGeometry(); const P = [0, 0, 0.1, s * 0.5, 0.05, 0.12, s * 0.42, 0, -0.14, 0, 0, 0.1, s * 0.42, 0, -0.14, s * 0.2, 0, -0.06, 0, 0, 0.1, s * 0.2, 0, -0.06, 0, 0, -0.12];
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); paint(g, mul(base, 0.8));
      const m = new THREE.Mesh(g, coatMat('wing')); w.add(m);
      w.add(mesh([tube([[0, 0, 0.1, 0.012], [s * 0.5, 0.05, 0.12, 0.004]], dark, { seg: 4, up: [0, 0, 1] })], 'fur'));
      wings.push({ g: w, s });
    } else {
      w.add(mesh([blob([s * 0.03, 0, -0.07], [0.03, 0.075, 0.2], (p, n) => (gull ? (p.z < -0.2 ? [0.12, 0.12, 0.13] : [0.6, 0.62, 0.65]) : mixc(dark, base, hashN(Math.round(p.z * 40), 1, 2) * 0.7)), [0.12, 0, 0], 8)], 'fur'));
    }
  }
  const legs = [];
  if (!bat) for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.05, y0 - 0.06, -0.02); body.add(p);
    const lc = gull ? [0.9, 0.6, 0.3] : [0.5, 0.42, 0.3];
    p.add(mesh([tube([[0, 0.02, 0, 0.012], [0, -(y0 - 0.07), 0.01, 0.008]], lc, { seg: 4 }), blob([0, -(y0 - 0.065), 0.04], [0.03, 0.006, 0.045], lc, null, 5)], 'hide'));
    legs.push(p);
  }
  const k = gull ? 2.0 : bat ? 1.5 : 1.5; body.scale.setScalar(k);
  return { root, body, legs, wings: wings.length ? wings : null, float: bat, height: (bat ? 2.0 : 0.6) * k * 0.9 };
}

function seal(def) {
  const base = hexToArr(def.color), pale = mixc(base, [0.9, 0.88, 0.82], 0.6), dark = mul(base, 0.6);
  const coat = (p, n) => { let c = mixc(mixc(base, dark, sstep(0.2, 0.9, n.y) * 0.7), pale, sstep(-0.1, -0.8, n.y)); if (hashN(Math.round(p.x * 11), Math.round(p.y * 11), Math.round(p.z * 11)) > 0.82 && n.y > 0) c = mul(c, 0.6); return c; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = [tube([[0, 0.1, -0.95, 0.02], [0, 0.1, -0.8, 0.1, 0.06], [0, 0.2, -0.45, 0.24, 0.19], [0, 0.3, 0.0, 0.33, 0.29], [0, 0.36, 0.35, 0.28, 0.27], [0, 0.5, 0.62, 0.17, 0.17], [0, 0.6, 0.8, 0.14, 0.135], [0, 0.6, 0.95, 0.1, 0.09], [0, 0.58, 1.03, 0.03]], coat, { seg: 12 })];
  parts.push(blob([0, 0.57, 1.02], [0.03, 0.022, 0.02], [0.06, 0.05, 0.05], null, 5));
  for (const s of [-1, 1]) { parts.push(blob([s * 0.09, 0.66, 0.9], 0.024, [0.04, 0.04, 0.04], null, 6)); parts.push(blob([s * 0.09, 0.07, -1.02], [0.09, 0.02, 0.16], dark, [0, s * 0.4, 0], 6)); }
  body.add(mesh(parts, 'hide'));
  const legs = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.26, 0.2, 0.3); body.add(p); p.add(mesh([blob([s * 0.12, -0.12, 0.04], [0.16, 0.03, 0.1], dark, [0, 0, -s * 0.6], 7)], 'hide')); legs.push(p); }
  return { root, body, legs, height: 1.0 };
}

function toad(def) {
  const base = hexToArr(def.color), pale = mixc(base, [0.9, 0.88, 0.7], 0.7), dark = mul(base, 0.55);
  const coat = (p, n) => { let c = mixc(base, pale, sstep(-0.1, -0.8, n.y)); if (hashN(Math.round(p.x * 16), Math.round(p.y * 16), Math.round(p.z * 16)) > 0.72 && n.y > 0.1) c = mixc(c, dark, 0.7); return c; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = [tube([[0, 0.1, -0.3, 0.03], [0, 0.14, -0.22, 0.2, 0.11], [0, 0.19, -0.02, 0.27, 0.17], [0, 0.22, 0.16, 0.22, 0.15], [0, 0.22, 0.28, 0.17, 0.1], [0, 0.2, 0.35, 0.06, 0.04]], coat, { seg: 10 })];
  for (const s of [-1, 1]) { parts.push(blob([s * 0.11, 0.33, 0.2], 0.055, coat, null, 7)); parts.push(blob([s * 0.125, 0.345, 0.225], 0.03, [0.06, 0.05, 0.03], null, 6)); parts.push(blob([s * 0.2, 0.06, 0.2], [0.05, 0.035, 0.09], coat, [0, s * 0.5, 0], 6)); }
  body.add(mesh(parts, 'hide'));
  const legs = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.22, 0.12, -0.14); body.add(p); p.add(mesh([blob([s * 0.05, 0, 0.02], [0.08, 0.075, 0.15], coat, [0, s * 0.5, 0], 7), blob([s * 0.1, -0.08, 0.14], [0.045, 0.02, 0.1], dark, [0, s * 0.6, 0], 6)], 'hide')); legs.push(p); }
  body.scale.setScalar(1.5);
  return { root, body, legs, height: 0.6 };
}

// ---- crabs, scorpions, beetles and spiders ---------------------------------------------------

// A jointed leg that arches up and out from the body, then down to a point.
function archLeg(s, span, rise, drop, r, col, kind) {
  return mesh([tube([[0, 0, 0, r], [s * span * 0.45, rise, 0, r * 0.95], [s * span, rise * 0.4, 0, r * 0.7], [s * span * 1.12, -drop, 0, r * 0.12]], col, { seg: 6, up: [0, 0, 1], sub: 2 })], kind);
}
// An arm that reaches forward and ends in a two-fingered claw.
function pincer(parts, s, from, to, size, col, dark) {
  parts.push(tube([[...from, size * 0.3], [(from[0] + to[0]) / 2 + s * size * 0.5, (from[1] + to[1]) / 2 + size * 0.15, (from[2] + to[2]) / 2, size * 0.26], [...to, size * 0.3]], dark, { seg: 6, up: [0, 1, 0], sub: 2 }));
  parts.push(blob([to[0], to[1], to[2] + size * 0.35], [size * 0.42, size * 0.34, size * 0.6], col, null, 8));
  for (const k of [-1, 1]) parts.push(tube([[to[0] + k * size * 0.2, to[1], to[2] + size * 0.6, size * 0.2, size * 0.24], [to[0] + k * size * 0.3, to[1], to[2] + size * 1.05, size * 0.13, size * 0.17], [to[0] + k * size * 0.06, to[1], to[2] + size * 1.5, size * 0.02]], col, { seg: 6, up: [0, 1, 0], sub: 2 }));
}

function crab(def) {
  const base = hexToArr(def.color), dark = mul(base, 0.6), pale = mixc(base, [0.95, 0.85, 0.7], 0.75);
  const coat = (p, n) => { let c = mixc(base, pale, sstep(0.1, -0.6, n.y)); if (hashN(Math.round(p.x * 13), Math.round(p.y * 13), Math.round(p.z * 13)) > 0.75 && n.y > 0.2) c = mul(c, 0.7); return c; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = [blob([0, 0.5, 0], [0.56, 0.2, 0.4], coat, null, 14), blob([0, 0.56, -0.04], [0.4, 0.18, 0.3], coat, null, 10)];
  for (const s of [-1, 1]) {
    parts.push(tube([[s * 0.17, 0.6, 0.33, 0.022], [s * 0.19, 0.8, 0.38, 0.018]], dark, { seg: 5, up: [0, 0, 1] }), blob([s * 0.19, 0.83, 0.38], 0.04, [0.05, 0.04, 0.04], null, 6));
    pincer(parts, s, [s * 0.4, 0.5, 0.25], [s * 0.62, 0.6, 0.52], 0.24, base, dark);
  }
  body.add(mesh(parts, 'shell'));
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set(s * 0.45, 0.45, 0.1 - i * 0.22); p.rotation.y = -s * (i - 1) * 0.35; body.add(p); p.add(archLeg(s, 0.42, 0.16, 0.45, 0.05, dark, 'shell')); legs.push(p); }
  return { root, body, legs, height: 1.0 };
}

function scorpion(def) {
  const base = hexToArr(def.color), dark = mul(base, 0.55), pale = mixc(base, [0.95, 0.85, 0.6], 0.5);
  const coat = (p, n) => mixc(mixc(base, dark, sstep(0.3, 0.95, n.y) * 0.5), pale, sstep(-0.1, -0.7, n.y));
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const seg = [];
  for (let i = 0; i <= 7; i++) { const z = 0.75 - i * 0.2, w = 0.32 + Math.sin((i / 7) * 3.1) * 0.14; seg.push([0, 0.45, z, w * (i % 2 ? 1 : 0.94), 0.17 + Math.sin((i / 7) * 3.1) * 0.05]); }
  const parts = [tube([[0, 0.45, 0.85, 0.05], ...seg, [0, 0.45, -0.75, 0.05]], coat, { seg: 12, sub: 2 })];
  // tail: bead after bead, curling up over the back to the sting
  const tail = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2.5; tail.push([0, 0.5 + Math.sin(a) * 0.95 + (1 - Math.cos(a)) * 0.2, -0.7 - Math.sin(a * 0.9) * 0.45 + (1 - Math.cos(a)) * 0.42, i % 2 ? 0.135 : 0.1]); }
  parts.push(tube(tail, coat, { seg: 8, up: [1, 0, 0], sub: 2 }));
  const e = tail[10]; parts.push(blob([0, e[1] - 0.02, e[2] + 0.1], [0.14, 0.14, 0.17], dark, null, 8), tube([[0, e[1] - 0.05, e[2] + 0.2, 0.06], [0, e[1] - 0.22, e[2] + 0.36, 0.008]], [0.08, 0.06, 0.05], { seg: 5, up: [1, 0, 0] }));
  for (const s of [-1, 1]) { pincer(parts, s, [s * 0.28, 0.45, 0.7], [s * 0.6, 0.5, 1.1], 0.34, base, dark); parts.push(blob([s * 0.1, 0.6, 0.72], 0.03, [0.04, 0.04, 0.04], null, 5)); }
  body.add(mesh(parts, 'shell'));
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(s * 0.36, 0.42, 0.45 - i * 0.3); p.rotation.y = -s * (i - 1.5) * 0.3; body.add(p); p.add(archLeg(s, 0.5, 0.22, 0.42, 0.05, dark, 'shell')); legs.push(p); }
  return { root, body, legs, height: 1.7 };
}

function bug(def) {
  const spider = /spider|brood/i.test(def.name), base = hexToArr(def.color), dark = mul(base, 0.5), kind = spider ? 'fur' : 'shell';
  const coat = (p, n) => { let c = mixc(base, dark, sstep(0.1, -0.7, n.y)); if (!spider && Math.abs(p.x) < 0.012) c = dark; if (spider && hashN(Math.round(p.x * 9), 3, Math.round(p.z * 9)) > 0.8 && n.y > 0.3) c = mixc(c, [0.7, 0.2, 0.15], 0.5); return c; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const y = spider ? 0.62 : 0.4;
  const parts = [blob([0, y + (spider ? 0.08 : 0.05), -0.25], spider ? [0.5, 0.42, 0.6] : [0.62, 0.42, 0.8], coat, null, 14), blob([0, y, 0.55], spider ? [0.32, 0.24, 0.36] : [0.36, 0.25, 0.3], (p, n) => mul(coat(p, n), 0.8), null, 10)];
  if (!spider) { parts.push(blob([0, y - 0.02, 0.85], [0.2, 0.15, 0.18], dark, null, 8)); for (let i = 0; i < 5; i++) parts.push(tube([[0, y + 0.4, -0.75 + i * 0.26, 0.05], [0, y + 0.72 - Math.abs(i - 2) * 0.06, -0.8 + i * 0.26, 0.006]], mixc(base, [0.6, 0.7, 0.3], 0.5), { seg: 5, up: [0, 0, 1], sub: 1 })); }
  for (const s of [-1, 1]) {
    const hz = spider ? 0.86 : 1.0;
    parts.push(tube([[s * 0.1, y - 0.04, hz - 0.08, 0.04], [s * 0.16, y - 0.1, hz + 0.16, 0.03], [s * 0.05, y - 0.16, hz + 0.3, 0.006]], [0.08, 0.06, 0.06], { seg: 5, up: [0, 1, 0], sub: 2 }));
    for (let k = 0; k < (spider ? 3 : 1); k++) parts.push(blob([s * (0.08 + k * 0.07), y + 0.12 - k * 0.03, hz - 0.08 - k * 0.07], 0.035 - k * 0.006, spider ? [1.6, 0.25, 0.15] : [0.04, 0.04, 0.04], null, 5));
    if (!spider) parts.push(tube([[s * 0.1, y + 0.08, 0.95, 0.018], [s * 0.3, y + 0.3, 1.3, 0.012], [s * 0.45, y + 0.2, 1.6, 0.004]], dark, { seg: 4, up: [0, 1, 0], sub: 2 }));
  }
  body.add(mesh(parts, kind));
  const legs = [], nLeg = spider ? 4 : 3;
  for (const s of [-1, 1]) for (let i = 0; i < nLeg; i++) { const p = new THREE.Group(); p.position.set(s * (spider ? 0.26 : 0.4), y - 0.05, 0.6 - i * (spider ? 0.2 : 0.36)); p.rotation.y = -s * (i - (nLeg - 1) / 2) * (spider ? 0.5 : 0.35); body.add(p); p.add(archLeg(s, spider ? 0.95 : 0.5, spider ? 0.55 : 0.12, y - 0.05, spider ? 0.055 : 0.05, dark, kind)); legs.push(p); }
  return { root, body, legs, height: spider ? 1.3 : 1.2 };
}

// ---- trolls ----------------------------------------------------------------------------------

function troll(def) {
  const base = hexToArr(def.color), dark = mul(base, 0.6), pale = mixc(base, [0.8, 0.78, 0.6], 0.5);
  const coat = (p, n) => { let c = mixc(mixc(base, dark, sstep(0.3, 0.95, n.y) * 0.5), pale, sstep(0.2, 0.9, n.z) * sstep(2.6, 1.6, p.y) * 0.7); if (hashN(Math.round(p.x * 6), Math.round(p.y * 6), Math.round(p.z * 6)) > 0.8) c = mul(c, 0.8); return c; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = [tube([[0, 1.0, -0.05, 0.2, 0.15], [0, 1.2, -0.05, 0.6, 0.45], [0, 1.7, 0.08, 0.82, 0.68], [0, 2.3, 0.12, 0.8, 0.6], [0, 2.9, 0.2, 0.92, 0.5], [0, 3.2, 0.28, 0.5, 0.36], [0, 3.35, 0.32, 0.2, 0.16]], coat, { seg: 14, up: [0, 0, 1] })];
  // heavy head set low between the shoulders: brow, jaw, big nose, tusks and ears
  parts.push(blob([0, 3.45, 0.5], [0.36, 0.36, 0.4], coat, null, 12), blob([0, 3.27, 0.62], [0.3, 0.2, 0.32], coat, null, 10), blob([0, 3.56, 0.76], [0.3, 0.09, 0.14], dark, null, 8), blob([0, 3.4, 0.92], [0.1, 0.14, 0.12], mixc(base, [0.6, 0.4, 0.35], 0.3), null, 8));
  for (const s of [-1, 1]) {
    parts.push(blob([s * 0.15, 3.5, 0.84], 0.045, [2.6, 1.3, 0.2], null, 6));
    parts.push(tube([[s * 0.16, 3.2, 0.86, 0.04], [s * 0.2, 3.36, 0.92, 0.006]], [0.9, 0.86, 0.7], { seg: 5, up: [1, 0, 0] }));
    parts.push(tube([[s * 0.33, 3.5, 0.45, 0.07, 0.03], [s * 0.52, 3.62, 0.4, 0.06, 0.025], [s * 0.7, 3.8, 0.34, 0.006]], dark, { seg: 6, up: [0, 0, 1], sub: 2 }));
  }
  body.add(mesh(parts, 'hide'));
  const legs = [], knees = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.42, 1.3, 0); body.add(p);
    p.add(mesh([tube([[0, 0.15, 0, 0.3], [0, -0.25, 0.04, 0.34, 0.36], [0, -0.68, 0.02, 0.24], [0, -0.72, 0.02, 0.1]], coat, { seg: 9 })], 'hide'));
    const k = new THREE.Group(); k.position.set(0, -0.68, 0.02); p.add(k); k.userData.fold = 0.8;
    k.add(mesh([tube([[0, 0.03, 0, 0.22], [0, -0.3, -0.02, 0.2], [0, -0.52, 0, 0.17], [0, -0.56, 0, 0.08]], coat, { seg: 9 }), blob([0, -0.54, 0.14], [0.22, 0.09, 0.34], dark, null, 8)], 'hide'));
    legs.push(p); knees.push(k);
  }
  for (const s of [-1, 1]) {
    // long arms that hang past the knees and swing with the stride
    const p = new THREE.Group(); p.position.set(s * 0.95, 2.85, 0.2); body.add(p);
    p.add(mesh([tube([[-s * 0.1, 0.05, 0, 0.26], [s * 0.08, -0.4, 0, 0.27], [s * 0.12, -0.95, 0.05, 0.19], [s * 0.1, -1.6, 0.22, 0.17], [s * 0.1, -1.72, 0.25, 0.1]], coat, { seg: 9 }), blob([s * 0.1, -1.85, 0.27], [0.2, 0.22, 0.22], dark, null, 8)], 'hide'));
    legs.push(p); knees.push(null);
  }
  return { root, body, legs, knees, height: 4, pace: 0.6 };
}

const cache = new Map();
// Returns a fresh model for the looks this file knows, or null (the caller then builds its own).
export function realAnimal(def) {
  let make = null;
  if (QUADS[def.look]) make = () => quadruped(def.look, def.color);
  else if (def.look === 'bird') make = () => bird(def);
  else if (def.look === 'seal') make = () => seal(def);
  else if (def.look === 'toad') make = () => toad(def);
  else if (def.look === 'crab') make = () => crab(def);
  else if (def.look === 'scorpion') make = () => scorpion(def);
  else if (def.look === 'beetle') make = () => bug(def);
  else if (def.look === 'troll') make = () => troll(def);
  if (!make) return null;
  const key = def.look + def.color + def.name;
  if (!cache.has(key)) cache.set(key, make());
  // Each animal gets its own joints but shares the meshes' geometry and materials.
  const src = cache.get(key), root = src.root.clone(true);
  const body = root.children[0];
  const find = (orig) => { const path = []; for (let o = orig; o !== src.root; o = o.parent) path.unshift(o.parent.children.indexOf(o)); return path.reduce((o, i) => o.children[i], root); };
  const m = { root, body, legs: src.legs.map(find), height: src.height, graze: src.graze || 0, pace: src.pace || 1, seed: Math.random() * 100 };
  if (src.knees) m.knees = src.knees.map((k) => k && find(k));
  if (src.head) m.head = find(src.head);
  if (src.tail) m.tail = find(src.tail);
  if (src.wings) root.userData.wings = src.wings.map((w) => ({ g: find(w.g), s: w.s }));
  if (src.float) root.userData.float = body;
  if (def.look === 'dragon' && (def.boss || def.level > 80)) { const l = new THREE.PointLight(0xff7a2a, 10, 18, 2); l.position.set(0, 3, 2.6); root.add(l); }
  if (def.scale) root.scale.setScalar(def.scale);
  m.height *= def.scale || 1;
  return m;
}
