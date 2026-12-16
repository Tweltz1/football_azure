import * as THREE from 'three';
import { fbm, noise, smoothstep } from './noise.js';
import { regionWeights, roadInfo, seaBlend, seaIsleAt, caveAt } from './heightfield.js';
import { TOWNS, BUILDINGS, HAMLETS } from '../data/world.js';

// Worn footpaths from each door to its town square, plus a trodden square.
const PATHS = [];
for (const b of BUILDINGS) {
  if (['dock', 'fort', 'ruin'].includes(b.type)) continue;
  let t = null, bd = 1e9;
  for (const tw of [...TOWNS, ...HAMLETS]) { const d = Math.hypot(tw.x - b.x, tw.z - b.z); if (d < bd) { bd = d; t = tw; } }
  if (!t || bd > (t.r || 140) || b.prop || b.type === 'mushrooms') continue;
  const r = b.rot || 0, off = b.small ? 5.5 : ({ inn: 7, chapel: 7, bank: 6, mill: 5, tower: 4, lighthouse: 4 })[b.type] || 5.5;
  PATHS.push([b.x + Math.sin(r) * off, b.z + Math.cos(r) * off, t.x, t.z]);
}
function pathDist(x, z) {
  let best = 1e9;
  for (const t of TOWNS) { const d = Math.hypot(x - t.x, z - t.z) - 11; if (d < best) best = d; }
  for (const t of HAMLETS) { const d = Math.hypot(x - t.x, z - t.z) - 6; if (d < best) best = d; }
  if (best > 160) return best;
  for (const [ax, az, bx, bz] of PATHS) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < best) best = d;
  }
  return best;
}

const col = (h) => new THREE.Color(h);
const P = {
  grass: col(0x41611f), grassDry: col(0x7a7d3c), forest: col(0x2c3f22),
  sand: col(0xa89a74), wetSand: col(0x6f6a55), lakeBed: col(0x8f8a6c),
  rock: col(0x8a8479), rockDark: col(0x676158), cliff: col(0x8c7863), snow: col(0xf2f5f8),
  field1: col(0xa8893a), field2: col(0x7a5c3c), field3: col(0x5a7a26), meadow: col(0x4d6c24),
  tundra: col(0x6b7258), moss: col(0x4d5a3a),
  seaGrass: col(0x5a8a34), dune: col(0xbcac80),
  mud: col(0x4a4630), bog: col(0x3c4a2a), peat: col(0x5a4a34),
  redSand: col(0xc4743c), redRock: col(0x9c4a2c), paleRock: col(0xd9a070),
  ash: col(0x3a3634), basalt: col(0x242222), ember: col(0x6a2a1a),
  road: col(0x8a7556), roadEdge: col(0x6e6a44),
  snowGround: col(0xe8edf2), frostGrass: col(0x8a9478), jungle: col(0x2c5a1c), jungleDeep: col(0x1e4416), jungleMud: col(0x4a3e24),
};

const tmp = new THREE.Color(), tmp2 = new THREE.Color();

