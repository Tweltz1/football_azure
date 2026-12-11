// Updated 2026-12-11: next versions of Curbsy, Shop Stride, ToteTrack, Stork View and Fantasy Playoff Showdown.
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
  // 2026-12-11 (Tyler "Once all updates are done push updates for all apps"): next versions of the 5 live apps.
  { key: 'curbsy', name: 'Curbsy', app: 6832274125, version: '1.0.2', min: 136, replaceWhatsNew: true,
    whatsNew: [
      'New in this update:',
      '- See your search area as a map when you pick a distance in Browse.',
      "- After you tap I'm on my way, you have 5 minutes to head out. Need longer? Tap Hold it for me to hold the item for up to an hour, and Leaving now when you go.",
      '- More privacy for posters: pickup spots show as a general area, and directions only appear once someone is on the way. You can also choose to meet somewhere public.',
      '- The app now lets you know when a new version is ready.',
      '- Smoother pickups and small fixes.',
    ].join('\n') },
  { key: 'stride', name: 'Shop Stride', app: 6832729509, version: '1.1.1', min: 183, replaceWhatsNew: true,
    whatsNew: 'Google sign-in now shows weltzcraft.com, the app lets you know when a new version is ready, plus security improvements and small fixes.' },
  { key: 'totetrack', name: 'ToteTrack', app: 6832276011, version: '1.0.2', min: 108, replaceWhatsNew: true,
    whatsNew: 'Google sign-in now shows weltzcraft.com, the app lets you know when a new version is ready, plus security improvements and small fixes.' },
  { key: 'stork', name: 'Stork View', app: 6823795258, version: '1.1.2', min: 151, replaceWhatsNew: true,
    whatsNew: 'See which account you are signed in with, a smoother Google sign-in, and the app now lets you know when a new version is ready. Plus small fixes.' },
  { key: 'showdown', name: 'Fantasy Playoff Showdown', app: 6843855410, version: '1.0.3', min: 69, replaceWhatsNew: true,
    whatsNew: [
      'Invite friends to a specific team: organizers can add placeholder teams, each with its own invite link',
      'A back link on every tab takes you to Home, and from Home back to your leagues',
      'League pages no longer scroll sideways on smaller phones',
      'The app now lets you know when a new version is ready',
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
    return `already ${st} with build ${att ? att.attributes.version : '-'}; left alone`;
  }
  if (!EDITABLE.includes(st)) throw new Error(`version is ${st}, not editable`);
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
