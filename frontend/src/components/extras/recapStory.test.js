import { playerTotal, recapScenes, sceneSeconds } from './recapStory';
import { DRAFT_LOOKS } from './draftThemes';
import { SAMPLE_ROASTS, sampleRecap } from './PassExamples';
import { PACKS, PACK_PICS } from './packPics';

const pick = (n, teamId, name, position = 'RB') => ({ n, teamId, player: { id: `p${n}`, name, position } });
const base = {
  name: 'Work League', season: 2026, seasonOver: false,
  teams: [{ id: 'a', name: 'Aces' }, { id: 'b', name: 'Bears' }],
  draft: { picks: [pick(0, 'a', 'First Guy', 'QB'), pick(1, 'b', 'Second Guy'), pick(2, 'b', 'Third Guy'), pick(3, 'a', 'Late Gem')] },
  points: {}, manualPoints: {}, awards: {},
  grades: [{ teamId: 'b', grade: 'A' }, { teamId: 'a', grade: 'C' }],
  standings: [{ teamId: 'a', name: 'Aces', total: 0, place: 1 }, { teamId: 'b', name: 'Bears', total: 0, place: 1 }],
};

test('right after the draft: only draft scenes, no champion and no zero scores', () => {
  const s = recapScenes(base);
  expect(s.map((x) => x.kind)).toEqual(['title', 'pick', 'grades']);
  expect(s[0].sub).toBe('2026-27 draft recap');
});

test('season over: top scorer, a different steal, last place, then the champion', () => {
  const s = recapScenes({
    ...base, seasonOver: true, awards: { trash: { n: 1, count: 1 } },
    points: { p0: { WC: 10 }, p1: { WC: 5 }, p2: { WC: 1 }, p3: { WC: 30, DIV: 4 } }, manualPoints: { p2: { WC: 9 } },
    standings: [{ teamId: 'a', name: 'Aces', total: 44, place: 1 }, { teamId: 'b', name: 'Bears', total: 14, place: 2 }],
  });
  const at = (k) => s.find((x) => x.kicker === k);
  expect(at('Player of the playoffs').title).toBe('Late Gem');
  expect(at('Steal of the draft').title).toBe('Third Guy');
  expect(at('Most trashed pick').sub).toBe('1 vote against Bears');
  expect(at('Last place').title).toBe('Bears');
  expect(s[s.length - 1]).toMatchObject({ kind: 'champ', title: 'Aces', over: true });
  s.forEach((x) => expect(sceneSeconds(x)).toBeGreaterThan(2));
});

test("the organizer's typed points win over the automatic ones, even a zero", () => {
  expect(playerTotal({ points: { p1: { WC: 5, SB: 2 } }, manualPoints: { p1: { WC: 0 } } }, pick(1, 'b', 'X'))).toBe(2);
});

test('packs: the pictures match the ones the server accepts', () => {
  const fs = require('fs');
  const path = require('path');
  const server = fs.readFileSync(path.join(__dirname, '../../../../supabase/functions/_shared/playoffExtras.ts'), 'utf8');
  Object.keys(PACK_PICS).forEach((k) => expect(server).toContain(`'${k}'`));
  PACKS.forEach((p) => expect(p.pics).toHaveLength(4));
});

test('League Pass page: the sample roasts are lines the app really writes', () => {
  const fs = require('fs');
  const path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '../../../../supabase/functions/_shared/playoffGrades.ts'), 'utf8');
  const cut = src.indexOf('const SAVAGE:');
  SAMPLE_ROASTS.forEach((r) => {
    expect(src.slice(0, cut)).toContain(`'${r.regular}'`);
    expect(src.slice(cut)).toContain(`'${r.savage}'`);
  });
  expect(sampleRecap(2026).map((s) => s.kind)).toEqual(['title', 'grades', 'table', 'last', 'champ']);
  DRAFT_LOOKS.forEach((l) => expect(fs.existsSync(path.join(__dirname, `../../../public/pass/${l.id}.webp`))).toBe(true));
});
