// Draft grades for the playoff league: every team gets a letter grade and a one-line roast when the draft ends.
//
// Grade (Tyler OK'd 2026-12-08): half "value" (each pick against where the player was ranked when taken: a top-10
// player at pick 25 helps, a kicker in round 3 hurts), half "how far they'll go" (players on NFL teams expected to
// play more playoff games count for more, from ESPN's Football Power Index odds snapshotted when the draft ended),
// minus a little for every auto-pick. Then curved across the league, so someone gets an A and someone gets a D.
//
// Roast: a line written ahead of time (no AI, costs nothing), picked from what actually happened in that team's
// draft and filled in with the real player, round and NFL team. Tyler: "make sure one liners are unique enough", so
// there are several lines per situation, the order is shuffled per league, and no two teams in a league get the
// same line. Keep every line App Review safe: no swearing, drinking, drugs or put-downs of real people.

export interface GradePick { n: number; round: number; teamId: string; player: { id: string; name: string; position: string; team: string }; auto?: boolean; rank?: number }
export interface GradeSeed { team: string; seed: number; conf: 'AFC' | 'NFC' }
export interface GradeRaceTeam { team: string; superBowlPct: number | null }
/** tease: only in leagues without the League Pass, the start of the team's savage roast. */
export interface TeamGrade { teamId: string; grade: string; line: string; score: number; tease?: string }

