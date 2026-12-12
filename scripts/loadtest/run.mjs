// Load test runner (one GitHub runner = one network address). Reads only: no sign-ins, no writes, nothing that
// emails, texts, charges or calls an AI. Every runner starts each stage at the same clock time (START), so
// the stages add up across runners. Writes results/<runner>.json.
// Env: START (epoch ms), RUNNER (id), HOBBY_URL, HOBBY_ANON, TS_URL, OUT
import { writeFileSync, mkdirSync } from 'node:fs';

const START = Number(process.env.START);
const RUNNER = process.env.RUNNER || '1';
const STAGES = [2, 5, 10, 20, 35, 50];   // test users per runner, each stage STAGE_MS long
const STAGE_MS = 25_000;
const THINK = [2000, 4000];              // pause between one user's requests (ms)
const H = process.env.HOBBY_URL, A = process.env.HOBBY_ANON, T = process.env.TS_URL;
const sb = { apikey: A, Authorization: 'Bearer ' + A };

export const TARGETS = [
  // { id: 'hood-league-site', name: 'hood-league.com home page (static)', url: 'https://hood-league.com/' },
  // { id: 'weltzcraft-site', name: 'weltzcraft.com home page (worker)', url: 'https://weltzcraft.com/' },
  // { id: 'hobby-api-health', name: 'Hobby API + database (health)', url: H + '/functions/v1/api/health' },
  { id: 'hobby-api-playoff', name: 'Playoff league page (demo league, guest view)', url: H + '/functions/v1/api/playoff/rcd9bwnzbd28' },
  // { id: 'stride-recipes', name: 'Shop Stride community recipes (database read)', url: H + '/rest/v1/grocery_community_recipes?select=id,title,category,emoji,minutes,photo_url&order=created_at.desc&limit=30', headers: sb },
  // { id: 'talkshops-site', name: 'talkshops.app page (talkshops.pages.dev)', url: 'https://talkshops.pages.dev/' },
  // { id: 'talkshops-api', name: 'Talk Shops API (health)', url: T + '/functions/v1/api/health' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = (t) => sleep(Math.max(0, t - Date.now()));

async function one(target) {
  const t0 = performance.now();
  try {
    const r = await fetch(target.url, { headers: { 'User-Agent': 'weltzcraft-loadtest/1', ...(target.headers || {}) }, signal: AbortSignal.timeout(15_000) });
    await r.arrayBuffer();
    return { ms: Math.round(performance.now() - t0), status: r.status };
  } catch (e) {
    return { ms: Math.round(performance.now() - t0), status: e.name === 'TimeoutError' ? 'timeout' : 'neterr' };
  }
}

const out = { runner: RUNNER, targets: {} };
let t = START;
for (const target of TARGETS) {
  out.targets[target.id] = { name: target.name, stages: [] };
  for (const users of STAGES) {
    const end = t + STAGE_MS;
    await until(t);
    const rec = { users, results: [] };
    await Promise.all(Array.from({ length: users }, async (_, i) => {
      await sleep(Math.random() * THINK[1] * (i ? 1 : 0)); // spread the first requests out
      while (Date.now() < end) {
        rec.results.push(await one(target));
        await sleep(THINK[0] + Math.random() * (THINK[1] - THINK[0]));
      }
    }));
    out.targets[target.id].stages.push(rec);
    t = end + 3000; // short gap between stages
  }
}
mkdirSync(process.env.OUT || 'results', { recursive: true });
writeFileSync(`${process.env.OUT || 'results'}/${RUNNER}.json`, JSON.stringify(out));
console.log('done', RUNNER);
