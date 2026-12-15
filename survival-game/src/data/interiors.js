import { pocketSpot, KEEPS } from '../world/heightfield.js';

// The insides of buildings. Every inn and shop has a room behind its door, and the keep has three floors.
// A room stands on its own floor far out at sea (see heightfield POCKET); doors carry you between the two.
//
// room: { id, name, kind, theme, x, z, w, d, doors: [{ lx, lz, to: { x, z } | room id, label, say }] }
// Room coordinates: lx runs across, lz from the back wall (-d/2) to the front wall (+d/2) where the way out is.

const PATRON_TALK = [
  'The stew is better than it smells. Low bar, mind.', 'I only came in for one. That was Tuesday.', 'If the fiddler starts up, run.',
  'They water the ale. I have watched them do it. I still drink it.', 'Sit anywhere. Not there, that one wobbles.', 'I walked here from the coast. My boots have filed a complaint.',
  'You have the look of someone about to do something brave and badly paid.', 'The hearth chest never loses a thing. I lost a sock in mine once. Found it in another town.',
];
const KEEPER_TALK = ['What will it be? We have ale, and we have the other ale.', 'Beds upstairs, when the stairs are mended.', 'Wipe your feet. I mopped. Last spring, but still.'];
const SHOP_TALK = {
  arms: ['Mind the points. The pointy end is the dear end.', 'Everything here has been tested. On what, I do not say.'],
  fish: ['Smell that? Money. Also fish.', 'A net is mostly holes, tied together. People pay for the holes.'],
  herbs: ['Do not lick anything. I say this from experience.', 'That one cures warts. That one causes them. The labels fell off.'],
  mining: ['Lamp oil, picks, and rope for when the lamp oil runs out.', 'A good pick outlives its owner. Often by not much.'],
  craft: ['Measure twice, cut once, swear three times.', 'Thread, cloth, needles. Thimbles for the sensible.'],
  general: ['If we have not got it, you do not need it.', 'Careful with the eggs. They know when you are in a hurry.'],
};
const themeOf = (shop = '') => (/arms|trader|smith/.test(shop) ? 'arms' : /fish|net|hook/.test(shop) ? 'fish' : /herb|root|reed/.test(shop) ? 'herbs' : /mining|pick|lamp/.test(shop) ? 'mining' : /craft|sail|tailor/.test(shop) ? 'craft' : 'general');
const FIRST = ['Ansel', 'Bette', 'Corwin', 'Dilly', 'Edda', 'Fitch', 'Greta', 'Hob', 'Ines', 'Jory', 'Kitt', 'Lowen', 'Mab', 'Ned', 'Oda', 'Perrin', 'Quill', 'Rosa', 'Sim', 'Tilde'];

// Where the inn's round tables stand (the room's model puts four stools round each).
export const INN_TABLES = [[2.2, -1.2], [6.2, 1.2], [-0.4, 2.4]];
const BROWSE_TALK = ['Just looking. I have been just looking since noon.', 'Do you think this comes in a larger size? Everything should.', 'I am not buying. I am building up to buying.'];

