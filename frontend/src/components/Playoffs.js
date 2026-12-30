// Playoff league tab: the January NFL playoff fantasy league. Anyone signed in with the league's link can
// follow it; the organizer sets it up, runs the snake draft from this page, and tracks who paid the buy-in
// (Venmo link). Separate from the regular auction leagues and their draft room.
//
// Inside the iPhone app the money parts (buy-in, payouts, prizes, Venmo) are left out: real-money pools are
// a gambling risk at App Review. They stay on the website.
import { drawRecapImage, shareImage } from './recapShare';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { inApp } from '../native/authSession';
import { siteOrigin } from '../native/gamesApp';
import './Playoffs.css';
import NflRace, { useNflRace } from './PlayoffRace';
import PlayoffBracket from './PlayoffBracket';
import { InjuryCard, InjuryTag, TeamFilters, byTeam, matchesSearch, teamsIn } from './playerFilters';
import MockDraft from './PlayoffMock';
import { usePlayoffTheme } from './playoffTheme';
import TeamMark from './TeamMark';
import { downloadDraft } from './draftExport';
import { addDraftToCalendar, alertAskDismissed, haptic, syncDraftCard, inPlayoffApp, onDraftAlertOpen, refreshDraftAlerts, shouldAskAlerts, turnOnDraftAlerts } from '../playoffapp/native';
import PlayoffAppHome from '../playoffapp/PlayoffAppHome';
import PlayoffAccount from '../playoffapp/PlayoffAccount';
import PlayoffWelcome from '../playoffapp/PlayoffWelcome';
import PullRefresh from '../playoffapp/PullRefresh';
import { BellIcon, ChatIcon, ChevronLeft, ChevronRight, DraftIcon, HomeIcon, LiveIcon, MoreIcon, ShieldIcon, TrophyIcon } from '../playoffapp/icons';
import '../playoffapp/PlayoffApp.css';
import { BadgeIcon, TEAM_BADGES, TEAM_COLORS, TeamLooks, teamColor, useTeamLook } from './teamLook';
import { TEAM_PICS, TeamPic, picSvg } from './teamPics';
import { useDraftLook } from './extras/draftThemes';
import { watchPurchases } from './extras/store';
import LeaguePass, { LeaguePassCard } from './extras/LeaguePass';
import SeasonRecap from './extras/SeasonRecap';
import TeamPacks from './extras/TeamPacks';
import TrophyCase from './extras/TrophyCase';
import WalkupEffect from './extras/WalkupEffect';
import TeamDrawPad from './TeamDrawPad';
import ChampionGear, { gearShop } from './ChampionGear';
import PackLabel from './extras/PackLabel';
import { CloseX, usePromo } from './extras/promos';
import { RoastTease, RoastTeaseEnd, tellOrganizer } from './extras/RoastTease';
import { readAccountPref, savePref } from '../playoffapp/syncedPrefs';

const ROUNDS = ['WC', 'DIV', 'CONF', 'SB'];
const ROUND_NAMES = { WC: 'Wild Card', DIV: 'Divisional', CONF: 'Conference', SB: 'Super Bowl' };
const NFL_TEAMS = [
  'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE', 'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
  'LAC', 'LAR', 'LV', 'MIA', 'MIN', 'NE', 'NO', 'NYG', 'NYJ', 'PHI', 'PIT', 'SEA', 'SF', 'TB', 'TEN', 'WAS',
];
const AFC = ['BAL', 'BUF', 'CIN', 'CLE', 'DEN', 'HOU', 'IND', 'JAX', 'KC', 'LAC', 'LV', 'MIA', 'NE', 'NYJ', 'PIT', 'TEN'];
const NFC = NFL_TEAMS.filter((t) => !AFC.includes(t));
const POSITIONS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF'];
const money = (n) => `$${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const errText = (e) => (typeof e?.response?.data === 'string' && e.response.data) || e?.message || 'Something went wrong.';
const api = (path) => `${API_BASE_URL}/playoff${path}`;
// Neither iPhone app (Hood League, Fantasy Playoff Showdown) shows money: buy-ins, payouts and Venmo are website only.
const showMoney = () => !inApp() && !inPlayoffApp();

export const venmoLink = (handle, amount, note) => `https://venmo.com/${encodeURIComponent(handle)}?txn=pay&amount=${encodeURIComponent(amount)}&note=${encodeURIComponent(note)}`;

// ---- Stand-alone shell: hood-league.com/playoffs opens as its own simple page ----

export const isPlayoffPath = (path) => /^\/playoffs(\/|$)/.test(path || '');

// Fantasy Playoff Showdown iPhone app: no website header; its own Leagues home, Account screen and navigation bars.
function PlayoffPhoneApp() {
  const navigate = useNavigate();
  usePlayoffTheme();
  useEffect(() => { refreshDraftAlerts().catch(() => {}); }, []);
  const { user } = useAuth() || {};
  const userId = user?.userId || '';
  useEffect(() => (userId ? watchPurchases() : undefined), [userId]);
  // Tapping a "you're on the clock" alert opens that league.
  useEffect(() => onDraftAlertOpen((path) => navigate(path)), [navigate]);
  return (
    <div className="playoff-shell pa-app">
      <main className="pa-main">
        <Routes>
          <Route path="/playoffs" element={<PlayoffAppHome />} />
          <Route path="/playoffs/account" element={<PlayoffAccount />} />
          <Route path="/playoffs/join/:code" element={<PlayoffJoinCode />} />
          <Route path="/playoffs/join/:code/:invite" element={<PlayoffJoinCode />} />
          <Route path="/playoffs/:leagueId" element={<PlayoffLeaguePage />} />
          <Route path="*" element={<PlayoffAppHome />} />
        </Routes>
      </main>
    </div>
  );
}

export function PlayoffsApp() {
  if (inPlayoffApp()) return <PlayoffPhoneApp />;
  return <PlayoffWebApp />;
}

// The website (hood-league.com/playoffs): the same screens and look as the iPhone app, sized for phones and
// computers. Money (buy-in, payouts, Venmo) and ESPN team logos stay website only.
function PlayoffWebApp() {
  usePlayoffTheme();
  return (
    <div className="playoff-shell pa-app pa-web">
      <main className="pa-main">
        <Routes>
          <Route path="/playoffs" element={<PlayoffAppHome />} />
          <Route path="/playoffs/account" element={<PlayoffAccount />} />
          <Route path="/playoffs/join/:code" element={<PlayoffJoinCode />} />
          <Route path="/playoffs/join/:code/:invite" element={<PlayoffJoinCode />} />
          <Route path="/playoffs/:leagueId" element={<PlayoffLeaguePage />} />
          <Route path="*" element={<PlayoffAppHome />} />
        </Routes>
      </main>
    </div>
  );
}

// ---- League list ---------------------------------------------------------------

// ---- Join link: hood-league.com/playoffs/join/CODE ----------------------------
// A team invite link adds the team's token: hood-league.com/playoffs/join/CODE/TOKEN (the league opens on that team).

export function PlayoffJoinCode() {
  const { code, invite } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  useEffect(() => {
    axios.get(api(`/code/${encodeURIComponent(code)}${invite ? `/${encodeURIComponent(invite)}` : ''}`))
      .then((r) => {
        const saved = r.data.invite;
        const extra = !saved ? '' : saved.teamId ? `&invite=${encodeURIComponent(invite)}&team=${encodeURIComponent(saved.teamId)}` : '&invite=used';
        navigate(`/playoffs/${r.data.id}?join=1${extra}`, { replace: true });
      })
      .catch((e) => { setError(errText(e)); haptic('error'); });
  }, [code, invite, navigate]);
  return (
    <div className="page-shell playoff-page">
      {error ? <p className="playoff-error">{error} <Link to="/playoffs">Try another code</Link></p> : <p className="playoff-muted">Finding the league...</p>}
    </div>
  );
}

// ---- One league ----------------------------------------------------------------

// The last copy of each league you opened, so it shows the moment you tap it while the fresh copy loads.
// Kept per signed-in account (read straight from the saved session, which is there before sign-in finishes loading).
const LEAGUE_CACHE = 'playoff-league-cache:';
function cacheUser() {
  try {
    const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x));
    return (k && JSON.parse(localStorage.getItem(k))?.user?.id) || 'guest';
  } catch { return 'guest'; }
}
function readLeagueCache(id) {
  try {
    const c = JSON.parse(localStorage.getItem(LEAGUE_CACHE + id) || 'null');
    return c && c.user === cacheUser() && c.league?.id === id ? { ...c.league, cached: true } : null;
  } catch { return null; }
}
function writeLeagueCache(league) {
  const put = () => localStorage.setItem(LEAGUE_CACHE + league.id, JSON.stringify({ user: cacheUser(), league }));
  try { put(); } catch {
    // Full: drop the other saved leagues and try once more.
    try { Object.keys(localStorage).filter((k) => k.startsWith(LEAGUE_CACHE)).forEach((k) => localStorage.removeItem(k)); put(); } catch { /* no cache then */ }
  }
}

// Shown only the first time a league opens on this device: the shape of the page instead of a line of text.
function LeagueSkeleton() {
  return (
    <div className="pa-skel" aria-busy="true" aria-label="Loading league">
      <div className="pa-skel-block pa-skel-title" />
      <div className="pa-skel-block pa-skel-sub" />
      <div className="pa-skel-block pa-skel-hero" />
      <div className="pa-skel-block pa-skel-row" />
      <div className="pa-skel-block pa-skel-row" />
      <div className="pa-skel-block pa-skel-row" />
    </div>
  );
}

export function PlayoffLeaguePage() {
  const { leagueId } = useParams();
  const navigate = useNavigate();
  const [league, setLeague] = useState(() => readLeagueCache(leagueId));
  const [error, setError] = useState('');
  const [tab, setTab] = useState(null);
  const [notice, setNotice] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [setupSection, setSetupSection] = useState(null);
  const [packOpen, setPackOpen] = useState(''); // the team pack My team opens on
  const [needLogin, setNeedLogin] = useState(false);

  // Every fetch and action gets a number; an answer older than one already shown is dropped. Without this a
  // poll that left before a pause/pick/fix could land after it and flash the old clock or the old pick.
  const seq = React.useRef({ next: 0, shown: 0 });
  const fresh = (my) => { if (my < seq.current.shown) return false; seq.current.shown = my; return true; };
  const actErrorAt = React.useRef(0);
  const load = useCallback(async () => {
    const my = ++seq.current.next;
    try {
      const r = await axios.get(api(`/${leagueId}`));
      if (!fresh(my)) return;
      setLeague({ ...r.data, loadedAt: Date.now() });
      writeLeagueCache(r.data);
      // A refresh only clears an error a refresh made; a failed tap's message stays up until it times out.
      if (!actErrorAt.current || Date.now() - actErrorAt.current > 6000) { actErrorAt.current = 0; setError(''); }
    } catch (e) {
      // Not signed in and the league isn't open to everyone: show the sign-in page.
      if (e?.response?.status === 401) setNeedLogin(true);
      // Gone or not yours any more: forget the saved copy instead of showing it.
      if ([401, 403, 404].includes(e?.response?.status)) {
        try { localStorage.removeItem(LEAGUE_CACHE + leagueId); } catch { /* ignore */ }
        setLeague(null);
      }
      setError(errText(e));
    }
  }, [leagueId]);

  // Switching leagues: show the new one's saved copy (or the skeleton), never the last league.
  const [shownId, setShownId] = useState(leagueId);
  if (shownId !== leagueId) { setShownId(leagueId); setLeague(readLeagueCache(leagueId)); }

  useEffect(() => { load(); }, [load]);

  // App only: the Lock Screen draft card follows the draft (start, every pick, pause, the end).
  const cardKey = league ? `${league.id}:${league.draft.status}:${league.draft.picks.length}:${league.paused ? 1 : 0}:${league.onClock || ''}` : '';
  useEffect(() => {
    if (league && inPlayoffApp()) syncDraftCard(league, `${API_BASE_URL}/playoff`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey]);

  // Live draft: check for new picks and chat every few seconds while the page is open.
  const live = league?.draft?.status === 'live';
  // The 30 minutes before the draft: check every 5 seconds so the start shows right away.
  const room = !!league && draftRoomOpen(league);
  // An NFL playoff game on now: points move, so check every 30 seconds.
  const gameOn = !!league?.nflGames?.some((g) => g.state === 'in');
  useEffect(() => {
    const ms = live ? 2500 : room ? 5000 : gameOn ? 30000 : 60000;
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, ms);
    return () => clearInterval(timer);
  }, [live, room, gameOn, load]);

  // Coming back to the app or the browser tab: fetch right away, so changes made elsewhere (like the organizer's bowl draw) show at once.
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back); };
  }, [load]);

  const act = useCallback(async (action, body, done) => {
    try {
      // A dropped connection or a server hiccup gets one quiet retry (a pick that already landed is refused, not doubled).
      const my = ++seq.current.next;
      const send = () => axios.post(api(`/${leagueId}/${action}`), body || {});
      const r = await send().catch(async (e) => {
        if (e?.response && e.response.status < 500) throw e;
        await new Promise((ok) => setTimeout(ok, 900));
        return send();
      });
      if (fresh(my)) setLeague({ ...r.data, loadedAt: Date.now() });
      actErrorAt.current = 0;
      setError('');
      haptic(action === 'pick' ? 'success' : 'light');
      if (done) { setNotice(done); setTimeout(() => setNotice(''), 2500); }
      return r.data || true;
    } catch (e) {
      actErrorAt.current = Date.now();
      setError(errText(e));
      setTimeout(() => { if (actErrorAt.current && Date.now() - actErrorAt.current >= 5900) { actErrorAt.current = 0; setError(''); } }, 6000);
      haptic('error');
      return false;
    }
  }, [leagueId]);

  if (needLogin) return <PlayoffWelcome />;
  if (!league) {
    return (
      <div className="playoff-page">
        <AppNavBar />
        {error ? <p className="playoff-error">{error} <Link to="/playoffs">Back to playoff leagues</Link></p> : <LeagueSkeleton />}
      </div>
    );
  }

  // Chat always has its own tab. Draft is a tab until the draft is done; then that spot becomes Live (game days)
  // and the board moves to More.
  const drafted = league.draft.status === 'done';
  const main = [['home', 'Home', HomeIcon], ['myteam', 'My team', ShieldIcon], drafted ? ['live', 'Live', LiveIcon] : ['draft', 'Draft', DraftIcon], ['chat', 'Chat', ChatIcon], ['standings', 'Standings', TrophyIcon]];
  // More lists what matters now: bowl games and the mock draft before the draft, results after it. The NFL
  // bracket lives under Standings > Bracket (the 'bracket' page stays reachable from Home's shortcut).
  const more = [
    ...(drafted ? [['draft', 'Draft results']] : [['bowls', 'Bowl games']]),
    ['rosters', 'All teams'],
    ...(drafted ? [] : [['mock', 'Mock draft']]),
    ['challenges', 'Weekly challenges'],
    ['scoring', 'Scoring'],
    ...(drafted ? [['bowls', 'Bowl games']] : []),
    ...(showMoney() ? [['pay', 'Buy-in']] : []),
    ...(league.isCommissioner && !league.guest ? [['pass', 'League Pass']] : []),
    ...(league.isCommissioner ? [['setup', 'Setup']] : []),
  ];
  const all = [...main.map(([k]) => k), ...more.map(([k]) => k), 'bracket', 'mock'];
  const current = all.includes(tab) ? tab : (league.draft.status === 'live' ? 'draft' : 'home');
  // 'setup/bowls' opens one Setup section; plain 'setup' opens Setup's list.
  const go = (target) => {
    const [key, section = null] = String(target).split('/');
    if (key !== current) haptic('select');
    if (key === 'setup') setSetupSection(section);
    if (key === 'myteam') setPackOpen(section || '');
    setTab(key); setMoreOpen(false); window.scrollTo(0, 0);
    // A copy older than 15 seconds (or the saved one shown at launch) gets a fresh fetch on every tab change.
    if (league.cached || !league.loadedAt || Date.now() - league.loadedAt > 15000) load();
  };
  const teamName = (id) => league.teams.find((t) => t.id === id)?.name || '?';
  const props = { league, act, teamName, go, reload: load };
  const inMore = more.some(([k]) => k === current);

  const looks = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  return (
    <TeamLooks.Provider value={looks}>
    <div className="playoff-page playoff-league">
      <AppNavBar title={current === 'home' ? '' : league.name} onBack={current === 'home' ? null : () => go(current === 'setup' && setupSection ? 'setup' : 'home')} back={current === 'setup' && setupSection ? 'Setup' : 'Home'} />
      <PullRefresh onRefresh={load} />
      <OnClockBuzz league={league} />
      {/* The full league card is on Home; other tabs show the name in the bar at the top so the page starts right away. */}
      {current !== 'home' && league.draft.status === 'live' && current !== 'draft' && (
        <button type="button" className="playoff-live-bar" onClick={() => go('draft')}>Draft is live · {teamName(league.onClock)} is up<span aria-hidden="true">›</span></button>
      )}
      {current === 'home' && <header className="playoff-top playoff-hero">
        <div className="playoff-hero-main">
          <p className="playoff-hero-kicker">🏆 {league.season}-{String(league.season + 1).slice(2)} NFL playoffs</p>
          <h1>{league.name}</h1>
          <div className="playoff-hero-meta">
            <button type="button" className={`hero-pill is-${league.draft.status}`} onClick={() => go(league.draft.status === 'done' ? 'standings' : 'draft')}>
              {league.draft.status === 'live' ? '● Draft live' : league.draft.status === 'done' ? 'Season on' : 'Pre-draft'}
            </button>
            <button type="button" className="hero-pill" onClick={() => go('rosters')}>{league.teams.length} teams ›</button>
            {league.myTeamId && (
              <button type="button" className="hero-pill is-mine" onClick={() => go('myteam')}><TeamAvatar id={league.myTeamId} name={teamName(league.myTeamId)} size={20} />{teamName(league.myTeamId)}</button>
            )}
          </div>
        </div>
      </header>}

      {!league.guest && league.featured && !league.myTeamId && !league.isCommissioner && (
        <div className="playoff-guest"><span>👀 This league is here so you can look around. It's view only.</span></div>
      )}
      {league.guest && (
        <div className="playoff-guest">
          <span>👀 You're looking at this league as a guest. It's view only.</span>
          <button type="button" onClick={() => setNeedLogin(true)}>Sign in</button>
        </div>
      )}
      {(error || notice) && (
        <div className="playoff-toasts">
          {error && <p className="playoff-error" role="alert" onClick={() => { actErrorAt.current = 0; setError(''); }}>{error}</p>}
          {notice && <p className="playoff-notice" role="status">{notice}</p>}
        </div>
      )}
      {league.draft.status !== 'done' && <AlertsAsk league={league} />}

      {current === 'home' && <Overview {...props} />}
      {current === 'draft' && <DraftRoom {...props} />}
      {current === 'live' && <LiveTab {...props} />}
      {current === 'chat' && <section className="playoff-card playoff-chat-page"><DraftChat league={league} act={act} /></section>}
      {current === 'standings' && <Standings {...props} />}
      {current === 'rosters' && <Rosters {...props} />}
      {current === 'myteam' && <MyTeam {...props} packOpen={packOpen} />}
      {current === 'mock' && <MockDraft league={league} />}
      {current === 'bracket' && <PlayoffBracket season={league.season} playoffTeams={league.settings.playoffTeams} eliminated={league.eliminated} myTeams={myNflTeams(league)} />}
      {current === 'challenges' && <Challenges {...props} />}
      {current === 'bowls' && <Bowls {...props} />}
      {current === 'scoring' && <Scoring {...props} />}
      {current === 'pay' && <BuyIn {...props} />}
      {current === 'pass' && <LeaguePass {...props} />}
      {current === 'setup' && <Setup {...props} section={setupSection} setSection={(k) => { setSetupSection(k); window.scrollTo(0, 0); }} />}

      {moreOpen && (
        <div className="playoff-more-sheet" role="menu">
          {more.map(([key, label]) => (
            <button key={key} type="button" role="menuitem" className={current === key ? 'active' : ''} onClick={() => go(key)}>{label}</button>
          ))}
          <button type="button" role="menuitem" onClick={() => { setMoreOpen(false); window.open(gearShop(league), '_blank', 'noopener'); }}>Champion gear</button>
          <button type="button" role="menuitem" onClick={() => { setMoreOpen(false); navigate('/playoffs/account', { state: { back: `/playoffs/${leagueId}` } }); }}>Account and settings</button>
        </div>
      )}
      <nav className="playoff-tabbar" aria-label="Playoff league sections" style={{ gridTemplateColumns: `repeat(${main.length + 1}, 1fr)` }}>
        {main.map(([key, label, Icon]) => (
          <button key={key} type="button" className={current === key ? 'active' : ''} aria-current={current === key ? 'page' : undefined} onClick={() => go(key)}>
            <span aria-hidden="true" className="tab-icon"><Icon size={23} />{key === 'chat' && <ChatDot league={league} />}</span>{label}
          </button>
        ))}
        <button type="button" className={inMore || moreOpen ? 'active' : ''} aria-expanded={moreOpen} onClick={() => { haptic('select'); setMoreOpen(!moreOpen); }}>
          <span aria-hidden="true"><MoreIcon size={23} /></span>More
        </button>
      </nav>
    </div>
    </TeamLooks.Provider>
  );
}

// In the app, once you have a team: an ask to turn on alerts (your pick, @mentions, round results). "Not now"
// brings it back a few days later and again in the last day before the draft (rule in playoffapp/native.js).
function AlertsAsk({ league }) {
  const [show, setShow] = useState(false);
  const [note, setNote] = useState('');
  const want = inPlayoffApp() && !!league.myTeamId && !league.guest;
  const draftAt = league.draft.status === 'setup' ? Date.parse(league.settings.draftStartAt || '') || null : null;
  useEffect(() => {
    if (!want) return undefined;
    let live = true;
    shouldAskAlerts(draftAt).then((yes) => { if (live) setShow(yes); });
    return () => { live = false; };
  }, [want, draftAt]);
  if (!show) return null;
  const done = () => { alertAskDismissed(); setShow(false); };
  const turnOn = async () => {
    const r = await turnOnDraftAlerts();
    if (r.ok) { haptic('success'); setShow(false); } else setNote(r.reason || 'Alerts are off in Settings.');
  };
  return (
    <section className="playoff-card alerts-ask">
      <span className="alerts-ask-icon" aria-hidden="true"><BellIcon size={22} /></span>
      <div>
        <strong>Know when it's your pick</strong>
        <p className="playoff-muted">A tap when the draft starts, when you're on the clock, and when someone @'s your team.</p>
        {note && <p className="playoff-muted">{note}</p>}
        <div className="playoff-row">
          <button type="button" className="playoff-primary" onClick={turnOn}>Turn on alerts</button>
          <button type="button" className="playoff-link" onClick={done}>Not now</button>
        </div>
      </div>
    </section>
  );
}

// iPhone-style bar. On Home (or with no league yet) the back link goes to Leagues; on any other tab it says
// Home and goes to the league's Home tab. A page inside Setup says Setup and goes up to Setup's list.
function AppNavBar({ title = '', back = 'Home', onBack = null }) {
  return (
    <nav className="pa-navbar is-sticky">
      {onBack
        ? <button type="button" className="pa-back" onClick={() => { haptic('select'); onBack(); }}><ChevronLeft size={22} />{back}</button>
        : <Link to="/playoffs" className="pa-back" onClick={() => haptic('select')}><ChevronLeft size={22} />Leagues</Link>}
      {title && <span className="pa-navbar-title">{title}</span>}
    </nav>
  );
}

// A firm buzz the moment your team goes on the clock (app only; the website shows the banner).
function OnClockBuzz({ league }) {
  const mine = league.draft.status === 'live' && !!league.myTeamId && league.onClock === league.myTeamId;
  const [was, setWas] = useState(mine);
  useEffect(() => { if (mine && !was) haptic('warning'); if (mine !== was) setWas(mine); }, [mine, was]);
  return null;
}

