// Runs the champion gear shop with Stripe and Printful faked: npx esbuild bundles the site worker the way the deploy does.
//   node scripts/gear-test.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gear-')), 'worker.mjs');
execFileSync('npx', ['--yes', 'esbuild@0.24.0', 'weltzcraft-site/_worker.js', '--bundle', '--format=esm', '--outfile=' + out, '--log-level=warning'], { stdio: 'inherit' });
const worker = (await import(out)).default;

const calls = [];
let risk = 'normal', orderExists = false;
globalThis.fetch = async (u, o = {}) => {
  const url = String(u.url || u); calls.push({ url, method: o.method || 'GET', body: o.body });
  const ok = (b, status = 200) => new Response(JSON.stringify(b), { status });
  if (url.endsWith('/checkout/sessions')) return ok({ url: 'https://checkout.stripe.com/x' });
  if (url.includes('/payment_intents/')) return ok({ latest_charge: { outcome: { risk_level: risk } } });
  if (url.includes('api.printful.com/orders/@')) return orderExists ? ok({ result: {} }) : ok({}, 404);
  return ok({ result: {} });
};
const env = { STRIPE_SECRET_KEY: 'x', STRIPE_MERCH_WEBHOOK_SECRET: 'sec', PRINTFUL_API_TOKEN: 'p', RESEND_API_KEY: 'r', ASSETS: { fetch: async (r) => { const f = 'weltzcraft-site' + new URL(r.url).pathname; return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); } } };
let ip = 0;
const req = (p, o = {}) => worker.fetch(new Request('https://weltzcraft.com' + p, { ...o, headers: { 'CF-Connecting-IP': '10.0.0.' + ip++, ...o.headers } }), env, { waitUntil() {} });
const post = (p, body) => req(p, { method: 'POST', body: JSON.stringify(body) });
const base = { design: 'champ', good: 'tee', color: 'black', size: '2XL', qty: 2, year: String(new Date().getUTCFullYear()), name: "Ávila's Army, #1", league: 'Dads & Sons' };

// Refused before anything reaches Stripe
for (const bad of [{ name: '' }, { name: 'Da Bears' }, { name: 'Patrick Mahomes' }, { name: 'fuuuck' }, { league: 'NFL' }, { name: 'x'.repeat(29) }, { size: '9XL' }, { size: 'constructor' }, { color: 'pink' }, { good: '__proto__' }, { design: 'toString' }, { year: '1999' }, { name: '🏆🏆' }]) {
  const r = await post('/api/gear/checkout', { ...base, ...bad });
  assert.equal(r.status, 400, JSON.stringify(bad)); assert.ok((await r.json()).error);
}
assert.equal(calls.length, 0);
assert.equal((await req('/api/gear/art/zzz.svg')).status, 400);
assert.equal((await req('/api/gear/checkout', { method: 'POST', body: JSON.stringify(base), headers: { Origin: 'https://evil.example' } })).status, 403);

// A good order: price from our file, not the browser
let r = await post('/api/gear/checkout', { ...base, price: 1 });
assert.equal(r.status, 200);
const form = Object.fromEntries(new URLSearchParams(calls[0].body));
assert.equal(form['line_items[0][price_data][unit_amount]'], '3000');
assert.equal(form['line_items[0][quantity]'], '2');
assert.equal(form['shipping_options[0][shipping_rate_data][fixed_amount][amount]'], '749');
const meta = Object.fromEntries(Object.entries(form).filter(([k]) => k.startsWith('metadata[')).map(([k, v]) => [k.slice(9, -1), v]));
assert.ok(Object.values(meta).every((v) => v.length <= 500));
assert.ok(!meta.slug.includes(','));

// Stripe says it's paid
const paid = async (m, id = 'cs_1') => {
  const raw = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id, mode: 'payment', payment_status: 'paid', payment_intent: 'pi_1', metadata: m, amount_total: 6749, customer_details: { email: 'a@b.co', name: 'Pat Doe' }, shipping_details: { name: 'Pat Doe', address: { line1: '1 Main', city: 'Eau Claire', state: 'WI', postal_code: '54701', country: 'US' } } } } });
  const t = Math.floor(Date.now() / 1000), v1 = crypto.createHmac('sha256', 'sec').update(t + '.' + raw).digest('hex');
  calls.length = 0;
  return req('/api/merch/stripe-webhook', { method: 'POST', body: raw, headers: { 'Stripe-Signature': `t=${t},v1=${v1}` } });
};
const orders = () => calls.filter((c) => c.method === 'POST' && c.url.startsWith('https://api.printful.com/orders'));
assert.equal((await paid(meta)).status, 200);
assert.equal(orders().length, 1); assert.ok(orders()[0].url.endsWith('confirm=true'));
const item = JSON.parse(orders()[0].body).items[0];
assert.equal(item.variant_id, 4020); assert.equal(item.quantity, 2); assert.equal(item.retail_price, '30.00');
const art = await req(new URL(item.files[0].url).pathname);
assert.equal(art.status, 200); assert.equal(art.headers.get('Content-Type'), 'application/pdf');
const pdf = await art.text(); assert.match(pdf, /^%PDF-1\.4/); assert.ok(!/NaN|undefined/.test(pdf)); assert.equal(pdf.length, new TextEncoder().encode(pdf).length);
// The picture on the page is the same drawing
const pic = await req(new URL(item.files[0].url).pathname.replace('.pdf', '.svg')); assert.equal(pic.headers.get('Content-Type'), 'image/svg+xml');
const svg = await pic.text(); assert.match(svg, /^<svg .*width="1800" height="2400"/); assert.ok(!/NaN|undefined|<text/.test(svg));
const mails = calls.filter((c) => c.url.includes('resend')).map((c) => JSON.parse(c.body));
assert.equal(mails.length, 2); console.log(mails.map((m) => m.subject + '\n' + m.text).join('\n-----\n'));
// Stripe retries never order twice; a risky card is only a draft
orderExists = true; await paid(meta); assert.equal(orders().length, 0); orderExists = false;
risk = 'highest'; await paid(meta, 'cs_2'); assert.equal(orders().length, 1); assert.ok(!orders()[0].url.includes('confirm')); risk = 'normal';
// A damaged code never reaches Printful, and sales@ hears about it
await paid({ ...meta, gear: 'broken' }, 'cs_3'); assert.equal(orders().length, 0); assert.match(calls.find((c) => c.url.includes('resend')).body, /needs a hand/);

