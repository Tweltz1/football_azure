// Hood League FF: swap build 146 (new features, Tyler chose "Swap into the waiting submissions" 2026-12-02)
// into 1.0, add one line to the review notes, pull the waiting submission and submit fresh.
const { api, step } = require('./asc');
const BUILD = '146';
const NOTE = 'The Hood League app can send optional notifications (draft room open, weekly start/sit). Notifications are opt-in from My Leagues.';
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const must = async (n, fn) => { if (!(await step(n, fn))) failed = true; };
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.hoodleague.draft')).data[0];
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0');
  console.log(`== ${app.attributes.name} 1.0: ${v.attributes.appStoreState}`);
  let build;
  for (let i = 0; i < 40 && !build; i++) {
    build = (await api(`/v1/builds?filter[app]=${app.id}&filter[version]=${BUILD}&limit=1`)).data.find((b) => b.attributes.processingState === 'VALID');
    if (!build) await sleep(15000);
  }
  if (!build) { console.log(`Build ${BUILD} not VALID yet. Nothing changed.`); return; }
  const cur = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`attached now: ${cur ? cur.attributes.version : '-'}`);
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[state]=WAITING_FOR_REVIEW,READY_FOR_REVIEW,UNRESOLVED_ISSUES&limit=5`)).data[0];
  if (open) {
    await must('pull the waiting submission', async () => {
      await api(`/v1/reviewSubmissions/${open.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: open.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 30; i++) {
        const st = (await api(`/v1/reviewSubmissions/${open.id}`)).data.attributes.state;
        if (!['CANCELING', 'WAITING_FOR_REVIEW', 'READY_FOR_REVIEW', 'UNRESOLVED_ISSUES'].includes(st)) return st;
        await sleep(6000);
      }
      throw new Error('still canceling');
    });
  }
  await must(`attach build ${BUILD}`, async () => {
    if (build.attributes.usesNonExemptEncryption == null) await api(`/v1/builds/${build.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } } } });
    await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', build.id) });
  });
  const detail = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
  await must('review notes line', async () => {
    const notes = detail.attributes.notes || '';
    if (notes.includes(NOTE)) return 'already there';
    await api(`/v1/appStoreReviewDetails/${detail.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: detail.id, attributes: { notes: `${notes.trim()}\n\n${NOTE}`.trim() } } } });
    return 'added';
  });
  if (failed) { console.log('Something above failed; NOT submitting.'); return; }
  await must('submit in a fresh submission', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', app.id) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    return (await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state;
  });
  const after = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
  console.log(`1.0 now: ${after}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
