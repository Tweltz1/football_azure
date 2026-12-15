import * as THREE from 'three';
import { mulberry32 } from './noise.js';

// Tileable value noise drawn into canvases: no image files to ship.
export function tileNoise(size, cells, seed) {
  const r = mulberry32(seed);
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = (x / size) * cells, fy = (y / size) * cells;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[(y0 % cells) * cells + (x0 % cells)], b = g[(y0 % cells) * cells + ((x0 + 1) % cells)];
    const c = g[((y0 + 1) % cells) * cells + (x0 % cells)], d = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
    out[y * size + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  }
  return out;
}

export function fractal(size, seed, octaves = 5, base = 4) {
  const acc = new Float32Array(size * size);
  let amp = 0.5, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const n = tileNoise(size, base << o, seed + o * 31);
    for (let i = 0; i < acc.length; i++) acc[i] += n[i] * amp;
    norm += amp; amp *= 0.5;
  }
  for (let i = 0; i < acc.length; i++) acc[i] /= norm;
  return acc;
}

export function makeWaterNormals(size = 256) {
  const h = fractal(size, 101, 5, 8);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const hx = h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)];
    const hy = h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x];
    const nx = -hx * 6, ny = -hy * 6, nz = 1;
    const l = Math.hypot(nx, ny, nz);
    data[i * 4] = (nx / l * 0.5 + 0.5) * 255;
    data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255;
    data[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255;
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// Grayscale detail noise (R), rock strata (G), fine speckle (B).
export function makeDetailTexture(size = 256) {
  const a = fractal(size, 5, 6, 4);
  const s = fractal(size, 9, 3, 16);
  const sp = tileNoise(size, 64, 77);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const strata = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 2 * 14 + s[i] * 9);
    data[i * 4] = a[i] * 255;
    data[i * 4 + 1] = strata * 255;
    data[i * 4 + 2] = sp[i] * 255;
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function makeSoftDot(size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Hand-painted detail, one pattern per channel, all tileable:
// R leaf and needle dabs for foliage, G vertical bark streaks, B grass tufts, specks and pebbles for the ground.
let _paint = null;
export function makePaintTexture(size = 256) {
  if (_paint) return _paint;
  let seed = 1234; const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const layer = (draw) => {
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    x.fillStyle = '#808080'; x.fillRect(0, 0, size, size);
    // draw every shape nine times so it wraps cleanly at the edges
    const wrap = (fn) => { for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { x.save(); x.translate(ox, oy); fn(x); x.restore(); } };
    draw(x, wrap);
    return x.getImageData(0, 0, size, size).data;
  };
  const g = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const leaf = layer((x, wrap) => { for (let i = 0; i < 520; i++) { const px = r() * size, py = r() * size, w = 5 + r() * 7, h = 9 + r() * 10, a = (r() - 0.5) * 1.2, v = r() < 0.5 ? 60 + r() * 50 : 170 + r() * 70; wrap((c) => { c.translate(px, py); c.rotate(a); c.fillStyle = g(v | 0, 0.85); c.beginPath(); c.moveTo(0, -h / 2); c.quadraticCurveTo(w / 2, 0, 0, h / 2); c.quadraticCurveTo(-w / 2, 0, 0, -h / 2); c.fill(); }); } });
  const bark = layer((x, wrap) => { for (let i = 0; i < 150; i++) { const px = r() * size, py = r() * size, h = 30 + r() * 70, w = 2 + r() * 4, v = r() < 0.6 ? 40 + r() * 50 : 180 + r() * 50, bend = (r() - 0.5) * 8; wrap((c) => { c.strokeStyle = g(v | 0, 0.9); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + bend, py + h / 2, px, py + h); c.stroke(); }); } });
  const turf = layer((x, wrap) => {
    for (let i = 0; i < 90; i++) { const px = r() * size, py = r() * size, rad = 8 + r() * 16, v = r() < 0.5 ? 95 : 160; wrap((c) => { c.fillStyle = g(v, 0.35); c.beginPath(); c.ellipse(px, py, rad, rad * 0.7, r() * 3, 0, 7); c.fill(); }); }
    for (let i = 0; i < 700; i++) { const px = r() * size, py = r() * size, h = 5 + r() * 8, lean = (r() - 0.5) * 6, v = r() < 0.45 ? 40 + r() * 40 : 190 + r() * 60; wrap((c) => { c.strokeStyle = g(v | 0, 0.9); c.lineWidth = 1.3 + r(); c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + lean, py - h); c.stroke(); }); }
    for (let i = 0; i < 60; i++) { const px = r() * size, py = r() * size, rad = 1.5 + r() * 2.5; wrap((c) => { c.fillStyle = g(r() < 0.5 ? 50 : 225, 0.9); c.beginPath(); c.arc(px, py, rad, 0, 7); c.fill(); }); }
  });
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) { data[i * 4] = leaf[i * 4]; data[i * 4 + 1] = bark[i * 4]; data[i * 4 + 2] = turf[i * 4]; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return (_paint = t);
}
