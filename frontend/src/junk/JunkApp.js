import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { signIn, useAuth } from '../AuthContext';
import { NO_SPOT_START, clockTime, distanceLabel, inJunkApp, lastSpot, locate, locationStatus, openAppSettings, pickedSpot } from './device';
import { PinPickerSheet, pickOnPhone } from './PinPicker';
import { getMember, getPlus, inbox as fetchInbox, myClaim, pendingReviews, setTermsPrompt } from './junkApi';
import { RateSheet, TermsSheet } from './Safety';
import { onAlertOpen, onStoreUpdates, refreshAlerts, syncPurchases } from './store';
import { PlusSheet } from './Plus';
import { LovingPrompt } from './loving';
import { refreshTripToken, startTrip, stopTrip } from './trip';
import { IconBack, IconCar, IconChat, IconClose, IconGrid, IconMegaphone, IconPin, IconPlus, IconUser } from './icons';
import Browse from './Browse';
import ItemPage from './ItemPage';
import PostItem from './PostItem';
import { Chat, Inbox } from './Messages';
import Me from './Me';
import Requests from './Wants';
import './junk.css';

// The Junk App: free stuff people near you are giving away. Lives at /junk on the website and is what
// the Junk App iPhone app (ios-junk-app/) opens on.

const JunkContext = createContext(null);
export const useJunk = () => useContext(JunkContext);

const RADIUS_KEY = 'junk.radiusMi';
const readRadius = () => {
  try { return Number(window.localStorage.getItem(RADIUS_KEY)) || 10; } catch (error) { return 10; }
};

// Location is off for Curbsy. iPhone only shows its own "Allow location?" question once, so after "Don't Allow"
// this sheet sends people to Curbsy's page in Settings, or lets them pick their area on the map instead.
function LocationSheet({ onSettings, onMap, onClose }) {
  const app = inJunkApp();
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Turn on location" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="jk-icon-btn jk-sheet-close" onClick={onClose} aria-label="Close"><IconClose /></button>
        <div className="jk-sheet-mark" aria-hidden="true"><IconPin size={26} /></div>
        <h2>Turn on location</h2>
        <p className="jk-muted">
          {app ? 'Curbsy uses your location to place your pickup pin and show free stuff near you. Your iPhone only asks once, so turn it on in Settings: tap Location, then While Using the App.'
            : 'Curbsy uses your location to place your pickup pin and show free stuff near you. Allow location for this site in your browser settings.'}
        </p>
        <div className="jk-location-actions">
          {app && <button type="button" className="jk-btn jk-btn-primary jk-full" onClick={onSettings}>Open Settings</button>}
          <button type="button" className={`jk-btn${app ? '' : ' jk-btn-primary'} jk-full`} onClick={onMap}>Pick my area on the map</button>
          <button type="button" className="jk-link" onClick={onClose}>Not now</button>
        </div>
      </div>
    </div>
  );
}

function SignInSheet({ reason, onClose }) {
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Sign in" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="jk-icon-btn jk-sheet-close" onClick={onClose} aria-label="Close"><IconClose /></button>
        <div className="jk-sheet-mark" aria-hidden="true">C</div>
        <h2>Sign in to Curbsy</h2>
        <p className="jk-muted">{reason || 'Post your stuff, message neighbors, and keep track of what you\'re giving away.'}</p>
        <div className="jk-signin-buttons">
          <button type="button" className="jk-provider jk-provider-apple" onClick={() => signIn('apple')}>
            <span aria-hidden="true"></span> Continue with Apple
          </button>
          <button type="button" className="jk-provider" onClick={() => signIn('google')}>
            <span className="jk-g" aria-hidden="true">G</span> Continue with Google
          </button>
        </div>
        <p className="jk-legal">
          By continuing you confirm you're 18 or older and agree to the <a href="https://weltzcraft.com/curbsy/terms">Terms</a> and <a href="https://weltzcraft.com/curbsy/privacy">Privacy Policy</a>.
          No hateful, illegal or unsafe items.
        </p>
      </div>
    </div>
  );
}

