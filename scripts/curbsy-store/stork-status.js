// Read-only: Stork View versions, App Store states, attached builds and review submissions.
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.tweltz1.backseatview')).data[0];
  console.log(`App ${app.attributes.name}`);
  for (const v of (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data) {
    const b = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
    console.log(`Version ${v.attributes.versionString}: ${v.attributes.appStoreState} release=${v.attributes.releaseType} build=${b ? b.attributes.version : '-'}`);
  }
  for (const s of (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&limit=5`)).data)
    console.log(`Submission ${s.attributes.state} ${s.attributes.submittedDate || ''}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
