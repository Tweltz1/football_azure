// Curbsy phone alerts from one person to another: a new chat message, and "I'm on my way" to the poster.
// Everyone gets these (not a Plus perk) once alerts are on for their phone. There are no quiet hours: someone is
// waiting on the other end, and people can mute Curbsy on the phone itself.

import type { Ctx } from './handlers.ts';
import type { PushNote, PushResult } from './applePush.ts';
import type { PlusDeps } from './junkPlus.ts';

/** Longest message text shown in an alert. */
export const ALERT_BODY_CHARS = 160;

/** Message text for an alert: one line, without the "(sent by Curbsy)" ending, cut to a sensible length. */
export function alertText(body: string): string {
  const line = body.replace(/\(sent by Curbsy\)\s*$/i, '').replace(/\s+/g, ' ').trim();
  const chars = [...line];
  return chars.length > ALERT_BODY_CHARS ? `${chars.slice(0, ALERT_BODY_CHARS - 1).join('').trimEnd()}…` : line;
}

/** Where a tapped alert opens the chat: `otherId` is the person the reader is talking to. */
export const chatPath = (itemId: string, otherId: string) => `/junk/chat/${itemId}/${otherId}`;

/**
 * Sends one alert to every phone this person turned alerts on for. Never throws: what caused it (a message, a claim)
 * is already saved. `kind` goes in the 30-day alert log instead of the text, which can hold names and messages.
 */
export async function alertPerson(ctx: Ctx, deps: PlusDeps, userId: string, kind: 'message' | 'trip', note: PushNote): Promise<void> {
  const { store, push } = deps;
  if (!push) return;
  try {
    const phones = await store.pushTokens([userId]);
    const results: PushResult[] = [];
    if (phones.length) {
      const dead = await push.send(phones.map((t) => ({ token: t.token, sandbox: t.sandbox })), note, (r) => results.push(r));
      if (dead.length) await store.dropPushTokens(dead);
    }
    await store.logAlert?.(userId, kind, phones.length, results);
  } catch (error) {
    ctx.log.warn(`junk: ${kind} alert failed`, error);
  }
}
