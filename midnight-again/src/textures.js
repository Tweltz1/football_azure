import * as THREE from 'three';

// Every surface at the fair is painted here, with a matching bump map, so nothing has to be downloaded.
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const canvas = (n, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; return c; };
const cache = {};

// Tileable cloudy noise.
function noise(n, cells, seed, oct = 4) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const g = cells << o, r = rnd(seed + o * 77 + 1), grid = Float32Array.from({ length: g * g }, r);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * g, fy = (y / n) * g, x0 = fx | 0, y0 = fy | 0;
      let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = grid[y0 * g + x0], b = grid[y0 * g + ((x0 + 1) % g)], c = grid[((y0 + 1) % g) * g + x0], d = grid[((y0 + 1) % g) * g + ((x0 + 1) % g)];
      out[y * n + x] += (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * amp;
    }
    sum += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function normalFrom(h, n, k) {
  const c = canvas(n), x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (h[j * n + ((i + 1) % n)] - h[j * n + ((i + n - 1) % n)]) * k, dy = (h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]) * k;
    const l = Math.hypot(dx, dy, 1), p = (j * n + i) * 4;
    im.data[p] = (-dx / l) * 127 + 128; im.data[p + 1] = (dy / l) * 127 + 128; im.data[p + 2] = (1 / l) * 127 + 128; im.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); return tex(c, false);
}
// paint(u, v, noises) -> { rgb: [r, g, b], h, rough }
function surface(name, n, k, paint) {
  if (cache[name]) return cache[name];
  const a = canvas(n), b = canvas(n), x = a.getContext('2d'), y = b.getContext('2d'), im = x.createImageData(n, n), rm = y.createImageData(n, n), h = new Float32Array(n * n);
  const N = [noise(n, 4, 11), noise(n, 16, 5), noise(n, 64, 9, 2)];
  for (let i = 0; i < n * n; i++) {
    const p = paint((i % n) / n, ((i / n) | 0) / n, N[0][i], N[1][i], N[2][i]);
    im.data[i * 4] = p.rgb[0]; im.data[i * 4 + 1] = p.rgb[1]; im.data[i * 4 + 2] = p.rgb[2]; im.data[i * 4 + 3] = 255;
    rm.data[i * 4 + 1] = p.rough * 255; rm.data[i * 4 + 3] = 255; h[i] = p.h;
  }
  x.putImageData(im, 0, 0); y.putImageData(rm, 0, 0);
  return (cache[name] = { map: tex(a), roughnessMap: tex(b, false), normalMap: normalFrom(h, n, k) });
}

const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };

