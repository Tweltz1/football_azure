import * as THREE from 'three';
import { mat, petalsGeometry, leafClumpGeometry } from './models.js';
import { mulberry32 } from '../world/noise.js';
import { height } from '../world/heightfield.js';
import { surface, rockGeometry } from '../world/surfaces.js';
import { styleAt } from '../data/towns.js';
import { CASTLES } from './castles.js';
import { makeSmoke } from '../world/fire.js';
let smokeN = 0;

function roofGeo(w, d, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - 0.4, 0); s.lineTo(0, h); s.lineTo(w / 2 + 0.4, 0); s.lineTo(-w / 2 - 0.4, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false });
  g.translate(0, 0, -(d + 0.8) / 2);
  return g;
}
const shadowAll = (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
const M = (geo, c, p = [0, 0, 0], opts) => { const m = new THREE.Mesh(geo, mat(c, opts)); m.position.set(...p); return m; };
export const lampMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 0.15, roughness: 0.4 });
export const windowMat = new THREE.MeshStandardMaterial({ color: 0x2b3640, emissive: 0xffb45e, emissiveIntensity: 0, roughness: 0.2 });

const FLOWER = [0xc83a4a, 0xe8c040, 0xe8e0f0, 0x9a5ac8];
// How each town builds (see data/towns.js): wall, roof and trim colours and the shape of the roof.
const HOUSE = {
  logs: {},
  timber: { wall: 0xe6dcc4, roof: 0x8a3a2a, trim: 0x3a281b, shutter: 0x5a3a22, frame: 0x3a281b, logs: false, pitch: 0.95 },
  stone: { wall: 0x8a857c, roof: 0x3a3f46, trim: 0x6a665e, shutter: 0x4a3a2a, logs: false, stone: true, pitch: 0.55, flowers: false, h: 2.9 },
  white: { wall: 0xeeeae0, roof: 0xb8623a, trim: 0xf4f0e8, shutter: 0x2a5a8a, door: 0x2a5a8a, logs: false, pitch: 0.6, plaster: true },
  stilt: { wall: 0x6a5a3a, roof: 0x8a7a48, trim: 0x4a3a22, shutter: 0x3a4a2a, logs: false, reeds: true, stilts: 1.7, pitch: 1.1, flowers: false, thatch: true },
  adobe: { wall: 0xc89a6a, roof: 0xb88a5a, trim: 0x8a5a3a, shutter: 0x6a3a22, logs: false, flat: true, flowers: false, plaster: true },
  lodge: { wall: 0x6a4a32, roof: 0xe8eef2, trim: 0xd8d0c0, shutter: 0x5a3a22, pitch: 1.05, flowers: false, snow: true },
  canopy: { wall: 0x7a5a36, roof: 0x5a7a2a, trim: 0x4a3a22, shutter: 0x2a6a5a, logs: false, reeds: true, stilts: 2.0, pitch: 1.15, flowers: false, thatch: true },
  basalt: { wall: 0x3e3a37, roof: 0x2a2624, trim: 0x7a3a1a, shutter: 0x2a2220, logs: false, stone: true, pitch: 0.5, flowers: false },
};
function house({ w = 6, d = 8, h = 3.2, wall, roof, trim, sign = null, shutter, style = 'logs', flowers } = {}) {
  const S = HOUSE[style] || HOUSE.logs;
  wall = wall ?? S.wall ?? 0x6b4a32; roof = roof ?? S.roof ?? 0x3d3936; trim = S.trim ?? trim ?? 0xe9dfc8; shutter = S.shutter ?? shutter ?? 0x3a5a4a;
  if (S.h && h === 3.2) h = S.h;
  const logs = S.logs ?? true, pitch = S.pitch ?? 0.75; flowers = flowers ?? S.flowers ?? true;
  const g = new THREE.Group(), lift = S.stilts || 0, root = new THREE.Group(); root.position.y = lift; g.add(root);
  const wallOpts = S.stone ? { kind: 'stone' } : S.plaster ? { kind: 'stone', rough: 0.95 } : undefined;
  if (lift) {
    // posts down into the mud, a deck round the door and a plank ramp to the ground
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]]) g.add(M(new THREE.CylinderGeometry(0.16, 0.2, lift + 1.4, 6), 0x3a2a1a, [x, lift / 2 - 0.5, z]));
    g.add(M(new THREE.BoxGeometry(w + 1.2, 0.18, d + 2.6), 0x5a4a30, [0, lift + 0.32, 0.9]));
    const ramp = M(new THREE.BoxGeometry(1.4, 0.12, 3.6), 0x5a4a30, [0, lift / 2 + 0.2, d / 2 + 3.6]); ramp.rotation.x = Math.atan2(lift, 3.4); g.add(ramp);
  } else root.add(M(new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4), 0x6f6a62, [0, 0.05, 0], { kind: 'stone' }));
  root.add(M(new THREE.BoxGeometry(w, h, d), wall, [0, h / 2 + 0.4, 0], wallOpts));
  if (logs) for (let y = 0.8; y < h + 0.2; y += 0.42) root.add(M(new THREE.BoxGeometry(w + 0.12, 0.08, d + 0.12), 0x4e3523, [0, y, 0]));
  if (S.frame) {
    // timber framing: sill, mid rail, wall plate, studs and a brace in each bay
    for (const y of [0.5, 0.4 + h * 0.52, h + 0.32]) root.add(M(new THREE.BoxGeometry(w + 0.1, 0.18, d + 0.1), S.frame, [0, y, 0]));
    for (const [len, ax] of [[w, 'x'], [d, 'z']]) for (const side of [-1, 1]) {
      const n = Math.round(len / 1.6);
      for (let i = 1; i < n; i++) { const t = -len / 2 + (i / n) * len; if (ax === 'x' && side > 0 && Math.abs(t) < 1.0) continue; root.add(M(new THREE.BoxGeometry(ax === 'x' ? 0.16 : 0.1, h, ax === 'x' ? 0.1 : 0.16), S.frame, ax === 'x' ? [t, h / 2 + 0.4, side * (d / 2 + 0.03)] : [side * (w / 2 + 0.03), h / 2 + 0.4, t])); }
      for (const e of [-1, 1]) { const br = M(new THREE.BoxGeometry(ax === 'x' ? 0.14 : 0.1, h * 0.6, ax === 'x' ? 0.1 : 0.14), S.frame, ax === 'x' ? [e * (len / 2 - 0.55), 0.4 + h * 0.26, side * (d / 2 + 0.035)] : [side * (w / 2 + 0.035), 0.4 + h * 0.26, e * (len / 2 - 0.55)]); if (ax === 'x') br.rotation.z = e * 0.55; else br.rotation.x = -e * 0.55; root.add(br); }
    }
  }
  if (S.stone) {
    // quoins: big dressed stones up the corners, and a darker plinth
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) for (let y = 0.6, i = 0; y < h + 0.2; y += 0.5, i++) root.add(M(new THREE.BoxGeometry(i % 2 ? 0.5 : 0.8, 0.46, i % 2 ? 0.8 : 0.5), 0x9a958a, [x, y, z], { kind: 'stone' }));
    root.add(M(new THREE.BoxGeometry(w + 0.16, 0.5, d + 0.16), S.trim, [0, 0.65, 0], { kind: 'stone' }));
  }
  if (S.reeds) for (let i = 0; i < 2; i++) root.add(M(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), 0x8a7a48, [0, 1.3 + i * 1.2, 0]));
  if (S.flat) {
    // flat roof behind a parapet, with the ends of the roof beams sticking out under it
    root.add(M(new THREE.BoxGeometry(w + 0.3, 0.6, d + 0.3), wall, [0, h + 0.7, 0], wallOpts));
    root.add(M(new THREE.BoxGeometry(w - 0.5, 0.1, d - 0.5), 0x9a7a52, [0, h + 0.75, 0]));
    for (let x = -w / 2 + 0.7; x < w / 2; x += 1.1) for (const z of [-1, 1]) root.add(M(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6).rotateX(Math.PI / 2), 0x5a3a22, [x, h + 0.15, z * (d / 2 + 0.3)]));
    // an awning over the door on two poles
    root.add(M(new THREE.BoxGeometry(2.8, 0.06, 1.8), [0xc8623a, 0x3a6a8a, 0xd8c8a0][Math.abs(Math.round(w * 7 + d)) % 3], [0, 2.75, d / 2 + 0.95], { rough: 0.9 }));
    for (const sx of [-1.3, 1.3]) root.add(M(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), 0x5a3a22, [sx, 1.6, d / 2 + 1.8]));
    // clay water jars by the door
    for (const sx of [-1, 1]) root.add(M(new THREE.SphereGeometry(0.32, 8, 6), 0xa8623a, [sx * 1.5, 0.65, d / 2 + 0.45], { rough: 0.9 }));
  } else {
    const rg = roofGeo(w, d, h * pitch), rm = M(rg, roof, [0, h + 0.4, 0], { rough: S.thatch ? 1 : 0.7, kind: 'roof' }); root.add(rm);
    if (S.thatch) rm.scale.set(1.12, 1.0, 1.08);
    root.add(M(roofGeo(w - 0.9, d - 0.1, h * pitch * 0.93 - 0.3), trim, [0, h + 0.4, 0]));
    if (!S.thatch) root.add(M(new THREE.BoxGeometry(0.7, 2.2, 0.7), S.stone ? 0x6a665e : 0x7b746b, [w * 0.25, h + 1.6, -d * 0.2], { kind: 'stone' }));
    if (!S.thatch) root.add(M(new THREE.BoxGeometry(0.9, 0.25, 0.9), 0x5a544c, [w * 0.25, h + 2.8, -d * 0.2]));
    // Two homes in three have the fire lit.
    if (!S.thatch && smokeN++ % 3) { const sm = makeSmoke(); sm.position.set(w * 0.25, h + 2.9, -d * 0.2); root.add(sm); }
  }
  root.add(M(new THREE.BoxGeometry(1.1, 2, 0.1), S.door ?? 0x3a281b, [0, 1.4, d / 2 + 0.03]));
  // Door with frame, step and a lantern.
  root.add(M(new THREE.BoxGeometry(1.5, 2.35, 0.12), trim, [0, 1.55, d / 2 + 0.01]));
  if (!lift) root.add(M(new THREE.BoxGeometry(1.6, 0.25, 0.9), 0x7b746b, [0, 0.5, d / 2 + 0.55]));
  { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lampMat); l.position.set(0.95, 2.45, d / 2 + 0.2); root.add(l); }
  // Windows: glass, frame, shutters and a flower box under each front window.
  const win = (x, y, z, ry) => {
    const wg = new THREE.Group(); wg.position.set(x, y, z); wg.rotation.y = ry;
    const small = S.stone || S.flat;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(small ? 0.7 : 1.0, small ? 0.7 : 0.9, 0.1), windowMat); wg.add(glass);
    wg.add(M(new THREE.BoxGeometry(small ? 0.9 : 1.2, 0.1, 0.16), trim, [0, small ? 0.4 : 0.5, 0])); wg.add(M(new THREE.BoxGeometry(small ? 0.95 : 1.25, 0.12, 0.22), trim, [0, small ? -0.4 : -0.5, 0.03]));
    if (!S.flat) wg.add(M(new THREE.BoxGeometry(0.08, small ? 0.7 : 0.9, 0.14), trim, [0, 0, 0.02]));
    if (!S.flat) for (const sx of [-1, 1]) wg.add(M(new THREE.BoxGeometry(small ? 0.36 : 0.45, small ? 0.75 : 0.95, 0.06), shutter, [sx * (small ? 0.56 : 0.75), 0, 0.06]));
    if (flowers) {
      wg.add(M(new THREE.BoxGeometry(1.1, 0.22, 0.3), S.plaster ? 0x2a5a8a : 0x6a4a2a, [0, -0.68, 0.18]));
      for (let i = 0; i < 5; i++) {
        const fx = -0.4 + i * 0.2, fy = -0.47 + (i % 2) * 0.05;
        const lf = M(leafClumpGeometry(), 0x3f7230, [fx, -0.56, 0.18]); lf.scale.setScalar(0.8); lf.rotation.y = i; wg.add(lf);
        const fl = M(petalsGeometry(), S.plaster ? [0xc8283a, 0xe83a5a][i % 2] : FLOWER[(i + Math.round(x * 3)) % FLOWER.length], [fx, fy, 0.2]); fl.scale.setScalar(1.5); fl.rotation.set(0.5, i, 0); wg.add(fl);
      }
    }
    root.add(wg);
  };
  for (const sx of [-1, 1]) { win(sx * (w / 2 + 0.04), 2.1, 0, sx * Math.PI / 2); win(sx * w * 0.3, 2.1, d / 2 + 0.04, 0); }
  win(0, 2.1, -d / 2 - 0.04, Math.PI);
  // Corner posts and an eave beam give the walls some depth.
  if (logs || S.reeds) for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) root.add(M(new THREE.BoxGeometry(0.32, h, 0.32), 0x4e3523, [x, h / 2 + 0.4, z]));
  if (sign) {
    root.add(M(new THREE.BoxGeometry(0.08, 0.08, 1.2), 0x3a2a1a, [w * 0.3, 3.0, d / 2 + 0.6]));
    root.add(M(new THREE.BoxGeometry(0.9, 0.6, 0.06), sign, [w * 0.3, 2.6, d / 2 + 1.1]));
  }
  shadowAll(g);
  return { group: g, w: w + 0.6, d: d + 0.6 + (lift ? 2 : 0) };
}

