// Weltzcraft Games 1.0 (build 80) was rejected 2026-12-23 under 2.3.8 only: store name "Hood Games" vs the
// device name "Weltzcraft Games". Renames the store listing (name, and "Hood Games" in description/promo/
// keywords/review notes) to Weltzcraft Games, keeps build 80 (the build Apple just reviewed), shows the
// build icons, and resubmits. Stops before submitting if the rename fails.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6830993432';
const NEW = 'Weltzcraft Games';
const swap = (s) => (s || '').replace(/Hood Games/g, NEW);
const NOTE = '\n\nNAME (fix for the 2.3.8 rejection of 1.0 build 80 on Dec 23): the App Store name is now "Weltzcraft Games", the same name shown under the icon on the device.';
(async () => {
  for (const b of (await api(`/v1/builds?filter[app]=${APP}&sort=-uploadedDate&limit=3`)).data) {
    const t = b.attributes.iconAssetToken;
    console.log(`BUILD ${b.attributes.version} ${b.attributes.processingState} icon=${t ? t.templateUrl : '-'}`);
    if (t) {
      try {
        const r = await fetch(t.templateUrl.replace('{w}', '96').replace('{h}', '96').replace('{f}', 'png'));
        console.log(`ICONB64 ${b.attributes.version} ${Buffer.from(await r.arrayBuffer()).toString('base64')}`);
      } catch (e) { console.log('icon fetch failed', e.message); }
    }
  }
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0');
  console.log(`version 1.0 ${v.attributes.appStoreState}, build ${(await api(`/v1/appStoreVersions/${v.id}/build`)).data?.attributes?.version}`);
  if (!['REJECTED', 'METADATA_REJECTED', 'DEVELOPER_REJECTED', 'PREPARE_FOR_SUBMISSION'].includes(v.attributes.appStoreState)) { console.log('not editable, stop'); return; }
  const info = (await api(`/v1/apps/${APP}/appInfos`)).data.find((i) => (i.attributes.state || i.attributes.appStoreState) !== 'READY_FOR_DISTRIBUTION');
  const loc = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  console.log(`store name now "${loc.attributes.name}", subtitle "${loc.attributes.subtitle}"`);
  const ok = await step('rename store listing', async () => {
    if (loc.attributes.name !== NEW) await api(`/v1/appInfoLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appInfoLocalizations', id: loc.id, attributes: { name: NEW } } } });
    return (await api(`/v1/appInfoLocalizations/${loc.id}`)).data.attributes.name;
  });
  if (!ok) { console.log('rename failed, not resubmitting'); return; }
  await step('description/promo/keywords', async () => {
    const vl = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data;
    const out = [];
    for (const l of vl) {
      const a = l.attributes; const patch = {};
      for (const k of ['description', 'promotionalText', 'keywords']) if (a[k] && a[k].includes('Hood Games')) patch[k] = swap(a[k]);
      if (Object.keys(patch).length) await api(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: patch } } });
      out.push(`${a.locale}: ${Object.keys(patch).join(',') || 'nothing to change'}`);
      const after = (await api(`/v1/appStoreVersionLocalizations/${l.id}`)).data.attributes;
      console.log(`  DESC ${after.description.replace(/\s+/g, ' ')}`);
      console.log(`  PROMO ${after.promotionalText}`);
    }
    return out.join('; ');
  });
  await step('review notes', async () => {
    const d = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
    let notes = swap(d.attributes.notes);
    if (!notes.includes('NAME (fix for the 2.3.8')) notes = (notes + NOTE).slice(0, 4000);
    await api(`/v1/appStoreReviewDetails/${d.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.id, attributes: { notes } } } });
    return 'updated';
  });
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=UNRESOLVED_ISSUES,READY_FOR_REVIEW&limit=5`)).data;
  for (const s of open) {
    await step(`cancel old ${s.attributes.state} submission`, async () => {
      await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 30; i++) {
        const st = (await api(`/v1/reviewSubmissions/${s.id}`)).data.attributes.state;
        if (!['CANCELING', 'UNRESOLVED_ISSUES', 'READY_FOR_REVIEW'].includes(st)) return st;
        await sleep(6000);
      }
      return 'still canceling';
    });
  }
  await step('submit in a fresh submission', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    await sleep(5000);
    return `submission ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}, version ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`;
  });
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
