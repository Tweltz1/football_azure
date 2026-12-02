import { gradeTeams, letterFor } from './recapShare';

const player = (id, rank) => ({ id, name: `P${id}`, position: 'WR', team: 'X', rank });

test('the team with the most value for its money grades best', () => {
  const entry = {
    teams: [{ id: 't1', name: 'Steals' }, { id: 't2', name: 'Splurge' }, { id: 't3', name: 'Middle' }],
    draftLog: [
      { player: player(1, 3), winningTeamId: 't1', winningBid: 20 },
      { player: player(2, 4), winningTeamId: 't2', winningBid: 70 },
      { player: player(3, 60), winningTeamId: 't3', winningBid: 15 },
    ],
  };
  const grades = gradeTeams(entry);
  expect(grades.map((g) => g.team.id)).toEqual(['t1', 't2', 't3']);
  expect(grades[0].letter).toBe('A+');
  expect(grades[2].letter).toBe('D');
  expect(grades[0].best.player.id).toBe(1);
});

test('letters run from A+ to D', () => {
  expect(letterFor(1)).toBe('A+');
  expect(letterFor(0.5)).toBe('B');
  expect(letterFor(0)).toBe('D');
});
