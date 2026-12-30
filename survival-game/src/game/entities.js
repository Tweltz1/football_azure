import * as THREE from 'three';
import { BUILDINGS, NPCS, RESOURCES, STATIONS, SPAWNS, TOWNS, HAMLETS, ROOMS } from '../data/world.js';
import { WAYSTONES, DEEPWAY, CAVE_MOUTHS, PVP_ZONES } from '../data/travel.js';
import { MONSTERS } from '../data/monsters.js';
import { RES, buildResourceModel } from './resources.js';
import { buildingModel } from './buildings.js';
import { dressTowns } from './townprops.js';
import { Character, suit } from './character.js';
import { creatureModel, animateCreature } from './creatures.js';
import { mulberry32 } from '../world/noise.js';
import { height, slope, isRoad } from '../world/heightfield.js';
import { meshHeight } from '../world/streamer.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Scenery nobody taps. Each 128 m square of it is baked into a few meshes, which is far cheaper
// to draw than hundreds of separate fence posts and stones.
const BAKED = new Set(['wall', 'fence', 'milestone', 'boulder', 'lamp', 'logpile', 'hay', 'flowers', 'bones', 'banner', 'gatepost', 'gatearch']);
const CELL = 128;
const SMALL = new Set(['props', 'wall', 'banner', 'carriage', 'cart', 'signpost', 'stones', 'shrine', 'well', 'tent', 'fence', 'milestone', 'boulder', 'lamp', 'logpile', 'hay', 'flowers', 'bones']);
// Everything you can see and tap in the world, besides the ground.
// Buildings whose walls the camera must not end up inside.
const TALL = /^(cabin|shop|inn|hut|smithy|chapel|lighthouse|tower|mill|castle|burrow)$/;
export class Entities {
  constructor(game) {
    this.g = game;
    this.list = [];            // all interactive entities
    this.monsters = [];
    this.npcs = [];
    this.root = new THREE.Group();
    game.stage.scene.add(this.root);
    this.reserved = [];        // areas scenery trees should avoid
  }

