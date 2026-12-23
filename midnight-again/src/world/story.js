// The campaign, as data. Each quest is a list of steps; world/engine.js plays them.
//   talk   say these lines with somebody. night:[from,to] only works at that time of night (seconds, 0 = 11:54).
//          as: only while wearing that mask. wait: what they say when it isn't time, or it's the wrong mask.
//   get    pick things up (at). can: only a mask with that ability can find or lift them.
//   use    use an ability at one place          go     be somewhere, maybe at a certain time
//   ride   escape a puzzle ride                 game   reach a score at a stall
//   dance  dance somewhere                      all    talk to everybody on a list, in any order
//   count  have done n of something anywhere    race   finish a race (medal 1 bronze, 2 silver, 3 gold)
//   run    carry something somewhere before it goes cold
// A line is said by the person being talked to unless it starts with somebody else's id and a colon.
// [question, [[answer, reply], ...]] lets the player choose. A third item, false, sends them back to choose again.
export const ITEMS = {
  punch: ['Ticket punch', 'gear', 0xffd27a], cinnamon: ['Cinnamon stick', 'stick', 0xb9632c], hoof: ['Painted horseshoe', 'shoe', 0xf4c25b], sugar: ['Sugar lump', 'cube', 0xffffff], dew: ['Jar of moonlight', 'jar', 0xb8c8ff],
  script: ['Page of the speech', 'paper', 0xfbeed2], bottle: ['Message in a bottle', 'jar', 0x7fe0d0], coal: ['Bucket of good coal', 'bucket', 0x50486a], photo: ['Piece of a photograph', 'paper', 0xf08fa0], card: ['Fortune card', 'paper', 0xb78be0], gear: ['Clock gear', 'gear', 0xe0a850],
  balloon: ['Balloon', 'balloon', 0xe35d4f], ribbon: ['Yellow ribbon', 'ribbon', 0xf4c25b], feather: ['Blue feather', 'feather', 0x5ab3e0], button: ['Brass button', 'gear', 0xffd27a], cocoa: ['Hot cocoa', 'jar', 0xc98a5a], powder: ['Keg of powder', 'bucket', 0xb3323f], fuse: ['Very long fuse', 'stick', 0xf6ead2], star: ['Fallen star', 'star', 0xffe08a],
  quill: ['Tiny brown quill', 'stick', 0x8a6a44], thread: ['Thread from a hat', 'ribbon', 0x5a4630], print: ['Boot print', 'paper', 0xb9a898], letter: ['Letter', 'paper', 0xfbeed2],
};

