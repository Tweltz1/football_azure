import { doorModel, stairsModel } from './interiors.js';
import * as THREE from 'three';
import { pineGeometry, oakGeometry, mapleGeometry, willowGeometry, deadGeometry, treeMaterial, treeAtlas, bushGeometry, addSeeThrough } from '../world/trees.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from './models.js';
import { surface, boxUV, rockGeometry } from '../world/surfaces.js';
import { makeFlame, campfireModel } from '../world/fire.js';

// type: tree | rock | fish | pick | station
export const RES = {
  pine: { type: 'tree', name: 'Pine', skill: 'woodcutting', lvl: 1, xp: 25, item: 'pine_logs', deplete: 0.25, respawn: 12, geo: 'pine', size: 9, tint: 0xffffff },
  oak: { type: 'tree', name: 'Oak', skill: 'woodcutting', lvl: 15, xp: 38, item: 'oak_logs', deplete: 0.12, respawn: 20, geo: 'oak', size: 10, tint: 0xffffff },
  willow: { type: 'tree', name: 'Willow', skill: 'woodcutting', lvl: 30, xp: 68, item: 'willow_logs', deplete: 0.1, respawn: 25, geo: 'willow', size: 9, tint: 0xe8ffd0 },
  maple: { type: 'tree', name: 'Maple', skill: 'woodcutting', lvl: 45, xp: 100, item: 'maple_logs', deplete: 0.08, respawn: 35, geo: 'maple', size: 11, tint: 0xffffff },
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
  door: { type: 'station', name: 'Door', action: 'Open' },
  stairs_up: { type: 'station', name: 'Stairs', action: 'Climb' },
  stairs_down: { type: 'station', name: 'Stairs', action: 'Go down' },
};

const geoCache = {};
const treeGeo = (k) => (geoCache[k] ||= ({ pine: () => pineGeometry(3), oak: oakGeometry, maple: mapleGeometry, willow: willowGeometry, dead: deadGeometry })[k]());

const tintMats = new Map();
const tintedTreeMat = (d) => {
  const k = `${d.tint}|${d.glow || 0}`;
  if (!tintMats.has(k)) {
    const m = addSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: d.tint, map: treeAtlas(), alphaTest: 0.45, side: THREE.DoubleSide, emissive: d.glow ? 0x5a1a08 : 0, emissiveIntensity: d.glow || 0 }));
    m.customProgramCacheKey = () => 'seethrough-tint';
    tintMats.set(k, m);
  }
  return tintMats.get(k);
};
const rockGeos = [];
const rockGeo = (i) => (rockGeos[i] ||= rockGeometry(i * 2.7 + 1, 3, 0.26));
let _vein = null;
const veinGeo = () => (_vein ||= (() => { const v = new THREE.IcosahedronGeometry(0.2, 1); v.scale(1.6, 0.4, 0.2); return v; })());

