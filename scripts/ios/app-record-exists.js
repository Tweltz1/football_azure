// Says whether the App Store Connect app record for BUNDLE exists yet (a person has to create it on
// the website; Apple's API can't). Prints "record: exists" or "record: missing"; with REQUIRE=1 a
// missing record fails the step. Env: BUNDLE, KEY_ID, ISSUER_ID, KEY_P8.
const crypto = require('crypto');

function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' });
  const body = b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: process.env.KEY_P8, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}
(async () => {
  const id = process.env.BUNDLE;
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1/apps?filter[bundleId]=${id}&fields[apps]=name,bundleId`, { headers: { Authorization: `Bearer ${token()}` } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  const app = (JSON.parse(text).data || []).find((a) => a.attributes.bundleId === id);
  if (app) { console.log(`record: exists (${app.attributes.name})`); return; }
  console.log('record: missing');
  if (process.env.REQUIRE) { console.log(`::error::No App Store Connect app record for ${id} yet. Create it on appstoreconnect.apple.com, then run this again.`); process.exit(1); }
})().catch((e) => { console.log(`::error::Couldn't check the app record: ${e.message}`); process.exit(1); });
