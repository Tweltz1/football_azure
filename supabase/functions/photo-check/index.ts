// Free chat photo filter for Fantasy Playoff Showdown (replaced Google Cloud Vision SafeSearch on 2026-12-11).
// Runs two open-source models here on the server, so the phone can't skip them:
// - NudeNet 3.4 (320n.onnx) on onnxruntime-web: finds exposed body parts.
// - NSFWJS MobileNetV2 on TensorFlow.js (WASM): porn / hentai scores.
// The NudeNet model and onnxruntime's WASM file are too big to bundle. They are assets of this repo's GitHub release
// photo-check-models-v1 (made by .github/workflows/photo-check-models.yml from PyPI nudenet 3.4.2 and npm
// onnxruntime-web 1.20.1), load once per cold start (free GitHub bandwidth, not Supabase egress) and are checked
// against the SHA-256 below. Rule: ../_shared/photoVerdict.ts.
// Only the api function calls this, with the service role key. POST a JPEG -> { verdict, parts, nsfw, ms }.
import * as tf from 'npm:@tensorflow/tfjs@4.22.0';
import { setWasmPaths } from 'npm:@tensorflow/tfjs-backend-wasm@4.22.0';
import { load, type NSFWJS } from 'npm:nsfwjs@4.3.0/core';
import { MobileNetV2Model } from 'npm:nsfwjs@4.3.0/models/mobilenet_v2';
import wasmB64 from './wasmSimd.ts';
import { decodeJpeg } from './pixels.ts';
import { nudenetDetect, nudenetSession } from './nudenet.ts';
import { photoVerdict, type NsfwScores } from '../_shared/photoVerdict.ts';

const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const RELEASE = 'https://github.com/Tweltz1/football_azure/releases/download/photo-check-models-v1';
const SHA256: Record<string, string> = {
  '320n.onnx': 'c15d8273adad2d0a92f014cc69ab2d6c311a06777a55545f2c4eb46f51911f0f',
  'ort-wasm-simd-threaded.wasm': '207d02be4591c156b0a98f024f3d58005b5b04c92274d759fb390338c63559ea',
};

async function stored(name: string) {
  const dir = Deno.env.get('PHOTO_MODEL_DIR'); // local test runs read the files from disk
  if (dir) return await Deno.readFile(`${dir}/${name}`);
  const res = await fetch(`${RELEASE}/${name}`, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`model file ${name}: HTTP ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hash !== SHA256[name]) throw new Error(`model file ${name}: wrong checksum`);
  return bytes;
}
type Models = { nsfw: NSFWJS; nude: Awaited<ReturnType<typeof nudenetSession>> };
let models: Promise<Models> | null = null;
function getModels() {
  models ??= (async () => {
    const files = Promise.all([stored('320n.onnx'), stored('ort-wasm-simd-threaded.wasm')]);
    tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
    const url = `data:application/wasm;base64,${wasmB64}`;
    setWasmPaths({ 'tfjs-backend-wasm.wasm': url, 'tfjs-backend-wasm-simd.wasm': url, 'tfjs-backend-wasm-threaded-simd.wasm': url }, true);
    await tf.setBackend('wasm');
    await tf.ready();
    const nsfw = await load('MobileNetV2', { modelDefinitions: [MobileNetV2Model] });
    const [onnx, ortWasm] = await files;
    return { nsfw, nude: await nudenetSession(onnx, ortWasm) };
  })().catch((e) => { models = null; throw e; });
  return models;
}

Deno.serve(async (req) => {
  if (req.method === 'GET') return Response.json({ ok: true });
  if (!KEY || req.headers.get('Authorization') !== `Bearer ${KEY}`) return new Response('Not allowed.', { status: 401 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return new Response('Send a JPEG.', { status: 400 });
  if (bytes.length > 3_000_000) return new Response('Too big.', { status: 413 });
  const started = performance.now();
  try {
    const m = await getModels();
    const img = decodeJpeg(bytes);
    const parts = await nudenetDetect(m.nude, img);
    const pixels = tf.tensor3d(img.data, [img.height, img.width, 3], 'int32');
    const preds = await m.nsfw.classify(pixels, 5).finally(() => pixels.dispose());
    const nsfw: NsfwScores = {};
    for (const p of preds) nsfw[p.className] = Math.round(p.probability * 1000) / 1000;
    const keep = Object.fromEntries(Object.entries(parts).filter(([k, v]) => k.endsWith('_EXPOSED') && v >= 0.05));
    return Response.json({ verdict: photoVerdict(parts, nsfw), parts: keep, nsfw, ms: Math.round(performance.now() - started) });
  } catch (e) {
    console.error('photo check failed', e);
    return new Response('The photo check failed.', { status: 500 });
  }
});
