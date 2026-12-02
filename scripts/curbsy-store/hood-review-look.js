// Read-only: why Hood Games / Hood League FF sit in review. Versions, builds, every review submission + its items,
// age rating, app info states, and the same for every app on the account (to spot anything account-wide).
const { api } = require('./asc');
const safe = (p) => api(p).catch((e) => ({ error: e.message.slice(0, 300) }));
(async () => {
  const apps = (await api('/v1/apps?limit=50')).data;
  for (const app of apps) {
    const hood = /hood/i.test(app.attributes.bundleId) || /hood|weltzcraft games/i.test(app.attributes.name);
    console.log(`\n=== ${app.attributes.name} (${app.attributes.bundleId}) id ${app.id}`);
    const subs = await safe(`/v1/reviewSubmissions?filter[app]=${app.id}&limit=10&include=items,appStoreVersionForReview`);
    for (const s of subs.data || []) {
      const a = s.attributes;
      console.log(`SUB ${s.id} state=${a.state} platform=${a.platform} submitted=${a.submittedDate || '-'}`);
      if (!hood) continue;
      const items = await safe(`/v1/reviewSubmissions/${s.id}/items?limit=20&include=appStoreVersion,appEvent,appCustomProductPageVersion,appStoreVersionExperiment`);
      for (const it of items.data || []) {
        const rel = Object.entries(it.relationships || {}).filter(([, v]) => v.data).map(([k, v]) => `${k}:${v.data.id}`).join(',');
        console.log(`   ITEM ${it.id} state=${it.attributes.state} ${rel}`);
      }
      if (items.error) console.log('   items err', items.error);
    }
    if (subs.error) console.log('subs err', subs.error);
    if (!hood) continue;
    for (const v of (await api(`/v1/apps/${app.id}/appStoreVersions?limit=4`)).data) {
      const va = v.attributes;
      const b = (await safe(`/v1/appStoreVersions/${v.id}/build`)).data;
      console.log(`VER ${va.versionString} ${va.appStoreState} (${va.appVersionState || ''}) created=${va.createdDate} release=${va.releaseType} build=${b ? `${b.attributes.version} ${b.attributes.processingState} expired=${b.attributes.expired} uses_non_exempt=${b.attributes.usesNonExemptEncryption}` : '-'}`);
      const sub = await safe(`/v1/appStoreVersions/${v.id}/appStoreVersionSubmission`);
      console.log(`    legacy submission: ${sub.data ? sub.data.id : sub.error ? 'none/err' : 'none'}`);
      const rd = await safe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`);
      if (rd.data) console.log(`    review detail: demoRequired=${rd.data.attributes.demoAccountRequired} notesLen=${(rd.data.attributes.notes || '').length}`);
      const ph = await safe(`/v1/appStoreVersions/${v.id}/appStoreVersionPhasedRelease`);
      if (ph.data) console.log(`    phased: ${ph.data.attributes.phasedReleaseState}`);
    }
    const infos = await safe(`/v1/apps/${app.id}/appInfos`);
    for (const i of infos.data || []) console.log(`INFO ${i.id} state=${i.attributes.state || i.attributes.appStoreState} ageRating=${i.attributes.appStoreAgeRating} kids=${i.attributes.kidsAgeBand || '-'}`);
    const iap = await safe(`/v1/apps/${app.id}/inAppPurchasesV2?limit=5`);
    console.log(`IAPs: ${iap.data ? iap.data.length : iap.error}`);
    const sg = await safe(`/v1/apps/${app.id}/subscriptionGroups?limit=5`);
    console.log(`Sub groups: ${sg.data ? sg.data.length : sg.error}`);
    const ev = await safe(`/v1/apps/${app.id}/appEvents?limit=5`);
    console.log(`In-app events: ${ev.data ? ev.data.map((e) => e.attributes.eventState).join(',') || 0 : ev.error}`);
  }
  const ag = await safe('/v1/agreements');
  console.log('\nAgreements endpoint:', ag.error ? 'not available via API' : JSON.stringify(ag).slice(0, 300));
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
