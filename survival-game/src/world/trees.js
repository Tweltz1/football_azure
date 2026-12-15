import * as THREE from 'three';
import { makePaintTexture } from './textures.js';
import { height, slope, lakeR, SPOTS } from './heightfield.js';
import { rand, noise, fbm } from './noise.js';

// ---------------------------------------------------------------------------------------------
// Trees are built from a trunk with bark plus many small alpha-cut "cards" (branch sprays of
// needles or clusters of leaves) painted into one texture atlas, the way real-time foliage is
// usually done. Atlas layout (u, v):
//   needles  u 0..0.5, v 0.5..1     leaves  u 0..0.5, v 0..0.5
//   bark     u 0.5..1, v 0.25..1    white   u 0.5..1, v 0..0.25 (for plain vertex-coloured parts)
const ATLAS = { needle: [0, 0.5, 0.5, 1], leaf: [0, 0, 0.5, 0.5], bark: [0.5, 0.25, 1, 1], white: [0.62, 0.05, 0.88, 0.2] };

function makeAtlas() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // white block
  g.fillStyle = '#fff'; g.fillRect(N / 2, N * 0.75, N / 2, N / 4);
  // bark: vertical furrows
  const bx = N / 2, bw = N / 2, by = 0, bh = N * 0.75;
  g.fillStyle = '#8a7a68'; g.fillRect(bx, by, bw, bh);
  for (let i = 0; i < 900; i++) {
    const x = bx + r() * bw, y = by + r() * bh, len = 20 + r() * 90, w = 2 + r() * 7, k = r();
    g.fillStyle = k < 0.5 ? `rgba(40,30,22,${0.25 + r() * 0.4})` : `rgba(190,175,155,${0.1 + r() * 0.25})`;
    g.fillRect(x, y, w, len);
  }
  // needle sprays: a twig running left to right with dense needles all along it
  const nx = 0, ny = 0, nw = N / 2, nh = N / 2;
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 1500; i++) {
      const t = Math.pow(r(), 0.8);                // along the branch (0 = trunk end)
      const spread = (1 - t * 0.55) * nh * 0.42;   // sprays narrow toward the tip
      const x = nx + 8 + t * (nw - 24), y = ny + nh / 2 + (r() - 0.5) * 2 * spread * Math.sqrt(r());
      const a = (r() - 0.5) * 1.6 + (y < ny + nh / 2 ? -0.5 : 0.5), L = 10 + r() * 16;
      const gr = 52 + layer * 16 + r() * 28;
      g.strokeStyle = `rgb(${24 + r() * 16},${gr},${34 + r() * 18})`;
      g.lineWidth = 2 + r() * 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
  }
  g.strokeStyle = '#4a3726'; g.lineWidth = 6; g.beginPath(); g.moveTo(nx, ny + nh / 2); g.lineTo(nx + nw * 0.9, ny + nh / 2); g.stroke();
  // leaf clusters: many small rounded leaves in a loose ball
  const lx = 0, ly = N / 2, lw = N / 2, lh = N / 2;
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * lw * 0.42;
    const x = lx + lw / 2 + Math.cos(a) * d, y = ly + lh / 2 + Math.sin(a) * d * 0.9;
    const sz = 14 + r() * 12, rot = r() * Math.PI;
    const light = 0.75 + r() * 0.5 - d / (lw * 0.42) * 0.25;
    g.fillStyle = `rgb(${Math.floor(62 * light)},${Math.floor(96 * light)},${Math.floor(40 * light)})`;
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, sz, sz * 0.5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(30,50,20,0.5)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-sz, 0); g.lineTo(sz, 0); g.stroke(); g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// Small mesh builder: collects positions, normals, uvs and colours, then makes one geometry.
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.idx = []; }
  vert(p, n, uv, col) { this.p.push(...p); this.n.push(...n); this.uv.push(...uv); this.c.push(...col); return this.p.length / 3 - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
  // A solid low-poly lump: any three.js geometry, flat shaded, one colour with a little per-face variation.
  solid(geo, matrix, col, vary = 0.07, seed = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matrix); g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal;
    const uv = [(ATLAS.white[0] + ATLAS.white[2]) / 2, (ATLAS.white[1] + ATLAS.white[3]) / 2];
    let s = seed * 7919 + 13;
    for (let i = 0; i < P.count; i += 3) {
      s = (s * 9301 + 49297) % 233280;
      // faces that look up are lighter, faces that look down darker, like a painted model
      const k = 1 + (s / 233280 - 0.5) * 2 * vary + N.getY(i) * 0.16;
      const base = this.p.length / 3;
      for (let j = 0; j < 3; j++) this.vert([P.getX(i + j), P.getY(i + j), P.getZ(i + j)], [N.getX(i + j), N.getY(i + j), N.getZ(i + j)], uv, col.map((x) => x * k));
      this.idx.push(base, base + 1, base + 2);
    }
    g.dispose();
  }
  // A tapered trunk or limb from a to b, with bark UVs.
  limb(a, b, r0, r1, col, sides = 7, region = ATLAS.bark) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const dir = B.clone().sub(A).normalize();
    const side = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(dir, side).normalize(), v = new THREE.Vector3().crossVectors(dir, u);
    const base = this.p.length / 3;
    const [u0, v0, u1, v1] = region;
    for (let ring = 0; ring < 2; ring++) {
      const C = ring ? B : A, R = ring ? r1 : r0;
      for (let k = 0; k <= sides; k++) {
        const ang = k / sides * Math.PI * 2;
        const n = u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(v, Math.sin(ang));
        const P = C.clone().addScaledVector(n, R);
        const shade = ring ? 1 : 0.7;
        this.vert(P.toArray(), n.toArray(), [u0 + (u1 - u0) * k / sides, v0 + (v1 - v0) * ring], col.map((x) => x * shade));
      }
    }
    for (let k = 0; k < sides; k++) {
      const a0 = base + k, a1 = base + k + 1, b0 = base + sides + 1 + k, b1 = b0 + 1;
      this.idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  // A flat card spanning from `o` along `along` (length L) and `across` (width W), centred across.
  card(o, along, across, L, W, region, nrm, colIn, colOut, mirror = false) {
    const [u0, v0, u1, v1] = region;
    const O = new THREE.Vector3(...o), D = along.clone().normalize().multiplyScalar(L), X = across.clone().normalize().multiplyScalar(W / 2);
    const corners = [O.clone().sub(X), O.clone().add(X), O.clone().add(D).add(X), O.clone().add(D).sub(X)];
    const uvs = mirror ? [[u0, v1], [u0, v0], [u1, v0], [u1, v1]] : [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
    const base = this.p.length / 3;
    corners.forEach((P, i) => this.vert(P.toArray(), nrm(P).toArray(), uvs[i], i < 2 ? colIn : colOut));
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // A square card centred on c, facing roughly `face`.
  blob(c, size, face, up, region, nrm, col) {
    const C = new THREE.Vector3(...c);
    const X = new THREE.Vector3().crossVectors(up, face).normalize().multiplyScalar(size / 2), Y = up.clone().normalize().multiplyScalar(size / 2);
    const corners = [C.clone().sub(X).sub(Y), C.clone().add(X).sub(Y), C.clone().add(X).add(Y), C.clone().sub(X).add(Y)];
    const [u0, v0, u1, v1] = region;
    const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const base = this.p.length / 3;
    corners.forEach((P, i) => this.vert(P.toArray(), nrm(P).toArray(), uvs[i], col.map((x) => x * (i < 2 ? 0.8 : 1.08))));
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const prng = (seed) => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// Pine/spruce: straight trunk with whorls of drooping needle sprays, narrow at the top.
// Height is 1 unit; instances scale it up. Normals point out from the crown so it lights softly.
export function pineGeometry(seed = 1, whorls = 9, perWhorl = 5) {
  const r = prng(seed), b = new Builder();
  b.limb([0, -0.02, 0], [0, 0.98, 0], 0.016, 0.003, rgb(0x6a5848), 7);
  const crownN = (P) => new THREE.Vector3(P.x, (P.y - 0.45) * 0.55 + 0.35, P.z).normalize();
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1);
    const y = 0.16 + t * 0.8 + (r() - 0.5) * 0.02;
    const L = 0.05 + 0.27 * Math.pow(1 - t, 0.95);
    const n = Math.max(3, Math.round(perWhorl * (1 - t * 0.4)));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + w * 0.9 + r() * 0.5;
      const droop = -0.25 - (1 - t) * 0.25 + r() * 0.1;
      const along = new THREE.Vector3(Math.cos(a), droop, Math.sin(a));
      const across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      const dark = 0.55 + t * 0.25, lite = 0.95 + t * 0.2;
      b.card([0, y, 0], along, across, L, L * 0.7, ATLAS.needle, crownN, rgb(0xffffff, dark), rgb(0xffffff, lite), k % 2 === 1);
      // a second spray tipped up a little so the tree has body seen from the side
      const along2 = along.clone(); along2.y += 0.35;
      const across2 = new THREE.Vector3().crossVectors(along2, across).normalize();
      b.card([0, y + 0.01, 0], along2, across2, L * 0.85, L * 0.45, ATLAS.needle, crownN, rgb(0xffffff, dark), rgb(0xffffff, lite));
    }
  }
  // a leader spike at the top
  b.card([0, 0.93, 0], new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), 0.08, 0.05, ATLAS.needle, crownN, rgb(0xffffff, 0.9), rgb(0xffffff, 1.1));
  b.card([0, 0.93, 0], new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), 0.08, 0.05, ATLAS.needle, crownN, rgb(0xffffff, 0.9), rgb(0xffffff, 1.1));
  return b.geometry();
}

