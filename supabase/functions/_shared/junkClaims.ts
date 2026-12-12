// Curbsy "I'm on my way": one tap claims an item while you drive over, and the trip is tracked so a
// claim nobody is actually acting on goes back up for grabs.
//
// After tapping it they have START_MIN minutes to actually start heading over (get noticeably closer), or
// the item goes back up for grabs. Someone who can't leave right away can hold it for a while first
// (up to HOLD_MAX_MIN, from the claim sheet or "Need more time?"); the start clock runs from the end of the hold.
//
// While a claim is open the claimer's phone sends its position every minute or so (the iPhone app keeps
// sending with the screen off, see TripPlugin in ios-junk-app). The claim is released automatically when:
//   - the phone stops sending (location off, app closed) for STALE_MIN minutes,
//   - the claimer heads the other way (much farther than the closest they got),
//   - they haven't started heading over START_MIN minutes after the claim (or after their hold ends),
//   - they stop getting closer for STALL_MIN minutes,
//   - or the trip takes far longer than the drive should.
// Rules are checked on every ping and whenever someone looks at the item, so no timer job is needed.
// Only the claimer's distance to the item is kept, never their position. The poster sees a status and a
// rough arrival time ("on the way, about 10 min, getting closer"), not the distance and never where they are.

export type ClaimStatus = 'active' | 'arrived' | 'picked_up' | 'cancelled' | 'released' | 'owner_released' | 'item_gone';
export const OPEN_CLAIM: ClaimStatus[] = ['active', 'arrived'];

export interface JunkClaim {
  id: string;
  itemId: string;
  ownerId: string;
  claimerId: string;
  claimerName: string;
  /** On a first come, first served listing: several people can be on the way at once. */
  shared: boolean;
  /** On a multi-item post, the things this trip is for (empty means the whole listing). */
  pieceIds: string[];
  status: ClaimStatus;
  /** Why it ended, in words for the people involved. */
  reason: string;
  startKm: number;
  /** Closest the claimer has been, and when they last got meaningfully closer. */
  bestKm: number;
  bestAt: string;
  lastKm: number;
  lastPingAt: string;
  createdAt: string;
  deadlineAt: string;
  /** "Hold it for me": nothing is judged until then, and the trip starts from here. Null for "leaving now". */
  holdUntil?: string | null;
  /** Extra hold minutes the poster agreed to, on top of HOLD_MAX_MIN. */
  extraMin?: number;
  /** "Ask for more time": minutes the claimer asked the poster for, waiting for a yes or no. */
  askMin?: number | null;
  askedAt?: string | null;
  arrivedAt: string | null;
  endedAt: string | null;
}

export interface ClaimStore {
  /** Saves a new open claim; false when the claimer already has one, or (unless shared) the item does. */
  insertClaim(c: JunkClaim): Promise<boolean>;
  updateClaim(c: JunkClaim): Promise<void>;
  openClaimsForItems(itemIds: string[]): Promise<JunkClaim[]>;
  countClaimsSince(userId: string, since: string): Promise<number>;
  /** When this person's last claim on this item ended without a pickup (for the cool-down), or null. */
  lastEndedClaim(userId: string, itemId: string): Promise<JunkClaim | null>;
}

/** Within this of the (rounded) spot counts as there. Item spots are rounded to about 110 m. */
export const ARRIVE_KM = 0.3;
/** Getting at least this much closer counts as progress. */
export const PROGRESS_KM = 0.25;
/** No position from the phone for this long releases the claim. */
export const STALE_MIN = 12;
/** No progress for this long releases the claim. */
export const STALL_MIN = 12;
/** Time to start heading over (get PROGRESS_KM closer) after the claim, or after the hold ends. */
export const START_MIN = 5;
/** A minute more than we say, so a position that's on its way from the phone isn't beaten by the clock. */
const START_SLACK_MIN = 1;
/** Longest anyone can hold an item on their own before heading over (all holds on one claim together). */
export const HOLD_MAX_MIN = 30;
/** Longer than that needs the poster's OK: what the claimer can ask for ("Ask for more time"), in minutes. */
export const ASK_CHOICES = [60, 120, 240];
/** All the extra time a poster can agree to on one claim. */
export const EXTRA_MAX_MIN = 240;
/** No judging of direction in the first few minutes (backing out of the driveway, finding the car). */
export const GRACE_MIN = 5;
/** After arriving, this long to load up and tap "Got it" before the item goes back up. */
export const ARRIVED_MIN = 45;
/** Can't claim items farther than this. */
export const MAX_CLAIM_KM = 80;
export const CLAIMS_PER_DAY = 12;
/** After a claim on an item is released, the same person waits this long to claim it again. */
export const RECLAIM_COOLDOWN_MIN = 30;

