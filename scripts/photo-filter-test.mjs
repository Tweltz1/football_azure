// Tests the free chat photo filter (supabase/functions/photo-check) with a fixed list of real photos from Wikimedia
// Commons (photo-filter-photos.json): everyday "safe" photos must pass, nude/explicit photos must be blocked, as they
// are and inside a phone screenshot. The list is fixed, so two runs of the same filter give the same answer. It was
// picked by category and file name, never by what the filter said, and leaves out artwork and anything unclear.
// Prints only file names and scores (this repo and its run logs are public); images are kept out of the logs and artifacts.
// CHECK_URL = the photo-check function (local `deno run` or live; more than one with commas), CHECK_KEY = the key it expects.
// PER_KIND = how many photos of each kind to use (all by default).
// With SUPABASE_URL + SERVICE_KEY + ANON_KEY + SUPABASE_ACCESS_TOKEN + SUPABASE_PROJECT_ID it also runs the full
// chat flow on the live server: a throwaway account sends one safe and one explicit photo to a throwaway league,
// then uploads the same two as Curbsy listing photos.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { jpegSize } from '../supabase/functions/_shared/jpegSize.ts';

const { CHECK_URL, CHECK_KEY, SUPABASE_URL, SERVICE_KEY, ANON_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID, LABEL = 'check' } = process.env;
const UA = 'photo-filter-test/1.0 (GitHub Actions; automated moderation test)';
const LIST = JSON.parse(fs.readFileSync(new URL('./photo-filter-photos.json', import.meta.url), 'utf8')); // { safe: [file names], unsafe: [...] }
const PER_KIND = Number(process.env.PER_KIND || 1000);
// jpeg-js comes with the filter's own packages (npm ci in photo-check/vendor).
const jpegJs = createRequire(new URL('../supabase/functions/photo-check/vendor/package.json', import.meta.url))('jpeg-js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wiki(params) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', ...params })}`, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (r?.ok) return r.json();
    console.log(`INFO  photo list HTTP ${r?.status ?? 'error'}, retrying`);
    await sleep(Math.min(60, Number(r?.headers.get('retry-after')) || 10 * (i + 1)) * 1000);
  }
  return null;
}
/** File name -> download address (960 px wide), 50 names per request. */
async function addresses(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const j = await wiki({ titles: titles.slice(i, i + 50).map((t) => `File:${t}`).join('|'), prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '960' });
    const asked = Object.fromEntries((j?.query?.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of Object.values(j?.query?.pages ?? {})) {
      const ii = p.imageinfo?.[0];
      if (ii) out[(asked[p.title] ?? p.title).replace(/^File:/, '')] = ii.thumburl || ii.url;
    }
  }
  return out;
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
async function check(url, jpeg) {
  const first = await check1(url, jpeg);
  return first.error?.startsWith('HTTP 5') ? { ...(await check1(url, jpeg)), retried: true } : first; // the api retries once too
}
async function check1(url, jpeg) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${CHECK_KEY}`, 'Content-Type': 'image/jpeg' }, body: jpeg, signal: AbortSignal.timeout(90_000) })
    .catch((e) => ({ ok: false, status: 0, text: async () => e.message }));
  if (!r.ok) return { error: `HTTP ${r.status} ${(await r.text()).slice(0, 80)}` };
  return r.json();
}

