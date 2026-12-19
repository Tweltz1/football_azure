// ToteTrack Pro on the server: `node --test supabase/tests/totetrackPro.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { totetrackProRoute, type TotetrackPro, type TotetrackProDeps } from '../functions/_shared/totetrackPro.ts';

const NOW = new Date('2026-12-19T12:00:00Z');
const DAY = 86_400_000;
const tx = (o: Record<string, unknown>) => JSON.stringify({ bundleId: 'com.tweltz1.totetrack', productId: 'com.tweltz1.totetrack.pro.yearly', originalTransactionId: 'T1', expiresDate: NOW.getTime() + 30 * DAY, ...o });

function fake() {
  const rows = new Map<string, TotetrackPro>();
  const deps: TotetrackProDeps = {
    verify: async (jws) => { if (jws.startsWith('bad')) throw new Error('not apple'); return JSON.parse(jws); },
    save: async (p) => { const prev = rows.get(p.originalTransactionId); if (prev && prev.userId !== p.userId) return 'taken'; rows.set(p.originalTransactionId, p); return 'ok'; },
    update: async (o, e) => { const r = rows.get(o); if (r) r.expiresAt = e; },
    until: async (u) => [...rows.values()].filter((r) => r.userId === u).map((r) => r.expiresAt).sort().pop() ?? null,
    now: () => NOW,
  };
  return { rows, deps };
}

test('a signed Pro purchase is saved for the signed-in person', async () => {
  const { rows, deps } = fake();
  const r = await totetrackProRoute('u1', deps, 'POST', ['totetrack', 'pro'], { transactions: [tx({})] });
  assert.equal(r?.status, 200);
  assert.equal((r?.body as { pro: boolean }).pro, true);
  assert.equal(rows.get('T1')?.userId, 'u1');
});

test('the same Apple subscription cannot cover a second account', async () => {
  const { deps } = fake();
  await totetrackProRoute('u1', deps, 'POST', ['totetrack', 'pro'], { transactions: [tx({})] });
  const r = await totetrackProRoute('u2', deps, 'POST', ['totetrack', 'pro'], { transactions: [tx({})] });
  const b = r?.body as { pro: boolean; note?: string };
  assert.equal(b.pro, false);
  assert.match(b.note ?? '', /another ToteTrack account/);
});

test('unsigned, other-app, other-product and refunded transactions are ignored', async () => {
  const { rows, deps } = fake();
  await totetrackProRoute('u1', deps, 'POST', ['totetrack', 'pro'], { transactions: [
    'bad', tx({ bundleId: 'com.hoodleague.junk' }), tx({ productId: 'tip' }), tx({ revocationDate: NOW.getTime() }),
  ] });
  assert.equal(rows.size, 0);
});

test('signing in is required', async () => {
  const { deps } = fake();
  assert.equal((await totetrackProRoute(null, deps, 'POST', ['totetrack', 'pro'], { transactions: [tx({})] }))?.status, 401);
});

test('an expired subscription is not Pro', async () => {
  const { deps } = fake();
  const r = await totetrackProRoute('u1', deps, 'POST', ['totetrack', 'pro'], { transactions: [tx({ expiresDate: NOW.getTime() - DAY })] });
  assert.equal((r?.body as { pro: boolean }).pro, false);
});

test('Apple renewal and refund notices move the end date of a known subscription', async () => {
  const { rows, deps } = fake();
  await totetrackProRoute('u1', deps, 'POST', ['totetrack', 'pro'], { transactions: [tx({})] });
  const later = NOW.getTime() + 400 * DAY;
  const renew = JSON.stringify({ notificationType: 'DID_RENEW', data: { bundleId: 'com.tweltz1.totetrack', signedTransactionInfo: tx({ expiresDate: later }) } });
  assert.equal((await totetrackProRoute(null, deps, 'POST', ['totetrack', 'apple-notify'], { signedPayload: renew }))?.status, 200);
  assert.equal(rows.get('T1')?.expiresAt, new Date(later).toISOString());
  const refund = JSON.stringify({ notificationType: 'REFUND', data: { bundleId: 'com.tweltz1.totetrack', signedTransactionInfo: tx({ expiresDate: later, revocationDate: NOW.getTime() }) } });
  await totetrackProRoute(null, deps, 'POST', ['totetrack', 'apple-notify'], { signedPayload: refund });
  assert.equal(rows.get('T1')?.expiresAt, NOW.toISOString());
  assert.equal((await totetrackProRoute(null, deps, 'POST', ['totetrack', 'apple-notify'], { signedPayload: 'bad' }))?.status, 400);
});

test('other paths are left to other routes', async () => {
  const { deps } = fake();
  assert.equal(await totetrackProRoute('u1', deps, 'GET', ['junk', 'plus'], {}), null);
});
