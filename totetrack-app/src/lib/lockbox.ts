import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * The locking itself: totes, photos and packing lists are encrypted on the phone before they're backed up, with a
 * key our server never gets. No React Native in here, so tools/lock_check.mjs runs exactly this code in Node.
 *
 * Everything hangs off one secret per account, the "tote key": 24 letters and digits (120 random bits) that people
 * can write down. Household members use the owner's. The AES-256 key and the key's public id both come from it by
 * SHA-256, so the id (the only part the server stores) says which key a phone needs without giving it away.
 */
export type Primitives = {
  /** SHA-256 of a UTF-8 string, as lowercase hex. */
  sha256: (text: string) => Promise<string>;
  random: (n: number) => Uint8Array;
  /** AES-256-GCM. `plain` and `aad` are base64; the result is base64 of nonce + ciphertext + tag. */
  encrypt: (keyHex: string, plain: string, aad: string) => Promise<string>;
  /** The reverse; throws if anything doesn't match. */
  decrypt: (keyHex: string, sealed: string, aad: string) => Promise<string>;
};

/** What a locked tote or packing-list row holds in its `data` column. k: the key's id. */
export type Envelope = { v: 1; k: string; c: string };
/** Which row something belongs to. It's sealed in, so a row can't be swapped for another one. */
export type Slot = 'tote' | 'cover' | 'inside' | 'lists';

// No 0/O or 1/I, so a key read aloud is typed right. 32 letters, so every random byte maps evenly.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const KEY_LENGTH = 24;
const PREFIX = 'tt1.';

/** A typed or pasted tote key tidied up (dashes, spaces and lowercase are fine), or null if it can't be one. */
export function cleanKey(text: string | null | undefined): string | null {
  const s = (text ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return s.length === KEY_LENGTH && [...s].every((c) => ALPHABET.includes(c)) ? s : null;
}

/** "ABCD-EFGH-…", easier to read and copy. */
export const showKey = (secret: string) => secret.match(/.{1,4}/g)?.join('-') ?? secret;

export const newKey = (p: Primitives) => [...p.random(KEY_LENGTH)].map((b) => ALPHABET[b % 32]).join('');

export const keyId = async (p: Primitives, secret: string) => (await p.sha256(`totetrack-id-v1|${secret}`)).slice(0, 16);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function textToBase64(text: string): string {
  const b = new TextEncoder().encode(text);
  const out: string[] = [];
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out.push(B64[n >> 18], B64[(n >> 12) & 63], i + 1 < b.length ? B64[(n >> 6) & 63] : '=', i + 2 < b.length ? B64[n & 63] : '=');
  }
  return out.join('');
}
export function base64ToText(b64: string): string {
  const s = b64.replace(/=+$/, '');
  const bytes = new Uint8Array(Math.floor((s.length * 3) / 4));
  let n = 0;
  let bits = 0;
  let at = 0;
  for (let i = 0; i < s.length; i++) {
    n = ((n << 6) | B64.indexOf(s[i])) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[at++] = (n >> bits) & 255;
    }
  }
  return new TextDecoder().decode(bytes);
}

export const isLocked = (data: unknown): data is Envelope =>
  !!data && typeof data === 'object' && typeof (data as Envelope).c === 'string' && typeof (data as Envelope).k === 'string';
export const isLockedPhoto = (data: string | null | undefined) => !!data && data.startsWith(PREFIX);

/** Locks and unlocks one account's rows. `space` is the account they're stored under (the household owner's). */
export type Box = {
  id: string;
  secret: string;
  seal: (slot: Slot, name: string, value: unknown) => Promise<Envelope>;
  /** Rows saved before locking come back as they are. Throws if it was locked with another key or changed. */
  open: <T>(slot: Slot, name: string, data: unknown) => Promise<T>;
  /** Photos are base64 already. */
  sealPhoto: (slot: Slot, name: string, base64: string) => Promise<string>;
  openPhoto: (slot: Slot, name: string, data: string) => Promise<string>;
};

