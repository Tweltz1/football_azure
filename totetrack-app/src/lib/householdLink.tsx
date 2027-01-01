import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from './auth';
import { useHousehold } from './household';
import { cleanKey } from './lockbox';
import { useSync } from './sync';

/**
 * Tap-to-join household invites. The owner texts a link like https://weltzcraft.com/totetrack/join?code=ABC123.
 * On an iPhone with ToteTrack that link opens the app (universal link; the web page also has an
 * "Open in ToteTrack" button for totetrack://join?code=ABC123), and this asks "Join this household?"
 * so nobody has to type the code. Without the app the link shows the web page with the code and an App Store button.
 */
export const INVITE_PAGE = 'https://weltzcraft.com/totetrack/join';

/** The tote key goes after the #, which browsers never send to a website, so our server doesn't see it. */
export const inviteLink = (code: string, key?: string) => `${INVITE_PAGE}?code=${encodeURIComponent(code)}${key ? `#k=${key}` : ''}`;
/** For someone already in the household whose phone doesn't have the tote key yet. */
export const keyLink = (key: string) => `${INVITE_PAGE}#k=${key}`;

/** The tote key in an invite or key link, or null. */
export function linkKey(url: string | null | undefined): string | null {
  if (!url || !/^(?:totetrack:\/\/+join|https?:\/\/(?:www\.)?weltzcraft\.com\/totetrack\/join)\b/i.test(url.trim())) return null;
  return cleanKey(url.match(/[?&#]k=([A-Za-z0-9-]+)/)?.[1]);
}

/** The household code in an invite link, or null if the link isn't one. */
export function inviteCode(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.trim().match(/^(?:totetrack:\/\/+join|https?:\/\/(?:www\.)?weltzcraft\.com\/totetrack\/join)(\/[A-Za-z0-9]*)?\/?(?:\?([^#]*))?(?:#.*)?$/i);
  if (!m) return null;
  let code = m[1] ? m[1].slice(1) : '';
  if (!code && m[2]) {
    for (const part of m[2].split('&')) {
      const [k, v] = part.split('=');
      if (k === 'code' && v) {
        try {
          code = decodeURIComponent(v);
        } catch {
          code = v;
        }
      }
    }
  }
  code = code.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8);
  return code.length >= 6 ? code : null;
}

/** Watches for invite links (also while the sign-in screen is up) and offers to join once signed in. */
export function HouseholdLinkHandler() {
  const { session } = useAuth();
  const h = useHousehold();
  const sync = useSync();
  // The code waits here while someone signs in first; `arrived` re-runs the check when a new link comes in.
  const pending = useRef<{ code: string | null; key: string | null } | null>(null);
  const [arrived, setArrived] = useState(0);

  useEffect(() => {
    const take = (url: string | null) => {
      const code = inviteCode(url);
      const key = linkKey(url);
      if (!code && !key) return;
      pending.current = { code, key };
      setArrived((n) => n + 1);
    };
    // The link that opened the app, then every link tapped while it's running (the same one again too).
    Linking.getInitialURL().then(take).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => take(e.url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!pending.current || !session || !h.checked) return;
    const { code, key } = pending.current;
    // A key for totes this phone already shares: wait until the first sync has said which key it needs.
    if (key && (!code || h.role === 'member')) {
      if (sync.status === 'off' || sync.status === 'syncing') return;
      pending.current = null;
      if (sync.status !== 'needKey') {
        Alert.alert('Tote key', sync.lock ? 'This iPhone already has the key. Your totes are unlocked.' : 'Your totes don’t need a key right now.');
        return;
      }
      sync
        .enterKey(key)
        .then((ok) => Alert.alert(ok ? 'Totes unlocked' : 'That key didn’t work', ok ? 'Syncing now.' : 'It’s for different totes. Ask the person who shares theirs with you to send the key again.'))
        .catch((e) => Alert.alert('Tote key', e instanceof Error ? e.message : String(e)));
      return;
    }
    pending.current = null;
    if (!code) return;
    if (h.role === 'member') {
      Alert.alert('You’re already in a household', 'To join a different one, open Account, tap Leave household, then tap the invite link again.');
      return;
    }
    Alert.alert('Join this household?', 'You’ll see and edit the same totes, photos and packing lists as the person who invited you.', [
      { text: 'Not now', style: 'cancel' },
      {
        text: 'Join',
        onPress: async () => {
          try {
            // Your totes so far go up first, so they land in the household instead of being left behind.
            await sync.finishSync();
            const space = await h.join(code);
            if (key) await sync.enterKey(key, space);
            Alert.alert('You joined the household', 'Your totes are now shared with everyone in it. Syncing now.');
          } catch (e) {
            Alert.alert('Household', e instanceof Error ? e.message : String(e));
          }
        },
      },
    ]);
  }, [arrived, session, h, sync]);

  return null;
}
