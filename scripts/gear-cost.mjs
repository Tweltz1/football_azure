// Read-only: what Printful charges for the champion gear blanks and each extra print spot, and how big the spots are.
import fs from 'node:fs';
const GOODS = JSON.parse(fs.readFileSync('weltzcraft-site/gear.json', 'utf8')).goods;
const headers = { Authorization: `Bearer ${process.env.PRINTFUL_API_TOKEN}` };
if (process.env.PRINTFUL_STORE_ID) headers['X-PB-Store-Id'] = process.env.PRINTFUL_STORE_ID;
const pf = async (p) => {
  const r = await fetch('https://api.printful.com' + p, { headers });
  const b = await r.json();
  if (!r.ok) throw new Error(p + ' ' + JSON.stringify(b).slice(0, 300));
  return b.result;
};
for (const [g, d] of Object.entries(GOODS)) {
  const { product } = await pf(`/products/${d.product}`);
  console.log('COST', g, (product.files || []).map((f) => `${f.id}/${f.type} +$${f.additional_price || 0}`).join(', '));
  const f = await pf(`/mockup-generator/printfiles/${d.product}`);
  const v = f.variant_printfiles[0];
  for (const [spot, id] of Object.entries(v.placements)) {
    const s = f.printfiles.find((x) => x.printfile_id === id);
    console.log('AREA', g, spot, s.width, s.height, s.dpi);
  }
}
