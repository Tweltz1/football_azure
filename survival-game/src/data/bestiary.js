// More creatures for the wilds, one or two per region, spread by the wild camps and herds in wayside.js.
// Big brutes use the people's body (humanoid) so their arms, hands and walk are real.
const brute = (skin, o = {}) => ({ bare: true, tusks: true, ears: true, extras: 4, belt: 0x3a2a1a, skin, ...o });
export const BESTIARY = {
  ogre: { name: 'Hill ogre', level: 30, hp: 66, atk: 28, str: 34, def: 26, speed: 1.7, look: 'troll', humanoid: brute(0x9a8462, { tall: 1.62, build: 2.05, headScale: 1.16, hunch: 0.32, pants: 0x5a4028 }), color: 0x8a7458, aggro: true, respawn: 55, drops: [['bones', 1, 1], ['coins', [40, 160], 0.8], ['raw_meat', [1, 3], 0.6], ['iron_ore', [1, 3], 0.3]] },
  bog_troll: { name: 'Bog troll', level: 41, hp: 84, atk: 38, str: 42, def: 36, speed: 1.6, look: 'troll', humanoid: brute(0x5e6a3c, { tall: 1.55, build: 1.7, headScale: 1.08, hunch: 0.38, hairOn: true, style: 'long', hair: 0x3a4a22, pants: 0x3a3424 }), color: 0x5a6a3a, aggro: true, respawn: 60, drops: [['bones', 1, 1], ['coins', [60, 220], 0.8], ['bog_scales', 1, 0.4], ['herbs', [1, 3], 0.5]] },
  cinder_troll: { name: 'Cinder troll', level: 62, hp: 140, atk: 58, str: 64, def: 56, speed: 1.6, look: 'troll', humanoid: brute(0x6a3a2c, { tall: 1.7, build: 1.9, headScale: 1.1, hunch: 0.3, pants: 0x2a1a14, belt: 0x1a1210 }), color: 0x5a2a20, aggro: true, respawn: 70, drops: [['bones', 1, 1], ['coins', [140, 420], 0.8], ['obsidian', [1, 2], 0.5], ['emberite_ore', 1, 0.2]] },
  hyena: { name: 'Dune hyena', level: 19, hp: 34, atk: 18, str: 18, def: 14, speed: 2.7, look: 'wolf', color: 0xb8985e, aggro: true, respawn: 35, drops: [['bones', 1, 1], ['raw_meat', 1, 0.8], ['coins', [8, 40], 0.5]] },
  snow_leopard: { name: 'Snow leopard', level: 40, hp: 66, atk: 40, str: 38, def: 32, speed: 3.0, look: 'cat', color: 0xd8d6cc, aggro: true, respawn: 45, drops: [['bones', 1, 1], ['cowhide', 1, 0.6], ['coins', [40, 150], 0.7]] },
  panther: { name: 'Black panther', level: 39, hp: 62, atk: 40, str: 36, def: 30, speed: 3.1, look: 'cat', color: 0x2a2624, aggro: true, respawn: 45, drops: [['bones', 1, 1], ['cowhide', 1, 0.6], ['coins', [40, 140], 0.7]] },
  elk: { name: 'Elk', level: 14, hp: 30, atk: 10, str: 12, def: 10, speed: 2.4, look: 'deer', color: 0x6a4a30, scale: 1.3, aggro: false, respawn: 30, drops: [['bones', 1, 1], ['raw_meat', [2, 3], 1], ['cowhide', 1, 0.8]] },
};