// Playoff wording is the default, League Champion is the choice, and a code that doesn't say gets the default
const artOf = async (a) => (await req('/api/gear/art/' + Buffer.from(JSON.stringify(a)).toString('base64url') + '.svg')).text();
const code = ['champ', 'tee', 'black', '2027', 'Tyler', 'Dads'];
const [po, re, old] = await Promise.all([artOf([...code, 'playoff']), artOf([...code, 'regular']), artOf(code)]);
assert.equal(po, old); assert.notEqual(re, old);
assert.equal(JSON.parse(Buffer.from(meta.gear, 'base64url'))[6], 'playoff'); assert.match(meta.slug, /^Playoff league Champion Tee/);

// The other looks: drawn front and back, sent to Printful as two files, and priced for both sides
const { LOOKS } = await import('../weltzcraft-site/gear-looks.mjs');
const shop = JSON.parse(fs.readFileSync('weltzcraft-site/gear.json'));
assert.deepEqual([...shop.twoSided].sort(), Object.keys(LOOKS).filter((l) => LOOKS[l].back).sort());
const long = { name: 'ŁÁŻŻŻŻŻŻŻŻŻŻŻŻ ŻŻŻŻŻŻŻŻŻŻŻŻŻ', league: 'Ż'.repeat(32), scores: ['142.6', '118.35', '', '156'], number: '07' };
for (const look of Object.keys(LOOKS)) for (const design of ['champ', 'last']) for (const [good, color] of [['tee', 'natural'], ['hoodie', 'navy']]) for (const words of [{}, long]) {
  calls.length = 0; const two = Boolean(LOOKS[look].back);
  const c = await post('/api/gear/checkout', { ...base, size: 'M', qty: 1, scores: ['1'], number: '12', design, good, color, look, ...words });
  assert.equal(c.status, 200, look + JSON.stringify(words));
  const f = Object.fromEntries(new URLSearchParams(calls[0].body)), code = f['metadata[gear]'];
  assert.equal(f['line_items[0][price_data][unit_amount]'], String((shop.goods[good].price + (two ? 6 : 0)) * 100));
  assert.ok(Object.entries(f).every(([k, v]) => !k.startsWith('metadata') || v.length <= 500)); assert.ok(!f['metadata[slug]'].includes(','));
  assert.ok(fs.existsSync('weltzcraft-site' + new URL(f['line_items[0][price_data][product_data][images][0]']).pathname), 'checkout photo for ' + look);
  await paid({ shop: f['metadata[shop]'], slug: f['metadata[slug]'], gear: code, gear_size: 'M', gear_qty: '1' }, 'cs_' + look);
  const it = JSON.parse(orders()[0].body).items[0];
  assert.deepEqual(it.files.map((x) => x.type), two ? ['default', 'back'] : ['default']);
  for (const x of it.files) {
    const p = new URL(x.url).pathname, side = x.type === 'back' ? shop.goods[good].back : shop.goods[good].area;
    const [a, b] = await Promise.all([req(p), req(p.replace('.pdf', '.svg'))]);
    assert.equal(a.status, 200); assert.ok(!/NaN|undefined/.test(await a.text()));
    const nums = [...(await b.text()).matchAll(/ d="([^"]+)"/g)].flatMap((d) => d[1].match(/-?[\d.]+/g).map(Number));
    assert.ok(nums.every((n, i) => n >= 0 && n <= (i % 2 ? side.h : side.w)), `${look} ${design} ${x.type} stays in the print area`);
  }
}
for (const bad of [{ look: 'toString' }, { look: 'tour', scores: ['nfl'] }, { look: 'tour', scores: ['1e9'] }, { look: 'jersey' }, { look: 'jersey', number: '123' }]) assert.equal((await post('/api/gear/checkout', { ...base, ...bad })).status, 400, JSON.stringify(bad));
assert.equal((await req('/api/gear/art/' + meta.gear + '.back.svg')).status, 404);

// The ordinary merch shop still works the same
const cat = JSON.parse(fs.readFileSync('weltzcraft-site/merch-catalog.json')); const slug = Object.keys(cat.items).find((k) => k.startsWith('mug'));
calls.length = 0; r = await post('/api/merch/checkout', { items: [{ slug, qty: 1 }] }); assert.equal(r.status, 200);
const mf = Object.fromEntries(new URLSearchParams(calls[0].body)); assert.equal(mf['metadata[slug]'], slug + ' x1'); assert.equal(mf['metadata[shop]'], 'weltzcraft-merch'); assert.match(mf['metadata[items]'], /^\d+x1$/);
await paid({ shop: 'weltzcraft-merch', slug: slug + ' x1', items: mf['metadata[items]'] }, 'cs_4'); assert.ok(JSON.parse(orders()[0].body).items[0].sync_variant_id > 0);
console.log('\nall good');
