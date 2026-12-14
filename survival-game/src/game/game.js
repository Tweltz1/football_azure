import * as THREE from 'three';
import { WorldStreamer } from '../world/streamer.js';
import { LakeWater } from '../world/water.js';
import { DepthMap } from '../world/depthmap.js';
import { makeWaterNormals, makeDetailTexture } from '../world/textures.js';
import { buildWaterfall } from '../world/waterfall.js';
import { buildGrass } from '../world/grass.js';
import { regionAt, regionWeights, roadInfo, seaIsleAt, caveAt } from '../world/heightfield.js';
import { SEE_THROUGH } from '../world/trees.js';
import { Grid, TILE } from './grid.js';
import { Character } from './character.js';
import { FollowCamera } from './camera.js';
import { Input } from './input.js';
import { PlayerState, Events, cap } from './state.js';
import { Entities, animateCreature } from './entities.js';
import { QuestLog } from './quests.js';
import { itemModel } from './models.js';
import { item, TIERS, SPELLS } from '../data/items.js';
import { PEOPLE, INNKEEPER, ABOUT, pick } from '../data/dialogue.js';
import { Tutorial } from './tutorial.js';
import { TRAVEL } from '../data/questRewards.js';
import { WAYSTONES, DEEPWAY, WAYSTONE_SPARKS, DEEPWAY_FARE, pvpAt } from '../data/travel.js';
import { QUESTS } from '../data/quests.js';
import { MONSTERS } from '../data/monsters.js';
import { TOWNS, RESPAWN, SPAWN, SHOPS, RESOURCES, SPAWNS, BUILDINGS, STATIONS } from '../data/world.js';
import { makeActivity, swing, monsterStats, cookOptions, smeltOptions, smithOptions, craftOptions, canMake } from './actions.js';

const TICK = 0.6;
const WALK = 3.4, RUN = 6.2;

