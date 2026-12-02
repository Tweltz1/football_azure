import React from 'react';
import './MoreFromWeltzcraft.css';

// "More from Weltzcraft": each Hood app points at the other two, so anyone who finds one finds all three.
// Links go to each app's web home (they open in Safari from the iPhone apps). Swap in App Store links once
// every app is live there.
export const HOOD_APPS = [
  { id: 'league', icon: '🏈', name: 'Hood League', line: 'Live fantasy football auction drafts', href: 'https://hood-league.com/?football=1' },
  { id: 'games', icon: '🎉', name: 'Weltzcraft Games', line: 'Party games for a TV and your phones', href: 'https://hood-league.com/hood-games' },
  { id: 'protocol', icon: '🕵️', name: 'Hood Protocol', line: 'Hidden-role party game: find the Crashers', href: 'https://weltzcraft.com/hoodprotocol' },
];

export default function MoreFromWeltzcraft({ current }) {
  const others = HOOD_APPS.filter((app) => app.id !== current);
  return (
    <aside className="more-weltzcraft" aria-label="More from Weltzcraft">
      <p className="more-weltzcraft-kicker">More from Weltzcraft</p>
      <div className="more-weltzcraft-list">
        {others.map((app) => (
          <a key={app.id} className="more-weltzcraft-card" href={app.href} target="_blank" rel="noopener noreferrer">
            <span className="more-weltzcraft-icon" aria-hidden="true">{app.icon}</span>
            <span>
              <strong>{app.name}</strong>
              <small>{app.line}</small>
            </span>
          </a>
        ))}
      </div>
    </aside>
  );
}
