import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from './models.js';
import { armourModel } from './armour.js';
import { mulberry32 } from '../world/noise.js';
import { INN_TABLES } from '../data/interiors.js';

// The insides of buildings (rooms are listed in data/interiors.js). A room is built the first time you walk in.
// Walls are one-sided and face inwards, so from wherever the camera sits you look into the room like a cut-away
// model, and a dark surround hides the sea the floor really stands in.
// Room space: x across, z from the back wall (-d/2) to the front wall (+d/2), floor at y = 0.

const WOOD = 0x6a4a2e, DARK = 0x3e2a1a, PALE = 0x9a7a52, PLASTER = 0xd8ccb0, STONE = 0x8a857c, STONE_D = 0x6a665e, IRON = 0x3a3a3e, BRASS = 0xc9a24a, RED = 0x8a1e22, CREAM = 0xe8e0cc;

// Collects shapes and joins those that share a material, so a room draws in a few pieces.
class Kit {
  constructor() { this.slots = new Map(); this.blocks = []; this.extra = []; }
  add(geo, m, pos = [0, 0, 0], rot = null, scale = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv');
    const mx = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(...(scale || [1, 1, 1])));
    g.applyMatrix4(mx);
    let s = this.slots.get(m.uuid); if (!s) this.slots.set(m.uuid, (s = { m, geos: [] })); s.geos.push(g);
  }
  box(w, h, d, c, pos, o, rot) { this.add(new THREE.BoxGeometry(w, h, d), mat(c, o), pos, rot); }
  cyl(rt, rb, h, c, pos, o, seg = 10, rot) { this.add(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c, o), pos, rot); }
  ball(r, c, pos, o, scale) { this.add(new THREE.SphereGeometry(r, 10, 7), mat(c, o), pos, null, scale); }
  // A flat panel that faces along +z before it is turned by ry: a stretch of wall, a banner, a window.
  panel(w, h, c, pos, ry = 0, o) { this.add(new THREE.PlaneGeometry(w, h), mat(c, o), pos, [0, ry, 0]); }
  rect(x, z, w, d) { this.blocks.push({ x, z, w, d }); }
  ring(x, z, r) { this.blocks.push({ x, z, r }); }
  // Small things you bump into and step round, too small for the walk grid to know about.
  soft(x, z, r) { this.blocks.push({ x, z, r, soft: true }); }
  softRect(x, z, w, d, ry = 0) { this.blocks.push({ x, z, w, d, ry, soft: true }); }
  done() {
    const g = new THREE.Group();
    for (const { m, geos } of this.slots.values()) { const mesh = new THREE.Mesh(mergeGeometries(geos, false), m); mesh.castShadow = !m.emissiveIntensity; mesh.receiveShadow = true; mesh.raycast = () => {}; g.add(mesh); }
    for (const e of this.extra) { e.traverse((o) => { if (o.isMesh) o.raycast = () => {}; }); g.add(e); }
    return g;
  }
}
const GLOW = { emissive: 1.6 }, FIRE = { emissive: 2.6 }, DAY = { emissive: 1.1 }, METAL = { metal: 0.7, rough: 0.4 }, GOLD = { metal: 0.85, rough: 0.3 };

// ---------- the room itself ----------
// How rooms look in each town (data/towns.js room styles) and in each castle (keep styles).
// stone: flagstone floor and stone walls; otherwise floorboards and plaster above a wainscot.
const ROOM_PAL = {
  wood: { floor: [0x74532f, 0x6a4a2a, 0x7c5a34, 0x664626], low: DARK, high: 0x8a6a46, trim: WOOD, post: DARK, wallKind: undefined },
  timber: {},
  stone: { stone: true },
  white: { floor: [0x9a7a52, 0x8a6a44, 0xa48458, 0x92724c], low: 0x2a5a8a, high: 0xf0ece4, trim: 0x2a4a6a, post: 0x3a4a5a },
  reed: { floor: [0x4a3a26, 0x55432c, 0x3e3020, 0x4e3c28], low: 0x3e3020, high: 0x9a8a58, trim: 0x3a4a2a, post: 0x2e2418 },
  adobe: { stone: true, flags: [0xc8a878, 0xb89868, 0xd0b080], base: 0x8a6a48, low: 0xa8623a, high: 0xd8b088, band: 0x2a8a8a, pier: 0xc8a070, line: 0xc09a70 },
  basalt: { stone: true, flags: [0x4a4644, 0x524e4a, 0x44403e], base: 0x2a2624, low: 0x3a3634, high: 0x55504a, band: 0x7a3a1a, pier: 0x48443f, line: 0x4a4642 },
  // castles
  hold: { stone: true, flags: [0x5e5a54, 0x66625b, 0x58544e], base: 0x3a3632, low: 0x4e4a44, high: 0x6e6a62, band: 0x8a4a1a, pier: 0x5a5650, line: 0x5e5a52 },
  sea: { stone: true, flags: [0xd8d2c4, 0x2a5a8a, 0xe4dfd2], base: 0x9a958a, low: 0x2a5a8a, high: 0xf0ece4, band: 0x2a4a6a, pier: 0xe0dbd0, line: 0xd8d2c8 },
  sand: { stone: true, flags: [0xd0b080, 0x2a8a8a, 0xc8a878], base: 0x8a6a48, low: 0xa8623a, high: 0xd8b890, band: 0x2a8a8a, pier: 0xc8a070, line: 0xc4a274 },
};
function shell(K, R, { H = 3.6, stone = false } = {}) {
  const { w: W, d: D } = R, rnd = mulberry32(R.id.length * 97 + W * 13 + Math.abs(R.x));
  const P = ROOM_PAL[R.style] || {}; stone = stone || !!P.stone;
  if (R.style === 'reed' && R.kind === 'hall') stone = false;
  if (stone) {
    // flagstones
    const F = P.flags || [0x7e7a72, 0x878378, 0x747068];
    for (let i = 0; i < W / 1.5; i++) for (let j = 0; j < D / 1.5; j++) K.box(1.46, 0.08, 1.46, F[(i * 7 + j * 3 + ((i * j) % 2)) % 3], [-W / 2 + 0.75 + i * 1.5, -0.01, -D / 2 + 0.75 + j * 1.5], { kind: 'stone' });
    K.box(W, 0.06, D, P.base ?? 0x4a4640, [0, -0.005, 0]);   // above the ground underneath, so no grass shows in the joints
  } else {
    // floorboards of uneven shades, running across the room
    const F = P.floor || [0x74532f, 0x6a4a2a, 0x7c5a34, 0x664626];
    for (let j = 0; j < D / 0.42; j++) K.box(W, 0.08, 0.4, F[Math.floor(rnd() * 4)], [0, -0.01, -D / 2 + 0.21 + j * 0.42]);
    K.box(W, 0.06, D, 0x553a20, [0, -0.005, 0]);
  }
  const low = P.low ?? (stone ? STONE_D : DARK), high = P.high ?? (stone ? STONE : PLASTER), lowH = stone ? 0.5 : 1.15;
  const band = P.band ?? (stone ? 0x55524a : WOOD), top = P.band ?? (stone ? 0x55524a : DARK), pier = P.post ?? P.pier ?? (stone ? 0x77736a : DARK), line = P.line ?? 0x6e6a62;
  for (const [len, pos, ry] of [[W, [0, 0, -D / 2], 0], [W, [0, 0, D / 2], Math.PI], [D, [-W / 2, 0, 0], Math.PI / 2], [D, [W / 2, 0, 0], -Math.PI / 2]]) {
    const inx = Math.sin(ry), inz = Math.cos(ry), at = (off, y, t) => [pos[0] + inx * off + Math.cos(ry) * t, y, pos[2] + inz * off - Math.sin(ry) * t];
    K.panel(len, lowH, low, at(0, lowH / 2, 0), ry, stone ? { kind: 'stone' } : undefined);
    K.panel(len, H - lowH, high, at(0, lowH + (H - lowH) / 2, 0), ry, { kind: 'stone' });
    K.panel(len, 0.14, P.trim ?? band, at(0.012, lowH, 0), ry);
    K.panel(len, 0.3, P.trim ?? top, at(0.012, H - 0.15, 0), ry);
    // posts (or stone piers) spaced along the wall
    const n = Math.max(2, Math.round(len / 3.2));
    for (let i = 0; i <= n; i++) K.panel(stone ? 0.5 : 0.24, H, pier, at(0.014, H / 2, -len / 2 + (i / n) * len + (i === 0 ? 0.12 : i === n ? -0.12 : 0)), ry, stone ? { kind: 'stone' } : undefined);
    if (stone) for (let y = lowH + 0.6; y < H - 0.4; y += 0.6) K.panel(len, 0.03, line, at(0.008, y, 0), ry);
  }
  // the dark around the room
  const dark = new THREE.Mesh(new THREE.BoxGeometry(W + 60, 40, D + 60), new THREE.MeshBasicMaterial({ color: 0x0b0a09, side: THREE.BackSide, fog: false }));
  dark.position.y = 20 - 0.12; K.extra.push(dark);
  // and dark ground outside the walls, so the land the room rests on never shows at the edge of the view
  const rim = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector2(a * (W / 2 + 30), b * (D / 2 + 30))));
  rim.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(a * (W / 2 - 0.05), b * (D / 2 - 0.05)))));
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(rim).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0a09, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }));
  ground.position.y = 0.05; K.extra.push(ground);
  return { H };
}
function windowOn(K, R, side, t, y = 2.15, w = 1.1, h = 1.3) {
  const { w: W, d: D } = R, [pos, ry] = side === 'back' ? [[t, y, -D / 2 + 0.02], 0] : side === 'left' ? [[-W / 2 + 0.02, y, t], Math.PI / 2] : [[W / 2 - 0.02, y, t], -Math.PI / 2];
  const along = (a, dy, off) => (side === 'back' ? [pos[0] + a, y + dy, pos[2] + off] : [pos[0] + (side === 'left' ? off : -off), y + dy, pos[2] + (side === 'left' ? -a : a)]);
  K.panel(w + 0.3, h + 0.3, DARK, along(0, 0, 0), ry);
  K.panel(w, h, 0xbcd6ea, along(0, 0, 0.01), ry, DAY);
  K.panel(0.07, h, DARK, along(0, 0, 0.02), ry); K.panel(w, 0.07, DARK, along(0, 0, 0.02), ry);
}
function banner(K, R, side, t, c, H, trim = BRASS, len = 2.6) {
  const { w: W, d: D } = R, y = H - 0.7 - len / 2, [p, ry] = side === 'back' ? [[t, y, -D / 2 + 0.05], 0] : side === 'left' ? [[-W / 2 + 0.05, y, t], Math.PI / 2] : [[W / 2 - 0.05, y, t], -Math.PI / 2];
  const up = (dy, off) => (side === 'back' ? [p[0], y + dy, p[2] + off] : [p[0] + (side === 'left' ? off : -off), y + dy, p[2]]);
  K.panel(1.2, len, c, up(0, 0), ry); K.panel(1.2, 0.16, trim, up(-len / 2 + 0.2, 0.01), ry, GOLD); K.panel(0.5, 0.5, trim, up(0.25, 0.01), ry, GOLD); K.panel(1.4, 0.08, DARK, up(len / 2, 0.012), ry);
}

