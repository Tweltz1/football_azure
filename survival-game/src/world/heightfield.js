import { fbm, ridged, noise, smoothstep, lerp } from './noise.js';

// The whole map: 8 km square. Seven regions sit in basins separated by mountains,
// joined by roads through passes. The sea runs along the south edge.
export const WORLD = { half: 4096, water: 0 };

// Region basins: center, inner radius (fully the region), outer radius (fades into mountains).
export const REGIONS = [
  { id: 'mirrormere', name: 'Mirrormere Valley', x: 0, z: 0, r0: 480, r1: 900, level: '1+' },
  { id: 'harlow', name: 'Harlow Fields', x: 1950, z: 150, r0: 750, r1: 1250, level: '5+' },
  { id: 'cragholt', name: 'Cragholt Highlands', x: 150, z: -2050, r0: 650, r1: 1100, level: '20+' },
  { id: 'saltreach', name: 'Saltreach Coast', x: 250, z: 2250, r0: 800, r1: 1300, level: '10+' },
  { id: 'mirefen', name: 'Mirefen', x: -2050, z: 450, r0: 700, r1: 1150, level: '30+' },
  { id: 'redrock', name: 'Redrock Badlands', x: 2250, z: 2200, r0: 650, r1: 1100, level: '40+' },
  { id: 'ashen', name: 'The Ashen Reach', x: -2150, z: -2150, r0: 650, r1: 1100, level: '60+' },
  { id: 'frosthelm', name: 'Frosthelm', x: 2350, z: -2050, r0: 650, r1: 1100, level: '45+' },
  { id: 'tanglewild', name: 'The Tanglewild', x: -2250, z: 2150, r0: 620, r1: 1050, level: '35+' },
];

// Roads (polyline waypoints) linking towns through the passes.
export const ROADS = [
  [[60, 330], [420, 330], [900, 260], [1350, 180], [1750, 160]],          // valley -> Harlow
  [[-180, -120], [-330, -500], [-260, -1000], [-60, -1450], [120, -1800]],   // valley -> Cragholt
  [[40, 420], [80, 900], [180, 1450], [260, 1900]],                          // valley -> Saltreach
  [[-320, 160], [-800, 260], [-1300, 380], [-1750, 430]],                    // valley -> Mirefen
  [[1950, 500], [2100, 1100], [2200, 1750]],                                 // Harlow -> Redrock
  [[700, 2300], [1300, 2250], [1850, 2200]],                                 // Saltreach -> Redrock
  [[-1950, -50], [-2050, -700], [-2100, -1350], [-2120, -1800]],             // Mirefen -> Ashen
  [[2050, 40], [2160, -420], [2170, -1000], [2090, -1450], [2055, -1690]],    // Harlow -> Rimehold, up into Frosthelm
  [[-1990, 540], [-2010, 1000], [-2060, 1450], [-2055, 1840]],                // Mirewatch -> Canopy Hollow, down into the Tanglewild
];

// Town lanes: each main road carries on to the town gate. Kept apart from ROADS so the roadside
// camps and carriage posts are only laid out along the main roads.
export const SPURS = [
  [[420, 330], [380, 200], [352, 116], [338, 66]],              // Brookhollow
  [[346, -12], [420, -70], [480, -118], [525, -152], [546, -171]], // Brookhollow -> Thistlewick Warren
  [[1750, 160], [1850, 150], [1920, 150]],                      // Harlow, west gate
  [[1950, 500], [1960, 330], [1955, 215]],                      // Harlow, south gate
  [[1950, 112], [1950, 62], [1950, 34]],                        // Harlow, north gate -> Harlow Keep
  [[150, -2050], [200, -2070], [232, -2085], [248, -2085]],     // Cragholt -> Stonecrown Hold
  [[245, 2290], [268, 2322], [290, 2328]],                      // Gullport road -> the Gull Tower
  [[-2050, 440], [-2050, 380], [-2050, 350]],                   // Mirewatch -> Reedhall
  [[2250, 2200], [2320, 2200], [2372, 2200]],                   // Dustwell -> Sunspire Palace
  [[120, -1800], [140, -1930], [150, -2015]],                   // Cragholt
  [[260, 1900], [240, 2150], [250, 2385]],                      // Gullport, north
  [[700, 2300], [450, 2380], [330, 2412]],                      // Gullport, east
  [[-1750, 430], [-1900, 440], [-2015, 450]],                   // Mirewatch
  [[2200, 1750], [2240, 1980], [2250, 2165]],                   // Dustwell, north
  [[1850, 2200], [2050, 2200], [2175, 2200]],                   // Dustwell, west
  [[-2120, -1800], [-2140, -1980], [-2150, -2115]],             // Emberwatch Fort
];
const ALL_ROADS = [...ROADS, ...SPURS];

