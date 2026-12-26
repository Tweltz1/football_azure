import * as THREE from 'three';
import { Batch, geo, crates } from '../build.js';
import { glow } from '../textures.js';
import { ITEMS } from './story.js';
import { chest } from './view.js';

// The small things you find in the open fair: quest items, lost minutes, the places only one kind of mask
// can use, the marks over people's heads, race hoops and fireworks.
const { box, cyl, orb, lathe } = geo, GOLD = 0xe0a850;
export const halo = (color, size, opacity) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };

const SHAPES = {
  gear: (b, c) => { b.add('brass', cyl(0.26, 0.26, 0.09, 24), c, [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; b.add('brass', box(0.1, 0.12, 0.09, 0.01), c, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], [0, 0, a - Math.PI / 2]); } b.add('iron', cyl(0.08, 0.08, 0.1, 14), 0x2a1c30, [0, 0, 0], [Math.PI / 2, 0, 0]); },
  stick: (b, c) => { for (const s of [-0.06, 0.06]) b.add('boards', cyl(0.05, 0.05, 0.62, 10), c, [s, 0, 0], [0, 0, 0.5]); b.add('cloth', cyl(0.13, 0.13, 0.08, 12), 0xb3323f, [0, 0, 0], [0, 0, 0.5]); },
  shoe: (b, c) => { b.add('brass', new THREE.TorusGeometry(0.24, 0.055, 8, 24, Math.PI * 1.45), c, [0, 0, 0], [0, 0, -Math.PI * 0.225 + Math.PI]); },
  cube: (b, c) => b.add('paint', box(0.3, 0.3, 0.3, 0.05), c, [0, 0, 0], [0.4, 0.4, 0]),
  jar: (b, c) => { b.add('bulb', lathe([[0.001, -0.24], [0.17, -0.22], [0.2, 0], [0.16, 0.18], [0.1, 0.24], [0.001, 0.24]], 18), c); b.add('boards', cyl(0.1, 0.09, 0.1, 12), 0xc9a080, [0, 0.29, 0]); },
  bucket: (b, c) => { b.add('iron', lathe([[0.001, -0.2], [0.2, -0.2], [0.27, 0.18], [0.25, 0.18], [0.2, 0.05], [0.001, 0.05]], 20), 0x8a8098); for (let i = 0; i < 8; i++) b.add('paint', orb(0.09, 0), c, [Math.cos(i * 2.4) * 0.12, 0.13, Math.sin(i * 2.4) * 0.12]); b.add('brass', new THREE.TorusGeometry(0.25, 0.015, 5, 20, Math.PI), GOLD, [0, 0.18, 0]); },
  paper: (b, c) => { b.add('paint', box(0.42, 0.56, 0.02, 0.01), c, [0, 0, 0], [0, 0, 0.12]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.add('paint', box(0.28 - (i === 3 ? 0.12 : 0), 0.025, 0.005, 0.002), 0x7a5a5a, [-0.01 * i, 0.15 - i * 0.09, s * 0.013], [0, 0, 0.12]); },
  balloon: (b, c) => { b.add('paint', lathe([[0.001, -0.36], [0.1, -0.3], [0.27, 0], [0.28, 0.12], [0.2, 0.3], [0.001, 0.36]], 20), c, [0, 0.7, 0]); b.add('paint', cyl(0.008, 0.008, 1.1, 4), 0xf6ead2, [0, -0.2, 0]); },
  ribbon: (b, c) => { for (const s of [-1, 1]) { b.add('cloth', new THREE.TorusGeometry(0.15, 0.05, 6, 18), c, [s * 0.17, 0.05, 0], [0, 0, 0], [1, 0.7, 0.8]); b.add('cloth', box(0.09, 0.34, 0.03), c, [s * 0.1, -0.2, 0], [0, 0, s * 0.35]); } b.add('cloth', orb(0.08), c, [0, 0.05, 0.02]); },
  feather: (b, c) => { const g = new THREE.SphereGeometry(0.16, 10, 12); g.scale(0.7, 2.2, 0.12); b.add('paint', g, c, [0, 0.05, 0], [0, 0, -0.4]); b.add('paint', cyl(0.012, 0.016, 0.9, 5), 0xf6ead2, [-0.03, -0.03, 0.01], [0, 0, -0.4]); },
  star: (b, c) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + 1.5708, r = i % 2 ? 0.17 : 0.38; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.translate(0, 0, -0.04); b.add('bulb', g, c); },
};
// Something to pick up. It turns slowly and glows a little.
export function item(id) {
  const [, shape, color] = ITEMS[id], g = new THREE.Group(), b = new Batch(); SHAPES[shape](b, color); const m = b.mesh(false), l = halo(0xffd890, 2.4, 0.5); g.add(m, l); const up = shape === 'balloon' ? 1.4 : 0.75, s = 1.25; m.scale.setScalar(s);
  if (id === 'balloon') { const C = [0xe35d4f, 0xf4c25b, 0x5ab3e0, 0x7fbf6a, 0xb78be0]; g.userData.tint = (i) => m.traverse((o) => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.set(C[i % 5]).multiplyScalar(1.4); } }); }
  g.userData.tick = (t) => { m.rotation.y = t * 1.3; m.position.y = up + Math.sin(t * 2) * 0.08; l.position.y = up; }; return g;
}
// The sixty minutes: little hourglasses, all drawn at once.
export class Minutes {
  constructor(list, root) {
    this.list = list; const b = new Batch(); for (const s of [-1, 1]) { b.add('bulb', new THREE.ConeGeometry(0.15, 0.24, 14), 0xffd27a, [0, s * 0.12, 0], [s > 0 ? Math.PI : 0, 0, 0]); b.add('brass', cyl(0.19, 0.19, 0.045, 16), GOLD, [0, s * 0.26, 0]); } for (let i = 0; i < 3; i++) b.add('brass', cyl(0.014, 0.014, 0.52, 5), GOLD, [Math.cos(i * 2.094) * 0.16, 0, Math.sin(i * 2.094) * 0.16]);
    this.m = b.mesh(false).children.map((c) => { const i = new THREE.InstancedMesh(c.geometry, c.material, list.length); i.frustumCulled = false; i.count = 0; root.add(i); return i; }); this.glow = Array.from({ length: 4 }, () => { const s = halo(0xffc868, 1.8, 0.4); s.visible = false; root.add(s); return s; }); this.M = new THREE.Matrix4(); this.R = new THREE.Matrix4();
  }
  update(t, x, z, got) { let n = 0; for (const g of this.glow) g.visible = false; for (let i = 0; i < this.list.length; i++) { const [a, b] = this.list[i], d = Math.hypot(a - x, b - z); if (d > 38 || got.includes(i)) continue; const y = 0.72 + Math.sin(t * 2 + i) * 0.09; this.M.makeTranslation(a, y, b).multiply(this.R.makeRotationY(t * 1.4 + i)); for (const m of this.m) m.setMatrixAt(n, this.M); if (n < 4) { this.glow[n].visible = true; this.glow[n].position.set(a, y, b); } n++; } for (const m of this.m) { m.count = n; m.instanceMatrix.needsUpdate = true; } }
}

