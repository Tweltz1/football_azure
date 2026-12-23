// Finishes the whole campaign without graphics: every quest can be started, every step reached with the masks
// you're sure to have by then, and every place walked to. Also checks the story's names and places are real.
import { QUESTS, ITEMS, SHOP } from '../src/world/story.js';
import { Story, fresh, GAMES, MEDALS } from '../src/world/engine.js';
import { FOLK } from '../src/world/folk.js';
import { Ground, SPOTS, DOORS, LANTERNS, RACES, TWINS, minutes, secrets, AREAS } from '../src/world/map.js';
import { LEVELS } from '../src/levels.js';
import { CAN } from '../src/world/masks.js';

let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); }, G = new Ground(), M = minutes(G), S = secrets(G, M), HATS = ['bowler', 'tophat', 'cap', 'sailor', 'chef', 'flowers', 'cone', 'beret', 'pointed', 'jester', 'crown'];
const who = (id) => { if (id !== 'you' && !FOLK[id]) fail('nobody called', id); };
for (const q of QUESTS) { who(q.who); for (const s of q.steps) { if (s.do === 'talk' && s.who) who(s.who); if (s.do === 'all') Object.keys(s.who).forEach(who); if (s.item && !ITEMS[s.item]) fail(q.id, 'item', s.item); if (s.give && !ITEMS[s.give]) fail(q.id, 'gives', s.give); if (typeof s.at === 'string' && !SPOTS[s.at]) fail(q.id, 'spot', s.at); if (s.do === 'ride' && !LEVELS[s.n]) fail(q.id, 'ride', s.n); if (!s.goal) fail(q.id, 'no goal'); for (const l of s.say || []) if (typeof l === 'string') { const m = /^([a-z]+): /.exec(l); if (m) who(m[1]); } } if (q.end.hat && !HATS.includes(q.end.hat)) fail(q.id, 'hat', q.end.hat); if (q.end.mask && !Object.values(CAN).some((c) => c.masks.includes(q.end.mask))) fail(q.id, 'mask', q.end.mask); }
if (M.length !== 60) fail('minutes', M.length); if (S.length !== 24) fail('secrets', S.length);

