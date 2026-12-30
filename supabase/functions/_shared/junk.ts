// Curbsy (internally "Junk App") API (/api/junk/*): free stuff people are giving away, found by distance and search.
// Anyone can browse; posting, messaging, reporting and blocking need a sign-in.
//
// Photos go to the public `junk-photos` Storage bucket under <user id>/<random>.jpg. When the first photo
// of a listing is uploaded, Gemini (the free GEMINI_API_KEY the other apps use) names the item, picks a
// category, writes a short description and search tags, and refuses photos that can't be posted.
// Locations are rounded to about 100 m before they are saved, and only distances are shown to others.
// Privacy and trust: people show up by a first name or nickname only. During "I'm on my way" nobody sees
// where the other person is: the poster gets a status and a rough arrival time. After a pickup both sides
// can leave 1 to 5 stars, and member cards show the rating, completed pickups and a verified badge.

import type { Ctx, Res } from './handlers.ts';
import {
  ASK_CHOICES, CLAIMS_PER_DAY, HOLD_MAX_MIN, MAX_CLAIM_KM, answerAsk, askMoreTime, OPEN_CLAIM, RECLAIM_COOLDOWN_MIN, claimOut, etaMinutes, holdClaim, judgeClaim, newClaim, pingClaim, roughEta,
  type ClaimStore, type JunkClaim,
} from './junkClaims.ts';
import { EARLY_MINUTES, alertSavedSearches, isEarly, junkPlusRoute, maxKmFor, plusUntil, type PlusDeps, type PlusStore } from './junkPlus.ts';
import { alertPerson, alertText, chatPath } from './junkAlerts.ts';
import { isOutside, rainPass, wetOut, type JunkRain, type RainDeps } from './junkRain.ts';
import { CHAT_RULES, LABEL_MIN_CONFIDENCE, LABEL_RULES, SAFETY_RULES, checkText, hasContactDetails, personalDetails } from './junkSafety.ts';
import { type PhoneVerifier, phoneHash, phoneTail, usPhone } from './junkPhone.ts';
import type { DeviceChecker } from './junkDeviceCheck.ts';
import { editBlock, keepOriginal, UNSENT_TEXT, unsendBlock } from './chatEdits.ts';
import { jpegSize } from './jpegSize.ts';

export const JUNK_CATEGORIES = [
  'furniture', 'appliances', 'electronics', 'home', 'kids', 'clothing', 'books', 'sports', 'tools', 'garden',
  'building', 'toys', 'other',
] as const;
export type JunkCategory = typeof JUNK_CATEGORIES[number];
export const JUNK_CONDITIONS = ['like_new', 'good', 'fair', 'needs_work', 'for_parts'] as const;
export type JunkCondition = typeof JUNK_CONDITIONS[number];
export const JUNK_HANDOFFS = ['porch', 'meet'] as const;
export type JunkHandoff = typeof JUNK_HANDOFFS[number];
export const JUNK_STATUSES = ['available', 'pending', 'gone'] as const;
export type JunkStatus = typeof JUNK_STATUSES[number] | 'hidden';

export interface JunkItem {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  category: JunkCategory;
  tags: string[];
  condition: JunkCondition;
  /** Where and when to pick it up ("on the curb, any time"). */
  pickup: string;
  /** Storage paths in the junk-photos bucket. */
  photos: string[];
  lat: number;
  lng: number;
  status: JunkStatus;
  aiDetected: boolean;
  /** First come, first served: "I'm on my way" doesn't hold it, several people can head over at once. */
  firstCome: boolean;
  /** Private pickup details (street address, which door): only the poster, whoever is on the way, and people the
   *  poster has written back to see it. */
  spot?: string;
  /** "porch": left out for no-contact pickup (the default); "meet": handed over in person. */
  handoff?: JunkHandoff;
  /** Sitting outside (gets rain alerts, junkRain.ts). Null: posted from an app that didn't ask. */
  outside?: boolean | null;
  /** When the poster said "It's covered now" about something outside. Null: not covered. */
  coveredAt?: string | null;
  /** The exact pickup pin (curb, end of the driveway, or a public meeting spot), never rounded. Only the poster and
   *  whoever may see the spot get it, as directions: the app never writes out a street address. */
  pinLat?: number | null;
  pinLng?: number | null;
  /** "Meet somewhere public": the public place the poster picked (a park, store or library lot). Implies handoff "meet". */
  placeName?: string;
  /** A multi-item post: the separate things in it (empty for a single item). */
  pieces: JunkPiece[];
  reports: number;
  /** Lower-case title, description, category and tags, for search. */
  searchText: string;
  createdAt: string;
  updatedAt: string;
}

export interface JunkPiece {
  id: string;
  title: string;
  category: JunkCategory;
  /** Taken already (picked up, or the poster marked it). */
  gone: boolean;
  /** Which photo shows it, and where in it (0 to 1, from the top left), when the phone spotted it. */
  photo: number;
  box: { x: number; y: number; w: number; h: number } | null;
}

export interface JunkMessage {
  id: string;
  itemId: string;
  fromId: string;
  toId: string;
  fromName: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  /** Last edit by the sender (within 15 minutes of sending). */
  editedAt?: string | null;
  /** Unsent by the sender (within 2 minutes); body is then "Message unsent". */
  unsentAt?: string | null;
}

export interface JunkSearch {
  lat: number;
  lng: number;
  km: number;
  /** Lower-case words that must all appear in the item's search text. */
  words: string[];
  category: JunkCategory | null;
  sort: 'near' | 'new';
  limit: number;
  /** Items posted or changed after this time only (keeps the feed fresh). */
  since: string;
}

export interface JunkStore extends ClaimStore, PlusStore {
  getItem(id: string): Promise<JunkItem | null>;
  putItem(item: JunkItem): Promise<void>;
  deleteItem(id: string): Promise<void>;
  /** Available and pending items within `km`, each with its distance. */
  search(q: JunkSearch): Promise<(JunkItem & { km: number })[]>;
  byOwner(ownerId: string): Promise<JunkItem[]>;
  countItemsSince(ownerId: string, since: string): Promise<number>;
  addReport(r: { id: string; itemId: string; reporterId: string; reason: string; createdAt: string }): Promise<boolean>;
  /** Everyone who reported this listing. */
  reportersOf(itemId: string): Promise<string[]>;
  countReportsSince(reporterId: string, since: string): Promise<number>;
  block(userId: string, blockedId: string, at: string): Promise<void>;
  blocked(userId: string): Promise<string[]>;
  addMessage(m: JunkMessage): Promise<void>;
  /** Saves a sent message's new body, editedAt and unsentAt (edit and unsend). */
  updateMessage(m: JunkMessage): Promise<void>;
  /** Every message to or from the user, newest first. */
  messagesFor(userId: string, limit: number): Promise<JunkMessage[]>;
  markRead(userId: string, itemId: string, otherId: string, at: string): Promise<void>;
  countUploadsSince(userId: string, since: string): Promise<number>;
  logUpload(userId: string, path: string, at: string): Promise<void>;
  /** The person's most recent claim (open or ended), or null. */
  latestClaimForUser(userId: string): Promise<JunkClaim | null>;
  /** Removes the user's items, messages, reports, blocks, claims and upload log; returns their photo paths. */
  deleteUserData(userId: string): Promise<string[]>;
  /** When the person agreed to the Terms and whether they're banned (null: never seen). */
  member(userId: string): Promise<JunkMember | null>;
  acceptTerms(userId: string, at: string, version: number): Promise<void>;
  /** The name the person picked to show on Curbsy ('' goes back to their sign-in first name). */
  setName(userId: string, name: string): Promise<void>;
  /** Saves when the account was made and how they sign in, for the member card others see. */
  touchMember(userId: string, joinedAt: string | null, provider: string | null): Promise<void>;
  /** Notes that this account used this phone; returns whether the phone is banned and how many accounts used it lately. */
  seeDevice(userId: string, deviceId: string, at: string, since: string): Promise<{ banned: boolean; accounts: number }>;
  /** This person's finished pickups ("Got it" at the spot), as giver or taker, newest first. */
  finishedPickups(userId: string): Promise<JunkClaim[]>;
  /** Saves stars for one finished pickup; false when this person already rated (or skipped) it. */
  addReview(r: JunkReview): Promise<boolean>;
  /** The pickups (claim ids) this person already rated or skipped. */
  reviewedClaims(reviewerId: string): Promise<string[]>;
  /** What this person gave each pickup they answered (0 = skipped). */
  reviewsBy(reviewerId: string): Promise<{ claimId: string; stars: number }[]>;
  /** Turns a skipped pickup into a star rating; false when it wasn't a skip (rated already, or never answered). */
  rateSkipped(claimId: string, reviewerId: string, stars: number, at: string): Promise<boolean>;
  /** Star ratings others left about this person (skips not counted), newest first. */
  reviewsAbout(subjectId: string): Promise<{ reviewerId: string; stars: number }[]>;
  /** The phones (X-Curbsy-Device ids) this account has used. */
  devicesOf(userId: string): Promise<string[]>;
  addFeedback(f: { id: string; userId: string; userName: string; body: string; createdAt: string; kind?: 'contact' | 'appeal' | 'person'; itemId?: string | null; aboutId?: string | null }): Promise<void>;
  countFeedbackSince(userId: string, since: string): Promise<number>;
  /** Learning loop: a fix to the name or category the phone guessed (see addLabelFix in the handler). */
  addLabelFix(f: JunkLabelFix): Promise<void>;
  countLabelFixesSince(userId: string, since: string): Promise<number>;
  /** "Contact Curbsy" messages the person sent, newest first, with any reply from Curbsy. */
  myFeedback(userId: string): Promise<JunkFeedbackOut[]>;
  /** "Looking for" posts. */
  addWant(w: JunkWant): Promise<void>;
  getWant(id: string): Promise<JunkWant | null>;
  /** Open wants within `km` of a spot, newest first. */
  wantsNear(lat: number, lng: number, km: number, limit: number): Promise<(JunkWant & { km: number })[]>;
  closeWant(id: string, at: string): Promise<void>;
  countWantsSince(ownerId: string, since: string): Promise<number>;
  /** Your open wants from the last `since` on, newest first. */
  openWantsOf(ownerId: string, since: string): Promise<JunkWant[]>;
  /** Phone check (junkPhone.ts): codes texted since a time, by this account or to this number (hash). */
  countPhoneSendsSince(q: { userId?: string; phoneHash?: string }, since: string): Promise<number>;
  logPhoneSend(userId: string, phoneHash: string, at: string): Promise<void>;
  /** Other accounts that already confirmed this number (hash), and whether each is banned. */
  phoneOwners(phoneHash: string): Promise<{ userId: string; banned: boolean }[]>;
  setPhone(userId: string, phoneHash: string, tail: string, at: string): Promise<void>;
  /** Gives the person the next Founder number if they don't have one and fewer than `slots` are taken (one at a time,
   *  so two posts at once can't get the same number); returns their number, or null when all are taken. */
  claimFounder(userId: string, slots: number): Promise<number | null>;
}

/** Stars one side of a finished pickup left for the other (0: they skipped it, not counted in ratings). */
export interface JunkReview {
  id: string; claimId: string; itemId: string; reviewerId: string; subjectId: string; stars: number; createdAt: string;
}

export interface JunkFeedbackOut { id: string; body: string; kind: string; createdAt: string; reply: string | null; repliedAt: string | null }

/** A "Looking for" post: a neighbor asking for something. Neighbors with one tap "I have one" and post it. */
export interface JunkWant {
  id: string; ownerId: string; ownerName: string; title: string; note: string; category: JunkCategory;
  lat: number; lng: number; status: 'open' | 'closed'; createdAt: string;
}

export interface JunkLabelFix {
  id: string;
  userId: string;
  app: 'curbsy' | 'totetrack';
  guessLabel: string;
  guessTitle: string;
  guessSource: string;
  guessConfidence: number | null;
  finalTitle: string;
  finalCategory: string;
  /** Base64 JPEG of just the item, only when the person opted in. */
  crop: string | null;
  createdAt: string;
}

export interface JunkMember {
  termsAt: string | null; bannedAt: string | null; joinedAt?: string | null; provider?: string | null;
  /** Which Terms they agreed to (TERMS_VERSION when they tapped I agree; 1 before versions were kept). */
  termsVersion?: number;
  /** Confirmed rule breaks (the daily review's hide_item). The second one bans the account. */
  strikes?: number; banReason?: string;
  /** The name they picked to show on Curbsy (empty: their sign-in first name). */
  name?: string;
  /** When they confirmed a phone number by text code (see junkPhone.ts); only a salted hash of the number is kept. */
  phoneAt?: string | null; phoneHash?: string | null; phoneTail?: string;
  /** Founder #1 to #FOUNDER_SLOTS: set by the server when their first listing goes up (null: not a founder). */
  founderNo?: number | null;
}

export interface JunkPhotos {
  put(path: string, jpeg: Uint8Array): Promise<void>;
  remove(paths: string[]): Promise<void>;
  url(path: string): string;
}

export interface JunkDetection {
  allowed: boolean;
  reason?: string;
  title: string;
  category: JunkCategory;
  description: string;
  tags: string[];
  condition: JunkCondition;
}

export interface JunkDetector { detect(jpegBase64: string): Promise<JunkDetection> }

/** Our own free nudity/sexual photo filter (the photo-check function, NudeNet + NSFWJS; see photoVerdict.ts). */
export interface JunkPhotoCheck { check(jpeg: Uint8Array): Promise<'ok' | 'blocked'> }

export interface JunkDeps extends PlusDeps, RainDeps {
  store: JunkStore;
  photos: JunkPhotos;
  detector: JunkDetector | null;
  /** Every uploaded photo goes through it before it is saved; null skips it (tests, local runs). */
  photoCheck?: JunkPhotoCheck | null;
  /** Deletes the sign-in account itself (the user's data is removed first). */
  deleteAccount: (userId: string) => Promise<void>;
  /** Texts phone codes (Twilio Verify); null keeps the phone check switched off. */
  phone?: PhoneVerifier | null;
  /** Secret salt for phone-number hashes. */
  phonePepper?: string;
  /** Apple DeviceCheck (junkDeviceCheck.ts); null keeps it off. */
  deviceCheck?: DeviceChecker | null;
  /** Lets a phone alert finish after the answer is sent, so sending a message never waits on Apple; without it, it's awaited. */
  later?: (job: Promise<unknown>) => void;
}

