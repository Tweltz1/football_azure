export const SKILLS = [
  { id: 'attack', name: 'Attack', color: 0xb04a3a },
  { id: 'strength', name: 'Strength', color: 0x3a8a4a },
  { id: 'defence', name: 'Defence', color: 0x4a6ab0 },
  { id: 'hitpoints', name: 'Hitpoints', color: 0xc03a3a },
  { id: 'archery', name: 'Archery', color: 0x5a8a3a },
  { id: 'magic', name: 'Magic', color: 0x6a5ac8 },
  { id: 'woodcutting', name: 'Woodcutting', color: 0x6a8a3a },
  { id: 'firemaking', name: 'Firemaking', color: 0xd07a2a },
  { id: 'fishing', name: 'Fishing', color: 0x4a8ab0 },
  { id: 'cooking', name: 'Cooking', color: 0x8a4a8a },
  { id: 'mining', name: 'Mining', color: 0x7a6a5a },
  { id: 'smithing', name: 'Smithing', color: 0x6a6a6a },
  { id: 'crafting', name: 'Crafting', color: 0xa0784a },
];
export const MAX_LEVEL = 100;

// Leveling pace, all in one place. HOURS = rough play time from level 1 to that level
// using the best method you have; RATE = typical XP per hour at a level (better trees,
// ores, fish and monsters give more XP as you go). The XP table is built from both.
export const HOURS = [[1, 0], [10, 1 / 3], [25, 2], [50, 15], [75, 60], [100, 200]];
const RATE = (L) => 9000 * (1 + L / 9);
const hoursAt = (L) => {
  for (let i = 1; i < HOURS.length; i++) {
    const [l0, h0] = HOURS[i - 1], [l1, h1] = HOURS[i];
    if (L <= l1) {
      const t = (L - l0) / (l1 - l0);
      return h0 === 0 ? h1 * t * t : h0 * Math.pow(h1 / h0, t); // eases in, then grows steadily
    }
  }
  return HOURS[HOURS.length - 1][1];
};
const TABLE = [0, 0];
for (let L = 2; L <= MAX_LEVEL + 1; L++) {
  const dh = hoursAt(Math.min(L, MAX_LEVEL)) - hoursAt(L - 1);
  TABLE[L] = Math.round(TABLE[L - 1] + Math.max(dh, 0.004) * RATE(L - 1));
}
export const xpFor = (L) => TABLE[Math.min(MAX_LEVEL + 1, Math.max(1, L))];
export function levelFor(xp) {
  let L = 1;
  while (L < MAX_LEVEL && xp >= TABLE[L + 1]) L++;
  return L;
}
export function combatLevel(lv) {
  const melee = (lv.attack + lv.strength) * 0.325;
  const rng = lv.archery * 0.49, mag = (lv.magic || 1) * 0.49;
  return Math.floor((lv.defence + lv.hitpoints) * 0.25 + Math.max(melee, rng, mag));
}
