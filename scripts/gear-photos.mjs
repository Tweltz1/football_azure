// Real Printful photos for the Showdown champion gear page, plus a check that Printful prints our outline (PDF) files.
//   node scripts/gear-photos.mjs art     -> merch/gear/art/*.png (sample prints + a corner-marks file); commit these first
//   node scripts/gear-photos.mjs photos  -> weltzcraft-site/img/gear/*-blank.jpg (nothing printed), and in merch/gear/check/
//                                           corner marks (to find the print area in the photo) and finished samples to compare
//   node scripts/gear-photos.mjs samples -> <good>-<color>[-<look>]-<design>.jpg for every color, and the design picker's look-*.jpg: our art laid on the blank photo at
//                                           gear.json's 'spot' (shown at checkout; same picture the shop page shows; run locally)
//   node scripts/gear-photos.mjs probe   -> costs + one DRAFT order that is read back and deleted (nothing is printed or charged)
// Env: PRINTFUL_API_TOKEN, optional PRINTFUL_STORE_ID, ASSET_BASE (address of merch/gear/art at a pushed commit).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { gearSvg } from '../weltzcraft-site/gear-art.mjs';
import { LOOKS } from '../weltzcraft-site/gear-looks.mjs';

const GOODS = JSON.parse(fs.readFileSync('weltzcraft-site/gear.json', 'utf8')).goods;
const DIR = 'merch/gear/art', OUT = 'weltzcraft-site/img/gear', MODE = process.argv[2], BASE = process.env.ASSET_BASE;
// The made-up teams in our photos.
const SAMPLE = { champ: { name: 'The Waiver Wizards', scores: ['142.6', '118.3', '131.9', '156.4'], number: '1' }, last: { name: 'Fumble Bees', scores: ['61.2', '48.7', '55.1', '39.8'], number: '12' } };
const sample = (look, design, ink) => ({ look, design, ink, league: 'Sunday Night League', year: '2027', kind: 'playoff', ...SAMPLE[design] });
const NEW = Object.keys(LOOKS).filter((l) => LOOKS[l].front);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function png(w, h, px) { // px(x, y) -> [r, g, b, a]
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = px(x, y); if (c) raw.set(c, y * (w * 4 + 1) + 1 + x * 4); }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), b.length + 4); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

if (MODE === 'art') {
  // The mockup maker only takes PNG and JPG, so the sample photos use PNGs of the same art (needs Playwright, run locally).
  const { createRequire } = await import('node:module');
  const browser = await createRequire('/')('playwright').chromium.launch(), page = await browser.newPage();
  const shot = async (o, area, file, side) => {
    await page.setViewportSize({ width: area.w, height: area.h });
    await page.setContent(`<style>body{margin:0}svg{display:block}</style>${gearSvg(o, area, side)}`);
    await page.screenshot({ path: file, omitBackground: true });
  };
  fs.mkdirSync(DIR, { recursive: true });
  for (const [g, d] of Object.entries(GOODS)) {
    const { w, h } = d.area, q = 90;
    fs.writeFileSync(`${DIR}/${g}-blank.png`, png(w / 10, h / 10, (x, y) => (x === 0 && y === 0 ? [128, 128, 128, 3] : null)));
    const m = q / 10, W = w / 10, H = h / 10;
    fs.writeFileSync(`${DIR}/${g}-marks.png`, png(W, H, (x, y) => ((x < m || x >= W - m) && (y < m || y >= H - m) ? [255, 0, 255, 255] : null)));
    for (const ink of ['light', 'dark']) {
      for (const design of ['champ', 'last']) await shot(sample('classic', design, ink), d.area, `${DIR}/${g}-${design}-${ink}.png`);
    }
    const back = d.back;
    fs.writeFileSync(`${DIR}/${g}-backmarks.png`, png(back.w / 10, back.h / 10, (x, y) => ((x < m || x >= back.w / 10 - m) && (y < m || y >= back.h / 10 - m) ? [255, 0, 255, 255] : null)));
    // The new looks: the champion's in light ink, last place's in dark.
    for (const look of NEW) for (const [design, ink] of [['champ', 'light'], ['last', 'dark']]) for (const side of ['front', 'back']) {
      if (LOOKS[look][side]) await shot(sample(look, design, ink), side === 'back' ? back : d.area, `${DIR}/${g}-${look}-${design}-${side}.png`, side);
    }
  }
  await browser.close();
}

