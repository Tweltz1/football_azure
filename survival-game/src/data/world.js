// Hand-placed content for every region: towns, buildings, people, resources, creatures.
// Positions are in meters (x east, z south). Clusters are scattered and snapped to good ground at load.

export { ISLE } from '../world/heightfield.js';
// New characters start on Lantern Isle for training; the ferry lands at the lakeside camp.
export const SPAWN = { x: -40, z: -12 };
export const FERRY_LANDING = { x: 14, z: 194 };
export const RESPAWN = { x: 324, z: 22 };

export const TOWNS = [
  { id: 'brookhollow', name: 'Brookhollow', x: 330, z: 30, region: 'mirrormere' },
  { id: 'harlow', name: 'Harlow', x: 1950, z: 150, region: 'harlow' },
  { id: 'cragholt', name: 'Cragholt', x: 150, z: -2050, region: 'cragholt' },
  { id: 'gullport', name: 'Gullport', x: 250, z: 2420, region: 'saltreach' },
  { id: 'mirewatch', name: 'Mirewatch', x: -2050, z: 450, region: 'mirefen' },
  { id: 'dustwell', name: 'Dustwell', x: 2250, z: 2200, region: 'redrock' },
  { id: 'emberwatch', name: 'Emberwatch Fort', x: -2150, z: -2150, region: 'ashen' },
  ...FRONTIER_TOWNS,
];

// Buildings: type decides model + what you can do there.
// cabin | inn | chapel | shop | smithy | mill | tower | hut | tent | dock | lighthouse | fort | ruin
// Small settlements that are not full towns: a trodden square, no stone wall, no carriage post.
import { KEEPS, keepFront } from '../world/heightfield.js';
import { GNARLSTEAD, buildGnarlstead, GNARL_SHOP } from './gnarlstead.js';
import { FRONTIER_TOWNS, buildFrontier, FRONTIER_SHOPS } from './frontier.js';
export const HAMLETS = [{ id: 'thistlewick', name: 'Thistlewick Warren', x: 550, z: -175, r: 40 }, { ...GNARLSTEAD }, ...KEEPS.map((k) => ({ id: k.id, name: k.name, x: k.x, z: k.z, r: k.r, keep: true }))];

