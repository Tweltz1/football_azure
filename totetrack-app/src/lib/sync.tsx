import AsyncStorage from '@react-native-async-storage/async-storage';
import { PackingList, useLists } from './lists';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './auth';
import { useHousehold } from './household';
import { isLocked, isLockedPhoto, lockOldRows, type Box } from './lockbox';
import { notifyPhotosChanged, photoUri } from './photos';
import { RemoteTote, useTotes } from './store';
import { PHOTO_TABLE, supabase, TABLE, LIST_TABLE } from './supabase';
import { acceptKey, findLock, forgetKeys, startOverWithNewKey } from './toteKey';
import { Tote } from './types';

/**
 * Keeps the phone's totes and the signed-in user's cloud copy in step. The phone stays the source
 * of truth while offline; each tote (or deletion) carries an updatedAt time and the newer side wins.
 */
/** The account's tote key as this phone knows it (lockbox.ts). Null until the first sync, or when nothing is locked. */
export type ToteLock = { space: string; id: string; /** Missing when this phone doesn't have the key yet. */ secret?: string; /** The person has saved a copy. */ saved: boolean };

export type SyncState = {
  /** needKey: the backup is locked and this phone doesn't have the tote key, so nothing goes up or comes down. */
  status: 'off' | 'syncing' | 'synced' | 'error' | 'needKey';
  lock: ToteLock | null;
  /** Unlocks with a typed key or one from a link. False when it isn't the right key. */
  enterKey: (text: string, space?: string) => Promise<boolean>;
  /** Clears a backup nobody has the key for and backs this phone's totes up again with a new key. */
  startOver: () => Promise<void>;
  markKeySaved: () => void;
  lastSynced?: number;
  error?: string;
  syncNow: () => void;
  /** Waits for any sync in progress, then syncs once more. True if everything reached the cloud. */
  finishSync: () => Promise<boolean>;
  /**
   * Deletes everything this account has backed up and, unless the same sign-in is also used by
   * another of our apps, the account itself. Returns which of the two happened.
   */
  deleteAccount: () => Promise<'account' | 'data'>;
};

/** Exported for the simulator test, which shows the tote key card without an account. */
export const SyncContext = createContext<SyncState | null>(null);
const Ctx = SyncContext;

type Pushed = Record<string, { at: number; photo?: string }>;
const pushedKey = (uid: string) => `totetrack.pushed.${uid}`;

type Row = { id: string; data: Tote | null; deleted: boolean; updated_at: number };

// Supabase returns at most 1000 rows per request, so read the cloud copy a page at a time.
const PAGE = 500;
async function pullRows(uid: string, box: Box | null): Promise<{ rows: Row[]; unreadable: Set<string> }> {
  const rows: Row[] = [];
  // Rows that don't open are left alone on both sides: never merged in, never written over.
  const unreadable = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(TABLE)
      .select('id,data,deleted,updated_at')
      .eq('user_id', uid)
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const row of (data ?? []) as Row[]) {
      if (!isLocked(row.data)) {
        rows.push(row);
        continue;
      }
      try {
        if (!box) throw new Error('No key');
        rows.push({ ...row, data: await box.open<Tote>('tote', row.id, row.data) });
      } catch {
        unreadable.add(row.id);
      }
    }
    if (!data || data.length < PAGE) return { rows, unreadable };
  }
}

async function photoBase64(name: string, width = 900): Promise<string | null> {
  const uri = photoUri(name);
  if (!uri || !new File(uri).exists) return null;
  try {
    const ref = await ImageManipulator.manipulate(uri).resize({ width }).renderAsync();
    const out = await ref.saveAsync({ base64: true, compress: 0.55, format: SaveFormat.JPEG });
    return out.base64 ?? null;
  } catch {
    return null;
  }
}

async function savePhotoFromCloud(name: string, base64: string) {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ intermediates: true });
  const f = new File(dir, name);
  if (!f.exists) f.create();
  await f.write(base64, { encoding: 'base64' });
}

/** A photo from the cloud, unlocked. Null when it can't be opened, so the rest of the sync carries on. */
async function openPhoto(box: Box | null, slot: 'cover' | 'inside', name: string, data: string): Promise<string | null> {
  if (!isLockedPhoto(data)) return data;
  try {
    return box ? await box.openPhoto(slot, name, data) : null;
  } catch {
    return null;
  }
}

