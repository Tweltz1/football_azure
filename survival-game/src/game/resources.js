import * as THREE from 'three';
import { pineGeometry, oakGeometry, willowGeometry, deadGeometry, treeMaterial, bushGeometry, addSeeThrough } from '../world/trees.js';
import { mat } from './models.js';

// type: tree | rock | fish | pick | station
export const RES = {
  pine: { type: 'tree', name: 'Pine', skill: 'woodcutting', lvl: 1, xp: 25, item: 'pine_logs', deplete: 0.25, respawn: 12, geo: 'pine', size: 9, tint: 0xffffff },
  oak: { type: 'tree', name: 'Oak', skill: 'woodcutting', lvl: 15, xp: 38, item: 'oak_logs', deplete: 0.12, respawn: 20, geo: 'oak', size: 10, tint: 0xffffff },
  willow: { type: 'tree', name: 'Willow', skill: 'woodcutting', lvl: 30, xp: 68, item: 'willow_logs', deplete: 0.1, respawn: 25, geo: 'willow', size: 9, tint: 0xe8ffd0 },
  maple: { type: 'tree', name: 'Maple', skill: 'woodcutting', lvl: 45, xp: 100, item: 'maple_logs', deplete: 0.08, respawn: 35, geo: 'oak', size: 11, tint: 0xff9a60 },
  ironwood: { type: 'tree', name: 'Ironwood', skill: 'woodcutting', lvl: 60, xp: 175, item: 'ironwood_logs', deplete: 0.06, respawn: 60, geo: 'dead', size: 10, tint: 0x8a8a90 },
  emberbark: { type: 'tree', name: 'Emberbark', skill: 'woodcutting', lvl: 75, xp: 250, item: 'emberbark_logs', deplete: 0.05, respawn: 90, geo: 'dead', size: 11, tint: 0xff6a3a, glow: 0.6 },

  copper: { type: 'rock', name: 'Copper rock', skill: 'mining', lvl: 1, xp: 18, item: 'copper_ore', deplete: 1, respawn: 4, fleck: 0xc0703a },
  tin: { type: 'rock', name: 'Tin rock', skill: 'mining', lvl: 1, xp: 18, item: 'tin_ore', deplete: 1, respawn: 4, fleck: 0xb8b8b0 },
  iron: { type: 'rock', name: 'Iron rock', skill: 'mining', lvl: 15, xp: 35, item: 'iron_ore', deplete: 1, respawn: 8, fleck: 0x8a4a3a },
  coal: { type: 'rock', name: 'Coal rock', skill: 'mining', lvl: 30, xp: 50, item: 'coal_ore', deplete: 1, respawn: 25, fleck: 0x1a1a1a },
  silver: { type: 'rock', name: 'Silver rock', skill: 'mining', lvl: 40, xp: 55, item: 'silver_ore', deplete: 1, respawn: 60, fleck: 0xe0e4e8 },
  gold: { type: 'rock', name: 'Gold rock', skill: 'mining', lvl: 50, xp: 65, item: 'gold_ore', deplete: 1, respawn: 60, fleck: 0xf0c840 },
  duskite: { type: 'rock', name: 'Duskite rock', skill: 'mining', lvl: 55, xp: 80, item: 'duskite_ore', deplete: 1, respawn: 120, fleck: 0x4a5fb0 },
  emberite: { type: 'rock', name: 'Emberite rock', skill: 'mining', lvl: 70, xp: 95, item: 'emberite_ore', deplete: 1, respawn: 240, fleck: 0xe05a2a, glow: 0.8 },
  starmetal: { type: 'rock', name: 'Fallen star', skill: 'mining', lvl: 85, xp: 125, item: 'starmetal_ore', deplete: 1, respawn: 600, fleck: 0xfff0b0, glow: 1.0 },
  glimmer: { type: 'rock', name: 'Glimmerstone', skill: 'mining', lvl: 1, xp: 15, item: 'glimmer_shard', deplete: 1, respawn: 6, fleck: 0x9ad8e8, glow: 0.35 },
  obsidian: { type: 'rock', name: 'Obsidian rock', skill: 'mining', lvl: 60, xp: 85, item: 'obsidian', deplete: 1, respawn: 90, fleck: 0x2a2236, glow: 0.15 },
  gem_rock: { type: 'rock', name: 'Gem rock', skill: 'mining', lvl: 40, xp: 65, item: 'gems', deplete: 1, respawn: 90, fleck: 0xa04ab0 },

  fish_net: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'net', catches: ['minnow'], action: 'Net' },
  fish_rod: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'rod', bait: 'bait', catches: ['perch', 'trout'], action: 'Bait' },
  fish_trout: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'rod', bait: 'bait', catches: ['perch', 'trout'], action: 'Bait' },
  fish_salmon: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'rod', bait: 'feathers', catches: ['salmon'], action: 'Lure' },
  fish_sea: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'harpoon', catches: ['cod'], action: 'Harpoon' },
  fish_deep: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'harpoon', catches: ['cod', 'marlin'], action: 'Harpoon' },
  fish_eel: { type: 'fish', name: 'Fishing spot', skill: 'fishing', tool: 'rod', bait: 'bait', catches: ['eel'], action: 'Bait' },
  fish_lava: { type: 'fish', name: 'Lava spot', skill: 'fishing', tool: 'harpoon', catches: ['cinderfin'], action: 'Harpoon' },

  berry: { type: 'pick', name: 'Berry bush', item: 'berries', respawn: 30, picks: 3 },
  flax: { type: 'pick', name: 'Flax', item: 'flax', respawn: 15, picks: 1 },
  wheat: { type: 'pick', name: 'Wheat', item: 'flour', respawn: 20, picks: 1, verb: 'Harvest' },
  herb: { type: 'pick', name: 'Mountain herbs', item: 'herbs', respawn: 40, picks: 1 },
  bog_lily: { type: 'pick', name: 'Bog lily', item: 'bog_lily', respawn: 40, picks: 1 },
  salt_pan: { type: 'pick', name: 'Salt pan', item: 'sea_salt', respawn: 25, picks: 2, verb: 'Scrape' },
  salvage: { type: 'pick', name: 'Barnacled crate', item: 'salvage', respawn: 90, picks: 1, verb: 'Search' },

  furnace: { type: 'station', name: 'Furnace', action: 'Smelt' },
  anvil: { type: 'station', name: 'Anvil', action: 'Smith' },
  campfire: { type: 'station', name: 'Campfire', action: 'Cook' },
  range: { type: 'station', name: 'Cooking range', action: 'Cook' },
  spinning_wheel: { type: 'station', name: 'Spinning wheel', action: 'Spin' },
  hearth_chest: { type: 'station', name: 'Hearth chest', action: 'Open' },
  tanner: { type: 'station', name: 'Tanning rack', action: 'Tan' },
  meteor: { type: 'station', name: 'Meteor crater', action: 'Search' },
  waystone: { type: 'station', name: 'Waystone', action: 'Touch' },
  deepway: { type: 'station', name: 'Deepway cart', action: 'Ride' },
  cave_mouth: { type: 'station', name: 'Cave mouth', action: 'Enter' },
};

