// Life between the towns. Everything here is generated from the roads and the
// lay of the land, the same way every time: roadside camps, travellers walking
// the roads, peddlers, carriage posts, herds, packs of monsters, resource
// patches and landmarks, plus creatures and resources scattered through the wilds.

import { KEEPS, ROADS, SPURS, REGIONS, height, slope, seaBlend, caveAt, lakeR, isRoad, islandN, inLava } from '../world/heightfield.js';
import { mulberry32 } from '../world/noise.js';
import { TOWN_FOLK, townAt } from './towns.js';
import { FRONTIER_LAND, FRONTIER_RUMOURS } from './frontier.js';

const TOWN_AT = [[330, 30, 'Brookhollow'], [1950, 150, 'Harlow'], [150, -2050, 'Cragholt'], [250, 2420, 'Gullport'], [-2050, 450, 'Mirewatch'], [2250, 2200, 'Dustwell'], [-2150, -2150, 'Emberwatch Fort'], [2050, -1750, 'Rimehold'], [-2050, 1900, 'Canopy Hollow']];

// What lives and grows in each region. Animals are calm, monsters are not.
const LAND = {
  mirrormere: { animals: ['rabbit', 'grouse', 'deer', 'toad', 'boar'], monsters: ['brambling', 'brambling', 'boar', 'wolf'], res: ['pine', 'oak', 'berry', 'herb', 'copper', 'tin', 'flax'], bring: [['pine_logs', 8], ['raw_perch', 5], ['berries', 6], ['copper_ore', 6], ['meat', 4]] },
  harlow: { animals: ['grouse', 'deer', 'rabbit', 'boar'], monsters: ['bandit', 'thornback', 'wolf', 'brambling_raider', 'brambling', 'ogre'], res: ['oak', 'wheat', 'flax', 'berry', 'herb', 'iron', 'maple'], bring: [['oak_logs', 8], ['flour', 6], ['flax', 10], ['iron_ore', 5], ['bread', 4]] },
  saltreach: { animals: ['deer', 'grouse', 'gull', 'boar', 'rabbit'], monsters: ['pirate', 'wolf', 'bandit'], res: ['pine', 'maple', 'herb', 'berry', 'iron', 'coal'], bring: [['raw_cod', 5], ['sea_salt', 6], ['maple_logs', 6], ['cod', 4]] },
  cragholt: { animals: ['goat', 'grouse', 'deer'], monsters: ['wolf', 'bear', 'ridgecat', 'troll', 'golem', 'ogre'], res: ['pine', 'iron', 'coal', 'silver', 'gold', 'gem_rock'], bring: [['iron_ore', 8], ['coal_ore', 6], ['iron_bar', 4], ['silver_ore', 4]] },
  mirefen: { animals: ['toad', 'deer'], monsters: ['wisp', 'lurker', 'wolf', 'bog_troll'], res: ['willow', 'bog_lily', 'herb', 'ironwood'], bring: [['willow_logs', 8], ['raw_eel', 5], ['bog_scales', 3]] },
  redrock: { animals: ['goat', 'thornback'], monsters: ['scorpion', 'raider', 'hyena', 'hyena'], res: ['gold', 'duskite', 'coal', 'iron'], bring: [['gold_ore', 5], ['duskite_ore', 4], ['stew', 3]] },
  ashen: { animals: ['goat'], monsters: ['hound', 'knight', 'drake', 'cinder_troll'], res: ['emberbark', 'obsidian', 'coal', 'emberite'], bring: [['obsidian', 4], ['emberbark_logs', 6], ['ash_pelt', 3]] },
};
Object.assign(LAND, FRONTIER_LAND);
const WILD = { animals: ['deer', 'goat', 'grouse', 'rabbit', 'boar'], monsters: ['wolf', 'bear', 'bandit', 'ridgecat', 'brambling_raider'], res: ['pine', 'oak', 'maple', 'iron', 'coal', 'copper', 'tin', 'berry', 'herb'] };

const NAMES = ['Alder', 'Bess', 'Corin', 'Dalla', 'Edrick', 'Fenna', 'Garrow', 'Hilde', 'Ives', 'Jory', 'Kessa', 'Lorn', 'Mabry', 'Nell', 'Osric', 'Petra', 'Quill', 'Runa', 'Sten', 'Tamsin', 'Ulric', 'Vesna', 'Wend', 'Yara', 'Brannoc', 'Cade', 'Doreth', 'Ansel', 'Mirin', 'Hob', 'Sorrel', 'Tolly', 'Gwen', 'Harl', 'Isolde', 'Jessa', 'Kell', 'Merrit', 'Odo', 'Perrin'];
const SHIRTS = [0x6a4a3a, 0x3a5a6a, 0x5a6a3a, 0x7a3a3a, 0x4a4a6a, 0x8a7a4a, 0x3a6a5a, 0x6a3a5a, 0x505050, 0x9a6a3a];
const HAIR = [0x2a1a10, 0x6a3a1a, 0xb08a4a, 0x8a8a8a, 0x1a1a1a, 0x9a4a2a, 0xd8d0c0];
const TRADES = ['the tinker', 'the drover', 'the woodcutter', 'the pilgrim', 'the trapper', 'the shepherd', 'the prospector', 'the herbalist', 'the carter', 'the hunter'];

