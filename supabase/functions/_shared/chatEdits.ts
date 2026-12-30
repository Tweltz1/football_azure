// Unsend and edit for chat messages (Fantasy Playoff Showdown / playoff league, Curbsy messages, Hood League draft chat).
// Rules, the same in every app and checked here on the server:
// - Unsend within 2 minutes of sending. The message is replaced by "Message unsent" for everyone.
// - Edit text within 15 minutes of sending (from when it was first sent, not the last edit). It then shows "Edited".
// - GIFs and photos can be unsent, not edited.
// - Before a message changes, the version people saw is saved privately in chat_history (service key only) and deleted
//   after 30 days, so reports and moderation still see what was really said.

export const UNSEND_MS = 2 * 60_000;
export const EDIT_MS = 15 * 60_000;
export const KEEP_DAYS = 30;
/** What an unsent message reads as, also for app versions that don't know about unsending yet. */
export const UNSENT_TEXT = 'Message unsent';

export type ChatApp = 'playoff' | 'curbsy' | 'hoodleague';
export interface ChatHistoryRow {
  app: ChatApp;
  /** League id, or Curbsy "<item>/<personA>/<personB>". */
  room: string;
  messageId: string;
  userId: string;
  kind: 'edited' | 'unsent' | 'removed';
  /** The message as people saw it before the change (text, GIF, photo). */
  original: Record<string, unknown>;
  at: string;
}
/** Private copies of changed messages (Supabase table chat_history). */
export interface ChatHistory {
  save(row: ChatHistoryRow): Promise<void>;
}

/** Why the change isn't allowed, or '' when it is. */
export function unsendBlock(sentAt: string, nowMs: number): string {
  const t = Date.parse(sentAt);
  if (!Number.isFinite(t) || nowMs - t > UNSEND_MS) return 'You can unsend a message for 2 minutes after sending it.';
  return '';
}
export function editBlock(sentAt: string, nowMs: number, opts: { media?: boolean; unsent?: boolean } = {}): string {
  if (opts.unsent) return 'That message was unsent.';
  if (opts.media) return 'GIFs and photos can be unsent, not edited.';
  const t = Date.parse(sentAt);
  if (!Number.isFinite(t) || nowMs - t > EDIT_MS) return 'You can edit a message for 15 minutes after sending it.';
  return '';
}

/** Saves the original first; the change only goes ahead once it's kept. Returns an error message or ''. */
export async function keepOriginal(history: ChatHistory | undefined, row: ChatHistoryRow): Promise<string> {
  if (!history) return 'Editing messages is not available here.';
  try {
    await history.save(row);
    return '';
  } catch {
    return 'Could not change that message right now. Try again in a minute.';
  }
}

// Hood League's draft chat is never stored: messages only pass through to the people in the room. To let the server
// check who sent a message, when, and what it said, each message carries a signature over exactly that.
const bytes = (s: string) => new TextEncoder().encode(s);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export function chatSigner(secret: string) {
  const key = crypto.subtle.importKey('raw', bytes(`chat-edit:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return async (data: string) => hex(await crypto.subtle.sign('HMAC', await key, bytes(data))).slice(0, 40);
}
/** The text that the signature covers. */
export const draftChatSigned = (m: { id: string; leagueId: string; userId: string; sentAt: string; message: string }) =>
  JSON.stringify([m.id, m.leagueId, m.userId, m.sentAt, m.message]);
