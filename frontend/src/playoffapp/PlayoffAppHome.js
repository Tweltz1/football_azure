// Home screen of the Fantasy Playoff Showdown app: your leagues as cards (your place, or "your pick"), join with a
// code and start a league in bottom sheets, and a short how-it-works.
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { useAuth } from '../AuthContext';
import { alertAskDismissed, haptic, inPlayoffApp, shouldAskAlerts, turnOnDraftAlerts } from './native';
import { SITE } from './PlayoffWelcome';
import PlayoffWelcome from './PlayoffWelcome';
import PullRefresh from './PullRefresh';
import { useLovingPrompt } from './loving';
import { ChevronRight, EyeIcon, PersonIcon, PlusIcon, TicketIcon, TrophyIcon } from './icons';

const api = (path) => `${API_BASE_URL}/playoff${path}`;
const errText = (e) => (typeof e?.response?.data === 'string' && e.response.data) || e?.message || 'Something went wrong.';

const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd']; const v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const TILE_COLORS = ['#3e63dd', '#6e56cf', '#30a46c', '#f76b15', '#e5484d', '#0e7490'];
const tileFor = (id) => TILE_COLORS[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % TILE_COLORS.length];

function draftWhen(iso) {
  const t = Date.parse(iso || '');
  if (!t) return '';
  const d = new Date(t);
  const day = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: d.getMinutes() ? '2-digit' : undefined });
  return `${day}, ${time}`;
}

// Leagues screen: a second place to turn on alerts, for people who said "Not now" inside a league (or never
// opened one). Same pacing as the ask in the league (playoffapp/native.js), sooner when a draft is a day away.
function AlertsRow({ draftMs }) {
  const [show, setShow] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => {
    let live = true;
    shouldAskAlerts(draftMs).then((yes) => { if (live) setShow(yes); });
    return () => { live = false; };
  }, [draftMs]);
  if (!show) return null;
  const turnOn = async () => {
    const r = await turnOnDraftAlerts();
    if (r.ok) { haptic('success'); setShow(false); } else setNote(r.reason || 'Alerts are off in Settings.');
  };
  return (
    <div className="pa-alerts-row" role="group" aria-label="Draft alerts">
      <span><strong>Get a tap when it's your pick</strong><small>{note || 'Draft start, your turn on the clock, and @mentions.'}</small></span>
      <button type="button" className="pa-btn pa-btn-gold" onClick={turnOn}>Turn on</button>
      <button type="button" className="pa-alerts-later" onClick={() => { alertAskDismissed(); setShow(false); }}>Not now</button>
    </div>
  );
}

function LeagueCard({ l }) {
  const tile = tileFor(l.id);
  let badge = null;
  let line;
  if (l.status === 'live') {
    line = `Live · pick ${Math.min((l.picksMade || 0) + 1, l.totalPicks || 1)} of ${l.totalPicks || '?'}`;
    badge = l.myTurn ? <span className="pa-badge is-turn">Your pick</span> : <span className="pa-badge is-live">Live</span>;
  } else if (l.status === 'done') {
    line = l.myTeam || 'Drafted · playoffs on';
    if (l.myPlace) badge = <span className="pa-badge is-place"><strong>{ordinal(l.myPlace)}</strong><small>{l.myPoints} pts</small></span>;
  } else {
    const when = draftWhen(l.draftStartAt) || l.draftAt;
    line = when ? `Draft ${when}` : 'Draft day not set yet';
  }
  return (
    <li>
      <Link to={`/playoffs/${l.id}`} className={`pa-league${l.myTurn ? ' is-turn' : ''}`} onClick={() => haptic('light')}>
        <span className="pa-league-tile" style={{ background: tile }} aria-hidden="true">{initials(l.name.replace(/^DEMO:\s*/i, ''))}</span>
        <span className="pa-league-main">
          <strong>{l.featured && <em className="pa-demo-tag">Demo</em>}{l.name.replace(/^DEMO:\s*/i, '')}</strong>
          <small>{line}</small>
          <small className="pa-league-meta">{l.teams} teams{l.isCommissioner ? ' · You run it' : ''}{l.featured ? ' · View only' : ''}</small>
          {l.slots && (
            <span className="pa-fill" aria-label={`${(l.myPositions || []).length} of ${l.slots.length} roster spots filled`}>
              {l.slots.map((s, i) => { const p = (l.myPositions || [])[i]; return <i key={i} className={p ? `pos-${p.toLowerCase()}` : ''} />; })}
            </span>
          )}
        </span>
        {badge}
        <ChevronRight size={18} className="pa-chev" />
      </Link>
    </li>
  );
}