/** Expected playoff games per NFL team. With FPI odds: P(reach Super Bowl) spread evenly over the games before it. */
export function expectedGames(seeds: GradeSeed[], race?: { teams: GradeRaceTeam[] } | null): Record<string, number> {
  const fallback: Record<number, number> = { 1: 0.62, 2: 0.6, 3: 0.55, 4: 0.5, 5: 0.5, 6: 0.45, 7: 0.4 };
  const out: Record<string, number> = {};
  for (const s of seeds) {
    const bye = s.seed === 1;
    const steps = bye ? 2 : 3; // wins needed to reach the Super Bowl
    const pct = race?.teams.find((t) => t.team === s.team)?.superBowlPct;
    const w = pct != null && pct > 0 ? Math.min(0.92, Math.pow(Math.min(1, pct / 100), 1 / steps)) : (fallback[s.seed] ?? 0.45);
    let games = 1;
    for (let i = 1; i <= steps; i++) games += Math.pow(w, i);
    out[s.team] = Math.round(games * 100) / 100;
  }
  return out;
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
function shuffled<T>(list: T[], seed: string): T[] {
  const out = list.slice();
  let h = hash(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h ^= h >>> 13;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const zs = (xs: number[]) => {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length) || 1;
  return xs.map((x) => (x - mean) / sd);
};
const GRADE_CUTS: [number, string][] = [[1.25, 'A+'], [0.75, 'A'], [0.4, 'A-'], [0.15, 'B+'], [-0.1, 'B'], [-0.35, 'B-'], [-0.6, 'C+'], [-0.9, 'C'], [-1.2, 'C-'], [-1.5, 'D']];
const letter = (z: number) => GRADE_CUTS.find(([cut]) => z >= cut)?.[1] ?? 'F';

const NICK: Record<string, string> = {
  ARI: 'Cardinals', ATL: 'Falcons', BAL: 'Ravens', BUF: 'Bills', CAR: 'Panthers', CHI: 'Bears', CIN: 'Bengals', CLE: 'Browns', DAL: 'Cowboys',
  DEN: 'Broncos', DET: 'Lions', GB: 'Packers', HOU: 'Texans', IND: 'Colts', JAX: 'Jaguars', KC: 'Chiefs', LAC: 'Chargers', LAR: 'Rams',
  LV: 'Raiders', MIA: 'Dolphins', MIN: 'Vikings', NE: 'Patriots', NO: 'Saints', NYG: 'Giants', NYJ: 'Jets', PHI: 'Eagles', PIT: 'Steelers',
  SEA: 'Seahawks', SF: '49ers', TB: 'Buccaneers', TEN: 'Titans', WAS: 'Commanders',
};
const nick = (t: string) => NICK[t] ?? t;
const ROUND_WORD = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const roundWord = (r: number) => ROUND_WORD[r] ?? String(r);
const label = (p: GradePick['player']) => (p.position === 'DEF' ? `the ${nick(p.team)} defense` : p.name);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Fill = Record<string, string | number>;
// {p} player, {r} round word, {n} overall pick, {k} rank, {t} NFL nickname, {c} count, {g} grade
const LINES: Record<string, string[]> = {
  noShow: [
    'The computer drafted this whole team. Honestly, it seemed relaxed about it.',
    'Never showed up. The auto-draft did its best and asked for nothing in return.',
    'Every pick made by the clock. The bravest strategy is no strategy at all.',
    'Drafted entirely by a timer. The timer would like a share of any winnings.',
    'Not one pick made by hand. The phone was clearly doing something more important.',
  ],
  autoHeavy: [
    '{c} picks made by the clock. Somewhere a phone sat face down on a couch.',
    'The auto-draft made {c} of these picks and would like partial credit.',
    '{c} auto-picks. Bold to let the computer handle the hard parts.',
    'Let the clock run out {c} times. The timer is now an honorary co-owner.',
    '{c} picks on autopilot. Snack run during the draft, we assume.',
  ],
  earlyK: [
    'A kicker in round {r}. {p} could not believe the phone call.',
    'Took {p} in round {r}. Nobody else was thinking kicker yet. Nobody.',
    '{p} in round {r}. Field goals win championships, apparently.',
    'Round {r}, pick {n}: a kicker. The rest of the room went quiet.',
    'Grabbed {p} in round {r} like kickers were about to sell out.',
    'Round {r} kicker. Bold, confident, and very hard to explain.',
  ],
  earlyDef: [
    '{P} in round {r}. Defense wins championships, just maybe not fantasy ones.',
    'Took {p} in round {r}. Ahead of a lot of people who score touchdowns.',
    'Round {r} for {p}. Somebody really believes in pick sixes.',
    'Spent a round {r} pick on {p}. A bold vote for chaos.',
    '{P} at pick {n}. The rankings had other plans for that spot.',
  ],
  reach: [
    'Took {p} at pick {n}. The rankings had {p} at {k}. Love the confidence.',
    '{p} at pick {n}, ranked {k}. Hopefully that phone call went well.',
    'Reached for {p} at {n} when the list said {k}. Gut feeling or typo?',
    'Pick {n}: {p}. The board said {k}. This team has seen something we have not.',
    '{p} at {n} was a reach the whole league felt. Ranked {k}.',
    'Spent pick {n} on {p}, ranked {k}. A bet on vibes over numbers.',
    'The rankings said {k}. This team said {n}. Only one of them can be right about {p}.',
  ],
  steal: [
    'Got {p} at pick {n}, ranked {k}. Everyone else saw it happen and did nothing.',
    '{p} at {n} was the steal of the draft. Ranked {k}.',
    'Waited until pick {n} for {p}, a top {k} player. Patience pays.',
    'Landed {p} at {n}. The rest of the league will be thinking about that one.',
    'Picked {p} at {n} with a ranking of {k}. Somebody did their homework.',
    '{p} falling to pick {n} was a gift, and this team said thank you.',
  ],
  stack: [
    'All in on the {t}: {c} of them. A great plan until the {t} lose.',
    '{c} {t} on one roster. This team is now a {t} fan whether it likes it or not.',
    'Drafted {c} {t}. Every {t} game is now a must-watch, or a must-hide.',
    'Basically drafted the {t}. If they go deep, so does this team.',
    '{c} {t}. Never been so loyal to one NFL team in one evening.',
  ],
  favorite: [
    '{c} players on the {t}, the team most likely to play every round. Smart, and a little smug.',
    'Loaded up on the {t}, the favorite. Not creative, but it might work.',
    'Picked the {t} early and often: {c} of them. Riding the favorite all the way.',
    '{c} {t}. When the favorite wins, this team wants to be standing next to it.',
  ],
  longshot: [
    '{c} players on teams most likely to go home after one game. Bold, hopeful, brief.',
    'Picked {c} long shots. If the underdogs run the table, this team is a genius.',
    'Built for an upset: {c} players on the teams least likely to stick around.',
    '{c} players from the playoffs\' long shots. A true believer in miracles.',
  ],
  byes: [
    '{c} players on bye teams. Enjoy a quiet Wild Card weekend.',
    'Drafted {c} players with the week off. Wild Card weekend will be very relaxing.',
    '{c} players resting through Wild Card weekend. Their legs will be fresh, at least.',
    'Wild Card weekend with {c} players on a bye. A great time to clean the garage.',
  ],
  oneConf: [
    'Every player from the {c}. The other conference does not exist to this team.',
    'Drafted only from the {c}. One Super Bowl team is guaranteed to matter here.',
    'All {c}, all the time. A strong opinion about half of the bracket.',
  ],
  qbLate: [
    'Waited until round {r} for a quarterback. {p} has something to prove.',
    'No quarterback until round {r}. {p} heard about it and is fired up.',
    'Round {r} quarterback. Either genius or a long January for {p}.',
    'Let every other team take a quarterback first, then grabbed {p} in round {r}. Cool as ice.',
  ],
  qbEarly: [
    'A quarterback with pick {n}. {p} had better throw it forty times a game.',
    'Opened with {p}. Every great team starts under center, or so they say.',
    'Pick {n} on {p}. The rest of this roster is counting on that arm.',
    'Took {p} at {n}. A quarterback first, questions later.',
  ],
  anchor: [
    'Built around {p}. A fine place to start, and the whole plan.',
    'Everything rides on {p}, the round one pick. No pressure.',
    '{p} in round one, then vibes. So far so good.',
    'Started with {p} and never looked back. Maybe should have looked back once.',
    'First pick {p}. The {t} better play a lot of football.',
    'Leaning on {p} and the {t}. A simple plan, and simple plans work.',
  ],
  gradeA: [
    'Clean draft. Nobody wants to admit it, but it is true.',
    'Top of the class. The rest of the league is checking this roster twice.',
    'Every pick made sense. Suspicious, honestly.',
    'This draft looked easy. It was not supposed to look easy.',
    'A roster that will get screenshotted and talked about.',
  ],
  gradeB: [
    'Solid. Not flashy, but solid.',
    'A good draft with one or two head scratchers. Most drafts wish they were this.',
    'Respectable. The kind of team that sneaks up on people.',
    'Steady hands all night. No disasters, no fireworks.',
    'Good enough to win, quiet enough that nobody saw it coming.',
  ],
  gradeC: [
    'Middle of the pack, and the pack is long.',
    'Some good picks, some picks. Room to make it interesting.',
    'An honest effort. The playoffs will decide the rest.',
    'Not bad, not great. A perfectly average draft with big dreams.',
    'A coin flip of a draft. Heads, it works out.',
  ],
  gradeD: [
    'Bold choices were made. Many of them.',
    'This team zigged when everyone zagged, and kept zigging.',
    'A draft only its owner could love. And that is fine.',
    'The upside is there. Somewhere. Probably.',
    'Every great comeback story starts with a draft like this.',
  ],
  // Last resort for big leagues, fits any grade.
  generic: [
    'A draft with a plan. What the plan is remains a mystery.',
    'Zero regrets, at least out loud.',
    'Showed up, picked players, left. Very efficient.',
    'This roster has a story. The playoffs will write the ending.',
    'Quietly assembled. Loudly defended in the group chat, probably.',
    'A team only a mother, and maybe a coach, could love.',
    'Every pick made with total confidence. Some of it earned.',
    'Hard to roast. Easy to doubt.',
    'The draft is over. The excuses have not started yet.',
    'Somewhere in here is a championship team. Somewhere.',
  ],
};
/** Extra-savage lines (League Pass, organizer's switch): same situations, meaner. About the draft, never about the person. */
const SAVAGE: Record<string, string[]> = {
  noShow: [
    'Drafted entirely by a computer, and the computer has asked not to be named.',
    'Did not show up to the draft. The roster is honoring that tradition.',
    'Zero picks made by hand. The empty chair was the best manager in the room.',
    'The clock drafted this team and is already looking for a trade partner.',
    'Ghosted the whole draft. The players would like to do the same.',
  ],
  autoHeavy: [
    '{c} auto-picks. The timer carried this team and still wants out.',
    'Missed the clock {c} times in one draft. Hard to do. Done.',
    'The clock expired {c} times. So did the hope.',
    '{c} picks by autopilot, and they are the good ones.',
    'Let the computer pick {c} players, then somehow made it worse by hand.',
  ],
  earlyK: [
    'A kicker in round {r}. {p} laughed, checked the number, and laughed again.',
    'Round {r} for {p}. This is what the undo button was built for.',
    'Took {p} at pick {n}. There were actual football players left.',
    '{p} in round {r}. Somewhere a group chat got renamed after this pick.',
    'Spent round {r} on a kicker. Frame it, so it never happens again.',
    'Kicker, round {r}. The other teams sent a thank-you card.',
  ],
  earlyDef: [
    '{P} in round {r}. Eleven players in one pick and still not enough.',
    'Round {r} for {p}. Defense wins championships. This will not.',
    'Took {p} at pick {n} while touchdowns were just sitting there.',
    '{P}, round {r}. The rankings would like a word in private.',
    'Reached for {p} in round {r}. The only thing getting sacked is this season.',
  ],
  reach: [
    '{p} at pick {n}, ranked {k}. You could have waited. You could have waited days.',
    'Took {p} at {n}. The rankings said {k}. The rankings are not returning calls.',
    'Pick {n} on {p}, ranked {k}. That was not a reach, that was a stretching routine.',
    'Nobody was going to take {p}. Nobody. Ranked {k}, gone at {n}.',
    '{p} at {n}. Even {p} would have waited until {k}.',
    'Panicked at pick {n} and grabbed {p}, ranked {k}. The league saw everything.',
    'The board said {k}. This team said {n}. The scoreboard will say zero.',
  ],
  steal: [
    'Stole {p} at pick {n}, ranked {k}. Enjoy it, because it is the only good pick here.',
    '{p} at {n}, a top {k} player. Even a broken clock drafts well once.',
    'Got {p} at pick {n}. Do not act like that was the plan.',
    '{p} fell to pick {n}. Every other team should be embarrassed, and this one should be surprised.',
    'Landed {p} at {n}, ranked {k}. Pure luck, and it will be described as skill for a year.',
    'Pick {n}, {p}, ranked {k}. One great pick holding up a whole roster of apologies.',
  ],
  stack: [
    '{c} {t}. That is not a strategy, that is a fan club with a login.',
    'Drafted {c} {t}. One bad Sunday and this whole team is on the couch.',
    '{c} {t} on one roster. When they lose, turn the phone off.',
    'All in on the {t}. {c} players, one plane ride home.',
    'Took {c} {t}. Diversify, they said. No, said this team, loudly.',
  ],
  favorite: [
    '{c} {t}. Picked the favorite like it was a secret nobody else had.',
    'Loaded up on the {t}. Bold of this team to back the obvious and still sweat it.',
    '{c} players from the favorite and zero original thoughts.',
    'Rode the {t} with {c} picks. Front-running, but make it fantasy.',
  ],
  longshot: [
    '{c} players on teams that already packed. Season over by Sunday night.',
    'Drafted {c} long shots. This roster has a checkout time.',
    '{c} players about to be on vacation. At least someone is going somewhere.',
    'Built around {c} players from teams just happy to be here. Same energy.',
  ],
  byes: [
    '{c} players on a bye. A strong Wild Card weekend of absolutely nothing.',
    'Scheduled {c} players off in round one of the playoffs. On purpose. We checked.',
    '{c} byes. Last place on Sunday night, and it was planned.',
    'Will start the playoffs with {c} players watching from home, like the rest of us.',
  ],
  oneConf: [
    'Only drafted the {c}. Someone should mention there are two conferences.',
    'Every pick from the {c}. Half the bracket, half the chance, full confidence.',
    'All {c}. A tour of the rankings that stopped at the first page.',
  ],
  qbLate: [
    'Waited until round {r} for a quarterback, and {p} looks like it.',
    'Round {r}, {p}. That is not patience, that is forgetting.',
    '{p} in round {r}. The quarterback was an afterthought and will play like one.',
    'Every other team got a quarterback. This one got {p} in round {r}.',
  ],
  qbEarly: [
    '{p} at pick {n}. One quarterback and a group of strangers.',
    'Took {p} first and then stopped trying.',
    'Pick {n} on {p}, who will have to throw it, catch it and kick it too.',
    'Opened with {p}. It peaked at pick {n}.',
  ],
  anchor: [
    '{p} in round one, then a slow walk downhill.',
    'Has {p}. Also has some other players, legally speaking.',
    '{p} and the backup dancers.',
    'First pick {p}. Everything after that is evidence.',
    'If the {t} lose early, this team can be deleted from the app.',
    '{p} deserves better teammates.',
  ],
  gradeA: [
    'Best draft in the league. Which mostly tells you about the league.',
    'An actual good roster. Now go lose with it.',
    'Top grade. Plenty of time to waste it.',
    'Great draft. The excuses will have to be extra creative.',
    'Won the draft. They do not hand out anything for that.',
  ],
  gradeB: [
    'Good enough to talk trash, not good enough to back it up.',
    'A solid B. The participation trophy of drafts.',
    'Fine. Just fine. The oatmeal of rosters.',
    'Decent team. Fourth place has always been a lovely spot.',
    'Not bad, which is the nicest thing anyone will say about it in February.',
  ],
  gradeC: [
    'The most forgettable draft here, and we have already forgotten it.',
    'Average in every way a roster can be measured.',
    'A team nobody fears and nobody will remember.',
    'This roster has the energy of a halftime punt.',
    'Mediocre on purpose would at least be a choice.',
  ],
  gradeD: [
    'The draft is over. So is this team.',
    'We graded on a curve and it still slid off.',
    'This roster should come with an apology to the league.',
    'Somebody has to finish last. This team volunteered early.',
    'A historic draft. Historians will study what went wrong.',
  ],
  generic: [
    'We looked for something nice to say. We are still looking.',
    'This roster was assembled in the dark, during a fire drill.',
    'Every pick was a surprise, including to the person picking.',
    'Proof that anyone can enter a league.',
    'The bye week is going to be this team at its best.',
    'Drafted with heart. Should have used the rankings.',
    'A brave attempt at something. Nobody is sure what.',
    'Already preparing the "just for fun anyway" speech.',
    'This team is one player away from needing a whole new team.',
    'The mock draft computer beats this team nine times out of ten.',
  ],
};
const fill = (s: string, f: Fill) => s.replace(/\{([a-zA-Z])\}/g, (_, k: string) => {
  if (k === 'P') return cap(String(f.p ?? ''));
  return String(f[k] ?? '');
});

export interface GradeInput {
  id: string;
  teams: { id: string }[];
  slots: string[];
  picks: GradePick[];
  seeds: GradeSeed[];
  /** Expected playoff games per NFL team (expectedGames), from when the draft ended. */
  games: Record<string, number>;
  /** Player's rank among playoff-team players for picks that didn't store one (older drafts). */
  rankOf?: (id: string) => number | undefined;
  /** League Pass: use the extra-savage lines. */
  savage?: boolean;
}

/** Letter grade and roast for every team that drafted, best first. Empty until there are at least 2 teams with picks. */
export function draftGrades(input: GradeInput): TeamGrade[] {
  const { picks, slots } = input;
  const BOOK = input.savage ? SAVAGE : LINES;
  const teamIds = input.teams.map((t) => t.id).filter((id) => picks.some((p) => p.teamId === id));
  if (teamIds.length < 2) return [];
  const worst = Math.max(50, ...picks.map((p) => p.rank ?? input.rankOf?.(p.player.id) ?? 0)) + 20;
  // A player with no rank (one the organizer typed in) counts as taken right where he belonged: no reach, no steal.
  const ranked = (p: GradePick) => p.rank ?? input.rankOf?.(p.player.id);
  const rankOf = (p: GradePick) => ranked(p) ?? p.n + 1;
  const games = (t: string) => input.games[t] ?? 1.5;
  const gameList = Object.values(input.games);
  const maxGames = Math.max(1, ...gameList);
  const sortedGames = gameList.slice().sort((a, b) => a - b);
  const lowCut = sortedGames[Math.min(sortedGames.length - 1, 3)] ?? 0;
  const byes = new Set(input.seeds.filter((s) => s.seed === 1).map((s) => s.team));
  const confOf = new Map(input.seeds.map((s) => [s.team, s.conf]));
  const favorite = Object.entries(input.games).sort((a, b) => b[1] - a[1])[0]?.[0];
  const rounds = slots.length;

  const rows = teamIds.map((teamId) => {
    const mine = picks.filter((p) => p.teamId === teamId);
    let value = 0; let strength = 0;
    for (const p of mine) {
      const r = rankOf(p); const s = p.n + 1;
      value += Math.max(-1.2, Math.min(1.2, Math.log((s + 4) / (r + 4))));
      strength += (40 / (r + 8)) * games(p.player.team);
    }
    const autos = mine.filter((p) => p.auto).length;
    return { teamId, mine, value, strength, autos };
  });
  const zv = zs(rows.map((r) => r.value));
  const zp = zs(rows.map((r) => r.strength));
  const raw = rows.map((r, i) => 0.5 * zv[i] + 0.5 * zp[i] - 0.25 * r.autos);
  const final = zs(raw);

  // What happened in each team's draft, strongest story first.
  type Fact = { key: string; weight: number; fill: Fill };
  const factsFor = (row: typeof rows[number], grade: string): Fact[] => {
    const out: Fact[] = [];
    const { mine, autos } = row;
    if (mine.length && autos === mine.length) out.push({ key: 'noShow', weight: 100, fill: {} });
    else if (autos >= 2) out.push({ key: 'autoHeavy', weight: 40 + autos * 5, fill: { c: autos } });
    for (const p of mine) {
      const base = { p: label(p.player), r: roundWord(p.round), n: p.n + 1, k: rankOf(p) };
      if (p.player.position === 'K' && p.round <= rounds - 3) out.push({ key: 'earlyK', weight: 60 + (rounds - p.round) * 4, fill: base });
      if (p.player.position === 'DEF' && p.round <= rounds - 4) out.push({ key: 'earlyDef', weight: 50 + (rounds - p.round) * 4, fill: base });
      if (p.player.position === 'K' || p.player.position === 'DEF' || p.auto) continue;
      const s = p.n + 1; const r = rankOf(p);
      if (ranked(p) == null) continue;
      if (r - s >= Math.max(12, s * 0.6) && r < worst) out.push({ key: 'reach', weight: 30 + Math.min(40, (r - s) / 2), fill: base });
      if (p.player.position === 'QB' && p.round >= Math.max(5, rounds - 3)) out.push({ key: 'qbLate', weight: 24 + p.round, fill: base });
      if (p.player.position === 'QB' && p.round === 1) out.push({ key: 'qbEarly', weight: 12, fill: base });
      if (p.round === 1) out.push({ key: 'anchor', weight: 6, fill: { ...base, t: nick(p.player.team) } });
      if (s - r >= Math.max(8, r * 0.6)) out.push({ key: 'steal', weight: 28 + Math.min(40, (s - r) / 2), fill: base });
    }
    const byTeam = new Map<string, number>();
    for (const p of mine) byTeam.set(p.player.team, (byTeam.get(p.player.team) ?? 0) + 1);
    const [topTeam, topCount] = [...byTeam.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    if (topCount >= 4) out.push({ key: 'stack', weight: 45 + topCount * 4, fill: { t: nick(topTeam), c: topCount } });
    const favCount = favorite ? byTeam.get(favorite) ?? 0 : 0;
    if (favCount >= 3 && topTeam === favorite) out.push({ key: 'favorite', weight: 35 + favCount * 3, fill: { t: nick(favorite!), c: favCount } });
    const longs = mine.filter((p) => games(p.player.team) <= lowCut && games(p.player.team) < maxGames * 0.7).length;
    if (longs >= 4) out.push({ key: 'longshot', weight: 30 + longs * 3, fill: { c: longs } });
    const byeCount = mine.filter((p) => byes.has(p.player.team)).length;
    if (byeCount >= 4) out.push({ key: 'byes', weight: 28 + byeCount * 3, fill: { c: byeCount } });
    const confs = new Set(mine.map((p) => confOf.get(p.player.team)).filter(Boolean));
    if (mine.length >= 5 && confs.size === 1) out.push({ key: 'oneConf', weight: 33, fill: { c: [...confs][0]! } });
    const tier = grade.startsWith('A') ? 'gradeA' : grade.startsWith('B') ? 'gradeB' : grade.startsWith('C') ? 'gradeC' : 'gradeD';
    out.push({ key: tier, weight: 1, fill: { g: grade } });
    return out.sort((a, b) => b.weight - a.weight);
  };

  const graded = rows.map((r, i) => ({ ...r, grade: letter(final[i]), score: Math.round(final[i] * 100) / 100 }));
  const facts = new Map(graded.map((g) => [g.teamId, factsFor(g, g.grade)]));
  // Teams with the strongest story choose first; each line is used once per league, and a situation
  // another team already got is only reused when this team has nothing else to say.
  const order = graded.slice().sort((a, b) => (facts.get(b.teamId)![0]?.weight ?? 0) - (facts.get(a.teamId)![0]?.weight ?? 0));
  const usedLines = new Set<string>();
  const usedKeys = new Set<string>();
  const lines = new Map<string, string>();
  for (const g of order) {
    const list = facts.get(g.teamId)!;
    const specific = list.filter((f) => !f.key.startsWith('grade'));
    const tries = [...specific.filter((f) => !usedKeys.has(f.key)), ...specific.filter((f) => usedKeys.has(f.key)), ...list.filter((f) => f.key.startsWith('grade'))];
    let line = '';
    for (const f of tries) {
      const variants = shuffled(BOOK[f.key].map((_, i) => i), `${input.id}:${f.key}:${g.teamId}`);
      const pickI = variants.find((i) => !usedLines.has(`${f.key}:${i}`));
      if (pickI == null) continue;
      usedLines.add(`${f.key}:${pickI}`); usedKeys.add(f.key);
      line = fill(BOOK[f.key][pickI], f.fill);
      break;
    }
    if (!line) {
      const i = shuffled(BOOK.generic.map((_, k) => k), `${input.id}:generic:${g.teamId}`).find((k) => !usedLines.has(`generic:${k}`));
      if (i != null) { usedLines.add(`generic:${i}`); line = BOOK.generic[i]; }
    }
    lines.set(g.teamId, line || BOOK.generic[0]);
  }
  return graded
    .map((g) => ({ teamId: g.teamId, grade: g.grade, line: lines.get(g.teamId)!, score: g.score }))
    .sort((a, b) => b.score - a.score);
}

/** Every roast line, for tests (no repeats, nothing App Review would flag). */
export const ROAST_LINES = LINES;
export const SAVAGE_LINES = SAVAGE;
