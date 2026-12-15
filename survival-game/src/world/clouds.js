import * as THREE from 'three';
import { mulberry32 } from './noise.js';

// Chunky fair-weather clouds drifting high over the map. Each is a few flattened lumps joined
// into one mesh, white on top and soft blue-grey underneath. They wrap around the player, so
// there is always sky to look at and nothing to load.
const SPAN = 5200;

function cloudGeometry(r) {
  const pos = [], col = [];
  const lumps = 4 + Math.floor(r() * 4);
  for (let i = 0; i < lumps; i++) {
    const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
    const s = 55 + r() * 70, ox = (i - lumps / 2) * 62 + r() * 30, oz = (r() - 0.5) * 80, oy = r() * 18;
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), yy = y < -0.15 ? -0.15 : y;        // flat bottoms
      pos.push(p.getX(k) * s * 1.25 + ox, yy * s * 0.55 + oy, p.getZ(k) * s + oz);
      const t = THREE.MathUtils.smoothstep(yy, -0.15, 0.7);
      col.push(0.69 + 0.31 * t, 0.76 + 0.24 * t, 0.86 + 0.14 * t);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export class Clouds {
  constructor(scene, count = 26) {
    const r = mulberry32(9041);
    this.root = new THREE.Group(); scene.add(this.root);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    const geos = [0, 1, 2, 3, 4].map(() => cloudGeometry(r));
    this.items = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geos[i % geos.length], mat);
      m.scale.setScalar(1.3 + r() * 1.8); m.rotation.y = r() * 6.28;
      m.frustumCulled = false; m.raycast = () => {}; m.layers.set(1);
      const it = { m, x: (r() - 0.5) * SPAN * 2, z: (r() - 0.5) * SPAN * 2, y: 430 + r() * 300, sp: 6 + r() * 6 };
      this.root.add(m); this.items.push(it);
    }
  }

  update(dt, cam, show = true) {
    this.root.visible = show;
    if (!show) return;
    for (const it of this.items) {
      it.x += it.sp * dt;
      // wrap around the player so the sky never empties
      const dx = ((it.x - cam.x + SPAN) % (SPAN * 2) + SPAN * 2) % (SPAN * 2) - SPAN;
      const dz = ((it.z - cam.z + SPAN) % (SPAN * 2) + SPAN * 2) % (SPAN * 2) - SPAN;
      it.m.position.set(cam.x + dx, it.y, cam.z + dz);
    }
  }
}
