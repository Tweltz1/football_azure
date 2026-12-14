// Hearthreach instruments, all made from code (no recordings), so every sound is original
// and the game downloads nothing extra. Each instrument schedules one note on a Web Audio
// context (real or offline) at an exact time.

import { SAMPLE_MAP } from './samplemap.js';

const A4 = 440;
const NOTE = { c: -9, d: -7, e: -5, f: -4, g: -2, a: 0, b: 2 };

// 'f#5' / 'bb3' / 'C4' -> frequency in Hz.
export function freq(name) {
  const m = /^([a-gA-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error('Bad note ' + name);
  let semi = NOTE[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12;
  return A4 * Math.pow(2, semi / 12);
}
export const midiFreq = (n) => A4 * Math.pow(2, (n - 69) / 12);

// ---------- shared helpers ----------
const caches = new WeakMap();
function cache(ctx) { let c = caches.get(ctx); if (!c) { c = { pluck: new Map(), noise: null, ir: new Map() }; caches.set(ctx, c); } return c; }

export function noiseBuffer(ctx) {
  const c = cache(ctx);
  if (!c.noise) {
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let s = 12345; for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
    c.noise = b;
  }
  return c.noise;
}
export function noise(ctx, t, dur) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx); n.loop = true;
  n.start(t, Math.random() * 1.5); n.stop(t + dur + 0.05); return n;
}

// Room sound for the music (a soft hall) made from decaying noise.
export function reverbIR(ctx, seconds = 2.4, decay = 3) {
  const c = cache(ctx), key = seconds + ':' + decay;
  if (!c.ir.has(key)) {
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let s = 777 + ch * 99;
      for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const r = s / 0x3fffffff - 1; d[i] = r * Math.pow(1 - i / len, decay) * (i < 200 ? i / 200 : 1); }
    }
    c.ir.set(key, b);
  }
  return c.ir.get(key);
}

function env(g, t, { a = 0.01, peak = 1, d = 0.1, s = 0.7, dur = 0.5, r = 0.15 }) {
  const p = g.gain; p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(peak, t + a);
  p.setTargetAtTime(peak * s, t + a, d / 3);
  const end = Math.max(t + a + 0.01, t + dur);
  p.setTargetAtTime(0.0001, end, r / 4);
  return end + r * 1.5;
}

// Karplus-Strong plucked string, rendered once per pitch and reused.
function pluckBuffer(ctx, f, { decay = 0.996, bright = 0.5, seconds = 2.5 }) {
  const c = cache(ctx), key = `${Math.round(f * 10)}:${decay}:${bright}:${seconds}`;
  if (c.pluck.has(key)) return c.pluck.get(key);
  const sr = ctx.sampleRate, len = Math.floor(sr * seconds), b = ctx.createBuffer(1, len, sr), out = b.getChannelData(0);
  const N = Math.max(2, Math.round(sr / f)); const buf = new Float32Array(N);
  let s = Math.round(f * 1000) | 1;
  for (let i = 0; i < N; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; buf[i] = s / 0x3fffffff - 1; }
  // soften the initial burst (pick position / brightness)
  for (let k = 0; k < 3 - Math.round(bright * 2); k++) for (let i = 1; i < N; i++) buf[i] = 0.5 * (buf[i] + buf[i - 1]);
  let idx = 0, prev = 0, peak = 0;
  for (let i = 0; i < len; i++) {
    const cur = buf[idx];
    const v = decay * (bright * cur + (1 - bright) * 0.5 * (cur + prev));
    prev = cur; buf[idx] = v; out[i] = cur; idx = (idx + 1) % N;
    const a = Math.abs(cur); if (a > peak) peak = a;
  }
  const k = 0.9 / (peak || 1); for (let i = 0; i < len; i++) out[i] *= k;
  c.pluck.set(key, b);
  return b;
}