// Broadleaf: trunk that forks into limbs, each ending in clusters of leaf cards.
function leafTree(seed, { trunkH = 0.42, crown = [0, 0.66, 0], R = 0.32, squash = 0.8, clusters = 28, size = 0.23, bark = 0x7a6450, hang = 0 }) {
  const r = prng(seed), b = new Builder();
  b.limb([0, -0.02, 0], [0, trunkH, 0], 0.045, 0.03, rgb(bark), 8);
  const C = new THREE.Vector3(...crown);
  const limbs = 5;
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * Math.PI * 2 + r();
    const end = [Math.cos(a) * R * 0.6, C.y + (r() - 0.3) * R * 0.5, Math.sin(a) * R * 0.6];
    b.limb([0, trunkH * 0.9, 0], end, 0.026, 0.008, rgb(bark), 5);
  }
  b.limb([0, trunkH * 0.9, 0], [0, C.y + R * 0.6, 0], 0.024, 0.006, rgb(bark), 5);
  const nrm = (P) => new THREE.Vector3(P.x - C.x, (P.y - C.y) / squash + 0.2, P.z - C.z).normalize();
  for (let i = 0; i < clusters; i++) {
    // points spread through the crown volume, biased to the outside
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rad = R * (0.55 + 0.45 * Math.sqrt(r()));
    const s = Math.sqrt(1 - u * u);
    const P = [C.x + Math.cos(th) * s * rad, C.y + u * rad * squash - (hang ? Math.abs(Math.cos(th)) * hang * 0 : 0), C.z + Math.sin(th) * s * rad];
    const out = new THREE.Vector3(P[0] - C.x, P[1] - C.y, P[2] - C.z).normalize();
    const shade = 0.6 + 0.45 * ((u + 1) / 2);
    const sz = size * (0.8 + r() * 0.5);
    b.blob(P, sz, out, new THREE.Vector3(r() - 0.5, 1, r() - 0.5), ATLAS.leaf, nrm, rgb(0xffffff, shade));
    // crossed partner so clusters have depth from any angle
    const side = new THREE.Vector3().crossVectors(out, new THREE.Vector3(0, 1, 0)).normalize();
    if (side.lengthSq() > 0.01) b.blob(P, sz * 0.9, side, new THREE.Vector3(0, 1, 0), ATLAS.leaf, nrm, rgb(0xffffff, shade * 0.95));
    if (hang) {
      // willow: trailing curtains of leaves
      const top = [P[0] * 1.05, P[1], P[2] * 1.05];
      b.card(top, new THREE.Vector3(0, -1, 0), new THREE.Vector3(-out.z, 0, out.x), hang * (0.6 + r() * 0.6), sz * 0.6, ATLAS.leaf, nrm, rgb(0xffffff, shade), rgb(0xffffff, shade * 0.8));
    }
  }
  return b.geometry();
}
export function oakGeometry(seed = 3) { return leafTree(seed, {}); }

