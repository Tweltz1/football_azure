// Adds up every runner's results per target and stage; writes loadtest-results/report.md + summary.json.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dir = process.argv[2] || 'results';
const files = readdirSync(dir, { recursive: true }).filter((f) => /(^|\/)\d+\.json$/.test(String(f)));
const runs = files.map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const pct = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0);
const ok = (s) => typeof s === 'number' && s < 400;
const lines = [`# Load test ${new Date().toISOString()}`, '', `Runners (network addresses): ${runs.length}. Each test user waits 2-4 s between requests.`, ''];
const summary = {};
for (const id of Object.keys(runs[0]?.targets ?? {})) {
  const name = runs[0].targets[id].name;
  lines.push(`## ${name}`, '', '| test users | requests/s | p50 ms | p95 ms | p99 ms | failed | statuses |', '|---|---|---|---|---|---|---|');
  summary[id] = { name, stages: [] };
  const n = runs[0].targets[id].stages.length;
  for (let s = 0; s < n; s++) {
    const all = runs.flatMap((r) => r.targets[id].stages[s].results);
    const users = runs.reduce((a, r) => a + r.targets[id].stages[s].users, 0);
    const ms = all.map((x) => x.ms).sort((a, b) => a - b);
    const bad = all.filter((x) => !ok(x.status)).length;
    const st = {};
    for (const x of all) st[x.status] = (st[x.status] || 0) + 1;
    const row = { users, requests: all.length, rps: +(all.length / 25).toFixed(1), p50: pct(ms, 0.5), p95: pct(ms, 0.95), p99: pct(ms, 0.99), failed: all.length ? +(100 * bad / all.length).toFixed(1) : 0, statuses: st };
    summary[id].stages.push(row);
    lines.push(`| ${users} | ${row.rps} | ${row.p50} | ${row.p95} | ${row.p99} | ${row.failed}% | ${Object.entries(st).map(([k, v]) => `${k}:${v}`).join(' ')} |`);
  }
  lines.push('');
}
try {
  const lim = JSON.parse(readFileSync(`${dir}/limits/limits.json`, 'utf8'));
  lines.push('## Limit checks (live)', '');
  for (const l of lim) lines.push(`- ${l.name}: ${Object.entries(l.counts).map(([k, v]) => `${k}:${v}`).join(' ')}`);
  summary.limits = lim;
} catch { lines.push('(no limit check results)'); }
try { lines.push('', '## Database', '', readFileSync(`${dir}/db.txt`, 'utf8')); } catch {}
mkdirSync('loadtest-results', { recursive: true });
writeFileSync('loadtest-results/report.md', lines.join('\n') + '\n');
writeFileSync('loadtest-results/summary.json', JSON.stringify(summary, null, 1));
console.log(lines.join('\n'));
