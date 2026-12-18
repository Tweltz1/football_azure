import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignInPrompt, useJunk } from './JunkApp';
import { deleteAccount, deleteAppData, deleteSavedSearch, getMember, junkSignOut as signOut, myContactMessages, myItems, recentPickups, savedSearches, setCurbsyName, sendPhoneCode, checkPhoneCode } from './junkApi';
import { APP_DATA_NOTE, otherAppNames } from '../sharedApps';
import { ItemCard } from './Browse';
import { IconBox, IconClose, IconPlus } from './icons';
import { ContactSheet, MemberBadges, RateSheet, StandingNotice, starsLabel } from './Safety';
import { BadgeIcons, BadgeList } from './badges';
import { setSharesCrops, sharesCrops } from './learning';
import { AdvertiseSheet, TipSheet } from './Plus';
import { PLUS_PRICE, alertStatus, canBuy, manageSubscription, restore, turnOnAlerts } from './store';
import { CATEGORIES, timeAgo } from './device';
import StudioCredit from '../components/StudioCredit';

const savedLabel = (s) => {
  const cat = s.category && (CATEGORIES.find(([k]) => k === s.category) || [])[1];
  return [s.q && `“${s.q}”`, cat].filter(Boolean).join(' in ') || 'Anything';
};

/** Curbsy Plus status, or the offer. */
function PlusCard() {
  const { plus, askPlus } = useJunk();
  const on = !!(plus && plus.plus);
  return (
    <button type="button" className={`jk-plus-card${on ? ' is-on' : ''}`} onClick={() => askPlus('')}>
      <span className="jk-plus-badge">Curbsy <b>Plus</b></span>
      <strong>{on ? 'You\'re a Plus member' : 'Instant alerts, first look at new stuff, 100-mile search'}</strong>
      <small>{on ? (plus.comp ? 'Free Plus on your account' : 'Manage your subscription') : `${PLUS_PRICE} a month · cancel anytime`}</small>
    </button>
  );
}

/** Saved searches: new matches since you last looked, alerts for Plus members, and free accounts' one free alert. */
function SavedSearches() {
  const { plus, askPlus } = useJunk();
  const navigate = useNavigate();
  const [list, setList] = useState(null);
  const [alerts, setAlerts] = useState('none');
  const [note, setNote] = useState('');
  const on = !!(plus && plus.plus);
  useEffect(() => {
    savedSearches().then(setList).catch(() => setList([]));
    alertStatus().then(setAlerts);
  }, []);
  if (!list || !list.length) return null;
  const open = (s) => {
    const p = new URLSearchParams({ ...(s.q ? { q: s.q } : {}), ...(s.category ? { category: s.category } : {}), saved: s.id });
    navigate(`/junk?${p}`);
  };
  const remove = async (s) => {
    setList((prev) => prev.filter((x) => x.id !== s.id));
    await deleteSavedSearch(s.id).catch(() => {});
  };
  return (
    <>
      <div className="jk-list-head"><h2>Saved searches</h2></div>
      <ul className="jk-saved">
        {list.map((s) => (
          <li key={s.id}>
            <button type="button" className="jk-saved-open" onClick={() => open(s)}>
              <strong>{savedLabel(s)}</strong>
              <small>Within {s.miles} mi{s.newCount > 0 ? '' : ' · nothing new'}</small>
            </button>
            {s.newCount > 0 && <b className="jk-badge jk-saved-count">{s.newCount > 9 ? '9+' : s.newCount} new</b>}
            <button type="button" className="jk-icon-btn" aria-label={`Delete saved search ${savedLabel(s)}`} onClick={() => remove(s)}><IconClose size={16} /></button>
          </li>
        ))}
      </ul>
      {note && <p className="jk-muted">{note}</p>}
      {on && alerts !== 'granted' && alerts !== 'none' && (
        <button type="button" className="jk-link" onClick={async () => { const r = await turnOnAlerts(); setNote(r.ok ? 'Alerts are on.' : r.reason); alertStatus().then(setAlerts); }}>
          Turn on alerts for these
        </button>
      )}
      {!on && alerts === 'ask' && list.some((s) => s.freeAlert) && (
        <button type="button" className="jk-link" onClick={async () => { const r = await turnOnAlerts(); setNote(r.ok ? 'Done. We\'ll send you a free alert for the first new match.' : r.reason); alertStatus().then(setAlerts); }}>
          Turn on your free alert for the first new match
        </button>
      )}
      {!on && (
        <button type="button" className="jk-link" onClick={() => askPlus('Get a notification the moment a match is posted, and save up to 10 searches.')}>
          Get instant alerts with Curbsy Plus
        </button>
      )}
    </>
  );
}

