import { Directory, File, Paths } from 'expo-file-system';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { ToteNative } from '../../modules/tote-native';
import { E2E, e2eDir } from '../lib/e2e';
import { ToteKeyCard } from '../components/ToteKeyCard';
import { makeBox } from '../lib/lockbox';
import { suggestionsFrom } from '../lib/snap';
import { SyncContext, useSync } from '../lib/sync';
import { phoneCrypto } from '../lib/toteKey';

/**
 * Simulator test builds only (see lib/e2e.ts): runs Snap to add's photo reading on the test photos the test
 * machine put in Documents/e2e-input and saves what Snap would offer to Documents/e2e/snap.json.
 * In App Store builds this address just goes to My Totes.
 */
export default function E2EPage() {
  const { show } = useLocalSearchParams<{ show?: string }>();
  if (!E2E) return <Redirect href="/" />;
  return show ? <E2EToteKey show={show} /> : <E2ESnap />;
}

const TEST_KEY = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Made by `node tools/lock_check.mjs --vector`, to prove the iPhone and the checks lock things the same way. */
const FROM_NODE = '+a+b02Rc4wYl/Wewjoe11vWfLxQIIs2f4CG951CM9F/AtpnAC8mbnRHTzWkBy7Yuiw==';

/** Tries the locking with the iPhone's own crypto and Keychain (lock.json), and shows the tote key card. */
function E2EToteKey({ show }: { show: string }) {
  const sync = useSync();
  const [status, setStatus] = useState('Running…');
  useEffect(() => {
    (async () => {
      const r: Record<string, unknown> = {};
      try {
        const box = await makeBox(phoneCrypto, 'E2E', TEST_KEY);
        r.id = box.id;
        r.readsNode = (await box.open<{ name: string }>('tote', 'vector', { v: 1, k: box.id, c: FROM_NODE })).name === 'Noël 🎄';
        const sealed = await box.seal('tote', 't', { name: 'Déco 🎄' });
        r.roundTrip = (await box.open<{ name: string }>('tote', 't', sealed)).name === 'Déco 🎄';
        r.refusesOther = await box.open('tote', 'u', sealed).then(() => false, () => true);
        const photo = 'QUJD'.repeat(75000);
        const started = Date.now();
        r.photo = (await box.openPhoto('inside', 'p', await box.sealPhoto('inside', 'p', photo))) === photo;
        r.photoMs = Date.now() - started;
      } catch (e) {
        r.error = e instanceof Error ? e.message : String(e);
      }
      try {
        await ToteNative!.secretSet!('e2e.test', 'one');
        await ToteNative!.secretSet!('e2e.test', 'two');
        r.keychain = (await ToteNative!.secretGet!('e2e.test')) === 'two' && (await ToteNative!.secretList!()).includes('e2e.test');
        await ToteNative!.secretDelete!('e2e.test');
        r.keychainGone = (await ToteNative!.secretGet!('e2e.test')) === null;
      } catch (e) {
        r.keychainError = e instanceof Error ? e.message : String(e);
      }
      new File(e2eDir(), 'lock.json').writeSync(JSON.stringify(r));
      setStatus('Lock test done');
    })();
  }, []);
  const lock = { space: 'E2E', id: 'x', secret: show === 'locked' ? TEST_KEY : undefined, saved: false };
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Test run' }} />
      <Text style={{ fontSize: 18 }}>{status}</Text>
      <SyncContext.Provider value={{ ...sync, lock }}>
        <ToteKeyCard />
      </SyncContext.Provider>
    </ScrollView>
  );
}

function E2ESnap() {
  const [status, setStatus] = useState('Running…');
  useEffect(() => {
    if (!E2E) return;
    (async () => {
      const results: Record<string, unknown> = {};
      try {
        const dir = new Directory(Paths.document, 'e2e-input');
        const photos = dir.exists ? dir.list().filter((f): f is File => f instanceof File && /\.(jpe?g|png)$/i.test(f.name)) : [];
        for (const f of photos) {
          const started = Date.now();
          try {
            const r = await ToteNative!.analyzePhoto(f.uri);
            results[f.name] = {
              ms: Date.now() - started,
              namer: r.namer ?? null,
              named: (r.named ?? []).slice(0, 5).map((n) => ({ name: n.name, confidence: n.confidence, spots: n.spots })),
              objects: (r.objects ?? []).map((o) => ({ label: o.label, confidence: o.confidence })),
              labels: r.labels.slice(0, 8),
              text: r.text.slice(0, 8),
              suggestions: suggestionsFrom(r).map((s) => ({ name: s.name, from: s.from, sure: s.sure, qty: s.qty })),
            };
          } catch (e) {
            results[f.name] = { error: e instanceof Error ? e.message : String(e) };
          }
        }
        new File(e2eDir(), 'snap.json').writeSync(JSON.stringify({ native: !!ToteNative, photos: photos.length, results }, null, 1));
        setStatus(`E2E done: ${photos.length} photos`);
      } catch (e) {
        setStatus(`E2E failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    })();
  }, []);
  return (
    <ScrollView contentContainerStyle={{ padding: 24 }}>
      <Stack.Screen options={{ title: 'Test run' }} />
      <Text style={{ fontSize: 18 }}>{status}</Text>
    </ScrollView>
  );
}