// Mirrormere lake (start).
const LAKE = { x: 0, z: 0, a: 300, b: 175 };
export function lakeR(x, z) {
  const dx = x - LAKE.x, dz = z - LAKE.z;
  const wob = noise(x * 0.0035, z * 0.0035) * 0.13 + noise(x * 0.011, z * 0.011) * 0.04;
  return Math.sqrt((dx / LAKE.a) ** 2 + (dz / LAKE.b) ** 2) + wob;
}

// Lantern Isle: the small training island in the middle of Mirrormere.
export const ISLE = { x: -40, z: -20 };
function isle(x, z, h) {
  const ir = Math.hypot(x - ISLE.x, z - ISLE.z) + noise(x * 0.03, z * 0.03) * 6;
  if (ir > 78) return h;
  const top = 2.3 + fbm(x * 0.03, z * 0.03, 2) * 0.5 + Math.max(0, 1 - Math.hypot(x - ISLE.x + 18, z - ISLE.z + 14) / 22) * 2.2;
  // Grassy top, a sandy beach into shallows, then a shelf down to the lake bed.
  if (ir < 38) return top;
  if (ir < 54) return lerp(top, -2, smoothstep(38, 54, ir));
  return lerp(-2, h, smoothstep(54, 78, ir));
}

function mirrormere(x, z) {
  const r = lakeR(x, z);
  const shore = smoothstep(0.93, 1.1, r);
  const floor = -1.2 - 17 * smoothstep(0.97, 0.35, r);
  let land = 1.4 + fbm(x * 0.006, z * 0.006, 4) * 3.5 + Math.max(0, fbm(x * 0.0021 + 9, z * 0.0021, 4)) * 14;
  land += smoothstep(1.12, 1.9, r) * (14 + fbm(x * 0.004, z * 0.004, 4) * 12);
  // North cliff with the waterfall.
  const north = smoothstep(-0.05, -0.75, z / Math.max(1, Math.hypot(x, z)));
  const span = 1 - smoothstep(120, 330, Math.abs(x + 20));
  const c = north * span;
  if (c > 0) {
    const wall = smoothstep(1.03, 1.16, r);
    const top = 150 + fbm(x * 0.01, z * 0.01, 3) * 10;
    land = lerp(land, Math.max(land, top * wall + land * (1 - wall)), c * (1 - smoothstep(1.6, 2.2, r)));
  }
  const camp = 1 - smoothstep(18, 55, Math.hypot(x - 10, z - 205));
  land = lerp(land, 1.9, camp * shore);
  let h = lerp(floor, land, shore);
  // Brookhollow sits on a flat point that juts into the lake.
  const vill = 1 - smoothstep(48, 92, Math.hypot(x - 335, z - 30));
  h = lerp(h, 2.2 + fbm(x * 0.02, z * 0.02, 2) * 0.5, vill);
  return isle(x, z, h);
}

function harlow(x, z) {
  // Broad rolling farmland with a river running east.
  let h = 6 + fbm(x * 0.0025, z * 0.0025, 4) * 10 + fbm(x * 0.01, z * 0.01, 2) * 1.5;
  const town = 1 - smoothstep(90, 220, Math.hypot(x - 1950, z - 150));
  h = lerp(h, 5, town);
  return h;
}

