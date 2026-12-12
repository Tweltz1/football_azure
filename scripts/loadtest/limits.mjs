// Checks that the new request limits answer 429 on the live sites (one runner, small counts, reads only).
const H = process.env.HOBBY_URL, A = process.env.HOBBY_ANON;
async function burst(name, url, n, conc, headers = {}) {
  const counts = {};
  let i = 0;
  await Promise.all(Array.from({ length: conc }, async () => {
    while (i++ < n) {
      try { const r = await fetch(url, { headers: { 'User-Agent': 'weltzcraft-loadtest/1', ...headers } }); await r.arrayBuffer(); counts[r.status] = (counts[r.status] || 0) + 1; }
      catch { counts.err = (counts.err || 0) + 1; }
    }
  }));
  return { name, sent: n, counts };
}
const res = [];
res.push(await burst('weltzcraft.com checkout route, 15 calls in a few seconds (worker limit 10/min)', 'https://weltzcraft.com/api/merch/checkout', 15, 3));
res.push(await burst('weltzcraft.com API, 90 calls in a few seconds (Cloudflare rule 60 per 10 s)', 'https://weltzcraft.com/api/app-versions', 90, 10));
res.push(await burst('Shop Stride grocery-runner, 340 calls in under a minute (limit 300/min)', H + '/functions/v1/grocery-runner?action=status', 340, 20, { apikey: A, Authorization: 'Bearer ' + A }));
res.push(await burst('Hobby API, 1300 calls in under a minute (flood limit 1200/min per address)', H + '/functions/v1/api/health', 1300, 25));
console.log(JSON.stringify(res));
process.stdout.write('');
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('results', { recursive: true });
writeFileSync('results/limits.json', JSON.stringify(res));