export function buildResourceModel(kind) {
  const d = RES[kind];
  const g = new THREE.Group();
  if (d.type === 'tree') {
    const m = new THREE.Mesh(treeGeo(d.geo), d.tint === 0xffffff ? treeMaterial() : tintedTreeMat(d));
    m.scale.setScalar(d.size); m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    const stumpG = new THREE.CylinderGeometry(0.35, 0.45, 0.5, 12); boxUV(stumpG, 1.6);
    const stump = new THREE.Mesh(stumpG, [surface('bark', 0x4a3524), surface('planks', 0x9a7a54), surface('planks', 0x9a7a54)]);
    stump.position.y = 0.25; stump.visible = false; stump.castShadow = true;
    g.add(stump);
    g.userData.full = m; g.userData.empty = stump;
  } else if (d.type === 'rock') {
    // A weathered boulder with the ore showing as glinting veins and crystals half sunk into it.
    const seed = [...kind].reduce((a, c) => a + c.charCodeAt(0), 0);
    const base = new THREE.Mesh(rockGeo(seed % 5), surface('stone', d.stone || 0x948a7c, { tri: 0.9, bump: 0.04 }));
    base.scale.set(1.35, 0.85, 1.15); base.position.y = 0.45; base.rotation.y = seed; base.castShadow = true; base.receiveShadow = true;
    const flecks = new THREE.Group();
    const oreMat = mat(d.fleck, { metal: 0.55, rough: 0.3, emissive: d.glow || 0 });
    oreMat.flatShading = true;
    // seat each vein on the boulder's real surface, facing out
    base.updateMatrix();
    const rp = base.geometry.attributes.position, rn = base.geometry.attributes.normal;
    const nm = new THREE.Matrix3().getNormalMatrix(base.matrix);
    for (let i = 0; i < 10; i++) {
      let vi = (seed * 31 + i * 977) % rp.count;
      for (let k = 0; k < 20 && rn.getY(vi) < -0.2; k++) vi = (vi + 53) % rp.count;
      const pos = new THREE.Vector3(rp.getX(vi), rp.getY(vi), rp.getZ(vi)).applyMatrix4(base.matrix);
      const n = new THREE.Vector3(rn.getX(vi), rn.getY(vi), rn.getZ(vi)).applyMatrix3(nm).normalize();
      const f = new THREE.Mesh(veinGeo(), oreMat);
      f.position.copy(pos).addScaledVector(n, -0.045);
      f.lookAt(pos.clone().add(n)); f.rotateZ(i * 1.3);
      f.scale.setScalar(0.7 + (i % 4) * 0.18);
      flecks.add(f);
    }
    g.add(base, flecks);
    g.userData.full = flecks; g.userData.empty = null;
  } else if (d.type === 'fish') {
    const ringMat = new THREE.MeshBasicMaterial({ color: d.tool === 'harpoon' && kind === 'fish_lava' ? 0xffa040 : 0xe8f4f4, transparent: true, opacity: 0.85, depthWrite: false });
    const rings = [];
    // A wide unseen disc so a tap anywhere on the ripples counts.
    const pad = new THREE.Mesh(new THREE.CircleGeometry(2.8, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.12; pad.layers.set(1); g.add(pad);
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 24), ringMat.clone());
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

const rng = (seed) => { let x = seed * 9301 + 49297; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); };

function stationModel(kind) {
  const g = new THREE.Group();
  const add = (geo, c, p, opts) => { const m = new THREE.Mesh(geo, mat(c, opts)); m.position.set(...p); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  if (kind === 'furnace') {
    // Dry-stacked stone furnace with an arched mouth, glowing coals and a tapering chimney.
    const blocks = [];
    const R = rng(7);
    const W = 2.4, D = 2.2, rowH = 0.32;
    for (let row = 0; row < 7; row++) {
      const y = row * rowH + rowH / 2;
      for (const side of [0, 1, 2, 3]) {
        const len = side % 2 ? D : W;
        let u = -len / 2 + (row % 2 ? 0.2 : 0);
        while (u < len / 2 - 0.05) {
          const bl = Math.min(0.42 + R() * 0.3, len / 2 - u);
          const c = u + bl / 2;
          if (side === 0 && Math.abs(c) < 0.62 && y < 1.3) { u += bl; continue; }
          const box = new THREE.BoxGeometry(bl - 0.03, rowH - 0.025 - R() * 0.02, 0.34 + R() * 0.06, 1, 1, 1);
          box.rotateY((R() - 0.5) * 0.05);
          const [x, z, ry] = [[c, D / 2 - 0.17, 0], [W / 2 - 0.17, c, Math.PI / 2], [-c, -D / 2 + 0.17, 0], [-W / 2 + 0.17, -c, Math.PI / 2]][side];
          box.rotateY(ry); box.translate(x + (R() - 0.5) * 0.03, y, z + (R() - 0.5) * 0.03);
          blocks.push(box);
          u += bl;
        }
      }
    }
    // arch over the mouth
    for (let k = 0; k <= 6; k++) {
      const a = Math.PI * k / 6;
      const box = new THREE.BoxGeometry(0.22, 0.34, 0.42).rotateZ(a - Math.PI / 2);
      box.translate(Math.cos(a) * 0.62, 1.12 + Math.sin(a) * 0.5, D / 2 - 0.17);
      blocks.push(box);
    }
    // top slab and chimney
    blocks.push(new THREE.BoxGeometry(W + 0.12, 0.18, D + 0.12).translate(0, 7 * rowH + 0.09, 0));
    for (let row = 0; row < 7; row++) {
      const w = 1.0 - row * 0.06, y = 7 * rowH + 0.18 + row * 0.3 + 0.15;
      for (const [dx, dz, ww, dd] of [[0, w / 2 - 0.1, w, 0.2], [0, -w / 2 + 0.1, w, 0.2], [w / 2 - 0.1, 0, 0.2, w - 0.4], [-w / 2 + 0.1, 0, 0.2, w - 0.4]])
        blocks.push(new THREE.BoxGeometry(ww - 0.02, 0.28, dd).translate(dx, y, dz - 0.35));
    }
    const geo = mergeGeometries(blocks.map((b) => b.toNonIndexed()));
    geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo.computeVertexNormals(); boxUV(geo, 1.4);
    const walls = new THREE.Mesh(geo, surface('stone', 0x8a8178, { tri: 1.6, bump: 0.02 })); walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
    // mortar behind the stones fills the joints
    const mortar = mat(0x4a443e, { rough: 1 });
    for (const [w, d, x, z] of [[W - 0.14, 0.2, 0, D / 2 - 0.27], [W - 0.14, 0.2, 0, -D / 2 + 0.27], [0.2, D - 0.14, W / 2 - 0.27, 0], [0.2, D - 0.14, -W / 2 + 0.27, 0]]) {
      const front = z > 0.5;
      if (front) { for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7 * rowH, d), mortar); m.position.set(sx * 0.92, 7 * rowH / 2, z); g.add(m); } const t = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 7 * rowH - 1.62, d), mortar); t.position.set(0, 1.62 + (7 * rowH - 1.62) / 2, z); g.add(t); continue; }
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 7 * rowH, d), mortar); m.position.set(x, 7 * rowH / 2, z); g.add(m);
    }
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x120a06, roughness: 1, side: THREE.BackSide }));
    inner.position.set(0, 0.68, 0.2); g.add(inner);
    const coals = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.8), new THREE.MeshStandardMaterial({ color: 0x220c04, emissive: 0xff4a10, emissiveIntensity: 2.2, roughness: 1 }));
    coals.position.set(0, 0.1, 0.2); g.add(coals);
    const f = makeFlame(0.75, { smoke: false }); f.position.set(0, 0.12, 0.45); g.add(f);
    const smoke = makeFlame(0.01); smoke.children.forEach((c, i) => { if (i !== 2) c.visible = false; }); smoke.position.set(0, 4.0, -0.35); g.add(smoke);
    const light = new THREE.PointLight(0xff7a2a, 7, 9, 2); light.position.set(0, 0.8, 1.7); g.add(light);
  } else if (kind === 'anvil') {
    // Forged anvil (horn, face, waist and feet) bolted to an oak stump, with a hammer resting on top.
    const sh = new THREE.Shape();
    sh.moveTo(-0.62, 0.0); sh.lineTo(0.42, 0.0); sh.lineTo(0.42, 0.06); sh.lineTo(0.28, 0.1); sh.quadraticCurveTo(0.16, 0.16, 0.18, 0.28);
    sh.lineTo(0.36, 0.34); sh.lineTo(0.36, 0.46); sh.lineTo(-0.36, 0.46); sh.quadraticCurveTo(-0.62, 0.45, -0.86, 0.38);
    sh.quadraticCurveTo(-0.6, 0.33, -0.3, 0.3); sh.quadraticCurveTo(-0.16, 0.18, -0.36, 0.1); sh.lineTo(-0.62, 0.06); sh.lineTo(-0.62, 0.0);
    const ag = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    ag.translate(0, 0, -0.12);
    const iron = surface('metal', 0x46474c, { metal: 0.45 });
    const anvil = new THREE.Mesh(ag, iron); anvil.position.y = 0.62; anvil.castShadow = true; anvil.receiveShadow = true; g.add(anvil);
    const stumpG = new THREE.CylinderGeometry(0.36, 0.42, 0.62, 14, 1); boxUV(stumpG, 1.6);
    const stump = new THREE.Mesh(stumpG, [surface('bark', 0x4a3524), surface('planks', 0x9a7a54), surface('planks', 0x9a7a54)]);
    stump.position.y = 0.31; stump.castShadow = true; stump.receiveShadow = true; g.add(stump);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.5, 8), surface('planks', 0x8a6a44));
    handle.rotation.set(Math.PI / 2, 0, 0.3); handle.position.set(0.05, 1.12, 0.12); g.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.07), iron); head.position.set(-0.02, 1.12, 0.36); head.rotation.y = 0.3; g.add(head);
  } else if (kind === 'campfire' || kind === 'range') {
    const f = campfireModel();
    g.add(f); g.userData.flame = f.userData.flame; g.userData.light = f.userData.light;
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
  } else if (kind === 'door') {
    g.add(doorModel());
  } else if (kind === 'stairs_up' || kind === 'stairs_down') {
    g.add(stairsModel(kind === 'stairs_up' ? 1 : -1));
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
