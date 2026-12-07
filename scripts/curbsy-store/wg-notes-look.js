// Read-only: Weltzcraft Games 1.0 state, build, review notes, submissions.
const { api } = require('./asc');
(async () => {
  const v = (await api('/v1/apps/6830993432/appStoreVersions?limit=5')).data.find((x) => x.attributes.versionString === '1.0');
  console.log('state', v.attributes.appStoreState, 'build', (await api(`/v1/appStoreVersions/${v.id}/build`)).data?.attributes.version);
  console.log('NOTES>>', JSON.stringify((await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data.attributes.notes));
  for (const s of (await api('/v1/reviewSubmissions?filter[app]=6830993432&filter[platform]=IOS&limit=5')).data) console.log('sub', s.attributes.state, s.attributes.submittedDate);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
