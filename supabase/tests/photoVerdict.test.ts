import test from 'node:test';
import assert from 'node:assert/strict';
import { photoVerdict } from '../functions/_shared/photoVerdict.ts';

test('photo filter: explicit scores are blocked, everyday photos pass', () => {
  assert.equal(photoVerdict({ Neutral: 0.95, Drawing: 0.03, Sexy: 0.01, Porn: 0.005, Hentai: 0.005 }), 'ok');
  assert.equal(photoVerdict({ Drawing: 0.8, Neutral: 0.15, Hentai: 0.05 }), 'ok');
  assert.equal(photoVerdict({ Neutral: 0.55, Sexy: 0.4, Porn: 0.05 }), 'ok'); // swimsuit-ish, not sure
  assert.equal(photoVerdict({ Porn: 0.31, Neutral: 0.69 }), 'blocked');
  assert.equal(photoVerdict({ Hentai: 0.45, Drawing: 0.55 }), 'blocked');
  assert.equal(photoVerdict({ Sexy: 0.72, Neutral: 0.28 }), 'blocked');
  assert.equal(photoVerdict({ Sexy: 0.5, Porn: 0.2, Hentai: 0.1, Neutral: 0.2 }), 'blocked');
  assert.equal(photoVerdict({}), 'ok');
});