/** Database errors are plain objects, not Errors. */
const errorText = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e));

const savedKey = (id: string) => `totetrack.keySaved.${id}`;
/** Set once a sync found nothing left to lock; the server takes no readable totes after that. */
const allLockedKey = (id: string) => `totetrack.allLocked.${id}`;

/**
 * Inside photos live in their own table, one row per photo, so a tote's row stays small and each
 * photo only goes up once. Uploads photos the cloud is missing, downloads ones this phone is
 * missing, and removes cloud photos no tote uses any more. Failures here never stop tote syncing
 * (for example before the photos table has been set up).
 */
async function syncInsidePhotos(uid: string, totes: Tote[], box: Box | null, tidy: boolean) {
  const used = new Set(totes.flatMap((t) => t.insidePhotos ?? []));
  const cloud = new Map<string, number>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(PHOTO_TABLE)
      .select('name,updated_at')
      .eq('user_id', uid)
      .order('name')
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const r of (data ?? []) as { name: string; updated_at: number }[]) cloud.set(r.name, Number(r.updated_at));
    if (!data || data.length < PAGE) break;
  }
  let downloaded = false;
  for (const name of used) {
    const uri = photoUri(name);
    const here = !!uri && new File(uri).exists;
    if (here && !cloud.has(name)) {
      const photo = await photoBase64(name, 1200);
      if (!photo) continue;
      const b64 = box ? await box.sealPhoto('inside', name, photo) : photo;
      const { error: upError } = await supabase
        .from(PHOTO_TABLE)
        .upsert({ user_id: uid, name, data: b64, updated_at: Date.now() }, { onConflict: 'user_id,name' });
      if (upError) throw upError;
    } else if (!here && cloud.has(name)) {
      const { data: p } = await supabase.from(PHOTO_TABLE).select('data').eq('user_id', uid).eq('name', name).single();
      const photo = p?.data ? await openPhoto(box, 'inside', name, p.data as string) : null;
      if (photo) {
        await savePhotoFromCloud(name, photo);
        downloaded = true;
      }
    }
  }
  if (downloaded) notifyPhotosChanged();
  // With a tote this phone couldn't open, it can't tell which photos are still used.
  if (!tidy) return;
  // Another phone may have uploaded a photo moments before its tote, so leave fresh ones alone.
  const stale = [...cloud].filter(([name, at]) => !used.has(name) && at < Date.now() - 10 * 60 * 1000).map(([name]) => name);
  for (let i = 0; i < stale.length; i += 50) {
    await supabase.from(PHOTO_TABLE).delete().eq('user_id', uid).in('name', stale.slice(i, i + 50));
  }
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const store = useTotes();
  const uid = session?.user.id;
  // A household member syncs the owner's cloud copy (see household.tsx).
  const { space } = useHousehold();
  const [status, setStatus] = useState<SyncState['status']>('off');
  const [lastSynced, setLastSynced] = useState<number>();
  const [error, setError] = useState<string>();
  const [lockNow, setLock] = useState<ToteLock | null>(null);
  // Kept with the account it belongs to, so a different sign-in or household never sees the last one's key.
  const lock = lockNow && lockNow.space === space ? lockNow : null;
  const running = useRef(false);
  const again = useRef(false);
  // Set while the account is being deleted, so a sync can't put the totes straight back.
  const paused = useRef(false);
  const latest = useRef(store);
  const lists = useLists();
  const latestLists = useRef(lists);
  useEffect(() => {
    latest.current = store;
    latestLists.current = lists;
  });

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- re-runs itself via setTimeout
  const run = useCallback(async (): Promise<boolean> => {
    if (!uid || !space || paused.current) return false;
    if (running.current) {
      again.current = true;
      return false;
    }
    let ok = false;
    running.current = true;
    setStatus('syncing');
    try {
      // 0. The tote key: everything below is locked with it before it leaves the phone.
      const found = await findLock(space, space === uid);
      if (found.state === 'needKey') {
        setLock({ space, id: found.id, saved: false });
        setError(undefined);
        setStatus('needKey');
        return false;
      }
      const box = found.state === 'locked' ? found.box : null;
      setLock(box && { space, id: box.id, secret: box.secret, saved: !!(await AsyncStorage.getItem(savedKey(box.id))) });
      // Backed up before locking was on? Lock that first.
      if (box && !(await AsyncStorage.getItem(allLockedKey(box.id)))) {
        if (!(await lockOldRows(supabase, space, box))) await AsyncStorage.setItem(allLockedKey(box.id), '1');
      }

      const pushed: Pushed = JSON.parse((await AsyncStorage.getItem(pushedKey(space))) || '{}');

      // 1. Pull everything the cloud has (without photos) and merge the newer side in.
      const pulled = await pullRows(space, box);
      const remote = new Map<string, Row>(pulled.rows.map((r) => [r.id, r]));
      const { totes, tombstones } = latest.current;
      const localAt = (id: string) => totes.find((t) => t.id === id)?.updatedAt ?? tombstones[id] ?? 0;
      const incoming: RemoteTote[] = [];
      for (const r of remote.values()) {
        const at = Number(r.updated_at);
        if (at > localAt(r.id)) incoming.push({ id: r.id, data: r.data, deleted: r.deleted, updatedAt: at });
        pushed[r.id] = { at, photo: r.data?.photo ?? pushed[r.id]?.photo };
      }
      // Photos for incoming totes that this phone doesn't have yet.
      for (const r of incoming) {
        const name = r.data?.photo;
        if (!name) continue;
        const uri = photoUri(name);
        if (uri && new File(uri).exists) continue;
        const { data: p } = await supabase.from(TABLE).select('photo').eq('user_id', space).eq('id', r.id).single();
        const photo = p?.photo ? await openPhoto(box, 'cover', r.id, p.photo as string) : null;
        if (photo) await savePhotoFromCloud(name, photo);
      }
      latest.current.mergeRemote(incoming);

      // 2. Push anything on the phone that's newer than the cloud.
      const upserts: Record<string, unknown>[] = [];
      const photoOf = new Map<string, string | undefined>();
      for (const t of totes) {
        if (pulled.unreadable.has(t.id)) continue;
        const r = remote.get(t.id);
        if (r && Number(r.updated_at) >= t.updatedAt) continue;
        const row: Record<string, unknown> = { user_id: space, id: t.id, data: box ? await box.seal('tote', t.id, t) : t, deleted: false, updated_at: t.updatedAt };
        if (t.photo !== pushed[t.id]?.photo || !r) {
          const photo = t.photo ? await photoBase64(t.photo) : null;
          row.photo = photo && box ? await box.sealPhoto('cover', t.id, photo) : photo;
        }
        photoOf.set(t.id, t.photo);
        upserts.push(row);
      }
      for (const [id, at] of Object.entries(tombstones)) {
        if (pulled.unreadable.has(id)) continue;
        const r = remote.get(id);
        if (!r || (Number(r.updated_at) < at && !r.deleted)) {
          upserts.push({ user_id: space, id, data: null, photo: null, deleted: true, updated_at: at });
        }
      }
      // Rows with and without a photo column go separately so a missing photo field never clears one.
      const withPhoto = upserts.filter((u) => 'photo' in u);
      const withoutPhoto = upserts.filter((u) => !('photo' in u));
      for (const batch of [withPhoto, withoutPhoto]) {
        for (let i = 0; i < batch.length; i += 25) {
          const { error: pushError } = await supabase.from(TABLE).upsert(batch.slice(i, i + 25), { onConflict: 'user_id,id' });
          if (pushError) throw pushError;
        }
      }
      for (const u of upserts) {
        pushed[u.id as string] = { at: u.updated_at as number, photo: photoOf.get(u.id as string) };
      }
      await AsyncStorage.setItem(pushedKey(space), JSON.stringify(pushed));

      // 3. Inside photos, for the totes as they stand after this sync.
      const incomingIds = new Set(incoming.map((r) => r.id));
      const after = [...totes.filter((t) => !incomingIds.has(t.id)), ...incoming.flatMap((r) => (!r.deleted && r.data ? [r.data] : []))];
      await syncInsidePhotos(space, after, box, !pulled.unreadable.size).catch(() => {});

      // 4. Packing lists: the whole set is one row per account, and the newer side wins.
      try {
        const { data: lr, error: listError } = await supabase.from(LIST_TABLE).select('data,updated_at').eq('user_id', space).maybeSingle();
        if (listError) throw listError;
        const L = latestLists.current;
        const remoteAt = lr ? Number(lr.updated_at) : 0;
        if (lr && remoteAt > L.updatedAt) {
          if (!isLocked(lr.data) || box) L.replaceAll((box ? await box.open<PackingList[] | null>('lists', 'all', lr.data) : (lr.data as PackingList[] | null)) ?? [], remoteAt);
        } else if (L.updatedAt > remoteAt) {
          const { error: upError } = await supabase
            .from(LIST_TABLE)
            .upsert({ user_id: space, data: box ? await box.seal('lists', 'all', L.lists) : L.lists, updated_at: L.updatedAt }, { onConflict: 'user_id' });
          if (upError) throw upError;
        }
      } catch {
        // The lists table may not be set up yet; totes keep syncing either way.
      }
      if (pulled.unreadable.size) throw new Error(`${pulled.unreadable.size} of your backed-up totes couldn’t be unlocked. They were left as they are. Email support@weltzcraft.com for help.`);
      setLastSynced(Date.now());
      setError(undefined);
      setStatus('synced');
      ok = true;
    } catch (e) {
      setError(errorText(e));
      setStatus('error');
    } finally {
      running.current = false;
      if (again.current) {
        again.current = false;
        setTimeout(run, 500);
      }
    }
    return ok;
  }, [uid, space]);

  const newestRun = useRef(run);
  useEffect(() => {
    newestRun.current = run;
  });

  // Sync on sign-in, when the app comes back to the screen, and shortly after any change.
  useEffect(() => {
    if (!uid || !space || !store.ready || !lists.ready) return;
    run();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => sub.remove();
  }, [uid, space, store.ready, lists.ready, run]);

  // After a failed sync (no signal, say), or while iCloud Keychain is still bringing the tote key, try again in a little while.
  useEffect(() => {
    if ((status !== 'error' && status !== 'needKey') || !uid) return;
    const t = setTimeout(run, 30000);
    return () => clearTimeout(t);
  }, [status, uid, run]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!uid) return;
    const t = setTimeout(run, 1500);
    return () => clearTimeout(t);
  }, [store.totes, store.tombstones, lists.updatedAt, uid, run]);

  const value = useMemo<SyncState>(
    () => ({
      status: uid ? status : 'off',
      lock,
      enterKey: async (text, where) => {
        const target = where ?? space;
        if (!target) return false;
        if (!(await acceptKey(target, text, target === space ? lock?.id : undefined))) return false;
        // Joining a household changes whose totes this phone syncs a moment later, so use the newest sync.
        setTimeout(() => newestRun.current(), 300);
        return true;
      },
      startOver: async () => {
        if (!space || space !== uid) return;
        paused.current = true;
        try {
          for (let i = 0; running.current && i < 100; i++) await new Promise((r) => setTimeout(r, 150));
          await startOverWithNewKey(space);
          // Nothing of this phone's is in the cloud any more, so every photo goes up again too.
          await AsyncStorage.removeItem(pushedKey(space));
        } finally {
          paused.current = false;
        }
        run();
      },
      markKeySaved: () => {
        if (!lock) return;
        AsyncStorage.setItem(savedKey(lock.id), '1').catch(() => {});
        setLock({ ...lock, saved: true });
      },
      lastSynced,
      error,
      syncNow: run,
      finishSync: async () => {
        for (let i = 0; running.current && i < 200; i++) await new Promise((r) => setTimeout(r, 150));
        again.current = false;
        return run();
      },
      deleteAccount: async () => {
        if (!uid) return 'data';
        paused.current = true;
        try {
          // Let a sync that's already going finish first.
          for (let i = 0; running.current && i < 100; i++) await new Promise((r) => setTimeout(r, 150));
          // tools/setup_supabase.py creates this function. It deletes the backed-up totes and photos,
          // then the sign-in itself unless another app's data still belongs to it.
          const { data, error: rpcError } = await supabase.rpc('totetrack_delete_account');
          if (rpcError) throw rpcError;
          await forgetKeys(uid).catch(() => {});
          setLock(null);
          await AsyncStorage.removeItem(pushedKey(uid));
          if (space && space !== uid) await AsyncStorage.removeItem(pushedKey(space));
          return data === 'account' ? 'account' : 'data';
        } finally {
          paused.current = false;
        }
      },
    }),
    [status, lastSynced, error, run, uid, space, lock],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSync(): SyncState {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSync must be used inside SyncProvider');
  return s;
}
