import * as THREE from 'three';
import { mat } from './models.js';

function roofGeo(w, d, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - 0.4, 0); s.lineTo(0, h); s.lineTo(w / 2 + 0.4, 0); s.lineTo(-w / 2 - 0.4, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false });
  g.translate(0, 0, -(d + 0.8) / 2);
  return g;
}
const shadowAll = (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
const M = (geo, c, p = [0, 0, 0], opts) => { const m = new THREE.Mesh(geo, mat(c, opts)); m.position.set(...p); return m; };
export const lampMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 0.15, roughness: 0.4 });
export const windowMat = new THREE.MeshStandardMaterial({ color: 0x2b3640, emissive: 0xffb45e, emissiveIntensity: 0, roughness: 0.2 });

const FLOWER = [0xc83a4a, 0xe8c040, 0xe8e0f0, 0x9a5ac8];
function house({ w = 6, d = 8, h = 3.2, wall = 0x6b4a32, roof = 0x3d3936, trim = 0xe9dfc8, logs = true, sign = null, shutter = 0x3a5a4a, flowers = true } = {}) {
  const g = new THREE.Group();
  g.add(M(new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4), 0x6f6a62, [0, 0.05, 0]));
  g.add(M(new THREE.BoxGeometry(w, h, d), wall, [0, h / 2 + 0.4, 0]));
  if (logs) for (let y = 0.8; y < h + 0.2; y += 0.42) g.add(M(new THREE.BoxGeometry(w + 0.12, 0.08, d + 0.12), 0x4e3523, [0, y, 0]));
  g.add(M(roofGeo(w, d, h * 0.75), roof, [0, h + 0.4, 0], { rough: 0.7 }));
  g.add(M(roofGeo(w - 0.9, d - 0.1, h * 0.7 - 0.3), trim, [0, h + 0.4, 0]));
  g.add(M(new THREE.BoxGeometry(0.7, 2.2, 0.7), 0x7b746b, [w * 0.25, h + 1.6, -d * 0.2]));
  g.add(M(new THREE.BoxGeometry(1.1, 2, 0.1), 0x3a281b, [0, 1.4, d / 2 + 0.03]));
  // Door with frame, step and a lantern.
  g.add(M(new THREE.BoxGeometry(1.5, 2.35, 0.12), trim, [0, 1.55, d / 2 + 0.01]));
  g.add(M(new THREE.BoxGeometry(1.6, 0.25, 0.9), 0x7b746b, [0, 0.5, d / 2 + 0.55]));
  { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lampMat); l.position.set(0.95, 2.45, d / 2 + 0.2); g.add(l); }
  // Windows: glass, frame, shutters and a flower box under each front window.
  const win = (x, y, z, ry) => {
    const wg = new THREE.Group(); wg.position.set(x, y, z); wg.rotation.y = ry;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.1), windowMat); wg.add(glass);
    wg.add(M(new THREE.BoxGeometry(1.2, 0.1, 0.16), trim, [0, 0.5, 0])); wg.add(M(new THREE.BoxGeometry(1.25, 0.12, 0.22), trim, [0, -0.5, 0.03]));
    wg.add(M(new THREE.BoxGeometry(0.08, 0.9, 0.14), trim, [0, 0, 0.02]));
    for (const sx of [-1, 1]) wg.add(M(new THREE.BoxGeometry(0.45, 0.95, 0.06), shutter, [sx * 0.75, 0, 0.06]));
    if (flowers) {
      wg.add(M(new THREE.BoxGeometry(1.1, 0.22, 0.3), 0x6a4a2a, [0, -0.68, 0.18]));
      for (let i = 0; i < 4; i++) wg.add(M(new THREE.BoxGeometry(0.2, 0.16, 0.2), FLOWER[(i + Math.round(x * 3)) % FLOWER.length], [-0.36 + i * 0.24, -0.5, 0.18]));
    }
    g.add(wg);
  };
  for (const sx of [-1, 1]) { win(sx * (w / 2 + 0.04), 2.1, 0, sx * Math.PI / 2); win(sx * w * 0.3, 2.1, d / 2 + 0.04, 0); }
  win(0, 2.1, -d / 2 - 0.04, Math.PI);
  // Corner posts and an eave beam give the walls some depth.
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) g.add(M(new THREE.BoxGeometry(0.32, h, 0.32), 0x4e3523, [x, h / 2 + 0.4, z]));
  g.add(M(new THREE.BoxGeometry(0.9, 0.25, 0.9), 0x5a544c, [w * 0.25, h + 2.8, -d * 0.2]));
  if (sign) {
    g.add(M(new THREE.BoxGeometry(0.08, 0.08, 1.2), 0x3a2a1a, [w * 0.3, 3.0, d / 2 + 0.6]));
    g.add(M(new THREE.BoxGeometry(0.9, 0.6, 0.06), sign, [w * 0.3, 2.6, d / 2 + 1.1]));
  }
  shadowAll(g);
  return { group: g, w: w + 0.6, d: d + 0.6 };
}

