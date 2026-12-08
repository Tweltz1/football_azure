import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { AUTH_REDIRECT, supabase } from './supabase';

type Auth = {
  session: Session | null;
  ready: boolean;
  email: string | undefined;
  signInWithGoogle: () => Promise<boolean>;
  signInWithApple: () => Promise<boolean>;
  /** Emails a 6-digit sign-in code (new emails get an account). */
  sendEmailCode: (email: string) => Promise<void>;
  verifyEmailCode: (email: string, code: string) => Promise<void>;
  /** The name shown on recipes this person shares. */
  name: string;
  setName: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
};

// Google sign-in straight with Google, coming back through weltzcraft.com/auth/google (which hands it to this app),
// so Google's account chooser says "to continue to weltzcraft.com" instead of the supabase.co address. Supabase then
// trades Google's ID token for a session (nonce checked). Switched by hood-league.com/auth/google-config.json; off or
// unreadable = the old Supabase page.
const GOOGLE_CLIENT_ID = '702751253649-jb32iprmrugdkg2b3qclkoc0atkb5jvd.apps.googleusercontent.com';

async function googleDirectOn(): Promise<boolean> {
  try {
    const res = await Promise.race([
      fetch('https://hood-league.com/auth/google-config.json', { cache: 'no-store' }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ]);
    if (!res || !res.ok) return false;
    return (await res.json())?.direct === true;
  } catch {
    return false;
  }
}

async function googleDirectSignIn(): Promise<boolean> {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const state = `ss.${Crypto.randomUUID().replace(/-/g, '')}`;
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: 'https://weltzcraft.com/auth/google',
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: hashedNonce,
    state,
    prompt: 'select_account',
  });
  const result = await WebBrowser.openAuthSessionAsync(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, AUTH_REDIRECT);
  if (result.type !== 'success') return false;
  const answer = new URLSearchParams(result.url.split('#')[1] ?? result.url.split('?')[1] ?? '');
  if (answer.get('error') === 'access_denied') return false;
  const token = answer.get('id_token');
  if (!token || answer.get('state') !== state) throw new Error(answer.get('error_description') || answer.get('error') || 'Google sign-in did not finish');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce: rawNonce });
  if (error) throw error;
  return true;
}

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setReady(true));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    // Only refresh tokens while the app is on screen.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    return () => {
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, []);

  const value = useMemo<Auth>(
    () => ({
      session,
      ready,
      email: session?.user.email ?? undefined,
      name: String(session?.user.user_metadata?.shopstride_name ?? session?.user.user_metadata?.full_name ?? '').slice(0, 40),
      setName: async (name: string) => {
        const { error } = await supabase.auth.updateUser({ data: { shopstride_name: name.trim().slice(0, 40) } });
        if (error) throw error;
      },
      sendEmailCode: async (email: string) => {
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
        if (error) throw error;
      },
      verifyEmailCode: async (email: string, code: string) => {
        const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
        if (error) throw error;
      },
      signInWithGoogle: async () => {
        if (await googleDirectOn()) return googleDirectSignIn();
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
        });
        if (error || !data?.url) throw error ?? new Error('Could not start Google sign-in');
        const result = await WebBrowser.openAuthSessionAsync(data.url, AUTH_REDIRECT);
        if (result.type !== 'success') return false;
        const returned = new URL(result.url);
        const code = returned.searchParams.get('code');
        const problem = returned.searchParams.get('error_description');
        if (problem) throw new Error(problem);
        if (!code) throw new Error('Google sign-in did not return a code');
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) throw exchangeError;
        return true;
      },
      signInWithApple: async () => {
        const rawNonce = Crypto.randomUUID();
        const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
        try {
          const cred = await AppleAuthentication.signInAsync({
            requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
            nonce: hashedNonce,
          });
          if (!cred.identityToken) throw new Error('Apple did not return a sign-in token');
          const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: rawNonce });
          if (error) throw error;
          return true;
        } catch (e) {
          if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return false;
          throw e;
        }
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut();
        // If the server can't be reached (or the account was just deleted), still sign out here.
        if (error) await supabase.auth.signOut({ scope: 'local' });
      },
    }),
    [session, ready],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const a = useContext(Ctx);
  if (!a) throw new Error('useAuth must be used inside AuthProvider');
  return a;
}
