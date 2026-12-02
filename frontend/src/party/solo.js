// Logic for the games you can play without a TV or a group: the Daily 5 quiz (one set of questions a day,
// the same for everyone, with a streak) and pass-and-play on one phone. Pure functions so they can be tested.
import { pickQuestions } from './quizQuestions';
import { season } from './season';
import { mixInPack } from './pack';

export const DAILY_COUNT = 5;
const STORE = 'wg-daily';

export const mulberry = (seed) => {
  let r = seed | 0;
  return () => {
    r = (r + 0x6D2B79F5) | 0;
    let t = r;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h | 0;
};

/** The local calendar day, e.g. '2026-12-02'. */
export const dayKey = (date = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
};

const prevDay = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

/** Today's five questions: the same for everyone on the same day, in this season's theme, easy to hard. */
export const dailyQuestions = (key = dayKey(), date = new Date()) => pickQuestions(mulberry(hash(`daily:${key}`)), DAILY_COUNT, [], season(date));

/** Saved daily results: { days: { [key]: [true, false, ...] }, streak, best, last }. */
export function loadDaily() {
  try {
    const v = JSON.parse(window.localStorage.getItem(STORE) || 'null');
    return v && typeof v === 'object' ? { days: {}, streak: 0, best: 0, last: null, ...v } : { days: {}, streak: 0, best: 0, last: null };
  } catch (error) {
    return { days: {}, streak: 0, best: 0, last: null };
  }
}

/** Records today's answers (right/wrong list) and moves the streak: playing on back-to-back days keeps it. */
export function recordDaily(saved, key, marks) {
  if (saved.days[key]) return saved;
  const streak = saved.last === prevDay(key) ? saved.streak + 1 : 1;
  const days = { ...saved.days, [key]: marks };
  // Keep the last 60 days.
  Object.keys(days).sort().slice(0, -60).forEach((k) => { delete days[k]; });
  return { days, streak, best: Math.max(saved.best || 0, streak), last: key };
}

export function saveDaily(saved) {
  try { window.localStorage.setItem(STORE, JSON.stringify(saved)); } catch (error) { /* private mode */ }
}

/** The streak to show today: it's broken once a whole day was missed. */
export const liveStreak = (saved, key = dayKey()) => (saved.last === key || saved.last === prevDay(key) ? saved.streak : 0);

/** The text people paste in a group chat: squares for right and wrong, the streak and the link. */
export const shareLine = (key, marks, streak) => `Weltzcraft Games Daily 5 · ${key}\n${marks.map((m) => (m ? '🟩' : '🟥')).join('')} ${marks.filter(Boolean).length}/${marks.length}${streak > 1 ? ` · 🔥${streak}` : ''}\nhttps://hood-league.com/daily`;

/** Pass-and-play: 2 to 8 players take turns on one phone, each with their own question. */
export function newPassGame(names, { rounds = 3, seed = Date.now(), pack = null, date = new Date() } = {}) {
  const players = names.map((n) => String(n || '').trim().slice(0, 14)).filter(Boolean).slice(0, 8);
  const rand = mulberry(seed);
  const count = players.length * rounds;
  const questions = mixInPack(pickQuestions(rand, count, [], season(date)), pack, rand);
  return { players, scores: players.map(() => 0), questions, turn: 0, picked: null, done: questions.length === 0 };
}

export const passWhoseTurn = (g) => g.players[g.turn % g.players.length];

/** The current player answers; returns a new game state with the answer shown. */
export function passAnswer(g, choice) {
  if (g.done || g.picked != null) return g;
  const q = g.questions[g.turn];
  const scores = g.scores.slice();
  if (choice === q.correct) scores[g.turn % g.players.length] += 1;
  return { ...g, scores, picked: choice };
}

/** On to the next player's question (or the end). */
export function passNext(g) {
  if (g.picked == null) return g;
  const turn = g.turn + 1;
  return { ...g, turn, picked: null, done: turn >= g.questions.length };
}

/** Final standings, best first: [{ name, score, rank }]. */
export function passStandings(g) {
  const rows = g.players.map((name, i) => ({ name, score: g.scores[i] })).sort((a, b) => b.score - a.score);
  return rows.map((r) => ({ ...r, rank: rows.findIndex((x) => x.score === r.score) + 1 }));
}
