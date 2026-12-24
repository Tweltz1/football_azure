// Sends Midnight Again 1.0 to App Review. Only after Tyler says so. BUILD is the build Tyler agreed to; anything else stops it.
const { api } = require('./asc');
const BUILD = '29';

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.midnightagain')).data[0];
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data[0];
  const build = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`Version ${v.attributes.versionString}: ${v.attributes.appStoreState}, build ${build?.attributes.version}`);
  if (build?.attributes.version !== BUILD) throw new Error(`build ${BUILD} isn't the one attached`);
  const states = async () => (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=10`)).data;
  const before = await states();
  if (before.some((s) => ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(s.attributes.state))) { console.log('Already with Apple.'); return; }
  const open = before.find((s) => s.attributes.state === 'READY_FOR_REVIEW')
    || (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: app.id } } } } } })).data;
  const items = (await api(`/v1/reviewSubmissions/${open.id}/items`)).data;
  if (!items.length) await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: open.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } } });
  await api(`/v1/reviewSubmissions/${open.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: open.id, attributes: { submitted: true } } } });
  console.log('SUBMITTED');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
