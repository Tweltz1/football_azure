// League and profile shapes. JSON field names match what the React app already reads.
import { hideEmail } from './privacy.ts';

export const AUCTION = 'auction';
export const MANUAL = 'manual';

export interface Player {
  id: string;
  name: string;
  position: string;
  team: string;
  rank: number;
  bye: number;
  isDrafted: boolean;
  price: number;
  /** On injured reserve when the player list was built. */
  ir?: boolean;
}

export interface Bid {
  amount: number;
  timestamp: string;
  /** Whiteboard styles only: the bidder's drawing, strokes of flat [x, y, x, y, ...] ints in a 0-100 box. */
  board?: number[][];
}

export const STANDARD = 'standard';
export const WHITEBOARD_MANUAL = 'whiteboard-manual';
export const WHITEBOARD_AUTO = 'whiteboard-auto';
export type BiddingMode = typeof STANDARD | typeof WHITEBOARD_MANUAL | typeof WHITEBOARD_AUTO;

/**
 * Whiteboard styles: once the clock ends every locked-in board is revealed here (to everyone) until the
 * commissioner awards the player. `topRead` is the auto-read prefill: the highest read amount and who wrote it.
 */
export interface BoardReview {
  playerId: string | null;
  bids: Record<string, Bid>;
  topRead: { userIds: string[]; amount: number } | null;
  /** Set when these boards are the rebid round of a tie: the commissioner now picks the winner. */
  tie?: { tiedTeamIds: string[]; tieAmount: number } | null;
}

export interface AuctionTimer {
  endTime: string;
  isPaused: boolean;
  timeRemainingOnPause: number;
}

export interface RosterSpot {
  position: string;
  player: Player;
}

export interface Team {
  id: string;
  ownerId: string;
  name: string;
  budget: number;
  roster: RosterSpot[];
  favoritePlayerIds: string[];
}

export interface DraftPick {
  winningTeamId: string;
  winningBid: number;
  player: Player;
  allBids: Record<string, Bid>;
}

export interface TieBreakerInfo {
  tiedTeamIds: string[];
  tieAmount: number;
  round: number;
  /** Whiteboard styles: the rebid is written on boards and the commissioner reads the result. */
  boards?: boolean;
}

export interface RosterSettings {
  qb: number;
  wr: number;
  rb: number;
  te: number;
  k: number;
  def: number;
  flex: number;
  superFlex: number;
  bench: number;
}

export interface DraftTimers {
  bidTimer: number;
  intermissionTimer: number;
  rebidTimer: number;
}

export interface League {
  id: string;
  name: string;
  adminId: string;
  password: string | null;
  members: string[];
  teams: Team[];
  status: string | null;
  draftMode: string;
  biddingMode: BiddingMode;
  readyMembers: string[];
  rosterSettings: RosterSettings;
  draftTimers: DraftTimers;
  initialPlayerPool: Player[];
  currentPlayerId: string | null;
  activeBids: Record<string, Bid>;
  auctionTimer: AuctionTimer | null;
  draftLog: DraftPick[];
  beerBitchTeamId: string | null;
  tieBreaker: TieBreakerInfo | null;
  boardReview: BoardReview | null;
  onlineUserIds: string[];
  awayUserIds: string[];
  /** Counts drafts run in this league; a new season starts the next one. Missing on older leagues (= 1). */
  draftNumber?: number;
  /**
   * A member the commissioner picked to help run the draft: they can use the draft tools (start, pause,
   * award, ties, undo, upload an offline draft) and take over a nearby draft if the commissioner's phone
   * drops. Only the commissioner changes settings, removes teams or deletes the league.
   */
  cohostId?: string | null;
  /** Lobby mini-games the commissioner set up for extra draft dollars (see miniGames.ts). */
  miniGames?: MiniGameChallenge[];
  /** "Run it back": members who said they're in for next season, after this year's draft finished. */
  nextSeasonIn?: string[];
  /** Last time members got a "the draft room is open" phone alert (one every 12 hours at most). */
  roomPingAt?: string | null;
}

