import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileNoise, fractal } from './textures.js';

// Procedural surface textures (colour, normal and roughness) drawn in code, so the game ships no image files.
// Each surface is a height field; the normal map comes from its slopes and the colour from a palette ramp.

const S = 256;
const cache = new Map();

function dataTex(data, srgb) {
  const t = new THREE.DataTexture(data, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function normalFrom(h, strength) {
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const dx = (h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)]) * strength;
    const dy = (h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x]) * strength;
    const l = Math.hypot(dx, dy, 1);
    d[i * 4] = (-dx / l * 0.5 + 0.5) * 255; d[i * 4 + 1] = (dy / l * 0.5 + 0.5) * 255; d[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255;
  }
  return dataTex(d, false);
}

function colorFrom(h, tint, ramp, heightInAlpha = false) {
  const d = new Uint8Array(S * S * 4);
  let lo = 1e9, hi = -1e9;
  if (heightInAlpha) for (let i = 0; i < S * S; i++) { lo = Math.min(lo, h[i]); hi = Math.max(hi, h[i]); }
  for (let i = 0; i < S * S; i++) {
    const [r, g, b] = ramp(h, i, tint);
    d[i * 4] = Math.max(0, Math.min(255, r * 255)); d[i * 4 + 1] = Math.max(0, Math.min(255, g * 255)); d[i * 4 + 2] = Math.max(0, Math.min(255, b * 255));
    d[i * 4 + 3] = heightInAlpha ? ((h[i] - lo) / (hi - lo)) * 255 : 255;
  }
  return dataTex(d, true);
}

function roughFrom(h, base, amt) {
  const d = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { const v = Math.max(0, Math.min(1, base + (h[i] - 0.5) * amt)) * 255; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  return dataTex(d, false);
}


// Height fields, one per kind of surface (all tile seamlessly).
const HEIGHTS = {
  stone() {
    const a = fractal(S, 11, 6, 4), c = fractal(S, 12, 4, 4), sp = tileNoise(S, 128, 13);
    const h = new Float32Array(S * S);
    for (let i = 0; i < h.length; i++) {
      const ridge = 1 - Math.abs(c[i] - 0.5) * 2;           // thin wandering cracks
      const crack = ridge > 0.975 ? -(ridge - 0.975) * 6 : 0;
      h[i] = a[i] * 0.85 + sp[i] * 0.15 + crack;
    }
    return h;
  },
  bark() {
    const n = fractal(S, 21, 5, 4), f = tileNoise(S, 32, 22);
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const ridge = Math.abs(Math.sin((x / S) * Math.PI * 12 + n[i] * 6 + f[((y >> 3) % S) * S + x] * 2));
      h[i] = ridge * 0.7 + n[i] * 0.3;
    }
    return h;
  },
  planks() {
    const n = fractal(S, 31, 4, 4);
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, row = Math.floor(y / 32), v = (y % 32) / 32;
      const gap = v < 0.05 || v > 0.97 ? -0.6 : 0;
      const seam = ((x + row * 97) % S) < 2 ? -0.5 : 0;
      const grain = Math.sin((x / S) * Math.PI * 2 * 3 + n[i] * 14 + row * 1.7) * 0.12;
      h[i] = 0.6 + grain + gap + seam + n[i] * 0.15;
    }
    return h;
  },
  metal() {
    const n = fractal(S, 41, 5, 8), sc = tileNoise(S, 128, 42);
    const h = new Float32Array(S * S);
    for (let i = 0; i < h.length; i++) h[i] = n[i] * 0.6 + (sc[i] > 0.93 ? 0.3 : 0);
    return h;
  },
  shingles() {
    const n = fractal(S, 51, 4, 8);
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, row = Math.floor(y / 21), v = (y % 21) / 21;
      const off = (row % 2) * 16, col = ((x + off) % 32) / 32;
      h[i] = v * 0.8 + (col < 0.05 ? -0.4 : 0) + n[i] * 0.3;
    }
    return h;
  },
  thatch() {
    const n = fractal(S, 61, 4, 4), f = tileNoise(S, 64, 62);
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      h[i] = Math.abs(Math.sin((x / S) * Math.PI * 90 + f[i] * 5)) * 0.6 + n[i] * 0.4 + ((y % 40) < 3 ? -0.3 : 0);
    }
    return h;
  },
  plaster() {
    const a = fractal(S, 71, 6, 4);
    return a;
  },
  cobble() {
    const n = fractal(S, 81, 4, 8), cells = 6;
    const pts = [];
    const r = tileNoise(cells * 4, cells * 4, 82);
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + 0.2 + r[j * cells + i] * 0.6) / cells * S, (j + 0.2 + r[(j * cells + i + 7) % r.length] * 0.6) / cells * S]);
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9;
      for (const [px, py] of pts) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const d = Math.hypot(x - px - ox, y - py - oy);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      const edge = Math.min(1, (d2 - d1) / 9);
      h[y * S + x] = Math.sqrt(edge) * 0.8 + n[y * S + x] * 0.2;
    }
    return h;
  },
  cloth() {
    const n = fractal(S, 91, 3, 8);
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = (Math.sin(x * 1.6) * Math.sin(y * 1.6)) * 0.25 + 0.5 + n[y * S + x] * 0.2;
    return h;
  },
};

