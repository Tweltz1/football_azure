// The whole fair as data: ten areas, what stands where, and what you can bump into. No graphics in here,
// so the tests can walk the same fair the player does. x runs east, z runs south, 1 unit is a metre.
import { QUESTS } from './story.js';
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// need: how many chimes have to be home before the arch into this area opens.
export const AREAS = [
  { id: 'square', name: 'Ticket Square', x0: -38, z0: 62, x1: 38, z1: 104, need: 0, ground: 'stone', A: 0xb3323f, fog: 0x2a2148 },
  { id: 'midway', name: 'The Midway', x0: -38, z0: 4, x1: 38, z1: 62, need: 1, ground: 'stone', A: 0xc9702c, fog: 0x33204a },
  { id: 'court', name: 'Carousel Court', x0: -124, z0: 12, x1: -38, z1: 90, need: 1, ground: 'grass', A: 0xc8434a, fog: 0x34204a },
  { id: 'garden', name: 'Lantern Garden', x0: -124, z0: -62, x1: -38, z1: 12, need: 1, ground: 'grass', A: 0x4f6f3f, fog: 0x1b2f3c },
  { id: 'bigtop', name: 'The Big Top', x0: -38, z0: -62, x1: 38, z1: 4, need: 3, ground: 'grass', A: 0xb3323f, fog: 0x3a1c40 },
  { id: 'pier', name: 'The Long Pier', x0: 38, z0: 20, x1: 124, z1: 104, need: 3, ground: 'boards', A: 0x2f6f9c, fog: 0x16294a },
  { id: 'yard', name: 'Ghost Line Yard', x0: 38, z0: -58, x1: 124, z1: 20, need: 5, ground: 'stone', A: 0x274a58, fog: 0x2d1f42 },
  { id: 'wagons', name: 'The Wagon Camp', x0: -124, z0: -140, x1: -38, z1: -62, need: 5, ground: 'grass', A: 0x3f7f56, fog: 0x1f2a44 },
  { id: 'mirrors', name: 'Mirror Row', x0: 38, z0: -140, x1: 124, z1: -58, need: 7, ground: 'stone', A: 0x5b4a9c, fog: 0x17304a },
  { id: 'tower', name: 'Clock Court', x0: -38, z0: -140, x1: 38, z1: -62, need: 9, ground: 'stone', A: 0x7d1f3a, fog: 0x241a44 },
];
export const area = Object.fromEntries(AREAS.map((a) => [a.id, a]));
export const areaAt = (x, z) => AREAS.find((a) => x >= a.x0 && x < a.x1 && z >= a.z0 && z < a.z1) || null;
export const BOUNDS = { x0: -126, z0: -142, x1: 126, z1: 106 };

// Arches between areas. dir 'x' means you walk through it along x.
export const ARCHES = [
  ['square', 'midway', 0, 62, 'z'], ['midway', 'court', -38, 36, 'x'], ['midway', 'pier', 38, 44, 'x'], ['midway', 'bigtop', 0, 4, 'z'],
  ['court', 'garden', -80, 12, 'z'], ['garden', 'bigtop', -38, -30, 'x'], ['bigtop', 'yard', 38, -14, 'x'], ['pier', 'yard', 89, 20, 'z'],
  ['garden', 'wagons', -80, -62, 'z'], ['wagons', 'tower', -38, -100, 'x'], ['yard', 'mirrors', 80, -58, 'z'], ['mirrors', 'tower', 38, -100, 'x'], ['bigtop', 'tower', 0, -62, 'z'],
].map(([a, b, x, z, dir], i) => ({ id: i, a, b, x, z, dir, need: Math.max(area[a].need, area[b].need), to: area[a].need >= area[b].need ? a : b }));

// Boards over the water. Everything else in the pier area is sea.
export const DECKS = [[38, 20, 64, 104], [64, 52, 104, 60], [104, 46, 122, 66], [84, 20, 94, 94], [78, 86, 102, 98]];
export const isWater = (x, z) => { const a = area.pier; return x >= a.x0 && x < a.x1 + 2 && z >= a.z0 && z < a.z1 + 2 && !DECKS.some(([p, q, r, s]) => x >= p && x < r && z >= q && z < s); };

