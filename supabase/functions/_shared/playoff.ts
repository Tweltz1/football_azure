// Playoff league: a separate, simple fantasy league for the NFL playoffs (Tyler's group runs one every January).
// One snake draft (one player per roster spot, no bench, no waivers), only players from playoff teams, points
// for every playoff round added up through the Super Bowl, weekly challenges, and a buy-in tracker (Venmo link
// to the organizer plus "I paid" / "Got it"). Built beside the regular auction leagues and their draft room,
// which it does not touch.
//
// Routes (all need sign-in): GET/POST playoff, GET/DELETE playoff/:id, POST playoff/:id/<action>.
// Anyone signed in who has the league's link can view it (and it then shows in their list).

import type { Ctx, Res } from './handlers.ts';
import { jpegSize } from './jpegSize.ts';
import type { Player } from './models.ts';
import { hideEmail, hideEmailOrNull } from './privacy.ts';

import type { NflRace } from './nflRace.ts';
import { cleanCustom, fullPoints, scoreStats, scoringTable } from './playoffScoring.ts';
import { checkText } from './junkSafety.ts';
import { editBlock, keepOriginal, UNSENT_TEXT, unsendBlock } from './chatEdits.ts';
import { draftGrades, expectedGames, type TeamGrade } from './playoffGrades.ts';
import {
  DRAFT_THEMES, isPack, MAX_TROPHIES, packOfBadge, packsIn, type PackId, PASS_PRODUCT, PLAYOFF_BUNDLE_ID, type PurchaseStore,
  readTransaction, type Trophy,
} from './playoffExtras.ts';

export const ROUNDS = ['WC', 'DIV', 'CONF', 'SB'] as const;
export type Round = typeof ROUNDS[number];
export const ROUND_NAMES: Record<Round, string> = { WC: 'Wild Card', DIV: 'Divisional', CONF: 'Conference', SB: 'Super Bowl' };
export const DEFAULT_SLOTS = ['QB', 'RB', 'WR', 'WR', 'TE', 'FLX', 'FLX', 'K', 'DEF'];
const SLOT_TYPES = ['QB', 'RB', 'WR', 'TE', 'FLX', 'K', 'DEF'];
const FLEX_OK = ['RB', 'WR', 'TE'];
export const NFL_TEAMS = [
  'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE', 'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV', 'MIA', 'MIN', 'NE', 'NO', 'NYG', 'NYJ', 'PHI', 'PIT', 'SEA', 'SF', 'TB', 'TEN', 'WAS',
];

export interface Challenge { key: string; round: Round; title: string }
// From the league's rules sheet: two $10 challenges each round.
export const DEFAULT_CHALLENGES: Challenge[] = [
  { key: 'wc-def', round: 'WC', title: 'Highest fantasy scoring defense' },
  { key: 'wc-elim', round: 'WC', title: 'Highest fantasy scoring eliminated player' },
  { key: 'div-td', round: 'DIV', title: 'Longest TD scoring play (passing yards do not count)' },
  { key: 'div-yds', round: 'DIV', title: 'Player with the most rush + receiving yards' },
  { key: 'conf-pts', round: 'CONF', title: 'Player to score the most game points (D/ST players count for DEF, not the kicker)' },
  { key: 'conf-low', round: 'CONF', title: 'Lowest weekly total fantasy score (needs at least 1 active player)' },
  { key: 'sb-guess', round: 'SB', title: 'Closest Super Bowl score prediction (right winner, then closest total)' },
  { key: 'sb-late', round: 'SB', title: 'Lowest drafted player to score fantasy points (negative counts)' },
];

// Rules sheet: each team is randomly given one of the last bowl games; its total score sets the draft order.
export const DEFAULT_BOWLS = [
  'Citrus Bowl', 'Sugar Bowl', "Duke's Mayo Bowl", 'Armed Forces Bowl', 'ReliaQuest Bowl', 'Las Vegas Bowl', 'Alamo Bowl',
  'Rose Bowl', 'Independence Bowl', 'Cotton Bowl', 'Liberty Bowl', 'Sun Bowl', 'Holiday Bowl', 'Orange Bowl',
];

export interface BowlGame {
  id: string;
  name: string;
  date: string;
  matchup: string;
  state: 'pre' | 'in' | 'post';
  total: number | null;
  high: number | null;
  /** Both teams' total offense, once the game is final (from the box score). */
  yards: number | null;
}

export interface BowlOffer { id: string; fromTeam: string; toTeam: string; at: string }

export interface PlayoffTeamSeed { team: string; seed: number; conf: 'AFC' | 'NFC' }
export interface PickedPlayer { id: string; name: string; position: string; team: string }
export interface Pick { n: number; round: number; teamId: string; player: PickedPlayer; slot: string; at: string; by: string; auto?: boolean;
  /** The player's rank among playoff-team players when he was taken (draft grades: value vs reach). */
  rank?: number;
  /** Set when the organizer swapped the player after the pick: who it was before. */
  fixedFrom?: string }
export interface ChatGif { id: string; url: string; w: number; h: number; title?: string }
export interface ChatPhoto { path: string; url: string; w: number; h: number }
export interface TeamDrawing { path: string; url: string; at: string; by: string }
/** Badge value for a team's own drawing (team.drawing). */
export const DRAWN_BADGE = 'drawn';
export interface ChatLine {
  id: string; userId: string; name: string; text: string; at: string; gif?: ChatGif; photo?: ChatPhoto;
  /** Last edit (the writer, within 15 minutes). */
  editedAt?: string;
  /** Unsent by the writer (within 2 minutes): text is "Message unsent", GIF and photo are gone. */
  unsent?: boolean;
}
export const MAX_TEAMS = 40;
export interface FantasyTeam {
  id: string;
  name: string;
  ownerId: string | null;
  ownerName: string | null;
  bowl: string;
  /** The bowl the random draw gave this team, when it was traded away since. */
  bowlDrawn?: string;
  bowlPoints: number | null;
  bowlHigh: number | null;
  /** Total offensive yards in the bowl game (third tiebreak). */
  bowlYards?: number | null;
  paid: 'no' | 'marked' | 'yes';
  paidAt: string | null;
  prediction: { winner: string; winnerScore: number; loserScore: number } | null;
  /** The team's badge color (one of TEAM_COLORS); unset = a color picked from the team id. */
  color?: string;
  /** The team's badge picture (one of TEAM_BADGES, or 'drawn' for its own drawing); unset = the team's initials. */
  badge?: string;
  /** A picture the owner drew in the app (checked by the photo filter, stored in the playoff-chat bucket). */
  drawing?: TeamDrawing;
  /** Walk-up GIF (GIPHY, G/PG): plays for the league while this team is on the clock. */
  walkup?: ChatGif;
  /** Team pack extras: the walk-up effect and Lock Screen card style (playoffExtras.ts), kept while the owner has the pack. */
  effect?: PackId;
  cardStyle?: PackId;
  /** Invite link token for a team the organizer added for someone (hood-league.com/playoffs/join/CODE/TOKEN).
   *  Only works while the team is unclaimed, and is used up when someone joins with it. Organizer only. */
  invite?: string;
}
/** Colors and built-in pictures a team can pick for its badge (no uploads, so nothing to moderate). */
export const TEAM_COLORS = ['#5b3fe0', '#0f8a57', '#d9480f', '#1971c2', '#c2255c', '#2b8a3e', '#e67700', '#7048e8', '#0c8599', '#a61e4d', '#5c940d', '#364fc7', '#e03131', '#212529', '#f08c00', '#862e9c'];
export const TEAM_BADGES = ['football', 'star', 'bolt', 'flame', 'crown', 'trophy', 'mountain', 'wave', 'paw', 'target', 'anchor', 'skull',
  // Funny pictures (frontend/src/components/teamPics.js)
  'grumpy', 'shades', 'sleepy', 'crybaby', 'hotdog', 'taco', 'pizza', 'nacho', 'donut', 'drumstick', 'cheese', 'couch', 'goat', 'sloth', 'llama', 'duck', 'shark', 'bear', 'owl', 'frog', 'robot', 'alien', 'ghost', 'ufo', 'rocket', 'whistle', 'trophy', 'stache', 'cactus', 'snail', 'egg', 'banana'];
export interface Settings {
  draftAt: string;
  /** The draft's real start time (ISO) and the organizer's time zone, for the day-of and one-hour reminders. */
  draftStartAt?: string;
  /** Start the draft on its own at draftStartAt (default on when a time is set). */
  autoStart?: boolean;
  draftTz?: string;
  slots: string[];
  scoring: 'std' | 'half' | 'ppr';
  /** The organizer's changes to the preset's values (playoffScoring.ts keys). Empty = Sleeper's own points. */
  scoringCustom?: Record<string, number>;
  buyIn: number;
  payouts: number[];
  challengePrize: number;
  venmo: string;
  playoffTeams: PlayoffTeamSeed[];
  sleeperWeeks: Record<Round, number>;
  challenges: Challenge[];
  notes: string;
  bowls: string[];
  /** The organizer typed the bowl list by hand, so ESPN doesn't replace it. */
  bowlsManual?: boolean;
  /** Organizer's edits to ESPN's draw list, kept through every refresh: games taken out, and games put in (with a date for games ESPN doesn't list). */
  bowlsRemoved?: string[];
  bowlsAdded?: { name: string; date: string }[];
  /** Members may offer and accept bowl swaps (organizer closes it once the games start). */
  bowlTradesOpen: boolean;
  /** Seconds per pick in the live draft (0 = no clock). When it runs out, the best player left is picked. */
  pickSeconds: number;
  /** Seconds per pick for each round (index 0 = round 1); null or missing = use pickSeconds. */
  roundSeconds?: (number | null)[];
  /** League Pass: the draft room's look (DRAFT_THEMES) and which roasts the draft grades use. */
  theme?: string;
  roast?: 'savage';
}
export interface PlayoffLeague {
  id: string;
  name: string;
  season: number;
  /** Short code people type (or open as hood-league.com/playoffs/join/CODE) to join. */
  joinCode?: string;
  commissionerId: string;
  commissionerName: string;
  createdAt: string;
  updatedAt: string;
  settings: Settings;
  teams: FantasyTeam[];
  draft: {
    status: 'setup' | 'live' | 'done'; order: string[]; picks: Pick[]; startedAt: string | null; doneAt: string | null;
    /** When the team on the clock went on it; null while paused. */
    clockAt?: string | null;
    /** Seconds left on a paused clock. */
    pausedLeft?: number | null;
    /** The organizer paused the draft: only the organizer can pick until it resumes. Works with or without a timer. */
    hold?: boolean;
    /** When the organizer last went back to setup (cleared the draft or restored a copy from before it). */
    clearedAt?: string;
    /** Expected playoff games per NFL team (FPI odds) when the draft ended, so draft grades don't drift. */
    teamGames?: Record<string, number>;
    /** When the draft first finished: the "draft grades are in" alert goes out then, not again after an undo and re-pick. */
    firstDoneAt?: string | null;
  };
  chat?: ChatLine[];
  /** Each team's draft queue (player ids, best first). Only the team's owner sees it; auto-pick takes the top one left. */
  queues?: Record<string, string[]>;
  /** Lock Screen draft cards (Live Activities) by member: Apple push token for updates while the app is closed. */
  liveCards?: Record<string, { token: string; sandbox: boolean; at: string }>;
  /** When each member last got a chat alert for this league (alerts are spaced out so a busy chat doesn't buzz all night). */
  chatAlertAt?: Record<string, string>;
  /** Chat messages someone reported (taken out of the chat, kept here for review). */
  chatReports?: { line: ChatLine; by: string; at: string }[];
  /** Team drawings someone reported (taken off the team, kept here for review). */
  picReports?: { teamId: string; teamName: string; drawing: TeamDrawing; by: string; at: string }[];
  eliminated: string[];
  /** Fantasy points by player id and round, from Sleeper's playoff stats. */
  points: Record<string, Partial<Record<Round, number>>>;
  /** Organizer's fixes, which win over Sleeper's numbers. */
  manualPoints: Record<string, Partial<Record<Round, number>>>;
  /** Rush + receiving yards by player id and round (for the yards challenge). */
  yards: Record<string, Partial<Record<Round, number>>>;
  pointsUpdatedAt: string | null;
  /** Longest TD play (rush or catch) and real game points scored (TDs, 2-pt tries; D/ST TDs and safeties), by player and round. */
  plays?: Record<string, Partial<Record<Round, { td: number; game: number }>>>;
  /** Rounds whose NFL games are all final (ESPN). Challenge winners are filled in from the stats then. */
  roundsFinal?: Partial<Record<Round, boolean>>;
  /** Every NFL playoff game from ESPN (kickoff, live clock, score): the app's Game Day screen. */
  nflGames?: NflPlayoffGame[];
  /** auto = worked out from the stats once the round ended; the organizer's own pick replaces it. */
  challenges: Record<string, { winners: string[]; auto?: boolean; why?: string; hits?: { teamId: string; label: string }[]; runnerUp?: { teamIds: string[]; why: string; hits: { teamId: string; label: string }[] } | null }>;
  finalScore: { winner: string; winnerScore: number; loserScore: number } | null;
  bowlOffers: BowlOffer[];
  /** The last bowl games of the college season, pulled from ESPN's public scoreboard (names, dates, final scores). */
  bowlGames?: BowlGame[];
  bowlsCheckedAt?: string | null;
  bowlsTriedAt?: string | null;
  /** How the draft order was last set; bowl scores only re-sort it automatically when it wasn't set by hand. */
  orderSetBy?: 'bowl' | 'manual' | 'random' | null;
  /** Everyone who opened the league's link (so it shows in their list). */
  viewers: string[];
  /** The organizer picked the NFL playoff teams by hand, so they no longer follow the live standings. */
  playoffTeamsManual?: boolean;
  /** Timed alerts already sent: draft reminders (for this start time) and NFL games whose kickoff alert went out. */
  reminders?: {
    draftKey?: string; day?: boolean; hour?: boolean; games?: string[]; nudged?: string; clinched?: string[];
    /** Bowl alerts sent, as "teamId|bowl": game-day heads-up and final score. */
    bowlDay?: string[]; bowlFinal?: string[];
    /** The bowl-score draft order last announced (team ids joined). */
    bowlOrder?: string;
    /** NFL playoff games that ended: when the server first saw it, then '' once their after-game alert went out. */
    finals?: Record<string, string>;
  };
  playoffTeamsAutoAt?: string | null;
  /** Super Bowl kickoff from ESPN's schedule; Super Bowl guesses lock then. */
  sbKickoff?: string | null;
  /** Organizer turned on "anyone with the link can look": view-only, no sign-in needed. */
  publicView?: boolean;
  /** League Pass: bought once for this league, lasts as long as the league does. */
  pass?: { at: string; tx: string } | null;
  /** Champions of earlier seasons, newest first (this season's is worked out from the standings). */
  trophies?: Trophy[];
  /** Shown in every signed-in person's Playoffs list (view only for non-members), e.g. the demo league. */
  featured?: boolean;
}

export interface PlayoffStore {
  get(id: string): Promise<{ league: PlayoffLeague; version: number } | null>;
  /** Saves when the stored version still matches; false means someone else saved first. */
  put(league: PlayoffLeague, version: number | null, members: string[]): Promise<boolean>;
  listFor(userId: string): Promise<PlayoffLeague[]>;
  /** Leagues the organizer chose to show to everyone. */
  listFeatured?(): Promise<PlayoffLeague[]>;
  /** Every league touched in the last few months, for the timed alerts (draft reminders, kickoffs). */
  listActive?(): Promise<{ league: PlayoffLeague; version: number }[]>;
  findByCode(code: string): Promise<{ league: PlayoffLeague; version: number } | null>;
  remove(id: string): Promise<void>;
  /** Earlier saved copies of the league, newest first (the database keeps one per save). */
  backups?(id: string, limit: number): Promise<{ id: number; savedAt: string; league: PlayoffLeague }[]>;
}