export const surfaces = {
  // Setts laid in rows, worn smooth, wet in the hollows. 1 repeat = 4 m.
  cobble: () => surface('cobble', 512, 5, (u, v, a, b, c) => {
    const rows = 10, r = Math.floor(v * rows), off = (r % 2) * 0.5, cols = 8, q = Math.floor(u * cols + off);
    const fx = u * cols + off - q, fy = v * rows - r, id = hash(((q % cols) + cols) % cols, r);
    const wob = (b - 0.5) * 0.16, e = Math.min(fx + wob, 1 - fx + wob, (fy + wob) * 0.85, (1 - fy + wob) * 0.85), top = step(0.03, 0.2, e);
    const puddle = 0, t = mix(0.72, 1.1, id) * mix(0.82, 1.1, c);
    const base = [104, 94, 102], g = [34, 31, 40];
    return { rgb: base.map((x, i) => mix(g[i], x * t, top) * mix(1, 0.6, puddle)), h: top * mix(1, 0.35, puddle) + b * 0.12, rough: mix(mix(0.85, 0.5, top) + (c - 0.5) * 0.2, 0.09, puddle) };
  }),
  // Short damp grass, walked on. 1 repeat = 4 m.
  grass: () => surface('grass', 512, 3, (u, v, a, b, c) => {
    const k = mix(0.45, 1.2, c) * mix(0.7, 1.15, a) * mix(0.75, 1.15, b), dry = step(0.56, 0.72, b);
    return { rgb: [mix(40, 66, dry) * k, mix(82, 84, dry) * k, mix(50, 44, dry) * k], h: c, rough: 0.95 };
  }),
  // Pier boards. 1 repeat = 4 m.
  boards: () => surface('boards', 512, 4, (u, v, a, b, c) => {
    const n = 14, r = Math.floor(v * n), f = v * n - r, id = hash(r, 3), cut = (u + id) % 1, seam = Math.min(cut, 1 - cut) * 40;
    const e = Math.min(step(0.02, 0.09, f), step(0.02, 0.09, 1 - f), step(0, 0.14, seam)), grain = Math.sin((v * n * 26 + a * 30 + id * 90) + Math.sin(u * 12.566 + id * 9) * 2) * 0.5 + 0.5;
    const t = mix(0.6, 1.1, id) * mix(0.8, 1.05, grain) * mix(0.8, 1.1, b), wet = step(0.55, 0.68, a);
    return { rgb: [124, 88, 66].map((x) => mix(18, x * t, e) * mix(1, 0.62, wet)), h: e + grain * 0.08, rough: mix(0.72 - grain * 0.12, 0.16, wet) };
  }),
  // Painted wood for stalls, fences and rides. White, tinted by the colour of each piece.
  paint: () => surface('paint', 256, 1.6, (u, v, a, b, c) => {
    const chip = step(0.66, 0.72, b * 0.6 + a * 0.4), k = mix(0.86, 1, a) * mix(0.95, 1.03, c);
    return { rgb: chip ? [mix(255 * k, 120, chip), mix(255 * k, 96, chip), mix(255 * k, 84, chip)] : [255 * k, 253 * k, 248 * k], h: (1 - chip) * 0.6 + c * 0.1, rough: mix(0.42, 0.85, chip) + (c - 0.5) * 0.1 };
  }),
  cloth: () => surface('cloth', 256, 1.2, (u, v, a, b, c) => {
    const w = Math.sin(u * 804) * Math.sin(v * 804) * 0.5 + 0.5, k = mix(0.84, 1, a) * mix(0.94, 1, w);
    return { rgb: [255 * k, 255 * k, 255 * k], h: w * 0.35 + b * 0.4, rough: 0.88 };
  }),
  leaf: () => surface('leaf', 256, 4, (u, v, a, b, c) => {
    const k = mix(0.35, 1.25, c) * mix(0.6, 1.1, b);
    return { rgb: [84 * k, 138 * k, 104 * k], h: c + b * 0.5, rough: 0.92 };
  }),
};

const radial = (stops, n = 128) => { const c = canvas(n), x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, n, n); return new THREE.CanvasTexture(c); };
export const glow = () => (cache.glow ||= radial([[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,.55)'], [0.4, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]));
export const shade = () => (cache.shade ||= radial([[0, 'rgba(0,0,0,.75)'], [0.45, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']]));
export const mist = () => {
  if (cache.mist) return cache.mist;
  const n = 256, c = canvas(n), x = c.getContext('2d'), im = x.createImageData(n, n), N = noise(n, 4, 31, 5);
  for (let i = 0; i < n * n; i++) { const u = ((i % n) / n) * 2 - 1, v = (((i / n) | 0) / n) * 2 - 1, f = Math.max(0, 1 - Math.hypot(u, v)); im.data.set([255, 255, 255, 255 * f * step(0.3, 0.8, N[i])], i * 4); }
  x.putImageData(im, 0, 0); return (cache.mist = new THREE.CanvasTexture(c));
};

// The tower's clock face.
export function clockFace() {
  if (cache.face) return cache.face;
  const n = 512, c = canvas(n), x = c.getContext('2d'); x.translate(n / 2, n / 2);
  x.fillStyle = '#fff0cf'; x.beginPath(); x.arc(0, 0, 254, 0, 7); x.fill();
  const g = x.createRadialGradient(0, 0, 60, 0, 0, 254); g.addColorStop(0, 'rgba(255,220,150,0)'); g.addColorStop(1, 'rgba(190,96,40,.55)'); x.fillStyle = g; x.fill();
  x.strokeStyle = x.fillStyle = '#2a1830'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 232, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 176, 0, 7); x.stroke();
  for (let i = 0; i < 60; i++) { x.save(); x.rotate((i / 60) * 6.2832); x.fillRect(-2, -232, i % 5 ? 3 : 7, i % 5 ? 12 : 20); x.restore(); }
  x.font = '52px Limelight, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { x.save(); x.rotate((i / 12) * 6.2832); x.translate(0, -198); x.fillText(s, 0, 2); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (cache.face = t);
}

// A lit sign with marquee lettering.
export function sign(text, bg = '#7d1f3a', fg = '#ffe2a6') {
  const c = canvas(1024, 192), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 192); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(16, 16, 992, 160);
  let s = 108; do { x.font = `${s}px Limelight, serif`; s -= 4; } while (x.measureText(text).width > 920);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
