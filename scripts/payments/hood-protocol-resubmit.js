// Sends the reworked Hood Protocol 1.0 back to App Review. Run ONLY after Hood Games and Hood League FF are
// approved (Apple's Extended Review warning: don't stack more submissions on the account while they wait).
// A rejected version won't resend in its UNRESOLVED_ISSUES submission, so this cancels that one and submits
// the version in a fresh one (same as hood-league-gambling.js). Env: KEY_ID, ISSUER_ID, KEY_P8.
const { api, step } = require('../curbsy-store/asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.tweltz1.hoodprotocol')).data[0];
  console.log(`== ${app.attributes.name}`);
  for (const bundle of ['com.hoodleague.games', 'com.hoodleague.draft']) {
    const other = (await api(`/v1/apps?filter[bundleId]=${bundle}`)).data[0];
    const vs = (await api(`/v1/apps/${other.id}/appStoreVersions?limit=3`)).data.map((x) => x.attributes.appStoreState);
    console.log(`${other.attributes.name}: ${vs.join(', ')}`);
    if (vs.some((s) => ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(s))) { console.log('still in review; not submitting'); return; }
  }
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString.startsWith('1.0'));
  console.log(`version ${v.attributes.versionString}: ${v.attributes.appStoreState}`);
  const send = async (sub) => {
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    return (await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state;
  };
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[state]=UNRESOLVED_ISSUES,READY_FOR_REVIEW&limit=5`)).data;
  console.log(`open submissions: ${open.map((s) => s.attributes.state).join(',') || 'none'}`);
  for (const s of open) {
    await step('cancel the rejected submission', async () => {
      await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 20; i++) {
        const st = (await api(`/v1/reviewSubmissions/${s.id}`)).data.attributes.state;
        if (!['CANCELING', 'UNRESOLVED_ISSUES', 'READY_FOR_REVIEW'].includes(st)) return st;
        await sleep(6000);
      }
      return 'still canceling';
    });
  }
  await step('submit in a fresh submission', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', app.id) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    return send(sub);
  });
  console.log('\nDone.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
