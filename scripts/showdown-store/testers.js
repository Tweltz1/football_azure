// Read-only: who can get Fantasy Playoff Showdown through TestFlight (test purchases there are free).
// Prints group kinds, public link on/off and counts only: no names, emails or links (this repo's logs are public).
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.playoffs')).data[0];
  for (const g of (await api(`/v1/apps/${app.id}/betaGroups?limit=50`)).data) {
    const a = g.attributes;
    const testers = (await api(`/v1/betaGroups/${g.id}/betaTesters?limit=200`)).data.length;
    const builds = (await api(`/v1/betaGroups/${g.id}/builds?limit=200`)).data.length;
    console.log(`Group ${a.isInternalGroup ? 'internal' : 'external'}: ${testers} testers, ${builds} builds, public link ${a.publicLinkEnabled ? `ON (limit ${a.publicLinkLimitEnabled ? a.publicLinkLimit : 'none'})` : 'off'}`);
  }
  const all = await api(`/v1/betaTesters?filter[apps]=${app.id}&limit=200`);
  console.log(`Testers in all: ${all.meta?.paging?.total ?? all.data.length}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
