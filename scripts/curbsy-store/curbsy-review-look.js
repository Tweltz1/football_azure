// Read-only: why is Curbsy 1.0.1 still waiting? Prints versions, every review submission with its items,
// the age rating declaration and the review detail for the newest version.
const { api } = require('./asc');
const APP = '6832274125';
(async () => {
  const vs = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data;
  for (const v of vs) {
    const b = (await api(`/v1/appStoreVersions/${v.id}/build`).catch(() => null))?.data;
    console.log(`VERSION ${v.id} ${v.attributes.versionString} ${v.attributes.appStoreState} build=${b ? b.attributes.version : '-'} created=${v.attributes.createdDate}`);
  }
  const subs = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=10`)).data;
  for (const s of subs) {
    console.log(`SUB ${s.id} ${s.attributes.state} submitted=${s.attributes.submittedDate || '-'}`);
    const items = await api(`/v1/reviewSubmissions/${s.id}/items`).catch((e) => ({ data: [], err: e.message }));
    if (items.err) console.log('  items ERR', items.err);
    for (const it of items.data) console.log(`  ITEM ${it.id} ${it.attributes.state} ${JSON.stringify(Object.keys(it.relationships || {}).filter((k) => it.relationships[k].data))}`);
  }
  const v = vs[0];
  const rd = await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch((e) => ({ err: e.message }));
  console.log('REVIEW DETAIL', rd.err || JSON.stringify({ ...rd.data.attributes, notes: (rd.data.attributes.notes || '').slice(0, 300), demoAccountPassword: rd.data.attributes.demoAccountPassword ? 'set' : '' }));
  const info = (await api(`/v1/apps/${APP}/appInfos`)).data;
  for (const i of info) {
    console.log(`APPINFO ${i.id} state=${i.attributes.appStoreState || i.attributes.state} age=${i.attributes.appStoreAgeRating}`);
    const ar = await api(`/v1/appInfos/${i.id}/ageRatingDeclaration`).catch((e) => ({ err: e.message }));
    console.log('  AGE', ar.err || JSON.stringify(ar.data.attributes));
  }
  const p = await api(`/v1/appStoreVersions/${v.id}/appStoreVersionPhasedRelease`).catch((e) => ({ err: e.message }));
  console.log('PHASED', p.err || JSON.stringify(p.data && p.data.attributes));
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
