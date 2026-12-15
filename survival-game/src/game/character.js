import * as THREE from 'three';
import { armourFor, METAL, SOFT } from './armour.js';
import { REAL } from '../config.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Animator } from './anim.js';
import { makePaintTexture } from '../world/textures.js';

// Every person in the game (you, townsfolk, bandits) is the same sculpted body:
// a faceted figure with a defined jaw, cheekbones and brow, skinned to a 20-bone
// skeleton. Each one gets its own colours, build and gear.

export const SKINS = [0xf0c8a8, 0xe0b08a, 0xc8946a, 0xa8764e, 0x8a5a3a, 0x6a4430];
export const HAIRS = [0x2a1a10, 0x4a2e1a, 0x6a4024, 0x9a6a3a, 0xc89a5a, 0xd8d0c0, 0x8a3a1a, 0x1a1a1a];
export const CLOTHES = [0x2f6f8f, 0x8a3a2a, 0x3f6a3a, 0x6a4a8a, 0x8a6a2a, 0x3a3a44, 0xb8a888, 0x2a5a5a, 0x7a4a2a, 0x8a2a4a];
export const DEFAULT_LOOK = { skin: 0xe0b08a, hair: 0x5a3a22, shirt: 0x2f6f8f, pants: 0x4a4038, boots: 0x3a2a1e, hairOn: true, build: 1, tall: 1, body: 'man', style: 'short', beard: false };

const CARRY = Number(typeof location !== 'undefined' && new URLSearchParams(location.search).get('carry')) || 1.9;
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'upperArmL', 'foreArmL', 'handL', 'clavR', 'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const ARMOUR = { head: ['armour_helm'], body: ['armour_chest', 'armour_pauldronL', 'armour_pauldronR'], hands: ['armour_bracerL', 'armour_bracerR'], legs: ['armour_greaveL', 'armour_greaveR'], shield: ['weapon_shield'] };

// The realistic people: natural proportions, real faces, layered clothes. The classic look keeps the first sculpts.
const BODIES = REAL ? { man: 'person-man', woman: 'person-woman', stocky: 'person-stocky' } : { man: 'look9a', woman: 'look9a-woman', stocky: 'look9a-stocky' };
export const HAIR_STYLES = REAL ? ['short', 'swept', 'messy', 'curly', 'long', 'bob', 'tied', 'bun', 'buzz', 'none'] : ['short', 'swept', 'long', 'tied', 'curly', 'bun', 'buzz', 'none'];
export const BEARD_STYLES = REAL ? ['beard', 'stubble', 'goatee', 'moustache'] : ['beard'];
// Armour, hats and helms were shaped on the first sculpt. Where each of its bones sat, and how a part made
// there is resized to sit on the realistic body: [across, along, deep] and a nudge, per bone.
const OLD = { hips: [0, 0.898, 0], spine: [0, 1.037, -0.005], chest: [0, 1.175, -0.01], neck: [0, 1.41, -0.012], head: [0, 1.53, 0], clavL: [0.029, 1.357, 0], upperArmL: [0.219, 1.383, -0.005], foreArmL: [0.26, 1.088, -0.005], handL: [0.282, 0.823, 0.011],
  clavR: [-0.029, 1.357, 0], upperArmR: [-0.219, 1.383, -0.005], foreArmR: [-0.26, 1.088, -0.005], handR: [-0.282, 0.823, 0.011], thighL: [0.094, 0.877, 0], shinL: [0.084, 0.491, 0.01], footL: [0.081, 0.079, -0.005], thighR: [-0.094, 0.877, 0], shinR: [-0.084, 0.491, 0.01], footR: [-0.081, 0.079, -0.005] };
