// Account screen of the Fantasy Playoff Showdown app: who's signed in, draft alerts, light/dark, help links,
// sign out and Delete account (App Store guideline 5.1.1(v)).
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { signOut, useAuth } from '../AuthContext';
import { deleteAccount, deleteAppData } from '../junk/junkApi';
import { APP_DATA_NOTE, otherAppNames } from '../sharedApps';
import { supabase } from '../supabaseClient';
import { usePlayoffTheme } from '../components/playoffTheme';
import { APP_NAME, alertStatus, alertsSaved, cardReasonText, haptic, inPlayoffApp, sendTestAlert, showSampleDraftCard, turnOffDraftAlerts, turnOnDraftAlerts } from './native';
import { SITE } from './PlayoffWelcome';
import { canBuy, restore } from '../components/extras/store';
import { BellIcon, ChevronLeft, ChevronRight } from './icons';

const PROVIDERS = { apple: 'Apple', google: 'Google', email: 'Email' };

export default function PlayoffAccount() {
  // Opened from inside a league (More > Account and settings): back goes to that league.
  const back = useLocation().state?.back;
  const { user } = useAuth() || {};
  const [, , chooseTheme, themeChoice] = usePlayoffTheme();
  const [alerts, setAlerts] = useState(null); // null = checking
  const [alertNote, setAlertNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameNote, setNameNote] = useState('');

  useEffect(() => {
    alertStatus().then((s) => setAlerts(s === 'none' ? 'none' : s === 'granted' && alertsSaved() ? 'on' : 'off'));
  }, []);

  const flipAlerts = async () => {
    haptic('select');
    setAlertNote('');
    if (alerts === 'on') { await turnOffDraftAlerts(); setAlerts('off'); return; }
    const r = await turnOnDraftAlerts();
    if (r.ok) { setAlerts('on'); haptic('success'); } else setAlertNote(r.reason);
  };

  const [testing, setTesting] = useState(false);
  const testAlert = async () => {
    haptic('select');
    setTesting(true);
    setAlertNote('');
    try {
      const sent = await sendTestAlert();
      setAlertNote(sent ? 'Test alert sent. It should show up in a few seconds.' : "No alert went out. Check Settings > Notifications > Showdown, then turn Alerts off and on here.");
    } catch (e) {
      setAlertNote('Could not send a test alert. Try again in a minute.');
    }
    setTesting(false);
  };

  const [cardNote, setCardNote] = useState('');
  const sampleCard = async () => {
    haptic('select');
    const r = await showSampleDraftCard();
    setCardNote(r.started ? 'Sample card is on. Lock your iPhone to see it on the Lock Screen. It goes away in 2 minutes.' : cardReasonText(r.reason));
  };

  const [buyNote, setBuyNote] = useState('');
  const bringBack = async () => {
    haptic('select');
    setBuyNote('Checking the App Store...');
    try {
      const r = await restore();
      const packs = r?.packs?.length || 0;
      setBuyNote(!r || (!packs && !r.unusedPasses) ? r?.note || "This Apple ID has nothing to restore. A League Pass is always with its league already." : `Restored. You have ${packs} team pack${packs === 1 ? '' : 's'}${r.unusedPasses ? ` and ${r.unusedPasses} unused League Pass${r.unusedPasses === 1 ? '' : 'es'}` : ''}.`);
    } catch (e) { setBuyNote(e.message); }
  };

  const startName = () => { haptic('select'); setNameDraft(user?.displayName || ''); setNameNote(''); setEditingName(true); };
  const saveName = async (event) => {
    event.preventDefault();
    const next = nameDraft.trim().slice(0, 40);
    if (!next) { setNameNote('Type the name your league should see.'); return; }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ data: { display_name: next } });
    setBusy(false);
    if (err) { setNameNote(err.message || 'Could not save. Try again.'); haptic('error'); return; }
    haptic('success');
    setEditingName(false);
  };

  // everything: every app's data and the shared sign-in. Otherwise only this app's data; the sign-in stays for the others.
  const remove = async (everything) => {
    setBusy(everything ? 'all' : 'app');
    setError('');
    try {
      await turnOffDraftAlerts();
      if (everything) await deleteAccount();
      else await deleteAppData('playoffs');
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      window.location.assign('/playoffs');
    } catch (err) {
      setError(err?.message || 'Could not delete the account. Try again.');
      setBusy(false);
    }
  };

  return (
    <div className="pa-screen pa-account">
      <nav className="pa-navbar">
        <Link to={back || '/playoffs'} className="pa-back" onClick={() => haptic('select')}><ChevronLeft size={22} />{back ? 'League' : 'Leagues'}</Link>
      </nav>
      <header className="pa-largetitle"><h1>Account</h1></header>

      <section className="pa-group">
        {editingName ? (
          <form className="pa-row pa-name-form" onSubmit={saveName}>
            <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="Your name" maxLength={40} autoFocus autoComplete="name" aria-label="Your name" />
            <button type="submit" className="pa-name-save" disabled={busy}>Save</button>
          </form>
        ) : (
          <button type="button" className="pa-row pa-me pa-row-link" onClick={startName} aria-label="Change your name">
            <span className="pa-me-avatar" aria-hidden="true">{String(user?.displayName || user?.email || user?.userDetails || '?').slice(0, 1).toUpperCase()}</span>
            <span className="pa-row-main"><strong>{user?.displayName || 'Add your name'}</strong><small>{user?.email || ''}{user?.identityProvider ? ` · ${PROVIDERS[user.identityProvider] || user.identityProvider}` : ''}</small></span>
            <ChevronRight size={18} />
          </button>
        )}
        {nameNote && <p className="pa-row-note">{nameNote}</p>}
      </section>

      <h2 className="pa-group-title">{alerts === 'none' ? 'Settings' : 'Draft night'}</h2>
      <section className="pa-group">
        {alerts !== 'none' && (
        <div className="pa-row">
          <span className="pa-row-icon"><BellIcon size={20} /></span>
          <span className="pa-row-main"><strong>Alerts</strong><small>Bowl games, playoff clinches, draft start, your pick, @mentions, chat and round results</small></span>
          {alerts === 'none' ? <small className="pa-muted">iPhone app only</small> : (
            <button type="button" role="switch" aria-checked={alerts === 'on'} aria-label="Alerts" className={`pa-switch${alerts === 'on' ? ' is-on' : ''}`} disabled={alerts === null} onClick={flipAlerts}><span /></button>
          )}
        </div>
        )}
        {alerts === 'on' && (
          <button type="button" className="pa-row pa-row-link" onClick={testAlert} disabled={testing}>
            <span className="pa-row-main"><strong>{testing ? 'Sending...' : 'Send a test alert'}</strong></span>
          </button>
        )}
        {alertNote && <p className="pa-row-note">{alertNote}</p>}
        {inPlayoffApp() && (
          <button type="button" className="pa-row pa-row-link" onClick={sampleCard}>
            <span className="pa-row-main"><strong>Show a sample draft card</strong><small>The Lock Screen card you get during a live draft</small></span>
          </button>
        )}
        {cardNote && <p className="pa-row-note">{cardNote}</p>}
        <div className="pa-row">
          <span className="pa-row-main"><strong>Appearance</strong></span>
          <div className="pa-segment" role="radiogroup" aria-label="Appearance">
            {[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([t, label]) => (
              <button key={t} type="button" role="radio" aria-checked={themeChoice === t} className={themeChoice === t ? 'is-on' : ''} onClick={() => { if (themeChoice !== t) { haptic('select'); chooseTheme(t); } }}>{label}</button>
            ))}
          </div>
        </div>
      </section>

      <h2 className="pa-group-title">Help</h2>
      <section className="pa-group">
        {canBuy() && <button type="button" className="pa-row pa-row-link" onClick={bringBack}><span className="pa-row-main"><strong>Restore purchases</strong><small>Team packs you already bought</small></span></button>}
        {buyNote && <p className="pa-row-note">{buyNote}</p>}
        <a className="pa-row pa-row-link" href="https://weltzcraft.com/support/hood-league/"><span className="pa-row-main"><strong>Support</strong></span><ChevronRight size={18} /></a>
        <a className="pa-row pa-row-link" href={`${SITE}/privacy.html`}><span className="pa-row-main"><strong>Privacy</strong></span><ChevronRight size={18} /></a>
        <a className="pa-row pa-row-link" href={`${SITE}/terms.html`}><span className="pa-row-main"><strong>Terms</strong></span><ChevronRight size={18} /></a>
      </section>

      <section className="pa-group">
        <button type="button" className="pa-row pa-row-btn" onClick={() => { haptic('light'); turnOffDraftAlerts().finally(signOut); }}>Sign out</button>
        {!confirm ? (
          <button type="button" className="pa-row pa-row-btn is-danger" onClick={() => { haptic('warning'); setConfirm(true); }}>Delete account</button>
        ) : (
          <div className="pa-row pa-delete">
            <strong>Delete your account?</strong>
            <p>{APP_NAME} shares one sign-in with {otherAppNames('playoffs')}. You can delete only your Showdown data and keep using the others.</p>
            <p>{APP_DATA_NOTE.playoffs}</p>
            <p>Delete everything removes your sign-in and your data in every app. Either way, this can't be undone.</p>
            {error && <p className="pa-error" role="alert">{error}</p>}
            <div className="pa-delete-actions">
              <button type="button" className="pa-btn pa-btn-danger-outline pa-delete-wide" disabled={!!busy} onClick={() => remove(false)}>{busy === 'app' ? 'Deleting…' : 'Delete my Showdown data'}</button>
              <button type="button" className="pa-btn pa-btn-danger" disabled={!!busy} onClick={() => remove(true)}>{busy === 'all' ? 'Deleting…' : 'Delete everything'}</button>
              <button type="button" className="pa-btn pa-btn-plain" disabled={!!busy} onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      <p className="pa-footer">{APP_NAME} by Weltzcraft Studios · Not affiliated with the NFL</p>
    </div>
  );
}
