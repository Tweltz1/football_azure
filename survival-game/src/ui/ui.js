import * as THREE from 'three';
import { GAME_NAME } from '../config.js';
import { item, ITEMS, SPELLS } from '../data/items.js';
import { SKILLS, xpFor, levelFor, MAX_LEVEL } from '../data/skills.js';
import { guideFor, HOW } from '../data/guide.js';
import { QUESTS, QUEST, DIFF } from '../data/quests.js';
import { TOWNS, SHOPS, NPCS, BUILDINGS, SPAWNS, COACHES, PLACES, RESOURCES, STATIONS, SPAWN } from '../data/world.js';
import { MONSTERS } from '../data/monsters.js';
import { WAYSTONES, DEEPWAY, CAVE_MOUTHS, PVP_ZONES } from '../data/travel.js';
import { REGIONS, ROADS, SPURS, SEA_ISLES } from '../world/heightfield.js';
import { samplePatch, patchGeometry } from '../world/terrain.js';
import { itemIcon } from '../game/models.js';
import { WORLDS, WORLD_CAP } from '../net/online.js';
import { canMake } from '../game/actions.js';
import { SLOTS, cap } from '../game/state.js';

const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};
const fmt = (n) => n >= 10_000_000 ? Math.floor(n / 1e6) + 'M' : n >= 100_000 ? Math.floor(n / 1000) + 'K' : String(n);
const SLOT_NAMES = { head: 'Head', weapon: 'Weapon', body: 'Body', shield: 'Shield', legs: 'Legs', hands: 'Hands', feet: 'Feet', ring: 'Ring', ammo: 'Arrows' };

export class UI {
  constructor(root, stage) {
    this.root = root; this.stage = stage;
    this.useItem = null;
    this.tab = null;
    root.innerHTML = '';
    this.hud = h('div', { class: 'hud' });
    this.hp = h('div', { class: 'hp' });
    this.runBtn = h('button', { class: 'chip', onclick: () => { const d = this.game.player.d; d.run = !d.run; this.refreshHud(); } });
    this.chatBtn = h('button', { class: 'chip hidden', onclick: () => this.openChat() }, 'Chat');
    this.worldBtn = h('button', { class: 'chip hidden', onclick: () => this.game.net?.openWorlds() }, 'World');
    this.top = h('div', { class: 'top-left' }, this.hp, h('div', { class: 'top-row' }, this.runBtn, this.worldBtn, this.chatBtn));
    this.mini = h('canvas', { class: 'minimap', width: 192, height: 192 });
    this.compass = h('div', { class: 'compass' }, 'N');
    this.miniWrap = h('div', { class: 'mini-wrap' }, this.mini, this.compass);
    this.log = h('div', { class: 'log' });
    this.toast = h('div', { class: 'toast' });
    this.xpLayer = h('div', { class: 'xp-layer' });
    this.splats = h('div', { class: 'splats' });
    this.useBar = h('div', { class: 'use-bar hidden' });
    this.tabs = h('div', { class: 'tabs' });
    this.panel = h('div', { class: 'panel hidden' });
    for (const [id, label] of [['pack', 'Pack'], ['skills', 'Skills'], ['gear', 'Gear'], ['quests', 'Quests'], ['map', 'Map'], ['menu', 'Menu']]) {
      this.tabs.append(h('button', { class: 'tab', 'data-tab': id, onclick: () => this.openTab(id) }, label));
    }
    root.append(this.splats, this.hud);
    this.hud.append(this.top, this.miniWrap, this.toast, this.log, this.xpLayer, this.useBar, this.panel, this.tabs);
    this.modal = h('div', { class: 'modal hidden' });
    this.menu = h('div', { class: 'ctx hidden' });
    root.append(this.modal, this.menu);
    this.menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.addEventListener('pointerdown', (e) => { if (!this.menu.contains(e.target)) this.menu.classList.add('hidden'); }, true);
    this.lines = [];
    this.splatList = [];
    this.miniT = 0;
  }

  attach(game) {
    this.game = game;
    const ev = game.events;
    ev.on('inv', () => { if (this.tab === 'pack') this.renderPack(); if (this.bankOpen) this.renderBank(); if (this.shopOpen) this.renderShop(); });
    ev.on('equip', () => { if (this.tab === 'gear') this.renderGear(); if (this.tab === 'pack') this.renderPack(); });
    ev.on('bank', () => this.bankOpen && this.renderBank());
    ev.on('quests', () => this.tab === 'quests' && this.renderQuests());
    ev.on('xp', () => this.tab === 'skills' && this.renderSkills());
    this.refreshHud();
    this.message(`Welcome to ${GAME_NAME}.`);
    this.buildMapImage();
  }

  // ----- HUD -----
  refreshHud() {
    const p = this.game.player;
    const hp = Math.max(0, p.d.hp), max = p.maxHp;
    this.hp.innerHTML = '';
    const bar = h('div', { class: 'hp-bar' }, h('div', { class: 'hp-fill', style: { width: `${(hp / max) * 100}%` } }));
    this.hp.append(h('span', { class: 'hp-num' }, `${hp} / ${max}`), bar);
    this.runBtn.textContent = p.d.run ? 'Running' : 'Walking';
    this.runBtn.classList.toggle('on', p.d.run);
  }
  message(text, kind = '') {
    this.onMessage?.(text);
    this.lines.push({ text, kind, t: performance.now() });
    if (this.lines.length > 6) this.lines.shift();
    this.log.innerHTML = '';
    for (const l of this.lines) this.log.append(h('div', { class: 'line ' + l.kind }, l.text));
    this.log.classList.remove('fade'); clearTimeout(this.logTimer);
    this.logTimer = setTimeout(() => this.log.classList.add('fade'), 9000);
  }
  regionToast(name) {
    this.toast.textContent = name;
    this.toast.classList.remove('show'); void this.toast.offsetWidth; this.toast.classList.add('show');
  }
  xpDrop({ skill, amt }) {
    if (!amt) return;
    const s = SKILLS.find((x) => x.id === skill);
    const el = h('div', { class: 'xp' }, `+${amt} ${s.name}`);
    this.xpLayer.append(el);
    setTimeout(() => el.remove(), 1800);
  }
  levelUp(skill, level) {
    const s = SKILLS.find((x) => x.id === skill);
    this.message(`Your ${s.name} level is now ${level}.`, 'good');
    const el = h('div', { class: 'levelup' }, h('div', { class: 'lu-title' }, `${s.name} level ${level}`), h('div', { class: 'lu-sub' }, 'Well done.'));
    this.hud.append(el);
    setTimeout(() => el.remove(), 3200);
    this.refreshHud();
  }
  // A big line across the top for moments worth noticing (a place found, a reward).
  banner(title, sub, kind = '') {
    const el = h('div', { class: 'levelup ' + kind }, h('div', { class: 'lu-title' }, title), h('div', { class: 'lu-sub' }, sub));
    this.hud.append(el);
    setTimeout(() => el.remove(), 4000);
  }
  modalOpen() { return !this.modal.classList.contains('hidden'); }
  questComplete(q) {
    const el = h('div', { class: 'levelup quest' }, h('div', { class: 'lu-title' }, 'Quest complete'), h('div', { class: 'lu-sub' }, q.name));
    this.hud.append(el);
    setTimeout(() => el.remove(), 4000);
    this.message(`Quest complete: ${q.name}.`, 'good');
  }
  hitsplat(target, dmg, onPlayer = false) {
    const el = h('div', { class: 'splat ' + (dmg ? 'hit' : 'miss') + (onPlayer ? ' me' : '') }, dmg ? String(dmg) : '0');
    this.splats.append(el);
    this.splatList.push({ el, target, t: 0, hpBar: !onPlayer });
    if (onPlayer) this.refreshHud();
  }

