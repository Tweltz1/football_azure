import * as THREE from 'three';

// Orbit camera that follows the player: drag to turn, pinch or wheel to zoom.
export class FollowCamera {
  constructor(camera, heightAt) {
    this.camera = camera;
    this.heightAt = heightAt;
    this.yaw = 0.6;       // radians around the player
    this.pitch = 0.86;    // radians above horizon
    // Closer on phones, especially held upright, so your character is easy to see.
    this.fitScreen();
    // Some in-app browsers report the screen size late: refit until the player zooms by hand.
    addEventListener('resize', () => { if (!this.userZoomed) this.fitScreen(); });
    this.minDist = 7; this.maxDist = 70;
    this.target = new THREE.Vector3();
    this.smoothTarget = new THREE.Vector3();
    this.first = true;
  }
  fitScreen() {
    const portrait = innerHeight > innerWidth, small = Math.min(innerWidth, innerHeight) < 600;
    this.dist = portrait ? 9.5 : small ? 12 : 14;
    this.pitch = portrait ? 0.32 : 0.5;
    // Aim above the player so they stand low on the screen and you see the land ahead.
    this.lift = portrait ? 0.17 : 0.12;
  }
  rotate(dx, dy) {
    this.yaw -= dx * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.18, 1.35);
  }
  zoom(f) { this.userZoomed = true; this.dist = THREE.MathUtils.clamp(this.dist * f, this.minDist, this.maxDist); }
  update(focus, dt) {
    this.target.set(focus.x, focus.y + 1.4, focus.z);
    if (this.first) { this.smoothTarget.copy(this.target); this.first = false; }
    this.smoothTarget.lerp(this.target, 1 - Math.exp(-dt * 10));
    const t = this.smoothTarget;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x = t.x + Math.sin(this.yaw) * cp * this.dist;
    const z = t.z + Math.cos(this.yaw) * cp * this.dist;
    let y = t.y + sp * this.dist;
    const ground = this.heightAt(x, z);
    y = Math.max(y, Math.max(ground, 0) + 1.5);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(t.x, t.y + this.dist * (this.lift || 0), t.z);
  }
}
