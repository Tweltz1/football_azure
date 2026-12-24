// Fantasy Playoff Showdown 1.0.8: the first version that sells something (League Pass and three team packs).
// Makes the version, attaches the newest 1.0.8 build, corrects the listing and review notes (both used to say the app
// sells nothing), and puts the version and the four purchases in ONE review submission, as Apple requires for an app's
// first purchases. Tyler 2026-12-24: "Push the update". Prints states only, never keys, notes or contacts.
// MODE=look (default) changes nothing; `submit` in submit-108.txt does the work.
const fs = require('fs');
const path = require('path');
const { api } = require('./asc');

const APP = '6843855410';
const VERSION = '1.0.8';
const MIN_BUILD = 104;
const PRODUCTS = ['leaguepass', 'pack.fire', 'pack.ice', 'pack.party'].map((p) => `com.weltzcraft.playoffs.${p}`);
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'];
const SUBMIT = fs.readFileSync(path.join(__dirname, 'submit-108.txt'), 'utf8').trim() === 'submit';
const WHATS_NEW = [
  'League Pass, for organizers: five draft room looks, savage roasts, a season recap video and a trophy case for your whole league',
  'Team packs: animated team pictures, walk-up effects and Lock Screen cards',
  'Draft time, pick timer and draft order are now on one Setup page',
  'Start next season with the same league and teams',
  'Choosing PPR now always counts 1 point per catch',
].join('\n');
const SOLD = 'Fantasy Playoff Showdown is free to play, with no ads. Optional purchases: League Pass adds extras for a whole league, and team packs add looks for your team. They never change scoring or results.';
const NOTE = `New in ${VERSION}: optional in-app purchases. They are looks and extras only and never change scoring or results. There is still no wagering, no entry fee and no prize in the app.
- League Pass (consumable, one per league): sign in, start a league (Leagues > Start a league), then More > League Pass.
- Team packs (kept by the account): in a league where you have a team, My team > Team packs. Restore purchases is in Account.`;