// Footprints: r (round) or w and d (box). h is how tall it is, for the camera. No footprint: walk through it.
export const KINDS = {
  tent: { r: 3.3, h: 5.6 }, bigtent: { r: 16.2, h: 18, far: 400 }, stall: { w: 3.3, d: 2.1, h: 3.1 }, lamp: { r: 0.22, h: 0 }, tree: { r: 0.45, h: 0 }, poplar: { r: 0.5, h: 0 },
  bench: { w: 1.9, d: 0.7, h: 0 }, table: { r: 0.95, h: 0 }, fountain: { r: 3, h: 0 }, bed: { w: 4, d: 1.5, h: 0 }, topiary: { r: 0.8, h: 0 }, statue: { r: 1, h: 0 },
  crates: { w: 2, d: 1.3, h: 0 }, barrel: { r: 0.42, h: 0 }, balloons: { w: 0.8, d: 0.8, h: 0 }, board: { w: 1.9, d: 0.4, h: 0 }, booth: { w: 2.5, d: 2.5, h: 3.8 }, postbox: { r: 0.4, h: 0 },
  wagon: { w: 5, d: 2.5, h: 3.6 }, fire: { r: 1.6, h: 0 }, wheel: { w: 9, d: 4, h: 0, far: 400 }, carousel: { r: 6.4, h: 7, far: 400 }, organ: { w: 4.2, d: 1.6, h: 3.4 }, bandstand: { r: 0, h: 0 },
  lantern: { r: 0.6, h: 0 }, door: { w: 5, d: 1.6, h: 4.2 }, plinth: { r: 0.55, h: 0 }, tower: { w: 8, d: 8, h: 40, far: 400 }, lighthouse: { r: 2.6, h: 14, far: 400 }, boat: {}, buoy: {},
  striker: { w: 1.7, d: 1.4, h: 0 }, station: { w: 13, d: 5, h: 5.4, far: 160 }, platform: {}, watertank: { r: 1.9, h: 7, far: 160 }, shed: { w: 6, d: 5, h: 4.5 }, signal: { r: 0.2, h: 0 }, tunnel: { w: 3, d: 5, h: 5 },
  mirror: { w: 1.5, d: 0.4, h: 0 }, greenhouse: { w: 7, d: 4.6, h: 4.2 }, mushrooms: {}, flowers: {}, gate: { w: 26, d: 1.6, h: 6, far: 160 }, ring: {}, rig: {}, washing: { w: 0.2, d: 0.2, h: 0 }, bunting: {}, string: {},
  hedge: { w: 2, d: 2, h: 0 }, hedgelong: { w: 5, d: 1.5, h: 0 }, fence: { w: 2, d: 0.2, h: 0 }, rail: { w: 2, d: 0.16, h: 0 }, arch: {}, rock: { r: 0.7, h: 0 }, bottles: { w: 5, d: 2.4, h: 3.4 }, cups: { w: 2.2, d: 1.2, h: 0 }, counter: { w: 5.4, d: 2.4, h: 3.6 }, crystal: { r: 0.4, h: 0 }, tuft: {}, dock: {}, bloom: { r: 0.9, h: 0 }, wall: { w: 2, d: 0.7, h: 0 },
};

// Named places the story, the people and the guide use.
export const SPOTS = {
  start: [0, 97], gate: [0, 99], booth: [-8, 88.5], fountain: [0, 77.5], noticeboard: [9, 89], squareEast: [22, 78], squareWest: [-22, 74], postbox: [17, 95], balloonist: [13, 74.5],
  avenueS: [0, 56], avenue: [0, 33], avenueN: [0, 10], crumb: [-6.2, 36], striker: [-21, 47], bottles: [6, 26.6], prizes: [21, 46.5], wheel: [21, 27], midwayWest: [-24, 26],
  carousel: [-80, 59], organ: [-61, 65.5], bandstand: [-103, 70], tea: [-63, 80], hats: [-55, 27.5], courtNorth: [-80, 20], courtWest: [-112, 52],
  gardenGate: [-50, -20], greenhouse: [-50, -27.5], maze: [-90, -31], pond: [-54, -50], gardenSouth: [-80, 5], gardenNorth: [-80, -58.5],
  ringside: [6, -17], rope: [-22, -6], bigtopEast: [27, -34], bigtopWest: [-27, -34], bigtopNorth: [0, -58],
  quay: [51, 46], pierMid: [76, 56], lighthouse: [108, 60], dock: [97, 94], pierNorth: [89, 26], quaySouth: [50, 98],
  platform: [84, -23.5], station: [70, -9], yardEast: [114, 6], yardNorth: [80, -52], shed: [52, 8], crossing: [58, -36],
  fire: [-82, -98], wagonEast: [-52, -90], fireworks: [-56, -120], wagonWest: [-114, -108], racer: [-62, -72], wagonSouth: [-80, -66],
  cups: [60, -81], vesper: [104, -86], mirrorMid: [80, -98], mirrorNorth: [80, -119], detective: [48, -98],
  court12: [0, -92], towerDoor: [0, -108], towerWest: [-24, -104], towerEast: [24, -104], hands: [0, -106],
};

// The entrances to the twenty puzzle rides: where the door stands and which way it faces.
export const DOORS = [
  [25, 88, -Math.PI / 2], [-27, 16, Math.PI / 2], [80, -130, 0], [-50, -6, -Math.PI / 2 - Math.PI], [52, -48, 0], [52, 92, Math.PI / 2], [-108, 34, Math.PI / 2], [0, -111.5, 0],
  [0, -21, 0], [-114, -80, Math.PI / 2], [-46, -46, -Math.PI / 2], [112, -48, 0], [90, 95.4, Math.PI], [50, -124, 0], [-26, -122, 0], [26, -122, 0],
  [-119, 62, Math.PI / 2], [34, -36, -Math.PI / 2], [-119, -98, Math.PI / 2], [119, -88, -Math.PI / 2],
].map(([x, z, rot], ride) => ({ ride, x, z, rot, at: [x + Math.sin(rot) * 2.6, z + Math.cos(rot) * 2.6] }));

// Lanterns you can travel between once you've lit them.
export const LANTERNS = [
  ['square', 7, 70], ['midway', -6, 49], ['court', -68, 40], ['garden', -58, -14], ['bigtop', 14, -6], ['pier', 58, 66], ['yard', 70, -2], ['wagons', -70, -84], ['mirrors', 72, -72], ['tower', 9, -76],
].map(([id, x, z]) => ({ id, x, z }));

