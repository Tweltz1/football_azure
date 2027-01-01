// Checks the locking of totes (src/lib/lockbox.ts, the same file the app uses).
// Part 1 needs nothing: keys, locking, tampering. Part 2 runs when SB_URL, SB_ANON and SB_SERVICE are set: the live
// Supabase project with throwaway accounts, deleted at the end. It never touches anyone else's rows.
// Run: node tools/lock_check.mjs
import { createHash, randomBytes, randomUUID, webcrypto } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { base64ToText, cleanKey, isLocked, isLockedPhoto, keyId, lockOldRows, makeBox, newKey, showKey, textToBase64 } from '../src/lib/lockbox.ts';

let fails = 0;
const ok = (cond, what, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}${extra ? `  (${extra})` : ''}`);
  if (!cond) fails++;
};
const aes = (hex, use) => webcrypto.subtle.importKey('raw', Buffer.from(hex, 'hex'), 'AES-GCM', false, [use]);
const b = (s) => Buffer.from(s, 'base64');
/** Node's version of toteKey.ts's phoneCrypto; same layout: 12-byte nonce, ciphertext, 16-byte tag. */
export const p = {
  sha256: async (t) => createHash('sha256').update(t, 'utf8').digest('hex'),
  random: (n) => new Uint8Array(randomBytes(n)),
  encrypt: async (hex, plain, aad) => {
    const iv = randomBytes(12);
    const c = await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: b(aad) }, await aes(hex, 'encrypt'), b(plain));
    return Buffer.concat([iv, Buffer.from(c)]).toString('base64');
  },
  decrypt: async (hex, sealed, aad) => {
    const s = b(sealed);
    return Buffer.from(await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv: s.subarray(0, 12), additionalData: b(aad) }, await aes(hex, 'decrypt'), s.subarray(12))).toString('base64');
  },
};
const throws = (f) => f().then(() => false, () => true);
const now = Date.now();
const tote = (name, items = []) => ({ id: randomUUID(), name, location: 'Garage', color: '#30A46C', icon: 'cube', notes: '', items: items.map((n) => ({ id: randomUUID(), name: n, qty: 1 })), createdAt: now, updatedAt: now });

console.log('== Locking on its own ==');
const secret = newKey(p);
ok(cleanKey(` ${showKey(secret).toLowerCase()} `) === secret, 'a key typed in lowercase with dashes and spaces is understood', showKey(secret).length + ' characters shown');
ok(!cleanKey('ABC') && !cleanKey('0'.repeat(24)) && !cleanKey(null), 'things that are not keys are turned down');
const space = randomUUID();
const box = await makeBox(p, space, secret);
const words = { name: 'Déco de Noël 🎄 “quotes”', items: ['a', 'ñ', '漢字'], n: 1.5, none: null };
for (const t of ['', 'a', 'ab', 'abc', '🎄é', 'x'.repeat(5000)]) if (base64ToText(textToBase64(t)) !== t || textToBase64(t) !== Buffer.from(t).toString('base64')) ok(false, 'base64', t);
const env = await box.seal('tote', 't1', words);
ok(isLocked(env) && !JSON.stringify(env).includes('quotes') && JSON.stringify(await box.open('tote', 't1', env)) === JSON.stringify(words), 'a tote locks and opens again, accents and emoji included');
ok(!JSON.stringify(env).includes(secret), "the saved row doesn't hold the key");
ok(await throws(() => box.open('tote', 't2', env)), "a row can't pass for another tote");
ok(await throws(async () => (await makeBox(p, randomUUID(), secret)).open('tote', 't1', env)), "a row can't pass for another account's");
ok(await throws(async () => (await makeBox(p, space, newKey(p))).open('tote', 't1', env)), 'another key does not open it');
ok(await throws(() => box.open('tote', 't1', { ...env, c: env.c.slice(0, 20) + (env.c[20] === 'A' ? 'B' : 'A') + env.c.slice(21) })), 'a changed row is refused');
ok((await box.open('tote', 't1', words)) === words, 'rows from before locking still open');
const jpg = randomBytes(150000).toString('base64');
const sealed = await box.sealPhoto('inside', 'x.jpg', jpg);
ok(isLockedPhoto(sealed) && (await box.openPhoto('inside', 'x.jpg', sealed)) === jpg && sealed.length < jpg.length + 80, 'a photo locks and opens again and barely grows');

// The phone's own crypto (CryptoKit) must read this in the simulator test (src/app/e2e.tsx).
const fixed = await makeBox(p, 'E2E', 'ABCDEFGHJKLMNPQRSTUVWXYZ');
if (process.argv.includes('--vector')) console.log(JSON.stringify({ id: fixed.id, row: await fixed.seal('tote', 'vector', { name: 'Noël 🎄' }) }));

const { SB_URL, SB_ANON, SB_SERVICE } = process.env;
if (SB_URL && SB_SERVICE) {
  console.log('\n== Live project, throwaway accounts ==');
  const { createClient } = await import('@supabase/supabase-js');
  const quiet = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(SB_URL, SB_SERVICE, quiet);
  const made = [];
  const user = async (role) => {
    const email = `tt-lock-${Date.now()}-${role}@example.com`;
    const password = randomUUID();
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    made.push(data.user.id);
    // `c` is this version of the app, `old` is one from before locking.
    const c = createClient(SB_URL, SB_ANON, { ...quiet, global: { headers: { 'x-totetrack-lock': '1' } } });
    const old = createClient(SB_URL, SB_ANON, quiet);
    for (const x of [c, old]) {
      const { error: e } = await x.auth.signInWithPassword({ email, password });
      if (e) throw e;
    }
    return { c, old, id: data.user.id };
  };
  const totes = (c, s) => c.from('totetrack_totes').select('id,data,photo,deleted').eq('user_id', s).order('id');
  const put = (c, s, id, data, extra = {}) => c.from('totetrack_totes').upsert([{ user_id: s, id, data, deleted: false, updated_at: Date.now(), ...extra }], { onConflict: 'user_id,id' });
  try {
    const owner = await user('owner');
    const member = await user('member');
    const stranger = await user('stranger');
    const s = owner.id;

    // Everything as an older version would have saved it, members included.
    const t1 = tote('SECRETWORD lights', ['SECRETWORD timer']);
    const t2 = tote('SECRETWORD camping');
    const gone = tote('gone');
    ok(!(await put(owner.old, s, t1.id, t1, { photo: jpg })).error && !(await put(owner.old, s, t2.id, t2)).error, 'readable totes saved by the old version');
    await put(owner.old, s, gone.id, null, { deleted: true });
    await owner.old.from('totetrack_photos').insert({ user_id: s, name: 'in.jpg', data: jpg, updated_at: now });
    const lists = [{ id: 'l', name: 'SECRETWORD trip', entries: [], createdAt: now }];
    await owner.old.from('totetrack_lists').insert({ user_id: s, data: lists, updated_at: now });

    const info = async (c, sp) => (await c.rpc('totetrack_key_info', { space: sp })).data;
    ok((await info(owner.c, s))?.on === false && (await info(owner.c, s)).id === null, 'locking is off for everyone until it is switched on');
    await admin.from('totetrack_lock_testers').insert({ user_id: s });
    ok((await info(owner.c, s))?.on === true, 'it can be switched on for one account');
    ok(!(await info(stranger.c, s)), "a stranger can't ask about someone's key");
    ok(!(await info(stranger.c, stranger.id))?.on, 'and stays off for the others');

    const sec = newKey(p);
    const bx = await makeBox(p, s, sec);
    const two = await keyId(p, newKey(p));
    const { data: set } = await owner.c.rpc('totetrack_key_set', { key_id: bx.id });
    const { data: late } = await owner.c.rpc('totetrack_key_set', { key_id: two });
    ok(set === bx.id && late === bx.id, 'when two phones make a key at once, both learn which one counts');
    const count = await lockOldRows(owner.c, s, bx);
    ok(count === 4, 'the old totes, photo and packing list get locked', `${count} rows`);
    ok((await lockOldRows(owner.c, s, bx)) === 0, 'a second pass finds nothing left');

    // What Tyler (or anyone who got into the database) sees now.
    const raw = await Promise.all(['totetrack_totes', 'totetrack_photos', 'totetrack_lists', 'totetrack_keys'].map((t) => admin.from(t).select('*').eq(t === 'totetrack_keys' ? 'space' : 'user_id', s)));
    const dump = JSON.stringify(raw.map((r) => r.data));
    ok(raw.every((r) => !r.error && r.data.length) && !dump.includes('SECRETWORD') && !dump.includes('Garage') && !dump.includes(jpg.slice(0, 200)) && !dump.includes(sec), 'with full database access, no names, items, photos or key are readable');

    const mine = (await totes(owner.c, s)).data;
    const r1 = mine.find((r) => r.id === t1.id);
    ok(isDeepStrictEqual(await bx.open('tote', t1.id, r1.data), t1) && (await bx.openPhoto('cover', t1.id, r1.photo)) === jpg, 'the owner opens the tote and its photo with the key');

    // The same account on a phone that hasn't updated.
    const oldRows = (await totes(owner.old, s)).data;
    ok(oldRows.length === 1 && oldRows[0].deleted, 'an older version sees no locked rows, so nothing breaks there', `${oldRows.length} deletion mark`);
    const e1 = (await put(owner.old, s, t1.id, t1)).error;
    ok(/Update ToteTrack/.test(e1?.message ?? ''), "an older version can't put readable totes back and is told to update", e1?.message);
    ok(!!(await put(owner.old, s, randomUUID(), tote('new'))).error && !!(await owner.old.from('totetrack_photos').insert({ user_id: s, name: 'o.jpg', data: 'abc', updated_at: now })).error, 'nor new totes or photos');
    await owner.old.from('totetrack_photos').delete().eq('user_id', s).eq('name', 'in.jpg');
    ok((await owner.c.from('totetrack_photos').select('name').eq('user_id', s)).data.length === 1, "and can't tidy away locked photos");

    // Household: the key comes in the invite link; the server never has it.
    await admin.from('totetrack_household').insert({ member_id: member.id, owner_id: s });
    ok((await info(member.c, s))?.id === bx.id, 'a member learns which key they need');
    const mb = await makeBox(p, s, cleanKey(showKey(sec)));
    ok((await mb.open('tote', t2.id, (await totes(member.c, s)).data.find((r) => r.id === t2.id).data)).name === t2.name, 'with the key from the invite, a member opens the shared totes');
    const t3 = tote('From member');
    ok(!(await put(member.c, s, t3.id, await mb.seal('tote', t3.id, t3))).error && (await bx.open('tote', t3.id, (await totes(owner.c, s)).data.find((r) => r.id === t3.id).data)).name === 'From member', "the owner opens a member's new tote");
    ok(!!(await member.c.rpc('totetrack_key_reset', { key_id: two })).error, "a member can't reset the owner's key");
    await owner.c.rpc('totetrack_household_leave', { member: member.id });
    ok((await totes(member.c, s)).data.length === 0, 'a removed member gets nothing, key or not');
    ok((await totes(stranger.c, s)).data.length === 0, 'nor does a stranger');

    // Biggest tote that could be saved before still fits.
    const big = { ...tote('big'), notes: randomBytes(9700).toString('hex') };
    ok(!(await put(owner.c, s, big.id, await bx.seal('tote', big.id, big))).error, 'a very full tote still fits once locked', `${JSON.stringify(big).length} characters`);

    // Lost key.
    ok(!(await owner.c.rpc('totetrack_key_reset', { key_id: two })).error && (await totes(owner.c, s)).data.length === 0 && (await info(owner.c, s)).id === two, 'with the key lost, the owner can clear the backup and start a new key');
    await owner.c.rpc('totetrack_delete_account');
    ok(!(await admin.from('totetrack_keys').select('space').eq('space', s)).data.length, 'deleting the account removes the key id');
  } catch (e) {
    ok(false, 'check crashed', e?.message || String(e));
  } finally {
    for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
    const { data: still } = await admin.from('totetrack_totes').select('id').in('user_id', made);
    ok((still ?? []).length === 0, `cleanup: ${made.length} test accounts removed`);
  }
}
console.log(fails ? `${fails} FAILED` : 'All lock checks passed');
process.exit(fails ? 1 : 0);