  frame(dt) {
    this.#edgePointer();
    this.talkFrame(dt);
    // Hitsplats + monster health bars follow their target.
    const cam = this.stage.camera, v = new THREE.Vector3();
    for (const s of [...this.splatList]) {
      s.t += dt;
      const o = s.target.obj;
      v.setFromMatrixPosition(o.matrixWorld); v.y += (s.target.model?.height || 2) * 0.75;
      v.project(cam);
      s.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight - s.t * 22}px) translate(-50%, -50%)`;
      s.el.style.opacity = String(Math.min(1, 2.2 - s.t * 1.6));
      if (s.t > 1.3) { s.el.remove(); this.splatList = this.splatList.filter((x) => x !== s); }
    }
    this.#hpBars(cam);
    this.miniT -= dt;
    if (this.miniT <= 0) { this.miniT = 0.25; this.drawMinimap(); this.refreshHud(); }
  }

  #hpBars(cam) {
    this.bars ||= new Map();
    const g = this.game, v = new THREE.Vector3();
    const want = new Set();
    for (const m of g.entities.monsters) {
      if (m.dead || m.hp >= m.def.hp || Math.hypot(m.x - g.pos.x, m.z - g.pos.z) > 40) continue;
      want.add(m);
      let el = this.bars.get(m);
      if (!el) { el = h('div', { class: 'mbar' }, h('div', { class: 'mbar-fill' })); this.splats.append(el); this.bars.set(m, el); }
      v.set(m.x, m.obj.position.y + m.model.height + 0.5, m.z).project(cam);
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
      el.firstChild.style.width = `${(m.hp / m.def.hp) * 100}%`;
      el.style.display = v.z < 1 ? 'block' : 'none';
    }
    for (const [m, el] of this.bars) if (!want.has(m)) { el.remove(); this.bars.delete(m); }
  }

  // ----- Minimap: top-down render of the world around you -----
  drawMinimap() {
    const g = this.game; if (!g?.streamer) return;
    if (!this.miniRig) {
      const cam = new THREE.OrthographicCamera(-70, 70, 70, -70, 1, 2000);
      cam.layers.set(0);
      this.miniRig = { cam, rt: new THREE.WebGLRenderTarget(192, 192), buf: new Uint8Array(192 * 192 * 4), img: this.mini.getContext('2d').createImageData(192, 192) };
    }
    const { cam, rt, buf, img } = this.miniRig;
    cam.position.set(g.pos.x, 900, g.pos.z);
    cam.up.set(0, 0, -1);
    cam.lookAt(g.pos.x, 0, g.pos.z);
    const r = this.stage.renderer;
    const fog = this.stage.scene.fog, fogD = fog.density; fog.density = 0; // keep the fog object: swapping it out recompiles every material
    const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const refl = g.water.reflectionEnabled; g.water.reflectionEnabled = false;
    const prevT = r.getRenderTarget();
    const sky = g.clouds?.root, skyOn = sky?.visible; if (sky) sky.visible = false; // the map camera sits above the clouds
    r.setRenderTarget(rt); r.render(this.stage.scene, cam); if (sky) sky.visible = skyOn; r.readRenderTargetPixels(rt, 0, 0, 192, 192, buf); r.setRenderTarget(prevT);
    fog.density = fogD; r.shadowMap.autoUpdate = sh; g.water.reflectionEnabled = refl;
    for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
      const s = ((191 - y) * 192 + x) * 4, t = (y * 192 + x) * 4;
      img.data[t] = Math.min(255, Math.pow(buf[s] / 255, 1 / 2.2) * 290); img.data[t + 1] = Math.min(255, Math.pow(buf[s + 1] / 255, 1 / 2.2) * 290); img.data[t + 2] = Math.min(255, Math.pow(buf[s + 2] / 255, 1 / 2.2) * 290); img.data[t + 3] = 255;
    }
    const ctx = this.mini.getContext('2d');
    ctx.putImageData(img, 0, 0);
    const toMini = (x, z) => [96 + (x - g.pos.x) / 140 * 192, 96 + (z - g.pos.z) / 140 * 192];
    const dot = (x, z, c, r2 = 3) => { const [u, w] = toMini(x, z); if (u < 0 || w < 0 || u > 192 || w > 192) return; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(u, w, r2, 0, 7); ctx.fill(); };
    for (const e of g.entities.list) {
      if (Math.abs(e.x - g.pos.x) > 75 || Math.abs(e.z - g.pos.z) > 75) continue;
      if (e.kind === 'npc') dot(e.x, e.z, e.def.inn ? '#f0d060' : '#f2f2f2', 3);
      else if (e.kind === 'monster' && !e.dead) dot(e.x, e.z, e.def.aggro ? '#e03a2c' : '#f0c860', e.def.aggro ? 3 : 2);
    }
    for (const gi of g.groundItems) dot(gi.x, gi.z, '#ff4fd8', 2);
    for (const o of g.net?.others?.values?.() || []) dot(o.x, o.z, '#ffffff', 3.5);
    const goal = g.goal?.();
    if (goal) {
      let [u, w] = toMini(goal.x, goal.z);
      const dx = u - 96, dw = w - 96, d = Math.hypot(dx, dw);
      const edge = d > 84;
      if (edge) { u = 96 + dx / d * 84; w = 96 + dw / d * 84; }
      ctx.save(); ctx.translate(u, w);
      if (edge) { ctx.rotate(Math.atan2(dw, dx)); ctx.fillStyle = '#ffc640'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ffc640'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.fillRect(-5, -5, 10, 10); ctx.strokeRect(-5, -5, 10, 10); }
      ctx.restore();
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(94, 94, 5, 5);
    this.mini.style.transform = `rotate(${g.cam.yaw}rad)`;
    this.compass.style.transform = `rotate(${g.cam.yaw}rad) translateY(-104px) rotate(${-g.cam.yaw}rad)`;
  }

  // ----- Tabs -----
  openTab(id) {
    (this.tabsSeen ||= new Set()).add(id);
    if (this.tab === id) return this.closePanel();
    this.tab = id;
    for (const b of this.tabs.children) b.classList.toggle('on', b.dataset.tab === id);
    this.panel.classList.remove('hidden');
    this.panel.className = 'panel panel-' + id;
    document.body.classList.toggle('mapping', id === 'map');
    document.body.classList.add('panel-open');
    ({ pack: () => this.renderPack(), skills: () => this.renderSkills(), gear: () => this.renderGear(), quests: () => this.renderQuests(), map: () => this.renderMap(), menu: () => this.renderMenu() })[id]();
  }
  closePanel() { this.tab = null; document.body.classList.remove('mapping', 'panel-open'); this.panel.classList.add('hidden'); for (const b of this.tabs.children) b.classList.remove('on'); }

  icon(id, n) {
    const wrap = h('div', { class: 'icon' }, h('img', { src: itemIcon(this.stage.renderer, id), alt: item(id).name, draggable: 'false' }));
    if (n > 1 || item(id).stack) wrap.append(h('span', { class: 'qty' }, fmt(n)));
    return wrap;
  }

  renderPack() {
    const p = this.game.player;
    this.panel.innerHTML = '';
    const grid = h('div', { class: 'grid' });
    p.d.inv.forEach((s, i) => {
      const cell = h('button', { class: 'cell' + (this.useItem?.slot === i ? ' sel' : '') });
      if (s) {
        cell.append(this.icon(s.id, s.n));
        cell.addEventListener('click', (e) => this.packTap(i, e));
        cell.addEventListener('contextmenu', (e) => { e.preventDefault(); this.packMenu(i, e); });
        let lp; cell.addEventListener('pointerdown', (e) => { lp = setTimeout(() => { lp = 'done'; this.packMenu(i, e); }, 450); });
        cell.addEventListener('pointerup', (e) => { if (lp === 'done') { e.stopPropagation(); cell.dataset.skip = '1'; } clearTimeout(lp); });
      }
      grid.append(cell);
    });
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Pack'), h('span', { class: 'muted' }, `${p.freeSlots()} free`)), grid);
  }
  packTap(i, e) {
    const cell = e.currentTarget; if (cell.dataset.skip) { delete cell.dataset.skip; return; }
    const p = this.game.player, s = p.d.inv[i]; if (!s) return;
    if (this.useItem) {
      const a = this.useItem.id; this.cancelUse();
      if (i !== this.useItem?.slot) return this.game.combine(a, s.id);
      return;
    }
    if (this.bankOpen) { const err = p.deposit(i, true); if (err) this.message(err); return; }
    if (this.shopOpen) return this.sell(i);
    const it = item(s.id);
    if (it.food) return this.game.eat(i);
    if (it.equip) { const err = p.equipSlot(i); if (err) this.message(err); return; }
    this.startUse(i);
  }
  packMenu(i, e) {
    const p = this.game.player, s = p.d.inv[i]; if (!s) return;
    const it = item(s.id);
    const o = [];
    if (it.food) o.push({ label: `Eat ${it.name}`, run: () => this.game.eat(i) });
    if (it.equip) o.push({ label: `${['weapon', 'shield', 'ammo'].includes(it.equip.slot) ? 'Wield' : 'Wear'} ${it.name}`, run: () => { const err = p.equipSlot(i); this.message(err || `You ${['weapon', 'shield', 'ammo'].includes(it.equip.slot) ? 'wield' : 'put on'} the ${it.name.toLowerCase()}.`); } });
    o.push({ label: `Use ${it.name}`, run: () => this.startUse(i) });
    o.push({ label: `Drop ${it.name}`, run: () => { const n = s.n; p.d.inv[i] = null; p.events.emit('inv'); this.game.dropToGround(s.id, n, this.game.pos.x, this.game.pos.z); } });
    o.push({ label: `Examine ${it.name}`, run: () => this.message(it.examine || it.name) });
    const r = e.currentTarget?.getBoundingClientRect?.() || { left: e.clientX, top: e.clientY };
    this.contextMenu(r.left, r.top, o);
  }
  startUse(i) {
    const s = this.game.player.d.inv[i];
    this.useItem = { slot: i, id: s.id };
    this.useBar.textContent = `Use ${item(s.id).name} with...`;
    this.useBar.append(h('button', { class: 'chip', onclick: () => this.cancelUse() }, 'Cancel'));
    this.useBar.classList.remove('hidden');
    if (this.tab === 'pack') this.renderPack();
  }
  cancelUse() { this.useItem = null; this.useBar.classList.add('hidden'); if (this.tab === 'pack') this.renderPack(); }

  renderSkills() {
    const p = this.game.player;
    this.panel.innerHTML = '';
    const list = h('div', { class: 'skills' });
    for (const s of SKILLS) {
      const xp = p.d.skills[s.id], L = levelFor(xp);
      const a = xpFor(L), b = xpFor(L + 1);
      const pct = L >= MAX_LEVEL ? 100 : ((xp - a) / (b - a)) * 100;
      list.append(h('button', { class: 'skill', onclick: () => this.skillGuide(s) },
        h('span', { class: 'sk-dot', style: { background: '#' + s.color.toString(16).padStart(6, '0') } }),
        h('span', { class: 'sk-name' }, s.name), h('span', { class: 'sk-lvl' }, String(L)),
        h('div', { class: 'sk-bar' }, h('div', { style: { width: pct + '%' } }))));
    }
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Skills'), h('span', { class: 'muted' }, `Total ${p.totalLevel}, combat ${p.combat}`)), list);
  }

  skillGuide(s) {
    const p = this.game.player, xp = p.d.skills[s.id], L = levelFor(xp);
    this.modal.innerHTML = '';
    const top = L >= MAX_LEVEL ? `Level ${L}, the highest there is.` : `Level ${L}. ${(xpFor(L + 1) - xp).toLocaleString()} XP to level ${L + 1}.`;
    const list = h('div', { class: 'make-list' });
    list.append(h('p', { class: 'guide-how' }, HOW[s.id]), h('p', { class: 'muted small' }, `${xp.toLocaleString()} XP total. ${top}`));
    let lastHead = -1;
    for (const r of guideFor(s.id)) {
      const band = r.lvl < 10 ? 1 : Math.floor(r.lvl / 10) * 10;
      if (band !== lastHead) { lastHead = band; list.append(h('div', { class: 'guide-band' }, band === 1 ? 'Levels 1 to 9' : `Levels ${band} to ${band + 9}`)); }
      const ok = L >= r.lvl;
      const detail = [r.xp ? `${Math.round(r.xp)} XP each` : '', r.at || ''].filter(Boolean).join('. ');
      list.append(h('div', { class: 'make-row guide-row' + (ok ? '' : ' off') }, r.id ? this.icon(r.id, 1) : h('div', { class: 'icon guide-lvl-only' }),
        h('div', { class: 'make-text' }, h('div', {}, r.text), detail ? h('div', { class: 'muted small' }, detail) : ''),
        h('div', { class: 'guide-lvl' }, String(r.lvl))));
    }
    this.modal.append(h('div', { class: 'sheet' }, h('div', { class: 'sheet-head' }, h('span', {}, s.name), h('button', { class: 'chip', onclick: () => this.closeModal() }, 'Close')), list));
    this.modal.className = 'modal';
  }

  renderGear() {
    const p = this.game.player;
    this.panel.innerHTML = '';
    const g = h('div', { class: 'gear' });
    for (const slot of SLOTS) {
      const e = p.d.equip[slot];
      const cell = h('button', { class: 'cell gslot', onclick: () => { const err = p.unequip(slot); if (err) this.message(err); } });
      if (e) cell.append(this.icon(e.id, e.n)); else cell.append(h('span', { class: 'slot-name' }, SLOT_NAMES[slot]));
      g.append(cell);
    }
    const b = p.bonuses();
    const styles = h('div', { class: 'styles' });
    for (const [id, label] of [['attack', 'Accurate'], ['strength', 'Aggressive'], ['defence', 'Defensive']]) {
      styles.append(h('button', { class: 'chip' + (p.d.style === id ? ' on' : ''), onclick: () => { p.d.style = id; this.renderGear(); } }, label));
    }
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Gear'), h('span', { class: 'muted' }, 'Tap an item to take it off')), g,
      h('div', { class: 'stats' }, `Attack +${Math.round(b.atk)}   Strength +${Math.round(b.str)}   Defence +${Math.round(b.def)}   Archery +${Math.round(b.rng)}   Magic +${Math.round(b.mag)}`),
      h('div', { class: 'muted small' }, 'Fighting style (which skill gets the XP)'), styles);
    const ml = p.level('magic');
    const spells = h('div', { class: 'make-list' });
    for (const sp of SPELLS) {
      const known = !sp.quest || p.d.quests[sp.quest] === 'done';
      const ok = known && ml >= sp.lvl, on = (p.d.spell || 'ember_bolt') === sp.id;
      spells.append(h('button', { class: 'make-row spell' + (ok ? '' : ' off') + (on ? ' on' : ''), onclick: () => { if (!known) return this.message(`${sp.name} is taught in the quest ${QUEST[sp.quest].name}.`); if (!ok) return this.message(`You need Magic level ${sp.lvl} for ${sp.name.toLowerCase()}.`); p.d.spell = sp.id; this.renderGear(); } },
        h('div', { class: 'spell-dot', style: { background: '#' + sp.color.toString(16).padStart(6, '0') } }),
        h('div', { class: 'make-text' }, h('div', {}, sp.name + (on ? '  (casting)' : '')), h('div', { class: 'muted small' }, (known ? '' : `From the quest ${QUEST[sp.quest].name}. `) + `Level ${sp.lvl}. ${sp.cost} spark${sp.cost > 1 ? 's' : ''} a cast, hits up to ${sp.max}.`))));
    }
    this.panel.append(h('div', { class: 'muted small', style: { marginTop: '10px' } }, 'Spells (hold a staff and carry sparks to cast)'), spells);
  }

  rewardText(q) {
    const r = q.reward, parts = [];
    for (const [s, x] of Object.entries(r.xp || {})) parts.push(`${x.toLocaleString()} ${cap(s)} XP`);
    if (r.coins) parts.push(`${r.coins.toLocaleString()} coins`);
    for (const [k, n] of Object.entries(r.items || {})) parts.push(n > 1 ? `${n} ${item(k).name.toLowerCase()}` : item(k).name);
    let t = 'Rewards: ' + parts.join(', ') + '.';
    if (q.unlock) t += ' Unlocks: ' + q.unlock.text;
    const opens = QUESTS.filter((o) => o.req?.quests?.includes(q.id)).map((o) => o.name);
    if (opens.length) t += ` Leads to ${opens.join(' and ')}.`;
    return t;
  }

  renderQuests() {
    const q = this.game.quests;
    this.panel.innerHTML = '';
    const list = h('div', { class: 'quests' });
    const g = this.game, active = g.entities.npcs.filter((n) => n.def.errand && g.player.d.flags.errands?.[n.def.errand.id]);
    for (const n of active) {
      const e = n.def.errand, a = g.player.d.flags.errands[e.id];
      const got = Math.max(0, Math.min(e.n, e.kind === 'bring' ? g.player.count(e.item) : (g.player.d.kills[e.m] || 0) - a.k));
      const pay = g.errandPay(e);
      list.append(h('button', { class: 'quest-row active', onclick: () => { this.goal = { x: n.x, z: n.z, name: n.name }; this.dialog({ name: `Errand for ${n.name}`, lines: [`${e.kind === 'bring' ? 'Bring' : 'Defeat'} ${g.errandText(e)}. You have ${got} of ${e.n}.`, `Pays ${pay.coins} coins and ${pay.xp} xp. Go back to ${n.name} to be paid.`] }); } },
        h('span', { class: 'q-name' }, `Errand: ${g.errandText(e)}`), h('span', { class: 'q-diff' }, `${got} of ${e.n}`)));
    }
    for (const qq of QUESTS) {
      const d = q.describe(qq);
      const row = h('button', { class: 'quest-row ' + d.st, onclick: () => this.dialog({ name: qq.name, lines: [`${DIFF[qq.diff]} quest in ${qq.region}.`, d.text + (d.progress ? ` (${d.progress})` : ''), ...(d.miss?.length ? ['You still need: ' + d.miss.join(', ') + '.'] : []), this.rewardText(qq)], hint: d.st === 'active' ? () => q.clue(qq.id) : null }) },
        h('span', { class: 'q-name' }, qq.name), h('span', { class: 'q-diff' }, DIFF[qq.diff]));
      list.append(row);
    }
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Quests'), h('span', { class: 'muted' }, `${q.doneCount()} of ${QUESTS.length} done`)),
      h('div', { class: 'muted small pad' }, `Places found: ${this.game.guide ? this.game.guide.foundCount() : 0} of ${PLACES.length}. Old stones, ruins, wells and shrines are out there off the roads.`), list);
  }

  // A gold chevron on the edge of the screen that points to where training wants you,
  // shown whenever that place is off screen or far away.
  #edgePointer() {
    const t = this.pointAt, g = this.game;
    if (!this.edge) {
      this.edge = h('div', { class: 'edge-pointer' }, h('div', { class: 'ep-arrow' }), h('span', {}));
      (document.getElementById('ui') || document.body).append(this.edge);
    }
    if (!t || !g || g.titleView || this.tab) { this.edge.style.display = 'none'; return; }
    const v = new THREE.Vector3(t.x, t.y, t.z).project(this.stage.camera);
    const behind = v.z > 1, W = innerWidth, H = innerHeight;
    let sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
    if (behind) { sx = W - sx; sy = H * 2; }
    if (!(this.edgeTopAt > g.time)) { const c = document.querySelector('.tut'); this.edgeTop = c && c.offsetParent ? c.getBoundingClientRect().bottom + 34 : 120; this.edgeTopAt = g.time + 0.5; }
    const m = 46, top = this.edgeTop, bottom = H - 150;
    const on = !behind && sx > m && sx < W - m && sy > top && sy < bottom;
    const dist = Math.hypot(t.x - g.pos.x, t.z - g.pos.z);
    if (on && dist < 28) { this.edge.style.display = 'none'; return; }
    const cx = W / 2, cy = (top + bottom) / 2;
    let dx = sx - cx, dy = sy - cy;
    const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), ((bottom - top) / 2) / Math.abs(dy || 1e-6), on ? 1 : 1e9);
    const px = on ? sx : cx + dx * k, py = on ? sy - 40 : cy + dy * k;
    this.edge.style.display = 'flex';
    this.edge.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
    this.edge.firstChild.style.transform = `rotate(${on ? Math.PI : Math.atan2(dy, dx) + Math.PI / 2}rad)`;
    this.edge.lastChild.textContent = `${Math.round(dist)} m`;
  }

  // Reopen the character creator for the character you already have.
  async changeLook() {
    const g = this.game, a = g.account, cur = g.player.d.name;
    this.closePanel(); g.stopAll?.(); g.paused = true;
    const { openCreator } = await import('./creator.js');
    await openCreator(g, {
      title: 'Your character', done: 'Save', cancel: true, askName: true, name: cur === 'Wanderer' ? '' : cur,
      check: async (name) => (a ? a.nameFree(name) : (await import('../net/account.js')).Account.prototype.nameFree(name)),
      submit: async ({ name, look }) => {
        if (a?.user && name !== cur) await a.rename(name);
        g.player.d.name = name; g.player.d.look = look; g.save(true);
      },
    });
    g.paused = false;
  }

  buildMapImage() {
    // Quick version from the whole-map mesh; a sharper one is painted in the background.
    const far = this.game.streamer.far.geometry;
    const N = 257, col = far.attributes.color, pos = far.attributes.position;
    const H = new Float32Array(N * N), C = new Float32Array(N * N * 3);
    for (let k = 0; k < N * N; k++) { H[k] = pos.getY(k); C[k * 3] = col.getX(k); C[k * 3 + 1] = col.getY(k); C[k * 3 + 2] = col.getZ(k); }
    this.mapImage = paintRelief(N, H, C, 32);
  }
  // Sharper map (1024 px, 8 m per pixel), built a few tiles per frame so play never stalls.
  buildMapImageHi() {
    if (this.mapHiStarted) return;
    this.mapHiStarted = true;
    const T = 16, CELLS = 64, N = T * CELLS + 1, STEP = 8192 / (N - 1);
    const H = new Float32Array(N * N), C = new Float32Array(N * N * 3);
    let t = 0;
    const work = () => {
      const t0 = performance.now();
      while (t < T * T && performance.now() - t0 < 12) {
        const ti = t % T, tj = Math.floor(t / T); t++;
        const x0 = -4096 + ti * CELLS * STEP, z0 = -4096 + tj * CELLS * STEP;
        const h = samplePatch(x0, z0, CELLS, STEP);
        const geo = patchGeometry(x0, z0, CELLS, STEP, h, { forestTint: true });
        const col = geo.attributes.color;
        for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) {
          const src = j * (CELLS + 1) + i, dst = (tj * CELLS + j) * N + ti * CELLS + i;
          H[dst] = h[src]; C[dst * 3] = col.getX(src); C[dst * 3 + 1] = col.getY(src); C[dst * 3 + 2] = col.getZ(src);
        }
        geo.dispose();
      }
      if (t < T * T) setTimeout(work, 30);
      else this.mapImage = paintRelief(N, H, C, STEP);
    };
    setTimeout(work, 0);
  }
  renderMap() {
    this.buildMapImageHi();
    this.panel.innerHTML = '';
    const g = this.game;
    const view = this.mapView || (this.mapView = { x: g.pos.x, z: g.pos.z, zoom: 2.5 });
    const W = 8192, HALF = 4096;
    const cv = h('canvas', { class: 'worldmap' });
    const ctx = cv.getContext('2d');
    const marks = mapMarks();
    let css = 0;
    const draw = () => {
      if (!cv.isConnected && css) { clearInterval(timer); return; }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      css = cv.clientWidth || 340;
      const hgt = Math.round(css * 1.05);
      if (cv.width !== Math.round(css * dpr)) { cv.width = Math.round(css * dpr); cv.height = Math.round(hgt * dpr); cv.style.height = hgt + 'px'; }
      const k = (css / W) * view.zoom;                       // css pixels per metre
      const clampV = () => { const m = HALF - (css / k) * 0.25; view.x = Math.max(-m, Math.min(m, view.x)); view.z = Math.max(-m, Math.min(m, view.z)); };
      clampV();
      const to = (x, z) => [(x - view.x) * k + css / 2, (z - view.z) * k + hgt / 2];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#3f6f86'; ctx.fillRect(0, 0, css, hgt);
      ctx.imageSmoothingEnabled = true;
      const [x0, y0] = to(-HALF, -HALF);
      ctx.drawImage(this.mapImage, x0, y0, W * k, W * k);
      ctx.strokeStyle = 'rgba(226,204,156,0.95)'; ctx.lineWidth = Math.max(1.5, Math.min(4, k * 4)); ctx.lineJoin = 'round';
      for (const r of [...ROADS, ...SPURS]) { ctx.beginPath(); r.forEach(([x, z], i) => { const [u, v] = to(x, z); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.stroke(); }
      // Footpaths off the roads, and each town's wall.
      if (view.zoom >= 1.6) {
        ctx.strokeStyle = 'rgba(226,204,156,0.8)'; ctx.lineWidth = Math.max(1, Math.min(2.2, k * 2)); ctx.setLineDash([4, 3]);
        for (const [a, m, b] of mapPaths()) { const [u0, v0] = to(a[0], a[1]), [u1, v1] = to(m[0], m[1]), [u2, v2] = to(b[0], b[1]); ctx.beginPath(); ctx.moveTo(u0, v0); ctx.quadraticCurveTo(u1, v1, u2, v2); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      if (view.zoom >= 3) { ctx.strokeStyle = 'rgba(70,66,62,0.85)'; ctx.lineWidth = Math.max(1.5, k * 3); ctx.setLineDash([k * 24, k * 6]); for (const t of TOWNS) { const [u, v] = to(t.x, t.z); ctx.beginPath(); ctx.arc(u, v, 92 * k, 0, 7); ctx.stroke(); } ctx.setLineDash([]); }
      ctx.textAlign = 'center';
      const label = (text, u, v, font, color) => { ctx.font = font; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(text, u, v); ctx.fillStyle = color; ctx.fillText(text, u, v); };
      for (const p of PVP_ZONES) { const [u, v] = to(p.x, p.z); ctx.strokeStyle = 'rgba(200,50,50,0.9)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(u, v, Math.max(5, p.r * k), 0, 7); ctx.stroke(); ctx.setLineDash([]); if (view.zoom >= 2) label(p.name, u, v - Math.max(5, p.r * k) - 6, '600 12px -apple-system, system-ui, sans-serif', '#ff9a8a'); }
      if (view.zoom < 5) for (const r of SEA_ISLES) { const [u, v] = to(r.x, r.z + r.r * 0.9); label(r.name, u, v, '500 12px -apple-system, system-ui, sans-serif', 'rgba(255,255,255,0.8)'); }
      if (view.zoom < 5) for (const r of REGIONS) { const [u, v] = to(r.x, r.z + r.r0 * 0.55); label(r.name, u, v, '500 12px -apple-system, system-ui, sans-serif', 'rgba(255,255,255,0.8)'); }
      const size = Math.max(9, Math.min(15, 7 + view.zoom * 1.3));
      const found = g.player.d.flags.found || {};
      if (view.zoom >= 3) { const [u, v] = to(SPAWN.x, SPAWN.z + 60); label('Lantern Isle', u, v, '500 11px -apple-system, system-ui, sans-serif', 'rgba(255,255,255,0.85)'); }
      const detail = view.zoom >= 2;
      const labels = [];
      for (const m of marks) {
        if (!detail && m.kind !== 'town' && m.kind !== 'boss') continue;
        if (m.fine && view.zoom < 4.5) continue;
        const [u, v] = to(m.x, m.z);
        if (u < -20 || v < -20 || u > css + 20 || v > hgt + 20) continue;
        const unfound = m.place && !found[m.place];
        mapIcon(ctx, unfound ? 'unfound' : m.kind, u, v, m.kind === 'town' ? size + 2 : m.fine ? size * 0.8 : size);
        if (m.place && !unfound && view.zoom >= 5) labels.push([2, m.name, u, v + size + 10, '500 11px -apple-system, system-ui, sans-serif', '#ffe2a8']);
        if (m.place) continue;
        if (m.kind === 'town') labels.push([3, m.name, u, v - size - 4, '600 13px -apple-system, system-ui, sans-serif', '#fff']);
        else if (view.zoom >= 10 && m.kind !== 'quest' && m.name) labels.push([m.fine ? 0 : 1, m.name.replace(/^Carriage: /, ''), u, v + size + 10, '500 11px -apple-system, system-ui, sans-serif', '#f3ede1']);
      }
      // Names never sit on top of each other: towns first, then places, then the rest.
      const boxes = [];
      for (const [, text, u, v, font, color] of labels.sort((a, b) => b[0] - a[0])) {
        ctx.font = font; const w = ctx.measureText(text).width / 2 + 3, box = [u - w, v - 12, u + w, v + 4];
        if (boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
        boxes.push(box); label(text, u, v, font, color);
      }
      const goal = g.goal?.();
      if (goal) { const [gu, gv] = to(goal.x, goal.z); mapIcon(ctx, 'goal', gu, gv, 13); label(goal.label || 'Go here', gu, gv + 24, '600 12px -apple-system, system-ui, sans-serif', '#ffd27a'); }
      // You: a white arrow pointing the way you face, with a soft ring so it's easy to spot.
      const [pu, pv] = to(g.pos.x, g.pos.z);
      const pulse = (performance.now() / 900) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - pulse)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pu, pv, 9 + pulse * 14, 0, 7); ctx.stroke();
      ctx.save(); ctx.translate(pu, pv); ctx.rotate(-g.me.root.rotation.y + Math.PI);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      cv._to = to; cv._k = k; cv._h = hgt;
    };
    // Drag to move, pinch or scroll to zoom, double tap to zoom in.
    const pts = new Map(); let pinch = null, lastTap = 0;
    const zoomAt = (f, u, v) => {
      const k = cv._k, hgt = cv._h;
      const wx = view.x + (u - css / 2) / k, wz = view.z + (v - hgt / 2) / k;
      view.zoom = Math.max(1, Math.min(16, view.zoom * f));
      const k2 = (css / W) * view.zoom;
      view.x = wx - (u - css / 2) / k2; view.z = wz - (v - hgt / 2) / k2;
      draw();
    };
    const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e));
      if (pts.size === 1) { const now = performance.now(); if (now - lastTap < 300) zoomAt(2, ...local(e)); lastTap = now; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.zoom }; }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId), cur = local(e); pts.set(e.pointerId, cur);
      if (pts.size === 1) { view.x -= (cur[0] - prev[0]) / cv._k; view.z -= (cur[1] - prev[1]) / cv._k; draw(); }
      else if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((pinch.z * d / pinch.d) / view.zoom, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, ...local(e)); }, { passive: false });
    const btn = (text, title, run) => h('button', { class: 'mapbtn', title, 'aria-label': title, onclick: run }, text);
    const tools = h('div', { class: 'maptools' },
      btn('+', 'Zoom in', () => zoomAt(1.6, css / 2, cv._h / 2)),
      btn('−', 'Zoom out', () => zoomAt(1 / 1.6, css / 2, cv._h / 2)),
      btn('Find me', 'Center on you', () => { view.x = g.pos.x; view.z = g.pos.z; draw(); }));
    const key = h('div', { class: 'mapkey' }, ...MAP_KEY.map(([kind, text]) => {
      const ic = h('canvas', { width: 36, height: 36 }); const c2 = ic.getContext('2d'); c2.scale(2, 2); mapIcon(c2, kind, 9, 9, kind === 'you' ? 9 : 8);
      return h('span', { class: 'mapkey-item' }, ic, text);
    }));
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Map'), h('span', { class: 'muted' }, 'Pinch or scroll to zoom, drag to move')),
      h('div', { class: 'mapwrap' }, cv, tools), key);
    const timer = setInterval(draw, 120);
    requestAnimationFrame(draw);
  }

  ask(text, yes, run) {
    this.dialog({ name: '', lines: [text], choices: [{ label: yes, run }, { label: 'Cancel', run: () => {} }] });
  }

  accountRows() {
    const g = this.game, a = g.account;
    if (!a?.user) return [];
    const fail = (e) => this.message(e.message);
    return [
      h('button', { class: 'row', onclick: () => this.ask('Sign out on this device?', 'Sign out', async () => { g.save(true); await a.signOut(); location.reload(); }) }, h('span', {}, 'Sign out')),
      h('button', { class: 'row', onclick: () => this.ask(`Delete your ${GAME_NAME} character and all its progress? Your Weltzcraft account for other apps stays.`, 'Delete character', async () => { try { await a.deleteGameData(); localStorage.removeItem(g.player.key); await a.signOut(); location.reload(); } catch (e) { fail(e); } }) }, h('span', { class: 'bad' }, `Delete my ${GAME_NAME} data`)),
      h('button', { class: 'row', onclick: () => this.ask('Delete your whole Weltzcraft account? This removes your data in every Weltzcraft app and cannot be undone.', 'Delete everything', async () => { try { await a.deleteEverything(); localStorage.removeItem(g.player.key); location.reload(); } catch (e) { fail(e); } }) }, h('span', { class: 'bad' }, 'Delete everything')),
    ];
  }

  // ----- Online -----
  onlineReady() { this.chatBtn.classList.remove('hidden'); this.worldBtn.classList.remove('hidden'); }
  onlineChanged() {
    // Always show which world you're in and how many others are with you.
    const n = this.game.net;
    if (n) { const others = n.others?.size || 0; this.worldBtn.textContent = n.world ? `${n.worldLabel()} · ${others ? others + 1 + ' here' : 'just you'}` : n.worldLabel(); }
    if (this.sheetKind === 'worlds') this.worldsSheet();
    else if (this.sheetKind === 'friends') this.friendsSheet(false);
    else if (this.tab === 'menu' && !this.panel.classList.contains('hidden')) this.renderMenu();
  }
  friendsOnline() {
    const n = this.game.net; if (!n?.friendNames) return '';
    let k = 0; for (const f of n.friendNames) if (n.whereIs(f)) k++;
    return k ? `${k} online` : '';
  }
  chatLine(name, text, all, mine = false) {
    this.message(`${all ? 'World  ' : ''}${name}: ${text}`, 'chat' + (mine ? ' mine' : ''));
  }
  openChat() {
    const n = this.game.net;
    if (!n || n.status !== 'on') return this.message(n?.status === 'offline' ? "Can't reach the world right now." : 'Joining a world...');
    if (this.chatBar) { this.chatBar.querySelector('input').focus(); return; }
    let all = false;
    const input = h('input', { class: 'chat-in', maxlength: '120', placeholder: 'Say something', enterkeyhint: 'send', autocomplete: 'off' });
    const who = h('button', { class: 'chip', onclick: () => { all = !all; who.textContent = all ? 'World' : 'Nearby'; who.classList.toggle('on', all); input.focus(); } }, 'Nearby');
    const send = () => { const why = n.say(input.value, all); if (why) this.message(why); else input.value = ''; input.focus(); };
    const close = () => { this.chatBar?.remove(); this.chatBar = null; };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') send(); if (e.key === 'Escape') close(); });
    this.chatBar = h('div', { class: 'chat-bar' }, who, input, h('button', { class: 'chip go', onclick: send }, 'Send'), h('button', { class: 'chip', onclick: close }, 'Close'));
    this.chatBar.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hud.append(this.chatBar);
    input.focus();
  }
  sheet(kind, title, ...body) {
    this.modal.innerHTML = '';
    this.sheetKind = kind;
    this.modal.append(h('div', { class: 'sheet' }, h('div', { class: 'sheet-head' }, h('span', {}, title), h('button', { class: 'chip', onclick: () => this.closeModal() }, 'Close')), ...body));
    this.modal.className = 'modal';
  }
  worldsSheet() {
    const n = this.game.net, counts = n.counts();
    const list = h('div', { class: 'menu-list' });
    for (const w of WORLDS) {
      const here = n.world === w, full = counts[w] >= WORLD_CAP && !here;
      const pals = [...(n.friendNames || [])].filter((f) => n.whereIs(f) === w).length;
      list.append(h('button', { class: 'row' + (full ? ' off' : ''), onclick: () => { if (here || full) return; this.closeModal(); n.join(w).catch(() => this.message("Couldn't join that world. Try again.")); } },
        h('span', {}, `World ${w}`),
        h('span', { class: 'muted' }, here ? 'You are here' : full ? 'Full' : `${counts[w]} playing${pals ? `, ${pals} ${pals > 1 ? 'friends' : 'friend'}` : ''}`)));
    }
    this.sheet('worlds', 'Worlds', h('div', { class: 'muted small sheet-note' }, `Up to ${WORLD_CAP} players in each world. Your character and items go with you.`), list);
  }
  async friendsSheet(fetch = true) {
    const n = this.game.net;
    if (fetch || !this.friendList) {
      if (fetch) this.sheet('friends', 'Friends', h('div', { class: 'muted small sheet-note' }, 'Loading...'));
      try { this.friendList = await n.friends(); } catch (e) { if (this.sheetKind === 'friends') this.sheet('friends', 'Friends', h('div', { class: 'muted small sheet-note' }, "Couldn't load your friends. Try again in a while.")); return; }
      if (this.sheetKind !== 'friends') return;
    }
    const input = h('input', { class: 'chat-in', maxlength: '16', placeholder: 'Player name', autocomplete: 'off' });
    const add = async () => { const v = input.value.trim(); if (v.length < 3) return; const r = await n.addFriend(v); if (r === 'sent' || r === 'friends') this.friendsSheet(); };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') add(); });
    const list = h('div', { class: 'menu-list' });
    const order = { in: 0, both: 1, out: 2 };
    const rows = [...this.friendList].sort((a, b) => order[a.dir] - order[b.dir] || (n.whereIs(b.name) !== null) - (n.whereIs(a.name) !== null) || a.name.localeCompare(b.name));
    for (const f of rows) {
      const w = n.whereIs(f.name);
      const where = f.dir === 'in' ? 'Wants to be friends' : f.dir === 'out' ? 'Asked' : w ? (w === n.world ? `Here in world ${w}` : `World ${w}`) : w === 0 ? 'Online' : 'Offline';
      const btns = h('span', { class: 'make-btns' });
      if (f.dir === 'in') btns.append(h('button', { class: 'chip', onclick: async () => { await n.addFriend(f.name); this.friendsSheet(); } }, 'Accept'));
      if (f.dir === 'both' && w && w !== n.world) btns.append(h('button', { class: 'chip', onclick: () => { this.closeModal(); n.join(w).catch(() => this.message("Couldn't join that world.")); } }, 'Join'));
      btns.append(h('button', { class: 'chip plain', onclick: () => this.ask(f.dir === 'in' ? `Say no to ${f.name}?` : `Remove ${f.name} from your friends?`, f.dir === 'in' ? 'Say no' : 'Remove', async () => { await n.removeFriend(f.name); this.friendsSheet(); }) }, f.dir === 'in' ? 'No' : 'Remove'));
      list.append(h('div', { class: 'row friend' }, h('span', {}, h('span', { class: 'dot' + (w ? ' on' : '') }), f.name, h('span', { class: 'muted small' }, '  ' + where)), btns));
    }
    if (!rows.length) list.append(h('div', { class: 'muted small sheet-note' }, 'No friends yet. Add someone by their player name, or tap a player in the world.'));
    this.sheet('friends', 'Friends', h('div', { class: 'add-row' }, input, h('button', { class: 'chip go', onclick: add }, 'Add')), list);
  }
  tradeSheet() {
    const n = this.game.net, T = n.trade, P = this.game.player;
    if (!T || !T.open) return;
    const offered = (id) => T.mine.filter((x) => x.id === id).reduce((a, x) => a + x.n, 0);
    const side = (items, mine) => {
      const g = h('div', { class: 'trade-items' });
      for (const x of items) g.append(h('button', { class: 'cell', title: item(x.id).name, onclick: () => mine && n.takeBack(x.id) }, this.icon(x.id, x.n)));
      if (!items.length) g.append(h('div', { class: 'muted small' }, mine ? 'Tap something in your pack to offer it.' : 'Nothing yet.'));
      return g;
    };
    const pack = h('div', { class: 'grid' });
    const seen = new Set();
    for (const sl of P.d.inv) {
      if (!sl || seen.has(sl.id)) continue; seen.add(sl.id);
      const left = P.count(sl.id) - offered(sl.id); if (left <= 0) continue;
      const it = item(sl.id);
      pack.append(h('button', { class: 'cell', title: it.name, onclick: (e) => {
        if (!it.stack || left === 1) return n.offer(sl.id, 1);
        this.contextMenu(e.clientX, e.clientY, [1, 10, 100].filter((k) => k < left).map((k) => ({ label: `Offer ${k}`, run: () => n.offer(sl.id, k) })).concat([{ label: `Offer all ${left}`, run: () => n.offer(sl.id, left) }]));
      } }, this.icon(sl.id, left)));
    }
    const status = T.ok && !T.theyOk ? `Waiting for ${T.name} to accept.` : !T.ok && T.theyOk ? `${T.name} has accepted.` : 'Check both sides, then accept.';
    this.sheet('trade', `Trading with ${T.name}`,
      h('div', { class: 'trade-head' }, 'You give'), side(T.mine, true),
      h('div', { class: 'trade-head' }, `${T.name} gives`), side(T.theirs, false),
      h('div', { class: 'muted small sheet-note' }, status),
      h('div', { class: 'trade-btns' }, h('button', { class: 'btn' + (T.ok ? ' off' : ''), onclick: () => !T.ok && n.accept() }, T.ok ? 'Accepted' : 'Accept'), h('button', { class: 'btn plain', onclick: () => this.closeModal() }, 'Cancel')),
      h('div', { class: 'trade-head' }, 'Your pack'), pack);
    this.tradeOpen = true;
  }

  renderMenu() {
    const g = this.game, p = g.player;
    this.panel.innerHTML = '';
    const hours = Math.floor(p.d.playSeconds / 3600), mins = Math.floor((p.d.playSeconds % 3600) / 60);
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Menu')),
      h('div', { class: 'menu-list' },
        g.account?.user
          ? h('div', { class: 'row' }, h('span', {}, p.d.name), h('span', { class: 'muted' }, 'Saved to your account'))
          : h('button', { class: 'row', onclick: () => this.ask('Sign in to keep your character on every device? Your progress here comes with you.', 'Sign in', () => { g.save(); location.reload(); }) }, h('span', {}, 'Sign in'), h('span', { class: 'muted' }, 'Playing on this device only')),
        g.net ? h('button', { class: 'row', onclick: () => g.net.openWorlds() }, h('span', {}, 'Worlds'), h('span', { class: 'muted' }, g.net.worldLabel())) : null,
        g.net ? h('button', { class: 'row', onclick: () => g.net.openFriends() }, h('span', {}, 'Friends'), h('span', { class: 'muted' }, this.friendsOnline())) : null,
        h('button', { class: 'row', onclick: () => { p.d.flags.autoRetaliate = p.d.flags.autoRetaliate === false; this.renderMenu(); } }, h('span', {}, 'Fight back when attacked'), h('span', { class: 'muted' }, p.d.flags.autoRetaliate === false ? 'Off' : 'On')),
        h('button', { class: 'row', onclick: () => { const q = this.stage.quality === 'high' ? 'balanced' : 'high'; localStorage.setItem('lakebound-quality', q); location.reload(); } }, h('span', {}, 'Graphics'), h('span', { class: 'muted' }, this.stage.quality === 'high' ? 'Best looking' : 'Longer battery')),
        h('button', { class: 'row', onclick: () => { g.save(); this.message('Saved.'); } }, h('span', {}, 'Save now'), h('span', { class: 'muted' }, `Played ${hours}h ${mins}m`)),
        h('button', { class: 'row', onclick: () => this.changeLook() }, h('span', {}, 'Change my name or look')),
        h('button', { class: 'row danger', onclick: () => this.confirm('Start over from scratch? Your character and items will be gone.', () => g.startOver()) }, h('span', {}, 'Start a new character')),
        ...this.accountRows()));
  }

  // ----- Training -----
  tutorial(st) {
    if (!this.tutBox) {
      this.tutBox = h('div', { class: 'tut hidden' });
      (document.getElementById('ui') || document.body).append(this.tutBox);
    }
    if (!st) { this.tutBox.className = 'tut hidden'; return; }
    this.tutBox.innerHTML = '';
    // The card can be tucked away to just its title, and opened again with a tap. Remembered between visits.
    const small = localStorage.getItem('hr-quest-card') === 'small';
    const toggle = h('button', { class: 'tut-x', 'aria-label': small ? 'Show the quest card' : 'Hide the quest card', onclick: (e) => { e.stopPropagation(); localStorage.setItem('hr-quest-card', small ? 'big' : 'small'); this.tutorial(st); } }, small ? 'Show' : 'Hide');
    this.tutBox.append(h('div', { class: 'tut-head' }, h('span', { class: 'tut-title' }, st.title), small ? null : h('span', { class: 'tut-n' }, st.tag || `${st.n} of ${st.of}`), toggle));
    if (small) { this.tutBox.onclick = () => toggle.click(); this.tutBox.className = 'tut small tappable'; return; }
    this.tutBox.append(h('div', { class: 'tut-text' }, st.text));
    // Tap the quest card for a nudge. It never spells the whole answer out, and it changes as you get on.
    if (st.hint) {
      const row = h('div', { class: 'tut-hint' }, 'Tap for a hint');
      this.tutBox.append(row);
      this.tutBox.onclick = () => { row.textContent = st.hint(); row.classList.add('open'); };
    } else this.tutBox.onclick = null;
    this.tutBox.className = 'tut' + (st.hint ? ' tappable' : '');
  }
  fade(mid) {
    const f = h('div', { class: 'fade-black' });
    document.body.append(f);
    requestAnimationFrame(() => f.classList.add('on'));
    setTimeout(() => { mid(); f.classList.remove('on'); setTimeout(() => f.remove(), 700); }, 750);
  }

  // ----- Dialogs and menus -----
  // A conversation: the speaker's face beside what they say, your own face when you answer.
  dialog({ name, lines, choices = null, onClose = null, hint = null, who = null }) {
    const g = this.game; let i = 0;
    const near = (e) => e && e.name === name && Math.hypot(e.x - g.pos.x, e.z - g.pos.z) < 16;
    const ent = who || (near(g?.talkingTo) ? g.talkingTo : g?.entities?.npcs?.find(near)) || null;
    const ch = ent?.ch?.bones?.head ? ent.ch : null;
    const setMood = (c, text) => { if (c) c.mood = moodOf(text); };
    const say = (label, then) => {
      // your turn: your face and your words for a moment, then the answer
      this.modal.innerHTML = '';
      const face = h('div', { class: 'd-face' });
      const box = h('div', { class: 'dialog' }, h('div', { class: 'd-name you' }, g.player.d.name || 'You'), h('div', { class: 'd-text' }, label));
      const go = () => { if (this.saying !== go) return; this.saying = null; if (g.me) g.me.mood = null; then(); };
      this.modal.append(h('div', { class: 'd-row mine', onclick: go }, box, face));
      this.modal.className = 'modal dialog-wrap';
      this.faceOf = { el: face, ch: g.me }; setMood(g.me, label);
      this.saying = go; this.sayT = performance.now() + 800 + label.length * 14;
    };
    const show = () => {
      this.modal.innerHTML = ''; this.saying = null;
      const last = i >= lines.length - 1, text = lines[i] || '';
      const tEl = h('div', { class: 'd-text' }, ch ? '' : text);
      const box = h('div', { class: 'dialog' }, h('div', { class: 'd-name' }, name), tEl);
      const btns = h('div', { class: 'd-btns' });
      if (!last) btns.append(h('button', { class: 'btn', onclick: () => { i++; show(); } }, 'Continue'));
      else if (choices) for (const c of choices) btns.append(h('button', { class: 'btn', onclick: () => { const run = () => { this.closeModal(); c.run(); }; if (ch && spoken(c.label)) say(c.label, run); else run(); } }, c.label));
      else btns.append(h('button', { class: 'btn', onclick: () => { this.closeModal(); onClose?.(); } }, 'Close'));
      if (hint) btns.prepend(h('button', { class: 'btn', onclick: () => { let t = box.querySelector('.d-hint'); if (!t) { t = h('div', { class: 'd-hint' }); box.insertBefore(t, btns); } t.textContent = hint(); } }, 'Hint'));
      box.append(btns);
      if (ch) {
        const face = h('div', { class: 'd-face' });
        this.modal.append(h('div', { class: 'd-row' }, face, box));
        this.faceOf = { el: face, ch }; setMood(ch, text);
        // the words arrive as they are spoken; a tap on them shows the rest
        this.typing = { el: tEl, text, t0: performance.now() }; tEl.onclick = () => { if (this.typing) { tEl.textContent = text; this.typing = null; } };
      } else { this.modal.append(box); this.faceOf = null; this.typing = null; }
      this.modal.className = 'modal dialog-wrap';
    };
    show();
  }
  // Called every frame: types the line out, times your own turn and keeps the face window lined up.
  talkFrame(dt) {
    const ty = this.typing;
    // by the clock, not by frames, so a slow phone reads at the same pace
    const now = performance.now();
    if (ty) { const n = (now - ty.t0) * 0.06; ty.el.textContent = ty.text.slice(0, Math.floor(n)); if (n >= ty.text.length) this.typing = null; }
    if (this.saying && now >= this.sayT) this.saying();
    const f = this.faceOf;
    if (f?.el.isConnected) { const r = f.el.getBoundingClientRect(); this.stage.showFace(f.ch.root, f.ch.bones.head, { x: r.left + 3, y: r.top + 3, w: r.width - 6, h: r.height - 6 }); }
    else if (this.stage.face) { this.stage.showFace(null); if (f?.ch) f.ch.mood = null; this.faceOf = null; }
  }
  confirm(text, yes) { this.dialog({ name: 'Are you sure?', lines: [text], choices: [{ label: 'Yes', run: yes }, { label: 'No', run: () => {} }] }); }
  closeModal() {
    this.sheetKind = null;
    if (this.tradeOpen) { this.tradeOpen = false; this.game.net?.endTrade('You closed the trade.'); }
    this.modal.className = 'modal hidden'; this.modal.innerHTML = ''; this.saying = null; this.typing = null; this.bankOpen = false; this.shopOpen = null; }

  // A brief mark where you tapped, shaped by what the tap will do.
  tapMark(x, y, kind) {
    const SHAPES = {
      attack: '<path d="M9 9 L31 31 M31 9 L9 31" stroke="#e5392f" stroke-width="6" stroke-linecap="round"/>',
      talk: '<path d="M8 10 h24 a4 4 0 0 1 4 4 v10 a4 4 0 0 1 -4 4 h-12 l-7 6 v-6 h-5 a4 4 0 0 1 -4 -4 v-10 a4 4 0 0 1 4 -4 z" fill="#f2f0e6" stroke="#2a2620" stroke-width="2"/><circle cx="14" cy="19" r="2" fill="#2a2620"/><circle cx="20" cy="19" r="2" fill="#2a2620"/><circle cx="26" cy="19" r="2" fill="#2a2620"/>',
      take: '<circle cx="20" cy="20" r="12" fill="none" stroke="#5fd06a" stroke-width="5"/><path d="M20 12 v12 M14 19 l6 6 l6 -6" stroke="#5fd06a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
      use: '<circle cx="20" cy="20" r="12" fill="none" stroke="#ffc94a" stroke-width="5"/><circle cx="20" cy="20" r="3.5" fill="#ffc94a"/>',
    };
    const el = document.createElement('div'); el.className = 'tapmark ' + kind;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.innerHTML = `<svg viewBox="0 0 40 40" width="40" height="40">${SHAPES[kind] || SHAPES.use}</svg>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 650);
  }

  contextMenu(x, y, opts) {
    this.menu.innerHTML = '';
    // The click that follows a tap can land on the row that opened under the finger: ignore it.
    const opened = performance.now();
    for (const o of opts) this.menu.append(h('button', { class: 'ctx-row', onclick: () => { if (performance.now() - opened < 400) return; this.menu.classList.add('hidden'); o.run(); } }, o.label));
    this.menu.append(h('button', { class: 'ctx-row muted', onclick: () => this.menu.classList.add('hidden') }, 'Cancel'));
    this.menu.classList.remove('hidden');
    const r = this.menu.getBoundingClientRect();
    this.menu.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x - r.width / 2)) + 'px';
    this.menu.style.top = Math.min(innerHeight - r.height - 8, Math.max(8, y - 10)) + 'px';
  }

  makeMenu(title, recipes, onPick) {
    const p = this.game.player;
    this.modal.innerHTML = '';
    const list = h('div', { class: 'make-list' });
    const sorted = [...recipes].sort((a, b) => (canMake(p, b) - canMake(p, a)) || a.lvl - b.lvl);
    for (const r of sorted) {
      const ok = canMake(p, r);
      const needs = Object.entries(r.needs).map(([k, n]) => `${n} ${item(k).name.toLowerCase()}`).join(', ');
      const most = ok ? Math.min(...Object.entries(r.needs).map(([k, n]) => Math.floor(p.count(k) / n))) : 0;
      const row = h('div', { class: 'make-row' + (ok ? '' : ' off') }, this.icon(r.id, r.qty || 1),
        h('div', { class: 'make-text' }, h('div', {}, item(r.id).name + ((r.qty || 1) > 1 ? ` x${r.qty}` : '')), h('div', { class: 'muted small' }, r.quest && p.d.quests[r.quest] !== 'done' ? `Learned from the quest ${QUEST[r.quest].name}.` : `Level ${r.lvl} ${cap(r.skill)}. Needs ${needs}.`)));
      if (ok) {
        const btns = h('div', { class: 'make-btns' });
        for (const n of [1, 5, 'All']) btns.append(h('button', { class: 'chip', onclick: () => { this.closeModal(); onPick(r, n === 'All' ? most : n); } }, String(n)));
        row.append(btns);
      }
      list.append(row);
    }
    this.modal.append(h('div', { class: 'sheet' }, h('div', { class: 'sheet-head' }, h('span', {}, title), h('button', { class: 'chip', onclick: () => this.closeModal() }, 'Close')), list));
    this.modal.className = 'modal';
  }

  openBank() {
    this.bankOpen = true; this.renderBank();
    if (this.tab !== 'pack') this.openTab('pack');
  }
  renderBank() {
    const p = this.game.player;
    this.modal.innerHTML = '';
    const grid = h('div', { class: 'grid bank-grid' });
    const ids = Object.keys(p.d.bank).sort((a, b) => (item(a).value || 0) - (item(b).value || 0));
    for (const id of ids) {
      const cell = h('button', { class: 'cell', onclick: () => { const err = p.withdraw(id, item(id).stack ? p.d.bank[id] : 1); if (err) this.message(err); } }, this.icon(id, p.d.bank[id]));
      cell.addEventListener('contextmenu', (e) => { e.preventDefault(); this.contextMenu(e.clientX, e.clientY, [1, 5, 10, 'All'].map((n) => ({ label: `Take ${n}`, run: () => p.withdraw(id, n === 'All' ? p.d.bank[id] : n) }))); });
      grid.append(cell);
    }
    if (!ids.length) grid.append(h('div', { class: 'muted pad' }, 'Your hearth chest is empty. Tap items in your pack to put them in. Every inn\'s chest opens onto the same store.'));
    this.modal.append(h('div', { class: 'sheet' }, h('div', { class: 'sheet-head' }, h('span', {}, `Hearth chest  ${ids.length}/${p.chestSize()}`), h('span', {},
      h('button', { class: 'chip', onclick: () => { const err = p.depositAll(); if (err) this.message(err); } }, 'Store all'), h('button', { class: 'chip', onclick: () => this.closeModal() }, 'Close'))),
    h('div', { class: 'muted small pad' }, 'Tap to take one. Hold for more. Tap your pack to store.'), grid));
    this.modal.className = 'modal side';
  }

  openShop(shop) { this.shopOpen = shop; this.renderShop(); if (this.tab !== 'pack') this.openTab('pack'); }
  price(id) { return Math.max(1, Math.round(item(id).value * 1.0)); }
  renderShop() {
    const shop = this.shopOpen, p = this.game.player;
    this.modal.innerHTML = '';
    const grid = h('div', { class: 'grid' });
    const extra = QUESTS.filter((q) => q.unlock?.shop && SHOPS[q.unlock.shop.id] === shop && p.d.quests[q.id] === 'done').flatMap((q) => q.unlock.shop.items);
    const g = this.game;
    for (const id of [...new Set([...shop.stock, ...extra, ...g.soldTo(shop)])]) {
      const left = extra.includes(id) && !shop.stock.includes(id) ? Infinity : g.stockOf(shop, id);
      const cell = h('button', { class: 'cell' + (left <= 0 ? ' out' : ''), onclick: () => this.buy(id) }, this.icon(id, 1), h('span', { class: 'price' }, fmt(this.price(id))),
        left === Infinity ? null : h('span', { class: 'left' }, left > 0 ? String(left) : 'Sold out'));
      grid.append(cell);
    }
    this.modal.append(h('div', { class: 'sheet' }, h('div', { class: 'sheet-head' }, h('span', {}, shop.name), h('button', { class: 'chip', onclick: () => this.closeModal() }, 'Close')),
      h('div', { class: 'muted small pad' }, `You have ${p.count('coins').toLocaleString()} coins. Tap to buy. Tap your pack to sell.`), grid));
    this.modal.className = 'modal side';
  }
  buy(id) {
    const p = this.game.player, cost = this.price(id);
    if (p.count('coins') < cost) return this.message("You don't have enough coins.");
    if (!p.canAdd(id)) return this.message('Your pack is full.');
    const shop = this.shopOpen, g = this.game, unlimited = !shop.stock.includes(id) && !g.soldTo(shop).includes(id);
    const left = unlimited ? Infinity : g.stockOf(shop, id);
    if (left <= 0) return this.message(`${shop.name} is sold out of that. Check back in a few minutes.`);
    p.remove('coins', cost); p.add(id, item(id).stack ? (id === 'bait' || id === 'feathers' || id === 'thread' ? 20 : 1) : 1);
    if (!unlimited) g.setStockOf(shop, id, left - 1);
    this.renderShop();
  }
  sell(i) {
    const p = this.game.player, s = p.d.inv[i]; if (!s || s.id === 'coins') return;
    const it = item(s.id); if (it.quest) return this.message("You can't sell that.");
    const each = Math.max(1, Math.floor(it.value * 0.4));
    const n = it.stack ? s.n : 1;
    p.removeSlot(i, n); p.add('coins', each * n);
    // What you sell goes on the shop's shelf for other players.
    const shop = this.shopOpen; if (shop) this.game.setStockOf(shop, s.id, this.game.stockOf(shop, s.id) + Math.min(n, it.stack ? 200 : 20), true), this.game.net?.stockChanged(this.game.shopKey(shop), s.id, this.game.stockOf(shop, s.id));
    this.message(`Sold for ${each * n} coins.`);
    this.renderShop();
  }
}

