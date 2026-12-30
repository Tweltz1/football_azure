// The League Pass page (More > League Pass, organizer only): a real example of each extra, buying it in the iPhone app, and once the
// league has it, the draft room look, the roast setting, the trophy case and the season recap.
import React, { useState } from 'react';
import { useAuth } from '../../AuthContext';
import { haptic } from '../../playoffapp/native';
import { PLAYOFF_APP_URL } from '../GetPlayoffApp';
import { PASS_PRODUCT, buy, canBuy, useOwned, useSparePass as addSparePass } from './store';
import { DRAFT_LOOKS } from './draftThemes';
import { CloseX, usePromo } from './promos';
import { myGear } from '../ChampionGear';
import PassExamples from './PassExamples';
import TrophyCase from './TrophyCase';
import SeasonRecap from './SeasonRecap';
import './extras.css';

/** A tiny draft board in a look's own colors. */
export function LookSwatch({ look }) {
  const [back, card, ink] = look.swatch;
  return (
    <svg viewBox="0 0 96 60" className="sdx-swatch" aria-hidden="true">
      <rect width="96" height="60" fill={back} />
      <rect x="8" y="8" width="52" height="6" rx="1" fill={ink} />
      {[0, 1, 2, 3].map((c) => [0, 1].map((r) => (
        <rect key={`${c}${r}`} x={8 + c * 20.5} y={21 + r * 16} width="18" height="13" rx="2" fill={(c + r * 3) % 4 === 3 ? card : ['#e5484d', '#30a46c', '#3e63dd', '#f76b15'][(c + r * 2) % 4]} />
      )))}
    </svg>
  );
}

export default function LeaguePass({ league, act, reload }) {
  const { user } = useAuth() || {};
  const mine = useOwned(!league.pass);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const run = async (work) => {
    setBusy(true);
    setNote('');
    try { setNote((await work()) || ''); } catch (e) { setNote(e.message); haptic('error'); }
    await reload();
    setBusy(false);
  };
  const purchase = () => run(async () => {
    const r = await buy(PASS_PRODUCT, user?.userId, league.id);
    if (r.passAdded) { haptic('success'); return ''; }
    if (r.status === 'pending') return 'Waiting for approval. The pass turns on by itself once it goes through.';
    if (r.status === 'saving') return "Apple has your purchase, but we couldn't save it yet. It finishes on its own next time you open the app with a connection.";
    return r.note || '';
  });

  if (!league.pass) {
    const get = mine.unusedPasses > 0 ? (
      <button type="button" className="playoff-primary" disabled={busy} onClick={() => run(async () => { await addSparePass(league.id); haptic('success'); return ''; })}>{busy ? 'Adding' : 'Use the League Pass you have'}</button>
    ) : canBuy() ? (
      <button type="button" className="playoff-primary" disabled={busy} onClick={purchase}>{busy ? 'One moment' : `Get League Pass for ${mine.price(PASS_PRODUCT)}`}</button>
    ) : (
      <p>League Pass is sold in the <a href={PLAYOFF_APP_URL}>iPhone app</a>. Once you have it, it works here too.</p>
    );
    const status = note && <p role="status">{note}</p>;
    return (
      <>
        <header className="pa-largetitle"><h1>League Pass</h1></header>
        <section className="playoff-card sdx-pass">
          <p className="sdx-pass-lead">Draft room looks, savage roasts, a season recap video and a trophy case, for everyone in {league.name}.</p>
          {get}
          {status}
          <p className="playoff-muted">One payment, and it stays with this league every season. Playing stays free for everyone. The examples below come from a made-up league.</p>
        </section>
        <PassExamples league={league} />
        <section className="playoff-card sdx-pass">{get}{status}</section>
      </>
    );
  }

  const theme = league.settings.theme || '';
  const savage = league.settings.roast === 'savage';
  return (
    <>
      <header className="pa-largetitle"><h1>League Pass</h1></header>
      <section className="playoff-card">
        <h2>Draft room look</h2>
        <div className="sdx-looks" role="radiogroup" aria-label="Draft room look">
          {[{ id: '', name: 'Regular', swatch: ['#101014', '#26262e', '#ffffff'] }, ...DRAFT_LOOKS].map((l) => (
            <button key={l.id || 'regular'} type="button" role="radio" aria-checked={theme === l.id} className={theme === l.id ? 'active' : ''} onClick={() => theme !== l.id && act('extras', { theme: l.id }, l.id ? `The draft room is now ${l.name}.` : 'Back to the regular draft room.')}>
              <LookSwatch look={l} /><span>{l.name}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="playoff-card sdx-switchrow">
        <div>
          <h2>Savage roasts</h2>
          <p className="playoff-muted">{league.draft.status === 'done' ? 'Changes the line under every draft grade. The grades stay the same.' : 'Used for the draft grades when your draft ends.'}</p>
        </div>
        <button type="button" role="switch" aria-checked={savage} aria-label="Savage roasts" className={`pa-switch${savage ? ' is-on' : ''}`} onClick={() => act('extras', { roast: savage ? '' : 'savage' })}><span /></button>
      </section>
      <SeasonRecap league={league} early />
      <TrophyCase league={league} act={act} edit />
    </>
  );
}

/** Organizer, once the draft time is set (Setup's draft page and Home): the five draft room looks. */
function DraftLookRow({ league, go, closed, close }) {
  if (closed || !league.settings.draftStartAt) return null;
  return (
    <section className="playoff-card sdx-lookrow">
      <h2>Pick a draft room look</h2>
      <CloseX label="Hide draft room looks for good" onClick={close} />
      <div className="sdx-lookpics">
        {DRAFT_LOOKS.map((l) => <img key={l.id} src={`${process.env.PUBLIC_URL || ''}/pass/${l.id}.webp`} alt={l.name} width="516" height="1024" loading="lazy" />)}
      </div>
      <p className="playoff-muted">Everyone in the league sees it on draft day. Comes with League Pass.</p>
      <button type="button" onClick={() => go('pass')}>See League Pass</button>
    </section>
  );
}

/** Organizer only, until they close it: the draft room looks before the draft, the trophy case after the Super Bowl. */
export function LeaguePassCard({ league, go }) {
  const [closed, close] = usePromo(`pass-${league.id}`);
  const [old] = useState(() => { try { return !!window.localStorage.getItem(`showdown-pass-card-${league.id}`); } catch (e) { return false; } });
  if (league.pass || !league.isCommissioner || league.guest) return null;
  if (league.draft.status === 'setup') return <DraftLookRow league={league} go={go} closed={closed || old} close={close} />;
  // Their own champion or last place shirt is on Home then, and one is enough.
  if (closed || old || !league.seasonOver || myGear(league)) return null;
  return (
    <section className="playoff-card sdx-lookrow">
      <h2>Give your champion a trophy case</h2>
      <CloseX label="Hide this for good" onClick={close} />
      <p className="playoff-muted">League Pass also adds a season recap video and savage roasts.</p>
      <button type="button" onClick={() => go('pass')}>See League Pass</button>
    </section>
  );
}
