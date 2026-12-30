import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { shareListing } from './share';
import { useJunk } from './JunkApp';
import {
  answerMoreTime, askMoreTime, blockUser, cancelClaim, claimItem, deleteItem, finishClaim, getItem, holdClaim, releaseClaim, reportItem, updateItem,
} from './junkApi';
import { categoryIcon, categoryLabel, clockTime, conditionLabel, distanceLabel, handoffLabel, locate, timeAgo } from './device';
import PieceThumb from './PieceThumb';
import { ContactSheet, MemberCard, SafetyTipsSheet, SpotCard, TrustLine, shareTrip, tipsSeen } from './Safety';
import { IconBack, IconBox, IconCar, IconChat, IconCheck, IconEdit, IconFlag, IconShare, IconSparkle, IconSprout, IconTrash } from './icons';
import { FOUNDER_SLOTS } from './badges';
import { HaulerCard } from './Plus';
import { alertStatus, turnOnAlerts } from './store';
import { coveredLabel, dryFor, wetLabel } from './rain';

const TREND = { closer: 'getting closer', steady: 'not much closer yet', away: 'heading away', not_started: 'hasn\'t headed out yet' };
/** Close enough to the item to tap "Got it" (the server agrees at 0.6 km). */
const NEAR_KM = 0.6;
/** "Hold it for me" choices, in minutes (on your own, up to 30 minutes after the claim in all). */
const HOLDS = [[15, '15 min'], [30, '30 min']];
/** Longer than that: "Ask for more time", which the poster says yes or no to. */
const ASKS = [[60, '1 hour'], [120, '2 hours'], [240, '4 hours']];
const hoursLabel = (min) => (min < 60 ? `${min} min` : min === 60 ? '1 hour' : `${Math.round(min / 30) / 2} hours`);

/** What's going on with an "I'm on my way" claim, for whoever is looking. */
function TripCard({ claim, onRelease, busy, item, onMoreTime, onLeaveNow, onAnswer }) {
  if (!claim) return null;
  if (claim.mine && !claim.open) {
    if (claim.state === 'picked_up' || claim.state === 'cancelled') return null;
    return (
      <div className="jk-trip-card is-ended" role="status">
        <strong>Your claim was released</strong>
        <span>{claim.reason || 'It\'s up for grabs again.'}</span>
      </div>
    );
  }
  if (!claim.open) return null;
  if (claim.mine) {
    return (
      <div className="jk-trip-card is-mine" role="status">
        <span className="jk-trip-dot" aria-hidden="true"><IconCar size={20} /></span>
        {claim.state === 'arrived' ? (
          <><strong>You made it!</strong><span>Tap Got it once it's in your car.</span></>
        ) : claim.held ? (
          <>
            <strong>Held for you until {clockTime(claim.heldUntil)}</strong>
            <span>Head over by then. {item ? item.ownerName : 'The poster'} knows you're coming a bit later.</span>
            <small>After that you have 5 minutes to get going, or it goes back up for grabs.</small>
            {claim.askMin > 0 && <small>You asked to hold it about {hoursLabel(claim.askMin)} longer. Waiting for {item ? item.ownerName : 'the poster'} to answer.</small>}
            <div className="jk-trip-actions">
              <button type="button" className="jk-link-btn" disabled={busy} onClick={onLeaveNow}>Leaving now</button>
              {(claim.canHold || claim.canAsk) && <button type="button" className="jk-link-btn" disabled={busy} onClick={onMoreTime}>Need more time?</button>}
            </div>
          </>
        ) : (
          <>
            <strong>You're on your way</strong>
            <span>{distanceLabel(claim.km)} · about {claim.etaMin} min · {claim.startBy ? 'waiting for you to head out' : TREND[claim.trend] || 'tracking'}</span>
            {claim.startBy
              ? <small>Start heading over by {clockTime(claim.startBy)}, or it goes back up for grabs. Keep location on for Curbsy.</small>
              : <small>Keep location on for Curbsy. If you stop heading here, the claim is released so someone else can grab it.</small>}
            <div className="jk-trip-actions">
              {claim.startBy && (claim.canHold || claim.canAsk) && <button type="button" className="jk-link-btn" disabled={busy} onClick={onMoreTime}>Need more time?</button>}
              {item && <button type="button" className="jk-link jk-share-trip" onClick={() => shareTrip(item, claim)}>Share my trip with a friend</button>}
            </div>
          </>
        )}
      </div>
    );
  }
  if (claim.forMyItem) {
    return (
      <div className="jk-trip-card" role="status">
        <span className="jk-trip-dot" aria-hidden="true"><IconCar size={20} /></span>
        {claim.state === 'arrived'
          ? <><strong>{claim.claimerName} is there now</strong><span>Mark it taken once it's gone.</span></>
          : claim.held
            ? <><strong>{claim.claimerName} is coming a bit later</strong><span>Heading over around {clockTime(claim.heldUntil)}. If they don't, it goes back up for grabs.</span></>
            : <><strong>{claim.claimerName} is on the way</strong><span>About {claim.etaMin} min · {TREND[claim.trend] || 'on the way'}</span></>}
        <TrustLine card={claim.card} />
        {claim.askMin > 0 && (
          <div className="jk-trip-ask">
            <span>{claim.claimerName} asked you to hold it about {hoursLabel(claim.askMin)} longer.</span>
            <div className="jk-trip-actions">
              <button type="button" className="jk-btn jk-btn-primary" disabled={busy} onClick={() => onAnswer(claim.id, true)}>Hold it</button>
              <button type="button" className="jk-btn" disabled={busy} onClick={() => onAnswer(claim.id, false)}>Say no</button>
            </div>
          </div>
        )}
        <button type="button" className="jk-link-btn" disabled={busy} onClick={onRelease}>Cancel their claim</button>
      </div>
    );
  }
  return (
    <div className="jk-trip-card" role="status">
      <span className="jk-trip-dot" aria-hidden="true"><IconCar size={20} /></span>
      <strong>{claim.state === 'arrived' ? 'Someone is picking it up now' : claim.held ? 'Someone has it on hold' : `Someone's on the way, about ${claim.etaMin} min out`}</strong>
      <span>If they don't make it, it goes back up for grabs.</span>
    </div>
  );
}