export const QUESTS = [
  // ---- The campaign: twelve chimes ----
  { id: 'pip', main: 1, name: 'Ten Thousand and One', who: 'pip', steps: [
    { do: 'talk', say: ['Welcome, welcome! One night only! You\'re... oh! You\'re number TEN THOUSAND!', 'I\'ve waited for you all evening. Biggest night of my life. You win a golden stamp on your ticket!', 'Only, my ticket punch has rolled off somewhere. It was by the fountain. Would you?'], goal: 'Talk to Pip at the ticket booth' },
    { do: 'get', item: 'punch', at: [[5.4, 79.4]], goal: 'Find the ticket punch by the fountain' },
    { do: 'talk', say: ['You found it! Right. Hold still. Number ten thousand, on the very last night of the fair, and the time is exactly...'], goal: 'Take the punch back to Pip', then: { midnight: true } },
    { do: 'talk', say: ['Welcome, welcome! One night only! Nine thousand, nine hundred and ninety-nine sold, and the next one\'s special!', ['He doesn\'t know you.', [['We\'ve met. You were stamping my ticket.', 'Was I? I\'d remember THAT. I\'d remember nothing else for a week.'], ['Is this your punch?', 'My punch! How did you... I haven\'t even lost it yet!']]], 'Hm. My ears have gone funny. They do that when something\'s true.', 'See the ride over there, the Ticket Gate? Nobody\'s ever come out of it. It takes two people. But you\'ve got a look about you, like there\'s more than one of you.'], goal: 'Talk to Pip again' },
    { do: 'ride', n: 0, goal: 'Escape the Ticket Gate' },
    { do: 'talk', say: ['You came OUT! You were in there with... with yourself?', 'Wait. Wait wait wait. I\'ve said "one night only" before. I\'ve said it every night. It\'s the same night!', 'We\'re stuck. The whole fair is stuck. And nobody\'s noticed, because every midnight we forget.', 'But I had this in my pocket all along. It\'s a chime. The first hour of the big clock. Somebody gave it to me, and I can\'t think who.', 'A clock needs all twelve hours to get past midnight. I\'d bet my hat there are others, tucked away with people who don\'t know they\'ve got them.', 'Take my spare mask. Whoever wears it can squeeze into the tiniest places. Every mask at this fair can do SOMETHING.', 'And that trick with your echo? It works out here too. Press the clock, and you\'ll be where you were a moment ago, with yourself for company. Off you go, number ten thousand!'], goal: 'Tell Pip what happened' }],
    end: { chime: 1, mask: 'mouse', tickets: 40, wakes: ['pip'] } },

  { id: 'barnaby', main: 2, name: 'A Bar of Humming', who: 'barnaby', after: ['pip'], steps: [
    { do: 'talk', say: ['Doughnut? They\'re free tonight. I can\'t charge for them. Taste one, go on.', 'See? Nothing. Like eating a round cloud. My mother\'s recipe, and I\'ve lost the middle of it.', 'She used to SING it to me. Granny Clove might know the tune, they were great friends. She does the cocoa over in Carousel Court.'], goal: 'Talk to Barnaby at the doughnut stall' },
    { do: 'talk', who: 'clove', say: ['Barnaby\'s mother? Oh, she sang like a kettle, bless her. Loud and only one note. But she could play!', 'She taught that tune to the big organ, just there. It still remembers. Play along with it for a bit and you\'ll have it.'], goal: 'Ask Granny Clove about the recipe' },
    { do: 'game', id: 'organ', score: 4, goal: 'Copy 4 notes in a row at the organ' },
    { do: 'get', item: 'cinnamon', at: [[-52, 49.500], [-94, 35], [-66, 72]], goal: 'Gather 3 sticks of cinnamon in Carousel Court' },
    { do: 'talk', say: ['Hum it again. Hum it... cinnamon! It was CINNAMON! And a pinch of...', 'The salt\'s in the store cupboard, round the back in that ride. But the lock\'s got it in for me. It says it has already met me.', 'It wants somebody new. Somebody from some other night, if you can believe it.'], goal: 'Hum the tune to Barnaby', take: 'cinnamon' },
    { do: 'ride', n: 1, goal: 'Escape Somebody Else, on the Midway' },
    { do: 'talk', say: ['Salt! Cinnamon, salt, and hum while you stir. Here. Try that.', 'There she is. That\'s my mum\'s kitchen, that is. That\'s a Sunday.', 'I\'ve made this same tray every night, haven\'t I? How many Sundays have I missed?', 'I found this in the flour. Goes "bong" if you drop it. I think it\'s yours. And have my old mask. It\'s for heavy lifting.'], goal: 'Bring Barnaby the last ingredient' }],
    end: { chime: 2, mask: 'bear', tickets: 60, hat: 'chef', wakes: ['barnaby'] } },

  { id: 'marguerite', main: 3, name: 'The Horse That Got Off', who: 'marguerite', after: ['pip'], steps: [
    { do: 'talk', say: ['One, two, three, five. I keep missing out four. Have you ever counted something and felt sad at the same number every time?', 'Oh! There ARE only seven. Juniper\'s gone. The green one. She\'s got off!', 'She\'ll have dropped her shoes. She always does, she\'s dreadful with shoes. Follow those.'], goal: 'Talk to Marguerite at the carousel' },
    { do: 'get', item: 'hoof', at: [[-90, 66], [-101, 53], [-94, 28], [-80, 17]], goal: 'Follow Juniper\'s horseshoes' },
    { do: 'talk', who: 'barnaby', say: ['A runaway horse? Wooden? Then she\'ll want sugar. They\'re all sweet teeth, wooden horses. It\'s the varnish.', 'There you go. Three lumps. One\'s for you.'], goal: 'Ask Barnaby for something a horse would like' },
    { do: 'use', can: null, act: 'Offer sugar', at: [-108, 5], show: 'horse', goal: 'Find Juniper in the Lantern Garden', done: 'She thinks about it for a while. Then she takes the sugar, and very nearly your mitten.' },
    { do: 'talk', say: ['Juniper! You silly, splendid girl. Where did you think you were going?', 'She wanted to go somewhere new. I can\'t blame her. She\'s run ten thousand miles and never left this spot.', 'She won\'t settle until somebody rides Last Call. All the way round, and out the other side.'], goal: 'Tell Marguerite you found Juniper' },
    { do: 'ride', n: 6, goal: 'Escape Last Call at the Carousel' },
    { do: 'talk', say: ['Eight. There are eight.', 'I\'ve been counting them every night since... we\'ve been here a long time, haven\'t we? All of us.', 'This was hanging from Juniper\'s bridle. I thought it was a bell. And here, a mask with proper horns. You\'ll shift anything in that.'], goal: 'Go back to Marguerite' }],
    end: { chime: 3, mask: 'ram', tickets: 60, hat: 'flowers', wakes: ['marguerite'], flag: 'juniper' } },

  { id: 'fennimore', main: 4, name: 'One Minute Past', who: 'fennimore', after: ['pip'], steps: [
    { do: 'talk', say: ['In the middle of that maze there\'s a moonflower. Only one in the world. She blooms for a single minute, at one minute past midnight.', 'I planted her for my wife. I\'ll be there when she opens. Any night now.', 'Go and see her for me, would you? My knees don\'t do mazes. Go near to midnight, when she\'s almost ready.'], goal: 'Talk to Old Fennimore by the greenhouse' },
    { do: 'go', at: 'maze', r: 5, night: [240, 360], goal: 'See the moonflower after 11:58', text: 'The petals tremble. They\'re about to open. Then the bell goes, and it\'s 11:54, and she\'s shut tight again.' , then: { midnight: true } },
    { do: 'talk', say: ['Did she open?', ['How do you tell him?', [['She never gets the chance. Midnight never ends.', 'Never... no. No, that can\'t be... how many times have I trimmed that hedge?'], ['Almost. She was so close.', 'Almost. You\'re kind. It\'s always almost, isn\'t it? Every night.']]], 'She only needs a minute of moonlight. If time won\'t give it to her, we\'ll have to cheat.', 'There\'s moonlight settled in the grass round here, thick as jam. And she\'ll want fireflies, to believe it\'s late.'], goal: 'Tell Fennimore what you saw' },
    { do: 'get', item: 'dew', at: [[-46, -9], [-63, -59.500], [-121, -20], [-102, 8]], goal: 'Collect 4 jars of moonlight in the garden' },
    { do: 'game', id: 'fireflies', score: 8, goal: 'Catch 8 fireflies in the garden' },
    { do: 'ride', n: 3, goal: 'Escape Firefly Relay' },
    { do: 'go', at: 'maze', r: 5, goal: 'Take it all to the moonflower', text: 'You tip the moonlight over her, and let the fireflies go. She opens. The whole maze turns silver.', take: 'dew', then: { flag: 'bloom' } },
    { do: 'talk', say: ['I saw the light from here. Over the top of the hedges. Silver, all of it.', 'She used to say, "Fenn, don\'t you dare wait for me to look at things." And I\'ve stood here waiting, every night, for...', 'Well. That\'s enough of that. This was in the flowerpot. It rings. And this mask was hers. She could get under any hedge there is.'], goal: 'Go back to Fennimore' }],
    end: { chime: 4, mask: 'hedgehog', tickets: 60, wakes: ['fennimore'] } },

  { id: 'cosmo', main: 5, name: 'The Show Must Go On and On', who: 'cosmo', after: ['pip'], chimes: 3, steps: [
    { do: 'talk', say: ['LADIES! AND GENTLEMEN! AND... you. Just you? Good. I mean, what a shame.', 'I\'ll be honest, friend. In a minute the show starts. And every time I think of it, my knees play the maracas.', 'I dropped my speech, too. The wind took it. If I had my speech, I might manage. Might.'], goal: 'Talk to the Great Cosmo at the Big Top' },
    { do: 'get', item: 'script', at: [[-30, -4], [32, -14], [22, -55], [-34, -40]], goal: 'Find the 4 pages of Cosmo\'s speech' },
    { do: 'talk', say: ['Let\'s see. "Ladies and gentlemen, I am very frightened, and I am going to do it anyway." Did I write that? That\'s rather good.', 'Silent Sol\'s the bravest man in the business. Never says a word. Go and ask him how he does it.'], goal: 'Bring Cosmo his speech', take: 'script' },
    { do: 'talk', who: 'sol', say: ['(Sol looks at you for a long moment. He taps his chest. Then he taps yours.)', '(He starts to dance. It is a terrible dance. He doesn\'t mind at all.)', '(He points to the ring, and then to you.)'], goal: 'Ask Silent Sol how to be brave' },
    { do: 'dance', at: 'ringside', r: 9, goal: 'Dance in the ring, where Cosmo can see', text: 'You dance. It is a terrible dance. Somewhere behind you, a lion starts to laugh.' },
    { do: 'game', id: 'rope', score: 20, goal: 'Walk 20 metres on the tightrope' },
    { do: 'ride', n: 8, goal: 'Escape the Centre Ring' },
    { do: 'talk', say: ['You did all that in front of everybody. And you wobbled, and nothing terrible happened.', 'Right. Coat. Hat. Deep breath. LADIES AND GENTLEMEN! I AM VERY FRIGHTENED! AND HERE IS THE SHOW!', '...they\'re clapping. Listen. They\'ve been sitting there so patiently, all this time.', 'This was inside my hat. I thought it was my nerves, rattling. Take it. And take a lion\'s mask. It glows, if you roar a bit.'], goal: 'Tell Cosmo it\'s his turn' }],
    end: { chime: 5, mask: 'lion', tickets: 80, hat: 'tophat', wakes: ['cosmo', 'sol'] } },

  { id: 'isolde', main: 6, name: 'The Five Past Twelve', who: 'isolde', after: ['pip'], chimes: 3, steps: [
    { do: 'talk', say: ['Mind the wet boards. I\'m waiting for the five past twelve. My sister Wren\'s on it. We haven\'t spoken in years.', 'She wrote to say she was coming. At least, I think she did. I never found the letter.', 'Young Finn fishes all sorts out of that water, down on the dock. Would you ask him?'], goal: 'Talk to Captain Isolde by the lighthouse' },
    { do: 'talk', who: 'finn', say: ['A letter? Paper doesn\'t float, silly. Unless it\'s in a bottle. There IS a bottle. It keeps bumping my line.', 'You have a go. My arms are tired. Tap when the float goes right under. Not when it wiggles! When it goes UNDER.'], goal: 'Ask Finn on the dock' },
    { do: 'game', id: 'fishing', score: 3, goal: 'Catch 3 things at the dock' },
    { do: 'talk', say: ['That\'s her writing. That\'s... give me a moment.', '"Dear Izzy. If the light\'s lit, I\'ll know you want me to come. If it isn\'t, I\'ll turn round, and I won\'t blame you."', 'The light\'s OUT. It\'s been out all night! Every night! Lou can\'t turn the crank, it\'s rusted solid. It needs somebody strong.'], goal: 'Take the bottle to Isolde' },
    { do: 'use', can: 'strong', act: 'Turn the crank', at: [112.5, 56], goal: 'Turn the lighthouse crank. It needs a strong mask', done: 'The crank groans, and gives. High above you, something huge begins to turn.' },
    { do: 'ride', n: 5, goal: 'Escape the Vanishing Pier' },
    { do: 'talk', say: ['Look at it go. Right out over the water. She\'ll see that. She\'ll see that for miles.', 'Only, she\'ll never get here, will she? It\'s never five past. It\'s never going to be five past.', 'Then we\'d better get that clock going. I\'ve had this in my tea tin for years. And have this mask. You can read the stars in it.'], goal: 'Go back to Isolde' }],
    end: { chime: 6, mask: 'goose', tickets: 80, hat: 'sailor', wakes: ['isolde'], flag: 'beam' } },

  { id: 'grimble', main: 7, name: 'One Passenger', who: 'grimble', after: ['pip'], chimes: 5, steps: [
    { do: 'talk', say: ['Ghost Line. Runs to the minute. No passengers.', 'I don\'t mind. You don\'t get into engines for the conversation.', '...It\'s only that I put fresh flowers in the carriage. Every night. Just in case.', 'You want to ride? You\'d need a ticket. Rules is rules. The mouse on the gate does tickets.'], goal: 'Talk to Stoker Grimble on the platform' },
    { do: 'talk', who: 'pip', say: ['The Ghost Line? Nobody\'s EVER asked for the Ghost Line!', 'Give me that. *Stamp!* Oh, that felt good. First ticket after ten thousand. That\'s ten thousand and one!'], goal: 'Get a train ticket from Pip' },
    { do: 'use', can: 'squeeze', act: 'Squeeze in', at: [48, 17], goal: 'Fetch good coal from the locked shed. It has a very small hole', done: 'It is dark, and it smells of matches. You come out backwards, with a bucket of the good coal.', give: 'coal' },
    { do: 'talk', say: ['A ticket. An actual ticket. With a stamp on it.', 'And that\'s the good coal. I\'ve been saving that. I couldn\'t say what for. This, I should think.', 'Mind the gap. Sit where you like. I\'ve... I\'ve got to go and polish something.'], goal: 'Give Grimble your ticket', take: 'coal' },
    { do: 'ride', n: 4, goal: 'Ride the Ghost Train' },
    { do: 'go', at: 'platform', r: 9, night: [180, 360], goal: 'Be on the platform after 11:57', text: 'The train comes through with its lamps lit. Somebody is waving from the cab. It takes you a moment to see that he\'s waving at you.' },
    { do: 'talk', say: ['Were the flowers all right? You\'d say if they weren\'t.', 'I had a think while we were going round. If she always leaves on time, and it\'s always the same time, then she\'s never left at all.', 'This was in the firebox. Wouldn\'t burn. Have it. And my digging mask. It\'s got a nose on it like you wouldn\'t believe.'], goal: 'Talk to Grimble' }],
    end: { chime: 7, mask: 'badger', tickets: 100, hat: 'cap', wakes: ['grimble'] } },

  { id: 'twins', main: 8, name: 'The Last Word', who: 'jot', after: ['pip'], chimes: 5, steps: [
    { do: 'talk', say: ['You can tell my sister that I\'m not talking to her. She\'s over there, the far side of the fire, not talking to me.', 'And tell her she DID let go of the trapeze first.'], goal: 'Talk to Jot in the Wagon Camp' },
    { do: 'talk', who: 'tittle', say: [['What did he say?', [['He says you let go first.', 'HA! Tell him he was looking at his own reflection!'], ['He says... he misses you?', 'He never said that. Did he? ...What did he REALLY say?']]], 'We\'re the Flying Tumbles! There can\'t be ONE Flying Tumble. That\'s just somebody falling over.', 'Go and tell him that. Tell him it in a cross voice.'], goal: 'Pass it on to Tittle, across the fire' },
    { do: 'talk', say: ['She said that? "Just somebody falling over"? That\'s... that\'s actually quite funny.', 'There was a photograph. The two of us, on our first night. We tore it up. It went everywhere.', 'I\'d like to see it. Only to prove I had better hair.'], goal: 'Go back to Jot' },
    { do: 'get', item: 'photo', at: [[-97, -126], [-44, -78], [-118, -70], [-64, -119]], goal: 'Find the 4 pieces of the photograph' },
    { do: 'talk', who: 'tittle', say: ['Look at us. Look at his EARS.', 'I wrote something on the back. "Whatever happens, whoever\'s wrong, we catch each other." I was seven. I was much cleverer then.', 'All right. If he\'ll do the Two Wagons, I\'ll do it. But neither door opens unless you BOTH help. That\'s how it\'s built. Show us it still works.'], goal: 'Show the photograph to Tittle', take: 'photo' },
    { do: 'ride', n: 9, goal: 'Escape Two Wagons' },
    { do: 'go', at: 'fire', r: 7, goal: 'Meet them both by the fire', text: 'They\'re sitting on the same bench. At opposite ends of it. Then, a bit at a time, not.', then: { flag: 'twins' } },
    { do: 'talk', say: ['We\'ve been having the same row every night, haven\'t we? The exact same one. Word for word.', 'tittle: I said sorry about eleven fifty-nine.', 'Every night. And every night I forgot she\'d said it.', 'We found this in the trapeze box, wrapped in both our scarves. You\'d better have it. And the old act\'s mask. Follow your nose!'], goal: 'Talk to Jot' }],
    end: { chime: 8, mask: 'fox', tickets: 100, hat: 'beret', wakes: ['jot', 'tittle'] } },

  { id: 'vesper', main: 9, name: 'Fifty-Two Midnights', who: 'vesper', after: ['pip'], chimes: 7, steps: [
    { do: 'talk', say: ['Sit. I see... a traveller. In a mask. How astonishing, I am wasted here.', 'Every card I turn says midnight. So this evening I threw them at the ceiling. It was very satisfying.', 'But now I feel rather undressed. They\'ve gone to ground, literally. Somebody with a good nose might dig them up.'], goal: 'Talk to Madame Vesper on Mirror Row' },
    { do: 'get', item: 'card', can: 'sniff', at: [[52, -64], [98, -120], [116, -82], [66, -118], [92, -90]], goal: 'Sniff out Vesper\'s 5 buried cards. You need a good nose' },
    { do: 'talk', say: ['You even wiped them. How thoughtful. Now, shall we see if you can follow a thing that doesn\'t want to be followed?', 'My cups are on the corner. Beat them three times. Then we\'ll talk about what\'s hiding from you.'], goal: 'Take the cards to Vesper', take: 'card' },
    { do: 'game', id: 'cups', score: 3, goal: 'Win 3 rounds of the cups' },
    { do: 'ride', n: 2, goal: 'Escape the Mirror House' },
    { do: 'talk', say: ['You went in alone and came out in company. That\'s the cleverest thing about you, you know. You\'re good to yourself.', 'I\'ll tell you what I saw, once, in between the cards. A tall man with antlers, holding a door shut. Not to keep us in. He was crying.', 'There\'s one more corridor. It\'s very long, and there\'s only you to hold the doors.'], goal: 'Talk to Vesper' },
    { do: 'ride', n: 13, goal: 'Escape The Doorman' },
    { do: 'talk', say: ['Turn over the last card. Go on. I daren\'t.', 'Wednesday. It says WEDNESDAY. What\'s Wednesday? I\'ve quite forgotten! Is it nice?', 'So it can change. Then so can he. Here, from my sleeve. I do beg your pardon, I\'d have given it to you sooner, but it wouldn\'t have been dramatic. And the moon\'s own mask, for the dark.', 'The way to the Clock Court is open. Ottoline\'s there. Be gentle with her. She built the thing.'], goal: 'Go back to Vesper' }],
    end: { chime: 9, mask: 'moon', tickets: 120, hat: 'pointed', wakes: ['vesper'] } },

  { id: 'ottoline', main: 10, name: 'A Clock Should Have a Tock', who: 'ottoline', after: ['vesper'], chimes: 9, steps: [
    { do: 'talk', say: ['Shh. Listen. Tick... Hear that? No tock. A minute that starts and never finishes. It\'s giving me toothache.', 'I went up to mend it. Somebody had taken the gears out. Neatly! In order of size! And hidden them all over my fair.', 'I\'ve marked where I hear them ticking. Five gears. Would you?'], goal: 'Talk to Ottoline in the Clock Court' },
    { do: 'get', item: 'gear', at: [[26, 98], [-28, 20], [-121, 40], [44, 24], [70, -53]], goal: 'Bring back the 5 clock gears' },
    { do: 'talk', say: ['All five, and not a scratch on them. Whoever took these loves clocks. Or loves somebody who does.', 'They go in behind the face. It\'s a tight corridor and a small light. I\'m too old to run it. You\'re not.'], goal: 'Bring Ottoline the gears', take: 'gear' },
    { do: 'ride', n: 14, goal: 'Escape Behind the Face' },
    { do: 'talk', say: ['You saw him, didn\'t you? Up there. Both hands on the hands.', 'Mr. Vane. He\'s been the Fairkeeper for fifty years. He knows everybody\'s name. This was going to be our last night. The land\'s sold. Tomorrow we all pack up and go our separate ways.', 'He asked me once if a clock could be made to stop. I thought he was being poetical.', 'Here\'s mine. The tenth hour. It was in my own toolbox, the cheek of him. And take the owl. She sees what\'s really there.', 'That leaves two. One\'s with him. And the other... has it struck you that somebody else at this fair has been here every single night?'], goal: 'Talk to Ottoline' }],
    end: { chime: 10, mask: 'owl', tickets: 140, wakes: ['ottoline'] } },

  { id: 'you', main: 11, name: 'Somebody You Know', who: 'you', after: ['ottoline'], chimes: 10, steps: [
    { do: 'talk', say: ['(It\'s you. An echo of you. From the very first night, by the look of the boots.)', '(You wave. A moment later, so does the echo. You\'re not sure who started it.)', ['What do you say to yourself?', [['You did well, you know.', '(The echo looks down at its boots. You know exactly how it feels.)'], ['Have you been here the whole time?', '(The echo nods. It points at every plate you ever stood on, one after another.)']]], '(It holds out something small that chimes. Then it closes its hand, and points to a ride. Fair enough. You wouldn\'t give it away for nothing either.)'], goal: 'Somebody is waiting under the clock' },
    { do: 'ride', n: 15, goal: 'Escape Yours Truly' },
    { do: 'talk', say: ['(The echo is laughing. You didn\'t know you laughed like that.)', '(It puts the eleventh chime in your mitten, and folds your fingers over it. Then it steps up beside you, exactly where you\'re standing, and is gone.)'], goal: 'Talk to yourself' }],
    end: { chime: 11, tickets: 111 } },

  { id: 'vane', main: 12, name: 'Midnight, at Last', who: 'ottoline', after: ['you'], chimes: 11, steps: [
    { do: 'talk', say: ['Eleven. I can hear it straining.', 'He won\'t let go because he thinks that when that bell rings, every one of us walks out of that gate alone, and that\'s the end of it.', 'So let\'s not argue with him. Let\'s SHOW him. Ask them all to come to the clock. Everybody who remembers.'], goal: 'Talk to Ottoline' },
    { do: 'all', who: { pip: ['To the clock? All of us? I\'ll put up a sign. "Back tomorrow." I\'ve ALWAYS wanted to write that.'], barnaby: ['I\'ll bring doughnuts. You can\'t face the future on an empty stomach.'], marguerite: ['We\'ll be there. All nine of us. Yes, I\'m bringing the horses.'], fennimore: ['I\'ll bring her a cutting. The moonflower. She\'ll want to see one minute past.'], cosmo: ['An audience! At MIDNIGHT! I\'m terrified. I\'ll be there.'], isolde: ['The light\'s on. If the clock turns, she\'ll come. Of course I\'ll be there.'], grimble: ['I\'ll put on a special service. All stops to tomorrow.'], jot: ['We\'ll come together. Tell him that. TOGETHER.'], vesper: ['I didn\'t see this coming. How perfectly lovely.'] }, goal: 'Ask everybody to come to the clock' },
    { do: 'go', at: 'court12', r: 12, night: [240, 360], goal: 'Stand under the clock after 11:58', text: 'They come in ones and twos. Then all at once. Nobody says very much. The tower door is open.', then: { flag: 'gathered' } },
    { do: 'ride', n: 7, goal: 'Climb the Clock Tower' },
    { do: 'talk', who: 'vane', say: ['You\'ve come to make me let go.', 'I know every name here. Fifty years of them. And tomorrow there\'ll be no fair, and nobody to say them to. I only wanted to keep them a little longer.', ['Down in the court, somebody shouts "Good evening, Mr. Vane!" Then everybody does.', [['Look down. They all came.', 'They... all of them? They remember?'], ['They won\'t be alone. They\'ve got each other. And you.', 'Me? I\'ve kept them locked in one night, and they\'ve come to... to say hello?']]], 'pip: Mr. Vane! We\'ve decided! If there\'s no fair here tomorrow, we\'ll have it somewhere ELSE!', 'barnaby: I\'ve already packed the flour.', 'isolde: I know a captain with a boat.', 'I held it still so nobody would have to go home alone. And all this time, all I had to do was ask.', 'Would you? My hands have gone quite stiff. On the count of three. One. Two.'], goal: 'Talk to Mr. Vane', then: { midnight: 'last' } }],
    end: { chime: 12, mask: 'stag', tickets: 300, hat: 'crown', wakes: ['vane'], flag: 'dawn' } },

  // ---- Everybody else ----
  { id: 'dot', name: 'Five Geralds', who: 'dot', steps: [
    { do: 'talk', say: ['I had five balloons and I SNEEZED and now they\'re all gone.', 'They\'re called Gerald. All of them. It\'s easier.'], goal: 'Talk to Dot' },
    { do: 'get', item: 'balloon', at: [[-33, 80], [31, 78], [-22, 99], [12, 66], [-10, 68]], goal: 'Catch Dot\'s 5 balloons in Ticket Square' },
    { do: 'talk', say: ['GERALD! Gerald! Gerald, Gerald, and Gerald!', 'You can have my cat mask. I\'m being a balloon now.'], goal: 'Give Dot her balloons', take: 'balloon' }], end: { mask: 'cat', tickets: 30, wakes: ['dot'] } },
  { id: 'wick', name: 'The Big Ones', who: 'wick', after: ['pip'], steps: [
    { do: 'talk', say: ['You\'re allowed to go wherever you like, aren\'t you? I\'m not. I\'m only allowed little lamps.', 'There\'s a big lantern in every part of the fair. If somebody lit them, you could walk from one to another in ONE STEP. I read it.', 'Light four. Then come and tell me what it\'s like. Slowly. Don\'t leave anything out.'], goal: 'Talk to Wick' },
    { do: 'count', of: 'lanterns', n: 4, goal: 'Light 4 big lanterns' },
    { do: 'talk', say: ['FOUR! And it goes all whooshy? And your ears pop?', 'Take my mask. It glows when you touch things. I\'ve got another one.'], goal: 'Tell Wick about the lanterns' }], end: { mask: 'moth', tickets: 40 } },
  { id: 'wick2', name: 'A Longer Pole', who: 'wick', after: ['wick'], steps: [
    { do: 'talk', say: ['I\'ve been thinking. Four\'s good. But there are TEN.'], goal: 'Talk to Wick' },
    { do: 'count', of: 'lanterns', n: 10, goal: 'Light all 10 big lanterns' },
    { do: 'talk', say: ['You can see it from the fountain now. All the way round, like a necklace.', 'They\'ve said I can have a longer pole. LONGER. POLE.'], goal: 'Tell Wick they\'re all lit' }], end: { tickets: 100, coat: 3, wakes: ['wick'] } },
  { id: 'penhaligon', name: 'Proof of Skill', who: 'penhaligon', after: ['pip'], steps: [
    { do: 'talk', say: ['I don\'t hand the good stuff to just anybody. Show me you can win things.', 'Any three stalls. A bronze will do. I\'m not a monster.'], goal: 'Talk to Mr. Penhaligon at the prize counter' },
    { do: 'count', of: 'medals', n: 3, goal: 'Win a medal at 3 different stalls' },
    { do: 'talk', say: ['Hah! Very nicely done. The house bows to you.', 'This old mask is a jumper\'s mask. Nothing\'s out of reach in that. Except my top shelf. I\'ve measured.'], goal: 'Show Mr. Penhaligon your medals' }], end: { mask: 'frog', tickets: 50, wakes: ['penhaligon'] } },
  { id: 'bruno', name: 'Small Biscuit', who: 'bruno', after: ['pip'], steps: [
    { do: 'talk', say: ['You! Little person! Hit bell! Bruno will watch.', 'Hit three times. Hit GOOD. Then Bruno tell you secret.'], goal: 'Talk to Bruno at the bell' },
    { do: 'game', id: 'striker', score: 70, goal: 'Score 70 at Ring the Bell' },
    { do: 'talk', say: ['STRONG! Little and strong! Now secret. Come close.', 'Bruno... is afraid of mouse. Very small. Very fast. Where does it GO?', 'If Bruno met one NICE mouse. One quiet mouse. Maybe Bruno would be all right.'], goal: 'Hear Bruno\'s secret' },
    { do: 'talk', as: 'mouse', wait: ['Bruno is still thinking about mouse. If only there was one NICE mouse.'], say: ['MOUSE! It is... it is saying hello. It has waved.', 'It is quite a nice mouse.', 'Bruno has met a mouse! Everybody! Bruno met a mouse and is FINE! Take Bruno\'s mask. Take biscuit too.'], goal: 'Say hello to Bruno, wearing the Mouse mask' }], end: { mask: 'elephant', tickets: 50, wakes: ['bruno'] } },
  { id: 'hattie', name: 'A House for Your Best Ideas', who: 'hattie', after: ['pip'], steps: [
    { do: 'talk', say: ['I\'ve an idea for a hat. It needs a feather that\'s been somewhere, a ribbon that\'s seen something, and a button with a past.', 'I can\'t leave the shop. The hats get lonely. Would you keep an eye out?'], goal: 'Talk to Hattie, the hatmaker' },
    { do: 'get', item: 'ribbon', at: [[-49, 72]], goal: 'Find a yellow ribbon in Carousel Court' },
    { do: 'get', item: 'feather', at: [[-71, -61]], goal: 'Find a blue feather in the Lantern Garden' },
    { do: 'get', item: 'button', can: 'squeeze', act: 'Squeeze in', at: [[-28.5, 27.500]], goal: 'Find a brass button on the Midway, somewhere only a small mask can reach' },
    { do: 'talk', say: ['Oh, that ribbon\'s seen EVERYTHING. And this button\'s been in a duel.', 'There. It\'s the best thing I\'ve ever made, and I\'ll have forgotten it by morning. You remember it for me.', 'And have the rabbit. You\'ll need a good jump on you to get where you\'re going.'], goal: 'Take it all to Hattie', take: ['ribbon', 'feather', 'button'] }], end: { mask: 'rabbit', tickets: 60, hat: 'bowler', wakes: ['hattie'] } },
  { id: 'faces', name: 'Try This On', who: 'hattie', after: ['hattie'], steps: [
    { do: 'talk', say: ['There\'s a ride in the west of the court that lends you faces. My faces! I made those!', 'See if they still fit.'], goal: 'Talk to Hattie' },
    { do: 'ride', n: 16, goal: 'Escape Borrowed Faces' },
    { do: 'talk', say: ['You put them back afterwards? All of them? You\'re a treasure.'], goal: 'Tell Hattie about the ride' }], end: { tickets: 70, coat: 7 } },
  { id: 'dash', name: 'The Only Person Worth Beating', who: 'dash', chimes: 5, steps: [
    { do: 'talk', say: ['Eight courses, all over the fair. Follow the hoops. And here\'s the good bit: next time, your best run races beside you.', 'You against last-time-you. Finish any three and come back. I\'ll be stretching.'], goal: 'Talk to Dash in the Wagon Camp' },
    { do: 'count', of: 'races', n: 3, goal: 'Finish 3 races' },
    { do: 'talk', say: ['Not bad! Now you\'ve got somebody to chase. All eight, and a silver or better on every one. Then I\'ll be impressed.'], goal: 'Go back to Dash' },
    { do: 'count', of: 'silvers', n: 8, goal: 'Win silver or gold in all 8 races' },
    { do: 'talk', say: ['All right. I\'m impressed. I\'m also slightly worried.', 'Have my lucky coat. It doesn\'t make you faster. It just makes it look like it was easy.'], goal: 'Go back to Dash' }], end: { tickets: 200, coat: 5, wakes: ['dash'] } },
  { id: 'quibble', name: 'Lost Minutes', who: 'quibble', after: ['pip'], steps: [
    { do: 'talk', say: ['Sixty minutes to the hour, and this hour hasn\'t any. They\'ve fallen out. You\'ll have seen them, glittering in corners.', 'Bring me ten. I\'d go myself, but I\'m busy being concerned.'], goal: 'Talk to Professor Quibble' },
    { do: 'count', of: 'minutes', n: 10, goal: 'Find 10 lost minutes' },
    { do: 'talk', say: ['Ten! That\'s nearly a cup of tea. Do go on. Thirty would be a proper lunch.'], goal: 'Show Professor Quibble' },
    { do: 'count', of: 'minutes', n: 30, goal: 'Find 30 lost minutes' },
    { do: 'talk', say: ['Half an hour. I could weep. I shall do it later, now that there\'s time.', 'Take a crow. They\'ve a nose for anything shiny. The last thirty will be the devil to find.'], goal: 'Show Professor Quibble', then: { mask: 'crow' } },
    { do: 'count', of: 'minutes', n: 60, goal: 'Find all 60 lost minutes' },
    { do: 'talk', say: ['A whole hour. Complete. Not one second missing.', 'Do you know, I collected them so carefully, I never once thought about what to do with it. What would YOU do with an extra hour?', ['What would you do?', [['Spend it with friends.', 'Yes. Yes, I rather think that\'s the answer to the whole thing.'], ['Sleep.', 'Hah! Honest. I respect that enormously.']]], 'You\'d better wear this. It goes with having all the time in the world.'], goal: 'Show Professor Quibble' }], end: { tickets: 300, coat: 11, wakes: ['quibble'] } },
  { id: 'waltz', name: 'The Other Side of the Cocoa', who: 'edie', after: ['pip'], steps: [
    { do: 'talk', say: ['You haven\'t seen my Tom? Round fellow, bowler hat, counts under his breath.', 'Fifty years ago tonight we danced at the bandstand. We come back every year. I go there at half past eleven fifty-six, and he\'s never there.'], goal: 'Talk to Edie in Carousel Court' },
    { do: 'talk', who: 'tom', say: ['Edie? I\'ve been at the bandstand since the night began! She never came. So I thought, she\'ll be cold, I\'ll fetch a cocoa.', 'Then I come back and wait. And she never comes.', ['He leaves just before she arrives. Every night.', [['She comes while you\'re getting the cocoa.', 'While I\'m... oh, no. Oh, we\'ve been walking round each other.'], ['Try staying put.', 'Stay put? But then she\'d have no cocoa.']]], 'I daren\'t leave the queue. Would you take it to her? It goes cold ever so fast, mind, so you\'ll have to run.'], goal: 'Find Tom' },
    { do: 'talk', who: 'clove', say: ['For Edie? Extra marshmallow. Now RUN. You\'ve got twenty-five seconds before it\'s soup.'], goal: 'Get a cocoa from Granny Clove', give: 'cocoa', then: { timer: 25 } },
    { do: 'run', who: 'edie', from: 'clove', secs: 25, say: ['For me? It\'s still hot! And there\'s a note on the cup. "Stay there. I\'m coming. One, two, three. Tom."'], again: ['Back again? It went cold? Here. Feet up, elbows out, GO.'], goal: 'Get the cocoa to Edie while it\'s hot', take: 'cocoa' },
    { do: 'go', at: 'bandstand', r: 9, goal: 'Go to the bandstand', text: 'He\'s counting under his breath. She\'s pretending not to hear. Fifty years, and neither of them has trodden on the other once.', then: { flag: 'waltz' } },
    { do: 'talk', say: ['We\'d have gone on missing each other for ever, wouldn\'t we? By about four minutes.', 'Come and dance. That\'s not a request, dear.'], goal: 'Talk to Edie' }], end: { tickets: 90, coat: 2, wakes: ['edie', 'tom'] } },
  { id: 'mabel', name: 'Deliver by Tomorrow', who: 'mabel', after: ['pip'], steps: [
    { do: 'talk', say: ['Six letters. All marked "deliver by tomorrow". And do you know, it\'s never once been tomorrow?', 'I\'d do it myself, but I\'ve walked this path so many times I can\'t feel my toes. Would you?'], goal: 'Talk to Mabel Post', give: 'letter' },
    { do: 'all', who: { hattie: ['A letter? "Your hat arrived. I cried. In a good way." Oh, I SAY.'], clove: ['From the bank. They want their teapot back. They can whistle.'], barnaby: ['It\'s from my cousin. She says the bakery next door to hers is empty. "Think about it," she says. Hm.'], bruno: ['Is from Bruno! Bruno wrote to Bruno! "Well done." Aww.'], quibble: ['"Dear Professor, your theory is correct, and we are all extremely sorry." Well! About time.'], fennimore: ['Seeds. For spring. ...I\'d forgotten there was one.'] }, item: 'letter', goal: 'Deliver Mabel\'s 6 letters' },
    { do: 'talk', say: ['Empty. Look at that. You can see the bottom of the bag. There\'s a toffee in it.', 'There was one more, under the flap. It\'s addressed to you. It just says "Thank you. Keep going." Isn\'t that funny? It\'s in your handwriting.'], goal: 'Go back to Mabel' }], end: { tickets: 90, coat: 6, wakes: ['mabel'] } },
  { id: 'cocoa', name: 'Hot, Hot, Hot', who: 'clove', after: ['waltz'], steps: [
    { do: 'talk', say: ['You\'re quick on your feet. I\'ve two more orders and only one pair of slippers.', 'First one\'s for Marguerite. Off you trot.'], goal: 'Talk to Granny Clove', give: 'cocoa', then: { timer: 18 } },
    { do: 'run', who: 'marguerite', from: 'clove', secs: 18, say: ['Oh, you angel. Don\'t tell the horses.'], again: ['Cold? Never mind. Fresh cup. GO!'], goal: 'Get the cocoa to Marguerite', take: 'cocoa' },
    { do: 'talk', say: ['Barely a ripple! Now the hard one. Fennimore, by the greenhouse. Don\'t cut the corner by the fountain, everybody slips.'], goal: 'Go back to Granny Clove', give: 'cocoa', then: { timer: 38 } },
    { do: 'run', who: 'fennimore', from: 'clove', secs: 38, say: ['Still steaming. You must have flown. Tell Clove she\'s a menace, and thank you.'], again: ['It\'s a long way, that one. Here, a fresh one. Mind the hedge.'], goal: 'Get the cocoa to Old Fennimore', take: 'cocoa' },
    { do: 'talk', say: ['That\'s the lot. Sit down before you fall down.', 'I\'ll tell you something for nothing, my duck. I\'ve known all along. The night, the bell, all of it. I just thought, if everybody\'s going to be here for ever, somebody had better make the cocoa.'], goal: 'Go back to Granny Clove' }], end: { tickets: 90, coat: 9, wakes: ['clove'] } },
  { id: 'finn', name: 'Old Mister Bartholomew', who: 'finn', chimes: 3, steps: [
    { do: 'talk', say: ['There\'s a fish under this dock as old as the fair. Mister Bartholomew. He\'s eaten four hats.', 'He only comes up for somebody who\'s REALLY good. Six in one go. I\'ve done five. Once. Nearly.'], goal: 'Talk to Finn on the dock' },
    { do: 'game', id: 'fishing', score: 6, goal: 'Catch 6 things in one go at the dock' },
    { do: 'talk', say: ['You got him! He\'s ENORMOUS! He looks like my uncle!', 'We should put him back. He\'s got things to do.'], goal: 'Tell Finn' }], end: { tickets: 80, coat: 10, wakes: ['finn'] } },
  { id: 'tide', name: 'What the Tide Left', who: 'finn', after: ['finn'], steps: [
    { do: 'talk', say: ['There\'s a ride on this dock you can only do at low tide. The tide\'s been low for ages.', 'I\'m not allowed. You\'re big, though. Ish.'], goal: 'Talk to Finn' },
    { do: 'ride', n: 12, goal: 'Escape Low Tide' },
    { do: 'talk', say: ['Were there crabs? Tell me there were crabs. You can make them up if you like.'], goal: 'Tell Finn about it' }], end: { tickets: 80 } },
  { id: 'lou', name: 'Keeper of the Light', who: 'lou', after: ['isolde'], steps: [
    { do: 'talk', say: ['The big light\'s turning, thanks to you! But the four little ones along the boards are dead as pebbles.', 'Matches won\'t do it, not in this wind. It wants somebody who glows.'], goal: 'Talk to Lou on the pier' },
    { do: 'get', item: null, can: 'glow', act: 'Light it', at: [[52, 28], [62, 100], [88, 40], [100, 92]], show: 'lamp', goal: 'Light the 4 dead lamps on the pier. You need a mask that glows' },
    { do: 'talk', say: ['There. Now the whole pier\'s got a smile on it.', 'Have the sun. I\'ve a spare. I always thought it was funny, keeping a sun in a drawer.'], goal: 'Go back to Lou' }], end: { mask: 'sun', tickets: 90, wakes: ['lou'] } },
  { id: 'sol', name: 'A Word with Sol', who: 'sol', after: ['cosmo'], steps: [
    { do: 'talk', say: ['(Sol holds up three fingers. He does a little shuffle. He points at the fountain, then the bandstand, then the fire.)', '(He mimes applause. He seems to think this is a very good idea.)'], goal: 'Talk to Silent Sol' },
    { do: 'dance', at: 'fountain', r: 8, goal: 'Dance by the fountain', text: 'A small crowd stops to watch. Somebody\'s foot starts tapping.' },
    { do: 'dance', at: 'bandstand', r: 8, goal: 'Dance at the bandstand', text: 'It feels different up here. Like the boards remember how.' },
    { do: 'dance', at: 'fire', r: 8, goal: 'Dance by the fire', text: 'The sparks go up, and so, for a moment, do you.' },
    { do: 'talk', say: ['That was very good.', '(You stare at him.)', 'What? I can talk. I was just waiting for something worth interrupting the quiet for.', 'Have my hat. The bells are loud. I\'d been meaning to stop wearing it.'], goal: 'Go back to Sol' }], end: { tickets: 90, hat: 'jester' } },
  { id: 'nettie', name: 'Eyebrows Optional', who: 'nettie', chimes: 5, steps: [
    { do: 'talk', say: ['Listen. LISTEN. I\'ve got a rocket back there the size of a wardrobe. It\'s meant for midnight.', 'But there\'s no powder, the keg\'s stuck under a crate only a strong person could shift. There\'s no fuse. And I need a star. A real one. They land on top of things.', 'Bring me all that and I\'ll paint the sky for you.'], goal: 'Talk to Nettie at the fireworks shed' },
    { do: 'get', item: 'powder', can: 'strong', act: 'Heave', at: [[-104, -118]], goal: 'Shift the crate and fetch the powder. It needs a strong mask' },
    { do: 'get', item: 'fuse', at: [[-46, -98]], goal: 'Find a very long fuse in the Wagon Camp' },
    { do: 'get', item: 'star', can: 'leap', act: 'Leap up', at: [[-92, -84]], goal: 'Get the fallen star. It needs a mask that can leap' },
    { do: 'talk', say: ['Powder, fuse, star. Stand back. Further. That\'s... no, further than that.', 'She goes up at eleven fifty-nine. Be here. Wear a hat you don\'t love.'], goal: 'Take it all to Nettie', take: ['powder', 'fuse', 'star'] },
    { do: 'go', at: 'fireworks', r: 14, night: [300, 360], goal: 'Be with Nettie at 11:59', text: 'It goes up with a sound like a giant laughing. Then the whole sky opens, purple and gold, and for a moment you can see everybody\'s face.', then: { flag: 'fireworks' } },
    { do: 'talk', say: ['PURPLE! Did you see? I didn\'t even PUT purple in!', 'Every night from now on. Eleven fifty-nine. I\'m never not doing that.'], goal: 'Talk to Nettie' }], end: { tickets: 120, hat: 'cone', coat: 4, wakes: ['nettie'] } },
  { id: 'bramble', name: 'The Toffee Apple Affair', who: 'bramble', chimes: 7, steps: [
    { do: 'talk', say: ['A crime. Eleven toffee apples, gone from the stall on this very street. Tonight. Every night, if you believe the rumours.', 'I need a sharp pair of eyes that see in the dark. The thief left traces. I can\'t find them. It\'s almost as if I don\'t want to.'], goal: 'Talk to Inspector Bramble on Mirror Row' },
    { do: 'get', item: 'quill', at: [[63, -100]], can: 'sight', act: 'Look closer', goal: 'Find 3 clues on Mirror Row. You need eyes that see in the dark', part: 1 },
    { do: 'get', item: 'thread', at: [[50, -106]], can: 'sight', act: 'Look closer', goal: 'Find 2 more clues on Mirror Row', part: 2 },
    { do: 'get', item: 'print', at: [[45, -101]], can: 'sight', act: 'Look closer', goal: 'Find the last clue on Mirror Row', part: 3 },
    { do: 'talk', say: ['Let me see. One small brown quill. One thread, from a bowler hat. One boot print, leading to... this exact spot. Fascinating.', ['Well? Who did it?', [['Bruno Slam', 'Bruno? The quill\'s the wrong size. And he has no pockets. Think again.', false], ['Old Fennimore', 'A quill, yes. But a bowler hat? In a garden? Think again.', false], ['You did, Inspector', 'Don\'t be absurd. I would never... I\'d have to be... asleep.', true], ['Dot', 'She\'s three feet tall, and she\'d have told everybody. Think again.', false]]], 'I sleepwalk. I SLEEPWALK. At eleven fifty-four every night I must stroll over there and help myself.', 'There are eleven sticks in my coat. I thought they were pencils.', 'I hereby arrest myself. Then I\'ll let myself off with a warning. You\'d better have the magnifying coat. I can\'t be trusted with it.'], goal: 'Tell the Inspector who did it', take: ['quill', 'thread', 'print'] }], end: { tickets: 120, coat: 8, wakes: ['bramble'] } },
  { id: 'lily', name: 'The Lily Walk', who: 'fennimore', after: ['fennimore'], steps: [
    { do: 'talk', say: ['There\'s a pond past the greenhouse, with boards that come and go. She used to cross it with a lamp and never get her feet wet.', 'I\'d like to know somebody still can.'], goal: 'Talk to Fennimore' },
    { do: 'ride', n: 10, goal: 'Escape the Lily Walk' },
    { do: 'talk', say: ['Dry as toast! She\'d have liked you. She\'d have made you do it again, faster.'], goal: 'Go back to Fennimore' }], end: { tickets: 70 } },
  { id: 'nightshift', name: 'Night Shift', who: 'grimble', after: ['grimble'], steps: [
    { do: 'talk', say: ['There\'s a second track, up by the north shed. Trains every four seconds. I don\'t know who\'s driving them. I\'ve never liked to ask.', 'Somebody ought to check nobody\'s stuck.'], goal: 'Talk to Grimble' },
    { do: 'ride', n: 11, goal: 'Escape Night Shift' },
    { do: 'talk', say: ['Nobody driving? At all? Hm. Well. Very punctual of them.'], goal: 'Report to Grimble' }], end: { tickets: 90 } },
  { id: 'hop', name: 'The Understudies', who: 'cosmo', after: ['cosmo'], steps: [
    { do: 'talk', say: ['We\'ve an act with nobody in it! A jumper, a glow-worm, and a strong man. All off sick since... since always, I suppose.', 'You could be all three.'], goal: 'Talk to Cosmo' },
    { do: 'ride', n: 17, goal: 'Escape Hop and Glow' },
    { do: 'talk', say: ['Three bows! You took THREE BOWS! I counted!'], goal: 'Go back to Cosmo' }], end: { tickets: 90 } },
  { id: 'afteryou', name: 'After You', who: 'tittle', after: ['twins'], steps: [
    { do: 'talk', say: ['There\'s a ride at the edge of camp where everybody has to let somebody else go first. Jot and I have never got past the door.'], goal: 'Talk to Tittle' },
    { do: 'ride', n: 18, goal: 'Escape After You' },
    { do: 'talk', say: ['You let the CAT go first? That\'s it? That\'s the trick? We\'ve been standing there saying "no, after YOU" for years.'], goal: 'Tell Tittle how it\'s done' }], end: { tickets: 90 } },
  { id: 'company', name: 'The Whole Company', who: 'vesper', after: ['vesper'], steps: [
    { do: 'talk', say: ['There is a theatre behind my tent that needs a cast of five. An owl, a cat, a bear, a moth, and somebody to take the bow.', 'I looked in the cards for four volunteers. They all had your boots on.'], goal: 'Talk to Vesper' },
    { do: 'ride', n: 19, goal: 'Escape the Whole Company' },
    { do: 'talk', say: ['Standing ovation. I was the only one there, but I stood.'], goal: 'Go back to Vesper' }], end: { tickets: 120 } },
  { id: 'secrets', name: 'The Right Face for the Job', who: 'penhaligon', after: ['penhaligon'], steps: [
    { do: 'talk', say: ['A word in your ear. There are two dozen little secrets hidden round this fair, and every one will only open for the right mask.', 'High places, tight places, buried things, dark lamps, stuck crates, and writing you can\'t see. Find twelve, and I\'ll open the special drawer.'], goal: 'Talk to Mr. Penhaligon' },
    { do: 'count', of: 'secrets', n: 12, goal: 'Uncover 12 secrets with the right masks' },
    { do: 'talk', say: ['Twelve! You HAVE been trying things on. The special drawer, as promised.', 'There are twenty-four in all, if you\'re the sort who can\'t leave a thing alone. I think you might be.'], goal: 'Go back to Mr. Penhaligon' }], end: { tickets: 150, coat: 1 } },
  { id: 'chests', name: 'Two of You', who: 'dash', after: ['dash'], steps: [
    { do: 'talk', say: ['You know those chests with two plates beside them? I can\'t open them. I\'m fast, but I\'m not two people.', 'You, though. There are twelve. I\'m only curious.'], goal: 'Talk to Dash' },
    { do: 'count', of: 'twins', n: 12, goal: 'Open all 12 echo chests' },
    { do: 'talk', say: ['TWELVE? Both ends at once? Every time? I need a lie down.'], goal: 'Tell Dash' }], end: { tickets: 200 } },
];
export const quest = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
// Things for sale at the prize counter: everything not given by somebody, for tickets won at the stalls.
export const SHOP = [['hat', 'bowler', 60], ['hat', 'beret', 80], ['hat', 'cone', 80], ['hat', 'sailor', 100], ['hat', 'cap', 100], ['hat', 'flowers', 120], ['hat', 'pointed', 160], ['hat', 'tophat', 200], ['coat', 1, 80], ['coat', 2, 80], ['coat', 3, 100], ['coat', 4, 100], ['coat', 5, 140], ['coat', 6, 140], ['coat', 7, 120], ['coat', 8, 120], ['coat', 9, 160], ['coat', 10, 160]];
// What the twenty-four secrets hold: pages from the Fairkeeper's notebook, in the order you find them.
export const NOTES = ['Opening night. Eleven visitors, and it rained. The best evening of my life.', 'Everybody has a name. I mean to learn them all.', 'Barnaby\'s mother sang while she baked today. The whole queue hummed along.', 'A small mouse asked for a job. I said we had no jobs. She started anyway.', 'Lit the big lanterns for the first time. From up here it looks like somebody spilled a necklace.', 'Two children on the trapeze, seven years old, refusing to come down. I\'ve given them a wagon.', 'Fennimore planted something in the middle of the maze and won\'t say what. He whistles when he waters it.', 'The lighthouse was never meant to guide ships. It\'s so that people can find their way back to us.', 'Counted the takings. Terrible. Counted the visitors laughing. Lost count.', 'Bruno won the strongman\'s belt, and gave it to the child who came last.', 'Ottoline has finished the clock. It\'s one minute slow. I asked her to leave it.', 'Forty years tonight. Nobody noticed. I didn\'t mind. Then they all jumped out from behind the tent.', 'I know every step of this place in the dark.', 'A letter from the council. I put it in the drawer.', 'Another letter. A bigger drawer.', 'They want the land by the end of the year.', 'I haven\'t told them. Marguerite asked why I was counting the horses.', 'Edie and Tom came again. Fifty years. She still pretends not to hear him counting.', 'Told them. Nobody shouted. It would have been easier if they had shouted.', 'Where will they all go? Who\'ll know that Sol likes his tea with the bag left in?', 'The last night. I went up the tower to wind the clock. I put my hand on the minute hand, only to feel it.', 'It stopped. It was as easy as that.', 'They\'re all still here. Nobody has to say goodbye. Then why does it feel so quiet?', 'There\'s somebody new at the gate tonight. They keep looking up here. I think they can see me.'];
