// All sound is made on the spot: a soft fairground waltz, the clock, and small noises for what happens.
const LOUD = 0.36;
let ac, out, music, wet, on = localStorage.getItem('ma-sound') !== 'off', step = 0, next = 0, timer = 0;
const F = (n) => 440 * 2 ** ((n - 69) / 12);
export const soundOn = () => on;
// Sound that is switched on in the game plays even when an iPhone is on silent, the way music and videos do.
const session = () => { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'ambient'; } catch { /* older phones */ } };
export function setSound(v) { on = v; session(); localStorage.setItem('ma-sound', v ? 'on' : 'off'); if (out) out.gain.setTargetAtTime(v ? 0.72 : 0, ac.currentTime, 0.1); }
export function wake() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; session(); ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.72 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
  const n = ac.sampleRate * 2.6, b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  wet = ac.createConvolver(); wet.buffer = b; const w = ac.createGain(); w.gain.value = 0.5; wet.connect(w); w.connect(out); music = ac.createGain(); music.gain.value = LOUD; const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 4200; soft.Q.value = 0.4; music.connect(soft); soft.connect(out); soft.connect(wet); next = ac.currentTime + 0.2; air(); timer = setInterval(waltz, 120);
}
function tone(f, t, d, { type = 'sine', v = 0.2, to = out, slide = 0, atk = 0.004 } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + 0.05); }
function bell(f, t, v = 0.16, to = music, d = 2.2) { tone(f, t, d, { v, to }); tone(f * 2.76, t, d * 0.45, { v: v * 0.35, to }); tone(f * 5.4, t, d * 0.18, { v: v * 0.2, to }); }
// The big organ: three ranks of pipes, straight out of the speaker so it carries over the waltz.
function pipe(f, t, d, v) { tone(f, t, d, { type: 'triangle', v, atk: 0.03 }); tone(f * 2, t, d, { type: 'triangle', v: v * 0.45, atk: 0.03 }); tone(f * 3, t, d * 0.9, { v: v * 0.2, atk: 0.04 }); tone(f, t, d, { v: v * 0.4, to: wet, atk: 0.03 }); }
// Walk up to it and it joins in with the waltz. While somebody plays it (hush), the waltz steps back.
let near = 0, hushed = false;
export function organ(v, hush = false) { near = v; if (hush !== hushed && music) { hushed = hush; music.gain.setTargetAtTime(hush ? 0.07 : LOUD, ac.currentTime, 0.25); } }
function hiss(t, d, f, v, to = out, q = 1, end = f) { const n = Math.ceil(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), p = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; p.type = 'bandpass'; p.frequency.setValueAtTime(f, t); p.frequency.exponentialRampToValueAtTime(end, t + d); p.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.3); g.gain.linearRampToValueAtTime(0, t + d); s.connect(p); p.connect(g); g.connect(to); s.start(t); }
// A small wooden flute pipe, the voice of a merry-go-round: round, a little breath at the front, and a slow wobble.
function flute(f, t, d, v, to = music) {
  const g = ac.createGain(), w = ac.createOscillator(), a = ac.createGain(); w.frequency.value = 5.2; a.gain.value = 0.1; w.connect(a); a.connect(g.gain); g.connect(to); w.start(t); w.stop(t + d + 0.1);
  for (const [k, q] of [[1, 1], [2, 0.22], [3, 0.07]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * q, t + 0.035); e.gain.setValueAtTime(v * q, t + d * 0.7); e.gain.linearRampToValueAtTime(0, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + 0.05); }
  if (v > 0.04) hiss(t, 0.05, f * 2, v * 0.12, to, 2);
}
// A slide whistle, up or down.
function slide(a, b, t, d, v) { tone(F(a), t, d, { v, slide: F(b) / F(a), atk: 0.03, to: wet }); tone(F(a), t, d, { v: v * 0.6, slide: F(b) / F(a), atk: 0.03 }); }

