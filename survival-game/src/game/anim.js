// Character animation: poses on a 20-bone humanoid skeleton, blended between actions.
//
// Bones (same names and sign conventions as the new character models):
//   hips > spine > chest > neck > head;  chest > clavL > upperArmL > foreArmL > handL (and R);
//   hips > thighL > shinL > footL (and R).  L is the character's left (+x); it faces +z, y up.
// Signs: upperArm/thigh rotation.x negative swings the limb forward (arms up); foreArm.x negative
// bends the elbow; shin.x positive bends the knee; foot.x positive points the toes down;
// spine/chest/head .x positive leans forward; .y positive turns to the character's left;
// upperArmL/thighL .z positive moves the limb out to the side (mirror for R).
//
// A pose is { bone: [x, y, z], drop, fwd } where drop lowers the hips (metres) and fwd shifts them forward.

import * as THREE from 'three';
import { clipPose, seqPose } from './clips.js';

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'upperArmL', 'foreArmL', 'handL', 'clavR', 'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];

const TAU = Math.PI * 2;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => t * t * (3 - 2 * t);
const EASE = {
  linear: (t) => t,
  smooth,
  in: (t) => t * t * t,                       // accelerate into a strike
  out: (t) => 1 - Math.pow(1 - t, 3),          // decelerate out of one
  snap: (t) => 1 - Math.pow(1 - t, 5),
};

function get(p, k) { return p[k] || ZERO; }
const ZERO = [0, 0, 0];

// Mix two poses (b over a by w).
// Like mix, but each joint turns the shortest way (quaternion slerp). Straight euler blends between a
// clip's twisted hips and the guard pass through poses that read as falling over backwards.
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ea = new THREE.Euler(), _eb = new THREE.Euler();
function mixWrap(a, b, w) {
  const out = mix(a, b, w);
  for (const k of BONES) {
    const x = get(a, k), y = get(b, k);
    if (x === ZERO && y === ZERO) continue;
    _qa.setFromEuler(_ea.set(x[0], x[1], x[2])); _qb.setFromEuler(_eb.set(y[0], y[1], y[2]));
    _ea.setFromQuaternion(_qa.slerp(_qb, w)); out[k] = [_ea.x, _ea.y, _ea.z];
  }
  return out;
}
export function mix(a, b, w) {
  const out = {};
  for (const k of BONES) {
    const x = get(a, k), y = get(b, k);
    if (x === ZERO && y === ZERO) continue;
    out[k] = [x[0] + (y[0] - x[0]) * w, x[1] + (y[1] - x[1]) * w, x[2] + (y[2] - x[2]) * w];
  }
  out.drop = (a.drop || 0) + ((b.drop || 0) - (a.drop || 0)) * w;
  out.fwd = (a.fwd || 0) + ((b.fwd || 0) - (a.fwd || 0)) * w;
  out.side = (a.side || 0) + ((b.side || 0) - (a.side || 0)) * w;
  return out;
}
// Add b on top of a (for small layered motions).
function add(a, b, w = 1) {
  const out = { ...a };
  for (const k of BONES) {
    const y = b[k]; if (!y) continue;
    const x = get(a, k);
    out[k] = [x[0] + y[0] * w, x[1] + y[1] * w, x[2] + y[2] * w];
  }
  out.drop = (a.drop || 0) + (b.drop || 0) * w;
  out.fwd = (a.fwd || 0) + (b.fwd || 0) * w;
  return out;
}
// Left/right swap of a pose.
export function mirror(p) {
  const out = { drop: p.drop, fwd: p.fwd, side: -(p.side || 0) };
  for (const k of BONES) {
    if (!p[k]) continue;
    const m = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k;
    out[m] = [p[k][0], -p[k][1], -p[k][2]];
  }
  return out;
}

