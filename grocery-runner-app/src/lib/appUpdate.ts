// "Update Available" / "Update Required" pop-up (the iPhone's own alert). When the app opens or comes back to the
// front it asks weltzcraft.com/api/app-versions for the version on the App Store and the required minimum
// (weltzcraft-site/app-versions.json on main):
// - Newer version on the store: Not Now / Update, at most once a day and 3 times per version, starting a day after
//   that version came out (Apple can take that long to offer it everywhere).
// - This version is below the required minimum and the fix is live: Update only, every time the app opens.
// Nothing shows when the phone's iOS is too old for the new version, in screenshot builds, or when offline.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect } from 'react';
import { Alert, AppState, Linking, Platform } from 'react-native';
import { DEMO } from './demo';
import { updateToShow, type AppVersionInfo } from './updateRule';

const APP_KEY = 'shopstride';
const VERSIONS_URL = 'https://weltzcraft.com/api/app-versions';
const SEEN_KEY = 'app-update-seen'; // JSON { version, at, count } for the optional prompt

let showing = false;

async function check(): Promise<void> {
  const current = Constants.expoConfig?.version;
  if (showing || !current || Platform.OS !== 'ios') return;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  let info: AppVersionInfo | undefined;
  try {
    const r = await fetch(VERSIONS_URL, { signal: ctrl.signal });
    info = r.ok ? (await r.json())?.apps?.[APP_KEY] : undefined;
  } finally {
    clearTimeout(t);
  }
  if (!info) return;
  let seen = {};
  try {
    seen = JSON.parse((await AsyncStorage.getItem(SEEN_KEY)) || '{}') || {};
  } catch {}
  const kind = updateToShow(info, current, String(Platform.Version), seen, Date.now());
  if (!kind) return;
  const name = info.name || 'this app';
  const url = info.url || `https://apps.apple.com/app/id${info.id}`;
  const open = () => {
    showing = false;
    Linking.openURL(url).catch(() => {});
  };
  showing = true;
  if (kind === 'required') {
    Alert.alert(
      'Update Required',
      info.message || `This version of ${name} is no longer supported. Update to keep using it.`,
      [{ text: 'Update', style: 'default', onPress: open }],
      { cancelable: false },
    );
    return;
  }
  const s = seen as { version?: string; count?: number };
  const count = s.version === info.store ? (Number(s.count) || 0) + 1 : 1;
  await AsyncStorage.setItem(SEEN_KEY, JSON.stringify({ version: info.store, at: Date.now(), count }));
  Alert.alert('Update Available', `A new version of ${name} is available on the App Store.`, [
    { text: 'Not Now', style: 'cancel', onPress: () => { showing = false; } },
    { text: 'Update', style: 'default', isPreferred: true, onPress: open },
  ]);
}

/** Checks for an App Store update when the app opens and each time it comes back. Mount once in the root layout. */
export function AppUpdatePrompt() {
  useEffect(() => {
    if (DEMO) return;
    const run = () => setTimeout(() => check().catch(() => {}), 1500);
    const first = run();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') run();
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, []);
  return null;
}
