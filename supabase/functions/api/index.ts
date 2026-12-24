// Hood League API: one Supabase Edge Function that serves every /api/* route the React app calls.
// Deployed with verify_jwt = false (see supabase/config.toml) because the CSV download link and
// the health check are public; every other route checks the sign-in token itself in handlers.ts.

import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { forgetLeagueUser, handle, type Ctx, type Res } from '../_shared/handlers.ts';
import { appDataRoute, type AppDataDeps } from '../_shared/appData.ts';
import { emailName } from '../_shared/privacy.ts';
import { getInitialPlayerPool } from '../_shared/playerData.ts';
import { dndRoute } from '../_shared/dnd.ts';
import { askRoute } from '../_shared/footballAsk.ts';
import { cardsRoute } from '../_shared/cards.ts';
import { forgetPlayoffUser, type OrganizerNudge, playoffRoute } from '../_shared/playoff.ts';
import { type FeedbackDeps, feedbackRoute } from '../_shared/playoffFeedback.ts';
import { getPlayoffPlayers } from '../_shared/playoffPlayers.ts';
import { makeNflRace } from '../_shared/nflRace.ts';
import { junkRoute, type JunkDeps } from '../_shared/junk.ts';
import { createJunkPhotos, createJunkStore, createRainStore } from './junkAdapters.ts';
import { twilioVerifier } from '../_shared/junkPhone.ts';
import { appleDeviceChecker } from '../_shared/junkDeviceCheck.ts';
import { verifyAppleJws } from '../_shared/appleJws.ts';
import { totetrackProRoute, type TotetrackProDeps } from '../_shared/totetrackPro.ts';
import { applePushSender, liveActivitySender, type PushResult } from '../_shared/applePush.ts';
import { createShopEmailSender } from '../_shared/shopEmail.ts';
import { confirmBySms, createSmsSender, runCron, shopRoute, stopReminders, stripeWebhook, type ShopDeps } from '../_shared/shop.ts';
import { incomingSms, incomingTelnyxSms } from '../_shared/shopSms.ts';
import { createStripe } from '../_shared/shopPlans.ts';
import { createNarrator, geminiNarrator, DEFAULT_GEMINI_MODEL } from './narrator.ts';
import { geminiDamageFinder } from '../_shared/shopDamage.ts';
import { HOWTO_SCHEMA } from '../_shared/shopHowTo.ts';
import { geminiPriceReader } from '../_shared/shopPriceImport.ts';
import { createTurn } from './turn.ts';
import {
  createAccountStore, createAskLogStore, createSessionStore, createHowToLibrary, createStaffStore, createBroadcaster, createCardGameStore, createPlayoffStore, createPurchaseStore, createShopStore, createDndStore, createGameStore, createHistoryStore, createLeagueStore, createProfileStore, createSnapshotStore,
} from './supabaseAdapters.ts';
import { gameDay } from './gameDay.ts';
import { checkApi, checkIp, clientIp, dbRule, Limiter, tooMany } from './rateLimit.ts';
import { type ChatHistory, chatSigner } from '../_shared/chatEdits.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const leagues = createLeagueStore(db);
const profiles = createProfileStore(db);
const history = createHistoryStore(db);
const snapshots = createSnapshotStore(db);
const games = createGameStore(db);
const askLog = createAskLogStore(db);
const cardGames = createCardGameStore(db);
// Chat GIFs (GIPHY, G and PG only; on once the GIPHY_API_KEY GitHub secret is set, copied by deploy-supabase.yml) and
// photos (checked by our own free filter, the photo-check function running the open-source NSFWJS model, then
// stored in the public playoff-chat bucket).
const GIPHY_KEY = Deno.env.get('GIPHY_API_KEY');
type GiphyItem = { id: string; title?: string; rating?: string; images?: Record<string, { url?: string; width?: string; height?: string }> };
const giphyGif = (g: GiphyItem) => {
  const img = g.images?.fixed_width ?? g.images?.downsized ?? g.images?.original;
  return img?.url ? { id: g.id, url: img.url, w: Number(img.width) || 200, h: Number(img.height) || 150, title: g.title ?? '', rating: g.rating ?? '' } : null;
};
async function giphy(path: string, params: Record<string, string>) {
  const q = new URLSearchParams({ api_key: GIPHY_KEY!, ...params });
  const res = await fetch(`https://api.giphy.com/v1/gifs/${path}?${q}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`GIPHY ${res.status}`);
  return await res.json();
}
const playoffGifs = GIPHY_KEY ? {
  search: async (q: string) => {
    const r = await giphy(q ? 'search' : 'trending', { ...(q ? { q } : {}), limit: '24', rating: 'pg', lang: 'en', bundle: 'messaging_non_clips' });
    return ((r.data ?? []) as GiphyItem[]).map(giphyGif).filter((g): g is NonNullable<ReturnType<typeof giphyGif>> => !!g)
      .map(({ rating: _r, ...g }) => g);
  },
  byId: async (id: string) => {
    if (!/^[A-Za-z0-9]{3,40}$/.test(id)) return null;
    const r = await giphy(id, {});
    return r.data ? giphyGif(r.data as GiphyItem) : null;
  },
} : undefined;
const CHAT_BUCKET = 'playoff-chat';
/** Our free photo filter (photo-check function): 'ok' or 'blocked', throws when it doesn't answer. Playoff chat and Curbsy. */
async function photoCheck(jpeg: Uint8Array): Promise<'ok' | 'blocked'> {
  // One retry: a fresh worker can run out of its CPU budget while it loads the models (HTTP 546).
  const ask = () => fetch(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/photo-check`, {
    method: 'POST', headers: { Authorization: `Bearer ${SERVICE_ROLE_KEY}`, 'Content-Type': 'image/jpeg' }, body: jpeg, signal: AbortSignal.timeout(20_000),
  });
  let res = await ask();
  if (res.status >= 500) { await res.body?.cancel(); res = await ask(); }
  if (!res.ok) throw new Error(`photo-check ${res.status}`);
  const r = await res.json() as { verdict?: string };
  if (r.verdict !== 'ok' && r.verdict !== 'blocked') throw new Error('photo-check gave no answer');
  return r.verdict;
}
const playoffPhotos = {
  check: photoCheck,
  put: async (path: string, jpeg: Uint8Array) => {
    const { error } = await db.storage.from(CHAT_BUCKET).upload(path, jpeg, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    if (error) throw error;
    return `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${CHAT_BUCKET}/${path}`;
  },
  remove: async (paths: string[]) => { const { error } = await db.storage.from(CHAT_BUCKET).remove(paths); if (error) throw error; },
  // Spend guard: every image check is a row in playoff_photo_checks (see PHOTO_LIMITS in playoff.ts).
  used: async (userId: string, leagueId: string, nowMs: number) => {
    const day = new Date(nowMs - 86_400_000).toISOString();
    const d = new Date(nowMs);
    const month = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
    const rows = () => db.from('playoff_photo_checks').select('id', { count: 'exact', head: true });
    const n = (r: { count: number | null; error: unknown }) => { if (r.error) throw r.error; return r.count ?? 0; };
    const [person, league, all] = (await Promise.all([
      rows().eq('user_id', userId).gte('at', day),
      rows().eq('league_id', leagueId).gte('at', day),
      rows().gte('at', month),
    ])).map(n);
    return { person, league, month: all };
  },
  log: async (userId: string, leagueId: string) => {
    const { error } = await db.from('playoff_photo_checks').insert({ user_id: userId, league_id: leagueId });
    if (error) throw error;
  },
  // Raise with the GitHub variable PLAYOFF_PHOTO_CHECKS_PER_MONTH (copied by deploy-supabase.yml).
  perMonth: Number(Deno.env.get('PLAYOFF_PHOTO_CHECKS_PER_MONTH')) || undefined,
};
const playoff = {
  // Draft room check-ins (table playoff_lobby): one row per team, the time it last checked in.
  lobby: {
    seen: async (leagueId: string, teamId: string) => {
      const { error } = await db.from('playoff_lobby').upsert({ league_id: leagueId, team_id: teamId, seen_at: new Date().toISOString() });
      if (error) throw error;
    },
    list: async (leagueId: string) => {
      const { data, error } = await db.from('playoff_lobby').select('team_id, seen_at').eq('league_id', leagueId);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r: { team_id: string; seen_at: string }) => [r.team_id, r.seen_at]));
    },
  },
  // Pick reactions (table playoff_reactions): one row per person per pick.
  reactions: {
    set: async (leagueId: string, n: number, playerId: string, userId: string, kind: string | null) => {
      const { error } = kind
        ? await db.from('playoff_reactions').upsert({ league_id: leagueId, pick_n: n, player_id: playerId, user_id: userId, kind, at: new Date().toISOString() })
        : await db.from('playoff_reactions').delete().eq('league_id', leagueId).eq('pick_n', n).eq('user_id', userId);
      if (error) throw error;
    },
    clear: async (leagueId: string) => {
      const { error } = await db.from('playoff_reactions').delete().eq('league_id', leagueId);
      if (error) throw error;
    },
    list: async (leagueId: string) => {
      const { data, error } = await db.from('playoff_reactions').select('pick_n, player_id, user_id, kind').eq('league_id', leagueId).limit(5000);
      if (error) throw error;
      return (data ?? []).map((r: { pick_n: number; player_id: string; user_id: string; kind: string }) => ({ n: r.pick_n, playerId: r.player_id, userId: r.user_id, kind: r.kind }));
    },
  },
  store: createPlayoffStore(db), purchases: { verify: (jws: string) => verifyAppleJws(jws), store: createPurchaseStore(db) }, players: getPlayoffPlayers, nflRace: makeNflRace(espnJson), gifs: playoffGifs, photos: playoffPhotos,
  // Slow ESPN/Sleeper refreshes finish after the league is sent back (opening a league doesn't wait on them).
  later: (job: Promise<unknown>) => {
    const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
    if (rt?.waitUntil) rt.waitUntil(job); else job.catch(() => {});
  },
  // The app's Lock Screen draft card (Live Activity) updates; the sender is set up below with the APNs key.
  liveCard: { send: (targets: Parameters<NonNullable<ReturnType<typeof liveActivitySender>>['send']>[0]) => playoffLiveCards?.send(targets) ?? Promise.resolve([]) },
  // "You're on the clock" and "the draft started" alerts in the Fantasy Playoff Showdown app.
  testAlertWaitMs: 8000,
  notify: async (userIds: string[], note: { title: string; body: string; path?: string }) => {
    return await notifyApp('playoffs', userIds, note).catch((e) => { log.warn('playoff alert failed', e); return 0; });
  },
  // "Pick your draft time" (playoffTick, once per league): phone alert when the organizer has the app, else one email.
  nudgeOrganizer: async (userId: string, note: OrganizerNudge) => {
    const pushed = await notifyApp('playoffs', [userId], note).catch(() => 0);
    if (pushed > 0) return true;
    if (!RESEND_KEY) return false;
    const { data } = await db.auth.admin.getUserById(userId);
    const to = data?.user?.email;
    if (!to) return false;
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
    const text = `${note.body}\n\nSet the draft time: ${note.link}\n\nYou're getting this one-time note because you started a playoff league in Fantasy Playoff Showdown. Questions? Just reply.\n\nWeltzcraft Studios`;
    const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:520px">`
      + `<p>${esc(note.body)}</p><p><a href="${note.link}" style="display:inline-block;background:#ffd60a;color:#101014;font-weight:700;padding:12px 20px;border-radius:8px;text-decoration:none">Set the draft time</a></p>`
      + `<p style="color:#666;font-size:13px">You're getting this one-time note because you started a playoff league in Fantasy Playoff Showdown. Questions? Just reply.<br>Weltzcraft Studios</p></div>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Fantasy Playoff Showdown <showdown@weltzcraft.com>', to: [to], reply_to: FEEDBACK_TO,
        subject: `Pick your draft time for ${note.leagueName}`, text, html,
      }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!res?.ok) log.warn(`organizer nudge email: Resend said ${res?.status ?? 'no answer'}`);
    return !!res?.ok;
  },
};
// Repair shop app (Test tab). Texts go through Telnyx once TELNYX_API_KEY and TELNYX_FROM are set (Twilio's three secrets still work as a fallback).
// The Gemini key, under either spelling (the dashboard secret was saved as Gemini_API_KEY).
const GEMINI_KEY = Deno.env.get('GEMINI_API_KEY') || Deno.env.get('Gemini_API_KEY') || undefined;
const shop: ShopDeps = {
  store: createShopStore(db),
  claimSalesRequest: async (email) => {
    const { data, error } = await db.rpc('claim_talkshops_sales_request', { p_email: email });
    if (error) throw error;
    return data === true;
  },
  account: createAccountStore(db),
  staff: createStaffStore(db),
  sessions: createSessionStore(db),
  email: createShopEmailSender(Deno.env.get('RESEND_API_KEY'), Deno.env.get('TALKSHOPS_EMAIL_FROM')),
  sms: createSmsSender((name) => Deno.env.get(name)),
  linkBase: Deno.env.get('SHOP_LINK_BASE') || 'https://talkshops.app/?c=',
  demoDailyLimit: Number(Deno.env.get('DEMO_TEXT_DAILY_LIMIT')) || 10,
  // Plans: payments switch on once STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set.
  stripe: createStripe(Deno.env.get('STRIPE_SECRET_KEY')),
  stripeWebhookSecret: Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '',
  siteUrl: Deno.env.get('TALKSHOPS_SITE_URL') || 'https://talkshops.app',
  // Employee how-to assistant: the same free Gemini key as the Start/Sit chat, with room for longer answers.
  smartClassifier: GEMINI_KEY ? geminiNarrator(GEMINI_KEY,DEFAULT_GEMINI_MODEL,fetch,{
    schema:{type:'OBJECT',properties:{intent:{type:'STRING',enum:['status','hours','link','approval','review']}},required:['intent']},temperature:0,timeoutMs:8000,maxTokens:256
  }) : null,
  howTo: GEMINI_KEY
    ? geminiNarrator(GEMINI_KEY, DEFAULT_GEMINI_MODEL, fetch, { schema: HOWTO_SCHEMA, primaryTimeoutMs: 25_000, timeoutMs: 40_000, maxTokens: 8192, temperature: 0.4 })
    : null,
  howToLibrary: createHowToLibrary(db),
  damageFinder: GEMINI_KEY ? geminiDamageFinder(GEMINI_KEY, fetch) : null,
  priceReader: GEMINI_KEY ? geminiPriceReader(GEMINI_KEY, fetch) : null,
  // 20 random letters/digits (about 119 bits): unguessable, and short enough to keep the text link in one segment.
  newToken: () => Array.from(crypto.getRandomValues(new Uint8Array(40)), (b) => b).filter((b) => b < 248).slice(0, 20).map((b) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join('').padEnd(20, 'x'),
};
// Junk App: free stuff nearby. Gemini names the item in the first photo of a listing.
const junk: JunkDeps = {
  store: createJunkStore(db),
  photos: createJunkPhotos(db, SUPABASE_URL),
  // Off: Curbsy names items on the phone (Tyler, 2026-11-09). Left on, anyone could spend the shared Gemini key's free
  // quota (which the other apps need) by calling the photo upload with detect: true.
  detector: null,
  // Every listing photo goes through our free nudity/sexual photo filter before it's saved (server side, so every app version gets it).
  photoCheck: { check: photoCheck },
  // Curbsy Plus and tips: App Store purchases are checked against Apple's signature, no API key needed.
  verifyPurchase: (jws) => verifyAppleJws(jws),
  // Saved-search alerts go straight to Apple's notification service (secrets set in Supabase; off without them).
  push: applePushSender({
    keyId: Deno.env.get('APNS_KEY_ID'), teamId: Deno.env.get('APNS_TEAM_ID'), privateKey: Deno.env.get('APNS_PRIVATE_KEY'),
    topic: 'com.hoodleague.junk',
  }),
  later: (job) => {
    const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
    if (rt?.waitUntil) rt.waitUntil(job); else job.catch(() => {});
  },
  // Rain alerts for stuff left outside: the National Weather Service's free forecast (it wants an app name on each request).
  rain: {
    store: createRainStore(db),
    fetchJson: async (url) => {
      const res = await fetch(url, { headers: { Accept: 'application/geo+json', 'User-Agent': 'curbside-rain-check/1.0' }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`forecast ${res.status}`);
      return await res.json();
    },
  },
  deleteAccount: async (userId) => {
    const { error } = await db.auth.admin.deleteUser(userId);
    if (error) throw error;
  },
  // Phone check by text code: off until the Twilio Verify secrets are set (Tyler chose Apple-only for now, 2026-12-02).
  phone: twilioVerifier(Deno.env.get('CURBSY_TWILIO_ACCOUNT_SID'), Deno.env.get('CURBSY_TWILIO_AUTH_TOKEN'), Deno.env.get('CURBSY_TWILIO_VERIFY_SID')),
  // Apple DeviceCheck (a key with DeviceCheck ticked; falls back to the APNs key in case that one has it too).
  deviceCheck: appleDeviceChecker({
    keyId: Deno.env.get('CURBSY_DEVICECHECK_KEY_ID') ?? Deno.env.get('APNS_KEY_ID'),
    teamId: Deno.env.get('APNS_TEAM_ID'),
    privateKey: Deno.env.get('CURBSY_DEVICECHECK_KEY') ?? Deno.env.get('APNS_PRIVATE_KEY'),
  }),
  phonePepper: Deno.env.get('CURBSY_PHONE_PEPPER') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
};
const dnd = {
  store: createDndStore(db),
  narrator: createNarrator({
    gemini: GEMINI_KEY,
    anthropic: Deno.env.get('ANTHROPIC_API_KEY'),
    model: Deno.env.get('DND_NARRATOR_MODEL'),
  }),
  iceServers: createTurn(Deno.env.get('CLOUDFLARE_TURN_KEY_ID'), Deno.env.get('CLOUDFLARE_TURN_KEY_API_TOKEN')),
};

async function fetchJson(url: string): Promise<unknown> {
  // ESPN turns away requests that don't look like a browser (bowl games, scores).
  if (/^https:\/\/[a-z.]*espn\.com\//.test(url)) return await espnJson(url);
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`GET ${url} failed with ${response.status}`);
  return await response.json();
}
/** ESPN's public JSON; it turns away requests that don't look like a browser. */
async function espnJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`ESPN ${response.status}`);
  return await response.json();
}
const broadcaster = createBroadcaster(SUPABASE_URL, SERVICE_ROLE_KEY);

// Unsend and edit in chats: private 30-day copies of changed messages, and signatures for Hood League draft chat.
const chatHistory: ChatHistory = {
  async save(r) {
    const { error } = await db.from('chat_history').insert({
      app: r.app, room: r.room, message_id: r.messageId, user_id: r.userId, kind: r.kind, original: r.original, created_at: r.at,
    });
    if (error) throw error;
  },
};
const chatSign = chatSigner(SERVICE_ROLE_KEY);

// iPhone app alerts (same Apple key as Curbsy's, each app its own topic). Off without the APNs secrets.
// Showdown "Send feedback" (playoffFeedback.ts): saved in playoff_feedback and emailed to support from weltzcraft.com
// (WELTZCRAFT_RESEND_API_KEY, copied in by deploy-supabase.yml). SHOWDOWN_FEEDBACK_TO can point it elsewhere.
const RESEND_KEY = Deno.env.get('WELTZCRAFT_RESEND_API_KEY');
const FEEDBACK_TO = Deno.env.get('SHOWDOWN_FEEDBACK_TO') || 'support@weltzcraft.com';
const feedback: FeedbackDeps = {
  save: async (row) => {
    const { data, error } = await db.from('playoff_feedback').insert(row).select('id').single();
    if (error) throw error;
    return String(data.id);
  },
  emailed: async (id) => { await must(db.from('playoff_feedback').update({ emailed_at: new Date().toISOString() }).eq('id', id)); },
  mailedSince: async (iso) => {
    const { count, error } = await db.from('playoff_feedback').select('id', { count: 'exact', head: true }).gte('emailed_at', iso);
    if (error) throw error;
    return count ?? 0;
  },
  leagueFor: async (leagueId, userId) => {
    const { data, error } = await db.from('playoff_leagues').select('data, members').eq('id', leagueId).maybeSingle();
    if (error || !data) return null;
    const members = (data.members ?? []) as string[];
    return members.includes(userId) ? String((data.data as { name?: string })?.name ?? '') || null : null;
  },
  send: RESEND_KEY ? async (mail) => {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Fantasy Playoff Showdown <showdown@weltzcraft.com>', to: [FEEDBACK_TO], subject: mail.subject,
        text: mail.text, html: mail.html, ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) log.warn(`playoff feedback email: Resend said ${res.status}`);
    return res.ok;
  } : undefined,
};

// Hood League ('league') and Fantasy Playoff Showdown ('playoffs') share league_push_tokens; the app column says which.
const apnsKeys = { keyId: Deno.env.get('APNS_KEY_ID'), teamId: Deno.env.get('APNS_TEAM_ID'), privateKey: Deno.env.get('APNS_PRIVATE_KEY') };
const leaguePush = applePushSender({ ...apnsKeys, topic: 'com.hoodleague.draft' });
const appPush: Record<string, typeof leaguePush> = {
  league: leaguePush,
  playoffs: applePushSender({ ...apnsKeys, topic: 'com.weltzcraft.playoffs' }),
};
const playoffLiveCards = liveActivitySender({ ...apnsKeys, bundleId: 'com.weltzcraft.playoffs' });

/** Sends one alert to every phone these members turned alerts on for in that app; drops tokens Apple says are dead. */
async function notifyApp(app: 'league' | 'playoffs', userIds: string[], note: { title: string; body: string; path?: string }): Promise<number> {
  const sender = appPush[app];
  const ids = [...new Set(userIds)].filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!sender || !ids.length) return 0;
  const { data, error } = await db.from('league_push_tokens').select('token, sandbox').eq('app', app).in('user_id', ids);
  if (error) throw error;
  const targets = (data ?? []) as { token: string; sandbox: boolean }[];
  if (!targets.length) {
    await db.from('push_log').insert({ app, user_ids: ids, title: note.title.slice(0, 120), phones: 0, accepted: 0, results: [] }).then(() => {}, () => {});
    return 0;
  }
  const results: PushResult[] = [];
  const dead = await sender.send(targets, note, (r) => results.push(r));
  if (dead.length) await db.from('league_push_tokens').delete().in('token', dead);
  // What Apple said, kept 30 days, so "I didn't get an alert" can be checked (token tail only, never the whole token).
  await db.from('push_log').insert({
    app, user_ids: ids, title: note.title.slice(0, 120), phones: targets.length,
    accepted: results.filter((r) => r.status === 200).length,
    results: results.map((r) => ({ tail: r.token.slice(-6), status: r.status, ...(r.reason ? { reason: r.reason } : {}) })),
  }).then(() => {}, () => {});
  return targets.length - dead.length;
}
const notifyLeague = (userIds: string[], note: { title: string; body: string; path?: string }) => notifyApp('league', userIds, note);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-curbsy-device, x-curbsy-dc, x-curbsy-terms',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
};

const log = {
  info: (message: string, ...args: unknown[]) => console.log(message, ...args),
  warn: (message: string, ...args: unknown[]) => console.warn(message, ...args),
  error: (message: string, ...args: unknown[]) => console.error(message, ...args),
};

interface SignedInUser {
  id: string;
  /** The sign-in session (one per device), from the token's session_id claim. */
  sessionId: string | null;
  displayName: string | null;
  email: string | null;
  createdAt: string | null;
  provider: string | null;
}

function tokenSessionId(token: string): string | null {
  try {
    const part = token.split('.')[1] ?? '';
    const claims = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return typeof claims?.session_id === 'string' && /^[0-9a-f-]{36}$/i.test(claims.session_id) ? claims.session_id.toLowerCase() : null;
  } catch { return null; }
}

/** False when the request had no sign-in token. Null user with a token means the sign-in was ended or expired. */
const sentToken = (req: Request) => (req.headers.get('Authorization') ?? '').startsWith('Bearer ') && (req.headers.get('Authorization') ?? '').length > 7;

async function getSignedInUser(req: Request): Promise<SignedInUser | null> {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;

  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;

  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const pick = (...keys: string[]) => keys.map((k) => meta[k]).find((v) => typeof v === 'string' && v.trim()) as string | undefined;
  return {
    id: data.user.id,
    sessionId: tokenSessionId(token),
    // Never the whole email: other players see this name. No name on the account -> the part before the @.
    displayName: pick('display_name', 'user_name', 'preferred_username', 'full_name', 'name') ?? emailName(data.user.email),
    email: data.user.email ?? null,
    createdAt: data.user.created_at ?? null,
    provider: typeof data.user.app_metadata?.provider === 'string' ? data.user.app_metadata.provider : null,
  };
}

// Simple per-network limits for things a script could guess (api_rate_hits keeps only a hash of the address).
async function rateKey(kind: string, req: Request): Promise<string> {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('cf-connecting-ip') || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${kind}:${day}:${ip}`));
  return kind + ':' + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