type Body = Record<string, unknown>;
const ok = (body?: unknown): Res => ({ status: 200, body });
const bad = (message: string): Res => ({ status: 400, body: message });
const forbidden = (message = 'Only the league organizer can do that.'): Res => ({ status: 403, body: message });
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const numOrNull = (v: unknown): number | null => {
  if (v === '' || v == null) return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const round1 = (n: number) => Math.round(n * 100) / 100;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export const venmoHandle = (raw: string) => raw.trim().replace(/^https?:\/\/(www\.)?venmo\.com\/(u\/)?/i, '').replace(/^@/, '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);

export function newLeague(id: string, name: string, season: number, userId: string, userName: string, now: string): PlayoffLeague {
  return {
    id, name, season, commissionerId: userId, commissionerName: userName, createdAt: now, updatedAt: now,
    settings: {
      draftAt: '', slots: [...DEFAULT_SLOTS], scoring: 'half', buyIn: 30, payouts: [250, 60, 30], challengePrize: 10, venmo: '',
      playoffTeams: [], sleeperWeeks: { WC: 1, DIV: 2, CONF: 3, SB: 4 }, challenges: clone(DEFAULT_CHALLENGES), notes: '',
      bowls: [...DEFAULT_BOWLS], bowlTradesOpen: true, pickSeconds: 90,
    },
    teams: [],
    draft: { status: 'setup', order: [], picks: [], startedAt: null, doneAt: null },
    eliminated: [], points: {}, manualPoints: {}, yards: {}, pointsUpdatedAt: null, challenges: {}, finalScore: null, bowlOffers: [], viewers: [],
  };
}

const membersOf = (l: PlayoffLeague) => [...new Set([l.commissionerId, ...l.teams.map((t) => t.ownerId).filter(Boolean) as string[], ...l.viewers])];

// ---- Bowl games ----------------------------------------------------------------

const ESPN_CFB = 'https://site.api.espn.com/apis/site/v2/sports/football/college-football';
const BOWL_CHECK_MS = 15 * 60 * 1000;
export const BOWL_COUNT = 14;

/** Midnight UTC on the second Saturday of January after the season: NFL Wild Card weekend. */
export function wildCardStart(season: number): number {
  const jan1 = new Date(Date.UTC(season + 1, 0, 1));
  const firstSat = 1 + ((6 - jan1.getUTCDay() + 7) % 7);
  return Date.UTC(season + 1, 0, firstSat + 7);
}

/**
 * The games the draw (and switching) uses: every bowl game played before the NFL playoffs start, so all the
 * bowl scores are in before the draft. If that's somehow fewer than one per team, the last ones of the season.
 */
export function drawGames(games: BowlGame[], season: number, teamCount: number): BowlGame[] {
  const cutoff = wildCardStart(season);
  const before = games.filter((g) => { const t = Date.parse(g.date); return !Number.isFinite(t) || t < cutoff; });
  const need = Math.max(teamCount, 1);
  return before.length >= need ? before : games.slice(-Math.max(BOWL_COUNT, need));
}

/** "Alamo Bowl" (typed or from the old default list) -> "Valero Alamo Bowl" when exactly one ESPN game matches. */
export function matchBowlName(name: string, games: BowlGame[]): string | null {
  if (games.some((g) => g.name === name)) return name;
  const key = name.toLowerCase().replace(/ game$/, '').trim();
  if (key.length < 4) return null;
  const hits = games.filter((g) => g.name.toLowerCase().includes(key));
  return hits.length === 1 ? hits[0].name : null;
}

/** "Rose Bowl Game Presented by Prudential" -> "Rose Bowl Game"; sponsor tails are dropped. */
export function cleanBowlName(raw: string): string {
  let name = raw.replace(/\s+(presented|powered)\s+by\b.*$/i, '').replace(/\s+/g, ' ').trim();
  // "College Football Playoff Quarterfinal at the Rose Bowl" -> "Rose Bowl (CFP Quarterfinal)"
  const cfp = /^College Football Playoff (.+?) at the (.+)$/i.exec(name);
  if (cfp) name = `${cfp[2]} (CFP ${cfp[1]})`;
  name = name.replace(/^College Football Playoff /i, 'CFP ').replace(/ Game$/i, '');
  return name;
}

/** Every FBS postseason game on ESPN's scoreboard, oldest first. */
export function parseBowlBoard(board: unknown): BowlGame[] {
  const root = (board && typeof board === 'object' ? board : {}) as Record<string, unknown>;
  const events = Array.isArray(root.events) ? root.events : [];
  const games: BowlGame[] = [];
  for (const raw of events) {
    const e = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const comp = ((Array.isArray(e.competitions) ? e.competitions[0] : null) ?? {}) as Record<string, unknown>;
    const notes = Array.isArray(comp.notes) ? comp.notes : [];
    const headline = String(((notes[0] ?? {}) as Record<string, unknown>).headline ?? '');
    const name = cleanBowlName(headline || String(e.name ?? ''));
    const id = String(e.id ?? '');
    if (!id || !name) continue;
    const teams = (Array.isArray(comp.competitors) ? comp.competitors : []) as Record<string, unknown>[];
    const abbr = (c: Record<string, unknown>) => String(((c.team ?? {}) as Record<string, unknown>).abbreviation ?? 'TBD');
    const away = teams.find((c) => c.homeAway === 'away') ?? teams[1];
    const home = teams.find((c) => c.homeAway === 'home') ?? teams[0];
    const status = ((e.status ?? comp.status ?? {}) as Record<string, unknown>).type as Record<string, unknown> | undefined;
    const state = status?.completed === true || status?.state === 'post' ? 'post' : status?.state === 'in' ? 'in' : 'pre';
    const scores = teams.map((c) => Number(c.score)).filter((n) => Number.isFinite(n));
    const final = state === 'post' && scores.length === 2;
    games.push({
      id, name, date: String(e.date ?? comp.date ?? ''), state,
      matchup: away && home ? `${abbr(away)} vs ${abbr(home)}` : String(e.shortName ?? ''),
      total: final ? scores[0] + scores[1] : null, high: final ? Math.max(...scores) : null, yards: null,
    });
  }
  games.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  // Same name twice (the four CFP first-round games): add the matchup or a number so each is its own pick.
  const seen = new Map<string, number>();
  for (const g of games) seen.set(g.name, (seen.get(g.name) ?? 0) + 1);
  const count = new Map<string, number>();
  for (const g of games) {
    if ((seen.get(g.name) ?? 0) < 2) continue;
    const n = (count.get(g.name) ?? 0) + 1;
    count.set(g.name, n);
    g.name = /TBD/.test(g.matchup) ? `${g.name} #${n}` : `${g.name} (${g.matchup})`;
  }
  return games;
}

/** Both teams' total offense from ESPN's game summary, or null. */
export function parseTotalYards(summary: unknown): number | null {
  const box = ((summary && typeof summary === 'object' ? (summary as Record<string, unknown>).boxscore : null) ?? {}) as Record<string, unknown>;
  const teams = Array.isArray(box.teams) ? box.teams : [];
  let total = 0; let found = 0;
  for (const t of teams) {
    const stats = Array.isArray((t as Record<string, unknown>).statistics) ? (t as Record<string, unknown>).statistics as Record<string, unknown>[] : [];
    const row = stats.find((x) => x.name === 'totalYards');
    const n = Number(row?.displayValue ?? row?.value);
    if (Number.isFinite(n)) { total += n; found++; }
  }
  return found === 2 ? total : null;
}

/** True once a bowl game has kicked off (by ESPN's status, or its start time has passed). Unknown games never lock. */
export function bowlStarted(l: PlayoffLeague, name: string, nowMs: number): boolean {
  const g = (l.bowlGames ?? []).find((x) => x.name === name);
  if (!g) { const added = (l.settings.bowlsAdded ?? []).find((x) => x.name === name); return !!added?.date && Date.parse(added.date) <= nowMs; }
  return g.state !== 'pre' || (!!g.date && Date.parse(g.date) <= nowMs);
}

export const bowlOrder = (l: PlayoffLeague) => [...l.teams].sort((a, b) =>
  (b.bowlPoints ?? -1) - (a.bowlPoints ?? -1) || (b.bowlHigh ?? -1) - (a.bowlHigh ?? -1) || (b.bowlYards ?? -1) - (a.bowlYards ?? -1)).map((t) => t.id);

/**
 * Once every team has a bowl score, the draft order is the bowl-score order (what Home and My team show), unless the
 * organizer set the order by hand or shuffled it. Runs on every save and at the start of the draft, so a score typed
 * in Setup or a game the organizer assigns counts right away, not at the next ESPN check. True when it changed.
 */
export function followBowlScores(l: PlayoffLeague): boolean {
  if (l.draft.status !== 'setup' || l.orderSetBy === 'manual' || l.orderSetBy === 'random') return false;
  if (l.teams.length < 2 || !l.teams.every((t) => t.bowlPoints != null)) return false;
  const next = bowlOrder(l);
  if (l.orderSetBy === 'bowl' && next.join() === l.draft.order.join()) return false;
  l.draft.order = next;
  l.orderSetBy = 'bowl';
  return true;
}

/**
 * Pulls the last bowl games of the season (the draw list) and fills in each team's bowl score once its game
 * is final. When every team's game is done and the organizer didn't set the order by hand, the draft order
 * follows the bowl scores. Returns false when ESPN couldn't be reached.
 */
/** The draw list: ESPN's games before the NFL playoffs, minus the ones the organizer took out, plus the ones put in. */
export function withBowlEdits(s: Settings, names: string[]): string[] {
  const removed = new Set(s.bowlsRemoved ?? []);
  return [...new Set([...names.filter((n) => !removed.has(n)), ...(s.bowlsAdded ?? []).map((b) => b.name)])];
}

export async function syncBowls(l: PlayoffLeague, fetchJson: FetchJson): Promise<boolean> {
  let games: BowlGame[];
  try {
    games = parseBowlBoard(await fetchJson(`${ESPN_CFB}/scoreboard?seasontype=3&dates=${l.season}&groups=80&limit=300`));
  } catch { return false; }
  if (!games.length) return true;
  const last = drawGames(games, l.season, l.teams.length);
  const known = new Map((l.bowlGames ?? []).map((g) => [g.id, g]));
  // A drawn bowl keeps its name even if ESPN later adds the matchup to a "#2"-style name.
  const nameById = new Map((l.bowlGames ?? []).map((g) => [g.id, g.name]));
  for (const g of games) { const old = nameById.get(g.id); if (old && l.teams.some((t) => t.bowl === old)) g.name = old; }
  for (const g of games) {
    const before = known.get(g.id);
    if (before?.yards != null) g.yards = before.yards;
    // Total yards only matter as a tiebreak, so look them up for the draw games and drawn bowls only.
    else if (g.state === 'post' && (last.includes(g) || l.teams.some((t) => t.bowl === g.name))) {
      try { g.yards = parseTotalYards(await fetchJson(`${ESPN_CFB}/summary?event=${g.id}`)); } catch { /* next time */ }
    }
  }
  // Every bowl game is kept (to show); the draw uses the ones played before the NFL playoffs.
  l.bowlGames = games;
  if (!l.settings.bowlsManual) l.settings.bowls = withBowlEdits(l.settings, last.map((g) => g.name));
  // Bowls handed out under a short name (before ESPN could be reached) move to ESPN's game of that name.
  const taken = new Set(l.teams.map((t) => t.bowl).filter(Boolean));
  for (const t of l.teams) {
    if (!t.bowl || games.some((g) => g.name === t.bowl)) continue;
    const m = matchBowlName(t.bowl, games);
    if (m && !taken.has(m)) { taken.delete(t.bowl); taken.add(m); t.bowl = m; }
    if (t.bowlDrawn) t.bowlDrawn = matchBowlName(t.bowlDrawn, games) ?? t.bowlDrawn;
  }
  for (const t of l.teams) {
    const g = games.find((x) => x.name === t.bowl);
    if (!g || g.state !== 'post' || g.total == null) continue;
    t.bowlPoints = g.total; t.bowlHigh = g.high; t.bowlYards = g.yards;
  }
  const allDone = l.teams.length > 1 && l.teams.every((t) => t.bowl && t.bowlPoints != null);
  if (allDone && l.draft.status === 'setup' && l.orderSetBy !== 'manual' && l.orderSetBy !== 'random') {
    l.draft.order = bowlOrder(l);
    l.orderSetBy = 'bowl';
  }
  return true;
}

// ---- Draft logic ---------------------------------------------------------------

export const totalPicks = (l: PlayoffLeague) => l.draft.order.length * l.settings.slots.length;

/** Snake order: round 1 goes 1..N, round 2 goes N..1, and so on. */
export function teamOnClock(l: PlayoffLeague, n = l.draft.picks.length): string | null {
  const t = l.draft.order.length;
  if (!t || l.draft.status !== 'live' || n >= totalPicks(l)) return null;
  const round = Math.floor(n / t);
  const idx = n % t;
  return l.draft.order[round % 2 === 0 ? idx : t - 1 - idx];
}

const slotPos = (position: string) => (position === 'DST' ? 'DEF' : position);

/** The longest pick clock: 24 hours (slow drafts run over a day or two). */
export const MAX_PICK_SECONDS = 24 * 60 * 60;

/** Seconds for pick n (default: the pick that's up): that round's own time if the organizer set one, else the league's. */
export function pickSecondsAt(l: PlayoffLeague, n = l.draft.picks.length): number {
  const t = l.draft.order.length || 1;
  const own = l.settings.roundSeconds?.[Math.floor(n / t)];
  return typeof own === 'number' ? own : (l.settings.pickSeconds ?? 0);
}

/** A pick time in words: "30 seconds", "1 minute 30 seconds", "2 hours". */
export function timeText(secs: number): string {
  return ([[Math.floor(secs / 3600), 'hour'], [Math.floor((secs % 3600) / 60), 'minute'], [secs % 60, 'second']] as [number, string][])
    .filter(([n]) => n).map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`).join(' ') || '0 seconds';
}

/** Seconds left for the team on the clock, or null when there's no clock (or it's paused). */
export function clockLeft(l: PlayoffLeague, nowMs: number): number | null {
  const secs = pickSecondsAt(l);
  if (l.draft.status !== 'live' || !secs || !l.draft.clockAt) return null;
  return Math.max(0, secs - Math.floor((nowMs - Date.parse(l.draft.clockAt)) / 1000));
}

/** Renumbers ranks 1..n in the order of the overall rank, for a pool of playoff-team players. */
export function playoffRanks<T extends { rank: number }>(list: T[]): T[] {
  return list.slice().sort((a, b) => (a.rank || 9999) - (b.rank || 9999)).map((p, i) => ({ ...p, rank: i + 1 }));
}

/**
 * Positions that can be drafted twice because every player at them on a playoff team is taken. Kickers and defenses get
 * there with 15+ teams (14 playoff defenses); the others only in very big leagues, where the draft would otherwise
 * freeze with nobody left for a team's open spot.
 */
export function sharedPositions(l: PlayoffLeague, pool: Player[]): Set<string> {
  const teams = new Set(l.settings.playoffTeams.map((t) => t.team));
  const taken = new Set(l.draft.picks.map((p) => p.player.id));
  const out = new Set<string>();
  const gone = (pos: string) => !pool.some((p) => slotPos(p.position) === pos && teams.has(p.team) && !taken.has(p.id));
  for (const pos of ['K', 'DEF']) if (gone(pos)) out.add(pos);
  // The others only while someone still has a spot nobody left can fill.
  const open = new Set<string>();
  for (const teamId of l.draft.order ?? []) {
    const left = [...l.settings.slots];
    for (const p of l.draft.picks) if (p.teamId === teamId) { const i = left.indexOf(p.slot); if (i >= 0) left.splice(i, 1); }
    for (const s of left) open.add(s);
  }
  const noFlex = open.has('FLX') && FLEX_OK.every(gone);
  for (const pos of ['QB', ...FLEX_OK]) if ((open.has(pos) && gone(pos)) || (noFlex && FLEX_OK.includes(pos))) out.add(pos);
  return out;
}

/**
 * Why the NFL playoff teams that are set can't fill everyone's roster, or null when they can. A league with one team
 * saved by mistake would otherwise start and run out of players.
 */
export function fieldShort(l: PlayoffLeague, pool: Player[]): string | null {
  const field = new Set(l.settings.playoffTeams.map((t) => t.team));
  const have = (...pos: string[]) => pool.filter((p) => field.has(p.team) && pos.includes(slotPos(p.position))).length;
  const spots = (...types: string[]) => l.settings.slots.filter((s) => types.includes(s)).length;
  const nfl = `the ${field.size} NFL playoff team${field.size === 1 ? '' : 's'} picked in Setup`;
  const fix = field.size < 14 ? 'Fill in the rest of the NFL playoff teams first.' : 'Use fewer roster spots or fewer teams.';
  for (const [pos, name] of [['QB', 'quarterbacks'], ['RB', 'running backs'], ['WR', 'receivers'], ['TE', 'tight ends']]) {
    const need = spots(pos) * l.teams.length;
    if (need > have(pos)) return `${l.teams.length} teams need ${need} ${name} and ${nfl} only ${field.size === 1 ? 'has' : 'have'} ${have(pos)}. ${fix}`;
  }
  const need = spots('RB', 'WR', 'TE', 'FLX') * l.teams.length;
  if (need > have('RB', 'WR', 'TE')) return `${l.teams.length} teams need ${need} running backs, receivers and tight ends and ${nfl} only ${field.size === 1 ? 'has' : 'have'} ${have('RB', 'WR', 'TE')}. ${fix}`;
  // Kickers and defenses can be shared, but never twice on one team.
  for (const [pos, name] of [['K', 'kickers'], ['DEF', 'defenses']]) {
    if (spots(pos) > have(pos)) return `Each team needs ${spots(pos)} ${name} and ${nfl} only ${field.size === 1 ? 'has' : 'have'} ${have(pos)}. ${fix}`;
  }
  return null;
}

/** True when this team already has this exact player (a shared player can't go to the same team twice). */
const hasPlayer = (l: PlayoffLeague, teamId: string, playerId: string) => l.draft.picks.some((p) => p.teamId === teamId && p.player.id === playerId);

/** The best-ranked player left that fits one of the team's open spots (players from playoff teams only). */
export function bestAvailable(l: PlayoffLeague, teamId: string, pool: Player[]): Player | null {
  const teams = new Set(l.settings.playoffTeams.map((t) => t.team));
  const taken = new Set(l.draft.picks.map((p) => p.player.id));
  const shared = sharedPositions(l, pool);
  const ok = (p: Player) => teams.has(p.team) && (!taken.has(p.id) || (shared.has(slotPos(p.position)) && !hasPlayer(l, teamId, p.id)))
    && !!openSlotFor(l, teamId, p.position);
  // The team's queue first, in its order, then the best ranked player left. A queued player on injured
  // reserve still counts (a bet on his return); the ranking puts everyone else on injured reserve last.
  const byId = new Map(pool.map((p) => [p.id, p]));
  for (const id of l.queues?.[teamId] ?? []) { const p = byId.get(id); if (p && ok(p)) return p; }
  return [...pool].sort((a, b) => a.rank - b.rank).find(ok) ?? null;
}

/** A player's rank among the league's playoff-team players right now (1 = best), for draft grades. */
export function rankNow(l: PlayoffLeague, pool: Player[], playerId: string): number | undefined {
  const teams = new Set(l.settings.playoffTeams.map((t) => t.team));
  const i = playoffRanks(pool.filter((p) => teams.has(p.team))).find((p) => p.id === playerId);
  return i?.rank;
}

function addPick(l: PlayoffLeague, teamId: string, player: PickedPlayer, slot: string, at: string, by: string, auto = false, rank?: number) {
  const n = l.draft.picks.length;
  l.draft.picks.push({ n, round: Math.floor(n / l.draft.order.length) + 1, teamId, player, slot, at, by, ...(auto ? { auto: true } : {}), ...(rank ? { rank } : {}) });
  // While the organizer holds the draft, the next team's clock waits too.
  l.draft.clockAt = l.draft.hold ? null : at;
  l.draft.pausedLeft = l.draft.hold ? (pickSecondsAt(l) || null) : null;
  if (l.draft.picks.length >= totalPicks(l)) { l.draft.status = 'done'; l.draft.doneAt = at; l.draft.firstDoneAt ??= at; l.draft.clockAt = null; l.pointsUpdatedAt = null; }
}

/** Makes the pick for a team whose time ran out. True when it picked. */
export function autoPickIfExpired(l: PlayoffLeague, pool: Player[], now: Date): boolean {
  if (clockLeft(l, now.getTime()) !== 0) return false;
  const teamId = teamOnClock(l);
  if (!teamId) return false;
  const p = bestAvailable(l, teamId, pool);
  if (!p) return false;
  const pos = slotPos(p.position);
  addPick(l, teamId, { id: p.id, name: p.name, position: pos, team: p.team }, openSlotFor(l, teamId, pos)!, now.toISOString(), 'clock', true, rankNow(l, pool, p.id));
  return true;
}

/** The roster spot a player fills: his own position first, then a flex spot (RB/WR/TE). */
export function openSlotFor(l: PlayoffLeague, teamId: string, position: string): string | null {
  const pos = slotPos(position);
  const used = l.draft.picks.filter((p) => p.teamId === teamId).map((p) => p.slot);
  const remaining = [...l.settings.slots];
  for (const s of used) { const i = remaining.indexOf(s); if (i >= 0) remaining.splice(i, 1); }
  if (remaining.includes(pos)) return pos;
  if (FLEX_OK.includes(pos) && remaining.includes('FLX')) return 'FLX';
  return null;
}

// ---- Scoring -------------------------------------------------------------------

export function playerRoundPoints(l: PlayoffLeague, playerId: string, round: Round): number | null {
  const manual = l.manualPoints[playerId]?.[round];
  if (typeof manual === 'number') return manual;
  const auto = l.points[playerId]?.[round];
  return typeof auto === 'number' ? auto : null;
}

export function standings(l: PlayoffLeague) {
  const rows = l.teams.map((team) => {
    const picks = l.draft.picks.filter((p) => p.teamId === team.id);
    const byRound = Object.fromEntries(ROUNDS.map((r) => [r, round1(picks.reduce((s, p) => s + (playerRoundPoints(l, p.player.id, r) ?? 0), 0))])) as Record<Round, number>;
    const total = round1(ROUNDS.reduce((s, r) => s + byRound[r], 0));
    const alive = picks.filter((p) => !l.eliminated.includes(p.player.team)).length;
    return { teamId: team.id, name: team.name, byRound, total, alive };
  });
  rows.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  // Same points, same place (1, 2, 2, 4).
  return rows.map((r, i) => ({ ...r, place: rows.findIndex((x) => x.total === r.total) + 1 }));
}

/** Leaders the organizer can accept for the challenges that can be worked out from the stats. */
export interface ChallengeHit { teamId: string; label: string }
export interface ChallengeTip { teamIds: string[]; why: string; hits: ChallengeHit[]; runnerUp?: { teamIds: string[]; why: string; hits: ChallengeHit[] } }

export function challengeSuggestions(l: PlayoffLeague): Record<string, ChallengeTip> {
  const out: Record<string, ChallengeTip> = {};
  const picks = l.draft.picks;
  const pack = (hits: { teamId: string; label: string }[]) => ({ teamIds: [...new Set(hits.map((h) => h.teamId))], why: hits.map((h) => h.label).join(', '), hits: hits.map(({ teamId, label }) => ({ teamId, label })) });
  // Winner = best value (ties share); runner-up = the best value among the other fantasy teams.
  const best = (rows: { teamId: string; value: number; label: string }[], low = false): ChallengeTip | null => {
    if (!rows.length) return null;
    const pick = (list: typeof rows) => { const target = low ? Math.min(...list.map((r) => r.value)) : Math.max(...list.map((r) => r.value)); return list.filter((r) => r.value === target); };
    const top = pick(rows);
    const winners = new Set(top.map((h) => h.teamId));
    const rest = rows.filter((r) => !winners.has(r.teamId));
    return { ...pack(top), ...(rest.length ? { runnerUp: pack(pick(rest)) } : {}) };
  };
  const pts = (id: string, r: Round) => playerRoundPoints(l, id, r);
  const defs = picks.filter((p) => slotPos(p.player.position) === 'DEF' && pts(p.player.id, 'WC') != null)
    .map((p) => ({ teamId: p.teamId, value: pts(p.player.id, 'WC')!, label: `${p.player.name} ${pts(p.player.id, 'WC')} pts` }));
  const wcDef = best(defs); if (wcDef) out['wc-def'] = wcDef;
  // Eliminated on Wild Card weekend: played that round, team is out, and no Divisional game.
  // The team's Wild Card game result when ESPN's schedule has it (a player who sat out the next game isn't "out").
  const wcLosers = new Set((l.nflGames ?? []).filter((g) => g.round === 'WC' && g.state === 'post' && g.homeScore != null && g.awayScore != null && g.homeScore !== g.awayScore)
    .map((g) => (g.homeScore! < g.awayScore! ? g.home : g.away)));
  const outInWc = (team: string, id: string) => (wcLosers.size ? wcLosers.has(team) : l.eliminated.includes(team) && pts(id, 'DIV') == null);
  const elim = picks.filter((p) => outInWc(p.player.team, p.player.id) && pts(p.player.id, 'WC') != null)
    .map((p) => ({ teamId: p.teamId, value: pts(p.player.id, 'WC')!, label: `${p.player.name} ${pts(p.player.id, 'WC')} pts` }));
  const wcElim = best(elim); if (wcElim) out['wc-elim'] = wcElim;
  const yds = picks.filter((p) => typeof l.yards[p.player.id]?.DIV === 'number')
    .map((p) => ({ teamId: p.teamId, value: l.yards[p.player.id].DIV!, label: `${p.player.name} ${l.yards[p.player.id].DIV} yds` }));
  const divYds = best(yds); if (divYds) out['div-yds'] = divYds;
  const play = (id: string, r: Round) => l.plays?.[id]?.[r];
  const tds = picks.filter((p) => (play(p.player.id, 'DIV')?.td ?? 0) > 0)
    .map((p) => ({ teamId: p.teamId, value: play(p.player.id, 'DIV')!.td, label: `${p.player.name} ${play(p.player.id, 'DIV')!.td}-yard TD` }));
  const divTd = best(tds); if (divTd) out['div-td'] = divTd;
  // Real points a player put on the scoreboard; kickers don't count, defenses do (their TDs and safeties).
  const scorers = picks.filter((p) => slotPos(p.player.position) !== 'K' && (play(p.player.id, 'CONF')?.game ?? 0) > 0)
    .map((p) => ({ teamId: p.teamId, value: play(p.player.id, 'CONF')!.game, label: `${p.player.name} ${play(p.player.id, 'CONF')!.game} game pts` }));
  const confPts = best(scorers); if (confPts) out['conf-pts'] = confPts;
  const confTeams = l.teams.filter((t) => picks.some((p) => p.teamId === t.id && pts(p.player.id, 'CONF') != null))
    .map((t) => ({ teamId: t.id, value: round1(picks.filter((p) => p.teamId === t.id).reduce((s, p) => s + (pts(p.player.id, 'CONF') ?? 0), 0)), label: t.name }));
  const confLow = best(confTeams.map((r) => ({ ...r, label: `${r.value} pts as a team` })), true); if (confLow) out['conf-low'] = confLow;
  // Latest pick whose player got any Super Bowl points (negative counts).
  const scored = [...picks].reverse().filter((p) => { const v = pts(p.player.id, 'SB'); return v != null && v !== 0; });
  const lateLabel = (p: typeof picks[number]) => `${p.player.name} (pick ${p.n + 1}) ${pts(p.player.id, 'SB')} pts`;
  if (scored.length) {
    const late = scored[0];
    const next = scored.find((p) => p.teamId !== late.teamId);
    out['sb-late'] = { ...pack([{ teamId: late.teamId, label: lateLabel(late) }]), ...(next ? { runnerUp: pack([{ teamId: next.teamId, label: lateLabel(next) }]) } : {}) };
  }
  const f = l.finalScore;
  if (f) {
    const total = f.winnerScore + f.loserScore;
    const guesses = l.teams.filter((t) => t.prediction && t.prediction.winner === f.winner).map((t) => {
      const p = t.prediction!;
      // Closest total, then closest winner score, then closest loser score.
      const value = Math.abs(p.winnerScore + p.loserScore - total) * 10000 + Math.abs(p.winnerScore - f.winnerScore) * 100 + Math.abs(p.loserScore - f.loserScore);
      return { teamId: t.id, value, label: `guessed ${p.winner} ${p.winnerScore}-${p.loserScore}` };
    });
    const g = best(guesses, true); if (g) out['sb-guess'] = g;
  }
  return out;
}

type FetchJson = (url: string) => Promise<unknown>;
const SLEEPER_STATS = 'https://api.sleeper.com/stats/nfl';
const POS_QUERY = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].map((p) => `position[]=${p}`).join('&');
const REFRESH_MS = 10 * 60 * 1000;
/** While an NFL playoff game is on, points are pulled every minute (Sleeper updates stats during games). */
const LIVE_REFRESH_MS = 60 * 1000;
export function gameOn(l: PlayoffLeague, nowMs: number): boolean {
  return (l.nflGames ?? []).some((g) => {
    if (g.state === 'in') return true;
    const start = Date.parse(g.date);
    // A game that should have started in the last 5 hours but still says 'pre' or just went final (last points).
    return g.state !== 'post' ? start <= nowMs && nowMs - start < 5 * 3600_000 : nowMs - start < 4 * 3600_000 && start <= nowMs;
  });
}

/** Pulls each playoff round's stats from Sleeper for the drafted players. Rounds Sleeper can't serve are left alone. */
export async function refreshPoints(l: PlayoffLeague, fetchJson: FetchJson): Promise<boolean> {
  const ids = new Set(l.draft.picks.map((p) => p.player.id));
  if (!ids.size) return false;
  const key = l.settings.scoring === 'ppr' ? 'pts_ppr' : l.settings.scoring === 'std' ? 'pts_std' : 'pts_half_ppr';
  let changed = false;
  for (const round of ROUNDS) {
    const week = l.settings.sleeperWeeks[round];
    let rows: unknown;
    try { rows = await fetchJson(`${SLEEPER_STATS}/${l.season}/${week}?season_type=post&${POS_QUERY}`); } catch { continue; }
    if (!Array.isArray(rows)) continue;
    for (const raw of rows) {
      const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const id = `sleeper-${String(row.player_id ?? '')}`;
      if (!ids.has(id)) continue;
      const stats = (row.stats && typeof row.stats === 'object' ? row.stats : {}) as Record<string, unknown>;
      const played = stats.gp != null ? Number(stats.gp) > 0 : Object.keys(stats).some((k) => k.startsWith('pts_'));
      if (!played) continue;
      const isDef = /^sleeper-[A-Z]{2,3}$/.test(id) || (row.player as Record<string, unknown> | undefined)?.position === 'DEF';
      const custom = l.settings.scoringCustom ?? {};
      const std = Number(stats.pts_std) || 0;
      const rec = Number(stats.rec) || 0;
      // Sleeper sometimes sends a game's stats without its points (seen on a few defenses): work them out from the stats.
      const noPoints = stats[key] == null && stats.pts_std == null;
      const sleeper = stats[key] != null ? Number(stats[key]) || 0 : key === 'pts_ppr' ? std + rec : key === 'pts_half_ppr' ? std + rec / 2 : std;
      const pts = round1(noPoints ? fullPoints(stats, l.settings.scoring, custom, isDef)
        : Object.keys(custom).length ? scoreStats(stats, l.settings.scoring, custom, isDef, sleeper) : sleeper);
      if (l.points[id]?.[round] !== pts) { (l.points[id] ??= {})[round] = pts; changed = true; }
      const yds = round1((Number(stats.rush_yd) || 0) + (Number(stats.rec_yd) || 0));
      if (yds && l.yards[id]?.[round] !== yds) { (l.yards[id] ??= {})[round] = yds; changed = true; }
      const n = (k: string) => Number(stats[k]) || 0;
      const td = Math.max(n('rush_td_lng'), n('rec_td_lng'), n('kr_td_lng'), n('pr_td_lng'));
      const game = isDef ? 6 * (n('def_td') + n('def_st_td')) + 2 * n('safe')
        : 6 * (n('anytime_tds') || n('rush_td') + n('rec_td') + n('st_td') + n('fum_rec_td')) + 2 * (n('rush_2pt') + n('rec_2pt'));
      const before = l.plays?.[id]?.[round];
      if (!before || before.td !== td || before.game !== game) { ((l.plays ??= {})[id] ??= {})[round] = { td, game }; changed = true; }
    }
  }
  return changed;
}

const ESPN_NFL = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard';
/** ESPN's postseason week for each round (week 4 is the Pro Bowl). */
const ESPN_WEEK: Record<Round, number> = { WC: 1, DIV: 2, CONF: 3, SB: 5 };

export interface NflPlayoffGame {
  id: string; round: Round; date: string; state: 'pre' | 'in' | 'post';
  /** ESPN's short status line: "Sun 1:00 PM EST", "3rd 4:12", "Final". */
  detail: string;
  home: string; away: string; homeScore: number | null; awayScore: number | null;
}

/** One round's games off an ESPN scoreboard. */
export function parsePlayoffGames(board: unknown, round: Round): NflPlayoffGame[] {
  const o = (v: unknown) => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
  const events = Array.isArray(o(board).events) ? o(board).events as unknown[] : [];
  const out: NflPlayoffGame[] = [];
  for (const raw of events) {
    const e = o(raw);
    const comp = o(Array.isArray(e.competitions) ? e.competitions[0] : null);
    const teams = (Array.isArray(comp.competitors) ? comp.competitors : []).map(o);
    const side = (h: string) => teams.find((c) => c.homeAway === h) ?? teams[h === 'home' ? 0 : 1] ?? {};
    const abbr = (c: Record<string, unknown>) => { const a = String(o(c.team).abbreviation ?? '').toUpperCase(); return NFL_ALIAS[a] ?? a; };
    const st = o(o(e.status ?? comp.status).type);
    const state = st.state === 'in' ? 'in' : st.state === 'post' || st.completed === true ? 'post' : 'pre';
    const score = (c: Record<string, unknown>) => (state === 'pre' || c.score == null || c.score === '' ? null : Number(c.score));
    const home = side('home'), away = side('away');
    if (!abbr(home) || !abbr(away)) continue;
    out.push({
      id: String(e.id ?? `${round}-${abbr(away)}-${abbr(home)}`), round, date: String(e.date ?? ''), state,
      detail: String(st.shortDetail ?? st.detail ?? ''), home: abbr(home), away: abbr(away), homeScore: score(home), awayScore: score(away),
    });
  }
  return out;
}
const NFL_ALIAS: Record<string, string> = { WSH: 'WAS', JAC: 'JAX', LA: 'LAR' };

/**
 * NFL playoff results from ESPN: which rounds are over, the teams that lost (added to the eliminated list),
 * and the Super Bowl final score. Returns false when ESPN couldn't be reached.
 */
export async function syncNflResults(l: PlayoffLeague, fetchJson: FetchJson): Promise<boolean> {
  let reached = false;
  for (const round of ROUNDS) {
    let board: Record<string, unknown>;
    try { board = (await fetchJson(`${ESPN_NFL}?seasontype=3&week=${ESPN_WEEK[round]}&dates=${l.season}`) ?? {}) as Record<string, unknown>; } catch { continue; }
    reached = true;
    const games = parsePlayoffGames(board, round);
    if (games.length) l.nflGames = [...(l.nflGames ?? []).filter((g) => g.round !== round), ...games].sort((a, b) => a.date.localeCompare(b.date));
    const events = (Array.isArray(board.events) ? board.events : []) as Record<string, unknown>[];
    const done = events.filter((e) => ((e.status as Record<string, unknown>)?.type as Record<string, unknown>)?.completed === true);
    // Super Bowl kickoff: guesses lock then.
    if (round === 'SB' && events[0] && typeof events[0].date === 'string' && !Number.isNaN(Date.parse(events[0].date))) l.sbKickoff = new Date(events[0].date).toISOString();
    if (events.length && done.length === events.length) (l.roundsFinal ??= {})[round] = true;
    for (const e of done) {
      const comp = ((Array.isArray(e.competitions) ? e.competitions[0] : null) ?? {}) as Record<string, unknown>;
      const teams = (Array.isArray(comp.competitors) ? comp.competitors : []) as Record<string, unknown>[];
      const abbr = (c: Record<string, unknown>) => { const a = String((c.team as Record<string, unknown>)?.abbreviation ?? '').toUpperCase(); return NFL_ALIAS[a] ?? a; };
      const win = teams.find((c) => c.winner === true);
      const lose = teams.find((c) => c.winner === false);
      if (!win || !lose) continue;
      if (NFL_TEAMS.includes(abbr(lose)) && !l.eliminated.includes(abbr(lose))) l.eliminated.push(abbr(lose));
      if (round === 'SB' && !l.finalScore && NFL_TEAMS.includes(abbr(win))) {
        l.finalScore = { winner: abbr(win), winnerScore: Number(win.score) || 0, loserScore: Number(lose.score) || 0 };
      }
    }
  }
  l.eliminated = inOrderOut(l, l.eliminated);
  return reached;
}

/**
 * Knocked-out teams in the order they lost. The bracket page tells who won a game between two teams that are both out
 * by who went out later, so a round ESPN failed to send on time must not land at the end of the list.
 */
export function inOrderOut(l: PlayoffLeague, teams: string[]): string[] {
  const lostIn = new Map<string, number>();
  for (const g of l.nflGames ?? []) {
    if (g.state !== 'post' || g.homeScore == null || g.awayScore == null || g.homeScore === g.awayScore) continue;
    lostIn.set(g.homeScore < g.awayScore ? g.home : g.away, ROUNDS.indexOf(g.round));
  }
  return [...new Set(teams)].sort((a, b) => (lostIn.get(a) ?? -1) - (lostIn.get(b) ?? -1));
}

/** Once a round is over, its challenges go to the stats leader (kept up to date for stat fixes) unless the organizer picked. */
export function autoChallenges(l: PlayoffLeague): boolean {
  const tips = challengeSuggestions(l);
  let changed = false;
  for (const c of l.settings.challenges) {
    const tip = tips[c.key];
    const cur = l.challenges[c.key];
    const over = l.roundsFinal?.[c.round] || (c.key === 'sb-guess' && !!l.finalScore);
    if (!tip || !over || (cur && !cur.auto)) continue;
    if (cur && cur.why === tip.why && cur.winners.join() === tip.teamIds.join()) continue;
    l.challenges[c.key] = { winners: tip.teamIds, auto: true, why: tip.why };
    changed = true;
  }
  // Keep the player lines + runner-up next to every winner that came from the stats.
  for (const [key, cur] of Object.entries(l.challenges)) {
    const tip = tips[key];
    if (!tip || cur.winners.join() !== tip.teamIds.join()) continue;
    const hits = JSON.stringify(tip.hits), runner = JSON.stringify(tip.runnerUp ?? null);
    if (JSON.stringify(cur.hits ?? null) === hits && JSON.stringify(cur.runnerUp ?? null) === runner) continue;
    cur.hits = tip.hits; cur.runnerUp = tip.runnerUp ?? null;
    changed = true;
  }
  return changed;
}

/** Points, NFL results and auto challenge winners, all in one go. */
export async function refreshAll(l: PlayoffLeague, fetchJson: FetchJson): Promise<void> {
  await refreshPoints(l, fetchJson).catch(() => false);
  await syncNflResults(l, fetchJson).catch(() => false);
  autoChallenges(l);
}

// ---- Champions -----------------------------------------------------------------

/** The Super Bowl is final and the stats are in, so the league has a champion. */
export const seasonOver = (l: PlayoffLeague) => l.draft.status === 'done' && l.roundsFinal?.SB === true && standings(l).some((r) => r.total > 0);

/** This season's trophy (ties share it), once the season is over. */
export function seasonTrophy(l: PlayoffLeague): Trophy | null {
  if (!seasonOver(l)) return null;
  const table = standings(l);
  const top = table.filter((r) => r.place === 1);
  const owners = top.map((r) => hideEmail(l.teams.find((t) => t.id === r.teamId)?.ownerName ?? '')).filter(Boolean);
  const last = table[table.length - 1];
  return {
    season: l.season, team: top.map((r) => hideEmail(r.name)).join(' and '), points: top[0].total,
    ...(owners.length ? { owner: owners.join(' and ') } : {}),
    ...(last.place > 1 ? { last: hideEmail(last.name) } : {}),
  };
}
/** Every champion, newest season first. */
export function trophyCase(l: PlayoffLeague): Trophy[] {
  const now = seasonTrophy(l);
  return [...(now ? [now] : []), ...(l.trophies ?? []).filter((t) => !now || t.season !== now.season)].sort((a, b) => b.season - a.season);
}

// ---- What the page gets --------------------------------------------------------

export function view(l: PlayoffLeague, userId: string, nowMs = Date.now()) {
  const myTeam = l.teams.find((t) => t.ownerId === userId) ?? null;
  return {
    ...l,
    // Names other people see never carry an email address (older leagues may have saved one).
    commissionerName: hideEmail(l.commissionerName ?? ''),
    // Invite links are the organizer's to hand out; nobody else gets them (they'd let a stranger take the spot).
    teams: l.teams.map((t) => ({ ...t, name: hideEmail(t.name), ownerName: hideEmailOrNull(t.ownerName), invite: l.commissionerId === userId && !t.ownerId ? t.invite : undefined, drawing: t.drawing ? { url: t.drawing.url, at: t.drawing.at } : undefined, reserved: !t.ownerId && !!t.invite || undefined })),
    viewers: undefined,
    chatReports: undefined,
    picReports: undefined,
    chatAlertAt: undefined,
    queues: undefined,
    liveCards: undefined,
    pass: l.pass ? { at: l.pass.at } : null,
    trophies: l.pass ? trophyCase(l) : [],
    trophyCount: trophyCase(l).length,
    seasonOver: seasonOver(l),
    chatMedia: { gifs: false, photos: false },
    myQueue: myTeam ? l.queues?.[myTeam.id] ?? [] : [],
    // Only the organizer sees who else is following; everyone sees owners' display names.
    isCommissioner: l.commissionerId === userId,
    myTeamId: myTeam?.id ?? null,
    onClock: teamOnClock(l),
    clockLeft: clockLeft(l, nowMs),
    clockTotal: l.draft.status === 'live' ? pickSecondsAt(l) : null,
    paused: l.draft.status === 'live' && (l.draft.hold === true || (!l.draft.clockAt && pickSecondsAt(l) > 0)),
    chat: (l.chat ?? []).slice(-100).map((c) => (c.name?.includes('@') ? { ...c, name: hideEmail(c.name) } : c)),
    totalPicks: totalPicks(l),
    standings: standings(l).map((r) => ({ ...r, name: hideEmail(r.name) })),
    suggestions: challengeSuggestions(l),
    scoringTable: scoringTable(l.settings.scoring, l.settings.scoringCustom),
    venmo: l.settings.venmo,
  };
}

const summary = (l: PlayoffLeague, userId: string) => {
  const mine = l.teams.find((t) => t.ownerId === userId);
  // For the league cards in the Fantasy Playoff Showdown app: where you stand, or that it's your pick.
  const row = mine && l.draft.status === 'done' ? standings(l).find((r) => r.teamId === mine.id) : null;
  return {
    id: l.id, name: l.name, season: l.season, status: l.draft.status, teams: l.teams.length,
    isCommissioner: l.commissionerId === userId, myTeam: mine?.name ?? null,
    draftAt: l.settings.draftAt, draftStartAt: l.settings.draftStartAt ?? null, updatedAt: l.updatedAt,
    ...(row ? { myPlace: row.place, myPoints: Math.round(row.total * 10) / 10 } : {}),
    ...(mine && l.draft.status === 'live' ? { myTurn: teamOnClock(l) === mine.id, picksMade: l.draft.picks.length, totalPicks: totalPicks(l) } : {}),
    // The app's league card shows your roster filling up: one square per spot, colored by the player's position.
    ...(mine && l.draft.status !== 'setup' ? { slots: l.settings.slots, myPositions: l.draft.picks.filter((p) => p.teamId === mine.id).map((p) => p.player.position) } : {}),
  };
};

// ---- Routes --------------------------------------------------------------------

export interface PlayoffDeps {
  store: PlayoffStore; newShortId?: () => string; newJoinCode?: () => string;
  /** The playoff player list (every active player); falls back to the draft pool. */
  players?: () => Player[];
  /** Live NFL playoff race (standings + odds); null when offline. */
  nflRace?: (season: number) => Promise<NflRace | null>;
  /** Phone alerts in the Fantasy Playoff Showdown app (draft started, you're on the clock). Never throws. */
  notify?: (userIds: string[], note: { title: string; body: string; path?: string }) => Promise<number | void>;
  /** Account > Send a test alert waits this long first, so the phone can be locked (live: 8 s). */
  testAlertWaitMs?: number;
  /** The site's demo league. Only its organizer may put a league in everyone's list (featured). */
  demoLeagueId?: string;
  /** One-time "Pick your draft time" note to an organizer: a phone alert if they have the app, else an email.
   *  Returns whether it went out. Absent = no nudges. */
  nudgeOrganizer?: (userId: string, note: OrganizerNudge) => Promise<boolean>;
  /** App Store purchases: Apple's signature check and the purchase table. Absent = nothing for sale. */
  purchases?: { verify: (jws: string) => Promise<Record<string, unknown>>; store: PurchaseStore };
  /** GIPHY (family-safe ratings only). Absent = no GIF button. */
  gifs?: {
    search: (q: string) => Promise<ChatGif[]>;
    /** One GIF by id, with its rating, so a posted id can't sneak past the rating filter. */
    byId: (id: string) => Promise<(ChatGif & { rating: string }) | null>;
  };
  /** Chat photos: an automatic image check, then a public bucket. Absent = no photo button. */
  /** Live Activity pushes (the app's Lock Screen draft card). Returns tokens that are gone. */
  /** Keeps the server working after the answer is sent (Supabase EdgeRuntime.waitUntil). Absent = work inline. */
  later?: (job: Promise<unknown>) => void;
  /** Draft room check-ins (who is here before the draft), kept outside the league so check-ins don't churn saves. */
  lobby?: {
    seen: (leagueId: string, teamId: string) => Promise<void>;
    list: (leagueId: string) => Promise<Record<string, string>>;
  };
  /** Pick reactions (🔥 😂 🗑️), kept outside the league row so taps during the draft don't churn saves and backups. */
  reactions?: {
    set: (leagueId: string, n: number, playerId: string, userId: string, kind: Reaction | null) => Promise<void>;
    list: (leagueId: string) => Promise<{ n: number; playerId: string; userId: string; kind: string }[]>;
    /** Drops every reaction in the league (the draft was reset). */
    clear?: (leagueId: string) => Promise<void>;
  };
  liveCard?: { send: (targets: { token: string; sandbox: boolean; event: 'update' | 'end'; state: Record<string, unknown> }[]) => Promise<string[]> };
  photos?: {
    check: (jpeg: Uint8Array) => Promise<'ok' | 'blocked'>;
    put: (path: string, jpeg: Uint8Array) => Promise<string>;
    remove: (paths: string[]) => Promise<void>;
    /** Spend guard: image checks so far (person + league in the last 24 hours, everyone since the 1st of the month, UTC). */
    used?: (userId: string, leagueId: string, nowMs: number) => Promise<{ person: number; league: number; month: number }>;
    /** Counts one image check (logged before the check runs, so failed calls count too). */
    log?: (userId: string, leagueId: string) => Promise<void>;
    /** Monthly ceiling on image checks (default PHOTO_LIMITS.perMonth). */
    perMonth?: number;
  };
}
export const REACTIONS = ['fire', 'laugh', 'trash'] as const;
export type Reaction = typeof REACTIONS[number];
export type ReactionCounts = Record<Reaction, number> & { mine?: Reaction };

/** Reaction counts by pick number (only reactions to the player who is that pick now), and the draft's awards. */
export function tallyReactions(l: PlayoffLeague, rows: { n: number; playerId: string; userId: string; kind: string }[], userId: string) {
  const byN = new Map(l.draft.picks.map((p) => [p.n, p]));
  const out: Record<number, ReactionCounts> = {};
  for (const r of rows) {
    if (byN.get(r.n)?.player.id !== r.playerId || !(REACTIONS as readonly string[]).includes(r.kind)) continue;
    const c = out[r.n] ??= { fire: 0, laugh: 0, trash: 0 };
    c[r.kind as Reaction]++;
    if (r.userId === userId) c.mine = r.kind as Reaction;
  }
  // Most trashed pick (and the crowd's favorite and funniest): most taps wins, the earlier pick on a tie.
  const top = (k: Reaction) => {
    const best = Object.entries(out).map(([n, c]) => ({ n: Number(n), count: c[k] })).filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count || a.n - b.n)[0];
    return best ?? null;
  };
  return { reactions: out, awards: { trash: top('trash'), fire: top('fire'), laugh: top('laugh') } };
}

/** Saves the NFL teams' expected playoff games once the draft ends, so the grades stay put after that. */
// Only saved from real odds taken before the playoffs start: if ESPN is down the grades use seeds for now and the
// next save tries again; once a round is played the odds describe results, so seeds stay.
async function snapTeamGames(l: PlayoffLeague, deps: PlayoffDeps): Promise<boolean> {
  if (l.draft.status !== 'done' || l.draft.teamGames || !l.settings.playoffTeams.length || !deps.nflRace) return false;
  if (ROUNDS.some((r) => l.roundsFinal?.[r])) return false;
  const race = await deps.nflRace(l.season).catch(() => null);
  if (!race?.teams.some((t) => t.superBowlPct != null)) return false;
  l.draft.teamGames = expectedGames(l.settings.playoffTeams, race);
  return true;
}

/** Guest (signed-out) views of public leagues, kept briefly per league version. */
const guestViews = new Map<string, { at: number; body: unknown }>();
const GUEST_VIEW_MS = 15_000;
export const clearGuestViews = () => guestViews.clear();

/** Draft grades for a finished draft (empty before then). */
export function gradesFor(l: PlayoffLeague, pool?: Player[]): TeamGrade[] {
  if (l.draft.status !== 'done') return [];
  const teams = new Set(l.settings.playoffTeams.map((t) => t.team));
  const ranks = pool ? new Map(playoffRanks(pool.filter((p) => teams.has(p.team))).map((p) => [p.id, p.rank])) : null;
  const input = {
    id: l.id, teams: l.teams, slots: l.settings.slots, picks: l.draft.picks, seeds: l.settings.playoffTeams,
    games: l.draft.teamGames ?? expectedGames(l.settings.playoffTeams, null),
    rankOf: (id: string) => ranks?.get(id),
  };
  const grades = draftGrades({ ...input, savage: !!l.pass && l.settings.roast === 'savage' });
  if (l.pass) return grades;
  // No League Pass: the first half of each team's savage roast. The rest is never sent.
  const savage = new Map(draftGrades({ ...input, savage: true }).map((g) => [g.teamId, g.line]));
  return grades.map((g) => ({ ...g, tease: firstHalf(savage.get(g.teamId) ?? '') }));
}
const firstHalf = (line: string) => { const w = line.split(' '); return w.slice(0, Math.max(2, Math.floor(w.length / 2))).join(' '); };

/** Chat photo limits. The check is our own free filter (photo-check function); the monthly cap keeps it inside Supabase's free plan. */
export const PHOTO_LIMITS = { personPerDay: 10, leaguePerDay: 40, perMonth: 5000 };
/** Longest side the photo check takes (the app sends 1280 px). */
export const PHOTO_MAX_SIDE = 1300;
export { jpegSize };
/** GIPHY ratings allowed in chat (G and PG). */
export const GIF_RATINGS = ['g', 'pg'];

/** A JPEG from the app, through the spend guard and the free photo filter. Chat photos and team drawings share the limits. */
async function checkedJpeg(ctx: Ctx, photos: NonNullable<PlayoffDeps['photos']>, userId: string, leagueId: string, image: unknown, what: 'photo' | 'picture'): Promise<{ jpeg: Uint8Array } | Res> {
  const raw = str(image, 4_500_000).replace(/^data:image\/jpeg;base64,/, '');
  let jpeg: Uint8Array;
  try { jpeg = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)); } catch { return bad(`That ${what} could not be read.`); }
  if (jpeg.length < 100 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return bad(`Send a JPEG ${what}.`);
  if (jpeg.length > 3_000_000) return bad(`That ${what} is too big.`);
  // The app shrinks photos to 1280 px; bigger ones would take the free photo check past its CPU budget.
  const size = jpegSize(jpeg);
  if (!size) return bad(`That ${what} could not be read.`);
  if (Math.max(size.w, size.h) > PHOTO_MAX_SIDE) return bad(`That ${what} is too big.`);
  if (photos.used) {
    const u = await photos.used(userId, leagueId, ctx.now().getTime()).catch(() => null);
    if (!u) return { status: 502, body: 'Photos are not answering. Try again in a minute.' };
    if (u.month >= (photos.perMonth ?? PHOTO_LIMITS.perMonth)) return { status: 429, body: 'Photos and drawings are taking a break until the 1st of next month. GIFs and messages still work.' };
    if (u.person >= PHOTO_LIMITS.personPerDay) return { status: 429, body: `That's ${PHOTO_LIMITS.personPerDay} photos and drawings today. Try again tomorrow.` };
    if (u.league >= PHOTO_LIMITS.leaguePerDay) return { status: 429, body: 'This league has sent a lot of photos today. Try again tomorrow, GIFs still work.' };
  }
  if (photos.log && !(await photos.log(userId, leagueId).then(() => true, () => false))) {
    return { status: 502, body: 'Photos are not answering. Try again in a minute.' };
  }
  const verdict = await photos.check(jpeg).catch(() => null);
  if (verdict === null) return { status: 502, body: `The ${what} check is not answering. Try again in a minute.` };
  if (verdict === 'blocked') return bad(`That ${what} can't be used here. Keep it friendly.`);
  return { jpeg };
}

/** The demo league on hood-league.com/playoffs (frontend PlayoffWelcome.js DEMO_LEAGUE). */
const DEMO_LEAGUE_ID = 'rcd9bwnzbd28';
/** Who may feature a league: the demo league's organizer (Weltzcraft). No account id is kept in the code. */
async function featureOwner(deps: PlayoffDeps): Promise<string | null> {
  const demo = await deps.store.get(deps.demoLeagueId ?? DEMO_LEAGUE_ID).catch(() => null);
  return demo?.league.commissionerId ?? null;
}
/** Whether a league open would pull ESPN bowls, the NFL race or Sleeper points right now. */
function needsOutsideRefresh(league: PlayoffLeague, deps: PlayoffDeps, now: Date): boolean {
  const every = gameOn(league, now.getTime()) ? LIVE_REFRESH_MS : REFRESH_MS;
  const month = now.getUTCMonth();
  const bowlSeason = month === 11 || month === 0 || month === 10;
  if (league.draft.status === 'setup') {
    const bowlsStale = !league.bowlsTriedAt || now.getTime() - Date.parse(league.bowlsTriedAt) > BOWL_CHECK_MS;
    return (bowlSeason && bowlsStale) || ((!league.playoffTeamsManual || halfSet(league, deps.players?.() ?? [])) && !!deps.nflRace);
  }
  return league.draft.status === 'done' && (!league.pointsUpdatedAt || now.getTime() - Date.parse(league.pointsUpdatedAt) > every);
}
/** Pulls bowls / NFL race / points into the league when they are due. True when something changed. */
async function syncOutside(league: PlayoffLeague, ctx: { now: () => Date; fetchJson: FetchJson }, deps: PlayoffDeps): Promise<boolean> {
  let dirty = false;
  const now = ctx.now();
  const every = gameOn(league, now.getTime()) ? LIVE_REFRESH_MS : REFRESH_MS;
  const stale = !league.pointsUpdatedAt || now.getTime() - Date.parse(league.pointsUpdatedAt) > every;
  const month = now.getUTCMonth();
  const bowlSeason = month === 11 || month === 0 || month === 10;
  const bowlsStale = !league.bowlsTriedAt || now.getTime() - Date.parse(league.bowlsTriedAt) > BOWL_CHECK_MS;
  if (league.draft.status === 'setup' && bowlSeason && bowlsStale) {
    if (await syncBowls(league, ctx.fetchJson).catch(() => false)) league.bowlsCheckedAt = now.toISOString();
    league.bowlsTriedAt = now.toISOString();
    dirty = true;
  }
  if (league.draft.status === 'setup' && (!league.playoffTeamsManual || halfSet(league, deps.players?.() ?? [])) && deps.nflRace) {
    const race = await deps.nflRace(league.season).catch(() => null);
    if (race && autoFillPlayoffTeams(league, race, now.toISOString(), deps.players?.())) dirty = true;
  }
  if (league.draft.status === 'done' && stale) {
    await refreshAll(league, ctx.fetchJson);
    league.pointsUpdatedAt = now.toISOString();
    dirty = true;
  }
  return dirty;
}
/** The background half of a league open: load the newest copy, refresh, save, send round alerts. */
async function refreshOutside(ctx: { now: () => Date; fetchJson: FetchJson }, deps: PlayoffDeps, id: string): Promise<void> {
  const found = await deps.store.get(id);
  if (!found || !needsOutsideRefresh(found.league, deps, ctx.now())) return;
  const league = found.league;
  const finalBefore = { ...(league.roundsFinal ?? {}) };
  if (!(await syncOutside(league, ctx, deps))) return;
  if (await deps.store.put(league, found.version, membersOf(league)).catch(() => false)) {
    await sendAlerts(deps, roundAlerts(finalBefore, league));
  }
}
/** view() plus, for the organizer, whether they may feature it (the Setup checkbox only shows then). */
async function viewFor(deps: PlayoffDeps, l: PlayoffLeague, userId: string, nowMs = Date.now()) {
  const lobby = deps.lobby && roomOpen(l, nowMs) ? await deps.lobby.list(l.id).catch(() => ({})) : undefined;
  const rows = deps.reactions && l.draft.status !== 'setup' ? await deps.reactions.list(l.id).catch(() => []) : [];
  const fun = tallyReactions(l, rows, userId);
  const grades = l.draft.status === 'done' ? gradesFor(l, deps.players?.()) : [];
  const v = { ...view(l, userId, nowMs), chatMedia: { gifs: !!deps.gifs, photos: !!deps.photos }, ...(lobby ? { lobby } : {}), ...fun, grades, canReact: !!deps.reactions };
  return v.isCommissioner ? { ...v, canFeature: (await featureOwner(deps)) === userId } : v;
}

/** The draft room opens this long before the set start time. */
export const ROOM_OPEN_MS = 30 * 60 * 1000;
/** Why the draft can't start yet, or null when it can. */
function cantStart(l: PlayoffLeague, pool?: Player[]) {
  if (l.draft.status !== 'setup') return 'The draft already started.';
  if (l.teams.length < 2) return 'Add at least 2 teams first.';
  if (!l.settings.playoffTeams.length) return 'Pick the NFL playoff teams first.';
  return pool ? fieldShort(l, pool) : null;
}
function startDraft(l: PlayoffLeague, nowIso: string) {
  followBowlScores(l);
  l.draft.order = [...l.draft.order.filter((tid) => l.teams.some((t) => t.id === tid))];
  if (l.draft.order.length !== l.teams.length) l.draft.order = l.teams.map((t) => t.id);
  l.draft.status = 'live'; l.draft.startedAt = nowIso; l.draft.clockAt = nowIso; l.draft.pausedLeft = null;
}
/**
 * Starts the draft at its set time (unless the organizer turned that off). Only within 3 hours of the time,
 * so a league nobody opened for days doesn't start itself out of the blue. True when it started.
 */
export function autoStartIfDue(l: PlayoffLeague, now: Date, pool?: Player[]) {
  const at = Date.parse(l.settings.draftStartAt ?? '');
  if (!Number.isFinite(at) || l.settings.autoStart === false || cantStart(l, pool)) return false;
  const ms = now.getTime();
  // The organizer cleared the draft after it started: it waits for Start or a new time, not this same one again.
  if (Date.parse(l.draft.clearedAt ?? '') >= at) return false;
  if (ms < at || ms > at + 3 * 3600 * 1000) return false;
  startDraft(l, now.toISOString());
  return true;
}
/** The draft room (check in, see who's here) is open from 30 minutes before the set time until the draft starts. */
export function roomOpen(l: PlayoffLeague, nowMs: number) {
  const at = Date.parse(l.settings.draftStartAt ?? '');
  return l.draft.status === 'setup' && Number.isFinite(at) && nowMs >= at - ROOM_OPEN_MS;
}

/** Where the draft stands, to compare before and after a save. */
const clockKey = (l: PlayoffLeague) => `${l.draft.status}:${teamOnClock(l) ?? ''}:${l.draft.picks.length}`;

/**
 * Alerts for what just changed in the draft: everyone with a team when it starts, and the owner of the team that
 * is now on the clock (unless they made the pick that put them there, which happens at the snake turn).
 */
export function draftAlerts(before: PlayoffLeague | string, after: PlayoffLeague, actorId: string | null) {
  const was = typeof before === 'string' ? before : clockKey(before);
  if (was === clockKey(after)) return [];
  const path = `/playoffs/${after.id}`;
  const notes: { userIds: string[]; title: string; body: string; path: string }[] = [];
  const started = !was.startsWith('live:') && after.draft.status === 'live';
  if (started) {
    const owners = after.teams.map((t) => t.ownerId).filter((id): id is string => !!id && id !== actorId);
    if (owners.length) notes.push({ userIds: owners, title: `${after.name}: the draft is on`, body: 'The playoff draft just started. Tap to join the draft room.', path });
  }
  if (after.draft.status === 'done' && !was.startsWith('done:') && !after.featured && after.draft.firstDoneAt === after.draft.doneAt) {
    const owners = after.teams.map((t) => t.ownerId).filter((id): id is string => !!id && id !== actorId);
    if (owners.length) notes.push({ userIds: owners, title: `${after.name}: draft grades are in`, body: 'The draft is done. See your grade and how the league roasted every pick.', path });
  }
  const onClock = after.teams.find((t) => t.id === teamOnClock(after));
  if (onClock?.ownerId && onClock.ownerId !== actorId) {
    const last = after.draft.picks.at(-1);
    const secs = pickSecondsAt(after);
    const lead = last ? `${last.player.name} just went to ${after.teams.find((t) => t.id === last.teamId)?.name ?? 'a team'}. ` : '';
    notes.push({ userIds: [onClock.ownerId], title: `You're on the clock in ${after.name}`, body: `${lead}Your pick${secs ? `: ${timeText(secs)} to choose` : ''}.`, path });
  }
  return notes;
}

/** Rounds that just became final: each team owner hears their place and points so far. */
export function roundAlerts(finalBefore: Partial<Record<Round, boolean>>, after: PlayoffLeague) {
  const fresh = ROUNDS.filter((r) => after.roundsFinal?.[r] && !finalBefore[r]);
  if (!fresh.length || after.featured) return [];
  const round = fresh[fresh.length - 1];
  const table = standings(after);
  const path = `/playoffs/${after.id}`;
  const last = round === 'SB';
  return after.teams.filter((t) => t.ownerId).map((t) => {
    const row = table.find((x) => x.teamId === t.id)!;
    const lead = table[0];
    const body = last
      ? (row.place === 1 ? `You won ${after.name} with ${row.total} points. Champion!` : `${lead.name} won with ${lead.total} points. You finished ${ordinal(row.place)} with ${row.total}.`)
      : `You're ${ordinal(row.place)} of ${table.length} with ${row.total} points${row.alive ? `, ${row.alive} players still alive` : ''}.`;
    return { userIds: [t.ownerId as string], title: last ? `${after.name} is final` : `${ROUND_NAMES[round]} round is final`, body, path };
  });
}
const ordinal = (n: number) => `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;

/** A new chat message: the other members hear it, at most once every 10 minutes each. Updates chatAlertAt. */
export function chatAlerts(l: PlayoffLeague, line: ChatLine, nowMs: number) {
  if (l.featured) return [];
  const path = `/playoffs/${l.id}`;
  const said = line.text || (line.gif ? 'sent a GIF' : line.photo ? 'sent a photo' : '');
  const body = `${line.name}: ${said}`.slice(0, 180);
  // @Team name: that team's owner hears about it right away, whatever the 10-minute spacing says.
  const mentioned = mentionedOwners(l, line.text).filter((u) => u !== line.userId);
  const members = new Set([...l.teams.map((t) => t.ownerId), l.commissionerId].filter((x): x is string => !!x && x !== line.userId && !mentioned.includes(x)));
  const sent = (l.chatAlertAt ??= {});
  const due = [...members].filter((u) => !sent[u] || nowMs - Date.parse(sent[u]) > 10 * 60_000);
  for (const u of [...due, ...mentioned]) sent[u] = new Date(nowMs).toISOString();
  const notes: { userIds: string[]; title: string; body: string; path: string }[] = [];
  if (mentioned.length) notes.push({ userIds: mentioned, title: `${line.name} mentioned you in ${l.name}`, body, path });
  if (due.length) notes.push({ userIds: due, title: `${l.name} chat`, body, path });
  return notes;
}

/**
 * Who a chat message @mentions (case doesn't matter): a team's owner by the team name, or anyone in the league by
 * their own name (full name, or first name when nobody else shares it), the organizer included.
 */
export function mentionNames(l: PlayoffLeague): { name: string; userId: string }[] {
  const people = new Map<string, string>();
  for (const t of l.teams) if (t.ownerId && t.ownerName) people.set(t.ownerId, t.ownerName);
  if (l.commissionerId && l.commissionerName && !people.has(l.commissionerId)) people.set(l.commissionerId, l.commissionerName);
  const real = (n: string) => n.trim().length >= 2 && !n.includes('@');
  const firsts = new Map<string, number>();
  for (const n of people.values()) if (real(n)) { const f = n.trim().split(/\s+/)[0].toLowerCase(); firsts.set(f, (firsts.get(f) ?? 0) + 1); }
  const out: { name: string; userId: string }[] = [];
  for (const t of l.teams) if (t.ownerId && t.name.trim()) out.push({ name: t.name.trim(), userId: t.ownerId });
  for (const [userId, n] of people) {
    if (!real(n)) continue;
    out.push({ name: n.trim(), userId });
    const first = n.trim().split(/\s+/)[0];
    if (first.length >= 3 && firsts.get(first.toLowerCase()) === 1) out.push({ name: first, userId });
  }
  return out;
}

export function mentionedOwners(l: PlayoffLeague, text: string): string[] {
  const lower = (text ?? '').toLowerCase();
  const out = new Set<string>();
  for (const { name, userId } of mentionNames(l)) {
    if (out.has(userId)) continue;
    const at = `@${name.toLowerCase()}`;
    let i = lower.indexOf(at);
    while (i >= 0) {
      const next = lower[i + at.length];
      if (next === undefined || !/[\p{L}\p{N}]/u.test(next)) { out.add(userId); break; }
      i = lower.indexOf(at, i + 1);
    }
  }
  return [...out];
}

/** What one member's Lock Screen draft card shows (same fields as DraftActivityAttributes.ContentState in the app). */
export function liveCardState(l: PlayoffLeague, userId: string, nowMs: number) {
  const mine = l.teams.find((t) => t.ownerId === userId)?.id;
  const n = l.draft.picks.length;
  const t = l.draft.order.length;
  const total = totalPicks(l);
  const teamAt = (k: number) => { const r = Math.floor(k / t); const i = k % t; return l.draft.order[r % 2 === 0 ? i : t - 1 - i]; };
  let until = -1;
  if (mine && t) for (let k = n; k < total; k++) if (teamAt(k) === mine) { until = k - n; break; }
  const onClockId = teamOnClock(l);
  const last = l.draft.picks.at(-1);
  const left = clockLeft(l, nowMs);
  const paused = l.draft.status === 'live' && (l.draft.hold === true || (!l.draft.clockAt && pickSecondsAt(l) > 0));
  return {
    onClock: l.teams.find((x) => x.id === onClockId)?.name ?? '',
    isMe: !!mine && onClockId === mine,
    pick: Math.min(n + 1, total), total, round: t ? Math.floor(Math.min(n, total - 1) / t) + 1 : 1,
    picksUntilMe: until,
    ...(left != null && !paused ? { endsAt: Math.floor(nowMs / 1000) + left } : {}),
    lastPick: last ? `${last.player.name} to ${l.teams.find((x) => x.id === last.teamId)?.name ?? 'a team'}` : '',
    paused, done: l.draft.status === 'done',
    ...(l.teams.find((x) => x.id === mine)?.cardStyle ? { style: l.teams.find((x) => x.id === mine)!.cardStyle } : {}),
  };
}
const cardKey = (l: PlayoffLeague) => `${clockKey(l)}:${l.draft.hold ? 'h' : ''}${l.draft.clockAt ? '' : 'p'}:${l.draft.picks.at(-1)?.player.id ?? ''}`;

/** Updates every member's Lock Screen draft card after the draft moved (a pick, undo, fix, pause, the end). */
async function pushLiveCards(deps: PlayoffDeps, beforeKey: string, l: PlayoffLeague, nowMs: number) {
  if (!deps.liveCard || !l.liveCards || beforeKey === cardKey(l)) return;
  // Done, or the organizer cleared the draft back to setup: the card goes away.
  const event = l.draft.status === 'live' ? 'update' as const : 'end' as const;
  const targets = Object.entries(l.liveCards).map(([u, c]) => ({ token: c.token, sandbox: c.sandbox, event, state: liveCardState(l, u, nowMs) }));
  if (targets.length) await deps.liveCard.send(targets).catch(() => []);
}

// ---- Timed alerts (run every few minutes by the database's cron calling POST playoff/tick) ----
const KICKOFF_LEAD_MS = 30 * 60 * 1000;
/** How the draft time reads in the organizer's time zone, e.g. "7:00 PM". */
function draftClock(l: PlayoffLeague): string {
  const t = l.settings.draftStartAt ? new Date(l.settings.draftStartAt) : null;
  if (!t) return '';
  try { return t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: l.settings.draftTz || 'America/Chicago' }); } catch { return t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }); }
}
/** Draft day (from 8 hours before) and one hour before, once each per start time. Changes the league when it sends. */
export function draftReminders(l: PlayoffLeague, nowMs: number) {
  const notes: { userIds: string[]; title: string; body: string; path: string }[] = [];
  const at = Date.parse(l.settings.draftStartAt ?? '');
  if (l.draft.status !== 'setup' || !Number.isFinite(at) || nowMs >= at + 15 * 60 * 1000) return notes;
  const r = (l.reminders ??= {});
  if (r.draftKey !== l.settings.draftStartAt) { r.draftKey = l.settings.draftStartAt; r.day = false; r.hour = false; }
  const who = [...new Set([l.commissionerId, ...l.teams.map((t) => t.ownerId).filter((x): x is string => !!x)])];
  const path = `/playoffs/${l.id}`;
  const left = at - nowMs;
  if (left <= 70 * 60 * 1000) {
    if (!r.hour) notes.push({ userIds: who, title: `${l.name}: draft in 1 hour`, body: `The playoff draft starts at ${draftClock(l)}. Set your queue now.`, path });
    r.hour = true; r.day = true;
  } else if (left <= 8 * 3600 * 1000 && !r.day) {
    notes.push({ userIds: who, title: `Draft day: ${l.name}`, body: `The playoff draft starts today at ${draftClock(l)}.`, path });
    r.day = true;
  }
  return notes;
}
/** Kickoff alerts: 30 minutes before each NFL playoff game, to owners with players in it. Changes the league when it sends. */
export function kickoffAlerts(l: PlayoffLeague, nowMs: number) {
  const notes: { userIds: string[]; title: string; body: string; path: string }[] = [];
  if (l.draft.status !== 'done') return notes;
  const r = (l.reminders ??= {});
  const sent = new Set(r.games ?? []);
  for (const g of l.nflGames ?? []) {
    const kick = Date.parse(g.date);
    if (g.state !== 'pre' || sent.has(g.id) || !Number.isFinite(kick) || nowMs < kick - KICKOFF_LEAD_MS || nowMs >= kick) continue;
    sent.add(g.id);
    for (const t of l.teams) {
      if (!t.ownerId) continue;
      const mine = l.draft.picks.filter((p) => p.teamId === t.id && (p.player.team === g.home || p.player.team === g.away));
      if (!mine.length) continue;
      const names = mine.map((p) => p.player.name.split(' ').slice(-1)[0]);
      notes.push({ userIds: [t.ownerId], title: `Kickoff soon: ${g.away} at ${g.home}`, body: `${mine.length === 1 ? 'Your player' : `${mine.length} of your players`}: ${names.join(', ')}. ${l.name}.`, path: `/playoffs/${l.id}` });
    }
  }
  r.games = [...sent].slice(-40);
  return notes;
}

/** Stats settle for a few minutes after the whistle, so the after-game alert waits this long. */
export const FINAL_WAIT_MS = 10 * 60_000;
/** Games that kicked off longer ago than this are old news (a league drafted late, a server catching up). */
const FINAL_FRESH_MS = 12 * 3600_000;
/**
 * NFL playoff games whose after-game alert is due now. Remembers when each game was first seen final, and marks the
 * due (and the old) ones as done, so each is announced once. Changes the league's reminders.
 */
export function gamesJustOver(l: PlayoffLeague, nowMs: number): NflPlayoffGame[] {
  if (l.draft.status !== 'done' || l.featured) return [];
  const due: NflPlayoffGame[] = [];
  for (const g of l.nflGames ?? []) {
    if (g.state !== 'post') continue;
    const seen = l.reminders?.finals?.[g.id];
    if (seen === '') continue;
    const finals = ((l.reminders ??= {}).finals ??= {});
    if (!(nowMs - Date.parse(g.date) <= FINAL_FRESH_MS)) finals[g.id] = '';
    else if (!seen) finals[g.id] = new Date(nowMs).toISOString();
    else if (nowMs - Date.parse(seen) >= FINAL_WAIT_MS) { finals[g.id] = ''; due.push(g); }
  }
  return due;
}
/**
 * After a game: one alert to each team with players in it, and nobody else, with what those players scored.
 * `withPlace` adds where the team stands (left out when the round-is-final alert says it in the same pass).
 */
export function gameOverAlerts(l: PlayoffLeague, games: NflPlayoffGame[], withPlace = true): Note[] {
  const notes: Note[] = [];
  const table = standings(l);
  for (const g of games) {
    const homeWon = (g.homeScore ?? 0) >= (g.awayScore ?? 0);
    const [win, lose] = homeWon ? [g.home, g.away] : [g.away, g.home];
    const [hi, lo] = homeWon ? [g.homeScore, g.awayScore] : [g.awayScore, g.homeScore];
    for (const t of l.teams) {
      if (!t.ownerId) continue;
      const mine = l.draft.picks.filter((p) => p.teamId === t.id && (p.player.team === g.home || p.player.team === g.away))
        .map((p) => ({ p, pts: playerRoundPoints(l, p.player.id, g.round) ?? 0 }))
        .sort((a, b) => b.pts - a.pts);
      if (!mine.length) continue;
      const total = round1(mine.reduce((s, x) => s + x.pts, 0));
      const row = table.find((x) => x.teamId === t.id)!;
      const place = withPlace ? ` You're ${ordinal(row.place)} of ${table.length} with ${row.total}.` : '';
      notes.push({
        userIds: [t.ownerId], path: `/playoffs/${l.id}`,
        title: `${win} beat ${lose}${hi != null && lo != null ? ` ${hi}-${lo}` : ''}: you got ${total} points`,
        body: `${mine.map((x) => `${x.p.player.name} ${x.pts}`).join(', ')}.${place} ${l.name}.`,
      });
    }
  }
  return notes;
}

