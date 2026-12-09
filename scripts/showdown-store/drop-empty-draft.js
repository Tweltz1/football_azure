// Cancels empty, never-sent review submissions (READY_FOR_REVIEW with no items) left by a failed submit try.
const { api } = require('./asc');
(async () => {
  const app = (await api('/v1/apps?filter[bundleId]=com.weltzcraft.playoffs')).data[0];
  for (const s of (await api(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[state]=READY_FOR_REVIEW&limit=10`)).data) {
    const items = (await api(`/v1/reviewSubmissions/${s.id}/items?limit=5`)).data;
    if (items.length) { console.log(`Keep ${s.id}: ${items.length} item(s)`); continue; }
    try {
      await api(`/v1/reviewSubmissions/${s.id}`, { method: 'PATCH', body: { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } } });
      console.log(`Canceled empty draft ${s.id}`);
    } catch (e) { console.log(`Could not cancel ${s.id}: ${e.message}`); }
  }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
