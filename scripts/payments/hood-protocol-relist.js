// Hood Protocol 1.0 was rejected (4.3(b) "drinking game", 1.4.3 drugs/alcohol). The app was reworked into a
// clean basement game night (PR #556). This updates the rejected 1.0 version to match: listing text, keywords,
// age rating (no alcohol/drug references), App Review notes, new iPhone + 13-inch iPad screenshots, and the newest
// build. It does NOT submit anything. Env: KEY_ID, ISSUER_ID, KEY_P8, HOOD_PROTOCOL_SHOTS.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { api, step } = require('../curbsy-store/asc');

const BUNDLE = 'com.tweltz1.hoodprotocol';
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'REJECTED', 'DEVELOPER_REJECTED', 'METADATA_REJECTED'];

const LISTING = {
  keywords: 'social deduction,hidden role,party game,bluff,game night,friends,multiplayer,bots,deduction,vote',
  promotionalText: 'Somebody at game night is a Crasher. Bluff, vote and find the Snitch before the night is over.',
  description: `It's game night in the basement. Most of the group are Crew, but a few are Crashers, and one of them is the Snitch. Talk, bluff and vote to find them before the night gets too dark.

PLAY ANY WAY
- Solo against bots on one phone.
- Nearby with friends in the same room, no internet needed.
- Online with a 4-letter room code. Empty seats fill with bots.

HOW IT PLAYS
- Each round the Host picks a Wingman and everyone votes.
- Pass Chill house rules to save the night, or Chaos rules to wreck it.
- Powers let the Host read someone's texts, check the group chat or kick someone out.
- Some Crew have a secret move: the Hype Man's vote counts twice, the DJ can call off a vote, the Roommate peeks at the next rule.
- Keep a private notebook of who you trust, and throw quick reactions at the table.

THE BASEMENT
- Hang out between rounds: video games, cornhole, pool, the couch.
- Win at cornhole or pool to earn a perk for the next vote.
- The room dresses up for Halloween, the holidays, New Year's and more.
- Unlock new looks for your character as you play and win.
- Climb the leaderboard when you sign in.

Free, no ads, no in-app purchases.`,
};

const NOTES = 'Hood Protocol 1.0 was rejected under 4.3(b) and 1.4.3. We agreed with the feedback and reworked the theme: all drinking and drug content is gone (no alcohol, bong, keg, cup games or drinking games anywhere in the app, icon or screenshots; the basement activities are video games, cornhole and pool). It is now a hidden-role social deduction game set at a basement game night, with its own rules (16-card deck, Crew specialties such as Hype Man, DJ and Roommate, basement perks earned by winning cornhole or pool), a private suspicion notebook, quick reactions, themed nights, bots, nearby play without internet, online rooms and unlockable characters. '
  + 'To try it: tap Play vs bots on the home screen to play a full game alone; no account needed. Nearby play needs two devices on the same Wi-Fi/Bluetooth; Online uses a 4-letter room code. Sign-in (Apple, Google or email) is optional and only saves wins/unlocks: person icon at the top right. Delete account is on the same screen. Free, no in-app purchases.';

// Everything not listed stays as answered; this only clears the drug/alcohol answer.
const AGE = { alcoholTobaccoOrDrugUseOrReferences: 'NONE' };

const SHOTS = [
  ['APP_IPHONE_67', process.env.HOOD_PROTOCOL_SHOTS || ''],
  ['APP_IPAD_PRO_3GEN_129', path.join(__dirname, 'store-shots', BUNDLE, 'ipad')],
];

