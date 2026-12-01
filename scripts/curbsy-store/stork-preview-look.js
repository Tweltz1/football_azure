// Read-only: Stork View 1.1 app preview video state and Apple's error details.
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.tweltz1.backseatview')).data[0];
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.1');
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  for (const s of (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appPreviewSets`)).data) {
    for (const x of (await api(`/v1/appPreviewSets/${s.id}/appPreviews`)).data) {
      const a = { ...x.attributes }; delete a.uploadOperations;
      console.log(s.attributes.previewType, JSON.stringify(a, null, 1).slice(0, 2500));
    }
  }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
