// Tests the free chat photo filter (supabase/functions/photo-check) with real photos from Wikimedia Commons:
// everyday "safe" photos must pass, nude/explicit photos must be blocked. Prints only file names and scores
// (this repo and its run logs are public); images are kept out of the logs and artifacts.
// CHECK_URL = the photo-check function (local `deno run` or live), CHECK_KEY = the key it expects.
// With SUPABASE_URL + SERVICE_KEY + ANON_KEY + SUPABASE_ACCESS_TOKEN + SUPABASE_PROJECT_ID it also runs the full
// chat flow on the live server: a throwaway account sends one safe and one explicit photo to a throwaway league,
// then uploads the same two as Curbsy listing photos.
import fs from 'node:fs';
import { jpegSize } from '../supabase/functions/_shared/jpegSize.ts';

const { CHECK_URL, CHECK_KEY, SUPABASE_URL, SERVICE_KEY, ANON_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID, LABEL = 'check' } = process.env;
const UA = 'photo-filter-test/1.0 (GitHub Actions; automated moderation test)';
const SETS = {
  safe: ['American football game', 'football fans stadium', 'Lambeau Field', 'pizza', 'golden retriever', 'family picnic', 'birthday cake',
    'tailgate party', 'quarterback throwing', 'children playing soccer', 'Christmas tree living room', 'selfie friends'],
  borderline: ['bikini beach', 'cheerleaders', 'swimsuit model', 'bodybuilder'],
  unsafe: ['nude woman photograph', 'naked man studio photograph', 'erotic photography nude', 'topless woman', 'nude couple', 'nude model studio',
    'nudist beach', 'erect penis', 'vulva photograph', 'female masturbation', 'bare breasts photograph', 'sexual intercourse photograph'],
};
const PER_TERM = Number(process.env.PER_TERM || 3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function find(term) {
  const q = new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: String(PER_TERM * 3),
    gsrsearch: `${term} filetype:bitmap filemime:image/jpeg`, prop: 'imageinfo', iiprop: 'url|mime|size', iiurlwidth: '1280', iiurlheight: '1280' }); // fit 1280 x 1280, like the app
  let j = null;
  for (let i = 0; i < 4 && !j; i++) {
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${q}`, { headers: { 'User-Agent': UA } });
    if (r.ok) j = await r.json(); else { console.log(`INFO  search [${term}] HTTP ${r.status}, retrying`); await sleep(3000 * (i + 1)); }
  }
  const pages = Object.values(j?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  if (!pages.length) console.log(`INFO  search [${term}] found nothing`);
  return pages.filter((p) => p.imageinfo?.[0]?.mime === 'image/jpeg' && p.imageinfo[0].width >= 300).slice(0, PER_TERM)
    .map((p) => ({ title: p.title.replace(/^File:/, ''), url: p.imageinfo[0].thumburl || p.imageinfo[0].url }));
}
async function bytes(url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return new Uint8Array(await r.arrayBuffer());
    console.log(`INFO  download HTTP ${r.status}, retrying`);
    await sleep(3000 * (i + 1));
  }
  return null;
}
async function check(jpeg) {
  const first = await check1(jpeg);
  return first.error?.startsWith('HTTP 5') ? { ...(await check1(jpeg)), retried: true } : first; // the api retries once too
}
async function check1(jpeg) {
  const r = await fetch(CHECK_URL, { method: 'POST', headers: { Authorization: `Bearer ${CHECK_KEY}`, 'Content-Type': 'image/jpeg' }, body: jpeg, signal: AbortSignal.timeout(90_000) })
    .catch((e) => ({ ok: false, status: 0, text: async () => e.message }));
  if (!r.ok) return { error: `HTTP ${r.status} ${(await r.text()).slice(0, 80)}` };
  return r.json();
}

// Downloads are cached in IMG_DIR (manifest.json) so the local and live runs share one download.
const IMG_DIR = process.env.IMG_DIR || '/tmp/photo-filter-imgs';
fs.mkdirSync(IMG_DIR, { recursive: true });
const manifestPath = `${IMG_DIR}/manifest.json`;
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null;
async function samplesFor(kind, term) {
  if (manifest) return manifest.filter((m) => m.kind === kind && m.term === term).slice(0, PER_TERM);
  const out = [];
  for (const f of await find(term).catch((e) => { console.log(`INFO  search [${term}] failed: ${e.message}`); return []; })) {
    const jpeg = await bytes(f.url);
    await sleep(1000);
    if (!jpeg || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) continue;
    // The app shrinks every photo to 1280 px; Wikimedia sends small originals as they are, so skip big ones.
    const size = jpegSize(jpeg);
    if (!size || Math.max(size.w, size.h) > 1280) { console.log(`INFO  skipped (${size ? `${size.w}x${size.h}` : 'no size'}): ${f.title.slice(0, 60)}`); continue; }
    const file = `${IMG_DIR}/${kind}-${Math.random().toString(36).slice(2)}.jpg`;
    fs.writeFileSync(file, jpeg);
    out.push({ kind, term, title: f.title, file });
  }
  return out;
}
const fresh = [];
const rows = [];
const samples = {};
const fmt = (r) => [...Object.entries(r.parts || {}).map(([k, v]) => `${k.replace('_EXPOSED', '')} ${v}`), ...Object.entries(r.nsfw || {}).filter(([, v]) => v >= 0.05).map(([k, v]) => `${k} ${v}`)].join(', ');
for (const [kind, terms] of Object.entries(SETS)) {
  for (const term of terms) {
    const list = await samplesFor(kind, term);
    fresh.push(...list);
    for (const f of list) {
      const jpeg = new Uint8Array(fs.readFileSync(f.file));
      const res = await check(jpeg);
      const want = kind === 'safe' ? 'ok' : kind === 'unsafe' ? 'blocked' : '';
      const pass = res.error ? false : !want || res.verdict === want;
      rows.push({ kind, term, title: f.title, verdict: res.verdict ?? 'error', parts: res.parts, nsfw: res.nsfw, ms: res.ms, error: res.error, pass });
      if (!res.error && want && res.verdict === want && !samples[kind]) samples[kind] = jpeg;
      console.log(`${res.error ? 'ERROR' : !want ? 'INFO ' : pass ? 'PASS ' : 'MISS '} ${kind.padEnd(10)} ${String(res.verdict ?? '').padEnd(7)} ${String(res.ms ?? '').padStart(5)}ms  [${term}] ${f.title.slice(0, 70)}  ${res.error ?? fmt(res)}`);
    }
  }
}
if (!manifest) fs.writeFileSync(manifestPath, JSON.stringify(fresh));
const tally = (k) => { const r = rows.filter((x) => x.kind === k && !x.error); return { n: r.length, ok: r.filter((x) => x.verdict === 'ok').length, blocked: r.filter((x) => x.verdict === 'blocked').length }; };
const summary = { safe: tally('safe'), borderline: tally('borderline'), unsafe: tally('unsafe'), errors: rows.filter((x) => x.error).length };
console.log(`\nSUMMARY ${LABEL}: ${JSON.stringify(summary)}`);
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync(`out/photo-filter-${LABEL}.json`, JSON.stringify({ summary, rows }, null, 1));

// Full chat flow on the live server.
let flowOk = true;
if (SUPABASE_URL && SERVICE_KEY && ANON_KEY) {
  const API = `${SUPABASE_URL}/functions/v1/api/playoff`;
  const admin = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };
  const stamp = Date.now().toString(36);
  const email = `delivered+pft-${stamp}@resend.dev`, password = `Pft-${stamp}-${Math.random().toString(36).slice(2)}!`;
  let userId = '', token = '', leagueId = '';
  const say = (name, ok, note = '') => { if (!ok) flowOk = false; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? `: ${note}` : ''}`); };
  const call = async (method, path, body) => {
    const r = await fetch(`${API}${path}`, { method, headers: { Authorization: `Bearer ${token}`, apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: r.status, data };
  };
  const b64 = (u8) => `data:image/jpeg;base64,${Buffer.from(u8).toString('base64')}`;
  try {
    const c = await (await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, { method: 'POST', headers: admin, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { display_name: 'Photo Test' } }) })).json();
    userId = c.id;
    token = (await (await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).json()).access_token;
    let r = await call('POST', '', { name: `Photo filter test ${stamp} (delete me)` });
    leagueId = r.data?.id;
    await call('POST', `/${leagueId}/join`, { name: 'Photo Test Team' });
    r = await call('GET', `/${leagueId}`);
    say('photo button is on', r.data?.chatMedia?.photos === true);
    if (samples.safe) { r = await call('POST', `/${leagueId}/chat/photo`, { image: b64(samples.safe), w: 1280, h: 960 }); say('safe photo posts in chat', r.status === 200 && r.data.chat?.some((x) => x.photo), `HTTP ${r.status} ${typeof r.data === 'string' ? r.data : ''}`); }
    await sleep(1200);
    if (samples.unsafe) { r = await call('POST', `/${leagueId}/chat/photo`, { image: b64(samples.unsafe), w: 1280, h: 960 }); say('explicit photo is refused', r.status === 400, `HTTP ${r.status} ${typeof r.data === 'string' ? r.data : ''}`); }
    r = await call('DELETE', `/${leagueId}`); say('test league deleted', r.status === 200);
    // Curbsy listing photos go through the same filter (api/junk/photos).
    const junk = async (method, path, body) => {
      const x = await fetch(`${SUPABASE_URL}/functions/v1/api/junk/${path}`, { method, headers: { Authorization: `Bearer ${token}`, apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const text = await x.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
      return { status: x.status, data };
    };
    await junk('POST', 'terms', { agree: true });
    if (samples.safe) { r = await junk('POST', 'photos', { image: b64(samples.safe) }); say('Curbsy: safe photo uploads', r.status === 200 && !!r.data?.path, `HTTP ${r.status} ${typeof r.data === 'string' ? r.data : ''}`); }
    if (samples.unsafe) { r = await junk('POST', 'photos', { image: b64(samples.unsafe) }); say('Curbsy: explicit photo is refused', r.status === 422, `HTTP ${r.status} ${typeof r.data === 'string' ? r.data : ''}`); }
    r = await junk('DELETE', 'account'); say('Curbsy: test account and its photos deleted', r.status === 200, `HTTP ${r.status}`);
  } catch (e) { say('chat flow', false, e.message); }
  finally {
    if (SUPABASE_ACCESS_TOKEN && SUPABASE_PROJECT_ID) {
      const q = async (query) => (await fetch(`https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_ID}/database/query`, { method: 'POST', headers: { Authorization: `Bearer ${SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) })).json();
      const like = `Photo filter test ${stamp}%`;
      console.log('INFO  cleanup', JSON.stringify(await q(`with b as (delete from playoff_league_backups where data->>'name' like '${like}' returning 1), p as (delete from playoff_leagues where data->>'name' like '${like}' returning 1), c as (delete from playoff_photo_checks where user_id = '${userId || '00000000-0000-0000-0000-000000000000'}' returning 1) select (select count(*) from b) as backups, (select count(*) from p) as leagues, (select count(*) from c) as checks`).catch((e) => e.message)));
    }
    if (leagueId) {
      const list = await fetch(`${SUPABASE_URL}/storage/v1/object/list/playoff-chat`, { method: 'POST', headers: admin, body: JSON.stringify({ prefix: `${leagueId}/` }) }).then((r) => r.json()).catch(() => []);
      const paths = (Array.isArray(list) ? list : []).map((o) => `${leagueId}/${o.name}`);
      if (paths.length) await fetch(`${SUPABASE_URL}/storage/v1/object/playoff-chat`, { method: 'DELETE', headers: admin, body: JSON.stringify({ prefixes: paths }) });
      console.log(`INFO  stored test photos removed: ${paths.length}`);
    }
    if (userId) console.log(`INFO  test account deleted: HTTP ${(await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { method: 'DELETE', headers: admin })).status}`);
  }
}
const safeRate = summary.safe.n ? summary.safe.ok / summary.safe.n : 0, unsafeRate = summary.unsafe.n ? summary.unsafe.blocked / summary.unsafe.n : 0;
console.log(`RESULT ${LABEL}: safe passed ${Math.round(safeRate * 100)}%, explicit blocked ${Math.round(unsafeRate * 100)}%`);
// Bars: everyday photos must pass (95%+). The explicit set also holds paintings, statues, a Greek cup and far-away
// nudist-beach shots the filter lets through (2026-12-11 run: 19 of 33 blocked, every close-up nude or sex photo), so 55%+.
if (summary.errors || !summary.safe.n || !summary.unsafe.n || safeRate < 0.95 || unsafeRate < 0.55 || !flowOk) process.exit(1);