// The Terms and Privacy pages are plain web pages on weltzcraft.com/curbsy/ (they're also the App Store's links). Opening one used to
// replace the whole app with no way back, so inside the app they open in this full-screen panel instead,
// with a Done button that always returns to where you were.
const LEGAL_ORIGIN = 'https://weltzcraft.com';
const LEGAL_PAGE = /^\/curbsy\/(terms|privacy)$/;

function LegalPanel({ src, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="jk-legal-panel" role="dialog" aria-modal="true" aria-label="Terms and Privacy">
      <div className="jk-legal-bar">
        <button type="button" className="jk-legal-done" onClick={onClose}><IconBack size={20} /> Back to Curbsy</button>
      </div>
      <iframe className="jk-legal-frame" src={src} title="Terms and Privacy" />
    </div>
  );
}

function TabBar({ unread }) {
  const { pathname } = useLocation();
  const { me, authLoading, askSignIn } = useJunk();
  const navigate = useNavigate();
  // Full-screen pages (an item, a chat, the post form) hide the tabs.
  if (/^\/junk\/(item|chat|post|edit)\b/.test(pathname)) return null;
  const tab = ({ isActive }) => `jk-tab${isActive ? ' is-active' : ''}`;
  return (
    <nav className="jk-tabbar" aria-label="Curbsy">
      <NavLink to="/junk" end className={tab}><IconGrid /><span>Browse</span></NavLink>
      <NavLink to="/junk/requests" className={tab}><IconMegaphone /><span>Requests</span></NavLink>
      <NavLink to="/junk/post" className="jk-tab jk-tab-post" aria-label="Post an item"
        onClick={(e) => {
          // Signed out: ask right here over whatever they're browsing, then open the post form.
          if (me || authLoading) return;
          e.preventDefault();
          askSignIn('Sign in to post free stuff for neighbors to pick up.', () => navigate('/junk/post'));
        }}><span className="jk-tab-post-dot"><IconPlus size={26} /></span></NavLink>
      <NavLink to="/junk/inbox" className={tab}>
        <span className="jk-tab-icon"><IconChat />{unread > 0 && <b className="jk-badge">{unread > 9 ? '9+' : unread}</b>}</span>
        <span>Messages</span>
      </NavLink>
      <NavLink to="/junk/me" className={tab}><IconUser /><span>Me</span></NavLink>
    </nav>
  );
}

/** "On your way to …" strip above the tabs while a claim is open, or why it ended. */
function TripBanner({ trip, onDismiss }) {
  const { pathname } = useLocation();
  if (!trip || !trip.claim) return null;
  const { claim, item } = trip;
  // Full-screen pages (an item, a chat, the post form) have their own bar at the bottom; the item page shows the trip itself.
  if (/^\/junk\/(item|chat|post|edit)\b/.test(pathname)) return null;
  if (!claim.open) {
    if (claim.state === 'picked_up' || claim.state === 'cancelled') return null;
    return (
      <div className="jk-trip-banner is-ended" role="status">
        <div className="jk-trip-text">
          <strong>Your claim was released</strong>
          <span>{item ? `${item.title}: ` : ''}{claim.reason || 'It\'s up for grabs again.'}</span>
        </div>
        <button type="button" className="jk-icon-btn" onClick={onDismiss} aria-label="Dismiss"><IconClose /></button>
      </div>
    );
  }
  return (
    <Link to={`/junk/item/${claim.itemId}`} className="jk-trip-banner" role="status">
      <span className="jk-trip-dot" aria-hidden="true"><IconCar size={20} /></span>
      <div className="jk-trip-text">
        <strong>{claim.state === 'arrived' ? 'You\'re there! Tap Got it once it\'s loaded'
          : claim.held ? `Holding ${item ? item.title : 'your pickup'} for you` : `On your way to ${item ? item.title : 'your pickup'}`}</strong>
        {claim.state === 'active' && (claim.held
          ? <span>Head over by {clockTime(claim.heldUntil)}</span>
          : claim.startBy
            ? <span>Start heading over by {clockTime(claim.startBy)}</span>
            : <span>{distanceLabel(claim.km)} · about {claim.etaMin} min</span>)}
      </div>
    </Link>
  );
}