const RUMOURS = {
  mirrormere: ['The lake road is safe by day. Keep to it until you can handle a wolf.', 'Old Tusk roots about east of Brookhollow. Hunters go after him in pairs.', 'There is good copper and tin close to the water if you look.'],
  harlow: ['Harlow buys all the flax and wheat anyone can carry.', 'Bandits watch the hill road. They leave you be if you look poor enough.', 'Red Rourke has a camp south of the Harlow road. Bring friends or bring armour.'],
  saltreach: ['Gullport boats go out to three islands, if the skipper trusts you.', 'Pirates come ashore east of the port when the fog is in.', 'Cod run deep off the point. You want a harpoon for the big ones.'],
  cragholt: ['Cragholt pays well for coal. The furnaces never go out.', 'There is a cave mouth in the hills east of town. It glitters inside.', 'Trolls keep to the old quarry. Mostly.'],
  mirefen: ['Do not follow the lights in the fen. They are not lanterns.', 'Willow from the Mirefen makes the best bows this side of the hills.', 'The witch has a hut past Mirewatch. Nobody visits twice.'],
  redrock: ['Carry water in the Badlands, and watch where you put your feet.', 'Raiders hold the mesas south of Dustwell.', 'Something big moves under the sand east of here.'],
  ashen: ['The ground is warm in the Reach. That is not a comfort.', 'The Proving Ring is where fighters settle things. Banners mark the edge.', 'Ember dragons nest west of the fort. You will smell them first.'],
  wild: ['Long way between towns out here. The carriage drivers will take you for a few coins.', 'Wolves hunt these hills. Bears too, if you are unlucky.', 'There is ore in these hills nobody has claimed.'],
};

Object.assign(RUMOURS, FRONTIER_RUMOURS);

function nearestRegion(x, z) {
  let best = null, bd = 1e9;
  for (const r of REGIONS) { const d = Math.hypot(x - r.x, z - r.z) / r.r1; if (d < bd) { bd = d; best = r; } }
  return bd < 1 ? best.id : null;
}
const QUIET = [[550, -175, 75], [925, -455, 80], ...KEEPS.map((k) => [k.x, k.z, 70])];   // hamlets and castles: nothing generated on top of them
const nearTown = (x, z, r) => TOWN_AT.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < r) || QUIET.some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < Math.min(r, tr));
function ok(x, z) {
  if (height(x, z) < 1.4 || slope(x, z) > 0.13) return false;
  if (seaBlend(x, z) > 0 || caveAt(x, z) || z > 2650 || islandN(x, z) > 0.88) return false;
  if (lakeR(x, z) < 1.08) return false;
  const h0 = height(x, z);
  if (inLava(x, z, h0)) return false;
  // A flat pad for a tent or fire, and a way in: a ledge with cliffs on most sides is no camp.
  let steep = 0;
  for (let k = 0; k < 8; k++) {
    const dx = Math.cos(k * Math.PI / 4), dz = Math.sin(k * Math.PI / 4);
    if (Math.abs(height(x + dx * 4, z + dz * 4) - h0) > 1.2) return false;
    if (Math.abs(height(x + dx * 14, z + dz * 14) - h0) > 5) steep++;
  }
  return steep < 4;
}
function settle(x, z, reach = 40) {
  if (ok(x, z)) return [x, z];
  for (let d = 5; d <= reach; d += 5) for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (ok(px, pz)) return [px, pz];
  }
  return null;
}
function roadDist(x, z) {
  let best = 1e9;
  for (const road of [...ROADS, ...SPURS]) for (let i = 0; i < road.length - 1; i++) {
    const [ax, az] = road[i], [bx, bz] = road[i + 1];
    const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return best;
}

// A point a given distance along a road, with the direction the road runs there.
function along(road, s) {
  for (let i = 0; i < road.length - 1; i++) {
    const [ax, az] = road[i], [bx, bz] = road[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (s <= L || i === road.length - 2) { const t = Math.min(1, s / L); return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L }; }
    s -= L;
  }
}
const roadLen = (road) => road.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - road[i][0], p[1] - road[i][1]), 0);