// Two plates and a chest: stand on one, wind back, and stand on the other while your echo holds the first.
export const TWINS = [
  ['square', -30, 96, -20, 98], ['midway', 30, 56, 30, 48], ['court', -116, 82, -106, 84], ['court', -44, 58, -44, 68], ['garden', -120, 6, -110, 6], ['garden', -120, -58, -110, -58], ['bigtop', 32, -56, 24, -58],
  ['pier', 108, 49, 118, 49], ['yard', 118, 14, 108, 14], ['wagons', -118, -134, -108, -134], ['mirrors', 118, -134, 108, -134], ['tower', -32, -70, -24, -68],
].map(([id, ax, az, bx, bz], i) => ({ id: i, area: id, a: [ax, az], b: [bx, bz], chest: [(ax + bx) / 2, (az + bz) / 2 - (i === 7 ? 1 : 1.5)] }));

// Races against your own best run.
export const RACES = [
  { name: 'Once Round the Midway', gold: 25, silver: 31, start: [0, 53], pts: [[13, 38], [13, 10], [0, 8], [-14, 10], [-14, 40], [0, 53]] },
  { name: 'The Horses\' Mile', gold: 31, silver: 38, start: [-80, 64], pts: [[-94, 52], [-80, 36], [-66, 50], [-80, 64], [-100, 60], [-110, 44], [-80, 26]] },
  { name: 'Hedge Dash', gold: 27, silver: 34, start: [-56, -31], pts: [[-90, -31], [-80, -58], [-52, -56], [-56, -31]] },
  { name: 'Round the Big Top', gold: 27, silver: 34, start: [10, -14], pts: [[24, -28], [24, -48], [0, -57.5], [-24, -48], [-24, -28], [-10, -14]] },
  { name: 'Plank Run', gold: 33, silver: 41, start: [60, 56], pts: [[89, 56], [89, 90], [89, 28], [89, 56], [108, 54]] },
  { name: 'Beat the Train', gold: 37, silver: 46, start: [62, -20], pts: [[112, -18], [112, -42], [70, -44], [62, -20], [100, 4]] },
  { name: 'Wagon Slalom', gold: 22, silver: 28, start: [-66, -88], pts: [[-82, -84], [-98, -96], [-90, -112], [-76, -117], [-64, -106], [-66, -88]] },
  { name: 'Every Reflection', gold: 32, silver: 40, start: [76, -66], pts: [[60, -90], [80, -112], [100, -100], [88, -84], [108, -70], [76, -66]] },
];

