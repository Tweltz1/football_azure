import * as THREE from 'three';
import { armourFor, METAL, SOFT } from './armour.js';
import { refit, carry } from './bodyfit.js';
import { REAL } from '../config.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Animator, STANCE } from './anim.js';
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
const BODIES = REAL ? { man: 'person-man', woman: 'person-woman' } : { man: 'look9a', woman: 'look9a-woman', stocky: 'look9a-stocky' };
export const HAIR_STYLES = REAL ? ['parted', 'long', 'buns', 'buzz', 'none'] : ['short', 'swept', 'long', 'tied', 'curly', 'bun', 'buzz', 'none'];
export const BEARD_STYLES = ['beard'];
export const OUTFITS = ['peasant', 'ranger'];
// Older saves and written looks name hairstyles the first bodies had; each maps to the nearest one here.
const HAIR_AS = { short: 'simpleparted', swept: 'simpleparted', messy: 'simpleparted', curly: 'simpleparted', parted: 'simpleparted', long: 'long', bob: 'long', tied: 'buns', bun: 'buns', buns: 'buns', buzz: 'buzzed', stubble: 'beard', goatee: 'beard', moustache: 'beard', beard: 'beard' };
// Parts of an outfit that are worn or left off per person.
const EXTRAS = ['hood', 'pauldron', 'belt', 'bracer', 'kneepads'];
const SKIN_TONE = new THREE.Color(0xc08a64);   // the painted skin's own tone; a look's skin colour is applied relative to it
const TEX = {};
// Armour, hats and helms were shaped on the first sculpt; bodyfit reshapes each onto the body that wears it.
const FITTED = new Map();
// A model made relative to one of the first sculpt's bones (a hat, ears), reshaped for a body and ready to hang on that bone.
function fit(obj, bone, body = 'man', snug = 1) {
  if (!REAL) return obj;
  obj.updateMatrixWorld(true);
  const out = new THREE.Group(); out.name = obj.name;
  obj.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); const m = new THREE.Mesh(refit(g, body, bone, 'bone', snug), o.material); m.castShadow = o.castShadow; out.add(m); });
  return out;
}
// A slot's armour for a body: [{ bone, metal, soft }], each shape relative to that body's bone.
function fittedArmour(style, slot, color, body) {
  const key = `${style}|${slot}|${color}|${body}`; if (FITTED.has(key)) return FITTED.get(key);
  const out = armourFor(style, slot, color).map((pc) => { const o = { bone: pc.bone };
    for (const k of ['metal', 'soft']) o[k] = pc[k] ? (slot === 'shield' ? carry(pc[k].clone(), body, pc.bone) : refit(pc[k].clone(), body, pc.bone, 'model', slot === 'head' && style.startsWith('robe:') ? 1.4 : 1)) : null; return o; });
  FITTED.set(key, out); return out;
}
// Hair is drawn only below a height in the head's own space (see cut above).
function hairCut(m, cut) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCut = cut;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHy = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHy; uniform float uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vHy > uCut) discard;');
  };
  m.customProgramCacheKey = () => 'haircut';
  return m;
}
const BLADES = new Set(['sword', 'dagger', 'greatsword', 'scimitar', 'mace', 'spear']);
const HOLD_OF = (k) => (BLADES.has(k) ? 'blade' : k === 'axe' || k === 'pickaxe' || k === 'hammer' ? 'haft' : k === 'staff' || k === 'bow' ? k : null);
// How the hand's slot turns the item while carried (x, y, z), per way of holding it.
const TILT = { blade: [1.4, 0, 0], haft: [0.7, 0, 0], staff: [1.57, 0, 0], bow: [0.3, 0, 0], staffCast: [0.6, 0, 0], chop: [1.3, 0, 0] };
if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('shot')) window.__TILT = TILT;
// The axe only lies level as it meets the trunk; through the wind-up it stays in line with the arm.
const chopTilt = (t) => { const ph = t % 1.55, w = Math.max(0, 1 - Math.abs(ph - 0.45) / 0.35); return [TILT.chop[0] * w, 0, 0]; };
const BASES = {};
let HAIR = null, BASE = null;
const HAIRSETS = {};
const REST = {};
// Load the bodies and hairstyles once, before anyone is built.
export async function loadCharacters(dir = `${import.meta.env.BASE_URL}models/`) {
  if (BASE) return;
  const loader = new GLTFLoader();
  if (REAL) {
    const tl = new THREE.TextureLoader();
    const T = (f, colour = true) => tl.loadAsync(`${dir}tex/${f}`).then((t) => { t.flipY = false; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; TEX[f] = t; });
    const list = ['eye.png', 'skin-man.jpg', 'skin-woman.jpg', 'skin-man-bare.jpg', 'skin-woman-bare.jpg', 'hair-1.jpg', 'hair-2.jpg'];
    for (const o of OUTFITS) list.push(`${o}-1.jpg`, `${o}-2.jpg`, `${o}-3.jpg`);
    await Promise.all([...list.map((f) => T(f)), ...['hair-1-n.jpg', 'hair-2-n.jpg', ...OUTFITS.flatMap((o) => [`${o}-n.jpg`, `${o}-orm.jpg`])].map((f) => T(f, false))]);
  }
  const names = Object.values(BODIES);
  const [bodies, hairs] = await Promise.all([Promise.all(names.map((f) => loader.loadAsync(`${dir}${f}.glb`))), Promise.all((REAL ? names.map((f) => f + '-hair') : ['hairstyles']).map((f) => loader.loadAsync(`${dir}${f}.glb`)))]);
  Object.keys(BODIES).forEach((k, i) => {
    const sc = bodies[i].scene;
    sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (!REAL) smooth(o); } });
    const sword = sc.getObjectByName('weapon_sword');
    // Held items sit where the sculpted sword's grip was.
    sc.userData.grip = sword ? sword.position.clone() : new THREE.Vector3(0.012, -0.082, 0.028);
    sword?.parent.remove(sword);
    if (REAL) sc.traverse((o) => { if (o.isMesh) {
      const m = o.material, n = m.name; m.metalness = 0; m.roughness = 0.85;
      if (n === 'skin') { m.map = TEX[`skin-${k}.jpg`]; m.roughness = 0.6; }
      else if (n === 'eye') { m.map = TEX['eye.png']; m.roughness = 0.2; }
      else if (n.startsWith('brow')) { m.map = TEX[`hair-${n.slice(4)}.jpg`]; m.normalMap = TEX[`hair-${n.slice(4)}-n.jpg`]; }
      else if (n === 'under') { m.map = null; m.color.setHex(0x3d3a38); m.roughness = 0.95; m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; }
      else if (OUTFITS.includes(n)) { m.map = TEX[`${n}-1.jpg`]; m.normalMap = TEX[`${n}-n.jpg`]; m.roughnessMap = TEX[`${n}-orm.jpg`]; m.aoMap = TEX[`${n}-orm.jpg`]; m.roughness = 1; m.side = THREE.DoubleSide; }
      m.needsUpdate = true;
    } });
    sc.userData.grip = REAL ? new THREE.Vector3(0.012, -0.085, 0.02) : sc.userData.grip;
    BASES[k] = sc;
  });
  if (REAL) BASES.stocky = BASES.man;
  BASE = BASES.man;
  // Where each bone of the man sits at rest: armour is shaped there and hung on the bone.
  BASE.updateMatrixWorld(true);
  BASE.traverse((o) => { if (o.isSkinnedMesh && !REST.hips) o.skeleton.bones.forEach((b, i) => { REST[b.name] = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[i].clone().invert()); }); });
  hairs.forEach((hair, i) => {
    const H = {};
    hair.scene.traverse((o) => { if (o.name?.startsWith('hair_')) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; if (!REAL) smooth(m); else { const n = m.material.name.slice(4); m.material.map = TEX[`hair-${n}.jpg`]; m.material.normalMap = TEX[`hair-${n}-n.jpg`]; m.material.side = THREE.DoubleSide; m.material.roughness = 0.6; m.material.metalness = 0; } } }); H[o.name.slice(5)] = o; } });
    HAIRSETS[REAL ? Object.keys(BODIES)[i] : 'all'] = H;
  });
  if (REAL) { HAIRSETS.woman = { ...HAIRSETS.man, ...HAIRSETS.woman }; HAIRSETS.man = { ...HAIRSETS.woman, ...HAIRSETS.man }; HAIRSETS.stocky = HAIRSETS.man; }
  HAIR = HAIRSETS.man || HAIRSETS.all;
}