const pf = async (p, opts = {}) => {
  for (let i = 0; i < 8; i++) {
    const r = await fetch('https://api.printful.com' + p, { ...opts, headers: { Authorization: `Bearer ${process.env.PRINTFUL_API_TOKEN}`, 'Content-Type': 'application/json', ...(process.env.PRINTFUL_STORE_ID ? { 'X-PB-Store-Id': process.env.PRINTFUL_STORE_ID } : {}) } });
    const b = await r.json().catch(() => ({}));
    if (r.status === 429) { await sleep((Number(String(b.result || '').match(/(\d+) seconds/)?.[1] || 30) + 1) * 1000); continue; }
    if (!r.ok) throw new Error(`${p} ${r.status} ${JSON.stringify(b).slice(0, 400)}`);
    return b.result;
  }
  throw new Error('gave up ' + p);
};

if (MODE === 'photos') {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync('merch/gear/check', { recursive: true });
  let failed = 0;
  const spot = (d, side, file) => { const a = side === 'back' ? d.back : d.area; return { placement: side, image_url: `${BASE}/${file}`, position: { area_width: a.w, area_height: a.h, width: a.w, height: a.h, top: 0, left: 0 } }; };
  // One request can photograph several colors and both sides, and Printful only allows a few requests a minute.
  for (const [g, d] of Object.entries(GOODS)) {
    const by = (f) => d.colors.filter(f), check = (n) => (c, side) => `merch/gear/check/${g}-${c.key}-${n}${side === 'back' ? '-back' : ''}.jpg`;
    const shots = [
      [d.colors, ['front'], () => `${g}-blank.png`, (c) => `${OUT}/${g}-${c.key}-blank.jpg`],
      [d.colors, ['back'], () => `${g}-blank.png`, (c) => `${OUT}/${g}-${c.key}-blank-back.jpg`],
      [d.colors.slice(0, 1), ['front'], () => `${g}-marks.png`, check('marks')],
      [d.colors.slice(0, 1), ['back'], () => `${g}-backmarks.png`, check('marks')],
      ...NEW.flatMap((look) => ['champ', 'last'].map((design) => [by((c) => (c.ink === 'light') === (design === 'champ')).slice(0, 1), LOOKS[look].back ? ['front', 'back'] : ['front'], (side) => `${g}-${look}-${design}-${side}.png`, check(`${look}-${design}`)])),
    ];
    for (const [colors, sides, file, to] of shots) {
      if (colors.every((c) => sides.every((side) => fs.existsSync(to(c, side))))) continue;
      try {
        const t = await pf(`/mockup-generator/create-task/${d.product}`, { method: 'POST', body: JSON.stringify({ variant_ids: colors.map((c) => c.variants.M), format: 'jpg', files: sides.map((side) => spot(d, side, file(side))) }) });
        let r;
        for (let i = 0; i < 45; i++) { await sleep(4000); r = await pf(`/mockup-generator/task?task_key=${encodeURIComponent(t.task_key)}`); if (r.status !== 'pending') break; }
        if (r.status !== 'completed') throw new Error(`${r.status} ${r.error || ''}`);
        for (const c of colors) for (const side of sides) {
          const m = r.mockups.find((x) => x.placement === side && x.variant_ids.includes(c.variants.M));
          if (!m) { failed++; console.log(`::warning::no photo for ${to(c, side)}, got ${r.mockups.map((x) => x.placement)}`); continue; }
          fs.writeFileSync(to(c, side), Buffer.from(await (await fetch(m.mockup_url)).arrayBuffer()));
          console.log('ok', to(c, side));
        }
      } catch (e) { failed++; console.log(`::warning::${g} ${file(sides[0])}: ${e.message}`); }
    }
  }
  if (failed) process.exitCode = 1;
}

