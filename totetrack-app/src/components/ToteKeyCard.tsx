import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHousehold } from '../lib/household';
import { keyLink } from '../lib/householdLink';
import { cleanKey, showKey } from '../lib/lockbox';
import { useTotes } from '../lib/store';
import { useSync } from '../lib/sync';
import { radius, useTheme } from '../lib/theme';
import { Button, Card } from './ui';

/**
 * Account screen: the tote key. Totes are locked with it before they're backed up, so nobody at Weltzcraft can read
 * them (or get them back). Shows and saves the key, or asks for it on a phone that doesn't have it yet.
 */
export function ToteKeyCard() {
  const t = useTheme();
  const sync = useSync();
  const h = useHousehold();
  const { totes } = useTotes();
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const { lock } = sync;
  if (!lock) return null;

  const member = h.role === 'member';
  const owner = h.members.find((m) => m.owner)?.email ?? 'the person who shares their totes with you';
  const fail = (e: unknown) => Alert.alert('Tote key', e instanceof Error ? e.message : String(e));

  if (!lock.secret) {
    const unlock = async () => {
      setBusy(true);
      try {
        if (await sync.enterKey(typed)) setTyped('');
        else Alert.alert('That key didn’t work', 'Check each letter and number. A tote key has 24 of them.');
      } catch (e) {
        fail(e);
      } finally {
        setBusy(false);
      }
    };
    const startOver = () =>
      Alert.alert(
        'Start over without the key?',
        `This permanently deletes the locked backup, because nobody can open it without the key. ${
          totes.length ? `The ${totes.length === 1 ? '1 tote' : `${totes.length} totes`} on this phone will be backed up again with a new key.` : 'There are no totes on this phone, so you would start from nothing.'
        } If another phone still has your totes, open ToteTrack there instead and save the key.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete locked backup', style: 'destructive', onPress: () => sync.startOver().catch(fail) },
        ],
      );
    return (
      <Card style={styles.card}>
        <Head title="Enter your tote key" />
        <Text style={[styles.body, { color: t.textMuted }]}>
          {member
            ? `These totes are locked. Ask ${owner} to open Account in ToteTrack and tap “Send key to my household”.`
            : 'Your totes are locked with a key that stays on your devices. If you use iCloud Keychain, it arrives here by itself, which can take a few minutes on a new iPhone. Otherwise type the key you saved, or find it in Account on your other phone.'}
        </Text>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
          placeholderTextColor={t.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel="Tote key"
          style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
        />
        <Button title="Unlock" icon="lock-open-outline" onPress={unlock} disabled={!cleanKey(typed)} loading={busy} />
        {member ? null : (
          <Pressable onPress={startOver} style={{ alignSelf: 'center', padding: 6 }}>
            <Text style={{ color: t.danger, fontWeight: '600' }}>I lost my key</Text>
          </Pressable>
        )}
      </Card>
    );
  }

  const secret = lock.secret;
  const save = async () => {
    try {
      const r = await Share.share({ message: `My ToteTrack tote key: ${showKey(secret)}\n\nKeep this somewhere safe. It opens my totes on a new phone, and Weltzcraft can’t get it back for me.` });
      if (r.action === Share.sharedAction) sync.markKeySaved();
    } catch (e) {
      fail(e);
    }
  };
  const send = async () => {
    try {
      await Share.share({ message: `Tap to unlock our shared totes in ToteTrack: ${keyLink(secret)}\n\nOr open Account in ToteTrack and enter this tote key: ${showKey(secret)}` });
    } catch (e) {
      fail(e);
    }
  };
  return (
    <Card style={styles.card}>
      <Head title="Your totes are locked" />
      <Text style={[styles.body, { color: t.textMuted }]}>
        {member
          ? 'The totes you share are locked with your household’s tote key. Weltzcraft can’t read them.'
          : 'Only phones with your tote key can read your totes. Weltzcraft can’t read them, and can’t get them back if you lose the key. Save a copy somewhere safe.'}
      </Text>
      {shown ? (
        <Text selectable style={[styles.key, { color: t.text }]}>
          {showKey(secret)}
        </Text>
      ) : null}
      {member ? null : <Button title={lock.saved ? 'Save another copy' : 'Save my tote key'} icon="key-outline" variant={lock.saved ? 'secondary' : 'primary'} onPress={save} />}
      {h.role === 'owner' ? <Button title="Send key to my household" icon="people-outline" variant="secondary" onPress={send} /> : null}
      <Pressable onPress={() => setShown((v) => !v)} style={{ alignSelf: 'center', padding: 6 }}>
        <Text style={{ color: t.primary, fontWeight: '600' }}>{shown ? 'Hide key' : 'Show key'}</Text>
      </Pressable>
      {shown && !member && !lock.saved ? (
        <Pressable onPress={sync.markKeySaved} style={{ alignSelf: 'center', padding: 6 }}>
          <Text style={{ color: t.primary, fontWeight: '600' }}>I wrote it down</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

function Head({ title }: { title: string }) {
  const t = useTheme();
  return (
    <View style={styles.head}>
      <Ionicons name="key" size={22} color={t.primary} />
      <Text style={[styles.title, { color: t.text }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 20, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '700', flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  key: { fontSize: 17, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'], lineHeight: 26 },
  input: { height: 48, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
