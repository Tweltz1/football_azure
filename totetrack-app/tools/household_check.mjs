// ToteTrack household sharing check on the live Supabase project, in two parts.
//
// Part 1 (real households, READ-ONLY): for every household people have set up, checks that each member is
// linked to the owner, that the database would let that member read the owner's shared totes (run as that
// member inside a read-only transaction that is thrown away), and that the app would show them as a covered
// member. Prints counts and yes/no only, never names, emails or account ids (Actions logs are public).
//
// Part 2 (throwaway accounts): an owner and two family members in a test household. Totes and items added or
// changed by any one of them must show up for the other two. All three accounts are deleted at the end.
//
// Needs SB_URL, SB_ANON, SB_SERVICE, SUPABASE_ACCESS_TOKEN and REF.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const { SB_URL, SB_ANON, SB_SERVICE, SUPABASE_ACCESS_TOKEN, REF } = process.env;
let fails = 0;
const ok = (cond, what, extra = '') => {
  console.log(redact(`${cond ? 'PASS' : 'FAIL'}  ${what}${extra !== '' && extra != null ? `  (${extra})` : ''}`));
  if (!cond) fails++;
};

// Runs SQL through the Supabase Management API. Every statement here only reads.
async function sql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`SQL ${res.status}: ${redact(text).slice(0, 300)}`);
  return JSON.parse(text);
}
// Runs one read as a given person, with the database's row rules applied exactly as for their phone. It runs in a
// block that always ends by raising an error, so the whole thing is rolled back; the answer rides out in the
// error message. Nothing can be saved.
async function asMember(uid, selectJson) {
  const claims = JSON.stringify({ sub: uid, role: 'authenticated' });
  const q = `do $$ declare out text; begin
    perform set_config('request.jwt.claims', ${lit(claims)}, true);
    perform set_config('role', 'authenticated', true);
    execute ${lit(selectJson)} into out;
    raise exception 'RESULT:%', out;
  end $$;`;
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: q }),
  });
  const text = await res.text();
  let msg = text;
  try {
    msg = JSON.parse(text).message ?? text;
  } catch {}
  const m = String(msg).match(/RESULT:(\{[^}]*\})/);
  if (!m) throw new Error(`member read failed: ${redact(msg).slice(0, 300)}`);
  return JSON.parse(m[1]);
}
const redact = (s) => String(s).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>');
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

