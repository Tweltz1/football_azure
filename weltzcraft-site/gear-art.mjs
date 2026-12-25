// The print on Showdown champion gear, drawn only with outlines (no fonts, no text): the classic look is here, the others in gear-looks.mjs. The page shows it as an SVG and
// Printful prints the very same outlines from a PDF (it doesn't take SVG). Used by _worker.js, /api/gear/art/<code>.svg|pdf.
import FONT from './gear-font.mjs';
import { arched, box, cup, measure, move, n1, splitName, straight } from './gear-draw.mjs';
import { LOOKS } from './gear-looks.mjs';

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

/**
 * @param {{design: 'champ'|'last', name: string, league: string, year: string, kind?: 'playoff'|'regular', ink: 'light'|'dark'}} o  already checked text
 * @param {{w: number, h: number, top: number, wide: number}} area  print area in px, gap above the art, art width
 */
function classic(o, area) {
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
  // A playoff league's champion gets it on two lines, both the full width.
  const words = o.design === 'champ' && o.kind === 'playoff' ? ['PLAYOFF LEAGUE', 'CHAMPION'] : [DESIGNS[o.design].line.toUpperCase()], track = 40;
  let y = mid + 230 + 24;
  for (const t of words) {
    const ls = Math.min(words.length > 1 ? 420 : 300, (1330 * 1000) / measure(cond, t, track).w);
    y += 56 + (cond.cap * ls) / 1000;
    a += straight(cond, t, ls, cx, y, track);
  }
  if (o.league) {
    const t = o.league.toUpperCase(), m = measure(cond, t, 60).w, s = Math.min(118, (1250 * 1000) / m);
    y += 78; b += box(cx - 665, y, 1330, 14); y += 14 + 62 + (cond.cap * s) / 1000;
    a += straight(cond, t, s, cx, y, 60);
  }
  const k = area.wide / W;
  const place = (d) => move(d, (x, py) => [(area.w - area.wide) / 2 + x * k, area.top + py * k]);
  return [[main, place(a)], [accent, place(b)]];
}

/** The layers of one side: [[color, outline, line width or nothing], ...]. */
function gearPaths(o, area, side) {
  const look = LOOKS[o.look];
  if (!look || !look.front) return classic(o, area);
  const [main, accent] = INK[o.design][o.ink];
  const layers = look[side]({ ...o, main, accent }, area);
  // Accents on the top line reach higher, and a long name can have a lot under it: move down and shrink the whole side
  // rather than run off the print area.
  const ys = layers.flatMap(([, d]) => d.match(/-?[\d.]+/g).filter((_, i) => i % 2).map(Number));
  const down = Math.max(area.drop || 0, 30 - Math.min(...ys)), k = Math.min(1, (area.h - 40) / (Math.max(...ys) + down));
  return k === 1 && !down ? layers : layers.map(([c, d, sw]) => [c, move(d, (x, y) => [area.w / 2 + (x - area.w / 2) * k, (y + down) * k]), sw && n1(sw * k)]);
}

export function gearSvg(o, area, side = 'front') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${area.w}" height="${area.h}" viewBox="0 0 ${area.w} ${area.h}">${gearPaths(o, area, side).map(([c, d, sw]) => `<path fill="${c}"${sw ? ` stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"` : ''} d="${d}"/>`).join('')}</svg>`;
}

/**
 * The same picture as a one-page PDF with nothing behind it. The page is made big on purpose (2 points per print-area
 * pixel): Printful reads a PDF at 72 dots per inch and then fits it to the print area, so this lands at 300 dpi.
 */
export function gearPdf(o, area, side = 'front') {
  const n2 = (v) => String(Math.round(v * 100) / 100);
  const ops = gearPaths(o, area, side).map(([c, d, sw]) => {
    let x = 0, y = 0;
    const rgb = [1, 3, 5].map((i) => n2(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
    return rgb + ' rg ' + (sw ? `${rgb} RG ${sw} w 1 j ` : '') + d.replace(/([MLQCZ])([^MLQCZ]*)/g, (_, op, nums) => {
      if (op === 'Z') return 'h ';
      let a = nums.trim().split(' ').map(Number);
      // PDF has no quadratic curves: the same curve written as a cubic.
      if (op === 'Q') a = [x + (2 * (a[0] - x)) / 3, y + (2 * (a[1] - y)) / 3, a[2] + (2 * (a[0] - a[2])) / 3, a[3] + (2 * (a[1] - a[3])) / 3, a[2], a[3]];
      [x, y] = a.slice(-2);
      return a.map(n2).join(' ') + { M: ' m ', L: ' l ', Q: ' c ', C: ' c ' }[op];
    }) + (sw ? 'B\n' : 'f\n');
  }).join('');
  const k = 2, w = area.w * k, h = area.h * k;
  const page = `${k} 0 0 ${-k} 0 ${n2(h)} cm\n${ops}`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(w)} ${n2(h)}] /Contents 4 0 R /Resources << >> /Group << /Type /Group /S /Transparency /CS /DeviceRGB >> >>`,
    `<< /Length ${page.length} >>\nstream\n${page}\nendstream`];
  let out = '%PDF-1.4\n';
  const at = objs.map((b, i) => { const p = out.length; out += `${i + 1} 0 obj\n${b}\nendobj\n`; return p; });
  const xref = out.length;
  return `${out}xref\n0 5\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
}
