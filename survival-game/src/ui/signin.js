import { NAME_RULE } from '../net/account.js';
import { GAME_NAME } from '../config.js';
import { PlayerState, SAVE_KEY, newSave } from '../game/state.js';

// Title screen: sign in (Apple, Google, email) or play on this device only.
// Resolves once the player is in the world with the right save.

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined) e.setAttribute(k, v); }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
};

export async function titleScreen(game, account) {
  const params = new URLSearchParams(location.search);
  const box = el('div', { class: 'card' });
  const brand = el('div', { class: 'brand' },
    el('div', { class: 'mark', 'aria-hidden': 'true' }),
    el('h1', {}, GAME_NAME),
    el('p', { class: 'tag' }, 'Chop, fish, forge and quest across an open world.'));
  const wrap = el('div', { id: 'title' }, brand, box);
  document.body.append(wrap);
  document.body.classList.add('titling');
  game.titleView = { fresh: true };
  const show = (...kids) => { box.innerHTML = ''; box.append(...kids); };
  const note = (t, bad) => el('p', { class: bad ? 'note bad' : 'note' }, t);
  const busy = (btn, on) => { btn.disabled = on; btn.style.opacity = on ? 0.6 : 1; };

  let user = null;
  try { user = await account.restore(); } catch (e) { /* offline: play locally */ }
  history.replaceState(null, '', location.pathname); // drop sign-in codes from the address bar

  return new Promise((resolve) => {
    const done = () => { wrap.classList.add('out'); document.body.classList.remove('titling'); game.titleView = null; game.envT = 0; game.cam.first = true; setTimeout(() => wrap.remove(), 500); resolve(); };

    const enterGuest = () => {
      const d = PlayerState.peek(SAVE_KEY);
      if (d) game.adopt(d, SAVE_KEY); else game.player.key = SAVE_KEY;
      game.account = null; done();
    };

    // Signed in: load the account's save, or make a character for it.
    const enterAccount = async () => {
      show(note('Loading your character...'));
      let row;
      try { row = await account.load(); } catch (e) { return show(note(e.message, true), el('button', { class: 'tbtn', onclick: enterAccount }, 'Try again'), el('button', { class: 'link', onclick: enterGuest }, 'Play without an account')); }
      const key = SAVE_KEY + ':' + account.user.id;
      if (row) {
        const local = PlayerState.peek(key);
        const cloud = row.data;
        const use = local && (local.savedAt || 0) > (cloud.savedAt || 0) ? local : cloud;
        use.name = row.name || use.name;
        account.hasRow = true;
        game.account = account;
        game.adopt(use, key);
        game.save(true);
        return done();
      }
      return nameStep(key);
    };

    const nameStep = (key) => {
      const guest = PlayerState.peek(SAVE_KEY);
      const input = el('input', { type: 'text', maxlength: '16', placeholder: 'Character name', autocomplete: 'off', autocapitalize: 'words' });
      const msg = note('3 to 16 letters or numbers. Other players will see it.');
      const bring = guest && (guest.playSeconds || 0) > 30;
      const go = el('button', { class: 'tbtn primary', onclick: async () => {
        const name = input.value.trim().replace(/\s+/g, ' ');
        if (!NAME_RULE.test(name)) { msg.replaceWith(note('Use 3 to 16 letters, numbers or spaces.', true)); return; }
        busy(go, true);
        const save = bring ? { ...guest } : newSave(name);
        save.name = name;
        try {
          await account.create(name, save);
          account.hasRow = true; game.account = account;
          game.adopt(save, key);
          done();
        } catch (e) { busy(go, false); box.querySelector('.note')?.replaceWith(note(e.message, true)); }
      } }, 'Start');
      show(el('p', {}, 'Name your character'), input, msg, bring ? note('Your progress on this device comes with you.') : null, go);
      input.focus();
    };

    const emailStep = (mode = 'in') => {
      const email = el('input', { type: 'email', placeholder: 'Email', autocomplete: 'email' });
      const pass = el('input', { type: 'password', placeholder: 'Password', autocomplete: mode === 'in' ? 'current-password' : 'new-password' });
      const msg = el('div');
      const go = el('button', { class: 'tbtn primary', onclick: async () => {
        busy(go, true); msg.innerHTML = '';
        try {
          if (mode === 'in') { await account.signInEmail(email.value.trim(), pass.value); return enterAccount(); }
          const r = await account.signUpEmail(email.value.trim(), pass.value);
          if (r === 'confirm') return show(note('Check your email and tap the link to confirm. It brings you back here.'), el('button', { class: 'tbtn', onclick: () => emailStep('in') }, 'I confirmed it'));
          return enterAccount();
        } catch (e) { msg.append(note(e.message, true)); busy(go, false); }
      } }, mode === 'in' ? 'Sign in' : 'Create account');
      show(email, pass, msg, go,
        el('button', { class: 'link', onclick: () => emailStep(mode === 'in' ? 'up' : 'in') }, mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'),
        mode === 'in' ? el('button', { class: 'link', onclick: async () => {
          if (!email.value.includes('@')) { msg.innerHTML = ''; msg.append(note('Type your email first.', true)); return; }
          try { await account.resetPassword(email.value.trim()); msg.innerHTML = ''; msg.append(note('We sent you a link to set a new password.')); } catch (e) { msg.innerHTML = ''; msg.append(note(e.message, true)); }
        } }, 'Forgot password') : null,
        el('button', { class: 'link', onclick: start }, 'Back'));
      email.focus();
    };

    const setPassword = () => {
      const pass = el('input', { type: 'password', placeholder: 'New password', autocomplete: 'new-password' });
      const go = el('button', { class: 'tbtn primary', onclick: async () => {
        try { await account.setPassword(pass.value); enterAccount(); } catch (e) { box.querySelector('.note')?.remove(); go.before(note(e.message, true)); }
      } }, 'Save password');
      show(el('p', {}, 'Choose a new password'), pass, go);
    };

    const start = () => {
      show(
        el('button', { class: 'tbtn apple', onclick: () => account.signInWith('apple') }, appleLogo(), 'Continue with Apple'),
        el('button', { class: 'tbtn', onclick: () => account.signInWith('google') }, 'Continue with Google'),
        el('button', { class: 'tbtn', onclick: () => emailStep('in') }, 'Continue with email'),
        el('button', { class: 'link', onclick: enterGuest }, 'Play without an account'),
        el('p', { class: 'sub' }, 'Signing in keeps your character on every device.'),
        el('p', { class: 'fine' }, 'By playing you agree to the ', el('a', { href: '/terms', target: '_blank' }, 'terms'), ' and ', el('a', { href: 'privacy.html', target: '_blank' }, 'privacy policy'), '. You must be 13 or older to make an account.'));
    };

    if (user && params.has('set-password')) setPassword();
    else if (user) enterAccount();
    else start();
  });
}

// Apple's own glyph (SF Symbols "apple.logo" outline), never a hand-drawn one.
function appleLogo() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 814 1000'); svg.setAttribute('class', 'alogo'); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('fill', 'currentColor');
  p.setAttribute('d', 'M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z');
  svg.append(p);
  return svg;
}
