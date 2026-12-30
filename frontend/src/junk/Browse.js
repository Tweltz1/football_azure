import React, { useEffect, useRef, useState } from 'react';
import PullRefresh from './PullRefresh';
import { Link, useSearchParams } from 'react-router-dom';
import { useJunk } from './JunkApp';
import { earlyItems, saveSearch, searchItems, seeSavedSearch } from './junkApi';
import { SponsorCard, useSponsor } from './Plus';
import { turnOnAlerts } from './store';
import { wetLabel } from './rain';
import { CATEGORIES, MILES, clockTime, distanceLabel, milesToKm, timeAgo } from './device';
import { IconBox, IconCamera, IconCar, IconClose, IconPin, IconSearch } from './icons';
import { RequestsTeaser } from './Wants';
import ZoneMap from './ZoneMap';

export function ItemCard({ item }) {
  const pieces = item.pieces || [];
  const shared = item.firstCome || pieces.length > 0;
  const mineOpen = !!(item.claim && item.claim.open && item.claim.mine);
  // A listing is held only when one person's trip covers everything (never on first come, first served).
  const held = !item.firstCome && (pieces.length
    ? pieces.every((p) => p.gone || p.held)
    : !!(item.claim && item.claim.open));
  const left = pieces.filter((p) => !p.gone).length;
  const tag = item.status === 'pending' ? 'Pending pickup'
    : mineOpen ? 'You\'re on the way'
      : held ? (item.claim && item.claim.held ? 'On hold' : 'Someone\'s on the way')
        : shared && item.onTheWay > 0 ? `${item.onTheWay} on the way`
          : item.early ? 'Plus early look' : '';
  return (
    <Link to={`/junk/item/${item.id}`} className={`jk-card${item.status === 'pending' || (held && !mineOpen) ? ' is-pending' : ''}`}>
      <div className="jk-card-photo">
        {item.photos[0]
          ? <img src={item.photos[0]} alt="" loading="lazy" />
          : <div className="jk-card-nophoto"><IconBox size={32} /></div>}
        <span className="jk-free-tag">FREE</span>
        {tag && <span className={`jk-status-tag${tag === 'Plus early look' ? ' is-early' : ''}`}>{tag}</span>}
        {pieces.length > 0 && <span className="jk-count-tag">{left} {left === 1 ? 'thing' : 'things'}</span>}
      </div>
      <div className="jk-card-body">
        <h3>{item.title}</h3>
        <p className="jk-card-meta">
          {item.km !== undefined && <span>{distanceLabel(item.km)}</span>}
          <span>{timeAgo(item.createdAt)}</span>
          {item.firstCome && <span>First come</span>}
          {wetLabel(item.wet) && <span className="jk-wet">{wetLabel(item.wet)}</span>}
          {item.covered && wetLabel(item.covered.wet) && <span>Covered</span>}
        </p>
      </div>
    </Link>
  );
}

const SKELETONS = Array.from({ length: 6 }, (_, i) => i);

// The phone's own share sheet, where there is one (the iPhone app and mobile browsers).
const canInvite = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
function invite() {
  navigator.share({
    title: 'Curbsy',
    text: 'I\'m using Curbsy to give away and pick up free stuff nearby. Post something you\'re getting rid of and a neighbor can grab it.',
    url: 'https://weltzcraft.com/curbsy/',
  }).catch(() => {}); // closing the share sheet is not an error
}

/**
 * What someone sees when nothing has been posted near them yet (often their very first look at Curbsy):
 * how it works in three lines, a way to post the first thing, and a way to hear when something shows up,
 * instead of an empty feed.
 */