// ----- Map icons -----
const MAP_KEY = [['you', 'You'], ['goal', 'Where to go'], ['town', 'Town'], ['chest', 'Inn and hearth chest'], ['shop', 'Shop'], ['dock', 'Boat'], ['waystone', 'Waystone'], ['cart', 'Deepway cart'], ['coach', 'Carriage'], ['camp', 'Camp with an errand'], ['place', 'Place you found'], ['unfound', 'Place to discover'], ['wood', 'Trees'], ['ore', 'Rocks and ore'], ['fish', 'Fishing'], ['plant', 'Plants'], ['forge', 'Furnace or anvil'], ['danger', 'Dangerous ground'], ['cave', 'Cave'], ['quest', 'Quest'], ['boss', 'Boss']];

function mapMarks() {
  const out = [];
  for (const t of TOWNS) out.push({ kind: 'town', x: t.x, z: t.z, name: t.name });
  for (const n of NPCS) if (n.chest) out.push({ kind: 'chest', x: n.chest[0], z: n.chest[1], name: 'Hearth chest' });
  for (const b of BUILDINGS) {
    if (b.type === 'shop') out.push({ kind: 'shop', x: b.x, z: b.z, name: b.name });
    if (b.type === 'dock') out.push({ kind: 'dock', x: b.x, z: b.z, name: 'Dock' });
  }
  for (const w of WAYSTONES) out.push({ kind: 'waystone', x: w.x, z: w.z, name: w.name + ' waystone' });
  for (const c of CAVE_MOUTHS) if (!c.inside) out.push({ kind: 'cave', x: c.x, z: c.z, name: c.name });
  for (const d of DEEPWAY) out.push({ kind: 'cart', x: d.x, z: d.z, name: d.name + ' deepway' });
  for (const c of COACHES) out.push({ kind: 'coach', x: c.x, z: c.z, name: 'Carriage: ' + c.name });
  for (const n of NPCS) if (n.errand && !n.patrol) out.push({ kind: 'camp', x: n.x, z: n.z, name: n.name });
  const givers = new Set(QUESTS.map((q) => q.start || q.steps?.[0]?.npc).filter(Boolean));
  for (const n of NPCS) if (givers.has(n.id)) out.push({ kind: 'quest', x: n.x, z: n.z + 3, name: n.name });
  for (const sp of SPAWNS) { const d = MONSTERS[sp.m]; if (d?.boss) out.push({ kind: 'boss', x: sp.x, z: sp.z, name: d.name }); }
  // What you can gather where, one small mark per patch (only when zoomed in).
  const RES_KIND = (k) => (k.startsWith('fish') ? 'fish' : ['berry', 'herb', 'flax', 'wheat', 'bog_lily'].includes(k) ? 'plant' : ['oak', 'pine', 'maple', 'willow', 'ironwood', 'emberbark'].includes(k) ? 'wood' : 'ore');
  for (const r of RESOURCES) out.push({ kind: RES_KIND(r.kind), x: r.x, z: r.z, name: r.kind.startsWith('fish') ? 'Fishing' : ((n) => n[0].toUpperCase() + n.slice(1))(r.kind.replace(/_/g, ' ')), fine: true });
  for (const st of STATIONS) if (st.kind === 'furnace' || st.kind === 'anvil') out.push({ kind: 'forge', x: st.x, z: st.z, name: st.kind === 'furnace' ? 'Furnace' : 'Anvil', fine: true });
  // Dangerous ground: one mark per pack of things that attack first.
  const seen = [];
  for (const sp of SPAWNS) { const d = MONSTERS[sp.m]; if (!d?.aggro || d.boss || seen.some((q) => Math.hypot(q.x - sp.x, q.z - sp.z) < 220)) continue; seen.push(sp); out.push({ kind: 'danger', x: sp.x, z: sp.z, name: d.name + 's', fine: true }); }
  for (const pl of PLACES) if (pl.kind !== 'town' && !TOWNS.some((t) => t.name === pl.name)) out.push({ kind: 'place', x: pl.x, z: pl.z, name: pl.name, place: pl.id });
  const order = { wood: -2, ore: -2, fish: -2, plant: -2, forge: -1, danger: -1, place: 0, camp: 0, coach: 1, cave: 0, dock: 0, cart: 0, shop: 1, waystone: 1, chest: 2, quest: 3, boss: 4, town: 5 };
  return out.sort((a, b) => order[a.kind] - order[b.kind]);
}

