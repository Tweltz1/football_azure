import * as THREE from 'three';
import { mat } from './models.js';
import { lampMat, windowMat } from './buildings.js';
import { rockGeometry } from '../world/surfaces.js';

// The seats of the other rulers, each built the way its town builds (Harlow Keep is in buildings.js).
// Every one faces +z with its gate there, about 13 m out from the middle, and fits in roughly 30 by 27 m.

const ST = { kind: 'stone' };
function kit() {
  const g = new THREE.Group();
  const M = (geo, c, p = [0, 0, 0], o, r) => { const m = new THREE.Mesh(geo, mat(c, o)); m.position.set(...p); if (r) m.rotation.set(...r); g.add(m); return m; };
  const box = (w, h, d, c, p, o, r) => M(new THREE.BoxGeometry(w, h, d), c, p, o, r);
  const cyl = (rt, rb, h, c, p, o, seg = 14, r) => M(new THREE.CylinderGeometry(rt, rb, h, seg), c, p, o, r);
  const cloth = (w, h, c, p, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide })); m.position.set(...p); m.rotation.y = ry; g.add(m); return m; };
  const lamp = (p, s = 0.3) => { const l = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.3, s), lampMat); l.position.set(...p); g.add(l); };
  const win = (p, ry, w = 0.9, h = 1.6, frame = 0x6a665e, arch = false) => {
    const wg = new THREE.Group(); wg.position.set(...p); wg.rotation.y = ry;
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), windowMat));
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.16, 0.2), mat(frame, ST)); f.position.set(0, -h / 2 - 0.05, 0.04); wg.add(f);
    if (arch) { const a = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.1, 12, 1, false, 0, Math.PI), windowMat); a.rotation.set(Math.PI / 2, 0, Math.PI / 2); a.position.y = h / 2; wg.add(a); }
    g.add(wg);
  };
  const flag = (x, y, z, c, h = 3) => { cyl(0.05, 0.05, h, 0x3a2a1a, [x, y + h / 2, z], undefined, 5); cloth(1.6, 0.9, c, [x + 0.8, y + h - 0.5, z]); };
  // crenels along a line from a to b at height y
  const crenels = (ax, az, bx, bz, y, c, step = 1.6, s = [0.9, 1.0, 0.6]) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(len / step)), ry = Math.atan2(bx - ax, bz - az);
    for (let i = 0; i <= n; i++) { const t = i / n; box(s[0], s[1], s[2], c, [ax + (bx - ax) * t, y, az + (bz - az) * t], ST, [0, ry + Math.PI / 2, 0]); }
  };
  return { g, M, box, cyl, cloth, lamp, win, flag, crenels };
}
const finish = (g, w, d) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return { group: g, w, d }; };

