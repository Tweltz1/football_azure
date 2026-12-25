// The looks a champion shirt can have, next to the classic one in gear-art.mjs. Each side returns layers of outlines:
// [[color, outline, line width or nothing], ...]. `o` is the checked order plus its two ink colors (main, accent).
import FONT from './gear-font.mjs';
import { box, cup, measure, splitName, straight } from './gear-draw.mjs';

const capOf = (font, size) => (font.cap * size) / 1000;
const wide = (font, t, track = 0) => measure(font, t, track).w / 1000; // width at size 1
/** The biggest size, up to max, that keeps the text inside w. */
const fit = (font, t, w, max, track = 0) => Math.min(max, w / wide(font, t, track));
/** Like straight(), but starting at x instead of centered. */
const from = (font, t, size, x, y, track = 0) => straight(font, t, size, x + (wide(font, t, track) * size) / 2, y, track);
const upTo = (font, t, size, x, y, track = 0) => straight(font, t, size, x - (wide(font, t, track) * size) / 2, y, track);

/** What they won (or didn't), in words. */
export const title = (o) => (o.design === 'last' ? 'Last place' : o.kind === 'playoff' ? 'Playoff League Champion' : 'League Champion');

/** Breaks a name into lines that, each set as wide as the print, come out as close as possible to the height we want. */
function poster(font, name, w, gap, want, most) {
  const words = name.split(' '), spots = words.length - 1;
  let best = null;
  for (let bits = 0; bits < 1 << Math.min(spots, 8); bits++) {
    const lines = [words[0]];
    for (let i = 0; i < spots; i++) if (bits & (1 << i)) lines.push(words[i + 1]); else lines[lines.length - 1] += ' ' + words[i + 1];
    if (lines.length > 4) continue;
    const sizes = lines.map((l) => fit(font, l, w, 900));
    const h = sizes.reduce((t, s) => t + capOf(font, s) + gap, -gap);
    // Lines close in size look better than one giant word over a tiny one.
    const score = Math.abs(h - want) + (h > most ? 4000 : 0) + (Math.max(...sizes) / Math.min(...sizes) - 1) * 220;
    if (!best || score < best.score) best = { score, lines, sizes, h };
  }
  const k = Math.min(1, most / best.h);
  return { lines: best.lines, sizes: best.sizes.map((s) => s * k), h: best.h * k };
}

// ---- Big back: a small mark on the chest, the name across the whole back.
const big = {
  front(o, a) {
    const x = a.w * 0.79, y = 330, { cond } = FONT;
    const words = o.design === 'last' ? ['LAST PLACE'] : o.kind === 'playoff' ? ['PLAYOFF LEAGUE', 'CHAMPION'] : ['LEAGUE', 'CHAMPION'];
    let d = '', yy = y + 130;
    for (const t of words) { const s = fit(cond, t, 400, 130, 30); yy += 28 + capOf(cond, s); d += straight(cond, t, s, x, yy, 30); }
    return [[o.accent, cup(x, y, 0.42, o.design === 'last' ? 104 : 0)], [o.main, d]];
  },
  back(o, a) {
    const { tall, cond } = FONT, W = a.w - 120, cx = a.w / 2;
    const p = poster(tall, o.name.toUpperCase(), W, 60, 1150, 1650);
    let y = 60, d = '';
    p.lines.forEach((l, i) => { y += capOf(tall, p.sizes[i]); d += straight(tall, l, p.sizes[i], cx, y); y += 60; });
    const t = (title(o) + ' ' + o.year).toUpperCase(), s = fit(cond, t, W, 190, 30);
    y += 40 + capOf(cond, s);
    let e = straight(cond, t, s, cx, y, 30);
    if (o.design === 'last') { const f = 'Somebody had to do it', z = 120; y += 60 + capOf(cond, z); e += straight(cond, f, z, cx, y, 20); }
    else if (o.league) { const z = fit(cond, o.league.toUpperCase(), W, 120, 50); y += 60 + capOf(cond, z); e += straight(cond, o.league.toUpperCase(), z, cx, y, 50); }
    return [[o.main, d], [o.accent, e]];
  },
};

