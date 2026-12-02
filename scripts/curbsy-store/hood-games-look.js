// Read-only: Hood Games listing text (name, subtitle, description, keywords, promo), newest builds, screenshot sets.
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.hoodleague.games')).data[0];
  for (const i of (await api(`/v1/apps/${app.id}/appInfos`)).data) {
    for (const l of (await api(`/v1/appInfos/${i.id}/appInfoLocalizations`)).data)
      console.log(`INFO ${i.attributes.state} ${l.attributes.locale}: name="${l.attributes.name}" subtitle="${l.attributes.subtitle}" privacy=${l.attributes.privacyPolicyUrl}`);
  }
  const v = (await api(`/v1/apps/${app.id}/appStoreVersions?limit=3`)).data[0];
  for (const l of (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data) {
    const a = l.attributes;
    console.log(`LOC ${a.locale}\nKEYWORDS ${a.keywords}\nPROMO ${a.promotionalText}\nSUPPORT ${a.supportUrl} MARKETING ${a.marketingUrl}\nDESC>>>\n${a.description}\n<<<`);
    for (const s of (await api(`/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets`)).data) {
      const shots = (await api(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).data;
      console.log(`SHOTS ${s.attributes.screenshotDisplayType}: ${shots.length} ${shots.map((x) => x.attributes.fileName).join(',')}`);
    }
  }
  const builds = (await api(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=4`)).data;
  for (const b of builds) console.log(`BUILD ${b.attributes.version} ${b.attributes.processingState} ${b.attributes.uploadedDate}`);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
