import { QUEST_SPELLS } from './questRewards.js';
// Every item in the game. shape + colors drive both the 3D model and the pack icon.
export const TIERS = [
  { id: 'bronze', name: 'Bronze', color: 0xb8793a, lvl: 1 },
  { id: 'iron', name: 'Iron', color: 0x8a8d90, lvl: 10 },
  { id: 'steel', name: 'Steel', color: 0xbfc6cc, lvl: 20 },
  { id: 'duskite', name: 'Duskite', color: 0x4a5fb0, lvl: 40 },
  { id: 'emberite', name: 'Emberite', color: 0xc8452a, lvl: 60 },
  { id: 'starmetal', name: 'Starmetal', color: 0xe8e2b0, lvl: 80 },
];

const I = {};
const add = (id, def) => { I[id] = { id, stack: false, value: 1, ...def }; };

// Money
add('coins', { name: 'Coins', shape: 'coins', color: 0xe3c04a, stack: true, value: 1, examine: 'Shiny and round.' });

// Tools
add('tinderbox', { name: 'Tinderbox', shape: 'box', color: 0x7a5a3a, value: 2, examine: 'Flint and steel for lighting fires.' });
add('hammer', { name: 'Hammer', shape: 'hammer', color: 0x777777, value: 2, examine: 'For working metal at an anvil.' });
add('knife', { name: 'Knife', shape: 'knife', color: 0xaaaaaa, value: 3, examine: 'Carves wood into bows and arrows.' });
add('net', { name: 'Fishing net', shape: 'net', color: 0xd8d0b0, value: 4, examine: 'For scooping small fish out of shallow water.' });
add('rod', { name: 'Fishing rod', shape: 'rod', color: 0x8a6a40, value: 6, examine: 'For catching fish with bait.' });
add('harpoon', { name: 'Harpoon', shape: 'harpoon', color: 0x9a9a9a, value: 40, examine: 'For big fish in deep water.' });
add('bait', { name: 'Worms', shape: 'bait', color: 0xc27a6a, stack: true, value: 1, examine: 'Wriggly bait.' });
add('needle', { name: 'Needle', shape: 'knife', color: 0xd0d0d0, value: 2, examine: 'For sewing leather.' });
add('thread', { name: 'Thread', shape: 'bait', color: 0xece4d0, stack: true, value: 1, examine: 'A spool of strong thread.' });
add('chisel', { name: 'Chisel', shape: 'knife', color: 0x8a8a8a, value: 3, examine: 'For cutting gems.' });

// Logs
export const LOGS = [
  { id: 'pine_logs', name: 'Pine logs', lvl: 1, xp: 25, fire: 40, color: 0x8a6a48 },
  { id: 'oak_logs', name: 'Oak logs', lvl: 15, xp: 38, fire: 60, color: 0x9a7a50 },
  { id: 'willow_logs', name: 'Willow logs', lvl: 30, xp: 68, fire: 90, color: 0x8f8f5a },
  { id: 'maple_logs', name: 'Maple logs', lvl: 45, xp: 100, fire: 135, color: 0xa05a32 },
  { id: 'ironwood_logs', name: 'Ironwood logs', lvl: 60, xp: 175, fire: 200, color: 0x4a4440 },
  { id: 'emberbark_logs', name: 'Emberbark logs', lvl: 75, xp: 250, fire: 300, color: 0x6a2a1c },
];
for (const l of LOGS) add(l.id, { name: l.name, shape: 'logs', color: l.color, value: 4 + l.lvl * 2, examine: 'Freshly cut wood.' });

