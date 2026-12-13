import { haptic, inPlayoffApp } from './native';

const setUA = (ua) => Object.defineProperty(window.navigator, 'userAgent', { value: ua, configurable: true });

test('knows when it runs inside the Fantasy Playoff Showdown app', () => {
  setUA('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148');
  expect(inPlayoffApp()).toBe(false);
  setUA('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 PlayoffApp');
  expect(inPlayoffApp()).toBe(true);
});

test('haptics go to the native plugin in the app and do nothing on the web', () => {
  const tap = jest.fn(() => Promise.resolve());
  window.Capacitor = { Plugins: { Haptics: { tap } } };
  setUA('Mozilla/5.0 (iPhone) Mobile/15E148');
  haptic('success');
  expect(tap).not.toHaveBeenCalled();
  setUA('Mozilla/5.0 (iPhone) Mobile/15E148 PlayoffApp');
  haptic('success');
  expect(tap).toHaveBeenCalledWith({ style: 'success' });
  delete window.Capacitor;
});

describe('asking to turn on alerts more than once', () => {
  const { alertAskDue, ALERT_ASK_MAX } = require('./native');
  const H = 60 * 60 * 1000; const D = 24 * H; const now = Date.parse('2027-01-05T18:00:00Z');
  test('asks the first time', () => { expect(alertAskDue({ n: 0, at: 0 }, null, now)).toBe(true); });
  test('after Not now, waits 3 days', () => {
    expect(alertAskDue({ n: 1, at: now - 2 * D }, null, now)).toBe(false);
    expect(alertAskDue({ n: 1, at: now - 3 * D }, null, now)).toBe(true);
  });
  test('asks sooner in the last day before the draft', () => {
    expect(alertAskDue({ n: 1, at: now - 7 * H }, now + 20 * H, now)).toBe(true);
    expect(alertAskDue({ n: 1, at: now - 2 * H }, now + 20 * H, now)).toBe(false);
    expect(alertAskDue({ n: 1, at: now - 7 * H }, now + 3 * D, now)).toBe(false);
    expect(alertAskDue({ n: 1, at: now - 7 * H }, now - H, now)).toBe(false); // draft already started
  });
  test('stops after the last ask', () => { expect(alertAskDue({ n: ALERT_ASK_MAX, at: 0 }, now + H, now)).toBe(false); });
});
