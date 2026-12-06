import { season } from '../season.js';

// The four answer tiles share a color and icon on the TV and on phones, so players can match them at a glance.
// The colors stay the same all year; the icons follow the theme on now (see season.js).
const COLORS = ['#9b7bff', '#ff8a2a', '#3ddc97', '#ff5fa2'];
export const ANSWER_ICONS = {
  spooky: [['🦇', 'Bat'], ['🎃', 'Pumpkin'], ['👻', 'Ghost'], ['🕷️', 'Spider']],
  thanksgiving: [['🦃', 'Turkey'], ['🥧', 'Pie'], ['🌽', 'Corn'], ['🍂', 'Leaf']],
  christmas: [['🎄', 'Tree'], ['⛄', 'Snowman'], ['🎁', 'Gift'], ['🔔', 'Bell']],
  newyear: [['🎆', 'Fireworks'], ['🥳', 'Party'], ['⏰', 'Clock'], ['🎉', 'Popper']],
  valentines: [['💘', 'Heart'], ['🌹', 'Rose'], ['💌', 'Letter'], ['🍫', 'Chocolate']],
  stpatricks: [['☘️', 'Shamrock'], ['🌈', 'Rainbow'], ['🪙', 'Coin'], ['🎩', 'Hat']],
  easter: [['🐣', 'Chick'], ['🥚', 'Egg'], ['🐰', 'Bunny'], ['🌷', 'Tulip']],
  july4: [['🎇', 'Sparkler'], ['⭐', 'Star'], ['🌭', 'Hot dog'], ['🍉', 'Watermelon']],
  classic: [['⭐', 'Star'], ['⚡', 'Bolt'], ['🎈', 'Balloon'], ['🎯', 'Target']],
};
export const answerStyle = (theme = season()) => (ANSWER_ICONS[theme] || ANSWER_ICONS.classic)
  .map(([icon, name], i) => ({ icon, name, color: COLORS[i] }));
export const ANSWER_STYLE = answerStyle();

export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
