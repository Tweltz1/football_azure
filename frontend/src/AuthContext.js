import React, { createContext, useState, useEffect, useContext } from 'react';
import SetPassword from './components/SetPassword';
import { supabase } from './supabaseClient';
import { chosenUser, forgetChosenUser, forgetLastUser, guestUser, isSignedOut, lastSignedInUser, markSignedOut, offlineUser, rememberLastUser } from './offline/storage';
import * as nativeSignIn from './native/authSession';
import * as googleSignIn from './native/googleSignIn';
import { clearReads } from './offline/readCache';
import { prefetchPages } from './offline/prefetch';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

// Keeps the same user shape the app used with Azure Static Web Apps sign-in ({ userId, userDetails }).
const toAppUser = (supabaseUser) => {
  if (!supabaseUser) return null;
  const meta = supabaseUser.user_metadata || {};
  return {
    userId: supabaseUser.id,
    // Other players can see this name (team names, nearby drafts), so never the whole email: just the part before the @.
    userDetails: meta.display_name || meta.user_name || meta.preferred_username || meta.full_name || meta.name || String(supabaseUser.email || '').split('@')[0] || 'Player',
    // A real name to greet people with (the one they typed in the playoff app, else the one Apple/Google shared).
    displayName: String(meta.display_name || meta.full_name || meta.name || '').trim(),
    identityProvider: supabaseUser.app_metadata?.provider || null,
    email: supabaseUser.email || null,
  };
};

// With no internet the sign-in can't refresh. If a draft is saved on this device, open the site as the
// commissioner who saved it so the draft can go on; the server checks the real sign-in on upload.
const offlineFallback = (error) => {
  if (isSignedOut()) return null;
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const saved = chosenUser() || (offline || error ? offlineUser() : null) || (offline ? lastSignedInUser() : null) || guestUser();
  return saved ? { ...saved, identityProvider: null, email: null, offline: true } : null;
};

export const signIn = async (provider) => {
  const queryParams = provider === 'google' ? { prompt: 'select_account' } : undefined;
  if (!nativeSignIn.inApp()) {
    // Google straight from hood-league.com, so Google's chooser names the site, not the database address.
    if (provider === 'google' && await googleSignIn.canUseDirect()) return googleSignIn.startWebSignIn(window.location.href);
    return supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + window.location.pathname + window.location.search, queryParams },
    });
  }
  // iPhone app: sign in through Apple's sign-in sheet, then hand the result to Supabase here.
  try {
    if (provider === 'apple' && nativeSignIn.hasAppleSheet()) {
      const apple = await nativeSignIn.appleSheetSignIn();
      if (!apple) return null;
      const signedIn = await supabase.auth.signInWithIdToken({ provider: 'apple', token: apple.token, nonce: apple.rawNonce });
      if (signedIn.error) throw signedIn.error;
      // Apple only shares the name the first time; keep it so neighbors see a first name, not "Neighbor".
      if (apple.fullName && !signedIn.data?.user?.user_metadata?.full_name) {
        await supabase.auth.updateUser({ data: { full_name: apple.fullName } }).catch(() => {});
      }
      return signedIn;
    }
    if (provider === 'google' && await googleSignIn.canUseDirect({ app: true })) {
      return await googleSignIn.appSignIn(nativeSignIn.openSignIn);
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: nativeSignIn.APP_REDIRECT, skipBrowserRedirect: true, queryParams },
    });
    if (error) throw error;
    const back = await nativeSignIn.openSignIn(data.url);
    if (!back) return null;
    const result = nativeSignIn.readCallback(back);
    if (result.accessToken && result.refreshToken) {
      return await supabase.auth.setSession({ access_token: result.accessToken, refresh_token: result.refreshToken });
    }
    if (result.code) return await supabase.auth.exchangeCodeForSession(result.code);
    throw new Error(result.error || 'Sign-in didn\'t finish.');
  } catch (error) {
    window.alert(`Couldn't sign in: ${error?.message || error}`);
    return null;
  }
};

// Email links (confirm sign-up, reset password) open on the website, even from the iPhone apps,
// whose own pages live at capacitor://localhost and can't be linked to from an email.
const SITE = 'https://hood-league.com';
const emailLinkBase = () => (nativeSignIn.inApp() ? SITE : window.location.origin);
// Playoff league pages keep their own address in email links so people land back on the league.
const playoffPath = () => (/^\/playoffs(\/|$)/.test(window.location.pathname || '') ? window.location.pathname : '/');
// Which app someone signed up in, saved on the account so the sign-in emails can name it
// (supabase/email/app.tmpl). The emails come from one shared sender, Weltzcraft Studios.
export const signupApp = () => {
  const agent = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const path = (typeof window !== 'undefined' && window.location.pathname) || '';
  if (/\bPlayoffApp\b/.test(agent) || /^\/playoffs(\/|$)/.test(path)) return 'playoffs';
  if (/\bJunkApp\b/.test(agent) || /^\/(junk|curbsy)(\/|$)/.test(path)) return 'curbsy';
  if (/\bHoodGames\b/.test(agent) || /^\/games(\/|$)/.test(path)) return 'games';
  return 'hoodleague';
};