function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { const input = ref.current && ref.current.querySelector('input'); if (input) setTimeout(() => input.focus(), 250); }, []);
  return (
    <div className="pa-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="pa-sheet-scrim" aria-label="Close" onClick={onClose} />
      <div className="pa-sheet" ref={ref}>
        <span className="pa-sheet-handle" aria-hidden="true" />
        <div className="pa-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="pa-text-btn" onClick={onClose}>Cancel</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// "Send feedback": an idea or a problem, saved and emailed to support (supabase/functions/_shared/playoffFeedback.ts).
let appVersion; // the iPhone app's version from app-build.json (website: none)
function readAppVersion() {
  if (!inPlayoffApp()) return Promise.resolve(null);
  if (appVersion === undefined) {
    appVersion = fetch('/app-build.json').then((r) => (r.ok ? r.json() : null)).then((b) => (b && b.version) || null).catch(() => null);
  }
  return appVersion;
}

export function FeedbackForm({ leagues, onDone }) {
  const [kind, setKind] = useState('idea');
  const [message, setMessage] = useState('');
  const [leagueId, setLeagueId] = useState(leagues.length === 1 ? leagues[0].id : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const text = message.trim();
  const send = async (event) => {
    event.preventDefault();
    if (text.length < 3 || busy) return;
    setBusy(true); setError('');
    try {
      await axios.post(api('/feedback'), { kind, message: text, leagueId: leagueId || undefined, appVersion: (await readAppVersion()) || undefined });
      haptic('success');
      setSent(true);
    } catch (e) { setError(errText(e)); haptic('error'); }
    setBusy(false);
  };
  if (sent) {
    return (
      <div className="pa-sheet-form">
        <p className="pa-feedback-thanks">Thanks, we got it. We read every message and reply by email when we have a question or a fix.</p>
        <button type="button" className="pa-btn pa-btn-gold" onClick={onDone}>Done</button>
      </div>
    );
  }
  return (
    <form onSubmit={send} className="pa-sheet-form pa-feedback">
      <div className="pa-segment pa-feedback-kind" role="radiogroup" aria-label="Type of feedback">
        {[['idea', 'Idea'], ['problem', 'Problem']].map(([k, label]) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? 'is-on' : ''} onClick={() => { if (kind !== k) { haptic('select'); setKind(k); } }}>{label}</button>
        ))}
      </div>
      <label htmlFor="pa-feedback-text">{kind === 'idea' ? 'What should we add?' : 'What went wrong?'}</label>
      <textarea id="pa-feedback-text" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={5}
        placeholder={kind === 'idea' ? 'A feature you want, or something that would make your league better' : 'What you tapped, what you expected, and what happened instead'} />
      {!!leagues.length && (
        <>
          <label htmlFor="pa-feedback-league">League</label>
          <select id="pa-feedback-league" value={leagueId} onChange={(e) => setLeagueId(e.target.value)}>
            <option value="">Not about one league</option>
            {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </>
      )}
      {error && <p className="pa-error" role="alert">{error}</p>}
      <button type="submit" className="pa-btn pa-btn-gold" disabled={busy || text.length < 3}>{busy ? 'Sending…' : 'Send'}</button>
    </form>
  );
}

export default function PlayoffAppHome() {
  const { user } = useAuth() || {};
  const navigate = useNavigate();
  const [leagues, setLeagues] = useState(null);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(null); // 'join' | 'create' | 'feedback'
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => axios.get(api('')).then((r) => { setLeagues(r.data); setError(''); }).catch((e) => { setLeagues((old) => old || []); setError(errText(e)); });
  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30000);
    return () => clearInterval(t);
  }, []);

  const open = (which) => { haptic('select'); setSheet(which); setError(''); };
  const join = async (event) => {
    event.preventDefault();
    const text = code.trim();
    if (!text) return;
    const byLink = /\/playoffs\/([a-z0-9]{6,40})\/?(?:[?#].*)?$/i.exec(text);
    if (byLink && byLink[1].toLowerCase() !== 'join') { navigate(`/playoffs/${byLink[1].toLowerCase()}?join=1`); return; }
    // A team invite link keeps its team token: .../join/CODE/TOKEN.
    const [, linkCode, invite] = /\/join\/([a-z0-9-]+)(?:\/([a-z0-9]+))?/i.exec(text) || [null, text];
    const clean = linkCode.replace(/[^a-z0-9]/gi, '');
    haptic('medium');
    navigate(`/playoffs/join/${encodeURIComponent(clean)}${invite ? `/${invite}` : ''}`);
  };
  const create = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const r = await axios.post(api(''), { name: name.trim() });
      haptic('success');
      navigate(`/playoffs/${r.data.id}`);
    } catch (e) { setError(errText(e)); setBusy(false); haptic('error'); }
  };

  const mine = (leagues || []).filter((l) => !l.featured);
  const demos = (leagues || []).filter((l) => l.featured);
  const myTurn = mine.find((l) => l.myTurn);
  const first = String(user?.displayName || '').split(/\s/)[0];
  // Ask for an App Store review only here, with a league already joined and nothing else going on.
  // The soonest draft that hasn't started, for pacing the alerts ask.
  const nextDraft = mine.filter((l) => l.status === 'setup').map((l) => Date.parse(l.draftStartAt || '')).filter((t) => t > Date.now()).sort((x, y) => x - y)[0] || null;
  const loving = useLovingPrompt(!!user && !!mine.length && !myTurn && !sheet);
  // A guest who came in through the demo league and tapped back to Leagues: sign in first.
  if (!user) return <PlayoffWelcome />;

  return (
    <div className="pa-screen pa-home">
      <PullRefresh onRefresh={load} />
      <header className="pa-largetitle">
        <div>
          <p className="pa-kicker">{first ? `Hey ${first}` : <Link to="/playoffs/account" className="pa-kicker-link">Hey there, add your name</Link>}</p>
          <h1>Leagues</h1>
        </div>
        <Link to="/playoffs/account" className="pa-avatar-btn" aria-label="Account and settings" onClick={() => haptic('select')}>
          {user?.displayName || user?.userDetails ? initials(user.displayName || user.userDetails) : <PersonIcon size={20} />}
        </Link>
      </header>

      {myTurn && (
        <Link to={`/playoffs/${myTurn.id}`} className="pa-turn-banner" onClick={() => haptic('medium')}>
          <span className="pa-turn-dot" aria-hidden="true" />
          <span><strong>You're on the clock</strong><small>{myTurn.name}</small></span>
          <span className="pa-turn-go">Pick now</span>
        </Link>
      )}

      {!myTurn && !!mine.length && <AlertsRow draftMs={nextDraft} />}

      {error && !sheet && <p className="pa-error" role="alert">{error}</p>}

      <section className="pa-section">
        {leagues === null && (
          <ul className="pa-leagues" aria-busy="true">{[0, 1].map((i) => <li key={i}><span className="pa-league pa-skeleton" /></li>)}</ul>
        )}
        {leagues && !mine.length && (
          <div className="pa-empty">
            <span className="pa-empty-icon"><TrophyIcon size={30} /></span>
            <h2>No leagues yet</h2>
            <p>Join your group with the code from your organizer, or start a league and invite them.</p>
          </div>
        )}
        {!!mine.length && <ul className="pa-leagues">{mine.map((l) => <LeagueCard key={l.id} l={l} />)}</ul>}
      </section>

      <div className="pa-actions">
        <button type="button" className="pa-action" onClick={() => open('join')}>
          <span className="pa-action-icon"><TicketIcon size={22} /></span>
          <strong>Join a league</strong><small>Got a code?</small>
        </button>
        <button type="button" className="pa-action" onClick={() => open('create')}>
          <span className="pa-action-icon is-gold"><PlusIcon size={22} /></span>
          <strong>Start a league</strong><small>You run the draft</small>
        </button>
      </div>

      {!!demos.length && (
        <section className="pa-section">
          <h2 className="pa-section-title"><EyeIcon size={16} /> Look around</h2>
          <ul className="pa-leagues">{demos.map((l) => <LeagueCard key={l.id} l={l} />)}</ul>
        </section>
      )}

      <section className="pa-section">
        <h2 className="pa-section-title">How it works</h2>
        <ol className="pa-how">
          <li><strong>Get your league together.</strong> The organizer starts it and shares a 6-letter code.</li>
          <li><strong>Draft once the playoff field is set.</strong> 9 picks in snake order: QB, RB, 2 WR, TE, 2 FLEX, K and DEF, all from playoff teams.</li>
          <li><strong>Score every round.</strong> Your players earn points each game they play. When their team is out, they're done.</li>
          <li><strong>Most points after the Super Bowl wins.</strong> Plus weekly challenges along the way.</li>
        </ol>
      </section>

      <section className="pa-section">
        <div className="pa-group">
          <Link to="/playoffs/account" className="pa-row pa-row-link" onClick={() => haptic('select')}>
            <span className="pa-row-main"><strong>Account and settings</strong><small>Your name, light or dark, alerts, sign out</small></span>
            <ChevronRight size={18} />
          </Link>
          <button type="button" className="pa-row pa-row-link pa-row-plain" onClick={() => open('feedback')}>
            <span className="pa-row-main"><strong>Send feedback</strong><small>Ideas to add or problems you're having</small></span>
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      {!inPlayoffApp() && (
        <p className="pa-web-foot"><a href="/">Hood League</a> · <a href={`${SITE}/privacy.html`}>Privacy</a> · <a href={`${SITE}/terms.html`}>Terms</a></p>
      )}

      {loving.open && !sheet && (
        <Sheet title="Loving Fantasy Playoff Showdown?" onClose={loving.close}>
          <div className="pa-sheet-form">
            <p className="pa-hint">We're Weltzcraft Studios, a brand-new little studio, and a quick review really helps other leagues find the app. It takes about ten seconds.</p>
            <button type="button" className="pa-btn pa-btn-gold" onClick={loving.review}>Leave a review</button>
            <button type="button" className="pa-btn" onClick={loving.close}>Close</button>
          </div>
        </Sheet>
      )}
      {sheet === 'feedback' && (
        <Sheet title="Send feedback" onClose={() => setSheet(null)}>
          <FeedbackForm leagues={mine} onDone={() => setSheet(null)} />
        </Sheet>
      )}
      {sheet === 'join' && (
        <Sheet title="Join a league" onClose={() => setSheet(null)}>
          <form onSubmit={join} className="pa-sheet-form">
            <label htmlFor="pa-code">League code</label>
            <input id="pa-code" className="pa-code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="K7QP3M" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={80} />
            <p className="pa-hint">Your organizer can find it on the league's Home tab. A league link works too.</p>
            <button type="submit" className="pa-btn pa-btn-gold" disabled={!code.trim()}>Find my league</button>
          </form>
        </Sheet>
      )}
      {sheet === 'create' && (
        <Sheet title="Start a league" onClose={() => setSheet(null)}>
          <form onSubmit={create} className="pa-sheet-form">
            <label htmlFor="pa-name">League name</label>
            <input id="pa-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="The Family Playoff League" maxLength={80} />
            <p className="pa-hint">You'll be the organizer: pick the playoff teams, add people, and run the draft.</p>
            {error && <p className="pa-error" role="alert">{error}</p>}
            <button type="submit" className="pa-btn pa-btn-gold" disabled={busy || !name.trim()}>{busy ? 'Creating…' : 'Create league'}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