type Body = Record<string, unknown>;

/** Trip messages Curbsy writes for you end like this. */
const AUTO_MESSAGE = /\(sent by Curbsy\)\s*$/i;

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 2_500_000;
/** Longest side the photo filter takes (every Curbsy build sends 1280 px). */
export const PHOTO_MAX_SIDE = 1300;
export const UPLOADS_PER_DAY = 60;
/** Photo uploads a day for new accounts (3 listings of up to 6 photos, plus a few retakes). */
export const NEW_UPLOADS_PER_DAY = 24;
/** Bump when the Terms change in a way people must agree to again (the app shows the rules sheet once more).
 *  2: pickups are at your own risk, Curbsy doesn't check people or items (2026-12-11). */
export const TERMS_VERSION = 2;
export const ITEMS_PER_DAY = 25;
export const MAX_KM = 160;
export const FRESH_DAYS = 45;
export const HIDE_AFTER_REPORTS = 3;
/** Reports one account can make in a day that count toward hiding listings (all are still saved for review). */
export const REPORTS_PER_DAY = 10;
export const MAX_PIECES = 12;
export const FEEDBACK_PER_DAY = 5;
/** Learning loop: name fixes a person can send a day, and the largest item picture kept (base64 JPEG). */
export const LABEL_FIXES_PER_DAY = 150;
export const MAX_CROP_CHARS = 80_000;
/** Accounts younger than this get tighter daily limits (bots and throwaway accounts are usually brand new). */
export const NEW_ACCOUNT_HOURS = 48;
/** "1 hour", "2 hours", "1.5 hours", "45 min": for "Ask for more time" messages. */
export const hoursLabel = (min: number) =>
  min < 60 ? `${min} min` : min === 60 ? '1 hour' : `${Math.round(min / 30) / 2} hours`;
export const NEW_ITEMS_PER_DAY = 3;
export const NEW_CLAIMS_PER_DAY = 3;
export const NEW_CHATS_PER_DAY = 5;
export const CHATS_PER_DAY = 40;
/** A phone that several accounts post or message from is treated like a brand-new account (throwaway accounts). */
export const ACCOUNTS_PER_DEVICE = 3;
/** "Verified neighbor": finished pickups (checked at the spot by location) with this many different people. */
export const VERIFIED_PICKUPS = 3;
/** Founder badge: the first people to post a listing (Tyler, 2026-12-12). Numbers are never handed out twice. */
export const FOUNDER_SLOTS = 50;
/** Giver badges: finished giveaways (pickups of your listings, with real other people, see ownerCard). The card shows
 *  the highest one reached. Names avoid "Verified" (that's the sign-in badge) and "sales" (everything's free). */
export const GIVER_LEVELS = [
  { level: 1, name: 'Giver', at: 5 },
  { level: 2, name: 'Generous Giver', at: 15 },
  { level: 3, name: 'Curb Hero', at: 40 },
  { level: 4, name: 'Curbsy Super Giver', at: 100 },
] as const;
/** Badge giveaways only count when the taker's trip started at least this far from the item (a second account
 *  sitting at the giver's house can't "pick up"), and each person counts at most BADGE_PER_PERSON times. */
export const BADGE_MIN_TRIP_KM = 0.5;
export const BADGE_PER_PERSON = 3;
export const giverLevel = (given: number) => GIVER_LEVELS.filter((g) => given >= g.at).length;
/** A member card says "New member" for this long. */
export const NEW_MEMBER_DAYS = 14;
/** How long after a pickup each side can rate the other. */
export const REVIEW_DAYS = 14;
/** Sign-ins that earn the "✓ Verified" badge without a phone code. Apple IDs need a phone number and two-factor;
 *  a Gmail is easy to make, so Google sign-ins need the phone check (Tyler, 2026-12-02). */
const VERIFIED_PROVIDERS = ['apple'];
/** Phone codes: texts a day per account, per number, and for all of Curbsy (each text costs money). */
const PHONE_SENDS_PER_DAY = 3;
const PHONE_SENDS_PER_NUMBER = 3;
const PHONE_SENDS_ALL_PER_DAY = 40;

