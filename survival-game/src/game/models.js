import * as THREE from 'three';
import { REAL } from '../config.js';
import { item } from '../data/items.js';
import { makePaintTexture } from '../world/textures.js';
import { styleOf, armourModel } from './armour.js';

const matCache = new Map();
export function mat(color, { metal = 0, rough = 0.75, emissive = 0, kind = '' } = {}) {
  const k = `${color}|${metal}|${rough}|${emissive}|${kind}`;
  if (!matCache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, flatShading: !REAL, emissive: emissive ? color : 0, emissiveIntensity: emissive });
    if (REAL && !metal && !emissive) grain(m, kind);
    matCache.set(k, m);
  }
  return matCache.get(k);
}

// Surface detail for plain-coloured props: wood gets grain running along it, stone and plaster get
// mottling, so nothing is a flat block of colour. Sampled in the model's own space so it stays put.
function grain(m, kind = '') {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.grainMap = { value: makePaintTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrainP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrainP = position;');
    const body = kind === 'roof' ? `
          // Rows of shingles: a dark line under each row, staggered joints, and no two shingles the same shade.
          float row = vGrainP.y * 3.4, ri = floor(row), rf = fract(row);
          float along = (vGrainP.x + vGrainP.z) * 2.6 + ri * 0.47, ci = floor(along), cf = fract(along);
          float tone = fract(sin(ri * 12.9898 + ci * 78.233) * 43758.5453);
          float edge = smoothstep(0.0, 0.16, rf) * smoothstep(0.0, 0.07, cf);
          diffuseColor.rgb *= (0.5 + 0.5 * edge) * (0.78 + 0.4 * tone) * (0.85 + 0.3 * mottle);`
      : kind === 'stone' ? `
          // Courses of cut stone with mortar lines and a different shade per block.
          float row = vGrainP.y * 2.4, ri = floor(row), rf = fract(row);
          float along = (vGrainP.x + vGrainP.z) * 1.5 + ri * 0.5, ci = floor(along), cf = fract(along);
          float tone = fract(sin(ri * 12.9898 + ci * 78.233) * 43758.5453);
          float mortar = smoothstep(0.0, 0.09, rf) * smoothstep(0.0, 0.05, cf);
          diffuseColor.rgb *= (0.55 + 0.45 * mortar) * (0.8 + 0.36 * tone) * (0.75 + 0.5 * mottle);`
      : `diffuseColor.rgb *= mix(0.8 + 0.4 * mottle, 0.66 + 0.68 * streak, wood);`;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrainP; uniform sampler2D grainMap;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 c = diffuseColor.rgb;
          float wood = smoothstep(0.03, 0.12, c.r - c.b) * step(c.g, c.r) * step(c.b, c.g);
          vec2 q = vGrainP.xy + vGrainP.z * vec2(0.71, 0.37);
          float streak = texture2D(grainMap, q * vec2(2.6, 0.22)).g;
          float mottle = texture2D(grainMap, q * 0.55).b * 0.6 + texture2D(grainMap, q * 0.13 + 0.3).b * 0.4;
          ${body}
        }`);
  };
  m.customProgramCacheKey = () => 'grain' + kind;
}
// Thin leaf-shaped blades (two triangles a side) fanned round a centre: cheap enough to plant by the hundred.
function fan(n, len, wid, tilt, spread = 0) {
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.2, t = tilt + (i % 3) * spread, c = Math.cos(a), sn = Math.sin(a);
    const pt = (r, side, lift) => [c * r * Math.cos(t) - sn * side, r * Math.sin(t) + lift, sn * r * Math.cos(t) + c * side];
    const A = pt(0.004, 0, 0), L = pt(len * 0.55, wid, -len * 0.06), R = pt(len * 0.55, -wid, -len * 0.06), T = pt(len, 0, 0);
    pos.push(...A, ...L, ...R, ...L, ...T, ...R, ...A, ...R, ...L, ...L, ...R, ...T);   // both faces
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // lit from above on both faces, like the grass
  const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return g;
}
// A flower head: a ring of petals tipped up around the centre. One piece, coloured by its material.
let _petals = null, _leaf = null;
export function petalsGeometry() { return (_petals ||= fan(6, 0.075, 0.022, 0.4)); }
// A leafy clump for crop rows and flower beds.
export function leafClumpGeometry() { return (_leaf ||= fan(7, 0.2, 0.04, 0.5, 0.3)); }
const M = (geo, color, opts, pos = [0, 0, 0], rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true;
  return m;
};
const WOOD = 0x6a4a2a;

// A tube through [x, y, z, r] points (hafts, picks, bow limbs, trouser legs).
function sweep(pts, seg = 6, up = [0, 0, 1]) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const n = Math.max(2, (pts.length - 1) * 4), g = new THREE.TubeGeometry(curve, n, 1, seg, false), P = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), r = pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (f - k);
    curve.getPoint(t, c);
    for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; v.fromBufferAttribute(P, q).sub(c).multiplyScalar(r).add(c); P.setXYZ(q, v.x, v.y, v.z); }
  }
  void up; g.computeVertexNormals();
  return g;
}
// A wooden handle from y0 upward: slightly oval, swelling to a knob at the butt.
function haft(len, r, y0, color, knob = false) {
  const geo = sweep([[0, y0, 0, r * (knob ? 1.25 : 1)], [0, y0 + len * 0.12, 0, r * 0.95], [0, y0 + len * 0.6, 0, r], [0, y0 + len, 0, r * 0.92]], 7); geo.scale(0.85, 1, 1.15);
  return M(geo, color);
}
// A double-edged blade with a centre ridge, drawn to a point. Width lies along z, like every tool here.
function bladeGeometry(len, wid, thick, tip) {
  const w = wid / 2, t = thick / 2, y1 = len - tip, w1 = w * 0.82;
  const ring = (y, ww) => [[0, y, ww], [t, y, 0], [0, y, -ww], [-t, y, 0]];
  const A = ring(0, w), Bq = ring(y1, w1), T = [0, len, 0], pos = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; pos.push(...A[i], ...A[j], ...Bq[j], ...A[i], ...Bq[j], ...Bq[i], ...Bq[i], ...Bq[j], ...T, ...A[j], ...A[i], 0, 0, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
// Grip, crossguard and pommel for a blade that starts at the top of the grip.
function hilt(grip, guard, r) {
  const gd = sweep([[0, grip - 0.012, -guard / 2, r * 0.55], [0, grip - 0.004, 0, r * 0.9], [0, grip - 0.012, guard / 2, r * 0.55]], 6);
  return [M(new THREE.CylinderGeometry(r * 0.85, r, grip, 8), 0x3a2a1a, {}, [0, grip / 2 - 0.03, 0]), M(gd, 0x6a5a40, metal, [0, -0.015, 0]), M(new THREE.SphereGeometry(r * 1.45, 8, 6), 0x6a5a40, metal, [0, -0.035, 0])];
}
// Thin a shape along one axis toward its far end (an axe head narrowing to its edge).
function taper(g, axis, from, to, k0, k1) {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const a = axis === 'z' ? P.getZ(i) : P.getY(i), t = Math.min(1, Math.max(0, (a - from) / (to - from))); P.setX(i, P.getX(i) * (k0 + (k1 - k0) * t)); }
  g.computeVertexNormals(); return g;
}
// Knotted mesh for nets: cords with clear gaps between them.
let _netTex = null;
function netMaterial(color) {
  if (!_netTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    x.clearRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke();
    _netTex = new THREE.CanvasTexture(cv); _netTex.wrapS = _netTex.wrapT = THREE.RepeatWrapping; _netTex.repeat.set(14, 6); _netTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ color, map: _netTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
}
const metal = { metal: 0.6, rough: 0.35 };

// Build a small chunky 3D model for an item. Tools are built pointing up (+Y) from the grip.
export function itemModel(id) {
  const it = item(id); const c = it.color; const g = new THREE.Group();
  // Armour is pictured as the very parts you wear, so every set looks like itself in the pack.
  const style = REAL && ['head', 'body', 'legs', 'shield'].includes(it.equip?.slot) && styleOf(id);
  if (style) {
    const m = armourModel(style, it.equip.slot, c);
    if (m.children.length) {
      if (it.equip.slot === 'shield') m.rotation.y = -Math.PI / 2;
      m.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(m), ctr = bb.getCenter(new THREE.Vector3());
      m.position.set(-ctr.x, -ctr.y, -ctr.z); g.add(m);
      return g;
    }
  }
  switch (it.shape) {
    case 'axe': {
      // A felling axe at true size: a slim curved haft and a wedge head that thins to the cutting edge.
      const sh = new THREE.Shape(); sh.moveTo(-0.028, 0.034); sh.lineTo(0.03, 0.038); sh.lineTo(0.1, 0.062); sh.lineTo(0.135, 0.04); sh.lineTo(0.15, 0); sh.lineTo(0.142, -0.05); sh.lineTo(0.115, -0.092); sh.lineTo(0.035, -0.04); sh.lineTo(-0.028, -0.034); sh.closePath();
      const head = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); head.translate(0, 0, -0.02); head.rotateY(-Math.PI / 2);
      taper(head, 'z', -0.028, 0.15, 1, 0.06);
      g.add(haft(0.72, 0.017, -0.12, WOOD, true), M(head, c, metal, [0, 0.55, 0]), M(new THREE.BoxGeometry(0.046, 0.085, 0.05), c, metal, [0, 0.55, 0]));
      break;
    }
    case 'pickaxe': {
      // A long haft through a square eye, with two slim picks that curve down to their points.
      g.add(haft(0.8, 0.018, -0.12, WOOD, true), M(new THREE.BoxGeometry(0.05, 0.07, 0.07), c, metal, [0, 0.63, 0]));
      for (const sd of [-1, 1]) g.add(M(sweep([[0, 0.63, sd * 0.03, 0.024], [0, 0.64, sd * 0.14, 0.02], [0, 0.615, sd * 0.24, 0.014], [0, 0.56, sd * 0.31, 0.003]], 6), c, metal));
      break;
    }
    case 'sword': g.add(...hilt(0.11, 0.2, 0.017), M(bladeGeometry(0.78, 0.048, 0.009, 0.1), c, metal, [0, 0.085, 0])); break;
    case 'greatsword': g.add(...hilt(0.24, 0.3, 0.02), M(bladeGeometry(1.08, 0.066, 0.011, 0.14), c, metal, [0, 0.21, 0])); break;
    case 'dagger': g.add(...hilt(0.09, 0.1, 0.014), M(bladeGeometry(0.26, 0.036, 0.007, 0.07), c, metal, [0, 0.07, 0])); break;
    case 'knife': {
      // A single-edged work knife: straight back, belly sweeping up to the point.
      const sh = new THREE.Shape(); sh.moveTo(-0.012, 0); sh.lineTo(-0.012, 0.15); sh.lineTo(0.0, 0.17); sh.lineTo(0.014, 0.12); sh.lineTo(0.016, 0); sh.closePath();
      const bl = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }); bl.translate(0, 0, -0.002); bl.rotateY(-Math.PI / 2);
      g.add(haft(0.1, 0.012, -0.05, 0x4a3220), M(bl, c, metal, [0, 0.05, 0])); break;
    }
    case 'hammer': {
      const hd = new THREE.BoxGeometry(0.045, 0.05, 0.12); taper(hd, 'z', 0, 0.06, 1, 0.55);
      g.add(haft(0.36, 0.014, -0.1, WOOD, true), M(hd, c, metal, [0, 0.25, 0]), M(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), c, metal, [0, 0.25, -0.065], [Math.PI / 2, 0, 0])); break;
    }
    case 'rod': {
      // A whippy rod with a cork grip, a reel, line rings and the line itself.
      g.add(M(sweep([[0, -0.12, 0, 0.012], [0, 0.5, 0, 0.009], [0, 1.1, 0.03, 0.006], [0, 1.55, 0.1, 0.003]], 6), c), M(new THREE.CylinderGeometry(0.017, 0.018, 0.24, 8), 0xb89468, {}, [0, 0, 0]));
      g.add(M(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 10), 0x55504a, metal, [0.026, 0.17, 0], [0, 0, Math.PI / 2]));
      for (const [y, z] of [[0.6, 0.003], [1.0, 0.022], [1.35, 0.062]]) g.add(M(new THREE.TorusGeometry(0.012, 0.0025, 4, 8), 0x55504a, metal, [0, y, z + 0.016], [Math.PI / 2, 0, 0]));
      g.add(M(sweep([[0, 1.55, 0.1, 0.0015], [0, 1.2, 0.2, 0.0015], [0, 0.95, 0.24, 0.0015]], 4), 0xe8e4d8), M(new THREE.SphereGeometry(0.014, 6, 5), 0xc83a2a, {}, [0, 0.95, 0.24]));
      break;
    }
    case 'harpoon': {
      g.add(haft(1.35, 0.013, -0.3, WOOD), M(bladeGeometry(0.2, 0.034, 0.008, 0.12), c, metal, [0, 1.05, 0]));
      for (const sd of [-1, 1]) g.add(M(sweep([[0, 1.14, sd * 0.012, 0.006], [0, 1.09, sd * 0.034, 0.005], [0, 1.05, sd * 0.045, 0.001]], 5), c, metal));
      g.add(M(new THREE.CylinderGeometry(0.016, 0.016, 0.08, 8), 0x8a7a5a, {}, [0, 1.0, 0])); break;
    }
    case 'net': {
      // A landing net: wooden handle, a bent-wood hoop and a deep knotted bag hanging from it.
      // The handle is long enough to reach the water from the bank.
      g.add(haft(1.4, 0.015, -0.12, WOOD), M(new THREE.TorusGeometry(0.19, 0.011, 6, 22), 0x7a5a36, {}, [0, 1.46, 0]));
      const bag = new THREE.SphereGeometry(0.185, 14, 9, 0, Math.PI); bag.scale(1, 1, 1.7); bag.rotateY(Math.PI);
      const bm = new THREE.Mesh(bag, netMaterial(c)); bm.position.set(0, 1.46, 0); g.add(bm);
      break;
    }
    case 'staff': {
      // A gnarled walking staff whose forked head grips a glowing stone.
      g.add(M(sweep([[0, -0.3, 0, 0.02], [0.006, 0.3, 0, 0.019], [-0.008, 0.9, 0.004, 0.017], [0, 1.3, 0, 0.018], [0, 1.36, 0, 0.02]], 7), c));
      for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(M(sweep([[0, 1.34, 0, 0.012], [Math.cos(a) * 0.05, 1.4, Math.sin(a) * 0.05, 0.009], [Math.cos(a) * 0.045, 1.47, Math.sin(a) * 0.045, 0.006], [Math.cos(a) * 0.018, 1.51, Math.sin(a) * 0.018, 0.002]], 5), c)); }
      g.add(M(new THREE.OctahedronGeometry(0.04, 1), 0x9ad8e8, { emissive: 0.9 }, [0, 1.44, 0])); break;
    }
    case 'bow': {
      // A recurve bow: limbs that sweep back and flick forward at the tips, a wrapped grip and a taut string.
      const pts = [[0.09, -0.6, 0, 0.006], [0.02, -0.52, 0, 0.009], [-0.03, -0.3, 0, 0.012], [0, 0, 0, 0.015], [-0.03, 0.3, 0, 0.012], [0.02, 0.52, 0, 0.009], [0.09, 0.6, 0, 0.006]];
      const bw = new THREE.Group(); bw.add(M(sweep(pts, 6, [0, 0, 1]), c), M(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), 0x4a3220), M(new THREE.CylinderGeometry(0.002, 0.002, 1.19, 4), 0xe8e0c8, {}, [0.085, 0, 0]));
      bw.rotation.z = Math.PI / 2; bw.position.set(-0.45, 0.35 + 0.55, 0); bw.rotation.z = 0; bw.position.set(0, 0.35, 0); g.add(bw); break;
    }
    case 'shield': {
      // A round shield: domed boards, an iron rim and a centre boss.
      const face = new THREE.SphereGeometry(0.62, 18, 5, 0, Math.PI * 2, 0, 0.5); face.translate(0, -0.545, 0); face.rotateX(Math.PI / 2);
      g.add(M(face, c, metal), M(new THREE.TorusGeometry(0.297, 0.014, 6, 24), 0x6a655e, metal, [0, 0, 0.0]), M(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a857c, metal, [0, 0, 0.07], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 6; i++) g.add(M(new THREE.SphereGeometry(0.012, 5, 4), 0x8a857c, metal, [Math.cos(i * 1.047) * 0.24, Math.sin(i * 1.047) * 0.24, 0.045]));
      break;
    }
    case 'helm': {
      // A rounded skull cap with a brow band, a nose guard and cheek plates.
      const dome = new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); dome.scale(1, 1.08, 1.12);
      g.add(M(dome, c, metal, [0, 0.1, 0]), M(new THREE.TorusGeometry(0.15, 0.012, 5, 20), c, metal, [0, 0.085, 0], [Math.PI / 2, 0, 0]).translateZ(0));
      g.children[1].scale.set(1, 1.12, 1);
      g.add(M(new THREE.BoxGeometry(0.022, 0.12, 0.012), c, metal, [0, 0.03, 0.166]));
      for (const sd of [-1, 1]) g.add(M(new THREE.BoxGeometry(0.012, 0.1, 0.09), c, metal, [sd * 0.148, 0.035, 0.03]));
      g.add(M(new THREE.ConeGeometry(0.02, 0.05, 6), c, metal, [0, 0.275, 0])); break;
    }
    case 'body': {
      // A shaped cuirass: full chest, drawn-in waist, a skirt of plate and rounded shoulder guards.
      const torso = new THREE.LatheGeometry([[0.001, -0.36], [0.2, -0.36], [0.19, -0.26], [0.16, -0.12], [0.2, 0.06], [0.215, 0.2], [0.17, 0.31], [0.09, 0.36], [0.001, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)), 16); torso.scale(1.15, 1, 0.72);
      g.add(M(torso, c, metal), M(new THREE.TorusGeometry(0.165, 0.014, 5, 18), 0x4a3a2a, {}, [0, -0.12, 0], [Math.PI / 2, 0, 0]));
      g.children[1].scale.set(1.15, 0.72, 1);
      for (const sd of [-1, 1]) { const sp = new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); sp.scale(1.15, 0.8, 1); g.add(M(sp, c, metal, [sd * 0.27, 0.24, 0], [0, 0, -sd * 0.5])); }
      g.add(M(new THREE.BoxGeometry(0.012, 0.42, 0.01), c, metal, [0, 0.1, 0.157])); break;
    }
    case 'legs': {
      for (const sd of [-1, 1]) {
        g.add(M(sweep([[sd * 0.1, 0.36, 0, 0.1], [sd * 0.11, 0.1, 0.005, 0.085], [sd * 0.11, -0.04, 0.012, 0.07], [sd * 0.11, -0.2, 0, 0.065], [sd * 0.11, -0.42, 0, 0.05]], 10), c, metal));
        const knee = new THREE.SphereGeometry(0.06, 8, 6); knee.scale(1, 1.1, 0.8); g.add(M(knee, c, metal, [sd * 0.11, -0.04, 0.045]));
      }
      g.add(M(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), 0x4a3a2a, {}, [0, 0.38, 0])); g.children[g.children.length - 1].scale.set(1, 1, 0.65); break;
    }
    case 'boots': for (const sd of [-1, 1]) {
      const foot = new THREE.SphereGeometry(0.06, 9, 6); foot.scale(0.85, 0.62, 1.9);
      g.add(M(sweep([[sd * 0.1, 0.2, 0, 0.062], [sd * 0.1, 0.05, 0, 0.052], [sd * 0.1, -0.06, 0.005, 0.05]], 9), c), M(foot, c, {}, [sd * 0.1, -0.075, 0.055]), M(new THREE.BoxGeometry(0.1, 0.018, 0.22), 0x2a2018, {}, [sd * 0.1, -0.115, 0.05]), M(new THREE.TorusGeometry(0.062, 0.01, 4, 12), 0x3a2a1a, {}, [sd * 0.1, 0.2, 0], [Math.PI / 2, 0, 0]));
    } break;
    case 'gloves': for (const sd of [-1, 1]) {
      const palm = new THREE.SphereGeometry(0.055, 9, 6); palm.scale(1, 1.25, 0.5);
      g.add(M(sweep([[sd * 0.1, -0.16, 0, 0.05, ], [sd * 0.1, -0.05, 0, 0.04]], 9), c), M(palm, c, {}, [sd * 0.1, 0.02, 0]));
      for (let i = 0; i < 4; i++) g.add(M(sweep([[sd * 0.1 + (i - 1.5) * 0.024, 0.06, 0, 0.012], [sd * 0.1 + (i - 1.5) * 0.027, 0.13 - Math.abs(i - 1.5) * 0.012, 0, 0.009]], 5), c));
      g.add(M(sweep([[sd * (0.1 + 0.045), 0, 0, 0.013], [sd * (0.1 + 0.085), 0.05, 0, 0.009]], 5), c));
    } break;
    case 'logs': for (const [x, y] of [[-0.14, 0], [0.14, 0], [0, 0.22]]) g.add(M(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 8), c, {}, [x, y, 0], [Math.PI / 2, 0, 0.2]), M(new THREE.CylinderGeometry(0.1, 0.1, 0.71, 8), 0xd8b880, {}, [x, y, 0], [Math.PI / 2, 0, 0.2])); break;
    case 'fish': {
      const b = new THREE.SphereGeometry(0.3, 8, 6); b.scale(1.5, 0.6, 0.35);
      g.add(M(b, c, { rough: 0.4 }), M(new THREE.ConeGeometry(0.16, 0.24, 4), c, { rough: 0.4 }, [-0.52, 0, 0], [0, 0, Math.PI / 2]));
      g.add(M(new THREE.BoxGeometry(0.05, 0.05, 0.12), 0x111111, {}, [0.3, 0.05, 0])); break;
    }
    case 'ore': { const r = new THREE.DodecahedronGeometry(0.3, 0); g.add(M(r, 0x6a6460)); for (const [x, y, z] of [[0.12, 0.15, 0.18], [-0.15, 0.05, 0.2], [0.05, -0.1, 0.24]]) g.add(M(new THREE.OctahedronGeometry(0.08), c, { metal: 0.3, rough: 0.4 }, [x, y, z])); break; }
    case 'bar': { const s = new THREE.CylinderGeometry(0.22, 0.3, 0.18, 4); s.rotateY(Math.PI / 4); s.scale(1.6, 1, 0.8); g.add(M(s, c, metal)); break; }
    case 'gem': g.add(M(new THREE.OctahedronGeometry(0.25, 0), c, { metal: 0.1, rough: 0.15 })); break;
    case 'ring': g.add(M(new THREE.TorusGeometry(0.2, 0.05, 6, 14), 0xe0c050, metal), M(new THREE.OctahedronGeometry(0.08), c, { rough: 0.2 }, [0, 0.24, 0])); break;
    case 'coins': for (let i = 0; i < 4; i++) g.add(M(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10), c, metal, [(i % 2) * 0.12 - 0.06, i * 0.06, (i % 3) * 0.05])); break;
    case 'bones': g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), c, {}, [0, 0, 0], [0, 0, 1.2]), M(new THREE.SphereGeometry(0.09, 6, 4), c, {}, [0.27, 0.12, 0]), M(new THREE.SphereGeometry(0.09, 6, 4), c, {}, [-0.27, -0.12, 0])); break;
    case 'meat': { const b = new THREE.SphereGeometry(0.28, 7, 5); b.scale(1.2, 0.7, 0.8); g.add(M(b, c), M(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 5), 0xe8e0d0, {}, [0.35, 0, 0], [0, 0, Math.PI / 2])); break; }
    case 'bread': { const b = new THREE.SphereGeometry(0.3, 8, 6); b.scale(1.4, 0.6, 0.8); g.add(M(b, c)); break; }
    case 'pie': g.add(M(new THREE.CylinderGeometry(0.34, 0.28, 0.14, 10), 0xc89a5a), M(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 10), c, {}, [0, 0.07, 0])); break;
    case 'bowl': g.add(M(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x8a6a4a), M(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 10), c, {}, [0, -0.02, 0])); break;
    case 'jug': g.add(M(new THREE.CylinderGeometry(0.16, 0.24, 0.45, 8), c, { rough: 0.4 }), M(new THREE.CylinderGeometry(0.1, 0.14, 0.12, 8), c, { rough: 0.4 }, [0, 0.28, 0])); break;
    case 'sack': g.add(M(new THREE.SphereGeometry(0.3, 7, 6), c), M(new THREE.CylinderGeometry(0.06, 0.12, 0.14, 6), c, {}, [0, 0.32, 0])); break;
    case 'hide': g.add(M(new THREE.BoxGeometry(0.7, 0.04, 0.5), c)); break;
    case 'paper': g.add(M(new THREE.BoxGeometry(0.5, 0.02, 0.62), c), M(new THREE.CylinderGeometry(0.05, 0.05, 0.52, 6), c, {}, [0, 0.03, 0.3], [0, 0, Math.PI / 2])); break;
    case 'key': g.add(M(new THREE.TorusGeometry(0.1, 0.03, 4, 8), c, metal, [0, 0.25, 0]), M(new THREE.BoxGeometry(0.04, 0.4, 0.04), c, metal), M(new THREE.BoxGeometry(0.12, 0.04, 0.04), c, metal, [0.06, -0.15, 0])); break;
    case 'rope': g.add(M(new THREE.TorusGeometry(0.22, 0.05, 5, 14), c), M(new THREE.TorusGeometry(0.16, 0.05, 5, 14), c, {}, [0, 0.06, 0])); break;
    case 'arrows': for (let i = 0; i < 3; i++) {
      const ar = new THREE.Group(); ar.position.set(i * 0.07 - 0.07, 0, 0); ar.rotation.z = 0.5 + (i - 1) * 0.06;
      ar.add(M(new THREE.CylinderGeometry(0.006, 0.006, 0.72, 5), 0xb09468), M(bladeGeometry(0.07, 0.026, 0.006, 0.05), c, metal, [0, 0.36, 0]));
      for (let k = 0; k < 3; k++) ar.add(M(new THREE.BoxGeometry(0.002, 0.11, 0.022), 0xe8e4dc, {}, [Math.sin(k * 2.094) * 0.012, -0.28, Math.cos(k * 2.094) * 0.012], [0, k * 2.094, 0]));
      g.add(ar);
    } break;
    case 'box': g.add(M(new THREE.BoxGeometry(0.4, 0.22, 0.3), c), M(new THREE.BoxGeometry(0.12, 0.05, 0.1), 0x999999, metal, [0, 0.13, 0])); break;
    default: g.add(M(new THREE.SphereGeometry(0.14, 6, 5), c));
  }
  return g;
}

// Pack icons: render each model once to a small image.
const iconCache = new Map();
let iconRig = null;
export function itemIcon(renderer, id) {
  if (iconCache.has(id)) return iconCache.get(id);
  if (!iconRig) {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
    const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 3, 4); scene.add(d);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    const rt = new THREE.WebGLRenderTarget(96, 96, { samples: 4 });
    iconRig = { scene, cam, rt, buf: new Uint8Array(96 * 96 * 4) };
  }
  const { scene, cam, rt, buf } = iconRig;
  let m = itemModel(id);
  const it = item(id);
  if (['axe', 'pickaxe', 'sword', 'greatsword', 'dagger', 'knife', 'hammer'].includes(it.shape)) {
    // These are thin and made edge-on: turn the blade to face you and fatten it so it reads at pack size.
    m.rotation.y = -Math.PI / 2; m.scale.set(1, 1, it.shape === 'pickaxe' || it.shape === 'axe' || it.shape === 'hammer' ? 1 : 1.5);
    const wrap = new THREE.Group(); wrap.add(m); wrap.rotation.z = -0.75; m = wrap;
  } else if (['rod', 'harpoon', 'net', 'bow', 'arrows', 'staff'].includes(it.shape)) { m.scale.set(1.7, 1, 1.7); const wrap = new THREE.Group(); wrap.add(m); wrap.rotation.z = -0.75; m = wrap; }
  else if (['fish', 'logs', 'bar', 'meat', 'bread', 'paper', 'hide'].includes(it.shape)) m.rotation.set(0.5, -0.5, 0);
  else m.rotation.set(0.3, -0.4, 0);
  scene.add(m);
  const box = new THREE.Box3().setFromObject(m);
  const size = box.getSize(new THREE.Vector3()).length();
  const ctr = box.getCenter(new THREE.Vector3());
  cam.position.set(ctr.x, ctr.y, ctr.z + size * 1.9);
  cam.lookAt(ctr);
  const prevTarget = renderer.getRenderTarget();
  const prevTone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, 96, 96, buf);
  renderer.setRenderTarget(prevTarget);
  renderer.toneMapping = prevTone;
  scene.remove(m);
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(96, 96);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const s = ((95 - y) * 96 + x) * 4, t = (y * 96 + x) * 4;
    // linear -> sRGB-ish
    for (let k = 0; k < 3; k++) img.data[t + k] = Math.round(255 * Math.pow(buf[s + k] / 255, 1 / 2.2));
    img.data[t + 3] = buf[s + 3];
  }
  // A dark edge around each picture, so pale and thin things stand out on the pack.
  const al = (x, y) => (x < 0 || y < 0 || x > 95 || y > 95 ? 0 : buf[((95 - y) * 96 + x) * 4 + 3]);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    if (al(x, y) > 90) continue;
    let near = 0; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (al(x + dx, y + dy) > 140) { near = 1; break; }
    if (near) { const t = (y * 96 + x) * 4; img.data[t] = 26; img.data[t + 1] = 22; img.data[t + 2] = 18; img.data[t + 3] = 235; }
  }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL();
  iconCache.set(id, url);
  return url;
}