// Stonecrown Hold, Cragholt: a squat granite hall dug into the mountainside, with a forge that never goes out.
function hold() {
  const { g, M, box, cyl, cloth, lamp, win, flag, crenels } = kit();
  const C1 = 0x7a7670, C2 = 0x5e5b56, C3 = 0x4a4844, SLATE = 0x2e3338, W = 24, D = 18, H = 8;
  // battered base: the walls lean in as they rise
  box(W + 2.4, 1.6, D + 2.4, C3, [0, 0.4, 0], ST);
  M(new THREE.CylinderGeometry(Math.SQRT1_2, 1, 1, 4, 1).rotateY(Math.PI / 4).scale((W / 2 + 1.0) / Math.SQRT1_2, 3, (D / 2 + 1.0) / Math.SQRT1_2), C2, [0, 2.2, 0], ST);
  box(W, H, D, C1, [0, H / 2 + 0.6, 0], ST);
  for (let y = 4; y < H; y += 1.4) box(W + 0.12, 0.12, D + 0.12, C2, [0, y, 0], ST);
  // heavy slate roof with a low pitch, and the great forge chimney glowing at the top
  const roof = new THREE.Shape(); roof.moveTo(-W / 2 - 0.8, 0); roof.lineTo(0, 4.2); roof.lineTo(W / 2 + 0.8, 0); roof.lineTo(-W / 2 - 0.8, 0);
  M(new THREE.ExtrudeGeometry(roof, { depth: D + 1.6, bevelEnabled: false }).translate(0, 0, -(D + 1.6) / 2), SLATE, [0, H + 0.6, 0], { kind: 'roof', rough: 0.6 });
  box(2.6, 7, 2.6, C2, [W / 2 - 4, H + 3.4, -3], ST); box(3.0, 0.5, 3.0, C3, [W / 2 - 4, H + 7.1, -3], ST);
  M(new THREE.SphereGeometry(0.9, 8, 6), 0xff7a20, [W / 2 - 4, H + 7.3, -3], { emissive: 2.2 }).scale.set(1, 0.4, 1);
  // a square watch tower at the back corner with a steep slate cap
  box(7, 18, 7, C1, [-W / 2 + 3, 9, -D / 2 + 2], ST); box(7.6, 0.5, 7.6, C2, [-W / 2 + 3, 18.2, -D / 2 + 2], ST);
  M(new THREE.ConeGeometry(5.6, 6, 4).rotateY(Math.PI / 4), SLATE, [-W / 2 + 3, 21.4, -D / 2 + 2], { kind: 'roof', rough: 0.6 });
  flag(-W / 2 + 3, 24.2, -D / 2 + 2, 0xd0702a, 2.6);
  for (const y of [7, 11, 15]) for (const sx of [-1, 1]) win([-W / 2 + 3 + sx * 1.6, y, -D / 2 + 5.55], 0, 0.5, 1.2);
  // the mountain the hall is dug into: boulders piled against the back and sides
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * 0.24, r = 15 + (i % 3) * 2.2, s = 4 + (i % 4) * 1.6;
    const rk = M(rockGeometry(i + 3, 1, 0.3), [0x6a665e, 0x77736a, 0x5e5a54][i % 3], [Math.cos(a) * r, s * 0.45, Math.sin(a) * r * 0.9 - 2], ST);
    rk.scale.set(s, s * 0.9, s * 0.8);
  }
  // front: windows lit by the forge and banners with the Hold's orange
  for (const sx of [-1, 1]) {
    for (const x of [5, 9]) win([sx * x, 5.2, D / 2 + 0.04], 0, 0.8, 1.4, C3);
    cloth(1.6, 4.6, 0xd0702a, [sx * 3.6, 5.4, D / 2 + 0.07]); cloth(1.6, 0.3, 0x2a2a2a, [sx * 3.6, 3.2, D / 2 + 0.08]);
  }
  crenels(-W / 2, D / 2 + 0.1, W / 2, D / 2 + 0.1, H + 1.1, C1, 2.0, [1.1, 0.9, 0.7]);
  // a deep square gate with iron-bound doors, two stone wardens on guard either side
  box(7, 7, 3.6, C2, [0, 3.8, D / 2 + 1.6], ST); box(7.6, 0.6, 4.2, C3, [0, 7.4, D / 2 + 1.6], ST);
  box(3.6, 4.4, 0.3, 0x3a2a1a, [0, 2.9, D / 2 + 3.4]); for (const y of [1.6, 2.9, 4.2]) box(3.7, 0.16, 0.36, 0x2a2a2e, [0, y, D / 2 + 3.45], { metal: 0.6, rough: 0.5 });
  for (const sx of [-1, 1]) {
    const x = sx * 5.2, z = D / 2 + 3.6;
    box(1.6, 1.0, 1.6, C3, [x, 1.1, z], ST); box(1.1, 2.6, 0.9, C1, [x, 2.9, z], ST); M(new THREE.SphereGeometry(0.55, 8, 6), C1, [x, 4.6, z], ST);
    box(1.3, 0.3, 1.0, C2, [x, 4.9, z], ST); box(0.2, 3.2, 0.2, C2, [x + sx * 0.75, 3.2, z + 0.3], ST);
    lamp([sx * 2.4, 3.7, D / 2 + 3.6]);
  }
  box(6, 0.4, 3, C3, [0, 0.8, D / 2 + 5.0], ST);
  return finish(g, W + 6.4, D + 7.6);
}

