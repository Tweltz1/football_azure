import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, petalsGeometry, leafClumpGeometry } from './models.js';
import { lampMat } from './buildings.js';
import { mulberry32 } from '../world/noise.js';
import { height, isRoad } from '../world/heightfield.js';
import { WAYSTONES, DEEPWAY, CAVE_MOUTHS } from '../data/travel.js';

// Town dressing: wells, market stalls, lamp posts, barrels, crates, fences, gardens,
// hay bales, carts and benches. Everything in a town is baked into one mesh per
// material so a busy town costs only a handful of draw calls.

const WOOD = 0x6a4a2c, DARK = 0x3e2c1c, STONE = 0x8a857c, IRON = 0x2e2e30;
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);

function part(list, geo, color, x, y, z, ry = 0, opts) { list.push({ geo, color, opts, x, y, z, ry }); }

// Props are built as part lists in local space, then placed and baked.
const PROPS = {
  barrel(L, r) {
    part(L, C(0.42, 0.38, 1.0, 10), r() < 0.5 ? 0x7a5430 : 0x6a4626, 0, 0.5, 0);
    for (const y of [0.18, 0.82]) part(L, C(0.44, 0.44, 0.07, 10), IRON, 0, y, 0, 0, { metal: 0.5, rough: 0.5 });
  },
  crate(L, r) {
    const s = 0.7 + r() * 0.3;
    part(L, B(s, s, s), 0x8a6a40, 0, s / 2, 0);
    part(L, B(s + 0.04, 0.1, s + 0.04), DARK, 0, s * 0.5, 0);
    if (r() < 0.5) part(L, B(s * 0.8, s * 0.8, s * 0.8), 0x9a7a4a, 0.1, s + s * 0.4, 0.05, 0.4);
  },
  woodpile(L, r) {
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3), col = i % 3;
      const g = C(0.16, 0.16, 1.6, 6); g.rotateZ(Math.PI / 2);
      part(L, g, i % 2 ? 0x8a6a48 : 0x7a5a38, 0, 0.17 + row * 0.3, (col - 1) * 0.34 + (row % 2) * 0.17);
    }
  },
  lamp(L) {
    part(L, C(0.09, 0.12, 3.2, 6), IRON, 0, 1.6, 0, 0, { metal: 0.4, rough: 0.6 });
    part(L, B(0.7, 0.06, 0.06), IRON, 0.3, 3.1, 0, 0, { metal: 0.4, rough: 0.6 });
    part(L, B(0.34, 0.42, 0.34), 'lamp', 0.55, 2.75, 0);
    part(L, C(0.02, 0.3, 0.18, 4), IRON, 0.55, 3.05, 0, Math.PI / 4, { metal: 0.4, rough: 0.6 });
  },
  well(L) {
    part(L, C(1.3, 1.4, 0.9, 12), STONE, 0, 0.45, 0, 0, { rough: 0.9 });
    part(L, C(1.0, 1.0, 0.1, 12), 0x1c3a44, 0, 0.82, 0, 0, { rough: 0.1 });
    for (const x of [-1.15, 1.15]) part(L, B(0.18, 2.4, 0.18), WOOD, x, 1.6, 0);
    part(L, C(0.12, 0.12, 2.4, 6).rotateZ(Math.PI / 2), DARK, 0, 2.4, 0);
    const roof = C(0, 1.8, 1.0, 4); part(L, roof, 0x5b2b25, 0, 3.2, 0, Math.PI / 4);
    part(L, B(0.4, 0.4, 0.4), 0x6a4a2a, 0, 1.6, 0);
  },
  stall(L, r) {
    const cloth = [0xa83a2e, 0x2e5a8a, 0xc89a2a, 0x3a7a4a, 0xe8e0cc][Math.floor(r() * 5)];
    for (const [x, z] of [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]]) part(L, B(0.14, 2.5, 0.14), WOOD, x, 1.25, z);
    part(L, B(3.0, 0.12, 1.9), 0x8a6a40, 0, 0.95, 0);
    part(L, B(2.9, 0.9, 0.08), 0x7a5a36, 0, 0.5, 0.92);
    const aw = B(3.4, 0.08, 2.4); aw.rotateX(-0.22); part(L, aw, cloth, 0, 2.6, 0.1);
    const goods = [0xc8402a, 0xe8b030, 0x6a9a3a, 0xd8c8a0, 0x8a5a3a];
    // Wicker baskets heaped with produce, a few loaves and a hanging bunch.
    for (let i = 0; i < 5; i++) {
      const x = -1.1 + i * 0.55, z = -0.2 + (i % 2) * 0.4, col = goods[Math.floor(r() * goods.length)];
      part(L, C(0.23, 0.17, 0.2, 10), 0x9a7a48, x, 1.11, z);
      part(L, C(0.245, 0.245, 0.03, 10), 0x7a5c34, x, 1.21, z);
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; part(L, new THREE.SphereGeometry(0.07 + r() * 0.02, 6, 4), col, x + (k < 5 ? Math.cos(a) * 0.12 : 0), k < 5 ? 1.24 : 1.31, z + (k < 5 ? Math.sin(a) * 0.12 : 0)); }
    }
    const scallop = B(3.4, 0.22, 0.04); part(L, scallop, cloth, 0, 2.2, 1.27);
  },
  bench(L) {
    part(L, B(1.8, 0.1, 0.5), 0x7a5a36, 0, 0.5, 0);
    part(L, B(1.8, 0.45, 0.08), 0x7a5a36, 0, 0.82, -0.22);
    for (const x of [-0.75, 0.75]) part(L, B(0.1, 0.5, 0.45), DARK, x, 0.25, 0);
  },
  cart(L) {
    part(L, B(1.6, 0.6, 2.6), 0x7a5a36, 0, 1.0, 0);
    part(L, B(1.7, 0.1, 2.7), DARK, 0, 0.7, 0);
    for (const x of [-0.95, 0.95]) { const w = C(0.6, 0.6, 0.12, 12); w.rotateZ(Math.PI / 2); part(L, w, DARK, x, 0.6, 0.3); }
    part(L, B(0.1, 0.1, 2.2), WOOD, -0.4, 0.75, 2.2); part(L, B(0.1, 0.1, 2.2), WOOD, 0.4, 0.75, 2.2);
    part(L, B(1.3, 0.4, 1.0), 0xc8a050, 0, 1.45, -0.4);
  },
  hay(L, r) {
    const g = C(0.75, 0.75, 1.2, 12); g.rotateZ(Math.PI / 2);
    part(L, g, r() < 0.5 ? 0xd0a850 : 0xc09a44, 0, 0.75, 0);
  },
  oreCart(L) {
    part(L, B(1.2, 0.7, 1.6), 0x4a4440, 0, 0.75, 0, 0, { metal: 0.3, rough: 0.6 });
    part(L, B(1.0, 0.3, 1.4), 0x5a3a2a, 0, 1.1, 0);
    for (const x of [-0.55, 0.55]) for (const z of [-0.5, 0.5]) { const w = C(0.22, 0.22, 0.1, 8); w.rotateZ(Math.PI / 2); part(L, w, IRON, x, 0.25, z); }
  },
  nets(L) {
    for (const x of [-1, 1]) part(L, B(0.12, 2.0, 0.12), WOOD, x, 1.0, 0);
    part(L, B(2.2, 0.08, 0.08), WOOD, 0, 1.95, 0);
    part(L, B(1.9, 1.5, 0.04), 0x8a8a6a, 0, 1.2, 0, 0, { rough: 1 });
  },
  sign(L) {
    part(L, B(0.14, 2.2, 0.14), WOOD, 0, 1.1, 0);
    part(L, B(1.3, 0.32, 0.06), 0x9a7a4a, 0.4, 1.8, 0);
    part(L, B(1.1, 0.28, 0.06), 0x9a7a4a, -0.3, 1.35, 0, 0.5);
  },
  flowers(L, r) {
    // A bed of mixed flowers: leaves at the foot, thin stems, petals round a yellow eye.
    const cols = [0xc83a4a, 0xe8c040, 0xf0ece0, 0x9a5ac8, 0xe87a3a, 0xe890b0];
    for (let i = 0; i < 11; i++) {
      const x = (r() - 0.5) * 1.7, z = (r() - 0.5) * 1.7, h = 0.26 + r() * 0.22, k = 1 + r() * 0.5;
      part(L, C(0.008, 0.012, h, 4), 0x3a6a2a, x, h / 2, z);
      part(L, leafClumpGeometry(), r() < 0.5 ? 0x3f7230 : 0x4f8236, x, 0.02, z, r() * 6);
      const head = petalsGeometry().clone(); head.scale(k, k, k);
      part(L, head, cols[Math.floor(r() * cols.length)], x, h, z, r() * 6);
      part(L, new THREE.SphereGeometry(0.014 * k, 5, 4), 0xe8b020, x, h + 0.012, z);
    }
  },
};

