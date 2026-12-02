// Read-only: every app on the account, its newest App Store version state, and whether it's sold in the US.
const { api } = require('./asc');
(async () => {
  for (const app of (await api('/v1/apps?limit=50')).data) {
    const vs = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=3`)).data;
    const states = vs.map((v) => `${v.attributes.versionString}:${v.attributes.appStoreState}`).join(' ');
    let us = '?';
    try {
      const av = await api(`/v2/appAvailabilities/${app.id}/territoryAvailabilities?filter[territory]=USA&limit=1`).catch(() => null);
      us = av && av.data[0] ? `${av.data[0].attributes.available} ${av.data[0].attributes.contentStatuses || ''}` : 'no availability record';
    } catch (e) { us = 'err ' + e.message; }
    console.log(`APP ${app.attributes.name} | id ${app.id} | ${states} | US ${us}`);
  }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
