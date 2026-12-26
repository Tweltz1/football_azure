import * as THREE from 'three';
import { KINDS, AREAS, ARCHES, BOUNDS, WALKS, DECKS, DOORS, LANTERNS, TWINS, SPOTS, area, areaAt, isWater } from './map.js';
import { OWN, FAR, typeOf, drawKind } from './props.js';
import { materials, wheel, carousel, tower, train } from '../build.js';
import { sign, glow, clockFace } from '../textures.js';
import { LEVELS } from '../levels.js';
import { bakePools, haze, blades } from '../light.js';

const additive = (color, size, opacity) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };
const NUM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// Where there is grass, boards and sea, painted once from the map.
export function groundMask() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), W = BOUNDS.x1 - BOUNDS.x0, H = BOUNDS.z1 - BOUNDS.z0, X = (v) => ((v - BOUNDS.x0) / W) * n, Z = (v) => ((v - BOUNDS.z0) / H) * n;
  x.fillStyle = '#f00'; x.fillRect(0, 0, n, n); x.fillStyle = '#000'; for (const a of AREAS) if (a.ground === 'stone') x.fillRect(X(a.x0), Z(a.z0), X(a.x1) - X(a.x0), Z(a.z1) - Z(a.z0));
  // Lawns with rounded corners in the paved squares, and paths through the grass.
  x.fillStyle = '#f00'; for (const [a, b, r] of [[-30, 72, 7], [30, 74, 7], [-28, 98, 6], [30, 92, 5], [28, -132, 9], [-28, -132, 9], [-31, -88, 6], [31, -88, 6], [115, -128, 9], [48, -132, 8], [116, 12, 8], [46, -50, 6], [-32, 10, 5], [33, 56, 5]]) { x.beginPath(); x.ellipse(X(a), Z(b), (r / W) * n, (r / H) * n, 0, 0, 7); x.fill(); }
  x.strokeStyle = '#000'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = (4.4 / W) * n; for (const w of WALKS) { x.beginPath(); w.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Z(b))); x.stroke(); }
  x.fillStyle = '#000'; for (const [a, b, r] of [[-80, 50, 10], [0, -9, 7.5], [-82, -102, 6], [0, 82, 6], [-103, 74, 5.6], [-90, -33, 4]]) { x.beginPath(); x.ellipse(X(a), Z(b), (r / W) * n, (r / H) * n, 0, 0, 7); x.fill(); } for (const d of DOORS) { x.beginPath(); x.ellipse(X(d.at[0]), Z(d.at[1]), 12, 12, 0, 0, 7); x.fill(); }
  const p = area.pier; x.fillStyle = '#00f'; x.fillRect(X(p.x0), Z(p.z0), n, n); x.fillStyle = '#0f0'; for (const [a, b, d, e] of DECKS) x.fillRect(X(a), Z(b), X(d) - X(a), Z(e) - Z(b)); return c;
}

