// Showdown "Send feedback": `node --test supabase/tests/playoffFeedback.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Ctx } from '../functions/_shared/handlers.ts';
import { feedbackMail, feedbackRoute, MAIL_PER_DAY, type FeedbackDeps, type FeedbackMail, type FeedbackRow } from '../functions/_shared/playoffFeedback.ts';
import { dbRule } from '../functions/api/rateLimit.ts';

function world(opts: { mailed?: number; sendOk?: boolean; noSend?: boolean } = {}) {
  const rows: (FeedbackRow & { id: string; emailed?: boolean })[] = [];
  const mails: FeedbackMail[] = [];
  const deps: FeedbackDeps = {
    save: async (row) => { rows.push({ ...row, id: String(rows.length + 1) }); return String(rows.length); },
    emailed: async (id) => { rows.find((r) => r.id === id)!.emailed = true; },
    mailedSince: async () => opts.mailed ?? 0,
    leagueFor: async (id, userId) => (id === 'lg1' && userId === 'u1' ? 'Family League' : null),
    send: opts.noSend ? undefined : async (m) => { mails.push(m); return opts.sendOk ?? true; },
  };
  const ctx = (extra: Partial<Ctx> = {}) => ({
    userId: 'u1', displayName: 'Sam', userEmail: 'sam@example.com', userAgent: 'Mozilla/5.0 PlayoffApp',
    now: () => new Date('2026-12-14T18:00:00Z'), log: { warn() {}, error() {}, info() {} }, ...extra,
  }) as unknown as Ctx;
  return { rows, mails, deps, ctx };
}

test('feedback: saves, emails support, reply goes to the sender', async () => {
  const w = world();
  const r = await feedbackRoute(w.ctx(), w.deps, 'POST', ['playoff', 'feedback'], { kind: 'problem', message: '  Draft timer froze on pick 4  ', leagueId: 'lg1', appVersion: '1.0.4 (76)' });
  assert.equal(r?.status, 200);
  assert.equal(w.rows.length, 1);
  const row = w.rows[0];
  assert.equal(row.message, 'Draft timer froze on pick 4');
  assert.equal(row.league_name, 'Family League');
  assert.equal(row.source, 'app');
  assert.equal(row.app_version, '1.0.4 (76)');
  assert.ok(row.emailed);
  assert.equal(w.mails[0].replyTo, 'sam@example.com');
  assert.match(w.mails[0].subject, /^Showdown problem: Draft timer froze/);
  assert.match(w.mails[0].text, /League: Family League/);
});

test('feedback: needs sign-in, a kind, and a real message', async () => {
  const w = world();
  assert.equal((await feedbackRoute(w.ctx({ userId: null }), w.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: 'hello' }))?.status, 401);
  assert.equal((await feedbackRoute(w.ctx(), w.deps, 'POST', ['playoff', 'feedback'], { kind: 'rant', message: 'hello' }))?.status, 400);
  assert.equal((await feedbackRoute(w.ctx(), w.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: ' a ' }))?.status, 400);
  assert.equal((await feedbackRoute(w.ctx(), w.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: 'x'.repeat(2001) }))?.status, 400);
  assert.equal((await feedbackRoute(w.ctx(), w.deps, 'GET', ['playoff', 'feedback'], null))?.status, 405);
  assert.equal(await feedbackRoute(w.ctx(), w.deps, 'POST', ['playoff', 'abc123'], {}), null, 'other playoff routes pass through');
  assert.equal(w.rows.length, 0);
});

test('feedback: a league they are not in is left off; website sends no app version', async () => {
  const w = world();
  await feedbackRoute(w.ctx({ userAgent: 'Mozilla/5.0 Safari' }), w.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: 'Add a trade block', leagueId: 'lg2', appVersion: '1.0' });
  assert.equal(w.rows[0].league_id, null);
  assert.equal(w.rows[0].source, 'web');
  assert.equal(w.rows[0].app_version, null);
});

test('feedback: still saved when the daily email cap is hit or sending fails', async () => {
  const capped = world({ mailed: MAIL_PER_DAY });
  await feedbackRoute(capped.ctx(), capped.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: 'More GIFs' });
  assert.equal(capped.rows.length, 1);
  assert.equal(capped.mails.length, 0);
  const failing = world({ sendOk: false });
  await feedbackRoute(failing.ctx(), failing.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: 'More GIFs' });
  assert.equal(failing.rows[0].emailed, undefined);
  const noKey = world({ noSend: true });
  assert.equal((await feedbackRoute(noKey.ctx(), noKey.deps, 'POST', ['playoff', 'feedback'], { kind: 'idea', message: 'More GIFs' }))?.status, 200);
});

test('feedback: email escapes what people type', () => {
  const m = feedbackMail({ user_id: 'u', name: '<b>Sam</b>', email: null, kind: 'idea', message: '<script>x</script>', league_id: null, league_name: null, source: 'web', app_version: null, user_agent: null }, new Date());
  assert.ok(!m.html.includes('<script>'));
  assert.ok(!m.html.includes('<b>Sam'));
  assert.equal(m.replyTo, null);
});

test('feedback: limited per person per day in the database', () => {
  const r = dbRule('POST', 'playoff/feedback');
  assert.equal(r?.kind, 'feedback');
  assert.equal(r?.max, 6);
});
