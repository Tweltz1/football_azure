// League-level brute check on the real 2025 postseason: random 15-team leagues (all formats + random custom values),
// points per player per round, team round totals, standings, shared defenses, and every stat-based challenge,
// each recomputed here from Sleeper's rows and compared with what the app stores and suggests.
import { readFileSync } from 'node:fs';
import { newLeague, refreshPoints, standings, challengeSuggestions, ROUNDS } from '../../supabase/functions/_shared/playoff.ts';
import { scoreStats } from '../../supabase/functions/_shared/playoffScoring.ts';
const WEEK = { WC: 1, DIV: 2, CONF: 3, SB: 4 };
const data = Object.fromEntries(ROUNDS.map((r) => [r, JSON.parse(readFileSync(`data/post-${WEEK[r]}.json`))]));
const sleeperRows = (w) => data[ROUNDS[w - 1]].map((r) => ({ player_id: r.id, stats: r.stats, player: { position: r.pos } }));
const fetchJson = async (url) => { const w = Number(/\/2025\/(\d)\?/.exec(url)[1]); return sleeperRows(w); };
const players = new Map();
for (const r of ROUNDS) for (const row of data[r]) if (['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(row.pos)) players.set(row.id, { id: `sleeper-${row.id}`, name: row.name, position: row.pos, team: row.team || row.id });
const pool = [...players.values()];
let rng = 12345; const rnd = () => (rng = (rng * 48271) % 2147483647) / 2147483647;
const r2 = (n) => Math.round(n * 100) / 100;
const KEY = { std: 'pts_std', half: 'pts_half_ppr', ppr: 'pts_ppr' };
const isDef = (id) => /^sleeper-[A-Z]{2,3}$/.test(id);
const expectPts = (l, id, round) => {
  const row = data[round].find((x) => `sleeper-${x.id}` === id); if (!row) return null;
  const s = row.stats; const played = s.gp != null ? Number(s.gp) > 0 : Object.keys(s).some((k) => k.startsWith('pts_')); if (!played) return null;
  const k = KEY[l.settings.scoring]; const base = s[k] != null ? Number(s[k]) : (Number(s.pts_std) || 0) + (k === 'pts_ppr' ? (Number(s.rec) || 0) : k === 'pts_half_ppr' ? (Number(s.rec) || 0) / 2 : 0);
  const c = l.settings.scoringCustom || {}; return r2(Object.keys(c).length ? scoreStats(s, l.settings.scoring, c, isDef(id), base) : base);
};
const stats = { leagues: 0, playerRounds: 0, bad: [], teamRounds: 0, challenges: 0 };
const fail = (m) => { if (stats.bad.length < 15) stats.bad.push(m); };
for (let n = 0; n < 60; n++) {
  const l = newLeague('x', 'x', 2025, 'boss', 'Boss', new Date().toISOString());
  l.settings.scoring = ['std', 'half', 'ppr'][n % 3];
  l.settings.scoringCustom = n % 2 ? Object.fromEntries(['pass_td', 'rec', 'rush_yd', 'sack', 'pts_allow_14_20', 'fgm_50p', 'int', 'fum_lost', 'xpm', 'pass_int'].filter(() => rnd() < 0.5).map((k) => [k, Math.round((rnd() * 10 - 3) * 2) / 2])) : {};
  const T = 15; l.teams = Array.from({ length: T }, (_, i) => ({ id: `t${i}`, name: `Team ${i}`, ownerId: `u${i}`, ownerName: `U${i}`, bowl: '', bowlPoints: null, bowlHigh: null, paid: 'no', paidAt: null, prediction: null }));
  l.draft.order = l.teams.map((t) => t.id); l.draft.status = 'done';
  const bySlot = (pos) => pool.filter((p) => p.position === pos);
  let k = 0;
  for (const slot of l.settings.slots) for (let i = 0; i < T; i++) {
    const pos = slot === 'FLX' ? ['RB', 'WR', 'TE'][Math.floor(rnd() * 3)] : slot;
    const list = bySlot(pos); let p = list[Math.floor(rnd() * list.length)];
    // defenses: share one on purpose sometimes
    if (pos === 'DEF' && i === 1 && rnd() < 0.5) p = l.draft.picks.find((x) => x.slot === 'DEF')?.player ?? p;
    l.draft.picks.push({ n: k, round: Math.floor(k / T) + 1, teamId: `t${i}`, player: p, slot, at: '', by: 'boss' }); k++;
  }
  await refreshPoints(l, fetchJson);
  stats.leagues++;
  for (const p of l.draft.picks) for (const r of ROUNDS) {
    const want = expectPts(l, p.player.id, r); const got = l.points[p.player.id]?.[r] ?? null;
    stats.playerRounds++;
    if ((want == null) !== (got == null) || (want != null && Math.abs(want - got) > 0.005)) fail(`L${n} ${l.settings.scoring} ${JSON.stringify(l.settings.scoringCustom)} ${p.player.name} ${r}: want ${want} got ${got}`);
  }
  const st = standings(l);
  for (const row of st) for (const r of ROUNDS) {
    stats.teamRounds++;
    const want = r2(l.draft.picks.filter((p) => p.teamId === row.teamId).reduce((s, p) => s + (expectPts(l, p.player.id, r) ?? 0), 0));
    if (Math.abs(row.byRound[r] - want) > 0.005) fail(`L${n} team ${row.name} ${r}: want ${want} got ${row.byRound[r]}`);
  }
  for (let i = 1; i < st.length; i++) if (st[i].total > st[i - 1].total) fail(`L${n} standings out of order`);
  for (const row of st) if (row.place !== st.findIndex((x) => x.total === row.total) + 1) fail(`L${n} tie place wrong`);
  // challenges, recomputed from raw rows
  const tips = challengeSuggestions(l);
  const best = (rows, low) => { if (!rows.length) return []; const v = low ? Math.min(...rows.map((x) => x.v)) : Math.max(...rows.map((x) => x.v)); return [...new Set(rows.filter((x) => x.v === v).map((x) => x.t))].sort(); };
  const raw = (id, r) => data[r].find((x) => `sleeper-${x.id}` === id)?.stats;
  const P = l.draft.picks;
  const expect = {
    'wc-def': best(P.filter((p) => p.slot === 'DEF' && expectPts(l, p.player.id, 'WC') != null).map((p) => ({ t: p.teamId, v: expectPts(l, p.player.id, 'WC') }))),
    'div-yds': best(P.filter((p) => { const s = raw(p.player.id, 'DIV'); return s && ((s.rush_yd || 0) + (s.rec_yd || 0)); }).map((p) => { const s = raw(p.player.id, 'DIV'); return { t: p.teamId, v: r2((s.rush_yd || 0) + (s.rec_yd || 0)) }; })),
    'div-td': best(P.filter((p) => { const s = raw(p.player.id, 'DIV'); return s && Math.max(s.rush_td_lng || 0, s.rec_td_lng || 0, s.kr_td_lng || 0, s.pr_td_lng || 0) > 0; }).map((p) => { const s = raw(p.player.id, 'DIV'); return { t: p.teamId, v: Math.max(s.rush_td_lng || 0, s.rec_td_lng || 0, s.kr_td_lng || 0, s.pr_td_lng || 0) }; })),
    'conf-low': best(l.teams.filter((t) => P.some((p) => p.teamId === t.id && expectPts(l, p.player.id, 'CONF') != null)).map((t) => ({ t: t.id, v: r2(P.filter((p) => p.teamId === t.id).reduce((s, p) => s + (expectPts(l, p.player.id, 'CONF') ?? 0), 0)) })), true),
  };
  for (const [key, want] of Object.entries(expect)) {
    stats.challenges++;
    const got = (tips[key]?.teamIds ?? []).slice().sort();
    if (want.join() !== got.join()) fail(`L${n} ${key}: want ${want} got ${got} (${tips[key]?.why})`);
  }
  // sb-late: last pick whose player had non-zero SB points
  const late = [...P].reverse().find((p) => { const v = expectPts(l, p.player.id, 'SB'); return v != null && v !== 0; });
  stats.challenges++;
  if ((late?.teamId ?? '') !== (tips['sb-late']?.teamIds?.[0] ?? '')) fail(`L${n} sb-late: want ${late?.teamId} got ${tips['sb-late']?.teamIds}`);
}
console.log(`${stats.leagues} leagues, ${stats.playerRounds} player-rounds, ${stats.teamRounds} team-rounds, ${stats.challenges} challenge results checked`);
console.log(stats.bad.length ? stats.bad.join('\n') : 'all matched');
