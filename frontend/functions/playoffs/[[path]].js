// hood-league.com/playoffs/* (Cloudflare Pages Function, runs before the React page is served).
//
// 1. iPhone Safari visitors get Apple's "Open in the app" banner for Fantasy Playoff Showdown. When the app is
//    installed the banner opens the same page in it (showdown://playoffs/...; PlayoffViewController.openLink).
// 2. A league invite link (/playoffs/join/CODE or /playoffs/join/CODE/TOKEN) texted or posted somewhere shows the
//    league's name and "Join my playoff league" in the link preview, instead of the generic Hood League card.
//    The name comes from the public join-code lookup (the same one the join page uses before sign-in).
//
// Anything that goes wrong here falls back to the normal page, so the site never breaks because of this file.

const APP_ID = '6843855410';
const API = 'https://nkwedlskhnojseeroezm.supabase.co/functions/v1/api';
const SHARE_IMAGE = 'https://hood-league.com/playoff-share.png';
const SAFE_PART = /^[A-Za-z0-9-]{1,40}$/;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function leagueFor(code, token) {
  const url = `${API}/playoff/code/${encodeURIComponent(code)}${token ? '/' + encodeURIComponent(token) : ''}`;
  const res = await fetch(url, { headers: { Origin: 'https://hood-league.com' }, cf: { cacheTtl: 300, cacheEverything: true } });
  if (!res.ok) return null;
  return res.json();
}

function previewText(league, invited) {
  const name = String(league?.name || '').trim().slice(0, 80);
  if (!name) return null;
  const teams = Number(league.teams) || 0;
  const by = league.commissionerName ? `${String(league.commissionerName).trim().slice(0, 40)} invited you to ` : 'Join ';
  const description = invited && invited.team && !invited.gone
    ? `${by}${name}. A team is saved for you: ${String(invited.team).slice(0, 40)}. Draft NFL playoff players, then score points all postseason.`
    : `${by}${name}${teams > 1 ? ` (${teams} teams so far)` : ''}. Draft NFL playoff players, then score points all postseason.`;
  return { title: `${name}: join my playoff league`, description };
}

class SetContent {
  constructor(value) { this.value = value; }
  element(el) { el.setAttribute('content', this.value); }
}
class SetText {
  constructor(value) { this.value = value; }
  element(el) { el.setInnerContent(this.value); }
}

export async function onRequest(context) {
  const res = await context.next();
  const type = res.headers.get('Content-Type') || '';
  if (context.request.method !== 'GET' || !type.includes('text/html')) return res;

  try {
    const parts = (context.params.path || []).map(String);
    const safe = parts.filter((p) => SAFE_PART.test(p));
    const appArg = `showdown://playoffs${safe.length === parts.length && parts.length ? '/' + safe.join('/') : ''}`;
    let rw = new HTMLRewriter().on('head', {
      element(el) {
        el.append(`<meta name="apple-itunes-app" content="app-id=${APP_ID}, app-argument=${esc(appArg)}" />`, { html: true });
      },
    });

    // Every /playoffs page previews as Showdown, not as the Hood League auction draft.
    let title = 'Fantasy Playoff Showdown';
    let description = 'Draft NFL playoff players with your friends, then score points all postseason. Free on the web and iPhone.';
    if (parts[0] === 'join' && parts[1] && SAFE_PART.test(parts[1])) {
      const token = parts[2] && SAFE_PART.test(parts[2]) ? parts[2] : '';
      const league = await leagueFor(parts[1], token).catch(() => null);
      const text = league && previewText(league, league.invite);
      if (text) ({ title, description } = text);
    }
    rw = rw
      .on('title', new SetText(title))
      .on('meta[property="og:title"]', new SetContent(title))
      .on('meta[property="og:description"]', new SetContent(description))
      .on('meta[name="description"]', new SetContent(description))
      .on('meta[property="og:site_name"]', new SetContent('Fantasy Playoff Showdown'))
      .on('meta[property="og:image"]', new SetContent(SHARE_IMAGE))
      .on('meta[name="twitter:image"]', new SetContent(SHARE_IMAGE));
    const out = rw.transform(res);
    // The preview text depends on the league, so don't let a shared cache hand one league's card to another.
    const headers = new Headers(out.headers);
    headers.set('Cache-Control', 'no-cache');
    return new Response(out.body, { status: out.status, headers });
  } catch {
    return res;
  }
}
