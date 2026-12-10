import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareVersions, updateToShow } from '../src/lib/updateRule';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const info = (over = {}) => ({ store: '1.1.1', storeMinOs: '16.0', released: '2026-12-05T00:00:00Z', minimum: '', ...over });

test('compares versions by number', () => {
  assert.equal(compareVersions('1.0.10', '1.0.9'), 1);
  assert.equal(compareVersions('1.0', '1.0.0'), 0);
  assert.equal(compareVersions('1.1', '1.0.5'), 1);
});

test('optional update when the store is ahead, never for a TestFlight build ahead of it', () => {
  assert.equal(updateToShow(info(), '1.1.0', '18.0', {}, NOW), 'optional');
  assert.equal(updateToShow(info(), '1.1.1', '18.0', {}, NOW), null);
  assert.equal(updateToShow(info(), '1.2.0', '18.0', {}, NOW), null);
});

test('optional waits a day after release, then once a day, 3 times per version', () => {
  assert.equal(updateToShow(info({ released: '2026-12-10T06:00:00Z' }), '1.1.0', '18.0', {}, NOW), null);
  assert.equal(updateToShow(info(), '1.1.0', '18.0', { version: '1.1.1', at: NOW - DAY / 2, count: 1 }, NOW), null);
  assert.equal(updateToShow(info(), '1.1.0', '18.0', { version: '1.1.1', at: NOW - 2 * DAY, count: 2 }, NOW), 'optional');
  assert.equal(updateToShow(info(), '1.1.0', '18.0', { version: '1.1.1', at: NOW - 9 * DAY, count: 3 }, NOW), null);
});

test('required only once the minimum is live, and not when iOS is too old', () => {
  assert.equal(updateToShow(info({ minimum: '1.1.1' }), '1.1.0', '18.0', { version: '1.1.1', at: NOW, count: 3 }, NOW), 'required');
  assert.equal(updateToShow(info({ minimum: '1.1.2' }), '1.1.0', '18.0', {}, NOW), 'optional');
  assert.equal(updateToShow(info({ minimum: '1.1.1', storeMinOs: '19.0' }), '1.1.0', '18.2', {}, NOW), null);
  assert.equal(updateToShow(info({ store: null }), '1.1.0', '18.0', {}, NOW), null);
});