export function buildMap() {
  const props = [], put = (kind, x, z, rot = 0, o = {}) => { const p = { kind, x, z, rot, ...o }; props.push(p); return p; }, R = rng(4711);
  // ---- Ticket Square ----
  put('gate', 0, 103.4, Math.PI); put('booth', -8, 91.5, 0); put('fountain', 0, 82); put('board', 9, 91, 0); put('postbox', 18.5, 96); put('balloons', 14.5, 76);
  for (const [x, z, r] of [[-6, 82, 1.57], [6, 82, -1.57], [-16, 84, 1.57], [16, 84, -1.57]]) put('bench', x, z, r);
  put('stall', -26, 78, 1.57, { v: 2 }); put('stall', -26, 86, 1.57, { v: 0 }); put('stall', 30, 72, -2.2, { v: 1 }); put('tent', -31, 68, 0, { v: 0 }); put('tent', 32, 98.500, 0, { v: 1 }); put('crates', -33, 91); put('bed', -14, 72, 0.4); put('bed', 14, 70.500, -0.4); put('statue', -18, 97);
  // ---- The Midway ----
  for (const [z, l, r] of [[53, 1, 2], [46, 0, 1], [39.500, -1, 0], [32, -2, 2], [18.500, 2, 0], [11.500, 1, 1]]) { if (l >= 0) put('stall', -9, z, 1.57, { v: l }); put('stall', 9.5, z, -1.57, { v: r }); }
  put('stall', -9, 36, 1.57, { v: 3 }); put('stall', -9, 28.500, 1.57, { v: 4 }); put('stall', -9, 21, 1.57, { v: 0 }); put('bottles', 10, 25.2, -1.57); put('wheel', 24, 18, 0); put('counter', 21, 43.5, 0); put('striker', -21, 43.5, 0);
  put('tent', -30, 55, 0, { v: 2 }); put('tent', -31, 34, 0, { v: 0 }); put('tent', 32, 36, 0, { v: 1 }); put('tent', -17, 9, 0, { v: 3 }); put('balloons', -15.5, 55); put('crates', 16, 57); put('crates', -33, 44); put('barrel', -15, 27); put('barrel', -15.9, 27.6); put('bench', 17, 34, 0); put('bench', -20, 28, 3.14);
  for (const z of [15, 29, 43, 57]) put('string', 0, z, 0, { len: 15 });
  // ---- Carousel Court ----
  put('carousel', -80, 50); put('organ', -61, 62.800, 0); put('bandstand', -103, 74); put('stall', -63, 83.2, 3.14, { v: 5 }); put('wagon', -55, 24, 0, { v: 1 });
  for (const [x, z] of [[-70, 76], [-56, 74], [-74, 82], [-92, 80], [-60, 50], [-52, 46]]) put('table', x, z);
  for (const [x, z, r] of [[-89, 42, 0.8], [-71, 42, -0.8], [-89, 58, 2.3], [-71, 58, -2.3], [-103, 63, 3.14], [-94, 66, 2], [-60, 32, 3.14]]) put('bench', x, z, r);
  for (const [x, z] of [[-92, 26], [-68, 26], [-112, 60], [-48, 40]]) put('topiary', x, z, R() * 6, { v: Math.floor(R() * 3) });
  for (const [x, z, r] of [[-86, 30, 0], [-74, 30, 0], [-98, 50, 1.57], [-90, 70, 0]]) put('bed', x, z, r);
  put('statue', -112, 74); put('tent', -117, 18, 0, { v: 1 }); put('tent', -44, 84, 0, { v: 3 });
  // ---- Lantern Garden: a hedge maze with the moonflower in the middle ----
  put('greenhouse', -50, -32, 0); put('bloom', -90, -33.500); put('statue', -56, 3); put('fountain', -98, 4);
  for (const [x, z] of [[-62, 6], [-68, 1], [-114, 2], [-46, 4], [-52, -58]]) put('topiary', x, z, R() * 6, { v: Math.floor(R() * 3) });
  for (const [x, z, r] of [[-88, 6, 3.14], [-58, -20, 1.57], [-54, -40, 0], [-86.500, -33, -1.57]]) put('bench', x, z, r);
  maze(put);
  // ---- The Big Top ----
  put('bigtent', 0, -38); put('ring', 0, -9); put('rig', -22, -11); put('wagon', 30, -8, 1.57, { v: 0 }); put('wagon', 31, -46, 1.2, { v: 2 }); put('wagon', -31, -48, -1.3, { v: 1 }); put('tent', -31, 0, 0, { v: 0 }); put('stall', 20, -1.500, 3.14, { v: 2 }); put('stall', -12, 0, 3.14, { v: 0 }); put('crates', 26, -20); put('barrel', 24, -22); put('statue', 28, -28); put('topiary', -30, -20, 1, { v: 1 }); put('bench', 10, -3, 2.4); put('bench', -8, -4, 3.7);
  // ---- The Long Pier ----
  put('lighthouse', 116, 56); put('stall', 43, 32, 1.57, { v: 5 }); put('stall', 43, 58, 1.57, { v: 4 }); put('stall', 43, 72, 1.57, { v: 1 }); put('crates', 46, 26); put('crates', 60, 82); put('crates', 81, 89, 1.2); put('barrel', 60, 38); put('barrel', 61, 38.700); put('barrel', 99.500, 88); put('bench', 61, 48, -1.57); put('bench', 61, 62, -1.57); put('bench', 108, 64.500, 3.14); put('tent', 44, 86, 0, { v: 1 }); put('wagon', 47, 101, 0, { v: 3 });
  for (const [x, z, r, v] of [[74, 42, 0.4, 0], [104, 34, 2.1, 1], [72, 74, 1.1, 1], [112, 82, 3.9, 0], [103, 74, 0.2, 0], [70, 98, 5, 1], [118, 32, 1, 0]]) put('boat', x, z, r, { v });
  for (const [x, z] of [[78, 34], [100, 44], [98, 68], [76, 66], [118, 74], [110, 94], [70, 28]]) put('buoy', x, z);
  // ---- Ghost Line Yard ----
  put('station', 72, -14.5, 0); put('platform', 84, -26, 0); put('watertank', 114, -2); put('shed', 48, 13, 0, { v: 0 }); put('shed', 104, -50.500, 0, { v: 1 }); put('tunnel', 40.500, -30, 1.57); put('tunnel', 121.500, -30, -1.57); put('wagon', 100, 10, 0, { v: 2 }); put('wagon', 60, 14, 1.57, { v: 3 }); put('crates', 92, 13); put('crates', 66, -50); put('crates', 116, -16); put('barrel', 96, -16); put('barrel', 97, -15.6); put('bench', 81, -20.500, 0); put('bench', 90, -20.500, 0); put('stall', 118, -38, -1.57, { v: 4 }); put('rock', 42, -52); put('statue', 98, -4);
  for (const [x, z] of [[54, -27], [54, -33], [106, -27], [106, -33]]) put('signal', x, z);
  // ---- The Wagon Camp ----
  put('fire', -82, -102); [[-82, -118, 0], [-96, -114, 0.8], [-102, -101, 1.57], [-96, -88, 2.4], [-68, -114, -0.8], [-62, -101, -1.57]].forEach(([x, z, r], i) => put('wagon', x, z, r, { v: i % 4 })); put('shed', -53, -125, 0, { v: 0 });
  for (const [x, z, r] of [[-86, -99, 2.3], [-78, -99, -2.3], [-86, -106, 0.8], [-78, -106, -0.8]]) put('bench', x, z, r);
  put('washing', -108, -92, 0.3); put('washing', -72, -126, 0.1); put('tent', -112, -122, 0, { v: 3 }); put('tent', -44, -70, 0, { v: 0 }); put('crates', -60, -126); put('crates', -104, -114); put('barrel', -74, -112); put('table', -92, -122); put('topiary', -46, -108, 0, { v: 2 }); put('rig', -100, -130); put('bed', -88, -72, 0); put('balloons', -47, -86);
  // ---- Mirror Row ----
  for (const [x, z, r, v] of [[48, -70, 0.6, 1], [48, -110, 1.57, 5], [66, -104, 0.4, 2], [94, -104, -0.4, 0], [118, -112, -1.57, 1], [94, -76, 2.8, 4]]) put('stall', x, z, r, { v });
  put('tent', 104, -92, 0, { v: 4 }); put('tent', 116, -70, 0, { v: 1 }); put('cups', 60, -83, 0); put('tent', 66, -92, 0, { v: 4 });
  for (const [x, z, r] of [[70, -76, 0.6], [90, -70, -0.5], [74, -88, 1.3], [86, -90, -1.1], [72, -112, 0.3], [88, -112, -0.3], [100, -116, -0.8], [60, -114, 0.8], [112, -100, -1.2], [54, -90, 1], [84, -78, 0], [96, -64, 0.2]]) put('mirror', x, z, r);
  for (const [x, z] of [[78, -84], [64, -72], [98, -82], [70, -98], [92, -98], [82, -118], [110, -124], [58, -104], [104, -74]]) put('crystal', x, z);
  put('bench', 80, -103, 3.14); put('bench', 56, -98, 1.57);
  // ---- Clock Court ----
  put('tower', 0, -119);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put('plinth', Math.sin(a) * 13, -90 - Math.cos(a) * 13, 0, { hour: i || 12 }); }
  for (const s of [-1, 1]) { put('bed', s * 24, -84, 1.57); put('bed', s * 24, -94, 1.57); put('statue', s * 17, -108); put('bench', s * 19.500, -90, -s * 1.57); put('topiary', s * 32, -80, 0, { v: 1 }); put('topiary', s * 32, -110, 0, { v: 0 }); }

  for (const d of DOORS) put('door', d.x, d.z, d.rot, { ride: d.ride });
  for (const l of LANTERNS) put('lantern', l.x, l.z, 0, { id: l.id });
  for (const a of ARCHES) put('arch', a.x, a.z, a.dir === 'x' ? Math.PI / 2 : 0, { arch: a.id });

  // Borders: hedges round grassy places, striped fences round paved ones, always open at the arches.
  const line = (x0, z0, x1, z1, kind, v) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2), rot = x0 === x1 ? Math.PI / 2 : 0;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (ARCHES.some((a) => Math.hypot(a.x - x, a.z - z) < 3.4)) continue; put(kind, x, z, rot, { v }); }
  };
  line(-38, 62, 38, 62, 'fence', 0); line(-38, 4, 38, 4, 'fence', 1); line(-38, 4, -38, 104, 'fence', 1); line(38, 4, 38, 104, 'fence', 2); line(-124, 12, -38, 12, 'hedge'); line(-38, -62, -38, 4, 'hedge'); line(38, -62, 38, 4, 'fence', 3);
  line(38, 20, 124, 20, 'wall'); line(-124, -62, -38, -62, 'hedge'); line(-38, -62, 38, -62, 'fence', 3); line(-38, -140, -38, -62, 'hedge'); line(38, -140, 38, -62, 'fence', 4); line(38, -58, 124, -58, 'wall');
  line(-124, -140, -124, 90, 'hedge'); line(-124, 90, -38, 90, 'hedge'); line(-38, 104, 38, 104, 'fence', 0); line(-124, -140, 124, -140, 'hedge'); line(124, -140, 124, 20, 'wall'); line(38, 104, 64, 104, 'fence', 2);
  // Rails wherever boards meet the sea.
  for (let x = 38; x < 124; x += 2) for (let z = 20; z < 104; z += 2) if (!isWater(x + 1, z + 1)) for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (isWater(x + 1 + dx, z + 1 + dz)) put('rail', x + 1 + dx / 2, z + 1 + dz / 2, dx ? Math.PI / 2 : 0);

  const solid = props.filter((p) => { const k = KINDS[p.kind]; return k.r || k.w; }).map(shape), clear = (x, z, r) => solid.every((c) => gap(c, x, z) > r);
  // Lamps along the walks, then trees, flowers and tufts of grass wherever there is room.
  const near = (x, z, r) => [...Object.values(SPOTS), ...DOORS.map((d) => d.at), ...TWINS.flatMap((t) => [t.a, t.b, t.chest])].some(([a, b]) => Math.hypot(a - x, b - z) < r), taken = [];
  const free = (x, z, r, gapTo) => clear(x, z, r) && !near(x, z, 2.2) && !isWater(x, z) && taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + gapTo);
  const add = (kind, x, z, r, o) => { const p = put(kind, x, z, R() * 6.28, o); taken.push([x, z, r]); if (KINDS[kind].r) solid.push(shape(p)); };
  for (const w of WALKS) for (let i = 0; i < w.length - 1; i++) { const [x0, z0] = w[i], [x1, z1] = w[i + 1], L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L; for (let d = 4, k = 0; d < L; d += 9, k++) { const s = k % 2 ? 3.1 : -3.1, x = x0 + ((x1 - x0) * d) / L + nx * s, z = z0 + ((z1 - z0) * d) / L + nz * s; if (free(x, z, 0.9, 5)) add('lamp', x, z, 0.3, { rot: 0 }); } }
  for (const a of AREAS) {
    const spot = (n, kind, r, space, edge, o = () => ({})) => { for (let i = 0, k = 0; k < n && i < n * 14; i++) { let x = a.x0 + 3 + R() * (a.x1 - a.x0 - 6), z = a.z0 + 3 + R() * (a.z1 - a.z0 - 6); if (edge) { const s = Math.floor(R() * 4); if (s === 0) x = a.x0 + 2.6; if (s === 1) x = a.x1 - 2.6; if (s === 2) z = a.z0 + 2.6; if (s === 3) z = a.z1 - 2.6; } if (WALKS.some((w) => away(w, x, z) < 2.6) || !free(x, z, r, space)) continue; add(kind, x, z, r, o()); k++; } };
    const green = a.ground === 'grass';
    if (a.id !== 'pier') { spot(green ? 20 : 9, 'poplar', 1.1, 2.4, true); spot(green ? 14 : 3, 'tree', 1.6, 3.4, false); }
    if (green) { spot(46, 'flowers', 0.5, 0.5, false, () => ({ v: Math.floor(R() * 4) })); spot(120, 'tuft', 0.3, 0.2, false); spot(10, 'mushrooms', 0.5, 2, false); } else if (a.id !== 'pier') spot(5, 'barrel', 0.7, 4, true);
  }
  // A few trees outside, so the fair sits in a wood.
  for (let i = 0; i < 150; i++) { const s = i % 3, t = R(), x = s === 0 ? -128 - R() * 14 : s === 1 ? 128 + R() * 14 : -124 + t * 248, z = s === 2 ? -144 - R() * 12 : -140 + t * (s ? 158 : 240); put(R() < 0.6 ? 'poplar' : 'tree', x, z, R() * 6); }
  for (let i = 0; i < 30; i++) put('poplar', -124 + i * 2.9 + R(), 94 + R() * 9, R() * 6);
  return props;
}