// ---------- instruments ----------
// Each: (ctx, dest, t, f, dur, vel, opts) -> end time.
export const INSTR = {
  // Steel-string folk guitar / lute.
  guitar(ctx, dest, t, f, dur, vel = 0.7, o = {}) {
    const src = ctx.createBufferSource(); src.buffer = pluckBuffer(ctx, f, { decay: o.decay ?? 0.995, bright: o.bright ?? 0.45, seconds: 2.2 });
    const g = ctx.createGain(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.tone ?? 3200;
    src.connect(lp).connect(g).connect(dest);
    g.gain.setValueAtTime(vel * 0.55, t); const end = t + Math.max(dur, 0.1) + (o.ring ?? 0.6);
    g.gain.setTargetAtTime(0.0001, end - 0.1, 0.08);
    src.start(t); src.stop(end + 0.3); return end;
  },
  // Harp: brighter, long ring.
  harp(ctx, dest, t, f, dur, vel = 0.7) {
    return INSTR.guitar(ctx, dest, t, f, dur, vel * 0.9, { decay: 0.998, bright: 0.7, tone: 5200, ring: 1.8 });
  },
  // Plucked bass (upright / low lute string).
  bass(ctx, dest, t, f, dur, vel = 0.7) {
    const src = ctx.createBufferSource(); src.buffer = pluckBuffer(ctx, f, { decay: 0.997, bright: 0.2, seconds: 2 });
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const og = ctx.createGain(); const end = env(og, t, { a: 0.008, peak: vel * 0.35, d: 0.3, s: 0.5, dur, r: 0.15 });
    const g = ctx.createGain(); g.gain.value = vel * 0.5; const lp = ctx.createBiquadFilter(); lp.frequency.value = 900;
    src.connect(lp).connect(g).connect(dest); o.connect(og).connect(dest);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.06);
    src.start(t); src.stop(end + 0.3); o.start(t); o.stop(end + 0.1); return end;
  },
  // Fiddle: bowed sawtooth with body resonances and delayed vibrato.
  fiddle(ctx, dest, t, f, dur, vel = 0.7, o = {}) {
    const g = ctx.createGain(); const out = ctx.createGain(); out.gain.value = vel * 0.17;
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = f;
    const osc2 = ctx.createOscillator(); osc2.type = 'sawtooth'; osc2.frequency.value = f * 1.003;
    const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(dur > 0.45 ? f * 0.007 : 0, t + Math.min(0.35, dur * 0.6));
    vib.connect(vg); vg.connect(osc.frequency); vg.connect(osc2.frequency);
    if (o.slide) { osc.frequency.setValueAtTime(f * 0.94, t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.07); }
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.5;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
    const b1 = ctx.createBiquadFilter(); b1.type = 'peaking'; b1.frequency.value = 2900; b1.gain.value = 6; b1.Q.value = 1.4;
    const b2 = ctx.createBiquadFilter(); b2.type = 'peaking'; b2.frequency.value = 550; b2.gain.value = 5; b2.Q.value = 1.2;
    osc.connect(g); osc2.connect(g); g.connect(hp).connect(b2).connect(b1).connect(lp).connect(out).connect(dest);
    const end = env(g, t, { a: o.a ?? 0.045, peak: 1, d: 0.15, s: 0.8, dur: dur * 0.96, r: 0.12 });
    // bow noise
    const n = noise(ctx, t, dur); const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = f * 3; nb.Q.value = 2;
    const ng = ctx.createGain(); env(ng, t, { a: 0.02, peak: 0.25, d: 0.08, s: 0.15, dur: dur * 0.9, r: 0.08 }); n.connect(nb).connect(ng).connect(out);
    for (const x of [osc, osc2, vib]) { x.start(t); x.stop(end + 0.05); }
    return end;
  },
  // Wooden flute / tin whistle: breathy sine with a little 2nd harmonic.
  flute(ctx, dest, t, f, dur, vel = 0.7, o = {}) {
    const out = ctx.createGain(); out.gain.value = vel * 0.32;
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f;
    const h2 = ctx.createOscillator(); h2.type = 'sine'; h2.frequency.value = f * 2; const h2g = ctx.createGain(); h2g.gain.value = o.reedy ?? 0.12;
    const vib = ctx.createOscillator(); vib.frequency.value = 4.8; const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(dur > 0.5 ? f * 0.006 : 0, t + Math.min(0.4, dur * 0.7));
    vib.connect(vg); vg.connect(osc.frequency); vg.connect(h2.frequency);
    const g = ctx.createGain(); osc.connect(g); h2.connect(h2g).connect(g); g.connect(out).connect(dest);
    if (o.cut !== false && dur < 0.4) { osc.frequency.setValueAtTime(f * 1.02, t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.03); }
    const end = env(g, t, { a: 0.03, peak: 1, d: 0.1, s: 0.85, dur: dur * 0.93, r: 0.09 });
    const n = noise(ctx, t, dur); const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = f * 1.5; nb.Q.value = 1;
    const ng = ctx.createGain(); env(ng, t, { a: 0.015, peak: 0.35, d: 0.05, s: 0.12, dur: dur * 0.9, r: 0.06 }); n.connect(nb).connect(ng).connect(out);
    for (const x of [osc, h2, vib]) { x.start(t); x.stop(end + 0.05); }
    return end;
  },
  // Low whistle: darker, slower, for swamp / night.
  lowwhistle(ctx, dest, t, f, dur, vel = 0.7) { return INSTR.flute(ctx, dest, t, f, dur, vel * 1.1, { reedy: 0.04 }); },
  // Accordion / concertina: two detuned reeds, slightly nasal.
  accordion(ctx, dest, t, f, dur, vel = 0.7) {
    const out = ctx.createGain(); out.gain.value = vel * 0.09;
    const g = ctx.createGain(); const lp = ctx.createBiquadFilter(); lp.frequency.value = 2600; lp.Q.value = 0.7;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1300; pk.gain.value = 5;
    const oscs = [0.998, 1.0025].map((d) => { const x = ctx.createOscillator(); x.type = 'square'; x.frequency.value = f * d; x.connect(g); return x; });
    const sub = ctx.createOscillator(); sub.type = 'sawtooth'; sub.frequency.value = f; const sg = ctx.createGain(); sg.gain.value = 0.6; sub.connect(sg).connect(g); oscs.push(sub);
    g.connect(pk).connect(lp).connect(out).connect(dest);
    const end = env(g, t, { a: 0.03, peak: 1, d: 0.1, s: 0.85, dur: dur * 0.92, r: 0.08 });
    for (const x of oscs) { x.start(t); x.stop(end + 0.05); }
    return end;
  },
  // Soft sustained pad (drone strings) for night, caves, and tension.
  pad(ctx, dest, t, f, dur, vel = 0.5) {
    const out = ctx.createGain(); out.gain.value = vel * 0.06;
    const lp = ctx.createBiquadFilter(); lp.frequency.value = 900 + f; lp.Q.value = 0.3;
    const g = ctx.createGain(); g.connect(lp).connect(out).connect(dest);
    const oscs = [0.996, 1, 1.004].map((d, i) => { const x = ctx.createOscillator(); x.type = i === 1 ? 'triangle' : 'sawtooth'; x.frequency.value = f * d; x.connect(g); return x; });
    const end = env(g, t, { a: Math.min(0.8, dur * 0.4), peak: 1, d: 0.5, s: 0.9, dur, r: 0.9 });
    for (const x of oscs) { x.start(t); x.stop(end + 0.05); }
    return end;
  },
  // Low horn for marches and the dragon.
  horn(ctx, dest, t, f, dur, vel = 0.7) {
    const out = ctx.createGain(); out.gain.value = vel * 0.16;
    const g = ctx.createGain(); const lp = ctx.createBiquadFilter(); lp.Q.value = 1;
    lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 5, t + 0.12); lp.frequency.setTargetAtTime(f * 3.2, t + 0.15, 0.2);
    const x = ctx.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f;
    const y = ctx.createOscillator(); y.type = 'sawtooth'; y.frequency.value = f * 1.004;
    x.connect(g); y.connect(g); g.connect(lp).connect(out).connect(dest);
    const end = env(g, t, { a: 0.07, peak: 1, d: 0.2, s: 0.8, dur, r: 0.25 });
    x.start(t); y.start(t); x.stop(end + 0.05); y.stop(end + 0.05); return end;
  },
  // Little bell / glockenspiel for jingles and sparkle.
  bell(ctx, dest, t, f, dur, vel = 0.6) {
    const out = ctx.createGain(); out.gain.value = vel * 0.18; out.connect(dest);
    let end = t;
    for (const [m, a, dk] of [[1, 1, 1.6], [2.76, 0.35, 0.6], [5.4, 0.18, 0.3], [8.93, 0.08, 0.15]]) {
      const x = ctx.createOscillator(); x.frequency.value = f * m; const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dk + dur * 0.3);
      x.connect(g).connect(out); x.start(t); x.stop(t + dk + dur * 0.3 + 0.05); end = Math.max(end, t + dk);
    }
    return end;
  },
};