export const BUILDINGS = [
  // Thistlewick Warren: the Bramblings' own town in the woods north-east of Brookhollow.
  { type: 'fence', x: 550.0, z: -139.0, rot: 1.57, prop: true }, { type: 'fence', x: 556.4, z: -139.6, rot: 1.75, prop: true }, { type: 'fence', x: 562.6, z: -141.3, rot: 1.93, prop: true }, { type: 'fence', x: 568.5, z: -144.1, rot: 2.11, prop: true }, { type: 'fence', x: 573.7, z: -147.9, rot: 2.29, prop: true }, { type: 'fence', x: 578.1, z: -152.6, rot: 2.47, prop: true }, { type: 'fence', x: 581.7, z: -157.9, rot: 2.65, prop: true }, { type: 'fence', x: 584.2, z: -163.9, rot: 2.83, prop: true }, { type: 'fence', x: 585.7, z: -170.2, rot: 3.01, prop: true }, { type: 'fence', x: 586.0, z: -176.6, rot: 3.19, prop: true }, { type: 'fence', x: 585.1, z: -183.0, rot: 3.37, prop: true }, { type: 'fence', x: 583.1, z: -189.1, rot: 3.55, prop: true }, { type: 'fence', x: 580.0, z: -194.8, rot: 3.73, prop: true }, { type: 'fence', x: 576.0, z: -199.9, rot: 3.90, prop: true }, { type: 'fence', x: 571.2, z: -204.1, rot: 4.08, prop: true }, { type: 'fence', x: 565.6, z: -207.4, rot: 4.26, prop: true }, { type: 'fence', x: 559.6, z: -209.7, rot: 4.44, prop: true }, { type: 'fence', x: 553.2, z: -210.9, rot: 4.62, prop: true }, { type: 'fence', x: 546.8, z: -210.9, rot: 4.80, prop: true }, { type: 'fence', x: 540.4, z: -209.7, rot: 4.98, prop: true }, { type: 'fence', x: 534.4, z: -207.4, rot: 5.16, prop: true }, { type: 'fence', x: 528.8, z: -204.1, rot: 5.34, prop: true }, { type: 'fence', x: 524.0, z: -199.9, rot: 5.52, prop: true }, { type: 'fence', x: 520.0, z: -194.8, rot: 5.70, prop: true }, { type: 'fence', x: 516.9, z: -189.1, rot: 5.88, prop: true }, { type: 'fence', x: 514.9, z: -183.0, rot: 6.06, prop: true }, { type: 'fence', x: 514.0, z: -176.6, rot: 6.24, prop: true }, { type: 'fence', x: 514.3, z: -170.2, rot: 6.42, prop: true }, { type: 'fence', x: 515.8, z: -163.9, rot: 6.60, prop: true }, { type: 'fence', x: 518.3, z: -157.9, rot: 6.78, prop: true }, { type: 'fence', x: 531.5, z: -144.1, rot: 7.32, prop: true }, { type: 'fence', x: 537.4, z: -141.3, rot: 7.49, prop: true }, { type: 'fence', x: 543.6, z: -139.6, rot: 7.67, prop: true }, { type: 'gatepost', x: 519.0, z: -155.5, rot: -0.83, color: 0x5a8a2a, prop: true }, { type: 'gatepost', x: 528.0, z: -145.8, rot: -0.83, color: 0x5a8a2a, prop: true }, { type: 'gatearch', x: 523.5, z: -150.6, rot: -0.83, color: 0x5a8a2a, prop: true }, { type: 'burrow', x: 561.8, z: -185.8, rot: 5.46, color: 0x3f5a26, big: true }, { type: 'burrow', x: 553.1, z: -154.2, rot: 3.29, color: 0x4f6a2a }, { type: 'burrow', x: 569.5, z: -157.8, rot: 3.99, color: 0x5a6a2e }, { type: 'burrow', x: 570.9, z: -173.5, rot: 4.64, color: 0x46602a }, { type: 'burrow', x: 559.9, z: -199.0, rot: 5.89, color: 0x556a30 }, { type: 'burrow', x: 544.6, z: -195.3, rot: 6.54, color: 0x4a6428 }, { type: 'burrow', x: 528.7, z: -189.9, rot: 7.24, color: 0x526c2c }, { type: 'burrow', x: 529.0, z: -174.2, rot: 7.89, color: 0x4f6a2a }, { type: 'well', x: 556, z: -171 }, { type: 'mushrooms', x: 543, z: -191, rot: 1 }, { type: 'mushrooms', x: 569, z: -180, rot: 3 }, { type: 'mushrooms', x: 561, z: -158, rot: 5 }, { type: 'hay', x: 539, z: -172, prop: true }, { type: 'flowers', x: 547, z: -161, prop: true }, { type: 'flowers', x: 564, z: -190, prop: true }, { type: 'tent', x: 541, z: -184, rot: 0.9, color: 0xa8483a }, { type: 'tent', x: 560, z: -163, rot: 3.9, color: 0xc8a040 }, { type: 'cart', x: 536, z: -176, rot: 1.2 }, { type: 'logpile', x: 563, z: -186, rot: 0.4, prop: true }, { type: 'lamp', x: 546, z: -166, prop: true }, { type: 'lamp', x: 556, z: -183, prop: true }, { type: 'banner', x: 544, z: -179, color: 0x5a8a2a, prop: true }, { type: 'banner', x: 557, z: -168, color: 0x5a8a2a, prop: true }, { type: 'mushrooms', x: 566, z: -172 }, { type: 'mushrooms', x: 538, z: -168, rot: 2 }, { type: 'mushrooms', x: 552, z: -196, rot: 4 }, { type: 'signpost', x: 516, z: -140, rot: 0.8, text: 'Thistlewick Warren' },
  // Hobb's camp in the northern pines and the trail of giant footprints leading away from it.
  { type: 'tent', x: 514, z: -1612, rot: 2.2 }, { type: 'footprints', x: 540, z: -1640, rot: 2.27 }, { type: 'footprints', x: 600, z: -1690, rot: 2.30 }, { type: 'footprints', x: 700, z: -1780, rot: 2.21 }, { type: 'footprints', x: 780, z: -1840, rot: 2.21 }, { type: 'footprints', x: 860, z: -1900, rot: 0.96 }, { type: 'footprints', x: 910, z: -1865, rot: 0.73 },
  // Southern islands
  { type: 'dock', x: 1150, z: 3084, rot: 0, len: 26 }, { type: 'hut', x: 1120, z: 3150, rot: 0.4, name: "Nessa's hut" }, { type: 'lighthouse', x: 1200, z: 3300, rot: 0 },
  { type: 'dock', x: -750, z: 3114, rot: 0, len: 26 }, { type: 'tent', x: -760, z: 3175, rot: 0.8 }, { type: 'ruin', x: -790, z: 3330, rot: 1.2, name: 'Wreckers\' hall' },
  { type: 'dock', x: 320, z: 3516, rot: 0, len: 26 }, { type: 'hut', x: 286, z: 3577, rot: 2.6, name: "Ottilie's glasshouse" },
  // Lantern Isle (training)
  { type: 'dock', x: -40, z: 21, rot: Math.PI, len: 24 },
  { type: 'hut', x: -22, z: -40, rot: 2.4, name: "Orla's hut" },
  // Brookhollow
  { type: 'inn', x: 312, z: 8, rot: 0.2, name: 'The Still Water Inn', range: true },
  { type: 'shop', x: 334, z: -4, rot: -0.1, shop: 'brook_store', name: "Tobin's Supplies" },
  { type: 'chapel', x: 338, z: 32, rot: -Math.PI / 2 + 0.1 },
  { type: 'cabin', x: 350, z: 46, rot: 1.4 },
  { type: 'cabin', x: 326, z: 56, rot: 1.8, wall: 0x7a5236 },
  { type: 'cabin', x: 300, z: 40, rot: 2.6, roof: 0x5b2b25 },
  { type: 'cabin', x: 370, z: 60, rot: 1.0 },
  { type: 'smithy', x: 372, z: 18, rot: -0.3 },
  { type: 'dock', x: 278, z: 36, rot: Math.PI / 2, len: 30 },
  { type: 'dock', x: 8, z: 192, rot: 0, len: 22 },
  { type: 'tent', x: 18, z: 206, rot: 0.4 },
  // Harlow
  { type: 'inn', x: 1925, z: 160, rot: Math.PI, name: 'The Golden Sheaf', range: true },
  { type: 'shop', x: 1985, z: 165, rot: Math.PI, shop: 'harlow_arms', name: 'Harlow Arms' },
  { type: 'shop', x: 2005, z: 135, rot: -Math.PI / 2, shop: 'harlow_general', name: 'Market Stall' },
  { type: 'smithy', x: 1915, z: 118, rot: 0.1 },
  { type: 'mill', x: 2060, z: 230, rot: 0.3 },
  { type: 'chapel', x: 1950, z: 205, rot: 0 },
  { type: 'cabin', x: 1890, z: 190, rot: 0.5 }, { type: 'cabin', x: 2025, z: 95, rot: 2.2 }, { type: 'cabin', x: 2040, z: 180, rot: 1.6 },
  { type: 'cabin', x: 1880, z: 140, rot: 1.2 }, { type: 'cabin', x: 1990, z: 90, rot: 2.9 },
  // Cragholt
  { type: 'smithy', x: 130, z: -2070, rot: 0.6 },
  { type: 'inn', x: 175, z: -2075, rot: Math.PI, name: 'The Cold Anvil', range: true },
  { type: 'shop', x: 120, z: -2030, rot: 0.3, shop: 'crag_mining', name: 'Pick and Lamp' },
  { type: 'cabin', x: 190, z: -2030, rot: 2.0, roof: 0x2f3a3d }, { type: 'cabin', x: 100, z: -2060, rot: 1.0, roof: 0x2f3a3d },
  { type: 'tower', x: 210, z: -2100, rot: 0 },
  // Gullport
  { type: 'inn', x: 230, z: 2395, rot: Math.PI, name: 'The Gull and Anchor', range: true },
  { type: 'shop', x: 295, z: 2410, rot: -Math.PI / 2, shop: 'gull_fish', name: 'Nets and Hooks' },
  { type: 'shop', x: 210, z: 2420, rot: Math.PI / 2, shop: 'gull_craft', name: 'Sailmaker' },
  { type: 'smithy', x: 300, z: 2380, rot: Math.PI },
  { type: 'dock', x: 250, z: 2470, rot: Math.PI, len: 50 },
  { type: 'dock', x: 300, z: 2465, rot: Math.PI, len: 34 },
  { type: 'lighthouse', x: 420, z: 2520, rot: 0 },
  { type: 'cabin', x: 190, z: 2380, rot: 0.2 }, { type: 'cabin', x: 320, z: 2420, rot: 1.7 },
  // Mirewatch
  { type: 'hut', x: -2040, z: 440, rot: 0.3 }, { type: 'hut', x: -2070, z: 470, rot: 2.1 }, { type: 'hut', x: -2020, z: 475, rot: 4.0 },
  { type: 'inn', x: -2060, z: 425, rot: 0.5, small: true, name: 'The Sunken Lantern' },
  { type: 'shop', x: -2080, z: 445, rot: 1.2, shop: 'mire_herbs', name: 'Root and Reed' },
  { type: 'hut', x: -2350, z: 650, rot: 1.0, name: "Witch's hut", locked: 'witch_key' },
  // Dustwell
  { type: 'tent', x: 2240, z: 2190, rot: 0.2 }, { type: 'tent', x: 2265, z: 2210, rot: 2.2 }, { type: 'tent', x: 2230, z: 2225, rot: 4.0 },
  { type: 'inn', x: 2275, z: 2180, rot: 3.6, small: true, name: 'The Last Well' },
  { type: 'shop', x: 2215, z: 2195, rot: 1.0, shop: 'dust_trader', name: 'Dustwell Trader' },
  { type: 'smithy', x: 2290, z: 2220, rot: 3.0 },
  { type: 'ruin', x: 2450, z: 2050, rot: 0.4 },
  // Emberwatch
  { type: 'fort', x: -2150, z: -2150, rot: 0.2 },
  { type: 'inn', x: -2135, z: -2135, rot: 0.2, small: true, name: 'The Cinder Bunk' },
  { type: 'smithy', x: -2170, z: -2130, rot: 0.2 },
  { type: 'ruin', x: -2450, z: -2420, rot: 1.0, name: 'Throne of Ash' },
];

