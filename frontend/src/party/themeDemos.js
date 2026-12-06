import { season } from './season.js';

// Example content for the how-to-play intros (Mash-up and Behind the Mask), one per theme, so an intro never
// shows Halloween jokes at Christmas. role/roles/emoji name the secret faker in Who's Behind the Mask?
// (vampires at Halloween); crew is what the fakers' team is called.
export const DEMOS = {
  spooky: {
    mash: { prompt: "Dracula's secret hobby", answers: ['Knitting tiny capes for bats', 'Competitive tanning'] },
    mask: { word: 'Graveyard', clues: ['Tombstones', 'Zombies', 'Dark', 'Shovel'], hints: ['Crypt', 'Tomb', 'Mausoleum'], category: 'Spooky places' },
    role: 'vampire', roles: 'vampires', emoji: '🧛', crew: 'coven', lastGuess: 'Last bite!', got: '🩸',
  },
  thanksgiving: {
    mash: { prompt: "The turkey's last request", answers: ['Can we just order pizza?', 'A really good lawyer'] },
    mask: { word: 'Pumpkin pie', clues: ['Whipped cream', 'Dessert', 'Orange', 'Slice'], hints: ['Apple pie', 'Pecan pie', 'Sweet potato pie'], category: 'Pies' },
    role: 'turkey', roles: 'turkeys', emoji: '🦃', crew: 'flock', lastGuess: 'Last gobble!', got: '🦃',
  },
  christmas: {
    mash: { prompt: "What Santa's elves complain about on break", answers: ['The reindeer hog the snacks', 'No dental plan'] },
    mask: { word: 'Hot cocoa', clues: ['Marshmallows', 'Mug', 'Warm', 'Chocolate'], hints: ['Chai', 'Warm milk', 'Coffee'], category: 'Cozy drinks' },
    role: 'sneaky elf', roles: 'sneaky elves', emoji: '🧝', crew: 'workshop', lastGuess: 'Last chance!', got: '🎁',
  },
  newyear: {
    mash: { prompt: 'The worst New Year’s resolution', answers: ['Learn to juggle chainsaws', 'Only eat confetti'] },
    mask: { word: 'Fireworks', clues: ['Boom', 'Sky', 'Midnight', 'Sparkly'], hints: ['Sparklers', 'Confetti', 'Party poppers'], category: 'Midnight fun' },
    role: 'party crasher', roles: 'party crashers', emoji: '🥸', crew: 'crew', lastGuess: 'Last chance!', got: '🎉',
  },
  valentines: {
    mash: { prompt: 'The worst thing to write in a Valentine', answers: ['Thanks for the ride', 'You are adequate'] },
    mask: { word: 'Chocolates', clues: ['Box', 'Sweet', 'Heart', 'Caramel'], hints: ['Candy hearts', 'Cupcakes', 'Cookies'], category: 'Sweet treats' },
    role: 'heartbreaker', roles: 'heartbreakers', emoji: '💔', crew: 'crew', lastGuess: 'Last chance!', got: '💘',
  },
  stpatricks: {
    mash: { prompt: "What the leprechaun really keeps in the pot", answers: ['Old gym socks', 'His fantasy football trophy'] },
    mask: { word: 'Rainbow', clues: ['Colors', 'Rain', 'Arc', 'Sky'], hints: ['Sunshine', 'Clouds', 'Stars'], category: 'In the sky' },
    role: 'leprechaun', roles: 'leprechauns', emoji: '🍀', crew: 'gang', lastGuess: 'Last chance!', got: '🪙',
  },
  easter: {
    mash: { prompt: 'Why the Easter Bunny quit', answers: ['Egg allergy', 'Wanted weekends off'] },
    mask: { word: 'Jelly beans', clues: ['Colorful', 'Chewy', 'Basket', 'Sugar'], hints: ['Gumdrops', 'Marshmallow chicks', 'Chocolate eggs'], category: 'Basket candy' },
    role: 'rotten egg', roles: 'rotten eggs', emoji: '🥚', crew: 'carton', lastGuess: 'Last chance!', got: '🐣',
  },
  july4: {
    mash: { prompt: 'The worst thing to bring to a cookout', answers: ['A salad made of ice', 'Your ex'] },
    mask: { word: 'Hot dog', clues: ['Bun', 'Grill', 'Mustard', 'Ballpark'], hints: ['Hamburger', 'Bratwurst', 'Corn dog'], category: 'Cookout food' },
    role: 'spy', roles: 'spies', emoji: '🕵️', crew: 'team', lastGuess: 'Last chance!', got: '🎆',
  },
  classic: {
    mash: { prompt: 'The worst name for a pet goldfish', answers: ['Dinner', 'Mr. Wiggles the Third'] },
    mask: { word: 'Pizza', clues: ['Cheese', 'Slice', 'Delivery', 'Pepperoni'], hints: ['Tacos', 'Burgers', 'Pasta'], category: 'Dinner' },
    role: 'spy', roles: 'spies', emoji: '🕵️', crew: 'team', lastGuess: 'Last chance!', got: '🎯',
  },
};
export const DEMO = DEMOS[season()] || DEMOS.classic;
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
/** Words for the Mask game's faker on now: one/many, capitalized and shouted forms. */
export const MASK = {
  one: DEMO.role, many: DEMO.roles, One: cap(DEMO.role), Many: cap(DEMO.roles),
  ONE: DEMO.role.toUpperCase(), emoji: DEMO.emoji, crew: DEMO.crew, lastGuess: DEMO.lastGuess, got: DEMO.got,
  a: /^[aeiou]/i.test(DEMO.role) ? `an ${DEMO.role}` : `a ${DEMO.role}`,
};