/** "Your name on Curbsy": what neighbors see on listings, messages and trips. */
const dayLabel = (iso) => {
  try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (error) { return ''; }
};

/** Finished pickups from the last two weeks: rate the ones you haven't (or skipped). */
function RecentPickups() {
  const [list, setList] = useState(null);
  const [rating, setRating] = useState(null);
  const load = () => recentPickups().then((r) => setList((r && r.recent) || [])).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  if (!list || !list.length) return null;
  return (
    <>
      <div className="jk-list-head"><h2>Rate your recent pickups</h2></div>
      <ul className="jk-saved jk-rate-list">
        {list.map((p) => (
          <li key={p.claimId}>
            {p.photo ? <img className="jk-rate-thumb" src={p.photo} alt="" /> : <span className="jk-rate-thumb"><IconBox size={18} /></span>}
            <Link to={`/junk/item/${p.itemId}`} className="jk-saved-open">
              <strong>{p.title}</strong>
              <small>{p.role === 'gave' ? `${p.otherName} picked it up` : `From ${p.otherName}`} · {dayLabel(p.at)}</small>
            </Link>
            {p.stars > 0
              ? <span className="jk-rate-given" aria-label={`You gave ${p.stars} ${p.stars === 1 ? 'star' : 'stars'}`}>{'★'.repeat(p.stars)}</span>
              : <button type="button" className="jk-chip" onClick={() => setRating(p)}>Rate</button>}
          </li>
        ))}
      </ul>
      <p className="jk-muted jk-rate-note">You can rate a pickup for 2 weeks. They won't see which stars you gave.</p>
      {rating && <RateSheet pickup={rating} onDone={() => { setRating(null); load(); }} />}
    </>
  );
}

function NameSheet({ current, onSaved, onClose }) {
  const [name, setName] = useState(current || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (value) => {
    setBusy(true);
    setError('');
    try {
      onSaved(await setCurbsyName(value));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={onClose}>
      <form className="jk-sheet" role="dialog" aria-modal="true" aria-label="Your name on Curbsy" onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 2) save(name.trim()); }}>
        <button type="button" className="jk-icon-btn jk-sheet-close" onClick={onClose} aria-label="Close"><IconClose /></button>
        <h2>Your name on Curbsy</h2>
        <p className="jk-muted">Neighbors see this on your listings, messages and trips. A first name or nickname is plenty.</p>
        <input className="jk-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="First name or nickname" aria-label="Name" autoFocus />
        {error && <p className="jk-error">{error}</p>}
        <button type="submit" className="jk-btn jk-btn-primary jk-full" disabled={busy || name.trim().length < 2}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="jk-btn jk-full" disabled={busy} onClick={() => save('')}>Use my sign-in first name</button>
      </form>
    </div>
  );
}

/** "Verify your phone": a code by text earns ✓ Verified. Only a scrambled copy of the number is kept. */
function PhoneSheet({ onDone, onClose }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  const send = () => run(async () => { const r = await sendPhoneCode(phone); setSentTo(r.to || ''); });
  const check = () => run(async () => { onDone(await checkPhoneCode(phone, code)); });
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={onClose}>
      <form className="jk-sheet" role="dialog" aria-modal="true" aria-label="Verify your phone" onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (sentTo) check(); else send(); }}>
        <button type="button" className="jk-icon-btn jk-sheet-close" onClick={onClose} aria-label="Close"><IconClose /></button>
        <h2>Verify your phone</h2>
        <p className="jk-muted">
          We text you a code. Neighbors see a ✓ Verified badge, never your number. Curbsy keeps only a scrambled copy of it,
          so one number works for one account.
        </p>
        {!sentTo ? (
          <input className="jk-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number" aria-label="Mobile number" autoFocus />
        ) : (
          <>
            <p className="jk-muted">Code sent to {sentTo}.</p>
            <input className="jk-input" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code" aria-label="Code" maxLength={10} autoFocus />
          </>
        )}
        {error && <p className="jk-error">{error}</p>}
        <button type="submit" className="jk-btn jk-btn-primary jk-full" disabled={busy || (sentTo ? code.trim().length < 4 : phone.replace(/\D/g, '').length < 10)}>
          {busy ? 'One moment…' : sentTo ? 'Confirm' : 'Text me a code'}
        </button>
        {sentTo && <button type="button" className="jk-btn jk-full" disabled={busy} onClick={() => { setSentTo(''); setCode(''); }}>Use a different number</button>}
      </form>
    </div>
  );
}

