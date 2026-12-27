import * as THREE from 'three';
import { REAL } from '../config.js';
import { height } from './heightfield.js';
import { groundColor, floraAt } from './biome.js';
import { makePaintTexture } from './textures.js';
import { TREE_KINDS } from './trees.js';

// Shared terrain material: vertex colors + triplanar detail + rock bump.
export function makeTerrainMaterial(detailTex, { far = false } = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  mat.userData.focus = { value: new THREE.Vector3(0, 0, 0) }; // xz focus, z = hide radius
  // Near and far share this hook's source, so give them separate shader programs.
  // Far hills are lit as crisp facets, to match the chunky look up close.
  mat.flatShading = far && !REAL;
  mat.customProgramCacheKey = () => (far ? 'terrain-far' : 'terrain-near');
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.detailMap = { value: detailTex };
    shader.uniforms.paintMap = { value: makePaintTexture() };
    shader.uniforms.focus = mat.userData.focus;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\nuniform vec3 focus;')
      .replace('#include <begin_vertex>', far ? `#include <begin_vertex>
        {
          vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;
          float dd = length(wp0.xz - focus.xy);
          transformed.y -= 60.0 * (1.0 - smoothstep(focus.z - 40.0, focus.z, dd));
        }` : '#include <begin_vertex>')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz;\nvWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D detailMap;\nuniform sampler2D paintMap;\nvarying vec3 vWPos;\nvarying vec3 vWNrm;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bw = abs(vWNrm); bw = pow(bw, vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        vec4 tx = texture2D(detailMap, vWPos.zy * vec2(0.03, 0.045));
        vec4 ty = texture2D(detailMap, vWPos.xz * 0.025);
        vec4 tz = texture2D(detailMap, vWPos.xy * vec2(0.03, 0.045));
        vec4 d = tx * bw.x + ty * bw.y + tz * bw.z;
        vec4 fine = texture2D(detailMap, vWPos.xz * 0.21);
        float steep = 1.0 - bw.y;
        float strata = mix(1.0, 0.86 + 0.22 * (tx.g * bw.x + tz.g * bw.z) / max(0.001, bw.x + bw.z), steep);
        diffuseColor.rgb *= (0.74 + 0.52 * d.r) * strata * (0.82 + 0.36 * fine.b);
        {
          // Painted tufts, specks and pebbles on the flat ground, at two sizes so the tiling never shows.
          float t1 = texture2D(paintMap, vWPos.xz * 0.12).b, t2 = texture2D(paintMap, vWPos.zx * 0.031 + 0.37).b;
          diffuseColor.rgb *= mix(1.0, (0.58 + 0.84 * t1) * (0.8 + 0.4 * t2), bw.y);
        }
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 1.0, 0.86), smoothstep(0.55, 0.8, texture2D(detailMap, vWPos.xz * 0.006).r) * bw.y);
        {
          // Meadows in patches: lush dark-green hollows, sun-dried yellow swathes and mottling in between.
          float grassy = smoothstep(0.0, 0.06, diffuseColor.g - diffuseColor.r) * bw.y;
          float pm = texture2D(detailMap, vWPos.xz * 0.0037 + 0.21).r, pm2 = texture2D(detailMap, vWPos.zx * 0.013 + 0.5).g;
          vec3 tint = mix(vec3(0.8, 0.94, 0.76), vec3(1.14, 1.06, 0.78), smoothstep(0.3, 0.72, pm)) * (0.88 + 0.24 * pm2);
          diffuseColor.rgb *= mix(vec3(1.0), tint, grassy);
          // Close to the camera, a finer layer of blades and specks so the ground never looks smeared.
          float near = 1.0 - smoothstep(5.0, 26.0, length(vViewPosition));
          float t3 = texture2D(paintMap, vWPos.xz * 0.47 + 0.11).b, t4 = texture2D(paintMap, vWPos.zx * 1.3 + 0.7).b;
          diffuseColor.rgb *= mix(1.0, (0.66 + 0.68 * t3) * (0.85 + 0.3 * t4), bw.y * near);
        }
        {
          // Rock faces: fine cracks, ledges that run level across the face, and warm and cool patches.
          float rockM = smoothstep(0.2, 0.42, 1.0 - vWNrm.y);
          vec2 cx = vWPos.zy * vec2(0.13, 0.19), cz = vWPos.xy * vec2(0.13, 0.19);
          float w2 = max(0.001, bw.x + bw.z);
          float crack = (texture2D(detailMap, cx).g * bw.x + texture2D(detailMap, cz).g * bw.z) / w2;
          float big = (texture2D(detailMap, cx * 0.21).r * bw.x + texture2D(detailMap, cz * 0.21).r * bw.z) / w2;
          float ledge = 0.5 + 0.5 * sin(vWPos.y * 0.85 + big * 7.0);
          vec3 rockTone = mix(vec3(0.9, 0.93, 1.0), vec3(1.08, 1.0, 0.88), big);
          // ledges come and go across a face instead of running as even stripes
          diffuseColor.rgb *= mix(vec3(1.0), rockTone * (0.5 + 0.75 * crack) * (0.9 + 0.2 * ledge * smoothstep(0.35, 0.75, big)), rockM);
          // Seen from afar: long gullies that run down the face and broad light and dark bands.
          float gx = texture2D(detailMap, vec2((vWPos.x + vWPos.z) * 0.018, vWPos.y * 0.0025)).g;
          float band = texture2D(detailMap, vec2((vWPos.x - vWPos.z) * 0.002, vWPos.y * 0.011)).r;
          diffuseColor.rgb *= mix(1.0, (0.7 + 0.5 * gx) * (0.82 + 0.36 * band), rockM);
        }
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 bw2 = abs(vWNrm); bw2 = pow(bw2, vec3(4.0)); bw2 /= (bw2.x + bw2.y + bw2.z);
        float e = 0.004;
        vec2 ux = vWPos.zy * vec2(0.03, 0.045), uz = vWPos.xy * vec2(0.03, 0.045);
        float hx0 = texture2D(detailMap, ux).r, hx1 = texture2D(detailMap, ux + vec2(e, 0.0)).r, hx2 = texture2D(detailMap, ux + vec2(0.0, e)).r;
        float hz0 = texture2D(detailMap, uz).r, hz1 = texture2D(detailMap, uz + vec2(e, 0.0)).r, hz2 = texture2D(detailMap, uz + vec2(0.0, e)).r;
        vec3 bumpW = vec3(0.0, (hx2 - hx0) * bw2.x + (hz2 - hz0) * bw2.z, 0.0) * 6.0;
        bumpW.z += (hx1 - hx0) * bw2.x * 6.0; bumpW.x += (hz1 - hz0) * bw2.z * 6.0;
        vec3 nW = normalize(vWNrm - bumpW * (1.0 - bw2.y));
        normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      }`);
  };
  return mat;
}

// Build a height grid patch: (n+1)^2 samples, spacing s, origin x0,z0.
export function samplePatch(x0, z0, n, s) {
  const N = n + 1;
  const h = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = height(x0 + i * s, z0 + j * s);
  return h;
}

export function patchGeometry(x0, z0, n, s, h, { forestTint = false } = {}) {
  const N = n + 1;
  const geo = new THREE.PlaneGeometry(n * s, n * s, n, n);
  geo.rotateX(-Math.PI / 2);
  geo.translate(x0 + (n * s) / 2, 0, z0 + (n * s) / 2);
  const pos = geo.attributes.position;
  // PlaneGeometry after rotateX(-90): rows run from -z to +z, columns -x to +x.
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pos.setY(j * N + i, h[j * N + i]);
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const forest = new THREE.Color(0x26381f);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
    const sl = 1 - nrm.getY(k);
    groundColor(x, y, z, sl, c);
    if (forestTint) {
      const f = floraAt(x, y, z, sl);
      if (f && TREE_KINDS.has(f.kind)) c.lerp(forest, Math.min(REAL ? 0.5 : 0.85, f.density));
    }
    colors[k * 3] = c.r; colors[k * 3 + 1] = c.g; colors[k * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  return geo;
}
