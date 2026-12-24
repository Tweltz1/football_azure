// My team > Team packs: three packs. Owned packs show their pictures and switches; the rest can be looked at
// (everything moves) and bought in the iPhone app.
import React, { useState } from 'react';
import { useAuth } from '../../AuthContext';
import { haptic, inPlayoffApp, showSampleDraftCard, cardReasonText } from '../../playoffapp/native';
import { PLAYOFF_APP_URL } from '../GetPlayoffApp';
import { teamColor } from '../teamLook';
import { TeamPic } from '../teamPics';
import { PACKS, PACK_PICS } from './packPics';
import { buy, canBuy, useOwned } from './store';
import WalkupEffect from './WalkupEffect';
import './extras.css';

const Switch = ({ on, label, sub, onClick }) => (
  <div className="sdx-packrow">
    <span><strong>{label}</strong><small>{sub}</small></span>
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`pa-switch${on ? ' is-on' : ''}`} onClick={onClick}><span /></button>
  </div>
);

export default function TeamPacks({ team, save }) {
  const { user } = useAuth() || {};
  const mine = useOwned();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState('');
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
  const choice = (key) => (
    <button key={key} type="button" role="radio" aria-checked={team.badge === key} className={team.badge === key ? 'active' : ''} onClick={() => save({ badge: key })}>
      {disc(key)}<small>{PACK_PICS[key].label}</small>
    </button>
  );
  return (
    <section className="playoff-card team-look">
      <button type="button" className="team-look-head" aria-expanded={all} onClick={() => setAll(!all)}>
        {disc('fire-dragon', 48)}
        <span><strong>Team packs</strong><small>Animated pictures, walk-up effects and Lock Screen cards</small></span>
        <span className="team-look-chevron" aria-hidden="true">{all ? '−' : '+'}</span>
      </button>
      {all && <div className="sdx-packs">
        {PACKS.map((p) => {
          const has = mine.packs.includes(p.id);
          const shown = has || open === p.id;
          return (
            <div key={p.id} className="sdx-pack">
              <button type="button" className="sdx-pack-head" aria-expanded={shown} disabled={has} onClick={() => { haptic('select'); setNote(''); setOpen(open === p.id ? '' : p.id); }}>
                <strong>{p.name}</strong>
                {!has && <span>{shown ? 'Close' : canBuy() ? `Look inside, ${mine.price(p.product)}` : 'Look inside'}</span>}
              </button>
              <div className={has ? 'team-look-badges' : 'sdx-pack-pics'} {...(has ? { role: 'radiogroup', 'aria-label': `${p.name} pictures` } : {})}>
                {p.pics.map((key) => (has ? choice(key) : disc(key)))}
              </div>
              {shown && (
                <>
                  <div className="sdx-clockdemo"><WalkupEffect kind={p.id} loop /><strong>{team.name}</strong><small>On the clock</small></div>
                  {has ? <Switch label="Walk-up effect" sub={p.walkup} on={team.effect === p.id} onClick={() => save({ effect: team.effect === p.id ? '' : p.id })} />
                    : <p className="playoff-muted">{p.walkup} every time you're up. The whole league sees it.</p>}
                  <div className="sdx-carddemo" style={{ background: p.look.back }}><small>Round 2, pick 14 of 135</small><strong style={{ color: p.look.title }}>Your pick is close</strong></div>
                  {has ? <Switch label="Lock Screen card" sub="Your draft card on iPhone" on={team.cardStyle === p.id} onClick={() => save({ cardStyle: team.cardStyle === p.id ? '' : p.id })} />
                    : <p className="playoff-muted">A matching Lock Screen card for your iPhone during the draft.</p>}
                  {has && canBuy() && inPlayoffApp() && <button type="button" className="playoff-link" onClick={() => preview(p)}>Try it on my Lock Screen</button>}
                  {!has && (canBuy()
                    ? <button type="button" className="playoff-primary" disabled={!!busy || !mine.ready} onClick={() => get(p)}>{busy === p.id ? 'One moment' : `Get ${p.name} for ${mine.price(p.product)}`}</button>
                    : <p>Sold in the <a href={PLAYOFF_APP_URL}>iPhone app</a>. Once you have it, it works here too.</p>)}
                  {!has && <p className="playoff-muted">One payment. Use it in every league you play in.</p>}
                </>
              )}
            </div>
          );
        })}
        {note && <p role="status">{note}</p>}
      </div>}
    </section>
  );
}
