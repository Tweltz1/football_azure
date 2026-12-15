import { EXTRA, XP_SCALE } from './questRewards.js';
import { GNARL_QUEST } from './gnarlstead.js';
import { FRONTIER_QUESTS } from './frontier.js';
// The quests. Each step is one of:
//  talk:  { npc, say }                         talk to npc to continue
//  bring: { npc, need: {item: n}, say, keep? } have the items when you talk (taken unless keep)
//  kill:  { kill: monster, n }                 defeat n after this step starts
//  drop:  { drop: monster, item, chance }      that creature can now drop the quest item; continues once you hold it
//  reach: { reach: {x, z, r}, say }            go to a place
// Any step may also have give: {item: n} (handed to you when the step completes) and hint (shown in the journal).
export const DIFF = ['Easy', 'Medium', 'Hard', 'Very hard', 'Legendary'];

export const QUESTS = [
  { id: 'tall_one', name: 'The Tall One', diff: 1, start: 'hobb', region: 'Cragholt Highlands',
    steps: [
      { npc: 'hobb', say: ['Three nights running, my drying rack is empty by morning. Fish gone, every one.', 'No bear did it. The prints are a yard long, with toes. They lead off north-east from my fire.', 'Follow them, will you? I am too old to go looking for whatever makes a track like that.'], hint: 'Talk to Old Hobb at his camp in the pines east of Cragholt.' },
      { reach: { x: 700, z: -1780, r: 14 }, say: ['The prints are deep here, and far apart. Whatever made them is very tall and in no hurry.'], hint: 'Follow the giant footprints north-east from Hobb\'s fire.' },
      { reach: { x: 860, z: -1900, r: 14 }, say: ['Fish bones, picked clean and stacked in a neat little pile. The trail turns towards the tall pines.'], hint: 'Keep following the footprints through the pines.' },
      { npc: 'bigfoot', need: { perch: 3, berries: 5 }, say: ['He takes the food in one huge hand, sniffs it, and eats the lot.', 'Then he presses a tuft of his own fur into your palm, pats your head once, and sits back down among the pines.'], give: { fur_tuft: 1 }, hint: 'The trail ends in the tall pines to the north-east. Whatever left it likes fish: take 3 cooked perch and 5 redberries with you.' },
      { npc: 'hobb', say: ['Fur? Brown fur, long as my hand. Ha! I knew it. I knew it!', 'Leave him be. I will hang a fish out for him now and then. Seems only neighbourly.'], hint: 'Take the tuft of fur back to Old Hobb.' },
    ], reward: { xp: { cooking: 1200, woodcutting: 1200, fishing: 800 }, coins: 600 } },
  { id: 'warren_pot', name: 'A Pot for the Warren', diff: 0, start: 'pib', region: 'Mirrormere',
    steps: [
      { npc: 'pib', say: ['You! Tall one! Can you carry things? The pot is nearly empty and the whole warren eats at sundown.', 'Three cuts of raw meat and six redberries. Boars root about in the woods outside the fence, and the berry bushes are just east of it.', 'Do not cook the meat first. Cooking is my job. I have a hat for it.'], hint: 'Talk to Pib at the stew pot in Thistlewick Warren, north-east of Brookhollow.' },
      { npc: 'pib', need: { raw_meat: 3, berries: 6 }, say: ['In it goes. Stir, stir, stir. Smell that? No, lower, you are too tall to smell it.', 'Take a few bowls for the road. Nettle will sell you more now that there is something to sell.'], give: { stew: 3 }, hint: 'Bring Pib 3 raw meat and 6 redberries. Boars live in the woods around the warren, and berry bushes grow just east of its fence.' },
    ], reward: { xp: { cooking: 300, attack: 150 }, coins: 120 } },
  { id: 'broken_oath', name: 'The Broken Oath', diff: 2, start: 'mossgrub', region: 'Mirrormere',
    req: { quests: ['warren_pot'] },
    steps: [
      { npc: 'mossgrub', say: ['Every Brambling swears the same oath at the pot: take nothing you did not grow, dig or trade for.', 'Snagtooth broke it. He took our rowdiest young ones to a camp in the hills east of here and taught them to rob the road.', 'It shames the warren. Scatter his raiders, and then make him remember what he swore.', 'Mind me, tall one: they fight in packs and Snagtooth hits hard. Go when you can hold your own, around combat level 15, with good armour and a pack full of food.'], hint: 'Talk to Elder Mossgrub in Thistlewick Warren.' },
      { kill: 'brambling_raider', n: 4, hint: 'Defeat 4 Brambling raiders at the camp in the hills east of the warren. A hard fight: best around combat level 15, with food.' },
      { kill: 'snagtooth', n: 1, hint: 'Defeat Chief Snagtooth at the raider camp east of the warren.' },
      { npc: 'mossgrub', say: ['He yielded? Good. The young ones will drift home once they are hungry. They always do.', 'You stood up for Thistlewick, tall one. Take this, and know there is a bowl here for you as long as the pot is warm.'], hint: 'Tell Elder Mossgrub that Snagtooth is beaten.' },
    ], reward: { xp: { attack: 900, strength: 900, defence: 700 }, coins: 900 } },
  { id: 'first_light', name: 'First Light', diff: 0, start: 'ada', region: 'Mirrormere',
    steps: [
      { npc: 'ada', say: ['You look like you could use a fire. Everyone could.', 'Chop me three pine logs. The pines by the shore will do.'], hint: 'Talk to Ada at the south shore camp.' },
      { npc: 'ada', need: { pine_logs: 3 }, say: ['That will keep us warm tonight. Keep the axe, you earned it.'], hint: 'Bring Ada 3 pine logs.' },
    ], reward: { xp: { woodcutting: 150, firemaking: 100 }, coins: 50 } },
  { id: 'hesters_supper', name: "Hester's Supper", diff: 0, start: 'hester', region: 'Mirrormere',
    steps: [
      { npc: 'hester', say: ['The inn is full and my pot is empty.', 'Net me some minnows, cook five, and bring them here.'], hint: 'Talk to Hester at the Still Water Inn.' },
      { npc: 'hester', need: { minnow: 5 }, say: ['Perfect, not a single one burnt. Well, maybe one.'], hint: 'Bring Hester 5 cooked minnows.' },
    ], reward: { xp: { cooking: 300, fishing: 150 }, items: { rod: 1, bait: 30 } } },
  { id: 'lost_ring', name: 'The Lost Ring', diff: 0, start: 'pell', region: 'Mirrormere',
    steps: [
      { npc: 'pell', say: ['My wife\'s ring slipped off my finger on the west shore.', 'A toad hopped off with it, I swear it did. Find that toad.'], hint: 'Talk to Old Pell on the village dock.' },
      { drop: 'toad', item: 'lost_ring', chance: 0.4, hint: 'Defeat marsh toads on the west shore until one gives back the ring.' },
      { npc: 'pell', need: { lost_ring: 1 }, say: ['That is it! Mara will never know. Thank you, friend.'], hint: 'Return the ring to Old Pell.' },
    ], reward: { xp: { attack: 200, fishing: 100 }, coins: 120 } },
  { id: 'wrens_apprentice', name: "Wren's Apprentice", diff: 0, start: 'wren', region: 'Mirrormere',
    steps: [
      { npc: 'wren', say: ['Want to learn the anvil? Mine two copper and two tin from the rocks west of the lake.'], give: { bronze_pickaxe: 1 }, hint: 'Talk to Wren at the Brookhollow smithy.' },
      { npc: 'wren', need: { copper_ore: 2, tin_ore: 2 }, keep: true, say: ['Good ore. Now smelt two bronze bars at my furnace, then make a dagger on the anvil.'], give: { hammer: 1 }, hint: 'Bring Wren 2 copper ore and 2 tin ore.' },
      { npc: 'wren', need: { bronze_dagger: 1 }, keep: true, say: ['Not bad for a first try. Keep it.'], hint: 'Smith a bronze dagger and show it to Wren.' },
    ], reward: { xp: { mining: 250, smithing: 300 }, coins: 80 } },
  { id: 'boar_trouble', name: 'Boar Trouble', diff: 0, start: 'bram', region: 'Mirrormere',
    steps: [
      { npc: 'bram', say: ['Boars keep tearing up the east woods. Drive off five of them.'], hint: 'Talk to Bram north of Brookhollow.' },
      { kill: 'boar', n: 5, hint: 'Defeat 5 wild boars in the east woods.' },
      { npc: 'bram', say: ['Quiet at last. Take this, I made it for a lad who never came back for it.'], hint: 'Tell Bram the woods are clear.' },
    ], reward: { xp: { attack: 300, strength: 300 }, items: { iron_axe: 1 } } },
  { id: 'silent_bell', name: 'The Silent Bell', diff: 1, start: 'maren', region: 'Mirrormere',
    req: { quests: ['first_light'] },
    steps: [
      { npc: 'maren', say: ['Our chapel bell has been silent since the storm.', 'The clapper was carried off by the floodwater. Look below the falls.'], hint: 'Talk to Elder Maren in Brookhollow.' },
      { reach: { x: -20, z: -175, r: 30 }, say: ['Half buried in the gravel below the falls, you find the bell clapper.'], give: { chapel_bell: 1 }, hint: 'Search the pool below the waterfall.' },
      { npc: 'maren', need: { chapel_bell: 1 }, say: ['Listen to that. Brookhollow can hear itself again.'], hint: 'Bring the clapper to Elder Maren.' },
    ], reward: { xp: { defence: 400, hitpoints: 200 }, coins: 250 } },
  { id: 'seeds_for_harlow', name: 'Seeds for Harlow', diff: 0, start: 'maren', region: 'Harlow Fields',
    req: { quests: ['silent_bell'] },
    steps: [
      { npc: 'maren', say: ['Harlow lost its seed to the frost. Take our spare bag to Farmer Nell.', 'Follow the east road out of the valley.'], give: { seed_bag: 1 }, hint: 'Talk to Elder Maren.' },
      { npc: 'nell', need: { seed_bag: 1 }, say: ['Brookhollow seed! Tell Maren the first loaf is hers.'], hint: 'Bring the seeds to Farmer Nell by the Harlow mill.' },
    ], reward: { xp: { crafting: 300 }, coins: 300 } },
  { id: 'stuck_mill', name: 'The Stuck Mill', diff: 1, start: 'nell', region: 'Harlow Fields',
    req: { quests: ['seeds_for_harlow'], skills: { smithing: 15 } },
    steps: [
      { npc: 'nell', say: ['The mill cog cracked. Wren in Brookhollow made the last one.'], hint: 'Talk to Farmer Nell.' },
      { npc: 'wren', need: { iron_bar: 2 }, say: ['A brass cog? I can cast one if you bring the iron for the frame.'], give: { cog: 1 }, hint: 'Bring Wren 2 iron bars.' },
      { npc: 'nell', need: { cog: 1 }, say: ['She turns! You will never pay for flour in Harlow again. Well, almost never.'], hint: 'Bring the cog to Farmer Nell.' },
    ], reward: { xp: { smithing: 1200, crafting: 400 }, items: { flour: 10 } } },
  { id: 'scarecrow', name: 'Scarecrow Season', diff: 0, start: 'nell', region: 'Harlow Fields',
    steps: [
      { npc: 'nell', say: ['Crows ate half my wheat. Bring me five flax for stuffing and two loaves for bait.'], hint: 'Talk to Farmer Nell.' },
      { npc: 'nell', need: { flax: 5, bread: 2 }, say: ['He will scare them silly. Here, have this old hat. It never suited him.'], give: { scarecrow_hat: 1 }, hint: 'Bring Nell 5 flax and 2 bread.' },
    ], reward: { xp: { crafting: 250 }, coins: 150 } },
  { id: 'road_bandits', name: 'Bandits on the Road', diff: 1, start: 'captain_roe', region: 'Harlow Fields',
    req: { skills: { attack: 15 } },
    steps: [
      { npc: 'captain_roe', say: ['Bandits stop every cart between here and Brookhollow.', 'Thin them out. Six should send a message.'], hint: 'Talk to Captain Roe in Harlow.' },
      { kill: 'bandit', n: 6, hint: 'Defeat 6 road bandits along the east road.' },
      { npc: 'captain_roe', say: ['The carts are moving again. The town owes you.'], hint: 'Report to Captain Roe.' },
    ], reward: { xp: { attack: 1500, strength: 1500, defence: 1000 }, items: { iron_body: 1 }, coins: 400 } },
  { id: 'garrison_bread', name: 'Bread for the Garrison', diff: 0, start: 'lise', region: 'Harlow Fields',
    steps: [
      { npc: 'lise', say: ['The guards eat more than the horses. Ten loaves, please, and quickly.', 'You can bake bread at a range with flour and a jug of water.'], hint: 'Talk to Lise at the market stall.' },
      { npc: 'lise', need: { bread: 10 }, say: ['Warm and soft. You have a baker\'s hands.'], hint: 'Bring Lise 10 bread.' },
    ], reward: { xp: { cooking: 900 }, coins: 300 } },
  { id: 'leatherworks', name: 'Leatherworks', diff: 1, start: 'dorran', region: 'Harlow Fields',
    steps: [
      { npc: 'dorran', say: ['My leatherworker quit. Show me you can do the job.', 'Tan three hides at the rack by the market and sew a pair of gloves.'], hint: 'Talk to Dorran at Harlow Arms.' },
      { npc: 'dorran', need: { leather: 2, leather_gloves: 1 }, say: ['Clean stitching. You are hired. Well, paid, anyway.'], hint: 'Bring Dorran 2 leather and leather gloves.' },
    ], reward: { xp: { crafting: 1100 }, coins: 500, items: { leather_boots: 1 } } },
  { id: 'harbor_letter', name: 'A Letter to the Harbor', diff: 1, start: 'captain_roe', region: 'Saltreach Coast',
    req: { quests: ['road_bandits'] },
    steps: [
      { npc: 'captain_roe', say: ['Carry this to Harbormaster Vane in Gullport. Do not open it.'], give: { letter: 1 }, hint: 'Talk to Captain Roe.' },
      { npc: 'harbormaster', need: { letter: 1 }, say: ['Roe wants ships for the garrison? He will have them.'], hint: 'Take the letter south to Gullport.' },
    ], reward: { xp: { hitpoints: 800 }, coins: 600 } },
  { id: 'keepers_light', name: "The Keeper's Light", diff: 1, start: 'keeper_ash', region: 'Saltreach Coast',
    req: { skills: { woodcutting: 30 } },
    steps: [
      { npc: 'keeper_ash', say: ['A storm is coming and my woodpile is wet. Ten willow logs will see me through.'], hint: 'Talk to Keeper Lund at the lighthouse.' },
      { npc: 'keeper_ash', need: { willow_logs: 10 }, say: ['The light will burn all night. Ships will see home.'], hint: 'Bring Keeper Lund 10 willow logs.' },
    ], reward: { xp: { woodcutting: 3000, firemaking: 3000 }, coins: 500 } },
  { id: 'pirate_log', name: "The Pirate's Logbook", diff: 2, start: 'harbormaster', region: 'Saltreach Coast',
    req: { quests: ['harbor_letter'], skills: { attack: 30 } },
    steps: [
      { npc: 'harbormaster', say: ['Pirates camp on the east beach. Their captain keeps a logbook of every raid.', 'Get it, and we can finally stop them.'], hint: 'Talk to the Harbormaster.' },
      { drop: 'pirate', item: 'captain_log', chance: 0.25, hint: 'Defeat pirates on the east beach until you find the logbook.' },
      { npc: 'harbormaster', need: { captain_log: 1 }, say: ['A map scrap was pressed between the pages. Old work. Keep it, it means more to you than me.'], give: { map_piece_3: 1 }, hint: 'Bring the logbook to the Harbormaster.' },
    ], reward: { xp: { attack: 4000, strength: 4000 }, coins: 1500 } },
  { id: 'deep_water', name: 'Deep Water', diff: 1, start: 'maeve', region: 'Saltreach Coast',
    req: { skills: { fishing: 40 } },
    steps: [
      { npc: 'maeve', say: ['A trader wants five cod by the next tide. My back says no.'], hint: 'Talk to Maeve at Nets and Hooks.' },
      { npc: 'maeve', need: { raw_cod: 5 }, say: ['Fat ones too. Here is your cut, and a better harpoon.'], hint: 'Bring Maeve 5 raw cod.' },
    ], reward: { xp: { fishing: 5000 }, coins: 800 } },
  { id: 'mountain_breath', name: 'Breath of the Mountain', diff: 1, start: 'ivo', region: 'Cragholt Highlands',
    steps: [
      { npc: 'ivo', say: ['*cough* Sage Tamsin knows a cure ... she needs mountain herbs ... *cough*'], hint: 'Talk to Ivo in Cragholt.' },
      { npc: 'sage_tamsin', say: ['Ivo again? Bring me three bunches of mountain herbs from the eastern slope.'], hint: 'Talk to Sage Tamsin by the tower.' },
      { npc: 'sage_tamsin', need: { herbs: 3 }, say: ['Steep, stir, strain. Take this to him while it is warm.'], give: { medicine: 1 }, hint: 'Bring Tamsin 3 mountain herbs.' },
      { npc: 'ivo', need: { medicine: 1 }, say: ['I can breathe! I can breathe and I can talk without coughing.'], hint: 'Give Ivo the medicine.' },
    ], reward: { xp: { hitpoints: 2000, crafting: 1500 }, coins: 700 } },
  { id: 'troll_toll', name: 'Troll Toll', diff: 2, start: 'greta', region: 'Cragholt Highlands',
    req: { skills: { attack: 35, defence: 30 } },
    steps: [
      { npc: 'greta', say: ['A cave troll is charging my miners a toll. In teeth. Theirs.', 'Bring me one of his.'], hint: 'Talk to Foreman Greta.' },
      { drop: 'troll', item: 'troll_tooth', chance: 0.3, hint: 'Defeat cave trolls in the quarry until you pull a tooth.' },
      { npc: 'greta', need: { troll_tooth: 1 }, say: ['Hah! That will go over the door. The quarry is yours to mine.'], hint: 'Bring the tooth to Greta.' },
    ], reward: { xp: { attack: 6000, strength: 6000, defence: 4000 }, items: { steel_pickaxe: 1 } } },
  { id: 'iron_quota', name: 'The Iron Quota', diff: 2, start: 'greta', region: 'Cragholt Highlands',
    req: { quests: ['troll_toll'], skills: { mining: 30 } },
    steps: [
      { npc: 'greta', say: ['The forge in Harlow wants twenty iron ore and ten coal. We are short handed.'], hint: 'Talk to Greta.' },
      { npc: 'greta', need: { iron_ore: 20, coal_ore: 10 }, say: ['That is a full cart. You mine like a Cragholter.'], hint: 'Bring Greta 20 iron ore and 10 coal.' },
    ], reward: { xp: { mining: 12000, smithing: 4000 }, coins: 2500 } },
  { id: 'heart_of_stone', name: 'Heart of Stone', diff: 2, start: 'sage_tamsin', region: 'Cragholt Highlands',
    req: { quests: ['mountain_breath'], skills: { attack: 40, strength: 40 } },
    steps: [
      { npc: 'sage_tamsin', say: ['Stone golems carry a warm core where a heart should be.', 'I need one to study what wakes them.'], hint: 'Talk to Sage Tamsin.' },
      { drop: 'golem', item: 'golem_core', chance: 0.25, hint: 'Defeat stone golems east of Cragholt for a golem core.' },
      { npc: 'sage_tamsin', need: { golem_core: 1 }, say: ['Starlight. It is starlight, trapped in stone. Something fell here long ago.'], hint: 'Bring Tamsin the core.' },
    ], reward: { xp: { strength: 10000, crafting: 5000 }, items: { uncut_topaz: 2 } } },
  { id: 'pale_flower', name: 'The Pale Flower', diff: 1, start: 'old_moss', region: 'Mirefen',
    steps: [
      { npc: 'old_moss', say: ['Bog lilies bloom where the lurkers sleep. Five, if you are brave.'], hint: 'Talk to Old Moss in Mirewatch.' },
      { npc: 'old_moss', need: { bog_lily: 5 }, say: ['Lovely. These will become a stew that keeps a body going for days.'], give: { stew: 5 }, hint: 'Bring Old Moss 5 bog lilies.' },
    ], reward: { xp: { cooking: 6000, hitpoints: 3000 } } },
  { id: 'bog_keeps', name: 'What the Bog Keeps', diff: 2, start: 'fen', region: 'Mirefen',
    req: { skills: { defence: 40 } },
    steps: [
      { npc: 'fen', say: ['My sister wore a silver locket. The bog took her, and the lurkers guard the place.', 'Clear five of them and search the old causeway in the west.'], hint: 'Talk to Fen in Mirewatch.' },
      { kill: 'lurker', n: 5, hint: 'Defeat 5 bog lurkers.' },
      { reach: { x: -2300, z: 330, r: 25 }, say: ['Under a rotten plank on the old causeway, something silver glints.'], give: { silver_locket: 1 }, hint: 'Search the old causeway west of Mirewatch.' },
      { npc: 'fen', need: { silver_locket: 1 }, say: ['It is hers. Thank you. I can stop looking now.'], hint: 'Bring the locket to Fen.' },
    ], reward: { xp: { defence: 12000, hitpoints: 5000 }, coins: 3000 } },
  { id: 'mire_witch', name: 'The Mire Witch', diff: 3, start: 'fen', region: 'Mirefen',
    req: { quests: ['bog_keeps'], skills: { attack: 55, strength: 55, defence: 50 } },
    steps: [
      { npc: 'fen', say: ['The lurkers answer to a witch in the deep bog. Her hut is locked with an iron key she wears.'], hint: 'Talk to Fen.' },
      { kill: 'witch', n: 1, hint: 'Defeat the Mire Witch in the deep bog to the north west.' },
      { reach: { x: -2350, z: 650, r: 10 }, say: ['The key turns. Inside, among jars of things you would rather not name, is a scrap of an old map.'], give: { old_map: 1 }, hint: 'Open the witch\'s hut with her key.' },
      { npc: 'fen', say: ['The bog feels lighter. You keep the map. Maybe the Commander at Emberwatch can read it.'], hint: 'Tell Fen what you found.' },
    ], reward: { xp: { attack: 25000, strength: 25000, defence: 20000 }, coins: 8000 } },
  { id: 'venom_trade', name: 'Venom Trade', diff: 2, start: 'hakim', region: 'Redrock Badlands',
    req: { skills: { attack: 45 } },
    steps: [
      { npc: 'hakim', say: ['Healers in Harlow pay well for scorpion venom. Three vials. Do not get stung.'], hint: 'Talk to Hakim in Dustwell.' },
      { drop: 'scorpion', item: 'scorpion_venom', chance: 0.35, hint: 'Collect venom from canyon scorpions.' },
      { npc: 'hakim', need: { scorpion_venom: 1 }, say: ['One down. I said three. Go on.'], hint: 'Bring Hakim the first vial.' },
      { drop: 'scorpion', item: 'scorpion_venom', chance: 0.35, hint: 'Collect a second vial.' },
      { npc: 'hakim', need: { scorpion_venom: 1 }, say: ['Two. One more and we both get rich.'], hint: 'Bring Hakim the second vial.' },
      { drop: 'scorpion', item: 'scorpion_venom', chance: 0.35, hint: 'Collect a third vial.' },
      { npc: 'hakim', need: { scorpion_venom: 1 }, say: ['A pleasure doing business.'], hint: 'Bring Hakim the last vial.' },
    ], reward: { xp: { attack: 15000, hitpoints: 8000 }, coins: 9000 } },
  { id: 'old_kings', name: 'Coins of the Old Kings', diff: 2, start: 'sela', region: 'Redrock Badlands',
    steps: [
      { npc: 'sela', say: ['Dune raiders loot the old tombs. Their coins carry the faces of kings no one remembers.', 'Bring me five and I will tell you a story worth hearing.'], hint: 'Talk to Sela in Dustwell.' },
      { npc: 'sela', need: { ancient_coin: 5 }, say: ['The Sun Kings. They built a temple east of here and buried their relic inside.'], hint: 'Bring Sela 5 ancient coins (dune raiders carry them).' },
    ], reward: { xp: { crafting: 15000 }, coins: 5000 } },
  { id: 'sun_relic', name: 'The Sun Relic', diff: 3, start: 'sela', region: 'Redrock Badlands',
    req: { quests: ['old_kings'], skills: { mining: 50, archery: 40 } },
    steps: [
      { npc: 'sela', say: ['The temple is the ring of stones east of Dustwell. The relic should be under the altar.'], hint: 'Talk to Sela.' },
      { reach: { x: 2450, z: 2050, r: 14 }, say: ['You pry up the altar stone. The Sun Relic lies beside a folded map scrap.'], give: { relic: 1, map_piece_2: 1 }, hint: 'Search the Sun Kings\' temple east of Dustwell.' },
      { npc: 'sela', need: { relic: 1 }, say: ['It is warm, even now. Keep the map scrap, I have no use for it.'], hint: 'Bring the relic to Sela.' },
    ], reward: { xp: { mining: 20000, archery: 20000 }, items: { uncut_sapphire: 2 }, coins: 6000 } },
  { id: 'hold_the_wall', name: 'Holding the Wall', diff: 3, start: 'commander', region: 'The Ashen Reach',
    req: { skills: { attack: 60, defence: 60 } },
    steps: [
      { npc: 'commander', say: ['Ash hounds probe the walls every night. Hunt ten of them.'], hint: 'Talk to Commander Thane at Emberwatch.' },
      { kill: 'hound', n: 10, hint: 'Defeat 10 ash hounds.' },
      { npc: 'commander', say: ['Ten fewer at the gate. You fight like you mean it.'], hint: 'Report to the Commander.' },
    ], reward: { xp: { attack: 40000, strength: 40000, defence: 40000 }, coins: 10000, items: { emberite_shield: 1 } } },
  { id: 'cartographer', name: "The Cartographer's Map", diff: 3, start: 'commander', region: 'The Ashen Reach',
    req: { quests: ['mire_witch', 'sun_relic', 'pirate_log'] },
    steps: [
      { npc: 'commander', say: ['Three scraps of the same map? The old cartographer drew the only way to the Throne of Ash.', 'Sage Tamsin in Cragholt can join them.'], hint: 'Show the Commander your map scraps.' },
      { npc: 'sage_tamsin', need: { old_map: 1, map_piece_2: 1, map_piece_3: 1 }, say: ['A swamp, a desert, a sea, all one map. There. Now it shows the hidden path.'], give: { full_map: 1 }, hint: 'Bring all 3 map scraps to Sage Tamsin.' },
    ], reward: { xp: { crafting: 30000, hitpoints: 20000 }, coins: 12000 } },
  { id: 'star_fell', name: 'A Star Fell', diff: 3, start: 'sage_tamsin', region: 'The Ashen Reach',
    req: { quests: ['heart_of_stone'], skills: { mining: 85, smithing: 85 } },
    steps: [
      { npc: 'sage_tamsin', say: ['The star that woke the golems landed in the Ashen Reach. Find the crater.'], hint: 'Talk to Sage Tamsin.' },
      { reach: { x: -2510, z: -1890, r: 12 }, say: ['The crater still glows. A shard of the star breaks off in your hand.'], give: { star_shard: 1 }, hint: 'Find the meteor crater in the north of the Ashen Reach.' },
      { npc: 'sage_tamsin', need: { star_shard: 1, starmetal_bar: 3 }, say: ['Starmetal and its mother shard. With these I can forge armor that ash cannot burn.'], hint: 'Bring Tamsin the shard and 3 starmetal bars.' },
    ], reward: { xp: { mining: 80000, smithing: 80000 }, items: { starmetal_body: 1, starmetal_helm: 1 } } },
  { id: 'tyrant', name: 'The Tyrant of Ash', diff: 4, start: 'commander', region: 'The Ashen Reach',
    req: { quests: ['hold_the_wall', 'cartographer'], skills: { attack: 75, strength: 75, defence: 75, hitpoints: 75 } },
    steps: [
      { npc: 'commander', say: ['With that map we can reach the Throne of Ash.', 'Cut through his knights first. Five should open the way.'], hint: 'Talk to Commander Thane.' },
      { kill: 'knight', n: 5, hint: 'Defeat 5 cinder knights guarding the path.' },
      { kill: 'tyrant', n: 1, hint: 'Defeat the Tyrant of Ash at his throne in the far south west of the Reach.' },
      { npc: 'commander', need: { ember_crown: 1 }, say: ['The Ember Crown. It is over. The valley will tell stories about you for a long, long time.'], hint: 'Bring the Ember Crown to Commander Thane.' },
    ], reward: { xp: { attack: 150000, strength: 150000, defence: 150000, hitpoints: 100000 }, coins: 100000, items: { starmetal_greatsword: 1 } } },
  // Southern islands
  { id: 'salt_feathers', name: 'Salt and Feathers', diff: 1, start: 'nessa', region: 'Gullrest Isle',
    steps: [
      { npc: 'nessa', say: ['The gulls eat better than I do. Salt fish, that is what I miss.', 'Scrape me ten salt from the pans and cook me five cod. Harpoon them off the docks.'], hint: 'Talk to Nessa the gull keeper on Gullrest Isle.' },
      { npc: 'nessa', need: { sea_salt: 10, cod: 5 }, say: ['Salt cod. Now that is a supper. Take these, the gulls keep dropping them.'], hint: 'Bring Nessa 10 sea salt and 5 cooked cod.' },
    ], reward: { xp: { fishing: 900, cooking: 900 }, coins: 600, items: { feathers: 250 } } },
  { id: 'captains_compass', name: "The Captain's Compass", diff: 2, start: 'marta', region: 'Thornwreck',
    req: { skills: { attack: 40 } },
    steps: [
      { npc: 'marta', say: ['Slate still holds the old wreck with what is left of his crew.', 'He keeps a brass compass on a chain. Bring it to me and his crew will scatter.'], hint: 'Talk to Salt-Eye Marta at the Thornwreck landing.' },
      { drop: 'captain_slate', item: 'captain_compass', chance: 1, hint: 'Defeat Captain Slate in the south of Thornwreck and take his compass.' },
      { npc: 'marta', need: { captain_compass: 1 }, say: ['That needle never pointed at treasure. It pointed home. Thank you.'], hint: 'Bring Marta the compass.' },
    ], reward: { xp: { attack: 2500, strength: 2500, defence: 1200 }, coins: 2500, items: { duskite_sword: 1 } } },
  { id: 'glass_from_fire', name: 'Glass from Fire', diff: 3, start: 'ottilie', region: 'Cinder Atoll',
    req: { skills: { mining: 60 } },
    steps: [
      { npc: 'ottilie', say: ['Sand glass cracks. Volcano glass sings.', 'Mine me eight obsidian, then climb to the crater and tell me if the vent still glows.'], hint: 'Talk to Ottilie the glassblower on Cinder Atoll.' },
      { npc: 'ottilie', need: { obsidian: 8 }, keep: true, say: ['Good, clean pieces. Now the crater.'], hint: 'Mine 8 obsidian on the slopes of Cinder Atoll.' },
      { reach: { x: 320, z: 3720, r: 16 }, say: ['The vent glows a deep orange. Heat rolls up the rock.'], hint: 'Climb to the crater at the top of Cinder Atoll.' },
      { npc: 'ottilie', need: { obsidian: 8 }, say: ['Still glowing? Then the furnace will hold. Here, for your trouble.'], hint: 'Bring Ottilie the 8 obsidian and news of the vent.' },
    ], reward: { xp: { mining: 5000, crafting: 3000, smithing: 2000 }, coins: 6000, items: { emberite_bar: 3 } } },
  // The rulers' own errands: each one about the thing their town cares about most.
  { id: 'kings_supper', name: "The King's Supper", diff: 0, start: 'king_aldous', region: 'Harlow Fields',
    steps: [
      { npc: 'king_aldous', say: ['Ah, a subject with legs. Excellent. The kitchen has burned supper again, and the cook has fled to Brookhollow.', 'I want a proper Harlow supper. Two loaves of good bread and a bowl of redberries for after. Nothing clever.', 'The Queen says I may not send a guard for berries. So I am sending you.'], hint: 'Speak to King Aldous in the great hall of Harlow Keep.' },
      { npc: 'king_aldous', need: { bread: 2, berries: 6 }, say: ['Bread! Berries! And not a trace of charcoal on any of it.', 'You have done the realm a greater service than most of my generals. Do not tell them I said so.'], hint: 'Bring the King 2 loaves of bread and 6 redberries.' },
    ], reward: { xp: { cooking: 400 }, coins: 200 } },
  { id: 'thanes_seam', name: "The Thane's Seam", diff: 2, start: 'thane_brunna', region: 'Cragholt Highlands',
    steps: [
      { npc: 'thane_brunna', say: ['The deep seam under the east quarry is the richest iron we have ever cut. It is also where the golems wake.', 'Two of them are walking the seam now, and my miners will not go down. I do not blame them. I would not either, without someone like you.', 'Break two stone golems, then take five iron bars to Hask so he can shore up the seam. Then come back to me.'], hint: 'Speak to Thane Brunna in Stonecrown Hold, east of Cragholt.' },
      { kill: 'golem', n: 2, hint: 'Break 2 stone golems in the Cragholt quarries. A very hard fight: best around combat level 40, with plenty of food.' },
      { npc: 'hask_smith', need: { iron_bar: 5 }, say: ['Iron bars, and good ones. I will have the seam braced by nightfall.', 'Go tell the Thane. She will pretend not to be pleased.'], hint: 'Bring Hask, the Thane\'s smith, 5 iron bars.' },
      { npc: 'thane_brunna', say: ['The seam is open and the golems are gravel. Good work.', 'Stonecrown remembers its friends. Take this. It was cut from that very seam.'], hint: 'Go back to Thane Brunna.' },
    ], reward: { xp: { mining: 1500, smithing: 1500, strength: 800 }, items: { iron_bar: 10 }, coins: 800 } },
  { id: 'fleet_colours', name: 'Colours of the Fleet', diff: 2, start: 'admiral_saffi', region: 'Saltreach Coast',
    steps: [
      { npc: 'admiral_saffi', say: ['Three nights ago pirates rowed in under the tower and cut our fleet colours off the flagpole. Under my tower!', 'Every ship in Gullport flies under those colours. Without them we are just boats with opinions.', 'One of those pirates is carrying them. Find out which one, the hard way, and bring them back to me.'], hint: 'Speak to Admiral Saffi Tern in the Gull Tower, beside Gullport.' },
      { drop: 'pirate', item: 'fleet_colours', chance: 0.25, hint: 'One of the pirates along the coast is carrying the fleet colours. Defeat pirates until you find them. Best around combat level 30.' },
      { npc: 'admiral_saffi', need: { fleet_colours: 1 }, say: ['That is them. Salt-stained and smelling of pirate, but that is them.', 'Up the pole they go, and the next pirate who touches them hangs beside them.'], hint: 'Bring the fleet colours back to Admiral Saffi.' },
    ], reward: { xp: { attack: 1400, defence: 1400, fishing: 600 }, coins: 900 } },
  { id: 'drowned_bell', name: 'The Drowned Bell', diff: 3, start: 'mother_sedge', region: 'Mirefen',
    steps: [
      { npc: 'mother_sedge', say: ['Reedhall had a bell, once. When it rang, the fen went quiet and the lurkers kept their distance.', 'A storm took it into the deep mud thirty years ago. Some nights we still hear it ring, down under.', 'Ossian knows where it rings loudest. Ask him.'], hint: 'Speak to Mother Sedge in Reedhall, south of Mirewatch.' },
      { npc: 'bellwarden_ossian', say: ['West, towards the witch\'s hut, where the moss grows brightest. That is where it rings.', 'The lurkers nest there, too. That is why nobody has gone. Thin them out first, or they will pull you under with it.'], hint: 'Speak to Bellwarden Ossian in Reedhall.' },
      { kill: 'lurker', n: 3, hint: 'Defeat 3 bog lurkers in the Mirefen. A very hard fight: best around combat level 50.' },
      { reach: { x: -2250, z: 560, r: 16 }, say: ['A low note hums up through your boots. You dig where it is loudest and your hands close on cold bronze.', 'The bell is small as bells go, but heavy as a sin. You haul it out of the mud.'], give: { reedhall_bell: 1 }, hint: 'Go west from Reedhall towards the witch\'s hut and listen for the bell.' },
      { npc: 'mother_sedge', need: { reedhall_bell: 1 }, say: ['Listen to the fen. Do you hear that? Nothing. The fen is listening too.', 'We will hang it on the deck tonight. Reedhall owes you more than reeds can pay.'], hint: 'Bring the bell to Mother Sedge.' },
    ], reward: { xp: { hitpoints: 2500, defence: 2000, woodcutting: 1000 }, coins: 2000 } },
  { id: 'last_well', name: 'The Warden\'s Seal', diff: 3, start: 'warden_azhar', region: 'Redrock Badlands',
    steps: [
      { npc: 'warden_azhar', say: ['Drink first. Good. Now listen.', 'Dune raiders broke into the cistern house and took my seal. Without it no caravan will trust the water we sell them.', 'My sister knows more about where the raiders go than I do. Speak to Lady Zaila.'], hint: 'Speak to Well-Warden Azhar in Sunspire Palace, east of Dustwell.' },
      { npc: 'lady_zaila', say: ['The raiders camp among the canyons and come in with the evening wind.', 'Their leader keeps the best loot about his own person. Beat enough of them and one of them will be carrying the seal.'], hint: 'Speak to Lady Zaila in Sunspire Palace.' },
      { drop: 'raider', item: 'well_seal', chance: 0.25, hint: 'Defeat dune raiders in the Redrock Badlands until one drops the Warden\'s seal. Best around combat level 60.' },
      { npc: 'warden_azhar', need: { well_seal: 1 }, say: ['My seal. The water of the Last Well is honest again.', 'Every caravan from here to the sea will drink to your name. With water, I hope.'], hint: 'Bring the seal back to Well-Warden Azhar.' },
    ], reward: { xp: { attack: 3000, strength: 3000, defence: 2000 }, coins: 3000 } },

  GNARL_QUEST,
  ...FRONTIER_QUESTS,
];
// Fold in the extra rewards and scale quest XP by difficulty.
for (const q of QUESTS) {
  const e = EXTRA[q.id] || {};
  for (const s of Object.keys(q.reward.xp || {})) q.reward.xp[s] = Math.round(q.reward.xp[s] * XP_SCALE[q.diff]);
  if (e.items) q.reward.items = { ...(q.reward.items || {}), ...e.items };
  if (e.unlock) q.unlock = e.unlock;
}
export const QUEST = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
