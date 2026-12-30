import * as THREE from 'three';
import { WORLD, height, POCKET, pocketAt } from './heightfield.js';
import { samplePatch, patchGeometry, makeTerrainMaterial } from './terrain.js';
import { floraAt } from './biome.js';
import { FLORA, treeMaterial } from './trees.js';
import { mulberry32 } from './noise.js';

export const CHUNK = 256;        // meters
const SEG = 64;                  // 4 m vertex spacing
const STEP = CHUNK / SEG;
// The height of the drawn ground (4 m triangles), which on steep slopes can sit metres off the true
// height; things standing on the ground use this so they don't float or sink.
export function meshHeight(x, z) {
  const i = Math.floor(x / STEP), j = Math.floor(z / STEP), tx = x / STEP - i, tz = z / STEP - j;
  const H = (a, b) => height(a * STEP, b * STEP);
  const a = H(i, j), b = H(i, j + 1), c = H(i + 1, j + 1), d = H(i + 1, j);
  return tx + tz <= 1 ? a + (d - a) * tx + (b - a) * tz : c + (b - c) * (1 - tx) + (d - c) * (1 - tz);
}
const RING = 3;                  // chunks loaded around the focus (Chebyshev)
const NEAR_TREES = 1;            // chunks around focus that use full-detail trees

// Loads terrain + scenery in 256 m pieces around the player, over a low-detail whole-map mesh.
export class WorldStreamer {
  constructor(scene, detailTex, { lite = false } = {}) {
    this.ring = lite ? 2 : RING;   // phones load a smaller patch of detailed ground
    this.scene = scene;
    this.mat = makeTerrainMaterial(detailTex);
    this.farMat = makeTerrainMaterial(detailTex, { far: true });
    this.chunks = new Map();
    this.queue = [];
    this.focus = new THREE.Vector2(1e9, 1e9);
    this.treeMat = treeMaterial();
    this.floraGeo = {};
    for (const [k, f] of Object.entries(FLORA)) this.floraGeo[k] = { near: f.geo(), far: f.far() };
    this.extraPerChunk = []; // callbacks(chunk) for gameplay objects
  }

