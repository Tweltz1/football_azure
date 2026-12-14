import * as THREE from 'three';
import { mat } from './models.js';
import { Character } from './character.js';

// Chunky animal + monster models with a tiny walk cycle.
const B = (g, w, h, d, c, p, opts) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, opts)); m.position.set(...p); m.castShadow = true; g.add(m); return m; };

export function creatureModel(def) {
  const c = def.color;
  if (def.look === 'human' || def.look === 'knight') {
    const ch = new Character({ seed: def.name + Math.random(), shirt: c, pants: def.look === 'knight' ? 0x2a2220 : 0x3a3028, hair: 0x2a1a10, skin: def.look === 'knight' ? 0x3a3434 : 0xd8a882 });
    return { root: ch.root, character: ch, height: 2.1 };
  }
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const legs = [];
  const quad = (len, wid, hgt, legH, head) => {
    B(body, wid, hgt, len, c, [0, legH + hgt / 2, 0]);
    const h = B(body, head[0], head[1], head[2], c, [0, legH + hgt * 0.7, len / 2 + head[2] / 2 - 0.05]);
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const p = new THREE.Group(); p.position.set(sx * wid * 0.32, legH, sz * len * 0.36); body.add(p);
      B(p, wid * 0.22, legH, wid * 0.22, c, [0, -legH / 2, 0], {}).material = mat(new THREE.Color(c).multiplyScalar(0.8).getHex());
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
    case 'crab': { B(body, 1.0, 0.35, 0.75, c, [0, 0.4, 0]); for (const sx of [-1, 1]) { B(body, 0.3, 0.2, 0.3, c, [sx * 0.65, 0.5, 0.45]); for (let i = 0; i < 3; i++) B(body, 0.5, 0.06, 0.06, c, [sx * 0.6, 0.2, -0.2 + i * 0.2]); } height = 0.8; break; }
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
    default: B(body, 0.6, 0.6, 0.6, c, [0, 0.3, 0]);
  }
  if (def.scale) root.scale.setScalar(def.scale);
  return { root, body, legs, height: height * (def.scale || 1) };
}

export function animateCreature(model, state, t) {
  if (model.character) {
    model.character.state = state;
    model.character.update(1 / 60);
    return;
  }
  const moving = state === 'walk';
  model.legs?.forEach((l, i) => { l.rotation.x = moving ? Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.5 : 0; });
  if (model.body) {
    model.body.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.05 : 0;
    model.body.rotation.x = state === 'attack' ? Math.max(0, Math.sin(t * 6)) * -0.25 : 0;
    if (state === 'dead') { model.body.rotation.z = Math.PI / 2; model.body.position.y = 0.2; } else model.body.rotation.z = 0;
  }
}
