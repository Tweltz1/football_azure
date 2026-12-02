// "What can I make?": snap the fridge or pantry (read on the phone by Apple Vision, nothing uploaded) or type
// what you have, and see recipes you can make now or with one or two more things.
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { findFood, photoReadingAvailable } from '../../modules/recipe-reader';
import { RecipePicture } from '../components/RecipePicture';
import { Button, Card, lift, SectionTitle, tap } from '../components/ui';
import { capFirst, titleCase } from '../lib/caps';
import { matchesFilters, rulesOf } from '../lib/diet';
import { LIBRARY } from '../lib/library';
import { CookMatch, coreName, ingredientsFromScan, labelVocab, whatCanIMake } from '../lib/pantry';
import { usePlan } from '../lib/plan';
import { newItems, SUGGESTED } from '../lib/recipes';
import { useData } from '../lib/store';
import { radius, useTheme } from '../lib/theme';

const KEY = 'shopstride.kitchen.v1';

type Have = { name: string; fromPhoto?: boolean };
type Saved = { have: Have[]; basics: boolean };

/** Adds names to the kitchen list, skipping ones already there (by core name: "Eggs" = "2 large eggs"). */
function mergeHave(cur: Have[], names: string[], fromPhoto: boolean): Have[] {
  const keys = new Set(cur.map((h) => coreName(h.name)));
  const next = [...cur];
  for (const raw of names) {
    const name = raw.trim();
    const key = coreName(name);
    if (!name || !key || keys.has(key)) continue;
    keys.add(key);
    next.push({ name: capFirst(name.toLowerCase()), ...(fromPhoto ? { fromPhoto } : {}) });
  }
  return next;
}