// Keyframed clip: keys = [[time 0..1, pose, ease into this key]], looping or not.
function clip(dur, keys, { loop = true, base = {} } = {}) {
  const full = keys.map(([t, p, e]) => [t, { ...base, ...p, drop: p.drop ?? base.drop ?? 0, fwd: p.fwd ?? base.fwd ?? 0 }, EASE[e || 'smooth']]);
  return {
    dur, loop,
    at(time) {
      let t = loop ? ((time / dur) % 1 + 1) % 1 : clamp01(time / dur);
      for (let i = 1; i < full.length; i++) {
        const [t1, p1, e] = full[i];
        if (t <= t1) { const [t0, p0] = full[i - 1]; return mix(p0, p1, e(clamp01((t - t0) / Math.max(1e-6, t1 - t0)))); }
      }
      return full[full.length - 1][1];
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Stances shared by several clips.
const RELAX = { upperArmL: [0.03, 0, -0.04], upperArmR: [0.02, 0, 0.04], foreArmL: [-0.16, 0, 0], foreArmR: [-0.2, 0, 0], handL: [0, 0, 0.08], handR: [0, 0, -0.08] };
const WIDE = { thighL: [0.06, 0.12, 0.1], thighR: [-0.12, -0.15, -0.1], shinL: [0.15, 0, 0], shinR: [0.2, 0, 0], footL: [-0.04, 0, -0.08], footR: [-0.05, 0, 0.08], drop: 0.05 };
const KNEEL = { thighL: [-1.45, 0.1, 0.06], shinL: [1.6, 0, 0], footL: [-0.15, 0, 0], thighR: [0.15, 0, -0.06], shinR: [1.62, 0, 0], footR: [0.35, 0, 0], drop: 0.45, fwd: -0.02 };
// Seated on a stool: thighs level, shins down, hands resting on the knees.
const SIT = { thighL: [-1.5, 0.1, 0.07], thighR: [-1.5, -0.1, -0.07], shinL: [1.48, 0, 0], shinR: [1.52, 0, 0], footL: [0.02, 0, 0], footR: [0.02, 0, 0], upperArmL: [-0.42, 0, -0.06], upperArmR: [-0.4, 0, 0.06], foreArmL: [-0.75, 0, 0], foreArmR: [-0.8, 0, 0], hips: [0, 0, 0], drop: 0.37, fwd: -0.04 };
const CROUCH = { thighL: [-1.2, 0.15, 0.15], shinL: [1.9, 0, 0], footL: [-0.6, 0, 0], thighR: [-1.0, -0.15, -0.15], shinR: [1.8, 0, 0], footR: [-0.7, 0, 0], drop: 0.42, fwd: -0.08 };

// Two-handed overhead swing into something in front at waist height (axe into a trunk).
const CHOP = clip(1.55, [
  [0, { ...WIDE, spine: [0.08, 0.05, 0], chest: [0.06, 0.1, 0], head: [0.1, -0.1, 0], upperArmR: [-0.75, 0, -0.35], foreArmR: [-0.9, 0, 0], handR: [0.1, 0, 0], upperArmL: [-0.85, 0, -0.45], foreArmL: [-0.85, 0, 0], handL: [0.1, 0, 0] }],
  [0.5, { ...WIDE, spine: [-0.06, -0.3, 0.04], chest: [-0.12, -0.45, 0.06], head: [0.12, 0.55, 0], neck: [0, 0.2, 0], upperArmR: [-2.3, 0, 0.35], foreArmR: [-0.95, 0, 0], handR: [0.1, 0, 0], upperArmL: [-2.1, 0, -0.35], foreArmL: [-1.2, 0, 0], handL: [0, 0, 0], drop: 0.03 }, 'smooth'],
  [0.64, { ...WIDE, spine: [0.18, 0.18, -0.02], chest: [0.28, 0.28, -0.04], head: [0.25, -0.35, 0], upperArmR: [-1.25, 0, -0.45], foreArmR: [-0.18, 0, 0], handR: [0.35, 0, 0], upperArmL: [-1.15, 0, -0.65], foreArmL: [-0.4, 0, 0], handL: [0.3, 0, 0], drop: 0.1, shinL: [0.3, 0, 0], shinR: [0.34, 0, 0] }, 'in'],
  [0.74, { ...WIDE, spine: [0.2, 0.16, -0.02], chest: [0.26, 0.24, -0.04], head: [0.22, -0.3, 0], upperArmR: [-1.3, 0, -0.42], foreArmR: [-0.26, 0, 0], handR: [0.25, 0, 0], upperArmL: [-1.2, 0, -0.62], foreArmL: [-0.45, 0, 0], handL: [0.25, 0, 0], drop: 0.09, shinL: [0.28, 0, 0], shinR: [0.32, 0, 0] }, 'out'],
  [1, { ...WIDE, spine: [0.08, 0.05, 0], chest: [0.06, 0.1, 0], head: [0.1, -0.1, 0], upperArmR: [-0.75, 0, -0.35], foreArmR: [-0.9, 0, 0], handR: [0.1, 0, 0], upperArmL: [-0.85, 0, -0.45], foreArmL: [-0.85, 0, 0], handL: [0.1, 0, 0] }, 'smooth'],
]);

// Pickaxe: straight overhead and down to the rock face, knees giving at the hit.
const MINE = clip(1.7, [
  [0, { ...WIDE, spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [0.25, 0, 0], upperArmR: [-0.6, 0, -0.25], foreArmR: [-0.9, 0, 0], upperArmL: [-0.7, 0, -0.35], foreArmL: [-0.9, 0, 0] }],
  [0.52, { ...WIDE, spine: [-0.1, -0.1, 0], chest: [-0.2, -0.12, 0], head: [0.1, 0.1, 0], upperArmR: [-2.45, 0, 0.1], foreArmR: [-0.7, 0, 0], handR: [0.2, 0, 0], upperArmL: [-2.3, 0, -0.2], foreArmL: [-0.95, 0, 0], handL: [0.1, 0, 0], drop: 0.02 }, 'smooth'],
  [0.66, { ...WIDE, spine: [0.35, 0.04, 0], chest: [0.4, 0.05, 0], head: [0.3, 0, 0], upperArmR: [-1.05, 0, -0.3], foreArmR: [-0.25, 0, 0], handR: [0.9, 0, 0], upperArmL: [-1.0, 0, -0.5], foreArmL: [-0.45, 0, 0], handL: [0.5, 0, 0], drop: 0.16, shinL: [0.45, 0, 0], shinR: [0.5, 0, 0], thighL: [-0.25, 0.12, 0.1], thighR: [-0.05, -0.15, -0.1] }, 'in'],
  [0.76, { ...WIDE, spine: [0.33, 0.04, 0], chest: [0.36, 0.05, 0], head: [0.3, 0, 0], upperArmR: [-1.1, 0, -0.3], foreArmR: [-0.3, 0, 0], handR: [0.8, 0, 0], upperArmL: [-1.05, 0, -0.5], foreArmL: [-0.5, 0, 0], handL: [0.45, 0, 0], drop: 0.14, shinL: [0.42, 0, 0], shinR: [0.46, 0, 0], thighL: [-0.22, 0.12, 0.1], thighR: [-0.03, -0.15, -0.1] }, 'out'],
  [1, { ...WIDE, spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [0.25, 0, 0], upperArmR: [-0.6, 0, -0.25], foreArmR: [-0.9, 0, 0], upperArmL: [-0.7, 0, -0.35], foreArmL: [-0.9, 0, 0] }, 'smooth'],
]);

// Hand net: crouch at the water's edge, sweep the net through and lift it to look.
const FISH_NET = clip(3.2, [
  [0, { ...CROUCH, spine: [0.45, 0, 0], chest: [0.3, 0.2, 0], head: [0.2, 0, 0], upperArmR: [-0.9, 0, 0.25], foreArmR: [-0.3, 0, 0], handR: [0.4, 0, 0], upperArmL: [-0.6, 0, -0.3], foreArmL: [-0.9, 0, 0] }],
  [0.35, { ...CROUCH, spine: [0.55, -0.2, 0], chest: [0.4, -0.35, 0], head: [0.3, 0.2, 0], upperArmR: [-0.75, 0, 0.55], foreArmR: [-0.2, 0, 0], handR: [0.7, 0, 0], upperArmL: [-0.7, 0, -0.2], foreArmL: [-0.8, 0, 0] }, 'smooth'],
  [0.6, { ...CROUCH, spine: [0.5, 0.25, 0], chest: [0.4, 0.4, 0], head: [0.3, -0.2, 0], upperArmR: [-0.85, 0, -0.35], foreArmR: [-0.25, 0, 0], handR: [0.6, 0, 0], upperArmL: [-0.65, 0, -0.35], foreArmL: [-0.85, 0, 0] }, 'smooth'],
  [0.78, { ...CROUCH, spine: [0.25, 0.1, 0], chest: [0.1, 0.15, 0], head: [0.15, 0, 0], upperArmR: [-1.5, 0, -0.1], foreArmR: [-0.9, 0, 0], handR: [-0.2, 0, 0], upperArmL: [-1.0, 0, -0.4], foreArmL: [-1.2, 0, 0] }, 'smooth'],
  [0.9, { ...CROUCH, spine: [0.28, 0.1, 0], chest: [0.12, 0.15, 0], head: [0.3, 0, 0], upperArmR: [-1.45, 0, -0.1], foreArmR: [-0.95, 0, 0], handR: [-0.2, 0, 0], upperArmL: [-1.0, 0, -0.4], foreArmL: [-1.2, 0, 0] }, 'smooth'],
  [1, { ...CROUCH, spine: [0.45, 0, 0], chest: [0.3, 0.2, 0], head: [0.2, 0, 0], upperArmR: [-0.9, 0, 0.25], foreArmR: [-0.3, 0, 0], handR: [0.4, 0, 0], upperArmL: [-0.6, 0, -0.3], foreArmL: [-0.9, 0, 0] }, 'smooth'],
]);

// Rod: cast once (back, then whip forward), then hold the line with small twitches and a reel.
const ROD_HOLD = { ...WIDE, thighL: [-0.25, 0.1, 0.05], shinL: [0.25, 0, 0], drop: 0.04, spine: [0.05, 0, 0], chest: [0.02, 0.1, 0], head: [0.15, -0.05, 0], upperArmR: [-0.55, 0, -0.15], foreArmR: [-1.0, 0, 0], handR: [0.75, 0, 0], upperArmL: [-0.45, 0, -0.35], foreArmL: [-1.25, 0, 0], handL: [0, 0.3, 0] };
const FISH_ROD_CAST = clip(1.3, [
  [0, ROD_HOLD],
  [0.45, { ...ROD_HOLD, chest: [-0.12, -0.2, 0], spine: [-0.05, -0.1, 0], upperArmR: [-1.7, 0, 0.1], foreArmR: [-1.0, 0, 0], handR: [0.2, 0, 0] }, 'smooth'],
  [0.62, { ...ROD_HOLD, chest: [0.2, 0.15, 0], spine: [0.12, 0.05, 0], upperArmR: [-1.1, 0, -0.15], foreArmR: [-0.3, 0, 0], handR: [0.9, 0, 0], drop: 0.07 }, 'in'],
  [1, ROD_HOLD, 'smooth'],
], { loop: false });
const FISH_ROD_WAIT = clip(4.0, [
  [0, ROD_HOLD],
  [0.3, { ...ROD_HOLD, handR: [0.45, 0, 0], upperArmR: [-0.7, 0, -0.15] }, 'snap'],
  [0.42, ROD_HOLD, 'smooth'],
  [0.6, { ...ROD_HOLD, handL: [0, 0.3, 0.6], foreArmL: [-1.35, 0, 0] }],
  [0.68, { ...ROD_HOLD, handL: [0, 0.3, -0.6], foreArmL: [-1.2, 0, 0] }],
  [0.76, { ...ROD_HOLD, handL: [0, 0.3, 0.6], foreArmL: [-1.35, 0, 0] }],
  [1, ROD_HOLD],
]);

// Harpoon: raise high, stab down into the water, pull back.
const HARP_UP = { ...WIDE, spine: [0.2, 0, 0], chest: [0.1, -0.2, 0], head: [0.45, 0.1, 0], upperArmR: [-2.2, 0, 0.2], foreArmR: [-0.6, 0, 0], handR: [0.1, 0, 0], upperArmL: [-0.9, 0, -0.2], foreArmL: [-0.6, 0, 0] };
const FISH_HARPOON = clip(2.2, [
  [0, HARP_UP],
  [0.5, { ...HARP_UP, chest: [0.06, -0.3, 0], upperArmR: [-2.4, 0, 0.25], foreArmR: [-0.7, 0, 0] }, 'smooth'],
  [0.6, { ...WIDE, spine: [0.5, 0.05, 0], chest: [0.4, 0.15, 0], head: [0.3, 0, 0], upperArmR: [-1.3, 0, -0.1], foreArmR: [-0.9, 0, 0], handR: [-0.4, 0, 0], upperArmL: [-0.5, 0, -0.1], foreArmL: [-0.7, 0, 0], drop: 0.16, shinL: [0.45, 0, 0], shinR: [0.5, 0, 0], thighL: [-0.3, 0.12, 0.1], thighR: [-0.1, -0.15, -0.1] }, 'in'],
  [0.75, { ...WIDE, spine: [0.48, 0.05, 0], chest: [0.38, 0.15, 0], head: [0.3, 0, 0], upperArmR: [-1.35, 0, -0.1], foreArmR: [-0.95, 0, 0], handR: [-0.4, 0, 0], upperArmL: [-0.5, 0, -0.1], foreArmL: [-0.7, 0, 0], drop: 0.15, shinL: [0.45, 0, 0], shinR: [0.5, 0, 0], thighL: [-0.3, 0.12, 0.1], thighR: [-0.1, -0.15, -0.1] }, 'out'],
  [1, HARP_UP, 'smooth'],
]);

// Cooking: kneel by the fire holding food out over it, turning it now and then.
const COOK = clip(3.0, [
  [0, { ...KNEEL, spine: [0.22, 0, 0], chest: [0.12, 0, 0], head: [0.35, 0, 0], upperArmR: [-1.15, 0, -0.1], foreArmR: [-0.35, 0, 0], handR: [0, 0, 0], upperArmL: [-0.3, 0, 0.05], foreArmL: [-1.4, 0, 0], handL: [0.3, 0, 0] }],
  [0.4, { ...KNEEL, spine: [0.25, 0, 0], chest: [0.14, 0.05, 0], head: [0.38, 0, 0], upperArmR: [-1.2, 0, -0.12], foreArmR: [-0.4, 0, 0], handR: [0, 0.9, 0], upperArmL: [-0.3, 0, 0.05], foreArmL: [-1.4, 0, 0], handL: [0.3, 0, 0] }],
  [0.55, { ...KNEEL, spine: [0.25, 0, 0], chest: [0.14, 0.05, 0], head: [0.38, 0, 0], upperArmR: [-1.2, 0, -0.12], foreArmR: [-0.4, 0, 0], handR: [0, 0.9, 0], upperArmL: [-0.3, 0, 0.05], foreArmL: [-1.4, 0, 0], handL: [0.3, 0, 0] }],
  [1, { ...KNEEL, spine: [0.22, 0, 0], chest: [0.12, 0, 0], head: [0.35, 0, 0], upperArmR: [-1.15, 0, -0.1], foreArmR: [-0.35, 0, 0], handR: [0, 0, 0], upperArmL: [-0.3, 0, 0.05], foreArmL: [-1.4, 0, 0], handL: [0.3, 0, 0] }],
]);

// Lighting a fire: kneel low, strike the tinderbox over the kindling, then lean in and blow.
const LIGHT = clip(2.4, [
  [0, { ...KNEEL, spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], upperArmR: [-0.9, 0, -0.25], foreArmR: [-0.8, 0, 0], upperArmL: [-0.9, 0, 0.25], foreArmL: [-0.8, 0, 0] }],
  [0.12, { ...KNEEL, spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], upperArmR: [-1.1, 0, -0.25], foreArmR: [-1.1, 0, 0], upperArmL: [-0.9, 0, 0.25], foreArmL: [-0.8, 0, 0] }, 'smooth'],
  [0.2, { ...KNEEL, spine: [0.52, 0, 0], chest: [0.32, 0, 0], head: [0.42, 0, 0], upperArmR: [-0.8, 0, -0.3], foreArmR: [-0.6, 0, 0], upperArmL: [-0.9, 0, 0.25], foreArmL: [-0.8, 0, 0] }, 'snap'],
  [0.32, { ...KNEEL, spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], upperArmR: [-1.1, 0, -0.25], foreArmR: [-1.1, 0, 0], upperArmL: [-0.9, 0, 0.25], foreArmL: [-0.8, 0, 0] }, 'smooth'],
  [0.4, { ...KNEEL, spine: [0.52, 0, 0], chest: [0.32, 0, 0], head: [0.42, 0, 0], upperArmR: [-0.8, 0, -0.3], foreArmR: [-0.6, 0, 0], upperArmL: [-0.9, 0, 0.25], foreArmL: [-0.8, 0, 0] }, 'snap'],
  [0.62, { ...KNEEL, spine: [0.75, 0, 0], chest: [0.45, 0, 0], head: [0.2, 0, 0], neck: [-0.1, 0, 0], upperArmR: [-0.5, 0, -0.1], foreArmR: [-1.2, 0, 0], upperArmL: [-0.5, 0, 0.1], foreArmL: [-1.2, 0, 0], drop: 0.48 }, 'smooth'],
  [0.85, { ...KNEEL, spine: [0.75, 0, 0], chest: [0.48, 0, 0], head: [0.2, 0, 0], neck: [-0.1, 0, 0], upperArmR: [-0.5, 0, -0.1], foreArmR: [-1.2, 0, 0], upperArmL: [-0.5, 0, 0.1], foreArmL: [-1.2, 0, 0], drop: 0.48 }, 'smooth'],
  [1, { ...KNEEL, spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], upperArmR: [-0.9, 0, -0.25], foreArmR: [-0.8, 0, 0], upperArmL: [-0.9, 0, 0.25], foreArmL: [-0.8, 0, 0] }, 'smooth'],
]);

