// Conversations. Each person has a greeting (one is picked), topics you can ask about,
// and optional lines once you've finished their quests. Quest pitches have extra
// "tell me more" lines in ABOUT so you know what you're signing up for.

export const PEOPLE = {
  nessa: {
    greet: ['Mind the gulls. They take anything shiny.', 'Back again? The kettle is always on.'],
    topics: [
      { q: 'What is there to do here?', a: ['Scrape salt from the pans, harpoon cod off the docks, and leave the seals alone.', 'Fenn at the dock will row you to the other islands for forty coins.'] },
      { q: 'Who lives on the other islands?', a: ['Pirates on Thornwreck. Marta left them, ask her about it.', 'Ottilie works glass on Cinder Atoll. The whole island is warm to touch.'] },
    ],
  },
  marta: {
    greet: ['Keep your voice down. Slate has ears on this beach.', 'Still breathing? Good.'],
    topics: [
      { q: 'Who is Captain Slate?', a: ['My old captain. He wrecked ships on purpose and sold what washed up.', 'His crew camps in the south. They hit hard, so bring food.'] },
      { q: 'What can I find here?', a: ['Crates wash up on the north beach. Search them for salvage a shop will pay for.', 'There is iron and coal in the rocks behind the old hall.'] },
    ],
  },
  ottilie: {
    greet: ['Careful where you step. Some rocks are hotter than they look.', 'Ah, the miner. Come in, mind the glass.'],
    topics: [
      { q: 'What is obsidian for?', a: ['Floats, lamps, lenses. And it sells well to any shop on the mainland.'] },
      { q: 'Is it safe up top?', a: ['The drakes nest near the crater. The spiky beetles bite. Otherwise it is lovely.'] },
    ],
  },
  ada: {
    greet: ['Morning. Or evening. Out here by the water I lose track.', 'Pull up a log. The fire is the best seat in the valley.', 'You again! Good. I was running out of people to talk to.'],
    topics: [
      { q: 'How do I get around?', a: ['Tap the ground and you walk there. Tap a tree, a rock or the water and you get to work.', 'Hold your finger down on anything for more choices, and drag to turn the view.'] },
      { q: 'How do I get stronger?', a: ['Do things. Every log you chop makes you a better woodcutter. Every fight makes you tougher.', 'Tap Skills to see what you can do next. Each skill lists what opens up as you level.'] },
      { q: 'What is this place?', a: ['Mirrormere. The lake is so still you can see the mountains twice.', 'Brookhollow is just east along the shore. A smithy, a store, and an inn with a hearth chest. Civilization, more or less.'] },
    ],
    after: { first_light: ['Still warm from that fire you helped with. Come sit any time.'] },
  },
  maren: {
    greet: ['Ah, the newcomer. Brookhollow notices new faces.', 'Sit, sit. My knees have opinions about standing.', 'The lake was calm this morning. That is either a good sign or nothing at all.'],
    topics: [
      { q: 'Tell me about Brookhollow.', a: ['Three hundred years by this lake. Fishers first, then smiths when Wren\'s great-grandmother found copper in the west hills.', 'We are small, but nobody here goes hungry. That is the whole of our pride.'] },
      { q: 'Where should I go next?', a: ['Harlow, east past the ridge, is where the valley\'s bread comes from. Busier than here.', 'North the land climbs into the Cragholt highlands. Miners, snow and trolls, in roughly that order.', 'South is the coast, and west is the fen. I would leave the fen for later.'] },
      { q: 'Any advice?', a: ['Leave what you cannot carry in a hearth chest. Eat before you are hungry. And never trust a toad.'] },
    ],
    after: { silent_bell: ['Every evening the bell rings now, and every evening I think of you. Not in a strange way.'] },
  },
  pell: {
    greet: ['Shh. You\'ll scare the perch. Oh, they\'re gone anyway.', 'Forty years on this dock and the fish still outsmart me.', 'Pull up a plank, friend.'],
    topics: [
      { q: 'Where are the best fish?', a: ['Minnows by the south shore, you only need a net.', 'Perch and trout want a rod and bait. Off this dock, or up by the waterfall.', 'Salmon run in the river to the north. Bring feathers, they are fussy eaters.'] },
      { q: 'Does weather matter?', a: ['Rain brings them up. Fog makes them lazy. That is my theory and I have never once checked it.'] },
    ],
    after: { lost_ring: ['Mara wears that ring every day now. Still doesn\'t know it went missing. Let\'s keep it that way.'] },
  },
  hester: {
    greet: ['Mind the pot! Everyone always walks into the pot.', 'You look thin. Everyone looks thin to me.', 'If it swims, I can cook it. If it walks, I can cook it faster.'],
    topics: [
      { q: 'How do I cook?', a: ['Use raw fish or meat on a fire or a range. My range here burns less than a campfire.', 'The better you get, the less you burn. I burned my first hundred, so don\'t feel bad.'] },
      { q: 'What heals the most?', a: ['Small fish for small cuts. Salmon and cod for real trouble. Berry pie for your feelings.'] },
    ],
    after: { hesters_supper: ['The guests ask for your minnows by name. Well. They ask for "the crunchy ones".'] },
  },
  tobin: {
    greet: ['Tools, food and odds and ends. Mostly ends.', 'Welcome in! Wipe your boots. Or don\'t, I gave up on the floor.'],
    topics: [{ q: 'What should I buy first?', a: ['A rod and some bait if you like fishing. A chisel if you\'ve found Glimmerstone. Bread for everyone.'] }],
  },
  bram: {
    greet: ['Hah. Another axe arm. Good.', 'These woods are older than the village, you know. Older than anything.'],
    topics: [
      { q: 'Which trees can I chop?', a: ['Pine for anyone with an axe. Oaks on the east ridge once you know what you\'re doing.', 'Willows grow down in the fen, and there are maples south by the coast road. Ironwood up north, if your arms can take it.'] },
      { q: 'Better axes?', a: ['Better axe, faster chop. Wren can make you one, or you can make your own once you can smith.'] },
    ],
    after: { boar_trouble: ['Not a single boar this week. My turnips thank you.'] },
  },
  wren: {
    greet: ['Hot work, honest work. What do you need?', 'Careful, that anvil bites.', 'Got ore? I can always use ore.'],
    topics: [
      { q: 'How does smithing work?', a: ['Smelt ore into bars at a furnace. Copper and tin make bronze. Iron alone makes iron, iron with coal makes steel.', 'Then bring bars and a hammer to an anvil. Better metal means better gear, but you\'ll need the level for it.'] },
      { q: 'What metals are there?', a: ['Bronze, iron, steel. Past that, duskite from the high mines, emberite from the ash country, and starmetal from the sky.', 'Each one needs more coal and a steadier hand.'] },
    ],
    after: { wrens_apprentice: ['My best apprentice yet. My only apprentice yet, but still.'] },
  },
  cyrus: {
    greet: ['Welcome to Harlow! Breadbasket of the valley. I had that painted on a sign.', 'A visitor! Do you vote here? No? Well, welcome anyway.'],
    topics: [
      { q: 'What is Harlow like?', a: ['Fields, a mill, a good inn and the best market this side of the mountains.', 'Things have been hard since bandits started hitting the roads. Captain Roe is doing what she can.'] },
    ],
  },
  nell: {
    greet: ['Mind the furrows. Took me all week.', 'Wheat, flax, more wheat. That\'s my life.', 'You any good with your hands?'],
    topics: [
      { q: 'What grows here?', a: ['Wheat for flour, flax for thread and cloth. Help yourself to a bit, the field can spare it.', 'Spin flax at a spinning wheel. Two make a bolt of cloth, if you want to sew robes.'] },
    ],
    after: { stuck_mill: ['Hear that? That\'s the mill turning. Best sound in the world.'], scarecrow: ['The crows have filed a complaint about your scarecrow. Very satisfying.'] },
  },
  dorran: {
    greet: ['Steel and leather, fairly priced. Fair-ish.', 'Looking to get hit less? Come in.'],
    topics: [
      { q: 'Which armour should I wear?', a: ['Metal sets for fighting up close. Leather and hide for archers, they move freely and add to your aim.', 'And robes if you cast spells. Everything needs a level to wear, so check your skills.'] },
      { q: 'Do sets matter?', a: ['A full matching set is worth more than its pieces. Trust me. Wear one and see.'] },
    ],
  },
  lise: {
    greet: ['Fresh bread, fresh rumors.', 'You\'re new. I know everyone, so you\'re new.'],
    topics: [
      { q: 'Any rumors?', a: ['They say a star came down in the ash country. They also say the mire witch sings at night.', 'And they say Mayor Cyrus dyes his beard. That one is true.'] },
    ],
  },
  captain_roe: {
    greet: ['State your business. Sorry. Habit.', 'Keep your eyes on the road and your hand near your sword.'],
    topics: [
      { q: 'What happened on the roads?', a: ['A gang of bandits set up north of town. They hit carts at dusk and vanish by morning.', 'I have six guards for forty miles of road. Do the sums.'] },
    ],
    after: { road_bandits: ['Carts are running again. You\'ve got a friend in the guard, for what that\'s worth.'] },
  },
  greta: {
    greet: ['Helmet on, or turn around.', 'You dig? Everybody digs up here.', 'Cold enough for you? It gets colder.'],
    topics: [
      { q: 'What can I mine here?', a: ['Iron and coal in the upper cuts. Silver and gold deeper down. Gem rocks if you get lucky.', 'Duskite sits in the highest seams. You\'ll know it, it looks like a bruise.'] },
      { q: 'What about the trolls?', a: ['They live in the lower quarry and they don\'t pay rent. Stay clear until you can take a hit.'] },
    ],
    after: { iron_quota: ['Quota met for the first time in a year. Drinks on me. Small ones.'] },
  },
  osk: { greet: ['Picks, lamps, bread. Everything a miner needs and nothing a miner wants.'] },
  ivo: {
    greet: ['*cough* Hello. *cough*', 'Don\'t mind me. *cough* It\'s the mine air.'],
    topics: [{ q: 'Are you all right?', a: ['Twenty years breathing dust. *cough* Sage Tamsin says the mountain herbs might help.'] }],
    after: { mountain_breath: ['Listen. No cough. I could sing! I won\'t. But I could.'] },
  },
  sage_tamsin: {
    greet: ['The stars fall where they please.', 'Sit quietly. The sky is talking.'],
    topics: [
      { q: 'What is magic?', a: ['Light that remembers being light. Glimmerstone holds it, and a chisel lets it out as sparks.', 'Hold a staff, carry sparks, and the light goes where you point it. Pick your spell from your Gear.'] },
      { q: 'What is the fallen star?', a: ['Something came down in the ash country a winter ago. Starmetal, they call what\'s left. Few can work it.'] },
    ],
  },
  harbormaster: {
    greet: ['Ships come and go. Mostly go.', 'Name, cargo, and how long you\'re staying. Joking. Mostly.'],
    topics: [{ q: 'Where do the ships go?', a: ['Up the coast and back. There\'s talk of islands past the fog, but nobody comes back to confirm it.'] }],
  },
  maeve: { greet: ['Nets, hooks, harpoons. Fish not included.'], topics: [{ q: 'What lives in the sea?', a: ['Cod close in. Marlin out past the rocks, if you can hold a harpoon steady.'] }] },
  jory: { greet: ['Need, thread or a mended sail? I do all three.'] },
  keeper_ash: {
    greet: ['The light has never gone out. Not once.', 'Mind the stairs. Two hundred of them. I counted twice.'],
    topics: [{ q: 'Is it lonely up here?', a: ['The gulls talk. Not well, but they talk.'] }],
  },
  fen: {
    greet: ['Keep to the boardwalks if you value your boots.', 'You\'re not from the fen. Nobody is from the fen. We just end up here.'],
    topics: [
      { q: 'What is dangerous here?', a: ['Lurkers in the deep pools. They look like logs until they don\'t.', 'And the witch. Don\'t go to the witch.'] },
      { q: 'Tell me about the witch.', a: ['She was a healer once, they say. Something in the water changed her. Now she keeps what the bog takes.'] },
    ],
    after: { mire_witch: ['The fog is lifting some mornings now. I\'d forgotten what the sky looked like.'] },
  },
  old_moss: { greet: ['Roots, reeds, remedies. And staffs, for the light-touched.'], topics: [{ q: 'Do you sell magic things?', a: ['Sparks and a few plain staffs. Mine Glimmerstone yourself, it\'s cheaper. There\'s a seam just north of here.'] }] },
  sela: {
    greet: ['The canyons hide old things.', 'Careful where you step. The ground here remembers kings.'],
    topics: [{ q: 'What old things?', a: ['Before the valley had villages, it had an empire. Its coins still turn up in the sand.', 'And somewhere out there is a relic the old kings worshipped. I mean to find it.'] }],
  },
  hakim: { greet: ['Steel for the road, food for the road, and good advice: avoid the road.'] },
  commander: {
    greet: ['Hold the wall. Always hold the wall.', 'If you\'re here to sightsee, the view is ash. If you\'re here to fight, welcome.'],
    topics: [
      { q: 'What are you holding back?', a: ['Ash hounds, cinder knights, and the thing that commands them. We call it the Tyrant.', 'It has not come to the wall itself. Yet.'] },
    ],
    after: { tyrant: ['They\'ll sing about you in Brookhollow. Badly, but they\'ll sing.'] },
  },
};

