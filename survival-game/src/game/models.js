import * as THREE from 'three';
import { REAL } from '../config.js';
import { item } from '../data/items.js';
import { makePaintTexture } from '../world/textures.js';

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
const M = (geo, color, opts, pos = [0, 0, 0], rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true;
  return m;
};
const WOOD = 0x6a4a2a;
const metal = { metal: 0.6, rough: 0.35 };

// Build a small chunky 3D model for an item. Tools are built pointing up (+Y) from the grip.
export function itemModel(id) {
  const it = item(id); const c = it.color; const g = new THREE.Group();
  switch (it.shape) {
    case 'axe': {
      // A bearded head that flares to the cutting edge, on a shaped haft.
      const sh = new THREE.Shape(); sh.moveTo(-0.05, 0.07); sh.lineTo(0.1, 0.09); sh.lineTo(0.3, 0.2); sh.lineTo(0.34, 0); sh.lineTo(0.3, -0.24); sh.lineTo(0.1, -0.08); sh.lineTo(-0.05, -0.07); sh.closePath();
      const head = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }); head.translate(0, 0, -0.03); head.rotateY(-Math.PI / 2);
      g.add(M(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), WOOD, {}, [0, 0.36, 0]), M(head, c, metal, [0, 0.72, 0]), M(new THREE.BoxGeometry(0.075, 0.035, 0.06), 0xe8e4dc, metal, [0, 0.7, 0.325]));
      break;
    }
    case 'pickaxe': {
      // Two curved picks meeting at a collar.
      g.add(M(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), WOOD, {}, [0, 0.36, 0]), M(new THREE.BoxGeometry(0.1, 0.12, 0.14), c, metal, [0, 0.78, 0]));
      for (const sd of [-1, 1]) g.add(M(new THREE.ConeGeometry(0.055, 0.4, 4), c, metal, [0, 0.75, sd * 0.24], [sd * (Math.PI / 2 + 0.28), 0, 0]));
      break;
    }
    case 'sword': g.add(M(new THREE.BoxGeometry(0.06, 0.18, 0.06), 0x3a2a1a, {}, [0, 0.05, 0]), M(new THREE.BoxGeometry(0.06, 0.06, 0.28), 0x5a4a3a, metal, [0, 0.16, 0]), M(new THREE.BoxGeometry(0.03, 0.85, 0.11), c, metal, [0, 0.62, 0])); break;
    case 'greatsword': g.add(M(new THREE.BoxGeometry(0.07, 0.32, 0.07), 0x3a2a1a, {}, [0, 0.1, 0]), M(new THREE.BoxGeometry(0.07, 0.07, 0.4), 0x5a4a3a, metal, [0, 0.28, 0]), M(new THREE.BoxGeometry(0.04, 1.3, 0.16), c, metal, [0, 0.95, 0])); break;
    case 'dagger': g.add(M(new THREE.BoxGeometry(0.05, 0.14, 0.05), 0x3a2a1a, {}, [0, 0.04, 0]), M(new THREE.BoxGeometry(0.03, 0.4, 0.09), c, metal, [0, 0.32, 0])); break;
    case 'knife': g.add(M(new THREE.BoxGeometry(0.05, 0.14, 0.05), 0x3a2a1a, {}, [0, 0.04, 0]), M(new THREE.BoxGeometry(0.02, 0.22, 0.06), c, metal, [0, 0.22, 0])); break;
    case 'hammer': g.add(M(new THREE.BoxGeometry(0.06, 0.5, 0.06), WOOD, {}, [0, 0.2, 0]), M(new THREE.BoxGeometry(0.14, 0.14, 0.26), c, metal, [0, 0.46, 0])); break;
    case 'rod': g.add(M(new THREE.CylinderGeometry(0.015, 0.03, 1.6, 5), c, {}, [0, 0.75, 0]), M(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8), 0x444444, metal, [0.05, 0.2, 0], [0, 0, Math.PI / 2])); break;
    case 'harpoon': g.add(M(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 5), WOOD, {}, [0, 0.55, 0]), M(new THREE.ConeGeometry(0.06, 0.25, 4), c, metal, [0, 1.3, 0])); break;
    case 'net': g.add(M(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 5), WOOD, {}, [0, 0.3, 0]), M(new THREE.TorusGeometry(0.2, 0.02, 4, 10), c, {}, [0, 0.85, 0], [Math.PI / 2, 0, 0])); break;
    case 'staff': g.add(M(new THREE.CylinderGeometry(0.035, 0.045, 1.7, 6), c, {}, [0, 0.55, 0]), M(new THREE.OctahedronGeometry(0.11), 0x9ad8e8, { emissive: 0.8 }, [0, 1.48, 0])); break;
    case 'bow': {
      const curve = new THREE.TorusGeometry(0.55, 0.03, 4, 12, Math.PI * 0.8); curve.rotateZ(Math.PI * 0.1);
      g.add(M(curve, c, {}, [-0.45, 0.35, 0])); g.add(M(new THREE.BoxGeometry(0.01, 0.95, 0.01), 0xe8e0c8, {}, [0.0, 0.35, 0])); break;
    }
    case 'shield': g.add(M(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 10), c, metal, [0, 0, 0], [Math.PI / 2, 0, 0]), M(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8), 0x5a4a3a, metal, [0, 0, 0.03], [Math.PI / 2, 0, 0])); break;
    case 'helm': g.add(M(new THREE.CylinderGeometry(0.26, 0.28, 0.26, 8), c, metal, [0, 0.13, 0]), M(new THREE.BoxGeometry(0.06, 0.1, 0.3), c, metal, [0, 0.3, 0])); break;
    case 'body': g.add(M(new THREE.BoxGeometry(0.66, 0.72, 0.4), c, metal), M(new THREE.BoxGeometry(0.24, 0.2, 0.42), c, metal, [-0.42, 0.26, 0]), M(new THREE.BoxGeometry(0.24, 0.2, 0.42), c, metal, [0.42, 0.26, 0])); break;
    case 'legs': g.add(M(new THREE.BoxGeometry(0.26, 0.8, 0.28), c, metal, [-0.16, 0, 0]), M(new THREE.BoxGeometry(0.26, 0.8, 0.28), c, metal, [0.16, 0, 0]), M(new THREE.BoxGeometry(0.6, 0.16, 0.3), c, metal, [0, 0.36, 0])); break;
    case 'boots': g.add(M(new THREE.BoxGeometry(0.22, 0.2, 0.36), c, {}, [-0.15, 0, 0.05]), M(new THREE.BoxGeometry(0.22, 0.2, 0.36), c, {}, [0.15, 0, 0.05])); break;
    case 'gloves': g.add(M(new THREE.BoxGeometry(0.2, 0.26, 0.12), c, {}, [-0.14, 0, 0]), M(new THREE.BoxGeometry(0.2, 0.26, 0.12), c, {}, [0.14, 0, 0])); break;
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
    case 'arrows': for (let i = 0; i < 3; i++) g.add(M(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 4), 0xa08060, {}, [i * 0.08 - 0.08, 0, 0], [0, 0, 0.5]), M(new THREE.ConeGeometry(0.035, 0.1, 4), c, metal, [i * 0.08 - 0.08 - 0.19, 0.35, 0], [0, 0, 0.5])); break;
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
    m.rotation.y = -Math.PI / 2; m.scale.set(1, 1, it.shape === 'pickaxe' ? 1.25 : 1.9);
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
