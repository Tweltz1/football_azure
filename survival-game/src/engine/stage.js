import * as THREE from 'three';
import { REAL } from '../config.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildSky, sunVector } from '../world/sky.js';
import { FIRE } from '../world/fire.js';

// Colour grade, folded into the filmic tone curve so it costs nothing extra on phones: a touch more
// colour, cool shadows, warm highlights and a gentle S-curve for depth. ?grade=0 turns it off.
const GRADE = new URLSearchParams(location.search).get('grade') !== '0';
if (GRADE && !THREE.ShaderChunk.tonemapping_pars_fragment.includes('ACESFilmicToneMappingBase')) {
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 ACESFilmicToneMapping( vec3 color ) {', 'vec3 ACESFilmicToneMappingBase( vec3 color ) {') + `
vec3 ACESFilmicToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMappingBase( color );
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  c = max( mix( vec3( l ), c, 1.2 ), 0.0 );
  c *= mix( vec3( 0.9, 0.98, 1.1 ), vec3( 1.07, 1.0, 0.89 ), smoothstep( 0.03, 0.55, l ) );
  vec3 g = sqrt( c );
  g += 0.14 * ( g - 0.5 ) * ( 1.0 - abs( 2.0 * g - 1.0 ) );
  return saturate( g * g );
}`;
}
const Q = new URLSearchParams(location.search);
const SUN = +(Q.get('sun') || 3), HEMI = +(Q.get('hemi') || 1.6), EXPO = +(Q.get('expo') || 1);
// Renderer, camera, sky, sun, fog and post effects. Time of day drives the light.
export class Stage {
  constructor(canvas, { shot = false, quality = 'high' } = {}) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: shot });
    this.renderer = r;
    this.quality = quality;
    // Phones and other slower devices: fewer pixels, no bloom, smaller shadow map.
    this.lite = quality !== 'high';
    r.setPixelRatio(Math.min(window.devicePixelRatio, this.lite ? 1.25 : 2));
    r.setSize(innerWidth, innerHeight);
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 0.55;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.5, 12000);
    this.camera.layers.enable(1);

    this.sunDir = new THREE.Vector3();
    this.sky = buildSky();
    this.scene.add(this.sky);
    this.fog = new THREE.FogExp2(0xa9c2d2, 0.00035);
    this.scene.fog = this.fog;

    this.sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.lite ? 1024 : 2048, this.lite ? 1024 : 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 1600;
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.35;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ec, 0x4b5634, 0.7);
    this.scene.add(this.hemi);
    this.stars = buildStars();
    this.scene.add(this.stars);
    this.nightSky = new THREE.Color(0x0d1830);


    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: this.lite ? 0 : 4 });
    this.composer = new EffectComposer(r, rt);
    this.composer.setPixelRatio(r.getPixelRatio());
    this.composer.setSize(innerWidth, innerHeight);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.14, 0.4, 1.6);
    if (!this.lite) this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    FIRE.viewH.value = innerHeight * r.getPixelRatio();
    addEventListener('resize', () => this.resize());
    this.setTime(10.5);
  }

  resize() {
    FIRE.viewH.value = innerHeight * this.renderer.getPixelRatio();
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.composer.setSize(innerWidth, innerHeight);
  }

  // hour 0..24. Sun arcs from east (5.5) to west (19.5); the moon lights the night.
  setTime(hour, weather = 0) {
    this.hour = hour;
    const day = (hour - 5.5) / 14; // 0 sunrise .. 1 sunset
    const elev = Math.sin(Math.PI * day) * 54 - 3;
    const az = 105 + day * 150;
    const dayAmt = THREE.MathUtils.smoothstep(elev, -5, 8);
    const night = 1 - dayAmt;
    const warm = 1 - THREE.MathUtils.smoothstep(elev, 3, 26);
    this.sunDir.copy(sunVector(Math.max(elev, -10), az));
    const u = this.sky.material.uniforms;
    u.grey.value = weather;
    // Moon: opposite side of the sky, cool and soft.
    this.lightDir = night > 0.5 ? sunVector(38, az + 180) : this.sunDir;
    const moon = THREE.MathUtils.smoothstep(night, 0.5, 0.9);
    const sunI = SUN * dayAmt * (1 - weather * 0.2);
    this.sun.intensity = night > 0.5 ? 0.9 * moon * (1 - weather * 0.6) : sunI;
    if (night > 0.5) this.sun.color.setRGB(0.62, 0.74, 1.0);
    else this.sun.color.setRGB(1, 0.94 - warm * 0.28, 0.85 - warm * 0.5);
    this.hemi.intensity = HEMI * (0.6 + 0.4 * dayAmt);
    this.hemi.color.setRGB(lerp(0.36, 0.75, dayAmt), lerp(0.46, 0.85, dayAmt), lerp(0.72, 0.93, dayAmt));
    this.hemi.groundColor.setRGB(lerp(0.1, 0.3, dayAmt), lerp(0.12, 0.34, dayAmt), lerp(0.16, 0.2, dayAmt));
    const fogDay = new THREE.Color(0xa9c2d2).lerp(new THREE.Color(0xe0a878), warm * 0.7).lerp(new THREE.Color(0x9aa3a8), weather);
    this.fog.color.copy(fogDay).lerp(new THREE.Color(0x1a2a46), night);
    this.fog.density = REAL ? 0.0011 : 0; // clear air outdoors (Tyler: no fog); caves set their own
    if (REAL) { this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.sun.color.setRGB(1, 0.9, 0.74); this.sky.material.uniforms.low.value.set(0xc9d8e2); this.sky.material.uniforms.top.value.set(0x3f72b4); this.sky.material.uniforms.sun.value.copy(this.sunDir); this.sky.material.uniforms.glow.value = 1; }
    this.renderer.toneMappingExposure = REAL ? EXPO * 1.15 : EXPO;
    this.sky.visible = night < 0.97;
    this.scene.background = this.nightSky;
    this.stars.material.opacity = THREE.MathUtils.smoothstep(night, 0.55, 1) * (1 - weather);
    this.stars.visible = this.stars.material.opacity > 0.01;
    this.nightAmt = night;
  }

  followShadow(target) {
    // Snap to texel grid to keep shadow edges stable while walking.
    const snap = 140 / (this.lite ? 1024 : 2048) * 2;
    const tx = Math.round(target.x / snap) * snap, tz = Math.round(target.z / snap) * snap;
    this.sun.target.position.set(tx, target.y, tz);
    this.sun.position.set(tx, target.y, tz).addScaledVector(this.lightDir || this.sunDir, 800);
    this.stars.position.copy(this.camera.position);
    this.sky.position.copy(this.camera.position);
  }

  render() {
    // Phones draw straight to the screen: fewer moving parts, the same colours on every device.
    if (this.lite) this.renderer.render(this.scene, this.camera); else this.composer.render();    this.#drawFace();
  }

  // A live close-up of whoever is speaking, drawn into a window of the talk box.
  // root: the speaker's model, head: its head bone, rect: the window in page pixels.
  showFace(root, head, rect) {
    if (!root || !head) { this.face = null; return; }
    if (this.face?.root !== root) this.scene.traverse((o) => { if (o.isLight) o.layers.enable(FACE); });
    this.face = { root, head, rect };
  }
  #drawFace() {
    const f = this.face; if (!f || !f.rect || f.rect.w < 8) return;
    const r = this.renderer, sc = this.scene;
    if (!this.faceCam) { this.faceCam = new THREE.PerspectiveCamera(22, 1, 0.05, 30); this.faceCam.layers.set(FACE); }
    const cam = this.faceCam;
    f.root.traverse((o) => o.layers.enable(FACE));
    f.root.updateWorldMatrix(true, true);
    const at = f.head.getWorldPosition(_fa), k = f.head.getWorldScale(_fb).y, fw = f.root.getWorldDirection(_fb);
    at.y += 0.085 * k;
    // a little off to one side, at eye height, like sitting across a table
    const yaw = Math.atan2(fw.x, fw.z) + 0.32, d = 0.98 * k;
    cam.position.set(at.x + Math.sin(yaw) * d, at.y + 0.02 * k, at.z + Math.cos(yaw) * d);
    cam.aspect = f.rect.w / f.rect.h; cam.updateProjectionMatrix(); cam.lookAt(at);
    const H = r.domElement.clientHeight, { x, y, w, h } = f.rect;
    const bg = sc.background, auto = r.autoClear, shadow = r.shadowMap.autoUpdate, alpha = r.getClearAlpha(); r.getClearColor(_fc);
    r.setRenderTarget(null);
    r.setViewport(x, H - y - h, w, h); r.setScissor(x, H - y - h, w, h); r.setScissorTest(true);
    sc.background = null; r.autoClear = false; r.shadowMap.autoUpdate = false;
    r.setClearColor(0x3a3128, 1); r.clear(true, true, false);
    // a soft fill so a face turned from the sun is still readable
    const fill = this.hemi.intensity; this.hemi.intensity = Math.max(fill * 2.6, 1.6);
    r.render(sc, cam);
    this.hemi.intensity = fill;
    sc.background = bg; r.autoClear = auto; r.shadowMap.autoUpdate = shadow; r.setClearColor(_fc, alpha);
    r.setScissorTest(false); r.setViewport(0, 0, r.domElement.clientWidth, H);
  }
}

const FACE = 5, _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fc = new THREE.Color();
function lerp(a, b, t) { return a + (b - a) * t; }

function buildStars() {
  const n = 1800, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const y = 0.05 + r() * 0.95, a = r() * Math.PI * 2, h = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * h * 9000, y * 9000, Math.sin(a) * h * 9000], i * 3);
    const b = 0.5 + r() * 0.5, t = r();
    col.set([b * (t < 0.2 ? 1 : 0.85), b * 0.9, b * (t > 0.8 ? 0.8 : 1)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false; p.renderOrder = -1;
  return p;
}
