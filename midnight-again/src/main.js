import '@fontsource/limelight/400.css';
import '@fontsource-variable/figtree';
import './style.css';
import * as THREE from 'three';
import { LEVELS, HZ, hasStranger } from './levels.js';
import { Sim, Recorder, SPEED, at, helps } from './sim.js';
import { Stage } from './stage.js';
import { loadSurfaces } from './textures.js';
import { Ride } from './ride.js';
import { loadPeople, Person, MASKS, wear } from './people.js';
import { WORDS, nameOf } from './names.js';
import { stranger, leaveEcho, usedEcho, news, Room, newCode, cleanCode, MAX_FRIENDS } from './net.js';
import { Account, canSignIn } from './account.js';
import { wake, sfx, soundOn, setSound, place } from './audio.js';
import { UI, ui, h, icon, IC, btn, card, cardTop, closeCard, say } from './ui.js';
import { Roam } from './world/roam.js';
import { fresh } from './world/engine.js';
import { DOORS } from './world/map.js';
import { CAN, canOf } from './world/masks.js';

const Q = new URLSearchParams(location.search), TEST = Q.has('test'), IN_APP = location.protocol === 'capacitor:';
const AMBER = new THREE.Color(1, 0.62, 0.24), VIOLET = new THREE.Color(0.62, 0.42, 1), PEERS = ['#7fe0d0', '#ff9a8a', '#ffd76a', '#b7a0ff'];
const save = { done: 0, mask: 0, word: Math.floor(Math.random() * WORDS.length), ...JSON.parse(localStorage.getItem('ma-save') || '{}') };
// The open fair's save. Anybody who played before it opened keeps the rides they've escaped.
save.w = { ...fresh(MASKS[save.mask]?.id || 'fox'), ...(save.w || { rides: LEVELS.map((_, i) => i).filter((i) => i < save.done) }) };
const keep = () => { try { localStorage.setItem('ma-save', JSON.stringify(save)); } catch (e) { console.warn('save', e?.message); } acct?.touch(); }; let acct; keep();

const G = { mode: 'load', echoes: [], peers: new Map(), night: 0, input: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, room: null, t: 0, k: 0 };
if (TEST) window.__ma = G;

// ---- The optional Apple login: progress on another phone, and friends (account.js talks to the server) ----
const tally = (s) => { const c = s.w?.chimes?.length || 0, r = s.w?.rides?.length || 0; return `${c} of 12 chimes, ${r} ${r === 1 ? 'ride' : 'rides'} escaped`; };
acct = new Account(save, {
  people: () => { const id = acct.me?.code; if (G.room && G.room.me.id !== id) G.room.set({ id }); G.redraw?.(); },
  take: (s) => { acct.busy = () => true; localStorage.setItem('ma-save', JSON.stringify(s)); location.replace(location.pathname + location.search); },
  other: (s) => new Promise((ok) => { const pick = (v) => () => { closeCard(); ok(v); }; card(h('h2', {}, 'Which night is yours?'), h('p', {}, 'Your account has different progress from this phone. Pick the one to keep. The other one will be gone.'), h('div', { class: 'list' }, btn([h('b', {}, 'From your account'), h('span', {}, tally(s))], 'story', pick(true)), btn([h('b', {}, 'From this phone'), h('span', {}, tally(save))], 'story', pick(false)))); }),
  asked: (f) => { if (!G.room) say(`${nameOf(f.word, f.mask)} wants you at the fair. Open Friends to join.`, 7); },
  wants: (f) => { if (!UI.card) say(`${nameOf(f.word, f.mask)} wants to be friends. Open Friends to answer.`, 7); },
});
// Never swap somebody's progress while they're playing. It waits for the title screen.
acct.busy = () => G.mode !== 'title' && G.mode !== 'load';
const befriend = async (code) => { await acct.befriend(code); G.room?.send('fr'); };
const appleButton = (done) => { const e = h('p', { class: 'err' }), b = btn([h('i', {}, '\uF8FF'), 'Sign in with Apple'], 'apple', async () => { b.disabled = true; e.textContent = ''; const r = await acct.signIn(); b.disabled = false; if (r === 'in') done(); else if (r === 'failed') e.textContent = 'That didn\'t work. Check your connection and try again.'; }); return [b, e]; };
function account() {
  if (!acct.in) return card(cardTop('Your account', closeCard), h('p', {}, 'You don\'t need one to play. Signing in keeps your progress for a new phone and remembers your friends.'), h('p', { class: 'soft' }, 'We never see your name or email. Apple only lets people 13 and over sign in.'), h('div', { class: 'go' }, ...appleButton(account)));
  const out = btn('Sign out', 'link', async () => { out.disabled = true; await acct.signOut(); account(); });
  card(cardTop('Your account', closeCard), h('p', {}, `You're signed in as ${nameOf(save.word, save.mask)}. Your progress is saved as you play.`), h('div', { class: 'go' }, btn('Friends', 'ticket', () => friends()), out, btn('Delete my account', 'link', eraseCard)));
}
function eraseCard() {
  const err = h('p', { class: 'err' }), go = btn('Delete it', 'ticket red', async () => { go.disabled = true; if (await acct.erase()) card(cardTop('Your account is gone', closeCard), h('p', {}, 'Your saved progress, friends and echoes are deleted. The game on this phone still has your progress.'), h('p', { class: 'soft' }, 'To take the game off your Apple account too, open iPhone Settings, tap your name, then Sign in with Apple.'), h('div', { class: 'go' }, btn('Done', 'ticket', closeCard))); else { go.disabled = false; err.textContent = 'That didn\'t work. Check your connection and try again.'; } });
  card(cardTop('Delete your account?', account), h('p', {}, 'This deletes your saved progress, your friends list and the echoes you left. It can\'t be undone.'), err, h('div', { class: 'go' }, go, btn('Keep it', 'link', account)));
}
// Friends, and people who have asked. Everybody here has been in a room with you.
function friendList() {
  if (!canSignIn()) return null; const box = h('div', { class: 'pals' });
  const draw = () => {
    if (!acct.in) { box.replaceChildren(h('h3', {}, 'Remember your friends'), h('p', { class: 'soft' }, 'Sign in and you can add people you play with, then ask them back without a code.'), h('div', { class: 'go' }, ...appleButton(friends))); return; }
    const row = (f, ...more) => h('li', {}, h('span', {}, nameOf(f.word, f.mask)), ...more);
    const rows = [...acct.asks.map((f) => row(f, btn('Add', 'small', () => befriend(f.code)), btn('No', 'small dim', () => acct.unfriend(f.code)))), ...acct.friends.map((f) => row(f, f.room && f.room !== G.room?.code ? btn('Join', 'small', () => joinRoom(f.room)) : G.room && !G.room.people.some((p) => p.id === f.code) ? inviteButton(f) : null, btn('Remove', 'small dim', () => unfriendCard(f))))];
    box.replaceChildren(h('h3', {}, 'Your friends'), rows.length ? h('ul', { class: 'who' }, rows) : h('p', { class: 'soft' }, 'Nobody yet. Play in a room with somebody, then tap Add next to their name.'), !G.room && acct.friends.length ? h('p', { class: 'soft' }, 'Start a room to ask them in.') : '');
  };
  G.redraw = () => { if (box.isConnected) draw(); }; draw(); acct.sync(); return box;
}
const inviteButton = (f) => { const b = btn('Ask in', 'small', async () => { b.disabled = true; b.textContent = (await acct.invite(f.code, G.room?.code)) ? 'Asked' : 'Try again'; b.disabled = b.textContent === 'Asked'; }); return b; };
function unfriendCard(f) { card(cardTop(`Remove ${nameOf(f.word, f.mask)}?`, friends), h('p', {}, 'You\'ll both come off each other\'s lists.'), h('div', { class: 'go' }, btn('Remove', 'ticket red', async () => { await acct.unfriend(f.code); friends(); }), btn('Keep', 'link', friends))); }
// Next to somebody in your room, when you're both signed in.
function addButton(p) { if (!acct.in || !p.id || p.key === G.room.key || acct.friends.some((f) => f.code === p.id)) return null; if (acct.asked.includes(p.id)) return h('span', { class: 'soft' }, 'Asked'); return btn('Add', 'small', () => befriend(p.id)); }


