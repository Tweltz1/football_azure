// Curbsy update (Tyler 2026-12-10 "After all of these updates push a new update out"): swaps the newest
// valid 1.0.1 build (>= MIN_BUILD) into the waiting Curbsy 1.0.1 submission, refreshes What's New, keeps the
// 18+ rating and review notes, and resubmits. Also prints the state of every in-app purchase (tips, Plus).
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6832274125';
const MIN_BUILD = Number(process.env.MIN_BUILD || require('fs').readFileSync(__dirname + '/min-build.txt', 'utf8').trim());
const LOOK_ONLY = require('fs').existsSync(__dirname + '/look-only.txt');
const WHATS_NEW = 'New in this update:\n'
  + '- Nothing posted near you yet? A new card shows how Curbsy works and lets you post the first item or get notified when someone posts nearby.\n'
  + '- Marked something taken by accident? Tap Undo, or Mark available again any time.\n'
  + '- Verified badges now mean Apple sign-in or a confirmed phone, and Curbsy is now for ages 18 and up with a quick age check at sign-in.\n'
  + '- Help and privacy pages have moved to weltzcraft.com. Plus small fixes and battery savings during pickups.';

async function purchases() {
  const iaps = (await api(`/v1/apps/${APP}/inAppPurchasesV2?limit=50`)).data;
  for (const p of iaps) console.log(`  IAP ${p.attributes.productId} (${p.attributes.inAppPurchaseType}): ${p.attributes.state}`);
  const groups = (await api(`/v1/apps/${APP}/subscriptionGroups?limit=10`)).data;
  for (const g of groups) {
    const subs = (await api(`/v1/subscriptionGroups/${g.id}/subscriptions?limit=20`)).data;
    for (const s of subs) console.log(`  SUB ${s.attributes.productId}: ${s.attributes.state}`);
  }
}

(async () => {
  await step('in-app purchases', purchases);
  const versions = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data;
  for (const x of versions) console.log(`version ${x.attributes.versionString}: ${x.attributes.appStoreState}`);
  const v = versions.find((x) => x.attributes.versionString === '1.0.1');
  const builds = (await api(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=1.0.1&filter[expired]=false&sort=-uploadedDate&limit=5`)).data;
  for (const b of builds) console.log(`  build ${b.attributes.version}: ${b.attributes.processingState}`);
  const cur = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`attached build: ${cur && cur.attributes.version}`);
  if (LOOK_ONLY) { console.log('look only'); return; }
  const newest = builds.find((b) => b.attributes.processingState === 'VALID' && Number(b.attributes.version) >= MIN_BUILD);
  if (!newest) { console.log(`no VALID build >= ${MIN_BUILD} yet`); process.exit(1); }
  if (['IN_REVIEW', 'READY_FOR_SALE', 'PENDING_DEVELOPER_RELEASE', 'PROCESSING_FOR_APP_STORE'].includes(v.attributes.appStoreState)) {
    console.log('1.0.1 is already in review or approved; not touching it (make 1.0.2 instead)'); process.exit(1);
  }
  if (cur && cur.id === newest.id && v.attributes.appStoreState === 'WAITING_FOR_REVIEW') { console.log('already swapped and waiting'); return; }
  if (v.attributes.appStoreState === 'WAITING_FOR_REVIEW') {
    const ok = await step('pull back from review', async () => {
      const subs = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW&limit=5`)).data;
      for (const s of subs) await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 40; i++) {
        await sleep(15000);
        const st = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
        const busy = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=CANCELING,WAITING_FOR_REVIEW&limit=5`)).data.length;
        console.log(`  version ${st}, still canceling: ${busy}`);
        if (st !== 'WAITING_FOR_REVIEW' && !busy) return st;
      }
      throw new Error('still canceling');
    });
    if (!ok) process.exit(1);
  }
  await step('attach build', async () => {
    if (newest.attributes.usesNonExemptEncryption !== false)
      await api(`/v1/builds/${newest.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: newest.id, attributes: { usesNonExemptEncryption: false } } } });
    await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', newest.id) });
    return newest.attributes.version;
  });
  await step("What's New", async () => {
    const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale.startsWith('en'));
    await api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { whatsNew: WHATS_NEW } } } });
  });
  await step('age rating still 18+', async () => {
    const info = (await api(`/v1/apps/${APP}/appInfos`)).data.find((i) => (i.attributes.appStoreState || i.attributes.state) !== 'READY_FOR_SALE');
    const a = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
    return `v2=${a.ageRatingOverrideV2} appStoreAgeRating=${info.attributes.appStoreAgeRating}`;
  });
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=UNRESOLVED_ISSUES,READY_FOR_REVIEW&limit=5`)).data;
  for (const s of open) await step('cancel leftover submission', () => api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } }).then(() => sleep(10000)));
  const sent = await step('submit', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    await sleep(8000);
    return `submission ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}, version ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`;
  });
  if (!sent) process.exit(1);
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