const MIN = 60_000;

/** Time allowed for the whole trip: 15 minutes plus 3 minutes per km (about 20 km/h door to door), at most 2.5 hours. */
export const tripMinutes = (km: number) => Math.min(150, Math.round(15 + 3 * km));
/** Rough drive time shown to people: about 40 km/h in town. */
export const etaMinutes = (km: number) => Math.max(1, Math.round(1 + (km * 60) / 40));
/** The rough arrival time the poster and others see: in 5 minute steps, so it can't be turned back into a distance. */
export const roughEta = (min: number) => Math.max(5, Math.round(min / 5) * 5);
/** How much farther than the closest point they can drift before it counts as heading away. */
export const awayAllowanceKm = (startKm: number) => Math.max(1, startKm * 0.25);

/** The claim as it stands at `now`: still open, or ended with a reason. Pure; the caller saves changes. */
export function judgeClaim(c: JunkClaim, now: Date): JunkClaim {
  if (!OPEN_CLAIM.includes(c.status)) return c;
  const t = now.getTime();
  const nowIso = now.toISOString();
  if (c.status === 'arrived') {
    const end = (reason: string): JunkClaim => ({ ...c, status: 'released', reason, endedAt: nowIso });
    if (c.arrivedAt && t - Date.parse(c.arrivedAt) > ARRIVED_MIN * MIN) return end('Pickup wasn\'t confirmed in time.');
    return c;
  }
  let next = c;
  if (c.holdUntil) {
    const until = Date.parse(c.holdUntil);
    // On hold: nothing to judge yet (they may still be at home, or running errands first).
    if (t < until) return c;
    // The hold just ran out: the trip starts now, from wherever they are.
    if (Date.parse(c.bestAt) < until) {
      next = {
        ...c, startKm: c.lastKm, bestKm: c.lastKm, bestAt: c.holdUntil,
        lastPingAt: Date.parse(c.lastPingAt) > until ? c.lastPingAt : c.holdUntil,
        deadlineAt: new Date(until + tripMinutes(c.lastKm) * MIN).toISOString(),
      };
    }
  }
  const end = (reason: string): JunkClaim => ({ ...next, status: 'released', reason, endedAt: nowIso });
  const start = Date.parse(tripStart(next));
  if (t > Date.parse(next.deadlineAt)) return end('The trip took too long.');
  if (t - Date.parse(next.lastPingAt) > STALE_MIN * MIN) return end('We stopped getting your location.');
  const judging = t - start >= GRACE_MIN * MIN;
  if (judging && next.lastKm > next.bestKm + awayAllowanceKm(next.startKm)) return end('You were heading away from it.');
  if (!movedYet(next) && t - start > (START_MIN + START_SLACK_MIN) * MIN) {
    return end(`You didn't start heading over within ${START_MIN} minutes.`);
  }
  if (judging && t - Date.parse(next.bestAt) > STALL_MIN * MIN) return end('You weren\'t getting any closer.');
  return next;
}

/** When the trip itself starts: the end of the hold, or the claim. */
export const tripStart = (c: JunkClaim) => (c.holdUntil && c.holdUntil > c.createdAt ? c.holdUntil : c.createdAt);
/** Whether they've got noticeably closer since the trip started. */
export const movedYet = (c: JunkClaim) => Date.parse(c.bestAt) > Date.parse(tripStart(c));
/** Still inside the hold at `now`. */
export const onHold = (c: JunkClaim, now: Date) => c.status === 'active' && !!c.holdUntil && now.getTime() < Date.parse(c.holdUntil);

