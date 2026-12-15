import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tube, blob, paint } from './animals.js';

// Worn armour, shaped to the body: a skull-cap helm with a nose bar and neck guard, a cuirass with a
// drawn-in waist and plate skirt, layered shoulder guards, bracers, greaves with knee cops and a
// round domed shield. Built in the body's rest pose (metres, y up, +x the wearer's left); each piece
// rides one bone. Plates are painted white and trims darker, so the metal's own colour tints them.

const W = [1, 1, 1], TRIM = [0.55, 0.55, 0.56], DARK = [0.32, 0.3, 0.28], BRIGHT = [1.25, 1.25, 1.25];
const band = (y, list, c0 = W) => { for (const [a, b, c] of list) if (y >= a && y <= b) return c; return c0; };

function both(g) {
  // Thin shells are seen from inside too (the back of a shield, under a neck guard).
  const b = g.clone(), idx = b.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const N = b.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  return mergeGeometries([g, b], false);
}
function shell(rows, a0, a1, n, col) {
  // rows: [y, rx, rz, zc]; angle 0 faces forward (+z).
  const pos = [], idx = [];
  for (const [y, rx, rz, zc = 0] of rows) for (let j = 0; j <= n; j++) { const a = a0 + ((a1 - a0) * j) / n; pos.push(Math.sin(a) * rx, y, Math.cos(a) * rz + zc); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const p = i * (n + 1) + j, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return both(paint(g, col));
}
const box = (w, h, d, p, col) => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); g.translate(...p); return paint(g, col); };

function helm() {
  const zc = -0.008;
  const parts = [tube([[0, 1.682, zc, 0.137, 0.174], [0, 1.74, zc, 0.136, 0.172], [0, 1.785, zc, 0.122, 0.156], [0, 1.82, zc, 0.09, 0.116], [0, 1.84, zc, 0.05, 0.064], [0, 1.848, zc, 0.01, 0.012]],
    (p) => band(p.y, [[1.67, 1.705, TRIM]]), { seg: 16, up: [0, 0, -1] })];
  // neck guard round the back and sides, cheek plates, nose bar, and a low ridge over the crown
  parts.push(shell([[1.695, 0.139, 0.176, zc], [1.645, 0.139, 0.176, zc], [1.6, 0.146, 0.182, zc]], Math.PI * 0.5, Math.PI * 1.5, 14, (p) => band(p.y, [[1.59, 1.612, TRIM]])));
  for (const s of [-1, 1]) parts.push(shell([[1.695, 0.139, 0.176, zc], [1.65, 0.137, 0.172, zc], [1.615, 0.13, 0.164, zc]], s > 0 ? Math.PI * 0.3 : Math.PI * 1.5, s > 0 ? Math.PI * 0.5 : Math.PI * 1.7, 4, (p) => band(p.y, [[1.59, 1.615, TRIM]])));
  parts.push(box(0.024, 0.1, 0.012, [0, 1.645, 0.168], TRIM));
  parts.push(tube([[0, 1.7, 0.168, 0.008], [0, 1.8, 0.12, 0.01], [0, 1.85, zc, 0.011], [0, 1.8, -0.135, 0.01], [0, 1.7, -0.18, 0.008]], TRIM, { seg: 5, up: [1, 0, 0] }));
  return mergeGeometries(parts.map((g) => (g.index ? g : g)), false);
}

function chest() {
  const col = (p, n) => {
    let c = band(p.y, [[0.985, 1.02, DARK], [0.94, 0.95, TRIM], [0.895, 0.905, TRIM], [1.405, 1.45, TRIM]]);
    // a raised keel down the breast and the seam at each side catch the eye
    if (c === W && Math.abs(p.x) < 0.012 && p.z > 0 && p.y > 1.03) c = BRIGHT;
    if (c === W && Math.abs(p.z) < 0.014 && p.y > 1.03 && p.y < 1.3) c = TRIM;
    return c;
  };
  const z = -0.006;
  return tube([[0, 0.875, z, 0.21, 0.172], [0, 0.9, z, 0.212, 0.176], [0, 0.99, z, 0.192, 0.158], [0, 1.1, z, 0.208, 0.172], [0, 1.25, z + 0.006, 0.226, 0.19], [0, 1.35, z, 0.214, 0.166], [0, 1.41, z, 0.13, 0.12], [0, 1.445, z, 0.092, 0.095]], col, { seg: 18, up: [0, 0, -1], sub: 3 });
}

