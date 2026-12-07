import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { onLeagueAlertOpen } from './native/leaguePush';
import Home from './components/Home';
import Leagues from './components/Leagues';
import DraftRoomEnhanced from './components/DraftRoomEnhanced';
import DraftTvView from './components/DraftTvView';
import CreateLeague from './components/CreateLeague';
import Login from './components/Login';
import ClimbBackdrop from './components/ClimbBackdrop';
import Profile from './components/Profile';
import StartSit from './components/StartSit';
import Rankings from './components/Rankings';
import { PlayoffsApp, isPlayoffPath } from './components/Playoffs';
import PlayoffLogin from './components/PlayoffLogin';
import { applyPlayoffTheme } from './components/playoffTheme';
import { inPlayoffApp } from './playoffapp/native';
import PlayoffWelcome from './playoffapp/PlayoffWelcome';
import { AppMark } from './playoffapp/icons';
import StudioCredit from './components/StudioCredit';
import MoreFromWeltzcraft from './components/MoreFromWeltzcraft';
import GetPlayoffApp from './components/GetPlayoffApp';
import { inApp as inNativeApp } from './native/authSession';
import GamesPage from './games/GamesPage';
import RacePage from './games/race/RacePage';
import { DraftHistoryDetail, DraftHistoryList } from './components/DraftHistory';
import { useAuth, signIn, signOut } from './AuthContext';
import PartyRoutes, { isPartyPath } from './party/PartyRoutes';
import DndRoutes, { isDndPath } from './dnd/DndRoutes';
import JunkRoutes, { isJunkPath } from './junk/JunkRoutes';
import { HOOD_GAMES_PATH, homeHref, homeLabel, inGamesApp } from './native/gamesApp';
import './App.css';
import './DraftMobile.css';
import './MobileDensity.css';
import './MobileFlow.css';

// Loaded only when the hub is opened, like the party and Hood Quest pages.
const HoodGamesHub = lazy(() => import('./hood/HoodGamesHub'));
const GuestMockDraft = lazy(() => import('./mock/GuestMockDraft'));
const isMockPath = (path) => (path || '').replace(/\/$/, '') === '/mock-draft';
const isHubPath = (path) => (path || '').replace(/\/$/, '') === HOOD_GAMES_PATH;

// The studio credit sits under every Hood League page except the live draft room and TV
// view, which fill the screen.
function SiteCredit() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/draft/')) return null;
  return <><MoreFromWeltzcraft current="league" /><StudioCredit /></>;
}

// Tapping a Hood League phone alert opens its page (draft room, My Leagues, Start/Sit).
function AlertTaps() {
  const navigate = useNavigate();
  useEffect(() => onLeagueAlertOpen((path) => navigate(path)), [navigate]);
  return null;
}