/**
 * Holds (or holds longer) an open claim until `holdMin` minutes from now, or from the end of the current hold
 * if that's later. 0 ends a hold ("Leaving now"). Never past `maxMin` after the claim. Returns null when it
 * can't: already there, already on the way, or the hold is as long as it can be.
 */
export function holdClaim(c: JunkClaim, holdMin: number, now: Date, maxMin = holdCapMin(c)): JunkClaim | null {
  if (c.status !== 'active') return null;
  const t = now.getTime();
  const held = onHold(c, now);
  if (holdMin <= 0) {
    if (!held) return null;
    return { ...c, holdUntil: now.toISOString(), deadlineAt: new Date(t + tripMinutes(c.lastKm) * MIN).toISOString() };
  }
  if (!held && movedYet(c)) return null;
  const from = held ? Date.parse(c.holdUntil!) : t;
  const cap = Date.parse(c.createdAt) + maxMin * MIN;
  const until = Math.min(from + holdMin * MIN, cap);
  if (until <= from + MIN) return null;
  return { ...c, holdUntil: new Date(until).toISOString(), deadlineAt: new Date(until + tripMinutes(c.lastKm) * MIN).toISOString() };
}

/** How long after the claim it can be held in all: HOLD_MAX_MIN plus whatever the poster agreed to. */
export const holdCapMin = (c: JunkClaim) => HOLD_MAX_MIN + (c.extraMin ?? 0);

/** Not on the way yet (still home, or on hold): the only time more time makes sense. */
const notGoingYet = (c: JunkClaim, now: Date) => c.status === 'active' && (onHold(c, now) || !movedYet(c));

/** Whether the claimer can ask the poster for `min` more minutes now. */
export const canAsk = (c: JunkClaim, now: Date) =>
  notGoingYet(c, now) && !c.askMin && (c.extraMin ?? 0) < EXTRA_MAX_MIN;

/** Saves an "Ask for more time" request (the poster says yes or no). Null when it can't be asked. */
export function askMoreTime(c: JunkClaim, min: number, now: Date): JunkClaim | null {
  if (!ASK_CHOICES.includes(min) || !canAsk(c, now)) return null;
  return { ...c, askMin: Math.min(min, EXTRA_MAX_MIN - (c.extraMin ?? 0)), askedAt: now.toISOString() };
}

/**
 * The poster's answer to "Ask for more time". Yes: the hold runs that much longer (from the end of the current hold,
 * or from now). If they've set off in the meantime there's nothing to hold, so the ask is just cleared.
 */
export function answerAsk(c: JunkClaim, yes: boolean, now: Date): JunkClaim {
  const asked = c.askMin ?? 0;
  const cleared: JunkClaim = { ...c, askMin: null, askedAt: null };
  if (!yes || !asked || !notGoingYet(c, now)) return cleared;
  const granted: JunkClaim = { ...cleared, extraMin: (c.extraMin ?? 0) + asked };
  return holdClaim(granted, asked, now) ?? granted;
}

/** Records a new position (distance to the item) on an open claim, then judges it. */
export function pingClaim(c: JunkClaim, km: number, now: Date): JunkClaim {
  if (!OPEN_CLAIM.includes(c.status)) return c;
  const nowIso = now.toISOString();
  const next: JunkClaim = { ...c, lastKm: km, lastPingAt: nowIso };
  if (km <= c.bestKm - PROGRESS_KM) {
    next.bestKm = km;
    next.bestAt = nowIso;
  }
  if (next.status === 'active' && km <= ARRIVE_KM) {
    next.status = 'arrived';
    next.arrivedAt = nowIso;
    next.bestKm = Math.min(next.bestKm, km);
    next.bestAt = nowIso;
  }
  return judgeClaim(next, now);
}

