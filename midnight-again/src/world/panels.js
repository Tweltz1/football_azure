import { UI, h, btn, card, cardTop, closeCard, say } from '../ui.js';
import { sfx, soundOn, setSound } from '../audio.js';
import { MASKS, HATS, COATS } from '../people.js';
import { LEVELS } from '../levels.js';
import { AREAS, BOUNDS, DOORS, LANTERNS, WALKS, DECKS, SPOTS, RACES } from './map.js';
import { QUESTS, SHOP, NOTES } from './story.js';
import { GAMES, MEDALS } from './engine.js';
import { FOLK } from './folk.js';
import { CAN, canOf, maskNo, FROM } from './masks.js';

// The cards you open while walking about: menu, map, stories, masks and clothes, prizes, and the ending.
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

// What the game is about, in five lines: shown once at the gate, and from the menu whenever you like.
export function howTo(R, start) {
  const rows = [['The fair is stuck', 'At midnight the night starts over and everybody forgets, except you. You keep everything, so there\'s no rush.'], ['Find the twelve chimes', 'The big clock has lost them. People here have one each and don\'t know it. Help them and they\'ll give it to you.'], ['Follow the lights', 'The words under the clock say what\'s next, and the glowing lights on the ground take you there.'], ['Use the clock button', 'Tap it to jump back 12 seconds. A copy of you, your echo, stays and repeats what you did, so you can be in two places.'], ['Try new masks', 'Each one can do something. A mouse fits through small gaps, a bear lifts heavy things.']];
  const go = () => { R.w.intro = true; R.api.keep(); closeCard(); }; card(start ? h('h2', {}, 'How to play') : cardTop('How to play', () => menu(R)), h('dl', { class: 'how' }, rows.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), start ? h('div', { class: 'go' }, btn('Start', 'ticket', go)) : null);
}
export function menu(R) {
  const w = R.w, S = R.story, sound = btn(soundOn() ? 'Sound is on' : 'Sound is off', 'link', () => { setSound(!soundOn()); sound.textContent = soundOn() ? 'Sound is on' : 'Sound is off'; });
  const C = R.api.counts, tell = () => (C.on ? 'Play counts are on' : 'Play counts are off'), counted = C.usable && btn(tell(), 'link', () => { C.set(!C.on); counted.textContent = tell(); });
  const count = [['Chimes', w.chimes.length, 12, 'All twelve start the big clock again'], ['Stories', QUESTS.filter((q) => S.done(q.id)).length, QUESTS.length, 'Help people for chimes, masks and tickets'], ['Rides escaped', (w.rides || []).length, LEVELS.length, 'Puzzles you solve with your own echoes'], ['Lost minutes', w.minutes.length, 60, '2 tickets each, and prizes for finding lots'], ['Masks', w.masks.length, MASKS.length, 'Each one opens different places'], ['Notebook pages', w.secrets.length, NOTES.length, 'Hidden. They tell you how it all began'], ['Echo chests', w.twins.length, 12, 'Need you and your echo at the same time'], ['Races run', Object.keys(w.races).length, RACES.length, 'Beat the clock for tickets']];
  card(cardTop('The fair', closeCard), h('p', { class: 'soft' }, `${w.tickets} tickets to spend on hats and coats at the prize booth`), h('dl', { class: 'tally' }, count.flatMap(([a, b, c, d]) => [h('dt', {}, a, h('span', {}, d)), h('dd', {}, `${b} of ${c}`)])), h('div', { class: 'go' }, btn('Stories', 'ticket', () => stories(R)), btn('Masks and clothes', 'ticket dark', () => masks(R)), w.secrets.length ? btn('The notebook', 'ticket dark', () => notebook(R)) : null, btn('Friends', 'ticket dark', () => R.api.friends()), btn('How to play', 'ticket dark', () => howTo(R)), h('div', { class: 'pair' }, sound, btn('Leave the fair', 'link', () => { closeCard(); R.api.home(); })), counted || null));
}
function notebook(R) { card(cardTop('The notebook', () => menu(R)), h('ol', { class: 'pages' }, NOTES.slice(0, R.w.secrets.length).map((n) => h('li', {}, n)))); }

