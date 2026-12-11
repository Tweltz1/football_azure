// @ts-types="./vendor.d.ts"
import { jpeg } from './vendor.mjs';
export type PhotoPixels = { width: number; height: number; data: Uint8Array };
/** JPEG bytes to RGB pixels (no alpha). */
export function decodeJpeg(bytes: Uint8Array): PhotoPixels {
  const img = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 12, maxMemoryUsageInMB: 200 });
  return { width: img.width, height: img.height, data: img.data as Uint8Array };
}
