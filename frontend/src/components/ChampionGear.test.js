import { finalPlaces, gearLink } from './ChampionGear';

const league = (extra = {}) => ({
  name: 'Eau Claire Dads', season: 2026, draft: { status: 'done' }, roundsFinal: { WC: true, DIV: true, CONF: true, SB: true },
  standings: [{ teamId: 'a', name: 'Waiver Wizards', total: 210 }, { teamId: 'b', name: 'B & Co', total: 180 }, { teamId: 'c', name: 'Fumble Bees', total: 90 }], ...extra,
});

test('champion and last place show only once the last game is final', () => {
  expect(finalPlaces(league()).champs.map((r) => r.name)).toEqual(['Waiver Wizards']);
  expect(finalPlaces(league()).last.map((r) => r.name)).toEqual(['Fumble Bees']);
  expect(finalPlaces(league({ roundsFinal: { WC: true, DIV: true, CONF: true } }))).toBeNull();
  expect(finalPlaces(league({ draft: { status: 'live' } }))).toBeNull();
  expect(finalPlaces(league({ standings: [] }))).toBeNull();
});

test('ties share the place, and an all-tied league shows nothing', () => {
  const tie = league({ standings: [{ teamId: 'a', name: 'A', total: 5 }, { teamId: 'b', name: 'B', total: 5 }, { teamId: 'c', name: 'C', total: 1 }] });
  expect(finalPlaces(tie).champs).toHaveLength(2);
  expect(finalPlaces(league({ standings: tie.standings.map((r) => ({ ...r, total: 0 })) }))).toBeNull();
});

test('the link carries the team, league and the year the season ended', () => {
  const u = new URL(gearLink(league(), 'champ', 'B & Co'));
  expect(u.origin + u.pathname).toBe('https://weltzcraft.com/showdown/gear');
  expect(Object.fromEntries(u.searchParams)).toEqual({ design: 'champ', team: 'B & Co', league: 'Eau Claire Dads', year: '2027' });
});