export function stories(R) {
  const S = R.story, w = R.w, here = { t: R.t, x: R.pos.x, z: R.pos.z, where: (id) => R.crowd.place(id, R.t) || SPOTS.fountain }, open = [...S.active, ...S.offers.filter((q) => S.open(...(R.crowd.place(q.who, R.t) || [0, 0])))].sort((a, b) => (a.main ? 0 : 1) - (b.main ? 0 : 1) || (w.q[a.id] ? 0 : 1) - (w.q[b.id] ? 0 : 1)), done = QUESTS.filter((q) => S.done(q.id));
  const row = (q) => { const g = S.goal(q, here); return btn([h('b', {}, q.name), h('span', {}, w.q[q.id] ? g.text + (g.n ? ` (${g.n[0]} of ${g.n[1]})` : '') : g.text)], 'story' + (q.main ? ' main' : ''), () => { w.track = q.id; R.stale = true; R.api.keep(); closeCard(); }, { 'aria-pressed': String(w.track === q.id) }); };
  const main = open.filter((q) => q.main), side = open.filter((q) => !q.main);
  card(cardTop('Stories', closeCard), h('p', { class: 'soft' }, 'Pick one and the lights on the ground will show you the way.'), h('div', { class: 'list' }, main.map(row)), side.length ? h('h3', {}, 'Other people who need you') : null, h('div', { class: 'list' }, side.map(row)), done.length ? h('p', { class: 'soft' }, `Finished: ${done.map((q) => q.name).join(', ')}.`) : null);
}