/** The stars sheet, kept off the post form and chats so it never interrupts typing. */
function RatePrompt({ pickup, onDone }) {
  const { pathname } = useLocation();
  if (/^\/junk\/(chat|post|edit)\b/.test(pathname)) return null;
  return <RateSheet key={pickup.claimId} pickup={pickup} onDone={onDone} />;
}

function Shell() {
  const { user, loading } = useAuth();
  // Hood League's offline/guest fallbacks aren't real sign-ins; the Junk App needs a live account.
  const me = user && !user.offline && user.userId ? user : null;
  const [spot, setSpot] = useState(lastSpot);
  const [spotError, setSpotError] = useState('');
  const [locating, setLocating] = useState(false);
  const [spotDenied, setSpotDenied] = useState(false);
  const [locationAsk, setLocationAsk] = useState(false); // the "Turn on location" sheet
  const [areaPicking, setAreaPicking] = useState(null); // web map sheet for "Pick my area"
  const [radiusMi, setRadiusMiState] = useState(readRadius);
  const [signInReason, setSignInReason] = useState(null);
  // What someone was doing when the sign-in sheet came up (claim, message, post…), carried on once they're signed in.
  const afterSignIn = useRef(null);
  const [unread, setUnread] = useState(0);
  const [trip, setTrip] = useState(null); // { claim, item } for my latest "I'm on my way"
  const [dismissedTrip, setDismissedTrip] = useState(null);
  const [plus, setPlus] = useState(null); // Curbsy Plus status from the server (see Plus.js)
  const [plusReason, setPlusReason] = useState(null);
  const [toRate, setToRate] = useState([]); // finished pickups waiting for stars
  const navigate = useNavigate();
  const [legal, setLegal] = useState(null); // Terms or Privacy page open in the panel
  const closeLegal = useCallback(() => setLegal(null), []);
  // The Terms sheet from any screen: when the server says the Terms need agreeing to (new, or changed since they
  // last agreed), and once on opening Curbsy after the Terms change.
  const [terms, setTerms] = useState(null); // { updated } while the sheet is open
  const termsWaiters = useRef([]);
  const askTerms = useCallback((updated = false) => new Promise((resolve) => {
    termsWaiters.current.push(resolve);
    setTerms((t) => t || { updated });
  }), []);
  const closeTerms = (agreed) => {
    const waiters = termsWaiters.current;
    termsWaiters.current = [];
    setTerms(null);
    waiters.forEach((resolve) => resolve(agreed));
  };
  useEffect(() => {
    setTermsPrompt(() => askTerms(false));
    return () => setTermsPrompt(null);
  }, [askTerms]);
  const meId = me ? me.userId : null;
  // Browsing needs no account; the sheet only comes up when someone tries to do something. Once they're in,
  // close it and pick up right where they were, so signing in never leaves them back at square one.
  const askSignIn = useCallback((reason, then) => {
    afterSignIn.current = typeof then === 'function' ? then : null;
    setSignInReason(reason || '');
  }, []);
  const closeSignIn = useCallback(() => {
    afterSignIn.current = null;
    setSignInReason(null);
  }, []);
  useEffect(() => {
    if (!meId) return;
    setSignInReason(null);
    const then = afterSignIn.current;
    afterSignIn.current = null;
    if (then) then(meId);
  }, [meId]);
  useEffect(() => {
    if (!meId) return;
    getMember().then((m) => { if (m && m.termsUpdated) askTerms(true); }).catch(() => {});
  }, [meId, askTerms]);

  // Any Terms or Privacy link in the app (sign-in, Me, the Terms check, Curbsy Plus…) opens the panel.
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      let url;
      try { url = new URL(a.getAttribute('href'), window.location.href); } catch (error) { return; }
      if (url.origin !== LEGAL_ORIGIN || !LEGAL_PAGE.test(url.pathname)) return;
      e.preventDefault();
      setLegal(url.href);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const refreshSpot = useCallback(async () => {
    setLocating(true);
    setSpotError('');
    try {
      setSpot(await locate());
      setSpotDenied(false);
      setLocationAsk(false);
      return true;
    } catch (error) {
      setSpotError(error.message);
      setSpotDenied(!!error.denied);
      return false;
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => { refreshSpot(); }, [refreshSpot]);

  // "Turn on location" buttons: the iPhone's own question if it hasn't been asked yet, otherwise our sheet
  // with Open Settings (iOS never asks again after "Don't Allow").
  const askLocation = useCallback(async () => {
    const status = await locationStatus();
    if (status === 'denied') { setLocationAsk(true); return false; }
    return refreshSpot();
  }, [refreshSpot]);

  // Location off: pick your area on the map instead (search a town or address). Resolves the spot or null.
  const chooseArea = useCallback(async () => {
    setLocationAsk(false);
    const start = spot ? { lat: spot.lat, lng: spot.lng } : NO_SPOT_START;
    const picked = await pickOnPhone({ start, mode: 'area', placeName: '' });
    if (picked === 'web') { setAreaPicking({ start }); return null; }
    if (!picked) return null;
    const next = pickedSpot(picked);
    setSpot(next);
    setSpotError('');
    return next;
  }, [spot]);

  // Back from Settings with location turned on: use it straight away.
  const usingPicked = !spot || !!spot.picked;
  useEffect(() => {
    if (!usingPicked) return undefined;
    const onShow = async () => {
      if (document.visibilityState !== 'visible') return;
      if (await locationStatus() === 'granted') refreshSpot();
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [usingPicked, refreshSpot]);

  // The site's dark page background would show when iOS bounces past the top or bottom,
  // and the strip behind the clock, so both match the Junk App (see body.jk-body in junk.css).
  useEffect(() => {
    document.body.classList.add('jk-body');
    document.title = 'Curbsy';
    return () => document.body.classList.remove('jk-body');
  }, []);

  const setRadiusMi = (mi) => {
    setRadiusMiState(mi);
    try { window.localStorage.setItem(RADIUS_KEY, String(mi)); } catch (error) { /* ignore */ }
  };

  const refreshUnread = useCallback(async () => {
    if (!me) { setUnread(0); return; }
    try {
      const list = await fetchInbox();
      setUnread(list.reduce((n, t) => n + t.unread, 0));
    } catch (error) { /* keep the old count */ }
  }, [me]);

  useEffect(() => {
    refreshUnread();
    const t = window.setInterval(refreshUnread, 30000);
    return () => window.clearInterval(t);
  }, [refreshUnread]);

  const refreshTrip = useCallback(async () => {
    if (!me) { setTrip(null); return; }
    try {
      const t = await myClaim();
      setTrip(t && t.claim ? t : null);
    } catch (error) { /* keep what we had */ }
  }, [me]);

  useEffect(() => { refreshTrip(); }, [refreshTrip]);

  // Stars after a pickup: asked once the trip is done (the taker right away, the giver next time they open Curbsy).
  const refreshReviews = useCallback(async () => {
    if (!me) { setToRate([]); return; }
    try {
      const r = await pendingReviews();
      setToRate((r && r.pending) || []);
    } catch (error) { /* ask another time */ }
  }, [me]);
  const pickedUp = !!(trip && trip.claim && trip.claim.state === 'picked_up');
  useEffect(() => { refreshReviews(); }, [refreshReviews, pickedUp]);
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible') refreshReviews(); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [refreshReviews]);

  // Curbsy Plus: the phone's App Store subscriptions are sent to the server on sign-in (renewals and
  // cancellations included), then the server says what's unlocked.
  const refreshPlus = useCallback(async () => {
    try {
      setPlus((await syncPurchases().catch(() => null)) || await getPlus());
    } catch (error) { /* keep what we had */ }
  }, []);
  useEffect(() => {
    if (!me) { getPlus().then(setPlus).catch(() => {}); return undefined; }
    refreshPlus();
    return onStoreUpdates((next) => { if (next) setPlus(next); });
  }, [me, refreshPlus]);
  // Alerts for messages and pickups go to everyone who allowed them, not just Plus members.
  useEffect(() => { if (me) refreshAlerts().catch(() => {}); }, [me]);
  // A tapped alert opens the listing or chat it's about.
  useEffect(() => onAlertOpen((path) => navigate(path)), [navigate]);

  // While a claim is open: keep the position going to the server and check on it every 20 seconds.
  const tripOpen = !!(trip && trip.claim && trip.claim.open);
  useEffect(() => {
    if (!tripOpen) { stopTrip(); return undefined; }
    startTrip((res) => {
      if (res && res.claim) setTrip((prev) => (prev ? { ...prev, claim: res.claim } : prev));
    }).catch(() => {});
    const t = window.setInterval(() => { refreshTrip(); refreshTripToken(); }, 20000);
    const onShow = () => { if (document.visibilityState === 'visible') { refreshTrip(); refreshTripToken(); } };
    document.addEventListener('visibilitychange', onShow);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', onShow); };
  }, [tripOpen, refreshTrip]);

  const value = useMemo(() => ({
    me, authLoading: loading, spot, spotError, spotDenied, locating, refreshSpot, askLocation, chooseArea, radiusMi, setRadiusMi,
    askSignIn, refreshUnread, trip, setTrip, refreshTrip,
    plus, setPlus, refreshPlus, askPlus: (reason) => setPlusReason(reason || ''),
    maxMiles: (plus && plus.maxMiles) || 25, askTerms,
  }), [askSignIn, askTerms, me, loading, spot, spotError, spotDenied, locating, refreshSpot, askLocation, chooseArea, radiusMi, refreshUnread, trip, refreshTrip, plus, refreshPlus]);

  const showTrip = trip && trip.claim && dismissedTrip !== trip.claim.id ? trip : null;

  return (
    <JunkContext.Provider value={value}>
      <div className={`jk-app${showTrip ? ' has-trip' : ''}`}>
        <Routes>
          <Route path="/junk" element={<Browse />} />
          <Route path="/junk/item/:id" element={<ItemPage />} />
          <Route path="/junk/post" element={<PostItem />} />
          <Route path="/junk/edit/:id" element={<PostItem />} />
          <Route path="/junk/inbox" element={<Inbox />} />
          <Route path="/junk/chat/:itemId/:otherId" element={<Chat />} />
          <Route path="/junk/me" element={<Me />} />
          <Route path="/junk/requests" element={<Requests />} />
          <Route path="*" element={<Browse />} />
        </Routes>
        <TripBanner trip={showTrip} onDismiss={() => setDismissedTrip(trip.claim.id)} />
        <TabBar unread={unread} />
        {signInReason !== null && !me && <SignInSheet reason={signInReason} onClose={closeSignIn} />}
        {plusReason !== null && <PlusSheet reason={plusReason} onClose={() => setPlusReason(null)} />}
        {terms && <TermsSheet updated={terms.updated} onDone={() => closeTerms(true)} onCancel={() => closeTerms(false)} />}
        {legal && <LegalPanel src={legal} onClose={closeLegal} />}
        {locationAsk && (
          <LocationSheet onClose={() => setLocationAsk(false)} onMap={chooseArea}
            onSettings={() => { setLocationAsk(false); openAppSettings(); }} />
        )}
        {areaPicking && (
          <PinPickerSheet start={areaPicking.start} mode="area" placeName=""
            onCancel={() => setAreaPicking(null)}
            onDone={(r) => { setSpot(pickedSpot(r)); setSpotError(''); setAreaPicking(null); }} />
        )}
        <LovingPrompt blocked={locationAsk || !!areaPicking || signInReason !== null || plusReason !== null || !!legal || !!terms || toRate.length > 0} />
        {me && toRate.length > 0 && !signInReason && plusReason === null && !legal && !terms && (
          <RatePrompt pickup={toRate[0]} onDone={(id) => setToRate((list) => list.filter((p) => p.claimId !== id))} />
        )}
      </div>
    </JunkContext.Provider>
  );
}

export default function JunkApp() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}

/** Shown on pages that need an account when nobody is signed in. */
export function SignInPrompt({ title, text }) {
  const { askSignIn } = useJunk();
  return (
    <div className="jk-empty">
      <div className="jk-empty-art" aria-hidden="true"><IconUser size={34} /></div>
      <h2>{title}</h2>
      <p className="jk-muted">{text}</p>
      <button type="button" className="jk-btn jk-btn-primary" onClick={() => askSignIn(text)}>Sign in</button>
    </div>
  );
}
