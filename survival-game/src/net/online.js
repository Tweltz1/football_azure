import * as THREE from 'three';
import { supabase } from './account.js';
import { cleanChat } from './chatfilter.js';
import { Character } from '../game/character.js';
import { heldModel, WALK, RUN } from '../game/game.js';
import { item } from '../data/items.js';
import { SHOPS } from '../data/world.js';

// Online play: worlds, other players, chat, friends and trading.
//
// Every signed-in player joins the lobby channel (who is online, and in which world) and one world
// channel (hr-w1 to hr-w4). On the world channel each player shares who they are (name, look, gear)
// and broadcasts small messages:
//   go   a new walk: the path's corners, so others walk the same route at the same speed
//   at   where you stand and what you are doing, when that changes and every few seconds
//   say  a chat line, for people nearby or the whole world
//   tr   trading between two players
// A walk costs one message however long it is, which keeps the free plan's message allowance
// (2 million a month, shared with other apps) far away.

export const WORLDS = [1, 2, 3, 4];
export const WORLD_CAP = 60;
const NEAR = 40;          // chat "nearby" reach, metres
const SHOW = 140;         // other players further away than this are hidden
const BEAT = 5;           // seconds between "at" messages while standing still
const MUTED_KEY = 'hr-muted';

// ----- Links: Supabase Realtime, or a stand-in on this device for tests (?net=local) -----
class SupaLink {
  constructor(topic, key) {
    this.ch = supabase.channel(topic, { config: { private: true, broadcast: { self: false }, presence: { key } } });
  }
  on(event, fn) { this.ch.on('broadcast', { event }, ({ payload }) => fn(payload)); }
  onPresence(fn) { this.ch.on('presence', { event: 'sync' }, () => fn(this.ch.presenceState())); }
  async open(meta) {
    await supabase.realtime.setAuth();
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('timed out')), 12000);
      this.ch.subscribe((s, err) => {
        if (s === 'SUBSCRIBED') { clearTimeout(t); res(); }
        else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { clearTimeout(t); rej(err || new Error(s)); }
      });
    });
    if (meta) await this.ch.track(meta);
  }
  track(meta) { return this.ch.track(meta); }
  send(event, payload) { this.ch.send({ type: 'broadcast', event, payload }); }
  close() { supabase.removeChannel(this.ch); }
}

