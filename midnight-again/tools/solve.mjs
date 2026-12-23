// Plays every ride with scripted nights to prove it can be finished with the echoes it gives you,
// and writes the Fairkeeper's own echoes (used until a real person has left one).
import { writeFileSync } from 'node:fs';
import { LEVELS, HZ } from '../src/levels.js';
import { canOf } from './cans.mjs';
import { Sim, Recorder, SPEED, at, helps } from '../src/sim.js';

const DT = 1 / 30;
// A night is a list of steps: [column, row] walk there, a number = wait until that second, 'm4' = wear mask 4.
export function night(lv, steps, echoes, stranger) {
  const w = steps.find((q) => typeof q === 'string'), can = w ? canOf(+w.slice(1)) : null; steps = steps.filter((q) => typeof q !== 'string');
  const s = new Sim(lv), me = { can, id: 'me', who: 'me', x: s.start.x, z: s.start.z }, rec = new Recorder();
  const bodies = [me, ...echoes.map((k, i) => ({ id: 'e' + i, who: 'echo', k: k.track || k, can: k.can })), ...(stranger ? [{ id: 's', who: 'stranger', k: stranger }] : [])];
  const X = (q) => (q - (s.w - 1) / 2) * 2, Z = (r) => (r - (s.h - 1) / 2) * 2;
  let i = 0, wonAt = 0, hits = 0;
  while (s.t < lv.time) {
    const st = steps[i];
    if (typeof st === 'number') { if (s.t >= st) i++; }
    else if (st) {
      const dx = X(st[0]) - me.x, dz = Z(st[1]) - me.z, d = Math.hypot(dx, dz);
      if (d < 0.12) i++; else { const v = Math.min(d, SPEED * DT); s.move(me, (dx / d) * v, (dz / d) * v); }
    }
    rec.add(s.t, me);
    for (const b of bodies) if (b.k) at(b.k, s.t, b);
    s.step(DT, bodies);
    if (s.hit.has('me')) { hits++; me.x = s.start.x; me.z = s.start.z; }
    if (s.won) { wonAt = s.t; break; }
  }
  return { track: rec.a, wonAt, hits, can };
}