// A place only one kind of mask can use. userData.set(done) shows it used; it moves there on its own.
export function nook(can, { plain = false } = {}) {
  const g = new THREE.Group(), b = new Batch(); let moving, end = (k) => {}, lamp, l;
  if (can === 'leap') { crates(b, -0.3, 0); b.add('boards', box(0.8, 0.8, 0.8, 0.04), 0xf0d8c0, [0.1, 1.3, 0.05], [0, 0.4, 0]); if (!plain) { moving = chest(); moving.scale.setScalar(0.62); moving.position.set(0.1, 1.7, 0.05); end = (k) => (moving.userData.lid.rotation.x = -1.9 * k); } }
  if (can === 'strong') { const c = new Batch(); c.add('boards', box(1.5, 1.4, 1.5, 0.05), 0xd8b898, [0, 0.7, 0]); for (const s of [-1, 1]) { c.add('iron', box(1.56, 0.12, 1.56, 0.02), 0x3a3048, [0, s * 0.5 + 0.7, 0]); } moving = c.mesh(); b.add('iron', new THREE.CircleGeometry(0.6, 24), 0x08040c, [0, 0.02, 0], [-Math.PI / 2, 0, 0]); end = (k) => (moving.position.x = k * 1.7); }
  if (can === 'crank') { b.add('iron', cyl(0.3, 0.42, 1, 14), 0x3a3048, [0, 0.5, 0]); const c = new Batch(); c.add('brass', new THREE.TorusGeometry(0.62, 0.06, 8, 32), GOLD); for (let i = 0; i < 3; i++) c.add('brass', cyl(0.035, 0.035, 1.2, 8), GOLD, [0, 0, 0], [0, 0, (i / 3) * Math.PI]); moving = c.mesh(); moving.position.set(0, 1.25, 0.2); end = (k, t) => (moving.rotation.z = k * t * 0.6); }
  if (can === 'squeeze') { b.add('boards', box(1.7, 1.3, 0.2, 0.03), 0xb99a88, [0, 0.65, 0]); for (const y of [0.2, 1.12]) b.add('paint', box(1.8, 0.12, 0.26), 0x7d1f3a, [0, y, 0]); const c = new THREE.CircleGeometry(0.34, 28, 0, Math.PI); b.add('iron', c, 0x050308, [0, 0.02, 0.111]); b.add('brass', new THREE.TorusGeometry(0.35, 0.05, 8, 24, Math.PI), GOLD, [0, 0.02, 0.11]); l = halo(0xffc060, 1.3, 0.4); l.position.set(0, 0.25, 0.3); }
  if (can === 'sniff') { const m = new THREE.SphereGeometry(0.75, 18, 10, 0, 6.2832, 0, 1.5); m.scale(1, 0.38, 1); b.add('paint', m, (x, y, z) => new THREE.Color(0x5a4030).multiplyScalar(0.8 + 0.4 * Math.sin(x * 14 + z * 9))); for (let i = 0; i < 6; i++) b.add('paint', orb(0.07, 0), 0x8a7060, [Math.cos(i * 2.4) * 0.8, 0.05, Math.sin(i * 2.4) * 0.8]); if (!plain) { moving = chest(); moving.scale.setScalar(0.6); moving.position.y = -0.5; end = (k) => { moving.position.y = -0.5 + k * 0.7; moving.userData.lid.rotation.x = -1.9 * k; }; } }
  if (can === 'sight') { b.add('paint', lathe([[0.001, 0], [0.62, 0], [0.62, 0.12], [0.001, 0.12]], 20), 0x6a6078); b.add('paint', box(1, 1.5, 0.22, 0.09), 0x7a7090, [0, 0.8, 0], [-0.1, 0, 0]); l = new THREE.Group(); for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) if ((r * 7 + i * 3) % 5) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.07 + ((r + i) % 3) * 0.03, 0.045), new THREE.MeshBasicMaterial({ color: 0x9a8cff, transparent: true, opacity: 0.25 })); p.position.set((i - 2.5) * 0.13, 1.25 - r * 0.19, 0.17 - (1.25 - r * 0.19 - 0.8) * 0.1); l.add(p); } end = (k) => l.children.forEach((p) => { p.material.opacity = 0.22 + k * 0.78; p.material.color.setRGB(0.6 + k * 0.9, 0.55 + k * 0.8, 1 + k * 1.2); }); }
  if (can === 'glow') { b.add('brass', lathe([[0.36, 0], [0.36, 0.08], [0.24, 0.16], [0.1, 0.3], [0.08, 1.1], [0.2, 1.24], [0.22, 1.3], [0.001, 1.3]], 20), GOLD); b.add('brass', lathe([[0.001, 0.36], [0.06, 0.28], [0.28, 0.04], [0.29, 0], [0.001, 0]], 20), GOLD, [0, 1.85, 0]); lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), new THREE.MeshBasicMaterial({ color: 0x3a3048 })); lamp.position.y = 1.57; l = halo(0xffc060, 4, 0); l.position.y = 1.6; end = (k) => { lamp.material.color.setRGB(0.22 + k * 2.4, 0.18 + k * 1.7, 0.28 + k * 0.5); l.material.opacity = k * 0.7; }; }
  g.add(b.mesh()); for (const o of [moving, l, lamp]) if (o) g.add(o); let k = 0, to = 0; g.userData.set = (d, now) => { to = d ? 1 : 0; if (now) k = to; }; g.userData.tick = (t, dt) => { k += (to - k) * Math.min(1, dt * 4); end(k, t); }; end(0, 0); return g;
}

