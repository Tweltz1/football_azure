import * as THREE from 'three';
import { TILE } from './levels.js';
import { Batch, geo, fence, post, hedge, lampPost, tent, stall, balloons, crates, rope, wheel, carousel, train as trainModel, tower } from './build.js';
import { sign, glow, shade, clockFace, mist } from './textures.js';
import { CAN } from './world/masks.js';

// Turns a ride's map into a place: fences, gates, plates, the train, and the fair around it.
export const LOOKS = {
  gate: { A: 0xb3323f, B: 0xf6ead2, fog: 0x2a2148, moon: 0x8fa4ff, side: 'wheel' },
  tents: { A: 0x5b4a9c, B: 0xf3dfc0, fog: 0x231f4c, moon: 0x9a9cff, side: 'tents' },
  mirrors: { A: 0x2f8c86, B: 0xf6ead2, fog: 0x17304a, moon: 0x86c4ff, side: 'carousel' },
  garden: { A: 0x7a3b4c, B: 0xf0d6a0, fog: 0x1b2f3c, moon: 0x9fd0ff, side: 'garden' },
  train: { A: 0xc9702c, B: 0xf6ead2, fog: 0x2d1f42, moon: 0x8f98ff, side: 'wheel' },
  pier: { A: 0x2f6f9c, B: 0xf6ead2, fog: 0x16294a, moon: 0xa8c8ff, side: 'wheel', water: true },
  carousel: { A: 0xc8434a, B: 0xf4c878, fog: 0x34204a, moon: 0xa090ff, side: 'carousel' },
  tower: { A: 0x7d1f3a, B: 0xf0c878, fog: 0x241a44, moon: 0xb0a8ff, side: 'tower' },
  ring: { A: 0xb3323f, B: 0xf4c878, fog: 0x3a1c40, moon: 0xa8a0ff, side: 'tents' },
  wagon: { A: 0x3f7f56, B: 0xf3dfc0, fog: 0x1f2a44, moon: 0x9ab4ff, side: 'carousel' },
  pond: { A: 0x4f6f3f, B: 0xf0d6a0, fog: 0x173040, moon: 0xa8e0ff, side: 'garden', water: true },
};
const { box, cyl, orb, lathe } = geo, GOLD = 0xe0a850;
const spr = (map, color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };

