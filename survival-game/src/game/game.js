import * as THREE from 'three';
import { WorldStreamer } from '../world/streamer.js';
import { LakeWater } from '../world/water.js';
import { DepthMap } from '../world/depthmap.js';
import { makeWaterNormals, makeDetailTexture } from '../world/textures.js';
import { buildWaterfall } from '../world/waterfall.js';
import { lavaMaterial, tickLava } from '../world/lava.js';
import { Undergrowth } from '../world/undergrowth.js';
import { Clouds } from '../world/clouds.js';
import { Sparks } from '../world/sparks.js';
import { Wisps } from '../world/wisps.js';
import { regionAt, regionWeights, roadInfo, isRoad, seaIsleAt, caveAt, POCKET, LAVA, inLava } from '../world/heightfield.js';
import { roomModel } from './interiors.js';
import { SEE_THROUGH, WIND as TREE_WIND } from '../world/trees.js';
import { Guide } from './guide.js';
import { Ambient } from '../world/ambient.js';
import { FIRE, campfireModel } from '../world/fire.js';
import { Grid, TILE } from './grid.js';
import { Character, DEFAULT_LOOK } from './character.js';
import { FollowCamera } from './camera.js';
import { Input } from './input.js';
import { PlayerState, Events, cap } from './state.js';
import { smallTalk } from '../data/smalltalk.js';
import { Entities, animateCreature } from './entities.js';
import { RES } from './resources.js';
import { QuestLog } from './quests.js';
import { itemModel } from './models.js';
import { styleOf, armourEnv } from './armour.js';
import { item, TIERS, SPELLS } from '../data/items.js';
import { PEOPLE, INNKEEPER, ABOUT, pick } from '../data/dialogue.js';
import { Tutorial } from './tutorial.js';
import { TRAVEL } from '../data/questRewards.js';
import { WAYSTONES, DEEPWAY, WAYSTONE_SPARKS, DEEPWAY_FARE, pvpAt } from '../data/travel.js';
import { QUESTS } from '../data/quests.js';
import { MONSTERS } from '../data/monsters.js';
import { TOWNS, RESPAWN, SPAWN, SHOPS, RESOURCES, SPAWNS, BUILDINGS, STATIONS, COACHES, ROOMS } from '../data/world.js';
import { makeActivity, swing, monsterStats, cookOptions, smeltOptions, smithOptions, craftOptions, canMake } from './actions.js';

// Forest tree kind -> [what chopping it gives, the name shown]. Spruce and fir are softwood like pine;
// birch and poplar chop like oak.
const WILD_TREES = { pine: ['pine', 'Pine'], spruce: ['pine', 'Spruce'], fir: ['pine', 'Fir'], oak: ['oak', 'Oak'], birch: ['oak', 'Birch'], poplar: ['oak', 'Poplar'], maple: ['maple', 'Maple'], willow: ['willow', 'Willow'], snowspruce: ['pine', 'Spruce'], snowfir: ['pine', 'Fir'], palm: ['oak', 'Palm'], jungle: ['maple', 'Jungle tree'] };
const TICK = 0.6;
export const WALK = 3.4, RUN = 6.2;

export class Game {
  constructor(stage, ui) {
    this.stage = stage; this.ui = ui; ui.game = this;
    armourEnv(stage.renderer);
    this.events = new Events();
    this.player = PlayerState.load(this.events);
    this.time = 0; this.tickAcc = 0; this.ticks = 0;
    this.path = []; this.pending = null; this.activity = null; this.combat = null;
    this.groundItems = []; this.fires = [];
    this.hour = 9; this.weather = 0; this.weatherTarget = 0;
  }