function App() {
  const { user, loading } = useAuth();

  // Fantasy Playoff Showdown iPhone app (ios-playoff-app/): only the playoff league pages, with their own welcome screen.
  if (inPlayoffApp()) {
    document.documentElement.classList.add('pa-html');
    if (!isPlayoffPath(window.location.pathname)) window.history.replaceState(null, '', '/playoffs');
    const path = window.location.pathname;
    if (loading) {
      applyPlayoffTheme();
      return <div className="pa-splash" aria-busy="true"><AppMark size={76} /></div>;
    }
    // A league the organizer opened to everyone (like the demo) can be looked at before signing in.
    const leagueLink = /^\/playoffs\/(?!join\/|account\/?$)[a-z0-9-]{6,40}\/?$/i.test(path);
    if (!user && !leagueLink) return <PlayoffWelcome />;
    return <Router><PlayoffsApp /></Router>;
  }

  // Junk App (the iPhone app in ios-junk-app/ opens here). It handles its own sign-in.
  if (isJunkPath(window.location.pathname)) {
    return <JunkRoutes />;
  }
  // Curbsy runs only inside its iPhone app. A Curbsy link opened in a browser (a shared invite, say) gets the
  // page that explains Curbsy, not Hood League's sign-in.
  if (/^\/junk(\/|$)/.test(window.location.pathname)) {
    window.location.replace('https://weltzcraft.com/curbsy/');
    return null;
  }
  // Weltzcraft Games hub (where the Weltzcraft Games app opens) needs no sign-in either.
  if (isHubPath(window.location.pathname)) {
    return (
      <div id="lc-root">
        <Suspense fallback={<div style={{ background: '#120c24', minHeight: '100vh' }} />}>
          <HoodGamesHub />
        </Suspense>
      </div>
    );
  }
  // The practice mock auction draft needs no sign-in (it runs against bots and saves nothing).
  if (isMockPath(window.location.pathname)) {
    return (
      <Suspense fallback={<div style={{ background: '#0f1426', minHeight: '100vh' }} />}>
        <GuestMockDraft />
      </Suspense>
    );
  }
  // Party games open without signing in (sign-in there is optional, for saving a character).
  if (isPartyPath(window.location.pathname)) {
    return <PartyRoutes />;
  }
  // Hood Quest (tabletop adventures) also opens without signing in.
  if (isDndPath(window.location.pathname)) {
    return <DndRoutes />;
  }

  if (loading) {
    // Playoff league pages get a plain loading screen, not the Hood League mountain.
    if (isPlayoffPath(window.location.pathname)) {
      applyPlayoffTheme();
      return (
        <div className="playoff-login playoff-loading" aria-busy="true">
          <div className="playoff-login-mark" aria-hidden="true">🏆</div>
          <p>Loading your playoff league…</p>
        </div>
      );
    }
    return (
      <div className="loading-screen">
        <ClimbBackdrop />
        <div className="loading-panel">
          <span className="loading-mark" />
          <p>Loading draft command...</p>
        </div>
      </div>
    );
  }

  // The draft mini-games can be practiced without signing in (from the Weltzcraft Games hub, say). In the
  // Weltzcraft Games app they always get this slim page, signed in or not, so Back returns to the hub
  // instead of the whole Hood League site.
  const gamesPath = (window.location.pathname || '').replace(/\/$/, '');
  const slimGames = gamesPath === '/games' || (gamesPath === '/games/race' && user && inGamesApp());
  if (slimGames && (!user || inGamesApp())) {
    return (
      <Router>
        <div className="app-shell">
          <nav className="top-nav">
            <a href={homeHref()} className="brand-lockup" aria-label={`${homeLabel()} home`}>
              <span className="brand-mark">{inGamesApp() ? 'HG' : 'HL'}</span>
              <span>
                <strong>{homeLabel()}</strong>
                <small>Draft Games</small>
              </span>
            </a>
            <div className="nav-links is-slim" aria-label="Primary navigation">
              <a href={homeHref()}>← Back to {homeLabel()}</a>
            </div>
            {!user && (
              <div className="nav-user">
                <button type="button" className="logout-link" onClick={() => signIn('google')}>Sign in</button>
              </div>
            )}
          </nav>
          <main className="app-main">
            <Routes>
              <Route path="/games" element={<GamesPage guest={!user} />} />
              {user && <Route path="/games/race" element={<RacePage />} />}
            </Routes>
          </main>
          <StudioCredit />
        </div>
      </Router>
    );
  }

  // Hood League's own iPhone app (and Weltzcraft Games): the playoff league lives in its own app, so playoff
  // pages show a card for Fantasy Playoff Showdown instead (App Store 4.3).
  const playoffElsewhere = inNativeApp() && !inPlayoffApp();
  if (playoffElsewhere && isPlayoffPath(window.location.pathname)) window.history.replaceState(null, '', '/playoff-app');

  // A playoff league link opens without signing in; the page asks for sign-in unless the organizer opened it to everyone.
  if (!user && /^\/playoffs\/(?!join\/)[a-z0-9-]{6,40}\/?$/i.test(window.location.pathname)) {
    return <Router><PlayoffsApp /></Router>;
  }

  if (!user) {
    // Playoff league links get their own neutral sign-in page.
    return isPlayoffPath(window.location.pathname) ? <PlayoffLogin /> : <Login />;
  }

  // The playoff league opens as its own simpler page (no Hood League menu).
  if (isPlayoffPath(window.location.pathname)) {
    return <Router><PlayoffsApp /></Router>;
  }

  const userId = user.userId;

  return (
    <Router>
      <AlertTaps />
      <div className="app-shell">
        <nav className="top-nav">
          <Link to="/" className="brand-lockup" aria-label="Hood League home">
            <span className="brand-mark">HL</span>
            <span>
              <strong>Hood League</strong>
              <small>Auction Draft</small>
            </span>
          </Link>

          <div className="nav-links" aria-label="Primary navigation">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/leagues">Leagues</NavLink>
            <NavLink to="/create-league">Create</NavLink>
            <NavLink to="/start-sit"><span className="nav-long">Start/Sit &amp; Trades</span><span className="nav-short nav-two-line">Start/Sit &amp; Trade</span></NavLink>
            <NavLink to="/rankings">Rankings</NavLink>
            {playoffElsewhere ? <NavLink to="/playoff-app">Playoffs</NavLink> : <a href="/playoffs">Playoffs</a>}
            <NavLink to="/games">Games</NavLink>
            {inGamesApp() && <a href={HOOD_GAMES_PATH}>Weltzcraft Games</a>}
            <NavLink to="/history">History</NavLink>
            <NavLink to="/profile">Profile</NavLink>
          </div>

          <div className="nav-user">
            <span>Welcome, {user.userDetails}</span>
            <button type="button" className="logout-link" onClick={signOut}>Logout</button>
          </div>
        </nav>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home userId={userId} />} />
            <Route path="/leagues" element={<Leagues userId={userId} />} />
            <Route path="/draft/:leagueId/tv" element={<DraftTvView />} />
            <Route path="/draft/:leagueId" element={<DraftRoomEnhanced userId={userId} />} />
            <Route path="/create-league" element={<CreateLeague userId={userId} />} />
            <Route path="/profile" element={<Profile userId={userId} />} />
            <Route path="/start-sit" element={<StartSit userId={userId} />} />
            <Route path="/rankings" element={<Rankings userId={userId} />} />
            <Route path="/playoff-app" element={<GetPlayoffApp />} />
            <Route path="/games" element={<GamesPage />} />
            <Route path="/games/race" element={<RacePage />} />
            <Route path="/history" element={<DraftHistoryList userId={userId} />} />
            <Route path="/history/:historyId" element={<DraftHistoryDetail userId={userId} />} />
          </Routes>
        </main>
        <SiteCredit />
      </div>
    </Router>
  );
}

export default App;