// Fish
export const FISH = [
  { id: 'minnow', name: 'Minnows', lvl: 1, xp: 10, cookLvl: 1, cookXp: 30, heal: 3, color: 0x9aa8a8, tool: 'net' },
  { id: 'perch', name: 'Perch', lvl: 8, xp: 22, cookLvl: 8, cookXp: 45, heal: 5, color: 0x8a9a50, tool: 'rod' },
  { id: 'trout', name: 'Trout', lvl: 18, xp: 50, cookLvl: 18, cookXp: 70, heal: 7, color: 0xb08a8a, tool: 'rod' },
  { id: 'salmon', name: 'Salmon', lvl: 30, xp: 70, cookLvl: 28, cookXp: 90, heal: 9, color: 0xd0806a, tool: 'rod' },
  { id: 'cod', name: 'Cod', lvl: 40, xp: 90, cookLvl: 38, cookXp: 110, heal: 12, color: 0x9a9070, tool: 'harpoon' },
  { id: 'eel', name: 'Bog eel', lvl: 50, xp: 110, cookLvl: 48, cookXp: 130, heal: 15, color: 0x4a5a38, tool: 'rod' },
  { id: 'marlin', name: 'Marlin', lvl: 65, xp: 140, cookLvl: 62, cookXp: 160, heal: 19, color: 0x3a5a8a, tool: 'harpoon' },
  { id: 'cinderfin', name: 'Cinderfin', lvl: 80, xp: 180, cookLvl: 78, cookXp: 210, heal: 23, color: 0xd05a2a, tool: 'harpoon' },
];
for (const f of FISH) {
  add('raw_' + f.id, { name: 'Raw ' + f.name.toLowerCase(), shape: 'fish', color: f.color, value: 2 + f.lvl, examine: 'Needs cooking.' });
  add(f.id, { name: f.name, shape: 'fish', color: shade(f.color, 0.65, 0x6a4a28), value: 4 + f.lvl * 1.5, food: f.heal, examine: `Heals ${f.heal}.` });
}
add('burnt_fish', { name: 'Burnt fish', shape: 'fish', color: 0x2a2420, value: 0, examine: 'Oops.' });
add('bread', { name: 'Bread', shape: 'bread', color: 0xc89a5a, value: 12, food: 6, examine: 'Heals 6.' });
add('berry_pie', { name: 'Berry pie', shape: 'pie', color: 0x8a3a5a, value: 40, food: 12, examine: 'Heals 12.' });
add('stew', { name: 'Hearty stew', shape: 'bowl', color: 0x8a5a2a, value: 60, food: 16, examine: 'Heals 16.' });
add('flour', { name: 'Flour', shape: 'sack', color: 0xf0ead8, value: 4, examine: 'Mix with water to make dough.' });
add('water_jug', { name: 'Jug of water', shape: 'jug', color: 0x6aa8d0, value: 2, examine: 'Fresh lake water.' });
add('jug', { name: 'Empty jug', shape: 'jug', color: 0xc0a080, value: 1, examine: 'Fill it at the lake.' });
add('fur_tuft', { name: 'Tuft of brown fur', shape: 'bait', color: 0x4a3220, value: 250, examine: 'Coarse, warm and far too long for any bear. A gift from Bigfoot.' });
add('berries', { name: 'Redberries', shape: 'bait', color: 0xb02a3a, stack: true, value: 6, food: 2, examine: 'Tart. Heals 2.' });
add('raw_meat', { name: 'Raw meat', shape: 'meat', color: 0xb04a4a, value: 3, examine: 'Needs cooking.' });
add('meat', { name: 'Cooked meat', shape: 'meat', color: 0x7a4a2a, value: 6, food: 4, examine: 'Heals 4.' });

// Ores and bars
export const ORES = [
  { id: 'copper', name: 'Copper ore', lvl: 1, xp: 18, color: 0xc0703a },
  { id: 'tin', name: 'Tin ore', lvl: 1, xp: 18, color: 0xb0b0a8 },
  { id: 'iron', name: 'Iron ore', lvl: 15, xp: 35, color: 0x7a4a3a },
  { id: 'coal', name: 'Coal', lvl: 30, xp: 50, color: 0x222222 },
  { id: 'silver', name: 'Silver ore', lvl: 40, xp: 55, color: 0xd8dde0 },
  { id: 'gold', name: 'Gold ore', lvl: 50, xp: 65, color: 0xe8c040 },
  { id: 'duskite', name: 'Duskite ore', lvl: 55, xp: 80, color: 0x4a5fb0 },
  { id: 'emberite', name: 'Emberite ore', lvl: 70, xp: 95, color: 0xd04a2a },
  { id: 'starmetal', name: 'Starmetal ore', lvl: 85, xp: 125, color: 0xf0e8b0 },
];
for (const o of ORES) add(o.id + '_ore', { name: o.name, shape: 'ore', color: o.color, value: 5 + o.lvl * 2, examine: 'Smelt it at a furnace.' });

