// Read-only: Fantasy Playoff Showdown's App Store Connect state (versions, builds, submissions, what's missing).
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.playoffs')).data[0];
  if (!app) { console.log('No app record for com.weltzcraft.playoffs'); return; }
  console.log(`App ${app.id} "${app.attributes.name}"`);
  for (const v of (await api(`/v1/apps/${app.id}/appStoreVersions?limit=10`)).data) {
    const b = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
    console.log(`Version ${v.attributes.platform} ${v.attributes.versionString}: ${v.attributes.appStoreState}, build ${b ? b.attributes.version : 'none'}`);
  }
  for (const b of (await api(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`)).data) console.log(`Build ${b.attributes.version}: ${b.attributes.processingState}`);
  for (const s of (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&limit=5`)).data) console.log(`Submission ${s.attributes.state}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
