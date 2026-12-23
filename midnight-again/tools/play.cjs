// Screenshots of the real page: node tools/play.cjs <base url> <outdir> <w> <h> <touch 0|1> step...
// steps: title | ride:N | wait:secs (game time) | tap:Text | walk:x,z,secs | wind | shot:name
const { chromium } = require('playwright');
(async () => {
  const [, , url, out, w, h, touch, ...steps] = process.argv; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: touch === '1', isMobile: touch === '1' })).newPage(); p.on('console', (m) => /GPU stall|vite/.test(m.text()) || console.log(m.type(), m.text().slice(0, 500))); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 500)));
  await p.goto(url + (url.includes('?') ? '&' : '?') + 'test=1'); await p.waitForFunction('window.__ma && __ma.mode === "title"', null, { timeout: 50000 });
  await p.evaluate(() => { const r = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; __ma.run = (s) => { __ma.noDraw = true; for (let i = 0; i < s * 30; i++) __ma.step(1 / 30); __ma.noDraw = false; }; }); await p.waitForTimeout(1300);
  for (const s of steps) { const [k, a = ''] = s.split(/:(.*)/); if (k === 'ride') await p.evaluate((n) => __ma.begin(n), +a - 1); if (k === 'wait') await p.evaluate((n) => __ma.run(n), +a); if (k === 'tap') await p.getByText(a, { exact: false }).first().click(); if (k === 'wind') await p.evaluate(() => __ma.windBack());
    if (k === 'walk') await p.evaluate(([x, z, t]) => { __ma.auto = () => ({ x, z }); __ma.run(t); __ma.auto = null; }, a.split(',').map(Number)); if (k === 'real') await p.waitForTimeout(+a * 1000); if (k === 'shot') { await p.evaluate(() => __ma.step(1 / 30)); await p.screenshot({ path: `${out}/${a}.png` }); } }
  await b.close();
})();