// ---- Home: what's next, my team, how I'm doing --------------------------------

const NFL_NICK = {
  ARI: 'Cardinals', ATL: 'Falcons', BAL: 'Ravens', BUF: 'Bills', CAR: 'Panthers', CHI: 'Bears', CIN: 'Bengals', CLE: 'Browns', DAL: 'Cowboys', DEN: 'Broncos',
  DET: 'Lions', GB: 'Packers', HOU: 'Texans', IND: 'Colts', JAX: 'Jaguars', KC: 'Chiefs', LAC: 'Chargers', LAR: 'Rams', LV: 'Raiders', MIA: 'Dolphins',
  MIN: 'Vikings', NE: 'Patriots', NO: 'Saints', NYG: 'Giants', NYJ: 'Jets', PHI: 'Eagles', PIT: 'Steelers', SEA: 'Seahawks', SF: '49ers', TB: 'Buccaneers', TEN: 'Titans', WAS: 'Commanders',
};
const dayKey = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toDateString(); };

/**
 * Game Day (the app's home during the playoffs): the current round's NFL games by kickoff, a day at a time,
 * with your players in each game and what they've scored this round. Live games get the yellow ring.
 */
// ---- Pre-draft Home: bowl games your league drew, the draft order they set, and the NFL playoff picture ----