export async function makeBox(p: Primitives, space: string, secret: string): Promise<Box> {
  const id = await keyId(p, secret);
  const key = await p.sha256(`totetrack-key-v1|${secret}`);
  const aad = (slot: Slot, name: string) => textToBase64(`${slot}|${space.toLowerCase()}|${name}`);
  const wrongKey = () => new Error('Locked with a different tote key');
  return {
    id,
    secret,
    seal: async (slot, name, value) => ({ v: 1, k: id, c: await p.encrypt(key, textToBase64(JSON.stringify(value)), aad(slot, name)) }),
    open: async <T,>(slot: Slot, name: string, data: unknown) => {
      if (!isLocked(data)) return data as T;
      if (data.k !== id) throw wrongKey();
      return JSON.parse(base64ToText(await p.decrypt(key, data.c, aad(slot, name)))) as T;
    },
    sealPhoto: async (slot, name, base64) => `${PREFIX}${id}.${await p.encrypt(key, base64, aad(slot, name))}`,
    openPhoto: async (slot, name, data) => {
      if (!isLockedPhoto(data)) return data;
      const [, k, c] = data.split('.');
      if (k !== id) throw wrongKey();
      return p.decrypt(key, c, aad(slot, name));
    },
  };
}

// Table names as in supabase.ts (not imported, to keep this file free of React Native).
const TOTES = 'totetrack_totes';
const PHOTOS = 'totetrack_photos';
const LISTS = 'totetrack_lists';
const PAGE = 200;

/**
 * Locks whatever an account backed up before it had a tote key. Each row is locked, opened again to make sure it
 * comes back the same, and only then saved over the readable one, and only if nobody changed that row meanwhile (the
 * next sync catches it then). Stopping halfway is fine: the rest is done next time. Returns how many rows it found.
 */
export async function lockOldRows(db: SupabaseClient, space: string, box: Box): Promise<number> {
  let found = 0;
  const same = (a: unknown, b: unknown) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error('A tote didn’t come back the same after locking, so it was left as it was.');
  };

  const ids: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from(TOTES)
      .select('id')
      .eq('user_id', space)
      .eq('deleted', false)
      .or('data->>c.is.null,photo.not.like.tt1.*')
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw error;
    ids.push(...(data ?? []).map((r) => r.id as string));
    if ((data ?? []).length < PAGE) break;
  }
  for (const id of ids) {
    const { data: r, error } = await db.from(TOTES).select('data,photo,updated_at').eq('user_id', space).eq('id', id).maybeSingle();
    if (error) throw error;
    if (!r?.data) continue;
    const next: Record<string, unknown> = {};
    if (!isLocked(r.data)) {
      next.data = await box.seal('tote', id, r.data);
      same(await box.open('tote', id, next.data), r.data);
    }
    if (r.photo && !isLockedPhoto(r.photo)) {
      const sealed = await box.sealPhoto('cover', id, r.photo);
      same(await box.openPhoto('cover', id, sealed), r.photo);
      next.photo = sealed;
    }
    if (!Object.keys(next).length) continue;
    found++;
    const { error: e } = await db.from(TOTES).update(next).eq('user_id', space).eq('id', id).eq('updated_at', r.updated_at);
    if (e) throw e;
  }

  const names: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from(PHOTOS).select('name').eq('user_id', space).not('data', 'like', 'tt1.%').order('name').range(from, from + PAGE - 1);
    if (error) throw error;
    names.push(...(data ?? []).map((r) => r.name as string));
    if ((data ?? []).length < PAGE) break;
  }
  for (const name of names) {
    const { data: r, error } = await db.from(PHOTOS).select('data,updated_at').eq('user_id', space).eq('name', name).maybeSingle();
    if (error) throw error;
    if (!r?.data || isLockedPhoto(r.data)) continue;
    const sealed = await box.sealPhoto('inside', name, r.data);
    same(await box.openPhoto('inside', name, sealed), r.data);
    found++;
    const { error: e } = await db.from(PHOTOS).update({ data: sealed }).eq('user_id', space).eq('name', name).eq('updated_at', r.updated_at);
    if (e) throw e;
  }

  const { data: l, error } = await db.from(LISTS).select('data,updated_at').eq('user_id', space).maybeSingle();
  if (error) throw error;
  if (l?.data && !isLocked(l.data)) {
    const sealed = await box.seal('lists', 'all', l.data);
    same(await box.open('lists', 'all', sealed), l.data);
    found++;
    const { error: e } = await db.from(LISTS).update({ data: sealed }).eq('user_id', space).eq('updated_at', l.updated_at);
    if (e) throw e;
  }
  return found;
}
