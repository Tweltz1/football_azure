import * as THREE from 'three';
import { UI, ui, h, icon, IC, btn, card, closeCard, say } from '../ui.js';
import { sfx, organ, place } from '../audio.js';
import { Person, MASKS, HATS, COATS } from '../people.js';
import { LEVELS } from '../levels.js';
import { nameOf } from '../names.js';
import { AREAS, BOUNDS, DOORS, LANTERNS, RACES, SPOTS, KINDS, Ground, buildMap, areaAt, gap, minutes, secrets } from './map.js';
import { FairView, groundMask } from './view.js';
import { Story, NIGHT, GAMES, MEDALS } from './engine.js';
import { NOTES, quest } from './story.js';
import { FOLK } from './folk.js';
import { CAN, canOf, maskNo } from './masks.js';
import { Crowd } from './crowd.js';
import { Minutes, Guide, Fireworks, item, nook, mark, hoop } from './things.js';
import { looseHorse } from '../build.js';
import { playGame, GAME_INFO } from './games.js';
import * as panels from './panels.js';

// Walking about the open fair: moving, the camera, who's nearby, and what you can do there.
export const RUN = 5.6;
// Juniper, out for a walk. Once she's had her sugar she gallops off, and over the fence.
function pony() {
  const g = new THREE.Group(), m = looseHorse(), S = 1.4; let gone = -1; m.scale.setScalar(S); m.position.y = 0.68 * S; g.add(m); g.userData.set = () => { gone = Math.max(gone, 0); };
  g.userData.tick = (t, dt) => { if (gone < 0) { m.rotation.x = Math.max(0, Math.sin(t * 0.9)) * 0.1; m.rotation.y = 0.7 + Math.sin(t * 0.4) * 0.25; return; } gone += dt; g.visible = gone < 3.2; m.rotation.y += (0 - m.rotation.y) * Math.min(1, dt * 6); m.position.z += dt * Math.min(9, gone * 8); m.position.y = 0.68 * S + Math.abs(Math.sin(gone * 6)) * 0.45 + (m.position.z > 4 && m.position.z < 14 ? Math.sin(((m.position.z - 4) / 10) * Math.PI) * 1.8 : 0); m.rotation.x = Math.cos(gone * 12) * 0.12; };
  return g;
}
const AMBER = new THREE.Color(1, 0.62, 0.24), PEERS = ['#7fe0d0', '#ff9a8a', '#ffd76a', '#b7a0ff'];
const clockText = (t) => { const s = Math.min(3599, 3240 + Math.floor(t)); return `11:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };


export class Roam {
  // api: { save, keep, ride(n), home(), friends(), dress() } from main.js
  constructor(G, stage, api) {
    this.G = G; this.stage = stage; this.api = api; this.w = api.save.w; const root = (this.root = new THREE.Group()); stage.scene.add(root);
    const props = buildMap(); this.ground = new Ground(props); stage.outdoors(groundMask(), BOUNDS); this.view = new FairView(props, stage); this.mins = minutes(this.ground); this.secrets = secrets(this.ground, this.mins);
    this.story = new Story(this.w, (n, d) => this.on(n, d), () => { const id = MASKS[api.save.mask].id; return { id, can: canOf(api.save.mask) }; }); this.crowd = new Crowd(this.ground, root, this.story, () => api.look());
    this.hours = new Minutes(this.mins, root); this.guide = new Guide(root); this.works = new Fireworks(root); this.things = new Map(); this.marks = new Map(); this.arrow = mark('here'); root.add(this.arrow); this.vel = { x: 0, z: 0 }; this.pos = { x: 0, z: 0 }; this.yaw = 0; this.tilt = 0.3; this.dist = 6; this.t = this.w.t || 0; this.hist = []; this.now = 0; this.queue = [];
    // Things the camera shouldn't end up behind or inside: tall props and hedges. (Trees in the way are simply not drawn, see view.js.)
    this.tall = new Map(); for (const p of props) { const k = KINDS[p.kind], tree = p.kind === 'hedge' || p.kind === 'hedgelong' ? [1.2, 2.2, 0] : p.kind === 'bandstand' ? [4.4, 5.2, 3.4] : null; if (!tree && !k.h) continue; const c = tree ? { x: p.x, z: p.z, r: tree[0], top: tree[1], low: tree[2] } : { ...(k.r ? { x: p.x, z: p.z, r: k.r } : { x: p.x, z: p.z, w: k.w / 2, d: k.d / 2, c: Math.cos(p.rot), s: Math.sin(p.rot) }), top: k.h, low: 0 }, r = (c.r || Math.hypot(c.w, c.d)) + 1; for (let i = Math.floor((c.x - r) / 6); i <= Math.floor((c.x + r) / 6); i++) for (let j = Math.floor((c.z - r) / 6); j <= Math.floor((c.z + r) / 6); j++) { const q = i * 1000 + j; if (!this.tall.has(q)) this.tall.set(q, []); this.tall.get(q).push(c); } }
    // One hoop waits at the start of every course.
    this.starts = RACES.map((r) => { const o = hoop(); o.position.set(r.start[0], 0, r.start[1]); o.rotation.y = Math.atan2(r.pts[0][0] - r.start[0], r.pts[0][1] - r.start[1]); o.userData.m.material.color.setRGB(0.95, 0.4, 0.06); o.userData.l.material.opacity = 0.1; root.add(o); return o; }); this.next2 = [hoop(), hoop()]; for (const o of this.next2) { o.visible = false; root.add(o); }
    for (const s of this.secrets) { const o = nook(s.can); o.position.set(s.x, 0, s.z); o.rotation.y = ((s.id * 1.7) % 1.2) - 0.6; o.userData.set(this.w.secrets.includes(s.id), true); root.add(o); s.o = o; }
    this.horse = this.view.carousel.userData.horses[3]; root.visible = false;
  }
  get can() { return canOf(this.api.save.mask); }
  // Your own ability, or a friend's who is standing right beside you.
  able(can) { if (!can || this.can === can) return true; for (const p of this.G.peers.values()) if (p.at && canOf(p.mask) === can && Math.hypot(p.at.x - this.pos.x, p.at.z - this.pos.z) < 4) return true; return false; }

  // ---- Coming and going ----
  enter(at = null, yaw = null) {
    const G = this.G, S = this.stage, w = this.w; G.mode = 'roam'; if (G.ride) G.ride.root.visible = false; this.root.visible = this.view.root.visible = true; S.open(true); S.gone = true; S.scene.fog = new THREE.FogExp2(0x2a2148, 0.0115); S.gmat.roughness = 1; S.key.intensity = 9;
    this.ground.setChimes(w.chimes.length); this.view.setChimes(w.chimes.length, true); for (const l of this.view.lanterns) l.lit = w.lanterns.includes(l.id); this.showFlags(true); for (const t of this.view.twins) t.open = w.twins.includes(t.id);
    const p = at || w.pos || SPOTS.start; this.pos = { x: p[0], z: p[1] }; const c = this.ground.stand(p[0], p[1]); if (c < 0) this.pos = { x: SPOTS.start[0], z: SPOTS.start[1] }; this.vel.x = this.vel.z = 0; this.api.dress(); G.me.place(this.pos.x, this.pos.z); G.me.root.visible = true; G.me.root.rotation.set(0, 0, 0); G.me.root.position.y = 0; if (yaw !== null) { this.yaw = yaw; G.me.yaw = yaw + Math.PI; }
    this.dist = 6; this.snap = true; this.hist = []; this.dropEcho(); this.hud(); this.refresh(); this.view.pick = null; this.view.cull(true); this.away = 0; this.first = !w.met.length;
    if (!w.coached && w.met.length) w.coached = true; if (!w.coached) this.lesson = null; if (!w.intro && !w.chimes.length) panels.howTo(this, true);
    if (this.story.offers.some((q) => q.id === 'practice') && !w.twins.length && !w.clockTold) { w.clockTold = true; this.queue.push(() => say('Not sure what the round clock button does? Talk to Pip in Ticket Square for a quick lesson.', 9)); }
  }
  // ---- The first minute: one thing at a time, and each stays up until it's been done ----
  coach(dt) {
    const w = this.w; if (w.coached || UI.card || this.film) return; const touch = matchMedia('(pointer: coarse)').matches;
    if (this.talking) { w.coached = true; say(''); this.api.keep(); return; }
    const L = (this.lesson ||= { n: -1, t: 0, walked: 0, turned: 0, x: this.pos.x, z: this.pos.z, yaw: this.yaw }); L.t += dt; L.walked += Math.min(1, Math.hypot(this.pos.x - L.x, this.pos.z - L.z)); L.turned += Math.abs(this.yaw - L.yaw); L.x = this.pos.x; L.z = this.pos.z; L.yaw = this.yaw;
    const near = this.acts?.some((a) => /^Talk to Pip/.test(a.text)), n = near ? 3 : L.walked < 4 ? 0 : L.turned < 0.5 && L.n < 2 ? 1 : 2; if (n === L.n) return; L.n = n;
    say([touch ? 'Put your left thumb down and drag to walk.' : 'Walk with the arrow keys or WASD.', touch ? 'Drag on the right side to look round.' : 'Drag with the mouse to look round.', 'Follow the glowing lights on the ground. They always lead to your next job.', 'That\'s Pip. Tap the button to talk.'][n], 9999);
  }
  // How far back the camera sits: near, further, far. Pinching or the mouse wheel sets anything between.
  zoom(k) { this.w.far = Math.max(0.8, Math.min(2.4, k)); this.api.keep(); }
  leave() {
    organ(0); this.stopRace(); this.endTalk(); this.G.hud?.remove(); this.G.hud = null; this.w.pos = [Math.round(this.pos.x * 10) / 10, Math.round(this.pos.z * 10) / 10]; this.w.t = Math.round(this.t); this.api.keep(); this.crowd.hide(); this.dropEcho(); this.root.visible = this.view.root.visible = false; this.stage.open(false); this.stage.key.intensity = 26; for (const l of [this.stage.side[0], this.stage.side[1]]) { l.userData.l = null; l.color.set(0xff9058); l.intensity = 60; l.distance = 16; } this.stage.exit.intensity = 40; this.stage.exit.color.set(0xff9a50); this.stage.exit.userData.l = this.stage.fly.userData.l = null; this.stage.fly.intensity = 0; this.stage.fly.color.set(0xffc050); this.G.me.root.visible = true; this.G.me.dancing = false; say('');
  }
  hud() {
    const G = this.G; G.hud?.remove(); this.clockE = h('div', { class: 'clock' }, '11:54:00'); this.goalB = h('button', { class: 'goal', type: 'button', onclick: () => { sfx('tap'); this.open('stories'); } }); this.actsE = h('div', { class: 'acts' });
    this.windB = h('button', { class: 'round wind', type: 'button', 'aria-label': 'Go back twelve seconds and leave an echo', onclick: () => this.windBack() }, icon(IC.wind)); this.windB.hidden = !this.story.done('pip') && !this.w.q.pip?.i;
    G.hud = h('div', { class: 'hud roam' }, h('div', { class: 'bar' }, h('button', { class: 'round left', type: 'button', 'aria-label': 'Map', onclick: () => { sfx('tap'); this.open('map'); } }, icon(IC.map)), this.clockE, h('button', { class: 'round', type: 'button', 'aria-label': 'Menu', onclick: () => { sfx('tap'); this.open('menu'); } }, icon(IC.menu))), this.goalB,
      h('div', { class: 'keys' }, h('div', { class: 'small' }, h('button', { class: 'round', type: 'button', 'aria-label': 'Change mask', onclick: () => { sfx('tap'); this.open('masks'); } }, icon(IC.mask)), h('button', { class: 'round', type: 'button', 'aria-label': 'Zoom', onclick: () => { sfx('tap'); const f = this.w.far || 1; this.zoom(f < 1.45 ? 1.6 : f < 2.2 ? 2.4 : 1); } }, icon(IC.zoom)), G.room && h('button', { class: 'round', type: 'button', 'aria-label': 'Wave', onclick: () => { G.me.play('wave'); sfx('hello'); G.room.send('em', { e: 'wave' }); } }, icon(IC.wave))), this.windB), this.actsE); ui.append(G.hud); this.actsKey = ''; this.api.rest();
  }
  open(what) { if (this.busy) return; panels[what](this); }
  get busy() { return !!(this.talking || this.game || this.film); }

  // ---- The story tells us something happened ----
  on(name, d) {
    if (name === 'flag') this.showFlags(); if (name === 'text') this.queue.push(() => { say(d, 7); }); if (name === 'timer') { this.timer = { left: d, all: d }; }
    if (name === 'midnight') this.queue.push(() => (d === 'last' ? this.finale() : this.midnight(true)));
    if (name === 'done') { this.queue.push(() => this.reward(d)); if (d.chime) { this.ground.setChimes(this.w.chimes.length); this.api.counts.reached(this.w.chimes.length); } this.queue.push(() => this.api.askCounts()); }
    if (name === 'quest' || name === 'step' || name === 'done') { this.stale = true; if (name === 'step') sfx('page'); }
  }
  flush() { if (this.talking || UI.card || this.film || this.game) return; const f = this.queue.shift(); if (f) f(); }
  showFlags(now) { const S = this.story, V = this.view; V.beamOn = S.flag('beam'); V.bloomOpen = S.flag('bloom') ? 1 : 0; if (now) V.bloomK = V.bloomOpen; for (const o of V.hours) o.on = this.w.chimes.includes(o.hour); if (this.horse) this.horse.scale.setScalar(S.flag('juniper') ? 1 : 0.0001); }
  reward({ q, got, chime }) {
    const w = this.w, rows = got.map(([k, v]) => (k === 'tickets' ? h('li', { class: 'tk' }, `${v} tickets`) : k === 'mask' ? h('li', { class: 'mk' }, h('b', {}, `The ${MASKS[maskNo(v)].name} mask`), h('span', {}, CAN[canOf(maskNo(v))].short)) : k === 'hat' ? h('li', {}, h('b', {}, HATS.find((x) => x[1] === v)[0]), h('span', {}, 'A hat to wear')) : h('li', {}, h('b', {}, `${COATS[v][0]} coat`), h('span', {}, 'A coat to wear')))), mask = got.find(([k]) => k === 'mask')?.[1], opened = chime ? AREAS.filter((a) => a.need === w.chimes.length) : [];
    const go = () => { closeCard(); if (chime) { this.view.setChimes(w.chimes.length); this.showFlags(); if (opened.length) say(opened.length > 1 ? `The way into ${opened.map((a) => a.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} is open.` : `The way into ${opened[0].name} is open.`, 7); } this.stale = true; this.api.keep(); };
    sfx(chime ? 'chime' : 'win', chime); if (q.id === 'vane') return go();
    card(chime && h('div', { class: 'hour' }, String(w.chimes.length)), h('h2', {}, q.name), chime ? h('p', {}, w.chimes.length < 12 ? `You found a clock chime. ${12 - w.chimes.length === 1 ? 'One more' : `${12 - w.chimes.length} more`} and the big clock can start again.` : 'You found the last clock chime. The big clock can start again.') : null, h('ul', { class: 'got' }, rows), h('div', { class: 'go' }, mask && btn(`Wear the ${MASKS[maskNo(mask)].name}`, 'ticket red', () => { this.wearMask(maskNo(mask)); go(); }), btn('Keep going', 'ticket', go)));
  }
  wearMask(n) { this.api.save.mask = n; this.api.keep(); this.api.dress(); this.G.me.place(this.pos.x, this.pos.z); sfx('take'); this.G.room?.set({ mask: n, coat: this.w.coat, hat: this.w.hat }); this.actsKey = ''; this.stale = true; }

  // What to do next at an echo chest, step by step, until the first one has been opened.
  practice() {
    const w = this.w, show = (k, text) => { if (this.told === k) return; this.told = k; say(text, text ? 9999 : 0); this.windB?.classList.toggle('ask', k === 'tap'); };
    const q = !w.twins.length && !this.windB.hidden && !this.busy && !UI.card && !this.race && this.view.twins.find((o) => Math.hypot(o.chest[0] - this.pos.x, o.chest[1] - this.pos.z) < (w.track === 'practice' ? 13 : 7) && (w.track === 'practice' || this.echo || [o.a, o.b].some(([a, b]) => Math.hypot(a - this.pos.x, b - this.pos.z) < 1))); if (!q) { if (this.told) show('', ''); return; }
    const on = (p) => (p ? [q.a, q.b].findIndex(([a, b]) => Math.hypot(p.x - a, p.z - b) < 0.95) : -1), me = on(this.pos), end = this.echo?.track.at(-1), its = end ? on({ x: end[0], z: end[1] }) : -1;
    if (its >= 0) { if (me >= 0 && me !== its) show('hold', 'Stay there! Your echo is on its way to the other plate.'); else show('other', 'You jumped back 12 seconds. Your echo is going to the plate you stood on, so run to the other plate!'); } else if (me < 0) show('step', 'This chest needs somebody on both gold plates. Go and stand on one of them.'); else if (this.hist.length < 15) show('wait', 'Stay on the plate for a moment.'); else show('tap', 'Now stay on the plate and tap the round clock button.');
  }

  // ---- What is there to do right here ----
  refresh() {
    // Quest things: make what is new, drop what is gone.
    const want = new Map(this.story.things().map((o) => [`${o.q}/${this.w.q[o.q].i}/${o.i ?? 'use'}`, o])); for (const [k, o] of this.things) if (!want.has(k)) { if (o.used) { o.o.userData.set?.(true); this.leftovers ||= []; this.leftovers.push(o); } else o.o.removeFromParent(); this.things.delete(k); }
    for (const [k, o] of want) { if (this.things.has(k)) continue; let m; if (o.show === 'horse') { m = pony(); } else m = o.can ? nook(o.can === 'strong' && o.use ? 'crank' : o.can, { plain: true }) : item(o.item); if (o.item === 'balloon') m.userData.tint?.(o.i); if (o.item === 'star') { const s = item('star'); s.position.y = 1.1; m.add(s); const f = m.userData.tick; m.userData.tick = (t, dt) => { f?.(t, dt); s.userData.tick(t); s.visible = !o.used; }; } m.position.x = o.x; m.position.z = o.z; if (o.item === 'button') m.rotation.y = Math.PI / 2; this.root.add(m); this.things.set(k, { ...o, o: m, k }); }
    // Marks over people.
    const S = this.story, need = new Map(); for (const q of S.offers) if (S.open(...(this.crowd.place(q.who, this.t) || [0, 0]))) need.set(q.who, q.main ? 'story' : need.get(q.who) || 'side'); for (const [id, m] of this.marks) if (need.get(id) !== m.kind) { m.s.removeFromParent(); this.marks.delete(id); } for (const [id, kind] of need) if (!this.marks.has(id)) { const s = mark(kind); this.root.add(s); this.marks.set(id, { s, kind }); }
    this.route(true); this.stale = false;
  }
  route(force) {
    const q = quest[this.w.track], S = this.story; let g = null; if (q && (this.w.q[q.id] ? !S.done(q.id) : S.offered(q))) g = S.goal(q, { t: this.t, x: this.pos.x, z: this.pos.z, where: (id) => this.crowd.place(id, this.t) || SPOTS.fountain }); this.goal = g; const text = g ? g.text : this.story.flag('dawn') ? 'The fair is yours. Go where you like' : 'Pick something to do from your stories', n = g?.n ? ` (${g.n[0]} of ${g.n[1]})` : '', need = g?.can && !this.able(g.can) && !/mask|nose|eyes/.test(text) ? `. You need ${CAN[g.can].need}` : '', full = text + n + need, off = g?.at && !this.race ? Math.round(Math.hypot(g.at[0] - this.pos.x, g.at[1] - this.pos.z) / 5) * 5 : 0, far = off > 5 ? `${off} steps away` : ''; if (this.goalText !== full + far || force) { this.goalText = full + far; this.goalB?.replaceChildren(h('b', {}, full), far ? h('span', {}, far) : ''); }
    if (!g?.at || this.race) { this.guide.show([], 0, 0); this.goalAt = null; return; } if (!force && this.goalAt && Math.hypot(g.at[0] - this.goalAt[0], g.at[1] - this.goalAt[1]) < 3 && this.now - (this.routed || 0) < 2.5) return; this.goalAt = g.at; this.routed = this.now; const F = this.ground.field(...g.at); this.guide.show(this.ground.route(F, this.pos.x, this.pos.z, 60), this.pos.x, this.pos.z);
  }
  actions() {
    const { x, z } = this.pos, A = [], near = (a, b, r) => Math.hypot(a - x, b - z) < r, S = this.story, w = this.w;
    if (this.race || this.catching) return A;
    for (const o of this.crowd.show || []) if (!o.v && o.d < 2.9 && o.open) A.push({ d: o.d, who: o.id, at: [o.x, o.z], text: o.id === 'you' ? 'Talk to yourself' : `Talk to ${FOLK[o.id].name.replace(/^(The Great|Old|Captain|Stoker|Madame|Professor|Inspector|Silent|Granny|Mr\.) /, (m) => (/Great|Silent|Captain|Stoker|Madame|Professor|Inspector/.test(m) ? '' : m)).split(' ').slice(0, 2).join(' ').replace(/^(Pip|Barnaby|Marguerite|Isolde|Ottoline|Bruno|Hattie|Mabel|Nettie|Vesper|Grimble|Quibble|Bramble|Cosmo|Sol) .*/, '$1')}`, go: () => this.talk(o.id) });
    for (const o of this.things.values()) { if (!near(o.x, o.z, o.show === 'horse' ? 3.4 : 2.3)) continue; if (!o.can && !o.use) continue; A.push(this.needs(o.can, o.act || CAN[o.can].verb, Math.hypot(o.x - x, o.z - z) - 1, () => this.useThing(o))); }
    for (const s of this.secrets) if (!w.secrets.includes(s.id) && near(s.x, s.z, 2.3)) A.push(this.needs(s.can, CAN[s.can].verb, Math.hypot(s.x - x, s.z - z), () => this.secret(s)));
    for (const l of LANTERNS) if (near(l.x, l.z, 2.6)) A.push({ d: 1.5, text: w.lanterns.includes(l.id) ? 'Travel by lantern' : 'Light the lantern', go: () => this.lantern(l) });
    for (const d of DOORS) if (near(d.at[0], d.at[1], 2.5)) A.push({ d: 1.6, text: `Go into ${LEVELS[d.ride].name}`, go: () => this.door(d) });
    for (const [id, spot] of Object.entries(GAMES)) if (near(SPOTS[spot][0], SPOTS[spot][1], 3)) A.push({ d: 2, text: GAME_INFO[id].verb, go: () => this.play(id) });
    if (near(SPOTS.prizes[0], SPOTS.prizes[1], 3.4)) A.push({ d: 2.2, text: 'Look at the prizes', go: () => this.open('shop') });
    RACES.forEach((r, i) => { if (near(r.start[0], r.start[1], 2.4)) A.push({ d: 1.8, text: `Race ${r.name}`, go: () => this.startRace(i) }); });
    for (const q of S.active) { const s = S.step(q); if (s.do === 'dance' && S.close(s, { x, z })) A.push({ d: 0.5, text: 'Dance', go: () => this.dance() }); if (s.night && s.do === 'go' && S.close(s, { x, z }) && !S.inTime(s, this.t)) A.push({ d: 0.6, text: 'Wait here a while', go: () => this.waitFor(s.night[0]) }); }
    // What the story is waiting for always gets a button, however crowded it is.
    const g = this.goal?.at, due = new Set(S.active.flatMap((q) => { const s = S.step(q); return s.do === 'game' ? [GAME_INFO[s.id].verb] : []; })); for (const a of A) { if (a.who && g && Math.hypot(a.at[0] - g[0], a.at[1] - g[1]) < 0.5) a.d -= 4; else if (due.has(a.text)) a.d -= 3; else if (a.who && this.marks.has(a.who)) a.d -= 2; }
    return A.sort((a, b) => a.d - b.d).slice(0, 3);
  }
  // A button that only works for the right mask. If you own one, it offers to put it on.
  needs(can, verb, d, go) {
    if (this.able(can)) return { d, text: verb, go }; const own = this.w.masks.filter((m) => CAN[can].masks.includes(m)).at(-1); if (own) return { d, text: `Put on the ${MASKS[maskNo(own)].name}`, go: () => { this.wearMask(maskNo(own)); this.G.me.play('wave'); } };
    const from = CAN[can].masks.map((m) => MASKS[maskNo(m)].name); return { d, text: verb, shut: true, go: () => { sfx('wrong'); say(`This needs ${CAN[can].need}. The ${from[0]}, the ${from[1]} or the ${from[2]} would do.`, 6); } };
  }
  drawActs() { const A = this.busy || UI.card || this.film ? [] : this.actions(), key = A.map((a) => a.text + (a.shut ? 1 : 0)).join('|'); this.acts = A; if (key === this.actsKey) return; this.actsKey = key; this.actsE.replaceChildren(...A.map((a, i) => h('button', { class: 'act' + (a.shut ? ' shut' : ''), type: 'button', onclick: () => { sfx('tap'); this.acts[i]?.go(); } }, a.text))); }

  useThing(o) { const m = this.things.get(o.k); if (!m || m.used) return; m.used = true; o.o.userData.set?.(true); sfx(o.can === 'glow' ? 'lamp' : o.can === 'strong' ? 'shut' : 'take'); this.G.me.play('wave'); this.story.event(o.use ? 'use' : 'get', o); this.stale = true; this.api.keep(); }
  secret(s) { const w = this.w; if (w.secrets.includes(s.id)) return; w.secrets.push(s.id); s.o.userData.set(true); const note = NOTES[w.secrets.length - 1]; w.tickets += 15; sfx(s.can === 'glow' ? 'lamp' : 'take'); this.G.me.play('wave'); this.story.event('count'); this.api.keep(); this.queue.push(() => card(h('h2', {}, `Page ${w.secrets.length} of ${NOTES.length}`), h('p', { class: 'note' }, note), h('p', { class: 'soft' }, 'From somebody\'s notebook. 15 tickets were tucked inside.'), h('div', { class: 'go' }, btn('Keep it', 'ticket', closeCard)))); }
  lantern(l) { const w = this.w; if (!w.lanterns.includes(l.id)) { w.lanterns.push(l.id); this.view.lanterns.find((q) => q.id === l.id).lit = true; sfx('lamp'); this.story.event('count'); this.api.keep(); say(w.lanterns.length === 2 ? 'Now you can step from one lit lantern to another.' : 'Lit. You can travel here from any lantern.', 5); return; } this.open('travel'); }
  travel(l) { closeCard(); this.film = { t: 0, len: 1.1, tick: (f) => { this.G.k = Math.sin(Math.min(1, f.t / f.len) * Math.PI) * 0.9; if (f.t > 0.5 && !f.moved) { f.moved = true; const c = this.ground.stand(l.x, l.z + 2.2), p = [((c % this.ground.W) + BOUNDS.x0 + 0.5), Math.floor(c / this.ground.W) + BOUNDS.z0 + 0.5]; this.jump(p[0], p[1]); this.yaw = 0; } } }; sfx('rewind'); }
  jump(x, z) { this.pos.x = x; this.pos.z = z; this.vel.x = this.vel.z = 0; this.G.me.place(x, z); this.snap = true; this.hist = []; this.stale = true; this.view.cull(true); this.sent = null; }
  door(d) {
    const S = this.story, n = d.ride, on = (id, i) => S.done(id) || (this.w.q[id]?.i ?? -1) >= i; if (n === 7 && !on('vane', 3)) { sfx('wrong'); say('The clock tower is locked. It opens near the end of the main story.', 5); return; } if (n === 15 && !on('you', 1)) { sfx('wrong'); say('This ride opens near the end of the main story.', 4); return; }
    this.api.ride(n);
  }
  windBack() {
    if (this.busy || UI.card || this.race || this.catching) return; if (this.hist.length < 15) { say('Walk around for a moment first, then try the clock button.', 4); return; } this.dropEcho(); const track = this.hist, p = track[0]; this.hist = []; const e = new Person(this.api.look(), { echo: AMBER }); this.root.add(e.root); this.echo = { p: e, track, t: 0 }; this.jump(p[0], p[1]); this.G.k = 0.9; sfx('rewind'); if (!this.windTold && this.w.twins.length) { this.windTold = true; say('You\'re back where you were, and your echo is doing it all again.', 5); }
  }
  dropEcho() { this.echo?.p.dispose(); this.echo = null; }
  waitFor(t) { this.film = { t: 0, len: 1.6, tick: (f) => { this.G.k = Math.sin(Math.min(1, f.t / f.len) * Math.PI) * 0.6; if (f.t > 0.8 && !f.moved) { f.moved = true; this.t = Math.max(this.t, t); } } }; sfx('tick'); }
  dance() { this.G.me.play('dance'); this.film = { t: 0, len: 3, tick: () => {}, done: () => this.story.event('dance', this.pos) }; sfx('jig'); }

  // ---- Midnight: everybody else goes back to the start of the night ----
  midnight(scripted = false) { this.film = { t: 0, len: 1.8, tick: (f) => { this.G.k = Math.sin(Math.min(1, f.t / f.len) * Math.PI) * 0.95; if (f.t > 0.9 && !f.moved) { f.moved = true; this.t = 0; this.w.night = (this.w.night || 0) + 1; this.stale = true; } }, done: () => { if (scripted || (this.w.night || 0) < 3) say(this.story.flag('dawn') ? 'Midnight. A brand new one.' : 'It\'s 11:54 again. Everybody else starts over. You keep everything.', 6); } }; sfx('midnight'); }
  finale() {
    this.jump(0, -86); this.party = true; this.crowd.party = true; closeCard(); say(''); this.G.hud.style.opacity = 0; const cap = h('div', { class: 'intro big' }, h('h2', {}, 'Midnight'), h('p', {}, 'And then, one minute past.')); sfx('midnight'); let n = 0; const C = [0xff5a6a, 0xffc050, 0xb070ff, 0x60d0ff, 0x80ff90];
    this.film = { t: 0, len: 17, cam: (f, eye, look) => { const a = -0.42 + f.t * 0.05, r = 25 - f.t * 0.3; eye.set(Math.sin(a) * r, 3.4 + f.t * 0.1, -92 + Math.cos(a) * r); look.set(0, 3 + Math.min(1, f.t / 9) * 6.5, -110); }, tick: (f, dt) => { this.dawn = Math.min(1, f.t / 11); if (f.t > 1.2 && !cap.isConnected) ui.append(cap); if (f.t > 6) cap.remove(); if (f.t > 1.5 + n * 0.55 && n < 24) { this.works.burst(Math.sin(n * 2.4) * 26, 24 + (n % 4) * 5, -122 - (n % 3) * 9, C[n % 5]); sfx('boom'); n++; } }, done: () => { cap.remove(); this.crowd.party = this.party = false; this.G.me.dancing = false; this.G.hud.style.opacity = 1; panels.ending(this); } };
  }

  // ---- Talking ----
  talk(id) {
    if (this.busy) return; const T = this.story.talk(id, this.t), f = FOLK[id], p = this.crowd.place(id, this.t), b = this.crowd.bodies.get(id); if (!b) return; if (!this.w.met.includes(id)) sfx('hello'); this.G.me.play('wave'); this.vel.x = this.vel.z = 0; say('');
    const name = f?.name || 'You', nameE = h('b', {}, name), textE = h('p', {}), more = h('div', { class: 'more' }), panel = h('div', { class: 'talk', role: 'dialog', 'aria-live': 'polite' }, nameE, textE, more); panel.addEventListener('click', (e) => { if (!e.target.closest('button')) step(); }); this.G.hud.style.visibility = 'hidden'; ui.append(panel);
    const Q = T.lines.slice(); let full = '', shown = 0, asking = null; this.talking = { id, p, size: b.size[1], panel, tick: (dt) => { if (shown < full.length) { const was = Math.floor(shown / 4); shown = Math.min(full.length, shown + dt * 55); textE.textContent = full.slice(0, Math.ceil(shown)); if (Math.floor(shown / 4) !== was && !f?.mute && full[0] !== '(') sfx('talk', this.talking.pitch); if (shown >= full.length) ask(); } } };
    const put = (line) => { const m = /^([a-z]+): (.*)$/s.exec(line), who = m && FOLK[m[1]] ? m[1] : id; full = who === id ? line : m[2]; nameE.textContent = who === id ? name : FOLK[who].name; this.talking.pitch = FOLK[who]?.pitch || 1; const at = this.crowd.place(who, this.t), o = this.crowd.bodies.get(who); if (at && o?.root.visible && Math.hypot(at[0] - this.pos.x, at[1] - this.pos.z) < 14) { this.talking.p = at; this.talking.who = who; this.talking.size = o.size[1]; } shown = 0; textE.textContent = ''; more.replaceChildren(); if (Math.random() < 0.35) b.play('wave'); };
    const ask = () => { if (!asking) { more.replaceChildren(h('i', { class: 'tapnext' })); return; } const opts = asking; asking = null; more.replaceChildren(...opts[1].map(([a, reply, ok]) => btn(a, 'choice', () => { if (ok === false) Q.unshift(reply, opts); else Q.unshift(reply); more.replaceChildren(); next(); }))); };
    const next = () => { if (!Q.length) { const fin = T; this.endTalk(); this.story.finish(fin, id); this.stale = true; this.api.keep(); return; } const l = Q.shift(); if (Array.isArray(l)) { asking = l; put(l[0]); } else put(l); };
    const step = () => { if (shown < full.length) { shown = full.length; textE.textContent = full; ask(); return; } if (more.querySelector('.choice')) return; sfx('tap'); next(); }; this.talking.step = step; next();
  }
  endTalk() { if (!this.talking) return; this.talking.panel.remove(); this.talking = null; if (this.G.hud) this.G.hud.style.visibility = ''; this.snapSoft = 0.6; }

  // ---- Races against your own best run ----
  startRace(i) {
    const r = RACES[i], best = this.w.races[i]; this.dropEcho(); this.jump(...r.start); this.yaw = Math.atan2(-(r.pts[0][0] - r.start[0]), -(r.pts[0][1] - r.start[1])); this.G.me.yaw = this.yaw + Math.PI; this.raceE = h('div', { class: 'timer' }, '3'); this.quitB = h('button', { class: 'act quit', type: 'button', onclick: () => { this.stopRace(); } }, 'Stop the race'); this.G.hud.append(this.raceE, this.quitB); this.race = { i, r, k: 0, t: -3, rec: [] }; if (best?.track) { const e = new Person(this.api.look(), { echo: AMBER }); this.root.add(e.root); this.race.ghost = e; this.race.track = best.track; e.place(...r.start); } say(best ? `Your best is ${best.time.toFixed(1)} seconds. There you are now, on the start line.` : `${r.name}. Gold is ${r.gold} seconds, silver is ${r.silver}.`, 4); this.starts.forEach((o) => (o.visible = false)); this.hoops();
  }
  hoops() { const { r, k } = this.race; this.next2.forEach((o, j) => { const p = r.pts[k + j]; o.visible = !!p; if (!p) return; const q = r.pts[k + j - 1] || r.start; o.position.set(p[0], 0, p[1]); o.rotation.y = Math.atan2(p[0] - q[0], p[1] - q[1]); o.userData.m.material.color.setRGB(j ? 0.6 : 2, j ? 0.3 : 0.85, j ? 0.1 : 0.12); }); const F = this.ground.field(...r.pts[k]); this.guide.show(this.ground.route(F, this.pos.x, this.pos.z, 70), this.pos.x, this.pos.z); }
  stopRace() { if (!this.race) return; this.race.ghost?.dispose(); this.race = null; this.raceE.remove(); this.quitB.remove(); this.next2.forEach((o) => (o.visible = false)); this.starts.forEach((o) => (o.visible = true)); this.actsKey = ''; this.stale = true; }
  raceTick(dt) {
    const R = this.race, was = R.t; R.t += dt; if (R.t < 0) { const n = Math.ceil(-R.t); if (Math.ceil(-was) !== n || was === -3) { this.raceE.textContent = n; sfx('tick', n); } return; } if (was < 0) sfx('bell'); this.raceE.textContent = R.t.toFixed(1); if (R.rec.length / 2 < R.t * 10) R.rec.push(Math.round(this.pos.x * 20), Math.round(this.pos.z * 20));
    if (R.ghost) { const f = R.t * 10, i = Math.min(R.track.length / 2 - 1, Math.floor(f)), j = Math.min(R.track.length / 2 - 1, i + 1), k = f - Math.floor(f), at = (o) => (R.track[i * 2 + o] + (R.track[j * 2 + o] - R.track[i * 2 + o]) * k) / 20, x = at(0), z = at(1); R.ghost.power.value = Math.min(1, Math.hypot(x - this.pos.x, z - this.pos.z) / 1.5); R.ghost.update(dt, x, z); }
    const p = R.r.pts[R.k]; if (Math.hypot(p[0] - this.pos.x, p[1] - this.pos.z) < 2.3) { R.k++; sfx('plate'); if (R.k < R.r.pts.length) this.hoops(); else this.raceDone(); }
    if (R.t > 120) { this.stopRace(); say('Out of time! Go back to the start to try again.', 4); }
  }
  raceDone() {
    const { i, r, t, rec } = this.race, w = this.w, old = w.races[i], medal = t <= r.gold ? 3 : t <= r.silver ? 2 : 1, first = !old, up = medal > (old?.medal || 0), better = !old || t < old.time; this.stopRace(); if (better) w.races[i] = { time: t, medal: Math.max(medal, old?.medal || 0), track: rec }; const tk = up ? [0, 15, 30, 50][medal] : better ? 8 : 4; w.tickets += tk; sfx('win'); this.story.event('count'); this.api.keep();
    this.queue.push(() => card(h('div', { class: `medal m${medal}` }), h('h2', {}, `${t.toFixed(1)} seconds`), h('p', {}, better && !first ? `You beat yourself by ${(old.time - t).toFixed(1)} seconds.` : first ? (medal === 3 ? 'Gold, first time out.' : `${['', 'Bronze', 'Silver'][medal]}. ${medal === 1 ? `Silver is ${r.silver}` : `Gold is ${r.gold}`} seconds.`) : `Your best is still ${old.time.toFixed(1)}. That one got away.`), h('p', { class: 'soft' }, `${tk} tickets`), h('div', { class: 'go' }, btn('Race again', 'ticket', () => { closeCard(); this.startRace(i); }), btn('Done', 'link', closeCard))));
  }

  // ---- Carnival games ----
  play(id) { if (this.busy) return; this.playing = id; say(''); this.G.hud.style.visibility = 'hidden'; this.dropEcho(); if (id === 'fireflies') { this.G.hud.style.visibility = ''; return this.catch(); } this.game = playGame(id, this, (score) => this.scored(id, score)); }
  endGame() { const g = this.game; this.game = null; g?.close(); this.G.me.root.visible = true; this.G.me.root.rotation.set(0, this.G.me.yaw, 0); this.G.me.root.position.y = 0; this.G.me.place(this.pos.x, this.pos.z); if (this.G.hud) this.G.hud.style.visibility = ''; this.snap = true; this.stale = true; }
  scored(id, score) {
    const w = this.w, L = MEDALS[id], was = w.best[id] || 0, rank = (s) => L.filter((v) => s >= v).length, m = rank(score), up = m > rank(was), tk = (up ? [0, 15, 30, 60][m] - [0, 15, 30, 60][rank(was)] : 0) + Math.min(10, Math.round((score / L[2]) * 8)); w.tickets += tk; this.story.event('game', { id, score }); this.story.event('count'); this.api.keep(); sfx(m ? 'win' : 'lost'); const I = GAME_INFO[id];
    card(m ? h('div', { class: `medal m${m}` }) : null, h('h2', {}, I.score(score)), h('p', {}, m === 3 ? 'Gold. They\'ll be talking about that one.' : `${['Bronze', 'Silver', 'Gold'][m]} is ${I.score(L[m]).toLowerCase()}.${score > was && was ? ' That\'s your best yet.' : ''}`), h('p', { class: 'soft' }, `${tk} tickets`), h('div', { class: 'go' }, btn('Play again', 'ticket', () => { closeCard(); this.endGame(); this.play(id); }), btn('Done', 'link', () => { closeCard(); this.endGame(); })));
  }
  catch() {
    const root = new THREE.Group(); this.root.add(root); const [cx, cz] = SPOTS.gardenSouth, mk = () => { const o = item('dew'); o.clear(); const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1) })); o.add(s); root.add(o); return o; }, place = (f) => { for (let i = 0; i < 60; i++) { const x = cx + (Math.random() - 0.5) * 24, z = cz - 6 + (Math.random() - 0.5) * 18; if (this.ground.cells[this.ground.cell(x, z)] === 0 && Math.hypot(x - this.pos.x, z - this.pos.z) > 4) { f.x = f.hx = x; f.z = f.hz = z; f.s = Math.random() * 9; return; } } f.x = f.hx = cx; f.z = f.hz = cz; };
    const L = Array.from({ length: 6 }, () => { const f = { o: mk() }; place(f); return f; }), e = h('div', { class: 'timer long' }, '45'); this.G.hud.append(e); say('Walk into the fireflies to catch them. Get as many as you can!', 3.5); this.catching = { t: 45, n: 0, root, e, tick: (dt) => { const c = this.catching; c.t -= dt; e.textContent = `${c.n} caught, ${Math.max(0, Math.ceil(c.t))} left`; for (const f of L) { f.s += dt; const fx = f.hx + Math.sin(f.s * 1.3) * 1.6, fz = f.hz + Math.cos(f.s * 0.9) * 1.6; f.x = fx; f.z = fz; f.o.position.set(fx, 1.1 + Math.sin(f.s * 3) * 0.25, fz); if (Math.hypot(fx - this.pos.x, fz - this.pos.z) < 1.15) { c.n++; sfx('take'); place(f); } } if (c.t <= 0) { root.removeFromParent(); e.remove(); this.catching = null; this.scored('fireflies', c.n); } } };
  }

  // ---- Every frame ----
  update(dt, wish) {
    const G = this.G, w = this.w, S = this.story; this.now += dt; const still = !!(UI.card || this.talking || this.game || this.film); this.flush();
    if (!still) { const slow = this.race?.t < 0 ? 0 : RUN, a = Math.min(1, dt * 12), s = Math.sin(this.yaw), c = Math.cos(this.yaw), vx = (c * wish.x + s * wish.z) * slow, vz = (-s * wish.x + c * wish.z) * slow; this.vel.x += (vx - this.vel.x) * a; this.vel.z += (vz - this.vel.z) * a; this.ground.move(this.pos, this.vel.x * dt, this.vel.z * dt); for (const o of this.crowd.show || []) if (!o.v && o.d < 0.8) { const dx = this.pos.x - o.x, dz = this.pos.z - o.z, l = Math.hypot(dx, dz) || 1; if (l < 0.75) this.ground.move(this.pos, (dx / l) * (0.75 - l), (dz / l) * (0.75 - l)); }
      if (this.now - (this.turned || -9) > 1.1) this.yaw -= wish.x * dt * 1.15 * (wish.z > 0.5 ? 0.6 : 1);
      if (!this.race && !this.catching && (this.t += dt) >= NIGHT) this.midnight(); if (this.timer) { this.timer.left -= dt; if (this.timer.left <= 0) { this.timer = null; if (w.items.cocoa) { delete w.items.cocoa; sfx('lost'); say('The cocoa went cold. Go back to Granny Clove for another.', 5); this.stale = true; } } if (this.timer && !w.items.cocoa) this.timer = null; }
      for (const o of this.things.values()) if (o.show === 'horse' && !o.used) { const dx = this.pos.x - o.x, dz = this.pos.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 1.3) { this.pos.x = o.x + (dx / d) * 1.3; this.pos.z = o.z + (dz / d) * 1.3; } }
      const H = this.hist; if (!H.length || this.now - this.histAt >= 0.1) { this.histAt = this.now; H.push([this.pos.x, this.pos.z]); if (H.length > 120) H.shift(); } }
    if (this.race && !still) this.raceTick(dt); if (this.catching && !still) this.catching?.tick(dt);
    if (this.film) { const f = this.film; f.t += dt; f.tick(f, dt); if (f.t >= f.len) { this.film = null; f.done?.(); } }
    ui.classList.toggle('film', !!this.film?.cam); { const o = SPOTS.organ, d = Math.hypot(o[0] - this.pos.x, o[1] - this.pos.z); organ(Math.max(0, 1 - d / 22) ** 1.4, !!this.game && this.playing === 'organ'); } if (this.game) this.game.tick(dt); this.talking?.tick(dt);
    if (!this.game?.moves) { G.me.dancing = !!this.party; G.me.update(dt, this.pos.x, this.pos.z, { face: this.talking ? Math.atan2(this.talking.p[0] - this.pos.x, this.talking.p[1] - this.pos.z) : null }); }
    if (!still && G.me.sp > 2 && (this.foot = (this.foot || 0) + dt * G.me.sp) > 1.9) { this.foot = 0; sfx('step'); }
    if (this.echo) { const e = this.echo; e.t += dt; const f = e.t * 10, i = Math.min(e.track.length - 1, Math.floor(f)), j = Math.min(e.track.length - 1, i + 1), k = Math.min(1, f - i), x = e.track[i][0] + (e.track[j][0] - e.track[i][0]) * k, z = e.track[i][1] + (e.track[j][1] - e.track[i][1]) * k; e.x = x; e.z = z; const d = Math.hypot(x - this.pos.x, z - this.pos.z), end = e.track.length / 10 + 9; e.p.power.value += ((e.t > end - 1.5 ? 0.15 : d < 0.6 ? 0.3 : 1) - e.p.power.value) * Math.min(1, dt * 6); e.p.update(dt, x, z); if (e.t > end) this.dropEcho(); }
    this.crowd.update(dt, this.t, this.pos.x, this.pos.z, this.talking?.id, !!this.party || (S.flag('gathered') && !S.flag('dawn') && this.pos.z < -70)); if (this.talking) for (const o of this.crowd.show) if (o.v) o.b.root.visible = false; if (this.game) for (const o of this.crowd.show) if (o.d < 9) o.b.root.visible = false; this.world(dt); this.net(dt); this.drawHud(dt);
  }
  world(dt) {
    const { x, z } = this.pos, w = this.w, S = this.story, t = this.now;
    if (!UI.card && !this.busy) {
      this.mins.forEach(([a, b], i) => { if (Math.abs(a - x) < 1.1 && Math.abs(b - z) < 1.1 && !w.minutes.includes(i)) { w.minutes.push(i); w.tickets += 2; sfx('minute'); const n = w.minutes.length; say(n === 1 ? 'A lost minute! Each one is worth 2 tickets, and Professor Quibble in the square gives prizes for them.' : n === 60 ? 'That\'s all sixty. Take them to Professor Quibble for the last prize.' : n === 10 || n === 30 ? `${n} lost minutes. Professor Quibble will want to see those.` : `${n} lost minutes. 2 more tickets.`, n === 1 ? 8 : n === 10 || n >= 30 && n % 30 === 0 ? 5 : 2.5); S.event('count'); this.api.keep(); } });
      for (const o of this.things.values()) if (!o.can && !o.use && !o.used && Math.hypot(o.x - x, o.z - z) < 1.5) { o.used = true; o.o.removeFromParent(); sfx('take'); S.event('get', o); this.stale = true; this.api.keep(); }
      if ((this.polled = (this.polled || 0) + dt) > 0.25) { this.polled = 0; if (S.event('at', { x, z, t: this.t })) this.stale = true; }
      // Echo locks: two plates, two different people.
      const who = [this.pos, ...(this.echo?.x !== undefined ? [this.echo] : []), ...[...this.G.peers.values()].map((p) => p.at).filter(Boolean)]; for (const q of this.view.twins) { if (Math.hypot(q.chest[0] - x, q.chest[1] - z) > 26) continue; const on = [q.a, q.b].map(([a, b]) => who.some((p) => Math.hypot(p.x - a, p.z - b) < 0.95)); if (!q.open) for (const i of [0, 1]) if (on[i] && !q.down?.[i]) sfx('plate'); q.down = on; if (on[0] && on[1] && !q.open) { q.open = true; w.twins.push(q.id); w.tickets += 25; sfx('win'); this.told = ''; this.windB.classList.remove('ask'); say('You and your echo opened it together! 25 tickets.', 5); S.event('count'); this.api.keep(); } }
    }
    if (this.stale && !this.talking) this.refresh(); this.route(); this.coach(dt); this.practice(); this.guide.update(t, x, z); this.hours.update(t, x, z, w.minutes);
    for (const o of this.things.values()) { o.o.visible = Math.hypot(o.x - x, o.z - z) < 60; if (o.o.visible) o.o.userData.tick?.(t, dt); } for (const o of this.leftovers || []) o.o.userData.tick?.(t, dt); for (const s of this.secrets) { s.o.visible = Math.hypot(s.x - x, s.z - z) < 48; if (s.o.visible) s.o.userData.tick(t, dt); } for (const o of [...this.starts, ...this.next2]) o.userData.m.rotation.z = t * 0.4; if (!this.race) this.starts.forEach((o, i) => (o.visible = Math.hypot(RACES[i].start[0] - x, RACES[i].start[1] - z) < 60));
    // Marks over heads.
    const g = this.goal?.at; for (const [id, m] of this.marks) { const o = this.crowd.show?.find((p) => p.id === id); m.s.visible = !!o && !this.talking && !this.film; if (o) m.s.position.set(o.x, 2.15 * o.b.size[1] + 0.35 + Math.sin(t * 2.4) * 0.06, o.z); } this.arrow.visible = !!g && !this.race && !this.busy && Math.hypot(g[0] - x, g[1] - z) < 26 && ![...this.marks.keys()].some((id) => { const o = this.crowd.show?.find((p) => p.id === id); return o && Math.hypot(o.x - g[0], o.z - g[1]) < 1; }); if (this.arrow.visible) this.arrow.position.set(g[0], 2.7 + Math.sin(t * 3) * 0.12, g[1]);
    // The Ghost Line runs through every forty-five seconds, and Nettie's rocket goes up at 11:59.
    const p = (this.t % 45) / 45, nose = 20 + p * 45 * 11; this.train = p * 45 * 11 < 160 ? nose : null; if (S.flag('fireworks') && this.t > 303 && this.t < 340) { this.boom = (this.boom || 0) - dt; if (this.boom < 0) { this.boom = 0.7 + Math.random() * 0.8; const c = [0xb060ff, 0xffc050, 0xff5a7a, 0x60d0ff][Math.floor(Math.random() * 4)]; this.works.burst(SPOTS.fireworks[0] + (Math.random() - 0.5) * 22, 24 + Math.random() * 12, SPOTS.fireworks[1] - 6 + (Math.random() - 0.5) * 16, c); if (Math.hypot(SPOTS.fireworks[0] - x, SPOTS.fireworks[1] - z) < 110) sfx('boom'); } } this.works.update(dt);
    this.view.update(dt, t, x, z, { left: NIGHT - this.t, train: this.train }); const a = areaAt(x, z), S2 = this.stage; place(a?.id); const F = new THREE.Color(a?.fog || 0x2a2148); if (this.dawn) F.lerp(new THREE.Color(0xe08a6a), this.dawn); S2.scene.fog.color.lerp(F, Math.min(1, dt * 1.2)); S2.skyM.uniforms.fog.value.copy(S2.scene.fog.color); S2.moon.color.set(0x9fb0ff).lerp(new THREE.Color(0xffb080), this.dawn || 0); S2.moon.intensity = 1.5 + (this.dawn || 0) * 1.6; S2.sky.intensity = 0.62 + (this.dawn || 0) * 1.05;
    if (a && a !== this.area) { const was = this.area; this.area = a; if (was || !this.first) { this.areaE?.remove(); this.areaE = h('div', { class: 'intro place' }, h('h2', {}, a.name)); if (!this.busy) ui.append(this.areaE); const e = this.areaE; setTimeout(() => e.remove(), 3000); } }
    // Somebody strolling past says what they always say.
    if (!this.busy && this.now > (this.murmurAt || 6)) { const o = this.crowd.show?.find((p) => p.v && p.d < 3.2); if (o) { this.murmurAt = this.now + 14; this.bubble = { o: o.id, until: this.now + 3.6, e: h('div', { class: 'bubble' }, this.story.flag('dawn') ? ['It\'s tomorrow! Look at it!', 'I\'ve finished my candyfloss. Finally.', 'Same time next week?'][o.v.n % 3] : this.crowd.murmur(o.v.n + Math.floor(this.now / 60))) }; this.bubble.e.style.opacity = 0; ui.append(this.bubble.e); } }
    if (this.bubble) { const o = this.crowd.show?.find((p) => p.id === this.bubble.o); if (!o || this.now > this.bubble.until || this.busy) { this.bubble.e.remove(); this.bubble = null; } else { const v = new THREE.Vector3(o.x, 2.35, o.z).project(this.stage.cam); this.bubble.e.style.opacity = v.z < 1 ? 1 : 0; this.bubble.e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`; } }
  }
  drawHud() { const text = this.timer ? `Hot for ${Math.ceil(this.timer.left)}` : clockText(this.t); if (this.clockT !== text) { this.clockT = text; this.clockE.textContent = text; this.clockE.classList.toggle('late', this.timer ? this.timer.left < 6 : this.t > NIGHT - 15); } this.windB.hidden = !this.story.done('pip'); this.drawActs(); }
  camera(dt, eye, look) {
    const G = this.G, T = this.talking, tall = this.stage.tall; if (this.film?.cam) { this.film.cam(this.film, eye, look); return this.snap ? ((this.snap = false), 99) : 1.6; } if (this.game?.cam) { this.game.cam(eye, look, tall); G.me.root.visible = !!this.game.moves; return 6; }
    if (T) { const s = T.size; if (T.seen !== T.p) { T.seen = T.p; T.view = this.angle(T.p, tall ? 3.1 : 2.8); } eye.set(T.p[0] + Math.sin(T.view.a) * T.view.d, 1.62 * s + 0.1, T.p[1] + Math.cos(T.view.a) * T.view.d); this.crowd.lookTo = { id: T.who || T.id, a: T.view.a - 0.22 }; look.set(T.p[0], (tall ? 1.18 : 1.3) * s, T.p[1]); G.me.root.visible = false; return 5; } this.crowd.lookTo = null; G.me.root.visible = true;
    const far = this.w.far || 1, want = 7.8 * far + (this.race ? 1 : 0), tilt = Math.max(this.tilt, Math.min(0.62, 0.3 + (far - 1) * 0.24) * (far > 1 ? 1 : 0)), s = Math.sin(this.yaw), c = Math.cos(this.yaw), cp = Math.cos(tilt), sp = Math.sin(tilt); let d = want; for (let q = 0.7; q < want; q += 0.3) { const px = this.pos.x + s * cp * q, pz = this.pos.z + c * cp * q, py = 1.45 + sp * q; if ((this.tall.get(Math.floor(px / 6) * 1000 + Math.floor(pz / 6)) || []).some((o) => py < o.top + 0.2 && py > o.low - 0.3 && gap(o, px, pz) < 0.3)) { d = Math.max(1.6, q - 0.45); break; } }
    this.dist += (d - this.dist) * Math.min(1, dt * (d < this.dist ? 14 : 2.2)); d = this.dist; eye.set(this.pos.x + s * cp * d, 1.45 + sp * d, this.pos.z + c * cp * d); look.set(this.pos.x - s * 0.8, 1.45, this.pos.z - c * 0.8); if (this.snap) { this.snap = false; this.dist = want * 0.9; return 99; } this.snapSoft = Math.max(0, (this.snapSoft || 0) - dt); return this.snapSoft ? 7 : 16;
  }

  // The clearest side to see somebody's face from, starting from where you stand.
  angle(p, far) { const a0 = Math.atan2(this.pos.x - p[0], this.pos.z - p[1]) + 0.3; let best = { a: a0, d: 1.7 }, m = -1; for (const o of [0, -0.6, 0.6, -1.1, 1.1, -1.7, 1.7, -2.4, 2.4, 3.1]) { let d = 0.6; for (; d < far + 0.5; d += 0.2) { const x = p[0] + Math.sin(a0 + o) * d, z = p[1] + Math.cos(a0 + o) * d; if ((this.tall.get(Math.floor(x / 6) * 1000 + Math.floor(z / 6)) || []).some((c) => c.low < 1.8 && c.top > 1.2 && gap(c, x, z) < 0.25)) break; } const v = Math.min(far, d - 0.5) - Math.abs(o) * 0.25; if (v > m) { m = v; best = { a: a0 + o, d: Math.max(1.5, Math.min(far, d - 0.5)) }; } } return best; }

  // ---- Friends in the same fair: where they are, twice a second, and nothing at all while they stand still ----
  net(dt) {
    const G = this.G; if (!G.room) return; this.sendIn = (this.sendIn || 0) - dt; this.batch ||= []; this.sampleIn = (this.sampleIn || 0) - dt; if (this.sampleIn <= 0) { this.sampleIn += 0.1; if (this.sampleIn < 0) this.sampleIn = 0; this.batch.push(Math.round(this.pos.x * 50), Math.round(this.pos.z * 50)); }
    if (this.batch.length >= 10) { const a = this.batch; this.batch = []; const p = a[a.length - 2] + ',' + a[a.length - 1], still = this.sent === p && a.every((v, i) => v === a[a.length - 2 + (i % 2)]); if (!still || this.now - (this.sentAt || 0) > 4) { this.sent = p; this.sentAt = this.now; G.room.send('r', { a }); } }
    for (const [k, p] of G.peers) { if (!p.q) continue; p.clock = (p.clock || 0) + dt * (p.q.length > 14 ? 1.4 : 1); while (p.clock >= 0.1 && p.q.length > 1) { p.clock -= 0.1; p.from = p.q.shift(); } const a = p.from || p.q[0], b = p.q[0], f = Math.min(1, p.clock / 0.1); if (p.q.length <= 1) p.clock = Math.min(p.clock, 0.1); if (!a) continue; const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; p.at = { x, z }; p.person.root.visible = Math.hypot(x - this.pos.x, z - this.pos.z) < 45 && !this.talking; p.person.update(dt, x, z); if (!p.tagE) { const m = G.room.people.find((q) => q.key === k); p.tagE = h('div', { class: 'who1', style: `--c:${PEERS[Math.max(0, G.room.people.indexOf(m)) % 4]}` }, m ? nameOf(m.word, m.mask) : ''); ui.append(p.tagE); } const v = new THREE.Vector3(x, 2.25, z).project(this.stage.cam); p.tagE.style.display = v.z < 1 && p.person.root.visible && !UI.card ? '' : 'none'; p.tagE.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`; }
  }
  heard(d, p) { if (!Array.isArray(d.a) || d.a.length > 20 || d.a.length % 2 || !d.a.every(Number.isInteger)) return; p.q ||= []; for (let i = 0; i < d.a.length; i += 2) { const x = d.a[i] / 50, z = d.a[i + 1] / 50; if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return; p.q.push([x, z]); } if (p.q.length > 40) p.q.splice(0, p.q.length - 10); }
}
