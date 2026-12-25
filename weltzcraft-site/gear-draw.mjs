// Drawing helpers for the champion gear prints: letters and shapes as plain outlines, never text. Used by gear-art.mjs and gear-looks.mjs.
import FONT from './gear-font.mjs';

export const n1 = (v) => Math.round(v * 10) / 10;
export function move(d, f) {
  return d.replace(/([MLQC])([^MLQCZ]*)/g, (_, c, nums) => {
    const a = nums.trim().split(/[\s,]+/).map(Number), out = [];
    for (let i = 0; i < a.length; i += 2) out.push(...f(a[i], a[i + 1]).map(n1));
    return c + out.join(' ');
  });
}
export function measure(font, text, track = 0) {
  let w = 0;
  const at = [...text].map((ch, i, all) => {
    const g = font.g[ch] || FONT.cond.g[ch] || font.g[' '];
    const x = w + (i ? font.k[all[i - 1] + ch] || 0 : 0);
    w = x + g[0] + track;
    return { ch, x, adv: g[0], d: g[1] };
  });
  return { w: w - track, at };
}
/** Text on a straight line with its baseline at y, centered on cx. */
export function straight(font, text, size, cx, y, track = 0) {
  const m = measure(font, text, track), k = size / 1000, x0 = cx - (m.w * k) / 2;
  return m.at.map((g) => move(g.d, (x, py) => [x0 + (g.x + x) * k, y - py * k])).join('');
}
/** Text on a circle of radius r whose top is at (cx, y). */
export function arched(font, text, size, cx, y, r, track = 0) {
  const m = measure(font, text, track), k = size / 1000;
  return m.at.map((g) => {
    const a = ((g.x + g.adv / 2 - m.w / 2) * k) / r, s = Math.sin(a), c = Math.cos(a);
    return move(g.d, (x, py) => { const dx = (x - g.adv / 2) * k, up = r + py * k; return [cx + dx * c + up * s, y + r + dx * s - up * c]; });
  }).join('');
}

/** One line, or two when a longer name splits well at a space. */
export function splitName(name) {
  if (name.length <= 11 || !name.includes(' ')) return [name];
  let best = null;
  for (let i = name.indexOf(' '); i > 0; i = name.indexOf(' ', i + 1)) {
    const l = [name.slice(0, i), name.slice(i + 1)], long = Math.max(l[0].length, l[1].length);
    if (!best || long < best.long) best = { l, long };
  }
  return best.l;
}

// A plain two-handled cup, 400 wide and 460 tall around (0, 0). Not any real league's trophy.
const CUP = [
  'M-130 -230L130 -230L130 -196L112 -196C112 -60 78 10 26 34L26 104L74 128L74 160L-74 160L-74 128L-26 104L-26 34C-78 10 -112 -60 -112 -196L-130 -196Z',
  'M-128 -168L-206 -168C-206 -66 -160 -14 -84 -4L-98 -42C-140 -56 -164 -86 -168 -132L-124 -132Z',
  'M128 -168L206 -168C206 -66 160 -14 84 -4L98 -42C140 -56 164 -86 168 -132L124 -132Z',
  'M-110 178L110 178L110 230L-110 230Z',
];
export function cup(cx, cy, k, deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return CUP.map((d) => move(d, (x, y) => [cx + (x * c - y * s) * k, cy + (x * s + y * c) * k])).join('');
}
export const box = (x, y, w, h) => `M${n1(x)} ${n1(y)}L${n1(x + w)} ${n1(y)}L${n1(x + w)} ${n1(y + h)}L${n1(x)} ${n1(y + h)}Z`;
