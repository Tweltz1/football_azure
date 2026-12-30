// Junk App storage on Supabase: the junk_* tables, the junk_search function and the junk-photos bucket.

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.49.4';
import type { JunkItem, JunkMessage, JunkPhotos, JunkStore, JunkWant } from '../_shared/junk.ts';
import { distanceKm } from '../_shared/junk.ts';
import { COMP_FOREVER, COMP_PRODUCT, type JunkPartner, type JunkPlus, type JunkSaved } from '../_shared/junkPlus.ts';
import type { JunkRain, RainStore } from '../_shared/junkRain.ts';
import type { JunkClaim } from '../_shared/junkClaims.ts';

interface ClaimDb {
  id: string; item_id: string; owner_id: string; claimer_id: string; claimer_name: string; shared: boolean; piece_ids?: string[]; status: string; reason: string;
  start_km: number; best_km: number; best_at: string; last_km: number; last_ping_at: string; created_at: string;
  deadline_at: string; hold_until?: string | null; extra_min?: number; ask_min?: number | null; asked_at?: string | null; arrived_at: string | null; ended_at: string | null;
}
const claimRow = (r: ClaimDb): JunkClaim => ({
  id: r.id, itemId: r.item_id, ownerId: r.owner_id, claimerId: r.claimer_id, claimerName: r.claimer_name, shared: !!r.shared, pieceIds: r.piece_ids ?? [],
  status: r.status as JunkClaim['status'], reason: r.reason, startKm: r.start_km, bestKm: r.best_km, bestAt: r.best_at,
  lastKm: r.last_km, lastPingAt: r.last_ping_at, createdAt: r.created_at, deadlineAt: r.deadline_at, holdUntil: r.hold_until ?? null,
  extraMin: r.extra_min ?? 0, askMin: r.ask_min ?? null, askedAt: r.asked_at ?? null,
  arrivedAt: r.arrived_at, endedAt: r.ended_at,
});
const claimDb = (c: JunkClaim): ClaimDb => ({
  id: c.id, item_id: c.itemId, owner_id: c.ownerId, claimer_id: c.claimerId, claimer_name: c.claimerName, shared: c.shared, piece_ids: c.pieceIds, status: c.status,
  reason: c.reason, start_km: c.startKm, best_km: c.bestKm, best_at: c.bestAt, last_km: c.lastKm, last_ping_at: c.lastPingAt,
  created_at: c.createdAt, deadline_at: c.deadlineAt, hold_until: c.holdUntil ?? null,
  extra_min: c.extraMin ?? 0, ask_min: c.askMin ?? null, asked_at: c.askedAt ?? null, arrived_at: c.arrivedAt, ended_at: c.endedAt,
});
const OPEN = ['active', 'arrived'];

interface ItemDb {
  id: string; owner_id: string; owner_name: string; title: string; description: string; category: string; tags: string[];
  condition: string; pickup: string; photos: string[]; lat: number; lng: number; status: string; ai_detected: boolean; first_come?: boolean; pieces?: JunkItem['pieces']; private_spot?: string; handoff?: string;
  pin_lat?: number | null; pin_lng?: number | null; place_name?: string; outside?: boolean | null; covered_at?: string | null;
  reports: number; search_text: string; created_at: string; updated_at: string;
}
interface MessageDb { id: string; item_id: string; from_id: string; to_id: string; from_name: string; body: string; created_at: string; read_at: string | null; edited_at?: string | null; unsent_at?: string | null }

