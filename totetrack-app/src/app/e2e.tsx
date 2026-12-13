import { Directory, File, Paths } from 'expo-file-system';
import { Redirect, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { ToteNative } from '../../modules/tote-native';
import { E2E, e2eDir } from '../lib/e2e';
import { suggestionsFrom } from '../lib/snap';

/**
 * Simulator test builds only (see lib/e2e.ts): runs Snap to add's photo reading on the test photos the test
 * machine put in Documents/e2e-input and saves what Snap would offer to Documents/e2e/snap.json.
 * In App Store builds this address just goes to My Totes.
 */
export default function E2ESnap() {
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
  if (!E2E) return <Redirect href="/" />;
  return (
    <ScrollView contentContainerStyle={{ padding: 24 }}>
      <Stack.Screen options={{ title: 'Test run' }} />
      <Text style={{ fontSize: 18 }}>{status}</Text>
    </ScrollView>
  );
}
