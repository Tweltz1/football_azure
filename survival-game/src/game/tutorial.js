import * as THREE from 'three';
import { ISLE, FERRY_LANDING } from '../data/world.js';

// First-time training on Lantern Isle. One step at a time: a short line of what
// to do, an arrow over where to do it, and Orla to talk to if you get lost.
// Steps check the save itself, so reloading mid-way picks up where you were.
const xp = (g, s) => g.player.d.skills[s] || 0;
const has = (g, id) => g.player.count(id) > 0;

export const STEPS = [
  { id: 'talk', title: 'Meet Orla', text: 'Tap the ground to walk. Drag to turn the camera and pinch to zoom. Walk over to Orla and tap her.', at: 'npc:orla', done: (g) => g.player.d.flags.metOrla },
  { id: 'chop', title: 'Woodcutting', text: 'Tap a pine tree to chop it with your axe until you get some logs.', at: 'res:pine', done: (g) => has(g, 'pine_logs') || g.fires.length },
  { id: 'fire', title: 'Firemaking', text: 'Open your Pack, tap the tinderbox, then tap the logs to light a fire.', done: (g) => g.fires.some((f) => Math.hypot(f.x - ISLE.x, f.z - ISLE.z) < 90) },
  { id: 'fish', title: 'Fishing', text: 'Tap the rippling water by the shore to fish with your net.', at: 'res:fish_net', done: (g) => has(g, 'raw_minnow') || xp(g, 'cooking') > 0 },
  { id: 'cook', title: 'Cooking', text: 'Tap your fire to cook the minnows. If it has burned out, chop more logs and light another.', at: 'fire', done: (g) => xp(g, 'cooking') > 0 || has(g, 'burnt_fish') },
  { id: 'eat', title: 'Eating', text: 'Food heals you. Open your Pack and tap something to eat, like the minnows or the bread.', done: (g, t) => t.seen(/^You eat/) },
  { id: 'mine', title: 'Mining', text: 'Tap the copper rock and the tin rock to mine one ore from each.', at: 'res:copper', done: (g) => (has(g, 'copper_ore') && has(g, 'tin_ore')) || has(g, 'bronze_bar') },
  { id: 'smelt', title: 'Smelting', text: 'Tap the furnace and smelt your ores into a bronze bar.', at: 'station:furnace', done: (g) => has(g, 'bronze_bar') || has(g, 'bronze_dagger') },
  { id: 'smith', title: 'Smithing', give: [['hammer', 1]], say: 'Orla hands you a hammer.', text: 'Tap the anvil and hammer your bar into a bronze dagger.', at: 'station:anvil', done: (g) => has(g, 'bronze_dagger') || g.player.d.equip.weapon?.id === 'bronze_dagger' },
  { id: 'wield', title: 'Wielding', text: 'Open your Pack and tap the dagger to wield it. The Gear tab shows everything you have on.', done: (g) => g.player.d.equip.weapon?.id === 'bronze_dagger' },
  { id: 'melee', title: 'Melee', text: 'Tap a hare and choose Attack. Hits train Attack, Strength or Defence, picked in the Gear tab.', at: 'mon:rabbit', done: (g, t) => t.seen(/^You defeat/) },
  { id: 'archery', title: 'Archery', give: [['pine_bow', 1], ['bronze_arrows', 40]], say: 'Orla hands you a bow and a quiver of arrows.', text: 'Wield the bow and the arrows from your Pack, then attack a hare from a distance.', at: 'mon:rabbit', done: (g, t) => xp(g, 'archery') > t.base('archery') },
  { id: 'magic', title: 'Magic', give: [['pine_staff', 1], ['sparks', 40]], say: 'Orla hands you a pine staff and a pouch of sparks.', text: 'Wield the staff. Each spell burns sparks. Ember bolt is ready in the Gear tab, so attack a hare.', at: 'mon:rabbit', done: (g, t) => xp(g, 'magic') > t.base('magic') },
  { id: 'chest', title: 'Hearth chest', text: 'Tap the hearth chest and put something in it. Every inn has one, and they all share one store.', at: 'station:hearth_chest', done: (g) => Object.keys(g.player.d.bank).length > 0 },
  { id: 'skills', title: 'Skills', text: 'Open the Skills tab and tap any skill to see what each level unlocks and how to train it.', done: (g) => !!g.ui.tabsSeen?.has('skills') },
  { id: 'map', title: 'Map', text: 'Open the Map tab. Towns are named, and the gold dots are innkeepers with hearth chests.', done: (g) => !!g.ui.tabsSeen?.has('map') },
  { id: 'quests', title: 'Quests', text: 'Open the Quests tab. There are 30 to find, from a quick favour to a long hunt.', done: (g) => !!g.ui.tabsSeen?.has('quests') },
  { id: 'ferry', title: 'Off you go', text: 'Talk to Teg on the dock and take the ferry to the mainland. Ada at the lakeside camp has your first quest.', at: 'npc:teg', done: (g) => g.player.d.tut === 'done' },
];

