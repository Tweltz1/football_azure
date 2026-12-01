// Read-only: are the Talk Shops Stripe webhooks for the key in use healthy? Lists each endpoint's host, status and
// events, and counts recent events Stripe still could not deliver (pending_webhooks > 0). Env: STRIPE_SECRET_KEY.
const KEY = process.env.STRIPE_SECRET_KEY || '';
async function call(path) {
  const res = await fetch('https://api.stripe.com/v1/' + path, { headers: { Authorization: 'Bearer ' + KEY } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path.split('?')[0]}: ${res.status} ${data?.error?.code || data?.error?.type || ''}`.trim());
  return data;
}
(async () => {
  if (!KEY) { console.log('FAIL the Stripe key is not set.'); process.exit(1); }
  console.log(`Mode: ${/_live_/.test(KEY) ? 'live' : 'test'}`);
  const eps = (await call('webhook_endpoints?limit=100')).data || [];
  console.log(`Webhook endpoints: ${eps.length}`);
  for (const w of eps) {
    let where = '?'; try { const u = new URL(w.url); where = u.hostname.split('.')[0] + u.pathname; } catch (e) {}
    console.log(`- ${where} status=${w.status} livemode=${w.livemode} made=${new Date(w.created * 1000).toISOString().slice(0, 10)} events=${(w.enabled_events || []).join(',')}`);
  }
  const since = Math.floor(Date.now() / 1000) - 30 * 86400;
  let all = [], after = '';
  for (let i = 0; i < 10; i++) {
    const page = await call(`events?limit=100&created[gte]=${since}${after ? '&starting_after=' + after : ''}`);
    all = all.concat(page.data || []);
    if (!page.has_more) break;
    after = page.data[page.data.length - 1].id;
  }
  const watched = new Set(eps.flatMap((w) => w.enabled_events || []));
  const mine = all.filter((e) => watched.has('*') || watched.has(e.type));
  const stuck = mine.filter((e) => e.pending_webhooks > 0);
  console.log(`Events in last 30 days: ${all.length}, ones the webhook listens to: ${mine.length}, still undelivered: ${stuck.length}`);
  const types = {}; for (const e of mine) types[e.type] = (types[e.type] || 0) + 1;
  console.log('Listened-to event types:', JSON.stringify(types));
  for (const e of stuck.slice(0, 10)) console.log(`  undelivered: ${e.type} at ${new Date(e.created * 1000).toISOString().slice(0, 16)}Z pending=${e.pending_webhooks}`);
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
