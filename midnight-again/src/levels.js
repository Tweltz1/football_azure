// Every ride at the fair, drawn as a map. One letter is one 2 metre tile; the top row is furthest away.
//   #  fence      (space) water      .  floor      =  train track      P  where you start      X  the way out
// Everything else is explained in that ride's key:
//   plate   pressed while somebody stands on it. other:true only works for somebody who isn't you.
//   gate    open while every plate and lamp of its group (g) is on
//   bridge  boards that are there while group g is on, or during the seconds in `on`
//   flame   where the firefly lives. It rides with whoever touches it for `life` seconds, then flies home.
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
    hints: ['Stand on the brass plate. It holds the gate open.', 'When midnight comes, the night starts over. What you did stays behind.', 'Your echo is holding the gate. Go.'],
    key: K,
    map: ['#########', '####X####', '####A####', '#.......#', '#.......#', '#.1.....#', '#.......#', '#...P...#', '#########'],
  },
  {
    name: 'Somebody Else', time: 20, echoes: 1, look: 'tents',
    note: 'This lock has met you. It would like to meet somebody new.',
    hints: ['The violet plate ignores you and your echoes.', 'Watch the violet figure. When they hold the plate, go.'],
    key: K,
    map: ['#########', '####X####', '####A####', '##.....##', '#...#...#', '#.v.#...#', '#...#...#', '#...P...#', '#########'],
  },
  {
    name: 'The Mirror House', time: 20, echoes: 2, look: 'mirrors',
    note: 'Two of you went in. How many came out?',
    hints: ['Both plates at once. You have two echoes here.'],
    key: { ...K, 2: { t: 'plate', g: 1 } },
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#.###.###.#', '#1#.....#2#', '#.#.....#.#', '#.........#', '#####P#####', '###########'],
  },
  {
    name: 'Firefly Relay', time: 20, echoes: 2, life: 3.4, look: 'garden',
    note: 'It only trusts a hand for a few seconds.',
    hints: ['Carry the firefly as far as you can. It flies home when it gets bored.', 'Meet your echo on the way and take the firefly from their hands.'],
    key: K,
    map: ['###########', '#X.A.....L#', '#######.#.#', '#######.#.#', '#######.#.#', '#######...#', '#######.###', '#F........#', '#####P#####', '###########'],
  },
  {
    name: 'The Ghost Train', time: 22, echoes: 2, look: 'train', train: [4, 9.5, 15],
    note: 'It still keeps to the timetable. There are no passengers.',
    hints: ['Mind the track. The train sends you back to the entrance.', 'One echo for each plate.'],
    key: { ...K, 2: { t: 'plate', g: 2 }, B: { t: 'gate', g: 2 } },
    map: ['#########', '####X####', '####B####', '#.......#', '#.2...#.#', '####A####', '=========', '#.......#', '#.1.....#', '#...P...#', '#########'],
  },
  {
    name: 'The Vanishing Pier', time: 24, echoes: 2, look: 'pier',
    note: 'The pier is only here some of the time. So are you.',
    hints: ['The left boards come and go with the clock.', 'A stranger holds one plate. Your echoes do the rest.'],
    key: { ...K, 3: { t: 'plate', g: 1 }, 1: { t: 'plate', g: 2 }, c: { t: 'bridge', g: 2 }, b: { t: 'bridge', on: [[5, 8], [14, 17]] } },
    map: ['#########', '##X######', '##A######', '#...#...#', '#...#.3.#', '##b   c##', '##b   c##', '#.......#', '#v..P..1#', '#########'],
  },
  {
    name: 'Last Call at the Carousel', time: 22, echoes: 2, life: 2.2, look: 'carousel', train: [3.5, 9, 14.5],
    note: 'The horses remember every rider.',
    hints: ['The firefly has to cross the track before it gets bored.', 'Hand it over on the way, and leave somebody on the plate.'],
    key: K,
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#....L...1#', '##.#####.##', '===========', '#....#....#', '#.........#', '#F...P....#', '###########'],
  },
  {
    name: 'The Clock Tower', time: 26, echoes: 3, life: 2.6, look: 'tower', train: [5, 12, 19],
    note: 'Somebody is holding the hands of the clock. Go and see who.',
    hints: ['Two brass plates, one lamp, one stranger.', 'Three echoes. Give each of them one job.'],
    key: { ...K, 2: { t: 'plate', g: 1 } },
    map: ['###########', '#####X#####', '#####A#####', '#.........#', '#.##...##.#', '#1#..L..#2#', '#.##...##.#', '#.........#', '##.#####.##', '===========', '#....v....#', '#F...P....#', '###########'],
  },
];

export const hasStranger = (lv) => lv.map.some((r) => [...r].some((c) => lv.key[c]?.other));