// ---- Starting up ----
const loading = h('div', { class: 'load' }, h('h2', {}, 'Midnight Again'), h('p', {}, 'Lighting the lamps')); ui.append(loading);
let stage;
async function start() {
  try { await Promise.all([loadSurfaces(), loadPeople(new URL('models/person.glb', document.baseURI).href), document.fonts.load('40px Limelight')]); stage = new Stage(document.getElementById('view')); } catch (e) { console.error(e); loading.lastChild.textContent = IN_APP ? 'The fair couldn\'t open. Close the game and try again.' : 'This phone or browser can\'t draw the fair. Try a newer browser.'; loading.append(h('small', {}, String(e?.message || e).slice(0, 160))); return; }
  const join = cleanCode(Q.get('room') || location.hash.replace('#', ''));
  title(); requestAnimationFrame(frame); setTimeout(() => { loading.style.opacity = 0; setTimeout(() => loading.remove(), 600); }, 250);
  if (join.length === 8) joinRoom(join);
  else news().then((n) => { if (n?.helped > (save.helped || 0) && G.mode === 'title') { G.news.textContent = n.helped - (save.helped || 0) === 1 ? 'While you were away, your echo helped somebody out.' : `While you were away, your echoes helped ${n.helped - (save.helped || 0)} people out.`; save.helped = n.helped; keep(); } });
}

function build(n, { shared = false } = {}) {
  G.ride?.dispose(); for (const e of G.echoes) e.person.dispose(); for (const p of G.peers.values()) dropPeer(p); G.guest?.person?.dispose(); G.echoes = []; G.guest = null; G.peers.clear();
  G.n = n; G.lv = LEVELS[n]; G.sim = new Sim(G.lv, { shared }); G.ride = new Ride(G.lv, G.sim); stage.scene.add(G.ride.root); stage.mood(G.ride.look, G.ride); place('ride'); G.night = 0;
  G.lent = G.lv.masks ? G.lv.masks[0] : null; G.nextMask = null; dress(); G.ride.can = canOf(mask());
  G.pos = { x: G.sim.start.x, z: G.sim.start.z }; G.me.place(G.pos.x, G.pos.z); G.me.yaw = Math.PI;
}
// The mask on your face: your own, or the one a ride has lent you.
const mask = () => G.lent ?? save.mask, outfit = () => wear(mask(), save.w.coat, save.w.hat);
function dress() { const k = `${mask()}/${save.w.coat}/${save.w.hat}`; if (G.me && G.wears === k) return; const y = G.me?.yaw; G.me?.dispose(); G.wears = k; G.me = new Person(outfit()); if (y !== undefined) G.me.yaw = y; stage.scene.add(G.me.root); }
const dropPeer = (p) => { p.person?.dispose(); p.tagE?.remove(); };
const addPerson = (mask, echo) => { const p = new Person(mask, { echo }); stage.scene.add(p.root); return p; };