// Palette ramps: how height turns into colour on each surface (tint = the object's own base colour).
function shade(tint, k) { return [tint.r * k, tint.g * k, tint.b * k]; }
const RAMPS = {
  stone: (h, i, t) => { const k = 0.45 + h[i] * 0.8; const lich = h[i] > 0.62 ? (h[i] - 0.62) * 1.2 : 0; return [t.r * k * (1 - lich * 0.2), t.g * k * (1 + lich * 0.15), t.b * k * (1 - lich * 0.5)]; },
  bark: (h, i, t) => shade(t, 0.45 + h[i] * 0.85),
  planks: (h, i, t) => shade(t, Math.max(0.25, 0.55 + h[i] * 0.6)),
  metal: (h, i, t) => shade(t, 0.8 + h[i] * 0.35),
  shingles: (h, i, t) => shade(t, 0.5 + h[i] * 0.6),
  thatch: (h, i, t) => [t.r * (0.55 + h[i] * 0.6), t.g * (0.55 + h[i] * 0.58), t.b * (0.5 + h[i] * 0.5)],
  plaster: (h, i, t) => shade(t, 0.88 + h[i] * 0.22),
  cobble: (h, i, t) => shade(t, 0.35 + h[i] * 0.8),
  cloth: (h, i, t) => shade(t, 0.8 + h[i] * 0.35),
};
const NORMAL = { stone: 5, bark: 7, planks: 6, metal: 1.5, shingles: 6, thatch: 5, plaster: 2, cobble: 7, cloth: 2 };
const ROUGH = { stone: [0.9, 0.2], bark: [0.95, 0.1], planks: [0.8, 0.2], metal: [0.45, 0.4], shingles: [0.85, 0.2], thatch: [0.95, 0.1], plaster: [0.92, 0.1], cobble: [0.88, 0.2], cloth: [0.95, 0.05] };

const heightCache = new Map();
const normalCache = new Map();
const roughCache = new Map();