/** Clinch alerts go out 9 AM to 8 PM US Central; a late-night clinch waits for the morning pass. */
export const clinchQuiet = (nowMs: number) => { const h = new Date(nowMs).getUTCHours(); return h >= 2 && h < 15; };
const nickname = (name: string) => name.trim().split(/\s+/).at(-1) ?? name;
const andList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
/** "Sat, Jan 10 at 7:00 PM" in the organizer's time zone. */
function draftWhen(l: PlayoffLeague): string {
  const t = l.settings.draftStartAt ? new Date(l.settings.draftStartAt) : null;
  if (!t || Number.isNaN(t.getTime())) return '';
  const tz = l.settings.draftTz || 'America/Chicago';
  try { return `${t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: tz })} at ${draftClock(l)}`; } catch { return ''; }
}

/**
 * NFL teams that newly clinched a playoff spot, for a league still before its draft. The first look only remembers who
 * has clinched (so a new league isn't flooded with old news). Changes the league's reminders when the list grows.
 */
export function newClinches(l: PlayoffLeague, race: NflRace | null): string[] {
  if (!race || l.draft.status !== 'setup' || l.featured) return [];
  const now = race.teams.filter((t) => t.clinch && t.clinch !== 'e').map((t) => t.team);
  const r = (l.reminders ??= {});
  if (!r.clinched) { r.clinched = now; return []; }
  const fresh = now.filter((t) => !r.clinched!.includes(t));
  if (fresh.length) r.clinched = [...r.clinched, ...fresh];
  return fresh;
}