// Ground color for a point. y = height, sl = slope (0 flat .. 1 vertical).
export function groundColor(x, y, z, sl, out) {
  const w = regionWeights(x, z);
  const n1 = fbm(x * 0.02, z * 0.02, 3), n2 = noise(x * 0.004 + 40, z * 0.004);

  // Default (mountains / valley grass).
  out.copy(P.grass).lerp(P.grassDry, smoothstep(-0.1, 0.6, n1 * 0.7 + n2 * 0.5) * 0.6);
  out.lerp(P.forest, smoothstep(6, 30, y) * 0.5 * (1 - smoothstep(110, 170, y)));

  if (w.harlow > 0) {
    // Patchwork fields.
    const fx = Math.floor((x + noise(z * 0.01, 1) * 8) / 46), fz = Math.floor((z + noise(x * 0.01, 2) * 8) / 34);
    const hsh = Math.abs(Math.sin(fx * 127.1 + fz * 311.7) * 43758.5) % 1;
    const f = hsh < 0.3 ? P.field1 : hsh < 0.48 ? P.field2 : hsh < 0.7 ? P.field3 : P.meadow;
    tmp.copy(f).multiplyScalar(0.92 + n1 * 0.12);
    out.lerp(tmp, w.harlow * (1 - smoothstep(30, 60, y)));
  }
  if (w.cragholt > 0) {
    tmp.copy(P.tundra).lerp(P.moss, smoothstep(-0.2, 0.4, n2));
    out.lerp(tmp, w.cragholt);
  }
  if (w.saltreach > 0) out.lerp(tmp.copy(P.seaGrass).lerp(P.grassDry, smoothstep(0, 0.7, n1) * 0.5), w.saltreach);
  if (w.mirefen > 0) {
    tmp.copy(P.bog).lerp(P.peat, smoothstep(-0.2, 0.5, n1)).lerp(P.mud, smoothstep(2.0, 0.6, y));
    out.lerp(tmp, w.mirefen);
  }
  if (w.redrock > 0) {
    tmp.copy(P.redSand).lerp(P.paleRock, smoothstep(0.2, 0.8, n1) * 0.4);
    out.lerp(tmp, w.redrock);
  }
  if (w.ashen > 0) {
    tmp.copy(P.ash).lerp(P.basalt, smoothstep(-0.2, 0.4, n2)).lerp(P.ember, smoothstep(0.55, 0.8, n1) * 0.5);
    out.lerp(tmp, w.ashen);
  }

  if (w.frosthelm > 0) {
    // wind-scoured grass low down, snow lying everywhere above the town shelf
    tmp.copy(P.frostGrass).lerp(P.snowGround, smoothstep(60, 95, y + n1 * 30));
    out.lerp(tmp, w.frosthelm);
  }
  if (w.tanglewild > 0) {
    tmp.copy(P.jungle).lerp(P.jungleDeep, smoothstep(-0.2, 0.5, n2)).lerp(P.jungleMud, smoothstep(0.55, 0.85, n1) * 0.6);
    out.lerp(tmp, w.tanglewild);
  }

  // Caves: dark wet stone with pale mineral streaks.
  if (z < -900 && x > 900 && caveAt(x, z)) { out.copy(P.rockDark).lerp(P.basalt, smoothstep(-0.2, 0.5, n2) * 0.6).lerp(P.rock, smoothstep(0.5, 0.8, n1) * 0.5); return out; }
  // Southern islands: each has its own ground.
  const isle = z > 2900 ? seaIsleAt(x, z) : null;
  if (isle?.id === 'gullrest') out.copy(P.seaGrass).lerp(P.grassDry, smoothstep(-0.2, 0.6, n1) * 0.6);
  else if (isle?.id === 'thornwreck') out.copy(P.moss).lerp(P.forest, smoothstep(-0.1, 0.5, n2) * 0.7);
  else if (isle?.id === 'cinder') out.copy(P.ash).lerp(P.basalt, smoothstep(-0.2, 0.4, n2)).lerp(P.ember, smoothstep(0.5, 0.8, n1) * 0.6 + smoothstep(30, 40, y) * 0.5);

  // Beaches and lake beds.
  const sea = seaBlend(x, z);
  const beachTop = isle ? 3.0 : 1.6 + sea * 3 + (w.saltreach || 0) * 2;
  if (!(w.mirefen > 0.5)) out.lerp(sea > 0.1 ? P.dune : P.sand, 1 - smoothstep(beachTop * 0.4, beachTop, y));
  if (y < 0.2) out.copy(P.wetSand).lerp(P.lakeBed, smoothstep(0.2, -6, y));

  // Rock on steep ground and up high.
  const rockAmt = Math.max(smoothstep(0.28, 0.5, sl + n1 * 0.08), smoothstep(190, 260, y + n1 * 40) * (1 - (w.cragholt || 0) * 0.5));
  if (rockAmt > 0) {
    if (w.redrock > 0.3) tmp.copy(P.redRock).lerp(P.paleRock, smoothstep(-0.3, 0.5, n2) * 0.5);
    else if (w.ashen > 0.3) tmp.copy(P.basalt).lerp(P.rockDark, 0.4);
    else {
      tmp.copy(P.rock).lerp(P.rockDark, smoothstep(-0.3, 0.5, n2));
      if (y > 40 && sl > 0.45) tmp.lerp(P.cliff, 0.5);
    }
    out.lerp(tmp, rockAmt);
  }
  // Snow on high ground (not in the badlands or ash).
  const snowLine = 290 - (w.cragholt || 0) * 120 - (w.frosthelm || 0) * 200;
  const snowAmt = smoothstep(snowLine, snowLine + 60, y + n1 * 60) * (1 - smoothstep(0.45, 0.7, sl)) * (1 - (w.redrock || 0)) * (1 - (w.ashen || 0));
  out.lerp(P.snow, snowAmt);

  // Roads.
  const rd = roadInfo(x, z).d;
  if (rd < 6) {
    tmp2.copy(P.road).multiplyScalar(0.9 + n1 * 0.15);
    out.lerp(tmp2, 1 - smoothstep(3, 5.5, rd + n1 * 1.2));
  }
  const pd = pathDist(x, z);
  if (pd < 5) {
    tmp2.copy(P.road).multiplyScalar(0.84 + n1 * 0.18);
    out.lerp(tmp2, (1 - smoothstep(1.2, 4.2, pd + n1 * 1.5)) * 0.9);
  }
  return out;
}
export { pathDist };