// ---- The waltz, in G. A bar is [chord, six half beats of tune (0 = nothing new)] ----
const CH = { G: [43, [59, 62, 67]], G7: [43, [59, 62, 65]], D7: [38, [60, 62, 66]], C: [48, [60, 64, 67]], Cd: [49, [61, 64, 67]], Gd: [38, [59, 62, 67]], A7: [45, [61, 64, 67]], Em: [40, [59, 64, 67]], Am: [45, [60, 64, 69]], B7: [47, [59, 63, 66]] };
const TUNE = {
  // The merry-go-round.
  A: [['G', 74, 0, 79, 0, 83, 0], ['G', 83, 0, 81, 79, 0, 0], ['D7', 81, 0, 78, 0, 74, 0], ['D7', 81, 0, 0, 0, 0, 0], ['D7', 74, 0, 78, 0, 81, 0], ['D7', 84, 0, 83, 81, 0, 0], ['G', 83, 0, 79, 0, 74, 0], ['G', 79, 0, 0, 0, 0, 0]],
  B: [['G', 74, 0, 79, 0, 83, 0], ['G7', 86, 0, 0, 0, 83, 0], ['C', 84, 0, 88, 0, 84, 0], ['C', 88, 0, 0, 0, 0, 0], ['Cd', 85, 0, 82, 0, 79, 0], ['Gd', 86, 0, 83, 0, 79, 0], ['D7', 81, 83, 81, 78, 76, 78], ['G', 79, 0, 0, 0, 0, 0]],
  // The middle part, further off.
  C: [['C', 79, 0, 84, 0, 88, 0], ['C', 86, 0, 84, 0, 79, 0], ['G', 83, 0, 79, 0, 74, 0], ['G', 83, 0, 0, 0, 0, 0], ['A7', 81, 0, 85, 0, 88, 0], ['A7', 86, 0, 85, 0, 81, 0], ['D7', 84, 0, 81, 0, 78, 0], ['D7', 74, 0, 0, 0, 0, 0]],
  // The old clock tune, for the fair's quiet side.
  M: [['Em', 76, 0, 0, 0, 79, 0], ['Em', 83, 0, 0, 0, 0, 0], ['Am', 84, 0, 83, 0, 81, 0], ['B7', 78, 0, 0, 0, 0, 0], ['C', 76, 0, 0, 0, 79, 0], ['G', 86, 0, 0, 0, 83, 0], ['Am', 81, 0, 79, 0, 76, 0], ['D7', 74, 0, 0, 0, 0, 0]],
  // Nobody playing the tune. Music you hear for hours needs somewhere to rest.
  R: [['G', 0, 0, 0, 0, 0, 0], ['C', 0, 0, 0, 0, 0, 0], ['Am', 0, 0, 0, 0, 0, 0], ['D7', 0, 0, 0, 0, 0, 0]],
};
// ---- Every part of the fair has its own players and its own air ----
// lead and second share the tune, back plays the off beats, low is the bass, vol is the whole band.
// air: soft noise [pitch, width, loudness, swell in seconds]. now: small sounds that turn up now and then, [name, about how many seconds apart].
const VOICE = {
  flute: (n, t, d, v) => flute(F(n), t, d, v * 0.062),
  box: (n, t, d, v) => bell(F(n), t, v * 0.085, music, 1.8),
  // A squeezebox, for the pier and the circus.
  reed: (n, t, d, v) => { for (const [k, q] of [[1, 1], [1.004, 0.8], [2, 0.3], [3, 0.12]]) tone(F(n - 12) * k, t, d * 1.25, { type: 'triangle', v: v * q * 0.042, to: music, atk: 0.05 }); },
  // Plucked strings round the camp fire.
  pluck: (n, t, d, v) => { tone(F(n - 12), t, 0.9, { type: 'triangle', v: v * 0.1, to: music }); tone(F(n), t, 0.35, { v: v * 0.035, to: music }); },
  // Wet fingers on glasses.
  glass: (n, t, d, v) => { tone(F(n), t, d + 0.9, { v: v * 0.05, to: wet, atk: 0.12 }); tone(F(n) * 1.003, t, d + 0.9, { v: v * 0.03, to: wet, atk: 0.16 }); },
};
const PLACE = {
  square: { lead: 'flute', second: 'box', back: 'flute', low: 1, vol: 1, now: [] },
  midway: { lead: 'flute', second: 'flute', back: 'flute', low: 1, vol: 1, now: [['striker', 16]] },
  court: { lead: 'flute', second: 'box', back: 'flute', low: 1, vol: 1.05, now: [['triangle', 11]] },
  garden: { lead: 'box', second: 'box', back: 'box', low: 0.5, vol: 0.75, air: [900, 0.6, 0.006, 9], now: [['cricket', 2.2]] },
  bigtop: { lead: 'reed', second: 'flute', back: 'reed', low: 1.2, vol: 1, now: [] },
  pier: { lead: 'reed', second: 'box', back: 'pluck', low: 0.8, vol: 0.85, air: [480, 0.5, 0.05, 8], now: [['buoy', 13]] },
  yard: { lead: 'box', second: 'glass', back: 'box', low: 0.8, vol: 0.7, air: [260, 0.7, 0.05, 13], now: [['train', 32]] },
  wagons: { lead: 'pluck', second: 'flute', back: 'pluck', low: 0.7, vol: 0.9, air: [700, 0.5, 0.008, 5], now: [['crackle', 0.7], ['cricket', 4]] },
  mirrors: { lead: 'glass', second: 'box', back: 'box', low: 0.6, vol: 1.1, now: [['glint', 6]] },
  tower: { lead: 'box', second: 'glass', back: 'box', low: 1, vol: 0.85, air: [300, 0.7, 0.025, 11], now: [['clock', 0]] },
  ride: { lead: 'box', second: 'flute', back: 'box', low: 0.8, vol: 0.8, now: [] },
};
const NOW = {
  striker: (t) => bell(F(83), t, 0.035, wet, 1.8), triangle: (t) => bell(F(98), t, 0.012, wet, 1.5), buoy: (t) => { bell(F(62), t, 0.03, wet, 2.4); bell(F(62), t + 0.9, 0.018, wet, 2.4); },
  cricket: (t) => { const f = 3900 + Math.random() * 500; for (let i = 0; i < 3; i++) tone(f, t + i * 0.055, 0.04, { v: 0.005, atk: 0.01 }); }, crackle: (t) => hiss(t, 0.02 + Math.random() * 0.03, 1200 + Math.random() * 2200, 0.05, out, 2),
  train: (t) => { for (const f of [466, 587]) tone(f, t, 1.6, { type: 'triangle', v: 0.008, to: wet, atk: 0.3, slide: 0.96 }); }, glint: (t) => bell(F([91, 95, 98][Math.floor(Math.random() * 3)]), t, 0.01, wet, 1.6), clock: (t, beat) => { if (beat === 0) hiss(t, 0.025, 2400, 0.03, out, 4); },
};
let here = PLACE.square, breeze = null;
// Walking into another part of the fair. The players change with the next note and the air fades over.
export function place(id) { const p = PLACE[id]; if (!p || p === here) return; here = p; air(); }
function air() {
  if (!ac) return; const t = ac.currentTime, old = breeze; breeze = null; if (old) { old.g.gain.setTargetAtTime(0, t, 0.8); for (const n of old.on) n.stop(t + 5); }
  if (!here.air) return; const [f, q, v, swell] = here.air, n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), p = ac.createBiquadFilter(), m = ac.createGain(), w = ac.createOscillator(), a = ac.createGain(), g = ac.createGain(); s.buffer = b; s.loop = true; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; m.gain.value = 0.55; w.frequency.value = 1 / swell; a.gain.value = 0.4; w.connect(a); a.connect(m.gain); g.gain.value = 0; g.gain.setTargetAtTime(v, t, 1.2); s.connect(p); p.connect(m); m.connect(g); g.connect(out); s.start(); w.start(); breeze = { g, on: [s, w] };
}
// Who plays each part: f lead, b second, t both. It takes almost four minutes to come round again.
const PLAY = 'Af Bf Rf Mb Rb Cf Ab Bt Rf Rb Ab Bb Cb Rb Af Ab Bf Rf Mb Mf Rb Cb Cf Bt Rf Rb'.split(' ').flatMap((p) => TUNE[p[0]].map((bar) => ({ bar, who: p[1] })));
const BEAT = 0.44;
function waltz() {
  if (ac.state !== 'running' || document.hidden) { next = Math.max(next, ac.currentTime + 0.1); return; }
  while (next < ac.currentTime + 0.4) {
    const { bar, who } = PLAY[Math.floor(step / 3) % PLAY.length], k = step % 3, [bass, chord] = CH[bar[0]], t = next + (Math.random() - 0.5) * 0.012, join = near > 0.04 && !hushed, P = here;
    if (k === 0) { tone(F(bass), t, 0.95, { type: 'triangle', v: 0.15 * P.low * P.vol, to: music, atk: 0.02 }); if (join) pipe(F(bass + 12), t, 1.1, 0.07 * near); }
    else for (const n of chord) { if (P.back === 'flute') flute(F(n), t, 0.24, 0.02 * P.vol); else tone(F(n), t, 0.42, { type: 'triangle', v: (P.back === 'reed' ? 0.03 : 0.024) * P.vol, to: music, atk: P.back === 'reed' ? 0.03 : 0.012 }); }
    for (const h of [0, 1]) {
      const n = bar[1 + k * 2 + h]; if (!n) continue; const at = t + h * BEAT * 0.5, d = !bar[2 + k * 2 + h] && !bar[3 + k * 2 + h] ? 0.8 : h || bar[2 + k * 2] ? 0.2 : 0.4;
      if (who !== 'b') VOICE[P.lead](n, at, d, P.vol * (who === 't' ? 0.7 : 1)); if (who !== 'f' && !(who === 't' && P.second === P.lead)) VOICE[P.second](n, at, d, P.vol * (who === 't' ? 0.6 : 1)); if (join) pipe(F(n - 12), at, d === 0.8 ? 0.8 : 0.42, 0.14 * near);
    }
    for (const [name, every] of P.now) if (!every || Math.random() < BEAT / every) NOW[name](t + (every ? Math.random() * BEAT : 0), k);
    step++; next += BEAT;
  }
}
export const sfx = (name, a = 0) => {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime + 0.005;
  ({
    step: () => hiss(t, 0.05, 420 + Math.random() * 260, 0.05, out, 0.9), tick: () => { hiss(t, 0.03, a % 2 ? 2600 : 3400, 0.22, out, 4); tone(a % 2 ? 900 : 1200, t, 0.04, { v: 0.05 }); },
    plate: () => { tone(150, t, 0.16, { type: 'triangle', v: 0.3, slide: 0.6 }); bell(F(76), t + 0.03, 0.12, wet, 1); }, unplate: () => tone(210, t, 0.12, { type: 'triangle', v: 0.16, slide: 0.6 }), wrong: () => { flute(F(62), t, 0.14, 0.035, out); flute(F(58), t + 0.15, 0.24, 0.035, out); },
    gate: () => { hiss(t, 0.45, 300, 0.25, out, 1.5, 900); for (let i = 0; i < 3; i++) bell(F([79, 83, 86][i]), t + 0.12 + i * 0.09, 0.12, wet, 1.4); }, shut: () => { hiss(t, 0.3, 700, 0.2, out, 1.4, 240); tone(90, t + 0.16, 0.2, { v: 0.3, slide: 0.7 }); },
    take: () => { [79, 83, 86, 91].forEach((n, i) => bell(F(n), t + i * 0.055, 0.08, wet, 0.7)); }, lost: () => slide(79, 67, t, 0.5, 0.15), lamp: () => { for (let i = 0; i < 6; i++) bell(F([67, 71, 74, 79, 83, 86][i]), t + i * 0.07, 0.13, wet, 2); },
    whistle: () => { for (const f of [466, 587, 740]) tone(f, t, 1.1, { type: 'triangle', v: 0.05, to: wet, atk: 0.08, slide: 0.97 }); hiss(t, 2.2, 160, 0.4, out, 0.7, 90); }, hit: () => { hiss(t, 0.4, 1500, 0.35, out, 0.8, 200); tone(320, t, 0.5, { v: 0.2, slide: 0.25 }); },
    rewind: () => { hiss(t, 0.95, 300, 0.3, out, 2, 3600); [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91].forEach((n, i) => bell(F(n), t + i * 0.065, 0.04, wet, 0.4)); slide(67, 86, t + 0.1, 0.75, 0.035); }, midnight: () => { bell(F(52), t, 0.5, wet, 4); bell(F(40), t, 0.4, out, 3); },
    win: () => { [[74, 0], [74, 0.14], [79, 0.28], [83, 0.5]].forEach(([n, d], i) => { pipe(F(n - 12), t + d, i === 3 ? 0.95 : 0.2, 0.08); bell(F(n), t + d, 0.12, wet, 1.8); }); for (const n of [67, 71, 79]) flute(F(n), t + 0.5, 0.9, 0.035, out); hiss(t + 0.5, 0.8, 5200, 0.05, wet, 0.8); }, tap: () => { tone(784, t, 0.05, { v: 0.07, type: 'triangle' }); hiss(t, 0.02, 2200, 0.06, out, 3); }, talk: () => tone(210 * (a || 1) * (0.92 + Math.random() * 0.2), t, 0.075, { type: 'triangle', v: 0.09, slide: 0.88 }), page: () => { hiss(t, 0.09, 1700, 0.1, out, 1.2, 2600); }, minute: () => { bell(F(86), t, 0.09, wet, 0.8); bell(F(91), t + 0.07, 0.09, wet, 1.1); }, note: () => pipe(F([64, 67, 71, 74, 79][a]), t, 0.75, 0.34), bell: () => { bell(F(83), t, 0.4, out, 2.6); bell(F(83), t + 0.16, 0.25, wet, 2.6); },
    thump: () => { tone(95, t, 0.2, { v: 0.5, slide: 0.45 }); hiss(t, 0.09, 500, 0.3, out, 0.8, 200); }, swing: () => hiss(t, 0.16, 700, 0.14, out, 1.5, 1800), clink: () => { for (let i = 0; i < 4; i++) tone(1900 + Math.random() * 1700, t + i * 0.035, 0.16, { v: 0.07, to: wet }); hiss(t, 0.2, 4200, 0.12, out, 2); }, plop: () => { tone(420, t, 0.13, { v: 0.3, slide: 0.4 }); hiss(t, 0.16, 900, 0.14, out, 1, 400); }, splash: () => hiss(t, 0.4, 1600, 0.25, out, 0.7, 500),
    boom: () => { tone(70, t, 0.6, { v: 0.35, slide: 0.5 }); hiss(t, 0.7, 260, 0.3, wet, 0.6, 90); for (let i = 0; i < 6; i++) hiss(t + 0.2 + Math.random() * 0.5, 0.04, 3500, 0.06, out, 3); }, chime: () => { for (const [n, d, v] of [[52, 0, 0.45], [64, 0.02, 0.3], [71, 0.45, 0.22], [76, 0.7, 0.22], [83, 0.95, 0.2]]) bell(F(n), t + d, v, wet, 4.2); }, jig: () => { [79, 83, 86, 83, 79, 83, 86, 91].forEach((n, i) => { flute(F(n - 12), t + i * 0.24, 0.18, 0.05, out); bell(F(n), t + i * 0.24, 0.08, wet, 0.7); }); },
    hello: () => { flute(F(74), t, 0.12, 0.045, out); flute(F(79), t + 0.13, 0.22, 0.045, out); bell(F(91), t + 0.13, 0.05, wet, 1); },
  })[name]?.();
};
