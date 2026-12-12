import React from 'react';
import { IconGift, IconHeart, IconShield, IconSprout, IconStar } from './icons';

/** The "+" for Curbsy Plus members: a small filled square with a plus, like the Plus card's dark label. */
const IconPlusBadge = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" />
    <path d="M12 7v10M7 12h10" className="jk-plus-mark" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

// Badges the server hands out (supabase/functions/_shared/junk.ts: FOUNDER_SLOTS, GIVER_LEVELS). The app only shows them.
export const GIVER_LEVELS = [
  { level: 1, name: 'Giver', at: 5, Icon: IconGift },
  { level: 2, name: 'Generous Giver', at: 15, Icon: IconHeart },
  { level: 3, name: 'Curb Hero', at: 40, Icon: IconShield },
  { level: 4, name: 'Curbsy Super Giver', at: 100, Icon: IconStar },
];
export const FOUNDER_SLOTS = 50;

const giveaways = (n) => `${n} ${n === 1 ? 'giveaway' : 'giveaways'}`;

/** The badges a member card has earned, best giver level only. */
export function earnedBadges(card) {
  if (!card) return [];
  const out = [];
  if (card.plus) out.push({ key: 'plus', name: 'Curbsy Plus member', Icon: IconPlusBadge });
  if (card.founderNo) out.push({ key: 'founder', name: `Founder #${card.founderNo}`, Icon: IconSprout });
  const level = GIVER_LEVELS.find((g) => g.level === card.giverLevel);
  if (level) out.push({ key: `giver-${level.level}`, name: level.name, Icon: level.Icon });
  return out;
}

/** Small icons right after a name. */
export function BadgeIcons({ card, size = 16 }) {
  const badges = earnedBadges(card);
  if (!badges.length) return null;
  return (
    <span className="jk-badge-icons">
      {badges.map(({ key, name, Icon }) => (
        <span key={key} className={`jk-badge-icon jk-badge-${key}`} title={name} role="img" aria-label={name}><Icon size={size} /></span>
      ))}
    </span>
  );
}

/** "Founder #12 · Generous Giver" for a member card's text line. */
export const badgeNames = (card) => earnedBadges(card).map((b) => b.name);

/** The list on your own profile: what you have and how far the next one is. */
export function BadgeList({ card }) {
  if (!card) return null;
  const counted = card.badgeGiven || 0;
  const next = GIVER_LEVELS.find((g) => counted < g.at);
  return (
    <section className="jk-badges">
      <div className="jk-list-head"><h2>Badges</h2></div>
      <ul>
        {card.plus ? (
          <li>
            <span className="jk-badge-icon jk-badge-plus"><IconPlusBadge size={20} /></span>
            <span><strong>Curbsy Plus</strong><small>Shows while your Plus is on.</small></span>
          </li>
        ) : null}
        {card.founderNo ? (
          <li>
            <span className="jk-badge-icon jk-badge-founder"><IconSprout size={20} /></span>
            <span><strong>Founder #{card.founderNo}</strong><small>One of the first {FOUNDER_SLOTS} people to post on Curbsy.</small></span>
          </li>
        ) : null}
        {GIVER_LEVELS.map((g) => {
          const have = counted >= g.at;
          return (
            <li key={g.level} className={have ? '' : 'jk-badge-locked'}>
              <span className={`jk-badge-icon jk-badge-giver-${g.level}`}><g.Icon size={20} /></span>
              <span>
                <strong>{g.name}</strong>
                <small>{have ? `Gave away ${g.at}+ things.` : next === g ? `${giveaways(g.at - counted)} to go.` : `Give away ${g.at} things.`}</small>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="jk-muted jk-badges-note">A giveaway counts when someone comes from at least a few blocks away and taps Got it. Each person counts up to 3 times.</p>
    </section>
  );
}
