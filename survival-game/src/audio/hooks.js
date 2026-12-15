// Connects the audio to the game without changing game code: it listens to the game's
// own methods and messages, so the music follows you and actions make sounds.
import { GameAudio } from './index.js';
import { TOWNS, BUILDINGS } from '../data/world.js';

const VOICE = { toad: 'frog', hare: 'hare', boar: 'boar', wolf: 'growl', crab: 'crab', troll: 'troll', golem: 'golem', lurker: 'lurker', scorpion: 'scorpion', knight: 'human', tyrant: 'dragon', dragon: 'dragon', human: 'human', bear: 'growl', cat: 'growl', beetle: 'scorpion', bird: 'gull', deer: 'deer', goat: 'goat', seal: 'seal', wisp: 'wisp' };
const voiceOf = (m) => (m.id === 'witch' ? 'witch' : VOICE[m.def?.look] || null);
const INNS = BUILDINGS.filter((b) => b.type === 'inn');

// Message text -> sound. Covers every action without touching the action code.
const MESSAGE_SOUNDS = [
  [/^Errand done/, 'errandpaid'],
  [/^The carriage rolls/, 'coach'],
  [/^The cart rattles/, 'cart'],
  [/^You mine some/, 'rockbreak'],
  [/^You catch /, 'splash'],
  [/^You cast out/, 'cast'],
  [/burn/i, 'burn'],
  [/^You (make|smith|smelt|craft|spin|tan|cut|fletch)/, 'pickup'],
  [/^You eat /, 'eat'],
  [/^The fire catches/, 'fire'],
  [/^You fill the jug/, 'splash'],
  [/^You pick some/, 'pickup'],
  [/^Sold for/, 'coins'],
  [/^You (need|have no|can't|don't have)|^Your pack is full|^Nothing interesting|^There is (only|no)/, 'error'],
  [/knocked out/, 'death'],
];

