// Free chat photo filter for Fantasy Playoff Showdown (replaced Google Cloud Vision SafeSearch on 2026-12-11).
// Runs two open-source models here on the server, so the phone can't skip them:
// - NudeNet 3.4 (320n.onnx) on onnxruntime-web: finds exposed body parts.
// - NSFWJS MobileNetV2 on TensorFlow.js (WASM): porn / hentai scores.
// Both look at the whole photo and at a close-up of its middle (?look=close-up, see askCloseUp).
// The NudeNet model and onnxruntime's WASM file are too big to bundle. They are assets of this repo's GitHub release
// photo-check-models-v1 (made by .github/workflows/photo-check-models.yml from PyPI nudenet 3.4.2 and npm
// onnxruntime-web 1.18.0, the last with a single-thread WASM: Supabase cannot make shared memory), load once per cold start (free GitHub bandwidth, not Supabase egress) and are checked
// against the SHA-256 below. Rule: ../_shared/photoVerdict.ts.
// Only the api function calls this, with a service-role / secret key. POST a JPEG -> { verdict, parts, nsfw, closeUp, ms }.
// vendor.mjs is built from pinned npm packages by vendor/build.mjs (deploy-supabase.yml runs it before deploying).
// @ts-types="./vendor.d.ts"
import { tf, setWasmPaths, loadNsfw, MobileNetV2Model, tfWasmB64 } from './vendor.mjs';
import { cropPixels, decodeJpeg } from './pixels.ts';
import { nudenetDetect, nudenetSession } from './nudenet.ts';
import { closeUpBox, photoVerdict, type NsfwScores } from '../_shared/photoVerdict.ts';
import { jpegSize } from '../_shared/jpegSize.ts';

const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const SB_URL = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
// Callers must hold a service-role / secret key. The key in this function's env doesn't always match the one the
// caller has (the project has both legacy and new API keys), so an unknown token is checked once against Supabase
// Auth's admin API, which only those keys can open. Hashes of accepted tokens are kept for this worker's life.
const accepted = new Set<string>();
const sha256 = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as Uint8Array<ArrayBuffer>))].map((x) => x.toString(16).padStart(2, '0')).join('');
async function isServiceKey(token: string) {
  if (!token) return false;
  if (KEY && token === KEY) return true;
  const h = await sha256(new TextEncoder().encode(token));
  if (accepted.has(h)) return true;
  if (!SB_URL) return false;
  const headers: Record<string, string> = { apikey: token };
  if (token.startsWith('eyJ')) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${SB_URL}/auth/v1/admin/users?page=1&per_page=1`, { headers, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  await res?.body?.cancel();
  if (!res?.ok) return false;
  accepted.add(h);
  return true;
}
const RELEASE = 'https://github.com/Tweltz1/football_azure/releases/download/photo-check-models-v1';
const SHA256: Record<string, string> = {
  '320n.onnx': 'c15d8273adad2d0a92f014cc69ab2d6c311a06777a55545f2c4eb46f51911f0f',
  'ort-wasm-simd.wasm': 'f533b5f21790563d7556c611c3835ac65848ee326da2689aac54ed7d9cc8c6a4',
};

async function stored(name: string) {
  const dir = Deno.env.get('PHOTO_MODEL_DIR'); // local test runs read the files from disk
  if (dir) return await Deno.readFile(`${dir}/${name}`);
  const res = await fetch(`${RELEASE}/${name}`, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`model file ${name}: HTTP ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if ((await sha256(bytes)) !== SHA256[name]) throw new Error(`model file ${name}: wrong checksum`);
  return bytes;
}
// deno-lint-ignore no-explicit-any
type Models = { nsfw: any; nude: Awaited<ReturnType<typeof nudenetSession>> };
let models: Promise<Models> | null = null;
function getModels() {
  models ??= (async () => {
    const t0 = performance.now();
    const step = (what: string) => console.log(`photo-check cold start: ${what} at ${Math.round(performance.now() - t0)} ms`);
    const files = Promise.all([stored('320n.onnx'), stored('ort-wasm-simd.wasm')]);
    files.then(() => step('model files downloaded'), () => {});
    // vendor.mjs hides Deno's `process`, so TensorFlow.js finds no platform of its own: give it Deno's.
    if (!tf.env().platform) {
      tf.setPlatform('deno', {
        fetch: (u: string, init?: RequestInit) => fetch(u, init), now: () => performance.now(),
        encode: (t: string) => new TextEncoder().encode(t), decode: (b: Uint8Array, enc: string) => new TextDecoder(enc).decode(b),
        isTypedArray: (a: unknown) => ArrayBuffer.isView(a) && !(a instanceof DataView), setTimeoutCustom: (f: () => void, d: number) => setTimeout(f, d),
      });
    }
    tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
    const url = `data:application/wasm;base64,${tfWasmB64}`;
    setWasmPaths({ 'tfjs-backend-wasm.wasm': url, 'tfjs-backend-wasm-simd.wasm': url, 'tfjs-backend-wasm-threaded-simd.wasm': url }, true);
    await tf.setBackend('wasm');
    await tf.ready();
    step('tfjs ready');
    const nsfw = await loadNsfw('MobileNetV2', { modelDefinitions: [MobileNetV2Model] });
    step('nsfwjs loaded');
    const [onnx, ortWasm] = await files;
    const nude = await nudenetSession(onnx, ortWasm);
    step('nudenet loaded');
    return { nsfw, nude };
  })().catch((e) => { models = null; throw e; });
  return models;
}