function draw(R) {
  const W = 760, H = Math.round((W * (BOUNDS.z1 - BOUNDS.z0)) / (BOUNDS.x1 - BOUNDS.x0)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = W / (BOUNDS.x1 - BOUNDS.x0), X = (v) => (v - BOUNDS.x0) * k, Z = (v) => (v - BOUNDS.z0) * k, w = R.w, open = (a) => a.need <= w.chimes.length;
  x.fillStyle = '#17112e'; x.fillRect(0, 0, W, H); for (const a of AREAS) { x.fillStyle = !open(a) ? '#241c42' : a.id === 'pier' ? '#1d3f63' : a.ground === 'grass' ? '#35563f' : '#57466f'; x.beginPath(); x.roundRect(X(a.x0) + 3, Z(a.z0) + 3, (a.x1 - a.x0) * k - 6, (a.z1 - a.z0) * k - 6, 16); x.fill(); }
  if (open(AREAS.find((a) => a.id === 'pier'))) { x.fillStyle = '#a07a5c'; for (const [a, b, d, e] of DECKS) x.fillRect(X(a), Z(b), (d - a) * k, (e - b) * k); }
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = 'rgba(251,238,210,.4)'; x.lineWidth = 9; for (const p of WALKS) { const mid = p[p.length >> 1], a = AREAS.find((q) => mid[0] >= q.x0 && mid[0] < q.x1 && mid[1] >= q.z0 && mid[1] < q.z1); if (a && !open(a)) continue; x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Z(b))); x.stroke(); }
  const dot = (a, b, r, col, line = '#1c1228') => { x.beginPath(); x.arc(X(a), Z(b), r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 4; x.strokeStyle = line; x.stroke(); };
  for (const d of DOORS) { const a = AREAS.find((q) => d.at[0] >= q.x0 && d.at[0] < q.x1 && d.at[1] >= q.z0 && d.at[1] < q.z1); if (a && open(a)) { x.fillStyle = (w.rides || []).includes(d.ride) ? '#8d7fb5' : '#e080ff'; x.strokeStyle = '#1c1228'; x.lineWidth = 4; x.beginPath(); x.roundRect(X(d.x) - 11, Z(d.z) - 13, 22, 26, [11, 11, 3, 3]); x.fill(); x.stroke(); } }
  const seen = new Set(w.met); for (const id of Object.keys(FOLK)) { const p = R.crowd.place(id, R.t); if (!p || !(seen.has(id) || R.story.offers.some((q) => q.who === id)) || !R.story.open(...p)) continue; dot(p[0], p[1], 9, R.story.offers.some((q) => q.who === id) ? '#ffcf6a' : '#fbeed2'); }
  for (const p of R.G.peers.values()) if (p.at) dot(p.at.x, p.at.z, 12, '#7fe0d0'); const g = R.goal?.at; if (g) { x.beginPath(); x.moveTo(X(g[0]) - 18, Z(g[1]) - 34); x.lineTo(X(g[0]) + 18, Z(g[1]) - 34); x.lineTo(X(g[0]), Z(g[1]) - 5); x.closePath(); x.fillStyle = '#ff8a4a'; x.strokeStyle = '#1c1228'; x.lineWidth = 6; x.stroke(); x.fill(); }
  x.save(); x.translate(X(R.pos.x), Z(R.pos.z)); x.rotate(-R.G.me.yaw + Math.PI); x.beginPath(); x.moveTo(0, -22); x.lineTo(16, 16); x.lineTo(0, 7); x.lineTo(-16, 16); x.closePath(); x.lineWidth = 8; x.strokeStyle = '#1c1228'; x.stroke(); x.fillStyle = '#fff'; x.fill(); x.restore();
  x.textAlign = 'center'; x.lineJoin = 'round'; for (const a of AREAS) { const cx = X((a.x0 + a.x1) / 2), cz = Z(a.z1) - 20; x.font = '700 27px "Figtree Variable", sans-serif'; x.lineWidth = 7; x.strokeStyle = '#17112e'; x.fillStyle = open(a) ? '#fff1cd' : '#9d90bd'; x.strokeText(a.name, cx, cz); x.fillText(a.name, cx, cz); if (!open(a)) { x.font = '400 46px Limelight, serif'; x.fillStyle = '#9d90bd'; x.fillText(String(a.need), cx, Z((a.z0 + a.z1) / 2)); x.font = '600 22px "Figtree Variable", sans-serif'; x.fillText(a.need === 1 ? 'chime' : 'chimes', cx, Z((a.z0 + a.z1) / 2) + 28); } }
  return { c, X: (v) => (X(v) / W) * 100, Z: (v) => (Z(v) / H) * 100 };
}
function mapCard(R, going) {
  const m = draw(R), w = R.w, box = h('div', { class: 'map' }, m.c, LANTERNS.filter((l) => w.lanterns.includes(l.id)).map((l) => h('button', { class: 'lan' + (going ? ' go' : ''), type: 'button', style: `left:${m.X(l.x)}%;top:${m.Z(l.z)}%`, 'aria-label': `Lantern in ${AREAS.find((a) => a.id === l.id).name}`, onclick: () => { if (going) { sfx('lamp'); R.travel(l); } else say('Stand by any lit lantern to travel to this one.', 3); } })));
  card(cardTop(going ? 'Travel by lantern' : 'Map', closeCard), box, h('p', { class: 'soft' }, going ? (w.lanterns.length > 1 ? 'Tap a lantern to step out beside it.' : 'This is the only lantern you\'ve lit. Light another to travel between them.') : R.goal ? R.goal.text : 'Pick a story and it will show up here.'), h('div', { class: 'key' }, h('span', { class: 'k1' }, 'You'), h('span', { class: 'k2' }, 'Next'), h('span', { class: 'k3' }, 'Rides'), h('span', { class: 'k4' }, 'People'), h('span', { class: 'k5' }, 'Lanterns')));
}
export const map = (R) => mapCard(R, false); export const travel = (R) => mapCard(R, true);

