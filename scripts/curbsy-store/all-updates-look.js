// Read-only (2026-12-11 "push updates for all apps"): every app in the account: App Store versions (state, build,
// release type, What's New start), newest 8 builds with their version + processing state, and open review submissions.
const { api } = require('./asc');
(async () => {
  const apps = (await api('/v1/apps?limit=50')).data;
  for (const a of apps) {
    const id = a.id;
    console.log(`\n=== ${a.attributes.name} (${id}, ${a.attributes.bundleId})`);
    try {
      const vs = (await api(`/v1/apps/${id}/appStoreVersions?limit=4`)).data;
      for (const v of vs) {
        const b = (await api(`/v1/appStoreVersions/${v.id}/build`).catch(() => null))?.data;
        let wn = '';
        try {
          const l = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((x) => x.attributes.locale === 'en-US');
          wn = (l?.attributes.whatsNew || '').replace(/\s+/g, ' ').slice(0, 120);
        } catch (e) { wn = 'err'; }
        console.log(`VERSION ${v.attributes.versionString} ${v.attributes.appStoreState} release=${v.attributes.releaseType} build=${b ? b.attributes.version : '-'} created=${(v.attributes.createdDate || '').slice(0, 16)} whatsNew="${wn}"`);
      }
      const bs = await api(`/v1/builds?filter[app]=${id}&sort=-uploadedDate&limit=8&include=preReleaseVersion`);
      const pre = Object.fromEntries((bs.included || []).map((x) => [x.id, x.attributes.version]));
      for (const b of bs.data) console.log(`BUILD ${pre[b.relationships.preReleaseVersion.data?.id] || '?'} (${b.attributes.version}) ${b.attributes.processingState} uploaded=${(b.attributes.uploadedDate || '').slice(0, 16)} expired=${b.attributes.expired} enc=${b.attributes.usesNonExemptEncryption}`);
      const subs = (await api(`/v1/reviewSubmissions?filter[app]=${id}&filter[platform]=IOS&limit=6`)).data;
      for (const s of subs) if (s.attributes.state !== 'COMPLETE') console.log(`SUB ${s.id} ${s.attributes.state} submitted=${s.attributes.submittedDate || '-'}`);
    } catch (e) { console.log('ERR', e.message); }
  }
  console.log('\nDone.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