// Faceted block: a box with its corners and edges pulled in, flat shaded.
const lumpCache = new Map();
function lumpGeo(w, h, d) {
  const key = `${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`;
  if (lumpCache.has(key)) return lumpCache.get(key);
  let g = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const len = Math.hypot(x / (w / 2), y / (h / 2), z / (d / 2)) || 1;
    const s2 = 1 + (1 / len - 1) * 0.3;
    P.setXYZ(i, x * s2, y * s2, z * s2);
  }
  g = g.toNonIndexed(); g.computeVertexNormals();
  lumpCache.set(key, g);
  return g;
}

export function buildingModel(b) {
  switch (b.type) {
    case 'cabin': { const style = b.style || styleAt(b.x, b.z).house, own = style === 'logs';
      return house({ style, wall: own ? b.wall : undefined, roof: own || style === 'timber' ? b.roof : undefined, shutter: [0x3a5a4a, 0x7a3a2a, 0x2e4a6a, 0x5a4a2a][Math.abs(Math.round(b.x + b.z)) % 4] }); }
    case 'inn': { const style = b.style || styleAt(b.x, b.z).house, own = style === 'logs';
      return b.small ? house({ style, w: 8, d: 9, h: 4, wall: own ? 0x6a4a30 : undefined, roof: own ? 0x4a2a22 : undefined, sign: 0xc8a040 }) : house({ style, w: 10, d: 12, h: 4.4, wall: own ? 0x7a5236 : undefined, roof: own ? 0x5b2b25 : undefined, sign: 0xc8a040 }); }
    case 'shop': { const style = b.style || styleAt(b.x, b.z).house, own = style === 'logs';
      return house({ style, w: 6, d: 7, wall: own ? 0x8a6a42 : undefined, roof: own ? 0x3a5a3a : undefined, sign: 0x4a8a4a }); }
    case 'smithy': {
      const g = new THREE.Group();
      g.add(M(new THREE.BoxGeometry(9, 0.6, 7), 0x6f6a62, [0, 0, 0]));
      for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) g.add(M(new THREE.BoxGeometry(0.4, 4, 0.4), 0x4e3523, [x, 2, z]));
      g.add(M(roofGeo(9, 7, 2.2), 0x4a4440, [0, 4, 0]));
      g.add(M(new THREE.BoxGeometry(9, 3, 0.3), 0x6a625a, [0, 1.8, -3.4]));
      shadowAll(g); return { group: g, w: 9, d: 7, open: true };
    }
    case 'castle': {
      if (CASTLES[b.style]) return CASTLES[b.style]();
      // A stone keep: four round towers, a gatehouse, battlements all round, banners and flags.
      const g = new THREE.Group(), W = 24, D = 20, H = 10, ST = { kind: 'stone' }, C1 = 0x8f8a80, C2 = 0x7a756c, C3 = 0x69655d;
      const cloth = (w, h, c, p, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide })); m.position.set(...p); m.rotation.y = ry; g.add(m); return m; };
      g.add(M(new THREE.BoxGeometry(W + 1.2, 1.2, D + 1.2), C3, [0, 0.3, 0], ST));
      g.add(M(new THREE.BoxGeometry(W, H, D), C1, [0, H / 2 + 0.6, 0], ST));
      for (let y = 2.2; y < H; y += 1.9) g.add(M(new THREE.BoxGeometry(W + 0.14, 0.14, D + 0.14), C2, [0, y, 0], ST));
      g.add(M(new THREE.BoxGeometry(W + 0.8, 0.5, D + 0.8), C2, [0, H + 0.6, 0], ST));
      // battlements along the wall tops
      for (let x = -W / 2 + 0.6; x <= W / 2 - 0.4; x += 1.6) for (const z of [-D / 2 - 0.1, D / 2 + 0.1]) g.add(M(new THREE.BoxGeometry(0.9, 1.0, 0.6), C1, [x, H + 1.35, z], ST));
      for (let z = -D / 2 + 0.6; z <= D / 2 - 0.4; z += 1.6) for (const x of [-W / 2 - 0.1, W / 2 + 0.1]) g.add(M(new THREE.BoxGeometry(0.6, 1.0, 0.9), C1, [x, H + 1.35, z], ST));
      // an inner tower rising from the roof
      g.add(M(new THREE.BoxGeometry(9, 5, 8), C1, [0, H + 3.1, -3], ST)); g.add(M(new THREE.BoxGeometry(9.6, 0.4, 8.6), C2, [0, H + 5.7, -3], ST));
      for (let x = -4; x <= 4.1; x += 1.6) for (const z of [-7.1, 1.1]) g.add(M(new THREE.BoxGeometry(0.9, 0.9, 0.5), C1, [x, H + 6.3, z], ST));
      for (let z = -6.2; z <= 0.5; z += 1.6) for (const x of [-4.6, 4.6]) g.add(M(new THREE.BoxGeometry(0.5, 0.9, 0.9), C1, [x, H + 6.3, z], ST));
      // corner towers: two with slate caps, two open with battlements
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
        const x = sx * W / 2, z = sz * D / 2, th = sz < 0 ? 16 : 13.5;
        g.add(M(new THREE.CylinderGeometry(3.1, 3.4, th, 16), C1, [x, th / 2 + 0.3, z], ST)); g.add(M(new THREE.CylinderGeometry(3.6, 3.1, 0.7, 16), C2, [x, th + 0.5, z], ST));
        for (let y = 3; y < th - 1; y += 3.2) g.add(M(new THREE.CylinderGeometry(3.22, 3.26, 0.16, 16), C2, [x, y, z], ST));
        if (sz < 0) { g.add(M(new THREE.ConeGeometry(3.9, 5.2, 16), 0x3a4654, [x, th + 3.4, z], { rough: 0.6, kind: 'roof' })); g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), 0x3a2a1a, [x, th + 7.2, z])); cloth(1.6, 0.9, i ? 0xa8262a : 0x2a4a8a, [x + 0.8, th + 8.0, z]); }
        else for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const m = M(new THREE.BoxGeometry(1.0, 1.0, 0.6), C1, [x + Math.sin(a) * 3.3, th + 1.35, z + Math.cos(a) * 3.3], ST); m.rotation.y = a; g.add(m); }
        // arrow slits and a lit window
        for (const a of [sx * 0.9, sx * 2.2]) { const m = M(new THREE.BoxGeometry(0.22, 1.3, 0.2), 0x14120f, [x + Math.sin(a) * 3.2, th * 0.55, z + Math.cos(a) * 3.2 * sz]); m.rotation.y = a * sz; g.add(m); }
      });
      // gatehouse with a deep arch, a raised portcullis and the door (the way in is a door placed in front of this)
      g.add(M(new THREE.BoxGeometry(8, 8.6, 3.2), C1, [0, 4.9, D / 2 + 1.4], ST)); g.add(M(new THREE.BoxGeometry(8.6, 0.4, 3.8), C2, [0, 9.3, D / 2 + 1.4], ST));
      for (let x = -3.6; x <= 3.7; x += 1.8) g.add(M(new THREE.BoxGeometry(0.9, 0.9, 0.6), C1, [x, 9.95, D / 2 + 3.0], ST));
      g.add(M(new THREE.BoxGeometry(3.6, 4.2, 0.4), 0x100e0c, [0, 2.7, D / 2 + 2.85])); { const arch = M(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 16, 1, false, 0, Math.PI), 0x100e0c, [0, 4.8, D / 2 + 2.85]); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(arch); }
      for (let x = -1.5; x <= 1.51; x += 0.5) g.add(M(new THREE.BoxGeometry(0.09, 1.5, 0.09), 0x2a2a2e, [x, 5.6, D / 2 + 3.05], { metal: 0.6, rough: 0.5 }));
      for (const y of [5.2, 5.9]) g.add(M(new THREE.BoxGeometry(3.3, 0.09, 0.09), 0x2a2a2e, [0, y, D / 2 + 3.05], { metal: 0.6, rough: 0.5 }));
      g.add(M(new THREE.BoxGeometry(5.4, 0.3, 2.2), C3, [0, 0.75, D / 2 + 3.8], ST));
      for (const sx of [-1, 1]) {
        cloth(1.5, 5.2, sx < 0 ? 0xa8262a : 0x2a4a8a, [sx * 2.9, 5.6, D / 2 + 3.06]); cloth(1.5, 0.3, 0xe2b23c, [sx * 2.9, 3.3, D / 2 + 3.07]);
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.3), lampMat); l.position.set(sx * 2.0, 3.2, D / 2 + 3.2); g.add(l);
        // lit windows high on the front and sides
        for (const [x, y, z, ry] of [[sx * 7.5, 6.5, D / 2 + 0.04, 0], [sx * 7.5, 3.4, D / 2 + 0.04, 0], [sx * (W / 2 + 0.04), 6.5, 3, sx * Math.PI / 2], [sx * (W / 2 + 0.04), 6.5, -4, sx * Math.PI / 2]]) {
          const wg = new THREE.Group(); wg.position.set(x, y, z); wg.rotation.y = ry; wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.1), windowMat)); wg.add(M(new THREE.BoxGeometry(1.2, 0.16, 0.2), C3, [0, -0.95, 0.04], ST)); wg.add(M(new THREE.BoxGeometry(0.07, 1.7, 0.14), C3, [0, 0, 0.02], ST)); g.add(wg);
        }
      }
      g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 4, 5), 0x3a2a1a, [0, H + 8, -3])); cloth(2.4, 1.3, 0xe2b23c, [1.2, H + 9.2, -3]);
      shadowAll(g);
      return { group: g, w: W + 6.4, d: D + 6.4 };
    }
    case 'chapel': {
      const r = house({ w: 7, d: 12, h: 4.6, wall: 0xd6cfc0, roof: 0x4a3f3a, logs: false });
      r.group.add(M(new THREE.BoxGeometry(2.6, 9, 2.6), 0xd6cfc0, [0, 4.9, 6.2]));
      const sp = M(new THREE.ConeGeometry(2.1, 6, 4), 0x4a3f3a, [0, 12.4, 6.2], { rough: 0.6 }); sp.rotation.y = Math.PI / 4; r.group.add(sp);
      shadowAll(r.group); return { group: r.group, w: 7.6, d: 15 };
    }
    case 'mill': {
      const g = new THREE.Group();
      g.add(M(new THREE.CylinderGeometry(3.2, 4, 9, 8), 0xd8d0c0, [0, 4.5, 0]));
      g.add(M(new THREE.ConeGeometry(4, 3.5, 8), 0x5b2b25, [0, 10.7, 0]));
      const sails = new THREE.Group(); sails.position.set(0, 8.5, 4.2);
      for (let i = 0; i < 4; i++) { const s = M(new THREE.BoxGeometry(1.4, 7, 0.1), 0xe8e0cf, [0, 3.6, 0]); const p = new THREE.Group(); p.rotation.z = i * Math.PI / 2; p.add(s); sails.add(p); }
      g.add(sails); g.userData.spin = sails;
      shadowAll(g); return { group: g, w: 8, d: 8 };
    }
    case 'tower': case 'lighthouse': {
      const g = new THREE.Group();
      const lh = b.type === 'lighthouse';
      g.add(M(new THREE.CylinderGeometry(2.2, 3, lh ? 16 : 12, 10), lh ? 0xf0ece0 : 0x8a8278, [0, lh ? 8 : 6, 0]));
      if (lh) for (let y = 3; y < 16; y += 5) g.add(M(new THREE.CylinderGeometry(2.6 - y * 0.03, 2.6 - y * 0.03, 1.4, 10), 0xb03a2a, [0, y, 0]));
      g.add(M(new THREE.CylinderGeometry(2.4, 2.4, 2.4, 10), lh ? 0xffe8a0 : 0x6a625a, [0, (lh ? 16 : 12) + 1.2, 0], lh ? { emissive: 1.5 } : {}));
      g.add(M(new THREE.ConeGeometry(2.8, 2.5, 10), 0x3a3a3a, [0, (lh ? 16 : 12) + 3.6, 0]));
      if (lh) { const l = new THREE.PointLight(0xffe0a0, 30, 80, 1.5); l.position.y = 17.2; g.add(l); }
      shadowAll(g); return { group: g, w: 6, d: 6 };
    }
    case 'hut': {
      const g = new THREE.Group();
      for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) g.add(M(new THREE.CylinderGeometry(0.15, 0.15, 2.4, 5), 0x4a3a2a, [x, 0.2, z]));
      g.add(M(new THREE.BoxGeometry(5, 0.3, 5), 0x5a4a34, [0, 1.3, 0]));
      g.add(M(new THREE.BoxGeometry(4.2, 2.4, 4.2), 0x6a5a3a, [0, 2.6, 0]));
      g.add(M(new THREE.ConeGeometry(3.8, 2.6, 4), 0x8a8a4a, [0, 5.1, 0])).rotation.y = Math.PI / 4;
      shadowAll(g); return { group: g, w: 5, d: 5 };
    }
    case 'burrow': {
      // A Brambling home: a turf mound with a round door, one lit window and a crooked chimney.
      const g = new THREE.Group(), k = b.big ? 1.45 : 1;
      const mound = M(new THREE.SphereGeometry(3.3 * k, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), b.color || 0x4f6a2a, [0, -0.1, 0]); mound.scale.y = 0.82; g.add(mound);
      const porch = M(new THREE.CylinderGeometry(1.25 * k, 1.35 * k, 0.9, 7), 0x6f6c66, [0, 1.0 * k, 2.75 * k]); porch.rotation.x = Math.PI / 2; g.add(porch);
      const door = M(new THREE.CylinderGeometry(0.95 * k, 0.95 * k, 0.16, 8), b.big ? 0x5a4a2a : 0x8a3a22, [0, 1.0 * k, 3.22 * k]); door.rotation.x = Math.PI / 2; g.add(door);
      g.add(M(new THREE.SphereGeometry(0.1, 5, 4), 0xd8b040, [0.5 * k, 1.0 * k, 3.33 * k]));
      const win = M(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 6), 0xf2c860, [1.85 * k, 1.25 * k, 2.2 * k], { emissive: 0.8 }); win.rotation.set(Math.PI / 2, 0, -0.7); g.add(win);
      const ch = M(new THREE.CylinderGeometry(0.26, 0.36, 1.7, 5), 0x6f6c66, [-1.3 * k, 2.75 * k, -0.5 * k]); ch.rotation.z = 0.18; g.add(ch);
      g.add(M(new THREE.CylinderGeometry(0.36, 0.3, 0.22, 5), 0x4a4844, [-1.45 * k, 3.6 * k, -0.5 * k]));
      for (const [x, z, s] of [[2.6, 1.6, 0.5], [-2.7, 1.2, 0.4], [-1.9, 2.3, 0.3]]) g.add(M(new THREE.DodecahedronGeometry(s, 0), 0x7a766e, [x * k, 0.2, z * k]));
      shadowAll(g); return { group: g, w: 5.6 * k, d: 5.6 * k };
    }
    case 'mushrooms': {
      // A garden patch of giant mushrooms, taller than the Bramblings who grow them.
      const g = new THREE.Group();
      for (const [x, z, h, c] of [[0, 0, 2.2, 0xb8402a], [1.3, 0.7, 1.3, 0xc8903a], [-1.1, 0.9, 1.6, 0xb8402a], [0.4, -1.3, 0.9, 0x8a5aa0]]) {
        g.add(M(new THREE.CylinderGeometry(0.13 * h, 0.2 * h, h, 6), 0xe8dcc0, [x, h / 2, z]));
        const cap = M(new THREE.SphereGeometry(0.62 * h, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), c, [x, h * 0.92, z]); cap.scale.y = 0.6; g.add(cap);
        for (const a of [0.6, 2.7, 4.6]) g.add(M(new THREE.SphereGeometry(0.09 * h, 5, 3), 0xf4ecd8, [x + Math.sin(a) * 0.36 * h, h * 0.92 + 0.27 * h, z + Math.cos(a) * 0.36 * h]));
      }
      shadowAll(g); return { group: g, w: 3, d: 3 };
    }
    case 'tent': {
      const g = new THREE.Group();
      const t = M(new THREE.ConeGeometry(2.8, 3.2, 6), b.color || 0xc8b89a, [0, 1.6, 0]); g.add(t);
      g.add(M(new THREE.BoxGeometry(1, 1.6, 0.1), 0x3a2a1a, [0, 0.8, 2.3]));
      shadowAll(g); return { group: g, w: 5, d: 5 };
    }
    case 'dock': {
      const g = new THREE.Group(); const len = b.len || 24;
      g.add(M(new THREE.BoxGeometry(3, 0.25, len), 0x8a6c4c, [0, 1.25, -len / 2]));
      for (let z = 0; z <= len; z += 4) for (const x of [-1.4, 1.4]) g.add(M(new THREE.CylinderGeometry(0.16, 0.16, 5, 6), 0x5a4330, [x, -1.1, -z]));
      shadowAll(g); return { group: g, w: 3, d: len, dock: true };
    }
    case 'fort': {
      // A dark basalt fort: coursed stone curtain walls with a walkway lip and battlements,
      // round corner towers with slate cones, and a timber gate between two buttresses.
      const g = new THREE.Group(), S = 46;
      const rnd = mulberry32(Math.round((b.x * 17 + b.z * 5) * 10) >>> 0);
      const cols = [0x3e3a37, 0x36322f, 0x45403b, 0x3a3532];
      const stone = (c) => mat(c, { rough: 0.95, kind: 'stone' });
      const wallRun = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0), run = new THREE.Group();
        run.position.set(x0, 0, z0); run.rotation.y = ang;
        // three courses of big blocks, each course staggered
        for (let c = 0; c < 3; c++) {
          let z = c % 2 ? -0.8 : 0;
          while (z < len) {
            const L = Math.min(2.2 + rnd() * 1.4, len - z); if (L < 0.3) break;
            const m = new THREE.Mesh(lumpGeo(2.2 - c * 0.12, 2.35, L + 0.08), stone(cols[Math.floor(rnd() * 4)]));
            m.position.set(0, c * 2.3 + 1.17, z + L / 2); run.add(m); z += L;
          }
        }
        const lip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, len), stone(0x2e2a28)); lip.position.set(0, 7.0, len / 2); run.add(lip);
        for (let z = 0.7; z < len - 0.5; z += 1.8) { const mr = new THREE.Mesh(lumpGeo(0.7, 1.1, 1.0), stone(cols[Math.floor(rnd() * 4)])); mr.position.set(0.95, 7.7, z); run.add(mr); }
        g.add(run);
      };
      const h = S / 2;
      wallRun(-h, -h, h, -h); wallRun(-h, -h, -h, h); wallRun(h, -h, h, h);
      wallRun(-h, h, -4.5, h); wallRun(4.5, h, h, h);
      // gate: buttresses, a lintel and a heavy plank door standing open
      for (const sx of [-4.5, 4.5]) { const bt = new THREE.Mesh(lumpGeo(2.4, 8.4, 2.8), stone(0x332f2c)); bt.position.set(sx, 4.2, h); g.add(bt); }
      const lin = new THREE.Mesh(lumpGeo(11.4, 1.4, 2.6), stone(0x302c29)); lin.position.set(0, 8.2, h); g.add(lin);
      const wood = surface('bark', 0x4a3626);
      for (const sx of [-1, 1]) { const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 6.2, 0.3), wood); door.position.set(sx * 5.4, 3.1, h + 1.9); door.rotation.y = sx * 1.3; g.add(door); }
      for (const [x, z] of [[-h, -h], [h, -h], [-h, h], [h, h]]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.5, 11, 12), stone(0x34302d)); t.position.set(x, 5.5, z); g.add(t);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.1, 0.5, 12), stone(0x2a2624)); ring.position.set(x, 11.2, z); g.add(ring);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, mr = new THREE.Mesh(lumpGeo(0.9, 1.1, 0.9), stone(cols[i % 4])); mr.position.set(x + Math.cos(a) * 3.05, 12, z + Math.sin(a) * 3.05); mr.rotation.y = -a; g.add(mr); }
        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.6, 4.2, 12), mat(0x2a2d33, { rough: 0.8 })); cone.position.set(x, 14.6, z); g.add(cone);
        for (const yy of [4, 7.5]) { const slit = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.1, 0.2), mat(0x0c0a09)); const a = Math.atan2(-z, -x) + Math.PI; slit.position.set(x + Math.cos(a) * 3.2, yy, z + Math.sin(a) * 3.2); slit.rotation.y = -a + Math.PI / 2; g.add(slit); }
      }
      shadowAll(g); return { group: g, w: 0, d: 0, walls: S };
    }
    case 'ruin': {
      // A fallen ring of old stone: broken column drums, a stretch of wall still standing,
      // toppled blocks and rubble. Named ruins are dark and fire-stained; the rest weathered sandstone.
      const g = new THREE.Group(), dark = !!b.name;
      const rnd = mulberry32(Math.round((b.x * 11 + b.z * 3) * 10) >>> 0);
      const cols = dark ? [0x3a3330, 0x2f2a27, 0x433b36] : [0xb48a5c, 0xa47c52, 0xc09a6a];
      const stone = (c) => mat(c, { rough: 0.97, kind: 'stone' });
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, x = Math.cos(a) * 9, z = Math.sin(a) * 9, drums = 1 + Math.floor(rnd() * 4);
        if (rnd() < 0.2) { // toppled: drums lying in a row
          for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 10), stone(cols[k % 3])); d.rotation.set(Math.PI / 2, 0, rnd() * 0.3); d.rotation.y = a + 1.3; d.position.set(x + Math.cos(a + 1.3) * k * 1.05, 0.5, z - Math.sin(a + 1.3) * k * 1.05); g.add(d); }
          continue;
        }
        const base = new THREE.Mesh(lumpGeo(1.6, 0.5, 1.6), stone(cols[0])); base.position.set(x, 0.25, z); g.add(base);
        for (let k = 0; k < drums; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.5 - k * 0.02, 0.52 - k * 0.02, 1.05, 10), stone(cols[(i + k) % 3])); d.position.set(x, 1.0 + k * 1.06, z); d.rotation.y = rnd() * 3; g.add(d); }
        if (drums >= 3 && rnd() < 0.5) { const cap = new THREE.Mesh(lumpGeo(1.4, 0.45, 1.4), stone(cols[1])); cap.position.set(x, 0.75 + drums * 1.06, z); cap.rotation.z = 0.1; g.add(cap); }
      }
      // a standing piece of wall with a gap where a window was
      let z = -3;
      for (const [L, hh] of [[2.0, 3.6], [1.6, 2.4], [2.2, 4.2], [1.4, 1.8]]) { const m = new THREE.Mesh(lumpGeo(0.9, hh, L), stone(cols[Math.floor(rnd() * 3)])); m.position.set(-5.5, hh / 2, z + L / 2); g.add(m); z += L; }
      for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(lumpGeo(0.4 + rnd() * 0.7, 0.25 + rnd() * 0.4, 0.4 + rnd() * 0.7), stone(cols[i % 3])); const a = rnd() * 6.28, d = 3 + rnd() * 8; r.position.set(Math.cos(a) * d, 0.15, Math.sin(a) * d); r.rotation.y = rnd() * 3; g.add(r); }
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 0.5, 10), stone(dark ? 0x2a2522 : 0xb88a5a)); floor.position.y = 0.2; g.add(floor);
      shadowAll(g); return { group: g, w: 0, d: 0 };
    }
    case 'wall': {
      // A length of low dry-stone wall: a few big faceted blocks, no two quite alike.
      const g = new THREE.Group();
      const rnd = mulberry32(Math.round((b.x * 13 + b.z * 7) * 10) >>> 0);
      const cols = [0x8c8a84, 0x7e7c78, 0x99968e, 0x858078];
      let z = -6;
      while (z < 6) {
        const L = 1.8 + rnd() * 1.6, h = 2.3 + rnd() * 0.6;
        const m = new THREE.Mesh(lumpGeo(1.35, h, Math.min(L, 6 - z) + 0.12), mat(cols[Math.floor(rnd() * cols.length)], { rough: 0.95, kind: 'stone' }));
        m.position.set((rnd() - 0.5) * 0.1, h / 2 - 0.05, z + Math.min(L, 6 - z) / 2); m.rotation.y = (rnd() - 0.5) * 0.06; g.add(m);
        if (rnd() < 0.55) { const c2 = new THREE.Mesh(lumpGeo(1.0, 0.45, 1.0 + rnd() * 0.6), mat(cols[Math.floor(rnd() * cols.length)], { rough: 0.95 })); c2.position.set(0, h + 0.1, z + L / 2); g.add(c2); }
        z += L;
      }
      shadowAll(g); return { group: g, w: 1.5, d: 12 };
    }
    case 'gatepost': {
      const g = new THREE.Group();
      const st = mat(0x8a8780, { rough: 0.95, kind: 'stone' }), cap = mat(0x6f6c66, { rough: 0.95, kind: 'stone' });
      const p1 = new THREE.Mesh(lumpGeo(2.2, 4.4, 2.2), st); p1.position.y = 2.2; g.add(p1);
      const p2 = new THREE.Mesh(lumpGeo(2.6, 0.6, 2.6), cap); p2.position.y = 4.5; g.add(p2);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 5), mat(0x4a3828)); pole.position.y = 6; g.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 2.0), mat(b.color || 0x2f5fa8)); flag.position.set(0, 6.5, 1.05); g.add(flag);
      shadowAll(g); return { group: g, w: 2.4, d: 2.4 };
    }
    case 'gatearch': {
      // The beam over a town gate, with the town's colours hanging from it. You walk under it.
      const g = new THREE.Group(), wood = mat(0x4a3828);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.5, 0.55), wood); beam.position.y = 5.1; g.add(beam);
      const top = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.25, 1.3), mat(0x6f6c66, { rough: 0.95 })); top.position.y = 5.5; g.add(top);
      for (const sx of [-2.6, 0, 2.6]) {
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.5, sx ? 1.5 : 2.1, 0.05), mat(sx ? 0xe8d8a0 : (b.color || 0x2f5fa8))); cloth.position.set(sx, 4.85 - (sx ? 0.75 : 1.05), 0); g.add(cloth);
      }
      for (const sx of [-5.5, 5.5]) { const br = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.4), wood); br.position.set(sx, 4.35, 0); br.rotation.z = sx > 0 ? -0.7 : 0.7; g.add(br); }
      shadowAll(g); return { group: g, w: 0, d: 0 };
    }
    case 'banner': {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 6), mat(0x4a3828)); pole.position.y = 2.6; g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.07), mat(0x4a3828)); arm.position.set(0.55, 4.9, 0); g.add(arm);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.9, 0.04), mat(b.color || 0x2f5fa8)); cloth.position.set(0.6, 3.9, 0); g.add(cloth);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.5, 3), mat(b.color || 0x2f5fa8)); tip.rotation.set(Math.PI, 0, 0); tip.scale.set(1.05, 1, 0.08); tip.position.set(0.6, 2.72, 0); g.add(tip);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.07, 0.22, 0.05), mat(0xe8d8a0)); band.position.set(0.6, 4.3, 0); g.add(band);
      shadowAll(g); return { group: g, w: 0.4, d: 0.4 };
    }
    case 'fence': {
      const g = new THREE.Group(), wood = surface('bark', 0x5a4632);
      if (b.stakes) {
        // a palisade of sharpened logs lashed to a rail
        for (let i = 0; i < 10; i++) { const h = 2.4 + ((i * 7) % 3) * 0.25, z = -2.7 + i * 0.6; const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, h, 7), wood); p2.position.set(0, h / 2 - 0.2, z); p2.rotation.z = ((i * 5) % 3 - 1) * 0.04; g.add(p2); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 7), wood); tip.position.set(0, h - 0.2 + 0.27, z); g.add(tip); }
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6.2, 6), wood); rail.rotation.x = Math.PI / 2; rail.position.set(0.26, 1.4, 0); g.add(rail);
        shadowAll(g); return { group: g, w: 0.6, d: 6 };
      }
      for (const z of [-3, 0, 3]) { const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 6), wood); p2.position.set(0, 0.6, z); g.add(p2); }
      for (const y of [0.45, 0.95]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 6.2, 6), wood); rail.rotation.x = Math.PI / 2; rail.position.set(0.04, y, 0); g.add(rail); }
      shadowAll(g); return { group: g, w: 0.4, d: 6 };
    }
    case 'footprints': {
      // A short run of huge bare footprints pressed into the ground, heading the way b.rot points.
      const g = new THREE.Group(), m = mat(0x1c150c, { rough: 1 });
      for (let i = 0; i < 7; i++) {
        const sx = i % 2 ? 0.5 : -0.5, z = i * 1.7 - 5;
        const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
        // sit each print on the ground under it, so the trail follows the slope
        const y = height(b.x + sx * c + z * s, b.z - sx * s + z * c) - height(b.x, b.z);
        const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.3, 8), m); sole.scale.set(1, 1, 2.1); sole.position.set(sx, y - 0.1, z); g.add(sole);
        for (let t = 0; t < 4; t++) { const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 6), m); toe.position.set(sx + (t - 1.5) * 0.15, y - 0.1, z + 0.74 + (t === 0 || t === 3 ? -0.06 : 0)); g.add(toe); }
      }
      g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
      return { group: g, w: 0, d: 0 };
    }
    case 'milestone': {
      const g = new THREE.Group();
      const st = new THREE.Mesh(rockGeometry(Math.abs(Math.round(b.x)) % 50, 2, 0.14), stoneMat()); st.scale.set(0.3, 0.6, 0.2); st.position.y = 0.42; g.add(st);
      shadowAll(g); return { group: g, w: 0.6, d: 0.6 };
    }
    case 'boulder': {
      const g = new THREE.Group(), seed = Math.abs(Math.round(b.x * 3 + b.z)) % 97;
      for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(rockGeometry(seed + k, 2, 0.3), stoneMat()); const sc = [1.0, 0.55, 0.35][k]; st.scale.set(sc, sc * 0.7, sc * 0.85); st.position.set([0, 1.1, -0.7][k], sc * 0.3, [0, 0.4, 0.9][k]); st.rotation.y = k * 2.1; g.add(st); }
      shadowAll(g); return { group: g, w: 2, d: 2 };
    }
    case 'lamp': {
      const g = new THREE.Group(), wood = surface('bark', 0x3a2c20), iron = surface('metal', 0x2e2e32, { metal: 0.4 });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.0, 7), wood); post.position.y = 1.5; g.add(post);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), iron); arm.rotation.z = Math.PI / 2; arm.position.set(0.3, 2.85, 0); g.add(arm);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 6), iron); cage.position.set(0.6, 2.6, 0); g.add(cage);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lampMat); glow.position.set(0.6, 2.6, 0); g.add(glow);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 6), iron); cap.position.set(0.6, 2.82, 0); g.add(cap);
      shadowAll(g); return { group: g, w: 0.5, d: 0.5 };
    }
    case 'logpile': {
      const g = new THREE.Group(), bark = surface('bark', 0x5a4030), end = surface('planks', 0xb89a6a);
      for (const [x, y] of [[-0.45, 0.22], [0, 0.22], [0.45, 0.22], [-0.22, 0.6], [0.22, 0.6], [0, 0.98]]) {
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 2.4, 9), [bark, end, end]); lg.rotation.x = Math.PI / 2; lg.position.set(x, y, 0); g.add(lg);
      }
      shadowAll(g); return { group: g, w: 1.6, d: 2.6 };
    }
    case 'hay': {
      const g = new THREE.Group(), straw = surface('thatch', 0xc8a850);
      for (const [x, z, ry] of [[0, 0, 0.2], [1.5, 0.4, 1.3]]) { const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 14), straw); bale.rotation.set(Math.PI / 2, 0, ry); bale.position.set(x, 0.68, z); g.add(bale); }
      shadowAll(g); return { group: g, w: 2.6, d: 1.6 };
    }
    case 'flowers': {
      const g = new THREE.Group();
      for (let k = 0; k < 14; k++) {
        const a = k * 2.4, d = 0.3 + (k % 5) * 0.32, x = Math.cos(a) * d, z = Math.sin(a) * d, hgt = 0.25 + (k % 3) * 0.08;
        g.add(M(new THREE.CylinderGeometry(0.012, 0.012, hgt, 4), 0x4a7a2a, [x, hgt / 2, z]));
        const fl = M(petalsGeometry(), FLOWER[k % 4], [x, hgt, z]); fl.rotation.y = k; fl.scale.setScalar(1.2); g.add(fl);
        g.add(M(new THREE.SphereGeometry(0.016, 5, 4), 0xe8b020, [x, hgt + 0.014, z]));
      }
      return { group: g, w: 0, d: 0 };
    }
    case 'bones': {
      const g = new THREE.Group(), bone = new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.8 });
      for (let k = 0; k < 5; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.42 - k * 0.03, 0.035, 5, 10, Math.PI), bone); rib.position.set(0, 0.02, k * 0.28 - 0.5); g.add(rib); }
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), bone); spine.rotation.x = Math.PI / 2; spine.position.y = 0.42; g.add(spine);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), bone); skull.scale.set(0.8, 0.8, 1.2); skull.position.set(0, 0.2, 1.0); g.add(skull);
      shadowAll(g); return { group: g, w: 0, d: 0 };
    }
    case 'carriage': return carriage(true);
    case 'cart': return carriage(false);
    case 'signpost': {
      const g = new THREE.Group(), wood = surface('planks', 0x6a5238), dark = surface('bark', 0x4a3a2a);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.9, 7), dark); post.position.y = 1.45; g.add(post);
      for (const [y, ry, len] of [[2.55, 0.15, 1.5], [2.2, Math.PI - 0.3, 1.3], [1.86, 1.5, 1.1]]) {
        const s2 = new THREE.Shape(); s2.moveTo(0, -0.14); s2.lineTo(len - 0.2, -0.14); s2.lineTo(len, 0); s2.lineTo(len - 0.2, 0.14); s2.lineTo(0, 0.14); s2.lineTo(0, -0.14);
        const arm = new THREE.Mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.05, bevelEnabled: false }), wood); arm.position.set(0, y, 0.1); arm.rotation.y = ry; g.add(arm);
      }
      for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(rockGeometry(k + 3, 1, 0.25), stoneMat()); st.scale.setScalar(0.22 + k * 0.03); st.position.set(Math.cos(k * 1.7) * 0.3, 0.08, Math.sin(k * 1.7) * 0.3); g.add(st); }
      shadowAll(g); return { group: g, w: 0.8, d: 0.8 };
    }
    case 'stones': {
      // A ring of old standing stones.
      const g = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2 + 0.2, h = 2.2 + ((i * 37) % 5) * 0.45, fallen = i === 4;
        const st = new THREE.Mesh(rockGeometry(i * 7 + 2, 2, 0.22), stoneMat()); st.scale.set(0.55, h * 0.55, 0.38);
        st.position.set(Math.cos(a) * 5.5, fallen ? 0.3 : h * 0.45, Math.sin(a) * 5.5); st.rotation.set(fallen ? 1.45 : (i % 3 - 1) * 0.07, -a, 0); g.add(st);
      }
      const altar = new THREE.Mesh(rockGeometry(91, 2, 0.15), stoneMat()); altar.scale.set(1.1, 0.4, 0.8); altar.position.y = 0.3; g.add(altar);
      shadowAll(g); return { group: g, w: 2.4, d: 2 };
    }
    case 'shrine': {
      const g = new THREE.Group();
      for (let k = 0; k < 5; k++) { const st = new THREE.Mesh(rockGeometry(k * 5 + 1, 2, 0.2), stoneMat()); const sc = 0.62 - k * 0.11; st.scale.set(sc, sc * 0.55, sc); st.position.y = [0.3, 0.78, 1.16, 1.46, 1.68][k]; st.rotation.y = k * 1.3; g.add(st); }
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), lampMat); lamp.position.y = 1.95; g.add(lamp);
      for (let k = 0; k < 6; k++) { const f = M(petalsGeometry(), FLOWER[k % 4], [Math.cos(k * 1.05) * 0.9, 0.12, Math.sin(k * 1.05) * 0.9]); f.scale.setScalar(1.3); g.add(f); }
      shadowAll(g); return { group: g, w: 1.4, d: 1.4 };
    }
    case 'well': {
      const g = new THREE.Group(), wood = surface('bark', 0x4a3a2a), roof = surface('shingles', 0x5a3a2a);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const st = new THREE.Mesh(rockGeometry(i + 40, 1, 0.2), stoneMat()); st.scale.set(0.3, 0.42, 0.24); st.position.set(Math.cos(a) * 1.0, 0.36, Math.sin(a) * 1.0); st.rotation.y = -a + Math.PI / 2; g.add(st); }
      const water = new THREE.Mesh(new THREE.CircleGeometry(0.9, 14), new THREE.MeshStandardMaterial({ color: 0x1a2a30, roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.3; g.add(water);
      for (const sx of [-1, 1]) { const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 6), wood); p2.position.set(sx * 1.05, 1.2, 0); g.add(p2); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), wood); bar.rotation.z = Math.PI / 2; bar.position.y = 2.0; g.add(bar);
      const rf = new THREE.Mesh(roofGeo(2.2, 1.6, 0.7), roof); rf.position.y = 2.35; g.add(rf);
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 8), surface('planks', 0x6a5238)); bucket.position.set(0.2, 1.15, 0); g.add(bucket);
      shadowAll(g); return { group: g, w: 2.4, d: 2.4 };
    }
  }
  return house({});
}