// "Looking for" posts: how far they reach and how many a person can post a day.
const WANT_KM = 16;
const WANTS_PER_DAY = 5;
/** Open "Looking for" requests at once: 2 free, 5 with Plus. Requests close on their own after WANT_DAYS. */
export const FREE_OPEN_WANTS = 2;
export const PLUS_OPEN_WANTS = 5;
export const WANT_DAYS = 30;
const ok = (body?: unknown): Res => ({ status: 200, body });
const bad = (message: string): Res => ({ status: 400, body: message });
const needSignIn: Res = { status: 401, body: 'Sign in first.' };
const notFound: Res = { status: 404, body: 'That item is gone.' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const longStr = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN);
const isLat = (n: number) => Number.isFinite(n) && n >= -90 && n <= 90;
const isLng = (n: number) => Number.isFinite(n) && n >= -180 && n <= 180;
/** About 110 m: close enough to judge the drive, not enough to find someone's door. */
const fuzz = (n: number) => Math.round(n * 1000) / 1000;
/** Agreed to the current Terms (an older agreement asks again once). */
const agreedNow = (m: JunkMember | null) => !!m?.termsAt && (m.termsVersion ?? 1) >= TERMS_VERSION;
const daysAgo = (now: Date, days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

/**
 * The name others see: the first name from the sign-in, never an email address (Apple sign-in often gives no
 * name, and the privacy policy promises others only see a first name or a name the person picked).
 */
/** "Dresser" reads as "dresser" mid-sentence; names and all-caps words ("IKEA desk", "TV") stay as typed. */
export const midSentence = (title: string) => (/^[A-Z][a-z]/.test(title) && !/^[A-Z][a-z]+ [A-Z]/.test(title) ? title[0].toLowerCase() + title.slice(1) : title);

export function publicName(raw: unknown): string {
  const s = str(raw, 80);
  if (!s || s.includes('@')) return '';
  return s.split(' ')[0].slice(0, 30);
}

export const asCategory = (v: unknown): JunkCategory | null => ((JUNK_CATEGORIES as readonly string[]).includes(v as string) ? v as JunkCategory : null);
export const asCondition = (v: unknown): JunkCondition => ((JUNK_CONDITIONS as readonly string[]).includes(v as string) ? v as JunkCondition : 'good');

const STOP_WORDS = new Set(['a', 'an', 'and', 'the', 'for', 'free', 'of', 'or', 'with', 'in', 'to', 'some', 'any', 'i', 'my', 'want', 'need', 'looking', 'find', 'get', 'anyone', 'got', 'have']);

/** Lower-case words from a search box, without characters that would act as wildcards. */
export function searchWords(q: unknown): string[] {
  if (typeof q !== 'string') return [];
  return [...new Set(q.toLowerCase().replace(/[^a-z0-9'\- ]+/g, ' ').split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ''))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w)))].slice(0, 6);
}

export function cleanTags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.map((t) => str(t, 30).toLowerCase()).filter(Boolean))].slice(0, 12);
}

export const searchTextOf = (i: Pick<JunkItem, 'title' | 'description' | 'category' | 'tags'> & { pieces?: JunkPiece[] }) =>
  [i.title, i.description, i.category, ...i.tags, ...(i.pieces ?? []).filter((p) => !p.gone).flatMap((p) => [p.title, p.category])]
    .join(' ').toLowerCase();

/** Pieces of a multi-item post that someone's open claim is for (a claim with no pieces is for all of them). */
export const heldPieces = (i: JunkItem, claims: JunkClaim[]) =>
  new Set(claims.flatMap((c) => (c.pieceIds?.length ? c.pieceIds : (i.pieces ?? []).map((p) => p.id))));

const unit = (v: unknown) => { const n = num(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : NaN; };

/** Reads the pieces of a multi-item post, keeping the ids (and taken flags) the listing already had. */
function readPieces(v: unknown, prev: JunkPiece[]): JunkPiece[] | { error: string } {
  if (v == null) return [];
  if (!Array.isArray(v)) return { error: 'Bad item list.' };
  if (v.length > MAX_PIECES) return { error: `Up to ${MAX_PIECES} things in one post.` };
  const used = new Set(prev.map((p) => p.id));
  let next = prev.reduce((m, p) => Math.max(m, Number(p.id.replace(/^p/, '')) || 0), 0);
  const out: JunkPiece[] = [];
  for (const raw of v) {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Body;
    const title = str(r.title, 60);
    if (title.length < 2) continue;
    const old = typeof r.id === 'string' ? prev.find((p) => p.id === r.id) : undefined;
    const box = r.box && typeof r.box === 'object' ? r.box as Body : null;
    const b = box ? { x: unit(box.x), y: unit(box.y), w: unit(box.w), h: unit(box.h) } : null;
    let id = old?.id;
    if (!id) { do { id = `p${++next}`; } while (used.has(id)); used.add(id); }
    out.push({
      id, title, category: asCategory(r.category) ?? old?.category ?? 'other',
      gone: 'gone' in r ? r.gone === true : old?.gone ?? false,
      photo: Math.max(0, Math.min(MAX_PHOTOS - 1, Math.floor(num(r.photo)) || 0)),
      box: b && Object.values(b).every(Number.isFinite) && b.w > 0 && b.h > 0 ? b : old?.box ?? null,
    });
  }
  // One thing isn't a multi-item post.
  return out.length >= 2 ? out : [];
}

/** Great-circle distance in km. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

const decodeJpeg = (v: unknown): Uint8Array | null => {
  if (typeof v !== 'string') return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(v);
  if (!m) return null;
  try {
    const bin = atob(m[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    // JPEG files start with FF D8.
    return bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8 ? bytes : null;
  } catch {
    return null;
  }
};

export interface OwnerCard {
  since: string | null; provider: string | null; given: number; isNew: boolean;
  /** "Trusted neighbor": finished pickups with VERIFIED_PICKUPS different people (the iPhone app before 1.1 shows
   *  this as "Verified neighbor"). */
  verified: boolean;
  /** The "✓ Verified" badge: signed in with Apple, or confirmed a phone number by text code. */
  accountVerified: boolean;
  /** Confirmed a phone number by text code. */
  phoneVerified: boolean;
  /** Finished pickups as giver or taker, with real other people only (see ownerCard). */
  pickups: number;
  /** Average stars from other people (one decimal), null until someone rates them. */
  rating: number | null;
  ratings: number;
  /** Founder number (first FOUNDER_SLOTS posters), null if not one or banned. */
  founderNo: number | null;
  /** Curbsy Plus right now (paid or comp): the "+" badge. */
  plus: boolean;
  /** Giveaways that count toward giver badges (BADGE_MIN_TRIP_KM, BADGE_PER_PERSON). */
  badgeGiven: number;
  /** Highest giver badge reached (0: none yet, 1 Giver ... 4 Curbsy Super Giver, see GIVER_LEVELS), from `badgeGiven`. */
  giverLevel: number;
}

const itemOut = (
  deps: JunkDeps, i: JunkItem, me: string | null, km?: number, claims: JunkClaim[] = [],
  extra: { spotOk?: boolean; owner?: OwnerCard; cards?: Map<string, OwnerCard>; now?: Date; rain?: JunkRain } = {},
) => ({
  id: i.id,
  title: i.title,
  description: i.description,
  category: i.category,
  tags: i.tags,
  condition: i.condition,
  pickup: i.pickup,
  photos: i.photos.map((p) => deps.photos.url(p)),
  status: i.status,
  aiDetected: i.aiDetected,
  ownerId: i.ownerId,
  ownerName: i.ownerName,
  mine: me !== null && me === i.ownerId,
  createdAt: i.createdAt,
  updatedAt: i.updatedAt,
  ...(km === undefined ? {} : { km: Math.round(km * 10) / 10 }),
  // Only the owner gets the saved spot back (to edit it); everyone else just sees the distance.
  ...(me !== null && me === i.ownerId ? { lat: i.lat, lng: i.lng, pin: hasPin(i) ? { lat: i.pinLat, lng: i.pinLng } : null } : {}),
  firstCome: !!i.firstCome,
  handoff: i.handoff === 'meet' ? 'meet' : 'porch',
  publicSpot: !!i.placeName,
  // "It's outside, not covered" on the form, so false once it's covered.
  outside: isOutside(i) && !i.coveredAt,
  // Rain or snow due where it's sitting: { at, clock: "6 PM", kind } or null. Null once it's covered (older apps would
  // keep warning about it), when it moves to `covered`.
  wet: i.coveredAt ? null : wetOut(i, extra.rain, extra.now ?? new Date()),
  covered: i.coveredAt && isOutside(i) ? { at: i.coveredAt, wet: wetOut(i, extra.rain, extra.now ?? new Date()) } : null,
  // The private spot for the poster, whoever is on the way (only while their trip is open), and people the poster
  // wrote to (only while it's still up). lat/lng is the exact pin when there is one, for the Directions button;
  // before that nobody gets a point, only the distance.
  ...((me !== null && me === i.ownerId) || extra.spotOk
    ? { spot: i.spot ?? '', placeName: i.placeName ?? '', spotOk: true, ...(hasPin(i) ? { lat: i.pinLat, lng: i.pinLng, pinned: true } : { lat: i.lat, lng: i.lng, pinned: false }) }
    : { spotOk: false, hasSpot: !!i.spot || hasPin(i) }),
  ...(extra.owner ? { owner: extra.owner } : {}),
  // A multi-item post: each thing, whether it's taken, and whether someone is on the way for it.
  pieces: (() => {
    const held = heldPieces(i, claims);
    const mineIds = new Set(claims.filter((c) => c.claimerId === me).flatMap((c) => (c.pieceIds?.length ? c.pieceIds : (i.pieces ?? []).map((p) => p.id))));
    return (i.pieces ?? []).map((p) => ({ ...p, held: !p.gone && held.has(p.id), mine: mineIds.has(p.id) }));
  })(),
  // People who tapped "I'm on my way" (only open claims are passed in). On a normal listing the one claim
  // holds it; on a first come, first served listing `claim` is only your own trip.
  claim: (() => {
    const shared = i.firstCome || (i.pieces ?? []).length > 0;
    const c = shared ? claims.find((x) => x.claimerId === me) : claims[0];
    return c ? withCard(claimOut(c, me, extra.now), c, me, extra.cards) : null;
  })(),
  onTheWay: claims.length,
  ...(me !== null && me === i.ownerId ? { claimers: claims.map((c) => withCard(claimOut(c, me, extra.now), c, me, extra.cards)) } : {}),
});

/** The poster sees the member card (stars, pickups, badges) of whoever is on the way. */
const withCard = <T extends object>(out: T, c: JunkClaim, me: string | null, cards?: Map<string, OwnerCard>) =>
  (me === c.ownerId && cards?.get(c.claimerId) ? { ...out, card: cards.get(c.claimerId) } : out);

/** "Chair and lamp", "Chair, lamp and 3 more". */
export function bundleTitle(pieces: Pick<JunkPiece, 'title'>[]): string {
  const names = pieces.map((p, n) => (n ? p.title.charAt(0).toLowerCase() + p.title.slice(1) : p.title));
  if (names.length <= 2) return names.join(' and ');
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`.slice(0, 80);
}

const hasPin = (i: Pick<JunkItem, 'pinLat' | 'pinLng'>) => typeof i.pinLat === 'number' && typeof i.pinLng === 'number';
/** A pin farther than this from where the poster is now is a mistake (or a made-up spot). */
const PIN_MAX_KM = 40;

const readSpot = (body: Body): { lat: number; lng: number } | null => {
  const lat = num(body.lat), lng = num(body.lng);
  return isLat(lat) && isLng(lng) ? { lat, lng } : null;
};

/** Reads and checks the editable fields of a listing. */
function readFields(body: Body, userId: string, prev: JunkItem | null): { fields: Partial<JunkItem> } | { error: string } {
  const fields: Partial<JunkItem> = {};
  if (!prev || 'pieces' in body) {
    const pieces = readPieces(body.pieces, prev?.pieces ?? []);
    if ('error' in pieces) return pieces;
    fields.pieces = pieces;
    // A post of several things can go without its own name: "Chair, lamp and 2 more".
    if (pieces.length && !str(body.title, 80) && !prev) body = { ...body, title: bundleTitle(pieces) };
    if (pieces.length && !asCategory(body.category) && !prev) body = { ...body, category: pieces[0].category };
  }
  if (!prev || 'title' in body) {
    const title = str(body.title, 80);
    if (title.length < 2) return { error: 'Give it a name (like "Wood dresser").' };
    fields.title = title;
  }
  if (!prev || 'description' in body) fields.description = longStr(body.description, 1000);
  if (!prev || 'category' in body) fields.category = asCategory(body.category) ?? 'other';
  if (!prev || 'condition' in body) fields.condition = asCondition(body.condition);
  if (!prev || 'tags' in body) fields.tags = cleanTags(body.tags);
  if (!prev || 'pickup' in body) fields.pickup = longStr(body.pickup, 300);
  if (!prev || 'aiDetected' in body) fields.aiDetected = body.aiDetected === true;
  if (!prev || 'firstCome' in body) fields.firstCome = body.firstCome === true;
  if (!prev || 'spot' in body) fields.spot = longStr(body.spot, 300);
  if (!prev || 'handoff' in body) fields.handoff = body.handoff === 'meet' ? 'meet' : 'porch';
  if ('outside' in body) fields.outside = body.outside === true;
  if (!prev || 'photos' in body) {
    if (!Array.isArray(body.photos)) return { error: 'Photos missing.' };
    const photos = [...new Set(body.photos.filter((p): p is string => typeof p === 'string'))];
    if (photos.length > MAX_PHOTOS) return { error: `Up to ${MAX_PHOTOS} photos.` };
    // Only the user's own uploads (or photos the listing already had).
    const own = new RegExp(`^${userId}/[a-z0-9-]{8,64}\\.jpg$`);
    if (photos.some((p) => !own.test(p) && !prev?.photos.includes(p))) return { error: 'Bad photo.' };
    fields.photos = photos;
  }
  if (!prev || 'lat' in body || 'lng' in body) {
    const lat = num(body.lat), lng = num(body.lng);
    if (!isLat(lat) || !isLng(lng)) return { error: 'Turn on location so people nearby can find it.' };
    fields.lat = fuzz(lat);
    fields.lng = fuzz(lng);
  }
  // The exact pickup pin. The listing's own (rounded) point follows it, so distances are from the pickup spot,
  // which for "Meet somewhere public" isn't the poster's home at all.
  if ('pin' in body) {
    const pin = body.pin as Body | null;
    if (pin === null) {
      fields.pinLat = null;
      fields.pinLng = null;
    } else {
      const lat = num(pin?.lat), lng = num(pin?.lng);
      if (!isLat(lat) || !isLng(lng)) return { error: 'Drop the pickup pin again.' };
      const here = isLat(num(body.lat)) && isLng(num(body.lng)) ? { lat: num(body.lat), lng: num(body.lng) } : prev ? { lat: prev.lat, lng: prev.lng } : null;
      if (here && distanceKm(here.lat, here.lng, lat, lng) > PIN_MAX_KM) return { error: 'The pickup spot is too far from you. Pick one closer by.' };
      fields.pinLat = Math.round(lat * 1e6) / 1e6;
      fields.pinLng = Math.round(lng * 1e6) / 1e6;
      fields.lat = fuzz(lat);
      fields.lng = fuzz(lng);
    }
  }
  if (!prev || 'placeName' in body) {
    fields.placeName = str(body.placeName, 80);
    if (fields.placeName) {
      fields.handoff = 'meet';
      if (!hasPin(fields) && !(prev && !('pin' in body) && hasPin(prev))) return { error: 'Pick the public spot on the map.' };
    }
  }
  if (prev && 'handoff' in body && !('placeName' in body) && prev.placeName && fields.handoff === 'porch') fields.placeName = '';
  if (prev && 'status' in body) {
    if (!(JUNK_STATUSES as readonly string[]).includes(body.status as string)) return { error: 'Bad status.' };
    if (prev.status === 'hidden') return { error: 'This listing was hidden after reports.' };
    fields.status = body.status as JunkStatus;
  }
  const unsafe = listingProblem(fields, body);
  if (unsafe) return { error: unsafe };
  const personal = personalDetails([fields.title ?? '', fields.description ?? '', fields.pickup ?? '', ...(fields.pieces ?? []).map((p) => p.title)].join('\n'));
  if (personal) return { error: personal };
  return { fields };
}

const ALL_RULES = SAFETY_RULES.map((r) => r.key);
/** Why a listing can't be posted (see junkSafety.ts), or null. Names, tags and the phone's photo labels get every
 *  rule; longer text skips plain animal names ("my dog chewed one leg" is fine). */
export function listingProblem(fields: Partial<JunkItem>, body: Body = {}): string | null {
  const strict = [fields.title ?? '', ...(fields.tags ?? []), ...(fields.pieces ?? []).map((p) => p.title)].join(' . ');
  const loose = [fields.description ?? '', fields.pickup ?? '', fields.spot ?? ''].join(' . ');
  const labels = Array.isArray(body.labels)
    ? body.labels
      .filter((l): l is { label: string; confidence: number } => !!l && typeof (l as Body).label === 'string' && typeof (l as Body).confidence === 'number')
      .filter((l) => l.confidence >= LABEL_MIN_CONFIDENCE)
      .slice(0, 40)
      .map((l) => l.label.replace(/_/g, ' '))
      .join(' . ')
    : '';
  const hit = checkText(strict, ALL_RULES)
    || checkText(loose, ALL_RULES.filter((k) => k !== 'animal_names'))
    || (labels ? checkText(labels, LABEL_RULES) : null);
  return hit ? `${hit.reason} If we got this wrong, change the wording and try again.` : null;
}

export async function junkRoute(
  ctx: Ctx, deps: JunkDeps | null | undefined, method: string, parts: string[], data: unknown, params?: URLSearchParams,
): Promise<Res | null> {
  if (parts[0] !== 'junk') return null;
  if (!deps) return { status: 503, body: 'Curbsy is not set up here yet.' };
  // Curbsy Plus, tips, saved searches, notifications, haulers and sponsors (junkPlus.ts).
  const money = await junkPlusRoute(ctx, deps, method, parts, data, params);
  // The same cron call that sends free first alerts looks after rain alerts for stuff left outside.
  if (money && parts[1] === 'tick' && money.status === 200 && deps.rain) {
    const rain = await rainPass(ctx, deps, daysAgo(ctx.now(), FRESH_DAYS), async (id) => (await deps.store.openClaimsForItems([id])).length > 0)
      .catch((error) => { ctx.log.warn('junk: rain pass failed', error); return null; });
    return ok({ ...(money.body as object), rain });
  }
  if (money) return money;
  const { store, photos } = deps;
  const me = ctx.userId;
  const body = (data && typeof data === 'object' ? data : {}) as Body;
  const now = ctx.now();
  const nowIso = now.toISOString();
  const [, section, a, b] = parts;

  /** Listings put back up for grabs during this request (see reopenAfterTrip), so lists already read show it. */
  const reopened = new Set<string>();
  /**
   * A trip ended without a pickup (released by the trip rules, or the claimer cancelled). If the poster tapped
   * "Pending" while that person was on the way, it was for them, so the listing goes back up for grabs too,
   * unless someone else is still on the way.
   */
  const reopenAfterTrip = async (c: JunkClaim) => {
    if (c.status !== 'released' && c.status !== 'cancelled') return;
    const item = await store.getItem(c.itemId);
    if (!item || item.status !== 'pending' || item.updatedAt < c.createdAt) return;
    if ((await store.openClaimsForItems([item.id])).some((x) => x.id !== c.id && OPEN_CLAIM.includes(x.status))) return;
    await store.putItem({ ...item, status: 'available', updatedAt: nowIso });
    reopened.add(item.id);
  };
  /** Saves a claim the trip rules just judged, and puts the listing back up if that ended it. */
  const saveJudged = async (before: JunkClaim, judged: JunkClaim) => {
    if (judged === before) return;
    await store.updateClaim(judged);
    if (OPEN_CLAIM.includes(before.status) && !OPEN_CLAIM.includes(judged.status)) await reopenAfterTrip(judged);
  };
  const fresh = <T extends { id: string; status: JunkItem['status'] }>(i: T): T => (reopened.has(i.id) && i.status === 'pending' ? { ...i, status: 'available' } : i);
  /** An open claim as it stands now: ended (and saved) first when the trip rules say so. */
  const liveClaim = async (c: JunkClaim | null): Promise<JunkClaim | null> => {
    if (!c) return null;
    const judged = judgeClaim(c, now);
    await saveJudged(c, judged);
    return OPEN_CLAIM.includes(judged.status) ? judged : null;
  };
  /** Open claims on these items as they stand now, by item. */
  const liveClaimsFor = async (itemIds: string[]) => {
    const byItem = new Map<string, JunkClaim[]>();
    if (!itemIds.length) return byItem;
    for (const c of await store.openClaimsForItems(itemIds)) {
      const live = await liveClaim(c);
      if (live) byItem.set(live.itemId, [...(byItem.get(live.itemId) ?? []), live]);
    }
    for (const list of byItem.values()) list.sort((x, y) => x.createdAt.localeCompare(y.createdAt));
    return byItem;
  };
  /** What the forecast says for these listings (none when it can't be read: browsing never waits on the weather). */
  const rainOf = async (ids: string[]) => {
    const rows = deps.rain && ids.length ? await deps.rain.store.rainFor(ids).catch(() => [] as JunkRain[]) : [];
    return new Map(rows.map((r) => [r.itemId, r]));
  };
  const liveClaimsOn = async (itemId: string) => (await liveClaimsFor([itemId])).get(itemId) ?? [];
  const endClaim = async (c: JunkClaim, status: JunkClaim['status'], reason: string) => {
    const ended: JunkClaim = { ...c, status, reason, endedAt: nowIso };
    await store.updateClaim(ended);
    if (status === 'cancelled' && reason === 'You cancelled the trip.') await reopenAfterTrip(ended);
    return ended;
  };

  /** Phone alert to the other person (junkAlerts.ts). */
  const alert = async (userId: string, kind: 'message' | 'trip', note: { title: string; body: string; path: string }) => {
    const job = alertPerson(ctx, deps, userId, kind, note);
    if (deps.later) deps.later(job); else await job;
  };
  /** Saves a chat message and alerts the person it's for. */
  const sendMessage = async (m: JunkMessage, itemTitle: string) => {
    await store.addMessage(m);
    await alert(m.toId, 'message', { title: `${m.fromName} · ${itemTitle}`, body: alertText(m.body), path: chatPath(m.itemId, m.fromId) });
  };
  /** Tells the poster about someone's trip. Opens the listing, where the trip card (and "Hold it") is. */
  const alertPoster = (c: JunkClaim, title: string, body: string) => alert(c.ownerId, 'trip', { title, body, path: `/junk/item/${c.itemId}` });
  const itemTitleOf = async (itemId: string) => (await store.getItem(itemId).catch(() => null))?.title ?? 'item';

  /** Whether `me` may see the listing's private pickup spot: they're on the way, or the poster wrote to them about it. */
  const canSeeSpot = async (item: JunkItem, claims: JunkClaim[]) => {
    if (!me) return false;
    if (me === item.ownerId) return true;
    // Once it's taken (or pulled), only the poster keeps it.
    if (item.status === 'gone' || item.status === 'hidden') return false;
    if (claims.some((c) => c.claimerId === me)) return true;
    return (await store.messagesFor(me, 500)).some((m) => m.itemId === item.id && m.fromId === item.ownerId && m.toId === me);
  };
  /** What others see about a member: when they joined, how they sign in, finished pickups, stars and badges.
   *  Anti-faking (Tyler, 2026-12-02): pickups, stars and "given away" only count with a REAL other person: not banned,
   *  never used the same phone, not the same confirmed number. Trusted neighbor also needs the member to be Verified
   *  and 3+ of those people to be Verified themselves, so a ring of throwaway Gmail accounts can't vouch for each other.
   *  Stars count once per person (their latest). */
  const memberCache = new Map<string, Promise<{ m: JunkMember | null; devices: Set<string> }>>();
  const memberInfo = (id: string) => {
    if (!memberCache.has(id)) memberCache.set(id, Promise.all([store.member(id), store.devicesOf(id)]).then(([m, d]) => ({ m, devices: new Set(d) })));
    return memberCache.get(id)!;
  };
  const isVerified = (m: JunkMember | null) => !!m && !m.bannedAt && (VERIFIED_PROVIDERS.includes(m.provider ?? '') || !!m.phoneAt);
  const realPartner = async (userId: string, otherId: string) => {
    if (otherId === userId) return null;
    const [mine, theirs] = await Promise.all([memberInfo(userId), memberInfo(otherId)]);
    if (!theirs.m || theirs.m.bannedAt) return null;
    for (const d of theirs.devices) if (mine.devices.has(d)) return null;
    if (mine.m?.phoneHash && mine.m.phoneHash === theirs.m.phoneHash) return null;
    return theirs.m;
  };
  const ownerCard = async (userId: string): Promise<OwnerCard> => {
    const [{ m }, allPickups, stars, plusEnd] = await Promise.all([memberInfo(userId), store.finishedPickups(userId), store.reviewsAbout(userId), plusUntil(store, userId, now)]);
    const since = m?.joinedAt ?? null;
    const partnerOf = (c: JunkClaim) => (c.ownerId === userId ? c.claimerId : c.ownerId);
    const real = new Map<string, JunkMember>();
    for (const id of new Set(allPickups.map(partnerOf))) {
      const p = await realPartner(userId, id);
      if (p) real.set(id, p);
    }
    const pickups = allPickups.filter((c) => real.has(partnerOf(c)));
    const verifiedPartners = [...real.values()].filter(isVerified).length;
    const accountVerified = isVerified(m);
    const latest = new Map<string, number>();
    for (const r of stars) if (real.has(r.reviewerId) && !latest.has(r.reviewerId)) latest.set(r.reviewerId, r.stars);
    const counted = [...latest.values()];
    const given = pickups.filter((c) => c.ownerId === userId).length;
    // Giver badges: real giveaways where the taker actually travelled, at most BADGE_PER_PERSON per taker.
    const perTaker = new Map<string, number>();
    let badgeGiven = 0;
    for (const c of pickups) {
      if (c.ownerId !== userId || !(c.startKm >= BADGE_MIN_TRIP_KM)) continue;
      const n = perTaker.get(c.claimerId) ?? 0;
      if (n >= BADGE_PER_PERSON) continue;
      perTaker.set(c.claimerId, n + 1);
      badgeGiven += 1;
    }
    return {
      since,
      provider: m?.provider ?? null,
      given,
      isNew: !since || now.getTime() - Date.parse(since) < NEW_MEMBER_DAYS * 86_400_000,
      verified: accountVerified && verifiedPartners >= VERIFIED_PICKUPS,
      accountVerified,
      phoneVerified: !!m?.phoneAt,
      pickups: pickups.length,
      rating: counted.length ? Math.round((counted.reduce((a, n) => a + n, 0) / counted.length) * 10) / 10 : null,
      ratings: counted.length,
      founderNo: m && !m.bannedAt ? m.founderNo ?? null : null,
      plus: !!plusEnd && !m?.bannedAt,
      badgeGiven,
      giverLevel: giverLevel(badgeGiven),
    };
  };
  /** Member cards for everyone on the way to the poster's item. */
  const claimerCards = async (claims: JunkClaim[]) =>
    new Map(await Promise.all([...new Set(claims.map((c) => c.claimerId))].map(async (id) => [id, await ownerCard(id)] as const)));
  // New-account limits (fewer posts, trips and chats a day) apply to: a phone crowded with accounts; the first 48 hours
  // (a confirmed phone skips that); old GitHub sign-ins; and anyone not Verified until their first real pickup.
  // A DeviceCheck-capable request that Apple refused also counts as new (set in gate()).
  let unprovenDevice = false;
  const newAccount = async () => {
    if (crowdedDevice || unprovenDevice) return true;
    const young = !!ctx.userCreatedAt && now.getTime() - Date.parse(ctx.userCreatedAt) < NEW_ACCOUNT_HOURS * 3_600_000;
    if (!myMember?.phoneAt && (young || ctx.userProvider === 'github')) return true;
    const card = await ownerCard(me);
    return !card.accountVerified && card.pickups === 0;
  };

  // ---- Browse (no sign-in needed) ----
  // Free accounts: brand-new listings nearby they can't see yet (Plus early look), so an empty feed can say so.
  // Counts and the time the first one opens only, nothing about the listings themselves.
  if (section === 'items' && a === 'early' && !b && method === 'GET') {
    const lat = num(params?.get('lat')), lng = num(params?.get('lng'));
    if (!isLat(lat) || !isLng(lng)) return bad('Location needed.');
    if (await plusUntil(store, me, now)) return ok({ count: 0, opensAt: null });
    const km = Math.min(MAX_KM, maxKmFor(false), Math.max(0.5, num(params?.get('km')) || 16));
    const rows = await store.search({
      lat, lng, km, limit: 100,
      words: searchWords(params?.get('q')),
      category: asCategory(params?.get('category')),
      sort: 'new',
      since: new Date(now.getTime() - EARLY_MINUTES * 60_000).toISOString(),
    });
    const hidden = new Set(me ? await store.blocked(me) : []);
    const early = rows.filter((r) => !hidden.has(r.ownerId) && r.ownerId !== me && isEarly(r.createdAt, now));
    const first = early.reduce((min, r) => (r.createdAt < min ? r.createdAt : min), early[0]?.createdAt ?? '');
    return ok({ count: early.length, opensAt: first ? new Date(Date.parse(first) + EARLY_MINUTES * 60_000).toISOString() : null });
  }

  if (section === 'items' && !a && method === 'GET') {
    const lat = num(params?.get('lat')), lng = num(params?.get('lng'));
    if (!isLat(lat) || !isLng(lng)) return bad('Location needed.');
    // Up to 25 miles, or 100 with Curbsy Plus.
    const plus = !!(await plusUntil(store, me, now));
    const km = Math.min(MAX_KM, maxKmFor(plus), Math.max(0.5, num(params?.get('km')) || 16));
    const limit = Math.min(100, Math.max(1, num(params?.get('limit')) || 60));
    const rows = await store.search({
      lat, lng, km, limit: limit + 20,
      words: searchWords(params?.get('q')),
      category: asCategory(params?.get('category')),
      sort: params?.get('sort') === 'new' ? 'new' : 'near',
      since: daysAgo(now, FRESH_DAYS),
    });
    const hidden = new Set(me ? await store.blocked(me) : []);
    // Brand-new listings show to Plus members first (your own always show).
    const shown = rows.filter((r) => !hidden.has(r.ownerId) && (plus || r.ownerId === me || !isEarly(r.createdAt, now))).slice(0, limit);
    const claims = await liveClaimsFor(shown.map((r) => r.id));
    // Items someone is already driving to go after the ones still up for grabs (the order is otherwise kept).
    // First come, first served listings stay where they are.
    const rain = await rainOf(shown.map((r) => r.id));
    const out = shown.map(fresh).map((r) => ({ ...itemOut(deps, r, me, r.km, claims.get(r.id), { now, rain: rain.get(r.id) }), ...(plus && r.ownerId !== me && isEarly(r.createdAt, now) ? { early: true } : {}) }));
    const held = (o: typeof out[number]) => !o.firstCome && o.onTheWay > 0 && o.pieces.every((p) => p.gone || p.held);
    return ok([...out.filter((o) => !held(o)), ...out.filter(held)]);
  }

  if (section === 'items' && a && !b && method === 'GET') {
    if (!UUID.test(a)) return notFound;
    const item = await store.getItem(a);
    if (!item || (item.status === 'hidden' && item.ownerId !== me)) return notFound;
    const lat = num(params?.get('lat')), lng = num(params?.get('lng'));
    const km = isLat(lat) && isLng(lng) ? distanceKm(lat, lng, item.lat, item.lng) : undefined;
    const claims = await liveClaimsOn(item.id);
    if (reopened.has(item.id)) item.status = 'available';
    return ok(itemOut(deps, item, me, km, claims, {
      now, rain: (await rainOf([item.id])).get(item.id),
      spotOk: await canSeeSpot(item, claims), owner: await ownerCard(item.ownerId),
      ...(me && me === item.ownerId && claims.length ? { cards: await claimerCards(claims) } : {}),
    }));
  }

  if (section === 'categories' && method === 'GET') return ok({ categories: JUNK_CATEGORIES, conditions: JUNK_CONDITIONS });

  // A shared listing's public web page (weltzcraft.com/curbsy/?item=...): what it is and its photos, never who
  // posted it or where it is. Works signed out.
  if (section === 'public' && a && !b && method === 'GET') {
    if (!UUID.test(a)) return notFound;
    const item = await store.getItem(a);
    if (!item || item.status === 'hidden') return notFound;
    return ok({
      id: item.id, title: item.title, category: item.category, condition: item.condition,
      description: item.description.slice(0, 300), photos: item.photos.slice(0, 4).map((p) => photos.url(p)),
      status: item.status, handoff: item.handoff ?? 'porch', firstCome: item.firstCome, pieces: item.pieces.length, postedAt: item.createdAt,
    });
  }

  // "Looking for" posts near a spot (browsing needs no sign-in). Only a rough distance, never the spot itself.
  if (section === 'wants' && !a && method === 'GET') {
    const lat = num(params?.get('lat')), lng = num(params?.get('lng'));
    if (!isLat(lat) || !isLng(lng)) return bad('Location needed.');
    const hidden = new Set(me ? await store.blocked(me) : []);
    const list = (await store.wantsNear(lat, lng, WANT_KM, 30)).filter((w) => !hidden.has(w.ownerId));
    return ok(list.map((w) => ({
      id: w.id, title: w.title, note: w.note, category: w.category, ownerName: w.ownerName, mine: w.ownerId === me,
      km: Math.round(w.km * 10) / 10, createdAt: w.createdAt,
    })));
  }

  // ---- Everything below needs a sign-in ----
  if (!me) return needSignIn;
  // Others see the name picked in the Me tab, else the first name from the sign-in (never an email).
  const myMember = await store.member(me);
  const myName = myMember?.name || publicName(ctx.displayName) || 'Neighbor';
  // Contact messages and appeals are private to the person running Curbsy, so they keep the full sign-in name.
  const contactName = str(ctx.displayName, 80) || myName;
  /** Apple DeviceCheck: whether Apple has this iPhone marked as a banned account's (survives erasing the phone). When
   *  this account is banned, marks the iPhone. A token Apple refuses means a faked request: new-account limits. */
  const appleBanned = async (bannedHere: boolean) => {
    if (!deps.deviceCheck || !ctx.deviceToken) return false;
    try {
      if (bannedHere) { await deps.deviceCheck.markBanned(ctx.deviceToken); return true; }
      const flagged = await deps.deviceCheck.banned(ctx.deviceToken);
      if (flagged === null) unprovenDevice = true;
      return flagged === true;
    } catch (err) {
      ctx.log.warn('junk: DeviceCheck failed', err);
      return false;
    }
  };
  /**
   * Posting and messaging need the Terms agreed to (App Store guideline 1.2), and no ban.
   * strict: the newest Terms are needed even from older App Store builds. Only new listings and chat messages are
   * strict, because those are the two spots where every build shows the Terms sheet on a 428. Everywhere else an
   * older build just prints the message with no way to agree, so there agreeing to any version is enough unless the
   * app says it can show the sheet itself (X-Curbsy-Terms: 2).
   */
  let crowdedDevice = false;
  /** Conversations you started in the last day (a few a day for brand-new accounts, so bots can't message everyone). */
  const startedToday = async (mine: JunkMessage[]) => {
    const since = daysAgo(now, 1);
    const firsts = new Map<string, JunkMessage>();
    for (const m of mine) firsts.set(`${m.itemId}/${m.fromId === me ? m.toId : m.fromId}`, m); // oldest wins (list is newest first)
    let n = 0;
    for (const m of firsts.values()) if (m.fromId === me && m.createdAt >= since) n += 1;
    return n;
  };
  const gate = async (strict = false): Promise<Res | null> => {
    const m = await store.member(me);
    const phone = ctx.deviceId ? await store.seeDevice(me, ctx.deviceId, nowIso, daysAgo(now, 30)) : null;
    crowdedDevice = !!phone && phone.accounts > ACCOUNTS_PER_DEVICE;
    const dcBanned = await appleBanned(!!m?.bannedAt || !!phone?.banned);
    if (m?.bannedAt || phone?.banned || dcBanned) return { status: 403, body: 'Your account can\'t post or send messages on Curbsy after repeated or serious rule breaks. If that\'s a mistake, tap Appeal in the Me tab.' };
    const agreed = strict || ctx.termsReady ? agreedNow(m) : !!m?.termsAt;
    if (!m || !agreed) return { status: 428, body: 'Please agree to the Curbsy Terms first. Tap the + button at the bottom to read them and tap I agree, then try again.' };
    if (ctx.userCreatedAt && (m.joinedAt !== ctx.userCreatedAt || (m.provider ?? null) !== (ctx.userProvider ?? null))) {
      await store.touchMember(me, ctx.userCreatedAt, ctx.userProvider ?? null);
    }
    return null;
  };

  /** Whether this report counts toward hiding a listing: an account in good standing, on a real Curbsy phone (the app
   *  sends its keychain id; Apple vouches for it when DeviceCheck is set up) that isn't crowded with accounts, and that
   *  no earlier reporter of this listing has used. */
  const trustedReporter = async (item: JunkItem) => {
    if (myMember?.bannedAt || !ctx.deviceId) return false;
    const phone = await store.seeDevice(me, ctx.deviceId, nowIso, daysAgo(now, 30));
    if (phone.banned || phone.accounts > ACCOUNTS_PER_DEVICE) return false;
    if (await appleBanned(false) || unprovenDevice) return false;
    const mine = new Set(await store.devicesOf(me));
    for (const other of await store.reportersOf(item.id)) {
      if (other === me) continue;
      if (other === item.ownerId) continue;
      for (const d of await store.devicesOf(other)) if (mine.has(d)) return false;
    }
    return true;
  };

  if (section === 'member' && !a && method === 'GET') {
    const m = await store.member(me);
    // A ban that came from a banned phone (another account) shows as banned too.
    const phone = ctx.deviceId ? await store.seeDevice(me, ctx.deviceId, nowIso, daysAgo(now, 30)) : null;
    const dcBanned = await appleBanned(!!m?.bannedAt || !!phone?.banned);
    return ok({
      terms: agreedNow(m), ...(m?.termsAt && !agreedNow(m) ? { termsUpdated: true } : {}), banned: !!m?.bannedAt || !!phone?.banned || dcBanned, strikes: m?.strikes ?? 0, name: myName, customName: !!m?.name,
      ...(m?.banReason ? { reason: m.banReason } : {}),
      // What neighbors see about you (Me tab).
      card: await ownerCard(me),
      // Phone check: whether texting is switched on, and the last 4 digits of a confirmed number.
      phoneCheck: !!deps.phone, phone: m?.phoneAt ? (m.phoneTail || 'confirmed') : null,
    });
  }
  // Phone check: text a code to a US/Canada number, then confirm it. One number backs one account.
  if (section === 'phone' && (a === 'start' || a === 'check') && !b && method === 'POST') {
    if (!deps.phone) return { status: 503, body: 'Phone check is coming soon.' };
    const phone = usPhone(body.phone);
    if (!phone) return bad('Enter a 10-digit US or Canada mobile number.');
    const hash = await phoneHash(phone, deps.phonePepper ?? '');
    const owners = (await store.phoneOwners(hash)).filter((o) => o.userId !== me);
    if (owners.some((o) => o.banned)) return { status: 403, body: 'That number can\'t be used on Curbsy.' };
    if (owners.length) return { status: 409, body: 'That number is already on another Curbsy account.' };
    if (a === 'start') {
      const day = daysAgo(now, 1);
      if (await store.countPhoneSendsSince({ userId: me }, day) >= PHONE_SENDS_PER_DAY
        || await store.countPhoneSendsSince({ phoneHash: hash }, day) >= PHONE_SENDS_PER_NUMBER) {
        return { status: 429, body: 'Too many codes today. Try again tomorrow.' };
      }
      if (await store.countPhoneSendsSince({}, day) >= PHONE_SENDS_ALL_PER_DAY) {
        ctx.log.warn('junk: phone codes hit the daily cap');
        return { status: 429, body: 'Phone checks are busy today. Try again tomorrow.' };
      }
      await store.logPhoneSend(me, hash, nowIso);
      try {
        await deps.phone.start(phone);
      } catch (err) {
        ctx.log.warn('junk: phone code send failed', err);
        return { status: 502, body: 'We couldn\'t text that number. Check it and try again.' };
      }
      return ok({ sent: true, to: phoneTail(phone) });
    }
    const code = typeof body.code === 'string' ? body.code.replace(/\D/g, '') : '';
    if (code.length < 4 || code.length > 10) return bad('Enter the code from the text.');
    let right = false;
    try {
      right = await deps.phone.check(phone, code);
    } catch (err) {
      ctx.log.warn('junk: phone code check failed', err);
      return { status: 502, body: 'Something went wrong checking the code. Try again.' };
    }
    if (!right) return bad('That code didn\'t match or has expired. Send a new one.');
    await store.setPhone(me, hash, phone.slice(-4), nowIso);
    memberCache.delete(me);
    return ok({ verified: true, phone: phone.slice(-4), card: await ownerCard(me) });
  }
  // "Your name on Curbsy": what neighbors see on listings, messages and trips. Empty goes back to the sign-in first name.
  if (section === 'name' && !a && method === 'POST') {
    const name = str(body.name, 30);
    if (name && name.length < 2) return bad('Use at least 2 letters.');
    if (name && (name.includes('@') || personalDetails(name) || listingProblem({ title: name }))) return bad('Pick a different name. No emails, phone numbers or rude words.');
    await store.setName(me, name);
    const shown = name || publicName(ctx.displayName) || 'Neighbor';
    // Their listings show the new name right away.
    for (const item of await store.byOwner(me)) if (item.ownerName !== shown) await store.putItem({ ...item, ownerName: shown });
    return ok({ name: shown, customName: !!name });
  }
  if (section === 'terms' && !a && method === 'POST') {
    if (body.agree !== true) return bad('Agree to the Terms to continue.');
    await store.acceptTerms(me, nowIso, TERMS_VERSION);
    return ok({ terms: true });
  }
  // "Contact Curbsy": questions and complaints for the person running the app (listed by the daily review).
  if (section === 'contact' && !a && method === 'POST') {
    const text = longStr(body.body, 2000);
    if (text.length < 3) return bad('Type a message.');
    if (await store.countFeedbackSince(me, daysAgo(now, 1)) >= FEEDBACK_PER_DAY) {
      return { status: 429, body: 'Thanks, we have your messages. Try again tomorrow if there\'s more.' };
    }
    // "Report this person" in a chat: who it's about and which conversation, so the daily review can read it.
    const aboutId = typeof body.aboutId === 'string' && UUID.test(body.aboutId) && body.aboutId !== me ? body.aboutId.toLowerCase() : null;
    const aboutItem = aboutId && typeof body.itemId === 'string' && UUID.test(body.itemId) ? body.itemId.toLowerCase() : null;
    await store.addFeedback({
      id: ctx.newId(), userId: me, userName: contactName, body: text, createdAt: nowIso,
      ...(aboutId ? { kind: 'person' as const, aboutId, itemId: aboutItem } : {}),
    });
    ctx.log.warn(`junk: contact message from ${me}${aboutId ? ` reporting ${aboutId}` : ''}`);
    return ok({ sent: true });
  }
  // Replies from Curbsy to "Contact Curbsy" messages and appeals (written by the daily review), shown in the Me tab.
  if (section === 'contact' && !a && method === 'GET') {
    return ok(await store.myFeedback(me));
  }
  // Post a "Looking for": a neighbor with one taps "I have one" and posts it, and the asker gets a message.
  if (section === 'wants' && !a && method === 'POST') {
    const stop = await gate();
    if (stop) return stop;
    if (await store.countWantsSince(me, daysAgo(now, 1)) >= WANTS_PER_DAY) return { status: 429, body: 'You\'ve asked for a lot today. Try again tomorrow.' };
    const openLimit = (await plusUntil(store, me, now)) ? PLUS_OPEN_WANTS : FREE_OPEN_WANTS;
    if ((await store.openWantsOf(me, daysAgo(now, WANT_DAYS))).length >= openLimit) {
      return { status: 409, body: openLimit === PLUS_OPEN_WANTS
        ? `You have ${PLUS_OPEN_WANTS} open requests. Close one to ask for something else.`
        : `You have ${FREE_OPEN_WANTS} open requests. Close one, or get Curbsy Plus for up to ${PLUS_OPEN_WANTS}.` };
    }
    const title = str(body.title, 60);
    const note = longStr(body.note, 300);
    const spot = readSpot(body);
    if (title.length < 2) return bad('Say what you\'re looking for.');
    if (!spot) return bad('Location needed.');
    const category = (JUNK_CATEGORIES as readonly string[]).includes(String(body.category)) ? body.category as JunkCategory : 'other';
    const problem = listingProblem({ title, description: note });
    if (problem) return bad(problem);
    const want: JunkWant = { id: ctx.newId(), ownerId: me, ownerName: myName, title, note, category, lat: fuzz(spot.lat), lng: fuzz(spot.lng), status: 'open', createdAt: nowIso };
    await store.addWant(want);
    return ok({ id: want.id, title, note, category, ownerName: myName, mine: true, km: 0, createdAt: nowIso });
  }
  // Your own open requests, and how many you can have open.
  if (section === 'wants' && a === 'mine' && !b && method === 'GET') {
    const plus = !!(await plusUntil(store, me, now));
    const list = await store.openWantsOf(me, daysAgo(now, WANT_DAYS));
    return ok({
      limit: plus ? PLUS_OPEN_WANTS : FREE_OPEN_WANTS, plus, plusLimit: PLUS_OPEN_WANTS,
      wants: list.map((w) => ({ id: w.id, title: w.title, note: w.note, category: w.category, ownerName: w.ownerName, mine: true, km: 0, createdAt: w.createdAt })),
    });
  }
  // "I have this": offer one of your listings to someone's request. It starts a chat about that listing.
  if (section === 'wants' && a && b === 'offer' && method === 'POST') {
    if (!UUID.test(a)) return notFound;
    const want = await store.getWant(a);
    if (!want || want.status !== 'open' || want.createdAt < daysAgo(now, WANT_DAYS)) return { status: 404, body: 'That request was closed.' };
    if (want.ownerId === me) return bad('That\'s your own request.');
    if ((await store.blocked(want.ownerId)).includes(me) || (await store.blocked(me)).includes(want.ownerId)) {
      return { status: 403, body: 'You can\'t message this person.' };
    }
    const itemId = typeof body.itemId === 'string' && UUID.test(body.itemId) ? body.itemId : '';
    const item = itemId ? await store.getItem(itemId) : null;
    if (!item || item.ownerId !== me) return bad('Pick one of your listings.');
    if (item.status !== 'available') return bad('That one isn\'t up for grabs right now.');
    const extra = longStr(body.note, 300);
    const stop = await gate();
    if (stop) return stop;
    if (extra) {
      const rude = checkText(extra, CHAT_RULES);
      if (rude) return bad(rude.reason);
    }
    const mine = await store.messagesFor(me, 500);
    if (mine.some((m) => m.itemId === item.id && (m.toId === want.ownerId || m.fromId === want.ownerId))) {
      return { status: 409, body: 'You already have a chat with them about this one. Check Messages.' };
    }
    if (await startedToday(mine) >= (await newAccount() ? NEW_CHATS_PER_DAY : CHATS_PER_DAY)) {
      return { status: 429, body: 'That\'s a lot of new conversations today. Try again tomorrow.' };
    }
    const text = `I saw you're looking for ${midSentence(want.title)}. I have this ${midSentence(item.title)} if you want it.${extra ? ` ${extra}` : ''}`;
    const msg: JunkMessage = { id: ctx.newId(), itemId: item.id, fromId: me, toId: want.ownerId, fromName: myName, body: text, createdAt: nowIso, readAt: null };
    await sendMessage(msg, item.title);
    return ok({ itemId: item.id, otherId: want.ownerId });
  }
  if (section === 'wants' && a && b === 'close' && method === 'POST') {
    if (!UUID.test(a)) return notFound;
    const want = await store.getWant(a);
    if (!want || want.ownerId !== me) return notFound;
    await store.closeWant(want.id, nowIso);
    return ok({ closed: true });
  }

  // Appeal a ban, a warning or a hidden listing ("I was falsely reported"). Works while banned; the daily review lists it.
  if (section === 'appeal' && !a && method === 'POST') {
    const text = longStr(body.body, 2000);
    if (text.length < 3) return bad('Tell us what happened.');
    const itemId = typeof body.itemId === 'string' && UUID.test(body.itemId) ? body.itemId : null;
    if (itemId) {
      const item = await store.getItem(itemId);
      if (!item || item.ownerId !== me) return notFound;
    }
    if (await store.countFeedbackSince(me, daysAgo(now, 1)) >= FEEDBACK_PER_DAY) {
      return { status: 429, body: 'We have your appeal. We\'ll look at it within 24 hours.' };
    }
    await store.addFeedback({ id: ctx.newId(), userId: me, userName: contactName, body: text, createdAt: nowIso, kind: 'appeal', itemId });
    ctx.log.warn(`junk: appeal from ${me}`);
    return ok({ sent: true });
  }

  // Learning loop: the phone guessed a name and the person changed it. Saved to retrain the item namer; the
  // picture of just that item comes only when they turned on "Help improve item recognition".
  if (section === 'labels' && !a && method === 'POST') {
    const finalTitle = str(body.title, 60);
    if (!finalTitle) return bad('Name needed.');
    const guess = (body.guess && typeof body.guess === 'object' ? body.guess : {}) as Body;
    const conf = num(guess.confidence);
    let crop: string | null = null;
    if (typeof body.crop === 'string' && body.crop) {
      const raw = body.crop.replace(/^data:image\/jpeg;base64,/, '');
      if (raw.length > MAX_CROP_CHARS || !/^[A-Za-z0-9+/]+=*$/.test(raw) || !raw.startsWith('/9j/')) return bad('Send the picture as a small JPEG.');
      crop = raw;
    }
    if (listingProblem({ title: finalTitle })) return ok({ saved: false });
    if (await store.countLabelFixesSince(me, daysAgo(now, 1)) >= LABEL_FIXES_PER_DAY) return ok({ saved: false });
    await store.addLabelFix({
      id: ctx.newId(), userId: me, app: body.app === 'totetrack' ? 'totetrack' : 'curbsy',
      guessLabel: str(guess.label, 80), guessTitle: str(guess.title, 60), guessSource: str(guess.source, 20),
      guessConfidence: Number.isFinite(conf) ? Math.max(0, Math.min(1, conf)) : null,
      finalTitle, finalCategory: str(body.category, 30), crop, createdAt: nowIso,
    });
    return ok({ saved: true });
  }

  // Upload one photo; the first photo of a listing also asks Gemini what the item is.
  if (section === 'photos' && !a && method === 'POST') {
    if (myMember?.bannedAt) return { status: 403, body: 'Your account can\'t post on Curbsy after repeated or serious rule breaks. If that\'s a mistake, tap Appeal in the Me tab.' };
    const jpeg = decodeJpeg(body.image);
    if (!jpeg) return bad('Send the photo as a JPEG.');
    if (jpeg.length > MAX_PHOTO_BYTES) return bad('That photo is too big.');
    if (await store.countUploadsSince(me, daysAgo(now, 1)) >= (await newAccount() ? NEW_UPLOADS_PER_DAY : UPLOADS_PER_DAY)) {
      return { status: 429, body: 'That\'s a lot of photos today. Try again tomorrow.' };
    }
    const path = `${me}/${ctx.newId().toLowerCase()}.jpg`;
    if (deps.photoCheck) {
      const size = jpegSize(jpeg);
      if (size && Math.max(size.w, size.h) > PHOTO_MAX_SIDE) return bad('That photo is too big. Try another one.');
      // Counted before the check, so refused photos use up the day's uploads too (no retrying forever).
      await store.logUpload(me, path, nowIso);
      const verdict = await deps.photoCheck.check(jpeg).catch((error) => { ctx.log.warn('junk: photo check failed', error); return null; });
      if (verdict === null) return { status: 502, body: 'The photo check isn\'t answering. Try again in a minute.' };
      if (verdict === 'blocked') {
        ctx.log.warn(`junk: photo blocked by the filter for ${me}`);
        return { status: 422, body: 'This photo can\'t be posted on Curbsy. Try a photo of just the item.' };
      }
    }
    let detected: JunkDetection | null = null;
    // Gemini naming is off for Curbsy (Tyler chose free on-phone naming, 2026-11-09); deps.detector is null in the api.
    if (body.detect === true && deps.detector) {
      try {
        detected = await deps.detector.detect(String(body.image).slice('data:image/jpeg;base64,'.length));
      } catch (error) {
        ctx.log.warn('junk: item detection failed', error);
      }
      if (detected && !detected.allowed) {
        return { status: 422, body: detected.reason || 'This photo can\'t be posted. Try a photo of just the item.' };
      }
    }
    await photos.put(path, jpeg);
    if (!deps.photoCheck) await store.logUpload(me, path, nowIso);
    return ok({ path, url: photos.url(path), detected });
  }

  if (section === 'items' && !a && method === 'POST') {
    const stop = await gate(true);
    if (stop) return stop;
    if (await store.countItemsSince(me, daysAgo(now, 1)) >= (await newAccount() ? NEW_ITEMS_PER_DAY : ITEMS_PER_DAY)) {
      return { status: 429, body: 'You\'ve posted a lot today. Try again tomorrow.' };
    }
    const read = readFields(body, me, null);
    if ('error' in read) return bad(read.error);
    const f = read.fields;
    const item: JunkItem = {
      id: ctx.newId(), ownerId: me, ownerName: myName,
      title: f.title!, description: f.description!, category: f.category!, tags: f.tags!, condition: f.condition!,
      pickup: f.pickup!, photos: f.photos!, lat: f.lat!, lng: f.lng!, aiDetected: f.aiDetected!, firstCome: f.firstCome!,
      pieces: f.pieces ?? [], spot: f.spot ?? '', handoff: f.handoff ?? 'porch', outside: f.outside ?? null,
      pinLat: f.pinLat ?? null, pinLng: f.pinLng ?? null, placeName: f.placeName ?? '',
      status: 'available', reports: 0, searchText: '', createdAt: nowIso, updatedAt: nowIso,
    };
    item.searchText = searchTextOf(item);
    await store.putItem(item);
    // First listing from one of the first FOUNDER_SLOTS posters: Founder badge.
    let founderNo = myMember?.founderNo ?? null;
    // Not from a phone crowded with accounts (throwaway accounts grabbing Founder spots).
    if (!founderNo && !crowdedDevice) {
      founderNo = await store.claimFounder(me, FOUNDER_SLOTS).catch((error) => { ctx.log.warn('junk: founder badge failed', error); return null; });
    }
    // Plus members whose saved search matches hear about it right away.
    await alertSavedSearches(ctx, deps, item).catch((error) => ctx.log.warn('junk: saved-search alerts failed', error));
    // Posted for a "Looking for": tell the asker, in a message about the new listing.
    if (typeof body.wantId === 'string' && UUID.test(body.wantId)) {
      const want = await store.getWant(body.wantId);
      if (want && want.status === 'open' && want.ownerId !== me && !(await store.blocked(want.ownerId)).includes(me)) {
        await sendMessage({
          id: ctx.newId(), itemId: item.id, fromId: me, toId: want.ownerId, fromName: myName,
          body: `You were looking for ${want.title}. I just posted this one. It's free if you want it!`, createdAt: nowIso, readAt: null,
        }, item.title);
      }
    }
    // newFounder: this post just made them a Founder, so the app can say so once.
    return ok({ ...itemOut(deps, item, me), newFounder: founderNo && !myMember?.founderNo ? founderNo : null });
  }

  if (section === 'items' && a && !b && (method === 'POST' || method === 'DELETE')) {
    const item = await store.getItem(a);
    if (!item) return notFound;
    if (item.ownerId !== me) return { status: 403, body: 'Only the person who posted it can change it.' };
    if (method === 'DELETE') {
      for (const open of await store.openClaimsForItems([item.id])) await endClaim(open, 'item_gone', 'The poster took the listing down.');
      await store.deleteItem(item.id);
      await photos.remove(item.photos).catch((error) => ctx.log.warn('junk: photo cleanup failed', error));
      return ok({ deleted: true });
    }
    // Changing what a listing says or shows needs good standing, like posting (marking it taken or deleting doesn't).
    if (['title', 'description', 'pickup', 'spot', 'photos', 'tags', 'category'].some((k) => k in body)) {
      const stop = await gate();
      if (stop) return stop;
    }
    const read = readFields(body, me, item);
    if ('error' in read) return bad(read.error);
    const next: JunkItem = { ...item, ...read.fields, ownerName: myName, updatedAt: nowIso };
    // "It's covered now" / "Not covered anymore" on the rain warning.
    if (body.covered === true && isOutside(item)) {
      next.outside = true;
      next.coveredAt = item.coveredAt ?? nowIso;
    } else if (body.covered === false || body.outside === true) {
      next.coveredAt = null;
    } else if (item.coveredAt && body.outside === false) {
      // Saving the edit form on something covered ("outside, not covered" is unticked there): still outside, still covered.
      next.outside = item.outside;
    }
    if (!isOutside(next)) next.coveredAt = null;
    // A multi-item post is taken once everything in it is; marking something back up reopens it.
    if (next.pieces?.length && next.status !== 'hidden') {
      // "Mark available" on a post where everything was marked taken (an accidental tap): all of it goes back up.
      if (body.status === 'available' && !('pieces' in body) && next.pieces.every((p) => p.gone)) {
        next.pieces = next.pieces.map((p) => ({ ...p, gone: false }));
      }
      if (next.pieces.every((p) => p.gone)) next.status = 'gone';
      else if (item.status === 'gone' && !('status' in body)) next.status = 'available';
    }
    next.searchText = searchTextOf(next);
    await store.putItem(next);
    const dropped = item.photos.filter((p) => !next.photos.includes(p));
    if (dropped.length) await photos.remove(dropped).catch((error) => ctx.log.warn('junk: photo cleanup failed', error));
    let claims = await liveClaimsOn(item.id);
    // Someone already there when the poster marks it taken got it: that's a finished pickup (stars, pickups count).
    const takenBy = (c: JunkClaim) => (c.status === 'arrived'
      ? endClaim(c, 'picked_up', 'Picked up. Enjoy!')
      : endClaim(c, 'item_gone', 'The poster marked it taken.'));
    if (claims.length && next.status === 'gone') {
      for (const c of claims) await takenBy(c);
      claims = [];
    }
    // Trips for things the poster just marked taken end too.
    const gone = new Set((next.pieces ?? []).filter((p) => p.gone).map((p) => p.id));
    for (const c of claims) {
      if (c.pieceIds?.length && c.pieceIds.every((id) => gone.has(id))) await takenBy(c);
    }
    if (gone.size) claims = await liveClaimsOn(item.id);
    return ok(itemOut(deps, next, me, undefined, claims, { now, rain: (await rainOf([item.id])).get(item.id) }));
  }

  // ---- "I'm on my way": claim an item while you drive over; the trip is tracked ----
  if (section === 'items' && a && b === 'claim' && method === 'POST') {
    if (!UUID.test(a)) return notFound;
    const stop = await gate();
    if (stop) return stop;
    const item = await store.getItem(a);
    if (!item || item.status === 'hidden') return notFound;
    if (item.ownerId === me) return bad('That\'s your own listing.');
    if (item.status === 'gone') return { status: 409, body: 'Someone already took it.' };
    if (item.status === 'pending') return { status: 409, body: 'The poster has it on hold for someone. Message them to ask.' };
    const here = readSpot(body);
    if (!here) return bad('Turn on location so the poster can see you\'re on the way.');
    const km = distanceKm(here.lat, here.lng, item.lat, item.lng);
    if (km > MAX_CLAIM_KM) return bad('That\'s too far away to claim. Get a little closer first.');
    if ((await store.blocked(item.ownerId)).includes(me) || (await store.blocked(me)).includes(item.ownerId)) {
      return { status: 403, body: 'You can\'t claim this person\'s items.' };
    }
    const latest = await store.latestClaimForUser(me);
    const mine = latest && OPEN_CLAIM.includes(latest.status) ? await liveClaim(latest) : null;
    if (mine && mine.itemId === item.id) return ok({ claim: claimOut(mine, me, now) });
    if (mine) return { status: 409, body: 'You\'re already on your way to something. Finish or cancel that trip first.' };
    // A multi-item post: the trip is for some of the things in it ("pieces"), or all that are still up for grabs.
    const bundle = (item.pieces ?? []).length > 0;
    let pieceIds: string[] = [];
    if (bundle) {
      const others = (await liveClaimsOn(item.id)).filter((c) => c.claimerId !== me);
      const held = item.firstCome ? new Set<string>() : heldPieces(item, others);
      const free = item.pieces.filter((p) => !p.gone && !held.has(p.id)).map((p) => p.id);
      const asked = Array.isArray(body.pieces) ? body.pieces.filter((x): x is string => typeof x === 'string') : null;
      pieceIds = asked ? free.filter((id) => asked.includes(id)) : free;
      if (!pieceIds.length) return { status: 409, body: asked ? 'Someone else is already on the way for that.' : 'Everything here is spoken for.' };
      if (asked && pieceIds.length < new Set(asked).size) return { status: 409, body: 'Someone else is already on the way for some of that. Take another look.' };
    } else if (!item.firstCome && (await liveClaimsOn(item.id)).length) {
      return { status: 409, body: 'Someone else is already on the way.' };
    }
    const last = await store.lastEndedClaim(me, item.id);
    const lastRecent = !!last?.endedAt && now.getTime() - Date.parse(last.endedAt) < RECLAIM_COOLDOWN_MIN * 60_000;
    // Released by the trip rules or by the poster: wait a bit. (Not when the poster marked it taken by mistake
    // and put it back, or when you cancelled yourself.)
    if (last && lastRecent && (last.status === 'released' || last.status === 'owner_released')) {
      return { status: 429, body: 'Your last claim on this was released. Give others a chance for a bit, or message the poster.' };
    }
    // "Hold it for me": minutes before heading over (0 or missing = leaving now).
    const holdAsk = Math.round(num(body.holdMin));
    // "Longer? Ask the poster": held as long as we can on our own, and the poster is asked for the rest.
    const askFor = Math.round(num(body.askMin));
    const asking = ASK_CHOICES.includes(askFor) && !(item.firstCome || bundle) ? askFor : 0;
    const holdMin = asking ? HOLD_MAX_MIN : Number.isFinite(holdAsk) && holdAsk > 0 ? Math.min(holdAsk, HOLD_MAX_MIN) : 0;
    // Cancelling and claiming again doesn't start a fresh hold.
    if (holdMin && last && lastRecent && last.holdUntil) {
      return bad('You held this one a moment ago. Head over now, or give others a chance.');
    }
    const fresh = await newAccount();
    if (await store.countClaimsSince(me, daysAgo(now, 1)) >= (fresh ? NEW_CLAIMS_PER_DAY : CLAIMS_PER_DAY)) {
      return { status: 429, body: 'That\'s a lot of trips today. Try again tomorrow.' };
    }
    const fresh0 = newClaim({
      id: ctx.newId(), itemId: item.id, ownerId: item.ownerId, claimerId: me, claimerName: myName, km, now, shared: !!item.firstCome || bundle, pieceIds,
      holdMin,
    });
    const claim = asking ? askMoreTime(fresh0, asking, now) ?? fresh0 : fresh0;
    if (!await store.insertClaim(claim)) return { status: 409, body: 'Someone else just claimed it.' };
    // Let the poster know: in the item's chat, and on their phone.
    const some = bundle && pieceIds.length < item.pieces.filter((p) => !p.gone).length
      ? item.pieces.filter((p) => pieceIds.includes(p.id)).map((p) => p.title).join(', ') : '';
    const what = some || (bundle ? 'all of it' : 'this');
    const leaveIn = claim.holdUntil ? Math.round((Date.parse(claim.holdUntil) - now.getTime()) / 60_000) : 0;
    const eta = roughEta(etaMinutes(km));
    await store.addMessage({
      id: ctx.newId(), itemId: item.id, fromId: me, toId: item.ownerId, fromName: myName, createdAt: nowIso, readAt: null,
      body: claim.status === 'arrived'
        ? `I'm here to pick up ${what}! (sent by Curbsy)`
        : claim.askMin
          ? `I'd like ${what}! I can't make it right away. Could you hold it for me about ${hoursLabel(claim.askMin)} longer? You can say yes or no on the listing. (sent by Curbsy)`
          : leaveIn > 0
            ? `I'd like ${what}! Can you hold it for me? I'll head over in about ${leaveIn} min. (sent by Curbsy)`
            : `I'm on my way to pick up ${what}, about ${eta} min out. (sent by Curbsy)`,
    }).catch((error) => ctx.log.warn('junk: claim message failed', error));
    const thing = alertText(some || item.title);
    await (claim.status === 'arrived'
      ? alertPoster(claim, `${myName} is here`, `They're picking up: ${thing}`)
      : claim.askMin
        ? alertPoster(claim, `${myName} wants your ${item.title}`, `Can you hold it about ${hoursLabel(claim.askMin)} longer? Tap to say yes or no.`)
        : leaveIn > 0
          ? alertPoster(claim, `${myName} is coming in a bit`, `They'll head over in about ${leaveIn} min for: ${thing}`)
          : alertPoster(claim, `${myName} is on the way`, `About ${eta} min out, picking up: ${thing}`));
    return ok({ claim: claimOut(claim, me, now) });
  }

  if (section === 'items' && a && b === 'release' && method === 'POST') {
    if (!UUID.test(a)) return notFound;
    const item = await store.getItem(a);
    if (!item) return notFound;
    if (item.ownerId !== me) return { status: 403, body: 'Only the person who posted it can release a claim.' };
    // One person's claim (claimId), or everyone's.
    const which = str(body.claimId, 64);
    const claims = await liveClaimsOn(item.id);
    for (const c of claims) {
      if (!which || c.id === which) await endClaim(c, 'owner_released', 'The poster released your claim.');
    }
    return ok(itemOut(deps, item, me, undefined, await liveClaimsOn(item.id), { now }));
  }

  // The poster's answer to "Ask for more time": { claimId, yes }.
  if (section === 'items' && a && b === 'more-time' && method === 'POST') {
    if (!UUID.test(a)) return notFound;
    const item = await store.getItem(a);
    if (!item) return notFound;
    if (item.ownerId !== me) return { status: 403, body: 'Only the person who posted it can answer that.' };
    const which = str(body.claimId, 64);
    const c = (await liveClaimsOn(item.id)).find((x) => (!which || x.id === which) && x.askMin);
    if (!c) return { status: 409, body: 'That request isn\'t open anymore.' };
    const yes = body.yes === true;
    const next = answerAsk(c, yes, now);
    await store.updateClaim(next);
    const granted = yes && (next.extraMin ?? 0) > (c.extraMin ?? 0);
    await sendMessage({
      id: ctx.newId(), itemId: item.id, fromId: me, toId: c.claimerId, fromName: myName, createdAt: nowIso, readAt: null,
      body: granted
        ? `Sure, I'll hold it about ${hoursLabel(c.askMin!)} longer for you. (sent by Curbsy)`
        : yes
          ? 'Sounds good, see you soon. (sent by Curbsy)'
          : 'Sorry, I can\'t hold it that long. Come by sooner if you can. (sent by Curbsy)',
    }, item.title).catch((error) => ctx.log.warn('junk: claim message failed', error));
    return ok(itemOut(deps, item, me, undefined, await liveClaimsOn(item.id), { now }));
  }

  if (section === 'claim' && !a && method === 'GET') {
    let claim = await store.latestClaimForUser(me);
    if (claim && OPEN_CLAIM.includes(claim.status)) {
      const judged = judgeClaim(claim, now);
      await saveJudged(claim, judged);
      claim = judged;
    }
    const item = claim ? await store.getItem(claim.itemId) : null;
    if (claim && OPEN_CLAIM.includes(claim.status) && (!item || item.status === 'gone' || item.status === 'hidden')) {
      claim = await endClaim(claim, 'item_gone', 'The item isn\'t available anymore.');
    }
    // Ended claims are shown for an hour so the claimer learns why.
    if (!claim || (claim.endedAt && now.getTime() - Date.parse(claim.endedAt) > 3_600_000)) return ok({ claim: null });
    return ok({ claim: claimOut(claim, me, now), item: item && item.status !== 'hidden' ? itemOut(deps, item, me) : null });
  }

  if (section === 'claim' && a && method === 'POST') {
    const latest = await store.latestClaimForUser(me);
    const open = latest && OPEN_CLAIM.includes(latest.status) ? latest : null;
    if (a === 'ping') {
      if (!open) return ok({ claim: latest ? claimOut(latest, me, now) : null, tracking: false });
      const item = await store.getItem(open.itemId);
      const piecesGone = !!open.pieceIds?.length && !!item?.pieces?.length
        && open.pieceIds.every((id) => item.pieces.find((p) => p.id === id)?.gone !== false);
      if (!item || item.status === 'gone' || item.status === 'hidden' || piecesGone) {
        const ended = await endClaim(open, 'item_gone', piecesGone ? 'Someone else got there first.' : 'The item isn\'t available anymore.');
        return ok({ claim: claimOut(ended, me, now), tracking: false });
      }
      const here = readSpot(body);
      if (!here) return bad('Location missing.');
      const next = pingClaim(open, distanceKm(here.lat, here.lng, item.lat, item.lng), now);
      await store.updateClaim(next);
      if (!OPEN_CLAIM.includes(next.status)) await reopenAfterTrip(next);
      return ok({ claim: claimOut(next, me, now), tracking: OPEN_CLAIM.includes(next.status) });
    }
    // "Need more time?" (holdMin > 0) or "Leaving now" (holdMin 0).
    if (a === 'hold') {
      const live = open ? await liveClaim(open) : null;
      if (!live) return { status: 409, body: 'Your claim already ended.' };
      const ask = Math.round(num(body.holdMin));
      if (!Number.isFinite(ask) || ask < 0) return bad('How long?');
      const next = holdClaim(live, Math.min(ask, HOLD_MAX_MIN), now);
      if (!next) {
        if (live.status === 'arrived') return bad('You\'re already there.');
        if (ask === 0) return bad('You\'re already on your way.');
        return bad(live.holdUntil && Date.parse(live.holdUntil) > now.getTime()
          ? 'That\'s as long as we can hold it. Head over when you can, or cancel so someone else can have it.'
          : 'You\'re already on your way. If plans changed, cancel so someone else can have it.');
      }
      await store.updateClaim(next);
      if (ask > 0) {
        const leaveIn = Math.round((Date.parse(next.holdUntil!) - now.getTime()) / 60_000);
        await store.addMessage({
          id: ctx.newId(), itemId: live.itemId, fromId: me, toId: live.ownerId, fromName: myName, createdAt: nowIso, readAt: null,
          body: `I need a little more time. I'll head over in about ${leaveIn} min. (sent by Curbsy)`,
        }).catch((error) => ctx.log.warn('junk: claim message failed', error));
        await alertPoster(next, `${myName} needs a little more time`, `They'll head over in about ${leaveIn} min for: ${await itemTitleOf(live.itemId)}`);
      } else {
        // "Leaving now" after a hold: the moment they're really on the way.
        await alertPoster(next, `${myName} is on the way`, `About ${roughEta(etaMinutes(next.lastKm))} min out, picking up: ${await itemTitleOf(live.itemId)}`);
      }
      return ok({ claim: claimOut(next, me, now) });
    }
    // "Ask for more time": longer than they can hold on their own; the poster says yes or no on the listing.
    if (a === 'ask') {
      const live = open ? await liveClaim(open) : null;
      if (!live) return { status: 409, body: 'Your claim already ended.' };
      const min = Math.round(num(body.min));
      if (!ASK_CHOICES.includes(min)) return bad('How much longer?');
      if (live.askMin) return bad('You already asked. We\'ll let you know what they say.');
      const next = askMoreTime(live, min, now);
      if (!next) {
        if (live.status === 'arrived') return bad('You\'re already there.');
        if (live.shared) return bad('This one is first come, first served, so it can\'t be held longer.');
        return bad((live.extraMin ?? 0) > 0
          ? 'That\'s as much extra time as you can ask for. Head over when you can, or cancel so someone else can have it.'
          : 'You\'re already on your way. If plans changed, cancel so someone else can have it.');
      }
      await store.updateClaim(next);
      await store.addMessage({
        id: ctx.newId(), itemId: live.itemId, fromId: me, toId: live.ownerId, fromName: myName, createdAt: nowIso, readAt: null,
        body: `Could you hold it for me about ${hoursLabel(next.askMin!)} longer? You can say yes or no on the listing. (sent by Curbsy)`,
      }).catch((error) => ctx.log.warn('junk: claim message failed', error));
      await alertPoster(next, `${myName} asked for more time`, `Can you hold your ${await itemTitleOf(live.itemId)} about ${hoursLabel(next.askMin!)} longer? Tap to say yes or no.`);
      return ok({ claim: claimOut(next, me, now) });
    }
    if (a === 'cancel') {
      if (!open) return ok({ claim: null });
      const ended = await endClaim(open, 'cancelled', 'You cancelled the trip.');
      await store.addMessage({
        id: ctx.newId(), itemId: open.itemId, fromId: me, toId: open.ownerId, fromName: myName, createdAt: nowIso, readAt: null,
        body: 'Change of plans, I\'m not coming for this after all. (sent by Curbsy)',
      }).catch((error) => ctx.log.warn('junk: claim message failed', error));
      await alertPoster(ended, `${myName} isn't coming after all`, `They cancelled their trip for: ${await itemTitleOf(open.itemId)}`);
      return ok({ claim: claimOut(ended, me, now) });
    }
    if (a === 'done') {
      const live = open ? await liveClaim(open) : null;
      if (!live) return { status: 409, body: 'Your claim already ended.' };
      if (live.status !== 'arrived' && live.lastKm > 0.6) return bad('Tap "Got it" once you\'re there.');
      const ended = await endClaim(live, 'picked_up', 'Picked up. Enjoy!');
      // A first come, first served pile stays up for the next person; the poster takes it down when it's empty.
      // On a multi-item post only the things this trip was for are taken; the post goes once all of it has.
      const item = await store.getItem(live.itemId);
      if (item && item.status !== 'hidden' && item.pieces?.length) {
        const took = new Set(live.pieceIds?.length ? live.pieceIds : item.pieces.map((p) => p.id));
        const pieces = item.pieces.map((p) => (took.has(p.id) ? { ...p, gone: true } : p));
        const next: JunkItem = { ...item, pieces, status: pieces.every((p) => p.gone) ? 'gone' : item.status, updatedAt: nowIso };
        next.searchText = searchTextOf(next);
        await store.putItem(next);
      } else if (item && item.status !== 'hidden' && !item.firstCome) {
        await store.putItem({ ...item, status: 'gone', updatedAt: nowIso });
      }
      return ok({ claim: claimOut(ended, me, now) });
    }
  }

  // ---- Stars after a pickup: each side rates the other once, within REVIEW_DAYS ----
  if (section === 'reviews' && !a && method === 'GET') {
    const since = daysAgo(now, REVIEW_DAYS);
    const [done, rated, blockedIds] = await Promise.all([store.finishedPickups(me), store.reviewedClaims(me), store.blocked(me)]);
    const skip = new Set(rated);
    const hidden = new Set(blockedIds);
    const pending = done.filter((c) => (c.endedAt ?? c.createdAt) >= since && !skip.has(c.id) && !hidden.has(c.ownerId === me ? c.claimerId : c.ownerId));
    const out = [];
    for (const c of pending.slice(0, 5)) {
      const item = await store.getItem(c.itemId);
      const gave = c.ownerId === me;
      out.push({
        claimId: c.id, itemId: c.itemId, role: gave ? 'gave' : 'got', at: c.endedAt ?? c.createdAt,
        otherName: gave ? c.claimerName || 'Neighbor' : item?.ownerName || 'Neighbor',
        title: item?.title ?? 'your pickup', photo: item?.photos[0] ? photos.url(item.photos[0]) : null,
      });
    }
    return ok({ pending: out });
  }
  // Me > "Rate your recent pickups": every finished pickup from the last REVIEW_DAYS, with what you gave it
  // (null: not answered yet, 0: skipped, so it can still be rated).
  if (section === 'reviews' && a === 'recent' && method === 'GET') {
    const since = daysAgo(now, REVIEW_DAYS);
    const [done, mine, blockedIds] = await Promise.all([store.finishedPickups(me), store.reviewsBy(me), store.blocked(me)]);
    const given = new Map(mine.map((r) => [r.claimId, r.stars]));
    const hidden = new Set(blockedIds);
    const recent = done.filter((c) => (c.endedAt ?? c.createdAt) >= since && !hidden.has(c.ownerId === me ? c.claimerId : c.ownerId));
    const out = [];
    for (const c of recent.slice(0, 20)) {
      const item = await store.getItem(c.itemId);
      const gave = c.ownerId === me;
      out.push({
        claimId: c.id, itemId: c.itemId, role: gave ? 'gave' : 'got', at: c.endedAt ?? c.createdAt,
        otherName: gave ? c.claimerName || 'Neighbor' : item?.ownerName || 'Neighbor',
        title: item?.title ?? 'your pickup', photo: item?.photos[0] ? photos.url(item.photos[0]) : null,
        stars: given.has(c.id) ? given.get(c.id)! : null,
      });
    }
    return ok({ recent: out, days: REVIEW_DAYS });
  }
  if (section === 'reviews' && !a && method === 'POST') {
    const claimId = str(body.claimId, 64);
    if (!UUID.test(claimId)) return bad('Which pickup?');
    const skip = body.skip === true;
    const stars = num(body.stars);
    if (!skip && !(Number.isInteger(stars) && stars >= 1 && stars <= 5)) return bad('Pick 1 to 5 stars.');
    const c = (await store.finishedPickups(me)).find((x) => x.id === claimId);
    if (!c) return { status: 404, body: 'You can rate a pickup once it\'s done.' };
    if ((c.endedAt ?? c.createdAt) < daysAgo(now, REVIEW_DAYS)) return bad('That pickup was too long ago to rate.');
    const stop = skip ? null : await gate();
    if (stop) return stop;
    const subjectId = c.ownerId === me ? c.claimerId : c.ownerId;
    const saved = await store.addReview({
      id: ctx.newId(), claimId: c.id, itemId: c.itemId, reviewerId: me, subjectId, stars: skip ? 0 : stars, createdAt: nowIso,
    });
    // Skipped at first, rated later from Me > Rate your recent pickups. A real rating is final.
    if (!saved && (skip || !(await store.rateSkipped(c.id, me, stars, nowIso)))) return { status: 409, body: 'You already rated this pickup.' };
    return ok({ saved: true });
  }

  if (section === 'items' && a && b === 'report' && method === 'POST') {
    if (!UUID.test(a)) return notFound;
    const item = await store.getItem(a);
    if (!item) return notFound;
    if (item.ownerId === me) return bad('That\'s your own listing.');
    const reason = str(body.reason, 300) || 'No reason given';
    const reportedToday = await store.countReportsSince(me, daysAgo(now, 1));
    const fresh = await store.addReport({ id: ctx.newId(), itemId: item.id, reporterId: me, reason, createdAt: nowIso });
    if (fresh) {
      // Every report is saved for the daily review, but only reports from different real phones count toward hiding
      // a listing automatically, so one person with a few throwaway accounts can't take a neighbor's listing down.
      const counts = reportedToday < REPORTS_PER_DAY && await trustedReporter(item);
      const reports = item.reports + (counts ? 1 : 0);
      if (counts) await store.putItem({ ...item, reports, status: reports >= HIDE_AFTER_REPORTS ? 'hidden' : item.status });
      ctx.log.warn(`junk: item ${item.id} reported (${reports}${counts ? '' : ', not counted'}): ${reason}`);
    }
    return ok({ reported: true });
  }

  if (section === 'mine' && method === 'GET') {
    const rows = await store.byOwner(me);
    return ok(rows.map((r) => itemOut(deps, r, me)));
  }

  if (section === 'block' && method === 'POST') {
    const other = str(body.userId, 64);
    if (!UUID.test(other) || other === me) return bad('Who?');
    await store.block(me, other, nowIso);
    // A trip between the two ends: their trip to my item, or mine to theirs.
    for (const who of [me, other]) {
      const c = await store.latestClaimForUser(who);
      if (!c || !OPEN_CLAIM.includes(c.status)) continue;
      if (who === other && c.ownerId === me) await endClaim(c, 'owner_released', 'The poster released your claim.');
      if (who === me && c.ownerId === other) await endClaim(c, 'cancelled', 'You blocked the poster.');
    }
    return ok({ blocked: true });
  }

  // ---- Messages: one conversation per item and pair of people ----
  if (section === 'inbox' && method === 'GET') {
    const [msgs, blockedIds] = await Promise.all([store.messagesFor(me, 500), store.blocked(me)]);
    const hidden = new Set(blockedIds);
    const threads = new Map<string, { itemId: string; otherId: string; otherName: string; last: JunkMessage; unread: number }>();
    for (const m of msgs) {
      const otherId = m.fromId === me ? m.toId : m.fromId;
      if (hidden.has(otherId)) continue;
      const key = `${m.itemId}/${otherId}`;
      let t = threads.get(key);
      if (!t) {
        t = { itemId: m.itemId, otherId, otherName: m.fromId === me ? '' : m.fromName, last: m, unread: 0 };
        threads.set(key, t);
      }
      if (!t.otherName && m.fromId !== me) t.otherName = m.fromName;
      if (m.toId === me && !m.readAt) t.unread += 1;
    }
    const list = await Promise.all([...threads.values()].map(async (t) => {
      const item = await store.getItem(t.itemId);
      return {
        itemId: t.itemId, otherId: t.otherId, otherName: t.otherName || 'Neighbor', unread: t.unread,
        last: { body: t.last.body, mine: t.last.fromId === me, createdAt: t.last.createdAt },
        item: item ? { title: item.title, photo: item.photos[0] ? photos.url(item.photos[0]) : null, status: item.status, mine: item.ownerId === me } : null,
      };
    }));
    return ok(list);
  }

  /** A message as the app shows it. "Sent by Curbsy" messages (trip updates) can't be edited, only unsent. */
  const messageOut = (m: JunkMessage) => ({
    id: m.id, body: m.body, mine: m.fromId === me, createdAt: m.createdAt,
    ...(m.unsentAt ? { unsent: true } : m.editedAt ? { editedAt: m.editedAt } : {}),
    ...(m.fromId === me && !m.unsentAt && !AUTO_MESSAGE.test(m.body) ? { canEdit: true } : {}),
    ...(!m.unsentAt && hasContactDetails(m.body) ? { offApp: true } : {}),
  });

  // Edit (body) or unsend ({ unsend: true }) your own message: chat/<item>/<person>/<message id>.
  if (section === 'chat' && a && b && parts[4] && method === 'POST') {
    if (!UUID.test(a) || !UUID.test(b) || !UUID.test(parts[4])) return notFound;
    const m = (await store.messagesFor(me, 500)).find((x) => x.id === parts[4] && x.itemId === a && (x.toId === b || x.fromId === b));
    if (!m) return notFound;
    if (m.fromId !== me) return { status: 403, body: 'You can only change your own messages.' };
    const unsend = body.unsend === true;
    const nowMs = now.getTime();
    const next = unsend ? UNSENT_TEXT : longStr(body.body, 1000);
    if (unsend) {
      if (m.unsentAt) return bad('That message was already unsent.');
      const why = unsendBlock(m.createdAt, nowMs);
      if (why) return bad(why);
    } else {
      const why = editBlock(m.createdAt, nowMs, { unsent: !!m.unsentAt });
      if (why) return bad(why);
      if (AUTO_MESSAGE.test(m.body)) return bad('Messages sent by Curbsy can be unsent, not edited.');
      if (!next) return bad('Type a message.');
      if (next === m.body) return bad('That message did not change.');
      if (AUTO_MESSAGE.test(next)) return bad('That message can\'t say it was sent by Curbsy.');
      const stop = await gate();
      if (stop) return stop;
      const rude = checkText(next, CHAT_RULES);
      if (rude) return bad(rude.reason);
    }
    const kept = await keepOriginal(ctx.chatHistory, {
      app: 'curbsy', room: `${m.itemId}/${[m.fromId, m.toId].sort().join('/')}`, messageId: m.id, userId: me, kind: unsend ? 'unsent' : 'edited',
      original: { body: m.body, createdAt: m.createdAt, toId: m.toId, ...(m.editedAt ? { editedAt: m.editedAt } : {}) }, at: nowIso,
    });
    if (kept) return { status: 502, body: kept };
    const changed: JunkMessage = unsend ? { ...m, body: next, unsentAt: nowIso, editedAt: null } : { ...m, body: next, editedAt: nowIso };
    await store.updateMessage(changed);
    return ok(messageOut(changed));
  }

  if (section === 'chat' && a && b) {
    if (!UUID.test(a) || !UUID.test(b)) return notFound;
    const item = await store.getItem(a);
    const other = b;
    if (other === me) return bad('That\'s you.');
    if (method === 'GET') {
      const msgs = (await store.messagesFor(me, 500))
        .filter((m) => m.itemId === a && (m.fromId === other || m.toId === other))
        .reverse();
      if (msgs.some((m) => m.toId === me && !m.readAt)) await store.markRead(me, a, other, nowIso);
      return ok({
        item: item ? itemOut(deps, item, me) : null,
        otherName: msgs.find((m) => m.fromId === other)?.fromName || (item?.ownerId === other ? item.ownerName : '')
          // You offered something for their request and they haven't answered yet: the name on their request.
          || (await store.member(other))?.name || (await store.openWantsOf(other, daysAgo(now, WANT_DAYS)))[0]?.ownerName || 'Neighbor',
        messages: msgs.map(messageOut),
      });
    }
    if (method === 'POST') {
      if (!item || item.status === 'hidden') return notFound;
      // Either you're asking the owner, or you're the owner answering someone who asked.
      if (item.ownerId !== other && item.ownerId !== me) return { status: 403, body: 'Message the person who posted it.' };
      if (item.ownerId === me) {
        const asked = (await store.messagesFor(me, 500)).some((m) => m.itemId === a && m.fromId === other);
        if (!asked) return { status: 403, body: 'You can answer people who message you.' };
      }
      if ((await store.blocked(other)).includes(me) || (await store.blocked(me)).includes(other)) {
        return { status: 403, body: 'You can\'t message this person.' };
      }
      const text = longStr(body.body, 1000);
      if (!text) return bad('Type a message.');
      const stop = await gate(true);
      if (stop) return stop;
      const rude = checkText(text, CHAT_RULES);
      if (rude) return bad(rude.reason);
      // Starting a new conversation: a few a day for brand-new accounts, so bots can't message everyone.
      const mine = await store.messagesFor(me, 500);
      if (!mine.some((m) => m.itemId === a && (m.fromId === other || m.toId === other))) {
        if (await startedToday(mine) >= (await newAccount() ? NEW_CHATS_PER_DAY : CHATS_PER_DAY)) {
          return { status: 429, body: 'That\'s a lot of new conversations today. Try again tomorrow.' };
        }
      }
      const msg: JunkMessage = { id: ctx.newId(), itemId: a, fromId: me, toId: other, fromName: myName, body: text, createdAt: nowIso, readAt: null };
      await sendMessage(msg, item.title);
      return ok(messageOut(msg));
    }
  }

  // Delete the account and everything posted with it (App Store rule 5.1.1(v)).
  if (section === 'account' && method === 'DELETE') {
    const paths = await store.deleteUserData(me);
    await photos.remove(paths).catch((error) => ctx.log.warn('junk: photo cleanup failed', error));
    await deps.deleteAccount(me);
    return ok({ deleted: true });
  }

  return { status: 405, body: 'Not allowed.' };
}

// ---- Gemini item detection ----

const DETECT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    allowed: { type: 'BOOLEAN' },
    reason: { type: 'STRING' },
    title: { type: 'STRING' },
    category: { type: 'STRING', enum: [...JUNK_CATEGORIES] },
    description: { type: 'STRING' },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    condition: { type: 'STRING', enum: [...JUNK_CONDITIONS] },
  },
  required: ['allowed', 'title', 'category', 'description', 'tags', 'condition'],
};

