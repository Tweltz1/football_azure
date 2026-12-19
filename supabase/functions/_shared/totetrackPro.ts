// ToteTrack Pro on the server. ToteTrack buys Pro with StoreKit on the phone; the phone then sends the
// Apple-signed transactions here so the database knows who has Pro and until when. Household sharing
// (totetrack-app/tools/setup_supabase.py) uses that: a household is covered only while its owner's Pro
// is active, and only someone with Pro can make an invite code.
//
//   POST totetrack/pro            { transactions: [jws, ...] }  signed in; saves the person's Pro
//   POST totetrack/apple-notify   { signedPayload }             App Store Server Notifications V2 (renewals,
//                                                                expiries, refunds), no sign-in: Apple signs it

import type { Res } from './handlers.ts';

export const TOTETRACK_BUNDLE_ID = 'com.tweltz1.totetrack';
export const TOTETRACK_PRO_IDS = ['com.tweltz1.totetrack.pro.monthly', 'com.tweltz1.totetrack.pro.yearly'];

export interface TotetrackPro {
  originalTransactionId: string;
  userId: string;
  productId: string;
  expiresAt: string;
  environment: string;
  updatedAt: string;
}

export interface TotetrackProDeps {
  /** Checks Apple's signature and returns the payload; throws when it isn't Apple's. */
  verify: ((jws: string) => Promise<Record<string, unknown>>) | null;
  /** 'taken' when this Apple subscription already belongs to another ToteTrack account. */
  save: (p: TotetrackPro) => Promise<'ok' | 'taken'>;
  /** Updates the end date of a subscription already saved; does nothing for one never seen. */
  update: (originalTransactionId: string, expiresAt: string, updatedAt: string) => Promise<void>;
  /** The latest end date of this person's Pro, or null. */
  until: (userId: string) => Promise<string | null>;
  now: () => Date;
}

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN);

export async function totetrackProRoute(userId: string | null, deps: TotetrackProDeps, method: string, parts: string[], body: unknown): Promise<Res | null> {
  if (parts[0] !== 'totetrack') return null;
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const nowIso = deps.now().toISOString();

  if (parts[1] === 'apple-notify' && parts.length === 2 && method === 'POST') {
    if (!deps.verify || typeof b.signedPayload !== 'string') return { status: 400, body: 'Nothing to read.' };
    let n: Record<string, unknown>;
    let t: Record<string, unknown>;
    try {
      n = await deps.verify(b.signedPayload);
      const data = (n.data ?? {}) as Record<string, unknown>;
      if (data.bundleId !== TOTETRACK_BUNDLE_ID) return { status: 200, body: { ok: true, skipped: 'other app' } };
      if (typeof data.signedTransactionInfo !== 'string') return { status: 200, body: { ok: true, skipped: 'no transaction' } };
      t = await deps.verify(data.signedTransactionInfo);
    } catch {
      return { status: 400, body: 'Not signed by Apple.' };
    }
    if (t.bundleId !== TOTETRACK_BUNDLE_ID || !TOTETRACK_PRO_IDS.includes(String(t.productId ?? ''))) return { status: 200, body: { ok: true, skipped: 'other product' } };
    const original = String(t.originalTransactionId ?? t.transactionId ?? '');
    const expires = num(t.expiresDate);
    if (!original || !Number.isFinite(expires)) return { status: 200, body: { ok: true, skipped: 'no end date' } };
    // A refund or revoke ends Pro now.
    const end = t.revocationDate ? Math.min(expires, num(t.revocationDate) || Date.now()) : expires;
    await deps.update(original, new Date(end).toISOString(), nowIso);
    return { status: 200, body: { ok: true } };
  }

  if (parts[1] !== 'pro' || parts.length !== 2) return null;
  if (!userId) return { status: 401, body: 'Sign in first.' };
  if (method === 'GET') {
    const until = await deps.until(userId);
    return { status: 200, body: { pro: !!until && Date.parse(until) > deps.now().getTime(), until } };
  }
  if (method !== 'POST') return { status: 405, body: 'Not allowed.' };
  const list = Array.isArray(b.transactions) ? b.transactions.filter((x): x is string => typeof x === 'string').slice(0, 10) : [];
  if (!list.length) return { status: 400, body: 'Nothing to check.' };
  if (!deps.verify) return { status: 503, body: 'Purchases can\'t be checked right now. Try again later.' };
  let otherAccount = false;
  for (const jws of list) {
    let t: Record<string, unknown>;
    try {
      t = await deps.verify(jws);
    } catch {
      continue;
    }
    const productId = String(t.productId ?? '');
    if (t.bundleId !== TOTETRACK_BUNDLE_ID || t.revocationDate || !TOTETRACK_PRO_IDS.includes(productId)) continue;
    const expires = num(t.expiresDate);
    if (!Number.isFinite(expires)) continue;
    const saved = await deps.save({
      originalTransactionId: String(t.originalTransactionId ?? t.transactionId), userId, productId,
      expiresAt: new Date(expires).toISOString(), environment: String(t.environment ?? 'Production'), updatedAt: nowIso,
    });
    if (saved === 'taken') otherAccount = true;
  }
  const until = await deps.until(userId);
  const pro = !!until && Date.parse(until) > deps.now().getTime();
  return {
    status: 200,
    body: { pro, until, ...(otherAccount && !pro ? { note: 'This Pro subscription is already used by another ToteTrack account. Sign in with that account to share totes.' } : {}) },
  };
}