async function rateHits(key: string, seconds: number): Promise<number> {
  const { count, error } = await db.from('api_rate_hits').select('key', { count: 'exact', head: true })
    .eq('key', key).gte('at', new Date(Date.now() - seconds * 1000).toISOString());
  return error ? 0 : count ?? 0;
}
async function rateHit(key: string): Promise<void> {
  await db.from('api_rate_hits').insert({ key });
  if (Math.random() < 0.02) await db.from('api_rate_hits').delete().lt('at', new Date(Date.now() - 2 * 86_400_000).toISOString());
}
const PLAYOFF_CODE_MISSES_PER_HOUR = 30;
// Same idea for a signed-in person (key is a hash of the kind, the day and the user id).
async function userRateKey(kind: string, userId: string): Promise<string> {
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${kind}:${day}:${userId}`));
  return kind + ':' + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
// Wrong Hood League passwords (join by league name), per person and per network.
const LEAGUE_PASSWORD_MISSES_PER_HOUR = 10;
// New leagues (Hood League + playoff) per person per day.
const NEW_LEAGUES_PER_DAY = 15;
// Unanswered chat-bar questions saved per network per day.
const ASK_MISSES_PER_DAY = 40;
// Request counts kept in memory (rateLimit.ts): floods, write bursts, chat spam, report spam.
const limiter = new Limiter();

// Stork View sign-in backup: the sleep log and settings, so a new phone gets them back (App/Account.swift).
// Signed in with Apple or Google on the shared hobby accounts.
const must = async (q: PromiseLike<{ error: unknown }>) => { const { error } = await q; if (error) throw error; };

// "Delete my <app> data" for each app on the shared sign-in, and "Delete everything" (supabase/functions/_shared/appData.ts).
// Shared league records (draft history, chat already sent in a league) stay, like they always have on account deletion.
const appData = (ctx: Ctx): AppDataDeps => ({
  forget: {
    hoodleague: async (userId) => {
      await forgetLeagueUser(ctx, userId);
      await must(db.from('profiles').delete().eq('id', userId));
      await must(db.from('league_email_prefs').delete().eq('user_id', userId));
      await must(db.from('league_push_tokens').delete().eq('user_id', userId).eq('app', 'league'));
      await must(db.from('ask_log').update({ user_id: null }).eq('user_id', userId));
    },
    games: async (userId) => {
      await must(db.from('game_scores').delete().eq('user_id', userId));
      await must(db.from('game_sessions').delete().eq('user_id', userId));
      await must(db.from('dnd_characters').delete().eq('user_id', userId));
      // Campaigns they run pass to another player; one nobody else is in is deleted with its sessions.
      const { data: camps, error } = await db.from('dnd_campaigns').select('id, owner_id, members').contains('members', [userId]);
      if (error) throw error;
      for (const c of (camps ?? []) as { id: string; owner_id: string; members: string[] | null }[]) {
        const others = (c.members ?? []).filter((m) => m !== userId);
        if (c.owner_id === userId && others.length === 0) {
          await must(db.from('dnd_sessions').delete().eq('campaign_id', c.id));
          await must(db.from('dnd_campaigns').delete().eq('id', c.id));
        } else {
          await must(db.from('dnd_campaigns').update({ members: others, owner_id: c.owner_id === userId ? others[0] : c.owner_id }).eq('id', c.id));
        }
      }
      const { data: owned, error: ownedError } = await db.from('dnd_campaigns').select('id').eq('owner_id', userId);
      if (ownedError) throw ownedError;
      for (const c of owned ?? []) {
        await must(db.from('dnd_sessions').delete().eq('campaign_id', c.id));
        await must(db.from('dnd_campaigns').delete().eq('id', c.id));
      }
    },
    curbsy: async (userId) => {
      const paths = await junk.store.deleteUserData(userId);
      await junk.photos.remove(paths).catch((error) => log.warn('curbsy: photo cleanup failed', error));
    },
    playoffs: async (userId) => {
      await forgetPlayoffUser(ctx, playoff, userId);
      await must(db.from('playoff_feedback').delete().eq('user_id', userId));
      await must(db.from('playoff_reactions').delete().eq('user_id', userId));
      await must(db.from('playoff_purchases').delete().eq('user_id', userId));
      await must(db.from('league_push_tokens').delete().eq('user_id', userId).eq('app', 'playoffs'));
    },
    stork: async (userId) => {
      await must(db.from('stork_backups').delete().eq('user_id', userId));
    },
  },
  deleteSignIn: async (userId) => {
    // Private copies of edited/unsent chat messages from every app.
    await must(db.from('chat_history').delete().eq('user_id', userId));
    const { error } = await db.auth.admin.deleteUser(userId);
    if (error) throw error;
  },
});

// ToteTrack Pro as the server knows it (supabase/functions/_shared/totetrackPro.ts). The table is made by
// totetrack-app/tools/setup_supabase.py on the ToteTrack branch.
const totetrackPro: TotetrackProDeps = {
  verify: (jws) => verifyAppleJws(jws),
  save: async (p) => {
    const { data: prev, error } = await db.from('totetrack_pro').select('user_id').eq('original_transaction_id', p.originalTransactionId).maybeSingle();
    if (error) throw error;
    if (prev && (prev as { user_id: string }).user_id !== p.userId) return 'taken';
    await must(db.from('totetrack_pro').upsert({
      original_transaction_id: p.originalTransactionId, user_id: p.userId, product_id: p.productId,
      expires_at: p.expiresAt, environment: p.environment, updated_at: p.updatedAt,
    }));
    return 'ok';
  },
  update: async (original, expiresAt, updatedAt) => {
    await must(db.from('totetrack_pro').update({ expires_at: expiresAt, updated_at: updatedAt }).eq('original_transaction_id', original));
  },
  until: async (userId) => {
    const { data, error } = await db.from('totetrack_pro').select('expires_at').eq('user_id', userId).order('expires_at', { ascending: false }).limit(1);
    if (error) throw error;
    return (data?.[0] as { expires_at: string } | undefined)?.expires_at ?? null;
  },
  now: () => new Date(),
};

async function storkRoute(userId: string | null, method: string, parts: string[], body: unknown): Promise<Res | null> {
  if (parts[0] !== 'stork') return null;
  if (!userId) return { status: 401, body: 'Sign in first.' };
  if (parts[1] === 'backup' && method === 'GET') {
    const { data, error } = await db.from('stork_backups').select('data, updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return { status: 200, body: data ? { data: data.data, updatedAt: data.updated_at } : { data: null } };
  }
  if (parts[1] === 'backup' && method === 'POST') {
    const data = (body as Record<string, unknown> | null)?.data;
    if (!data || typeof data !== 'object') return { status: 400, body: 'Nothing to save.' };
    if (JSON.stringify(data).length > 512_000) return { status: 413, body: 'The backup is too big.' };
    const updatedAt = new Date().toISOString();
    const { error } = await db.from('stork_backups').upsert({ user_id: userId, data, updated_at: updatedAt });
    if (error) throw error;
    return { status: 200, body: { updatedAt } };
  }
  // DELETE stork/account is handled by appDataRoute (every app's data, then the sign-in).
  return { status: 405, body: 'Not allowed.' };
}


// CORS: browsers may only read answers on our own sites, the iPhone app shells (capacitor://localhost) and local
// development. Calls without an Origin header (iPhone apps, servers, webhooks) are not affected. Sign-in is by
// bearer token, never cookies, so this is defence in depth.
const CORS_SITES = /^https:\/\/(www\.)?(hood-league\.com|weltzcraft\.com|talkshops\.app)$|^https:\/\/([a-z0-9-]+\.)?(hood-league|weltzcraft|talkshops)\.pages\.dev$|^(capacitor|ionic):\/\/localhost$|^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const corsOrigin = (origin: string | null) => (!origin ? '*' : CORS_SITES.test(origin) ? origin : 'https://hood-league.com');
function withCors(req: Request, res: Response): Response {
  const origin = corsOrigin(req.headers.get('Origin'));
  try {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.append('Vary', 'Origin');
    return res;
  } catch {
    const headers = new Headers(res.headers);
    headers.set('Access-Control-Allow-Origin', origin);
    headers.append('Vary', 'Origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
}

async function handleRequest(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const ip = clientIp(req);
  const flood = checkIp(limiter, ip);
  if (flood) return tooMany(flood, corsHeaders);

  const url = new URL(req.url);
  // Requests arrive as /api/<route> (the function name, then the route the app asked for).
  const path = url.pathname.replace(/^\/(functions\/v1\/)?api\/?/, '');

  // Talk Shops moved to its own Supabase project (talkshops.app) on 2026-11-11. This shared hobby project no longer
  // serves any Talk Shops route, so nobody can open a shop, send texts or post Stripe/SMS webhooks through it.
  if (path === 'shop' || path.startsWith('shop/')) {
    return new Response('Talk Shops has moved to talkshops.app.', { status: 410, headers: corsHeaders });
  }

  // Hood League weekly email: one-click unsubscribe (the link in each email, and mail apps' List-Unsubscribe button).
  if (path === 'league/email-off' && (req.method === 'GET' || req.method === 'POST')) {
    const u = url.searchParams.get('u') ?? '';
    const t = url.searchParams.get('t') ?? '';
    const text = (status: number, body: string) => new Response(body, { status, headers: { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' } });
    if (!u || !/^[a-f0-9]{32}$/.test(t)) return text(400, 'This unsubscribe link is not complete.');
    const { data, error } = await db.from('league_email_prefs').update({ weekly_off: true, updated_at: new Date().toISOString() })
      .eq('user_id', u).eq('token', t).select('user_id');
    if (error) return text(500, 'Something went wrong. Reply to the email and we will take you off the list.');
    if (!data?.length) return text(404, 'This unsubscribe link is not valid.');
    return text(200, "You're unsubscribed from Hood League's weekly start/sit email. You can still use hood-league.com as usual.");
  }

  if (req.method === 'POST' && path === 'shop/incoming-sms') {
    try {
      const receive = async (sid: string, phone: string, text: string, topic: string) => {
        const {data,error}=await db.rpc('repair_incoming_sms',{p_sid:sid,p_phone:phone,p_body:text,p_topic:topic,p_base:shop.linkBase});
        if(error) throw error;
        return data;
      };
      const optOut = async (phone: string) => {
        const now = new Date().toISOString();
        for (const job of await shop.store.jobsWithFollowupsFor?.(phone) ?? []) { stopReminders(job, now, 'customer'); job.updatedAt = now; await shop.store.putJob(job); }
      };
      // A YES to a moved appointment confirms the new time.
      const confirm = (phone: string) => confirmBySms(shop, phone, new Date());
      // Telnyx signs its JSON webhooks with Ed25519; anything else is checked as a Twilio webhook.
      if (req.headers.has('telnyx-signature-ed25519')) {
        return await incomingTelnyxSms(req, { publicKey: Deno.env.get('TELNYX_PUBLIC_KEY') || '', to: Deno.env.get('TELNYX_FROM') || '' },
          receive, optOut, (phone, text) => shop.sms.send(phone, text), confirm);
      }
      return await incomingSms(req, {
        token: Deno.env.get('TWILIO_AUTH_TOKEN') || '', account: Deno.env.get('TWILIO_ACCOUNT_SID') || '',
        to: Deno.env.get('TWILIO_FROM') || '', url: SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/api/shop/incoming-sms',
      }, receive, optOut, confirm);
    } catch { return new Response('SMS processing unavailable.',{status:503}); }
  }
  // Hourly from GitHub Actions (.github/workflows/talkshops-hourly.yml): reminder texts and morning summary emails.
  // The weekly start/sit and August reminder jobs (GitHub Actions) send their phone alerts through here.
  if (req.method === 'POST' && path === 'league/push-send') {
    const auth = req.headers.get('Authorization') ?? '';
    if (!SERVICE_ROLE_KEY || auth !== 'Bearer ' + SERVICE_ROLE_KEY) return new Response('Not allowed.', { status: 401 });
    try {
      const notes = ((await req.json()) as { notes?: unknown })?.notes;
      if (!Array.isArray(notes) || notes.length > 2000) return new Response('Send { notes: [...] }.', { status: 400 });
      let sent = 0;
      for (const n of notes as { userIds?: unknown; title?: unknown; body?: unknown; path?: unknown }[]) {
        const userIds = Array.isArray(n?.userIds) ? n.userIds.map(String) : [];
        const title = String(n?.title ?? '').slice(0, 120);
        const text = String(n?.body ?? '').slice(0, 300);
        const where = typeof n?.path === 'string' && n.path.startsWith('/') ? n.path.slice(0, 200) : undefined;
        if (userIds.length && title && text) sent += await notifyLeague(userIds, { title, body: text, path: where });
      }
      return Response.json({ sent, on: Boolean(leaguePush) });
    } catch (error) {
      log.error('league push failed', error);
      return new Response('Push failed.', { status: 500 });
    }
  }
  if (req.method === 'POST' && path === 'shop/cron') {
    const auth = req.headers.get('Authorization') ?? '';
    if (!SERVICE_ROLE_KEY || auth !== 'Bearer ' + SERVICE_ROLE_KEY) return new Response('Not allowed.', { status: 401 });
    try { return Response.json(await runCron(shop, new Date(), log)); }
    catch (error) { log.error('hourly run failed', error); return new Response('Hourly run failed.', { status: 500 }); }
  }
  // Stripe signs the exact bytes it sends, so this route reads the raw body itself.
  if (req.method === 'POST' && path === 'shop/stripe-webhook') {
    try {
      const res = await stripeWebhook(shop, await req.text(), req.headers.get('Stripe-Signature'), new Date(), log);
      return new Response(typeof res.body === 'string' ? res.body : JSON.stringify(res.body ?? null), { status: res.status, headers: { 'Content-Type': typeof res.body === 'string' ? 'text/plain' : 'application/json' } });
    } catch (error) {
      log.error('stripe webhook failed', error);
      return new Response('Webhook error.', { status: 500 });
    }
  }

  let body: unknown = null;
  if (req.method === 'POST' || req.method === 'DELETE') {
    const text = await req.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return new Response('Invalid JSON payload.', { status: 400, headers: corsHeaders });
      }
    }
  }

  // Chat bar questions it couldn't answer, saved so new rules can be written for them. No account
  // details are kept, only the question.
  if (path === 'ask/miss' && req.method === 'POST') {
    const question = String((body as Record<string, unknown> | null)?.question ?? '').trim().slice(0, 300);
    const missKey = question ? await rateKey('ask-miss', req) : '';
    if (question && await rateHits(missKey, 86_400) < ASK_MISSES_PER_DAY) {
      await rateHit(missKey).catch(() => {});
      const { error } = await db.from('ask_misses').insert({ question });
      if (error) log.warn('Could not save a missed chat question.', error);
    }
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Vegas lines, weather, headlines and the trade deadline for the chat bar. Public data only.
  if (path === 'ask/gameday' && req.method === 'GET') {
    const week = Math.trunc(Number(url.searchParams.get('week')));
    const leagueId = url.searchParams.get('leagueId') ?? '';
    if (!(week >= 1 && week <= 18)) return new Response('Pick a week from 1 to 18.', { status: 400, headers: corsHeaders });
    const data = await gameDay(fetchJson, week, /^[A-Za-z0-9]{1,32}$/.test(leagueId) ? leagueId : null);
    return new Response(JSON.stringify(data), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  if (path === 'league/push-token' && (req.method === 'POST' || req.method === 'DELETE')) {
    const user = await getSignedInUser(req);
    if (!user) return new Response('Sign in first.', { status: 401, headers: corsHeaders });
    const b = (body ?? {}) as Record<string, unknown>;
    const token = String(b.token ?? '');
    if (!/^[0-9a-f]{32,200}$/i.test(token)) return new Response('That phone token is not valid.', { status: 400, headers: corsHeaders });
    // Which iPhone app the phone token is for (Fantasy Playoff Showdown sends 'playoffs').
    const app = b.app === 'playoffs' ? 'playoffs' : 'league';
    const { error } = req.method === 'DELETE'
      ? await db.from('league_push_tokens').delete().eq('token', token).eq('user_id', user.id)
      : await db.from('league_push_tokens').upsert({ token, user_id: user.id, sandbox: b.sandbox === true, app, updated_at: new Date().toISOString() });
    if (error) {
      log.warn('Saving a Hood League phone token failed.', error);
      return new Response('Could not save alerts right now.', { status: 500, headers: corsHeaders });
    }
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const user = await getSignedInUser(req);
    const busy = checkApi(limiter, ip, user?.id ?? null, req.method, path);
    if (busy) return tooMany(busy, corsHeaders);
    // Chat messages and reports also count in the database, so the limit holds across every running copy.
    const rule = user ? dbRule(req.method, path) : null;
    if (rule) {
      const { data: allowed, error } = await db.rpc('api_rate_take', { p_key: await userRateKey('db-' + rule.kind, user!.id), p_seconds: rule.seconds, p_max: rule.max });
      if (!error && allowed === false) return tooMany({ retryAfter: rule.seconds, message: rule.message }, corsHeaders);
    }
    const ctx: Ctx = {
      leagues,
      profiles,
      history,
      snapshots,
      games,
      broadcaster,
      log,
      now: () => new Date(),
      newId: () => crypto.randomUUID(),
      playerPool: getInitialPlayerPool,
      fetchJson,
      userId: user?.id ?? null,
      sessionId: user?.sessionId ?? (sentToken(req) ? tokenSessionId((req.headers.get('Authorization') ?? '').slice(7)) : null),
      userAgent: (req.headers.get('User-Agent') ?? '').slice(0, 300),
      signInRejected: !user && sentToken(req),
      displayName: user?.displayName ?? null,
      userEmail: user?.email ?? null,
      userCreatedAt: user?.createdAt ?? null,
      userProvider: user?.provider ?? null,
      deviceId: /^[0-9A-Fa-f-]{36}$/.test(req.headers.get('X-Curbsy-Device') ?? '') ? req.headers.get('X-Curbsy-Device')!.toLowerCase() : null,
      deviceToken: /^[A-Za-z0-9+/=]{20,6000}$/.test(req.headers.get('X-Curbsy-DC') ?? '') ? req.headers.get('X-Curbsy-DC') : null,
      termsReady: req.headers.get('X-Curbsy-Terms') === '2',
      notify: async (userIds, note) => { await notifyLeague(userIds, note); },
      chatHistory,
      chatSign,
    };

    const parts = path.split('/').filter(Boolean).map((p) => decodeURIComponent(p));
    // Playoff league codes can be looked up before sign-in, so wrong guesses are limited per network.
    const codeLookup = req.method === 'GET' && parts[0] === 'playoff' && parts[1] === 'code';
    const codeKey = codeLookup ? await rateKey('playoff-code', req) : '';
    if (codeLookup && await rateHits(codeKey, 3600) >= PLAYOFF_CODE_MISSES_PER_HOUR) {
      return new Response('Too many league codes tried. Wait an hour and try again.', { status: 429, headers: corsHeaders });
    }
    // Joining a Hood League by name + password: wrong passwords are limited per person and per network.
    const lowerPath = path.toLowerCase();
    const passwordJoin = req.method === 'POST' && lowerPath === 'joinleague' && !!ctx.userId
      && !String((body as Record<string, unknown> | null)?.leagueId ?? '').trim();
    const pwKeys = passwordJoin ? [await rateKey('league-pw', req), await userRateKey('league-pw', ctx.userId!)] : [];
    for (const k of pwKeys) {
      if (await rateHits(k, 3600) >= LEAGUE_PASSWORD_MISSES_PER_HOUR) {
        return new Response('Too many wrong league passwords. Wait an hour and try again.', { status: 429, headers: corsHeaders });
      }
    }
    // New leagues per person per day (Hood League, offline draft copies, playoff leagues).
    const creating = req.method === 'POST' && !!ctx.userId
      && (lowerPath === 'createleague' || lowerPath === 'offline-create' || (parts.length === 1 && parts[0] === 'playoff'));
    const createKey = creating ? await userRateKey('new-league', ctx.userId!) : '';
    if (creating && await rateHits(createKey, 86_400) >= NEW_LEAGUES_PER_DAY) {
      return new Response("That's a lot of new leagues for one day. Try again tomorrow.", { status: 429, headers: corsHeaders });
    }
    // Older app builds delete the whole account at junk/account (Curbsy, Hood League, Weltzcraft Games, Showdown)
    // and stork/account (Stork View); both now clear every app's data first, like me/account.
    const oldDelete = req.method === 'DELETE' && parts.length === 2 && (parts[0] === 'junk' || parts[0] === 'stork') && parts[1] === 'account';
    const result = (await appDataRoute(ctx.userId, appData(ctx), req.method, oldDelete ? ['me', 'account'] : parts))
      ?? (await storkRoute(ctx.userId, req.method, parts, body))
      ?? (await totetrackProRoute(ctx.userId, totetrackPro, req.method, parts, body))
      ?? (await shopRoute(ctx, shop, req.method, parts, body))
      ?? (await dndRoute(ctx, dnd, req.method, parts, body))
      ?? (await feedbackRoute(ctx, feedback, req.method, parts, body))
      ?? (await playoffRoute(ctx, playoff, req.method, parts, body))
      ?? (await cardsRoute(ctx, cardGames, req.method, parts, body, url.searchParams))
      ?? (await junkRoute(ctx, junk, req.method, parts, body, url.searchParams))
      ?? (await askRoute(ctx, dnd.narrator, req.method, parts, body, askLog))
      ?? await handle(ctx, req.method, path, url.searchParams, body);
    if (codeLookup && result.status === 404) await rateHit(codeKey).catch(() => {});
    if (passwordJoin && result.status === 401) for (const k of pwKeys) await rateHit(k).catch(() => {});
    if (creating && result.status < 300) await rateHit(createKey).catch(() => {});
    const headers: Record<string, string> = { ...corsHeaders, ...(result.headers ?? {}) };

    if (result.body === undefined || result.body === null) {
      return new Response(null, { status: result.status, headers });
    }
    if (typeof result.body === 'string') {
      headers['Content-Type'] = headers['Content-Type'] ?? 'text/plain; charset=utf-8';
      return new Response(result.body, { status: result.status, headers });
    }
    headers['Content-Type'] = 'application/json';
    return new Response(JSON.stringify(result.body), { status: result.status, headers });
  } catch (error) {
    if (path.startsWith('shop/') && error && typeof error === 'object' && 'code' in error && error.code === 'P0001' && 'message' in error && /^All \d+ (?:owner|staff) seats are occupied or reserved\.$/.test(String(error.message))) {
      return new Response(String(error.message),{status:409,headers:corsHeaders});
    }
    log.error(`Unhandled error for ${req.method} ${path}`, error);
    return new Response('Something went wrong. Please try again.', { status: 500, headers: corsHeaders });
  }
}

Deno.serve(async (req) => withCors(req, await handleRequest(req)));
