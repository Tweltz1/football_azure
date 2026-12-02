// Apple DeviceCheck for Curbsy: Apple keeps two bits per iPhone for us, which survive deleting the app AND erasing
// the phone. Curbsy uses bit0 = "this iPhone belongs to a banned account". A valid token also proves the request came
// from Curbsy on a real iPhone (not a script faking the X-Curbsy-Device header).
// Needs a key from developer.apple.com > Keys with "DeviceCheck" ticked. Off (null) without one.
import { apnsJwt } from './applePush.ts';

export interface DeviceChecker {
  /** null: Apple refused the token (fake or broken). Otherwise whether the banned bit is set. */
  banned(token: string): Promise<boolean | null>;
  markBanned(token: string): Promise<void>;
}

export function appleDeviceChecker(
  cfg: { keyId?: string; teamId?: string; privateKey?: string },
  fetchFn: typeof fetch = fetch,
): DeviceChecker | null {
  if (!cfg.keyId || !cfg.teamId || !cfg.privateKey) return null;
  let jwt: { value: string; at: number } | null = null;
  const auth = async () => {
    const now = new Date();
    if (!jwt || now.getTime() - jwt.at > 50 * 60_000) jwt = { value: await apnsJwt(cfg.keyId!, cfg.teamId!, cfg.privateKey!, now), at: now.getTime() };
    return jwt.value;
  };
  // TestFlight and App Store builds use production; Xcode debug builds use development (tried when production says the token is bad).
  const hosts = ['https://api.devicecheck.apple.com', 'https://api.development.devicecheck.apple.com'];
  const call = async (path: string, token: string, extra: Record<string, unknown> = {}) => {
    let last: Response | null = null;
    for (const host of hosts) {
      const res = await fetchFn(`${host}/v1/${path}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${await auth()}`, 'content-type': 'application/json' },
        body: JSON.stringify({ device_token: token, transaction_id: crypto.randomUUID(), timestamp: Date.now(), ...extra }),
        signal: AbortSignal.timeout(10_000),
      });
      if (res.status !== 400) return res;
      last = res;
    }
    return last!;
  };
  return {
    async banned(token) {
      const res = await call('query_two_bits', token);
      if (res.status === 400) return null;
      if (!res.ok) throw Object.assign(new Error(`DeviceCheck ${res.status}`), { status: res.status });
      const text = await res.text();
      // A phone we never marked answers with plain text ("Failed to find bit state").
      try { return JSON.parse(text)?.bit0 === true; } catch { return false; }
    },
    async markBanned(token) {
      const res = await call('update_two_bits', token, { bit0: true });
      if (!res.ok) throw Object.assign(new Error(`DeviceCheck ${res.status}`), { status: res.status });
    },
  };
}