export function attachAudio(game) {
  const audio = new GameAudio();
  game.audio = audio;
  game.sfx = (name, opts) => audio.sfx(name, opts);
  const ui = game.ui;
  const wrap = (obj, key, after) => { const orig = obj[key]; if (typeof orig !== 'function') return; obj[key] = function (...a) { const r = orig.apply(this, a); try { after.apply(this, [r, ...a]); } catch (e) { console.warn('audio hook', key, e); } return r; }; };

  // ---- messages, level ups, quests, region names ----
  wrap(ui, 'message', (r, text) => { if (typeof text !== 'string') return; for (const [re, s] of MESSAGE_SOUNDS) if (re.test(text)) { audio.sfx(s); break; } });
  wrap(ui, 'levelUp', () => audio.jingle('levelup'));
  wrap(ui, 'questComplete', () => audio.jingle('questdone'));
  wrap(ui, 'regionToast', () => { if (game.time > 5) audio.sfx('discover', { vol: 0.8 }); });
  wrap(ui, 'openBank', () => audio.sfx('chest'));
  wrap(ui, 'openShop', () => audio.sfx('coins', { vol: 0.6 }));
  wrap(ui, 'buy', () => audio.sfx('coins'));
  wrap(ui, 'openTab', () => audio.sfx('open', { vol: 0.6 }));
  wrap(ui, 'hitsplat', (r, target, dmg, onPlayer) => {
    if (dmg > 0) audio.sfx(onPlayer ? 'hurt' : (game.combat?.magic ? 'spellHit' : game.combat?.ranged ? 'arrowHit' : 'hit'));
    else audio.sfx('block');
  });
  // Music and sound sliders at the top of the Menu tab.
  wrap(ui, 'renderMenu', () => {
    const list = ui.panel.querySelector('.menu-list'); if (!list) return;
    list.prepend(volumeRow('Music', audio.settings.music, (v) => audio.setMusicVolume(v)), volumeRow('Sound effects', audio.settings.sfx, (v) => { audio.setSfxVolume(v); audio.sfx('pickup'); }));
  });

  // ---- actions ----
  // Each kind of work has its own sound.
  const ACT = { chop: 'chop', mine: 'mine', fish: 'ripple', pick: 'pickup', cook: 'cook', smelt: 'smelt', smith: 'smith', light: 'strike' };
  const STATION = { spinning_wheel: 'spin', tanner: 'scrape', loom: 'spin' };
  const handwork = (act) => { const id = act.recipe?.id || ''; return /cloth|thread|bowstring/.test(id) ? 'spin' : /leather|hide|robe|_body|_legs|_hands|_feet|_head/.test(id) ? 'scrape' : /ring|sapphire|emerald|ruby|jade|garnet|topaz|sparks|diamond/.test(id) ? 'smith' : 'whittle'; };
  wrap(game, 'startActivity', (r, act, ent) => {
    const a = game.activity; if (!a) return;
    const sound = act.anim === 'craft' ? (STATION[ent?.res] || handwork(act)) : ACT[act.anim] || 'whittle';
    const vol = sound === 'ripple' ? 0.6 : sound === 'smith' && act.recipe?.id?.match(/ring|sparks|sapphire|emerald|ruby|jade|garnet|topaz|diamond/) ? 0.4 : 1;
    const tick = a.tick;
    a.tick = function (...x) { if (game.activity === a) audio.sfx(sound, { vol }); return tick.apply(this, x); };
  });
  // Lighting a fire sets its own activity rather than calling startActivity.
  wrap(game, 'lightFire', () => { if (game.activity?.anim === 'light') audio.sfx('strike'); });
  // Errands: taking one on (the giver's reply) and being paid.
  wrap(ui, 'dialog', (r, d) => { const l = d?.lines?.[0] || ''; if (/^Good\. I will be right here|^Good hunting\. I will be right here/.test(l)) audio.sfx('errand'); });
  wrap(game, 'shoot', (r, m, color, size) => audio.sfx(size > 0.2 ? 'spell' : 'bow'));
  wrap(game, 'attack', (r, m) => { const v = m && voiceOf(m); if (v) audio.sfx(v, { at: m, vol: 0.8 }); if (!game.combat?.ranged && !game.combat?.magic) audio.sfx('swing', { vol: 0.6 }); });
  wrap(game, 'killMonster', (r, m) => { const v = voiceOf(m); if (v && v !== 'human') audio.sfx(v, { at: m, vol: 0.6 }); });
  wrap(game, 'takeGround', () => audio.sfx('pickup'));
  wrap(game, 'teleport', () => { if (game.time > 3) audio.sfx('teleport', { vol: 0.6 }); });

  // ---- every frame: scene for the music, footsteps, nearby creatures ----
  let stepDist = 0, lastX = null, lastZ = null, creatureT = 0, sceneT = 0, fireT = 0;
  wrap(game, 'update', (r, dt) => {
    if (!audio.ready) return;
    const p = game.pos; audio.setListener(p.x, p.z);
    // footsteps
    if (lastX != null && (game.me?.state === 'walk' || game.me?.state === 'run')) {
      stepDist += Math.hypot(p.x - lastX, p.z - lastZ);
      const stride = game.me.state === 'run' ? 2.1 : 1.5;
      if (stepDist > stride) { stepDist = 0; audio.sfx('step', { surface: surfaceAt(game), vol: game.me.state === 'run' ? 0.9 : 0.7 }); }
    }
    lastX = p.x; lastZ = p.z;
    // scene for music (a few times a second is plenty)
    sceneT -= dt;
    if (sceneT <= 0) {
      sceneT = 0.25;
      const fighting = game.combat?.m && !game.combat.m.dead ? game.combat.m : (game.entities?.monsters || []).find((m) => m.target === game && !m.dead);
      const region = game.region === 'isle' ? 'lantern' : game.region;
      const town = TOWNS.find((t) => Math.hypot(t.x - p.x, t.z - p.z) < 95)?.id;
      const inn = INNS.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 9);
      audio.setScene({ title: !!game.titleView, region, town, inn, night: (game.stage?.nightAmt || 0) > 0.55, cave: !!game.inCave, combat: !!fighting, boss: !!(fighting && (fighting.def.boss || fighting.def.look === 'dragon')) });
    }
    // campfires and cooking fires crackle when you're close
    fireT -= dt;
    if (fireT <= 0) {
      fireT = 1.1;
      const near = (game.fires || []).some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 9) || (game.entities?.list || []).some((e) => (e.res === 'campfire' || e.res === 'range') && Math.abs(e.x - p.x) < 9 && Math.abs(e.z - p.z) < 9);
      if (near) audio.sfx('crackle', { vol: 0.55 });
    }
    // creatures nearby call out now and then
    creatureT -= dt;
    if (creatureT <= 0) {
      creatureT = 1;
      for (const m of game.entities?.monsters || []) {
        if (m.dead || !m.obj?.visible) continue;
        const d = Math.hypot(m.x - p.x, m.z - p.z); if (d > 24) continue;
        const v = voiceOf(m); if (!v || v === 'human') continue;
        const chance = v === 'growl' && (game.stage?.nightAmt || 0) > 0.6 ? 0.03 : 0.025;
        if (Math.random() < chance) audio.sfx(v === 'growl' && Math.random() < 0.4 && (game.stage?.nightAmt || 0) > 0.6 ? 'wolf' : v, { at: m, vol: 0.7 });
      }
    }
  });
  return audio;
}

function surfaceAt(game) {
  const p = game.pos;
  if (TOWNS.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 45)) return 'stone';
  return ({ cragholt: 'snow', frosthelm: 'snow', redrock: 'sand', ashen: 'stone', saltreach: 'sand' })[game.region] || 'grass';
}

function volumeRow(label, value, onChange) {
  const row = document.createElement('label'); row.className = 'row audio-row';
  const name = document.createElement('span'); name.textContent = label; name.style.minWidth = '7.2em';
  const pct = document.createElement('span'); pct.className = 'muted'; pct.style.minWidth = '2.6em'; pct.style.textAlign = 'right'; pct.textContent = value > 0 ? Math.round(value * 100) + '%' : 'Off';
  const input = document.createElement('input'); input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '5'; input.value = String(Math.round(value * 100));
  input.setAttribute('aria-label', label + ' volume');
  Object.assign(input.style, { flex: '1', margin: '0 12px', accentColor: '#c8a040', minWidth: '90px' });
  input.addEventListener('input', () => { const v = +input.value / 100; pct.textContent = v > 0 ? input.value + '%' : 'Off'; onChange(v); });
  for (const ev of ['pointerdown', 'touchstart']) input.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  row.append(name, input, pct);
  return row;
}