export const BARS = [
  { id: 'bronze', lvl: 1, xp: 6, needs: { copper_ore: 1, tin_ore: 1 } },
  { id: 'iron', lvl: 15, xp: 13, needs: { iron_ore: 1 } },
  { id: 'silver', lvl: 20, xp: 14, needs: { silver_ore: 1 } },
  { id: 'steel', lvl: 30, xp: 18, needs: { iron_ore: 1, coal_ore: 2 } },
  { id: 'gold', lvl: 40, xp: 23, needs: { gold_ore: 1 } },
  { id: 'duskite', lvl: 50, xp: 30, needs: { duskite_ore: 1, coal_ore: 4 } },
  { id: 'emberite', lvl: 70, xp: 38, needs: { emberite_ore: 1, coal_ore: 6 } },
  { id: 'starmetal', lvl: 85, xp: 50, needs: { starmetal_ore: 1, coal_ore: 8 } },
];
const barColor = { bronze: 0xb8793a, iron: 0x8a8d90, silver: 0xd8dde0, steel: 0xbfc6cc, gold: 0xe8c040, duskite: 0x4a5fb0, emberite: 0xc8452a, starmetal: 0xe8e2b0 };
for (const b of BARS) add(b.id + '_bar', { name: cap(b.id) + ' bar', shape: 'bar', color: barColor[b.id], value: 10 + b.lvl * 4, examine: 'Ready for the anvil.' });

// Gems + crafting materials
export const GEMS = [
  { id: 'jade', name: 'Jade', lvl: 20, xp: 40, color: 0x4ab070 },
  { id: 'garnet', name: 'Garnet', lvl: 35, xp: 60, color: 0xa02a3a },
  { id: 'topaz', name: 'Topaz', lvl: 50, xp: 85, color: 0xe0a030 },
  { id: 'sapphire', name: 'Sapphire', lvl: 65, xp: 110, color: 0x2a4ab0 },
];
for (const g of GEMS) {
  add('uncut_' + g.id, { name: 'Uncut ' + g.name.toLowerCase(), shape: 'gem', color: shade(g.color, 0.6, 0x777777), value: 20 + g.lvl * 3, examine: 'Cut it with a chisel.' });
  add(g.id, { name: g.name, shape: 'gem', color: g.color, value: 50 + g.lvl * 6, examine: 'Sparkly.' });
  add(g.id + '_ring', { name: g.name + ' ring', shape: 'ring', color: g.color, value: 120 + g.lvl * 10, equip: { slot: 'ring', atk: Math.round(g.lvl / 10), str: Math.round(g.lvl / 12), def: Math.round(g.lvl / 10) }, examine: 'A gold ring with a ' + g.name.toLowerCase() + '.' });
}
add('cowhide', { name: 'Hide', shape: 'hide', color: 0x8a6a4a, value: 5, examine: 'Tan it into leather.' });
add('leather', { name: 'Leather', shape: 'hide', color: 0xa0784a, value: 12, examine: 'Soft, tough leather.' });
add('bones', { name: 'Bones', shape: 'bones', color: 0xe8e0d0, value: 1, examine: 'Bones of something.' });
add('sea_salt', { name: 'Sea salt', shape: 'bait', color: 0xf2efe6, stack: true, value: 8, examine: 'Scraped from the pans on Gullrest. Cooks and tanners both want it.' });
add('salvage', { name: 'Ship salvage', shape: 'box', color: 0x8a6a44, value: 60, examine: 'Brass fittings and rope from a wreck. A shop will buy it.' });
add('obsidian', { name: 'Obsidian', shape: 'gem', color: 0x1e1a22, value: 140, examine: 'Volcanic glass from Cinder Atoll. Sharp as anything.' });
add('dragon_scale', { name: 'Dragon scale', shape: 'gem', color: 0x4a8a5a, value: 900, examine: 'Harder than any metal. A smith could use it.' });
add('dragonscale_shield', { name: 'Dragonscale shield', shape: 'shield', color: 0x3a7a4a, value: 40000, req: { defence: 85 }, equip: { slot: 'shield', def: 120, atk: 4 }, examine: 'Fire slides right off it.' });
add('feathers', { name: 'Feathers', shape: 'bait', color: 0xf0f0f0, stack: true, value: 1, examine: 'For fletching arrows.' });
add('bowstring', { name: 'Bowstring', shape: 'bait', color: 0xe0d8c0, value: 10, examine: 'Made from flax.' });
add('flax', { name: 'Flax', shape: 'bait', color: 0x6a8a4a, value: 4, examine: 'Spin it into bowstring.' });

