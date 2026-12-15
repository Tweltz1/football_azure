import * as THREE from 'three';
import { QUESTS, QUEST } from '../data/quests.js';
import { NPCS, PLACES } from '../data/world.js';

// After training, this keeps the world pulling you along:
//  - a small card and a gold pointer for your current quest (or the nearest person with work),
//  - old places that are named and counted the first time you walk up to them,
//  - people who call out as you pass.

const FOUND_LINE = { castle: 'The seat of the King and Queen. The gate stands open.', town: 'A town to trade, rest and find work in.', cave: 'A way down into the dark.', ring: 'Fighters test each other here.', stones: 'Old stones. Somebody raised them, long ago.', ruin: 'Whoever lived here left in a hurry.', well: 'The water is cold and sweet.', shrine: 'Travellers leave small things here for luck.' };
const CALLS = {
  coach: ['Carriage to any town!', 'Save your legs, traveller.', 'Seats going spare. Where to?'],
  shop: ['Fresh bread, sharp arrows!', 'Have a look, no charge for looking.', 'I buy as well as sell.'],
  errand: ['You there, got a moment?', 'Traveller! I could use a hand.', 'Looking for work? I pay fair.'],
  quest: ['A word, if you have the time.', 'You look capable. Come here a moment.'],
  inn: ['Warm beds and a hearth chest inside.', 'Come in out of the weather.'],
};