// People. q = quest ids they hand out; shop = shop they run; talk = idle lines.
export const NPCS = [
  // Thistlewick Warren
  { id: 'mossgrub', name: 'Elder Mossgrub', x: 557.6, z: -181.9, stay: true, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0x6a3a8a, hat: 'pointed', hatColor: 0x6a3a8a, tall: 0.7 }, talk: ['Sit by the pot. Any friend of the stew is a friend of Thistlewick.', 'Not every Brambling raids. Most of us would rather garden.'] },
  { id: 'pib', name: 'Pib', x: 552.5, z: -172, stay: true, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0xc8a040, hat: 'cap', hatColor: 0xe8e0d0 }, talk: ['Do not touch the ladle. The ladle is mine.', 'A stew is never finished. It is only eaten.'] },
  { id: 'nettle', name: 'Nettle', x: 543.5, z: -182, shop: 'warren_wares', look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0xa8483a, hat: 'band', hatColor: 0xc8a040 }, talk: ['Fair prices! Mostly fair. Fair for me.'] },
  { id: 'grub', name: 'Gatekeeper Grub', x: 530, z: -153, stay: true, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0x5a5a5a, hat: 'hood', hatColor: 0x4a5a2a }, talk: ['Halt! Oh, you are tall. Tall folk may come in. Mind your head on everything.', 'If you met scouts on the way, those are not ours. Snagtooth took the rowdy ones north-east.'] },
  { id: 'tansy', name: 'Tansy', x: 558, z: -166, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0x3a7a8a, hat: 'straw' }, talk: ['I grow the biggest mushrooms in the valley. Nobody outside the warren has ever checked.', 'Is it true your houses have corners?'] },
  { id: 'dob', name: 'Dob', x: 546, z: -190, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0x8a5a2a }, talk: ['I dug half these burrows. The crooked half.', 'Brookhollow folk walk the lane now and then. They buy stew and bump their heads.'] },
  { id: 'fizz', name: 'Little Fizz', x: 554, z: -180, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0xb05a8a, tall: 0.46, headScale: 1.7 }, talk: ['Are you a giant? You look like a giant.', 'I am going to be a gatekeeper. Or a mushroom.'] },
  { id: 'burdock', name: 'Burdock', x: 562, z: -176, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0x4a6a8a, hat: 'cap', hatColor: 0x6a4a2a }, talk: ['The well is deep. I know because I dropped my lunch in it.'] },
  { id: 'sorrel', name: 'Sorrel', x: 540, z: -170, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0xb8902a, hat: 'straw' }, talk: ['Hay for the beds, mushrooms for the pot. A good day.'] },
  { id: 'thimble', name: 'Thimble', x: 549, z: -186, look: { skin: 0x6f9a3a, hairOn: false, beard: false, ears: true, tall: 0.62, headScale: 1.5, pants: 0x4a3a22, boots: 0x2a2018, shirt: 0x7a2a4a, tall: 0.5, headScale: 1.65 }, talk: ['I can count to nine. After that it is just lots.'] },
  { id: 'hobb', name: 'Old Hobb', x: 525, z: -1617, look: { shirt: 0x6a3a22, hair: 0xd8d0c0, beard: true, hat: 'cap', hatColor: 0x3a5a3a, body: 'stocky' }, talk: ['Something tall walks these woods at night. I have seen the prints.', 'Forty years cutting pine and I never lost a fish to a bear that walked upright.'] },
  { id: 'bigfoot', name: 'Bigfoot', x: 950, z: -1820, stay: true, look: { body: 'stocky', skin: 0x3a2a1e, shirt: 0x6a4a2c, pants: 0x6a4a2c, boots: 0x5a3e24, belt: 0x6a4a2c, hair: 0x6a4a2c, hairOn: false, beard: true, hat: 'none', fur: true, tall: 1.45, build: 1.4, headScale: 1.05 }, talk: ['He watches you, very still, and makes a low rumbling sound.', 'He sniffs the air and looks at your pack.'] },
  { id: 'boat_gull', name: 'Boatman Fenn', x: 1150, z: 3100, look: { shirt: 0x3a5a6a, hair: 0x8a6a3a }, talk: ['Wind is fair. It usually is, out here.'] },
  { id: 'boat_wreck', name: 'Boatwoman Sal', x: -750, z: 3125, look: { shirt: 0x4a3a2a, hair: 0x2a1a10 }, talk: ['I row in, I row out. I do not stay after dark.'] },
  { id: 'boat_cinder', name: 'Boatman Ivo', x: 320, z: 3530, look: { shirt: 0x5a2a1a, hair: 0x1a1a1a }, talk: ['Mind the steam. The ground here breathes.'] },
  { id: 'nessa', name: 'Nessa the gull keeper', x: 1135, z: 3140, look: { shirt: 0xd8d0b8, hair: 0xc8c0b0 }, talk: ['The gulls know me. The salt knows me. Everyone else forgot.'] },
  { id: 'marta', name: 'Salt-Eye Marta', x: -735, z: 3160, look: { shirt: 0x6a2a2a, hair: 0x3a2a1a }, talk: ['I sailed with Slate for nine years. Nine years too many.'] },
  { id: 'ottilie', name: 'Ottilie the glassblower', x: 306, z: 3566, look: { shirt: 0x2a4a4a, hair: 0xe0d0b0 }, talk: ['Sand makes glass. Fire makes better glass.'] },
  { id: 'moll', name: 'Skipper Moll', x: 284, z: 42, look: { shirt: 0x2a4a5a, hair: 0x6a3a1a }, talk: ['Vane in Gullport sends the boat when there is a letter worth carrying.'] },
  { id: 'orla', name: 'Orla', x: -36, z: -8, look: { shirt: 0x3a5a6a, hair: 0x8a8a8a, body: 'woman', style: 'bun', beard: false, hat: 'none', tall: 0.95 }, tutor: true },
  { id: 'teg', name: 'Teg the ferryman', x: -40, z: 31, look: { shirt: 0x5a4a3a, hair: 0x4a3a2a }, ferry: true },
  { id: 'ada', name: 'Ada', x: 14, z: 200, look: { shirt: 0x8a4a2a, hair: 0xb08a4a }, talk: ['Welcome to Mirrormere. Walk anywhere by tapping the ground.', 'Tap a tree to chop it, the lake to fish. Hold your finger down for more options.'] },
  { id: 'maren', name: 'Elder Maren', x: 340, z: 22, look: { shirt: 0x5a3a6a, hair: 0xd8d8d0 }, talk: ['Brookhollow has stood by this lake for three hundred years.'] },
  { id: 'pell', name: 'Old Pell', x: 268, z: 36, look: { shirt: 0x3a5a6a, hair: 0x9a9a9a }, talk: ['Perch bite best off the end of the dock.'] },
  { id: 'hester', name: 'Hester', x: 314, z: 14, look: { shirt: 0xb05a3a, hair: 0x6a2a1a }, talk: ['If it swims, I can cook it.'] },
  { id: 'tobin', name: 'Tobin', x: 334, z: 2, look: { shirt: 0x4a6a3a }, shop: 'brook_store', talk: ['Tools, food and odds and ends.'] },
  { id: 'bram', name: 'Bram', x: 250, z: -60, look: { shirt: 0x6a2a2a, hair: 0x3a2a1a }, talk: ['Oaks grow thick up on the east ridge.'] },
  { id: 'wren', name: 'Wren', x: 372, z: 26, look: { shirt: 0x3a3a3a, hair: 0x2a1a10 }, talk: ['Bring me copper and tin and I will show you the anvil.'] },
  { id: 'inn_b', name: 'Hal', x: 311.2, z: 16.1, inn: true, chest: [308.8, 15.5, 0.2], look: { shirt: 0x7a3a2a } },
  { id: 'cyrus', name: 'Mayor Cyrus', x: 1950, z: 160, look: { shirt: 0x6a2a4a, hair: 0x9a9a9a }, talk: ['Harlow feeds the whole valley.'] },
  { id: 'nell', name: 'Farmer Nell', x: 2050, z: 250, look: { shirt: 0x8a7a3a, hair: 0xc08040 }, talk: ['The mill has not turned all season.'] },
  { id: 'dorran', name: 'Dorran', x: 1985, z: 172, shop: 'harlow_arms', look: { shirt: 0x5a5a5a }, talk: ['Steel and leather, fairly priced.'] },
  { id: 'lise', name: 'Lise', x: 2005, z: 142, shop: 'harlow_general', look: { shirt: 0x3a7a6a }, talk: ['Fresh bread, fresh rumors.'] },
  { id: 'captain_roe', name: 'Captain Roe', x: 1900, z: 120, look: { shirt: 0x2a3a6a, hair: 0x3a2a1a }, talk: ['The roads are not safe since the bandits came.'] },
  { id: 'inn_h', name: 'Mabel', x: 1927.4, z: 152.2, inn: true, chest: [1929.6, 153.3, Math.PI], look: { shirt: 0x5a6a3a } },
  { id: 'greta', name: 'Foreman Greta', x: 140, z: -2045, look: { shirt: 0x7a5a2a, hair: 0x8a3a1a }, talk: ['Mind the trolls in the lower quarry.'] },
  { id: 'osk', name: 'Osk', x: 120, z: -2024, shop: 'crag_mining', look: { shirt: 0x4a4a3a } },
  { id: 'ivo', name: 'Ivo the Sick', x: 102, z: -2054, look: { shirt: 0x6a6a5a, hair: 0x5a4a3a }, talk: ['*cough* ... the mine air ... *cough*'] },
  { id: 'sage_tamsin', name: 'Sage Tamsin', x: 212, z: -2092, look: { shirt: 0x3a4a7a, hair: 0xe0e0e0 }, talk: ['The stars fall where they please.'] },
  { id: 'inn_c', name: 'Brannoc', x: 177.4, z: -2082.8, inn: true, chest: [179.6, -2081.7, Math.PI], look: { shirt: 0x4a4a5a } },
  { id: 'harbormaster', name: 'Harbormaster Vane', x: 255, z: 2440, look: { shirt: 0x1a2a4a, hair: 0x5a5a5a }, talk: ['Ships come and go. Mostly go.'] },
  { id: 'maeve', name: 'Maeve', x: 295, z: 2416, shop: 'gull_fish', look: { shirt: 0x3a6a8a } },
  { id: 'jory', name: 'Jory', x: 210, z: 2426, shop: 'gull_craft', look: { shirt: 0x8a6a4a } },
  { id: 'keeper_ash', name: 'Keeper Lund', x: 415, z: 2512, look: { shirt: 0x4a4a4a, hair: 0xc0c0c0 }, talk: ['The light has never gone out. Not once.'] },
  { id: 'inn_g', name: 'Odette', x: 232.4, z: 2387.2, inn: true, chest: [234.6, 2388.3, Math.PI], look: { shirt: 0x2a4a6a } },
  { id: 'fen', name: 'Fen', x: -2045, z: 455, look: { shirt: 0x3a4a2a, hair: 0x2a2a1a }, talk: ['Keep to the boardwalks if you value your boots.'] },
  { id: 'old_moss', name: 'Old Moss', x: -2080, z: 452, shop: 'mire_herbs', look: { shirt: 0x5a6a3a, hair: 0xb0b0a0 } },
  { id: 'inn_m', name: 'Tilly', x: -2059.1, z: 431.7, inn: true, chest: [-2060.5, 431.2, 0.5], look: { shirt: 0x4a5a3a } },
  { id: 'sela', name: 'Sela', x: 2245, z: 2200, look: { shirt: 0xb07a4a, hair: 0x1a1a1a }, talk: ['The canyons hide old things.'] },
  { id: 'hakim', name: 'Hakim', x: 2215, z: 2201, shop: 'dust_trader', look: { shirt: 0x8a4a2a } },
  { id: 'inn_d', name: 'Rasa', x: 2276.2, z: 2171.6, inn: true, chest: [2277.8, 2170.9, 3.6], look: { shirt: 0x9a5a2a } },
  { id: 'commander', name: 'Commander Thane', x: -2145, z: -2145, look: { shirt: 0x5a1a1a, hair: 0x4a4a4a }, talk: ['Hold the wall. Always hold the wall.'] },
  { id: 'inn_e', name: 'Quartermaster Ide', x: -2136.1, z: -2128.3, inn: true, chest: [-2137.3, -2129.2, 0.2], look: { shirt: 0x5a2a2a } },
];

