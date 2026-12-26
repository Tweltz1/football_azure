// Prepares the next version of the live app: makes it, attaches its newest processed build and fills What's New.
// "shots" then puts the pictures on it. Does NOT submit (scripts/ios/app-update.js does that, only when Tyler says so).
const { api } = require('./asc');
const VERSION = '1.0.1';
const WHATS_NEW = `The fair looks better than ever. Worn stones, wood grain, real leaves and grass, moonlit clouds, and lamps that light the ground around them.
The mask and zoom buttons are easy to see again.`;
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'];
const one = (type, id) => ({ data: { type, id } });

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.midnightagain')).data[0];
  const versions = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  console.log(versions.map((x) => `${x.attributes.versionString} ${x.attributes.appStoreState}`).join(', '));
  if (!versions.some((x) => x.attributes.appStoreState === 'READY_FOR_SALE')) throw new Error('no live version yet');
  const build = (await api(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
  if (!build) throw new Error(`Apple hasn't processed a ${VERSION} build yet`);
  let v = versions.find((x) => x.attributes.versionString === VERSION);
  if (v && !EDITABLE.includes(v.attributes.appStoreState)) throw new Error(`${VERSION} is ${v.attributes.appStoreState}; left alone`);
  v ??= (await api('/v1/appStoreVersions', { method: 'POST', body: { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' }, relationships: { app: one('apps', app.id) } } } })).data;
  await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', build.id) });
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  await api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { whatsNew: WHATS_NEW } } } });
  console.log(`OK   ${VERSION} has build ${build.attributes.version}; not submitted`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
