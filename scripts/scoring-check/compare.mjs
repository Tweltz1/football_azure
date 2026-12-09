// Brute check: rebuild every played player-game's points from raw stats with the app's own rule table and compare
// with Sleeper's pts_std / pts_half_ppr / pts_ppr. Also: which rule keys Sleeper actually sends (a key it never sends
// means an organizer's change to that value would do nothing), and custom-value math through scoreStats.
import { readFileSync, readdirSync } from 'node:fs';
import { SCORING_GROUPS, defaultValue, scoreStats } from '../../supabase/functions/_shared/playoffScoring.ts';
const dir = process.argv[2];
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const BASES = [['std', 'pts_std'], ['half', 'pts_half_ppr'], ['ppr', 'pts_ppr']];
const isDefRow = (r) => r.pos === 'DEF' || /^[A-Z]{2,3}$/.test(r.id);
const BUCKETS = [['pts_allow_0', 0, 0], ['pts_allow_1_6', 1, 6], ['pts_allow_7_13', 7, 13], ['pts_allow_14_20', 14, 20], ['pts_allow_21_27', 21, 27], ['pts_allow_28_34', 28, 34], ['pts_allow_35p', 35, 999]];
function stat(s, key) {
  const n = Number(s[key]); if (Number.isFinite(n) && n) return n;
  const b = BUCKETS.find(([k]) => k === key);
  if (b && !BUCKETS.some(([k]) => Number(s[k]))) { const pa = Number(s.pts_allow); if (Number.isFinite(pa) && s.pts_allow != null) return pa >= b[1] && pa <= b[2] ? 1 : 0; }
  return 0;
}
const full = (s, base, def, custom = {}) => {
  let t = 0;
  for (const g of SCORING_GROUPS) { if ((g.who === 'def') !== def) continue; for (const r of g.rules) { const v = typeof custom[r.key] === 'number' ? custom[r.key] : defaultValue(r, base); t += v * stat(s, r.key); } }
  return Math.round(t * 100) / 100;
};
const res = {}; const residKeys = {}; const seen = {}; const examples = {};
let rows = 0;
for (const f of files) {
  for (const r of JSON.parse(readFileSync(`${dir}/${f}`))) {
    const def = isDefRow(r); const pos = def ? 'DEF' : r.pos; rows++;
    for (const k of Object.keys(r.stats)) if (Number(r.stats[k])) seen[k] = (seen[k] || 0) + 1;
    for (const [base, key] of BASES) {
      if (r.stats[key] == null) continue;
      const want = Number(r.stats[key]); const got = full(r.stats, base, def);
      const k = `${base} ${pos}`; res[k] ??= { n: 0, ok: 0 }; res[k].n++;
      if (Math.abs(want - got) < 0.011) res[k].ok++;
      else {
        const d = Math.round((want - got) * 100) / 100;
        const keys = Object.keys(r.stats).filter((x) => Number(r.stats[x]) && !x.startsWith('pts_') && !SCORING_GROUPS.some((g) => g.rules.some((q) => q.key === x)));
        const tag = `${k} diff ${d}`;
        residKeys[k] ??= {}; residKeys[k][d] = (residKeys[k][d] || 0) + 1;
        (examples[k] ??= []).length < 3 && examples[k].push({ f, name: r.name, want, got, extra: keys.slice(0, 25).map((x) => `${x}=${r.stats[x]}`).join(' ') });
      }
    }
  }
}
console.log('player-game rows', rows);
for (const [k, v] of Object.entries(res).sort()) console.log(`${k.padEnd(10)} ${v.ok}/${v.n} match${v.ok === v.n ? '' : '  diffs: ' + JSON.stringify(Object.entries(residKeys[k]).sort((a, b) => b[1] - a[1]).slice(0, 8))}`);
console.log('\nrule keys Sleeper sends (nonzero rows):');
for (const g of SCORING_GROUPS) for (const r of g.rules) console.log(`  ${r.key.padEnd(18)} ${seen[r.key] || 0}`);
console.log('\nother kicking/defense keys seen:', Object.entries(seen).filter(([k]) => /^(fg|xp|pts_allow|yds_allow|def_|blk|st_|ff|fum|sack|int|safe|tkl|qb_hit)/.test(k) && !SCORING_GROUPS.some((g) => g.rules.some((q) => q.key === k))).map(([k, n]) => `${k}:${n}`).join(' '));
console.log('\nexamples:', JSON.stringify(examples, null, 1).slice(0, 6000));
// custom values through the app's scoreStats vs a full rebuild, on rows where the preset rebuild matches Sleeper
let cn = 0, cok = 0; const bad = [];
const rnd = (() => { let x = 7; return () => (x = (x * 48271) % 2147483647) / 2147483647; })();
for (const f of files) for (const r of JSON.parse(readFileSync(`${dir}/${f}`))) for (const [base, key] of BASES) {
  const def = isDefRow(r); if (r.stats[key] == null) continue;
  if (Math.abs(full(r.stats, base, def) - Number(r.stats[key])) >= 0.011) continue;
  const custom = {}; for (const g of SCORING_GROUPS) for (const q of g.rules) if (rnd() < 0.4) custom[q.key] = Math.round((rnd() * 12 - 4) * 4) / 4;
  const got = scoreStats(r.stats, base, custom, def, Number(r.stats[key])); const want = full(r.stats, base, def, custom);
  cn++; if (Math.abs(got - want) < 0.011) cok++; else if (bad.length < 5) bad.push({ name: r.name, base, got, want });
}
console.log(`\ncustom values: ${cok}/${cn} match`, bad.length ? JSON.stringify(bad) : '');
