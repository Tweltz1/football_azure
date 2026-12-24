// League Pass and team packs: bought with the App Store in the iPhone app (StorePlugin in
// ios-playoff-app/ios/App/App/PlayoffViewController.swift), checked and kept by the server (POST playoff/purchases).
// The website shows what someone owns and lets them use it, but only the app sells.
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../api';
import { inPlayoffApp } from '../../playoffapp/native';
import { PACKS } from './packPics';

export const PASS_PRODUCT = 'com.weltzcraft.playoffs.leaguepass';
/** Shown until the App Store's own price (in the person's money) loads. */
const PRICES = { [PASS_PRODUCT]: '$9.99', ...Object.fromEntries(PACKS.map((p) => [p.product, '$1.99'])) };
const URL = `${API_BASE_URL}/playoff/purchases`;
const PASS_FOR = 'showdown-pass-league'; // the league a League Pass is being bought for, until the server has it

const Store = () => (inPlayoffApp() && typeof window !== 'undefined' && window.Capacitor?.Plugins?.Store) || null;
export const canBuy = () => !!Store();

const remember = (id) => { try { if (id) window.localStorage.setItem(PASS_FOR, id); else window.localStorage.removeItem(PASS_FOR); } catch (e) { /* private mode */ } };
const remembered = () => { try { return window.localStorage.getItem(PASS_FOR) || ''; } catch (e) { return ''; } };
const messageOf = (e, fallback) => (typeof e?.response?.data === 'string' && e.response.data.length < 200 && e.response.data) || e?.message || fallback;

/** Sends Apple's signed transactions to the server, then closes the ones it saved. */
async function send(transactions) {
  const { data } = await axios.post(URL, { transactions, leagueId: remembered() || undefined });
  if (data.done?.length) {
    remember('');
    await Store()?.finish({ ids: data.done }).catch(() => {});
  }
  publish(data);
  return data;
}

/**
 * Buys one product for the signed-in account. leagueId: the league a League Pass is for.
 * Resolves { status: 'purchased' | 'cancelled' | 'pending' | 'saving', passAdded?, note? }. 'saving' = Apple took the
 * payment but our server couldn't be reached; the app sends it again next time it opens.
 */
export async function buy(product, accountId, leagueId = '') {
  const s = Store();
  if (!s) throw new Error('This is sold in the iPhone app.');
  remember(leagueId);
  const r = await s.purchase({ id: product, account: accountId });
  if (r?.status !== 'purchased' || !r.jws) {
    if (r?.status !== 'pending') remember('');
    if (r?.status === 'failed') throw new Error("The App Store couldn't finish that. You weren't charged.");
    return { status: r?.status || 'cancelled' };
  }
  try {
    return { status: 'purchased', ...(await send([r.jws])) };
  } catch (e) {
    return { status: 'saving' };
  }
}

/** Uses a League Pass bought earlier that isn't on a league yet. */
export async function useSparePass(leagueId) {
  try {
    const { data } = await axios.post(URL, { useCredit: true, leagueId });
    publish(data);
    return data;
  } catch (e) { throw new Error(messageOf(e, 'The League Pass was not added. Try again.')); }
}

/** Account > Restore purchases. Resolves what the account owns, or null when this Apple ID has nothing to bring back. */
export async function restore() {
  const s = Store();
  if (!s) throw new Error('Open the iPhone app to restore purchases.');
  const list = (await s.restore())?.transactions || [];
  if (!list.length) return null;
  try { return await send(list); } catch (e) { throw new Error(messageOf(e, "Couldn't reach the server. Try again.")); }
}

/** App start: sends any purchase the server hasn't confirmed, and listens for late ones (Ask to Buy, another device). */
export function watchPurchases() {
  const s = Store();
  if (!s) return () => {};
  Promise.resolve(s.pending()).then((r) => { if (r?.transactions?.length) return send(r.transactions); return null; }).catch(() => {});
  const handle = s.addListener?.('transaction', ({ jws }) => { if (jws) send([jws]).catch(() => {}); });
  return () => { Promise.resolve(handle).then((h) => h?.remove?.()).catch(() => {}); };
}

// One copy of what this account owns, shared by every screen that asks.
let owned = null;
const watching = new Set();
function publish(data) {
  owned = { packs: data.packs || [], unusedPasses: data.unusedPasses || 0 };
  watching.forEach((fn) => fn(owned));
}

/** { packs, unusedPasses, ready, price(product), reload }. Pass false to skip loading (guests). */
export function useOwned(on = true) {
  const [mine, setMine] = useState(owned);
  const [prices, setPrices] = useState({});
  const reload = useCallback(() => axios.get(URL).then((r) => publish(r.data)).catch(() => {}), []);
  useEffect(() => {
    if (!on) return undefined;
    watching.add(setMine);
    reload();
    const s = Store();
    let live = true;
    if (s) Promise.resolve(s.products({ ids: Object.keys(PRICES) })).then((r) => { if (live) setPrices(Object.fromEntries((r?.products || []).map((p) => [p.id, p.price]))); }).catch(() => {});
    return () => { live = false; watching.delete(setMine); };
  }, [on, reload]);
  return { packs: mine?.packs || [], unusedPasses: mine?.unusedPasses || 0, ready: !!mine, price: (id) => prices[id] || PRICES[id], reload };
}
