// Gnarlstead: the Gnarl clan's stockade in the open country north of the Harlow road. Unlike the
// Bramblings of Thistlewick, most of the Gnarl do not want you there: the brutes and the shaman go for
// any tall folk who walk in. The villagers only fight back if you start it, and a few will deal with
// you: Skrag trades from behind his barrels, and Old Gnash has a test for anyone who wants respect.

export const GNARLSTEAD = { id: 'gnarlstead', name: 'Gnarlstead', x: 925, z: -455, r: 38 };

const GNARL = { skin: 0x7a8a4a, hairOn: false, beard: false, ears: true, tall: 0.66, headScale: 1.45, pants: 0x3a2e22, boots: 0x2a2018 };

export function buildGnarlstead() {
  const { x: X, z: Z } = GNARLSTEAD, buildings = [], npcs = [], spawns = [], stations = [];
  // a ring of sharpened stakes with one gate facing the road to the south
  const R = 34, gateA = Math.PI * 0.05;
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - gateA), Math.cos(a - gateA))) < 0.2) continue;
    buildings.push({ type: 'fence', x: X + Math.sin(a) * R, z: Z + Math.cos(a) * R, rot: a + Math.PI / 2, prop: true, stakes: true });
  }
  const gx = X + Math.sin(gateA) * R, gz = Z + Math.cos(gateA) * R;
  for (const sd of [-1, 1]) buildings.push({ type: 'gatepost', x: gx + Math.cos(gateA) * sd * 5.5, z: gz - Math.sin(gateA) * sd * 5.5, rot: gateA, color: 0x8a2a1a, prop: true });
  buildings.push({ type: 'gatearch', x: gx, z: gz, rot: gateA, color: 0x8a2a1a, prop: true });
  // skulls on poles either side of the gate, so nobody can say they were not warned
  for (const sd of [-1, 1]) buildings.push({ type: 'bones', x: gx + Math.cos(gateA) * sd * 8.5, z: gz - Math.sin(gateA) * sd * 8.5 + 3, rot: sd, prop: true });
  // burrows and huts round a trampled yard with the chief's big burrow at the back
  buildings.push({ type: 'burrow', x: X, z: Z - 22, rot: 0, color: 0x4a4a2a, big: true });
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * 0.45 + k / 6 * Math.PI * 1.1, d = 22 + (k % 2) * 3;
    buildings.push({ type: k % 3 === 1 ? 'tent' : 'burrow', x: X + Math.sin(a) * d, z: Z + Math.cos(a) * d, rot: a + Math.PI, color: [0x5a5a2a, 0x8a2a1a, 0x4a4a28][k % 3] });
  }
  for (const [dx, dz, t] of [[-10, -8, 'logpile'], [12, -10, 'logpile'], [8, 8, 'hay'], [-14, 6, 'bones'], [16, 2, 'bones'], [-6, 14, 'mushrooms']]) buildings.push({ type: t, x: X + dx, z: Z + dz, rot: dx, prop: t !== 'mushrooms' });
  stations.push({ kind: 'campfire', x: X, z: Z });
  // who lives here
  npcs.push({ id: 'old_gnash', name: 'Old Gnash', x: X + 3, z: Z - 15, stay: true, ry: Math.PI, look: { ...GNARL, shirt: 0x5a3a22, hat: 'pointed', hatColor: 0x3a2a1a, tall: 0.6 }, talk: ['Hss. A tall one. The brutes will want your teeth. I want your manners.', 'We are not Bramblings. Bramblings share. We keep.', 'You walked in through the gate like you own it. Bold. Stupid, but bold.'] });
  npcs.push({ id: 'skrag', name: 'Skrag the fence', x: X - 9, z: Z - 3, stay: true, ry: 1.2, shop: 'gnarl_wares', look: { ...GNARL, shirt: 0x8a6a3a, hat: 'band', hatColor: 0x8a2a1a }, talk: ['Everything here fell off a cart. Carts are clumsy round here.', 'Coins first. Questions never.'] });
  npcs.push({ id: 'nib_gnarl', name: 'Nib', x: X + 9, z: Z + 4, look: { ...GNARL, shirt: 0x6a6a3a, tall: 0.5, headScale: 1.6 }, talk: ['Mum says not to talk to tall ones. You are not talking, I am. That is different.', 'The brutes are just grumpy. Mostly. Some of them are also hungry.'] });
  // and who does not want you here
  spawns.push({ m: 'gnarl_brute', x: X - 4, z: Z + 6, n: 4, r: 16 });
  spawns.push({ m: 'gnarl_villager', x: X + 6, z: Z - 4, n: 4, r: 14 });
  spawns.push({ m: 'gnarl_shaman', x: X + 2, z: Z - 18, n: 1, r: 4 });
  spawns.push({ m: 'gnarl_brute', x: X + 30, z: Z + 60, n: 2, r: 10 });
  return { buildings, npcs, spawns, stations };
}

