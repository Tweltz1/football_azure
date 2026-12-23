import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { surfaces, mist, glow } from './textures.js';
import { clock } from './build.js';
import { ghostTime } from './people.js';

// The camera, the moon, the wet ground that mirrors the lights, and the glow.
export class Stage {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(42, 1, 0.3, 140); this.look = new THREE.Vector3(); this.eye = new THREE.Vector3(0, 12, 14); this.quality = 1;
    this.sky = new THREE.HemisphereLight(0x7a80d8, 0x4a2c4c, 0.95); this.moon = new THREE.DirectionalLight(0x9fb0ff, 2.0); this.moon.castShadow = true; this.moon.shadow.mapSize.set(1024, 1024); const c = this.moon.shadow.camera; c.left = c.bottom = -14; c.right = c.top = 14; c.near = 1; c.far = 50; this.moon.shadow.bias = -0.0006; this.moon.shadow.normalBias = 0.03; this.moon.shadow.radius = 3;
    this.key = new THREE.PointLight(0xffa860, 26, 9, 1.8); this.exit = new THREE.PointLight(0xff9a50, 40, 13, 1.8); this.fly = new THREE.PointLight(0xffc050, 0, 9, 1.7); this.side = [new THREE.PointLight(0xff9a58, 60, 16, 1.7), new THREE.PointLight(0xff8a5a, 60, 16, 1.7)];
    this.scene.add(this.sky, this.moon, this.moon.target, this.key, this.exit, this.fly, ...this.side); this.scene.environment = this.#env(); this.scene.environmentIntensity = 0.75;
    this.#ground(); this.#air();
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); this.comp.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.55, 1.0); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // Soft vignette, and the smear of a night winding back (k).
      fragmentShader: `uniform sampler2D tDiffuse; uniform float k, t; varying vec2 v; void main(){ vec2 p = v - .5; float r = length(p); float a = k * .9 * (.6 - r); vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * (1. - k * .12) + .5; float s = k * .02 + r * r * .0025; vec3 c = vec3(texture2D(tDiffuse, q + p * s).r, texture2D(tDiffuse, q).g, texture2D(tDiffuse, q - p * s).b); c = mix(c, c * c * (3. - 2. * c), .22); c *= 1. - smoothstep(.35, .95, r) * .55; c = mix(c, vec3(1., .82, .55), k * k * .5); gl_FragColor = vec4(c, 1.); }` }); this.comp.addPass(this.grade); this.resize();
  }
  #env() {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x141230); const add = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    add(0xffa050, 9, -6, 2.4, -5, 3, 1.2); add(0xff7050, 7, 6, 2, -4, 2.4, 1); add(0xffc070, 8, 5, 1.6, 6, 3, 0.7); add(0x60d0c8, 4, -6, 2, 5, 2, 0.8); add(0x8aa0ff, 3, 0, 9, 1, 7, 7); add(0xffb060, 6, 0, 1.4, -8, 8, 0.4); for (let i = 0; i < 26; i++) add(0xffc890, 16, Math.cos(i * 2.4) * 7, 0.8 + (i % 5), Math.sin(i * 2.4) * 7, 0.3, 0.3);
    const p = new THREE.PMREMGenerator(this.r), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
  }
  #ground() {
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType }); this.mirror = new THREE.PerspectiveCamera(); this.tm = { value: new THREE.Matrix4() }; this.water = { value: 0 }; this.bounds = { value: new THREE.Vector2(9, 9) };
    const s = surfaces.cobble(), m = (this.gmat = new THREE.MeshStandardMaterial({ ...s, normalScale: new THREE.Vector2(1.1, 1.1), color: 0xffffff })); const g = new THREE.PlaneGeometry(120, 120); g.rotateX(-Math.PI / 2); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 40, u.getY(i) * 40); }
    m.onBeforeCompile = (h) => {
      h.uniforms.tMir = { value: this.rt.texture }; h.uniforms.mMir = this.tm; h.uniforms.uW = this.water; h.uniforms.uB = this.bounds; h.uniforms.uT = clock;
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mMir; varying vec4 vM; varying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(position, 1.)).xyz; vM = mMir * vec4(vWp, 1.);');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMir; uniform float uW, uT; uniform vec2 uB; varying vec4 vM; varying vec3 vWp; float vh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(vh(i), vh(i + vec2(1., 0.)), f.x), mix(vh(i + vec2(0., 1.)), vh(i + 1.), f.x), f.y); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat pud = smoothstep(.5, .66, vn(vWp.xz * .42) * .65 + vn(vWp.xz * 1.3 + 7.) * .35) * (1. - uW); roughnessFactor = mix(roughnessFactor, .07, pud * .85); diffuseColor.rgb *= 1. - pud * .45;')
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 rip = vec2(sin(vWp.x * 2.1 + uT * 1.1 + sin(vWp.z * 1.7 + uT)), sin(vWp.z * 2.7 - uT * 1.3 + sin(vWp.x * 1.3)));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .03, .06), uW);\nfloat outside = smoothstep(0., 1.2, max(abs(vWp.x) - uB.x, abs(vWp.z) - uB.y)); diffuseColor.rgb *= mix(vec3(1.12, 1.02, .98), vec3(.42, .4, .52), outside);')
        .replace('#include <opaque_fragment>', `vec2 mu = vM.xy / vM.w; vec3 wn = inverseTransformDirection(normal, viewMatrix); float wet = 1. - smoothstep(.1, .8, roughnessFactor); vec2 off = mix(wn.xz * .055, rip * .012, uW);
          vec3 refl = texture2D(tMir, mu + off).rgb * .5 + texture2D(tMir, mu + off * 1.8 + vec2(0., .006)).rgb * .3 + texture2D(tMir, mu + off * .4 - vec2(0., .01)).rgb * .2;
          float fr = .16 + .84 * pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.); outgoingLight += min(refl, vec3(1.5)) * fr * mix(.22 + wet * 1.1, 1.25, uW);
          #include <opaque_fragment>`);
    };
    this.ground = new THREE.Mesh(g, m); this.ground.receiveShadow = true; this.scene.add(this.ground);
  }
  #air() {
    this.mists = new THREE.Group(); for (let i = 0; i < 16; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist(), color: 0x8f86d0, transparent: true, opacity: 0.12, depthWrite: false })); m.scale.set(13, 4.5, 1); m.position.set((Math.random() - 0.5) * 44, 0.9, -26 + Math.random() * 40); m.userData.v = 0.15 + Math.random() * 0.3; this.mists.add(m); } this.scene.add(this.mists);
    const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 34, Math.random() * 6, (Math.random() - 0.5) * 34], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: glow(), color: 0xffc890, size: 0.13, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); this.scene.add(this.dust);
    // Night sky: a big moon, stars and a warm haze over the fair.
    const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { fog: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; uniform vec3 fog; float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); } void main(){ vec3 n = normalize(d); vec3 c = mix(fog, vec3(.012, .014, .05), smoothstep(-.02, .55, n.y)); c += vec3(.42, .16, .12) * exp(-abs(n.y) * 9.) * smoothstep(.4, -1., n.z) * .8; vec3 q = floor(n * 120.); vec3 o = fract(n * 120.) - .5; c += step(.988, h(q)) * h(q + 1.) * smoothstep(.22, .02, length(o)) * smoothstep(.05, .3, n.y) * vec3(1.1, 1.05, 1.); vec3 m = normalize(vec3(.34, .46, -1.)); float a = dot(n, m); c += smoothstep(.9966, .9971, a) * vec3(.95, .9, .76) * (.85 + .15 * sin(n.x * 70.) * sin(n.y * 90.)); c += vec3(.5, .5, .8) * pow(max(a, 0.), 160.) * .5; gl_FragColor = vec4(c, 1.); }` }); this.skyM = sky; this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), sky); this.scene.add(this.dome);
  }
  mood(look, ride) {
    this.scene.fog = new THREE.FogExp2(look.fog, 0.021); this.skyM.uniforms.fog.value.set(look.fog); this.moon.color.set(look.moon); this.water.value = look.water ? 1 : 0; this.ground.position.y = look.water ? -0.75 : 0; this.gmat.roughness = look.water ? 0.25 : 1; this.gmat.normalScale.setScalar(look.water ? 0 : 1.1); this.gmat.envMapIntensity = look.water ? 0.3 : 1;
    this.exit.position.copy(ride.exitPos); const w = ride.sim.w; this.bounds.value.set(w - 2, ride.sim.h - 2); this.side[0].position.set(-w - 0.5, 3, -ride.sim.h * 0.35); this.side[1].position.set(w + 0.5, 3, ride.sim.h * 0.1);
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2) * this.quality; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.bloom.resolution.set(w / 2, h / 2); this.cam.aspect = w / h; this.cam.fov = w < h ? 50 : 36; this.cam.updateProjectionMatrix(); const k = h > w ? h : w; this.rt.setSize(Math.round((w / k) * 640 * this.quality), Math.round((h / k) * 640 * this.quality)); this.tall = w < h;
  }
  #reflect() {
    const c = this.cam, y = this.ground.position.y, m = this.mirror; m.fov = c.fov; m.aspect = c.aspect; m.near = c.near; m.far = c.far; m.updateProjectionMatrix();
    m.position.set(c.position.x, 2 * y - c.position.y, c.position.z); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion); m.up.set(0, -1, 0); m.lookAt(c.position.x + f.x, m.position.y - f.y, c.position.z + f.z); m.updateMatrixWorld();
    // Everything under the ground is cut away (oblique near plane).
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y - 0.01).applyMatrix4(m.matrixWorldInverse), P = m.projectionMatrix, q = new THREE.Vector4((Math.sign(pl.normal.x) + P.elements[8]) / P.elements[0], (Math.sign(pl.normal.y) + P.elements[9]) / P.elements[5], -1, (1 + P.elements[10]) / P.elements[14]), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); v.multiplyScalar(2 / v.dot(q)); P.elements[2] = v.x; P.elements[6] = v.y; P.elements[10] = v.z + 1; P.elements[14] = v.w;
    this.tm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(P).multiply(m.matrixWorldInverse);
    const r = this.r, tm = r.toneMapping, sh = r.shadowMap.autoUpdate; this.ground.visible = this.mists.visible = this.dust.visible = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, m); r.setRenderTarget(null); r.toneMapping = tm; r.shadowMap.autoUpdate = sh; this.ground.visible = this.mists.visible = this.dust.visible = true;
  }
  render(dt, t) {
    clock.value = t; ghostTime.value = t; for (const m of this.mists.children) { m.position.x += m.userData.v * dt; if (m.position.x > 24) m.position.x = -24; } this.dust.rotation.y = t * 0.012;
    this.cam.position.copy(this.eye); this.cam.lookAt(this.look); this.cam.updateMatrixWorld(); this.dome.position.copy(this.eye); this.moon.target.position.set(this.look.x, 0, this.look.z); this.moon.position.set(this.look.x + 7, 17, this.look.z + 4); this.grade.uniforms.t.value = t;
    if (this.r.shadowMap.needsUpdate !== undefined && !this.shadowed) { this.shadowed = true; }
    this.#reflect(); this.comp.render(dt);
  }
}
