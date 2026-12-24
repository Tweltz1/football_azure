// Gets an app's App Store version ready from store-listings/<bundle>/: text, links, categories, age rating,
// review contact and notes, free price, countries (all but mainland China, which needs extra filings for
// games), screenshots, and the newest TestFlight build. Never submits anything. Ends with a list of what is
// still missing. Prints set or missing for the review contact, never the values (public logs).
// Env: BUNDLES (comma separated), SHOTS=skip to leave screenshots alone, KEY_ID, ISSUER_ID, KEY_P8, APP_REVIEW_*.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { api, step } = require('./asc');

const env = (k) => (process.env[k] || '').trim();
const contact = { contactFirstName: env('APP_REVIEW_FIRST_NAME'), contactLastName: env('APP_REVIEW_LAST_NAME'), contactPhone: env('APP_REVIEW_PHONE'), contactEmail: env('APP_REVIEW_EMAIL') };
const QUIET = {
  alcoholTobaccoOrDrugUseOrReferences: 'NONE', contests: 'NONE', gamblingSimulated: 'NONE', gunsOrOtherWeapons: 'NONE',
  medicalOrTreatmentInformation: 'NONE', profanityOrCrudeHumor: 'NONE', sexualContentGraphicAndNudity: 'NONE',
  sexualContentOrNudity: 'NONE', horrorOrFearThemes: 'NONE', matureOrSuggestiveThemes: 'NONE',
  violenceCartoonOrFantasy: 'NONE', violenceRealisticProlongedGraphicOrSadistic: 'NONE', violenceRealistic: 'NONE',
  advertising: false, gambling: false, healthOrWellnessTopics: false, lootBox: false, messagingAndChat: false,
  parentalControls: false, ageAssurance: false, socialMedia: false, unrestrictedWebAccess: false, userGeneratedContent: false,
};
const one = (type, id) => ({ data: { type, id } });
const patch = (type, id, attributes, relationships) => api(`/v1/${type}/${id}`, { method: 'PATCH', body: { data: { type, id, attributes, relationships } } });
const post = (version, type, attributes, relationships, included) => api(`/${version}/${type}`, { method: 'POST', body: { data: { type, attributes, relationships }, included } });
const maybe = (p) => api(p).catch((e) => { if (e.status === 404) return null; throw e; });
async function all(p) { const out = []; for (let next = p; next;) { const r = await api(next); out.push(...r.data); next = r.links?.next; } return out; }

async function shots(loc, dir, type) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort();
  let set = (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data.find((s) => s.attributes.screenshotDisplayType === type);
  if (set) for (const s of (await api(`/v1/appScreenshotSets/${set.id}/appScreenshots`)).data) await api(`/v1/appScreenshots/${s.id}`, { method: 'DELETE' });
  else set = (await post('v1', 'appScreenshotSets', { screenshotDisplayType: type }, { appStoreVersionLocalization: one('appStoreVersionLocalizations', loc.id) })).data;
  for (const name of files) {
    const bytes = fs.readFileSync(path.join(dir, name));
    const made = (await post('v1', 'appScreenshots', { fileName: name, fileSize: bytes.length }, { appScreenshotSet: one('appScreenshotSets', set.id) })).data;
    for (const op of made.attributes.uploadOperations || []) {
      const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
      const res = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
      if (!res.ok) throw new Error(`${name}: upload answered ${res.status}`);
    }
    await patch('appScreenshots', made.id, { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(bytes).digest('hex') });
  }
  return `${files.length} pictures`;
}

