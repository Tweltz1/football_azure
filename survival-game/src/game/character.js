import * as THREE from 'three';

// Stylized human: real proportions, rounded limbs, a face, hands and hair, on a
// simple joint skeleton (hips > spine > neck, shoulder > elbow > hand, hip > knee).
// Smooth shading for people; the world stays chunky around them.

const SKINS = [0xf0c8a8, 0xe0b08a, 0xc8946a, 0xa8764e, 0x8a5a3a, 0x6a4430];
const HAIRS = [0x2a1a10, 0x4a2e1a, 0x6a4024, 0x9a6a3a, 0xc89a5a, 0xd8d0c0, 0x8a3a1a, 0x1a1a1a];
const STYLES = ['short', 'short', 'long', 'bun', 'tied', 'bald', 'curly'];

export const DEFAULT_LOOK = { skin: 0xe0b08a, hair: 0x5a3a22, shirt: 0x2f6f8f, pants: 0x4a4038, boots: 0x3a2a1e, style: 'short', beard: false };

const std = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const geoCache = new Map();
const cached = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
const cap = (r, len) => cached(`c${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 4, 10));
const sph = (r, ws = 14, hs = 10) => cached(`s${r}|${ws}`, () => new THREE.SphereGeometry(r, ws, hs));
const cyl = (r0, r1, h, n = 14) => cached(`y${r0}|${r1}|${h}|${n}`, () => new THREE.CylinderGeometry(r0, r1, h, n));
// Turned shapes for a body with real contours: [radius, y] pairs, bottom to top.
const lathe = (key, pts, seg = 18) => cached(key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
const TORSO = [[0, -0.05], [0.168, -0.04], [0.166, 0.05], [0.152, 0.14], [0.158, 0.22], [0.186, 0.32], [0.203, 0.4], [0.2, 0.46], [0.17, 0.51], [0.1, 0.55], [0.055, 0.565], [0, 0.57]];
const UPPER_ARM = [[0, -0.31], [0.048, -0.3], [0.054, -0.26], [0.064, -0.14], [0.072, -0.04], [0.06, 0.03], [0, 0.05]];
const FOREARM = [[0, -0.285], [0.038, -0.275], [0.042, -0.23], [0.058, -0.09], [0.056, -0.01], [0, 0.03]];
const THIGH = [[0, -0.445], [0.062, -0.435], [0.068, -0.38], [0.086, -0.22], [0.1, -0.08], [0.094, 0.01], [0, 0.05]];
const SHIN = [[0, -0.4], [0.044, -0.39], [0.047, -0.33], [0.07, -0.17], [0.074, -0.1], [0.064, -0.02], [0, 0.02]];

function hashLook(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = (n) => { h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h >>> 0) % 1000) / 1000 * n; };
  return { skin: SKINS[Math.floor(r(SKINS.length))], hair: HAIRS[Math.floor(r(HAIRS.length))], style: STYLES[Math.floor(r(STYLES.length))], beard: r(1) < 0.3, build: 0.92 + r(0.18) };
}

export class Character {
  constructor(look = {}) {
    const base = look.seed ? hashLook(look.seed) : {};
    this.look = { ...DEFAULT_LOOK, ...base, ...look };
    const L = this.look;
    const build = L.build || 1;
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    body.scale.set(build, 1, build);
    this.root = root; this.body = body;
    const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
    };
    const skinM = std(L.skin, 0.62), hairM = std(L.hair, 0.85), shirtM = std(L.shirt, 0.8), pantsM = std(L.pants, 0.85), bootM = std(L.boots, 0.7);
    const darkM = std(0x1c1816, 0.4), whiteM = std(0xf2efe8, 0.35), lipM = std(new THREE.Color(L.skin).multiplyScalar(0.75).getHex(), 0.6);

    // Hips and pelvis
    this.hips = new THREE.Group(); this.hips.position.y = 0.95; body.add(this.hips);
    const pelvis = mesh(sph(0.16), pantsM, this.hips, 0, 0.02, 0); pelvis.scale.set(1.25, 0.75, 0.85);
    const belt = mesh(cyl(0.19, 0.19, 0.07), std(0x2a2018, 0.5), this.hips, 0, 0.1, 0); belt.scale.z = 0.72;
    mesh(cached('buckle', () => new THREE.BoxGeometry(0.07, 0.06, 0.02)), std(0xc8a050, 0.3), this.hips, 0, 0.1, 0.14);
    // Spine: chest leans and twists separately from the hips.
    this.spine = new THREE.Group(); this.spine.position.y = 0.1; this.hips.add(this.spine);
    const torso = mesh(lathe('torso', TORSO, 22), shirtM, this.spine, 0, 0, 0); torso.scale.z = 0.64;
    const collar = mesh(cached('collar', () => new THREE.TorusGeometry(0.068, 0.018, 6, 16).rotateX(Math.PI / 2)), shirtM, this.spine, 0, 0.555, 0.005); collar.scale.z = 0.85;
    const hem = mesh(cyl(0.172, 0.182, 0.1, 18), shirtM, this.hips, 0, 0.02, 0); hem.scale.z = 0.7;
    this.torso = torso; this.shirtParts = [torso, collar, hem];
    // Neck and head
    mesh(cyl(0.055, 0.065, 0.12, 10), skinM, this.spine, 0, 0.56, 0.0);
    this.neck = new THREE.Group(); this.neck.position.y = 0.6; this.spine.add(this.neck); this.neck.scale.setScalar(1.02);
    const head = mesh(sph(0.135, 18, 14), skinM, this.neck, 0, 0.14, 0.0); head.scale.set(0.98, 1.12, 1.02);
    const jaw = mesh(sph(0.1, 14, 10), skinM, this.neck, 0, 0.065, 0.035); jaw.scale.set(0.95, 0.7, 0.9);
    mesh(cached('nose', () => new THREE.ConeGeometry(0.022, 0.06, 6).rotateX(Math.PI / 2)), skinM, this.neck, 0, 0.13, 0.145);
    for (const sx of [-1, 1]) {
      mesh(sph(0.03, 8, 6), skinM, this.neck, sx * 0.133, 0.135, 0).scale.set(0.5, 1, 0.8);
      const eye = mesh(sph(0.024, 10, 8), whiteM, this.neck, sx * 0.05, 0.165, 0.115); eye.scale.z = 0.6;
      mesh(sph(0.013, 8, 6), darkM, this.neck, sx * 0.05, 0.165, 0.13);
      const brow = mesh(cached('brow', () => new THREE.BoxGeometry(0.05, 0.012, 0.015)), hairM, this.neck, sx * 0.05, 0.2, 0.125); brow.rotation.z = -sx * 0.12;
    }
    const mouth = mesh(cached('mouth', () => new THREE.BoxGeometry(0.05, 0.01, 0.01)), lipM, this.neck, 0, 0.085, 0.13);
    // Hair styles
    const hair = new THREE.Group(); this.neck.add(hair);
    const capG = cached('haircap', () => new THREE.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
    if (L.style !== 'bald') {
      const capM = mesh(capG, hairM, hair, 0, 0.16, -0.012); capM.scale.set(1.0, 1.08, 1.06); capM.rotation.x = -0.25;
      if (L.style === 'curly') for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(sph(0.05, 8, 6), hairM, hair, Math.cos(a) * 0.11, 0.25 + Math.sin(i) * 0.02, Math.sin(a) * 0.1 - 0.02); }
      if (L.style === 'long') { const back = mesh(cap(0.11, 0.18), hairM, hair, 0, 0.06, -0.08); back.scale.set(1.15, 1, 0.55); }
      if (L.style === 'bun') mesh(sph(0.06, 10, 8), hairM, hair, 0, 0.26, -0.11);
      if (L.style === 'tied') { const t = mesh(cap(0.03, 0.14), hairM, hair, 0, 0.08, -0.15); t.rotation.x = 0.3; }
    }
    if (L.beard) { const b = mesh(sph(0.1, 12, 8), hairM, this.neck, 0, 0.06, 0.05); b.scale.set(0.95, 0.75, 0.85); mouth.visible = false; }
    this.parts = { head, hair, back: new THREE.Object3D(), torso, belt };
    this.headParts = [head, hair];
    // Arms
    this.arms = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 0.235, 0.48, 0); this.spine.add(sh);
      mesh(sph(0.078), shirtM, sh, 0, -0.01, 0).scale.set(1.05, 0.95, 1);
      const upper = mesh(lathe('uarm', UPPER_ARM), shirtM, sh, 0, 0, 0); upper.scale.z = 0.92;
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
      const lower = mesh(lathe('farm', FOREARM), skinM, el, 0, 0, 0); lower.scale.x = 0.9;
      const cuff = mesh(cyl(0.062, 0.064, 0.07, 12), shirtM, el, 0, -0.03, 0);
      // Hand: flat palm facing the body, fingers together, thumb forward.
      const hand = mesh(sph(0.05, 12, 8), skinM, el, 0, -0.315, 0.005); hand.scale.set(0.55, 1.05, 0.95);
      mesh(sph(0.045, 10, 8), skinM, el, 0, -0.37, 0.008).scale.set(0.45, 0.95, 0.85);
      const thumb = mesh(cap(0.016, 0.045), skinM, el, -sx * 0.012, -0.315, 0.045); thumb.rotation.x = 0.5;
      const grip = new THREE.Group(); grip.position.y = -0.35; el.add(grip);
      this.arms.push({ sh, el, grip, upper, lower, hand, cuff });
    }
    // Legs
    this.legs = [];
    for (const sx of [-1, 1]) {
      const hp = new THREE.Group(); hp.position.set(sx * 0.1, -0.02, 0); this.hips.add(hp);
      const thigh = mesh(lathe('thigh', THIGH), pantsM, hp, 0, 0, 0); thigh.scale.z = 0.95;
      const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
      const shin = mesh(lathe('shin', SHIN), pantsM, kn, 0, 0, 0); shin.scale.z = 0.95;
      const boot = mesh(cap(0.058, 0.15), bootM, kn, 0, -0.45, 0.045); boot.rotation.x = Math.PI / 2; boot.scale.set(1.05, 1, 0.68);
      mesh(cyl(0.062, 0.058, 0.13, 12), bootM, kn, 0, -0.37, 0);
      this.legs.push({ hp, kn, thigh, shin, boot });
    }
    this.toolSlot = this.arms[1].grip;
    this.state = 'idle';
    this.phase = 0;
    this.blink = Math.random() * 4;
    this.eyes = [];
    this.tool = null;
  }

  // Show worn armour: gear = { head, body, legs, hands, feet, shield } of { color, metal }.
  setGear(gear) {
    for (const m of this.gearMeshes || []) m.parent.remove(m);
    this.gearMeshes = [];
    const L = this.look;
    const gmat = (g) => new THREE.MeshStandardMaterial({ color: new THREE.Color(g.color ?? 0x888888).multiplyScalar(g.metal ? 0.8 : 0.92), roughness: g.metal ? 0.42 : 0.85, metalness: g.metal ? 0.55 : 0 });
    const add = (parent, geo, g, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, gmat(g)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
      parent.add(m); this.gearMeshes.push(m); return m;
    };
    const setM = (mesh, c, metal) => { mesh.material.color.setHex(c ?? 0x888888).multiplyScalar(metal ? 0.8 : 1); mesh.material.metalness = metal ? 0.55 : 0; mesh.material.roughness = metal ? 0.42 : 0.8; };
    this.parts.hair.visible = !gear.head;
    if (gear.head) {
      const dome = new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
      add(this.neck, dome, gear.head, 0, 0.15, -0.005, 1, 1.12, 1.08);
      if (gear.head.metal) {
        add(this.neck, new THREE.BoxGeometry(0.03, 0.12, 0.03), gear.head, 0, 0.15, 0.17);
        for (const sx of [-1, 1]) add(this.neck, new THREE.BoxGeometry(0.03, 0.14, 0.12), gear.head, sx * 0.15, 0.08, 0.02);
        add(this.neck, new THREE.BoxGeometry(0.08, 0.06, 0.05), gear.head, 0, 0.33, -0.02);
      } else {
        add(this.neck, new THREE.CapsuleGeometry(0.12, 0.12, 4, 10), gear.head, 0, 0.06, -0.07, 1.25, 1, 0.6);
      }
    }
    const bodyC = gear.body ? gear.body.color : L.shirt, bm = !!gear.body?.metal;
    for (const p of this.shirtParts) setM(p, bodyC, bm);
    for (const a of this.arms) {
      setM(a.upper, bodyC, bm); setM(a.cuff, bodyC, bm); a.sh.children[0] && setM(a.sh.children[0], bodyC, bm);
      setM(a.hand, gear.hands ? gear.hands.color : L.skin, false);
      setM(a.lower, gear.hands ? gear.hands.color : L.skin, false);
    }
    if (gear.body && bm) {
      for (const sx of [-1, 1]) add(this.spine, new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), gear.body, sx * 0.25, 0.5, 0, 1.2, 0.9, 1.1);
      add(this.spine, new THREE.BoxGeometry(0.34, 0.04, 0.03), { color: new THREE.Color(gear.body.color ?? 0x888888).multiplyScalar(0.6).getHex(), metal: true }, 0, 0.3, 0.15);
    }
    for (const l of this.legs) {
      setM(l.thigh, gear.legs ? gear.legs.color : L.pants, !!gear.legs?.metal);
      setM(l.shin, gear.legs ? gear.legs.color : L.pants, !!gear.legs?.metal);
      setM(l.boot, gear.feet ? gear.feet.color : L.boots, false);
      if (l.kn.children[2]) setM(l.kn.children[2], gear.feet ? gear.feet.color : L.boots, false);
    }
    if (gear.shield) {
      const sh = add(this.arms[0].el, new THREE.CylinderGeometry(0.26, 0.26, 0.05, 14), gear.shield, -0.1, -0.16, 0.05);
      sh.rotation.z = Math.PI / 2;
      add(sh, new THREE.SphereGeometry(0.06, 10, 8), { color: 0x2a2a2a, metal: true }, 0, -0.03, 0);
    }
  }

  setTool(mesh) {
    if (this.tool) this.toolSlot.remove(this.tool);
    this.tool = mesh;
    if (mesh) this.toolSlot.add(mesh);
  }

  // state: idle | walk | run | chop | mine | fish | attack | cook | dead
  update(dt) {
    const s = this.state;
    // Legs cycle in step with ground speed so feet don't slide: one cycle = two steps.
    const v = this.moveSpeed ?? (s === 'run' ? 6.2 : 3.4);
    const run = s === 'run', moving = s === 'walk' || run;
    const stride = run ? 2.7 : 0.95 + 0.28 * v;
    const speed = moving ? (v / stride) * Math.PI * 2 : 5;
    this.phase += dt * speed;
    const p = this.phase;
    const [la, ra] = this.arms, [ll, rl] = this.legs;
    const reset = (o) => o.rotation.set(0, 0, 0);
    [la.sh, ra.sh, la.el, ra.el, ll.hp, rl.hp, ll.kn, rl.kn, this.hips, this.spine, this.neck].forEach(reset);
    this.hips.position.y = 0.95;
    this.body.rotation.set(0, 0, 0);
    if (moving) {
      // Hip swing sized to the stride; the leg is ~0.9 m long.
      const a = run ? 0.78 : Math.asin(Math.min(0.8, stride / 3.6));
      const sw = Math.sin(p);
      ll.hp.rotation.x = sw * a; rl.hp.rotation.x = -sw * a;
      // The knee folds while that leg swings forward (hip moving front), and
      // stays nearly straight while the foot is planted and pushing back.
      const kneeMax = run ? 1.75 : 1.0, plant = run ? 0.25 : 0.08;
      const bendL = Math.max(0, Math.sin(p - 1.25)), bendR = Math.max(0, Math.sin(p + Math.PI - 1.25));
      ll.kn.rotation.x = plant + bendL * bendL * kneeMax; rl.kn.rotation.x = plant + bendR * bendR * kneeMax;
      // Arms swing opposite the legs, from the shoulder, elbows soft.
      const arm = run ? 0.7 : a * 0.8;
      la.sh.rotation.x = -sw * arm; ra.sh.rotation.x = sw * arm;
      la.el.rotation.x = run ? -1.35 - sw * 0.2 : -0.18 - Math.max(0, -sw) * 0.35;
      ra.el.rotation.x = run ? -1.35 + sw * 0.2 : -0.18 - Math.max(0, sw) * 0.35;
      // Body is lowest when the feet are apart, highest passing over the planted foot.
      const up = Math.abs(Math.cos(p));
      this.hips.position.y = 0.95 - (run ? 0.06 : 0.025) + up * (run ? 0.06 : 0.03);
      this.hips.rotation.y = sw * (run ? 0.1 : 0.14); this.spine.rotation.y = -sw * (run ? 0.18 : 0.12);
      this.hips.rotation.z = -Math.cos(p) * (run ? 0.03 : 0.05);
      this.spine.rotation.z = Math.cos(p) * 0.02;
      this.spine.rotation.x = run ? 0.2 : 0.05;
      this.neck.rotation.x = run ? -0.14 : -0.03;
    } else if (s === 'chop' || s === 'mine' || s === 'attack') {
      // Slow wind-up with a twist, fast strike, short recovery.
      const T = s === 'attack' ? 1.2 : 1.8;
      const c = ((this.phase / speed) % T) / T;
      const raise = c < 0.68 ? Math.sin((c / 0.68) * Math.PI / 2) : Math.max(0, 1 - (c - 0.68) / 0.1);
      const follow = c > 0.68 && c < 0.9 ? Math.sin(((c - 0.68) / 0.22) * Math.PI) : 0;
      ra.sh.rotation.x = -2.5 * raise + 0.5 * follow;
      ra.el.rotation.x = -0.9 * raise - 0.1;
      la.sh.rotation.x = s === 'attack' ? -0.5 : ra.sh.rotation.x * 0.9;
      la.el.rotation.x = s === 'attack' ? -1.2 : -0.6;
      la.sh.rotation.z = 0.25;
      this.spine.rotation.y = -0.35 * raise + 0.25 * follow;
      this.spine.rotation.x = -0.12 * raise + 0.3 * follow + (s === 'mine' ? 0.12 : 0);
      this.hips.position.y = 0.92 - follow * 0.04;
      ll.hp.rotation.x = 0.3; ll.kn.rotation.x = 0.2; rl.hp.rotation.x = -0.25; rl.kn.rotation.x = 0.25;
      this.strikePhase = c;
    } else if (s === 'fish') {
      const bob = Math.sin(p * 0.4);
      ra.sh.rotation.x = -0.95 + bob * 0.05; ra.el.rotation.x = -0.55;
      la.sh.rotation.x = -0.75; la.el.rotation.x = -0.7; la.sh.rotation.z = -0.3;
      this.spine.rotation.x = 0.08; this.neck.rotation.x = 0.15;
      ll.hp.rotation.x = 0.15; rl.hp.rotation.x = -0.1;
    } else if (s === 'cook') {
      ll.hp.rotation.x = -1.5; ll.kn.rotation.x = 1.8; rl.hp.rotation.x = -0.4; rl.kn.rotation.x = 2.1;
      this.hips.position.y = 0.55;
      this.spine.rotation.x = 0.3; this.neck.rotation.x = 0.3;
      ra.sh.rotation.x = -0.9 + Math.sin(p * 0.6) * 0.15; ra.el.rotation.x = -0.5;
      la.sh.rotation.x = -0.6; la.el.rotation.x = -0.8;
    } else if (s === 'dead') {
      this.body.rotation.x = -Math.PI / 2; this.hips.position.y = 0.2;
      la.sh.rotation.z = 1.2; ra.sh.rotation.z = -0.9; ll.hp.rotation.x = 0.2; rl.kn.rotation.x = 0.5;
    } else {
      // Idle: breathing, weight shift, an occasional look around.
      const br = Math.sin(p * 0.45);
      this.hips.position.y = 0.95 + br * 0.006;
      this.spine.rotation.x = -0.02 + br * 0.015;
      this.hips.rotation.z = Math.sin(p * 0.12) * 0.03;
      ll.hp.rotation.z = Math.sin(p * 0.12) * 0.03; rl.hp.rotation.z = Math.sin(p * 0.12) * 0.03;
      this.neck.rotation.y = Math.sin(p * 0.09) * 0.35 * Math.max(0, Math.sin(p * 0.05));
      la.el.rotation.x = -0.12; ra.el.rotation.x = -0.12;
      la.sh.rotation.z = -0.08; ra.sh.rotation.z = 0.08;
    }
    la.sh.rotation.z = la.sh.rotation.z || -0.06; ra.sh.rotation.z = ra.sh.rotation.z || 0.06;
  }
}
