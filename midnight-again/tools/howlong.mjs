// How long the game takes a person. node tools/howlong.mjs <moving minutes: main story> <moving minutes: everything>
// The two numbers come from tools/campaign.cjs (movingMinutes), which walks every route. Reading is counted here
// word by word, and rides from the solver's shortest answers. The rest are guesses about people, all listed below.
import { QUESTS } from '../src/world/story.js';
import { LEVELS } from '../src/levels.js';
import { execSync } from 'node:child_process';
const [main, all] = process.argv.slice(2).map(Number);
const solved = execSync('node tools/solve.mjs', { encoding: 'utf8' }).split('\n').map((l) => /^ok\s+(\d+).*of (\d+), (\d+) nights?/.exec(l)).filter(Boolean).map((m) => ({ n: +m[1] - 1, limit: +m[2], nights: +m[3] }));
const PEOPLE = { quick: { wpm: 260, tap: 0.6, lost: 1.1, seek: 1.4, ride: 1.6, stall: 60, race: 1.5, card: 3 }, typical: { wpm: 180, tap: 1, lost: 1.35, seek: 2, ride: 3, stall: 130, race: 3, card: 5 } };
function read(qs) { let words = 0, lines = 0; const eat = (s) => { if (typeof s === 'string') { words += s.split(/\s+/).length; lines++; } }; for (const q of qs) for (const s of q.steps) { const say = [...(s.say || []), ...(s.text ? [s.text].flat() : []), ...(s.who && typeof s.who === 'object' ? Object.values(s.who).flat() : [])]; for (const l of say) if (Array.isArray(l)) { eat(l[0]); for (const o of l[1]) words += o[0].split(/\s+/).length; eat(l[1][0][1]); } else eat(l); eat(s.goal); } return { words, lines }; }
for (const [name, qs, move] of [['Main story', QUESTS.filter((q) => q.main), main], ['Everything', QUESTS, all]]) {
  const steps = qs.flatMap((q) => q.steps), rides = [...new Set(steps.filter((s) => s.do === 'ride').map((s) => s.n))], n = name === 'Everything' ? LEVELS.map((_, i) => i) : rides, stalls = steps.filter((s) => s.do === 'game').length + (name === 'Everything' ? 7 : 0), { words, lines } = read(qs), races = name === 'Everything' ? 8 * 35 : 0; console.log(`\n${name}: ${words} words, ${n.length} rides, ${stalls} stall games, ${move} minutes moving at best`);
  for (const [who, P] of Object.entries(PEOPLE)) { const extra = move - main, t = { walking: main * P.lost + (name === 'Everything' ? extra * P.seek : 0), reading: words / P.wpm + (lines * P.tap) / 60, rides: n.reduce((a, i) => { const r = solved.find((x) => x.n === i) || { limit: LEVELS[i].time, nights: 3 }; return a + (r.nights * r.limit * 0.75 + 12) * P.ride; }, 0) / 60, stalls: (stalls * P.stall) / 60, races: (races * P.race) / 60, cards: (qs.length * 2 * P.card) / 60 }, sum = Object.values(t).reduce((a, b) => a + b); console.log(`  ${who}: ${Math.floor(sum / 60)} h ${Math.round(sum % 60)} min  (${Object.entries(t).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')})`); }
}
