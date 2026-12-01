// Uploads Stork View's App Store screenshots (made in the simulator by backseat-view.yml with store: true)
// to the version being prepared, replacing what's there. SHOTS_DIR/iphone -> 6.9" iPhone, SHOTS_DIR/watch -> Apple Watch.
// Env: KEY_ID, ISSUER_ID, KEY_P8, SHOTS_DIR.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { api, step } = require('./asc');

const DIR = process.env.SHOTS_DIR;
const size = (file) => { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const WATCH_TYPES = { '410x502': 'APP_WATCH_ULTRA', '422x514': 'APP_WATCH_ULTRA', '416x496': 'APP_WATCH_SERIES_10', '396x484': 'APP_WATCH_SERIES_7', '368x448': 'APP_WATCH_SERIES_4' };

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.tweltz1.backseatview')).data[0];
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
  if (!v) throw new Error('no version being prepared');
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  for (const kind of ['iphone', 'watch']) {
    const dir = path.join(DIR, kind);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort() : [];
    if (!files.length) { console.log(`${kind}: no pictures`); continue; }
    const [w, h] = size(path.join(dir, files[0]));
    const type = kind === 'iphone' ? 'APP_IPHONE_67' : WATCH_TYPES[`${w}x${h}`];
    console.log(`${kind}: ${files.length} pictures ${w}x${h} -> ${type}`);
    if (!type) continue;
    const sets = await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`);
    let set = sets.data.find((s) => s.attributes.screenshotDisplayType === type);
    if (set) {
      const old = await api(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
      for (const s of old.data) await api(`/v1/appScreenshots/${s.id}`, { method: 'DELETE' });
    } else {
      set = (await api('/v1/appScreenshotSets', { method: 'POST', body: { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } } })).data;
    }
    for (const name of files) {
      await step(`${kind}/${name}`, async () => {
        const bytes = fs.readFileSync(path.join(dir, name));
        const made = (await api('/v1/appScreenshots', { method: 'POST', body: { data: { type: 'appScreenshots', attributes: { fileName: name, fileSize: bytes.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } } })).data;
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
  }
  await new Promise((r) => setTimeout(r, 30000));
  const sets = await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`);
  for (const s of sets.data) {
    const shots = await api(`/v1/appScreenshotSets/${s.id}/appScreenshots`);
    const states = {};
    for (const x of shots.data) { const st = x.attributes.assetDeliveryState?.state || '?'; states[st] = (states[st] || 0) + 1; }
    console.log(`${s.attributes.screenshotDisplayType}: ${JSON.stringify(states)}`);
  }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
