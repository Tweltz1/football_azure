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
