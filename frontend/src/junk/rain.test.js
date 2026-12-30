import { coveredLabel, dryFor, wetLabel } from './rain';

const now = Date.parse('2026-12-23T18:00:00Z');
const at = (h) => new Date(now + h * 3600000).toISOString();

test('says when rain or snow is due and how long it stays dry', () => {
  expect(wetLabel({ at: at(3), clock: '3 PM', kind: 'rain' }, now)).toBe('Rain around 3 PM');
  expect(wetLabel({ at: at(3), clock: '3 PM', kind: 'snow' }, now)).toBe('Snow around 3 PM');
  expect(wetLabel({ at: at(-0.5), clock: '12 PM', kind: 'rain' }, now)).toBe('Out in the rain');
  expect(dryFor({ at: at(3) }, now)).toBe('Dry for about 3 more hours');
  expect(dryFor({ at: at(1) }, now)).toBe('Dry for about 1 more hour');
  expect(dryFor({ at: at(0.3) }, now)).toBe('Dry for less than an hour');
  expect(dryFor({ at: at(-1) }, now)).toBe('');
});

test('nothing to say for dry or indoor listings, and older answers without it', () => {
  expect(wetLabel(null, now)).toBe('');
  expect(wetLabel(undefined, now)).toBe('');
  expect(wetLabel({ at: 'soon' }, now)).toBe('');
  expect(dryFor(null, now)).toBe('');
});

test('says something covered is safe from the rain', () => {
  expect(coveredLabel({ at: at(-1), wet: { at: at(3), clock: '3 PM', kind: 'rain' } }, now)).toBe('Rain around 3 PM, but it\'s covered');
  expect(coveredLabel({ at: at(-1), wet: { at: at(-0.5), clock: '12 PM', kind: 'snow' } }, now)).toBe('Snowing now, but it\'s covered');
  expect(coveredLabel({ at: at(-1), wet: null }, now)).toBe('It\'s covered');
  expect(coveredLabel(null, now)).toBe('');
  expect(coveredLabel(undefined, now)).toBe('');
});
