// Small NFL team mark next to a team abbreviation. On the website it's the team's logo (ESPN's image);
// inside the iPhone app it's a badge in the team's color instead, since App Review turns down unlicensed
// league logos.
import React, { useState } from 'react';
import { inApp } from '../native/authSession';
import { inPlayoffApp } from '../playoffapp/native';

const COLORS = {
  ARI: '#97233F', ATL: '#A71930', BAL: '#241773', BUF: '#00338D', CAR: '#0085CA', CHI: '#0B162A', CIN: '#FB4F14', CLE: '#311D00',
  DAL: '#003594', DEN: '#FB4F14', DET: '#0076B6', GB: '#203731', HOU: '#03202F', IND: '#002C5F', JAX: '#006778', KC: '#E31837',
  LAC: '#0080C6', LAR: '#003594', LV: '#000000', MIA: '#008E97', MIN: '#4F2683', NE: '#002244', NO: '#9F8958', NYG: '#0B2265',
  NYJ: '#125740', PHI: '#004C54', PIT: '#101820', SEA: '#002244', SF: '#AA0000', TB: '#D50A0A', TEN: '#0C2340', WAS: '#5A1414',
};
const ESPN = { WAS: 'wsh' };

export default function TeamMark({ team, size = 18 }) {
  const [broken, setBroken] = useState(false);
  if (!team || !COLORS[team]) return null;
  if (inApp() || inPlayoffApp() || broken) {
    return <span className="team-mark team-mark-badge" style={{ width: size, height: size, background: COLORS[team] }} aria-hidden="true" />;
  }
  return (
    <img
      className="team-mark"
      src={`https://a.espncdn.com/i/teamlogos/nfl/500/${ESPN[team] || team.toLowerCase()}.png`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}
