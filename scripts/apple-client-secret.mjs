// Makes the "client secret" Supabase needs for Sign in with Apple on the websites: a JWT signed with the
// Sign in with Apple key (.p8). Apple accepts at most 6 months, so the deploy makes a fresh one every run.
// Env: APPLE_TEAM_ID, APPLE_SIGNIN_KEY_ID, APPLE_SIGNIN_KEY_P8, APPLE_SIGNIN_SERVICES_ID. Prints only the token.
import { createPrivateKey, sign } from 'node:crypto';

const { APPLE_TEAM_ID: team, APPLE_SIGNIN_KEY_ID: kid, APPLE_SIGNIN_KEY_P8: p8, APPLE_SIGNIN_SERVICES_ID: sub } = process.env;
if (!team || !kid || !p8 || !sub) { console.error('Missing Apple sign-in secrets'); process.exit(1); }
const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const head = b64({ alg: 'ES256', kid: kid.trim() });
const body = b64({ iss: team.trim(), iat: now, exp: now + 180 * 24 * 3600, aud: 'https://appleid.apple.com', sub: sub.trim() });
const pem = p8.includes('BEGIN') ? p8.replace(/\\n/g, '\n').trim() : `-----BEGIN PRIVATE KEY-----\n${p8.trim()}\n-----END PRIVATE KEY-----`;
const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key: createPrivateKey(pem), dsaEncoding: 'ieee-p1363' });
process.stdout.write(`${head}.${body}.${sig.toString('base64url')}`);