/** One member's official try at a lobby mini-game. */
export interface MiniGameAttempt {
  startedAt: string;
  finishedAt: string | null;
  score: number | null;
  /** Short summary of the run, e.g. "312 ft, 2 OIPs". */
  detail: string | null;
  /** The run's seed. Never sent to browsers (forClient drops it): turn games are dealt from it. */
  seed?: number;
  /** Turn games: the turn being played, when it was dealt, and the points and inputs so far. */
  turn?: number;
  servedAt?: string | null;
  points?: number[];
  history?: number[];
}

export interface MiniGameChallenge {
  id: string;
  game: string;
  prize: number;
  createdAt: string;
  attempts: Record<string, MiniGameAttempt>;
  awardedTo: string | null;
}

/** The commissioner, or the co-host they picked. */
export const isCommish = (league: Pick<League, 'adminId' | 'cohostId'>, userId: string | null | undefined) =>
  !!userId && (league.adminId === userId || (!!league.cohostId && league.cohostId === userId));

/** A finished draft, saved so it can still be viewed after the league starts a new season. */
export interface DraftHistoryEntry {
  id: string;
  leagueId: string;
  leagueName: string;
  draftNumber: number;
  /** NFL season the draft was for (drafts in Jan/Feb count toward the season before). */
  season: number;
  completedAt: string;
  draftMode: string;
  adminId: string;
  members: string[];
  rosterSettings: RosterSettings;
  teams: { id: string; ownerId: string; name: string; budget: number; roster: RosterSpot[] }[];
  draftLog: { player: Player; winningTeamId: string; winningBid: number; allBids: Record<string, Bid> }[];
}

export interface UserProfile {
  id: string;
  userId: string;
  displayName: string;
  defaultTeamName: string;
  favoritePlayerIds: string[];
  playerNotes: Record<string, string>;
  playerTiers: Record<string, number>;
  budgetPlan: Record<string, number>;
  budgetRosterSettings: Record<string, number>;
  /** Labelled digits from the user's awarded whiteboard bids (see handwriting.ts). Written by the server only. */
  handwriting?: Record<string, number[][][]>;
  /** When and where the profile was last changed: 'app' (iPhone app) or 'website'. */
  lastSaved?: { at: string; via: 'app' | 'website' } | null;
}

export const defaultRosterSettings = (): RosterSettings => ({
  qb: 1, wr: 3, rb: 2, te: 1, k: 1, def: 1, flex: 1, superFlex: 1, bench: 6,
});

export const defaultDraftTimers = (): DraftTimers => ({
  bidTimer: 20, intermissionTimer: 30, rebidTimer: 15,
});

const toInt = (value: unknown, fallback: number): number => {
  const parsed = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};

export const normalizeRosterSettings = (value: unknown): RosterSettings => {
  const defaults = defaultRosterSettings();
  if (!value || typeof value !== 'object') return defaults;
  const input = value as Record<string, unknown>;
  const read = (key: keyof RosterSettings, ...aliases: string[]) => {
    for (const name of [key, ...aliases]) {
      if (input[name] !== undefined && input[name] !== null) return toInt(input[name], defaults[key]);
    }
    return defaults[key];
  };
  return {
    qb: read('qb', 'QB'),
    wr: read('wr', 'WR'),
    rb: read('rb', 'RB'),
    te: read('te', 'TE'),
    k: read('k', 'K'),
    def: read('def', 'DEF'),
    flex: read('flex', 'FLEX'),
    superFlex: read('superFlex', 'SuperFlex', 'superflex'),
    bench: read('bench', 'Bench'),
  };
};