// Smithing: tongs steady in the left hand, hammer rising and ringing down in a steady rhythm.
const SMITH_BASE = { ...WIDE, spine: [0.22, 0.1, 0], chest: [0.18, 0.08, 0], head: [0.45, -0.05, 0], upperArmL: [-0.7, 0, -0.2], foreArmL: [-0.75, 0, 0], handL: [0.2, 0, 0] };
const SMITH = clip(0.9, [
  [0, { ...SMITH_BASE, upperArmR: [-0.75, 0, -0.15], foreArmR: [-0.4, 0, 0], handR: [0.5, 0, 0] }],
  [0.55, { ...SMITH_BASE, chest: [0.08, 0.02, 0], upperArmR: [-1.55, 0, 0.15], foreArmR: [-1.25, 0, 0], handR: [-0.1, 0, 0] }, 'out'],
  [0.7, { ...SMITH_BASE, chest: [0.24, 0.1, 0], upperArmR: [-0.8, 0, -0.15], foreArmR: [-0.35, 0, 0], handR: [0.55, 0, 0], drop: 0.07 }, 'in'],
  [1, { ...SMITH_BASE, upperArmR: [-0.75, 0, -0.15], foreArmR: [-0.4, 0, 0], handR: [0.5, 0, 0] }, 'out'],
]);