const one = (type, id) => ({ data: { type, id } });
const send = (method, url, type, id, attributes, relationships) => api(url, { method, body: { data: { type, ...(id ? { id } : {}), ...(attributes ? { attributes } : {}), ...(relationships ? { relationships } : {}) } } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sentences = (text) => String(text || '').split(/(?<=[.!?])\s+|\n/).filter((s) => /purchase|payment|\bads\b|\bfree\b/i.test(s));

// Lines that say nothing is sold: replaced in the listing, removed from the notes.
const fixDescription = (d) => {
  if (d.includes(SOLD)) return d;
  const next = d.replace(/Fantasy Playoff Showdown is free with no ads or in-app purchases\./, SOLD);
  if (/no ads or in-app purchases/i.test(next)) throw new Error('the description still says nothing is sold');
  return next.includes(SOLD) ? next : `${next.trim()}\n\n${SOLD}`;
};
const fixNotes = (n) => {
  const next = n.replace(/There are no payments, wagering, prizes, ads or in-app purchases in the app\./, 'There is no wagering, and there are no entry fees, prizes or ads in the app.');
  if (/no [^.]*in-app purchases/i.test(next)) throw new Error('the review notes still say nothing is sold');
  return next.includes(`New in ${VERSION}:`) ? next : `${NOTE}\n\n${next}`.slice(0, 4000);
};

(async () => {
  const versions = (await api(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
  let v = versions.find((x) => x.attributes.versionString === VERSION);
  const live = versions.find((x) => x.attributes.appStoreState === 'READY_FOR_SALE');
  console.log(`${VERSION}: ${v ? v.attributes.appStoreState : 'not made yet'}; live: ${live?.attributes.versionString}`);
  const build = (await api(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${VERSION}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
  if (!build || Number(build.attributes.version) < MIN_BUILD) throw new Error(`no processed build ${MIN_BUILD} or newer`);
  console.log(`Build ${build.attributes.version} is ready`);
  const iaps = (await api(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`)).data.filter((x) => PRODUCTS.includes(x.attributes.productId));
  if (iaps.length !== PRODUCTS.length) throw new Error(`found ${iaps.length} of ${PRODUCTS.length} purchases`);
  const drafts = [];
  for (const x of iaps) {
    const list = (await api(`/v2/inAppPurchases/${x.id}/versions?limit=10`)).data;
    console.log(`${x.attributes.productId}: ${x.attributes.state}, versions ${list.map((i) => i.attributes.state).join(', ') || 'none'}`);
    const draft = list.find((i) => ['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW'].includes(i.attributes.state));
    if (draft) drafts.push(draft);
  }
  for (const s of (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=10`)).data) console.log(`Submission ${s.attributes.state}`);

  const text = (await api(`/v1/appStoreVersions/${(v || live).id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  console.log('Listing says:', sentences(text.attributes.description));
  const old = (await api(`/v1/appStoreVersions/${live.id}/appStoreReviewDetail`)).data;
  const description = fixDescription(text.attributes.description);
  const notes = fixNotes(old.attributes.notes || '');
  console.log(`Notes for the reviewer: ${notes.length} letters; contact set: ${!!old.attributes.contactEmail}`);
  if (drafts.length !== PRODUCTS.length) throw new Error(`only ${drafts.length} purchases have a draft to send`);
  if (!SUBMIT) { console.log('Look only, nothing changed.'); return; }

  if (!v) v = (await send('POST', '/v1/appStoreVersions', 'appStoreVersions', null, { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' }, { app: one('apps', APP) })).data;
  if (!EDITABLE.includes(v.attributes.appStoreState)) { console.log(`${VERSION} is ${v.attributes.appStoreState}; left alone.`); return; }
  if (build.attributes.usesNonExemptEncryption !== false) await send('PATCH', `/v1/builds/${build.id}`, 'builds', build.id, { usesNonExemptEncryption: false });
  await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: one('builds', build.id) });
  console.log(`Attached build ${build.attributes.version}`);
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  await send('PATCH', `/v1/appStoreVersionLocalizations/${loc.id}`, 'appStoreVersionLocalizations', loc.id, { whatsNew: WHATS_NEW, description });
  console.log("What's New and description saved");
  const detail = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => null))?.data;
  const o = old.attributes;
  const attributes = { notes, demoAccountRequired: !!o.demoAccountRequired };
  for (const k of ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail', 'demoAccountName', 'demoAccountPassword']) if (o[k]) attributes[k] = o[k];
  if (detail) await send('PATCH', `/v1/appStoreReviewDetails/${detail.id}`, 'appStoreReviewDetails', detail.id, attributes);
  else await send('POST', '/v1/appStoreReviewDetails', 'appStoreReviewDetails', null, attributes, { appStoreVersion: one('appStoreVersions', v.id) });
  console.log('Reviewer notes saved');

  const open = (await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data[0];
  const sub = open || (await send('POST', '/v1/reviewSubmissions', 'reviewSubmissions', null, { platform: 'IOS' }, { app: one('apps', APP) })).data;
  const add = async (what, rel) => {
    try { await send('POST', '/v1/reviewSubmissionItems', 'reviewSubmissionItems', null, null, { reviewSubmission: one('reviewSubmissions', sub.id), ...rel }); console.log(`Added ${what}`); }
    catch (e) { if (!open || e.status !== 409) throw e; console.log(`${what}: ${e.message.slice(0, 300)}`); }
  };
  await add(`version ${VERSION}`, { appStoreVersion: one('appStoreVersions', v.id) });
  for (const d of drafts) await add('a purchase', { inAppPurchaseVersion: one('inAppPurchaseVersions', d.id) });
  // Never send the version without its purchases: the app would offer things nobody can buy.
  const items = (await api(`/v1/reviewSubmissions/${sub.id}/items?limit=50`)).data;
  console.log(`Items in the submission: ${items.length}`);
  if (items.length !== 1 + PRODUCTS.length) throw new Error('not everything is in the submission, so it was NOT sent');
  await send('PATCH', `/v1/reviewSubmissions/${sub.id}`, 'reviewSubmissions', sub.id, { submitted: true });
  await sleep(10000);
  console.log(`Submission: ${(await api(`/v1/reviewSubmissions/${sub.id}`)).data.attributes.state}`);
  console.log(`Version ${VERSION}: ${(await api(`/v1/appStoreVersions/${v.id}`)).data.attributes.appStoreState}`);
  for (const x of (await api(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`)).data) console.log(`${x.attributes.productId}: ${x.attributes.state}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
