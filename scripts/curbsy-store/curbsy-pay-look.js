// Read-only: what the Curbsy server has recorded for tips and Plus (counts only, no user ids), to check that
// purchases made in the app reach the server. Env: SUPABASE_ACCESS_TOKEN.
const REF = process.env.SUPABASE_PROJECT_ID || 'nkwedlskhnojseeroezm';
const q = async (sql) => {
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql, read_only: true }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
};
(async () => {
  if (!process.env.SUPABASE_ACCESS_TOKEN) { console.log('no SUPABASE_ACCESS_TOKEN'); return; }
  console.log('tips:', JSON.stringify(await q("select environment, product_id, count(*)::int n, max(created_at) last from public.junk_tips group by 1,2 order by 1,2")));
  console.log('plus:', JSON.stringify(await q("select environment, product_id, count(*)::int n, count(*) filter (where expires_at > now())::int active, max(updated_at) last from public.junk_plus group by 1,2")));
  console.log('members:', JSON.stringify(await q("select count(*)::int members from public.junk_members")));
  console.log('items:', JSON.stringify(await q("select status, count(*)::int n from public.junk_items group by 1")));
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
