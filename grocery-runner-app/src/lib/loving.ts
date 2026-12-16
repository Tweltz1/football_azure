// "Loving Shop Stride?" pop-up: after about 10 minutes of total use, the next time the app is opened, ask once with
// two buttons, Leave a review (opens the App Store review page) or Close. Close asks one more time 60 days later;
// a review or a second Close ends it. Only on app open, never in the middle of something.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { DEMO } from './demo';

const APP_NAME = 'Shop Stride';
const REVIEW_URL = 'https://apps.apple.com/app/id6832729509?action=write-review';
const USE_KEY = 'loving-use-ms';
const STATE_KEY = 'loving-state'; // JSON { asks: number, lastAt: number, done: boolean }
const SYSTEM_KEY = 'stride-review-asked-at'; // lib/review.ts: Apple's own rating sheet
const NEED_MS = 10 * 60 * 1000;
const AGAIN_MS = 60 * 24 * 60 * 60 * 1000;
const SYSTEM_QUIET_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ASKS = 2;
const SKIP_PATHS = ['/route', '/auth'];

type LovingState = { asks: number; lastAt: number; done: boolean };

async function readState(): Promise<LovingState> {
  try {
    const s = JSON.parse((await AsyncStorage.getItem(STATE_KEY)) || '{}');
    return { asks: Number(s.asks) || 0, lastAt: Number(s.lastAt) || 0, done: !!s.done };
  } catch {
    return { asks: 0, lastAt: 0, done: false };
  }
}

async function addUse(ms: number): Promise<void> {
  if (!(ms > 0) || ms > 6 * 60 * 60 * 1000) return; // ignore clock jumps
  const used = Number(await AsyncStorage.getItem(USE_KEY)) || 0;
  await AsyncStorage.setItem(USE_KEY, String(used + ms));
}

/** True when the pop-up should show now (exported for tests). */
export function shouldAsk(used: number, s: LovingState, systemAskedAt: number, now: number): boolean {
  if (s.done || s.asks >= MAX_ASKS || used < NEED_MS) return false;
  if (s.asks > 0 && now - s.lastAt < AGAIN_MS) return false;
  if (systemAskedAt && now - systemAskedAt < SYSTEM_QUIET_MS) return false;
  return true;
}

async function maybeShow(path: string): Promise<void> {
  if (SKIP_PATHS.some((p) => path.startsWith(p))) return;
  const now = Date.now();
  const used = Number(await AsyncStorage.getItem(USE_KEY)) || 0;
  const s = await readState();
  const systemAskedAt = Number(await AsyncStorage.getItem(SYSTEM_KEY)) || 0;
  if (!shouldAsk(used, s, systemAskedAt, now)) return;
  const next = { asks: s.asks + 1, lastAt: now, done: s.asks + 1 >= MAX_ASKS };
  await AsyncStorage.setItem(STATE_KEY, JSON.stringify(next));
  // Keep Apple's own rating sheet quiet for a while so people aren't asked twice.
  await AsyncStorage.setItem(SYSTEM_KEY, String(now));
  Alert.alert(`Loving ${APP_NAME}?`, `We're Weltzcraft Studios, a brand-new little studio, and a quick review really helps other shoppers find ${APP_NAME}.`, [
    { text: 'Close', style: 'cancel' },
    {
      text: 'Leave a review',
      style: 'default',
      onPress: () => {
        AsyncStorage.setItem(STATE_KEY, JSON.stringify({ ...next, done: true })).catch(() => {});
        Linking.openURL(REVIEW_URL).catch(() => {});
      },
    },
  ]);
}

/** Counts time with the app open and shows the pop-up on a later app open. Mount once in the root layout. */
export function LovingPrompt() {
  const path = usePathname();
  const pathRef = useRef(path);
  useEffect(() => {
    pathRef.current = path;
  }, [path]);
  useEffect(() => {
    if (DEMO) return;
    let since = AppState.currentState === 'active' ? Date.now() : 0;
    const check = () => setTimeout(() => maybeShow(pathRef.current).catch(() => {}), 2500);
    const first = check();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        if (!since) {
          since = Date.now();
          check();
        }
      } else if (since) {
        addUse(Date.now() - since).catch(() => {});
        since = 0;
      }
    });
    return () => {
      clearTimeout(first);
      sub.remove();
      if (since) addUse(Date.now() - since).catch(() => {});
    };
  }, []);
  return null;
}
