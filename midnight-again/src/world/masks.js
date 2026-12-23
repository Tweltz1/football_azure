// What each mask can do. Three masks share each ability, so a friend's mask can stand in for yours.
import { MASKS } from '../people.js';
export const CAN = {
  leap: { name: 'Leap', verb: 'Leap up', short: 'Jumps over and up onto things', need: 'a mask that can leap', masks: ['rabbit', 'frog', 'stag'] },
  strong: { name: 'Strength', verb: 'Heave', short: 'Moves what nobody else can', need: 'a strong mask', masks: ['bear', 'elephant', 'ram'] },
  squeeze: { name: 'Squeeze', verb: 'Squeeze in', short: 'Fits through tiny places', need: 'a mask small enough to squeeze through', masks: ['cat', 'mouse', 'hedgehog'] },
  sniff: { name: 'Nose', verb: 'Dig', short: 'Smells out what\'s buried nearby', need: 'a mask with a good nose', masks: ['fox', 'badger', 'crow'] },
  sight: { name: 'Night eyes', verb: 'Read it', short: 'Sees what is written in the dark', need: 'a mask that sees in the dark', masks: ['owl', 'goose', 'moon'] },
  glow: { name: 'Glow', verb: 'Light it', short: 'Lights dead lamps with a touch', need: 'a mask that can glow', masks: ['moth', 'lion', 'sun'] },
};
const by = Object.fromEntries(Object.entries(CAN).flatMap(([k, c]) => c.masks.map((m) => [m, k])));
export const canOf = (mask) => by[MASKS[mask]?.id] || null;
export const maskNo = (id) => MASKS.findIndex((m) => m.id === id);
// Who you have to help to earn each mask.
export const FROM = { mouse: 'Pip Thimble', bear: 'Barnaby Crumb', ram: 'Marguerite Bell', hedgehog: 'Old Fennimore', lion: 'The Great Cosmo', goose: 'Captain Isolde Gull', badger: 'Stoker Grimble', fox: 'Jot and Tittle', moon: 'Madame Vesper', owl: 'Ottoline Quill', stag: 'Mr. Vane', cat: 'Dot', frog: 'Mr. Penhaligon', elephant: 'Bruno Slam', rabbit: 'Hattie Plume', crow: 'Professor Quibble', sun: 'Lou', moth: 'Wick' };