/**
 * One "clinched a playoff spot" alert per person, however many of their leagues are waiting on a draft.
 * `hits` are the leagues that just saw new clinches (saved), with the NFL race they came from.
 */
export function clinchAlerts(hits: { league: PlayoffLeague; teams: string[]; race: NflRace }[]) {
  const byUser = new Map<string, { teams: string[]; leagues: PlayoffLeague[]; race: NflRace }>();
  for (const h of hits) {
    const who = new Set([h.league.commissionerId, ...h.league.teams.map((t) => t.ownerId)].filter((x): x is string => !!x));
    for (const u of who) {
      const row = byUser.get(u) ?? { teams: [], leagues: [], race: h.race };
      for (const t of h.teams) if (!row.teams.includes(t)) row.teams.push(t);
      row.leagues.push(h.league);
      byUser.set(u, row);
    }
  }
  const notes: { userIds: string[]; title: string; body: string; path: string }[] = [];
  for (const [userId, { teams, leagues, race }] of byUser) {
    const names = teams.map((t) => nickname(race.teams.find((x) => x.team === t)?.name ?? t));
    const locked = race.teams.filter((t) => t.clinch && t.clinch !== 'e').length;
    const title = `${andList(names)} clinched ${names.length === 1 ? 'a playoff spot' : 'playoff spots'}`;
    const l = leagues[0];
    const spots = `${Math.min(locked, 14)} of 14 playoff spots are locked.`;
    const when = draftWhen(l);
    const tail = leagues.length > 1
      ? ` Your ${leagues.length} leagues draft once the field is set.`
      : when ? ` ${l.name} drafts ${when}.` : l.commissionerId === userId ? ` ${l.name} has no draft time yet, pick one.` : ` ${l.name} drafts once the field is set.`;
    notes.push({ userIds: [userId], title, body: spots + tail, path: leagues.length > 1 ? '/playoffs' : `/playoffs/${l.id}` });
  }
  return notes;
}

// ---- Bowl game alerts ----------------------------------------------------------
type Note = { userIds: string[]; title: string; body: string; path: string };
const BOWL_DAY_LEAD_MS = 12 * 3600 * 1000;
/** A final score only makes news for a day; older ones (a draw after the game, a new feature) stay quiet. */
const BOWL_FINAL_FRESH_MS = 24 * 3600 * 1000;
const leagueTz = (l: PlayoffLeague) => l.settings.draftTz || 'America/Chicago';
/** Kickoff of a bowl game (ESPN's, or the date the organizer typed for a game they added), or NaN. */
function bowlKick(l: PlayoffLeague, name: string): number {
  const g = (l.bowlGames ?? []).find((x) => x.name === name);
  return Date.parse(g?.date ?? (l.settings.bowlsAdded ?? []).find((x) => x.name === name)?.date ?? '');
}
function fmt(ms: number, tz: string, o: Intl.DateTimeFormatOptions) {
  try { return new Date(ms).toLocaleString('en-US', { ...o, timeZone: tz }); } catch { return new Date(ms).toLocaleString('en-US', { ...o, timeZone: 'America/Chicago' }); }
}
const clockAt = (ms: number, tz: string) => fmt(ms, tz, { hour: 'numeric', minute: '2-digit' });
const dayAt = (ms: number, tz: string) => fmt(ms, tz, { weekday: 'short', month: 'short', day: 'numeric' });
/** "OSU vs ORE, Thu, Jan 1 at 3:00 PM." or "Already final: 45 points." */
function bowlLine(l: PlayoffLeague, name: string): string {
  const g = (l.bowlGames ?? []).find((x) => x.name === name);
  if (g?.state === 'post' && g.total != null) return `Already final: ${g.total} points.`;
  const kick = bowlKick(l, name);
  const when = Number.isFinite(kick) ? `${dayAt(kick, leagueTz(l))} at ${clockAt(kick, leagueTz(l))}` : '';
  const what = [g && !/TBD vs TBD/.test(g.matchup) ? g.matchup : '', when].filter(Boolean).join(', ');
  return what ? `${what}.` : '';
}
/** A short name the ESPN sync swapped for the full one ("Alamo Bowl" -> "Valero Alamo Bowl") isn't news. */
const renamedOnly = (a: string, b: string) => { const k = a.toLowerCase().replace(/ game$/, '').trim(); return k.length >= 4 && b.toLowerCase().includes(k); };

type BowlSnap = { teams: { id: string; bowl: string }[]; offers: BowlOffer[] };
export const bowlSnap = (l: PlayoffLeague): BowlSnap => ({ teams: l.teams.map((t) => ({ id: t.id, bowl: t.bowl ?? '' })), offers: [...(l.bowlOffers ?? [])] });

/**
 * Alerts for what someone just did to bowl games: the draw (or the organizer handing you a game), a trade offer to
 * you, your offer accepted (your game changed) or turned down. The person who did it never hears about it.
 */