// Footpaths: a worn track from every camp, carriage post, landmark and town to the nearest road.
let _paths = null;
function mapPaths() {
  if (_paths) return _paths;
  _paths = [];
  const nearestRoad = (x, z) => { let bd = 1e9, b = null; for (const r of [...ROADS, ...SPURS]) for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1], [bx, bz] = r[i]; const dx = bx - ax, dz = bz - az; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = [px, pz]; } } return { d: bd, p: b }; };
  const link = (x, z, max) => { const n = nearestRoad(x, z); if (n.d < 14 || n.d > max) return; const mx = (x + n.p[0]) / 2 + (n.p[1] - z) * 0.12, mz = (z + n.p[1]) / 2 - (n.p[0] - x) * 0.12; _paths.push([[x, z], [mx, mz], n.p]); };
  for (const t of TOWNS) link(t.x, t.z, 600);
  for (const c of COACHES) link(c.x, c.z, 300);
  for (const n of NPCS) if (n.errand && !n.patrol) link(n.x, n.z, 320);
  for (const pl of PLACES) if (pl.kind !== 'town') link(pl.x, pl.z, 380);
  for (const c of CAVE_MOUTHS) if (!c.inside) link(c.x, c.z, 500);
  return _paths;
}

function mapIcon(c, kind, x, y, s) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = 1.6; c.strokeStyle = '#1a1612';
  const disc = (fill) => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, s * 0.72, 0, 7); c.fill(); c.stroke(); };
  if (kind === 'town') {
    c.fillStyle = '#f6efe0'; c.beginPath(); c.moveTo(-s * 0.6, s * 0.55); c.lineTo(-s * 0.6, -s * 0.05); c.lineTo(0, -s * 0.65); c.lineTo(s * 0.6, -s * 0.05); c.lineTo(s * 0.6, s * 0.55); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#6a4a2a'; c.fillRect(-s * 0.15, s * 0.1, s * 0.3, s * 0.45);
  } else if (kind === 'chest') {
    c.fillStyle = '#8a5a2e'; c.beginPath(); c.rect(-s * 0.65, -s * 0.35, s * 1.3, s * 0.85); c.fill(); c.stroke();
    c.fillStyle = '#e8b84a'; c.fillRect(-s * 0.65, -s * 0.08, s * 1.3, s * 0.16); c.fillStyle = '#ff9a3a'; c.fillRect(-s * 0.12, -s * 0.14, s * 0.24, s * 0.28);
  } else if (kind === 'shop') {
    disc('#e8c46a'); c.fillStyle = '#5a4214'; c.font = `700 ${Math.round(s * 0.95)}px -apple-system, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('c', 0, -s * 0.04);
  } else if (kind === 'dock') {
    disc('#d8ecf4'); c.strokeStyle = '#1d4a66'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, -s * 0.32, s * 0.12, 0, 7); c.moveTo(0, -s * 0.2); c.lineTo(0, s * 0.42); c.moveTo(-s * 0.25, -s * 0.05); c.lineTo(s * 0.25, -s * 0.05);
    c.moveTo(-s * 0.4, s * 0.12); c.quadraticCurveTo(-s * 0.3, s * 0.42, 0, s * 0.42); c.quadraticCurveTo(s * 0.3, s * 0.42, s * 0.4, s * 0.12); c.stroke();
  } else if (kind === 'quest') {
    disc('#2a2420'); c.fillStyle = '#ffd27a'; c.fillRect(-s * 0.1, -s * 0.45, s * 0.2, s * 0.55); c.beginPath(); c.arc(0, s * 0.32, s * 0.11, 0, 7); c.fill();
  } else if (kind === 'boss') {
    disc('#b8402e'); c.fillStyle = '#f6efe0'; c.beginPath(); c.arc(0, -s * 0.08, s * 0.36, 0, 7); c.fill(); c.fillRect(-s * 0.2, s * 0.12, s * 0.4, s * 0.25);
    c.fillStyle = '#b8402e'; c.beginPath(); c.arc(-s * 0.14, -s * 0.08, s * 0.1, 0, 7); c.arc(s * 0.14, -s * 0.08, s * 0.1, 0, 7); c.fill();
  } else if (kind === 'waystone') {
    c.fillStyle = '#8a857c'; c.beginPath(); c.moveTo(-s * 0.32, s * 0.7); c.lineTo(-s * 0.22, -s * 0.5); c.lineTo(0, -s * 0.8); c.lineTo(s * 0.22, -s * 0.5); c.lineTo(s * 0.32, s * 0.7); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#5ff0e0'; c.beginPath(); c.arc(0, -s * 0.1, s * 0.15, 0, 7); c.fill();
  } else if (kind === 'cave') {
    c.fillStyle = '#6a655d'; c.beginPath(); c.moveTo(-s * 0.75, s * 0.55); c.lineTo(-s * 0.35, -s * 0.55); c.lineTo(s * 0.35, -s * 0.55); c.lineTo(s * 0.75, s * 0.55); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#111'; c.beginPath(); c.moveTo(-s * 0.3, s * 0.55); c.arc(0, s * 0.1, s * 0.3, Math.PI, 0); c.lineTo(s * 0.3, s * 0.55); c.closePath(); c.fill();
  } else if (kind === 'cart') {
    disc('#3a3430'); c.fillStyle = '#c8955a'; c.fillRect(-s * 0.4, -s * 0.25, s * 0.8, s * 0.38); c.fillStyle = '#e8e2d6'; c.beginPath(); c.arc(-s * 0.22, s * 0.25, s * 0.12, 0, 7); c.arc(s * 0.22, s * 0.25, s * 0.12, 0, 7); c.fill();
  } else if (kind === 'coach') {
    disc('#f0e6d0'); c.strokeStyle = '#4a3420'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, s * 0.42, 0, 7);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; c.moveTo(-Math.cos(a) * s * 0.42, -Math.sin(a) * s * 0.42); c.lineTo(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42); } c.stroke();
  } else if (kind === 'camp') {
    c.fillStyle = '#c8b48a'; c.beginPath(); c.moveTo(0, -s * 0.6); c.lineTo(s * 0.65, s * 0.5); c.lineTo(-s * 0.65, s * 0.5); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#3a2a1a'; c.beginPath(); c.moveTo(0, -s * 0.05); c.lineTo(s * 0.18, s * 0.5); c.lineTo(-s * 0.18, s * 0.5); c.closePath(); c.fill();
  } else if (kind === 'wood') {
    c.fillStyle = '#2f7a3a'; c.beginPath(); c.moveTo(0, -s * 0.75); c.lineTo(s * 0.55, s * 0.3); c.lineTo(-s * 0.55, s * 0.3); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#6a4a2a'; c.fillRect(-s * 0.12, s * 0.3, s * 0.24, s * 0.35);
  } else if (kind === 'ore') {
    c.fillStyle = '#8f8a84'; c.beginPath(); c.moveTo(-s * 0.6, s * 0.45); c.lineTo(-s * 0.3, -s * 0.4); c.lineTo(s * 0.25, -s * 0.55); c.lineTo(s * 0.62, s * 0.45); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e8b84a'; c.fillRect(-s * 0.12, -s * 0.08, s * 0.26, s * 0.24);
  } else if (kind === 'fish') {
    c.fillStyle = '#7fc4e8'; c.beginPath(); c.ellipse(-s * 0.1, 0, s * 0.5, s * 0.3, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(s * 0.35, 0); c.lineTo(s * 0.72, -s * 0.3); c.lineTo(s * 0.72, s * 0.3); c.closePath(); c.fill(); c.stroke();
  } else if (kind === 'plant') {
    c.fillStyle = '#c8457a'; for (const [u, v] of [[-0.3, 0.1], [0.3, 0.1], [0, -0.3]]) { c.beginPath(); c.arc(u * s, v * s, s * 0.27, 0, 7); c.fill(); c.stroke(); }
  } else if (kind === 'forge') {
    c.fillStyle = '#4a4744'; c.beginPath(); c.moveTo(-s * 0.65, -s * 0.3); c.lineTo(s * 0.65, -s * 0.3); c.lineTo(s * 0.3, s * 0.05); c.lineTo(s * 0.4, s * 0.45); c.lineTo(-s * 0.4, s * 0.45); c.lineTo(-s * 0.3, s * 0.05); c.closePath(); c.fill(); c.stroke();
  } else if (kind === 'danger') {
    c.fillStyle = '#b8322a'; c.beginPath(); c.moveTo(0, -s * 0.7); c.lineTo(s * 0.7, s * 0.5); c.lineTo(-s * 0.7, s * 0.5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-s * 0.07, -s * 0.25, s * 0.14, s * 0.4); c.fillRect(-s * 0.07, s * 0.24, s * 0.14, s * 0.13);
  } else if (kind === 'place' || kind === 'unfound') {
    c.fillStyle = kind === 'place' ? '#ffd27a' : '#b9b2a4'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.34 : 0.78) * s; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
  } else if (kind === 'goal') {
    c.rotate(Math.PI / 4); c.fillStyle = '#ffc640'; c.lineWidth = 2; c.fillRect(-s * 0.5, -s * 0.5, s, s); c.strokeRect(-s * 0.5, -s * 0.5, s, s);
  } else if (kind === 'you') {
    c.fillStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -s * 0.85); c.lineTo(s * 0.62, s * 0.7); c.lineTo(0, s * 0.3); c.lineTo(-s * 0.62, s * 0.7); c.closePath(); c.fill(); c.stroke();
  }
  c.restore();
}

// Shaded relief: ground colour softened, high ground blends to plain stone, lit from the north west.
function paintRelief(N, H, C, step) {
  const R = Math.max(1, Math.round(64 / step));            // smoothing radius ~64 m
  const S = new Float32Array(N * N), tmp = new Float32Array(N * N);
  for (let j = 0; j < N; j++) { let a = 0; for (let i = -R; i <= R; i++) a += H[j * N + Math.max(0, Math.min(N - 1, i))]; for (let i = 0; i < N; i++) { tmp[j * N + i] = a / (2 * R + 1); a += H[j * N + Math.min(N - 1, i + R + 1)] - H[j * N + Math.max(0, i - R)]; } }
  for (let i = 0; i < N; i++) { let a = 0; for (let j = -R; j <= R; j++) a += tmp[Math.max(0, Math.min(N - 1, j)) * N + i]; for (let j = 0; j < N; j++) { S[j * N + i] = a / (2 * R + 1); a += tmp[Math.min(N - 1, j + R + 1) * N + i] - tmp[Math.max(0, j - R) * N + i]; } }
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(N, N);
  const d = Math.max(1, Math.round(2 * 32 / step));
  const at = (i, j) => S[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  const lit = 0.004 * (32 / (d * step / 2)) ;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, t = k * 4, y = H[k];
    let r = Math.pow(C[k * 3], 1 / 2.2), g = Math.pow(C[k * 3 + 1], 1 / 2.2), b = Math.pow(C[k * 3 + 2], 1 / 2.2);
    if (y < 0) { const w = Math.min(1, -y / 18); r = 0.28 - w * 0.1; g = 0.55 - w * 0.12; b = 0.62 - w * 0.08; }
    else { const m = Math.min(1, Math.max(0, (y - 150) / 90)); r = r * (1 - m) + 0.6 * m; g = g * (1 - m) + 0.58 * m; b = b * (1 - m) + 0.53 * m; }
    const shade = y < 0 ? 1 : Math.max(0.78, Math.min(1.18, 1 + (at(i - d, j - d) - at(i + d, j + d)) * lit));
    img.data[t] = Math.min(255, r * 255 * shade); img.data[t + 1] = Math.min(255, g * 255 * shade); img.data[t + 2] = Math.min(255, b * 255 * shade); img.data[t + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// Which choices are things you say out loud (the rest are actions, like opening a chest).
const spoken = (label) => /\s/.test(label) && !/^(Start "|Open my|Take the|Skip the|Buy |Sell |Ride to|Pay )/.test(label) && !/\d/.test(label);
// How a line is delivered, read from the line itself.
function moodOf(text) {
  const t = text || '';
  if (/\b(ha+|heh|ho ho|hee)\b/i.test(t)) return { nod: 0.07, rate: 15, fade: 0.5, tilt: 0.05 };
  if (/\b(sorry|alas|dead|lost|grave|afraid|mourn|died|gone)\b/i.test(t)) return { down: 0.14, turn: 0.05 };
  if (/\?\s*$/.test(t) || (t.match(/\?/g) || []).length > 1) return { tilt: 0.15, nod: 0.03, rate: 5 };
  if (/!/.test(t)) return { nod: 0.08, rate: 9, fade: 0.9 };
  if (/\b(no|not|never|cannot|can't|won't)\b/i.test(t)) return { turn: 0.12, nod: 0.02 };
  return { nod: 0.035, rate: 4, fade: 0.4, tilt: -0.03 };
}
