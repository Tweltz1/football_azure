// The print on Showdown champion gear, drawn as one SVG made only of outlines (no fonts, no text), so what the
// buyer sees on the page is exactly the file Printful prints. Used by _worker.js (GET /api/gear/art/<code>.svg).
import FONT from './gear-font.mjs';

export const DESIGNS = {
  champ: { name: 'Champion', line: 'League champion' },
  last: { name: 'Last place', line: 'Last place' },
};
// Two ink sets: 'light' ink goes on dark goods, 'dark' ink on light goods.
const INK = {
  champ: { light: ['#f6ecd6', '#f2b233'], dark: ['#1b2440', '#c2820c'] },
  last: { light: ['#f6ecd6', '#e8623a'], dark: ['#1b2440', '#c4441d'] },
};
const W = 1650; // the art's own width; height depends on the name

const n1 = (v) => Math.round(v * 10) / 10;
function move(d, f) {
  return d.replace(/([MLQC])([^MLQCZ]*)/g, (_, c, nums) => {
    const a = nums.trim().split(/[\s,]+/).map(Number), out = [];
    for (let i = 0; i < a.length; i += 2) out.push(...f(a[i], a[i + 1]).map(n1));
    return c + out.join(' ');
  });
}
function measure(font, text, track = 0) {
  let w = 0;
  const at = [...text].map((ch, i, all) => {
    const g = font.g[ch] || font.g[' '];
    const x = w + (i ? font.k[all[i - 1] + ch] || 0 : 0);
    w = x + g[0] + track;
    return { ch, x, adv: g[0], d: g[1] };
  });
  return { w: w - track, at };
}
/** Text on a straight line, centered on cx with its baseline at y. */
function straight(font, text, size, cx, y, track = 0) {
  const m = measure(font, text, track), k = size / 1000, x0 = cx - (m.w * k) / 2;
  return m.at.map((g) => move(g.d, (x, py) => [x0 + (g.x + x) * k, y - py * k])).join('');
}
/** Text on a circle of radius r whose top is at (cx, y). */
function arched(font, text, size, cx, y, r, track = 0) {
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
function cup(cx, cy, k, deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return CUP.map((d) => move(d, (x, y) => [cx + (x * c - y * s) * k, cy + (x * s + y * c) * k])).join('');
}
const box = (x, y, w, h) => `M${n1(x)} ${n1(y)}L${n1(x + w)} ${n1(y)}L${n1(x + w)} ${n1(y + h)}L${n1(x)} ${n1(y + h)}Z`;

/**
 * @param {{design: 'champ'|'last', name: string, league: string, year: string, ink: 'light'|'dark'}} o  already checked text
 * @param {{w: number, h: number, top: number, wide: number}} area  print area in px, gap above the art, art width
 */
export function gearSvg(o, area) {
  const [main, accent] = INK[o.design][o.ink], { slab, cond } = FONT;
  const lines = splitName(o.name.toUpperCase()), cx = W / 2;
  const widest = Math.max(...lines.map((l) => measure(slab, l, 12).w));
  // A flatter arch for long names; the letters are as big as fits, but short names don't become giant.
  const size = Math.min(lines.length > 1 ? 330 : 400, (W * 0.985 * 1000) / widest), r = 2300;
  const cap = (slab.cap * size) / 1000, step = cap * 1.27;
  let a = '', b = '';
  lines.forEach((l, i) => { a += arched(slab, l, size, cx, cap + i * step, r - i * step, 12); });
  const lastW = (measure(slab, lines[lines.length - 1], 12).w * size) / 1000;
  const under = cap + (lines.length - 1) * step; // baseline at the middle of the arch, its highest point
  // The cup sits under the arch with the year either side of it, clear of where the last line's ends come down.
  const drop = r - Math.sqrt(Math.max(0, r * r - (lastW / 2) ** 2));
  const mid = under + 95 + 230 + Math.min(40, drop * 0.2);
  b += o.design === 'last' ? cup(cx + 6, mid + 40, 0.82, 104) : cup(cx, mid, 1, 0);
  const yy = mid + 85 + Math.max(0, drop - 150) * 0.35, yearSize = 300, gap = 250;
  const half = (t) => (measure(slab, t).w * yearSize) / 1000 / 2;
  const [y1, y2] = [o.year.slice(0, 2), o.year.slice(2)];
  a += straight(slab, y1, yearSize, cx - gap - half(y1), yy) + straight(slab, y2, yearSize, cx + gap + half(y2), yy);
  // What they are, in the condensed face, across the width.
  const words = DESIGNS[o.design].line.toUpperCase(), track = 40;
  const lw = measure(cond, words, track).w, ls = Math.min(300, (1330 * 1000) / lw);
  let y = mid + 230 + 80 + (cond.cap * ls) / 1000;
  a += straight(cond, words, ls, cx, y, track);
  if (o.league) {
    const t = o.league.toUpperCase(), m = measure(cond, t, 60).w, s = Math.min(118, (1250 * 1000) / m);
    y += 78; b += box(cx - 665, y, 1330, 14); y += 14 + 62 + (cond.cap * s) / 1000;
    a += straight(cond, t, s, cx, y, 60);
  }
  const k = area.wide / W;
  const place = (d) => move(d, (x, py) => [(area.w - area.wide) / 2 + x * k, area.top + py * k]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${area.w}" height="${area.h}" viewBox="0 0 ${area.w} ${area.h}"><path fill="${main}" d="${place(a)}"/><path fill="${accent}" d="${place(b)}"/></svg>`;
}
