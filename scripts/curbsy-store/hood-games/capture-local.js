// Makes the App Store screenshots (6.7-inch iPhone, 1290x2796) for Hood League and Hood Games from the live
// site with Playwright: a 430x932 phone at 3x. Run locally: node scripts/payments/store-shots/capture-hood.js
// Writes scripts/payments/store-shots/com.hoodleague.draft/*.jpg and .../com.hoodleague.games/*.jpg.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const SITE = 'https://hood-league.com';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
// DEVICE=ipad makes the 13-inch iPad pictures (1032x1376 at 2x = 2064x2752) into <bundle>/ipad/.
const ON_IPAD = process.env.DEVICE === 'ipad';
const GUEST = { userId: 'guest-store', userDetails: 'Coach', guest: true };

const SETS = {
  'com.hoodleague.games': { ua: `${IPHONE} HoodGames`, shots: [
    { name: '1-hub', url: '/hood-games' },
    { name: '2-games-night', url: '/party' },
    { name: '3-hood-quest', url: '/dnd' },
    { name: '4-card-table', url: '/cards' },
  ] },
};

(async () => {
  const browser = await chromium.launch();
  for (const [bundle, set] of Object.entries(SETS)) {
    const dir = ON_IPAD ? path.join(__dirname, 'out', 'ipad') : path.join(__dirname, 'out');
    fs.mkdirSync(dir, { recursive: true });
    for (const shot of set.shots) {
      const ua = ON_IPAD ? set.ua.replace(IPHONE, IPAD) : set.ua;
      const screen = ON_IPAD ? { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2 } : { viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 };
      const ctx = await browser.newContext({ ...screen, isMobile: true, hasTouch: true, userAgent: ua, colorScheme: 'dark' });
      if (shot.guest) await ctx.addInitScript((g) => localStorage.setItem('hl-offline:guest', JSON.stringify(g)), GUEST);
      // No intro animation in screenshots.
      await ctx.addInitScript(() => { try { localStorage.setItem('hl-crew-intro-seen', '1'); } catch (e) { /* ignore */ } });
      await ctx.route('https://hood-league.com/**', async (route) => {
        const u = new URL(route.request().url());
        const res = await fetch('http://localhost:5055' + u.pathname + u.search).catch(() => null);
        if (!res) return route.abort();
        const body = Buffer.from(await res.arrayBuffer());
        route.fulfill({ status: res.status, headers: { 'content-type': res.headers.get('content-type') || 'text/html' }, body });
      });
      const page = await ctx.newPage();
      await page.goto(SITE + shot.url, { waitUntil: 'load' });
      await page.waitForTimeout(2500);
      // Skip the crew intro if it plays.
      await page.getByRole('button', { name: /^skip/i }).first().click({ timeout: 1000 }).catch(() => {});
      if (shot.act) await shot.act(page);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(dir, `${shot.name}.jpg`), type: 'jpeg', quality: 90 });
      console.log(bundle, shot.name);
      await ctx.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
