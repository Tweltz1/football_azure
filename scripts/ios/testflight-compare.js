// Compares who can install which TestFlight builds, across apps, to find why an app doesn't show up for a
// tester. People appear only as short salted codes (this repo's logs are public): the same code is the same
// Apple account. Env: BUNDLES (comma separated), KEY_ID, ISSUER_ID, KEY_P8.
const crypto = require('crypto');

const salt = crypto.randomBytes(16);
const who = (email) => (email ? crypto.createHmac('sha256', salt).update(email.toLowerCase()).digest('hex').slice(0, 6) : 'none');
function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' });
  const body = b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: process.env.KEY_P8, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}
async function api(path) {
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, { headers: { Authorization: `Bearer ${token()}` } });
  const text = await res.text();
  if (!res.ok) return { data: [], error: `${res.status} ${(() => { try { return JSON.parse(text).errors.map((e) => e.code).join(', '); } catch { return ''; } })()}` };
  return JSON.parse(text);
}

(async () => {
  const users = await api('users?limit=50');
  for (const u of users.data) console.log(`team member ${who(u.attributes.username)}: ${u.attributes.roles.join(', ')}, all apps ${u.attributes.allAppsVisible}`);
  if (users.error) console.log(`team members: ${users.error}`);
  for (const id of process.env.BUNDLES.split(',')) {
    const app = (await api(`apps?filter[bundleId]=${id}`)).data.find((a) => a.attributes.bundleId === id);
    console.log(`\n== ${id}: ${app ? app.attributes.name : 'no record'}`);
    if (!app) continue;
    const builds = await api(`builds?filter[app]=${app.id}&sort=-uploadedDate&limit=3&include=buildBetaDetail`);
    for (const b of builds.data) {
      const d = (builds.included || []).find((i) => i.type === 'buildBetaDetails' && i.id === b.relationships.buildBetaDetail?.data?.id);
      console.log(`build ${b.attributes.version}: ${b.attributes.processingState}, internal ${d?.attributes.internalBuildState}, encryption ${b.attributes.usesNonExemptEncryption}, expired ${b.attributes.expired}, needs iOS ${b.attributes.minOsVersion}`);
    }
    for (const g of (await api(`betaGroups?filter[app]=${app.id}&limit=20`)).data) {
      const a = g.attributes;
      const testers = await api(`betaGroups/${g.id}/betaTesters?limit=50`);
      const own = await api(`betaGroups/${g.id}/builds?limit=3`);
      console.log(`group "${a.isInternalGroup ? 'internal' : 'external'}": all builds ${a.hasAccessToAllBuilds}, builds ${own.error || own.data.length}, testers ${testers.error || testers.data.map((t) => `${who(t.attributes.email)} ${t.attributes.state || ''} ${t.attributes.inviteType || ''}`.trim()).join(' | ') || 'none'}`);
    }
  }
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
