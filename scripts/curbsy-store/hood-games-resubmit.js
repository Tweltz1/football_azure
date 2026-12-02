// Hood Games -> "Weltzcraft Games" resubmit with the Block button (Tyler chose "Build Block and resubmit now", 2026-12-02).
// 1. Waits for a VALID build newer than MIN_BUILD. 2. Pulls the waiting 1.0 submission. 3. Renames the listing,
// swaps description text, replaces iPhone + iPad screenshots, attaches the new build, writes review notes.
// 4. Uploads Tyler's screen recording (URL in hood-games/video-url.txt) as an App Review attachment. 5. Submits fresh.
// Nothing is pulled from review until the build and the video are both ready.
const fs = require('fs');
const path = require('path');
const { api, step } = require('./asc');
const DIR = path.join(__dirname, 'hood-games');
const MIN_BUILD = 69;
const NAME = 'Weltzcraft Games';
const one = (type, id) => ({ data: { type, id } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOTES = fs.readFileSync(path.join(DIR, 'review-notes.txt'), 'utf8').trim();
const videoUrlFile = path.join(DIR, 'video-url.txt');
const VIDEO_URL = fs.existsSync(videoUrlFile) ? fs.readFileSync(videoUrlFile, 'utf8').trim() : '';

async function upload(createType, attrs, rel, bytes) {
  const made = (await api(`/v1/${createType}`, { method: 'POST', body: { data: { type: createType, attributes: { ...attrs, fileSize: bytes.length }, relationships: rel } } })).data;
  for (const op of made.attributes.uploadOperations || []) {
    const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
    const res = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
    if (!res.ok) throw new Error(`upload part answered ${res.status}`);
  }
  const md5 = require('crypto').createHash('md5').update(bytes).digest('hex');
  await api(`/v1/${createType}/${made.id}`, { method: 'PATCH', body: { data: { type: createType, id: made.id, attributes: { uploaded: true, sourceFileChecksum: md5 } } } });
  return made.id;
}

let failed = false;
const must = async (n, fn) => { if (!(await step(n, fn))) failed = true; };

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.hoodleague.games')).data[0];
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === '1.0');
  console.log(`== ${app.attributes.name} 1.0: ${v.attributes.appStoreState}`);

  const build = (await api(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`)).data
    .find((b) => Number(b.attributes.version) >= MIN_BUILD && b.attributes.processingState === 'VALID');
  if (!build) { console.log(`No VALID build >= ${MIN_BUILD} yet. Nothing changed.`); return; }
  console.log(`build ${build.attributes.version} ready`);
  if (!VIDEO_URL) { console.log('No video yet (hood-games/video-url.txt). Nothing changed.'); return; }
  // A draft-release asset (private to the repo's writers), read with the workflow token.
  const vres = await fetch(VIDEO_URL, { headers: VIDEO_URL.includes('api.github.com') ? { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: 'application/octet-stream' } : {} });
  const video = Buffer.from(await vres.arrayBuffer());
  if (video.length < 100000) throw new Error(`video download too small (${video.length} bytes)`);
  console.log(`video ${(video.length / 1e6).toFixed(1)} MB`);

  // Pull the waiting submission so the version can be edited.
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

  const info = (await api(`/v1/apps/${app.id}/appInfos`)).data.find((i) => i.attributes.state !== 'READY_FOR_DISTRIBUTION');
  const infoLoc = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  await must(`App Store name -> ${NAME}`, () => api(`/v1/appInfoLocalizations/${infoLoc.id}`, { method: 'PATCH', body: { data: { type: 'appInfoLocalizations', id: infoLoc.id, attributes: { name: NAME } } } }));

  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  const desc = loc.attributes.description.replace(/Hood Games/g, NAME);
  await must('description uses the new name', () => api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { description: desc } } } }));

  for (const [type, dir] of [['APP_IPHONE_67', path.join(DIR, 'shots')], ['APP_IPAD_PRO_3GEN_129', path.join(DIR, 'shots', 'ipad')]]) {
    await must(`screenshots ${type}`, async () => {
      const sets = (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data;
      let set = sets.find((s) => s.attributes.screenshotDisplayType === type);
      if (set) for (const s of (await api(`/v1/appScreenshotSets/${set.id}/appScreenshots`)).data) await api(`/v1/appScreenshots/${s.id}`, { method: 'DELETE' });
      else set = (await api('/v1/appScreenshotSets', { method: 'POST', body: { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type }, relationships: { appStoreVersionLocalization: one('appStoreVersionLocalizations', loc.id) } } } })).data;
      const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort();
      for (const f of files) await upload('appScreenshots', { fileName: f }, { appScreenshotSet: one('appScreenshotSets', set.id) }, fs.readFileSync(path.join(dir, f)));
      return `${files.length} uploaded`;
    });
  }

  await must(`attach build ${build.attributes.version}`, async () => {
    if (build.attributes.usesNonExemptEncryption == null) await api(`/v1/builds/${build.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } } } });
    await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', build.id) });
  });

  const detail = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
  await must(`review notes (${NOTES.length} chars)`, () => api(`/v1/appStoreReviewDetails/${detail.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: detail.id, attributes: { notes: NOTES } } } }));
  await must('screen recording as App Review attachment', async () => {
    for (const a of (await api(`/v1/appStoreReviewDetails/${detail.id}/appStoreReviewAttachments`)).data) await api(`/v1/appStoreReviewAttachments/${a.id}`, { method: 'DELETE' });
    const ext = (process.env.VIDEO_EXT || (fs.existsSync(path.join(DIR, 'video-ext.txt')) ? fs.readFileSync(path.join(DIR, 'video-ext.txt'), 'utf8').trim() : 'mov'));
    const id = await upload('appStoreReviewAttachments', { fileName: `weltzcraft-games-recording.${ext}` }, { appStoreReviewDetail: one('appStoreReviewDetails', detail.id) }, video);
    for (let i = 0; i < 40; i++) {
      const st = (await api(`/v1/appStoreReviewAttachments/${id}`)).data.attributes.assetDeliveryState?.state;
      if (st === 'COMPLETE') return st;
      if (st === 'FAILED') throw new Error('Apple could not process the video');
      await sleep(6000);
    }
    return 'still processing';
  });

  if (failed) { console.log('Something above failed; NOT submitting. Fix and push again.'); return; }
  // Give the screenshots a moment to process, then submit in a fresh submission.
  await sleep(30000);
  await must('submit in a fresh submission', async () => {
    const sub = (await api('/v1/reviewSubmissions', { method: 'POST', body: { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', app.id) } } } })).data;
    await api('/v1/reviewSubmissionItems', { method: 'POST', body: { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', v.id) } } } });
    await api(`/v1/reviewSubmissions/${sub.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } } });
    return (await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state;
  });
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
