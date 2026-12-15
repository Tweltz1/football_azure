// node vshoot.cjs <file.glb> <out> [views] [pose json]   views: body,face,side,back,q,walk
const { chromium } = require('playwright'); const fs = require('fs');
const VIEWS = { body: [7.5, 0.35, 1.2, 0.9], back: [7.5, 3.5, 1.2, 0.9], bside: [7.5, 1.57, 1.2, 0.9], face: [1.25, 0.0, 1.66, 1.64], q: [1.25, 0.6, 1.66, 1.64], side: [1.25, 1.57, 1.66, 1.64], bust: [2.6, 0.4, 1.55, 1.45], hback: [1.4, 2.8, 1.7, 1.62], top: [1.6, 0.3, 2.4, 1.66], hand: [1.2, 0.9, 0.95, 0.85], feet: [1.8, 0.6, 0.5, 0.15] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 700, height: 900 } });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto('http://localhost:4180/mh/view.html'); await p.waitForFunction('window.ready');
  const files = process.argv[2].split(','), views = (process.argv[4] || 'body,face,side').split(',');
  const pose = process.argv[5] ? JSON.parse(process.argv[5]) : null;
  const tiles = [];
  for (const f of files) { const tris = await p.evaluate((f) => window.load(f), f); console.log(f, 'tris', tris); await p.evaluate((q) => window.pose(q), pose);
    if (process.env.ADD) { const [u, n, h] = process.env.ADD.split(':'); console.log('overlay tris', await p.evaluate((a) => window.overlay(...a), [u.replace('KEY', f.includes('woman') ? 'woman' : 'man'), n.split('|'), h ? h.split('|') : null])); }
    for (const v of views) { const d = await p.evaluate((a) => window.shot(...a), VIEWS[v]); const fn = `/tmp/vs_${tiles.length}.jpg`; fs.writeFileSync(fn, Buffer.from(d.split(',')[1], 'base64')); tiles.push(fn); } }
  await b.close();
  require('child_process').execFileSync('python3', [require('path').join(__dirname, 'montage.py'), process.argv[3], String(Math.min(tiles.length, 4)), ...tiles]);
})();