// Where people walk most: paved, lit, and kept clear.
export const WALKS = [
  [[0, 100], [0, 88]], [[0, 76], [0, 4]], [[0, 88], [6, 82], [0, 76]], [[0, 88], [-7, 82], [0, 76]], [[0, 36], [-38, 36]], [[0, 44], [38, 44]], [[21, 44], [21, 32]], [[-22, 36], [-22, 16]],
  [[-38, 36], [-60, 38], [-68, 50], [-80, 62], [-92, 50], [-80, 38], [-80, 12]], [[-80, 62], [-103, 66]], [[-72, 58], [-61, 68], [-63, 78]], [[-92, 46], [-105, 34]], [[-80, 38], [-68, 44]],
  [[-80, 12], [-80, -4], [-58, -4], [-56, -30], [-38, -30]], [[-56, -30], [-58, -58], [-80, -60], [-80, -62]], [[-80, -4], [-104, -2]],
  [[0, 4], [0, -18]], [[-38, -30], [-26, -30], [-22, -14], [0, -8]], [[38, -14], [22, -14], [0, -8]], [[22, -18], [24, -48], [0, -58], [-24, -48], [-24, -30]], [[0, -58], [0, -62]],
  [[38, 44], [52, 44], [52, 98]], [[52, 56], [106, 56]], [[89, 20], [89, 92]], [[52, 44], [52, 24]],
  [[38, -14], [56, -20], [100, -21]], [[89, 20], [89, 2], [80, -8]], [[58, -20], [58, -44], [80, -46], [80, -58]], [[80, -46], [112, -44]],
  [[-80, -62], [-80, -92]], [[-80, -92], [-92, -102], [-82, -111], [-71, -102], [-80, -92]], [[-71, -100], [-38, -100]], [[-80, -80], [-111, -80]], [[-56, -100], [-56, -118]],
  [[80, -58], [80, -126]], [[80, -98], [38, -98]], [[80, -98], [104, -86]], [[56, -98], [52, -120]], [[74, -84], [60, -80]],
  [[0, -62], [0, -108]], [[-38, -100], [-16, -96]], [[38, -100], [16, -96]], [[-14, -100], [-26, -118]], [[14, -100], [26, -118]],
];
const away = (w, x, z) => { let m = 1e9; for (let i = 0; i < w.length - 1; i++) { const [a, b] = w[i], [c, d] = w[i + 1], L = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)); m = Math.min(m, Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)); } return m; };
export const onWalk = (x, z) => Math.min(...WALKS.map((w) => away(w, x, z)));

