// NudeNet 3.4 detector (320n.onnx, YOLOv8n) on onnxruntime-web 1.18 (WASM, one thread). It finds exposed body parts;
// we only keep the best score per part. The model and the WASM file are loaded by the caller (see index.ts).
// @ts-types="./vendor.d.ts"
import { ort } from './vendor.mjs';
import type { PhotoPixels } from './pixels.ts';

export const NUDENET_LABELS = [
  'FEMALE_GENITALIA_COVERED', 'FACE_FEMALE', 'BUTTOCKS_EXPOSED', 'FEMALE_BREAST_EXPOSED', 'FEMALE_GENITALIA_EXPOSED',
  'MALE_BREAST_EXPOSED', 'ANUS_EXPOSED', 'FEET_EXPOSED', 'BELLY_COVERED', 'FEET_COVERED', 'ARMPITS_COVERED',
  'ARMPITS_EXPOSED', 'FACE_MALE', 'BELLY_EXPOSED', 'MALE_GENITALIA_EXPOSED', 'ANUS_COVERED', 'FEMALE_BREAST_COVERED',
  'BUTTOCKS_COVERED',
] as const;
const SIZE = 320;

// deno-lint-ignore no-explicit-any
export type OrtSession = any;
export async function nudenetSession(model: Uint8Array, wasm: Uint8Array): Promise<OrtSession> {
  ort.env.wasm.numThreads = 1;
  // onnxruntime-web 1.18 only takes the WASM file by URL: hand it the downloaded bytes as a blob URL.
  const url = URL.createObjectURL(new Blob([wasm as Uint8Array<ArrayBuffer>], { type: 'application/wasm' }));
  ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': url, 'ort-wasm.wasm': url };
  return await ort.InferenceSession.create(model);
}

/** Pads the photo to a square (black, right/bottom, like NudeNet) and box-averages it down to 320 x 320, CHW 0..1. */
export function nudenetInput(img: PhotoPixels) {
  const side = Math.max(img.width, img.height), step = side / SIZE;
  const out = new Float32Array(3 * SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    const y0 = Math.floor(y * step), y1 = Math.max(y0 + 1, Math.floor((y + 1) * step));
    for (let x = 0; x < SIZE; x++) {
      const x0 = Math.floor(x * step), x1 = Math.max(x0 + 1, Math.floor((x + 1) * step));
      let r = 0, g = 0, b = 0, n = 0;
      for (let sy = y0; sy < y1; sy++) {
        if (sy >= img.height) { n += (x1 - x0) * (y1 - sy); break; }
        for (let sx = x0; sx < x1; sx++) {
          n++;
          if (sx >= img.width) continue;
          const i = (sy * img.width + sx) * 3;
          r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2];
        }
      }
      const p = y * SIZE + x;
      out[p] = r / n / 255; out[SIZE * SIZE + p] = g / n / 255; out[2 * SIZE * SIZE + p] = b / n / 255;
    }
  }
  return out;
}

/** Best score per label from the raw [1, 4 + labels, anchors] output. */
export function nudenetScores(data: Float32Array, anchors: number) {
  const best: Record<string, number> = {};
  NUDENET_LABELS.forEach((label, c) => {
    let m = 0;
    const row = (4 + c) * anchors;
    for (let a = 0; a < anchors; a++) if (data[row + a] > m) m = data[row + a];
    best[label] = Math.round(m * 1000) / 1000;
  });
  return best;
}

export async function nudenetDetect(session: OrtSession, img: PhotoPixels) {
  const input = new ort.Tensor('float32', nudenetInput(img), [1, 3, SIZE, SIZE]);
  const out = await session.run({ [session.inputNames[0]]: input });
  const o = out[session.outputNames[0]];
  return nudenetScores(o.data as Float32Array, o.dims[2]);
}