// Surface detail for people, sampled on the resting body so it moves with them: woven cloth with soft
// folds, strands in hair, leather creases on boots and belts, and faint uneven tone on skin.
function weave(m) {
  if (m.userData.weave || m.map || m.name === 'metal' || m.name === 'eye' || m.name === 'iris' || m.name === 'pupil') return;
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
// A whole set of armour as worn gear, for people who are not the player: suit('steel'), suit('hide:leather', ['body']).
export function suit(style, slots = ['head', 'body', 'legs']) {
  const soft = style.includes(':'), color = { 'robe:starweave': 0x6a1e2a, 'robe:mooncloth': 0x2a3a6a, 'robe:linen': 0xb8a878, 'hide:leather': 0x7a5a36 }[style] ?? 0x8a6a42, gear = {};
  for (const s of slots) gear[s] = { style, metal: !soft, color };
  return gear;
}
const hatMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: !REAL, ...o });
function hatModel(kind, color) {
  const g = new THREE.Group(); g.name = 'hat';
  const M = (geo, c, pos, o) => { const m = new THREE.Mesh(geo, hatMat(c, o)); m.position.set(...pos); m.castShadow = true; g.add(m); return m; };
  const dark = new THREE.Color(color).multiplyScalar(0.6).getHex();
  if (kind === 'straw') { M(new THREE.CylinderGeometry(0.25, 0.27, 0.025, 9), 0xc8a85a, [0, 0.245, 0]); M(new THREE.CylinderGeometry(0.11, 0.135, 0.1, 8), 0xc8a85a, [0, 0.3, 0]); M(new THREE.CylinderGeometry(0.137, 0.137, 0.03, 8), dark, [0, 0.265, 0]); }
  else if (kind === 'cap') { M(new THREE.CylinderGeometry(0.1, 0.145, 0.1, 8), color, [0, 0.29, -0.01]); M(new THREE.BoxGeometry(0.2, 0.02, 0.13), dark, [0, 0.25, 0.17]); }
  else if (kind === 'pointed') { M(new THREE.CylinderGeometry(0.2, 0.21, 0.025, 9), color, [0, 0.25, 0]); const c = M(new THREE.ConeGeometry(0.14, 0.36, 7), color, [0, 0.43, -0.02]); c.rotation.x = -0.18; M(new THREE.CylinderGeometry(0.143, 0.143, 0.035, 7), 0xd8b040, [0, 0.275, 0]); }
  else if (kind === 'crown') {
    // a gold circlet with points and stones
    const gold = { metalness: 0.85, roughness: 0.3 };
    M(new THREE.CylinderGeometry(0.146, 0.142, 0.05, 14, 1, true), color, [0, 0.235, -0.005], { ...gold, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; M(new THREE.ConeGeometry(0.022, i % 2 ? 0.05 : 0.085, 4), color, [Math.sin(a) * 0.144, 0.26 + (i % 2 ? 0.025 : 0.042), -0.005 + Math.cos(a) * 0.144], gold); if (!(i % 2)) M(new THREE.SphereGeometry(0.014, 6, 5), [0xb02a3a, 0x2a6ab0][(i / 2) % 2], [Math.sin(a) * 0.15, 0.235, -0.005 + Math.cos(a) * 0.15], { roughness: 0.15 }); }
  }
  else if (kind === 'band') { M(new THREE.CylinderGeometry(0.142, 0.142, 0.055, 9), color, [0, 0.215, -0.005]); const k = M(new THREE.BoxGeometry(0.05, 0.12, 0.03), color, [0.06, 0.16, -0.16]); k.rotation.z = 0.4; }
  else if (kind === 'hood') { const h = M(new THREE.IcosahedronGeometry(0.175, 1), color, [0, 0.165, -0.035]); h.scale.set(1, 1.08, 1.08); M(new THREE.CylinderGeometry(0.17, 0.2, 0.09, 8), color, [0, 0.03, -0.02]); }
  return g;
}

function hashLook(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = (n) => { h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h >>> 0) % 1000) / 1000 * n; };
  const body = ['man', 'woman', 'man', 'woman', 'stocky'][Math.floor(r(5))];
  const styles = body === 'woman' ? (REAL ? ['long', 'buns', 'long', 'buns', 'parted', 'buzz'] : ['long', 'tied', 'bun', 'curly', 'swept', 'long']) : (REAL ? ['parted', 'parted', 'buzz', 'long', 'parted', 'none', 'buzz'] : ['short', 'swept', 'buzz', 'curly', 'tied', 'short', 'none']);
  return { body, skin: SKINS[Math.floor(r(SKINS.length))], hair: HAIRS[Math.floor(r(HAIRS.length))], style: styles[Math.floor(r(styles.length))], beard: body !== 'woman' && r(1) < 0.5 ? BEARD_STYLES[Math.floor(r(BEARD_STYLES.length))] : false,
    build: 0.96 + r(0.1), tall: body === 'woman' ? 0.93 + r(0.05) : 0.97 + r(0.06), pants: PANTS[Math.floor(r(PANTS.length))], shirt: SHIRTS[Math.floor(r(SHIRTS.length))],
    hat: r(1) < (REAL ? 0.22 : 0.45) ? HATS[1 + Math.floor(r(HATS.length - 1))] : 'none', outfit: r(1) < 0.8 ? 'peasant' : 'ranger', tone: 1 + Math.floor(r(3)), extras: Math.floor(r(32)), hatColor: SHIRTS[Math.floor(r(SHIRTS.length))], belt: [0x3a2a1a, 0x6a1a1a, 0x1a1a1a, 0x8a6a2a][Math.floor(r(4))] };
}

