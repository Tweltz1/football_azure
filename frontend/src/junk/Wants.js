import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useJunk } from './JunkApp';
import { askForItem, closeWant, myItems, myWants, nearbyWants, offerForWant } from './junkApi';
import { CATEGORIES, distanceLabel, timeAgo } from './device';
import { IconBox, IconCamera, IconClose, IconMegaphone } from './icons';

/**
 * Requests tab ("Looking for"): neighbors ask for something. Anyone who has one taps "I have this" and either
 * offers something they already posted (starts a chat about it) or posts a new listing for them.
 * Open requests at once: 2 free, 5 with Curbsy Plus (the server enforces it). Only a rough distance, never the spot.
 */
export default function Requests() {
  const { spot, me, askSignIn, askPlus, askLocation, chooseArea, locating } = useJunk();
  const [near, setNear] = useState(null);
  const [mine, setMine] = useState(null);
  const [asking, setAsking] = useState(false);
  const [offering, setOffering] = useState(null);
  const [note, setNote] = useState('');

  const loadMine = useCallback(() => {
    if (!me) { setMine(null); return; }
    myWants().then(setMine).catch(() => {});
  }, [me]);
  useEffect(() => { loadMine(); }, [loadMine]);
  useEffect(() => {
    if (!spot) return undefined;
    let live = true;
    nearbyWants(spot).then((list) => { if (live) setNear(Array.isArray(list) ? list : []); }).catch(() => { if (live) setNear([]); });
    return () => { live = false; };
  }, [spot]);

  const others = (near || []).filter((w) => !w.mine);
  const open = mine ? mine.wants : [];
  const full = !!mine && open.length >= mine.limit;

  const startAsk = () => {
    if (!me) { askSignIn('Sign in to ask your neighbors for something.', () => { setNote(''); setAsking(true); }); return; }
    setNote('');
    setAsking(true);
  };

  const close = async (w) => {
    try {
      await closeWant(w.id);
      setMine((m) => (m ? { ...m, wants: m.wants.filter((x) => x.id !== w.id) } : m));
      setNear((list) => (list || []).filter((x) => x.id !== w.id));
    } catch (err) {
      setNote(err.message);
    }
  };

  const haveOne = (w) => {
    if (!me) { askSignIn('Sign in to offer it.', () => setOffering(w)); return; }
    setOffering(w);
  };

  return (
    <main className="jk-page">
      <header className="jk-page-head jk-req-head">
        <h1>Requests</h1>
        {spot && !asking && <button type="button" className="jk-btn jk-btn-primary" onClick={startAsk}>Ask for something</button>}
      </header>

      {!spot && (
        <div className="jk-empty">
          <div className="jk-empty-art" aria-hidden="true"><IconMegaphone size={34} /></div>
          <h2>{locating ? 'Finding you…' : 'Where are you?'}</h2>
          <p className="jk-muted">Requests are from neighbors close by, so Curbsy needs your location. Your exact spot is never shown.</p>
          {!locating && (
            <div className="jk-location-actions">
              <button type="button" className="jk-btn jk-btn-primary" onClick={askLocation}>Use my location</button>
              <button type="button" className="jk-link" onClick={chooseArea}>Pick my area on the map</button>
            </div>
          )}
        </div>
      )}

      {spot && asking && (
        full
          ? <FullNotice mine={mine} onPlus={() => askPlus('Keep up to 5 requests open at once.')} onCancel={() => setAsking(false)} />
          : <AskForm spot={spot} onCancel={() => setAsking(false)} onAsked={(want) => {
            setAsking(false);
            setMine((m) => (m ? { ...m, wants: [want, ...m.wants] } : m));
            setNote('Posted. Neighbors who have one can offer it, and you\'ll get a message.');
          }} />
      )}
      {note && <p className="jk-muted jk-req-note" role="status">{note}</p>}

      {spot && me && open.length > 0 && (
        <section className="jk-req-section" aria-label="Your requests">
          <div className="jk-list-head"><h2>Your requests</h2><span className="jk-muted">{open.length} of {mine.limit} open</span></div>
          <p className="jk-muted jk-req-hint">When a neighbor offers something, it shows up in Messages.</p>
          <ul className="jk-req-list">
            {open.map((w) => (
              <li key={w.id}>
                <span className="jk-want-text"><b>{w.title}</b><small>Asked {timeAgo(w.createdAt)}</small></span>
                <button type="button" className="jk-btn" onClick={() => close(w)}>Got it</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {spot && (
        <section className="jk-req-section" aria-label="Neighbors are looking for">
          <div className="jk-list-head"><h2>Near you</h2></div>
          {near === null && <ul className="jk-req-list">{[0, 1, 2].map((i) => <li key={i} className="jk-skeleton jk-req-skel" />)}</ul>}
          {near !== null && others.length === 0 && (
            <div className="jk-empty jk-empty-small">
              <p className="jk-muted">No one nearby is looking for anything right now. Need something? Ask, and neighbors who have one can offer it.</p>
            </div>
          )}
          {others.length > 0 && (
            <ul className="jk-req-list">
              {others.map((w) => (
                <li key={w.id}>
                  <span className="jk-want-text">
                    <b>{w.title}</b>
                    {w.note && <span className="jk-req-detail">{w.note}</span>}
                    <small>{w.ownerName || 'A neighbor'}{w.km ? ` · ${distanceLabel(w.km)}` : ''} · {timeAgo(w.createdAt)}</small>
                  </span>
                  <button type="button" className="jk-btn jk-btn-primary" onClick={() => haveOne(w)}>I have this</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {offering && <OfferSheet want={offering} onClose={() => setOffering(null)} />}
    </main>
  );
}

function AskForm({ spot, onCancel, onAsked }) {
  const { askTerms } = useJunk();
  const [needsTerms, setNeedsTerms] = useState(false);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    if (e) e.preventDefault();
    setNeedsTerms(false);
    if (title.trim().length < 2) { setError('Say what you\'re looking for.'); return; }
    setBusy(true);
    setError('');
    try {
      onAsked(await askForItem({ title: title.trim(), note: details.trim(), category: category || 'other', lat: spot.lat, lng: spot.lng }));
    } catch (err) {
      setError(err.message);
      setNeedsTerms(!!err.needsTerms);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="jk-want-form jk-req-form" onSubmit={submit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="What do you need? Like “crib” or “moving boxes”" aria-label="What are you looking for?" autoFocus />
      <input value={details} onChange={(e) => setDetails(e.target.value)} maxLength={300} placeholder="Details (optional), like size or color" aria-label="Details" />
      <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
        <option value="">Category (optional)</option>
        {CATEGORIES.map(([key, label, icon]) => <option key={key} value={key}>{icon} {label}</option>)}
      </select>
      {error && <p className="jk-error">{error}</p>}
      {needsTerms && <button type="button" className="jk-btn jk-btn-primary" onClick={async () => { if (await askTerms()) submit(); }}>Read the Terms and agree</button>}
      <div className="jk-empty-actions">
        <button type="submit" className="jk-btn jk-btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Ask neighbors'}</button>
        <button type="button" className="jk-link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function FullNotice({ mine, onPlus, onCancel }) {
  const canGrow = mine && !mine.plus && mine.plusLimit > mine.limit;
  return (
    <div className="jk-req-form">
      <p>You have {mine.limit} open requests. Tap <b>Got it</b> on one you don't need anymore to ask for something else.</p>
      {canGrow && <p className="jk-muted">Curbsy Plus lets you keep up to {mine.plusLimit} open at once.</p>}
      <div className="jk-empty-actions">
        {canGrow && <button type="button" className="jk-btn jk-btn-primary" onClick={onPlus}>See Curbsy Plus</button>}
        <button type="button" className="jk-link" onClick={onCancel}>OK</button>
      </div>
    </div>
  );
}

const midSentence = (t) => (/^[A-Z][a-z]/.test(t) && !/^[A-Z][a-z]+ [A-Z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

/** "I have this": pick something you already posted (starts a chat about it), or post a new one for them. */
function OfferSheet({ want, onClose }) {
  const navigate = useNavigate();
  const { askTerms } = useJunk();
  const [needsTerms, setNeedsTerms] = useState(false);
  const [items, setItems] = useState(null);
  const [picked, setPicked] = useState(null);
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    myItems().then((list) => setItems((list || []).filter((i) => i.status === 'available'))).catch((err) => { setItems([]); setError(err.message); });
  }, []);

  const postNew = () => {
    const q = new URLSearchParams({ want: want.id, title: want.title, category: want.category || '', who: want.ownerName || 'A neighbor' });
    navigate(`/junk/post?${q.toString()}`);
  };

  const send = async () => {
    if (!picked) return;
    setBusy(true);
    setError('');
    setNeedsTerms(false);
    try {
      const res = await offerForWant(want.id, picked.id, extra.trim());
      navigate(`/junk/chat/${res.itemId}/${res.otherId}`);
    } catch (err) {
      setError(err.message);
      setNeedsTerms(!!err.needsTerms);
      setBusy(false);
    }
  };

  const who = want.ownerName || 'A neighbor';
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="jk-sheet" role="dialog" aria-modal="true" aria-label={`Offer ${want.title}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="jk-icon-btn jk-sheet-close" onClick={onClose} aria-label="Close"><IconClose /></button>
        <h2>{who} is looking for {midSentence(want.title)}</h2>
        <p className="jk-muted">Pick something you already posted and we'll start a chat with {who} about it. Or post a new one.</p>

        {items === null && <div className="jk-offer-list">{[0, 1].map((i) => <div key={i} className="jk-offer jk-skeleton" />)}</div>}
        {items && items.length > 0 && (
          <div className="jk-offer-list" role="radiogroup" aria-label="Your listings">
            {items.map((i) => (
              <button
                key={i.id}
                type="button"
                role="radio"
                aria-checked={picked && picked.id === i.id}
                className={`jk-offer${picked && picked.id === i.id ? ' is-on' : ''}`}
                onClick={() => setPicked(i)}
              >
                {i.photos && i.photos[0] ? <img src={i.photos[0]} alt="" /> : <span className="jk-offer-nophoto"><IconBox size={22} /></span>}
                <span className="jk-offer-title">{i.title}</span>
              </button>
            ))}
          </div>
        )}
        {items && items.length === 0 && !error && <p className="jk-muted">You don't have anything up for grabs right now.</p>}

        {picked && (
          <input
            className="jk-offer-note"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            maxLength={300}
            placeholder="Add a note (optional), like when it's ready"
            aria-label="Add a note"
          />
        )}
        {error && <p className="jk-error">{error}</p>}
        <div className="jk-offer-actions">
          {needsTerms && <button type="button" className="jk-btn jk-btn-primary" onClick={async () => { if (await askTerms()) send(); }}>Read the Terms and agree</button>}
          {picked && <button type="button" className="jk-btn jk-btn-primary" disabled={busy} onClick={send}>{busy ? 'Sending…' : `Offer your ${picked.title}`}</button>}
          <button type="button" className={`jk-btn${picked ? '' : ' jk-btn-primary'}`} onClick={postNew}><IconCamera size={18} /> Post a new one</button>
        </div>
      </div>
    </div>
  );
}

/** A slim row on Browse when neighbors nearby are looking for things; opens the Requests tab. */
export function RequestsTeaser() {
  const { spot } = useJunk();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!spot) return undefined;
    let live = true;
    nearbyWants(spot).then((list) => { if (live) setCount(Array.isArray(list) ? list.filter((w) => !w.mine).length : 0); }).catch(() => {});
    return () => { live = false; };
  }, [spot]);
  if (!count) return null;
  return (
    <Link to="/junk/requests" className="jk-req-teaser">
      <IconMegaphone size={18} />
      <span>{count === 1 ? '1 neighbor is looking for something' : `${count} neighbors are looking for things`}</span>
      <b>See</b>
    </Link>
  );
}
