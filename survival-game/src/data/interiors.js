import { pocketSpot, KEEPS, keepFront } from '../world/heightfield.js';
import { styleAt } from './towns.js';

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


// Who keeps court in each castle. rulers sit on the dais (one in the middle, or two side by side).
const COURTS = {
  harlow_keep: {
    guardWear: 'steel', guardName: 'Keep guard',
    guardTalk: ['Move along. Slowly is fine.', 'I have stood here since dawn. The floor has not tried anything.', 'No running in the hall. No fighting. No fun, generally.'],
    gateTalk: ['State your business. Or do not. I am paid the same.', 'The King sees visitors. The Queen sees through them.'],
    rulers: [
      { id: 'king_aldous', name: 'King Aldous', wear: 'robe:starweave', look: { body: 'man', style: 'parted', beard: 'beard', hair: 0xb8b0a0, skin: 0xe0b08a, shirt: 0x7a1e28, pants: 0x2a2030, hat: 'crown', hatColor: 0xe2b23c, outfit: 'peasant', tall: 1.04 }, talk: ['Hm? Oh. A subject. Splendid. Carry on being one.', 'We rule from the Mere to the Redrock. I am told it is mostly weather.'] },
      { id: 'queen_isaura', name: 'Queen Isaura', look: { body: 'woman', beard: false, style: 'buns', hair: 0x2a1a10, skin: 0xc8946a, shirt: 0x2a4a8a, pants: 0x2a2a30, hat: 'crown', hatColor: 0xd0d4dc, outfit: 'peasant' }, talk: ['You may speak. Briefly. The King has used up the long words for today.', 'The realm runs on grain, iron and people who do as they are asked.'] },
    ],
    court: [
      { at: [6.5, 1.5], stay: false, wander: 4, id: 'steward_pell', name: 'Steward Pell', look: { body: 'man', style: 'buzz', hair: 0x4a4038, shirt: 0x3a3a44, pants: 0x2a2a30, outfit: 'peasant', build: 0.92 }, talk: ['Petitions are heard on the first of the month. It is always the second.', 'Do not touch the banners. They are older than the plumbing, and cleaner.'] },
      { at: [-6.5, 2.5], stay: false, wander: 5, id: 'jester_wick', name: 'Wick the fool', look: { body: 'man', style: 'none', skin: 0xf0c8a8, shirt: 0xb8862a, pants: 0x6a3a8a, hat: 'pointed', hatColor: 0x8a2f2a, outfit: 'peasant', tall: 0.9 }, talk: ['Why did the King cross the hall? To get away from me.', 'I juggle. Mostly debts.', 'Careful, I bite. That is a lie. I nibble.'] },
    ],
  },
  stonecrown: {
    guardWear: 'iron', guardName: 'Hold warden',
    guardTalk: ['Wipe the soot off before you bow. The Thane notices.', 'Warm in here, yes. The forge is under the floor. Do not ask how we found that out.', 'I mined for twenty years. Then I stood here for twenty. Standing is quieter.'],
    gateTalk: ['Stonecrown Hold. Mind the step, it is older than your family.', 'The Thane hears anyone with honest dirt on their hands.'],
    rulers: [
      { id: 'thane_brunna', name: 'Thane Brunna Ironvein', wear: 'hide:studded', look: { body: 'woman', beard: false, build: 1.14, style: 'long', hair: 0x8a3a1a, skin: 0xd8a47c, shirt: 0x5a3a2a, pants: 0x3a3028, hat: 'crown', hatColor: 0x8a8e94, outfit: 'peasant', tall: 0.94 }, talk: ['Speak plain. I was a miner before I was a Thane, and I still am, mostly.', 'Every bar of iron in the realm passes through Cragholt, or ought to.', 'Harlow sends us bread and calls it a favour. We send them iron and call it a bargain.'] },
    ],
    court: [
      { at: [-6.5, 1.0], id: 'hask_smith', name: 'Hask, the Thane\'s smith', look: { body: 'stocky', style: 'buzz', beard: 'beard', hair: 0x3a2a1a, shirt: 0x4a3a2a, outfit: 'peasant' }, talk: ['The forge under this hall has not gone out in a hundred years. I am not going to be the one.', 'Bring me good ore and I will tell you so. Bring me bad ore and I will tell everyone.'] },
      { at: [6.0, 2.5], stay: false, wander: 4, id: 'grimble_lamp', name: 'Old Grimble, lamp keeper', look: { body: 'man', style: 'none', beard: 'beard', hair: 0xd8d0c0, shirt: 0x5a5a4a, hat: 'hood', hatColor: 0x4a4038, outfit: 'peasant', tall: 0.92 }, talk: ['Forty lamps in this hall. I light them, I trim them, I name them. That one is Gerald.', 'A miner without a lamp is just a man in the dark with opinions.'] },
      { at: [-3.5, 5.0], stay: false, wander: 3, id: 'tuck_runner', name: 'Tuck, the Hold\'s runner', look: { body: 'man', style: 'buzz', hair: 0x6a3a1a, shirt: 0x8a5a2a, outfit: 'peasant', tall: 0.8 }, talk: ['I carry messages up and down the mountain. My legs are mostly calf now.', 'The Thane once lifted a cart off a man. With one arm. I was there. Mostly.'] },
    ],
  },
  gull_tower: {
    guardWear: 'hide:leather', guardName: 'Tower marine',
    guardTalk: ['Aye. Stand easy. Stand anywhere, really, the floor is solid.', 'The Admiral was at sea thirty years. She still walks like the floor is moving.', 'If the bell rings twice, it is pirates. Once, it is lunch.'],
    gateTalk: ['The Gull Tower. Wipe your boots, the Admiral hates sand on the boards.', 'Come in if you must. Shut the door, there is a gale on.'],
    rulers: [
      { id: 'admiral_saffi', name: 'Admiral Saffi Tern', wear: 'hide:leather', look: { body: 'woman', beard: false, style: 'buns', hair: 0x1a1a1a, skin: 0xa87850, shirt: 0x1a2a4a, pants: 0x2a2a30, hat: 'cap', hatColor: 0x1a2a4a, outfit: 'ranger', tone: 2 }, talk: ['I rule the coast the way I ran a ship. Loudly, and with lists.', 'Gullport fishes, Gullport sails, and Gullport does not pay pirates. Ever.', 'You have the look of someone who gets seasick. Pity. The sea is where the money is.'] },
    ],
    court: [
      { at: [-6.0, 1.5], id: 'quartermaster_lobb', name: 'Quartermaster Lobb', look: { body: 'stocky', style: 'none', beard: 'beard', hair: 0x6a5a4a, shirt: 0x3a5a6a, hat: 'band', hatColor: 0x8a2a2a, outfit: 'peasant' }, talk: ['Rope, tar, biscuit, rum. In that order. The rum goes first anyway.', 'Every crate in Gullport is on my list. Some of them twice, by mistake.'] },
      { at: [5.5, 3.0], stay: false, wander: 5, id: 'pip_cabin', name: 'Pip, the cabin girl', look: { body: 'woman', beard: false, style: 'buzz', hair: 0xc08040, shirt: 0xd8d0c0, outfit: 'peasant', tall: 0.78 }, talk: ['I am going to be an admiral. I have already got the shouting down.', 'Have you seen a gull? Big one. He took my biscuit and I want words.'] },
      { at: [6.5, -2.0], id: 'navigator_ewan', name: 'Navigator Ewan', look: { body: 'man', style: 'long', hair: 0x8a6a3a, shirt: 0x2a4a6a, outfit: 'ranger', tone: 2 }, talk: ['I chart the islands south of here. They move. Not much, but I notice.', 'Thornwreck is where ships go when they are tired of being ships.'] },
    ],
  },
  reedhall: {
    guardWear: 'hide:bogscale', guardName: 'Fen watcher',
    guardTalk: ['Quiet in the hall. Mother Sedge is listening. She is always listening.', 'The floor creaks. It is meant to. It tells us who is coming.', 'Do not eat anything green you find on the deck. Do not eat anything you find on the deck.'],
    gateTalk: ['Reedhall. Up the ramp, mind the gaps, the fen below is hungry.', 'Mother Sedge heard you coming three boardwalks back.'],
    rulers: [
      { id: 'mother_sedge', name: 'Mother Sedge, the Reed Queen', wear: 'robe:mooncloth', look: { body: 'woman', beard: false, style: 'long', hair: 0xc8c8b8, skin: 0xb8946a, shirt: 0x3a5a2a, pants: 0x2a3a22, hat: 'crown', hatColor: 0x6a8a3a, outfit: 'peasant', tall: 0.9 }, talk: ['Sit. No, not there. That is where the frog sits.', 'The fen gives and the fen takes. Mostly boots. It takes a great many boots.', 'Harlow has a king. Gullport has an admiral. We have me, and I have more patience than either.'] },
    ],
    court: [
      { at: [-6.0, 1.0], id: 'bellwarden_ossian', name: 'Bellwarden Ossian', look: { body: 'man', style: 'long', beard: 'beard', hair: 0xb8b0a0, shirt: 0x4a4a3a, hat: 'hood', hatColor: 0x3a4a2a, outfit: 'peasant', tall: 0.96 }, talk: ['Reedhall had a bell once. Bronze, big as a cart. The fen took it.', 'Some nights you can still hear it ring, down under the water. I would like it back.'] },
      { at: [5.0, 3.5], stay: false, wander: 4, id: 'nim_frogs', name: 'Nim, keeper of frogs', look: { body: 'man', style: 'buzz', hair: 0x4a3a2a, shirt: 0x5a6a2a, hat: 'straw', outfit: 'peasant', tall: 0.84 }, talk: ['That one is Bartholomew. That one is also Bartholomew. It is easier.', 'Frogs tell you when the weather turns. Loudly. At night.'] },
      { at: [6.5, -1.0], id: 'weaver_isla', name: 'Isla the reed weaver', look: { body: 'woman', beard: false, style: 'buns', hair: 0x2a1a10, shirt: 0x8a7a48, outfit: 'peasant' }, talk: ['Every wall here was woven by hand. Mostly by my hands. They are tired.', 'Reeds bend in a storm. Stone does not. Guess which is still standing.'] },
    ],
  },
  sunspire: {
    guardWear: 'bronze', guardName: 'Sunspire guard',
    guardTalk: ['Cool in here, yes? Thick walls. The sun has to work for it.', 'Shoes off on the tiles. I am joking. Mostly.', 'The Warden counts every bucket drawn from the well. Every single one.'],
    gateTalk: ['Sunspire. Come in out of the heat before it cooks you.', 'Water is shared, not sold. That is the Warden\'s first law.'],
    rulers: [
      { id: 'warden_azhar', name: 'Well-Warden Azhar', wear: 'robe:linen', look: { body: 'man', style: 'none', beard: 'beard', hair: 0x1a1a1a, skin: 0x7a4a30, shirt: 0xe8dcc0, pants: 0xc8a878, hat: 'band', hatColor: 0xf4f0e8, outfit: 'peasant', tall: 1.02 }, talk: ['Welcome. Drink first, speak after. That is the custom, and it is a good one.', 'Kings own land. I keep water. Ask a man three days into the desert which he would rather have.', 'The raiders think the well is a treasure. It is. That is why it is guarded.'] },
      { id: 'lady_zaila', name: 'Lady Zaila', look: { body: 'woman', beard: false, style: 'long', hair: 0x1a1a1a, skin: 0x8a5a3a, shirt: 0x2a8a8a, pants: 0x3a3028, hat: 'band', hatColor: 0xc8a040, outfit: 'peasant' }, talk: ['My brother keeps the well. I keep my brother. It is the harder job.', 'Every caravan that comes through tells me a story. I keep the best ones and pass on the rest.'] },
    ],
    court: [
      { at: [-6.5, 1.5], id: 'cistern_omid', name: 'Omid, keeper of the cistern', look: { body: 'man', style: 'buzz', hair: 0x2a2a2a, skin: 0x8a5a3a, shirt: 0xb8a070, hat: 'band', hatColor: 0xd8c8a0, outfit: 'peasant' }, talk: ['Under this floor is the deepest water in the Badlands. Under that is more floor. I have checked.', 'Lower your voice near the cistern. Water carries everything.'] },
      { at: [5.5, 3.0], stay: false, wander: 5, id: 'rafa_tales', name: 'Rafa the storyteller', look: { body: 'man', style: 'long', beard: 'beard', hair: 0x6a6a6a, skin: 0xa87850, shirt: 0xc87a3a, outfit: 'peasant', tall: 0.9 }, talk: ['Have you heard of Sandmaw? The scorpion big as a house? I made that up. Then someone saw it.', 'A good story is like water. You only notice it when it is gone.'] },
    ],
  },
};