export function buildInteriors(BUILDINGS) {
  const rooms = [], npcs = [], used = [0, 0, 0];
  const take = (size) => pocketSpot(size, used[size]++);
  // Where a building's front door is, and a spot a few steps out from it.
  const front = (b, d, out) => { const s = Math.sin(b.rot || 0), c = Math.cos(b.rot || 0), lz = d / 2 + out; return { x: b.x + lz * s, z: b.z + lz * c }; };
  // serve: where a customer stands to talk to someone behind a counter (room coordinates)
  const person = (room, lx, lz, def) => npcs.push({ x: room.x + lx, z: room.z + lz, stay: true, inside: room.id, ...def, serve: def.serve && { x: room.x + def.serve[0], z: room.z + def.serve[1] } });
  let n = 0;
  for (const b of BUILDINGS) {
    if (b.type !== 'inn' && b.type !== 'shop') continue;
    const inn = b.type === 'inn', spot = take(inn ? 1 : 0); if (!spot) continue;
    const depth = inn ? (b.small ? 9 : 12) : 7;
    const id = `in_${rooms.length}`, name = b.name || (inn ? 'The inn' : 'The shop');
    const room = { id, name, kind: inn ? 'inn' : 'shop', theme: inn ? 'inn' : themeOf(b.shop), ...spot, at: { x: b.x, z: b.z }, rot: b.rot || 0 };
    room.outside = front(b, depth, 0.35); room.land = front(b, depth, 3.2);
    room.doors = [{ lx: 0, lz: spot.d / 2 - 0.3, to: room.land, label: 'Go outside', say: 'You step back out into the daylight.' }];
    rooms.push(room);
    if (inn) {
      person(room, -spot.w / 2 + 2.2, -1.5, { id: id + '_keep', name: `${FIRST[n++ % FIRST.length]} the barkeep`, talk: KEEPER_TALK, ry: Math.PI / 2, serve: [-spot.w / 2 + 4.5, -1.5], look: { outfit: 'peasant', shirt: 0xd8d0b8 } });
      // patrons: two at the tables on stools, one stretching their legs about the room
      const seat = (t, i) => { const [tx, tz] = INN_TABLES[t], a = i * 1.57 + 0.5, lx = tx + Math.cos(a) * 1.25, lz = tz + Math.sin(a) * 1.25; return [lx, lz, Math.atan2(tx - lx, tz - lz)]; };
      for (const [t, i] of [[0, 0], [1, 2], [0, 2]]) { const [lx, lz, ry] = seat(t, i); person(room, lx, lz, { id: `${id}_p${npcs.length}`, name: FIRST[n++ % FIRST.length], talk: PATRON_TALK, sit: true, ry }); }
      person(room, 3.6, 1.2, { id: `${id}_p${npcs.length}`, name: FIRST[n++ % FIRST.length], talk: PATRON_TALK, stay: false, wander: 4 });
    } else {
      person(room, 0, 1.2, { id: `${id}_c${npcs.length}`, name: `${FIRST[n++ % FIRST.length]}, browsing`, talk: BROWSE_TALK, stay: false, wander: 2.5 });
      person(room, 0.8, -spot.d / 2 + 2.3, { id: id + '_hand', name: `${FIRST[n++ % FIRST.length]}, shop hand`, ry: 0, serve: [0.8, -spot.d / 2 + 4.5], talk: SHOP_TALK[room.theme], shop: b.shop, look: { outfit: 'peasant' } });
    }
  }
  // The keep: a great hall with the thrones, the royal rooms above, and the treasury at the top of the tower.
  const buildings = [];
  for (const k of KEEPS) {
    const b = { type: 'castle', x: k.x, z: k.z, rot: 0, name: k.name };
    buildings.push(b);
    const hall = { id: k.id + '_hall', name: `${k.name}, great hall`, kind: 'hall', theme: 'hall', ...take(2), at: b };
    // the two steps up to the thrones (room coordinates; the room model builds the same boxes)
    hall.floors = [{ x: 0, z: -hall.d / 2 + 2.3, w: 10, d: 4.6, y: 0.22 }, { x: 0, z: -hall.d / 2 + 1.7, w: 7.6, d: 3.4, y: 0.46 }];
    const upper = { id: k.id + '_upper', name: `${k.name}, royal rooms`, kind: 'hall', theme: 'chambers', ...take(2), at: b };
    const top = { id: k.id + '_top', name: `${k.name}, treasury`, kind: 'hall', theme: 'treasury', ...take(1), at: b };
    hall.outside = { x: k.x, z: k.z + 13.4 }; hall.land = { x: k.x, z: k.z + 17 };
    hall.doors = [{ lx: 0, lz: hall.d / 2 - 0.3, to: hall.land, label: 'Go outside', say: 'The guards nod you out through the gate.' }, { lx: -hall.w / 2 + 1.8, lz: -hall.d / 2 + 1.1, to: upper.id, label: 'Climb the stairs', say: 'You climb the worn stone stairs.', stairs: 1 }];
    upper.doors = [{ lx: -upper.w / 2 + 1.8, lz: -upper.d / 2 + 1.1, to: hall.id, label: 'Go down the stairs', say: 'You go down to the great hall.', stairs: -1 }, { lx: upper.w / 2 - 1.8, lz: -upper.d / 2 + 1.1, to: top.id, label: 'Climb the tower stairs', say: 'Round and round and up. Your knees keep count.', stairs: 1 }];
    top.doors = [{ lx: top.w / 2 - 1.8, lz: -top.d / 2 + 1.1, to: upper.id, label: 'Go down the stairs', say: 'Down is quicker. It usually is.', stairs: -1 }];
    rooms.push(hall, upper, top);
    const guard = { wear: 'steel', stay: true, look: { body: 'man', beard: false } };
    person(hall, -1.4, -hall.d / 2 + 2.6, { id: 'king_aldous', name: 'King Aldous', wear: 'robe:starweave', look: { body: 'man', style: 'parted', beard: 'beard', hair: 0xb8b0a0, skin: 0xe0b08a, shirt: 0x7a1e28, pants: 0x2a2030, hat: 'crown', hatColor: 0xe2b23c, outfit: 'peasant', tall: 1.04 }, talk: ['Hm? Oh. A subject. Splendid. Carry on being one.', 'We rule from the Mere to the Redrock. I am told it is mostly weather.'] });
    person(hall, 1.4, -hall.d / 2 + 2.6, { id: 'queen_isaura', name: 'Queen Isaura', look: { body: 'woman', style: 'buns', hair: 0x2a1a10, skin: 0xc8946a, shirt: 0x2a4a8a, pants: 0x2a2a30, hat: 'crown', hatColor: 0xd0d4dc, outfit: 'peasant' }, talk: ['You may speak. Briefly. The King has used up the long words for today.', 'The realm runs on grain, iron and people who do as they are asked.'] });
    for (const [lx, lz] of [[-3.2, hall.d / 2 - 2.4], [3.2, hall.d / 2 - 2.4], [-4.6, -hall.d / 2 + 3.4], [4.6, -hall.d / 2 + 3.4]]) person(hall, lx, lz, { ...guard, id: `keep_guard_${npcs.length}`, name: 'Keep guard', talk: ['Move along. Slowly is fine.', 'I have stood here since dawn. The floor has not tried anything.', 'No running in the hall. No fighting. No fun, generally.'] });
    person(hall, 6.5, 1.5, { stay: false, wander: 4, id: 'steward_pell', name: 'Steward Pell', look: { body: 'man', style: 'buzz', hair: 0x4a4038, shirt: 0x3a3a44, pants: 0x2a2a30, outfit: 'peasant', build: 0.92 }, talk: ['Petitions are heard on the first of the month. It is always the second.', 'Do not touch the banners. They are older than the plumbing, and cleaner.'] });
    person(hall, -6.5, 2.5, { stay: false, wander: 5, id: 'jester_wick', name: 'Wick the fool', look: { body: 'man', style: 'none', skin: 0xf0c8a8, shirt: 0xb8862a, pants: 0x6a3a8a, hat: 'pointed', hatColor: 0x8a2f2a, outfit: 'peasant', tall: 0.9 }, talk: ['Why did the King cross the hall? To get away from me.', 'I juggle. Mostly debts.', 'Careful, I bite. That is a lie. I nibble.'] });
    person(upper, 4.2, -2.2, { stay: false, wander: 3.5, id: 'maid_orla', name: 'Chambermaid Brisa', look: { body: 'woman', style: 'buns', shirt: 0xd8d0b8, pants: 0x3a3028, outfit: 'peasant' }, talk: ['Mind the rug, it has only just stopped being muddy.', 'The Queen reads all night. The King snores all night. The walls are thick, thank goodness.'] });
    person(upper, -5.5, 3.2, { id: 'scribe_tam', name: 'Tam the scribe', look: { body: 'man', style: 'long', hair: 0x8a6a3a, shirt: 0x4a4038, pants: 0x3a3028, outfit: 'peasant', build: 0.92 }, talk: ['Every road, bridge and hen in the realm is in these ledgers. The hens move about.', 'Ink is dearer than ale here. I checked.'] });
    for (const sx of [-1, 1]) npcs.push({ ...guard, id: `gate_guard_${sx}`, name: 'Gate guard', x: k.x + sx * 3.4, z: k.z + 15.2, talk: ['State your business. Or do not. I am paid the same.', 'The King sees visitors. The Queen sees through them.'] });
    person(top, -2.5, 1.5, { ...guard, id: 'vault_keeper', name: 'Vault keeper Dagny', look: { body: 'woman' }, talk: ['Look all you like. Counting is my job, and I have counted you.', 'One coin goes missing and I count everyone twice.'] });
  }
  return { rooms, npcs, buildings };
}
