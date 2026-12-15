// What makes each town its own place: how its houses are built, what its rooms look like inside,
// who lives there and what they talk about. Buildings, rooms and townsfolk near a town take its style.
import { TOWNS } from './world.js';

export const TOWN_STYLE = {
  // Lakeside log cabins with flower boxes.
  brookhollow: { house: 'logs', room: 'wood' },
  // Farm country: white plaster between dark timber frames, red clay roofs.
  harlow: { house: 'timber', room: 'timber' },
  // Mountain miners: thick fieldstone walls, slate roofs, no fuss.
  cragholt: { house: 'stone', room: 'stone' },
  // Fishing harbour: whitewashed walls, blue doors and shutters, terracotta roofs.
  gullport: { house: 'white', room: 'white' },
  // Fen folk: reed and timber huts up on stilts.
  mirewatch: { house: 'stilt', room: 'reed' },
  // Desert stop: mud brick, flat roofs, awnings against the sun.
  dustwell: { house: 'adobe', room: 'adobe' },
  // Frontier fort: black stone and iron.
  emberwatch: { house: 'basalt', room: 'basalt' },
  // Frostkin lodges: logs under steep snow-laden roofs.
  rimehold: { house: 'lodge', room: 'wood' },
  // Tikka huts: up on stilts under leafy thatch.
  canopy: { house: 'canopy', room: 'reed' },
};

// The people of each town: what they wear and what is on their minds.
export const TOWN_FOLK = {
  brookhollow: {
    look: { skins: [0xe0b08a, 0xd8a47c, 0xc8946a], shirts: [0x6a4a3a, 0x3a5a6a, 0x8a4a2a, 0x4a6a3a], hats: ['none', 'none', 'cap', 'straw'] },
    talk: ['The lake gives fish to anyone with patience. I have run out of patience twice this week.', 'Tobin has new axes in. Same as the old axes, but sharper.', 'Mind the dock at the end. One board is only pretending.'],
  },
  harlow: {
    look: { skins: [0xe8bc96, 0xd8a47c, 0xb88458], shirts: [0x8a7a3a, 0x7a5a2a, 0xb8a070, 0x6a3a2a], hats: ['straw', 'straw', 'cap', 'none'] },
    talk: ['The King rode through at harvest. Waved at my cow. The cow was not impressed.', 'Every loaf in the valley starts in a Harlow field.', 'If you see the miller, tell him the wheel is still stuck. He knows. Tell him anyway.', 'The Keep bell rings noon. Nobody agrees with it.'],
  },
  cragholt: {
    look: { skins: [0xc8946a, 0xb88458, 0xd8a47c], shirts: [0x4a4a4a, 0x5a4a3a, 0x3a3a44, 0x6a5a4a], hats: ['hood', 'none', 'band'], body: 'stocky' },
    talk: ['Thane Brunna can tell iron from tin by the smell. Claims she can, anyway. Nobody tests her.', 'Down here we measure distance in lamp oil.', 'The golems wake when the deep seams are cut. We cut them anyway. Rent is rent.', 'Cold up here. The Hold keeps the forge going all night and we huddle round the walls.'],
  },
  gullport: {
    look: { skins: [0xc8946a, 0xa87850, 0x8a5a3a, 0xe0b08a], shirts: [0x2a4a6a, 0xd8d0c0, 0x3a6a8a, 0x1a2a3a], hats: ['cap', 'band', 'none'] },
    talk: ['The Admiral counts every ship out and every ship back. Shouts at the ones that come back late.', 'Salt in the bread, salt in the beer, salt in the bed sheets.', 'Pirates took the fleet colours off the Gull Tower. Bold as gulls, those pirates.', 'Want work? Gut fish. Want better work? Learn to sail.'],
  },
  mirewatch: {
    look: { skins: [0xb8946a, 0x9a7a52, 0xa88a60], shirts: [0x3a4a2a, 0x4a5a3a, 0x5a4a2a, 0x2a3a2a], hats: ['straw', 'hood', 'none'] },
    talk: ['Mother Sedge hears everything said on the boardwalks. Say nice things.', 'We build on stilts because the fen moves. Slowly, but it moves.', 'Something rings a bell under the water some nights. Do not go looking.', 'Never step where the moss is brightest. That is where the fen is hungry.'],
  },
  dustwell: {
    look: { skins: [0xa87850, 0x8a5a3a, 0x6a4028, 0xc8946a], shirts: [0xd8c8a0, 0xb8a070, 0xc87a3a, 0xe8dcc0], hats: ['band', 'band', 'hood'] },
    talk: ['The Last Well is the only sweet water for three days in any direction. The Warden guards it like a hen.', 'Drink before you are thirsty. By then it is too late for advice.', 'The raiders come at dusk with the wind behind them.', 'Sunspire was built round the first spring. The spring is older than the palace, and grumpier.'],
  },
  rimehold: {
    look: { skins: [0xe4e4ea, 0xd8d8e0, 0xe0d0c8], shirts: [0x6a4a3a, 0x4a5a6a, 0x8a2a2a, 0x5a5a4a], hats: ['hood', 'hood', 'none'] },
    talk: ['Shut the door behind you. Every door, always. That is the first law of Rimehold.', 'Ylva keeps the fire, the fire keeps us.', 'Up the peak? Take two cloaks. Take three. Come back with one, that is normal.'],
  },
  canopy: {
    look: { skins: [0x3a9a8a, 0xd0783a, 0x8a5ac8, 0x5aa84a], shirts: [0xe8c040, 0xc8283a, 0x2a8a8a, 0xe8e0c0], hats: ['none', 'band'], tikka: true },
    talk: ['Big one! Do not step on anyone. We are easy to step on.', 'Everything in the jungle is either food, friend or teeth. Learn which quickly.', 'Kekko is the oldest Tikka. He says so every morning.'],
  },
  emberwatch: {
    look: { skins: [0xd8a47c, 0xb88458, 0x8a5a3a], shirts: [0x3a2a2a, 0x4a3a3a, 0x2a2a2a], hats: ['none', 'hood'] },
    talk: ['Keep your boots on. The ground is warm here for all the wrong reasons.', 'Commander says we hold the line. The line is mostly ash.', 'If you hear wings, get under something stone.'],
  },
};

// The town a building or person at (x, z) belongs to, if any.
export function townAt(x, z, within = 230) {
  let best = null, bd = within;
  for (const t of TOWNS) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } }
  return best;
}
export const styleAt = (x, z) => TOWN_STYLE[townAt(x, z)?.id] || TOWN_STYLE.brookhollow;
