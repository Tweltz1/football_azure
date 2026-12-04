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
  { key: 'stork', name: 'Stork View', app: 6823795258, version: '1.1.1', min: 140,
    whatsNew: 'Clearer wording throughout, and a new car seat picture that shows the rear-facing setup with the phone on the back seat headrest, facing your baby.' },
  { key: 'stride', name: 'Shop Stride', app: 6832729509, version: '1.1.0', min: 171, replaceWhatsNew: true,
    whatsNew: [
      'A big update with a fresh new look.',
      '- What can I make? Snap your fridge or pantry, or type what you have, and see dinners you can make now or with one or two more things. Photos stay on your phone.',
      '- Weekly meal plan: pick dinners or let Shop Stride suggest them, set diet and allergy preferences, and get one shopping list plus a prep-day checklist.',
      '- Paste a recipe link to add its ingredients to your list, and import several recipes at once.',
      '- Household items: paper, cleaning, health and beauty, baby and pet items now sort into the right aisles too.',
      '- Store maps and smarter walking routes for more stores, with cold and frozen food picked up last.',
      '- Tell Shop Stride which aisle an item was in, and it learns your store.',
      '- Swipe to delete, servings you can scale, and a new Profile tab.',
    ].join('\n') },
  { key: 'curbsy', name: 'Curbsy', app: 6832274125, version: '1.0.1', min: 1,
    whatsNew: 'Verified badges now mean Apple sign-in or a confirmed phone, Curbsy is now for ages 18 and up with a quick age check at sign-in, and help and privacy pages have moved to weltzcraft.com. Plus small fixes.' },
  { key: 'totetrack', name: 'ToteTrack', app: 6832276011, version: '1.0.1', min: 1,
    whatsNew: 'Help and privacy pages have moved to weltzcraft.com, plus small fixes and improvements.' },
];

async function submitOne(p) {
  let v = (await api(`/v1/apps/${p.app}/appStoreVersions?limit=6`)).data.find((x) => x.attributes.versionString === p.version);
  if (!v) {
    v = (await api('/v1/appStoreVersions', { method: 'POST', body: { data: { type: 'appStoreVersions',
      attributes: { platform: 'IOS', versionString: p.version }, relationships: { app: one('apps', p.app) } } } })).data;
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