// Resource clusters. kind ids match data in game/resources.js.
export const RESOURCES = [
  // Glimmer Deep
  { kind: 'glimmer', x: 1060, z: -1040, n: 4, r: 14 }, { kind: 'silver', x: 1150, z: -1060, n: 4, r: 14 }, { kind: 'gold', x: 1040, z: -1120, n: 3, r: 12 }, { kind: 'gem_rock', x: 1160, z: -1150, n: 3, r: 12 }, { kind: 'coal', x: 1090, z: -1090, n: 4, r: 14 },
  // Southern islands
  { kind: 'salt_pan', x: 1180, z: 3140, n: 4, r: 10 }, { kind: 'fish_deep', x: 1100, z: 3070, n: 3, r: 30, water: true }, { kind: 'fish_sea', x: 1230, z: 3110, n: 3, r: 30, water: true }, { kind: 'oak', x: 1160, z: 3260, n: 5, r: 30 },
  { kind: 'salvage', x: -720, z: 3300, n: 5, r: 25 }, { kind: 'iron', x: -780, z: 3270, n: 3, r: 12 }, { kind: 'coal', x: -700, z: 3260, n: 3, r: 12 }, { kind: 'fish_deep', x: -820, z: 3110, n: 3, r: 30, water: true },
  { kind: 'obsidian', x: 330, z: 3640, n: 5, r: 14 }, { kind: 'emberite', x: 360, z: 3700, n: 2, r: 8 }, { kind: 'fish_deep', x: 380, z: 3530, n: 3, r: 30, water: true },
  // Lantern Isle
  { kind: 'pine', x: -66, z: -30, n: 5, r: 12 }, { kind: 'fish_net', x: -88, z: -8, n: 2, r: 8, water: true },
  { kind: 'copper', x: -12, z: -6, n: 2, r: 4 }, { kind: 'tin', x: -6, z: -14, n: 2, r: 4 },
  // Mirrormere
  { kind: 'pine', x: 140, z: 250, n: 12, r: 60 }, { kind: 'pine', x: -120, z: 240, n: 10, r: 50 }, { kind: 'pine', x: 260, z: 120, n: 8, r: 40 },
  { kind: 'oak', x: 420, z: -60, n: 8, r: 50 }, { kind: 'oak', x: 260, z: -60, n: 5, r: 30 },
  { kind: 'fish_net', x: 20, z: 168, n: 3, r: 25, water: true }, { kind: 'fish_rod', x: 252, z: 36, n: 2, r: 10, water: true },
  { kind: 'fish_trout', x: -20, z: -170, n: 2, r: 20, water: true },
  { kind: 'copper', x: -360, z: 60, n: 5, r: 18 }, { kind: 'tin', x: -350, z: 90, n: 5, r: 18 }, { kind: 'glimmer', x: -320, z: 120, n: 4, r: 14 },
  { kind: 'glimmer', x: 1700, z: -180, n: 3, r: 12 }, { kind: 'glimmer', x: -2000, z: 380, n: 4, r: 16 },
  { kind: 'berry', x: 200, z: 260, n: 6, r: 40 },
  { kind: 'berry', x: 590, z: -150, n: 6, r: 14 },
  // Harlow
  { kind: 'oak', x: 1700, z: 300, n: 10, r: 80 }, { kind: 'maple', x: 2350, z: -150, n: 8, r: 70 },
  { kind: 'flax', x: 2100, z: 330, n: 10, r: 40 }, { kind: 'wheat', x: 1820, z: 260, n: 8, r: 40 },
  { kind: 'iron', x: 1650, z: -250, n: 4, r: 20 }, { kind: 'copper', x: 1680, z: -220, n: 3, r: 15 }, { kind: 'tin', x: 1630, z: -210, n: 3, r: 15 },
  // Cragholt
  { kind: 'iron', x: -250, z: -2230, n: 8, r: 35 }, { kind: 'coal', x: -230, z: -2280, n: 8, r: 35 }, { kind: 'silver', x: -290, z: -2260, n: 4, r: 25 },
  { kind: 'gold', x: 400, z: -2300, n: 4, r: 25 }, { kind: 'gem_rock', x: 380, z: -2250, n: 3, r: 20 }, { kind: 'pine', x: 0, z: -1850, n: 10, r: 80 },
  { kind: 'herb', x: 300, z: -1900, n: 5, r: 40 },
  // Saltreach
  { kind: 'fish_sea', x: 230, z: 2520, n: 3, r: 30, water: true }, { kind: 'fish_deep', x: 360, z: 2600, n: 3, r: 40, water: true },
  { kind: 'fish_salmon', x: 120, z: 2480, n: 3, r: 30, water: true },
  { kind: 'willow', x: -100, z: 2350, n: 8, r: 60 }, { kind: 'pine', x: 500, z: 2150, n: 8, r: 70 },
  // Mirefen
  { kind: 'willow', x: -1900, z: 350, n: 10, r: 80 }, { kind: 'fish_eel', x: -2150, z: 550, n: 3, r: 80, water: true },
  { kind: 'bog_lily', x: -2300, z: 600, n: 5, r: 80 }, { kind: 'coal', x: -1750, z: 700, n: 4, r: 20 },
  // Redrock
  { kind: 'ironwood', x: 2100, z: 2000, n: 8, r: 70 }, { kind: 'duskite', x: 2450, z: 2300, n: 5, r: 25 }, { kind: 'gold', x: 2350, z: 2400, n: 4, r: 25 },
  { kind: 'gem_rock', x: 2400, z: 2100, n: 4, r: 30 }, { kind: 'coal', x: 2500, z: 2250, n: 5, r: 25 },
  // Ashen
  { kind: 'emberbark', x: -2000, z: -2300, n: 6, r: 60 }, { kind: 'emberite', x: -2350, z: -2050, n: 5, r: 25 },
  { kind: 'fish_lava', x: -2300, z: -2300, n: 3, r: 50, water: 'lava' }, { kind: 'starmetal', x: -2500, z: -1900, n: 2, r: 15 },
];

