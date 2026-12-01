// Read-only: which devices Stork View's newest 1.1 build supports (why App Store Connect asks for iPad screenshots).
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.tweltz1.backseatview')).data[0];
  const b = (await api(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=1.1&sort=-uploadedDate&limit=1`)).data[0];
  console.log('build', b.attributes.version, b.attributes.processingState);
  const bundles = await api(`/v1/builds/${b.id}/buildBundles?limit=10`).catch((e) => ({ data: [], error: e.message }));
  for (const x of bundles.data || []) console.log('bundle', JSON.stringify(x.attributes).slice(0, 600));
  if (bundles.error) console.log('bundles error', bundles.error.slice(0, 300));
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
