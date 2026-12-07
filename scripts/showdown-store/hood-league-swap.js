// Tyler 2026-12-07 ("Change it now"): Hood League FF without the playoff league (it's its own app now, Fantasy Playoff
// Showdown, App Store 4.3). Swaps the newest build (>= MIN, PR #653) into version 1.0, takes the Playoffs paragraph out
// of the review notes and description, and says where the playoff league went. Cancels the waiting submission, resubmits.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6823646596';
const MIN = 162;
const NOTE = '\n\nPLAYOFF LEAGUE: the playoff fantasy league that was a tab in earlier builds is now its own app, Fantasy Playoff Showdown (submitted separately). In Hood League FF the Playoffs menu item only shows a card with a link to that app.';
const OLD_NOTE = /\n\nNEW IN THIS BUILD: a Playoffs tab[^]*?wagering\./;
const OLD_DESC = /\n\nPLAYOFFS: keep the season going[^]*?weekly challenges\./;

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
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=3`)).data.find((x) => x.attributes.versionString === '1.0');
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
    let notes = (d.attributes.notes || '').replace(OLD_NOTE, '');
    if (!notes.includes('PLAYOFF LEAGUE:')) notes = (notes + NOTE).slice(0, 4000);
    await api(`/v1/appStoreReviewDetails/${d.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.id, attributes: { notes } } } });
    return `${notes.length} chars, Playoffs tab paragraph removed`;
  });
  await step('description', async () => {
    const l = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((x) => x.attributes.locale === 'en-US');
    const desc = l.attributes.description || '';
    const next = desc.replace(OLD_DESC, '');
    if (next === desc) return 'no Playoffs paragraph';
    await api(`/v1/appStoreVersionLocalizations/${l.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { description: next } } } });
    return 'Playoffs paragraph removed';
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