export function masks(R) {
  const w = R.w, save = R.api.save, C = canOf(save.mask), own = MASKS.map((m, i) => ({ ...m, i })).filter((m) => w.masks.includes(m.id)), rest = MASKS.filter((m) => !w.masks.includes(m.id) && FROM[m.id]);
  const redo = () => { const s = UI.card?.querySelector('.card').scrollTop; masks(R); UI.card.querySelector('.card').scrollTop = s; }, dress = () => { R.api.keep(); R.api.dress(); R.G.me.place(R.pos.x, R.pos.z); R.G.room?.set({ mask: save.mask, coat: w.coat, hat: w.hat }); redo(); };
  card(cardTop('Masks and clothes', closeCard), h('p', {}, `You're the ${MASKS[save.mask].name}. ${CAN[C].short}.`), h('div', { class: 'masks two' }, own.map((m) => btn([h('b', {}, m.name), h('span', {}, CAN[canOf(m.i)].name)], '', () => { R.wearMask(m.i); redo(); }, { 'aria-pressed': String(m.i === save.mask) }))), rest.length ? h('p', { class: 'soft' }, `Still to earn: ${rest.slice(0, 5).map((m) => `the ${m.name} from ${FROM[m.id]}`).join(', ')}${rest.length > 5 ? `, and ${rest.length - 5} more` : ''}.`) : null,
    h('h3', {}, 'Hat'), h('div', { class: 'masks' }, HATS.map(([n, id], i) => (!i || w.hats.includes(id) ? btn(n, 'plain', () => { w.hat = i; dress(); }, { 'aria-pressed': String((w.hat || 0) === i) }) : null))), h('h3', {}, 'Coat'), h('div', { class: 'coats' }, COATS.map(([n, c], i) => (!i || w.coats.includes(i) ? h('button', { type: 'button', style: `--c:${hex(c ?? MASKS[save.mask].coat)}`, 'aria-label': n, 'aria-pressed': String((w.coat || 0) === i), onclick: () => { sfx('tap'); w.coat = i; dress(); } }) : null))), w.hats.length + w.coats.length < 3 ? h('p', { class: 'soft' }, 'Mr. Penhaligon in the Midway swaps tickets for hats and coats.') : null);
}

export function shop(R) {
  const w = R.w, row = ([kind, id, cost]) => { const have = kind === 'hat' ? w.hats.includes(id) : w.coats.includes(id), name = kind === 'hat' ? HATS.find((x) => x[1] === id)[0] : `${COATS[id][0]} coat`; const b = btn([kind === 'coat' ? h('i', { style: `--c:${hex(COATS[id][1])}` }) : null, h('b', {}, name), h('span', {}, have ? 'Yours' : `${cost} tickets`)], 'prize', () => { if (w.tickets < cost) { sfx('wrong'); b.lastChild.textContent = `${cost - w.tickets} more to go`; return; } w.tickets -= cost; (kind === 'hat' ? w.hats : w.coats).push(id); if (kind === 'hat') w.hat = HATS.findIndex((x) => x[1] === id); else w.coat = id; sfx('take'); R.api.keep(); R.api.dress(); R.G.me.place(R.pos.x, R.pos.z); const s = UI.card.querySelector('.card').scrollTop; shop(R); UI.card.querySelector('.card').scrollTop = s; }, { disabled: have }); return b; };
  const medals = Object.keys(GAMES).map((g) => [g, MEDALS[g].filter((v) => (w.best[g] || 0) >= v).length]); card(cardTop('Prizes', closeCard), h('p', {}, `You have ${w.tickets} tickets. Win more at the stalls, in races, and by helping people.`), h('div', { class: 'list' }, SHOP.map(row)), h('p', { class: 'soft' }, `Medals from ${medals.filter(([, m]) => m).length} of ${medals.length} stalls, ${medals.filter(([, m]) => m === 3).length} of them gold.`));
}

export function ending(R) {
  const w = R.w, left = QUESTS.length - QUESTS.filter((q) => R.story.done(q.id)).length; sfx('win'); R.dawn = 0; R.api.keep();
  card(h('h2', {}, 'One minute past'), h('p', {}, 'The clock is going again, and tomorrow is here. Isolde\'s sister is the first one off the boat.'), h('p', {}, 'The land is sold, so the fair will pack up and find another field. Everybody\'s going. Mr. Vane has started a new list of names, and yours is at the top.'), h('p', {}, 'He asked you to look after the clock until then. You can keep exploring as long as you like.'), h('p', { class: 'soft' }, `You have the Stag mask and a gold crown.${left ? ` ${left} ${left === 1 ? 'story is' : 'stories are'} still waiting, and ${60 - w.minutes.length} lost minutes.` : ''}`), h('div', { class: 'go' }, btn('Wear them', 'ticket red', () => { closeCard(); w.hat = HATS.findIndex((x) => x[1] === 'crown'); R.wearMask(maskNo('stag')); }), btn('Stay at the fair', 'ticket', closeCard)));
}