// ---------- percussion ----------
export const DRUM = {
  // Frame drum (bodhran-like): low thump with skin noise.
  bodhran(ctx, dest, t, vel = 0.7, o = {}) {
    const x = ctx.createOscillator(); const g = ctx.createGain();
    const f0 = o.high ? 150 : 105;
    x.frequency.setValueAtTime(f0 * 1.6, t); x.frequency.exponentialRampToValueAtTime(f0, t + 0.05);
    g.gain.setValueAtTime(vel * 0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (o.high ? 0.18 : 0.32));
    x.connect(g).connect(dest); x.start(t); x.stop(t + 0.4);
    const n = noise(ctx, t, 0.1); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = o.high ? 1800 : 900; bp.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(vel * 0.22, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    n.connect(bp).connect(ng).connect(dest);
  },
  // Big war drum for battles and bosses.
  war(ctx, dest, t, vel = 0.8) {
    const x = ctx.createOscillator(); const g = ctx.createGain();
    x.frequency.setValueAtTime(95, t); x.frequency.exponentialRampToValueAtTime(48, t + 0.25);
    g.gain.setValueAtTime(vel * 0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    x.connect(g).connect(dest); x.start(t); x.stop(t + 0.75);
    const n = noise(ctx, t, 0.2); const lp = ctx.createBiquadFilter(); lp.frequency.value = 500;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(vel * 0.4, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    n.connect(lp).connect(ng).connect(dest);
  },
  // Shaker / tambourine jingle.
  shaker(ctx, dest, t, vel = 0.5, o = {}) {
    const n = noise(ctx, t, 0.12); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = o.tamb ? 5000 : 7000;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * (o.tamb ? 0.2 : 0.1), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (o.tamb ? 0.16 : 0.07));
    n.connect(hp).connect(g).connect(dest);
    if (o.tamb) for (const fr of [5200, 7100]) { const x = ctx.createOscillator(); x.frequency.value = fr; const xg = ctx.createGain(); xg.gain.setValueAtTime(vel * 0.03, t); xg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); x.connect(xg).connect(dest); x.start(t); x.stop(t + 0.15); }
  },
  // Wooden click (spoons / bones).
  click(ctx, dest, t, vel = 0.5) {
    const x = ctx.createOscillator(); x.frequency.value = 1900; const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    x.connect(g).connect(dest); x.start(t); x.stop(t + 0.05);
  },
  // Anvil ring, used as percussion in the Cragholt forge tune.
  anvil(ctx, dest, t, vel = 0.5) {
    for (const [fr, a, d] of [[1180, 0.5, 0.5], [2870, 0.3, 0.3], [4550, 0.15, 0.2]]) {
      const x = ctx.createOscillator(); x.frequency.value = fr; const g = ctx.createGain();
      g.gain.setValueAtTime(vel * a * 0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      x.connect(g).connect(dest); x.start(t); x.stop(t + d + 0.02);
    }
  },
};

// ---------- recorded instrument notes ----------
// When the small instrument files have loaded, these replace the code-made voices above
// (see tools/build_instruments.py). Until then, or if loading fails, the code voices play.
const PLUCKED = new Set(['guitar', 'banjo', 'harp', 'bass']);
const LEVEL = { fiddle: 1.05, flute: 0.85, lowwhistle: 0.95, accordion: 0.7, horn: 0.75, guitar: 0.9, banjo: 0.8, harp: 1.0, bass: 1.3, taiko: 1.4 };
const loaded = new WeakMap();
const bufs = (ctx) => { let m = loaded.get(ctx); if (!m) { m = {}; loaded.set(ctx, m); } return m; };

export function sampleReady(ctx, name) { const b = bufs(ctx)[name]; return b && !(b instanceof Promise) ? b : null; }
export function loadSamples(ctx, names, base = 'audio/') {
  const m = bufs(ctx);
  return Promise.all(names.filter((n) => SAMPLE_MAP[n]).map((n) => {
    if (!m[n]) {
      m[n] = fetch(new URL(base + n + '.mp3', document.baseURI)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((ab) => new Promise((ok, bad) => ctx.decodeAudioData(ab, ok, bad)))
        .then((b) => { m[n] = b; return b; })
        .catch((e) => { console.warn('instrument', n, e); m[n] = 'failed'; });
    }
    return m[n];
  }));
}
export function playSample(ctx, dest, t, f, dur, vel, name, o = {}) {
  const b = sampleReady(ctx, name); if (!b || b === 'failed') return null;
  const { notes, slot } = SAMPLE_MAP[name];
  const midi = 69 + 12 * Math.log2(f / 440);
  let i = 0; for (let k = 1; k < notes.length; k++) if (Math.abs(notes[k] - midi) < Math.abs(notes[i] - midi)) i = k;
  const rate = Math.pow(2, (midi - notes[i]) / 12);
  const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = rate;
  const g = ctx.createGain(); src.connect(g).connect(dest);
  const lvl = vel * (LEVEL[name] ?? 0.5) * (o.level ?? 1);
  const maxReal = (slot - 0.05) / rate;
  const plucked = PLUCKED.has(name);
  const hold = plucked ? Math.min(maxReal, dur + (o.ring ?? (name === 'bass' ? 0.25 : 0.9))) : Math.min(maxReal, Math.max(0.08, dur));
  const rel = plucked ? 0.12 : 0.09;
  const a = plucked || o.hard ? 0.003 : (o.a ?? 0.012);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(lvl, t + a);
  g.gain.setValueAtTime(lvl, t + Math.max(a, hold - rel)); g.gain.linearRampToValueAtTime(0.0001, t + hold);
  src.start(t, i * slot, Math.min(slot, (hold + 0.05) * rate)); src.stop(t + hold + 0.05);
  return t + hold;
}
for (const name of Object.keys(SAMPLE_MAP)) {
  const code = INSTR[name];
  INSTR[name] = (ctx, dest, t, f, dur, vel, o) => playSample(ctx, dest, t, f, dur, vel, name, o) ?? (code ? code(ctx, dest, t, f, dur, vel, o) : INSTR.guitar(ctx, dest, t, f, dur, vel, o));
}
// Drums: a recorded drum hit, pitched up for the hand-held frame drum.
const codeBodhran = DRUM.bodhran, codeWar = DRUM.war;
DRUM.war = (ctx, dest, t, vel = 0.8) => { if (!playSample(ctx, dest, t, 110, 1.2, vel, 'taiko', { hard: true })) codeWar(ctx, dest, t, vel); };
DRUM.bodhran = (ctx, dest, t, vel = 0.7, o = {}) => {
  if (!sampleReady(ctx, 'taiko')) return codeBodhran(ctx, dest, t, vel, o);
  playSample(ctx, dest, t, 110 * (o.high ? 2.6 : 1.7), o.high ? 0.12 : 0.3, vel * (o.high ? 0.55 : 0.8), 'taiko', { hard: true });
  const n = noise(ctx, t, 0.06); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = o.high ? 2200 : 1200; bp.Q.value = 0.8;
  const ng = ctx.createGain(); ng.gain.setValueAtTime(vel * 0.12, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); n.connect(bp).connect(ng).connect(dest);
};
