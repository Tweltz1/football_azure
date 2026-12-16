// The two newest corners of the realm, each with its own land, people and creatures:
// Frosthelm, a great snow peak in the north-east with the lodge town of Rimehold under it, and the
// Tanglewild, a steaming jungle in the south-west where the little Tikka live up on stilts in Canopy Hollow.

export const FRONTIER_TOWNS = [
  { id: 'rimehold', name: 'Rimehold', x: 2050, z: -1750, region: 'frosthelm' },
  { id: 'canopy', name: 'Canopy Hollow', x: -2050, z: 1900, region: 'tanglewild' },
];

// The Frostkin: tall, pale, wrapped in furs. The Tikka: small and bright, big ears, always busy.
const FROST = { skin: 0xe4e4ea, hair: 0xe8e8f0, outfit: 'ranger', tone: 3, tall: 1.1, build: 1.05 };
const TIKKA = { skin: 0x3a9a8a, hairOn: false, beard: false, ears: true, tall: 0.6, headScale: 1.5, pants: 0x5a3a22, boots: 0x3a2a1a };

export function buildFrontier() {
  const buildings = [], npcs = [], spawns = [], stations = [], resources = [];
  // ----- Rimehold: snow-roofed log lodges round a great fire
  {
    const X = 2050, Z = -1750;
    buildings.push({ type: 'inn', x: X - 20, z: Z - 6, rot: 0, name: 'The Long Night', range: true, style: 'lodge' });
    buildings.push({ type: 'shop', x: X + 18, z: Z - 10, rot: 0, shop: 'rime_furs', name: 'Furs and Flint', style: 'lodge' });
    buildings.push({ type: 'smithy', x: X + 4, z: Z - 26, rot: 0 });
    for (const [dx, dz, rot] of [[-34, 18, 1.2], [30, 20, -1.1], [-6, 32, 3.1], [36, -24, -0.6], [-38, -26, 0.7]]) buildings.push({ type: 'cabin', x: X + dx, z: Z + dz, rot, style: 'lodge' });
    for (const [dx, dz] of [[-12, 12], [14, 8], [0, -14]]) buildings.push({ type: 'logpile', x: X + dx, z: Z + dz, rot: dx, prop: true });
    stations.push({ kind: 'campfire', x: X, z: Z + 4 }, { kind: 'furnace', x: X + 8, z: Z - 22 }, { kind: 'anvil', x: X, z: Z - 22 });
    npcs.push({ id: 'inn_r', name: 'Hrefna', x: X - 21, z: Z + 0.8, inn: true, chest: [X - 22.2, Z - 0.1, 0], look: { ...FROST, body: 'woman', beard: false, shirt: 0x6a4a3a } });
    npcs.push({ id: 'ylva', name: 'Hearth-Mother Ylva', x: X + 2, z: Z + 9, stay: true, look: { ...FROST, body: 'woman', beard: false, style: 'long', hat: 'hood', hatColor: 0xd8d0c0, shirt: 0x8a2a2a }, talk: ['The fire in the middle of Rimehold has burned for three hundred winters. I keep it. That is all a Hearth-Mother is.', 'Up here the cold is not weather. It is a neighbour, and not a kind one.'] });
    npcs.push({ id: 'sten_rime', name: 'Sten the furrier', x: X + 18, z: Z - 3.5, shop: 'rime_furs', look: { ...FROST, beard: 'beard', shirt: 0x5a4a3a, hat: 'hood', hatColor: 0x8a7a6a }, talk: ['Wolf, bear, ibex. If it had fur, I have sewn it.'] });
    npcs.push({ id: 'brandr', name: 'Brandr the ice-cutter', x: X - 10, z: Z + 20, look: { ...FROST, beard: 'beard', shirt: 0x3a4a5a }, talk: ['I cut blocks from the lake and haul them down to Harlow. They pay me in grain. The grain freezes.', 'Never lick the anvil up here. Ask me how I know.'] });
    npcs.push({ id: 'sigrun', name: 'Sigrun the guide', x: X + 22, z: Z + 26, look: { ...FROST, body: 'woman', beard: false, style: 'buns', shirt: 0x4a5a3a }, talk: ['I take climbers up the peak. Most of them come back down. The fast way, mostly.', 'If the wind sings, turn round. The yeti are out.'] });
    // what lives on the mountain
    spawns.push({ m: 'snow_hare', x: X - 120, z: Z + 60, n: 5, r: 30 }, { m: 'ibex', x: X + 180, z: Z - 120, n: 4, r: 30 }, { m: 'elk', x: X - 160, z: Z - 200, n: 4, r: 30 }, { m: 'snow_leopard', x: X + 120, z: Z - 380, n: 2, r: 26 });
    spawns.push({ m: 'frost_wolf', x: X + 240, z: Z - 260, n: 4, r: 30 }, { m: 'frost_wolf', x: X - 260, z: Z - 160, n: 4, r: 30 });
    spawns.push({ m: 'ice_troll', x: X + 360, z: Z - 420, n: 3, r: 26 }, { m: 'yeti', x: X + 300, z: Z - 600, n: 2, r: 22 }, { m: 'rime_wyrm', x: 2480, z: -2380, n: 1, r: 6 });
    resources.push({ kind: 'silver', x: X + 120, z: Z - 160, n: 5, r: 10 }, { kind: 'gold', x: X + 200, z: Z - 340, n: 4, r: 10 }, { kind: 'coal', x: X - 90, z: Z - 110, n: 5, r: 10 }, { kind: 'pine', x: X - 60, z: Z + 90, n: 6, r: 16 });
  }
  // ----- Canopy Hollow: stilt huts under the big trees, a market on a platform, and the Tikka everywhere
  {
    const X = -2050, Z = 1900;
    buildings.push({ type: 'inn', x: X + 16, z: Z - 10, rot: 0, small: true, name: 'The Dripping Leaf', style: 'canopy' });
    buildings.push({ type: 'shop', x: X - 18, z: Z - 8, rot: 0, shop: 'tikka_market', name: 'The Tikka Market', style: 'canopy' });
    for (const [dx, dz, rot] of [[-30, 16, 1.4], [28, 22, -1.3], [0, 30, 3.0], [-34, -24, 0.8], [32, -26, -0.7], [-8, -30, 0.1]]) buildings.push({ type: 'cabin', x: X + dx, z: Z + dz, rot, style: 'canopy' });
    for (const [dx, dz] of [[-10, 10], [12, 12], [6, -16]]) buildings.push({ type: 'mushrooms', x: X + dx, z: Z + dz, rot: dx });
    stations.push({ kind: 'campfire', x: X, z: Z + 2 });
    npcs.push({ id: 'inn_t', name: 'Pikka', x: X + 15, z: Z - 3.2, inn: true, chest: [X + 13.8, Z - 4.1, 0], look: { ...TIKKA, shirt: 0xc8623a } });
    npcs.push({ id: 'kekko', name: 'Old Kekko', x: X - 3, z: Z + 8, stay: true, look: { ...TIKKA, skin: 0x2a7a7a, shirt: 0xe8c040, hat: 'band', hatColor: 0xc8283a, tall: 0.56 }, talk: ['Big one! Welcome, welcome. Mind your head. Everything here is built for sensible heights.', 'The jungle feeds us, hides us and tries to eat us. Two out of three is good.'] });
    npcs.push({ id: 'zuzu', name: 'Zuzu', x: X - 18, z: Z - 1.4, shop: 'tikka_market', look: { ...TIKKA, skin: 0xd0783a, shirt: 0x2a8a8a }, talk: ['Fruit, feathers, darts. All fresh. The darts most of all.'] });
    npcs.push({ id: 'tiki_pell', name: 'Pell-Pell', x: X + 10, z: Z + 18, look: { ...TIKKA, skin: 0x8a5ac8, shirt: 0xe8e0c0 }, talk: ['I counted the parrots. There are more parrots than numbers.', 'The jaguars are fine. They only eat the slow ones. I am very fast.'] });
    npcs.push({ id: 'mo_tikka', name: 'Mo the climber', x: X - 14, z: Z + 22, look: { ...TIKKA, skin: 0x5aa84a, shirt: 0x6a3a22 }, talk: ['I live in the tallest tree. I come down for meals and arguments.'] });
    spawns.push({ m: 'parrot', x: X + 80, z: Z + 40, n: 5, r: 30 }, { m: 'jungle_hog', x: X - 120, z: Z + 90, n: 4, r: 30 }, { m: 'parrot', x: X - 200, z: Z - 80, n: 4, r: 30 });
    spawns.push({ m: 'jaguar', x: X - 260, z: Z + 220, n: 3, r: 30 }, { m: 'jungle_spider', x: X + 200, z: Z + 260, n: 4, r: 26 }, { m: 'croc', x: X - 330, z: Z + 420, n: 3, r: 30 }, { m: 'panther', x: X + 300, z: Z + 120, n: 2, r: 26 });
    spawns.push({ m: 'vine_horror', x: X - 420, z: Z + 160, n: 2, r: 22 }, { m: 'old_mawgator', x: X - 330, z: Z + 380, n: 1, r: 6 });
    resources.push({ kind: 'maple', x: X + 60, z: Z - 70, n: 6, r: 16 }, { kind: 'willow', x: X - 90, z: Z + 140, n: 5, r: 14 }, { kind: 'berry', x: X + 50, z: Z + 60, n: 5, r: 12 }, { kind: 'herb', x: X - 70, z: Z - 40, n: 5, r: 12 }, { kind: 'gold', x: X + 260, z: Z + 120, n: 4, r: 10 });
  }
  return { buildings, npcs, spawns, stations, resources };
}

