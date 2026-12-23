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
    note: 'Nobody has left the fair since 11:59.',
    hints: ['Stand on the round plate. It holds the gate open.', 'The night starts again, and your echo does what you did last time.', 'Your echo is holding the gate open. Run through!'],
    key: K,
    map: ['#########', '####X####', '####A####', '#.......#', '#.......#', '#.1.....#', '#.......#', '#...P...#', '#########'],
  },
  {
    name: 'Somebody Else', time: 20, echoes: 1, look: 'tents',
    note: 'This lock has met you. It would like to meet somebody new.',
    hints: ['The violet plate won\'t work for you or your echoes. Somebody else has to stand on it.', 'The violet figure is another player\'s echo. When they stand on the plate, run through the gate.'],
    key: K,
    map: ['#########', '####X####', '####A####', '##.....##', '#...#...#', '#.v.#...#', '#...#...#', '#...P...#', '#########'],
  },
  {
    name: 'The Mirror House', time: 20, echoes: 2, look: 'mirrors',
    note: 'Two of you went in. How many came out?',
    hints: ['Both plates have to be held at the same time. You can use two echoes.'],
    key: { ...K, 2: { t: 'plate', g: 1 } },
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#.###.###.#', '#1#.....#2#', '#.#.....#.#', '#.........#', '#####P#####', '###########'],
  },
  {
    name: 'Firefly Relay', time: 20, echoes: 2, life: 3.4, look: 'garden',
    note: 'It only trusts a hand for a few seconds.',
    hints: ['Carry the firefly to the lamp. It only stays with you for a few seconds.', 'Pass it on! Have your echo carry it halfway, then take it from them.'],
    key: K,
    map: ['###########', '#X.A.....L#', '#######.#.#', '#######.#.#', '#######.#.#', '#######...#', '#######.###', '#F........#', '#####P#####', '###########'],
  },
  {
    name: 'The Ghost Train', time: 22, echoes: 2, look: 'train', train: [4, 9.5, 15],
    note: 'It still keeps to the timetable. There are no passengers.',
    hints: ['Watch out for the train. If it hits you, you go back to the start.', 'Use one echo for each plate.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, B: { t: 'gate', g: 2 } },
    map: ['#########', '####X####', '####B####', '#.......#', '#.2...#.#', '####A####', '=========', '#.......#', '#.1.....#', '#...P...#', '#########'],
  },
  {
    name: 'The Vanishing Pier', time: 24, echoes: 2, look: 'pier',
    note: 'The pier is only here some of the time. So are you.',
    hints: ['The boards on the left come and go. Wait until they\'re there.', 'Another player\'s echo holds the violet plate. Your echoes hold the others.'],
    key: { ...K, 3: { t: 'plate', g: 1 }, 1: { t: 'plate', g: 2 }, c: { t: 'bridge', g: 2 }, b: { t: 'bridge', on: [[5, 8], [14, 17]] } },
    map: ['#########', '##X######', '##A######', '#...#...#', '#...#.3.#', '##b   c##', '##b   c##', '#.......#', '#v..P..1#', '#########'],
  },
  {
    name: 'Last Call at the Carousel', time: 22, echoes: 2, life: 2.2, look: 'carousel', train: [3.5, 9, 14.5],
    note: 'The horses remember every rider.',
    hints: ['Carry the firefly across the track to the lamp before it flies off.', 'Pass it to your echo on the way, and leave another echo on the plate.'],
    key: K,
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#....L...1#', '##.#####.##', '===========', '#....#....#', '#.........#', '#F...P....#', '###########'],
  },
  {
    name: 'The Clock Tower', time: 26, echoes: 3, life: 2.6, look: 'tower', train: [5, 12, 19],
    note: 'Somebody is holding the hands of the clock. Go and see who.',
    hints: ['You need two plates held, one lamp lit, and another player\'s echo on the violet plate.', 'You have three echoes. Give each one a job.'],
    key: { ...K, 2: { t: 'plate', g: 1 } },
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#.##...##.#', '#1#..L..#2#', '#.##...##.#', '#.........#', '##.#####.##', '===========', '#....v....#', '#F...P....#', '###########'],
  },
  // ---- The second half of the fair (opened by the story, see world/story.js) ----
  {
    name: 'The Centre Ring', time: 22, echoes: 3, look: 'ring',
    note: 'The show needs a full cast. Luckily, there is plenty of you.',
    hints: ['The plate near you opens both side doors.', 'Leave one echo here, and one on the plate at each side.', 'All three plates are held. Run for the way out!'],
    key: { ...K, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 2 }, B: { t: 'gate', g: 2 } },
    map: ['###########', '#####X#####', '#####B#####', '#...#.#...#', '#.2.A.A.3.#', '#...#.#...#', '#####.#####', '#.........#', '#....1....#', '#....P....#', '###########'],
  },
  {
    name: 'Two Wagons', time: 22, echoes: 3, look: 'wagon',
    note: 'They only open doors for each other.',
    hints: ['The plate on each side opens a gate on the other side.', 'Go left, then right, then left. Leave an echo on every plate.', 'Everybody is in place. Go up the right side.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 3 }, B: { t: 'gate', g: 2 }, C: { t: 'gate', g: 3 } },
    map: ['#########', '######X##', '##3###C##', '##.###.##', '##B###2##', '##.###.##', '##1###A##', '##.....##', '##..P..##', '#########'],
  },
  {
    name: 'The Lily Walk', time: 24, echoes: 2, life: 2.6, look: 'pond',
    note: 'The path is only as steady as the clock.',
    hints: ['The boards over the pond come and go.', 'Pass the firefly to your echo, and cross the pond while the boards are there.'],
    key: { ...K, b: { t: 'bridge', on: [[6, 9.5], [14, 17.5]] } },
    map: ['#############', '#X.A....L...#', '#########.###', '#########b###', '#########b###', '#########.###', '#F..........#', '######P######', '#############'],
  },
  {
    name: 'Night Shift', time: 24, echoes: 3, look: 'train', train: [3.5, 7.5, 11.5, 15.5],
    note: 'More trains tonight than there were ever passengers.',
    hints: ['The trains come more often here. Count the seconds between them.', 'Put one echo by the gate, and one on each side of the track.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 2 }, B: { t: 'gate', g: 2 } },
    map: ['###########', '#####X#####', '#####B#####', '#.......2.#', '#.........#', '###A###A###', '===========', '#.........#', '#.........#', '#1...P...3#', '###########'],
  },
  {
    name: 'Low Tide', time: 26, echoes: 3, look: 'pier',
    note: 'Four jobs, three echoes. Somebody is working double.',
    hints: ['Each front plate opens the bridge on the far side.', 'An echo can open one bridge first, then cross the other one.', 'Both back plates have to be held to open the way out.'],
    key: { ...K, 2: { t: 'plate', g: 1 }, 3: { t: 'plate', g: 2 }, 4: { t: 'plate', g: 3 }, d: { t: 'bridge', g: 2 }, c: { t: 'bridge', g: 3 }, b: { t: 'bridge', on: [[8, 11], [16, 19]] } },
    map: ['###########', '#####X#####', '#####A#####', '#...b.b...#', '#.1.   .2.#', '#...   ...#', '##c#   #d##', '##c#   #d##', '#.........#', '#3...P...4#', '###########'],
  },
  {
    name: 'The Doorman', time: 22, echoes: 1, look: 'mirrors',
    note: 'One echo. Three doors. Good manners.',
    hints: ['Each plate opens one door in the corridor.', 'Hold each plate long enough for somebody to walk to the next door.', 'Now follow the doors as your echo opens them. Don\'t stop!'],
    key: { 1: { t: 'plate', g: 1 }, 2: { t: 'plate', g: 2 }, 3: { t: 'plate', g: 3 }, A: { t: 'gate', g: 1 }, B: { t: 'gate', g: 2 }, C: { t: 'gate', g: 3 } },
    map: ['###########', '#X.C......#', '#########.#', '#......B..#', '#.#########', '#..A......#', '#######.###', '#.........#', '#.1..2..3.#', '#....P....#', '###########'],
  },
  {
    name: 'Behind the Face', time: 26, echoes: 3, life: 3.2, look: 'tower',
    note: 'A very long corridor, and a very small light.',
    hints: ['Somebody has to hold the door open while the firefly goes through.', 'Use three of you to pass the firefly, and one to hold the door.'],
    key: { ...K, B: { t: 'gate', g: 2 }, L: { t: 'lamp', g: 2 } },
    map: ['###########', '#X.B......#', '#########.#', '#L........#', '#.#########', '#...A.....#', '#########.#', '#F........#', '#1...P....#', '###########'],
  },
  {
    name: 'Yours Truly', time: 26, echoes: 4, look: 'tower', train: [7.5, 14.5, 21.5],
    note: 'Everybody here is you. Be kind.',
    hints: ['There are four plates, so use four echoes.', 'Cross the boards first, then the track. The timing is the same every night.'],
    key: { ...K, 2: { t: 'plate', g: 1 }, 3: { t: 'plate', g: 1 }, 4: { t: 'plate', g: 1 }, b: { t: 'bridge', on: [[2.5, 6], [10, 13], [18, 21]] } },
    map: ['###########', '#####X#####', '#####A#####', '#1.......2#', '###.###.###', '===========', '#.........#', '##b#####b##', '##b#####b##', '#.........#', '#3...P...4#', '###########'],
  },
  // ---- Rides that lend you masks. An echo keeps the mask it was wearing ----
  {
    name: 'Borrowed Faces', time: 20, echoes: 2, look: 'mirrors', masks: [4, 3],
    note: 'Leave your face at the door. Take one of ours.',
    hints: ['Only a strong mask can press the heavy plate. Only a small mask fits through the hole.', 'Your echo keeps the mask it had on. Change your mask, and go again.', 'Bear on the heavy plate, cat through the hole. Then run out.'],
    key: { ...K, 1: { t: 'plate', g: 1, can: 'strong' }, 2: { t: 'plate', g: 1 }, h: { t: 'pass', can: 'squeeze' } },
    map: ['#########', '####X####', '####A####', '#.......#', '#h##.####', '#2##.####', '####.####', '#.......#', '#.1.P...#', '#########'],
  },
  {
    name: 'Hop and Glow', time: 22, echoes: 3, look: 'garden', masks: [1, 5, 4],
    note: 'Three talents, one of you.',
    hints: ['The rabbit can jump the hurdle. The moth can light the dark lamp.', 'Give each echo the right mask for its job.', 'The lamp stays lit, but somebody has to stay on the plates.'],
    key: { ...K, 1: { t: 'plate', g: 1 }, 2: { t: 'plate', g: 1, can: 'strong' }, L: { t: 'lamp', g: 1, can: 'glow' }, j: { t: 'pass', can: 'leap' } },
    map: ['###########', '#####X#####', '#####A#####', '#...#.#...#', '#.L.#.#.1.#', '#...#.#...#', '#.###.###j#', '#.........#', '#..2.P....#', '###########'],
  },
  {
    name: 'After You', time: 22, echoes: 2, look: 'wagon', masks: [3, 4, 1],
    note: 'The cat lets in the bear, the bear lets out the rabbit.',
    hints: ['Send the cat first. It\'s the smallest.', 'Then the bear. It\'s the strongest.', 'Only the rabbit can make the last jump, so be the rabbit at the end.'],
    key: { ...K, 2: { t: 'plate', g: 2, can: 'strong' }, B: { t: 'gate', g: 2 }, h: { t: 'pass', can: 'squeeze' }, j: { t: 'pass', can: 'leap' } },
    map: ['###########', '#####X#####', '#####j#####', '#####B#####', '#.........#', '#.2.......#', '#####A#####', '#.........#', '#....P...h#', '#########1#', '###########'],
  },
  {
    name: 'The Whole Company', time: 24, echoes: 4, look: 'ring', masks: [2, 3, 4, 5], train: [5, 11, 17],
    note: 'Everybody on stage. You first. And second. And third.',
    hints: ['Some boards can only be seen by the owl.', 'There are four jobs, for four masks and four echoes.', 'Owl, cat, bear, moth. Then run for the way out.'],
    key: { ...K, 1: { t: 'plate', g: 1 }, 2: { t: 'plate', g: 1 }, 3: { t: 'plate', g: 1, can: 'strong' }, L: { t: 'lamp', g: 1, can: 'glow' }, h: { t: 'pass', can: 'squeeze' }, s: { t: 'pass', can: 'sight' } },
    map: ['#############', '######X######', '######A######', '#...........#', '#s####.####h#', '#s####.####h#', '#1####.####2#', '######.######', '=============', '#...........#', '#.3...P...L.#', '#############'],
  },
];

export const hasStranger = (lv) => lv.map.some((r) => [...r].some((c) => lv.key[c]?.other));