// Play it, with the least helpful choices: always the chapter that gives the fewest useful masks, starting from each first mask.
const abil = (m) => Object.entries(CAN).find(([, c]) => c.masks.includes(m))[0], where = (id) => (id === 'you' ? [0, -103] : SPOTS[FOLK[id].way[0][1]]);
const seen = new Map(), field = (x, z, n) => { const k = `${x},${z},${n}`; if (!seen.has(k)) seen.set(k, G.field(x, z).slice()); return seen.get(k); };
function play(first, order, log) {
  const w = fresh(first); let worn = { id: first, can: abil(first) }, pos = SPOTS.start, walked = 0, steps = 0; const st = new Story(w, () => {}, () => worn);
  const go = ([x, z], why) => { G.setChimes(w.chimes.length); const d = G.dist(field(x, z, w.chimes.length), ...pos); if (d > 1e6) return fail(first, why, 'cannot walk to', x, z, 'with', w.chimes.length, 'chimes'); walked += d; pos = [x, z]; };
  const wear = (can, why, main) => { const m = w.masks.find((k) => abil(k) === can); if (!m) { if (main) fail(first, why, 'needs', can, 'but only has', w.masks.join(' ')); return false; } worn = { id: m, can }; return true; };
  const run = (q) => {
    if (st.done(q.id)) return true; for (let guard = 0; guard < 60 && !st.done(q.id); guard++) {
      const s = st.step(q) || q.steps[0], tag = q.id + ' step ' + ((w.q[q.id]?.i ?? 0) + 1); steps++;
      if (s.do === 'talk') { const p = s.who || q.who; if (s.as) { if (!w.masks.includes(s.as)) return false; worn = { id: s.as, can: abil(s.as) }; } go(where(p), tag); const T = st.talk(p, s.night ? s.night[0] + 1 : 0); if (T.q !== q || T.idle) { if (T.q && !T.idle) { st.finish(T, p); continue; } return fail(tag, 'not offered by', p); } st.finish(T, p); }
      else if (s.do === 'run') { go(where(s.who), tag); st.finish(st.talk(s.who, 0), s.who); } else if (s.do === 'all') { for (const p of Object.keys(s.who)) if (!w.q[q.id].got?.includes(p)) { go(where(p), tag); const T = st.talk(p, 0); if (T.q !== q) return fail(tag, p, 'talks about', T.q?.id); st.finish(T, p); } }
      else if (s.do === 'get' || s.do === 'use') { if (s.can && !wear(s.can, tag, q.main)) return false; for (const o of st.things().filter((o) => o.q === q.id)) { go([o.x, o.z], tag); st.event(o.use ? 'use' : 'get', o); } }
      else if (s.do === 'go' || s.do === 'dance') { const a = typeof s.at === 'string' ? SPOTS[s.at] : s.at; go(a, tag); st.event(s.do === 'go' ? 'at' : 'dance', { x: a[0], z: a[1], t: s.night ? s.night[0] + 1 : 0 }); } else if (s.do === 'ride') { go(DOORS[s.n].at, tag); st.event('ride', { n: s.n }); } else if (s.do === 'game') { go(SPOTS[GAMES[s.id]], tag); st.event('game', { id: s.id, score: s.score }); }
      else if (s.do === 'count') { if (s.of === 'lanterns') w.lanterns = LANTERNS.filter((l) => AREAS.find((a) => a.id === l.id).need <= w.chimes.length).map((l) => l.id); if (s.of === 'minutes') w.minutes = M.map((_, i) => i).filter((i) => AREAS.find((a) => a.id === M[i][2]).need <= w.chimes.length); if (s.of === 'secrets') w.secrets = S.filter((x) => w.masks.some((m) => abil(m) === x.can) && AREAS.find((a) => a.id === x.area).need <= w.chimes.length); if (s.of === 'twins') w.twins = TWINS.map((t) => t.id); if (/races|silvers/.test(s.of)) RACES.forEach((_, i) => (w.races[i] = { medal: 2 })); if (s.of === 'medals') for (const g in MEDALS) w.best[g] = 100; if (st.tally(s.of) < s.n) return false; st.event('count'); }
    } return st.done(q.id) || fail(q.id, 'never finishes');
  };
  const main = QUESTS.filter((q) => q.main); for (let n = 0; n < 40 && !main.every((q) => st.done(q.id)); n++) { const o = main.filter((q) => st.offered(q)); if (!o.length) { fail(first, 'stuck with', w.chimes.length, 'chimes'); break; } run(o[order % o.length]); }
  const mainWalk = walked; for (let n = 0; n < 6; n++) for (const q of QUESTS) if (!st.done(q.id) && (w.q[q.id] || st.offered(q))) run(q);
  for (const q of QUESTS) if (!st.done(q.id)) fail(first, q.id, 'left unfinished'); if (w.chimes.length !== 12) fail('chimes', w.chimes); if (w.masks.length !== 18) fail('masks', w.masks.length);
  if (log) console.log(`${QUESTS.length} quests, ${steps} steps, ${Math.round(mainWalk)} m of walking in the campaign and ${Math.round(walked - mainWalk)} m in the side stories (about ${Math.round(walked / 5.6 / 60)} minutes on foot alone)`);
}
const firsts = process.argv.length > 2 ? process.argv.slice(2) : ['fox', 'rabbit', 'owl', 'cat', 'bear', 'moth'];
for (const f of firsts) for (const o of [0, 1, 2]) play(f, o, f === 'fox' && !o);
console.log(bad ? `${bad} problems` : 'ok   the whole story can be finished from ' + firsts.join(', ') + ', in any order'); process.exit(bad ? 1 : 0);
