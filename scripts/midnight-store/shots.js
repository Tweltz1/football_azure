// Uploads Midnight Again's App Store pictures (made by midnight-again/tools/store-shots.cjs) as the 6.9" iPhone set,
// replacing what's there. Doesn't submit anything. Env: KEY_ID, ISSUER_ID, KEY_P8.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { api, step } = require('./asc');

const DIR = path.join(__dirname, 'shots', 'iphone');
const TYPE = 'APP_IPHONE_67';
const one = (type, id) => ({ data: { type, id } });

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.midnightagain')).data[0];
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
  if (!v) throw new Error('no version being prepared');
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  let set = (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data.find((s) => s.attributes.screenshotDisplayType === TYPE);
  if (set) for (const s of (await api(`/v1/appScreenshotSets/${set.id}/appScreenshots`)).data) await api(`/v1/appScreenshots/${s.id}`, { method: 'DELETE' });
  else set = (await api('/v1/appScreenshotSets', { method: 'POST', body: { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: TYPE }, relationships: { appStoreVersionLocalization: one('appStoreVersionLocalizations', loc.id) } } } })).data;
  for (const name of fs.readdirSync(DIR).filter((f) => f.endsWith('.jpg')).sort()) {
    await step(name, async () => {
      const bytes = fs.readFileSync(path.join(DIR, name));
      const made = (await api('/v1/appScreenshots', { method: 'POST', body: { data: { type: 'appScreenshots', attributes: { fileName: name, fileSize: bytes.length }, relationships: { appScreenshotSet: one('appScreenshotSets', set.id) } } } })).data;
      for (const op of made.attributes.uploadOperations || []) {
        const headers = Object.fromEntries((op.requestHeaders || []).map((x) => [x.name, x.value]));
        const res = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
        if (!res.ok) throw new Error(`upload part answered ${res.status}`);
      }
      const md5 = crypto.createHash('md5').update(bytes).digest('hex');
      await api(`/v1/appScreenshots/${made.id}`, { method: 'PATCH', body: { data: { type: 'appScreenshots', id: made.id, attributes: { uploaded: true, sourceFileChecksum: md5 } } } });
      return 'uploaded';
    });
  }
  await new Promise((r) => setTimeout(r, 40000)); // Apple checks each picture; look.js then prints the result
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
