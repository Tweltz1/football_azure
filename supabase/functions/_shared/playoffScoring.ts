// Per-league scoring for the Playoff League. A preset (standard, half PPR, PPR) sets the defaults, which match
// Sleeper's; the organizer can change any value. Points start from Sleeper's own number for the preset and add
// only the difference each changed value makes, so anything Sleeper counts that isn't listed here still counts.

export type ScoringBase = 'std' | 'half' | 'ppr';
export interface ScoringRule { key: string; label: string; std: number; half?: number; ppr?: number }
export interface ScoringGroup { name: string; who: 'off' | 'k' | 'def'; rules: ScoringRule[] }

export const SCORING_GROUPS: ScoringGroup[] = [
  { name: 'Passing', who: 'off', rules: [
    { key: 'pass_yd', label: 'Passing yard', std: 0.04 },
    { key: 'pass_td', label: 'Passing TD', std: 4 },
    { key: 'pass_int', label: 'Interception thrown', std: -1 },
    { key: 'pass_2pt', label: '2-pt pass', std: 2 },
    // The bonuses are 0 in every preset (Sleeper's too) and add to the value above them: a 45-yard TD pass is
    // pass_td + pass_td_40p.
    { key: 'pass_td_40p', label: '40+ yd passing TD bonus', std: 0 },
  ] },
  { name: 'Rushing', who: 'off', rules: [
    { key: 'rush_yd', label: 'Rushing yard', std: 0.1 },
    { key: 'rush_td', label: 'Rushing TD', std: 6 },
    { key: 'rush_2pt', label: '2-pt run', std: 2 },
    { key: 'rush_td_40p', label: '40+ yd rushing TD bonus', std: 0 },
  ] },
  { name: 'Receiving', who: 'off', rules: [
    { key: 'rec', label: 'Catch', std: 0, half: 0.5, ppr: 1 },
    { key: 'bonus_rec_te', label: 'Tight end catch bonus', std: 0 },
    { key: 'rec_yd', label: 'Receiving yard', std: 0.1 },
    { key: 'rec_td', label: 'Receiving TD', std: 6 },
    { key: 'rec_2pt', label: '2-pt catch', std: 2 },
    { key: 'rec_td_40p', label: '40+ yd receiving TD bonus', std: 0 },
  ] },
  { name: 'Misc offense', who: 'off', rules: [
    // Sleeper counts a lost fumble under both keys, so a lost one is worth fum + fum_lost.
    { key: 'fum', label: 'Fumble (lost or not)', std: 0 },
    { key: 'fum_lost', label: 'Fumble lost', std: -2 },
    { key: 'st_td', label: 'Kick/punt return TD', std: 6 },
    { key: 'fum_rec_td', label: 'Fumble recovered for TD', std: 6 },
    { key: 'st_ff', label: 'Special teams forced fumble', std: 1 },
    { key: 'st_fum_rec', label: 'Special teams fumble recovery', std: 1 },
  ] },
  { name: 'Kicking', who: 'k', rules: [
    { key: 'fgm_0_19', label: 'FG 0-19 yds', std: 3 },
    { key: 'fgm_20_29', label: 'FG 20-29 yds', std: 3 },
    { key: 'fgm_30_39', label: 'FG 30-39 yds', std: 3 },
    { key: 'fgm_40_49', label: 'FG 40-49 yds', std: 4 },
    { key: 'fgm_50p', label: 'FG 50+ yds', std: 5 },
    { key: 'xpm', label: 'Extra point made', std: 1 },
    { key: 'fgmiss', label: 'FG missed', std: -1 },
    { key: 'xpmiss', label: 'Extra point missed', std: -1 },
  ] },
  { name: 'Team defense', who: 'def', rules: [
    { key: 'sack', label: 'Sack', std: 1 },
    { key: 'int', label: 'Interception', std: 2 },
    { key: 'fum_rec', label: 'Fumble recovery', std: 2 },
    { key: 'def_td', label: 'Defensive TD', std: 6 },
    { key: 'def_st_td', label: 'Special teams TD', std: 6 },
    { key: 'safe', label: 'Safety', std: 2 },
    { key: 'blk_kick', label: 'Blocked kick or punt', std: 2 },
    { key: 'def_4_and_stop', label: '4th down stop', std: 0 },
    { key: 'ff', label: 'Forced fumble', std: 1 },
    { key: 'def_st_ff', label: 'Special teams forced fumble', std: 1 },
    { key: 'def_st_fum_rec', label: 'Special teams fumble recovery', std: 1 },
  ] },
  { name: 'Points allowed (defense)', who: 'def', rules: [
    { key: 'pts_allow_0', label: '0 points allowed', std: 10 },
    { key: 'pts_allow_1_6', label: '1-6 allowed', std: 7 },
    { key: 'pts_allow_7_13', label: '7-13 allowed', std: 4 },
    // Sleeper gives 0 here (checked on every 2025 game, 2026-12-09), not the 1 some leagues use.
    { key: 'pts_allow_14_20', label: '14-20 allowed', std: 0 },
    { key: 'pts_allow_21_27', label: '21-27 allowed', std: 0 },
    { key: 'pts_allow_28_34', label: '28-34 allowed', std: -1 },
    { key: 'pts_allow_35p', label: '35+ allowed', std: -4 },
  ] },
];

