// Live check of ToteTrack's cloud backup and household sharing on the real Supabase project, with three
// throwaway accounts (owner, family member, stranger) that are deleted at the end. Runs the same table
// reads/writes and functions the app uses (src/lib/sync.tsx, household.tsx, account deletion).
// Needs SB_URL, SB_ANON, SB_SERVICE. Prints PASS/FAIL per step; exits 1 on any FAIL.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const { SB_URL, SB_ANON, SB_SERVICE } = process.env;
const admin = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const tag = `tt-e2e-${Date.now()}`;
const made = [];
let fails = 0;
const ok = (cond, what, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}${extra ? `  (${extra})` : ''}`);
  if (!cond) fails++;
};

async function user(role) {
  const email = `${tag}-${role}@example.com`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  made.push(data.user.id);
  const c = createClient(SB_URL, SB_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: e2 } = await c.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  return { c, id: data.user.id, email };
}

const tote = (name, items = []) => {
  const now = Date.now();
  return { id: randomUUID(), name, location: 'Garage, Shelf 2', color: '#30A46C', icon: 'cube', notes: '', items: items.map((n) => ({ id: randomUUID(), name: n, qty: 1 })), createdAt: now, updatedAt: now };
};
const push = (c, space, t, photo) => c.from('totetrack_totes').upsert([{ user_id: space, id: t.id, data: t, deleted: false, updated_at: t.updatedAt, ...(photo !== undefined ? { photo } : {}) }], { onConflict: 'user_id,id' });
const pull = async (c, space) => {
  const { data, error } = await c.from('totetrack_totes').select('id,data,deleted,updated_at').eq('user_id', space).order('id').range(0, 499);
  return { rows: data ?? [], error };
};

try {
  const owner = await user('owner');
  const member = await user('member');
  const stranger = await user('stranger');

  // Backup: write and read back your own totes, a photo, a deletion marker, packing lists.
  const t1 = tote('Christmas lights', ['Lights', 'Timer']);
  ok(!(await push(owner.c, owner.id, t1, 'aGVsbG8=')).error, 'owner backs up a tote with its photo');
  let r = await pull(owner.c, owner.id);
  ok(!r.error && r.rows.length === 1 && r.rows[0].data.items.length === 2, 'owner reads the tote back', `${r.rows.length} rows`);
  const { data: ph } = await owner.c.from('totetrack_totes').select('photo').eq('user_id', owner.id).eq('id', t1.id).single();
  ok(ph?.photo === 'aGVsbG8=', 'tote photo comes back');
  const later = { ...t1, items: [...t1.items, { id: randomUUID(), name: 'Clips', qty: 4 }], updatedAt: t1.updatedAt + 1000 };
  ok(!(await push(owner.c, owner.id, later)).error, 'newer edit replaces the old one (photo column left alone)');
  const { data: ph2 } = await owner.c.from('totetrack_totes').select('photo,data').eq('user_id', owner.id).eq('id', t1.id).single();
  ok(ph2?.photo === 'aGVsbG8=' && ph2?.data.items.length === 3, 'edit kept the photo and has 3 items');
  ok(!(await owner.c.from('totetrack_photos').upsert({ user_id: owner.id, name: 'inside-1.jpg', data: 'aGk=', updated_at: Date.now() }, { onConflict: 'user_id,name' })).error, 'inside photo backs up');
  ok(!(await owner.c.from('totetrack_lists').upsert({ user_id: owner.id, data: [{ id: 'l1', name: 'Camping trip', entries: [] }], updated_at: Date.now() }, { onConflict: 'user_id' })).error, 'packing lists back up');
  const gone = tote('Old tote');
  await push(owner.c, owner.id, gone);
  ok(!(await owner.c.from('totetrack_totes').upsert([{ user_id: owner.id, id: gone.id, data: null, photo: null, deleted: true, updated_at: Date.now() }], { onConflict: 'user_id,id' })).error, 'deleting a tote syncs as a deletion marker');

  // Privacy: a stranger sees and changes nothing of the owner's.
  r = await pull(stranger.c, owner.id);
  ok(r.rows.length === 0, "stranger can't read the owner's totes", `${r.rows.length} rows`);
  const sneaky = await push(stranger.c, owner.id, tote('Planted'));
  ok(!!sneaky.error, "stranger can't write into the owner's totes", sneaky.error?.code);
  const { data: sp } = await stranger.c.from('totetrack_photos').select('name').eq('user_id', owner.id);
  ok((sp ?? []).length === 0, "stranger can't read the owner's photos");
  const anon = createClient(SB_URL, SB_ANON, { auth: { persistSession: false } });
  const { data: an } = await anon.from('totetrack_totes').select('id').limit(5);
  ok((an ?? []).length === 0, 'signed-out visitors read nothing');

  // Household: invite, wrong code, join, shared editing.
  // Sharing is part of Pro (since 2026-12-19), so the owner gets a test subscription; it goes with the account.
  await admin.from('totetrack_pro').insert({ original_transaction_id: `${tag}-owner`, user_id: owner.id, product_id: 'com.tweltz1.totetrack.pro.yearly', expires_at: new Date(Date.now() + 86400000).toISOString(), environment: 'Test' });
  const { data: code, error: invErr } = await owner.c.rpc('totetrack_household_invite');
  ok(!invErr && /^[A-Z2-9]{6,8}$/.test(String(code)), 'owner makes an invite code', invErr?.message);
  const { data: own1 } = await owner.c.rpc('totetrack_household_join_v2', { invite: code });
  ok(own1?.ok === false && /your own/i.test(own1?.error), "owner can't join their own household");
  const { data: wrong } = await stranger.c.rpc('totetrack_household_join_v2', { invite: 'ZZZZZZ' });
  ok(wrong?.ok === false, 'a wrong code is turned down', wrong?.error);
  const { data: joined, error: jErr } = await member.c.rpc('totetrack_household_join_v2', { invite: ` ${String(code).toLowerCase()} ` });
  ok(joined?.ok === true && joined.info.role === 'member' && joined.info.space === owner.id, 'member joins with the code (typed in lowercase with spaces)', jErr?.message || joined?.error);
  const { data: oinfo } = await owner.c.rpc('totetrack_household_info');
  ok(oinfo?.role === 'owner' && oinfo.members.length === 2, 'owner sees 2 people in the household', JSON.stringify(oinfo?.members?.map((m) => m.owner)));
  r = await pull(member.c, owner.id);
  ok(r.rows.length === 2, "member reads the owner's totes", `${r.rows.length} rows`);
  const t2 = tote('Camping gear', ['Tent']);
  ok(!(await push(member.c, owner.id, t2)).error, 'member adds a tote to the shared totes');
  ok(!(await member.c.from('totetrack_photos').upsert({ user_id: owner.id, name: 'inside-2.jpg', data: 'aGk=', updated_at: Date.now() }, { onConflict: 'user_id,name' })).error, 'member adds an inside photo');
  const { data: ml } = await member.c.from('totetrack_lists').select('data').eq('user_id', owner.id).maybeSingle();
  ok(ml?.data?.[0]?.name === 'Camping trip', "member sees the owner's packing lists");
  r = await pull(owner.c, owner.id);
  ok(r.rows.some((x) => x.data?.name === 'Camping gear'), "owner sees the member's new tote");
  const inv2err = (await member.c.rpc('totetrack_household_invite')).error;
  ok(!!inv2err, "a member can't start their own household while in one", inv2err?.message);
  r = await pull(stranger.c, owner.id);
  ok(r.rows.length === 0, 'stranger still sees nothing');

  // Wrong-code limit: 10 misses in an hour locks joining for a while.
  let last;
  for (let i = 0; i < 11; i++) last = (await stranger.c.rpc('totetrack_household_join_v2', { invite: `WRONG${i}` })).data;
  ok(last?.ok === false && /too many/i.test(last?.error), 'too many wrong codes are locked out', last?.error);

  // Leaving and removing.
  const { data: left } = await member.c.rpc('totetrack_household_leave');
  ok(left?.role === 'solo' && left.space === member.id, 'member leaves the household');
  r = await pull(member.c, owner.id);
  ok(r.rows.length === 0, "after leaving, the member can't read the owner's totes");
  const { data: code2 } = await owner.c.rpc('totetrack_household_invite');
  await member.c.rpc('totetrack_household_join_v2', { invite: code2 });
  const { data: removed } = await owner.c.rpc('totetrack_household_leave', { member: member.id });
  ok(removed?.role === 'solo' || removed?.members?.length === 1, 'owner removes the member', JSON.stringify(removed?.role));
  r = await pull(member.c, owner.id);
  ok(r.rows.length === 0, 'removed member loses access');

  // Delete account (Account > Delete account): member first, owner's shared totes must survive.
  await push(member.c, member.id, tote("Member's own tote"));
  const { data: md, error: mdErr } = await member.c.rpc('totetrack_delete_account');
  ok(!mdErr && (md === 'account' || md === 'data'), 'member deletes their account', mdErr?.message || md);
  const { data: mrows } = await admin.from('totetrack_totes').select('id').eq('user_id', member.id);
  ok((mrows ?? []).length === 0, "member's own backed-up totes are gone");
  const { data: mu } = await admin.auth.admin.getUserById(member.id);
  ok(md !== 'account' || !mu?.user, md === 'account' ? 'member sign-in is gone' : 'member sign-in kept (used by another app)');
  r = await pull(owner.c, owner.id);
  ok(r.rows.some((x) => x.data?.name === 'Camping gear'), "owner's shared totes survive the member's deletion");
  const { data: od, error: odErr } = await owner.c.rpc('totetrack_delete_account');
  ok(!odErr && (od === 'account' || od === 'data'), 'owner deletes their account', odErr?.message || od);
  const left2 = await Promise.all(['totetrack_totes', 'totetrack_photos', 'totetrack_lists'].map((t) => admin.from(t).select('user_id').eq('user_id', owner.id)));
  ok(left2.every((x) => (x.data ?? []).length === 0), "owner's totes, photos and lists are all gone", left2.map((x) => (x.data ?? []).length).join('/'));
  const { data: hh } = await admin.from('totetrack_household').select('member_id').eq('owner_id', owner.id);
  const { data: iv } = await admin.from('totetrack_invites').select('code').eq('owner_id', owner.id);
  ok((hh ?? []).length === 0 && (iv ?? []).length === 0, 'household and invite codes are gone');
} catch (e) {
  ok(false, 'check crashed', e?.message || String(e));
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  const { data: still } = await admin.from('totetrack_totes').select('id').in('user_id', made);
  console.log(`Cleanup: ${made.length} test accounts removed; ${(still ?? []).length} rows left behind`);
}
console.log(fails ? `${fails} FAILED` : 'All cloud checks passed');
process.exit(fails ? 1 : 0);
