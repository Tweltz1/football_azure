import * as THREE from 'three';

// Water depth around the player (red channel = depth / 18 m), refreshed as the player moves.
export class DepthMap {
  constructor(heightAt, { half = 512, res = 256 } = {}) {
    this.heightAt = heightAt; this.half = half; this.res = res;
    this.data = new Uint8Array(res * res * 4);
    this.texture = new THREE.DataTexture(this.data, res, res);
    this.texture.magFilter = THREE.LinearFilter; this.texture.minFilter = THREE.LinearFilter;
    this.extent = new THREE.Vector2(half, half);
    this.center = new THREE.Vector2(1e9, 1e9);
  }
  update(x, z, force = false) {
    if (!force && Math.hypot(x - this.center.x, z - this.center.y) < this.half * 0.35) return false;
    const snap = 64;
    const cx = Math.round(x / snap) * snap, cz = Math.round(z / snap) * snap;
    this.center.set(cx, cz);
    const { res, half, data } = this;
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const wx = cx + (i / (res - 1) * 2 - 1) * half, wz = cz + (j / (res - 1) * 2 - 1) * half;
      const h = this.heightAt(wx, wz);
      const k = (j * res + i) * 4;
      data[k] = Math.min(255, Math.max(0, (-h / 18) * 255));
      data[k + 3] = 255;
    }
    this.texture.needsUpdate = true;
    return true;
  }
}
