import * as THREE from 'three';
import { height, slope, lakeR } from './heightfield.js';
import { rand, fbm } from './noise.js';
import { BUILDINGS } from '../data/world.js';
import { pathDist } from './biome.js';
const isNearBuilding = (x, z) => BUILDINGS.some((b) => Math.abs(b.x - x) < 9 && Math.abs(b.z - z) < 9);

// Tufts of grass + a few wildflowers over the walkable meadows. Layer 1: skipped by the lake reflection.
function tuftGeometry() {
  const pos = [], col = [];
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + Math.random() * 0.5;
    const lean = 0.15 + Math.random() * 0.25;
    const h = 0.32 + Math.random() * 0.28;
    const w = 0.06;
    const bx = Math.cos(a) * 0.08, bz = Math.sin(a) * 0.08;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    const tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, h, tz);
    col.push(0.09, 0.15, 0.04, 0.09, 0.15, 0.04, 0.22, 0.32, 0.09);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // Point normals up so tufts light like the ground beneath them.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

function flowerGeometry() {
  const g = new THREE.IcosahedronGeometry(0.09, 0);
  g.translate(0, 0.45, 0);
  return g;
}

export function buildGrass(windUniform, playerUniform = { value: new THREE.Vector3(1e6, 0, 1e6) }, blades = 60000) {
  const geo = tuftGeometry();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.time = windUniform;
    sh.uniforms.player = playerUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time;\nuniform vec3 player;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        float sway = sin(time * 1.6 + ip.x * 0.15 + ip.z * 0.11) * 0.12 + sin(time * 3.1 + ip.x * 0.7) * 0.04;
        transformed.x += sway * position.y;
        transformed.z += sway * 0.6 * position.y;
        // Trodden flat where you stand, so your feet stay visible.
        float pd = length(ip.xz - player.xz);
        transformed.y *= mix(0.15, 1.0, smoothstep(0.6, 1.8, pd));`);
  };
  const spots = [];
  for (let i = 0; i < 400000 && spots.length < blades; i++) {
    const x = (rand() * 2 - 1) * 520, z = (rand() * 2 - 1) * 420;
    const r = lakeR(x, z);
    if (r > 1.75) continue;
    const y = height(x, z);
    if (y < 1.2 || y > 60 || slope(x, z) > 0.3) continue;
    if (fbm(x * 0.03, z * 0.03, 3) < -0.15 + rand() * 0.2) continue;
    if (isNearBuilding(x, z) || pathDist(x, z) < 3) continue;
    spots.push([x, y, z]);
  }
  const inst = new THREE.InstancedMesh(geo, mat, spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28);
    const k = 0.6 + rand() * 0.5;
    s.set(k, k * (0.8 + rand() * 0.3), k);
    p.set(x, y - 0.05, z);
    inst.setMatrixAt(i, m.compose(p, q, s));
    const v = 0.85 + rand() * 0.3;
    col.setRGB(v * (0.9 + rand() * 0.25), v, v * 0.85);
    inst.setColorAt(i, col);
  });
  inst.receiveShadow = true;
  inst.layers.set(1);

  // Wildflowers
  const fcols = [0xf2e6a0, 0xe9eef2, 0xc7a3e0, 0xf0b0a8];
  const fl = new THREE.InstancedMesh(flowerGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 2500);
  let n = 0;
  for (let i = 0; i < spots.length && n < 2500; i += 17) {
    const [x, y, z] = spots[i];
    if (fbm(x * 0.05 + 3, z * 0.05, 2) < 0.15) continue;
    for (let j = 0; j < 3 && n < 2500; j++) {
      p.set(x + (rand() - 0.5) * 1.5, y, z + (rand() - 0.5) * 1.5);
      s.setScalar(0.7 + rand() * 0.6);
      fl.setMatrixAt(n, m.compose(p, q.identity(), s));
      fl.setColorAt(n, col.set(fcols[Math.floor(rand() * fcols.length)]));
      n++;
    }
  }
  fl.count = n;
  fl.layers.set(1);
  return [inst, fl];
}
