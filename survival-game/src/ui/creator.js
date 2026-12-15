import { NAME_RULE } from '../net/account.js';
import { SKINS, HAIRS, CLOTHES, DEFAULT_LOOK, HAIR_STYLES, BEARD_STYLES } from '../game/character.js';
import { REAL } from '../config.js';

// Character creator: pick a name and a look while your character stands in front of you.
// Used when a new character starts and again from the menu to change your look.

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined) e.setAttribute(k, v); }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
};
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const PANTS = [0x4a4038, 0x3a3028, 0x504a44, 0x3a3a44, 0x5a4a2a, 0x2a3a4a, 0x6a2a2a];
const BOOTS = [0x3a2a1e, 0x1e1a18, 0x6a4a2a, 0x4a4a4a];
const BODIES = [['Man', 'man'], ['Woman', 'woman'], ['Stocky', 'stocky']];
const HAIR_NAMES = { parted: 'Short', buzz: 'Cropped', none: 'Bald' };
const STYLES = HAIR_STYLES.map((s) => [HAIR_NAMES[s] || s[0].toUpperCase() + s.slice(1), s]);
const OUTFIT = [['Villager', 'peasant'], ['Ranger', 'ranger']], TONES = [['Green', 1], ['Dark', 2], ['Brown', 3]], HOODS = [['Hood down', 12], ['Hood up', 13]];
const BEARD = [['No beard', false], ...BEARD_STYLES.map((b) => [b === 'beard' ? 'Full beard' : b[0].toUpperCase() + b.slice(1), b])];
const BUILDS = [['Slim', 0.92], ['Medium', 1], ['Broad', 1.1]];
const HEIGHTS = [['Short', 0.94], ['Medium', 1], ['Tall', 1.06]];
// Names nobody may take, and words we do not allow inside a name.
const RESERVED = ['admin', 'moderator', 'hearthreach', 'weltzcraft', 'support', 'system', 'official'];
const BLOCKED = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagg', 'rape', 'nazi', 'hitler', 'penis', 'vagina', 'whore', 'slut', 'dick', 'cock', 'pussy', 'porn'];
export function nameProblem(name) {
  if (!NAME_RULE.test(name)) return 'Use 3 to 16 letters, numbers or spaces.';
  const flat = name.toLowerCase().replace(/[^a-z]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e');
  if (RESERVED.some((w) => flat.includes(w))) return 'That name is reserved. Try another.';
  if (BLOCKED.some((w) => flat.includes(w))) return 'That name is not allowed. Try another.';
  return null;
}

// opts: { name, askName, check(name) -> true | false | null, submit({ name, look }) -> throws on a taken name, title }
export function openCreator(game, opts) {
  return new Promise((resolve) => {
    const look = { ...DEFAULT_LOOK, ...(game.player.d.look || {}) };
    const apply = () => game.me.setLook(look);
    const before = game.titleView;
    game.titleView = { creator: true, fresh: true };
    document.body.classList.add('creating');

    const input = el('input', { type: 'text', maxlength: '16', placeholder: 'User name', autocomplete: 'off', autocapitalize: 'words', value: opts.name || '' });
    const state = el('p', { class: 'c-note' }, '3 to 16 letters, numbers or spaces. Other players will see it.');
    let checked = null, timer = null, seq = 0;
    const say = (t, kind) => { state.textContent = t; state.className = 'c-note' + (kind ? ' ' + kind : ''); };
    const verify = async () => {
      const name = input.value.trim().replace(/\s+/g, ' ');
      checked = null;
      const bad = nameProblem(name);
      if (bad) return say(name.length ? bad : '3 to 16 letters, numbers or spaces. Other players will see it.', name.length >= 3 ? 'bad' : '');
      if (name.toLowerCase() === (opts.name || '').toLowerCase()) { checked = name; return say('This is your name now.', 'good'); }
      say('Checking...');
      const mine = ++seq;
      const free = await opts.check(name);
      if (mine !== seq) return;
      if (free === false) return say(`${name} is taken. Try another.`, 'bad');
      checked = name;
      say(free ? `${name} is free.` : 'Could not check right now. You can still use it on this device.', free ? 'good' : '');
    };
    input.addEventListener('input', () => { clearTimeout(timer); checked = null; timer = setTimeout(verify, 350); });

    const row = (label, values, key, show) => {
      const wrap = el('div', { class: 'c-row' }, el('span', { class: 'c-label' }, label));
      const set = el('div', { class: 'c-set' });
      values.forEach((v) => {
        const val = Array.isArray(v) ? v[1] : v;
        const b = el('button', { class: 'c-opt' + (Array.isArray(v) ? ' text' : ''), type: 'button', 'aria-label': `${label} ${Array.isArray(v) ? v[0] : ''}`, onclick: () => {
          look[key] = val;
          apply(); for (const c of set.children) c.classList.remove('on'); b.classList.add('on');
          if (show) build();
        } }, Array.isArray(v) ? v[0] : '');
        if (!Array.isArray(v)) b.style.background = hex(v);
        if (look[key] === val) b.classList.add('on');
        set.append(b);
      });
      wrap.append(set);
      return wrap;
    };
    const rows = el('div', { class: 'c-rows' });
    const build = () => {
      rows.innerHTML = '';
      rows.append(row('Body', BODIES, 'body'), row('Skin', SKINS, 'skin'), row('Hair', STYLES, 'style'), row('Hair colour', HAIRS, 'hair'), row('Beard', BEARD, 'beard'), ...(REAL ? [row('Clothes', OUTFIT, 'outfit', true), ...(look.outfit === 'ranger' ? [row('Cloth', TONES, 'tone'), row('Hood', HOODS, 'extras')] : [])] : []), row('Top', CLOTHES, 'shirt'), row('Trousers', PANTS, 'pants'), row('Boots', BOOTS, 'boots'), row('Build', BUILDS, 'build'), row('Height', HEIGHTS, 'tall'));
    };
    if (!HAIRS.includes(look.hair)) look.hair = HAIRS[1];
    look.tall ||= 1; look.hairOn = true; look.outfit ||= 'peasant'; look.tone ||= 1; look.extras = look.extras & 1 ? 13 : 12;
    if (REAL && !HAIR_STYLES.includes(look.style)) look.style = HAIR_STYLES[0];
    build(); apply();

    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const shuffle = el('button', { class: 'c-btn', type: 'button', onclick: () => {
      Object.assign(look, { body: pick(BODIES)[1], style: pick(STYLES)[1], beard: Math.random() < 0.25, skin: pick(SKINS), hair: pick(HAIRS), shirt: pick(CLOTHES), pants: pick(PANTS), boots: pick(BOOTS), build: pick(BUILDS)[1], tall: pick(HEIGHTS)[1] });
      apply(); build();
    } }, 'Random');
    const turn = el('button', { class: 'c-btn', type: 'button', onclick: () => { game.titleView.spin = (game.titleView.spin || 0) + Math.PI / 2; } }, 'Turn');
    const go = el('button', { class: 'c-btn primary', type: 'button', onclick: async () => {
      let name = opts.name;
      if (opts.askName) {
        clearTimeout(timer);
        if (!checked) await verify();
        if (!checked) { input.focus(); return; }
        name = checked;
      }
      go.disabled = true; go.style.opacity = 0.6;
      try {
        await opts.submit({ name, look: { ...look } });
        box.remove(); document.body.classList.remove('creating');
        game.titleView = before && !before.creator ? null : null;
        game.cam.first = true; game.envT = 0;
        resolve({ name, look });
      } catch (e) { go.disabled = false; go.style.opacity = 1; say(e.message, 'bad'); checked = null; }
    } }, opts.done || 'Start');
    const cancel = opts.cancel ? el('button', { class: 'c-btn', type: 'button', onclick: () => { game.me.setLook({ ...DEFAULT_LOOK, ...(game.player.d.look || {}) }); box.remove(); document.body.classList.remove('creating'); game.titleView = null; game.cam.first = true; game.envT = 0; resolve(null); } }, 'Cancel') : null;

    const box = el('div', { id: 'creator' },
      el('div', { class: 'c-card' },
        el('h2', {}, opts.title || 'Create your character'),
        opts.askName ? el('div', { class: 'c-name' }, input, state) : null,
        rows,
        el('div', { class: 'c-actions' }, shuffle, turn, cancel, go)));
    document.body.append(box);
  });
}