function cragholt(x, z) {
  // High rocky plateau with sharp peaks and a quarry bowl.
  let h = 95 + fbm(x * 0.004, z * 0.004, 4) * 20 + Math.pow(ridged(x * 0.003, z * 0.003), 2) * 140;
  const town = 1 - smoothstep(70, 180, Math.hypot(x - 150, z + 2050));
  h = lerp(h, 92, town);
  const quarry = 1 - smoothstep(60, 150, Math.hypot(x + 250, z + 2250));
  h -= quarry * 28;
  return h;
}

function saltreach(x, z) {
  // Grassy downs sloping to beaches; the sea is handled by seaLevel().
  let h = 12 + fbm(x * 0.003, z * 0.003, 4) * 12 - smoothstep(1900, 2550, z) * 14;
  const port = 1 - smoothstep(70, 170, Math.hypot(x - 250, z - 2420));
  h = lerp(h, 2.2, port);
  return h;
}

function mirefen(x, z) {
  // Flat bog: pools sit just under the waterline.
  const n = fbm(x * 0.006, z * 0.006, 5);
  let h = 1.0 + n * 3.2 + fbm(x * 0.03, z * 0.03, 2) * 0.4;
  const hamlet = 1 - smoothstep(60, 140, Math.hypot(x + 2050, z - 450));
  h = lerp(h, 2.4, hamlet);
  return h;
}

function redrock(x, z) {
  // Terraced mesas cut by dry canyons.
  const n = fbm(x * 0.0025, z * 0.0025, 4) * 0.5 + 0.5;
  const steps = Math.floor(n * 6) / 6;
  const frac = n * 6 - Math.floor(n * 6);
  let h = 18 + (steps + smoothstep(0.82, 0.98, frac) / 6) * 120;
  const camp = 1 - smoothstep(60, 150, Math.hypot(x - 2250, z - 2200));
  h = lerp(h, 22, camp);
  return h;
}

function ashen(x, z) {
  // Dark broken basalt; lava pools are low spots filled by a lava sheet.
  let h = 30 + fbm(x * 0.004, z * 0.004, 5) * 34 + Math.pow(ridged(x * 0.006, z * 0.006), 3) * 40;
  const fort = 1 - smoothstep(60, 140, Math.hypot(x + 2150, z + 2150));
  h = lerp(h, 40, fort);
  return h;
}

function frosthelm(x, z) {
  // A great snow peak with broken shoulders, and a sheltered shelf for Rimehold under it.
  const d = Math.hypot(x - 2480, z + 2250);
  let h = 70 + fbm(x * 0.004, z * 0.004, 4) * 26 + Math.pow(ridged(x * 0.0035, z * 0.0035), 2) * 110 + Math.pow(Math.max(0, 1 - d / 820), 1.5) * 420;
  const town = 1 - smoothstep(70, 190, Math.hypot(x - 2050, z + 1750));
  return lerp(h, 74, town);
}

function tanglewild(x, z) {
  // Steamy jungle hills cut by green gullies, running down to the southern sea.
  const n = fbm(x * 0.003, z * 0.003, 4);
  let h = 12 + n * 18 + Math.pow(ridged(x * 0.0045, z * 0.0045), 2) * 42 - Math.pow(1 - Math.abs(fbm(x * 0.0018 + 7, z * 0.0018, 2)), 8) * 10;
  const town = 1 - smoothstep(60, 160, Math.hypot(x + 2050, z - 1900));
  return lerp(h, 7, town);
}

const RF = { mirrormere, harlow, cragholt, saltreach, mirefen, redrock, ashen, frosthelm, tanglewild };

function mountains(x, z) {
  // Rolling hill country between the regions, with a few real ridges standing out of it.
  const ridge = Math.pow(Math.max(0, ridged(x * 0.0009, z * 0.0009) - 0.66) / 0.34, 1.6);
  return 24 + fbm(x * 0.0012, z * 0.0012, 4) * 15 + fbm(x * 0.006, z * 0.006, 2) * 2.2 + ridge * 150;
}

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  return [Math.hypot(px - ax - vx * t, pz - az - vz * t), t];
}

