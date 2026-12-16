import * as THREE from 'three';
import { mat } from './models.js';
import { Character, suit } from './character.js';
import { REAL } from '../config.js';
import { realAnimal } from './animals.js';

// Chunky animal + monster models with a tiny walk cycle.
// Every part is a faceted lump (a box pulled most of the way toward an egg shape, flat shaded) so
// animals read as low-poly models with planes that catch the light, not stacks of crates.
const lumpCache = new Map();
function lump(w, h, d) {
  const thin = Math.min(w, h, d) < 0.09;
  const key = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`;
  if (lumpCache.has(key)) return lumpCache.get(key);
  let g = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  const P = g.attributes.position, v = new THREE.Vector3(), k = thin ? 0.25 : 0.62;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const n = new THREE.Vector3(v.x / (w / 2), v.y / (h / 2), v.z / (d / 2));
    const len = n.length() || 1;
    // pull corners and edges in toward an ellipsoid; faces stay where they are
    const s = 1 + (1 / len - 1) * k;
    P.setXYZ(i, v.x * s * (1 + (v.y < 0 ? -0.04 : 0.02)), v.y * s, v.z * s);
  }
  g = g.toNonIndexed(); g.computeVertexNormals();
  lumpCache.set(key, g);
  return g;
}
const B = (g, w, h, d, c, p, opts) => { const m = new THREE.Mesh(lump(w, h, d), mat(c, opts)); m.position.set(...p); m.castShadow = true; g.add(m); return m; };

export function creatureModel(def) {
  const c = def.color;
  if (def.look === 'human' || def.look === 'knight') {
    const ch = new Character({ seed: def.name + Math.random(), shirt: c, pants: def.look === 'knight' ? 0x2a2220 : 0x3a3028, hair: 0x2a1a10, skin: def.look === 'knight' ? 0x3a3434 : 0xd8a882, hat: def.hat || 'none', hatColor: def.hatColor ?? 0x2a2420 });
    return { root: ch.root, character: ch, height: 2.1, speed: def.speed };
  }
  if (def.humanoid) {
    // Big folk (trolls, ogres, the yeti, the vine horror) are built on the same body as people, so their
    // shoulders, arms, hands and walk are real; only size, build, skin and what they wear change.
    const { wear, wearColor, ...L } = def.humanoid;
    const ch = new Character({ seed: def.name + Math.random(), body: 'man', hairOn: false, beard: false, hat: 'none', shirt: c, pants: c, boots: L.skin, ...L });
    if (wear) { const g = suit(wear, ['legs']); if (wearColor) g.legs.color = wearColor; ch.setGear(g); }
    return { root: ch.root, character: ch, height: 2.3 * (L.tall || 1), speed: def.speed };
  }
  if (def.look === 'brambling') {
    // Bramblings: short, wiry, green-skinned folk with big pointed ears. Our own little raiders.
    const big = def.boss ? 1.25 : 1;
    const ch = new Character({ seed: def.name + Math.random(), body: 'man', skin: def.skin ?? 0x6f9a3a, shirt: c, pants: 0x4a3a22, boots: 0x2a2018, hairOn: false, beard: false, hat: def.hat || 'none', hatColor: def.hatColor ?? 0x7a2a1a, ears: true, tall: 0.62 * big, build: 1.0 * big, headScale: 1.5 });
    return { root: ch.root, character: ch, height: 1.45 * big, speed: def.speed };
  }
  if (REAL) { const m = realAnimal(def); if (m) return m; }
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const legs = [];
  const quad = (len, wid, hgt, legH, head) => {
    const dark = new THREE.Color(c).multiplyScalar(0.78).getHex(), lite = new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.22).getHex();
    B(body, wid, hgt, len, c, [0, legH + hgt / 2, 0]);
    B(body, wid * 0.78, hgt * 0.5, len * 0.8, lite, [0, legH + hgt * 0.22, 0]);                      // paler belly
    B(body, wid * 0.86, hgt * 0.9, len * 0.42, dark, [0, legH + hgt * 0.58, -len * 0.3]);            // haunches
    const hy = legH + hgt * 0.78, hz = len / 2 + head[2] / 2 - 0.08;
    B(body, head[0] * 0.75, head[1] * 0.8, head[2] * 0.9, c, [0, legH + hgt * 0.68, len / 2 - 0.02]); // neck
    const h = B(body, head[0], head[1], head[2], c, [0, hy, hz]);
    B(body, head[0] * 0.62, head[1] * 0.55, head[2] * 0.6, lite, [0, hy - head[1] * 0.16, hz + head[2] * 0.55]); // muzzle
    B(body, head[0] * 0.3, head[1] * 0.18, head[2] * 0.12, 0x1c1614, [0, hy - head[1] * 0.1, hz + head[2] * 0.86]); // nose
    for (const sx of [-1, 1]) {
      B(body, head[0] * 0.14, head[1] * 0.16, head[2] * 0.1, 0x14100e, [sx * head[0] * 0.42, hy + head[1] * 0.12, hz + head[2] * 0.2]); // eye
      const ear = B(body, head[0] * 0.24, head[1] * 0.42, head[2] * 0.16, dark, [sx * head[0] * 0.36, hy + head[1] * 0.55, hz - head[2] * 0.25]); ear.rotation.z = -sx * 0.35;
    }
    const tail = B(body, wid * 0.16, wid * 0.16, len * 0.3, dark, [0, legH + hgt * 0.8, -len / 2 - len * 0.1]); tail.rotation.x = 0.6;
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const p = new THREE.Group(); p.position.set(sx * wid * 0.32, legH, sz * len * 0.36); body.add(p);
      B(p, wid * 0.3, legH * 0.6, wid * 0.34, c, [0, -legH * 0.3, 0]);
      B(p, wid * 0.2, legH * 0.5, wid * 0.2, dark, [0, -legH * 0.75, 0]);
      B(p, wid * 0.24, legH * 0.12, wid * 0.28, 0x2a2420, [0, -legH * 0.95, wid * 0.03]);
      legs.push(p);
    }
    return h;
  };
  let height = 1;
  switch (def.look) {
    case 'toad': { B(body, 0.6, 0.35, 0.6, c, [0, 0.2, 0]); for (const sx of [-1, 1]) B(body, 0.1, 0.1, 0.05, 0x1a1a1a, [sx * 0.15, 0.38, 0.28]); height = 0.5; break; }
    case 'hare': { quad(0.6, 0.35, 0.35, 0.18, [0.25, 0.25, 0.25]); for (const sx of [-1, 1]) B(body, 0.06, 0.3, 0.06, c, [sx * 0.07, 0.75, 0.38]); height = 0.8; break; }
    case 'boar': { const h = quad(1.3, 0.75, 0.7, 0.45, [0.5, 0.45, 0.45]); B(body, 0.05, 0.16, 0.05, 0xe8e0d0, [0.15, 0.75, 1.05]); B(body, 0.05, 0.16, 0.05, 0xe8e0d0, [-0.15, 0.75, 1.05]); void h; height = 1.3; break; }
    case 'wolf': { quad(1.4, 0.55, 0.55, 0.7, [0.42, 0.42, 0.55]); B(body, 0.12, 0.12, 0.7, c, [0, 1.1, -0.95]).rotation.x = -0.5; for (const sx of [-1, 1]) B(body, 0.1, 0.18, 0.06, c, [sx * 0.13, 1.45, 0.9]); height = 1.5; break; }
    case 'crab': {
      // Wide domed shell, eye stalks, two raised claws in front and three walking legs a side.
      const dark = new THREE.Color(c).multiplyScalar(0.7).getHex(), pale = new THREE.Color(c).lerp(new THREE.Color(0xf0d8b0), 0.55).getHex();
      B(body, 1.1, 0.3, 0.8, c, [0, 0.5, 0]); B(body, 0.8, 0.16, 0.56, c, [0, 0.72, -0.02]); B(body, 0.9, 0.12, 0.66, pale, [0, 0.33, 0]);
      for (const sx of [-1, 1]) {
        B(body, 0.05, 0.22, 0.05, dark, [sx * 0.2, 0.78, 0.36]); B(body, 0.1, 0.1, 0.1, 0x14100e, [sx * 0.2, 0.92, 0.36]);
        const arm = B(body, 0.14, 0.14, 0.5, dark, [sx * 0.62, 0.62, 0.5]); arm.rotation.set(-0.5, sx * 0.5, 0);
        B(body, 0.34, 0.3, 0.42, c, [sx * 0.78, 0.88, 0.82]); B(body, 0.12, 0.1, 0.3, pale, [sx * 0.78, 0.7, 0.98]);
        for (let i = 0; i < 3; i++) {
          const p = new THREE.Group(); p.position.set(sx * 0.52, 0.48, 0.12 - i * 0.24); body.add(p);
          const up = B(p, 0.4, 0.09, 0.09, dark, [sx * 0.18, 0.04, 0]); up.rotation.z = sx * 0.5;
          const lo = B(p, 0.09, 0.44, 0.09, dark, [sx * 0.38, -0.2, 0]); lo.rotation.z = sx * 0.2;
          legs.push(p);
        }
      }
      height = 1.0; break;
    }
    case 'troll': case 'golem': {
      const g = def.look === 'golem';
      B(body, 1.6, 1.8, 1.0, c, [0, 2.2, 0], g ? { rough: 1 } : {});
      B(body, 0.8, 0.7, 0.8, c, [0, 3.4, 0.2]);
      for (const sx of [-1, 1]) { B(body, 0.5, 1.6, 0.5, c, [sx * 1.1, 1.8, 0]); const p = new THREE.Group(); p.position.set(sx * 0.45, 1.3, 0); body.add(p); B(p, 0.55, 1.3, 0.55, c, [0, -0.65, 0]); legs.push(p); }
      B(body, 0.12, 0.12, 0.05, g ? 0x8af0ff : 0xff4a2a, [0.18, 3.5, 0.61], { emissive: 2 }); B(body, 0.12, 0.12, 0.05, g ? 0x8af0ff : 0xff4a2a, [-0.18, 3.5, 0.61], { emissive: 2 });
      height = 4; break;
    }
    case 'lurker': { quad(2.2, 1.0, 0.6, 0.4, [0.8, 0.4, 0.9]); B(body, 0.3, 0.2, 1.4, c, [0, 0.6, -1.6]); height = 1.4; break; }
    case 'scorpion': { B(body, 0.9, 0.4, 1.4, c, [0, 0.45, 0]); const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.7); body.add(tail); for (let i = 0; i < 4; i++) B(tail, 0.25, 0.25, 0.35, c, [0, i * 0.3, -i * 0.12]); B(tail, 0.12, 0.3, 0.12, 0x1a1a1a, [0, 1.3, 0.1]); for (const sx of [-1, 1]) { B(body, 0.25, 0.2, 0.6, c, [sx * 0.55, 0.5, 0.9]); for (let i = 0; i < 3; i++) B(body, 0.6, 0.07, 0.07, c, [sx * 0.6, 0.25, -0.4 + i * 0.35]); } height = 1.6; break; }
    case 'tyrant': {
      B(body, 2.2, 2.6, 1.4, c, [0, 3.2, 0], { metal: 0.5, rough: 0.5 });
      B(body, 1.0, 1.0, 1.0, c, [0, 5.0, 0.1]);
      for (let i = 0; i < 5; i++) B(body, 0.15, 0.6, 0.15, 0xff6a2a, [-0.4 + i * 0.2, 5.8, 0.1], { emissive: 2 });
      for (const sx of [-1, 1]) { B(body, 0.7, 2.4, 0.7, c, [sx * 1.5, 2.8, 0]); const p = new THREE.Group(); p.position.set(sx * 0.6, 1.9, 0); body.add(p); B(p, 0.8, 1.9, 0.8, c, [0, -0.95, 0]); legs.push(p); }
      B(body, 0.2, 3.5, 0.2, 0x2a2420, [1.6, 2.5, 0.8]); B(body, 0.5, 1.0, 0.1, 0xff5a2a, [1.6, 4.6, 0.8], { emissive: 1.5 });
      const l = new THREE.PointLight(0xff5a2a, 20, 25, 2); l.position.y = 5; root.add(l);
      height = 6.5; break;
    }
    case 'bird': {
      B(body, 0.45, 0.35, 0.6, c, [0, 0.45, 0]); B(body, 0.25, 0.25, 0.25, c, [0, 0.7, 0.32]); B(body, 0.08, 0.06, 0.14, 0xc8a040, [0, 0.68, 0.5]);
      B(body, 0.02, 0.08, 0.02, 0xc81a1a, [0, 0.86, 0.34]); B(body, 0.4, 0.06, 0.3, new THREE.Color(c).multiplyScalar(0.7).getHex(), [0, 0.55, -0.4]);
      for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.1, 0.3, 0); body.add(p); B(p, 0.04, 0.3, 0.04, 0xc8a040, [0, -0.15, 0]); legs.push(p); }
      height = 0.9; break;
    }
    case 'deer': case 'goat': {
      const deer = def.look === 'deer';
      quad(deer ? 1.3 : 1.0, deer ? 0.5 : 0.55, deer ? 0.6 : 0.6, deer ? 0.95 : 0.6, deer ? [0.3, 0.35, 0.5] : [0.32, 0.35, 0.45]);
      const top = (deer ? 0.95 + 0.6 : 0.6 + 0.6) + 0.15, front = deer ? 0.8 : 0.65;
      const horn = deer ? 0xd8c8a0 : 0x5a5048;
      for (const sx of [-1, 1]) {
        if (deer) { const a = B(body, 0.05, 0.55, 0.05, horn, [sx * 0.15, top + 0.25, front]); a.rotation.z = sx * 0.35; B(body, 0.04, 0.25, 0.04, horn, [sx * 0.3, top + 0.35, front + 0.08]).rotation.x = 0.5; }
        else { const h2 = B(body, 0.07, 0.35, 0.07, horn, [sx * 0.12, top + 0.1, front - 0.1]); h2.rotation.x = -0.6; }
      }
      B(body, 0.12, 0.12, 0.08, deer ? 0xf0e8d8 : c, [0, deer ? 1.4 : 1.1, -0.66]);
      height = deer ? 2.0 : 1.5; break;
    }
    case 'seal': {
      const b2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.0, 4, 8), mat(c)); b2.rotation.x = Math.PI / 2; b2.position.set(0, 0.35, 0); b2.castShadow = true; body.add(b2);
      B(body, 0.4, 0.35, 0.4, c, [0, 0.55, 0.75]); for (const sx of [-1, 1]) B(body, 0.07, 0.07, 0.03, 0x111111, [sx * 0.1, 0.62, 0.96]);
      for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.35, 0.2, 0.3); body.add(p); B(p, 0.3, 0.06, 0.2, c, [sx * 0.1, 0, 0]); legs.push(p); }
      B(body, 0.5, 0.05, 0.25, c, [0, 0.2, -0.85]);
      height = 1.0; break;
    }
    case 'bear': {
      quad(1.7, 1.0, 0.95, 0.65, [0.6, 0.55, 0.55]);
      for (const sx of [-1, 1]) B(body, 0.16, 0.16, 0.08, c, [sx * 0.22, 1.55, 1.12]);
      B(body, 0.25, 0.18, 0.2, 0x3a2414, [0, 1.15, 1.42]);
      height = 1.9; break;
    }
    case 'cat': {
      quad(1.2, 0.42, 0.42, 0.55, [0.36, 0.32, 0.34]);
      for (const sx of [-1, 1]) B(body, 0.08, 0.16, 0.05, c, [sx * 0.12, 1.12, 0.78]);
      const t = B(body, 0.08, 0.08, 0.9, c, [0, 0.95, -1.0]); t.rotation.x = -0.4;
      height = 1.2; break;
    }
    case 'beetle': {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, { metal: 0.4, rough: 0.35 })); sh.scale.set(1, 0.7, 1.3); sh.position.y = 0.35; sh.castShadow = true; body.add(sh);
      B(body, 0.5, 0.3, 0.35, 0x1a2a22, [0, 0.4, 0.95]); for (const sx of [-1, 1]) B(body, 0.06, 0.06, 0.5, 0x1a2a22, [sx * 0.2, 0.45, 1.3]).rotation.y = sx * 0.4;
      for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.6, 0.35, -0.4 + i * 0.4); body.add(p); B(p, 0.5, 0.06, 0.06, 0x1a2a22, [sx * 0.2, -0.15, 0]).rotation.z = sx * 0.5; legs.push(p); }
      for (let i = 0; i < 5; i++) B(body, 0.08, 0.25, 0.08, 0x6a8a3a, [0, 0.85, -0.6 + i * 0.3]);
      height = 1.1; break;
    }
    case 'wisp': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), mat(c, { emissive: 2.5 })); core.position.y = 1.4; body.add(core);
      const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.25, depthWrite: false })); halo.position.y = 1.4; body.add(halo);
      const l = new THREE.PointLight(c, 4, 8, 2); l.position.y = 1.4; root.add(l);
      root.userData.float = body;
      height = 1.9; break;
    }
    case 'dragon': {
      const dark = new THREE.Color(c).multiplyScalar(0.65).getHex();
      B(body, 1.3, 1.1, 2.6, c, [0, 1.6, 0], { rough: 0.6 });
      for (let i = 0; i < 6; i++) B(body, 0.12, 0.35, 0.25, dark, [0, 2.3, -1.0 + i * 0.4]);
      const neck = B(body, 0.55, 0.55, 1.3, c, [0, 2.3, 1.6]); neck.rotation.x = -0.6;
      B(body, 0.7, 0.55, 1.0, c, [0, 2.85, 2.35]); B(body, 0.5, 0.2, 0.5, dark, [0, 2.6, 2.9]);
      for (const sx of [-1, 1]) {
        B(body, 0.12, 0.12, 0.05, 0xffc040, [sx * 0.25, 3.0, 2.86], { emissive: 3 });
        const hrn = B(body, 0.1, 0.1, 0.6, 0xd8d0b0, [sx * 0.22, 3.2, 1.95]); hrn.rotation.x = 0.5;
        const w = new THREE.Group(); w.position.set(sx * 0.6, 2.2, 0.3); body.add(w);
        const wing = B(w, 2.6, 0.06, 1.8, dark, [sx * 1.3, 0, -0.3]); wing.material = mat(dark, { rough: 0.9 });
        B(w, 2.6, 0.12, 0.12, c, [sx * 1.3, 0.05, 0.6]);
        (root.userData.wings ||= []).push({ g: w, s: sx });
        const p = new THREE.Group(); p.position.set(sx * 0.5, 1.1, 0.8); body.add(p); B(p, 0.35, 1.1, 0.35, c, [0, -0.55, 0]); legs.push(p);
        const p2 = new THREE.Group(); p2.position.set(sx * 0.5, 1.1, -0.9); body.add(p2); B(p2, 0.4, 1.1, 0.45, c, [0, -0.55, 0]); legs.push(p2);
      }
      for (let i = 0; i < 4; i++) B(body, 0.45 - i * 0.09, 0.4 - i * 0.07, 0.8, c, [0, 1.5 - i * 0.12, -1.6 - i * 0.7]);
      if (def.boss || def.level > 80) { const l = new THREE.PointLight(0xff7a2a, 10, 18, 2); l.position.set(0, 3, 2.6); root.add(l); }
      height = 3.6; break;
    }
    default: B(body, 0.6, 0.6, 0.6, c, [0, 0.3, 0]);
  }
  if (def.scale) root.scale.setScalar(def.scale);
  return { root, body, legs, height: height * (def.scale || 1) };
}

export function animateCreature(model, state, t) {
  if (model.character) {
    model.character.state = state;
    model.character.moveSpeed = model.speed || 1.8;
    model.character.update(1 / 60);
    return;
  }
  const moving = state === 'walk';
  const root = model.root;
  if (root?.userData.wings) for (const w of root.userData.wings) w.g.rotation.z = w.s * (Math.sin(t * (moving || state === 'attack' ? 4 : 1.2)) * (moving || state === 'attack' ? 0.5 : 0.12) + 0.15);
  if (root?.userData.float && state !== 'dead') root.userData.float.position.y = Math.sin(t * 2.2) * 0.25;
  const gait = t * 9 * (model.pace || 1);
  model.legs?.forEach((l, i) => {
    const ph = gait + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0);
    l.rotation.x = moving ? Math.sin(ph) * 0.5 : 0;
    // The knee or hock folds while the leg swings forward, so feet lift instead of sliding.
    const k = model.knees?.[i]; if (k) k.rotation.x = moving ? Math.max(0, -Math.cos(ph)) * 0.9 * k.userData.fold : 0;
  });
  if (model.head) {
    // Standing animals look about and, if they are grazers, lower their heads to feed now and then.
    const s = model.seed || 0, g = Math.sin(t * 0.21 + s), down = model.graze && state === 'idle' ? Math.min(1, Math.max(0, (g - 0.2) * 4)) : 0;
    model.grazeK = (model.grazeK || 0) + (down - (model.grazeK || 0)) * 0.06;
    model.head.rotation.x = model.grazeK * model.graze + (moving ? Math.sin(gait * 2) * 0.035 : Math.sin(t * 0.9 + s) * 0.03) + (state === 'attack' ? Math.max(0, Math.sin(t * 6)) * 0.35 : 0);
    model.head.rotation.y = state === 'idle' ? Math.sin(t * 0.37 + s * 2) * 0.35 * (1 - model.grazeK) : 0;
  }
  if (model.tail) { const s = model.seed || 0; model.tail.rotation.y = Math.sin(t * (moving ? 5 : 2.2) + s) * (Math.sin(t * 0.5 + s) > 0.3 || moving ? 0.3 : 0.05); }
  if (model.body) {
    model.body.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.05 : 0;
    model.body.rotation.x = state === 'attack' ? Math.max(0, Math.sin(t * 6)) * -0.25 : 0;
    if (state === 'dead') { model.body.rotation.z = Math.PI / 2; model.body.position.y = 0.2; } else model.body.rotation.z = 0;
  }
}