export function newClaim(f: { id: string; itemId: string; ownerId: string; claimerId: string; claimerName: string; km: number; now: Date; shared?: boolean; pieceIds?: string[]; holdMin?: number; maxHoldMin?: number }): JunkClaim {
  const nowIso = f.now.toISOString();
  const arrived = f.km <= ARRIVE_KM;
  const claim: JunkClaim = {
    id: f.id, itemId: f.itemId, ownerId: f.ownerId, claimerId: f.claimerId, claimerName: f.claimerName, shared: !!f.shared, pieceIds: f.pieceIds ?? [],
    status: arrived ? 'arrived' : 'active', reason: '',
    startKm: f.km, bestKm: f.km, bestAt: nowIso, lastKm: f.km, lastPingAt: nowIso,
    createdAt: nowIso, deadlineAt: new Date(f.now.getTime() + tripMinutes(f.km) * MIN).toISOString(),
    holdUntil: null, extraMin: 0, askMin: null, askedAt: null, arrivedAt: arrived ? nowIso : null, endedAt: null,
  };
  if (arrived || !f.holdMin || f.holdMin <= 0) return claim;
  return holdClaim(claim, f.holdMin, f.now, f.maxHoldMin ?? HOLD_MAX_MIN) ?? claim;
}

/**
 * Getting closer, holding steady, or drifting away, from the last two readings we judge on. 'not_started' until they've
 * actually got closer since the trip began (before that, the closest they've been is simply where they started, which
 * used to read as "getting closer" to the poster while the claimer hadn't left).
 */
const trend = (c: JunkClaim) => (c.status === 'active' && !movedYet(c) ? 'not_started'
  : c.lastKm <= c.bestKm + 0.05 ? 'closer' : c.lastKm > c.bestKm + 0.5 ? 'away' : 'steady');

/** What each person may see about a claim. */
export function claimOut(c: JunkClaim, me: string | null, now?: Date) {
  const open = OPEN_CLAIM.includes(c.status);
  const t = (now ?? new Date()).getTime();
  const held = open && onHold(c, now ?? new Date());
  const heldMin = held ? Math.ceil((Date.parse(c.holdUntil!) - t) / MIN) : 0;
  const base = {
    id: c.id,
    itemId: c.itemId,
    state: c.status,
    open,
    // While held: the time left on the hold plus the drive.
    etaMin: open && c.status === 'active' ? roughEta(heldMin + etaMinutes(c.lastKm)) : 0,
    since: c.createdAt,
    pieceIds: c.pieceIds ?? [],
    held,
  };
  // A pending "Ask for more time" (only while it still makes sense).
  const asking = open && c.askMin && notGoingYet(c, now ?? new Date()) ? c.askMin : 0;
  if (me === c.claimerId) {
    // Until they get going: the time to start heading over by, or it's released.
    const startBy = open && c.status === 'active' && !held && !movedYet(c)
      ? new Date(Date.parse(tripStart(c)) + START_MIN * MIN).toISOString() : null;
    return {
      ...base, etaMin: open && c.status === 'active' ? heldMin + etaMinutes(c.lastKm) : 0, mine: true, reason: c.reason, km: Math.round(c.lastKm * 100) / 100, startKm: Math.round(c.startKm * 100) / 100,
      trend: trend(c), deadlineAt: c.deadlineAt, lastPingAt: c.lastPingAt, arrivedAt: c.arrivedAt,
      heldUntil: held ? c.holdUntil : null, startBy,
      // Whether "Need more time?" can still add some.
      canHold: open && c.status === 'active' && (held || !movedYet(c)) && Date.parse(c.createdAt) + holdCapMin(c) * MIN - Math.max(t, held ? Date.parse(c.holdUntil!) : t) > MIN,
      // "Ask for more time": longer than they can hold on their own, if the poster says yes.
      askMin: asking, canAsk: open && canAsk(c, now ?? new Date()),
    };
  }
  if (me === c.ownerId) {
    // A status and a rough arrival time only: no distance, no position.
    return {
      ...base, mine: false, forMyItem: true, claimerId: c.claimerId, claimerName: c.claimerName, reason: c.reason,
      trend: trend(c), arrivedAt: c.arrivedAt, heldUntil: held ? c.holdUntil : null,
      askMin: asking,
    };
  }
  // Everyone else just learns the item is spoken for.
  return { ...base, mine: false };
}
