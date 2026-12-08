// End-to-end check of email sign-up confirmation and password reset on the hobby apps' shared Supabase project.
// Uses admin "generate link" (the same links the emails carry, without sending email), opens them in a real
// browser and checks where people land. Test accounts are delivered+e2e-*@resend.dev and are deleted at the end.
// Needs SUPABASE_URL, SERVICE_KEY, ANON_KEY. Prints no keys or tokens.
import { chromium } from 'playwright';

const { SUPABASE_URL, SERVICE_KEY, ANON_KEY } = process.env;
const SITE = 'https://hood-league.com';
const admin = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };
const results = [];
const made = new Set();
const stamp = Date.now().toString(36);
const mail = (tag) => `delivered+e2e-${tag}-${stamp}@resend.dev`;

const call = async (path, init = {}, headers = admin) => {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: res.status, json, location: res.headers.get('location') };
};
const link = async (type, email, redirect, password) => {
  made.add(email);
  const r = await call('admin/generate_link', { method: 'POST', body: JSON.stringify({ type, email, password, redirect_to: redirect }) });
  if (r.status >= 300) throw new Error(`generate_link ${type}: HTTP ${r.status} ${r.json?.msg || r.json?.error_description || ''}`);
  return r.json.properties || r.json;
};
const check = async (name, fn) => {
  try { const note = await fn(); results.push(`PASS  ${name}${note ? `: ${note}` : ''}`); } catch (e) { results.push(`FAIL  ${name}: ${e.message}`); }
};
const signedInEmail = (page) => page.evaluate(() => {
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (/^sb-.*-auth-token$/.test(k)) { try { return JSON.parse(localStorage.getItem(k)).user.email; } catch { return null; } }
  }
  return null;
});
const passwordWorks = async (email, password) => (await call('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }, { apikey: ANON_KEY, 'Content-Type': 'application/json' })).status === 200;

const browser = await chromium.launch();
const open = async (url, mobile) => {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : {});
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(6000);
  return page;
};

// 1. Sign-up confirmation links on the websites (also where the iPhone apps' emails open: Safari, same pages).
for (const [tag, path] of [['league', '/'], ['playoffs', '/playoffs'], ['games', '/games']]) {
  await check(`Confirm sign-up link lands signed in on ${SITE}${path}`, async () => {
    const email = mail(`signup-${tag}`);
    const p = await link('signup', email, `${SITE}${path}`, 'E2e-pass-123456');
    const page = await open(p.action_link, true);
    let who = await signedInEmail(page);
    for (let i = 0; i < 15 && who !== email; i += 1) { await page.waitForTimeout(1000); who = await signedInEmail(page); }
    const url = new URL(page.url());
    await page.context().close();
    if (url.origin !== SITE) throw new Error(`landed on ${url.origin}${url.pathname}`);
    if (!url.pathname.startsWith(path)) throw new Error(`landed on ${url.pathname}, wanted ${path}`);
    if (who !== email) throw new Error('page did not sign the person in');
    if (!(await passwordWorks(email, 'E2e-pass-123456'))) throw new Error('password sign-in after confirming failed');
    return `landed on ${url.pathname}, signed in, password sign-in works`;
  });
}

// 2. Forgot password on the websites: link opens "Choose a new password", saving it works.
const resetOnWeb = async (name, tag, redirect, expectPath, expectText) => check(name, async () => {
  const email = mail(`reset-${tag}`);
  await link('signup', email, SITE, 'Old-pass-123456');
  const p = await link('recovery', email, redirect);
  const url = p.hashed_token && redirect.includes('app=hoodprotocol')
    // Hood Protocol's email builds this link itself (supabase/email/recovery.html).
    ? `${SUPABASE_URL}/auth/v1/verify?token=${p.hashed_token}&type=recovery&redirect_to=${encodeURIComponent(redirect)}`
    : p.action_link;
  const page = await open(url, true);
  const landed = new URL(page.url());
  if (!landed.pathname.startsWith(expectPath)) throw new Error(`landed on ${landed.pathname}`);
  await page.getByRole('heading', { name: 'Choose a new password' }).waitFor({ timeout: 15000 });
  await page.getByLabel('New password', { exact: true }).fill('New-pass-654321');
  await page.getByRole('button', { name: 'Save password' }).click();
  await page.getByRole('heading', { name: 'Password saved' }).waitFor({ timeout: 15000 });
  const body = await page.locator('body').innerText();
  await page.context().close();
  if (expectText && !body.includes(expectText)) throw new Error(`"Password saved" text missing "${expectText}"`);
  if (!(await passwordWorks(email, 'New-pass-654321'))) throw new Error('new password does not sign in');
  if (await passwordWorks(email, 'Old-pass-123456')) throw new Error('old password still works');
  return `reset page on ${landed.pathname}, new password works, old one doesn't`;
});
await resetOnWeb('Forgot password: Hood League / Weltzcraft Games / their iPhone apps', 'league', `${SITE}/?set-password=1`, '/');
await resetOnWeb('Forgot password: Fantasy Playoff Showdown (web + app)', 'playoffs', `${SITE}/playoffs?set-password=1`, '/playoffs');
await resetOnWeb('Forgot password: Hood Protocol (email opens the web page)', 'hoodprotocol', `${SITE}/?set-password=1&app=hoodprotocol`, '/', 'Go back to Hood Protocol');

// 3. Hood Protocol sign-up link goes back into the app (its own address must be allowed).
await check('Confirm sign-up link: Hood Protocol opens the app', async () => {
  const email = mail('signup-hp');
  const p = await link('signup', email, 'com.tweltz1.hoodprotocol://auth', 'E2e-pass-123456');
  const r = await fetch(p.action_link, { redirect: 'manual' });
  const loc = r.headers.get('location') || '';
  if (!loc.startsWith('com.tweltz1.hoodprotocol://auth')) throw new Error(`link goes to ${loc.split('#')[0] || '(nowhere)'}`);
  if (!loc.includes('access_token=')) throw new Error('no sign-in in the link back to the app');
  return 'opens com.tweltz1.hoodprotocol://auth with the sign-in';
});

// 4. Shop Stride: the 8-digit code in the email signs in (no password).
await check('Shop Stride email code signs in', async () => {
  const email = mail('stride');
  await link('signup', email, SITE, 'E2e-pass-123456');
  const p = await link('magiclink', email);
  const r = await call('verify', { method: 'POST', body: JSON.stringify({ type: 'email', email, token: p.email_otp }) }, { apikey: ANON_KEY, 'Content-Type': 'application/json' });
  if (r.status !== 200 || !r.json?.access_token) throw new Error(`HTTP ${r.status} ${r.json?.msg || ''}`);
  return `code (${String(p.email_otp).length} digits) accepted`;
});

await browser.close();

// Clean up every test account.
const list = await call('admin/users?per_page=1000');
let deleted = 0;
for (const u of list.json?.users || []) {
  if (/^delivered\+e2e-/.test(u.email || '')) { await call(`admin/users/${u.id}`, { method: 'DELETE' }); deleted += 1; }
}
console.log(results.join('\n'));
console.log(`Test accounts deleted: ${deleted}`);
if (results.some((r) => r.startsWith('FAIL'))) process.exit(1);