export const FRONTIER_MONSTERS = {
  // Frosthelm
  snow_hare: { name: 'Snow hare', level: 2, hp: 5, atk: 1, str: 1, def: 1, speed: 1.7, look: 'hare', color: 0xf0f0f4, aggro: false, respawn: 20, drops: [['bones', 1, 1], ['raw_meat', 1, 1]] },
  ibex: { name: 'Ibex', level: 12, hp: 22, atk: 9, str: 10, def: 9, speed: 2.1, look: 'goat', color: 0x8a7a6a, aggro: false, respawn: 30, drops: [['bones', 1, 1], ['raw_meat', [1, 2], 1], ['cowhide', 1, 0.6]] },
  frost_wolf: { name: 'Frost wolf', level: 32, hp: 50, atk: 30, str: 30, def: 26, speed: 2.6, look: 'wolf', color: 0xe8ecf0, aggro: true, respawn: 40, drops: [['bones', 1, 1], ['wolf_pelt', 1, 0.7], ['coins', [20, 90], 0.7]] },
  ice_troll: { name: 'Ice troll', level: 48, hp: 100, atk: 46, str: 50, def: 44, speed: 1.6, look: 'troll', humanoid: { tusks: true, hunch: 0.3, bare: true, skin: 0x9ab4c4, tall: 1.6, build: 1.8, headScale: 1.1, ears: true, hairOn: true, style: 'long', hair: 0xe8f0f4, beard: 'beard', extras: 4, belt: 0x5a6a74, pants: 0x8a8a84 }, color: 0xa8c8d8, aggro: true, respawn: 60, drops: [['bones', 1, 1], ['coins', [80, 260], 0.8], ['silver_ore', [1, 3], 0.5], ['uncut_sapphire', 1, 0.03]] },
  yeti: { name: 'Yeti', level: 56, hp: 130, atk: 54, str: 58, def: 48, speed: 2.0, look: 'bear', color: 0xf4f4f8, scale: 1.4, aggro: true, respawn: 70, drops: [['bones', 1, 1], ['raw_meat', [2, 4], 1], ['coins', [120, 360], 0.8], ['wolf_pelt', [1, 2], 0.6]] },
  rime_wyrm: { name: 'The Rime Wyrm', proper: true, level: 80, hp: 520, atk: 76, str: 80, def: 82, speed: 2.0, look: 'dragon', color: 0xa8d0e8, scale: 2.0, aggro: true, respawn: 600, boss: true, drops: [['dragon_scale', [2, 4], 1], ['coins', [1500, 4000], 1], ['star_shard', 1, 0.3], ['starmetal_ore', [2, 5], 0.6]] },
  // Tanglewild
  parrot: { name: 'Jungle parrot', level: 2, hp: 4, atk: 1, str: 1, def: 1, speed: 1.8, look: 'bird', color: 0xd83a2a, aggro: false, respawn: 20, drops: [['feathers', [10, 30], 1]] },
  jungle_hog: { name: 'Jungle hog', level: 10, hp: 20, atk: 8, str: 9, def: 8, speed: 1.9, look: 'boar', color: 0x3a2a22, aggro: false, respawn: 30, drops: [['bones', 1, 1], ['raw_meat', [1, 2], 1], ['cowhide', 1, 0.5]] },
  jaguar: { name: 'Jaguar', level: 36, hp: 58, atk: 36, str: 34, def: 28, speed: 3.0, look: 'cat', color: 0xc8963a, aggro: true, respawn: 45, drops: [['bones', 1, 1], ['cowhide', 1, 0.6], ['coins', [30, 120], 0.7]] },
  jungle_spider: { name: 'Canopy spider', level: 34, hp: 52, atk: 32, str: 30, def: 30, speed: 2.4, look: 'beetle', color: 0x3a5a1a, aggro: true, respawn: 40, drops: [['coins', [25, 100], 0.8], ['thread', [2, 6], 0.5]] },
  croc: { name: 'River croc', level: 42, hp: 84, atk: 40, str: 44, def: 42, speed: 1.6, look: 'lurker', color: 0x4a5a2a, shore: true, aggro: true, respawn: 50, drops: [['bones', 1, 1], ['cowhide', [1, 2], 0.8], ['coins', [40, 160], 0.7]] },
  vine_horror: { name: 'Vine horror', level: 50, hp: 110, atk: 48, str: 50, def: 46, speed: 1.5, look: 'troll', humanoid: { bare: true, skin: 0x4a5a2a, tall: 1.55, build: 1.05, headScale: 0.95, hairOn: true, style: 'long', hair: 0x2e5a1e, beard: 'beard', extras: 4, belt: 0x2a4a1a, hunch: 0.25, tusks: true, pants: 0x2a3a1a }, color: 0x3a6a2a, aggro: true, respawn: 60, drops: [['coins', [90, 300], 0.8], ['herbs', [2, 5], 0.6], ['uncut_jade', 1, 0.05]] },
  old_mawgator: { name: 'Old Mawgator', proper: true, level: 72, hp: 380, atk: 68, str: 72, def: 70, speed: 1.7, look: 'lurker', color: 0x2e3e1e, scale: 2.2, aggro: true, respawn: 600, boss: true, drops: [['coins', [1200, 3000], 1], ['uncut_sapphire', [1, 2], 0.6], ['cowhide', [3, 6], 1]] },
};