// The instructions and examples below are the "learning" for the hosted model: Gemini can't be retrained, so
// mistakes seen in real listings are fixed by adding a rule or an example here. ml/curbsy-detect-eval scores
// it on public photos (run .github/workflows/curbsy-detect-eval.yml) so a change can be checked before it ships.
export const DETECT_SYSTEM = [
  'You help people list things they are giving away for free (furniture, appliances, scrap, yard junk and so on). ' +
  'Look at the photo and describe the main item being given away.',
  'Main item: the biggest or most centered thing that is clearly being offered, not the room, wall, floor, curb or car around it. ' +
  'When several of the same thing are shown, name the group ("Set of 4 dining chairs", "Box of kids books", "Pile of scrap lumber"). ' +
  'When different things are bundled, name the bundle plainly ("Box of kitchen items", "Lot of garden tools") and list the main pieces in the description.',
  'title: a short plain name a neighbor would search for, 2 to 5 words, with material or color when obvious (for example "Oak 6-drawer dresser", "Black office chair", "Kids bike with training wheels"). ' +
  'Use everyday words, not catalog or brand names; no "free", prices, emojis or ALL CAPS.',
  'category: the best fit. furniture = chairs, sofas, tables, desks, beds, mattresses, dressers, shelves, cabinets. ' +
  'appliances = fridges, washers, dryers, stoves, microwaves, dishwashers, AC units, dehumidifiers, vacuums. ' +
  'electronics = TVs, computers, monitors, printers, speakers, phones, game consoles, cables. ' +
  'home = lamps, rugs, mirrors, curtains, decor, dishes, cookware, small kitchen items, bedding, storage bins. ' +
  'kids = cribs, strollers, car seats, high chairs, baby gear (toys go in toys). clothing = clothes, shoes, bags. ' +
  'books = books, magazines, records, DVDs. sports = bikes, exercise equipment, balls, camping and fishing gear. ' +
  'tools = hand and power tools, ladders, toolboxes, workbenches. garden = mowers, planters, pots, hoses, patio furniture, grills, firewood, plants. ' +
  'building = lumber, bricks, pavers, tiles, doors, windows, pipe, fencing, scrap metal, leftover paint and supplies. ' +
  'toys = toys, games, puzzles, stuffed animals, kids play sets. other = only when nothing above fits.',
  'description: one or two friendly sentences on what it is and anything visible worth knowing (size compared to things around it, color, damage, stains, missing parts). ' +
  'Do not invent brands, models, measurements, ages or that it works; only say what the photo shows.',
  'tags: 5 to 10 lower-case search words and synonyms people might type, singular and plural where people use both (for "dresser": dresser, chest of drawers, bureau, drawers, bedroom, furniture, wood).',
  'condition: your best guess from the photo. like_new = no visible wear. good = light normal wear. fair = clear wear, scratches or stains but usable. ' +
  'needs_work = broken or missing parts that need fixing. for_parts = clearly broken, rusted through or only useful for parts or scrap. When unsure, pick good.',
  'allowed: false only when the photo shows nudity or sexual content, graphic violence, weapons or ammunition, drugs or drug gear, alcohol or tobacco, medicine, ' +
  'animals or people offered as the item, a screenshot or picture of text instead of a real item, or contains no item at all; then give a short, polite reason. ' +
  'A person or pet just standing near the item is fine. Kitchen knives, tools and sports gear are not weapons. A clean, catalog-style or plain-background photo of a real item is fine; do not refuse a photo for looking professional. Otherwise true.',
].join('\n');