// 11 by 9 rooms of hedge, always the same maze, with extra gaps so nobody is stuck in it for long.
function maze(put) {
  const X0 = -119, Z0 = -55, P = 5, W = 11, H = 9, R = rng(20251), seen = new Set(['5,4']), open = new Set(), stack = [[5, 4]], D = [[1, 0], [-1, 0], [0, 1], [0, -1]], key = (x, y, dx, dy) => (dx + dy > 0 ? `${x},${y},${dx},${dy}` : `${x + dx},${y + dy},${-dx},${-dy}`);
  while (stack.length) { const [x, y] = stack.at(-1), o = D.filter(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < W && y + b < H && !seen.has(`${x + a},${y + b}`)); if (!o.length) { stack.pop(); continue; } const [a, b] = o[Math.floor(R() * o.length)]; open.add(key(x, y, a, b)); seen.add(`${x + a},${y + b}`); stack.push([x + a, y + b]); }
  const wall = (x, y, dx, dy) => { const k = key(x, y, dx, dy); if (open.has(k) || R() < 0.2 || (Math.abs(x - 5) <= 1 && Math.abs(x + dx - 5) <= 1 && Math.abs(y - 4) <= 1 && Math.abs(y + dy - 4) <= 1)) return; const cx = X0 + (x + 0.5 + dx / 2) * P, cz = Z0 + (y + 0.5 + dy / 2) * P; put('hedgelong', cx, cz, dx ? Math.PI / 2 : 0); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x < W - 1) wall(x, y, 1, 0); if (y < H - 1) wall(x, y, 0, 1); }
  for (let x = 0; x < W; x++) for (const y of [0, H]) if (x !== 5 && x !== 7) put('hedgelong', X0 + (x + 0.5) * P, Z0 + y * P, 0);
  for (let y = 0; y < H; y++) for (const x of [0, W]) if (y !== 4 && !(x && y === 7)) put('hedgelong', X0 + x * P, Z0 + (y + 0.5) * P, Math.PI / 2);
}