let _stone;
const stoneMat = () => (_stone ||= surface('stone', 0x7d7a72, { tri: 0.9, bump: 0.04 }));

// A horse built from rounded parts, standing in harness.
function horse(color = 0x5a3e2a) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.75 }), dark = new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.8 });
  const part = (geo, p, r = [0, 0, 0], mm = m) => { const o = new THREE.Mesh(geo, mm); o.position.set(...p); o.rotation.set(...r); g.add(o); return o; };
  part(new THREE.CapsuleGeometry(0.36, 0.95, 6, 12), [0, 1.3, 0], [Math.PI / 2, 0, 0]);
  part(new THREE.CapsuleGeometry(0.2, 0.55, 5, 10), [0, 1.72, 0.78], [0.75, 0, 0]);
  part(new THREE.CapsuleGeometry(0.15, 0.36, 5, 10), [0, 1.98, 1.14], [1.9, 0, 0]);
  part(new THREE.BoxGeometry(0.05, 0.62, 0.12), [0, 1.86, 0.62], [0.75, 0, 0], dark);
  for (const sx of [-1, 1]) part(new THREE.ConeGeometry(0.05, 0.14, 5), [sx * 0.09, 2.2, 0.98], [0, 0, 0]);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    part(new THREE.CapsuleGeometry(0.1, 0.42, 4, 8), [sx * 0.2, 0.86, sz * 0.52]);
    part(new THREE.CapsuleGeometry(0.065, 0.42, 4, 8), [sx * 0.2, 0.36, sz * 0.52 - 0.02]);
    part(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 8), [sx * 0.2, 0.05, sz * 0.52], [0, 0, 0], dark);
  }
  part(new THREE.CapsuleGeometry(0.06, 0.6, 4, 6), [0, 1.05, -0.88], [-0.35, 0, 0], dark);
  return g;
}

