// Motion-captured style clips (Quaternius Universal Animation Library, CC0), retargeted onto our
// 20-bone people and baked into models/person-clips.glb. Each clip is sampled into the same pose
// shape anim.js uses (bone -> [x, y, z] euler, plus drop/fwd for the hips), so clips and the
// hand-made poses blend, fade and stack with stances the same way.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const REST_HIPS = { y: 0.925, z: -0.042 };
const clips = new Map();
const q = new THREE.Quaternion(), e = new THREE.Euler();

export async function loadClips(dir = `${import.meta.env.BASE_URL}models/`) {
  if (clips.size) return;
  try {
    const gltf = await new GLTFLoader().loadAsync(`${dir}person-clips.glb`);
    for (const a of gltf.animations) {
      const tracks = a.tracks.map((t) => {
        const [bone, prop] = t.name.split('.');
        return { bone, prop, it: t.createInterpolant(), size: t.getValueSize() };
      });
      clips.set(a.name, { name: a.name, dur: a.duration, tracks });
    }
  } catch (err) { console.warn('clips', err); }
}

// The pose of clip `name` at time t (clamped unless loop). Null until the clips have loaded.
export function clipPose(name, t, loop = false) {
  const c = clips.get(name); if (!c) return null;
  const tt = loop ? ((t % c.dur) + c.dur) % c.dur : Math.min(Math.max(t, 0), c.dur - 1e-3);
  const p = {};
  for (const tr of c.tracks) {
    const v = tr.it.evaluate(tt);
    if (tr.prop === 'quaternion') { q.set(v[0], v[1], v[2], v[3]); e.setFromQuaternion(q, 'XYZ'); p[tr.bone] = [e.x, e.y, e.z]; }
    else if (tr.prop === 'position' && tr.bone === 'hips') { p.drop = REST_HIPS.y - v[1]; p.fwd = v[2] - REST_HIPS.z; }
  }
  return p;
}
export const clipDur = (name) => clips.get(name)?.dur || 0;

// A run of clips played back to back (a strike and its recovery), clamped at the end.
export function seqPose(names, t) {
  for (const n of names) { const d = clipDur(n); if (t < d || n === names[names.length - 1]) return clipPose(n, t); t -= d; }
  return null;
}
export const seqDur = (names) => names.reduce((s, n) => s + clipDur(n), 0);