  async init(progress = () => {}) {
    const st = this.stage;
    const detail = makeDetailTexture();
    this.streamer = new WorldStreamer(st.scene, detail, { lite: st.lite });
    progress(0.1, 'Shaping the land');
    await frame();
    this.streamer.buildFar();
    progress(0.35, 'Filling the lakes');
    await frame();
    // Solid ground: cliffs and steep hillsides, and high mountain ridges away from
    // roads and passes. Places with content (towns, rocks, camps) stay open.
    const open = [...RESOURCES.map((r) => [r.x, r.z, (r.r || 10) + 25]), ...SPAWNS.map((s) => [s.x, s.z, (s.r || 10) + 25]), ...BUILDINGS.map((b) => [b.x, b.z, 40]), ...STATIONS.map((s) => [s.x, s.z, 20])];
    const isOpen = (x, z) => open.some(([ox, oz, r]) => Math.abs(ox - x) < r && Math.abs(oz - z) < r && Math.hypot(ox - x, oz - z) < r);
    const solidAt = (x, z, y) => {
      const road = roadInfo(x, z).d < 7;
      if (road) return false;
      if (inLava(x, z, y)) return true;
      if (this.streamer.slopeAt(x, z) > 0.2) return true;
      return y > 150 && !isOpen(x, z);
    };
    this.grid = new Grid((x, z) => this.streamer.heightAt(x, z), (x, z) => this.streamer.slopeAt(x, z), solidAt);
    this.groundAt = (x, z) => {
      const h = this.streamer.heightAt(x, z);
      for (const d of this.entities?.docks || []) {
        const { cx, cz, len, rot } = d.dockRect; const c = Math.cos(rot), s = Math.sin(rot);
        const dx = x - cx, dz = z - cz; const lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) < 1.6 && Math.abs(lz) < len / 2 + 0.5) return Math.max(h, 1.4);
      }
      return h;
    };
    // Where feet rest: the highest point under the footprint, so on a slope the uphill foot
    // is on the surface instead of the body sinking into the hill.
    this.standAt = (x, z, r = 0.45) => {
      let y = this.groundAt(x, z);
      for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) y = Math.max(y, this.groundAt(x + dx, z + dz));
      // indoors, steps and daises lift whoever stands on them
      const R = z > POCKET.z - 14 ? this.roomAt(x, z) : null;
      if (R?.floors) for (const f of R.floors) if (Math.abs(x - R.x - f.x) <= f.w / 2 && Math.abs(z - R.z - f.z) <= f.d / 2) y = Math.max(y, POCKET.y + f.y);
      return y;
    };
    this.entities = new Entities(this);
    this.entities.build();
    this.streamer.isReserved = (x, z) => roadInfo(x, z).d < 6 || this.entities.isReserved(x, z);
    progress(0.5, 'Raising the towns');
    await frame();

    const depth = new DepthMap((x, z) => this.streamer.heightAt(x, z));
    this.depth = depth;
    this.water = new LakeWater(new THREE.PlaneGeometry(14000, 14000), { normals: makeWaterNormals(), depth: depth.texture, depthExtent: depth.extent, sunDirection: st.sunDir });
    this.water.rotation.x = -Math.PI / 2;
    this.water.material.uniforms.depthCenter.value = depth.center;
    st.scene.add(this.water);

    // Lava in the Ashen Reach.
    this.lava = new THREE.Mesh(new THREE.CircleGeometry(LAVA.r, 96), lavaMaterial());
    this.lava.onBeforeRender = () => tickLava(performance.now() / 1000);
    this.lava.rotation.x = -Math.PI / 2; this.lava.position.set(LAVA.x, LAVA.y, LAVA.z);
    st.scene.add(this.lava);
    this.lavaLevel = LAVA.y;

    this.falls = buildWaterfall();
    st.scene.add(this.falls.group);
    this.wind = { value: 0 };
    this.grassPlayer = { value: new THREE.Vector3(1e6, 0, 1e6) };
    this.undergrowth = new Undergrowth(st.scene, { heightAt: (x, z) => this.streamer.heightAt(x, z), blocked: (x, z) => { const [i, j] = this.grid.toTile(x, z); return !this.grid.walkable(i, j); }, wind: this.wind, player: this.grassPlayer, lite: st.lite });

    // Player
    this.me = new Character(this.player.d.look || {});
    st.scene.add(this.me.root);
    this.pos = new THREE.Vector3(this.player.d.pos.x, 0, this.player.d.pos.z);
    Character.eye = this.pos; Character.near = this.stage.lite ? 12 : 26;   // people further off than this draw their lighter version
    this.streamer.setFocus(this.pos.x, this.pos.z, { immediate: true });
    progress(0.85, 'Lighting the lanterns');
    await frame();
    this.pos.y = this.standAt(this.pos.x, this.pos.z);
    this.me.root.position.copy(this.pos);
    this.updateHeldTool();
    this.events.on('equip', () => this.updateHeldTool());

    this.cam = new FollowCamera(st.camera, (x, z) => this.streamer.heightAt(x, z));
    this.cam.inside = (x, z) => !this.room && this.grid.tallAt(x, z);
    this.quests = new QuestLog(this);
    this.tutorial = new Tutorial(this);
    this.tutorial.start();
    this.guide = new Guide(this);
    this.ambient = new Ambient(st.scene);
    this.wisps = new Wisps(st.scene, { groundAt: (x, z) => this.groundAt(x, z), lite: st.lite });
    this.clouds = new Clouds(st.scene, st.lite ? 34 : 46);
    this.sparks = new Sparks(st.scene);
    this.input = new Input(st.renderer.domElement, {
      onTap: (x, y) => this.tap(x, y, false),
      onLongPress: (x, y) => this.tap(x, y, true),
      onDrag: (dx, dy) => this.cam.rotate(dx, dy),
      onZoom: (f) => this.cam.zoom(f),
    });
    this.raycaster = new THREE.Raycaster();
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, fog: false }));
    this.marker.renderOrder = 20;
    this.marker.rotation.x = -Math.PI / 2; this.marker.visible = false; this.marker.layers.set(1);
    st.scene.add(this.marker);
    this.depth.update(this.pos.x, this.pos.z, true);
    this.events.on('levelup', ({ skill, level }) => this.ui.levelUp(skill, level));
    this.events.on('xp', (e) => this.ui.xpDrop(e));
    setInterval(() => this.save(), 15000);
    addEventListener('pagehide', () => this.save(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(true); });
    progress(1, 'Ready');
  }

  updateGear() {
    const eq = this.player.d.equip, gear = {};
    for (const slot of ['head', 'body', 'legs', 'hands', 'feet', 'shield']) {
      const it = eq[slot] && item(eq[slot].id);
      if (it) gear[slot] = { color: it.color, metal: TIERS.some((t) => it.id.startsWith(t.id + '_')), style: styleOf(it.id) };
    }
    const key = JSON.stringify(gear);
    if (key !== this.gearKey) { this.gearKey = key; this.gear = gear; this.me.setGear(gear); this.net?.dressed(); }
  }

  // New character: fresh save on Lantern Isle, written everywhere before the page reloads
  // (otherwise the save-on-close would carry the old position into the new character).
  async startOver() {
    const name = this.player.d.name;
    this.player.reset(); this.player.d.name = name;
    this.stopAll(); this.path = [];
    this.pos.set(SPAWN.x, this.groundAt(SPAWN.x, SPAWN.z), SPAWN.z);
    this.player.d.pos = { ...SPAWN };
    this.player.save();
    this.startingOver = true;
    try { if (this.account) { this.account.lastCloud = 0; await this.account.push(this.player.d, true); } } catch (e) { /* the newer local copy wins next time */ }
    location.reload();
  }

  // Where the player should head next: the training target, else the next person in a quest you are on.
  goal() {
    if (this.tutorial?.active) { const t = this.tutorial.target(); if (t) return { x: t.x, z: t.z, label: this.tutorial.step?.title }; }
    for (const q of QUESTS) {
      if (this.quests.status(q.id) !== 'active') continue;
      const st = this.quests.step(q.id);
      const id = st?.npc || (st?.reach ? null : null);
      if (st?.reach) return { x: st.reach.x, z: st.reach.z, label: q.name };
      if (id) { const n = this.entities.npcs.find((e) => e.def.id === id); if (n) return { x: n.x, z: n.z, label: q.name }; }
    }
    return null;
  }

  save(force = false) {
    if (this.startingOver) return;
    this.player.d.pos = { x: this.pos.x, z: this.pos.z };
    this.player.save();
    this.account?.push(this.player.d, force);
  }

  // Switch to another save (after signing in): keeps the world, moves you to where you left off.
  adopt(data, key) {
    this.stopAll(); this.path = [];
    this.player.d = PlayerState.fix(data);
    this.player.key = key;
    const p = data.pos || RESPAWN;
    this.teleport(p.x, p.z);
    this.me.setLook({ ...DEFAULT_LOOK, ...(this.player.d.look || {}) });
    this.gearKey = null; this.heldId = undefined;
    this.updateHeldTool();
    this.player.save();
    this.ui.refreshHud?.();
    this.tutorial?.start();
  }

  updateHeldTool() {
    this.updateGear();
    const w = this.player.d.equip.weapon;
    let id = w?.id || null;
    // Show the tool you are using while working.
    if (this.activity?.toolShown) id = this.activity.toolShown;
    if (this.heldId === id) return;
    this.heldId = id;
    this.net?.dressed();
    if (!id) return this.me.setTool(null);
    this.me.setTool(...heldModel(id, !!this.activity));
  }

  // ----- Input -----
  pick(sx, sy) {
    const ndc = new THREE.Vector2((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.stage.camera);
    this.raycaster.layers.enableAll();
    const objs = this.entities.list.filter((e) => e.obj.visible && Math.abs(e.x - this.pos.x) < 160 && Math.abs(e.z - this.pos.z) < 160 && e.kind !== 'building' && !e.ghost && !(e.kind === 'node' && e.depleted)).map((e) => e.obj);
    for (const gi of this.groundItems) objs.push(gi.obj);
    const hits = this.raycaster.intersectObjects(objs, true);
    let ent = null, hitDist = Infinity;
    for (const h of hits) { if (!Number.isFinite(h.distance)) continue; let o = h.object; while (o && !o.userData.entity && !o.userData.ground) o = o.parent; if (o) { ent = o.userData.entity || o.userData.ground; hitDist = h.distance; break; } }
    // Ground
    const near = [];
    for (const c of this.streamer.chunks.values()) if (Math.max(Math.abs(c.cx - this.streamer.focus.x), Math.abs(c.cz - this.streamer.focus.y)) <= 1) near.push(c.mesh);
    const gh = this.raycaster.intersectObjects(near, false)[0];
    let ground = gh ? gh.point : null;
    if (!ground || ground.y < 0) {
      const t = -this.raycaster.ray.origin.y / this.raycaster.ray.direction.y;
      if (t > 0 && (!gh || gh.point.y < 0)) ground = this.raycaster.ray.at(t, new THREE.Vector3());
    }
    // A tap near a person, creature or dropped thing on the screen counts as tapping it, even when the
    // ray slips past (between the legs, over a shoulder, beside a small thing lying in the grass).
    if (!ent) {
      const v = new THREE.Vector3(), cam = this.stage.camera; let bd = 1;
      const tryIt = (e, x, y, z, px) => {
        v.set(x, y, z).project(cam); if (v.z > 1 || v.z < -1) return;
        const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - sx, (-v.y * 0.5 + 0.5) * innerHeight - sy) / px;
        if (d < bd) { bd = d; ent = e; }
      };
      for (const e of this.entities.list) {
        if ((e.kind !== 'npc' && e.kind !== 'monster') || !e.obj.visible || e.dead || e.ghost || Math.abs(e.x - this.pos.x) > 40 || Math.abs(e.z - this.pos.z) > 40) continue;
        const h = e.kind === 'npc' ? 1.8 : e.model?.height || 1;
        tryIt(e, e.x, e.obj.position.y + h * 0.55, e.z, 30); tryIt(e, e.x, e.obj.position.y + h * 0.15, e.z, 26);
      }
      for (const gi of this.groundItems) tryIt(gi, gi.obj.position.x, gi.obj.position.y + 0.1, gi.obj.position.z, 34);
    }
    // Fat fingers: a tap that lands just beside something still counts as tapping it.
    if (!ent && ground) {
      let best = null, bs = 1;
      for (const e of this.entities.list) {
        if (!e.obj.visible || (e.kind === 'monster' && e.dead) || e.depleted || e.ghost || Math.abs(e.x - ground.x) > 4 || Math.abs(e.z - ground.z) > 4) continue;
        const reach = e.kind === 'monster' || e.kind === 'npc' ? 2.2 : e.kind === 'node' ? (e.water ? 3.2 : e.def.type === 'tree' ? 0 : 1.5) : e.kind === 'fire' ? 1.9 : e.kind === 'station' ? 1.7 : 0;
        if (!reach) continue;
        const sc = Math.hypot(e.x - ground.x, e.z - ground.z) / reach;
        if (sc < bs) { bs = sc; best = e; }
      }
      ent = best;
      if (best) hitDist = gh ? gh.distance : 0;
    }
    if (ent && gh && gh.distance < hitDist - 3 && ent.kind !== 'monster' && ent.kind !== 'npc') ent = null;
    // Any tree in the forest can be chopped, not only the marked groves.
    if (!ent) {
      const cam = this.stage.camera.position, toMe = cam.distanceTo(this.pos);
      for (const c of this.streamer.chunks.values()) {
        if (Math.max(Math.abs(c.cx - this.streamer.focus.x), Math.abs(c.cz - this.streamer.focus.y)) > 1) continue;
        for (const f of c.flora) {
          if (!WILD_TREES[f.kind]) continue;
          const mesh = f.near.visible ? f.near : f.far;
          // Only the trunk and low branches count, so tapping the ground beyond a tree still walks there.
          // Boughs can hang in front of a trunk, so look through every hit for one on a trunk.
          const h = this.raycaster.intersectObject(mesh, false).find((q) => { const t = f.list[q.instanceId]; return q.point.y - t[1] <= 3 && Math.hypot(q.point.x - t[0], q.point.z - t[2]) <= 1.3; });
          if (!h || (gh && gh.distance < h.distance - 1) || h.distance > hitDist || h.distance > 30) continue;
          const [x, y, z] = f.list[h.instanceId];
          // Skip trees that are faded out because they stand between the camera and you.
          if (Math.hypot(x - cam.x, z - cam.z) < toMe - 2 && h.distance < toMe - 3 && Math.hypot(x - this.pos.x, z - this.pos.z) < 9) continue;
          // A tree you can't chop yet doesn't stop you walking: a plain tap goes to the ground by it.
          if (!this.wantMenu && RES[WILD_TREES[f.kind][0]]?.lvl > this.player.level('woodcutting')) continue;
          ent = this.entities.wildTree(f, h.instanceId, WILD_TREES[f.kind][0], x, y, z, WILD_TREES[f.kind][1]); hitDist = h.distance;
        }
      }
    }
    return { ent, ground };
  }

  tap(sx, sy, long) {
    if (this.ride) return;
    if (this.player.d.hp <= 0) return;
    const use = this.ui.useItem;
    this.wantMenu = long;
    // Other players: a tap on one offers trade, friends, report and mute.
    const other = !use && this.net?.pickPlayer(sx, sy);
    if (other) { this.ui.tapMark(sx, sy, 'talk'); return this.ui.contextMenu(sx, sy, this.net.optionsFor(other)); }
    const { ent, ground } = this.pick(sx, sy);
    const opts = this.optionsFor(ent, ground, use);
    if (!opts.length) return;
    if (long && opts.length > 1) return this.ui.contextMenu(sx, sy, opts);
    // Show what the tap did: a red X to attack, a speech mark to talk, a green ring to take, amber to work.
    if (ent && !(ent.kind === 'monster' && ent.dead)) this.ui.tapMark(sx, sy, ent.kind === 'monster' ? 'attack' : ent.kind === 'npc' ? 'talk' : ent.kind === 'ground' ? 'take' : 'use');
    opts[0].run();
  }

  optionsFor(ent, ground, use) {
    const o = [];
    const P = this.player;
    if (use) {
      const it = item(use.id);
      if (ent) o.push({ label: `Use ${it.name} on ${ent.name || 'it'}`, run: () => this.goDo(ent, { use }) });
      else if (ground) o.push({ label: `Walk here`, run: () => { this.ui.cancelUse(); this.walkTo(ground.x, ground.z); } });
      return o;
    }
    if (ent) {
      const n = ent.name || '';
      if (ent.kind === 'node') {
        const d = ent.def;
        const verb = d.type === 'tree' ? 'Chop' : d.type === 'rock' ? 'Mine' : d.type === 'fish' ? d.action : (d.verb || 'Pick');
        o.push({ label: `${verb} ${d.type === 'fish' ? '' : n}`.trim(), run: () => this.goDo(ent) });
      } else if (ent.kind === 'station') o.push({ label: ent.label ? ent.label : ent.res === 'cave_mouth' ? (ent.travel.inside ? 'Climb out' : `Enter ${n}`) : ent.res === 'hearth_chest' ? 'Open hearth chest' : ent.res === 'waystone' ? `Touch the ${n.toLowerCase()}` : ent.res === 'deepway' ? `Ride the ${n.toLowerCase()}` : `${ent.def.action} at ${n.toLowerCase()}`, run: () => this.goDo(ent) });
      else if (ent.kind === 'npc') {
        o.push({ label: `Talk to ${n}`, run: () => this.goDo(ent, { talk: true }) });
        if (ent.def.inn) o.push({ label: 'Hearth chest', run: () => this.goDo(ent, { bank: true }) });
        if (ent.def.shop) o.push({ label: 'Trade', run: () => this.goDo(ent, { trade: true }) });
      } else if (ent.kind === 'monster' && !ent.dead) o.push({ label: `Attack ${n} (level ${ent.def.level})`, run: () => this.attack(ent) });
      else if (ent.kind === 'ground') o.push({ label: `Take ${item(ent.id).name}`, run: () => this.goDo(ent, { take: true }) });
      else if (ent.kind === 'fire') o.push({ label: 'Cook on fire', run: () => this.goDo(ent) });
      if (ent.kind !== 'ground') o.push({ label: `Examine ${n}`, run: () => this.ui.message(this.examine(ent)) });
    }
    if (ground) o.push({ label: 'Walk here', run: () => this.walkTo(ground.x, ground.z) });
    if (ent && ent.kind === 'monster' && ent.dead) o.length = o.filter((x) => x.label === 'Walk here').length;
    return o.length && o[0].label === 'Walk here' && ent ? o : o;
  }

  examine(e) {
    if (e.kind === 'monster') return `${e.def.name}, level ${e.def.level}.`;
    if (e.kind === 'npc') return `${e.name}.`;
    if (e.kind === 'node') { const d = e.def; return d.lvl ? `Needs ${cap(d.skill)} level ${d.lvl}.` : `${d.name}.`; }
    return `${e.name}.`;
  }

  stopAll() { this.activity?.onEnd?.(); this.activity = null; this.combat = null; this.pending = null; this.me.state = 'idle'; if (this.talkingTo) { this.talkingTo.talking = false; this.talkingTo = null; } this.updateHeldTool(); }

  walkTo(x, z, then = null, near = 0, targetTile = null) {
    this.stopAll();
    const [si, sj] = this.grid.toTile(this.pos.x, this.pos.z);
    const [gi, gj] = targetTile || this.grid.toTile(x, z);
    const path = this.grid.findPath(si, sj, gi, gj, { near });
    if (!path) { this.ui.message("You can't reach that."); return false; }
    this.path = path.map(([i, j]) => this.grid.center(i, j));
    if (!near) { this.marker.position.set(x, this.groundAt(x, z) + 0.08, z); this.marker.visible = true; this.markerT = 1.2; }
    this.pending = then;
    if (!this.path.length && then) { this.pending = null; then(); }
    return true;
  }

  goDo(ent, opt = {}) {
    const isWater = ent.kind === 'node' && ent.water;
    const near = ent.kind === 'npc' ? 1 : isWater ? 3 : ent.kind === 'building' ? 4 : ent.kind === 'ground' ? 0 : 1;
    // someone behind a counter is spoken to across it, from the customer's side
    const sv = ent.def?.serve;
    if (sv && this.room) { if (Math.hypot(sv.x - this.pos.x, sv.z - this.pos.z) < 1.4) return this.interact(ent, opt); const [i, j] = this.grid.toTile(sv.x, sv.z); return this.walkTo(sv.x, sv.z, () => this.interact(ent, opt), this.grid.walkable(i, j) ? 0 : 1); }
    const [ti, tj] = this.grid.toTile(ent.x, ent.z);
    this.walkTo(ent.x, ent.z, () => this.interact(ent, opt), near, [ti, tj]);
    if (ent.kind === 'npc') { ent.goal = null; }
  }

  face(x, z) { this.me.root.rotation.y = Math.atan2(x - this.pos.x, z - this.pos.z); }

  interact(ent, opt) {
    this.face(ent.x, ent.z);
    const P = this.player;
    if (opt.use) return this.useOn(opt.use, ent);
    if (opt.take) return this.takeGround(ent);
    if (ent.kind === 'npc') {
      if (opt.bank) return this.ui.openBank();
      if (opt.trade) return this.ui.openShop(SHOPS[ent.def.shop]);
      ent.talking = true; this.talkingTo = ent;
      if (!ent.def.sit) ent.obj.rotation.y = Math.atan2(this.pos.x - ent.x, this.pos.z - ent.z);
      if (ent.def.tutor) { ent.talking = false; return this.tutorial.talkOrla(ent.name); }
      if (ent.def.ferry) { ent.talking = false; return this.tutorial.talkTeg(ent.name); }
      const q = this.quests.talk(ent.def.id);
      const done = () => { ent.talking = false; this.talkingTo = null; };
      const name = ent.name;
      if (q?.offer) {
        const offer = q.offer;
        const accept = { label: `Start "${offer.name}"`, run: () => { const more = this.quests.accept(offer); if (more.length) this.ui.dialog({ name, lines: more, onClose: done }); else done(); } };
        const later = { label: 'Not right now', run: done };
        const more = ABOUT[offer.id] ? { label: 'Tell me more first', run: () => this.ui.dialog({ name, lines: ABOUT[offer.id], choices: [accept, later] }) } : null;
        return this.ui.dialog({ name, lines: q.lines, choices: [accept, more, later].filter(Boolean) });
      }
      if (q) return this.ui.dialog({ name, lines: q.lines, onClose: done });
      if (ent.def.coach) return this.coach(ent, done);
      // Ordinary conversation: a greeting, then questions you can ask.
      const who = PEOPLE[ent.def.id] || (ent.def.inn ? INNKEEPER : null);
      let hello = who ? pick(who.greet) : null;
      for (const [qid, lines] of Object.entries(who?.after || {})) if (this.quests.status(qid) === 'done' && Math.random() < 0.6) hello = pick(lines);
      if (!hello) hello = ent.def.talk ? pick(ent.def.talk) : 'Good day.';
      for (const qq of QUESTS) if (qq.start === ent.def.id && this.quests.status(qq.id) === 'active') {
        const st = this.quests.step(qq.id);
        if (st?.hint) hello = `${pick(['Any luck?', 'How is it going?', 'Still at it?'])} ${st.hint}`;
      }
      const menu = () => {
        const c = (who?.topics || []).map((t) => ({ label: t.q, run: () => this.ui.dialog({ name, lines: t.a, choices: menu() }) }));
        if (ent.def.inn) {
          c.push({ label: 'Open my hearth chest', run: () => { done(); this.ui.openBank(); } });
          const up = P.chestUpgrade();
          if (up) c.push({ label: `Make my chest bigger (${up.cost.toLocaleString()} coins)`, run: () => {
            const err = P.buyChestUpgrade();
            this.ui.dialog({ name, lines: [err || pick(INNKEEPER.upgraded).replace('{n}', P.chestSize())], choices: menu() });
          } });
        }
        for (const [rid, route] of Object.entries(TRAVEL)) for (const st of route.stops) if (st.npc === ent.def.id) {
          if (route.quest && this.quests.status(route.quest) !== 'done') continue;
          const fare = route.fare || 0;
          c.push({ label: fare ? `Sail to ${st.to} (${fare} coins)` : `Sail to ${st.to}`, run: () => {
            done();
            if (fare && this.player.count('coins') < fare) return this.ui.message(`The crossing costs ${fare} coins.`);
            if (fare) this.player.remove('coins', fare);
            this.ui.fade(() => { this.teleport(st.x, st.z); this.ui.message(`You sail to ${st.to}.`, 'good'); });
          } });
        }
        if (ent.def.errand) c.push(...this.errandChoices(ent, done, menu));
        if (ent.def.shop) c.push({ label: 'Show me your wares', run: () => { done(); this.ui.openShop(SHOPS[ent.def.shop]); } });
        c.push({ label: 'How are things?', run: () => this.ui.dialog({ name, lines: [smallTalk(ent)], choices: menu() }) });
        c.push({ label: 'Goodbye', run: done });
        return c;
      };
      const choices = menu();
      return this.ui.dialog({ name, lines: [hello], choices: choices.length > 1 ? choices : null, onClose: done });
    }
    if (ent.kind === 'station' || ent.kind === 'fire') return this.station(ent);
    if (ent.kind === 'building' && ent.locked) {
      if (!P.has(ent.locked)) return this.ui.message('The door is locked.');
      this.quests.checkReach(this.pos.x, this.pos.z);
      return;
    }
    const act = makeActivity(this, ent);
    if (act) this.startActivity(act, ent);
  }

  startActivity(act, ent) {
    this.activity = { ...act, ent, count: 0 };
    const tools = { chop: 'wc', mine: 'mine' };
    if (tools[act.anim]) {
      const best = this.bestToolId(tools[act.anim]);
      this.activity.toolShown = best;
    } else if (act.anim === 'fish' && ent?.def?.tool) this.activity.toolShown = ent.def.tool;
    else if (act.anim === 'smith') this.activity.toolShown = this.player.has('hammer') ? 'hammer' : null;
    if (ent && ent.x !== undefined) this.face(ent.x, ent.z);
    this.updateHeldTool();
    this.me.state = act.anim;
  }

  bestToolId(kind) {
    let best = null, bp = 0;
    const c = (id) => { const t = item(id)?.tool; if (t?.[kind] > bp && !this.player.meetsReq(id)) { bp = t[kind]; best = id; } };
    for (const s of this.player.d.inv) if (s) c(s.id);
    if (this.player.d.equip.weapon) c(this.player.d.equip.weapon.id);
    return best;
  }

  station(ent) {
    const P = this.player;
    const kind = ent.kind === 'fire' ? 'campfire' : ent.res;
    if (kind === 'hearth_chest') return this.ui.openBank();
    if (kind === 'waystone') return this.waystone(ent);
    if (kind === 'deepway') return this.deepway(ent);
    if (kind === 'door' || kind === 'stairs_up' || kind === 'stairs_down') {
      const t = ent.travel;
      return this.ui.fade(() => {
        if (t.room) {
          // into a room: just inside its door, or beside the stairs you came by
          const R = ROOMS.find((r) => r.id === t.room), back = R.doors.find((d) => d.to === t.from);
          this.showRoom(R);
          if (back) this.teleport(R.x + back.lx + (back.lx < 0 ? 2.2 : -2.2), R.z + back.lz + 1.6); else this.teleport(R.x, R.z + R.d / 2 - 2.6);
          this.cam.yaw = 0;
        } else {
          this.teleport(t.out.x, t.out.z);
          // Stand the camera out in the street looking back at the door, not inside the roof behind you.
          const R = ROOMS.find((r) => r.id === ent.inside);
          if (R?.outside) {
            const dx = t.out.x - R.outside.x, dz = t.out.z - R.outside.z;
            this.cam.yaw = Math.atan2(dx, dz); this.me.root.rotation.y = this.cam.yaw;
            this.cam.dist = Math.max(this.cam.dist, 7); if (this.camOut) this.camOut.dist = Math.max(this.camOut.dist, 7); this.cam.first = true;
          }
        }
        this.envT = 0;
        if (t.say) this.ui.message(t.say, 'good');
      });
    }
    if (kind === 'cave_mouth') {
      const c = ent.travel;
      return this.ui.fade(() => { this.teleport(c.to.x, c.to.z); this.ui.message(c.inside ? 'You climb back out into the daylight.' : `You duck into ${c.name}. Water drips somewhere in the dark.`, 'good'); });
    }
    let opts = [];
    if (kind === 'campfire' || kind === 'range') opts = cookOptions(P);
    else if (kind === 'furnace') opts = smeltOptions(P);
    else if (kind === 'anvil') { if (!P.hasTool('hammer')) return this.ui.message('You need a hammer to work the metal.'); opts = smithOptions(); }
    else if (kind === 'spinning_wheel') opts = [{ id: 'bowstring', lvl: 1, xp: 15, needs: { flax: 1 }, skill: 'crafting' }, { id: 'thread', lvl: 1, xp: 5, needs: { flax: 1 }, skill: 'crafting' }, { id: 'cloth', lvl: 1, xp: 12, needs: { flax: 2 }, skill: 'crafting' }];
    else if (kind === 'tanner') opts = [{ id: 'leather', lvl: 1, xp: 0, needs: { cowhide: 1, coins: 5 }, skill: 'crafting' }];
    else if (kind === 'meteor') { this.quests.checkReach(this.pos.x, this.pos.z); return this.ui.message('The crater is still warm.'); }
    if (!opts.length) return this.ui.message(kind === 'campfire' || kind === 'range' ? 'You have nothing to cook.' : 'Nothing to make here.');
    this.ui.makeMenu(ent.name, opts, (r, n) => {
      const act = makeActivity(this, ent, { recipe: r, count: n });
      if (act) this.startActivity(act, ent);
    });
  }

  // Waystones: touch to attune; step between attuned stones for sparks.
  waystone(ent) {
    const P = this.player, f = P.d.flags, here = ent.travel;
    f.waystones ||= [];
    if (!f.waystones.includes(here.id)) {
      f.waystones.push(here.id);
      P.addXp('magic', 40);
      this.ui.message(`The rune flares as you touch it. You can now step to ${here.name} from any waystone you know.`, 'good');
      this.save();
    }
    const known = WAYSTONES.filter((w) => w.id !== here.id && f.waystones.includes(w.id));
    const sparks = P.count('sparks');
    const lines = [known.length ? `Step to another stone you know. Each step costs ${WAYSTONE_SPARKS} sparks, and you have ${sparks}.` : 'This is the only waystone you know. Touch others on your travels and you can step between them.'];
    const choices = known.map((w) => ({ label: `Step to ${w.name}`, run: () => {
      if (P.count('sparks') < WAYSTONE_SPARKS) return this.ui.message(`You need ${WAYSTONE_SPARKS} sparks to step through. Chisel glimmer shards or buy them from a shop.`);
      P.remove('sparks', WAYSTONE_SPARKS); P.addXp('magic', 15);
      this.ui.fade(() => { this.teleport(w.x + 2.5, w.z + 2.5); this.ui.message(`You step through to ${w.name}.`, 'good'); this.sfx?.('teleport'); });
    } }));
    choices.push({ label: 'Leave it', run: () => {} });
    this.ui.dialog({ name: ent.name, lines, choices });
  }

  // Carriages: a driver takes you to any town's carriage post for a fare that grows with the distance.
  coach(ent, done) {
    const P = this.player, name = ent.name;
    const fareTo = (c) => Math.max(10, Math.round(Math.hypot(c.x - ent.x, c.z - ent.z) / 35 / 5) * 5);
    const stops = COACHES.filter((c) => c.town && Math.hypot(c.x - ent.x, c.z - ent.z) > 120).sort((a, b) => fareTo(a) - fareTo(b));
    const choices = stops.map((c) => ({ label: `${c.name} (${fareTo(c)} coins)`, run: () => {
      done();
      const fare = fareTo(c);
      if (P.count('coins') < fare) return this.ui.message(`The ride to ${c.name} is ${fare} coins and you have ${P.count('coins')}. Selling logs, fish or ore to any shop is the quickest way to earn it.`);
      P.remove('coins', fare);
      this.ui.fade(() => { this.startRide(c); this.save(); });
    } }));
    choices.push({ label: 'I will walk', run: done });
    this.ui.dialog({ name, lines: [pick(['Where to? The horse knows every road.', 'Climb up if you have the coin. Beats walking.', 'Long way on foot. I can have you there before your boots are dry.']), `You have ${P.count('coins')} coins.`], choices });
  }

  // Errands: small paid jobs from people on the road. Each can be done again after a while.
  errandState(e) {
    const f = this.player.d.flags; f.errands ||= {}; f.errandDone ||= {};
    return { active: f.errands[e.id], wait: Math.max(0, 900 - (this.player.d.playSeconds - (f.errandDone[e.id] ?? -1e9))) };
  }
  errandPay(e) {
    if (e.kind === 'bring') { const v = item(e.item).value || 5; return { coins: Math.round(v * e.n * 1.6 + 20), xp: Math.round(v * e.n * 2.2 + 60) }; }
    const L = MONSTERS[e.m].level; return { coins: Math.round(L * e.n * 5 + 25), xp: Math.round(L * e.n * 14 + 80) };
  }
  errandText(e) { return e.kind === 'bring' ? `${e.n} ${item(e.item).name.toLowerCase()}` : `${e.n} ${MONSTERS[e.m].name.toLowerCase()}${e.n > 1 ? 's' : ''}`; }
  errandChoices(ent, done, menu) {
    const P = this.player, e = ent.def.errand, name = ent.name, st = this.errandState(e), pay = this.errandPay(e), f = P.d.flags;
    const say = (lines) => this.ui.dialog({ name, lines, onClose: done });
    if (!st.active) {
      if (st.wait > 0) return [{ label: 'Anything else you need?', run: () => this.ui.dialog({ name, lines: ['Not just now. Come by again later and I might.'], choices: menu() }) }];
      const ask = e.kind === 'bring' ? `I am short of supplies. Bring me ${this.errandText(e)} and I will pay ${pay.coins} coins.` : `There are ${MONSTERS[e.m].name.toLowerCase()}s about and they are a trouble to me. Deal with ${e.n} of them and I will pay ${pay.coins} coins.`;
      return [{ label: 'Need a hand with anything?', run: () => this.ui.dialog({ name, lines: [ask], choices: [
        { label: 'I will do it', run: () => { f.errands[e.id] = { k: P.d.kills[e.m] || 0, who: name, x: Math.round(ent.x), z: Math.round(ent.z) }; this.events.emit('quests'); this.save(); say([e.kind === 'bring' ? 'Good. I will be right here.' : 'Good hunting. I will be right here.']); } },
        { label: 'Not right now', run: done }] }) }];
    }
    const got = e.kind === 'bring' ? P.count(e.item) : (P.d.kills[e.m] || 0) - st.active.k;
    if (got < e.n) return [{ label: 'About that errand', run: () => this.ui.dialog({ name, lines: [`You have ${Math.max(0, got)} of ${this.errandText(e)} so far.`], choices: menu() }) }];
    return [{ label: e.kind === 'bring' ? `Here are your ${this.errandText(e)}` : 'It is done', run: () => {
      if (e.kind === 'bring') P.remove(e.item, e.n);
      delete f.errands[e.id]; f.errandDone[e.id] = P.d.playSeconds; f.errandCount = (f.errandCount || 0) + 1;
      P.add('coins', pay.coins);
      const skill = e.kind === 'kill' ? 'hitpoints' : ({ logs: 'woodcutting', ore: 'mining', bar: 'smithing' })[e.item.split('_').pop()] || (/raw_/.test(e.item) ? 'fishing' : 'cooking');
      P.addXp(skill, pay.xp);
      this.ui.message(`Errand done: ${pay.coins} coins and ${pay.xp} ${cap(skill)} xp.`, 'good');
      this.events.emit('quests'); this.save();
      say([pick(['You are a good sort. Here, as promised.', 'That is a weight off. Take this, with thanks.', 'Done already? Well earned.'])]);
    } }];
  }

  // Deepway carts: ride the old mine tunnels between the big towns.
  deepway(ent) {
    const P = this.player, here = ent.travel;
    const coins = P.count('coins');
    const choices = DEEPWAY.filter((d) => d.id !== here.id).map((d) => ({ label: `Ride to ${d.name} (${DEEPWAY_FARE} coins)`, run: () => {
      if (P.count('coins') < DEEPWAY_FARE) return this.ui.message(`The cart warden wants ${DEEPWAY_FARE} coins for the ride.`);
      P.remove('coins', DEEPWAY_FARE);
      this.ui.fade(() => { this.teleport(d.x, d.z + 3.5); this.ui.message(`The cart rattles through the dark and comes out at ${d.name}.`, 'good'); });
    } }));
    choices.push({ label: 'Not now', run: () => {} });
    this.ui.dialog({ name: ent.name, lines: [`The cart runs under the hills to the other towns. A ride is ${DEEPWAY_FARE} coins, and you have ${coins}.`], choices });
  }

  useOn(use, ent) {
    this.ui.cancelUse();
    const P = this.player;
    if (ent.kind === 'station' || ent.kind === 'fire') return this.station(ent);
    if (ent.kind === 'node' && ent.water && (use.id === 'jug')) {
      const n = P.count('jug'); P.remove('jug', n); P.add('water_jug', n);
      return this.ui.message('You fill the jug with water.');
    }
    if (ent.kind === 'npc') return this.interact(ent, { talk: true });
    this.ui.message('Nothing interesting happens.');
  }

  // Item-on-item in the pack.
  combine(a, b) {
    const P = this.player;
    const pair = (x, y) => (a === x && b === y) || (a === y && b === x);
    const logs = [a, b].find((id) => id.endsWith('_logs'));
    if (logs && (a === 'tinderbox' || b === 'tinderbox')) return this.lightFire(logs);
    const tool = ['knife', 'needle', 'chisel'].find((t) => a === t || b === t);
    if (tool) {
      const opts = craftOptions(P, tool).filter((r) => Object.keys(r.needs).includes(a === tool ? b : a) || tool === 'needle');
      if (!opts.length) return this.ui.message('Nothing interesting happens.');
      return this.ui.makeMenu(cap(item(tool).name), opts, (r, n) => { const act = makeActivity(this, null, { recipe: r, count: n }); if (act) this.startActivity(act, null); });
    }
    if ([a, b].some((x) => x === 'arrow_shafts' || x === 'feathers' || x.endsWith('_arrowheads'))) {
      const opts = craftOptions(P, 'arrows');
      return this.ui.makeMenu('Fletching', opts, (r, n) => { const act = makeActivity(this, null, { recipe: r, count: n }); if (act) this.startActivity(act, null); });
    }
    if (pair('flour', 'water_jug')) return this.ui.message('Bake it at a range or a fire.');
    this.ui.message('Nothing interesting happens.');
  }

  lightFire(logs) {
    const P = this.player;
    const L = { pine_logs: 1, oak_logs: 15, willow_logs: 30, maple_logs: 45, ironwood_logs: 60, emberbark_logs: 75 }[logs] || 1;
    const xp = { pine_logs: 40, oak_logs: 60, willow_logs: 90, maple_logs: 135, ironwood_logs: 200, emberbark_logs: 300 }[logs] || 40;
    if (P.level('firemaking') < L) return this.ui.message(`You need Firemaking level ${L} to light these.`);
    const [i, j] = this.grid.toTile(this.pos.x, this.pos.z);
    if (this.fires.some((f) => f.i === i && f.j === j)) return this.ui.message("You can't light a fire here.");
    this.stopAll();
    this.me.state = 'light'; this.heldId = undefined;
    // Lay the logs on the ground in front of you, and strike with the tinderbox in hand.
    const pile = new THREE.Group(), bark = new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.9 });
    for (const [x, ry] of [[-0.09, 0.15], [0.09, -0.1], [0, 1.45]]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.55, 7), bark); lg.rotation.set(Math.PI / 2, 0, ry); lg.position.set(x, ry > 1 ? 0.15 : 0.06, 0); pile.add(lg); }
    const fy = this.me.root.rotation.y, fx = this.pos.x + Math.sin(fy) * 0.75, fz = this.pos.z + Math.cos(fy) * 0.75;
    pile.position.set(fx, this.groundAt(fx, fz), fz); pile.rotation.y = fy; this.stage.scene.add(pile);
    const clear = () => { this.stage.scene.remove(pile); pile.traverse((o) => o.geometry?.dispose()); };
    this.activity = { anim: 'light', every: 3, count: 0, toolShown: 'tinderbox', onEnd: clear, tick: () => {
      if (Math.random() < Math.min(0.95, 0.5 + (P.level('firemaking') - L) * 0.03)) {
        P.remove(logs, 1); P.addXp('firemaking', xp);
        clear();
        this.spawnFire(this.pos.x, this.pos.z, this.tutorial?.active ? 1200 : 120 + L * 2); // the training fire lasts until you have cooked on it
        this.ui.message('The fire catches and the logs begin to burn.');
        // Step aside like you would.
        for (const [di, dj] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) if (this.grid.walkable(i + di, j + dj)) { const c = this.grid.center(i + di, j + dj); this.path = [c]; break; }
        return 'stop';
      }
      return 'continue';
    } };
    this.updateHeldTool();
  }

  spawnFire(x, z, life) {
    const g = campfireModel({ stones: false, h: 0.95 });
    const flame = g.userData.flame;
    const [i, j] = this.grid.toTile(x, z);
    const c = this.grid.center(i, j);
    g.position.set(c.x, this.groundAt(c.x, c.z), c.z);
    this.stage.scene.add(g);
    const undo = this.grid.blockTile(c.x, c.z);
    const f = { kind: 'fire', name: 'Fire', obj: g, x: c.x, z: c.z, i, j, life, flame, undo };
    g.traverse((o) => (o.userData.entity = f));
    this.fires.push(f); this.entities.list.push(f);
  }

  // ----- Ground items -----
  dropToGround(id, n, x, z) {
    const m = itemModel(id); m.scale.setScalar(0.7);
    const y = this.groundAt(x, z);
    m.position.set(x + (Math.random() - 0.5), y + 0.15, z + (Math.random() - 0.5));
    m.rotation.y = Math.random() * 6;
    this.stage.scene.add(m);
    const gi = { kind: 'ground', id, n, obj: m, x: m.position.x, z: m.position.z, life: 180, name: item(id).name };
    m.traverse((o) => (o.userData.ground = gi));
    this.groundItems.push(gi);
  }
  takeGround(gi) {
    if (!this.groundItems.includes(gi)) return;
    if (!this.player.canAdd(gi.id, gi.n)) return this.ui.message('Your pack is full.');
    this.player.add(gi.id, gi.n);
    this.quests.onPickup(gi.id);
    this.removeGround(gi);
  }
  removeGround(gi) { this.stage.scene.remove(gi.obj); this.groundItems = this.groundItems.filter((g) => g !== gi); }

  // ----- Shop stock -----
  // Shops hold a limited stock that everyone in a world shares: buy the last one and it's gone for
  // everybody until the shop restocks; sell something and other players can buy it.
  shopById(k) { return SHOPS[k]; }
  shopKey(shop) { return shop.key ||= Object.keys(SHOPS).find((k) => SHOPS[k] === shop); }
  stockFull(id) { const it = item(id); return it.stack ? 40 : it.value < 50 ? 12 : it.value < 500 ? 5 : 2; }
  stockOf(shop, id) { const s = this.stock?.[this.shopKey(shop)]; return s && s[id] !== undefined ? s[id] : (shop.stock.includes(id) ? this.stockFull(id) : 0); }
  setStockOf(shop, id, n, remote = false) {
    ((this.stock ||= {})[this.shopKey(shop)] ||= {})[id] = Math.max(0, n);
    if (!remote) this.net?.stockChanged(this.shopKey(shop), id, Math.max(0, n));
    if (this.ui.shopOpen === shop) this.ui.renderShop();
  }
  // Extra items players sold to a shop, shown after its own goods.
  soldTo(shop) { return Object.entries(this.stock?.[this.shopKey(shop)] || {}).filter(([id, n]) => n > 0 && !shop.stock.includes(id)).map(([id]) => id); }
  // About once a minute shops creep back toward full, and sold-in goods slowly sell off.
  restock() {
    for (const [name, s] of Object.entries(this.stock || {})) {
      const shop = SHOPS[name]; if (!shop) continue;
      for (const id of Object.keys(s)) {
        const full = shop.stock.includes(id) ? this.stockFull(id) : 0;
        if (s[id] < full) s[id] = Math.min(full, s[id] + (item(id).stack ? 5 : 1));
        else if (s[id] > full && this.ticks % 200 === 0) s[id]--;
        if (s[id] === full) delete s[id];
      }
      if (this.ui.shopOpen === shop) this.ui.renderShop();
    }
  }
  stockState() { return this.stock || null; }
  setStock(st) { this.stock = JSON.parse(JSON.stringify(st)); if (this.ui.shopOpen) this.ui.renderShop(); }

  // Which choppable tree a forest tree is (for trees felled by other players).
  wildKind(f) { return WILD_TREES[f.kind] || null; }

  // ----- Combat -----
  attack(m) {
    if (m.dead) return;
    const w = item(this.player.d.equip.weapon?.id || 'coins')?.equip;
    const magic = !!w?.magic, ranged = !!w?.ranged || magic;
    this.stopAll();
    this.combat = { m, ranged, magic, cd: 0 };
    m.target = this;
    if (m.def.level > this.player.combat + 8 && this.warnedOf !== m) { this.warnedOf = m; this.ui.message(`The ${m.def.name.toLowerCase()} is level ${m.def.level} and you are level ${this.player.combat}. This will hurt. Tap the ground to back off.`); }
  }

  playerStats() {
    const P = this.player, b = P.bonuses();
    const style = P.d.style;
    return { atk: P.level('attack') + (style === 'attack' ? 3 : 0), str: P.level('strength') + (style === 'strength' ? 3 : 0), def: P.level('defence') + (style === 'defence' ? 3 : 0), atkB: b.atk, strB: b.str, defB: b.def, rng: P.level('archery'), rngB: b.rng, mag: P.level('magic'), magB: b.mag };
  }

  combatTick() {
    const c = this.combat; if (!c) return;
    const m = c.m;
    if (m.dead) { this.combat = null; this.me.state = 'idle'; return; }
    const dist = Math.hypot(m.x - this.pos.x, m.z - this.pos.z);
    const reach = c.ranged ? 14 : 1.9 + (m.def.scale || 1) * 0.6;
    if (dist > reach) {
      if (!this.path.length || this.ticks % 2 === 0) {
        const [si, sj] = this.grid.toTile(this.pos.x, this.pos.z), [ti, tj] = this.grid.toTile(m.x, m.z);
        const p = this.grid.findPath(si, sj, ti, tj, { near: c.ranged ? 6 : 1, maxNodes: 4000 });
        if (p) this.path = p.map(([i, j]) => this.grid.center(i, j)); else { this.ui.message("You can't reach that."); this.combat = null; }
      }
      return;
    }
    this.path = [];
    this.face(m.x, m.z);
    this.me.state = c.magic ? 'cast' : c.ranged ? 'shoot' : 'attack';
    c.cd -= 1;
    if (c.cd > 0) return;
    const w = item(this.player.d.equip.weapon?.id || 'coins')?.equip;
    // One swing per hit: 3 s at normal weapon speed, the same pace as a monster hitting back.
    c.cd = Math.max(3, Math.round(5 * (w?.speed || 1.1) / 1.1));
    this.me.anim.t = 0; this.me.hitN = (this.me.hitN || 0) + 1; this.me.swingDur = c.cd * TICK;
    const P = this.player;
    const me = this.playerStats();
    let dmg;
    if (c.magic) {
      let sp = SPELLS.find((x) => x.id === P.d.spell) || SPELLS[0];
      if (sp.quest && P.d.quests[sp.quest] !== 'done') sp = SPELLS[0];
      if (P.level('magic') < sp.lvl) { this.ui.message(`You need Magic level ${sp.lvl} for ${sp.name.toLowerCase()}.`); this.combat = null; return; }
      if (!P.has('sparks', sp.cost)) { this.ui.message(`You need ${sp.cost} spark${sp.cost > 1 ? 's' : ''} to cast ${sp.name.toLowerCase()}.`); this.combat = null; return; }
      P.remove('sparks', sp.cost);
      const ms = monsterStats(m.id);
      const acc = Math.min(0.95, Math.max(0.15, 0.6 + (me.mag - ms.def) * 0.012 + (me.magB - ms.defB) * 0.006));
      dmg = Math.random() < acc ? 1 + Math.floor(Math.random() * (sp.max + Math.floor(me.magB / 12))) : 0;
      this.shoot(m, sp.color, 0.32);
      P.addXp('magic', sp.xp + dmg * 2); if (dmg) P.addXp('hitpoints', dmg * 1.33);
    } else if (c.ranged) {
      const ammo = P.d.equip.ammo;
      if (!ammo) { this.ui.message('You have no arrows equipped.'); this.combat = null; return; }
      ammo.n--; if (ammo.n <= 0) delete P.d.equip.ammo;
      this.events.emit('equip');
      const strB = item(ammo.id).ammo?.str || 0;
      dmg = swing({ atk: me.rng, str: me.rng, atkB: me.rngB, strB }, monsterStats(m.id));
      this.shoot(m, 0xd8c8a0, 0.09);
      if (Math.random() < 0.7) { /* arrow lost */ } else this.dropToGround(ammo?.id || 'bronze_arrows', 1, m.x, m.z);
      if (dmg) { P.addXp('archery', dmg * 4); P.addXp('hitpoints', dmg * 1.33); }
    } else {
      dmg = swing(me, monsterStats(m.id));
      if (dmg) { P.addXp(P.d.style, dmg * 4); P.addXp('hitpoints', dmg * 1.33); }
    }
    dmg = Math.min(dmg, m.hp);
    m.hp -= dmg;
    this.net?.monsterHit(m);
    // Show the number when the blow lands: blade mid-swing, arrow or spell on arrival.
    { const c2 = this.combat, kind = c2?.magic ? 'magic' : c2?.ranged ? 'ranged' : 'melee'; const wait = kind === 'magic' ? 1.15 : kind === 'ranged' ? 1.55 : 0.6;
      setTimeout(() => {
        this.ui.hitsplat(m, dmg);
        // Sparks where the blow lands: steel on a hit, a puff of grit on a miss, motes for a spell.
        const o = m.obj?.position; if (!o) return;
        const y = o.y + (m.model?.height || 1.6) * 0.6;
        if (kind === 'magic') this.sparks.burst(o.x, y, o.z, { n: 18, color: [0.45, 0.7, 1], speed: 2.4, up: 1 });
        else if (dmg) this.sparks.burst(o.x, y, o.z, { n: kind === 'ranged' ? 6 : 12, color: [1, 0.62, 0.25], speed: 3.4 });
        else this.sparks.burst(o.x, y - 0.4, o.z, { n: 6, color: [0.55, 0.52, 0.46], speed: 1.6, up: 0.6 });
      }, wait * 1000); }
    if (m.hp <= 0) this.killMonster(m);
  }

  // A quick bolt or arrow flying from you to the target.
  shoot(m, color, size) {
    let mesh;
    if (size < 0.15) {
      // An arrow: shaft, steel head and fletching, pointed along its flight in updateShots.
      mesh = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 5), new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.8 }));
      shaft.rotation.x = Math.PI / 2; mesh.add(shaft);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 5), new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.6, roughness: 0.4 }));
      head.rotation.x = Math.PI / 2; head.position.z = 0.41; mesh.add(head);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.14), new THREE.MeshStandardMaterial({ color: 0xd8d0c0, side: THREE.DoubleSide }));
      fl.rotation.x = Math.PI / 2; fl.position.z = -0.3; mesh.add(fl);
      const fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; mesh.add(fl2);
    } else {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color }));
      if (size > 0.2) mesh.add(new THREE.PointLight(color, 6, 8, 2));
    }
    const from = new THREE.Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z);
    mesh.position.copy(from);
    this.stage.scene.add(mesh);
    // Arrows leave the string when the draw is let go (0.72 of the 1.7 s shot), not when the shot starts.
    const wait = size < 0.15 ? 1.2 : 0; mesh.visible = !wait;
    (this.shots ||= []).push({ mesh, from, m, t: -wait / 0.35 });
  }
  updateShots(dt) {
    if (!this.shots?.length) return;
    this.shots = this.shots.filter((s) => {
      s.t += dt / 0.35;
      if (s.t < 0) return true;
      if (!s.mesh.visible) { s.mesh.visible = true; s.from.set(this.pos.x, this.pos.y + 1.4, this.pos.z); }
      const to = new THREE.Vector3(s.m.x, (s.m.obj?.position.y || 0) + 1, s.m.z);
      const was = s.mesh.position.clone();
      s.mesh.position.lerpVectors(s.from, to, Math.min(1, s.t)).y += Math.sin(Math.min(1, s.t) * Math.PI) * 0.6;
      if (s.mesh.isGroup && was.distanceToSquared(s.mesh.position) > 1e-6) s.mesh.lookAt(s.mesh.position.clone().add(s.mesh.position).sub(was));
      if (s.t >= 1) { this.stage.scene.remove(s.mesh); s.mesh.traverse((o) => o.geometry?.dispose()); return false; }
      return true;
    });
  }

  killMonster(m) {
    m.dead = m.def.respawn; m.state = 'dead'; m.target = null;
    this.combat = null; this.me.state = 'idle';
    this.ui.message(m.def.proper ? `You defeat ${m.def.name}.` : `You defeat the ${m.def.name.toLowerCase()}.`);
    for (const [id, q, ch] of m.def.drops) {
      if (Math.random() > ch) continue;
      const n = Array.isArray(q) ? q[0] + Math.floor(Math.random() * (q[1] - q[0] + 1)) : q;
      this.dropToGround(id, n, m.x, m.z);
    }
    const qd = this.quests.questDrop(m.id);
    if (qd) this.dropToGround(qd, 1, m.x, m.z);
    this.player.d.kills[m.id] = (this.player.d.kills[m.id] || 0) + 1;
    this.quests.onKill(m.id);
    for (const n of this.entities.npcs) {
      const e = n.def.errand, a = e && this.player.d.flags.errands?.[e.id];
      if (!a || e.kind !== 'kill' || e.m !== m.id) continue;
      const got = this.player.d.kills[m.id] - a.k;
      if (got <= e.n) this.ui.message(got >= e.n ? `Errand ready: go back to ${n.name}.` : `Errand: ${got} of ${e.n}.`, got >= e.n ? 'good' : undefined);
    }
  }

  monsterTick(m) {
    if (m.dead) return;
    const d = Math.hypot(m.x - this.pos.x, m.z - this.pos.z);
    const alive = this.player.d.hp > 0;
    // Roads are safe: nothing picks a fight with a traveller who keeps to the road.
    if (!m.target && m.def.aggro && alive && d < (m.def.aggroR || 7) && this.player.combat < m.def.level * 2 + 2 && Math.hypot(m.x - m.home.x, m.z - m.home.z) < 30 && !isRoad(this.pos.x, this.pos.z)
      // New adventurers are only set upon by one creature at a time; the rest of the pack hangs back.
      && !(this.player.combat < 20 && this.entities.list.some((o) => o !== m && o.kind === 'monster' && o.target && !o.dead))) {
      m.target = this;
      this.ui.message(`A ${m.def.name.toLowerCase()} (level ${m.def.level}) is coming for you. Fight, eat, or run for the road.`);
    }
    if (m.target && this.combat?.m !== m && this.combat !== m && isRoad(this.pos.x, this.pos.z)) { m.target = null; m.goal = { ...m.home }; return; }
    if (m.target && (!alive || Math.hypot(m.x - m.home.x, m.z - m.home.z) > 40 || d > 30)) { m.target = null; m.goal = { ...m.home }; }
    if (!m.target) return;
    const reach = 1.8 + (m.def.scale || 1) * 0.6;
    if (d > reach) { m.goal = { x: this.pos.x, z: this.pos.z, stop: reach * 0.8 }; return; }
    m.goal = null;
    m.cool -= 1;
    if (m.cool > 0) return;
    m.cool = 5;
    m.state = 'attack'; m.attackT = 0.5;
    const me = this.playerStats();
    const dmg = Math.min(this.player.d.hp, swing(monsterStats(m.id), { def: me.def, defB: me.defB }));
    this.player.d.hp -= dmg;
    if (dmg && this.player.d.style === 'defence') { /* xp only from your hits */ }
    this.ui.hitsplat({ obj: this.me.root, model: { height: 2 } }, dmg, true);
    if (dmg && this.player.d.hp > 0 && this.player.d.hp <= this.player.maxHp * 0.35 && !m.warned) { m.warned = true; this.ui.message('You are badly hurt. Eat something or get away.'); }
    if (dmg) this.me.hit?.();
    if (!this.combat && this.player.d.flags.autoRetaliate !== false && alive && !this.path.length && !this.activity && m.def.level <= this.player.combat + 8) this.attack(m);
    if (this.player.d.hp <= 0) this.die();
  }

  die() {
    this.stopAll(); this.path = [];
    this.me.state = 'dead';
    this.ui.message('Oh dear, you have been knocked out. You wake up somewhere safer.');
    setTimeout(() => {
      // Nearest town.
      let best = RESPAWN, bd = 1e9;
      for (const t of TOWNS) { const d = Math.hypot(t.x - this.pos.x, t.z - this.pos.z); if (d < bd) { bd = d; best = t; } }
      if (this.tutorial?.active) this.teleport(SPAWN.x, SPAWN.z);
      else this.teleport(best.x - 12, best.z + 16);
      this.player.d.hp = this.player.maxHp;
      this.me.state = 'idle';
      for (const m of this.entities.monsters) if (m.target) m.target = null;
    }, 2500);
  }

  // A carriage ride ends with the last stretch of road into the stop, so it feels like arriving
  // somewhere and not like being dropped there.
  startRide(c) {
    const tw = TOWNS.reduce((b, t) => (Math.hypot(t.x - c.x, t.z - c.z) < Math.hypot(b.x - c.x, b.z - c.z) ? t : b));
    this.teleport(c.x + 2, c.z + 2);
    const to = { x: this.pos.x, z: this.pos.z };
    this.cam.yaw = Math.atan2(c.x - tw.x, c.z - tw.z);
    this.ui.message(`The carriage rolls into ${c.name}.`, 'good');
    let from = null;
    for (let rad = 64; rad >= 28 && !from; rad -= 12) for (let a = 0; a < 6.28 && !from; a += 0.15) {
      const x = to.x + Math.sin(a) * rad, z = to.z + Math.cos(a) * rad;
      if (isRoad(x, z) && this.standAt(x, z) > 0.5 && Math.hypot(x - tw.x, z - tw.z) > Math.hypot(to.x - tw.x, to.z - tw.z)) from = { x, z };
    }
    if (!from) return;
    import('./buildings.js').then(({ buildingModel }) => {
      const cart = buildingModel({ type: 'carriage', x: 0, z: 0 }).group;
      this.stage.scene.add(cart);
      this.stopAll(); this.path = [];
      this.ride = { from, to, t: 0, dur: 5.5, cart, ang: Math.atan2(to.x - from.x, to.z - from.z) };
      this.cam.yaw = this.ride.ang + Math.PI + 0.5;
      this.pos.x = from.x; this.pos.z = from.z; this.cam.first = true;
    });
  }

  // Put a room's model in the world (it is built the first time), and take the last one out.
  showRoom(R) {
    if (this.room === R) return;
    if (this.roomObj) { this.stage.scene.remove(this.roomObj); this.roomObj = null; }
    // Indoors the camera looks down from higher up, so the whole room and its door are in view.
    const c = this.cam;
    if (R && !this.room) this.camOut = { pitch: c.pitch, dist: c.dist, lift: c.lift, min: c.minDist };
    if (R) { c.pitch = 0.74; c.lift = 0.04; c.minDist = 5; c.dist = Math.max(R.w, R.d) * (innerHeight > innerWidth ? 0.85 : 0.7); c.first = true; }
    else if (this.camOut) { Object.assign(c, { pitch: this.camOut.pitch, dist: this.camOut.dist, lift: this.camOut.lift, minDist: this.camOut.min }); c.first = true; this.camOut = null; }
    this.room = R || null; if (!R) this.roomBlocks = null;
    this.streamer.showPads?.(!!R);
    this.undergrowth.show(!R);   // no grass or flowers on a room's floor
    if (!R) { if (this.roomLight) this.roomLight.visible = false; return; }
    const m = roomModel(R);
    this.roomBlocks = m.blocks;
    if (!R.blocked) { R.blocked = true; for (const b of m.blocks) { if (b.soft) continue; if (b.r) this.grid.addCircle(R.x + b.x, R.z + b.z, b.r); else this.grid.addRect(R.x + b.x, R.z + b.z, b.w, b.d); } }
    m.group.position.set(R.x, POCKET.y, R.z); this.stage.scene.add(m.group); this.roomObj = m.group;
    if (!this.roomLight) { this.roomLight = new THREE.PointLight(0xffc890, 60, 40, 1.4); this.stage.scene.add(this.roomLight); }
    this.roomLight.visible = true; this.roomLight.color.setHex(m.warm || 0xffc890); this.roomLight.intensity = 55 * (m.power || 1);
    this.roomLight.position.set(R.x + m.light[0], POCKET.y + m.light[1], R.z + m.light[2]);
  }
  // Indoors, furniture is solid: a point inside a table, stool or bench is moved to its nearest edge.
  // Returns [x, z, moved].
  pushOut(x, z, rad = 0.28) {
    const R = this.room, B = this.roomBlocks; if (!R || !B) return [x, z, false];
    let moved = false;
    for (let pass = 0; pass < 2; pass++) for (const b of B) {
      const dx = x - (R.x + b.x), dz = z - (R.z + b.z);
      if (b.r) {
        const d = Math.hypot(dx, dz), m = b.r + rad;
        if (d < m) { const k = d > 1e-4 ? m / d : 0; x = R.x + b.x + (k ? dx * k : m); z = R.z + b.z + dz * k; moved = true; }
      } else {
        const c = Math.cos(b.ry || 0), s = Math.sin(b.ry || 0), lx = dx * c - dz * s, lz = dx * s + dz * c, hx = b.w / 2 + rad, hz = b.d / 2 + rad;
        if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
          let nx = lx, nz = lz;
          if (hx - Math.abs(lx) < hz - Math.abs(lz)) nx = Math.sign(lx || 1) * hx; else nz = Math.sign(lz || 1) * hz;
          x = R.x + b.x + nx * c + nz * s; z = R.z + b.z - nx * s + nz * c; moved = true;
        }
      }
    }
    return [x, z, moved];
  }
  // A spot indoors a person could stand on: inside the walls and clear of the furniture.
  roomFree(x, z) {
    const R = this.room; if (!R) return true;
    if (Math.abs(x - R.x) > R.w / 2 - 1 || Math.abs(z - R.z) > R.d / 2 - 1) return false;
    return !this.pushOut(x, z, 0.45)[2];
  }
  // Where to walk to reach a spot: the spot itself, or the door that leads towards it.
  route(at) {
    if (!at) return at;
    const there = this.roomAt(at.x, at.z), here = this.room || null;
    if (there === here) return at;
    if (here) { const d = here.doors[0]; return { x: here.x + d.lx, z: here.z + d.lz }; }
    return there.outside || { x: there.at.x, z: there.at.z + 13.4 };
  }
  roomAt(x, z) { return z > POCKET.z - 14 ? ROOMS.find((r) => Math.abs(x - r.x) <= r.w / 2 + 1 && Math.abs(z - r.z) <= r.d / 2 + 1) || null : null; }

  teleport(x, z) {
    const [i, j] = this.grid.toTile(x, z);
    let spot = null;
    for (let r = 0; r < 20 && !spot; r++) for (let dj = -r; dj <= r && !spot; dj++) for (let di = -r; di <= r && !spot; di++) if (this.grid.walkable(i + di, j + dj)) spot = this.grid.center(i + di, j + dj);
    spot ||= { x, z };
    this.pos.set(spot.x, 0, spot.z);
    this.streamer.setFocus(spot.x, spot.z, { immediate: true });
    this.pos.y = this.standAt(spot.x, spot.z);
    this.cam.first = true;
    this.depth.update(spot.x, spot.z, true);
  }

  eat(slot) {
    const s = this.player.d.inv[slot]; if (!s) return;
    const it = item(s.id); if (!it.food) return;
    if (this.eatCd > 0) return;
    this.eatCd = 3;
    this.player.removeSlot(slot, 1);
    const before = this.player.d.hp;
    this.player.d.hp = Math.min(this.player.maxHp, before + it.food);
    this.ui.message(`You eat the ${it.name.toLowerCase()}. It heals ${this.player.d.hp - before}.`);
    if (this.combat) this.combat.cd += 1;
  }

  // ----- Main loop -----
  tick() {
    this.ticks++;
    if (this.ticks % 100 === 0) this.restock();
    if (this.eatCd > 0) this.eatCd--;
    if (this.activity && !this.path.length) {
      const a = this.activity;
      a.count++;
      if (a.count % a.every === 0) {
        const r = a.tick();
        // Pick on rock and hammer on anvil throw sparks.
        const se = a.ent; if ((a.anim === 'mine' || a.anim === 'smith') && se?.x !== undefined) this.sparks.burst(se.x + (this.pos.x - se.x) * 0.3, this.groundAt(se.x, se.z) + (a.anim === 'smith' ? 1.0 : 0.7), se.z + (this.pos.z - se.z) * 0.3, { n: a.anim === 'smith' ? 12 : 9, color: a.anim === 'smith' ? [1, 0.55, 0.15] : [1, 0.85, 0.55], speed: 2.6 });
        if (r === 'stop') { this.activity = null; this.me.state = 'idle'; this.updateHeldTool(); }
      }
    }
    this.combatTick();
    for (const m of this.entities.monsters) if (Math.abs(m.x - this.pos.x) < 80 && Math.abs(m.z - this.pos.z) < 80) this.monsterTick(m);
    // Natural healing: 1 hp every 60 ticks.
    if (this.ticks % 15 === 0 && this.player.d.hp < this.player.maxHp && this.player.d.hp > 0) this.player.d.hp++;
    if (this.ticks % 5 === 0) this.quests.checkReach(this.pos.x, this.pos.z);
    if (this.ticks % 2 === 0) this.tutorial?.tick();
    // Lava burns, in case you end up in it (it is kept off the walk grid).
    if (this.ticks % 2 === 0 && this.player.d.hp > 0 && !this.room && inLava(this.pos.x, this.pos.z)) {
      const dmg = Math.min(this.player.d.hp, Math.max(1, Math.round(this.player.maxHp * 0.08)));
      this.player.d.hp -= dmg; this.ui.hitsplat({ obj: this.me.root, model: { height: 2 } }, dmg, true); this.me.hit?.();
      if (!this.lavaWarned) { this.lavaWarned = true; this.ui.message('The lava burns! Get out of it.'); }
      if (this.player.d.hp <= 0) this.die();
    }
  }

  // Solid things standing between the camera and you (a furnace, a wall, a boulder) turn to a faint
  // outline so you can always see and tap your character and the ground around them.
  onRoad(x = this.pos.x, z = this.pos.z) { return isRoad(x, z); }

  ghostBlockers() {
    const FLAT_THINGS = Game.FLAT || (Game.FLAT = new Set(['props', 'dock', 'wall', 'fence', 'bridge', 'gatepost', 'gatearch', 'banner', 'flowers', 'hay', 'footprints']));
    if ((this.ghostAt || 0) > this.time) return;
    this.ghostAt = this.time + 0.15;
    if (!this.ghostMat) { this.ghostMat = new THREE.MeshBasicMaterial({ color: 0xcfc8b8, transparent: true, opacity: 0.1, depthWrite: false }); this.ghosts = new Set(); }
    const cam = this.stage.camera.position, px = this.pos.x, pz = this.pos.z;
    const dx = px - cam.x, dz = pz - cam.z, len2 = dx * dx + dz * dz || 1;
    const now = new Set();
    for (const e of this.entities.list) {
      if (e.kind !== 'station' && e.kind !== 'building' && !(e.kind === 'node' && e.def.type !== 'fish')) continue;
      if (Math.abs(e.x - px) > 30 || Math.abs(e.z - pz) > 30 || !e.obj.visible || e.wild || FLAT_THINGS.has(e.def?.type)) continue;
      if (e.res === 'door' || e.res === 'stairs_up' || e.res === 'stairs_down') continue; // always tappable
      const t = ((e.x - cam.x) * dx + (e.z - cam.z) * dz) / len2;
      if (t < 0.05 || t > 0.97) continue;
      const off = Math.hypot(cam.x + dx * t - e.x, cam.z + dz * t - e.z);
      const r = e.kind === 'building' ? 2.6 : e.kind === 'station' ? 1.5 : 1.2;
      // Only things tall enough to reach the sight line at that point.
      const lineY = cam.y + (this.pos.y + 1.2 - cam.y) * t;
      if (off > r || lineY - e.obj.position.y > (e.kind === 'building' ? 9 : e.kind === 'station' ? 4.5 : 7)) continue;
      now.add(e);
    }
    for (const e of now) if (!this.ghosts.has(e)) { e.ghost = true; e.obj.traverse((o) => { if (o.isMesh && !o.userData.keep) { o.userData.solidMat = o.material; o.material = this.ghostMat; } }); }
    for (const e of this.ghosts) if (!now.has(e)) { e.ghost = false; e.obj.traverse((o) => { if (o.userData.solidMat) { o.material = o.userData.solidMat; o.userData.solidMat = null; } }); }
    this.ghosts = now;
  }

  update(dt) {
    this.time += dt;
    FIRE.time.value = this.time;
    if (!this.paused) { this.player.d.playSeconds += dt; this.tickAcc += dt; }
    this.updateShots(dt);
    while (this.tickAcc >= TICK) { this.tickAcc -= TICK; this.tick(); }
    if (this.eatCd > 0 && this.ticks === 0) this.eatCd = 0;

    if (this.ride) {
      const r = this.ride; r.t += dt;
      const k = Math.min(1, r.t / r.dur), e = 1 - (1 - k) * (1 - k);
      this.pos.x = r.from.x + (r.to.x - r.from.x) * e; this.pos.z = r.from.z + (r.to.z - r.from.z) * e;
      this.path = []; this.me.state = 'idle'; this.me.root.rotation.y = r.ang;
      if (k >= 1) { this.stage.scene.remove(r.cart); this.ride = null; }
    }
    // Walk along the path.
    if (this.path.length) {
      const spd = (this.player.d.run ? RUN : WALK) * dt;
      let left = spd;
      while (left > 0 && this.path.length) {
        const n = this.path[0];
        const dx = n.x - this.pos.x, dz = n.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d <= left) { this.pos.x = n.x; this.pos.z = n.z; left -= d; this.path.shift(); }
        else { this.pos.x += dx / d * left; this.pos.z += dz / d * left; left = 0; this.me.root.rotation.y = lerpAngle(this.me.root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 14)); }
      }
      if (this.room) {
        // step round stools, benches and tables; a spot under one counts as reached from beside it
        const p = this.pushOut(this.pos.x, this.pos.z);
        if (p[2]) {
          this.pos.x = p[0]; this.pos.z = p[1]; this.bumpT = (this.bumpT || 0) + dt;
          const n = this.path[0];
          if (n && (Math.hypot(n.x - p[0], n.z - p[1]) < 0.9 || this.bumpT > 1.2)) { this.path.shift(); this.bumpT = 0; }
        } else this.bumpT = 0;
      }
      this.me.state = this.player.d.run ? 'run' : 'walk';
      this.me.moveSpeed = this.player.d.run ? RUN : WALK;
      if (!this.path.length) {
        this.me.state = this.combat ? (this.combat.magic ? 'cast' : this.combat.ranged ? 'shoot' : 'attack') : 'idle';
        if (this.pending) { const p = this.pending; this.pending = null; p(); }
      }
    }
    this.pos.y = this.standAt(this.pos.x, this.pos.z);
    this.me.root.position.copy(this.pos);
    if (this.ride) {
      // You sit up on the bench while the horse does the walking.
      const r = this.ride, bob = Math.sin(this.time * 9) * 0.03;
      r.cart.position.set(this.pos.x - Math.sin(r.ang) * 1.0, this.pos.y + bob, this.pos.z - Math.cos(r.ang) * 1.0); r.cart.rotation.y = r.ang;
      this.me.root.position.y += 1.25 + bob;
    }
    this.me.update(dt);
    this.net?.update(dt);

    // Monsters move + animate.
    for (const m of this.entities.monsters) {
      if (!m.obj.visible && !m.dead) continue;
      if (m.dead) {
        m.dead -= dt;
        if (m.dead <= 0) { m.dead = 0; m.hp = m.def.hp; m.x = m.home.x; m.z = m.home.z; m.state = 'idle'; m.obj.visible = true; }
        m.obj.visible = m.dead > m.def.respawn - 1.5 && m.dead > 0 ? true : m.dead <= 0;
        animateCreature(m.model, 'dead', this.time);
        continue;
      }
      if (!m.goal && !m.target && Math.random() < dt * 0.15) {
        const a = Math.random() * 6.28, r = Math.random() * 10;
        m.goal = { x: m.home.x + Math.cos(a) * r, z: m.home.z + Math.sin(a) * r, stop: 0.2, slow: true };
      }
      if (m.goal) {
        const dx = m.goal.x - m.x, dz = m.goal.z - m.z, d = Math.hypot(dx, dz);
        if (d <= (m.goal.stop || 0.2)) { m.goal = null; m.state = 'idle'; }
        else {
          const s = Math.min(d, m.def.speed * (m.goal.slow ? 0.5 : 1.6) * dt);
          const nx = m.x + dx / d * s, nz = m.z + dz / d * s;
          const [i, j] = this.grid.toTile(nx, nz);
          if (this.grid.walkable(i, j)) { m.x = nx; m.z = nz; } else m.goal = null;
          m.obj.rotation.y = lerpAngle(m.obj.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8));
          m.state = 'walk';
        }
      } else if (m.target) { m.obj.rotation.y = lerpAngle(m.obj.rotation.y, Math.atan2(this.pos.x - m.x, this.pos.z - m.z), Math.min(1, dt * 8)); if (m.state === 'walk') m.state = 'idle'; }
      else if (this.net) {
        // Fighting another player: close in on them and swing at the same pace it would at you.
        const f = this.net.foeOf(m);
        if (f) {
          const d = Math.hypot(f.x - m.x, f.z - m.z), reach = 1.8 + (m.def.scale || 1) * 0.6;
          if (d > reach) m.goal = { x: f.x, z: f.z, stop: reach * 0.8 };
          else { m.obj.rotation.y = lerpAngle(m.obj.rotation.y, Math.atan2(f.x - m.x, f.z - m.z), Math.min(1, dt * 8)); m.foeT = (m.foeT || 0) - dt; if (m.foeT <= 0) { m.foeT = 3; m.state = 'attack'; m.attackT = 0.5; } }
        }
      }
      if (m.attackT > 0) { m.attackT -= dt; if (m.attackT <= 0 && m.state === 'attack') m.state = 'idle'; }
      m.obj.position.set(m.x, this.standAt(m.x, m.z, 0.6), m.z);
      animateCreature(m.model, m.state, this.time);
    }

    // Fires burn out.
    for (const f of [...this.fires]) {
      f.life -= dt;
      if (f.life <= 0) {
        this.stage.scene.remove(f.obj); f.undo();
        this.fires = this.fires.filter((x) => x !== f);
        this.entities.list = this.entities.list.filter((x) => x !== f);
      }
    }
    for (const gi of [...this.groundItems]) { gi.life -= dt; gi.obj.rotation.y += dt * 0.6; if (gi.life <= 0) this.removeGround(gi); }

    if (this.markerT > 0) { this.markerT -= dt; this.marker.scale.setScalar(1 + (1.2 - this.markerT) * 0.4); this.marker.material.opacity = Math.min(1, this.markerT); if (this.markerT <= 0) this.marker.visible = false; }

    this.entities.update(dt, this.time, this.pos.x, this.pos.z);
    this.streamer.setFocus(this.pos.x, this.pos.z);
    this.streamer.update(this.firstFrames ? 3 : 5);
    if (this.depth.update(this.pos.x, this.pos.z)) this.water.material.uniforms.depthCenter.value = this.depth.center;
    this.water.position.set(Math.round(this.pos.x / 100) * 100, 0, Math.round(this.pos.z / 100) * 100);
    this.water.material.uniforms.time.value = this.time;
    this.falls.update(this.time);
    this.wind.value = this.time; TREE_WIND.value = this.time;
    this.grassPlayer.value.copy(this.pos);
    this.clouds.light(this.stage.sunDir, this.stage.sun.color);
    this.clouds.update(dt, this.pos, !this.inCave && !this.room);
    this.wisps.update(dt, this.time, this.pos, !this.inCave && !this.room);
    if (!this.inCave && !this.room) this.undergrowth.update(this.pos.x, this.pos.z, this.firstFrames ? 60 : 16);
    this.#environment(dt);
    // Indoors the camera leans towards the middle of the room, so the door behind you stays in view.
    if (this.room) { const R = this.room, f = this.camFocus || (this.camFocus = new THREE.Vector3()); f.set(this.pos.x + (R.x - this.pos.x) * 0.3, this.pos.y, this.pos.z + (R.z + R.d * 0.1 - this.pos.z) * 0.45); this.cam.update(f, dt); }
    else this.cam.update(this.pos, dt);
    if (this.titleView?.creator) {
      // Character creator: stand the camera in front of you, a little to one side.
      const tv = this.titleView, c = this.stage.camera, portrait = innerHeight > innerWidth;
      tv.ang = (tv.ang ?? 0.5); tv.rot = (tv.rot ?? 0) + ((tv.spin || 0) - (tv.rot ?? 0)) * Math.min(1, dt * 6);
      this.me.root.rotation.y = tv.ang + tv.rot;
      const d = portrait ? 6.4 : 3.8, lift = portrait ? -0.85 : 0;
      c.position.set(this.pos.x + Math.sin(tv.ang + 0.25) * d, this.pos.y + 1.35, this.pos.z + Math.cos(tv.ang + 0.25) * d);
      c.lookAt(this.pos.x, this.pos.y + 0.95 + lift, this.pos.z);
    } else if (this.titleView) {
      // Title screen: a slow drift around Lantern Isle at golden hour.
      const tv = this.titleView; tv.t = (tv.t || 0) + dt;
      const ang = 2.2 + tv.t * 0.035, cx = -40, cz = -20;
      const c = this.stage.camera;
      c.position.set(cx + Math.sin(ang) * 95, 30, cz + Math.cos(ang) * 95);
      c.lookAt(cx - Math.sin(ang) * 20, 8, cz - Math.cos(ang) * 20);
    }
    SEE_THROUGH.cam.value.copy(this.stage.camera.position);
    this.ghostBlockers();
    this.guide.update(dt);
    this.ambient.update(dt, this.time, this.pos, this.hour, (x, z) => this.groundAt(x, z), this.weather, !!this.inCave || !!this.room || !!this.titleView);
    SEE_THROUGH.target.value.set(this.pos.x, this.pos.y + 1.2, this.pos.z);
    this.stage.followShadow(this.pos);
    this.ui.frame(dt);
  }

  #environment(dt) {
    // Day lasts 40 real minutes. Weather drifts.
    const w = regionWeights(this.pos.x, this.pos.z);
    const cave = this.pos.z < -900 && this.pos.x > 900 ? caveAt(this.pos.x, this.pos.z) : null;
    if (!!cave !== !!this.inCave) this.envT = 0;
    this.inCave = !!cave;
    const room = this.roomAt(this.pos.x, this.pos.z);
    if (room !== (this.room || null)) { this.envT = 0; this.showRoom(room); }
    const pvp = pvpAt(this.pos.x, this.pos.z);
    if ((pvp?.id || null) !== (this.inPvp || null) && !this.titleView) {
      this.ui.message(pvp ? `You step into ${pvp.name}. Other players can attack you here.` : 'You leave the fighting ground. Players cannot attack you out here.', pvp ? 'bad' : 'good');
    }
    this.inPvp = pvp?.id || null;
    // In caves you carry a lantern.
    if (this.inCave && !this.lantern) { this.lantern = new THREE.PointLight(0xffc48a, 40, 28, 1.6); this.stage.scene.add(this.lantern); }
    if (this.lantern) { this.lantern.visible = this.inCave; if (this.inCave) this.lantern.position.set(this.pos.x + 0.6, this.pos.y + 2.4, this.pos.z + 0.4); }
    // A day lasts about 45 minutes; the dark hours pass three times faster. Training is always in daylight.
    // Always daytime (Tyler: no night). The light drifts slowly from morning to late afternoon and back.
    const ph = ((this.player.d.flags.dayPhase ?? 0.25) + dt / 2400) % 2;
    this.player.d.flags.dayPhase = ph;
    this.hour = this.tutorial?.active ? 10.5 : 8.2 + 8.3 * (ph < 1 ? ph : 2 - ph);
    if (this.hour >= 24) this.hour -= 24;
    this.player.d.flags.hour = this.hour;
    if (Math.random() < dt / 420) this.weatherTarget = Math.random() < 0.7 ? 0 : Math.random() * 0.7;
    if (this.tutorial?.active) this.weatherTarget = 0;
    const regionFog = (w.mirefen || 0) * 0.5 + (w.ashen || 0) * 0.35;
    this.weather += (Math.max(this.weatherTarget, regionFog) - this.weather) * Math.min(1, dt * 0.05);
    if (!this.envT || this.time - this.envT > 1.5 || this.titleView?.fresh) {
      if (this.titleView) this.titleView.fresh = false;
      this.envT = this.time;
      this.stage.setTime(this.titleView?.creator ? 10.5 : this.titleView ? 17.4 : this.inCave ? 0 : this.room ? 12 : this.hour, this.titleView || this.inCave || this.room ? 0 : this.weather);
      if (this.room) { this.stage.hemi.intensity *= 0.75; }
      if (this.inCave) { this.stage.fog.color.setHex(0x101318); this.stage.fog.density = 0.008; this.stage.hemi.intensity = 0.5; this.stage.hemi.color.setRGB(0.42, 0.5, 0.62); }
      const u = this.water.material.uniforms;
      const sw = (w.mirefen || 0), sea = Math.min(1, (w.saltreach || 0) * 1.2);
      u.shallow.value.setHex(0x4fc4bf).lerp(new THREE.Color(0x5a6a3a), sw).lerp(new THREE.Color(0x3aa8b0), sea * (1 - sw));
      u.deep.value.setHex(0x0f4f63).lerp(new THREE.Color(0x2a3020), sw).lerp(new THREE.Color(0x0a3050), sea * (1 - sw));
      u.rain.value = this.weather;
      u.murk.value = sw;
      const night = this.stage.nightAmt;
      u.night.value = night;
      if (this.stage.lightDir) u.moonDir.value.copy(this.stage.lightDir);
      import('./buildings.js').then(({ windowMat, lampMat }) => { windowMat.emissiveIntensity = night * 2.2; lampMat.emissiveIntensity = 0.15 + night * 2.6; });
      const onIsle = Math.hypot(this.pos.x - SPAWN.x, this.pos.z - SPAWN.z) < 60;
      const reg = onIsle ? { id: 'isle', name: 'Lantern Isle' } : this.inCave ? { id: 'glimmerdeep', name: 'Glimmer Deep' } : this.room ? { id: this.room.id, name: this.room.name } : (this.pos.z > 2900 && seaIsleAt(this.pos.x, this.pos.z)) || regionAt(this.pos.x, this.pos.z);
      if (reg?.id !== this.region) { this.region = reg?.id; if (reg) this.ui.regionToast(reg.name); }
    }
  }
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

// The model for a tool or weapon held in the hand, posed for how it is carried.
export function heldModel(id, working = false) {
  const m = itemModel(id);
  const shape = item(id)?.shape;
  if (shape === 'bow') { m.rotation.set(0, Math.PI / 2, 0); m.position.set(0, 0.05, 0.0); } // upright in the left hand, string toward you
  else if (shape === 'harpoon' && working) { m.rotation.x = -Math.PI / 2; m.position.set(0, -0.02, 0.45); } // overhand grip, point down
  else if (shape === 'staff') m.position.y = -0.55; // carried upright like a walking staff
  else if (shape === 'box') { m.scale.multiplyScalar(0.28); m.position.set(0, -0.04, 0.02); } // a small thing in the palm (tinderbox)
  else { m.rotation.x = Math.PI / 2; m.position.y = -0.02; } // point forward out of the fist
  return [m, shape];
}