const geoCache = {};
const treeGeo = (k) => (geoCache[k] ||= ({ pine: () => pineGeometry(3), oak: oakGeometry, willow: willowGeometry, dead: deadGeometry })[k]());

export function buildResourceModel(kind) {
  const d = RES[kind];
  const g = new THREE.Group();
  if (d.type === 'tree') {
    const m = new THREE.Mesh(treeGeo(d.geo), d.tint === 0xffffff ? treeMaterial() : addSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, color: d.tint, emissive: d.glow ? 0x5a1a08 : 0, emissiveIntensity: d.glow || 0 })));
    m.scale.setScalar(d.size); m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 7), mat(0x5a4330));
    stump.position.y = 0.25; stump.visible = false; stump.castShadow = true;
    g.add(stump);
    g.userData.full = m; g.userData.empty = stump;
  } else if (d.type === 'rock') {
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), mat(0x6e6862));
    base.scale.set(1.3, 0.8, 1.1); base.position.y = 0.5; base.castShadow = true; base.receiveShadow = true;
    const flecks = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), mat(d.fleck, { metal: 0.3, rough: 0.35, emissive: d.glow || 0 }));
      const a = i * 2.4, y = 0.4 + (i % 3) * 0.25;
      f.position.set(Math.cos(a) * 1.05, y, Math.sin(a) * 0.9); f.rotation.set(a, a * 0.7, 0);
      flecks.add(f);
    }
    g.add(base, flecks);
    g.userData.full = flecks; g.userData.empty = null;
  } else if (d.type === 'fish') {
    const ringMat = new THREE.MeshBasicMaterial({ color: d.tool === 'harpoon' && kind === 'fish_lava' ? 0xffa040 : 0xe8f4f4, transparent: true, opacity: 0.5, depthWrite: false });
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.75, 24), ringMat.clone());
      r.rotation.x = -Math.PI / 2; r.position.y = 0.05; r.layers.set(1);
      g.add(r); rings.push(r);
    }
    g.userData.rings = rings;
  } else if (d.type === 'pick') {
    const color = { berry: 0x3a5a2a, flax: 0x5a7a3a, wheat: 0xc8a840, herb: 0x4a7a3a, bog_lily: 0x3a5a3a }[kind];
    const b = new THREE.Mesh(bushGeometry(color), treeMaterial());
    b.scale.setScalar(kind === 'berry' ? 2 : 1.2); b.castShadow = true;
    g.add(b);
    if (kind === 'berry' || kind === 'bog_lily') {
      const dots = new THREE.Group();
      for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(kind === 'berry' ? 0.09 : 0.14, 5, 4), mat(kind === 'berry' ? 0xc02a3a : 0xf0f0f8)); s.position.set(Math.cos(i * 1.1) * 0.6, 0.6 + (i % 2) * 0.3, Math.sin(i * 1.1) * 0.6); dots.add(s); }
      g.add(dots); g.userData.full = dots;
    } else g.userData.full = b;
  } else if (d.type === 'station') {
    g.add(stationModel(kind));
  }
  return g;
}

