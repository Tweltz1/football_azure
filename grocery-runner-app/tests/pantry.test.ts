import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coreName, covers, ingredientsFromScan, labelVocab, whatCanIMake } from '../src/lib/pantry';
import { LIBRARY } from '../src/lib/library';
import { SUGGESTED } from '../src/lib/recipes';

const POOL = [...SUGGESTED, ...LIBRARY];

test('core names drop amounts and describing words', () => {
  const cases: [string, string][] = [
    ['2 large eggs', 'egg'],
    ['shredded sharp cheddar cheese', 'cheddar'],
    ['boneless skinless chicken breasts', 'chicken breast'],
    ['FAT FREE skim milk', 'milk'],
    ['scallions', 'green onion'],
    ['cherry tomatoes', 'tomato'],
    ['sweet potatoes', 'sweet potato'],
    ['hot dogs', 'hot dog'],
    ['baby spinach', 'spinach'],
    ['low-sodium chicken broth', 'chicken broth'],
    ['garlic cloves', 'garlic'],
    ['2-percent plain greek yogurt', 'yogurt'],
  ];
  for (const [raw, want] of cases) assert.equal(coreName(raw), want, raw);
});

test('what you have covers kinds of it, but not different foods', () => {
  assert.ok(covers('onion', 'red onion'));
  assert.ok(covers('red onion', 'onion'));
  assert.ok(covers('chicken', 'chicken breast'));
  assert.ok(covers('chicken breast', 'chicken'));
  assert.ok(covers('cheese', 'cheddar'));
  assert.ok(covers('pasta', 'penne'));
  assert.ok(covers('spaghetti', 'fettuccine'));
  assert.ok(!covers('milk', 'almond milk'));
  assert.ok(!covers('potato', 'sweet potato'));
  assert.ok(!covers('onion', 'green onion'));
  assert.ok(!covers('chicken', 'chicken broth'));
  assert.ok(!covers('chicken thigh', 'chicken breast'));
  assert.ok(!covers('butter', 'peanut butter'));
  assert.ok(!covers('pepper', 'bell pepper'));
});

test('taco night ingredients find the tacos first', () => {
  const r = whatCanIMake(POOL, ['ground beef', 'tortillas', 'cheddar', 'salsa', 'lettuce', 'tomatoes', 'sour cream']);
  assert.ok(r.length > 0);
  assert.match(r[0].recipe.title, /taco/i);
});

test('basics are assumed unless turned off', () => {
  const on = whatCanIMake(POOL, ['eggs', 'milk', 'butter']);
  const off = whatCanIMake(POOL, ['eggs', 'milk', 'butter'], { assumeBasics: false });
  const omelet = on.find((m) => /omelet/i.test(m.recipe.title));
  assert.ok(omelet && omelet.missing.length === 0, 'omelet needs only salt and pepper on top');
  assert.ok(off.filter((m) => !m.missing.length).length < on.filter((m) => !m.missing.length).length);
});

test('one ingredient alone is not a dish', () => {
  const r = whatCanIMake(POOL, ['garlic']);
  assert.ok(r.every((m) => m.missing.length === 0));
});

test('reads foods from Apple Vision labels and package text', () => {
  const vocab = labelVocab(POOL);
  const found = ingredientsFromScan(
    {
      labels: [
        { label: 'bottle', conf: 0.9, tiles: 14 },
        { label: 'broccoli', conf: 0.7, tiles: 3 },
        { label: 'lemon', conf: 0.31, tiles: 3 },
        { label: 'fish', conf: 0.4, tiles: 1 },
        { label: 'zucchini', conf: 0.9, tiles: 8 },
        { label: 'cucumber', conf: 0.5, tiles: 4 },
      ],
      text: ['FAT FREE', 'skim milk', 'PHILADELPHIA', 'Nutrition Facts Sodium 10mg', 'Butter', 'SALTED'],
    },
    vocab,
  ).map((f) => coreName(f.name));
  for (const want of ['broccoli', 'lemon', 'milk', 'cream cheese', 'butter']) assert.ok(found.includes(want), want);
  assert.ok(!found.includes('fish'), 'unsure fish label is skipped');
  assert.ok(found.includes('zucchini') && !found.includes('cucumber'), 'look-alike with less confidence is dropped');
  assert.ok(!found.includes('salt'), 'basics are not read from labels');
});

test('uses our own food namer only when it is sure', () => {
  const found = ingredientsFromScan(
    {
      labels: [
        { label: 'fn:eggs', conf: 0.9, tiles: 1 },
        { label: 'fn:carrots', conf: 0.65, tiles: 3 },
        { label: 'fn:steak', conf: 0.67, tiles: 1 },
        { label: 'fn:milk', conf: 0.5, tiles: 4 },
        { label: 'refrigerator', conf: 0.6, tiles: 5 },
      ],
      text: [],
    },
    labelVocab(POOL),
  ).map((f) => coreName(f.name));
  assert.ok(found.includes('egg'), 'sure namer label is used');
  assert.ok(found.includes('carrot'), 'seen in several spots counts at a little less');
  assert.ok(!found.includes('steak') && !found.includes('milk'), 'unsure namer labels are skipped');
});

test('skips our namer on photos that are not of food or a kitchen', () => {
  const found = ingredientsFromScan(
    { labels: [{ label: 'moss', conf: 0.9, tiles: 18 }, { label: 'fn:steak', conf: 0.99, tiles: 3 }], text: [] },
    labelVocab(POOL),
  );
  assert.equal(found.length, 0);
});