// Shared by every tree: fades (dithers) trees that sit between the camera and the player.
export const SEE_THROUGH = { cam: { value: new THREE.Vector3() }, target: { value: new THREE.Vector3(0, -1e5, 0) } };
export function addSeeThrough(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.stCam = SEE_THROUGH.cam; sh.uniforms.stTarget = SEE_THROUGH.target;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n vStW = (modelMatrix * wq).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vStW; uniform vec3 stCam; uniform vec3 stTarget;')
      .replace('void main() {', `void main() {
        {
          vec3 seg = stTarget - stCam; float L2 = dot(seg, seg);
          float t = clamp(dot(vStW - stCam, seg) / L2, 0.0, 1.0);
          float dl = length(vStW - (stCam + seg * t));
          float fade = (1.0 - smoothstep(2.0, 4.5, dl)) * step(t, 0.93) * smoothstep(0.0, 0.05, t);
          fade = max(fade, 1.0 - smoothstep(4.0, 12.0, length(vStW - stCam)));
          vec2 q = floor(gl_FragCoord.xy);
          float dith = fract(q.x * 0.5 + q.y * 0.25 + fract(q.y * 0.5) * 0.5) ;
          if (fade > 0.0 && dith < fade * 1.2) discard;
        }`);
  };
  mat.customProgramCacheKey = () => 'seethrough';
  return mat;
}
let _treeMat = null, _atlas = null;
export function treeAtlas() { return (_atlas ||= makeAtlas()); }
export function treeMaterial() {
  return (_treeMat ||= addSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: treeAtlas(), alphaTest: 0.45, side: THREE.DoubleSide })));
}