/** Email + password sign-in. Resolves with { error } like the Supabase calls. */
export const signInWithEmail = (email, password) => supabase.auth.signInWithPassword({ email: email.trim(), password });

/** New account with email + password. Supabase emails a link to confirm the address first. */
export const signUpWithEmail = (email, password, name) => supabase.auth.signUp({
  email: email.trim(),
  password,
  options: {
    emailRedirectTo: `${emailLinkBase()}${playoffPath()}`,
    data: name && name.trim() ? { full_name: name.trim(), app: signupApp() } : { app: signupApp() },
  },
});

/** Emails a link to set a new password. Also how someone who used to sign in with GitHub gets a password. */
export const sendPasswordReset = (email) => supabase.auth.resetPasswordForEmail(email.trim(), {
  // Playoff pages keep their address so the reset email says Fantasy Playoff Showdown and lands back on the league.
  redirectTo: `${emailLinkBase()}${playoffPath()}?set-password=1`,
});

export const setNewPassword = (password) => supabase.auth.updateUser({ password });

export const signOut = async () => {
  clearReads();
  forgetLastUser();
  forgetChosenUser();
  // Works with no internet: stop opening as the saved offline or guest user. Their drafts stay on the
  // phone, and the sign-in page offers "Continue as" to get back to them.
  markSignedOut();
  try {
    await Promise.race([
      supabase.auth.signOut({ scope: 'local' }),
      new Promise((resolve) => { window.setTimeout(resolve, 2000); }),
    ]);
  } catch (error) {
    // Signed out on this device anyway.
  }
  window.location.assign(/^\/playoffs(\/|$)/.test(window.location.pathname || '') ? '/playoffs' : '/');
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Opened from a "reset your password" email: ask for the new password over whatever page is showing.
  const [settingPassword, setSettingPassword] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('set-password'),
  );

  useEffect(() => {
    let isMounted = true;

    // With no internet, a sign-in that needs refreshing keeps retrying for about 30 seconds. When a draft is
    // saved on this device, don't make the commissioner wait for that.
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const saved = isSignedOut() ? null : (chosenUser() || offlineUser() || (isOffline ? lastSignedInUser() : null) || guestUser());
    let settled = false;
    const offlineTimer = saved ? window.setTimeout(() => {
      if (settled || !isMounted) return;
      setUser({ ...saved, identityProvider: null, email: null, offline: true });
      setLoading(false);
    }, isOffline ? 0 : 4000) : null;

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        const signedIn = toAppUser(data?.session?.user);
        setUser((current) => signedIn || (current?.offline ? current : offlineFallback(error)));
      })
      .catch((error) => {
        console.error('Error fetching auth status:', error);
        if (isMounted) setUser((current) => (current?.offline ? current : offlineFallback(error)));
      })
      .finally(() => {
        settled = true;
        window.clearTimeout(offlineTimer);
        if (isMounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setSettingPassword(true);
      const nextUser = toAppUser(session?.user);
      // A refresh that failed for lack of internet isn't a sign-out; keep the offline commissioner.
      if (!nextUser && event !== 'SIGNED_OUT') {
        setUser((current) => (current?.offline ? current : nextUser));
        return;
      }
      // Token refreshes fire this too; keep the same object so pages don't reload their data.
      setUser((current) => (current?.userId === nextUser?.userId && current?.displayName === nextUser?.displayName ? current : nextUser));
    });

    return () => {
      isMounted = false;
      window.clearTimeout(offlineTimer);
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // In the iPhone app (and the home-screen app), save every main page in the background while there's
  // internet, so they all open later without it.
  useEffect(() => {
    if (user && !user.offline && !user.guest) {
      rememberLastUser(user);
      forgetChosenUser();
    }
  }, [user]);

  useEffect(() => {
    const standalone = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    if (!user || !(nativeSignIn.inApp() || standalone)) return undefined;
    prefetchPages(user);
    const onOnline = () => prefetchPages(user);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [user]);

  const value = {
    user,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      {settingPassword && user && !user.offline && (
        <SetPassword onDone={() => {
          setSettingPassword(false);
          const url = new URL(window.location.href);
          url.searchParams.delete('set-password');
          window.history.replaceState(null, '', url.pathname + url.search + url.hash);
        }} />
      )}
    </AuthContext.Provider>
  );
};
