// The Hearthreach soundtrack: original folk tunes written for this game.
// See sequencer.js for how the notation reads.

export const TUNES = {
  // Calm: the starting village.
  brookhollow: {
    name: 'Brookhollow Morning', mood: 'calm', bpm: 186, bar: 6, wet: 0.34,
    comp: 'slowjig', compInst: 'guitar', drums: 'none',
    sections: {
      A: {
        melody: 'd5:2 a4:1 ^d5:2 e5:1 | f#5:3 e5:2 d5:1 | e5:2 c#5:1 a4:2 b4:1 | c#5:3 a4:3 | d5:2 a4:1 ^d5:2 e5:1 | f#5:2 g5:1 a5:2 f#5:1 | g5:2 e5:1 c#5:2 e5:1 | d5:3 r:3',
        chords: 'D:6 D:6 A:6 A:6 D:6 D:3 G:3 A:6 D:6',
      },
      B: {
        melody: 'f#5:2 a5:1 a5:2 f#5:1 | g5:2 b5:1 b5:2 g5:1 | f#5:2 a5:1 a5:2 f#5:1 | e5:3 e5:2 a4:1 | f#5:2 a5:1 a5:2 b5:1 | a5:2 f#5:1 d5:2 e5:1 | f#5:2 e5:1 d5:2 c#5:1 | d5:6',
        chords: 'D:6 G:6 D:6 A:6 D:6 Bm:6 D:3 A:3 D:6',
      },
    },
    form: [
      { s: 'A', lead: 'flute', vel: 0.7 },
      { s: 'A', lead: 'flute', drums: 'soft', vel: 0.75 },
      { s: 'B', lead: 'fiddle', drums: 'soft', vel: 0.65 },
      { s: 'B', lead: 'flute', double: 'harp', doubleOct: -1, drums: 'soft', vel: 0.75 },
    ],
  },

  // Upbeat: Harlow farmland.
  harlow: {
    name: 'Harlow Fields', mood: 'upbeat', bpm: 110, bar: 4, swing: 0.14, wet: 0.26, leadGain: 1.3, compGain: 0.65,
    comp: 'reel', compInst: 'banjo', drums: 'reel',
    sections: {
      A: {
        melody: 'd5:.5 g5 g5 a5 b5:1 a5:.5 g5 | e5:.5 c5 e5 g5 e5:1 d5:.5 c5 | d5:.5 b4 d5 g5 b5:1 a5:.5 g5 | a5:.5 f#5 d5 f#5 a5:2 | d5:.5 g5 g5 a5 b5:1 a5:.5 g5 | e5:.5 g5 c6 b5 a5:1 g5:.5 e5 | d5:.5 f#5 a5 f#5 g5 e5 f#5 d5 | g5:2 r:2',
        chords: 'G:4 C:4 G:4 D:4 G:4 C:4 D:4 G:4',
      },
      B: {
        melody: 'e6:.5 d6 c6 b5 c6:1 g5 | b5:.5 a5 g5 a5 b5:1 d5 | c6:.5 b5 a5 b5 c6:1 e6 | d6:.5 c6 b5 a5 f#5:2 | e6:.5 d6 c6 b5 c6:1 g5 | b5:.5 a5 g5 b5 d6:1 b5 | a5:.5 g5 f#5 g5 a5 c6 b5 a5 | g5:2 r:2',
        chords: 'C:4 G:4 Am:4 D:4 C:4 G:4 D:4 G:4',
      },
    },
    form: [
      { s: 'A', lead: 'fiddle' },
      { s: 'A', lead: 'accordion', compInst: 'guitar', vel: 0.7 },
      { s: 'B', lead: 'fiddle' },
      { s: 'B', lead: 'fiddle', double: 'flute', doubleOct: 0 },
    ],
  },

  // Intense: fighting.
  battle: {
    name: 'Steel and Thistle', mood: 'intense', bpm: 150, bar: 4, wet: 0.22, leadGain: 1.5, compGain: 0.5, drumGain: 0.7,
    comp: 'drive', compInst: 'guitar', drums: 'battle',
    sections: {
      A: {
        melody: 'e5:.5 b4 e5 g5 b5 g5 e5 g5 | f#5 d5 a4 d5 f#5 a5 f#5 d5 | e5 b4 e5 g5 b5 c6 b5 a5 | b5 a5 g5 f#5 d#5:1 b4:1 | e5:.5 b4 e5 g5 b5 g5 e5 g5 | c6 b5 a5 g5 e5 g5 c6 e6 | d6 c6 b5 a5 f#5 d5 f#5 a5 | b5:1 g5:.5 f#5 e5:2',
        chords: 'Em:4 D:4 Em:4 B7:4 Em:4 C:4 D:4 Em:4',
      },
      B: {
        melody: 'e6:1 c6:.5 e6 d6:1 b5:1 | c6:.5 b5 a5 f#5 d5 f#5 a5 c6 | b5:1 g5:.5 b5 e6:1 b5:1 | a5:.5 g5 f#5 e5 d#5 f#5 b5 d#6 | e6:1 c6:.5 e6 d6:1 b5:1 | a5:.5 b5 c6 a5 f#5 g5 a5 f#5 | e5 a5 c6 e6 d#6 b5 f#5 d#5 | e5:2 b4:1 r:1',
        chords: 'C:4 D:4 Em:4 B:4 C:4 D:4 Am:2 B:2 Em:4',
      },
    },
    form: [
      { s: 'A', lead: 'fiddle', vel: 0.8 },
      { s: 'A', lead: 'fiddle', double: 'horn', doubleOct: -1, vel: 0.8 },
      { s: 'B', lead: 'fiddle', double: 'fiddle', doubleOct: -1, vel: 0.8 },
      { s: 'B', lead: 'fiddle', double: 'horn', doubleOct: -1, vel: 0.85 },
    ],
  },
  // Calm: open Mirrormere valley.
  mirrormere: {
    name: 'Mirrormere Meadows', mood: 'calm', bpm: 96, bar: 3, wet: 0.38,
    comp: 'arp', compInst: 'harp', arpStep: 0.5, drums: 'none',
    sections: {
      A: { melody: 'b4:1 d5 g5 | f#5:2 e5:1 | d5:2 b4:1 | c5:3 | a4:1 c5 e5 | d5:2 b4:1 | a4:1 b4 c5 | a4:3', chords: 'G:3 D:3 G:3 C:3 Am:3 G:3 D7:3 D:3' },
      B: { melody: 'd5:1 g5 b5 | a5:2 g5:1 | e5:2 g5:1 | d5:3 | c5:1 e5 a5 | g5:2 b4:1 | a4:1 d5 f#5 | g5:3', chords: 'G:3 D:3 C:3 G:3 Am:3 G:3 D:3 G:3' },
    },
    form: [{ s: 'A', lead: 'flute', vel: 0.7 }, { s: 'B', lead: 'flute', vel: 0.7 }, { s: 'A', lead: 'fiddle', vel: 0.55, drums: 'waltz' }, { s: 'B', lead: 'flute', double: 'harp', doubleOct: 0, vel: 0.7, drums: 'waltz' }],
  },

  // Calm: the Lantern Isle training island.
  lantern: {
    name: 'Lantern Isle', mood: 'calm', bpm: 84, bar: 4, wet: 0.42,
    comp: 'arp', compInst: 'harp', arpStep: 0.5, drums: 'none',
    sections: {
      A: { melody: 'e5:1.5 d5:.5 c5:1 g4:1 | a4:1.5 c5:.5 d5:2 | e5:1.5 g5:.5 f5:1 e5:1 | d5:4 | e5:1.5 d5:.5 c5:1 g4:1 | a4:1.5 c5:.5 f5:2 | e5:1 d5 c5 d5 | c5:4', chords: 'C:4 F:2 G:2 C:4 G:4 C:4 F:4 C:2 G:2 C:4' },
      B: { melody: 'g5:1.5 a5:.5 g5:1 e5:1 | f5:1.5 g5:.5 a5:2 | g5:1 e5 d5 c5 | d5:4 | e5:1.5 f5:.5 g5:1 c6:1 | a5:1.5 g5:.5 f5:2 | e5:1 d5 e5 d5 | c5:4', chords: 'C:4 F:4 C:4 G:4 C:4 F:4 C:2 G:2 C:4' },
    },
    form: [{ s: 'A', lead: 'flute', vel: 0.65 }, { s: 'B', lead: 'flute', vel: 0.7 }, { s: 'A', lead: 'bell', vel: 0.7 }, { s: 'B', lead: 'flute', double: 'bell', doubleOct: 1, vel: 0.65 }],
  },

  // Upbeat: Harlow town market.
  harlowtown: {
    name: 'Harvest Market', mood: 'upbeat', bpm: 120, bar: 4, swing: 0.08, wet: 0.24, leadGain: 1.25, compGain: 0.65,
    comp: 'reel', compInst: 'guitar', drums: 'reel',
    sections: {
      A: { melody: 'e5:.5 a5 a5 a5 a5:1 c#6:1 | b5:.5 a5 g#5 a5 b5:2 | d5:.5 b5 b5 b5 b5:1 d6:1 | c#6:.5 b5 a5 b5 c#6:2 | e5:.5 a5 a5 a5 a5:1 c#6:1 | e6:.5 d6 c#6 b5 a5:1 f#5:1 | e5:.5 g#5 b5 d6 c#6:1 b5:1 | a5:2 r:2', chords: 'A:4 E:4 E7:4 A:4 A:4 D:4 E:4 A:4' },
      B: { melody: 'c#6:1 a5 e5 a5 | d6:1 b5 f#5 b5 | c#6:.5 d6 e6 c#6 a5:1 c#6:1 | b5:4 | c#6:1 a5 e5 a5 | d6:1 b5 f#5 d6 | c#6:.5 b5 a5 g#5 b5:1 e5:1 | a5:2 r:2', chords: 'A:4 D:4 A:4 E:4 A:4 D:4 E:4 A:4' },
    },
    form: [{ s: 'A', lead: 'accordion', oct: -1 }, { s: 'A', lead: 'fiddle', double: 'accordion', doubleOct: -1, compInst: 'banjo' }, { s: 'B', lead: 'accordion', oct: -1 }, { s: 'B', lead: 'fiddle', double: 'flute', doubleOct: 0, compInst: 'banjo' }],
  },

  // Calm but cold and lonely: Cragholt highlands.
  cragholt: {
    name: 'Cragholt Snows', mood: 'calm', bpm: 66, bar: 4, wet: 0.48, bassDur: 3,
    comp: 'pad', drums: 'none',
    sections: {
      A: { melody: 'e5:2 f#5:1 g5:1 | a5:3 g5:1 | f#5:2 d5:1 e5:1 | f#5:4 | e5:2 f#5:1 g5:1 | b5:2 a5:1 g5:1 | f#5:1 e5 d5 f#5 | e5:4', chords: 'Em:4 A:4 D:4 D:4 Em:4 Em:2 A:2 D:4 Em:4' },
      B: { melody: 'b5:2 c#6:1 d6:1 | e6:3 d6:1 | c#6:2 b5:1 a5:1 | b5:4 | g5:2 a5:1 b5:1 | d6:2 c#6:1 a5:1 | b5:1 a5 f#5 d5 | e5:4', chords: 'Em:4 A:4 A:4 Em:4 G:4 D:2 A:2 D:4 Em:4' },
    },
    form: [{ s: 'A', lead: 'fiddle', vel: 0.6 }, { s: 'B', lead: 'fiddle', vel: 0.6 }, { s: 'A', lead: 'lowwhistle', oct: -1, vel: 0.75 }, { s: 'B', lead: 'fiddle', double: 'harp', doubleOct: -1, vel: 0.6 }],
  },

  // Steady and sturdy: Cragholt mining town.
  forge: {
    name: 'The Mountain Forge', mood: 'steady', bpm: 100, bar: 4, wet: 0.3, leadGain: 1.3, compGain: 0.6,
    comp: 'march', compInst: 'guitar', drums: 'forge',
    sections: {
      A: { melody: 'a4:.5 a4 c5 e5 a5:1 g5:1 | e5:.5 d5 c5 d5 e5:2 | g5:.5 g5 e5 g5 c6:1 b5:1 | a5:.5 g5 e5 d5 e5:2 | a4:.5 a4 c5 e5 a5:1 c6:1 | b5:.5 a5 g5 e5 d5:1 g5:1 | e5:.5 d5 c5 b4 c5:1 b4:1 | a4:2 e4:2', chords: 'Am:4 Am:4 C:4 Am:4 Am:4 G:4 Am:2 E:2 Am:4' },
      B: { melody: 'c6:1 b5:.5 a5 g5:1 e5:1 | f5:1 e5:.5 d5 c5:2 | d5:1 e5:.5 f5 g5:1 c6:1 | b5:4 | c6:1 b5:.5 a5 g5:1 e5:1 | f5:1 a5:.5 g5 f5:1 d5:1 | e5:1 c5:.5 b4 a4:1 g#4:1 | a4:4', chords: 'C:4 F:4 G:4 E:4 C:4 F:2 Dm:2 Am:2 E:2 Am:4' },
    },
    form: [{ s: 'A', lead: 'fiddle' }, { s: 'A', lead: 'accordion', vel: 0.7 }, { s: 'B', lead: 'fiddle', double: 'horn', doubleOct: -1 }, { s: 'B', lead: 'fiddle' }],
  },

  // Calm: Saltreach coast.
  saltreach: {
    name: 'Saltreach Tide', mood: 'calm', bpm: 150, bar: 6, wet: 0.46,
    comp: 'arp', compInst: 'harp', arpStep: 1, drums: 'none',
    sections: {
      A: { melody: 'a4:3 d5:2 e5:1 | f#5:3 e5:3 | d5:2 b4:1 a4:2 b4:1 | d5:6 | a4:3 d5:2 e5:1 | f#5:2 g5:1 a5:3 | g5:2 f#5:1 e5:2 d5:1 | e5:6', chords: 'D:6 D:6 G:6 D:6 D:6 D:6 G:3 A:3 A:6' },
      B: { melody: 'a5:3 b5:2 a5:1 | f#5:3 d5:3 | g5:3 a5:2 g5:1 | e5:6 | f#5:3 g5:2 a5:1 | b5:2 a5:1 f#5:2 d5:1 | e5:2 d5:1 e5:2 f#5:1 | d5:6', chords: 'D:6 Bm:6 G:6 A:6 D:6 Bm:6 A:6 D:6' },
    },
    form: [{ s: 'A', lead: 'lowwhistle', vel: 0.7 }, { s: 'B', lead: 'lowwhistle', vel: 0.7 }, { s: 'A', lead: 'flute', vel: 0.65, drums: 'soft' }, { s: 'B', lead: 'lowwhistle', double: 'fiddle', doubleOct: -1, vel: 0.7, drums: 'soft' }],
  },

  // Upbeat: Gullport harbour shanty.
  gullport: {
    name: 'Gullport Docks', mood: 'upbeat', bpm: 204, bar: 6, wet: 0.28, leadGain: 1.2, compGain: 0.7,
    comp: 'jig', compInst: 'guitar', drums: 'shanty',
    sections: {
      A: { melody: 'd5:2 d5:1 d5:2 e5:1 | f5:2 e5:1 d5:2 c5:1 | a4:2 c5:1 c5:2 d5:1 | e5:3 c5:3 | d5:2 d5:1 d5:2 e5:1 | f5:2 g5:1 a5:2 f5:1 | g5:2 e5:1 c5:2 e5:1 | d5:6', chords: 'Dm:6 Dm:6 F:6 C:6 Dm:6 Dm:6 C:6 Dm:6' },
      B: { melody: 'a5:3 a5:2 g5:1 | f5:2 g5:1 a5:3 | c6:2 a5:1 g5:2 e5:1 | c5:3 c5:3 | a5:3 a5:2 g5:1 | f5:2 e5:1 d5:2 f5:1 | e5:2 c5:1 e5:2 g5:1 | d5:6', chords: 'Dm:6 F:6 Am:6 C:6 Dm:6 Dm:6 C:6 Dm:6' },
    },
    form: [{ s: 'A', lead: 'accordion' }, { s: 'A', lead: 'fiddle', double: 'accordion', doubleOct: -1 }, { s: 'B', lead: 'accordion' }, { s: 'B', lead: 'fiddle', double: 'accordion', doubleOct: 0 }],
  },

  // Eerie: Mirefen swamp.
  mirefen: {
    name: 'Mirefen Mist', mood: 'eerie', bpm: 58, bar: 4, wet: 0.55, bassDur: 3.5,
    comp: 'pad', drums: 'none',
    sections: {
      A: { melody: 'd5:3 eb5:1 | d5:2 c5:1 a4:1 | bb4:4 | a4:4 | f5:3 e5:1 | d5:2 c5:1 bb4:1 | a4:2 g4:2 | a4:4', chords: 'Dm:4 Dm:4 Gm:4 Dm:4 Dm:4 Gm:4 A:4 Dm:4' },
      B: { melody: 'a5:3 bb5:1 | a5:2 g5:1 f5:1 | e5:4 | f5:2 d5:2 | g5:3 f5:1 | e5:2 d5:1 c#5:1 | d5:4 | r:4', chords: 'F:4 Dm:4 A:4 Dm:4 Gm:4 A:4 Dm:4 Dm:4' },
    },
    form: [{ s: 'A', lead: 'lowwhistle', oct: -1, vel: 0.8 }, { s: 'B', lead: 'lowwhistle', oct: -1, vel: 0.8 }, { s: 'A', lead: 'fiddle', oct: -1, vel: 0.5 }, { s: 'B', lead: 'lowwhistle', oct: -1, double: 'bell', doubleOct: 0, vel: 0.75 }],
  },

  // Lonely and wide: Redrock badlands.
  redrock: {
    name: 'Redrock Wind', mood: 'calm', bpm: 72, bar: 4, wet: 0.42,
    comp: 'arp', compInst: 'guitar', arpStep: 0.5, drums: 'none',
    sections: {
      A: { melody: 'e5:2 a5:1 g5:1 | e5:2 d5:1 c5:1 | d5:3 e5:1 | a4:4 | c5:2 d5:1 e5:1 | g5:2 e5:1 d5:1 | c5:1 b4 a4 b4 | b4:4', chords: 'Am:4 Am:4 G:4 Am:4 C:4 G:4 Am:2 E:2 E:4' },
      B: { melody: 'a5:2 c6:1 b5:1 | a5:2 g5:1 e5:1 | g5:2 a5:1 g5:1 | e5:4 | f5:2 e5:1 d5:1 | e5:2 c5:1 a4:1 | b4:1 c5 d5 b4 | a4:4', chords: 'Am:4 Am:4 G:4 Em:4 F:4 Am:4 E:4 Am:4' },
    },
    form: [{ s: 'A', lead: 'lowwhistle', vel: 0.75 }, { s: 'B', lead: 'lowwhistle', vel: 0.75, drums: 'soft' }, { s: 'A', lead: 'fiddle', oct: -1, vel: 0.55, drums: 'soft' }, { s: 'B', lead: 'lowwhistle', double: 'guitar', doubleOct: 0, vel: 0.75 }],
  },

  // Upbeat: Dustwell desert town.
  dustwell: {
    name: 'Dustwell Crossing', mood: 'upbeat', bpm: 116, bar: 4, swing: 0.1, wet: 0.26, leadGain: 1.3, compGain: 0.6,
    comp: 'strum', compInst: 'banjo', drums: 'reel',
    sections: {
      A: { melody: 'e5:.5 g5 b5 g5 a5:1 g5:.5 f#5 | e5:.5 d5 b4 d5 e5:2 | g5:.5 a5 b5 d6 b5:1 a5:.5 g5 | a5:.5 g5 f#5 g5 a5:2 | e5:.5 g5 b5 g5 a5:1 g5:.5 f#5 | e5:.5 d5 b4 d5 g5:1 a5:1 | b5:.5 a5 g5 f#5 g5 f#5 d5 f#5 | e5:2 r:2', chords: 'Em:4 Em:4 G:4 D:4 Em:4 Em:2 D:2 Bm:4 Em:4' },
      B: { melody: 'b5:1 b5:.5 a5 g5:1 e5:1 | d5:.5 e5 g5 a5 b5:2 | d6:1 b5:.5 a5 g5:1 e5:1 | f#5:.5 e5 d5 e5 f#5:2 | b5:1 b5:.5 a5 g5:1 e5:1 | d5:.5 e5 g5 a5 b5:1 d6:1 | e6:.5 d6 b5 a5 g5 f#5 e5 d5 | e5:2 r:2', chords: 'Em:4 G:4 G:4 D:4 Em:4 G:4 C:2 D:2 Em:4' },
    },
    form: [{ s: 'A', lead: 'fiddle' }, { s: 'A', lead: 'guitar', double: 'flute', doubleOct: 0, vel: 0.85 }, { s: 'B', lead: 'fiddle' }, { s: 'B', lead: 'fiddle', double: 'accordion', doubleOct: -1 }],
  },

  // Tense: the Ashen Reach volcanic lands.
  ashen: {
    name: 'Ashen Reach', mood: 'tense', bpm: 100, bar: 4, wet: 0.4, leadGain: 1.2, bassDur: 1.8,
    comp: 'pad', drums: 'ominous',
    sections: {
      A: { melody: 'd5:1.5 e5:.5 f5:1 e5:1 | d5:1 c5:1 a4:2 | bb4:1.5 c5:.5 d5:1 f5:1 | e5:4 | d5:1.5 e5:.5 f5:1 a5:1 | g5:1 f5 e5 d5 | c#5:1.5 d5:.5 e5:1 c#5:1 | d5:4', chords: 'Dm:4 Dm:4 Bb:4 A:4 Dm:4 Gm:4 A:4 Dm:4' },
      B: { melody: 'a5:2 bb5:1 a5:1 | g5:2 f5:1 e5:1 | f5:2 g5:1 f5:1 | e5:2 c#5:2 | d5:1 f5 a5 d6 | c6:1 bb5 a5 g5 | f5:1.5 e5:.5 d5:1 c#5:1 | d5:4', chords: 'Dm:4 Gm:4 Bb:4 A:4 Dm:4 C7:4 A:4 Dm:4' },
    },
    form: [{ s: 'A', lead: 'fiddle', oct: -1, vel: 0.75 }, { s: 'A', lead: 'horn', oct: -1, double: 'fiddle', doubleOct: -1, vel: 0.75 }, { s: 'B', lead: 'fiddle', vel: 0.75 }, { s: 'B', lead: 'fiddle', double: 'horn', doubleOct: -1, vel: 0.8 }],
  },

  // March: Emberwatch Fort.
  emberwatch: {
    name: 'Emberwatch March', mood: 'tense', bpm: 108, bar: 4, wet: 0.3, leadGain: 1.3, compGain: 0.6,
    comp: 'march', compInst: 'guitar', drums: 'march',
    sections: {
      A: { melody: 'g4:1 g4:.5 a4 bb4:1 c5:1 | d5:2 bb4:1 g4:1 | c5:1 c5:.5 d5 eb5:1 d5:1 | c5:2 a4:2 | g4:1 g4:.5 a4 bb4:1 d5:1 | g5:2 f5:1 eb5:1 | d5:1 c5 bb4 a4 | g4:4', chords: 'Gm:4 Gm:4 Cm:4 F:4 Gm:4 Eb:4 D7:4 Gm:4' },
      B: { melody: 'd5:1 d5:.5 eb5 f5:1 d5:1 | eb5:1 eb5:.5 f5 g5:1 eb5:1 | f5:1 eb5 d5 c5 | d5:4 | g5:1 f5:.5 eb5 d5:1 g5:1 | f5:1 eb5:.5 d5 c5:1 f5:1 | eb5:1 d5 c5 a4 | g4:4', chords: 'Bb:4 Eb:4 F:4 Bb:4 Gm:4 F:4 Cm:2 D:2 Gm:4' },
    },
    form: [{ s: 'A', lead: 'horn' }, { s: 'A', lead: 'fiddle', double: 'horn', doubleOct: -1 }, { s: 'B', lead: 'horn' }, { s: 'B', lead: 'fiddle', double: 'horn', doubleOct: -1 }],
  },

  // Calm: night anywhere peaceful.
  night: {
    name: 'Lanterns at Night', mood: 'night', bpm: 66, bar: 3, wet: 0.5,
    comp: 'arp', compInst: 'harp', arpStep: 0.5, drums: 'none', compGain: 0.7,
    sections: {
      A: { melody: 'e5:2 d5:1 | c5:2 b4:1 | a4:2 b4:1 | c5:3 | d5:2 c5:1 | b4:2 a4:1 | g#4:2 a4:1 | b4:3', chords: 'Am:3 Am:3 F:3 C:3 Dm:3 Am:3 E:3 E:3' },
      B: { melody: 'c5:2 e5:1 | a5:2 g5:1 | f5:2 e5:1 | e5:3 | d5:2 f5:1 | e5:2 c5:1 | b4:2 g#4:1 | a4:3', chords: 'Am:3 Am:3 F:3 C:3 Dm:3 Am:3 E:3 Am:3' },
    },
    form: [{ s: 'A', lead: 'lowwhistle', vel: 0.7 }, { s: 'B', lead: 'lowwhistle', vel: 0.7 }, { s: 'A', lead: 'harp', vel: 0.8 }, { s: 'B', lead: 'lowwhistle', double: 'harp', doubleOct: 0, vel: 0.7 }],
  },

  // Cosy: inside any inn.
  inn: {
    name: 'The Hearth and Kettle', mood: 'cosy', bpm: 200, bar: 6, wet: 0.24, leadGain: 1.2, compGain: 0.7,
    comp: 'jig', compInst: 'guitar', drums: 'jig', drumGain: 0.55,
    sections: {
      A: { melody: 'g5:2 b5:1 d6:2 b5:1 | c6:2 a5:1 f#5:2 a5:1 | g5:2 b5:1 d6:2 g6:1 | f#6:2 d6:1 a5:3 | g5:2 b5:1 d6:2 b5:1 | c6:2 e6:1 d6:2 b5:1 | a5:2 c6:1 b5:2 a5:1 | g5:3 g5:3', chords: 'G:6 D7:6 G:6 D:6 G:6 C:6 D:6 G:6' },
      B: { melody: 'b5:2 d6:1 d6:2 b5:1 | c6:2 e6:1 e6:2 c6:1 | b5:2 d6:1 d6:2 g5:1 | a5:3 d5:3 | b5:2 d6:1 d6:2 b5:1 | c6:2 e6:1 e6:2 g6:1 | f#6:2 d6:1 c6:2 a5:1 | g5:3 g5:3', chords: 'G:6 C:6 G:6 D:6 G:6 C:6 D:6 G:6' },
    },
    form: [{ s: 'A', lead: 'fiddle', oct: -1 }, { s: 'A', lead: 'flute' }, { s: 'B', lead: 'fiddle', oct: -1, compInst: 'banjo' }, { s: 'B', lead: 'fiddle', oct: -1, double: 'flute', doubleOct: 1 }],
  },

  // Dark and still: caves and mines.
  caves: {
    name: 'Deep Below', mood: 'eerie', bpm: 54, bar: 4, wet: 0.6, bassDur: 3.5,
    comp: 'pad', drums: 'none',
    sections: {
      A: { melody: 'e5:2 f5:2 | e5:4 | r:2 b4:1 c5:1 | b4:4 | e5:2 g5:2 | f5:3 e5:1 | d5:2 c5:2 | b4:4', chords: 'E5:4 E5:4 Am:4 E5:4 E5:4 F:4 Dm:4 E5:4' },
      B: { melody: 'g5:3 f5:1 | e5:4 | c5:2 d5:2 | e5:4 | f5:3 e5:1 | d5:2 c5:2 | b4:2 c5:2 | b4:4', chords: 'E5:4 E5:4 Am:4 E5:4 F:4 Dm:4 Am:4 E5:4' },
    },
    form: [{ s: 'A', lead: 'bell', vel: 0.55 }, { s: 'B', lead: 'lowwhistle', oct: -1, vel: 0.6, drums: 'pulse' }, { s: 'A', lead: 'lowwhistle', oct: -1, vel: 0.6, drums: 'pulse' }, { s: 'B', lead: 'bell', vel: 0.55 }],
  },

  // Boss fights and dragons.
  boss: {
    name: 'Wings of Ash', mood: 'boss', bpm: 138, bar: 4, wet: 0.26, leadGain: 1.5, compGain: 0.5, drumGain: 0.75,
    comp: 'drive', compInst: 'guitar', drums: 'boss',
    sections: {
      A: { melody: 'd5:1 d5:.5 d5 f5:1 d5:1 | c5:1 c5:.5 c5 eb5:1 c5:1 | bb4:1 bb4:.5 bb4 d5:1 bb4:1 | a4:2 c#5:2 | d5:1 d5:.5 d5 f5:1 a5:1 | bb5:1 a5:.5 g5 f5:1 e5:1 | f5:.5 e5 d5 c#5 e5:1 a4:1 | d5:4', chords: 'Dm:4 Cm:4 Bb:4 A:4 Dm:4 Gm:4 A:4 Dm:4' },
      B: { melody: 'f5:.5 g5 a5 bb5 a5:1 f5:1 | g5:.5 a5 bb5 c6 bb5:1 g5:1 | a5:.5 bb5 a5 g5 f5:1 e5:1 | d5:1 e5:1 c#5:2 | f5:.5 g5 a5 bb5 a5:1 d6:1 | c6:.5 bb5 a5 g5 a5:1 f5:1 | e5:.5 f5 g5 e5 c#5:1 e5:1 | d5:4', chords: 'Dm:4 Gm:4 F:4 A:4 Dm:4 F:4 A:4 Dm:4' },
    },
    form: [{ s: 'A', lead: 'horn', oct: -1, double: 'fiddle', doubleOct: 1, vel: 0.85 }, { s: 'A', lead: 'fiddle', double: 'horn', doubleOct: -1, vel: 0.85 }, { s: 'B', lead: 'fiddle', double: 'fiddle', doubleOct: -1, vel: 0.85 }, { s: 'B', lead: 'horn', oct: -1, double: 'fiddle', doubleOct: 1, vel: 0.9 }],
  },

  // Bright and lilting: the southern isles.
  isles: {
    name: 'Southern Isles', mood: 'upbeat', bpm: 104, bar: 4, swing: 0.15, wet: 0.32, leadGain: 1.2, compGain: 0.65,
    comp: 'strum', compInst: 'guitar', drums: 'isle',
    sections: {
      A: { melody: 'c5:1 f5:.5 a5 c6:1 a5:1 | bb5:.5 a5 g5 f5 g5:2 | c5:1 e5:.5 g5 bb5:1 g5:1 | a5:.5 g5 f5 e5 f5:2 | c5:1 f5:.5 a5 c6:1 a5:1 | d6:.5 c6 bb5 a5 bb5:1 g5:1 | a5:.5 bb5 c6 a5 g5:1 e5:1 | f5:4', chords: 'F:4 C:4 C7:4 F:4 F:4 Bb:4 C:4 F:4' },
      B: { melody: 'a5:1.5 bb5:.5 c6:1 a5:1 | bb5:1.5 a5:.5 g5:2 | g5:1.5 a5:.5 bb5:1 g5:1 | a5:1.5 g5:.5 f5:2 | d6:1.5 c6:.5 bb5:1 a5:1 | g5:1.5 a5:.5 bb5:2 | a5:1 c6 g5 e5 | f5:4', chords: 'F:4 C:4 C:4 F:4 Bb:4 Gm:4 C:4 F:4' },
    },
    form: [{ s: 'A', lead: 'flute' }, { s: 'A', lead: 'harp', double: 'flute', doubleOct: 0, vel: 0.7 }, { s: 'B', lead: 'flute', double: 'harp', doubleOct: -1 }, { s: 'B', lead: 'flute' }],
  },
};