export function buildingModel(b) {
  switch (b.type) {
    case 'cabin': return house({ wall: b.wall, roof: b.roof, shutter: [0x3a5a4a, 0x7a3a2a, 0x2e4a6a, 0x5a4a2a][Math.abs(Math.round(b.x + b.z)) % 4] });
    case 'inn': return house({ w: 10, d: 12, h: 4.4, wall: 0x7a5236, roof: 0x5b2b25, sign: 0xc8a040 });
    case 'bank': {
      const r = house({ w: 8, d: 9, h: 4.2, wall: 0xd8d0c0, roof: 0x2f3a4a, logs: false, sign: 0xe8c040 });
      for (const sx of [-1, 1]) r.group.add(M(new THREE.CylinderGeometry(0.28, 0.32, 4.2, 8), 0xe8e0d0, [sx * 2.8, 2.5, 4.9]));
      shadowAll(r.group); return r;
    }
    case 'shop': return house({ w: 6, d: 7, wall: 0x8a6a42, roof: 0x3a5a3a, sign: 0x4a8a4a });
    case 'smithy': {
      const g = new THREE.Group();
      g.add(M(new THREE.BoxGeometry(9, 0.6, 7), 0x6f6a62, [0, 0, 0]));
      for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) g.add(M(new THREE.BoxGeometry(0.4, 4, 0.4), 0x4e3523, [x, 2, z]));
      g.add(M(roofGeo(9, 7, 2.2), 0x4a4440, [0, 4, 0]));
      g.add(M(new THREE.BoxGeometry(9, 3, 0.3), 0x6a625a, [0, 1.8, -3.4]));
      shadowAll(g); return { group: g, w: 9, d: 7, open: true };
    }
    case 'chapel': {
      const r = house({ w: 7, d: 12, h: 4.6, wall: 0xd6cfc0, roof: 0x4a3f3a, logs: false });
      r.group.add(M(new THREE.BoxGeometry(2.6, 9, 2.6), 0xd6cfc0, [0, 4.9, 6.2]));
      const sp = M(new THREE.ConeGeometry(2.1, 6, 4), 0x4a3f3a, [0, 12.4, 6.2], { rough: 0.6 }); sp.rotation.y = Math.PI / 4; r.group.add(sp);
      shadowAll(r.group); return { group: r.group, w: 7.6, d: 15 };
    }
    case 'mill': {
      const g = new THREE.Group();
      g.add(M(new THREE.CylinderGeometry(3.2, 4, 9, 8), 0xd8d0c0, [0, 4.5, 0]));
      g.add(M(new THREE.ConeGeometry(4, 3.5, 8), 0x5b2b25, [0, 10.7, 0]));
      const sails = new THREE.Group(); sails.position.set(0, 8.5, 4.2);
      for (let i = 0; i < 4; i++) { const s = M(new THREE.BoxGeometry(1.4, 7, 0.1), 0xe8e0cf, [0, 3.6, 0]); const p = new THREE.Group(); p.rotation.z = i * Math.PI / 2; p.add(s); sails.add(p); }
      g.add(sails); g.userData.spin = sails;
      shadowAll(g); return { group: g, w: 8, d: 8 };
    }
    case 'tower': case 'lighthouse': {
      const g = new THREE.Group();
      const lh = b.type === 'lighthouse';
      g.add(M(new THREE.CylinderGeometry(2.2, 3, lh ? 16 : 12, 10), lh ? 0xf0ece0 : 0x8a8278, [0, lh ? 8 : 6, 0]));
      if (lh) for (let y = 3; y < 16; y += 5) g.add(M(new THREE.CylinderGeometry(2.6 - y * 0.03, 2.6 - y * 0.03, 1.4, 10), 0xb03a2a, [0, y, 0]));
      g.add(M(new THREE.CylinderGeometry(2.4, 2.4, 2.4, 10), lh ? 0xffe8a0 : 0x6a625a, [0, (lh ? 16 : 12) + 1.2, 0], lh ? { emissive: 1.5 } : {}));
      g.add(M(new THREE.ConeGeometry(2.8, 2.5, 10), 0x3a3a3a, [0, (lh ? 16 : 12) + 3.6, 0]));
      if (lh) { const l = new THREE.PointLight(0xffe0a0, 30, 80, 1.5); l.position.y = 17.2; g.add(l); }
      shadowAll(g); return { group: g, w: 6, d: 6 };
    }
    case 'hut': {
      const g = new THREE.Group();
      for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) g.add(M(new THREE.CylinderGeometry(0.15, 0.15, 2.4, 5), 0x4a3a2a, [x, 0.2, z]));
      g.add(M(new THREE.BoxGeometry(5, 0.3, 5), 0x5a4a34, [0, 1.3, 0]));
      g.add(M(new THREE.BoxGeometry(4.2, 2.4, 4.2), 0x6a5a3a, [0, 2.6, 0]));
      g.add(M(new THREE.ConeGeometry(3.8, 2.6, 4), 0x8a8a4a, [0, 5.1, 0])).rotation.y = Math.PI / 4;
      shadowAll(g); return { group: g, w: 5, d: 5 };
    }
    case 'tent': {
      const g = new THREE.Group();
      const t = M(new THREE.ConeGeometry(2.8, 3.2, 6), b.color || 0xc8b89a, [0, 1.6, 0]); g.add(t);
      g.add(M(new THREE.BoxGeometry(1, 1.6, 0.1), 0x3a2a1a, [0, 0.8, 2.3]));
      shadowAll(g); return { group: g, w: 5, d: 5 };
    }
    case 'dock': {
      const g = new THREE.Group(); const len = b.len || 24;
      g.add(M(new THREE.BoxGeometry(3, 0.25, len), 0x8a6c4c, [0, 1.25, -len / 2]));
      for (let z = 0; z <= len; z += 4) for (const x of [-1.4, 1.4]) g.add(M(new THREE.CylinderGeometry(0.16, 0.16, 5, 6), 0x5a4330, [x, -1.1, -z]));
      shadowAll(g); return { group: g, w: 3, d: len, dock: true };
    }
    case 'fort': {
      const g = new THREE.Group(); const S = 46;
      for (const [x, z, w, d] of [[0, -S / 2, S, 2], [0, S / 2, S, 2], [-S / 2, 0, 2, S], [S / 2, 0, 2, S]]) {
        const gap = (z === S / 2);
        if (gap) { g.add(M(new THREE.BoxGeometry(S / 2 - 4, 7, 2), 0x3a3634, [-S / 4 - 2, 3.5, z])); g.add(M(new THREE.BoxGeometry(S / 2 - 4, 7, 2), 0x3a3634, [S / 4 + 2, 3.5, z])); }
        else g.add(M(new THREE.BoxGeometry(w, 7, d), 0x3a3634, [x, 3.5, z]));
      }
      for (const [x, z] of [[-S / 2, -S / 2], [S / 2, -S / 2], [-S / 2, S / 2], [S / 2, S / 2]]) g.add(M(new THREE.CylinderGeometry(3, 3.4, 11, 8), 0x2e2a28, [x, 5.5, z]));
      shadowAll(g); return { group: g, w: 0, d: 0, walls: S };
    }
    case 'ruin': {
      const g = new THREE.Group();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const h = 2 + (i * 37 % 5); g.add(M(new THREE.BoxGeometry(1.2, h, 1.2), b.name ? 0x2a2220 : 0xb07a4a, [Math.cos(a) * 9, h / 2, Math.sin(a) * 9])); }
      g.add(M(new THREE.CylinderGeometry(4, 4.4, 0.6, 8), b.name ? 0x2a2220 : 0xb88a5a, [0, 0.3, 0]));
      shadowAll(g); return { group: g, w: 0, d: 0 };
    }
  }
  return house({});
}
