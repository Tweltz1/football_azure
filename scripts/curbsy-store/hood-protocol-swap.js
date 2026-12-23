// Tyler 2026-12-23 01:48Z chose "Swap in build 88 now": put the Secret Call build of Hood Protocol 1.0 into the
// version waiting for review. Checks the build is ready before pulling anything back, and stops on any failure.
const { api } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const patch = (type, id, attributes) => api(`/v1/${type}/${id}`, { method: 'PATCH', body: { data: { type, id, attributes } } });
const APP = '6826935314';
const BUILD = '88';
const NOTE = '\n\nNEW IN THIS BUILD: The Secret Call. When a game starts, each phone rings inside the app. Tap Answer and hold the phone to your ear, and the iPhone\'s own voice tells only that player which side they are on. "Read it instead" shows it on screen. To see it: start a practice game against computer players. It is not a real phone call. The microphone usage text is there because the earpiece needs the play-and-record audio mode; the app never records or listens.';
const DESC = '\n\nTHE SECRET CALL: every phone rings when the game starts. Hold yours to your ear, and a voice tells only you which side you\'re on.';
const subsIn = async (states) => (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=${states}&limit=5`)).data;

(async () => {
  let b;
  for (let i = 0; i < 40; i++) {
    b = (await api(`/v1/builds?filter[app]=${APP}&filter[version]=${BUILD}&limit=1`)).data[0];
    if (b && b.attributes.processingState === 'VALID') break;
    console.log(`build ${BUILD}: ${b ? b.attributes.processingState : 'not there yet'}`);
    await sleep(15000);
  }
  if (!b || b.attributes.processingState !== 'VALID') throw new Error(`build ${BUILD} is not ready; nothing changed`);
  console.log(`build ${BUILD} ready`);
  const v = (await api(`/v1/apps/${APP}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0');
  const state = async () => (await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState;
  const st = v.attributes.appStoreState;
  const att = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`version 1.0: ${st}, build ${att ? att.attributes.version : 'none'}`);
  if (st === 'WAITING_FOR_REVIEW') {
    if (att && att.attributes.version === BUILD) { console.log('already waiting with this build'); return; }
    for (const s of await subsIn('WAITING_FOR_REVIEW')) await patch('reviewSubmissions', s.id, { canceled: true });
    let now = st;
    for (let i = 0; i < 40; i++) {
      await sleep(10000);
      now = await state();
      if (now !== 'WAITING_FOR_REVIEW' && !(await subsIn('CANCELING,WAITING_FOR_REVIEW')).length) break;
    }
    console.log(`pulled back: version ${now}`);
    if (now === 'WAITING_FOR_REVIEW') throw new Error('still waiting after cancel');
  } else if (!['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED'].includes(st)) throw new Error(`version is ${st}; nothing changed`);
  if (b.attributes.usesNonExemptEncryption !== false) await patch('builds', b.id, { usesNonExemptEncryption: false });
  await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', b.id) });
  console.log(`attached build ${BUILD}`);
  const d = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
  const notes = d.attributes.notes || '';
  if (!notes.includes('The Secret Call')) {
    if ((notes + NOTE).length > 4000) throw new Error('review notes too long');
    await patch('appStoreReviewDetails', d.id, { notes: notes + NOTE });
  }
  console.log('review notes mention the Secret Call');
  const l = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((x) => x.attributes.locale === 'en-US');
  const desc = l.attributes.description || '';
  if (!desc.includes('SECRET CALL') && (desc + DESC).length <= 4000) await patch('appStoreVersionLocalizations', l.id, { description: desc + DESC });
  console.log('description done');
  for (const s of await subsIn('READY_FOR_REVIEW,UNRESOLVED_ISSUES')) { await patch('reviewSubmissions', s.id, { canceled: true }); await sleep(15000); }
  const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP) } } } })).data;
  await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
  await patch('reviewSubmissions', sub.id, { submitted: true });
  await sleep(5000);
  console.log(`submission ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}, version ${await state()}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