export default function Me() {
  const { me, authLoading, setPlus, plus } = useJunk();
  const [naming, setNaming] = useState(false);
  const [phoneSheet, setPhoneSheet] = useState(false);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [contact, setContact] = useState(false);
  const [appeal, setAppeal] = useState(false);
  const [member, setMember] = useState(null);
  const [shareCrops, setShareCrops] = useState(sharesCrops);
  const [tips, setTips] = useState(false);
  const [business, setBusiness] = useState(false);
  const [restoreNote, setRestoreNote] = useState('');
  // Your messages to Curbsy and the replies (shown once there is a reply).
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    if (!me) return;
    myItems().then(setItems).catch((err) => setError(err.message));
    getMember().then(setMember).catch(() => {});
    myContactMessages().then((list) => setNotes(Array.isArray(list) ? list : [])).catch(() => {});
  }, [me]);

  // everything: every app's data and the shared sign-in. Otherwise only Curbsy's data; the sign-in stays for the other apps.
  const removeAccount = async (everything) => {
    setDeleting(everything ? 'all' : 'app');
    try {
      if (everything) await deleteAccount();
      else await deleteAppData('curbsy');
      await signOut();
    } catch (err) {
      setError(err.message);
      setDeleting(false);
      setConfirm(false);
    }
  };

  if (!me) {
    return (
      <main className="jk-page">
        <header className="jk-page-head"><h1>Me</h1></header>
        {!authLoading && <SignInPrompt title="Your stuff" text="Sign in to post items and see what you're giving away." />}
        <p className="jk-legal jk-center"><a href="https://weltzcraft.com/curbsy/terms">Terms</a> · <a href="https://weltzcraft.com/curbsy/privacy">Privacy</a></p>
      </main>
    );
  }

  // The name neighbors see (never the sign-in email); the sign-in name only until the server answers.
  const shownName = (member && member.name) || (me.userDetails && !me.userDetails.includes('@') ? me.userDetails.split(' ')[0] : 'You');
  const live = (items || []).filter((i) => i.status !== 'gone');
  const gone = (items || []).filter((i) => i.status === 'gone');
  return (
    <main className="jk-page">
      <header className="jk-page-head jk-me-head">
        <div className="jk-avatar" aria-hidden="true">{shownName.slice(0, 1).toUpperCase()}</div>
        <div>
          <h1>{shownName}{member && member.card && <BadgeIcons card={member.card} size={20} />}</h1>
          <button type="button" className="jk-link" onClick={() => setNaming(true)}>Change the name neighbors see</button>
          <p className="jk-muted">{items ? `${live.length} up for grabs · ${gone.length} given away` : ' '}</p>
          {member && member.card && (
            <p className="jk-muted jk-me-card">
              <MemberBadges card={member.card} /> {starsLabel(member.card)} · {member.card.pickups} {member.card.pickups === 1 ? 'pickup' : 'pickups'}
            </p>
          )}
          {member && member.phoneCheck && member.card && !member.card.accountVerified && (
            <button type="button" className="jk-link" onClick={() => setPhoneSheet(true)}>Get ✓ Verified: confirm your phone</button>
          )}
        </div>
      </header>

      {error && <p className="jk-error">{error}</p>}
      <StandingNotice member={member} onAppeal={() => setAppeal(true)} />
      {member && member.card && <BadgeList card={member.card} />}
      <PlusCard />
      <SavedSearches />
      <RecentPickups />
      <div className="jk-list-head"><h2>Your listings</h2><Link to="/junk/post" className="jk-chip"><IconPlus size={16} /> Post</Link></div>
      {items && items.length === 0 && (
        <div className="jk-empty jk-empty-small">
          <div className="jk-empty-art" aria-hidden="true"><IconBox size={30} /></div>
          <p className="jk-muted">Nothing posted yet. Snap a photo of something you're getting rid of.</p>
        </div>
      )}
      {live.length > 0 && <div className="jk-grid">{live.map((i) => <ItemCard key={i.id} item={i} />)}</div>}
      {gone.length > 0 && (
        <>
          <div className="jk-list-head"><h2>Given away</h2></div>
          <div className="jk-grid jk-grid-faded">{gone.map((i) => <ItemCard key={i.id} item={i} />)}</div>
        </>
      )}

      <label className="jk-toggle jk-learn-toggle">
        <input type="checkbox" checked={shareCrops} onChange={(e) => { setSharesCrops(e.target.checked); setShareCrops(e.target.checked); }} />
        <span>
          <strong>Help improve item recognition</strong>
          <small>When you fix a name Curbsy guessed, also send a small picture of just that item so it learns. Your full photo and location stay on your phone. Off unless you choose it.</small>
        </span>
      </label>

      <div className="jk-settings">
        <button type="button" className="jk-row-btn" onClick={() => signOut()}>Sign out</button>
        <button type="button" className="jk-row-btn" onClick={() => setTips(true)}>💚 Support Curbsy with a tip</button>
        {canBuy() && (
          <button
            type="button"
            className="jk-row-btn"
            onClick={async () => {
              setRestoreNote('Checking…');
              try {
                const r = await restore();
                if (r) setPlus(r);
                setRestoreNote(r && r.plus ? 'Curbsy Plus is on.' : (r && r.note) || 'Nothing to restore for this Apple ID.');
              } catch (err) { setRestoreNote(err.message); }
            }}
          >
            Restore purchases{restoreNote && <small className="jk-row-note"> · {restoreNote}</small>}
          </button>
        )}
        {notes.some((n) => n.reply) && (
          <div className="jk-row-block">
            <strong>Replies from Curbsy</strong>
            <ul className="jk-replies">
              {notes.filter((n) => n.reply).slice(0, 5).map((n) => (
                <li key={n.id}>
                  <span className="jk-muted">You wrote {timeAgo(n.createdAt)}: “{n.body.length > 120 ? `${n.body.slice(0, 120)}…` : n.body}”</span>
                  <div className="jk-reply">{n.reply}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button type="button" className="jk-row-btn" onClick={() => setContact(true)}>Contact Curbsy</button>
        <button type="button" className="jk-row-btn" onClick={() => setBusiness(true)}>Advertise your business on Curbsy</button>
        <a className="jk-row-btn" href="https://weltzcraft.com/curbsy/terms">Terms of Use</a>
        <a className="jk-row-btn" href="https://weltzcraft.com/curbsy/privacy">Privacy Policy</a>
        <button type="button" className="jk-row-btn jk-danger-text" onClick={() => setConfirm(true)}>Delete account</button>
      </div>
      <StudioCredit />

      {naming && (
        <NameSheet
          current={member && member.customName ? member.name : ''}
          onSaved={(r) => { setMember((m) => ({ ...(m || {}), name: r.name, customName: r.customName })); setNaming(false); }}
          onClose={() => setNaming(false)}
        />
      )}
      {phoneSheet && (
        <PhoneSheet
          onDone={(r) => { setMember((m) => ({ ...(m || {}), phone: r.phone, card: r.card })); setPhoneSheet(false); }}
          onClose={() => setPhoneSheet(false)}
        />
      )}
      {contact && <ContactSheet onClose={() => setContact(false)} />}
      {appeal && <ContactSheet appeal onClose={() => setAppeal(false)} />}
      {business && <AdvertiseSheet kind="sponsor" onClose={() => setBusiness(false)} />}
      {tips && <TipSheet onClose={() => setTips(false)} />}
      {confirm && (
        <div className="jk-sheet-backdrop" role="presentation" onClick={() => setConfirm(false)}>
          <div className="jk-sheet" role="dialog" aria-modal="true" aria-label="Delete account" onClick={(e) => e.stopPropagation()}>
            <h2>Delete your account?</h2>
            <p className="jk-muted">
              Curbsy shares one sign-in with {otherAppNames('curbsy')}. You can delete only your Curbsy data and keep
              using the others. {APP_DATA_NOTE.curbsy}
            </p>
            <p className="jk-muted">Delete everything removes your sign-in and your data in every app. Either way, this can't be undone.</p>
            {plus && plus.plus && !plus.comp && (
              <p className="jk-muted">
                <strong>Deleting your account doesn't cancel Curbsy Plus.</strong> Apple bills it, so cancel it first in
                Settings &gt; your name &gt; Subscriptions.{' '}
                <button type="button" className="jk-link" onClick={() => manageSubscription()}>Manage subscription</button>
              </p>
            )}
            <button type="button" className="jk-btn jk-btn-danger-outline jk-full" disabled={!!deleting} onClick={() => removeAccount(false)}>
              {deleting === 'app' ? 'Deleting…' : 'Delete my Curbsy data'}
            </button>
            <button type="button" className="jk-btn jk-btn-danger jk-full" disabled={!!deleting} onClick={() => removeAccount(true)}>
              {deleting === 'all' ? 'Deleting…' : 'Delete everything'}
            </button>
            <button type="button" className="jk-btn jk-full" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  );
}
