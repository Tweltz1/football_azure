// Every game the TV can host. Each one is a pure engine (state on the TV, ticked every frame), a TV
// stage, a phone screen and an animated how-to-play intro. Lobby details live in meta.js.

import * as candle from '../lastCandle';
import * as quiz from './quiz';
import * as mash from './mash';
import * as hallway from './hallway';
import * as mask from './mask';
import * as trot from './turkeyTrot';
import * as rush from './giftRush';
import * as countdown from './countdown';
import * as admirer from './admirer';
import * as rainbow from './rainbowRun';
import * as egg from './eggHunt';
import * as fireworks from './fireworks';
import CandleStage from './CandleStage';
import CandlePhone from './CandlePhone';
import CandleHowTo, { HOWTO_MS as CANDLE_HOWTO_MS } from './CandleHowTo';
import QuizStage from './QuizStage';
import QuizPhone from './QuizPhone';
import QuizHowTo, { HOWTO_MS as QUIZ_HOWTO_MS } from './QuizHowTo';
import MashStage from './MashStage';
import MashPhone from './MashPhone';
import MashHowTo, { HOWTO_MS as MASH_HOWTO_MS } from './MashHowTo';
import HallwayStage from './HallwayStage';
import HallwayPhone from './HallwayPhone';
import HallwayHowTo, { HOWTO_MS as HALLWAY_HOWTO_MS } from './HallwayHowTo';
import MaskStage from './MaskStage';
import MaskPhone from './MaskPhone';
import MaskHowTo, { HOWTO_MS as MASK_HOWTO_MS } from './MaskHowTo';
import TrotStage from './TrotStage';
import TrotPhone from './TrotPhone';
import TrotHowTo, { HOWTO_MS as TROT_HOWTO_MS } from './TrotHowTo';
import RushStage from './RushStage';
import RushPhone from './RushPhone';
import RushHowTo, { HOWTO_MS as RUSH_HOWTO_MS } from './RushHowTo';
import CountdownStage from './CountdownStage';
import CountdownPhone from './CountdownPhone';
import CountdownHowTo, { HOWTO_MS as COUNTDOWN_HOWTO_MS } from './CountdownHowTo';
import AdmirerStage from './AdmirerStage';
import AdmirerPhone from './AdmirerPhone';
import AdmirerHowTo, { HOWTO_MS as ADMIRER_HOWTO_MS } from './AdmirerHowTo';
import RainbowStage from './RainbowStage';
import RainbowPhone from './RainbowPhone';
import RainbowHowTo, { HOWTO_MS as RAINBOW_HOWTO_MS } from './RainbowHowTo';
import EggStage from './EggStage';
import EggPhone from './EggPhone';
import EggHowTo, { HOWTO_MS as EGG_HOWTO_MS } from './EggHowTo';
import FireworksStage from './FireworksStage';
import FireworksPhone from './FireworksPhone';
import FireworksHowTo, { HOWTO_MS as FIREWORKS_HOWTO_MS } from './FireworksHowTo';
import { GAME_META, HOLIDAY_GAME, isPlayable, metaFor } from './meta';
import { packFromLink } from '../pack';

// The TV remembers which quiz questions it has shown, so the next game picks fresh ones first.
const SEEN_KEY = 'lq-seen';
const loadSeenQuestions = () => {
  try { return JSON.parse(window.localStorage.getItem(SEEN_KEY) || '[]'); } catch (error) { return []; }
};
const saveSeenQuestions = (texts) => {
  try {
    const all = loadSeenQuestions().filter((t) => !texts.includes(t)).concat(texts);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(all.slice(-400)));
  } catch (error) { /* private mode */ }
};

const query = () => new URLSearchParams(window.location.search);