export const FRONTIER_SHOPS = {
  rime_furs: { name: 'Furs and Flint', stock: ['wolfhide_body', 'wolfhide_chaps', 'wolfhide_hood', 'stew', 'bread', 'tinderbox', 'iron_pickaxe', 'steel_pickaxe'] },
  tikka_market: { name: 'The Tikka Market', stock: ['berries', 'berry_pie', 'feathers', 'bait', 'thread', 'willow_bow', 'iron_arrows', 'steel_arrows', 'herbs'] },
};

export const FRONTIER_QUESTS = [
  { id: 'long_night', name: 'The Long Night', diff: 2, start: 'ylva', region: 'Frosthelm',
    steps: [
      { npc: 'ylva', say: ['Winter is coming early, and the frost wolves are coming with it. They circle the town at night now.', 'The fire needs feeding and the wolves need thinning. I cannot do both, and neither can my knees.', 'Bring me twelve pine logs for the fire, then drive off four frost wolves.'], hint: 'Speak to Hearth-Mother Ylva by the great fire in Rimehold.' },
      { npc: 'ylva', need: { pine_logs: 12 }, say: ['Good dry wood. The fire thanks you. So do my knees.', 'Now the wolves. They run the slopes above town.'], hint: 'Bring Ylva 12 pine logs.' },
      { kill: 'frost_wolf', n: 4, hint: 'Drive off 4 frost wolves on the slopes above Rimehold. Best around combat level 35.' },
      { npc: 'ylva', say: ['Quiet tonight. I can hear the fire again instead of the howling.', 'Take this. Every Frostkin child gets a fur when they first face the cold. You are a little late, but you are welcome.'], hint: 'Go back to Ylva.' },
    ], reward: { xp: { woodcutting: 1500, attack: 1500, defence: 1200 }, items: { wolfhide_body: 1 }, coins: 1200 } },
  { id: 'stolen_egg', name: 'The Parrot Egg', diff: 2, start: 'kekko', region: 'The Tanglewild',
    steps: [
      { npc: 'kekko', say: ['The great red parrot of Canopy Hollow laid one egg this year. One! And a jaguar took it.', 'Jaguars do not eat eggs. They play with them. Which is worse, for the egg.', 'Find the jaguars west of town and get it back. Gently. It is an egg.'], hint: 'Speak to Old Kekko in Canopy Hollow, deep in the Tanglewild.' },
      { drop: 'jaguar', item: 'parrot_egg', chance: 0.3, hint: 'Defeat jaguars in the jungle west of Canopy Hollow until you find the egg. Best around combat level 38.' },
      { npc: 'kekko', need: { parrot_egg: 1 }, say: ['Not a crack on it! The parrot will be so pleased. It will tell you so, loudly, every morning.', 'The Tikka never forget a friend. We never forget anything. It is very tiring.'], hint: 'Bring the parrot egg back to Old Kekko.' },
    ], reward: { xp: { ranged: 2000, hitpoints: 1500, woodcutting: 800 }, coins: 1400 } },
];

export const FRONTIER_LAND = {
  frosthelm: { animals: ['snow_hare', 'ibex', 'elk'], monsters: ['frost_wolf', 'ice_troll', 'yeti', 'snow_leopard'], res: ['pine', 'silver', 'gold', 'coal'], bring: [['wolf_pelt', 3], ['silver_ore', 5], ['pine_logs', 10]] },
  tanglewild: { animals: ['parrot', 'jungle_hog', 'parrot'], monsters: ['jaguar', 'jungle_spider', 'croc', 'vine_horror', 'panther'], res: ['maple', 'willow', 'berry', 'herb', 'gold'], bring: [['feathers', 30], ['maple_logs', 6], ['herbs', 5]] },
};
export const FRONTIER_RUMOURS = {
  frosthelm: ['The peak has a wyrm on it. White as the snow and twice as cold.', 'Rimehold keeps a fire lit for travellers. Walk towards the smoke.', 'Yeti are real. They are also bigger than you think. Bigger than that.'],
  tanglewild: ['The Tikka see you long before you see them. Smile.', 'Do not swim in the green rivers. The logs have teeth.', 'Something huge lives in the southern swamps. The Tikka call it the Old Mawgator, and they whisper it.'],
};
