import * as THREE from 'three';

// Molten rock for the Ashen Reach: dark crust plates that drift slowly, with glowing seams between them
// and brighter, moving melt where the crust thins. All drawn in the shader from world position.
const TIME = { value: 0 };
export function lavaMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x1a0d08, emissive: 0xff5a1a, emissiveIntensity: 1, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLavaT = TIME;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLavaP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLavaP = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vLavaP; uniform float uLavaT;
float lh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }
float lf(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * ln(p); p *= 2.03; a *= 0.5; } return s; }
// distance to the nearest edge between crust plates (cells)
float seams(vec2 p) { vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(lh(i + g), lh(i + g + 7.3));
    float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return d2 - d1; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec2 p = vLavaP * 0.11 + vec2(uLavaT * 0.012, uLavaT * 0.007);
  vec2 w = vec2(lf(p * 0.6 + uLavaT * 0.02), lf(p * 0.6 + 4.1 - uLavaT * 0.015));
  float e = seams(p + w * 1.4);
  float melt = smoothstep(0.62, 0.3, lf(vLavaP * 0.02 + uLavaT * 0.01));   // open, thin-crusted pools
  float crack = smoothstep(0.16, 0.0, e);
  float glow = max(crack, melt * (0.55 + 0.45 * lf(vLavaP * 0.3 - uLavaT * 0.05)));
  float pulse = 0.85 + 0.15 * sin(uLavaT * 1.3 + lf(vLavaP * 0.05) * 6.0);
  vec3 hot = mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.62, 0.15), glow * glow);
  totalEmissiveRadiance = hot * glow * 2.4 * pulse;
  diffuseColor.rgb *= mix(0.6 + 0.5 * lf(vLavaP * 0.8), 0.15, glow);
}`);
  };
  m.customProgramCacheKey = () => 'lava';
  return m;
}
export function tickLava(t) { TIME.value = t; }