// Smelting: shovel ore into the furnace mouth, then a pump of the bellows.
const SMELT = clip(2.4, [
  [0, { ...WIDE, spine: [0.3, 0, 0], chest: [0.2, 0, 0], head: [0.3, 0, 0], upperArmR: [-0.6, 0, -0.2], foreArmR: [-0.7, 0, 0], upperArmL: [-0.7, 0, -0.1], foreArmL: [-0.5, 0, 0] }],
  [0.35, { ...WIDE, spine: [0.45, -0.2, 0], chest: [0.3, -0.2, 0], head: [0.4, 0.2, 0], upperArmR: [-0.4, 0, 0.1], foreArmR: [-0.6, 0, 0], upperArmL: [-0.5, 0, -0.05], foreArmL: [-0.4, 0, 0], drop: 0.12, shinL: [0.4, 0, 0], shinR: [0.45, 0, 0] }],
  [0.6, { ...WIDE, spine: [0.2, 0.15, 0], chest: [0.15, 0.2, 0], head: [0.2, -0.1, 0], upperArmR: [-1.2, 0, -0.3], foreArmR: [-0.4, 0, 0], upperArmL: [-1.25, 0, -0.1], foreArmL: [-0.3, 0, 0], drop: 0.03 }, 'in'],
  [0.8, { ...WIDE, spine: [0.3, 0, 0], chest: [0.2, 0, 0], head: [0.25, 0, 0], upperArmR: [-0.9, 0, -0.2], foreArmR: [-0.9, 0, 0], upperArmL: [-0.9, 0, -0.1], foreArmL: [-0.9, 0, 0] }],
  [1, { ...WIDE, spine: [0.3, 0, 0], chest: [0.2, 0, 0], head: [0.3, 0, 0], upperArmR: [-0.6, 0, -0.2], foreArmR: [-0.7, 0, 0], upperArmL: [-0.7, 0, -0.1], foreArmL: [-0.5, 0, 0] }],
]);

// Hand work (crafting, fletching, spinning): head down, hands busy in front of the belly.
const CRAFT_BASE = { spine: [0.15, 0, 0], chest: [0.1, 0, 0], head: [0.5, 0, 0], thighL: [0.04, 0.1, 0.03], thighR: [-0.05, -0.12, -0.03], shinL: [0.06, 0, 0], shinR: [0.08, 0, 0] };
const CRAFT = clip(1.6, [
  [0, { ...CRAFT_BASE, upperArmR: [-0.35, 0, -0.15], foreArmR: [-1.35, 0, 0], handR: [0.2, 0, 0], upperArmL: [-0.35, 0, -0.15], foreArmL: [-1.35, 0, 0], handL: [0.2, 0, 0] }],
  [0.25, { ...CRAFT_BASE, upperArmR: [-0.3, 0, 0.0], foreArmR: [-1.2, 0, 0], handR: [0.1, -0.5, 0], upperArmL: [-0.38, 0, -0.2], foreArmL: [-1.4, 0, 0], handL: [0.25, 0, 0] }],
  [0.5, { ...CRAFT_BASE, upperArmR: [-0.4, 0, -0.2], foreArmR: [-1.45, 0, 0], handR: [0.3, 0.3, 0], upperArmL: [-0.32, 0, -0.1], foreArmL: [-1.3, 0, 0], handL: [0.15, 0, 0] }],
  [0.75, { ...CRAFT_BASE, upperArmR: [-0.3, 0, 0.0], foreArmR: [-1.2, 0, 0], handR: [0.1, -0.5, 0], upperArmL: [-0.38, 0, -0.2], foreArmL: [-1.4, 0, 0], handL: [0.25, 0, 0] }],
  [1, { ...CRAFT_BASE, upperArmR: [-0.35, 0, -0.15], foreArmR: [-1.35, 0, 0], handR: [0.2, 0, 0], upperArmL: [-0.35, 0, -0.15], foreArmL: [-1.35, 0, 0], handL: [0.2, 0, 0] }],
]);

// Picking (berries, flax, herbs): bend at the hips and knees, reach down, pull up.
const PICK = clip(1.8, [
  [0, { ...WIDE, spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0], drop: 0.15, shinL: [0.5, 0, 0], shinR: [0.55, 0, 0], thighL: [-0.4, 0.1, 0.1], thighR: [-0.3, -0.1, -0.1], upperArmR: [-0.9, 0, -0.1], foreArmR: [-0.3, 0, 0], upperArmL: [-0.4, 0, 0], foreArmL: [-0.6, 0, 0] }],
  [0.4, { ...WIDE, spine: [0.65, 0.1, 0], chest: [0.4, 0.1, 0], head: [0.2, 0, 0], drop: 0.2, shinL: [0.6, 0, 0], shinR: [0.65, 0, 0], thighL: [-0.5, 0.1, 0.1], thighR: [-0.4, -0.1, -0.1], upperArmR: [-1.1, 0, 0.1], foreArmR: [-0.1, 0, 0], handR: [0.4, 0, 0], upperArmL: [-0.4, 0, 0], foreArmL: [-0.6, 0, 0] }],
  [0.7, { ...WIDE, spine: [0.4, 0, 0], chest: [0.25, 0, 0], head: [0.25, 0, 0], drop: 0.12, shinL: [0.45, 0, 0], shinR: [0.5, 0, 0], thighL: [-0.35, 0.1, 0.1], thighR: [-0.25, -0.1, -0.1], upperArmR: [-0.6, 0, -0.2], foreArmR: [-1.3, 0, 0], handR: [-0.2, 0, 0], upperArmL: [-0.5, 0, -0.1], foreArmL: [-1.2, 0, 0] }, 'out'],
  [1, { ...WIDE, spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0], drop: 0.15, shinL: [0.5, 0, 0], shinR: [0.55, 0, 0], thighL: [-0.4, 0.1, 0.1], thighR: [-0.3, -0.1, -0.1], upperArmR: [-0.9, 0, -0.1], foreArmR: [-0.3, 0, 0], upperArmL: [-0.4, 0, 0], foreArmL: [-0.6, 0, 0] }],
]);