// Nearest road: distance and the road's base height there.
export function roadInfo(x, z) {
  let best = 1e9, bh = 0;
  for (const road of ALL_ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [a, b] = [road[i], road[i + 1]];
    // Quick reject
    if (x < Math.min(a[0], b[0]) - 120 || x > Math.max(a[0], b[0]) + 120 || z < Math.min(a[1], b[1]) - 120 || z > Math.max(a[1], b[1]) + 120) continue;
    const [d, t] = segDist(x, z, a[0], a[1], b[0], b[1]);
    if (d < best) {
      best = d;
      const ha = baseHeight(a[0], a[1], true), hb = baseHeight(b[0], b[1], true);
      bh = lerp(ha, hb, t);
    }
  }
  return { d: best, h: bh };
}

// The land is one big island: a rounded, ragged coast with bays and headlands, open sea all round.
// islandN is 0 at the middle and 1 on the shoreline; past 1 is sea.
const LAND = { cx: 0, cz: -150, rx: 3850, rn: 3750, p: 2.4 };
export function islandN(x, z) {
  const a = Math.atan2(z - LAND.cz, x - LAND.cx);
  // Bays and headlands: slow wobble round the coast, plus a finer ragged edge.
  const wob = 1 + noise(Math.cos(a) * 1.3 + 7, Math.sin(a) * 1.3 + 2) * 0.09 + noise(Math.cos(a) * 4 + 1, Math.sin(a) * 4 - 3) * 0.035 + noise(x * 0.004, z * 0.004) * 0.025;
  const nx = Math.abs(x - LAND.cx) / LAND.rx, nz = Math.abs(z - LAND.cz) / LAND.rn;
  return Math.pow(Math.pow(nx, LAND.p) + Math.pow(nz, LAND.p), 1 / LAND.p) / wob;
}
// Far-flung places are pulled in so everything stands on the island (n stays under `keep`).
export function inland(x, z, keep = 0.84) {
  const n = islandN(x, z); if (n <= keep) return null;
  const k = keep / n; return { x: LAND.cx + (x - LAND.cx) * k, z: LAND.cz + (z - LAND.cz) * k };
}

const roadCache = new Map();
function baseHeight(x, z, cache = false) {
  if (cache) {
    const k = x + ',' + z;
    if (roadCache.has(k)) return roadCache.get(k);
    const v = Math.max(2.5, baseHeight(x, z));
    roadCache.set(k, v);
    return v;
  }
  let h = mountains(x, z);
  let wsum = 0;
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z) + noise(x * 0.002 + r.x, z * 0.002) * 160;
    const w = smoothstep(r.r1, r.r0, d);
    if (w <= 0) continue;
    h = lerp(h, RF[r.id](x, z), w);
    wsum = Math.max(wsum, w);
  }
  // The coast: land runs down to a beach, then shelves away into open sea.
  const n = islandN(x, z);
  if (n > 0.9) {
    const beach = 1.2 + fbm(x * 0.01, z * 0.01, 2) * 0.8;
    h = lerp(h, Math.min(h, beach + (1 - n) * 120), smoothstep(0.9, 0.985, n));
    h = lerp(h, -16 + fbm(x * 0.004, z * 0.004, 3) * 4, smoothstep(0.985, 1.06, n));
  }
  return h;
}

