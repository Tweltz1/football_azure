// Gets a new app ready to install from TestFlight: reports its name, builds and tester groups, and if it
// has no internal group yet, makes one that receives every build and adds the account holder to it.
// Never prints people's names or emails (this repo's logs are public). Env: BUNDLE, KEY_ID, ISSUER_ID, KEY_P8,
// and RENAME to change the app's name in every language of its editable version.
const crypto = require('crypto');

function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' });
  const body = b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: process.env.KEY_P8, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}
async function api(path, method = 'GET', data) {
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: data && JSON.stringify({ data }),
  });
  const text = await res.text();
  if (!res.ok) {
    const why = (() => { try { return JSON.parse(text).errors.map((e) => e.code).join(', '); } catch { return 'no details'; } })();
    throw new Error(`${method} ${path.split('?')[0]}: ${res.status} ${why}`);
  }
  return text ? JSON.parse(text) : {};
}

// What each app's TestFlight looks like next to the others. Read only. People are shown as a short code, so the
// same person has the same code in every app and nobody's email is printed.
const who = (e) => crypto.createHash('sha256').update(`${process.env.ISSUER_ID}:${(e || '').toLowerCase()}`).digest('hex').slice(0, 6);
async function compare() {
  for (const u of (await api('users?limit=50')).data) console.log(`user ${who(u.attributes.username)}: ${u.attributes.roles.join(',')}`);
  for (const app of (await api('apps?limit=50')).data) {
    console.log(`\n== ${app.attributes.name} (${app.attributes.bundleId})`);
    for (const b of (await api(`builds?filter[app]=${app.id}&sort=-uploadedDate&limit=2`)).data) {
      const d = (await api(`builds/${b.id}/buildBetaDetail`)).data.attributes;
      console.log(`build ${b.attributes.version}: ${b.attributes.processingState} expired=${b.attributes.expired} encryption=${b.attributes.usesNonExemptEncryption} minOS=${b.attributes.minOsVersion} internal=${d.internalBuildState} external=${d.externalBuildState}`);
    }
    for (const g of (await api(`betaGroups?filter[app]=${app.id}&limit=50`)).data) {
      const t = (await api(`betaGroups/${g.id}/betaTesters?limit=50`)).data;
      console.log(`group internal=${g.attributes.isInternalGroup} allBuilds=${g.attributes.hasAccessToAllBuilds}: ${t.map((x) => `${who(x.attributes.email)} ${x.attributes.inviteType} ${x.attributes.state}`).join(' | ') || 'nobody'}`);
    }
  }
}

(async () => {
  const id = process.env.BUNDLE;
  if (process.env.NAME === 'compare') return compare();
  const app = (await api(`apps?filter[bundleId]=${id}`)).data.find((a) => a.attributes.bundleId === id);
  if (!app) { console.log('record: missing (a person has to create it on appstoreconnect.apple.com)'); return; }
  console.log(`name: ${app.attributes.name}`);
  console.log(`App Store id: ${app.id}`);
  const rename = process.env.RENAME;
  if (rename) {
    const info = (await api(`apps/${app.id}/appInfos`)).data.find((i) => i.attributes.state === 'PREPARE_FOR_SUBMISSION' || i.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION');
    if (!info) throw new Error('No editable version to rename');
    for (const l of (await api(`appInfos/${info.id}/appInfoLocalizations`)).data) {
      if (l.attributes.name === rename) continue;
      const done = await api(`appInfoLocalizations/${l.id}`, 'PATCH', { type: 'appInfoLocalizations', id: l.id, attributes: { name: rename } });
      console.log(`renamed ${l.attributes.locale}: ${done.data.attributes.name}`);
    }
  }

  const builds = (await api(`builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`)).data;
  for (const b of builds) console.log(`build ${b.attributes.version}: ${b.attributes.processingState}`);
  if (!builds.length) console.log('build: none yet');

  let group = (await api(`betaGroups?filter[app]=${app.id}&limit=50`)).data.find((g) => g.attributes.isInternalGroup);
  if (!group) {
    group = (await api('betaGroups', 'POST', {
      type: 'betaGroups',
      attributes: { name: 'Team', isInternalGroup: true, hasAccessToAllBuilds: true },
      relationships: { app: { data: { type: 'apps', id: app.id } } },
    })).data;
    console.log('internal group: made');
  }
  console.log(`internal group: all builds ${group.attributes.hasAccessToAllBuilds}`);

  const testers = (await api(`betaGroups/${group.id}/betaTesters?limit=50`)).data;
  if (!testers.length) {
    const owner = (await api('users?filter[roles]=ACCOUNT_HOLDER&limit=1')).data[0];
    if (!owner) throw new Error('No account holder found');
    const { username, firstName, lastName } = owner.attributes;
    await api('betaTesters', 'POST', {
      type: 'betaTesters',
      attributes: { email: username, firstName, lastName },
      relationships: { betaGroups: { data: [{ type: 'betaGroups', id: group.id }] } },
    });
    console.log('testers: added the account holder');
  } else console.log(`testers: ${testers.length}`);
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
