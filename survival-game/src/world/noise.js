import { createNoise2D } from 'simplex-noise';

// Small seeded random so the world is the same on every phone.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = mulberry32(20261214);
const n2 = createNoise2D(mulberry32(7));
const n2b = createNoise2D(mulberry32(11));

export const noise = (x, z) => n2(x, z);
export const noiseB = (x, z) => n2b(x, z);

export function fbm(x, z, oct = 5) {
  let s = 0, a = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { s += a * n2(x * f, z * f); norm += a; a *= 0.5; f *= 2.03; }
  return s / norm;
}

export function ridged(x, z, oct = 6) {
  let s = 0, a = 0.5, f = 1, w = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    let v = 1 - Math.abs(n2b(x * f, z * f));
    v *= v; v *= w; w = Math.min(1, Math.max(0, v * 1.6));
    s += v * a; norm += a; a *= 0.5; f *= 2.1;
  }
  return s / norm;
}

export const smoothstep = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;