export const shape = (p) => { const k = KINDS[p.kind]; return k.r ? { x: p.x, z: p.z, r: k.r, h: k.h } : { x: p.x, z: p.z, w: k.w / 2, d: k.d / 2, c: Math.cos(p.rot), s: Math.sin(p.rot), h: k.h, R: Math.hypot(k.w, k.d) / 2 }; };
// Twenty-four secrets, each one only for the right kind of mask (see world/masks.js).
export function secrets(ground, minutesAt) {
  const R = rng(733), K = ['leap', 'strong', 'squeeze', 'sniff', 'sight', 'glow'], out = []; const was = ground.chimes; ground.setChimes(99); const F = ground.field(...SPOTS.start), far = [...minutesAt, ...Object.values(SPOTS), ...DOORS.map((d) => d.at), ...TWINS.map((t) => t.chest), ...LANTERNS.map((l) => [l.x, l.z]), ...QUESTS.flatMap((q) => q.steps.flatMap((s) => (s.do === 'get' ? s.at : s.do === 'use' ? [s.at] : [])))];
  const plan = { square: 2, midway: 3, court: 3, garden: 3, bigtop: 2, pier: 2, yard: 3, wagons: 2, mirrors: 2, tower: 2 }; let n = 0;
  for (const a of AREAS) for (let k = 0, t = 0; k < plan[a.id] && t < 6000; t++) { const x = Math.floor(a.x0 + 4 + R() * (a.x1 - a.x0 - 8)) + 0.5, z = Math.floor(a.z0 + 4 + R() * (a.z1 - a.z0 - 8)) + 0.5, c = ground.cell(x, z); if (ground.cells[c] || F[c] >= 1e9 || onWalk(x, z) < 3 || onWalk(x, z) > 14 || ground.near(x, z).some((s) => gap(s, x, z) < 1.5) || far.some(([p, q]) => Math.hypot(p - x, q - z) < 4) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 12)) continue; out.push({ id: n, can: K[n % 6], x, z, area: a.id }); n++; k++; }
  ground.setChimes(was); return out;
}

// How far (x, z) is from the outside of a shape. Negative inside.
export function gap(c, x, z) { const dx = x - c.x, dz = z - c.z; if (c.r) return Math.hypot(dx, dz) - c.r; const u = Math.abs(dx * c.c - dz * c.s) - c.w, v = Math.abs(dx * c.s + dz * c.c) - c.d; return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); }