// Melee with a one-handed blade: guard, wind back, diagonal slash across, recover to guard.
const GUARD = { thighL: [-0.3, 0.15, 0.1], shinL: [0.3, 0, 0], footL: [0.05, 0, 0], thighR: [0.2, -0.2, -0.1], shinR: [0.25, 0, 0], footR: [-0.1, 0, 0], drop: 0.07, hips: [0, -0.2, 0], spine: [0.08, 0.1, 0], chest: [0.06, 0.15, 0], head: [0.05, -0.05, 0], upperArmR: [-0.6, 0, -0.1], foreArmR: [-1.0, 0, 0], handR: [0.5, 0, 0], upperArmL: [-0.3, 0, 0.18], foreArmL: [-1.7, 0, 0], handL: [0.2, 0, 0] }; // free hand up by the chest, not reaching out
const GUARD_FULL = { ...GUARD, drop: GUARD.drop || 0, fwd: GUARD.fwd || 0 };
const SLASH = clip(1.1, [
  [0, GUARD],
  [0.38, { ...GUARD, spine: [-0.02, -0.25, 0], chest: [-0.06, -0.4, 0.05], head: [0.05, 0.4, 0], upperArmR: [-2.0, 0, 0.6], foreArmR: [-0.9, 0, 0], handR: [0.2, 0, 0], drop: 0.05 }, 'smooth'],
  [0.52, { ...GUARD, thighL: [-0.5, 0.15, 0.1], shinL: [0.5, 0, 0], spine: [0.2, 0.3, 0], chest: [0.25, 0.45, -0.05], head: [0.1, -0.45, 0], upperArmR: [-1.0, 0, -0.55], foreArmR: [-0.3, 0, 0], handR: [1.0, 0, 0], drop: 0.14, fwd: 0.12 }, 'in'],
  [0.66, { ...GUARD, thighL: [-0.48, 0.15, 0.1], shinL: [0.48, 0, 0], spine: [0.2, 0.32, 0], chest: [0.24, 0.45, -0.05], head: [0.1, -0.45, 0], upperArmR: [-0.85, 0, -0.62], foreArmR: [-0.4, 0, 0], handR: [0.9, 0, 0], drop: 0.13, fwd: 0.1 }, 'out'],
  [1, GUARD, 'smooth'],
]);
// Greatsword: both hands on the grip, lifted over the right shoulder and brought down through the target.
const G2 = (x, z, f, h = 0) => ({ upperArmR: [x, 0, z], foreArmR: [f, 0, 0], handR: [h, 0, 0], upperArmL: [x, 0, -z], foreArmL: [f, 0, 0], handL: [h, 0, 0] });
const GREAT = clip(1.3, [
  [0, { ...GUARD, ...G2(-0.55, 0.42, -1.25, 0.3) }],
  [0.4, { ...GUARD, spine: [-0.06, -0.3, 0], chest: [-0.1, -0.35, 0], head: [0.05, 0.35, 0], ...G2(-2.4, 0.6, -1.3, 0.2), drop: 0.05 }, 'smooth'],
  [0.56, { ...GUARD, thighL: [-0.5, 0.15, 0.1], shinL: [0.5, 0, 0], spine: [0.28, 0.2, 0], chest: [0.25, 0.3, 0], head: [0.05, -0.3, 0], ...G2(-1.1, 0.38, -0.35, 0.25), drop: 0.16, fwd: 0.14 }, 'in'],
  [0.7, { ...GUARD, thighL: [-0.48, 0.15, 0.1], shinL: [0.48, 0, 0], spine: [0.26, 0.2, 0], chest: [0.22, 0.3, 0], ...G2(-0.8, 0.4, -0.4, 0.3), drop: 0.15, fwd: 0.12 }, 'out'],
  [1, { ...GUARD, ...G2(-0.55, 0.42, -1.25, 0.3) }, 'smooth'],
]);
// Unarmed: a straight punch with the right, guard up.
const PUNCH_GUARD = { ...GUARD, upperArmR: [-0.6, 0, -0.2], foreArmR: [-2.0, 0, 0], upperArmL: [-0.7, 0, -0.2], foreArmL: [-2.0, 0, 0] };
const PUNCH = clip(0.9, [
  [0, PUNCH_GUARD],
  [0.3, { ...PUNCH_GUARD, chest: [0.06, -0.2, 0], upperArmR: [-0.4, 0, -0.1], foreArmR: [-2.2, 0, 0] }, 'smooth'],
  [0.45, { ...PUNCH_GUARD, chest: [0.12, 0.45, 0], spine: [0.1, 0.2, 0], upperArmR: [-1.5, 0, -0.35], foreArmR: [-0.1, 0, 0], drop: 0.08, fwd: 0.1 }, 'in'],
  [0.6, { ...PUNCH_GUARD, chest: [0.12, 0.4, 0], spine: [0.1, 0.2, 0], upperArmR: [-1.45, 0, -0.35], foreArmR: [-0.2, 0, 0], drop: 0.08, fwd: 0.08 }, 'out'],
  [1, PUNCH_GUARD, 'smooth'],
]);

// Bow (held in the left hand): reach back for an arrow, nock, draw to the cheek, loose.
const BOW_STANCE = { thighL: [-0.15, 0.5, 0.12], shinL: [0.12, 0, 0], thighR: [0.12, 0.5, -0.12], shinR: [0.1, 0, 0], hips: [0, 0.9, 0], spine: [0.02, 0.35, 0], chest: [0, 0.3, 0], head: [0, -1.35, 0], neck: [0, -0.15, 0], drop: 0.04 };
const SHOOT = clip(1.7, [
  [0, { ...BOW_STANCE, upperArmL: [-1.2, 0, 0.9], foreArmL: [-0.4, 0, 0], handL: [1.2, 0, 0], upperArmR: [-0.5, 0, -0.2], foreArmR: [-1.2, 0, 0] }],
  [0.2, { ...BOW_STANCE, upperArmL: [-1.1, 0, 0.8], foreArmL: [-0.5, 0, 0], handL: [1.45, 0, 0], upperArmR: [0.35, 0, 0.25], foreArmR: [-0.7, 0, 0], handR: [0.3, 0, 0] }, 'smooth'],
  [0.35, { ...BOW_STANCE, upperArmL: [-1.5, 0, 1.2], foreArmL: [-0.1, 0, 0], handL: [1.57, 0, 0], upperArmR: [-1.3, 0, -0.6], foreArmR: [-1.7, 0, 0] }, 'smooth'],
  [0.65, { ...BOW_STANCE, upperArmL: [-1.55, 0, 1.35], foreArmL: [0, 0, 0], handL: [1.57, 0, 0], upperArmR: [-0.5, -0.6, -1.8], foreArmR: [-2.5, 0, 0], handR: [0, 0, 0], chest: [-0.02, 0.38, 0] }, 'out'],
  [0.72, { ...BOW_STANCE, upperArmL: [-1.55, 0, 1.35], foreArmL: [0, 0, 0], handL: [1.57, 0, 0], upperArmR: [0.1, 0, -1.95], foreArmR: [-1.5, 0, 0], handR: [0.2, 0, 0], chest: [-0.04, 0.4, 0] }, 'snap'],
  [1, { ...BOW_STANCE, upperArmL: [-1.2, 0, 0.9], foreArmL: [-0.4, 0, 0], handL: [1.2, 0, 0], upperArmR: [-0.5, 0, -0.2], foreArmR: [-1.2, 0, 0] }, 'smooth'],
]);

