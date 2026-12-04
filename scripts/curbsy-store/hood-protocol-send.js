// Tyler 2026-12-04 18:57Z "Go ahead with hood protocol": send the reworked Hood Protocol 1.0 to App Review now,
// without waiting for Hood Games / Hood League FF (overrides the gate in scripts/payments/hood-protocol-resubmit.js).
// Checks build 67 (cornhole + pool rework, shots OK'd 2026-12-02) is attached, cancels the old rejected
// UNRESOLVED_ISSUES submission and submits in a fresh one.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6826935314';
const BUILD = 67;

(async () => {
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0');
  console.log(`version 1.0: ${v.attributes.appStoreState}`);
  if (['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(v.attributes.appStoreState)) { console.log('already in review'); return; }
  const b = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`attached build: ${b ? b.attributes.version : 'none'}`);
  if (!b || Number(b.attributes.version) !== BUILD) throw new Error(`expected build ${BUILD} attached`);
  const ar = (await api(`/v1/appStoreVersions/${v.id}/ageRatingDeclaration`).catch(() => null))?.data?.attributes || {};
  console.log(`age rating alcohol/drugs: ${ar.alcoholTobaccoOrDrugUseOrReferences}, gambling sim: ${ar.gamblingSimulated}`);
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=UNRESOLVED_ISSUES,READY_FOR_REVIEW&limit=5`)).data;
  console.log(`open submissions: ${open.map((s) => s.attributes.state).join(',') || 'none'}`);
  for (const s of open) {
    await step('cancel old submission', async () => {
      await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 30; i++) {
        const st = (await api(`/v1/reviewSubmissions/${s.id}`)).data.attributes.state;
        if (!['CANCELING', 'UNRESOLVED_ISSUES', 'READY_FOR_REVIEW'].includes(st)) return st;
        await sleep(6000);
      }
      return 'still canceling';
    });
  }
  await step('submit in a fresh submission', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    await sleep(5000);
    return `submission ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}, version ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`;
  });
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