// Weapons + armor per tier
for (const t of TIERS) {
  const k = t.lvl;
  const lv = Math.max(1, k);
  add(t.id + '_axe', { name: t.name + ' axe', shape: 'axe', color: t.color, value: 20 + k * 15, tool: { wc: 1 + TIERS.indexOf(t) }, req: { woodcutting: lv }, equip: { slot: 'weapon', atk: 2 + k / 3, str: 2 + k / 3, def: 0 }, examine: 'Chops trees. Can be held as a weapon.' });
  add(t.id + '_pickaxe', { name: t.name + ' pickaxe', shape: 'pickaxe', color: t.color, value: 20 + k * 15, tool: { mine: 1 + TIERS.indexOf(t) }, req: { mining: lv }, equip: { slot: 'weapon', atk: 2 + k / 3, str: 2 + k / 4, def: 0 }, examine: 'Breaks rocks.' });
  add(t.id + '_dagger', { name: t.name + ' dagger', shape: 'dagger', color: t.color, value: 15 + k * 12, req: { attack: lv }, equip: { slot: 'weapon', atk: 4 + k * 0.8, str: 3 + k * 0.5, def: 0, speed: 0.9 }, examine: 'Short and quick.' });
  add(t.id + '_sword', { name: t.name + ' sword', shape: 'sword', color: t.color, value: 40 + k * 25, req: { attack: lv }, equip: { slot: 'weapon', atk: 7 + k * 1.1, str: 6 + k * 1.0, def: 0, speed: 1.0 }, examine: 'A trusty blade.' });
  add(t.id + '_greatsword', { name: t.name + ' greatsword', shape: 'greatsword', color: t.color, value: 80 + k * 40, req: { attack: lv, strength: lv }, equip: { slot: 'weapon', atk: 9 + k * 1.3, str: 12 + k * 1.5, def: 0, speed: 1.4, twoHanded: true }, examine: 'Heavy. Needs both hands.' });
  add(t.id + '_helm', { name: t.name + ' helm', shape: 'helm', color: t.color, value: 30 + k * 18, req: { defence: lv }, equip: { slot: 'head', def: 3 + k * 0.6 }, examine: 'Protects your head.' });
  add(t.id + '_shield', { name: t.name + ' shield', shape: 'shield', color: t.color, value: 40 + k * 24, req: { defence: lv }, equip: { slot: 'shield', def: 6 + k * 1.0 }, examine: 'Blocks blows.' });
  add(t.id + '_body', { name: t.name + ' chestplate', shape: 'body', color: t.color, value: 80 + k * 50, req: { defence: lv }, equip: { slot: 'body', def: 10 + k * 1.6 }, examine: 'Heavy chest armor.' });
  add(t.id + '_legs', { name: t.name + ' legguards', shape: 'legs', color: t.color, value: 60 + k * 36, req: { defence: lv }, equip: { slot: 'legs', def: 7 + k * 1.2 }, examine: 'Protects your legs.' });
}
// Archer armour sets: light, add archery power, crafted with a needle and thread.
export const HIDES = [
  { id: 'leather', name: 'Leather', lvl: 1, mat: 'leather', color: 0xa0784a },
  { id: 'studded', name: 'Studded', lvl: 20, mat: 'leather', extra: 'iron_bar', color: 0x7a6248 },
  { id: 'wolfhide', name: 'Wolfhide', lvl: 40, mat: 'wolf_pelt', color: 0x8a8a86 },
  { id: 'bogscale', name: 'Bogscale', lvl: 60, mat: 'bog_scales', color: 0x4a6a3a },
  { id: 'ashweave', name: 'Ashweave', lvl: 80, mat: 'ash_pelt', color: 0x3a2e2a },
];
export const HIDE_PIECES = [
  // piece, slot, shape, material count, craft level offset, defence, archery
  ['gloves', 'hands', 'gloves', 1, 0, 1, 1], ['boots', 'feet', 'boots', 1, 2, 2, 1], ['hood', 'head', 'helm', 1, 4, 2, 2],
  ['chaps', 'legs', 'legs', 2, 6, 4, 3], ['body', 'body', 'body', 3, 8, 6, 4],
];
add('wolf_pelt', { name: 'Wolf pelt', shape: 'hide', color: 0x8a8a86, value: 40, examine: 'Thick grey fur.' });
add('bog_scales', { name: 'Bog scales', shape: 'hide', color: 0x4a6a3a, value: 90, examine: 'Slick green scales from a lurker.' });
add('ash_pelt', { name: 'Ash pelt', shape: 'hide', color: 0x3a2e2a, value: 180, examine: 'Still warm.' });
for (const hd of HIDES) for (const [pc, slot, shape, , , def, rng] of HIDE_PIECES) {
  const k = hd.lvl, word = pc === 'body' ? 'vest' : pc;
  add(`${hd.id}_${pc}`, { name: `${hd.name} ${word}`, shape, color: hd.color, value: 10 + k * 8 * (def / 2),
    req: { archery: k, defence: Math.floor(k / 2) || 1 }, equip: { slot, def: Math.round(def * (1 + k / 18)), rng: Math.round(rng * (1 + k / 14)) },
    examine: `Part of the ${hd.name.toLowerCase()} archer set.` });
}