// A fenced garden beside a cabin, with crop rows.
function garden(L, r, w, d) {
  const crop = [0x4a7a2a, 0x6a8a2a, 0x8a6a2a][Math.floor(r() * 3)];
  for (let i = 0; i < Math.floor(d / 0.9); i++) {
    part(L, B(w - 1.2, 0.22, 0.45), 0x5a4030, 0, 0.11, -d / 2 + 0.8 + i * 0.9, 0, { rough: 1 });
    for (let j = 0; j < Math.floor((w - 1.4) / 0.7); j++) { const g = leafClumpGeometry().clone(); g.scale(1.9, 2.4, 1.9); part(L, g, crop, -w / 2 + 1 + j * 0.7, 0.24, -d / 2 + 0.8 + i * 0.9, (i * 7 + j * 3) % 6); }
  }
  fence(L, w, d);
}
function fence(L, w, d) {
  const sides = [[0, -d / 2, w, 0], [0, d / 2, w, 0], [-w / 2, 0, d, Math.PI / 2], [w / 2, 0, d, Math.PI / 2]];
  for (const [cx, cz, len, ry] of sides) {
    const n = Math.max(2, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) {
      const t = -len / 2 + (len * i) / n;
      part(L, B(0.12, 1.0, 0.12), 0x8a7050, cx + (ry ? 0 : t), 0.5, cz + (ry ? t : 0));
    }
    for (const y of [0.45, 0.85]) part(L, B(len, 0.08, 0.06), 0x9a8060, cx, y, cz, ry);
  }
}

