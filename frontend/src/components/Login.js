import React, { useEffect, useState } from 'react';
import { signIn } from '../AuthContext';
import '../App.css';
import ClimbBackdrop from './ClimbBackdrop';
import FrontDoor from './FrontDoor';
import CrewIntro from './CrewIntro';
import SoundToggle from './SoundToggle';
import { playSong } from '../sound/crewSound';
import useOnline from '../offline/useOnline';
import OfflineDraftStart from '../help/OfflineDraftStart';
import { nearbySupported } from '../offline/nearbyDraft';
import { HOOD_GAMES_PATH, inGamesApp } from '../native/gamesApp';
import { chooseSavedUser, clearSignedOut, guestUser, offlineUser, savedProfiles } from '../offline/storage';
import StudioCredit from './StudioCredit';
import EmailSignIn from './EmailSignIn';
import { hasAppleSheet, inApp } from '../native/authSession';

const Login = () => {
  const params = new URLSearchParams(window.location.search);
  const hasInvite = params.has('join');
  const online = useOnline();
  // Sign in with Apple: on the website (Apple's web sign-in), and in iPhone app builds that have Apple's own sheet.
  // Same Apple ID = same account in the apps and on the site.
  const appleSheet = !inApp() || hasAppleSheet();
  // Before anything else: football or games. An invite link goes straight to football, and so does the
  // Weltzcraft Games app, whose games hub already asked.
  const [football, setFootball] = useState(() => hasInvite || params.has('football') || inGamesApp() || window.location.pathname !== '/');
  const [showIntro, setShowIntro] = useState(true);
  // Soft background music once the intro is done; it stops when this page closes.
  useEffect(() => {
    if (football && !showIntro) playSong('login');
  }, [football, showIntro]);
  useEffect(() => () => playSong(null), []);
  // After Logout, whoever's drafts are saved on this phone can get back to them, even with no internet.
  const savedUser = offlineUser() || guestUser();
  const continueAsSaved = () => {
    clearSignedOut();
    window.location.assign('/leagues');
  };
  // With no internet, anyone who signed in on this phone before can open their last saved profile
  // (favorites, notes, tiers, budget plan) and their drafts saved here.
  const profiles = online ? [] : savedProfiles().filter(({ user }) => user.userId !== savedUser?.userId);
  const loadProfile = (userId) => {
    if (chooseSavedUser(userId)) window.location.assign('/leagues');
  };
  if (!football) return <FrontDoor onFootball={() => setFootball(true)} />;
  return (
    <main className="login-page">
      <ClimbBackdrop />
      <SoundToggle />
      {showIntro && <CrewIntro onDone={() => setShowIntro(false)} />}
      <section className="login-hero">
        <div>
          <p className="page-kicker">Auction draft night</p>
          <h1>Hood League</h1>
          <p>Sign in to open your leagues, set your board, and run the live auction room.</p>
          <p className="login-mock-link"><a href="/mock-draft">Not ready to sign in? Try a free mock auction draft against 9 bots →</a></p>
          <div className="scoreboard-strip">
            <span>Live bidding</span>
            <span>Roster tracking</span>
            <span>Draft room sync</span>
          </div>
        </div>

        <div className="login-panel">
          <p className="section-kicker">Sign in</p>
          <h2>Enter the Fantasy Cave</h2>
          {hasInvite && (
            <p className="league-invite-note">You've been invited to a league. Sign in and you'll be asked to join it.</p>
          )}
          {!online && (
            <p className="league-invite-note">
              No internet right now. Signing in needs it, but you can still draft with nearby phones below.
            </p>
          )}
          <div className="login-actions">
            <button type="button" onClick={() => signIn('google')}>Login with Google</button>
            {appleSheet && <button type="button" className="apple-signin-button" onClick={() => signIn('apple')}> Sign in with Apple</button>}
          </div>
          <p className="email-signin-or">or use your email</p>
          <EmailSignIn disabled={!online} />
          <button type="button" className="crew-intro-replay" onClick={() => setShowIntro(true)}>Meet the crew</button>
          <p className="login-legal">
            {inGamesApp() && <><a href={HOOD_GAMES_PATH}>← Back to Weltzcraft Games</a> · </>}
            By signing in you confirm you are 13 or older and agree to the <a href="/terms.html">Terms of Service</a> and <a href="/privacy.html">Privacy Policy</a>.
          </p>
          {savedUser && (
            <div className="login-offline">
              <p>Drafts saved on this phone belong to {savedUser.userDetails || 'you'}.</p>
              <button type="button" className="edit-roster-button" onClick={continueAsSaved}>
                Continue as {savedUser.userDetails || 'saved player'}
              </button>
            </div>
          )}
          {profiles.length > 0 && (
            <div className="login-offline">
              <p>Signed in on this phone before? Load your saved profile to see your favorites and notes.</p>
              {profiles.map(({ user, savedAt }) => (
                <button key={user.userId} type="button" className="edit-roster-button" onClick={() => loadProfile(user.userId)}>
                  Load {user.userDetails || 'saved'}'s profile
                  {savedAt ? <small> (saved {new Date(savedAt).toLocaleDateString()})</small> : null}
                </button>
              ))}
            </div>
          )}
          {nearbySupported() && (
            <div className="login-offline">
              <p className="section-kicker">No internet or no account?</p>
              <OfflineDraftStart user={null} />
            </div>
          )}
        </div>
      </section>
      <StudioCredit />
    </main>
  );
};

export default Login;
