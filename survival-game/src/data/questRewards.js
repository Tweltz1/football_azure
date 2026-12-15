// Extra quest rewards on top of each quest's own (in quests.js): an item for every
// quest, and for the bigger ones something you can only get this way. Quest XP is
// scaled by difficulty so late quests are a real boost on the slow leveling curve.
export const XP_SCALE = [4, 5, 6, 8, 10];

// unlock: what finishing the quest opens up. Types:
//   spell: a spell id (see QUEST_SPELLS)    smith: a metal you can then smelt and smith
//   shop: { id, items } extra stock          travel: a boat route (see TRAVEL)
//   chest: extra hearth chest room
export const EXTRA = {
  warren_pot: { unlock: { shop: { id: 'warren_wares', items: ['raw_meat', 'leather_boots'] }, text: 'Nettle now sells raw meat for cooking practice, and boots in tall sizes.' } },
  broken_oath: { items: { studded_body: 1, stew: 10 } },
  first_light: { items: { leather_gloves: 1, bread: 5 } },
  hesters_supper: {},
  lost_ring: { items: { jade_ring: 1 } },
  wrens_apprentice: { items: { bronze_helm: 1, bronze_shield: 1 } },
  boar_trouble: {},
  silent_bell: { items: { oak_staff: 1, sparks: 60 }, unlock: { spell: 'bell_toll', text: 'Maren teaches you Bell toll, a spell only quest finishers know.' } },
  seeds_for_harlow: { items: { leather_body: 1 } },
  stuck_mill: { unlock: { shop: { id: 'harlow_general', items: ['stew'] }, text: 'The Harlow market stall now sells hearty stew, made with the mill\'s flour.' } },
  scarecrow: { items: { studded_hood: 1 } },
  road_bandits: {},
  garrison_bread: { items: { stew: 10 } },
  leatherworks: { unlock: { shop: { id: 'harlow_arms', items: ['studded_body', 'studded_chaps', 'studded_gloves', 'studded_boots'] }, text: 'Harlow Arms now sells the full studded leather set.' } },
  harbor_letter: { items: { oak_bow: 1, iron_arrows: 100 }, unlock: { travel: 'gullport_boat', text: 'Harbormaster Vane will sail you between Gullport and Brookhollow.' } },
  keepers_light: { items: { willow_bow: 1 } },
  pirate_log: { items: { steel_sword: 1, steel_shield: 1 } },
  deep_water: { items: { cod: 20 }, unlock: { shop: { id: 'gull_fish', items: ['raw_eel'] }, text: 'Maeve now sells eels for cooking practice.' } },
  mountain_breath: { items: { mooncloth_hat: 1 } },
  troll_toll: {},
  iron_quota: { items: { duskite_bar: 5 }, unlock: { smith: 'duskite', text: 'Greta shows you how to smelt and work duskite.' } },
  heart_of_stone: { unlock: { spell: 'quake', text: 'Tamsin teaches you Quake, a spell only quest finishers know.' } },
  pale_flower: { items: { mooncloth_robe: 1 } },
  bog_keeps: { items: { bogscale_boots: 1 } },
  mire_witch: { items: { maple_staff: 1 }, unlock: { spell: 'mire_hex', text: 'You learn the witch\'s own spell, Mire hex.' } },
  venom_trade: { items: { duskite_sword: 1 } },
  old_kings: { items: { gold_bar: 10 }, unlock: { shop: { id: 'dust_trader', items: ['emberite_pickaxe', 'maple_bow'] }, text: 'The Dustwell trader now sells emberite pickaxes and maple bows.' } },
  sun_relic: {},
  hold_the_wall: { unlock: { smith: 'emberite', text: 'Commander Thane\'s smiths teach you to work emberite.' } },
  cartographer: { items: { starweave_hat: 1 }, unlock: { chest: 60, text: 'Every innkeeper adds room for 60 more things to your hearth chest.' } },
  star_fell: { unlock: { smith: 'starmetal', text: 'You can now smelt and work starmetal.' } },
  tyrant: { items: { ember_crown: 1 } },
};

export const QUEST_SPELLS = [
  { id: 'bell_toll', name: 'Bell toll', lvl: 10, cost: 1, max: 5, xp: 9, color: 0xd8c080, quest: 'silent_bell' },
  { id: 'quake', name: 'Quake', lvl: 45, cost: 3, max: 14, xp: 30, color: 0x8a6a4a, quest: 'heart_of_stone' },
  { id: 'mire_hex', name: 'Mire hex', lvl: 60, cost: 4, max: 17, xp: 40, color: 0x6aa04a, quest: 'mire_witch' },
];

// Metals you can only smelt and smith after a quest.
export const SMITH_QUEST = { duskite: 'iron_quota', emberite: 'hold_the_wall', starmetal: 'star_fell' };

// Boat routes opened by quests: which people sail where.
export const TRAVEL = {
  gullport_boat: { quest: 'harbor_letter', stops: [{ npc: 'harbormaster', to: 'Brookhollow', x: 290, z: 40 }, { npc: 'moll', to: 'Gullport', x: 255, z: 2425 }] },
  // Island boats: open to everyone, a fare each way.
  islands: { fare: 40, stops: [
    { npc: 'harbormaster', to: 'Gullrest Isle', x: 1150, z: 3104 }, { npc: 'harbormaster', to: 'Thornwreck', x: -750, z: 3130 }, { npc: 'harbormaster', to: 'Cinder Atoll', x: 320, z: 3534 },
    { npc: 'boat_gull', to: 'Gullport', x: 255, z: 2425 }, { npc: 'boat_gull', to: 'Thornwreck', x: -750, z: 3130 }, { npc: 'boat_gull', to: 'Cinder Atoll', x: 320, z: 3534 },
    { npc: 'boat_wreck', to: 'Gullport', x: 255, z: 2425 }, { npc: 'boat_wreck', to: 'Gullrest Isle', x: 1150, z: 3104 }, { npc: 'boat_wreck', to: 'Cinder Atoll', x: 320, z: 3534 },
    { npc: 'boat_cinder', to: 'Gullport', x: 255, z: 2425 }, { npc: 'boat_cinder', to: 'Gullrest Isle', x: 1150, z: 3104 }, { npc: 'boat_cinder', to: 'Thornwreck', x: -750, z: 3130 },
  ] },
};
