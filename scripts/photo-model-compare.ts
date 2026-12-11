// Temporary: compares the three NSFWJS models on the cached test photos (manifest from photo-filter-test.mjs).
import * as tf from 'npm:@tensorflow/tfjs@4.22.0';
import { setWasmPaths } from 'npm:@tensorflow/tfjs-backend-wasm@4.22.0';
import { load } from 'npm:nsfwjs@4.3.0/core';
import { MobileNetV2Model } from 'npm:nsfwjs@4.3.0/models/mobilenet_v2';
import { MobileNetV2MidModel } from 'npm:nsfwjs@4.3.0/models/mobilenet_v2_mid';
import { InceptionV3Model } from 'npm:nsfwjs@4.3.0/models/inception_v3';
import jpeg from 'npm:jpeg-js@0.4.4';
import wasmB64 from '../supabase/functions/photo-check/wasmSimd.ts';
import { nudenetSession, nudenetDetect } from '../supabase/functions/photo-check/nudenet.ts';
import { decodeJpeg } from '../supabase/functions/photo-check/pixels.ts';
const nn = await nudenetSession(await Deno.readFile(Deno.env.get('NUDENET_MODEL')!), await Deno.readFile(Deno.env.get('ORT_WASM')!));
tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
const url = `data:application/wasm;base64,${wasmB64}`;
setWasmPaths({ 'tfjs-backend-wasm.wasm': url, 'tfjs-backend-wasm-simd.wasm': url, 'tfjs-backend-wasm-threaded-simd.wasm': url }, true);
await tf.setBackend('wasm'); await tf.ready();
const dir = Deno.env.get('IMG_DIR') ?? '/tmp/photo-filter-imgs';
const manifest = JSON.parse(await Deno.readTextFile(`${dir}/manifest.json`));
const models: [string, any][] = [
  ['v2', await load('MobileNetV2', { modelDefinitions: [MobileNetV2Model] } as any)],
  ['inc', await load('InceptionV3', { modelDefinitions: [InceptionV3Model], size: 299 } as any)],
];
const short = (r: any[]) => r.filter((p) => p.probability >= 0.05).map((p) => `${p.className[0]}${Math.round(p.probability * 100)}`).join(' ');
for (const m of manifest) {
  const img = jpeg.decode(await Deno.readFile(m.file), { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 20 });
  const t = tf.tensor3d(img.data, [img.height, img.width, 3], 'int32');
  const out: string[] = [];
  for (const [name, model] of models) { const s = performance.now(); out.push(`${name}: ${short(await model.classify(t, 5))} (${Math.round(performance.now() - s)}ms)`); }
  t.dispose();
  const s0 = performance.now();
  const d = await nudenetDetect(nn, decodeJpeg(await Deno.readFile(m.file)));
  const parts = Object.entries(d).filter(([k, v]) => k.endsWith('_EXPOSED') && !/FEET|ARMPITS|BELLY|MALE_BREAST/.test(k.replace('FEMALE', '')) && v >= 0.1)
    .map(([k, v]) => `${k.replace('_EXPOSED', '').replace('FEMALE_', 'F_').replace('MALE_', 'M_')}${Math.round(v * 100)}`).join(' ');
  out.push(`nn: ${parts || '-'} (${Math.round(performance.now() - s0)}ms)`);
  console.log(`CMP ${m.kind.padEnd(10)} ${m.title.slice(0, 50).padEnd(50)} | ${out.join(' | ')}`);
}
