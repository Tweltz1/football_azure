// Stork View 1.1: attaches the newest processed 1.1 build and sends the version to App Review.
// Run only after Tyler OKs it and App Privacy is published on the App Store Connect website (no API for that).
// Uses the same API key as the TestFlight upload. Prints only states, never keys.
const { api, step } = require('./asc');

const BUNDLE = 'com.tweltz1.backseatview';
const VERSION = '1.1';
const BUILD = '131'; // iPhone-only build; newer is fine, older isn't
const one = (type, id) => ({ data: { type, id } });

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`App ${app.id} ${app.attributes.name}`);
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === VERSION);
  if (!v) throw new Error(`no version ${VERSION}`);
  console.log(`Version ${VERSION}: ${v.attributes.appStoreState}`);
  if (v.attributes.appStoreState !== 'PREPARE_FOR_SUBMISSION') { console.log('Already sent; nothing to do.'); return; }

  await step('attach newest build', async () => {
    for (let i = 0; i < 50; i++) {
      const b = (await api(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&sort=-uploadedDate&limit=1`)).data[0];
      if (b && Number(b.attributes.version) >= Number(BUILD) && b.attributes.processingState === 'VALID') {
        if (b.attributes.usesNonExemptEncryption !== false) {
          await api(`/v1/builds/${b.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: b.id, attributes: { usesNonExemptEncryption: false } } } });
        }
        await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', b.id) });
        return `build ${b.attributes.version}`;
      }
      console.log(`  waiting for build ${BUILD} (newest: ${b ? b.attributes.version + ' ' + b.attributes.processingState : 'none yet'})`);
      await new Promise((r) => setTimeout(r, 30000));
    }
    throw new Error('no processed build yet');
  });

  await step('submit for review', async () => {
    // Reuse an open (unsent) submission if an earlier try left one.
    const open = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data[0];
    const sub = open || (await api('/v1/reviewSubmissions', { method: 'POST', body: {
      data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', app.id) } },
    } })).data;
    const items = (await api(`/v1/reviewSubmissions/${sub.id}/items?limit=10`)).data;
    if (!items.length) {
      await api('/v1/reviewSubmissionItems', { method: 'POST', body: {
        data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } },
      } });
    }
    const done = await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    return `submission ${done.data.attributes.state}`;
  });
  const after = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
  console.log(`Version ${VERSION} now: ${after}`);
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