export const ORLA = {
  talk: ['Welcome to Lantern Isle. Nobody leaves my island without knowing how to feed themselves.', 'I will show you the basics, one at a time. Look for the gold arrow if you lose your way.'],
  help: {
    talk: 'Tap me. That is all.',
    chop: 'Pines are the tall dark trees. Tap one and keep at it, the logs come.',
    fire: 'Pack, tinderbox, then logs. Stand somewhere open, not on a path.',
    fish: 'See the ripples by the shore? Tap them. The net does the rest.',
    cook: 'Tap the fire while you hold raw fish. Burnt ones happen. Less so as you improve.',
    eat: 'Open your Pack and tap any food. Bread works too.',
    mine: 'The orange-flecked rock is copper, the grey one is tin. One of each.',
    smelt: 'Furnace is by the anvil. Tap it with both ores in your pack.',
    smith: 'Tap the anvil with the bar and the hammer in your pack.',
    wield: 'Tap the dagger in your Pack. You will see it in your hand.',
    melee: 'Hares do not hit back much. Tap one and pick Attack.',
    archery: 'Tap the bow, then the arrows, to wield both. Then attack a hare.',
    magic: 'Tap the staff to wield it. The sparks just need to be in your pack.',
    chest: 'The chest by the old lantern. Tap it, then tap anything in your pack to store it.',
    skills: 'The Skills tab is along the bottom.',
    map: 'The Map tab is along the bottom too.',
    quests: 'Quests, along the bottom. Then go and see Teg.',
    ferry: 'Teg is on the dock. He grumbles, but he rows.',
  },
  doneLine: 'You are ready. Go and see Teg on the dock.',
};

