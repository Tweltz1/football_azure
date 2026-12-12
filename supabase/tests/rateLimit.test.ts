import test from 'node:test';
import assert from 'node:assert/strict';
import { API_RULES, checkApi, checkIp, Limiter } from '../functions/api/rateLimit.ts';

test('rate limit: allows up to max, then says when to come back', () => {
  const l = new Limiter();
  const rule = { max: 3, windowMs: 60_000 };
  assert.equal(l.take('a', rule, 0), 0);
  assert.equal(l.take('a', rule, 1), 0);
  assert.equal(l.take('a', rule, 2), 0);
  assert.equal(l.take('a', rule, 30_000), 30);
  assert.equal(l.take('b', rule, 30_000), 0, 'other keys are separate');
  assert.equal(l.take('a', rule, 60_000), 0, 'a new window starts fresh');
});

test('rate limit: memory stays bounded', () => {
  const l = new Limiter(100);
  for (let i = 0; i < 1000; i++) l.take('k' + i, { max: 5, windowMs: 60_000 }, i * 100);
  assert.ok(l.size <= 100);
});

test('rate limit: floods from one network are stopped', () => {
  const l = new Limiter();
  for (let i = 0; i < API_RULES.ipAll.max; i++) assert.equal(checkIp(l, '1.2.3.4', 1000), null);
  assert.ok(checkIp(l, '1.2.3.4', 1000));
  assert.equal(checkIp(l, '5.6.7.8', 1000), null);
});

test('rate limit: chat spam is slowed, reads are not', () => {
  const l = new Limiter();
  for (let i = 0; i < API_RULES.userChat.max; i++) assert.equal(checkApi(l, 'ip', 'u1', 'POST', 'playoff/abc123/chat', 5), null);
  const v = checkApi(l, 'ip', 'u1', 'POST', 'playoff/abc123/chat', 5);
  assert.ok(v && /Slow down/.test(v.message));
  assert.equal(checkApi(l, 'ip', 'u1', 'POST', 'playoff/abc123/chat/unsend', 5), null, 'unsend is not a new message');
  assert.equal(checkApi(l, 'ip', 'u1', 'GET', 'playoff/abc123', 5), null);
  assert.equal(checkApi(l, 'ip', 'u2', 'POST', 'junk/chat/a/b', 5), null, 'other people are not affected');
});

test('rate limit: report buttons and anonymous writes are capped', () => {
  const l = new Limiter();
  for (let i = 0; i < API_RULES.userReports.max; i++) assert.equal(checkApi(l, 'ip', 'u1', 'POST', 'junk/items/x/report', 5), null);
  assert.ok(checkApi(l, 'ip', 'u1', 'POST', 'junk/items/y/report', 5));
  for (let i = 0; i < API_RULES.ipAnonWrites.max; i++) assert.equal(checkApi(l, '9.9.9.9', null, 'POST', 'ask/miss', 5), null);
  assert.ok(checkApi(l, '9.9.9.9', null, 'POST', 'ask/miss', 5));
});

test('rate limit: a fast auction (2 bids a second) still fits', () => {
  const l = new Limiter();
  for (let s = 0; s < 60; s++) for (let k = 0; k < 2; k++) assert.equal(checkApi(l, 'ip', 'u1', 'POST', 'leagues/x/submit-final-bid', s * 1000), null);
});

test('rate limit: chat sends and reports also count in the database', async () => {
  const { dbRule } = await import('../functions/api/rateLimit.ts');
  assert.equal(dbRule('POST', 'playoff/abc/chat')?.kind, 'chat');
  assert.equal(dbRule('POST', 'playoff/abc/chat/unsend'), null);
  assert.equal(dbRule('POST', 'junk/items/x/report')?.kind, 'report');
  assert.equal(dbRule('GET', 'junk/chat/a/b'), null);
});