export const GNARL_MONSTERS = {
  gnarl_brute: { name: 'Gnarl brute', level: 17, hp: 30, atk: 15, str: 17, def: 13, speed: 2.1, look: 'brambling', color: 0x4a2a1a, skin: 0x7a8a4a, hat: 'band', hatColor: 0x8a2a1a, aggro: true, aggroR: 15, respawn: 45, drops: [['bones', 1, 1], ['coins', [12, 50], 0.9], ['iron_dagger', 1, 0.05], ['raw_meat', 1, 0.3], ['uncut_jade', 1, 0.02]] },
  gnarl_villager: { name: 'Gnarl villager', level: 8, hp: 16, atk: 6, str: 6, def: 6, speed: 2.0, look: 'brambling', color: 0x6a5a3a, skin: 0x7a8a4a, aggro: false, respawn: 40, drops: [['bones', 1, 1], ['coins', [4, 20], 0.8], ['berries', [1, 3], 0.4]] },
  gnarl_shaman: { name: 'Gnarl shaman', level: 24, hp: 40, atk: 22, str: 18, def: 16, speed: 1.9, look: 'brambling', color: 0x3a2a4a, skin: 0x6a7a3a, hat: 'pointed', hatColor: 0x3a2a4a, aggro: true, aggroR: 12, respawn: 90, drops: [['bones', 1, 1], ['coins', [30, 110], 1], ['sparks', [5, 15], 0.7], ['glimmer_shard', 1, 0.1]] },
};

export const GNARL_SHOP = { gnarl_wares: { name: "Skrag's Barrels", stock: ['iron_dagger', 'leather', 'raw_meat', 'bait', 'feathers', 'tinderbox', 'uncut_jade'] } };

export const GNARL_QUEST = { id: 'gnarl_manners', name: 'Gnarl Manners', diff: 1, start: 'old_gnash', region: 'Harlow Fields',
  steps: [
    { npc: 'old_gnash', say: ['The brutes jump every tall one who walks in. That is how we say hello. It is also how we say goodbye.', 'You want to walk Gnarlstead without a knife in your back? Earn it. Knock four brutes flat. Not dead, flat. They bounce back.', 'Then bring me two wolf pelts. A gift. Manners, see?'], hint: 'Speak to Old Gnash at the back of Gnarlstead, the stockade north of the Harlow road.' },
    { kill: 'gnarl_brute', n: 4, hint: 'Defeat 4 Gnarl brutes. They hit hard: best around combat level 18, with food.' },
    { npc: 'old_gnash', need: { wolf_pelt: 2 }, say: ['Pelts. Good ones. And you did not kill anyone important.', 'The clan will still hate you. But now they will hate you politely. Skrag will open the back barrels for you, too.'], hint: 'Bring Old Gnash 2 wolf pelts. Grey wolves roam the hills and woods.' },
  ], reward: { xp: { attack: 600, strength: 600, defence: 400 }, coins: 500 } };
