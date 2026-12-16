import { whichApp, isCalm, lovingText } from './loving';

test('only in the Hood League and Weltzcraft Games apps', () => {
  expect(whichApp('Mozilla/5.0 iPhone', false)).toBe(null);
  expect(whichApp('Mozilla/5.0 iPhone JunkApp', true)).toBe(null);
  expect(whichApp('Mozilla/5.0 iPhone PlayoffApp', true)).toBe(null);
  expect(whichApp('Mozilla/5.0 iPhone HoodGames', true)).toBe('games');
  expect(whichApp('Mozilla/5.0 iPhone', true)).toBe('hoodleague');
});

test('only on calm screens', () => {
  expect(isCalm('hoodleague', '/')).toBe(true);
  expect(isCalm('hoodleague', '/leagues/')).toBe(true);
  expect(isCalm('hoodleague', '/draft/abc')).toBe(false);
  expect(isCalm('hoodleague', '/start-sit')).toBe(false);
  expect(isCalm('games', '/hood-games')).toBe(true);
  expect(isCalm('games', '/hood-games/quest/1')).toBe(false);
  expect(isCalm('games', '/')).toBe(false);
});

test('says we are a new studio', () => {
  expect(lovingText('games').title).toBe('Loving Weltzcraft Games?');
  expect(lovingText('hoodleague').body).toMatch(/brand-new little studio/);
});
