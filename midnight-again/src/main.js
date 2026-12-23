import '@fontsource/limelight/400.css';
import '@fontsource-variable/figtree';
import './style.css';
import * as THREE from 'three';
import { LEVELS, HZ, hasStranger } from './levels.js';
import { Sim, Recorder, SPEED, at, helps } from './sim.js';
import { Stage } from './stage.js';
import { Ride } from './ride.js';
import { loadPeople, Person, MASKS } from './people.js';
import { WORDS, nameOf } from './names.js';
import { stranger, leaveEcho, usedEcho, news, Room, newCode, cleanCode, MAX_FRIENDS } from './net.js';
import { wake, sfx, soundOn, setSound } from './audio.js';

const Q = new URLSearchParams(location.search), TEST = Q.has('test');
const AMBER = new THREE.Color(1, 0.62, 0.24), VIOLET = new THREE.Color(0.62, 0.42, 1), PEERS = ['#7fe0d0', '#ff9a8a', '#ffd76a', '#b7a0ff'];
const save = { done: 0, mask: 0, word: Math.floor(Math.random() * WORDS.length), ...JSON.parse(localStorage.getItem('ma-save') || '{}') };
const keep = () => localStorage.setItem('ma-save', JSON.stringify(save)); keep();

// ---- Small page helpers. Text always goes in as text, never as HTML ----
const ui = document.getElementById('ui');
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k === 'class' ? (e.className = v) : v !== false && v != null && e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat().filter((k) => k != null && k !== false)); return e; };
const icon = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const [k, v] of Object.entries({ d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v); s.append(p); return s; };
const IC = { wind: 'M4 5v5h5M4.600 10A8.200 8.200 0 1 1 4 14M12 8v5l3 2', menu: 'M5 7h14M5 12h14M5 17h14', x: 'M6 6l12 12M18 6L6 18', wave: 'M8 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4.500-1.500-6-4.500L3.500 12.500a1.500 1.500 0 0 1 2.600-1.400L8 13.500' };
const btn = (text, cls, fn, more = {}) => h('button', { class: cls, type: 'button', onclick: () => { wake(); sfx('tap'); fn(); }, ...more }, text);
const card = (...kids) => { const s = h('div', { class: 'sheet' }, h('div', { class: 'card scroll', role: 'dialog' }, ...kids)); closeCard(); ui.append(s); G.card = s; s.querySelector('button:not(.x), input')?.focus({ preventScroll: true }); return s; };
const closeCard = () => { G.card?.remove(); G.card = null; };
const cardTop = (title, close) => h('div', { class: 'top' }, h('h2', {}, title), close && h('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: () => { sfx('tap'); close(); } }, icon(IC.x)));

const G = { mode: 'load', echoes: [], peers: new Map(), night: 0, input: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, card: null, room: null, t: 0, k: 0 };
if (TEST) window.__ma = G;

// ---- Starting up ----
const loading = h('div', { class: 'load' }, h('h2', {}, 'Midnight Again'), h('p', {}, 'Lighting the lamps')); ui.append(loading);
let stage;
async function start() {
  try { await Promise.all([loadPeople(new URL('models/person.glb', document.baseURI).href), document.fonts.load('40px Limelight')]); stage = new Stage(document.getElementById('view')); } catch (e) { console.error(e); loading.lastChild.textContent = 'This phone or browser can\'t draw the fair. Try a newer browser.'; return; }
  const join = cleanCode(Q.get('room') || location.hash.replace('#', ''));
  title(); requestAnimationFrame(frame); setTimeout(() => { loading.style.opacity = 0; setTimeout(() => loading.remove(), 600); }, 250);
  if (join.length === 8) joinRoom(join);
  else news().then((n) => { if (n?.helped > (save.helped || 0) && G.mode === 'title') { G.news.textContent = n.helped - (save.helped || 0) === 1 ? 'While you were away, your echo helped somebody out.' : `While you were away, your echoes helped ${n.helped - (save.helped || 0)} people out.`; save.helped = n.helped; keep(); } });
}

function build(n, { shared = false } = {}) {
  G.ride?.dispose(); for (const e of G.echoes) e.person.dispose(); for (const p of G.peers.values()) p.person?.dispose(); G.guest?.person?.dispose(); G.echoes = []; G.guest = null; G.peers.clear();
  G.n = n; G.lv = LEVELS[n]; G.sim = new Sim(G.lv, { shared }); G.ride = new Ride(G.lv, G.sim); stage.scene.add(G.ride.root); stage.mood(G.ride.look, G.ride); G.night = 0;
  if (!G.me || G.me.mask !== save.mask) { G.me?.dispose(); G.me = new Person(save.mask); stage.scene.add(G.me.root); }
  G.pos = { x: G.sim.start.x, z: G.sim.start.z }; G.me.place(G.pos.x, G.pos.z); G.me.yaw = Math.PI;
}
const addPerson = (mask, echo) => { const p = new Person(mask, { echo }); stage.scene.add(p.root); return p; };

// ---- Title ----
function title() {
  leaveRoom(); clearHud(); closeCard(); G.mode = 'title'; build(0); G.pos = { x: 0, z: G.sim.start.z - 3 }; G.me.place(G.pos.x, G.pos.z); G.swoop = 0; G.me.yaw = 0.25;
  G.news = h('p', {}, 'The same twenty seconds, over and over. Everything you did stays behind to help.');
  G.screen = h('div', { class: 'title' }, h('h1', {}, 'Midnight', h('br'), 'Again'), G.news, h('div', { class: 'menu' }, btn(save.done ? 'Keep going' : 'Go in', 'ticket', () => (save.done ? rides() : begin(0))), btn('Bring a friend', 'ticket red', friends), btn(`You are ${nameOf(save.word, save.mask)}`, 'link', masks, { id: 'who' }), h('div', { class: 'foot' }, soundButton(), h('a', { class: 'link', href: './privacy.html' }, 'Privacy and parents'))));
  ui.append(G.screen);
}
const soundButton = () => { const b = btn(soundOn() ? 'Sound is on' : 'Sound is off', 'link', () => { setSound(!soundOn()); b.textContent = soundOn() ? 'Sound is on' : 'Sound is off'; }); return b; };
function masks() {
  const pick = (i) => { save.mask = i; keep(); G.me.dispose(); G.me = new Person(i); stage.scene.add(G.me.root); G.me.place(G.pos.x, G.pos.z); G.me.yaw = 0.25; G.me.play('wave'); label(); draw(); }, label = () => { const w = document.getElementById('who'); if (w) w.textContent = `You are ${nameOf(save.word, save.mask)}`; name.textContent = nameOf(save.word, save.mask); };
  const name = h('p', { class: 'soft' }, nameOf(save.word, save.mask)), grid = h('div', { class: 'masks' }), draw = () => grid.replaceChildren(...MASKS.map((m, i) => btn(m.name, '', () => pick(i), { 'aria-pressed': String(i === save.mask) })));
  draw(); card(cardTop('Pick a mask', closeCard), name, grid, h('div', { class: 'go' }, btn('Another name', 'link', () => { save.word = (save.word + 1 + Math.floor(Math.random() * (WORDS.length - 1))) % WORDS.length; keep(); label(); }), btn('Done', 'ticket', closeCard)));
}
function rides(pickFor = null) {
  const go = (i) => { closeCard(); pickFor ? pickFor(i) : begin(i); };
  card(cardTop('Tonight\'s rides', closeCard), h('div', { class: 'rides' }, LEVELS.map((l, i) => btn([h('b', {}, String(i + 1)), h('span', {}, l.name), h('i', {}, i < save.done ? 'Escaped' : i === save.done ? 'Next' : 'Closed')], '', () => go(i), { disabled: i > save.done && !TEST }))));
}

// ---- Playing ----
function hud() {
  clearHud(); const e = h('div', { class: 'echoes', 'aria-label': 'Echoes' }, Array.from({ length: G.lv.echoes }, () => h('i')));
  G.windB = h('button', { class: 'round wind', type: 'button', 'aria-label': 'Wind the night back', onclick: () => { wake(); windBack(); } }, icon(IC.wind));
  G.hud = h('div', { class: 'hud' }, h('div', { class: 'bar' }, e, (G.clockE = h('div', { class: 'clock' }, '11:59')), h('button', { class: 'round', type: 'button', 'aria-label': 'Menu', onclick: () => { sfx('tap'); pause(); } }, icon(IC.menu))),
    h('div', { class: 'keys' }, G.room && h('button', { class: 'round', type: 'button', 'aria-label': 'Wave', onclick: () => { wake(); G.me.play('wave'); G.waved = true; sfx('hello'); G.room.send('em', { e: 'wave' }); } }, icon(IC.wave)), G.windB)); G.dots = e; ui.append(G.hud); drawDots(); rest();
}
function clearHud() { G.hud?.remove(); G.hud = null; G.screen?.remove(); G.screen = null; G.sayE?.remove(); G.sayE = null; G.introE?.remove(); G.introE = null; G.stick?.remove(); G.stick = null; }
const drawDots = () => { const mine = G.echoes.filter((e) => e.mine).length; [...(G.dots?.children || [])].forEach((d, i) => d.classList.toggle('on', i < mine)); };
function say(text, secs = 5, violet = false) { G.sayE?.remove(); G.sayE = null; clearTimeout(G.sayT); if (!text) return; G.sayE = h('div', { class: 'say' + (violet ? ' v' : ''), role: 'status' }, h('span', {}, text)); ui.append(G.sayE); G.sayT = setTimeout(() => { G.sayE?.remove(); G.sayE = null; }, secs * 1000); }

function begin(n, { leave = false } = {}) {
  closeCard(); clearHud(); build(n, { shared: leave || !!G.room }); G.leave = leave; hud(); G.fetching = !leave && !G.room && hasStranger(G.lv) ? stranger(n) : null;
  G.introE = h('div', { class: 'intro' }, h('h2', {}, leave ? 'Leave an echo' : G.lv.name), h('p', {}, leave ? 'One night. Hold the violet plate as long as you can.' : G.lv.note)); ui.append(G.introE); setTimeout(() => { G.introE?.remove(); G.introE = null; }, 3600);
  G.swoop = 1; G.sent = 0; if (!G.room) nextNight(); else G.mode = 'wait';
}
async function nextNight() {
  G.night++; G.sim.reset(); G.rec = new Recorder(); G.pos = { x: G.sim.start.x, z: G.sim.start.z }; if (G.room) { const i = Math.max(0, G.room.people.findIndex((p) => p.key === G.room.key)); G.pos.x += [0, 0.55, -0.55, 0][i]; G.pos.z -= i === 3 ? 0.55 : 0; }
  G.me.place(G.pos.x, G.pos.z); G.me.yaw = Math.PI; G.vel.x = G.vel.z = 0; G.mode = 'play'; G.since = performance.now(); G.lastTick = 99; G.whistle = 0; G.ready = new Set(); G.windB?.classList.remove('set', 'ask'); G.sent = 0; G.plateFor = 0; G.wasWrong = false;
  for (const p of G.peers.values()) { p.track = []; }
  G.old = { down: {}, open: {}, lit: {}, by: null };
  if (G.leave) { G.hintAt = 3.7; return; }
  // The stranger turns up on the second night, once you've met the lock.
  if (G.fetching && G.night === 2 && !G.guest) { const s = await G.fetching; if (s && !G.guest && G.lv === LEVELS[G.n]) { G.guest = { id: 'stranger', ...s, person: addPerson(s.mask, VIOLET) }; G.guest.person.root.visible = true; } }
  const k = Math.min(G.night - 1, G.lv.hints.length - 1); const met = G.guest && G.night === 2, night = G.night, lv = G.lv;
  const text = met ? (G.guest.keeper ? 'That\'s the Fairkeeper\'s echo, holding the lock. Follow their timing.' : `That's ${nameOf(G.guest.word, G.guest.mask)}, a real person, on another night. Follow their timing.`) : G.lv.hints[k];
  if (G.night <= G.lv.hints.length + 1) setTimeout(() => G.mode === 'play' && G.night === night && G.lv === lv && say(text, 6.5, !!met), G.night === 1 ? 3500 : 500);
}
function windBack() {
  if (G.mode !== 'play' || G.sim.t < 0.6) return;
  if (G.room && G.room.others().length) { if (G.ready.has(G.room.key)) return; G.ready.add(G.room.key); G.windB.classList.add('set'); G.room.send('rw'); say('Waiting for everybody to be ready.', 3); allReady(); return; }
  endNight();
}
const allReady = () => { if (G.mode === 'play' && G.room?.host && G.room.people.every((p) => G.ready.has(p.key))) { G.room.send('end', { n: G.night }); endNight(); } };

function endNight() {
  if (G.mode !== 'play') return; const track = G.rec.a.slice(); G.mode = 'rewind'; G.back = 0; G.endT = G.sim.t; G.myLast = track; say('');
  if (G.sim.t > G.lv.time - 0.2) sfx('midnight'); sfx('rewind');
  if (G.leave) { setTimeout(() => leftEcho(track), 1000); return; }
  if (track.length >= HZ) { addEcho({ id: (G.room?.key || 'me') + '#' + G.night, mine: true, owner: G.room?.key || 'me', mask: save.mask, track }); G.room?.send('trk', { n: G.night, a: track }); }
}
function addEcho(e) {
  const room = G.room && G.room.people.length > 1, limit = room ? Math.min(G.lv.echoes, Math.floor(6 / G.room.people.length) || 1) : G.lv.echoes;
  if (G.echoes.some((o) => o.id === e.id)) return; e.person = addPerson(e.mask, e.mine ? AMBER : new THREE.Color(PEERS[Math.max(0, G.room.people.findIndex((p) => p.key === e.owner)) % 4])); e.person.root.visible = false; G.echoes.push(e);
  const his = G.echoes.filter((o) => o.owner === e.owner); if (his.length > limit) { const old = his[0]; old.person.dispose(); G.echoes.splice(G.echoes.indexOf(old), 1); if (e.mine) setTimeout(() => say(limit === 1 ? 'Only one echo fits here. The old one has faded.' : 'Your oldest echo has faded.', 4), 1600); }
  drawDots();
}

function won(by = null) {
  if (G.mode !== 'play') return; G.mode = 'won'; G.wonT = 0; say(''); sfx('win'); if (G.room && !by) G.room.send('win');
  if (G.n >= save.done) { save.done = Math.max(save.done, G.n + 1); keep(); }
  if (G.guest && !G.guest.keeper) usedEcho(G.guest.id, false);
  setTimeout(() => {
    const last = G.n === LEVELS.length - 1, guest = G.guest, nights = G.night === 1 ? 'on the first night' : `in ${G.night} nights`, host = !G.room || G.room.host;
    const thanks = guest && !guest.keeper && btn(`Thank ${nameOf(guest.word, guest.mask)}`, 'ticket dark', () => { usedEcho(guest.id, true); thanks.textContent = 'They\'ll hear about it'; thanks.disabled = true; });
    const next = last ? btn('Back to the gate', 'ticket', () => (G.room ? leaveRoom() : 0, title())) : btn('Next ride', 'ticket', () => (G.room ? hostStart(G.n + 1) : begin(G.n + 1)));
    const leave = guest && btn('Leave an echo for somebody', 'ticket red', () => begin(G.n, { leave: true }));
    clearHud(); card(h('h2', {}, last ? 'Midnight, at last' : 'You\'re out'),
      last ? h('p', {}, 'Nobody was ever trapped here. Somebody was holding the clock still, so that no one would have to go home alone. It lets go a little each time a stranger helps a stranger.') : h('p', {}, by ? `${by} found the way out ${nights}, with everybody's help.` : `You left ${G.lv.name} ${nights}${G.echoes.length ? `, with ${G.echoes.length === 1 ? 'an echo' : `${G.echoes.length} echoes`} to thank` : ''}.`),
      guest && h('p', { class: 'soft' }, guest.keeper ? 'The Fairkeeper held the lock for you. No visitor has left an echo here yet, so you could be the first.' : `${nameOf(guest.word, guest.mask)} held the lock for you, on another night.`),
      h('div', { class: 'go' }, thanks, leave, host ? next : h('p', { class: 'soft' }, 'Waiting for your friend to pick the next ride.'), btn(G.room ? 'Leave the room' : 'All the rides', 'link', () => (G.room ? title() : (title(), rides())))));
  }, 1700);
}
async function leftEcho(track) {
  clearHud(); const secs = helps(G.lv, track);
  if (secs < 3) { card(h('h2', {}, 'Not quite long enough'), h('p', {}, 'Your echo needs to hold the violet plate for at least three seconds, or the next person won\'t make it.'), h('div', { class: 'go' }, btn('Try again', 'ticket', () => begin(G.n, { leave: true })), btn('Skip it', 'link', () => (G.n + 1 < LEVELS.length ? begin(G.n + 1) : title())))); return; }
  const r = await leaveEcho(G.n, save.word, save.mask, track);
  card(h('h2', {}, r?.ok ? 'Your echo is at the fair' : 'The fair didn\'t hear that'), h('p', {}, r?.ok ? `Somebody you'll never meet will find ${nameOf(save.word, save.mask)} holding the lock for ${Math.round(secs)} seconds. We'll tell you when it helps.` : 'Your echo couldn\'t be saved. Check your connection and try again later.'), h('div', { class: 'go' }, btn(G.n + 1 < LEVELS.length ? 'Next ride' : 'Back to the gate', 'ticket', () => (G.n + 1 < LEVELS.length ? begin(G.n + 1) : title()))));
}
function pause() {
  if (G.card) return closeCard(); G.paused = !G.room; const back = () => { closeCard(); G.paused = false; };
  const c = card(cardTop(G.lv.name, back), h('div', { class: 'go' }, btn('Keep playing', 'ticket', back), !G.room && !G.leave && btn('Forget my echoes and start over', 'ticket dark', () => { back(); begin(G.n); }), soundButton(), btn(G.room ? 'Leave the room' : 'Leave the ride', 'link', () => { G.paused = false; title(); })));
  c.addEventListener('click', (e) => e.target === c && back());
}

// ---- Friends ----
function friends() {
  const err = h('p', { class: 'err' }), inp = h('input', { maxlength: 8, placeholder: 'Code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Room code', oninput: () => { inp.value = cleanCode(inp.value); if (inp.value.length === 8) joinRoom(inp.value); }, onkeydown: (e) => e.stopPropagation() });
  card(cardTop('Bring a friend', closeCard), h('p', {}, `Up to ${MAX_FRIENDS} of you, each on your own phone. Everybody leaves echoes, and everybody can use them.`), h('div', { class: 'go' }, btn('Start a room', 'ticket', () => joinRoom(newCode(), true))), h('p', {}, 'Or type a friend\'s code'), inp, err); inp.blur();
}
async function joinRoom(code, mine = false) {
  leaveRoom(); const err = h('p', { class: 'err' }), who = h('ul', { class: 'who' }), go = h('div', { class: 'go' }), link = `${location.origin}${location.pathname}#${code}`;
  const share = btn('Send the link', 'ticket red', async () => { try { if (navigator.share) await navigator.share({ title: 'Midnight Again', text: 'Meet me at the fair before midnight.', url: link }); else { await navigator.clipboard.writeText(link); share.textContent = 'Link copied'; } } catch { /* closed the share sheet */ } });
  const drawLobby = () => { if (!G.lobby || !G.room) return; who.replaceChildren(...G.room.people.map((p, i) => h('li', { style: `--c:${PEERS[i % 4]}` }, nameOf(p.word, p.mask) + (p.key === G.room.key ? ', that\'s you' : '')))); const n = G.room.people.length; go.replaceChildren(...[n < MAX_FRIENDS && share, G.room.host ? btn(n > 1 ? 'Pick a ride' : 'Waiting for a friend', 'ticket', () => rides(hostStart), { disabled: n < 2 }) : h('p', { class: 'soft' }, 'Your friend picks the ride. If they\'re already on one, you\'ll join at midnight.')].filter(Boolean)); };
  G.lobby = true; card(cardTop('Your room', () => title()), h('span', { class: 'code' }, code), who, err, go); who.replaceChildren(h('li', { style: '--c:#6a58a0' }, 'Opening the gate'));
  const room = (G.room = new Room(code, { word: save.word, mask: save.mask }, {
    people: (list) => { if (G.room !== room) return; if (room.full) { leaveRoom(); card(h('h2', {}, 'That room is full'), h('p', {}, `Rooms hold ${MAX_FRIENDS} people.`), h('div', { class: 'go' }, btn('Back', 'ticket', title))); return; } drawLobby(); const keys = new Set(list.map((p) => p.key)); for (const [k, p] of G.peers) if (!keys.has(k)) { p.person?.dispose(); G.peers.delete(k); say('Somebody went home.', 3); } allReady(); },
    go: (d) => { if (d.k !== G.room.people[0]?.key || !LEVELS[d.l]) return; const n = d.n | 0; if (G.mode === 'play') endNight(); if (G.lobby || G.n !== d.l || n === 1 || G.mode === 'title') { G.lobby = false; G.k = 0; begin(d.l); } G.night = n - 1; nextNight(); },
    p: (d) => { if (d.n !== G.night || !G.sim || !Array.isArray(d.a) || d.a.length > 20 || !d.a.every(Number.isInteger) || !(d.i >= 0 && d.i < 400)) return; const p = peer(d.k); if (!p) return; const T = p.track; while (T.length / 2 < d.i) T.push(...(T.length ? T.slice(-2) : d.a.slice(0, 2))); T.length = Math.min(T.length, d.i * 2); T.push(...d.a); p.seen = G.sim.t; },
    trk: (d) => { const w = G.room.people.find((p) => p.key === d.k); if (!w || !G.sim || !Array.isArray(d.a) || d.a.length > 800 || d.a.length < 20 || !d.a.every(Number.isInteger)) return; addEcho({ id: `${d.k}#${d.n | 0}`, mine: false, owner: d.k, mask: w.mask, track: d.a }); },
    rw: (d) => { if (G.mode !== 'play') return; G.ready.add(d.k); const w = G.room.people.find((p) => p.key === d.k); if (!G.ready.has(G.room.key)) { say(`${nameOf(w.word, w.mask)} is ready to wind back.`, 3); G.windB?.classList.add('ask'); } allReady(); },
    end: () => endNight(),
    f: (d) => { const f = G.sim?.flame; if (G.mode === 'play' && f && f.by !== d.k) { f.last = f.by; f.by = d.k; f.since = 0; f.left = G.lv.life; } },
    em: (d) => { peer(d.k)?.person.play('wave'); sfx('hello'); },
    win: (d) => { const w = G.room.people.find((p) => p.key === d.k); won(nameOf(w.word, w.mask)); },
  }));
  try { await room.open(); drawLobby(); } catch (e) { if (G.room !== room) return; console.warn('room', e?.message); who.replaceChildren(); err.textContent = 'The gate won\'t open. Check your connection and try again.'; go.replaceChildren(btn('Try again', 'ticket', () => joinRoom(code, mine))); }
}
function peer(k) { let p = G.peers.get(k); const w = G.room?.people.find((q) => q.key === k); if (!p && w && G.mode !== 'title') { p = { track: [], person: addPerson(w.mask), x: 0, z: 0 }; p.person.root.visible = false; G.peers.set(k, p); } return p; }
function hostStart(n) { G.lobby = false; G.room.send('go', { l: n, n: 1 }); begin(n); nextNight(); }
function leaveRoom() { G.room?.close(); G.room = null; G.lobby = false; if (location.hash) history.replaceState(null, '', location.pathname + location.search); }

// ---- Moving: drag anywhere, or arrow keys / WASD ----
const keys = new Set(); let drag = null;
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; wake(); keys.add(e.key.toLowerCase()); if (e.repeat) return; if (e.key === 'r' || e.key === 'R') windBack(); if (e.key === 'Escape' && G.hud) pause(); if (/^Arrow| /.test(e.key) && G.hud) e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); lift(); });
function rest() { G.stick?.remove(); if (!matchMedia('(pointer: coarse)').matches) { G.stick = null; return; } G.stick = h('div', { class: 'stick rest', style: `left:92px;top:${innerHeight - 110}px` }, h('i')); ui.append(G.stick); }
function lift() { if (drag) { drag = null; G.drag = null; if (G.hud) rest(); else { G.stick?.remove(); G.stick = null; } } }
addEventListener('pointerdown', (e) => { wake(); if (!G.hud || G.card || e.target.closest?.('button, .sheet, a') || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; G.stick?.remove(); G.stick = h('div', { class: 'stick', style: `left:${e.clientX}px;top:${e.clientY}px` }, h('i')); ui.append(G.stick); });
addEventListener('pointermove', (e) => { if (drag?.id !== e.pointerId) return; let dx = e.clientX - drag.x, dy = e.clientY - drag.y; const d = Math.hypot(dx, dy), m = 46; if (d > m) { if (d > m * 1.7) { drag.x += (dx / d) * (d - m * 1.7); drag.y += (dy / d) * (d - m * 1.7); if (G.stick) { G.stick.style.left = drag.x + 'px'; G.stick.style.top = drag.y + 'px'; } } dx *= m / d; dy *= m / d; } if (G.stick) G.stick.firstChild.style.transform = `translate(${dx}px, ${dy}px)`; const k = Math.min(1, Math.max(0, (d - 7) / 26)); G.drag = d > 7 ? { x: (dx / Math.min(d, m)) * k, z: (dy / Math.min(d, m)) * k } : null; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => drag?.id === e.pointerId && lift());
for (const n of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(n, (e) => e.preventDefault());
addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
addEventListener('resize', () => stage?.resize());
function wish() { if (G.auto) return G.auto(); if (G.drag) return G.drag; const x = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0), z = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0), d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d }; }

