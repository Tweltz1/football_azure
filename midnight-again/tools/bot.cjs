// Plays all twenty rides in the real page, using the planned nights from solve.mjs, the way a player would:
// steer, wind back, steer again, walk out. node tools/bot.cjs <url> [ride,ride] [shot dir] [w h]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], only = (process.argv[3] || '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20').split(',').map(Number), dir = process.argv[4], w = +process.argv[5] || 390, h = +process.argv[6] || 844;
  const src = require('fs').readFileSync(__dirname + '/solve.mjs', 'utf8'), PLANS = eval(/const PLANS = (\[[\s\S]*?\n\]);/.exec(src)[1]);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: w, height: h } }); let bad = 0;
  p.on('console', (m) => /GPU stall|vite|404/.test(m.text()) || console.log(m.type(), m.text().slice(0, 300))); p.on('pageerror', (e) => { bad++; console.log('ERR', e.stack.slice(0, 500)); });
  await p.goto(url + '?test=1&net=local'); await p.waitForFunction('window.__ma && __ma.mode === "title"', null, { timeout: 55000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; __ma.noDraw = true; });
  for (const n of only) {
    await p.evaluate((i) => __ma.begin(i), n - 1);
    for (const [k, full] of PLANS[n - 1].entries()) {
      const lent = /^m\d+$/.test(full[0]), plan = lent ? full.slice(1) : full; if (lent) await p.evaluate((m) => __ma.wearLent(m), +full[0].slice(1));
      // The stranger only shows up from the second night.
      if (k === 0 && [2, 6, 8].includes(n)) await p.evaluate(() => { __ma.noDraw = true; for (let i = 0; i < 40; i++) __ma.step(1 / 30); __ma.windBack(); for (let i = 0; i < 40; i++) __ma.step(1 / 30); });
      await p.waitForTimeout(150);
      const r = await p.evaluate(async ([plan, last, shot]) => { const G = __ma, S = G.sim, X = (q) => (q - (S.w - 1) / 2) * 2, Z = (r) => (r - (S.h - 1) / 2) * 2; let i = 0; G.noDraw = true;
        G.auto = () => { for (;;) { const s = plan[i]; if (s === undefined) return { x: 0, z: 0 }; if (typeof s === 'number') { if (S.t >= s) { i++; continue; } return { x: 0, z: 0 }; } const dx = X(s[0]) - G.pos.x, dz = Z(s[1]) - G.pos.z, d = Math.hypot(dx, dz); if (d < 0.22) { i++; continue; } const k = Math.min(1, d / 0.7); return { x: (dx / d) * k, z: (dz / d) * k }; } };
        const night = G.night; let c = 0; while (G.mode === 'play' && G.night === night && c++ < 900) { if (shot && Math.abs(S.t - shot) < 0.017) { G.noDraw = false; G.step(1 / 30); G.auto = null; return 'shot'; } G.step(1 / 30); if (!last && i >= plan.length && S.t > 12) break; }
        if (!last) { G.windBack(); for (let j = 0; j < 45 && G.mode !== 'play'; j++) G.step(1 / 30); } G.auto = null; return { mode: G.mode, t: S.t, night: G.night, echoes: G.echoes.length, pos: G.pos }; }, [plan, k === PLANS[n - 1].length - 1, dir && k === PLANS[n - 1].length - 1 ? 5.5 : 0]);
      if (r === 'shot') { await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/r${n}.png` }); continue; }
      if (k === PLANS[n - 1].length - 1) { const ok = r.mode === 'won'; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, JSON.stringify(r)); }
    }
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