// Spell: gather the power at the chest, then push both palms out at the target.
const CAST_BASE = { thighL: [-0.25, 0.1, 0.1], shinL: [0.22, 0, 0], thighR: [0.15, -0.1, -0.1], shinR: [0.15, 0, 0], drop: 0.05 };
const CAST = clip(1.5, [
  [0, { ...CAST_BASE, spine: [0.02, 0, 0], upperArmR: [-0.5, 0, -0.2], foreArmR: [-1.5, 0, 0], handR: [0.3, 0, 0], upperArmL: [-0.5, 0, -0.2], foreArmL: [-1.5, 0, 0], handL: [0.3, 0, 0] }],
  [0.45, { ...CAST_BASE, spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.05, 0, 0], upperArmR: [-0.2, 0, -0.05], foreArmR: [-2.0, 0, 0], handR: [0.6, 0, 0], upperArmL: [-0.2, 0, -0.05], foreArmL: [-2.0, 0, 0], handL: [0.6, 0, 0], drop: 0.02 }, 'smooth'],
  [0.58, { ...CAST_BASE, spine: [0.18, 0, 0], chest: [0.15, 0, 0], head: [0.05, 0, 0], upperArmR: [-1.55, 0, -0.25], foreArmR: [-0.08, 0, 0], handR: [-1.0, 0, 0], upperArmL: [-1.55, 0, -0.25], foreArmL: [-0.08, 0, 0], handL: [-1.0, 0, 0], drop: 0.1, fwd: 0.08 }, 'snap'],
  [0.75, { ...CAST_BASE, spine: [0.15, 0, 0], chest: [0.12, 0, 0], upperArmR: [-1.45, 0, -0.25], foreArmR: [-0.15, 0, 0], handR: [-0.9, 0, 0], upperArmL: [-1.45, 0, -0.25], foreArmL: [-0.15, 0, 0], handL: [-0.9, 0, 0], drop: 0.08, fwd: 0.06 }],
  [1, { ...CAST_BASE, spine: [0.02, 0, 0], upperArmR: [-0.5, 0, -0.2], foreArmR: [-1.5, 0, 0], handR: [0.3, 0, 0], upperArmL: [-0.5, 0, -0.2], foreArmL: [-1.5, 0, 0], handL: [0.3, 0, 0] }, 'smooth'],
]);

// Knocked out: knees give, twist and fall onto the back, then lie still.
const DIE = clip(1.3, [
  [0, { ...RELAX }],
  [0.3, { ...RELAX, thighL: [-0.6, 0, 0.1], shinL: [1.2, 0, 0], thighR: [-0.3, 0, -0.1], shinR: [1.0, 0, 0], spine: [0.3, 0.2, 0], chest: [0.2, 0.1, 0], head: [0.4, 0.2, 0], upperArmL: [-0.4, 0, 0.3], upperArmR: [-0.3, 0, -0.3], drop: 0.38 }, 'out'],
  [0.65, { thighL: [-0.4, 0, 0.2], shinL: [0.8, 0, 0], thighR: [-0.1, 0, -0.15], shinR: [0.5, 0, 0], hips: [-1.0, 0.3, 0.1], spine: [-0.2, 0.1, 0], chest: [-0.1, 0, 0], head: [-0.2, 0.3, 0], upperArmL: [-0.8, 0, 0.9], foreArmL: [-0.4, 0, 0], upperArmR: [-1.0, 0, -0.8], foreArmR: [-0.3, 0, 0], drop: 0.72 }, 'in'],
  [0.8, { thighL: [-0.3, 0, 0.25], shinL: [0.6, 0, 0], thighR: [-0.05, 0, -0.18], shinR: [0.25, 0, 0], hips: [-1.52, 0.2, 0.1], spine: [-0.05, 0.05, 0], chest: [0, 0, 0], head: [-0.15, 0.5, 0], upperArmL: [-0.4, 0, 1.2], foreArmL: [-0.3, 0, 0], upperArmR: [-0.6, 0, -1.1], foreArmR: [-0.2, 0, 0], footL: [0.5, 0, 0], footR: [0.6, 0, 0], drop: 0.8 }, 'in'],
  [1, { thighL: [-0.32, 0, 0.25], shinL: [0.62, 0, 0], thighR: [-0.05, 0, -0.18], shinR: [0.25, 0, 0], hips: [-1.57, 0.2, 0.1], spine: [-0.03, 0.05, 0], chest: [0, 0, 0], head: [-0.1, 0.55, 0], upperArmL: [-0.35, 0, 1.25], foreArmL: [-0.3, 0, 0], upperArmR: [-0.55, 0, -1.15], foreArmR: [-0.2, 0, 0], footL: [0.5, 0, 0], footR: [0.6, 0, 0], drop: 0.8 }, 'out'],
], { loop: false });

// Additive layers.
const FLINCH = clip(0.45, [
  [0, {}],
  [0.15, { spine: [-0.15, 0, 0], chest: [-0.2, 0.15, 0.08], head: [-0.25, -0.2, 0.1], upperArmL: [-0.3, 0, 0.2], upperArmR: [-0.3, 0, -0.2], foreArmL: [-0.5, 0, 0], foreArmR: [-0.5, 0, 0], drop: 0.04, fwd: -0.05 }, 'snap'],
  [1, {}, 'smooth'],
], { loop: false });

// Talking: open-hand gestures that drift between a few shapes, with nods.
const TALK = clip(5.0, [
  [0, { foreArmR: [-0.4, 0, 0], head: [0.02, 0, 0] }],
  [0.18, { upperArmR: [-0.45, 0, -0.1], foreArmR: [-1.2, 0.3, 0], handR: [-0.3, 0, -0.4], head: [0.08, 0.05, 0] }],
  [0.32, { upperArmR: [-0.5, 0, 0.05], foreArmR: [-1.0, 0.5, 0], handR: [-0.2, 0, -0.6], head: [-0.02, -0.08, 0] }],
  [0.5, { foreArmR: [-0.4, 0, 0], head: [0.06, 0, 0.04] }],
  [0.68, { upperArmL: [-0.4, 0, 0.1], foreArmL: [-1.1, -0.3, 0], handL: [-0.3, 0, 0.4], head: [0.0, 0.1, -0.03] }],
  [0.84, { upperArmL: [-0.35, 0, 0.1], foreArmL: [-0.9, -0.4, 0], handL: [-0.2, 0, 0.5], head: [0.1, 0.05, 0] }],
  [1, { foreArmR: [-0.4, 0, 0], head: [0.02, 0, 0] }],
]);

