// Fantasy Playoff Showdown feedback: "Send feedback" on the Leagues screen (app and hood-league.com/playoffs).
// People send an idea or a problem. Each one is saved in playoff_feedback (read by the daily review) and emailed
// to support with Reply-To set to the sender, so a reply goes straight back to them.
//
// Route (sign-in needed): POST playoff/feedback { kind: 'idea' | 'problem', message, leagueId?, appVersion? }.
// Limits: 6 per person per day (dbRule in api/rateLimit.ts), and at most MAIL_PER_DAY emails a day in total
// (the shared Resend plan sends sign-in emails too); past that the feedback is still saved, just not emailed.

import type { Ctx, Res } from './handlers.ts';

export const FEEDBACK_KINDS = ['idea', 'problem'] as const;
export type FeedbackKind = typeof FEEDBACK_KINDS[number];
export const FEEDBACK_MIN = 3;
export const FEEDBACK_MAX = 2000;
export const MAIL_PER_DAY = 40;

export interface FeedbackRow {
  user_id: string;
  name: string | null;
  email: string | null;
  kind: FeedbackKind;
  message: string;
  league_id: string | null;
  league_name: string | null;
  source: 'app' | 'web';
  app_version: string | null;
  user_agent: string | null;
}

export interface FeedbackMail { subject: string; text: string; html: string; replyTo: string | null }

export interface FeedbackDeps {
  /** Saves the row; returns its id. */
  save(row: FeedbackRow): Promise<string>;
  /** Marks the row as emailed. */
  emailed(id: string): Promise<void>;
  /** Feedback emails sent since the given time (all senders), for the daily mail cap. */
  mailedSince(iso: string): Promise<number>;
  /** The league's name, when this person is in it (organizer, team owner or viewer); null otherwise. */
  leagueFor(leagueId: string, userId: string): Promise<string | null>;
  /** Sends the email to support; false when it couldn't (no key, Resend error). */
  send?(mail: FeedbackMail): Promise<boolean>;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function feedbackMail(row: FeedbackRow, when: Date): FeedbackMail {
  const label = row.kind === 'problem' ? 'Problem' : 'Idea';
  const who = row.name || 'Someone';
  const where = row.source === 'app' ? `iPhone app${row.app_version ? ` ${row.app_version}` : ''}` : 'website';
  const facts: [string, string][] = [
    ['From', `${who}${row.email ? ` <${row.email}>` : ''}`],
    ['League', row.league_name || 'None picked'],
    ['Sent from', where],
    ['When', when.toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' }) + ' Central'],
  ];
  const short = row.message.replace(/\s+/g, ' ').trim();
  const subject = `Showdown ${label.toLowerCase()}: ${short.length > 60 ? short.slice(0, 57) + '...' : short}`;
  const text = `${label} from ${who}\n\n${row.message}\n\n${facts.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nReply to this email to answer them.`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.5;color:#111">`
    + `<p style="margin:0 0 4px;font-weight:700">${label} from ${esc(who)}</p>`
    + `<p style="margin:0 0 16px;white-space:pre-wrap">${esc(row.message)}</p>`
    + `<table style="font-size:13px;color:#555;border-collapse:collapse">`
    + facts.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0">${k}</td><td style="padding:2px 0">${esc(v)}</td></tr>`).join('')
    + `</table><p style="font-size:13px;color:#555">Reply to this email to answer them.</p></div>`;
  return { subject, text, html, replyTo: row.email };
}

export async function feedbackRoute(ctx: Ctx, deps: FeedbackDeps | null, method: string, parts: string[], data: unknown): Promise<Res | null> {
  if (parts[0] !== 'playoff' || parts[1] !== 'feedback' || parts[2]) return null;
  if (method !== 'POST') return { status: 405, body: 'Use POST.' };
  if (!deps) return { status: 503, body: 'Feedback is not available here.' };
  if (!ctx.userId) return { status: 401, body: 'Sign in to send feedback.' };
  const b = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const kind = FEEDBACK_KINDS.includes(b.kind as FeedbackKind) ? b.kind as FeedbackKind : null;
  if (!kind) return { status: 400, body: 'Pick idea or problem.' };
  // Control characters out (tabs and new lines stay), then trim.
  // deno-lint-ignore no-control-regex
  const message = String(b.message ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (message.length < FEEDBACK_MIN) return { status: 400, body: 'Write a little more so we know what you mean.' };
  if (message.length > FEEDBACK_MAX) return { status: 400, body: `Keep it under ${FEEDBACK_MAX} characters.` };
  const leagueId = typeof b.leagueId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(b.leagueId) ? b.leagueId : null;
  const leagueName = leagueId ? await deps.leagueFor(leagueId, ctx.userId).catch(() => null) : null;
  const ua = ctx.userAgent ?? '';
  const version = typeof b.appVersion === 'string' && /^[0-9][0-9.]{0,15}( \([0-9]{1,6}\))?$/.test(b.appVersion) ? b.appVersion : null;
  const row: FeedbackRow = {
    user_id: ctx.userId,
    name: ctx.displayName ? ctx.displayName.slice(0, 80) : null,
    email: ctx.userEmail ?? null,
    kind,
    message,
    league_id: leagueName ? leagueId : null,
    league_name: leagueName ? leagueName.slice(0, 120) : null,
    source: /PlayoffApp/.test(ua) ? 'app' : 'web',
    app_version: /PlayoffApp/.test(ua) ? version : null,
    user_agent: ua ? ua.slice(0, 300) : null,
  };
  const id = await deps.save(row);
  // Email it now when under today's cap; the daily review reads the table either way.
  if (deps.send) {
    try {
      const day = new Date(ctx.now().getTime() - 86_400_000).toISOString();
      if (await deps.mailedSince(day) < MAIL_PER_DAY && await deps.send(feedbackMail(row, ctx.now()))) await deps.emailed(id);
    } catch (e) {
      ctx.log.warn('playoff feedback email failed', e);
    }
  }
  return { status: 200, body: { ok: true } };
}
