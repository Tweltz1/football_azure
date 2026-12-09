// Read-only: is Fantasy Playoff Showdown offered in mainland China (territory CHN)?
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.playoffs')).data[0];
  const av = (await api(`/v1/apps/${app.id}/appAvailabilityV2`)).data;
  console.log(`Available in new territories: ${av.attributes.availableInNewTerritories}`);
  let url = `/v2/appAvailabilities/${av.id}/territoryAvailabilities?limit=200&include=territory`;
  let on = 0; let chn = 'not listed';
  while (url) {
    const r = await api(url);
    for (const t of r.data) {
      const code = t.relationships?.territory?.data?.id;
      if (t.attributes.available) on += 1;
      if (code === 'CHN') chn = t.attributes.available ? 'AVAILABLE' : 'off';
    }
    url = r.links?.next ? r.links.next.replace(/^https:\/\/api\.appstoreconnect\.apple\.com/, '') : null;
  }
  console.log(`Territories on: ${on}. Mainland China: ${chn}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