// The Gull Tower, Gullport: a whitewashed sea palace with blue-green roofs and a tall round lantern tower.
function seaTower() {
  const { g, M, box, cyl, cloth, lamp, win, flag, crenels } = kit();
  const WH = 0xeeeae0, WH2 = 0xd8d2c4, BLUE = 0x2a5a8a, COPPER = 0x4a8a7a, W = 22, D = 16, H = 7.5;
  box(W + 1.2, 1.0, D + 1.2, 0x9a958a, [0, 0.3, 0], ST);
  box(W, H, D, WH, [0, H / 2 + 0.6, 0], { kind: 'stone', rough: 0.95 });
  box(W + 0.4, 0.4, D + 0.4, WH2, [0, H + 0.6, 0], ST);
  // hipped copper roof gone green with salt
  M(new THREE.CylinderGeometry(0.4, 1, 1, 4, 1).rotateY(Math.PI / 4).scale((W / 2 + 0.9) / Math.SQRT1_2, 4.2, (D / 2 + 0.9) / Math.SQRT1_2), COPPER, [0, H + 2.9, 0], { metal: 0.3, rough: 0.55 });
  // the tower: round, white, banded in blue, with a lit lantern room and a pointed blue roof
  const tx = W / 2 - 1, tz = -D / 2 + 1, TH = 24;
  cyl(4.0, 4.6, TH, WH, [tx, TH / 2 + 0.3, tz], { kind: 'stone', rough: 0.95 }, 20);
  for (const y of [6, 12, 18]) cyl(4.1 - y * 0.02, 4.15 - y * 0.02, 0.5, BLUE, [tx, y, tz], undefined, 20);
  cyl(4.6, 4.2, 0.6, WH2, [tx, TH + 0.5, tz], ST, 20);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 2.6, 12), lampMat); lantern.position.set(tx, TH + 2.1, tz); g.add(lantern);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(0.18, 2.8, 0.18, BLUE, [tx + Math.sin(a) * 2.7, TH + 2.1, tz + Math.cos(a) * 2.7]); }
  M(new THREE.ConeGeometry(3.4, 4.6, 12), BLUE, [tx, TH + 5.7, tz], { kind: 'roof', rough: 0.5 });
  flag(tx, TH + 7.8, tz, 0xf4f0e8, 2.4);
  for (const y of [5, 9.5, 14, 18.5]) { const a = 0.4 + y * 0.2; win([tx + Math.sin(a) * 4.25, y, tz + Math.cos(a) * 4.25], a, 0.7, 1.3, BLUE, true); }
  // a second, smaller round tower at the other back corner
  cyl(2.6, 3.0, 13, WH, [-W / 2 + 0.5, 6.8, -D / 2 + 0.5], { kind: 'stone', rough: 0.95 }, 16);
  M(new THREE.ConeGeometry(3.2, 4, 16), COPPER, [-W / 2 + 0.5, 15.3, -D / 2 + 0.5], { metal: 0.3, rough: 0.55 });
  // arched windows in blue frames all along the front and sides, balconies over the gate
  for (const sx of [-1, 1]) {
    for (const x of [4.5, 8.2]) { win([sx * x, 5.4, D / 2 + 0.04], 0, 1.0, 1.8, BLUE, true); win([sx * x, 2.4, D / 2 + 0.04], 0, 0.9, 1.2, BLUE); }
    for (const z of [-4, 0, 4]) win([sx * (W / 2 + 0.04), 5.4, z], sx * Math.PI / 2, 1.0, 1.8, BLUE, true);
    cloth(1.4, 4.4, BLUE, [sx * 2.6, 5.2, D / 2 + 3.07]); cloth(1.4, 0.4, 0xf4f0e8, [sx * 2.6, 3.2, D / 2 + 3.08]);
    flag(sx * (W / 2 - 1), H + 1, D / 2 - 1, sx < 0 ? BLUE : 0xf4f0e8, 3.4);
  }
  // gatehouse with a round arch, blue doors and a balcony
  box(7.4, 8.2, 3.2, WH, [0, 4.7, D / 2 + 1.4], { kind: 'stone', rough: 0.95 }); box(8, 0.4, 3.8, WH2, [0, 8.9, D / 2 + 1.4], ST);
  crenels(-3.6, D / 2 + 3.0, 3.6, D / 2 + 3.0, 9.5, WH, 1.4, [0.8, 0.8, 0.5]);
  box(3.4, 3.6, 0.3, BLUE, [0, 2.4, D / 2 + 3.0]);
  { const a = M(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 16, 1, false, 0, Math.PI), BLUE, [0, 4.2, D / 2 + 3.0]); a.rotation.set(Math.PI / 2, 0, Math.PI / 2); }
  box(3.0, 0.2, 1.4, WH2, [0, 6.6, D / 2 + 3.6], ST); for (let x = -1.4; x <= 1.41; x += 0.35) box(0.06, 0.8, 0.06, 0x2a2a2e, [x, 7.1, D / 2 + 4.2], { metal: 0.6 });
  win([0, 7.6, D / 2 + 3.06], 0, 1.0, 1.4, BLUE, true);
  for (const sx of [-1, 1]) lamp([sx * 2.2, 3.6, D / 2 + 3.25]);
  // an anchor by the gate and coils of rope
  { const ax = 5.5, az = D / 2 + 4; box(0.3, 3, 0.3, 0x2a2a2e, [ax, 1.9, az], { metal: 0.6 }); box(1.6, 0.25, 0.3, 0x2a2a2e, [ax, 3.2, az], { metal: 0.6 }); const t = M(new THREE.TorusGeometry(1.1, 0.14, 6, 14, Math.PI), 0x2a2a2e, [ax, 1.2, az], { metal: 0.6 }); t.rotation.z = Math.PI; }
  for (const x of [-5.5, -6.6]) M(new THREE.TorusGeometry(0.4, 0.14, 6, 12), 0xb8a070, [x, 0.95, D / 2 + 4], undefined, [Math.PI / 2, 0, 0]);
  return finish(g, W + 8, D + 9);
}

