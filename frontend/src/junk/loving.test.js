import { shouldAsk } from './loving';

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

test('waits for 10 minutes of use', () => {
  expect(shouldAsk(9 * MIN, {}, Date.now())).toBe(false);
  expect(shouldAsk(10 * MIN, {}, Date.now())).toBe(true);
});

test('after Close asks once more 60 days later, then never', () => {
  const now = Date.now();
  expect(shouldAsk(20 * MIN, { asks: 1, lastAt: now - 59 * DAY }, now)).toBe(false);
  expect(shouldAsk(20 * MIN, { asks: 1, lastAt: now - 61 * DAY }, now)).toBe(true);
  expect(shouldAsk(20 * MIN, { asks: 2, lastAt: now - 400 * DAY }, now)).toBe(false);
});

test('never again after a review', () => {
  expect(shouldAsk(60 * MIN, { asks: 1, lastAt: 0, done: true }, Date.now())).toBe(false);
});