export class Game {
  constructor(stage, ui) {
    this.stage = stage; this.ui = ui; ui.game = this;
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
    this.streamer = new WorldStreamer(st.scene, detail);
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
      if (this.streamer.slopeAt(x, z) > 0.2) return true;
      return y > 150 && !isOpen(x, z);
    };
    this.grid = new Grid((x, z) => this.streamer.heightAt(x, z), (x, z) => this.streamer.slopeAt(x, z), solidAt);
    this.groundAt = (x, z) => {
      const h = this.streamer.heightAt(x, z);
      for (const d of this.entities?.docks || []) {
        const { cx, cz, len, rot } = d.dockRect; const c = Math.cos(-rot), s = Math.sin(-rot);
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
      return y;
    };
    this.entities = new Entities(this);
    this.entities.build();
    this.streamer.isReserved = (x, z) => this.entities.isReserved(x, z);
    progress(0.5, 'Raising the towns');
    await frame();

    const depth = new DepthMap((x, z) => this.streamer.heightAt(x, z));
    this.depth = depth;
    this.water = new LakeWater(new THREE.PlaneGeometry(14000, 14000), { normals: makeWaterNormals(), depth: depth.texture, depthExtent: depth.extent, sunDirection: st.sunDir });
    this.water.rotation.x = -Math.PI / 2;
    this.water.material.uniforms.depthCenter.value = depth.center;
    st.scene.add(this.water);

    // Lava in the Ashen Reach.
    const lavaMat = new THREE.MeshStandardMaterial({ color: 0x2a0a02, emissive: 0xff5a1a, emissiveIntensity: 1.6, roughness: 0.6 });
    this.lava = new THREE.Mesh(new THREE.CircleGeometry(900, 48), lavaMat);
    this.lava.rotation.x = -Math.PI / 2; this.lava.position.set(-2150, 26, -2150);
    st.scene.add(this.lava);
    this.lavaLevel = 26;

    this.falls = buildWaterfall();
    st.scene.add(this.falls.group);
    this.wind = { value: 0 };
    this.grassPlayer = { value: new THREE.Vector3(1e6, 0, 1e6) };
    for (const g of buildGrass(this.wind, this.grassPlayer)) st.scene.add(g);

    // Player
    this.me = new Character(this.player.d.look || {});
    st.scene.add(this.me.root);
    this.pos = new THREE.Vector3(this.player.d.pos.x, 0, this.player.d.pos.z);
    this.streamer.setFocus(this.pos.x, this.pos.z, { immediate: true });
    progress(0.85, 'Lighting the lanterns');
    await frame();
    this.pos.y = this.standAt(this.pos.x, this.pos.z);
    this.me.root.position.copy(this.pos);
    this.updateHeldTool();
    this.events.on('equip', () => this.updateHeldTool());

    this.cam = new FollowCamera(st.camera, (x, z) => this.streamer.heightAt(x, z));
    this.quests = new QuestLog(this);
    this.tutorial = new Tutorial(this);
    this.tutorial.start();
    this.input = new Input(st.renderer.domElement, {
      onTap: (x, y) => this.tap(x, y, false),
      onLongPress: (x, y) => this.tap(x, y, true),
      onDrag: (dx, dy) => this.cam.rotate(dx, dy),
      onZoom: (f) => this.cam.zoom(f),
    });
    this.raycaster = new THREE.Raycaster();
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.55, 20), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false }));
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
      if (it) gear[slot] = { color: it.color, metal: TIERS.some((t) => it.id.startsWith(t.id + '_')) };
    }
    const key = JSON.stringify(gear);
    if (key !== this.gearKey) { this.gearKey = key; this.me.setGear(gear); }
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
    if (!id) return this.me.setTool(null);
    const m = itemModel(id);
    if (item(id)?.shape === 'bow') { m.rotation.set(0, -Math.PI / 2, Math.PI); m.position.y = 0.35; }
    else { m.rotation.x = Math.PI / 2; m.position.y = -0.02; } // point forward out of the fist
    this.me.setTool(m);
  }

  // ----- Input -----
  pick(sx, sy) {
    const ndc = new THREE.Vector2((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.stage.camera);
    this.raycaster.layers.enableAll();
    const objs = this.entities.list.filter((e) => e.obj.visible && Math.abs(e.x - this.pos.x) < 160 && Math.abs(e.z - this.pos.z) < 160 && e.kind !== 'building').map((e) => e.obj);
    for (const gi of this.groundItems) objs.push(gi.obj);
    const hits = this.raycaster.intersectObjects(objs, true);
    let ent = null, hitDist = Infinity;
    for (const h of hits) { let o = h.object; while (o && !o.userData.entity && !o.userData.ground) o = o.parent; if (o) { ent = o.userData.entity || o.userData.ground; hitDist = h.distance; break; } }
    // Ground
    const near = [];
    for (const c of this.streamer.chunks.values()) if (Math.max(Math.abs(c.cx - this.streamer.focus.x), Math.abs(c.cz - this.streamer.focus.y)) <= 1) near.push(c.mesh);
    const gh = this.raycaster.intersectObjects(near, false)[0];
    let ground = gh ? gh.point : null;
    if (!ground || ground.y < 0) {
      const t = -this.raycaster.ray.origin.y / this.raycaster.ray.direction.y;
      if (t > 0 && (!gh || gh.point.y < 0)) ground = this.raycaster.ray.at(t, new THREE.Vector3());
    }
    // Snap taps near a creature/NPC to it (fat fingers).
    if (!ent && ground) {
      let best = null, bd = 2.2;
      for (const e of this.entities.list) {
        if ((e.kind !== 'monster' && e.kind !== 'npc') || !e.obj.visible || (e.kind === 'monster' && e.dead)) continue;
        const d = Math.hypot(e.x - ground.x, e.z - ground.z);
        if (d < bd) { bd = d; best = e; }
      }
      ent = best;
    }
    if (ent && gh && gh.distance < hitDist - 3 && ent.kind !== 'monster' && ent.kind !== 'npc') ent = null;
    return { ent, ground };
  }

  tap(sx, sy, long) {
    if (this.player.d.hp <= 0) return;
    const use = this.ui.useItem;
    const { ent, ground } = this.pick(sx, sy);
    const opts = this.optionsFor(ent, ground, use);
    if (!opts.length) return;
    if (long && opts.length > 1) return this.ui.contextMenu(sx, sy, opts);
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
      } else if (ent.kind === 'station') o.push({ label: ent.res === 'cave_mouth' ? (ent.travel.inside ? 'Climb out' : `Enter ${n}`) : ent.res === 'hearth_chest' ? 'Open hearth chest' : ent.res === 'waystone' ? `Touch the ${n.toLowerCase()}` : ent.res === 'deepway' ? `Ride the ${n.toLowerCase()}` : `${ent.def.action} at ${n.toLowerCase()}`, run: () => this.goDo(ent) });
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

  stopAll() { this.activity = null; this.combat = null; this.pending = null; this.me.state = 'idle'; if (this.talkingTo) { this.talkingTo.talking = false; this.talkingTo = null; } this.updateHeldTool(); }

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
      ent.obj.rotation.y = Math.atan2(this.pos.x - ent.x, this.pos.z - ent.z);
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
        if (ent.def.shop) c.push({ label: 'Show me your wares', run: () => { done(); this.ui.openShop(SHOPS[ent.def.shop]); } });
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
    this.me.state = 'cook';
    this.activity = { anim: 'cook', every: 3, count: 0, tick: () => {
      if (Math.random() < Math.min(0.95, 0.5 + (P.level('firemaking') - L) * 0.03)) {
        P.remove(logs, 1); P.addXp('firemaking', xp);
        this.spawnFire(this.pos.x, this.pos.z, 120 + L * 2);
        this.ui.message('The fire catches and the logs begin to burn.');
        // Step aside like you would.
        for (const [di, dj] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) if (this.grid.walkable(i + di, j + dj)) { const c = this.grid.center(i + di, j + dj); this.path = [c]; break; }
        return 'stop';
      }
      return 'continue';
    } };
  }

  spawnFire(x, z, life) {
    const g = new THREE.Group();
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff8a2a, emissiveIntensity: 3 }));
    flame.position.y = 0.5; g.add(flame);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 5), new THREE.MeshStandardMaterial({ color: 0x4a3020 })); l.rotation.set(Math.PI / 2, k * 1.05, 0); l.position.y = 0.1; g.add(l); }
    const light = new THREE.PointLight(0xff8a3a, 6, 10, 2); light.position.y = 1; g.add(light);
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

  // ----- Combat -----
  attack(m) {
    if (m.dead) return;
    const w = item(this.player.d.equip.weapon?.id || 'coins')?.equip;
    const magic = !!w?.magic, ranged = !!w?.ranged || magic;
    this.stopAll();
    this.combat = { m, ranged, magic, cd: 0 };
    m.target = this;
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
    this.me.state = 'attack';
    c.cd -= 1;
    if (c.cd > 0) return;
    const w = item(this.player.d.equip.weapon?.id || 'coins')?.equip;
    c.cd = Math.round(4 * (w?.speed || 1.1));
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
    this.ui.hitsplat(m, dmg);
    if (m.hp <= 0) this.killMonster(m);
  }

  // A quick bolt or arrow flying from you to the target.
  shoot(m, color, size) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color }));
    if (size > 0.2) mesh.add(new THREE.PointLight(color, 6, 8, 2));
    const from = new THREE.Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z);
    mesh.position.copy(from);
    this.stage.scene.add(mesh);
    (this.shots ||= []).push({ mesh, from, m, t: 0 });
  }
  updateShots(dt) {
    if (!this.shots?.length) return;
    this.shots = this.shots.filter((s) => {
      s.t += dt / 0.35;
      const to = new THREE.Vector3(s.m.x, (s.m.obj?.position.y || 0) + 1, s.m.z);
      s.mesh.position.lerpVectors(s.from, to, Math.min(1, s.t)).y += Math.sin(Math.min(1, s.t) * Math.PI) * 0.6;
      if (s.t >= 1) { this.stage.scene.remove(s.mesh); s.mesh.geometry.dispose(); return false; }
      return true;
    });
  }

  killMonster(m) {
    m.dead = m.def.respawn; m.state = 'dead'; m.target = null;
    this.combat = null; this.me.state = 'idle';
    this.ui.message(`You defeat the ${m.def.name.toLowerCase()}.`);
    for (const [id, q, ch] of m.def.drops) {
      if (Math.random() > ch) continue;
      const n = Array.isArray(q) ? q[0] + Math.floor(Math.random() * (q[1] - q[0] + 1)) : q;
      this.dropToGround(id, n, m.x, m.z);
    }
    const qd = this.quests.questDrop(m.id);
    if (qd) this.dropToGround(qd, 1, m.x, m.z);
    this.player.d.kills[m.id] = (this.player.d.kills[m.id] || 0) + 1;
    this.quests.onKill(m.id);
  }

  monsterTick(m) {
    if (m.dead) return;
    const d = Math.hypot(m.x - this.pos.x, m.z - this.pos.z);
    const alive = this.player.d.hp > 0;
    if (!m.target && m.def.aggro && alive && d < 7 && this.player.combat < m.def.level * 2 + 2 && Math.hypot(m.x - m.home.x, m.z - m.home.z) < 30) m.target = this;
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
    if (!this.combat && this.player.d.flags.autoRetaliate !== false && alive && !this.path.length && !this.activity) this.attack(m);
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
    if (this.eatCd > 0) this.eatCd--;
    if (this.activity && !this.path.length) {
      const a = this.activity;
      a.count++;
      if (a.count % a.every === 0) {
        const r = a.tick();
        if (r === 'stop') { this.activity = null; this.me.state = 'idle'; this.updateHeldTool(); }
      }
    }
    this.combatTick();
    for (const m of this.entities.monsters) if (Math.abs(m.x - this.pos.x) < 80 && Math.abs(m.z - this.pos.z) < 80) this.monsterTick(m);
    // Natural healing: 1 hp every 60 ticks.
    if (this.ticks % 15 === 0 && this.player.d.hp < this.player.maxHp && this.player.d.hp > 0) this.player.d.hp++;
    if (this.ticks % 5 === 0) this.quests.checkReach(this.pos.x, this.pos.z);
    if (this.ticks % 2 === 0) this.tutorial?.tick();
  }

  update(dt) {
    this.time += dt;
    if (!this.paused) { this.player.d.playSeconds += dt; this.tickAcc += dt; }
    this.updateShots(dt);
    while (this.tickAcc >= TICK) { this.tickAcc -= TICK; this.tick(); }
    if (this.eatCd > 0 && this.ticks === 0) this.eatCd = 0;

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
      this.me.state = this.player.d.run ? 'run' : 'walk';
      this.me.moveSpeed = this.player.d.run ? RUN : WALK;
      if (!this.path.length) {
        this.me.state = this.combat ? 'attack' : 'idle';
        if (this.pending) { const p = this.pending; this.pending = null; p(); }
      }
    }
    this.pos.y = this.standAt(this.pos.x, this.pos.z);
    this.me.root.position.copy(this.pos);
    this.me.update(dt);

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
      if (m.attackT > 0) { m.attackT -= dt; if (m.attackT <= 0 && m.state === 'attack') m.state = 'idle'; }
      m.obj.position.set(m.x, this.standAt(m.x, m.z, 0.6), m.z);
      animateCreature(m.model, m.state, this.time);
    }

    // Fires burn out.
    for (const f of [...this.fires]) {
      f.life -= dt;
      f.flame.scale.set(1 + Math.sin(this.time * 13 + f.x) * 0.08, 1 + Math.sin(this.time * 9 + f.z) * 0.18, 1);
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
    this.wind.value = this.time;
    this.grassPlayer.value.copy(this.pos);
    this.#environment(dt);
    this.cam.update(this.pos, dt);
    if (this.titleView) {
      // Title screen: a slow drift around Lantern Isle at golden hour.
      const tv = this.titleView; tv.t = (tv.t || 0) + dt;
      const ang = 2.2 + tv.t * 0.035, cx = -40, cz = -20;
      const c = this.stage.camera;
      c.position.set(cx + Math.sin(ang) * 95, 30, cz + Math.cos(ang) * 95);
      c.lookAt(cx - Math.sin(ang) * 20, 8, cz - Math.cos(ang) * 20);
    }
    SEE_THROUGH.cam.value.copy(this.stage.camera.position);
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
    const pvp = pvpAt(this.pos.x, this.pos.z);
    if ((pvp?.id || null) !== (this.inPvp || null) && !this.titleView) {
      this.ui.message(pvp ? `You step into ${pvp.name}. Other players can attack you here.` : 'You leave the fighting ground. Players cannot attack you out here.', pvp ? 'bad' : 'good');
    }
    this.inPvp = pvp?.id || null;
    // In caves you carry a lantern.
    if (this.inCave && !this.lantern) { this.lantern = new THREE.PointLight(0xffc48a, 40, 28, 1.6); this.stage.scene.add(this.lantern); }
    if (this.lantern) { this.lantern.visible = this.inCave; if (this.inCave) this.lantern.position.set(this.pos.x + 0.6, this.pos.y + 2.4, this.pos.z + 0.4); }
    this.hour = (this.player.d.flags.hour ?? 9) + dt * (24 / 2400);
    if (this.hour >= 24) this.hour -= 24;
    this.player.d.flags.hour = this.hour;
    if (Math.random() < dt / 240) this.weatherTarget = Math.random() < 0.65 ? 0 : Math.random() * 0.8;
    const regionFog = (w.mirefen || 0) * 0.5 + (w.ashen || 0) * 0.35;
    this.weather += (Math.max(this.weatherTarget, regionFog) - this.weather) * Math.min(1, dt * 0.05);
    if (!this.envT || this.time - this.envT > 1.5 || this.titleView?.fresh) {
      if (this.titleView) this.titleView.fresh = false;
      this.envT = this.time;
      this.stage.setTime(this.titleView ? 17.4 : this.inCave ? 0 : this.hour, this.titleView || this.inCave ? 0 : this.weather);
      if (this.inCave) { this.stage.fog.color.setHex(0x101318); this.stage.fog.density = 0.008; this.stage.hemi.intensity = 0.5; this.stage.hemi.color.setRGB(0.42, 0.5, 0.62); }
      const u = this.water.material.uniforms;
      const sw = (w.mirefen || 0), sea = Math.min(1, (w.saltreach || 0) * 1.2);
      u.shallow.value.setHex(0x4fc4bf).lerp(new THREE.Color(0x5a6a3a), sw).lerp(new THREE.Color(0x3aa8b0), sea * (1 - sw));
      u.deep.value.setHex(0x0f4f63).lerp(new THREE.Color(0x2a3020), sw).lerp(new THREE.Color(0x0a3050), sea * (1 - sw));
      u.rain.value = this.weather;
      const night = this.stage.nightAmt;
      u.night.value = night;
      if (this.stage.lightDir) u.moonDir.value.copy(this.stage.lightDir);
      import('./buildings.js').then(({ windowMat, lampMat }) => { windowMat.emissiveIntensity = night * 2.2; lampMat.emissiveIntensity = 0.15 + night * 2.6; });
      const onIsle = Math.hypot(this.pos.x - SPAWN.x, this.pos.z - SPAWN.z) < 60;
      const reg = onIsle ? { id: 'isle', name: 'Lantern Isle' } : this.inCave ? { id: 'glimmerdeep', name: 'Glimmer Deep' } : (this.pos.z > 2900 && seaIsleAt(this.pos.x, this.pos.z)) || regionAt(this.pos.x, this.pos.z);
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
