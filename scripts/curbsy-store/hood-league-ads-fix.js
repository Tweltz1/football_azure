// Hood League FF: the age rating answer said the app shows ads; it has none. Fix it IN PLACE on the
// version that is waiting for review (no pull, no resubmit), then re-read to confirm the review state is unchanged.
const { api } = require('./asc');
const APP = '6823646596';
(async () => {
  const subBefore = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[state]=WAITING_FOR_REVIEW`)).data.map((s) => s.attributes.submittedDate);
  console.log('waiting submissions before:', subBefore.join(', '));
  const infos = (await api(`/v1/apps/${APP}/appInfos`)).data;
  for (const i of infos) {
    const st = i.attributes.state || i.attributes.appStoreState;
    const ar = (await api(`/v1/appInfos/${i.id}/ageRatingDeclaration`)).data;
    console.log(`appInfo ${st} advertising=${ar.attributes.advertising} rating=${i.attributes.appStoreAgeRating}`);
    if (ar.attributes.advertising !== true) continue;
    try {
      await api(`/v1/ageRatingDeclarations/${ar.id}`, { method: 'PATCH', body: { data: { type: 'ageRatingDeclarations', id: ar.id, attributes: { advertising: false } } } });
      const after = (await api(`/v1/appInfos/${i.id}/ageRatingDeclaration`)).data.attributes;
      console.log(`OK   advertising now ${after.advertising}`);
    } catch (e) { console.log('FAIL', e.message); }
  }
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=1`)).data[0];
  const subAfter = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[state]=WAITING_FOR_REVIEW`)).data.map((s) => s.attributes.submittedDate);
  console.log(`version ${v.attributes.versionString} ${v.attributes.appStoreState}; waiting submissions after: ${subAfter.join(', ')}`);
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
