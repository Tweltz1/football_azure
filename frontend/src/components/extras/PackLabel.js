// Draft clock: the name of the pack behind the walk-up effect that's playing, for people who don't have it. Never for the
// person picking (the draft room only shows effects to everyone else).
import React from 'react';
import { PACKS } from './packPics';
import { useOwned } from './store';
import { CloseX, usePromo } from './promos';

export default function PackLabel({ effect, go }) {
  const [closed, close] = usePromo('walkup-label');
  const mine = useOwned(!closed);
  const pack = PACKS.find((p) => p.id === effect);
  if (closed || !pack || !mine.ready || mine.packs.includes(pack.id)) return null;
  return (
    <div className="sdx-packlabel">
      <button type="button" className="playoff-link" aria-label={`See the ${pack.name} team pack`} onClick={() => go(`myteam/${pack.id}`)}>{pack.name}</button>
      <CloseX label="Hide pack names for good" onClick={close} />
    </div>
  );
}
