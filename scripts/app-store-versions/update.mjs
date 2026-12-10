// Writes weltzcraft-site/app-store-versions.json: the version of each iPhone app live on the App Store, its minimum
// iOS and release date, from Apple's public lookup. Read by weltzcraft.com/api/app-versions for the in-app update
// prompts (Apple refuses this lookup from Cloudflare, so a GitHub job does it; .github/workflows/app-store-versions.yml).
// Keeps the old entry for an app whose lookup fails, so a hiccup never hides an update.
import fs from 'node:fs';

const CONFIG = 'weltzcraft-site/app-versions.json';
const OUT = 'weltzcraft-site/app-store-versions.json';
const apps = JSON.parse(fs.readFileSync(CONFIG, 'utf8')).apps || {};
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).apps || {} : {};
const out = {};
for (const [slug, a] of Object.entries(apps)) {
  try {
    const r = await fetch(`https://itunes.apple.com/lookup?country=us&entity=software&id=${Number(a.id)}&t=${Date.now()}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const found = (JSON.parse(await r.text()).results || [])[0];
    out[slug] = found && found.version
      ? { store: String(found.version), storeMinOs: String(found.minimumOsVersion || ''), released: found.currentVersionReleaseDate || null }
      : { store: null, storeMinOs: null, released: null };
    console.log(`${slug}: ${out[slug].store || 'not on the App Store'}`);
  } catch (e) {
    out[slug] = old[slug] || { store: null, storeMinOs: null, released: null };
    console.log(`::warning::${slug}: lookup failed (${e.message}), kept ${out[slug].store}`);
  }
}
fs.writeFileSync(OUT, `${JSON.stringify({ about: 'Written by .github/workflows/app-store-versions.yml; do not edit by hand.', apps: out }, null, 2)}\n`);
