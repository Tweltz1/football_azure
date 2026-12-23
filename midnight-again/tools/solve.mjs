// Plays every ride with scripted nights to prove it can be finished with the echoes it gives you,
// and writes the Fairkeeper's own echoes (used until a real person has left one).
import { writeFileSync } from 'node:fs';
import { LEVELS, HZ } from '../src/levels.js';
import { Sim, Recorder, SPEED, at, helps } from '../src/sim.js';

const DT = 1 / 30;
// A night is a list of steps: [column, row] walk there, a number = wait until that second.
export function night(lv, steps, echoes, stranger) {
  const s = new Sim(lv), me = { id: 'me', who: 'me', x: s.start.x, z: s.start.z }, rec = new Recorder();
  const bodies = [me, ...echoes.map((k, i) => ({ id: 'e' + i, who: 'echo', k })), ...(stranger ? [{ id: 's', who: 'stranger', k: stranger }] : [])];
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
  return { track: rec.a, wonAt, hits };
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
];
const seeds = {}; let bad = 0;
LEVELS.forEach((lv, i) => {
  const stranger = STRANGER[i] && night(lv, STRANGER[i], []).track;
  if (stranger) { seeds[i] = stranger; if (helps(lv, stranger) < 3) { bad++; console.log('stranger does not help on', i + 1); } }
  const echoes = []; let last;
  if (PLANS[i].length - 1 > lv.echoes) { bad++; console.log('too many nights planned', i + 1); }
  for (const plan of PLANS[i]) {
    last = night(lv, plan, echoes, stranger); echoes.push(last.track);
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