export const normalizeDraftTimers = (value: unknown): DraftTimers => {
  const defaults = defaultDraftTimers();
  if (!value || typeof value !== 'object') return defaults;
  const input = value as Record<string, unknown>;
  return {
    bidTimer: input.bidTimer == null ? defaults.bidTimer : toInt(input.bidTimer, defaults.bidTimer),
    intermissionTimer: input.intermissionTimer == null ? defaults.intermissionTimer : toInt(input.intermissionTimer, defaults.intermissionTimer),
    rebidTimer: input.rebidTimer == null ? defaults.rebidTimer : toInt(input.rebidTimer, defaults.rebidTimer),
  };
};

export const normalizeDraftMode = (value: unknown): string =>
  String(value ?? '').toLowerCase() === MANUAL ? MANUAL : AUCTION;

export const isManual = (value: unknown): boolean => normalizeDraftMode(value) === MANUAL;

export function normalizeBiddingMode(value: unknown): BiddingMode {
  switch (String(value ?? '').trim().toLowerCase()) {
    case WHITEBOARD_AUTO:
      return WHITEBOARD_AUTO;
    case WHITEBOARD_MANUAL:
    case 'whiteboard':
      return WHITEBOARD_MANUAL;
    default:
      return STANDARD;
  }
}

export const isWhiteboard = (value: unknown): boolean => normalizeBiddingMode(value) !== STANDARD;

export function ensureDefaults(league: League): League {
  league.members = league.members ?? [];
  league.teams = league.teams ?? [];
  league.readyMembers = league.readyMembers ?? [];
  league.rosterSettings = normalizeRosterSettings(league.rosterSettings);
  league.draftTimers = normalizeDraftTimers(league.draftTimers);
  league.initialPlayerPool = league.initialPlayerPool ?? [];
  league.activeBids = league.activeBids ?? {};
  league.draftLog = league.draftLog ?? [];
  league.onlineUserIds = league.onlineUserIds ?? [];
  league.awayUserIds = league.awayUserIds ?? [];
  league.draftMode = normalizeDraftMode(league.draftMode);
  league.biddingMode = normalizeBiddingMode(league.biddingMode);
  league.boardReview = league.boardReview ?? null;
  league.currentPlayerId = league.currentPlayerId ?? null;
  league.auctionTimer = league.auctionTimer ?? null;
  league.tieBreaker = league.tieBreaker ?? null;
  league.beerBitchTeamId = league.beerBitchTeamId ?? null;
  league.status = league.status ?? null;
  if (league.tieBreaker) {
    league.tieBreaker.tiedTeamIds = league.tieBreaker.tiedTeamIds ?? [];
  }
  for (const team of league.teams) {
    if (!team) continue;
    team.roster = team.roster ?? [];
    team.favoritePlayerIds = team.favoritePlayerIds ?? [];
  }
  for (const pick of league.draftLog) {
    if (!pick) continue;
    pick.allBids = pick.allBids ?? {};
  }
  return league;
}

/** Copy sent to browsers: never includes the league password. */
/**
 * The league as browsers may see it. Bids are sealed until the round ends, so `activeBids` only ever
 * carries the viewer's own bid (none at all for live broadcasts, which every member receives).
 */
export function forClient(league: League, version?: number, viewerId: string | null = null): Record<string, unknown> {
  ensureDefaults(league);
  const { password: _password, ...rest } = league;
  const ownBid = viewerId ? league.activeBids[viewerId] : undefined;
  const activeBids = ownBid ? { [viewerId as string]: ownBid } : {};
  const copy: Record<string, unknown> = { ...rest, password: null, draftPlayers: null, activeBids };
  // Team names other players see never carry an email address (older profiles defaulted to "<email>'s Team").
  if (Array.isArray(league.teams)) copy.teams = league.teams.map((t) => (t && typeof t.name === 'string' && t.name.includes('@') ? { ...t, name: hideEmail(t.name, 'Team') } : t));
  if (league.miniGames) {
    copy.miniGames = league.miniGames.map((challenge) => ({
      ...challenge,
      attempts: Object.fromEntries(Object.entries(challenge.attempts ?? {}).map(([id, { seed: _seed, ...attempt }]) => [id, attempt])),
    }));
  }
  if (version !== undefined) copy._version = version;
  return copy;
}

export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
