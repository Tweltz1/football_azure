import React, { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import Person from '../party/Person';
import { randomLook, seasonCostume } from '../party/look';
import { CLASSES } from '../dnd/rules';
import { HOOD_GAMES_PATH, inGamesApp, siteOrigin } from '../native/gamesApp';
import { currentUser, firstName, signInWithGoogle, signOutHere } from '../party/account';
import '../party/party.css';
import './hood.css';
import StudioCredit from '../components/StudioCredit';
import MoreFromWeltzcraft from '../components/MoreFromWeltzcraft';
import DeleteAccount from '../components/DeleteAccount';
import { themeInfo, fontsHref } from '../party/season';
import ThemeSky from '../party/ThemeSky';
import { HOLIDAY_GAME } from '../party/games/meta';
import AppleSignIn from '../party/AppleSignIn';

const THEME = themeInfo();

const PLACES = [
  {
    href: '/games-night',
    icon: THEME.icon,
    name: 'Games Night',
    blurb: THEME.id !== 'spooky'
      ? `${THEME.party} for one TV and up to 12 phones: ${THEME.quiz.title}, ${THEME.mash.title}, Last Candle and more.`
      : 'Party games for one TV and up to 12 phones: Last Candle, Fright Quiz, Who’s Behind the Mask? and more.',
    tone: 'is-party',
  },
  {
    href: '/dnd',
    icon: '🐉',
    name: 'Hood Quest',
    blurb: 'Fantasy tabletop quests on the TV with an AI narrator. Heroes and the DM join on their phones.',
    tone: 'is-quest',
  },
  {
    href: '/cards',
    icon: '🃏',
    name: 'Card Table',
    blurb: '500 and Dirty Clubs on your phones, with voice chat, saved games and stats.',
    tone: 'is-cards',
  },
  {
    href: '/games',
    icon: '🕹️',
    name: 'Draft Games',
    blurb: 'The mini-games from the draft lobby. Jump straight in, or sign in to get on the leaderboards.',
    tone: 'is-arcade',
  },
  {
    href: '/',
    icon: '🏈',
    name: 'Hood League',
    blurb: 'The website: leagues, auction drafts, rankings, start/sit and draft history.',
    tone: 'is-league',
  },
];

// No TV or no group: things one phone can do right now.
const NOW = [
  { href: '/daily', icon: '🧠', name: 'Daily 5', blurb: 'Five questions a day, the same for everyone. Keep your streak going.' },
  { href: '/pass-play', icon: '📱', name: 'Pass the phone', blurb: '2 to 8 players on one phone, no TV. Everyone gets their own question.' },
  { href: '/my-questions', icon: '✏️', name: 'Make your own questions', blurb: 'Inside jokes and family trivia, mixed into the quiz on the TV.' },
];

function PlayNow() {
  return (
    <section className="hg-now" aria-label="Play right now">
      <h2>Play right now, no TV needed</h2>
      <div className="hg-places">
        {NOW.map((p) => (
          <a key={p.href} className="lch-card hg-card is-party" href={p.href}>
            <span className="lch-icon" aria-hidden="true">{p.icon}</span>
            <b>{p.name}</b>
            <small>{p.blurb}</small>
          </a>
        ))}
      </div>
    </section>
  );
}

// The "start a game in 30 seconds" strip: pick one, open it on the TV, phones join with the code.
const QUICK = [
  { id: 'quiz', icon: THEME.quiz.emoji, name: THEME.quiz.title, who: '1 to 12 players', href: '/party?game=quiz' },
  { id: 'mash', icon: THEME.mash.emoji, name: THEME.mash.title, who: '3 to 12 players', href: '/party?game=mash' },
  { id: 'candle', icon: '🕯️', name: 'Last Candle', who: '1 to 12, team up', href: '/party?game=candle' },
  { id: 'mask', icon: '🎭', name: 'Behind the Mask', who: '3 to 12 players', href: '/party?game=mask' },
  { id: 'cards', icon: '🃏', name: 'Card Table', who: '500 or Dirty Clubs', href: '/cards' },
];
// This holiday's own game goes first while it's on.
if (HOLIDAY_GAME) QUICK.unshift({ id: HOLIDAY_GAME.id, icon: HOLIDAY_GAME.emoji, name: HOLIDAY_GAME.title, who: '1 to 12 players', href: `/party?game=${HOLIDAY_GAME.id}` });

function JoinQr({ text }) {
  const svg = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
  }, [text]);
  return <div className="hg-qr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function QuickStart() {
  const [pick, setPick] = useState(QUICK[0]);
  const [smallGroup, setSmallGroup] = useState(false);
  const games = smallGroup ? QUICK.filter((g) => !['mash', 'mask', 'cards'].includes(g.id)) : QUICK;
  const surprise = () => {
    const others = games.filter((g) => g.id !== pick.id);
    if (others.length) setPick(others[Math.floor(Math.random() * others.length)]);
  };
  const host = siteOrigin().replace(/^https?:\/\//, '');
  const tvUrl = `${host}${pick.href}`;
  return (
    <section className="hg-quick" aria-label="Start a game in 30 seconds">
      <h2>Start a game in 30 seconds</h2>
      <div className="hg-quick-picks">
        <button type="button" aria-pressed={smallGroup} className={smallGroup ? 'on' : ''} onClick={() => {
          if (!smallGroup && ['mash', 'mask', 'cards'].includes(pick.id)) setPick(QUICK[0]);
          setSmallGroup(!smallGroup);
        }}>For 1–2 players</button>
        <button type="button" onClick={surprise}>Choose for us</button>
      </div>
      <div className="hg-quick-picks" role="radiogroup" aria-label="Pick a game">
        {games.map((g) => (
          <button key={g.id} type="button" role="radio" aria-checked={pick.id === g.id} className={pick.id === g.id ? 'on' : ''} onClick={() => setPick(g)}>
            <span aria-hidden="true">{g.icon}</span> {g.name}
          </button>
        ))}
      </div>
      <p aria-live="polite"><strong>{pick.name}</strong> · {pick.who}</p>
      {pick.id === 'cards' ? (
        <p>Play on your phones without a TV. <a href={pick.href}>Open Card Table</a> and choose 500 or Dirty Clubs.</p>
      ) : (
      <ol className="hg-quick-steps">
        <li>
          <b>Open it on the TV or a laptop.</b> Go to <code>{tvUrl}</code>, or <a href={pick.href}>start it on this screen</a>.
        </li>
        <li>
          <b>The TV shows a room code.</b> Everyone scans this code or goes to <code>{host}/play</code> on their phone and types it in.
          <JoinQr text={`${siteOrigin()}/play`} />
        </li>
        <li><b>Pick a character and play.</b> No app or sign-in needed.</li>
      </ol>
      )}
    </section>
  );
}