const itemRow = (r: ItemDb): JunkItem => ({
  id: r.id, ownerId: r.owner_id, ownerName: r.owner_name, title: r.title, description: r.description,
  category: r.category as JunkItem['category'], tags: r.tags ?? [], condition: r.condition as JunkItem['condition'],
  pickup: r.pickup, photos: r.photos ?? [], lat: r.lat, lng: r.lng, status: r.status as JunkItem['status'],
  aiDetected: r.ai_detected, firstCome: !!r.first_come, pieces: Array.isArray(r.pieces) ? r.pieces : [], spot: r.private_spot ?? '', handoff: r.handoff === 'meet' ? 'meet' : 'porch',
  pinLat: r.pin_lat ?? null, pinLng: r.pin_lng ?? null, placeName: r.place_name ?? '', outside: r.outside ?? null, coveredAt: r.covered_at ?? null, reports: r.reports, searchText: r.search_text, createdAt: r.created_at, updatedAt: r.updated_at,
});
const itemDb = (i: JunkItem): ItemDb => ({
  id: i.id, owner_id: i.ownerId, owner_name: i.ownerName, title: i.title, description: i.description, category: i.category,
  tags: i.tags, condition: i.condition, pickup: i.pickup, photos: i.photos, lat: i.lat, lng: i.lng, status: i.status,
  ai_detected: i.aiDetected, first_come: !!i.firstCome, pieces: i.pieces, private_spot: i.spot ?? '', handoff: i.handoff ?? 'porch',
  pin_lat: i.pinLat ?? null, pin_lng: i.pinLng ?? null, place_name: i.placeName ?? '', outside: i.outside ?? null, covered_at: i.coveredAt ?? null, reports: i.reports, search_text: i.searchText, created_at: i.createdAt, updated_at: i.updatedAt,
});
const messageRow = (r: MessageDb): JunkMessage => ({
  id: r.id, itemId: r.item_id, fromId: r.from_id, toId: r.to_id, fromName: r.from_name, body: r.body, createdAt: r.created_at, readAt: r.read_at,
  editedAt: r.edited_at ?? null, unsentAt: r.unsent_at ?? null,
});

interface PlusDb { original_transaction_id: string; user_id: string; product_id: string; expires_at: string; environment: string; updated_at: string }
interface SavedDb { id: string; user_id: string; q: string; category: string | null; lat: number; lng: number; km: number; created_at: string; seen_at: string }
const savedRow = (r: SavedDb): JunkSaved => ({
  id: r.id, userId: r.user_id, q: r.q ?? '', category: (r.category || null) as JunkSaved['category'], lat: r.lat, lng: r.lng, km: r.km, createdAt: r.created_at, seenAt: r.seen_at,
});
interface PartnerDb { id: string; kind: string; name: string; blurb: string; phone: string; url: string; lat: number; lng: number; km: number; active: boolean }
const partnerRow = (r: PartnerDb): JunkPartner => ({
  id: r.id, kind: r.kind === 'sponsor' ? 'sponsor' : 'hauler', name: r.name, blurb: r.blurb ?? '', phone: r.phone ?? '', url: r.url ?? '',
  lat: r.lat, lng: r.lng, km: r.km, active: r.active,
});

interface WantDb { id: string; owner_id: string; owner_name: string; title: string; note: string; category: string; lat: number; lng: number; status: string; created_at: string }
const wantRow = (r: WantDb): JunkWant => ({
  id: r.id, ownerId: r.owner_id, ownerName: r.owner_name, title: r.title, note: r.note ?? '', category: r.category as JunkWant['category'],
  lat: r.lat, lng: r.lng, status: r.status === 'closed' ? 'closed' : 'open', createdAt: r.created_at,
});

