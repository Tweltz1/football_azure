import * as THREE from 'three';
import { REAL } from '../config.js';
import { BUILDINGS } from '../data/world.js';
import { floraAt } from './biome.js';

// Small moving touches that make a place feel lived in: smoke puffing from the chimneys of
// nearby homes, and leaves drifting down when you stand among trees.
const CHIMNEY = { cabin: [1.5, 6.5, -1.6], shop: [1.5, 6.5, -1.4], burrow: [-1.45, 3.7, -0.5] };
const PUFFS = 5;

export class Wisps {
  constructor(scene, { groundAt, lite = false }) {
    this.groundAt = groundAt;
    this.root = new THREE.Group(); scene.add(this.root);
    this.stacks = BUILDINGS.filter((b) => CHIMNEY[b.type]).map((b) => {
      const [lx, ly, lz] = CHIMNEY[b.type], k = b.big ? 1.45 : 1, r = b.rot || 0;
      return { x: b.x + (lx * Math.cos(r) + lz * Math.sin(r)) * k, z: b.z + (-lx * Math.sin(r) + lz * Math.cos(r)) * k, h: ly * k, y: null };
    });
    const smoke = new THREE.MeshBasicMaterial({ color: 0xd9d6cf, transparent: true, opacity: 0.8, depthWrite: false });
    const pg = new THREE.IcosahedronGeometry(0.5, 0);
    this.maxStacks = lite ? 5 : 9;
    this.puffs = [];
    // Realistic look: soft round puffs that face the camera, instead of solid lumps.
    let soft = null;
    if (REAL) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      soft = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: 0xcfccc6, transparent: true, opacity: 0.55, depthWrite: false });
    }
    this.puffK = soft ? 1.9 : 1;
    for (let i = 0; i < this.maxStacks * PUFFS; i++) { const m = soft ? new THREE.Sprite(soft) : new THREE.Mesh(pg, smoke); m.visible = false; m.raycast = () => {}; m.layers.set(1); this.root.add(m); this.puffs.push(m); }
    this.near = []; this.pick = 0;

    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute([-0.07, 0, 0, 0.07, 0, 0.03, 0, 0, 0.2], 3));
    lg.computeVertexNormals();
    this.leaves = [];
    const cols = [0xc8892a, 0x8aa83a, 0xd8b040, 0x6f9a3a, 0xb8602a];
    for (let i = 0; i < (lite ? 10 : 16); i++) {
      const m = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
      m.visible = false; m.raycast = () => {}; m.layers.set(1); this.root.add(m);
      this.leaves.push({ m, t: -i * 0.9, life: 0, x: 0, y: 0, z: 0, ph: i * 2.3 });
    }
    this.wooded = false;
  }

  update(dt, time, pos, show = true) {
    this.root.visible = show;
    if (!show) return;
    // Which chimneys are close enough to bother with (checked twice a second).
    if ((this.pick -= dt) <= 0) {
      this.pick = 0.5;
      this.near = this.stacks.filter((s) => Math.abs(s.x - pos.x) < 110 && Math.abs(s.z - pos.z) < 110)
        .sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z)).slice(0, this.maxStacks);
      for (const s of this.near) if (s.y === null) s.y = this.groundAt(s.x, s.z) + s.h;
      const y = this.groundAt(pos.x, pos.z), f = floraAt(pos.x, y, pos.z, 0);
      this.wooded = !!f && f.density > 0.25 && !['bush', 'scrub', 'cactus', 'dead'].includes(f.kind);
    }
    this.puffs.forEach((m, i) => {
      const s = this.near[Math.floor(i / PUFFS)];
      if (!s) { m.visible = false; return; }
      const p = (time * 0.16 + (i % PUFFS) / PUFFS + s.x * 0.37) % 1;
      m.visible = true;
      m.position.set(s.x + p * p * 2.4 + Math.sin(time * 0.8 + i) * 0.15 * p, s.y + p * 4.6, s.z + p * 0.9);
      m.scale.setScalar(this.puffK * (0.35 + p * 1.5) * Math.min(1, p * 6) * Math.min(1, (1 - p) * 2.2));
      m.rotation.set(i, time * 0.3 + i, 0);
    });
    for (const l of this.leaves) {
      l.t += dt;
      if (l.t < 0) continue;
      if (l.life <= 0) {
        if (!this.wooded) { l.m.visible = false; l.t = -1 - Math.random() * 2; continue; }
        const a = Math.random() * 6.283, d = 2 + Math.random() * 11;
        l.x = pos.x + Math.cos(a) * d; l.z = pos.z + Math.sin(a) * d;
        l.g = this.groundAt(l.x, l.z); l.y = l.g + 4 + Math.random() * 4; l.life = 1; l.m.visible = true;
      }
      l.y -= dt * 0.75; l.x += Math.sin(time * 1.3 + l.ph) * dt * 0.6 + dt * 0.25; l.z += Math.cos(time * 1.1 + l.ph) * dt * 0.5;
      l.m.position.set(l.x, l.y, l.z);
      l.m.rotation.set(time * 1.7 + l.ph, time * 0.9 + l.ph, Math.sin(time * 2 + l.ph));
      if (l.y <= l.g + 0.05) { l.life = 0; l.m.visible = false; l.t = -Math.random() * 3; }
    }
  }
}