export function deadGeometry(seed = 5) {
  const r = prng(seed), b = new Builder();
  b.limb([0, -0.02, 0], [0.02, 0.9, 0], 0.04, 0.008, rgb(0x6a6058), 7);
  for (let i = 0; i < 7; i++) {
    const y = 0.35 + i * 0.08, a = i * 2.3 + r();
    const L = 0.28 * (1 - i / 9);
    const end = [Math.cos(a) * L, y + L * (0.4 + r() * 0.5), Math.sin(a) * L];
    b.limb([0, y, 0], end, 0.014, 0.003, rgb(0x6a6058), 5);
    const mid = [end[0] * 0.6, (y + end[1]) / 2, end[2] * 0.6];
    b.limb(mid, [end[0] * 0.9 + Math.cos(a + 1) * 0.08, end[1] + 0.06, end[2] * 0.9 + Math.sin(a + 1) * 0.08], 0.007, 0.002, rgb(0x6a6058), 4);
  }
  return b.geometry();
}

export function willowGeometry(seed = 9) {
  return leafTree(seed, { trunkH: 0.4, crown: [0, 0.62, 0], R: 0.36, squash: 0.6, clusters: 30, size: 0.18, bark: 0x6a5a48, hang: 0.38 });
}

export function cactusGeometry() {
  const b = new Builder(), col = rgb(0x5a8a42);
  b.limb([0, 0, 0], [0, 1, 0], 0.09, 0.075, col, 10, ATLAS.white);
  for (const [sx, y, h] of [[1, 0.42, 0.3], [-1, 0.58, 0.25]]) {
    b.limb([0, y, 0], [sx * 0.17, y + 0.02, 0], 0.05, 0.05, col, 8, ATLAS.white);
    b.limb([sx * 0.17, y, 0], [sx * 0.17, y + h, 0], 0.05, 0.042, col, 8, ATLAS.white);
  }
  return b.geometry();
}