// Bows + arrows
export const BOWS = [
  { id: 'pine', name: 'Pine', lvl: 1, logs: 'pine_logs', rng: 6 },
  { id: 'oak', name: 'Oak', lvl: 15, logs: 'oak_logs', rng: 14 },
  { id: 'willow', name: 'Willow', lvl: 30, logs: 'willow_logs', rng: 24 },
  { id: 'maple', name: 'Maple', lvl: 45, logs: 'maple_logs', rng: 34 },
  { id: 'ironwood', name: 'Ironwood', lvl: 60, logs: 'ironwood_logs', rng: 46 },
  { id: 'emberbark', name: 'Emberbark', lvl: 75, logs: 'emberbark_logs', rng: 60 },
];
for (const b of BOWS) add(b.id + '_bow', { name: b.name + ' bow', shape: 'bow', color: LOGS.find((l) => l.id === b.logs).color, value: 30 + b.lvl * 12, req: { archery: b.lvl }, equip: { slot: 'weapon', rng: b.rng, speed: 1.1, ranged: true, twoHanded: true }, examine: 'Fires arrows.' });
add('arrow_shafts', { name: 'Arrow shafts', shape: 'arrows', color: 0xa08060, stack: true, value: 1, examine: 'Add feathers and heads.' });
for (const t of TIERS.slice(0, 5)) add(t.id + '_arrows', { name: t.name + ' arrows', shape: 'arrows', color: t.color, stack: true, value: 2 + t.lvl, ammo: { str: 3 + t.lvl * 0.7 }, req: { archery: t.lvl }, equip: { slot: 'ammo' }, examine: 'Pointy.' });
for (const t of TIERS.slice(0, 5)) add(t.id + '_arrowheads', { name: t.name + ' arrowheads', shape: 'arrows', color: t.color, stack: true, value: 1 + t.lvl * 0.5, examine: 'Attach to arrow shafts.' });