export function bowlEventAlerts(before: BowlSnap, l: PlayoffLeague, actorId: string | null): Note[] {
  if (l.featured || l.draft.status !== 'setup') return [];
  const notes: Note[] = [];
  const path = `/playoffs/${l.id}`;
  const spot = ` Its total points set your draft spot in ${l.name}.`;
  for (const t of l.teams) {
    const prev = before.teams.find((x) => x.id === t.id);
    if (!t.ownerId || t.ownerId === actorId || !prev || !t.bowl || prev.bowl === t.bowl) continue;
    if (prev.bowl && renamedOnly(prev.bowl, t.bowl)) continue;
    const took = prev.bowl ? l.teams.find((x) => x !== t && x.bowl === prev.bowl) : null;
    const line = bowlLine(l, t.bowl);
    notes.push({
      userIds: [t.ownerId], path,
      title: prev.bowl ? `Your bowl game is now the ${t.bowl}` : `You drew the ${t.bowl}`,
      body: `${took ? `${took.name} has your ${prev.bowl} now. ` : ''}${line ? `${line}` : ''}${spot}`.trim(),
    });
  }
  const had = new Set(before.offers.map((o) => o.id));
  for (const o of l.bowlOffers ?? []) {
    if (had.has(o.id)) continue;
    const from = l.teams.find((t) => t.id === o.fromTeam);
    const to = l.teams.find((t) => t.id === o.toTeam);
    if (!from || !to?.ownerId || to.ownerId === actorId) continue;
    notes.push({ userIds: [to.ownerId], path, title: 'Bowl trade offer', body: `${from.name} wants to swap their ${from.bowl} for your ${to.bowl} in ${l.name}. Tap to answer.` });
  }
  const now = new Set((l.bowlOffers ?? []).map((o) => o.id));
  for (const o of before.offers) {
    if (now.has(o.id)) continue;
    const from = l.teams.find((t) => t.id === o.fromTeam);
    const to = l.teams.find((t) => t.id === o.toTeam);
    if (!from?.ownerId || !to || from.ownerId === actorId || to.ownerId !== actorId) continue;
    // Only a plain "no": when the bowls moved, the change alert above already told them.
    const same = (t: FantasyTeam) => before.teams.find((x) => x.id === t.id)?.bowl === t.bowl;
    if (!same(from) || !same(to)) continue;
    notes.push({ userIds: [from.ownerId], path, title: 'Bowl trade turned down', body: `${to.name} is keeping the ${to.bowl}. You still have the ${from.bowl}.` });
  }
  return notes;
}

/**
 * Timed bowl alerts for a league before its draft, 9 AM to 8 PM Central (see clinchQuiet): your game kicks off within
 * 12 hours, your game is final (with where its total ranks), and the draft order once every bowl is final.
 * Changes the league's reminders when it sends.
 */
export function bowlAlerts(l: PlayoffLeague, nowMs: number): Note[] {
  const notes: Note[] = [];
  if (l.featured || l.draft.status !== 'setup' || clinchQuiet(nowMs)) return notes;
  const r = (l.reminders ??= {});
  const day = new Set(r.bowlDay ?? []);
  const fin = new Set(r.bowlFinal ?? []);
  const tz = leagueTz(l);
  const path = `/playoffs/${l.id}`;
  const scored = bowlOrder(l).filter((id) => l.teams.find((t) => t.id === id)?.bowlPoints != null);
  const allDone = l.teams.length > 1 && scored.length === l.teams.length;
  for (const t of l.teams) {
    if (!t.ownerId || !t.bowl) continue;
    const key = `${t.id}|${t.bowl}`;
    const g = (l.bowlGames ?? []).find((x) => x.name === t.bowl);
    const kick = bowlKick(l, t.bowl);
    if (t.bowlPoints != null) {
      if (fin.has(key)) continue;
      fin.add(key);
      if (!Number.isFinite(kick) || nowMs - kick > BOWL_FINAL_FRESH_MS) continue;
      const score = g?.high != null && g.total != null ? ` ${g.matchup} ended ${g.high}-${g.total - g.high}.` : '';
      const rank = allDone ? '' : ` That's ${ordinal(scored.indexOf(t.id) + 1)} of ${scored.length} bowl totals so far in ${l.name}. Highest total picks first.`;
      notes.push({ userIds: [t.ownerId], path, title: `${t.bowl} final: ${t.bowlPoints} points`, body: `${score}${rank}`.trim() || `${l.name}.` });
    } else if (!day.has(key) && (!g || g.state === 'pre') && Number.isFinite(kick) && kick > nowMs && kick - nowMs <= BOWL_DAY_LEAD_MS) {
      day.add(key);
      const when = dayAt(kick, tz) === dayAt(nowMs, tz) ? 'today' : 'tomorrow';
      const vs = g && !/TBD/.test(g.matchup) ? `${g.matchup} kicks off` : 'Kickoff is';
      const change = l.settings.bowlTradesOpen ? ' You can still switch or trade until kickoff.' : '';
      notes.push({ userIds: [t.ownerId], path, title: `Your ${t.bowl} is ${when}`, body: `${vs} at ${clockAt(kick, tz)}. Its total points set your draft spot in ${l.name}.${change}` });
    }
  }
  // Every bowl is final and the order follows the scores: everyone hears their spot, once per order.
  const order = l.draft.order.join();
  if (allDone && l.orderSetBy === 'bowl' && r.bowlOrder !== order) {
    const last = Math.max(...l.teams.map((t) => bowlKick(l, t.bowl)).filter(Number.isFinite));
    if (r.bowlOrder !== undefined || nowMs - last <= BOWL_FINAL_FRESH_MS) {
      const when = draftWhen(l);
      const tail = when ? ` The draft is ${when}.` : '';
      for (const t of l.teams) {
        if (!t.ownerId) continue;
        const spot = l.draft.order.indexOf(t.id) + 1;
        notes.push({ userIds: [t.ownerId], path, title: `${l.name}: draft order is set`, body: `Every bowl game is final. You pick ${ordinal(spot)} of ${l.teams.length}.${tail}` });
      }
      if (l.commissionerId && !l.teams.some((t) => t.ownerId === l.commissionerId)) {
        notes.push({ userIds: [l.commissionerId], path, title: `${l.name}: draft order is set`, body: `Every bowl game is final, so the draft order follows the bowl totals.${tail}` });
      }
    }
    r.bowlOrder = order;
  }
  r.bowlDay = [...day].slice(-80);
  r.bowlFinal = [...fin].slice(-80);
  return notes;
}

/** One alert per person per pass: several bowl updates (across leagues too) become one. */
export function mergeByPerson(notes: Note[]): Note[] {
  const by = new Map<string, Note[]>();
  for (const n of notes) for (const u of n.userIds) by.set(u, [...(by.get(u) ?? []), n]);
  return [...by].map(([u, list]) => {
    if (list.length === 1) return { ...list[0], userIds: [u] };
    const paths = new Set(list.map((n) => n.path));
    return {
      userIds: [u], title: 'Bowl game updates',
      body: list.map((n) => `${n.title}.`).join(' '),
      path: paths.size === 1 ? list[0].path : '/playoffs',
    };
  });
}

export interface OrganizerNudge { title: string; body: string; path: string; leagueName: string; link: string }
/** A league is nudged once it is a day old, still has no draft time, and the draft hasn't happened. */
const NUDGE_AFTER_MS = 24 * 3600 * 1000;
/** Leagues older than this are left alone (an old test league shouldn't wake anyone). */
const NUDGE_MAX_AGE_MS = 45 * 86_400_000;

/**
 * "Pick your draft time": one note per organizer (all their leagues that need it at once), never twice for a league.
 * Sent 9 AM to 8 PM US Central only, so nobody gets it at night. Pure: returns what to send and which leagues to mark.
 */
export function organizerNudges(all: { league: PlayoffLeague; version: number }[], nowMs: number, demoId = DEMO_LEAGUE_ID) {
  const hour = new Date(nowMs).getUTCHours();
  if (hour >= 2 && hour < 15) return [];
  const byOrganizer = new Map<string, { league: PlayoffLeague; version: number }[]>();
  for (const row of all) {
    const l = row.league;
    const age = nowMs - Date.parse(l.createdAt ?? '');
    if (l.id === demoId || !l.commissionerId || l.draft.status !== 'setup' || l.settings.draftStartAt) continue;
    if (l.reminders?.nudged || !Number.isFinite(age) || age < NUDGE_AFTER_MS || age > NUDGE_MAX_AGE_MS) continue;
    byOrganizer.set(l.commissionerId, [...(byOrganizer.get(l.commissionerId) ?? []), row]);
  }
  return [...byOrganizer].map(([userId, rows]) => {
    const first = rows[0].league;
    const alone = rows.every(({ league }) => league.teams.filter((t) => t.ownerId).length <= 1);
    const which = rows.length === 1 ? first.name : `${first.name} and ${rows.length - 1} more league${rows.length > 2 ? 's' : ''}`;
    const body = `${which} ${rows.length === 1 ? 'has' : 'have'} no draft time yet. Set one so everyone gets a reminder before the draft.`
      + (alone ? ' Then share your invite link, it\'s just you so far.' : '');
    const note: OrganizerNudge = {
      title: 'Pick your draft time', body, path: `/playoffs/${first.id}`, leagueName: first.name,
      link: `https://hood-league.com/playoffs/${first.id}`,
    };
    return { userId, note, rows };
  });
}

let lastTick = 0;
/** One pass over active leagues: draft reminders, then kickoff alerts (playoff schedule from ESPN, once per pass). */
export async function playoffTick(ctx: { now: () => Date; fetchJson: FetchJson }, deps: PlayoffDeps): Promise<{ leagues: number; alerts: number; skipped?: boolean }> {
  const nowMs = ctx.now().getTime();
  // The database calls this every minute; a call that lands a little early is still a new minute.
  if (nowMs - lastTick < 45_000) return { leagues: 0, alerts: 0, skipped: true };
  lastTick = nowMs;
  const all = (await deps.store.listActive?.().catch(() => [])) ?? [];
  let alerts = 0;
  // The playoff schedule, fetched once and shared: only when some league is drafted and it's playoff season.
  const month = ctx.now().getUTCMonth();
  // One schedule per season (the demo league replays an older season), fetched once per pass.
  const boardsBySeason = new Map<number, Partial<Record<Round, NflPlayoffGame[]>>>();
  if (month === 0 || month === 1) {
    for (const season of new Set(all.filter(({ league }) => league.draft.status === 'done').map(({ league }) => league.season))) {
      const b: Partial<Record<Round, NflPlayoffGame[]>> = {};
      for (const round of ROUNDS) {
        try { b[round] = parsePlayoffGames(await ctx.fetchJson(`${ESPN_NFL}?seasontype=3&week=${ESPN_WEEK[round]}&dates=${season}`), round); } catch { /* keep what the league has */ }
      }
      boardsBySeason.set(season, b);
    }
  }
  // The NFL playoff race, once per season per pass: September through January, daytime only (see clinchQuiet).
  const races = new Map<number, NflRace | null>();
  if ((month >= 8 || month === 0) && !clinchQuiet(nowMs) && deps.nflRace) {
    for (const season of new Set(all.filter(({ league }) => league.draft.status === 'setup' && league.id !== (deps.demoLeagueId ?? DEMO_LEAGUE_ID)).map(({ league }) => league.season))) {
      races.set(season, await deps.nflRace(season).catch(() => null));
    }
  }
  const clinchHits: { league: PlayoffLeague; teams: string[]; race: NflRace }[] = [];
  const bowlNotes: Note[] = [];
  // Bowl season: leagues with bowls handed out pull ESPN scores here too, so game-day and final alerts don't wait
  // for someone to open the league. One fetch per address per pass, shared by every league.
  const bowlSeason = month === 11 || month === 0 || month === 10;
  const cache = new Map<string, Promise<unknown>>();
  const sharedFetch: FetchJson = (url: string) => { if (!cache.has(url)) cache.set(url, ctx.fetchJson(url)); return cache.get(url)!; };
  const pool = deps.players?.() ?? null;
  for (const { league, version } of all) {
    const boards = boardsBySeason.get(league.season) ?? null;
    const before = JSON.stringify(league.reminders ?? {});
    const gamesBefore = JSON.stringify(league.nflGames ?? []);
    if (boards && league.draft.status === 'done') {
      for (const round of ROUNDS) {
        const games = boards[round];
        if (games?.length) league.nflGames = [...(league.nflGames ?? []).filter((g) => g.round !== round), ...games].sort((a, b) => a.date.localeCompare(b.date));
      }
    }
    const clockBefore = clockKey(league);
    const cardBefore = cardKey(league);
    // The final seeds go in here too, so a draft that starts on its own doesn't use the ones from the last visit.
    const raceNow = league.id === (deps.demoLeagueId ?? DEMO_LEAGUE_ID) ? null : races.get(league.season) ?? null;
    const fieldMoved = !!raceNow && autoFillPlayoffTeams(league, raceNow, ctx.now().toISOString(), pool ?? undefined);
    const started = autoStartIfDue(league, ctx.now(), pool ?? undefined);
    // Time ran out with nobody's screen open: make the pick, so the draft (and the next team's alert) keeps going.
    const autoPicked = !started && league.draft.status === 'live' && !!pool && autoPickIfExpired(league, pool, ctx.now());
    if (autoPicked) await snapTeamGames(league, deps);
    const moved = started || autoPicked;
    const race = raceNow;
    const clinched = newClinches(league, race);
    let bowlsSynced = false;
    const isDemo = league.id === (deps.demoLeagueId ?? DEMO_LEAGUE_ID);
    if (bowlSeason && !isDemo && league.draft.status === 'setup' && league.teams.some((t) => t.bowl)
      && (!league.bowlsTriedAt || nowMs - Date.parse(league.bowlsTriedAt) > BOWL_CHECK_MS)) {
      if (await syncBowls(league, sharedFetch).catch(() => false)) league.bowlsCheckedAt = ctx.now().toISOString();
      league.bowlsTriedAt = ctx.now().toISOString();
      followBowlScores(league);
      bowlsSynced = true;
    }
    // A playoff game ended: pull the points, then tell only the teams with players in it.
    const over = isDemo ? [] : gamesJustOver(league, nowMs);
    const finalBefore = { ...(league.roundsFinal ?? {}) };
    if (over.length) {
      await refreshAll(league, sharedFetch);
      league.pointsUpdatedAt = ctx.now().toISOString();
    }
    const roundNews = over.length ? roundAlerts(finalBefore, league) : [];
    const bowlNews = isDemo ? [] : bowlAlerts(league, nowMs);
    const notes = [...draftReminders(league, nowMs), ...kickoffAlerts(league, nowMs), ...gameOverAlerts(league, over, !roundNews.length), ...roundNews, ...(moved ? draftAlerts(clockBefore, league, null) : [])];
    if (!moved && !bowlsSynced && !fieldMoved && JSON.stringify(league.reminders ?? {}) === before && JSON.stringify(league.nflGames ?? []) === gamesBefore) continue;
    // Send only what this pass saved, so two passes never double up.
    if (!(await deps.store.put(league, version, membersOf(league)).catch(() => false))) continue;
    await sendAlerts(deps, notes);
    if (moved) await pushLiveCards(deps, cardBefore, league, nowMs);
    alerts += notes.length;
    if (clinched.length && race) clinchHits.push({ league, teams: clinched, race });
    bowlNotes.push(...bowlNews);
  }
  // Bowl news goes out after every league is saved, one alert per person.
  const bowlSent = mergeByPerson(bowlNotes);
  await sendAlerts(deps, bowlSent);
  alerts += bowlSent.length;
  // Clinches go out after every league is saved, so someone in three leagues hears it once.
  const clinchNotes = clinchAlerts(clinchHits);
  await sendAlerts(deps, clinchNotes);
  alerts += clinchNotes.length;
  if (deps.nudgeOrganizer) {
    for (const { userId, note, rows } of organizerNudges(all, nowMs, deps.demoLeagueId)) {
      // Mark first (a league whose save loses a race waits for the next pass), then send once.
      const stamp = new Date(nowMs).toISOString();
      let marked = 0;
      for (const { league } of rows) {
        const fresh = await deps.store.get(league.id).catch(() => null);
        if (!fresh || fresh.league.reminders?.nudged || fresh.league.settings.draftStartAt) continue;
        (fresh.league.reminders ??= {}).nudged = stamp;
        if (await deps.store.put(fresh.league, fresh.version, membersOf(fresh.league)).catch(() => false)) marked++;
      }
      if (marked && await deps.nudgeOrganizer(userId, note).catch(() => false)) alerts++;
    }
  }
  return { leagues: all.length, alerts };
}

async function sendAlerts(deps: PlayoffDeps, notes: ReturnType<typeof draftAlerts>) {
  if (!deps.notify) return;
  for (const n of notes) await deps.notify(n.userIds, { title: n.title, body: n.body, path: n.path });
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const raceWhy = (deps: PlayoffDeps) => { const w = (deps.nflRace as { lastError?: string } | undefined)?.lastError; return w ? ` (${w})` : ''; };

/** A team loses its owner but stays in the draft: their private queue, walk-up GIF and Lock Screen card go with them. */
/** Takes pack extras off a team: the given pack's, or every pack's. */
function stripPacks(team: FantasyTeam, only?: PackId) {
  const hit = (p: PackId | null | undefined) => !!p && (!only || p === only);
  if (team.badge && hit(packOfBadge(team.badge))) delete team.badge;
  if (hit(team.effect)) delete team.effect;
  if (hit(team.cardStyle)) delete team.cardStyle;
}

// ---- Purchases (playoffExtras.ts) ----------------------------------------------

/** What this person owns: their packs, and League Passes not used on a league yet. */
async function ownedBy(deps: PlayoffDeps, userId: string) {
  const rows = deps.purchases ? await deps.purchases.store.list(userId) : [];
  return { packs: packsIn(rows), unusedPasses: rows.filter((r) => r.productId === PASS_PRODUCT && !r.leagueId).length };
}

/** Puts a League Pass on a league the person runs. Null when it worked, else the reason. */
async function usePass(ctx: Ctx, deps: PlayoffDeps, tx: string, leagueId: string): Promise<string | null> {
  const store = deps.purchases!.store;
  const row = await store.get(tx);
  if (!row || row.productId !== PASS_PRODUCT || row.userId !== ctx.userId) return 'That League Pass was not found.';
  if (row.leagueId && row.leagueId !== leagueId) return 'That League Pass is already used on another league.';
  const found = await deps.store.get(leagueId);
  if (!found) return 'That playoff league was not found.';
  if (found.league.commissionerId !== ctx.userId) return 'Only the league organizer can add a League Pass.';
  if (found.league.pass) return found.league.pass.tx === tx ? null : 'This league already has a League Pass.';
  // Claimed first, so two requests at once can't put one pass on two leagues. A pass already claimed for this same
  // league (the save after it failed) goes straight to the save.
  if (!row.leagueId && !(await store.claim(tx, leagueId))) return 'That League Pass is already used on another league.';
  let kept = '';
  const res = await mutate(ctx, deps, leagueId, (l) => {
    if (l.commissionerId !== ctx.userId) return forbidden();
    if (!l.pass) l.pass = { at: ctx.now().toISOString(), tx };
    kept = l.pass.tx;
  }).catch(() => null);
  if (res?.status === 200 && kept === tx) return null;
  await store.release(tx);
  return res?.status === 200 ? 'This league already has a League Pass.' : 'The League Pass was not added. Try again in a minute.';
}

/** playoff/purchases: GET what you own; POST { transactions, leagueId? } from the phone, or { useCredit, leagueId }. */
async function purchasesRoute(ctx: Ctx, deps: PlayoffDeps, method: string, body: Body): Promise<Res> {
  const me = ctx.userId!;
  if (!deps.purchases) return method === 'GET' ? ok({ packs: [], unusedPasses: 0 }) : { status: 503, body: "Purchases can't be checked right now. Try again later." };
  const { verify, store } = deps.purchases;
  if (method === 'GET') return ok(await ownedBy(deps, me));
  if (method !== 'POST') return { status: 404, body: 'Not found.' };
  const leagueId = str(body.leagueId, 40);
  if (body.useCredit === true) {
    const free = (await store.list(me)).find((r) => r.productId === PASS_PRODUCT && !r.leagueId);
    if (!free) return bad('You have no unused League Pass.');
    const why = await usePass(ctx, deps, free.transactionId, leagueId);
    return why ? bad(why) : ok({ ...(await ownedBy(deps, me)), passAdded: true });
  }
  const list = Array.isArray(body.transactions) ? body.transactions.filter((x): x is string => typeof x === 'string').slice(0, 20) : [];
  if (!list.length) return bad('Nothing to check.');
  // `done`: transactions the phone may finish (saved here, or nothing we will ever act on).
  const done: string[] = [];
  let otherAccount = false;
  let passAdded = false;
  let note = '';
  for (const jws of list) {
    let t: Record<string, unknown>;
    try { t = await verify(jws); } catch (error) { ctx.log.warn('playoff: purchase refused', error); continue; }
    const appleId = String(t.transactionId ?? '');
    const read = readTransaction(t, me);
    if ('skip' in read) {
      if (read.skip === 'account') otherAccount = true; else if (appleId) done.push(appleId);
      continue;
    }
    const saved = await store.add(read.purchase);
    if (saved === 'taken') { otherAccount = true; continue; }
    if (appleId) done.push(appleId);
    if (saved === 'revoked' || read.purchase.productId !== PASS_PRODUCT || !leagueId) continue;
    // The purchase is safe now. If the pass can't go on this league, it waits as an unused pass.
    const row = await store.get(read.purchase.transactionId);
    if (row?.leagueId && row.leagueId !== leagueId) continue;
    const why = await usePass(ctx, deps, read.purchase.transactionId, leagueId);
    if (why) note = `${why} You still have the pass and can use it on another league you run.`; else passAdded = true;
  }
  return ok({ ...(await ownedBy(deps, me)), done, passAdded, ...(note ? { note } : otherAccount ? { note: 'That purchase belongs to a different account. Sign in with that account to use it.' } : {}) });
}

/** App Store Server Notifications V2: a refund takes the pass or pack away, a reversed refund gives it back. */
async function appleNotify(ctx: Ctx, deps: PlayoffDeps, body: Body): Promise<Res> {
  if (!deps.purchases || typeof body.signedPayload !== 'string') return bad('Nothing to read.');
  const { verify, store } = deps.purchases;
  let n: Record<string, unknown>; let t: Record<string, unknown>;
  try {
    n = await verify(body.signedPayload);
    const signed = ((n.data ?? {}) as Record<string, unknown>).signedTransactionInfo;
    if (typeof signed !== 'string') return ok({ ok: true, skipped: 'no transaction' });
    t = await verify(signed);
  } catch { return bad('Not signed by Apple.'); }
  if (t.bundleId !== PLAYOFF_BUNDLE_ID) return ok({ ok: true, skipped: 'other app' });
  const back = n.notificationType === 'REFUND_REVERSED';
  if (!back && !t.revocationDate) return ok({ ok: true, skipped: 'nothing to change' });
  const isPass = t.productId === PASS_PRODUCT;
  const id = String((isPass ? t.transactionId : t.originalTransactionId ?? t.transactionId) ?? '');
  const row = await store.setRevoked(id, back ? null : ctx.now().toISOString());
  if (!row) {
    // Refunded before the phone ever sent it here: save it as refunded, so the same purchase can't be turned in later.
    const { revocationDate: _refunded, ...sale } = t;
    const buyer = typeof t.appAccountToken === 'string' ? t.appAccountToken.toLowerCase() : 'unknown';
    const read = back ? null : readTransaction(sale, buyer);
    if (read && 'purchase' in read) { await store.add(read.purchase); await store.setRevoked(id, ctx.now().toISOString()); }
    return ok({ ok: true, skipped: 'not seen' });
  }
  const as = { ...ctx, userId: row.userId };
  if (isPass) {
    if (row.leagueId) {
      await mutate(as, deps, row.leagueId, (l) => {
        if (back) l.pass ??= { at: row.boughtAt, tx: row.transactionId };
        else if (l.pass?.tx === row.transactionId) l.pass = null;
      });
    }
  } else if (!back) {
    const pack = packsIn([row])[0];
    for (const { id } of await deps.store.listFor(row.userId)) {
      await mutate(as, deps, id, (l) => { for (const team of l.teams) if (team.ownerId === row.userId) stripPacks(team, pack); });
    }
  }
  return ok({ ok: true });
}

function dropOwner(l: PlayoffLeague, team: FantasyTeam) {
  if (team.ownerId && l.liveCards?.[team.ownerId]) { const cards = { ...l.liveCards }; delete cards[team.ownerId]; l.liveCards = cards; }
  if (l.queues?.[team.id]) { const q = { ...l.queues }; delete q[team.id]; l.queues = q; }
  delete team.walkup;
  stripPacks(team);
  // Their drawing goes too (the file stays until the league is cleaned up; nobody sees it).
  if (team.drawing) { delete team.drawing; if (team.badge === DRAWN_BADGE) delete team.badge; }
  team.ownerId = null; team.ownerName = null;
}

/** Before the draft a team that loses its person is deleted (its bowl game goes back in the pool); after, it stays without an owner. */
function leaveTeam(l: PlayoffLeague, team: FantasyTeam) {
  if (l.draft.status === 'setup') {
    l.teams = l.teams.filter((t) => t.id !== team.id);
    l.draft.order = l.draft.order.filter((tid) => tid !== team.id);
    l.bowlOffers = (l.bowlOffers ?? []).filter((o) => o.fromTeam !== team.id && o.toTeam !== team.id);
    if (l.queues?.[team.id]) { const q = { ...l.queues }; delete q[team.id]; l.queues = q; }
    return;
  }
  dropOwner(l, team);
}

/**
 * "Delete my Fantasy Playoff Showdown data" (and the first step of deleting the whole account). The shared sign-in stays.
 * The person's teams leave like the Leave button does, they stop watching leagues, and a league they organize passes to
 * another team owner. A league nobody else is in is deleted. Returns how many leagues were changed or deleted.
 */
export async function forgetPlayoffUser(ctx: Ctx, deps: PlayoffDeps, userId: string): Promise<number> {
  let changed = 0;
  for (const { id } of await deps.store.listFor(userId)) {
    let alone = false;
    const res = await mutate({ ...ctx, userId }, deps, id, (l) => {
      l.viewers = (l.viewers ?? []).filter((v) => v !== userId);
      for (const team of l.teams.filter((t) => t.ownerId === userId)) {
        if (l.liveCards?.[userId]) { const cards = { ...l.liveCards }; delete cards[userId]; l.liveCards = cards; }
        leaveTeam(l, team);
      }
      if (l.commissionerId === userId) {
        const next = l.teams.find((t) => t.ownerId && t.ownerId !== userId);
        if (!next) { alone = true; return { status: 204, body: null }; }
        l.commissionerId = next.ownerId!;
        l.commissionerName = next.ownerName || next.name;
      }
    });
    if (alone) await deps.store.remove(id);
    if (alone || res.status < 300) changed++;
  }
  return changed;
}

const poolOf = (ctx: Ctx, deps: PlayoffDeps): Player[] => deps.players?.() ?? ctx.playerPool();

export function newJoinCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}
const SAVED_FOR_LINK = 'That team is saved for someone with an invite link. Ask the organizer for the link, or join as a new team.';
export const cleanInvite = (raw: string) => (/^[a-z0-9]{8,24}$/.test(raw) ? raw : '');
export const cleanCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

