// Updated 2026-12-17: Curbsy 1.0.4, Shop Stride 1.1.2, ToteTrack 1.0.3, Stork View 1.1.4.
// Tyler 2026-12-04 "Send all new app updates to Apple": for each hobby app update on TestFlight, make sure the
// App Store version exists, attach the newest processed build of that version (at least MIN), fill What's New
// only if it's empty, and send it to App Review. Skips a version already waiting with a new enough build.
// Never touches Talk Shops or Hood Protocol. Prints only states, never keys.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'];
const ONLY = (process.env.ONLY || require('fs').readFileSync(__dirname + '/submit-only.txt', 'utf8')).trim().split(/\s*,\s*|\n/).filter(Boolean);

const PLAN = [
  // 2026-12-17 round (Tyler 2026-12-17 04:32Z "Send all updates to App Store"). Live versions are all approved, so these are new versions.
  { key: 'curbsy', name: 'Curbsy', app: 6832274125, version: '1.0.4', min: 169, replaceWhatsNew: true,
    whatsNew: [
      'New in this update:',
      '- Rate your recent pickups later from Me, including ones you skipped.',
      '- Pull down on Browse to refresh.',
      '- If a trip ends without a pickup, the item goes back up for everyone.',
      '- Posters only see "getting closer" once the person has actually left.',
      '- Post another item from the same spot in one tap.',
      '- Larger photos, plus small fixes.',
    ].join('\n') },
  { key: 'stride', name: 'Shop Stride', app: 6832729509, version: '1.1.2', min: 193, replaceWhatsNew: true,
    whatsNew: 'Bigger, easier to tap checklist buttons, better VoiceOver support for your shopping progress, plus small fixes.' },
  { key: 'tote', name: 'ToteTrack', app: 6832276011, version: '1.0.3', min: 140, replaceWhatsNew: true,
    whatsNew: [
      'New in this update:',
      '- Search by room and item together.',
      '- Pull down on My Totes to sync right away.',
      "- Got a photo of a tote but no items listed? Name what's in the photo in a few taps.",
      '- Send us feedback from the Household tab.',
      "- Seasonal totes now show as in season while it's that time of year.",
      '- Fixes for iPhones without a camera, plus small fixes.',
    ].join('\n') },
  { key: 'stork', name: 'Stork View', app: 6823795258, version: '1.1.4', min: 161, replaceWhatsNew: true,
    whatsNew: "See the camera phone's battery level, and get a one-time reminder the first evening to set up for bedtime. Plus small fixes." },
  { key: 'showdown', name: 'Fantasy Playoff Showdown', app: 6843855410, version: '1.0.6', min: 91, replaceWhatsNew: true,
    whatsNew: [
      'Organizers can set a different pick timer for each draft round',
      'Build your draft queue before the playoff field is set',
      'Organizers can auto-pick for a team that is on the clock',
      'New Bowl games standings tab',
      "The Live tab now says it's this round's points; tap a team to see who scored",
      'Small fixes',
    ].join('\n') },
];