// Fixed stations (not clusters).
export const STATIONS = [
  { kind: 'campfire', x: 550, z: -175 },
  { kind: 'furnace', x: -26, z: 6 }, { kind: 'anvil', x: -32, z: 8 }, { kind: 'hearth_chest', x: -50, z: 4 },
  { kind: 'furnace', x: 376, z: 14 }, { kind: 'anvil', x: 368, z: 14 },
  { kind: 'furnace', x: 1919, z: 110 }, { kind: 'anvil', x: 1911, z: 112 },
  { kind: 'furnace', x: 134, z: -2078 }, { kind: 'anvil', x: 126, z: -2076 },
  { kind: 'furnace', x: 304, z: 2372 }, { kind: 'anvil', x: 296, z: 2372 },
  { kind: 'furnace', x: 2294, z: 2212 }, { kind: 'anvil', x: 2286, z: 2214 },
  { kind: 'furnace', x: -2174, z: -2122 }, { kind: 'anvil', x: -2166, z: -2122 },
  { kind: 'campfire', x: 12, z: 198 }, { kind: 'campfire', x: 522, z: -1622 },
  { kind: 'spinning_wheel', x: 2055, z: 222 }, { kind: 'tanner', x: 2010, z: 170 },
  { kind: 'meteor', x: -2510, z: -1890 },
];

