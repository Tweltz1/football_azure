import * as THREE from 'three';
import { slope } from './heightfield.js';
import { REAL } from '../config.js';
import { groundColor, pathDist } from './biome.js';

// Ground cover that follows the player: grass tufts, flowers, ferns, pebbles and the odd stump
// or fallen log, everywhere on the map. The world is cut into 8 m cells. A fixed pool of
// instances covers the cells around the player, and only the cells that come into range are
// refilled as you walk, so the cost stays the same wherever you are.
const CELL = 8;

function hash(x, z, k = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(k, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function geo(pos, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
// Normals straight up, so thin blades take the light the same way the ground under them does.
function upNormals(g) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; }

function tuftGeometry() {
  const pos = [], col = [];
  const r = (i) => hash(i, 7, 3);
  // Thin blades in a loose clump (the realistic look); the chunky look used nine broad ones.
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + r(i) * 1.4, lean = 0.08 + r(i + 9) * 0.22, h = (REAL ? 0.2 : 0.26) + r(i + 20) * 0.3, w = REAL ? 0.035 : 0.1;
    const rad = 0.06 + r(i + 30) * 0.22, bx = Math.cos(a) * rad, bz = Math.sin(a) * rad, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    if (REAL) {
      // Each blade is three slim pieces that narrow to a point, so it can bow over in the wind.
      const hh = h * 1.25, lx = Math.cos(a) * lean, lz = Math.sin(a) * lean;
      const B0 = [bx - px, 0, bz - pz], B1 = [bx + px, 0, bz + pz], M0 = [bx - px * 0.62 + lx * 0.3, hh * 0.5, bz - pz * 0.62 + lz * 0.3], M1 = [bx + px * 0.62 + lx * 0.3, hh * 0.5, bz + pz * 0.62 + lz * 0.3], T = [bx + lx, hh, bz + lz];
      pos.push(...B0, ...B1, ...M0, ...B1, ...M1, ...M0, ...M0, ...M1, ...T);
      const lo = [0.74, 0.78, 0.74], mid = [0.96, 1.02, 0.88], top = [1.16, 1.22, 0.98];
      col.push(...lo, ...lo, ...mid, ...lo, ...mid, ...mid, ...mid, ...mid, ...top);
    } else {
      pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
      col.push(0.92, 0.92, 0.92, 0.92, 0.92, 0.92, 1.3, 1.38, 1.1);
    }
  }
  return upNormals(geo(pos, col));
}

function fernGeometry() {
  const pos = [], col = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + hash(i, 3, 5), L = 0.55 + hash(i, 4, 5) * 0.25, w = 0.16;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz * w, pz = dx * w;
    // each frond: a narrow diamond that rises and then droops at the tip
    const m = [dx * L * 0.5, 0.34, dz * L * 0.5], t = [dx * L, 0.2, dz * L];
    pos.push(0, 0.02, 0, m[0] + px, m[1], m[2] + pz, m[0] - px, m[1], m[2] - pz, m[0] + px, m[1], m[2] + pz, t[0], t[1], t[2], m[0] - px, m[1], m[2] - pz);
    col.push(0.5, 0.6, 0.4, 0.95, 1.2, 0.7, 0.95, 1.2, 0.7, 0.95, 1.2, 0.7, 1.2, 1.45, 0.8, 0.95, 1.2, 0.7);
  }
  return upNormals(geo(pos, col));
}

function flowerGeometry() {
  const pos = [], col = [];
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); };
  const stem = [0.25, 0.42, 0.14], white = [1, 1, 1], eye = [1.0, 0.82, 0.25];
  tri([-0.015, 0, 0], [0.015, 0, 0], [0, 0.34, 0], stem);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, b = a + 0.9;
    tri([0, 0.34, 0], [Math.cos(a) * 0.1, 0.38, Math.sin(a) * 0.1], [Math.cos(b) * 0.1, 0.38, Math.sin(b) * 0.1], white);
  }
  tri([-0.03, 0.37, -0.02], [0.03, 0.37, -0.02], [0, 0.37, 0.035], eye);
  return upNormals(geo(pos, col));
}

