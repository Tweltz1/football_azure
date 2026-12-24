import { initialPlayerList } from '../data/playerData';
import { BUDGET, SLOTS, bid, finish, grade, newDraft, nominate, nominationChoices, sold, youOf } from './mockAuction';

const fresh = () => newDraft(initialPlayerList, 42);

test('a draft fills every roster within budget', () => {
  const d = finish(fresh());
  expect(d.done).toBe(true);
  d.teams.forEach((t) => {
    expect(t.roster).toHaveLength(SLOTS.length);
    expect(t.budget).toBeGreaterThanOrEqual(0);
    expect(t.roster.reduce((s, p) => s + p.price, 0)).toBe(BUDGET - t.budget);
  });
  const ids = d.log.map((l) => l.player.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(grade(d).letter).toMatch(/[A-D]/);
});

test('bidding over every bot wins the player', () => {
  const d = fresh();
  while (d.lot.yourTurn) { nominate(d, nominationChoices(d)[0].id); sold(d); }
  const player = d.lot.player;
  bid(d, 150);
  expect(d.lot.leader).toBe('you');
  sold(d);
  expect(youOf(d).roster[0].player.id).toBe(player.id);
  expect(youOf(d).budget).toBe(BUDGET - 150);
});

test('bots outbid a lowball', () => {
  const d = fresh();
  while (d.lot.yourTurn) { nominate(d, nominationChoices(d)[0].id); sold(d); }
  bid(d, 2);
  expect(d.lot.leader).not.toBe('you');
  expect(d.lot.price).toBe(3);
});

test('next season values: young players climb, older running backs fade, no age keeps the value', async () => {
  const { ageFactor, nextSeasonValue, newDraft: fresh2 } = await import('./mockAuction');
  expect(ageFactor('RB', 22)).toBeGreaterThan(1);
  expect(ageFactor('RB', 29)).toBeLessThan(0.7);
  expect(ageFactor('QB', 30)).toBe(1);
  expect(ageFactor('WR', undefined)).toBe(1);
  const young = { id: 'a', name: 'A', position: 'RB', team: 'X', rank: 30, age: 22, exp: 0 };
  const old = { ...young, id: 'b', age: 30, exp: 8 };
  expect(nextSeasonValue(young)).toBeGreaterThan(nextSeasonValue(old));
  const d = fresh2([young, old, { ...young, id: 'c', age: undefined }], 1, { nextSeason: true });
  expect(d.pool.map((p) => p.rank)).toEqual([1, 2, 3]);
  expect(d.pool[0].id).toBe('a');
});

test('players on injured reserve are only up for next season\'s draft', () => {
  const players = initialPlayerList.map((p, i) => (i === 0 ? { ...p, status: 'Inactive', injuryStatus: 'IR' } : p));
  const has = (d) => d.pool.some((p) => p.id === players[0].id);
  expect(has(newDraft(players, 1))).toBe(false);
  expect(has(newDraft(players, 1, { nextSeason: true }))).toBe(true);
});