// Creature spawn areas.
export const SPAWNS = [
  { m: 'cave_bat', x: 1080, z: -1060, n: 5, r: 40 }, { m: 'cave_spider', x: 1130, z: -1130, n: 5, r: 40 }, { m: 'broodmother', x: 1100, z: -1180, n: 1, r: 4 },
  { m: 'gull', x: 1170, z: 3200, n: 6, r: 60 }, { m: 'seal', x: 1210, z: 3150, n: 3, r: 40 }, { m: 'crab', x: 1100, z: 3330, n: 4, r: 40 },
  { m: 'pirate', x: -740, z: 3360, n: 6, r: 60 }, { m: 'captain_slate', x: -700, z: 3400, n: 1, r: 4 },
  { m: 'drake', x: 330, z: 3700, n: 3, r: 50 }, { m: 'thornback', x: 270, z: 3620, n: 4, r: 40 },
  { m: 'rabbit', x: -58, z: 14, n: 4, r: 12 },
  { m: 'rabbit', x: 120, z: 300, n: 5, r: 60 }, { m: 'toad', x: -150, z: 120, n: 5, r: 50 },
  { m: 'boar', x: 480, z: -120, n: 5, r: 70 }, { m: 'wolf', x: -380, z: -280, n: 5, r: 70 },
  { m: 'bandit', x: 1100, z: 230, n: 4, r: 60 },
  // Brambling camp in the hills north-east of Brookhollow, with their chief.
  { m: 'brambling', x: 640, z: -260, n: 5, r: 30 }, { m: 'brambling_raider', x: 660, z: -290, n: 3, r: 18 }, { m: 'snagtooth', x: 665, z: -295, n: 1, r: 4 }, { m: 'boar', x: 1700, z: 420, n: 4, r: 70 }, { m: 'bandit', x: 1950, z: 800, n: 4, r: 70 },
  { m: 'wolf', x: -250, z: -1300, n: 5, r: 80 }, { m: 'troll', x: -280, z: -2350, n: 4, r: 50 }, { m: 'golem', x: 450, z: -2350, n: 3, r: 50 },
  { m: 'crab', x: -11, z: 2412, n: 6, r: 80 }, { m: 'pirate', x: 600, z: 2413, n: 4, r: 60 },
  { m: 'toad', x: -1800, z: 300, n: 5, r: 80 }, { m: 'lurker', x: -2300, z: 300, n: 5, r: 120 }, { m: 'witch', x: -2380, z: 674, n: 1, r: 5 },
  { m: 'scorpion', x: 2400, z: 1900, n: 5, r: 90 }, { m: 'raider', x: 2550, z: 2350, n: 4, r: 80 },
  { m: 'grouse', x: 269, z: -134, n: 5, r: 50 }, { m: 'grouse', x: 2200, z: 320, n: 4, r: 60 },
  { m: 'deer', x: 320, z: 330, n: 5, r: 60 }, { m: 'deer', x: 1600, z: 0, n: 5, r: 80 },
  { m: 'seal', x: -111, z: 2424, n: 4, r: 60 }, { m: 'goat', x: 300, z: -1800, n: 5, r: 80 },
  { m: 'bear', x: -500, z: -150, n: 2, r: 60 }, { m: 'bear', x: -100, z: -1600, n: 3, r: 70 },
  { m: 'thornback', x: 2300, z: 600, n: 5, r: 70 }, { m: 'wisp', x: -1500, z: 520, n: 5, r: 80 }, { m: 'ridgecat', x: -400, z: -1700, n: 4, r: 70 },
  { m: 'drake', x: 600, z: -2600, n: 3, r: 60 }, { m: 'ember_dragon', x: -1800, z: -2500, n: 2, r: 60 },
  { m: 'old_tusk', x: 458, z: -242, n: 1, r: 4 }, { m: 'rourke', x: 1300, z: 700, n: 1, r: 4 }, { m: 'greywater', x: 820, z: 2460, n: 1, r: 4 },
  { m: 'warden', x: 505, z: -2487, n: 1, r: 4 }, { m: 'sandmaw', x: 2650, z: 2050, n: 1, r: 4 }, { m: 'cinderwing', x: -2600, z: -2000, n: 1, r: 4 },
  { m: 'hound', x: -1950, z: -1900, n: 5, r: 100 }, { m: 'knight', x: -2350, z: -2300, n: 4, r: 70 }, { m: 'tyrant', x: -2450, z: -2440, n: 1, r: 4 },
];