// ---- Title ----
function title() {
  leaveRoom(); if (G.mode === 'roam') G.roam.leave(); clearHud(); closeCard(); G.mode = 'title'; build(0); place('square'); G.pos = { x: 0, z: G.sim.start.z - 3 }; G.me.place(G.pos.x, G.pos.z); G.swoop = 0; G.me.yaw = 0.25;
  G.news = h('p', {}, save.w.flags.includes('dawn') ? 'It\'s a brand new night at the fair.' : save.w.met.length ? `${save.w.chimes.length} of 12 chimes are home. The fair is waiting.` : 'A fair stuck on its last night. You\'re the only one who remembers.');
  acct.sync(); G.screen = h('div', { class: 'title' }, h('h1', {}, 'Midnight', h('br'), 'Again'), G.news, h('div', { class: 'menu' }, btn(save.w.met.length ? 'Keep going' : 'Go in', 'ticket', () => enterFair()), btn('Bring a friend', 'ticket red', friends), btn(`You are ${nameOf(save.word, save.mask)}`, 'link', masks, { id: 'who' }), h('div', { class: 'foot' }, soundButton(), canSignIn() ? btn('Account', 'link', account) : null, IN_APP ? null : btn('iPhone app', 'link', tellMe), h('a', { class: 'link', href: './privacy.html' }, 'Privacy and parents'))));
  ui.append(G.screen);
}
// "Tell me when it's out": one email when the iPhone app is on the App Store (website only, never inside the app).
function tellMe() {
  const inp = h('input', { type: 'email', class: 'mail', maxlength: 200, placeholder: 'you@example.com', autocomplete: 'email', 'aria-label': 'Email address', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') send(); } }), err = h('p', { class: 'err', role: 'status' }), go = btn('Tell me when it\'s out', 'ticket', () => send());
  const form = h('div', {}, h('p', {}, 'We\'ll send one email the day Midnight Again is on the App Store, then delete the address.'), h('p', { class: 'soft' }, 'Under 13? Ask a parent to type theirs.'), inp, err, h('div', { class: 'go' }, go));
  async function send() {
    const email = inp.value.trim(); if (go.disabled) return; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Type an email address.'; inp.focus(); return; }
    go.disabled = true; err.textContent = '';
    try { const r = await fetch('/api/notify-me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: 'midnight', email }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'That didn\'t save. Try again in a minute.'); form.replaceChildren(h('p', { role: 'status' }, 'You\'re on the list. We\'ll email you once, the day it\'s out.'), h('div', { class: 'go' }, btn('Done', 'ticket', closeCard))); }
    catch (e) { go.disabled = false; err.textContent = e instanceof TypeError ? 'No connection. Try again in a minute.' : e.message; }
  }
  card(cardTop('Coming to iPhone', closeCard), form); inp.blur();
}
const soundButton = () => { const b = btn(soundOn() ? 'Sound is on' : 'Sound is off', 'link', () => { setSound(!soundOn()); b.textContent = soundOn() ? 'Sound is on' : 'Sound is off'; }); return b; };
function masks() {
  const pick = (i) => { save.mask = i; if (!save.w.met.length) save.w.masks = [MASKS[i].id]; keep(); dress(); G.me.place(G.pos.x, G.pos.z); G.me.yaw = 0.25; G.me.play('wave'); label(); draw(); }, label = () => { const w = document.getElementById('who'); if (w) w.textContent = `You are ${nameOf(save.word, save.mask)}`; name.textContent = nameOf(save.word, save.mask); what.textContent = `${CAN[canOf(save.mask)].short}.`; };
  const name = h('p', { class: 'soft' }, nameOf(save.word, save.mask)), grid = h('div', { class: 'masks two' }), what = h('p', {}), draw = () => grid.replaceChildren(...MASKS.map((m, i) => ({ m, i })).filter(({ m, i }) => (save.w.met.length ? save.w.masks.includes(m.id) : i < 6)).map(({ m, i }) => btn([h('b', {}, m.name), h('span', {}, CAN[canOf(i)].name)], '', () => pick(i), { 'aria-pressed': String(i === save.mask) })));
  draw(); label(); card(cardTop('Pick a mask', closeCard), name, grid, what, save.w.met.length ? null : h('p', { class: 'soft' }, 'You\'ll earn the others by helping people.'), h('div', { class: 'go' }, btn('Another name', 'link', () => { save.word = (save.word + 1 + Math.floor(Math.random() * (WORDS.length - 1))) % WORDS.length; keep(); label(); }), btn('Done', 'ticket', closeCard)));
}

// ---- The open fair ----
const api = { save, keep, dress, look: outfit, home: () => title(), friends: () => friends(), rest: () => rest(), keys: () => keyed().x, ride(n) {
  if (G.room && G.room.others().length) { if (G.room.host) hostStart(n); else { G.room.send('ask', { l: n }); say(`Calling everybody to ${LEVELS[n].name}.`, 4); } return; }
  if (save.w.rideTold || save.w.rides?.length) return begin(n);
  card(h('h2', {}, 'How rides work'), h('dl', { class: 'how' }, h('dt', {}, 'Get to the Way Out before midnight'), h('dd', {}, 'You only have a few seconds. That\'s not enough on your own.'), h('dt', {}, 'Then the night starts again'), h('dd', {}, 'But the last you stays behind and does the same things over. That\'s your echo.'), h('dt', {}, 'So help yourself'), h('dd', {}, 'Stand on a plate this time to hold a gate open. Next time, walk through it.')), h('div', { class: 'go' }, btn('Go in', 'ticket', () => { save.w.rideTold = true; keep(); closeCard(); begin(n); })));
} };
function enterFair(at = null, yaw = null) {
  closeCard(); clearHud(); G.lobby = false; G.lent = null; for (const e of G.echoes) e.person.dispose(); G.echoes = []; for (const p of G.peers.values()) dropPeer(p); G.peers.clear(); G.guest?.person?.dispose(); G.guest = null; G.paused = false; const go = () => { G.roam.enter(at, yaw); news().then((n) => { if (n?.helped > (save.helped || 0)) { save.helped = n.helped; keep(); say('Somebody on another night just used one of your echoes.', 5); } }); };
  if (G.roam) return go(); const w = h('div', { class: 'load' }, h('h2', {}, 'Midnight Again'), h('p', {}, 'Opening the gates')); ui.append(w); G.mode = 'load'; setTimeout(() => { G.roam = new Roam(G, stage, api); go(); setTimeout(() => { w.style.opacity = 0; setTimeout(() => w.remove(), 600); }, 200); }, 60);
}
// Out of a ride and back to its door.
function toFair({ tell = true } = {}) { if (tell) G.room?.send('home'); const d = DOORS[G.n]; enterFair(G.roam ? d.at : null, G.roam ? d.rot + Math.PI : null); }

// ---- Playing ----
function hud() {
  clearHud(); const e = h('div', { class: 'echoes', 'aria-label': 'Echoes' }, Array.from({ length: G.lv.echoes }, () => h('i')));
  G.windB = h('button', { class: 'round wind', type: 'button', 'aria-label': 'Wind the night back', onclick: () => { wake(); windBack(); } }, icon(IC.wind));
  G.hud = h('div', { class: 'hud' }, h('div', { class: 'bar' }, e, (G.clockE = h('div', { class: 'clock' }, '11:59')), h('button', { class: 'round', type: 'button', 'aria-label': 'Menu', onclick: () => { sfx('tap'); pause(); } }, icon(IC.menu))),
    G.lv.masks && (G.lendE = h('div', { class: 'lend' })), h('div', { class: 'keys' }, h('button', { class: 'round', type: 'button', 'aria-label': 'Zoom', onclick: () => { sfx('tap'); const f = rideFar(); zoomTo(f < 1.4 ? 1.5 : f < 1.8 ? 1.9 : 1.15); } }, icon(IC.zoom)), G.room && h('button', { class: 'round', type: 'button', 'aria-label': 'Wave', onclick: () => { wake(); G.me.play('wave'); G.waved = true; sfx('hello'); G.room.send('em', { e: 'wave' }); } }, icon(IC.wave)), G.windB)); G.dots = e; ui.append(G.hud); drawDots(); drawLent(); rest();
}
// Rides that lend you masks: changing yours starts this night again. Your echoes keep theirs.
function drawLent() { if (G.lv.masks) G.lendE?.replaceChildren(...G.lv.masks.map((m) => h('button', { type: 'button', 'aria-pressed': String(m === (G.nextMask ?? G.lent)), onclick: () => { sfx('tap'); if (G.mode !== 'play' || m === G.lent) return; if (G.room && G.room.others().length) { G.nextMask = m; say(`You'll be the ${MASKS[m].name} from the next night.`, 3); drawLent(); return; } wearLent(m); G.night--; nextNight(); } }, h('b', {}, MASKS[m].name), h('span', {}, CAN[canOf(m)].name)))); }
function wearLent(m) { G.lent = m; G.nextMask = null; dress(); G.ride.can = canOf(m); G.room?.send('mk', { m }); drawLent(); sfx('take'); }
function clearHud() { G.hud?.remove(); G.hud = null; G.screen?.remove(); G.screen = null; UI.sayE?.remove(); UI.sayE = null; G.introE?.remove(); G.introE = null; G.stick?.remove(); G.stick = null; }
const drawDots = () => { const mine = G.echoes.filter((e) => e.mine).length; [...(G.dots?.children || [])].forEach((d, i) => d.classList.toggle('on', i < mine)); };

function begin(n, { leave = false } = {}) {
  closeCard(); if (G.mode === 'roam') G.roam.leave(); clearHud(); build(n, { shared: leave || !!G.room }); G.leave = leave; hud(); G.fetching = !leave && !G.room && hasStranger(G.lv) ? stranger(n) : null;
  G.introE = h('div', { class: 'intro' }, h('h2', {}, leave ? 'Leave an echo' : G.lv.name), h('p', {}, leave ? 'One night. Hold the violet plate as long as you can.' : G.lv.note)); ui.append(G.introE); setTimeout(() => { G.introE?.remove(); G.introE = null; }, 3600);
  G.swoop = 1; G.sent = 0; if (!G.room) nextNight(); else G.mode = 'wait';
}
async function nextNight() {
  G.night++; if (G.nextMask !== null) wearLent(G.nextMask); G.sim.reset(); G.rec = new Recorder(); G.pos = { x: G.sim.start.x, z: G.sim.start.z }; if (G.room) { const i = Math.max(0, G.room.people.findIndex((p) => p.key === G.room.key)); G.pos.x += [0, 0.55, -0.55, 0][i]; G.pos.z -= i === 3 ? 0.55 : 0; }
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
  if (track.length >= HZ) { addEcho({ id: (G.room?.key || 'me') + '#' + G.night, mine: true, owner: G.room?.key || 'me', mask: mask(), track }); G.room?.send('trk', { n: G.night, a: track, m: mask() }); }
}
function addEcho(e) {
  const room = G.room && G.room.people.length > 1, limit = room ? Math.min(G.lv.echoes, Math.floor(6 / G.room.people.length) || 1) : G.lv.echoes;
  if (G.echoes.some((o) => o.id === e.id)) return; e.person = addPerson(e.mine ? wear(e.mask, save.w.coat, save.w.hat) : e.mask, e.mine ? AMBER : new THREE.Color(PEERS[Math.max(0, G.room.people.findIndex((p) => p.key === e.owner)) % 4])); e.person.root.visible = false; G.echoes.push(e);
  const his = G.echoes.filter((o) => o.owner === e.owner); if (his.length > limit) { const old = his[0]; old.person.dispose(); G.echoes.splice(G.echoes.indexOf(old), 1); if (e.mine) setTimeout(() => say(limit === 1 ? 'Only one echo fits here. The old one has faded.' : 'Your oldest echo has faded.', 4), 1600); }
  drawDots();
}

function won(by = null) {
  if (G.mode !== 'play') return; G.mode = 'won'; G.wonT = 0; say(''); sfx('win'); if (G.room && !by) G.room.send('win');
  save.done = Math.max(save.done, G.n + 1); if (!save.w.rides?.includes(G.n)) (save.w.rides ||= []).push(G.n); G.roam?.story.event('ride', { n: G.n }); keep();
  if (G.guest && !G.guest.keeper) usedEcho(G.guest.id, false);
  setTimeout(() => {
    const last = G.n === 7, guest = G.guest, nights = G.night === 1 ? 'on the first night' : `in ${G.night} nights`;
    const thanks = guest && !guest.keeper && btn(`Thank ${nameOf(guest.word, guest.mask)}`, 'ticket dark', () => { usedEcho(guest.id, true); thanks.textContent = 'They\'ll hear about it'; thanks.disabled = true; });
    const next = btn(last ? 'Go up to him' : 'Back to the fair', 'ticket', () => toFair());
    const leave = guest && btn('Leave an echo for somebody', 'ticket red', () => begin(G.n, { leave: true }));
    clearHud(); card(h('h2', {}, last ? 'The top of the tower' : 'You\'re out'),
      last ? h('p', {}, 'Mr. Vane is standing behind the clock face with both hands on the minute hand. He looks very tired.') : h('p', {}, by ? `${by} found the way out ${nights}, with everybody's help.` : `You left ${G.lv.name} ${nights}${G.echoes.length ? `, with ${G.echoes.length === 1 ? 'an echo' : `${G.echoes.length} echoes`} to thank` : ''}.`),
      guest && h('p', { class: 'soft' }, guest.keeper ? 'The Fairkeeper held the lock for you. No visitor has left an echo here yet, so you could be the first.' : `${nameOf(guest.word, guest.mask)} held the lock for you, on another night.`),
      h('div', { class: 'go' }, thanks, leave, next, !last && !G.room ? btn('Ride it again', 'link', () => begin(G.n)) : null));
  }, 1700);
}
async function leftEcho(track) {
  clearHud(); const secs = helps(G.lv, track);
  if (secs < 3) { card(h('h2', {}, 'Not quite long enough'), h('p', {}, 'Your echo needs to hold the violet plate for at least three seconds, or the next person won\'t make it.'), h('div', { class: 'go' }, btn('Try again', 'ticket', () => begin(G.n, { leave: true })), btn('Skip it', 'link', () => toFair()))); return; }
  const r = await leaveEcho(G.n, save.word, save.mask, track);
  card(h('h2', {}, r?.ok ? 'Your echo is at the fair' : 'The fair didn\'t hear that'), h('p', {}, r?.ok ? `Somebody you'll never meet will find ${nameOf(save.word, save.mask)} holding the lock for ${Math.round(secs)} seconds. We'll tell you when it helps.` : 'Your echo couldn\'t be saved. Check your connection and try again later.'), h('div', { class: 'go' }, btn('Back to the fair', 'ticket', () => toFair())));
}
function pause() {
  if (UI.card) return closeCard(); G.paused = !G.room; const back = () => { closeCard(); G.paused = false; };
  const c = card(cardTop(G.lv.name, back), h('div', { class: 'go' }, btn('Keep playing', 'ticket', back), !G.room && !G.leave && btn('Forget my echoes and start over', 'ticket dark', () => { back(); begin(G.n); }), soundButton(), btn('Back to the fair', 'link', () => { G.paused = false; toFair(); })));
  c.addEventListener('click', (e) => e.target === c && back());
}

// ---- Friends ----
const outOfHere = () => (G.mode === 'roam' ? closeCard() : title());
function friends() {
  if (G.room) return lobby();
  const err = h('p', { class: 'err' }), inp = h('input', { maxlength: 8, placeholder: 'Code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Room code', oninput: () => { inp.value = cleanCode(inp.value); if (inp.value.length === 8) joinRoom(inp.value); }, onkeydown: (e) => e.stopPropagation() });
  card(cardTop('Bring a friend', closeCard), h('p', {}, `Up to ${MAX_FRIENDS} of you, each on your own phone. Walk the fair together, go into the rides together, and use each other's echoes.`), h('div', { class: 'go' }, btn('Start a room', 'ticket', () => joinRoom(newCode(), true))), h('p', {}, 'Or type a friend\'s code'), inp, err, friendList()); inp.blur();
}
let lobby = () => {};
async function joinRoom(code, mine = false) {
  leaveRoom(); const err = h('p', { class: 'err' }), who = h('ul', { class: 'who' }), go = h('div', { class: 'go' }), base = location.protocol.startsWith('http') && location.hostname !== 'localhost' ? location.origin + location.pathname : 'https://weltzcraft.com/midnight/', link = `${TEST ? location.origin + location.pathname : base}#${code}`;
  const share = btn('Send the link', 'ticket red', async () => { try { if (navigator.share) await navigator.share({ title: 'Midnight Again', text: 'Meet me at the fair before midnight.', url: link }); else { await navigator.clipboard.writeText(link); share.textContent = 'Link copied'; } } catch { /* closed the share sheet */ } });
  const drawLobby = () => { if (!G.lobby || !G.room) return; who.replaceChildren(...G.room.people.map((p, i) => h('li', { style: `--c:${PEERS[i % 4]}` }, h('span', {}, nameOf(p.word, p.mask) + (p.key === G.room.key ? ', that\'s you' : '')), addButton(p)))); const n = G.room.people.length; go.replaceChildren(...[n < MAX_FRIENDS && share, btn(G.mode === 'roam' ? 'Back to the fair' : 'Go into the fair', 'ticket', () => { G.lobby = false; if (G.mode === 'roam') { closeCard(); G.roam.hud(); G.roam.stale = true; } else enterFair(); }), n > 1 ? h('p', { class: 'soft' }, 'When one of you goes into a ride, everybody goes.') : h('p', { class: 'soft' }, 'Your friend can join whenever they like. You\'ll see them walk in.'), btn('Close the room', 'link', () => { const r = G.mode === 'roam'; for (const p of G.peers.values()) dropPeer(p); G.peers.clear(); leaveRoom(); if (r) { closeCard(); G.roam.hud(); G.roam.stale = true; } else title(); })].filter(Boolean)); };
  lobby = () => { G.lobby = true; card(cardTop('Your room', () => { G.lobby = false; if (G.mode === 'roam') closeCard(); else title(); }), h('span', { class: 'code' }, code), who, err, go, acct.in ? friendList() : null); const pals = G.redraw; G.redraw = () => { if (acct.in) pals?.(); drawLobby(); }; drawLobby(); }; lobby(); who.replaceChildren(h('li', { style: '--c:#6a58a0' }, 'Opening the gate'));
  const room = (G.room = new Room(code, { word: save.word, mask: save.mask, coat: save.w.coat, hat: save.w.hat, id: acct.me?.code }, {
    people: (list) => { if (G.room !== room) return; if (room.full) { leaveRoom(); card(h('h2', {}, 'That room is full'), h('p', {}, `Rooms hold ${MAX_FRIENDS} people.`), h('div', { class: 'go' }, btn('Back', 'ticket', outOfHere))); return; } drawLobby(); const keys = new Set(list.map((p) => p.key)); for (const [k, p] of G.peers) if (!keys.has(k)) { dropPeer(p); G.peers.delete(k); say('Somebody went home.', 3); } for (const p of list) { const o = G.peers.get(p.key); if (o && G.mode === 'roam' && o.wears !== `${p.mask}/${p.coat}/${p.hat}`) { dropPeer(o); G.peers.delete(p.key); } else if (!o && p.key !== room.key && G.mode === 'roam') say(`${nameOf(p.word, p.mask)} is at the fair.`, 4); } allReady(); },
    r: (d) => { if (G.mode !== 'roam') return; const p = peer(d.k); if (p) G.roam.heard(d, p); },
    ask: (d) => { if (G.room.host && G.mode === 'roam' && LEVELS[d.l]) hostStart(d.l); },
    home: () => { if (G.sim && !['roam', 'title', 'load'].includes(G.mode)) toFair({ tell: false }); },
    mk: (d) => { const p = G.peers.get(d.k); if (p && G.lv.masks?.includes(d.m)) { p.rm = d.m; p.person.dispose(); p.person = addPerson(d.m); } },
    go: (d) => { if (d.k !== G.room.people[0]?.key || !LEVELS[d.l]) return; const n = d.n | 0; if (G.mode === 'load') return; if (G.mode === 'play') endNight(); if (G.lobby || G.n !== d.l || n === 1 || G.mode === 'title' || G.mode === 'roam') { G.lobby = false; G.k = 0; begin(d.l); } G.night = n - 1; nextNight(); },
    p: (d) => { if (d.n !== G.night || !G.sim || !Array.isArray(d.a) || d.a.length > 20 || !d.a.every(Number.isInteger) || !(d.i >= 0 && d.i < 400)) return; const p = peer(d.k); if (!p) return; const T = p.track; while (T.length / 2 < d.i) T.push(...(T.length ? T.slice(-2) : d.a.slice(0, 2))); T.length = Math.min(T.length, d.i * 2); T.push(...d.a); p.seen = G.sim.t; },
    trk: (d) => { const w = G.room.people.find((p) => p.key === d.k); if (!w || !G.sim || !Array.isArray(d.a) || d.a.length > 800 || d.a.length < 20 || !d.a.every(Number.isInteger)) return; addEcho({ id: `${d.k}#${d.n | 0}`, mine: false, owner: d.k, mask: G.lv.masks?.includes(d.m) ? d.m : w.mask, track: d.a }); },
    rw: (d) => { if (G.mode !== 'play') return; G.ready.add(d.k); const w = G.room.people.find((p) => p.key === d.k); if (!G.ready.has(G.room.key)) { say(`${nameOf(w.word, w.mask)} is ready to wind back.`, 3); G.windB?.classList.add('ask'); } allReady(); },
    fr: () => acct.nudge(),
    end: () => endNight(),
    f: (d) => { const f = G.sim?.flame; if (G.mode === 'play' && f && f.by !== d.k) { f.last = f.by; f.by = d.k; f.since = 0; f.left = G.lv.life; } },
    em: (d) => { if (!G.sim && G.mode !== 'roam') return; peer(d.k)?.person.play('wave'); sfx('hello'); },
    win: (d) => { const w = G.room.people.find((p) => p.key === d.k); won(nameOf(w.word, w.mask)); },
  }));
  try { await room.open(); drawLobby(); } catch (e) { if (G.room !== room) return; console.warn('room', e?.message); who.replaceChildren(); err.textContent = 'The gate won\'t open. Check your connection and try again.'; go.replaceChildren(btn('Try again', 'ticket', () => joinRoom(code, mine))); }
}
function peer(k) { let p = G.peers.get(k); const w = G.room?.people.find((q) => q.key === k); if (!p && w && G.mode !== 'title') { const m = MASKS[w.mask] ? w.mask : 0; p = { track: [], mask: m, wears: `${w.mask}/${w.coat}/${w.hat}`, person: addPerson(G.mode !== 'roam' && G.lv.masks ? G.lv.masks[0] : wear(m, w.coat | 0, w.hat | 0)), x: 0, z: 0 }; p.person.root.visible = false; G.peers.set(k, p); } return p; }
function hostStart(n) { G.lobby = false; G.room.send('go', { l: n, n: 1 }); begin(n); nextNight(); }
function leaveRoom() { G.room?.close(); G.room = null; G.lobby = false; if (location.hash) history.replaceState(null, '', location.pathname + location.search); }

// ---- Moving: drag anywhere, or arrow keys / WASD ----
const keys = new Set(); let drag = null;
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; wake(); keys.add(e.key.toLowerCase()); if (e.repeat) return; if (G.mode === 'roam') { roamKey(e); return; } if (e.key === 'r' || e.key === 'R') windBack(); if (e.key === 'Escape' && G.hud) pause(); if (/^Arrow| /.test(e.key) && G.hud) e.preventDefault(); });
function roamKey(e) { const R = G.roam, k = e.key.toLowerCase(); if (/^arrow| /.test(k)) e.preventDefault(); if (UI.card) { if (k === 'escape') closeCard(); return; } if ((k === ' ' || k === 'enter' || k === 'e') && e.target.tagName !== 'BUTTON') { if (R.talking) R.talking.step(); else if (R.game) R.game.key(); else R.acts?.[0]?.go(); return; } if (R.busy) return; if (k === 'r') R.windBack(); if (k === 'm') R.open('map'); if (k === 'escape') R.open('menu'); }
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); lift(); });
function rest() { G.stick?.remove(); if (!matchMedia('(pointer: coarse)').matches) { G.stick = null; return; } G.stick = h('div', { class: 'stick rest', style: `left:92px;top:${innerHeight - 110}px` }, h('i')); ui.append(G.stick); }
function lift() { if (drag) { drag = null; G.drag = null; if (G.hud) rest(); else { G.stick?.remove(); G.stick = null; } } }
addEventListener('pointerdown', (e) => { wake(); if (!G.hud || UI.card || e.target.closest?.('button, .sheet, a, .talk, .stall') || G.roam?.busy) return; if (G.mode === 'roam' && !G.turn && (e.pointerType === 'mouse' || e.clientX > innerWidth * 0.5)) { G.turn = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; G.stick?.remove(); G.stick = h('div', { class: 'stick', style: `left:${e.clientX}px;top:${e.clientY}px` }, h('i')); ui.append(G.stick); });
addEventListener('pointermove', (e) => { if (G.turn?.id === e.pointerId) { const R = G.roam, k = e.pointerType === 'mouse' ? 0.0045 : 0.0078; R.yaw -= (e.clientX - G.turn.x) * k; R.tilt = Math.max(0.05, Math.min(1.05, R.tilt + (e.clientY - G.turn.y) * k * 0.7)); R.turned = R.now; G.turn.x = e.clientX; G.turn.y = e.clientY; return; } if (drag?.id !== e.pointerId) return; let dx = e.clientX - drag.x, dy = e.clientY - drag.y; const d = Math.hypot(dx, dy), m = 46; if (d > m) { if (d > m * 1.7) { drag.x += (dx / d) * (d - m * 1.7); drag.y += (dy / d) * (d - m * 1.7); if (G.stick) { G.stick.style.left = drag.x + 'px'; G.stick.style.top = drag.y + 'px'; } } dx *= m / d; dy *= m / d; } if (G.stick) G.stick.firstChild.style.transform = `translate(${dx}px, ${dy}px)`; const k = Math.min(1, Math.max(0, (d - 7) / 26)); G.drag = d > 7 ? { x: (dx / Math.min(d, m)) * k, z: (dy / Math.min(d, m)) * k } : null; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (G.turn?.id === e.pointerId) G.turn = null; if (drag?.id === e.pointerId) lift(); });
// Two fingers that land together, or both on the right, are a pinch. A thumb on each side is walking and looking.
let pinch = null, landed = 0; const span = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
addEventListener('touchstart', (e) => { const t = e.touches; if (t.length === 1) landed = e.timeStamp; if (t.length !== 2 || !(G.mode === 'roam' ? !G.roam.busy : inRide()) || UI.card) return; const right = [...t].every((q) => q.clientX > innerWidth * 0.5); if (!right && e.timeStamp - landed > 130) return; pinch = { d: span(t), far: zoomNow() }; G.turn = null; lift(); }, { passive: true });
addEventListener('touchmove', (e) => { if (!pinch || e.touches.length !== 2) return; G.turn = null; if (drag) lift(); zoomTo(pinch.far * pinch.d / Math.max(30, span(e.touches))); }, { passive: true });
for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { pinch = null; });
addEventListener('wheel', (e) => { if ((G.mode === 'roam' ? !G.roam.busy : inRide()) && !UI.card) zoomTo(zoomNow() * (1 + Math.sign(e.deltaY) * 0.08)); }, { passive: true });
// iPhones only let sound start when a finger lifts.
for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => wake(), { passive: true });
for (const n of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(n, (e) => e.preventDefault());
addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
addEventListener('resize', () => stage?.resize());
function wish() { if (G.auto) return G.auto(); return G.drag || keyed(); }
function keyed() { const x = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0), z = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0), d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d }; }

