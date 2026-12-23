// "Tell me when it's out" launch emails (weltzcraft.com/api/notify-me saves the list in weltzcraft_site_requests).
// Runs after the App Store versions check: for every app that now has a live App Store version, emails each person
// still waiting (status 'new') once, then marks the row 'sent'. Logs counts only (Actions logs are public).
// Env: SUPABASE_ACCESS_TOKEN, REF (Supabase project), RESEND_KEY. DRY_RUN=1 counts without sending.
import { readFileSync } from 'node:fs';

const { SUPABASE_ACCESS_TOKEN: token, REF: ref, RESEND_KEY: resend, DRY_RUN } = process.env;
if (!token || !ref) { console.log('No Supabase secrets; skipping launch emails.'); process.exit(0); }

const live = JSON.parse(readFileSync('weltzcraft-site/app-store-versions.json', 'utf8')).apps;
const meta = JSON.parse(readFileSync('weltzcraft-site/app-versions.json', 'utf8')).apps;
const PAGES = { hoodprotocol: 'https://weltzcraft.com/hoodprotocol/', games: 'https://weltzcraft.com/games/', hoodleague: 'https://weltzcraft.com/apps/hood-league', midnight: 'https://weltzcraft.com/midnight/' };
// Children play this one, so its privacy page promises the address is deleted once the email has gone out.
const FORGET = new Set(['midnight']);

async function sql(query) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`database said ${r.status}`);
  return r.json();
}

for (const [app, page] of Object.entries(PAGES)) {
  const waiting = await sql(`select id, data->>'email' as email from public.weltzcraft_site_requests where kind = 'notify' and site = '${app}' and status = 'new' order by id limit 300`);
  if (!live[app]?.store) { console.log(`${app}: not on the App Store yet, ${waiting.length} waiting.`); continue; }
  if (!waiting.length) { console.log(`${app}: live, nobody waiting.`); continue; }
  if (DRY_RUN || !resend) { console.log(`${app}: live, ${waiting.length} to email (${DRY_RUN ? 'dry run' : 'no Resend key'}).`); continue; }
  const name = meta[app]?.name ?? app;
  const store = `https://apps.apple.com/app/id${meta[app].id}`;
  let sent = 0, failed = 0;
  for (const row of waiting) {
    if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(row.email || '')) { await sql(`update public.weltzcraft_site_requests set status = 'bad' where id = ${Number(row.id)}`); continue; }
    const text = `${name} is on the App Store now.\n\nGet it: ${store}\n\nYou asked us to tell you on ${page}. This is the only email you'll get about it.\n\nWeltzcraft Studios`;
    const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:520px"><p>${name} is on the App Store now.</p>`
      + `<p><a href="${store}" style="display:inline-block;background:#b4441c;color:#fff;font-weight:600;padding:12px 20px;border-radius:999px;text-decoration:none">Get ${name}</a></p>`
      + `<p style="color:#666;font-size:13px">You asked us to tell you on <a href="${page}">${page.replace('https://', '')}</a>. This is the only email you'll get about it.<br>Weltzcraft Studios</p></div>`;
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${resend}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Weltzcraft Studios <hoodgames@weltzcraft.com>', to: [row.email], subject: `${name} is out`, text, html }),
    });
    if (r.ok) { sent++; await sql(`update public.weltzcraft_site_requests set status = 'sent'${FORGET.has(app) ? ", data = '{}'::jsonb" : ''} where id = ${Number(row.id)}`); } else failed++;
    await new Promise((res) => setTimeout(res, 600)); // Resend allows a few per second
  }
  console.log(`${app}: emailed ${sent}, failed ${failed}.`);
}