// What scenery grows here. Returns null or { kind, density }.
export function floraAt(x, y, z, sl) {
  if (y < 1.8 || sl > 0.42) return null;
  const w = regionWeights(x, z);
  const d0 = fbm(x * 0.008, z * 0.008, 3);
  if (z < -900 && x > 900 && caveAt(x, z)) return null;
  if (z > 2900) {
    const isle = seaIsleAt(x, z);
    if (!isle || y < 3) return null;
    if (isle.id === 'cinder') return d0 > 0.35 && y < 20 ? { kind: 'dead', density: 0.08 } : null;
    if (isle.id === 'thornwreck') return d0 > -0.05 ? { kind: d0 > 0.35 ? 'dead' : 'oak', density: 0.4 } : { kind: 'bush', density: 0.06 };
    return d0 > 0.2 ? { kind: 'pine', density: 0.3 } : { kind: 'bush', density: 0.05 };
  }
  if (w.ashen > 0.5) return d0 > 0.25 ? { kind: 'dead', density: 0.12 } : null;
  if (w.frosthelm > 0.5) return y < 300 && d0 > 0.0 ? { kind: d0 > 0.35 ? 'snowfir' : 'snowspruce', density: 0.4 } : (d0 > -0.2 && y < 240 ? { kind: 'bush', density: 0.03 } : null);
  if (w.tanglewild > 0.5) {
    const d2 = fbm(x * 0.019 + 31.7, z * 0.019 - 12.3, 2);
    if (y < 9 || seaBlend(x, z) > 0.02) return d0 > -0.2 ? { kind: 'palm', density: 0.35 } : null;
    return d0 > -0.55 ? { kind: d2 > 0.3 ? 'palm' : 'jungle', density: d0 > -0.25 ? 0.8 : 0.5 } : { kind: 'bush', density: 0.35 };
  }
  if (w.redrock > 0.5) return d0 > 0.1 ? { kind: 'cactus', density: 0.08 } : { kind: 'scrub', density: 0.05 };
  // Trees grow in stands: d1 picks which kind takes a patch, so woods change as you walk through them.
  const d1 = fbm(x * 0.019 + 31.7, z * 0.019 - 12.3, 2);
  if (w.mirefen > 0.5) return d0 > -0.35 ? { kind: d0 > 0.3 ? 'dead' : d1 > 0.25 ? 'birch' : 'willow', density: d0 > -0.1 ? 0.4 : 0.18 } : { kind: 'bush', density: 0.05 };
  if (w.harlow > 0.5) return d0 > 0.3 ? { kind: d1 > 0.22 ? 'maple' : d1 < -0.25 ? 'birch' : 'oak', density: 0.45 } : (d0 > 0.0 ? (d1 > 0.3 ? { kind: 'poplar', density: 0.14 } : { kind: 'bush', density: 0.04 }) : null);
  if (w.saltreach > 0.5) return d0 > 0.15 ? { kind: d1 > 0.3 ? 'fir' : 'pine', density: 0.4 } : (d0 > -0.1 ? { kind: 'bush', density: 0.05 } : null);
  if (w.cragholt > 0.5) return y < 190 && d0 > 0.1 ? { kind: d1 > 0.1 ? 'spruce' : d1 < -0.3 ? 'pine' : 'fir', density: 0.4 } : null;
  if (y > 240) return null;
  const dens = d0 + 0.25 - (y > 160 ? (y - 160) / 120 : 0);
  if (dens <= 0) return null;
  let kind;
  if (d0 > 0.4 && y < 45) kind = d1 > 0.25 ? 'maple' : d1 < -0.2 ? 'birch' : 'oak';
  else if (y > 110) kind = d1 > 0 ? 'spruce' : 'fir';
  else kind = d1 > 0.3 ? 'spruce' : d1 > 0.05 ? 'fir' : d1 < -0.35 && y < 60 ? 'birch' : 'pine';
  return { kind, density: Math.min(1, dens * 1.4) };
}
