// League Pass, before a league has it: a real example of each extra, all from a made-up league.
// The draft rooms are screenshots of the app (public/pass/), the roasts are lines the app really writes
// (supabase/functions/_shared/playoffGrades.ts), and the recap is the same drawing code as the real video.
import React, { useEffect, useRef, useState } from 'react';
import { DRAFT_LOOKS } from './draftThemes';
import { drawScene, loadLooks } from './SeasonRecap';
import { recapScenes, sceneSeconds } from './recapStory';
import { TrophyShelf } from './TrophyCase';

export const SAMPLE_ROASTS = [
  { team: 'Waiver Wire Wizards', grade: 'A', savage: 'Best draft in the league. Which mostly tells you about the league.', regular: 'Clean draft. Nobody wants to admit it, but it is true.' },
  { team: 'Fourth and Wrong', grade: 'B', savage: 'Fine. Just fine. The oatmeal of rosters.', regular: 'Solid. Not flashy, but solid.' },
  { team: 'Bench Mob', grade: 'C', savage: 'This roster has the energy of a halftime punt.', regular: 'Middle of the pack, and the pack is long.' },
  { team: 'The Long Snappers', grade: 'F', savage: 'We graded on a curve and it still slid off.', regular: 'Bold choices were made. Many of them.' },
];

const TEAMS = [['Waiver Wire Wizards', 'trophy', 214.6], ['Hail Mary Poppins', 'goat', 201.2], ['Fourth and Wrong', 'taco', 188.9], ['Bench Mob', 'grumpy', 163.4], ['Sunday Scaries', 'ghost', 140.8], ['The Long Snappers', 'robot', 97.3]]
  .map(([name, badge, total], i) => ({ id: `sample-${i}`, name, badge, total }));
export const sampleRecap = (season) => recapScenes({
  name: 'The Work League', season, seasonOver: true, teams: TEAMS, points: {}, manualPoints: {}, awards: {}, draft: { picks: [] },
  grades: [{ teamId: TEAMS[0].id, grade: 'A' }, { teamId: TEAMS[5].id, grade: 'F' }],
  standings: TEAMS.map((t, i) => ({ teamId: t.id, name: t.name, total: t.total, place: i + 1 })),
});

/** Plays the sample recap on a loop while it is on screen. With reduced motion it holds on the champion. */
function RecapSample({ season }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext?.('2d');
    if (!g) return undefined;
    g.setTransform(0.5, 0, 0, 0.5, 0, 0); // the scenes are drawn for a 720 x 1280 video
    const scenes = sampleRecap(season);
    const total = scenes.reduce((sum, s) => sum + sceneSeconds(s), 0);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let live = true;
    let seen = false;
    let raf = 0;
    let looks = null;
    let at = 0;
    let before = 0;
    const tick = (now) => {
      at = (at + Math.min(0.1, Math.max(0, now - before) / 1000)) % total;
      before = now;
      let t = at;
      const s = scenes.find((x) => { if (t < sceneSeconds(x)) return true; t -= sceneSeconds(x); return false; }) || scenes[0];
      drawScene(g, s, looks, t);
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      if (!live || !looks) return;
      if (still) { drawScene(g, scenes[scenes.length - 1], looks, 3); return; }
      if (seen) { before = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const eye = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); }) : null;
    if (eye) eye.observe(el); else seen = true;
    Promise.all([loadLooks(TEAMS), document.fonts?.load?.('800 40px "Showdown Display"').catch(() => {})]).then(([l]) => {
      looks = l;
      if (live) drawScene(g, scenes[0], looks, 1.5);
      play();
    });
    return () => { live = false; eye?.disconnect(); cancelAnimationFrame(raf); };
  }, [season]);
  return <canvas ref={canvas} width={360} height={640} role="img" aria-label="Sample recap: the teams, the draft grades, the final standings, last place and the champion" />;
}

export default function PassExamples({ league }) {
  const [savage, setSavage] = useState(true);
  return (
    <>
      <section className="playoff-card">
        <h2>Five draft room looks</h2>
        <p className="playoff-muted">You pick one, and everyone in the league drafts in it.</p>
        <div className="sdx-rooms" role="group" aria-label="Draft room looks" tabIndex={0}>
          {DRAFT_LOOKS.map((l) => (
            <figure key={l.id}>
              <img src={`/pass/${l.id}.webp`} width="516" height="1024" loading="lazy" alt={`The draft room in ${l.name}`} />
              <figcaption>{l.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="playoff-card">
        <div className="sdx-switchrow">
          <div>
            <h2>Savage roasts</h2>
            <p className="playoff-muted">{savage ? 'The line under each draft grade, with the gloves off.' : 'This is the regular version every league gets.'}</p>
          </div>
          <button type="button" role="switch" aria-checked={savage} aria-label="Show savage roasts" className={`pa-switch${savage ? ' is-on' : ''}`} onClick={() => setSavage(!savage)}><span /></button>
        </div>
        <ul className="grade-list">
          {SAMPLE_ROASTS.map((r) => (
            <li key={r.team}>
              <span className="grade-text"><strong>{r.team}</strong><span>{savage ? r.savage : r.regular}</span></span>
              <span className={`grade-mark ${r.grade === 'A' ? 'is-a' : r.grade === 'F' ? 'is-low' : ''}`}>{r.grade}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="playoff-card sdx-recap">
        <h2>Season recap video</h2>
        <p className="playoff-muted">Made from your own league and ready to send to the group chat. Yours also shows the first pick, the top scorer and the steal of the draft.</p>
        <RecapSample season={league.season} />
      </section>
      <section className="playoff-card sdx-trophies">
        <h2>Trophy case</h2>
        <p className="playoff-muted">Every champion stays on the shelf, year after year. You can add past ones too.</p>
        <TrophyShelf trophies={[
          { season: league.season, team: 'Waiver Wire Wizards', points: 214.6, last: 'The Long Snappers' },
          { season: league.season - 1, team: 'Bench Mob', last: 'Sunday Scaries' },
          { season: league.season - 2, team: 'Hail Mary Poppins' },
        ]} />
      </section>
    </>
  );
}