async function prepare(bundle) {
  const dir = path.join(__dirname, '../../store-listings', bundle);
  const a = JSON.parse(fs.readFileSync(path.join(dir, 'listing.json'), 'utf8'));
  if (a.subtitle.length > 30 || a.keywords.length > 100 || a.promo.length > 170) throw new Error(`${bundle}: subtitle ${a.subtitle.length}/30, keywords ${a.keywords.length}/100, promo ${a.promo.length}/170`);
  const app = (await api(`/v1/apps?filter[bundleId]=${bundle}`)).data.find((x) => x.attributes.bundleId === bundle);
  console.log(`\n== ${app.attributes.name}`);
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
  if (!v) { console.log('no version being prepared; nothing changed'); return; }
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  const info = (await api(`/v1/apps/${app.id}/appInfos`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION' || x.attributes.state === 'PREPARE_FOR_SUBMISSION');

  if (process.env.BUILD === 'newest') await step('newest build', async () => {
    const r = await api(`/v1/builds?filter[app]=${app.id}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1&include=preReleaseVersion`);
    const b = r.data[0];
    if (!b) throw new Error('no processed build');
    const number = r.included.find((x) => x.type === 'preReleaseVersions').attributes.version;
    if (v.attributes.versionString !== number) await patch('appStoreVersions', v.id, { versionString: number });
    await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: { data: { type: 'builds', id: b.id } } });
    return `${number} (${b.attributes.version})`;
  });
  await step('copyright and content rights', async () => {
    await patch('appStoreVersions', v.id, { copyright: `${new Date().getUTCFullYear()} Weltzcraft Studios` });
    await patch('apps', app.id, { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' });
  });
  await step('text and links', () => patch('appStoreVersionLocalizations', loc.id, { description: a.description, keywords: a.keywords, promotionalText: a.promo, supportUrl: a.support, marketingUrl: a.marketing }).then(() => ''));
  await step('name, subtitle and privacy link', async () => {
    const l = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((x) => x.attributes.locale === 'en-US');
    await patch('appInfoLocalizations', l.id, { name: a.name, subtitle: a.subtitle, privacyPolicyUrl: a.privacy });
  });
  await step('categories', async () => {
    const [p, s1, s2, second] = a.categories.map((c) => one('appCategories', c));
    await patch('appInfos', info.id, undefined, { primaryCategory: p, primarySubcategoryOne: s1, primarySubcategoryTwo: s2, secondaryCategory: second });
    return a.categories.join(', ');
  });
  await step('age rating', async () => {
    const d = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data;
    await patch('ageRatingDeclarations', d.id, Object.fromEntries(Object.entries({ ...QUIET, ...a.age }).filter(([k]) => k in d.attributes)));
    return `${(await api(`/v1/appInfos/${info.id}`)).data.attributes.appStoreAgeRating}`;
  });
  await step('review contact and notes', async () => {
    const ready = Object.values(contact).every(Boolean);
    const attributes = { ...(ready ? contact : {}), demoAccountRequired: false, notes: a.notes };
    const d = await maybe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`);
    if (d?.data) await patch('appStoreReviewDetails', d.data.id, attributes);
    else await post('v1', 'appStoreReviewDetails', attributes, { appStoreVersion: one('appStoreVersions', v.id) });
    return ready ? 'both set' : 'notes set, contact secrets missing';
  });
  await step('free price', async () => {
    const has = await maybe(`/v1/apps/${app.id}/appPriceSchedule?include=manualPrices`);
    if ((has?.included || []).some((x) => x.type === 'appPrices')) return 'already set';
    const free = (await all(`/v1/apps/${app.id}/appPricePoints?filter[territory]=USA&limit=200`)).find((p) => Number(p.attributes.customerPrice) === 0);
    await post('v1', 'appPriceSchedules', undefined, { app: one('apps', app.id), baseTerritory: one('territories', 'USA'), manualPrices: { data: [{ type: 'appPrices', id: '${p1}' }] } },
      [{ type: 'appPrices', id: '${p1}', attributes: { startDate: null }, relationships: { appPricePoint: one('appPricePoints', free.id) } }]);
  });
  await step('countries', async () => {
    if (await maybe(`/v1/apps/${app.id}/appAvailabilityV2`)) return 'already set';
    const lands = (await all('/v1/territories?limit=200')).map((t, i) => ({ t: t.id, id: `\${t${i}}` }));
    await post('v2', 'appAvailabilities', { availableInNewTerritories: true }, { app: one('apps', app.id), territoryAvailabilities: { data: lands.map((x) => ({ type: 'territoryAvailabilities', id: x.id })) } },
      lands.map((x) => ({ type: 'territoryAvailabilities', id: x.id, attributes: { available: x.t !== 'CHN' }, relationships: { territory: one('territories', x.t) } })));
    return `${lands.length - 1} of ${lands.length}`;
  });
  if (process.env.SHOTS !== 'skip') {
    await step('iPhone screenshots', () => shots(loc, path.join(dir, 'iphone'), 'APP_IPHONE_67'));
    await step('iPad screenshots', () => shots(loc, path.join(dir, 'ipad'), 'APP_IPAD_PRO_3GEN_129'));
  }
}

// Reads everything back from Apple, so the result doesn't depend on what the steps above reported.
async function check(bundle) {
  const app = (await api(`/v1/apps?filter[bundleId]=${bundle}`)).data.find((x) => x.attributes.bundleId === bundle);
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data[0];
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  const info = (await api(`/v1/apps/${app.id}/appInfos`)).data[0];
  const il = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US').attributes;
  const age = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
  const review = (await maybe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`))?.data?.attributes || {};
  const build = (await maybe(`/v1/appStoreVersions/${v.id}/build`))?.data;
  const pics = {};
  for (const s of (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data) {
    pics[s.attributes.screenshotDisplayType] = (await api(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).data.map((x) => x.attributes.assetDeliveryState?.state).join(' ');
  }
  const L = loc.attributes;
  const missing = Object.entries({ build, copyright: v.attributes.copyright, description: L.description, keywords: L.keywords, support: L.supportUrl, subtitle: il.subtitle, privacy: il.privacyPolicyUrl, 'review phone': review.contactPhone, 'review email': review.contactEmail, 'iPhone pictures': pics.APP_IPHONE_67, 'iPad pictures': pics.APP_IPAD_PRO_3GEN_129 }).filter(([, x]) => !x).map(([k]) => k);
  console.log(`\nCHECK ${il.name}: ${v.attributes.versionString} ${v.attributes.appStoreState}, build ${build?.attributes.version || 'none'}, release ${v.attributes.releaseType}, rating ${info.attributes.appStoreAgeRating}, kids band ${age.kidsAgeBand || 'none'}`);
  console.log(`CHECK pictures: ${JSON.stringify(pics)}`);
  console.log(`CHECK unanswered age questions: ${Object.entries(age).filter(([, x]) => x === null).map(([k]) => k).join(', ') || 'none'}`);
  console.log(`CHECK missing: ${missing.join(', ') || 'nothing'}`);
  for (const p of await all(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`)) console.log(`CHECK pack ${p.attributes.productId}: ${p.attributes.state}`);
  for (const r of (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&limit=5`)).data) console.log(`CHECK submission: ${r.attributes.state}, sent ${r.attributes.submittedDate || 'no'}`);
}

(async () => {
  const bundles = process.env.BUNDLES.split(',').map((b) => b.trim());
  for (const b of bundles) await prepare(b);
  if (process.env.SHOTS !== 'skip') await new Promise((r) => setTimeout(r, 30000)); // Apple checks each picture after upload
  for (const b of bundles) await check(b);
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
