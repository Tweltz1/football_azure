import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { REAL } from '../config.js';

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

// Realistic look: each cloud is a heap of soft puffs that always face the camera, lit from above,
// drawn in one call. Puffs are sorted far to near once a second so they blend cleanly.
function softClouds(count, r) {
  const PUFFS = 9, n = count * PUFFS;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const off = new Float32Array(n * 4), seed = new Float32Array(n);
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  geo.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, sunCol: { value: new THREE.Color(1, 0.95, 0.85) } },
    vertexShader: `uniform vec3 sunDir; attribute vec4 aOff; attribute float aSeed; varying vec2 vUv; varying float vSeed; varying float vH; varying vec3 vSun;
      void main() { vUv = position.xy; vSeed = aSeed; vH = aOff.y; vSun = normalize((viewMatrix * vec4(sunDir, 0.0)).xyz);
        vec4 mv = viewMatrix * vec4(aOff.xyz, 1.0);
        mv.xy += position.xy * aOff.w * vec2(1.0, 0.62);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision highp float; uniform vec3 sunCol; varying vec2 vUv; varying float vSeed; varying float vH; varying vec3 vSun;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 p = vUv; float d = length(p);
        float n = noise(p * 2.3 + vSeed * 17.0) * 0.5 + noise(p * 5.1 + vSeed * 31.0) * 0.3 + noise(p * 11.0 + vSeed * 7.0) * 0.2;
        float a = smoothstep(1.0, 0.25, d + (n - 0.5) * 0.6);
        if (a < 0.01) discard;
        // Each puff is shaded as a lumpy ball: the side facing the sun is bright and warm, the far
        // side and the underside fall into soft blue-grey, and thin edges toward the sun glow.
        vec3 nrm = normalize(vec3(p * 0.9 + (n - 0.5) * 0.5, sqrt(max(0.05, 1.0 - d * d))));
        float sunLit = clamp(dot(nrm, vSun) * 0.6 + 0.45, 0.0, 1.0);
        float lit = clamp(sunLit * 0.75 + 0.3 + p.y * 0.3 + (n - 0.5) * 0.25, 0.0, 1.0);
        vec3 c = mix(vec3(0.56, 0.62, 0.74), vec3(1.0, 0.98, 0.95) * mix(vec3(1.0), sunCol, 0.35), lit);
        float rim = pow(1.0 - a, 2.0) * smoothstep(0.0, 0.6, dot(normalize(vec3(p, 0.0)), vSun) + 0.2);
        c += sunCol * rim * 0.55;
        gl_FragColor = vec4(c, a * 0.92);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.layers.set(1); mesh.renderOrder = -5;
  const items = [];
  for (let i = 0; i < count; i++) {
    const puffs = [];
    const len = 150 + r() * 260;
    for (let k = 0; k < PUFFS; k++) {
      const t = k / (PUFFS - 1) - 0.5, mid = 1 - Math.abs(t) * 1.5;
      puffs.push({ dx: t * len + (r() - 0.5) * 60, dy: mid * (20 + r() * 55), dz: (r() - 0.5) * 110, s: 85 + mid * 95 + r() * 50, seed: r() });
    }
    items.push({ x: (r() - 0.5) * SPAN * 2, z: (r() - 0.5) * SPAN * 2, y: 430 + r() * 300, sp: 6 + r() * 6, puffs });
  }
  return { mesh, items, off, seed, PUFFS };
}

export class Clouds {
  constructor(scene, count = 26) {
    const r = mulberry32(9041);
    this.root = new THREE.Group(); scene.add(this.root);
    if (REAL) { this.soft = softClouds(count, r); this.root.add(this.soft.mesh); this.items = []; this.sortT = 0; return; }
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

  // Sun direction and colour for the cloud lighting (from the stage, each frame).
  light(dir, col) { if (!this.soft) return; const u = this.soft.mesh.material.uniforms; u.sunDir.value.copy(dir); u.sunCol.value.copy(col); }

  update(dt, cam, show = true) {
    this.root.visible = show;
    if (!show) return;
    if (this.soft) {
      const { items, off, seed, PUFFS, mesh } = this.soft, list = (this.list ||= []);
      list.length = 0;
      for (const it of items) {
        it.x += it.sp * dt;
        const dx = ((it.x - cam.x + SPAN) % (SPAN * 2) + SPAN * 2) % (SPAN * 2) - SPAN;
        const dz = ((it.z - cam.z + SPAN) % (SPAN * 2) + SPAN * 2) % (SPAN * 2) - SPAN;
        for (const p of it.puffs) list.push([cam.x + dx + p.dx, it.y + p.dy, cam.z + dz + p.dz, p.s, p.seed, (dx + p.dx) ** 2 + (dz + p.dz) ** 2]);
      }
      list.sort((a, b) => b[5] - a[5]);
      for (let i = 0; i < list.length; i++) { const p = list[i]; off[i * 4] = p[0]; off[i * 4 + 1] = p[1]; off[i * 4 + 2] = p[2]; off[i * 4 + 3] = p[3]; seed[i] = p[4]; }
      mesh.geometry.attributes.aOff.needsUpdate = true; mesh.geometry.attributes.aSeed.needsUpdate = true;
      void PUFFS;
      return;
    }
    for (const it of this.items) {
      it.x += it.sp * dt;
      // wrap around the player so the sky never empties
      const dx = ((it.x - cam.x + SPAN) % (SPAN * 2) + SPAN * 2) % (SPAN * 2) - SPAN;
      const dz = ((it.z - cam.z + SPAN) % (SPAN * 2) + SPAN * 2) % (SPAN * 2) - SPAN;
      it.m.position.set(cam.x + dx, it.y, cam.z + dz);
    }
  }
}
