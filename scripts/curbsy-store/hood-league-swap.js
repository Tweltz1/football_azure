// Tyler 2026-12-05 "Yes and yes": swap the newest Hood League FF build (>= 152, Playoffs tab, PRs 597-607) into the
// version waiting for review. Adds a Playoffs paragraph to the review notes and description (no money: buy-ins,
// payouts and Venmo are website-only and hidden in the iPhone app). Cancels the waiting submission, resubmits fresh.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6823646596';
const MIN = 152;
const NOTE = '\n\nNEW IN THIS BUILD: a Playoffs tab for a free fantasy league during the NFL playoffs. Friends join with the organizer\'s link, each team gets a college bowl game to set the draft order, then they hold a snake draft of playoff-team players, follow standings by round, an NFL playoff bracket, and weekly challenges. There is no money anywhere in the app: no entry fees, buy-ins, payouts, prizes or wagering.';
const DESC = '\n\nPLAYOFFS: keep the season going in January with a playoff league. Draw bowl games for draft order, snake draft players from playoff teams, and follow standings, the NFL bracket and weekly challenges.';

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
  if (!b || Number(b.attributes.version) < MIN || b.attributes.processingState !== 'VALID') throw new Error('no build');
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=3`)).data.find((x) => x.attributes.versionString === '1.0');
  console.log(`version 1.0: ${v.attributes.appStoreState}`);
  if (v.attributes.appStoreState === 'WAITING_FOR_REVIEW') {
    const att = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
    if (att && Number(att.attributes.version) >= Number(b.attributes.version)) { console.log('already has it'); return; }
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
    return b.attributes.version;
  });
  await step('review notes', async () => {
    const d = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
    const notes = d.attributes.notes || '';
    if (notes.includes('Playoffs tab')) return 'already mention Playoffs';
    const next = (notes + NOTE).slice(0, 4000);
    await api(`/v1/appStoreReviewDetails/${d.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.id, attributes: { notes: next } } } });
    return `${next.length} chars`;
  });
  await step('description', async () => {
    const l = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((x) => x.attributes.locale === 'en-US');
    const desc = l.attributes.description || '';
    if (desc.includes('PLAYOFFS:')) return 'already there';
    if ((desc + DESC).length > 4000) return 'skipped (too long)';
    await api(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { description: desc + DESC } } } });
    return 'Playoffs paragraph added';
  });
  await step('submit', async () => {
    const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW,UNRESOLVED_ISSUES&limit=5`)).data;
    for (const s of open) await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } }).catch((e) => console.log('  cancel open:', e.message));
    if (open.length) await sleep(20000);
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    await sleep(5000);
    return `submission ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}, version ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`;
  });
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