// Shops: item id -> price (0 = use item value). Shops buy anything at 40% value.
export const SHOPS = {
  warren_wares: { name: "Nettle's Odds", stock: ['stew', 'berry_pie', 'berries', 'bread', 'bait', 'feathers', 'leather', 'cloth', 'knife', 'tinderbox', 'sparks', 'arrow_shafts'] },
  brook_store: { name: "Tobin's Supplies", stock: ['bronze_axe', 'bronze_pickaxe', 'net', 'rod', 'bait', 'tinderbox', 'hammer', 'knife', 'chisel', 'jug', 'bread', 'bronze_dagger', 'sparks'] },
  harlow_arms: { name: 'Harlow Arms', stock: ['bronze_sword', 'iron_sword', 'iron_helm', 'iron_shield', 'iron_body', 'iron_legs', 'pine_bow', 'oak_bow', 'bronze_arrows', 'iron_arrows', 'iron_axe', 'iron_pickaxe'] },
  harlow_general: { name: 'Market Stall', stock: ['bread', 'flour', 'jug', 'thread', 'needle', 'feathers', 'berry_pie', 'tinderbox', 'sparks', 'cloth'] },
  crag_mining: { name: 'Pick and Lamp', stock: ['iron_pickaxe', 'steel_pickaxe', 'hammer', 'chisel', 'bread', 'stew'] },
  gull_fish: { name: 'Nets and Hooks', stock: ['net', 'rod', 'harpoon', 'bait', 'feathers'] },
  gull_craft: { name: 'Sailmaker', stock: ['needle', 'thread', 'leather', 'chisel', 'leather_gloves', 'leather_boots', 'ferry_rope'] },
  mire_herbs: { name: 'Root and Reed', stock: ['stew', 'berry_pie', 'bait', 'steel_axe', 'willow_logs', 'sparks', 'pine_staff', 'oak_staff', 'linen_hat', 'linen_robe', 'linen_skirt'] },
  dust_trader: { name: 'Dustwell Trader', stock: ['steel_sword', 'steel_body', 'steel_legs', 'steel_helm', 'steel_shield', 'willow_bow', 'steel_arrows', 'stew', 'duskite_pickaxe'] },
};

