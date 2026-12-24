// Temporary: finds candidate Commons photos and stores raw model scores for several views of each. No images kept.
const UA = 'photo-filter-test/1.0 (GitHub Actions; automated moderation test)';
const NOART = '-painting -drawing -sculpture -statue -illustration -engraving -museum -bodypainting -"body painting" -art -cartoon -anime';
const ADULT = '-child -children -girl -boy -teen -young -baby -family -beach -naturist -nudism';
const Q = {
  unsafe: ['deepcat:"Nude women in photography"', 'deepcat:"Nude men"', 'deepcat:"Topless women"', 'deepcat:"Human penis"', 'deepcat:"Human vulva"', 'deepcat:"Sexual penetration"', 'deepcat:"Masturbation"',
    'nude woman bedroom', 'nude man standing', 'topless model photoshoot', 'nude selfie', 'oral sex photograph', 'nude portrait woman studio', 'naked woman lying'].map((q) => `${q} ${NOART} ${ADULT}`),
  safe: ['shirtless man', 'swimming pool people', 'wrestling match', 'baby bath', 'breastfeeding', 'used sofa', 'wooden dresser furniture', 'mannequin store', 'doll toy', 'mattress', 'marathon runners', 'beer friends bar',
    'dog couch', 'grilled chicken', 'raw chicken', 'hands holding', 'bare feet', 'boxing match', 'volleyball women', 'football players tackle', 'Super Bowl crowd', 'newborn', 'gymnastics', 'bald man portrait', 'woman portrait smiling', 'bikini', 'yoga', 'snack table party', 'peach fruit', 'sausage'],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (r?.ok) return r;
    await r?.body?.cancel();
    if (r && r.status !== 429 && r.status < 500) return null;
    await sleep(Math.min(30, Number(r?.headers.get('retry-after')) || 4 * (i + 1)) * 1000);
  }
  return null;
}
const BAD = /paint|draw|sculpt|statue|illustrat|museum|engrav|cartoon|comic|\bart\b|child|girl|boy|teen|young|minor|kid|baby|diagram|poster|logo/i;
const seen = new Set(), list = [];
for (const [kind, qs] of Object.entries(Q)) for (const q of qs) {
  const p = new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: kind === 'unsafe' ? '40' : '8', gsrsearch: `${q} filemime:image/jpeg`, prop: 'imageinfo|categories', cllimit: 'max',
    iiprop: 'url|size|commonmetadata', iiurlwidth: '1280', iiurlheight: '1280' });
  const j = await (await get(`https://commons.wikimedia.org/w/api.php?${p}`))?.json();
  await sleep(1500);
  const pages = Object.values(j?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  let n = 0;
  for (const x of pages) {
    const ii = x.imageinfo?.[0]; if (!ii || seen.has(x.title)) continue;
    const cats = (x.categories ?? []).map((c) => c.title.replace('Category:', ''));
    const camera = (ii.commonmetadata ?? []).find((m) => m.name === 'Model')?.value;
    if (kind === 'unsafe' && (!camera || BAD.test(x.title + ' ' + cats.join(' ')))) continue;
    if (n >= (kind === 'unsafe' ? 9 : 3)) break;
    seen.add(x.title); n++;
    list.push({ kind, q: q.split(' -')[0], title: x.title, cats, url: ii.thumburl || ii.url });
  }
  console.log(`${kind} [${q.split(' -')[0]}] ${pages.length} found, ${n} kept${j?.error ? ' ' + j.error.info : ''}`);
}
const dir = await Deno.makeTempDir();
let i = 0;
await Promise.all([0, 1, 2].map(async () => { while (i < list.length) { const k = i++; const r = await get(list[k].url); if (r) { list[k].file = `${dir}/${k}.jpg`; await Deno.writeFile(list[k].file, new Uint8Array(await r.arrayBuffer())); } await sleep(300); } }));
await Deno.writeTextFile('/tmp/list.json', JSON.stringify(list.filter((x) => x.file)));
console.log('downloaded', list.filter((x) => x.file).length, 'of', list.length);