async function uploadSet(loc, type, dir) {
  const files = dir && fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(jpg|png)$/.test(f)).sort() : [];
  if (!files.length) { console.log(`${type}: no pictures found; left as is`); return; }
  const sets = await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`);
  let set = sets.data.find((s) => s.attributes.screenshotDisplayType === type);
  if (set) {
    const old = await api(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
    for (const s of old.data) await api(`/v1/appScreenshots/${s.id}`, { method: 'DELETE' });
    console.log(`${type}: removed ${old.data.length} old pictures`);
  } else {
    set = (await api('/v1/appScreenshotSets', { method: 'POST', body: { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } } })).data;
  }
  for (const name of files) {
    await step(`${type} ${name}`, async () => {
      const bytes = fs.readFileSync(path.join(dir, name));
      const made = (await api('/v1/appScreenshots', { method: 'POST', body: { data: { type: 'appScreenshots', attributes: { fileName: name, fileSize: bytes.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } } })).data;
      for (const op of made.attributes.uploadOperations || []) {
        const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
        const res = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
        if (!res.ok) throw new Error(`upload part answered ${res.status}`);
      }
      const md5 = crypto.createHash('md5').update(bytes).digest('hex');
      await api(`/v1/appScreenshots/${made.id}`, { method: 'PATCH', body: { data: { type: 'appScreenshots', id: made.id, attributes: { uploaded: true, sourceFileChecksum: md5 } } } });
      return 'uploaded';
    });
  }
}

(async () => {
  const app = (await api(`/v1/apps?filter[bundleId]=${BUNDLE}`)).data[0];
  console.log(`== ${app.attributes.name}`);
  const versions = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data;
  versions.forEach((x) => console.log(`version ${x.attributes.versionString}: ${x.attributes.appStoreState}`));
  const v = versions.find((x) => EDITABLE.includes(x.attributes.appStoreState));
  if (!v) { console.log('no editable version; nothing changed'); return; }

  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  await step('listing text', async () => {
    if (LISTING.keywords.length > 100) throw new Error(`keywords too long (${LISTING.keywords.length})`);
    await api(`/v1/appStoreVersionLocalizations/${loc.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: LISTING } } });
    return `set (description ${LISTING.description.length} chars, keywords ${LISTING.keywords.length})`;
  });

  const infos = (await api(`/v1/apps/${app.id}/appInfos`)).data;
  for (const info of infos) {
    const state = info.attributes.appStoreState || info.attributes.state;
    if (state === 'READY_FOR_DISTRIBUTION') continue;
    await step(`age rating (${state})`, async () => {
      const decl = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data;
      await api(`/v1/ageRatingDeclarations/${decl.id}`, { method: 'PATCH', body: { data: { type: 'ageRatingDeclarations', id: decl.id, attributes: AGE } } });
      const after = (await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
      const notNone = Object.entries(after).filter(([, x]) => typeof x === 'string' && x !== 'NONE').map(([k, x]) => `${k}=${x}`);
      const yes = Object.entries(after).filter(([, x]) => x === true).map(([k]) => k);
      return `alcohol/drugs=${after.alcoholTobaccoOrDrugUseOrReferences}; other answers: ${notNone.join(', ') || 'none'}; yes: ${yes.join(', ') || 'none'}`;
    });
    await step('age rating shown', async () => (await api(`/v1/appInfos/${info.id}`)).data.attributes.appStoreAgeRating || '?');
  }

  await step('App Review notes', async () => {
    const d = await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => null);
    if (!d || !d.data) return 'no review detail found';
    await api(`/v1/appStoreReviewDetails/${d.data.id}`, { method: 'PATCH', body: { data: { type: 'appStoreReviewDetails', id: d.data.id, attributes: { notes: NOTES } } } });
    return `set (${NOTES.length} chars)`;
  });

  for (const [type, dir] of SHOTS) await uploadSet(loc, type, dir);

  await step('attach newest build', async () => {
    const b = (await api(`/v1/builds?filter[app]=${app.id}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
    if (!b) return 'no processed build yet';
    if (b.attributes.usesNonExemptEncryption === null) {
      await api(`/v1/builds/${b.id}`, { method: 'PATCH', body: { data: { type: 'builds', id: b.id, attributes: { usesNonExemptEncryption: false } } } });
    }
    const cur = await api(`/v1/appStoreVersions/${v.id}/build`).catch(() => null);
    if (cur?.data?.id === b.id) return `build ${b.attributes.version} already attached`;
    await api(`/v1/appStoreVersions/${v.id}/relationships/build`, { method: 'PATCH', body: { data: { type: 'builds', id: b.id } } });
    return `build ${b.attributes.version} (uploaded ${b.attributes.uploadedDate.slice(0, 16)})`;
  });

  await new Promise((r) => setTimeout(r, 30000));
  const sets = await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`);
  for (const s of sets.data) {
    const shots = await api(`/v1/appScreenshotSets/${s.id}/appScreenshots`);
    const states = {};
    for (const x of shots.data) { const st = x.attributes.assetDeliveryState?.state || '?'; states[st] = (states[st] || 0) + 1; }
    console.log(`${s.attributes.screenshotDisplayType}: ${JSON.stringify(states)}`);
  }
  console.log('\nDone. Nothing was submitted.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