// Reedhall, Mirewatch: a long timber hall raised on stilts above the fen, under a deep reed thatch.
function reedHall() {
  const { g, M, box, cyl, cloth, lamp, win } = kit();
  const WOOD = 0x4a3a26, DK = 0x2e2418, REED = 0x8a7a48, MOSS = 0x4a6a2a, W = 20, D = 16, LIFT = 2.4, H = 4.6;
  // stilts and a deck all round
  for (let x = -W / 2 - 2; x <= W / 2 + 2.01; x += 3) for (let z = -D / 2 - 2; z <= D / 2 + 2.01; z += 3) cyl(0.22, 0.28, LIFT + 1.6, DK, [x, LIFT / 2 - 0.6, z], undefined, 6);
  box(W + 5, 0.3, D + 5, WOOD, [0, LIFT + 0.15, 0]);
  for (let x = -W / 2 - 2.4; x <= W / 2 + 2.41; x += 1.2) box(0.1, 0.9, 0.1, DK, [x, LIFT + 0.75, D / 2 + 2.4]);
  box(W + 5, 0.1, 0.1, DK, [0, LIFT + 1.15, D / 2 + 2.4]);
  // walls of timber and woven reed panels
  box(W, H, D, 0x6a5a3a, [0, LIFT + H / 2 + 0.3, 0]);
  for (let x = -W / 2; x <= W / 2 + 0.01; x += 2.5) for (const z of [-1, 1]) box(0.3, H, 0.3, DK, [x, LIFT + H / 2 + 0.3, z * (D / 2 + 0.05)]);
  for (const y of [LIFT + 1.4, LIFT + 2.8]) box(W + 0.1, 0.12, D + 0.1, REED, [0, y, 0]);
  // the great steep thatch, nearly down to the deck, with crossed carved gable horns
  const roof = new THREE.Shape(); roof.moveTo(-W / 2 - 2.2, 0); roof.lineTo(0, 8.5); roof.lineTo(W / 2 + 2.2, 0); roof.lineTo(-W / 2 - 2.2, 0);
  const rf = M(new THREE.ExtrudeGeometry(roof, { depth: D + 2.4, bevelEnabled: false }).translate(0, 0, -(D + 2.4) / 2), REED, [0, LIFT + H - 0.6, 0], { kind: 'roof', rough: 1 });
  rf.rotation.y = Math.PI / 2; rf.scale.set(D / W * 1.1, 1, W / D * 0.95);
  for (const z of [-1, 1]) for (const s of [-1, 1]) box(0.3, 4, 0.3, DK, [s * 0.9, LIFT + H + 8.2, z * (D / 2 + 1.3)], undefined, [0, 0, s * 0.5]);
  // moss hanging from the eaves, green lanterns on poles round the deck
  for (let i = 0; i < 14; i++) { const x = -W / 2 + (i + 0.5) * (W / 14); cloth(0.6, 1.2 + (i % 3) * 0.5, MOSS, [x, LIFT + H - 0.2 - (i % 3) * 0.25, D / 2 + 1.25]); }
  for (const [x, z] of [[-W / 2 - 2, D / 2 + 2], [W / 2 + 2, D / 2 + 2], [-W / 2 - 2, -D / 2 - 2], [W / 2 + 2, -D / 2 - 2]]) { cyl(0.08, 0.08, 3.2, DK, [x, LIFT + 1.9, z], undefined, 5); const l = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb8f0a0, emissive: 0x7ad080, emissiveIntensity: 1.4 })); l.position.set(x, LIFT + 3.6, z); g.add(l); }
  for (const sx of [-1, 1]) { win([sx * 5.5, LIFT + 2.6, D / 2 + 0.06], 0, 1.2, 1.0, DK); win([sx * (W / 2 + 0.06), LIFT + 2.6, 0], sx * Math.PI / 2, 1.2, 1.0, DK); cloth(1.2, 3.0, 0x3a5a2a, [sx * 2.4, LIFT + 2.6, D / 2 + 0.09]); }
  // big double doors and a wide plank ramp down to the boardwalk
  box(3.0, 3.4, 0.2, DK, [0, LIFT + 2.0, D / 2 + 0.1]); box(0.1, 3.4, 0.24, 0x1a140e, [0, LIFT + 2.0, D / 2 + 0.12]);
  const ramp = box(3.2, 0.2, 5.4, WOOD, [0, LIFT / 2 + 0.1, D / 2 + 5.0]); ramp.rotation.x = Math.atan2(LIFT, 5.2);
  for (const sx of [-1, 1]) lamp([sx * 2.0, LIFT + 3.0, D / 2 + 0.4]);
  // a bell under its own little roof on the deck
  box(0.2, 3.4, 0.2, DK, [W / 2 + 1.2, LIFT + 2, D / 2 - 1]); box(0.2, 3.4, 0.2, DK, [W / 2 + 1.2, LIFT + 2, D / 2 - 3]); box(0.3, 0.2, 2.6, DK, [W / 2 + 1.2, LIFT + 3.7, D / 2 - 2]);
  M(new THREE.CylinderGeometry(0.25, 0.55, 0.8, 10), 0x6a5a3a, [W / 2 + 1.2, LIFT + 3.1, D / 2 - 2], { metal: 0.6, rough: 0.4 });
  return finish(g, W + 6, D + 10);
}

