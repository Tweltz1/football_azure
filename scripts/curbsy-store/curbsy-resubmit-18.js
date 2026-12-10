// Curbsy 1.0.1 (build 120) sat in WAITING_FOR_REVIEW from 2026-12-04 to 12-10 while its What's New says
// "Curbsy is now for ages 18 and up" but the age rating was still 4+ (mismatch App Review can flag).
// Pulls the version back, sets the age rating override to 18+, adds a review note line, resubmits fresh.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = '6832274125';
const NOTE = '\n\nAGE RATING: Curbsy 1.0.1 is for adults only (18+). The terms, privacy policy and an age confirmation at sign-in require users to be 18 or older, so the age rating is set to 18+ to match.';

async function setAge(infoId) {
  const ar = (await api(`/v1/appInfos/${infoId}/ageRatingDeclaration`)).data;
  const patch = (attrs) => api(`/v1/ageRatingDeclarations/${ar.id}`, { method: 'PATCH', body: { data: { type: 'ageRatingDeclarations', id: ar.id, attributes: attrs } } });
  try { await patch({ ageRatingOverrideV2: 'EIGHTEEN_PLUS' }); return 'ageRatingOverrideV2=EIGHTEEN_PLUS'; }
  catch (e) { console.log('  V2 failed:', e.message.slice(0, 300)); }
  await patch({ ageRatingOverride: 'SEVENTEEN_PLUS' });
  return 'ageRatingOverride=SEVENTEEN_PLUS';
}

(async () => {
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0.1');
  console.log(`version 1.0.1: ${v.attributes.appStoreState}`);
  if (['IN_REVIEW', 'READY_FOR_SALE', 'PENDING_DEVELOPER_RELEASE'].includes(v.attributes.appStoreState)) { console.log('moving already, nothing to do'); return; }
  const editInfo = () => api(`/v1/apps/${APP}/appInfos`).then((r) => r.data.find((i) => (i.attributes.appStoreState || i.attributes.state) !== 'READY_FOR_SALE'));
  let info = await editInfo();
  const cur = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
  if (cur.ageRatingOverrideV2 === 'EIGHTEEN_PLUS' || cur.ageRatingOverride === 'SEVENTEEN_PLUS') { console.log('already 18+'); }
  if (v.attributes.appStoreState === 'WAITING_FOR_REVIEW') {
    const ok = await step('set 18+ without pulling', () => setAge(info.id));
    if (!ok) {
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
      info = await editInfo();
      await step('set 18+', () => setAge(info.id));
    }
  }
  await step('check age rating', async () => {
    info = await editInfo();
    const a = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
    return `override=${a.ageRatingOverride} v2=${a.ageRatingOverrideV2} appStoreAgeRating=${info.attributes.appStoreAgeRating}`;
  });
  await step('review notes', async () => {
    const d = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
    const notes = d.attributes.notes || '';
    if (notes.includes('AGE RATING: Curbsy')) return 'already there';
    await api(`/v1/appStoreReviewDetails/${d.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.id, attributes: { notes: (notes + NOTE).slice(0, 4000) } } } });
    return 'added';
  });
  const st = (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
  if (st === 'WAITING_FOR_REVIEW') { console.log('still waiting in original submission (age set in place)'); console.log('Done.'); return; }
  const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=UNRESOLVED_ISSUES,READY_FOR_REVIEW&limit=5`)).data;
  for (const s of open) await step('cancel leftover submission', () => api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } }).then(() => sleep(10000)));
  await step('submit in a fresh submission', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    await sleep(8000);
    return `submission ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}, version ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`;
  });
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