const ALL_RULES = SCORING_GROUPS.flatMap((g) => g.rules);
export const SCORING_KEYS = new Set(ALL_RULES.map((r) => r.key));

export function defaultValue(rule: ScoringRule, base: ScoringBase): number {
  return (base === 'ppr' ? rule.ppr : base === 'half' ? rule.half : undefined) ?? rule.std;
}

/** Every rule with its value in this league (preset, then the organizer's changes). */
export function scoringTable(base: ScoringBase, custom: Record<string, number> = {}) {
  return SCORING_GROUPS.map((g) => ({
    name: g.name, who: g.who,
    rules: g.rules.map((r) => ({ key: r.key, label: r.label, default: defaultValue(r, base), value: typeof custom[r.key] === 'number' ? custom[r.key] : defaultValue(r, base) })),
  }));
}

const BUCKETS: [string, number, number][] = [['pts_allow_0', 0, 0], ['pts_allow_1_6', 1, 6], ['pts_allow_7_13', 7, 13], ['pts_allow_14_20', 14, 20],
  ['pts_allow_21_27', 21, 27], ['pts_allow_28_34', 28, 34], ['pts_allow_35p', 35, 999]];

function stat(stats: Record<string, unknown>, key: string): number {
  const n = Number(stats[key]);
  if (Number.isFinite(n) && n) return n;
  // Points-allowed tier from the raw points allowed when Sleeper didn't send the tier.
  const b = BUCKETS.find(([k]) => k === key);
  if (b && !BUCKETS.some(([k]) => Number(stats[k]))) {
    const pa = Number(stats.pts_allow);
    if (Number.isFinite(pa) && stats.pts_allow != null) return pa >= b[1] && pa <= b[2] ? 1 : 0;
  }
  return 0;
}

/**
 * Fantasy points with this league's values: Sleeper's points for the preset (sleeperPts) plus what each changed
 * value adds or takes away. Defenses use the defense rules, everyone else the rest.
 */
export function scoreStats(stats: Record<string, unknown>, base: ScoringBase, custom: Record<string, number>, isDef: boolean, sleeperPts: number): number {
  let pts = sleeperPts;
  for (const g of SCORING_GROUPS) {
    if ((g.who === 'def') !== isDef) continue;
    for (const r of g.rules) {
      if (typeof custom[r.key] !== 'number') continue;
      const n = stat(stats, r.key);
      if (n) pts += n * (custom[r.key] - defaultValue(r, base));
    }
  }
  return Math.round(pts * 100) / 100;
}

/** Points from the stats alone with this league's values: used when Sleeper sent stats but no points for a game. */
export function fullPoints(stats: Record<string, unknown>, base: ScoringBase, custom: Record<string, number>, isDef: boolean): number {
  let pts = 0;
  for (const g of SCORING_GROUPS) {
    if ((g.who === 'def') !== isDef) continue;
    for (const r of g.rules) pts += stat(stats, r.key) * (typeof custom[r.key] === 'number' ? custom[r.key] : defaultValue(r, base));
  }
  return Math.round(pts * 100) / 100;
}

/** Only known keys with sane numbers. */
export function cleanCustom(raw: unknown): Record<string, number> | string {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!SCORING_KEYS.has(k) || v === '' || v == null) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || Math.abs(n) > 100) return `Scoring values must be numbers between -100 and 100 (${k}).`;
    out[k] = Math.round(n * 1000) / 1000;
  }
  return out;
}
