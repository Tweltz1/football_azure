// Turns the written-out tunes in tunes.js into timed note events, then plays them.
// Notation (kept short so 20 tunes stay a few kilobytes):
//   melody: "d5:2 a4:1 ^d5:2 e5 | f#5:3 r:1"  pitch:beats (length carries over), r = rest,
//           ^ = quick grace note above (folk "cut"), | = bar line (ignored).
//   chords: "D:6 G:3 A:3"  chord:beats. Suffixes m, 7, m7, sus, 5 (open fifth).
import { INSTR, DRUM, freq, midiFreq } from './synth.js';

const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midiOf = (name) => Math.round(69 + 12 * Math.log2(freq(name) / 440));

export function parseMelody(str) {
  const out = []; let beat = 0, dur = 1;
  for (let tok of str.trim().split(/\s+/)) {
    if (!tok || tok === '|') continue;
    let cut = false; if (tok[0] === '^') { cut = true; tok = tok.slice(1); }
    const [p, d] = tok.split(':'); if (d) dur = parseFloat(d);
    if (p !== 'r') out.push({ beat, dur, midi: midiOf(p), cut });
    beat += dur;
  }
  return { notes: out, length: beat };
}

export function parseChords(str) {
  const out = []; let beat = 0, dur = 4;
  for (const tok of str.trim().split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [c, d] = tok.split(':'); if (d) dur = parseFloat(d);
    const m = /^([A-G])([#b]?)(m7|m|7|sus|5)?$/.exec(c); if (!m) throw new Error('Bad chord ' + c);
    const root = PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const q = m[3] || '';
    const iv = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], sus: [0, 5, 7], 5: [0, 7, 12] }[q];
    out.push({ beat, dur, root, iv });
    beat += dur;
  }
  return { chords: out, length: beat };
}

// Guitar-style voicing between E3 and about E4.
function voicing(ch) {
  const base = 52; // E3
  const notes = ch.iv.map((i) => { let n = 36 + ((ch.root + i) % 12); while (n < base) n += 12; return n; });
  notes.sort((a, b) => a - b);
  return notes;
}
const bassNote = (ch, fifth) => { let n = 36 + ch.root % 12; if (n > 43) n -= 12; return n + (fifth ? 7 : 0); };

// Accompaniment patterns: list of [beatInBar, what, vel] per bar length.
const COMP = {
  jig: (bar) => [[0, 'bass', 0.9], [2, 'strum', 0.45], [3, 'bass5', 0.7], [5, 'strum', 0.4]],
  slowjig: (bar) => [[0, 'bass', 0.8], [0, 'strum', 0.45], [3, 'strum', 0.35], [3, 'bass5', 0.55]],
  reel: (bar) => [[0, 'bass', 0.9], [1, 'chop', 0.5], [2, 'bass5', 0.75], [3, 'chop', 0.5]],
  waltz: (bar) => [[0, 'bass', 0.85], [1, 'chop', 0.4], [2, 'chop', 0.38]],
  arp: (bar, step) => { const e = [[0, 'bass', 0.7]]; let i = 0; for (let b = 0; b < bar - 0.001; b += step) e.push([b, 'arp' + (i++ % 6), 0.42]); return e; },
  pad: (bar) => [[0, 'pad', 0.8], [0, 'bass', 0.55]],
  drive: (bar) => { const e = []; for (let b = 0; b < bar; b += 0.5) e.push([b, 'strum', b % 1 ? 0.3 : 0.48]); for (let b = 0; b < bar; b++) e.push([b, b % 2 ? 'bass5' : 'bass', 0.8]); return e; },
  march: (bar) => [[0, 'bass', 0.9], [1, 'chop', 0.45], [2, 'bass5', 0.8], [3, 'chop', 0.45]],
  strum: (bar) => [[0, 'bass', 0.8], [0, 'strum', 0.5], [1.5, 'strum', 0.3], [2, 'bass5', 0.6], [2.5, 'strum', 0.35], [3, 'strum', 0.4]],
  none: () => [],
};
const DRUMS = {
  jig: (bar) => [[0, 'bodhran', 0.8], [1, 'bodhranH', 0.3], [2, 'bodhranH', 0.35], [3, 'bodhran', 0.6], [4, 'bodhranH', 0.3], [5, 'bodhranH', 0.35]],
  reel: (bar) => { const e = [[0, 'bodhran', 0.75], [1, 'bodhranH', 0.45], [2, 'bodhran', 0.6], [3, 'bodhranH', 0.45]]; for (let b = 0; b < bar; b += 0.5) e.push([b, 'shaker', b % 1 ? 0.35 : 0.5]); return e; },
  soft: (bar) => [[0, 'bodhran', 0.45], [bar / 2, 'bodhranH', 0.22]],
  waltz: () => [[0, 'bodhran', 0.6], [1, 'shaker', 0.4], [2, 'shaker', 0.4]],
  battle: (bar) => { const e = [[0, 'war', 0.85], [2, 'war', 0.7], [3.5, 'war', 0.55]]; for (let b = 0; b < bar; b += 0.5) e.push([b, 'bodhranH', b % 1 ? 0.3 : 0.5]); return e; },
  boss: (bar) => { const e = [[0, 'war', 1], [0.75, 'war', 0.6], [1.5, 'war', 0.7], [2, 'war', 0.9], [3, 'war', 0.7], [3.5, 'war', 0.8]]; for (let b = 0; b < bar; b += 0.5) e.push([b, 'shaker', 0.4]); return e; },
  march: () => [[0, 'war', 0.7], [1, 'tamb', 0.45], [2, 'war', 0.55], [2.5, 'bodhranH', 0.35], [3, 'tamb', 0.45]],
  forge: () => [[0, 'bodhran', 0.7], [1, 'anvil', 0.5], [2, 'bodhran', 0.55], [3, 'anvil', 0.35], [3.5, 'anvil', 0.25]],
  pulse: (bar) => [[0, 'war', 0.4]],
  shanty: (bar) => [[0, 'bodhran', 0.85], [2, 'bodhranH', 0.4], [3, 'bodhran', 0.6], [3, 'tamb', 0.35], [5, 'bodhranH', 0.4]],
  ominous: () => [[0, 'war', 0.7], [2.5, 'war', 0.45], [3, 'bodhranH', 0.3], [3.5, 'bodhranH', 0.35]],
  isle: (bar) => { const e = [[0, 'bodhran', 0.5], [1.5, 'click', 0.5], [2, 'bodhranH', 0.4], [3, 'click', 0.45]]; for (let b = 0; b < bar; b += 0.5) e.push([b, 'shaker', b % 1 ? 0.45 : 0.3]); return e; },
  none: () => [],
};