const FIT = { head: [[0.8, 0.8, 0.8], [0, -0.067, 0.018]], neck: [[0.85, 0.9, 0.85], [0, -0.03, 0]], chest: [[0.86, 1.08, 0.92], [0, 0, 0.01]], spine: [[0.88, 0.96, 0.92], [0, 0, 0.012]], hips: [[0.9, 0.9, 0.92], [0, 0, 0.008]],
  clav: [[0.86, 1, 0.92], [0, 0, 0]], upperArm: [[0.9, 0.85, 0.9], [0, 0, 0]], foreArm: [[0.9, 0.98, 0.9], [0, 0, 0]], hand: [[0.9, 0.9, 0.9], [0, 0, 0]], thigh: [[0.95, 1.11, 0.95], [0, 0, 0]], shin: [[0.95, 1.06, 0.95], [0, 0, 0]], foot: [[1, 1, 1], [0, 0, 0]] };
// Place something made for the first sculpt's bone onto the same bone of the realistic body.
function fit(obj, bone, modelSpace = false) {
  if (!REAL) { if (modelSpace) obj.position.set(-REST[bone].x, -REST[bone].y, -REST[bone].z); return obj; }
  const [s, off] = FIT[bone.replace(/[LR]$/, '')] || [[1, 1, 1], [0, 0, 0]], o = OLD[bone] || [0, 0, 0];
  const p = modelSpace ? [-o[0], -o[1], -o[2]] : [obj.position.x, obj.position.y, obj.position.z];
  obj.position.set(p[0] * s[0] + off[0] * (bone.endsWith('R') ? -1 : 1), p[1] * s[1] + off[1], p[2] * s[2] + off[2]);
  obj.scale.set(obj.scale.x * s[0], obj.scale.y * s[1], obj.scale.z * s[2]);
  return obj;
}
const BASES = {};
let HAIR = null, BASE = null;
const HAIRSETS = {};
const REST = {};
// Load the bodies and hairstyles once, before anyone is built.
export async function loadCharacters(dir = `${import.meta.env.BASE_URL}models/`) {
  if (BASE) return;
  const loader = new GLTFLoader();
  const names = Object.values(BODIES);
  const [bodies, hairs] = await Promise.all([Promise.all(names.map((f) => loader.loadAsync(`${dir}${f}.glb`))), Promise.all((REAL ? names.map((f) => f + '-hair') : ['hairstyles']).map((f) => loader.loadAsync(`${dir}${f}.glb`)))]);
  Object.keys(BODIES).forEach((k, i) => {
    const sc = bodies[i].scene;
    sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (!REAL) smooth(o); } });
    const sword = sc.getObjectByName('weapon_sword');
    // Held items sit where the sculpted sword's grip was.
    sc.userData.grip = sword ? sword.position.clone() : new THREE.Vector3(0.012, -0.082, 0.028);
    sword?.parent.remove(sword);
    BASES[k] = sc;
  });
  BASE = BASES.man;
  // Where each bone of the man sits at rest: armour is shaped there and hung on the bone.
  BASE.updateMatrixWorld(true);
  BASE.traverse((o) => { if (o.isSkinnedMesh && !REST.hips) o.skeleton.bones.forEach((b, i) => { REST[b.name] = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[i].clone().invert()); }); });
  hairs.forEach((hair, i) => {
    const H = {};
    hair.scene.traverse((o) => { if (o.name?.startsWith('hair_')) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; if (!REAL) smooth(m); } }); H[o.name.slice(5)] = o; } });
    HAIRSETS[REAL ? Object.keys(BODIES)[i] : 'all'] = H;
  });
  HAIR = HAIRSETS.man || HAIRSETS.all;
}