// ---------- Part 1: real households, read-only ----------
console.log('== Real households (read-only: counts and yes/no only) ==');
try {
  const policies = await sql(`
    select tablename, count(*) filter (where qual ilike '%totetrack_can_use%' and with_check ilike '%totetrack_can_use%') as shared
    from pg_policies where schemaname = 'public' and tablename in ('totetrack_totes','totetrack_photos','totetrack_lists')
    group by tablename order by tablename`);
  ok(policies.length === 3 && policies.every((p) => Number(p.shared) >= 1), 'totes, photos and lists all use the household sharing rule', policies.map((p) => `${p.tablename}:${p.shared}`).join(' '));

  // Free-limit question (2026-12-19): how many cloud accounts have how many totes, counts only.
  const sizes = await sql(`
    with c as (select user_id, count(*) n from public.totetrack_totes where not deleted group by user_id)
    select count(*) filter (where n <= 5) as up_to_5, count(*) filter (where n between 6 and 10) as six_to_10,
      count(*) filter (where n > 10) as over_10,
      count(*) filter (where n between 6 and 10 and not exists (select 1 from public.totetrack_household h where h.owner_id = c.user_id)) as six_to_10_no_household,
      (select count(*) from auth.users u where exists (select 1 from public.totetrack_totes t where t.user_id = u.id)) as accounts
    from c`);
  console.log(`Cloud accounts by totes: up to 5: ${sizes[0].up_to_5}, 6-10: ${sizes[0].six_to_10} (${sizes[0].six_to_10_no_household} not sharing), over 10: ${sizes[0].over_10}; accounts with totes: ${sizes[0].accounts}`);

  const households = await sql(`
    select h.owner_id::text as owner, array_agg(h.member_id::text order by h.member_id) as members
    from public.totetrack_household h group by h.owner_id order by min(h.member_id::text)`);
  console.log(`Households with people in them: ${households.length}`);
  households.forEach((hh, i) => console.log(`  household ${i + 1}: owner + ${hh.members.length} member(s)`));

  for (const [i, hh] of households.entries()) {
    const n = `household ${i + 1}`;
    const [own] = await sql(`
      select
        (select count(*) from public.totetrack_totes where user_id = ${lit(hh.owner)} and not deleted) as totes,
        (select coalesce(sum(jsonb_array_length(coalesce(data->'items','[]'::jsonb))),0) from public.totetrack_totes where user_id = ${lit(hh.owner)} and not deleted) as items,
        (select count(*) from public.totetrack_photos where user_id = ${lit(hh.owner)}) as photos,
        (select count(*) from public.totetrack_lists where user_id = ${lit(hh.owner)}) as lists,
        (select round(extract(epoch from now()) - max(updated_at) / 1000.0) from public.totetrack_totes where user_id = ${lit(hh.owner)}) as secs_since_change,
        exists (select 1 from auth.users where id = ${lit(hh.owner)}) as owner_exists,
        exists (select 1 from public.totetrack_household where member_id = ${lit(hh.owner)}) as owner_also_member`);
    console.log(`${n}: shared totes ${own.totes}, items ${own.items}, inside photos ${own.photos}, packing list row ${own.lists}, last change ${own.secs_since_change == null ? 'never' : `${Math.round(own.secs_since_change / 3600)} h ago`}`);
    ok(own.owner_exists, `${n}: owner account exists`);
    ok(!own.owner_also_member, `${n}: owner isn't also a member of someone else's household`);
    // The limit became 4 people on 2026-12-19; bigger households from before keep their people (informational).
    console.log(`${n}: ${hh.members.length + 1} people${hh.members.length > 3 ? ' (over the new 4-person limit; nobody new can join)' : ''}`);
    const [pro] = await sql(`select public.totetrack_pro_active(${lit(hh.owner)}::uuid) as active, public.totetrack_household_covered(${lit(hh.owner)}::uuid) as covered`);
    ok(pro?.covered === true || pro?.active === true, `${n}: members still covered by Pro after the update (existing household kept working)`);
    console.log(`${n}: owner's Pro known to the server: ${pro?.active ? 'yes' : 'no (members lose Pro features once they update, until the owner opens the updated app)'}`);

    for (const [j, m] of hh.members.entries()) {
      const who = `${n} member ${j + 1}`;
      // Act as this member inside a read-only transaction, exactly as their phone would (RLS applies).
      const claims = JSON.stringify({ sub: m, role: 'authenticated' });
      const r = await asMember(m, `
        select json_build_object(
          'can_read', (select count(*) from public.totetrack_totes where user_id = ${lit(hh.owner)} and not deleted),
          'can_use', public.totetrack_can_use(${lit(hh.owner)}::uuid),
          'role', public.totetrack_household_info()->>'role',
          'space_is_owner', (public.totetrack_household_info()->>'space') = ${lit(hh.owner)},
          'people', jsonb_array_length(public.totetrack_household_info()->'members'))::text`);
      const [own2] = await sql(`select exists (select 1 from auth.users where id = ${lit(m)}) as exists,
        (select count(*) from public.totetrack_totes where user_id = ${lit(m)} and not deleted) as own_totes`);
      ok(own2.exists, `${who}: account exists`);
      ok(r?.role === 'member', `${who}: app sees them as a household member (so the owner's Pro covers them)`, r?.role);
      ok(r?.space_is_owner === true, `${who}: their phone syncs the owner's totes`);
      ok(r?.can_use === true, `${who}: sharing rule lets them read and write the owner's totes`);
      ok(Number(r?.can_read) === Number(own.totes), `${who}: can read all of the owner's shared totes`, `${r?.can_read} of ${own.totes}`);
      ok(Number(r?.people) === hh.members.length + 1, `${who}: sees everyone in the household`, `${r?.people} people`);
      console.log(`${who}: totes still under their own account (from before joining, not shown while in the household): ${own2.own_totes}`);
    }
  }
} catch (e) {
  ok(false, 'real household check crashed', e?.message || String(e));
}

