import { SKILLS, levelFor, xpFor, combatLevel } from '../data/skills.js';
import { item } from '../data/items.js';
import { SPAWN } from '../data/world.js';

export const CHEST_SIZES = [{ size: 40, cost: 0 }, { size: 80, cost: 2500 }, { size: 150, cost: 25000 }, { size: 300, cost: 150000 }, { size: 500, cost: 750000 }];

export const PACK_SIZE = 28;
export const SLOTS = ['head', 'weapon', 'body', 'shield', 'legs', 'hands', 'feet', 'ring', 'ammo'];
export const SAVE_KEY = 'lakebound-save-v1';

export function newSave(name = 'Wanderer') {
  const skills = {};
  for (const s of SKILLS) skills[s.id] = 0;
  skills.hitpoints = xpFor(10);
  const inv = Array(PACK_SIZE).fill(null);
  [['bronze_axe', 1], ['bronze_pickaxe', 1], ['net', 1], ['tinderbox', 1], ['bread', 2], ['coins', 25]].forEach(([id, n], i) => (inv[i] = { id, n }));
  return {
    v: 1, name, look: null,
    skills, inv, equip: {}, bank: {},
    hp: 10, pos: { ...SPAWN }, run: true, style: 'attack',
    quests: {}, kills: {}, flags: {}, playSeconds: 0, created: Date.now(), tut: 0,
  };
}

