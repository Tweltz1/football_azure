// The ability of each mask, by number, without loading any graphics. Keep in step with src/world/masks.js.
const CANS = ['sniff', 'leap', 'sight', 'squeeze', 'strong', 'glow', 'squeeze', 'sniff', 'leap', 'leap', 'sniff', 'sight', 'squeeze', 'glow', 'strong', 'sight', 'glow', 'strong'];
export const canOf = (n) => CANS[n] ?? null;