export const INNKEEPER = {
  greet: ['Warm yourself by the fire. Your chest is where you left it.', 'Room, stew, or your chest? Most folk only want the chest.', 'Every hearth chest in the land opens onto the same store. Nobody knows why. We just keep the fires lit.'],
  topics: [
    { q: 'How do the hearth chests work?', a: ['Put something in a chest at any inn, and it waits for you in the chest at every other inn.', 'The old innkeepers swore an oath to the first hearth. Keep the fire burning, and the chests stay one.'] },
    { q: 'Can my chest hold more?', a: ['A new chest starts with room for forty different things. Stack as many of each as you like.', 'Bring coin and I will fit you a bigger one. Every innkeeper will honour it.'] },
  ],
  upgraded: ['There. Room for {n} different things now. Mind the hinges.', 'Done. {n} kinds of things, and the fire keeps them all.'],
};

// Extra detail when a quest is offered, so you can ask before you accept.
export const ABOUT = {
  salt_feathers: ['I came out here to mind the lighthouse. Now I mind the gulls too.', 'The salt pans are by my hut. Cod you harpoon off the docks, then cook them anywhere with a fire.'],
  captains_compass: ['Slate ran the Thornwreck crew for twenty years. He sank more ships than storms did.', 'He holds the south end of the island with his last few men. He will not hand that compass over kindly.'],
  glass_from_fire: ['I make the floats and lamps every harbor on the coast uses. The best glass comes from this rock.', 'Obsidian sits in black seams on the slopes. You need a good pickaxe and a steady hand.'],
  first_light: ['The nights get cold by the water, and my woodpile is gone.', 'Three pine logs. Any axe will do, and you\'ve got one.'],
  hesters_supper: ['A boatload of travellers turned up and I\'ve nothing to feed them.', 'Minnows are easy. Net them on the south shore, cook them on a fire, bring me five good ones.'],
  lost_ring: ['Forty years married and I lose the ring the week before our anniversary.', 'Toads on the west shore. One of them has it. Don\'t ask me how I know.'],
  wrens_apprentice: ['I need hands at the forge, and you look like you have two.', 'I\'ll teach you to mine, smelt and smith. You\'ll leave with a dagger and a trade.'],
  boar_trouble: ['The boars are tearing up the woods and my vegetable patch.', 'Five of them should get the message. They\'re tougher than hares, so bring food.'],
  silent_bell: ['The chapel bell has been silent since its clapper went missing.', 'It\'s been a long time. The village feels it, even if no one says so.'],
  seeds_for_harlow: ['Harlow lost half its seed to blight this spring. We have a little to spare.', 'Carry this bag east to Farmer Nell by the mill. Mind the road.'],
  stuck_mill: ['The mill wheel cracked a cog and the whole thing seized.', 'Wren in Brookhollow can cast a new one from two iron bars. Smelt them yourself or buy them, I don\'t mind which.'],
  scarecrow: ['The crows have learned my old scarecrow is just a hat on a stick.', 'Flax for the stuffing and bread to bribe the stitcher. That\'s me. I\'m the stitcher.'],
  road_bandits: ['Six carts robbed in a month. Wheat, tools, a wedding cake. Who steals a cake?', 'They camp along the east road. Thin them out and the rest will scatter. They hit hard, so wear armour.'],
  garrison_bread: ['The guards at the east post live on bread and complaints.', 'Ten loaves. Bake them at a range with flour and a jug of water, or buy them if your hands are clumsy.'],
  leatherworks: ['My leather man ran off to the coast to become a poet.', 'Tan two hides at the rack and stitch a pair of gloves. Show me clean work and I\'ll pay you like a professional.'],
  harbor_letter: ['Gullport\'s harbormaster has been ignoring my letters. Maybe he\'ll read one handed to him.', 'It\'s a long walk south. The coast is worth seeing anyway.'],
  keepers_light: ['The lamp oil ran out and the fire is all that\'s left. Willow burns slow and bright.', 'Ten willow logs. The willows grow in the fen, so it\'s a trek.'],
  pirate_log: ['Pirates have been landing on the east beach. Bold ones.', 'Their captain keeps a logbook of every ship they\'ve hit. Get it and I can warn the others.'],
  deep_water: ['Cod run thick past the breakwater this time of year and I\'ve no one to fish them.', 'Five raw cod. You\'ll want a harpoon and a strong arm.'],
  mountain_breath: ['Twenty years of dust in my chest. *cough* Sage Tamsin knows medicine.', 'Ask her. She\'s up by the old tower. *cough* Please.'],
  troll_toll: ['A troll tooth is proof of a cleared tunnel. The miners won\'t go back in without it.', 'Trolls hit like falling rock. Bring good food and better armour.'],
  iron_quota: ['The valley needs iron and my crew needs a rest.', 'Twenty iron ore and ten coal. It\'s a lot of swinging. You\'ll be a better miner for it.'],
  heart_of_stone: ['Golems are stone given a single thought. The thought lives in a core.', 'Bring me one and I can learn what moved them. They are slow, but they do not tire.'],
  pale_flower: ['Bog lilies only open in the fog. They make the best remedies I know.', 'Five of them. Pick them in the shallow pools and keep your feet dry if you can.'],
  bog_keeps: ['My mother\'s locket went into the bog when the old causeway sank.', 'Lurkers nest along it now. Clear a few and search the stones west of town.'],
  mire_witch: ['The witch\'s fog is spreading. Last week it reached the boardwalks.', 'She lives in the deep bog, north west. She is far stronger than anything you\'ve faced. Be ready, or be somewhere else.'],
  venom_trade: ['Scorpion venom, carefully milked, is worth more than gold to the right buyer.', 'Three vials, one at a time. Scorpions don\'t like being milked, so expect a fight each time.'],
  old_kings: ['The old empire minted coins with a sun on one side. Collectors pay a fortune.', 'Dune raiders loot the ruins and carry them around. Relieve them of five.'],
  sun_relic: ['The Sun Kings had a temple east of here, half buried in sand.', 'Their relic is still inside, I am sure of it. Bring it to me and you\'ll be part of history.'],
  hold_the_wall: ['Ash hounds hunt in packs and test the wall every night.', 'Ten of them. That buys us a few quiet nights to repair the gate.'],
  cartographer: ['Someone mapped the whole Reach once. The map was torn and scattered.', 'If you find the scraps, Sage Tamsin can piece them together.'],
  star_fell: ['A star fell in the Reach and burned a crater into the ash.', 'Find the crater, bring me a shard, and three bars of starmetal to prove you can work it.'],
  tyrant: ['The Tyrant sits on a throne of slag in the far south west. Every hound and knight answers to him.', 'This is the hardest fight in the valley. Go with the best gear you can make, and food for a long battle.'],
};

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