// ---------- furniture ----------
function table(K, x, z, r = 0.85, block = true) {
  K.cyl(r, r, 0.07, PALE, [x, 0.78, z], undefined, 14); K.cyl(0.09, 0.14, 0.74, DARK, [x, 0.38, z]); K.cyl(0.42, 0.46, 0.05, DARK, [x, 0.03, z]);
  if (block) K.ring(x, z, r);
}
function stool(K, x, z) { K.soft(x, z, 0.2); K.cyl(0.2, 0.2, 0.05, WOOD, [x, 0.46, z]); for (let i = 0; i < 3; i++) K.cyl(0.025, 0.03, 0.45, DARK, [x + Math.cos(i * 2.1) * 0.13, 0.22, z + Math.sin(i * 2.1) * 0.13], undefined, 5); }
function mug(K, x, y, z) { K.cyl(0.05, 0.045, 0.11, 0x8a6a3a, [x, y + 0.055, z], undefined, 7); K.cyl(0.046, 0.046, 0.012, 0xe8e0c8, [x, y + 0.112, z], undefined, 7); }
function barrel(K, x, z, s = 1, lying = false, y = 0) {
  if (!y) { if (lying) K.softRect(x, z, 0.85 * s, 0.6 * s); else K.soft(x, z, 0.36 * s); }
  const rot = lying ? [0, 0, Math.PI / 2] : null, c = [x, y + (lying ? 0.42 * s : 0.5 * s), z];
  K.cyl(0.36 * s, 0.36 * s, 1.0 * s, 0x7a5a36, c, undefined, 12, rot); K.cyl(0.42 * s, 0.42 * s, 0.5 * s, 0x86643c, c, undefined, 12, rot);
  for (const o of [-0.36, 0.36]) K.cyl(0.4 * s, 0.4 * s, 0.05 * s, IRON, lying ? [x + o * s, c[1], z] : [x, c[1] + o * s, z], METAL, 12, rot);
}
function crate(K, x, z, s = 0.7, y = 0, ry = 0) { if (!y) K.softRect(x, z, s, s, ry); K.box(s, s, s, 0x8a6a42, [x, y + s / 2, z], undefined, [0, ry, 0]); K.box(s + 0.03, 0.07, s + 0.03, DARK, [x, y + s - 0.06, z], undefined, [0, ry, 0]); K.box(s + 0.03, 0.07, s + 0.03, DARK, [x, y + 0.06, z], undefined, [0, ry, 0]); }
function sack(K, x, z, c = 0xb8a070, y = 0) { K.ball(0.3, c, [x, y + 0.26, z], undefined, [1, 0.9, 0.85]); K.ball(0.09, c, [x, y + 0.56, z], undefined, [1, 0.8, 1]); }
function rug(K, x, z, w, d, c = RED, edge = BRASS) { K.box(w, 0.025, d, c, [x, 0.04, z]); K.box(w - 0.3, 0.027, d - 0.3, edge, [x, 0.041, z]); K.box(w - 0.5, 0.029, d - 0.5, c, [x, 0.042, z]); }
function candle(K, x, y, z) { K.cyl(0.02, 0.022, 0.14, CREAM, [x, y + 0.07, z], undefined, 5); K.ball(0.028, 0xffc860, [x, y + 0.165, z], FIRE, [0.7, 1.4, 0.7]); }
function chandelier(K, x, y, z, r = 0.8, H = 3.6) {
  // The rooms have no ceiling and the camera looks down from above it, so anything hung from the
  // ceiling hangs right across the view. Rooms are lit by their fires, lamps and the room light instead.
  if (!K.hangLights) return;
  K.add(new THREE.TorusGeometry(r, 0.035, 5, 16), mat(IRON, METAL), [x, y, z], [Math.PI / 2, 0, 0]);
  K.cyl(0.012, 0.012, H - y, IRON, [x, y + (H - y) / 2, z], METAL, 4);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; candle(K, x + Math.cos(a) * r, y, z + Math.sin(a) * r); K.cyl(0.008, 0.008, 0.9, IRON, [x + Math.cos(a) * r * 0.5, y + 0.4, z + Math.sin(a) * r * 0.5], METAL, 3, [Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72]); }
}
function hearth(K, x, zWall, w = 3.2, H = 3.6, c = STONE) {
  const z = zWall + 0.45;
  K.softRect(x, z, w, 1.0);
  K.box(w, 0.3, 1.3, STONE_D, [x, 0.15, z + 0.2], { kind: 'stone' });
  for (const s of [-1, 1]) K.box(0.6, 1.7, 0.9, c, [x + s * (w / 2 - 0.3), 1.15, z], { kind: 'stone' });
  K.box(w, 0.5, 0.9, c, [x, 2.25, z], { kind: 'stone' }); K.box(w + 0.3, 0.12, 1.1, DARK, [x, 2.56, z + 0.05]); K.box(w * 0.62, H - 2.6, 0.7, c, [x, 2.6 + (H - 2.6) / 2, z - 0.1], { kind: 'stone' });
  K.box(w - 1.2, 1.7, 0.1, 0x14100c, [x, 1.15, z - 0.38]);
  for (const [dx, r] of [[-0.35, 0.1], [0.3, 0.09], [0, 0.11]]) K.cyl(r, r, 1.0, 0x3a2414, [x + dx * 0.6, 0.42, z + 0.05], undefined, 6, [0, 0.4 + dx, Math.PI / 2]);
  for (const [dx, h, cc] of [[-0.25, 0.5, 0xff8a2a], [0.05, 0.75, 0xffb040], [0.3, 0.45, 0xff6a1a], [-0.02, 0.4, 0xffe08a]]) K.add(new THREE.ConeGeometry(0.16, h, 5), mat(cc, FIRE), [x + dx, 0.5 + h / 2, z + 0.05]);
  K.rect(x, z + 0.2, w + 0.2, 1.5);
  return { x, y: 1.0, z: z + 0.6 };
}
function shelves(K, x, zWall, w, goods, rnd, h = 2.3) {
  const z = zWall + 0.28;
  K.softRect(x, z, w, 0.5);
  K.box(w, h, 0.06, DARK, [x, h / 2, zWall + 0.04]);
  for (const s of [-1, 1]) K.box(0.08, h, 0.5, DARK, [x + s * w / 2, h / 2, z]);
  for (let i = 0; i < 4; i++) {
    const y = 0.35 + i * (h - 0.4) / 3; K.box(w, 0.05, 0.5, WOOD, [x, y, z]);
    if (i < 3) for (let t = -w / 2 + 0.3; t < w / 2 - 0.2; t += 0.34 + rnd() * 0.2) goods(K, x + t, y + 0.025, z + 0.02, rnd);
  }
  K.rect(x, z, w + 0.2, 0.7);
}
const GOODS = {
  bottles: (K, x, y, z, r) => { const c = [0x3a6a3a, 0x6a3a22, 0x2a4a6a, 0x8a6a2a][Math.floor(r() * 4)]; K.cyl(0.05, 0.06, 0.2, c, [x, y + 0.1, z], { rough: 0.3 }, 7); K.cyl(0.02, 0.03, 0.1, c, [x, y + 0.25, z], { rough: 0.3 }, 6); },
  pots: (K, x, y, z, r) => { const c = [0xa8623a, 0x8a4a2a, 0xc8b89a, 0x5a6a7a][Math.floor(r() * 4)]; K.ball(0.1, c, [x, y + 0.1, z], undefined, [1, 1.1, 1]); K.cyl(0.06, 0.07, 0.05, c, [x, y + 0.21, z], undefined, 7); },
  boxes: (K, x, y, z, r) => { const s = 0.14 + r() * 0.1; K.box(s, s * (0.7 + r() * 0.6), s, [0x8a6a42, 0xa8885a, 0x6a4a2e, 0x7a3a2a, 0x3a5a6a][Math.floor(r() * 5)], [x, y + s * 0.4, z], undefined, [0, r() * 0.6, 0]); },
  cloth: (K, x, y, z, r) => { K.cyl(0.08, 0.08, 0.36, [0x8a2f2a, 0x2a4a8a, 0x3a7a3a, 0xb8862a, 0xd8d0b8, 0x6a3a8a][Math.floor(r() * 6)], [x, y + 0.08, z + 0.02], undefined, 8, [Math.PI / 2, 0, 0]); },
  ore: (K, x, y, z, r) => { K.add(new THREE.DodecahedronGeometry(0.09 + r() * 0.04, 0), mat([0x6a6a70, 0x8a5a3a, 0x9a9aa2, 0x3a3a44, 0xb89a4a][Math.floor(r() * 5)], { rough: 0.6 }), [x, y + 0.09, z], [r(), r(), r()]); },
  herbs: (K, x, y, z, r) => { K.cyl(0.07, 0.06, 0.16, 0x8a8a7a, [x, y + 0.08, z], undefined, 7); K.ball(0.08, [0x4a7a3a, 0x6a8a3a, 0x8a6aa8, 0xc8b040][Math.floor(r() * 4)], [x, y + 0.2, z], undefined, [1, 0.8, 1]); },
};
function counter(K, x, z, w, d = 0.9) {
  K.softRect(x, z, w + 0.16, d + 0.16);
  K.box(w, 1.0, d, WOOD, [x, 0.5, z]); K.box(w + 0.16, 0.07, d + 0.16, PALE, [x, 1.03, z]); K.box(w + 0.04, 0.12, d + 0.04, DARK, [x, 0.06, z]);
  for (let t = -w / 2 + 0.5; t < w / 2; t += 1.0) K.box(0.06, 0.8, d + 0.02, DARK, [x + t, 0.5, z]);
  K.rect(x, z, w + 0.3, d + 0.4);
}
function bench(K, x, z, len, ry = 0) { K.softRect(x, z, len, 0.34, ry); const c = Math.cos(ry), s = Math.sin(ry); K.box(len, 0.07, 0.34, WOOD, [x, 0.46, z], undefined, [0, ry, 0]); for (const t of [-len / 2 + 0.25, len / 2 - 0.25]) K.box(0.08, 0.44, 0.3, DARK, [x + t * c, 0.22, z - t * s], undefined, [0, ry, 0]); }
function longTable(K, x, z, len, ry = 0, set = true) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (t, o) => [x + t * c + o * s, 0, z - t * s + o * c];
  K.box(len, 0.08, 0.95, PALE, [x, 0.8, z], undefined, [0, ry, 0]); K.softRect(x, z, len, 0.95, ry);
  for (const t of [-len / 2 + 0.3, len / 2 - 0.3]) { const p = at(t, 0); K.box(0.12, 0.76, 0.8, DARK, [p[0], 0.38, p[2]], undefined, [0, ry, 0]); }
  for (const o of [-0.8, 0.8]) { const p = at(0, o); bench(K, p[0], p[2], len - 0.3, ry); }
  if (set) for (let t = -len / 2 + 0.6; t < len / 2 - 0.3; t += 0.9) for (const o of [-0.27, 0.27]) { const p = at(t, o); K.cyl(0.13, 0.1, 0.02, 0xc8c2b4, [p[0], 0.85, p[2]], undefined, 9); const q = at(t + 0.25, o * 0.7); mug(K, q[0], 0.84, q[2]); }
  K.rect(x, z, Math.abs(c) * len + Math.abs(s) * 2.4 + 0.2, Math.abs(s) * len + Math.abs(c) * 2.4 + 0.2);
}
function bookcase(K, x, z, ry, w = 1.8, rnd) {
  K.softRect(x, z, w, 0.45, ry);
  const c = Math.cos(ry), s = Math.sin(ry), at = (t, o) => [x + t * c + o * s, z - t * s + o * c];
  K.box(w, 2.4, 0.4, DARK, [x, 1.2, z], undefined, [0, ry, 0]);
  for (let i = 0; i < 4; i++) for (let t = -w / 2 + 0.14; t < w / 2 - 0.1;) { const bw = 0.05 + rnd() * 0.06, bh = 0.3 + rnd() * 0.14, p = at(t + bw / 2, 0.19); K.box(bw, bh, 0.06, [0x7a2a22, 0x2a4a6a, 0x3a5a3a, 0x8a6a2a, 0x4a3a5a, 0x2a2a30, 0xa8885a][Math.floor(rnd() * 7)], [p[0], 0.2 + i * 0.56 + bh / 2, p[1]], undefined, [0, ry, 0]); t += bw + 0.012; }
  K.rect(x, z, Math.abs(c) * w + Math.abs(s) * 0.6 + 0.2, Math.abs(s) * w + Math.abs(c) * 0.6 + 0.2);
}
function chest(K, x, z, ry = 0, open = false, gold = false) {
  K.softRect(x, z, 0.9, 0.55, ry);
  K.box(0.9, 0.45, 0.55, 0x6a4a2a, [x, 0.25, z], undefined, [0, ry, 0]);
  for (const t of [-0.3, 0.3]) K.box(0.07, 0.48, 0.58, IRON, [x + t * Math.cos(ry), 0.25, z - t * Math.sin(ry)], METAL, [0, ry, 0]);
  if (open) { K.box(0.9, 0.1, 0.55, 0x6a4a2a, [x - Math.sin(ry) * 0.3, 0.72, z - Math.cos(ry) * 0.3], undefined, [-1.1, ry, 0]); if (gold) { K.ball(0.36, BRASS, [x, 0.42, z], GOLD, [1.05, 0.45, 0.6]); for (let i = 0; i < 5; i++) K.ball(0.05, [0xb02a3a, 0x2a6ab0, 0x2a9a5a, 0xe8e0f0][i % 4], [x - 0.25 + i * 0.12, 0.56 + (i % 2) * 0.03, z + (i % 3) * 0.06 - 0.05], { rough: 0.15 }); } }
  else { K.cyl(0.275, 0.275, 0.9, 0x6a4a2a, [x, 0.47, z], undefined, 10, [0, ry, Math.PI / 2]); K.box(0.12, 0.14, 0.04, BRASS, [x + Math.sin(ry) * 0.29, 0.42, z + Math.cos(ry) * 0.29], GOLD, [0, ry, 0]); }
  K.ring(x, z, 0.55);
}
function brazier(K, x, z) {
  K.soft(x, z, 0.3);
  for (let i = 0; i < 3; i++) K.cyl(0.025, 0.03, 1.1, IRON, [x + Math.cos(i * 2.1) * 0.16, 0.52, z + Math.sin(i * 2.1) * 0.16], METAL, 4, [Math.sin(i * 2.1) * 0.25, 0, -Math.cos(i * 2.1) * 0.25]);
  K.cyl(0.36, 0.2, 0.26, IRON, [x, 1.15, z], METAL, 10); K.ball(0.26, 0xff7a20, [x, 1.26, z], FIRE, [1, 0.4, 1]);
  for (const [dx, h] of [[-0.1, 0.4], [0.08, 0.55], [0, 0.32]]) K.add(new THREE.ConeGeometry(0.11, h, 5), mat(0xffa838, FIRE), [x + dx, 1.3 + h / 2, z + dx * 0.5]);
  K.ring(x, z, 0.45);
}
function pillar(K, x, z, H) {
  K.soft(x, z, 0.6);
  K.cyl(0.42, 0.42, H - 1.0, 0x9a958a, [x, H / 2, z], { kind: 'stone' }, 12); K.box(1.15, 0.4, 1.15, 0x7e7a70, [x, 0.2, z], { kind: 'stone' }); K.cyl(0.52, 0.46, 0.22, 0x7e7a70, [x, 0.5, z], { kind: 'stone' }, 12);
  K.cyl(0.6, 0.44, 0.35, 0x7e7a70, [x, H - 0.55, z], { kind: 'stone' }, 12); K.box(1.2, 0.3, 1.2, 0x7e7a70, [x, H - 0.2, z], { kind: 'stone' });
  K.ring(x, z, 0.7);
}
function throne(K, x, z, c = RED) {
  K.box(1.0, 0.5, 0.9, 0x5a3a22, [x, 0.75, z]); K.box(0.86, 0.1, 0.76, c, [x, 1.03, z + 0.03]); K.box(1.0, 2.0, 0.16, 0x5a3a22, [x, 1.95, z - 0.4]); K.box(0.76, 1.3, 0.05, c, [x, 1.85, z - 0.31]);
  for (const s of [-1, 1]) { K.box(0.14, 0.5, 0.8, 0x5a3a22, [x + s * 0.5, 1.25, z]); K.ball(0.09, BRASS, [x + s * 0.5, 1.56, z + 0.36], GOLD); K.cyl(0.05, 0.07, 0.5, BRASS, [x + s * 0.44, 3.15, z - 0.4], GOLD, 6); K.ball(0.09, BRASS, [x + s * 0.44, 3.45, z - 0.4], GOLD); }
  K.add(new THREE.ConeGeometry(0.34, 0.5, 4), mat(BRASS, GOLD), [x, 3.2, z - 0.4], [0, Math.PI / 4, 0]);
  K.rect(x, z - 0.1, 1.3, 1.2);
}
function armourStand(K, x, z, style, ry = 0) {
  K.soft(x, z, 0.38);
  K.cyl(0.05, 0.06, 1.5, DARK, [x, 0.75, z]); K.box(0.7, 0.06, 0.7, DARK, [x, 0.03, z]); K.box(0.9, 0.06, 0.06, DARK, [x, 1.38, z], undefined, [0, ry, 0]);
  const g = new THREE.Group();
  for (const slot of ['body', 'head', 'legs']) g.add(armourModel(style, slot));
  g.position.set(x, 0.02, z); g.rotation.y = ry; g.scale.setScalar(0.94); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); K.extra.push(g);
  K.ring(x, z, 0.6);
}
function bed(K, x, z, big = false) {
  const w = big ? 2.2 : 1.1, l = 2.3;
  K.softRect(x, z, w + 0.16, l + 0.1);
  K.box(w + 0.16, 0.4, l + 0.1, DARK, [x, 0.35, z]); K.box(w, 0.26, l - 0.1, CREAM, [x, 0.66, z]); K.box(w + 0.04, 0.1, l * 0.62, big ? 0x2a4a8a : 0x7a3a2a, [x, 0.8, z + l * 0.17]); K.box(w + 0.2, 1.3, 0.14, DARK, [x, 0.9, z - l / 2]);
  for (let i = 0; i < (big ? 2 : 1); i++) K.box(0.7, 0.14, 0.42, 0xf0ece0, [x + (big ? (i ? 0.5 : -0.5) : 0), 0.84, z - l / 2 + 0.4]);
  if (big) { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.cyl(0.06, 0.07, 2.6, DARK, [x + sx * (w / 2 + 0.05), 1.3, z + sz * (l / 2 - 0.02)], undefined, 6); K.box(w + 0.3, 0.1, l + 0.2, DARK, [x, 2.62, z]); K.box(w + 0.34, 0.4, 0.04, 0x2a4a8a, [x, 2.4, z + l / 2 + 0.02]); for (const sx of [-1, 1]) { K.box(0.04, 0.4, l + 0.2, 0x2a4a8a, [x + sx * (w / 2 + 0.1), 2.4, z]); K.box(0.05, 2.1, 0.5, 0x2a4a8a, [x + sx * (w / 2 + 0.08), 1.4, z - l / 2 + 0.3]); } }
  K.rect(x, z, w + 0.5, l + 0.4);
}
function desk(K, x, z, ry = 0) {
  K.softRect(x, z, 1.7, 0.85, ry);
  K.box(1.7, 0.07, 0.85, PALE, [x, 0.8, z], undefined, [0, ry, 0]);
  for (const [a, b] of [[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]]) K.box(0.08, 0.78, 0.08, DARK, [x + a * Math.cos(ry) + b * Math.sin(ry), 0.39, z - a * Math.sin(ry) + b * Math.cos(ry)]);
  K.box(0.5, 0.012, 0.36, 0xe8dcc0, [x - 0.2, 0.845, z], undefined, [0, ry + 0.2, 0]); K.box(0.3, 0.05, 0.22, 0x5a2a22, [x + 0.45, 0.865, z + 0.1], undefined, [0, ry - 0.3, 0]); candle(K, x + 0.6, 0.84, z - 0.25); K.cyl(0.035, 0.04, 0.07, 0x1a1a22, [x + 0.15, 0.87, z - 0.22], undefined, 6);
  K.rect(x, z, 2.0, 1.2);
}
// Steps up to (or down through) an archway in a wall. Its own model, so it can be tapped.
export function stairsModel(dir = 1) {
  const K = new Kit();
  K.panel(2.0, 2.7, 0x0d0c0b, [0, 1.35, -1.02], 0); K.box(0.3, 2.9, 0.3, 0x77736a, [-1.1, 1.45, -0.9], { kind: 'stone' }); K.box(0.3, 2.9, 0.3, 0x77736a, [1.1, 1.45, -0.9], { kind: 'stone' }); K.box(2.6, 0.35, 0.34, 0x77736a, [0, 2.95, -0.9], { kind: 'stone' });
  if (dir > 0) for (let i = 0; i < 4; i++) K.box(1.9, 0.2 * (i + 1), 0.36, 0x8a857c, [0, 0.1 * (i + 1), 0.55 - i * 0.36], { kind: 'stone' });
  else { K.box(1.9, 0.06, 1.0, 0x1a1816, [0, 0.07, -0.35]); for (const s of [-1, 1]) { K.cyl(0.04, 0.04, 1.0, IRON, [s * 0.98, 0.5, 0.2], METAL, 5); K.box(0.05, 0.05, 1.0, IRON, [s * 0.98, 1.0, -0.3], METAL); } }
  K.box(0.1, 0.5, 0.1, IRON, [1.4, 2.0, -0.85], METAL); K.ball(0.1, 0xffc860, [1.4, 2.32, -0.85], FIRE);
  const g = K.done(); g.traverse((o) => { if (o.isMesh) delete o.raycast; }); return g;
}
// A door standing a little open, with warm light behind it.
export function doorModel() {
  const K = new Kit();
  K.box(1.5, 2.4, 0.1, 0xe9dfc8, [0, 1.2, -0.02]); K.box(1.14, 2.08, 0.06, 0xffc878, [0, 1.12, 0.02], GLOW);
  K.box(1.0, 2.04, 0.07, 0x4a3220, [-0.14, 1.1, 0.3], undefined, [0, 0.62, 0]);
  for (const y of [0.5, 1.7]) K.box(0.7, 0.06, 0.02, IRON, [-0.14, y, 0.345], METAL, [0, 0.62, 0]);
  K.ball(0.05, BRASS, [0.2, 1.1, 0.56], GOLD); K.box(1.5, 0.08, 0.7, 0x7b746b, [0, 0.04, 0.4], { kind: 'stone' });
  const g = K.done(); g.traverse((o) => { if (o.isMesh) delete o.raycast; }); return g;
}