// Caves: a sunken hollow deep in the mountains, walled on every side. You only get
// in and out through the cave mouth (see data/travel.js CAVE_MOUTHS).
export const CAVES = [
  { id: 'glimmerdeep', name: 'Glimmer Deep', x: 1100, z: -1100, r: 120, y: 190 },
];
export function caveAt(x, z) {
  for (const c of CAVES) if (Math.hypot(x - c.x, z - c.z) < c.r + 30) return c;
  return null;
}
function cave(x, z, h) {
  for (const c of CAVES) {
    const d = Math.hypot(x - c.x, z - c.z) + noise(x * 0.02, z * 0.02 + c.x) * 14;
    if (d > c.r + 60) continue;
    const floor = c.y + fbm(x * 0.03, z * 0.03, 2) * 1.6 + Math.max(0, fbm(x * 0.012 + 3, z * 0.012, 2)) * 5;
    if (d < c.r) return floor;
    // Sheer walls, then back into the mountain.
    const wall = Math.max(h, c.y + 90);
    if (d < c.r + 18) return lerp(floor, wall, smoothstep(c.r, c.r + 18, d));
    return lerp(wall, Math.max(h, c.y + 60), smoothstep(c.r + 18, c.r + 60, d));
  }
  return h;
}

// Castles stand on a levelled yard.
// Each ruler's seat. rot turns the gate (which faces +z when rot is 0) towards its town.
export const KEEPS = [
  { id: 'harlow_keep', name: 'Harlow Keep', x: 1950, z: 6, r: 34, rot: 0, style: 'stone', town: 'harlow' },
  { id: 'stonecrown', name: 'Stonecrown Hold', x: 268, z: -2085, r: 34, rot: -Math.PI / 2, style: 'hold', town: 'cragholt' },
  { id: 'gull_tower', name: 'The Gull Tower', x: 312, z: 2328, r: 30, rot: -Math.PI / 2, style: 'sea', town: 'gullport' },
  { id: 'reedhall', name: 'Reedhall', x: -2050, z: 325, r: 32, rot: 0, style: 'reed', town: 'mirewatch' },
  { id: 'sunspire', name: 'Sunspire Palace', x: 2392, z: 2200, r: 34, rot: -Math.PI / 2, style: 'sand', town: 'dustwell' },
];
// A spot `out` metres in front of a keep's gate.
export const keepFront = (k, out) => ({ x: k.x + Math.sin(k.rot || 0) * out, z: k.z + Math.cos(k.rot || 0) * out });
function keepYard(x, z, h) {
  for (const k of KEEPS) {
    const d = Math.hypot(x - k.x, z - k.z); if (d > k.r + 26) continue;
    if (k.y == null) { const f = keepFront(k, k.r + 40); k.y = Math.max(height(f.x, f.z), 1.4); }
    return lerp(k.y, h, smoothstep(k.r, k.r + 26, d));
  }
  return h;
}

// Rooms. The inside of a building is its own small floor standing far out in the southern sea, out of sight of
// every shore; a door takes you there and back. Three sizes, a row of each: [first x, step, how many, width, depth].
export const POCKET = { z: 3990, y: 30, rows: [[-3950, 100, 18, 12, 10], [2450, 100, 8, 18, 14], [3290, 110, 12, 26, 20], [-2000, 100, 12, 18, 14]] };
export function pocketSpot(size, i) { const [x0, step, n, w, d] = POCKET.rows[size]; return i < n ? { x: x0 + i * step, z: POCKET.z, w, d } : null; }
export function pocketAt(x, z) {
  if (z < POCKET.z - 15 || z > POCKET.z + 15) return null;
  for (const [x0, step, n, w, d] of POCKET.rows) {
    const i = Math.round((x - x0) / step); if (i < 0 || i >= n) continue;
    const px = x0 + i * step; if (Math.abs(x - px) <= w / 2 + 4.5 && Math.abs(z - POCKET.z) <= d / 2 + 4.5) return { x: px, z: POCKET.z, w, d };
  }
  return null;
}

