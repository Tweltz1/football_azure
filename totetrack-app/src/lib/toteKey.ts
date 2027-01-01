import * as Crypto from 'expo-crypto';
import { ToteNative } from '../../modules/tote-native';
import { cleanKey, keyId, makeBox, newKey, type Box, type Primitives } from './lockbox';
import { supabase } from './supabase';

/**
 * Where this phone's tote keys live: the iPhone Keychain, in the part iCloud Keychain carries to the person's other
 * iPhones (end-to-end encrypted by Apple). Each is filed as "<account>.<key id>", so two phones making a key at the
 * same moment can't overwrite each other's. Keys stay after signing out, so signing back in just works.
 */
export const phoneCrypto: Primitives = {
  sha256: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  random: (n) => Crypto.getRandomBytes(n),
  encrypt: async (keyHex, plain, aad) => {
    const key = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
    return (await Crypto.aesEncryptAsync(plain, key, { additionalData: aad })).combined('base64');
  },
  decrypt: async (keyHex, sealed, aad) => {
    const key = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
    return Crypto.aesDecryptAsync(Crypto.AESSealedData.fromCombined(sealed), key, { output: 'base64', additionalData: aad });
  },
};

const file = (space: string, id: string) => `${space}.${id}`;

/** True once the key is really in the Keychain (read back to be sure). */
async function keep(space: string, secret: string): Promise<boolean> {
  if (!ToteNative?.secretSet || !ToteNative.secretGet) return false;
  const name = file(space, await keyId(phoneCrypto, secret));
  return (await ToteNative.secretSet(name, secret)) && (await ToteNative.secretGet(name)) === secret;
}

/** open: nothing is locked yet; locked: here's the key; needKey: it's locked and this phone doesn't have the key. */
export type LockState = { state: 'open' } | { state: 'locked'; box: Box } | { state: 'needKey'; id: string };

/**
 * Finds the key for an account's totes, or makes one the first time (only the owner's phone does, and only once the
 * server says locking is on). The key is safely in the Keychain before the server hears about it.
 */
export async function findLock(space: string, mine: boolean): Promise<LockState> {
  const { data, error } = await supabase.rpc('totetrack_key_info', { space });
  // Keychain trouble here must not stop totes that were never locked from backing up.
  const saved = ((await ToteNative?.secretList?.().catch(() => [])) ?? []).filter((n) => n.startsWith(`${space}.`));
  if (error) {
    // A server without locking; but once this phone has a key, never fall back to saving readable totes.
    if (!saved.length && /could not find the function|does not exist/i.test(error.message)) return { state: 'open' };
    throw error;
  }
  let id = (data as { id: string | null }).id;
  if (!id) {
    const old = saved.length ? await ToteNative!.secretGet!(saved[0]) : null;
    if (!mine) {
      if (old) throw new Error('Waiting for the household owner to lock these totes again.');
      return { state: 'open' };
    }
    if (!old && !(data as { on: boolean }).on) return { state: 'open' };
    const secret = old ?? newKey(phoneCrypto);
    if (!(await keep(space, secret))) return { state: 'open' };
    const { data: used, error: e } = await supabase.rpc('totetrack_key_set', { key_id: await keyId(phoneCrypto, secret) });
    if (e) throw e;
    id = String(used);
  }
  const secret = await ToteNative?.secretGet?.(file(space, id));
  return secret ? { state: 'locked', box: await makeBox(phoneCrypto, space, secret) } : { state: 'needKey', id };
}

/** Saves a tote key someone typed or got in a link. False when it isn't the key for these totes (`id`, if known). */
export async function acceptKey(space: string, text: string, id?: string): Promise<boolean> {
  const secret = cleanKey(text);
  if (!secret || (id && (await keyId(phoneCrypto, secret)) !== id)) return false;
  if (!(await keep(space, secret))) throw new Error('This iPhone couldn’t save the key. Try again.');
  return true;
}

/** Lost the key everywhere: clears the unreadable backup and starts a new key. This phone's totes go up again after. */
export async function startOverWithNewKey(space: string): Promise<void> {
  const secret = newKey(phoneCrypto);
  if (!(await keep(space, secret))) throw new Error('This iPhone couldn’t save a new key. Try again.');
  const { error } = await supabase.rpc('totetrack_key_reset', { key_id: await keyId(phoneCrypto, secret) });
  if (error) throw error;
}

/** Account deleted: its keys go too. */
export async function forgetKeys(space: string): Promise<void> {
  for (const n of (await ToteNative?.secretList?.()) ?? []) if (n.startsWith(`${space}.`)) await ToteNative?.secretDelete?.(n);
}
