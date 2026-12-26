// Sends an update of a live app to App Review: makes the version, attaches its newest processed build, fills
// What's New, carries the review notes and contact over from the live version, and submits.
// It does nothing to a version that is already waiting, in review or live.
// Env: BUNDLE, VERSION (1.0.1), MIN_BUILD, WHATS_NEW (lines split by |), KEY_ID, ISSUER_ID, KEY_P8.
const { api } = require('./asc');
const { BUNDLE, VERSION, MIN_BUILD, WHATS_NEW } = process.env;
const one = (type, id) => ({ data: { type, id } });
const send = (method, path, data) => api(path, { method, body: { data } });
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'];

(async () => {
  if (!WHATS_NEW?.trim()) throw new Error("What's New is empty");
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data.find((x) => x.attributes.bundleId === BUNDLE);
  const versions = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  const live = versions.find((v) => v.attributes.appStoreState === 'READY_FOR_SALE');
  if (!live) throw new Error('no live version yet: the first version goes in on the website, with its purchases');
  const build = (await api(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
  if (!build || Number(build.attributes.version) < Number(MIN_BUILD)) throw new Error(`no processed ${VERSION} build from ${MIN_BUILD} up (newest: ${build?.attributes.version || 'none'})`);

  let v = versions.find((x) => x.attributes.versionString === VERSION);
  if (v && !EDITABLE.includes(v.attributes.appStoreState)) { console.log(`${VERSION} is already ${v.attributes.appStoreState}; nothing changed`); return; }
  v ??= (await send('POST', '/v1/appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' }, relationships: { app: one('apps', app.id) } })).data;
  await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', build.id) });

  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  await send('PATCH', `/v1/appStoreVersionLocalizations/${loc.id}`, { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { whatsNew: WHATS_NEW.split('|').map((l) => l.trim()).join('\n') } });
  const sets = (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data.length;
  if (!loc.attributes.description || !sets) throw new Error(`the new version is missing its ${sets ? 'description' : 'pictures'}; not submitted`);

  const detail = async (id) => (await api(`/v1/appStoreVersions/${id}/appStoreReviewDetail`).catch(() => null))?.data;
  const now = await detail(v.id);
  if (!now?.attributes.contactEmail || !now.attributes.notes) {
    const { contactFirstName, contactLastName, contactPhone, contactEmail, demoAccountRequired, notes } = (await detail(live.id)).attributes;
    const attributes = { contactFirstName, contactLastName, contactPhone, contactEmail, demoAccountRequired, notes };
    if (now) await send('PATCH', `/v1/appStoreReviewDetails/${now.id}`, { type: 'appStoreReviewDetails', id: now.id, attributes });
    else await send('POST', '/v1/appStoreReviewDetails', { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: one('appStoreVersions', v.id) } });
  }

  const draft = (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=1`)).data[0]
    || (await send('POST', '/v1/reviewSubmissions', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: one('apps', app.id) } })).data;
  const items = (await api(`/v1/reviewSubmissions/${draft.id}/items?limit=20&include=appStoreVersion`)).data;
  if (!items.some((i) => i.relationships?.appStoreVersion?.data?.id === v.id)) {
    await send('POST', '/v1/reviewSubmissionItems', { type: 'reviewSubmissionItems', relationships: { reviewSubmission: one('reviewSubmissions', draft.id), appStoreVersion: one('appStoreVersions', v.id) } });
  }
  await send('PATCH', `/v1/reviewSubmissions/${draft.id}`, { type: 'reviewSubmissions', id: draft.id, attributes: { submitted: true } });
  await new Promise((r) => setTimeout(r, 6000));
  console.log(`SUBMITTED ${app.attributes.name} ${VERSION} (${build.attributes.version}): ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`);
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
