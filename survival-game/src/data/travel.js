// Ways to get around besides walking.
//
// Waystones: touch one to attune it, then step from any attuned stone to another
// for a few sparks. Deepway carts run in old mine tunnels under the hills between
// the big towns, for coins.

export const WAYSTONE_SPARKS = 3;
export const DEEPWAY_FARE = 25;

export const WAYSTONES = [
  { id: 'camp', name: 'Lakeside camp', x: 33, z: 194 },
  { id: 'brookhollow', name: 'Brookhollow', x: 334, z: 44 },
  { id: 'harlow', name: 'Harlow', x: 1964, z: 150 },
  { id: 'cragholt', name: 'Cragholt', x: 164, z: -2050 },
  { id: 'gullport', name: 'Gullport', x: 264, z: 2420 },
  { id: 'mirewatch', name: 'Mirewatch', x: -2036, z: 454 },
  { id: 'dustwell', name: 'Dustwell', x: 2254, z: 2214 },
  { id: 'emberwatch', name: 'Emberwatch Fort', x: -2136, z: -2150 },
];

export const DEEPWAY = [
  { id: 'brookhollow', name: 'Brookhollow', x: 363, z: 5 },
  { id: 'cragholt', name: 'Cragholt', x: 186, z: -2072 },
  { id: 'harlow', name: 'Harlow', x: 1983, z: 125 },
  { id: 'gullport', name: 'Gullport', x: 283, z: 2395 },
  { id: 'dustwell', name: 'Dustwell', x: 2259, z: 2163 },
];

// Cave mouths: each pair links the outside to the inside of a cave.
export const CAVE_MOUTHS = [
  { id: 'glimmerdeep_out', cave: 'glimmerdeep', name: 'Glimmer Deep', x: 350, z: -1850, to: { x: 1100, z: -1015 }, inside: false },
  { id: 'glimmerdeep_in', cave: 'glimmerdeep', name: 'Way out', x: 1100, z: -1004, to: { x: 350, z: -1842 }, inside: true },
];

// Places where players may fight each other (only matters once online play is on).
// Ringed with red banners; you get a warning when you step in or out.
export const PVP_ZONES = [
  { id: 'proving', name: 'The Proving Ring', x: -1840, z: -2040, r: 75 },
];
export const pvpAt = (x, z) => PVP_ZONES.find((p) => Math.hypot(x - p.x, z - p.z) < p.r) || null;