/** Gemini vision. Tries `models` in order when one is busy. */
export function geminiJunkDetector(apiKey: string, fetchFn: typeof fetch = fetch, models = ['gemini-flash-latest', 'gemini-flash-lite-latest'], system = DETECT_SYSTEM): JunkDetector {
  return {
    async detect(jpegBase64) {
      let last: unknown;
      for (const model of models) {
        try {
          const res = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: jpegBase64 } }, { text: 'What is being given away here?' }] }],
              generationConfig: { responseMimeType: 'application/json', responseSchema: DETECT_SCHEMA, temperature: 0.2, maxOutputTokens: 1024 },
            }),
            signal: AbortSignal.timeout(20_000),
          });
          if (!res.ok) throw Object.assign(new Error(`Gemini ${res.status}`), { status: res.status });
          const out = await res.json();
          const text = (out?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string; thought?: boolean }) => (p.thought ? '' : p.text ?? '')).join('');
          return cleanDetection(JSON.parse(text || '{}'));
        } catch (err) {
          last = err;
          const status = (err as { status?: number }).status;
          if (status && status !== 429 && status < 500) break;
        }
      }
      throw last;
    },
  };
}

export function cleanDetection(raw: unknown): JunkDetection {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Body;
  return {
    allowed: r.allowed !== false,
    ...(r.allowed === false ? { reason: str(r.reason, 200) || undefined } : {}),
    title: str(r.title, 80),
    category: asCategory(r.category) ?? 'other',
    description: longStr(r.description, 600),
    tags: cleanTags(r.tags),
    condition: asCondition(r.condition),
  };
}
