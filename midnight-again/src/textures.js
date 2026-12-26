import * as THREE from 'three';

const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const canvas = (n, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; return c; };
const cache = {};

// Tileable cloudy noise, for the mist.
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

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The materials are painted by tools/surfaces.py: color, bumps and roughness. Load them before building anything.
const NAMES = ['cobble', 'boards', 'paint', 'cloth', 'iron', 'brass', 'leaf', 'grass'], got = {};
export async function loadSurfaces(base = document.baseURI) {
  const L = new THREE.TextureLoader(), one = async (file, srgb) => { const t = await L.loadAsync(new URL(`surfaces/${file}.webp`, base).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all([...NAMES.map(async (n) => { const flat = n === 'grass', [map, normalMap, roughnessMap] = await Promise.all([one(n + '-c', true), one(n + '-n'), flat ? null : one(n + '-r')]); got[n] = flat ? { map, normalMap } : { map, normalMap, roughnessMap }; }), one('sprig', true).then((t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; got.sprig = { map: t }; })]);
}
export const surfaces = Object.fromEntries([...NAMES, 'sprig'].map((n) => [n, () => { if (!got[n]) throw new Error('loadSurfaces() first'); return got[n]; }]));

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
