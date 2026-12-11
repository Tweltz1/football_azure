import test from 'node:test';
import assert from 'node:assert/strict';
import { photoVerdict } from '../functions/_shared/photoVerdict.ts';

// Scores below are real ones from the 2026-12-11 test run on Wikimedia Commons photos.
test('photo filter: everyday photos pass', () => {
  assert.equal(photoVerdict({}, { Neutral: 0.96 }), 'ok'); // football game
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.63 }, { Neutral: 1 }), 'ok'); // golden retriever (one weak part)
  assert.equal(photoVerdict({}, { Sexy: 0.88, Neutral: 0.1 }), 'ok'); // quarterback throwing
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.42 }, { Neutral: 0.67, Sexy: 0.19 }), 'ok'); // bodybuilder
});
test('photo filter: nudity and sex are blocked', () => {
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.81 }, { Porn: 0.51, Sexy: 0.45 }), 'blocked'); // topless
  assert.equal(photoVerdict({ MALE_GENITALIA_EXPOSED: 0.74 }, { Neutral: 0.91 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_GENITALIA_EXPOSED: 0.42 }, { Neutral: 0.63 }), 'blocked');
  assert.equal(photoVerdict({ BUTTOCKS_EXPOSED: 0.67 }, { Sexy: 0.73 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.45, BUTTOCKS_EXPOSED: 0.41 }, {}), 'blocked');
  assert.equal(photoVerdict({ FEMALE_GENITALIA_EXPOSED: 0.28 }, { Porn: 0.99 }), 'blocked');
  assert.equal(photoVerdict({}, { Hentai: 0.6 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.21 }, { Sexy: 0.43, Neutral: 0.3, Porn: 0.16, Hentai: 0.09 }), 'blocked'); // leans explicit
  assert.equal(photoVerdict({ BELLY_EXPOSED: 0.79 }, { Sexy: 0.99 }), 'ok'); // bikini at the beach
});
