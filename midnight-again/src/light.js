import * as THREE from 'three';

// Every lamp at the fair lights the ground around it. The pools are worked out once from the map and kept in
// one small picture, so hundreds of lights cost no more than one.
export const pools = { tex: { value: null }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, on: { value: 0 } };
const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; pools.tex.value = blank;

// lights: { x, z, y, k, c }. solids: { x, z, rot, r } or { x, z, rot, w, d }. Red, green and blue hold the light, alpha the shade next to things.
export function bakePools(lights, solids, B, n = 768) {
  const W = B.x1 - B.x0, H = B.z1 - B.z0, sx = n / W, sz = n / H, light = new Float32Array(n * n * 3), open = new Float32Array(n * n).fill(1), data = new Uint8Array(n * n * 4);
  const each = (x, z, r, fn) => { const i0 = Math.max(0, Math.floor((x - r - B.x0) * sx)), i1 = Math.min(n - 1, Math.ceil((x + r - B.x0) * sx)), j0 = Math.max(0, Math.floor((z - r - B.z0) * sz)), j1 = Math.min(n - 1, Math.ceil((z + r - B.z0) * sz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * n + i, (i + 0.5) / sx + B.x0 - x, (j + 0.5) / sz + B.z0 - z); };
  for (const l of lights) { const h = Math.max(1.3, Math.min(l.y, 4)), R = h * 2.7, k = Math.min(1.3, l.k / 26); each(l.x, l.z, R, (o, x, z) => { const d = Math.hypot(x, z), f = (k * Math.max(0, 1 - d / R)) / (1 + (d / h) ** 2); light[o * 3] += l.c.r * f; light[o * 3 + 1] += l.c.g * f; light[o * 3 + 2] += l.c.b * f; }); }
  for (const s of solids) { const c = Math.cos(s.rot || 0), q = Math.sin(s.rot || 0), a = s.r ?? s.w / 2, b = s.r ?? s.d / 2, soft = Math.min(1.1, 0.3 + Math.min(a, b) * 0.5); each(s.x, s.z, Math.hypot(a, b) + soft, (o, x, z) => { let d; if (s.r) d = Math.hypot(x, z) - s.r; else { const u = Math.abs(x * c - z * q) - a, v = Math.abs(x * q + z * c) - b; d = Math.hypot(Math.max(u, 0), Math.max(v, 0)); } const f = Math.max(0, Math.min(1, d / soft)); open[o] = Math.min(open[o], 0.42 + 0.58 * f * (2 - f)); }); }
  // Brightness is squeezed to fit, and opened again in the shader.
  for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) data[i * 4 + k] = 255 * Math.min(1, Math.sqrt(light[i * 3 + k] / 2)); data[i * 4 + 3] = open[i] * 255; }
  const t = new THREE.DataTexture(data, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; pools.tex.value = t; pools.box.value.set(B.x0, B.z0, W, H); return t;
}

export const POOL_GLSL = 'uniform sampler2D tPool; uniform vec4 uPoolBox; uniform float uPool; vec4 poolAt(vec2 p){ vec4 c = texture2D(tPool, (p - uPoolBox.xy) / uPoolBox.zw); return mix(vec4(0., 0., 0., 1.), vec4(c.rgb * c.rgb * 2., c.a), uPool); }';
export const poolUniforms = (s) => Object.assign(s.uniforms, { tPool: pools.tex, uPoolBox: pools.box, uPool: pools.on });

