import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../api';

/** Same windows the server enforces (supabase/functions/_shared/chatEdits.ts). */
const UNSEND_MS = 2 * 60_000;
const EDIT_MS = 15 * 60_000;

const defaultTime = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
};

/** Applies a 'draftChatUpdate' (edit or unsend) to the chat list. */
export const applyChatUpdate = (messages, update) => messages.map((m) => (m.id && m.id === update?.id
  ? { ...m, message: update.message, ...(update.unsent ? { unsent: true } : { editedAt: update.editedAt, sig: update.sig }) }
  : m));

/**
 * Draft chat messages. Tap one of your own: Edit (15 minutes) or Unsend (2 minutes). Everyone sees "Edited" or
 * "Message unsent"; the server keeps the original privately for 30 days.
 */
export default function DraftChatMessages({ leagueId, userId, messages, empty, formatTime = defaultTime, onChange }) {
  const [open, setOpen] = useState(null);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [, setTick] = useState(0);
  // Re-check the windows while a menu is open, so Unsend goes away at 2 minutes.
  useEffect(() => {
    if (!open) return undefined;
    const t = setInterval(() => setTick((n) => n + 1), 15_000);
    return () => clearInterval(t);
  }, [open]);

  const age = (m) => Date.now() - Date.parse(m.sentAt);
  const mine = (m) => !!userId && m.userId === userId && !!m.id && !!m.sig && !m.unsent;
  const canEdit = (m) => mine(m) && age(m) <= EDIT_MS;
  const canUnsend = (m) => mine(m) && age(m) <= UNSEND_MS;

  const change = async (m, extra) => {
    setError('');
    try {
      const r = await axios.post(`${API_BASE_URL}/leagues/${leagueId}/chat-edit`, {
        id: m.id, userId: m.userId, sentAt: m.sentAt, original: m.message, sig: m.sig, teamName: m.teamName, ...extra,
      });
      if (onChange) onChange(r.data);
      return true;
    } catch (e) {
      setError(typeof e.response?.data === 'string' ? e.response.data : 'Could not change that message. Try again.');
      return false;
    }
  };
  const save = async (e, m) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (draft.trim() === m.message) { setEditing(null); return; }
    if (await change(m, { message: draft.trim() })) setEditing(null);
  };

  if (!messages.length) return <p className="draft-muted">{empty}</p>;
  return (
    <>
      {messages.map((m, index) => {
        const key = m.id || `${m.sentAt || index}-${index}`;
        const tappable = canEdit(m) || canUnsend(m);
        return (
          <div className={`draft-chat-message${m.unsent ? ' is-unsent' : ''}`} key={key}>
            <div className="draft-chat-meta">
              <strong>{m.teamName || m.displayName || 'Team'}</strong>
              <span>{m.editedAt && !m.unsent ? 'Edited · ' : ''}{formatTime(m.sentAt)}</span>
            </div>
            {editing === key ? (
              <form className="draft-chat-edit" onSubmit={(e) => save(e, m)}>
                <input type="text" maxLength="240" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Edit message" autoFocus />
                <button type="submit" disabled={!draft.trim()}>Save</button>
                <button type="button" className="draft-chat-text-btn" onClick={() => setEditing(null)}>Cancel</button>
              </form>
            ) : tappable ? (
              <button type="button" className="draft-chat-tap" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}>
                {m.message}
              </button>
            ) : (
              <p>{m.unsent ? 'Message unsent' : m.message}</p>
            )}
            {open === key && editing !== key && tappable && (
              <div className="draft-chat-actions">
                {canEdit(m) && <button type="button" className="draft-chat-text-btn" onClick={() => { setOpen(null); setDraft(m.message); setEditing(key); }}>Edit</button>}
                {canUnsend(m) && <button type="button" className="draft-chat-text-btn" onClick={() => { setOpen(null); change(m, { unsend: true }); }}>Unsend</button>}
              </div>
            )}
          </div>
        );
      })}
      {error && <p className="draft-muted" role="alert">{error}</p>}
    </>
  );
}
