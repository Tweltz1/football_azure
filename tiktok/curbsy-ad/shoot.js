// Captures real Curbsy screens from the local dev server with a mocked API.
// Usage: node shoot.js <outdir> [scene ...]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || 'screens';
const only = process.argv.slice(3);
const ASSETS = path.join(__dirname, 'assets');
const APP = 'http://localhost:3311';
const ME = '11111111-1111-4111-8111-111111111111';
const GIVER = '22222222-2222-4222-8222-222222222222';
const now = Date.now();
const ago = (min) => new Date(now - min * 60000).toISOString();
const ahead = (min) => new Date(now + min * 60000).toISOString();
const photo = (n) => `http://localhost:3399/photos/${n}.jpg`;

const base = {
  tags: [], condition: 'good', pickup: 'On the curb, any time today', status: 'available', aiDetected: true,
  firstCome: false, handoff: 'porch', spotOk: false, hasSpot: true, pieces: [], claim: null, onTheWay: 0, mine: false,
};
const dresser = {
  ...base, id: 'dresser', title: 'Oak dresser', category: 'furniture', km: 1.0,
  description: 'Solid oak, 3 drawers, all slide fine. Moving and it won\'t fit. Out by the driveway.',
  photos: [photo('dresser')], ownerId: GIVER, ownerName: 'Linda', createdAt: ago(18), updatedAt: ago(18),
  owner: { name: 'Linda', verified: false, accountVerified: true, phoneVerified: false, pickups: 4, rating: 4.9, ratings: 4 },
};
const others = [
  { ...base, id: 'nightstand', title: 'Nightstand', category: 'furniture', km: 2.1, photos: [photo('nightstand')], ownerId: 'x1', ownerName: 'Sam', createdAt: ago(55), updatedAt: ago(55) },
  { ...base, id: 'mirror', title: 'Full-length mirror', category: 'home', km: 3.4, photos: [photo('mirror')], ownerId: 'x2', ownerName: 'Lee', createdAt: ago(130), updatedAt: ago(130) },
  { ...base, id: 'shelf', title: 'Bookshelf', category: 'furniture', km: 4.0, photos: [photo('shelf')], ownerId: 'x3', ownerName: 'Ana', createdAt: ago(200), updatedAt: ago(200) },
];

const SCENES = {
  feed: { url: '/junk', items: [dresser, ...others] },
  search: { url: '/junk', items: [dresser, others[0], others[2]], type: 'dresser' },
  item: { url: '/junk/item/dresser' },
  claimsheet: { url: '/junk/item/dresser', tap: 'I\'m on my way' },
  ontheway: { url: '/junk/item/dresser', claim: 'active' },
  chat: { url: `/junk/chat/dresser/${GIVER}` },
  arrived: { url: '/junk/item/dresser', claim: 'arrived' },
  post: { url: '/junk/post', upload: 'garage.jpg' },
  owner: { url: '/junk/item/garage', owner: true },
  hauler: { url: '/junk/item/garage', owner: true, tap: 'Get it hauled away', scroll: true },
  ownerinbox: { url: '/junk/inbox', owner: true },
};
const PIECES = [
  { id: 'p1', title: 'Rocking chair', category: 'furniture', box: { x: 0.05, y: 0.29, w: 0.68, h: 0.6 }, photo: 0, gone: false },
  { id: 'p2', title: 'Kids bike', category: 'sports', box: { x: 0.56, y: 0.5, w: 0.39, h: 0.49 }, photo: 0, gone: false },
  { id: 'p3', title: 'Floor lamp', category: 'home', box: { x: 0.65, y: 0.04, w: 0.35, h: 0.71 }, photo: 0, gone: false },
];
const garage = {
  ...base, id: 'garage', title: 'Rocking chair, kids bike and floor lamp', category: 'furniture', km: 0, mine: true, ownerId: ME, ownerName: 'Mara',
  description: 'Cleaning out the garage. All out by the curb, take what you want!', photos: [photo('garage')], createdAt: ago(40), updatedAt: ago(40),
  spotOk: true, spot: 'End of the driveway', lat: 44.81, lng: -91.49, firstCome: false,
};

