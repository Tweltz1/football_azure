import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { StoreEntitlement, StoreProduct, ToteNative } from '../../modules/tote-native';
import { useAuth } from './auth';
import { useHousehold } from './household';
import { supabase } from './supabase';
import { useTotes } from './store';

/**
 * ToteTrack Pro: the first FREE_TOTE_LIMIT totes are free, Pro allows any number. Snap to add (naming
 * what's in a tote from a photo) is a Pro feature with FREE_SNAPS tries for everyone.
 * Nobody ever loses a tote. Without Pro and over the limit, only making another new one asks for Pro,
 * except for accounts that once had Pro (Tyler, 2026-12-19): there FREE_TOTE_LIMIT totes picked once
 * (or the oldest ones until then) stay fully usable, and the rest show only their name until Pro is
 * back ("locked"). Nothing is deleted. The pick is stored by totetrack_keep_* in tools/setup_supabase.py. Change the numbers here; prices live in App Store Connect.
 */
export const FREE_TOTE_LIMIT = 5;
export const FREE_SNAPS = 5;
export const PRO_PRODUCTS = {
  monthly: 'com.tweltz1.totetrack.pro.monthly',
  yearly: 'com.tweltz1.totetrack.pro.yearly',
} as const;
const PRO_IDS: string[] = Object.values(PRO_PRODUCTS);

/** Shown before the App Store answers (and in builds without StoreKit). */
export const FALLBACK_PRICES = { monthly: '$1.99', yearly: '$19.99' };

export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
export const PRIVACY_URL = 'https://weltzcraft.com/totetrack/privacy';
export const MANAGE_URL = 'https://apps.apple.com/account/subscriptions';

const CACHE_KEY = 'totetrack.pro.v1';
const SNAPS_KEY = 'totetrack.snapsUsed.v1';
const EVER_PRO_KEY = 'totetrack.everPro.v1';
const keepKey = (uid: string) => `totetrack.keep.${uid}`;

/** What the server says about locked totes (totetrack_keep_info). */
type KeepInfo = { hadPro: boolean; proActive: boolean; keep: string[] | null; canPick: boolean };

type Cached = { productId: string; expires: number };