export class PlayerState {
  constructor(data, events) {
    this.d = data; this.events = events;
  }
  static load(events, key = SAVE_KEY) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.tut === undefined) d.tut = 'done';   // saves from before the training island
        const fresh = newSave();
        for (const k of Object.keys(fresh)) if (d[k] === undefined) d[k] = fresh[k];
        for (const s of SKILLS) if (d.skills[s.id] === undefined) d.skills[s.id] = 0;
        const ps = new PlayerState(d, events); ps.key = key; return ps;
      }
    } catch (e) { console.warn('save unreadable', e); }
    const ps = new PlayerState(newSave(), events); ps.key = key; return ps;
  }
  static fix(d) {
    if (d.tut === undefined) d.tut = 'done';
    const fresh = newSave();
    for (const k of Object.keys(fresh)) if (d[k] === undefined) d[k] = fresh[k];
    for (const s of SKILLS) if (d.skills[s.id] === undefined) d.skills[s.id] = 0;
    return d;
  }
  static peek(key) { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  save() { this.d.savedAt = Date.now(); localStorage.setItem(this.key || SAVE_KEY, JSON.stringify(this.d)); }
  reset() { localStorage.removeItem(this.key || SAVE_KEY); this.d = newSave(this.d.name); }

  level(s) { return levelFor(this.d.skills[s]); }
  levels() { const o = {}; for (const s of SKILLS) o[s.id] = this.level(s.id); return o; }
  get combat() { return combatLevel(this.levels()); }
  get maxHp() { return this.level('hitpoints'); }
  get totalLevel() { return SKILLS.reduce((a, s) => a + this.level(s.id), 0); }

  addXp(skill, amt) {
    const before = this.level(skill);
    this.d.skills[skill] = Math.min(200_000_000, this.d.skills[skill] + Math.round(amt));
    const after = this.level(skill);
    this.events.emit('xp', { skill, amt: Math.round(amt) });
    if (after > before) {
      if (skill === 'hitpoints') this.d.hp += after - before;
      this.events.emit('levelup', { skill, level: after });
    }
  }

  // Inventory
  count(id) {
    let n = 0;
    for (const s of this.d.inv) if (s && s.id === id) n += s.n;
    return n;
  }
  has(id, n = 1) { return this.count(id) >= n; }
  freeSlots() { return this.d.inv.filter((s) => !s).length; }
  canAdd(id, n = 1) {
    const it = item(id);
    if (it.stack) return this.d.inv.some((s) => s && s.id === id) || this.freeSlots() > 0;
    return this.freeSlots() >= n;
  }
  add(id, n = 1) {
    const it = item(id);
    if (!it) return 0;
    if (it.stack) {
      const s = this.d.inv.find((x) => x && x.id === id);
      if (s) { s.n += n; this.events.emit('inv'); return n; }
      const i = this.d.inv.indexOf(null);
      if (i < 0) return 0;
      this.d.inv[i] = { id, n }; this.events.emit('inv'); return n;
    }
    let added = 0;
    for (let k = 0; k < n; k++) {
      const i = this.d.inv.indexOf(null);
      if (i < 0) break;
      this.d.inv[i] = { id, n: 1 }; added++;
    }
    this.events.emit('inv');
    return added;
  }
  remove(id, n = 1) {
    let left = n;
    for (let i = this.d.inv.length - 1; i >= 0 && left > 0; i--) {
      const s = this.d.inv[i];
      if (!s || s.id !== id) continue;
      const take = Math.min(left, s.n);
      s.n -= take; left -= take;
      if (s.n <= 0) this.d.inv[i] = null;
    }
    this.events.emit('inv');
    return n - left;
  }
  removeSlot(i, n = 1) {
    const s = this.d.inv[i]; if (!s) return;
    s.n -= n; if (s.n <= 0) this.d.inv[i] = null;
    this.events.emit('inv');
  }

  // Gear
  meetsReq(id) {
    const req = item(id).req || {};
    for (const [s, l] of Object.entries(req)) if (this.level(s) < l) return [s, l];
    return null;
  }
  equipSlot(i) {
    const s = this.d.inv[i]; if (!s) return 'Nothing there.';
    const it = item(s.id); if (!it.equip) return "You can't wear that.";
    const miss = this.meetsReq(s.id);
    if (miss) return `You need level ${miss[1]} ${cap(miss[0])} to use that.`;
    const slot = it.equip.slot;
    const toFree = [];
    if (slot === 'shield' && this.d.equip.weapon && item(this.d.equip.weapon.id).equip.twoHanded) toFree.push('weapon');
    if (slot === 'weapon' && it.equip.twoHanded && this.d.equip.shield) toFree.push('shield');
    if (this.d.equip[slot]) toFree.push(slot);
    // Need room for the things coming off (minus the slot being freed).
    if (toFree.length > 1 + 0 && this.freeSlots() < toFree.length - 1) return 'Not enough room in your pack.';
    this.d.inv[i] = null;
    for (const f of toFree) { const cur = this.d.equip[f]; delete this.d.equip[f]; this.add(cur.id, cur.n); }
    this.d.equip[slot] = { id: s.id, n: s.n };
    this.events.emit('inv'); this.events.emit('equip');
    return null;
  }
  unequip(slot) {
    const cur = this.d.equip[slot]; if (!cur) return;
    if (!this.canAdd(cur.id, 1)) return 'Not enough room in your pack.';
    delete this.d.equip[slot];
    this.add(cur.id, cur.n);
    this.events.emit('equip');
    return null;
  }
  bonuses() {
    const b = { atk: 0, str: 0, def: 0, rng: 0, mag: 0 };
    for (const e of Object.values(this.d.equip)) {
      const q = item(e.id).equip || {};
      b.atk += q.atk || 0; b.str += q.str || 0; b.def += q.def || 0; b.rng += q.rng || 0; b.mag += q.mag || 0;
    }
    return b;
  }
  // Best tool you have (pack or hand) for a skill: returns tier power or 0.
  toolPower(kind) {
    let best = 0;
    const consider = (id) => { const t = item(id)?.tool; if (t && t[kind] && !this.meetsReq(id)) best = Math.max(best, t[kind]); };
    for (const s of this.d.inv) if (s) consider(s.id);
    if (this.d.equip.weapon) consider(this.d.equip.weapon.id);
    return best;
  }
  hasTool(id) { return this.has(id) || this.d.equip.weapon?.id === id; }

  // Hearth chest: one store shared by every inn's chest. Holds a set number of
  // different items; innkeepers make it bigger for coins.
  chestSize() { return (this.d.chestSize || CHEST_SIZES[0].size) + (this.d.quests?.cartographer === 'done' ? 60 : 0); }
  chestUpgrade() { return CHEST_SIZES.find((c) => c.size > (this.d.chestSize || CHEST_SIZES[0].size)) || null; }
  buyChestUpgrade() {
    const up = this.chestUpgrade(); if (!up) return 'Your chest is as big as they come.';
    if (this.count('coins') < up.cost) return `That will be ${up.cost.toLocaleString()} coins, and you have ${this.count('coins').toLocaleString()}.`;
    this.remove('coins', up.cost); this.d.chestSize = up.size; this.events.emit('bank'); return null;
  }
  deposit(i, all = false) {
    const s = this.d.inv[i]; if (!s) return;
    if (!this.d.bank[s.id] && Object.keys(this.d.bank).length >= this.chestSize()) return 'Your hearth chest is full. An innkeeper can make it bigger.';
    const n = all ? this.count(s.id) : s.n;
    this.remove(s.id, n);
    this.d.bank[s.id] = (this.d.bank[s.id] || 0) + n;
    this.events.emit('bank');
  }
  depositAll() {
    let err = null;
    for (let i = 0; i < this.d.inv.length; i++) if (this.d.inv[i]) err = this.deposit(i, true) || err;
    return err;
  }
  withdraw(id, n = 1) {
    const have = this.d.bank[id] || 0;
    n = Math.min(n, have);
    const it = item(id);
    if (!it.stack) n = Math.min(n, this.freeSlots());
    else if (!this.canAdd(id)) n = 0;
    if (n <= 0) return 'Your pack is full.';
    this.add(id, n);
    this.d.bank[id] = have - n;
    if (!this.d.bank[id]) delete this.d.bank[id];
    this.events.emit('bank');
    return null;
  }
}

export function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

export class Events {
  constructor() { this.h = {}; }
  on(e, f) { (this.h[e] ||= []).push(f); return () => (this.h[e] = this.h[e].filter((x) => x !== f)); }
  emit(e, d) { for (const f of this.h[e] || []) f(d); }
}
