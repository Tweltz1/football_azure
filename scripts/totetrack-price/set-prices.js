// Changes ToteTrack Pro prices for NEW subscribers (Tyler, 2026-12-19): monthly stays $1.99 (Tyler changed his mind), yearly
// $14.99 -> $19.99, matched in every country by Apple's equalized price points. Existing subscribers keep
// their price (preserveCurrentPrice). Safe to re-run: a plan already at its new US price is skipped.
// Env: KEY_ID, ISSUER_ID, KEY_P8 (same App Store Connect key as the TestFlight upload). Prints no secrets.
const crypto = require('crypto');

const API = 'https://api.appstoreconnect.apple.com';
const PLANS = [

  { id: 'com.tweltz1.totetrack.pro.yearly', price: '19.99' },
];

function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' });
  const body = b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: process.env.KEY_P8, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}
async function api(path, init = {}) {
  const res = await fetch(path.startsWith('http') ? path : `${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method || 'GET'} ${path.replace(API, '').split('?')[0]}: ${res.status} ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}
async function all(path) {
  const out = { data: [], included: [] };
  let next = path;
  while (next) { const r = await api(next); out.data.push(...r.data); out.included.push(...(r.included || [])); next = r.links?.next || null; }
  return out;
}
const one = (type, id) => ({ data: { type, id } });
// An approved subscription can't get a new initial price, only a change from a date at least 2 days out (UTC).
const START = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);

/** The US price in effect now (latest start date not in the future) and any scheduled ones. */
async function usPrice(subId) {
  const r = await all(`/v1/subscriptions/${subId}/prices?filter[territory]=USA&include=subscriptionPricePoint&limit=200`);
  const today = new Date().toISOString().slice(0, 10);
  const points = new Map(r.included.filter((x) => x.type === 'subscriptionPricePoints').map((x) => [x.id, x.attributes.customerPrice]));
  const live = r.data.filter((p) => !p.attributes.startDate || p.attributes.startDate <= today)
    .sort((a, b) => String(a.attributes.startDate || '').localeCompare(String(b.attributes.startDate || '')));
  const pending = r.data.filter((p) => p.attributes.startDate && p.attributes.startDate > today);
  const at = (p) => points.get(p?.relationships?.subscriptionPricePoint?.data?.id);
  return { now: at(live[live.length - 1]), pending: pending.map(at) };
}

(async () => {
  let fails = 0;
  const app = (await api('/v1/apps?filter[bundleId]=com.tweltz1.totetrack')).data[0];
  if (!app) throw new Error('ToteTrack not found');
  const groups = (await api(`/v1/apps/${app.id}/subscriptionGroups?limit=50`)).data;
  const subs = [];
  for (const g of groups) subs.push(...(await api(`/v1/subscriptionGroups/${g.id}/subscriptions?limit=50`)).data);
  for (const plan of PLANS) {
    const sub = subs.find((s) => s.attributes.productId === plan.id);
    if (!sub) { console.log(`FAIL ${plan.id}: not found`); fails++; continue; }
    const before = await usPrice(sub.id);
    console.log(`${plan.id}: US price now $${before.now}${before.pending.length ? `, scheduled $${before.pending.join(', $')}` : ''}`);
    if (before.now === plan.price || before.pending.includes(plan.price)) { console.log(`OK   ${plan.id}: already $${plan.price}`); continue; }
    const us = (await all(`/v1/subscriptions/${sub.id}/pricePoints?filter[territory]=USA&limit=200`)).data.find((p) => p.attributes.customerPrice === plan.price);
    if (!us) { console.log(`FAIL ${plan.id}: Apple has no $${plan.price} price point`); fails++; continue; }
    const points = [{ land: 'USA', id: us.id }];
    const eq = await all(`/v1/subscriptionPricePoints/${us.id}/equalizations?include=territory&limit=200`);
    for (const p of eq.data) points.push({ land: p.relationships?.territory?.data?.id, id: p.id });
    let made = 0, failed = 0, firstError = '';
    for (const p of points) {
      if (!p.land) continue;
      try {
        await api('/v1/subscriptionPrices', { method: 'POST', body: { data: { type: 'subscriptionPrices', attributes: { preserveCurrentPrice: true, startDate: START }, relationships: { subscription: one('subscriptions', sub.id), subscriptionPricePoint: one('subscriptionPricePoints', p.id), territory: one('territories', p.land) } } } });
        made++;
      } catch (e) { failed++; firstError = firstError || e.message; }
    }
    const after = await usPrice(sub.id);
    console.log(`${failed ? 'FAIL' : 'OK  '} ${plan.id}: ${made} countries set, ${failed} failed${firstError ? ` (${firstError})` : ''}; US now $${after.now}${after.pending.length ? `, scheduled $${after.pending.join(', $')}` : ''}`);
    if (failed) fails++;
  }
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
