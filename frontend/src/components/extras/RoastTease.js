// Draft grades in a league without the League Pass: the start of each team's savage roast. The server only sends the start,
// so the blurred part is filler, not the real words.
import React from 'react';
import { CloseX } from './promos';

const FILLER = 'and nobody in this league will ever let them forget about it';

export const RoastTease = ({ text }) => (
  <span className="sdx-tease">{text} <span className="sdx-tease-rest" aria-hidden="true">{FILLER.slice(0, 24 + (text.length % 4) * 9)}</span></span>
);

/** Under the list: where the rest is. Only organizers can buy the pass, so a member gets a message to send instead. */
export function RoastTeaseEnd({ league, onPass, onTell, onClose }) {
  return (
    <div className="sdx-tease-end">
      <p>{league.isCommissioner ? 'Read the savage roasts with League Pass.' : 'The savage roasts come with League Pass, which your organizer can add.'}</p>
      <button type="button" onClick={league.isCommissioner ? onPass : onTell}>{league.isCommissioner ? 'See League Pass' : 'Tell your organizer'}</button>
      <CloseX label="Hide the savage roasts for good" onClick={onClose} />
    </div>
  );
}

/** What "Tell your organizer" puts in the chat box. Nothing is sent until the person taps Send. */
export function tellOrganizer(league) {
  const team = league.teams.find((t) => t.ownerId && t.ownerId === league.commissionerId);
  const name = team?.name || league.commissionerName;
  return `${name ? `@${name} can` : 'Can'} we get League Pass? I want to read the savage roasts.`;
}