// ---------- rooms by kind ----------
function inn(K, R) {
  const { w: W, d: D } = R, rnd = mulberry32(Math.abs(R.x) + 3), { H } = shell(K, R);
  for (const t of [-D / 4, D / 4]) { windowOn(K, R, 'left', t); windowOn(K, R, 'right', t); }
  windowOn(K, R, 'back', -W / 4);
  // the bar down the left side, kegs and bottles behind it
  counter(K, -W / 2 + 3.3, -1.5, 0.9, 6.5);
  for (let i = 0; i < 5; i++) mug(K, -W / 2 + 3.3 + (i % 2) * 0.2, 1.07, -4 + i * 1.2);
  K.box(0.5, 2.3, 6.5, DARK, [-W / 2 + 0.3, 1.15, -1.5]);
  for (let i = 0; i < 3; i++) { K.box(0.52, 0.05, 6.5, WOOD, [-W / 2 + 0.32, 0.9 + i * 0.6, -1.5]); if (i) for (let t = -4.5; t < 1.6; t += 0.3 + rnd() * 0.2) GOODS.bottles(K, -W / 2 + 0.36, 0.925 + i * 0.6, t, rnd); }
  for (let i = 0; i < 3; i++) barrel(K, -W / 2 + 0.75, -4 + i * 1.6, 0.8, true, 0.02);
  K.rect(-W / 2 + 0.5, -1.5, 1.2, 6.9);
  // the fire, with a rug and two chairs before it
  hearth(K, W / 4, -D / 2, 3.4, H); rug(K, W / 4, -D / 2 + 3, 3.4, 2.2, 0x7a2a22);
  K.box(0.9, 0.5, 0.5, DARK, [W / 4 - 1.6, 2.95, -D / 2 + 0.6]); K.add(new THREE.ConeGeometry(0.2, 0.5, 4), mat(0xb8b0a0), [W / 4 - 1.6, 3.4, -D / 2 + 0.6]);
  // tables and stools
  for (const [x, z] of INN_TABLES) { table(K, x, z); for (let i = 0; i < 4; i++) stool(K, x + Math.cos(i * 1.57 + 0.5) * 1.25, z + Math.sin(i * 1.57 + 0.5) * 1.25); mug(K, x + 0.3, 0.82, z + 0.2); mug(K, x - 0.25, 0.82, z - 0.3); candle(K, x, 0.82, z); }
  longTable(K, 4.6, D / 2 - 2.3, 4.6);
  for (const [x, z] of [[-W / 2 + 1, D / 2 - 1], [-W / 2 + 1.9, D / 2 - 0.9]]) { barrel(K, x, z); K.ring(x, z, 0.5); }
  crate(K, W / 2 - 0.8, -D / 2 + 0.8); crate(K, W / 2 - 0.9, -D / 2 + 1.7, 0.55, 0, 0.4); K.rect(W / 2 - 0.85, -D / 2 + 1.2, 1.2, 2);
  chandelier(K, 1.5, 2.8, 0.5, 0.9, H); chandelier(K, 5.5, 2.9, -2.5, 0.6, H);
  // a board of notices by the door
  K.panel(1.4, 1.0, PALE, [3, 1.8, D / 2 - 0.03], Math.PI); for (let i = 0; i < 5; i++) K.panel(0.26, 0.32, CREAM, [2.5 + i * 0.25, 1.75 + (i % 2) * 0.12, D / 2 - 0.045], Math.PI + (i - 2) * 0.03);
  return { light: [1.5, 3.0, 0], warm: 0xffc890 };
}
function shop(K, R) {
  const { w: W, d: D } = R, rnd = mulberry32(Math.abs(R.x) + 11), th = R.theme, { H } = shell(K, R);
  windowOn(K, R, 'left', 1.5); windowOn(K, R, 'right', 1.5);
  const goods = { arms: GOODS.boxes, fish: GOODS.pots, herbs: GOODS.herbs, mining: GOODS.ore, craft: GOODS.cloth, general: GOODS.pots }[th];
  shelves(K, -1.2, -D / 2, W - 4, (k, x, y, z, r) => (r() < 0.6 ? goods : GOODS.boxes)(k, x, y, z, r), rnd);
  counter(K, 0.8, -D / 2 + 3.3, 5.4);
  K.box(0.36, 0.3, 0.26, DARK, [2.6, 1.2, -D / 2 + 3.3]); K.box(0.5, 0.012, 0.36, 0xe8dcc0, [0.2, 1.075, -D / 2 + 3.25], undefined, [0, 0.3, 0]); candle(K, -1.4, 1.07, -D / 2 + 3.2);
  // a pair of scales
  K.cyl(0.012, 0.012, 0.4, BRASS, [1.3, 1.27, -D / 2 + 3.3], GOLD, 5); K.box(0.5, 0.015, 0.015, BRASS, [1.3, 1.46, -D / 2 + 3.3], GOLD); for (const s of [-1, 1]) K.cyl(0.09, 0.05, 0.03, BRASS, [1.3 + s * 0.24, 1.3, -D / 2 + 3.3], GOLD, 8);
  rug(K, 0, 1.6, 3.6, 2.4, 0x3a5a4a);
  if (th === 'arms') {
    armourStand(K, -W / 2 + 1.2, 0.2, 'iron', Math.PI / 2); armourStand(K, W / 2 - 1.2, 0.2, 'bronze', -Math.PI / 2);
    K.box(2.4, 1.2, 0.08, DARK, [W / 2 - 0.08, 1.7, -D / 2 + 1.6], undefined, [0, Math.PI / 2, 0]);
    for (let i = 0; i < 5; i++) { K.box(0.05, 0.95, 0.012, 0xb8bcc4, [W / 2 - 0.14, 1.75, -D / 2 + 0.7 + i * 0.45], METAL); K.box(0.2, 0.04, 0.03, BRASS, [W / 2 - 0.14, 1.25, -D / 2 + 0.7 + i * 0.45], GOLD, [0, Math.PI / 2, 0]); K.box(0.035, 0.18, 0.035, 0x3a2a1a, [W / 2 - 0.14, 1.14, -D / 2 + 0.7 + i * 0.45]); }
    barrel(K, -W / 2 + 0.9, 3.4, 0.8); for (let i = 0; i < 4; i++) K.cyl(0.018, 0.018, 1.7, 0x7a5a36, [-W / 2 + 0.8 + i * 0.07, 1.1, 3.4 + (i % 2) * 0.08], undefined, 5, [0.08 * (i - 1.5), 0, 0.05]); K.ring(-W / 2 + 0.9, 3.4, 0.5);
  } else if (th === 'fish') {
    for (const [x, z] of [[-W / 2 + 0.9, 0.4], [-W / 2 + 0.9, 1.5], [W / 2 - 0.9, 0.6]]) { barrel(K, x, z, 0.85); for (let i = 0; i < 4; i++) K.ball(0.16, 0x9aa8b4, [x + Math.cos(i * 1.6) * 0.12, 0.9, z + Math.sin(i * 1.6) * 0.12], { rough: 0.35 }, [1, 0.35, 0.5]); K.ring(x, z, 0.5); }
    for (let i = 0; i < 3; i++) K.add(new THREE.TorusGeometry(0.28, 0.05, 5, 12), mat(0xb8a070), [W / 2 - 0.12, 2.0, -D / 2 + 1 + i * 0.8], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 3; i++) K.cyl(0.02, 0.02, 2.2, 0x7a5a36, [W / 2 - 0.5 - i * 0.1, 1.1, 3.6], undefined, 5, [0, 0, 0.12 + i * 0.03]);
    crate(K, -W / 2 + 0.9, 3.4); K.ring(-W / 2 + 0.9, 3.4, 0.6);
  } else if (th === 'herbs') {
    K.box(W - 3, 0.08, 0.08, DARK, [0, 2.9, 0]);
    for (let t = -W / 2 + 2; t < W / 2 - 1.8; t += 0.55) { K.add(new THREE.ConeGeometry(0.13, 0.5, 6), mat([0x4a7a3a, 0x7a8a3a, 0x8a6aa8, 0xa8883a][Math.floor(rnd() * 4)]), [t, 2.55, 0], [Math.PI, 0, 0]); K.cyl(0.008, 0.008, 0.16, 0xb8a070, [t, 2.86, 0], undefined, 3); }
    table(K, -W / 2 + 1.5, 1.0, 0.7); K.ball(0.13, 0x8a857c, [-W / 2 + 1.5, 0.9, 1.0], { kind: 'stone' }, [1, 0.7, 1]); K.cyl(0.03, 0.035, 0.22, PALE, [-W / 2 + 1.55, 0.98, 1.0], undefined, 5, [0.5, 0, 0.3]);
    for (const [x, z] of [[W / 2 - 0.9, 0.2], [W / 2 - 0.9, 1.2], [W / 2 - 1.0, 3.4]]) { K.cyl(0.3, 0.22, 0.4, 0xa8623a, [x, 0.2, z]); K.ball(0.36, [0x4a7a3a, 0x5a8a4a][Math.floor(rnd() * 2)], [x, 0.62, z], undefined, [1, 0.9, 1]); K.ring(x, z, 0.45); }
  } else if (th === 'mining') {
    for (const [x, z, c] of [[-W / 2 + 0.9, 0.4, 0x8a5a3a], [-W / 2 + 0.9, 1.5, 0x6a6a70], [W / 2 - 0.9, 0.6, 0x3a3a44]]) { crate(K, x, z, 0.8); for (let i = 0; i < 6; i++) K.add(new THREE.DodecahedronGeometry(0.14, 0), mat(c, { rough: 0.6 }), [x - 0.2 + (i % 3) * 0.2, 0.84, z - 0.12 + Math.floor(i / 3) * 0.24], [i, i * 2, 0]); K.ring(x, z, 0.6); }
    for (let i = 0; i < 3; i++) { K.cyl(0.022, 0.022, 1.1, 0x7a5a36, [W / 2 - 0.3, 0.6, 2.6 + i * 0.4], undefined, 5, [0, 0, 0.2]); K.box(0.06, 0.07, 0.6, 0x8a8e94, [W / 2 - 0.42, 1.12, 2.6 + i * 0.4], METAL); }
    for (let i = 0; i < 3; i++) { K.box(0.16, 0.22, 0.16, IRON, [-W / 2 + 0.5 + i * 0.4, 1.25, 3.9], METAL); K.box(0.1, 0.12, 0.1, 0xffc860, [-W / 2 + 0.5 + i * 0.4, 1.25, 3.9], FIRE); }
    K.box(1.5, 0.06, 0.4, WOOD, [-W / 2 + 0.9, 1.1, 3.9]); K.box(1.5, 1.1, 0.06, DARK, [-W / 2 + 0.9, 0.55, 4.05]); K.rect(-W / 2 + 0.9, 3.9, 1.7, 0.8);
  } else if (th === 'craft') {
    for (const [x, z] of [[-W / 2 + 0.9, 0.6], [W / 2 - 0.9, 0.6]]) { K.box(1.0, 0.9, 1.6, WOOD, [x, 0.45, z]); for (let i = 0; i < 4; i++) K.cyl(0.11, 0.11, 0.95, [0x8a2f2a, 0x2a4a8a, 0x3a7a3a, 0xb8862a, 0xd8d0b8][Math.floor(rnd() * 5)], [x, 1.0 + (i > 1 ? 0.2 : 0), z - 0.5 + (i % 2) * 0.5 + (i > 1 ? 0.25 : 0)], undefined, 8, [0, 0, Math.PI / 2]); K.rect(x, z, 1.2, 1.8); }
    // a dress form
    K.cyl(0.04, 0.05, 1.1, DARK, [W / 2 - 1.0, 0.55, 3.4]); K.ball(0.24, 0x2a4a8a, [W / 2 - 1.0, 1.35, 3.4], undefined, [1, 1.35, 0.7]); K.cyl(0.3, 0.3, 0.04, DARK, [W / 2 - 1.0, 0.02, 3.4]); K.ring(W / 2 - 1.0, 3.4, 0.45);
  } else {
    for (const [x, z, c] of [[-W / 2 + 0.8, 0.3, 0xb8a070], [-W / 2 + 1.0, 1.0, 0xa89060], [-W / 2 + 0.7, 1.7, 0xb8a070]]) sack(K, x, z, c); K.rect(-W / 2 + 0.85, 1.0, 1.2, 2.2);
    crate(K, W / 2 - 0.8, 0.4); crate(K, W / 2 - 0.85, 1.3, 0.6, 0, 0.3); crate(K, W / 2 - 0.8, 0.4, 0.5, 0.7, 0.5); K.rect(W / 2 - 0.82, 0.85, 1.2, 1.9);
    K.cyl(0.36, 0.28, 0.3, 0xa8885a, [W / 2 - 0.9, 0.15, 3.4]); for (let i = 0; i < 7; i++) K.ball(0.09, i % 3 ? 0xb02a2a : 0x7a9a2a, [W / 2 - 0.9 + Math.cos(i) * 0.18, 0.36, 3.4 + Math.sin(i) * 0.18]); K.ring(W / 2 - 0.9, 3.4, 0.45);
  }
  chandelier(K, 0, 2.8, 1.2, 0.6, H);
  return { light: [0, 2.9, 0.8], warm: 0xffd0a0 };
}
// Colours and keepsakes of each castle's great hall.
const HALLS = {
  stone: { rug: RED, ban: [0x2a4a8a, RED], seat: [RED, 0x2a4a8a], step: [0x77736a, 0x8a857c], light: 0xffd8a8, stands: ['steel', 'starmetal'] },
  hold: { rug: 0x6a3a1a, ban: [0xd0702a, 0x2a2a2a], seat: [0xd0702a], step: [0x55524c, 0x66625a], light: 0xffb878, stands: ['iron', 'duskite'] },
  sea: { rug: 0x2a4a6a, ban: [0x2a5a8a, 0xf4f0e8], seat: [0x2a5a8a], step: [0xc8c2b4, 0xd8d2c4], light: 0xfff0d8, stands: ['steel', 'bronze'] },
  reed: { rug: 0x3a5a2a, ban: [0x3a5a2a, 0x8a7a48], seat: [0x4a6a2a], step: [0x4a3a26, 0x5a4a30], light: 0xd8f0b8, stands: ['iron', 'bronze'] },
  sand: { rug: 0xa83a2a, ban: [0xc8623a, 0x2a8a8a], seat: [0x2a8a8a, 0xc8623a], step: [0xb89868, 0xc8a878], light: 0xffe0b0, stands: ['bronze', 'emberite'] },
};
function hall(K, R) {
  const { w: W, d: D } = R, H = 6.2, S = HALLS[R.style] || HALLS.stone, reed = R.style === 'reed'; shell(K, R, { H, stone: true });
  // carpet from the gate to the dais, and the dais with the thrones
  rug(K, 0, 1.2, 2.6, D - 5.5, S.rug);
  K.box(10, 0.22, 4.6, S.step[0], [0, 0.11, -D / 2 + 2.3], { kind: 'stone' }); K.box(7.6, 0.22, 3.4, S.step[1], [0, 0.33, -D / 2 + 1.7], { kind: 'stone' }); K.box(7.2, 0.03, 3.0, S.rug, [0, 0.455, -D / 2 + 1.7]);
  const dais = new Kit(), seats = (R.thrones || 2) > 1 ? [-1.4, 1.4] : [0];
  seats.forEach((x, i) => throne(dais, x, 0, S.seat[i % S.seat.length])); const dg = dais.done(); dg.position.set(0, 0.44, -D / 2 + 1.25); K.extra.push(dg);
  K.rect(0, -D / 2 + 1.0, 8, 1.9);
  banner(K, R, 'back', 0, S.ban[0], H, BRASS, 3.6); banner(K, R, 'back', -3.4, S.ban[1], H); banner(K, R, 'back', 3.4, S.ban[1], H);
  for (const t of [-5, 0, 5]) { banner(K, R, 'left', t + 1.6, t ? S.ban[1] : S.ban[0], H); banner(K, R, 'right', t + 1.6, t ? S.ban[1] : S.ban[0], H); windowOn(K, R, 'left', t - 0.4, 3.4, 1.0, 2.4); windowOn(K, R, 'right', t - 0.4, 3.4, 1.0, 2.4); }
  for (const z of [-4.5, -0.5, 3.5, 7.5]) for (const x of [-5.2, 5.2]) {
    if (!reed) { pillar(K, x, z, H); continue; }
    // carved timber posts wound with reed rope
    K.soft(x, z, 0.4); K.cyl(0.3, 0.34, H, 0x4a3a26, [x, H / 2, z], undefined, 8); for (let y = 0.6; y < H - 0.5; y += 0.9) K.cyl(0.33, 0.33, 0.14, 0x8a7a48, [x, y, z], undefined, 8);
  }
  for (const [x, z] of [[-3, -D / 2 + 5.2], [3, -D / 2 + 5.2], [-2.2, D / 2 - 1.6], [2.2, D / 2 - 1.6]]) brazier(K, x, z);
  for (const x of [-9.4, 9.4]) { longTable(K, x, 3.2, 7, Math.PI / 2); for (let i = 0; i < 3; i++) candle(K, x, 0.84, 0.8 + i * 2.4); }
  armourStand(K, W / 2 - 1.5, -D / 2 + 1.6, S.stands[0], -0.5); armourStand(K, W / 2 - 3.3, -D / 2 + 1.2, S.stands[1], -0.2);
  if (R.style === 'hold') {
    // the forge pit that never goes out, and an anvil beside it
    K.cyl(1.3, 1.4, 0.5, 0x4a4640, [-7.2, 0.25, -3.2], { kind: 'stone' }, 12); K.ball(1.0, 0xff6a1a, [-7.2, 0.5, -3.2], FIRE, [1, 0.25, 1]); K.ring(-7.2, -3.2, 1.5);
    K.box(0.5, 0.55, 0.4, 0x3a3a3e, [-7.4, 0.28, -0.8], METAL); K.box(1.0, 0.3, 0.42, 0x3a3a3e, [-7.4, 0.7, -0.8], METAL); K.soft(-7.4, -0.8, 0.6);
    for (let i = 0; i < 4; i++) { K.cyl(0.025, 0.025, 1.2, 0x7a5a36, [-W / 2 + 0.3, 1.6, -4 + i * 0.5], undefined, 5, [0, 0, 0.15]); K.box(0.06, 0.08, 0.5, 0x8a8e94, [-W / 2 + 0.45, 2.2, -4 + i * 0.5], METAL); }
  } else if (R.style === 'sea') {
    // a chart table, a ship's wheel on the wall and a model of the flagship
    K.box(2.6, 0.1, 1.6, 0x6a4a2e, [-7.0, 0.95, -2.5]); for (const [dx, dz] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) K.box(0.1, 0.9, 0.1, DARK, [-7.0 + dx, 0.45, -2.5 + dz]);
    K.box(2.3, 0.012, 1.3, 0xe8dcc0, [-7.0, 1.01, -2.5]); K.softRect(-7.0, -2.5, 2.6, 1.6);
    K.add(new THREE.TorusGeometry(0.7, 0.06, 6, 16), mat(0x6a4a2e), [-W / 2 + 0.12, 2.8, -6], [0, Math.PI / 2, 0]);
    for (let k = 0; k < 8; k++) K.box(0.05, 1.7, 0.05, 0x6a4a2e, [-W / 2 + 0.14, 2.8, -6], undefined, [k * Math.PI / 8, 0, 0]);
    K.box(1.6, 0.4, 0.4, 0x5a3a22, [7.2, 1.2, -2.8]); K.box(0.04, 1.2, 0.04, DARK, [7.2, 1.9, -2.8]); K.panel(0.7, 0.6, CREAM, [7.25, 2.0, -2.8], Math.PI / 2); K.box(0.8, 0.8, 0.6, DARK, [7.2, 0.6, -2.8]); K.softRect(7.2, -2.8, 1.6, 0.8);
  } else if (reed) {
    // green lanterns hung from the rafters and a basin where the frogs live
    for (const [x, z] of [[-3, -2], [3, -2], [-3, 4], [3, 4], [0, 1]]) { K.cyl(0.01, 0.01, 1.6, DARK, [x, H - 0.8, z], undefined, 4); K.ball(0.22, 0x9ae8a0, [x, H - 1.7, z], GLOW); }
    K.cyl(1.2, 1.1, 0.4, 0x5a5a4a, [-7.0, 0.2, -2.6], { kind: 'stone' }, 14); K.cyl(1.05, 1.05, 0.02, 0x3a5a4a, [-7.0, 0.38, -2.6], { rough: 0.1 }, 14); K.ring(-7.0, -2.6, 1.3);
    for (let i = 0; i < 3; i++) K.ball(0.09, 0x5a8a2a, [-7.4 + i * 0.4, 0.44, -2.4 - (i % 2) * 0.3], undefined, [1, 0.6, 1.2]);
  } else if (R.style === 'sand') {
    // a little fountain from the spring, cushions round a low table
    K.cyl(1.4, 1.5, 0.5, 0x2a8a8a, [-7.0, 0.25, -2.6], { kind: 'stone' }, 16); K.cyl(1.25, 1.25, 0.02, 0x4a9ab0, [-7.0, 0.48, -2.6], { rough: 0.1 }, 16);
    K.cyl(0.2, 0.25, 1.1, 0xd0b080, [-7.0, 0.9, -2.6], { kind: 'stone' }, 8); K.ball(0.3, 0xd0b080, [-7.0, 1.5, -2.6], { kind: 'stone' }); K.ring(-7.0, -2.6, 1.6);
    K.cyl(0.9, 0.9, 0.08, 0x6a4a2e, [7.0, 0.4, -2.6], undefined, 14); K.cyl(0.3, 0.3, 0.36, 0x5a3a22, [7.0, 0.18, -2.6], undefined, 8); K.soft(7.0, -2.6, 0.95);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; K.box(0.7, 0.18, 0.7, [0xc8623a, 0x2a8a8a, 0xc8a040][k % 3], [7.0 + Math.cos(a) * 1.4, 0.09, -2.6 + Math.sin(a) * 1.4], undefined, [0, a, 0]); }
  }
  for (const z of [-3, 5]) if (!reed) chandelier(K, 0, 4.6, z, 1.3, H);
  // the great doors behind you
  K.panel(3.2, 4.0, 0x4a3220, [0, 2.0, D / 2 - 0.03], Math.PI); K.panel(0.08, 4.0, IRON, [0, 2.0, D / 2 - 0.04], Math.PI); for (const y of [0.9, 2.2, 3.4]) K.panel(3.2, 0.14, IRON, [0, y, D / 2 - 0.045], Math.PI);
  return { light: [0, 4.6, 0], warm: S.light, power: 2.2 };
}
function chambers(K, R) {
  const { w: W, d: D } = R, rnd = mulberry32(5), H = 3.9; shell(K, R, { H });
  for (const t of [-2, 5]) { windowOn(K, R, 'left', t); windowOn(K, R, 'right', t); }
  rug(K, 1, 1.5, 9, 6, 0x2a4a8a);
  bed(K, 7.5, 3.4, true); chest(K, 7.5, 5.4, 0); K.box(0.6, 0.6, 0.5, DARK, [5.7, 0.3, 2.5]); candle(K, 5.7, 0.6, 2.5); K.rect(5.7, 2.5, 0.8, 0.7);
  const f = hearth(K, 1, -D / 2, 3.6, H, 0x9a958a); banner(K, R, 'back', 5.2, 0x2a4a8a, H); banner(K, R, 'back', -3.2, RED, H);
  for (const [x, ry] of [[-0.6, 0.5], [2.6, -0.5]]) { K.box(0.8, 0.45, 0.8, 0x5a3a22, [x, 0.3, f.z + 1.6], undefined, [0, ry, 0]); K.box(0.8, 0.8, 0.14, 0x5a3a22, [x - Math.sin(ry) * -0.3, 0.9, f.z + 1.95], undefined, [0, ry, 0]); K.box(0.66, 0.1, 0.66, RED, [x, 0.56, f.z + 1.6], undefined, [0, ry, 0]); K.ring(x, f.z + 1.7, 0.6); }
  // the scribe's corner: desk, ledgers and a wall of books
  desk(K, -7.2, 3.2, Math.PI / 2); for (const z of [0.5, 2.6, 4.7]) bookcase(K, -W / 2 + 0.3, z, Math.PI / 2, 1.9, rnd);
  K.box(1.4, 0.012, 1.0, 0xd8c8a0, [-8.2, 1.9, D / 2 - 0.03], undefined, [Math.PI / 2, 0, 0]);
  // a table laid for chess, a wardrobe and a looking glass
  table(K, -2.5, 4.6, 0.6); K.box(0.5, 0.02, 0.5, 0x2a2a2a, [-2.5, 0.83, 4.6]); for (let i = 0; i < 8; i++) K.cyl(0.02, 0.028, 0.08 + (i % 3) * 0.02, i < 4 ? CREAM : 0x2a2020, [-2.68 + (i % 4) * 0.12, 0.88, 4.44 + (i < 4 ? 0 : 0.32)], undefined, 5); stool(K, -2.5, 5.5); stool(K, -2.5, 3.7);
  K.box(1.8, 2.5, 0.7, 0x4a3220, [W / 2 - 6.6, 1.25, -D / 2 + 0.45]); K.box(0.04, 2.2, 0.72, DARK, [W / 2 - 6.6, 1.25, -D / 2 + 0.47]); for (const s of [-1, 1]) K.ball(0.04, BRASS, [W / 2 - 6.6 + s * 0.12, 1.3, -D / 2 + 0.83], GOLD); K.rect(W / 2 - 6.6, -D / 2 + 0.5, 2, 1);
  K.box(0.9, 1.6, 0.06, BRASS, [W / 2 - 0.06, 1.5, -1.5], GOLD, [0, Math.PI / 2, 0]); K.box(0.74, 1.44, 0.07, 0xc8dce8, [W / 2 - 0.07, 1.5, -1.5], { rough: 0.1, emissive: 0.25 }, [0, Math.PI / 2, 0]);
  chandelier(K, 1, 3.1, 1.5, 1.0, H);
  return { light: [1, 3.2, 1.5], warm: 0xffd0a0, power: 1.5 };
}
function treasury(K, R) {
  const { w: W, d: D } = R, H = 3.8; shell(K, R, { H, stone: true });
  windowOn(K, R, 'left', 0, 2.5, 0.5, 1.0); for (const t of [-0.15, 0.15]) K.panel(0.03, 1.0, IRON, [-W / 2 + 0.05, 2.5, t], Math.PI / 2);
  rug(K, 0, 0.8, 5, 3.4, 0x5a1a22);
  for (const [x, z, ry, open] of [[-5.5, -4.6, 0, true], [-3.9, -5.2, 0.3, false], [-6.8, -2.6, 1.2, true], [-7.4, 0.2, 1.5, false], [4.6, 3.6, 2.8, true], [6.6, 2.2, -1.2, false]]) chest(K, x, z, ry, open, true);
  // heaps of coin, and a crown under watch on a stand
  for (const [x, z, s] of [[-4.6, -3.2, 1], [-6.2, -1.0, 0.7], [5.6, 4.6, 0.8], [-2.6, -5.4, 0.6]]) { K.add(new THREE.ConeGeometry(0.7 * s, 0.6 * s, 12), mat(BRASS, GOLD), [x, 0.3 * s + 0.03, z]); for (let i = 0; i < 6; i++) K.cyl(0.05, 0.05, 0.012, 0xe2b23c, [x + Math.cos(i * 1.1) * 0.8 * s, 0.05, z + Math.sin(i * 1.1) * 0.8 * s], GOLD, 8); K.ring(x, z, 0.7 * s); }
  K.cyl(0.3, 0.38, 1.0, 0x9a958a, [0, 0.5, -1.4], { kind: 'stone' }, 8); K.box(0.5, 0.06, 0.5, RED, [0, 1.03, -1.4]);
  K.add(new THREE.CylinderGeometry(0.15, 0.14, 0.09, 10, 1, true), mat(BRASS, { ...GOLD }), [0, 1.11, -1.4]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; K.add(new THREE.ConeGeometry(0.035, 0.1, 4), mat(BRASS, GOLD), [Math.cos(a) * 0.145, 1.2, -1.4 + Math.sin(a) * 0.145]); K.ball(0.022, i % 2 ? 0xb02a3a : 0x2a6ab0, [Math.cos(a) * 0.15, 1.11, -1.4 + Math.sin(a) * 0.15], { rough: 0.1 }); }
  K.ring(0, -1.4, 0.6);
  armourStand(K, -W / 2 + 1.3, 4.6, 'emberite', Math.PI / 2 + 0.3); armourStand(K, -W / 2 + 1.3, 2.6, 'duskite', Math.PI / 2);
  for (const [style, t] of [['starmetal', -3], ['steel', -0.6], ['duskite', 1.8]]) { const s = armourModel(style, 'shield'); s.position.set(t - 0.94, 2.3 - 0.94 * 0.9, -D / 2 + 0.2 + 0.335); s.rotation.y = -Math.PI / 2; const g = new THREE.Group(); g.add(s); K.extra.push(g); }
  // a counting table with scales and ledgers
  longTable(K, 4.6, -2.2, 3, 0, false); K.box(0.5, 0.012, 0.36, 0xe8dcc0, [4.2, 0.85, -2.2]); candle(K, 5.4, 0.84, -2.3); for (let i = 0; i < 4; i++) K.cyl(0.05, 0.05, 0.05 + i * 0.03, BRASS, [3.5 + i * 0.13, 0.86 + i * 0.015, -2.0], GOLD, 8);
  for (const [x, z] of [[-2.5, 3.8], [2.5, -4.6]]) brazier(K, x, z);
  return { light: [0, 3.0, 0], warm: 0xffcc88, power: 1.3 };
}

const BUILT = new Map();
// The room's model and the places you can't walk, made once. { group, blocks, light }
export function roomModel(R) {
  if (BUILT.has(R.id)) return BUILT.get(R.id);
  const K = new Kit();
  const info = (R.kind === 'inn' ? inn : R.kind === 'shop' ? shop : R.theme === 'chambers' ? chambers : R.theme === 'treasury' ? treasury : hall)(K, R);
  const out = { group: K.done(), blocks: K.blocks, ...info };
  BUILT.set(R.id, out);
  return out;
}