// A covered travelling carriage with a horse, or a peddler's hand cart piled with goods.
function carriage(big) {
  const g = new THREE.Group(), wood = surface('planks', 0x6a4c30), dark = surface('bark', 0x3a2c20), iron = surface('metal', 0x3a3a3e, { metal: 0.4 });
  const L = big ? 3.4 : 2.0, W = big ? 1.7 : 1.2, bedY = big ? 1.0 : 0.75, R = big ? 0.62 : 0.45;
  const add = (geo, mm, p, r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mm); o.position.set(...p); o.rotation.set(...r); g.add(o); return o; };
  add(new THREE.BoxGeometry(W, 0.12, L), wood, [0, bedY, 0]);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.08, big ? 0.7 : 0.4, L), wood, [sx * W / 2, bedY + (big ? 0.38 : 0.24), 0]);
  for (const sz of [-1, 1]) add(new THREE.BoxGeometry(W, big ? 0.7 : 0.4, 0.08), wood, [0, bedY + (big ? 0.38 : 0.24), sz * L / 2]);
  const wheels = big ? [[-1, 1], [1, 1], [-1, -1], [1, -1]] : [[-1, 0], [1, 0]];
  for (const [sx, sz] of wheels) {
    const wz = sz * L * 0.32, wx = sx * (W / 2 + 0.12);
    add(new THREE.TorusGeometry(R, 0.06, 6, 20), dark, [wx, R, wz], [0, Math.PI / 2, 0]);
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8), iron, [wx, R, wz], [0, 0, Math.PI / 2]);
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.04, R * 2, 0.05), wood, [wx, R, wz], [k * Math.PI / 4, 0, 0]);
  }
  if (big) {
    // Canvas cover on hoops, a driver's bench, shafts and the horse.
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 + 0.05, W / 2 + 0.05, L * 0.82, 14, 1, true, Math.PI / 2, Math.PI), surface('cloth', 0xa3977c, { side: THREE.DoubleSide }));
    cover.rotation.x = Math.PI / 2; cover.position.set(0, bedY + 0.72, -L * 0.07); g.add(cover);
    add(new THREE.BoxGeometry(W, 0.08, 0.45), wood, [0, bedY + 0.62, L / 2 - 0.1]);
    for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), dark, [sx * 0.45, 1.05, L / 2 + 1.3], [Math.PI / 2, 0, 0]);
    const h = horse(); h.position.set(0, 0, L / 2 + 1.55); g.add(h);
    const lamp = add(new THREE.OctahedronGeometry(0.12), lampMat, [W / 2 + 0.05, bedY + 1.25, L / 2 - 0.1]); void lamp;
    shadowAll(g); return { group: g, w: 2.6, d: L + 3.4, cz: 1.3 };
  }
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), dark, [sx * 0.4, bedY - 0.12, L / 2 + 0.7], [Math.PI / 2 - 0.25, 0, 0]);
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), dark, [0, 0.35, L / 2 - 0.1]);
  // Goods: sacks, a crate, a barrel and rolled cloth.
  add(new THREE.SphereGeometry(0.3, 8, 6), surface('cloth', 0xb8a070), [-0.25, bedY + 0.5, -0.5]).scale.y = 0.75;
  add(new THREE.SphereGeometry(0.26, 8, 6), surface('cloth', 0xa89060), [0.28, bedY + 0.5, -0.2]).scale.y = 0.8;
  add(new THREE.BoxGeometry(0.5, 0.42, 0.5), wood, [-0.2, bedY + 0.55, 0.4], [0, 0.3, 0]);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10), dark, [0.3, bedY + 0.55, 0.5]);
  add(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 8), surface('cloth', 0x7a3a3a), [0, bedY + 0.9, 0], [0, 0.4, Math.PI / 2]);
  shadowAll(g); return { group: g, w: 1.8, d: 2.6 };
}
