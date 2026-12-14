import * as THREE from 'three';

// Small living things around the player: birds wheeling overhead, butterflies over the
// grass by day, fireflies at dusk and night. Cheap: a handful of tiny meshes that follow you.

function wingGeo(span, chord) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, chord * 0.5, 0, 0, -chord * 0.5, span, 0, -chord * 0.1], 3));
  g.computeVertexNormals();
  return g;
}

export class Ambient {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root);
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a2622, side: THREE.DoubleSide });
    const wg = wingGeo(0.75, 0.42);
    this.birds = [];
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Group();
      const l = new THREE.Mesh(wg, birdMat), r = new THREE.Mesh(wg, birdMat); r.scale.x = -1;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.6, 4), birdMat); body.rotation.x = Math.PI / 2;
      b.add(l, r, body); b.userData = { l, r, flock: i < 5 ? 0 : 1, ph: i * 1.7, rad: 14 + (i % 5) * 5, h: 26 + (i % 4) * 5, sp: 0.16 + (i % 3) * 0.03 };
      this.root.add(b); this.birds.push(b);
    }
    this.centers = [new THREE.Vector3(), new THREE.Vector3(40, 0, -30)];
    const cols = [0xf2c14e, 0xf0f0f0, 0xe0763a, 0x8fb6e8, 0xd98ac0];
    const bg = wingGeo(0.13, 0.16);
    this.flies = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide });
      const b = new THREE.Group(); const l = new THREE.Mesh(bg, m), r = new THREE.Mesh(bg, m); r.scale.x = -1; b.add(l, r);
      b.userData = { l, r, ox: (Math.random() - 0.5) * 44, oz: (Math.random() - 0.5) * 44, ph: Math.random() * 9, home: new THREE.Vector3(1e9, 0, 0) };
      this.root.add(b); this.flies.push(b);
    }
    const n = 46, pos = new Float32Array(n * 3);
    this.glowSeed = Array.from({ length: n }, () => [(Math.random() - 0.5) * 56, 0.4 + Math.random() * 2.2, (Math.random() - 0.5) * 56, Math.random() * 9]);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.glow = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xd8ff7a, size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.glow.frustumCulled = false; this.root.add(this.glow);
    this.glowHome = new THREE.Vector3(1e9, 0, 0);
  }

  // hour 0..24, ground(x, z) -> height, wet 0..1 (rain or fog keeps birds and butterflies down).
  update(dt, time, pos, hour, ground, wet = 0, hidden = false) {
    this.root.visible = !hidden;
    if (hidden) return;
    const day = hour > 6.2 && hour < 19.2, fair = wet < 0.45;
    // Each flock drifts after the player so there is usually one in the sky ahead.
    this.centers[0].lerp(new THREE.Vector3(pos.x + 18, 0, pos.z - 25), Math.min(1, dt * 0.05));
    this.centers[1].lerp(new THREE.Vector3(pos.x - 45, 0, pos.z + 30), Math.min(1, dt * 0.03));
    for (const b of this.birds) {
      const u = b.userData, c = this.centers[u.flock], a = time * u.sp + u.ph;
      b.visible = day && fair;
      if (!b.visible) continue;
      b.position.set(c.x + Math.cos(a) * u.rad, pos.y + u.h + Math.sin(a * 2.3) * 1.5, c.z + Math.sin(a) * u.rad * 0.8);
      b.rotation.y = -a; b.rotation.z = -0.25;
      const f = Math.sin(time * 5.5 + u.ph) * 0.55 * (0.5 + 0.5 * Math.sin(time * 0.4 + u.ph)); // flap, then glide
      u.l.rotation.z = f; u.r.rotation.z = -f;
    }
    for (const b of this.flies) {
      const u = b.userData;
      b.visible = day && fair;
      if (!b.visible) continue;
      // Re-seat a butterfly that has been left behind.
      if (Math.abs(u.home.x - pos.x) > 34 || Math.abs(u.home.z - pos.z) > 34) { u.home.set(pos.x + u.ox, 0, pos.z + u.oz); u.home.y = ground(u.home.x, u.home.z); }
      if (u.home.y < 0.4) { b.visible = false; continue; }
      const a = time * 0.7 + u.ph;
      b.position.set(u.home.x + Math.sin(a) * 2.2 + Math.sin(a * 2.7) * 0.7, u.home.y + 0.7 + Math.sin(a * 3.1) * 0.35, u.home.z + Math.cos(a * 0.8) * 2.2);
      b.rotation.y = a * 1.3;
      const f = Math.abs(Math.sin(time * 11 + u.ph)) * 1.2;
      u.l.rotation.z = f; u.r.rotation.z = -f;
    }
    // Fireflies fade in at dusk.
    const night = hour < 5.5 || hour > 19.5 ? 1 : hour > 18.6 ? (hour - 18.6) / 0.9 : hour < 6.2 ? (6.2 - hour) / 0.7 : 0;
    this.glow.material.opacity = night * 0.9 * (fair ? 1 : 0.4);
    this.glow.visible = night > 0.02;
    if (this.glow.visible) {
      if (Math.abs(this.glowHome.x - pos.x) > 16 || Math.abs(this.glowHome.z - pos.z) > 16) this.glowHome.set(pos.x, pos.y, pos.z);
      const p = this.glow.geometry.attributes.position;
      for (let i = 0; i < this.glowSeed.length; i++) {
        const s = this.glowSeed[i], a = time * 0.5 + s[3];
        p.setXYZ(i, this.glowHome.x + s[0] + Math.sin(a) * 1.2, this.glowHome.y + s[1] + Math.sin(a * 1.7) * 0.4, this.glowHome.z + s[2] + Math.cos(a * 0.9) * 1.2);
      }
      p.needsUpdate = true;
    }
  }
}