// Surface detail for people, sampled on the resting body so it moves with them: woven cloth with soft
// folds, strands in hair, leather creases on boots and belts, and faint uneven tone on skin.
function weave(m) {
  if (m.userData.weave || m.name === 'metal' || m.name === 'eye' || m.name === 'iris' || m.name === 'pupil') return;
  m.userData.weave = true;
  const kind = m.name === 'hair' ? 'hair' : m.name === 'skin' || m.name === 'lip' ? 'skin' : m.name === 'shirt' || m.name === 'skirt' || m.name === 'pants' ? 'cloth' : 'leather';
  const body = {
    hair: 'float st = texture2D(weaveMap, vec2(p.x * 9.0 + p.z * 7.0, p.y * 0.9)).g; diffuseColor.rgb *= 0.62 + 0.76 * st;',
    skin: 'float mo = texture2D(weaveMap, p.xy * 2.2 + p.z).b; diffuseColor.rgb *= vec3(0.96 + 0.08 * mo, 0.93 + 0.12 * mo, 0.92 + 0.14 * mo);',
    cloth: 'float th = sin(p.x * 420.0 + p.z * 380.0) * sin(p.y * 400.0); float fold = texture2D(weaveMap, vec2(p.x * 2.4 + p.z * 1.7, p.y * 0.7)).g; diffuseColor.rgb *= (0.93 + 0.07 * th) * (0.72 + 0.5 * fold);',
    leather: 'float cr = texture2D(weaveMap, p.xy * 3.1 + p.z * 2.3).b; diffuseColor.rgb *= 0.7 + 0.55 * cr;',
  }[kind];
  m.onBeforeCompile = (sh) => {
    sh.uniforms.weaveMap = { value: makePaintTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRestP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRestP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRestP; uniform sampler2D weaveMap;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 p = vRestP; ${body} }`);
  };
  m.customProgramCacheKey = () => 'weave-' + kind;
}

// The sculpted models come faceted; weld each part and give it rounded normals for the realistic look.
function smooth(mesh) {
  if (!REAL) return;
  const g = mesh.geometry.clone(); g.deleteAttribute('normal');
  // Baked per-face colour would keep the facets apart: share one averaged colour per point first.
  const C = g.attributes.color, P = g.attributes.position;
  if (C) {
    const sum = new Map(), key = (i) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
    for (let i = 0; i < P.count; i++) { const k = key(i), e = sum.get(k) || sum.set(k, [0, 0, 0, 0]).get(k); e[0] += C.getX(i); e[1] += C.getY(i); e[2] += C.getZ(i); e[3]++; }
    for (let i = 0; i < P.count; i++) { const e = sum.get(key(i)); C.setXYZ(i, e[0] / e[3], e[1] / e[3], e[2] / e[3]); }
  }
  const w = mergeVertices(g, 1e-4); w.computeVertexNormals();
  mesh.geometry = w;
}

// Solid, easy-to-tell-apart clothing colours, so every figure reads at a glance.
const SHIRTS = [0x2f6f8f, 0x8a2f2a, 0x3a7a3a, 0x7a4a9a, 0xb8862a, 0x2a4a8a, 0xa85a2a, 0x4a8a8a, 0x8a8a3a, 0x9a3a6a, 0xd8d0b8, 0x4a4a52, 0x6a3a22, 0x2a6a5a];
const PANTS = [0x4a4038, 0x3a3028, 0x2a3a5a, 0x3a5a3a, 0x5a2a2a, 0x6a5a3a, 0x2a2a30, 0x7a6a50];
export const HATS = ['none', 'straw', 'cap', 'pointed', 'band', 'hood'];
const hatMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: !REAL, ...o });
function hatModel(kind, color) {
  const g = new THREE.Group(); g.name = 'hat';
  const M = (geo, c, pos, o) => { const m = new THREE.Mesh(geo, hatMat(c, o)); m.position.set(...pos); m.castShadow = true; g.add(m); return m; };
  const dark = new THREE.Color(color).multiplyScalar(0.6).getHex();
  if (kind === 'straw') { M(new THREE.CylinderGeometry(0.25, 0.27, 0.025, 9), 0xc8a85a, [0, 0.245, 0]); M(new THREE.CylinderGeometry(0.11, 0.135, 0.1, 8), 0xc8a85a, [0, 0.3, 0]); M(new THREE.CylinderGeometry(0.137, 0.137, 0.03, 8), dark, [0, 0.265, 0]); }
  else if (kind === 'cap') { M(new THREE.CylinderGeometry(0.1, 0.145, 0.1, 8), color, [0, 0.29, -0.01]); M(new THREE.BoxGeometry(0.2, 0.02, 0.13), dark, [0, 0.25, 0.17]); }
  else if (kind === 'pointed') { M(new THREE.CylinderGeometry(0.2, 0.21, 0.025, 9), color, [0, 0.25, 0]); const c = M(new THREE.ConeGeometry(0.14, 0.36, 7), color, [0, 0.43, -0.02]); c.rotation.x = -0.18; M(new THREE.CylinderGeometry(0.143, 0.143, 0.035, 7), 0xd8b040, [0, 0.275, 0]); }
  else if (kind === 'band') { M(new THREE.CylinderGeometry(0.142, 0.142, 0.055, 9), color, [0, 0.215, -0.005]); const k = M(new THREE.BoxGeometry(0.05, 0.12, 0.03), color, [0.06, 0.16, -0.16]); k.rotation.z = 0.4; }
  else if (kind === 'hood') { const h = M(new THREE.IcosahedronGeometry(0.175, 1), color, [0, 0.165, -0.035]); h.scale.set(1, 1.08, 1.08); M(new THREE.CylinderGeometry(0.17, 0.2, 0.09, 8), color, [0, 0.03, -0.02]); }
  return g;
}

function hashLook(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = (n) => { h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h >>> 0) % 1000) / 1000 * n; };
  const body = ['man', 'woman', 'man', 'woman', 'stocky'][Math.floor(r(5))];
  const styles = body === 'woman' ? (REAL ? ['long', 'bob', 'bun', 'tied', 'long', 'curly', 'bob'] : ['long', 'tied', 'bun', 'curly', 'swept', 'long']) : (REAL ? ['short', 'swept', 'messy', 'buzz', 'curly', 'tied', 'short', 'long', 'none'] : ['short', 'swept', 'buzz', 'curly', 'tied', 'short', 'none']);
  return { body, skin: SKINS[Math.floor(r(SKINS.length))], hair: HAIRS[Math.floor(r(HAIRS.length))], style: styles[Math.floor(r(styles.length))], beard: body !== 'woman' && r(1) < 0.5 ? BEARD_STYLES[Math.floor(r(BEARD_STYLES.length))] : false,
    build: 0.96 + r(0.1), tall: body === 'woman' ? 0.93 + r(0.05) : 0.97 + r(0.06), pants: PANTS[Math.floor(r(PANTS.length))], shirt: SHIRTS[Math.floor(r(SHIRTS.length))],
    hat: r(1) < 0.45 ? HATS[1 + Math.floor(r(HATS.length - 1))] : 'none', hatColor: SHIRTS[Math.floor(r(SHIRTS.length))], belt: [0x3a2a1a, 0x6a1a1a, 0x1a1a1a, 0x8a6a2a][Math.floor(r(4))] };
}

const _v = new THREE.Vector3();
export class Character {
  static eye = null;
  static near = 16;
  constructor(look = {}) {
    const base = look.seed ? hashLook(look.seed) : {};
    this.look = { ...DEFAULT_LOOK, ...base, ...look };
    this.root = new THREE.Group();
    this.state = 'idle';
    this.toolKind = 'unarmed';
    this.tool = null;
    this.#build();
    this.setLook({});
  }

  // Build (or rebuild, when the body type changes) the skinned body under this.root.
  #build() {
    const src = BASES[this.look.body] || BASE;
    if (this.model) this.root.remove(this.model);
    const model = SkeletonUtils.clone(src);
    this.root.add(model);
    this.model = model; this.bodyKind = this.look.body;
    // Own copies of the coloured materials, so tinting one person leaves the rest alone.
    this.mats = {};
    const own = (m) => { if (!m.name) return m; return (this.mats[m.name] ||= m.clone()); };
    this.piece = {};
    model.traverse((o) => {
      if (o.name && (o.name.startsWith('armour_') || o.name === 'weapon_shield' || o.name === 'hair')) this.piece[o.name] = o;
      if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    });
    this.worn = {};
    // Two versions of the body: the full one up close, a much lighter one further off.
    this.lod = { hi: model.getObjectByName('body'), lo: model.getObjectByName('body_lo') };
    if (this.lod.lo) this.lod.lo.visible = false;
    this.detail = true;
    // Armour pieces get private materials so each can take its metal's colour.
    for (const [name, o] of Object.entries(this.piece)) {
      if (name === 'hair') { o.visible = false; continue; }
      o.traverse((m) => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); });
      o.visible = false;
    }
    this.bones = {};
    for (const b of BONES) this.bones[b] = model.getObjectByName(b);
    this.hips = this.bones.hips;
    const slot = (hand, sx) => { const g = new THREE.Group(); g.position.copy(src.userData.grip); g.position.x *= sx; hand.add(g); return g; };
    this.toolSlot = slot(this.bones.handR, 1);
    this.leftSlot = slot(this.bones.handL, -1);
    if (this.tool) (this.toolKind === 'bow' ? this.leftSlot : this.toolSlot).add(this.tool);
    const old = this.anim;
    this.anim = new Animator(this.bones, { hipsY: this.bones.hips.position.y });
    if (old) { this.anim.state = old.state; this.anim.t = old.t; }
    this.hairMat = (this.mats.hair ||= new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.85, flatShading: !REAL }));
    this.hairNow = null; this.hatNow = null; this.hatMesh = null; this.earMeshes = null; this.furMeshes = null; this.hairMeshes = [];
    if (this.gear) this.setGear(this.gear);
  }

  #hair() {
    const L = this.look, style = L.hairOn === false ? 'none' : (L.style || 'short');
    const key = style + '+' + (L.beard || '');
    if (key !== this.hairNow) {
      for (const m of this.hairMeshes) m.parent?.remove(m);
      this.hairMeshes = [];
      const H = HAIRSETS[this.bodyKind] || HAIR;
      for (const n of [style, L.beard ? (L.beard === true ? 'beard' : L.beard) : null]) {
        if (!n || !H?.[n]) continue;
        const m = H[n].clone(); if (n !== style) m.name = 'hair_beard';
        m.traverse((o) => { if (o.isMesh) o.material = this.hairMat; });
        this.bones.head.add(m); this.hairMeshes.push(m);
      }
      this.hairNow = key;
    }
    if (L.ears && !this.earMeshes) {
      // Long pointed ears that stick out sideways.
      this.earMeshes = [-1, 1].map((sx) => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 4), this.mats.skin); e.position.set(sx * 0.17, 0.17, -0.01); e.rotation.z = -sx * 1.15; e.scale.z = 0.45; e.castShadow = true; this.bones.head.add(fit(e, 'head')); return e; });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 4), this.mats.skin); nose.position.set(0, 0.13, 0.15); nose.rotation.x = Math.PI / 2; this.bones.head.add(fit(nose, 'head')); this.earMeshes.push(nose);
    }
    if (L.fur && !this.furMeshes) {
      // A shaggy coat: a tall domed crown, a ruff over the shoulders and tufts on the forearms.
      const F = (geo, bone, pos, sc) => { const m = new THREE.Mesh(geo, this.hairMat); m.position.set(...pos); m.scale.set(...sc); m.castShadow = true; this.bones[bone].add(fit(m, bone)); return m; };
      this.furMeshes = [
        F(new THREE.ConeGeometry(0.15, 0.3, 6), 'head', [0, 0.3, -0.03], [1, 1, 1.1]),
        F(new THREE.IcosahedronGeometry(0.15, 0), 'head', [0, 0.16, -0.07], [1.05, 1.15, 1.0]),
        F(new THREE.IcosahedronGeometry(0.24, 0), 'chest', [0, 0.16, -0.02], [1.35, 0.8, 1.05]),
        F(new THREE.ConeGeometry(0.075, 0.24, 5), 'foreArmL', [0, -0.14, -0.03], [1, 1, 1]),
        F(new THREE.ConeGeometry(0.075, 0.24, 5), 'foreArmR', [0, -0.14, -0.03], [1, 1, 1]),
      ];
    }
    const hat = this.gear?.head ? 'none' : (L.hat || 'none'), hk = hat + (L.hatColor || 0);
    if (hk !== this.hatNow) {
      if (this.hatMesh) this.hatMesh.parent?.remove(this.hatMesh);
      this.hatMesh = hat !== 'none' ? hatModel(hat, L.hatColor ?? 0x6a3a22) : null;
      if (this.hatMesh) { this.bones.head.add(fit(this.hatMesh, 'head')); if (REAL) this.hatMesh.position.y -= 0.022; }
      this.hatNow = hk;
    }
    // A helmet hides the hair on top but leaves a beard.
    // A cloth hat sits on the hair, so the hair still shows around it; helms and hoods cover it.
    const covered = (this.gear?.head && !String(this.gear.head.style).startsWith('robe:')) || (this.hatMesh && hat !== 'band');
    this.hairMeshes.forEach((m) => { m.visible = !(covered && !m.name.includes('beard')); });
  }

  // Change body, colours, hair and build in place (used by the character creator).
  setLook(look) {
    Object.assign(this.look, look);
    const L = this.look;
    if ((L.body || 'man') !== (this.bodyKind || 'man')) this.#build();
    const set = (name, c) => this.mats[name]?.color.setHex(c);
    set('skin', L.skin); this.mats.skin?.color.multiplyScalar(REAL ? 0.95 : 0.8);
    set('shirt', L.shirt); set('skirt', L.shirt); set('pants', L.pants); set('boots', L.boots);
    this.hairMat.color.setHex(L.hair);
    this.mats.lip?.color.setHex(new THREE.Color(L.skin).multiplyScalar(0.6).getHex());
    // A touch stockier with a larger head, so people read clearly from the far camera.
    this.model.scale.set((L.build || 1) * (REAL ? 1 : 1.12), L.tall || 1, (L.build || 1) * (REAL ? 1 : 1.12));
    this.bones.head?.scale.setScalar(L.headScale || (REAL ? 1 : 1.16));
    // Chunky, broad-shouldered figures: thick limbs, wide chest, big hands and feet.
    const B = this.bones, w = REAL ? 0 : L.body === 'woman' ? 0.9 : 1;
    for (const k of ['upperArmL', 'upperArmR']) B[k]?.scale.set(1 + 0.34 * w, L.fur ? 1.16 : 1, 1 + 0.34 * w);
    for (const k of ['thighL', 'thighR']) B[k]?.scale.set(1 + 0.24 * w, 1, 1 + 0.24 * w);
    for (const k of ['clavL', 'clavR']) B[k]?.scale.set(1 + 0.1 * w, 1.12, 1.12);
    for (const k of ['handL', 'handR']) B[k]?.scale.setScalar(REAL ? 1 : 1.12);
    for (const k of ['footL', 'footR']) B[k]?.scale.set(REAL ? 1 : 1.1, 1, REAL ? 1 : 1.12);
    if (L.belt != null) set('belt', L.belt);
    // Flat blocks of colour, no sheen.
    for (const m of Object.values(this.mats)) if (m.name !== 'metal') { m.flatShading = !REAL; m.roughness = m.name === 'eye' || m.name === 'iris' || m.name === 'pupil' ? 0.25 : REAL ? 0.8 : 1; m.metalness = 0; m.needsUpdate = true; }
    if (REAL) for (const m of Object.values(this.mats)) weave(m);
    if (REAL) { this.mats.skin && (this.mats.skin.roughness = 0.62); this.hairMat.roughness = 0.55; }
    this.#hair();
    if (this.gear) this.setGear(this.gear);
  }

  // Show worn armour: gear = { head, body, legs, hands, feet, shield } of { color, metal }.
  setGear(gear) {
    this.gear = gear;
    const L = this.look;
    const tint = (o, g) => o.traverse((m) => {
      if (!m.isMesh) return;
      for (const mm of Array.isArray(m.material) ? m.material : [m.material]) {
        mm.color.setHex(g.color ?? 0x888888).multiplyScalar(g.metal ? (REAL ? 1.15 : 0.85) : 0.95);
        mm.metalness = g.metal ? (REAL ? 0.3 : 0.55) : 0; mm.roughness = g.metal ? (REAL ? 0.46 : 0.42) : 0.85;
      }
    });
    if (REAL) this.#wear(gear);
    else for (const [slot, names] of Object.entries(ARMOUR)) for (const n of names) {
      const o = this.piece[n]; if (!o) continue;
      const g = gear[slot];
      // Cloth and leather on the body and legs show as coloured clothes, not plate.
      o.visible = !!g && (g.metal || slot === 'head' || slot === 'hands' || slot === 'shield');
      if (o.visible) tint(o, g);
    }
    this.mats.shirt?.color.setHex(gear.body && !gear.body.metal ? gear.body.color ?? L.shirt : L.shirt);
    this.mats.skirt?.color.copy(this.mats.shirt?.color || this.mats.skirt.color);
    this.mats.pants?.color.setHex(gear.legs ? (gear.legs.metal ? (REAL ? 0x3a3c40 : new THREE.Color(gear.legs.color ?? L.pants).multiplyScalar(0.55).getHex()) : gear.legs.color ?? L.pants) : L.pants);
    this.mats.boots?.color.setHex(gear.feet ? gear.feet.color ?? L.boots : L.boots);
    this.#hair();
  }

  // Hang each worn slot's parts on their bones; a slot is only rebuilt when what is worn there changes.
  #wear(gear) {
    for (const slot of ['head', 'body', 'legs', 'hands', 'shield']) {
      const g = gear[slot], key = g?.style ? `${g.style}|${g.color}` : '';
      if (this.worn[slot]?.key === key) continue;
      for (const o of this.worn[slot]?.objs || []) o.parent?.remove(o);
      const objs = []; this.worn[slot] = { key, objs };
      if (!key) continue;
      for (const pc of armourFor(g.style, slot, g.color)) {
        const bone = this.bones[pc.bone], r = REST[pc.bone]; if (!bone || !r) continue;
        const grp = fit(new THREE.Group(), pc.bone, true);
        for (const [geo, mat] of [[pc.metal, METAL], [pc.soft, SOFT]]) if (geo) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.userData.entity = this.root.userData.entity; grp.add(m); }
        bone.add(grp); objs.push(grp);
      }
    }
  }

  setDetail(hi) {
    if (!this.lod?.lo || hi === this.detail) return;
    this.detail = hi; this.lod.hi.visible = hi; this.lod.lo.visible = !hi;
  }

  // kind: the item's shape (axe, net, rod, bow, ...) so the animations can pick the right motion.
  setTool(mesh, kind = null) {
    if (this.tool) this.tool.parent?.remove(this.tool);
    this.tool = mesh; this.toolKind = mesh ? kind : 'unarmed';
    if (mesh) (kind === 'bow' ? this.leftSlot : this.toolSlot).add(mesh);
  }

  // Play a short flinch on top of whatever the body is doing.
  hit() { this.anim.hit(); }

  // state: idle | walk | run | chop | mine | fish | cook | light | smith | smelt | craft | pick | attack | shoot | cast | talk | dead
  update(dt) {
    this.anim.update(dt, this.state, { speed: this.moveSpeed, tool: this.toolKind, attackSpeed: this.attackSpeed });
    this.strikePhase = this.anim.cyclePhase();
    if (this.lod?.lo && (this.lodT = (this.lodT || 0) - dt) < 0) {
      this.lodT = 0.4 + Math.random() * 0.2;
      const p = this.root.getWorldPosition(_v), e = Character.eye;
      this.setDetail(!e || (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < Character.near ** 2);
    }
    // At rest a tool hangs from the hand, head down beside the leg; it only comes up to work or fight.
    if (this.toolSlot) {
      const rest = (this.state === 'idle' || this.state === 'walk' || this.state === 'run' || this.state === 'talk') && this.toolKind !== 'staff' && this.toolKind !== 'rod' && this.toolKind !== 'bow';
      const want = rest ? CARRY : this.toolKind === 'rod' && this.state !== 'fish' ? -0.75 : 0;
      this.toolSlot.rotation.x += (want - this.toolSlot.rotation.x) * Math.min(1, dt * 10);
    }
  }
}