function stationModel(kind) {
  const g = new THREE.Group();
  const add = (geo, c, p, opts) => { const m = new THREE.Mesh(geo, mat(c, opts)); m.position.set(...p); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  if (kind === 'furnace') {
    add(new THREE.BoxGeometry(2.4, 2.2, 2.2), 0x6a625a, [0, 1.1, 0]);
    add(new THREE.BoxGeometry(1.2, 1.2, 0.1), 0x1a1210, [0, 0.9, 1.11]);
    add(new THREE.BoxGeometry(0.9, 0.7, 0.12), 0xff7a2a, [0, 0.7, 1.12], { emissive: 2.5 });
    add(new THREE.CylinderGeometry(0.4, 0.5, 2, 6), 0x5a524a, [0, 3, -0.4]);
    const light = new THREE.PointLight(0xff8a3a, 6, 9, 2); light.position.set(0, 0.9, 1.6); g.add(light);
  } else if (kind === 'anvil') {
    add(new THREE.BoxGeometry(0.6, 0.6, 0.5), 0x4a3a2a, [0, 0.3, 0]);
    add(new THREE.BoxGeometry(1.1, 0.3, 0.45), 0x3a3a3e, [0, 0.75, 0], { metal: 0.7, rough: 0.4 });
    add(new THREE.ConeGeometry(0.2, 0.45, 4), 0x3a3a3e, [0.72, 0.75, 0], { metal: 0.7, rough: 0.4 }).rotation.z = -Math.PI / 2;
  } else if (kind === 'campfire' || kind === 'range') {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new THREE.DodecahedronGeometry(0.22, 0), 0x6a6460, [Math.cos(a) * 0.7, 0.12, Math.sin(a) * 0.7]); }
    for (let i = 0; i < 4; i++) { const l = add(new THREE.CylinderGeometry(0.08, 0.08, 1, 5), 0x5a3a22, [0, 0.25, 0]); l.rotation.set(Math.PI / 2 - 0.5, i * Math.PI / 2, 0); }
    const flame = add(new THREE.ConeGeometry(0.35, 0.9, 6), 0xffa040, [0, 0.6, 0], { emissive: 3 });
    g.userData.flame = flame;
    const light = new THREE.PointLight(0xff8a3a, 8, 12, 2); light.position.set(0, 1.2, 0); g.add(light);
    g.userData.light = light;
  } else if (kind === 'spinning_wheel') {
    add(new THREE.BoxGeometry(1.2, 0.15, 0.4), 0x6a4a2a, [0, 0.5, 0]);
    add(new THREE.TorusGeometry(0.5, 0.05, 5, 16), 0x6a4a2a, [0.2, 1.05, 0]);
  } else if (kind === 'hearth_chest') {
    // A heavy oak chest with iron bands and a warm ember set in the lid: every one in the land opens onto the same store.
    add(new THREE.BoxGeometry(1.5, 0.75, 0.9), 0x6a4426, [0, 0.42, 0]);
    add(new THREE.CylinderGeometry(0.45, 0.45, 1.5, 10, 1, false, 0, Math.PI), 0x5e3b20, [0, 0.8, 0]).rotation.z = Math.PI / 2;
    for (const x of [-0.55, 0.55]) {
      add(new THREE.BoxGeometry(0.1, 0.78, 0.94), 0x2e2e32, [x, 0.42, 0], { metal: 0.7, rough: 0.45 });
      add(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 10, 1, false, 0, Math.PI), 0x2e2e32, [x, 0.8, 0], { metal: 0.7, rough: 0.45 }).rotation.z = Math.PI / 2;
    }
    add(new THREE.BoxGeometry(0.22, 0.26, 0.06), 0x2e2e32, [0, 0.62, 0.47], { metal: 0.7, rough: 0.45 });
    add(new THREE.OctahedronGeometry(0.13, 0), 0xff8a3a, [0, 1.3, 0], { emissive: 2.2 });
    const glow = new THREE.PointLight(0xff8a3a, 2.5, 5, 2); glow.position.set(0, 1.5, 0.3); g.add(glow);
  } else if (kind === 'tanner') {
    add(new THREE.BoxGeometry(0.1, 1.8, 0.1), 0x5a3a22, [-0.8, 0.9, 0]); add(new THREE.BoxGeometry(0.1, 1.8, 0.1), 0x5a3a22, [0.8, 0.9, 0]);
    add(new THREE.BoxGeometry(1.5, 1.2, 0.05), 0xa0784a, [0, 1.0, 0]);
  } else if (kind === 'waystone') {
    // A tall weathered stone with a rune that glows the colour of shallow water.
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.DodecahedronGeometry(0.35, 0), 0x77726a, [Math.cos(a) * 1.0, 0.12, Math.sin(a) * 1.0]); }
    const st = add(new THREE.CylinderGeometry(0.32, 0.55, 3.2, 5), 0x8a857c, [0, 1.6, 0]); st.rotation.y = 0.3;
    add(new THREE.ConeGeometry(0.34, 0.5, 5), 0x8a857c, [0, 3.45, 0]).rotation.y = 0.3;
    const rune = add(new THREE.TorusGeometry(0.2, 0.045, 6, 18), 0x5ff0e0, [0, 2.1, 0.46], { emissive: 2.4 });
    rune.rotation.x = -0.12;
    add(new THREE.BoxGeometry(0.05, 0.3, 0.02), 0x5ff0e0, [0, 2.1, 0.47], { emissive: 2.4 });
    const glow = new THREE.PointLight(0x5ff0e0, 3, 7, 2); glow.position.set(0, 2.1, 0.9); g.add(glow);
    g.userData.rune = rune;
  } else if (kind === 'cave_mouth') {
    // A rough opening in the rock with a lantern hung on a post.
    const arch = add(new THREE.TorusGeometry(1.9, 0.7, 5, 10, Math.PI), 0x5e5952, [0, 0.9, -1.0]);
    for (const x of [-1.9, 1.9]) add(new THREE.DodecahedronGeometry(0.9, 0), 0x5e5952, [x, 0.6, -1.0]);
    add(new THREE.BoxGeometry(3.4, 2.6, 2.2), 0x0c0b0a, [0, 1.2, -2.2]);
    add(new THREE.DodecahedronGeometry(2.6, 0), 0x6a655d, [0, 2.0, -3.8]).scale.set(1.4, 1, 0.8);
    add(new THREE.BoxGeometry(0.12, 2.4, 0.12), 0x5a3a22, [2.4, 1.2, 0.4]);
    add(new THREE.OctahedronGeometry(0.16, 0), 0xffb04a, [2.4, 2.3, 0.6], { emissive: 2.5 });
    const light = new THREE.PointLight(0xffb04a, 4, 10, 2); light.position.set(2.2, 2.2, 1.0); g.add(light);
  } else if (kind === 'deepway') {
    // Mouth of an old mine tunnel with rails running in, and a cart waiting.
    const arch = add(new THREE.TorusGeometry(1.7, 0.45, 6, 12, Math.PI), 0x6e6862, [0, 0.9, -1.2]);
    for (const x of [-1.7, 1.7]) add(new THREE.BoxGeometry(0.9, 1.0, 0.9), 0x6e6862, [x, 0.5, -1.2]);
    add(new THREE.BoxGeometry(3.0, 2.4, 2.0), 0x141210, [0, 1.1, -2.3]);
    add(new THREE.BoxGeometry(4.6, 3.4, 2.4), 0x6a655d, [0, 1.6, -3.6]);
    for (const x of [-0.45, 0.45]) add(new THREE.BoxGeometry(0.07, 0.07, 5.5), 0x4a4a4e, [x, 0.06, 0.4], { metal: 0.6, rough: 0.5 });
    for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(1.3, 0.06, 0.2), 0x5a3a22, [0, 0.02, -1.6 + i * 0.75]);
    add(new THREE.BoxGeometry(1.2, 0.7, 1.4), 0x6a4426, [0, 0.62, 1.2]);
    add(new THREE.BoxGeometry(1.26, 0.08, 1.46), 0x3a3a3e, [0, 0.98, 1.2], { metal: 0.6, rough: 0.5 });
    for (const x of [-0.5, 0.5]) for (const z of [0.75, 1.65]) add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10), 0x2e2e32, [x, 0.2, z], { metal: 0.7 }).rotation.z = Math.PI / 2;
    const lamp = add(new THREE.OctahedronGeometry(0.14, 0), 0xffb04a, [1.25, 2.1, -0.9], { emissive: 2.5 });
    const light = new THREE.PointLight(0xffb04a, 3, 8, 2); light.position.set(1.25, 2.0, -0.4); g.add(light);
  } else if (kind === 'meteor') {
    add(new THREE.TorusGeometry(2.4, 0.7, 5, 10), 0x3a3430, [0, 0.1, 0]).rotation.x = -Math.PI / 2;
    add(new THREE.DodecahedronGeometry(0.9, 0), 0xfff0b0, [0, 0.4, 0], { emissive: 1.2 });
  }
  return g;
}
