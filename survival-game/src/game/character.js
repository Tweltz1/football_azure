import * as THREE from 'three';

// Chunky boxy person with jointed limbs. Original look: rounded hood/hat, short coat.
const box = (w, h, d, c, y = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
  m.position.y = y; m.castShadow = true; m.receiveShadow = true;
  return m;
};

export const DEFAULT_LOOK = { skin: 0xe0b08a, hair: 0x5a3a22, shirt: 0x2f6f8f, pants: 0x4a4038, boots: 0x3a2a1e, hat: 0 };

export class Character {
  constructor(look = DEFAULT_LOOK) {
    this.look = { ...DEFAULT_LOOK, ...look };
    const L = this.look;
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    this.root = root; this.body = body;
    // Hips
    this.hips = new THREE.Group(); this.hips.position.y = 0.95; body.add(this.hips);
    const torso = box(0.62, 0.72, 0.36, L.shirt, 0.38); this.hips.add(torso);
    const belt = box(0.64, 0.1, 0.38, 0x2a2018, 0.04); this.hips.add(belt);
    this.torso = torso;
    // Head
    this.neck = new THREE.Group(); this.neck.position.y = 0.78; this.hips.add(this.neck);
    const head = box(0.42, 0.44, 0.42, L.skin, 0.24); this.neck.add(head);
    const hair = box(0.46, 0.16, 0.46, L.hair, 0.47); this.neck.add(hair);
    const back = box(0.46, 0.3, 0.1, L.hair, 0.3); back.position.z = -0.19; this.neck.add(back);
    for (const sx of [-1, 1]) { const eye = box(0.06, 0.07, 0.02, 0x1e1a18, 0.27); eye.position.set(sx * 0.1, 0.27, 0.215); this.neck.add(eye); }
    this.headParts = [head, hair, back];
    this.parts = { head, hair, back, torso, belt };
    // Arms
    this.arms = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 0.41, 0.66, 0); this.hips.add(sh);
      const upper = box(0.19, 0.4, 0.2, L.shirt, -0.18); sh.add(upper);
      const el = new THREE.Group(); el.position.y = -0.38; sh.add(el);
      const lower = box(0.17, 0.36, 0.18, L.shirt, -0.16); el.add(lower);
      const hand = box(0.15, 0.13, 0.15, L.skin, -0.38); el.add(hand);
      const grip = new THREE.Group(); grip.position.y = -0.4; el.add(grip);
      this.arms.push({ sh, el, grip, upper, lower, hand });
    }
    // Legs
    this.legs = [];
    for (const sx of [-1, 1]) {
      const hp = new THREE.Group(); hp.position.set(sx * 0.16, 0, 0); this.hips.add(hp);
      const thigh = box(0.24, 0.46, 0.26, L.pants, -0.22); hp.add(thigh);
      const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
      const shin = box(0.22, 0.4, 0.24, L.pants, -0.18); kn.add(shin);
      const boot = box(0.24, 0.14, 0.34, L.boots, -0.42); boot.position.z = 0.04; kn.add(boot);
      this.legs.push({ hp, kn, thigh, shin, boot });
    }
    this.toolSlot = this.arms[1].grip;
    this.state = 'idle';
    this.phase = 0;
    this.tool = null;
  }

  // Show worn armour: gear = { head, body, legs, hands, feet, shield } of { color, metal }.
  setGear(gear) {
    for (const m of this.gearMeshes || []) m.parent.remove(m);
    this.gearMeshes = [];
    const L = this.look;
    const gmat = (g) => new THREE.MeshStandardMaterial({ color: new THREE.Color(g.color ?? 0x888888).multiplyScalar(g.metal ? 0.78 : 0.9), roughness: g.metal ? 0.5 : 0.85, metalness: g.metal ? 0.45 : 0, flatShading: true });
    const add = (parent, w, h, d, g, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gmat(g)); m.position.set(x, y, z); m.castShadow = true;
      parent.add(m); this.gearMeshes.push(m); return m;
    };
    const setC = (mesh, c, k = 1) => mesh.material.color.setHex(c ?? 0x888888).multiplyScalar(k);
    const { head, hair, back } = this.parts;
    hair.visible = back.visible = !gear.head;
    if (gear.head) {
      if (gear.head.metal) { add(this.neck, 0.5, 0.34, 0.5, gear.head, 0, 0.42, -0.01); add(this.neck, 0.08, 0.2, 0.06, gear.head, 0, 0.3, 0.24); add(this.neck, 0.34, 0.05, 0.04, { color: 0x151515 }, 0, 0.34, 0.25); add(this.neck, 0.52, 0.26, 0.1, gear.head, 0, 0.28, -0.22); }
      else { add(this.neck, 0.5, 0.3, 0.5, gear.head, 0, 0.44, -0.02); add(this.neck, 0.5, 0.36, 0.12, gear.head, 0, 0.26, -0.22); }
    }
    setC(this.torso, gear.body ? gear.body.color : L.shirt, gear.body?.metal ? 0.78 : 1);
    if (gear.body) add(this.hips, 0.66, 0.08, 0.4, { color: new THREE.Color(gear.body.color ?? 0x888888).multiplyScalar(0.55).getHex(), metal: gear.body.metal }, 0, 0.7, 0);
    for (const a of this.arms) { setC(a.upper, gear.body ? gear.body.color : L.shirt); setC(a.lower, L.shirt); setC(a.hand, gear.hands ? gear.hands.color : L.skin); }
    if (gear.body) {
      this.torso.material.metalness = gear.body.metal ? 0.45 : 0; this.torso.material.roughness = gear.body.metal ? 0.5 : 0.85;
      if (gear.body.metal) for (const sx of [-1, 1]) add(this.hips, 0.26, 0.14, 0.3, gear.body, sx * 0.42, 0.72, 0);
    } else { this.torso.material.metalness = 0; this.torso.material.roughness = 0.8; }
    for (const l of this.legs) {
      setC(l.thigh, gear.legs ? gear.legs.color : L.pants, gear.legs?.metal ? 0.78 : 1); setC(l.shin, gear.legs ? gear.legs.color : L.pants, gear.legs?.metal ? 0.78 : 1);
      setC(l.boot, gear.feet ? gear.feet.color : L.boots);
      for (const m of [l.thigh, l.shin]) { m.material.metalness = gear.legs?.metal ? 0.45 : 0; m.material.roughness = gear.legs?.metal ? 0.5 : 0.8; }
    }
    if (gear.shield) {
      const sh = add(this.arms[0].el, 0.08, 0.62, 0.52, gear.shield, -0.14, -0.2, 0.05);
      add(sh, 0.04, 0.16, 0.16, { color: 0x2a2a2a, metal: true }, -0.05, 0, 0);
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
    const speed = s === 'run' ? 11 : s === 'walk' ? 8 : 5;
    this.phase += dt * speed;
    const p = this.phase;
    const [la, ra] = this.arms, [ll, rl] = this.legs;
    const reset = (o) => o.rotation.set(0, 0, 0);
    [la.sh, ra.sh, la.el, ra.el, ll.hp, rl.hp, ll.kn, rl.kn, this.hips, this.neck].forEach(reset);
    this.hips.position.y = 0.95;
    this.body.rotation.x = 0;
    if (s === 'walk' || s === 'run') {
      const a = s === 'run' ? 0.85 : 0.6;
      ll.hp.rotation.x = Math.sin(p) * a; rl.hp.rotation.x = -Math.sin(p) * a;
      ll.kn.rotation.x = Math.max(0, -Math.sin(p - 0.6)) * a * 1.2; rl.kn.rotation.x = Math.max(0, Math.sin(p - 0.6)) * a * 1.2;
      la.sh.rotation.x = -Math.sin(p) * a * 0.8; ra.sh.rotation.x = Math.sin(p) * a * 0.8;
      la.el.rotation.x = -0.3; ra.el.rotation.x = -0.3;
      this.hips.position.y = 0.95 + Math.abs(Math.cos(p)) * 0.05;
      if (s === 'run') this.body.rotation.x = 0.12;
    } else if (s === 'chop' || s === 'mine' || s === 'attack') {
      // Slow wind-up, fast strike. One strike every ~1.8 s (attack: faster).
      const T = s === 'attack' ? 1.2 : 1.8;
      const c = ((this.phase / speed) % T) / T;
      const raise = c < 0.72 ? Math.sin((c / 0.72) * Math.PI / 2) : 1 - Math.min(1, (c - 0.72) / 0.12);
      ra.sh.rotation.x = -2.6 * raise + 0.45 * (1 - raise) * (c > 0.72 ? 1 : 0);
      ra.el.rotation.x = -0.7 * raise;
      la.sh.rotation.x = ra.sh.rotation.x * (s === 'attack' ? 0.2 : 0.85);
      la.el.rotation.x = -0.5;
      la.sh.rotation.z = 0.2;
      this.hips.rotation.x = c > 0.72 && c < 0.9 ? 0.12 : 0.0;
      if (s === 'mine') this.body.rotation.x = 0.08;
      ll.hp.rotation.x = 0.25; rl.hp.rotation.x = -0.2; rl.kn.rotation.x = 0.2;
      this.strikePhase = c;
    } else if (s === 'fish') {
      ra.sh.rotation.x = -1.0 + Math.sin(p * 0.4) * 0.05; ra.el.rotation.x = -0.5;
      la.sh.rotation.x = -0.8; la.el.rotation.x = -0.6; la.sh.rotation.z = -0.3;
    } else if (s === 'cook') {
      ll.hp.rotation.x = -1.4; ll.kn.rotation.x = 1.6; rl.hp.rotation.x = -0.2; rl.kn.rotation.x = 1.9;
      this.hips.position.y = 0.6;
      ra.sh.rotation.x = -0.9 + Math.sin(p * 0.6) * 0.15; ra.el.rotation.x = -0.4;
      la.sh.rotation.x = -0.6;
    } else if (s === 'dead') {
      this.body.rotation.x = -Math.PI / 2; this.hips.position.y = 0.25;
    } else {
      this.hips.position.y = 0.95 + Math.sin(p * 0.4) * 0.012;
      la.sh.rotation.z = 0.06; ra.sh.rotation.z = -0.06;
    }
    // Mirror arm z rotations so they read naturally.
    la.sh.rotation.z = la.sh.rotation.z || 0.05; ra.sh.rotation.z = ra.sh.rotation.z || -0.05;
  }
}
