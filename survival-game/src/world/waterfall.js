import * as THREE from 'three';
import { height, SPOTS } from './heightfield.js';
import { makeSoftDot } from './textures.js';
import { rand } from './noise.js';

// Falling water sheet with scrolling streaks + rising mist at the bottom.
export function buildWaterfall() {
  const group = new THREE.Group();
  const { x, z } = SPOTS.waterfall;
  // Find cliff top height and the face position by walking north from the lake.
  let top = 0, faceZ = z;
  for (let zz = -150; zz > -330; zz -= 1) {
    const h = height(x, zz);
    if (h > 120) { faceZ = zz; break; }
  }
  for (let zz = faceZ; zz > faceZ - 40; zz -= 1) top = Math.max(top, height(x, zz));
  const bottom = 0;
  const H = top - bottom;
  const W = 9;
  const geo = new THREE.PlaneGeometry(W, H, 6, 30);
  // Bow the sheet out a little at the top so it clears the rock.
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = (p.getY(i) + H / 2) / H; // 0 bottom, 1 top
    p.setZ(i, (1 - v) * 9 + Math.sin(v * 3.14) * 2);
    p.setX(i, p.getX(i) * (0.8 + (1 - v) * 0.6));
  }
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 } }]),
    vertexShader: `varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(vUv.x*7.0, vUv.y*5.0 + time*2.2);
        float s = n(p*vec2(1.0,0.25))*0.6 + n(p*vec2(3.0,0.6)+3.1)*0.4;
        float edge = smoothstep(0.0,0.22,vUv.x)*smoothstep(1.0,0.78,vUv.x);
        float a = edge * (0.45 + 0.55*smoothstep(0.35,0.8,s));
        vec3 c = mix(vec3(0.72,0.84,0.88), vec3(1.0), smoothstep(0.4,0.9,s));
        gl_FragColor = vec4(c*1.15, a*0.92);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const sheet = new THREE.Mesh(geo, mat);
  sheet.position.set(x, bottom + H / 2, faceZ + 4);
  group.add(sheet);

  // Mist sprites at the base.
  const dot = makeSoftDot();
  const mist = [];
  for (let i = 0; i < 26; i++) {
    const sm = new THREE.SpriteMaterial({ map: dot, color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false, fog: true });
    const s = new THREE.Sprite(sm);
    s.userData = { a: rand() * 6.28, r: 4 + rand() * 18, sp: 0.2 + rand() * 0.4, k: 14 + rand() * 22, y0: rand() };
    group.add(s);
    mist.push(s);
  }
  const baseZ = faceZ + 12;
  function update(t) {
    mat.uniforms.time.value = t;
    for (const s of mist) {
      const u = s.userData;
      const ph = (u.y0 + t * u.sp * 0.1) % 1;
      s.position.set(x + Math.cos(u.a + t * 0.05) * u.r, 1 + ph * 30, baseZ + Math.sin(u.a) * u.r * 0.5);
      s.scale.setScalar(u.k * (0.6 + ph));
      s.material.opacity = 0.22 * (1 - ph);
    }
  }
  return { group, update, top, faceZ };
}