/** Weltzcraft Games: one front door for the party games, Hood Quest and the Hood League website. */
export default function HoodGamesHub() {
  const [looks] = useState(() => [
    { ...randomLook(), costume: seasonCostume(0) },
    { ...randomLook(), ...CLASSES.wizard.look, costume: 0 },
    { ...randomLook(), costume: 0 },
    { ...randomLook(), ...CLASSES.fighter.look, costume: 0 },
    { ...randomLook(), costume: seasonCostume(1) },
  ]);

  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    currentUser().then((u) => { setUser(u); setChecked(true); });
  }, []);

  useEffect(() => {
    document.title = 'Weltzcraft Games';
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontsHref();
    document.head.appendChild(link);
    return () => link.remove();
  }, []);

  return (
    <div className="lcp lch hg">
      <ThemeSky />
      {!inGamesApp() && <a className="lch-back" href="/">← Hood League</a>}
      <p className="lch-kicker">Weltzcraft Studios presents</p>
      <h1 className="lc-title hg-title">Weltzcraft Games</h1>
      <p className="lch-sub">Party games, tabletop quests and the league, all in one place.</p>
      <div className="lch-crew">{looks.map((l, i) => <Person key={i} look={l} pose={i === 2 ? 'wave' : 'stand'} className={`lc-bob lc-d${i % 4}`} />)}</div>
      <QuickStart />
      <PlayNow />
      {/* The game cards show right away; only the account box waits for the sign-in check. */}
      <div className="hg-places">
        {PLACES.map((p) => (
          <a key={p.href} className={`lch-card hg-card ${p.tone}`} href={p.href}>
            <span className="lch-icon" aria-hidden="true">{p.icon}</span>
            <b>{p.name}</b>
            <small>{p.blurb}</small>
          </a>
        ))}
      </div>
      {checked && (
        <div className="lch-account">
          {user ? (
            <>
              <span>Signed in as <b>{firstName(user) || user.email}</b>. Every game starts with your name (you can still change it) and saves your characters, heroes and scores.</span>
              <button type="button" className="lcp-link" onClick={() => signOutHere().then(() => setUser(null))}>Sign out</button>
              <DeleteAccount app="games" onDeleted={() => setUser(null)} />
            </>
          ) : (
            <>
              <button type="button" className="lcp-google" onClick={() => signInWithGoogle(`${siteOrigin()}${HOOD_GAMES_PATH}`)}>
                <span className="lcp-g">G</span> Sign in with Google
              </button>
              <AppleSignIn />
              <span>Sign in once here and it counts for every game: your name is filled in for you, and characters, heroes and scores save to your account. Or just play as a guest.</span>
            </>
          )}
        </div>
      )}
      <p className="lch-sub" style={{ fontSize: 13 }}>
        By playing you agree to the <a href="/terms.html">Terms</a>. See the <a href="/privacy.html">Privacy Policy</a>.
      </p>
      <MoreFromWeltzcraft current="games" />
      <StudioCredit />
    </div>
  );
}
