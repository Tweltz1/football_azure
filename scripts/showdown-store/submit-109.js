// Fantasy Playoff Showdown 1.0.9: tidier Team packs page and the quiet mentions of League Pass, packs and champion gear.
// Tyler 2026-12-24: "After you're done push it to app store". Waits its turn: until 1.0.8 is live and its four purchases
// are approved, this changes nothing. Then it makes the version, attaches the newest 1.0.9 build and submits it.
// Prints states only. `submit` in submit-109.txt does the work; anything else only looks.
const fs = require('fs');
const path = require('path');
const { api } = require('./asc');

const APP = '6843855410';
const [BEFORE, VERSION] = ['1.0.8', '1.0.9'];
const MIN_BUILD = Number(fs.readFileSync(path.join(__dirname, 'submit-109-build.txt'), 'utf8').trim());
const PRODUCTS = ['leaguepass', 'pack.fire', 'pack.ice', 'pack.party'].map((p) => `com.weltzcraft.playoffs.${p}`);
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'];
const SUBMIT = fs.readFileSync(path.join(__dirname, 'submit-109.txt'), 'utf8').trim() === 'submit';
const WHATS_NEW = [
  'Team packs are easier to look through, one pack at a time',
  'Organizers can see all five draft room looks when they set the draft time',
  'Get a peek at the savage roast under each draft grade',
  'After the Super Bowl, see the champion and last place shirts with your team name on them',
].join('\n');

const one = (type, id) => ({ data: { type, id } });
const send = (method, url, type, id, attributes, relationships) => api(url, { method, body: { data: { type, ...(id ? { id } : {}), ...(attributes ? { attributes } : {}), ...(relationships ? { relationships } : {}) } } });

(async () => {
  const versions = (await api(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  const find = (n) => versions.find((x) => x.attributes.versionString === n);
  let v = find(VERSION);
  const before = find(BEFORE);
  console.log(`${BEFORE}: ${before?.attributes.appStoreState}; ${VERSION}: ${v ? v.attributes.appStoreState : 'not made yet'}`);
  const iaps = (await api(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`)).data.filter((x) => PRODUCTS.includes(x.attributes.productId));
  for (const x of iaps) console.log(`${x.attributes.productId}: ${x.attributes.state}`);
  const build = (await api(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${VERSION}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
  console.log(`Newest ${VERSION} build: ${build?.attributes.version || 'none'} (needs ${MIN_BUILD} or newer)`);
  if (!build || Number(build.attributes.version) < MIN_BUILD) throw new Error('the build is not ready');
  if (before?.attributes.appStoreState !== 'READY_FOR_SALE') { console.log(`WAITING: ${BEFORE} is not live yet. Nothing changed.`); return; }
  if (iaps.length !== PRODUCTS.length || iaps.some((x) => x.attributes.state !== 'APPROVED')) { console.log('STOPPED: a purchase is not approved. Nothing changed.'); return; }
  if (!SUBMIT) { console.log('Look only, nothing changed.'); return; }

  if (!v) v = (await send('POST', '/v1/appStoreVersions', 'appStoreVersions', null, { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' }, { app: one('apps', APP) })).data;
  if (!EDITABLE.includes(v.attributes.appStoreState)) { console.log(`${VERSION} is ${v.attributes.appStoreState}; left alone.`); return; }
  if (build.attributes.usesNonExemptEncryption !== false) await send('PATCH', `/v1/builds/${build.id}`, 'builds', build.id, { usesNonExemptEncryption: false });
  await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', build.id) });
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  await send('PATCH', `/v1/appStoreVersionLocalizations/${loc.id}`, 'appStoreVersionLocalizations', loc.id, { whatsNew: WHATS_NEW });
  console.log(`Attached build ${build.attributes.version}, What's New saved`);
  const detail = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => null))?.data;
  if (!detail?.attributes.contactEmail) {
    const o = (await api(`/v1/appStoreVersions/${before.id}/appStoreReviewDetail`)).data.attributes;
    const attributes = { demoAccountRequired: !!o.demoAccountRequired };
    for (const k of ['notes', 'contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail', 'demoAccountName', 'demoAccountPassword']) if (o[k]) attributes[k] = o[k];
    if (detail) await send('PATCH', `/v1/appStoreReviewDetails/${detail.id}`, 'appStoreReviewDetails', detail.id, attributes);
    else await send('POST', '/v1/appStoreReviewDetails', 'appStoreReviewDetails', null, attributes, { appStoreVersion: one('appStoreVersions', v.id) });
  }
  console.log('Reviewer notes are set');
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data[0];
  const sub = open || (await send('POST', '/v1/reviewSubmissions', 'reviewSubmissions', null, { platform: 'IOS' }, { app: one('apps', APP) })).data;
  try { await send('POST', '/v1/reviewSubmissionItems', 'reviewSubmissionItems', null, null, { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) }); }
  catch (e) { if (!open || e.status !== 409) throw e; console.log(`Version already in the draft: ${e.message.slice(0, 200)}`); }
  await send('PATCH', `/v1/reviewSubmissions/${sub.id}`, 'reviewSubmissions', sub.id, { submitted: true });
  await new Promise((r) => setTimeout(r, 10000));
  console.log(`SENT: ${VERSION} is ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
