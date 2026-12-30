import { LAST_SPOT_MS, spotFieldsFrom } from './lastSpot';

const now = Date.parse('2026-12-13T18:00:00Z');
const pin = { lat: 44.81, lng: -91.5 };

test('a fresh spot comes back with its pickup details', () => {
  expect(spotFieldsFrom({ pin, handoff: 'porch', spot: 'By the mailbox', pickup: 'After 5', at: now - 60000 }, now))
    .toEqual({ pin, handoff: 'porch', placeName: '', spot: 'By the mailbox', pickup: 'After 5' });
  expect(spotFieldsFrom({ pin, handoff: 'public', placeName: 'Library', at: now - 60000 }, now).placeName).toBe('Library');
});

test('too old, no pin, or a public spot with no name gives nothing', () => {
  expect(spotFieldsFrom({ pin, handoff: 'porch', at: now - LAST_SPOT_MS }, now)).toBe(null);
  expect(spotFieldsFrom({ pin: null, handoff: 'porch', at: now }, now)).toBe(null);
  expect(spotFieldsFrom({ pin, handoff: 'public', placeName: '', at: now }, now)).toBe(null);
  expect(spotFieldsFrom(null, now)).toBe(null);
  expect(spotFieldsFrom({ pin, handoff: 'porch', at: now + 60000 }, now)).toBe(null);
});
