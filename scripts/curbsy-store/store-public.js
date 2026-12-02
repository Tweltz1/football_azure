// Read-only: does Apple's public US App Store (and search) show each live app?
(async () => {
  const apps = { 'Stork View': 6823795258, 'Shop Stride': 6832729509, 'ToteTrack': 6832276011, 'Curbsy': 6832274125 };
  for (const [name, id] of Object.entries(apps)) {
    const r = await (await fetch(`https://itunes.apple.com/lookup?id=${id}&country=us`)).json();
    const a = r.results[0];
    const s = await (await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&country=us&entity=software&limit=50`)).json();
    const rank = s.results.findIndex((x) => x.trackId === id);
    console.log(`PUB ${name}: lookup=${a ? a.trackName + ' v' + a.version + ' released ' + a.currentVersionReleaseDate : 'NOT FOUND'} | search "${name}" rank=${rank < 0 ? 'not in top 50' : rank + 1}`);
  }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
