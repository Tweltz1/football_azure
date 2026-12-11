// Free chat photo filter for Fantasy Playoff Showdown (replaces Google Cloud Vision SafeSearch).
// Runs the open-source NSFWJS model (MobileNetV2Mid, MIT) on TensorFlow.js with the WASM backend, here on the
// server, so the phone can't skip it. Only the api function calls it: it must send the service role key.
// POST a JPEG body -> { verdict: 'ok' | 'blocked', scores }.
import * as tf from 'npm:@tensorflow/tfjs@4.22.0';
import { setWasmPaths } from 'npm:@tensorflow/tfjs-backend-wasm@4.22.0';
import { load, type NSFWJS } from 'npm:nsfwjs@4.3.0/core';
import { MobileNetV2MidModel } from 'npm:nsfwjs@4.3.0/models/mobilenet_v2_mid';
import jpeg from 'npm:jpeg-js@0.4.4';
import wasmB64 from './wasmSimd.ts';
import { photoVerdict, type PhotoScores } from '../_shared/photoVerdict.ts';

const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
let model: Promise<NSFWJS> | null = null;
function getModel() {
  model ??= (async () => {
    tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
    const url = `data:application/wasm;base64,${wasmB64}`;
    setWasmPaths({ 'tfjs-backend-wasm.wasm': url, 'tfjs-backend-wasm-simd.wasm': url, 'tfjs-backend-wasm-threaded-simd.wasm': url }, true);
    await tf.setBackend('wasm');
    await tf.ready();
    return await load('MobileNetV2Mid', { modelDefinitions: [MobileNetV2MidModel], type: 'graph' });
  })().catch((e) => { model = null; throw e; });
  return model;
}

Deno.serve(async (req) => {
  if (req.method === 'GET') return Response.json({ ok: true });
  if (!KEY || req.headers.get('Authorization') !== `Bearer ${KEY}`) return new Response('Not allowed.', { status: 401 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return new Response('Send a JPEG.', { status: 400 });
  if (bytes.length > 3_000_000) return new Response('Too big.', { status: 413 });
  const started = performance.now();
  try {
    const nsfw = await getModel();
    const img = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 12, maxMemoryUsageInMB: 200 });
    const pixels = tf.tensor3d(img.data, [img.height, img.width, 3], 'int32');
    const preds = await nsfw.classify(pixels, 5).finally(() => pixels.dispose());
    const scores: PhotoScores = {};
    for (const p of preds) scores[p.className] = Math.round(p.probability * 1000) / 1000;
    return Response.json({ verdict: photoVerdict(scores), scores, ms: Math.round(performance.now() - started) });
  } catch (e) {
    console.error('photo check failed', e);
    return new Response('The photo check failed.', { status: 500 });
  }
});
