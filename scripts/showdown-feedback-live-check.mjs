// Live check of Fantasy Playoff Showdown "Send feedback" on hood-league.com/playoffs, phone size, signed in.
// Makes one throwaway account (delivered+pqa-*@resend.dev) and one test league, sends a Problem through the real
// page, checks the saved row and that the support email went out, then deletes the row, league and account.
// The email itself lands in the support inbox (subject starts "Showdown problem: [Live check]").
// Needs SUPABASE_URL, SERVICE_KEY, ANON_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID. Log: pass/fail lines only.
import { chromium } from 'playwright';
import fs from 'node:fs';

const { SUPABASE_URL, SERVICE_KEY, ANON_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID } = process.env;
const API = `${SUPABASE_URL}/functions/v1/api/playoff`;
const admin = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };
const stamp = Date.now().toString(36);
const results = [];
const check = (name, ok, note = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? `: ${note}` : ''}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = async (query) => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_ID}/database/query`, { method: 'POST', headers: { Authorization: `Bearer ${SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  return r.json();
};
let user = null;
let leagueId = null;
const call = async (method, path, body, token = user?.token) => {
  const r = await fetch(`${API}${path}`, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data };
};

fs.mkdirSync('out', { recursive: true });
try {
  const email = `delivered+pqa-fb-${stamp}@resend.dev`;
  const password = `Pqa-${stamp}-${Math.random().toString(36).slice(2)}!`;
  const c = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, { method: 'POST', headers: admin, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { display_name: 'QA Feedback' } }) });
  const cu = await c.json();
  const t = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const session = await t.json();
  user = { id: cu.id, session, token: session.access_token };
  check('test account made and signed in', !!user.id && !!user.token);

  let r = await call('POST', '', { name: `QA feedback check ${stamp}` });
  leagueId = r.data?.id; check('test league made', r.status === 200 && !!leagueId);

  r = await call('POST', '/feedback', { kind: 'idea', message: 'hi there' }, null);
  check('signed out is refused', r.status === 401, `HTTP ${r.status}`);
  r = await call('POST', '/feedback', { kind: 'idea', message: '  ' });
  check('empty message is refused', r.status === 400, `HTTP ${r.status}`);

  // The real page on a phone, signed in.
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const key = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
  await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('qa')) { localStorage.setItem(k, JSON.stringify(s)); sessionStorage.setItem('qa', '1'); } }, [key, session]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('https://hood-league.com/playoffs', { waitUntil: 'domcontentloaded' });
  const row = page.locator('button.pa-row', { hasText: 'Send feedback' });
  await row.waitFor({ state: 'visible', timeout: 20000 });
  check('Leagues page shows Send feedback', true);
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'out/1-leagues.png' });
  await row.click();
  await page.locator('#pa-feedback-text').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('button[role=radio]', { hasText: 'Problem' }).click();
  await page.fill('#pa-feedback-text', `[Live check] Test problem from the feedback live check ${stamp}. Safe to ignore.`);
  // The league list arrives a moment after the page opens.
  await page.locator(`#pa-feedback-league option[value="${leagueId}"]`).waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
  const options = await page.locator('#pa-feedback-league option').allTextContents();
  check('league list has the test league', options.some((o) => o.includes(`QA feedback check ${stamp}`)), `${options.length} options`);
  await page.selectOption('#pa-feedback-league', leagueId);
  await page.screenshot({ path: 'out/2-filled.png' });
  await page.locator('button[type=submit]', { hasText: 'Send' }).click();
  await page.getByText('Thanks, we got it').waitFor({ state: 'visible', timeout: 15000 });
  check('Send shows the thanks screen', true);
  await page.screenshot({ path: 'out/3-thanks.png' });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check('no sideways scroll on a phone', sw <= 394, `${sw}px`);
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();

  await sleep(2000);
  const rows = await sql(`select kind, league_name, source, status, emailed_at is not null as emailed, name from public.playoff_feedback where user_id = '${user.id}'`);
  const fb = Array.isArray(rows) ? rows[0] : null;
  check('saved in playoff_feedback', !!fb && fb.kind === 'problem' && fb.source === 'web' && fb.status === 'new', JSON.stringify(rows).slice(0, 120));
  check('league name saved', fb?.league_name === `QA feedback check ${stamp}`);
  check('support email sent (Resend accepted it)', fb?.emailed === true);
} catch (e) {
  results.push(`FAIL  crashed: ${e.message}`);
} finally {
  if (user?.id) {
    const del = await sql(`with f as (delete from public.playoff_feedback where user_id = '${user.id}' returning 1) select count(*) as n from f`).catch(() => null);
    results.push(`INFO  feedback rows deleted: ${JSON.stringify(del)}`);
  }
  if (leagueId) {
    const d = await call('DELETE', `/${leagueId}`);
    await sql(`delete from playoff_league_backups where data->>'name' = 'QA feedback check ${stamp}'`).catch(() => {});
    results.push(`INFO  test league deleted: HTTP ${d.status}`);
  }
  if (user?.id) {
    const d = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: admin });
    results.push(`INFO  test account deleted: HTTP ${d.status}`);
  }
  console.log(results.join('\n'));
  fs.writeFileSync('out/results.txt', results.join('\n'));
  if (results.some((x) => x.startsWith('FAIL'))) process.exitCode = 1;
}
