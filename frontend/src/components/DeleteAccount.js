import React, { useState } from 'react';
import { deleteAccount, deleteAppData } from '../junk/junkApi';
import { supabase } from '../supabaseClient';
import { APP_DATA_NOTE, SHARED_APPS, otherAppNames } from '../sharedApps';
import './DeleteAccount.css';

// "Delete account" for Hood League and Weltzcraft Games (App Store guideline 5.1.1(v)). The sign-in is shared with
// Curbsy, Fantasy Playoff Showdown and Stork View, so people choose: delete only this app's data and keep the sign-in
// for the others, or delete everything (every app's data and the sign-in).
export default function DeleteAccount({ app = 'hoodleague', className = '', onDeleted }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const name = SHARED_APPS[app];

  const remove = async (everything) => {
    setBusy(everything ? 'all' : 'app');
    setError('');
    try {
      if (everything) await deleteAccount();
      else await deleteAppData(app);
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      if (onDeleted) onDeleted();
      else window.location.assign('/');
    } catch (err) {
      setError(err?.message || 'Could not delete. Try again.');
      setBusy('');
    }
  };

  if (!open) {
    return (
      <button type="button" className={`delete-account-link ${className}`} onClick={() => setOpen(true)}>
        Delete account
      </button>
    );
  }
  return (
    <div className={`delete-account-box ${className}`} role="group" aria-label="Delete account">
      <strong>Delete your account?</strong>
      <p>{name} shares one sign-in with {otherAppNames(app)}. You can delete only your {name} data and keep using the others.</p>
      <p>{APP_DATA_NOTE[app]}</p>
      <p>Delete everything removes your sign-in and your data in every app. Either way, this can't be undone.</p>
      {error && <p className="delete-account-error" role="alert">{error}</p>}
      <div className="delete-account-actions">
        <button type="button" className="delete-account-app" disabled={!!busy} onClick={() => remove(false)}>
          {busy === 'app' ? 'Deleting…' : `Delete my ${name} data`}
        </button>
        <button type="button" className="delete-account-confirm" disabled={!!busy} onClick={() => remove(true)}>
          {busy === 'all' ? 'Deleting…' : 'Delete everything'}
        </button>
        <button type="button" className="delete-account-cancel" disabled={!!busy} onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