// ---------- Part 2: throwaway test household, two-way sharing ----------
console.log('\n== Test household: owner + up to 3 members, Pro on and off, throwaway accounts ==');
const admin = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const tag = `tt-hh-${Date.now()}`;
const made = [];
async function user(role) {
  const email = `${tag}-${role}@example.com`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  made.push(data.user.id);
  const c = createClient(SB_URL, SB_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: e2 } = await c.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  return { c, id: data.user.id };
}
const tote = (name, items = []) => {
  const now = Date.now();
  return { id: randomUUID(), name, location: 'Garage', color: '#30A46C', icon: 'cube', notes: '', items: items.map((n) => ({ id: randomUUID(), name: n, qty: 1 })), createdAt: now, updatedAt: now };
};
// Same table calls the app makes in src/lib/sync.tsx, against the household's shared space.
const push = (c, space, t) => c.from('totetrack_totes').upsert([{ user_id: space, id: t.id, data: t, deleted: false, updated_at: t.updatedAt }], { onConflict: 'user_id,id' });
const pull = async (c, space) => (await c.from('totetrack_totes').select('id,data,deleted,updated_at').eq('user_id', space).range(0, 499)).data ?? [];
const has = (rows, name, item) => rows.some((r) => !r.deleted && r.data?.name === name && (!item || r.data.items.some((x) => x.name === item)));