// A new version made through the API may have no App Review details: copy notes + contact from the live version.
async function ensureReviewDetail(p, v) {
  const have = await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => null);
  if (have && have.data && have.data.attributes && have.data.attributes.contactEmail && have.data.attributes.notes) return 'already set';
  const live = (await api(`/v1/apps/${p.app}/appStoreVersions?filter[appStoreState]=READY_FOR_SALE&limit=1`)).data[0];
  const old = live ? await api(`/v1/appStoreVersions/${live.id}/appStoreReviewDetail`).catch(() => null) : null;
  const o = (old && old.data && old.data.attributes) || {};
  const env = { contactFirstName: process.env.APP_REVIEW_FIRST_NAME, contactLastName: process.env.APP_REVIEW_LAST_NAME,
    contactPhone: process.env.APP_REVIEW_PHONE, contactEmail: process.env.APP_REVIEW_EMAIL };
  const attributes = { demoAccountRequired: !!o.demoAccountRequired, notes: o.notes || '' };
  for (const k of Object.keys(env)) { const val = (o[k] || env[k] || '').trim(); if (val) attributes[k] = val; }
  if (o.demoAccountName) attributes.demoAccountName = o.demoAccountName;
  if (o.demoAccountPassword) attributes.demoAccountPassword = o.demoAccountPassword;
  if (have && have.data) await api(`/v1/appStoreReviewDetails/${have.data.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: have.data.id, attributes } } });
  else await api('/v1/appStoreReviewDetails', { method: 'POST', body: { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: one('appStoreVersions', v.id) } } } });
  return `copied from live version (${attributes.notes.length} chars)`;
}

async function submitOne(p) {
  let v = (await api(`/v1/apps/${p.app}/appStoreVersions?limit=6`)).data.find((x) => x.attributes.versionString === p.version);
  if (!v) {
    v = (await api('/v1/appStoreVersions', { method: 'POST', body: { data: { type: 'appStoreVersions',
      attributes: { platform: 'IOS', versionString: p.version, releaseType: 'AFTER_APPROVAL' }, relationships: { app: one('apps', p.app) } } } })).data;
    console.log(`  made version ${p.version}`);
  }
  const st = v.attributes.appStoreState;
  console.log(`  ${p.name} ${p.version}: ${st}`);
  const newest = (await api(`/v1/builds?filter[app]=${p.app}&filter[preReleaseVersion.version]=${p.version}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
  if (!newest || Number(newest.attributes.version) < p.min) throw new Error(`no processed ${p.version} build >= ${p.min} (newest: ${newest ? newest.attributes.version : 'none'})`);
  console.log(`  newest processed build: ${newest.attributes.version} (${newest.attributes.uploadedDate})`);
  if (['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'READY_FOR_SALE', 'PROCESSING_FOR_APP_STORE'].includes(st)) {
    const att = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
    const attNum = att ? Number(att.attributes.version) : 0;
    if (!(p.swap && st === 'WAITING_FOR_REVIEW' && attNum < Number(newest.attributes.version)))
      return `already ${st} with build ${att ? att.attributes.version : '-'}; left alone`;
    // Pull it back: cancel the waiting submission, wait until the version is editable.
    const subs = (await api(`/v1/reviewSubmissions?filter[app]=${p.app}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW&limit=5`)).data;
    for (const s of subs) await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
    console.log(`  pulled back ${p.version} (had build ${attNum}, ${subs.length} submission(s) canceled)`);
    let now = st;
    for (let i = 0; i < 24 && !EDITABLE.includes(now); i++) { await sleep(5000); now = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState; }
    console.log(`  version now ${now}`);
    if (!EDITABLE.includes(now)) throw new Error(`version still ${now} after cancel`);
    for (let i = 0; i < 24; i++) {
      const open = (await api(`/v1/reviewSubmissions?filter[app]=${p.app}&filter[platform]=IOS&filter[state]=CANCELING&limit=5`)).data;
      if (!open.length) break; await sleep(5000);
    }
  } else if (!EDITABLE.includes(st)) throw new Error(`version is ${st}, not editable`);
  if (newest.attributes.usesNonExemptEncryption !== false)
    await api(`/v1/builds/${newest.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: newest.id, attributes: { usesNonExemptEncryption: false } } } });
  await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', newest.id) });
  console.log(`  attached build ${newest.attributes.version}`);
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  if (loc && (!loc.attributes.whatsNew || p.replaceWhatsNew)) {
    if (!p.whatsNew) throw new Error("What's New is empty and no text was given");
    await api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { whatsNew: p.whatsNew } } } });
    console.log("  What's New filled");
  } else console.log(`  What's New kept: ${(loc?.attributes.whatsNew || '').replace(/\s+/g, ' ').slice(0, 200)}`);
  console.log(`  review notes: ${await ensureReviewDetail(p, v)}`);
  // Clear out any unsent submission that holds stale items, then submit fresh.
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${p.app}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data[0];
  const sub = open || (await api('/v1/reviewSubmissions', { method: 'POST', body: {
    data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', String(p.app)) } } } })).data;
  const items = (await api(`/v1/reviewSubmissions/${sub.id}/items?limit=10&include=appStoreVersion`)).data;
  if (!items.some((i) => i.relationships?.appStoreVersion?.data?.id === v.id)) {
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: {
      data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
  }
  const done = await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
  await sleep(5000);
  const after = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
  return `SUBMITTED ${p.version} build ${newest.attributes.version}: submission ${done.data.attributes.state}, version ${after}`;
}

(async () => {
  for (const p of PLAN) {
    if (!ONLY.includes(p.key)) continue;
    await step(p.name, () => submitOne(p));
  }
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