export function buildInteriors(BUILDINGS) {
  const rooms = [], npcs = [], used = [0, 0, 0, 0];
  // Inn-sized rooms spill into a fourth row once the first inn row is full.
  const take = (size) => pocketSpot(size, used[size]++) || (size === 1 ? pocketSpot(3, used[3]++) : null);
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
    const room = { id, name, kind: inn ? 'inn' : 'shop', theme: inn ? 'inn' : themeOf(b.shop), style: styleAt(b.x, b.z).room, ...spot, at: { x: b.x, z: b.z }, rot: b.rot || 0 };
    // Houses up on stilts: the way in is at the foot of the ramp up to the porch.
    const lift = { stilt: 1.7, canopy: 2.0 }[styleAt(b.x, b.z).house] || 0;
    if (lift) { room.outside = front(b, depth, 5.6); room.land = front(b, depth, 8.4); room.raised = { len: 5.6, h: lift + 3.4 }; }
    else { room.outside = front(b, depth, 0.35); room.land = front(b, depth, 3.2); }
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
  // The keeps: each has a great hall with its ruler and court. Harlow Keep also has the royal rooms and treasury above.
  const buildings = [];
  for (const k of KEEPS) {
    const b = { type: 'castle', x: k.x, z: k.z, rot: k.rot || 0, name: k.name, style: k.style };
    buildings.push(b);
    const turn = (lx, lz) => { const s = Math.sin(k.rot || 0), c = Math.cos(k.rot || 0); return { x: k.x + lx * c + lz * s, z: k.z - lx * s + lz * c }; };
    const hall = { id: k.id + '_hall', name: `${k.name}, great hall`, kind: 'hall', theme: 'hall', style: k.style, ...take(2), at: b, rot: k.rot || 0 };
    // the two steps up to the thrones (room coordinates; the room model builds the same boxes)
    hall.floors = [{ x: 0, z: -hall.d / 2 + 2.3, w: 10, d: 4.6, y: 0.22 }, { x: 0, z: -hall.d / 2 + 1.7, w: 7.6, d: 3.4, y: 0.46 }];
    const gate = { reed: 16.4, sand: 15.4 }[k.style] || 13.4;
    hall.outside = keepFront(k, gate); hall.land = keepFront(k, gate + 3.6);
    if (k.style === 'reed') hall.raised = { len: 8.4, h: 6 };   // the hall stands on stilts at the top of a long ramp
    hall.doors = [{ lx: 0, lz: hall.d / 2 - 0.3, to: hall.land, label: 'Go outside', say: 'The guards nod you out through the gate.' }];
    const C = COURTS[k.id]; hall.thrones = C.rulers.length;
    rooms.push(hall);
    const guard = { wear: C.guardWear, stay: true, look: { body: 'man', beard: false } };
    for (const [i, r] of C.rulers.entries()) person(hall, C.rulers.length > 1 ? (i ? 1.4 : -1.4) : 0, -hall.d / 2 + 2.6, r);
    for (const [lx, lz] of [[-3.2, hall.d / 2 - 2.4], [3.2, hall.d / 2 - 2.4], [-4.6, -hall.d / 2 + 3.4], [4.6, -hall.d / 2 + 3.4]]) person(hall, lx, lz, { ...guard, id: `${k.id}_guard_${npcs.length}`, name: C.guardName, talk: C.guardTalk });
    for (const c of C.court) person(hall, c.at[0], c.at[1], { ...c, at: undefined });
    for (const sx of [-1, 1]) npcs.push({ ...guard, id: `${k.id}_gate_${sx}`, name: 'Gate guard', ...turn(sx * 3.4, gate + 1.8), ry: k.rot || 0, talk: C.gateTalk });
    if (k.id !== 'harlow_keep') continue;
    const upper = { id: k.id + '_upper', name: `${k.name}, royal rooms`, kind: 'hall', theme: 'chambers', ...take(2), at: b };
    const top = { id: k.id + '_top', name: `${k.name}, treasury`, kind: 'hall', theme: 'treasury', ...take(1), at: b };
    hall.doors.push({ lx: -hall.w / 2 + 1.8, lz: -hall.d / 2 + 1.1, to: upper.id, label: 'Climb the stairs', say: 'You climb the worn stone stairs.', stairs: 1 });
    upper.doors = [{ lx: -upper.w / 2 + 1.8, lz: -upper.d / 2 + 1.1, to: hall.id, label: 'Go down the stairs', say: 'You go down to the great hall.', stairs: -1 }, { lx: upper.w / 2 - 1.8, lz: -upper.d / 2 + 1.1, to: top.id, label: 'Climb the tower stairs', say: 'Round and round and up. Your knees keep count.', stairs: 1 }];
    top.doors = [{ lx: top.w / 2 - 1.8, lz: -top.d / 2 + 1.1, to: upper.id, label: 'Go down the stairs', say: 'Down is quicker. It usually is.', stairs: -1 }];
    rooms.push(upper, top);
    person(upper, 4.2, -2.2, { stay: false, wander: 3.5, id: 'maid_orla', name: 'Chambermaid Brisa', look: { body: 'woman', beard: false, style: 'buns', shirt: 0xd8d0b8, pants: 0x3a3028, outfit: 'peasant' }, talk: ['Mind the rug, it has only just stopped being muddy.', 'The Queen reads all night. The King snores all night. The walls are thick, thank goodness.'] });
    person(upper, -5.5, 3.2, { id: 'scribe_tam', name: 'Tam the scribe', look: { body: 'man', style: 'long', hair: 0x8a6a3a, shirt: 0x4a4038, pants: 0x3a3028, outfit: 'peasant', build: 0.92 }, talk: ['Every road, bridge and hen in the realm is in these ledgers. The hens move about.', 'Ink is dearer than ale here. I checked.'] });
    person(top, -2.5, 1.5, { wear: 'steel', stay: true, id: 'vault_keeper', name: 'Vault keeper Dagny', look: { body: 'woman' }, talk: ['Look all you like. Counting is my job, and I have counted you.', 'One coin goes missing and I count everyone twice.'] });
  }
  return { rooms, npcs, buildings };
}