try {
  const owner = await user('owner');
  const m1 = await user('member1');
  const m2 = await user('member2');
  // Member 1 already had a tote before joining (the app merges it into the household on first sync).
  const before = tote('Member 1 before joining', ['Old stuff']);
  await push(m1.c, m1.id, before);

  const { error: noPro } = await owner.c.rpc('totetrack_household_invite');
  ok(!!noPro && /ToteTrack Pro/.test(noPro.message), 'without Pro the server makes no invite code', noPro?.message);
  // Stands in for the owner's phone sending its Apple receipt to the API (tested in supabase/tests/totetrackPro.test.ts).
  const proRow = { original_transaction_id: `${tag}-owner`, user_id: owner.id, product_id: 'com.tweltz1.totetrack.pro.yearly', expires_at: new Date(Date.now() + 30 * 86400000).toISOString(), environment: 'Test' };
  ok(!(await admin.from('totetrack_pro').insert(proRow)).error, "owner's Pro saved on the server");
  const { data: code } = await owner.c.rpc('totetrack_household_invite');
  ok(!!code, 'owner turns on sharing and gets an invite code');
  for (const [m, label] of [[m1, 'member 1'], [m2, 'member 2']]) {
    const { data: j } = await m.c.rpc('totetrack_household_join_v2', { invite: code });
    ok(j?.ok === true && j.info.role === 'member' && j.info.space === owner.id, `${label} joins with the code`, j?.error);
  }
  const { data: info } = await owner.c.rpc('totetrack_household_info');
  ok(info?.role === 'owner' && info.members.length === 3, 'owner sees 3 people', info?.members?.length);
  const { data: i2 } = await m2.c.rpc('totetrack_household_info');
  ok(i2?.role === 'member' && i2.members.length === 3 && i2.ownerPro === true, 'member 2 sees 3 people and is covered by Pro');
  const m3 = await user('member3');
  const m4 = await user('member4');
  const { data: j3 } = await m3.c.rpc('totetrack_household_join_v2', { invite: code });
  ok(j3?.ok === true, 'a third member joins (4 people)', j3?.error);
  const { data: j4 } = await m4.c.rpc('totetrack_household_join_v2', { invite: code });
  ok(j4?.ok === false && /full \(4 people\)/.test(j4.error), 'a fourth member is turned away: full at 4 people', j4?.error);
  await owner.c.rpc('totetrack_household_leave', { member: m3.id });
  const { data: j4b } = await m4.c.rpc('totetrack_household_join_v2', { invite: code });
  ok(j4b?.ok === true, 'after the owner removes someone, a new person can join', j4b?.error);
  await owner.c.rpc('totetrack_household_leave', { member: m4.id });

  // The app's first sync as a member pushes the member's own phone totes into the shared space.
  ok(!(await push(m1.c, owner.id, { ...before, updatedAt: before.updatedAt + 1 })).error, "member 1's earlier tote merges into the household");

  const a = tote('Owner: Christmas lights', ['Lights']);
  ok(!(await push(owner.c, owner.id, a)).error, 'owner adds a tote');
  ok(has(await pull(m1.c, owner.id), a.name, 'Lights'), "member 1 sees the owner's tote");
  ok(has(await pull(m2.c, owner.id), a.name, 'Lights'), "member 2 sees the owner's tote");

  const b = tote('Member 1: Camping', ['Tent']);
  ok(!(await push(m1.c, owner.id, b)).error, 'member 1 adds a tote');
  ok(has(await pull(owner.c, owner.id), b.name, 'Tent'), "owner sees member 1's tote");
  ok(has(await pull(m2.c, owner.id), b.name, 'Tent'), "member 2 sees member 1's tote");
  ok(has(await pull(owner.c, owner.id), before.name), "owner sees member 1's tote from before joining");

  const c = tote('Member 2: Tax papers', ['2025 returns']);
  ok(!(await push(m2.c, owner.id, c)).error, 'member 2 adds a tote');
  ok(has(await pull(owner.c, owner.id), c.name, '2025 returns'), "owner sees member 2's tote");
  ok(has(await pull(m1.c, owner.id), c.name, '2025 returns'), "member 1 sees member 2's tote");

  // Items added to someone else's tote.
  const a2 = { ...a, items: [...a.items, { id: randomUUID(), name: 'Extension cord', qty: 2 }], updatedAt: a.updatedAt + 5000 };
  ok(!(await push(m2.c, owner.id, a2)).error, "member 2 adds an item to the owner's tote");
  ok(has(await pull(owner.c, owner.id), a.name, 'Extension cord'), "owner sees member 2's new item");
  ok(has(await pull(m1.c, owner.id), a.name, 'Extension cord'), "member 1 sees member 2's new item");
  const b2 = { ...b, items: [...b.items, { id: randomUUID(), name: 'Lantern', qty: 1 }], updatedAt: b.updatedAt + 5000 };
  ok(!(await push(owner.c, owner.id, b2)).error, "owner adds an item to member 1's tote");
  ok(has(await pull(m1.c, owner.id), b.name, 'Lantern') && has(await pull(m2.c, owner.id), b.name, 'Lantern'), "both members see the owner's new item");

  // A deletion by a member reaches everyone.
  ok(!(await m1.c.from('totetrack_totes').upsert([{ user_id: owner.id, id: c.id, data: null, photo: null, deleted: true, updated_at: Date.now() + 10000 }], { onConflict: 'user_id,id' })).error, "member 1 deletes member 2's tote");
  ok(!has(await pull(owner.c, owner.id), c.name) && !has(await pull(m2.c, owner.id), c.name), 'the deletion shows for the owner and member 2');

  // Packing lists shared too.
  ok(!(await m2.c.from('totetrack_lists').upsert({ user_id: owner.id, data: [{ id: 'l1', name: 'Beach trip', entries: [] }], updated_at: Date.now() }, { onConflict: 'user_id' })).error, 'member 2 saves a packing list');
  const { data: ol } = await owner.c.from('totetrack_lists').select('data').eq('user_id', owner.id).maybeSingle();
  const { data: m1l } = await m1.c.from('totetrack_lists').select('data').eq('user_id', owner.id).maybeSingle();
  ok(ol?.data?.[0]?.name === 'Beach trip' && m1l?.data?.[0]?.name === 'Beach trip', 'owner and member 1 see the packing list');

  // The owner's Pro ends: members stay in (shared totes keep working) but lose Pro, and nobody new can join.
  ok(!(await admin.from('totetrack_pro').update({ expires_at: new Date(Date.now() - 10 * 86400000).toISOString() }).eq('original_transaction_id', proRow.original_transaction_id)).error, "owner's Pro ends");
  const { data: i3 } = await m2.c.rpc('totetrack_household_info');
  ok(i3?.role === 'member' && i3.ownerPro === false, 'member 2 is still in the household but no longer covered by Pro', JSON.stringify({ role: i3?.role, ownerPro: i3?.ownerPro }));
  ok(has(await pull(m2.c, owner.id), a.name), 'member 2 still sees the shared totes');
  const { data: j5 } = await m3.c.rpc('totetrack_household_join_v2', { invite: code });
  ok(j5?.ok === false && /Pro has ended/.test(j5.error), 'nobody new can join while the owner has no Pro', j5?.error);
  const { error: noInvite } = await owner.c.rpc('totetrack_household_invite');
  ok(!!noInvite, 'the owner can no longer make invite codes');

  // After Pro ends, the owner picks the 5 totes that stay open, once (totetrack_keep_*).
  const { data: k1 } = await owner.c.rpc('totetrack_keep_info');
  ok(k1?.hadPro === true && k1.proActive === false && k1.keep === null && k1.canPick === true, 'owner without Pro may choose the open totes', JSON.stringify(k1));
  const { error: tooMany } = await owner.c.rpc('totetrack_keep_choose', { ids: ['a', 'b', 'c', 'd', 'e', 'f'] });
  ok(!!tooMany, 'choosing 6 totes is refused');
  const { error: byMember } = await m2.c.rpc('totetrack_keep_choose', { ids: ['a'] });
  ok(!!byMember, 'a member cannot choose');
  const { data: k2, error: kErr } = await owner.c.rpc('totetrack_keep_choose', { ids: [a.id, b.id] });
  ok(!kErr && Array.isArray(k2?.keep) && k2.keep.length === 2 && k2.canPick === false, 'owner chooses 2 open totes', kErr?.message);
  const { error: again } = await owner.c.rpc('totetrack_keep_choose', { ids: [c.id] });
  ok(!!again && /already chosen/.test(again.message), 'the choice cannot be changed', again?.message);
  const { data: km } = await m2.c.rpc('totetrack_keep_info');
  ok(Array.isArray(km?.keep) && km.keep.length === 2, "member 2 sees the owner's choice");
  await admin.from('totetrack_pro').update({ expires_at: new Date(Date.now() + 30 * 86400000).toISOString() }).eq('original_transaction_id', proRow.original_transaction_id);
  const { data: k3 } = await owner.c.rpc('totetrack_keep_info');
  ok(k3?.proActive === true && k3.keep === null && k3.canPick === false, 'buying Pro again clears the old choice', JSON.stringify(k3));

  const all = await pull(owner.c, owner.id);
  console.log(`Test household now has ${all.filter((r) => !r.deleted).length} totes, ${all.filter((r) => r.deleted).length} deletion marker(s)`);
} catch (e) {
  ok(false, 'test household check crashed', e?.message || String(e));
} finally {
  for (const id of made) {
    await admin.from('totetrack_household').delete().or(`member_id.eq.${id},owner_id.eq.${id}`);
    await admin.from('totetrack_invites').delete().eq('owner_id', id);
    await admin.from('totetrack_pro').delete().eq('user_id', id);
    await admin.from('totetrack_keep').delete().eq('user_id', id);
    await admin.from('totetrack_household_joins').delete().or(`member_id.eq.${id},owner_id.eq.${id}`);
    for (const t of ['totetrack_totes', 'totetrack_photos', 'totetrack_lists']) await admin.from(t).delete().eq('user_id', id);
    await admin.auth.admin.deleteUser(id).catch(() => {});
  }
  const { data: still } = await admin.from('totetrack_totes').select('id').in('user_id', made);
  const { data: hhLeft } = await admin.from('totetrack_household').select('member_id').in('owner_id', made);
  ok((still ?? []).length === 0 && (hhLeft ?? []).length === 0, `cleanup: ${made.length} test accounts and their rows removed`);
}
console.log(fails ? `${fails} FAILED` : 'All household checks passed');
process.exit(fails ? 1 : 0);
