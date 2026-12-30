import * as THREE from 'three';
import { FIRE } from './fire.js';

// Short bursts of sparks, dust and spell motes, all from one pool of points drawn in a single call.
// Each particle is thrown once by the CPU and then flies, falls and fades on the GPU.
const N = 160, LIFE = 0.7;
export class Sparks {
  constructor(scene) {
    const g = new THREE.BufferGeometry();
    this.o = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.b = new Float32Array(N).fill(-99); this.c = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.o, 3));
    g.setAttribute('aVel', new THREE.BufferAttribute(this.v, 3));
    g.setAttribute('aBirth', new THREE.BufferAttribute(this.b, 1));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.c, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: FIRE.time, uViewH: FIRE.viewH },
      vertexShader: `uniform float uTime; uniform float uViewH; attribute vec3 aVel; attribute float aBirth; attribute vec3 aCol; varying vec3 vCol; varying float vA;
        void main() {
          float t = uTime - aBirth;
          if (t < 0.0 || t > ${LIFE.toFixed(2)}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
          vec3 p = position + aVel * t + vec3(0.0, -6.0, 0.0) * t * t;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = 1.0 - t / ${LIFE.toFixed(2)}; vCol = aCol;
          gl_PointSize = (0.035 + 0.03 * vA) * projectionMatrix[1][1] * uViewH * 0.5 / max(0.1, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying vec3 vCol; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vCol * (0.8 + 0.9 * vA), vA * (1.0 - d * 2.0)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false; this.points.renderOrder = 4; this.points.raycast = () => {};
    scene.add(this.points);
    this.next = 0;
  }
  // color: [r, g, b] (0..1); speed in m/s; up: extra upward kick.
  burst(x, y, z, { n = 14, color = [1, 0.6, 0.2], speed = 3.2, up = 1.5 } = {}) {
    const t = FIRE.time.value, g = this.points.geometry;
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % N;
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 - 0.2, s = speed * (0.4 + Math.random() * 0.8);
      this.o.set([x, y, z], i * 3);
      this.v.set([Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + up, Math.sin(a) * Math.cos(e) * s], i * 3);
      this.b[i] = t + Math.random() * 0.05;
      const j = 0.85 + Math.random() * 0.3; this.c.set([color[0] * j, color[1] * j, color[2] * j], i * 3);
    }
    for (const k of ['position', 'aVel', 'aBirth', 'aCol']) g.attributes[k].needsUpdate = true;
  }
}
