// Read-only: everything on Midnight Again's App Store page, and what's still empty. The review contact shows only as set or missing.
const { api } = require('./asc');

(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.midnightagain')).data[0];
  console.log(`App ${app.id} "${app.attributes.name}", content rights ${app.attributes.contentRightsDeclaration}`);
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data[0];
  const build = (await api(`/v1/appStoreVersions/${v.id}/build`)).data;
  console.log(`Version ${v.attributes.versionString}: ${v.attributes.appStoreState}, build ${build ? build.attributes.version : 'none'}, copyright "${v.attributes.copyright}", release ${v.attributes.releaseType}`);
  const loc = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
  const { description, ...rest } = loc.attributes;
  console.log(JSON.stringify(rest), `description ${(description || '').length} chars`);
  for (const s of (await api(`/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets`)).data) {
    const shots = (await api(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).data;
    console.log(`Screenshots ${s.attributes.screenshotDisplayType}: ${shots.map((x) => `${x.attributes.fileName} ${x.attributes.assetDeliveryState?.state}`).join(', ')}`);
  }
  for (const info of (await api(`/v1/apps/${app.id}/appInfos?include=primaryCategory,primarySubcategoryOne,primarySubcategoryTwo`)).data) {
    const cats = ['primaryCategory', 'primarySubcategoryOne', 'primarySubcategoryTwo'].map((k) => info.relationships[k]?.data?.id);
    console.log(`Info ${info.attributes.state}: ${cats.join(', ')}, age rating ${info.attributes.appStoreAgeRating}`);
    for (const l of (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data) console.log(' ', JSON.stringify(l.attributes));
    console.log('  age answers', JSON.stringify((await api(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes));
  }
  const d = (await api(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data.attributes;
  console.log(`Review: ${['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'].map((k) => `${k} ${d[k] ? 'set' : 'MISSING'}`).join(', ')}, notes ${(d.notes || '').length} chars, demo account ${d.demoAccountRequired}`);
  const lands = await api(`/v1/apps/${app.id}/appAvailabilityV2`).then((r) => api(`/v2/appAvailabilities/${r.data.id}/territoryAvailabilities?limit=200&include=territory`)).catch(() => null);
  if (lands) console.log(`Countries: ${lands.data.filter((t) => t.attributes.available).length} of ${lands.data.length} on, off: ${lands.data.filter((t) => !t.attributes.available).map((t) => t.relationships.territory.data.id).join(',')}`);
  const price = await api(`/v1/apps/${app.id}/appPriceSchedule?include=manualPrices`).catch(() => null);
  console.log(`Price: ${price && (price.included || []).length ? 'set' : 'MISSING'}`);
  console.log(`Submissions to App Review: ${(await api(`/v1/reviewSubmissions?filter[app]=${app.id}&limit=5`)).data.map((s) => s.attributes.state).join(', ') || 'none'}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