// Islands off the south coast, reached by boat from Gullport.
export const SEA_ISLES = [
  { id: 'gullrest', name: 'Gullrest Isle', x: 1150, z: 3250, r: 230 },
  { id: 'thornwreck', name: 'Thornwreck', x: -750, z: 3350, r: 260 },
  { id: 'cinder', name: 'Cinder Atoll', x: 320, z: 3720, r: 210 },
];
export function seaIsleAt(x, z) {
  for (const s of SEA_ISLES) if (Math.hypot(x - s.x, z - s.z) < s.r * 1.1) return s;
  return null;
}
function seaIsle(x, z, h) {
  for (const s of SEA_ISLES) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d > s.r * 1.45) continue;
    const ir = d + noise(x * 0.01 + s.x, z * 0.01) * s.r * 0.18;
    let top;
    if (s.id === 'cinder') {
      // A low volcanic cone with a crater at the top.
      const t = Math.max(0, 1 - ir / (s.r * 0.8));
      top = 3 + t * t * 42 - Math.max(0, 1 - ir / (s.r * 0.16)) * 16 + fbm(x * 0.02, z * 0.02, 2) * 1.5;
    } else if (s.id === 'thornwreck') {
      top = 2.6 + Math.max(0, fbm(x * 0.006 + 9, z * 0.006, 3)) * 18 + fbm(x * 0.03, z * 0.03, 2) * 1.2;
    } else {
      top = 2.8 + Math.max(0, 1 - ir / (s.r * 0.7)) * 14 + fbm(x * 0.012, z * 0.012, 3) * 4;
    }
    const core = s.r * 0.72;
    if (ir < core) return Math.max(top, 2.4);
    if (ir < s.r) return lerp(Math.max(top, 2.4), -2.5, smoothstep(core, s.r, ir));
    return lerp(-2.5, h, smoothstep(s.r, s.r * 1.45, ir));
  }
  return h;
}

export function seaBlend(x, z) {
  // Broad bays along the south shore, kept clear of Gullport's harbour.
  const bay = noise(x * 0.0007, 8.1) * 240 * smoothstep(350, 900, Math.abs(x - 250));
  return smoothstep(2520, 2780, z + noise(x * 0.0015, 3.3) * 180 + noise(x * 0.006, 1.7) * 40 + bay);
}

export function height(x, z) {
  let h = baseHeight(x, z);
  const road = roadInfo(x, z);
  if (road.d < 70) {
    const w = 1 - smoothstep(7, 70, road.d);
    h = lerp(h, road.h + fbm(x * 0.01, z * 0.01, 2) * 2, w);
  }
  const sea = seaBlend(x, z);
  if (sea > 0) h = lerp(h, -16 + fbm(x * 0.004, z * 0.004, 3) * 4, sea);
  if (z > POCKET.z - 15) return pocketAt(x, z) ? POCKET.y : h;
  if (z > 2900) h = seaIsle(x, z, h);
  else if (z < -900 && x > 900) h = cave(x, z, h);
  if (KEEPS.some((k) => Math.abs(x - k.x) < k.r + 26 && Math.abs(z - k.z) < k.r + 26)) h = keepYard(x, z, h);
  return h;
}

// Lava fills the low basalt hollows of the Ashen Reach, and nowhere else.
export const LAVA = { x: -2150, z: -2150, r: 620, y: 26 };
export function inLava(x, z, h = height(x, z)) { return h < LAVA.y + 0.4 && (x - LAVA.x) ** 2 + (z - LAVA.z) ** 2 < LAVA.r ** 2; }
export function isRoad(x, z) { return roadInfo(x, z).d < 4.5; }

export function regionAt(x, z) {
  let best = null, bd = 1e9;
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z) / r.r1;
    if (d < bd) { bd = d; best = r; }
  }
  return bd < 1.05 ? best : null;
}

export function regionWeights(x, z) {
  const out = {};
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z) + noise(x * 0.002 + r.x, z * 0.002) * 160;
    out[r.id] = smoothstep(r.r1, r.r0, d);
  }
  return out;
}

export function slope(x, z) {
  const e = 2;
  const dx = height(x + e, z) - height(x - e, z);
  const dz = height(x, z + e) - height(x, z - e);
  return 1 - (2 * e) / Math.hypot(dx, 2 * e, dz);
}

export const SPOTS = {
  camp: { x: 10, z: 205 },
  dock: { x: 8, z: 172 },
  village: { x: 330, z: 30 },
  waterfall: { x: -20, z: -205 },
  isle: { x: -40, z: -20 },
};