// ---- Tour: a band shirt. The name in blackletter, and the season's rounds down the back like tour dates.
export const ROUNDS = { playoff: ['Wild Card', 'Divisional', 'Conference', 'Final'], regular: ['Week 14', 'Week 15', 'Week 16', 'Week 17'] };
/** Blackletter is hard to read in capitals, so a shouted name is set in ordinary ones. */
const quiet = (t) => t.split(' ').map((w) => (w.length > 3 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w)).join(' ');
const tourName = (o) => (o.design === 'last' ? 'The Rebuilding Tour' : 'Championship Tour');
function blackName(o, W, cx, y, max) {
  const lines = splitName(quiet(o.name)), { black } = FONT;
  const size = Math.min(...lines.map((l) => fit(black, l, W, max, 14)));
  let d = '';
  for (const l of lines) { y += capOf(black, size); d += straight(black, l, size, cx, y, 14); y += size * 0.27; }
  return { d, y: y - size * 0.04 };
}
const tour = {
  front(o, a) {
    const cx = a.w / 2, { cond } = FONT, n = blackName(o, 1640, cx, 90, 620);
    const t = tourName(o).toUpperCase() + ' ' + o.year, s = fit(cond, t, 1300, 170, 40), y = n.y + 70 + capOf(cond, s);
    return [[o.main, n.d], [o.accent, straight(cond, t, s, cx, y, 40)]];
  },
  back(o, a) {
    const { cond } = FONT, L = 150, R = a.w - 150, cx = a.w / 2, n = blackName(o, 1300, cx, 40, 330);
    let d = n.d, e = '', y = n.y + 50;
    const head = title(o).toUpperCase() + ' ' + o.year, hs = fit(cond, head, R - L, 150, 30);
    y += capOf(cond, hs); e += straight(cond, head, hs, cx, y, 30); y += 130;
    const size = 200, has = o.scores.some(Boolean);
    const places = Math.max(...o.scores.map((s) => (s.split('.')[1] || '').length)), show = (v) => Number(v).toFixed(places);
    ROUNDS[o.kind].forEach((r, i) => {
      if (has && !o.scores[i]) return;
      y += capOf(cond, size);
      if (has) { d += from(cond, r.toUpperCase(), size, L, y, 20) + upTo(cond, show(o.scores[i]), size, R, y, 20); }
      else d += straight(cond, r.toUpperCase(), size, cx, y, 20);
      y += 78;
    });
    if (o.scores.filter(Boolean).length > 1) {
      const sum = o.scores.reduce((t, s) => t + Math.round(Number(s) * 100), 0) / 100;
      y += 10; e += box(L, y, R - L, 12); y += 90 + capOf(cond, size);
      e += from(cond, 'TOTAL', size, L, y, 20) + upTo(cond, show(sum), size, R, y, 20); y += 78;
    }
    const end = o.design === 'last' ? 'NO REFUNDS' : o.league.toUpperCase();
    if (end) { const s = fit(cond, end, R - L, 130, 50); y += 60 + capOf(cond, s); d += straight(cond, end, s, cx, y, 50); }
    return [[o.main, d], [o.accent, e]];
  },
};

// ---- One word: as big as the shirt allows, with the details set small under it.
const word = {
  front(o, a) {
    const { wide: f, cond } = FONT, W = Math.min(1720, a.w - 80), L = (a.w - W) / 2, R = L + W;
    let y = 60, d = '';
    for (const t of o.design === 'last' ? ['OO', 'PS'] : ['CHA', 'MPS']) { const s = fit(f, t, W, 1200); y += capOf(f, s); d += straight(f, t, s, a.w / 2, y); y += 60; }
    const n = o.name.toUpperCase(), s = fit(cond, n, W, 190, 20);
    y += 50 + capOf(cond, s);
    let e = from(cond, n, s, L, y, 20);
    const t = title(o).toUpperCase(), z = 112; y += 56 + capOf(cond, z);
    d += from(cond, t, z, L, y, 30) + upTo(cond, o.year, z, R, y, 30);
    return [[o.main, d], [o.accent, e]];
  },
};

// ---- Jersey: a name and a big two-color number on the back.
const digits = (t) => t.replace(/0/g, 'O'); // this font's zero has a dot in it, which no jersey does
const jersey = {
  front(o, a) {
    const { jersey: f } = FONT, cx = a.w / 2;
    const lines = o.design === 'last' ? ['PARTICIPANT'] : o.kind === 'playoff' ? ['PLAYOFF LEAGUE', 'CHAMPION'] : ['LEAGUE', 'CHAMPION'];
    const size = Math.min(...lines.map((l) => fit(f, l, 1350, 260, 30)));
    let y = 170, d = '';
    for (const l of lines) { y += capOf(f, size); d += straight(f, l, size, cx, y, 30); y += 75; }
    const s = 170; y += 20 + capOf(f, s);
    return [[o.main, d, 12], [o.accent, straight(f, digits(o.year), s, cx, y, 40), 8]];
  },
  back(o, a) {
    const { jersey: f } = FONT, cx = a.w / 2, lines = splitName(o.name.toUpperCase());
    const size = Math.min(...lines.map((l) => fit(f, l, 1640, 300, 30)));
    let y = 80, d = '';
    for (const l of lines) { y += capOf(f, size); d += straight(f, l, size, cx, y, 30); y += 70; }
    const ns = fit(f, digits(o.number), 1600, 1400, 40); y += 70 + capOf(f, ns);
    const n = straight(f, digits(o.number), ns, cx, y, 40);
    return [[o.main, d, 14], [o.accent, n, 96], [o.main, n, 26]];
  },
};

// ---- Funny line: one sentence, set large.
const line = {
  front(o, a) {
    const { wide: f, cond } = FONT, W = Math.min(1640, a.w - 160), L = (a.w - W) / 2;
    const lines = o.design === 'last' ? ['I drafted', 'this team', 'myself'] : ['Yes, I’m', 'still talking', 'about it'];
    const size = Math.min(...lines.map((l) => fit(f, l, W, 400)));
    let y = 60, d = '';
    lines.forEach((l) => { y += capOf(f, size); d += from(f, l, size, L, y); y += size * 0.42; });
    const n = o.name.toUpperCase(), s = fit(cond, n, W, 170, 20); y += 30 + capOf(cond, s);
    let e = from(cond, n, s, L, y, 20);
    const t = (title(o) + ' ' + o.year).toUpperCase(), z = fit(cond, t, W, 112, 30); y += 52 + capOf(cond, z);
    d += from(cond, t, z, L, y, 30);
    return [[o.main, d], [o.accent, e]];
  },
};

export const LOOKS = {
  classic: { name: 'Classic' },
  tour: { name: 'Tour tee', ...tour },
  big: { name: 'Big back', ...big },
  jersey: { name: 'Jersey', ...jersey },
  word: { name: 'One word', ...word },
  line: { name: 'Funny line', ...line },
};