// Triplanar version: the texture is projected from world space along all three axes and blended, so
// boulders, walls and odd shapes get even, unstretched stone with no UVs at all. Height rides in the
// map's alpha and bends the normal through screen-space derivatives.
function triplanar(kind, color, scale, bump, metal) {
  const h = heightCache.get(kind);
  const tint = new THREE.Color(color);
  const lin = { r: Math.pow(tint.r, 1 / 2.2), g: Math.pow(tint.g, 1 / 2.2), b: Math.pow(tint.b, 1 / 2.2) };
  const map = colorFrom(h, lin, RAMPS[kind], true);
  const m = new THREE.MeshStandardMaterial({ map, roughness: ROUGH[kind][0], metalness: metal });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.triScale = { value: scale }; sh.uniforms.triBump = { value: bump };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTriP; varying vec3 vTriN;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        { vec4 tp = vec4(transformed, 1.0); vec3 tn = objectNormal;
        #ifdef USE_INSTANCING
          tp = instanceMatrix * tp; tn = mat3(instanceMatrix) * tn;
        #endif
          vTriP = (modelMatrix * tp).xyz; vTriN = normalize(mat3(modelMatrix) * tn); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vTriP; varying vec3 vTriN; uniform float triScale; uniform float triBump;
        vec3 triBumpN(vec3 p, vec3 n, float h) {
          vec3 dpx = dFdx(p), dpy = dFdy(p); vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
          float det = dot(dpx, r1); vec2 dh = clamp(vec2(dFdx(h), dFdy(h)), -0.12, 0.12); vec3 g = sign(det) * (dh.x * r1 + dh.y * r2) * triBump;
          return normalize(abs(det) * n - g);
        }`)
      .replace('#include <map_fragment>', `
        vec3 bw = pow(abs(vTriN), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        vec4 tcx = texture2D(map, vTriP.zy * triScale), tcy = texture2D(map, vTriP.xz * triScale), tcz = texture2D(map, vTriP.xy * triScale);
        vec4 tc = tcx * bw.x + tcy * bw.y + tcz * bw.z;
        diffuseColor.rgb *= tc.rgb; float triH = tc.a;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= mix(1.08, 0.85, triH);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = triBumpN(-vViewPosition, normal, triH);');
  };
  m.customProgramCacheKey = () => 'triplanar';
  return m;
}

// A textured material for a surface kind and colour. `repeat` scales the texture per metre of UV.
// With `tri` set (texture repeats per metre) the material is projected in world space instead of using UVs.
export function surface(kind, color, { metal = kind === 'metal' ? 0.5 : 0, repeat = 1, emissive = 0, side, tri = 0, bump = 0.03 } = {}) {
  const key = `${kind}|${color}|${metal}|${repeat}|${emissive}|${side || ''}|${tri}|${bump}`;
  if (cache.has(key)) return cache.get(key);
  if (!heightCache.has(kind)) heightCache.set(kind, HEIGHTS[kind]());
  if (tri) { const m = triplanar(kind, color, tri, bump, metal); cache.set(key, m); return m; }
  const h = heightCache.get(kind);
  if (!normalCache.has(kind)) normalCache.set(kind, normalFrom(h, NORMAL[kind]));
  if (!roughCache.has(kind)) roughCache.set(kind, roughFrom(h, ...ROUGH[kind]));
  const tint = new THREE.Color(color);
  const lin = { r: Math.pow(tint.r, 1 / 2.2), g: Math.pow(tint.g, 1 / 2.2), b: Math.pow(tint.b, 1 / 2.2) };
  const map = colorFrom(h, lin, RAMPS[kind]);
  const nm = normalCache.get(kind), rm = roughCache.get(kind);
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nm, roughnessMap: rm, roughness: 1, metalness: metal, emissive: emissive ? color : 0, emissiveIntensity: emissive });
  if (side) m.side = side;
  if (repeat !== 1) {
    for (const t of [map]) t.repeat.set(repeat, repeat);
    // normal + roughness maps are shared across colours, so give this material its own repeat
    m.normalMap = nm.clone(); m.normalMap.repeat.set(repeat, repeat); m.normalMap.needsUpdate = true;
    m.roughnessMap = rm.clone(); m.roughnessMap.repeat.set(repeat, repeat); m.roughnessMap.needsUpdate = true;
  }
  cache.set(key, m);
  return m;
}

// Box-projected UVs (world-ish scale, in metres) so textures keep their size on any shape.
export function boxUV(geo, scale = 1) {
  const p = geo.attributes.position; if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// A lumpy natural stone: an icosphere pushed in and out by noise, smooth shaded.
export function rockGeometry(seed = 1, detail = 2, rough = 0.22) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const s1 = seed * 12.9898, s2 = seed * 78.233;
  const hash = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + s1) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const sm = (t) => t * t * (3 - 2 * t); const u = sm(xf), v = sm(yf), w = sm(zf);
    const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), L(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
      L(L(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), L(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
  };
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    if (!map.has(k)) {
      const n = vn(x * 1.6 + s2, y * 1.6, z * 1.6) * 0.65 + vn(x * 3.7, y * 3.7 + s2, z * 3.7) * 0.35;
      // flatten into facets a little so it reads as broken stone, not a blob
      const f = 1 + (n - 0.5) * rough * 2;
      map.set(k, f);
    }
    const f = map.get(k);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  g.computeVertexNormals();
  boxUV(g, 0.6);
  return g;
}

