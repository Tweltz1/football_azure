// What Fantasy Playoff Showdown sells (App Store purchases made in the iPhone app), and the rules for each:
//
// - League Pass (consumable, one per league, paid by the organizer): draft room themes, extra-savage draft roasts,
//   the trophy case and the season recap video, for everyone in that league, every season it runs.
// - Team packs (one-time, kept by the buyer in every league): animated team pictures, a walk-up effect and a
//   Lock Screen card style. Everyone in the league sees them.
//
// Nothing here changes the game, and nothing that was free before is behind a purchase. The phone sends Apple-signed
// transactions, which are checked (appleJws.ts) before anything unlocks. The phone only finishes a transaction once
// the server says it handled it, so a dropped connection can't lose a purchase.

export const PLAYOFF_BUNDLE_ID = 'com.weltzcraft.playoffs';
export const PASS_PRODUCT = 'com.weltzcraft.playoffs.leaguepass';
export const PACKS = ['fire', 'ice', 'party'] as const;
export type PackId = typeof PACKS[number];
export const packProduct = (id: PackId) => `com.weltzcraft.playoffs.pack.${id}`;
const PACK_BY_PRODUCT = new Map<string, PackId>(PACKS.map((id) => [packProduct(id), id]));

/** Animated team pictures by pack (drawn in frontend/src/components/extras/packPics.js). */
export const PACK_BADGES: Record<PackId, string[]> = {
  fire: ['fire-ball', 'fire-pepper', 'fire-dragon', 'fire-volcano'],
  ice: ['ice-snowman', 'ice-penguin', 'ice-yeti', 'ice-ball'],
  party: ['party-disco', 'party-horn', 'party-popper', 'party-cup'],
};
export const packOfBadge = (badge: string): PackId | null => PACKS.find((p) => PACK_BADGES[p].includes(badge)) ?? null;
export const isPack = (v: string): v is PackId => (PACKS as readonly string[]).includes(v);

export const DRAFT_THEMES = ['lights', 'snow', 'chalk', 'throwback', 'turf'];

export interface Trophy { season: number; team: string; owner?: string; points?: number; last?: string }
export const MAX_TROPHIES = 40;

export interface PlayoffPurchase {
  transactionId: string; userId: string; productId: string; leagueId: string | null;
  environment: string; boughtAt: string;
}
export interface PurchaseStore {
  /** Saves a purchase once. 'taken' when that Apple transaction already belongs to another account; 'revoked' after a refund. */
  add(p: PlayoffPurchase): Promise<'ok' | 'taken' | 'revoked'>;
  get(transactionId: string): Promise<PlayoffPurchase | null>;
  /** This person's purchases that weren't refunded. */
  list(userId: string): Promise<PlayoffPurchase[]>;
  /** Uses an unused pass on a league; false when it is already used (so one pass can't cover two leagues). */
  claim(transactionId: string, leagueId: string): Promise<boolean>;
  /** Makes a used pass unused again (its league was deleted before its draft finished, or saving failed). */
  release(transactionId: string): Promise<void>;
  /** A refund (or a refund taken back). Returns the purchase, or null when it was never seen. */
  setRevoked(transactionId: string, at: string | null): Promise<PlayoffPurchase | null>;
}

export const packsIn = (rows: PlayoffPurchase[]): PackId[] => PACKS.filter((id) => rows.some((r) => PACK_BY_PRODUCT.has(r.productId) && PACK_BY_PRODUCT.get(r.productId) === id));

/** A verified Apple transaction as a purchase of ours, or why not. */
export function readTransaction(t: Record<string, unknown>, userId: string): { purchase: PlayoffPurchase } | { skip: 'other' | 'refunded' | 'account' } {
  const productId = String(t.productId ?? '');
  const isPass = productId === PASS_PRODUCT;
  if (t.bundleId !== PLAYOFF_BUNDLE_ID || (!isPass && !PACK_BY_PRODUCT.has(productId))) return { skip: 'other' };
  if (t.revocationDate) return { skip: 'refunded' };
  // Every purchase is tagged with the account that made it. A pass stays with that account. A pack may move to a new
  // account when the old one was deleted (the store answers 'taken' while another account still has it).
  const token = typeof t.appAccountToken === 'string' ? t.appAccountToken.toLowerCase() : '';
  if (isPass && token !== userId.toLowerCase()) return { skip: 'account' };
  const transactionId = String((isPass ? t.transactionId : t.originalTransactionId ?? t.transactionId) ?? '');
  if (!transactionId) return { skip: 'other' };
  const bought = Number(t.purchaseDate);
  return { purchase: { transactionId, userId, productId, leagueId: null, environment: String(t.environment ?? 'Production'), boughtAt: new Date(Number.isFinite(bought) && bought > 0 ? bought : Date.now()).toISOString() } };
}
