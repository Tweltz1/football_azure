// Registers an App ID (BUNDLE, named NAME) in Apple's developer account if it isn't there yet, with the
// App Store Connect API key the TestFlight upload uses. For app extensions (Fantasy Playoff Showdown's
// DraftCard Live Activity). Env: BUNDLE, NAME, KEY_ID, ISSUER_ID, KEY_P8.
const crypto = require('crypto');

const API = 'https://api.appstoreconnect.apple.com/v1';
function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' });
  const body = b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: process.env.KEY_P8, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}
async function api(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
(async () => {
  const id = process.env.BUNDLE;
  const found = await api(`/bundleIds?filter[identifier]=${id}&limit=5`);
  if ((found.data || []).some((b) => b.attributes.identifier === id)) { console.log(`App ID ${id}: already registered`); return; }
  await api('/bundleIds', { method: 'POST', body: JSON.stringify({ data: { type: 'bundleIds', attributes: { identifier: id, name: process.env.NAME || id, platform: 'IOS' } } }) });
  console.log(`App ID ${id}: registered`);
})().catch((e) => { console.log(`::error::Couldn't register ${process.env.BUNDLE}: ${e.message}`); process.exit(1); });
