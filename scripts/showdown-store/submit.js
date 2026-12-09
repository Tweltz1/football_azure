// Fantasy Playoff Showdown 1.0: attaches the newest processed build (MIN_BUILD or newer) and sends it to App Review.
// Tyler OK'd the submit 2026-12-07. Needs App Privacy published on the App Store Connect website (no API for that).
// Uses the same API key as the TestFlight upload. Prints only states, never keys.
const { api, step } = require('./asc');

const BUNDLE = 'com.weltzcraft.playoffs';
const VERSION = process.env.SHOWDOWN_VERSION || '1.0';
const BUILD = process.env.MIN_BUILD || '19'; // chat report/hide/delete + name + light/dark fixes; newer is fine
const one = (type, id) => ({ data: { type, id } });

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`App ${app.id} ${app.attributes.name}`);
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data.find((x) => x.attributes.versionString === VERSION);
  if (!v) throw new Error(`no version ${VERSION}`);
  console.log(`Version ${VERSION}: ${v.attributes.appStoreState}`);
  // Tyler 2026-12-01: swap a newer build into a version already waiting for review.
  // Pull it back (cancel the review submission) only if the attached build is older than BUILD.
  if (v.attributes.appStoreState === 'WAITING_FOR_REVIEW') {
    const attached = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
    const have = attached ? Number(attached.attributes.version) : 0;
    console.log(`Attached build: ${have}`);
    if (have >= Number(BUILD)) { console.log('Already waiting with a new enough build; nothing to do.'); return; }
    await step('pull back from review', async () => {
      const subs = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW&limit=5`)).data;
      if (!subs.length) throw new Error('no waiting submission found');
      for (const s of subs) await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 15000));
        const st = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
        const busy = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=CANCELING,WAITING_FOR_REVIEW&limit=5`)).data.length;
        console.log(`  version ${st}, submissions still canceling: ${busy}`);
        if (st !== 'WAITING_FOR_REVIEW' && !busy) return st;
      }
      throw new Error('still canceling after 10 min');
    });
    v.attributes.appStoreState = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
  }
  if (!['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED'].includes(v.attributes.appStoreState)) { console.log('Not editable now; nothing to do.'); return; }

  // A caller (submit-102.js) can refresh What's New here, once a pulled-back version is editable again.
  if (global.beforeAttach) await step("What's New (after pull back)", () => global.beforeAttach(v));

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
    // After a rejection the version stays in its old submission (UNRESOLVED_ISSUES): resubmit that one.
    const unresolved = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=UNRESOLVED_ISSUES&limit=5`)).data[0];
    const open = unresolved || (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data[0];
    const sub = open || (await api('/v1/reviewSubmissions', { method: 'POST', body: {
      data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', app.id) } },
    } })).data;
    const items = (await api(`/v1/reviewSubmissions/${sub.id}/items?limit=10`)).data;
    // A rejected item must be marked resolved (what "Resubmit to App Review" does) before the submission goes again.
    for (const it of items.filter((i) => i.attributes.state === 'REJECTED')) {
      await api(`/v1/reviewSubmissionItems/${it.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissionItems', id: it.id, attributes: { resolved: true } } } });
    }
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
