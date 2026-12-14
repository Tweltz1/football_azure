import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { height, slope, lakeR, SPOTS } from './heightfield.js';
import { rand, noise, fbm } from './noise.js';

function colorize(geo, color) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const y = geo.attributes.position.getY(i);
    // Lighter toward the tips/top of each layer, darker underneath.
    const k = 0.75 + 0.35 * Math.min(1, Math.max(0, y));
    arr[i * 3] = c.r * k; arr[i * 3 + 1] = c.g * k; arr[i * 3 + 2] = c.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function jitter(geo, amt, r) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setX(i, p.getX(i) + (r() - 0.5) * amt);
    p.setZ(i, p.getZ(i) + (r() - 0.5) * amt);
  }
  geo.computeVertexNormals();
  return geo;
}

// Pine: stacked droopy cones on a thin trunk. Height ~1 unit, scaled per instance.
export function pineGeometry(seed = 1) {
  const r = (() => { let s = seed * 9301; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.025, 0.04, 0.3, 6).translate(0, 0.15, 0);
  parts.push(colorize(trunk, 0x4a3524));
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const rad = 0.27 * (1 - t * 0.78);
    const h = 0.34 * (1 - t * 0.35);
    const cone = new THREE.ConeGeometry(rad, h, 9, 2, true);
    jitter(cone, 0.03, r);
    cone.translate(0, 0.2 + t * 0.66 + h / 2, 0);
    const g = 0x2f4a2a + 0;
    parts.push(colorize(cone, i % 2 ? 0x2e4b2a : 0x35532d));
    void g;
  }
  const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  geo.computeVertexNormals();
  return geo;
}

// Broadleaf (oak-ish) tree: clumpy icosphere crown.
export function oakGeometry() {
  const parts = [];
  parts.push(colorize(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 7).translate(0, 0.25, 0), 0x5a4330));
  const blobs = [[0, 0.72, 0, 0.3], [0.17, 0.62, 0.08, 0.22], [-0.16, 0.64, -0.06, 0.23], [0.02, 0.88, -0.1, 0.2], [-0.05, 0.6, 0.18, 0.2]];
  for (const [x, y, z, s] of blobs) {
    const b = new THREE.IcosahedronGeometry(s, 1);
    jitter(b, 0.04, Math.random);
    parts.push(colorize(b.translate(x, y, z), 0x4c6b2c));
  }
  const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  geo.computeVertexNormals();
  return geo;
}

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
          float fade = (1.0 - smoothstep(2.5, 6.0, dl)) * step(t, 0.93) * smoothstep(0.0, 0.05, t);
          fade = max(fade, 1.0 - smoothstep(4.0, 12.0, length(vStW - stCam)));
          vec2 q = floor(gl_FragCoord.xy);
          float dith = fract(q.x * 0.5 + q.y * 0.25 + fract(q.y * 0.5) * 0.5) ;
          if (fade > 0.0 && dith < fade * 0.85) discard;
        }`);
  };
  mat.customProgramCacheKey = () => 'seethrough';
  return mat;
}
let _treeMat = null;
export function treeMaterial() {
  return (_treeMat ||= addSeeThrough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })));
}

export function deadGeometry() {
  const parts = [colorize(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 5).translate(0, 0.45, 0), 0x3b322c)];
  const br = [[0.5, 0.6, 0.9], [0.65, -0.7, 2.4], [0.78, 0.5, 4.0], [0.4, -0.5, 5.2]];
  for (const [y, tilt, rot] of br) {
    const b = new THREE.CylinderGeometry(0.012, 0.025, 0.4, 4).translate(0, 0.2, 0);
    b.rotateZ(tilt); b.rotateY(rot); b.translate(0, y, 0);
    parts.push(colorize(b, 0x3b322c));
  }
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); g.computeVertexNormals(); return g;
}

export function willowGeometry() {
  const parts = [colorize(new THREE.CylinderGeometry(0.05, 0.09, 0.55, 6).translate(0, 0.27, 0), 0x4a3d2c)];
  const crown = new THREE.SphereGeometry(0.42, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62);
  crown.scale(1, 0.9, 1); crown.translate(0, 0.55, 0);
  jitter(crown, 0.05, Math.random);
  parts.push(colorize(crown, 0x5d6e2e));
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); g.computeVertexNormals(); return g;
}

export function cactusGeometry() {
  const parts = [colorize(new THREE.CylinderGeometry(0.08, 0.09, 1, 7).translate(0, 0.5, 0), 0x4f7a3a)];
  for (const [sx, y] of [[1, 0.45], [-1, 0.6]]) {
    const arm = new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6).translate(0, 0.15, 0);
    arm.translate(sx * 0.16, y, 0);
    const join = new THREE.CylinderGeometry(0.05, 0.05, 0.16, 6).rotateZ(Math.PI / 2).translate(sx * 0.1, y, 0);
    parts.push(colorize(arm, 0x4f7a3a), colorize(join, 0x4f7a3a));
  }
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); g.computeVertexNormals(); return g;
}

export function bushGeometry(color = 0x4a6a2a) {
  const parts = [];
  for (const [x, y, z, s] of [[0, 0.25, 0, 0.35], [0.25, 0.2, 0.1, 0.25], [-0.22, 0.18, -0.08, 0.26]]) {
    const b = new THREE.IcosahedronGeometry(s, 0); jitter(b, 0.05, Math.random);
    parts.push(colorize(b.translate(x, y, z), color));
  }
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); g.computeVertexNormals(); return g;
}

// Cheap far-away pine (2 cones).
export function farPineGeometry() {
  const parts = [colorize(new THREE.ConeGeometry(0.26, 0.6, 6).translate(0, 0.45, 0), 0x2e4b2a), colorize(new THREE.ConeGeometry(0.16, 0.45, 6).translate(0, 0.8, 0), 0x35532d)];
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); g.computeVertexNormals(); return g;
}

export const FLORA = {
  pine: { geo: () => pineGeometry(1), far: farPineGeometry, size: [11, 24] },
  oak: { geo: oakGeometry, far: oakGeometry, size: [8, 13] },
  dead: { geo: deadGeometry, far: deadGeometry, size: [5, 9] },
  willow: { geo: willowGeometry, far: willowGeometry, size: [7, 11] },
  cactus: { geo: cactusGeometry, far: cactusGeometry, size: [2.5, 5] },
  bush: { geo: () => bushGeometry(), far: () => bushGeometry(), size: [1.2, 2.4] },
  scrub: { geo: () => bushGeometry(0x7a6a3a), far: () => bushGeometry(0x7a6a3a), size: [0.8, 1.6] },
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