const STRANGER = { 1: [[4, 6.8], [2, 6.8], 3, [2, 5], 13, [2, 6.8], [3, 7]], 5: [2, [1, 7.6], 6, [1, 8], 21, [1, 7]], 7: [3, [5, 10], 24, [4, 10]] };
const PLANS = [
  [[[4, 6], [2, 5]], [[4, 3.4], 5, [4, 1]]],
  [[[4, 6.9], [5.5, 6.5], [5.5, 3], 7, [4, 3], [4, 1]]],
  [[[5, 7], [1, 7], [1, 5]], [[5, 7], [9, 7], [9, 5]], [[5, 7], [5, 3], 6, [5, 1]]],
  [[[5, 7], [1.4, 7], [7, 7], [7, 4]], [[5, 7], [7, 7], [7, 5], 5, [7, 1], [8.6, 1], [1, 1]]],
  [[[4, 7.6], [2, 8]], [[4, 7], 6, [4, 3], [2, 3], [2, 4]], [[4, 7], 6, [4, 3], 9, [4, 1]]],
  [[[4, 7], [7, 8]], [[4, 7], [6, 7], 3, [6, 4]], [[4, 7], [2, 7], 5.3, [2, 3], 9, [2, 1]]],
  [[[5, 8.6], [8, 8], [8, 7], 4.9, [8, 4], [9, 4]], [[5, 8.4], [2, 8.6], 5, [1.4, 9], [2, 8.4], [2, 4.6]], [[5, 8], [2, 7], 4.9, [2, 4.6], 7.2, [2, 4], [4.4, 4], [4.4, 3], [5, 3], [5, 1]]],
  [[[5, 10], [2, 10], 6.6, [2, 7], [1, 7], [1, 5]], [[5, 10], [8, 10], 6.6, [8, 7], [9, 7], [9, 5]], [[5, 10.6], [2.4, 10.6], 7, [1.4, 11], [2, 10], [2, 7], [4, 7]], [[5, 10], [2, 10], 6.6, [2, 7], [3, 7], 9.4, [4.4, 7], [5, 6], [5, 5.6], [4, 5], [4, 3], [5, 3], [5, 1]]],
  [[[1, 8], 7, [9, 8]], [[5, 6], 2, [5, 4], [2, 4]], [[5, 4], 5.5, [8, 4]], [[5, 4], 11.3, [5, 1]]],
  [[[4, 7], [2, 7], [2, 6]], [[4, 7], [6, 7], 3, [6, 4]], [[4, 7], [2, 7], 5, [2, 2]], [[4, 7], [6, 7], 8, [6, 1]]],
  [[[6, 6], [3, 6], 2.6, [1.4, 6], [5.6, 6]], [[6, 6], [5.6, 6.1], 5.1, [9, 6], [9, 5]], [[6, 6], [9, 6], [9, 5], 6.9, [9, 2], [9, 1], [8.6, 1], [1, 1]]],
  [[[1, 9], 6, [9, 9]], [[5, 7], [3, 7], 4.8, [3, 4], [2, 3]], [[5, 7], [7, 7], 9.4, [7, 4], [9, 4]], [[5, 7], [7, 7], 9.4, [7, 3], 11, [7, 1]]],
  [[[5, 8], [9, 9]], [[5, 8], [1, 9], 5, [1.6, 8], [2, 8], [2, 5], [2, 4]], [[5, 8], [8, 8], 3, [8, 5], [8, 4]], [[5, 8], [2, 8], 3, [2, 5], [3, 3], 9, [5, 3], [5, 1]]],
  [[[4, 8.8], [2, 8], 4.9, [5, 8], 9.3, [8, 8]], [[7, 7], [7, 5], [1, 5], [1, 3], [9, 3], [9, 1], [1, 1]]],
  [[[4, 8], [1, 8]], [[5, 7], [3, 7], 2.6, [1.3, 7], [7.6, 7]], [[5, 7], [7.6, 7], 5.9, [9, 7], [9, 5], [6, 5]], [[5, 7], [9, 7], [9, 5], [5.6, 5], 8.6, [1, 5], [1, 3.6], [1, 3], [9, 3], [9, 1], [1, 1]]],
  [[[4, 9.6], [1, 10], 6, [5, 9]], [[6, 9.6], [9, 10]], [[5, 9], [2, 9], 3, [2, 6], [3, 6], [3, 4], [3, 3], [1, 3]], [[5, 9], [8, 9], 3, [8, 6], [7, 6], [7, 4], [7, 3], [9, 3]], [[5, 9], [8, 9], 3, [8, 6], [7, 6], [7, 4], [7, 3], [5, 3], 8.6, [5, 1]]],
  [['m4', [2, 9]], ['m3', [5, 8], 2.2, [5, 3], [1, 3], [1, 6]], ['m1', [5, 8], 2.2, [5, 3], [9, 3], 8, [9, 6]], ['m1', [5, 8], 2.2, [5, 3], 10, [5, 1]]],
  [['m4', [2, 9], 5, [8, 9]], ['m1', [5, 8], [9, 8], 2.2, [9, 5], [8, 4]], ['m5', [5, 8], [1, 8], 5, [1, 5], [2, 4.6]], ['m1', [5, 8], [5, 3], 8.5, [5, 1]]],
  [['m3', [8, 8], [9, 8], [9, 9]], ['m4', [5, 7], 2.6, [5, 5], [2, 5]], ['m1', [5, 7], 2.6, [5, 4], 5, [5, 1]]],
  [['m4', [2, 10]], ['m2', [6, 9], 1.9, [6, 3], [1, 3], [1, 6]], ['m3', [6, 9], 1.9, [6, 3], [11, 3], 8.2, [11, 6]], ['m5', [6, 9], 1.9, [6, 3], [1.5, 3]], ['m4', [6, 9], 1.9, [6, 3], 10.5, [6, 1]]],
];
const seeds = {}; let bad = 0;
LEVELS.forEach((lv, i) => {
  const stranger = STRANGER[i] && night(lv, STRANGER[i], []).track;
  if (stranger) { seeds[i] = stranger; if (helps(lv, stranger) < 3) { bad++; console.log('stranger does not help on', i + 1); } }
  const echoes = []; let last;
  if (PLANS[i].length - 1 > lv.echoes) { bad++; console.log('too many nights planned', i + 1); }
  for (const plan of PLANS[i]) {
    last = night(lv, plan, echoes, stranger); echoes.push(last);
    if (last.hits) console.log(`  ride ${i + 1}, night ${echoes.length}: sent back ${last.hits}x`);
  }
  // It must not be possible to stroll out on the first night.
  const alone = PLANS[i].length > 1 && night(lv, PLANS[i].at(-1), [], stranger).wonAt;
  console.log(`${last.wonAt && !alone ? 'ok  ' : 'FAIL'} ${i + 1} ${lv.name}: out at ${last.wonAt.toFixed(1)} s of ${lv.time}, ${PLANS[i].length} nights`);
  if (!last.wonAt || alone) bad++;
});
if (process.argv.includes('--write')) writeFileSync(new URL('../src/seeds.json', import.meta.url), JSON.stringify(seeds));
export { PLANS };
process.exit(bad ? 1 : 0);