  buildFar(onProgress) {
    const n = 256, s = (WORLD.half * 2) / n;
    const x0 = -WORLD.half, z0 = -WORLD.half;
    const h = samplePatch(x0, z0, n, s);
    // Room pads never show in the distance.
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * s, z = z0 + j * s; if (z > POCKET.z - 20 && pocketAt(x, z)) h[j * (n + 1) + i] = -8; }
    onProgress?.(0.5);
    const geo = patchGeometry(x0, z0, n, s, h, { forestTint: true });
    this.far = new THREE.Mesh(geo, this.farMat);
    this.far.receiveShadow = true;
    this.far.name = 'far-terrain';
    this.scene.add(this.far);
  }

  key(cx, cz) { return cx + ',' + cz; }

  setFocus(x, z, { immediate = false } = {}) {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    this.focusPos = { x, z };
    if (cx === this.focus.x && cz === this.focus.y && !immediate) return;
    this.focus.set(cx, cz);
    const want = new Set();
    const order = [];
    for (let dz = -this.ring; dz <= this.ring; dz++) for (let dx = -this.ring; dx <= this.ring; dx++) {
      const k = this.key(cx + dx, cz + dz);
      want.add(k);
      if (!this.chunks.has(k)) order.push([cx + dx, cz + dz, Math.max(Math.abs(dx), Math.abs(dz))]);
    }
    order.sort((a, b) => a[2] - b[2]);
    this.queue = order;
    for (const [k, c] of this.chunks) if (!want.has(k)) this.#unload(k, c);
    if (immediate) while (this.queue.length) this.#load(...this.queue.shift());
    this.#updateLods();
  }

  // Call each frame: loads a chunk or two without stalling.
  update(budgetMs = 6) {
    const t0 = performance.now();
    while (this.queue.length && performance.now() - t0 < budgetMs) {
      const [cx, cz] = this.queue.shift();
      if (!this.chunks.has(this.key(cx, cz))) this.#load(cx, cz);
      this.#updateLods();
    }
    // Hide the far mesh where detail chunks are loaded.
    let r = 1e9;
    const fx = this.focus.x, fz = this.focus.y;
    for (let dz = -this.ring; dz <= this.ring; dz++) for (let dx = -this.ring; dx <= this.ring; dx++) {
      if (!this.chunks.has(this.key(fx + dx, fz + dz))) {
        const cxm = (fx + dx + 0.5) * CHUNK, czm = (fz + dz + 0.5) * CHUNK;
        r = Math.min(r, Math.hypot(cxm - this.focusPos.x, czm - this.focusPos.z) - CHUNK * 0.75);
      }
    }
    if (r === 1e9) r = this.ring * CHUNK + CHUNK * 0.4;
    this.farMat.userData.focus.value.set(this.focusPos.x, this.focusPos.z, Math.max(0, r));
  }

  #load(cx, cz) {
    const x0 = cx * CHUNK, z0 = cz * CHUNK;
    const h = samplePatch(x0, z0, SEG, STEP);
    const geo = patchGeometry(x0, z0, SEG, STEP, h);
    const mesh = new THREE.Mesh(geo, this.mat);
    mesh.receiveShadow = true;
    mesh.name = 'terrain';
    const group = new THREE.Group();
    group.add(mesh);
    const chunk = { cx, cz, x0, z0, h, mesh, group, flora: [] };
    // The strip along the far south holds the room pads: hidden outdoors (Cinder Atoll's tip stays).
    chunk.pads = z0 >= 3840 && !(x0 >= 0 && x0 < 512); if (chunk.pads) group.visible = !!this.padsShown;
    this.#flora(chunk);
    for (const cb of this.extraPerChunk) cb(chunk);
    this.scene.add(group);
    this.chunks.set(this.key(cx, cz), chunk);
  }

  showPads(on) { this.padsShown = on; for (const c of this.chunks.values()) if (c.pads) c.group.visible = on; }

  #unload(k, c) {
    this.scene.remove(c.group);
    c.mesh.geometry.dispose();
    for (const f of c.flora) { f.near.dispose?.(); f.far.dispose?.(); }
    c.onUnload?.();
    this.chunks.delete(k);
  }

  #flora(chunk) {
    const r = mulberry32((chunk.cx * 73856093) ^ (chunk.cz * 19349663));
    const byKind = {};
    for (let i = 0; i < 520; i++) {
      const x = chunk.x0 + r() * CHUNK, z = chunk.z0 + r() * CHUNK;
      const y = this.heightAt(x, z, chunk);
      const sl = this.slopeAt(x, z, chunk);
      const f = floraAt(x, y, z, sl);
      if (!f || r() > f.density) continue;
      if (this.isReserved?.(x, z)) continue;
      (byKind[f.kind] ||= []).push([x, y, z, r(), r(), r()]);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    for (const [kind, list] of Object.entries(byKind)) {
      const g = this.floraGeo[kind];
      const [lo, hi] = FLORA[kind].size;
      const near = new THREE.InstancedMesh(g.near, this.treeMat, list.length);
      const far = new THREE.InstancedMesh(g.far, this.treeMat, list.length);
      list.forEach(([x, y, z, a, b, c2], i) => {
        const hgt = lo + (hi - lo) * a;
        e.set((b - 0.5) * 0.06, c2 * Math.PI * 2, (a - 0.5) * 0.06); q.setFromEuler(e);
        s.set(hgt * (0.85 + b * 0.3), hgt, hgt * (0.85 + c2 * 0.3));
        p.set(x, y - 0.3, z);
        m.compose(p, q, s);
        near.setMatrixAt(i, m); far.setMatrixAt(i, m);
        const v = 0.82 + b * 0.3; col.setRGB(v * (0.95 + c2 * 0.1), v, v * (0.9 + a * 0.1));
        near.setColorAt(i, col); far.setColorAt(i, col);
      });
      near.castShadow = true; near.receiveShadow = true;
      far.castShadow = false;
      near.computeBoundingSphere(); far.computeBoundingSphere();
      chunk.group.add(near, far);
      chunk.flora.push({ near, far, kind, list });
    }
  }

  #updateLods() {
    for (const c of this.chunks.values()) {
      const d = Math.max(Math.abs(c.cx - this.focus.x), Math.abs(c.cz - this.focus.y));
      const nearOn = d <= NEAR_TREES;
      for (const f of c.flora) { f.near.visible = nearOn; f.far.visible = !nearOn; }
      c.mesh.castShadow = false;
    }
  }

  chunkAt(x, z) { return this.chunks.get(this.key(Math.floor(x / CHUNK), Math.floor(z / CHUNK))); }

  // Height matching the drawn terrain (bilinear on the chunk's 4 m grid).
  heightAt(x, z, chunk = this.chunkAt(x, z)) {
    if (!chunk) return height(x, z);
    if (z > POCKET.z - 16 && pocketAt(x, z)) return POCKET.y; // room floors are flat right up to the walls
    const fx = (x - chunk.x0) / STEP, fz = (z - chunk.z0) / STEP;
    const i = Math.min(SEG - 1, Math.max(0, Math.floor(fx))), j = Math.min(SEG - 1, Math.max(0, Math.floor(fz)));
    const tx = fx - i, tz = fz - j, N = SEG + 1, h = chunk.h;
    // Match the triangle split PlaneGeometry uses (a-b-d / b-c-d).
    const a = h[j * N + i], b = h[(j + 1) * N + i], c = h[(j + 1) * N + i + 1], d = h[j * N + i + 1];
    if (tx + tz <= 1) {
      // triangle a(0,0) b(0,1) d(1,0)
      return a + (d - a) * tx + (b - a) * tz;
    }
    // triangle b(0,1) c(1,1) d(1,0)
    return c + (b - c) * (1 - tx) + (d - c) * (1 - tz);
  }

  slopeAt(x, z, chunk) {
    const e = STEP;
    const dx = this.heightAt(x + e, z, chunk) - this.heightAt(x - e, z, chunk);
    const dz = this.heightAt(x, z + e, chunk) - this.heightAt(x, z - e, chunk);
    return 1 - (2 * e) / Math.hypot(dx, 2 * e, dz);
  }
}
