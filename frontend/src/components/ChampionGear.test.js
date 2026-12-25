import { TextEncoder } from 'util';
import { finalPlaces, gearLink, gearShop, myGear, printUrl } from './ChampionGear';

global.TextEncoder = global.TextEncoder || TextEncoder;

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

test('the link carries the team, league, year, league size and points each round', () => {
  const u = new URL(gearLink(league(), 'champ', { name: 'B & Co', byRound: { WC: 62.4, DIV: 0, CONF: -1, SB: 71 } }));
  expect(u.origin + u.pathname).toBe('https://weltzcraft.com/showdown/gear');
  expect(Object.fromEntries(u.searchParams)).toEqual({ design: 'champ', team: 'B & Co', league: 'Eau Claire Dads', year: '2027', look: 'tour', scores: '62.4_0__71', teams: '3' });
});

test('only the champion and last place get a shirt on Home; everyone else has the shop under More', () => {
  expect(myGear(league({ myTeamId: 'a' }))).toEqual({ design: 'champ', name: 'Waiver Wizards' });
  expect(myGear(league({ myTeamId: 'c' }))).toEqual({ design: 'last', name: 'Fumble Bees' });
  expect(myGear(league({ myTeamId: 'b' }))).toBeNull();
  expect(myGear(league())).toBeNull();
  expect(new URL(gearShop(league())).searchParams.get('team')).toBe('Waiver Wizards');
  expect(new URL(gearShop(league({ roundsFinal: {} }))).searchParams.has('team')).toBe(false);
});

test('the shirt picture asks the shop for this print, without emoji', () => {
  const code = printUrl(league(), { design: 'champ', name: '🏆 Mañana  Men', byRound: { WC: 62.4, DIV: 0, CONF: 80, SB: 71 } }).match(/art\/([\w-]+)\.back\.svg$/)[1];
  expect(JSON.parse(Buffer.from(code, 'base64').toString('utf8'))).toEqual(['champ', 'tee', 'black', '2027', 'Mañana Men', 'Eau Claire Dads', 'playoff', 'tour', ['62.4', '0', '80', '71']]);
});
