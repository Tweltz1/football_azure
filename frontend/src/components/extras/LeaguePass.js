// The League Pass page (More > League Pass, organizer only): what it adds, buying it in the iPhone app, and once the
// league has it, the draft room look, the roast setting, the trophy case and the season recap.
import React, { useState } from 'react';
import { useAuth } from '../../AuthContext';
import { haptic } from '../../playoffapp/native';
import { PLAYOFF_APP_URL } from '../GetPlayoffApp';
import { PASS_PRODUCT, buy, canBuy, useOwned, useSparePass as addSparePass } from './store';
import { DRAFT_LOOKS } from './draftThemes';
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

const WHAT = [
  ['Draft room looks', 'Five of them, from a snow game to a chalkboard. Everyone in the league sees the one you pick.'],
  ['Savage roasts', 'Draft grades with the gloves off.'],
  ['Season recap video', 'Picks, steals and the final standings in one clip to send the group chat.'],
  ['Trophy case', 'Every champion on the shelf, and it carries over each year.'],
];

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
    return (
      <>
        <header className="pa-largetitle"><h1>League Pass</h1></header>
        <section className="playoff-card sdx-pass">
          <div className="sdx-pass-looks">{DRAFT_LOOKS.map((l) => <LookSwatch key={l.id} look={l} />)}</div>
          <p className="sdx-pass-lead">Extras for everyone in {league.name}. You buy it once, and it stays with this league every season.</p>
          <dl>{WHAT.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          {mine.unusedPasses > 0 ? (
            <button type="button" className="playoff-primary" disabled={busy} onClick={() => run(async () => { await addSparePass(league.id); haptic('success'); return ''; })}>{busy ? 'Adding' : 'Use the League Pass you have'}</button>
          ) : canBuy() ? (
            <button type="button" className="playoff-primary" disabled={busy} onClick={purchase}>{busy ? 'One moment' : `Get League Pass for ${mine.price(PASS_PRODUCT)}`}</button>
          ) : (
            <p>League Pass is sold in the <a href={PLAYOFF_APP_URL}>iPhone app</a>. Once you have it, it works here too.</p>
          )}
          {note && <p role="status">{note}</p>}
          <p className="playoff-muted">One payment, no subscription. Playing stays free for everyone.</p>
        </section>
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

const HIDE = 'showdown-pass-card';
/** Home, organizer only, until they close it: one card that says the League Pass exists. */
export function LeaguePassCard({ league, go }) {
  const key = `${HIDE}-${league.id}`;
  const [hidden, setHidden] = useState(() => { try { return !!window.localStorage.getItem(key); } catch (e) { return false; } });
  if (hidden || league.pass || !league.isCommissioner || league.guest || league.teams.length < 2) return null;
  const close = () => { try { window.localStorage.setItem(key, '1'); } catch (e) { /* private mode */ } setHidden(true); };
  return (
    <section className="playoff-card sdx-passcard">
      <div className="sdx-pass-looks">{DRAFT_LOOKS.slice(0, 3).map((l) => <LookSwatch key={l.id} look={l} />)}</div>
      <h2>{league.draft.status === 'done' ? 'Give your champion a trophy case' : 'Dress up your draft room'}</h2>
      <p className="playoff-muted">{league.draft.status === 'done' ? 'League Pass also adds a season recap video and savage roasts.' : 'League Pass adds draft room looks, savage roasts, a recap video and a trophy case.'}</p>
      <div className="playoff-row">
        <button type="button" onClick={() => go('pass')}>See League Pass</button>
        <button type="button" className="playoff-link" onClick={close}>Hide this</button>
      </div>
    </section>
  );
}
