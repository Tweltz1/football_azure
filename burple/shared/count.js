// Play counts for Burpaloo Run, Burpaloo Splat and Midnight Again: how many people play on a day, for how long and how
// far they get. Children play these games, so read this before changing anything:
// - Nothing is counted or sent until somebody says yes (Apple's rule 5.1.1, even for anonymous counts). They can change
//   their mind any time, and the game never depends on the answer.
// - A message never says who it is from. No name, no ID, no account, no device details. The phone itself remembers
//   "already counted today", so nobody needs an ID to be counted once. Never add one.
// - The website (/api/games/count in weltzcraft-site/_worker.js) only adds the numbers to that day's totals.
// The privacy pages of all three games describe exactly this. Change them first.
const APP = location.protocol === 'capacitor:', LOCAL = location.hostname === 'localhost' && !APP;
const URL_ = LOCAL || /(^|\.)weltzcraft\.com$/.test(location.hostname) ? '/api/games/count' : APP ? 'https://weltzcraft.com/api/games/count' : '';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// game: run, splat, midnight or midnight-web. played: did this phone already have progress before counts existed?
// card(yes, no): shows the question in the game's own style.
export function playCounts({ game, played, card }) {
  const KEY = 'plays-' + game, prefs = globalThis.Capacitor?.Plugins?.Preferences;
  let s = null, touched = 0, asking = false;
  const keep = () => { const v = JSON.stringify(s); try { localStorage.setItem(KEY, v); } catch { /* private window */ } prefs?.set({ key: KEY, value: v }); };
  const read = (v) => { try { const o = JSON.parse(v || 'null'); return o && typeof o === 'object' ? o : null; } catch { return null; } };
  // s.ok: yes, no or not asked. s.day: the last day this phone was counted. s.left: days whose numbers haven't gone yet.
  const on = () => !!URL_ && s?.ok === true;
  const box = () => (s.left[today()] ??= { s: 0, r: 0, m: [] });
  // Counts this phone once a day.
  function here() { if (!on() || document.hidden || s.day === today()) return; const b = box(); b.p = 1; if (!s.old) b.n = 1; s.old = true; s.day = today(); keep(); send(); }
  function send() {
    if (!on() || navigator.onLine === false) return;
    for (const [d, b] of Object.entries(s.left)) {
      delete s.left[d]; if (!b.p && !b.s && !b.r && !b.m.length) continue;
      fetch(URL_, { method: 'POST', body: JSON.stringify({ g: game, d, ...b }), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', mode: APP ? 'no-cors' : 'same-origin' }).catch(() => { if (!s.ok || s.left[d]) return; s.left[d] = b; keep(); });
    }
    keep();
  }
  for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { touched = Date.now(); }, { capture: true, passive: true });
  // Time only runs while the game is on screen and somebody has touched it in the last minute.
  setInterval(() => { if (on() && !document.hidden && Date.now() - touched < 60000) { here(); box().s += 5; } }, 5000);
  setInterval(send, 300000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) send(); else here(); }); addEventListener('pagehide', send);
  const loaded = (async () => {
    let v = null; try { v = read(localStorage.getItem(KEY)); } catch { /* private window */ }
    if (!v && prefs) v = read((await prefs.get({ key: KEY }).catch(() => null))?.value);
    s = { old: !!played, day: '', left: {}, ...v }; keep(); here();
  })();
  const set = (ok) => { s.ok = ok; if (!ok) s.left = {}; keep(); here(); };
  return {
    loaded, set, send, get on() { return on(); }, get usable() { return !!URL_; },
    // Asks once, after somebody has had a go at the game, then carries on with whatever they tapped.
    ask(then) { if (!URL_ || !s || s.ok !== undefined || asking) return then?.(); asking = true; const end = (ok) => () => { asking = false; set(ok); then?.(); }; card(end(true), end(false)); },
    // A run, street or ride finished.
    round() { if (on()) { here(); box().r++; keep(); } },
    // Somewhere new was reached for the first time: a place, a street or a chime.
    reached(n) { if (on()) { here(); box().m.push(n); keep(); } },
  };
}
export const ASK = {
  title: 'Can we count your games?',
  text: 'We’d like to add up how many people play each day, for how long, and how far they get. It never says who you are. The game is the same either way.',
  yes: 'Yes, count me', no: 'No thanks',
};

// The question and the on/off button for the two Burpaloo games.
export function askCard(yes, no) {
  const el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; }, d = document.createElement('div'), f = document.createElement('div');
  d.id = 'playq'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', ASK.title);
  d.style.cssText = 'position:absolute;inset:0;z-index:9;background:rgba(43,27,69,.55);display:grid;place-items:center;padding:calc(18px*var(--s))';
  f.style.cssText = 'width:100%;background:var(--paper);color:var(--ink);border-radius:calc(30px*var(--s));padding:calc(22px*var(--s));display:grid;gap:calc(12px*var(--s));justify-items:center;text-align:center';
  const h = el('h2', ASK.title); h.style.cssText = 'font:400 calc(26px*var(--s))/1.1 "Titan One","Baloo 2",sans-serif;margin:0';
  const p = el('p', ASK.text), q = el('p', 'You can change this any time from the pause screen.'); for (const x of [p, q]) x.style.cssText = 'margin:0;font-size:calc(17px*var(--s));line-height:1.35';
  // Both answers look the same on purpose.
  const b = [[ASK.yes, yes], [ASK.no, no]].map(([t, go]) => { const k = el('button', t); k.type = 'button'; k.style.cssText = 'width:100%;border:0;border-radius:99px;font:800 calc(18px*var(--s))/1 "Baloo 2",sans-serif;min-height:calc(52px*var(--s));background:var(--sun);color:var(--ink);box-shadow:none'; k.onclick = () => { d.remove(); go(); }; return k; });
  f.append(h, p, q, ...b); d.append(f); document.getElementById('stage').append(d);
}
export function countButton(b, C) { const t = () => { b.hidden = !C.usable; b.textContent = C.on ? 'Play counts are on' : 'Play counts are off'; }; b.onclick = () => { C.set(!C.on); t(); }; return t; }
