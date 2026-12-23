import { MASKS } from './people.js';
// Nobody types a name. Everybody gets a word and their mask, so there is nothing personal to see.
export const WORDS = ['Quiet', 'Lucky', 'Midnight', 'Velvet', 'Wandering', 'Copper', 'Sleepy', 'Clever', 'Paper', 'Silver', 'Restless', 'Gentle', 'Lantern', 'Bold', 'Hidden', 'Tuesday', 'Marble', 'Curious', 'Humble', 'Golden', 'Faraway', 'Ginger', 'Patient', 'Spare', 'Merry', 'Inky', 'Honest', 'Amber', 'Late', 'Brave'];
export const nameOf = (word, mask) => `${WORDS[word % WORDS.length]} ${MASKS[mask % MASKS.length].name}`;
