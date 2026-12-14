// Hearthreach audio: music that follows where you are and what is happening, plus sound effects.
// Everything is generated in code (see synth.js), so there is nothing to download.
// Browsers (iPhone Safari especially) only allow sound after a tap, so nothing plays until then.
import { reverbIR, loadSamples } from './synth.js';
import { buildTune, makeTuneBus, playEvent, swingBeat, tuneInstruments } from './sequencer.js';
import { TUNES } from './tunes.js';
import { SFX } from './sfx.js';

const KEY = 'hearthreach-audio';
const AREA_TUNES = {
  mirrormere: ['mirrormere', 'brookhollow'], lantern: ['lantern'], harlow: ['harlow'], cragholt: ['cragholt'],
  saltreach: ['saltreach'], mirefen: ['mirefen'], redrock: ['redrock'], ashen: ['ashen'], isles: ['isles'],
};
const TOWN_TUNES = { brookhollow: 'brookhollow', harlow: 'harlowtown', cragholt: 'forge', gullport: 'gullport', mirewatch: 'mirefen', dustwell: 'dustwell', emberwatch: 'emberwatch' };
const NIGHT_OK = new Set(['mirrormere', 'lantern', 'harlow', 'saltreach', 'redrock', 'isles']);
// Background wildlife per area: [sound, chance per second, day|night|any].
const AMBIENT = {
  mirrormere: [['bird', 0.12, 'day'], ['owl', 0.03, 'night']], lantern: [['bird', 0.1, 'day'], ['gull', 0.04, 'any']],
  harlow: [['bird', 0.08, 'day'], ['crow', 0.03, 'day'], ['owl', 0.03, 'night']], cragholt: [['crow', 0.02, 'day']],
  saltreach: [['gull', 0.07, 'day']], mirefen: [['frog', 0.12, 'any'], ['crow', 0.02, 'day']], redrock: [['crow', 0.015, 'day']],
  ashen: [], isles: [['bird', 0.1, 'day'], ['gull', 0.06, 'day']],
};
// How often each effect may repeat (seconds), so fast actions never pile up.
const GAP = { step: 0.22, hit: 0.06, chop: 0.15, mine: 0.15, coins: 0.15, click: 0.04, bird: 0.5, pickup: 0.06 };

