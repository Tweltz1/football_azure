import { REVIEW_URL } from './loving';
import { PLAYOFF_APP_URL } from '../components/GetPlayoffApp';

test('the review link opens the write-a-review page of the playoff app', () => {
  expect(REVIEW_URL).toBe(`${PLAYOFF_APP_URL}?action=write-review`);
});