// ---- Walking about ----
export const BODY = 0.36;
export class Ground {
  constructor(props = buildMap()) {
    this.props = props; this.B = BOUNDS; this.W = this.B.x1 - this.B.x0; this.H = this.B.z1 - this.B.z0; this.bins = new Map(); this.chimes = 0;
    this.shapes = props.filter((p) => { const k = KINDS[p.kind]; return k.r || k.w; }).map(shape);
    // Arch posts, and a gate across each arch that is still shut.
    this.gates = ARCHES.map((a) => { const x = a.dir === 'x'; for (const s of [-3.3, 3.3]) this.shapes.push({ x: a.x + (x ? 0 : s), z: a.z + (x ? s : 0), r: 0.45, h: 0, post: true }); return { x: a.x, z: a.z, w: x ? 0.25 : 3.3, d: x ? 3.3 : 0.25, c: 1, s: 0, h: 0, R: 3.4, need: a.need, gate: true }; });
    this.shapes.push(...this.gates);
    for (const c of this.shapes) { const r = (c.r || c.R) + 1; for (let i = Math.floor((c.x - r) / 6); i <= Math.floor((c.x + r) / 6); i++) for (let j = Math.floor((c.z - r) / 6); j <= Math.floor((c.z + r) / 6); j++) { const k = i * 1000 + j; if (!this.bins.has(k)) this.bins.set(k, []); this.bins.get(k).push(c); } }
    // Routes keep well clear of the gate posts, so the lights lead through the middle of a gate.
    this.static = new Uint8Array(this.W * this.H); this.cells = new Uint8Array(this.W * this.H);
    for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) { const x = this.B.x0 + i + 0.5, z = this.B.z0 + j + 0.5; this.static[j * this.W + i] = !areaAt(x, z) || isWater(x, z) || this.near(x, z).some((c) => !c.gate && gap(c, x, z) < BODY + (c.post ? 0.55 : 0.12)) ? 1 : 0; }
    this.setChimes(0);
  }
  near(x, z) { return this.bins.get(Math.floor(x / 6) * 1000 + Math.floor(z / 6)) || []; }
  setChimes(n) { this.chimes = n; this.fields = new Map(); this.cells.set(this.static); for (const g of this.gates) if (g.need > n) for (let j = Math.floor(g.z - g.d - 1); j <= g.z + g.d + 1; j++) for (let i = Math.floor(g.x - g.w - 1); i <= g.x + g.w + 1; i++) if (gap(g, i + 0.5, j + 0.5) < BODY + 0.3) this.cells[(j - this.B.z0) * this.W + i - this.B.x0] = 1; }
  // Push a body out of whatever it walked into, so it slides along things.
  move(b, dx, dz) {
    const n = Math.ceil(Math.hypot(dx, dz) / 0.2) || 1;
    for (let k = 0; k < n; k++) {
      b.x += dx / n; b.z += dz / n;
      for (let it = 0; it < 3; it++) { let hit = false; for (const c of this.near(b.x, b.z)) { if (c.gate && c.need <= this.chimes) continue; const g = gap(c, b.x, b.z); if (g >= BODY) continue; hit = true; const e = 0.01, nx = gap(c, b.x + e, b.z) - gap(c, b.x - e, b.z), nz = gap(c, b.x, b.z + e) - gap(c, b.x, b.z - e), l = Math.hypot(nx, nz) || 1; b.x += (nx / l) * (BODY - g + 0.001); b.z += (nz / l) * (BODY - g + 0.001); } if (!hit) break; }
    }
    b.x = Math.max(this.B.x0 + 2.500, Math.min(this.B.x1 - 2.500, b.x)); b.z = Math.max(this.B.z0 + 2.500, Math.min(this.B.z1 - 2.500, b.z));
  }
  cell(x, z) { return Math.floor(z - this.B.z0) * this.W + Math.floor(x - this.B.x0); }
  // The nearest square somebody can stand on.
  stand(x, z) { let best = -1, m = 1e9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const c = this.cell(x + i, z + j), d = i * i + j * j; if (d < m && this.cells[c] === 0) { m = d; best = c; } } return best; }
  // Distance to (x, z) from every square: follow it downhill to walk there.
  field(x, z) {
    const goal = this.stand(x, z), hit = this.fields.get(goal); if (hit) return hit;
    const W = this.W, F = new Float32Array(W * this.H).fill(1e9), buckets = [[goal]]; if (goal >= 0) F[goal] = 0; const N = [[1, 10], [-1, 10], [W, 10], [-W, 10], [W + 1, 14], [W - 1, 14], [1 - W, 14], [-W - 1, 14]];
    if (goal >= 0) for (let d = 0; d < buckets.length; d++) for (const c of buckets[d] || []) { if (F[c] !== d) continue; for (const [o, w] of N) { const n = c + o; if (this.cells[n] || (w === 14 && (this.cells[c + (o > 0 ? (o === W + 1 ? 1 : -1) : o === 1 - W ? 1 : -1)] || this.cells[c + (o > 0 ? W : -W)]))) continue; const e = d + w; if (e < F[n]) { F[n] = e; (buckets[e] ||= []).push(n); } } }
    if (this.fields.size > 90) this.fields.delete(this.fields.keys().next().value); this.fields.set(goal, F); F.goal = [x, z]; return F;
  }
  next(F, x, z, look = 3) { let c = this.cell(x, z); if (F[c] >= 1e9) { c = this.stand(x, z); if (c < 0 || F[c] >= 1e9) return null; } for (let k = 0; k < look; k++) { let b = c; for (const o of [1, -1, this.W, -this.W, this.W + 1, this.W - 1, 1 - this.W, -this.W - 1]) if (F[c + o] < F[b]) b = c + o; if (b === c) break; c = b; } return F[c] === 0 ? F.goal : [(c % this.W) + this.B.x0 + 0.5, Math.floor(c / this.W) + this.B.z0 + 0.5]; }
  route(F, x, z, max = 400) { const out = []; let p = [x, z]; for (let i = 0; i < max; i++) { const q = this.next(F, p[0], p[1], 1); if (!q || (q[0] === p[0] && q[1] === p[1])) break; out.push(q); p = q; if (q === F.goal) break; } return out; }
  dist(F, x, z) { const c = this.stand(x, z); return c < 0 ? 1e9 : F[c] / 10; }
}

// The sixty lost minutes: tucked beside things, spread over the fair, always reachable.
export function minutes(ground) {
  const R = rng(1159), out = []; const was = ground.chimes; ground.setChimes(99); const F = ground.field(...SPOTS.start);
  for (const a of AREAS) for (let k = 0, tries = 0; k < 6 && tries < 9000; tries++) { const x = Math.floor(a.x0 + 3 + R() * (a.x1 - a.x0 - 6)) + 0.5, z = Math.floor(a.z0 + 3 + R() * (a.z1 - a.z0 - 6)) + 0.5, c = ground.cell(x, z); if (ground.cells[c] || F[c] >= 1e9) continue; const slack = tries / 9000; if (onWalk(x, z) < 6 * (1 - slack) || !ground.near(x, z).some((s) => gap(s, x, z) < 1.8)) continue; if (out.some((o) => Math.hypot(o[0] - x, o[1] - z) < 15 * (1 - slack))) continue; out.push([x, z, a.id]); k++; }
  ground.setChimes(was); return out;
}