const ENGINES = {
  candle: {
    create(players, seed, now) {
      const g = candle.createGame(players, seed, now);
      candle.skipToNight(g, Number(query().get('night')), now);
      return g;
    },
    tick: candle.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'play') candle.play(g, cid, Number(msg.slot), now);
      if (msg.type === 'soul') candle.soul(g, cid, now);
      if (msg.type === 'trash') candle.trash(g, cid, Number(msg.slot), now);
    },
    over: (g) => g.phase === 'won' || g.phase === 'lost',
    sceneKey: (g) => `${g.phase === 'night' ? 'intro' : g.phase}${g.night}`,
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    phone: candle.phoneView,
    result: (g, cid) => ({ score: g.score, awards: candle.awards(g).filter((a) => a.cid === cid).map((a) => a.title), stats: g.stats[cid] }),
    addPlayer: candle.addPlayer,
    seen: candle.seen,
    intensity(g, now) {
      const len = candle.NIGHTS[g.night - 1]?.length || 120000;
      const into = g.phase === 'night' ? Math.min(1, (now - g.phaseAt) / len) : 0;
      return Math.min(1, ((g.night - 1) + into) / 2.6 + (g.monsters?.some((m) => m.boss) ? 0.2 : 0));
    },
    Stage: CandleStage,
    Phone: CandlePhone,
    HowTo: CandleHowTo,
    howToMs: CANDLE_HOWTO_MS,
  },
  quiz: {
    create(players, seed, now) {
      const g = quiz.createQuiz(players, seed, now, Number(query().get('questions')) || quiz.QUESTION_COUNT, loadSeenQuestions(), packFromLink());
      saveSeenQuestions(g.questions.map((q) => q.text));
      return g;
    },
    tick: quiz.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'answer') quiz.answer(g, cid, Number(msg.choice), now);
    },
    over: quiz.isOver,
    sceneKey: (g) => (['round', 'scores', 'final'].includes(g.phase) ? `${g.phase}${g.index}` : `play${quiz.roundOf(g.index)}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => g.index / Math.max(1, g.questions.length - 1),
    phone: quiz.phoneView,
    result(g, cid) {
      const me = quiz.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        right: g.stats[cid]?.right || 0,
        total: g.questions.length,
        awards: quiz.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: quiz.addPlayer,
    seen: quiz.seen,
    Stage: QuizStage,
    Phone: QuizPhone,
    HowTo: QuizHowTo,
    howToMs: QUIZ_HOWTO_MS,
  },
  mash: {
    create: mash.createMash,
    tick: mash.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'write') mash.write(g, cid, String(msg.text || ''), now);
      if (msg.type === 'vote') mash.vote(g, cid, String(msg.pick || ''), now);
    },
    over: mash.isOver,
    sceneKey: (g) => (['vote', 'reveal', 'skip'].includes(g.phase) ? `match${g.round}` : `${g.phase}${g.round}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.round + (g.matchups?.length ? g.current / g.matchups.length : 0)) / (mash.ROUNDS.length - 0.5)),
    phone: mash.phoneView,
    result(g, cid) {
      const me = mash.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        votes: g.stats[cid]?.votes || 0,
        awards: mash.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: mash.addPlayer,
    seen: mash.seen,
    Stage: MashStage,
    Phone: MashPhone,
    HowTo: MashHowTo,
    howToMs: MASH_HOWTO_MS,
  },
  hallway: {
    create(players, seed, now) {
      const g = hallway.createHallway(players, seed, now);
      const floor = Number(query().get('floor'));
      if (floor > 1) hallway.skipToFloor(g, floor, now);
      return g;
    },
    tick: hallway.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'vote') hallway.vote(g, cid, Number(msg.door), now);
    },
    over: hallway.isOver,
    sceneKey: (g) => (g.phase === 'won' || g.phase === 'lost' ? g.phase : `floor${g.floor}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.floor - 1) / (hallway.FLOORS - 1) + (g.lanterns <= 1 ? 0.25 : 0)),
    phone: hallway.phoneView,
    result: (g, cid) => ({
      score: g.score,
      right: g.stats[cid]?.right || 0,
      awards: hallway.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
    }),
    addPlayer: hallway.addPlayer,
    seen: hallway.seen,
    Stage: HallwayStage,
    Phone: HallwayPhone,
    HowTo: HallwayHowTo,
    howToMs: HALLWAY_HOWTO_MS,
  },
  mask: {
    create: mask.createMask,
    tick: mask.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'clue') mask.clue(g, cid, String(msg.text || ''), now);
      if (msg.type === 'ready') mask.ready(g, cid, now);
      if (msg.type === 'vote') mask.vote(g, cid, String(msg.target || ''), now);
      if (msg.type === 'bite') mask.bite(g, cid, String(msg.guess || ''), now);
    },
    over: mask.isOver,
    sceneKey: (g) => (['show', 'talk', 'vote', 'unmask', 'bite'].includes(g.phase) ? `board${g.round}` : `${g.phase}${g.round}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => {
      const step = ['role', 'clue', 'show', 'talk', 'vote', 'unmask', 'bite', 'result', 'scores'].indexOf(g.phase);
      return Math.min(1, (g.round + Math.max(0, step) / 8) / mask.ROUNDS + (['vote', 'unmask', 'bite'].includes(g.phase) ? 0.15 : 0));
    },
    phone: mask.phoneView,
    result(g, cid) {
      const me = mask.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        awards: mask.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: mask.addPlayer,
    seen: mask.seen,
    Stage: MaskStage,
    Phone: MaskPhone,
    HowTo: MaskHowTo,
    howToMs: MASK_HOWTO_MS,
  },
  // Holiday-only games (meta.js shows each one only while its holiday is on).
  trot: {
    create: trot.createTrot,
    tick: trot.tick,
    act(g, cid, msg) {
      if (msg.type === 'go') trot.steer(g, cid, msg.dx, msg.dy);
    },
    over: trot.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : `round${g.round}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g, now) => Math.min(1, (g.round + (g.phase === 'play' ? (now - g.phaseAt) / trot.roundMs(g) : 0)) / trot.ROUNDS.length),
    phone: trot.phoneView,
    result: (g, cid) => ({
      score: g.score,
      herded: g.stats[cid]?.herded || 0,
      awards: trot.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
    }),
    addPlayer: trot.addPlayer,
    seen: trot.seen,
    Stage: TrotStage,
    Phone: TrotPhone,
    HowTo: TrotHowTo,
    howToMs: TROT_HOWTO_MS,
  },
  rush: {
    create: rush.createRush,
    tick: rush.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'work') rush.work(g, cid, String(msg.job || ''), String(msg.choice || ''), now);
    },
    over: rush.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : `round${g.round}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.round + g.spawned / rush.ROUNDS[g.round].presents) / rush.ROUNDS.length),
    phone: rush.phoneView,
    result: (g, cid) => ({
      score: g.score,
      good: g.stats[cid]?.good || 0,
      awards: rush.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
    }),
    addPlayer: rush.addPlayer,
    seen: rush.seen,
    Stage: RushStage,
    Phone: RushPhone,
    HowTo: RushHowTo,
    howToMs: RUSH_HOWTO_MS,
  },
  countdown: {
    create: countdown.createCountdown,
    tick: countdown.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'stop') countdown.stop(g, cid, Number(msg.id), Number(msg.ms), now);
    },
    over: countdown.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : g.phase === 'scores' ? `scores${g.index}` : `count${g.index}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g, now) => Math.min(1, (g.index + (g.phase === 'count' ? Math.min(1, (now - g.phaseAt) / g.round.dur) : 0)) / countdown.PLAN.length),
    phone: countdown.phoneView,
    result(g, cid) {
      const me = countdown.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        awards: countdown.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: countdown.addPlayer,
    seen: countdown.seen,
    Stage: CountdownStage,
    Phone: CountdownPhone,
    HowTo: CountdownHowTo,
    howToMs: COUNTDOWN_HOWTO_MS,
  },
  admirer: {
    create: admirer.createAdmirer,
    tick: admirer.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'write') admirer.write(g, cid, String(msg.text || ''), now);
      if (msg.type === 'guess') admirer.guess(g, cid, String(msg.pick || ''), now);
      if (msg.type === 'heart') admirer.heart(g, cid);
    },
    over: admirer.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : g.phase === 'write' || g.phase === 'scores' ? `${g.phase}${g.round}` : `letters${g.round}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.round + (g.notes.length ? (g.current + 1) / g.notes.length : 0)) / g.rounds),
    phone: admirer.phoneView,
    result(g, cid) {
      const me = admirer.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        awards: admirer.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: admirer.addPlayer,
    seen: admirer.seen,
    Stage: AdmirerStage,
    Phone: AdmirerPhone,
    HowTo: AdmirerHowTo,
    howToMs: ADMIRER_HOWTO_MS,
  },
  rainbow: {
    create: rainbow.createRainbow,
    tick: rainbow.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'pick') rainbow.choose(g, cid, String(msg.pick || ''), now);
    },
    over: rainbow.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : `run${g.run}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.run + g.steps.length / rainbow.MAX_STEPS) / rainbow.RUNS + (Object.values(g.seen).some((n) => n === 1) ? 0.15 : 0)),
    phone: rainbow.phoneView,
    result(g, cid) {
      const me = rainbow.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        awards: rainbow.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: rainbow.addPlayer,
    seen: rainbow.seen,
    Stage: RainbowStage,
    Phone: RainbowPhone,
    HowTo: RainbowHowTo,
    howToMs: RAINBOW_HOWTO_MS,
  },
  egg: {
    create: egg.createEggHunt,
    tick: egg.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'tap') egg.tap(g, cid, Number(msg.spot), now);
    },
    over: egg.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : `r${g.round}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.round + (g.phase === 'hunt' || g.phase === 'reveal' ? 0.6 : 0)) / egg.ROUNDS),
    phone: egg.phoneView,
    result(g, cid) {
      const me = egg.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        awards: egg.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: egg.addPlayer,
    seen: egg.seen,
    Stage: EggStage,
    Phone: EggPhone,
    HowTo: EggHowTo,
    howToMs: EGG_HOWTO_MS,
  },
  fireworks: {
    create: fireworks.createFireworks,
    tick: fireworks.tick,
    act(g, cid, msg, now) {
      if (msg.type === 'boom') fireworks.boom(g, cid, Number(msg.ms), now);
    },
    over: fireworks.isOver,
    sceneKey: (g) => (g.phase === 'over' ? 'over' : `s${g.show}`),
    has: (g, cid) => g.players.some((p) => p.cid === cid),
    intensity: (g) => Math.min(1, (g.show + (g.phase === 'show' ? 0.5 : 0)) / fireworks.SHOWS.length),
    phone: fireworks.phoneView,
    result(g, cid) {
      const me = fireworks.ranking(g).find((r) => r.cid === cid);
      return {
        rank: me?.rank || g.players.length,
        score: me?.score || 0,
        awards: fireworks.awards(g).filter((a) => a.cid === cid).map((a) => a.title),
      };
    },
    addPlayer: fireworks.addPlayer,
    seen: fireworks.seen,
    Stage: FireworksStage,
    Phone: FireworksPhone,
    HowTo: FireworksHowTo,
    howToMs: FIREWORKS_HOWTO_MS,
  },
};

export const gameFor = (id) => {
  const meta = metaFor(isPlayable(id) ? id : 'candle');
  return { ...meta, ...ENGINES[meta.id] };
};

export { GAME_META, HOLIDAY_GAME, isPlayable };