export class Ride {
  constructor(level, sim) {
    this.level = level; this.sim = sim; this.root = new THREE.Group(); this.ticks = []; const L = (this.look = LOOKS[level.look]), b = new Batch(), W = sim.w, H = sim.h;
    const open = (q, r) => { const c = sim.cells[r * W + q]; return q >= 0 && r >= 0 && q < W && r < H && c.t !== 'wall' && c.t !== 'water'; };
    const isWall = (q, r) => q >= 0 && r >= 0 && q < W && r < H && sim.cells[r * W + q].t === 'wall';
    const posts = new Map(), P = (x, z, h, lit) => { const k = x + ',' + z, o = posts.get(k); if (!o || o.h < h) posts.set(k, { x, z, h, lit: lit || o?.lit }); };
    for (const c of sim.cells) {
      const { q, r, x, z } = c, ok = open(q, r);
      if (ok) {
        // Fences between floor and not-floor. The near side is low so it never hides anybody.
        for (const [dq, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (open(q + dq, r + dr) || this.#inner(sim, q + dq, r + dr, open)) continue;
          if (c.t === 'track' && dr === 0) continue; if (c.t === 'gate' || c.t === 'exit') continue; const water = !isWall(q + dq, r + dr) && L.water && q + dq >= 0;
          const h = dr === 1 ? 0.5 : 0.92, fx = x + dq * TILE / 2, fz = z + dr * TILE / 2; if (c.t === 'bridge') continue;
          if (water) { b.add('iron', cyl(0.02, 0.02, 2, 6), 0xc9a878, [fx, 0.55, fz], [dr ? 0 : Math.PI / 2, 0, dr ? Math.PI / 2 : 0]); } else fence(b, fx, fz, dr === 0, L.A, L.B, h);
          const ends = dr === 0 ? [[fx, fz - 1], [fx, fz + 1]] : [[fx - 1, fz], [fx + 1, fz]]; for (const [a, d] of ends) P(a, d, water ? 0.6 : h, (Math.round(a / 2) + Math.round(d / 2)) % 2 === 0);
        }
        if (L.water && c.t !== 'bridge') { b.add('boards', new THREE.BoxGeometry(2, 0.3, 2), 0xffffff, [x, -0.15, z]); for (const s of [-0.8, 0.8]) b.add('boards', cyl(0.12, 0.14, 2, 8), 0x8a7468, [x + s, -1, z + s]); }
      } else if (this.#inner(sim, q, r, open)) hedge(b, x, z, open(q - 1, r) && open(q + 1, r) ? 1.5 : 2, open(q, r - 1) && open(q, r + 1) ? 1.5 : 2, 1.15);
    }
    for (const p of posts.values()) post(b, p.x, p.z, p.h, p.lit);
    if (sim.trackZ !== undefined) { const z = sim.trackZ; for (const s of [-0.62, 0.62]) b.add('iron', box(60, 0.1, 0.09, 0.02), 0xc4b4c4, [0, 0.09, z + s]); for (let i = -36; i <= 36; i++) b.add('boards', box(0.3, 0.09, 1.9, 0.02), 0x9a8478, [i * 0.8, 0.02, z]); }
    this.#surround(b, L, W, H); this.root.add(b.mesh());
    this.gates = []; this.plates = []; this.bridges = []; this.lamps = [];
    for (const p of sim.parts) this['_' + p.t]?.(p);
    this.dark = []; for (const c of sim.cells) if (c.t === 'pass') this.#pass(c); for (const p of sim.parts) if (p.can && p.t !== 'pass') this.#label(p.can, p.x, p.t === 'lamp' ? 2.7 : 1.25, p.z);
    this.#exit(sim.exit); if (sim.trackZ !== undefined) this.#train(); this.#wires();
    if (sim.flame) this.#fly();
  }
  // A fence tile with people walking on both sides becomes a clipped hedge instead of two fences.
  #inner(sim, q, r, open) { const W = sim.w, H = sim.h; if (q < 1 || r < 1 || q > W - 2 || r > H - 2 || sim.cells[r * W + q].t !== 'wall') return false; if (r <= 2 && !(open(q, r - 1))) return false; return (open(q - 1, r) && open(q + 1, r)) || (open(q, r - 1) && open(q, r + 1)) || ((open(q - 1, r) || open(q + 1, r)) && (open(q, r - 1) || open(q, r + 1))) ; }

  #surround(b, L, W, H) {
    const x = W + 0.2, z = H, back = -z - 3.4;
    lampPost(b, -x - 0.6, -z + 1, 4.2); lampPost(b, x + 0.6, -z + 1, 4.2); lampPost(b, -x - 0.6, z * 0.35, 4.2); lampPost(b, x + 0.6, z * 0.35, 4.2);
    const c = [0xffb45e, 0xffb45e, 0xff7a5a, 0xffb45e, 0x7fe0d0];
    rope(b, [-x - 0.6, 4, -z + 1], [x + 0.6, 4, -z + 1], 1.1, { color: c }); rope(b, [-x - 0.6, 4, -z + 1], [-x - 0.6, 4, z * 0.35], 0.8, { color: c }); rope(b, [x + 0.6, 4, -z + 1], [x + 0.6, 4, z * 0.35], 0.8, { color: c });
    const g = (o, X, Z, s = 1) => { o.position.x = X; o.position.z = Z; o.scale.setScalar(s); if (s !== 1) o.position.y *= s; this.root.add(o); if (o.userData.tick) this.ticks.push(o.userData.tick); return o; };
    rope(b, [-x - 0.6, 4, -z + 1], [-x - 7, 5.2, back - 5], 1.2, { color: c }); rope(b, [x + 0.6, 4, -z + 1], [x + 7, 5.2, back - 5], 1.2, { color: c });
    if (L.side !== 'tower') { tent(b, -x - 1.5, back - 4, 3.4, 5.6, L.A, L.B, 0.4); tent(b, x + 2.4, back - 3, 2.7, 4.6, 0xc9822f, 0xf6ead2, 1.1); }
    if (L.water) { for (const s of [-1, 1]) b.add('boards', new THREE.BoxGeometry(5, 0.3, 30), 0xffffff, [s * (x + 2.8), -0.15, -2]); b.add('boards', new THREE.BoxGeometry(50, 0.3, 14), 0xffffff, [0, -0.15, -z - 7.2]); }
    stall(b, -x - 2.6, -z + 5.5, Math.PI / 2 - 0.12, L.A, L.B, 0); stall(b, x + 2.6, -z + 6.5, -Math.PI / 2 + 0.1, 0x2f8c86, 0xf6ead2, 1); stall(b, x + 2.7, z * 0.62, -Math.PI / 2 - 0.08, 0xc9822f, 0xf6ead2, 2); balloons(b, -x - 1.7, z * 0.55); crates(b, -x - 2.1, z * 0.86);
    const face = clockFace(), T = (this.tower = tower(face)); g(T, L.side === 'tower' ? 0 : W * 0.55 + 1.5, back - (L.side === 'tower' ? 5 : 10), L.side === 'tower' ? 1.1 : 0.92);
    if (L.side === 'wheel' || L.side === 'tower' || L.side === 'garden') g(wheel(9), -W * 0.8 - (L.side === 'tower' ? 5 : 0), back - 12, 0.95);
    if (L.side === 'carousel') g(carousel(), -2.2, back - 5.2, 1);
    if (L.side === 'tents') { tent(b, 1, back - 7, 4.4, 7.4, 0xb3323f, 0xf6ead2, 0.2); g(wheel(9), -W * 1.3, back - 16, 0.9); }
    if (L.side === 'garden') for (let i = -3; i <= 3; i++) hedge(b, i * 3.1, back - 1.6 - Math.abs(i % 2), 1.6, 1.6, 2.6);
  }

  // Ways only one kind of mask can go: a hole in a fence, a hurdle, or boards you can only see in the dark.
  #pass(c) {
    const b = new Batch(), g = new THREE.Group(); g.position.set(c.x, 0, c.z);
    if (c.can === 'squeeze') { b.add('boards', box(2, 1.05, 0.2, 0.03), 0xb99a88, [0, 0.52, 0]); b.add('paint', box(2.1, 0.12, 0.28), this.look.A, [0, 1.06, 0]); for (const s of [-1, 1]) { b.add('iron', new THREE.CircleGeometry(0.36, 28, 0, Math.PI), 0x050308, [0, 0.03, s * 0.112], [0, s < 0 ? Math.PI : 0, 0]); b.add('brass', new THREE.TorusGeometry(0.37, 0.05, 8, 24, Math.PI), GOLD, [0, 0.03, s * 0.11]); } }
    if (c.can === 'leap') { for (const s of [-1, 1]) { b.add('paint', cyl(0.09, 0.11, 1.2, 10), this.look.A, [s * 0.92, 0.6, 0]); b.add('brass', orb(0.13), GOLD, [s * 0.92, 1.28, 0]); } for (const y of [0.45, 0.85]) for (let i = 0; i < 6; i++) b.add('paint', cyl(0.07, 0.07, 0.31, 10), i % 2 ? 0xf6ead2 : this.look.A, [(i - 2.5) * 0.307, y, 0], [0, 0, Math.PI / 2]); }
    if (c.can === 'sight') { const pit = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.98), new THREE.MeshBasicMaterial({ color: 0x06040e })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.012; g.add(pit); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.27), new THREE.MeshBasicMaterial({ color: 0x9a8cff, transparent: true, opacity: 0.05, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.03, (i - 2) * 0.4); g.add(m); this.dark.push(m); } }
    g.add(b.mesh()); this.root.add(g); const S = this.sim, up = S.cells[(c.r - 1) * S.w + c.q]; if (!(up?.t === 'pass' && up.can === c.can)) this.#label(c.can, c.x, 1.75, c.z);
  }
  #label(can, x, y, z) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const k = c.getContext('2d'); k.font = '800 58px "Figtree Variable", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = 14; k.strokeStyle = '#1c1228'; k.strokeText(CAN[can].name, 192, 50); k.fillStyle = '#ffe2a8'; k.fillText(CAN[can].name, 192, 50); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(2.3, 0.575, 1); s.position.set(x, y, z); this.root.add(s);
  }
  _plate(p) {
    const g = new THREE.Group(), v = p.other, b = new Batch(); b.add(v ? 'iron' : 'brass', lathe([[0.98, 0], [0.98, 0.05], [0.9, 0.09], [0.82, 0.09], [0.8, 0.05], [0, 0.05]], 40), v ? 0x6a55b8 : GOLD); g.add(b.mesh(false));
    const top = new Batch(); top.add(v ? 'iron' : 'brass', lathe([[0.76, 0], [0.76, 0.09], [0.72, 0.12], [0.001, 0.12]], 40), v ? 0x8a72e0 : 0xf0bc62);
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + 1.5708, r = i % 2 ? 0.2 : 0.46; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const s = new THREE.ShapeGeometry(star); s.rotateX(-Math.PI / 2);
    // The violet plate shows two people side by side.
    if (v) for (const k of [-0.24, 0.24]) { const c = new THREE.CircleGeometry(0.13, 20); c.rotateX(-Math.PI / 2); c.translate(k, 0, -0.17); const d = new THREE.CircleGeometry(0.23, 24, 0, Math.PI); d.rotateX(-Math.PI / 2); d.translate(k, 0, 0.22); top.add('bulb', c, 0xc0a8ff, [0, 0.127, 0]); top.add('bulb', d, 0xc0a8ff, [0, 0.127, 0]); } else top.add('iron', s, 0x7a3b22, [0, 0.126, 0]);
    const t = top.mesh(false); g.add(t); const ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.1, 48), new THREE.MeshBasicMaterial({ color: v ? 0x9a7cff : 0xffc468, transparent: true })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    const halo = spr(glow(), v ? 0x8a68ff : 0xffa840, 3.4, 0); halo.position.y = 0.4; g.add(halo); g.position.set(p.x, 0, p.z); this.root.add(g); this.plates.push({ p, t, ring, halo, k: 0 });
  }
  _gate(p) {
    const g = new THREE.Group(), b = new Batch(); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.29; b.add('iron', cyl(0.035, 0.035, 1.7, 8), 0x6a5a80, [x, 0.95, 0]); b.add('brass', new THREE.ConeGeometry(0.06, 0.2, 8), GOLD, [x, 1.9, 0]); }
    for (const y of [0.3, 1.5]) b.add('iron', box(2, 0.09, 0.07), 0x6a5a80, [0, y, 0]); b.add('brass', new THREE.TorusGeometry(0.34, 0.05, 10, 30), GOLD, [0, 0.92, 0.03]); b.add('brass', cyl(0.12, 0.12, 0.08, 18), GOLD, [0, 0.92, 0.04], [Math.PI / 2, 0, 0]);
    const m = b.mesh(); g.add(m); const f = new Batch(); for (const s of [-1, 1]) { f.add('paint', box(0.26, 2.1, 0.32, 0.04), this.look.A, [s * 1.0, 1.05, 0]); f.add('brass', lathe([[0.2, 0], [0.2, 0.06], [0.08, 0.1], [0, 0.1]], 12), GOLD, [s * 1.0, 2.1, 0]); f.add('bulb', new THREE.SphereGeometry(0.12, 14, 10), 0xffc070, [s * 1.0, 2.3, 0]); } g.add(f.mesh()); g.position.set(p.x, 0, p.z); this.root.add(g); this.gates.push({ p, m, k: 0 });
  }
  _bridge(p) {
    const g = new THREE.Group(), b = new Batch(); for (let i = 0; i < 6; i++) b.add('boards', box(1.96, 0.12, 0.29, 0.02), 0xd8c4b0, [0, -0.06, (i - 2.5) * 0.333]); const m = b.mesh(); g.add(m);
    const e = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ color: 0x7fe0d0, transparent: true, opacity: 0.12, depthWrite: false })); e.rotation.x = -Math.PI / 2; e.position.y = -0.02; g.add(e);
    const l = new Batch(); for (const s of [-1, 1]) for (const k of [-0.6, 0.6]) l.add('bulb', orb(0.07), p.on ? 0x7fe0d0 : 0xffb45e, [s * 1.0, 0.06, k]); const lights = l.mesh(false); g.add(lights); g.position.set(p.x, 0, p.z); this.root.add(g); this.bridges.push({ p, m, e, lights, k: 0 });
  }
  _lamp(p) {
    const g = new THREE.Group(), b = new Batch(); b.add('brass', lathe([[0.42, 0], [0.42, 0.08], [0.28, 0.16], [0.12, 0.3], [0.09, 1.2], [0.22, 1.34], [0.24, 1.4], [0, 1.4]], 24), GOLD); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; b.add('brass', cyl(0.014, 0.014, 0.62, 6), GOLD, [Math.cos(a) * 0.26, 1.7, Math.sin(a) * 0.26]); } b.add('brass', lathe([[0.001, 0.4], [0.06, 0.32], [0.06, 0.24], [0.32, 0.04], [0.33, 0], [0, 0]], 24), GOLD, [0, 2, 0]); g.add(b.mesh());
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), new THREE.MeshBasicMaterial({ color: 0x3a3048 })); core.position.y = 1.68; g.add(core); const halo = spr(glow(), 0xffc060, 5, 0); halo.position.y = 1.7; g.add(halo); g.position.set(p.x, 0, p.z); this.root.add(g); this.lamps.push({ p, core, halo, k: 0 });
  }
  _flame(p) {
    const b = new Batch(); b.add('paint', lathe([[0.4, 0], [0.4, 0.1], [0.26, 0.2], [0.2, 0.75], [0.36, 0.9], [0.36, 0.98], [0, 0.98]], 24), this.look.A); b.add('brass', new THREE.TorusGeometry(0.37, 0.035, 8, 30), GOLD, [0, 0.96, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const k = new THREE.TorusGeometry(0.33, 0.012, 5, 16, Math.PI * 0.42); b.add('brass', k, GOLD, [0, 1.22, 0], [0, (i / 8) * 6.2832, 0]); } const g = b.mesh(); g.position.set(p.x, 0, p.z); this.root.add(g);
  }
  #exit(p) {
    const b = new Batch(), z = p.z - 0.2; for (const s of [-1, 1]) { b.add('paint', box(0.5, 3, 0.6, 0.06), this.look.A, [p.x + s * 1.2, 1.5, z]); b.add('paint', box(0.62, 0.16, 0.72, 0.04), 0xf0dcb4, [p.x + s * 1.2, 3.05, z]); for (let i = 0; i < 7; i++) b.add('bulb', orb(0.06), 0xffc070, [p.x + s * 1.2, 0.4 + i * 0.4, z + 0.33]); }
    b.add('paint', box(3.2, 0.84, 0.5, 0.06), 0x5a1730, [p.x, 3.45, z]); for (let i = 0; i < 14; i++) for (const y of [3.09, 3.81]) b.add('bulb', orb(0.05), 0xffc070, [p.x + (i - 6.5) * 0.225, y, z + 0.27]); this.root.add(b.mesh());
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.56), new THREE.MeshBasicMaterial({ map: sign('Way Out', '#5a1730') })); s.material.color.setScalar(1.3); s.position.set(p.x, 3.45, z + 0.262); this.root.add(s);
    // Morning, waiting on the other side.
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float t, k; void main(){ vec2 p = v * 2. - 1.; float a = smoothstep(1., .55, abs(p.x)) * smoothstep(1.02, .75, v.y); float w = .5 + .5 * sin(v.y * 9. - t * 2. + sin(v.x * 6. + t) * 1.4); vec3 c = mix(vec3(1., .5, .3), vec3(1., .86, .62), v.y + w * .2); gl_FragColor = vec4(c * (.5 + k * .75 + w * .14), a * (.55 + .45 * k)); }' });
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 3), m); d.position.set(p.x, 1.5, z - 0.1); this.root.add(d); this.door = m; this.doorGlow = spr(glow(), 0xff9a50, 7, 0.35); this.doorGlow.position.set(p.x, 1.4, z + 0.4); this.root.add(this.doorGlow);
    this.exitPos = new THREE.Vector3(p.x, 1.6, p.z + 1.2);
  }
  #train() {
    this.trainM = trainModel(); this.trainM.position.z = this.sim.trackZ; this.root.add(this.trainM); this.head = spr(glow(), 0xa0ffe8, 7, 0.9); this.head.position.set(0.2, 1.4, 0); this.trainM.add(this.head); this.signals = [];
    const x = this.sim.w - 1.4; for (const s of [-1, 1]) for (const k of [-1, 1]) { if (s * k < 0) continue; const b = new Batch(), X = s * (x + 1.4), Z = this.sim.trackZ + k * 1.35; b.add('paint', cyl(0.05, 0.06, 2, 10), 0xf6ead2, [X, 1, Z]); b.add('paint', box(0.95, 0.4, 0.12, 0.06), 0x1a1420, [X, 1.85, Z]); this.root.add(b.mesh()); for (const q of [-0.24, 0.24]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0x40101a })); m.position.set(X + q, 1.85, Z + 0.07); const h = spr(glow(), 0xff3040, 1.8, 0); h.position.copy(m.position); this.root.add(m, h); this.signals.push({ m, h, odd: q > 0 }); } }
  }
  // Little floor lights from every plate and lamp to what it opens, so you can see what does what.
  #wires() {
    this.wires = []; const g = new THREE.CircleGeometry(0.07, 10); g.rotateX(-Math.PI / 2);
    for (const a of this.sim.parts) { if (!(a.t === 'plate' || a.t === 'lamp')) continue; const to = this.sim.parts.filter((p) => (p.t === 'gate' || (p.t === 'bridge' && !p.on)) && p.g === a.g).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; if (!to) continue;
      const pts = [], way = this.#route(a, to); for (let i = 0; i < way.length - 1; i++) { const n = 4, A = way[i], B = way[i + 1]; for (let k = 0; k < n; k++) pts.push([A.x + (B.x - A.x) * k / n, A.z + (B.z - A.z) * k / n]); }
      const list = pts.filter(([x, z]) => Math.hypot(x - a.x, z - a.z) > 1.15 && Math.hypot(x - to.x, z - to.z) > 0.5); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), list.length || 1), M = new THREE.Matrix4(); list.forEach(([x, z], i) => m.setMatrixAt(i, M.makeTranslation(x, 0.035, z))); m.count = list.length; const c = new THREE.Color(a.other ? 0x9a7cff : 0xffb040); list.forEach((_, i) => m.setColorAt(i, c)); m.frustumCulled = false; this.root.add(m); this.wires.push({ a, m, n: list.length, c, k: 0 }); }
  }
  #route(a, b) { const S = this.sim, W = S.w, start = a.r * W + a.q, goal = b.r * W + b.q, from = new Map([[start, -1]]), Q = [start]; while (Q.length) { const i = Q.shift(); if (i === goal) break; for (const d of [-W, W, -1, 1]) { const j = i + d, c = S.cells[j]; if (!c || from.has(j) || c.t === 'wall' || (c.t === 'water')) continue; if (Math.abs(c.q - S.cells[i].q) > 1) continue; from.set(j, i); Q.push(j); } } const out = []; for (let i = goal; i !== -1 && i !== undefined; i = from.get(i)) out.unshift(S.cells[i]); return out; }
  #fly() {
    const g = (this.fly = new THREE.Group()); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.1) }))); this.flyHalo = spr(glow(), 0xffd060, 2.6, 0.9); g.add(this.flyHalo); this.flyRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 48, 1, 0, 6.2832), new THREE.MeshBasicMaterial({ color: 0xffd878, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.flyRing.rotation.x = -Math.PI / 2; this.root.add(this.flyRing);
    this.trail = Array.from({ length: 10 }, (_, i) => { const s = spr(glow(), 0xffb040, 0.7 - i * 0.05, 0.5 - i * 0.045); this.root.add(s); return s; }); const h = this.sim.home; g.position.set(h.x, 1.3, h.z); this.trail.forEach((s) => s.position.copy(g.position)); this.root.add(g);
  }

  // hand(id, out): where the person carrying the firefly holds it
  update(dt, t, hand) {
    const S = this.sim, k = (a, b, r = 10) => a + (b - a) * Math.min(1, dt * r);
    for (const f of this.ticks) f(t); for (const m of this.dark) m.material.opacity = k(m.material.opacity, this.can === 'sight' ? 0.75 : 0.05, 6); this.tower.userData.time(Math.max(0, S.level.time - S.t));
    for (const o of this.plates) { o.k = k(o.k, o.p.down ? 1 : 0, 14); o.t.position.y = -0.075 * Math.max(o.k, o.p.wrong ? 0.7 : 0); o.ring.material.opacity = 0.35 + 0.65 * o.k + (o.p.other ? 0.25 * Math.sin(t * 3) : 0); o.ring.material.color.set(o.p.wrong ? 0xff5060 : o.p.other ? 0x9a7cff : 0xffc468).multiplyScalar(1 + o.k * 1.6); o.halo.material.opacity = o.k * 0.55; }
    for (const o of this.gates) { o.k = k(o.k, o.p.open ? 1 : 0, 9); o.m.position.y = -2.15 * o.k; o.m.visible = o.k < 0.97; }
    for (const o of this.lamps) { o.k = k(o.k, o.p.lit ? 1 : 0, 6); o.core.material.color.setRGB(0.22 + o.k * 2.6, 0.18 + o.k * 1.9, 0.28 + o.k * 0.6); o.halo.material.opacity = o.k * 0.75; }
    for (const o of this.bridges) { const soon = o.p.on?.some(([a, b]) => (S.t > b - 1.1 && S.t < b) || (S.t > a - 0.8 && S.t < a)); o.k = k(o.k, o.p.open ? 1 : 0, 12); o.m.position.y = -0.9 * (1 - o.k); o.m.rotation.x = (1 - o.k) * 0.5; o.m.visible = o.k > 0.03; o.e.material.opacity = 0.05 + 0.12 * (1 - o.k); o.lights.visible = soon ? Math.sin(t * 24) > 0 : true; }
    for (const w of this.wires) { const on = w.a.down || w.a.lit; w.k = k(w.k, on ? 1.25 : 0, on ? 5 : 9); const c = new THREE.Color(); for (let i = 0; i < w.n; i++) { const lit = i / w.n < w.k ? 2.6 : 0.24 + 0.1 * Math.sin(t * 2 - i * 0.5); w.m.setColorAt(i, c.copy(w.c).multiplyScalar(lit)); } if (w.n) w.m.instanceColor.needsUpdate = true; }
    const all = this.gates.every((g) => g.p.open); this.dk = k(this.dk || 0, all ? 1 : 0.12, 4); this.door.uniforms.t.value = t; this.door.uniforms.k.value = this.dk; this.doorGlow.material.opacity = 0.1 + this.dk * 0.22;
    if (this.trainM) { const tr = S.train(); this.trainM.visible = tr.nose !== null; if (tr.nose !== null) this.trainM.position.x = tr.nose; const warn = tr.nose !== null ? tr.tail < S.w : tr.soon < 2.1; for (const s of this.signals) { const on = warn && Math.sin(t * 13) > 0 === s.odd; s.m.material.color.setRGB(on ? 3 : 0.25, on ? 0.25 : 0.05, on ? 0.3 : 0.08); s.h.material.opacity = on ? 0.9 : 0; } }
    if (this.fly) { const f = S.flame, p = new THREE.Vector3(f.x, 1.28 + Math.sin(t * 3) * 0.06, f.z); if (f.by) hand(f.by, p); else p.x += Math.sin(t * 2.1) * 0.08; const lost = this.fly.position.distanceTo(p) > 3; this.fly.position.lerp(p, Math.min(1, dt * (lost || !f.by ? 6 : 22))); const left = f.by ? f.left / S.level.life : 1, flick = left < 0.35 ? 0.55 + 0.45 * Math.sin(t * 40) : 1; this.flyHalo.material.opacity = 0.9 * flick; this.flyHalo.scale.setScalar((1.5 + left * 1.4) * (0.95 + Math.sin(t * 9) * 0.05)); this.flyRing.visible = !!f.by; if (f.by) { this.flyRing.position.set(f.x, 0.05, f.z); this.flyRing.geometry.setDrawRange(0, Math.ceil(48 * left) * 6); this.flyRing.material.color.set(left < 0.35 ? 0xff6040 : 0xffd878); } for (let i = this.trail.length - 1; i > 0; i--) this.trail[i].position.lerp(this.trail[i - 1].position, Math.min(1, dt * 24)); this.trail[0].position.copy(this.fly.position); }
  }
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => { if (o.geometry && !o.isSprite) o.geometry.dispose(); }); }
}