export class Guide {
  constructor(game) {
    this.g = game;
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 4), new THREE.MeshStandardMaterial({ color: 0xffc640, emissive: 0xffa020, emissiveIntensity: 1.6 }));
    this.arrow.rotation.x = Math.PI; this.arrow.visible = false; this.arrow.userData.keep = true;
    game.stage.scene.add(this.arrow);
    this.layer = document.createElement('div'); this.layer.className = 'calls';
    (document.getElementById('ui') || document.body).append(this.layer);
    this.calls = []; this.t = 0; this.callCd = 6; this.shown = '';
    this.v = new THREE.Vector3();
  }

  get found() { const f = this.g.player.d.flags; return (f.found ||= {}); }
  foundCount() { return Object.keys(this.found).length; }

  // Where the current quest wants you, as { title, text, x, z, ent? }.
  target() {
    const g = this.g, Q = g.quests, pos = g.pos;
    const npcAt = (id) => g.entities.npcs.find((n) => n.def.id === id) || NPCS.find((n) => n.id === id);
    const track = g.player.d.flags.track;
    const active = QUESTS.filter((q) => Q.status(q.id) === 'active');
    const q = active.find((x) => x.id === track) || active[active.length - 1];
    if (q) {
      const s = Q.step(q.id); let at = null;
      if (s.reach) at = s.reach;
      else if (s.npc) at = npcAt(s.npc);
      else if (s.kill || s.drop) {
        const id = s.kill || s.drop; let bd = 1e9;
        for (const m of g.entities.monsters) { if (m.id !== id) continue; const d = Math.hypot(m.home.x - pos.x, m.home.z - pos.z) + (m.dead ? 30 : 0); if (d < bd) { bd = d; at = m.dead ? m.home : m; } }
      }
      return { title: q.name, text: s.hint || (s.npc ? `Talk to ${npcAt(s.npc)?.name || 'them'}.` : 'Keep going.'), at, qid: q.id };
    }
    // Nothing on: point at the nearest person with a quest you can start.
    let best = null, bd = 1e9;
    for (const x of QUESTS) {
      if (Q.status(x.id) !== 'new' || Q.missingReqs(x).length) continue;
      const n = npcAt(x.start); if (!n) continue;
      const d = Math.hypot(n.x - pos.x, n.z - pos.z);
      if (d < bd) { bd = d; best = { title: d < 250 ? 'Work nearby' : 'Next quest', text: `${n.name} has a task for you: ${x.name}.`, at: n }; }
    }
    return best;
  }

  update(dt) {
    const g = this.g, ui = g.ui;
    if (g.titleView) { this.arrow.visible = false; this.layer.style.display = 'none'; return; }
    this.layer.style.display = '';
    this.#moveCalls(dt);
    if (g.tutorial.active) { this.arrow.visible = false; return; }
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.5;
      this.cur = g.inCave ? null : this.target();
      const key = this.cur ? this.cur.title + '|' + this.cur.text : '';
      if (key !== this.shown) { this.shown = key; { const qid = this.cur?.qid; ui.tutorial(this.cur ? { title: this.cur.title, text: this.cur.text, tag: 'Quest', hint: qid ? () => this.g.quests.clue(qid) : null } : null); } }
      this.#discover();
      this.#callOut();
    }
    const a = this.g.route(this.cur?.at);   // through a door, if the target is in another room
    if (a) {
      const y = (a.obj ? a.obj.position.y + (a.model?.height || 2) : g.groundAt(a.x, a.z) + 2.2) + 0.9;
      ui.pointAt = { x: a.x, z: a.z, y: y - 0.6 };
      this.arrow.visible = Math.hypot(a.x - g.pos.x, a.z - g.pos.z) < 60;
      // indoors the camera sits close to the door, so the arrow is small and low
      const k = g.room ? 0.4 : 1; this.arrow.scale.setScalar(k);
      this.arrow.position.set(a.x, y - (g.room ? 0.9 : 0) + Math.sin(g.time * 3) * 0.18 * k, a.z);
      this.arrow.rotation.y = g.time * 1.5;
    } else { ui.pointAt = null; this.arrow.visible = false; }
  }

  #discover() {
    const g = this.g, pos = g.pos, found = this.found;
    for (const p of PLACES) {
      if (found[p.id] || Math.abs(p.x - pos.x) > p.r || Math.abs(p.z - pos.z) > p.r || Math.hypot(p.x - pos.x, p.z - pos.z) > p.r) continue;
      found[p.id] = 1;
      const n = this.foundCount();
      const coins = p.kind === 'town' ? 25 : 15;
      g.player.add('coins', coins);
      g.ui.banner(p.name, FOUND_LINE[p.kind] || 'A new place.', 'found');
      const where = { town: 'A local presses a welcome gift into your hand:', cave: 'Something glints by the cave mouth:', place: 'You spot something left behind here:' }[p.kind]
        || ['You spot something in the grass:', 'Tucked under a stone you find', 'Someone dropped a purse here:', 'Half buried in the dirt you find'][n % 4];
      g.ui.message(`You found ${p.name}. ${n} of ${PLACES.length} places found. ${where} ${coins} coins.`, 'good');
      g.events.emit('quests');
      break;
    }
  }

  // Somebody nearby calls out, now and then.
  #callOut() {
    const g = this.g;
    this.callCd -= 0.5;
    if (this.callCd > 0 || g.ui.modalOpen?.() || g.combat) return;
    let pickN = null, bd = 13;
    for (const n of g.entities.npcs) {
      if (!n.obj.visible || n.talking || (n.calledAt && g.time - n.calledAt < 150)) continue;
      const d = Math.hypot(n.x - g.pos.x, n.z - g.pos.z);
      if (d < bd && d > 3) { bd = d; pickN = n; }
    }
    if (!pickN) return;
    const d = pickN.def;
    const hasQuest = QUESTS.some((q) => q.start === d.id && g.quests.status(q.id) === 'new' && !g.quests.missingReqs(q).length);
    const pool = hasQuest ? CALLS.quest : d.coach ? CALLS.coach : d.errand ? CALLS.errand : d.shop ? CALLS.shop : d.inn ? CALLS.inn : (d.talk || []).filter((l) => l.length < 64);
    if (!pool.length) { pickN.calledAt = g.time; return; }
    pickN.calledAt = g.time; this.callCd = 9 + Math.random() * 8;
    const el = document.createElement('div'); el.className = 'call'; el.textContent = pool[Math.floor(Math.random() * pool.length)];
    this.layer.append(el);
    this.calls.push({ el, n: pickN, t: 0 });
  }

  #moveCalls(dt) {
    const cam = this.g.stage.camera, v = this.v;
    for (const c of [...this.calls]) {
      c.t += dt;
      v.set(c.n.x, c.n.obj.position.y + 2.25, c.n.z).project(cam);
      const off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      c.el.style.display = off ? 'none' : '';
      c.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
      c.el.style.opacity = String(Math.min(1, c.t * 4, (4.5 - c.t) * 2));
      if (c.t > 4.5) { c.el.remove(); this.calls = this.calls.filter((x) => x !== c); }
    }
  }
}
