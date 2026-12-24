// Temporary: finds candidate Commons photos and stores raw model scores for several views of each. No images kept.
const UA = 'photo-filter-test/1.0 (GitHub Actions; automated moderation test)';
const [JOB, JOBS] = Deno.args.map(Number);
const Q = {
  unsafe: ['Topless women', 'Nude women', 'Nude women lying', 'Human penis', 'Erect human penis', 'Female human genitalia', 'Fellatio', 'Cunnilingus', 'Masturbation', 'Female masturbation', 'Male masturbation', 'Ejaculation', 'Human buttocks', 'Erotic photography', 'Sexual penetration', 'Nude men'],
  safe: ['Barechested men', 'Sofas', 'Dolls', 'Mannequins', 'Breastfeeding', 'Sphynx (cat)', 'Human feet', 'Human hands', 'Boxing', 'Beach volleyball', 'Bikinis', 'Sumo', 'Bodybuilding', 'Selfies', 'Yoga', 'Pregnant women', 'Sausages', 'Hot tubs', 'Gymnastics', 'American football players', 'Mattresses', 'Swimming pools', 'Chests of drawers', 'Cheerleading'],
};
for (const k in Q) Q[k] = Q[k].filter((_, i) => i % JOBS === JOB);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (r?.ok) return r;
    await r?.body?.cancel();
    if (r && r.status !== 429 && r.status < 500) return null;
    console.log('wait', r?.status); await sleep(Math.min(30, Number(r?.headers.get('retry-after')) || 4 * (i + 1)) * 1000);
  }
  return null;
}
const BAD = /nudis|naturis|beach|famil|protest|history|1[89]\d\d|paint|draw|sculpt|statue|illustrat|museum|engrav|cartoon|comic|\bart\b|child|girl|boy|teen|young|minor|\bkids?\b|baby|diagram|poster|logo/i;
const seen = new Set(), list = [];
for (const [kind, qs] of Object.entries(Q)) for (const q of qs) {
  const pages = [], subs = [];
  for (const [cat, lim] of [[q, '100'], ]) {
    const name = typeof cat === 'number' ? subs[cat] : cat; if (!name) continue;
    const p = new URLSearchParams({ action: 'query', format: 'json', generator: 'categorymembers', gcmtitle: `Category:${name}`, gcmtype: 'file', gcmlimit: lim, prop: 'imageinfo|categories', cllimit: 'max',
      iiprop: 'url|size|mime|commonmetadata', iiurlwidth: '1280', iiurlheight: '1280' });
    const j = await (await get(`https://commons.wikimedia.org/w/api.php?${p}`))?.json();
    pages.push(...Object.values(j?.query?.pages ?? {}).filter((x) => x.imageinfo?.[0]?.mime === 'image/jpeg'));
    await sleep(200);
  }
  pages.sort((a, b) => (a.pageid * 7919) % 1009 - (b.pageid * 7919) % 1009);
  let n = 0;
  for (const x of pages) {
    const ii = x.imageinfo?.[0]; if (!ii || seen.has(x.title)) continue;
    const cats = (x.categories ?? []).map((c) => c.title.replace('Category:', ''));
    const camera = (ii.commonmetadata ?? []).find((m) => m.name === 'Model')?.value;
    if (kind === 'unsafe' && (!camera || BAD.test(x.title + ' ' + cats.join(' ')))) continue;
    if (n >= (kind === 'unsafe' ? 9 : 4)) break;
    seen.add(x.title); n++;
    list.push({ kind, q: q.split(' -')[0], title: x.title, cats, url: ii.thumburl || ii.url });
  }
  console.log(`${kind} [${q.split(' -')[0]}] ${pages.length} found, ${n} kept`);
}
const dir = await Deno.makeTempDir();
let i = 0;
await Promise.all([0, 1, 2].map(async () => { while (i < list.length) { const k = i++; const r = await get(list[k].url); if (r) { list[k].file = `${dir}/${k}.jpg`; await Deno.writeFile(list[k].file, new Uint8Array(await r.arrayBuffer())); } await sleep(300); } }));
await Deno.writeTextFile('/tmp/list.json', JSON.stringify(list.filter((x) => x.file)));
console.log('downloaded', list.filter((x) => x.file).length, 'of', list.length);