// ---- Every frame ----
const tmp = {}, V = new THREE.Vector3(); let last = 0, slow = 0, frames = 0;
function tick(dt) {
  const S = G.sim, w = wish(), a = Math.min(1, dt * 13); G.vel.x += (w.x * SPEED - G.vel.x) * a; G.vel.z += (w.z * SPEED - G.vel.z) * a;
  S.move(G.pos, G.vel.x * dt, G.vel.z * dt); G.rec.add(S.t, G.pos); const key = G.room?.key || 'me', B = [{ id: key, who: 'me', x: G.pos.x, z: G.pos.z }];
  for (const e of G.echoes) { at(e.track, S.t, e); B.push({ id: e.id, who: 'echo', x: e.x, z: e.z }); }
  if (G.guest) { at(G.guest.track, S.t, G.guest); B.push({ id: 'stranger', who: 'stranger', x: G.guest.x, z: G.guest.z }); }
  for (const [k, p] of G.peers) if (p.track.length) { at(p.track, Math.max(0, S.t - 0.65), p); B.push({ id: k, who: 'live', x: p.x, z: p.z }); }
  S.step(dt, B); G.bodies = B; events(S, key);
  if (S.hit.has(key)) { sfx('hit'); const s = S.start; G.pos = { x: s.x, z: s.z }; G.me.place(s.x, s.z); G.vel.x = G.vel.z = 0; G.flash = 1; if (!G.hitSaid) { G.hitSaid = true; say(S.trackZ !== undefined && G.lv.train ? 'The train sends you back to the entrance.' : 'Splash. Back to the entrance.', 3); } }
  // Friends: five samples in a message, nothing at all while standing still.
  if (G.room) { const n = G.rec.a.length / 2; if (n - G.sent >= 5) { const a = G.rec.a.slice(G.sent * 2), still = G.sent && a.every((v, i) => v === G.rec.a[G.sent * 2 - 2 + (i % 2)]); if (!still || n % 30 < 5) G.room.send('p', { n: G.night, i: G.sent, a: a.slice(0, 20) }); G.sent = n; } }
  if (S.won && !G.leave) return won(); if (S.t >= G.lv.time) endNight();
}
function events(S, key) {
  const o = G.old; S.parts.forEach((p, i) => {
    if (p.t === 'plate') { if (p.down !== !!o.down[i]) { sfx(p.down ? 'plate' : 'unplate'); o.down[i] = p.down; } if (p.wrong && !o.down['w' + i]) { sfx('wrong'); if (!G.wasWrong) { G.wasWrong = true; say(G.guest ? 'It wants somebody who isn\'t you.' : 'It knows you. It wants somebody else. Wind the night back and see who turns up.', 5, true); G.windB?.classList.add('ask'); } } o.down['w' + i] = p.wrong; if (p.down && G.n === 0 && G.night === 1 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < 1) { G.plateFor += 1 / 60; if (G.plateFor > 1.2 && G.plateFor < 5) { G.plateFor = 5; say('Stay there and press the clock. The night starts over, and your echo stays on the plate.', 9); G.windB.classList.add('ask'); } } }
    if ((p.t === 'gate' || p.t === 'bridge') && p.open !== !!o.open[i]) { if (p.t === 'gate' || !p.on) sfx(p.open ? 'gate' : 'shut'); o.open[i] = p.open; } if (p.t === 'lamp' && p.lit && !o.lit[i]) { sfx('lamp'); o.lit[i] = 1; }
  });
  if (S.flame && S.flame.by !== o.by) { if (S.flame.by) sfx('take'); else if (!S.parts.some((p) => p.lit)) sfx('lost'); if (G.room && S.flame.by === key) G.room.send('f'); o.by = S.flame.by; }
  if (G.lv.train) for (const [i, a] of G.lv.train.entries()) if (S.t > a - 2 && G.whistle <= i) { G.whistle = i + 1; sfx('whistle'); }
}
function showPeople(dt, back = null) {
  const by = G.sim.flame?.by, key = G.room?.key || 'me', put = (p, id, x, z) => { p.root.visible = true; p.update(dt, x, z, { holding: by === id }); };
  if (back === null) put(G.me, key, G.pos.x, G.pos.z); else { at(G.myLast, back, tmp); put(G.me, key, tmp.x, tmp.z); }
  for (const e of [...G.echoes, ...(G.guest ? [G.guest] : [])]) { if (back !== null) { at(e.track, back, e); if (e.id.endsWith('#' + G.night)) { e.person.root.visible = false; continue; } } if (e.x === undefined) continue; put(e.person, e.id, e.x, e.z);
    // Two people on the same spot at the start would hide each other, so echoes fade in as they set off.
    const near = Math.hypot(e.x - G.me.x, e.z - G.me.z); e.person.power.value += ((near < 0.55 ? 0.3 : 1) - e.person.power.value) * Math.min(1, dt * 8); }
  for (const p of G.peers.values()) if (p.track.length) { p.person.root.visible = true; p.person.update(dt, p.x, p.z, { holding: G.sim.flame?.by === [...G.peers].find(([, q]) => q === p)[0] }); }
}
function hand(id, out) { const e = id === (G.room?.key || 'me') ? G.me : G.peers.get(id)?.person || G.echoes.find((o) => o.id === id)?.person || (id === 'stranger' ? G.guest?.person : null); if (e) { e.hand(out); out.y += 0.24; out.x += Math.sin(e.yaw) * 0.12; out.z += Math.cos(e.yaw) * 0.12; } }