// Roadside and wilderness life, generated from the roads and terrain (see wayside.js).
import { buildWayside } from './wayside.js';
import { buildInteriors } from './interiors.js';
import { MONSTERS } from './monsters.js';
// Rooms behind the doors of inns and shops, and the keep with its court (see interiors.js).
const FRONT = buildFrontier();
BUILDINGS.push(...FRONT.buildings); NPCS.push(...FRONT.npcs); SPAWNS.push(...FRONT.spawns); STATIONS.push(...FRONT.stations); RESOURCES.push(...FRONT.resources); Object.assign(SHOPS, FRONTIER_SHOPS);
const GNARL = buildGnarlstead();
BUILDINGS.push(...GNARL.buildings); NPCS.push(...GNARL.npcs); SPAWNS.push(...GNARL.spawns); STATIONS.push(...GNARL.stations); Object.assign(SHOPS, GNARL_SHOP);
const INSIDE = buildInteriors(BUILDINGS);
BUILDINGS.push(...INSIDE.buildings);
export const ROOMS = INSIDE.rooms;
const WAYSIDE = buildWayside(MONSTERS, [...BUILDINGS, ...NPCS, ...STATIONS]);
NPCS.push(...INSIDE.npcs);
NPCS.push(...WAYSIDE.npcs); SPAWNS.push(...WAYSIDE.spawns); RESOURCES.push(...WAYSIDE.resources);
BUILDINGS.push(...WAYSIDE.buildings); STATIONS.push(...WAYSIDE.stations); Object.assign(SHOPS, WAYSIDE.shops);
export const COACHES = WAYSIDE.coaches;
export const HAND_PLACED_SPAWNS = SPAWNS.length - WAYSIDE.spawns.length;

// Places a player can discover by walking to them: towns, old stones, ruins, wells, shrines, caves.
import { CAVE_MOUTHS, PVP_ZONES } from './travel.js';
export const PLACES = [
  { id: 'thistlewick', name: 'Thistlewick Warren', x: 550, z: -175, r: 40, kind: 'town' },
  { id: 'gnarlstead', name: 'Gnarlstead', x: GNARLSTEAD.x, z: GNARLSTEAD.z, r: 40, kind: 'place' },
  { id: 'tall_pines', name: 'The Tall Pines', x: 950, z: -1820, r: 30, kind: 'place' },
  ...KEEPS.map((k) => ({ id: k.id, name: k.name, ...keepFront(k, 20), r: 34, kind: 'castle' })),
  ...TOWNS.map((t) => ({ id: 'town_' + t.id, name: t.name, x: t.x, z: t.z, r: 70, kind: 'town' })),
  ...CAVE_MOUTHS.filter((c) => !c.inside).map((c) => ({ id: 'cave_' + c.cave, name: c.name, x: c.x, z: c.z, r: 25, kind: 'cave' })),
  ...PVP_ZONES.map((c) => ({ id: 'ring_' + c.id, name: c.name, x: c.x, z: c.z, r: c.r, kind: 'ring' })),
  ...WAYSIDE.buildings.filter((b) => b.place).map((b, i) => ({ id: 'place_' + i, name: b.place, x: b.x, z: b.z, r: 16, kind: b.type })),
];