function shortId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => chars[b % chars.length]).join('');
}

/** Runs a change against the newest saved copy, retrying if someone else saved in between. */
async function mutate(ctx: Ctx, deps: PlayoffDeps, id: string, change: (l: PlayoffLeague) => Res | null | void): Promise<Res> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    const league = found.league;
    const before = clockKey(league);
    const beforeCard = cardKey(league);
    const beforeBowls = bowlSnap(league);
    const refusal = change(league);
    if (refusal) return refusal;
    followBowlScores(league);
    await snapTeamGames(league, deps);
    league.updatedAt = ctx.now().toISOString();
    if (await deps.store.put(league, found.version, membersOf(league))) {
      await sendAlerts(deps, [...draftAlerts(before, league, ctx.userId), ...bowlEventAlerts(beforeBowls, league, ctx.userId)]);
      await pushLiveCards(deps, beforeCard, league, ctx.now().getTime());
      return ok(await viewFor(deps, league, ctx.userId!, ctx.now().getTime()));
    }
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
  }
  return { status: 409, body: 'Someone else changed the league at the same time. Please try again.' };
}

function parseSettings(body: Body, current: Settings, draftStarted: boolean): Settings | string {
  const s = clone(current);
  if ('draftAt' in body) s.draftAt = str(body.draftAt, 40);
  if ('draftStartAt' in body) {
    const t = Date.parse(String(body.draftStartAt ?? ''));
    s.draftStartAt = Number.isFinite(t) ? new Date(t).toISOString() : undefined;
    s.draftTz = s.draftStartAt ? str(body.draftTz, 60) || undefined : undefined;
  }
  if ('autoStart' in body) s.autoStart = body.autoStart !== false;
  if ('scoring' in body) {
    const sc = str(body.scoring);
    if (!['std', 'half', 'ppr'].includes(sc)) return 'Scoring must be standard, half PPR or PPR.';
    // Picking another preset sets its points for a catch, over a custom value typed in for the old preset.
    if (sc !== s.scoring && s.scoringCustom) {
      const { rec: _rec, ...rest } = s.scoringCustom;
      s.scoringCustom = rest;
    }
    s.scoring = sc as Settings['scoring'];
  }
  if ('scoringCustom' in body) {
    const c = cleanCustom(body.scoringCustom);
    if (typeof c === 'string') return c;
    // Values equal to the preset aren't changes.
    const table = scoringTable(s.scoring, c);
    s.scoringCustom = Object.fromEntries(table.flatMap((g) => g.rules).filter((r) => r.value !== r.default).map((r) => [r.key, r.value]));
  }
  if ('buyIn' in body) { const n = numOrNull(body.buyIn); if (n == null || n < 0 || n > 10000) return 'Buy-in must be a dollar amount.'; s.buyIn = round1(n); }
  if ('challengePrize' in body) { const n = numOrNull(body.challengePrize); if (n == null || n < 0 || n > 10000) return 'Challenge prize must be a dollar amount.'; s.challengePrize = round1(n); }
  if ('payouts' in body) {
    if (!Array.isArray(body.payouts) || body.payouts.length > 10) return 'Payouts must be a list of amounts.';
    const list = body.payouts.map(numOrNull);
    if (list.some((n) => n == null || n < 0)) return 'Payouts must be dollar amounts.';
    s.payouts = (list as number[]).map(round1);
  }
  if ('venmo' in body) s.venmo = venmoHandle(str(body.venmo, 120));
  if ('notes' in body) s.notes = str(body.notes, 4000);
  if ('slots' in body) {
    if (draftStarted) return 'Roster spots are locked once the draft starts.';
    if (!Array.isArray(body.slots) || body.slots.length < 1 || body.slots.length > 20) return 'Pick 1 to 20 roster spots.';
    const slots = body.slots.map((x) => str(x).toUpperCase());
    if (slots.some((x) => !SLOT_TYPES.includes(x))) return 'Unknown roster spot.';
    s.slots = slots;
  }
  if ('playoffTeams' in body) {
    if (!Array.isArray(body.playoffTeams) || body.playoffTeams.length > 32) return 'Pick the playoff teams.';
    const seen = new Set<string>();
    const teams: PlayoffTeamSeed[] = [];
    for (const raw of body.playoffTeams) {
      const t = (raw && typeof raw === 'object' ? raw : {}) as Body;
      const team = str(t.team).toUpperCase();
      if (!NFL_TEAMS.includes(team) || seen.has(team)) return `Unknown or repeated team ${team}.`;
      seen.add(team);
      const seed = Math.trunc(Number(t.seed)) || 0;
      teams.push({ team, seed: seed >= 1 && seed <= 7 ? seed : 0, conf: t.conf === 'NFC' ? 'NFC' : 'AFC' });
    }
    s.playoffTeams = teams;
  }
  if ('sleeperWeeks' in body && body.sleeperWeeks && typeof body.sleeperWeeks === 'object') {
    const w = body.sleeperWeeks as Body;
    for (const r of ROUNDS) if (r in w) { const n = Math.trunc(Number(w[r])); if (n >= 1 && n <= 6) s.sleeperWeeks[r] = n; }
  }
  if ('pickSeconds' in body) { const n = Math.trunc(Number(body.pickSeconds)); if (!(n >= 0 && n <= MAX_PICK_SECONDS)) return 'Pick time must be between no clock and 24 hours.'; s.pickSeconds = n; }
  if ('roundSeconds' in body) {
    if (body.roundSeconds == null) delete s.roundSeconds;
    else {
      if (!Array.isArray(body.roundSeconds) || body.roundSeconds.length > 30) return 'Send a time for each round.';
      const list: (number | null)[] = [];
      for (const v of body.roundSeconds) {
        if (v == null || v === '') { list.push(null); continue; }
        const n = Math.trunc(Number(v));
        if (!(n >= 0 && n <= MAX_PICK_SECONDS)) return 'Pick time must be between no clock and 24 hours.';
        list.push(n);
      }
      while (list.length && list[list.length - 1] == null) list.pop();
      if (list.length) s.roundSeconds = list; else delete s.roundSeconds;
    }
  }
  if ('bowlTradesOpen' in body) s.bowlTradesOpen = body.bowlTradesOpen === true;
  if ('bowls' in body) {
    if (!Array.isArray(body.bowls) || body.bowls.length > 60) return 'Up to 60 bowl games.';
    s.bowls = [...new Set(body.bowls.map((b) => str(b, 80)).filter(Boolean))];
    s.bowlsManual = true;
  }
  if ('challenges' in body) {
    if (!Array.isArray(body.challenges) || body.challenges.length > 20) return 'Bad challenge list.';
    s.challenges = body.challenges.map((raw, i) => {
      const c = (raw && typeof raw === 'object' ? raw : {}) as Body;
      const round = (ROUNDS as readonly string[]).includes(str(c.round)) ? str(c.round) as Round : 'WC';
      return { key: str(c.key, 40) || `c${i}`, round, title: str(c.title, 200) || 'Challenge' };
    }).filter((c) => c.title);
  }
  return s;
}

/** The 14 teams in playoff position right now (seeds 1-7 in each conference). */
export function projectedField(race: NflRace): PlayoffTeamSeed[] {
  return race.teams.filter((t) => t.seed && t.seed <= 7).map((t) => ({ team: t.team, seed: t.seed!, conf: t.conf }));
}

/**
 * NFL teams people can queue from before the draft: every team not knocked out of the race (all 32 when the
 * race can't load and no field is set). inSpot = teams in a playoff spot today. Null once the field is final.
 */
async function queueField(l: PlayoffLeague, deps: PlayoffDeps): Promise<{ teams: Set<string>; inSpot: Set<string> } | null> {
  const race = deps.nflRace ? await deps.nflRace(l.season).catch(() => null) : null;
  if (race && fieldClinched(race)) return null;
  if (!race) return l.settings.playoffTeams.length ? null : { teams: new Set(NFL_TEAMS), inSpot: new Set(NFL_TEAMS) };
  return {
    teams: new Set(race.teams.filter((t) => t.clinch !== 'e').map((t) => t.team)),
    inSpot: new Set(race.teams.filter((t) => t.seed && t.seed <= 7).map((t) => t.team)),
  };
}

/** True when all 14 playoff spots are clinched (seeds can still move until the season ends). */
export const fieldClinched = (race: NflRace) => {
  const field = race.teams.filter((t) => t.seed && t.seed <= 7);
  if (field.length !== 14) return false;
  // Every spot marked clinched, or the regular season is over (all 17 games played).
  return field.every((t) => t.clinch && t.clinch !== 'e') || race.teams.every((t) => t.wins + t.losses + t.ties >= 17);
};

/**
 * Fills the league's NFL playoff teams from the live standings once every spot is clinched, unless the organizer set
 * them. Teams set by hand that are too few to draft from (one saved by mistake) are filled in too.
 */
export function autoFillPlayoffTeams(l: PlayoffLeague, race: NflRace, now: string, pool?: Player[]): boolean {
  if (l.draft.status !== 'setup' || !fieldClinched(race)) return false;
  if (l.playoffTeamsManual && !(pool && halfSet(l, pool))) return false;
  const next = projectedField(race);
  const key = (x: PlayoffTeamSeed[]) => x.map((t) => `${t.conf}${t.seed}${t.team}`).sort().join();
  if (key(next) === key(l.settings.playoffTeams)) return false;
  l.settings.playoffTeams = next;
  l.playoffTeamsManual = false;
  l.playoffTeamsAutoAt = now;
  return true;
}

/** The organizer set some NFL playoff teams by hand, but not enough of them to draft from. */
const halfSet = (l: PlayoffLeague, pool: Player[]) => l.teams.length > 1 && l.settings.playoffTeams.length < 14 && !!fieldShort(l, pool);

/** The draft as a calendar file (name and time only, nothing private), with reminders 1 hour and 10 minutes ahead.
 *  Null when no draft time is set. */
