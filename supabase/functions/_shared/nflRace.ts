// The live NFL playoff race for the Playoff League: seeds, clinched spots, teams in the hunt and
// each team's chance of making the playoffs. Standings from ESPN; odds from ESPN's Football Power Index.

export type FetchJson = (url: string) => Promise<unknown>;

export type RaceStatus = 'bye' | 'division' | 'wildcard' | 'hunt' | 'longshot' | 'out';

export interface NflRaceTeam {
  team: string; name: string; conf: 'AFC' | 'NFC'; division: string;
  seed: number | null; wins: number; losses: number; ties: number; record: string;
  /** ESPN's clinch mark: z division, y wild card, x playoff spot, * top seed, e eliminated. */
  clinch: string;
  status: RaceStatus;
  playoffPct: number | null; superBowlPct: number | null; winSuperBowlPct: number | null;
}

/** A regular-season game not played yet (or playing now). */
export interface NflGame { week: number; date: string; home: string; away: string; state: 'pre' | 'in' }

export interface NflRace {
  season: number; updatedAt: string; teams: NflRaceTeam[]; oddsFrom: string | null;
  /** Regular-season games left, all teams (empty once the regular season is over or if ESPN's scoreboard failed). */
  games?: NflGame[];
}

const STANDINGS = 'https://site.api.espn.com/apis/v2/sports/football/nfl/standings';
const SCOREBOARD = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard';
const FPI = 'https://site.web.api.espn.com/apis/fitt/v3/sports/football/nfl/powerindex?region=us&lang=en';
const ALIAS: Record<string, string> = { WSH: 'WAS', JAC: 'JAX', LA: 'LAR' };
const abbr = (raw: unknown) => { const a = String(raw ?? '').toUpperCase(); return ALIAS[a] ?? a; };

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? v as Obj : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Every group with standings entries under a node (conferences or divisions). */
function groups(node: unknown, out: { name: string; abbr: string; entries: unknown[] }[] = []) {
  const n = obj(node);
  const entries = arr(obj(n.standings).entries);
  if (entries.length) out.push({ name: String(n.name ?? ''), abbr: String(n.abbreviation ?? ''), entries });
  for (const c of arr(n.children)) groups(c, out);
  return out;
}

function stat(entry: unknown, ...names: string[]): Obj | null {
  for (const s of arr(obj(entry).stats)) {
    const o = obj(s);
    if (names.includes(String(o.name)) || names.includes(String(o.type))) return o;
  }
  return null;
}
const num = (o: Obj | null) => (o && Number.isFinite(Number(o.value)) ? Number(o.value) : null);

export function statusOf(seed: number | null, clinch: string, playoffPct: number | null): RaceStatus {
  if (seed === 1) return 'bye';
  if (seed && seed <= 4) return 'division';
  if (seed && seed <= 7) return 'wildcard';
  if (clinch === 'e') return 'out';
  if (playoffPct != null && playoffPct < 1) return 'longshot';
  return 'hunt';
}