/** On a shared listing (first come, first served, or several things): everyone heading over, for the poster. */
function ClaimersCard({ claimers, pieces, onRelease, busy }) {
  if (!claimers || !claimers.length) return null;
  const names = (ids) => (ids && ids.length && pieces.length ? pieces.filter((p) => ids.includes(p.id)).map((p) => p.title).join(', ') : '');
  return (
    <div className="jk-trip-card jk-claimers" role="status">
      <span className="jk-trip-dot" aria-hidden="true"><IconCar size={20} /></span>
      <strong>{claimers.length === 1 ? '1 person is on the way' : `${claimers.length} people are on the way`}</strong>
      <ul>
        {claimers.map((c) => (
          <li key={c.id}>
            <span>
              <b>{c.claimerName}</b>{names(c.pieceIds) ? ` for ${names(c.pieceIds)}` : ''}
              <small>{c.state === 'arrived' ? 'There now' : c.held ? `Heading over around ${clockTime(c.heldUntil)}` : `About ${c.etaMin} min · ${TREND[c.trend] || 'on the way'}`}</small>
              <TrustLine card={c.card} />
            </span>
            <button type="button" className="jk-link-btn" disabled={busy} onClick={() => onRelease(c.id)}>Cancel</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The things in a multi-item post, with what's taken and what someone is coming for. */
function PieceList({ item, myIds, pick, onPick, onToggleTaken, busy }) {
  return (
    <ul className="jk-pieces">
      {item.pieces.map((p) => {
        const mine = myIds.has(p.id);
        const free = !p.gone && (item.firstCome || !p.held || mine);
        const state = p.gone ? 'Taken' : mine ? 'You\'re coming for this' : p.held ? (item.firstCome ? 'Someone\'s heading over' : 'Someone\'s on the way') : '';
        return (
          <li key={p.id} className={p.gone ? 'is-gone' : p.held && !item.firstCome && !mine ? 'is-held' : ''}>
            <PieceThumb url={p.box ? item.photos[p.photo] || item.photos[0] : null} box={p.box} category={p.category} />
            <span className="jk-piece-text">
              <b>{p.title}</b>
              <small>{categoryIcon(p.category)} {categoryLabel(p.category)}{state ? ` · ${state}` : ''}</small>
            </span>
            {onToggleTaken && (
              <button type="button" className={`jk-chip jk-chip-small${p.gone ? ' is-on' : ''}`} disabled={busy} onClick={() => onToggleTaken(p)}>
                {p.gone ? 'Taken' : 'Mark taken'}
              </button>
            )}
            {onPick && free && !mine && (
              <input type="checkbox" className="jk-piece-pick" checked={pick.has(p.id)} onChange={() => onPick(p.id)} aria-label={`Pick ${p.title}`} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Rain or snow on the way for something left outside, and whether the poster covered it. */
function RainCard({ item, busy, onCovered }) {
  const up = item.status === 'available' || item.status === 'pending';
  if (up && item.covered) {
    return (
      <div className="jk-rain" role="status">
        <p><strong>{coveredLabel(item.covered)}.</strong></p>
        <p className="jk-muted">{item.mine ? 'Neighbors can see it\'s covered.' : `${item.ownerName} covered it ${timeAgo(item.covered.at)}.`}</p>
        {item.mine && <button type="button" className="jk-link" disabled={busy} onClick={() => onCovered(false)}>Not covered anymore</button>}
      </div>
    );
  }
  const label = up ? wetLabel(item.wet) : '';
  if (!label) return null;
  return (
    <div className="jk-rain" role="status">
      <p><strong>{label}</strong>{dryFor(item.wet) ? `. ${dryFor(item.wet)}.` : '.'}</p>
      {item.mine && (
        <>
          <p className="jk-muted">Cover it up or bring it in if you can.</p>
          <button type="button" className="jk-btn jk-full" disabled={busy} onClick={() => onCovered(true)}>It's covered now</button>
        </>
      )}
    </div>
  );
}

/** On your own listing: turn on phone alerts for messages, pickups and (left outside) rain. Gone once they're on. */
function PickupAlertsCard({ item }) {
  const [alerts, setAlerts] = useState('none');
  const [note, setNote] = useState('');
  const offer = item.mine && (item.status === 'available' || item.status === 'pending');
  useEffect(() => { if (offer) alertStatus().then(setAlerts); }, [offer]);
  const what = item.outside ? 'someone messages you or is on the way, or rain is coming' : 'someone messages you or is on the way';
  if (!note && !(offer && (alerts === 'ask' || alerts === 'denied'))) return null;
  const turnOn = async () => {
    const r = await turnOnAlerts();
    setNote(r.ok ? `Done. We'll tell you when ${what}.` : r.reason);
    if (r.ok) setAlerts('granted');
  };
  return (
    <div className="jk-rain" role="status">
      {note ? <p className="jk-muted">{note}</p> : (
        <>
          <p><strong>Know when someone's coming.</strong> Get an alert when {what}.</p>
          <button type="button" className="jk-link" onClick={turnOn}>Turn on alerts</button>
        </>
      )}
    </div>
  );
}

const REPORT_REASONS = ['Not free / asking for money', 'Spam or scam', 'Offensive or unsafe', 'Not allowed (weapons, drugs, animals…)', 'Already gone'];

export function BackButton({ to = '/junk' }) {
  const navigate = useNavigate();
  const back = () => {
    if (window.history.length > 1 && window.history.state && window.history.state.idx > 0) navigate(-1);
    else navigate(to);
  };
  return <button type="button" className="jk-icon-btn jk-back" onClick={back} aria-label="Back"><IconBack /></button>;
}

export default function ItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { me, spot, askSignIn, trip, setTrip } = useJunk();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);
  const track = useRef(null);
  // Arrows for computers (no swipe): scroll the photo strip one photo over.
  const goPhoto = (n) => { const el = track.current; if (el) el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }); };
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(null); // 'report' | 'confirm-delete' | 'claim' | 'hold'
  const [notice, setNotice] = useState('');
  // The status before the poster's last Taken / Pending tap, so the notice can offer Undo.
  const [undo, setUndo] = useState(null);
  // Right after posting: offer to share it (every shared listing is an ad for Curbsy).
  const location = useLocation();
  const justPosted = Boolean(location.state?.justPosted);
  const newFounder = location.state?.newFounder || null;
  const share = async () => {
    const how = await shareListing(item);
    if (how === 'copied') setNotice('Link copied. Paste it in a text or a Facebook group.');
  };
  const [pick, setPick] = useState(() => new Set()); // things picked on a multi-item post

  // Loaded again on signing in (or out), so what's yours and your own trip show up.
  const meId = me ? me.userId : null;
  useEffect(() => {
    let live = true;
    getItem(id, spot).then((it) => { if (live) setItem(it); }).catch((err) => { if (live) setError(err.message); });
    return () => { live = false; };
    // The distance only needs the first spot we had.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, meId]);

  // My own trip to this item (kept live by the app shell), else whatever claim the item came with.
  const myTrip = item && trip && trip.claim && trip.claim.itemId === item.id ? trip.claim : null;
  const claim = myTrip || (item && item.claim);
  const claimOpen = !!(claim && claim.open);
  // Several people can be on the way: a first come, first served listing, or a post of several things.
  const pieces = (item && item.pieces) || [];
  const multiItem = pieces.length > 0;
  const shared = !!(item && (item.firstCome || multiItem));
  const othersOnTheWay = item ? Math.max(0, (item.onTheWay || 0) - (claimOpen && claim.mine ? 1 : 0)) : 0;
  const myIds = new Set(claimOpen && claim.mine ? (claim.pieceIds && claim.pieceIds.length ? claim.pieceIds : pieces.map((p) => p.id)) : []);
  const freePieces = pieces.filter((p) => !p.gone && (item.firstCome || !p.held) && !myIds.has(p.id));
  const reload = () => getItem(id, spot).then(setItem).catch(() => {});

  // The poster (and anyone looking) sees the trip move along.
  const watching = !!(item && ((item.claim && item.claim.open && !myTrip) || item.onTheWay > 0));
  useEffect(() => {
    if (!watching) return undefined;
    const t = window.setInterval(() => { getItem(id, spot).then(setItem).catch(() => {}); }, 20000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watching, id]);

  // which: on a multi-item post, the ids picked (leave out to take everything that's left).
  // The first time, safety tips come before the trip starts.
  const [tipsFor, setTipsFor] = useState(null);
  const [appealing, setAppealing] = useState(false);
  const startClaim = async (which, holdMin, askMin) => {
    if (!tipsSeen()) { setMenu(null); setTipsFor({ which, holdMin, askMin }); return; }
    setMenu(null);
    setBusy(true);
    setNotice('');
    try {
      const here = await locate();
      const res = await claimItem(item.id, here, which, holdMin, askMin);
      setItem({ ...item, claim: res.claim });
      setTrip({ claim: res.claim, item });
      setPick(new Set());
      setNotice(res.claim && res.claim.askMin
        ? `Held for you until ${clockTime(res.claim.heldUntil)}. We asked ${item.ownerName} if they can hold it longer.`
        : res.claim && res.claim.held
        ? `Held for you until ${clockTime(res.claim.heldUntil)}. We asked ${item.ownerName} to hold it.`
        : 'Claimed! We let the poster know you\'re coming. Drive safe.');
      reload();
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  // "Need more time?" (minutes) or "Leaving now" (0).
  const changeHold = async (holdMin) => {
    setMenu(null);
    setBusy(true);
    try {
      const res = await holdClaim(holdMin);
      setTrip({ claim: res.claim, item });
      setNotice(res.claim.held ? `Held for you until ${clockTime(res.claim.heldUntil)}. We let ${item.ownerName} know.` : 'Drive safe!');
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  // "Ask for more time": the poster says yes or no.
  const askTime = async (min) => {
    setMenu(null);
    setBusy(true);
    try {
      const res = await askMoreTime(min);
      setTrip({ claim: res.claim, item });
      setNotice(`We asked ${item.ownerName} to hold it about ${hoursLabel(min)} longer. We'll let you know what they say.`);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  // The poster's answer to that.
  const answerAsk = async (claimId, yes) => {
    setBusy(true);
    try {
      const next = await answerMoreTime(item.id, claimId, yes);
      setItem((prev) => ({ ...prev, ...next }));
      setNotice(yes ? 'Done. We let them know you\'ll hold it.' : 'Okay. We let them know.');
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancelTrip = async () => {
    setBusy(true);
    try {
      const res = await cancelClaim();
      setTrip(res.claim ? { claim: res.claim, item } : null);
      setItem({ ...item, claim: null });
      setNotice('Trip cancelled. It\'s up for grabs again.');
      reload();
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  const gotIt = async () => {
    setBusy(true);
    try {
      const res = await finishClaim();
      setTrip({ claim: res.claim, item });
      if (shared) {
        setItem({ ...item, claim: null });
        setNotice(multiItem ? 'Enjoy! Those are marked as taken.' : 'Enjoy!');
        reload();
      } else {
        setItem({ ...item, status: 'gone', claim: null });
        setNotice('Enjoy! It\'s marked as taken.');
      }
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  const release = async (claimId) => {
    setBusy(true);
    try {
      const next = await releaseClaim(item.id, typeof claimId === 'string' ? claimId : undefined);
      setItem((prev) => ({ ...prev, ...next }));
      setNotice('Released. It\'s up for grabs again.');
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (status, isUndo) => {
    const before = item.status;
    setBusy(true);
    try {
      // Keep the distance and member card the page already had (the save answer doesn't repeat them).
      const next = await updateItem(item.id, { status });
      setItem((prev) => ({ ...prev, ...next }));
      setNotice(status === 'gone' ? 'Marked as taken. It\'s off the map.' : status === 'pending' ? 'Marked as pending pickup. Nobody else can claim it.' : 'Back up for grabs.');
      // A slip of the thumb: one tap puts it back the way it was.
      setUndo(!isUndo && before !== status && (status === 'gone' || status === 'pending') ? before : null);
    } catch (err) {
      setNotice(err.message);
      setUndo(null);
    } finally {
      setBusy(false);
    }
  };

  // "It's covered now" on the rain warning (the card itself says it worked).
  const setCovered = async (covered) => {
    setBusy(true);
    setNotice('');
    try {
      const next = await updateItem(item.id, { covered });
      setItem((prev) => ({ ...prev, ...next }));
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  // The poster marks one thing in a multi-item post taken (or back up).
  const toggleTaken = async (piece) => {
    setBusy(true);
    try {
      const next = await updateItem(item.id, { pieces: pieces.map((p) => ({ ...p, gone: p.id === piece.id ? !p.gone : p.gone })) });
      setItem((prev) => ({ ...prev, ...next }));
      setNotice(next.status === 'gone' ? 'Everything\'s taken. It\'s off the map.' : piece.gone ? `${piece.title} is back up for grabs.` : `${piece.title} marked taken.`);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  };

  const togglePick = (pid) => setPick((s) => {
    const next = new Set(s);
    if (next.has(pid)) next.delete(pid); else next.add(pid);
    return next;
  });

  const remove = async () => {
    setBusy(true);
    try {
      await deleteItem(item.id);
      navigate('/junk/me', { replace: true });
    } catch (err) {
      setNotice(err.message);
      setBusy(false);
    }
  };

  const report = async (reason) => {
    setMenu(null);
    try {
      await reportItem(item.id, reason);
      setNotice('Thanks. We\'ll take a look. Listings with several reports are hidden automatically.');
    } catch (err) {
      setNotice(err.message);
    }
  };

  const block = async () => {
    setMenu(null);
    try {
      await blockUser(item.ownerId);
      navigate('/junk', { replace: true });
    } catch (err) {
      setNotice(err.message);
    }
  };

  if (error) {
    return (
      <main className="jk-page">
        <div className="jk-topbar"><BackButton /></div>
        <div className="jk-empty"><div className="jk-empty-art" aria-hidden="true"><IconBox size={34} /></div><h2>Gone already</h2><p className="jk-muted">{error}</p></div>
      </main>
    );
  }
  if (!item) {
    return (
      <main className="jk-page jk-item">
        <div className="jk-gallery jk-skeleton" />
        <div className="jk-item-body"><div className="jk-skeleton-line" /><div className="jk-skeleton-line short" /></div>
      </main>
    );
  }

  const photos = item.photos.length ? item.photos : [null];
  return (
    <main className="jk-page jk-item">
      <div className="jk-gallery">
        <div className="jk-gallery-track" ref={track} onScroll={(e) => setPhoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {photos.map((src, i) => (
            <div className="jk-gallery-slide" key={src || i}>
              {src ? <img src={src} alt={i === 0 ? item.title : ''} /> : <div className="jk-card-nophoto"><IconBox size={48} /></div>}
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <div className="jk-dots" aria-hidden="true">{photos.map((_, i) => <span key={i} className={i === photo ? 'is-on' : ''} />)}</div>
            {photo > 0 && <button type="button" className="jk-gallery-arrow is-prev" onClick={() => goPhoto(photo - 1)} aria-label="Previous photo"><IconBack size={20} /></button>}
            {photo < photos.length - 1 && <button type="button" className="jk-gallery-arrow is-next" onClick={() => goPhoto(photo + 1)} aria-label="Next photo"><IconBack size={20} /></button>}
          </>
        )}
        <div className="jk-gallery-bar">
          <BackButton />
          {item.status !== 'hidden' && (
            <button type="button" className="jk-icon-btn jk-share-btn" onClick={share} aria-label="Share this listing">
              <IconShare />
            </button>
          )}
          {!item.mine && (
            <button type="button" className="jk-icon-btn" onClick={() => (me ? setMenu('report') : askSignIn('Sign in to report a listing.', () => setMenu('report')))} aria-label="Report or block">
              <IconFlag />
            </button>
          )}
        </div>
      </div>

      <section className="jk-item-body">
        <div className="jk-item-tags">
          <span className="jk-free-pill">FREE</span>
          {item.status === 'pending' && <span className="jk-pill jk-pill-warn">Pending pickup</span>}
          {item.status === 'gone' && <span className="jk-pill">Taken</span>}
          {multiItem && <span className="jk-pill">{pieces.filter((p) => !p.gone).length} of {pieces.length} left</span>}
          {item.firstCome && <span className="jk-pill jk-pill-fcfs">First come, first served</span>}
          {shared && othersOnTheWay > 0 && <span className="jk-pill jk-pill-warn">{othersOnTheWay} on the way</span>}
          {item.aiDetected && <span className="jk-pill jk-pill-ai"><IconSparkle size={14} /> Auto-detected</span>}
          <span className="jk-pill">{handoffLabel(item)}</span>
        </div>
        {item.mine && item.status === 'hidden' && (
          <div className="jk-standing" role="status">
            <strong>Hidden after reports</strong>
            <p>Neighbors reported this listing, so it's hidden while a person reviews it. If it follows the rules, ask for a review and we'll put it back up.</p>
            <button type="button" className="jk-btn jk-full" onClick={() => setAppealing(true)}>Ask for a review</button>
          </div>
        )}
        {justPosted && item.mine && item.status === 'available' && (
          <div className="jk-share-card">
            {newFounder && <p className="jk-founder-note"><IconSprout size={18} /> You're Founder #{newFounder}, one of the first {FOUNDER_SLOTS} people to post on Curbsy. The badge shows next to your name.</p>}
            <strong>It's live! Share it to find a taker faster.</strong>
            <p>Post it in a neighborhood Facebook group or text it to a friend. The link shows the photo and what it is, never your address.</p>
            <button type="button" className="jk-btn jk-full" onClick={share}><IconShare size={18} /> Share this listing</button>
            <button type="button" className="jk-link jk-post-another" onClick={() => navigate('/junk/post', { state: { sameSpot: true } })}>Post another from the same spot</button>
          </div>
        )}
        <h1>{item.title}</h1>
        <p className="jk-item-meta">
          {item.km !== undefined && <span>{distanceLabel(item.km)}</span>}
          <span>Posted {timeAgo(item.createdAt)}</span>
          <span>by {item.mine ? 'you' : item.ownerName}</span>
        </p>

        <PickupAlertsCard item={item} />
        <RainCard item={item} busy={busy} onCovered={setCovered} />

        <div className="jk-facts">
          {!multiItem && <div><span className="jk-fact-label">Category</span><span>{categoryIcon(item.category)} {categoryLabel(item.category)}</span></div>}
          <div><span className="jk-fact-label">Condition</span><span>{conditionLabel(item.condition)}</span></div>
        </div>

        {multiItem && (
          <div className="jk-pickup">
            <span className="jk-fact-label">What's in it</span>
            <PieceList item={item} myIds={myIds} pick={pick} busy={busy}
              onPick={!item.mine && item.status === 'available' && !claimOpen ? togglePick : null}
              onToggleTaken={item.mine && item.status !== 'hidden' ? toggleTaken : null} />
          </div>
        )}

        {item.mine && shared
          ? <ClaimersCard claimers={item.claimers} pieces={pieces} busy={busy} onRelease={release} />
          : <TripCard claim={claim} busy={busy} onRelease={release} item={item} onMoreTime={() => setMenu('hold')} onLeaveNow={() => changeHold(0)} onAnswer={answerAsk} />}
        {!item.mine && shared && othersOnTheWay > 0 && !(claimOpen && claim.mine) && (
          <p className="jk-muted jk-fcfs-note">
            {othersOnTheWay === 1 ? '1 person is' : `${othersOnTheWay} people are`} heading over{item.firstCome ? '. First come, first served, so it may go before you get there.' : ' for some of this.'}
          </p>
        )}

        {item.description && <p className="jk-desc">{item.description}</p>}
        {item.pickup && (
          <div className="jk-pickup">
            <span className="jk-fact-label">Pickup</span>
            <p>{item.pickup}</p>
          </div>
        )}
        <SpotCard item={item} />
        {item.mine && (item.status === 'available' || item.status === 'pending') && <HaulerCard item={item} />}
        {!item.mine && item.owner && <MemberCard name={item.ownerName} owner={item.owner} />}
        {item.tags.length > 0 && <p className="jk-taglist">{item.tags.map((t) => <span key={t}>#{t}</span>)}</p>}
        <p className="jk-safety">
          {item.handoff === 'meet' && !item.publicSpot ? 'Meet in a public place in daylight, like a store parking lot. ' : ''}
          Bring a friend for big items, tell someone where you're going, and never send money for free stuff.
        </p>
        {notice && (
          <p className="jk-notice" role="status">
            {notice}
            {undo && item.mine && <> <button type="button" className="jk-link" disabled={busy} onClick={() => setStatus(undo, true)}>Undo</button></>}
          </p>
        )}
      </section>

      <div className="jk-actionbar">
        {item.mine ? (
          <>
            <Link to={`/junk/edit/${item.id}`} className="jk-btn jk-btn-icon" aria-label="Edit"><IconEdit /></Link>
            {item.status !== 'hidden' && (
              <button type="button" className="jk-btn jk-btn-icon" aria-label="Delete listing" disabled={busy} onClick={() => setMenu('confirm-delete')}><IconTrash /></button>
            )}
            {item.status === 'available' && <button type="button" className="jk-btn" disabled={busy} onClick={() => setStatus('pending')}>Pending</button>}
            {/* A listing hidden after reports stays down until a person reviews it (Ask for a review above). */}
            {item.status !== 'available' && item.status !== 'hidden' && (
              <button type="button" className={`jk-btn${item.status === 'gone' ? ' jk-btn-primary jk-grow' : ''}`} disabled={busy} onClick={() => setStatus('available')}>
                {item.status === 'gone' ? 'Mark available again' : 'Available'}
              </button>
            )}
            {item.status === 'available' || item.status === 'pending'
              ? <button type="button" className="jk-btn jk-btn-primary jk-grow" disabled={busy} onClick={() => setStatus('gone')}><IconCheck /> Mark taken</button>
              : item.status === 'hidden' && <button type="button" className="jk-btn jk-btn-danger jk-grow" disabled={busy} onClick={() => setMenu('confirm-delete')}><IconTrash /> Delete</button>}
          </>
        ) : (
          <>
            <button
              type="button"
              className="jk-btn jk-btn-icon"
              aria-label="Message the poster"
              disabled={item.status === 'gone'}
              onClick={() => (me ? navigate(`/junk/chat/${item.id}/${item.ownerId}`) : askSignIn('Sign in to message the person giving this away.', (meId) => { if (meId !== item.ownerId) navigate(`/junk/chat/${item.id}/${item.ownerId}`); }))}
            >
              <IconChat />
            </button>
            {claimOpen && claim.mine ? (
              <>
                <button type="button" className="jk-btn" disabled={busy} onClick={cancelTrip}>Cancel trip</button>
                <button
                  type="button"
                  className="jk-btn jk-btn-primary jk-grow"
                  disabled={busy || (claim.state !== 'arrived' && !(claim.km <= NEAR_KM))}
                  onClick={gotIt}
                >
                  <IconCheck /> Got it
                </button>
              </>
            ) : (
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-grow"
                disabled={busy || item.status !== 'available' || (shared ? multiItem && !freePieces.length : claimOpen)}
                onClick={() => (me ? setMenu('claim') : askSignIn('Sign in to claim it and let the poster know you\'re coming.', (meId) => { if (meId !== item.ownerId) setMenu('claim'); }))}
              >
                <IconCar /> {item.status === 'gone' ? 'Already taken' : item.status === 'pending' ? 'On hold'
                  : multiItem ? (!freePieces.length ? 'All spoken for' : pick.size ? `I'm coming for ${pick.size}` : 'I\'m on my way')
                    : !shared && claimOpen ? 'Someone\'s on the way' : 'I\'m on my way'}
              </button>
            )}
          </>
        )}
      </div>

      {appealing && <ContactSheet appeal itemId={item.id} onClose={() => setAppealing(false)} />}
      {tipsFor && (
        <SafetyTipsSheet
          handoff={item.handoff}
          onDone={() => { const { which, holdMin, askMin } = tipsFor; setTipsFor(null); startClaim(which, holdMin, askMin); }}
          onCancel={() => setTipsFor(null)}
        />
      )}
      {menu === 'report' && (
        <div className="jk-sheet-backdrop" role="presentation" onClick={() => setMenu(null)}>
          <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Report" onClick={(e) => e.stopPropagation()}>
            <h2>What's wrong?</h2>
            <div className="jk-sheet-list">
              {REPORT_REASONS.map((r) => <button type="button" key={r} onClick={() => report(r)}>{r}</button>)}
              <button type="button" className="jk-danger-text" onClick={block}>Block {item.ownerName} (hide all their posts and messages)</button>
            </div>
            <button type="button" className="jk-btn jk-full" onClick={() => setMenu(null)}>Cancel</button>
          </div>
        </div>
      )}
      {menu === 'claim' && (
        <div className="jk-sheet-backdrop" role="presentation" onClick={() => setMenu(null)}>
          <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="I'm on my way" onClick={(e) => e.stopPropagation()}>
            <h2>Heading over now?</h2>
            {multiItem && (
              <PieceList item={item} myIds={myIds} pick={pick} busy={busy} onPick={togglePick} onToggleTaken={null} />
            )}
            <p className="jk-muted">
              {item.firstCome
                ? <>This one is first come, first served: others can head over too, so it may go before you get there. We'll tell {item.ownerName} you're coming.</>
                : <>We'll mark {multiItem ? 'what you pick' : 'it'} as spoken for and tell {item.ownerName} you're coming.</>} Start heading over within 5 minutes.
              Curbsy checks your location during the trip: if you don't get going, turn around, or location goes off, the claim is released so someone else can grab it.
            </p>
            <p className="jk-muted">{item.ownerName} only sees that you're on the way and about when you'll get there, never where you are.</p>
            {multiItem ? (
              <>
                <button type="button" className="jk-btn jk-btn-primary jk-full" disabled={busy || !pick.size} onClick={() => startClaim([...pick])}>
                  <IconCar /> {pick.size ? `Coming for ${pick.size === 1 ? pieces.find((p) => pick.has(p.id))?.title || '1 thing' : `${pick.size} things`}` : 'Tick what you want above'}
                </button>
                <button type="button" className="jk-btn jk-full" disabled={busy || !freePieces.length} onClick={() => startClaim()}>
                  Take it all ({freePieces.length})
                </button>
              </>
            ) : (
              <button type="button" className="jk-btn jk-btn-primary jk-full" disabled={busy} onClick={() => startClaim()}><IconCar /> I'm on my way</button>
            )}
            <div className="jk-hold">
              <p className="jk-muted">Can't leave yet? Hold {multiItem ? (pick.size ? 'what you ticked' : 'all of it') : 'it'} for</p>
              <div className="jk-hold-row">
                {HOLDS.map(([m, label]) => (
                  <button type="button" key={m} className="jk-btn" disabled={busy || (multiItem && !freePieces.length)} onClick={() => startClaim(multiItem && pick.size ? [...pick] : undefined, m)}>{label}</button>
                ))}
              </div>
              {!shared && (
                <>
                  <p className="jk-muted">Need longer? We'll hold it 30 minutes and ask {item.ownerName} to hold it</p>
                  <div className="jk-hold-row">
                    {ASKS.map(([m, label]) => (
                      <button type="button" key={m} className="jk-btn" disabled={busy} onClick={() => startClaim(undefined, 0, m)}>+{label}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button type="button" className="jk-btn jk-full" onClick={() => setMenu(null)}>Not yet</button>
          </div>
        </div>
      )}
      {menu === 'hold' && claimOpen && claim.mine && (
        <div className="jk-sheet-backdrop" role="presentation" onClick={() => setMenu(null)}>
          <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Need more time?" onClick={(e) => e.stopPropagation()}>
            <h2>Need more time?</h2>
            {claim.canHold && (
              <>
                <p className="jk-muted">We'll keep holding it and let {item.ownerName} know. You can hold it for up to 30 minutes after you claimed it.</p>
                <div className="jk-hold-row">
                  {HOLDS.map(([m, label]) => (
                    <button type="button" key={m} className="jk-btn" disabled={busy} onClick={() => changeHold(m)}>+{label}</button>
                  ))}
                </div>
              </>
            )}
            {claim.canAsk ? (
              <>
                <p className="jk-muted">{claim.canHold ? 'Need longer than that? ' : ''}Ask {item.ownerName} to hold it longer. If they say no, your claim carries on as it is.</p>
                <div className="jk-hold-row">
                  {ASKS.map(([m, label]) => (
                    <button type="button" key={m} className="jk-btn" disabled={busy} onClick={() => askTime(m)}>+{label}</button>
                  ))}
                </div>
              </>
            ) : claim.askMin > 0 && <p className="jk-muted">You asked {item.ownerName} to hold it about {hoursLabel(claim.askMin)} longer. Waiting for an answer.</p>}
            <button type="button" className="jk-btn jk-full" onClick={() => setMenu(null)}>Never mind</button>
          </div>
        </div>
      )}
      {menu === 'confirm-delete' && (
        <div className="jk-sheet-backdrop" role="presentation" onClick={() => setMenu(null)}>
          <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Delete listing" onClick={(e) => e.stopPropagation()}>
            <h2>Delete this listing?</h2>
            <p className="jk-muted">The photos are deleted too. This can't be undone.</p>
            {claimOpen && claim.forMyItem && (
              <p className="jk-muted">{claim.claimerName} is on the way. We'll let them know it's no longer available.</p>
            )}
            {shared && item.claimers && item.claimers.length > 0 && (
              <p className="jk-muted">{item.claimers.length === 1 ? `${item.claimers[0].claimerName} is` : `${item.claimers.length} people are`} on the way. We'll let them know it's no longer available.</p>
            )}
            <button type="button" className="jk-btn jk-btn-danger jk-full" disabled={busy} onClick={remove}>Delete</button>
            <button type="button" className="jk-btn jk-full" onClick={() => setMenu(null)}>Keep it</button>
          </div>
        </div>
      )}
    </main>
  );
}
