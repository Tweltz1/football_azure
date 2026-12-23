// Every ride at the fair, drawn as a map. One letter is one 2 metre tile; the top row is furthest away.
//   #  fence      (space) water      .  floor      =  train track      P  where you start      X  the way out
// Everything else is explained in that ride's key:
//   plate   pressed while somebody stands on it. other:true only works for somebody who isn't you.
//   gate    open while every plate and lamp of its group (g) is on
//   bridge  boards that are there while group g is on, or during the seconds in `on`
//   flame   where the firefly lives. It rides with whoever touches it for `life` seconds, then flies home.
//   can     on a plate or lamp: only a mask with that ability can work it. pass: only that ability gets through
//   lamp    bring the firefly here to switch group g on for the rest of the night
export const TILE = 2;
export const HZ = 10; // echo samples per second

const K = {
  1: { t: 'plate', g: 1 }, A: { t: 'gate', g: 1 }, v: { t: 'plate', g: 1, other: true },
  F: { t: 'flame' }, L: { t: 'lamp', g: 1 },
};

export const LEVELS = [
  {
    name: 'The Ticket Gate', time: 20, echoes: 1, look: 'gate',
    note: 'Somebody has to hold the gate open. That somebody can be you.',
    hints: ['Stand on the round plate. It holds the gate open.', 'The night starts again, and your echo does what you did last time.', 'Your echo is holding the gate open. Run through!'],
    key: K,
    map: ['#########', '####X####', '####A####', '#.......#', '#.......#', '#.1.....#', '#.......#', '#...P...#', '#########'],
  },
  {
    name: 'Somebody Else', time: 20, echoes: 1, look: 'tents',
    note: 'The violet lock won\'t open for you or your echoes. It needs another player.',
    hints: ['The violet plate won\'t work for you or your echoes. Somebody else has to stand on it.', 'The violet figure is another player\'s echo. When they stand on the plate, run through the gate.'],
    key: K,
    map: ['#########', '####X####', '####A####', '##.....##', '#...#...#', '#.v.#...#', '#...#...#', '#...P...#', '#########'],
  },
  {
    name: 'The Mirror House', time: 20, echoes: 2, look: 'mirrors',
    note: 'Two plates need to be held at the same time.',
    hints: ['Both plates have to be held at the same time. You can use two echoes.'],
    key: { ...K, 2: { t: 'plate', g: 1 } },
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#.###.###.#', '#1#.....#2#', '#.#.....#.#', '#.........#', '#####P#####', '###########'],
  },
  {
    name: 'Firefly Relay', time: 20, echoes: 2, life: 3.4, look: 'garden',
    note: 'A firefly only stays with you for a few seconds.',
    hints: ['Carry the firefly to the lamp. It only stays with you for a few seconds.', 'Pass it on! Have your echo carry it halfway, then take it from them.'],
    key: K,
    map: ['###########', '#X.A.....L#', '#######.#.#', '#######.#.#', '#######.#.#', '#######...#', '#######.###', '#F........#', '#####P#####', '###########'],
  },
  {
    name: 'The Ghost Train', time: 22, echoes: 2, look: 'train', train: [4, 9.5, 15],
    note: 'Watch out for the train.',
    hints: ['Watch out for the train. If it hits you, you go back to the start.', 'Use one echo for each plate.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, B: { t: 'gate', g: 2 } },
    map: ['#########', '####X####', '####B####', '#.......#', '#.2...#.#', '####A####', '=========', '#.......#', '#.1.....#', '#...P...#', '#########'],
  },
  {
    name: 'The Vanishing Pier', time: 24, echoes: 2, look: 'pier',
    note: 'Some of the boards come and go.',
    hints: ['The boards on the left come and go. Wait until they\'re there.', 'Another player\'s echo holds the violet plate. Your echoes hold the others.'],
    key: { ...K, 3: { t: 'plate', g: 1 }, 1: { t: 'plate', g: 2 }, c: { t: 'bridge', g: 2 }, b: { t: 'bridge', on: [[5, 8], [14, 17]] } },
    map: ['#########', '##X######', '##A######', '#...#...#', '#...#.3.#', '##b   c##', '##b   c##', '#.......#', '#v..P..1#', '#########'],
  },
  {
    name: 'Last Call at the Carousel', time: 22, echoes: 2, life: 2.2, look: 'carousel', train: [3.5, 9, 14.5],
    note: 'Carry a firefly past the carousel horses.',
    hints: ['Carry the firefly across the track to the lamp before it flies off.', 'Pass it to your echo on the way, and leave another echo on the plate.'],
    key: K,
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#....L...1#', '##.#####.##', '===========', '#....#....#', '#.........#', '#F...P....#', '###########'],
  },
  {
    name: 'The Clock Tower', time: 26, echoes: 3, life: 2.6, look: 'tower', train: [5, 12, 19],
    note: 'Mr. Vane is at the top, holding the clock still.',
    hints: ['You need two plates held, one lamp lit, and another player\'s echo on the violet plate.', 'You have three echoes. Give each one a job.'],
    key: { ...K, 2: { t: 'plate', g: 1 } },
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#.##...##.#', '#1#..L..#2#', '#.##...##.#', '#.........#', '##.#####.##', '===========', '#....v....#', '#F...P....#', '###########'],
  },
  // ---- The second half of the fair (opened by the story, see world/story.js) ----
  {
    name: 'The Center Ring', time: 24, echoes: 3, look: 'ring',
    note: 'There are four jobs, and you only have three echoes.',
    hints: ['The left plate opens the left room. The plate in there opens the right room.', 'Your first echo can do two jobs. Hold the left plate until somebody is through, then run to the right plate.', 'The last door needs the plate in the right room and the plate at the front right.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 3 }, 4: { t: 'plate', g: 3 }, B: { t: 'gate', g: 2 }, C: { t: 'gate', g: 3 } },
    map: ['###########', '#####X#####', '#####C#####', '#...#.#...#', '#.2.A.B.3.#', '#...#.#...#', '#####.#####', '#.........#', '#1.......4#', '#....P....#', '###########'],
  },
  {
    name: 'Two Wagons', time: 22, echoes: 3, look: 'wagon',
    note: 'Each side opens the doors for the other.',
    hints: ['The plate on each side opens a gate on the other side.', 'Go left, then right, then left. Leave an echo on every plate.', 'Everybody is in place. Go up the right side.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 3 }, B: { t: 'gate', g: 2 }, C: { t: 'gate', g: 3 } },
    map: ['#########', '######X##', '##3###C##', '##.###.##', '##B###2##', '##.###.##', '##1###A##', '##.....##', '##..P..##', '#########'],
  },
  {
    name: 'The Lily Walk', time: 24, echoes: 2, life: 2.6, look: 'pond',
    note: 'Cross the pond while the boards are there.',
    hints: ['The boards over the pond come and go.', 'Pass the firefly to your echo, and cross the pond while the boards are there.'],
    key: { ...K, b: { t: 'bridge', on: [[6, 9.5], [14, 17.5]] } },
    map: ['#############', '#X.A....L...#', '#########.###', '#########b###', '#########b###', '#########.###', '#F..........#', '######P######', '#############'],
  },
  {
    name: 'Night Shift', time: 24, echoes: 3, look: 'train', train: [3.5, 7.5, 11.5, 15.5],
    note: 'Two gates, two sides, and a lot of trains.',
    hints: ['The front plates open one gate each. The way out is on the right.', 'Your first echo can hold the left plate, then cross over and hold the right one.', 'Send one echo to each back plate. Go right after a train has passed.'],
    key: { ...K, 3: { t: 'plate', g: 2 }, D: { t: 'gate', g: 2 }, 2: { t: 'plate', g: 3 }, 4: { t: 'plate', g: 3 }, B: { t: 'gate', g: 3 } },
    map: ['###########', '#######X###', '#######B###', '#.2.#.....#', '#...#....4#', '###A###D###', '===========', '#.........#', '#.........#', '#1...P...3#', '###########'],
  },
  {
    name: 'Low Tide', time: 26, echoes: 3, look: 'pier',
    note: 'There are four jobs, and you only have three echoes.',
    hints: ['Each front plate opens the bridge on the far side.', 'An echo can open one bridge first, then cross the other one.', 'Both back plates have to be held to open the way out.'],
    key: { ...K, 2: { t: 'plate', g: 1 }, 3: { t: 'plate', g: 2 }, 4: { t: 'plate', g: 3 }, d: { t: 'bridge', g: 2 }, c: { t: 'bridge', g: 3 }, b: { t: 'bridge', on: [[8, 11], [16, 19]] } },
    map: ['###########', '#####X#####', '#####A#####', '#...b.b...#', '#.1.   .2.#', '#...   ...#', '##c#   #d##', '##c#   #d##', '#.........#', '#3...P...4#', '###########'],
  },
  {
    name: 'The Doorman', time: 22, echoes: 1, look: 'mirrors',
    note: 'One echo, three doors.',
    hints: ['Each plate opens one door in the corridor.', 'Hold each plate long enough for somebody to walk to the next door.', 'Now follow the doors as your echo opens them. Don\'t stop!'],
    key: { 1: { t: 'plate', g: 1 }, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 3 }, A: { t: 'gate', g: 1 }, B: { t: 'gate', g: 2 }, C: { t: 'gate', g: 3 } },
    map: ['###########', '#X.C......#', '#########.#', '#......B..#', '#.#########', '#..A......#', '#######.###', '#.........#', '#.1..2..3.#', '#....P....#', '###########'],
  },
  {
    name: 'Behind the Face', time: 26, echoes: 3, life: 3.2, look: 'tower',
    note: 'It\'s a long way to carry a firefly.',
    hints: ['Somebody has to hold the door open while the firefly goes through.', 'Use three of you to pass the firefly, and one to hold the door.'],
    key: { ...K, B: { t: 'gate', g: 2 }, L: { t: 'lamp', g: 2 } },
    map: ['###########', '#X.B......#', '#########.#', '#L........#', '#.#########', '#...A.....#', '#########.#', '#F........#', '#1...P....#', '###########'],
  },
  {
    name: 'Yours Truly', time: 26, echoes: 4, look: 'tower', train: [7.5, 14.5, 21.5],
    note: 'Five plates, four echoes, and every one of them is you.',
    hints: ['Each front corner opens the gate on its own side.', 'One echo can hold a corner until somebody is through, then move to the middle plate.', 'Both back plates and the middle one open the way out. Cross the boards first, then the track.'],
    key: { ...K, 3: { t: 'plate', g: 1 }, 4: { t: 'plate', g: 2 }, C: { t: 'gate', g: 2 }, 1: { t: 'plate', g: 3 }, 2: { t: 'plate', g: 3 }, 5: { t: 'plate', g: 3 }, B: { t: 'gate', g: 3 }, b: { t: 'bridge', on: [[2.5, 6], [10, 13], [18, 21]] } },
    map: ['###########', '#####X#####', '#####B#####', '#1.......2#', '###A###C###', '===========', '#.........#', '##b#####b##', '##b#####b##', '#....5....#', '#3...P...4#', '###########'],
  },
  // ---- Rides that lend you masks. An echo keeps the mask it was wearing ----
  {
    name: 'Borrowed Faces', time: 22, echoes: 3, look: 'mirrors', masks: [4, 3, 1],
    note: 'Swap masks inside, and work out who goes first.',
    hints: ['The strong mask can press the heavy plate, the small one fits through the hole, and the rabbit can jump the hurdle.', 'Your echo keeps the mask it had on. Change your mask, and go again.', 'Bear first, then the cat, then the rabbit. Each one opens the way for the next.'],
    key: { ...K, 1: { t: 'plate', g: 1, can: 'strong' }, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 3 }, B: { t: 'gate', g: 2 }, C: { t: 'gate', g: 3 }, h: { t: 'pass', can: 'squeeze' }, j: { t: 'pass', can: 'leap' } },
    map: ['###########', '#####X#####', '#####C#####', '#.........#', '#h###.###j#', '#.###.###B#', '#2###A###3#', '#####.#####', '#.........#', '#.1..P....#', '###########'],
  },
  {
    name: 'Hop and Glow', time: 24, echoes: 3, look: 'garden', masks: [1, 5, 4],
    note: 'The bear lets the rabbit in, and the rabbit lets the moth in.',
    hints: ['The bear\'s heavy plate opens the rabbit\'s path. The rabbit\'s plate opens the moth\'s path.', 'The lamp stays lit. The bear has to move to the other plate once the rabbit is through.', 'Bear, rabbit, moth. Then run for the way out.'],
    key: { ...K, 2: { t: 'plate', g: 1, can: 'strong' }, 1: { t: 'plate', g: 2 }, D: { t: 'gate', g: 2 }, L: { t: 'lamp', g: 3, can: 'glow' }, 4: { t: 'plate', g: 3 }, C: { t: 'gate', g: 3 }, j: { t: 'pass', can: 'leap' } },
    map: ['###########', '#####X#####', '#####C#####', '#...#.#...#', '#.L.#.#.1.#', '#...#.#...#', '#D###.###j#', '#.###.###A#', '#.........#', '#.2..P..4.#', '###########'],
  },
  {
    name: 'After You', time: 22, echoes: 2, look: 'wagon', masks: [3, 4, 1],
    note: 'The cat goes first, then the bear, then the rabbit.',
    hints: ['Send the cat first. It\'s the smallest.', 'Then the bear. It\'s the strongest.', 'Only the rabbit can make the last jump, so be the rabbit at the end.'],
    key: { ...K, 2: { t: 'plate', g: 2, can: 'strong' }, B: { t: 'gate', g: 2 }, h: { t: 'pass', can: 'squeeze' }, j: { t: 'pass', can: 'leap' } },
    map: ['###########', '#####X#####', '#####j#####', '#####B#####', '#.........#', '#.2.......#', '#####A#####', '#.........#', '#....P...h#', '#########1#', '###########'],
  },
  {
    name: 'The Whole Company', time: 24, echoes: 4, look: 'ring', masks: [2, 3, 4, 5], train: [5, 11, 17],
    note: 'Five actors, and they need each other.',
    hints: ['The bear opens the gate by the track for everybody else.', 'Some boards can only be seen by the owl. The owl\'s plate opens the gate behind the cat\'s hole.', 'Bear, owl, cat, moth. Then run for the way out.'],
    key: { ...K, 3: { t: 'plate', g: 1, can: 'strong' }, 1: { t: 'plate', g: 2 }, D: { t: 'gate', g: 2 }, 2: { t: 'plate', g: 3 }, L: { t: 'lamp', g: 3, can: 'glow' }, C: { t: 'gate', g: 3 }, h: { t: 'pass', can: 'squeeze' }, s: { t: 'pass', can: 'sight' } },
    map: ['#############', '######X######', '######C######', '#L..........#', '#s####.####h#', '#s####.####D#', '#1####.####2#', '######A######', '=============', '#...........#', '#.3...P.....#', '#############'],
  },
];

export const hasStranger = (lv) => lv.map.some((r) => [...r].some((c) => lv.key[c]?.other));