export function createJunkStore(db: SupabaseClient): JunkStore {
  const must = <T>({ data, error }: { data: T; error: unknown }) => {
    if (error) throw error;
    return data;
  };
  return {
    async getItem(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const data = must(await db.from('junk_items').select('*').eq('id', id).maybeSingle());
      return data ? itemRow(data as ItemDb) : null;
    },
    async putItem(item) {
      must(await db.from('junk_items').upsert(itemDb(item)));
    },
    async deleteItem(id) {
      must(await db.from('junk_items').delete().eq('id', id));
    },
    async search(q) {
      const data = must(await db.rpc('junk_search', {
        p_lat: q.lat, p_lng: q.lng, p_km: q.km, p_words: q.words, p_category: q.category, p_sort: q.sort, p_since: q.since, p_limit: q.limit,
      })) as { item: ItemDb; km: number }[] | null;
      return (data ?? []).map((r) => ({ ...itemRow(r.item), km: r.km }));
    },
    async byOwner(ownerId) {
      const data = must(await db.from('junk_items').select('*').eq('owner_id', ownerId).order('updated_at', { ascending: false }).limit(200));
      return ((data ?? []) as ItemDb[]).map(itemRow);
    },
    async countItemsSince(ownerId, since) {
      const { count, error } = await db.from('junk_items').select('id', { count: 'exact', head: true }).eq('owner_id', ownerId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    async addReport(r) {
      const { error } = await db.from('junk_reports').insert({ id: r.id, item_id: r.itemId, reporter_id: r.reporterId, reason: r.reason, created_at: r.createdAt });
      if (error && (error as { code?: string }).code === '23505') return false; // already reported by this person
      if (error) throw error;
      return true;
    },
    async reportersOf(itemId) {
      const data = must(await db.from('junk_reports').select('reporter_id').eq('item_id', itemId).limit(100)) as { reporter_id: string }[] | null;
      return (data ?? []).map((r) => r.reporter_id);
    },
    async countReportsSince(reporterId, since) {
      const { count, error } = await db.from('junk_reports').select('id', { count: 'exact', head: true }).eq('reporter_id', reporterId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    async block(userId, blockedId, at) {
      must(await db.from('junk_blocks').upsert({ user_id: userId, blocked_id: blockedId, created_at: at }));
    },
    async blocked(userId) {
      const data = must(await db.from('junk_blocks').select('blocked_id').eq('user_id', userId));
      return ((data ?? []) as { blocked_id: string }[]).map((r) => r.blocked_id);
    },
    async addMessage(m) {
      must(await db.from('junk_messages').insert({
        id: m.id, item_id: m.itemId, from_id: m.fromId, to_id: m.toId, from_name: m.fromName, body: m.body, created_at: m.createdAt, read_at: m.readAt,
      }));
    },
    async updateMessage(m) {
      must(await db.from('junk_messages').update({ body: m.body, edited_at: m.editedAt ?? null, unsent_at: m.unsentAt ?? null }).eq('id', m.id).eq('from_id', m.fromId));
    },
    async messagesFor(userId, limit) {
      const data = must(await db.from('junk_messages').select('*').or(`from_id.eq.${userId},to_id.eq.${userId}`)
        .order('created_at', { ascending: false }).limit(limit));
      return ((data ?? []) as MessageDb[]).map(messageRow);
    },
    async markRead(userId, itemId, otherId, at) {
      must(await db.from('junk_messages').update({ read_at: at }).eq('to_id', userId).eq('item_id', itemId).eq('from_id', otherId).is('read_at', null));
    },
    async insertClaim(c) {
      const { error } = await db.from('junk_claims').insert(claimDb(c));
      if (error && (error as { code?: string }).code === '23505') return false; // item or person already has an open claim
      if (error) throw error;
      return true;
    },
    async updateClaim(c) {
      must(await db.from('junk_claims').update(claimDb(c)).eq('id', c.id));
    },
    async openClaimsForItems(itemIds) {
      if (!itemIds.length) return [];
      const data = must(await db.from('junk_claims').select('*').in('item_id', itemIds).in('status', OPEN));
      return ((data ?? []) as ClaimDb[]).map(claimRow);
    },
    async latestClaimForUser(userId) {
      const data = must(await db.from('junk_claims').select('*').eq('claimer_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle());
      return data ? claimRow(data as ClaimDb) : null;
    },
    async countClaimsSince(userId, since) {
      const { count, error } = await db.from('junk_claims').select('id', { count: 'exact', head: true }).eq('claimer_id', userId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    async lastEndedClaim(userId, itemId) {
      const data = must(await db.from('junk_claims').select('*').eq('claimer_id', userId).eq('item_id', itemId)
        .not('ended_at', 'is', null).order('ended_at', { ascending: false }).limit(1).maybeSingle());
      return data ? claimRow(data as ClaimDb) : null;
    },
    async countUploadsSince(userId, since) {
      const { count, error } = await db.from('junk_uploads').select('path', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    async logUpload(userId, path, at) {
      must(await db.from('junk_uploads').insert({ user_id: userId, path, created_at: at }));
    },
    async deleteUserData(userId) {
      const uploads = must(await db.from('junk_uploads').select('path').eq('user_id', userId)) as { path: string }[] | null;
      const items = must(await db.from('junk_items').select('photos').eq('owner_id', userId)) as { photos: string[] }[] | null;
      const paths = [...new Set([...(uploads ?? []).map((r) => r.path), ...(items ?? []).flatMap((r) => r.photos ?? [])])];
      must(await db.from('junk_items').delete().eq('owner_id', userId));
      must(await db.from('junk_messages').delete().or(`from_id.eq.${userId},to_id.eq.${userId}`));
      // Private copies of their edited/unsent chat messages are shared by every app, so "Delete everything" clears them.
      must(await db.from('junk_reports').delete().eq('reporter_id', userId));
      must(await db.from('junk_blocks').delete().or(`user_id.eq.${userId},blocked_id.eq.${userId}`));
      must(await db.from('junk_uploads').delete().eq('user_id', userId));
      must(await db.from('junk_claims').delete().or(`claimer_id.eq.${userId},owner_id.eq.${userId}`));
      must(await db.from('junk_reviews').delete().or(`reviewer_id.eq.${userId},subject_id.eq.${userId}`));
      must(await db.from('junk_feedback').delete().eq('user_id', userId));
      must(await db.from('junk_wants').delete().eq('owner_id', userId));
      must(await db.from('junk_label_fixes').delete().eq('user_id', userId));
      must(await db.from('junk_saved_searches').delete().eq('user_id', userId));
      must(await db.from('junk_push_tokens').delete().eq('user_id', userId));
      must(await db.from('push_log').delete().eq('app', 'curbsy').contains('user_ids', [userId]));
      must(await db.from('junk_free_alerts').delete().eq('user_id', userId));
      must(await db.from('junk_rain_told').delete().eq('user_id', userId));
      // Purchase records and sponsor/hauler taps go too (the privacy policy says so; Apple keeps its own billing record).
      must(await db.from('junk_plus').delete().eq('user_id', userId));
      must(await db.from('junk_tips').delete().eq('user_id', userId));
      must(await db.from('junk_partner_taps').update({ user_id: null }).eq('user_id', userId));
      // Phones stay on record when banned, so a deleted-and-remade account can't come back on the same phone.
      must(await db.from('junk_devices').delete().eq('user_id', userId).eq('banned', false));
      must(await db.from('junk_phone_sends').delete().eq('user_id', userId));
      // A ban outlives the account's data (a deleted account can't come back under the same id anyway).
      must(await db.from('junk_members').delete().eq('user_id', userId).is('banned_at', null));
      must(await db.from('junk_members').update({ name: '' }).eq('user_id', userId));
      return paths;
    },
    async member(userId) {
      const r = must(await db.from('junk_members').select('terms_at, terms_version, banned_at, joined_at, provider, strikes, ban_reason, name, phone_hash, phone_tail, phone_at, founder_no').eq('user_id', userId).maybeSingle()) as
        { terms_at: string | null; terms_version: number | null; banned_at: string | null; joined_at: string | null; provider: string | null; strikes: number | null; ban_reason: string | null; name: string | null; phone_hash: string | null; phone_tail: string | null; phone_at: string | null; founder_no: number | null } | null;
      return r ? {
        termsAt: r.terms_at, termsVersion: r.terms_version ?? 1, bannedAt: r.banned_at, joinedAt: r.joined_at, provider: r.provider, strikes: r.strikes ?? 0, banReason: r.ban_reason ?? '', name: r.name ?? '',
        phoneHash: r.phone_hash, phoneTail: r.phone_tail ?? '', phoneAt: r.phone_at, founderNo: r.founder_no,
      } : null;
    },
    async claimFounder(userId, slots) {
      return (must(await db.rpc('junk_claim_founder', { p_user: userId, p_slots: slots })) as number | null) ?? null;
    },
    async countPhoneSendsSince(q, since) {
      let query = db.from('junk_phone_sends').select('id', { count: 'exact', head: true }).gte('created_at', since);
      if (q.userId) query = query.eq('user_id', q.userId);
      if (q.phoneHash) query = query.eq('phone_hash', q.phoneHash);
      const { count, error } = await query;
      if (error) throw error;
      return count ?? 0;
    },
    async logPhoneSend(userId, phoneHash, at) {
      must(await db.from('junk_phone_sends').insert({ user_id: userId, phone_hash: phoneHash, created_at: at }));
    },
    async phoneOwners(phoneHash) {
      const rows = must(await db.from('junk_members').select('user_id, banned_at').eq('phone_hash', phoneHash).limit(20)) as
        { user_id: string; banned_at: string | null }[] | null;
      return (rows ?? []).map((r) => ({ userId: r.user_id, banned: !!r.banned_at }));
    },
    async setPhone(userId, phoneHash, tail, at) {
      must(await db.from('junk_members').upsert({ user_id: userId, phone_hash: phoneHash, phone_tail: tail, phone_at: at }, { onConflict: 'user_id' }));
    },
    async seeDevice(userId, deviceId, at, since) {
      must(await db.from('junk_devices').upsert({ device_id: deviceId, user_id: userId, seen_at: at }, { onConflict: 'device_id,user_id' }));
      const rows = must(await db.from('junk_devices').select('user_id, banned, seen_at').eq('device_id', deviceId).limit(100)) as
        { user_id: string; banned: boolean; seen_at: string }[] | null;
      return {
        banned: (rows ?? []).some((r) => r.banned),
        accounts: new Set((rows ?? []).filter((r) => r.seen_at >= since).map((r) => r.user_id)).size,
      };
    },
    async finishedPickups(userId) {
      const data = must(await db.from('junk_claims').select('*').eq('status', 'picked_up')
        .or(`claimer_id.eq.${userId},owner_id.eq.${userId}`).order('ended_at', { ascending: false }).limit(500)) as ClaimDb[] | null;
      return (data ?? []).map(claimRow);
    },
    async addReview(r) {
      const { error } = await db.from('junk_reviews').insert({
        id: r.id, claim_id: r.claimId, item_id: r.itemId, reviewer_id: r.reviewerId, subject_id: r.subjectId, stars: r.stars, created_at: r.createdAt,
      });
      if (error && (error as { code?: string }).code === '23505') return false; // already rated this pickup
      if (error) throw error;
      return true;
    },
    async reviewedClaims(reviewerId) {
      const data = must(await db.from('junk_reviews').select('claim_id').eq('reviewer_id', reviewerId).limit(1000)) as { claim_id: string }[] | null;
      return (data ?? []).map((r) => r.claim_id);
    },
    async reviewsBy(reviewerId) {
      const data = must(await db.from('junk_reviews').select('claim_id, stars').eq('reviewer_id', reviewerId).limit(1000)) as { claim_id: string; stars: number }[] | null;
      return (data ?? []).map((r) => ({ claimId: r.claim_id, stars: r.stars }));
    },
    async rateSkipped(claimId, reviewerId, stars, at) {
      const data = must(await db.from('junk_reviews').update({ stars, created_at: at })
        .eq('claim_id', claimId).eq('reviewer_id', reviewerId).eq('stars', 0).select('id')) as { id: string }[] | null;
      return (data ?? []).length > 0;
    },
    async reviewsAbout(subjectId) {
      const data = must(await db.from('junk_reviews').select('reviewer_id, stars').eq('subject_id', subjectId).gt('stars', 0)
        .order('created_at', { ascending: false }).limit(2000)) as { reviewer_id: string; stars: number }[] | null;
      return (data ?? []).map((r) => ({ reviewerId: r.reviewer_id, stars: r.stars }));
    },
    async devicesOf(userId) {
      const data = must(await db.from('junk_devices').select('device_id').eq('user_id', userId).limit(50)) as { device_id: string }[] | null;
      return (data ?? []).map((r) => r.device_id);
    },
    async touchMember(userId, joinedAt, provider) {
      must(await db.from('junk_members').upsert({ user_id: userId, joined_at: joinedAt, provider }, { onConflict: 'user_id' }));
    },
    async setName(userId, name) {
      must(await db.from('junk_members').upsert({ user_id: userId, name }, { onConflict: 'user_id' }));
    },
    async acceptTerms(userId, at, version) {
      // Keeps any ban: only terms_at and terms_version are written on a conflict.
      must(await db.from('junk_members').upsert({ user_id: userId, terms_at: at, terms_version: version }, { onConflict: 'user_id' }));
    },
    async addFeedback(f) {
      must(await db.from('junk_feedback').insert({
        id: f.id, user_id: f.userId, user_name: f.userName, body: f.body, created_at: f.createdAt, kind: f.kind ?? 'contact', item_id: f.itemId ?? null,
        ...(f.aboutId ? { about_id: f.aboutId } : {}),
      }));
    },
    async myFeedback(userId) {
      const rows = must(await db.from('junk_feedback').select('id, body, kind, created_at, reply, replied_at').eq('user_id', userId)
        .order('created_at', { ascending: false }).limit(20)) as { id: string; body: string; kind: string; created_at: string; reply: string | null; replied_at: string | null }[] | null;
      return (rows ?? []).map((r) => ({ id: r.id, body: r.body, kind: r.kind ?? 'contact', createdAt: r.created_at, reply: r.reply ?? null, repliedAt: r.replied_at ?? null }));
    },
    async addWant(w) {
      must(await db.from('junk_wants').insert({
        id: w.id, owner_id: w.ownerId, owner_name: w.ownerName, title: w.title, note: w.note, category: w.category,
        lat: w.lat, lng: w.lng, status: w.status, created_at: w.createdAt,
      }));
    },
    async getWant(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const r = must(await db.from('junk_wants').select('*').eq('id', id).maybeSingle()) as WantDb | null;
      return r ? wantRow(r) : null;
    },
    async wantsNear(lat, lng, km, limit) {
      // A box around the spot, then the real distance. Wants close after 30 days on their own.
      const dLat = km / 111, dLng = km / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const rows = must(await db.from('junk_wants').select('*').eq('status', 'open').gte('created_at', since)
        .gte('lat', lat - dLat).lte('lat', lat + dLat).gte('lng', lng - dLng).lte('lng', lng + dLng)
        .order('created_at', { ascending: false }).limit(200)) as WantDb[] | null;
      return (rows ?? []).map((r) => ({ ...wantRow(r), km: distanceKm(lat, lng, r.lat, r.lng) })).filter((w) => w.km <= km).slice(0, limit);
    },
    async closeWant(id, at) {
      must(await db.from('junk_wants').update({ status: 'closed', closed_at: at }).eq('id', id));
    },
    async openWantsOf(ownerId, since) {
      const rows = must(await db.from('junk_wants').select('*').eq('owner_id', ownerId).eq('status', 'open').gte('created_at', since)
        .order('created_at', { ascending: false }).limit(20)) as WantDb[] | null;
      return (rows ?? []).map(wantRow);
    },
    async countWantsSince(ownerId, since) {
      const { count, error } = await db.from('junk_wants').select('id', { count: 'exact', head: true }).eq('owner_id', ownerId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    async countFeedbackSince(userId, since) {
      const { count, error } = await db.from('junk_feedback').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    async addLabelFix(f) {
      must(await db.from('junk_label_fixes').insert({
        id: f.id, user_id: f.userId, app: f.app, guess_label: f.guessLabel, guess_title: f.guessTitle, guess_source: f.guessSource,
        guess_confidence: f.guessConfidence, final_title: f.finalTitle, final_category: f.finalCategory, crop: f.crop, created_at: f.createdAt,
      }));
    },
    async countLabelFixesSince(userId, since) {
      const { count, error } = await db.from('junk_label_fixes').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', since);
      if (error) throw error;
      return count ?? 0;
    },
    // ---- Curbsy Plus, tips, saved searches, notifications, partners (junkPlus.ts) ----
    async plusRows(userId) {
      const data = must(await db.from('junk_plus').select('*').eq('user_id', userId)) as PlusDb[] | null;
      const rows: JunkPlus[] = (data ?? []).map((r) => ({
        userId: r.user_id, originalTransactionId: r.original_transaction_id, productId: r.product_id,
        expiresAt: r.expires_at, environment: r.environment, updatedAt: r.updated_at,
      }));
      // Free Plus given by Curbsy (junk_plus_comps); no expiry means it never runs out.
      const comp = must(await db.from('junk_plus_comps').select('expires_at, granted_at').eq('user_id', userId).maybeSingle()) as { expires_at: string | null; granted_at: string } | null;
      if (comp) {
        rows.push({
          userId, originalTransactionId: COMP_PRODUCT, productId: COMP_PRODUCT,
          expiresAt: comp.expires_at ? new Date(comp.expires_at).toISOString() : COMP_FOREVER, environment: 'Comp', updatedAt: comp.granted_at,
        });
      }
      return rows;
    },
    async savePlus(p: JunkPlus) {
      const prev = must(await db.from('junk_plus').select('user_id').eq('original_transaction_id', p.originalTransactionId).maybeSingle()) as { user_id: string } | null;
      if (prev && prev.user_id !== p.userId) return 'taken';
      must(await db.from('junk_plus').upsert({
        original_transaction_id: p.originalTransactionId, user_id: p.userId, product_id: p.productId,
        expires_at: p.expiresAt, environment: p.environment, updated_at: p.updatedAt,
      }));
      return 'ok';
    },
    async addTip(t) {
      const { error } = await db.from('junk_tips').insert({
        transaction_id: t.transactionId, user_id: t.userId, product_id: t.productId, environment: t.environment, created_at: t.createdAt,
      });
      if (error && (error as { code?: string }).code === '23505') return false;
      if (error) throw error;
      return true;
    },
    async countTips(userId) {
      const { count, error } = await db.from('junk_tips').select('transaction_id', { count: 'exact', head: true }).eq('user_id', userId);
      if (error) throw error;
      return count ?? 0;
    },
    async savedSearches(userId) {
      const data = must(await db.from('junk_saved_searches').select('*').eq('user_id', userId).order('created_at')) as SavedDb[] | null;
      return (data ?? []).map(savedRow);
    },
    async addSavedSearch(s) {
      must(await db.from('junk_saved_searches').insert({
        id: s.id, user_id: s.userId, q: s.q, category: s.category, lat: s.lat, lng: s.lng, km: s.km, created_at: s.createdAt, seen_at: s.seenAt,
      }));
    },
    async deleteSavedSearch(userId, id) {
      must(await db.from('junk_saved_searches').delete().eq('user_id', userId).eq('id', id));
    },
    async seeSavedSearch(userId, id, at) {
      must(await db.from('junk_saved_searches').update({ seen_at: at }).eq('user_id', userId).eq('id', id));
    },
    async savedSearchesNear(lat, lng) {
      // Saved searches reach at most 100 miles: a box that size around the spot, checked exactly by the caller.
      const dLat = 1.5, dLng = 1.5 / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
      const data = must(await db.from('junk_saved_searches').select('*')
        .gte('lat', lat - dLat).lte('lat', lat + dLat).gte('lng', lng - dLng).lte('lng', lng + dLng).limit(2000)) as SavedDb[] | null;
      return (data ?? []).map(savedRow);
    },
    async savePushToken(userId, token, sandbox, at) {
      must(await db.from('junk_push_tokens').upsert({ token, user_id: userId, sandbox, updated_at: at }));
    },
    async pushTokens(userIds) {
      if (!userIds.length) return [];
      const data = must(await db.from('junk_push_tokens').select('token, user_id, sandbox').in('user_id', userIds)) as { token: string; user_id: string; sandbox: boolean }[] | null;
      return (data ?? []).map((r) => ({ userId: r.user_id, token: r.token, sandbox: r.sandbox }));
    },
    async dropPushTokens(tokens) {
      if (tokens.length) must(await db.from('junk_push_tokens').delete().in('token', tokens));
    },
    async removePushToken(userId, token) {
      must(await db.from('junk_push_tokens').delete().eq('user_id', userId).eq('token', token));
    },
    async logAlert(userId, kind, phones, results) {
      must(await db.from('push_log').insert({
        app: 'curbsy', user_ids: [userId], title: kind, phones, accepted: results.filter((r) => r.status === 200).length,
        results: results.map((r) => ({ tail: r.token.slice(-6), status: r.status, ...(r.reason ? { reason: r.reason } : {}) })),
      }));
    },
    async partnersNear(kind, lat, lng) {
      const data = must(await db.from('junk_partners').select('*').eq('kind', kind).eq('active', true).limit(500)) as PartnerDb[] | null;
      void lat; void lng; // few rows; the caller checks each one's area
      return (data ?? []).map(partnerRow);
    },
    async getPartner(id) {
      const data = must(await db.from('junk_partners').select('*').eq('id', id).maybeSingle()) as PartnerDb | null;
      return data ? partnerRow(data) : null;
    },
    async logPartnerTap(t) {
      must(await db.from('junk_partner_taps').insert({ id: t.id, partner_id: t.partnerId, user_id: t.userId, item_id: t.itemId, created_at: t.createdAt }));
    },
    async itemsPostedBetween(from, to) {
      const data = must(await db.from('junk_items').select('*').eq('status', 'available')
        .gte('created_at', from).lt('created_at', to).order('created_at').limit(200)) as ItemDb[] | null;
      return (data ?? []).map(itemRow);
    },
    async usedFreeAlerts(userIds) {
      if (!userIds.length) return [];
      const data = must(await db.from('junk_free_alerts').select('user_id').in('user_id', userIds)) as { user_id: string }[] | null;
      return (data ?? []).map((r) => r.user_id);
    },
    async claimFreeAlert(userId, itemId, at) {
      const { error } = await db.from('junk_free_alerts').insert({ user_id: userId, item_id: itemId, sent_at: at });
      if (error && (error as { code?: string }).code === '23505') return false;
      if (error) throw error;
      return true;
    },
  };
}

interface RainDb { item_id: string; checked_at: string; wet_at: string | null; wet_clock: string; kind: string }

export function createRainStore(db: SupabaseClient): RainStore {
  return {
    async outdoorItems(since) {
      const data = must(await db.from('junk_items').select('*').in('status', ['available', 'pending']).neq('handoff', 'meet')
        .or('outside.is.null,outside.eq.true').gte('updated_at', since).order('created_at', { ascending: false }).limit(500)) as ItemDb[] | null;
      return (data ?? []).map(itemRow);
    },
    async rainFor(itemIds) {
      const out: JunkRain[] = [];
      // In batches, so the address of the request stays short.
      for (let i = 0; i < itemIds.length; i += 100) {
        const data = must(await db.from('junk_rain').select('item_id, checked_at, wet_at, wet_clock, kind').in('item_id', itemIds.slice(i, i + 100))) as RainDb[] | null;
        for (const r of data ?? []) {
          out.push({ itemId: r.item_id, checkedAt: r.checked_at, wet: r.wet_at ? { at: r.wet_at, clock: r.wet_clock, kind: r.kind === 'snow' ? 'snow' : 'rain' } : null });
        }
      }
      return out;
    },
    async saveRain(rows) {
      if (!rows.length) return;
      must(await db.from('junk_rain').upsert(rows.map((r) => ({
        item_id: r.itemId, checked_at: r.checkedAt, wet_at: r.wet?.at ?? null, wet_clock: r.wet?.clock ?? '', kind: r.wet?.kind ?? 'rain',
      }))));
    },
    async claimRainAlert(itemId, who, at, before) {
      const col = who === 'owner' ? 'owner_told_at' : 'neighbors_told_at';
      const data = must(await db.from('junk_rain').update({ [col]: at }).eq('item_id', itemId)
        .or(`${col}.is.null,${col}.lt.${before}`).select('item_id')) as unknown[] | null;
      return !!data?.length;
    },
    async claimRainTold(userId, at, before) {
      const data = must(await db.from('junk_rain_told').update({ told_at: at }).eq('user_id', userId).lt('told_at', before).select('user_id')) as unknown[] | null;
      if (data?.length) return true;
      const { error } = await db.from('junk_rain_told').insert({ user_id: userId, told_at: at });
      if (error && (error as { code?: string }).code === '23505') return false;
      if (error) throw error;
      return true;
    },
  };
}

export function createJunkPhotos(db: SupabaseClient, supabaseUrl: string): JunkPhotos {
  const bucket = 'junk-photos';
  const base = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/`;
  return {
    async put(path, jpeg) {
      const { error } = await db.storage.from(bucket).upload(path, jpeg, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (error) throw error;
    },
    async remove(paths) {
      if (!paths.length) return;
      const { error } = await db.storage.from(bucket).remove(paths);
      if (error) throw error;
    },
    url: (path) => base + path.split('/').map(encodeURIComponent).join('/'),
  };
}