// Build the full list of events for one pass of a tune (all repeats of its form).
export function buildTune(tune) {
  const ev = []; let at = 0;
  const bar = tune.bar || 4;
  for (const part of tune.form) {
    const sec = tune.sections[part.s];
    const mel = parseMelody(sec.melody);
    const chords = parseChords(sec.chords);
    const len = Math.max(mel.length, chords.length);
    const lead = part.lead ?? tune.lead;
    if (lead) for (const n of mel.notes) {
      const m = n.midi + (part.oct || 0) * 12;
      ev.push({ beat: at + n.beat, kind: 'note', inst: lead, midi: m, dur: n.dur, vel: (part.vel ?? 0.75), cut: n.cut, bus: 'lead' });
      if (part.double) ev.push({ beat: at + n.beat, kind: 'note', inst: part.double, midi: m + (part.doubleOct || 0) * 12, dur: n.dur, vel: (part.vel ?? 0.75) * 0.6, bus: 'lead' });
    }
    if (sec.counter && part.counter) {
      const cm = parseMelody(sec.counter);
      for (const n of cm.notes) ev.push({ beat: at + n.beat, kind: 'note', inst: part.counter, midi: n.midi, dur: n.dur, vel: 0.55, bus: 'lead' });
    }
    const comp = COMP[part.comp ?? tune.comp ?? 'none'];
    const drums = DRUMS[part.drums ?? tune.drums ?? 'none'];
    const compInst = part.compInst ?? tune.compInst ?? 'guitar';
    const bassInst = tune.bassInst ?? 'bass';
    for (const ch of chords.chords) {
      const v = voicing(ch);
      for (let b0 = 0; b0 < ch.dur - 0.001; b0 += bar) {
        const span = Math.min(bar, ch.dur - b0);
        for (const [b, what, vel] of comp(bar, tune.arpStep || 0.5)) {
          if (b >= span - 0.001) continue;
          const beat = at + ch.beat + b0 + b;
          if (what === 'bass' || what === 'bass5') ev.push({ beat, kind: 'note', inst: bassInst, midi: bassNote(ch, what === 'bass5'), dur: tune.bassDur ?? 0.9, vel, bus: 'comp' });
          else if (what === 'strum' || what === 'chop') ev.push({ beat, kind: 'chord', inst: compInst, notes: v, dur: what === 'chop' ? 0.35 : 0.9, vel, up: (b % 1) !== 0 });
          else if (what === 'pad') ev.push({ beat, kind: 'chord', inst: 'pad', notes: v.map((n) => n - 12).concat([v[0]]), dur: span, vel, spread: 0 });
          else if (what.startsWith('arp')) {
            const i = +what.slice(3); const seq = [0, 1, 2, 3, 2, 1];
            const notes = v.concat([v[0] + 12, v[1] + 12]);
            ev.push({ beat, kind: 'note', inst: compInst, midi: notes[seq[i]] + (tune.arpOct || 0) * 12, dur: 1, vel, bus: 'comp' });
          }
        }
        for (const [b, what, vel] of drums(bar)) if (b < span - 0.001) ev.push({ beat: at + ch.beat + b0 + b, kind: 'drum', what, vel });
      }
    }
    at += len;
  }
  ev.sort((a, b) => a.beat - b.beat);
  return { events: ev, length: at };
}