if (MODE === 'probe') {
  for (const [g, d] of Object.entries(GOODS)) {
    const all = (await pf(`/products/${d.product}`)).variants;
    for (const c of d.colors) for (const [size, id] of Object.entries(c.variants)) {
      const v = all.find((x) => x.id === id);
      console.log(`${g} ${c.key} ${size}: ${v ? `${v.color} / ${v.size} $${v.price}` : 'NOT FOUND'}`);
    }
    for (const c of d.colors) console.log(`WANT ${g} ${c.key}: ` + JSON.stringify(Object.fromEntries(all.filter((v) => v.color === c.printful && ['S', 'M', 'L', 'XL', '2XL', '3XL'].includes(v.size)).map((v) => [v.size, v.id]))));
  }
  // The same address a paid order sends to Printful, on the live site.
  const live = 'https://weltzcraft.com/api/gear/art/' + Buffer.from(JSON.stringify(['champ', 'tee', 'black', '2027', 'The Waiver Wizards', 'Sunday Night League', 'playoff', 'tour', SAMPLE.champ.scores])).toString('base64url');
  const external_id = 'geartest' + Date.now();
  const o = await pf('/orders', { method: 'POST', body: JSON.stringify({ external_id, shipping: 'STANDARD',
    recipient: { name: 'Test Draft', address1: '1 Main St', city: 'Eau Claire', state_code: 'WI', country_code: 'US', zip: '54701' },
    items: [{ variant_id: GOODS.tee.colors[0].variants.M, quantity: 1, name: 'Gear test', retail_price: '28.00', files: [{ type: 'default', url: live + '.pdf' }, { type: 'back', url: live + '.back.pdf' }] }] }) });
  console.log('draft', o.status, JSON.stringify(o.costs));
  for (let i = 0; i < 12; i++) {
    await sleep(10000);
    const f = (await pf(`/orders/${o.id}`)).items[0].files.map((x) => ({ type: x.type, status: x.status, mime: x.mime_type, w: x.width, h: x.height, dpi: x.dpi, preview: x.preview_url }));
    console.log(JSON.stringify(f));
    if (f.every((x) => x.status !== 'waiting')) break;
  }
  const seen = (await pf(`/orders/${o.id}`)).items[0].files.find((x) => x.type === 'back' && x.preview_url);
  if (seen) fs.writeFileSync('/tmp/preview.png', Buffer.from(await (await fetch(seen.preview_url)).arrayBuffer()));
  await pf(`/orders/${o.id}`, { method: 'DELETE' });
  console.log('draft deleted');
}

if (MODE === 'samples') {
  const { createRequire } = await import('node:module');
  const browser = await createRequire('/')('playwright').chromium.launch();
  const jpg = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
  const jobs = [];
  for (const [g, d] of Object.entries(GOODS)) for (const c of d.colors) for (const design of ['champ', 'last']) for (const look of Object.keys(LOOKS)) {
    // Looks printed on both sides are shown from the back, where the big print is.
    const side = LOOKS[look].back ? 'back' : 'front', spot = side === 'back' ? d.backSpot : d.spot;
    const svg = Buffer.from(gearSvg(sample(look, design, c.ink), side === 'back' ? d.back : d.area, side)).toString('base64');
    const to = `${OUT}/${g}-${c.key}-${look === 'classic' ? '' : look + '-'}${design}.jpg`;
    const html = `<style>body{margin:0;width:1000px;height:1000px;overflow:hidden}img{position:absolute}</style><div id="z" style="position:absolute;width:1000px;height:1000px"><img width="1000" height="1000" src="${jpg(`${OUT}/${g}-${c.key}-blank${side === 'back' ? '-back' : ''}.jpg`)}"><img src="data:image/svg+xml;base64,${svg}" style="left:${spot.x}%;top:${spot.y}%;width:${spot.w}%"></div>`;
    // The design picker shows the black tee, closer up.
    jobs.push({ html, to, up: side === 'back' ? 25 : 110, thumb: g === 'tee' && c.key === 'black' ? `${OUT}/look-${look}-${design}.jpg` : null });
  }
  await Promise.all([0, 1, 2, 3].map(async () => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
    for (let j; (j = jobs.pop());) {
      await page.setContent(j.html);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete));
      await page.screenshot({ path: j.to, type: 'jpeg', quality: 82 });
      if (!j.thumb) continue;
      await page.evaluate((up) => { document.getElementById('z').style.cssText += `transform-origin:0 0;transform:scale(.6) translate(-250px,-${up}px)`; }, j.up);
      await page.screenshot({ path: j.thumb, type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 300, height: 300 } });
    }
  }));
  await browser.close();
}