const FOOT = { cabin: 6, inn: 8.5, small: 7, shop: 5.5, smithy: 6.5, chapel: 8.5, mill: 5.5, tower: 4, lighthouse: 4, hut: 4, tent: 3.5, fort: 0, ruin: 10 };

const TOWN_KIT = {
  brookhollow: { extra: ['barrel', 'crate', 'woodpile', 'flowers', 'bench'], stalls: 2, gardens: 3 },
  harlow: { extra: ['hay', 'hay', 'cart', 'barrel', 'crate', 'flowers'], stalls: 5, gardens: 5 },
  cragholt: { extra: ['oreCart', 'crate', 'woodpile', 'barrel'], stalls: 1, gardens: 0 },
  gullport: { extra: ['nets', 'barrel', 'crate', 'crate', 'barrel'], stalls: 3, gardens: 1 },
  mirewatch: { extra: ['barrel', 'woodpile', 'crate'], stalls: 1, gardens: 1 },
  dustwell: { extra: ['crate', 'barrel', 'cart'], stalls: 3, gardens: 0 },
  emberwatch: { extra: ['crate', 'barrel', 'oreCart'], stalls: 0, gardens: 0 },
};

export function dressTowns(ent, towns, buildings) {
  const out = new THREE.Group();
  for (const t of towns) {
    const kit = TOWN_KIT[t.id] || TOWN_KIT.brookhollow;
    const r = mulberry32(Math.round(t.x * 7 + t.z * 13));
    const parts = [];
    const occ = buildings.filter((b) => Math.hypot(b.x - t.x, b.z - t.z) < 160 && b.type !== 'dock').map((b) => ({ x: b.x, z: b.z, r: (b.small ? FOOT.small : FOOT[b.type]) || 6 }));
    for (const n of ent.list) if (n.kind !== 'building' && Math.hypot(n.x - t.x, n.z - t.z) < 160) occ.push({ x: n.x, z: n.z, r: n.res === 'door' ? 5 : 2.5 }); // keep doorways clear
    // travel stops are placed after the towns are dressed: keep hay and carts off them (a mine cart's rails run 4 m out)
    for (const s of [...WAYSTONES, ...DEEPWAY, ...CAVE_MOUTHS]) if (Math.hypot(s.x - t.x, s.z - t.z) < 170) occ.push({ x: s.x, z: s.z, r: 6 });
    const free = (x, z, r) => occ.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r);
    const place = (kind, x, z, ry, block = 1.2, extra) => {
      const rad = Math.max(0.8, (extra?.w || block || 1) * 0.6);
      if (!free(x, z, rad) || isRoad(x, z) || height(x, z) < 1.2) return false;
      occ.push({ x, z, r: rad });
      const L = [];
      if (kind === 'garden') garden(L, r, extra.w, extra.d); else PROPS[kind](L, r);
      const y = height(x, z) - 0.05, c = Math.cos(ry), s = Math.sin(ry);
      for (const p of L) parts.push({ ...p, x: x + p.x * c + p.z * s, z: z - p.x * s + p.z * c, y: y + p.y, ry: ry + p.ry });
      if (block) ent.g.grid.addRect(x, z, extra?.w || block, extra?.d || block, ry);
      ent.reserved.push({ x, z, r: Math.max(2, (extra?.w || block) * 0.7) });
      return true;
    };
    // Well in the square, a sign post at the edge.
    for (let k = 0; k < 12 && !place('well', t.x + (r() - 0.5) * 14, t.z + (r() - 0.5) * 14, r() * 6, 2.8); k++);
    // Market stalls around the square.
    let made = 0;
    for (let k = 0; k < 60 && made < kit.stalls; k++) {
      const a = r() * Math.PI * 2, d = 10 + r() * 16;
      const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (place('stall', x, z, Math.atan2(t.x - x, t.z - z), 3.2)) made++;
    }
    // Lamp posts in a ring, and along roads near town.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + r() * 0.2, d = 18 + r() * 22;
      place('lamp', t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, r() * 6, 0.5);
    }
    // Clutter next to each building in this town.
    for (const b of buildings) {
      if (Math.hypot(b.x - t.x, b.z - t.z) > 120 || ['dock', 'fort', 'ruin', 'tent'].includes(b.type)) continue;
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const a = (b.rot || 0) + (r() - 0.5) * Math.PI * 1.6, d = 7 + r() * 4;
        const kind = kit.extra[Math.floor(r() * kit.extra.length)];
        place(kind, b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, r() * 6, kind === 'flowers' ? 0 : 1.2);
      }
    }
    // Gardens beside cabins.
    let g = 0;
    for (const b of buildings) {
      if (g >= kit.gardens) break;
      if (b.type !== 'cabin' || Math.hypot(b.x - t.x, b.z - t.z) > 120) continue;
      const rot = b.rot || 0, side = r() < 0.5 ? -1 : 1;
      const x = b.x + Math.cos(rot) * side * 9.5, z = b.z - Math.sin(rot) * side * 9.5;
      if (place('garden', x, z, rot, 0, { w: 6, d: 7 })) g++;
    }
    // Benches and flowers around the well.
    for (let i = 0; i < 4; i++) { const a = r() * Math.PI * 2; place(i % 2 ? 'bench' : 'flowers', t.x + Math.cos(a) * 6, t.z + Math.sin(a) * 6, a, i % 2 ? 1 : 0); }
    place('sign', t.x + 34, t.z + 4, r() * 6, 0.4);
    out.add(bake(parts));
  }
  return out;
}

// Merge every part that shares a material into one mesh.
function bake(parts) {
  const groups = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  for (const p of parts) {
    const material = p.color === 'lamp' ? lampMat : mat(p.color, p.opts);
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    g.deleteAttribute('uv');
    q.setFromEuler(e.set(0, p.ry, 0));
    g.applyMatrix4(m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, one));
    if (!groups.has(material)) groups.set(material, []);
    groups.get(material).push(g);
  }
  const grp = new THREE.Group();
  for (const [material, geos] of groups) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), material);
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh);
  }
  return grp;
}