type Look = { parts: Record<string, number>; nsfw: NsfwScores };
/** The close-up's scores from a second request to this function (one retry). Hands errors back instead of throwing. */
async function askCloseUp(req: Request, bytes: Uint8Array): Promise<Look | Error> {
  const url = `${SB_URL}/functions/v1/${new URL(req.url).pathname.split('/').filter(Boolean).pop()}?look=close-up`;
  let why = '';
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(url, {
        method: 'POST', headers: { Authorization: req.headers.get('Authorization') ?? '', 'Content-Type': 'image/jpeg' },
        body: bytes as Uint8Array<ArrayBuffer>, signal: AbortSignal.timeout(9_000),
      });
      if (res.ok) return await res.json() as Look;
      await res.body?.cancel();
      why = `HTTP ${res.status}`;
    } catch (e) { why = String((e as Error)?.message ?? e); }
  }
  return new Error(`close-up: ${why}`);
}

Deno.serve(async (req) => {
  if (req.method === 'GET') return Response.json({ ok: true });
  if (!(await isServiceKey((req.headers.get('Authorization') ?? '').replace(/^Bearer /, '')))) return new Response('Not allowed.', { status: 401 });
  console.log(`photo-check: request, models ${models ? 'started' : 'not loaded yet'}`);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return new Response('Send a JPEG.', { status: 400 });
  if (bytes.length > 3_000_000) return new Response('Too big.', { status: 413 });
  const size = jpegSize(bytes); // the app sends 1280 px; much bigger photos run past the CPU budget
  if (!size) return new Response('Could not read the photo size.', { status: 400 });
  if (Math.max(size.w, size.h) > 1300) return new Response(`Too big: ${size.w} x ${size.h} (longest side 1300 px).`, { status: 413 });
  const started = performance.now();
  // Both looks in one request run past Supabase's CPU limit (HTTP 546, tried 2026-12-24), so the close-up is a second
  // request to this function, side by side, with a CPU budget of its own. Local runs have no limit and do both here.
  const onlyCloseUp = new URL(req.url).searchParams.get('look') === 'close-up';
  const other = onlyCloseUp || !SB_URL ? null : askCloseUp(req, bytes);
  try {
    const m = await getModels();
    const t1 = performance.now();
    const img = decodeJpeg(bytes);
    const t2 = performance.now();
    const look = async (view: typeof img): Promise<Look> => {
      const parts = await nudenetDetect(m.nude, view);
      const pixels = tf.tensor3d(view.data, [view.height, view.width, 3], 'int32');
      const preds = await m.nsfw.classify(pixels, 5).finally(() => pixels.dispose());
      const nsfw: NsfwScores = {};
      for (const p of preds as { className: keyof NsfwScores; probability: number }[]) nsfw[p.className] = Math.round(p.probability * 1000) / 1000;
      return { parts: Object.fromEntries(Object.entries(parts).filter(([k, v]) => k.endsWith('_EXPOSED') && v >= 0.05)), nsfw };
    };
    const closeUpHere = () => look(cropPixels(img, closeUpBox(img.width, img.height)));
    const seen = onlyCloseUp ? await closeUpHere() : await look(img);
    const t3 = performance.now();
    const steps = { load: Math.round(t1 - started), decode: Math.round(t2 - t1), models: Math.round(t3 - t2) };
    if (onlyCloseUp) return Response.json({ ...seen, ms: Math.round(t3 - started), steps });
    const closeUp = other ? await other : await closeUpHere();
    if (closeUp instanceof Error) throw closeUp;
    return Response.json({ verdict: photoVerdict(seen.parts, seen.nsfw, closeUp), parts: seen.parts, nsfw: seen.nsfw, closeUp: { parts: closeUp.parts, nsfw: closeUp.nsfw }, ms: Math.round(performance.now() - started), steps });
  } catch (e) {
    console.error('photo check failed', e);
    // Only service-key callers get here, so the reason can go back with the error.
    return new Response(`The photo check failed: ${String((e as Error)?.message ?? e).slice(0, 300)}`, { status: 500 });
  }
});
