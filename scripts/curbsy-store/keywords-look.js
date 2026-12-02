// Read-only: name, subtitle, keywords, promo text per live app + its versions.
const { api } = require('./asc');
const ids = { Curbsy: 6832274125, ToteTrack: 6832276011, 'Shop Stride': 6832729509, 'Stork View': 6823795258 };
(async () => {
  for (const [n, id] of Object.entries(ids)) {
    for (const info of (await api(`/v1/apps/${id}/appInfos`)).data) {
      for (const l of (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data)
        console.log(`KW ${n} info ${info.attributes.appStoreState} ${l.attributes.locale} name="${l.attributes.name}" subtitle="${l.attributes.subtitle}"`);
    }
    for (const v of (await api(`/v1/apps/${id}/appStoreVersions?limit=3`)).data) {
      for (const l of (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data)
        console.log(`KW ${n} v${v.attributes.versionString} ${v.attributes.appStoreState} ${l.attributes.locale} keywords="${l.attributes.keywords}" desc0="${(l.attributes.description || '').slice(0, 120).replace(/\n/g, ' ')}"`);
    }
  }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
