// Curbsy phone check: a 6-digit code by text proves a real phone number, which earns the "✓ Verified" badge.
// Only a salted hash of the number is kept (never the number itself), so one phone can back one account and a
// banned person can't come back by checking the same phone on a new account.

/** Sends and checks codes. Twilio Verify picks the sending number, writes the text and expires the code. */
export interface PhoneVerifier {
  start(e164: string): Promise<void>;
  /** True when the code is right and not expired. */
  check(e164: string, code: string): Promise<boolean>;
}

const NON_US_AREA = new Set(['242','246','264','268','284','345','441','473','649','658','664','721','758','767','784','809','829','849','868','869','876']);

/** US and Canada numbers only (texts abroad cost much more and are the usual target of SMS-pumping fraud). */
export function usPhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let d = raw.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
  if (d.length !== 10) return null;
  // Area code and exchange can't start with 0 or 1; 555-01xx are fake numbers.
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d)) return null;
  // +1 also covers Caribbean countries and Bermuda, which bill as international and are SMS-pumping favorites.
  if (NON_US_AREA.has(d.slice(0, 3))) return null;
  return `+1${d}`;
}

/** "(•••) •••-1234": the only part of a number the app ever shows back. */
export const phoneTail = (e164: string) => `•••-${e164.slice(-4)}`;

export async function phoneHash(e164: string, pepper: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`curbsy-phone:${pepper}:${e164}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Twilio Verify (https://www.twilio.com/docs/verify/api). Off (null) until all three secrets are set. */
export function twilioVerifier(
  accountSid: string | undefined, authToken: string | undefined, serviceSid: string | undefined, fetchFn: typeof fetch = fetch,
): PhoneVerifier | null {
  if (!accountSid || !authToken || !serviceSid) return null;
  const base = `https://verify.twilio.com/v2/Services/${encodeURIComponent(serviceSid)}`;
  const send = (path: string, form: Record<string, string>) => fetchFn(`${base}/${path}`, {
    method: 'POST',
    headers: { authorization: `Basic ${btoa(`${accountSid}:${authToken}`)}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString(),
    signal: AbortSignal.timeout(15_000),
  });
  return {
    async start(to) {
      const res = await send('Verifications', { To: to, Channel: 'sms' });
      if (!res.ok) throw Object.assign(new Error(`Twilio ${res.status}`), { status: res.status, detail: await res.text().catch(() => '') });
    },
    async check(to, code) {
      const res = await send('VerificationCheck', { To: to, Code: code });
      // 404: no code waiting (expired, used, or too many tries).
      if (res.status === 404) return false;
      if (!res.ok) throw Object.assign(new Error(`Twilio ${res.status}`), { status: res.status });
      const out = await res.json().catch(() => ({}));
      return out?.status === 'approved';
    },
  };
}
