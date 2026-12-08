// Keeps people's email addresses out of anything other players can see (team names, owner names, chat names).
// Someone who signed up with no name (email sign-up left blank, or Apple with the name hidden) shows as the start
// of their email ("jsmith"), never the whole address.

const EMAIL_IN_TEXT = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi;

/** The part before the @, or null. */
export function emailName(email: string | null | undefined): string | null {
  const local = String(email ?? '').split('@')[0].trim();
  return local || null;
}

/** The text with any email address in it cut down to the part before the @. */
export function hideEmail(text: string, fallback = 'Player'): string {
  if (typeof text !== 'string') return text;
  if (!text.includes('@')) return text;
  return text.replace(EMAIL_IN_TEXT, (m) => m.split('@')[0]).trim() || fallback;
}

/** Same, for a value that may be missing. */
export const hideEmailOrNull = (text: string | null | undefined): string | null => (typeof text === 'string' ? hideEmail(text) : text ?? null);