// The mark over somebody who wants to talk: gold for the story, silver for everybody else, and an arrow for where you're headed.
let marks = {};
export function mark(kind) {
  if (!marks[kind]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.lineJoin = 'round'; const fill = { story: '#ffcf6a', side: '#cfe6ff', here: '#ffcf6a' }[kind]; x.beginPath(); if (kind === 'here') { x.moveTo(-34, -22); x.lineTo(34, -22); x.lineTo(0, 30); x.closePath(); } else for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, r = i % 2 ? 21 : 48; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineWidth = 18; x.strokeStyle = '#1c1228'; x.stroke(); x.lineWidth = 8; x.strokeStyle = fill; x.stroke(); x.fillStyle = fill; x.fill(); marks[kind] = new THREE.CanvasTexture(c); marks[kind].colorSpace = THREE.SRGBColorSpace; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: marks[kind], transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.setScalar(kind === 'side' ? 0.42 : 0.55); return s;
}
// The lights on the ground that show the way.
export class Guide {
  constructor(root) { const g = new THREE.CircleGeometry(0.13, 14); g.rotateX(-Math.PI / 2); this.n = 14; this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), this.n); this.m.frustumCulled = false; this.m.count = 0; this.c = new THREE.Color(); for (let i = 0; i < this.n; i++) this.m.setColorAt(i, this.c); root.add(this.m); this.M = new THREE.Matrix4(); this.pts = []; }
  // pts: squares from here to there, one meter apart
  show(pts, x, z) { this.pts = pts.filter(([a, b]) => Math.hypot(a - x, b - z) > 1.6); this.smooth = this.pts.map((p, i, L) => { let a = 0, b = 0, n = 0; for (let k = -2; k <= 2; k++) if (L[i + k]) { a += L[i + k][0]; b += L[i + k][1]; n++; } return [a / n, b / n]; }); }
  update(t, x, z) { let n = 0; const L = this.smooth || []; let from = 0, m = 1e9; for (let i = 0; i < Math.min(L.length, 30); i++) { const d = Math.hypot(L[i][0] - x, L[i][1] - z); if (d < m) { m = d; from = i; } } for (let i = from + 1; i < L.length && n < this.n; i += 2) { const p = L[i], d = Math.hypot(p[0] - x, p[1] - z); if (d < 1.4) continue; const w = Math.max(0, Math.sin(t * 4 - n * 0.7)), s = 0.75 + w * 0.6; this.M.makeScale(s, 1, s).setPosition(p[0], 0.06, p[1]); this.m.setMatrixAt(n, this.M); this.m.setColorAt(n, this.c.setRGB(1.5 + w * 1.6, 0.95 + w, 0.35 + w * 0.3).multiplyScalar(1 - n / (this.n + 4))); n++; } this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
export function hoop() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 10, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.72, 0.14) })), l = halo(0xffb040, 5, 0.35); m.position.y = l.position.y = 1.55; g.add(m, l); g.userData.m = m; g.userData.l = l; return g; }

export class Fireworks {
  constructor(root) { this.root = root; this.live = []; }
  burst(x, y, z, color, n = 130) {
    const p = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = Math.sqrt(1 - u * u), s = 9 + Math.random() * 4; v.push(r * Math.cos(a) * s, u * s, r * Math.sin(a) * s); p.set([x, y, z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: glow(), color: new THREE.Color(color).multiplyScalar(2.2), size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; this.root.add(m); this.live.push({ m, v, t: 0 });
  }
  update(dt) { this.live = this.live.filter((f) => { f.t += dt; const p = f.m.geometry.attributes.position, d = Math.exp(-1.5 * dt); for (let i = 0; i < p.count; i++) { f.v[i * 3 + 1] -= 3.4 * dt; for (let k = 0; k < 3; k++) { f.v[i * 3 + k] *= d; p.array[i * 3 + k] += f.v[i * 3 + k] * dt; } } p.needsUpdate = true; f.m.material.opacity = Math.max(0, 1 - f.t / 2.3); if (f.t < 2.3) return true; f.m.removeFromParent(); f.m.geometry.dispose(); f.m.material.dispose(); return false; }); }
}
