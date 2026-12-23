// App Store pictures (6.9" iPhone, 1320x2868), taken from the running game with a caption above.
// Dev server on 5180, then: node tools/store-shots.cjs [name,name]   -> ../scripts/midnight-store/shots/iphone
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../scripts/midnight-store/shots/iphone'), W = 440, H = 783, FULL = 956, URL = 'http://localhost:5180/?test=1&net=local';
const CAPTION = { '1-fair': 'The same night,\nover and over', '2-pip': 'Everyone forgets\nexcept you', '3-ride': 'Team up with\nyour past self', '4-camp': 'A whole fair\nto explore', '5-masks': 'Every mask opens\nsomething new', '6-friends': 'Bring your friends\nwith a room code', '7-stall': 'Win tickets\nat the stalls' };
const PLANS = eval(/const PLANS = (\[[\s\S]*?\n\]);/.exec(fs.readFileSync(path.join(__dirname, 'solve.mjs'), 'utf8'))[1]);
const font = (f) => fs.readFileSync(path.join(__dirname, '../node_modules/@fontsource/limelight/files', f)).toString('base64');
const want = process.argv[2] ? process.argv[2].split(',') : Object.keys(CAPTION), is = (n) => want.some((w) => n.startsWith(w));

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const open = async (hash = '') => { const p = await c.newPage(); p.on('pageerror', (e) => { console.log('ERR', e.stack.slice(0, 300)); process.exitCode = 1; }); await p.addInitScript(() => { window.requestAnimationFrame = () => 1; }); await p.goto(URL + hash); await p.waitForFunction('window.__ma?.mode === "title"', null, { timeout: 50000, polling: 100 }); await p.evaluate(() => { __ma.noDraw = true; Object.assign(__ma.save.w, { intro: true, coached: true, rideTold: true }); window.run = (s) => { for (let i = 0; i < s * 30; i++) __ma.step(1 / 30); }; }); return p; };
  const fair = async (p) => { await p.evaluate(() => __ma.enterFair()); await p.waitForFunction('window.__ma?.mode === "roam"', null, { timeout: 30000, polling: 100 }); await p.evaluate(() => { const R = __ma.roam; R.first = false; R.w.chimes = Array.from({ length: 11 }, (_, i) => i + 1); R.ground.setChimes(11); R.view.setChimes(11, true); R.showFlags(true); R.stale = true; window.at = (x, z, yaw) => { R.jump(x, z); R.yaw = yaw; __ma.me.yaw = yaw + Math.PI; run(1); }; window.job = (id, i = 0) => { R.w.q.pip = 'done'; R.w.q[id] = { i, got: [] }; R.w.track = id; R.stale = true; }; }); };
  const take = async (p, n) => { await p.evaluate(() => { __ma.noDraw = false; __ma.step(0.016); __ma.noDraw = true; }); await p.waitForTimeout(400); const shot = await p.screenshot({ animations: 'disabled', timeout: 60000 }); const f = await b.newPage({ viewport: { width: W, height: FULL }, deviceScaleFactor: 3 });
    await f.setContent(`<style>@font-face{font-family:L;src:url(data:font/woff2;base64,${font('limelight-latin-400-normal.woff2')})}body{margin:0;background:#17112e;color:#fbeed2;font:400 39px/1.16 L;text-align:center}h1{all:unset;display:grid;place-items:center;height:${FULL - H}px;white-space:pre-line}img{display:block;width:${W}px;height:${H}px}</style><h1>${CAPTION[n]}</h1><img src="data:image/png;base64,${shot.toString('base64')}">`); await f.evaluate(() => document.fonts.ready); await f.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 93 }); await f.close(); console.log('took', n); };
  fs.mkdirSync(OUT, { recursive: true });
  if (['1', '2', '4', '5', '7'].some((k) => is(k) || want.some((w) => w.startsWith(k)))) {
    const p = await open(); await fair(p);
    if (is('1-fair')) { await p.evaluate(() => { job('marguerite'); at(-83, 74, -0.12); }); await take(p, '1-fair'); }
    if (is('4-camp')) { await p.evaluate(() => { job('vesper'); at(-82, -88, 0); }); await take(p, '4-camp'); }
    if (is('5-masks')) { await p.evaluate(() => { const R = __ma.roam; R.w.masks = ['fox', 'cat', 'moth', 'frog', 'bear', 'owl', 'rabbit', 'lion', 'hedgehog', 'ram', 'goose', 'moon']; R.w.hats = ['chef', 'flowers', 'tophat', 'sailor']; at(0, 84, 0); R.open('masks'); run(0.5); }); await take(p, '5-masks'); await p.evaluate(() => { document.querySelector('.card button[aria-label=Close]')?.click(); run(0.3); }); }
    if (is('7-stall')) { await p.evaluate(() => { const R = __ma.roam; R.jump(-21, 49); R.play('striker'); run(1.5); }); await take(p, '7-stall'); }
    if (is('2-pip')) { await p.reload(); await p.close(); const q = await open(); await fair(q); await q.evaluate(() => { const R = __ma.roam; R.w.q = { pip: { i: 3, got: [] } }; R.w.track = 'pip'; at(-6, 91, 0.6); R.talk('pip'); run(3.5); }); await take(q, '2-pip'); await q.close(); }
  }
  if (is('3-ride')) {
    const p = await open(), plans = PLANS[4]; await p.evaluate(() => __ma.begin(4));
    for (const [k, full] of plans.entries()) { const lent = /^m\d+$/.test(full[0]); if (lent) await p.evaluate((m) => __ma.wearLent(m), +full[0].slice(1)); await p.waitForTimeout(150);
      await p.evaluate(([plan, last]) => { const G = __ma, S = G.sim, X = (q) => (q - (S.w - 1) / 2) * 2, Z = (r) => (r - (S.h - 1) / 2) * 2; let i = 0; G.auto = () => { for (;;) { const s = plan[i]; if (s === undefined) return { x: 0, z: 0 }; if (typeof s === 'number') { if (S.t >= s) { i++; continue; } return { x: 0, z: 0 }; } const dx = X(s[0]) - G.pos.x, dz = Z(s[1]) - G.pos.z, d = Math.hypot(dx, dz); if (d < 0.22) { i++; continue; } const m = Math.min(1, d / 0.7); return { x: (dx / d) * m, z: (dz / d) * m }; } };
        const night = G.night; let n = 0; while (G.mode === 'play' && G.night === night && n++ < 900) { if (last && S.t > 6.2) return; G.step(1 / 30); if (!last && i >= plan.length && S.t > 12) break; } G.windBack(); for (let j = 0; j < 45 && G.mode !== 'play'; j++) G.step(1 / 30); }, [lent ? full.slice(1) : full, k === plans.length - 1]); }
    await take(p, '3-ride'); await p.close();
  }
  if (is('6-friends')) {
    const A = await open(); await A.getByText('Bring a friend').click(); await A.getByText('Start a room').click(); await A.waitForFunction('__ma.room?.people.length === 1', null, { timeout: 15000, polling: 100 }); const code = await A.evaluate('__ma.room.code'), pals = [[4, [-1.7, 80.4]], [8, [1.9, 79.6]]];
    for (const [m, [x, z]] of pals) { const B = await open('#' + code); await B.waitForFunction('__ma.room?.people.length > 1', null, { timeout: 15000, polling: 100 }); await B.evaluate((m) => { __ma.save.mask = m; __ma.save.w.coat = m; }, m); await B.getByText('Go into the fair').click(); await B.waitForFunction('__ma.mode === "roam"', null, { timeout: 20000, polling: 100 }); await B.evaluate(([x, z, m]) => { const R = __ma.roam; R.first = false; R.w.masks = [m]; R.wearMask(m); R.jump(x, z); __ma.me.yaw = 0; }, [x, z, m]); B.keep = setInterval(() => B.evaluate(() => run(0.1)).catch(() => {}), 120); }
    await A.getByText('Go into the fair').click(); await fair(A).catch(() => {}); await A.evaluate(() => { job('barnaby'); at(0, 84.5, 0); }); for (let i = 0; i < 25; i++) { await A.evaluate(() => run(0.1)); await A.waitForTimeout(120); }
    console.log(await A.evaluate('JSON.stringify([...__ma.peers.values()].map((p) => [p.at?.x, p.at?.z, p.person.root.visible]))')); await take(A, '6-friends');
  }
  await b.close(); process.exit();
})();