// ---------------------------------------------------------------------------------------------
function idlePose(t, seed) {
  // Breathing, a slow weight shift from leg to leg, and an occasional look around.
  const br = Math.sin(t * 1.55 + seed);
  const shift = smooth(clamp01(Math.sin(t * 0.11 + seed * 3) * 1.6 * 0.5 + 0.5));   // 0 = weight on right, 1 = left
  const w = shift * 2 - 1;
  const look = Math.sin(t * 0.23 + seed) * 0.45 * smooth(clamp01(Math.sin(t * 0.07 + seed * 2) * 3 - 1.5));
  return {
    ...RELAX,
    hips: [0, 0, 0.035 * w],
    spine: [0.01 + br * 0.008, 0, -0.025 * w],
    chest: [-0.02 + br * 0.02, 0, -0.01 * w],
    neck: [0, look * 0.4, 0], head: [0.04 - br * 0.008, look * 0.6, 0.02 * w],
    clavL: [0, 0, br * 0.015], clavR: [0, 0, -br * 0.015],
    thighL: [0, 0.06, -0.03 * w - 0.01], shinL: [Math.max(0, -w) * 0.14 + 0.02, 0, 0], footL: [-Math.max(0, -w) * 0.08, 0, 0.03 * w],
    thighR: [0, -0.1, -0.03 * w + 0.01], shinR: [Math.max(0, w) * 0.14 + 0.02, 0, 0], footR: [-Math.max(0, w) * 0.08, 0, 0.03 * w],
    upperArmL: [0.03 + br * 0.01, 0, -0.04 - 0.02 * w], upperArmR: [0.02 + br * 0.01, 0, 0.04 - 0.02 * w],
    drop: 0.008 + Math.abs(w) * 0.008 - br * 0.003,
  };
}

function gaitPose(phase, run, v) {
  // One cycle = two steps. phase 0: left foot strikes the ground in front.
  const p = phase;
  const sw = Math.sin(p);
  const stride = run ? 0.72 : Math.min(0.55, 0.22 + v * 0.06);
  const legPhase = (q) => {
    // q: 0..TAU for one leg. Front contact at 0, push-off near PI, swing through back to front.
    const s = Math.sin(q);
    const thigh = -s * stride - (run ? 0.26 : 0.05);              // forward when sin > 0; the knee drives further forward than the leg trails
    const swing = Math.max(0, Math.cos(q - (TAU - 0.35))) ** 2;   // knee folds as the thigh passes under the body, then opens for the next step
    const knee = (run ? 0.3 : 0.05) + swing * (run ? 1.75 : 1.0) + Math.max(0, Math.sin(q - 0.2)) * (run ? 0.3 : 0.1);
    const foot = -Math.cos(q) * (run ? 0.1 : 0.18) * 0 + (Math.sin(q + 0.6) > 0.85 ? -0.18 : 0) + Math.max(0, -Math.sin(q - 0.5)) * 0.35 - swing * 0.2;
    return [thigh, knee, foot];
  };
  const [tL, kL, fL] = legPhase(p + Math.PI / 2);
  const [tR, kR, fR] = legPhase(p + Math.PI / 2 + Math.PI);
  const armS = run ? 0.8 : stride * 0.8;
  const cw = Math.cos(p);   // left leg is forward when cw > 0, so the left arm is back
  const bounce = Math.abs(Math.cos(p));
  return {
    hips: [run ? 0.05 : 0, -cw * (run ? 0.1 : 0.08), sw * (run ? 0.02 : 0.03)],
    spine: [run ? 0.2 : 0.04, cw * (run ? 0.08 : 0.05), -sw * 0.015],
    chest: [run ? 0.08 : 0.02, cw * (run ? 0.12 : 0.08), 0],
    neck: [run ? -0.12 : -0.02, -cw * 0.07, 0], head: [run ? -0.08 : 0, -cw * 0.05, 0],
    thighL: [tL, 0.04, 0.02], shinL: [kL, 0, 0], footL: [fL, 0, 0],
    thighR: [tR, -0.04, -0.02], shinR: [kR, 0, 0], footR: [fR, 0, 0],
    upperArmL: [cw * armS + (run ? 0.22 : 0.04), 0, run ? 0.1 : 0.0], foreArmL: [run ? -1.5 + cw * 0.3 : -0.22 - Math.max(0, -cw) * 0.4, 0, 0], handL: [0, 0, 0.1],
    upperArmR: [-cw * armS + (run ? 0.22 : 0.04), 0, run ? -0.1 : 0.0], foreArmR: [run ? -1.5 - cw * 0.3 : -0.22 - Math.max(0, cw) * 0.4, 0, 0], handR: [0, 0, -0.1],
    drop: (run ? 0.07 : 0.03) - bounce * (run ? 0.07 : 0.03),
  };
}

