// "Delete my <app> data" vs "Delete everything": `node --test supabase/tests/appData.test.ts`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appDataRoute, SHARED_APPS, type AppDataDeps } from '../functions/_shared/appData.ts';

function fake() {
  const calls: string[] = [];
  const forget = Object.fromEntries(SHARED_APPS.map((a) => [a, async (u: string) => { calls.push(`${a}:${u}`); }])) as AppDataDeps['forget'];
  const deps: AppDataDeps = { forget, deleteSignIn: async (u) => { calls.push(`signin:${u}`); } };
  return { calls, deps };
}

test('one app deletes only its own data and keeps the sign-in', async () => {
  const { calls, deps } = fake();
  const r = await appDataRoute('u1', deps, 'DELETE', ['me', 'apps', 'playoffs']);
  assert.equal(r!.status, 200);
  assert.deepEqual(calls, ['playoffs:u1']);
  assert.equal((await appDataRoute('u1', deps, 'DELETE', ['me', 'apps', 'talkshops']))!.status, 404);
});

test('delete everything clears every app before the sign-in', async () => {
  const { calls, deps } = fake();
  assert.equal((await appDataRoute('u1', deps, 'DELETE', ['me', 'account']))!.status, 200);
  assert.deepEqual(calls, [...SHARED_APPS.map((a) => `${a}:u1`), 'signin:u1']);
});

test('the sign-in stays when an app fails to clear', async () => {
  const { calls, deps } = fake();
  deps.forget.curbsy = async () => { throw new Error('db down'); };
  await assert.rejects(appDataRoute('u1', deps, 'DELETE', ['me', 'account']));
  assert.ok(!calls.includes('signin:u1'));
});

test('needs sign-in and DELETE; other paths pass through', async () => {
  const { deps } = fake();
  assert.equal((await appDataRoute(null, deps, 'DELETE', ['me', 'account']))!.status, 401);
  assert.equal((await appDataRoute('u1', deps, 'GET', ['me', 'account']))!.status, 405);
  assert.equal(await appDataRoute('u1', deps, 'DELETE', ['junk', 'account']), null);
});
