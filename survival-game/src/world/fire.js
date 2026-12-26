import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface, rockGeometry, boxUV } from './surfaces.js';

// Shared clock and screen height for every fire in the world (set once a frame by the game).
export const FIRE = { time: { value: 0 }, viewH: { value: 800 } };

const NOISE = `
float fh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(fh(i), fh(i+vec2(1,0)), f.x), mix(fh(i+vec2(0,1)), fh(i+vec2(1,1)), f.x), f.y); }
float fbm2(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * fn(p); p *= 2.03; a *= 0.5; } return s; }`;

let flameMat = null;
function getFlameMat() {
  return (flameMat ||= new THREE.ShaderMaterial({
    uniforms: { uTime: FIRE.time },
    vertexShader: `varying vec2 vUv; varying float vSeed; attribute float seed;
      void main(){ vUv = uv; vSeed = seed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vSeed; ${NOISE}
      void main(){
        vec2 uv = vUv; float t = uTime * 1.6 + vSeed * 7.0;
        float n = fbm2(vec2(uv.x * 3.0 + vSeed * 5.0, uv.y * 2.2 - t * 1.7));
        float sway = (fn(vec2(t * 0.8, vSeed * 3.0)) - 0.5) * 0.18 * uv.y;
        float x = abs(uv.x - 0.5 - sway) * 2.0;
        float w = pow(max(0.0, 1.0 - uv.y), 0.75) * (0.55 + 0.45 * smoothstep(0.0, 0.25, uv.y));
        float body = smoothstep(w, w * 0.35, x + (n - 0.45) * 0.55);
        float top = smoothstep(1.0, 0.45, uv.y + (n - 0.5) * 0.5);
        float a = body * top;
        if (a < 0.02) discard;
        float heat = clamp(a * 1.3 - uv.y * 0.55 + 0.15, 0.0, 1.0);
        vec3 col = mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.55, 0.08), smoothstep(0.1, 0.5, heat));
        col = mix(col, vec3(1.0, 0.92, 0.6), smoothstep(0.6, 0.95, heat));
        gl_FragColor = vec4(col * (1.6 + heat * 1.8), a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
}

function flameGeometry(h) {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.PlaneGeometry(h * 0.62, h, 1, 1).translate(0, h / 2, 0).rotateY(i * Math.PI / 3);
    const seed = new Float32Array(4).fill(i * 0.37 + 0.1);
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    parts.push(g);
  }
  // two smaller tongues off to the sides
  for (const [x, z, s] of [[0.14, 0.05, 0.62], [-0.12, -0.08, 0.55]]) for (let i = 0; i < 2; i++) {
    const g = new THREE.PlaneGeometry(h * 0.4 * s, h * s, 1, 1).translate(0, h * s / 2, 0).rotateY(i * Math.PI / 2 + x * 5).translate(x * h, 0, z * h);
    g.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(4).fill(x * 11 + i), 1));
    parts.push(g);
  }
  return mergeGeometries(parts);
}

let particleMats = null;
function getParticleMats() {
  if (particleMats) return particleMats;
  const vs = (kind) => `uniform float uTime; uniform float uViewH; attribute float seed; varying float vA; varying float vP;
    void main(){
      float sp = ${kind === 'ember' ? '0.55' : '0.16'};
      float p = fract(uTime * sp * (0.7 + seed * 0.6) + seed * 13.7);
      vP = p;
      vec3 pos = position;
      ${kind === 'ember'
        ? 'pos.y += p * 2.6; pos.x += sin(p * 9.0 + seed * 40.0) * 0.25 * p; pos.z += cos(p * 7.0 + seed * 30.0) * 0.25 * p; vA = (1.0 - p) * step(0.02, p);'
        : 'pos.y += 0.7 + p * 4.5; pos.x += sin(seed * 20.0 + uTime * 0.3) * p * 0.9 + p * 0.6; pos.z += cos(seed * 30.0) * p * 0.6; vA = smoothstep(0.0, 0.15, p) * (1.0 - p);'}
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      float size = ${kind === 'ember' ? '0.05' : '(0.6 + p * 2.2)'};
      gl_PointSize = size * projectionMatrix[1][1] * uViewH * 0.5 / max(0.1, -mv.z);
      gl_Position = projectionMatrix * mv;
    }`;
  particleMats = {
    ember: new THREE.ShaderMaterial({
      uniforms: { uTime: FIRE.time, uViewH: FIRE.viewH },
      vertexShader: vs('ember'),
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vec3(1.0, 0.55, 0.15) * 3.0, vA * (1.0 - d * 2.0)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
    smoke: new THREE.ShaderMaterial({
      uniforms: { uTime: FIRE.time, uViewH: FIRE.viewH },
      vertexShader: vs('smoke'),
      fragmentShader: `varying float vA; varying float vP; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * 0.22; if (a < 0.005) discard; gl_FragColor = vec4(mix(vec3(0.35), vec3(0.6), vP), a); }`,
      transparent: true, depthWrite: false,
    }),
  };
  return particleMats;
}

function points(n, kind) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = i * 2.4; pos[i * 3] = Math.cos(a) * 0.15; pos[i * 3 + 1] = 0.3; pos[i * 3 + 2] = Math.sin(a) * 0.15; seed[i] = (i * 0.6180339) % 1; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 6);
  const p = new THREE.Points(g, getParticleMats()[kind]);
  p.frustumCulled = true; p.renderOrder = kind === 'smoke' ? 3 : 2;
  return p;
}

// A thin column of smoke rising from a chimney or a forge stack.
export function makeSmoke(n = 14) { const p = points(n, 'smoke'); p.position.y = -0.4; const g = new THREE.Group(); g.add(p); return g; }

// Living flame with embers and smoke. Returns a group; group.userData.flame is the flame mesh.
export function makeFlame(h = 1.1, { smoke = true } = {}) {
  const g = new THREE.Group();
  const flame = new THREE.Mesh(flameGeometry(h), getFlameMat());
  flame.position.y = 0.12; flame.renderOrder = 2; flame.layers.set(0);
  g.add(flame, points(18, 'ember'));
  if (smoke) g.add(points(10, 'smoke'));
  // a hot bed of coals under the flames
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a0d08, emissive: 0xff4a10, emissiveIntensity: 1.6, roughness: 1 }));
  coals.position.y = 0.06;
  g.add(coals);
  g.userData.flame = flame;
  return g;
}

let logGeo = null, stoneGeos = null;
function logGeometry() {
  if (logGeo) return logGeo;
  return (logGeo = new THREE.CylinderGeometry(0.085, 0.1, 1.05, 10, 1));
}

// A ring of field stones with logs leaned into a cone and a fire burning in the middle.
export function campfireModel({ stones = true, light = true, h = 1.4 } = {}) {
  const g = new THREE.Group();
  const bark = surface('bark', 0x5a4330, { repeat: 1 });
  const charred = surface('bark', 0x2a1e16, { repeat: 1 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3;
    const l = new THREE.Mesh(logGeometry(), i % 2 ? bark : charred);
    l.position.set(Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22);
    l.rotation.set(0, -a, 0); l.rotateZ(0.95);
    l.castShadow = true; g.add(l);
  }
  if (stones) {
    stoneGeos ||= [1, 2, 3, 4].map((s) => rockGeometry(s * 3.1, 1, 0.3));
    const stone = surface('stone', 0x8a857c, { tri: 2.2, bump: 0.015 });
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2;
      const s = new THREE.Mesh(stoneGeos[i % 4], stone);
      s.position.set(Math.cos(a) * 0.78, 0.08, Math.sin(a) * 0.78);
      s.scale.set(0.17 + (i % 3) * 0.03, 0.13, 0.15 + (i % 2) * 0.04); s.rotation.y = a * 3;
      s.castShadow = true; s.receiveShadow = true; g.add(s);
    }
    const ash = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 1 }));
    ash.position.y = 0.02; ash.receiveShadow = true; g.add(ash);
  }
  const f = makeFlame(h);
  g.add(f);
  g.userData.flame = f.userData.flame;
  if (light) {
    const l = new THREE.PointLight(0xff8a3a, 9, 14, 2); l.position.set(0, 1.0, 0); g.add(l);
    g.userData.light = l;
  }
  return g;
}
