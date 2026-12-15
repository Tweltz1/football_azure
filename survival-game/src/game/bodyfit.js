import FIT from '../data/bodyfit.json' with { type: 'json' };

// Armour, hats and helms are shaped on the first sculpt of the body. Each body is measured (tools/people/fit.py):
// the outline of the clothed trunk, arms and legs at many heights between the joints. A point of armour keeps
// its place along the limb and its bearing round it, and is set the same way off the new body's surface, so a
// breastplate made for one chest wraps another.
const { K, SEG } = FIT;
const REGION = { head: 'trunk', neck: 'trunk', chest: 'trunk', spine: 'trunk', hips: 'trunk', clavL: 'trunk', clavR: 'trunk' };
for (const s of 'LR') { for (const b of ['upperArm', 'foreArm', 'hand']) REGION[b + s] = 'arm' + s; for (const b of ['thigh', 'shin', 'foot']) REGION[b + s] = 'leg' + s; }
// How far the first armour stood off its body, and how close plate should sit to the new one.
const LOOSE = { trunk: 0.04, head: 0.03, arm: 0.018, leg: 0.006 }, SNUG = { trunk: 0.014, head: 0.007, arm: 0.011, leg: 0.008 };

function along(R, y) {
  const m = R.y, n = m.length - 1;
  if (y <= m[0]) return [0, y - m[0]];
  if (y >= m[n]) return [n, y - m[n]];
  let i = 0; while (y > m[i + 1]) i++;
  return [i + (y - m[i]) / (m[i + 1] - m[i]), 0];
}
function height(R, u) { const m = R.y, i = Math.min(m.length - 2, Math.floor(u)); return m[i] + (m[i + 1] - m[i]) * (u - i); }
function centre(R, u, out) {
  const f = u * SEG, i = Math.min(R.c.length - 2, Math.floor(f)), t = f - i, a = R.c[i], b = R.c[i + 1];
  out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t;
}
function radius(R, u, ang) {
  const f = u * SEG, i = Math.min(R.r.length - 2, Math.floor(f)), t = f - i;
  const q = ((ang / (2 * Math.PI)) % 1 + 1) % 1 * K, j = Math.floor(q) % K, s = q - Math.floor(q), j1 = (j + 1) % K;
  const a = R.r[i][j] + (R.r[i][j1] - R.r[i][j]) * s, b = R.r[i + 1][j] + (R.r[i + 1][j1] - R.r[i + 1][j]) * s;
  return a + (b - a) * t;
}
function dome(S, el, az) {
  const f = Math.min(S.E - 1e-6, Math.max(0, el / (Math.PI / 2) * S.E)), i = Math.floor(f), t = f - i;
  const q = ((az / (2 * Math.PI)) % 1 + 1) % 1 * K, j = Math.floor(q) % K, s = q - Math.floor(q), j1 = (j + 1) % K;
  const a = S.r[i][j] + (S.r[i][j1] - S.r[i][j]) * s, b = S.r[i + 1][j] + (S.r[i + 1][j1] - S.r[i + 1][j]) * s;
  return a + (b - a) * t;
}
const co = [0, 0], cn = [0, 0];
// Returns a function that moves a point [x, y, z] of a part made on the first sculpt's bone onto the given body.
export function fitter(body, bone, snug = 1) {
  const key = REGION[bone], O = FIT.old[key], N = (FIT[body] || FIT.man)[key], kind = bone === 'head' ? 'head' : key.replace(/[LR]$/, '');
  // over the close suit, limb plates stand a little further off so the suit never shows through them
  // over the close suit the layers keep most of the room they were made with, so belts, mail and plates stay in order
  const bare = String(body).endsWith('_bare') && kind !== 'head';
  const loose = LOOSE[kind], tight = bare ? Math.max(loose * 0.72, SNUG[kind] + 0.007) : SNUG[kind] * snug;
  // how the body's girth compares where the part runs out past the end of the limb (above the crown of the head)
  const mean = (R, i) => R.r[i].reduce((a, b) => a + b, 0) / K, last = O.r.length - 1 - SEG;
  const G = mean(N, last) / mean(O, last);
  const floor = String(body).endsWith('_bare') && kind !== 'head' ? (kind === 'trunk' ? 0.007 : 0.009) : 0;
  const ease = (off, g) => (off <= 0 ? off : off < loose ? off * tight / loose : tight + (off - loose) * g);
  const SO = FIT.old.skull, SN = (FIT[body] || FIT.man).skull, skull = bone === 'head';
  return (p) => {
    if (skull && p[1] >= SO.c[1]) {
      // over the brow the head is a dome: keep the bearing from its centre and the distance off the scalp
      const dx = p[0] - SO.c[0], dy = p[1] - SO.c[1], dz = p[2] - SO.c[2], d = Math.hypot(dx, dy, dz) || 1e-6, el = Math.asin(dy / d), az = Math.atan2(dx, dz);
      const ro = dome(SO, el, az), rn = dome(SN, el, az), off = d - ro, d2 = off <= 0 ? d * rn / ro : rn + ease(off, G);
      p[0] = SN.c[0] + dx / d * d2; p[1] = SN.c[1] + dy / d * d2; p[2] = SN.c[2] + dz / d * d2;
      return p;
    }
    const [u, over] = along(O, p[1]);
    centre(O, u, co); centre(N, u, cn);
    const dx = p[0] - co[0], dz = p[2] - co[1], ang = Math.atan2(dx, dz), rho = Math.hypot(dx, dz);
    const ro = radius(O, u, ang), rn = radius(N, u, ang), g = (rn + 0.03) / (ro + 0.03);
    const off = rho - ro; let r2 = off <= 0 ? rho * rn / Math.max(ro, 1e-4) : rn + ease(off, g);
    // nothing worn over the close suit may dip into it: keep the layers in the order they were made, a little off the body
    if (floor && off > -0.03) r2 = Math.max(r2, rn + floor + Math.max(0, Math.min(off, 0.02)) * 0.5);
    p[0] = cn[0] + Math.sin(ang) * r2; p[2] = cn[1] + Math.cos(ang) * r2;
    p[1] = height(N, u) + (over > 0 ? ease(over, G) : over);
    return p;
  };
}
// Refit a part's shape in place. from: the space its points are in ('model' = the first sculpt's rest pose, 'bone' = relative
// to that sculpt's bone). The result is relative to the new body's bone, ready to hang on it.
export function refit(geo, body, bone, from = 'model', snug = 1) {
  const f = fitter(body, bone, snug), o = FIT.old.joints[bone], n = (FIT[body] || FIT.man).joints[bone], P = geo.attributes.position, p = [0, 0, 0], k = from === 'bone' ? 1 : 0;
  for (let i = 0; i < P.count; i++) { p[0] = P.getX(i) + o[0] * k; p[1] = P.getY(i) + o[1] * k; p[2] = P.getZ(i) + o[2] * k; f(p); P.setXYZ(i, p[0] - n[0], p[1] - n[1], p[2] - n[2]); }
  P.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  return geo;
}
// A stiff part (a shield) keeps its shape: it only moves with its bone and takes the limb's size.
export function carry(geo, body, bone, size = 0.92) {
  const o = FIT.old.joints[bone]; geo.translate(-o[0], -o[1], -o[2]); geo.scale(size, size, size); return geo;
}
export const JOINTS = (body) => (FIT[body] || FIT.man).joints;