function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000 || 0.016); last = now; if (document.hidden && !G.room) return;
  step(G.paused ? 0 : raw, raw);
  // Older phones: draw fewer pixels rather than fewer frames.
  if (!TEST && raw < 0.2) { slow += raw; if (++frames === 100) { if (slow / 100 > 0.026 && stage.quality > 0.5) { stage.quality -= 0.2; stage.resize(); } slow = frames = 0; } }
}
let foot = 0;
function step(dt, raw = dt) {
  G.t += raw; G.k = Math.max(0, G.k - raw * 1.4);
  if (G.mode === 'play' && dt) { let left = G.room ? Math.min(2, (performance.now() - G.since) / 1000 - G.sim.t) : dt; if (TEST && G.fast) left = dt; while (left > 0.0005 && G.mode === 'play') { const d = Math.min(left, 1 / 30); tick(d); left -= d; } }
  if (G.mode === 'title') { G.me.update(raw, G.pos.x, G.pos.z, { face: 0.25 }); if (Math.random() < raw * 0.12) G.me.play(Math.random() < 0.7 ? 'wave' : 'dance'); }
  else if (G.mode === 'play' || G.mode === 'wait') showPeople(dt);
  else if (G.mode === 'rewind') {
    G.back += raw; const p = Math.min(1, G.back / 0.95); G.k = Math.sin(Math.min(1, p) * Math.PI) * 0.9; G.sim.t = G.endT * (1 - p * p * (3 - 2 * p)); showPeople(raw, G.sim.t);
    if (p >= 1) { if (G.leave) G.mode = 'done'; else if (!G.room) nextNight(); else { G.mode = 'wait'; G.waited = 0; } }
  } else if (G.mode === 'won') { G.wonT += raw; const e = G.sim.exit; if (G.sim.won) { G.pos.z -= raw * 1.6; G.pos.x += (e.x - G.pos.x) * raw * 4; } showPeople(raw); G.k = Math.max(0, Math.min(0.55, G.wonT - 0.9)); }
  if (G.mode === 'wait' && G.room && G.night) { G.waited += raw; if (G.room.host && G.waited > 0.35) { G.room.send('go', { l: G.n, n: G.night + 1 }); nextNight(); } }
  if (G.mode === 'play' && G.me.sp > 2 && (foot += raw * G.me.sp) > 1.55) { foot = 0; sfx('step'); }
  G.ride.update(raw, G.t, hand); clockFace(); camera(raw);
  stage.key.position.set(G.me.x + 0.9, 2.7, G.me.z + 1.3); const f = G.sim.flame; stage.fly.intensity = f ? 22 : 0; if (f) stage.fly.position.set(G.ride.fly.position.x, 1.7, G.ride.fly.position.z);
  G.flash = Math.max(0, (G.flash || 0) - raw * 2.2); stage.grade.uniforms.k.value = Math.max(G.k, G.flash * 0.6); if (!G.noDraw) stage.render(raw, G.t);
}
function clockFace() {
  if (!G.clockE) return; const left = Math.max(0, G.lv.time - G.sim.t), s = Math.min(59, Math.floor(60 - left)); const text = left <= 0.02 ? '12:00:00' : `11:59:${String(s).padStart(2, '0')}`; if (G.clockT !== text) { G.clockT = text; G.clockE.textContent = text; G.clockE.classList.toggle('late', left < 5 && G.mode === 'play'); if (left < 5.05 && G.mode === 'play' && G.lastTick !== s) { G.lastTick = s; sfx('tick', s); } }
}
const eye = new THREE.Vector3(), look = new THREE.Vector3();
function camera(dt) {
  const tall = stage.tall, W = G.sim.w; let r = 3.5;
  if (G.mode === 'title') { const s = Math.sin(G.t * 0.16), z = G.pos.z, up = G.card ? -0.75 : 0; if (tall) { eye.set(1.1 + s * 0.35, 1.25, z + 6.2); look.set(0.1, 1.85 + up, z); } else { eye.set(2.1 + s * 0.4, 1.25, z + 5.2); look.set(1.5, 2.1 + up * 0.6, z); } if (!G.camSet) { stage.eye.copy(eye); stage.look.copy(look); G.camSet = true; } r = 3; }
  else {
    const over = Math.max(0, W - (tall ? 5.2 : 11)), x = Math.max(-over, Math.min(over, G.me.x)); G.swoop = Math.max(0, (G.swoop || 0) - dt * 0.42); const k = G.swoop * G.swoop * (3 - 2 * G.swoop), z = G.me.z + (tall ? -1.6 : -1.2);
    look.set(x + (G.sim.exit.x - x) * k, 0.6 + k, z + (G.sim.exit.z - z) * k); eye.set(look.x * 1.0, (tall ? 15.5 : 10.2) - k * 5, look.z + (tall ? 18.5 : 14.5) - k * 5); if (G.mode === 'won') { const e = G.sim.exit; look.lerp(V.set(e.x, 1.3, e.z), Math.min(1, G.wonT * 0.8)); eye.lerp(V.set(e.x, 3.6, e.z + 9), Math.min(1, G.wonT * 0.7)); } r = G.mode === 'won' ? 2.5 : 5;
  }
  const a = Math.min(1, dt * r); stage.eye.lerp(eye, a); stage.look.lerp(look, a);
}
if (TEST) Object.assign(G, { step, begin, title, stage: () => stage, windBack, joinRoom, LEVELS });
start();