export function bushGeometry(color = 0xffffff, seed = 4) {
  // low leafy mound of crossed leaf cards (colour tints the leaves)
  const r = prng(seed), b = new Builder(), C = new THREE.Vector3(0, 0.3, 0);
  const tint = new THREE.Color(color === 0xffffff ? 0xffffff : color).multiplyScalar(color === 0xffffff ? 1 : 2.2);
  const nrm = (P) => new THREE.Vector3(P.x, (P.y - 0.1) * 1.2, P.z).normalize();
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.38, y = 0.18 + r() * 0.3;
    const P = [Math.cos(a) * d, y, Math.sin(a) * d];
    const out = new THREE.Vector3(P[0], 0.3, P[2]).normalize();
    const k = 0.7 + y * 0.8;
    const col = [Math.min(1.4, tint.r * k), Math.min(1.4, tint.g * k), Math.min(1.4, tint.b * k)];
    b.blob(P, 0.34 + r() * 0.15, out, new THREE.Vector3(0, 1, 0), ATLAS.leaf, nrm, col);
    b.blob(P, 0.3, new THREE.Vector3(-out.z, 0, out.x), new THREE.Vector3(0, 1, 0), ATLAS.leaf, nrm, col);
  }
  void C;
  return b.geometry();
}

// Far-off pine: same look with far fewer sprays.
export function farPineGeometry() { return pineGeometry(1, 6, 4); }

export const FLORA = {
  pine: { geo: () => pineGeometry(1), far: farPineGeometry, size: [11, 24] },
  oak: { geo: () => oakGeometry(3), far: () => leafTree(3, { clusters: 16, size: 0.28 }), size: [8, 13] },
  dead: { geo: deadGeometry, far: deadGeometry, size: [5, 9] },
  willow: { geo: willowGeometry, far: willowGeometry, size: [7, 11] },
  cactus: { geo: cactusGeometry, far: cactusGeometry, size: [2.5, 5] },
  bush: { geo: () => bushGeometry(), far: () => bushGeometry(), size: [1.2, 2.4] },
  scrub: { geo: () => bushGeometry(0x8a7a4a), far: () => bushGeometry(0x8a7a4a), size: [0.8, 1.6] },
};

// Forest scattered over the valley (scenery only: the trees you can chop are separate).
export function buildForest({ avoid = [] } = {}) {
  const geos = [pineGeometry(1), pineGeometry(2)];
  const mat = treeMaterial();
  const spots = [];
  const tries = 60000;
  for (let i = 0; i < tries && spots.length < 14000; i++) {
    const x = (rand() * 2 - 1) * 1100, z = (rand() * 2 - 1) * 1100;
    const y = height(x, z);
    if (y < 2.2 || y > 230) continue;
    const s = slope(x, z);
    if (s > 0.42) continue;
    const dens = fbm(x * 0.008, z * 0.008, 3) + 0.25 - (y > 160 ? (y - 160) / 120 : 0);
    if (dens < rand() * 0.6) continue;
    if (lakeR(x, z) < 1.08 && rand() < 0.75) continue;  // keep shores open
    if (avoid.some((a) => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
    spots.push([x, y, z]);
  }
  const groups = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  geos.forEach((g, gi) => {
    const mine = spots.filter((_, i) => i % geos.length === gi);
    const inst = new THREE.InstancedMesh(g, mat, mine.length);
    const col = new THREE.Color();
    mine.forEach(([x, y, z], i) => {
      const h = 11 + rand() * 13 + noise(x * 0.01, z * 0.01) * 4;
      e.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
      q.setFromEuler(e);
      sc.set(h * (0.85 + rand() * 0.3), h, h * (0.85 + rand() * 0.3));
      p.set(x, y - 0.4, z);
      m.compose(p, q, sc);
      inst.setMatrixAt(i, m);
      const v = 0.82 + rand() * 0.3;
      col.setRGB(v * (0.95 + rand() * 0.1), v, v * (0.9 + rand() * 0.1));
      inst.setColorAt(i, col);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    groups.push(inst);
  });
  return groups;
}

export const FOREST_AVOID = [
  { x: SPOTS.village.x, z: SPOTS.village.z, r: 85 },
  { x: SPOTS.camp.x, z: SPOTS.camp.z, r: 45 },
];
