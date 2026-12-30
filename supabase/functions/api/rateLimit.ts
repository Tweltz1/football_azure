// Cheap request limits that live in the function's memory (no database call per request).
// Each running copy of the function keeps its own counts, so a limit here is "about this many";
// the limits that must hold exactly (codes someone could guess, things that cost money) use the database.

export type Rule = { max: number; windowMs: number };

type Bucket = { start: number; count: number };

export class Limiter {
  private buckets = new Map<string, Bucket>();
  private maxKeys: number;
  constructor(maxKeys = 20_000) { this.maxKeys = maxKeys; }

  /** Counts one hit. Returns 0 when allowed, else the seconds until the window resets. */
  take(key: string, rule: Rule, now = Date.now()): number {
    let b = this.buckets.get(key);
    if (!b || now - b.start >= rule.windowMs) {
      if (b) this.buckets.delete(key);
      b = { start: now, count: 0 };
      this.buckets.set(key, b);
      if (this.buckets.size > this.maxKeys) this.trim(now);
    }
    b.count++;
    if (b.count > rule.max) return Math.max(1, Math.ceil((b.start + rule.windowMs - now) / 1000));
    return 0;
  }

  /** Oldest keys go first (a Map keeps insertion order); a long window that is still open survives a trim. */
  private trim(now: number) {
    for (const [k, b] of this.buckets) {
      if (this.buckets.size <= this.maxKeys * 0.8) break;
      if (now - b.start > 60_000) this.buckets.delete(k);
    }
    while (this.buckets.size > this.maxKeys) {
      const first = this.buckets.keys().next().value;
      if (first === undefined) break;
      this.buckets.delete(first);
    }
  }

  clear() { this.buckets.clear(); }
  get size() { return this.buckets.size; }
}

/** The caller's network address. Supabase puts the real one first in X-Forwarded-For. */
export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    || req.headers.get('cf-connecting-ip')
    || req.headers.get('x-real-ip')
    || 'unknown';
}

export const MINUTE = 60_000;
export const HOUR = 3_600_000;

/** The limits every hobby-app request goes through before any work is done. */
export const API_RULES = {
  // A whole home or office shares one address (a draft party on one Wi-Fi), so this only stops floods.
  ipAll: { max: 1200, windowMs: MINUTE },
  // Signed-in person, any request.
  userAll: { max: 300, windowMs: MINUTE },
  // Saves, sends, bids, deletes.
  userWrites: { max: 120, windowMs: MINUTE },
  // Writes without a sign-in (few routes allow them at all).
  ipAnonWrites: { max: 60, windowMs: MINUTE },
  // Chat messages, photos and GIFs in any app's chat.
  userChat: { max: 20, windowMs: MINUTE },
  // Report buttons.
  userReports: { max: 20, windowMs: HOUR },
} satisfies Record<string, Rule>;

export type Verdict = { retryAfter: number; message: string } | null;

/**
 * Checks one request against the per-person rules in API_RULES (call checkIp first). `userId` is null when the caller is not signed in.
 * `path` is the route after /api/ (for example "playoff/abc/chat").
 */
const deny = (retryAfter: number, message: string): Verdict => (retryAfter ? { retryAfter, message } : null);
const slow = 'Too many requests. Wait a minute and try again.';

/** First check, before any sign-in lookup or database call: floods from one network. */
export function checkIp(limiter: Limiter, ip: string, now = Date.now()): Verdict {
  return deny(limiter.take('ip:' + ip, API_RULES.ipAll, now), slow);
}

/** Second check, once we know who is calling. */
export function checkApi(limiter: Limiter, ip: string, userId: string | null, method: string, path: string, now = Date.now()): Verdict {
  const write = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  if (userId) {
    const u = limiter.take('u:' + userId, API_RULES.userAll, now);
    if (u) return deny(u, slow);
  }
  if (!write) return null;
  if (!userId) return deny(limiter.take('ipw:' + ip, API_RULES.ipAnonWrites, now), slow);
  const w = limiter.take('uw:' + userId, API_RULES.userWrites, now);
  if (w) return deny(w, slow);
  const segs = path.split('/');
  if (segs.includes('report') || segs.includes('reports') || /(^|\/)report(-|$)/.test(path)) {
    return deny(limiter.take('ur:' + userId, API_RULES.userReports, now), "That's a lot of reports. We'll look at the ones you sent. Try again later.");
  }
  if (segs.includes('chat') || segs.includes('messages') || segs.includes('message')) {
    // Unsend/edit/report of a message already sent are not new messages.
    if (!/(unsend|edit|delete|read|seen)$/.test(path)) {
      return deny(limiter.take('uc:' + userId, API_RULES.userChat, now), 'Slow down a little. Try sending again in a minute.');
    }
  }
  return null;
}

/** A 429 answer with Retry-After, so apps and scripts know when to come back. */
export function tooMany(v: NonNullable<Verdict>, headers: Record<string, string> = {}): Response {
  return new Response(v.message, { status: 429, headers: { ...headers, 'Retry-After': String(v.retryAfter), 'Content-Type': 'text/plain; charset=utf-8' } });
}

/** Which database-backed limit a request also needs (chat messages and reports), or null. */
export function dbRule(method: string, path: string): { kind: string; seconds: number; max: number; message: string } | null {
  if (method !== 'POST') return null;
  // Showdown "Send feedback": a few a day per person is plenty (each one emails support).
  if (path === 'playoff/feedback') {
    return { kind: 'feedback', seconds: 86_400, max: 6, message: "Thanks, that's plenty for today. Send more tomorrow." };
  }
  const segs = path.split('/');
  if (segs.includes('report') || segs.includes('reports') || /(^|\/)report(-|$)/.test(path)) {
    return { kind: 'report', seconds: 3600, max: API_RULES.userReports.max, message: "That's a lot of reports. We'll look at the ones you sent. Try again later." };
  }
  if ((segs.includes('chat') || segs.includes('messages') || segs.includes('message')) && !/(unsend|edit|delete|read|seen)$/.test(path)) {
    return { kind: 'chat', seconds: 60, max: API_RULES.userChat.max, message: 'Slow down a little. Try sending again in a minute.' };
  }
  return null;
}
