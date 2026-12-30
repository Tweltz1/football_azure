// Live end-to-end check of the playoff league API and website (hood-league.com/playoffs) with throwaway accounts.
// Creates 3 test accounts (delivered+pqa-*@resend.dev, no email sent) and one test league, runs the organizer and
// member flows against the real server, screenshots the live site signed in, then deletes the league, its backups
// and lobby rows, and the accounts. Needs SUPABASE_URL, SERVICE_KEY, ANON_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID.
import { chromium } from 'playwright';
import fs from 'node:fs';

const { SUPABASE_URL, SERVICE_KEY, ANON_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID } = process.env;
const API = `${SUPABASE_URL}/functions/v1/api/playoff`;
const admin = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };
const stamp = Date.now().toString(36);
const results = [];
const users = {};
let leagueId = null;
let createdId = '';
const check = (name, ok, note = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${note ? `: ${note}` : ''}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = async (query) => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_ID}/database/query`, { method: 'POST', headers: { Authorization: `Bearer ${SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  return r.json();
};
async function makeUser(key, name) {
  const email = `delivered+pqa-${key}-${stamp}@resend.dev`;
  const password = `Pqa-${stamp}-${Math.random().toString(36).slice(2)}!`;
  const c = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, { method: 'POST', headers: admin, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { display_name: name } }) });
  const cu = await c.json();
  if (!cu.id) throw new Error(`create user ${key}: ${c.status}`);
  const t = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const session = await t.json();
  users[key] = { id: cu.id, email, session, token: session.access_token };
}
const call = async (key, method, path, body) => {
  const r = await fetch(`${API}${path}`, { method, headers: { Authorization: `Bearer ${users[key].token}`, apikey: ANON_KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data };
};

try {
  await makeUser('org', 'QA Organizer');
  await makeUser('a', 'QA Member A');
  await makeUser('b', 'QA Member B');
  check('3 test accounts made and signed in', Object.values(users).every((u) => u.token));

  let r = await fetch(`${API}/nfl/2026`);
  const race = await r.json().catch(() => null);
  check('public NFL playoff race answers', r.status === 200 && race?.teams?.length === 32, `HTTP ${r.status}`);

  r = await call('org', 'POST', '', { name: `QA live check ${stamp} (delete me)` });
  leagueId = r.data?.id;
  createdId = String(leagueId || '').replace(/[^a-z0-9-]/g, '');
  check('organizer creates a league', r.status === 200 && !!leagueId);
  const code = r.data.joinCode;
  r = await fetch(`${API}/code/${code}`); check('join code finds the league before sign-in', r.status === 200);
  r = await call('org', 'POST', `/${leagueId}/join`, { name: 'QA Org Team' }); check('organizer joins with a team', r.status === 200);
  r = await call('a', 'POST', `/${leagueId}/join`, { name: 'QA Team A' }); check('member A joins', r.status === 200);
  r = await call('b', 'POST', `/${leagueId}/join`, { name: 'QA Team A' }); check('duplicate team name refused', r.status === 400);
  r = await call('b', 'POST', `/${leagueId}/join`, { name: 'QA Team B' }); check('member B joins', r.status === 200);
  check('owner names never show an email', r.data.teams.every((t) => !String(t.ownerName).includes('@')));

  // ESPN bowl games load in the background after an open
  await call('org', 'GET', `/${leagueId}`); await sleep(6000);
  let L = (await call('org', 'GET', `/${leagueId}`)).data;
  check('ESPN bowl games load', (L.bowlGames || []).length >= 10 && (L.settings.bowls || []).length >= 3, `${(L.bowlGames || []).length} games, ${(L.settings.bowls || []).length} in the draw`);
  r = await call('org', 'POST', `/${leagueId}/settings`, { pickSeconds: 60, scoring: 'ppr', notes: 'QA', draftStartAt: new Date(Date.now() + 10 * 60000).toISOString(), draftTz: 'America/Chicago',
    playoffTeams: ['DEN', 'NE', 'JAX', 'PIT', 'HOU', 'BUF', 'LAC'].map((team, i) => ({ team, seed: i + 1, conf: 'AFC' })).concat(['SEA', 'CHI', 'PHI', 'CAR', 'LAR', 'SF', 'GB'].map((team, i) => ({ team, seed: i + 1, conf: 'NFC' }))) });
  check('Setup saves (timer, scoring, draft time, playoff teams)', r.status === 200 && r.data.settings.pickSeconds === 60 && r.data.settings.playoffTeams.length === 14);
  r = await call('org', 'POST', `/${leagueId}/bowls/random`, {}); L = r.data;
  check('bowl draw', r.status === 200 && L.teams.every((t) => t.bowl));
  const open = L.settings.bowls.find((b) => !L.teams.some((t) => t.bowl === b) && !(L.bowlGames || []).some((g) => g.name === b && (g.state !== 'pre' || Date.parse(g.date) <= Date.now())));
  if (open) { r = await call('a', 'POST', `/${leagueId}/bowls/pick`, { bowl: open }); check('member switches bowl game', r.status === 200, typeof r.data === 'string' ? r.data : ''); }
  const ta = L.teams.find((t) => t.ownerId === users.a.id), tb = L.teams.find((t) => t.ownerId === users.b.id);
  r = await call('a', 'POST', `/${leagueId}/bowls/offer`, { toTeamId: tb.id }); check('member offers a trade', r.status === 200, typeof r.data === 'string' ? r.data : '');
  const offer = (r.data.bowlOffers || [])[0];
  if (offer) { r = await call('b', 'POST', `/${leagueId}/bowls/answer`, { offerId: offer.id, accept: true }); check('other member accepts the trade', r.status === 200); }
  r = await call('org', 'POST', `/${leagueId}/bowls/reset`, {}); check('organizer resets bowl games', r.status === 200 && r.data.teams.every((t) => !t.bowl));
  r = await call('org', 'POST', `/${leagueId}/bowls/random`, {});
  r = await call('a', 'POST', `/${leagueId}/queue`, { ids: ['sleeper-4984'] }); check('member saves a draft queue', r.status === 200 && r.data.myQueue.length === 1);
  r = await call('a', 'POST', `/${leagueId}/chat`, { text: '@QA Team B hello from the live check' }); check('chat message + mention', r.status === 200);
  r = await call('b', 'POST', `/${leagueId}/chat/gifs`, { q: 'touchdown' });
  check('GIF search (GIPHY)', r.status === 200 && Array.isArray(r.data) && r.data.length > 0, `HTTP ${r.status}`);
  if (Array.isArray(r.data) && r.data[0]) { await sleep(1100); r = await call('b', 'POST', `/${leagueId}/chat`, { gifId: r.data[0].id }); check('send a GIF', r.status === 200 && r.data.chat.some((c) => c.gif)); }
  const line = r.data.chat?.find((c) => c.userId === users.a.id) ?? r.data.chat?.[0];
  if (line) { r = await call('b', 'POST', `/${leagueId}/chat/report`, { messageId: line.id }); check('report a message', r.status === 200 && !r.data.chat.some((c) => c.id === line.id)); }
  r = await call('a', 'POST', `/${leagueId}/look`, { teamId: ta.id, color: '#0f8a57', badge: 'crown' }); check('Edit team look', r.status === 200);
  r = await call('a', 'POST', `/${leagueId}/rename`, { teamId: ta.id, name: 'QA Team A2' }); check('rename team', r.status === 200);
  r = await call('a', 'POST', `/${leagueId}/here`, {}); check('draft room check-in (lobby table)', r.status === 200 && Object.keys(r.data.lobby || {}).length === 1, typeof r.data === 'string' ? r.data : '');
  r = await call('org', 'GET', `/${leagueId}/backups`); check('backups are kept', r.status === 200 && r.data.length >= 5, `${r.data.length} backups`);
  const backups = r.data;
  r = await call('org', 'POST', `/${leagueId}/start`, {}); L = r.data; check('organizer starts the draft', r.status === 200 && L.draft.status === 'live');
  const players = (await call('org', 'GET', `/${leagueId}/players`)).data;
  check('player list = playoff-team players', Array.isArray(players) && players.length > 100 && players.every((p) => L.settings.playoffTeams.some((t) => t.team === p.team)), `${players.length}`);
  r = await call('org', 'POST', `/${leagueId}/pick`, { playerId: players.find((p) => p.position === 'QB').id }); check('pick (organizer for the team on the clock)', r.status === 200);
  r = await call('org', 'POST', `/${leagueId}/pause`, {}); check('pause', r.status === 200 && r.data.paused);
  r = await call('org', 'POST', `/${leagueId}/pause`, { resume: true }); check('resume', r.status === 200 && !r.data.paused);
  r = await call('org', 'POST', `/${leagueId}/undo`, {}); check('undo', r.status === 200 && r.data.draft.picks.length === 0);
  r = await call('a', 'GET', ''); check('member\'s Leagues list has the league', r.status === 200 && r.data.some((x) => x.id === leagueId));

  // Check the active draft before restoring the pre-draft snapshot.
  const browser = await chromium.launch();
  try {
    for (const phase of ['live', 'setup']) {
      if (phase === 'setup') {
        r = await call('org', 'POST', `/${leagueId}/restore`, { backupId: backups[0].id }); check('restore a backup', r.status === 200 && r.data.draft.status === 'setup');
      }
      for (const [w, h, ua, device] of [[393, 852, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'phone'], [1280, 900, undefined, 'computer']]) {
        const name = device + '-' + phase;
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, userAgent: ua, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: w < 700 });
        const key = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
        await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('qa')) { localStorage.setItem(k, JSON.stringify(s)); sessionStorage.setItem('qa', '1'); } }, [key, users.a.session]);
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        const openLeague = () => page.goto(`https://hood-league.com/playoffs/${leagueId}`, { waitUntil: 'domcontentloaded' });
        try {
          await openLeague();
        } catch (error) {
          if (!/ERR_(SOCKET_NOT_CONNECTED|CONNECTION_RESET|CONNECTION_CLOSED|NETWORK_CHANGED)/.test(error.message)) throw error;
          await sleep(1200);
          await openLeague();
        }
        await page.locator('nav.playoff-tabbar').waitFor({ state: 'visible', timeout: 15000 });
        // A live draft can open straight to the clock on mobile. Check membership on Home.
        await page.locator('nav.playoff-tabbar button', { hasText: 'Home' }).first().click();
        await page.locator('.hero-pill.is-mine').filter({ hasText: 'QA Team A' }).waitFor({ state: 'visible', timeout: 10000 });
        const text = await page.innerText('body');
        check(`live site (${name}) opens the league signed in`, text.includes('QA live check') && text.includes('QA Team A'), text.slice(0, 80).replace(/\n/g, ' '));
        await page.screenshot({ path: `out/live-${name}-home.png` });
        const draftTab = page.locator('nav.playoff-tabbar button', { hasText: 'Draft' });
        const room = phase === 'live' ? page.locator('.playoff-draft-grid') :
          page.getByRole('heading', { name: "Draft hasn't started", exact: true });
        if (await draftTab.count()) await draftTab.first().click();
        const opened = await room.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
        check(`live site (${name}) draft room actually opened`, opened, opened ? 'visible' : 'draft grid missing');
        if (opened) {
          await page.screenshot({ path: `out/live-${name}-draft.png` });
          // Report selectors and widths only. Never log player or account text.
          const offenders = await page.evaluate(() => {
            const width = document.documentElement.clientWidth;
            return Array.from(document.querySelectorAll('body *')).filter(el => {
              const rect = el.getBoundingClientRect();
              if (rect.right <= width + 1 || !rect.width) return false;
              for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                if (getComputedStyle(p).overflowX !== 'visible') return false;
              }
              return true;
            }).slice(0, 8).map(el => [el.tagName, ...el.classList, Math.ceil(el.getBoundingClientRect().right)]);
          });
          if (offenders.length) console.log('Draft overflow candidates', offenders);
        }
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        check(`live site (${name}) Draft tab has no sideways scroll`, opened && sw <= w + 1, `${sw}px wide`);
        check(`live site (${name}) no page errors`, errors.length === 0, errors.slice(0, 2).join(' | '));
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }

  r = await call('a', 'DELETE', `/${leagueId}`); check('member cannot delete the league', r.status === 403);
  r = await call('org', 'DELETE', `/${leagueId}`); check('organizer deletes the league', r.status === 200);
  if (r.status === 200) leagueId = null;
} catch (e) {
  results.push(`FAIL  crashed: ${e.message}`);
} finally {
  const ids = Object.values(users).map((u) => u.id);
  if (leagueId) await fetch(`${API}/${leagueId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${users.org?.token}`, apikey: ANON_KEY } }).catch(() => {});
  const like = `%QA live check ${stamp}%`;
  const cleaned = await sql(`with b as (delete from playoff_league_backups where data->>'name' like '${like}' returning 1), l as (delete from playoff_lobby where league_id = '${createdId}' returning 1), p as (delete from playoff_leagues where data->>'name' like '${like}' returning 1) select (select count(*) from b) as backups, (select count(*) from l) as lobby, (select count(*) from p) as leagues`).catch((e) => [{ error: e.message }]);
  results.push(`INFO  cleanup: ${JSON.stringify(cleaned)}`);
  for (const id of ids) {
    const d = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: admin });
    results.push(`INFO  test account deleted: HTTP ${d.status}`);
  }
  console.log(results.join('\n'));
  fs.writeFileSync('out/results.txt', results.join('\n'));
  if (results.some((x) => x.startsWith('FAIL'))) process.exitCode = 1;
}
