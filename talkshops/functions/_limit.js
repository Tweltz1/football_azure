// Per-visitor request limits for the talkshops.app proxies (shop-api, account-api), kept in this worker's
// memory: each running copy counts on its own, so these are "about this many". Cloudflare knows the visitor's
// real address here (the Supabase function behind only sees Cloudflare's), so this is where per-address limits live.
const buckets = new Map();

const RULES = {
  // Shop board, customer pages, booking pages.
  shop: { all: 300, writes: 60 },
  // Sign-in, sign-up, password reset, token refresh (Supabase Auth has its own limits behind this).
  account: { all: 60, writes: 20 },
};

function take(key, max, windowMs, now) {
  let b = buckets.get(key);
  if (!b || now - b.start >= windowMs) {
    buckets.delete(key);
    b = { start: now, count: 0 };
    buckets.set(key, b);
    if (buckets.size > 20000) for (const k of buckets.keys()) { buckets.delete(k); if (buckets.size < 15000) break; }
  }
  b.count++;
  return b.count > max ? Math.max(1, Math.ceil((b.start + windowMs - now) / 1000)) : 0;
}

/** Returns a 429 Response when this visitor is over the limit, else null. */
export function limit(kind, request) {
  if (request.method === "OPTIONS") return null;
  const rule = RULES[kind];
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  let wait = take(kind + ":" + ip, rule.all, 60000, now);
  if (!wait && request.method !== "GET" && request.method !== "HEAD") wait = take(kind + "w:" + ip, rule.writes, 60000, now);
  if (!wait) return null;
  return new Response("Too many requests. Wait a minute and try again.", {
    status: 429, headers: { "Retry-After": String(wait), "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}
