// Request limits per network address, kept in the function's memory (each running copy counts on its own,
// so these are "about this many"). Stops scripts from flooding Kroger/Walmart look-ups, aisle votes and the
// store portal's sign-in and admin key. Same idea as supabase/functions/api/rateLimit.ts on the hobby branch.

type Bucket = { start: number; count: number };
const buckets = new Map<string, Bucket>();

/** Counts one hit; returns 0 when allowed, else seconds until the window resets. */
export function take(key: string, max: number, windowMs: number, now = Date.now()): number {
  let b = buckets.get(key);
  if (!b || now - b.start >= windowMs) {
    buckets.delete(key);
    b = { start: now, count: 0 };
    buckets.set(key, b);
    if (buckets.size > 20_000) for (const k of buckets.keys()) { buckets.delete(k); if (buckets.size < 15_000) break; }
  }
  b.count++;
  return b.count > max ? Math.max(1, Math.ceil((b.start + windowMs - now) / 1000)) : 0;
}

export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('cf-connecting-ip') || 'unknown';
}

export function tooMany(retryAfter: number, headers: Record<string, string>, message = 'Too many requests. Wait a minute and try again.'): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 429, headers: { ...headers, 'Content-Type': 'application/json', 'Retry-After': String(retryAfter) },
  });
}

export const MINUTE = 60_000;
export const HOUR = 3_600_000;