/** Teams from ESPN's conference standings, with division names from the division standings when given. */
export function parseStandings(byConf: unknown, byDivision: unknown): NflRaceTeam[] {
  const division = new Map<string, string>();
  for (const g of groups(byDivision)) {
    if (!/east|west|north|south/i.test(g.name)) continue;
    const short = g.name.replace(/^(American|National) Football Conference\s*/i, '').trim();
    for (const e of g.entries) division.set(abbr(obj(obj(e).team).abbreviation), short);
  }
  const teams: NflRaceTeam[] = [];
  for (const g of groups(byConf)) {
    const conf: 'AFC' | 'NFC' | null = /american|afc/i.test(`${g.name} ${g.abbr}`) ? 'AFC' : /national|nfc/i.test(`${g.name} ${g.abbr}`) ? 'NFC' : null;
    if (!conf) continue;
    for (const e of g.entries) {
      const t = obj(obj(e).team);
      const team = abbr(t.abbreviation);
      if (!team || teams.some((x) => x.team === team)) continue;
      const seedRaw = num(stat(e, 'playoffSeed'));
      const wins = num(stat(e, 'wins')) ?? 0, losses = num(stat(e, 'losses')) ?? 0, ties = num(stat(e, 'ties')) ?? 0;
      const clinchRaw = stat(e, 'clincher');
      const clinch = String(clinchRaw?.displayValue ?? clinchRaw?.abbreviation ?? '').trim().toLowerCase().replace(/[^xyze*]/g, '').slice(0, 1);
      teams.push({
        team, name: String(t.displayName ?? t.name ?? team), conf, division: division.get(team) ?? '',
        seed: seedRaw && seedRaw >= 1 && seedRaw <= 16 ? seedRaw : null,
        wins, losses, ties, record: ties ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`,
        clinch, status: 'hunt', playoffPct: null, superBowlPct: null, winSuperBowlPct: null,
      });
    }
  }
  return teams;
}

/** Playoff odds by team from ESPN's FPI page, in percent (names like probmakeplayoffs, probmaketitlegame, probwintitle). */
export function parseOdds(fpi: unknown): Map<string, { playoff: number | null; superBowl: number | null; winSuperBowl: number | null }> {
  const out = new Map();
  const d = obj(fpi);
  const cat = arr(d.categories).map(obj).find((c) => /projection/i.test(String(c.name)));
  if (!cat) return out;
  const names = arr(cat.names).map((n) => String(n).toLowerCase());
  const at = (re: RegExp) => names.findIndex((n) => re.test(n));
  const iPlayoff = at(/^probmakeplayoffs$|makeplayoff/);
  const iMakeSb = at(/maketitlegame|makesuperbowl|mksb/);
  const iWinSb = at(/wintitle|winsuperbowl|winsb/);
  for (const t of arr(d.teams).map(obj)) {
    const team = abbr(obj(t.team).abbreviation);
    const c = arr(t.categories).map(obj).find((x) => /projection/i.test(String(x.name)));
    const vals = arr(c?.values);
    const pct = (i: number) => {
      if (i < 0 || vals[i] == null) return null;
      const v = Number(vals[i]);
      return Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v)) * 10) / 10 : null;
    };
    out.set(team, { playoff: pct(iPlayoff), superBowl: pct(iMakeSb), winSuperBowl: pct(iWinSb) });
  }
  return out;
}

/** Regular-season games on an ESPN scoreboard that aren't final yet. */
export function parseGamesLeft(board: unknown): NflGame[] {
  const out: NflGame[] = [];
  for (const raw of arr(obj(board).events)) {
    const e = obj(raw);
    if (Number(obj(e.seasonType).type ?? obj(e.season).type ?? 2) !== 2) continue;
    const c = obj(arr(e.competitions)[0]);
    const st = obj(obj(e.status ?? c.status).type);
    if (st.completed === true || st.state === 'post') continue;
    const comps = arr(c.competitors).map(obj);
    const side = (h: string) => abbr(obj(comps.find((x) => x.homeAway === h)?.team).abbreviation);
    const home = side('home'), away = side('away');
    if (!home || !away) continue;
    out.push({ week: Number(obj(e.week).number) || 0, date: String(e.date ?? ''), home, away, state: st.state === 'in' ? 'in' : 'pre' });
  }
  return out;
}

/** Every regular-season game left: this week's scoreboard, then each later week through 18. */
export async function loadGamesLeft(fetchJson: FetchJson, season: number): Promise<NflGame[]> {
  const now = obj(await fetchJson(`${SCOREBOARD}?dates=${season}&seasontype=2`));
  const week = Number(obj(now.week).number) || 0;
  if (!week) return [];
  const later = await Promise.all(Array.from({ length: Math.max(0, 18 - week) }, (_, i) =>
    fetchJson(`${SCOREBOARD}?dates=${season}&seasontype=2&week=${week + 1 + i}`).catch(() => null)));
  const games = [now, ...later].flatMap(parseGamesLeft);
  const seen = new Set<string>();
  return games.filter((g) => { const k = `${g.week}${g.home}${g.away}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function loadNflRace(fetchJson: FetchJson, season: number, now: Date): Promise<NflRace> {
  const why = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);
  let standingsError = '';
  const [conf, div, fpi, games] = await Promise.all([
    fetchJson(`${STANDINGS}?season=${season}`).catch((e) => { standingsError = why(e); return null; }),
    fetchJson(`${STANDINGS}?season=${season}&level=3`).catch(() => null),
    fetchJson(`${FPI}&season=${season}`).catch(() => null),
    loadGamesLeft(fetchJson, season).catch(() => [] as NflGame[]),
  ]);
  const teams = parseStandings(conf, div);
  if (teams.length < 28) throw new Error(standingsError || `ESPN standings had ${teams.length} teams`);
  const odds = parseOdds(fpi);
  for (const t of teams) {
    const o = odds.get(t.team);
    if (o) { t.playoffPct = o.playoff; t.superBowlPct = o.superBowl; t.winSuperBowlPct = o.winSuperBowl; }
    if (t.clinch && t.clinch !== 'e') t.playoffPct = 100;
    if (t.clinch === 'e') t.playoffPct = 0;
    t.status = statusOf(t.seed, t.clinch, t.playoffPct);
  }
  teams.sort((a, b) => a.conf.localeCompare(b.conf) || (a.seed ?? 99) - (b.seed ?? 99) || (b.playoffPct ?? -1) - (a.playoffPct ?? -1) || b.wins - a.wins);
  return { season, updatedAt: now.toISOString(), teams, oddsFrom: odds.size ? 'ESPN Football Power Index' : null, games };
}

/** loadNflRace with a 10-minute memory cache (1 minute after a failure), for the API. `lastError` says why the last try failed. */
export function makeNflRace(fetchJson: FetchJson, now = () => new Date()) {
  const cache = new Map<number, { at: number; race: NflRace }>();
  const failedAt = new Map<number, number>();
  const get = async (season: number): Promise<NflRace | null> => {
    const hit = cache.get(season);
    const t = now().getTime();
    if (hit && t - hit.at < 10 * 60 * 1000) return hit.race;
    if (t - (failedAt.get(season) ?? 0) < 60 * 1000) return hit?.race ?? null;
    try {
      const race = await loadNflRace(fetchJson, season, now());
      cache.set(season, { at: t, race });
      get.lastError = '';
      return race;
    } catch (e) {
      failedAt.set(season, t);
      get.lastError = e instanceof Error ? e.message : String(e);
      console.warn(`NFL race ${season}: ${get.lastError}`);
      return hit?.race ?? null;
    }
  };
  get.lastError = '';
  return get;
}