function pauldron(s) {
  const parts = [blob([s * 0.232, 1.395, -0.004], [0.078, 0.05, 0.088], (p) => (p.y < 1.378 ? TRIM : W), null, 12)];
  parts.push(blob([s * 0.256, 1.352, -0.004], [0.06, 0.046, 0.076], (p) => (p.y < 1.33 ? TRIM : W), null, 10));
  parts.push(blob([s * 0.264, 1.31, -0.004], [0.052, 0.04, 0.066], (p) => (p.y < 1.29 ? TRIM : W), null, 10));
  return mergeGeometries(parts, false);
}
function bracer(s) {
  const x = s * 0.26;
  return tube([[x, 1.03, 0.004, 0.058, 0.058], [x, 1.0, 0.004, 0.053, 0.054], [x, 0.93, 0.004, 0.05, 0.05], [x, 0.865, 0.004, 0.044, 0.045], [x, 0.85, 0.004, 0.047, 0.048]], (p) => band(p.y, [[1.0, 1.04, TRIM], [0.845, 0.87, TRIM]]), { seg: 10, sub: 2 });
}
function greave(s) {
  const x = s * 0.084;
  const parts = [tube([[x, 0.47, 0.006, 0.066, 0.07], [x, 0.38, 0.0, 0.068, 0.074], [x, 0.26, 0.004, 0.056, 0.06], [x, 0.17, 0.006, 0.05, 0.054], [x, 0.155, 0.006, 0.054, 0.058]], (p, n) => (band(p.y, [[0.15, 0.175, TRIM]]) === TRIM ? TRIM : Math.abs(p.x - x) < 0.01 && p.z > 0 ? BRIGHT : W), { seg: 10, sub: 2 })];
  parts.push(blob([x, 0.495, 0.05], [0.058, 0.064, 0.04], (p) => (Math.hypot(p.x - x, p.y - 0.495) > 0.045 ? TRIM : W), null, 10));
  return mergeGeometries(parts, false);
}
function shield() {
  // Round and domed, facing out from the left forearm: boards under an iron rim, boss and rivets.
  const R = 0.5, r = 0.24, th = Math.asin(r / R);
  const cap = new THREE.SphereGeometry(R, 22, 6, 0, Math.PI * 2, 0, th); cap.deleteAttribute('uv'); cap.translate(0, -R * Math.cos(th), 0); cap.rotateX(Math.PI / 2);
  const face = both(paint(cap, (p) => { const d = Math.hypot(p.x, p.y); return d > r * 0.9 ? TRIM : Math.abs(((p.x + 1) * 9) % 1 - 0.5) > 0.44 ? DARK : W; }));
  const parts = [face, blob([0, 0, R * (1 - Math.cos(th)) - 0.006], [0.062, 0.062, 0.045], TRIM, null, 10)];
  for (let i = 0; i < 8; i++) parts.push(blob([Math.cos(i * 0.785) * r * 0.78, Math.sin(i * 0.785) * r * 0.78, 0.03], 0.011, BRIGHT, null, 5));
  const g = mergeGeometries(parts, false); g.rotateY(Math.PI / 2); g.translate(0.332, 0.93, 0.015);
  return g;
}

let cache = null;
// name -> { geo, rest }: rest is where the piece's bone sits in the rest pose.
export function armourPieces() {
  if (cache) return cache;
  const arm = (s) => [s * 0.26, 1.088, -0.005], sh = (s) => [s * 0.219, 1.383, -0.005], shin = (s) => [s * 0.084, 0.491, 0.01];
  cache = {
    armour_helm: { geo: helm(), rest: [0, 1.53, 0] },
    armour_chest: { geo: chest(), rest: [0, 1.175, -0.01] },
    armour_pauldronL: { geo: pauldron(1), rest: sh(1) }, armour_pauldronR: { geo: pauldron(-1), rest: sh(-1) },
    armour_bracerL: { geo: bracer(1), rest: arm(1) }, armour_bracerR: { geo: bracer(-1), rest: arm(-1) },
    armour_greaveL: { geo: greave(1), rest: shin(1) }, armour_greaveR: { geo: greave(-1), rest: shin(-1) },
    weapon_shield: { geo: shield(), rest: arm(1) },
  };
  return cache;
}