function FirstPostCard({ radiusMi, maxMiles, onFurther, onPlus100 }) {
  const { spot, me, askSignIn, plus } = useJunk();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  // `justSignedIn` is true when the sign-in sheet carries this on (`me` in this copy is still from before).
  const watch = async (justSignedIn) => {
    if (!me && justSignedIn !== true) { askSignIn('Sign in to hear when someone posts near you.', () => watch(true)); return; }
    setBusy(true);
    try {
      const res = await saveSearch({ anything: true, lat: spot.lat, lng: spot.lng, miles: radiusMi });
      if (plus && plus.plus) {
        const alerts = await turnOnAlerts();
        setNote(alerts.ok ? 'Done. You\'ll get an alert the moment something is posted near you.' : `Saved. ${alerts.reason}`);
      } else if (res && res.freeAlert) {
        // Free accounts get one alert, for the first thing posted near them.
        const alerts = await turnOnAlerts();
        setNote(alerts.ok ? 'Done. We\'ll send you a free alert when the first thing is posted near you.' : `Saved. ${alerts.reason}`);
      } else {
        setNote('Done. New posts near you will show in Me > Saved searches.');
      }
    } catch (err) {
      setNote(err.status === 402 ? 'You already have a saved search. Delete it in the Me tab to watch this area instead, or get Curbsy Plus for up to 10.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="jk-first" aria-label="Nothing posted near you yet">
      <h2>Be the first to post near you</h2>
      <p className="jk-muted">
        Nobody within {radiusMi} miles has posted yet. Curbsy is new here, so the first things people post get
        seen by every neighbor who opens the app.
      </p>
      <ul className="jk-first-how">
        <li><span aria-hidden="true"><IconCamera size={20} /></span>Snap a photo of something you don&apos;t need. Curbsy fills in the name.</li>
        <li><span aria-hidden="true"><IconPin size={20} /></span>Leave it on the porch or meet somewhere public. Your address stays private.</li>
        <li><span aria-hidden="true"><IconCar size={20} /></span>A neighbor taps I&apos;m on my way and picks it up.</li>
      </ul>
      <Link to="/junk/post" className="jk-btn jk-btn-primary jk-full">Post the first item</Link>
      {note
        ? <p className="jk-muted jk-first-note" role="status">{note}</p>
        : <button type="button" className="jk-btn jk-full" disabled={busy} onClick={watch}>{busy ? 'Saving…' : 'Notify me about new posts'}</button>}
      <div className="jk-first-links">
        {canInvite && <button type="button" className="jk-link" onClick={invite}>Invite a neighbor</button>}
        {radiusMi < maxMiles
          ? <button type="button" className="jk-link" onClick={onFurther}>Look further than {radiusMi} miles</button>
          : radiusMi < 100 ? <button type="button" className="jk-link" onClick={onPlus100}>Look up to 100 miles with Plus</button> : null}
      </div>
    </section>
  );
}

export default function Browse() {
  const { spot, spotError, locating, askLocation, chooseArea, radiusMi: wantMi, setRadiusMi, maxMiles, askPlus, me, askSignIn, plus } = useJunk();
  // A saved search opened from the Me tab arrives as ?q=…&category=…&saved=<id>.
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(() => params.get('q') || '');
  const [query, setQuery] = useState(() => params.get('q') || '');
  const [category, setCategory] = useState(() => params.get('category') || '');
  const [saveNote, setSaveNote] = useState('');
  const [saving, setSaving] = useState(false);
  const sponsor = useSponsor();
  // Past 25 miles is Curbsy Plus; a member whose Plus ended drops back to 25.
  const radiusMi = Math.min(wantMi, maxMiles);
  const [largePhotos, setLargePhotos] = useState(false);
  const [sort, setSort] = useState('near');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [showRadius, setShowRadius] = useState(false);
  const inputRef = useRef(null);
  const meId = me ? me.userId : null;

  // Search as you type, after a short pause.
  useEffect(() => {
    const t = window.setTimeout(() => setQuery(q.trim()), 350);
    return () => window.clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!spot) return undefined;
    let live = true;
    setError('');
    setItems((prev) => (prev && prev.length ? prev : null));
    searchItems({ lat: spot.lat, lng: spot.lng, km: milesToKm(radiusMi).toFixed(1), q: query, category, sort })
      .then((list) => { if (live) setItems(list); })
      .catch((err) => { if (live) { setError(err.message); setItems([]); } });
    return () => { live = false; };
    // Signing in reloads the list (your own posts, people you blocked).
  }, [spot, radiusMi, query, category, sort, meId]);

  // Free stuff goes fast: quietly check again every minute, and the moment the app comes back to the front,
  // so the feed never shows things that were taken while the phone was in a pocket.
  useEffect(() => {
    if (!spot) return undefined;
    let live = true;
    const again = () => {
      if (document.visibilityState !== 'visible') return;
      searchItems({ lat: spot.lat, lng: spot.lng, km: milesToKm(radiusMi).toFixed(1), q: query, category, sort })
        .then((list) => { if (live) { setItems(list); setError(''); } })
        .catch(() => {}); // keep what's on screen; the next try may work
    };
    const t = window.setInterval(again, 60000);
    document.addEventListener('visibilitychange', again);
    return () => { live = false; window.clearInterval(t); document.removeEventListener('visibilitychange', again); };
  }, [spot, radiusMi, query, category, sort]);

  // Nothing to show: say so if brand-new posts nearby are only in Plus members' 30-minute early look.
  const isPlus = !!(plus && plus.plus);
  const [early, setEarly] = useState(null);
  const empty = !!items && items.length === 0 && !error;
  useEffect(() => {
    if (!spot || !empty || isPlus) { setEarly(null); return undefined; }
    let live = true;
    earlyItems({ lat: spot.lat, lng: spot.lng, km: milesToKm(radiusMi).toFixed(1), q: query, category })
      .then((r) => { if (live) setEarly(r && r.count > 0 ? r : null); })
      .catch(() => { if (live) setEarly(null); });
    return () => { live = false; };
  }, [spot, empty, isPlus, radiusMi, query, category]);

  // Pull down at the top to check right away (the Curbsy + pops while it loads).
  const refresh = () => (spot
    ? searchItems({ lat: spot.lat, lng: spot.lng, km: milesToKm(radiusMi).toFixed(1), q: query, category, sort })
      .then((list) => { setItems(list); setError(''); })
    : Promise.resolve());

  const searching = Boolean(query || category);
  const emptyArea = !searching && !!items && items.length === 0 && !error;

  useEffect(() => {
    const saved = params.get('saved');
    if (saved) {
      seeSavedSearch(saved).catch(() => {});
      setParams({}, { replace: true });
    }
  }, [params, setParams]);
  useEffect(() => { setSaveNote(''); }, [query, category]);

  const pickRadius = (mi) => {
    if (mi > maxMiles) { askPlus(`Search up to 100 miles with Curbsy Plus. Free accounts search up to ${maxMiles}.`); return; }
    setRadiusMi(mi);
    setShowRadius(false);
  };

  const save = async (justSignedIn) => {
    if (!me && justSignedIn !== true) { askSignIn('Sign in to save this search and hear about new matches.', () => save(true)); return; }
    setSaving(true);
    try {
      const res = await saveSearch({ q: query, category, lat: spot.lat, lng: spot.lng, miles: radiusMi });
      if (plus && plus.plus) {
        const alerts = await turnOnAlerts();
        setSaveNote(alerts.ok ? 'Saved. You\'ll get an alert the moment a match is posted.' : `Saved. ${alerts.reason}`);
      } else if (res && res.freeAlert) {
        const alerts = await turnOnAlerts();
        setSaveNote(alerts.ok ? 'Saved. We\'ll send you a free alert for the first new match. Curbsy Plus alerts you every time.' : `Saved. ${alerts.reason}`);
      } else {
        setSaveNote('Saved. New matches show in Me > Saved searches. Get instant alerts with Curbsy Plus.');
      }
    } catch (err) {
      if (err.status === 402) askPlus(err.message);
      else setSaveNote(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="jk-page jk-browse">
      <PullRefresh onRefresh={refresh} />
      <header className="jk-browse-head">
        <div className="jk-brand-row">
          <div>
            <p className="jk-kicker">Free stuff near you</p>
            <h1 className="jk-brand">Curb<span>sy</span></h1>
          </div>
          <button type="button" className="jk-chip jk-chip-place" onClick={() => setShowRadius((v) => !v)} aria-expanded={showRadius}>
            <IconPin size={16} /> {radiusMi} mi
          </button>
        </div>
        <form className="jk-search" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); inputRef.current?.blur(); }} role="search">
          <IconSearch size={20} />
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search free stuff, like “dresser”"
            enterKeyHint="search"
            aria-label="Search free stuff"
          />
          {q && <button type="button" className="jk-search-clear" onClick={() => setQ('')} aria-label="Clear search"><IconClose size={16} /></button>}
        </form>
        {showRadius && (
          <div className="jk-radius" role="group" aria-label="How far to look">
            <p>Show items within</p>
            {spot && <ZoneMap spot={spot} radiusMi={radiusMi} />}
            <div className="jk-radius-options">
              {MILES.map((mi) => (
                <button key={mi} type="button" className={`jk-chip${mi === radiusMi ? ' is-on' : ''}${mi > maxMiles ? ' is-plus' : ''}`} onClick={() => pickRadius(mi)}>
                  {mi} mi{mi > maxMiles && <small> Plus</small>}
                </button>
              ))}
            </div>
            <button type="button" className="jk-link" onClick={() => { askLocation(); setShowRadius(false); }}>Update my location</button>
            {spot && spot.picked && <button type="button" className="jk-link" onClick={() => { chooseArea(); setShowRadius(false); }}>Change my area</button>}
          </div>
        )}
        <div className="jk-cats" role="list">
          <button type="button" role="listitem" className={`jk-cat${!category ? ' is-on' : ''}`} onClick={() => setCategory('')}>
            <span aria-hidden="true">✨</span>All
          </button>
          {CATEGORIES.map(([key, label, icon]) => (
            <button key={key} type="button" role="listitem" className={`jk-cat${category === key ? ' is-on' : ''}`} onClick={() => setCategory(category === key ? '' : key)}>
              <span aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </div>
      </header>

      {!spot && (
        <div className="jk-empty">
          <div className="jk-empty-art" aria-hidden="true"><IconPin size={34} /></div>
          <h2>{locating ? 'Finding you…' : 'Where are you?'}</h2>
          <p className="jk-muted">{spotError || 'Curbsy uses your location to show free stuff close by. Your exact spot is never shown to anyone.'}</p>
          {!locating && (
            <div className="jk-location-actions">
              <button type="button" className="jk-btn jk-btn-primary" onClick={askLocation}>Use my location</button>
              <button type="button" className="jk-link" onClick={chooseArea}>Pick my area on the map</button>
            </div>
          )}
        </div>
      )}

      {spot && (
        <>
          {early && (
            <div className="jk-early-note" role="status">
              <strong>{early.count === 1 ? '1 new post nearby' : `${early.count} new posts nearby`}</strong>
              <span>Opens to everyone at {clockTime(early.opensAt)}. Plus members see new posts 30 minutes early.</span>
              <button type="button" className="jk-link" onClick={() => askPlus('See new posts 30 minutes before everyone else with Curbsy Plus.')}>See it now with Plus</button>
            </div>
          )}
          {/* Nothing near you yet (and not a search): the first-post card leads, before "Looking for". */}
          {emptyArea && !early && (
            <FirstPostCard
              radiusMi={radiusMi}
              maxMiles={maxMiles}
              onFurther={() => setRadiusMi(MILES.find((m) => m > radiusMi && m <= maxMiles) || maxMiles)}
              onPlus100={() => pickRadius(100)}
            />
          )}
          {!searching && <RequestsTeaser />}
          {!emptyArea && <div className="jk-list-head">
            <h2>{searching ? `${items ? items.length : '…'} ${items && items.length === 1 ? 'match' : 'matches'}` : 'Up for grabs'}</h2>
            <div className="jk-seg" role="group" aria-label="Sort">
              <button type="button" className={sort === 'near' ? 'is-on' : ''} aria-pressed={sort === 'near'} onClick={() => setSort('near')}>Closest</button>
              <button type="button" className={sort === 'new' ? 'is-on' : ''} aria-pressed={sort === 'new'} onClick={() => setSort('new')}>Newest</button>
            </div>
          </div>}
          {searching && (
            <div className="jk-save-search">
              {saveNote
                ? <p className="jk-muted" role="status">{saveNote}</p>
                : <button type="button" className="jk-chip" disabled={saving} onClick={save}><span aria-hidden="true">🔔</span> {saving ? 'Saving…' : 'Save this search'}</button>}
            </div>
          )}
          {error && <p className="jk-error">{error}</p>}
          {items === null && (
            <div className="jk-grid">{SKELETONS.map((i) => <div key={i} className="jk-card jk-skeleton" />)}</div>
          )}
          {items && items.length > 0 && (
            <>
            <button type="button" className="jk-link" style={{ minHeight: 44 }} onClick={() => setLargePhotos(!largePhotos)}>
              {largePhotos ? 'Show compact grid' : 'Show larger photos'}
            </button>
            <div className="jk-grid" style={largePhotos ? { gridTemplateColumns: 'minmax(0, 1fr)' } : undefined}>
              {items.map((item, i) => (
                <React.Fragment key={item.id}>
                  <ItemCard item={item} />
                  {sponsor && (i === 5 || (i === items.length - 1 && items.length < 6)) && <SponsorCard sponsor={sponsor} />}
                </React.Fragment>
              ))}
            </div>
            </>
          )}
          {searching && items && items.length === 0 && !error && (
            <div className="jk-empty">
              <div className="jk-empty-art" aria-hidden="true"><IconBox size={34} /></div>
              <h2>Nothing like that yet</h2>
              <p className="jk-muted">No free {query || 'items'} within {radiusMi} miles. Try a bigger radius or check back soon.</p>
              <div className="jk-empty-actions">
                {radiusMi < maxMiles
                  ? <button type="button" className="jk-btn" onClick={() => setRadiusMi(MILES.find((m) => m > radiusMi && m <= maxMiles) || maxMiles)}>Look further</button>
                  : radiusMi < 100 ? <button type="button" className="jk-btn" onClick={() => pickRadius(100)}>Look up to 100 miles with Plus</button>
                  : <Link to="/junk/post" className="jk-btn jk-btn-primary">Post an item</Link>}
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
