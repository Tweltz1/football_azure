// Real Printful photos for the Showdown champion gear page, plus a check that Printful prints our outline (PDF) files.
//   node scripts/gear-photos.mjs art     -> merch/gear/art/*.png (sample prints + a corner-marks file); commit these first
//   node scripts/gear-photos.mjs photos  -> weltzcraft-site/img/gear/*-blank.jpg (nothing printed), and in merch/gear/check/
//                                           corner marks (to find the print area in the photo) and finished samples to compare
//   node scripts/gear-photos.mjs samples -> <good>-<color>-<design>.jpg for every color: our art laid on the blank photo at
//                                           gear.json's 'spot' (shown at checkout; same picture the shop page shows; run locally)
//   node scripts/gear-photos.mjs probe   -> costs + one DRAFT order that is read back and deleted (nothing is printed or charged)
// Env: PRINTFUL_API_TOKEN, optional PRINTFUL_STORE_ID, ASSET_BASE (address of merch/gear/art at a pushed commit).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { gearSvg } from '../weltzcraft-site/gear-art.mjs';

const GOODS = JSON.parse(fs.readFileSync('weltzcraft-site/gear.json', 'utf8')).goods;
const DIR = 'merch/gear/art', OUT = 'weltzcraft-site/img/gear', MODE = process.argv[2], BASE = process.env.ASSET_BASE;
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
  const shot = async (o, area, file) => {
    await page.setViewportSize({ width: area.w, height: area.h });
    await page.setContent(`<style>body{margin:0}svg{display:block}</style>${gearSvg(o, area)}`);
    await page.screenshot({ path: file, omitBackground: true });
  };
  fs.mkdirSync(DIR, { recursive: true });
  for (const [g, d] of Object.entries(GOODS)) {
    const { w, h } = d.area, q = 90;
    fs.writeFileSync(`${DIR}/${g}-blank.png`, png(w / 10, h / 10, (x, y) => (x === 0 && y === 0 ? [128, 128, 128, 3] : null)));
    const m = q / 10, W = w / 10, H = h / 10;
    fs.writeFileSync(`${DIR}/${g}-marks.png`, png(W, H, (x, y) => ((x < m || x >= W - m) && (y < m || y >= H - m) ? [255, 0, 255, 255] : null)));
    for (const ink of ['light', 'dark']) {
      await shot({ design: 'champ', name: 'The Waiver Wizards', league: 'Sunday Night League', year: '2027', ink }, d.area, `${DIR}/${g}-champ-${ink}.png`);
      await shot({ design: 'last', name: 'Fumble Bees', league: 'Sunday Night League', year: '2027', ink }, d.area, `${DIR}/${g}-last-${ink}.png`);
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
  // One request can photograph several colors, and Printful only allows a few requests a minute.
  for (const [g, d] of Object.entries(GOODS)) {
    const by = (f) => d.colors.filter(f);
    const shots = [['blank', `${g}-blank.png`, d.colors], ['marks', `${g}-marks.png`, d.colors.slice(0, 1)],
      ['realchamp', `${g}-champ-light.png`, by((c) => c.ink === 'light')], ['reallast', `${g}-last-dark.png`, by((c) => c.ink === 'dark')]];
    for (const [kind, file, colors] of shots) {
      const to = (c) => (kind === 'blank' ? `${OUT}/${g}-${c.key}-blank.jpg` : `merch/gear/check/${g}-${c.key}-${kind}.jpg`);
      if (colors.every((c) => fs.existsSync(to(c)))) continue;
      try {
        const t = await pf(`/mockup-generator/create-task/${d.product}`, { method: 'POST', body: JSON.stringify({ variant_ids: colors.map((c) => c.variants.M), format: 'jpg',
          files: [{ placement: 'front', image_url: `${BASE}/${file}`, position: { area_width: d.area.w, area_height: d.area.h, width: d.area.w, height: d.area.h, top: 0, left: 0 } }] }) });
        let r;
        for (let i = 0; i < 45; i++) { await sleep(4000); r = await pf(`/mockup-generator/task?task_key=${encodeURIComponent(t.task_key)}`); if (r.status !== 'pending') break; }
        if (r.status !== 'completed') throw new Error(`${r.status} ${r.error || ''}`);
        for (const c of colors) {
          const m = r.mockups.find((x) => x.variant_ids.includes(c.variants.M));
          if (!m) { failed++; console.log(`::warning::no photo for ${to(c)}`); continue; }
          fs.writeFileSync(to(c), Buffer.from(await (await fetch(m.mockup_url)).arrayBuffer()));
          console.log('ok', to(c));
        }
      } catch (e) { failed++; console.log(`::warning::${g}-${kind}: ${e.message}`); }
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
  const live = 'https://weltzcraft.com/api/gear/art/' + Buffer.from(JSON.stringify(['champ', 'tee', 'black', '2027', 'The Waiver Wizards', 'Sunday Night League', 'playoff'])).toString('base64url') + '.pdf';
  const external_id = 'geartest' + Date.now();
  const o = await pf('/orders', { method: 'POST', body: JSON.stringify({ external_id, shipping: 'STANDARD',
    recipient: { name: 'Test Draft', address1: '1 Main St', city: 'Eau Claire', state_code: 'WI', country_code: 'US', zip: '54701' },
    items: [{ variant_id: GOODS.tee.colors[0].variants.M, quantity: 1, name: 'Gear test', retail_price: '28.00', files: [{ type: 'default', url: live }] }] }) });
  console.log('draft', o.status, JSON.stringify(o.costs));
  for (let i = 0; i < 12; i++) {
    await sleep(10000);
    const f = (await pf(`/orders/${o.id}`)).items[0].files.map((x) => ({ type: x.type, status: x.status, mime: x.mime_type, w: x.width, h: x.height, dpi: x.dpi, preview: x.preview_url }));
    console.log(JSON.stringify(f));
    if (f.every((x) => x.status !== 'waiting')) break;
  }
  const seen = (await pf(`/orders/${o.id}`)).items[0].files.find((x) => x.preview_url);
  if (seen) fs.writeFileSync('/tmp/preview.png', Buffer.from(await (await fetch(seen.preview_url)).arrayBuffer()));
  await pf(`/orders/${o.id}`, { method: 'DELETE' });
  console.log('draft deleted');
}

if (MODE === 'samples') {
  const { createRequire } = await import('node:module');
  const browser = await createRequire('/')('playwright').chromium.launch(), page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
  for (const [g, d] of Object.entries(GOODS)) for (const c of d.colors) for (const [design, name] of [['champ', 'The Waiver Wizards'], ['last', 'Fumble Bees']]) {
    const blank = fs.readFileSync(`${OUT}/${g}-${c.key}-blank.jpg`).toString('base64');
    const svg = Buffer.from(gearSvg({ design, name, league: 'Sunday Night League', year: '2027', kind: 'playoff', ink: c.ink }, d.area)).toString('base64');
    await page.setContent(`<style>body{margin:0}img{position:absolute}</style><img width="1000" height="1000" src="data:image/jpeg;base64,${blank}"><img src="data:image/svg+xml;base64,${svg}" style="left:${d.spot.x}%;top:${d.spot.y}%;width:${d.spot.w}%">`);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    await page.screenshot({ path: `${OUT}/${g}-${c.key}-${design}.jpg`, type: 'jpeg', quality: 86 });
  }
  await browser.close();
}