function claimFor(state) {
  if (!state) return null;
  return {
    id: 'c1', itemId: 'dresser', state, open: true, etaMin: state === 'active' ? 6 : 0, since: ago(3), pieceIds: [], held: false,
    mine: true, reason: null, km: state === 'active' ? 0.62 : 0.02, startKm: 1.0, trend: 'closer', deadlineAt: ahead(25),
    lastPingAt: ago(0.2), arrivedAt: state === 'arrived' ? ago(0.5) : null, heldUntil: null, startBy: null, canHold: false,
  };
}

const chatMsgs = [
  { id: 'm1', body: 'Hi! Is the dresser still available?', mine: true, createdAt: ago(9) },
  { id: 'm2', body: 'Yes! It\'s by the garage, white house with the blue door.', mine: false, createdAt: ago(8) },
  { id: 'm3', body: 'Awesome, I\'m on my way. Be there in about 6 minutes!', mine: true, createdAt: ago(3) },
  { id: 'm4', body: 'Great, the drawers come out to make it lighter 👍', mine: false, createdAt: ago(1) },
];

async function shoot(browser, name, scene) {
  const ctx = await browser.newContext({
    ...devices['iPhone 15 Pro'],
    userAgent: devices['iPhone 15 Pro'].userAgent + ' JunkApp',
    deviceScaleFactor: 3,
    geolocation: { latitude: 44.8113, longitude: -91.4985 },
    permissions: ['geolocation'],
  });
  const claim = claimFor(scene.claim);
  const item = () => ({ ...dresser, claim, onTheWay: claim ? 1 : 0, spotOk: !!claim || name === 'chat', spot: claim ? 'By the garage, white house with the blue door' : undefined, hasSpot: true });
  await ctx.route('http://localhost:3399/**', async (route) => {
    const u = new URL(route.request().url());
    const p = u.pathname.replace('/api/junk/', '');
    if (u.pathname.startsWith('/photos/')) {
      const f = path.join(ASSETS, path.basename(u.pathname));
      return route.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.existsSync(f) ? fs.readFileSync(f) : fs.readFileSync(path.join(ASSETS, 'dresser.jpg')) });
    }
    let body = null;
    if (p === 'photos') body = { path: 'u/garage.jpg', url: photo('garage'), detected: { title: 'Rocking chair', category: 'furniture', condition: 'good', description: 'Cleaning out the garage. All out by the curb, take what you want!', things: PIECES.map(({ title, category, box }) => ({ title, category, box })) } };
    else if (p.startsWith('items/garage')) {
      const c = { id: 'c2', itemId: 'garage', state: 'active', open: true, etaMin: 5, since: ago(2), pieceIds: ['p1'], held: false, mine: false, forMyItem: true, claimerId: 'j', claimerName: 'Jake', reason: null, trend: 'closer', arrivedAt: null, heldUntil: null,
        card: { name: 'Jake', verified: false, accountVerified: true, phoneVerified: false, pickups: 3, rating: 5, ratings: 3 } };
      const c3 = { ...c, id: 'c3', pieceIds: ['p2'], claimerId: 'k', claimerName: 'Priya', etaMin: 10, card: { ...c.card, name: 'Priya', pickups: 6, rating: 4.8, ratings: 5 } };
      body = { ...garage, pieces: PIECES.map((x) => ({ ...x, held: x.id === 'p1' || x.id === 'p2', mine: false })), claim: null, onTheWay: 2, claimers: [c, c3] };
    }
    else if (p.startsWith('items/dresser')) body = item();
    else if (p.startsWith('items')) {
      const q = u.searchParams.get('q');
      body = q ? scene.items.filter((i) => i.title.toLowerCase().includes(q.toLowerCase()) || i.category === 'furniture') : (scene.items || [dresser, ...others]);
      if (q) body = [dresser];
    } else if (p === 'member') body = { agreed: true, terms: true, banned: false, name: 'Jake', curbsyName: '', accountVerified: true, strikes: 0 };
    else if (p === 'claim') body = claim ? { claim, item: item() } : { claim: null };
    else if (p === 'inbox') body = scene.owner ? [
      { itemId: 'garage', item: { title: 'Rocking chair, kids bike and floor lamp', photo: photo('garage'), mine: true }, otherId: 'j', otherName: 'Jake', last: { body: 'On my way for the rocking chair!', mine: false, createdAt: ago(2) }, unread: 1 },
      { itemId: 'garage', item: { title: 'Rocking chair, kids bike and floor lamp', photo: photo('garage'), mine: true }, otherId: 'k', otherName: 'Priya', last: { body: 'Is the bike still there? My son would love it', mine: false, createdAt: ago(6) }, unread: 1 },
      { itemId: 'garage', item: { title: 'Rocking chair, kids bike and floor lamp', photo: photo('garage'), mine: true }, otherId: 'm', otherName: 'Tom', last: { body: 'Thanks so much for the lamp!', mine: false, createdAt: ago(25) }, unread: 0 },
    ] : [];
    else if (p === 'reviews') body = [];
    else if (p === 'plus') body = { plus: false, perks: { maxMiles: 100, freeMaxMiles: 25, earlyMinutes: 30 }, products: [] };
    else if (p.startsWith('chat/')) body = { item: item(), otherName: 'Linda', otherId: GIVER, messages: chatMsgs };
    else if (p.startsWith('wants')) body = [];
    else if (p.startsWith('partners')) body = [];
    else if (p === 'mine') body = [garage];
    else if (p.startsWith('searches')) body = [];
    else body = {};
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: JSON.stringify(body) });
  });
  await ctx.route('http://localhost:54321/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: JSON.stringify({ id: ME, email: 'jake@example.com', user_metadata: { full_name: 'Jake' } }) }));
  await ctx.addInitScript(([me]) => {
    const exp = Math.floor(Date.now() / 1000) + 86400 * 30;
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify({
      access_token: me, refresh_token: 'r', expires_at: exp, expires_in: 86400 * 30, token_type: 'bearer',
      user: { id: me, aud: 'authenticated', email: 'jake@example.com', user_metadata: { full_name: 'Jake' }, app_metadata: { provider: 'apple' } },
    }));
    localStorage.setItem('junk.safetyTipsSeen', '1');
    localStorage.setItem('junk.radiusMi', '10');
    localStorage.setItem('junk.loving', JSON.stringify({ done: true }));
  }, [ME]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(name, 'pageerror', e.message));
  await page.goto(APP + scene.url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  if (scene.type) {
    const box = page.locator('input[type="search"], input[placeholder*="Search"]').first();
    await box.click(); await box.type(scene.type, { delay: 60 }); await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
  }
  if (scene.upload) { await page.locator('input[type="file"]').first().setInputFiles(path.join(ASSETS, scene.upload)); await page.waitForTimeout(2500); }
  if (scene.scroll) { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.evaluate(() => { const m = document.querySelector('.jk-item, main, .jk-page'); if (m) m.scrollTop = 99999; }); await page.waitForTimeout(400); }
  if (scene.tap) { await page.getByRole('button', { name: scene.tap }).first().click(); await page.waitForTimeout(800); }
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  await page.screenshot({ path: path.join(OUT, `${name}-full.png`), fullPage: true });
  await ctx.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only.length && !only.includes(name)) continue;
    try { await shoot(browser, name, scene); console.log('ok', name); } catch (e) { console.log('fail', name, e.message.split('\n')[0]); }
  }
  await browser.close();
})();
