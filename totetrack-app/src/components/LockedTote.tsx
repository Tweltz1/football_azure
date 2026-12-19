import { router, Stack } from 'expo-router';
import { View } from 'react-native';
import { Tote } from '../lib/types';
import { usePro } from '../lib/pro';
import { Button, EmptyState } from './ui';

/**
 * A tote past the free limit after Pro ended: it still scans and shows its name, but what's inside waits
 * until Pro is back. Nothing is deleted.
 */
export function LockedTote({ tote }: { tote: Tote }) {
  const pro = usePro();
  return (
    <>
      <Stack.Screen options={{ title: tote.name || 'Tote' }} />
      <EmptyState
        icon="lock-closed-outline"
        title={tote.name || 'Untitled tote'}
        body="Resubscribe to see what's inside. Everything in this tote is still saved and comes back as soon as you have ToteTrack Pro again."
        action={
          <View style={{ gap: 10, alignSelf: 'stretch' }}>
            <Button title="Get ToteTrack Pro" icon="star" onPress={() => router.push('/pro')} />
            {pro.canPick ? <Button title="Choose your 5 open totes" variant="secondary" icon="checkmark-circle-outline" onPress={() => router.push('/keep')} /> : null}
          </View>
        }
      />
    </>
  );
}