// Names for the old places you can stumble on. Each one is found once and written into your journal.
const PLACE_A = ['Grey', 'Whisper', 'Hollow', 'Lantern', 'Thorn', 'Raven', 'Ember', 'Moss', 'Widow', 'Salt', 'Amber', 'Frost', 'Wander', 'Heron', 'Bramble', 'Ash', 'Dusk', 'Fallow', 'Marrow', 'Starling', 'Copper', 'Linden', 'Otter', 'Kestrel'];
const PLACE_B = { stones: ['Stones', 'Ring', 'Sisters', 'Teeth', 'Watchers'], ruin: ['Ruin', 'Keep', 'Hall', 'Tower', 'Steading'], well: ['Well', 'Spring', 'Cistern'], shrine: ['Shrine', 'Altar', 'Waymark'] };
const usedPlaces = new Set();
function placeName(type, n) {
  const B = PLACE_B[type] || PLACE_B.stones;
  for (let k = 0; k < 200; k++) { const nm = `${PLACE_A[(n * 7 + k * 5) % PLACE_A.length]} ${B[(n + k) % B.length]}`; if (!usedPlaces.has(nm)) { usedPlaces.add(nm); return nm; } }
  return `Old ${B[0]} ${n}`;
}

export function buildWayside(MONSTERS, taken = []) {
  const clear = (x, z, d) => taken.every((t) => Math.hypot(t.x - x, t.z - z) > d);
  const r = mulberry32(4711);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const out = { npcs: [], spawns: [], resources: [], buildings: [], stations: [], coaches: [], shops: {} };
  let n = 0;
  const person = (x, z, extra = {}) => {
    const name = extra.name || `${NAMES[n % NAMES.length]} ${TRADES[(n * 7) % TRADES.length]}`;
    const npc = { id: `way_${n++}`, x, z, look: { shirt: pick(SHIRTS), hair: pick(HAIR) }, ...extra, name };
    out.npcs.push(npc); taken.push({ x, z });
    return npc;
  };
  const errand = (land, x, z, reg) => {
    const id = `errand_${n}`;
    if (r() < 0.5 && land.bring) {
      const [item, count] = pick(land.bring);
      return { id, kind: 'bring', item, n: count };
    }
    const m = pick(land.monsters.concat(land.animals));
    return { id, kind: 'kill', m, n: 3 + Math.floor(r() * 4), near: { x, z } };
  };
  const rumour = (reg) => RUMOURS[reg || 'wild'];

  // Carriage posts: one by every town and the lakeside camp, and more along the long roads.
  const coach = (x, z, rot, name, town) => {
    let spot = null;
    for (let d = 0; d <= 70 && !spot; d += 6) for (let k = 0; k < 10 && !spot; k++) {
      const q = k / 10 * Math.PI * 2, px = x + Math.cos(q) * d, pz = z + Math.sin(q) * d;
      if (ok(px, pz) && clear(px, pz, 13) && roadDist(px, pz) > 7) spot = [px, pz];
    }
    if (!spot) return;
    taken.push({ x: spot[0], z: spot[1] });
    out.buildings.push({ type: 'carriage', x: spot[0], z: spot[1], rot });
    const d = person(spot[0] + Math.sin(rot) * 3.6 + Math.cos(rot) * 2.4, spot[1] + Math.cos(rot) * 3.6 - Math.sin(rot) * 2.4, { name: `Coachman ${NAMES[(n * 3 + 5) % NAMES.length]}`, coach: name, stay: true });
    out.coaches.push({ id: d.id, name, town: !!town, x: d.x, z: d.z });
  };
  for (const [tx, tz, tname] of TOWN_AT) coach(tx - 22, tz + 26, 0.6, tname, true);
  coach(44, 214, 1.2, 'Lakeside camp', true);

  ROADS.forEach((road, ri) => {
    const L = roadLen(road);
    const a = TOWN_AT.reduce((b, t) => (Math.hypot(t[0] - road[0][0], t[1] - road[0][1]) < Math.hypot(b[0] - road[0][0], b[1] - road[0][1]) ? t : b));
    const e = road[road.length - 1];
    const b = TOWN_AT.reduce((c, t) => (Math.hypot(t[0] - e[0], t[1] - e[1]) < Math.hypot(c[0] - e[0], c[1] - e[1]) ? t : c));
    const stops = Math.floor(L / 85);
    const coachAt = L > 1300 ? [Math.round(stops / 3), Math.round(stops * 2 / 3)] : [Math.round(stops / 2)];
    const kinds = ['camp', 'herd', 'patch', 'traveller', 'pack', 'landmark', 'peddler', 'herd', 'patch', 'camp', 'pack', 'traveller'];
    for (let k = 1; k < stops; k++) {
      const p = along(road, k * L / stops + (r() - 0.5) * 30);
      const side = (k + ri) % 2 ? 1 : -1;
      const off = (d, fwd = 0) => [p.x - p.tz * side * d + p.tx * fwd, p.z + p.tx * side * d + p.tz * fwd];
      if (nearTown(p.x, p.z, 150)) continue;
      const reg = nearestRegion(p.x, p.z), land = LAND[reg] || WILD;
      const rot = Math.atan2(p.tx, p.tz);
      if (coachAt.includes(k)) {
        const [cx, cz] = off(9);
        coach(cx, cz, rot, `${a[2]} to ${b[2]} road`, false);
        out.buildings.push({ type: 'signpost', x: off(6, 8)[0], z: off(6, 8)[1], rot });
        continue;
      }
      const kind = kinds[(k * 5 + ri * 3) % kinds.length];
      if (kind === 'camp') {
        const t = settle(...off(17)); const f = settle(...off(10, 2)); const s = settle(...off(9, -3));
        if (!t || !f || !s) continue;
        out.buildings.push({ type: 'tent', x: t[0], z: t[1], rot: rot + (side > 0 ? -Math.PI / 2 : Math.PI / 2), color: pick([0xc8b89a, 0x9aa08a, 0xb89a7a, 0x8a9aa8]) });
        out.stations.push({ kind: 'campfire', x: f[0], z: f[1] });
        person(s[0], s[1], { errand: errand(land, p.x, p.z, reg), talk: rumour(reg), stay: true });
        if (r() < 0.5) { const s2 = settle(...off(12, 5)); if (s2) person(s2[0], s2[1], { talk: rumour(reg) }); }
      } else if (kind === 'traveller') {
        // Someone walking this stretch of road, there and back.
        const s0 = Math.max(20, k * L / stops - 90), s1 = Math.min(L - 20, k * L / stops + 90), pts = [];
        for (let s = s0; s <= s1; s += 15) { const q = along(road, s); pts.push([q.x + q.tz * 1.5, q.z - q.tx * 1.5]); }
        person(pts[0][0], pts[0][1], { patrol: pts, talk: rumour(reg), errand: r() < 0.35 ? errand(land, p.x, p.z, reg) : null });
      } else if (kind === 'peddler') {
        const c = settle(...off(9)); const s = settle(...off(7, 3.5));
        if (!c || !s) continue;
        out.buildings.push({ type: 'cart', x: c[0], z: c[1], rot });
        person(s[0], s[1], { name: `${NAMES[(n * 5 + 2) % NAMES.length]} the peddler`, shop: 'peddler', talk: ['Cheaper than walking back to town, friend.', 'I buy as well as sell. Lighten your pack.'], stay: true });
      } else if (kind === 'herd') {
        const c = settle(...off(26), 60); if (c) out.spawns.push({ m: pick(land.animals), x: c[0], z: c[1], n: 4 + Math.floor(r() * 3), r: 20 });
      } else if (kind === 'pack') {
        const c = settle(...off(42), 60); if (c) out.spawns.push({ m: pick(land.monsters), x: c[0], z: c[1], n: 3 + Math.floor(r() * 2), r: 20 });
      } else if (kind === 'patch') {
        const c = settle(...off(17), 30); if (c) out.resources.push({ kind: pick(land.res), x: c[0], z: c[1], n: 4 + Math.floor(r() * 3), r: 15 });
      } else {
        const c = settle(...off(13)); if (!c) continue;
        const lt = pick(['stones', 'well', 'signpost', 'shrine']);
        out.buildings.push({ type: lt, x: c[0], z: c[1], rot, place: lt === 'signpost' ? null : placeName(lt, out.buildings.length) });
      }
    }
    // Small things all along the verge so no stretch of road is empty.
    const DRESS = { harlow: ['fence', 'hay', 'fence', 'lamp', 'flowers', 'logpile'], cragholt: ['boulder', 'milestone', 'lamp', 'logpile', 'boulder'], redrock: ['boulder', 'milestone', 'bones', 'boulder'], ashen: ['boulder', 'bones', 'milestone', 'boulder'], mirefen: ['lamp', 'logpile', 'milestone', 'fence'], saltreach: ['fence', 'lamp', 'flowers', 'milestone', 'boulder'] };
    for (let s = 30; s < L - 30; s += 19 + r() * 9) {
      const q = along(road, s), side = r() < 0.5 ? 1 : -1, d = 6.2 + r() * 2.5;
      const x = q.x - q.tz * side * d, z = q.z + q.tx * side * d;
      if (nearTown(x, z, 120) || !ok(x, z) || !clear(x, z, 5)) continue;
      const reg = nearestRegion(x, z);
      const type = pick(DRESS[reg] || ['fence', 'milestone', 'lamp', 'logpile', 'flowers', 'boulder', 'fence']);
      out.buildings.push({ type, x, z, rot: Math.atan2(q.tx, q.tz) + (type === 'fence' ? 0 : r() * 0.6), prop: true });
      taken.push({ x, z });
    }
    // A signpost where each road sets out.
    for (const s of [18, L - 18]) { const q = along(road, s); const c = settle(q.x - q.tz * 6, q.z + q.tx * 6, 20); if (c && !nearTown(c[0], c[1], 60)) out.buildings.push({ type: 'signpost', x: c[0], z: c[1], rot: Math.atan2(q.tx, q.tz) }); }
  });

  // The wilds: something to find every couple of hundred paces off the roads, and often a second
  // thing close by, so open country always has something on the horizon worth walking to.
  const STEP = 180; // closer together, so there is always something over the next rise
  const CAMPS = {
    hunter: { trade: 'the hunter', props: ['logpile', 'bones'], tent: 0x7a6a4a, life: 'animals', say: ['Deer come down to the grass at dusk. Sit still and they walk right past.', 'I dry the meat on that rack. Do not touch the rack.'] },
    woodcutter: { trade: 'the woodcutter', props: ['logpile', 'logpile'], tent: 0x6a7a5a, life: 'trees', say: ['I fell a tree a day and plant two. The forest is winning.', 'Mind your feet. The axe is sharper than it looks, and it looks sharp.'] },
    prospector: { trade: 'the prospector', props: ['cart', 'stones'], tent: 0x8a7a6a, life: 'rocks', say: ['There is ore in these hills. I can smell it. Smells like money.', 'Dig where the grass grows thin. That is my whole secret.'] },
    herbalist: { trade: 'the herbalist', props: ['flowers', 'flowers'], tent: 0x6a5a7a, life: 'herbs', say: ['Half these plants heal you. The other half teach you a lesson.', 'Pick the leaves, leave the roots. Then there is more next year.'] },
  };
  const ROCKS = { mirrormere: ['copper', 'tin'], harlow: ['iron', 'copper'], saltreach: ['iron', 'coal'], cragholt: ['iron', 'coal', 'silver'], mirefen: ['iron'], redrock: ['gold', 'iron', 'duskite'], ashen: ['coal', 'obsidian'] };
  const TREES = { mirrormere: ['pine', 'oak'], harlow: ['oak', 'maple'], saltreach: ['pine', 'maple'], cragholt: ['pine'], mirefen: ['willow'], redrock: ['pine'], ashen: ['emberbark'] };
  for (let gz = -3700; gz <= 2600; gz += STEP) for (let gx = -3800; gx <= 3800; gx += STEP) {
    const x0 = gx + (r() - 0.5) * STEP * 0.7, z0 = gz + (r() - 0.5) * STEP * 0.7, roll = r(), roll2 = r(), roll3 = r();
    if (nearTown(x0, z0, 170) || roadDist(x0, z0) < 55) continue;
    const c = settle(x0, z0, 70); if (!c) continue;
    const reg = nearestRegion(c[0], c[1]), land = LAND[reg] || WILD;
    if (roll < 0.26) out.spawns.push({ m: pick(land.animals), x: c[0], z: c[1], n: 4 + Math.floor(roll2 * 3), r: 40 });
    else if (roll < 0.44) out.spawns.push({ m: pick(land.monsters), x: c[0], z: c[1], n: 3 + Math.floor(roll2 * 3), r: 36 });
    else if (roll < 0.66) out.resources.push({ kind: pick(land.res), x: c[0], z: c[1], n: 4 + Math.floor(roll2 * 4), r: 18 });
    else if (roll < 0.86) {
      // A camp: someone living rough by their trade, with that trade's work all round them.
      const f = settle(c[0] + 5, c[1] + 2, 20), t = settle(c[0] - 6, c[1] - 5, 20);
      if (!f || !t) continue;
      const kind = pick(Object.keys(CAMPS)), C = CAMPS[kind];
      out.buildings.push({ type: 'tent', x: t[0], z: t[1], rot: roll2 * 6, color: C.tent });
      out.stations.push({ kind: 'campfire', x: f[0], z: f[1] });
      C.props.forEach((pt, i) => { const q = settle(c[0] + (i ? 7 : -3), c[1] + (i ? -6 : 8), 6); if (q) out.buildings.push({ type: pt, x: q[0], z: q[1], rot: roll3 * 6 + i, prop: pt !== 'cart' && pt !== 'stones', ...(pt === 'stones' ? { place: placeName('stones', out.buildings.length) } : {}) }); });
      person(c[0], c[1], { name: `${NAMES[n % NAMES.length]} ${C.trade}`, errand: errand(land, c[0], c[1], reg), talk: [...C.say, ...rumour(reg)], stay: true });
      const lx = c[0] + 26 * Math.cos(roll3 * 6), lz = c[1] + 26 * Math.sin(roll3 * 6);
      if (C.life === 'animals') out.spawns.push({ m: pick(land.animals), x: lx, z: lz, n: 5, r: 22 });
      else if (C.life === 'trees') out.resources.push({ kind: pick(TREES[reg] || ['pine']), x: lx, z: lz, n: 6, r: 14 });
      else if (C.life === 'rocks') out.resources.push({ kind: pick(ROCKS[reg] || ['iron']), x: lx, z: lz, n: 5, r: 10 });
      else out.resources.push({ kind: reg === 'mirefen' ? 'bog_lily' : pick(['herb', 'berry', 'flax']), x: lx, z: lz, n: 5, r: 12 });
    } else if (roll < 0.93) {
      // An outlaw camp: dark tents round a fire, and the people who own them do not want visitors.
      const f = settle(c[0] + 4, c[1] + 3, 20), m = pick(land.monsters.filter((x) => /bandit|raider|pirate|brambling/.test(x)).concat(['bandit']));
      if (!f) continue;
      for (const [dx, dz] of [[-6, -4], [7, -5]]) { const t = settle(c[0] + dx, c[1] + dz, 8); if (t) out.buildings.push({ type: 'tent', x: t[0], z: t[1], rot: dx, color: 0x3a3028 }); }
      out.stations.push({ kind: 'campfire', x: f[0], z: f[1] });
      out.buildings.push({ type: 'bones', x: c[0] - 2, z: c[1] + 7, rot: roll2 * 6, prop: true });
      out.spawns.push({ m, x: c[0], z: c[1], n: 3, r: 12 });
    } else {
      // Old stones with something guarding them and something worth digging nearby.
      { const lt = roll2 < 0.5 ? 'stones' : 'ruin'; out.buildings.push({ type: lt, x: c[0], z: c[1], rot: roll2 * 6, place: placeName(lt, out.buildings.length) }); }
      out.spawns.push({ m: pick(land.monsters), x: c[0] + 14, z: c[1] + 8, n: 3, r: 22 });
      out.resources.push({ kind: pick(land.res), x: c[0] - 16, z: c[1] + 10, n: 4, r: 12 });
    }
    // and often something small close by: a few animals grazing, or a patch to pick
    if (roll3 < 0.45) { const q = settle(c[0] + 45 * Math.sin(roll2 * 9), c[1] + 45 * Math.cos(roll2 * 9), 30); if (q) { if (roll3 < 0.25) out.spawns.push({ m: pick(land.animals), x: q[0], z: q[1], n: 3, r: 18 }); else out.resources.push({ kind: pick(land.res), x: q[0], z: q[1], n: 3, r: 10 }); } }
  }
  out.shops.peddler = { name: "Peddler's cart", stock: ['bread', 'stew', 'berry_pie', 'tinderbox', 'bait', 'sparks', 'jug', 'thread', 'needle', 'bronze_arrows', 'iron_arrows', 'knife', 'net'] };
  // Give kill errands a monster that really exists.
  for (const p of out.npcs) if (p.errand?.kind === 'kill' && !MONSTERS[p.errand.m]) p.errand = null;
  // ----- Road life: more people on the move, small animals in the verge and dressing on the other
  // side too, so there is always something in view while you travel.
  ROADS.forEach((road, ri) => {
    const L = roadLen(road);
    for (let s0 = 150 + ri * 20; s0 < L - 120; s0 += 230) {
      const pts = []; for (let s = s0 - 70; s <= s0 + 70; s += 14) { const q = along(road, s); pts.push([q.x - q.tz * 1.6, q.z + q.tx * 1.6]); }
      const q0 = along(road, s0), reg = nearestRegion(q0.x, q0.z);
      if (pts.every(([x, z]) => height(x, z) > 1.2)) person(pts[0][0], pts[0][1], { patrol: pts, talk: rumour(reg) });
    }
    for (let s0 = 90 + ri * 15; s0 < L - 60; s0 += 170) {
      const q = along(road, s0), side = (Math.round(s0 / 170) + ri) % 2 ? 1 : -1, d = 16 + r() * 8;
      const c = settle(q.x - q.tz * side * d, q.z + q.tx * side * d, 14);
      const land = LAND[nearestRegion(q.x, q.z)] || WILD;
      if (c && !nearTown(c[0], c[1], 110)) out.spawns.push({ m: land.animals[Math.floor(r() * land.animals.length)], x: c[0], z: c[1], n: 3, r: 9 });
    }
    for (let s = 40; s < L - 30; s += 26 + r() * 10) {
      const q = along(road, s), side = r() < 0.5 ? 1 : -1, d = 6.4 + r() * 3;
      const x = q.x - q.tz * side * d, z = q.z + q.tx * side * d;
      if (nearTown(x, z, 120) || !ok(x, z) || !clear(x, z, 6)) continue;
      const type = pick(['fence', 'milestone', 'lamp', 'flowers', 'logpile', 'fence', 'boulder']);
      out.buildings.push({ type, x, z, rot: Math.atan2(q.tx, q.tz) + (type === 'fence' ? 0 : r() * 0.6), prop: true });
      taken.push({ x, z });
    }
  });

  // ----- Town lanes: fenced on both sides with a lamp every so often, the way into every town.
  for (const lane of SPURS) for (let i = 1; i < lane.length; i++) {
    const [ax, az] = lane[i - 1], [bx, bz] = lane[i], L = Math.hypot(bx - ax, bz - az), dir = Math.atan2(bx - ax, bz - az);
    for (let d = 5, k = 0; d < L - 3; d += 7.4, k++) {
      const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L;
      const dt = Math.min(...TOWN_AT.map(([tx, tz]) => Math.hypot(x - tx, z - tz)));
      if ((dt > 80 && dt < 104) || (dt > 240 && k % 4)) continue;
      for (const sd of [-1, 1]) {
        const px = x + Math.cos(dir) * sd * 6.4, pz = z - Math.sin(dir) * sd * 6.4;
        if (height(px, pz) < 1.2 || !clear(px, pz, 3)) continue;
        const gap = (k + (sd > 0 ? 2 : 0)) % 5 === 4;
        out.buildings.push(gap ? { type: 'lamp', x: px, z: pz, rot: dir, prop: true } : { type: 'fence', x: px, z: pz, rot: dir, prop: true });
        taken.push({ x: px, z: pz });
      }
    }
  }

  // ----- Town life: each town gets a low stone wall with gates on the roads, banners in its own colour,
  // people going about their day, and hens scratching about the edge.
  const TOWN_COL = [0x2f5fa8, 0xb8902a, 0x8a2f2f, 0x2a8a8a, 0x5a7a2a, 0xb85a22, 0x6a3a8a, 0x8a8a8a];
  const TOWN_TALK = ['Morning. Mind the hens.', 'Market is busy today.', 'Have you been up to the old stones?', 'They say the carriage is quicker than it looks.', 'My knees say rain. My knees are usually wrong.', 'If you fish, the inn buys. If you chop, the smith buys.', 'New here? The inn keeps a hearth chest for travellers.', 'I heard something big was seen off the road.', 'Keep your coin close and your axe closer.', 'Lovely day for it. Whatever it is.'];
  TOWN_AT.forEach(([tx, tz, tname], ti) => {
    const R = 92, seg = 12, nSeg = Math.floor(Math.PI * 2 * R / (seg + 0.6));
    const gates = [];
    // A gate sits squarely where a lane crosses the wall: the middle of each run of road along the ring.
    const on = []; for (let k = 0; k < 360; k++) { const a = k / 360 * Math.PI * 2; on.push(isRoad(tx + Math.sin(a) * R, tz + Math.cos(a) * R)); }
    const start = on.indexOf(false);
    if (start >= 0) for (let q = 0, run = -1; q <= 360; q++) {
      const k = (start + q) % 360;
      if (on[k] && q < 360) { if (run < 0) run = q; continue; }
      if (run >= 0) { const a = (start + (run + q - 1) / 2) / 360 * Math.PI * 2; gates.push({ x: tx + Math.sin(a) * R, z: tz + Math.cos(a) * R, a }); run = -1; }
    }
    if (!gates.length) {
      // No road runs through the wall: open a gate on the side facing the nearest road, and one opposite.
      let bd = 1e9, ba = 0;
      for (const road of ROADS) for (const [px, pz] of road) { const d = Math.hypot(px - tx, pz - tz); if (d < bd) { bd = d; ba = Math.atan2(px - tx, pz - tz); } }
      for (const a of [ba, ba + Math.PI]) gates.push({ x: tx + Math.sin(a) * R, z: tz + Math.cos(a) * R, a });
    }
    for (const g of gates) {
      for (const sd of [-1, 1]) {
        const x = g.x + Math.cos(g.a) * sd * 6.6, z = g.z - Math.sin(g.a) * sd * 6.6;
        if (height(x, z) > 1.2) out.buildings.push({ type: 'gatepost', x, z, rot: g.a, color: TOWN_COL[ti % TOWN_COL.length], prop: true });
      }
    }
    for (const g of gates) out.buildings.push({ type: 'gatearch', x: g.x, z: g.z, rot: g.a, color: TOWN_COL[ti % TOWN_COL.length], prop: true });
    for (let k = 0; k < nSeg; k++) {
      const a = k / nSeg * Math.PI * 2, x = tx + Math.sin(a) * R, z = tz + Math.cos(a) * R;
      if (gates.some((g) => Math.hypot(g.x - x, g.z - z) < 13.5) || !ok(x, z) || slope(x, z) > 0.16 || isRoad(x, z) || !clear(x, z, 7)) continue;
      // leave the odd gap so the wall looks old and you can slip through
      if ((k + ti) % 5 === 0) continue;
      out.buildings.push({ type: 'wall', x, z, rot: a + Math.PI / 2, prop: true });
      taken.push({ x, z });
    }
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2 + ti, c = settle(tx + Math.sin(a) * 34, tz + Math.cos(a) * 34, 14);
      if (c) { out.buildings.push({ type: 'banner', x: c[0], z: c[1], rot: a, color: TOWN_COL[ti % TOWN_COL.length], prop: true }); taken.push({ x: c[0], z: c[1] }); }
    }
    // More homes around the edge, each with a bit of fence, so the town reads as a town.
    const WALLS = [0x8a6a48, 0x7a5236, 0x9a8a6a, 0xb8a888, 0x6f5a44], ROOFS = [0x7a2f2a, 0x3f5a3a, 0x3a3f4a, 0x5b2b25, 0x6a5a2a];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + ti * 0.7 + r() * 0.3, d = 48 + r() * 28;
      const x = tx + Math.sin(a) * d, z = tz + Math.cos(a) * d;
      if (!ok(x, z) || slope(x, z) > 0.1 || !clear(x, z, 15) || isRoad(x, z)) continue;
      const rot = a + Math.PI + (r() - 0.5) * 0.5;
      out.buildings.push({ type: 'cabin', x, z, rot, wall: pick(WALLS), roof: pick(ROOFS) });
      taken.push({ x, z });
      const fx = x + Math.sin(a) * 9, fz = z + Math.cos(a) * 9;
      if (ok(fx, fz) && clear(fx, fz, 5)) { out.buildings.push({ type: 'fence', x: fx, z: fz, rot: a + Math.PI / 2, prop: true }); taken.push({ x: fx, z: fz }); }
      const gx = x + Math.cos(a) * 8, gz = z - Math.sin(a) * 8;
      if (ok(gx, gz) && clear(gx, gz, 5)) { out.buildings.push({ type: pick(['hay', 'logpile', 'flowers', 'flowers']), x: gx, z: gz, rot: r() * 6, prop: true }); taken.push({ x: gx, z: gz }); }
    }
    for (let k = 0; k < 9; k++) {
      const a = r() * Math.PI * 2, d = 22 + r() * 48, c = settle(tx + Math.sin(a) * d, tz + Math.cos(a) * d, 12);
      if (!c) continue;
      // dressed and talking like their own town
      const F = TOWN_FOLK[townAt(tx, tz, 60)?.id];
      if (!F) { person(c[0], c[1], { talk: [pick(TOWN_TALK), pick(TOWN_TALK), `${tname} is home. I would not live anywhere else.`], townsfolk: true }); continue; }
      const L = F.look, hat = pick(L.hats);
      person(c[0], c[1], { talk: [pick(F.talk), pick(F.talk), pick(TOWN_TALK)], townsfolk: true, look: { shirt: pick(L.shirts), hair: pick(HAIR), skin: pick(L.skins), hat, hatColor: pick(L.shirts), ...(L.body && r() < 0.5 ? { body: L.body } : {}), ...(L.tikka ? { ears: true, tall: 0.6, headScale: 1.5, hairOn: false, beard: false } : {}) } });
    }
    for (let k = 0; k < 2; k++) {
      const a = r() * Math.PI * 2, c = settle(tx + Math.sin(a) * 70, tz + Math.cos(a) * 70, 16);
      if (c) out.spawns.push({ m: 'grouse', x: c[0], z: c[1], n: 4, r: 9 });
    }
  });

  return out;
}
