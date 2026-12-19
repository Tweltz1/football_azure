import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, tap, ToteBadge } from '../components/ui';
import { FREE_TOTE_LIMIT, usePro } from '../lib/pro';
import { itemCount, useTotes } from '../lib/store';
import { radius, useTheme } from '../lib/theme';

/**
 * After ToteTrack Pro ends: pick the totes that stay fully usable. The pick is made once and stays until
 * Pro is bought again, so it can't be swapped around to open every tote in turn.
 */
export default function KeepTotes() {
  const t = useTheme();
  const pro = usePro();
  const { totes } = useTotes();
  const [chosen, setChosen] = useState<string[]>(() => pro.keptIds.slice(0, FREE_TOTE_LIMIT));
  const [busy, setBusy] = useState(false);
  const sorted = useMemo(() => [...totes].sort((a, b) => a.name.localeCompare(b.name)), [totes]);

  const toggle = (id: string) => {
    tap();
    setChosen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= FREE_TOTE_LIMIT ? cur : [...cur, id]));
  };

  const save = () =>
    Alert.alert(
      `Keep these ${chosen.length} totes open?`,
      "You can't change this choice later. Getting ToteTrack Pro again opens every tote.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Keep these',
          onPress: async () => {
            setBusy(true);
            try {
              await pro.pick(chosen);
              router.back();
            } catch (e) {
              Alert.alert('Couldn’t save', e instanceof Error ? e.message : String(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );

  return (
    <>
      <Stack.Screen options={{ title: 'Choose your open totes' }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <Text style={{ color: t.textMuted, fontSize: 15, lineHeight: 21 }}>
          Without Pro, {FREE_TOTE_LIMIT} totes stay fully open. The rest still scan and show their names, and everything in them is kept for when you get Pro again. You can choose once.
        </Text>
        {sorted.map((tote) => {
          const on = chosen.includes(tote.id);
          return (
            <Pressable
              key={tote.id}
              onPress={() => toggle(tote.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.row, { backgroundColor: t.card, borderColor: on ? t.primary : 'transparent' }]}
            >
              <ToteBadge color={tote.color} icon={tote.icon} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontWeight: '600', fontSize: 16 }} numberOfLines={1}>{tote.name || 'Untitled tote'}</Text>
                <Text style={{ color: t.textMuted, fontSize: 13 }}>{itemCount(tote)} items</Text>
              </View>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? t.primary : t.textMuted} />
            </Pressable>
          );
        })}
        <Button title={`Keep ${chosen.length} of ${FREE_TOTE_LIMIT} open`} icon="lock-open-outline" onPress={save} disabled={!chosen.length || !pro.canPick} loading={busy} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 2 },
});
