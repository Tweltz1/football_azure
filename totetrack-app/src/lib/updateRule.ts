// Which update prompt to show (appUpdate.ts). No React Native imports, so the tests can load it.
export type AppVersionInfo = {
  id?: number;
  name?: string;
  url?: string;
  store?: string | null;
  storeMinOs?: string | null;
  released?: string | null;
  minimum?: string;
  message?: string;
};
export type Seen = { version?: string; at?: number; count?: number };

const DAY = 24 * 60 * 60 * 1000;
const MAX_OPTIONAL = 3;

/** Compares version strings like "1.0.2" and "1.1". Negative when a < b. */
export function compareVersions(a: string, b: string): number {
  const pa = String(a || '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** 'required', 'optional' or null. */
export function updateToShow(
  info: AppVersionInfo | null | undefined,
  current: string,
  osVersion: string,
  seen: Seen | null | undefined,
  now: number,
): 'required' | 'optional' | null {
  if (!info || !current || !info.store) return null;
  if (info.storeMinOs && osVersion && compareVersions(osVersion, info.storeMinOs) < 0) return null;
  if (info.minimum && compareVersions(current, info.minimum) < 0 && compareVersions(info.store, info.minimum) >= 0) return 'required';
  if (compareVersions(info.store, current) <= 0) return null;
  const released = Date.parse(info.released || '');
  if (Number.isFinite(released) && now - released < DAY) return null;
  const s = seen || {};
  if (s.version === info.store && ((Number(s.count) || 0) >= MAX_OPTIONAL || now - (Number(s.at) || 0) < DAY)) return null;
  return 'optional';
}
