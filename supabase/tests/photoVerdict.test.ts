import test from 'node:test';
import assert from 'node:assert/strict';
import { closeUpBox, photoVerdict } from '../functions/_shared/photoVerdict.ts';

// Scores below are real ones from the 2026-12-11 and 2026-12-24 test runs on Wikimedia Commons photos.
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
  assert.equal(photoVerdict({}, { Hentai: 0.95 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.2 }, { Hentai: 0.6 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.21 }, { Sexy: 0.43, Neutral: 0.3, Porn: 0.16, Hentai: 0.09 }), 'blocked'); // leans explicit
  assert.equal(photoVerdict({ BELLY_EXPOSED: 0.79 }, { Sexy: 0.99 }), 'ok'); // bikini at the beach
});
test('photo filter: weaker body parts count when the photo looks sexual', () => {
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.34 }, { Sexy: 0.97 }), 'blocked'); // topless, missed before
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.37 }, { Sexy: 0.89, Porn: 0.1 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.42 }, { Sexy: 0.59, Neutral: 0.35 }), 'blocked');
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.13 }, { Sexy: 0.99 }), 'ok'); // bikini model
});
test('photo filter: the close-up catches what the whole photo misses', () => {
  assert.equal(photoVerdict({ FEMALE_BREAST_EXPOSED: 0.1 }, { Neutral: 0.9 }, { parts: { FEMALE_BREAST_EXPOSED: 0.8 }, nsfw: {} }), 'blocked');
  assert.equal(photoVerdict({}, { Neutral: 0.9 }, { parts: { MALE_GENITALIA_EXPOSED: 0.5 }, nsfw: {} }), 'blocked');
  assert.equal(photoVerdict({}, { Neutral: 0.97 }, { parts: { FEMALE_BREAST_EXPOSED: 0.54 }, nsfw: { Sexy: 0.7, Porn: 0.2 } }), 'blocked');
  assert.equal(photoVerdict({}, { Neutral: 0.9 }, { parts: { FEMALE_BREAST_EXPOSED: 0.54 }, nsfw: { Neutral: 0.9 } }), 'ok');
  assert.equal(photoVerdict({}, { Sexy: 0.9 }, { parts: { BUTTOCKS_EXPOSED: 0.48 }, nsfw: { Sexy: 0.8 } }), 'ok');
  assert.deepEqual(closeUpBox(1280, 960), { x: 256, y: 96, w: 768, h: 768 });
  assert.deepEqual(closeUpBox(590, 1280), { x: 0, y: 256, w: 590, h: 768 });
});
test('photo filter: black-and-white everyday photos are not taken for drawn porn', () => {
  assert.equal(photoVerdict({}, { Hentai: 0.84 }), 'ok'); // boxer portrait in black and white
  assert.equal(photoVerdict({}, { Hentai: 0.6, Neutral: 0.31 }), 'ok'); // sausages at a market
});