  build() {
    const r = mulberry32(99);
    // Buildings
    for (const h of HAMLETS) this.reserved.push({ x: h.x, z: h.z, r: h.r + 6 });
    for (const b of BUILDINGS) {
      const m = buildingModel(b);
      const y = this.#groundUnder(b.x, b.z, m.w, m.d, b.rot);
      m.group.position.set(b.x, b.type === 'dock' ? 0 : y - 0.25, b.z);
      m.group.rotation.y = b.rot || 0;
      if (b.prop && BAKED.has(b.type)) {
        if (m.w) this.g.grid.addRect(b.x, b.z, m.w, m.d, b.rot || 0);
        this.reserved.push({ x: b.x, z: b.z, r: Math.max(m.w, m.d, 8) * 0.8 + 6 });
        this.#bake(m.group, b.x, b.z);
        continue;
      }
      this.#mergeStatic(m.group);
      this.root.add(m.group);
      const ent = { kind: 'building', def: b, obj: m.group, x: b.x, z: b.z, name: b.name || null };
      if (m.dock) {
        // Docks: walkable strip out over the water.
        const len = b.len || 24, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
        const cx = b.x - s * len / 2, cz = b.z - c * len / 2;
        this.g.grid.addRect(cx, cz, 3, len, b.rot || 0, true);
        ent.deck = 1.4;
        ent.dockRect = { cx, cz, len, rot: b.rot || 0 };
        this.docks = this.docks || []; this.docks.push(ent);
      } else if (m.walls) {
        const S = m.walls;
        for (const [x, z, w, d] of [[0, -S / 2, S, 3], [-S / 2, 0, 3, S], [S / 2, 0, 3, S], [-S / 4 - 2, S / 2, S / 2 - 4, 3], [S / 4 + 2, S / 2, S / 2 - 4, 3]]) {
          const c = Math.cos(b.rot), s = Math.sin(b.rot);
          this.g.grid.addRect(b.x + x * c + z * s, b.z - x * s + z * c, w, d, b.rot);
        }
      } else if (m.w) {
        const o = this.g.grid.addRect(b.x, b.z, m.w, m.d, b.rot || 0);
        if (TALL.test(b.type)) this.g.grid.talls.push(o);
      }
      this.reserved.push({ x: b.x, z: b.z, r: Math.max(m.w, m.d, 8) * 0.8 + 6 });
      if (m.group.userData.spin) this.spinners = [...(this.spinners || []), m.group.userData.spin];
      if (b.range) {
        const c = Math.cos(b.rot), s = Math.sin(b.rot);
        this.#station('range', b.x + s * 9 + c * 3, b.z + c * 9 - s * 3);
      }
      if (b.locked) ent.locked = b.locked;
      this.list.push(ent);
    }
    this.#finishBake();
    for (const st of STATIONS) this.#station(st.kind, st.x, st.z);
    this.root.add(dressTowns(this, TOWNS, BUILDINGS));
    // Resources
    for (const c of RESOURCES) {
      const def = RES[c.kind];
      let placed = 0;
      for (let tries = 0; tries < c.n * 30 && placed < c.n; tries++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * c.r;
        const x = Math.round((c.x + Math.cos(a) * d) / 2) * 2 + 1, z = Math.round((c.z + Math.sin(a) * d) / 2) * 2 + 1;
        const y = height(x, z);
        if (c.water) {
          if (y > -0.6 || y < -6) continue;
          // must be near some walkable shore
          let shore = false;
          for (let k = 0; k < 8 && !shore; k++) { const q = k / 8 * Math.PI * 2; if (height(x + Math.cos(q) * 6, z + Math.sin(q) * 6) > 0.6) shore = true; }
          if (!shore) continue;
        } else {
          if (y < 1.0 || slope(x, z) > 0.32 || isRoad(x, z)) continue;
        }
        if (this.list.some((e) => Math.hypot(e.x - x, e.z - z) < (def.type === 'tree' ? 6 : 3.5))) continue;
        this.#node(c.kind, x, z, c.water);
        placed++;
      }
    }
    // People
    for (const n of NPCS) {
      const ch = new Character({ seed: n.id || n.name, ...(n.look || {}) });
      if (n.wear) ch.setGear(suit(n.wear, n.look?.hat ? ['body', 'legs'] : undefined));
      const y = this.g.standAt ? this.g.standAt(n.x, n.z) : height(n.x, n.z);
      ch.root.position.set(n.x, y, n.z);
      ch.root.rotation.y = n.ry ?? r() * 6.28;
      if (this.g.stage.lite) this.#softShadow(ch.root, 0.5);
      this.root.add(ch.root);
      const ent = { kind: 'npc', def: n, obj: ch.root, ch, x: n.x, z: n.z, home: { x: n.x, z: n.z }, name: n.name, wander: n.wander ?? (n.inn || n.shop || n.tutor || n.ferry || n.stay || n.patrol ? 0 : 5), patrolAt: 0, patrolDir: 1, t: r() * 5 };
      this.list.push(ent); this.npcs.push(ent);
      if (n.chest) this.#station('hearth_chest', n.chest[0], n.chest[1]).obj.rotation.y = n.chest[2] || 0;
    }
    // Creatures
    for (const w of WAYSTONES) { const e = this.#station('waystone', w.x, w.z); e.travel = w; e.name = `${w.name} waystone`; }
    // Banner posts around each fighting ground.
    for (const p of PVP_ZONES) {
      const pole = new THREE.CylinderGeometry(0.09, 0.11, 4, 6), flag = new THREE.PlaneGeometry(0.9, 1.4);
      const poleM = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 }), flagM = new THREE.MeshStandardMaterial({ color: 0xa8262a, roughness: 0.8, side: THREE.DoubleSide });
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2, x = p.x + Math.cos(a) * p.r, z = p.z + Math.sin(a) * p.r;
        const g = new THREE.Group(); g.position.set(x, height(x, z), z); g.rotation.y = -a;
        const m = new THREE.Mesh(pole, poleM); m.position.y = 2; m.castShadow = true; g.add(m);
        const f = new THREE.Mesh(flag, flagM); f.position.set(0, 3.1, 0.48); f.rotation.y = Math.PI / 2; f.castShadow = true; g.add(f);
        this.root.add(g);
      }
    }
    // Doors: one on the front of each building with a room behind it, and the ways out (and stairs) inside.
    for (const R of ROOMS) {
      if (R.outside) { const e = this.#station('door', R.outside.x, R.outside.z); e.travel = { room: R.id, say: `You step into ${R.name}.` }; e.name = R.name; e.label = 'Go inside'; e.obj.rotation.y = R.rot || 0;
        // Up on stilts the real doors are at the top of the ramp: no door frame on the ground, just a
        // see-through block over the ramp and doorway so a tap anywhere on them goes in.
        if (R.raised) {
          for (const c of e.obj.children) c.visible = false;
          const hit = new THREE.Mesh(new THREE.BoxGeometry(3.4, R.raised.h, R.raised.len + 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
          hit.position.set(0, R.raised.h / 2, -R.raised.len / 2); e.obj.add(hit);
        }
      }
      for (const d of R.doors) {
        const kind = d.stairs ? (d.stairs > 0 ? 'stairs_up' : 'stairs_down') : 'door', e = this.#station(kind, R.x + d.lx, R.z + d.lz);
        e.travel = typeof d.to === 'string' ? { room: d.to, from: R.id, say: d.say } : { out: d.to, say: d.say }; e.name = d.stairs ? 'Stairs' : 'Way out'; e.label = d.label; e.inside = R.id;
        e.obj.rotation.y = d.stairs ? 0 : Math.PI;
        // The front wall is cut away for the camera, so a door standing there would show its plain back
        // across the view. The way out is a lit doormat at the threshold instead.
        if (!d.stairs) {
          for (const c of e.obj.children) c.visible = false;
          const mat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 1.1), new THREE.MeshStandardMaterial({ color: 0x6a2a22, roughness: 0.95 }));
          mat.position.set(0, 0.03, 0.2); e.obj.add(mat);
          const edge = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: 0xffc878, emissive: 0xffa040, emissiveIntensity: 0.8 }));
          edge.position.set(0, 0.035, -0.32); e.obj.add(edge);
        }
      }
    }
    for (const c of CAVE_MOUTHS) { const e = this.#station('cave_mouth', c.x, c.z); e.travel = c; e.name = c.inside ? 'Way out' : c.name; e.obj.rotation.y = c.inside ? Math.PI : 0; }
    for (const d of DEEPWAY) { const e = this.#station('deepway', d.x, d.z); e.travel = d; e.name = `${d.name} deepway`; }
    for (const sp of SPAWNS) {
      const def = MONSTERS[sp.m];
      for (let k = 0; k < sp.n; k++) {
        let x = sp.x, z = sp.z;
        // Shore animals (crabs, seals) keep to the beach: low ground beside the water.
        for (let t = 0; t < (def.shore ? 90 : 30); t++) {
          const a = r() * 6.28, d = Math.sqrt(r()) * sp.r * (def.shore && t > 45 ? 2 : 1);
          x = sp.x + Math.cos(a) * d; z = sp.z + Math.sin(a) * d;
          if (standable(x, z) && (!def.shore || t > 80 || height(x, z) < 2.2)) break;
        }
        // Never leave a monster in the sea or on a cliff the player can't walk to.
        if (!standable(x, z)) [x, z] = nearestStandable(sp.x, sp.z);
        const model = creatureModel(def);
        if (this.g.stage.lite) this.#softShadow(model.root, 0.55 * (def.scale || 1));
        this.root.add(model.root);
        const ent = { kind: 'monster', id: sp.m, def, model, obj: model.root, x, z, home: { x, z }, hp: def.hp, state: 'idle', t: r() * 5, name: def.name, dead: 0, target: null, cool: 0 };
        model.root.position.set(x, height(x, z), z);
        this.list.push(ent); this.monsters.push(ent);
      }
    }
    for (const e of this.list) e.obj.traverse((o) => { o.userData.entity = e; });
  }

  #groundUnder(x, z, w = 6, d = 6, rot = 0) {
    let lo = 1e9;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [u, v] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) lo = Math.min(lo, height(x + u * c + v * s, z - u * s + v * c));
    return lo;
  }

  #station(kind, x, z) {
    const m = buildResourceModel(kind);
    m.position.set(x, height(x, z), z);
    this.root.add(m);
    const ent = { kind: 'station', res: kind, def: RES[kind], obj: m, x, z, name: RES[kind].name };
    this.g.grid.addCircle(x, z, kind === 'meteor' ? 3 : 1.2);
    this.reserved.push({ x, z, r: 5 });
    this.list.push(ent);
    return ent;
  }

  #node(kind, x, z, water) {
    const def = RES[kind];
    const m = buildResourceModel(kind);
    const y = water ? (water === 'lava' ? this.g.lavaLevel ?? 0 : 0) : meshHeight(x, z);
    m.position.set(x, y, z);
    m.rotation.y = (x * 13.7 + z * 7.1) % 6.28;
    this.root.add(m);
    const ent = { kind: 'node', res: kind, def, obj: m, x, z, name: def.name, depleted: 0, picks: def.picks || 0, water: !!water };
    if (!water) this.g.grid.addCircle(x, z, def.type === 'tree' ? 0.9 : 1.1);
    this.reserved.push({ x, z, r: def.type === 'tree' ? 5 : 3 });
    this.list.push(ent);
    return ent;
  }

  // A forest tree becomes a real, choppable tree the first time you tap it.
  wildTree(flora, i, res, x, y, z, name = RES[res].name) {
    this.wild ||= new Map();
    const key = `${Math.round(x * 10)},${Math.round(z * 10)}`;
    let e = this.wild.get(key);
    if (e && e.flora.near === flora.near) return e;
    const obj = new THREE.Object3D(); obj.position.set(x, y, z);
    e = { kind: 'node', res, def: RES[res], obj, x, z, name, depleted: 0, picks: 0, water: false, wild: true, flora, i, key };
    this.wild.set(key, e);
    return e;
  }
  #wildDeplete(e) {
    const m = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    e.flora.near.getMatrixAt(e.i, m); e.saved = m;
    for (const mesh of [e.flora.near, e.flora.far]) { zero.setPosition(e.x, e.obj.position.y, e.z); mesh.setMatrixAt(e.i, zero); mesh.instanceMatrix.needsUpdate = true; }
    const stump = buildResourceModel(e.res); if (stump.userData.full) stump.userData.full.visible = false; if (stump.userData.empty) stump.userData.empty.visible = true;
    stump.position.set(e.x, e.obj.position.y, e.z); this.root.add(stump); e.stump = stump;
  }
  #wildTick(dt) {
    if (!this.wild) return;
    for (const e of this.wild.values()) {
      if (e.depleted <= 0) continue;
      e.depleted -= dt;
      if (e.depleted > 0) continue;
      e.depleted = 0;
      if (e.flora.near.parent) for (const mesh of [e.flora.near, e.flora.far]) { mesh.setMatrixAt(e.i, e.saved); mesh.instanceMatrix.needsUpdate = true; }
      if (e.stump) { this.root.remove(e.stump); e.stump = null; }
    }
  }

  isReserved(x, z) { return this.reserved.some((a) => Math.abs(a.x - x) < a.r && Math.abs(a.z - z) < a.r && Math.hypot(a.x - x, a.z - z) < a.r); }

  deplete(e, remote = false) {
    e.depleted = e.def.respawn;
    if (!remote) this.g?.net?.nodeGone(e);
    if (e.wild) return this.#wildDeplete(e);
    if (e.obj.userData.full) e.obj.userData.full.visible = false;
    if (e.obj.userData.empty) e.obj.userData.empty.visible = true;
  }

  // On phones people and animals get a soft dark patch under them, not a real shadow: a real one
  // means drawing every one of them a second time.
  #softShadow(root, r) {
    root.traverse((o) => { o.castShadow = false; });
    this.blobGeo ||= new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
    this.blobMat ||= new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false });
    const b = new THREE.Mesh(this.blobGeo, this.blobMat); b.scale.setScalar(r); b.position.y = 0.04; b.userData.keep = true; b.raycast = () => {};
    root.add(b); root.userData.blob = b;
  }

  // A house is dozens of boards, beams and shingles. Join the ones that share a material so it
  // draws in a handful of pieces. Anything that moves or is special is left alone.
  #mergeStatic(group) {
    if (group.userData.spin) return;
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert(), slots = new Map(), mx = new THREE.Matrix4();
    group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.userData.keep || o.children.length || !o.visible) return;
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal' && !(name === 'uv' && o.material.map) && !(name === 'color' && o.material.vertexColors)) geo.deleteAttribute(name);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      geo.applyMatrix4(mx.multiplyMatrices(inv, o.matrixWorld));
      const k = o.material.uuid + (geo.attributes.uv ? 'u' : '') + (geo.attributes.color ? 'c' : '') + (o.castShadow ? 's' : '') + (o.receiveShadow ? 'r' : '');
      let slot = slots.get(k); if (!slot) slots.set(k, (slot = { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [], from: [] }));
      slot.geos.push(geo); slot.from.push(o);
    });
    for (const sl of slots.values()) {
      if (sl.geos.length < 2) continue;
      const merged = mergeGeometries(sl.geos, false); if (!merged) continue;
      for (const o of sl.from) o.parent.remove(o);
      const m = new THREE.Mesh(merged, sl.mat); m.castShadow = sl.cast; m.receiveShadow = sl.recv; group.add(m);
    }
  }

  // Collect a prop's meshes, in world space, under its map square and material.
  #bake(group, x, z) {
    this.baking ||= new Map();
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    let cell = this.baking.get(key); if (!cell) this.baking.set(key, (cell = new Map()));
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal' && !(name === 'uv' && o.material.map) && !(name === 'color' && o.material.vertexColors)) geo.deleteAttribute(name);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      geo.applyMatrix4(o.matrixWorld);
      const k = o.material.uuid + (geo.attributes.uv ? 'u' : '') + (geo.attributes.color ? 'c' : '');
      let slot = cell.get(k); if (!slot) cell.set(k, (slot = { mat: o.material, geos: [] }));
      slot.geos.push(geo);
    });
  }
  #finishBake() {
    for (const [key, cell] of this.baking || []) {
      const [ci, cj] = key.split(',').map(Number), g = new THREE.Group();
      for (const { mat, geos } of cell.values()) {
        const merged = mergeGeometries(geos, false);
        for (const geo of merged ? [merged] : geos) { const m = new THREE.Mesh(geo, mat); m.castShadow = !this.g.stage.lite; m.receiveShadow = true; g.add(m); }
        if (merged) geos.forEach((q) => q.dispose());
      }
      this.root.add(g);
      this.list.push({ kind: 'building', def: { type: 'props' }, obj: g, x: (ci + 0.5) * CELL, z: (cj + 0.5) * CELL, name: null, baked: true });
    }
    this.baking = null;
  }

  update(dt, t, px, pz) {
    this.#wildTick(dt);
    const creating = !!this.g.titleView?.creator;
    for (const e of this.list) {
      const far = e.baked ? 240 : e.kind === 'building' && !SMALL.has(e.def.type) ? 520 : this.g.stage.lite ? 125 : 170;
      // Rooms sit on pads far out in the sea: what's in them is only seen from inside.
      const near = Math.abs(e.x - px) < far && Math.abs(e.z - pz) < far && (e.z < 3940 || !!this.g.room || pz > 3940);
      e.obj.visible = near && !(e.kind === 'monster' && e.dead > 0 && e.def.respawn > 0 && e.state === 'gone')
        // Nobody else stands in the picture while you design your character.
        && !(creating && (e.kind === 'npc' || e.kind === 'monster') && Math.abs(e.x - px) < 16 && Math.abs(e.z - pz) < 16);
      // Far things leave the scene altogether, so the thousands of them cost nothing each frame.
      if (near !== (e.inScene ?? true) && (e.inScene === false || e.obj.parent === this.root)) { near ? this.root.add(e.obj) : this.root.remove(e.obj); e.inScene = near; }
      if (!near) continue;
      // Phones: people and creatures close to you cast a real shadow; the rest keep a cheap dark patch.
      const blob = e.obj.userData.blob;
      if (blob) {
        const close = Math.abs(e.x - px) < 26 && Math.abs(e.z - pz) < 26;
        if (close !== !!e.realShadow) { e.realShadow = close; blob.visible = !close; e.obj.traverse((o) => { if (o.isMesh && !o.userData.keep) o.castShadow = close; }); }
      }
      if (e.kind === 'node') {
        if (e.depleted > 0) {
          e.depleted -= dt;
          if (e.depleted <= 0) {
            e.depleted = 0; e.picks = e.def.picks || 0;
            if (e.obj.userData.full) e.obj.userData.full.visible = true;
            if (e.obj.userData.empty) e.obj.userData.empty.visible = false;
          }
        }
        if (e.obj.userData.rings) e.obj.userData.rings.forEach((r, i) => { const p = (t * 0.5 + i / 3) % 1; r.scale.setScalar(0.4 + p * 1.6); r.material.opacity = 0.55 * (1 - p); });
      }
      if (e.kind === 'npc') this.#npc(e, dt, t);
    }
    this.spinners?.forEach((s) => (s.rotation.z += dt * 0.4));
  }

  #npc(e, dt, t) {
    // Stand on the ground as drawn: at start-up the ground nearby may not be built yet, and on rough
    // ground the first guess can leave someone floating, so check again now and then.
    if (!e.def.inside && !e.goal && (e.snapT = (e.snapT || 0) - dt) < 0) { e.snapT = 1.5 + Math.random(); e.obj.position.y = this.g.standAt(e.x, e.z); }
    if (e.def.sit) { e.ch.state = 'sit'; e.ch.update(dt); return; }
    if (e.talking) { e.ch.state = 'talk'; e.ch.update(dt); return; }
    e.t -= dt;
    const indoors = e.def.inside && this.g.room?.id === e.def.inside;
    if (e.def.inside && !indoors) return;   // nobody is watching that room
    if (e.wander && e.t <= 0 && !e.goal) {
      e.t = 4 + Math.random() * 6;
      const a = Math.random() * 6.28, d = Math.random() * e.wander;
      const x = e.home.x + Math.cos(a) * d, z = e.home.z + Math.sin(a) * d;
      const [i, j] = this.g.grid.toTile(x, z);
      if (this.g.grid.walkable(i, j) && (!indoors || this.g.roomFree(x, z))) { e.goal = { x, z }; e.goalT = 0; } else if (indoors) e.t = 0.6;
    }
    const pt = e.def.patrol;
    if (pt && !e.goal && e.t <= 0) {
      // Walk the road to the far end and back, stopping now and then.
      if (e.patrolAt + e.patrolDir < 0 || e.patrolAt + e.patrolDir >= pt.length) { e.patrolDir = -e.patrolDir; e.t = 6 + Math.random() * 10; }
      else { e.patrolAt += e.patrolDir; e.goal = { x: pt[e.patrolAt][0], z: pt[e.patrolAt][1] }; if (Math.random() < 0.08) e.t = 3 + Math.random() * 5; }
    }
    if (e.goal) {
      const dx = e.goal.x - e.x, dz = e.goal.z - e.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { e.goal = null; e.ch.state = 'idle'; }
      else {
        const sp = indoors ? 1.15 : 1.6, s = Math.min(d, sp * dt); e.x += dx / d * s; e.z += dz / d * s; e.obj.rotation.y = Math.atan2(dx, dz); e.ch.state = 'walk'; e.ch.moveSpeed = sp;
        // indoors people step round the furniture, and give up on a spot they can't get to
        if (indoors) { const p = this.g.pushOut(e.x, e.z, 0.3); e.x = p[0]; e.z = p[1]; if ((e.goalT = (e.goalT || 0) + dt) > 7 || (p[2] && d < 0.8)) { e.goal = null; e.ch.state = 'idle'; } }
      }
      e.obj.position.set(e.x, this.g.standAt(e.x, e.z), e.z);
    }
    e.ch.update(dt);
  }
}

export { animateCreature };

// Same rule as the walk grid: dry land, gentle enough to walk on.
function standable(x, z) { return height(x, z) > 0.8 && slope(x, z) < 0.17; }
function nearestStandable(x0, z0) {
  for (let d = 6; d < 600; d += 6) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d;
      if (standable(x, z)) return [x, z];
    }
  }
  return [x0, z0];
}