// ---- Every frame ----
const tmp = {}, V = new THREE.Vector3(); let last = 0, slow = 0, frames = 0;
function tick(dt) {
  const S = G.sim, w = wish(), a = Math.min(1, dt * 13); G.vel.x += (w.x * SPEED - G.vel.x) * a; G.vel.z += (w.z * SPEED - G.vel.z) * a;
  G.pos.can = canOf(mask()); S.move(G.pos, G.vel.x * dt, G.vel.z * dt); G.rec.add(S.t, G.pos); const key = G.room?.key || 'me', B = [{ id: key, who: 'me', can: canOf(mask()), x: G.pos.x, z: G.pos.z }];
  for (const e of G.echoes) { at(e.track, S.t, e); B.push({ id: e.id, who: 'echo', can: canOf(e.mask), x: e.x, z: e.z }); }
  if (G.guest) { at(G.guest.track, S.t, G.guest); B.push({ id: 'stranger', who: 'stranger', can: canOf(G.guest.mask), x: G.guest.x, z: G.guest.z }); }
  for (const [k, p] of G.peers) if (p.track.length) { at(p.track, Math.max(0, S.t - 0.65), p); B.push({ id: k, who: 'live', can: canOf(p.rm ?? G.lv.masks?.[0] ?? p.mask), x: p.x, z: p.z }); }
  S.step(dt, B); G.bodies = B; events(S, key);
  if (S.hit.has(key)) { sfx('hit'); const s = S.start; G.pos = { x: s.x, z: s.z }; G.me.place(s.x, s.z); G.vel.x = G.vel.z = 0; G.flash = 1; if (!G.hitSaid) { G.hitSaid = true; say(S.trackZ !== undefined && G.lv.train ? 'The train sends you back to the entrance.' : 'Splash. Back to the entrance.', 3); } }
  // Friends: five samples in a message, nothing at all while standing still.
  if (G.room) { const n = G.rec.a.length / 2; if (n - G.sent >= 5) { const a = G.rec.a.slice(G.sent * 2), still = G.sent && a.every((v, i) => v === G.rec.a[G.sent * 2 - 2 + (i % 2)]); if (!still || n % 30 < 5) G.room.send('p', { n: G.night, i: G.sent, a: a.slice(0, 20) }); G.sent = n; } }
  if (S.won && !G.leave) return won(); if (S.t >= G.lv.time) endNight();
}
function events(S, key) {
  const o = G.old; S.parts.forEach((p, i) => {
    if (p.t === 'plate') { if (p.down !== !!o.down[i]) { sfx(p.down ? 'plate' : 'unplate'); o.down[i] = p.down; } if (p.wrong && !o.down['w' + i]) { sfx('wrong'); if (!G.wasWrong) { G.wasWrong = true; say(G.guest ? 'It wants somebody who isn\'t you.' : 'It knows you. It wants somebody else. Wind the night back and see who turns up.', 5, true); G.windB?.classList.add('ask'); } } o.down['w' + i] = p.wrong; if (p.down && G.n === 0 && G.night === 1 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < 1) { G.plateFor += 1 / 60; if (G.plateFor > 1.2 && G.plateFor < 5) { G.plateFor = 5; say('Now stay on the plate and tap the round clock button. The night starts again, and your echo will hold the plate for you.', 9); G.windB.classList.add('ask'); } } }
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
  if (G.mode === 'load') return; if (G.mode === 'roam') { const R = G.roam, w = wish(); R.update(Math.min(dt, 0.1), w); const a = Math.min(1, raw * R.camera(raw, eye, look)); stage.eye.lerp(eye, a); stage.look.lerp(look, a); stage.key.position.set(G.me.x + Math.sin(R.yaw) * 2, 2.6, G.me.z + Math.cos(R.yaw) * 2); stage.grade.uniforms.k.value = G.k; if (!G.noDraw) stage.render(raw, G.t); return; }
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
  stage.key.position.set(G.me.x + 1.3, 3.2, G.me.z + 2.1); const f = G.sim.flame; stage.fly.intensity = f ? 22 : 0; if (f) stage.fly.position.set(G.ride.fly.position.x, 1.7, G.ride.fly.position.z);
  G.flash = Math.max(0, (G.flash || 0) - raw * 2.2); stage.grade.uniforms.k.value = Math.max(G.k, G.flash * 0.6); if (!G.noDraw) stage.render(raw, G.t);
}
function clockFace() {
  if (!G.clockE) return; const left = Math.max(0, G.lv.time - G.sim.t), s = Math.min(59, Math.floor(60 - left)); const text = left <= 0.02 ? '12:00:00' : `11:59:${String(s).padStart(2, '0')}`; if (G.clockT !== text) { G.clockT = text; G.clockE.textContent = text; G.clockE.classList.toggle('late', left < 5 && G.mode === 'play'); if (left < 5.05 && G.mode === 'play' && G.lastTick !== s) { G.lastTick = s; sfx('tick', s); } }
}
// The rides have their own zoom, from close to the whole room.
const rideFar = () => save.w.rideFar || 1.15, inRide = () => G.mode === 'play';
const zoomNow = () => (G.mode === 'roam' ? save.w.far || 1 : rideFar());
function zoomTo(k) { if (G.mode === 'roam') G.roam.zoom(k); else { save.w.rideFar = Math.max(0.8, Math.min(1.9, k)); keep(); } }
const eye = new THREE.Vector3(), look = new THREE.Vector3();
function camera(dt) {
  const tall = stage.tall, W = G.sim.w; let r = 3.5;
  if (G.mode === 'title') { const s = Math.sin(G.t * 0.16), z = G.pos.z, up = UI.card ? -0.75 : 0; if (tall) { eye.set(1.1 + s * 0.35, 1.25, z + 6.2); look.set(0.1, 1.85 + up, z); } else { eye.set(2.1 + s * 0.4, 1.25, z + 5.2); look.set(1.5, 2.1 + up * 0.6, z); } if (!G.camSet) { stage.eye.copy(eye); stage.look.copy(look); G.camSet = true; } r = 3; }
  else {
    const over = Math.max(0, W - (tall ? 5.2 : 11) * rideFar()), x = Math.max(-over, Math.min(over, G.me.x)); G.swoop = Math.max(0, (G.swoop || 0) - dt * 0.42); const k = G.swoop * G.swoop * (3 - 2 * G.swoop), z = G.me.z + (tall ? -1.6 : -1.2);
    look.set(x + (G.sim.exit.x - x) * k, 0.6 + k, z + (G.sim.exit.z - z) * k); { const f = rideFar(); eye.set(look.x * 1.0, (tall ? 15.5 : 10.2) * f - k * 5, look.z + (tall ? 18.5 : 14.5) * f - k * 5); } if (G.mode === 'won') { const e = G.sim.exit; look.lerp(V.set(e.x, 1.3, e.z), Math.min(1, G.wonT * 0.8)); eye.lerp(V.set(e.x, 3.6, e.z + 9), Math.min(1, G.wonT * 0.7)); } r = G.mode === 'won' ? 2.5 : 5;
  }
  const a = Math.min(1, dt * r); stage.eye.lerp(eye, a); stage.look.lerp(look, a);
}
if (TEST) Object.assign(G, { step, begin, title, acct, friends, account, stage: () => stage, windBack, joinRoom, LEVELS, enterFair, save, UI, wearLent });
start();