export class FairView {
  constructor(props, stage) {
    this.stage = stage; this.root = new THREE.Group(); this.root.visible = false; stage.scene.add(this.root); this.sets = []; this.ticks = []; this.t = 0; this.at = new THREE.Vector3(1e9, 0, 0); this.near = 27;
    const M = materials(), by = new Map(); this.props = props; for (const p of props) { if (OWN.has(p.kind)) continue; const k = typeOf(p); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const list of by.values()) {
      const b = drawKind(list[0]), mesh = b.mesh(), one = KINDS[list[0].kind], far = one.far || FAR[list[0].kind] || 75; let R = 0; const vary = ['tree', 'poplar', 'tuft', 'flowers', 'mushrooms', 'topiary'].includes(list[0].kind);
      const items = list.map((p, i) => { const k = vary ? 0.8 + ((i * 0.618) % 1) * 0.5 : 1; m4.compose(v.set(p.x, 0, p.z), q.setFromAxisAngle(Y, p.rot), s.setScalar(k)); return { x: p.x, z: p.z, m: m4.clone(), p }; });
      const parts = mesh.children.map((c) => { c.geometry.computeBoundingSphere(); R = Math.max(R, c.geometry.boundingSphere.radius + c.geometry.boundingSphere.center.length()); const i = new THREE.InstancedMesh(c.geometry, c.material, list.length); i.castShadow = c.castShadow && !['tuft', 'flowers', 'mushrooms', 'platform', 'string'].includes(list[0].kind); i.receiveShadow = c.receiveShadow; i.frustumCulled = false; i.count = 0; i.visible = false; i.tris = c.geometry.attributes.position.count / 3; i.onBeforeShadow = () => { i.all = i.count; i.count = Math.min(i.count, i.nearN); }; i.onAfterShadow = () => { i.count = i.all; }; this.root.add(i); return i; });
      this.sets.push({ kind: list[0].kind, items, parts, far, R });
    }
    stage.nearOnly = (on) => { if (this.root.visible) for (const s of this.sets) for (const p of s.parts) { if (on) { p.all = p.count; p.count = p.nearN; } else p.count = p.all; } this.haze.visible = this.grass.visible = !on; };
    const own = (kind, o, x, z, y = 0) => { o.position.set(x, o.position.y + y, z); this.root.add(o); if (o.userData.tick) this.ticks.push({ f: o.userData.tick, x, z, o, kind }); return o; }, P = (k) => props.find((p) => p.kind === k);
    { const p = P('wheel'); own('wheel', wheel(9), p.x, p.z); } { const p = P('carousel'), c = carousel(); c.scale.setScalar(1.4); this.carousel = own('carousel', c, p.x, p.z); } { const p = P('tower'), T = tower(clockFace()); T.scale.setScalar(2.1); this.tower = T; own('tower', T, p.x, p.z); this.face = additive(0xffd090, 16, 0.4); this.face.position.set(p.x, 23, p.z + 5); this.root.add(this.face); }
    this.#signs(); this.#gates(); this.#train(); this.#moving(props); this.glows = []; this.lights = this.#lights(props); this.#shine(props);
  }
  #signs() {
    this.signs = []; const put = (text, x, y, z, rot, w, h, col) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.25, 1.25) })); g.position.set(x, y, z); g.rotation.y = rot; g.visible = false; this.root.add(g); this.signs.push({ g, text, col, x, z }); };
    for (const d of DOORS) put(LEVELS[d.ride].name, d.x + Math.sin(d.rot) * 0.32, 4.05, d.z + Math.cos(d.rot) * 0.32, d.rot, 4.200, 0.78);
    // Each arch names the place you are walking into, on both sides.
    for (const a of ARCHES) for (const s of [-1, 1]) { const into = a.dir === 'x' ? areaAt(a.x - s * 3, a.z) : areaAt(a.x, a.z - s * 3), r = a.dir === 'x' ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : s > 0 ? 0 : Math.PI; put(into.name, a.x + Math.sin(r) * 0.12, 4.4, a.z + Math.cos(r) * 0.12, r, 4.200, 0.7); }
    put('The Last Night of the Fair', 0, 5.4, 103.4 - 0.27, Math.PI, 7, 1.1); { const p = this.props.find((q) => q.kind === 'counter'); put('Prizes', p.x + 1.35, 3.5, p.z - 0.5, 0, 2.2, 0.42, '#5b3a7a'); } { const p = this.props.find((q) => q.kind === 'station'); put('Ghost Line', p.x, 3.05, p.z + 3.13, 0, 3.4, 0.6, '#1d3a48'); }
    // The portals of the rides.
    this.portal = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float t; void main(){ vec2 p = v * 2. - 1.; float r = length(p * vec2(1., .9)), a = atan(p.y, p.x); float w = .5 + .5 * sin(a * 3. + r * 9. - t * 1.6); vec3 c = mix(vec3(.55, .2, .75), vec3(1., .72, .35), w * (1. - r * .6)); gl_FragColor = vec4(c * (.35 + .7 * smoothstep(1., .1, r)), smoothstep(1.08, .5, max(abs(p.x), abs(p.y) * .92)) * .95); }' });
    this.portals = DOORS.map((d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.1), this.portal); m.position.set(d.x - Math.sin(d.rot) * 0.2, 1.62, d.z - Math.cos(d.rot) * 0.2); m.rotation.y = d.rot; this.root.add(m); return m; });
  }
  #gates() {
    const bar = new THREE.MeshStandardMaterial({ color: 0x4a4060, metalness: 0.65, roughness: 0.45 }), g = new THREE.CylinderGeometry(0.05, 0.05, 3.1, 7), M = new THREE.Matrix4();
    this.gates = ARCHES.map((a) => { const o = new THREE.Group(), i = new THREE.InstancedMesh(g, bar, 19); for (let k = 0; k < 19; k++) i.setMatrixAt(k, M.makeTranslation((k - 9) * 0.32, 1.6, 0)); o.add(i); for (const y of [0.4, 1.7, 2.9]) { const c = new THREE.Mesh(new THREE.BoxGeometry(6, 0.1, 0.1), bar); c.position.y = y; o.add(c); } const lock = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 24), materials().brass.clone()); lock.material.vertexColors = false; lock.material.color.set(0xe0a850); lock.position.set(0, 1.7, 0.05); o.add(lock); o.position.set(a.x, 0, a.z); o.rotation.y = a.dir === 'x' ? Math.PI / 2 : 0; this.root.add(o); return { a, o, k: 0, shut: a.need > 0 }; });
  }
  setChimes(n, now = false) { for (const g of this.gates) { g.shut = g.a.need > n; if (now) g.k = g.shut ? 0 : 1; } }
  #train() { this.train = train(); this.train.position.z = -30; this.train.visible = false; this.root.add(this.train); const h = additive(0xa0ffe8, 8, 0.9); h.position.set(0.2, 1.4, 0); this.train.add(h); const b = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.09, 1.9), new THREE.MeshStandardMaterial({ color: 0x4a3a34, roughness: 0.8 }), 104), M = new THREE.Matrix4(); for (let i = 0; i < 104; i++) b.setMatrixAt(i, M.makeTranslation(40 + i * 0.8, 0.02, -30)); b.receiveShadow = true; this.root.add(b); for (const s of [-0.62, 0.62]) { const r = new THREE.Mesh(new THREE.BoxGeometry(83, 0.1, 0.09), new THREE.MeshStandardMaterial({ color: 0xa89aa8, metalness: 0.8, roughness: 0.35 })); r.position.set(81, 0.09, -30 + s); this.root.add(r); } }
  #moving(props) {
    // Lanterns: the glass, and a halo once lit.
    this.lanterns = LANTERNS.map((l) => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), new THREE.MeshBasicMaterial({ color: 0x3a3048 })), h = additive(0xffc060, 5, 0); c.position.set(l.x, 2.3, l.z); h.position.copy(c.position); this.root.add(c, h); return { ...l, c, h, lit: false, k: 0 }; });
    // The hours round the clock court, dark until their chime comes home.
    this.hours = props.filter((p) => p.kind === 'plinth').map((p) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.font = '64px Limelight, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(NUM[p.hour], 64, 68); const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: 0x6a5a90, transparent: true, depthWrite: false })); g.scale.setScalar(1.3); g.position.set(p.x, 1.95, p.z); const h = additive(0xffc060, 3.4, 0); h.position.copy(g.position); this.root.add(g, h); return { hour: p.hour, g, h, k: 0 }; });
    const boats = this.sets.filter((s) => s.kind === 'boat' || s.kind === 'buoy'); this.bob = boats;
    // Fire, the lighthouse beam and the moonflower.
    const F = props.find((p) => p.kind === 'fire'); this.fire = Array.from({ length: 7 }, (_, i) => { const s = additive(i % 2 ? 0xff7a2a : 0xffc050, 2, 0.7); s.position.set(F.x, 0.7, F.z); this.root.add(s); return s; });
    const L = props.find((p) => p.kind === 'lighthouse'); this.beam = new THREE.Group(); for (const s of [0, Math.PI]) { const g = new THREE.CylinderGeometry(0.4, 5, 46, 20, 1, true); g.translate(0, -23, 0); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; varying vec3 n, e; void main(){ v = uv; n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); e = -normalize(p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 v; varying vec3 n, e; void main(){ float f = pow(abs(dot(normalize(n), e)), 1.6); gl_FragColor = vec4(vec3(1., .86, .55) * f * pow(v.y, 1.6) * .5, 1.); }' })); m.rotation.y = s; this.beam.add(m); } this.beam.position.set(L.x, 13.1, L.z); this.root.add(this.beam); this.beamLight = additive(0xffe0a0, 9, 0.8); this.beamLight.position.copy(this.beam.position); this.root.add(this.beamLight); this.beam.visible = this.beamLight.visible = false;
    const B = props.find((p) => p.kind === 'bloom'), pet = new THREE.Group(); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(0.42, 10, 8); g.scale(0.42, 1.2, 0.12); g.translate(0, 0.48, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: r ? 0xf6f0ff : 0xc8b8ff })); m.rotation.order = 'YXZ'; m.rotation.y = (i / 9) * 6.2832 + r * 0.35; m.userData.r = r; pet.add(m); } pet.position.set(B.x, 1.4, B.z); this.bloom = pet; this.bloomGlow = additive(0xb0a0ff, 6, 0); this.bloomGlow.position.set(B.x, 1.8, B.z); this.root.add(pet, this.bloomGlow); this.bloomK = 0; this.bloomOpen = 0;
    // The two plates and the chest of every echo lock.
    const M = materials(), ring = new THREE.RingGeometry(0.98, 1.1, 40), top = new THREE.CylinderGeometry(0.8, 0.9, 0.1, 32), brass = M.brass.clone(); brass.vertexColors = false; brass.color.set(0xe8b45a); brass.roughness = 0.62; brass.metalness = 0.55;
    this.twins = TWINS.map((t) => { const pl = [t.a, t.b].map(([x, z]) => { const a = new THREE.Mesh(top, brass), r = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xffc468, transparent: true, opacity: 0.4 })); a.position.set(x, 0.05, z); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.04, z); this.root.add(a, r); return { a, r }; }); const c = chest(); c.position.set(t.chest[0], 0, t.chest[1]); this.root.add(c); return { ...t, pl, c, k: 0, open: false }; });
  }
  // The pools of light on the ground, the soft air round the lamps, and the grass.
  #shine(props) {
    const strung = props.filter((p) => p.kind === 'string').flatMap((p) => [-0.3, 0, 0.3].map((t) => ({ x: p.x + Math.cos(p.rot) * p.len * t, z: p.z - Math.sin(p.rot) * p.len * t, y: 4, k: 8, c: new THREE.Color(0xffb060) })));
    bakePools([...this.lights.filter((l) => l.kind !== 'lantern'), ...strung], props.filter((p) => { const k = KINDS[p.kind]; return k && (k.r || k.w) && p.kind !== 'lantern'; }).map((p) => { const k = KINDS[p.kind]; return { x: p.x, z: p.z, rot: p.rot, r: k.r, w: k.w, d: k.d }; }), BOUNDS);
    const soft = { lamp: [2.9, 4, 1], stall: [2.6, 2.7], tent: [3.2, 3], door: [3, 2.8], carousel: [7, 4.5], bandstand: [4, 3], station: [3.4, 3.2], bigtent: [7, 6], arch: [3.4, 4.4], wagon: [2.4, 2.4], counter: [3, 2.8], organ: [2.6, 3.2], bottles: [2.6, 2.6] };
    this.haze = haze([...this.lights.filter((l) => soft[l.kind]).map((l) => ({ x: l.x, z: l.z, y: soft[l.kind][1], size: soft[l.kind][0], cone: soft[l.kind][2], c: l.c })), ...strung.map((l) => ({ ...l, size: 2.6 }))]); this.root.add(this.haze);
    this.grass = blades(this.stage.lawn.material.userData.mask, BOUNDS); this.root.add(this.grass);
  }
  // The four brightest things near the player light the ground and the people.
  #lights(props) { const C = { lamp: [0xffb060, 4, 26], lantern: [0xffc060, 2.6, 40], stall: [0xff9a58, 2.7, 34], tent: [0xff9058, 3, 30], door: [0xe080ff, 2.6, 34], fire: [0xff7a30, 1.5, 70], carousel: [0xffa060, 4.5, 80], organ: [0xffb060, 3.4, 20], bandstand: [0xffb060, 3, 44], booth: [0xffb060, 2.4, 9], counter: [0xffa8e0, 2.8, 40], crystal: [0xa890ff, 2.2, 26], wagon: [0xffa058, 2.4, 26], fountain: [0x80d8d0, 1.6, 30], station: [0xffb060, 3.2, 46], tower: [0xffc880, 5, 90], bigtent: [0xff9058, 5, 90], greenhouse: [0xb0e080, 2.4, 34], hedgelong: [0xffb060, 1.7, 13], table: [0xffb060, 1.8, 18], mirror: [0xa890ff, 1.8, 18], striker: [0xffb060, 3.4, 26], bottles: [0xffa058, 2.8, 24], cups: [0xffb060, 2, 30], arch: [0xffc070, 4, 34], tree: [0xffb060, 2.6, 16] }; return props.filter((p) => C[p.kind]).map((p) => { const [c, y, k] = C[p.kind], o = p.kind === 'tower' || p.kind === 'bigtent' ? (p.kind === 'tower' ? 6 : 17) : p.kind === 'stall' || p.kind === 'door' || p.kind === 'wagon' || p.kind === 'tent' || p.kind === 'station' || p.kind === 'counter' || p.kind === 'bottles' || p.kind === 'booth' ? 2.6 : p.kind === 'organ' || p.kind === 'greenhouse' || p.kind === 'striker' ? 3.4 : 0; return { x: p.x + Math.sin(p.rot) * o, z: p.z + Math.cos(p.rot) * o, y, k, kind: p.kind, c: new THREE.Color(c) }; }); }
  light(dt, x, z) {
    const S = this.stage, L = [S.side[0], S.side[1], S.exit, S.fly]; if (!this.pick || Math.hypot(x - this.pick.x, z - this.pick.z) > 1.2) { const n = this.lights.map((l) => ({ l, d: Math.hypot(l.x - x, l.z - z) / Math.sqrt(l.k / 26) })).filter((o) => o.d < 15).sort((a, b) => a.d - b.d).slice(0, 4).map((o) => o.l); this.pick = { x, z, n }; for (const l of n) if (!L.some((q) => q.userData.l === l)) { const free = L.find((q) => !n.includes(q.userData.l) && q.intensity < 0.6); if (free) { free.userData.l = l; free.position.set(l.x, l.y, l.z); free.color.copy(l.c); free.distance = 15; free.decay = 1.6; free.intensity = 0; } else this.pick.x = 1e9; } }
    for (const q of L) { const l = q.userData.l, on = l && this.pick.n.includes(l); q.intensity += ((on ? l.k * 1.5 * Math.min(1, Math.max(0.3, Math.hypot(l.x - x, l.z - z) / 4.5)) : 0) - q.intensity) * Math.min(1, dt * (on ? 3.5 : 7)); }
  }
  // A tree between the camera and the player, or right on top of the camera.
  hides(i) { const e = this.stage.eye, l = this.stage.look, dx = l.x - e.x, dz = l.z - e.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(0.92, ((i.x - e.x) * dx + (i.z - e.z) * dz) / L)); return L < 420 && Math.hypot(e.x + dx * t - i.x, e.z + dz * t - i.z) < 2.1; }
  cull(force) {
    const S = this.stage, c = S.eye, f = new THREE.Vector3().subVectors(S.look, S.eye), l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l; if (!force && Math.hypot(c.x - this.at.x, c.z - this.at.z) < 1.2 && fx * this.fx + fz * this.fz > 0.9985) return; this.at.copy(c); this.fx = fx; this.fz = fz;
    const half = Math.atan(Math.tan((S.cam.fov * Math.PI) / 360) * S.cam.aspect) + 0.12, ex = -Math.sin(half), co = Math.cos(half), q = this.far ?? 1;
    for (const s of this.sets) {
      let n = 0, k = 0; const leafy = s.kind === 'tree' || s.kind === 'poplar', far = s.far > 200 ? s.far : s.far * q, near = [], rest = [];
      for (const i of s.items) { if (leafy && this.hides(i)) continue; const dx = i.x - c.x, dz = i.z - c.z, d = Math.hypot(dx, dz); if (d > far + s.R) continue; const a = dx * fx + dz * fz, b = Math.abs(dx * fz - dz * fx); if (d > s.R + 3 && a * ex + b * co > s.R + 1) continue; (Math.hypot(i.x - S.look.x, i.z - S.look.z) < this.near + s.R ? near : rest).push(i); }
      for (const i of near) { for (const p of s.parts) p.setMatrixAt(n, i.m); n++; } k = n; for (const i of rest) { for (const p of s.parts) p.setMatrixAt(n, i.m); n++; }
      for (const p of s.parts) { p.count = n; p.nearN = s.far > 200 ? n : k; p.visible = n > 0; p.instanceMatrix.needsUpdate = true; if (n) { p.instanceMatrix.clearUpdateRanges(); p.instanceMatrix.addUpdateRange(0, n * 16); } }
    }
    for (const s of this.signs) { const v = Math.hypot(s.x - c.x, s.z - c.z) < 62; if (v && !s.g.material.map) { s.g.material.map = sign(s.text, s.col || '#5a1730'); s.g.material.needsUpdate = true; } s.g.visible = v; }
    for (const p of this.portals) p.visible = Math.hypot(p.position.x - c.x, p.position.z - c.z) < 80; for (const g of this.gates) g.o.visible = g.k < 0.98 && Math.hypot(g.a.x - c.x, g.a.z - c.z) < 80;
    for (const t of this.twins) { const v = Math.hypot(t.chest[0] - c.x, t.chest[1] - c.z) < 60; t.c.visible = v; for (const p of t.pl) p.a.visible = p.r.visible = v; } for (const h of this.hours) h.g.visible = h.h.visible = Math.hypot(h.g.position.x - c.x, h.g.position.z - c.z) < 75;
    this.carousel.userData.horses.forEach((h) => (h.visible = Math.hypot(this.carousel.position.x - c.x, this.carousel.position.z - c.z) < 60));
  }
  // left: seconds until midnight. train: where the nose is, or null.
  update(dt, t, x, z, { left = 300, train = null } = {}) {
    const k = (a, b, r) => a + (b - a) * Math.min(1, dt * r); this.t = t; for (const o of this.ticks) if (Math.hypot(o.x - x, o.z - z) < 150) o.f(t); this.tower.userData.time(left); this.portal.uniforms.t.value = t;
    for (const g of this.gates) { const w = g.shut ? 0 : 1; if (g.k !== w) { g.k = Math.abs(g.k - w) < 0.01 ? w : k(g.k, w, 1.6); g.o.position.y = -3.3 * g.k; if (g.k === 1) g.o.visible = false; } }
    for (const l of this.lanterns) { l.k = k(l.k, l.lit ? 1 : 0, 4); l.c.material.color.setRGB(0.22 + l.k * 1.5, 0.18 + l.k * 1.0, 0.28 + l.k * 0.4); l.h.material.opacity = l.k * (0.42 + Math.sin(t * 2.3 + l.x) * 0.06); }
    for (const h of this.hours) { h.k = k(h.k, h.on ? 1 : 0, 2); h.g.material.color.setRGB(0.42 + h.k * 1.7, 0.36 + h.k * 1.1, 0.56 - h.k * 0.1); h.g.position.y = 1.95 + Math.sin(t * 1.4 + h.hour) * 0.07 * h.k; h.h.material.opacity = h.k * 0.6; }
    for (const s of this.bob) for (const [n, i] of s.items.entries()) { i.m.elements[13] = -0.12 + Math.sin(t * 0.9 + n * 2 + i.x) * 0.07; } if (x > 20 && z > 0) { this.bobbed = (this.bobbed || 0) + 1; if (this.bobbed % 3 === 0) this.at.x = 1e9; }
    this.fire.forEach((s, i) => { const q = (t * 0.9 + i / 7) % 1; s.position.y = 0.5 + q * 1.9; s.position.x = -82 + Math.sin(t * 3 + i * 2) * 0.16 * (1 + q); s.scale.setScalar(2.6 * (1 - q * 0.75)); s.material.opacity = (1 - q) * 0.85; });
    this.beam.visible = this.beamLight.visible = !!this.beamOn; if (this.beamOn) this.beam.rotation.y = t * 0.45;
    this.bloomK = k(this.bloomK, this.bloomOpen, 0.9); for (const m of this.bloom.children) m.rotation.x = 0.12 + this.bloomK * (m.userData.r ? 1.0 : 0.62); this.bloom.scale.setScalar(0.55 + this.bloomK * 0.6); this.bloomGlow.material.opacity = 0.12 + this.bloomK * 0.7;
    this.train.visible = train !== null; if (train !== null) this.train.position.x = train;
    for (const w of this.twins) { w.k = k(w.k, w.open ? 1 : 0, 5); w.c.userData.lid.rotation.x = -w.k * 1.9; w.pl.forEach((p, i) => { const d = w.down?.[i]; p.a.position.y = d ? -0.01 : 0.05; p.r.material.opacity = w.open ? 0.12 : d ? 1 : 0.4 + Math.sin(t * 2.6) * 0.15; }); }
    { const u = this.grass.material.uniforms, S = this.stage, l = Math.hypot(S.look.x - S.eye.x, S.look.z - S.eye.z) || 1; u.t.value = t; u.uMe.value.set(x, z); u.uC.value.set(x + ((S.look.x - S.eye.x) / l) * 6, z + ((S.look.z - S.eye.z) / l) * 6); }
    this.light(dt, x, z); this.cull();
  }
  count() { let tris = 0, calls = 0; for (const s of this.sets) for (const p of s.parts) if (p.visible) { tris += p.count * p.tris; calls++; } return { tris: Math.round(tris), calls }; }
}

export function chest() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x7a3b2c, roughness: 0.6 }), gold = new THREE.MeshStandardMaterial({ color: 0xe0a850, metalness: 1, roughness: 0.3 }), lid = new THREE.Group(), add = (o, geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; };
  add(g, new THREE.BoxGeometry(1, 0.5, 0.66), wood, 0, 0.27, 0); for (const x of [-0.36, 0.36]) add(g, new THREE.BoxGeometry(0.1, 0.53, 0.7), gold, x, 0.27, 0); const c = new THREE.CylinderGeometry(0.33, 0.33, 1, 18, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); add(lid, c, wood, 0, 0, 0.33); for (const x of [-0.36, 0.36]) { const b = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 18, 1, false, 0, Math.PI); b.rotateZ(Math.PI / 2); add(lid, b, gold, x, 0, 0.33); } add(lid, new THREE.BoxGeometry(0.16, 0.2, 0.06), gold, 0, -0.02, 0.67); lid.position.set(0, 0.52, -0.33); g.add(lid); g.userData.lid = lid; return g;
}
export const AREA_LOOKS = Object.fromEntries(AREAS.map((a) => [a.id, { fog: new THREE.Color(a.fog) }]));
