// Weltzcraft Games 1.0 was rejected 2026-12-04 (build 53, guideline 4: Sign in with Apple button used an Apple
// logo not from Apple Design Resources). Fixed in PR #648 (standard black button, Apple's system logo glyph) on
// top of the holiday pass (PRs #622/#623). Attaches the newest VALID build >= MIN, adds a review note about the
// fix, cancels the old UNRESOLVED_ISSUES submission and submits in a fresh one.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6830993432';
const MIN = 80; // first build with PR #648
const NOTE = '\n\nSIGN IN WITH APPLE (fix for the 1.0 build 53 rejection, guideline 4): the button is now the standard black "Sign in with Apple" button with Apple\'s own system logo (San Francisco font glyph), no custom-drawn logo and no circle around it. It shows on the Games home screen, the Party phone screen and the Tabletop screen.';

(async () => {
  let b;
  await step(`wait for build >= ${MIN}`, async () => {
    for (let i = 0; i < 60; i++) {
      b = (await api(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=1.0&sort=-uploadedDate&limit=1`)).data[0];
      if (b && Number(b.attributes.version) >= MIN && b.attributes.processingState === 'VALID') return `build ${b.attributes.version}`;
      console.log(`  newest: ${b ? b.attributes.version + ' ' + b.attributes.processingState : 'none'}`);
      await sleep(30000);
    }
    throw new Error('not processed yet');
  });
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0');
  console.log(`version 1.0: ${v.attributes.appStoreState}`);
  const att0 = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`attached build: ${att0 ? att0.attributes.version : 'none'}`);
  if (['IN_REVIEW', 'READY_FOR_SALE'].includes(v.attributes.appStoreState)) { console.log('nothing to do'); return; }
  if (v.attributes.appStoreState === 'WAITING_FOR_REVIEW') {
    if (att0 && Number(att0.attributes.version) >= MIN) { console.log('already waiting with the fixed build'); return; }
    await step('pull back from review', async () => {
      const subs = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW&limit=5`)).data;
      for (const s of subs) await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      for (let i = 0; i < 40; i++) {
        await sleep(15000);
        const st = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
        const busy = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=CANCELING,WAITING_FOR_REVIEW&limit=5`)).data.length;
        console.log(`  version ${st}, still canceling: ${busy}`);
        if (st !== 'WAITING_FOR_REVIEW' && !busy) return st;
      }
      throw new Error('still canceling');
    });
  }
  await step('attach build', async () => {
    if (b.attributes.usesNonExemptEncryption !== false)
      await api(`/v1/builds/${b.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: b.id, attributes: { usesNonExemptEncryption: false } } } });
    await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', b.id) });
    return (await api(`/v1/appStoreVersions/${v.id}/build`)).data.attributes.version;
  });
  await step('review notes', async () => {
    const d = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
    const notes = d.attributes.notes || '';
    if (notes.includes('SIGN IN WITH APPLE (fix')) return 'already there';
    await api(`/v1/appStoreReviewDetails/${d.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.id, attributes: { notes: (notes + NOTE).slice(0, 4000) } } } });
    return 'added';
  });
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