class LocalLink {
  constructor(topic, key) {
    this.bc = new BroadcastChannel('hrnet-' + topic); this.key = key; this.ev = {}; this.peers = new Map(); this.meta = null;
    this.bc.onmessage = ({ data: m }) => {
      if (m.t === 'b') this.ev[m.event]?.(m.payload);
      else if (m.t === 'pres') { const had = this.peers.has(m.key); this.peers.set(m.key, { meta: m.meta, seen: Date.now() }); if (!had && this.meta) this.#say(); this.#sync(); }
      else if (m.t === 'bye') { this.peers.delete(m.key); this.#sync(); }
    };
  }
  on(event, fn) { this.ev[event] = fn; }
  onPresence(fn) { this.presFn = fn; }
  #say() { this.bc.postMessage({ t: 'pres', key: this.key, meta: this.meta }); }
  #sync() {
    const now = Date.now(), st = {};
    for (const [k, p] of this.peers) if (now - p.seen > 7000) this.peers.delete(k); else st[k] = [p.meta];
    if (this.meta) st[this.key] = [this.meta];
    this.presFn?.(st);
  }
  async open(meta) { if (meta) this.track(meta); this.timer = setInterval(() => { if (this.meta) this.#say(); this.#sync(); }, 2000); }
  track(meta) { this.meta = meta; this.#say(); this.#sync(); }
  send(event, payload) { this.bc.postMessage({ t: 'b', event, payload }); }
  close() { this.bc.postMessage({ t: 'bye', key: this.key }); clearInterval(this.timer); this.bc.close(); }
}

const r1 = (v) => Math.round(v * 10) / 10;
const sameItems = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export class Online {
  constructor(game, account, { local = false } = {}) {
    this.game = game; this.ui = game.ui;
    this.local = local;
    this.key = local ? (sessionStorage.hrKey ||= 'p' + Math.random().toString(36).slice(2, 10)) : account.user.id;
    this.world = 0;
    this.status = 'connecting';
    this.others = new Map();      // key -> remote player
    this.lobbyState = {};
    this.muted = new Set(JSON.parse(localStorage.getItem(MUTED_KEY) || '[]'));
    this.said = [];               // your recent chat times, for the rate limit
    this.trade = null;
    this.sent = { t: 0, beat: 0, path: null, s: '', x: 0, z: 0 };
    this.v = new THREE.Vector3();
    this.layer = document.createElement('div'); this.layer.className = 'names';
    (document.getElementById('ui') || document.body).append(this.layer);
    game.net = this;
    this.ui.onlineReady?.();
  }

  link(topic) { return this.local ? new LocalLink(topic, this.key) : new SupaLink(topic, this.key); }
  get name() { return this.game.player.d.name || 'Adventurer'; }
  me() { const g = this.game; return { name: this.name, look: g.player.d.look || {}, gear: g.gear || {}, tool: g.heldId || null }; }

  async start() {
    try {
      this.lobby = this.link('hr-lobby');
      this.lobby.onPresence((st) => { this.lobbyState = st; this.ui.onlineChanged?.(); });
      await this.lobby.open({ name: this.name, world: 0 });
      // Give the lobby a moment to fill in, then go back to your last world, or the quietest one.
      await new Promise((r) => setTimeout(r, this.local ? 300 : 1200));
      const last = +localStorage.getItem('hr-world');
      const counts = this.counts();
      const w = WORLDS.includes(last) && counts[last] < WORLD_CAP ? last : WORLDS.filter((x) => counts[x] < WORLD_CAP).sort((a, b) => counts[b] - counts[a] || a - b)[0];
      if (!w) { this.status = 'full'; this.ui.message('Every world is full right now. Try again in a little while.'); return; }
      await this.join(w, true);
    } catch (e) {
      console.warn('online', e);
      this.status = 'offline';
      this.ui.onlineChanged?.();
    }
  }

  // Players per world, from the lobby.
  counts() {
    const c = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const [k, metas] of Object.entries(this.lobbyState)) { const w = metas[0]?.world; if (c[w] !== undefined && k !== this.key) c[w]++; }
    if (this.world) c[this.world]++;
    return c;
  }
  whereIs(name) {
    const n = name.toLowerCase();
    for (const [k, metas] of Object.entries(this.lobbyState)) if (k !== this.key && metas[0]?.name?.toLowerCase() === n) return metas[0].world || 0;
    return null;
  }
  openWorlds() { this.ui.worldsSheet(); }
  openFriends() { this.ui.friendsSheet(); }
  worldLabel() { return this.status === 'offline' ? 'Offline' : this.world ? `World ${this.world}` : 'Joining'; }

  async join(w, first = false) {
    if (w === this.world) return;
    this.endTrade('You left the world.');
    if (this.ch) { this.ch.close(); this.ch = null; }
    for (const k of [...this.others.keys()]) this.drop(k);
    this.world = w;
    const ch = this.link('hr-w' + w);
    ch.onPresence((st) => this.presence(st));
    ch.on('go', (m) => this.onGo(m));
    ch.on('at', (m) => this.onAt(m));
    ch.on('say', (m) => this.onSay(m));
    ch.on('tr', (m) => this.onTrade(m));
    ch.on('nd', (m) => this.onNode(m));
    ch.on('mh', (m) => this.onMonster(m));
    ch.on('hi', (m) => this.onHi(m));
    ch.on('st', (m) => this.onState(m));
    ch.on('sk', (m) => { const shop = SHOPS[m.s]; if (shop && m.k !== this.key) this.game.setStockOf(shop, m.i, m.n, true); });
    this.ch = ch;
    this.freshWorld();
    try { await ch.open(this.me()); }
    catch (e) { this.status = 'offline'; this.world = 0; this.ch = null; this.ui.onlineChanged?.(); throw e; }
    this.status = 'on';
    localStorage.setItem('hr-world', String(w));
    this.lobby?.track({ name: this.name, world: w });
    this.sent.path = null; this.sent.beat = BEAT; // say where you are straight away
    // Ask someone already here how the world stands: felled trees, empty rocks, hurt or dead monsters.
    setTimeout(() => this.ch?.send('hi', { k: this.key }), this.local ? 200 : 900);
    this.ui.message(first ? `You're playing online in world ${w}.` : `You moved to world ${w}.`, 'good');
    this.ui.onlineChanged?.();
  }

  // ----- The shared world -----
  // Everyone in a world sees the same felled trees, emptied rocks and fishing spots, and the same
  // monsters: hurt them together, and a kill or respawn happens for everyone. Times travel as
  // "seconds left", so phones with different clocks still agree.
  nodeKey(e) { return `${Math.round(e.x * 10)},${Math.round(e.z * 10)}`; }
  monKey(m) { return `${m.id}@${Math.round(m.home.x)},${Math.round(m.home.z)}`; }
  freshWorld() {
    // A new world starts as it stands for the people in it, so clear what this phone remembers.
    const E = this.game.entities;
    for (const e of E.list) if (e.kind === 'node' && e.depleted > 0) e.depleted = 1e-3;
    if (E.wild) for (const e of E.wild.values()) if (e.depleted > 0) e.depleted = 1e-3;
    for (const m of E.monsters) { if (m.dead > 0) m.dead = 1e-3; else m.hp = m.def.hp; m.foe = null; }
    this.game.stock = null;
  }
  stockChanged(s, i, n) { if (this.ch && this.status === 'on') this.ch.send('sk', { k: this.key, s, i, n }); }
  // You emptied a node: tell the world.
  nodeGone(e) {
    if (!this.ch || this.status !== 'on') return;
    this.ch.send('nd', { k: this.key, x: r1(e.x), z: r1(e.z), t: Math.round(e.depleted) });
  }
  #findNode(x, z) {
    const E = this.game.entities, key = `${Math.round(x * 10)},${Math.round(z * 10)}`;
    const e = E.list.find((o) => o.kind === 'node' && Math.abs(o.x - x) < 0.3 && Math.abs(o.z - z) < 0.3) || E.wild?.get(key);
    if (e) return e;
    // A forest tree nobody has tapped on this phone yet: find it among the trees loaded nearby.
    for (const c of this.game.streamer?.chunks?.values() || []) for (const f of c.flora || []) {
      const i = f.list?.findIndex((t) => Math.abs(t[0] - x) < 0.15 && Math.abs(t[2] - z) < 0.15);
      if (i >= 0 && this.game.wildKind?.(f)) { const [res, name] = this.game.wildKind(f); return E.wildTree(f, i, res, f.list[i][0], f.list[i][1], f.list[i][2], name); }
    }
    return null;
  }
  onNode(m) {
    const e = this.#findNode(m.x, m.z); if (!e) return;
    if (e.depleted > 0) { e.depleted = Math.max(e.depleted, m.t); return; }
    this.game.entities.deplete(e, true); e.depleted = m.t;
    // Someone else took the last of it from under you.
    if (this.game.activity?.ent === e) this.game.stopAll?.();
  }
  // You hit a monster (or finished it).
  monsterHit(m) {
    if (!this.ch || this.status !== 'on') return;
    this.ch.send('mh', { k: this.key, m: this.monKey(m), hp: Math.max(0, m.hp), x: r1(this.game.pos.x), z: r1(this.game.pos.z), mx: r1(m.x), mz: r1(m.z) });
  }
  #findMonster(key) { return this.game.entities.monsters.find((o) => this.monKey(o) === key); }
  onMonster(d) {
    const m = this.#findMonster(d.m); if (!m || m.dead) return;
    m.hp = Math.min(m.hp, d.hp);
    if (Math.hypot(m.x - d.mx, m.z - d.mz) > 3) { m.x = d.mx; m.z = d.mz; }
    const o = this.others.get(d.k);
    if (m.hp <= 0) { m.dead = m.def.respawn; m.state = 'dead'; m.target = null; m.foe = null; if (this.game.combat?.m === m) { this.game.combat = null; this.game.me.state = 'idle'; this.ui.message(`${o?.name || 'Someone'} finished the ${m.def.name.toLowerCase()}.`); } return; }
    // It turns on whoever hit it (unless it is already after you).
    if (o && m.target !== this.game) m.foe = { k: d.k, until: performance.now() + 8000 };
  }
  // Where a monster's remote foe stands, if it still has one.
  foeOf(m) {
    if (!m.foe) return null;
    const o = this.others.get(m.foe.k);
    if (!o || performance.now() > m.foe.until) { m.foe = null; return null; }
    return o.ch.root.position;
  }
  onHi(d) {
    if (d.k === this.key || !this.ch) return;
    // The longest-standing player answers (lowest key among those already here), so the newcomer gets one reply.
    const here = [this.key, ...this.others.keys()].filter((k) => k !== d.k).sort();
    if (here[0] !== this.key) return;
    const E = this.game.entities, n = [], mo = [];
    for (const e of E.list) if (e.kind === 'node' && e.depleted > 1) n.push([r1(e.x), r1(e.z), Math.round(e.depleted)]);
    if (E.wild) for (const e of E.wild.values()) if (e.depleted > 1) n.push([r1(e.x), r1(e.z), Math.round(e.depleted)]);
    for (const m of E.monsters) if (m.dead > 1) mo.push([this.monKey(m), 0, Math.round(m.dead)]); else if (m.hp < m.def.hp) mo.push([this.monKey(m), m.hp, 0]);
    this.ch.send('st', { k: this.key, to: d.k, n: n.slice(0, 400), m: mo.slice(0, 300), stock: this.game.stockState?.() || null });
  }
  onState(d) {
    if (d.to !== this.key) return;
    for (const [x, z, t] of d.n || []) this.onNode({ x, z, t });
    for (const [key, hp, dead] of d.m || []) {
      const m = this.#findMonster(key); if (!m) continue;
      if (dead) { m.dead = dead; m.state = 'dead'; m.hp = 0; m.obj.visible = false; } else m.hp = Math.min(m.hp, hp);
    }
    if (d.stock) this.game.setStock?.(d.stock);
  }

  // Your look, gear or held tool changed: tell the world (at most once a second).
  dressed() {
    if (!this.ch || this.dressT) return;
    this.dressT = setTimeout(() => { this.dressT = null; this.ch?.track(this.me()); }, 1000);
  }

  // ----- Other players -----
  presence(st) {
    const live = new Set();
    for (const [k, metas] of Object.entries(st)) {
      if (k === this.key) continue;
      const m = metas[metas.length - 1]; if (!m) continue;
      live.add(k);
      let o = this.others.get(k);
      if (!o) {
        o = this.add(k, m);
        this.sent.beat = BEAT - 0.3; // let the newcomer know where you are
        if (this.isFriend(m.name)) this.ui.message(`${m.name} is here.`, 'good');
      } else this.dress(o, m);
    }
    for (const k of [...this.others.keys()]) if (!live.has(k)) this.drop(k);
    this.ui.onlineChanged?.();
  }

  add(key, m) {
    const ch = new Character(m.look || {});
    ch.root.visible = false;
    this.game.stage.scene.add(ch.root);
    const tag = document.createElement('div'); tag.className = 'pname';
    const o = { key, name: m.name || 'Adventurer', ch, tag, x: 0, z: 0, placed: false, path: [], run: false, s: 'idle', r: 0, said: [], bubble: null, bubbleT: 0 };
    tag.textContent = o.name;
    this.layer.append(tag);
    this.others.set(key, o);
    this.dress(o, m, true);
    return o;
  }
  dress(o, m, first = false) {
    o.name = m.name || o.name; o.tag.firstChild && (o.tag.firstChild.textContent = o.name);
    const lk = JSON.stringify(m.look || {}), gk = JSON.stringify(m.gear || {});
    if (!first && lk !== o.lk) o.ch.setLook(m.look || {});
    if (gk !== o.gk) o.ch.setGear(m.gear || {});
    if ((m.tool || null) !== o.tool) {
      o.tool = m.tool || null;
      if (o.tool && item(o.tool)) o.ch.setTool(...heldModel(o.tool)); else o.ch.setTool(null);
    }
    o.lk = lk; o.gk = gk;
  }
  drop(key) {
    const o = this.others.get(key); if (!o) return;
    this.game.stage.scene.remove(o.ch.root);
    o.tag.remove(); o.bubble?.remove();
    this.others.delete(key);
    if (this.trade?.with === key) this.endTrade(`${o.name} left.`);
  }

  onGo(m) {
    const o = this.others.get(m.k); if (!o) return;
    if (!o.placed || Math.hypot(o.x - m.x, o.z - m.z) > 6) { o.x = m.x; o.z = m.z; o.placed = true; }
    o.path = (m.p || []).map(([x, z]) => ({ x, z })); o.run = !!m.run;
  }
  onAt(m) {
    const o = this.others.get(m.k); if (!o) return;
    const far = Math.hypot(o.x - m.x, o.z - m.z);
    if (!o.placed || far > 6 || (!o.path.length && far > 0.4)) {
      if (!o.placed || far > 6) { o.x = m.x; o.z = m.z; o.path = []; }
      else o.path = [{ x: m.x, z: m.z }];
      o.placed = true;
    }
    o.s = m.s || 'idle'; o.r = m.r || 0;
  }

  update(dt) {
    const g = this.game;
    if (this.ch && this.status === 'on') this.#send(dt);
    const cam = g.stage.camera, W = innerWidth, H = innerHeight;
    for (const o of this.others.values()) {
      // Walk the path the other player sent, at their walking or running pace.
      let moving = false;
      if (o.path.length) {
        let left = (o.run ? RUN : WALK) * dt;
        while (left > 0 && o.path.length) {
          const n = o.path[0], dx = n.x - o.x, dz = n.z - o.z, d = Math.hypot(dx, dz);
          if (d <= left) { o.x = n.x; o.z = n.z; left -= d; o.path.shift(); }
          else { o.x += dx / d * left; o.z += dz / d * left; left = 0; o.r = Math.atan2(dx, dz); }
          moving = true;
        }
      }
      const near = o.placed && Math.hypot(o.x - g.pos.x, o.z - g.pos.z) < SHOW;
      o.ch.root.visible = near;
      if (!near) { o.tag.style.display = 'none'; if (o.bubble) o.bubble.style.display = 'none'; continue; }
      const y = g.standAt(o.x, o.z);
      o.ch.root.position.set(o.x, y, o.z);
      let a = o.ch.root.rotation.y, d = o.r - a; d = Math.atan2(Math.sin(d), Math.cos(d));
      o.ch.root.rotation.y = a + d * Math.min(1, dt * 12);
      o.ch.state = moving ? (o.run ? 'run' : 'walk') : o.s === 'walk' || o.s === 'run' ? 'idle' : o.s;
      o.ch.moveSpeed = o.run ? RUN : WALK;
      o.ch.update(dt);
      // Name over the head, and what they last said above that.
      this.v.set(o.x, y + 2.15, o.z).project(cam);
      const on = this.v.z < 1 && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1;
      const sx = (this.v.x * 0.5 + 0.5) * W, sy = (-this.v.y * 0.5 + 0.5) * H;
      o.tag.style.display = on ? 'block' : 'none';
      if (on) o.tag.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
      if (o.bubble) {
        o.bubbleT -= dt;
        if (o.bubbleT <= 0) { o.bubble.remove(); o.bubble = null; }
        else { o.bubble.style.display = on ? 'block' : 'none'; if (on) o.bubble.style.transform = `translate(${sx}px, ${sy - 20}px) translate(-50%, -100%)`; }
      }
    }
  }

  #send(dt) {
    const g = this.game, S = this.sent;
    S.t += dt; S.beat += dt;
    if (!this.others.size) return; // nobody to tell
    const p = g.path;
    // A new walk: send its corners once.
    if (p.length && p !== S.path) {
      S.path = p; S.s = 'walk';
      this.ch.send('go', { k: this.key, x: r1(g.pos.x), z: r1(g.pos.z), run: !!g.player.d.run, p: p.slice(0, 80).map((n) => [r1(n.x), r1(n.z)]) });
      S.x = g.pos.x; S.z = g.pos.z; S.beat = 0;
      return;
    }
    if (!p.length) S.path = null;
    const s = g.me.state, jumped = Math.hypot(g.pos.x - S.x, g.pos.z - S.z) > 8 && !p.length;
    if ((s !== S.s && S.t > 0.3) || jumped || S.beat >= BEAT) {
      this.ch.send('at', { k: this.key, x: r1(g.pos.x), z: r1(g.pos.z), r: r1(g.me.root.rotation.y), s });
      S.s = s; S.t = 0; S.beat = 0; S.x = g.pos.x; S.z = g.pos.z;
    }
  }

  // A tap near another player's body on screen picks them.
  pickPlayer(sx, sy) {
    let best = null, bd = 34;
    const cam = this.game.stage.camera;
    for (const o of this.others.values()) {
      if (!o.ch.root.visible) continue;
      for (const hgt of [0.5, 1.1, 1.6]) {
        this.v.set(o.x, o.ch.root.position.y + hgt, o.z).project(cam);
        if (this.v.z > 1) continue;
        const d = Math.hypot((this.v.x * 0.5 + 0.5) * innerWidth - sx, (-this.v.y * 0.5 + 0.5) * innerHeight - sy);
        if (d < bd) { bd = d; best = o; }
      }
    }
    return best;
  }
  optionsFor(o) {
    const muted = this.muted.has(o.name.toLowerCase());
    return [
      { label: `Trade with ${o.name}`, run: () => this.askTrade(o) },
      this.isFriend(o.name) ? null : { label: `Add ${o.name} as a friend`, run: () => this.addFriend(o.name) },
      { label: muted ? `Unmute ${o.name}` : `Mute ${o.name}`, run: () => this.mute(o.name, !muted) },
      { label: `Report ${o.name}`, run: () => this.report(o) },
    ].filter(Boolean);
  }

  // ----- Chat -----
  say(text, all = false) {
    if (!this.ch || this.status !== 'on') return 'Not connected.';
    const t = cleanChat(text);
    if (!t) return null;
    const now = Date.now();
    this.said = this.said.filter((x) => now - x < 20000);
    if (this.said.length >= 6 || now - (this.said[this.said.length - 1] || 0) < 1200) return 'Slow down a little.';
    this.said.push(now);
    this.ch.send('say', { k: this.key, n: this.name, t, all: !!all, x: r1(this.game.pos.x), z: r1(this.game.pos.z) });
    this.ui.chatLine(this.name, t, all, true);
    return null;
  }
  onSay(m) {
    const o = this.others.get(m.k); if (!o) return;
    if (this.muted.has(o.name.toLowerCase())) return;
    if (!m.all && Math.hypot(m.x - this.game.pos.x, m.z - this.game.pos.z) > NEAR) return;
    const t = cleanChat(m.t); if (!t) return;
    o.said.push(t); if (o.said.length > 5) o.said.shift();
    this.ui.chatLine(o.name, t, m.all);
    o.bubble?.remove();
    o.bubble = document.createElement('div'); o.bubble.className = 'pbubble'; o.bubble.textContent = t;
    this.layer.append(o.bubble); o.bubbleT = 5;
  }
  mute(name, on) {
    const n = name.toLowerCase();
    on ? this.muted.add(n) : this.muted.delete(n);
    localStorage.setItem(MUTED_KEY, JSON.stringify([...this.muted]));
    this.ui.message(on ? `You won't see what ${name} says.` : `You'll see what ${name} says again.`);
  }
  async report(o) {
    this.ui.confirm(`Report ${o.name}? Weltzcraft looks at what they said and can stop them playing online.`, async () => {
      if (this.local) return this.ui.message('Report sent. Thank you.');
      const { error } = await supabase.from('lakebound_reports').insert({ target_name: o.name.slice(0, 16), said: o.said.join(' | ').slice(0, 300), world: this.world });
      this.ui.message(error ? 'The report could not be sent. Try again in a while.' : 'Report sent. Thank you.');
      if (!error) this.mute(o.name, true);
    });
  }

  // ----- Friends -----
  async friends() {
    if (this.local) return (this.localFriends ||= []);
    const { data, error } = await supabase.rpc('lakebound_friend_list');
    if (error) throw error;
    this.friendNames = new Set(data.filter((f) => f.dir === 'both').map((f) => f.name.toLowerCase()));
    return data;
  }
  isFriend(name) { return !!this.friendNames?.has(name.toLowerCase()); }
  async addFriend(name) {
    let r;
    if (this.local) { (this.localFriends ||= []).push({ name, dir: 'both' }); (this.friendNames ||= new Set()).add(name.toLowerCase()); r = 'friends'; }
    else { const { data, error } = await supabase.rpc('lakebound_friend_request', { p_name: name }); r = error ? 'error' : data; }
    const say = { sent: `Friend request sent to ${name}. You'll see each other once they add you back.`, friends: `You and ${name} are now friends.`, 'no such player': `There is no player called ${name}.`, 'that is you': "That's you.", 'friends list full': 'Your friends list is full.', error: 'That did not work. Try again in a while.' };
    this.ui.message(say[r] || r, r === 'friends' ? 'good' : '');
    if (r === 'friends' || r === 'sent') await this.friends().catch(() => {});
    this.ui.onlineChanged?.();
    return r;
  }
  async removeFriend(name) {
    if (this.local) this.localFriends = (this.localFriends || []).filter((f) => f.name !== name);
    else await supabase.rpc('lakebound_friend_remove', { p_name: name });
    this.friendNames?.delete(name.toLowerCase());
  }

  // ----- Trading -----
  // Both players put things up, both press Accept on the same two lists, then each side swaps its own pack.
  askTrade(o) {
    if (this.trade) return this.ui.message('Finish the trade you have open first.');
    if (Math.hypot(o.x - this.game.pos.x, o.z - this.game.pos.z) > 15) return this.ui.message(`Get closer to ${o.name} to trade.`);
    this.trade = { with: o.key, name: o.name, mine: [], theirs: [], ok: false, theyOk: null, open: false, asking: true };
    this.ch.send('tr', { k: this.key, to: o.key, a: 'ask' });
    this.ui.message(`You asked ${o.name} to trade.`);
    this.askT = setTimeout(() => { if (this.trade?.asking) { this.trade = null; this.ui.message(`${o.name} didn't answer.`); } }, 30000);
  }
  onTrade(m) {
    if (m.to !== this.key) return;
    const o = this.others.get(m.k); if (!o) return;
    const T = this.trade;
    if (m.a === 'ask') {
      if (T || this.muted.has(o.name.toLowerCase())) return this.ch.send('tr', { k: this.key, to: m.k, a: 'busy' });
      this.ui.dialog({ name: o.name, lines: [`${o.name} wants to trade with you.`], choices: [
        { label: 'Trade', run: () => { this.trade = { with: o.key, name: o.name, mine: [], theirs: [], ok: false, theyOk: null, open: true }; this.ch.send('tr', { k: this.key, to: o.key, a: 'yes' }); this.ui.tradeSheet(); } },
        { label: 'No thanks', run: () => this.ch.send('tr', { k: this.key, to: o.key, a: 'no' }) },
      ] });
      return;
    }
    if (!T || T.with !== m.k) return;
    if (m.a === 'yes' && T.asking) { clearTimeout(this.askT); T.asking = false; T.open = true; this.ui.tradeSheet(); }
    else if (m.a === 'no' || m.a === 'busy') { clearTimeout(this.askT); this.trade = null; this.ui.message(m.a === 'no' ? `${o.name} doesn't want to trade.` : `${o.name} is busy.`); }
    else if (m.a === 'offer') { T.theirs = (m.items || []).filter((x) => item(x.id) && x.n > 0).slice(0, 28); T.ok = false; T.theyOk = null; this.ui.tradeSheet(); }
    else if (m.a === 'ok') { T.theyOk = { mine: m.mine, theirs: m.theirs }; this.#finish(); this.ui.tradeSheet(); }
    else if (m.a === 'cancel') this.endTrade(`${o.name} closed the trade.`, false);
  }
  offer(id, n) {
    const T = this.trade; if (!T) return;
    const P = this.game.player;
    const have = P.count(id) - T.mine.filter((x) => x.id === id).reduce((a, x) => a + x.n, 0);
    n = Math.min(n, have); if (n <= 0) return;
    const s = T.mine.find((x) => x.id === id);
    if (s) s.n += n; else T.mine.push({ id, n });
    this.#offered();
  }
  takeBack(id) { const T = this.trade; if (!T) return; T.mine = T.mine.filter((x) => x.id !== id); this.#offered(); }
  #offered() { const T = this.trade; T.ok = false; T.theyOk = null; this.ch.send('tr', { k: this.key, to: T.with, a: 'offer', items: T.mine }); this.ui.tradeSheet(); }
  accept() {
    const T = this.trade; if (!T) return;
    T.ok = true;
    this.ch.send('tr', { k: this.key, to: T.with, a: 'ok', mine: T.mine, theirs: T.theirs });
    this.#finish(); this.ui.tradeSheet();
  }
  #finish() {
    const T = this.trade, P = this.game.player;
    if (!T?.ok || !T.theyOk) return;
    if (!sameItems(T.theyOk.mine, T.theirs) || !sameItems(T.theyOk.theirs, T.mine)) return;
    // Room for what comes in once what goes out is gone?
    const slots = P.d.inv.map((s) => (s ? { ...s } : null));
    const sim = { d: { inv: slots } };
    for (const x of T.mine) {
      if (P.count(x.id) < x.n) return this.endTrade("You don't have everything you offered any more.");
      let left = x.n;
      for (let i = slots.length - 1; i >= 0 && left > 0; i--) { const s = slots[i]; if (!s || s.id !== x.id) continue; const t = Math.min(left, s.n); s.n -= t; left -= t; if (s.n <= 0) slots[i] = null; }
    }
    let free = slots.filter((s) => !s).length;
    for (const x of T.theirs) { const it = item(x.id); if (it.stack) { if (!sim.d.inv.some((s) => s && s.id === x.id)) free--; } else free -= x.n; }
    if (free < 0) return this.endTrade("You don't have room in your pack for all of that.");
    for (const x of T.mine) P.remove(x.id, x.n);
    for (const x of T.theirs) P.add(x.id, x.n);
    this.game.save(true);
    this.trade = null;
    this.ui.closeModal();
    this.ui.message(`Trade with ${T.name} done.`, 'good');
    this.game.updateHeldTool?.();
  }
  endTrade(why, tell = true) {
    const T = this.trade; if (!T) return;
    if (tell && this.ch) this.ch.send('tr', { k: this.key, to: T.with, a: 'cancel' });
    this.trade = null;
    if (this.ui.tradeOpen) this.ui.closeModal();
    if (why) this.ui.message(why);
  }
}
