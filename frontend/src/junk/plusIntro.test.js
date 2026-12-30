import { introText } from './Plus';

test('intro offer text', () => {
  expect(introText(null)).toBe('');
  expect(introText({ price: '$2.99', period: 'month', periods: 1, mode: 'payAsYouGo' })).toBe('$2.99 first month');
  expect(introText({ price: '$2.99', period: 'month', periods: 3, mode: 'payAsYouGo' })).toBe('$2.99/month for the first 3 months');
  expect(introText({ price: '$0.00', period: 'week', periods: 1, mode: 'free' })).toBe('First week free');
});