export class Tutorial {
  constructor(g) {
    this.g = g;
    this.lines = [];
    g.ui.onMessage = (t) => { this.lines.push(t); if (this.lines.length > 30) this.lines.shift(); };
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 4), new THREE.MeshStandardMaterial({ color: 0xffc640, emissive: 0xffa020, emissiveIntensity: 1.6 }));
    this.arrow.rotation.x = Math.PI;
    this.arrow.visible = false;
    g.stage.scene.add(this.arrow);
  }

  get active() { return typeof this.g.player.d.tut === 'number'; }
  get step() { return STEPS[this.g.player.d.tut] || null; }
  seen(re) { return this.lines.some((l) => re.test(l)); }
  base(skill) { return this.g.player.d.tutBase?.[skill] || 0; }

  start() {
    if (!this.active) { this.g.ui.tutorial(null); return; }
    this.enter(this.g.player.d.tut, true);
  }

  enter(i, resume = false) {
    const d = this.g.player.d;
    d.tut = i; this.lines = [];
    const s = STEPS[i];
    d.tutBase = { archery: d.skills.archery, magic: d.skills.magic };
    if (s.give && !resume) {
      for (const [id, n] of s.give) if (!this.g.player.count(id)) this.g.player.add(id, n);
      if (s.say) this.g.ui.message(s.say, 'good');
    }
    this.g.ui.tutorial({ n: i + 1, of: STEPS.length, title: s.title, text: s.text });
  }

  tick() {
    if (!this.active) { this.arrow.visible = false; this.g.ui.pointAt = null; return; }
    const s = this.step; if (!s) return;
    if (s.done(this.g, this)) {
      if (this.g.player.d.tut === 'done') return;
      const next = this.g.player.d.tut + 1;
      if (next < STEPS.length) { this.g.ui.message(`${s.title} done.`, 'good'); this.enter(next); }
    }
    this.placeArrow();
  }

  target() {
    const s = this.step; if (!s?.at) return null;
    const [k, id] = s.at.split(':');
    const L = this.g.entities.list, p = this.g.pos;
    const near = (pred) => { let b = null, bd = 1e9; for (const e of L) if (pred(e)) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; b = e; } } return b; };
    if (k === 'npc') return near((e) => e.kind === 'npc' && e.def.id === id);
    if (k === 'res') return near((e) => e.kind === 'node' && e.res === id && !e.depleted);
    if (k === 'station') return near((e) => e.kind === 'station' && e.res === id);
    if (k === 'mon') return near((e) => e.kind === 'monster' && !e.dead && e.id === id && Math.hypot(e.x - ISLE.x, e.z - ISLE.z) < 90);
    if (k === 'fire') return near((e) => e.kind === 'fire');
    return null;
  }

  placeArrow() {
    const t = this.target();
    this.g.ui.pointAt = t ? { x: t.x, z: t.z, y: (t.obj?.position?.y ?? this.g.groundAt(t.x, t.z)) + 1.5 } : null;
    if (!t) { this.arrow.visible = false; return; }
    const y = (t.obj?.position?.y ?? this.g.groundAt(t.x, t.z)) + (t.kind === 'node' && t.def?.type === 'tree' ? 6.5 : 3.6);
    this.arrow.visible = true;
    this.arrow.position.set(t.x, y + Math.sin(this.g.time * 3) * 0.3, t.z);
    this.arrow.rotation.y = this.g.time * 1.5;
  }

  // Orla: welcome, then a hint for whatever step you are on.
  talkOrla(name) {
    const d = this.g.player.d;
    if (!this.active) return this.g.ui.dialog({ name, lines: ['Back again? The mainland is that way. Teg will row you.'] });
    if (!d.flags.metOrla) { d.flags.metOrla = true; return this.g.ui.dialog({ name, lines: ORLA.talk }); }
    this.g.ui.dialog({ name, lines: [ORLA.help[this.step.id]] });
  }

  talkTeg(name) {
    const ui = this.g.ui;
    if (this.active && this.step.id !== 'ferry') {
      return ui.dialog({ name, lines: ['Not yet. Orla would have my oars if I took you over half trained.'], choices: [
        { label: 'Skip the training and go now', run: () => ui.dialog({ name, lines: ['Right you are, hop in. You can always ask folk on the mainland how things work.'], choices: [
          { label: 'Take the ferry now', run: () => this.ferry(name) }, { label: 'Stay and train after all', run: () => {} }] }) },
        { label: 'I will keep training', run: () => {} }] });
    }
    ui.dialog({ name, lines: ['Across to the lakeside camp? Hop in, mind the oars.'], choices: [
      { label: 'Take the ferry', run: () => this.ferry(name) }, { label: 'Not yet', run: () => {} }] });
  }

  ferry() {
    const g = this.g;
    g.ui.fade?.(() => {
      g.teleport(FERRY_LANDING.x, FERRY_LANDING.z);
      const first = this.active;
      g.player.d.tut = 'done'; delete g.player.d.tutBase;
      g.ui.tutorial(null); this.arrow.visible = false; g.ui.pointAt = null;
      g.ui.message(first ? 'Teg rows you across Mirrormere. Your training is done. Ada by the campfire has your first quest.' : 'Teg rows you across Mirrormere.', 'good');
      g.save(true);
    });
  }

  skip() { this.ferry(); }
}
