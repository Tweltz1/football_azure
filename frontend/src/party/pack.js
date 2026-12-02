// "Make your own questions": a host types inside jokes or family trivia on any phone or laptop, and the
// questions ride along in the game link (?pack=...), so nothing is stored on a server and nobody else sees
// them. The quiz mixes them in with ours; pass-and-play and the TV quiz both read the same link.
import { MASK } from './mashPrompts';

export const PACK_MAX = 20;
export const TEXT_MAX = 120;
export const ANSWER_MAX = 50;
const STORE = 'wg-my-pack';

/** Keeps a typed question or answer short and PG-13 (the same masked words as the Mash-up). */
export const cleanText = (text, max) => {
  let out = String(text || '').replace(/\s+/g, ' ').trim().slice(0, max);
  MASK.forEach((w) => {
    out = out.replace(new RegExp(`${w}\\w*`, 'gi'), (m) => `${m[0]}${'*'.repeat(Math.max(2, m.length - 1))}`);
  });
  return out;
};

/** A typed question becomes [text, right, wrong, wrong?, wrong?], or null when it isn't complete. */
export function cleanQuestion(q) {
  const text = cleanText(q?.text, TEXT_MAX);
  const right = cleanText(q?.right, ANSWER_MAX);
  const wrong = (q?.wrong || []).map((w) => cleanText(w, ANSWER_MAX)).filter(Boolean).slice(0, 3);
  if (!text || !right || wrong.length < 1) return null;
  if (wrong.some((w) => w.toLowerCase() === right.toLowerCase())) return null;
  return [text, right, ...wrong];
}

// UTF-8 safe base64url without TextEncoder (older TV browsers don't have it).
const toB64 = (s) => btoa(encodeURIComponent(s).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (s) => decodeURIComponent(Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')),
  (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));

/** { title, questions: [[text, right, ...wrong]] } -> the ?pack= value. */
export const encodePack = (pack) => toB64(JSON.stringify({ t: cleanText(pack.title, 40), q: pack.questions.slice(0, PACK_MAX) }));

/** The ?pack= value -> { title, questions }, cleaned again (links can be edited), or null. */
export function decodePack(value) {
  if (!value) return null;
  try {
    const raw = JSON.parse(fromB64(value));
    const questions = (Array.isArray(raw?.q) ? raw.q : [])
      .map((q) => (Array.isArray(q) ? cleanQuestion({ text: q[0], right: q[1], wrong: q.slice(2) }) : null))
      .filter(Boolean)
      .slice(0, PACK_MAX);
    return questions.length ? { title: cleanText(raw.t, 40) || 'Our questions', questions } : null;
  } catch (error) {
    return null;
  }
}

/** The pack in this page's link, if any. */
export const packFromLink = () => decodePack(new URLSearchParams(window.location.search).get('pack'));

export function loadDraft() {
  try { return JSON.parse(window.localStorage.getItem(STORE) || 'null'); } catch (error) { return null; }
}
export function saveDraft(draft) {
  try { window.localStorage.setItem(STORE, JSON.stringify(draft)); } catch (error) { /* private mode */ }
}

const shuffle = (list, rand) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Mixes the pack's questions into a picked list (same shape as pickQuestions gives), spread evenly through
 * the game. With more custom questions than spots, it's all custom.
 */
export function mixInPack(picked, pack, rand) {
  if (!pack?.questions?.length) return picked;
  const mine = shuffle(pack.questions, rand).slice(0, picked.length).map(([text, right, ...wrong]) => {
    const answers = shuffle([right, ...wrong], rand);
    return { text, answers, correct: answers.indexOf(right), level: 0, custom: true };
  });
  const out = picked.slice();
  const step = out.length / mine.length;
  mine.forEach((q, i) => {
    const at = Math.min(out.length - 1, Math.floor(i * step + step / 2));
    out[at] = { ...q, level: out[at]?.level || 0 };
  });
  return out;
}
