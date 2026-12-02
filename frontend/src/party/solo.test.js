import { dailyQuestions, liveStreak, newPassGame, passAnswer, passNext, passStandings, passWhoseTurn, recordDaily, shareLine } from './solo';
import { cleanQuestion, decodePack, encodePack, mixInPack } from './pack';

test('the Daily 5 is the same all day and different the next', () => {
  const a = dailyQuestions('2026-12-02', new Date(2026, 11, 2));
  const b = dailyQuestions('2026-12-02', new Date(2026, 11, 2));
  const c = dailyQuestions('2026-12-03', new Date(2026, 11, 3));
  expect(a).toHaveLength(5);
  expect(a.map((q) => q.text)).toEqual(b.map((q) => q.text));
  expect(a.map((q) => q.text)).not.toEqual(c.map((q) => q.text));
});

test('streaks grow on back-to-back days and reset after a missed day', () => {
  let s = { days: {}, streak: 0, best: 0, last: null };
  s = recordDaily(s, '2026-12-01', [true]);
  s = recordDaily(s, '2026-12-02', [false]);
  expect(s.streak).toBe(2);
  expect(recordDaily(s, '2026-12-02', [true])).toBe(s);
  expect(liveStreak(s, '2026-12-03')).toBe(2);
  expect(liveStreak(s, '2026-12-04')).toBe(0);
  s = recordDaily(s, '2026-12-05', [true]);
  expect(s.streak).toBe(1);
  expect(s.best).toBe(2);
  expect(shareLine('2026-12-05', [true, false], 3)).toContain('🟩🟥 1/2 · 🔥3');
});

test('a question pack survives the link, stays clean, and mixes into a game', () => {
  const q = cleanQuestion({ text: 'Who burned the turkey?', right: 'Uncle Bob', wrong: ['Grandma', ''] });
  expect(q).toEqual(['Who burned the turkey?', 'Uncle Bob', 'Grandma']);
  expect(cleanQuestion({ text: 'x', right: 'y', wrong: [] })).toBeNull();
  const pack = decodePack(encodePack({ title: 'Family 🦃', questions: [q] }));
  expect(pack.title).toBe('Family 🦃');
  expect(pack.questions).toEqual([q]);
  expect(decodePack('not-a-pack')).toBeNull();
  const game = newPassGame(['Ann', 'Bo'], { rounds: 2, seed: 4, pack });
  expect(game.questions).toHaveLength(4);
  expect(game.questions.filter((x) => x.custom)).toHaveLength(1);
  const mixed = mixInPack([{ text: 'a' }, { text: 'b' }, { text: 'c' }], pack, () => 0.5);
  expect(mixed.filter((x) => x.custom)).toHaveLength(1);
});

test('pass the phone takes turns and keeps score', () => {
  let g = newPassGame(['Ann', 'Bo', ''], { rounds: 1, seed: 2 });
  expect(g.players).toEqual(['Ann', 'Bo']);
  expect(passWhoseTurn(g)).toBe('Ann');
  g = passNext(passAnswer(g, g.questions[0].correct));
  expect(passWhoseTurn(g)).toBe('Bo');
  g = passNext(passAnswer(g, (g.questions[1].correct + 1) % g.questions[1].answers.length));
  expect(g.done).toBe(true);
  expect(passStandings(g)[0]).toEqual({ name: 'Ann', score: 1, rank: 1 });
});
