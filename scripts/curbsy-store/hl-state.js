// Read-only: Hood League FF submission state.
const { api } = require('./asc');
(async () => {
  const subs = (await api('/v1/reviewSubmissions?filter[app]=6823646596&limit=4')).data;
  for (const s of subs) console.log(`SUB ${s.id} ${s.attributes.state} submitted=${s.attributes.submittedDate}`);
  const v = (await api('/v1/apps/6823646596/appStoreVersions?limit=1')).data[0];
  console.log(`VERSION ${v.attributes.versionString} ${v.attributes.appStoreState}`);
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
