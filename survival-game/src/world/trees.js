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
export function pineGeometry(seed = 1, tiers = 5, sides = 7) {
  // Low-poly conifer: a short trunk and a stack of flat-shaded cones, each a little smaller and turned.
  const r = prng(seed), b = new Builder(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  b.limb([0, -0.02, 0], [0, 0.3, 0], 0.03, 0.022, rgb(0x6b4a30), 6, ATLAS.white);
  const green = [0x2c6238, 0x2f6b3c, 0x347442, 0x3a7d47, 0x418650];
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1);
    const rad = 0.2 * (1 - f * 0.68) * (0.94 + r() * 0.12), h = 0.3 - f * 0.08;
    const y = 0.17 + f * 0.56;
    E.set((r() - 0.5) * 0.06, r() * 6.28, (r() - 0.5) * 0.06); Q.setFromEuler(E);
    M.compose(new THREE.Vector3(0, y + h / 2, 0), Q, new THREE.Vector3(1, 1, 1));
    b.solid(new THREE.ConeGeometry(rad, h, sides, 1), M, rgb(green[Math.min(green.length - 1, Math.round(f * (green.length - 1)))]), 0.06, seed * 10 + t);
  }
  return b.geometry();
}

// Broadleaf: trunk that forks into limbs, each ending in clusters of leaf cards.
function leafTree(seed, { trunkH = 0.42, crown = [0, 0.66, 0], R = 0.32, squash = 0.8, clusters = 5, bark = 0x6b4a30, hang = 0, leaf = 0x4f8a3a }) {
  // Low-poly broadleaf: a stout trunk and a few faceted lumps of crown.
  const r = prng(seed), b = new Builder(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  b.limb([0, -0.02, 0], [0, trunkH, 0], 0.05, 0.034, rgb(bark), 6, ATLAS.white);
  b.limb([0, trunkH * 0.95, 0], [0.06, crown[1], 0.02], 0.03, 0.012, rgb(bark), 5, ATLAS.white);
  b.limb([0, trunkH * 0.9, 0], [-0.08, crown[1] - 0.05, -0.05], 0.026, 0.01, rgb(bark), 5, ATLAS.white);
  const n = Math.max(3, Math.min(6, clusters));
  for (let i = 0; i < n; i++) {
    const main = i === 0;
    const a = i / (n - 1) * Math.PI * 2 + r(), d = main ? 0 : R * (0.5 + r() * 0.25);
    const rad = main ? R * 0.8 : R * (0.45 + r() * 0.2);
    const pos = new THREE.Vector3(crown[0] + Math.cos(a) * d, crown[1] + (main ? R * 0.18 : (r() - 0.55) * R * 0.5), crown[2] + Math.sin(a) * d);
    E.set(r() * 3, r() * 6, r() * 3); Q.setFromEuler(E);
    M.compose(pos, Q, new THREE.Vector3(rad, rad * squash * (hang ? 1.25 : 1), rad));
    b.solid(new THREE.IcosahedronGeometry(1, hang ? 1 : 0), M, rgb(leaf, 0.9 + r() * 0.2), 0.07, seed * 10 + i);
    if (hang) {
      // willow: a skirt of drooping wedges under each lump
      M.compose(new THREE.Vector3(pos.x * 1.15, pos.y - rad * 0.9, pos.z * 1.15), Q.setFromEuler(E.set(Math.PI, r() * 6, 0)), new THREE.Vector3(1, 1, 1));
      b.solid(new THREE.ConeGeometry(rad * 0.75, hang * (0.8 + r() * 0.5), 5, 1, true), M, rgb(leaf, 0.8), 0.06, seed * 20 + i);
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
  if (_treeMat) return _treeMat;
  const m = addSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: treeAtlas(), alphaTest: 0.45, side: THREE.DoubleSide }));
  // Painted detail: leaf and needle dabs on the green parts, long streaks on the bark.
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.paintMap = { value: makePaintTexture() };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D paintMap;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 side = vec2(vStW.x + vStW.z * 0.73, vStW.y);
          float green = step(diffuseColor.r * 1.08, diffuseColor.g);
          float leafT = texture2D(paintMap, side * 0.13).r, barkT = texture2D(paintMap, side * vec2(0.5, 0.1)).g;
          float big = texture2D(paintMap, side * 0.035 + 0.21).r;
          // Foliage hangs in ragged layers: dark under each row, lighter at its tips, broken up by the dabs.
          float row = fract(vStW.y * 1.25 + (leafT - 0.5) * 0.9 + (vStW.x + vStW.z) * 0.11);
          float layer = mix(0.62, 1.16, smoothstep(0.0, 0.45, row));
          float lf = leafT * 0.5 + big * 0.5;
          diffuseColor.rgb *= mix(0.35 + 1.3 * barkT, layer * (0.55 + 0.9 * lf), green);
        }`);
  };
  m.customProgramCacheKey = () => 'seethrough-paint';
  return (_treeMat = m);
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
  return leafTree(seed, { trunkH: 0.4, crown: [0, 0.64, 0], R: 0.34, squash: 0.62, clusters: 5, bark: 0x5e4a38, hang: 0.34, leaf: 0x7a9a4a });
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
  // low faceted mound (colour 0xffffff means ordinary leaf green)
  const r = prng(seed), b = new Builder(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const col = color === 0xffffff ? 0x4a8238 : new THREE.Color(color).multiplyScalar(1.5).getHex();
  for (const [x, z, k] of [[0, 0, 1], [0.24, 0.1, 0.7], [-0.2, -0.14, 0.62]]) {
    E.set(r() * 3, r() * 6, r() * 3); Q.setFromEuler(E);
    M.compose(new THREE.Vector3(x, 0.2 * k + 0.04, z), Q, new THREE.Vector3(0.36 * k, 0.26 * k, 0.36 * k));
    b.solid(new THREE.IcosahedronGeometry(1, 0), M, rgb(col, 0.92 + r() * 0.16), 0.08, seed * 10 + k * 7);
  }
  return b.geometry();
}

// Far-off pine: same look with far fewer sprays.
export function farPineGeometry() { return pineGeometry(1, 3, 5); }

export const FLORA = {
  pine: { geo: () => pineGeometry(1), far: farPineGeometry, size: [11, 24] },
  oak: { geo: () => oakGeometry(3), far: () => leafTree(3, { clusters: 3 }), size: [8, 13] },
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