// Sunspire Palace, Dustwell: sandstone walls round a court, a great tiled dome and two slender watch spires.
function sandPalace() {
  const { g, M, box, cyl, cloth, lamp, win, crenels } = kit();
  const SAND = 0xd0a878, SAND2 = 0xb88e60, SAND3 = 0x9a7450, TILE = 0x2a8a8a, GOLDEN = 0xc8a040, W = 26, D = 20, H = 7;
  box(W + 1.2, 1.0, D + 1.2, SAND3, [0, 0.3, 0], ST);
  box(W, H, D, SAND, [0, H / 2 + 0.6, 0], { kind: 'stone', rough: 0.95 });
  box(W + 0.4, 0.3, D + 0.4, SAND2, [0, H + 0.6, 0], ST);
  // stepped battlements
  for (const [ax, az, bx, bz] of [[-W / 2, D / 2, W / 2, D / 2], [-W / 2, -D / 2, W / 2, -D / 2], [-W / 2, -D / 2, -W / 2, D / 2], [W / 2, -D / 2, W / 2, D / 2]]) crenels(ax, az, bx, bz, H + 1.2, SAND, 1.5, [0.8, 1.0, 0.5]);
  // a tiled band round the walls
  box(W + 0.1, 0.5, D + 0.1, TILE, [0, H - 0.6, 0], { rough: 0.4 });
  // the great dome on its drum, with a gold finial
  cyl(6, 6, 3, SAND2, [0, H + 2.0, -1], ST, 24);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; win([Math.sin(a) * 6.05, H + 2.0, -1 + Math.cos(a) * 6.05], a, 0.6, 1.4, SAND3, true); }
  M(new THREE.SphereGeometry(6.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), TILE, [0, H + 3.5, -1], { rough: 0.35 }).scale.set(1, 1.15, 1);
  cyl(0.25, 0.4, 1.4, GOLDEN, [0, H + 11.3, -1], { metal: 0.8, rough: 0.3 }, 8); M(new THREE.SphereGeometry(0.45, 10, 8), GOLDEN, [0, H + 12.3, -1], { metal: 0.8, rough: 0.3 });
  // two watch spires at the back corners
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 1.2), z = -D / 2 + 1.2;
    cyl(1.5, 1.8, 20, SAND, [x, 10, z], { kind: 'stone', rough: 0.95 }, 12);
    for (const y of [7, 14]) cyl(2.2, 2.2, 0.4, SAND2, [x, y, z], ST, 12);
    cyl(1.7, 1.7, 0.5, TILE, [x, 18, z], { rough: 0.4 }, 12);
    M(new THREE.SphereGeometry(1.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), TILE, [x, 20.1, z], { rough: 0.35 }).scale.set(1, 1.5, 1);
    M(new THREE.ConeGeometry(0.2, 1.4, 6), GOLDEN, [x, 23.4, z], { metal: 0.8, rough: 0.3 });
    lamp([x, 18.9, z + 1.75], 0.4);
  }
  // pointed arch windows and striped awnings along the front
  for (const sx of [-1, 1]) {
    for (const x of [5, 9.5]) { win([sx * x, 4.6, D / 2 + 0.04], 0, 1.0, 2.0, SAND3, true); box(2.2, 0.08, 1.2, sx < 0 ? 0xc8623a : 0xe8dcc0, [sx * x, 6.3, D / 2 + 0.6], { rough: 0.9 }, [0.35, 0, 0]); }
    for (const z of [-5, 0, 5]) win([sx * (W / 2 + 0.04), 4.6, z], sx * Math.PI / 2, 1.0, 2.0, SAND3, true);
    cloth(1.4, 4.8, 0xc8623a, [sx * 3.0, 4.9, D / 2 + 3.27]); cloth(1.4, 0.4, GOLDEN, [sx * 3.0, 2.7, D / 2 + 3.28]);
    // big clay jars and a date palm in a pot by the gate
    for (const dz of [0, 1.1]) M(new THREE.SphereGeometry(0.55, 10, 8), 0xa8623a, [sx * 5.6, 1.2, D / 2 + 3.8 + dz], { rough: 0.9 }).scale.set(1, 1.3, 1);
    cyl(0.7, 0.55, 0.9, 0xa8623a, [sx * 7.6, 1.2, D / 2 + 4], undefined, 10); cyl(0.18, 0.26, 5.2, 0x7a5a36, [sx * 7.6, 4.2, D / 2 + 4], undefined, 7);
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, fr = M(new THREE.ConeGeometry(0.5, 3.4, 4), 0x4a7a2a, [sx * 7.6 + Math.sin(a) * 1.3, 6.6, D / 2 + 4 + Math.cos(a) * 1.3]); fr.rotation.set(Math.cos(a) * 1.25, 0, -Math.sin(a) * 1.25); fr.scale.set(1, 1, 0.15); }
  }
  // the gate: a tall pointed arch framed in tiles, with carved wooden doors
  box(8.4, 10, 3.4, SAND, [0, 5.6, D / 2 + 1.6], { kind: 'stone', rough: 0.95 }); crenels(-4, D / 2 + 3.3, 4, D / 2 + 3.3, 11.2, SAND, 1.4, [0.8, 1.0, 0.5]);
  box(5.2, 7.4, 0.2, TILE, [0, 4.4, D / 2 + 3.32], { rough: 0.4 });
  box(3.6, 4.8, 0.3, 0x5a3a22, [0, 3.0, D / 2 + 3.4]);
  for (const s of [-1, 1]) box(2.2, 0.3, 0.3, 0x5a3a22, [s * 0.8, 6.0, D / 2 + 3.4], undefined, [0, 0, s * 0.75]);
  for (const y of [1.6, 3.0, 4.4]) for (const x of [-1.2, -0.4, 0.4, 1.2]) M(new THREE.SphereGeometry(0.07, 6, 4), GOLDEN, [x, y, D / 2 + 3.58], { metal: 0.8, rough: 0.3 });
  for (const sx of [-1, 1]) lamp([sx * 2.3, 4.0, D / 2 + 3.5], 0.34);
  box(6, 0.4, 2.6, SAND3, [0, 0.8, D / 2 + 4.8], ST);
  return finish(g, W + 7, D + 7);
}

export const CASTLES = { hold, sea: seaTower, reed: reedHall, sand: sandPalace };