type Pro = {
  /** Has an active ToteTrack Pro subscription. */
  isPro: boolean;
  /** Not subscribed, but in a Pro member's household, so Pro limits don't apply. */
  householdPro: boolean;
  /** Which plan, when Pro. */
  plan?: string;
  /** False until the first App Store check (cached status is used meanwhile). */
  checked: boolean;
  /** True while there's room for another tote (Pro, or under the free limit). */
  canAddTote: boolean;
  /** Free totes left, or null with Pro. */
  freeLeft: number | null;
  /** True while Snap to add can run (Pro, or free tries left). */
  canSnap: boolean;
  /** Free Snap to add tries left, or null with Pro. */
  freeSnapsLeft: number | null;
  /** Counts one free Snap to add try. */
  usedSnap: () => void;
  products: StoreProduct[];
  /** False in builds without the native module (Expo Go, web). */
  available: boolean;
  buy: (productId: string) => Promise<'purchased' | 'pending' | 'cancelled'>;
  restore: () => Promise<boolean>;
  /** Opens Apple's promo code sheet. True when Pro is on afterwards (a slow code still turns it on later). */
  redeem: () => Promise<boolean>;
  /** True when some totes are locked: Pro has ended and there are more totes than the free limit. */
  lockOn: boolean;
  /** Locked totes show only their name; their items, photos and notes wait for Pro. */
  isLocked: (toteId: string) => boolean;
  /** The totes that stay fully usable while locked. */
  keptIds: string[];
  /** True when the 5 kept totes may still be chosen (once, by the account owner). */
  canPick: boolean;
  /** Saves the one-time pick of kept totes. */
  pick: (ids: string[]) => Promise<void>;
  /** Tells the server about this Apple ID's Pro now (before making an invite code). */
  sync: () => Promise<void>;
  /** False in builds without the promo code sheet. */
  canRedeem: boolean;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Pro | null>(null);

function activeOf(list: StoreEntitlement[]): Cached | null {
  const now = Date.now();
  const e = list.find((x) => PRO_IDS.includes(x.productId) && (x.expires === 0 || x.expires > now));
  return e ? { productId: e.productId, expires: e.expires } : null;
}

export function ProProvider({ children }: { children: ReactNode }) {
  const { totes } = useTotes();
  const household = useHousehold();
  const [active, setActive] = useState<Cached | null>(null);
  const [checked, setChecked] = useState(!ToteNative);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const answered = useRef(false);
  const [snapsUsed, setSnapsUsed] = useState(0);
  const { session } = useAuth();
  const uid = session?.user.id;
  const householdRefresh = useRef(household.refresh);
  useEffect(() => {
    householdRefresh.current = household.refresh;
  }, [household.refresh]);
  const loadKey = useRef<() => Promise<void>>(async () => {});
  const lastList = useRef<StoreEntitlement[]>([]);
  const told = useRef('');
  const [everPro, setEverPro] = useState(false);
  const [keepState, setKeepState] = useState<{ uid?: string; info: KeepInfo | null }>({ info: null });
  const keepInfo = keepState.uid === uid ? keepState.info : null;

  const loadKeep = useCallback(async () => {
    if (!uid) return;
    const { data, error } = await supabase.rpc('totetrack_keep_info');
    if (error || !data) return;
    setKeepState({ uid, info: data as KeepInfo });
    AsyncStorage.setItem(keepKey(uid), JSON.stringify(data)).catch(() => {});
  }, [uid]);

  useEffect(() => {
    AsyncStorage.getItem(EVER_PRO_KEY).then((v) => v === '1' && setEverPro(true)).catch(() => {});
  }, []);
  useEffect(() => {
    loadKey.current = loadKeep;
  }, [loadKeep]);
  useEffect(() => {
    if (!uid) return;
    AsyncStorage.getItem(keepKey(uid))
      .then((raw) => {
        const c = raw ? (JSON.parse(raw) as KeepInfo) : null;
        if (c) setKeepState((cur) => (cur.uid === uid && cur.info ? cur : { uid, info: c }));
      })
      .catch(() => {})
      .finally(() => loadKeep().catch(() => {}));
    const sub = AppState.addEventListener('change', (st) => st === 'active' && loadKeep().catch(() => {}));
    return () => sub.remove();
  }, [uid, loadKeep]);
  // Remembered on this phone too, so locking still applies when signed out.
  useEffect(() => {
    if (active) AsyncStorage.setItem(EVER_PRO_KEY, '1').catch(() => {});
  }, [active]);

  // Household sharing goes by what the server knows: send Apple's signed Pro transactions to it
  // (checked there against Apple's signature), once per account and subscription renewal.
  const tell = useCallback(
    async (list: StoreEntitlement[]) => {
      const jws = list.filter((x) => PRO_IDS.includes(x.productId) && x.jws).map((x) => x.jws as string);
      if (!uid || !jws.length) return;
      const key = uid + '|' + jws.join('|');
      if (told.current === key) return;
      const { error } = await supabase.functions.invoke('api/totetrack/pro', { body: { transactions: jws } });
      if (error) return;
      told.current = key;
      await householdRefresh.current().catch(() => {});
      await loadKey.current().catch(() => {});
    },
    [uid],
  );

  useEffect(() => {
    if (uid && lastList.current.length) tell(lastList.current).catch(() => {});
  }, [uid, tell]);

  const apply = useCallback((list: StoreEntitlement[]) => {
    lastList.current = list;
    tell(list).catch(() => {});
    const a = activeOf(list);
    answered.current = true;
    setActive(a);
    setChecked(true);
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(a)).catch(() => {});
    return a;
  }, [tell]);

  const refresh = useCallback(async () => {
    if (!ToteNative) return;
    try {
      apply(await ToteNative.storeEntitlements());
    } catch {
      setChecked(true);
    }
  }, [apply]);

  useEffect(() => {
    // The last known status first, so Pro works offline; StoreKit's answer replaces it.
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        const c = raw ? (JSON.parse(raw) as Cached | null) : null;
        if (!answered.current && c && (c.expires === 0 || c.expires > Date.now())) setActive(c);
      })
      .catch(() => {});
    AsyncStorage.getItem(SNAPS_KEY)
      .then((raw) => setSnapsUsed(Number(raw) || 0))
      .catch(() => {});
    ToteNative?.storeEntitlements()
      .then(apply)
      .catch(() => setChecked(true));
    ToteNative?.storeProducts(PRO_IDS)
      .then((p) => setProducts([...p].sort((a, b) => a.priceValue - b.priceValue)))
      .catch(() => {});
    const app = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    const store = ToteNative?.addListener?.('onPurchasesChanged', () => refresh());
    return () => {
      app.remove();
      store?.remove();
    };
  }, [refresh, apply]);

  const value = useMemo<Pro>(() => {
    const isPro = !!active;
    // One Pro subscription covers the household: people who joined it get unlimited totes and Snap to add,
    // but only while the owner's Pro is active (the server checks it from the owner's Apple receipt).
    const covered = isPro || (household.role === 'member' && household.ownerPro);
    // Locked mode only for accounts (or phones) that once had Pro; free accounts keep their older totes.
    const lockOn = !covered && checked && (!!keepInfo?.hadPro || everPro || !!active) && totes.length > FREE_TOTE_LIMIT;
    const keptIds = keepInfo?.keep?.length
      ? keepInfo.keep
      : [...totes].sort((a, b) => a.createdAt - b.createdAt).slice(0, FREE_TOTE_LIMIT).map((x) => x.id);
    const kept = new Set(keptIds);
    return {
      lockOn,
      isLocked: (id) => lockOn && !kept.has(id),
      keptIds,
      canPick: lockOn && !!keepInfo?.canPick,
      pick: async (ids) => {
        const { data, error } = await supabase.rpc('totetrack_keep_choose', { ids });
        if (error) throw new Error(error.message);
        setKeepState({ uid, info: data as KeepInfo });
        if (uid) AsyncStorage.setItem(keepKey(uid), JSON.stringify(data)).catch(() => {});
      },
      isPro,
      householdPro: !isPro && covered,
      plan: isPro ? active?.productId : undefined,
      checked,
      canAddTote: covered || totes.length < FREE_TOTE_LIMIT,
      freeLeft: covered ? null : Math.max(0, FREE_TOTE_LIMIT - totes.length),
      canSnap: covered || snapsUsed < FREE_SNAPS,
      freeSnapsLeft: covered ? null : Math.max(0, FREE_SNAPS - snapsUsed),
      usedSnap: () => {
        if (covered) return;
        setSnapsUsed((n) => {
          AsyncStorage.setItem(SNAPS_KEY, String(n + 1)).catch(() => {});
          return n + 1;
        });
      },
      products,
      available: !!ToteNative,
      buy: async (productId) => {
        if (!ToteNative) throw new Error('Subscriptions work in the App Store version of ToteTrack.');
        const r = await ToteNative.storePurchase(productId);
        if (r === 'purchased') await refresh();
        return r;
      },
      restore: async () => {
        if (!ToteNative) return false;
        return !!apply(await ToteNative.storeRestore());
      },
      redeem: async () => {
        if (!ToteNative?.storeRedeemCode) throw new Error('Update ToteTrack from the App Store to use a promo code.');
        return !!apply(await ToteNative.storeRedeemCode());
      },
      canRedeem: !!ToteNative?.storeRedeemCode,
      sync: async () => {
        if (!ToteNative) return;
        const list = await ToteNative.storeEntitlements();
        apply(list);
        told.current = '';
        await tell(list);
      },
      refresh,
    };
  }, [active, checked, totes, snapsUsed, products, refresh, apply, tell, household.role, household.ownerPro, keepInfo, everPro, uid]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePro(): Pro {
  const p = useContext(Ctx);
  if (!p) throw new Error('usePro must be used inside ProProvider');
  return p;
}
