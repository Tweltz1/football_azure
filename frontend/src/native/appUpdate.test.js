import { compareVersions, iosVersion, updateToShow } from './appUpdate';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const info = (over) => ({ store: '1.0.2', storeMinOs: '16.0', released: '2026-12-05T00:00:00Z', minimum: '', ...over });

test('compares versions by number, not text', () => {
  expect(compareVersions('1.0.10', '1.0.9')).toBe(1);
  expect(compareVersions('1.0', '1.0.0')).toBe(0);
  expect(compareVersions('1.1', '1.0.5')).toBe(1);
  expect(compareVersions('0.9', '1')).toBe(-1);
});

test('reads the iOS version from the web view user agent', () => {
  expect(iosVersion('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4_1 like Mac OS X) AppleWebKit/605.1.15')).toBe('17.4.1');
  expect(iosVersion('Mozilla/5.0 (Windows NT 10.0)')).toBe('');
});

test('optional update when the store is ahead', () => {
  expect(updateToShow(info(), '1.0.1', '18.0', {}, NOW)).toBe('optional');
  expect(updateToShow(info(), '1.0.2', '18.0', {}, NOW)).toBe(null);
  expect(updateToShow(info(), '1.1.0', '18.0', {}, NOW)).toBe(null); // TestFlight build ahead of the store
});

test('optional update waits a day after release, then shows once a day, 3 times per version', () => {
  expect(updateToShow(info({ released: '2026-12-10T06:00:00Z' }), '1.0.1', '18.0', {}, NOW)).toBe(null);
  expect(updateToShow(info(), '1.0.1', '18.0', { version: '1.0.2', at: NOW - DAY / 2, count: 1 }, NOW)).toBe(null);
  expect(updateToShow(info(), '1.0.1', '18.0', { version: '1.0.2', at: NOW - 2 * DAY, count: 1 }, NOW)).toBe('optional');
  expect(updateToShow(info(), '1.0.1', '18.0', { version: '1.0.2', at: NOW - 9 * DAY, count: 3 }, NOW)).toBe(null);
  expect(updateToShow(info(), '1.0.1', '18.0', { version: '1.0.1', at: NOW - DAY / 2, count: 3 }, NOW)).toBe('optional'); // new version resets
});

test('required update only once the fixed version is live', () => {
  expect(updateToShow(info({ minimum: '1.0.2' }), '1.0.1', '18.0', { version: '1.0.2', at: NOW, count: 3 }, NOW)).toBe('required');
  expect(updateToShow(info({ minimum: '1.0.3' }), '1.0.1', '18.0', {}, NOW)).toBe('optional');
  expect(updateToShow(info({ minimum: '1.0.2', released: '2026-12-10T11:00:00Z' }), '1.0.1', '18.0', {}, NOW)).toBe('required');
  expect(updateToShow(info({ minimum: '1.0.1' }), '1.0.1', '18.0', {}, NOW)).toBe('optional');
});

test('nothing when the phone cannot run the new version or the store is unknown', () => {
  expect(updateToShow(info({ minimum: '1.0.2', storeMinOs: '19.0' }), '1.0.1', '18.2', {}, NOW)).toBe(null);
  expect(updateToShow(info({ store: null }), '1.0.1', '18.0', {}, NOW)).toBe(null);
  expect(updateToShow(null, '1.0.1', '18.0', {}, NOW)).toBe(null);
});
