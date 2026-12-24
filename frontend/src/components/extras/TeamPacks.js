// My team > Team packs: pick one of the three packs to see it (everything moves). An owned pack has its pictures and
// switches; the others can be bought in the iPhone app.
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../AuthContext';
import { haptic, inPlayoffApp, showSampleDraftCard, cardReasonText } from '../../playoffapp/native';
import { PLAYOFF_APP_URL } from '../GetPlayoffApp';
import { teamColor } from '../teamLook';
import { TeamPic } from '../teamPics';
import { PACKS, PACK_PICS } from './packPics';
import { buy, canBuy, useOwned } from './store';
import WalkupEffect from './WalkupEffect';
import './extras.css';

/** One thing a pack does: a small moving preview, what it is, and its switch once the pack is yours. */
const PackRow = ({ demo, label, sub, on, onClick }) => (
  <div className="sdx-packrow">
    <span className="sdx-thumb" aria-hidden="true"><span>{demo}</span></span>
    <span className="sdx-packrow-text"><strong>{label}</strong><small>{sub}</small></span>
    {onClick && <button type="button" role="switch" aria-checked={on} aria-label={label} className={`pa-switch${on ? ' is-on' : ''}`} onClick={onClick}><span /></button>}
  </div>
);

/** open: a pack's id to start on, opened and scrolled to (tapped from the draft clock). */
export default function TeamPacks({ team, save, open = '' }) {
  const { user } = useAuth() || {};
  const mine = useOwned();
  const [all, setAll] = useState(!!open);
  const [picked, setPicked] = useState(open);
  const top = useRef(null);
  useEffect(() => { if (open) top.current?.scrollIntoView?.({ block: 'start' }); }, [open]);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');

  const get = async (p) => {
    setBusy(p.id);
    setNote('');
    try {
      const r = await buy(p.product, user?.userId);
      if (r.packs?.includes(p.id)) haptic('success');
      setNote(r.status === 'pending' ? 'Waiting for approval. The pack turns on by itself once it goes through.'
        : r.status === 'saving' ? "Apple has your purchase, but we couldn't save it yet. It finishes on its own next time you open the app with a connection."
          : r.note || '');
    } catch (e) { setNote(e.message); haptic('error'); }
    setBusy('');
  };
  const preview = async (p) => {
    const r = await showSampleDraftCard(p.id);
    setNote(r.started ? 'Lock your iPhone to see it. The sample goes away in 2 minutes.' : cardReasonText(r.reason));
  };

  const color = teamColor(team.id, team);
  const disc = (key, size = 44) => <span key={key} className="team-avatar" style={{ width: size, height: size, background: color, '--team-color': color }}><TeamPic name={key} size={Math.round(size * 0.86)} /></span>;
  // Opens on the pack the team is wearing, then one they own, then the first.
  const p = PACKS.find((x) => x.id === picked) || PACKS.find((x) => x.pics.includes(team.badge) || x.id === team.effect) || PACKS.find((x) => mine.packs.includes(x.id)) || PACKS[0];
  const has = mine.packs.includes(p.id);
  return (
    <section ref={top} className="playoff-card team-look sdx-packsection">
      <button type="button" className="team-look-head" aria-expanded={all} onClick={() => setAll(!all)}>
        {disc('fire-dragon', 48)}
        <span><strong>Team packs</strong><small>Animated pictures, walk-up effects and Lock Screen cards</small></span>
        <span className="team-look-chevron" aria-hidden="true">{all ? '−' : '+'}</span>
      </button>
      {all && <div className="sdx-packs">
        <div className="sdx-packtabs" role="tablist" aria-label="Team packs">
          {PACKS.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === p.id} className={x.id === p.id ? 'active' : ''} onClick={() => { haptic('select'); setNote(''); setPicked(x.id); }}>
              {disc(x.pics[0], 40)}<strong>{x.name}</strong><small>{mine.packs.includes(x.id) ? 'Yours' : canBuy() ? mine.price(x.product) : 'Not yours yet'}</small>
            </button>
          ))}
        </div>
        <div className="sdx-pack" role="tabpanel" aria-label={p.name}>
          <div className="sdx-pack-pics" {...(has ? { role: 'radiogroup', 'aria-label': `${p.name} pictures` } : {})}>
            {p.pics.map((key) => {
              const face = <>{disc(key, 52)}<small>{PACK_PICS[key].label}</small></>;
              return has
                ? <button key={key} type="button" role="radio" aria-checked={team.badge === key} className={team.badge === key ? 'active' : ''} onClick={() => save({ badge: key })}>{face}</button>
                : <span key={key}>{face}</span>;
            })}
          </div>
          <PackRow label="Walk-up effect" sub={p.walkup} on={team.effect === p.id} onClick={has ? () => save({ effect: team.effect === p.id ? '' : p.id }) : null}
            demo={<span className="sdx-clockdemo"><WalkupEffect key={p.id} kind={p.id} loop /><strong>{team.name}</strong></span>} />
          <PackRow label="Lock Screen card" sub="Your draft card on iPhone" on={team.cardStyle === p.id} onClick={has ? () => save({ cardStyle: team.cardStyle === p.id ? '' : p.id }) : null}
            demo={<span className="sdx-carddemo" style={{ background: p.look.back }}><small>Round 2, pick 14</small><strong style={{ color: p.look.title }}>Your pick is close</strong></span>} />
          {has && canBuy() && inPlayoffApp() && <button type="button" className="sdx-pack-try" onClick={() => preview(p)}>Try the card on my Lock Screen</button>}
          {!has && (canBuy()
            ? <button type="button" className="playoff-primary" disabled={!!busy || !mine.ready} onClick={() => get(p)}>{busy === p.id ? 'One moment' : `Get ${p.name} for ${mine.price(p.product)}`}</button>
            : <p>Sold in the <a href={PLAYOFF_APP_URL}>iPhone app</a>. Once you have it, it works here too.</p>)}
          {!has && <p className="playoff-muted">One payment. Use it in every league you play in.</p>}
          {note && <p role="status">{note}</p>}
        </div>
      </div>}
    </section>
  );
}