const _v = new THREE.Vector3(), _c = new THREE.Color(), _w = new THREE.Color(0xffffff);
export class Character {
  static STANCE = STANCE;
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
    if (REAL) {
      // Clothes come as separate pieces (shirt, sleeves, legs, boots, extras), each with its own tint, in a near and a far version.
      this.parts = []; this.partMats = {};
      model.traverse((o) => {
        if (!o.isMesh || !o.isSkinnedMesh) return;
        const lo = o.name.endsWith('_lo'), n = lo ? o.name.slice(0, -3) : o.name, [a, b] = n.split('_');
        const outfit = OUTFITS.includes(a) ? a : a === 'skin' ? b : null, part = OUTFITS.includes(a) ? b : a === 'under' ? n : a;
        if (OUTFITS.includes(a)) o.material = (this.partMats[n] ||= o.material.clone());
        if (a === 'under') o.material = (this.underMat ||= o.material.clone());
        this.parts.push({ o, lo, outfit, part });
      });
      this.lod = { lo: true };
    }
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
    this.hairMats = {};
    this.hairNow = null; this.hatNow = null; this.hatMesh = null; this.earMeshes = null; this.tuskMeshes = null; this.furMeshes = null; this.hairMeshes = [];
    if (this.gear) this.setGear(this.gear);
  }

  #hair() {
    const L = this.look, style = L.hairOn === false ? 'none' : (L.style || 'short');
    const key = style + '+' + (L.beard || '');
    if (key !== this.hairNow) {
      for (const m of this.hairMeshes) m.parent?.remove(m);
      this.hairMeshes = [];
      const H = HAIRSETS[this.bodyKind] || HAIR;
      for (const n0 of [style, L.beard ? (L.beard === true ? 'beard' : L.beard) : null]) {
        let n = REAL ? HAIR_AS[n0] : n0;
        if (REAL && n === 'buzzed' && this.bodyKind === 'woman') n = 'buzzedfemale';
        if (!n || !H?.[n]) continue;
        const m = H[n].clone(); if (n0 !== style) m.name = 'hair_beard';
        m.traverse((o) => { if (o.isMesh) o.material = REAL ? (this.hairMats[o.material.name] ||= hairCut(Object.assign(o.material.clone(), { color: this.hairMat.color }), (this.cut ||= { value: 9 }))) : this.hairMat; });
        this.bones.head.add(m); this.hairMeshes.push(m);
      }
      this.hairNow = key;
    }
    if (L.ears && !this.earMeshes) {
      // Long pointed ears that stick out sideways.
      this.earMeshes = [-1, 1].map((sx) => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 4), this.mats.skin); e.position.set(sx * 0.17, 0.17, -0.01); e.rotation.z = -sx * 1.15; e.scale.z = 0.45; e.castShadow = true; const f = fit(e, 'head', this.fitBody); this.bones.head.add(f); return f; });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 4), this.mats.skin); nose.position.set(0, 0.13, 0.15); nose.rotation.x = Math.PI / 2; { const f = fit(nose, 'head', this.fitBody); this.bones.head.add(f); this.earMeshes.push(f); }
    }
    if (L.tusks && !this.tuskMeshes) {
      // Troll features: tusks up from the lower jaw, a heavy brow ridge and a broad flat nose.
      const tusk = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.5 });
      const add = (m) => { m.castShadow = true; const f = fit(m, 'head', this.fitBody); this.bones.head.add(f); return f; };
      this.tuskMeshes = [-1, 1].map((sx) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.075, 6), tusk); t.position.set(sx * 0.045, 0.035, 0.115); t.rotation.set(-0.25, 0, -sx * 0.25); return add(t); });
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), this.mats.skin); brow.scale.set(1.05, 0.32, 0.5); brow.position.set(0, 0.175, 0.085); this.tuskMeshes.push(add(brow));
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), this.mats.skin); nose.scale.set(1.25, 0.8, 0.9); nose.position.set(0, 0.1, 0.14); this.tuskMeshes.push(add(nose));
    }
    if (L.fur && !this.furMeshes) {
      // A shaggy coat: a tall domed crown, a ruff over the shoulders and tufts on the forearms.
      const F = (geo, bone, pos, sc) => { const m = new THREE.Mesh(geo, this.hairMat); m.position.set(...pos); m.scale.set(...sc); m.castShadow = true; const f = fit(m, bone, this.fitBody); this.bones[bone].add(f); return f; };
      this.furMeshes = [
                F(new THREE.IcosahedronGeometry(0.15, REAL ? 2 : 0), 'head', [0, 0.17, -0.05], [1.05, 1.15, 1.05]),
        ...(REAL ? [] : [F(new THREE.IcosahedronGeometry(0.24, 0), 'chest', [0, 0.16, -0.02], [1.35, 0.8, 1.05])]),
        F(new THREE.ConeGeometry(0.075, 0.24, 5), 'foreArmL', [0, -0.14, -0.03], [1, 1, 1]),
        F(new THREE.ConeGeometry(0.075, 0.24, 5), 'foreArmR', [0, -0.14, -0.03], [1, 1, 1]),
      ];
    }
    const hat = this.gear?.head ? 'none' : (L.hat || 'none'), hk = hat + (L.hatColor || 0);
    if (hk !== this.hatNow) {
      if (this.hatMesh) this.hatMesh.parent?.remove(this.hatMesh);
      this.hatMesh = hat !== 'none' ? hatModel(hat, L.hatColor ?? 0x6a3a22) : null;
      if (REAL && hat === 'hood') {
        // a townsman's hood is the leather hood, in his own colour
        this.hatMesh = new THREE.Group();
        for (const pc of fittedArmour('hide:leather', 'head', L.hatColor ?? 0x6a3a22, this.fitBody)) if (pc.bone === 'head' && pc.soft) { const m = new THREE.Mesh(pc.soft, SOFT); m.castShadow = true; this.hatMesh.add(m); }
        this.bones.head.add(this.hatMesh);
      } else if (this.hatMesh) { this.hatMesh = fit(this.hatMesh, 'head', this.fitBody, 1.4); this.bones.head.add(this.hatMesh); }
      this.hatNow = hk;
    }
    // A helmet hides the hair on top but leaves a beard.
    // A cloth hat sits on the hair, so the hair still shows around it; helms and hoods cover it.
    const covered = (this.gear?.head && !String(this.gear.head.style).startsWith('robe:')) || (this.hatMesh && (hat === 'hood' || !REAL && hat !== 'band')) || this.hooded;
    this.hairMeshes.forEach((m) => { m.visible = !(covered && !m.name.includes('beard')); });
    // Under a cloth hat the hair shows below the band and is cut away above it, so the hat sits on the head, not on the hair.
    if (this.cut) {
      let low = 9; const box = new THREE.Box3();
      const see = (o) => o?.traverse((m) => { if (m.isMesh && m.geometry.attributes.position.count > 200) { m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox); low = Math.min(low, box.min.y + m.position.y); } });
      if (!covered) { if (this.hatMesh && hat !== 'band') see(this.hatMesh); if (String(this.gear?.head?.style).startsWith('robe:')) for (const o of this.worn.head?.objs || []) if (o.parent === this.bones.head) see(o); }
      this.cut.value = low < 9 ? low + 0.035 : 9;
    }
  }

  // Change body, colours, hair and build in place (used by the character creator).
  setLook(look) {
    Object.assign(this.look, look);
    const L = this.look;
    if ((L.body || 'man') !== (this.bodyKind || 'man')) this.#build();
    const set = (name, c) => this.mats[name]?.color.setHex(c);
    set('skin', L.skin); this.mats.skin?.color.multiplyScalar(REAL ? 0.95 : 0.8);
    if (REAL && this.mats.skin) { const c = this.mats.skin.color.setHex(L.skin), k = L.bare ? 4 : 1.5; c.r = Math.min(k, c.r / SKIN_TONE.r); c.g = Math.min(k, c.g / SKIN_TONE.g); c.b = Math.min(k, c.b / SKIN_TONE.b); }
    set('shirt', L.shirt); set('skirt', L.shirt); set('pants', L.pants); set('boots', L.boots);
    this.hairMat.color.setHex(L.hair); if (REAL) { this.hairMat.color.multiplyScalar(1.5); for (const k of ['brow1', 'brow2']) this.mats[k]?.color.copy(this.hairMat.color).multiplyScalar(0.7); }
    this.mats.lip?.color.setHex(new THREE.Color(L.skin).multiplyScalar(0.6).getHex());
    // A touch stockier with a larger head, so people read clearly from the far camera.
    const bw = (L.build || 1) * (REAL ? (L.body === 'stocky' ? 1.12 : 1) : 1.12);
    this.model.scale.set(bw, L.tall || 1, bw);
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
    if (!REAL) for (const m of Object.values(this.mats)) if (m.name !== 'metal') { m.flatShading = !REAL; m.roughness = m.name === 'eye' || m.name === 'iris' || m.name === 'pupil' ? 0.25 : REAL ? 0.8 : 1; m.metalness = 0; m.needsUpdate = true; }
    if (REAL) this.#dress();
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
    if (REAL) this.#dress();
    this.mats.shirt?.color.setHex(gear.body && !gear.body.metal ? gear.body.color ?? L.shirt : L.shirt);
    this.mats.skirt?.color.copy(this.mats.shirt?.color || this.mats.skirt.color);
    this.mats.pants?.color.setHex(gear.legs ? (gear.legs.metal ? (REAL ? 0x3a3c40 : new THREE.Color(gear.legs.color ?? L.pants).multiplyScalar(0.55).getHex()) : gear.legs.color ?? L.pants) : L.pants);
    this.mats.boots?.color.setHex(gear.feet ? gear.feet.color ?? L.boots : L.boots);
    this.#hair();
  }

  get fitBody() { return this.bodyKind === 'woman' ? 'woman' : 'man'; }
  // [body, legs]: is the close suit worn there instead of the loose clothes?
  // A bare look (trolls, ogres, wild folk) shows the close body instead of clothes, in its own skin.
  #under(g) { const a = (x) => !!x?.style && !String(x.style).startsWith('robe:'); return [a(g.body) || !!this.look.bare, a(g.legs) || !!this.look.bare]; }
  // Hang each worn slot's parts on their bones; a slot is only rebuilt when what is worn there changes.
  #wear(gear) {
    const [ub, ul] = this.#under(gear);
    for (const slot of ['head', 'body', 'legs', 'hands', 'feet', 'shield']) {
      // armour over the close suit is fitted to the bare body; over loose clothes, to the clothes
      const body = this.fitBody + ((slot === 'legs' ? ul : slot === 'head' ? ub && !String(gear.head?.style).startsWith('robe:') : ub) ? '_bare' : '');
      const g = gear[slot], key = g?.style ? `${g.style}|${g.color}|${body}` : '';
      if (this.worn[slot]?.key === key) continue;
      for (const o of this.worn[slot]?.objs || []) o.parent?.remove(o);
      const objs = []; this.worn[slot] = { key, objs };
      if (!key) continue;
      for (const pc of fittedArmour(g.style, slot, g.color, body)) {
        const bone = this.bones[pc.bone]; if (!bone) continue;
        const grp = new THREE.Group();
        for (const [geo, mat] of [[pc.metal, METAL], [pc.soft, SOFT]]) if (geo) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.userData.entity = this.root.userData.entity; grp.add(m); }
        bone.add(grp); objs.push(grp);
      }
    }
  }

  // Which clothes show, and their colours: the look's outfit, tinted by its shirt and trouser colours (or by soft armour worn over them).
  #dress() {
    const L = this.look, g = this.gear || {}, outfit = OUTFITS.includes(L.outfit) ? L.outfit : 'peasant', ex = L.extras ?? 0;
    const armoured = !!g.body?.style, legArm = !!g.legs?.style;
    // Under plate, mail or leather the loose clothes come off and a close padded suit shows in the gaps.
    const [ub, ul] = this.#under(g);
    for (const p of this.parts) {
      let on = p.lo === !this.detail && (p.outfit === outfit || !p.outfit);
      if (p.lo && (p.part === 'eyes' || p.part === 'brows')) on = false;   // too small to see from afar
      const xi = EXTRAS.indexOf(p.part);
      if (on && xi >= 0) on = !!((ex >> xi) & 1) && !(p.part === 'hood' && (g.head || (L.hat && L.hat !== 'none'))) && !(armoured && (p.part === 'pauldron' || p.part === 'belt')) && !(g.hands?.style && p.part === 'bracer') && !(legArm && p.part === 'kneepads');
      if (p.part === 'under_body') on = on && ub; else if (p.part === 'under_legs') on = on && ul;
      else if (ub && p.outfit && (p.part === 'body' || p.part === 'arms' || p.part === 'bracer')) on = false;
      else if (ul && p.outfit && p.part === 'legs') on = false;
      if (L.bare && p.outfit && p.part !== 'skin' && p.part !== 'belt' && !p.part.startsWith('under_')) on = false;   // bare brutes wear only a belt
      p.o.visible = on;
    }
    if (L.bare && !this.bareDone) {
      // bare skin: the close body takes the skin's own material, so it shades and tints like the face and hands
      const skin = this.parts.find((p) => p.outfit && p.o.material && /skin/.test(p.o.name))?.o.material;
      if (skin) { for (const p of this.parts) if (p.part === 'under_body') p.o.material = skin; skin.map = TEX[`skin-${this.bodyKind === 'woman' ? 'woman' : 'man'}-bare.jpg`] || skin.map; }
      this.bareDone = true;
    }
    if (this.underMat && L.bare) this.underMat.color.setHex(L.pants ?? 0x4a3a26);
    else if (this.underMat) this.underMat.color.setHex(g.body?.metal || (!ub && g.legs?.metal) ? 0x3d3a38 : 0x6e5a44);
    this.hooded = !!this.parts.find((p) => p.part === 'hood' && p.o.visible);
    const soft = (c, k = 0.35) => _c.setHex(c).lerp(_w, k);
    const shirt = g.body && !g.body.metal ? g.body.color ?? L.shirt : L.shirt, pants = g.legs && !g.legs.metal ? g.legs.color ?? L.pants : L.pants;
    for (const [n, m] of Object.entries(this.partMats)) {
      const [o, part] = n.split('_');
      const tone = o === 'peasant' ? (part === 'legs' ? 3 : part === 'feet' ? 1 : 1) : (L.tone || 1);
      m.map = TEX[`${o}-${tone}.jpg`];
      if (o === 'peasant') { if (part === 'body' || part === 'arms') m.color.copy(soft(shirt, 0.12)).multiplyScalar(1.7); else if (part === 'legs') m.color.copy(soft(pants, 0.45)).multiplyScalar(1.1); else m.color.setHex(0xffffff); }
      else m.color.copy(part === 'body' || part === 'hood' || part === 'arms' ? soft(shirt, String(g.body?.style).startsWith('robe:') ? 0.2 : 0.75) : _c.setHex(0xffffff));
      // boots take the colour of the boots worn
      if (part === 'feet' && g.feet?.color != null) m.color.copy(soft(g.feet.color, 0.25)).multiplyScalar(1.4);
    }
  }

  setDetail(hi) {
    if (!this.lod?.lo || hi === this.detail) return;
    this.detail = hi;
    if (REAL) return this.#dress();
    this.lod.hi.visible = hi; this.lod.lo.visible = !hi;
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
    const hold = HOLD_OF(this.toolKind);
    this.anim.update(dt, this.state, { speed: this.moveSpeed, tool: this.toolKind, attackSpeed: this.attackSpeed, shield: !!this.gear?.shield, hold, hitN: this.hitN || 0 });
    this.strikePhase = this.anim.cyclePhase();
    // Big brutes stoop: the back rounds forward and the head lifts to look ahead.
    if (this.look.hunch) { const k = this.look.hunch; this.bones.spine.rotation.x += k * 0.6; this.bones.chest.rotation.x += k * 0.4; this.bones.neck.rotation.x -= k * 0.5; this.bones.head.rotation.x -= k * 0.35; }
    // What the face is doing while speaking: a tilt for a question, a nod for a point made, a shake of laughter.
    if (this.mood) {
      const m = this.mood, h = this.bones.head; m.t = (m.t || 0) + dt; const e = Math.min(1, m.t * 5);
      h.rotation.z += (m.tilt || 0) * e; h.rotation.x += (m.down || 0) * e + (m.nod || 0) * Math.sin(m.t * (m.rate || 8)) * Math.exp(-m.t * (m.fade ?? 1.2));
      h.rotation.y += (m.turn || 0) * Math.sin(m.t * 2.2) * e;
    }
    if (this.lod?.lo && (this.lodT = (this.lodT || 0) - dt) < 0) {
      this.lodT = 0.4 + Math.random() * 0.2;
      const p = this.root.getWorldPosition(_v), e = Character.eye;
      this.setDetail(!e || (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < Character.near ** 2);
    }
    // At rest a tool hangs from the hand, head down beside the leg; it only comes up to work or fight.
    if (this.toolSlot) {
      const rest = this.state === 'idle' || this.state === 'walk' || this.state === 'run' || this.state === 'talk';
      const want = rest && hold ? TILT[hold] : this.toolKind === 'rod' && this.state !== 'fish' ? [-0.75, 0, 0] : rest && !hold ? [CARRY, 0, 0] : this.toolKind === 'staff' && this.state === 'cast' ? TILT.staffCast || [0, 0, 0] : this.state === 'chop' ? chopTilt(this.anim?.t || 0) : [0, 0, 0];
      const slot = this.toolKind === 'bow' ? this.leftSlot : this.toolSlot, k = Math.min(1, dt * 10);
      slot.rotation.x += (want[0] - slot.rotation.x) * k; slot.rotation.y += (want[1] - slot.rotation.y) * k; slot.rotation.z += (want[2] - slot.rotation.z) * k;
    }
  }
}
