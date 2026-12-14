import * as THREE from 'three';
import { GAME_NAME } from '../config.js';
import { item, ITEMS, SPELLS } from '../data/items.js';
import { SKILLS, xpFor, levelFor, MAX_LEVEL } from '../data/skills.js';
import { guideFor, HOW } from '../data/guide.js';
import { QUESTS, QUEST, DIFF } from '../data/quests.js';
import { TOWNS, SHOPS } from '../data/world.js';
import { REGIONS, ROADS } from '../world/heightfield.js';
import { itemIcon } from '../game/models.js';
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
    this.top = h('div', { class: 'top-left' }, this.hp, this.runBtn);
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
    const fog = this.stage.scene.fog; this.stage.scene.fog = null;
    const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const refl = g.water.reflectionEnabled; g.water.reflectionEnabled = false;
    const prevT = r.getRenderTarget();
    r.setRenderTarget(rt); r.render(this.stage.scene, cam); r.readRenderTargetPixels(rt, 0, 0, 192, 192, buf); r.setRenderTarget(prevT);
    this.stage.scene.fog = fog; r.shadowMap.autoUpdate = sh; g.water.reflectionEnabled = refl;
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
      else if (e.kind === 'monster' && !e.dead) dot(e.x, e.z, '#e05040', 2.5);
    }
    for (const gi of g.groundItems) dot(gi.x, gi.z, '#ff4fd8', 2);
    for (const o of g.net?.others?.values?.() || []) dot(o.x, o.z, '#ffffff', 3.5);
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
    ({ pack: () => this.renderPack(), skills: () => this.renderSkills(), gear: () => this.renderGear(), quests: () => this.renderQuests(), map: () => this.renderMap(), menu: () => this.renderMenu() })[id]();
  }
  closePanel() { this.tab = null; this.panel.classList.add('hidden'); for (const b of this.tabs.children) b.classList.remove('on'); }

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
    if (it.equip) o.push({ label: `Wear ${it.name}`, run: () => { const err = p.equipSlot(i); if (err) this.message(err); } });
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
    for (const qq of QUESTS) {
      const d = q.describe(qq);
      const row = h('button', { class: 'quest-row ' + d.st, onclick: () => this.dialog({ name: qq.name, lines: [`${DIFF[qq.diff]} quest in ${qq.region}.`, d.text + (d.progress ? ` (${d.progress})` : ''), ...(d.miss?.length ? ['You still need: ' + d.miss.join(', ') + '.'] : []), this.rewardText(qq)] }) },
        h('span', { class: 'q-name' }, qq.name), h('span', { class: 'q-diff' }, DIFF[qq.diff]));
      list.append(row);
    }
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Quests'), h('span', { class: 'muted' }, `${q.doneCount()} of ${QUESTS.length} done`)), list);
  }

  buildMapImage() {
    const far = this.game.streamer.far.geometry;
    const N = 257; const col = far.attributes.color; const pos = far.attributes.position;
    const cv = h('canvas', { width: N, height: N });
    const ctx = cv.getContext('2d'); const img = ctx.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, t = k * 4;
      const y = pos.getY(k);
      let r = col.getX(k), g2 = col.getY(k), b = col.getZ(k);
      if (y < 0) { r = 0.16; g2 = 0.45; b = 0.52; }
      const shade = 0.9 + Math.max(-0.25, Math.min(0.25, (y - (pos.getY(Math.max(0, k - N - 1)) || y)) * 0.01));
      img.data[t] = Math.min(255, Math.pow(r, 1 / 2.2) * 255 * shade); img.data[t + 1] = Math.min(255, Math.pow(g2, 1 / 2.2) * 255 * shade); img.data[t + 2] = Math.min(255, Math.pow(b, 1 / 2.2) * 255 * shade); img.data[t + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.mapImage = cv;
  }
  renderMap() {
    this.panel.innerHTML = '';
    const S = 512;
    const cv = h('canvas', { class: 'worldmap', width: S, height: S });
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.mapImage, 0, 0, S, S);
    const to = (x, z) => [(x + 4096) / 8192 * S, (z + 4096) / 8192 * S];
    ctx.strokeStyle = 'rgba(214,190,140,0.9)'; ctx.lineWidth = 2;
    for (const r of ROADS) { ctx.beginPath(); r.forEach(([x, z], i) => { const [u, v] = to(x, z); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.stroke(); }
    ctx.font = '600 12px -apple-system, system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const t of TOWNS) { const [u, v] = to(t.x, t.z); ctx.fillStyle = '#f6efe0'; ctx.beginPath(); ctx.arc(u, v, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(t.name, u + 1, v - 7); ctx.fillStyle = '#fff'; ctx.fillText(t.name, u, v - 8); }
    ctx.font = '500 11px -apple-system, system-ui, sans-serif';
    for (const r of REGIONS) { const [u, v] = to(r.x, r.z + r.r0 * 0.55); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(`${r.name} (${r.level})`, u, v); }
    const [pu, pv] = to(this.game.pos.x, this.game.pos.z);
    ctx.fillStyle = '#ffde59'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pu, pv, 5, 0, 7); ctx.fill(); ctx.stroke();
    this.panel.append(h('div', { class: 'panel-head' }, h('span', {}, 'Map'), h('span', { class: 'muted' }, 'Yellow dot is you')), cv);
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
        h('button', { class: 'row', onclick: () => { p.d.flags.autoRetaliate = p.d.flags.autoRetaliate === false; this.renderMenu(); } }, h('span', {}, 'Fight back when attacked'), h('span', { class: 'muted' }, p.d.flags.autoRetaliate === false ? 'Off' : 'On')),
        h('button', { class: 'row', onclick: () => { const q = this.stage.quality === 'high' ? 'balanced' : 'high'; localStorage.setItem('lakebound-quality', q); location.reload(); } }, h('span', {}, 'Graphics'), h('span', { class: 'muted' }, this.stage.quality === 'high' ? 'Best looking' : 'Longer battery')),
        h('button', { class: 'row', onclick: () => { g.save(); this.message('Saved.'); } }, h('span', {}, 'Save now'), h('span', { class: 'muted' }, `Played ${hours}h ${mins}m`)),
        h('button', { class: 'row danger', onclick: () => this.confirm('Start over from scratch? Your character and items will be gone.', () => { p.reset(); location.reload(); }) }, h('span', {}, 'Start a new character')),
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
    this.tutBox.append(
      h('div', { class: 'tut-head' }, h('span', { class: 'tut-title' }, st.title), h('span', { class: 'tut-n' }, `${st.n} of ${st.of}`)),
      h('div', { class: 'tut-text' }, st.text));
    this.tutBox.className = 'tut';
  }
  fade(mid) {
    const f = h('div', { class: 'fade-black' });
    document.body.append(f);
    requestAnimationFrame(() => f.classList.add('on'));
    setTimeout(() => { mid(); f.classList.remove('on'); setTimeout(() => f.remove(), 700); }, 750);
  }

  // ----- Dialogs and menus -----
  dialog({ name, lines, choices = null, onClose = null }) {
    let i = 0;
    const show = () => {
      this.modal.innerHTML = '';
      const last = i >= lines.length - 1;
      const box = h('div', { class: 'dialog' }, h('div', { class: 'd-name' }, name), h('div', { class: 'd-text' }, lines[i] || ''));
      const btns = h('div', { class: 'd-btns' });
      if (!last) btns.append(h('button', { class: 'btn', onclick: () => { i++; show(); } }, 'Continue'));
      else if (choices) for (const c of choices) btns.append(h('button', { class: 'btn', onclick: () => { this.closeModal(); c.run(); } }, c.label));
      else btns.append(h('button', { class: 'btn', onclick: () => { this.closeModal(); onClose?.(); } }, 'Close'));
      box.append(btns);
      this.modal.append(box);
      this.modal.className = 'modal dialog-wrap';
    };
    show();
  }
  confirm(text, yes) { this.dialog({ name: 'Are you sure?', lines: [text], choices: [{ label: 'Yes', run: yes }, { label: 'No', run: () => {} }] }); }
  closeModal() { this.modal.className = 'modal hidden'; this.modal.innerHTML = ''; this.bankOpen = false; this.shopOpen = null; }

  contextMenu(x, y, opts) {
    this.menu.innerHTML = '';
    for (const o of opts) this.menu.append(h('button', { class: 'ctx-row', onclick: () => { this.menu.classList.add('hidden'); o.run(); } }, o.label));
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
    for (const id of [...shop.stock, ...extra]) {
      const cell = h('button', { class: 'cell', onclick: () => this.buy(id) }, this.icon(id, 1), h('span', { class: 'price' }, fmt(this.price(id))));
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
    p.remove('coins', cost); p.add(id, item(id).stack ? (id === 'bait' || id === 'feathers' || id === 'thread' ? 20 : 1) : 1);
    this.renderShop();
  }
  sell(i) {
    const p = this.game.player, s = p.d.inv[i]; if (!s || s.id === 'coins') return;
    const it = item(s.id); if (it.quest) return this.message("You can't sell that.");
    const each = Math.max(1, Math.floor(it.value * 0.4));
    const n = it.stack ? s.n : 1;
    p.removeSlot(i, n); p.add('coins', each * n);
    this.message(`Sold for ${each * n} coins.`);
    this.renderShop();
  }
}
