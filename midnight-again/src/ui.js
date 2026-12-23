import { wake, sfx } from './audio.js';

// ---- Small page helpers. Text always goes in as text, never as HTML ----
export const UI = { card: null, sayE: null };
export const ui = document.getElementById('ui');
export const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k === 'class' ? (e.className = v) : v !== false && v != null && e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat().filter((k) => k != null && k !== false)); return e; };
export const icon = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const [k, v] of Object.entries({ d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v); s.append(p); return s; };
export const IC = { zoom: 'M10.5 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13M15.200 15.200L20 20M7.800 10.500h5.400', wind: 'M4 5v5h5M4.600 10A8.200 8.200 0 1 1 4 14M12 8v5l3 2', menu: 'M5 7h14M5 12h14M5 17h14', x: 'M6 6l12 12M18 6L6 18', wave: 'M8 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4.500-1.500-6-4.500L3.500 12.500a1.500 1.500 0 0 1 2.600-1.400L8 13.500', map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14', mask: 'M4 8c3-2 5-1 8-1s5-1 8 1c0 6-2 10-5 10-1.500 0-2-2-3-2s-1.500 2-3 2c-3 0-5-4-5-10zM8 11.500h2M14 11.500h2' };
export const btn = (text, cls, fn, more = {}) => h('button', { class: cls, type: 'button', onclick: () => { wake(); sfx('tap'); fn(); }, ...more }, text);
export const closeCard = () => { UI.card?.remove(); UI.card = null; };
export const card = (...kids) => { const s = h('div', { class: 'sheet' }, h('div', { class: 'card scroll', role: 'dialog' }, ...kids)); closeCard(); ui.append(s); UI.card = s; s.querySelector('button:not(.x, .lan), input')?.focus({ preventScroll: true }); return s; };
export const cardTop = (title, close) => h('div', { class: 'top' }, h('h2', {}, title), close && h('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: () => { sfx('tap'); close(); } }, icon(IC.x)));
let sayT;
export function say(text, secs = 5, violet = false) { UI.sayE?.remove(); UI.sayE = null; clearTimeout(sayT); if (!text) return; UI.sayE = h('div', { class: 'say' + (violet ? ' v' : ''), role: 'status' }, h('span', {}, text)); ui.append(UI.sayE); sayT = setTimeout(() => { UI.sayE?.remove(); UI.sayE = null; }, secs * 1000); }
