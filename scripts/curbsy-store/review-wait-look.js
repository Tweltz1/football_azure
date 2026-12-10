// Read-only: for every app in the account, where is each pending App Review submission stuck?
// Prints versions not yet live (state, build, build encryption/processing), every review submission
// with submitted date and items, age rating, review detail contact, and in-app purchase/subscription states.
const { api } = require('./asc');
const days = (d) => (d ? `${((Date.now() - new Date(d)) / 864e5).toFixed(1)}d ago` : '');
const safe = (p) => api(p).catch((e) => ({ err: e.message.slice(0, 300), data: [] }));
(async () => {
  const apps = (await api('/v1/apps?limit=50')).data;
  for (const a of apps) {
    const id = a.id;
    console.log(`\n=== ${a.attributes.name} (${id}, ${a.attributes.bundleId})`);
    const vs = (await safe(`/v1/apps/${id}/appStoreVersions?limit=4`)).data;
    for (const v of vs) {
      const st = v.attributes.appStoreState;
      const b = (await safe(`/v1/appStoreVersions/${v.id}/build`)).data;
      const ba = b && b.attributes ? b.attributes : null;
      console.log(`VERSION ${v.attributes.versionString} ${st} release=${v.attributes.releaseType} created=${(v.attributes.createdDate || '').slice(0, 16)} build=${ba ? `${ba.version} ${ba.processingState} encryption=${ba.usesNonExemptEncryption} expired=${ba.expired} uploaded=${(ba.uploadedDate || '').slice(0, 16)}` : '-'}`);
      if (['READY_FOR_SALE', 'READY_FOR_DISTRIBUTION', 'REPLACED_WITH_NEW_VERSION', 'REMOVED_FROM_SALE'].includes(st)) continue;
      const rd = await safe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`);
      if (rd.data && rd.data.attributes) {
        const r = rd.data.attributes;
        console.log(`  REVIEWDETAIL contact=${r.contactEmail ? 'set' : 'MISSING'} phone=${r.contactPhone ? 'set' : 'MISSING'} demoRequired=${r.demoAccountRequired} demoUser=${r.demoAccountName ? 'set' : '-'} notesLen=${(r.notes || '').length}`);
      } else console.log('  REVIEWDETAIL', rd.err || 'none');
    }
    const subs = (await safe(`/v1/reviewSubmissions?filter[app]=${id}&filter[platform]=IOS&limit=8`)).data;
    for (const s of subs) {
      const at = s.attributes;
      if (['COMPLETE', 'CANCELING'].includes(at.state) && !at.submittedDate) continue;
      console.log(`SUB ${at.state} submitted=${at.submittedDate || '-'} ${days(at.submittedDate)}`);
      if (['COMPLETE'].includes(at.state)) continue;
      const items = await safe(`/v1/reviewSubmissions/${s.id}/items?include=appStoreVersion`);
      for (const it of items.data) {
        const rel = Object.keys(it.relationships || {}).filter((k) => it.relationships[k].data);
        const vid = it.relationships?.appStoreVersion?.data?.id;
        const vv = (items.included || []).find((x) => x.id === vid);
        console.log(`  ITEM ${it.attributes.state} ${rel.join(',')} ${vv ? vv.attributes.versionString : ''}`);
      }
      if (items.err) console.log('  items ERR', items.err);
    }
    const info = (await safe(`/v1/apps/${id}/appInfos`)).data;
    for (const i of info) {
      const ar = await safe(`/v1/appInfos/${i.id}/ageRatingDeclaration`);
      const g = ar.data && ar.data.attributes ? ar.data.attributes : {};
      console.log(`APPINFO ${i.attributes.appStoreState || i.attributes.state} age=${i.attributes.appStoreAgeRating} override=${g.ageRatingOverrideV2 || g.ageRatingOverride || '-'} ugc=${g.userGeneratedContent} messaging=${g.messagingAndChat} gambling=${g.gambling} simGambling=${g.gamblingSimulated}`);
    }
    const iaps = await safe(`/v1/apps/${id}/inAppPurchasesV2?limit=50`);
    for (const p of iaps.data) console.log(`IAP ${p.attributes.productId} ${p.attributes.state}`);
    const groups = await safe(`/v1/apps/${id}/subscriptionGroups?include=subscriptions&limit=20`);
    for (const s of (groups.included || [])) console.log(`SUBSCRIPTION ${s.attributes.productId} ${s.attributes.state}`);
  }
  console.log('\nDone.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