// Quest items (unique, no value)
const Q = (id, name, shape, color, examine) => add(id, { name, shape, color, value: 0, quest: true, examine });
Q('lost_ring', 'Lost wedding ring', 'ring', 0xe8c040, 'Engraved: "To Mara, always."');
Q('captain_compass', "Slate's compass", 'ring', 0xb8a070, 'The needle points at the treasure, or so he said.');
Q('ferry_rope', 'Strong rope', 'rope', 0xc8b080, 'Good for mooring a boat.');
Q('chapel_bell', 'Bell clapper', 'hammer', 0xb8793a, 'The missing piece of the chapel bell.');
Q('old_map', 'Torn map piece', 'paper', 0xe0d0a0, 'Part of an old map.');
Q('map_piece_2', 'Torn map piece', 'paper', 0xe0d0a0, 'Another part of the old map.');
Q('map_piece_3', 'Torn map piece', 'paper', 0xe0d0a0, 'The last part of the old map.');
Q('full_map', 'Old cartographer\'s map', 'paper', 0xe8d8a8, 'Shows a way through the Ashen Reach.');
Q('letter', 'Sealed letter', 'paper', 0xf0e8d8, 'Addressed to the Harbormaster at Gullport.');
Q('seed_bag', 'Bag of seeds', 'sack', 0x8a7a4a, 'Seeds for Harlow\'s fields.');
Q('scarecrow_hat', 'Straw hat', 'helm', 0xd8b860, 'Perfect for a scarecrow.');
Q('silver_locket', 'Silver locket', 'ring', 0xd8dde0, 'It holds a tiny painted portrait.');
Q('troll_tooth', 'Huge tooth', 'bones', 0xe8e0c0, 'Pulled from a cave troll.');
Q('golem_core', 'Golem core', 'gem', 0x8a7aa0, 'It hums warmly.');
Q('bog_lily', 'Bog lily', 'bait', 0xe0e8f0, 'A pale flower that only grows in the Mirefen.');
Q('witch_key', 'Rusty iron key', 'key', 0x6a5040, 'Opens the hut in the bog.');
Q('scorpion_venom', 'Vial of venom', 'jug', 0x8aa040, 'Handle with care.');
Q('ancient_coin', 'Ancient coin', 'coins', 0xc8a050, 'Older than the canyons.');
Q('star_shard', 'Star shard', 'gem', 0xf0e8b0, 'It fell from the sky.');
Q('fleet_colours', 'Fleet colours', 'paper', 0x2a5a8a, 'Gullport\'s blue and white, stained with salt and pirate.');
Q('reedhall_bell', 'Reedhall bell', 'jug', 0x8a6a3a, 'Small for a bell. Heavy for anything else.');
Q('parrot_egg', 'Parrot egg', 'ring', 0xe8d8b0, 'Speckled red and warm. Handle it like it is the last one, because it is.');
Q('well_seal', 'Warden\'s seal', 'ring', 0xc8a040, 'A bronze seal with a well cut into it.');
Q('ember_crown', 'Ember Crown', 'helm', 0xd05a2a, 'Taken from the Tyrant of Ash.');
Q('captain_log', 'Captain\'s logbook', 'paper', 0x6a4a30, 'Water stained, but readable.');
Q('lantern', 'Lantern', 'jug', 0xe8c060, 'Burns bright in dark places.');
Q('herbs', 'Mountain herbs', 'bait', 0x5a8a3a, 'Smells sharp and clean.');
Q('medicine', 'Herbal medicine', 'jug', 0x6aa060, 'For the sick miner.');
Q('cog', 'Brass cog', 'coins', 0xc8a040, 'A part for the mill.');
Q('ice_flower', 'Frostbloom', 'bait', 0xd0e8ff, 'Cold to the touch.');
Q('pearl', 'Black pearl', 'gem', 0x2a2a3a, 'From the deep sea.');
Q('relic', 'Sun relic', 'gem', 0xe0b040, 'A carved disc of gold.');
Q('beacon_oil', 'Beacon oil', 'jug', 0x3a3020, 'Thick and flammable.');

export const ITEMS = I;

