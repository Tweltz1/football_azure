// Tyler 2026-12-02: keyword pass for App Store search. Writes name/subtitle/keywords into each app's NEXT
// version (creates it if needed). Never submits. Apple indexes name + subtitle + keywords, so words aren't repeated.
const { api, step } = require('./asc');
const one = (type, id) => ({ data: { type, id } });
const plan = [
  { app: 6832274125, next: '1.0.1', name: 'Curbsy: Free Stuff Near Me', subtitle: 'Curb alerts and giveaways',
    keywords: 'freebies,furniture,couch,declutter,donate,reuse,yard sale,garage,moving,pickup,local,swap,treasure' },
  { app: 6832276011, next: '1.0.1', name: 'ToteTrack: QR Storage Bins', subtitle: "Know what's in every box",
    keywords: 'organizer,inventory,label,tote,garage,attic,basement,moving,packing,container,home,find,closet,shed' },
  { app: 6832729509, next: '1.1.0', name: 'Shop Stride: Grocery List', subtitle: 'Shop in aisle order, faster',
    keywords: 'shopping,route,store map,supermarket,recipe,meal plan,checklist,food,pantry,family,shared,planner' },
  { app: 6823795258, next: '1.1.1', name: 'Stork View: Baby Monitor', subtitle: 'Two-phone cam for home and car',
    keywords: 'camera,nursery,crib,car seat,carplay,video,audio,sleep,white noise,lullaby,watch,infant,newborn' },
];
(async () => {
  for (const p of plan) {
    for (const [k, max] of [['name', 30], ['subtitle', 30], ['keywords', 100]])
      if (p[k].length > max) throw new Error(`${p.name} ${k} too long (${p[k].length})`);
    await step(`${p.name}`, async () => {
      let v = (await api(`/v1/apps/${p.app}/appStoreVersions?limit=5`)).data.find((x) => x.attributes.versionString === p.next);
      if (!v) v = (await api('/v1/appStoreVersions', { method: 'POST', body: { data: { type: 'appStoreVersions',
        attributes: { platform: 'IOS', versionString: p.next }, relationships: { app: one('apps', p.app) } } } })).data;
      if (!['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED'].includes(v.attributes.appStoreState)) throw new Error(`${p.next} is ${v.attributes.appStoreState}`);
      const vl = (await api(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
      await api(`/v1/appStoreVersionLocalizations/${vl.id}`, { method: 'PATCH', body: { data: { type: 'appStoreVersionLocalizations', id: vl.id, attributes: { keywords: p.keywords } } } });
      const info = (await api(`/v1/apps/${p.app}/appInfos`)).data.find((i) => i.attributes.appStoreState !== 'READY_FOR_SALE');
      if (!info) throw new Error('no editable app info');
      const il = (await api(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'en-US');
      await api(`/v1/appInfoLocalizations/${il.id}`, { method: 'PATCH', body: { data: { type: 'appInfoLocalizations', id: il.id, attributes: { name: p.name, subtitle: p.subtitle } } } });
      return `${p.next} ${v.attributes.appStoreState}: name/subtitle/keywords set`;
    });
  }
  console.log('Done.');
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