// Which instrument sound files a tune needs.
export function tuneInstruments(tune) {
  const set = new Set();
  for (const e of buildTune(tune).events) { if (e.inst) set.add(e.inst); if (e.kind === 'drum' && (e.what === 'war' || e.what.startsWith('bodhran'))) set.add('taiko'); }
  return [...set];
}

// Mixer for one playing tune: dry + small hall reverb.
export function makeTuneBus(ctx, dest, reverb, tune) {
  const out = ctx.createGain(); out.connect(dest);
  const wet = ctx.createGain(); wet.gain.value = tune.wet ?? 0.32; wet.connect(reverb);
  const lead = ctx.createGain(); lead.gain.value = tune.leadGain ?? 1; lead.connect(out); lead.connect(wet);
  const comp = ctx.createGain(); comp.gain.value = tune.compGain ?? 0.8; comp.connect(out); comp.connect(wet);
  const drum = ctx.createGain(); drum.gain.value = tune.drumGain ?? 0.8; drum.connect(out);
  const dw = ctx.createGain(); dw.gain.value = 0.12; drum.connect(dw).connect(reverb);
  return { out, lead, comp, drum };
}

export function playEvent(ctx, bus, e, t, spb, tune) {
  const rnd = (a) => (Math.random() * 2 - 1) * a;
  const human = tune.human ?? 0.006;
  if (e.kind === 'note') {
    const dest = bus[e.bus] || bus.lead; const f = midiFreq(e.midi);
    const tt = t + rnd(human); const vel = e.vel * (1 + rnd(0.08));
    if (e.cut && (e.inst === 'flute' || e.inst === 'fiddle' || e.inst === 'lowwhistle')) {
      INSTR[e.inst](ctx, dest, tt, midiFreq(e.midi + 2), 0.045, vel * 0.8, { cut: false, a: 0.01 });
      INSTR[e.inst](ctx, dest, tt + 0.045, f, e.dur * spb - 0.045, vel, { cut: false });
    } else INSTR[e.inst](ctx, dest, tt, f, e.dur * spb, vel);
  } else if (e.kind === 'chord') {
    const ns = e.up ? [...e.notes].reverse() : e.notes; const gap = e.spread ?? 0.014;
    ns.forEach((m, i) => INSTR[e.inst](ctx, bus.comp, t + i * gap + rnd(human * 0.5), midiFreq(m), e.dur * spb, e.vel * (e.inst === 'pad' ? 1 : 0.75) * (1 + rnd(0.08))));
  } else if (e.kind === 'drum') {
    const v = e.vel * (1 + rnd(0.1)), tt = t + rnd(human * 0.6);
    switch (e.what) {
      case 'bodhran': DRUM.bodhran(ctx, bus.drum, tt, v); break;
      case 'bodhranH': DRUM.bodhran(ctx, bus.drum, tt, v, { high: true }); break;
      case 'war': DRUM.war(ctx, bus.drum, tt, v); break;
      case 'shaker': DRUM.shaker(ctx, bus.drum, tt, v); break;
      case 'tamb': DRUM.shaker(ctx, bus.drum, tt, v, { tamb: true }); break;
      case 'anvil': DRUM.anvil(ctx, bus.drum, tt, v); break;
      case 'click': DRUM.click(ctx, bus.drum, tt, v); break;
    }
  }
}

// Swing: push off-beat eighths a little late.
export function swingBeat(beat, tune) {
  const s = tune.swing || 0; if (!s) return beat;
  const unit = tune.swingUnit || 0.5; const pos = beat % (unit * 2);
  return Math.abs(pos - unit) < 1e-6 ? beat + s * unit : beat;
}

// Schedule a whole tune at once (used for offline rendering of samples).
export function scheduleAll(ctx, bus, tune, start, loops = 1) {
  const { events, length } = buildTune(tune); const spb = 60 / tune.bpm;
  for (let l = 0; l < loops; l++) for (const e of events) playEvent(ctx, bus, e, start + (l * length + swingBeat(e.beat, tune)) * spb, spb, tune);
  return start + loops * length * spb;
}