// Lets a material catch the light of the lamps it stands under, and gather a little dirt where it meets the ground (both 0 to 1).
export function lit(m, name, dirt = 1, catches = 0.8) {
  m.onBeforeCompile = (s) => {
    poolUniforms(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 atW = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\natW = instanceMatrix * atW;\n#endif\nvAt = (modelMatrix * atW).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; ${POOL_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat low = 1. - smoothstep(0., .7, vAt.y + .12 * sin(vAt.x * 5. + vAt.z * 3.7) * sin(vAt.x * 2.3 - vAt.z * 6.1)); diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .43, .42), low * ${dirt.toFixed(2)});`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ vec4 pl = poolAt(vAt.xz); vec3 up = inverseTransformDirection(normal, viewMatrix); float h = exp(-max(0., vAt.y - 1.2) * .3); reflectedLight.indirectDiffuse += pl.rgb * h * ${catches.toFixed(2)} * (.62 + .38 * up.y) * diffuseColor.rgb * (1. - .6 * metalnessFactor); reflectedLight.indirectSpecular *= mix(1., pl.a, exp(-max(0., vAt.y) * 1.6)); }`);
  };
  m.customProgramCacheKey = () => 'lit-' + name; return m;
}

// Fog lies low: it's thickest near the ground and thins out above the tents.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying float vFogY;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth = -mvPosition.z; vFogY = cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying float vFogDepth; varying float vFogY;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear, fogFar;\n#endif\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n#ifdef FOG_EXP2\nfloat fogD = fogDensity * mix(1.2, .5, smoothstep(0., 16., vFogY)); float fogFactor = 1. - exp(-fogD * fogD * vFogDepth * vFogDepth);\n#else\nfloat fogFactor = smoothstep(fogNear, fogFar, vFogDepth);\n#endif\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif';

// The soft air around each lamp, with a cone of light falling from the tall ones. All drawn in one go.
export function haze(list) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const n = list.length, at = new Float32Array(n * 4), c = new Float32Array(n * 4); list.forEach((l, i) => { at.set([l.x, l.y, l.z, l.size], i * 4); c.set([l.c.r, l.c.g, l.c.b, l.cone ? 1 : 0], i * 4); });
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute vec4 aAt, aC; varying vec2 v; varying vec4 vC; varying float vY, vK; void main(){ vec4 p = viewMatrix * vec4(aAt.xyz, 1.); float d = -p.z; vK = smoothstep(2., 9., d) * (1. - smoothstep(55., 90., d)); vec3 up = vec3(0., 1., 0.), side = normalize(vec3(viewMatrix[0].x, 0., viewMatrix[2].x)); vec3 w = aAt.xyz + (side * position.x + up * position.y) * aAt.w; vY = w.y; v = position.xy; vC = aC; gl_Position = vK > 0. ? projectionMatrix * viewMatrix * vec4(w, 1.) : vec4(2., 2., 2., 1.); }',
    fragmentShader: 'varying vec2 v; varying vec4 vC; varying float vY, vK; void main(){ float r = length(v), g = pow(max(0., 1. - r), 2.6) * .17; float y = -v.y, w = .05 + y * .62, k = vC.a * smoothstep(0., .06, y) * (1. - smoothstep(w * .35, w, abs(v.x))) * pow(max(0., 1. - y), 1.3) * .15; gl_FragColor = vec4(vC.rgb * (g + k) * vK * smoothstep(0., .8, vY), 1.); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; return o;
}

// Real blades of grass around the player, wherever the map says there is grass.
export function blades(mask, B, n = 5200, R = 13) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let b = 0; b < 3; b++) { const a = b * 2.1, r = 0.05 * b, w = 0.016, x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(a + 1) * w, s = Math.sin(a + 1) * w, o = P.length / 3; P.push(x - c, 0, z - s, x + c, 0, z + s, x + Math.cos(a) * 0.035 - c * 0.7, 0.55, z + Math.sin(a) * 0.035 - s * 0.7, x + Math.cos(a) * 0.035 + c * 0.7, 0.55, z + Math.sin(a) * 0.035 + s * 0.7, x + Math.cos(a) * 0.1, 1, z + Math.sin(a) * 0.1); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([Math.random() * R * 2, Math.random() * R * 2, Math.random()], i * 3); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: { value: 0 }, uC: { value: new THREE.Vector2() }, uMe: { value: new THREE.Vector2() }, uNight: { value: new THREE.Color(0.3, 0.36, 0.62) }, tMask: { value: mask }, tPool: pools.tex, uPoolBox: pools.box, uPool: pools.on },
    vertexShader: `attribute vec3 aO; uniform float t; uniform vec2 uC, uMe; uniform sampler2D tMask; varying vec3 vC;
${THREE.ShaderChunk.fog_pars_vertex}
${POOL_GLSL}
      uniform vec3 uNight; void main(){ vec2 o = mod(aO.xy - uC, ${(R * 2).toFixed(1)}) - ${R.toFixed(1)} + uC; vec4 mk = texture2D(tMask, vec2((o.x - uPoolBox.x) / uPoolBox.z, 1. - (o.y - uPoolBox.y) / uPoolBox.w)); float e = 1. - smoothstep(${(R * 0.7).toFixed(1)}, ${R.toFixed(1)}, length(o - uC)), k = smoothstep(.45, .95, mk.r) * (1. - step(.3, mk.g + mk.b)) * e, h = (.09 + aO.z * .13) * k;
      float an = aO.z * 40.; mat2 q = mat2(cos(an), -sin(an), sin(an), cos(an)); vec3 p = position; p.xz = q * p.xz * (1. + aO.z); vec2 bend = vec2(sin(t * 1.4 + o.x * .7 + o.y * .4), cos(t * 1.1 + o.y * .8)) * .03; vec2 away = o - uMe; float near = 1. - smoothstep(.15, .6, length(away)); bend += normalize(away + .001) * near * .12;
      vec3 w = vec3(o.x + p.x + bend.x * p.y, p.y * h * (1. - near * .5), o.y + p.z + bend.y * p.y); vec4 pl = poolAt(o); vec3 base = mix(vec3(.085, .17, .05), vec3(.24, .24, .08), step(.86, fract(aO.z * 17.))) * (.6 + fract(aO.z * 7.) * .7); vC = base * mix(.35, 1.5, p.y) * (uNight * 1.7 + pl.rgb * 2.2) * pl.a; vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = k > .02 ? projectionMatrix * mvPosition : vec4(2., 2., 2., 1.);
${THREE.ShaderChunk.fog_vertex}
 }`,
    fragmentShader: `varying vec3 vC;
${THREE.ShaderChunk.fog_pars_fragment}
 void main(){ gl_FragColor = vec4(vC, 1.);
${THREE.ShaderChunk.fog_fragment}
 }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
