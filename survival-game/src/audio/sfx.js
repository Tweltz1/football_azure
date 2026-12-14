// Hearthreach sound effects, made from code. Each takes (ctx, dest, t, opts).
import { noise, INSTR, freq } from './synth.js';

const R = (a, b) => a + Math.random() * (b - a);
function g(ctx, dest, v) { const x = ctx.createGain(); x.gain.value = v; x.connect(dest); return x; }
function burst(ctx, dest, t, { dur = 0.1, type = 'bandpass', f = 1000, q = 1, v = 0.5, a = 0.002, f2 }) {
  const n = noise(ctx, t, dur + 0.05); const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(fl).connect(e).connect(dest);
}
function tone(ctx, dest, t, { f, f2, dur = 0.2, type = 'sine', v = 0.4, a = 0.005, curve = 'exp' }) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) (curve === 'lin' ? o.frequency.linearRampToValueAtTime(f2, t + dur) : o.frequency.exponentialRampToValueAtTime(f2, t + dur));
  const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(e).connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
}
// A voice-like sound: source through two formant filters, with pitch and vowel curves.
function voice(ctx, dest, t, { pts, dur, type = 'sawtooth', formants = [[700, 1100]], v = 0.4, vib = 0, vibRate = 6, breath = 0, a = 0.03 }) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(pts[0][1], t); for (const [tt, f] of pts.slice(1)) o.frequency.linearRampToValueAtTime(f, t + tt * dur);
  if (vib) { const l = ctx.createOscillator(); l.frequency.value = vibRate; const lg = ctx.createGain(); lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  const sum = ctx.createGain();
  const fa = ctx.createBiquadFilter(), fb = ctx.createBiquadFilter(); fa.type = fb.type = 'bandpass'; fa.Q.value = 5; fb.Q.value = 7;
  fa.frequency.setValueAtTime(formants[0][0], t); fb.frequency.setValueAtTime(formants[0][1], t);
  formants.slice(1).forEach(([x, y], i) => { const tt = t + dur * (i + 1) / (formants.length - 1); fa.frequency.linearRampToValueAtTime(x, tt); fb.frequency.linearRampToValueAtTime(y, tt); });
  o.connect(fa).connect(sum); o.connect(fb).connect(sum);
  const lp = ctx.createBiquadFilter(); lp.frequency.value = 5000; const dry = ctx.createGain(); dry.gain.value = 0.08; o.connect(lp).connect(dry).connect(sum);
  if (breath) { const n = noise(ctx, t, dur); const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = formants[0][1]; nb.Q.value = 1; const ng = ctx.createGain(); ng.gain.value = breath; n.connect(nb).connect(ng).connect(sum); }
  const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.setValueAtTime(v, t + dur * 0.75); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  sum.connect(e).connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function metal(ctx, dest, t, base, v, decay, ratios = [1, 2.41, 3.98, 5.6, 7.3]) {
  ratios.forEach((r, i) => tone(ctx, dest, t, { f: base * r * R(0.995, 1.005), dur: decay / (1 + i * 0.6), v: v / (1 + i * 0.8), a: 0.001 }));
}

export const SFX = {
  // ---- skills ----
  chop(ctx, d, t) { burst(ctx, d, t, { dur: 0.09, f: R(700, 900), q: 1.5, v: 0.8 }); tone(ctx, d, t, { f: R(180, 220), f2: 90, dur: 0.16, type: 'triangle', v: 0.6 }); burst(ctx, d, t + 0.01, { dur: 0.05, type: 'highpass', f: 3000, v: 0.25 }); },
  treefall(ctx, d, t) { for (let i = 0; i < 6; i++) burst(ctx, d, t + i * 0.07 + R(0, 0.03), { dur: 0.12, f: R(1500, 3000), q: 3, v: 0.25 }); burst(ctx, d, t + 0.55, { dur: 0.9, type: 'lowpass', f: 400, v: 0.9, a: 0.01 }); tone(ctx, d, t + 0.55, { f: 70, f2: 40, dur: 0.6, v: 0.7 }); },
  mine(ctx, d, t) { burst(ctx, d, t, { dur: 0.04, type: 'highpass', f: 2500, v: 0.6 }); metal(ctx, d, t, R(1400, 1700), 0.35, 0.35); burst(ctx, d, t + 0.02, { dur: 0.15, f: 500, q: 0.7, v: 0.3 }); },
  rockbreak(ctx, d, t) { for (let i = 0; i < 5; i++) burst(ctx, d, t + i * 0.04, { dur: 0.15, f: R(300, 900), q: 1, v: 0.4 }); tone(ctx, d, t, { f: 90, f2: 50, dur: 0.3, v: 0.4 }); },
  cast(ctx, d, t) { burst(ctx, d, t, { dur: 0.35, f: 600, f2: 2500, q: 2, v: 0.4, a: 0.05 }); burst(ctx, d, t + 0.42, { dur: 0.3, type: 'lowpass', f: 1800, f2: 300, v: 0.5 }); },
  splash(ctx, d, t) { burst(ctx, d, t, { dur: 0.35, type: 'lowpass', f: 2500, f2: 400, v: 0.6 }); for (let i = 0; i < 6; i++) tone(ctx, d, t + R(0.05, 0.3), { f: R(900, 1800), f2: R(1800, 3000), dur: 0.05, v: 0.06 }); },
  bite(ctx, d, t) { for (let i = 0; i < 3; i++) tone(ctx, d, t + i * 0.09, { f: R(1100, 1500), f2: 2400, dur: 0.05, v: 0.1 }); SFX.splash(ctx, d, t + 0.1); },
  reel(ctx, d, t) { for (let i = 0; i < 10; i++) burst(ctx, d, t + i * 0.035, { dur: 0.02, f: 3500, q: 4, v: 0.18 }); },
  cook(ctx, d, t) { // sizzle
    const n = noise(ctx, t, 1.1); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.18, t + 0.1); e.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    const am = ctx.createOscillator(); am.type = 'square'; am.frequency.value = 23; const amg = ctx.createGain(); amg.gain.value = 0.07; am.connect(amg).connect(e.gain); am.start(t); am.stop(t + 1.1);
    n.connect(hp).connect(e).connect(d); for (let i = 0; i < 8; i++) burst(ctx, d, t + R(0, 1), { dur: 0.02, type: 'highpass', f: 4000, v: R(0.1, 0.3) });
  },
  burn(ctx, d, t) { SFX.cook(ctx, d, t); tone(ctx, d, t + 0.4, { f: 220, f2: 110, dur: 0.4, type: 'triangle', v: 0.2 }); },
  // Furnace: a low roar of air with the hiss of hot metal.
  smelt(ctx, d, t) {
    burst(ctx, d, t, { dur: 1.0, type: 'lowpass', f: 260, f2: 520, v: 0.7, a: 0.25 });
    burst(ctx, d, t + 0.1, { dur: 0.8, f: 1200, f2: 700, q: 0.7, v: 0.18, a: 0.3 });
    burst(ctx, d, t + 0.75, { dur: 0.45, type: 'highpass', f: 5000, v: 0.12, a: 0.03 });
    for (let i = 0; i < 4; i++) tone(ctx, d, t + R(0.2, 0.9), { f: R(180, 260), f2: R(300, 420), dur: 0.06, v: 0.12 });
  },
  // Hammer on anvil: a strike, a lighter bounce, then a ring.
  smith(ctx, d, t) {
    burst(ctx, d, t, { dur: 0.03, type: 'highpass', f: 2000, v: 0.7 }); metal(ctx, d, t, R(880, 960), 0.4, 0.9, [1, 2.76, 5.4, 8.9]);
    metal(ctx, d, t + 0.16, R(900, 980), 0.15, 0.4, [1, 2.76, 5.4]); burst(ctx, d, t + 0.16, { dur: 0.02, type: 'highpass', f: 2500, v: 0.3 });
  },
  fire(ctx, d, t) { burst(ctx, d, t, { dur: 0.6, type: 'lowpass', f: 900, v: 0.3, a: 0.15 }); for (let i = 0; i < 10; i++) burst(ctx, d, t + R(0, 0.7), { dur: 0.015, type: 'highpass', f: 3000, v: R(0.1, 0.35) }); },
  // Whittling / handwork: short scrapes of a blade on wood.
  whittle(ctx, d, t) { for (let i = 0; i < 3; i++) burst(ctx, d, t + i * 0.13 + R(0, 0.03), { dur: 0.09, f: R(2400, 3400), f2: R(1500, 2000), q: 3, v: 0.22, a: 0.02 }); },
  // Spinning wheel: a soft whirr with the treadle knock.
  spin(ctx, d, t) { burst(ctx, d, t, { dur: 0.9, f: 300, q: 6, v: 0.25, a: 0.2 }); const o = tone(ctx, d, t, { f: 90, dur: 0.9, type: 'triangle', v: 0.06, a: 0.2 }); void o; burst(ctx, d, t + 0.45, { dur: 0.05, type: 'lowpass', f: 500, v: 0.3 }); },
  // Leather and cloth: a rough scrape.
  scrape(ctx, d, t) { burst(ctx, d, t, { dur: 0.35, f: 1100, f2: 700, q: 1.2, v: 0.25, a: 0.06 }); },
  // Fishing while you wait: a float bobbing and a soft ripple.
  ripple(ctx, d, t) { tone(ctx, d, t, { f: R(500, 700), f2: R(900, 1200), dur: 0.08, v: 0.1 }); burst(ctx, d, t + 0.02, { dur: 0.3, type: 'lowpass', f: 900, f2: 300, v: 0.15, a: 0.03 }); },
  // Tinderbox: flint strikes and a catching flame.
  strike(ctx, d, t) { for (let i = 0; i < 2; i++) { burst(ctx, d, t + i * 0.18, { dur: 0.03, type: 'highpass', f: 4000, v: 0.5 }); metal(ctx, d, t + i * 0.18, R(3500, 4200), 0.05, 0.08, [1, 1.7]); } burst(ctx, d, t + 0.4, { dur: 0.5, type: 'lowpass', f: 700, v: 0.3, a: 0.1 }); },
  crackle(ctx, d, t) { for (let i = 0; i < 6; i++) burst(ctx, d, t + R(0, 1.2), { dur: 0.015, type: 'highpass', f: R(2500, 4500), v: R(0.08, 0.25) }); burst(ctx, d, t, { dur: 1.2, type: 'lowpass', f: 400, v: 0.08, a: 0.3 }); },
  // Carriage: hoofbeats, wheels and a horse's snort.
  coach(ctx, d, t) {
    for (let i = 0; i < 8; i++) { const tt = t + i * 0.19 + (i % 2) * 0.05; burst(ctx, d, tt, { dur: 0.05, f: R(700, 900), q: 2, v: 0.35 }); tone(ctx, d, tt, { f: 240, f2: 160, dur: 0.05, type: 'triangle', v: 0.12 }); }
    burst(ctx, d, t, { dur: 1.7, type: 'lowpass', f: 180, v: 0.25, a: 0.3 });
    voice(ctx, d, t + 1.6, { pts: [[0, 300], [0.2, 520], [0.6, 480], [1, 260]], dur: 0.7, formants: [[800, 1600], [900, 1800], [600, 1200]], v: 0.3, vib: 30, vibRate: 14, breath: 0.4 });
  },
  // Mine cart on rails.
  cart(ctx, d, t) { for (let i = 0; i < 10; i++) { burst(ctx, d, t + i * 0.16, { dur: 0.04, f: 1800, q: 3, v: 0.25 }); metal(ctx, d, t + i * 0.16 + 0.02, R(1200, 1500), 0.04, 0.1, [1, 2.3]); } burst(ctx, d, t, { dur: 1.7, type: 'lowpass', f: 220, v: 0.3, a: 0.2 }); },
  // Errands: taking a job (a nod of a note) and getting paid (coins plus a little flourish).
  errand(ctx, d, t) { INSTR.harp(ctx, d, t, freq('d5'), 0.4, 0.5); INSTR.harp(ctx, d, t + 0.12, freq('a5'), 0.6, 0.5); },
  errandpaid(ctx, d, t) { SFX.coins(ctx, d, t); ['g5', 'b5', 'd6'].forEach((x, i) => INSTR.harp(ctx, d, t + 0.15 + i * 0.09, freq(x), 0.6, 0.5)); },
  craft(ctx, d, t) { burst(ctx, d, t, { dur: 0.06, f: 1800, q: 2, v: 0.3 }); burst(ctx, d, t + 0.12, { dur: 0.06, f: 2200, q: 2, v: 0.25 }); },
  dig(ctx, d, t) { burst(ctx, d, t, { dur: 0.18, type: 'lowpass', f: 900, v: 0.5, a: 0.02 }); },
  pickup(ctx, d, t) { tone(ctx, d, t, { f: 660, f2: 990, dur: 0.09, type: 'triangle', v: 0.2 }); },
  drop(ctx, d, t) { burst(ctx, d, t, { dur: 0.08, type: 'lowpass', f: 700, v: 0.4 }); },
  eat(ctx, d, t) { for (let i = 0; i < 3; i++) burst(ctx, d, t + i * 0.16, { dur: 0.07, f: R(1200, 2200), q: 1.5, v: 0.35 }); },
  // ---- combat ----
  swing(ctx, d, t) { burst(ctx, d, t, { dur: 0.18, f: 500, f2: 2200, q: 1.5, v: 0.35, a: 0.04 }); },
  hit(ctx, d, t) { tone(ctx, d, t, { f: 140, f2: 60, dur: 0.15, v: 0.7 }); burst(ctx, d, t, { dur: 0.08, f: 1200, q: 0.8, v: 0.6 }); },
  hitMetal(ctx, d, t) { SFX.hit(ctx, d, t); metal(ctx, d, t, R(1900, 2300), 0.2, 0.3); },
  block(ctx, d, t) { burst(ctx, d, t, { dur: 0.06, f: 600, q: 1, v: 0.5 }); tone(ctx, d, t, { f: 300, f2: 200, dur: 0.08, type: 'square', v: 0.08 }); },
  bow(ctx, d, t) { tone(ctx, d, t, { f: 160, f2: 120, dur: 0.18, type: 'triangle', v: 0.35 }); burst(ctx, d, t + 0.02, { dur: 0.22, f: 3000, f2: 1200, q: 3, v: 0.25 }); },
  arrowHit(ctx, d, t) { burst(ctx, d, t, { dur: 0.05, f: 1500, q: 2, v: 0.6 }); tone(ctx, d, t, { f: 260, f2: 200, dur: 0.12, type: 'triangle', v: 0.2 }); },
  spell(ctx, d, t, o = {}) {
    const base = { air: 900, water: 500, earth: 200, fire: 300, heal: 700 }[o.kind] || 700;
    for (let i = 0; i < 5; i++) tone(ctx, d, t + i * 0.035, { f: base * (1 + i * 0.25), f2: base * (2 + i * 0.5), dur: 0.35, type: 'sine', v: 0.09 });
    burst(ctx, d, t, { dur: 0.4, f: base * 2, f2: base * 6, q: 4, v: 0.25, a: 0.05 });
    if (o.kind === 'fire') SFX.fire(ctx, d, t + 0.1);
  },
  spellHit(ctx, d, t) { burst(ctx, d, t, { dur: 0.3, type: 'lowpass', f: 3000, f2: 300, v: 0.5 }); tone(ctx, d, t, { f: 400, f2: 100, dur: 0.3, type: 'triangle', v: 0.3 }); },
  hurt(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 220], [1, 160]], dur: 0.22, formants: [[600, 1000], [500, 900]], v: 0.35 }); },
  death(ctx, d, t) { [0, 0.25, 0.5].forEach((dt, i) => INSTR.horn(ctx, d, t + dt, freq(['a3', 'f3', 'd3'][i]), 0.4 + i * 0.4, 0.6)); },
  // ---- world ----
  step(ctx, d, t, o = {}) {
    const s = o.surface || 'grass';
    if (s === 'stone') burst(ctx, d, t, { dur: 0.05, f: R(1800, 2400), q: 1.5, v: 0.12 });
    else if (s === 'wood') { burst(ctx, d, t, { dur: 0.06, f: 500, q: 2, v: 0.15 }); tone(ctx, d, t, { f: 180, f2: 140, dur: 0.06, v: 0.1 }); }
    else if (s === 'snow') burst(ctx, d, t, { dur: 0.14, f: R(2500, 3500), q: 0.8, v: 0.08, a: 0.03 });
    else if (s === 'sand') burst(ctx, d, t, { dur: 0.1, type: 'highpass', f: 2500, v: 0.06, a: 0.02 });
    else if (s === 'water') burst(ctx, d, t, { dur: 0.15, type: 'lowpass', f: 1400, f2: 500, v: 0.15 });
    else burst(ctx, d, t, { dur: 0.08, f: R(900, 1400), q: 0.7, v: 0.09, a: 0.01 });
  },
  door(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 90], [0.5, 140], [1, 110]], dur: 0.5, type: 'sawtooth', formants: [[900, 2200], [1400, 2600]], v: 0.08 }); burst(ctx, d, t + 0.5, { dur: 0.1, type: 'lowpass', f: 400, v: 0.5 }); },
  chest(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 70], [1, 120]], dur: 0.35, formants: [[800, 1800], [1200, 2400]], v: 0.07 }); burst(ctx, d, t + 0.35, { dur: 0.08, f: 400, q: 1, v: 0.4 }); for (let i = 0; i < 3; i++) tone(ctx, d, t + 0.4 + i * 0.07, { f: 1800 + i * 500, dur: 0.15, type: 'triangle', v: 0.05 }); },
  coins(ctx, d, t) { for (let i = 0; i < 5; i++) metal(ctx, d, t + i * 0.05 + R(0, 0.02), R(2600, 3600), 0.08, 0.18, [1, 2.3, 3.1]); },
  click(ctx, d, t) { tone(ctx, d, t, { f: 1200, dur: 0.03, type: 'triangle', v: 0.12 }); },
  open(ctx, d, t) { tone(ctx, d, t, { f: 520, f2: 780, dur: 0.07, type: 'triangle', v: 0.12 }); },
  close(ctx, d, t) { tone(ctx, d, t, { f: 700, f2: 480, dur: 0.07, type: 'triangle', v: 0.1 }); },
  error(ctx, d, t) { tone(ctx, d, t, { f: 220, dur: 0.12, type: 'square', v: 0.06 }); tone(ctx, d, t + 0.13, { f: 180, dur: 0.15, type: 'square', v: 0.06 }); },
  teleport(ctx, d, t) { for (let i = 0; i < 12; i++) INSTR.bell(ctx, d, t + i * 0.05, 600 * Math.pow(2, i / 6), 0.1, 0.25); burst(ctx, d, t, { dur: 0.8, f: 400, f2: 4000, q: 2, v: 0.2, a: 0.2 }); },
  // ---- jingles (short musical stings) ----
  levelup(ctx, d, t) { const n = ['d5', 'f#5', 'a5', 'd6']; n.forEach((x, i) => { INSTR.harp(ctx, d, t + i * 0.11, freq(x), 0.5, 0.7); INSTR.flute(ctx, d, t + i * 0.11, freq(x), i === 3 ? 0.9 : 0.12, 0.45); }); INSTR.bell(ctx, d, t + 0.33, freq('a6'), 0.5, 0.5); },
  questdone(ctx, d, t) {
    const m = [['g5', 0, 0.2], ['b5', 0.2, 0.2], ['d6', 0.4, 0.2], ['g6', 0.6, 0.9]];
    for (const [x, at, du] of m) { INSTR.fiddle(ctx, d, t + at, freq(x), du, 0.6); INSTR.harp(ctx, d, t + at, freq(x) / 2, du, 0.6); }
    for (const x of ['g3', 'd4', 'b4']) INSTR.guitar(ctx, d, t + 0.6, freq(x), 1, 0.5);
  },
  discover(ctx, d, t) { ['a4', 'e5', 'a5', 'c#6'].forEach((x, i) => INSTR.harp(ctx, d, t + i * 0.18, freq(x), 1.2, 0.55)); INSTR.flute(ctx, d, t + 0.72, freq('e6'), 1.1, 0.35); },
  // ---- animals and monsters ----
  chicken(ctx, d, t) { for (let i = 0; i < 3; i++) voice(ctx, d, t + i * 0.13, { pts: [[0, R(520, 600)], [0.4, R(800, 900)], [1, 520]], dur: 0.09, type: 'square', formants: [[1400, 2600]], v: 0.25 }); voice(ctx, d, t + 0.42, { pts: [[0, 600], [0.3, 1050], [1, 760]], dur: 0.35, type: 'square', formants: [[1200, 2500], [1500, 2800]], v: 0.25 }); },
  cow(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 105], [0.2, 125], [0.8, 118], [1, 92]], dur: 1.3, formants: [[250, 600], [500, 900], [650, 1000], [350, 700]], v: 0.55, vib: 2, vibRate: 5, a: 0.15 }); },
  sheep(ctx, d, t) {
    // the "baa" wobble comes from a fast tremolo on the voice
    const tg = ctx.createGain(); tg.gain.value = 0.7; tg.connect(d);
    const l = ctx.createOscillator(); l.frequency.value = 22; const lg = ctx.createGain(); lg.gain.value = 0.3; l.connect(lg).connect(tg.gain); l.start(t); l.stop(t + 0.8);
    voice(ctx, tg, t, { pts: [[0, 330], [0.3, 360], [1, 300]], dur: 0.75, formants: [[500, 1500], [750, 1700], [700, 1500]], v: 0.45, a: 0.04 });
  },
  pig(ctx, d, t) { for (let i = 0; i < 2; i++) { voice(ctx, d, t + i * 0.22, { pts: [[0, 140], [1, 110]], dur: 0.16, formants: [[500, 1100]], v: 0.4, breath: 0.4 }); burst(ctx, d, t + i * 0.22, { dur: 0.15, f: 400, q: 3, v: 0.3 }); } },
  hare(ctx, d, t) { tone(ctx, d, t, { f: 2600, f2: 3200, dur: 0.06, v: 0.06 }); burst(ctx, d, t + 0.05, { dur: 0.15, f: 600, v: 0.12 }); },
  boar(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 95], [0.5, 120], [1, 80]], dur: 0.45, formants: [[400, 900], [550, 1100]], v: 0.5, breath: 0.6, vib: 15, vibRate: 30 }); },
  bird(ctx, d, t) { const n = 2 + Math.floor(R(0, 3)); for (let i = 0; i < n; i++) tone(ctx, d, t + i * R(0.09, 0.14), { f: R(3000, 3800), f2: R(4200, 5200), dur: 0.07, v: 0.08 }); },
  crow(ctx, d, t) { for (let i = 0; i < 2; i++) voice(ctx, d, t + i * 0.35, { pts: [[0, 600], [1, 500]], dur: 0.26, type: 'sawtooth', formants: [[1000, 1600], [900, 1500]], v: 0.25, breath: 0.6 }); },
  gull(ctx, d, t) { for (let i = 0; i < 3; i++) voice(ctx, d, t + i * 0.2, { pts: [[0, 900], [0.3, 1500], [1, 1100]], dur: 0.17, formants: [[1600, 2600], [1800, 3000]], v: 0.22 }); },
  owl(ctx, d, t) { for (const [dt, du] of [[0, 0.25], [0.45, 0.2], [0.75, 0.55]]) voice(ctx, d, t + dt, { pts: [[0, 390], [0.3, 410], [1, 370]], dur: du, type: 'sine', formants: [[400, 800]], v: 0.4, a: 0.05 }); },
  frog(ctx, d, t) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 38; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(600, t + 0.25); bp.Q.value = 4; const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.5, t + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(bp).connect(e).connect(d); o.start(t); o.stop(t + 0.32); },
  wolf(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 330], [0.25, 560], [0.7, 600], [1, 420]], dur: 2.2, type: 'triangle', formants: [[600, 1000], [400, 800], [350, 700]], v: 0.5, vib: 6, vibRate: 5.5, a: 0.3 }); },
  growl(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 70], [0.5, 85], [1, 65]], dur: 0.8, formants: [[350, 800], [500, 1000]], v: 0.5, breath: 0.8, vib: 12, vibRate: 25, a: 0.08 }); },
  crab(ctx, d, t) { for (let i = 0; i < 4; i++) burst(ctx, d, t + i * 0.06, { dur: 0.025, f: 2800, q: 5, v: 0.25 }); },
  troll(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 60], [0.4, 75], [1, 45]], dur: 1.1, formants: [[300, 700], [450, 900], [300, 600]], v: 0.65, breath: 0.7, vib: 8, vibRate: 18, a: 0.1 }); },
  golem(ctx, d, t) { for (let i = 0; i < 4; i++) burst(ctx, d, t + i * 0.08, { dur: 0.25, type: 'lowpass', f: 300, v: 0.5 }); tone(ctx, d, t, { f: 55, f2: 40, dur: 0.9, v: 0.6 }); },
  lurker(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 90], [1, 70]], dur: 0.9, formants: [[300, 600], [250, 500]], v: 0.4, breath: 1.2, vib: 20, vibRate: 12 }); SFX.splash(ctx, d, t + 0.3); },
  witch(ctx, d, t) { for (let i = 0; i < 4; i++) voice(ctx, d, t + i * 0.14, { pts: [[0, 700 - i * 40], [1, 560 - i * 40]], dur: 0.11, formants: [[900, 2400]], v: 0.25 }); },
  scorpion(ctx, d, t) { burst(ctx, d, t, { dur: 0.4, type: 'highpass', f: 4000, v: 0.2, a: 0.05 }); for (let i = 0; i < 6; i++) burst(ctx, d, t + i * 0.05, { dur: 0.02, f: 2400, q: 6, v: 0.2 }); },
  human(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 160], [1, 130]], dur: 0.3, formants: [[700, 1200], [500, 1000]], v: 0.35, breath: 0.3 }); },
  spider(ctx, d, t) { burst(ctx, d, t, { dur: 0.5, type: 'highpass', f: 5000, v: 0.25, a: 0.08 }); },
  bat(ctx, d, t) { for (let i = 0; i < 8; i++) burst(ctx, d, t + i * 0.045, { dur: 0.03, f: 800, q: 1, v: 0.2 }); tone(ctx, d, t + 0.1, { f: 6000, f2: 7000, dur: 0.05, v: 0.04 }); },
  slime(ctx, d, t) { tone(ctx, d, t, { f: 200, f2: 500, dur: 0.15, v: 0.3 }); burst(ctx, d, t, { dur: 0.25, type: 'lowpass', f: 900, f2: 300, v: 0.3 }); },
  seal(ctx, d, t) { for (let i = 0; i < 3; i++) voice(ctx, d, t + i * 0.22, { pts: [[0, 380], [1, 300]], dur: 0.14, formants: [[700, 1300]], v: 0.35, breath: 0.3 }); },
  deer(ctx, d, t) { voice(ctx, d, t, { pts: [[0, 700], [0.3, 900], [1, 600]], dur: 0.3, formants: [[1000, 2200], [900, 2000]], v: 0.25, breath: 0.4 }); },
  goat(ctx, d, t) {
    const tg = ctx.createGain(); tg.gain.value = 0.7; tg.connect(d);
    const l = ctx.createOscillator(); l.frequency.value = 28; const lg = ctx.createGain(); lg.gain.value = 0.35; l.connect(lg).connect(tg.gain); l.start(t); l.stop(t + 0.7);
    voice(ctx, tg, t, { pts: [[0, 420], [0.3, 470], [1, 380]], dur: 0.6, formants: [[600, 1700], [800, 1900], [700, 1600]], v: 0.4, a: 0.03 });
  },
  wisp(ctx, d, t) { for (let i = 0; i < 4; i++) INSTR.bell(ctx, d, t + i * 0.09, 1400 * Math.pow(2, (i % 3) / 5), 0.3, 0.25); },
  dragon(ctx, d, t) {
    voice(ctx, d, t, { pts: [[0, 55], [0.2, 95], [0.6, 80], [1, 40]], dur: 2.4, formants: [[300, 700], [600, 1100], [500, 900], [250, 500]], v: 0.8, breath: 1.5, vib: 10, vibRate: 22, a: 0.2 });
    burst(ctx, d, t, { dur: 2.2, type: 'lowpass', f: 600, f2: 200, v: 0.5, a: 0.3 });
  },
};

// Loudness trims so quiet handwork sounds sit level with the rest.
export const SFX_GAIN = { whittle: 3, spin: 2.6, scrape: 2.8, ripple: 2.4, crackle: 1.8, cart: 2.8, smelt: 1.6, strike: 1.3 };