export function draftIcs(l: PlayoffLeague, now: Date): string | null {
  const at = Date.parse(l.settings.draftStartAt ?? '');
  if (!Number.isFinite(at)) return null;
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const text = (v: string) => v.replace(/[\r\n]+/g, ' ').replace(/([\\;,])/g, '\\$1').slice(0, 120);
  const title = text(`${l.name} draft`);
  const alarm = (trigger: string, what: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${what}`, `TRIGGER:${trigger}`, 'END:VALARM'];
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Weltzcraft//Fantasy Playoff Showdown//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:playoff-draft-${l.id}@weltzcraft.com`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(new Date(at))}`, `DTEND:${stamp(new Date(at + 60 * 60 * 1000))}`,
    `SUMMARY:${title}`, 'DESCRIPTION:Your playoff fantasy draft. Open Fantasy Playoff Showdown a few minutes early. If you miss a pick\\, the best player left is picked for you.',
    ...alarm('-PT1H', `${title} starts in 1 hour`), ...alarm('-PT10M', `${title} starts in 10 minutes`),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

export async function playoffRoute(ctx: Ctx, deps: PlayoffDeps | null, method: string, parts: string[], data: unknown): Promise<Res | null> {
  if (parts[0] !== 'playoff') return null;
  if (!deps) return { status: 503, body: 'Playoff leagues are not available here.' };
  // Join-code lookup works before sign-in, so the join page can show the league's name (nothing private).
  if (parts[1] === 'code' && method === 'GET') {
    const code = cleanCode(parts[2] ?? '');
    if (code.length < 4) return bad('Type the league code.');
    const found = await deps.store.findByCode(code);
    if (!found) return { status: 404, body: 'No playoff league has that code. Check it with your organizer.' };
    const l = found.league;
    // A team invite link (join/CODE/TOKEN) also says which team was saved for you, or that it's taken.
    const token = cleanInvite(parts[3] ?? '');
    const saved = token ? l.teams.find((t) => t.invite === token) : undefined;
    const invite = token ? (saved ? { teamId: saved.id, team: hideEmail(saved.name) } : { gone: true }) : undefined;
    return ok({ id: l.id, name: l.name, season: l.season, commissionerName: hideEmailOrNull(l.commissionerName), teams: l.teams.length, ...(invite ? { invite } : {}) });
  }
  // Public (no sign-in needed): nothing private in it.
  // The live NFL playoff race (seeds, clinched spots, odds), for the Standings tab and mock drafts.
  // Timed alerts, called every 5 minutes by pg_cron (no sign-in; it only sends alerts that are due, once).
  if (parts[1] === 'apple-notify' && method === 'POST' && !parts[2]) return appleNotify(ctx, deps, (data && typeof data === 'object' ? data : {}) as Body);
  if (parts[1] === 'tick' && method === 'POST' && !parts[2]) return ok(await playoffTick(ctx, deps));
  if (parts[1] === 'nfl' && method === 'GET') {
    const season = Math.trunc(Number(parts[2])) || (ctx.now().getUTCMonth() >= 7 ? ctx.now().getUTCFullYear() : ctx.now().getUTCFullYear() - 1);
    const race = deps.nflRace ? await deps.nflRace(season).catch(() => null) : null;
    if (!race) return { status: 503, body: `NFL standings are not available right now. Try again in a minute.${raceWhy(deps)}` };
    return ok({ ...race, clinched: fieldClinched(race) });
  }
  // The draft as a calendar file. No sign-in: the phone's calendar opens it from a plain link. Name and time only.
  if (method === 'GET' && parts[1] && parts[2] === 'draft.ics' && !parts[3]) {
    const found = await deps.store.get(parts[1]);
    const file = found ? draftIcs(found.league, ctx.now()) : null;
    if (!file) return { status: 404, body: 'No draft time is set for this league yet.' };
    return { status: 200, body: file, headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' } };
  }
  const userId = ctx.userId;
  // A league the organizer opened to everyone can be looked at without signing in (view only).
  if (!userId && method === 'GET' && parts[1] && !parts[2]) {
    const found = await deps.store.get(parts[1]);
    if (found?.league.publicView) {
      // The guest view is the same for every guest, so it is kept for a few seconds per league version (the demo
      // league on hood-league.com/playoffs is opened by every visitor). Load test 2026-12-12: without this, the
      // page slowed past 1 s at ~25 requests/s and timed out at ~50/s.
      const key = `${found.league.id}:${found.version}`;
      const hit = guestViews.get(key);
      if (hit && ctx.now().getTime() - hit.at < GUEST_VIEW_MS) return ok(hit.body);
      // Guests don't get anyone's account ids.
      const v = view(found.league, '');
      const rows = deps.reactions && found.league.draft.status !== 'setup' ? await deps.reactions.list(found.league.id).catch(() => []) : [];
      const body = { ...v, ...tallyReactions(found.league, rows, ''), grades: gradesFor(found.league, deps.players?.()), guest: true, commissionerId: '', teams: v.teams.map((t) => ({ ...t, ownerId: t.ownerId ? 'member' : null })),
        chat: (v.chat ?? []).map((c) => ({ ...c, userId: '' })), draft: { ...v.draft, picks: v.draft.picks.map((p) => ({ ...p, by: '' })) } };
      if (guestViews.size > 200) guestViews.clear();
      guestViews.set(key, { at: ctx.now().getTime(), body });
      return ok(body);
    }
  }
  // Guests of a public league can practice with the mock draft too (read-only route).
  if (!userId && method === 'GET' && parts[1] && parts[2] === 'mock') {
    const found = await deps.store.get(parts[1]);
    if (found?.league.publicView) return playoffRoute({ ...ctx, userId: 'guest' }, deps, method, parts, data);
  }
  if (!userId) return { status: 401, body: 'Sign in first.' };
  const body = (data && typeof data === 'object' ? data : {}) as Body;
  // The name league mates see: never an email address.
  const me = hideEmail(ctx.displayName || 'Player').slice(0, 60) || 'Player';
  const id = parts[1];
  const action = parts[2];

  // Account > Send a test alert: proves alerts reach this person's phone (how many phones got it).
  if (id === 'alerts-test' && method === 'POST' && !action) {
    if (!deps.notify) return ok({ sent: 0 });
    // A few seconds' wait, so you can lock the phone and see the alert the way a real one arrives.
    if (deps.testAlertWaitMs) await new Promise((r) => setTimeout(r, deps.testAlertWaitMs));
    const sent = await deps.notify([userId], { title: 'Alerts are working', body: "This is how you'll hear about your pick, @mentions and round results.", path: '/playoffs' });
    return ok({ sent: typeof sent === 'number' ? sent : 0 });
  }


  if (id === 'purchases' && !action) return purchasesRoute(ctx, deps, method, body);

  if (!id && method === 'GET') {
    // Your list: leagues you run or have a team in. Leagues you only opened (link, code) stay reachable but aren't listed.
    const list = (await deps.store.listFor(userId)).filter((l) => l.commissionerId === userId || l.teams.some((t) => t.ownerId === userId));
    // Only leagues Weltzcraft featured show up for everyone (a league anyone else marked featured is ignored).
    const owner = await featureOwner(deps);
    const featured = (await deps.store.listFeatured?.().catch(() => []) ?? [])
      .filter((f) => f.featured && !!owner && f.commissionerId === owner && !list.some((l) => l.id === f.id));
    return ok([...list.map((l) => ({ ...summary(l, userId), ...(l.featured ? { featured: true } : {}) })).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      ...featured.map((l) => ({ ...summary(l, userId), featured: true }))]);
  }
  if (!id && method === 'POST') {
    const name = str(body.name, 80);
    if (!name) return bad('Give the league a name.');
    const season = Math.trunc(Number(body.season)) || (ctx.now().getUTCMonth() >= 7 ? ctx.now().getUTCFullYear() : ctx.now().getUTCFullYear() - 1);
    const league = newLeague((deps.newShortId ?? shortId)(), name, season, userId, me, ctx.now().toISOString());
    league.joinCode = (deps.newJoinCode ?? newJoinCode)();
    await deps.store.put(league, null, membersOf(league));
    return ok(view(league, userId));
  }
  if (!/^[a-z0-9-]{6,40}$/.test(id)) return bad('Bad league id.');

  if (!action && method === 'GET') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    const league = found.league;
    let dirty = false;
    const clockBefore = clockKey(league);
    const cardBefore = cardKey(league);
    // Opening the link adds the league to your list.
    if (!membersOf(league).includes(userId)) { league.viewers.push(userId); dirty = true; }
    if (autoStartIfDue(league, ctx.now(), deps.players?.())) dirty = true;
    if (league.draft.status === 'live' && autoPickIfExpired(league, poolOf(ctx, deps), ctx.now())) dirty = true;
    if (await snapTeamGames(league, deps)) dirty = true;
    if (!league.joinCode) { league.joinCode = (deps.newJoinCode ?? newJoinCode)(); dirty = true; }
    // Keep your name as league mates see it in step with your account (a name changed in the app shows up here).
    const myTeam = league.teams.find((t) => t.ownerId === userId);
    if (myTeam && myTeam.ownerName !== me) { myTeam.ownerName = me; dirty = true; }
    if (league.commissionerId === userId && league.commissionerName !== me) { league.commissionerName = me; dirty = true; }
    // Slow outside data (ESPN bowls, the NFL race, Sleeper points) refreshes after the answer when the server
    // can keep working (deps.later), so opening a league never waits on it; the next load shows the new data.
    const finalBefore = { ...(league.roundsFinal ?? {}) };
    const later = !!deps.later && needsOutsideRefresh(league, deps, ctx.now());
    if (!later && await syncOutside(league, ctx, deps)) dirty = true;
    // If this save doesn't land (someone else saved first, or the database hiccuped), show what is actually
    // stored, never an auto-pick that wasn't saved.
    if (dirty && !(await deps.store.put(league, found.version, membersOf(league)).catch(() => false))) {
      const fresh = await deps.store.get(id);
      if (fresh) return ok(await viewFor(deps, fresh.league, userId, ctx.now().getTime()));
    }
    // An auto-pick (time ran out) moves the clock too; whoever opened the page didn't pick, so nobody is skipped.
    if (dirty) await sendAlerts(deps, [...draftAlerts(clockBefore, league, null), ...roundAlerts(finalBefore, league)]);
    if (dirty) await pushLiveCards(deps, cardBefore, league, ctx.now().getTime());
    // Started after this open's own save, so the background save doesn't collide with it.
    if (later) deps.later!(refreshOutside(ctx, deps, id).catch(() => {}));
    return ok(await viewFor(deps, league, userId, ctx.now().getTime()));
  }
  if (!action && method === 'DELETE') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    if (found.league.commissionerId !== userId) return forbidden();
    await deps.store.remove(id);
    await deps.reactions?.clear?.(id).catch(() => {});
    // A League Pass on a league whose draft never finished goes back to the person who bought it.
    if (found.league.pass && !found.league.draft.firstDoneAt && !found.league.trophies?.length) await deps.purchases?.store.release(found.league.pass.tx).catch(() => {});
    return ok({ deleted: true });
  }

  if (action === 'players' && method === 'GET') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    const l = found.league;
    const teams = new Set(l.settings.playoffTeams.map((t) => t.team));
    // Before the draft, while the playoff field isn't set yet, people still queue players: every team still
    // alive in the NFL race is searchable, and players on teams outside a playoff spot today say so.
    // Auto-pick only ever takes players on the league's playoff teams, so a queued player whose team misses is skipped.
    const contenders = l.draft.status === 'setup' ? await queueField(l, deps) : null;
    const searchable = contenders ? new Set([...teams, ...contenders.teams]) : teams;
    const outside = (team: string) => !!contenders && !(teams.size ? teams.has(team) : contenders.inSpot.has(team));
    const taken = new Set(l.draft.picks.map((p) => p.player.id));
    const byes = new Set(l.settings.playoffTeams.filter((t) => t.seed === 1).map((t) => t.team));
    const shared = sharedPositions(l, poolOf(ctx, deps));
    // Rank = place among playoff-team players (1, 2, 3...), so the list reads #1 down; drafted players leave gaps.
    const field = playoffRanks(poolOf(ctx, deps).filter((p: Player) => searchable.has(p.team)));
    const pool = field
      .filter((p: Player) => !taken.has(p.id) || shared.has(slotPos(p.position)))
      .map((p: Player & { injury?: string; injuryInfo?: unknown }) => ({ id: p.id, name: p.name, position: slotPos(p.position), team: p.team, rank: p.rank, bye: byes.has(p.team), ...(outside(p.team) ? { outside: true } : {}), ...(p.injury ? { injury: p.injury } : {}), ...(p.ir ? { ir: true } : {}), ...(p.injuryInfo ? { injuryInfo: p.injuryInfo } : {}) }));
    return ok(pool);
  }

  // Mock draft pool: the league's playoff teams if set, otherwise the teams in playoff position today.
  if (action === 'mock' && method === 'GET') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    // A field only part filled in (say, one team picked so far) would leave a mock with just those teams' players.
    const set = found.league.settings.playoffTeams;
    let field = set.length >= 14 ? set : [];
    let source: 'league' | 'projected' | 'all' = 'league';
    if (!field.length) {
      const race = deps.nflRace ? await deps.nflRace(found.league.season).catch(() => null) : null;
      // Without live standings, practice with every NFL team rather than not at all.
      if (race) { field = projectedField(race); source = 'projected'; } else source = 'all';
    }
    const teams = new Set(field.map((t) => t.team));
    const players = playoffRanks(poolOf(ctx, deps).filter((p: Player) => source === 'all' || teams.has(p.team)))
      .map((p: Player & { injury?: string; injuryInfo?: unknown }) => ({ id: p.id, name: p.name, position: slotPos(p.position), team: p.team, rank: p.rank, ...(p.injury ? { injury: p.injury } : {}), ...(p.ir ? { ir: true } : {}), ...(p.injuryInfo ? { injuryInfo: p.injuryInfo } : {}) }));
    return ok({ source, field, slots: found.league.settings.slots, teams: found.league.teams.length, players, ...(set.length && set.length < 14 ? { partial: set.length } : {}) });
  }

  // Organizer: recent saved copies of the league, to roll back to after a mistake or a crash mid-draft.
  if (action === 'backups' && method === 'GET') {
    const found = await deps.store.get(id);
    if (!found) return { status: 404, body: 'That playoff league was not found.' };
    if (found.league.commissionerId !== userId) return forbidden();
    const list = deps.store.backups ? await deps.store.backups(id, 150) : [];
    return ok(list.map((b) => ({
      id: b.id, savedAt: b.savedAt, status: b.league.draft?.status ?? 'setup', picks: b.league.draft?.picks?.length ?? 0,
      teams: b.league.teams?.length ?? 0, lastPick: b.league.draft?.picks?.at(-1)?.player?.name ?? null,
    })));
  }

  if (method !== 'POST') return { status: 404, body: 'Not found.' };
  const isComm = (l: PlayoffLeague) => l.commissionerId === userId;
  const now = () => ctx.now().toISOString();

  switch (action) {
    case 'settings': {
      const mayFeature = body.featured === true ? (await featureOwner(deps)) === userId : true;
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (body.featured === true && !l.featured && !mayFeature) return forbidden('Only Weltzcraft can show a league in everyone\'s list.');
        if ('name' in body) { const n = str(body.name, 80); if (!n) return bad('Give the league a name.'); l.name = n; }
        if ('publicView' in body) l.publicView = body.publicView === true;
        if ('featured' in body) l.featured = body.featured === true;
        if ('season' in body) { const s = Math.trunc(Number(body.season)); if (s >= 2020 && s <= 2100) l.season = s; }
        const s = parseSettings(body, l.settings, l.draft.status !== 'setup');
        if (typeof s === 'string') return bad(s);
        if ('playoffTeams' in body) l.playoffTeamsManual = body.playoffTeamsAuto !== true && s.playoffTeams.length > 0;
        l.settings = s;
      });
    }
    case 'teams':
      // Organizer adds, renames and removes fantasy teams, with each team's bowl game for the draft order.
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!Array.isArray(body.teams) || body.teams.length > MAX_TEAMS) return bad(`Up to ${MAX_TEAMS} teams.`);
        const next: FantasyTeam[] = [];
        for (const raw of body.teams) {
          const t = (raw && typeof raw === 'object' ? raw : {}) as Body;
          const name = str(t.name, 60);
          if (!name) return bad('Every team needs a name.');
          const prev = l.teams.find((x) => x.id === t.id);
          next.push({
            ...(prev ?? { id: shortId(), ownerId: null, ownerName: null, paid: 'no', paidAt: null, prediction: null }),
            name, bowl: str(t.bowl, 80), bowlPoints: numOrNull(t.bowlPoints), bowlHigh: numOrNull(t.bowlHigh),
          } as FantasyTeam);
          const added = next[next.length - 1];
          if (prev && prev.bowl !== added.bowl) delete added.bowlDrawn;
        }
        const names = new Set<string>();
        for (const t of next) {
          const key = t.name.toLowerCase();
          if (names.has(key)) return bad(`Two teams are called ${t.name}. Give each team its own name.`);
          names.add(key);
        }
        const removed = l.teams.filter((t) => !next.some((n) => n.id === t.id));
        if (l.draft.status !== 'setup' && (removed.length || next.length !== l.teams.length)) return bad('Teams can only be added or removed before the draft starts.');
        l.teams = next;
        // Keep the draft order in step: new teams go to the end.
        l.draft.order = [...l.draft.order.filter((tid) => next.some((t) => t.id === tid)), ...next.map((t) => t.id).filter((tid) => !l.draft.order.includes(tid))];
      });
    case 'claim':
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId && team.ownerId !== userId) return bad('Someone already claimed that team.');
        if (l.teams.some((t) => t.ownerId === userId && t.id !== team.id)) return bad('You already have a team in this league.');
        if (team.invite && !team.ownerId) return bad(SAVED_FOR_LINK);
        team.ownerId = userId; team.ownerName = me; delete team.invite;
      });
    case 'invite':
      // Organizer: a link for one unclaimed team, so the person it's for lands right on it. Same link every time
      // until it's used; reset: true makes a new one (the old one stops working).
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Save the team first, then share its link.');
        if (team.ownerId) return bad(`${team.name} is already claimed.`);
        if (!team.invite || body.reset === true) team.invite = shortId();
      });
    case 'join':
      // Join from the link or code: adds a new team for you (or takes the unclaimed team you pick).
      return mutate(ctx, deps, id, (l) => {
        if ('invite' in body) {
          // A team invite link: takes that one team, even after the draft started (its picks come with it).
          // It never moves a team someone already claimed, and it's used up once someone joins with it.
          const token = cleanInvite(str(body.invite));
          const team = token ? l.teams.find((t) => t.invite === token) : undefined;
          const mine = l.teams.find((t) => t.ownerId === userId);
          if (mine && team && mine.id === team.id) return;
          if (!team) return bad(mine ? 'You already have a team in this league.' : 'That invite link was already used or replaced. Ask the organizer for a new one.');
          if (team.ownerId) return bad('Someone already claimed that team. Ask the organizer for a new link.');
          if (mine) return bad(`You already have a team in this league (${mine.name}).`);
          team.ownerId = userId; team.ownerName = me;
          delete team.invite;
          return;
        }
        if (l.teams.some((t) => t.ownerId === userId)) return;
        if (l.draft.status !== 'setup') return bad('The draft already started. Ask the organizer to add you.');
        const pickId = str(body.teamId);
        if (pickId) {
          const team = l.teams.find((t) => t.id === pickId);
          if (!team || team.ownerId) return bad('That team is taken. Pick another or join as a new team.');
          if (team.invite) return bad(SAVED_FOR_LINK);
          team.ownerId = userId; team.ownerName = me; delete team.invite;
          return;
        }
        if (l.teams.length >= MAX_TEAMS) return bad('This league is full.');
        const name = str(body.name, 60) || me;
        if (l.teams.some((t) => t.name.toLowerCase() === name.toLowerCase())) return bad(`There's already a team called ${name}. If that's you, pick it from the list; otherwise use another name.`);
        const team: FantasyTeam = { id: shortId(), name, ownerId: userId, ownerName: me, bowl: '', bowlPoints: null, bowlHigh: null, paid: 'no', paidAt: null, prediction: null };
        l.teams.push(team);
        l.draft.order.push(team.id);
      });
    case 'rename':
      // A team's owner (or the organizer) renames it, any time.
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        const name = str(body.name, 40);
        if (!name) return bad('Give your team a name.');
        if (l.teams.some((t) => t.id !== team.id && t.name.toLowerCase() === name.toLowerCase())) return bad(`There's already a team called ${name}.`);
        team.name = name;
      });
    case 'look': {
      // A team's owner (or the organizer) picks the team's badge color and picture, and its team pack extras.
      const wants = [packOfBadge(str(body.badge)), str(body.effect), str(body.cardStyle)].filter((x): x is string => !!x);
      const packs = new Map<string, PackId[]>();
      if (wants.length) {
        const owner = (await deps.store.get(id))?.league.teams.find((t) => t.id === str(body.teamId))?.ownerId;
        if (owner) packs.set(owner, (await ownedBy(deps, owner)).packs);
      }
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        if ('color' in body) {
          const c = str(body.color).toLowerCase();
          if (c && !TEAM_COLORS.includes(c)) return bad('Pick one of the colors.');
          if (c) team.color = c; else delete team.color;
        }
        if ('badge' in body) {
          const b = str(body.badge);
          if (b === DRAWN_BADGE ? !team.drawing : b && !TEAM_BADGES.includes(b) && !packOfBadge(b)) return bad('Pick one of the pictures.');
          if (b) team.badge = b; else delete team.badge;
        }
        for (const key of ['effect', 'cardStyle'] as const) {
          if (!(key in body)) continue;
          const v = str(body[key]);
          if (v && !isPack(v)) return bad('Pick one of the team packs.');
          if (v) team[key] = v as PackId; else delete team[key];
        }
        const have = (team.ownerId && packs.get(team.ownerId)) || [];
        if (wants.some((w) => !have.includes(w as PackId))) return { status: 402, body: 'That comes with a team pack.' };
      });
    }
    case 'extras':
      // League Pass, organizer: the draft room's look and the kind of roasts.
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!l.pass) return { status: 402, body: 'That comes with the League Pass.' };
        if ('theme' in body) {
          const t = str(body.theme);
          if (t && !DRAFT_THEMES.includes(t)) return bad('Pick one of the draft room looks.');
          if (t) l.settings.theme = t; else delete l.settings.theme;
        }
        if ('roast' in body) { if (body.roast === 'savage') l.settings.roast = 'savage'; else delete l.settings.roast; }
      });
    case 'trophies':
      // League Pass, organizer: champions from before the league was here (or a fix to an old one).
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!l.pass) return { status: 402, body: 'That comes with the League Pass.' };
        const season = Math.trunc(Number(body.season));
        const thisYear = ctx.now().getUTCFullYear();
        if (!(season >= 1960 && season <= thisYear)) return bad('Type the year the season started, like 2025.');
        if (season === l.season && l.draft.status !== 'setup') return bad("This season's champion fills in on its own after the Super Bowl.");
        const rest = (l.trophies ?? []).filter((t) => t.season !== season);
        if (body.remove === true) { l.trophies = rest; return; }
        const team = hideEmail(str(body.team, 60));
        const last = hideEmail(str(body.last, 60));
        if (!team) return bad('Who won it?');
        if (checkText(team, ['hate']) || checkText(last, ['hate'])) return bad("That name can't be used here. Keep it friendly.");
        if (rest.length >= MAX_TROPHIES) return bad(`The trophy case holds ${MAX_TROPHIES} seasons.`);
        l.trophies = [...rest, { season, team, ...(last ? { last } : {}) }].sort((a, b) => b.season - a.season);
      });
    case 'next-season':
      // Organizer, after the Super Bowl: the champion goes in the trophy case and the same teams start over.
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const won = seasonTrophy(l);
        if (!won) return bad('You can start the next season once the Super Bowl is final.');
        l.trophies = trophyCase(l).slice(0, MAX_TROPHIES);
        l.season += 1;
        l.draft = { status: 'setup', order: l.teams.map((t) => t.id), picks: [], startedAt: null, doneAt: null, clockAt: null, pausedLeft: null };
        l.eliminated = []; l.points = {}; l.manualPoints = {}; l.yards = {}; l.plays = {}; l.pointsUpdatedAt = null;
        l.challenges = {}; l.finalScore = null; l.bowlOffers = [];
        for (const k of ['queues', 'liveCards', 'roundsFinal', 'nflGames', 'bowlGames', 'bowlsCheckedAt', 'bowlsTriedAt', 'orderSetBy', 'playoffTeamsManual', 'playoffTeamsAutoAt', 'sbKickoff', 'reminders'] as const) delete l[k];
        for (const k of ['draftStartAt', 'bowlsManual', 'bowlsRemoved', 'bowlsAdded'] as const) delete l.settings[k];
        l.settings.draftAt = ''; l.settings.playoffTeams = []; l.settings.bowls = [...DEFAULT_BOWLS];
        for (const t of l.teams) { t.bowl = ''; t.bowlPoints = null; t.bowlHigh = null; t.bowlYards = null; delete t.bowlDrawn; t.paid = 'no'; t.paidAt = null; t.prediction = null; }
      }).then(async (res) => { if (res.status === 200) await deps.reactions?.clear?.(id).catch(() => {}); return res; });
    case 'drawing': {
      // drawing: the team's owner (or the organizer) saves a picture drawn in the app as the team picture. It goes through
      // the same free photo filter and limits as chat photos, since nobody else checks it.
      // drawing/report: anyone in the league reports a team's drawing; it comes off the team and is kept for review.
      if (!deps.photos) return { status: 503, body: 'Drawings are not set up yet.' };
      const photos = deps.photos;
      const teamId = str(body.teamId);
      if (parts[3] === 'report') {
        return mutate(ctx, deps, id, (l) => {
          const team = l.teams.find((t) => t.id === teamId);
          if (!team?.drawing) return bad('That picture is already gone.');
          if (!isComm(l) && !l.teams.some((t) => t.ownerId === userId)) return forbidden('Only teams in this league can report a picture.');
          if (team.ownerId === userId) return bad('Pick another picture instead.');
          l.picReports = [...(l.picReports ?? []), { teamId: team.id, teamName: team.name, drawing: team.drawing, by: userId, at: now() }].slice(-100);
          delete team.drawing;
          if (team.badge === DRAWN_BADGE) delete team.badge;
        });
      }
      const found = await deps.store.get(id);
      if (!found) return { status: 404, body: 'That playoff league was not found.' };
      const team = found.league.teams.find((t) => t.id === teamId);
      if (!team) return bad('Pick a team.');
      if (team.ownerId !== userId && !isComm(found.league)) return forbidden();
      const got = await checkedJpeg(ctx, photos, userId, id, body.image, 'picture');
      if ('status' in got) return got;
      const path = `${id}/team-${shortId()}${shortId()}.jpg`;
      const url = await photos.put(path, got.jpeg).catch(() => null);
      if (!url) return { status: 502, body: 'The picture did not upload. Try again.' };
      let old = '';
      const res = await mutate(ctx, deps, id, (l) => {
        const t = l.teams.find((x) => x.id === teamId);
        if (!t) return bad('Pick a team.');
        if (t.ownerId !== userId && !isComm(l)) return forbidden();
        old = t.drawing?.path ?? '';
        t.drawing = { path, url, at: now(), by: userId };
        t.badge = DRAWN_BADGE;
      });
      // The picture it replaced (or this one, if the save didn't happen) leaves storage.
      const drop = res.status === 200 ? old : path;
      if (drop) await photos.remove([drop]).catch(() => {});
      return res;
    }
    case 'react': {
      // 🔥 😂 🗑️ on a pick, one per person per pick (same one again takes it back). League teams and the organizer only.
      if (!deps.reactions) return { status: 503, body: 'Reactions are not set up yet.' };
      const found = await deps.store.get(id);
      if (!found) return { status: 404, body: 'That playoff league was not found.' };
      const l = found.league;
      if (!isComm(l) && !l.teams.some((t) => t.ownerId === userId)) return forbidden('Only teams in this league can react.');
      const pick = l.draft.picks.find((p) => p.n === Number(body.n));
      if (!pick) return bad('That pick was not found.');
      const kind = body.kind == null || body.kind === '' ? null : str(body.kind);
      if (kind !== null && !(REACTIONS as readonly string[]).includes(kind)) return bad('Pick a reaction.');
      try { await deps.reactions.set(id, pick.n, pick.player.id, userId, kind as Reaction | null); } catch { return { status: 502, body: 'That reaction did not save. Try again.' }; }
      return ok(await viewFor(deps, l, userId, ctx.now().getTime()));
    }
    case 'walkup': {
      // A team's walk-up GIF (GIPHY, family-safe), played for everyone while the team is on the clock.
      let gif: ChatGif | null = null;
      if (body.gifId) {
        if (!deps.gifs) return { status: 503, body: 'GIFs are not set up yet.' };
        const g = await deps.gifs.byId(str(body.gifId, 40)).catch(() => null);
        if (!g || !GIF_RATINGS.includes(g.rating)) return bad('That GIF is not available.');
        gif = { id: g.id, url: g.url, w: g.w, h: g.h, ...(g.title ? { title: g.title.slice(0, 80) } : {}) };
      }
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId)) ?? l.teams.find((t) => t.ownerId === userId);
        if (!team) return bad('Join the league to pick a walk-up GIF.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        if (gif) team.walkup = gif; else delete team.walkup;
      });
    }
    case 'livecard':
      // The app's Lock Screen draft card: save (or drop, with end) this member's Apple push token for it.
      return mutate(ctx, deps, id, (l) => {
        if (!l.teams.some((t) => t.ownerId === userId) && !isComm(l)) return forbidden();
        const cards = { ...(l.liveCards ?? {}) };
        const token = str(body.token, 400);
        if (body.end === true || !token) delete cards[userId];
        else if (/^[0-9a-f]{32,400}$/i.test(token)) cards[userId] = { token, sandbox: body.sandbox === true, at: now() };
        else return bad('That card token is not valid.');
        l.liveCards = cards;
      });
    case 'queue':
      // Your draft queue: players you want, best first. Saved any time before or during the draft.
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId)) ?? l.teams.find((t) => t.ownerId === userId);
        if (!team) return bad('Join the league to make a queue.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        if (!Array.isArray(body.ids)) return bad('Send the queue.');
        const players = poolOf(ctx, deps);
        const pool = new Map(players.map((p: Player) => [p.id, p]));
        // Players already drafted drop off (a shared kicker or defense can still be taken twice).
        const shared = sharedPositions(l, players);
        const taken = new Set(l.draft.picks.map((p) => p.player.id));
        const ids = [...new Set(body.ids.map((x) => str(x)))]
          .filter((x) => pool.has(x) && (!taken.has(x) || shared.has(slotPos(pool.get(x)!.position)))).slice(0, 50);
        l.queues = { ...(l.queues ?? {}), [team.id]: ids };
      });
    case 'here': {
      // Draft room check-in: from 30 minutes before the set time, members tap in so everyone sees who's here.
      const found = await deps.store.get(id);
      if (!found) return { status: 404, body: 'That playoff league was not found.' };
      const l = found.league;
      const team = l.teams.find((t) => t.ownerId === userId);
      if (!team) return forbidden('Join the league to check in.');
      if (!roomOpen(l, ctx.now().getTime())) return bad('The draft room opens 30 minutes before the draft.');
      if (deps.lobby) await deps.lobby.seen(id, team.id).catch(() => {});
      return ok({ lobby: deps.lobby ? await deps.lobby.list(id).catch(() => ({})) : {} });
    }
    case 'leave':
      // A member leaves (no teamId, or their own), or the organizer removes any team.
      // Before the draft the team is deleted and its bowl game goes back in the pool.
      // Once the draft starts the team stays (its picks keep the board and scores whole) and just loses its owner:
      // the organizer can pick for it, the pick timer auto-picks, and anyone with the link can take it over.
      return mutate(ctx, deps, id, (l) => {
        const team = body.teamId ? l.teams.find((t) => t.id === str(body.teamId)) : l.teams.find((t) => t.ownerId === userId);
        if (!team) return bad(body.teamId ? 'Pick a team.' : "You don't have a team in this league.");
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        const gone = team.ownerId;
        if (gone && l.liveCards?.[gone]) { const cards = { ...l.liveCards }; delete cards[gone]; l.liveCards = cards; }
        leaveTeam(l, team);
      });
    case 'unclaim':
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden();
        dropOwner(l, team);
      });
    case 'order':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (l.draft.status !== 'setup') return bad('The draft order is locked once the draft starts.');
        const mode = str(body.mode);
        if (mode === 'bowl') {
          // Rules sheet: highest bowl total picks first; ties go to the higher single-team score.
          l.draft.order = bowlOrder(l);
          l.orderSetBy = 'bowl';
        } else if (mode === 'random') {
          const order = l.teams.map((t) => t.id);
          for (let i = order.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
          l.draft.order = order;
          l.orderSetBy = 'random';
        } else {
          const order = Array.isArray(body.order) ? body.order.map((x) => str(x)) : [];
          if (order.length !== l.teams.length || new Set(order).size !== order.length || order.some((tid) => !l.teams.some((t) => t.id === tid))) return bad('The order must list every team once.');
          l.draft.order = order;
          l.orderSetBy = 'manual';
        }
      });
    case 'start':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const why = cantStart(l, deps.players?.());
        if (why) return bad(why);
        startDraft(l, now());
      });
    case 'pick':
      return mutate(ctx, deps, id, (l) => {
        if (l.draft.status !== 'live') return bad('The draft is not running.');
        const teamId = teamOnClock(l);
        const team = l.teams.find((t) => t.id === teamId);
        if (!team) return bad('Nobody is on the clock.');
        if (!isComm(l) && team.ownerId !== userId) return forbidden(`It's ${team.name}'s pick.`);
        if (!isComm(l) && l.draft.hold) return bad('The organizer paused the draft. Picks open again when it resumes.');
        // The pick the screen was showing: if the draft moved on meanwhile (time ran out, the organizer picked), don't
        // put this player on whoever is up now.
        if (body.n != null && Number(body.n) !== l.draft.picks.length) return { status: 409, body: 'That pick was already made. The board is up to date now.' };
        // Organizer's "Auto-pick now": skip the wait and pick for the team on the clock the way the clock would,
        // their top queued player who fits, else the best player left.
        if (body.auto === true) {
          if (!isComm(l)) return forbidden('Only the organizer can auto-pick for a team.');
          const pool = poolOf(ctx, deps);
          const p = bestAvailable(l, team.id, pool);
          if (!p) return bad(`No player left who fits ${team.name}'s open spots.`);
          const pos = slotPos(p.position);
          addPick(l, team.id, { id: p.id, name: p.name, position: pos, team: p.team }, openSlotFor(l, team.id, pos)!, now(), userId, true, rankNow(l, pool, p.id));
          return;
        }
        let player: PickedPlayer | null = null;
        const custom = body.custom && typeof body.custom === 'object' ? body.custom as Body : null;
        if (custom) {
          if (!isComm(l)) return forbidden('Only the organizer can add a player who is not on the list.');
          const name = str(custom.name, 60);
          const position = slotPos(str(custom.position).toUpperCase());
          const nfl = str(custom.team).toUpperCase();
          if (!name || !['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(position) || !NFL_TEAMS.includes(nfl)) return bad('Give the player a name, position and NFL team.');
          player = { id: `custom-${shortId()}`, name, position, team: nfl };
        } else {
          const p = poolOf(ctx, deps).find((x: Player) => x.id === str(body.playerId));
          if (!p) return bad('Pick a player from the list.');
          player = { id: p.id, name: p.name, position: slotPos(p.position), team: p.team };
        }
        if (!l.settings.playoffTeams.some((t) => t.team === player!.team)) return bad(`${player.team} is not a playoff team.`);
        if (l.draft.picks.some((p) => p.player.id === player!.id)) {
          if (!sharedPositions(l, poolOf(ctx, deps)).has(player.position)) return bad(`${player.name} was already drafted.`);
          if (hasPlayer(l, team.id, player.id)) return bad(`${team.name} already has ${player.name}.`);
        }
        const slot = openSlotFor(l, team.id, player.position);
        if (!slot) return bad(`${team.name} has no open spot for a ${player.position}.`);
        addPick(l, team.id, player, slot, now(), userId, false, custom ? undefined : rankNow(l, poolOf(ctx, deps), player.id));
      });
    case 'restore': {
      if (!deps.store.backups) return bad('Backups are not available here.');
      const list = await deps.store.backups(id, 400);
      const backup = list.find((b) => b.id === Number(body.backupId));
      if (!backup) return bad('That backup was not found.');
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (backup.league.commissionerId !== l.commissionerId) return forbidden();
        // A purchase and the trophy case are never rolled back.
        const keep = { viewers: l.viewers, joinCode: l.joinCode, pass: l.pass, trophies: l.trophies };
        for (const k of Object.keys(l)) delete (l as unknown as Record<string, unknown>)[k];
        Object.assign(l, clone(backup.league), keep);
        // A live draft restarts the clock for the team that's up, so nobody gets auto-picked right away.
        if (l.draft.status === 'live') { l.draft.clockAt = l.draft.hold ? null : now(); l.draft.pausedLeft = null; }
        if (l.draft.status === 'setup') l.draft.clearedAt = now();
      });
    }
    case 'pause':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (l.draft.status !== 'live') return bad('The draft is not running.');
        const secs = pickSecondsAt(l);
        if (body.resume === true) {
          l.draft.hold = false;
          const left = l.draft.pausedLeft ?? secs;
          l.draft.clockAt = new Date(ctx.now().getTime() - Math.max(0, secs - left) * 1000).toISOString();
          l.draft.pausedLeft = null;
        } else {
          l.draft.hold = true;
          if (l.draft.clockAt) l.draft.pausedLeft = secs ? clockLeft(l, ctx.now().getTime()) : null;
          l.draft.clockAt = null;
        }
      });
    case 'chat':
      // chat/report: anyone in the league reports a message; it leaves the chat for everyone and is kept for review.
      // chat/delete: the organizer takes any message down. The writer's own Delete (older app versions) is an unsend.
      // chat/unsend: the writer, within 2 minutes; a "Message unsent" line stays. chat/edit: the writer's text,
      // within 15 minutes, shown as Edited. GIFs and photos can't be edited. The version people saw is kept privately
      // for 30 days first (chatEdits.ts).
      if (parts[3] === 'report' || parts[3] === 'delete' || parts[3] === 'unsend' || parts[3] === 'edit') {
        const found = await deps.store.get(id);
        if (!found) return { status: 404, body: 'That playoff league was not found.' };
        const messageId = str(body.messageId);
        const first = (found.league.chat ?? []).find((c) => c.id === messageId);
        if (!first) return bad('That message is already gone.');
        const fl = found.league;
        const sub = parts[3] === 'delete' && !isComm(fl) ? 'unsend' : parts[3];
        const nowMs = ctx.now().getTime();
        const newText = str(body.text, 300).trim();
        const check = (line: ChatLine): Res | null => {
          if (sub === 'report') return !isComm(fl) && !fl.teams.some((t) => t.ownerId === userId) ? forbidden() : null;
          if (sub === 'delete') return null;
          if (line.userId !== userId) return { status: 403, body: 'You can only change your own messages.' };
          if (sub === 'unsend') return line.unsent ? bad('That message was already unsent.') : (unsendBlock(line.at, nowMs) ? bad(unsendBlock(line.at, nowMs)) : null);
          const why = editBlock(line.at, nowMs, { media: !!(line.gif || line.photo), unsent: line.unsent });
          if (why) return bad(why);
          if (!newText) return bad('Type a message.');
          if (newText === line.text) return bad('That message did not change.');
          if (checkText(newText, ['hate'])) return bad('That message has words we don\'t allow here. Keep it friendly.');
          return null;
        };
        const refused = check(first);
        if (refused) return refused;
        if (sub !== 'report') {
          const { id: _i, userId: _u, ...original } = first;
          const kept = await keepOriginal(ctx.chatHistory, {
            app: 'playoff', room: id, messageId, userId: first.userId, kind: sub === 'edit' ? 'edited' : sub === 'unsend' ? 'unsent' : 'removed',
            original: { ...original, ...(sub === 'delete' ? { removedBy: userId } : {}) }, at: now(),
          });
          if (kept) return { status: 502, body: kept };
        }
        let gone = '';
        return mutate(ctx, deps, id, (l) => {
          const line = (l.chat ?? []).find((c) => c.id === messageId);
          if (!line) return bad('That message is already gone.');
          const again = check(line);
          if (again) return again;
          if (sub === 'edit') {
            line.text = newText;
            line.editedAt = now();
            return;
          }
          if (sub === 'unsend') {
            if (line.photo) gone = line.photo.path;
            delete line.gif;
            delete line.photo;
            delete line.editedAt;
            line.text = UNSENT_TEXT;
            line.unsent = true;
            return;
          }
          if (sub === 'report') l.chatReports = [...(l.chatReports ?? []), { line, by: userId, at: now() }].slice(-100);
          l.chat = (l.chat ?? []).filter((c) => c.id !== line.id);
          if (sub === 'delete' && line.photo && deps.photos) gone = line.photo.path;
        }).then(async (res) => { if (res.status === 200 && gone && deps.photos) await deps.photos.remove([gone]).catch(() => {}); return res; });
      }
      // chat/gifs: search GIPHY (family-safe). chat/photo: a picture, checked before anyone sees it.
      if (parts[3] === 'gifs') {
        if (!deps.gifs) return { status: 503, body: 'GIFs are not set up yet.' };
        const list = await deps.gifs.search(str(body.q, 60)).catch(() => null);
        return list ? ok(list) : { status: 502, body: 'GIF search is not answering. Try again.' };
      }
      let media: { gif?: ChatGif; photo?: ChatPhoto } = {};
      if (body.gifId) {
        if (!deps.gifs) return { status: 503, body: 'GIFs are not set up yet.' };
        const g = await deps.gifs.byId(str(body.gifId, 40)).catch(() => null);
        if (!g || !GIF_RATINGS.includes(g.rating)) return bad('That GIF is not available.');
        media = { gif: { id: g.id, url: g.url, w: g.w, h: g.h, ...(g.title ? { title: g.title.slice(0, 80) } : {}) } };
      }
      if (parts[3] === 'photo') {
        if (!deps.photos) return { status: 503, body: 'Photos are not set up yet.' };
        const found = await deps.store.get(id);
        if (!found) return { status: 404, body: 'That playoff league was not found.' };
        const fl = found.league;
        if (!fl.teams.some((t) => t.ownerId === userId) && !isComm(fl)) return forbidden('Only teams in this league can send photos.');
        const got = await checkedJpeg(ctx, deps.photos, userId, id, body.image, 'photo');
        if ('status' in got) return got;
        const jpeg = got.jpeg;
        const path = `${id}/${shortId()}${shortId()}.jpg`;
        const url = await deps.photos.put(path, jpeg).catch(() => null);
        if (!url) return { status: 502, body: 'The photo did not upload. Try again.' };
        media = { photo: { path, url, w: Math.max(1, Math.min(4000, Math.trunc(Number(body.w)) || 1)), h: Math.max(1, Math.min(4000, Math.trunc(Number(body.h)) || 1)) } };
      }
      let chatNotes: ReturnType<typeof chatAlerts> = [];
      return mutate(ctx, deps, id, (l) => {
        const text = str(body.text, 300);
        if (checkText(text, ['hate'])) return bad('That message has words we don\'t allow here. Keep it friendly.');
        if (!text && !media.gif && !media.photo) return bad('Type a message.');
        const mine = (l.chat ?? []).filter((c) => c.userId === userId);
        const last = mine[mine.length - 1];
        if (last && ctx.now().getTime() - Date.parse(last.at) < 1000) return bad('Slow down a little.');
        const team = l.teams.find((t) => t.ownerId === userId);
        if ((l.publicView || l.featured) && !team && !isComm(l)) return forbidden('Only teams in this league can chat.');
        const line: ChatLine = { id: shortId(), userId, name: team?.name ?? me, text, at: now(), ...media };
        l.chat = [...(l.chat ?? []), line].slice(-200);
        chatNotes = chatAlerts(l, line, ctx.now().getTime());
      }).then(async (res) => { if (res.status === 200) await sendAlerts(deps, chatNotes); return res; });
    case 'fix':
      // Organizer swaps the player on any pick already made (someone tapped the wrong name). Nothing else moves.
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const pick = l.draft.picks.find((p) => p.n === Number(body.n));
        if (!pick) return bad('That pick was not found.');
        const team = l.teams.find((t) => t.id === pick.teamId);
        let player: PickedPlayer | null = null;
        const custom = body.custom && typeof body.custom === 'object' ? body.custom as Body : null;
        if (custom) {
          const name = str(custom.name, 60);
          const position = slotPos(str(custom.position).toUpperCase());
          const nfl = str(custom.team).toUpperCase();
          if (!name || !['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(position) || !NFL_TEAMS.includes(nfl)) return bad('Give the player a name, position and NFL team.');
          player = { id: `custom-${shortId()}`, name, position, team: nfl };
        } else {
          const p = poolOf(ctx, deps).find((x: Player) => x.id === str(body.playerId));
          if (!p) return bad('Pick a player from the list.');
          player = { id: p.id, name: p.name, position: slotPos(p.position), team: p.team };
        }
        if (player.id === pick.player.id) return bad(`${player.name} is already that pick.`);
        if (!l.settings.playoffTeams.some((t) => t.team === player!.team)) return bad(`${player.team} is not a playoff team.`);
        const others = l.draft.picks.filter((p) => p !== pick);
        if (others.some((p) => p.player.id === player!.id)) {
          if (!sharedPositions(l, poolOf(ctx, deps)).has(player.position)) return bad(`${player.name} was already drafted.`);
          if (others.some((p) => p.teamId === pick.teamId && p.player.id === player!.id)) return bad(`${team?.name ?? 'That team'} already has ${player.name}.`);
        }
        // Same roster spot if he fits it, otherwise another open spot on that team.
        let slot: string | null = pick.slot === player.position || (pick.slot === 'FLX' && FLEX_OK.includes(player.position)) ? pick.slot : null;
        if (!slot) {
          const was = l.draft.picks;
          l.draft.picks = others;
          slot = openSlotFor(l, pick.teamId, player.position);
          l.draft.picks = was;
        }
        if (!slot) return bad(`${team?.name ?? 'That team'} has no open spot for a ${player.position}. Pick a ${pick.slot === 'FLX' ? 'RB, WR or TE' : pick.slot}.`);
        const old = pick.player;
        if (!others.some((p) => p.player.id === old.id)) { delete l.points[old.id]; delete l.yards[old.id]; }
        pick.player = player; pick.slot = slot; pick.fixedFrom = old.name;
        // The organizer chose this player, so it's no longer the clock's auto-pick.
        delete pick.auto;
        const rank = custom ? undefined : rankNow(l, poolOf(ctx, deps), player.id);
        if (rank) pick.rank = rank; else delete pick.rank;
      });
    case 'undo':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!l.draft.picks.length) return bad('No picks to undo.');
        const last = l.draft.picks.pop()!;
        // A shared kicker or defense keeps its points while another team still has him.
        if (!l.draft.picks.some((p) => p.player.id === last.player.id)) { delete l.points[last.player.id]; delete l.yards[last.player.id]; }
        if (l.draft.status === 'done') { l.draft.status = 'live'; l.draft.doneAt = null; }
        l.draft.clockAt = l.draft.hold ? null : now(); l.draft.pausedLeft = l.draft.hold ? (pickSecondsAt(l) || null) : null;
      });
    case 'reset':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        l.draft = { status: 'setup', order: l.draft.order, picks: [], startedAt: null, doneAt: null, clockAt: null, pausedLeft: null, clearedAt: now() };
        l.points = {}; l.yards = {}; l.plays = {}; l.pointsUpdatedAt = null;
      }).then(async (res) => { if (res.status === 200) await deps.reactions?.clear?.(id).catch(() => {}); return res; });
    case 'paid':
      // Members say "I paid"; the organizer marks it received (or not).
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        const status = str(body.status);
        if (!['no', 'marked', 'yes'].includes(status)) return bad('Bad status.');
        if (!isComm(l)) {
          if (team.ownerId !== userId) return forbidden('You can only mark your own team.');
          if (status === 'yes') return forbidden('The organizer confirms payments.');
          if (team.paid === 'yes') return bad('The organizer already marked this paid.');
        }
        team.paid = status as FantasyTeam['paid'];
        team.paidAt = status === 'no' ? null : now();
      });
    case 'eliminated':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (!Array.isArray(body.teams)) return bad('List the eliminated teams.');
        l.eliminated = [...new Set(body.teams.map((t) => str(t).toUpperCase()).filter((t) => NFL_TEAMS.includes(t)))];
      });
    case 'points':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const playerId = str(body.playerId, 60);
        const round = str(body.round) as Round;
        if (!l.draft.picks.some((p) => p.player.id === playerId) || !ROUNDS.includes(round)) return bad('Pick a drafted player and a round.');
        const value = numOrNull(body.points);
        if (value == null) { if (l.manualPoints[playerId]) delete l.manualPoints[playerId][round]; }
        else (l.manualPoints[playerId] ??= {})[round] = round1(value);
      });
    case 'refresh': {
      const found = await deps.store.get(id);
      if (!found) return { status: 404, body: 'That playoff league was not found.' };
      if (!isComm(found.league)) return forbidden();
      // Fetch outside the save loop (slow), then save the numbers.
      const copy = clone(found.league);
      await refreshAll(copy, ctx.fetchJson);
      return mutate(ctx, deps, id, (l) => {
        l.points = copy.points; l.yards = copy.yards; l.plays = copy.plays; l.roundsFinal = copy.roundsFinal; l.pointsUpdatedAt = now();
        l.nflGames = copy.nflGames; l.sbKickoff = copy.sbKickoff;
        l.eliminated = inOrderOut(l, [...l.eliminated, ...copy.eliminated]);
        if (!l.finalScore && copy.finalScore) l.finalScore = copy.finalScore;
        autoChallenges(l);
      });
    }
    case 'challenge':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        const key = str(body.key, 40);
        if (!l.settings.challenges.some((c) => c.key === key)) return bad('Unknown challenge.');
        const winners = Array.isArray(body.winners) ? [...new Set(body.winners.map((x) => str(x)))].filter((tid) => l.teams.some((t) => t.id === tid)) : [];
        if (winners.length) l.challenges[key] = { winners }; else delete l.challenges[key];
      });
    case 'prediction':
      return mutate(ctx, deps, id, (l) => {
        const team = l.teams.find((t) => t.id === str(body.teamId));
        if (!team) return bad('Pick a team.');
        if (team.ownerId !== userId && !isComm(l)) return forbidden('You can only guess for your own team.');
        if (l.finalScore && !isComm(l)) return bad('The Super Bowl is over.');
        if (l.sbKickoff && Date.parse(l.sbKickoff) <= ctx.now().getTime() && !isComm(l)) return bad('Guesses locked at Super Bowl kickoff.');
        const winner = str(body.winner).toUpperCase();
        const ws = Math.trunc(Number(body.winnerScore));
        const ls = Math.trunc(Number(body.loserScore));
        if (!NFL_TEAMS.includes(winner) || !(ws >= 0 && ws < 150) || !(ls >= 0 && ls < 150) || ls > ws) return bad('Pick the winner and both scores (winner first).');
        team.prediction = { winner, winnerScore: ws, loserScore: ls };
      });
    case 'final':
      return mutate(ctx, deps, id, (l) => {
        if (!isComm(l)) return forbidden();
        if (body.clear) { l.finalScore = null; return; }
        const winner = str(body.winner).toUpperCase();
        const ws = Math.trunc(Number(body.winnerScore));
        const ls = Math.trunc(Number(body.loserScore));
        if (!NFL_TEAMS.includes(winner) || !(ws >= 0) || !(ls >= 0) || ls > ws) return bad('Enter the winner and the final score.');
        l.finalScore = { winner, winnerScore: ws, loserScore: ls };
        autoChallenges(l);
      });
    case 'bowls': {
      // bowls/refresh, bowls/random, bowls/reset, bowls/pick, bowls/offer, bowls/answer, bowls/swap
      const sub = parts[3];
      let fresh: PlayoffLeague | null = null;
      if (sub === 'refresh') {
        const found = await deps.store.get(id);
        if (found && isComm(found.league)) {
          const copy = clone(found.league);
          // "Update from ESPN" refreshes games and scores; a list the organizer saved stays as they set it.
          if (await syncBowls(copy, ctx.fetchJson)) fresh = copy;
        }
      }
      const swapBowls = (l: PlayoffLeague, a: FantasyTeam, b: FantasyTeam) => {
        for (const t of [a, b]) t.bowlDrawn ??= t.bowl;
        [a.bowl, b.bowl] = [b.bowl, a.bowl];
        [a.bowlPoints, b.bowlPoints] = [b.bowlPoints, a.bowlPoints];
        [a.bowlHigh, b.bowlHigh] = [b.bowlHigh, a.bowlHigh];
        [a.bowlYards, b.bowlYards] = [b.bowlYards, a.bowlYards];
        for (const t of [a, b]) if (t.bowlDrawn === t.bowl) delete t.bowlDrawn;
        // Other offers involving either team were for the old bowls.
        l.bowlOffers = l.bowlOffers.filter((o) => ![a.id, b.id].includes(o.fromTeam) && ![a.id, b.id].includes(o.toTeam));
      };
      return mutate(ctx, deps, id, (l) => {
        l.bowlOffers ??= [];
        if (sub === 'refresh') {
          if (!isComm(l)) return forbidden();
          if (!fresh) return bad("Couldn't reach ESPN for bowl games. Try again in a bit.");
          l.bowlGames = fresh.bowlGames; if (!l.settings.bowlsManual) l.settings.bowls = fresh.settings.bowls; l.bowlsCheckedAt = now();
          for (const t of l.teams) { const f = fresh.teams.find((x) => x.id === t.id); if (f && f.bowl !== t.bowl && f.bowl && !l.teams.some((x) => x.bowl === f.bowl)) { t.bowl = f.bowl; t.bowlDrawn = f.bowlDrawn; } if (f && f.bowl === t.bowl) { t.bowlPoints = f.bowlPoints; t.bowlHigh = f.bowlHigh; t.bowlYards = f.bowlYards; } }
          if (fresh.orderSetBy === 'bowl' && l.draft.status === 'setup' && l.orderSetBy !== 'manual' && l.orderSetBy !== 'random') { l.draft.order = bowlOrder(l); l.orderSetBy = 'bowl'; }
          return;
        }
        if (sub === 'random') {
          if (!isComm(l)) return forbidden();
          if (l.draft.status !== 'setup') return bad('Bowl games are locked once the draft starts.');
          if (!l.teams.length) return bad('Add the teams first.');
          const bowls = [...(l.settings.bowls ?? [])];
          if (bowls.length < l.teams.length) return bad(`Add at least ${l.teams.length} bowl games (one per team).`);
          for (let i = bowls.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [bowls[i], bowls[j]] = [bowls[j], bowls[i]]; }
          l.teams.forEach((t, i) => { t.bowl = bowls[i]; delete t.bowlDrawn; t.bowlPoints = null; t.bowlHigh = null; t.bowlYards = null; });
          // Scores for games already played come straight in.
          for (const t of l.teams) { const g = (l.bowlGames ?? []).find((x) => x.name === t.bowl && x.state === 'post'); if (g) { t.bowlPoints = g.total; t.bowlHigh = g.high; t.bowlYards = g.yards; } }
          l.bowlOffers = [];
          return;
        }
        if (sub === 'reset') {
          // Organizer clears every team's bowl game (draw, switches, trades, scores) to draw again or assign by hand.
          if (!isComm(l)) return forbidden();
          if (l.draft.status !== 'setup') return bad('Bowl games are locked once the draft starts.');
          for (const t of l.teams) { t.bowl = ''; delete t.bowlDrawn; t.bowlPoints = null; t.bowlHigh = null; t.bowlYards = null; }
          l.bowlOffers = [];
          if (l.orderSetBy === 'bowl') l.orderSetBy = null;
          return;
        }
        if (sub === 'swap') {
          if (!isComm(l)) return forbidden();
          const a = l.teams.find((t) => t.id === str(body.a));
          const b = l.teams.find((t) => t.id === str(body.b));
          if (!a || !b || a === b) return bad('Pick two teams.');
          swapBowls(l, a, b);
          return;
        }
        if (sub === 'remove' || sub === 'add') {
          // Organizer takes a game out of the draw list or puts one in (any ESPN game, or one typed by name + date).
          if (!isComm(l)) return forbidden();
          if (l.draft.status !== 'setup') return bad('Bowl games are locked once the draft starts.');
          const name = str(body.name, 80);
          if (!name) return bad('Name the bowl game.');
          const s = l.settings;
          s.bowlsRemoved ??= []; s.bowlsAdded ??= [];
          if (sub === 'remove') {
            const holder = l.teams.find((t) => t.bowl === name);
            if (holder) return bad(`${holder.name} has the ${name}. Give them another game first.`);
            s.bowls = (s.bowls ?? []).filter((n) => n !== name);
            s.bowlsAdded = s.bowlsAdded.filter((b) => b.name !== name);
            if (!s.bowlsRemoved.includes(name)) s.bowlsRemoved.push(name);
            return;
          }
          const espn = (l.bowlGames ?? []).find((g) => g.name.toLowerCase() === name.toLowerCase());
          const finalName = espn?.name ?? name;
          if ((s.bowls ?? []).includes(finalName)) return bad(`The ${finalName} is already in the list.`);
          let date = '';
          if (!espn) {
            const d = Date.parse(str(body.date, 40));
            if (Number.isNaN(d)) return bad('Give the game a date (it locks at kickoff).');
            date = new Date(d).toISOString();
          }
          if (s.bowls.length >= 60) return bad('Up to 60 bowl games.');
          s.bowlsRemoved = s.bowlsRemoved.filter((n) => n !== finalName);
          s.bowlsAdded.push({ name: finalName, date });
          s.bowls = [...(s.bowls ?? []), finalName];
          return;
        }
        if (!l.settings.bowlTradesOpen && !isComm(l)) return bad('Bowl trades are closed.');
        if (l.draft.status !== 'setup') return bad('Bowl trades are closed once the draft starts.');
        const nowMs = ctx.now().getTime();
        if (sub === 'pick') {
          // Any bowl game nobody else has, as often as you like, until your game (or the new one) kicks off.
          const team = body.teamId ? l.teams.find((t) => t.id === str(body.teamId)) : l.teams.find((t) => t.ownerId === userId);
          if (!team) return bad('Join the league first.');
          if (team.ownerId !== userId && !isComm(l)) return forbidden('You can only change your own bowl game.');
          const name = str(body.bowl, 120);
          // Members pick from the draw list (games before the NFL playoffs); the organizer can use any game.
          const all = [...(l.settings.bowls ?? []), ...(l.bowlGames ?? []).map((g) => g.name)];
          const options = isComm(l) || !l.settings.bowls?.length ? all : l.settings.bowls;
          if (!options.includes(name)) return bad('Pick a bowl game from the list.');
          if (team.bowl === name) return;
          const holder = l.teams.find((t) => t !== team && t.bowl === name);
          if (holder) return bad(`${holder.name} already has the ${name}. Offer them a trade instead.`);
          if (!isComm(l)) {
            if (team.bowl && bowlStarted(l, team.bowl, nowMs)) return bad(`The ${team.bowl} already kicked off, so it's locked in for ${team.name}.`);
            if (bowlStarted(l, name, nowMs)) return bad(`The ${name} already kicked off. Pick a game that hasn't started.`);
          }
          if (team.bowl) team.bowlDrawn ??= team.bowl;
          team.bowl = name;
          if (team.bowlDrawn === team.bowl) delete team.bowlDrawn;
          team.bowlPoints = null; team.bowlHigh = null; team.bowlYards = null;
          const g = (l.bowlGames ?? []).find((x) => x.name === name && x.state === 'post');
          if (g) { team.bowlPoints = g.total; team.bowlHigh = g.high; team.bowlYards = g.yards; }
          l.bowlOffers = l.bowlOffers.filter((o) => o.fromTeam !== team.id && o.toTeam !== team.id);
          return;
        }
        if (sub === 'offer') {
          const from = l.teams.find((t) => t.id === str(body.fromTeamId)) ?? l.teams.find((t) => t.ownerId === userId);
          const to = l.teams.find((t) => t.id === str(body.toTeamId));
          if (!from || !to || from === to) return bad('Pick the team to trade with.');
          if (from.ownerId !== userId && !isComm(l)) return forbidden('You can only offer your own bowl game.');
          if (!from.bowl || !to.bowl) return bad('Both teams need a bowl game first.');
          if (!isComm(l) && [from.bowl, to.bowl].some((b) => bowlStarted(l, b!, nowMs))) return bad('A bowl game that already kicked off is locked in.');
          if (l.bowlOffers.some((o) => o.fromTeam === from.id && o.toTeam === to.id)) return bad('You already offered that trade.');
          if (l.bowlOffers.length >= 100) return bad('Too many open offers.');
          l.bowlOffers.push({ id: shortId(), fromTeam: from.id, toTeam: to.id, at: now() });
          return;
        }
        if (sub === 'answer') {
          const offer = l.bowlOffers.find((o) => o.id === str(body.offerId));
          if (!offer) return bad('That offer is gone (one of the teams already traded).');
          const from = l.teams.find((t) => t.id === offer.fromTeam);
          const to = l.teams.find((t) => t.id === offer.toTeam);
          const accept = body.accept === true;
          const mayAnswer = isComm(l) || to?.ownerId === userId || (!accept && from?.ownerId === userId);
          if (!mayAnswer) return forbidden('Only the team being offered can accept.');
          if (accept && from && to && !isComm(l) && [from.bowl, to.bowl].some((b) => b && bowlStarted(l, b, nowMs))) return bad('A bowl game that already kicked off is locked in.');
          if (accept && from && to) swapBowls(l, from, to);
          else l.bowlOffers = l.bowlOffers.filter((o) => o.id !== offer.id);
          return;
        }
        return bad('Unknown bowl action.');
      });
    }
    default:
      return { status: 404, body: 'Not found.' };
  }
}
