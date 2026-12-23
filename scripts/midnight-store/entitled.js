// Read-only: does the newest build carry Sign in with Apple, and who can test it? (Counts only, no names.)
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.midnightagain')).data[0];
  const r = await api(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=1&include=buildBundles,buildBetaDetail`), b = r.data[0];
  console.log(`Newest build ${b.attributes.version}: ${b.attributes.processingState}`);
  for (const x of r.included || []) { if (x.type === 'buildBundles') console.log('  entitlements', JSON.stringify(x.attributes.entitlements)); if (x.type === 'buildBetaDetails') console.log('  TestFlight', x.attributes.internalBuildState); }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