function pebbleGeometry() {
  const g = new THREE.DodecahedronGeometry(0.16, 0).toNonIndexed();
  g.scale(1.2, 0.55, 1);
  const n = g.attributes.position.count, col = new Float32Array(n * 3).fill(1);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function stumpGeometry() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.3, 0.4, 0.5, 7).toNonIndexed(); trunk.translate(0, 0.25, 0);
  const paint = (g, r, gr, b) => { const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = gr; c[i + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  parts.push(paint(trunk, 0.36, 0.26, 0.17));
  const top = new THREE.CylinderGeometry(0.27, 0.27, 0.03, 7).toNonIndexed(); top.translate(0, 0.51, 0); parts.push(paint(top, 0.78, 0.62, 0.4));
  for (const a of [0.4, 2.5, 4.4]) { const root = new THREE.ConeGeometry(0.13, 0.5, 4).toNonIndexed(); root.rotateZ(Math.PI / 2 + 0.5); root.translate(0.45, 0.1, 0); root.rotateY(a); parts.push(paint(root, 0.33, 0.24, 0.16)); }
  const pos = [], col = [];
  for (const p of parts) { pos.push(...p.attributes.position.array); col.push(...p.attributes.color.array); }
  return geo(pos, col);
}

export class Undergrowth {
  // heightAt(x, z) matches the drawn ground; blocked(x, z) is true inside buildings and other solid things.
  constructor(scene, { heightAt, blocked = () => false, wind, player, lite = false }) {
    this.heightAt = heightAt; this.blocked = blocked;
    this.N = lite ? 11 : 15;                 // cells across the pool (odd)
    const reach = (this.N - 1) / 2 * CELL;   // metres from the player to the edge of the pool
    const per = { tuft: lite ? 62 : 100, flower: 5, fern: 5, pebble: 3, stump: 1 };
    this.per = per;
    const mk = (g, n, opts = {}) => {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: opts.solid ? THREE.FrontSide : THREE.DoubleSide, roughness: 1, flatShading: !!opts.solid });
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.time = wind; sh.uniforms.player = player; sh.uniforms.reach = { value: reach };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float time;\nuniform vec3 player;\nuniform float reach;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
            float pd = length(ip.xz - player.xz);
            ${opts.solid ? '' : `// Gusts roll across the field: blades bow over together as each one passes, then spring back and shiver.
            float along = ip.x * 0.8 + ip.z * 0.6;
            float gust = sin(along * 0.16 - time * 1.5) * 0.5 + 0.5; gust *= gust;
            gust *= 0.45 + 0.55 * (sin(along * 0.031 + ip.z * 0.02 - time * 0.33) * 0.5 + 0.5);
            float bend = position.y * position.y * 2.0;
            float shiver = sin(time * 4.3 + ip.x * 1.7 + ip.z * 2.3) * 0.035 + sin(time * 2.1 + ip.z * 0.9) * 0.04;
            transformed.x += (0.8 * (0.05 + 0.3 * gust) + shiver) * bend; transformed.z += (0.6 * (0.05 + 0.3 * gust) + shiver * 0.7) * bend;
            transformed.y -= (0.05 + 0.3 * gust) * bend * 0.35;
            #ifdef USE_COLOR
              vColor.rgb *= 1.0 + gust * position.y * 0.45;
            #endif
            transformed.y *= mix(0.2, 1.0, smoothstep(0.5, 1.6, pd));`}
            transformed *= 1.0 - smoothstep(reach * 0.72, reach * 0.98, pd);`);
        // Blades are lit like the ground under them from both sides, never dark from behind.
        if (!opts.solid) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      };
      mat.customProgramCacheKey = () => 'undergrowth-' + (opts.solid ? 's' : 'b');
      const m = new THREE.InstancedMesh(g, mat, n * this.N * this.N);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3).fill(1), 3);
      m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!opts.cast && !lite; m.layers.set(1); m.raycast = () => {};
      m.userData.per = n;
      scene.add(m);
      return m;
    };
    this.mesh = {
      tuft: mk(tuftGeometry(), per.tuft), flower: mk(flowerGeometry(), per.flower), fern: mk(fernGeometry(), per.fern),
      pebble: mk(pebbleGeometry(), per.pebble, { solid: true }), stump: mk(stumpGeometry(), per.stump, { solid: true, cast: true }),
    };
    this.cells = new Array(this.N * this.N).fill(null);   // which world cell each slot holds
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this.center = [1e9, 1e9];
    this.pending = [];
  }

  // Call each frame with the player's position. Refills a few cells per frame so there is never a stall.
  show(on) { for (const m of Object.values(this.mesh)) m.visible = on; }
  update(x, z, budget = 24) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), h = (this.N - 1) / 2;
    if (cx !== this.center[0] || cz !== this.center[1]) {
      this.center = [cx, cz]; this.pending = [];
      for (let dz = -h; dz <= h; dz++) for (let dx = -h; dx <= h; dx++) {
        const wx = cx + dx, wz = cz + dz, slot = (((wz % this.N) + this.N) % this.N) * this.N + (((wx % this.N) + this.N) % this.N);
        const k = wx + ',' + wz;
        if (this.cells[slot] !== k) this.pending.push([slot, wx, wz, Math.max(Math.abs(dx), Math.abs(dz))]);
      }
      this.pending.sort((a, b) => a[3] - b[3]);
    }
    if (!this.pending.length) return;
    for (let n = 0; n < budget && this.pending.length; n++) { const [slot, wx, wz] = this.pending.shift(); this.#fill(slot, wx, wz); }
    for (const m of Object.values(this.mesh)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }

  #fill(slot, wx, wz) {
    this.cells[slot] = wx + ',' + wz;
    const M = this.M ||= new THREE.Matrix4(), Q = this.Q ||= new THREE.Quaternion(), S = this.S ||= new THREE.Vector3(), P = this.P ||= new THREE.Vector3();
    const up = this.up ||= new THREE.Vector3(0, 1, 0), c = this.c ||= new THREE.Color(), c2 = this.c2 ||= new THREE.Color();
    const x0 = wx * CELL, z0 = wz * CELL;
    // What grows here is read off the ground colour, so it always matches the land it stands on.
    const cy = this.heightAt(x0 + CELL / 2, z0 + CELL / 2), csl = slope(x0 + CELL / 2, z0 + CELL / 2);
    groundColor(x0 + CELL / 2, cy, z0 + CELL / 2, csl, c);
    const green = c.g > c.r * 1.08 && c.g > c.b * 1.2;      // meadow, forest floor, marsh
    const dry = !green && c.r > c.b * 1.25 && c.r < 0.6;     // dry grass, fields, red sand: sparse scrub
    const lush = hash(wx >> 2, wz >> 2, 11);                 // patches of thick and thin growth
    const flowers = hash(wx >> 1, wz >> 1, 12) > 0.72, ferny = hash(wx >> 1, wz >> 1, 13) > 0.42 && c.g < 0.32;
    const place = (kind, i, fn) => {
      const m = this.mesh[kind], idx = slot * m.userData.per + i;
      const px = x0 + hash(wx, wz, i * 5 + kind.length) * CELL, pz = z0 + hash(wx, wz, i * 5 + kind.length + 1) * CELL;
      const y = this.heightAt(px, pz);
      if (y < 1.25 || !fn(px, pz, y) || this.blocked(px, pz) || pathDist(px, pz) < 2.6) { m.setMatrixAt(idx, this.zero); return; }
      groundColor(px, y, pz, csl, c2);
      if (c2.r > c2.g * 1.02 && kind !== 'pebble') { m.setMatrixAt(idx, this.zero); return; }   // road, sand or rock right here
      const r1 = hash(wx, wz, i * 5 + 2 + kind.length), r2 = hash(wx, wz, i * 5 + 3 + kind.length);
      Q.setFromAxisAngle(up, r1 * 6.283);
      return { idx, m, px, pz, y, r1, r2 };
    };
    for (let i = 0; i < this.per.tuft; i++) {
      const t = place('tuft', i, () => (green ? i < this.per.tuft * (0.62 + lush * 0.38) : dry && i < 18));
      if (!t) continue;
      const k = (green ? 0.55 : 0.45) + t.r2 * t.r2 * 0.6;
      S.set(k * 1.3, k * (0.8 + t.r1 * 0.5), k * 1.3); P.set(t.px, t.y - 0.04, t.pz);
      t.m.setMatrixAt(t.idx, M.compose(P, Q, S));
      const v = 1.05 + t.r1 * 0.3; t.m.setColorAt(t.idx, c2.setRGB(c2.r * v, c2.g * v, c2.b * v * 0.9));
    }
    const FL = [0xf4e9a8, 0xf2f2f2, 0xc9a6e6, 0xf2a6a0, 0x9fc4f0, 0xf0c040];
    for (let i = 0; i < this.per.flower; i++) {
      const t = place('flower', i, () => green && flowers);
      if (!t) continue;
      S.setScalar(0.9 + t.r2 * 0.8); P.set(t.px, t.y, t.pz);
      t.m.setMatrixAt(t.idx, M.compose(P, Q, S));
      t.m.setColorAt(t.idx, c2.set(FL[Math.floor(hash(wx >> 1, wz >> 1, 14) * 3 + t.r1 * 3) % FL.length]));
    }
    for (let i = 0; i < this.per.fern; i++) {
      const t = place('fern', i, () => green && ferny);
      if (!t) continue;
      S.setScalar(0.6 + t.r2 * 0.55); P.set(t.px, t.y, t.pz);
      t.m.setMatrixAt(t.idx, M.compose(P, Q, S));
      const v = 1.05 + t.r1 * 0.3; t.m.setColorAt(t.idx, c2.setRGB(c.r * v * 0.8, c.g * v, c.b * v * 0.8));
    }
    for (let i = 0; i < this.per.pebble; i++) {
      const t = place('pebble', i, () => hash(wx, wz, 30 + i) > (green ? 0.7 : 0.35));
      if (!t) continue;
      const k = 0.6 + t.r2 * 1.6; S.set(k, k * (0.7 + t.r1 * 0.6), k); P.set(t.px, t.y - 0.03, t.pz);
      t.m.setMatrixAt(t.idx, M.compose(P, Q, S));
      const v = 0.42 + t.r1 * 0.2; t.m.setColorAt(t.idx, c2.setRGB(v, v * 0.97, v * 0.92).lerp(c, 0.25));
    }
    const t = place('stump', 0, () => green && c.g < 0.3 && hash(wx, wz, 40) > 0.9);
    if (t) { S.setScalar(0.9 + t.r2 * 0.6); P.set(t.px, t.y - 0.05, t.pz); t.m.setMatrixAt(t.idx, M.compose(P, Q, S)); t.m.setColorAt(t.idx, c2.setRGB(1, 1, 1)); }
  }
}