// Magic: Glimmerstone shards are cut into sparks; spells burn sparks. Staffs and robes add power.
add('glimmer_shard', { name: 'Glimmer shard', shape: 'gem', color: 0x9ad8e8, value: 6, examine: 'Cut it with a chisel to free the sparks inside.' });
add('sparks', { name: 'Sparks', shape: 'bait', color: 0xc8f0ff, stack: true, value: 3, examine: 'Bottled light. Spells burn them.' });
add('cloth', { name: 'Cloth', shape: 'hide', color: 0xd8d0b8, value: 14, examine: 'Woven from flax.' });
export const SPELLS = [
  { id: 'ember_bolt', name: 'Ember bolt', lvl: 1, cost: 1, max: 3, xp: 6, color: 0xff8a3a },
  { id: 'frost_lance', name: 'Frost lance', lvl: 13, cost: 2, max: 6, xp: 12, color: 0x9ad8ff },
  { id: 'stone_fist', name: 'Stone fist', lvl: 27, cost: 2, max: 9, xp: 18, color: 0xa08a6a },
  { id: 'storm_call', name: 'Storm call', lvl: 41, cost: 3, max: 12, xp: 26, color: 0xe8e080 },
  { id: 'sunfire', name: 'Sunfire', lvl: 55, cost: 3, max: 15, xp: 34, color: 0xffc040 },
  { id: 'mirror_lance', name: 'Mirror lance', lvl: 70, cost: 4, max: 19, xp: 44, color: 0x6ae8d8 },
  { id: 'starfall', name: 'Starfall', lvl: 85, cost: 5, max: 24, xp: 56, color: 0xfff0b0 },
];
SPELLS.push(...QUEST_SPELLS); SPELLS.sort((a, b) => a.lvl - b.lvl);
export const STAVES = [
  { id: 'pine', lvl: 1, logs: 'pine_logs', mag: 4 }, { id: 'oak', lvl: 15, logs: 'oak_logs', mag: 10 },
  { id: 'willow', lvl: 30, logs: 'willow_logs', mag: 18 }, { id: 'maple', lvl: 45, logs: 'maple_logs', mag: 27 },
  { id: 'ironwood', lvl: 60, logs: 'ironwood_logs', mag: 38 }, { id: 'emberbark', lvl: 75, logs: 'emberbark_logs', mag: 50 },
];
for (const st of STAVES) add(st.id + '_staff', { name: LOGS.find((l) => l.id === st.logs).name.replace(' logs', '') + ' staff', shape: 'staff', color: LOGS.find((l) => l.id === st.logs).color, value: 30 + st.lvl * 12, req: { magic: st.lvl }, equip: { slot: 'weapon', mag: st.mag, atk: 1, str: 1, speed: 1.2, magic: true, twoHanded: true }, examine: 'Focuses spells. Cast with sparks in your pack.' });
export const ROBES = [
  { id: 'linen', name: 'Linen', lvl: 1, color: 0xc8b890 },
  { id: 'mooncloth', name: 'Mooncloth', lvl: 30, extra: 'silver_bar', color: 0x8a9ac8 },
  { id: 'starweave', name: 'Starweave', lvl: 60, extra: 'gold_bar', color: 0x3a2a6a },
];
export const ROBE_PIECES = [['hat', 'head', 'helm', 1, 0, 1, 2], ['skirt', 'legs', 'legs', 2, 3, 2, 3], ['robe', 'body', 'body', 3, 6, 3, 5]];
for (const r of ROBES) for (const [pc, slot, shape, , , def, mag] of ROBE_PIECES) {
  add(`${r.id}_${pc}`, { name: `${r.name} ${pc}`, shape, color: r.color, value: 12 + r.lvl * 6 * mag / 2, req: { magic: r.lvl, defence: Math.max(1, Math.floor(r.lvl / 3)) },
    equip: { slot, def: Math.round(def * (1 + r.lvl / 25)), mag: Math.round(mag * (1 + r.lvl / 12)) }, examine: `Part of the ${r.name.toLowerCase()} robe set.` });
}

export function item(id) { return I[id]; }
item.all = () => I;

function cap(s) { return s[0].toUpperCase() + s.slice(1); }
function shade(c, k, mixWith) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const mr = (mixWith >> 16) & 255, mg = (mixWith >> 8) & 255, mb = mixWith & 255;
  return (Math.round(r * k + mr * (1 - k)) << 16) | (Math.round(g * k + mg * (1 - k)) << 8) | Math.round(b * k + mb * (1 - k));
}