export default function CookScreen() {
  const t = useTheme();
  const { myRecipes, items, addItems } = useData();
  const { plan } = usePlan();
  const [have, setHave] = useState<Have[]>([]);
  const [basics, setBasics] = useState(true);
  const [ready, setReady] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  // groceryrunner://cook?have=eggs,spinach,rice opens with those already added (links, and the build's screenshots).
  const { have: givenHave } = useLocalSearchParams<{ have?: string }>();

  // What's in your kitchen is remembered on this phone until you clear it.
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Saved;
        if (Array.isArray(saved.have)) setHave(saved.have);
        if (typeof saved.basics === 'boolean') setBasics(saved.basics);
      })
      .catch(() => {})
      .finally(() => {
        if (givenHave) setHave((cur) => mergeHave(cur, givenHave.split(','), false));
        setReady(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify({ have, basics } satisfies Saved)).catch(() => {});
  }, [have, basics, ready]);

  const rules = rulesOf(plan.prefs);
  const rulesKey = rules.join();
  const pool = useMemo(
    () => [...myRecipes, ...SUGGESTED, ...LIBRARY].filter((r) => matchesFilters(r, rulesKey ? rulesKey.split(',') : [])),
    [myRecipes, rulesKey],
  );
  const vocab = useMemo(() => labelVocab([...SUGGESTED, ...LIBRARY]), []);
  const matches = useMemo(() => whatCanIMake(pool, have.map((h) => h.name), { assumeBasics: basics }), [pool, have, basics]);

  const addNames = (names: string[], fromPhoto = false) => setHave((cur) => mergeHave(cur, names, fromPhoto));

  const submit = () => {
    const names = text.split(/,|\n| and /).map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    addNames(names);
    setText('');
  };

  const photo = async (from: 'camera' | 'library') => {
    setNote(null);
    if (!photoReadingAvailable) {
      setNote('Reading photos needs the iPhone app from TestFlight. You can still type what you have.');
      return;
    }
    if (from === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setNote('Camera access is off. Turn it on in Settings, or choose a photo instead.');
        return;
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
    const result =
      from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets[0]) return;
    setBusy(true);
    try {
      const found = ingredientsFromScan(await findFood(result.assets[0].uri), vocab);
      const before = new Set(have.map((h) => coreName(h.name)));
      const fresh = found.filter((f) => !before.has(coreName(f.name)));
      addNames(found.map((f) => f.name), true);
      setNote(
        !found.length
          ? 'Didn’t spot any food in that photo. Try a closer shot of one shelf with labels facing out, or type what you have.'
          : fresh.length
            ? `Found ${fresh.length}: ${fresh.map((f) => f.name).join(', ')}. Tap any that are wrong to remove them, and add what it missed.`
            : 'Everything in that photo is already on your list.',
      );
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onList = items.map((i) => i.name);
  const addMissing = (m: CookMatch) => {
    const names = newItems(m.missing.map((i) => i.item), onList);
    if (names.length) addItems(names);
    setAdded((cur) => [...cur, m.recipe.id]);
  };

  const now = matches.filter((m) => m.missing.length === 0);
  const close = matches.filter((m) => m.missing.length > 0 && m.missing.length <= 2);
  const more = matches.filter((m) => m.missing.length > 2);

  const row = (m: CookMatch) => {
    const uses = m.have.map((i) => capFirst(coreName(i.item))).filter((v, i, all) => all.indexOf(v) === i);
    const need = m.missing.map((i) => capFirst(i.item));
    const done = added.includes(m.recipe.id);
    return (
      <Pressable
        key={m.recipe.id}
        accessibilityRole="button"
        accessibilityLabel={`${m.recipe.title}. Uses ${uses.join(', ')}.${need.length ? ` Needs ${need.join(', ')}.` : ' You have everything.'}`}
        onPress={() => router.push(`/recipe/${m.recipe.id}`)}
        style={({ pressed }) => [styles.card, { backgroundColor: t.card, opacity: pressed ? 0.9 : 1 }, lift(t)]}
      >
        <RecipePicture recipe={m.recipe} size={72} style={{ width: 72, borderRadius: radius.md }} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }} numberOfLines={2}>
            {titleCase(m.recipe.title)}
          </Text>
          <Text style={{ color: t.primary, fontSize: 13 }} numberOfLines={2}>
            Uses {uses.join(', ')}
          </Text>
          {need.length > 0 && (
            <Text style={{ color: t.accent, fontSize: 13 }} numberOfLines={2}>
              Need {need.join(', ')}
            </Text>
          )}
          {need.length > 0 && (
            <Pressable
              accessibilityRole="button"
              disabled={done}
              hitSlop={6}
              onPress={() => {
                tap();
                addMissing(m);
              }}
              style={[styles.addBtn, { backgroundColor: done ? t.cardAlt : t.primarySoft }]}
            >
              <Ionicons name={done ? 'checkmark' : 'add'} size={15} color={t.primary} />
              <Text style={{ color: t.primary, fontWeight: '700', fontSize: 13 }}>
                {done ? 'On your list' : need.length === 1 ? 'Add it to my list' : `Add ${need.length} to my list`}
              </Text>
            </Pressable>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: t.textMuted, fontSize: 15 }}>
        Snap your fridge or pantry, or type what you have, and see what you can cook tonight.
      </Text>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Snap a photo" icon="camera" onPress={() => photo('camera')} disabled={busy} style={{ flex: 1 }} />
        <Button title="Choose photo" icon="images" variant="secondary" onPress={() => photo('library')} disabled={busy} style={{ flex: 1 }} />
      </View>
      {busy && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator color={t.primary} />
          <Text style={{ color: t.textMuted }}>Looking at your photo…</Text>
        </View>
      )}
      {!!note && (
        <View style={[styles.note, { backgroundColor: t.primarySoft }]}>
          <Ionicons name="sparkles" size={18} color={t.primary} />
          <Text style={{ flex: 1, color: t.text, fontSize: 14 }}>{note}</Text>
        </View>
      )}

      <View style={[styles.input, { backgroundColor: t.cardAlt }]}>
        <Ionicons name="add-circle" size={20} color={t.primary} />
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          returnKeyType="done"
          placeholder="Add what you have: eggs, spinach, rice"
          placeholderTextColor={t.textMuted}
          autoCapitalize="none"
          style={{ flex: 1, fontSize: 16, paddingVertical: 11, color: t.text }}
        />
        {!!text.trim() && (
          <Pressable accessibilityRole="button" onPress={submit} hitSlop={8}>
            <Text style={{ color: t.primary, fontWeight: '700' }}>Add</Text>
          </Pressable>
        )}
      </View>

      {have.length > 0 && (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: t.text, fontWeight: '700', fontSize: 16 }}>In your kitchen · {have.length}</Text>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { tap(); setHave([]); setAdded([]); setNote(null); }}>
              <Text style={{ color: t.textMuted, fontWeight: '600' }}>Clear</Text>
            </Pressable>
          </View>
          <View style={styles.chips}>
            {have.map((h) => (
              <Pressable
                key={h.name}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${h.name}`}
                onPress={() => {
                  tap();
                  setHave((cur) => cur.filter((x) => x.name !== h.name));
                }}
                style={[styles.chip, { backgroundColor: h.fromPhoto ? t.primarySoft : t.cardAlt }]}
              >
                {h.fromPhoto && <Ionicons name="camera" size={13} color={t.primary} />}
                <Text style={{ color: t.text, fontWeight: '600' }}>{h.name}</Text>
                <Ionicons name="close" size={14} color={t.textMuted} />
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ flex: 1, color: t.textMuted, fontSize: 13 }}>I have salt, oil, flour, sugar and spices</Text>
            <Switch value={basics} onValueChange={setBasics} accessibilityLabel="I have salt, oil, flour, sugar and spices" />
          </View>
        </Card>
      )}

      {have.length > 0 && !matches.length && (
        <Text style={{ color: t.textMuted }}>
          No recipes use these yet. Add a few more things you have, like a meat, a vegetable and a starch.
        </Text>
      )}
      {now.length > 0 && <SectionTitle>{`Make it now · ${now.length}`}</SectionTitle>}
      {now.slice(0, 20).map(row)}
      {close.length > 0 && <SectionTitle>{`Need 1 or 2 things · ${close.length}`}</SectionTitle>}
      {close.slice(0, 20).map(row)}
      {more.length > 0 && <SectionTitle>{`Need 3 things · ${more.length}`}</SectionTitle>}
      {more.slice(0, 10).map(row)}
      {rules.length > 0 && have.length > 0 && (
        <Text style={{ color: t.textMuted, fontSize: 12 }}>Only recipes that fit your diet choices on the Plan tab.</Text>
      )}
      {!have.length && (
        <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 8 }}>
          Photos are read on your iPhone and never uploaded. Labels facing out and one shelf at a time work best.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  input: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 999 },
  note: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md, alignItems: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  card: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: radius.lg },
  addBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, marginTop: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
});
