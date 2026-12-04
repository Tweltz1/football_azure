// Read-only: for every app, its App Store versions (state, attached build, What's New) and newest builds,
// plus open review submissions. Used to decide which TestFlight updates to send to App Review.
const { api } = require('./asc');
const APPS = { Curbsy: 6832274125, ToteTrack: 6832276011, 'Shop Stride': 6832729509, 'Stork View': 6823795258,
  'Hood League FF': 6823646596, 'Weltzcraft Games': 6830993432, 'Hood Protocol': 6826935314 };
(async () => {
  for (const [name, id] of Object.entries(APPS)) {
    console.log(`\n=== ${name} (${id})`);
    try {
      const vs = (await api(`/v1/apps/${id}/appStoreVersions?limit=4`)).data;
      for (const v of vs) {
        const b = (await api(`/v1/appStoreVersions/${v.id}/build`).catch(() => null))?.data;
        let wn = '';
        try {
          const l = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((x) => x.attributes.locale === 'en-US');
          wn = (l?.attributes.whatsNew || '').replace(/\s+/g, ' ').slice(0, 160);
        } catch (e) { wn = 'err'; }
        console.log(`VERSION ${v.attributes.versionString} ${v.attributes.appStoreState} release=${v.attributes.releaseType} build=${b ? b.attributes.version : '-'} created=${(v.attributes.createdDate || '').slice(0, 10)} whatsNew="${wn}"`);
      }
      const bs = await api(`/v1/builds?filter[app]=${id}&sort=-uploadedDate&limit=6&include=preReleaseVersion`);
      const pre = Object.fromEntries((bs.included || []).map((x) => [x.id, x.attributes.version]));
      for (const b of bs.data) console.log(`BUILD ${pre[b.relationships.preReleaseVersion.data?.id] || '?'} (${b.attributes.version}) ${b.attributes.processingState} uploaded=${b.attributes.uploadedDate} expired=${b.attributes.expired}`);
      const subs = (await api(`/v1/reviewSubmissions?filter[app]=${id}&filter[platform]=IOS&limit=6`)).data;
      for (const s of subs) console.log(`SUB ${s.id} ${s.attributes.state} submitted=${s.attributes.submittedDate || '-'}`);
    } catch (e) { console.log('ERR', e.message); }
  }
  console.log('\nDone.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
