// node tools/shot.cjs <url> <out.png> [width height]
const { chromium } = require('playwright');
(async () => {
  const [, , url, out, w = 1600, h = 900] = process.argv, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', (m) => /GPU stall/.test(m.text()) || console.log(m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 500)));
  await p.goto(url); await p.waitForFunction('window.done', null, { timeout: 55000 }).catch(() => console.log('timeout')); await p.screenshot({ path: out }); await b.close();
})();