// Bowl games the league's teams drew, day by day (same look as Game Day), with who has each one.
function BowlDay({ league }) {
  const byBowl = {};
  league.teams.forEach((t) => { if (t.bowl) (byBowl[t.bowl] = byBowl[t.bowl] || []).push(t); });
  const drawn = Object.keys(byBowl).length > 0;
  const now = Date.now();
  const all = [...(league.bowlGames || [])].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const games = drawn ? all.filter((g) => byBowl[g.name]) : all.filter((g) => g.state !== 'post' && Date.parse(g.date) > now - 6 * 3600e3).slice(0, 6);
  const days = [...new Set(games.map((g) => dayKey(g.date)).filter(Boolean))];
  const focus = (games.find((g) => g.state === 'in') || games.find((g) => g.state === 'pre') || games[games.length - 1] || {}).date;
  const [day, setDay] = useState(dayKey(focus));
  if (!games.length) return null;
  const shown = days.includes(day) ? day : days[0];
  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const left = drawn ? games.filter((g) => g.state !== 'post').length : 0;
  return (
    <section className="pa-gameday pa-bowlday">
      <div className="pa-gd-head">
        <div>
          <h2>{new Date(shown).toLocaleDateString([], { weekday: 'long' })}</h2>
          <p>{drawn ? (left ? `Bowl games · ${left} still to play` : 'Bowl games · all played') : 'Bowl games coming up'}</p>
        </div>
      </div>
      {days.length > 1 && (
        <div className="pa-chips" role="tablist" aria-label="Bowl day">
          {days.map((d) => <button key={d} type="button" role="tab" aria-selected={d === shown} className={d === shown ? 'is-on' : ''} onClick={() => { haptic('select'); setDay(d); }}>{new Date(d).toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' })}</button>)}
        </div>
      )}
      {games.filter((g) => dayKey(g.date) === shown).map((g) => {
        const who = byBowl[g.name] || [];
        const mine = who.some((t) => t.id === league.myTeamId);
        return (
          <div key={g.id || g.name} className={`pa-gd-game${g.state === 'in' ? ' is-live' : ''}${mine ? ' is-mine' : ''}`}>
            <span className="pa-gd-time">{g.state === 'in' ? 'Live' : g.state === 'post' ? 'Final' : time(g.date)}</span>
            <div className="pa-gd-card">
              <p className="pa-gd-title">
                <strong>{g.name}</strong>
                <small>{g.total != null ? `${g.total} pts` : g.state === 'in' ? 'On now' : ''}</small>
              </p>
              <p className="pa-bowl-matchup">{g.matchup}</p>
              {drawn ? who.map((t) => (
                <p key={t.id} className={`pa-gd-player pa-bowl-team${t.id === league.myTeamId ? ' is-me' : ''}`}><TeamAvatar id={t.id} name={t.name} size={20} />{t.id === league.myTeamId ? `${t.name} (you)` : t.name}</p>
              )) : <p className="pa-gd-none">Not drawn yet</p>}
            </div>
          </div>
        );
      })}
    </section>
  );
}

// Pre-draft Home: a nudge to switch bowl games while yours hasn't kicked off and open games are left.
function BowlSwapCard({ league, go }) {
  const s = league.settings;
  const mine = league.teams.find((t) => t.id === league.myTeamId);
  if (!mine?.bowl || s.bowlTradesOpen === false) return null;
  const games = league.bowlGames || [];
  const started = (name) => { const g = games.find((x) => x.name === name); return !!g && (g.state !== 'pre' || Date.parse(g.date) <= Date.now()); };
  if (started(mine.bowl)) return null;
  const taken = new Set(league.teams.map((t) => t.bowl).filter(Boolean));
  const open = (s.bowls || []).filter((n) => !taken.has(n) && !started(n)).length;
  if (!open) return null;
  const g = games.find((x) => x.name === mine.bowl);
  const when = g ? new Date(g.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) : '';
  return (
    <button type="button" className="playoff-card chat-home bowl-swap" onClick={() => { haptic('light'); go('bowls'); }}>
      <span className="chat-home-icon" aria-hidden="true">🏈</span>
      <span className="chat-home-text">
        <strong>Want to swap your bowl game?</strong>
        <span>You have the {mine.bowl}{when ? ` (${when})` : ''}. {open} open {open === 1 ? 'game' : 'games'} to switch to.</span>
      </span>
      <ChevronRight size={18} />
    </button>
  );
}

// Where the draft order stands before the draft: set by the organizer (by hand or shuffled), or by bowl scores.
// Bowl-score order is only final once every team's bowl game has a score; until then it is TBD.
function draftOrderState(league) {
  const manual = ['manual', 'random'].includes(league.orderSetBy) && league.draft.order.length > 0;
  const byScore = [...league.teams].sort((a, b) => (b.bowlPoints ?? -1) - (a.bowlPoints ?? -1) || (b.bowlHigh ?? -1) - (a.bowlHigh ?? -1) || (b.bowlYards ?? -1) - (a.bowlYards ?? -1));
  const played = league.teams.filter((t) => t.bowlPoints != null).length;
  const allPlayed = league.teams.length > 0 && played === league.teams.length;
  const order = manual ? league.draft.order.map((id) => league.teams.find((t) => t.id === id)).filter(Boolean) : byScore;
  return { manual, order, played, settled: league.draft.status !== 'setup' || manual || allPlayed };
}

// Tells organizers who had a league before the 2026-12-30 scoring options about them. Closing it or opening Scoring
// hides it for good, for every league they run. Nobody sees it once playoff points are in or if they already use one.
const NEW_SCORING = ['pass_td_40p', 'rush_td_40p', 'rec_td_40p', 'bonus_rec_te', 'fum', 'def_4_and_stop'];
function ScoringNews({ league, go }) {
  const [closed, close] = usePromo('scoring-options-2026');
  const inUse = NEW_SCORING.some((k) => league.settings.scoringCustom?.[k]);
  if (closed || !league.isCommissioner || league.guest || league.draft.status === 'live' || league.createdAt >= '2026-12-31'
    || inUse || league.seasonOver || Object.keys(league.points || {}).length) return null;
  return (
    <section className="playoff-card sdx-lookrow">
      <h2>New scoring options</h2>
      <CloseX label="Close new scoring options" onClick={close} />
      <p className="playoff-muted">You can now give points for touchdowns of 40 yards or more, tight end catches, any fumble and 4th down stops. Your league scores the same unless you change them.</p>
      <button type="button" onClick={() => { close(); go('scoring'); }}>See scoring</button>
    </section>
  );
}

// The draft order the bowl scores set so far (or the organizer's order), with each team's bowl total.
// The organizer can change it right here: move teams up or down, or go back to bowl-score order.
function DraftOrderCard({ league, go, act }) {
  const { manual, order, played, settled } = draftOrderState(league);
  const [editing, setEditing] = useState(false);
  const comm = league.isCommissioner && act;
  if (!order.length || (!manual && !comm && !league.teams.some((t) => t.bowl))) return null;
  const move = (i, d) => {
    const ids = order.map((t) => t.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    act('order', { order: ids });
  };
  const ranked = settled || editing;
  return (
    <section className="playoff-card pa-order-card">
      <div className="playoff-head">
        <h2>Draft order</h2>
        {comm
          ? <button type="button" className="playoff-link" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Change order'}</button>
          : <button type="button" className="playoff-link" onClick={() => go('bowls')}>Bowl games</button>}
      </div>
      <p className="playoff-muted">{editing ? 'Move teams up or down. Your order stays until you go back to bowl scores.' : manual ? 'Set by the organizer.' : !settled ? `Not set yet. This is the order from bowl scores so far (${played} of ${league.teams.length} played). It's final once every bowl game is played; highest score picks first. Ties go to the higher single-team score, then the most total yards.` : 'Bowl scores are in. Highest score picks first.'}</p>
      <ol className="pa-order">
        {order.map((t, i) => (
          <li key={t.id} className={t.id === league.myTeamId ? 'is-me' : ''}>
            <span className="pa-order-n">{ranked || t.bowlPoints != null ? i + 1 : '-'}</span>
            <TeamAvatar id={t.id} name={t.name} size={26} />
            <span className="pa-order-name"><strong>{t.name}</strong><small>{t.bowl || 'No bowl yet'}</small></span>
            {editing
              ? <span className="pa-order-move">
                  <button type="button" aria-label={`Move ${t.name} up`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                  <button type="button" aria-label={`Move ${t.name} down`} onClick={() => move(i, 1)} disabled={i === order.length - 1}>↓</button>
                </span>
              : <span className="pa-order-pts">{t.bowlPoints != null ? t.bowlPoints : '-'}</span>}
          </li>
        ))}
      </ol>
      {editing && (
        <div className="playoff-row">
          {manual && <button type="button" onClick={() => act('order', { mode: 'bowl' }, 'Back to bowl-score order.')}>Use bowl scores</button>}
          <button type="button" onClick={() => act('order', { mode: 'random' }, 'Shuffled.')}>Random</button>
        </div>
      )}
    </section>
  );
}

// The NFL playoff picture today: seeds 1-7 in each conference with their chance to make it.
function PlayoffPicture({ league, go }) {
  const { race } = useNflRace(league.season);
  if (!race) return null;
  const mine = new Set(league.settings.playoffTeams.map((t) => t.team));
  const conf = (c) => race.teams.filter((t) => t.conf === c && t.seed && t.seed <= 7).sort((a, b) => a.seed - b.seed);
  const pct = (v) => (v == null ? '' : v >= 99.5 ? 'In' : `${Math.round(v)}%`);
  return (
    <section className="playoff-card pa-picture">
      <div className="playoff-head">
        <h2>Playoff picture</h2>
        <button type="button" className="playoff-link" onClick={() => go('standings')}>Full race</button>
      </div>
      <p className="playoff-muted">{mine.size ? "If the season ended today. Your league's draft uses the playoff teams in Setup." : 'If the season ended today. Players from these teams are in the draft once the field is set.'}</p>
      <div className="pa-picture-cols">
        {['AFC', 'NFC'].map((c) => (
          <div key={c}>
            <h3>{c}</h3>
            <ol>
              {conf(c).map((t) => (
                <li key={t.team}><span className="pa-seed">{t.seed}</span><strong>{t.team}</strong><small>{t.record}</small><span className="pa-pct">{t.clinch && t.clinch !== 'e' ? 'In' : pct(t.playoffPct)}</span></li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

function GameDay({ league, row }) {
  const games = league.nflGames || [];
  // The round to show: the one with a game on now, else the next one still to finish, else the last one.
  const round = (games.find((g) => g.state === 'in') || games.find((g) => g.state === 'pre') || games[games.length - 1] || {}).round;
  const inRound = games.filter((g) => g.round === round);
  const days = [...new Set(inRound.map((g) => dayKey(g.date)).filter(Boolean))];
  const today = (inRound.find((g) => g.state === 'in') || inRound.find((g) => g.state === 'pre') || inRound[inRound.length - 1] || {}).date;
  const [day, setDay] = useState(dayKey(today));
  if (!inRound.length) return null;
  const shown = days.includes(day) ? day : days[0];
  const mine = league.draft.picks.filter((p) => p.teamId === league.myTeamId);
  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return (
    <section className="pa-gameday">
      <div className="pa-gd-head">
        <div><h2>{new Date(shown).toLocaleDateString([], { weekday: 'long' })}</h2><p>{round === 'SB' ? 'Super Bowl' : `${ROUND_NAMES[round] || 'Playoff'} round`}</p></div>
        {row && <div className="pa-gd-score"><strong>{Math.round(row.total * 10) / 10}</strong><small>{ordinal(row.place)} of {league.teams.length}</small></div>}
      </div>
      {days.length > 1 && (
        <div className="pa-chips" role="tablist" aria-label="Game day">
          {days.map((d) => <button key={d} type="button" role="tab" aria-selected={d === shown} className={d === shown ? 'is-on' : ''} onClick={() => { haptic('select'); setDay(d); }}>{new Date(d).toLocaleDateString([], { weekday: 'short' })}</button>)}
        </div>
      )}
      {inRound.filter((g) => dayKey(g.date) === shown).map((g) => {
        const players = mine.filter((p) => p.player.team === g.home || p.player.team === g.away);
        const started = g.state !== 'pre';
        return (
          <div key={g.id} className={`pa-gd-game${g.state === 'in' ? ' is-live' : ''}`}>
            <span className="pa-gd-time">{g.state === 'in' ? 'Live' : time(g.date)}</span>
            <div className="pa-gd-card">
              <p className="pa-gd-title">
                <strong>{started ? `${NFL_NICK[g.away] || g.away} ${g.awayScore ?? 0}, ${NFL_NICK[g.home] || g.home} ${g.homeScore ?? 0}` : `${NFL_NICK[g.away] || g.away} at ${NFL_NICK[g.home] || g.home}`}</strong>
                <small>{g.state === 'post' ? 'Final' : g.state === 'in' ? g.detail : 'Later'}</small>
              </p>
              {players.length ? players.map((p) => {
                const pts = playerPts(league, p.player.id, round);
                return <p key={p.player.id} className="pa-gd-player"><i className={`pos-${String(p.player.position).toLowerCase()}`} />{p.player.name}{started && <b>{pts != null ? pts : 0}</b>}</p>;
              }) : <p className="pa-gd-none">None of your players</p>}
            </div>
          </div>
        );
      })}
    </section>
  );
}

/** Live (the tab after the draft): this round's NFL games, every fantasy team's points in this round only (Standings
 *  has the full total), and whose players are on the field right now. Tap a team to see which players scored.
 *  Points refresh on their own while a game is on. */
function LiveTab({ league, teamName }) {
  const [open, setOpen] = useState(null);
  const games = league.nflGames || [];
  const round = (games.find((g) => g.state === 'in') || games.find((g) => g.state === 'pre') || games[games.length - 1] || {}).round;
  const inRound = games.filter((g) => g.round === round);
  const status = (nfl) => { const g = inRound.find((x) => x.home === nfl || x.away === nfl); return g ? g.state : 'none'; };
  const picks = league.draft.picks;
  const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const rows = league.teams.map((t) => {
    const mine = picks.filter((p) => p.teamId === t.id);
    const players = mine.map((p) => ({ ...p.player, state: status(p.player.team), pts: playerPts(league, p.player.id, round) }));
    const pts = players.reduce((sum, p) => sum + (p.pts || 0), 0);
    return {
      team: t,
      pts: Math.round(pts * 10) / 10,
      players,
      now: players.filter((p) => p.state === 'in').length,
      left: players.filter((p) => p.state === 'pre').length,
      played: players.filter((p) => p.state === 'post').length,
      out: players.filter((p) => p.state === 'none').length,
      total: (league.standings || []).find((s) => s.teamId === t.id),
    };
  }).sort((a, b) => b.pts - a.pts || a.team.name.localeCompare(b.team.name));
  const note = (r) => {
    if (r.now || r.left) return [r.now ? `${r.now} playing now` : '', r.left ? `${r.left} still to play` : ''].filter(Boolean).join(', ');
    return r.played ? `${plural(r.played, 'player')} played, all done` : 'No players left in the playoffs';
  };
  const roundName = round === 'SB' ? 'Super Bowl' : `${ROUND_NAMES[round] || 'Playoff'} round`;
  const roundOver = inRound.length > 0 && inRound.every((g) => g.state === 'post');
  const anyOn = inRound.some((g) => g.state === 'in');
  const time = (iso) => new Date(iso).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const nick = (t) => NFL_NICK[t] || t;
  if (!round) {
    return (
      <section className="playoff-card">
        <h2>Live</h2>
        <p className="playoff-muted">Game scores and everyone's points show here once the NFL playoff schedule is out.</p>
      </section>
    );
  }
  const order = { in: 0, pre: 1, post: 2 };
  const shownGames = [...inRound].sort((a, b) => (order[a.state] - order[b.state]) || (Date.parse(a.date) - Date.parse(b.date)));
  return (
    <>
      <section className="playoff-card pa-live">
        <div className="playoff-head">
          <h2>{roundName} points</h2>
          {anyOn && <span className="pa-live-dot">Games on now</span>}
        </div>
        <p className="playoff-muted pa-live-sub">{roundOver ? `Final points from ${round === 'SB' ? 'the Super Bowl' : `the ${roundName}`}.` : 'Points so far this round.'} Earlier rounds count in Standings. Tap a team to see who scored.</p>
        <ol className="pa-live-board">
          {rows.map((r, i) => {
            const isOpen = open === r.team.id;
            const scored = r.players.filter((p) => p.state !== 'none').sort((a, b) => (b.pts || 0) - (a.pts || 0) || a.name.localeCompare(b.name));
            return (
              <li key={r.team.id} className={`${r.team.id === league.myTeamId ? 'mine' : ''}${isOpen ? ' is-open' : ''}`}>
                <button type="button" className="pa-live-row" aria-expanded={isOpen} onClick={() => { haptic('select'); setOpen(isOpen ? null : r.team.id); }}>
                  <span className="pa-live-place">{i + 1}</span>
                  <TeamAvatar id={r.team.id} name={r.team.name} size={28} />
                  <span className="pa-live-name"><strong>{r.team.name}</strong><small>{note(r)}</small></span>
                  <span className="pa-live-pts">{r.pts}</span>
                </button>
                {isOpen && (
                  <div className="pa-live-detail">
                    {scored.length ? scored.map((p) => (
                      <p key={p.id}><i className={`pos-${String(p.position).toLowerCase()}`} /><span>{p.name}{p.state === 'in' ? <small> playing now</small> : p.state === 'pre' ? <small> not started</small> : null}</span><b>{p.state === 'pre' ? '–' : (p.pts ?? 0)}</b></p>
                    )) : <p className="playoff-muted">None of their players' teams made it to this round.</p>}
                    {scored.length > 0 && r.out > 0 && <p className="playoff-muted">{plural(r.out, 'other player')} on teams already knocked out.</p>}
                    {r.total && <p className="pa-live-total"><span>All rounds total</span><b>{Math.round(r.total.total * 10) / 10}, {ordinal(r.total.place)}</b></p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      {shownGames.map((g) => {
        const started = g.state !== 'pre';
        const onField = picks.filter((p) => p.player.team === g.home || p.player.team === g.away);
        const byTeam = league.teams.map((t) => ({ t, list: onField.filter((p) => p.teamId === t.id) })).filter((x) => x.list.length);
        return (
          <section key={g.id} className={`playoff-card pa-live-game${g.state === 'in' ? ' is-live' : ''}`}>
            <div className="playoff-head">
              <h3>{started ? `${nick(g.away)} ${g.awayScore ?? 0}, ${nick(g.home)} ${g.homeScore ?? 0}` : `${nick(g.away)} at ${nick(g.home)}`}</h3>
              <small className="playoff-muted">{g.state === 'post' ? 'Final' : g.state === 'in' ? g.detail : time(g.date)}</small>
            </div>
            {byTeam.length ? (
              <ul className="playoff-plain pa-live-owners">
                {byTeam.map(({ t, list }) => (
                  <li key={t.id} className={t.id === league.myTeamId ? 'mine' : ''}>
                    <span className="pa-live-owner">{teamName(t.id)}</span>
                    <span className="pa-live-players">{list.map((p) => {
                      const pts = playerPts(league, p.player.id, round);
                      return <span key={p.player.id}><i className={`pos-${String(p.player.position).toLowerCase()}`} />{p.player.name}{started && <b>{pts != null ? pts : 0}</b>}</span>;
                    })}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="playoff-muted">Nobody in the league has players in this game.</p>}
          </section>
        );
      })}
    </>
  );
}

function Overview({ league, act, teamName, go }) {
  const s = league.settings;
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const status = league.draft.status;
  const needsJoin = !league.myTeamId && (status === 'setup' || (status === 'live' && league.teams.some((t) => !t.ownerId)));
  const bowlsDrawn = league.teams.length > 0 && league.teams.every((t) => t.bowl);
  const bowlsScored = bowlsDrawn && league.teams.every((t) => t.bowlPoints != null);
  const steps = [
    { done: league.teams.length >= 2, label: `Invite everyone (${league.teams.length} joined)`, tab: 'setup/invite' },
    { done: s.playoffTeams.length >= 12, label: 'Pick the NFL playoff teams', tab: 'setup/nfl' },
    { done: bowlsDrawn, label: 'Hand out bowl games', tab: 'setup/bowls' },
    { done: bowlsScored, label: 'Bowl games played (scores fill in on their own)', tab: 'bowls' },
    { done: status !== 'setup', label: 'Start the draft', tab: 'setup/draft' },
  ];
  const row = league.standings.find((r) => r.teamId === league.myTeamId);
  const leader = league.standings[0];
  const won = Object.entries(league.challenges || {}).flatMap(([key, v]) => (v.winners || []).map((w) => ({ key, w })));
  const title = (key) => s.challenges.find((c) => c.key === key)?.title || key;

  return (
    <>
      {!league.myTeamId && <InviteJoin league={league} act={act} />}
      {needsJoin && !invited(league) && <ClaimTeam league={league} act={act} />}
      {status === 'done' && <GameDay league={league} row={row} />}
      <TrophyCase league={league} act={act} />
      {status === 'done' && <SeasonRecap league={league} />}
      {status === 'done' && league.seasonOver && league.isCommissioner && <NextSeason league={league} act={act} />}
      {status === 'done' && <DraftGrades league={league} teamName={teamName} go={go} mineOnly />}
      {status === 'done' && <ChampionGear league={league} />}
      {status === 'setup' && <DraftClock league={league} go={go} />}
      {status === 'setup' && <BowlDay league={league} />}
      {status === 'setup' && <BowlSwapCard league={league} go={go} />}


      {status === 'live' && (
        <section className="playoff-card playoff-clock">
          <div>
            <p className="section-kicker">Draft is live · pick {league.draft.picks.length + 1} of {league.totalPicks}</p>
            <h2>{teamName(league.onClock)} is up{league.onClock === league.myTeamId ? ' (you!)' : ''}</h2>
          </div>
          <button type="button" className="playoff-primary" onClick={() => go('draft')}>Go to the draft</button>
        </section>
      )}

      {league.isCommissioner && status === 'setup' && (
        <section className="playoff-card">
          <h2>Get ready</h2>
          <ol className="playoff-steps">
            {steps.map((step) => (
              <li key={step.label} className={step.done ? 'is-done' : ''}>
                <span className="playoff-step-mark" aria-hidden="true">{step.done ? '✓' : ''}</span>
                <span>{step.label}</span>
                {!step.done && <button type="button" onClick={() => go(step.tab)}>Go</button>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <ScoringNews league={league} go={go} />

      {status === 'setup' && !league.isCommissioner && (
        <section className="playoff-card">
          <h2>{s.draftStartAt ? 'How the draft works' : `Draft ${s.draftAt ? `on ${s.draftAt}` : 'coming up'}`}</h2>
          <p className="playoff-muted">{s.slots.length}-round snake draft, one player for each spot: {s.slots.join(', ')}. Only players on NFL playoff teams.{clockSummary(s) ? ` ${clockSummary(s)}` : ''}</p>
          {myTeam?.bowl && <p>Your bowl game: <strong>{myTeam.bowl}</strong>{myTeam.bowlPoints != null ? ` (${myTeam.bowlPoints} pts)` : ''}</p>}
        </section>
      )}

      {myTeam && status === 'done' && row && (
        <section className="playoff-card playoff-myteam">
          <div className="playoff-head">
            <h2>{myTeam.name}</h2>
            <span className="playoff-place">{ordinal(row.place)} of {league.standings.length}</span>
          </div>
          <div className="playoff-stats">
            <div><strong>{row.total}</strong><span>points</span></div>
            <div><strong>{row.total >= leader.total ? (league.standings.filter((r) => r.total === row.total).length > 1 ? 'Tied' : '1st') : `${Math.round((leader.total - row.total) * 10) / 10}`}</strong><span>{row.total >= leader.total ? 'for first' : `behind ${leader.name}`}</span></div>
            <div><strong>{row.alive}/{s.slots.length}</strong><span>players alive</span></div>
          </div>
          <button type="button" className="playoff-primary" onClick={() => go('myteam')}>See my team</button>
        </section>
      )}

      {status === 'setup' && <DraftOrderCard league={league} go={go} act={act} />}
      {status === 'setup' && <PlayoffPicture league={league} go={go} />}

      {status === 'setup' && (
        <section className="playoff-card playoff-shortcuts">
          <button type="button" onClick={() => go('mock')}><span aria-hidden="true">🧪</span><strong>Mock draft</strong><small>Practice against the computer</small></button>
          <button type="button" onClick={() => go('bracket')}><span aria-hidden="true">🗂️</span><strong>Playoff bracket</strong><small>Byes and who plays who</small></button>
        </section>
      )}

      {status === 'done' && (
        <section className="playoff-card">
          <div className="playoff-head"><h2>Top of the table</h2><button type="button" className="playoff-link" onClick={() => go('standings')}>All standings</button></div>
          <ol className="playoff-top3">
            {league.standings.slice(0, 5).map((r) => (
              <li key={r.teamId} className={r.teamId === league.myTeamId ? 'mine' : ''}><span>{r.place}. {r.name}</span><strong>{r.total}</strong></li>
            ))}
          </ol>
        </section>
      )}

      {myTeam && !myTeam.prediction && !league.finalScore && !(league.sbKickoff && Date.parse(league.sbKickoff) <= Date.now()) && <SbGuess league={league} act={act} compact />}

      {won.length > 0 && (
        <section className="playoff-card">
          <div className="playoff-head"><h2>Challenge winners</h2><button type="button" className="playoff-link" onClick={() => go('challenges')}>All challenges</button></div>
          <ul className="playoff-plain">
            {[...new Set(won.map(({ key }) => key))].sort((a, b) => s.challenges.findIndex((c) => c.key === a) - s.challenges.findIndex((c) => c.key === b)).map((key) => {
              const winners = league.challenges[key]?.winners || [];
              return (
                <li key={key} className="challenge-home">
                  <span className="challenge-title">{title(key)}</span>
                  <ChallengeResult league={league} teamName={teamName} winners={winners} {...hitsFor(league, key, winners)} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(status === 'setup' || league.seasonOver) && <LeaguePassCard league={league} go={go} />}
      {s.notes && <section className="playoff-card"><h2>League notes</h2><p className="playoff-notes">{s.notes}</p></section>}
      {status === 'setup' && league.joinCode && (
        <section className="playoff-card playoff-invite">
          <div>
            <p className="section-kicker">Join code</p>
            <p className="playoff-code"><strong>{league.joinCode}</strong></p>
          </div>
          <InviteButtons league={league} />
        </section>
      )}
    </>
  );
}

/** How many of my drafted players are on each NFL team. */
const myNflTeams = (league) => {
  const out = {};
  league.draft.picks.filter((p) => p.teamId === league.myTeamId).forEach((p) => { out[p.player.team] = (out[p.player.team] || 0) + 1; });
  return out;
};

const ordinal = (n) => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'}`;
};

function InviteButtons({ league }) {
  const [copied, setCopied] = useState(false);
  const link = `${siteOrigin()}/playoffs/join/${league.joinCode}`;
  const share = async () => {
    const text = `Join ${league.name}, our NFL playoff fantasy league (code ${league.joinCode}):`;
    try {
      if (navigator.share) { await navigator.share({ title: league.name, text, url: link }); return; }
      await navigator.clipboard.writeText(`${text} ${link}`);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch (e) { /* closed the share sheet */ }
  };
  return <button type="button" className="playoff-primary" onClick={share}>{copied ? 'Link copied' : 'Share invite link'}</button>;
}

// ---- Team invite links --------------------------------------------------------
// The organizer adds a team for someone and shares that team's own link. Whoever opens it joins as that team
// (even after the draft started: its picks come with it) and can rename it. The server only hands a link out for
// an unclaimed team, uses it up on join, and never moves a team someone already claimed.

const inviteParams = () => new URLSearchParams(window.location.search);
/** The league page was opened from a team invite link that still points at an open team. */
const invited = (league) => {
  const q = inviteParams();
  const team = league.teams.find((t) => t.id === q.get('team'));
  return !!(q.get('invite') && team && !team.ownerId);
};
const teamInviteLink = (league, token) => `${siteOrigin()}/playoffs/join/${league.joinCode}/${token}`;
const onIphoneWeb = () => !inApp() && !inPlayoffApp() && /iPhone|iPad|iPod/.test(navigator.userAgent || '');

function InviteJoin({ league, act }) {
  const navigate = useNavigate();
  const q = inviteParams();
  const token = q.get('invite');
  if (!token) return null;
  const team = league.teams.find((t) => t.id === q.get('team'));
  const clear = () => navigate(window.location.pathname, { replace: true });
  if (token === 'used' || !team || team.ownerId) {
    return (
      <section className="playoff-card">
        <h2>That invite link was already used</h2>
        <p className="playoff-muted">Someone joined with it, or the organizer made a new one. Ask {league.commissionerName || 'the organizer'} for a fresh link{league.draft.status === 'setup' ? ', or join as a new team below' : ''}.</p>
      </section>
    );
  }
  const join = async () => { if (await act('join', { invite: token }, `You're in as ${team.name}`)) clear(); };
  return (
    <section className="playoff-card playoff-claim">
      <h2>Join as {team.name}</h2>
      <p className="playoff-muted">{league.commissionerName || 'The organizer'} saved this team for you in {league.name}. You can rename it and pick its look once you're in.</p>
      <button type="button" className="playoff-primary" onClick={join}>Join as {team.name}</button>
      {onIphoneWeb() && league.joinCode && (
        <p className="playoff-muted">Have the Showdown app? <a href={`showdown://playoffs/join/${league.joinCode}/${token}`}>Open this in the app</a></p>
      )}
    </section>
  );
}

/** Organizer, Setup > Teams: share the link for one unclaimed team (made the first time it's asked for). */
function TeamInviteLink({ league, team, act }) {
  const [state, setState] = useState(''); // '' | 'ready' (tap again to share) | 'copied'
  const saved = league.teams.find((t) => t.id === team.id);
  const token = saved?.invite;
  const share = async (tok) => {
    const link = teamInviteLink(league, tok);
    const text = `Your spot in ${league.name} is saved as ${saved?.name || team.name}. Tap to join:`;
    try {
      if (navigator.share) { await navigator.share({ title: league.name, text, url: link }); setState(''); return; }
      await navigator.clipboard.writeText(`${text} ${link}`);
      setState('copied'); setTimeout(() => setState(''), 2000);
    } catch (e) {
      // The share sheet needs a fresh tap after the link was just made; closing the sheet is fine.
      if (e?.name === 'NotAllowedError') setState('ready');
    }
  };
  const go = async () => {
    haptic('light');
    if (token) { share(token); return; }
    const fresh = await act('invite', { teamId: team.id });
    const tok = fresh?.teams?.find((t) => t.id === team.id)?.invite;
    if (tok) share(tok);
  };
  return <button type="button" className="playoff-link" onClick={go}>{state === 'copied' ? 'Link copied' : state === 'ready' ? 'Tap to share' : 'Share invite link'}</button>;
}

function ClaimTeam({ league, act }) {
  const { user } = useAuth() || {};
  const [teamId, setTeamId] = useState('');
  const [name, setName] = useState(() => (user?.userDetails || '').split('@')[0].slice(0, 60));
  // Teams the organizer saved for someone with an invite link only open from that link.
  const open = league.teams.filter((t) => !t.ownerId && !t.reserved);
  const canJoin = league.draft.status === 'setup';
  return (
    <section className="playoff-card playoff-claim">
      {canJoin && (
        <>
          <h2>Join {league.name}</h2>
          <p className="playoff-muted">Your team shows up in the league right away, so you can make your own picks{showMoney() ? ' and mark your buy-in paid' : ''}.</p>
          <form className="playoff-row" onSubmit={(e) => { e.preventDefault(); act('join', { name: name.trim() }, "You're in!"); }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your team name" maxLength={60} aria-label="Your team name" />
            <button type="submit" className="playoff-primary" disabled={!name.trim()}>Join league</button>
          </form>
        </>
      )}
      {open.length > 0 && (
        <>
          <p className={canJoin ? 'playoff-muted' : ''}>{canJoin ? 'Already on the list? Pick your name instead:' : 'Are you in this league? Pick your team so you can make your own picks.'}</p>
          <div className="playoff-row">
            <select value={teamId} onChange={(e) => setTeamId(e.target.value)} aria-label="Your team">
              <option value="">Choose your team</option>
              {open.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button type="button" disabled={!teamId} onClick={() => act('claim', { teamId }, 'That team is yours.')}>This is me</button>
          </div>
        </>
      )}
    </section>
  );
}

// ---- Standings -----------------------------------------------------------------

function Standings({ league, act }) {
  const hasPicks = league.draft.picks.length > 0;
  const hasBowls = league.teams.some((t) => t.bowl);
  const [view, setView] = useState(hasPicks ? 'league' : hasBowls ? 'bowls' : 'race');
  // How many of my players are on each NFL team (shown in the race).
  const mine = {};
  league.draft.picks.filter((p) => p.teamId === league.myTeamId).forEach((p) => { mine[p.player.team] = (mine[p.player.team] || 0) + 1; });
  return (
    <>
      <div className="rank-segmented playoff-segment" role="tablist" aria-label="Standings">
        {hasPicks && <button type="button" role="tab" aria-selected={view === 'league'} className={view === 'league' ? 'active' : ''} onClick={() => setView('league')}>League</button>}
        {hasBowls && <button type="button" role="tab" aria-selected={view === 'bowls'} className={view === 'bowls' ? 'active' : ''} onClick={() => setView('bowls')}>Bowl games</button>}
        <button type="button" role="tab" aria-selected={view === 'race'} className={view === 'race' ? 'active' : ''} onClick={() => setView('race')}>NFL race</button>
        <button type="button" role="tab" aria-selected={view === 'bracket'} className={view === 'bracket' ? 'active' : ''} onClick={() => setView('bracket')}>Bracket</button>
      </div>
      {view === 'bowls' ? <BowlStandings league={league} />
        : view === 'bracket' ? <PlayoffBracket season={league.season} playoffTeams={league.settings.playoffTeams} eliminated={league.eliminated} myTeams={mine} />
        : view === 'race' ? <NflRace season={league.season} myTeams={mine} /> : hasPicks ? <LeagueStandings league={league} act={act} /> : (
        <section className="playoff-card"><p className="playoff-muted">League standings show up once the draft starts. Until then, follow the NFL playoff race.</p></section>
      )}
    </>
  );
}

function LeagueStandings({ league, act }) {
  const s = league.settings;
  const [openId, setOpenId] = useState(league.myTeamId);
  const lead = league.standings[0]?.total ?? 0;
  const payout = (place) => (showMoney() && s.payouts[place - 1] ? money(s.payouts[place - 1]) : '');
  return (
    <section className="playoff-card">
      <div className="playoff-head">
        <h2>Standings</h2>
        <span className="playoff-muted">
          {league.pointsUpdatedAt ? `Updated ${new Date(league.pointsUpdatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Points fill in once playoff games are played.'}
          {league.isCommissioner && league.draft.status === 'done' && <> · <button type="button" className="playoff-link" onClick={() => act('refresh', {}, 'Points updated.')}>Update now</button></>}
        </span>
      </div>
      <div className="rank-table-wrap">
        <table className="rank-table playoff-table">
          <thead>
            <tr><th>#</th><th>Team</th>{ROUNDS.map((r) => <th key={r} className="num playoff-hide-sm" title={ROUND_NAMES[r]}>{r}</th>)}<th className="num">Total</th><th className="num playoff-hide-sm">Back</th><th className="num" title="Players whose NFL team is still alive">Alive</th></tr>
          </thead>
          <tbody>
            {league.standings.map((row) => (
              <React.Fragment key={row.teamId}>
                <tr className={row.teamId === league.myTeamId ? 'mine' : ''}>
                  <td className="rank-num"><span className={`place-badge place-${Math.min(row.place, 4)}`}>{row.place}</span></td>
                  <td>
                    <button type="button" className="startsit-name standings-team" aria-expanded={openId === row.teamId} onClick={() => setOpenId(openId === row.teamId ? null : row.teamId)}><TeamAvatar id={row.teamId} name={row.name} size={26} />{row.name}</button>
                    {payout(row.place) && <span className="playoff-chip">{payout(row.place)}</span>}
                  </td>
                  {ROUNDS.map((r) => <td key={r} className="num playoff-hide-sm">{row.byRound[r] || '–'}</td>)}
                  <td className="num"><strong>{row.total}</strong></td>
                  <td className="num playoff-hide-sm">{row.total === lead ? '–' : Math.round((lead - row.total) * 10) / 10}</td>
                  <td className="num">{row.alive}/{league.settings.slots.length}</td>
                </tr>
                {openId === row.teamId && (
                  <tr className="playoff-expand"><td colSpan={ROUNDS.length + 5}><RosterTable league={league} teamId={row.teamId} /><ReportPicture league={league} team={league.teams.find((t) => t.id === row.teamId)} act={act} /></td></tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="playoff-muted">Tap a team to see its players. Alive counts players whose NFL team is still in the playoffs.</p>
      {league.eliminated.length > 0 && (
        <div className="elim-strip">
          <span className="elim-badge">Out of the playoffs</span>
          {league.eliminated.map((t) => <span key={t} className="elim-team"><TeamMark team={t} size={18} />{t}</span>)}
        </div>
      )}
    </section>
  );
}

function Eliminated({ league, act }) {
  const teams = league.settings.playoffTeams.map((t) => t.team);
  if (!teams.length) return null;
  const toggle = (team) => {
    const next = league.eliminated.includes(team) ? league.eliminated.filter((t) => t !== team) : [...league.eliminated, team];
    act('eliminated', { teams: next });
  };
  return (
    <div>
      <p className="playoff-muted">Teams that lose are marked out on their own once ESPN has the final. Tap a team to fix it by hand. Its players show as Eliminated; their points so far still count.</p>
      <div className="playoff-chips">
        {teams.map((t) => (
          <button key={t} type="button" className={`playoff-toggle ${league.eliminated.includes(t) ? 'is-out' : ''}`} onClick={() => toggle(t)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

/** The organizer picking for another team: the Draft buttons say whose pick it is and turn blue, so it can't be mistaken for your own. */
const teamNameOf = (league) => (id) => league.teams.find((t) => t.id === id)?.name || '?';
function pickLabel(league, teamName) {
  if (!league.isCommissioner || !league.onClock || league.onClock === league.myTeamId) return { text: 'Draft', cls: '' };
  const first = teamName(league.onClock).split(/\s+/)[0] || '';
  const short = first.length > 8 ? `${first.slice(0, 7)}…` : first;
  return { text: `For ${short}`, cls: 'is-proxy' };
}

// ---- Draft room (before the draft) -------------------------------------------------

const ROOM_OPEN_MS = 30 * 60 * 1000;
const draftStartMs = (league) => Date.parse(league.settings.draftStartAt || '') || null;
/** The draft room is open from 30 minutes before the set time until the draft starts. */
export function draftRoomOpen(league, nowMs = Date.now()) {
  const at = draftStartMs(league);
  return league.draft.status === 'setup' && !!at && nowMs >= at - ROOM_OPEN_MS;
}
function useNow(ms) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
function untilText(ms) {
  if (ms <= 0) return 'Starting now';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return mmss(s);
}
const whenText = (ms) => {
  const d = new Date(ms);
  return `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
};

// Set draft time with a countdown. On Home it links to the draft room; on the Draft tab (room) it lists who's here.
function DraftClock({ league, act, go, room = false, reload }) {
  const at = draftStartMs(league);
  const now = useNow(1000);
  const open = draftRoomOpen(league, now);
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const [lobby, setLobby] = useState(league.lobby || {});
  useEffect(() => { if (league.lobby) setLobby(league.lobby); }, [league.lobby]);
  // In the room: check in now and every 15 seconds, so everyone sees you're here.
  useEffect(() => {
    if (!room || !open || !myTeam) return undefined;
    const ping = () => axios.post(api(`/${league.id}/here`), {}).then((r) => setLobby(r.data.lobby || {})).catch(() => {});
    ping();
    const t = setInterval(() => { if (document.visibilityState === 'visible') ping(); }, 15000);
    return () => clearInterval(t);
  }, [room, open, myTeam, league.id]);
  // The moment the clock hits zero, fetch the league so the draft shows as soon as it starts.
  const due = !!at && now >= at;
  useEffect(() => { if (due && reload) reload(); }, [due, reload]);
  if (!at || league.draft.status !== 'setup') return null;
  const auto = league.settings.autoStart !== false;
  const here = (id) => lobby[id] && now - Date.parse(lobby[id]) < 45000;
  const count = league.teams.filter((t) => here(t.id)).length;
  return (
    <section className={`playoff-card draft-clock${open ? ' is-open' : ''}`}>
      <div className="draft-clock-top">
        <div>
          <h2>{open ? 'Draft room is open' : 'Draft'}</h2>
          <p className="playoff-muted">{whenText(at)}</p>
        </div>
        <strong className="draft-clock-left">{untilText(at - now)}</strong>
      </div>
      {!due && (
        <button type="button" className="playoff-link draft-clock-cal" onClick={() => addDraftToCalendar(league.id)}>Add to my calendar</button>
      )}
      <p className="playoff-muted">
        {open
          ? (auto ? 'The draft starts on its own at the set time.' : 'The organizer starts the draft.')
          : `The draft room opens 30 minutes early, at ${new Date(at - ROOM_OPEN_MS).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.${auto ? ' The draft starts on its own at the set time.' : ''}`}
      </p>
      {room && open && (
        <>
          <h3>{count} of {league.teams.length} here</h3>
          <ul className="draft-room">
            {league.teams.map((t) => (
              <li key={t.id} className={here(t.id) ? 'is-here' : ''}>
                <TeamAvatar id={t.id} name={t.name} size={26} />
                <span>{t.name}</span>
                <small>{here(t.id) ? 'Here' : t.ownerId ? 'Not yet' : 'Open team'}</small>
              </li>
            ))}
          </ul>
        </>
      )}
      {!room && open && go && <button type="button" className="playoff-primary" onClick={() => go('draft')}>Go to the draft room</button>}
      {room && open && league.isCommissioner && act && (
        <button type="button" className="playoff-primary" onClick={() => act('start', {}, 'The draft is on.')}>Start now</button>
      )}
    </section>
  );
}

// ---- Draft ---------------------------------------------------------------------

function useCountdown(league) {
  const [now, setNow] = useState(Date.now());
  const ticking = league.draft.status === 'live' && league.clockLeft != null;
  useEffect(() => {
    if (!ticking) return undefined;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [ticking]);
  if (league.clockLeft == null) return null;
  return Math.max(0, league.clockLeft - Math.floor((now - (league.loadedAt || now)) / 1000));
}

const pad2 = (n) => String(n).padStart(2, '0');
const mmss = (secs) => (secs >= 3600
  ? `${Math.floor(secs / 3600)}:${pad2(Math.floor((secs % 3600) / 60))}:${pad2(secs % 60)}`
  : `${Math.floor(secs / 60)}:${pad2(secs % 60)}`);

// Pick clock choices, from a fast live draft to a slow one that runs over a day.
/** "30 seconds", "1 minute 30 seconds", "2 hours". The same words everywhere, in the list and in sentences. */
export function pickTimeText(secs) {
  if (!secs) return 'no clock';
  return [[Math.floor(secs / 3600), 'hour'], [Math.floor((secs % 3600) / 60), 'minute'], [secs % 60, 'second']]
    .filter(([n]) => n).map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`).join(' ');
}
export const PICK_TIMES = [0, 30, 60, 90, 120, 180, 300, 600, 900, 1800, 3600, 7200, 14400, 28800, 43200, 86400]
  .map((n) => [n, n ? pickTimeText(n) : 'No clock']);

/** Seconds per pick for each round: the round's own time, or the league's. */
export function roundTimes(s) {
  return s.slots.map((_, i) => (typeof s.roundSeconds?.[i] === 'number' ? s.roundSeconds[i] : (s.pickSeconds || 0)));
}

/** The pick clock in a sentence: "2 hours per pick." or "Round 1: 2 hours per pick. Rounds 2-8: 5 minutes per pick." */
export function clockSummary(s) {
  const t = roundTimes(s);
  if (!t.some(Boolean)) return '';
  if (t.every((x) => x === t[0])) return `${pickTimeText(t[0])[0].toUpperCase()}${pickTimeText(t[0]).slice(1)} per pick.`;
  const runs = [];
  t.forEach((x, i) => { const r = runs[runs.length - 1]; if (r && r.secs === x) r.to = i + 1; else runs.push({ from: i + 1, to: i + 1, secs: x }); });
  return runs.map((r) => `${r.from === r.to ? `Round ${r.from}` : `Rounds ${r.from}-${r.to}`}: ${r.secs ? `${pickTimeText(r.secs)} per pick` : 'no clock'}.`).join(' ');
}

/** Round badge for a fantasy team: its picture (or initials) on its color. */
export function TeamAvatar({ id, name, size = 32, look: given }) {
  const found = useTeamLook(id);
  const look = given || found;
  const words = String(name || '?').replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean);
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
  const color = teamColor(id || name, look);
  return (
    <span className="team-avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.38, background: color, '--team-color': color }}>
      {look?.badge === 'drawn' && look.drawing?.url ? <img className="team-avatar-drawing" src={look.drawing.url} alt="" draggable="false" />
        : look?.badge && picSvg(look.badge) ? <TeamPic name={look.badge} size={Math.round(size * 0.86)} />
        : look?.badge && TEAM_BADGES[look.badge] ? <BadgeIcon name={look.badge} size={Math.round(size * 0.58)} /> : initials}
    </span>
  );
}

/** Pick clock as a shrinking ring (green, then amber, then red). */
function TimerRing({ left, total }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const frac = total ? Math.max(0, Math.min(1, left / total)) : 1;
  const tone = left <= 10 ? 'is-low' : frac < 0.34 ? 'is-mid' : '';
  return (
    <div className={`timer-ring ${tone}${left >= 3600 ? ' is-long' : ''}`} aria-live="polite" aria-label={`${mmss(left)} left`}>
      <svg viewBox="0 0 80 80" width="84" height="84" aria-hidden="true">
        <circle cx="40" cy="40" r={r} className="timer-ring-track" />
        <circle cx="40" cy="40" r={r} className="timer-ring-bar" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 40 40)" />
      </svg>
      <span>{mmss(left)}</span>
    </div>
  );
}

/** The next picks in the snake, like a draft ticker. */
function PickTicker({ league, teamName }) {
  const order = league.draft.order;
  const t = order.length;
  if (!t) return null;
  const start = league.draft.picks.length;
  const end = Math.min(league.totalPicks, start + 12);
  const items = [];
  for (let n = start; n < end; n++) {
    const round = Math.floor(n / t);
    const idx = n % t;
    const id = order[round % 2 === 0 ? idx : t - 1 - idx];
    items.push({ n, round: round + 1, id });
  }
  const recent = league.draft.picks.slice(-3).reverse();
  return (
    <section className="pick-ticker" aria-label="Upcoming picks" ref={(el) => {
      // Keep the team on the clock in view (finished picks sit to its left).
      const now = el && el.querySelector('.is-now');
      if (now && el.dataset.pick !== String(start)) { el.dataset.pick = String(start); el.scrollLeft = Math.max(0, now.offsetLeft - el.offsetLeft - 12); }
    }}>
      {recent.map((p, i) => (
        <div key={`done${start - 1 - i}`} className="ticker-item is-done">
          <small>{start - i}. {teamName(p.teamId)}</small>
          <strong><span className={`slot-dot pos-${(p.player.position || '').toLowerCase()}`} />{p.player.name}</strong>
        </div>
      )).reverse()}
      {items.map((x, i) => (
        <div key={x.n} className={`ticker-item${i === 0 ? ' is-now' : ''}${x.id === league.myTeamId ? ' is-mine' : ''}`}>
          <small>{i === 0 ? 'On the clock' : `R${x.round} · #${x.n + 1}`}</small>
          <strong><TeamAvatar id={x.id} name={teamName(x.id)} size={20} />{x.id === league.myTeamId ? 'You' : teamName(x.id)}</strong>
        </div>
      ))}
    </section>
  );
}

const StarIcon = ({ on }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1-4.5-4.2 6.1-.8z" fill={on ? '#ffd60a' : 'none'} stroke={on ? '#ffd60a' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" /></svg>
);

// Your draft queue: star players, put them in order. On your turn, Draft them from here; if your time runs out,
// the top one who still fits is picked for you.
function QueuePanel({ league, players, act, canPick, fits, pick, busy, adding }) {
  const queue = league.myQueue || [];
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const left = queue.map((id) => byId[id]).filter(Boolean);
  // Queued players whose team didn't make the playoffs (or who were drafted) stay saved but are skipped.
  const gone = queue.length - left.length;
  const save = (ids) => act('queue', { ids: [...ids, ...queue.filter((id) => !byId[id])] });
  const move = (i, d) => { const ids = left.map((p) => p.id); const j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; save(ids); };
  return (
    <section className="playoff-card playoff-pane-queue">
      <div className="playoff-head"><h2>Your queue</h2>{left.length > 0 && <span className="playoff-muted">{left.length} player{left.length === 1 ? '' : 's'}</span>}</div>
      <p className="playoff-muted">{roundTimes(league.settings).some(Boolean) ? 'If your time runs out, the top player here who fits is picked for you. Only you see this list.' : 'Line up who you want next. Only you see this list.'}</p>
      {adding}
      <ul className="playoff-players queue-list">
        {left.map((p, i) => (
          <li key={p.id}>
            <span className="pl-rank">{i + 1}</span>
            <span className={`playoff-pos pos-${p.position.toLowerCase()}`}>{p.position}</span>
            <span className="playoff-pname">{p.name} <small><TeamMark team={p.team} size={16} />{p.team}{p.injury && <span className="playoff-injury"> · {p.injury}</span>}</small></span>
            <span className="queue-tools">
              <button type="button" className="queue-move" aria-label={`Move ${p.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="queue-move" aria-label={`Move ${p.name} down`} disabled={i === left.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="queue-move" aria-label={`Take ${p.name} off your queue`} onClick={() => save(left.filter((x) => x.id !== p.id).map((x) => x.id))}>✕</button>
              {canPick && <button type="button" className={pickLabel(league, teamNameOf(league)).cls} disabled={busy || !fits(p)} onClick={() => pick({ playerId: p.id })}>{pickLabel(league, teamNameOf(league)).text}</button>}
            </span>
          </li>
        ))}
        {!left.length && <li className="playoff-muted">Tap the star next to a player to add them.</li>}
      </ul>
      {left.some((p) => p.ir) && <p className="playoff-muted">Players on injured reserve are still picked from your queue if your time runs out. Take them off if you don't want that.</p>}
      {gone > 0 && league.draft.status === 'setup' && <p className="playoff-muted">{gone} queued player{gone === 1 ? ' is' : 's are'} on a team out of the playoff race and will be skipped.</p>}
    </section>
  );
}

// Organizer swaps the player on a pick already made. Everything else in the draft stays put.
function FixPick({ league, n, players, act, teamName, close }) {
  const pick = league.draft.picks.find((p) => p.n === n);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  if (!pick) return null;
  // Every available player, best ranked first; search finds any position. The server moves a player who
  // doesn't fit this roster spot into another open spot on the same team.
  const list = players
    .filter((p) => matchesSearch(query, p.name, p.team, p.position))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, query ? 60 : 40);
  const swap = async (p) => {
    setBusy(true);
    if (await act('fix', { n, playerId: p.id }, `${teamName(pick.teamId)} now has ${p.name}.`)) close();
    setBusy(false);
  };
  return (
    <div className="fix-pick">
      <div className="playoff-head">
        <h3>Pick {n + 1}: {teamName(pick.teamId)} took {pick.player.name}</h3>
        <button type="button" className="playoff-link" onClick={close}>Cancel</button>
      </div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for the right player" aria-label="Search players" autoFocus />
      <ul className="playoff-players">
        {list.map((p) => (
          <li key={p.id}>
            <span className="pl-rank">{p.rank}</span>
            <span className={`playoff-pos pos-${p.position.toLowerCase()}`}>{p.position}</span>
            <span className="playoff-pname">{p.name} <small><TeamMark team={p.team} size={16} />{p.team}</small></span>
            <button type="button" disabled={busy} onClick={() => swap(p)}>Use</button>
          </li>
        ))}
        {!list.length && <li className="playoff-muted">No players match.</li>}
      </ul>
      {pick.fixedFrom && <p className="playoff-muted">Changed before from {pick.fixedFrom}.</p>}
    </div>
  );
}

// ---- Pick reactions, draft grades, walk-up GIFs ----------------------------------

const REACTIONS = [['fire', '🔥', 'Great pick'], ['laugh', '😂', 'Funny pick'], ['trash', '🗑️', 'Bad pick']];
const reactEmoji = Object.fromEntries(REACTIONS.map(([k, e]) => [k, e]));

/** 🔥 😂 🗑️ on one pick: tap to react, tap the same one again to take it back. */
function PickReactions({ league, pick, act }) {
  const c = league.reactions?.[pick.n] || {};
  const can = !!league.canReact && !league.guest && (!!league.myTeamId || league.isCommissioner);
  if (!league.canReact) return null;
  return (
    <div className="pick-react" role="group" aria-label={`React to ${pick.player.name}`}>
      {REACTIONS.map(([k, e, label]) => (
        <button key={k} type="button" className={c.mine === k ? 'is-on' : ''} aria-pressed={c.mine === k} disabled={!can}
          aria-label={`${label}${c[k] ? `, ${c[k]}` : ''}`} onClick={() => act('react', { n: pick.n, kind: c.mine === k ? null : k })}>
          <span aria-hidden="true">{e}</span>{c[k] ? <b>{c[k]}</b> : null}
        </button>
      ))}
    </div>
  );
}

/** Small counts on a draft board square. */
function ReactCount({ c }) {
  if (!c || !(c.fire || c.laugh || c.trash)) return null;
  return <span className="board-reacts">{REACTIONS.filter(([k]) => c[k]).map(([k, e]) => <span key={k}>{e}{c[k]}</span>)}</span>;
}

const gradeTone = (g) => (g.startsWith('A') ? 'is-a' : g.startsWith('D') || g === 'F' ? 'is-low' : '');

/** Every team's grade and roast (Draft results), or just yours with a link to the rest (Home). */
function SharePlayoffRoster({ league, grade, teamName }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const picks = league.draft.picks.filter((p) => p.teamId === league.myTeamId && p.player);
  if (!picks.length || !league.myTeamId || league.guest) return null;
  const share = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const blob = await drawRecapImage({
        brand: 'Fantasy Playoff Showdown',
        footer: 'hood-league.com/playoffs',
        kicker: 'Fantasy Playoff Showdown',
        title: teamName(league.myTeamId),
        subtitle: `Draft grade ${grade} · ${picks.length} picks`,
        lines: picks.map(({ n, player }) => ({
          left: `#${n + 1}  ${player.name}`,
          right: [player.position, player.team].filter(Boolean).join(' · '),
        })),
      });
      if (!blob) throw new Error('Image unavailable');
      const result = await shareImage(blob, 'playoff-roster.png', 'My Fantasy Playoff Showdown draft');
      if (result === 'downloaded') setMessage('Roster image download started.');
    } catch {
      setMessage('Could not create the image. Try again in your browser.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="playoff-row">
      <button type="button" onClick={share} disabled={busy}>{busy ? 'Preparing image…' : 'Share my draft card'}</button>
      <span className="playoff-muted" role="status">{message || 'Includes your team name, grade and picks.'}</span>
    </div>
  );
}

function DraftGrades({ league, teamName, go, mineOnly = false }) {
  const [closed, close] = usePromo(`roasts-${league.id}`);
  const grades = league.grades || [];
  const tease = !mineOnly && !closed && !league.pass && !league.guest && !!(league.myTeamId || league.isCommissioner) && grades.some((g) => g.tease);
  if (!grades.length) return null;
  const mine = grades.find((g) => g.teamId === league.myTeamId);
  const row = (g) => (
    <li key={g.teamId} className={g.teamId === league.myTeamId && !mineOnly ? 'is-me' : ''}>
      <TeamAvatar id={g.teamId} name={teamName(g.teamId)} size={34} />
      <span className="grade-text"><strong>{teamName(g.teamId)}</strong><span>{g.line}</span>{tease && g.tease && <RoastTease text={g.tease} />}</span>
      <span className={`grade-mark ${gradeTone(g.grade)}`}>{g.grade}</span>
    </li>
  );
  if (mineOnly) {
    const shown = mine ? [mine] : grades.slice(0, 3);
    return (
      <section className="playoff-card draft-grades">
        <h2>{mine ? 'Your draft grade' : 'Draft grades'}</h2>
        <ul className="grade-list">{shown.map(row)}</ul>
        {go && <button type="button" onClick={() => go('draft')}>See every grade</button>}
      </section>
    );
  }
  return (
    <section className="playoff-card draft-grades">
      <h2>Draft grades</h2>
      <p className="playoff-muted">Value for where each player went, how far their NFL teams should go, and a little off for auto-picks. Graded on a curve.</p>
      <ul className="grade-list">{grades.map(row)}</ul>
      {tease && <RoastTeaseEnd league={league} onClose={close} onPass={() => go('pass')} onTell={() => { chatStart = tellOrganizer(league); go('chat'); }} />}
      {mine && <SharePlayoffRoster league={league} grade={mine.grade} teamName={teamName} />}
      <DraftAwards league={league} teamName={teamName} />
    </section>
  );
}

/** Most trashed pick, plus the crowd's favorite and funniest, from everyone's reactions. */
function DraftAwards({ league, teamName }) {
  const a = league.awards || {};
  const list = [['trash', 'Most trashed pick'], ['fire', 'Crowd favorite'], ['laugh', 'Funniest pick']]
    .map(([k, title]) => ({ k, title, award: a[k], pick: a[k] && league.draft.picks.find((p) => p.n === a[k].n) }))
    .filter((x) => x.pick);
  if (!list.length) return null;
  return (
    <ul className="draft-awards">
      {list.map(({ k, title, award, pick }) => (
        <li key={k}>
          <span className="award-emoji" aria-hidden="true">{reactEmoji[k]}</span>
          <span><strong>{title}</strong><span className="playoff-muted">{pick.player.name} to {teamName(pick.teamId)}, pick {pick.n + 1}</span></span>
          <b>{award.count}</b>
        </li>
      ))}
    </ul>
  );
}

/** My team > Edit team: the GIF everyone sees while you're on the clock. */
function WalkupPicker({ league, team, act }) {
  const [picking, setPicking] = useState(false);
  if (!league.chatMedia?.gifs) return null;
  return (
    <>
      <h3 className="team-look-title">Walk-up GIF</h3>
      <p className="playoff-muted">Plays for the league while you're on the clock.</p>
      {team.walkup && !picking && <img className="walkup-preview" src={team.walkup.url} alt="Your walk-up GIF" width={team.walkup.w} height={team.walkup.h} />}
      {!picking && (
        <div className="playoff-row">
          <button type="button" onClick={() => setPicking(true)}>{team.walkup ? 'Change GIF' : 'Choose a GIF'}</button>
          {team.walkup && <button type="button" className="playoff-link" onClick={() => act('walkup', { teamId: team.id, gifId: null }, 'Walk-up GIF removed.')}>Remove</button>}
        </div>
      )}
      {picking && (
        <GifPicker leagueId={league.id} close={() => setPicking(false)}
          send={async (g) => { if (await act('walkup', { teamId: team.id, gifId: g.id }, 'Walk-up GIF saved.')) setPicking(false); }} />
      )}
    </>
  );
}

function DraftRoom({ league, act, teamName, reload, go }) {
  const snowing = useDraftLook(league);
  const [players, setPlayers] = useState([]);
  const [pos, setPos] = useState('ALL');
  const [query, setQuery] = useState('');
  const [nflTeam, setNflTeam] = useState('');
  const [sortBy, setSortBy] = useState('best');
  const [hurt, setHurt] = useState('');
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState({ name: '', position: 'QB', team: '' });
  const [rosterOf, setRosterOf] = useState(league.myTeamId || league.onClock || league.draft.order[0] || '');
  const [panel, setPanel] = useState(league.draft.status === 'live' ? 'players' : 'board');
  // The player list only exists while the draft runs: jump to it when the draft starts, off it when it ends.
  useEffect(() => { setPanel(league.draft.status === 'live' ? 'players' : 'board'); }, [league.draft.status]);
  const { draft, settings } = league;
  const pickCount = draft.picks.length;
  const left = useCountdown(league);

  // Refetch when any picked player changes (a pick, an undo, or the organizer fixing a pick), not just the count,
  // and keep only the newest answer so a slow older list can't bring back a drafted player or hide an open one.
  const pickedKey = draft.picks.map((p) => p.player.id).join(',');
  const teamsKey = settings.playoffTeams.map((t) => t.team).join(',');
  const playersSeq = React.useRef(0);
  useEffect(() => {
    // Before the field is set the server still lists every team alive in the race, so people can queue.
    const my = ++playersSeq.current;
    axios.get(api(`/${league.id}/players`)).then((r) => { if (my === playersSeq.current) setPlayers(r.data); }).catch(() => {});
  }, [league.id, pickedKey, draft.status, teamsKey, settings.playoffTeams.length]);

  // When the clock runs out, ask the server (it makes the auto-pick).
  useEffect(() => { if (left === 0) { const t = setTimeout(reload, 800); return () => clearTimeout(t); } return undefined; }, [left, reload]);

  const canPick = draft.status === 'live' && (league.isCommissioner || (league.onClock === league.myTeamId && !league.paused));
  const [fixing, setFixing] = useState(null);
  const needs = draft.status === 'live' ? openSlots(league, league.onClock) : [];
  const fits = (p) => needs.includes(p.position) || (['RB', 'WR', 'TE'].includes(p.position) && needs.includes('FLX'));
  const matching = useMemo(() => byTeam(players, nflTeam, sortBy)
    .filter((p) => pos === 'ALL' || p.position === pos)
    .filter((p) => matchesSearch(query, p.name, p.team)), [players, pos, query, nflTeam, sortBy]);
  // Players who fit an open spot of the team on the clock come first (late rounds: kickers and defenses),
  // unless the list is sorted by team.
  const shown = (needs.length && sortBy !== 'team' ? [...matching.filter(fits), ...matching.filter((p) => !fits(p))] : matching).slice(0, nflTeam ? 400 : 150);

  const pick = async (body) => {
    setBusy(true);
    // The pick number on screen: if the draft moved on (time ran out, the organizer picked), the server says so
    // instead of giving this player to whoever is up now.
    const ok = await act('pick', { ...body, n: draft.picks.length });
    if (!ok) reload();
    setBusy(false);
  };
  const queued = new Set(league.myQueue || []);
  // Only queued players still on the board count (drafted ones, or teams that missed the playoffs, are skipped).
  const queueCount = players.filter((p) => queued.has(p.id)).length;
  const star = (p) => league.myTeamId && (
    <button type="button" className={`queue-star${queued.has(p.id) ? ' is-on' : ''}`} aria-pressed={queued.has(p.id)} aria-label={queued.has(p.id) ? `Take ${p.name} off your queue` : `Add ${p.name} to your queue`}
      onClick={() => act('queue', { ids: queued.has(p.id) ? [...queued].filter((x) => x !== p.id) : [...queued, p.id] }, queued.has(p.id) ? '' : `${p.name} added to your queue.`)}>
      <StarIcon on={queued.has(p.id)} />
    </button>
  );
  const [setupQuery, setSetupQuery] = useState('');
  const setupMatches = setupQuery.trim().length >= 2
    ? players.filter((p) => matchesSearch(setupQuery, p.name, p.team)).slice(0, 8) : [];

  const order = draft.order;
  const rounds = settings.slots.length;
  const cell = (round, team) => draft.picks.find((p) => p.round === round && p.teamId === team);
  const last = draft.picks[draft.picks.length - 1];
  const myTurn = draft.status === 'live' && league.onClock === league.myTeamId;
  const walkup = draft.status === 'live' ? league.teams.find((t) => t.id === league.onClock)?.walkup : null;
  const effect = draft.status === 'live' ? league.teams.find((t) => t.id === league.onClock)?.effect : '';
  const [reactTo, setReactTo] = useState(null);
  const reactPick = reactTo != null ? draft.picks.find((p) => p.n === reactTo) : null;

  if (draft.status === 'setup') {
    return (
      <>
      {snowing && <div className="sdx-snowfall" aria-hidden="true" />}
      <DraftClock league={league} act={act} room reload={reload} />
      <section className="playoff-card">
        <h2>Draft hasn't started</h2>
        <p className="playoff-muted">{settings.draftAt && !settings.draftStartAt ? `Planned for ${settings.draftAt}. ` : ''}{rounds}-round snake draft, one player for each spot: {settings.slots.join(', ')}. Only players on NFL playoff teams.{clockSummary(settings) ? ` ${clockSummary(settings)} When time runs out, the top player in your queue who fits is picked for you (or the best player left).` : ''}</p>
        <div className="playoff-row">
          <button type="button" className="playoff-primary" onClick={() => go('mock')}>Practice with a mock draft</button>
          {league.myTeamId && league.chatMedia?.gifs && !league.teams.find((t) => t.id === league.myTeamId)?.walkup && <button type="button" onClick={() => go('myteam')}>Pick a walk-up GIF</button>}
        </div>
        {order.length > 0 && (draftOrderState(league).settled
          ? <><h3>Draft order</h3><ol className="playoff-order">{draftOrderState(league).order.map((t) => <li key={t.id}>{t.name}</li>)}</ol></>
          : <><h3>Draft order</h3><p className="playoff-muted">TBD. It's set by bowl game scores once every bowl game is played (highest score picks first). Home shows the order so far.</p></>)}
        <DraftChat league={league} act={act} />
      </section>
      {league.myTeamId && players.length > 0 && (
        <QueuePanel league={league} players={players} act={act} canPick={false} fits={() => false} pick={pick} busy={busy}
          adding={(
            <div className="queue-add">
              <input value={setupQuery} onChange={(e) => setSetupQuery(e.target.value)} placeholder="Find a player to queue" aria-label="Find a player to queue" />
              {setupMatches.length > 0 && (
                <ul className="playoff-players">
                  {setupMatches.map((p) => (
                    <li key={p.id}>
                      <span className="pl-rank">{p.rank}</span>
                      <span className={`playoff-pos pos-${p.position.toLowerCase()}`}>{p.position}</span>
                      <span className="playoff-pname">{p.name} <small><TeamMark team={p.team} size={16} />{p.team}{p.injury && <span className="playoff-injury"> · {p.injury}</span>}</small>{p.outside && <small className="playoff-muted queue-outside">Not in a playoff spot right now</small>}</span>
                      {star(p)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )} />
      )}
      </>
    );
  }

  return (
    <>
      {snowing && <div className="sdx-snowfall" aria-hidden="true" />}
      {draft.status === 'live' && (
        <section className={`playoff-card playoff-clock ${myTurn ? 'is-me' : ''}${walkup && !myTurn ? ' has-walkup' : ''}`}>
          {effect && !league.paused && <WalkupEffect key={`${league.onClock}-${pickCount}`} kind={effect} />}
          {walkup && !myTurn && <div className="walkup-wrap"><img key={`${league.onClock}-${pickCount}`} className="walkup-gif" src={walkup.url} alt={`${teamName(league.onClock)} walk-up GIF`} /></div>}
          <div className="playoff-clock-main">
            <TeamAvatar id={league.onClock} name={teamName(league.onClock)} size={52} />
            <div className="playoff-clock-text">
              <p className="playoff-clock-chips">
                <span>Round {Math.floor(pickCount / Math.max(1, order.length)) + 1}</span>
                <span>Pick {pickCount + 1} / {league.totalPicks}</span>
                {myTurn && <span className="is-hot">Your pick</span>}
              </p>
              <h2>{myTurn ? "You're on the clock" : `${teamName(league.onClock)} is on the clock`}</h2>
              <p className="playoff-clock-needs">
                {needs.map((n, i) => <span key={`${n}${i}`} className={`slot-badge pos-${n.toLowerCase()}`}>{n}</span>)}
              </p>
              {effect && !myTurn && !league.paused && league.myTeamId && !league.guest && <PackLabel effect={effect} go={go} />}
              {last && <p className="playoff-muted playoff-clock-last">Last pick: <strong>{last.player.name}</strong> to {teamName(last.teamId)}{last.auto ? ' (auto)' : ''}</p>}
              {last && <PickReactions league={league} pick={last} act={act} />}
            </div>
          </div>
          <div className="playoff-clock-side">
            {left != null && <TimerRing left={left} total={league.clockTotal ?? settings.pickSeconds} />}
            {league.paused && <span className="playoff-timer">Paused</span>}
            {league.isCommissioner && (
              <div className="playoff-row">
                {league.paused
                  ? <button type="button" onClick={() => act('pause', { resume: true }, 'Draft resumed.')}>Resume</button>
                  : <button type="button" onClick={() => act('pause', {}, 'Draft paused. Only you can pick until you resume.')}>Pause</button>}
                <button type="button" onClick={() => { if (window.confirm(`Auto-pick now for ${teamName(league.onClock)}? They get their top queued player who fits, or the best player left.`)) act('pick', { auto: true, n: pickCount }, `Auto-picked for ${teamName(league.onClock)}.`); }}>Auto-pick now</button>
                {pickCount > 0 && <button type="button" onClick={() => { if (window.confirm(`Undo pick ${pickCount}: ${last?.player.name} to ${teamName(last?.teamId)}?`)) act('undo', {}, `Pick ${pickCount} undone. ${last?.player.name} is back in the pool.`); }}>Undo</button>}
                <button type="button" className="playoff-link" onClick={() => go('setup/backups')}>Backups</button>
              </div>
            )}
          </div>
        </section>
      )}

      {draft.status === 'live' && <PickTicker league={league} teamName={teamName} />}

      {draft.status === 'done' && (
        <section className="playoff-card">
          <h2>Draft complete</h2>
          <p className="playoff-muted">All {draft.picks.length} picks are in.{showMoney() && league.settings.venmo ? ' Buy-ins go to the organizer under More, Buy-in.' : ''}</p>
          <button type="button" onClick={() => downloadDraft(league, inApp() || inPlayoffApp()).catch(() => {})}>⬇ Download the draft (Excel)</button>
          <p className="playoff-muted">Every pick in order, each team's players by round, and the draft board.</p>
        </section>
      )}
      {draft.status === 'done' && <DraftGrades league={league} teamName={teamName} go={go} />}

      <div className="playoff-segment-mobile rank-segmented" role="tablist" aria-label="Draft room">
        {[...(draft.status === 'live' ? [['players', 'Players']] : []), ...(draft.status === 'live' && league.myTeamId ? [['queue', `Queue${queueCount ? ` (${queueCount})` : ''}`]] : []), ['roster', 'Rosters'], ['board', 'Board'], ['chat', `Chat${(league.chat || []).length ? ` (${league.chat.length})` : ''}`]].map(([k, label]) => (
          <button key={k} type="button" className={panel === k ? 'active' : ''} onClick={() => setPanel(k)}>{label}</button>
        ))}
      </div>

      <div className={`playoff-draft-grid${draft.status === 'done' ? ' is-done' : ''}`} data-panel={panel}>
        {draft.status === 'live' && (
          <section className="playoff-card playoff-pane-players">
            <div className="playoff-head">
              <h2>Available</h2>
              {!canPick && !league.paused && <span className="playoff-muted">{league.myTeamId ? 'Draft buttons turn on when you are up.' : 'Join the league to pick.'}</span>}
              {canPick && league.isCommissioner && league.onClock !== league.myTeamId && <span className="proxy-note">You're picking for <strong>{teamName(league.onClock)}</strong>, not your own team.</span>}
              {league.paused && !league.isCommissioner && <span className="playoff-muted">The organizer paused the draft.</span>}
            </div>
            <div className="playoff-row playoff-filters">
              <div className="rank-segmented" role="tablist" aria-label="Position">
                {POSITIONS.map((p) => <button key={p} type="button" className={`pos-chip pos-${p.toLowerCase()}${pos === p ? ' active' : ''}`} onClick={() => setPos(p)}>{p}</button>)}
              </div>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search player or team" aria-label="Search players" />
            </div>
            <TeamFilters teams={teamsIn(players)} team={nflTeam} setTeam={setNflTeam} sort={sortBy} setSort={setSortBy} />
            <ul className="playoff-players">
              {shown.map((p) => [
                <li key={p.id} className={canPick && !fits(p) ? 'no-fit' : ''}>
                  <span className="pl-rank">{p.rank}</span>
                  <span className={`playoff-pos pos-${p.position.toLowerCase()}`}>{p.position}</span>
                  <span className="playoff-pname">{p.name} <small><TeamMark team={p.team} size={16} />{p.team}{p.bye ? ' · BYE wk 1' : ''}<InjuryTag p={p} open={hurt === p.id} onToggle={() => setHurt(hurt === p.id ? '' : p.id)} /></small></span>
                  <span className="pl-actions">
                    {star(p)}
                    <button type="button" className={canPick ? pickLabel(league, teamName).cls : ''} disabled={!canPick || busy || !fits(p)} onClick={() => pick({ playerId: p.id })}>{canPick ? pickLabel(league, teamName).text : 'Draft'}</button>
                  </span>
                </li>,
                hurt === p.id && <InjuryCard key={`${p.id}-injury`} p={p} />,
              ])}
              {!shown.length && <li className="playoff-muted">No players match.</li>}
            </ul>
            {league.isCommissioner && (
              <details className="playoff-sub">
                <summary>Player not on the list?</summary>
                <div className="playoff-row">
                  <input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="Name" aria-label="Player name" />
                  <select value={custom.position} onChange={(e) => setCustom({ ...custom, position: e.target.value })} aria-label="Position">
                    {POSITIONS.slice(1).map((p) => <option key={p}>{p}</option>)}
                  </select>
                  <select value={custom.team} onChange={(e) => setCustom({ ...custom, team: e.target.value })} aria-label="NFL team">
                    <option value="">Team</option>
                    {settings.playoffTeams.map((t) => <option key={t.team}>{t.team}</option>)}
                  </select>
                  <button type="button" disabled={!canPick || busy || !custom.name || !custom.team} onClick={async () => { await pick({ custom }); setCustom({ name: '', position: 'QB', team: '' }); }}>{pickLabel(league, teamName).text}</button>
                </div>
                <p className="playoff-muted">Type points for added players under More, All teams, Fix points by hand.</p>
              </details>
            )}
          </section>
        )}

        {draft.status === 'live' && league.myTeamId && <QueuePanel league={league} players={players} act={act} canPick={canPick && league.onClock === league.myTeamId} fits={fits} pick={pick} busy={busy} />}

        <section className="playoff-card playoff-pane-roster">
          <div className="playoff-head">
            <h2>Roster</h2>
            <select value={rosterOf} onChange={(e) => setRosterOf(e.target.value)} aria-label="Whose roster">
              {order.map((id) => <option key={id} value={id}>{teamName(id)}{id === league.myTeamId ? ' (you)' : ''}</option>)}
            </select>
          </div>
          {rosterOf && <RosterTable league={league} teamId={rosterOf} compact={draft.status === 'live'} />}
        </section>

        <section className="playoff-card playoff-pane-chat">
          <DraftChat league={league} act={act} />
        </section>

        <section className="playoff-card playoff-pane-board">
          <h2>Draft board</h2>
          <p className="playoff-muted">{league.isCommissioner ? 'Tap a pick to react to it, or to change the player if someone took the wrong one.' : 'Tap a pick to react to it.'}</p>
          {reactPick && fixing == null && (
            <div className="board-react">
              <p><strong>{reactPick.player.name}</strong> <span className="playoff-muted">to {teamName(reactPick.teamId)}, pick {reactPick.n + 1}</span></p>
              <PickReactions league={league} pick={reactPick} act={act} />
              <div className="playoff-row">
                {league.isCommissioner && <button type="button" onClick={() => { setFixing(reactPick.n); setReactTo(null); }}>Change player</button>}
                <button type="button" className="playoff-link" onClick={() => setReactTo(null)}>Done</button>
              </div>
            </div>
          )}
          {fixing != null && <FixPick league={league} n={fixing} players={players} act={act} teamName={teamName} close={() => setFixing(null)} />}
          <div className="playoff-board-wrap">
            <table className="playoff-board">
              <thead><tr><th>Rd</th>{order.map((id) => <th key={id} className={id === league.onClock ? 'on-clock' : ''}><TeamAvatar id={id} name={teamName(id)} size={22} />{teamName(id)}</th>)}</tr></thead>
              <tbody>
                {Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
                  <tr key={round}>
                    <td className="playoff-muted">{round}</td>
                    {order.map((id) => {
                      const p = cell(round, id);
                      return (
                        <td key={id} className={p ? `has-pick pos-${p.player.position.toLowerCase()}${league.eliminated.includes(p.player.team) ? ' is-out' : ''}` : ''}>
                          {p && <button type="button" className={`board-fix${reactTo === p.n ? ' is-picked' : ''}`} onClick={() => { setFixing(null); setReactTo(reactTo === p.n ? null : p.n); }} aria-label={`${p.player.name}: react${league.isCommissioner ? ' or change' : ''}`}><strong>{p.player.name}</strong><small>{p.player.position} · {p.player.team}{p.auto ? ' · auto' : ''}{p.fixedFrom ? ' · changed' : ''}</small><ReactCount c={league.reactions?.[p.n]} /></button>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

/** Shrinks a picked photo to a JPEG (longest side 1280 px) for the chat. Resolves { image, w, h }. */
function photoToJpeg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve({ image: c.toDataURL('image/jpeg', 0.82), w, h });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That photo could not be opened.')); };
    img.src = url;
  });
}

// GIF search (GIPHY, family-safe): trending first, then results as you type. Tap one to send it.
function GifPicker({ leagueId, send, close }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      axios.post(api(`/${leagueId}/chat/gifs`), { q: q.trim() })
        .then((r) => { if (live) { setList(r.data); setErr(''); } })
        .catch((e) => { if (live) setErr(errText(e)); });
    }, q ? 350 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q, leagueId]);
  return (
    <div className="gif-picker">
      <div className="gif-picker-head">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search GIFs" aria-label="Search GIFs" autoFocus />
        <button type="button" className="playoff-link" onClick={close}>Cancel</button>
      </div>
      {err && <p className="playoff-muted">{err}</p>}
      <div className="gif-grid">
        {(list || []).map((g) => (
          <button key={g.id} type="button" onClick={() => send(g)} aria-label={g.title || 'GIF'}>
            <img src={g.url} alt="" loading="lazy" width={g.w} height={g.h} />
          </button>
        ))}
      </div>
      {list && !list.length && <p className="playoff-muted">No GIFs found.</p>}
      <p className="gif-credit">Powered by GIPHY</p>
    </div>
  );
}

/** Same windows the server enforces (supabase/functions/_shared/chatEdits.ts). */
const CHAT_UNSEND_MS = 2 * 60_000;
const CHAT_EDIT_MS = 15 * 60_000;
const HIDDEN_KEY = 'playoff-chat-hidden';
const HIDDEN_KEY_ACCOUNT = 'playoff_chat_hidden';
const hiddenPeople = () => { try { return JSON.parse(window.localStorage.getItem(HIDDEN_KEY) || '[]'); } catch (e) { return []; } };

/** Draft chat. Tap a message to report it, hide that person's messages on this device, or delete your own (organizer: any). */
// Unread chat: the newest message time you've seen, per league, on this device.
const chatSeenKey = (id) => `playoff-chat-seen:${id}`;
function useChatUnread(league) {
  const { user } = useAuth() || {};
  const [seen, setSeen] = useState(() => localStorage.getItem(chatSeenKey(league.id)) || '');
  useEffect(() => {
    const on = () => setSeen(localStorage.getItem(chatSeenKey(league.id)) || '');
    window.addEventListener('playoff-chat-seen', on);
    return () => window.removeEventListener('playoff-chat-seen', on);
  }, [league.id]);
  return (league.chat || []).filter((c) => c.at > seen && (!user || c.userId !== user.userId)).length;
}
function markChatSeen(league) {
  const last = (league.chat || []).at(-1)?.at;
  if (!last || (localStorage.getItem(chatSeenKey(league.id)) || '') >= last) return;
  try { localStorage.setItem(chatSeenKey(league.id), last); } catch { /* ignore */ }
  window.dispatchEvent(new Event('playoff-chat-seen'));
}
function ChatDot({ league }) {
  const n = useChatUnread(league);
  return n ? <span className="tab-badge" aria-label={`${n} new`}>{n > 9 ? '9+' : n}</span> : null;
}
let chatStart = ''; // text waiting in the box when the chat opens ("Tell your organizer")
function DraftChat({ league, act }) {
  const { user } = useAuth() || {};
  const rootRef = React.useRef(null);
  // Seen once it's actually on screen (the Draft tab keeps it mounted but hidden on phones until Chat is picked).
  useEffect(() => { if (rootRef.current && rootRef.current.offsetParent !== null) markChatSeen(league); });
  const [text, setText] = useState(() => chatStart);
  useEffect(() => { chatStart = ''; }, []);
  const [open, setOpen] = useState(null);
  const [hidden, setHidden] = useState(hiddenPeople);
  // People you hid follow your account between the website and the app.
  useEffect(() => {
    let live = true;
    readAccountPref('playoff_chat_hidden').then((v) => {
      if (!live || !Array.isArray(v)) return;
      const merged = [...new Set([...hiddenPeople(), ...v])];
      try { window.localStorage.setItem(HIDDEN_KEY, JSON.stringify(merged)); } catch (e) { /* private mode */ }
      setHidden(merged);
    });
    return () => { live = false; };
  }, []);
  const listRef = React.useRef(null);
  const lines = (league.chat || []).filter((c) => !c.userId || !hidden.includes(c.userId));
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [lines.length]);
  // Editing one of your messages: its text goes in the box and Send saves it (15 minutes; unsend is 2 minutes).
  const [editing, setEditing] = useState(null);
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (editing) {
      if (await act('chat/edit', { messageId: editing.id, text: text.trim() })) { setEditing(null); setText(''); }
      return;
    }
    if (await act('chat', { text: text.trim() })) setText('');
  };
  const startEdit = (c) => {
    setOpen(null);
    setEditing(c);
    setText(c.text);
    requestAnimationFrame(() => { const el = inputRef.current; if (el) { el.focus(); el.setSelectionRange(c.text.length, c.text.length); } });
  };
  const cancelEdit = () => { setEditing(null); setText(''); };
  const media = league.chatMedia || {};
  const canPost = !league.guest && (!!league.myTeamId || league.isCommissioner);
  const [gifOpen, setGifOpen] = useState(false);
  const [sending, setSending] = useState('');
  const photoRef = React.useRef(null);
  const sendGif = async (g) => { setGifOpen(false); setSending('GIF'); await act('chat', { gifId: g.id, text: text.trim() }); setText(''); setSending(''); };
  const sendPhoto = async (file) => {
    if (!file) return;
    setSending('photo');
    try {
      const p = await photoToJpeg(file);
      if (await act('chat/photo', p, '')) setText('');
    } catch (e) { /* shown by act or ignored */ }
    setSending('');
    if (photoRef.current) photoRef.current.value = '';
  };
  const hide = (c) => {
    const next = [...new Set([...hidden, c.userId])];
    savePref(HIDDEN_KEY_ACCOUNT, next);
    try { window.localStorage.setItem(HIDDEN_KEY, JSON.stringify(next)); } catch (e) { /* private mode */ }
    setHidden(next);
    setOpen(null);
  };
  const mine = (c) => user?.userId && c.userId === user.userId;
  const age = (c) => Date.now() - Date.parse(c.at);
  const canUnsend = (c) => mine(c) && !c.unsent && age(c) <= CHAT_UNSEND_MS;
  const canEdit = (c) => mine(c) && !c.unsent && !c.gif && !c.photo && age(c) <= CHAT_EDIT_MS;
  // @mentions: typing @ opens a list of teams that narrows as you type; tapping one puts its name in.
  const inputRef = React.useRef(null);
  const [caret, setCaret] = useState(0);
  const before = text.slice(0, caret);
  const at = before.lastIndexOf('@');
  const query = at >= 0 && (at === 0 || /\s/.test(before[at - 1])) ? before.slice(at + 1) : null;
  // Teams (found by team or owner name), plus the organizer by name when they don't have a team.
  const bossHasTeam = league.teams.some((t) => t.ownerId && t.ownerId === league.commissionerId);
  const boss = !bossHasTeam && !league.isCommissioner && league.commissionerName && !league.commissionerName.includes('@')
    ? [{ id: `boss-${league.id}`, name: league.commissionerName, ownerName: 'Organizer' }] : [];
  const teams = [...league.teams.filter((t) => t.id !== league.myTeamId), ...boss];
  const matches = query != null && query.length <= 30 && !/\n/.test(query)
    ? teams.filter((t) => [t.name, t.ownerName].some((n) => n && n.toLowerCase().includes(query.toLowerCase()))).slice(0, 6) : [];
  const exact = matches.length === 1 && matches[0].name.toLowerCase() === (query || '').toLowerCase();
  const mention = (t) => {
    const next = `${text.slice(0, at)}@${t.name} ${text.slice(caret)}`;
    setText(next.slice(0, 300));
    const pos = at + t.name.length + 2;
    setCaret(pos);
    requestAnimationFrame(() => { const el = inputRef.current; if (el) { el.focus(); el.setSelectionRange(pos, pos); } });
  };
  const myName = league.teams.find((t) => t.id === league.myTeamId)?.name;
  const names = [...league.teams.map((t) => t.name), ...(league.commissionerName && !league.commissionerName.includes('@') ? [league.commissionerName] : [])].sort((a, b) => b.length - a.length);
  const withMentions = (str) => {
    const out = [];
    let rest = str;
    let k = 0;
    while (rest) {
      const i = rest.indexOf('@');
      if (i < 0) { out.push(rest); break; }
      const after = rest.slice(i + 1).toLowerCase();
      const hit = names.find((n) => after.startsWith(n.toLowerCase()));
      if (!hit) { out.push(rest.slice(0, i + 1)); rest = rest.slice(i + 1); continue; }
      out.push(rest.slice(0, i));
      out.push(<b key={k++} className={`chat-mention${hit === myName ? ' is-me' : ''}`}>@{rest.slice(i + 1, i + 1 + hit.length)}</b>);
      rest = rest.slice(i + 1 + hit.length);
    }
    return out;
  };
  return (
    <div className="playoff-chat" ref={rootRef}>
      <h2>Chat</h2>
      <ul ref={listRef} className="playoff-chat-list">
        {lines.map((c) => (
          <li key={c.id} className={editing?.id === c.id ? 'is-editing' : undefined}>
            <button type="button" className="playoff-chat-line" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
              <strong>{c.name}</strong> {c.unsent ? <span className="chat-unsent">Message unsent</span> : <span>{withMentions(c.text)}</span>}
              {c.gif && <img className="chat-media" src={c.gif.url} alt={c.gif.title || 'GIF'} width={c.gif.w} height={c.gif.h} loading="lazy" />}
              {c.photo && <img className="chat-media" src={c.photo.url} alt={`From ${c.name}`} width={c.photo.w} height={c.photo.h} loading="lazy" />} <small>{new Date(c.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}{c.editedAt && !c.unsent ? ' · Edited' : ''}</small>
            </button>
            {open === c.id && (
              <span className="playoff-chat-actions">
                {canEdit(c) && <button type="button" onClick={() => startEdit(c)}>Edit</button>}
                {canUnsend(c) && <button type="button" onClick={() => { setOpen(null); if (editing?.id === c.id) cancelEdit(); act('chat/unsend', { messageId: c.id }); }}>Unsend</button>}
                {league.isCommissioner && !c.unsent && <button type="button" onClick={() => { setOpen(null); act('chat/delete', { messageId: c.id }, 'Message deleted'); }}>Delete</button>}
                {!mine(c) && !c.unsent && <button type="button" onClick={() => { setOpen(null); act('chat/report', { messageId: c.id }, 'Reported. The message is gone and we\'ll review it.'); }}>Report</button>}
                {!mine(c) && c.userId && <button type="button" onClick={() => hide(c)}>Hide {c.name}</button>}
                {mine(c) && !league.isCommissioner && !canEdit(c) && !canUnsend(c) && <span className="playoff-muted">Messages can be edited for 15 minutes and unsent for 2.</span>}
              </span>
            )}
          </li>
        ))}
        {!lines.length && <li className="playoff-muted">No messages yet. Talk some trash.</li>}
      </ul>
      {hidden.length > 0 && (
        <button type="button" className="playoff-link playoff-chat-unhide" onClick={() => { try { window.localStorage.removeItem(HIDDEN_KEY); } catch (e) { /* private mode */ } savePref(HIDDEN_KEY_ACCOUNT, []); setHidden([]); }}>
          Show hidden people ({hidden.length})
        </button>
      )}
      {matches.length > 0 && !exact && (
        <ul className="chat-mention-list" role="listbox" aria-label="Mention a team">
          {matches.map((t) => (
            <li key={t.id}>
              <button type="button" role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => mention(t)}>
                <TeamAvatar id={t.id} name={t.name} size={26} /><span><strong>{t.name}</strong>{t.ownerName ? <small>{t.ownerName}</small> : null}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {gifOpen && <GifPicker leagueId={league.id} send={sendGif} close={() => setGifOpen(false)} />}
      {sending && <p className="playoff-muted">Sending {sending}...</p>}
      {editing && (
        <div className="chat-editing">
          <span>Editing message</span>
          <button type="button" className="playoff-link" onClick={cancelEdit}>Cancel</button>
        </div>
      )}
      <form className="playoff-row chat-form" onSubmit={send}>
        {canPost && !editing && media.gifs && <button type="button" className="chat-tool" onClick={() => setGifOpen(!gifOpen)} aria-label="Send a GIF">GIF</button>}
        {canPost && !editing && media.photos && (
          <>
            <button type="button" className="chat-tool" onClick={() => photoRef.current && photoRef.current.click()} aria-label="Send a photo">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-5 4 4 3-3 4 4" /></svg>
            </button>
            <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => sendPhoto(e.target.files && e.target.files[0])} />
          </>
        )}
        <input ref={inputRef} value={text} onChange={(e) => { setText(e.target.value); setCaret(e.target.selectionStart ?? e.target.value.length); }}
          onSelect={(e) => setCaret(e.target.selectionStart ?? 0)} maxLength={300} placeholder="Message, @ to mention" aria-label="Chat message" />
        <button type="submit" disabled={!text.trim()}>{editing ? 'Save' : 'Send'}</button>
      </form>
    </div>
  );
}

function openSlots(league, teamId) {
  const left = [...league.settings.slots];
  league.draft.picks.filter((p) => p.teamId === teamId).forEach((p) => { const i = left.indexOf(p.slot); if (i >= 0) left.splice(i, 1); });
  return left;
}

const playerPts = (league, id, r) => {
  const manual = league.manualPoints[id]?.[r];
  if (typeof manual === 'number') return manual;
  const auto = league.points[id]?.[r];
  return typeof auto === 'number' ? auto : null;
};

/** One team's roster spot by spot, with points per playoff round (organizer can type fixes). */
function RosterTable({ league, teamId, compact = false, editing = false, act, showTotal = !compact }) {
  const picks = league.draft.picks.filter((p) => p.teamId === teamId);
  return (
    <table className="playoff-roster-table">
      <thead><tr><th>Spot</th><th>Player</th>{!compact && ROUNDS.map((r) => <th key={r} className="num">{r}</th>)}{showTotal && <th className="num">Tot</th>}</tr></thead>
      <tbody>
        {league.settings.slots.map((slot, i) => {
          const sameBefore = league.settings.slots.slice(0, i).filter((s) => s === slot).length;
          const p = picks.filter((x) => x.slot === slot)[sameBefore];
          const out = p && league.eliminated.includes(p.player.team);
          const total = p ? Math.round(ROUNDS.reduce((sum, r) => sum + (playerPts(league, p.player.id, r) || 0), 0) * 100) / 100 : null;
          return (
            <tr key={i} className={out ? 'is-out' : ''}>
              <td className="playoff-slot"><span className={`slot-badge pos-${slot.toLowerCase()}`}>{slot}</span></td>
              <td>{p ? <>{p.player.name} <small>{p.player.position} · <TeamMark team={p.player.team} size={16} />{p.player.team}</small>{out && <span className="elim-badge" title={`${p.player.team} is out of the playoffs. Points so far still count.`}>Out</span>}</> : <span className="slot-empty">Empty</span>}</td>
              {!compact && ROUNDS.map((r) => (
                <td key={r} className="num">
                  {p && editing ? (
                    <input className="playoff-pts-input" type="number" step="0.1" defaultValue={league.manualPoints[p.player.id]?.[r] ?? ''} placeholder={String(league.points[p.player.id]?.[r] ?? '')}
                      aria-label={`${p.player.name} ${ROUND_NAMES[r]} points`}
                      onBlur={(e) => act('points', { playerId: p.player.id, round: r, points: e.target.value === '' ? null : Number(e.target.value) })} />
                  ) : (p && playerPts(league, p.player.id, r) != null ? playerPts(league, p.player.id, r) : '–')}
                </td>
              ))}
              {showTotal && <td className="num"><strong>{p ? total : ''}</strong></td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ---- My team ---------------------------------------------------------------------

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="#fff">
      <path d="M15.6 3.6a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L9 19.8 3.5 21 4.7 15.5z" />
    </svg>
  );
}

/** "Report picture" on another team's drawing: it comes off the team for everyone and is kept for review. */
function ReportPicture({ league, team, act }) {
  if (!team?.drawing || team.badge !== 'drawn' || team.id === league.myTeamId || (!league.myTeamId && !league.isCommissioner)) return null;
  return <button type="button" className="playoff-link report-picture" onClick={() => act('drawing/report', { teamId: team.id }, 'Reported. The picture is gone and we\'ll review it.')}>Report picture</button>;
}

// Edit team, all in one place: name, badge color and picture. Shows everywhere the team does.
function EditTeam({ league, team, act }) {
  const [open, setOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const canDraw = !!league.chatMedia?.photos;
  const [name, setName] = useState(team.name);
  useEffect(() => { setName(team.name); }, [team.name]);
  const color = teamColor(team.id, team);
  const save = (body) => act('look', { teamId: team.id, ...body });
  const saveName = async (e) => {
    e.preventDefault();
    const n = name.trim();
    if (n && n !== team.name) await act('rename', { teamId: team.id, name: n }, 'Team renamed.');
  };
  const choice = (key, label, art) => (
    <button key={key || 'initials'} type="button" role="radio" aria-checked={(team.badge || '') === key} className={(team.badge || '') === key ? 'active' : ''} onClick={() => save({ badge: key })}>
      {art}<small>{label}</small>
    </button>
  );
  const disc = (inner) => <span className="team-avatar" style={{ width: 44, height: 44, background: color, '--team-color': color }}>{inner}</span>;
  return (
    <section className="playoff-card team-look">
      <button type="button" className="team-look-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <TeamAvatar id={team.id} name={team.name} size={48} />
        <span><strong>Edit team</strong><small>{league.chatMedia?.gifs ? 'Name, color, picture and walk-up GIF' : 'Name, color and picture'}</small></span>
        <span className="team-look-chevron" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <>
          <form className="team-look-name" onSubmit={saveName}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Team name" />
            <button type="submit" className="playoff-primary" disabled={!name.trim() || name.trim() === team.name}>Save name</button>
          </form>
          <h3 className="team-look-title">Color</h3>
          <div className="team-look-colors" role="radiogroup" aria-label="Team color">
            {TEAM_COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={c} className={c === color ? 'active' : ''} style={{ background: c }} onClick={() => save({ color: c })} />
            ))}
          </div>
          <h3 className="team-look-title">Picture</h3>
          <div className="team-look-badges" role="radiogroup" aria-label="Team picture">
            {canDraw && (
              <button type="button" className="team-look-draw" onClick={() => setDrawing(true)}>
                {disc(<PencilIcon />)}<small>{team.drawing ? 'Draw new' : 'Draw'}</small>
              </button>
            )}
            {team.drawing && choice('drawn', 'Drawing', disc(<img className="team-avatar-drawing" src={team.drawing.url} alt="" draggable="false" />))}
            {choice('', 'Initials', <TeamAvatar id={team.id} name={team.name} size={44} look={{ color }} />)}
            {Object.entries(TEAM_PICS).map(([key, p]) => choice(key, p.label, disc(<TeamPic name={key} size={38} />)))}
            {Object.entries(TEAM_BADGES).map(([key, b]) => choice(key, b.label, disc(<BadgeIcon name={key} size={25} />)))}
          </div>
          <WalkupPicker league={league} team={team} act={act} />
        </>
      )}
      {drawing && (
        <TeamDrawPad
          base={color}
          close={() => setDrawing(false)}
          save={(image) => act('drawing', { teamId: team.id, image }, 'Team picture saved.')}
        />
      )}
    </section>
  );
}

function MyTeam({ league, act, teamName, go, packOpen = '' }) {
  const s = league.settings;
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const [vs, setVs] = useState('');
  if (!myTeam) {
    const canClaim = league.draft.status === 'setup' || league.teams.some((t) => !t.ownerId);
    return canClaim ? <ClaimTeam league={league} act={act} /> : <section className="playoff-card"><p className="playoff-muted">You don't have a team in this league.</p></section>;
  }
  const row = league.standings.find((r) => r.teamId === myTeam.id);
  const leader = league.standings[0];
  const orderNow = draftOrderState(league);
  const spot = orderNow.settled ? orderNow.order.findIndex((t) => t.id === myTeam.id) : -1;
  const wins = Object.entries(league.challenges || {}).filter(([, v]) => (v.winners || []).includes(myTeam.id)).map(([key]) => s.challenges.find((c) => c.key === key)?.title || key);
  const others = league.teams.filter((t) => t.id !== myTeam.id);
  const hasPicks = league.draft.picks.some((p) => p.teamId === myTeam.id);
  return (
    <>
      <EditTeam league={league} team={myTeam} act={act} />
      <TeamPacks open={packOpen} team={myTeam} save={(body) => act('look', { teamId: myTeam.id, ...body })} />
      <section className="playoff-card playoff-myteam">
        <div className="playoff-head">
          <div>
            <h2>{myTeam.name}</h2>
            <p className="playoff-muted">{myTeam.ownerName || ''}{myTeam.bowl ? ` · Bowl: ${myTeam.bowl}${myTeam.bowlPoints != null ? ` (${myTeam.bowlPoints} pts)` : ''}` : ''}</p>
          </div>
          {row && hasPicks && <span className="playoff-place">{ordinal(row.place)} of {league.standings.length}</span>}
        </div>
        {league.draft.status === 'setup' ? (
          <div className="playoff-stats">
            <div><strong>{spot >= 0 ? ordinal(spot + 1) : 'TBD'}</strong><span>{spot >= 0 ? 'draft pick' : 'draft pick, set by bowl scores'}</span></div>
            <div><strong>{s.slots.length}</strong><span>rounds</span></div>
            <div><strong>{league.teams.length}</strong><span>teams</span></div>
          </div>
        ) : row && (
          <div className="playoff-stats">
            <div><strong>{row.total}</strong><span>points</span></div>
            <div><strong>{row.total >= leader.total ? (league.standings.filter((r) => r.total === row.total).length > 1 ? 'Tied' : '1st') : Math.round((leader.total - row.total) * 10) / 10}</strong><span>{row.total >= leader.total ? 'for first' : 'behind 1st'}</span></div>
            <div><strong>{row.alive}/{s.slots.length}</strong><span>players alive</span></div>
          </div>
        )}
        {hasPicks ? <RosterTable league={league} teamId={myTeam.id} /> : (
          <div className="playoff-row">
            <p className="playoff-muted">Your players show up here after the draft.</p>
            <button type="button" onClick={() => go('mock')}>Try a mock draft</button>
          </div>
        )}
        {wins.length > 0 && <p className="playoff-won">🏅 Won: {wins.join(' · ')}</p>}
      </section>
      {hasPicks && others.length > 0 && (
        <section className="playoff-card">
          <div className="playoff-head">
            <h2>Compare</h2>
            <select value={vs} onChange={(e) => setVs(e.target.value)} aria-label="Compare with">
              <option value="">Pick a team</option>
              {others.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          {vs ? (
            <div className="playoff-compare">
              {[myTeam.id, vs].map((id) => {
                const r = league.standings.find((x) => x.teamId === id);
                return (
                  <div key={id}>
                    <h3>{teamName(id)} <small className="playoff-muted">{r ? `${r.total} pts · ${ordinal(r.place)}` : ''}</small></h3>
                    <RosterTable league={league} teamId={id} compact showTotal />
                  </div>
                );
              })}
            </div>
          ) : <p className="playoff-muted">See your players next to anyone else's.</p>}
        </section>
      )}
      <LeaveLeague league={league} team={myTeam} act={act} />
    </>
  );
}

// A member leaves the league. Before the draft their team is deleted; after it starts the team and its picks stay, without an owner.
function LeaveLeague({ league, team, act }) {
  const navigate = useNavigate();
  const started = league.draft.status !== 'setup';
  const leave = async () => {
    const msg = started
      ? `Leave ${league.name}? ${team.name} and its players stay in the league so the draft board and scores still work, but it won't be yours any more. The organizer can pick for it or hand it to someone else.`
      : `Leave ${league.name}? ${team.name} is deleted and its bowl game goes back in the pool. You can join again with the link before the draft.`;
    if (!window.confirm(msg)) return;
    if (await act('leave', {}, 'You left the league.')) navigate('/playoffs');
  };
  return (
    <p className="leave-league"><button type="button" className="playoff-link" onClick={leave}>Leave league</button></p>
  );
}

// A challenge's winner(s) with the player or defense behind it and the points, plus the runner-up.
function hitsFor(league, key, winners) {
  const entry = league.challenges[key];
  const tip = league.suggestions?.[key];
  if (entry?.hits && sameSet(entry.winners, winners)) return { hits: entry.hits, runnerUp: entry.runnerUp };
  if (tip && sameSet(tip.teamIds, winners)) return { hits: tip.hits || [], runnerUp: tip.runnerUp };
  return { hits: [], runnerUp: null };
}

function ChallengeResult({ league, teamName, winners, hits, runnerUp, leading = false }) {
  const lines = winners.map((w) => ({ w, labels: hits.filter((h) => h.teamId === w).map((h) => h.label) }));
  const runner = runnerUp?.teamIds?.length ? runnerUp.teamIds.map((w) => ({ w, labels: runnerUp.hits.filter((h) => h.teamId === w).map((h) => h.label) })) : [];
  return (
    <div className="challenge-result">
      {lines.map(({ w, labels }) => (
        <p key={w} className="challenge-line is-win">
          <span className="challenge-medal" aria-hidden="true">{leading ? '📈' : '🏆'}</span>
          <TeamAvatar id={w} name={teamName(w)} size={22} />
          <span><strong>{teamName(w)}</strong>{labels.length > 0 && <small>{labels.join(', ')}</small>}</span>
        </p>
      ))}
      {runner.map(({ w, labels }) => (
        <p key={`r${w}`} className="challenge-line is-runner">
          <span className="challenge-medal" aria-hidden="true">🥈</span>
          <TeamAvatar id={w} name={teamName(w)} size={22} />
          <span><span><strong>{teamName(w)}</strong> <em>runner-up</em></span>{labels.length > 0 && <small>{labels.join(', ')}</small>}</span>
        </p>
      ))}
    </div>
  );
}

// ---- Teams (every roster) -----------------------------------------------------

// Pencil button that turns the team name into a box; the owner (or organizer) saves a new name.
function RenameTeam({ league, team, act }) {
  const [name, setName] = useState(null);
  if (team.id !== league.myTeamId && !league.isCommissioner) return null;
  if (name == null) return <button type="button" className="team-rename" onClick={() => setName(team.name)} aria-label={`Rename ${team.name}`} title="Rename team">✎</button>;
  const save = async (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || n === team.name) { setName(null); return; }
    if (await act('rename', { teamId: team.id, name: n }, 'Team renamed.')) setName(null);
  };
  return (
    <form className="team-rename-form" onSubmit={save}>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus aria-label="Team name" />
      <button type="submit" className="playoff-primary">Save</button>
      <button type="button" className="playoff-link" onClick={() => setName(null)}>Cancel</button>
    </form>
  );
}

// Before the draft: every team as a row (pick spot, name, owner, bowl game).
function TeamList({ league, act }) {
  const order = league.draft.order.length ? league.draft.order : league.teams.map((t) => t.id);
  const teams = [...league.teams].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return (
    <section className="playoff-card">
      <div className="playoff-head">
        <h2>Teams</h2>
        <span className="playoff-muted">{league.teams.length} so far</span>
      </div>
      {!teams.length && <p className="playoff-muted">No teams yet. Share the league link so people can join.</p>}
      <ul className="team-list">
        {teams.map((t, i) => (
          <li key={t.id} className={t.id === league.myTeamId ? 'mine' : ''}>
            <span className="team-list-spot" title="Draft spot">{i + 1}</span>
            <TeamAvatar id={t.id} name={t.name} size={36} />
            <span className="team-list-name">
              <strong>{t.name}{t.id === league.myTeamId && <span className="team-list-you">You</span>}</strong>
              <small>{t.ownerName || 'Not claimed yet'}{t.bowl ? ` · ${t.bowl}` : ''}</small>
            </span>
            <ReportPicture league={league} team={t} act={act} />
            {t.id === league.myTeamId && <RenameTeam league={league} team={t} act={act} />}
          </li>
        ))}
      </ul>
      <p className="playoff-muted">Rosters fill in here during the draft. Tap ✎ to rename your team.</p>
    </section>
  );
}

function Rosters({ league, act }) {
  const [editing, setEditing] = useState(false);
  const order = [...league.standings.map((s) => s.teamId)];
  return (
    <>
      {league.isCommissioner && league.draft.picks.length > 0 && (
        <div className="playoff-row playoff-right">
          <button type="button" onClick={() => setEditing(!editing)}>{editing ? 'Done fixing points' : 'Fix points by hand'}</button>
        </div>
      )}
      {!league.draft.picks.length && <TeamList league={league} act={act} />}
      <div className="playoff-rosters">
        {league.draft.picks.length > 0 && order.map((teamId) => {
          const team = league.teams.find((t) => t.id === teamId);
          if (!team) return null;
          const row = league.standings.find((s) => s.teamId === teamId);
          return (
            <section key={teamId} className={`playoff-card playoff-roster ${teamId === league.myTeamId ? 'mine' : ''}`}>
              <div className="playoff-head">
                <h3>{row?.place}. {team.name}{teamId === league.myTeamId && <RenameTeam league={league} team={team} act={act} />}</h3>
                <strong>{row?.total ?? 0} pts</strong>
              </div>
              <p className="playoff-muted">{team.ownerName ? team.ownerName : 'Not claimed yet'}{team.bowl ? ` · ${team.bowl}` : ''} · {row?.alive}/{league.settings.slots.length} alive <ReportPicture league={league} team={team} act={act} /></p>
              <RosterTable league={league} teamId={teamId} editing={editing} act={act} />
            </section>
          );
        })}
      </div>
      {editing && <p className="playoff-muted">A number you type wins over the automatic one. Clear the box to go back to automatic.</p>}
    </>
  );
}

// ---- Super Bowl guess (Home, My team and Weekly challenges) ------------------------

const kickoffText = (iso) => new Date(iso).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function SbGuess({ league, act, compact = false }) {
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const p = myTeam?.prediction;
  const [guess, setGuess] = useState({ winner: p?.winner || '', winnerScore: p?.winnerScore ?? '', loserScore: p?.loserScore ?? '' });
  const [editing, setEditing] = useState(!p);
  const playoffTeams = league.settings.playoffTeams.map((t) => t.team).filter((t) => !league.eliminated.includes(t));
  const locked = !!league.finalScore || (!!league.sbKickoff && Date.parse(league.sbKickoff) <= Date.now());
  const guessed = league.teams.filter((t) => t.prediction).length;
  if (!myTeam || !league.settings.playoffTeams.length) return null;
  const save = async (e) => {
    e.preventDefault();
    if (await act('prediction', { teamId: myTeam.id, winner: guess.winner, winnerScore: Number(guess.winnerScore), loserScore: Number(guess.loserScore) }, compact ? 'Super Bowl guess saved. Change it any time in Weekly challenges.' : 'Super Bowl guess saved.')) setEditing(false);
  };
  return (
    <section className={`playoff-card sb-guess${compact ? ' is-compact' : ''}`}>
      <div className="playoff-head">
        <h2>🏈 Your Super Bowl guess</h2>
        <span className="playoff-muted">{guessed} of {league.teams.length} in</span>
      </div>
      <p className="playoff-muted">Pick the winner and the final score. Closest guess (right winner, then closest total) wins the Super Bowl challenge. {locked ? 'Guesses are locked.' : league.sbKickoff ? `Locks at kickoff, ${kickoffText(league.sbKickoff)}.` : 'You can change it any time until Super Bowl kickoff.'}</p>
      {p && !editing && (
        <div className="sb-guess-mine">
          <span className="sb-guess-score"><strong>{p.winner}</strong> {p.winnerScore} – {p.loserScore}</span>
          {!locked && <button type="button" onClick={() => setEditing(true)}>Change</button>}
        </div>
      )}
      {!p && locked && <p>You didn't get a guess in.</p>}
      {editing && !locked && (
        <form className="sb-guess-form" onSubmit={save}>
          <select value={guess.winner} onChange={(e) => setGuess({ ...guess, winner: e.target.value })} aria-label="Super Bowl winner">
            <option value="">Winner</option>
            {playoffTeams.map((t) => <option key={t}>{t}</option>)}
          </select>
          <input type="number" inputMode="numeric" min="0" value={guess.winnerScore} onChange={(e) => setGuess({ ...guess, winnerScore: e.target.value })} placeholder="Their score" aria-label="Winner score" />
          <span aria-hidden="true">–</span>
          <input type="number" inputMode="numeric" min="0" value={guess.loserScore} onChange={(e) => setGuess({ ...guess, loserScore: e.target.value })} placeholder="Other team" aria-label="Loser score" />
          <button type="submit" className="playoff-primary" disabled={!guess.winner || guess.winnerScore === '' || guess.loserScore === ''}>Save guess</button>
        </form>
      )}
    </section>
  );
}

// ---- Challenges ----------------------------------------------------------------

const AUTO_CHALLENGES = ['wc-def', 'wc-elim', 'div-td', 'div-yds', 'conf-pts', 'conf-low', 'sb-guess', 'sb-late'];

function Challenges({ league, act, teamName, go }) {
  const s = league.settings;
  return (
    <>
      <p className="playoff-muted playoff-page-note">
        Winners fill in on their own from the stats once each round's games are over.
        {league.isCommissioner && <> To pick or change a winner, or enter the Super Bowl final, go to <button type="button" className="playoff-link" onClick={() => go('setup/results')}>Setup › Results</button>.</>}
      </p>
      {ROUNDS.map((round) => {
        const list = s.challenges.filter((c) => c.round === round);
        if (!list.length) return null;
        return (
          <section key={round} className="playoff-card">
            <h2>{ROUND_NAMES[round]}</h2>
            {list.map((c) => {
              const winners = league.challenges[c.key]?.winners || [];
              const tip = league.suggestions[c.key];
              return (
                <div key={c.key} className="playoff-challenge">
                  <div className="playoff-head">
                    <strong>{c.title}</strong>
                    {showMoney() && <span className="playoff-chip">{money(s.challengePrize)}{winners.length > 1 ? ' split' : ''}</span>}
                  </div>
                  {winners.length ? (
                    <ChallengeResult league={league} teamName={teamName} winners={winners} {...hitsFor(league, c.key, winners)} />
                  ) : tip ? (
                    <>
                      <ChallengeResult league={league} teamName={teamName} winners={tip.teamIds} hits={tip.hits || []} runnerUp={tip.runnerUp} leading />
                      <p className="playoff-muted">Leading now. Becomes the winner when the round's games are over.</p>
                    </>
                  ) : (
                    <p className="playoff-muted">{AUTO_CHALLENGES.includes(c.key) ? 'Not played yet.' : 'No winner yet. The organizer picks this one.'}</p>
                  )}
                  {tip && winners.length > 0 && !sameSet(tip.teamIds, winners) && <p className="playoff-muted">From the stats: {tip.teamIds.map(teamName).join(' and ')} ({tip.why})</p>}
                </div>
              );
            })}
          </section>
        );
      })}

      <SbGuess league={league} act={act} />
      <section className="playoff-card">
        <h2>Everyone's Super Bowl guesses</h2>
        <ul className="playoff-plain">
          {league.teams.filter((t) => t.prediction).map((t) => (
            <li key={t.id}>{t.name}: {t.prediction.winner} {t.prediction.winnerScore}-{t.prediction.loserScore}</li>
          ))}
          {!league.teams.some((t) => t.prediction) && <li className="playoff-muted">No guesses yet.</li>}
        </ul>
        {league.finalScore && <p><strong>Final: {league.finalScore.winner} won {league.finalScore.winnerScore}-{league.finalScore.loserScore}</strong></p>}
      </section>
    </>
  );
}

/** Organizer, Setup > Results: knocked-out NFL teams, challenge winners and the Super Bowl final. */
function SetupResults({ league, act, teamName }) {
  const s = league.settings;
  const [final, setFinal] = useState({ winner: league.finalScore?.winner || '', winnerScore: league.finalScore?.winnerScore ?? '', loserScore: league.finalScore?.loserScore ?? '' });
  const playoffTeams = s.playoffTeams.map((t) => t.team);
  const setWinners = (key, winners) => act('challenge', { key, winners }, 'Winner saved.');
  return (
    <>
      <section className="playoff-card">
        <h2>Knocked out</h2>
        {playoffTeams.length ? <Eliminated league={league} act={act} /> : <p className="playoff-muted">Pick the NFL playoff teams first.</p>}
      </section>
      <section className="playoff-card">
        <h2>Challenge winners</h2>
        <p className="playoff-muted">Most fill in on their own from the stats. Pick one here only to fix it or when the stats can't decide.</p>
        {ROUNDS.map((round) => s.challenges.filter((c) => c.round === round).map((c) => {
          const winners = league.challenges[c.key]?.winners || [];
          const tip = league.suggestions[c.key];
          return (
            <div key={c.key} className="playoff-challenge">
              <strong>{ROUND_NAMES[round]}: {c.title}</strong>
              <p className="playoff-muted">{winners.length ? `Winner: ${winners.map(teamName).join(' and ')}` : 'No winner yet.'}{tip && !sameSet(tip.teamIds, winners) ? ` The stats say ${tip.teamIds.map(teamName).join(' and ')}.` : ''}</p>
              {tip && !sameSet(tip.teamIds, winners) && <div className="playoff-chips"><button type="button" className="playoff-primary" onClick={() => setWinners(c.key, tip.teamIds)}>Use the stats</button></div>}
              <details className="playoff-sub challenge-pick">
                <summary>{winners.length ? 'Change the winner' : 'Pick the winner'}</summary>
                <div className="playoff-chips">
                  {league.teams.map((t) => (
                    <button key={t.id} type="button" className={`playoff-toggle ${winners.includes(t.id) ? 'is-on' : ''}`}
                      onClick={() => setWinners(c.key, winners.includes(t.id) ? winners.filter((x) => x !== t.id) : [...winners, t.id])}>{t.name}</button>
                  ))}
                </div>
              </details>
            </div>
          );
        }))}
      </section>
      <section className="playoff-card">
        <h2>Super Bowl final</h2>
        <p className="playoff-muted">Fills in on its own once ESPN has the final. Type it here if it doesn't.</p>
        <form className="playoff-row" onSubmit={(e) => { e.preventDefault(); act('final', final, 'Final score saved.'); }}>
          <select value={final.winner} onChange={(e) => setFinal({ ...final, winner: e.target.value })} aria-label="Super Bowl winner">
            <option value="">Winner</option>
            {playoffTeams.map((t) => <option key={t}>{t}</option>)}
          </select>
          <input type="number" min="0" value={final.winnerScore} onChange={(e) => setFinal({ ...final, winnerScore: e.target.value })} placeholder="Winner" aria-label="Winner final score" />
          <input type="number" min="0" value={final.loserScore} onChange={(e) => setFinal({ ...final, loserScore: e.target.value })} placeholder="Loser" aria-label="Loser final score" />
          <button type="submit">Save</button>
        </form>
      </section>
    </>
  );
}

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// ---- Bowl games (draft order) ------------------------------------------------

// Organizer: give any team any bowl game (a game another team has swaps the two), or clear them all.
function AssignBowls({ league, act, drawList, others, when, gameOf, sort }) {
  const [busy, setBusy] = useState('');
  const options = [...sort.sortGames(drawList), ...sort.sortGames(others)];
  const assign = async (team, name) => {
    if (!name || name === team.bowl) return;
    const holder = league.teams.find((t) => t.id !== team.id && t.bowl === name);
    setBusy(team.id);
    if (holder) await act('bowls/swap', { a: team.id, b: holder.id }, `${team.name} has the ${name} now; ${holder.name} has ${team.bowl ? `the ${team.bowl}` : 'no game'}.`);
    else await act('bowls/pick', { teamId: team.id, bowl: name }, `${team.name} has the ${name} now.`);
    setBusy('');
  };
  const reset = () => {
    if (!window.confirm('Clear every team\'s bowl game? This removes the draw, switches, trades and bowl scores. You can draw again or pick games for each team.')) return;
    act('bowls/reset', {}, 'Bowl games cleared.');
  };
  return (
    <section className="playoff-card assign-bowls">
      <div className="playoff-head">
        <h2>Assign bowl games</h2>
        <BowlSortSwitch by={sort.by} choose={sort.choose} />
        <button type="button" className="playoff-link" onClick={reset}>Reset all</button>
      </div>
      <p className="playoff-muted">As the organizer you can give any team any game, even one that already kicked off (its score counts right away). Picking a game another team has swaps their two games. Your league's games are listed first, then every other bowl.</p>
      <ul className="playoff-plain">
        {league.teams.map((t) => (
          <li key={t.id} className="assign-bowl-row">
            <span className="assign-bowl-team"><TeamAvatar id={t.id} name={t.name} size={24} /><strong>{t.name}</strong></span>
            <select value={t.bowl || ''} disabled={busy === t.id} onChange={(e) => assign(t, e.target.value)} aria-label={`Bowl game for ${t.name}`}>
              <option value="" disabled>Pick a game</option>
              {options.map((g) => {
                const holder = league.teams.find((x) => x.id !== t.id && x.bowl === g.name);
                const w = when(gameOf(g.name) || g);
                return <option key={g.name} value={g.name}>{g.name}{w ? ` (${w})` : ''}{holder ? ` · ${holder.name}` : ''}</option>;
              })}
            </select>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Bowl lists sort by kickoff (default) or A to Z; the choice is remembered on this device. */
function useBowlSort() {
  const [by, setBy] = useState(() => { try { return localStorage.getItem('playoff-bowl-sort') === 'name' ? 'name' : 'date'; } catch { return 'date'; } });
  const choose = (v) => { setBy(v); try { localStorage.setItem('playoff-bowl-sort', v); } catch { /* private mode */ } };
  const sortGames = (list) => [...list].sort((a, b) => {
    if (by === 'name') return a.name.localeCompare(b.name);
    const da = Date.parse(a.date), db = Date.parse(b.date);
    return (Number.isFinite(da) ? da : Infinity) - (Number.isFinite(db) ? db : Infinity) || a.name.localeCompare(b.name);
  });
  return { by, choose, sortGames };
}

function BowlSortSwitch({ by, choose }) {
  return (
    <span className="bowl-sort" role="group" aria-label="Sort bowl games">
      Sort by <button type="button" className={`playoff-link${by === 'date' ? ' is-on' : ''}`} aria-pressed={by === 'date'} onClick={() => choose('date')}>date</button>
      {' or '}<button type="button" className={`playoff-link${by === 'name' ? ' is-on' : ''}`} aria-pressed={by === 'name'} onClick={() => choose('name')}>name</button>
    </span>
  );
}

/** Midnight UTC on the second Saturday of January after the season (NFL Wild Card weekend), same as the server. */
function wildCardStart(season) {
  const jan1 = new Date(Date.UTC(season + 1, 0, 1));
  const firstSat = 1 + ((6 - jan1.getUTCDay() + 7) % 7);
  return Date.UTC(season + 1, 0, firstSat + 7);
}

/** Organizer, Setup > Bowl games: tick the games this league uses (every ESPN bowl is listed) and save the list. */
function PickBowlGames({ league, act, gameOf, when, sort }) {
  const s = league.settings;
  const games = league.bowlGames || [];
  const added = (s.bowlsAdded || []).map((a) => gameOf(a.name)).filter(Boolean);
  const all = [...games, ...added.filter((a) => !games.some((g) => g.name === a.name))];
  for (const name of s.bowls || []) if (!all.some((g) => g.name === name)) all.push({ name });
  const held = new Set(league.teams.map((t) => t.bowl).filter(Boolean));
  const saved = (s.bowls || []).join('\n');
  const [chosen, setChosen] = useState(() => new Set(s.bowls || []));
  const [edited, setEdited] = useState(false);
  useEffect(() => { if (!edited) setChosen(new Set(s.bowls || [])); }, [saved, edited]); // eslint-disable-line react-hooks/exhaustive-deps
  const cutoff = wildCardStart(league.season);
  const late = (g) => Number.isFinite(Date.parse(g.date)) && Date.parse(g.date) >= cutoff;
  const set = (next) => { setChosen(next); setEdited(true); };
  const toggle = (name) => { const next = new Set(chosen); if (next.has(name)) next.delete(name); else next.add(name); set(next); };
  const keep = (list) => new Set([...list.map((g) => g.name), ...held]);
  const count = new Set([...chosen, ...held]).size;
  const save = async () => {
    const list = sort.sortGames(all.filter((g) => chosen.has(g.name) || held.has(g.name))).map((g) => g.name);
    if (await act('settings', { bowls: list }, `Saved ${list.length} bowl games.`)) setEdited(false);
  };
  return (
    <section className="playoff-card pick-bowls">
      <div className="playoff-head">
        <h2>Games to use</h2>
        <BowlSortSwitch by={sort.by} choose={sort.choose} />
      </div>
      <p className="playoff-muted">Every college bowl game ESPN lists is here. Tick the ones your league uses: the draw, switching and trading only use these. Your list is saved and stays as you set it.</p>
      <p className="pick-bowls-quick">
        Tick <button type="button" className="playoff-link" onClick={() => set(keep(all.filter((g) => !late(g))))}>every game before the NFL playoffs</button>,{' '}
        <button type="button" className="playoff-link" onClick={() => set(keep(all))}>all</button> or{' '}
        <button type="button" className="playoff-link" onClick={() => set(keep([]))}>none</button>
      </p>
      <ul className="playoff-plain pick-bowls-list">
        {sort.sortGames(all).map((g) => {
          const isHeld = held.has(g.name);
          return (
            <li key={g.id || g.name}>
              <label>
                <input type="checkbox" checked={chosen.has(g.name) || isHeld} disabled={isHeld} onChange={() => toggle(g.name)} />
                <span>{g.name}<small className="playoff-muted">{[when(g), isHeld ? 'a team has it' : '', late(g) ? 'after the NFL playoffs start' : ''].filter(Boolean).join(' · ')}</small></span>
              </label>
            </li>
          );
        })}
        {!all.length && <li className="playoff-muted">ESPN hasn't listed the bowl games yet. Tap Update from ESPN.</li>}
      </ul>
      <div className="playoff-row">
        <button type="button" className="playoff-primary" disabled={!edited || !count} onClick={save}>Save list ({count})</button>
        {count < league.teams.length && <span className="playoff-muted">Pick at least {league.teams.length}, one per team.</span>}
      </div>
    </section>
  );
}

/** What every bowl screen needs: ESPN's games, the draw list (with the organizer's edits) and a short "when". */
function useBowlData(league) {
  const s = league.settings;
  const games = league.bowlGames || [];
  const added = s.bowlsAdded || [];
  const gameOf = (name) => games.find((g) => g.name === name) || (() => { const a = added.find((x) => x.name === name); return a ? { name, date: a.date, state: a.date && Date.parse(a.date) <= Date.now() ? 'in' : 'pre', custom: true } : null; })();
  // The draw list (games before the NFL playoffs, with the organizer's edits); members pick from these.
  const drawList = (s.bowls || []).map((name) => gameOf(name) || { name });
  const others = games.filter((g) => !(s.bowls || []).includes(g.name));
  const when = (g) => {
    if (!g) return '';
    if (g.state === 'post') return 'Final';
    if (g.state === 'in') return 'Playing now';
    const d = new Date(g.date);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };
  return { games, gameOf, drawList, others, when };
}

// Every team's bowl game and score, best total first: this is the draft order race.
function BowlTable({ league, place = false }) {
  const { gameOf, when } = useBowlData(league);
  const sorted = [...league.teams].sort((a, b) => (b.bowlPoints ?? -1) - (a.bowlPoints ?? -1) || (b.bowlHigh ?? -1) - (a.bowlHigh ?? -1) || (b.bowlYards ?? -1) - (a.bowlYards ?? -1));
  const g = (t) => gameOf(t.bowl);
  return (
    <div className="rank-table-wrap">
      <table className="rank-table playoff-table">
        <thead><tr>{place && <th>#</th>}<th>Team</th><th>Bowl game</th><th className="num">Total</th><th className="num">High</th><th className="num playoff-hide-sm">Yds</th></tr></thead>
        <tbody>
          {sorted.map((t, i) => (
            <tr key={t.id} className={t.id === league.myTeamId ? 'mine' : ''}>
              {place && <td className="rank-num">{t.bowlPoints != null ? i + 1 : '–'}</td>}
              <td>{t.name}</td>
              <td>{t.bowl || '–'}{t.bowlDrawn && <small className="playoff-muted"> (drawn: {t.bowlDrawn})</small>}{bowlLocked(g(t)) && <small className="playoff-muted"> 🔒</small>}<br /><small className="playoff-muted">{g(t)?.matchup && g(t).matchup !== 'TBD vs TBD' ? `${g(t).matchup} · ` : ''}{when(g(t))}</small></td>
              <td className="num">{t.bowlPoints ?? '–'}</td>
              <td className="num">{t.bowlHigh ?? '–'}</td>
              <td className="num playoff-hide-sm">{t.bowlYards ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Standings > Bowl games: where every team stands in the bowl game race that sets the draft order.
function BowlStandings({ league }) {
  const { manual, played } = draftOrderState(league);
  const n = league.teams.length;
  if (!league.teams.some((t) => t.bowl)) {
    return <section className="playoff-card"><p className="playoff-muted">Bowl games haven't been handed out yet. Once they are, this shows every team's game and score.</p></section>;
  }
  return (
    <section className="playoff-card">
      <div className="playoff-head"><h2>Bowl games</h2><span className="playoff-muted">{played} of {n} played</span></div>
      <p className="playoff-muted">{league.draft.status !== 'setup' ? 'Final bowl scores.' : manual ? 'The organizer set the draft order by hand, so these scores are just for fun.' : 'Highest total score picks first in the draft. Ties go to the higher single-team score, then total yards.'}</p>
      <BowlTable league={league} place />
    </section>
  );
}

function Bowls({ league, act, teamName, go }) {
  const s = league.settings;
  const offers = league.bowlOffers || [];
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const [target, setTarget] = useState('');
  const open = league.draft.status === 'setup' && s.bowlTradesOpen !== false;
  const assigned = league.teams.some((t) => t.bowl);
  const { gameOf, drawList: rawList, when } = useBowlData(league);
  const sort = useBowlSort();
  const drawList = sort.sortGames(rawList);
  return (
    <>
      <section className="playoff-card">
        <div className="playoff-head">
          <h2>Bowl games</h2>
          <span className="playoff-muted">{league.draft.status !== 'setup' ? 'Locked' : open ? 'Trades open' : 'Trades closed'}</span>
        </div>
        <p className="playoff-muted">Each team gets one college bowl game played before the NFL playoffs. The highest total score picks first in the draft; ties go to the higher single-team score, then total offense. Until your game kicks off you can switch to any open game or trade with another team. Scores come in on their own{league.bowlsCheckedAt ? ` (checked ${new Date(league.bowlsCheckedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })})` : ''}.</p>
        {league.isCommissioner && league.draft.status === 'setup' && (
          <p className="playoff-muted">To hand out, assign or edit games, go to <button type="button" className="playoff-link" onClick={() => go('setup/bowls')}>Setup › Bowl games</button>.</p>
        )}
        {!assigned && (
          <>
            <p><strong>Not handed out yet.</strong> The {drawList.length} games in the draw: <BowlSortSwitch by={sort.by} choose={sort.choose} /></p>
            <ul className="playoff-plain playoff-bowl-list">
              {drawList.map((g) => (
                <li key={g.name}><span>{g.name}</span><small className="playoff-muted">{g.matchup && g.matchup !== 'TBD vs TBD' ? `${g.matchup} · ` : ''}{when(g)}</small></li>
              ))}
            </ul>
          </>
        )}
        {assigned && <BowlTable league={league} />}
      </section>

      {myTeam && open && assigned && (
        <section className="playoff-card">
          <div className="playoff-head">
            <h2>Switch your bowl game</h2>
            <BowlSortSwitch by={sort.by} choose={sort.choose} />
          </div>
          {bowlLocked(gameOf(myTeam.bowl)) ? (
            <p>Your game, the <strong>{myTeam.bowl}</strong>, already kicked off, so it's locked in.{myTeam.bowlPoints != null ? ` Final total: ${myTeam.bowlPoints}.` : ''}</p>
          ) : (
            <>
              <p className="playoff-muted">{myTeam.bowl ? <>You have the <strong>{myTeam.bowl}</strong>. </> : "You don't have a bowl game yet. "}Pick any open game below. You can switch as often as you like until kickoff. Other teams' games kicking off doesn't lock yours.</p>
              <ul className="playoff-paylist playoff-bowl-pick">
                {drawList.map((g) => {
                  const holder = league.teams.find((t) => t.bowl === g.name);
                  const locked = bowlLocked(g);
                  return (
                    <li key={g.name} className={holder?.id === myTeam.id ? 'mine' : ''}>
                      <span>{g.name}<br /><small>{g.matchup && g.matchup !== 'TBD vs TBD' ? `${g.matchup} · ` : ''}{when(g)}</small></span>
                      {holder?.id === myTeam.id ? <span className="playoff-status is-yes">Yours</span>
                        : holder ? <span className="playoff-status is-no">{holder.name}</span>
                          : locked ? <span className="playoff-status is-no">Kicked off</span>
                            : <button type="button" className="playoff-primary" onClick={() => act('bowls/pick', { bowl: g.name }, `You have the ${g.name} now.`)}>Switch</button>}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}

      {(offers.length > 0 || (myTeam && open && assigned)) && (
        <section className="playoff-card">
          <h2>Bowl trades</h2>
          {myTeam && open && assigned && myTeam.bowl && !bowlLocked(gameOf(myTeam.bowl)) && (
            <div className="playoff-row">
              <span>Trade my {myTeam.bowl || 'bowl'} with</span>
              <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Team to trade with">
                <option value="">choose a team</option>
                {league.teams.filter((t) => t.id !== myTeam.id && t.bowl && !bowlLocked(gameOf(t.bowl))).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.bowl})</option>)}
              </select>
              <button type="button" className="playoff-primary" disabled={!target} onClick={async () => { if (await act('bowls/offer', { toTeamId: target }, 'Trade offered.')) setTarget(''); }}>Offer trade</button>
            </div>
          )}
          <ul className="playoff-paylist">
            {offers.map((o) => {
              const from = league.teams.find((t) => t.id === o.fromTeam);
              const to = league.teams.find((t) => t.id === o.toTeam);
              const forMe = to?.id === league.myTeamId;
              const mine = from?.id === league.myTeamId;
              return (
                <li key={o.id}>
                  <span>{teamName(o.fromTeam)} ({from?.bowl}) offers to trade with {teamName(o.toTeam)} ({to?.bowl})</span>
                  {(forMe || league.isCommissioner) && <button type="button" className="playoff-primary" onClick={() => act('bowls/answer', { offerId: o.id, accept: true }, 'Bowl games traded.')}>Accept</button>}
                  {(forMe || mine || league.isCommissioner) && <button type="button" onClick={() => act('bowls/answer', { offerId: o.id, accept: false })}>{mine ? 'Cancel' : 'No thanks'}</button>}
                </li>
              );
            })}
            {!offers.length && <li className="playoff-muted">No open trade offers.</li>}
          </ul>
        </section>
      )}
    </>
  );
}

/** Organizer, Setup > Bowl games: hand out, assign, open or close trades, edit the draw list, type a missing score. */
function SetupBowls({ league, act, teams, setTeams, saveTeams }) {
  const s = league.settings;
  const { gameOf, drawList, others, when } = useBowlData(league);
  const sort = useBowlSort();
  const [custom, setCustom] = useState({ name: '', date: '' });
  const setup = league.draft.status === 'setup';
  const open = setup && s.bowlTradesOpen !== false;
  const assigned = league.teams.some((t) => t.bowl);
  const draw = () => {
    if (assigned && !window.confirm('Draw new bowl games for every team? This replaces the current ones and any trades.')) return;
    act('bowls/random', {}, 'Bowl games drawn.');
  };
  if (!setup) {
    return <section className="playoff-card"><h2>Bowl games</h2><p className="playoff-muted">Bowl games are locked now that the draft has started.</p></section>;
  }
  return (
    <>
      <section className="playoff-card">
        <h2>Hand out games</h2>
        <p className="playoff-muted">Draw a game for every team at random, then let people switch or trade until their game kicks off.</p>
        <div className="playoff-row">
          <button type="button" className="playoff-primary" disabled={!league.teams.length} onClick={draw}>{assigned ? 'Draw again' : 'Draw bowl games'}</button>
          <button type="button" onClick={() => act('settings', { bowlTradesOpen: !open }, open ? 'Trades closed.' : 'Trades open.')}>{open ? 'Close trades' : 'Open trades'}</button>
          <button type="button" onClick={() => act('bowls/refresh', {}, 'Bowl games and scores updated.')}>Update from ESPN</button>
        </div>
      </section>

      {league.teams.length > 0 && <AssignBowls league={league} act={act} drawList={drawList} others={others} when={when} gameOf={gameOf} sort={sort} />}

      <PickBowlGames league={league} act={act} gameOf={gameOf} when={when} sort={sort} />

      <section className="playoff-card">
        <h2>A game that isn't on ESPN</h2>
        <div className="playoff-row">
            <input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="Game name" aria-label="Game name" maxLength={80} />
            <input type="datetime-local" value={custom.date} onChange={(e) => setCustom({ ...custom, date: e.target.value })} aria-label="Kickoff" />
            <button type="button" className="playoff-primary" disabled={!custom.name.trim() || !custom.date} onClick={async () => { if (await act('bowls/add', { name: custom.name.trim(), date: new Date(custom.date).toISOString() }, `${custom.name.trim()} added.`)) setCustom({ name: '', date: '' }); }}>Add</button>
        </div>
        <p className="playoff-muted">Type a name and kickoff time. It goes straight into your league's games.</p>
      </section>

      <section className="playoff-card">
        <h2>Scores by hand</h2>
        <p className="playoff-muted">Scores fill in on their own. Type one only if a game's score is missing or wrong; the draft order follows these numbers.</p>
        <div className="playoff-team-rows">
          {teams.map((t, i) => (
            <div key={t.id || `new-${i}`} className="playoff-team-row playoff-score-row">
              <span className="playoff-score-team"><strong>{t.name}</strong><small className="playoff-muted">{t.bowl || 'No game yet'}</small></span>
              <input type="number" value={t.bowlPoints} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, bowlPoints: e.target.value } : x)))} placeholder="Total" aria-label={`${t.name} bowl total points`} />
              <input type="number" value={t.bowlHigh} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, bowlHigh: e.target.value } : x)))} placeholder="High" aria-label={`${t.name} bowl high team score`} />
            </div>
          ))}
        </div>
        <button type="button" className="playoff-primary" onClick={() => saveTeams('Scores saved.')}>Save scores</button>
      </section>
    </>
  );
}

/** A bowl game is locked once it kicks off (ESPN status, or its start time passed). */
const bowlLocked = (g) => !!g && (g.state === 'in' || g.state === 'post' || (!!g.date && Date.parse(g.date) <= Date.now()));

// ---- Buy-in (website only) -----------------------------------------------------

function BuyIn({ league, act }) {
  const s = league.settings;
  const myTeam = league.teams.find((t) => t.id === league.myTeamId);
  const confirmed = league.teams.filter((t) => t.paid === 'yes').length;
  const pot = s.buyIn * league.teams.length;
  const note = `${league.name} buy-in${myTeam ? ` - ${myTeam.name}` : ''}`;
  const status = (t) => (t.paid === 'yes' ? 'Paid' : t.paid === 'marked' ? 'Says paid' : 'Not paid');
  return (
    <>
      <section className="playoff-card playoff-pay">
        <h2>Buy-in: {money(s.buyIn)}</h2>
        <p className="playoff-muted">
          Pot {money(pot)} · {confirmed} of {league.teams.length} paid
          {s.payouts.length ? ` · Payouts: ${s.payouts.map((p, i) => `${i + 1}${['st', 'nd', 'rd'][i] || 'th'} ${money(p)}`).join(', ')}` : ''}
          {s.challenges.length ? ` · Weekly challenges ${money(s.challengePrize)} each` : ''}
        </p>
        {s.venmo ? (
          <a className="playoff-venmo" href={venmoLink(s.venmo, s.buyIn, note)} target="_blank" rel="noopener noreferrer">Pay @{s.venmo} on Venmo</a>
        ) : (
          <p className="playoff-muted">The organizer hasn't added a Venmo name yet.</p>
        )}
        {myTeam && myTeam.paid === 'no' && <button type="button" onClick={() => act('paid', { teamId: myTeam.id, status: 'marked' }, 'Marked. The organizer will confirm.')}>I paid</button>}
        {myTeam && myTeam.paid === 'marked' && <p>You said you paid. Waiting for the organizer to confirm. <button type="button" className="playoff-link" onClick={() => act('paid', { teamId: myTeam.id, status: 'no' })}>Undo</button></p>}
        {myTeam && myTeam.paid === 'yes' && <p className="playoff-paid">The organizer got your buy-in.</p>}
        <p className="playoff-muted">Venmo opens with the amount and note filled in. Payments go straight to the organizer; Hood League never touches the money.</p>
      </section>

      <section className="playoff-card">
        <h2>Who's paid</h2>
        <ul className="playoff-paylist">
          {league.teams.map((t) => (
            <li key={t.id}>
              <span>{t.name}{t.ownerName ? <small> · {t.ownerName}</small> : ''}</span>
              <span className={`playoff-status is-${t.paid}`}>{status(t)}</span>
              {league.isCommissioner && (
                t.paid === 'yes'
                  ? <button type="button" onClick={() => act('paid', { teamId: t.id, status: 'no' })}>Undo</button>
                  : <button type="button" className="playoff-primary" onClick={() => act('paid', { teamId: t.id, status: 'yes' })}>Got it</button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// ---- Scoring (everyone sees it; the organizer edits) -----------------------------

const PRESET_NAMES = { half: 'Half PPR', ppr: 'PPR', std: 'Standard (no PPR)' };

function Scoring({ league, act }) {
  const s = league.settings;
  const table = league.scoringTable || [];
  const [base, setBase] = useState(s.scoring);
  const [vals, setVals] = useState(() => Object.fromEntries(table.flatMap((g) => g.rules).map((r) => [r.key, String(r.value)])));
  const edit = league.isCommissioner;
  const changed = table.flatMap((g) => g.rules).filter((r) => r.value !== r.default);
  const save = () => act('settings', {
    scoring: base,
    scoringCustom: Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== '' && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)])),
  }, 'Scoring saved. Points update on the next refresh.');
  const applyPreset = (b) => {
    setBase(b);
    // Switching the preset starts from its values (catch points change with it).
    setVals(Object.fromEntries(table.flatMap((g) => g.rules).map((r) => [r.key, r.key === 'rec' ? String(b === 'ppr' ? 1 : b === 'half' ? 0.5 : 0) : String(r.default)])));
  };
  const fmt = (v) => (v > 0 ? `+${v}` : String(v));
  return (
    <section className="playoff-card scoring-card">
      <div className="playoff-head">
        <h2>Scoring</h2>
        <span className="hero-pill scoring-pill">{PRESET_NAMES[s.scoring]}{changed.length ? ` · ${changed.length} custom` : ''}</span>
      </div>
      <p className="playoff-muted">
        {edit ? 'Pick a starting point, then change any value. Points for games already played are recounted on the next update.' : 'How points are counted in this league. The organizer sets these.'}
        {' '}Team defenses score from the defense and points-allowed rows.
      </p>
      {edit && (
        <div className="rank-segmented scoring-presets" role="tablist" aria-label="Scoring preset">
          {Object.entries(PRESET_NAMES).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={base === k} className={base === k ? 'active' : ''} onClick={() => applyPreset(k)}>{label}</button>
          ))}
        </div>
      )}
      <div className="scoring-grid">
        {table.map((g) => (
          <div key={g.name} className={`scoring-group is-${g.who}`}>
            <h3>{g.name}</h3>
            {g.rules.map((r) => {
              const v = vals[r.key] ?? String(r.value);
              const custom = Number(v) !== r.default;
              return (
                <label key={r.key} className={`scoring-row${custom ? ' is-custom' : ''}`}>
                  <span>{r.label}</span>
                  {edit ? (
                    // No inputMode: the iPhone's decimal keypad has no minus key, and fumbles need one.
                    <input type="number" step="0.01" value={v} onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })} aria-label={`${r.label} points`} />
                  ) : <strong>{fmt(r.value)}</strong>}
                </label>
              );
            })}
          </div>
        ))}
      </div>
      {edit && (
        <div className="playoff-row">
          <button type="button" className="playoff-primary" onClick={save}>Save scoring</button>
          <button type="button" onClick={() => applyPreset(s.scoring)}>Reset to {PRESET_NAMES[s.scoring]}</button>
        </div>
      )}
      <p className="playoff-muted">Yards count per yard (0.04 = 1 point every 25 passing yards; 0.1 = 1 point every 10). Bonuses add to the regular points: with a catch at 1 and a tight end bonus of 0.5, a tight end catch is 1.5. A lost fumble counts both fumble rows. With no changes, points come straight from Sleeper's {PRESET_NAMES[s.scoring]} numbers.</p>
    </section>
  );
}

// ---- Setup (organizer) ---------------------------------------------------------

// Draft time: a real date picker (local time on this device), saved as an exact time plus the time zone so the
// draft-day and one-hour alerts go out on time, and as readable text for older app versions.
function toLocalInput(iso) {
  const t = Date.parse(iso || '');
  if (!t) return '';
  const d = new Date(t - new Date(t).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}
function draftTimeFields(basics) {
  // Cleared the picker: clear the time (keeps an older hand-typed time from before the picker).
  if (!basics.draftStart) return { draftAt: basics.hadStart ? '' : basics.draftAt, draftStartAt: '' };
  const d = new Date(basics.draftStart);
  if (Number.isNaN(d.getTime())) return { draftAt: basics.draftAt };
  const text = `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* none */ }
  return { draftAt: text, draftStartAt: d.toISOString(), draftTz: tz };
}

const SwitchRow = ({ label, sub, on, onChange }) => (
  <div className="playoff-switchrow">
    <span>{label}{sub && <small>{sub}</small>}</span>
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`pa-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}><span /></button>
  </div>
);

/** The pick time choices, plus a league's saved time if it isn't one of them. */
const pickTimeOptions = (current) => {
  const n = Number(current);
  return current !== '' && current != null && !PICK_TIMES.some(([v]) => v === n) ? [...PICK_TIMES, [n, pickTimeText(n)]].sort((a, b) => a[0] - b[0]) : PICK_TIMES;
};

// After the Super Bowl: the same people and teams start over with a new draft. Free; the champion is always kept (the
// trophy case itself comes with the League Pass).
function NextSeason({ league, act, done }) {
  const next = `${league.season + 1}-${String(league.season + 2).slice(2)}`;
  const start = async () => {
    if (!window.confirm(`Start the ${next} season? This clears the draft, the points and the bowl games. Teams, people and chat stay. A copy goes to Setup, Backups.`)) return;
    if (await act('next-season', {}, `Welcome to the ${next} season.`)) done?.();
  };
  return (
    <section className="playoff-card">
      <h2>Run it back next year</h2>
      <p className="playoff-muted">Keep this league and everyone in it, and start fresh for {next}.</p>
      <button type="button" onClick={start}>Start the {next} season</button>
    </section>
  );
}

function Setup({ league, act, teamName, go, section, setSection }) {
  const navigate = useNavigate();
  const s = league.settings;
  const [basics, setBasics] = useState({
    name: league.name, season: league.season, draftAt: s.draftAt, draftStart: toLocalInput(s.draftStartAt), hadStart: !!s.draftStartAt, autoStart: s.autoStart !== false, scoring: s.scoring, venmo: s.venmo,
    buyIn: s.buyIn, payouts: s.payouts.join(', '), challengePrize: s.challengePrize, notes: s.notes, pickSeconds: s.pickSeconds ?? 0,
    byRound: Array.isArray(s.roundSeconds) && s.roundSeconds.some((x) => typeof x === 'number'),
    roundSeconds: s.slots.map((_, i) => (typeof s.roundSeconds?.[i] === 'number' ? String(s.roundSeconds[i]) : '')),
  });
  const seeded = (conf) => Array.from({ length: 7 }, (_, i) => s.playoffTeams.find((t) => t.conf === conf && t.seed === i + 1)?.team || '');
  const [afc, setAfc] = useState(seeded('AFC'));
  const [nfc, setNfc] = useState(seeded('NFC'));
  // The real playoff teams can fill in while Setup is open (they load in the background): show them, so
  // "Save playoff teams" never saves an empty or half list over them.
  const seedKey = JSON.stringify(s.playoffTeams);
  useEffect(() => { setAfc(seeded('AFC')); setNfc(seeded('NFC')); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey]);
  const [teams, setTeams] = useState(league.teams.map((t) => ({ id: t.id, name: t.name, bowl: t.bowl, bowlPoints: t.bowlPoints ?? '', bowlHigh: t.bowlHigh ?? '', ownerName: t.ownerName, ownerId: t.ownerId })));
  const [weeks, setWeeks] = useState(s.sleeperWeeks);
  const [copied, setCopied] = useState(false);
  const started = league.draft.status !== 'setup';
  const link = league.joinCode ? `${siteOrigin()}/playoffs/join/${league.joinCode}` : `${siteOrigin()}/playoffs/${league.id}`;

  // Keep the team rows in step when the saved league changes (after a save, say).
  useEffect(() => {
    setTeams(league.teams.map((t) => ({ id: t.id, name: t.name, bowl: t.bowl, bowlPoints: t.bowlPoints ?? '', bowlHigh: t.bowlHigh ?? '', ownerName: t.ownerName, ownerId: t.ownerId })));
  }, [league.teams]);

  const saveBasics = (e) => {
    e.preventDefault();
    const body = {
      name: basics.name, season: Number(basics.season), scoring: basics.scoring, notes: basics.notes,
      ...(showMoney() ? {
        venmo: basics.venmo, buyIn: Number(basics.buyIn) || 0, challengePrize: Number(basics.challengePrize) || 0,
        payouts: basics.payouts.split(/[,\s]+/).filter(Boolean).map((x) => Number(x.replace(/\$/g, ''))),
      } : {}),
    };
    act('settings', body, 'League saved.');
  };
  // Draft time and pick timer (Setup > Draft). Start saves them first, so a time changed but not saved still counts.
  const draftBody = () => ({
    ...draftTimeFields(basics), autoStart: basics.autoStart, pickSeconds: Number(basics.pickSeconds) || 0,
    roundSeconds: basics.byRound ? basics.roundSeconds.map((v) => (v === '' ? null : Number(v))) : null,
  });
  const [savedDraft, setSavedDraft] = useState(() => JSON.stringify(draftBody()));
  const saveDraft = async (done) => {
    const body = draftBody();
    const ok = await act('settings', body, done);
    if (ok) { setSavedDraft(JSON.stringify(body)); setBasics((b) => ({ ...b, hadStart: !!body.draftStartAt })); }
    return ok;
  };
  const startDraft = async () => {
    if (JSON.stringify(draftBody()) !== savedDraft && !(await saveDraft())) return;
    act('start', {}, 'The draft is on.');
  };
  const saveNfl = () => {
    const list = [
      ...afc.map((team, i) => team && { team, seed: i + 1, conf: 'AFC' }),
      ...nfc.map((team, i) => team && { team, seed: i + 1, conf: 'NFC' }),
    ].filter(Boolean);
    act('settings', { playoffTeams: list, sleeperWeeks: Object.fromEntries(ROUNDS.map((r) => [r, Number(weeks[r]) || 1])) }, 'Playoff teams saved.');
  };
  const saveTeams = (done = 'Teams saved.') => act('teams', { teams: teams.filter((t) => t.name.trim()).map(({ ownerName, ownerId, ...t }) => t) }, done);
  const move = (i, d) => {
    const order = [...league.draft.order];
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    act('order', { order });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { /* shown below */ }
  };
  const seedPicker = (conf, list, setList) => (
    <div>
      <h3>{conf}</h3>
      {list.map((team, i) => (
        <label key={i} className="playoff-seed">
          <span>{i + 1}{i === 0 ? ' (bye)' : ''}</span>
          <select value={team} disabled={started} onChange={(e) => { const next = [...list]; next[i] = e.target.value; setList(next); }}>
            <option value="">–</option>
            {(conf === 'AFC' ? AFC : NFC).map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      ))}
    </div>
  );

  const bowlsOut = league.teams.filter((t) => t.bowl).length;
  const sections = [
    ['invite', 'Invite people', league.joinCode ? `Code ${league.joinCode} · ${league.teams.length} teams` : `${league.teams.length} teams`],
    ['league', 'League details', `Name, notes and ${({ half: 'half PPR', ppr: 'PPR', std: 'standard' })[s.scoring] || s.scoring} scoring`],
    ['nfl', 'NFL playoff teams', s.playoffTeams.length ? `${s.playoffTeams.length} teams${league.playoffTeamsManual ? ', set by hand' : ''}` : 'Fill in once the field is set'],
    ['teams', 'Teams', `${league.teams.length} ${league.teams.length === 1 ? 'team' : 'teams'}`],
    ['draft', 'Draft time, timer and order', started ? `Draft ${league.draft.status === 'live' ? 'running' : 'done'}` : `${s.draftAt || 'Time not set'} · ${s.pickSeconds ? `${pickTimeText(s.pickSeconds)} per pick` : 'no pick timer'}`],
    ['bowls', 'Bowl games', started ? 'Locked' : `${bowlsOut} of ${league.teams.length} handed out · trades ${s.bowlTradesOpen !== false ? 'open' : 'closed'}`],
    ['results', 'Results', 'Knocked-out teams, challenge winners, Super Bowl final'],
    ['backups', 'Backups', 'Roll back to an earlier moment, save the picks'],
    ...(league.seasonOver ? [['next', 'Start next season', 'Same league, same teams, new draft']] : []),
    ['danger', started ? 'Clear the draft or delete' : 'Delete league', 'Can\'t be undone'],
  ];
  const open = sections.find(([k]) => k === section);
  if (!open) {
    return (
      <>
        <header className="pa-largetitle playoff-setup-title"><h1>Setup</h1></header>
        <section className="pa-group playoff-setup-list">
          {sections.map(([k, title, sub]) => (
            <button key={k} type="button" className={`pa-row pa-row-link${k === 'danger' ? ' is-danger' : ''}`} onClick={() => setSection(k)}>
              <span className="pa-row-main"><strong>{title}</strong><small>{sub}</small></span>
              <ChevronRight size={18} />
            </button>
          ))}
        </section>
      </>
    );
  }
  return (
    <>
      {section === 'invite' && (
      <section className="playoff-card">
        <h2>Invite people</h2>
        {league.joinCode && <p className="playoff-code">Join code: <strong>{league.joinCode}</strong></p>}
        <p className="playoff-muted">Send this link (or the code). They sign in, tap Join league, and their team is added. People you already typed in can pick their name instead.</p>
        <div className="playoff-row">
          <input readOnly value={link} aria-label="League link" onFocus={(e) => e.target.select()} />
          <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
        </div>
        <SwitchRow label="Let anyone look" on={!!league.publicView} onChange={(on) => act('settings', { publicView: on }, on ? 'Anyone with the link can look now.' : 'Only league members can look now.')}
          sub={`View only, no sign-in: ${siteOrigin()}/playoffs/${league.id}`} />
        {(league.featured || league.canFeature) && <SwitchRow label="Show in everyone's Playoffs list" on={!!league.featured} onChange={(on) => act('settings', { featured: on }, on ? 'Showing in everyone\'s Playoffs list.' : 'Removed from everyone\'s list.')}
          sub="Signed-in people see it under Your playoff leagues, view only." />}
      </section>

      )}
      {section === 'next' && <NextSeason league={league} act={act} done={() => setSection(null)} />}
      {section === 'league' && (
      <form className="playoff-card" onSubmit={saveBasics}>
        <h2>League details</h2>
        <div className="playoff-grid">
          <label>League name<input value={basics.name} onChange={(e) => setBasics({ ...basics, name: e.target.value })} maxLength={80} /></label>
          <label>NFL season<input type="number" value={basics.season} onChange={(e) => setBasics({ ...basics, season: e.target.value })} /></label>
          <label>Scoring<select value={basics.scoring} onChange={(e) => setBasics({ ...basics, scoring: e.target.value })}>
            <option value="half">Half PPR</option><option value="ppr">PPR</option><option value="std">Standard (no PPR)</option>
          </select></label>
          <p className="playoff-muted">This sets the points for a catch. Every other scoring value is under More, Scoring.</p>
          {showMoney() && <>
            <label>Your Venmo username<input value={basics.venmo} onChange={(e) => setBasics({ ...basics, venmo: e.target.value })} placeholder="@your-venmo" /></label>
            <label>Buy-in ($)<input type="number" min="0" value={basics.buyIn} onChange={(e) => setBasics({ ...basics, buyIn: e.target.value })} /></label>
            <label>Payouts, 1st 2nd 3rd ($)<input value={basics.payouts} onChange={(e) => setBasics({ ...basics, payouts: e.target.value })} placeholder="250, 60, 30" /></label>
            <label>Each weekly challenge ($)<input type="number" min="0" value={basics.challengePrize} onChange={(e) => setBasics({ ...basics, challengePrize: e.target.value })} /></label>
          </>}
        </div>
        <label className="playoff-block">League notes (rules, house rules)<textarea rows={3} value={basics.notes} onChange={(e) => setBasics({ ...basics, notes: e.target.value })} /></label>
        <p className="playoff-muted">Roster: {s.slots.join(', ')} (FLX = RB, WR or TE).</p>
        <button type="submit" className="playoff-primary">Save league</button>
      </form>

      )}
      {section === 'nfl' && (
      <section className="playoff-card">
        <h2>NFL playoff teams</h2>
        <p className="playoff-muted">Only players on these teams can be drafted. Each 1 seed sits out Wild Card weekend. Leave them empty and the real 14 teams fill in by themselves once every spot is clinched.</p>
        {!started && s.playoffTeams.length > 0 && (
          <div className="playoff-row">
            <button type="button" className="playoff-link" onClick={async () => { if (await act('settings', { playoffTeams: [] }, 'Cleared. The real teams fill in once the field is set.')) { setAfc(Array(7).fill('')); setNfc(Array(7).fill('')); } }}>Clear and fill in automatically</button>
          </div>
        )}
        <div className="playoff-two">{seedPicker('AFC', afc, setAfc)}{seedPicker('NFC', nfc, setNfc)}</div>
        <details className="playoff-sub">
          <summary>Stats weeks (advanced)</summary>
          <p className="playoff-muted">Points come from Sleeper's playoff stats. These are Sleeper's playoff week numbers for each round; leave them unless points land in the wrong round.</p>
          <div className="playoff-row">
            {ROUNDS.map((r) => (
              <label key={r} className="playoff-seed"><span>{r}</span><input type="number" min="1" max="6" value={weeks[r]} onChange={(e) => setWeeks({ ...weeks, [r]: e.target.value })} /></label>
            ))}
          </div>
        </details>
        <button type="button" className="playoff-primary" onClick={saveNfl}>Save playoff teams</button>
      </section>

      )}
      {section === 'teams' && (
        <>
      <section className="playoff-card">
        <h2>Teams</h2>
        <p className="playoff-muted">People who join with the code show up here on their own. You can also add a team for someone, save it, and share that team's invite link so they join right into it.</p>
        <div className="playoff-team-rows">
          {teams.map((t, i) => (
            <div key={t.id || `new-${i}`} className="playoff-team-row playoff-name-row">
              <input value={t.name} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Team / person" aria-label="Team name" />
              <span className="playoff-muted playoff-owner">
                {t.ownerName || 'Unclaimed'}
                {t.id && !t.ownerId && <TeamInviteLink league={league} team={t} act={act} />}
                {t.id && (!started || t.ownerId) && <button type="button" className="playoff-link" onClick={() => {
                  const msg = started
                    ? `Remove ${t.ownerName || 'the owner'} from ${t.name}? The team and its picks stay so the board and scores still work; you can pick for it or let someone else take it over.`
                    : `Remove ${t.name} from the league? The team is deleted and its bowl game goes back in the pool.`;
                  if (window.confirm(msg)) act('leave', { teamId: t.id }, started ? 'Owner removed.' : 'Team removed.').then((ok) => { if (ok) setTeams(started ? teams.map((x) => (x.id === t.id ? { ...x, ownerId: null, ownerName: null } : x)) : teams.filter((x) => x.id !== t.id)); });
                }}>{started ? 'Remove owner' : 'Remove team'}</button>}
              </span>
              {!started && !t.id && <button type="button" aria-label={`Delete ${t.name || 'team'}`} onClick={() => setTeams(teams.filter((_, j) => j !== i))}>✕</button>}
            </div>
          ))}
        </div>
        <div className="playoff-row">
          {!started && <button type="button" onClick={() => setTeams([...teams, { name: '', bowl: '', bowlPoints: '', bowlHigh: '' }])}>Add team</button>}
          <button type="button" className="playoff-primary" onClick={() => saveTeams()}>Save teams</button>
        </div>
      </section>
        </>
      )}
      {section === 'draft' && (
        <>
      <form className="playoff-card" onSubmit={(e) => { e.preventDefault(); saveDraft('Draft time saved.'); }}>
        <h2>Draft time and pick timer</h2>
        <div className="playoff-grid">
          <label>Draft date and time
            <span className="playoff-when">
              <input type="datetime-local" value={basics.draftStart} onChange={(e) => setBasics({ ...basics, draftStart: e.target.value })} />
              {!basics.draftStart && <span aria-hidden="true">Tap to pick a date and time</span>}
            </span>
          </label>
          <p className="playoff-muted">Everyone gets an alert on draft day and an hour before it starts. The draft room opens 30 minutes early so people can check in.</p>
          {basics.draftStart && <SwitchRow label="Start the draft on its own at this time" on={basics.autoStart} onChange={(autoStart) => setBasics({ ...basics, autoStart })} />}
          <label>Time per pick<select value={basics.pickSeconds} onChange={(e) => setBasics({ ...basics, pickSeconds: e.target.value })}>
            {pickTimeOptions(basics.pickSeconds).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
          <SwitchRow label="Different time for some rounds" on={basics.byRound} onChange={(byRound) => setBasics({ ...basics, byRound })} />
          {basics.byRound && (
            <div className="round-times">
              {s.slots.map((_, i) => (
                <label key={i}>Round {i + 1}<select value={basics.roundSeconds[i] ?? ''} onChange={(e) => { const next = [...basics.roundSeconds]; next[i] = e.target.value; setBasics({ ...basics, roundSeconds: next }); }}>
                  <option value="">Same</option>
                  {pickTimeOptions(basics.roundSeconds[i]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select></label>
              ))}
            </div>
          )}
        </div>
        <button type="submit" className="playoff-primary">Save draft time</button>
      </form>
      {!started && <LeaguePassCard league={league} go={go} />}

      <section className="playoff-card">
        <h2>Draft order</h2>
        {!started && (
          <div className="playoff-row">
            <button type="button" onClick={() => act('order', { mode: 'bowl' }, 'Ordered by bowl scores.')}>Order by bowl scores</button>
            <button type="button" onClick={() => act('order', { mode: 'random' }, 'Shuffled.')}>Random</button>
          </div>
        )}
        <ol className="playoff-order">
          {league.draft.order.map((id, i) => {
            const t = league.teams.find((x) => x.id === id);
            return (
              <li key={id}>
                <span>{t?.name}{t?.bowl ? <small> · {t.bowl}{t.bowlPoints != null ? ` ${t.bowlPoints} pts` : ''}{t.bowlHigh != null ? ` (high ${t.bowlHigh})` : ''}</small> : ''}</span>
                {!started && <span><button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button> <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === league.draft.order.length - 1}>↓</button></span>}
              </li>
            );
          })}
        </ol>
        {!started && <button type="button" className="playoff-primary" onClick={startDraft}>Start the draft</button>}
        {started && <p className="playoff-muted">The draft {league.draft.status === 'live' ? 'is running' : 'is done'}. Run it from the Draft tab: you can pick for any team, and members can pick for their own team when it's up.</p>}
      </section>

        </>
      )}
      {section === 'bowls' && <SetupBowls league={league} act={act} teams={teams} setTeams={setTeams} saveTeams={saveTeams} />}
      {section === 'results' && <SetupResults league={league} act={act} teamName={teamName} />}
      {section === 'backups' && <Backups league={league} act={act} />}
      {section === 'danger' && (
      <section className="playoff-card playoff-danger">
        <h2>Start over</h2>
        {started && <button type="button" onClick={() => { if (window.confirm('Clear every pick and go back to setup?')) act('reset', {}, 'Draft cleared.'); }}>Clear the draft</button>}
        <button type="button" onClick={async () => {
          if (!window.confirm(`Delete ${league.name} for everyone?`)) return;
          try { await axios.delete(api(`/${league.id}`)); navigate('/playoffs'); } catch (e) { alert(errText(e)); }
        }}>Delete league</button>
      </section>
      )}
    </>
  );
}

/** Organizer: every save is backed up; roll the league (draft included) back to any recent moment. */
function Backups({ league, act }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);
  const load = useCallback(() => {
    axios.get(api(`/${league.id}/backups`)).then((r) => { setList(r.data); setError(''); }).catch((e) => setError(errText(e)));
  }, [league.id]);
  useEffect(() => { load(); }, [load, league.updatedAt]);
  const shown = (list || []).slice(0, showAll ? 150 : 8);
  const describe = (b) => (b.status === 'setup' ? `Before the draft · ${b.teams} teams` : `${b.status === 'done' ? 'Draft done' : 'Draft live'} · ${b.picks} picks${b.lastPick ? ` (last: ${b.lastPick})` : ''}`);
  return (
    <section className="playoff-card" id="playoff-backups">
      <h2>Backups</h2>
      <p className="playoff-muted">Every change is saved, and the copy before it is kept as a backup. If something goes wrong (a wrong pick, a cleared draft, a crash), roll back to any moment below. Restoring a live draft restarts the clock for whoever is up.</p>
      {league.draft.picks.length > 0 && <p><button type="button" onClick={() => downloadDraft(league, inApp() || inPlayoffApp()).catch(() => {})}>⬇ Save the picks so far (Excel)</button></p>}
      {error && <p className="playoff-error">{error}</p>}
      {list && !list.length && <p className="playoff-muted">No backups yet. They start with the next change.</p>}
      <ul className="playoff-paylist">
        {shown.map((b) => (
          <li key={b.id}>
            <span>{new Date(b.savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' })} <small>{describe(b)}</small></span>
            <button type="button" onClick={() => { if (window.confirm(`Roll ${league.name} back to ${describe(b)}? Changes after it are replaced (they stay in this backup list).`)) act('restore', { backupId: b.id }, 'Restored from backup.'); }}>Restore</button>
          </li>
        ))}
      </ul>
      {list && list.length > 8 && <button type="button" className="playoff-link" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show fewer' : `Show all ${list.length}`}</button>}
    </section>
  );
}

export default PlayoffsApp;
