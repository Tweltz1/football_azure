// Curbsy 1.0.3: makes sure the App Store version exists, fills "What's New", attaches the newest processed build
// (140 or later) and sends it to App Review. Tyler said yes on 2026-12-11. Prints only states, never keys.
const { api, step } = require('./asc');

const BUNDLE = 'com.hoodleague.junk';
const VERSION = '1.0.3';
const BUILD = 140;
const WHATS_NEW = 'Safer reporting: reports now count only from real neighbors, and "Report this person" in a chat tells us who and what was said, so we can act faster. Updated community rules, plus fixes and improvements.';
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const BUSY = ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'PROCESSING_FOR_APP_STORE'];
const one = (type, id) => ({ data: { type, id } });

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`App ${app.id} ${app.attributes.name}`);
  const versions = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  for (const x of versions) console.log(`  version ${x.attributes.versionString}: ${x.attributes.appStoreState}`);
  const busy = versions.find((x) => BUSY.includes(x.attributes.appStoreState) && x.attributes.versionString !== VERSION);
  if (busy) throw new Error(`version ${busy.attributes.versionString} is ${busy.attributes.appStoreState}; Apple allows one at a time`);
  let v = versions.find((x) => x.attributes.versionString === VERSION);
  if (v && !EDITABLE.includes(v.attributes.appStoreState)) { console.log(`Version ${VERSION} is ${v.attributes.appStoreState}; nothing to do.`); return; }
  if (!v) {
    const open = versions.find((x) => EDITABLE.includes(x.attributes.appStoreState));
    if (open) {
      v = (await api(`/v1/appStoreVersions/${open.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersions', id: open.id, attributes: { versionString: VERSION } } } })).data;
      console.log(`Renamed open version ${open.attributes.versionString} to ${VERSION}`);
    } else {
      v = (await api('/v1/appStoreVersions', { method: 'POST', body: { data: {
        type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' },
        relationships: { app: one('apps', app.id) },
      } } })).data;
      console.log(`Created version ${VERSION}`);
    }
  }

  await step("What's New", async () => {
    const locs = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data;
    const done = [];
    for (const l of locs) {
      if ((l.attributes.whatsNew || '').trim()) continue;
      await api(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: WHATS_NEW } } } });
      done.push(l.attributes.locale);
    }
    return done.length ? `set for ${done.join(', ')}` : 'already set';
  });

  const attached = await step('attach newest build', async () => {
    for (let i = 0; i < 80; i++) {
      const b = (await api(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&sort=-uploadedDate&limit=1`)).data[0];
      if (b && Number(b.attributes.version) >= BUILD && b.attributes.processingState === 'VALID') {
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
  if (!attached) process.exit(1);

  const sent = await step('submit for review', async () => {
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
  if (!sent) process.exit(1);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