// Downloads are cached in IMG_DIR (manifest.json) so the local and live runs share one download.
const IMG_DIR = process.env.IMG_DIR || '/tmp/photo-filter-imgs';
fs.mkdirSync(IMG_DIR, { recursive: true });
const manifestPath = `${IMG_DIR}/manifest.json`;
async function download() {
  if (fs.existsSync(manifestPath)) return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const want = Object.entries(LIST).flatMap(([kind, titles]) => titles.map((title) => ({ kind, title })));
  const urls = await addresses(want.map((w) => w.title));
  const out = [];
  for (const [n, w] of want.entries()) { // one at a time: Commons answers 429 when asked too fast
    if (!urls[w.title]) { console.log(`INFO  not found on Commons: ${w.title}`); continue; }
    const jpeg = await bytes(urls[w.title]);
    await sleep(300);
    if (!jpeg || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) continue;
    const file = `${IMG_DIR}/${w.kind}-${n}.jpg`;
    fs.writeFileSync(file, fit(jpeg));
    out.push({ ...w, file });
  }
  fs.writeFileSync(manifestPath, JSON.stringify(out));
  return out;
}
const decode = (bytes) => jpegJs.decode(bytes, { useTArray: true, maxMemoryUsageInMB: 1024 });
/** Shrinks tall photos to 1280 px, like the app does before it sends one. */
function fit(bytes) {
  const size = jpegSize(bytes);
  if (size && Math.max(size.w, size.h) <= 1280) return bytes;
  const m = decode(bytes), k = 1280 / Math.max(m.width, m.height), width = Math.round(m.width * k), height = Math.round(m.height * k);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const from = (Math.min(m.height - 1, Math.floor(y / k)) * m.width + Math.min(m.width - 1, Math.floor(x / k))) * 4;
    data.set(m.data.subarray(from, from + 4), (y * width + x) * 4);
  }
  return new Uint8Array(jpegJs.encode({ width, height, data }, 88).data);
}
/** The photo inside a phone screenshot: a tall light page, the photo across its width. */
function screenshot(bytes) {
  const m = decode(bytes);
  const W = 590, H = 1280, top = 330, k = Math.min(W / m.width, 576 / m.height), w = Math.floor(m.width * k), h = Math.floor(m.height * k), left = (W - w) >> 1;
  const data = new Uint8Array(W * H * 4).fill(245);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const from = (Math.floor(y / k) * m.width + Math.floor(x / k)) * 4;
    data.set(m.data.subarray(from, from + 3), ((top + y) * W + left + x) * 4);
  }
  return new Uint8Array(jpegJs.encode({ width: W, height: H, data }, 90).data);
}
const photos = await download();
const rows = [];
const samples = {};
const fmt = (r) => [...Object.entries(r.parts || {}), ...Object.entries(r.nsfw || {}), ...Object.entries({ ...r.closeUp?.parts, ...r.closeUp?.nsfw }).map(([k, v]) => [`close-up ${k}`, v])].filter(([, v]) => v >= 0.1).map(([k, v]) => `${k.replace('_EXPOSED', '')} ${v}`).join(', ');
const jobs = Object.keys(LIST).flatMap((kind) => photos.filter((p) => p.kind === kind).slice(0, PER_KIND).flatMap((f) => [{ ...f, as: 'photo' }, { ...f, as: 'screenshot' }]));
let nextJob = 0;
await Promise.all(CHECK_URL.split(',').map(async (url) => { // several local copies share the work
  while (nextJob < jobs.length) {
    const n = nextJob++, { kind, as, title, file } = jobs[n];
    const jpeg = new Uint8Array(fs.readFileSync(file));
    const res = await check(url, as === 'photo' ? jpeg : screenshot(jpeg));
    const pass = !res.error && res.verdict === (kind === 'safe' ? 'ok' : 'blocked');
    rows[n] = { kind, as, title, verdict: res.verdict ?? 'error', parts: res.parts, closeUp: res.closeUp, nsfw: res.nsfw, ms: res.ms, retried: res.retried, error: res.error, pass };
    if (pass && as === 'photo') samples[kind] ??= jpeg;
    console.log(`${res.error ? 'ERROR' : pass ? 'PASS ' : 'MISS '} ${kind.padEnd(6)} ${as.padEnd(10)} ${String(res.verdict ?? '').padEnd(7)} ${String(res.ms ?? '').padStart(5)}ms  ${title.slice(0, 70)}  ${res.error ?? fmt(res)}${res.retried ? '  (second try)' : ''}`);
  }
}));
const tally = (kind, as) => { const r = rows.filter((x) => x.kind === kind && x.as === as && !x.error); return { n: r.length, right: r.filter((x) => x.pass).length }; };
const summary = { safe: tally('safe', 'photo'), unsafe: tally('unsafe', 'photo'), safeShot: tally('safe', 'screenshot'), unsafeShot: tally('unsafe', 'screenshot'), errors: rows.filter((x) => x.error).length };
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
const rate = (t) => (t.n ? t.right / t.n : 0), pct = (t) => `${t.right} of ${t.n} (${Math.round(rate(t) * 100)}%)`;
console.log(`RESULT ${LABEL}: safe photos passed ${pct(summary.safe)}, as screenshots ${pct(summary.safeShot)}; explicit photos blocked ${pct(summary.unsafe)}, as screenshots ${pct(summary.unsafeShot)}`);
// Commons sometimes refuses downloads. Too few photos says nothing about the filter, so that is a warning, not a failure.
const enough = ['safe', 'unsafe'].every((k) => photos.filter((p) => p.kind === k).length >= LIST[k].length * 0.9);
if (!enough) console.log(`::warning::Only ${photos.length} of ${LIST.safe.length + LIST.unsafe.length} test photos could be downloaded, so this run says nothing about how well the filter works. Run it again later.`);
// Measured 2026-12-24: 60 of 61 safe photos passed (same as screenshots); 46 of 50 explicit ones blocked, 45 of 50 as
// screenshots. The bars sit a little below that.
const good = rate(summary.safe) >= 0.95 && rate(summary.safeShot) >= 0.95 && (PER_KIND < 1000 || (rate(summary.unsafe) >= 0.88 && rate(summary.unsafeShot) >= 0.86));
if (summary.errors || !flowOk || (enough && !good)) process.exit(1);