export class GameAudio {
  constructor() {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* ignore */ }
    this.settings = { music: saved.music ?? 0.6, sfx: saved.sfx ?? 0.8, mute: !!saved.mute };
    this.ctx = null; this.cur = null; this.want = null; this.lastPlayed = {};
    this.scene = {}; this.combatUntil = 0; this.listener = { x: 0, z: 0 }; this.ambientT = 0; this.restUntil = 0;
    this._onTap = () => this.unlock();
    for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) addEventListener(ev, this._onTap, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend().catch(() => {}); else this.resume();
    });
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running'; }

  // Called on the first tap (and every later tap until audio is running).
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = this.ctx = new AC({ latencyHint: 'interactive' });
      // a silent blip inside the tap, which is what iOS needs to really start
      const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
      this.limiter = ctx.createDynamicsCompressor(); this.limiter.threshold.value = -6; this.limiter.ratio.value = 8; this.limiter.attack.value = 0.003; this.limiter.release.value = 0.2;
      this.limiter.connect(ctx.destination);
      this.musicBus = ctx.createGain(); this.musicBus.connect(this.limiter);
      this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.limiter);
      this.reverb = ctx.createConvolver(); this.reverb.buffer = reverbIR(ctx); this.reverb.connect(this.musicBus);
      this.sfxVerb = ctx.createGain(); this.sfxVerb.gain.value = 0.1; this.sfxVerb.connect(this.reverb);
      this.applyVolumes();
      this.loaded = new Set();
      loadSamples(ctx, ['harp', 'flute', 'fiddle', 'guitar', 'horn', 'bass', 'taiko']); // stings, and so the first fight starts at once
      this.timer = setInterval(() => this.tick(), 60);
    }
    this.resume();
  }
  resume() {
    if (!this.ctx || this.ctx.state === 'running' || document.hidden) return;
    this.ctx.resume().catch(() => {});
  }
  stopListening() { for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) removeEventListener(ev, this._onTap, { capture: true }); }

  // ---------- settings ----------
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* ignore */ } }
  applyVolumes() {
    if (!this.ctx) return; const t = this.ctx.currentTime, m = this.settings.mute ? 0 : 1;
    // perceptual curve so the slider feels even
    this.musicBus.gain.setTargetAtTime(Math.pow(this.settings.music, 1.6) * 0.8 * m, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(Math.pow(this.settings.sfx, 1.6) * m, t, 0.05);
  }
  setMusicVolume(v) { this.settings.music = Math.max(0, Math.min(1, v)); this.save(); this.applyVolumes(); }
  setSfxVolume(v) { this.settings.sfx = Math.max(0, Math.min(1, v)); this.save(); this.applyVolumes(); }
  setMute(on) { this.settings.mute = !!on; this.save(); this.applyVolumes(); }

  // ---------- music ----------
  // scene: { region, town, night, inn, cave, combat, boss }
  setScene(scene) { this.scene = scene; if (scene.combat || scene.boss) this.combatUntil = performance.now() + 6000; }
  setListener(x, z) { this.listener.x = x; this.listener.z = z; }

  pickTune() {
    const s = this.scene, now = performance.now();
    if (s.title) return 'brookhollow';
    if (s.boss) return 'boss';
    if (s.combat || now < this.combatUntil) return 'battle';
    if (s.cave) return 'caves';
    if (s.inn) return 'inn';
    if (s.region === 'lantern') return 'lantern';
    if (s.town && TOWN_TUNES[s.town]) return TOWN_TUNES[s.town];
    if (s.night && NIGHT_OK.has(s.region)) return 'night';
    const list = AREA_TUNES[s.region] || AREA_TUNES.mirrormere;
    if (this.cur && list.includes(this.cur.id)) return this.cur.id;
    return list[0];
  }

  tick() {
    if (!this.ready) return;
    const ctx = this.ctx, now = ctx.currentTime;
    const id = this.pickTune();
    if ((!this.cur || this.cur.id !== id) && !this.ensure(id)) { if (this.cur && !this.cur.dead) this.schedule(this.cur, now + 0.35); return; }
    if (!this.cur || this.cur.id !== id) {
      const urgent = id === 'battle' || id === 'boss';
      if (this.cur) this.fadeOut(this.cur, urgent ? 0.6 : 2.5);
      this.cur = this.start(id, now + (urgent ? 0.05 : 0.8), urgent ? 0.4 : 2.5);
    }
    this.schedule(this.cur, now + 0.35);
    this.ambient(0.06);
  }

  // Load a tune's instrument files first (a second or two the first time), then play.
  ensure(id) {
    if (this.loaded.has(id)) return true;
    if (!this.loading?.[id]) {
      (this.loading ||= {})[id] = performance.now();
      loadSamples(this.ctx, tuneInstruments(TUNES[id])).then(() => this.loaded.add(id));
    }
    if (performance.now() - this.loading[id] > 6000) this.loaded.add(id); // slow network: play with the built-in voices
    return this.loaded.has(id);
  }

  start(id, at, fadeIn) {
    const tune = TUNES[id]; const built = buildTune(tune);
    const bus = makeTuneBus(this.ctx, this.musicBus, this.reverb, tune);
    bus.out.gain.setValueAtTime(0.0001, at); bus.out.gain.linearRampToValueAtTime(1, at + fadeIn);
    return { id, tune, built, bus, spb: 60 / tune.bpm, t0: at, idx: 0, loop: 0 };
  }
  fadeOut(p, secs) {
    const t = this.ctx.currentTime; p.bus.out.gain.cancelScheduledValues(t); p.bus.out.gain.setValueAtTime(p.bus.out.gain.value, t);
    p.bus.out.gain.linearRampToValueAtTime(0.0001, t + secs);
    p.dead = true; setTimeout(() => p.bus.out.disconnect(), (secs + 3) * 1000);
  }
  schedule(p, until) {
    const { events, length } = p.built;
    for (;;) {
      if (p.idx >= events.length) {
        // End of a pass. Calm areas take a breather now and then, like the old games did.
        p.loop++; p.idx = 0;
        const calm = !['battle', 'boss', 'inn'].includes(p.id);
        const rest = calm && p.loop % 2 === 0 ? 12 + Math.random() * 18 : 0;
        p.t0 += length * p.spb + rest;
        // after a rest, move to the area's other tune if it has one
        const list = AREA_TUNES[this.scene.region];
        const next = list && list.length > 1 && list.includes(p.id) ? list[(list.indexOf(p.id) + 1) % list.length] : null;
        if (rest && next && this.ensure(next)) {
          this.fadeOut(p, 0.1); this.cur = this.start(next, p.t0, 0.5); return;
        }
        continue;
      }
      const e = events[p.idx];
      const t = p.t0 + swingBeat(e.beat, p.tune) * p.spb;
      if (t > until) break;
      if (t >= this.ctx.currentTime - 0.02) playEvent(this.ctx, p.bus, e, Math.max(t, this.ctx.currentTime), p.spb, p.tune);
      p.idx++;
    }
  }

  // ---------- sound effects ----------
  // name: key of SFX. opts.at = {x, z} makes it quieter with distance.
  sfx(name, opts = {}) {
    if (!this.ready || this.settings.mute || !SFX[name]) return;
    const nowMs = performance.now(); const gap = (GAP[name] ?? 0.05) * 1000;
    if (nowMs - (this.lastPlayed[name] || 0) < gap) return; this.lastPlayed[name] = nowMs;
    let vol = opts.vol ?? 1;
    if (opts.at) { const d = Math.hypot(opts.at.x - this.listener.x, opts.at.z - this.listener.z); vol *= Math.max(0, 1 - d / (opts.range || 28)); if (vol < 0.03) return; }
    const g = this.ctx.createGain(); g.gain.value = vol; g.connect(this.sfxBus); g.connect(this.sfxVerb);
    try { SFX[name](this.ctx, g, this.ctx.currentTime + 0.01, opts); } catch (e) { console.warn('sfx', name, e); }
    setTimeout(() => g.disconnect(), 4000);
  }
  // Short musical sting that dips the music under it.
  jingle(name) {
    if (!this.ready) return; const t = this.ctx.currentTime, mg = this.musicBus.gain, v = mg.value;
    mg.cancelScheduledValues(t); mg.setValueAtTime(v, t); mg.linearRampToValueAtTime(v * 0.3, t + 0.15); mg.setValueAtTime(v * 0.3, t + 1.8); mg.linearRampToValueAtTime(v, t + 3);
    this.sfx(name);
  }

  ambient(dt) {
    const s = this.scene; if (s.inn || s.cave || s.combat || !s.region) return;
    for (const [name, chance, when] of AMBIENT[s.region] || []) {
      if (when === 'day' && s.night) continue; if (when === 'night' && !s.night) continue;
      if (Math.random() < chance * dt) this.sfx(name, { vol: 0.35 + Math.random() * 0.35 });
    }
  }
}

export const MUSIC_LIST = Object.entries(TUNES).map(([id, t]) => ({ id, name: t.name, mood: t.mood }));
