// @ts-types="./vendor.d.ts"
import { jpeg } from './vendor.mjs';
export type PhotoPixels = { width: number; height: number; data: Uint8Array };
/** JPEG bytes to RGB pixels (no alpha). */
export function decodeJpeg(bytes: Uint8Array): PhotoPixels {
  const img = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 12, maxMemoryUsageInMB: 200 });
  return { width: img.width, height: img.height, data: img.data as Uint8Array };
}
/** A copy of one part of the photo. */
export function cropPixels(img: PhotoPixels, box: { x: number; y: number; w: number; h: number }): PhotoPixels {
  const data = new Uint8Array(box.w * box.h * 3);
  for (let y = 0; y < box.h; y++) {
    const from = ((box.y + y) * img.width + box.x) * 3;
    data.set(img.data.subarray(from, from + box.w * 3), y * box.w * 3);
  }
  return { width: box.w, height: box.h, data };
}
