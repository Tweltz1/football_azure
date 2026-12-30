// Curbsy Plus introductory offer: $2.99 for the first month (pay as you go, 1 period), then the normal
// $4.99/month. New subscribers only (Apple's own intro-offer eligibility). One offer per territory, priced
// at the App Store's equalized match of US $2.99. Safe to run again: territories that already have an
// offer are skipped. Prints counts only.
const { api, step } = require('./asc');

const BUNDLE = 'com.hoodleague.junk';
const PRODUCT = 'com.hoodleague.junk.plus.monthly';
const INTRO_US = '2.99';
const one = (type, id) => ({ data: { type, id } });

async function all(path) {
  const out = [];
  const included = [];
  let next = path;
  while (next) {
    const r = await api(next);
    out.push(...r.data);
    included.push(...(r.included || []));
    next = r.links?.next || null;
  }
  return { data: out, included };
}

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  if (!app) throw new Error('Curbsy app not found');
  const groups = (await api(`/v1/apps/${app.id}/subscriptionGroups?limit=50`)).data;
  let sub = null;
  for (const g of groups) {
    const subs = (await api(`/v1/subscriptionGroups/${g.id}/subscriptions?limit=50`)).data;
    sub = subs.find((s) => s.attributes.productId === PRODUCT) || sub;
  }
  if (!sub) throw new Error('Curbsy Plus subscription not found');
  console.log(`Plus state: ${sub.attributes.state}`);

  // Territories the subscription is priced in.
  const priced = new Set();
  for (const p of (await all(`/v1/subscriptions/${sub.id}/prices?include=territory&limit=200`)).data) {
    const land = p.relationships?.territory?.data?.id;
    if (land) priced.add(land);
  }
  console.log(`Plus priced in ${priced.size} territories`);

  const existing = await all(`/v1/subscriptions/${sub.id}/introductoryOffers?include=territory,subscriptionPricePoint&limit=200`);
  const have = new Set(existing.data.map((o) => o.relationships?.territory?.data?.id).filter(Boolean));
  console.log(`Intro offers already there: ${have.size}`);
  const usOffer = existing.data.find((o) => o.relationships?.territory?.data?.id === 'USA');
  if (usOffer) {
    const pp = existing.included.find((i) => i.type === 'subscriptionPricePoints' && i.id === usOffer.relationships?.subscriptionPricePoint?.data?.id);
    console.log(`US offer: ${usOffer.attributes.offerMode} ${usOffer.attributes.duration} x${usOffer.attributes.numberOfPeriods} at ${pp ? pp.attributes.customerPrice : '?'} from ${usOffer.attributes.startDate || 'now'} to ${usOffer.attributes.endDate || 'no end'}`);
  }
  if (process.env.LOOK_ONLY) return;

  const us = (await all(`/v1/subscriptions/${sub.id}/pricePoints?filter[territory]=USA&limit=200`)).data.find((p) => p.attributes.customerPrice === INTRO_US);
  if (!us) throw new Error(`no US ${INTRO_US} price point`);
  const points = [{ land: 'USA', id: us.id }];
  for (const p of (await all(`/v1/subscriptionPricePoints/${us.id}/equalizations?include=territory&limit=200`)).data) {
    const land = p.relationships?.territory?.data?.id;
    if (land) points.push({ land, id: p.id });
  }

  await step('Intro offers', async () => {
    let made = 0, failed = 0, skipped = 0;
    const errors = new Map();
    for (const p of points) {
      if (have.has(p.land)) { skipped += 1; continue; }
      if (!priced.has(p.land)) continue;
      try {
        await api('/v1/subscriptionIntroductoryOffers', { method: 'POST', body: { data: {
          type: 'subscriptionIntroductoryOffers',
          attributes: { duration: 'ONE_MONTH', offerMode: 'PAY_AS_YOU_GO', numberOfPeriods: 1 },
          relationships: { subscription: one('subscriptions', sub.id), territory: one('territories', p.land), subscriptionPricePoint: one('subscriptionPricePoints', p.id) },
        } } });
        made += 1;
      } catch (error) {
        failed += 1;
        const key = error.message.replace(/[A-Z]{3}\b/g, '').slice(0, 200);
        if (!errors.has(key)) errors.set(key, p.land);
      }
    }
    for (const [msg, land] of errors) console.log(`  error (first in ${land}): ${msg}`);
    if (failed) throw new Error(`${made} made, ${failed} failed, ${skipped} already there`);
    return `${made} made, ${skipped} already there`;
  });

  const after = await all(`/v1/subscriptions/${sub.id}/introductoryOffers?include=territory&limit=200`);
  console.log(`Intro offers now: ${after.data.length} of ${priced.size} priced territories`);
})().catch((error) => { console.log(`FAIL ${error.message}`); process.exit(1); });
