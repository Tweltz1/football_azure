// Creates or updates an app's one-time purchases from store-listings/<bundle>/packs.json: name, text, US price, type
// (kept forever unless it says CONSUMABLE), its own picture if it has one (Apple works out the others), countries (all but mainland China) and the picture App Review needs.
// Never submits anything. Safe to run again: it only fills in what is missing or different.
// Env: BUNDLES (comma separated), KEY_ID, ISSUER_ID, KEY_P8.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { api, step } = require('./asc');

const one = (type, id) => ({ data: { type, id } });
const send = (method, url, data, included) => api(url, { method, body: { data, included } });
const maybe = (p) => api(p).catch((e) => { if (e.status === 404) return null; throw e; });
async function all(p) { const out = []; for (let next = p; next;) { const r = await api(next); out.push(...r.data); next = r.links?.next; } return out; }

async function pack(app, bundle, p, picture) {
  const productId = p.id;
  if (p.name.length > 30 || p.text.length > 45) throw new Error(`${productId}: name ${p.name.length}/30, text ${p.text.length}/45`);
  const old = (await all(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`)).find((x) => x.attributes.productId === productId);
  const iap = old || (await send('POST', '/v2/inAppPurchases', {
    type: 'inAppPurchases',
    attributes: { name: p.name, productId, inAppPurchaseType: p.type || 'NON_CONSUMABLE', reviewNote: p.note },
    relationships: { app: one('apps', app.id) },
  })).data;
  const rel = { inAppPurchaseV2: one('inAppPurchases', iap.id) };

  await step(`${p.id}: text`, async () => {
    const now = (await api(`/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
    const attributes = { name: p.name, description: p.text };
    if (!now) await send('POST', '/v1/inAppPurchaseLocalizations', { type: 'inAppPurchaseLocalizations', attributes: { ...attributes, locale: 'en-US' }, relationships: rel });
    else if (now.attributes.name !== p.name || now.attributes.description !== p.text) await send('PATCH', `/v1/inAppPurchaseLocalizations/${now.id}`, { type: 'inAppPurchaseLocalizations', id: now.id, attributes });
  });
  await step(`${p.id}: price`, async () => {
    const plan = await maybe(`/v2/inAppPurchases/${iap.id}/iapPriceSchedule?include=manualPrices`);
    if ((plan?.included || []).some((x) => x.type === 'inAppPurchasePrices')) return 'already set';
    const point = (await all(`/v2/inAppPurchases/${iap.id}/pricePoints?filter[territory]=USA&limit=200`)).find((x) => x.attributes.customerPrice === p.price);
    if (!point) throw new Error(`Apple has no ${p.price} price`);
    await send('POST', '/v1/inAppPurchasePriceSchedules', {
      type: 'inAppPurchasePriceSchedules',
      relationships: { inAppPurchase: one('inAppPurchases', iap.id), baseTerritory: one('territories', 'USA'), manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p1}' }] } },
    }, [{ type: 'inAppPurchasePrices', id: '${p1}', attributes: { startDate: null }, relationships: { inAppPurchaseV2: one('inAppPurchases', iap.id), inAppPurchasePricePoint: one('inAppPurchasePricePoints', point.id) } }]);
    return `$${p.price}`;
  });
  await step(`${p.id}: countries`, async () => {
    if (await maybe(`/v2/inAppPurchases/${iap.id}/inAppPurchaseAvailability`)) return 'already set';
    const lands = (await all('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');
    await send('POST', '/v1/inAppPurchaseAvailabilities', {
      type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true },
      relationships: { inAppPurchase: one('inAppPurchases', iap.id), availableTerritories: { data: lands.map((t) => ({ type: 'territories', id: t.id })) } },
    });
    return `${lands.length}`;
  });
  await step(`${p.id}: picture for App Review`, async () => {
    if ((await maybe(`/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`))?.data) return 'already there';
    const bytes = fs.readFileSync(picture);
    const made = (await send('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName: 'packs.jpg', fileSize: bytes.length }, relationships: rel })).data;
    for (const op of made.attributes.uploadOperations || []) {
      const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
      const res = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
      if (!res.ok) throw new Error(`upload answered ${res.status}`);
    }
    await send('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${made.id}`, { type: 'inAppPurchaseAppStoreReviewScreenshots', id: made.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(bytes).digest('hex') } });
  });
}

(async () => {
  for (const bundle of process.env.BUNDLES.split(',').map((b) => b.trim())) {
    const dir = path.join(__dirname, '../../store-listings', bundle);
    const app = (await api(`/v1/apps?filter[bundleId]=${bundle}`)).data.find((x) => x.attributes.bundleId === bundle);
    console.log(`\n== ${app.attributes.name}`);
    // The first three were made with a working name in their IDs. Remove them while they have never been submitted.
    for (const x of await all(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`)) {
      if (/^com\.weltzcraft\.burple/.test(x.attributes.productId) && ['MISSING_METADATA', 'READY_TO_SUBMIT'].includes(x.attributes.state)) await step(`remove ${x.attributes.productId}`, () => api(`/v2/inAppPurchases/${x.id}`, { method: 'DELETE' }).then(() => ''));
    }
    for (const p of JSON.parse(fs.readFileSync(path.join(dir, 'packs.json'), 'utf8'))) await step(p.id, () => pack(app, bundle, p, path.join(dir, p.picture || 'packs.jpg')).then(() => ''));
    // notify.txt: the API route Apple tells about refunds. Only filled in when empty; never replaces another address.
    const notify = path.join(dir, 'notify.txt');
    if (fs.existsSync(notify)) {
      await step('refund notices', async () => {
        const url = `https://${process.env.SUPABASE_PROJECT_ID || 'nkwedlskhnojseeroezm'}.supabase.co/functions/v1/api/${fs.readFileSync(notify, 'utf8').trim()}`;
        const now = (await api(`/v1/apps/${app.id}?fields[apps]=subscriptionStatusUrl,subscriptionStatusUrlForSandbox`)).data.attributes;
        const attributes = {};
        for (const [key, ver] of [['subscriptionStatusUrl', 'subscriptionStatusUrlVersion'], ['subscriptionStatusUrlForSandbox', 'subscriptionStatusUrlVersionForSandbox']]) if (!now[key]) { attributes[key] = url; attributes[ver] = 'V2'; }
        if (!Object.keys(attributes).length) return now.subscriptionStatusUrl === url ? 'already set' : 'left as it is (another address)';
        await send('PATCH', `/v1/apps/${app.id}`, { type: 'apps', id: app.id, attributes });
        return 'set';
      });
    }
    await new Promise((r) => setTimeout(r, 15000)); // Apple takes a moment to work out each purchase's state
    for (const x of await all(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`)) console.log(`CHECK ${x.attributes.productId}: ${x.attributes.state}`);
  }
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