// ---------------------------------------------------------------------------------------------
// Carrying poses for the arms, added over the body's own motion (the number is how much of that motion the arm keeps).
// blade: a sword or dagger held low and forward. haft: an axe, pick or hammer over the shoulder.
// staff: a walking staff held upright out beside you. bow: carried in the left hand, clear of the leg.
export const STANCE = {
  shield: { upperArmL: [-0.4, -0.72, 0.15], foreArmL: [-1.5, 0, 0], handL: [0, 0, 0] },
  blade: { upperArmR: [-0.05, 0, -0.12], foreArmR: [-0.45, 0, 0], handR: [0, 0, 0] },
  haft: { upperArmR: [-0.3, 0, -0.15], foreArmR: [-2.3, 0, 0], handR: [0, 0, 0] },
  staff: { upperArmR: [-0.35, 0, -0.25], foreArmR: [-1.0, 0, 0], handR: [0, 0, 0] },
  bow: { upperArmL: [-0.05, 0, 0.35], foreArmL: [-0.3, 0, 0], handL: [0, 0, 0] },
};
if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('shot')) window.__STANCE = STANCE;
const SHIELD_STATES = { idle: 0.15, talk: 0.1, walk: 0.2, run: 0.25, attack: 0.04, shoot: 0, cast: 0.2 }, HOLD_STATES = { idle: 0.2, talk: 0.1, walk: 0.3, run: 0.35 };
// Animator drives a bone dictionary. rest[k] holds each bone's rest rotation (added under the pose).
export class Animator {
  constructor(bones, { hipsY, rest = {}, seed = Math.random() * 10 } = {}) {
    this.b = bones; this.hipsY = hipsY; this.rest = rest; this.seed = seed;
    this.state = 'idle'; this.t = 0; this.phase = 0;
    this.from = null; this.fade = 1; this.fadeDur = 0.2;
    this.last = idlePose(0, seed);
    this.flinchT = 9; this.deadT = 0; this.castOnce = 9;
  }
  hit() { this.flinchT = 0; }
  #target(s, ctx) {
    const t = this.t;
    switch (s) {
      case 'walk': case 'run': {
        // The jog clip, driven by stride so the feet keep pace with the ground.
        if (s === 'run') { const p = clipPose('Jog_Fwd_Loop', (this.phase / TAU) * 0.93, true); if (p) return p; }
        return gaitPose(this.phase, s === 'run', Number.isFinite(ctx.speed) ? ctx.speed : s === 'run' ? 6.2 : 3.4);
      }
      case 'chop': return clipPose('TreeChopping_Loop', t * (0.97 / 1.55), true) || CHOP.at(t);
      case 'mine': return MINE.at(t);
      case 'fish': {
        if (ctx.tool === 'net') return FISH_NET.at(t);
        if (ctx.tool === 'harpoon') return FISH_HARPOON.at(t);
        return t < FISH_ROD_CAST.dur ? FISH_ROD_CAST.at(t) : FISH_ROD_WAIT.at(t - FISH_ROD_CAST.dur);
      }
      case 'cook': return COOK.at(t);
      case 'light': return LIGHT.at(t);
      case 'smith': return SMITH.at(t);
      case 'smelt': return SMELT.at(t);
      case 'craft': return CRAFT.at(t);
      case 'pick': return clipPose('Farm_Harvest', t, true) || PICK.at(t);
      // Attacks play once per hit (the game restarts t on each hit) and then hold the ready pose.
      case 'attack': {
        // Each hit plays one strike and its recovery: alternate jab and cross with fists, a
        // stepping cut with a blade or haft, a big committed swing with a greatsword.
        const n = ctx.hitN || 0;
        if (ctx.tool === 'unarmed') { const p = clipPose(n % 2 ? 'Punch_Cross' : 'Punch_Jab', t); if (p) return p; }
        else {
          // The clips' own recovery rolls the wrist until the blade points back through the hip,
          // so only the strike and the start of the recovery are used, then ease back to guard.
          // The greatsword keeps its own two-handed swing; the clip's heavy combo lets go with the off hand.
          if (ctx.tool !== 'greatsword') {
            // Skip the clip's opening crouch (blade flat on the ground) and grow out of the guard instead.
            // Cut off as the blade lifts after the stroke; past that the clip's lean-back recovery reads as a fall.
            const cut = 0.36, ease = 0.4, lead = 0.22, open = 0.14;
            const p = clipPose('Sword_Regular_A', (lead + Math.min(t, cut) * (1 - lead / 0.6)) * (0.43 / 0.6));
            if (p) {
              if (t < open) return mixWrap(GUARD_FULL, p, smooth(t / open));
              return t <= cut ? p : mixWrap(p, GUARD_FULL, smooth(Math.min(1, (t - cut) / ease)));
            }
          }
        }
        const C = ctx.tool === 'unarmed' ? PUNCH : ctx.tool === 'greatsword' ? GREAT : SLASH; return C.at(Math.min(t, C.dur - 1e-3));
      }
      case 'shoot': return SHOOT.at(Math.min(t, SHOOT.dur - 1e-3));
      case 'cast': return seqPose(['Spell_Simple_Enter', 'Spell_Simple_Shoot', 'Spell_Simple_Exit'], t) || CAST.at(Math.min(t, CAST.dur - 1e-3));
      case 'dead': return clipPose('Death01', t) || DIE.at(t);
      case 'talk': return add(idlePose(t, this.seed), TALK.at(t + this.seed));
      case 'sit': { const p = idlePose(t, this.seed); return { ...p, ...SIT, spine: [0.06 + p.spine[0], p.spine[1], 0], drop: SIT.drop }; }
      default: return idlePose(t, this.seed);
    }
  }
  // Phase of the current action loop (0..1), e.g. for timing hit sounds.
  cyclePhase(s = this.state) {
    const c = { chop: CHOP, mine: MINE, smith: SMITH, attack: SLASH }[s];
    return c ? ((this.t / c.dur) % 1) : 0;
  }
  update(dt, state, ctx = {}) {
    if (state !== this.state) {
      this.from = this.last; this.fade = 0;
      this.fadeDur = state === 'dead' ? 0.05 : (this.state === 'walk' || this.state === 'run') && (state === 'walk' || state === 'run') ? 0.25 : 0.22;
      if (!((this.state === 'walk' || this.state === 'run') && (state === 'walk' || state === 'run'))) this.t = 0;
      this.state = state;
    }
    this.t += dt;
    const v = Number.isFinite(ctx.speed) ? ctx.speed : state === 'run' ? 6.2 : 3.4;
    if (state === 'walk' || state === 'run') {
      const stride = state === 'run' ? 2.6 : 1.15 + 0.12 * v;   // metres per full cycle (two steps)
      this.phase += dt * (v / stride) * TAU;
    }
    let pose = this.#target(state, ctx);
    // Stances: a shield is carried up across the body on the bent left arm, a blade held ready rather than dangling.
    if (ctx.shield && ctx.tool !== 'greatsword' && SHIELD_STATES[state]) { const k = SHIELD_STATES[state]; pose = { ...pose }; for (const b of ['clavL', 'upperArmL', 'foreArmL', 'handL']) { const a0 = get(pose, b), s0 = STANCE.shield[b] || ZERO; pose[b] = [s0[0] + a0[0] * k, s0[1] + a0[1] * k, s0[2] + a0[2] * k]; } }
    if (ctx.hold && HOLD_STATES[state]) { const k = HOLD_STATES[state], S = STANCE[ctx.hold]; pose = { ...pose }; for (const b of Object.keys(S)) { const a0 = get(pose, b), s0 = S[b]; pose[b] = [s0[0] + a0[0] * k, s0[1] + a0[1] * k, s0[2] + a0[2] * k]; } }
    // Chopping: the clip's wrists roll the axe head round behind; keep both fists square on the haft.
    if (state === 'chop') { pose = { ...pose }; pose.handR = [0, 0, 0]; pose.handL = [0, 0, 0]; }
    // Casting with a staff: the spell hand gestures, the staff hand keeps the staff upright.
    if (state === 'cast' && ctx.hold === 'staff') { pose = { ...pose }; for (const b of ['clavR', 'upperArmR', 'foreArmR', 'handR']) pose[b] = STANCE.staff[b] || [0, 0, 0]; }
    if (this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / this.fadeDur);
      pose = mix(this.from, pose, smooth(this.fade));
    }
    this.last = pose;
    if (this.flinchT < FLINCH.dur && state !== 'dead') { this.flinchT += dt; pose = add(pose, FLINCH.at(this.flinchT)); }
    this.apply(pose);
  }
  apply(p) {
    for (const k of BONES) {
      const bone = this.b[k]; if (!bone) continue;
      const v = p[k] || ZERO, r = this.rest[k] || ZERO;
      bone.rotation.set(r[0] + v[0], r[1] + v[1], r[2] + v[2]);
    }
    if (this.b.hips) {
      this.b.hips.position.y = this.hipsY - (p.drop || 0);
      this.b.hips.position.z = (this.hipsZ || 0) + (p.fwd || 0);
    }
  }
}
