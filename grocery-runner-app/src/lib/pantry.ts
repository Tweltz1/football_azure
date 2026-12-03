// "What can I make?": what's in the fridge or pantry (typed, or read from a photo on the phone) matched
// against every recipe the app knows. Pure functions only, so they can be tested without a phone.
import type { Recipe, RecipeItem } from './recipes';

// ---------------------------------------------------------------------------------------------------
// Ingredient names -> a short core name ("2 cups shredded sharp cheddar cheese" -> "cheddar").

/** Whole-phrase renames, applied before anything else. Order matters: longer phrases first. */
const PHRASES: [RegExp, string | ((m: string) => string)][] = [
  [/\b(?:green onions?|scallions?|spring onions?)\b/g, 'green onion'],
  [/\b(?:confectioners'? ?|powdered |icing )sugar\b/g, 'powdered sugar'],
  [/\bhalf[ -]and[ -]half\b/g, 'half and half'],
  [/\bgarbanzo beans?\b/g, 'chickpea'],
  [/\bparmigiano[ -]reggiano\b/g, 'parmesan'],
  [/\bjalapeños?\b/g, 'jalapeno'],
  [/\bjalapeno (?:peppers?|chiles?)\b/g, 'jalapeno'],
  [/\b(?:extra[ -]virgin |light |good )?olive oil\b/g, 'olive oil'],
  [/\b(?:nonstick )?cooking spray\b/g, 'cooking spray'],
  [/\b(?:heavy whipping|heavy|whipping) cream\b/g, 'heavy cream'],
  [/\bcr[eè]me fra[iî]che\b/g, 'creme fraiche'],
  [/\b(?:red|yellow|white|sweet|vidalia|spanish|whole medium) onions?\b/g, 'onion'],
  [/\b(?:red|green|yellow|orange) bell peppers?\b/g, 'bell pepper'],
  [/\b(?:yukon gold|russet|red|baby|new|red[ -]skinned|fingerling|gold) potato(?:es)?\b/g, 'potato'],
  [/\b(?:cherry|grape|plum|roma|san marzano|heirloom|ripe|campari) tomato(?:es)?\b/g, 'tomato'],
  [/\b(?:egg whites?|egg yolks?|large eggs|extra[ -]large eggs)\b/g, 'egg'],
  [/\b(?:lemon|lime|orange) (?:juice|zest|wedges?|slices?)\b/g, (m: string) => m.split(' ')[0]],
  [/\bgarlic cloves?\b/g, 'garlic'],
  [/\bcloves? garlic\b/g, 'garlic'],
  [/\b(?:boneless )?(?:skinless )?chicken (?:breasts?|breast halves|cutlets?|tenders?|tenderloins?)\b/g, 'chicken breast'],
  [/\b(?:boneless )?(?:skinless )?chicken (?:thighs?|drumsticks?|legs?)\b/g, 'chicken thigh'],
  [/\b(?:hamburger|ground chuck|\d+\/\d+ ground beef)\b/g, 'ground beef'],
  [/\bbreadcrumbs?\b/g, 'bread crumb'],
  [/\bpanko(?: bread crumbs?)?\b/g, 'bread crumb'],
  [/\bbay leaf|bay leaves\b/g, 'bay leaf'],
  [/\b(?:greek|plain|vanilla) yogurt\b/g, 'yogurt'],
  [/\b(?:cheddar|mozzarella|parmesan|feta|ricotta|gruyere|swiss|provolone|monterey jack|pepper jack|goat|blue|american|colby|havarti|fontina|pecorino|gorgonzola|cottage|mexican|asiago|brie|gouda|muenster|queso fresco) cheese\b/g,
    (m: string) => m.replace(/ cheese$/, '')],
];

/** Words that describe an ingredient but don't change what it is. */
const DESCRIBERS = new Set(
  ('fresh large small medium extra jumbo ripe fully ripened cold warm unsalted salted low sodium reduced fat free ' +
    'nonfat lowfat part skim whole lean boneless skinless skin on center cut organic canned chopped diced minced ' +
    'shredded crumbled grated sliced plain unsweetened sweetened pure raw good fine kosher sea flaky old fashioned ' +
    'quick store bought prepared homemade leaves leaf halves florets crowns crown stalks stalk sprigs sprig ' +
    'wedges fronds stems tender and of for the a an serving thin thick slices slice pieces piece heaping handfuls ' +
    'handful lots your favorite refrigerated frozen dried flat percent grade packed loosely firmly lightly about ' +
    'bunch bag head heads can cans jar jars package packages container block bottle cup cups tablespoon ' +
    'tablespoons teaspoon teaspoons lb lbs pound pounds oz ounce ounces fl gal gallon liter litre ml g kg ' +
    'shelf stable mini sharp aged mild hot sweet baby wild fat-free 1% 2%').split(' '),
);
/** Words where the describer above IS the food ("hot dog", "sweet potato", "baby back ribs" keep their word). */
const KEEP_PHRASE = /\b(?:hot dogs?|hot sauce|sweet potato(?:es)?|sweet corn|baby back|wild rice|sea bass|ice cream|whole wheat|sweet chili|hot chocolate)\b/g;

const NOT_PLURAL = /(?:ss|us|is|ous|hummus|couscous|asparagus|molasses|swiss|ques|grits|oats)$/;
export function singular(word: string): string {
  if (word.length < 4 || NOT_PLURAL.test(word)) return word === 'oats' ? 'oat' : word;
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (/(?:oes|ches|shes|xes|sses)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/** The core of an ingredient name: lowercase, singular, without amounts and describing words. */
export function coreName(raw: string): string {
  let s = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'")
    .replace(/\([^)]*\)/g, ' ')
    .split(/[,;]| or /)[0]
    .replace(/(\d+)\s*-\s*percent/g, '$1%')
    .replace(/-/g, ' ')
    .replace(/[^a-z0-9%'/ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [re, to] of PHRASES) s = typeof to === 'string' ? s.replace(re, to) : s.replace(re, to);
  const kept: string[] = [];
  s = s.replace(KEEP_PHRASE, (m) => {
    kept.push(m.replace(/ /g, '_'));
    return ` __${kept.length - 1}__ `;
  });
  const words = s
    .split(' ')
    .filter((w) => w && !DESCRIBERS.has(w) && !/^[\d/%.]+$/.test(w))
    .map((w) => (w.startsWith('__') ? kept[Number(w.slice(2, -2))].replace(/_/g, ' ') : w))
    .map((w) => w.split(' ').map(singular).join(' '))
    .map((w) => w.replace(/'s$/, ''));
  return words.join(' ').trim();
}

// ---------------------------------------------------------------------------------------------------
// Does what you have cover what the recipe needs?

/** "X something" that is a different food from X: having milk doesn't mean having almond milk. */
const NOT_A_KIND = new Set([
  'almond milk', 'coconut milk', 'oat milk', 'soy milk', 'cashew milk', 'rice milk', 'evaporated milk', 'condensed milk',
  'peanut butter', 'almond butter', 'apple butter', 'cashew butter', 'sunflower butter', 'vegan butter',
  'sour cream', 'ice cream', 'coconut cream', 'cream cheese', 'vegan cheese', 'vegan cream cheese', 'vegan sour cream',
  'sweet potato', 'green onion', 'green bean', 'string bean', 'jelly bean', 'coffee bean',
  'chicken broth', 'chicken stock', 'beef broth', 'beef stock', 'vegetable broth', 'vegetable stock',
  'tomato paste', 'tomato sauce', 'tomato soup', 'tomato puree', 'egg noodle', 'egg roll wrapper',
  'garlic powder', 'onion powder', 'apple cider', 'apple cider vinegar', 'orange juice', 'apple juice',
  'corn tortilla', 'corn syrup', 'corn chip', 'potato chip', 'rice vinegar', 'rice noodle', 'rice wine', 'rice paper',
  'chocolate chip', 'coconut oil', 'coconut flake', 'coconut water', 'banana pepper', 'pepper jack', 'wine vinegar',
  'bread crumb', 'pizza dough', 'pizza sauce', 'chicken sausage', 'turkey sausage', 'turkey bacon',
]);
/** Heads too general to stand for every kind ("sauce" isn't soy sauce, "pepper" isn't a bell pepper). */
const NO_GENERIC = new Set(['sauce', 'oil', 'powder', 'seasoning', 'juice', 'paste', 'vinegar', 'pepper', 'sugar', 'flour', 'mix', 'spice', 'wine', 'water', 'seed', 'extract', 'stock', 'broth', 'chip', 'dressing', 'leaf', 'meat']);
/** Head-first families: having any of these counts as having the family, and the other way round. */
const FAMILY: [RegExp, string][] = [
  [/^(?:chicken (?:breast|thigh|wing)|rotisserie chicken|chicken)$/, 'chicken'],
  [/^(?:ground beef|beef chuck|chuck roast|sirloin steak|steak|flank steak|skirt steak|beef sirloin|stew meat|beef)$/, 'beef'],
  [/^(?:ground pork|pork (?:shoulder|tenderloin|chop|loin)|pork)$/, 'pork'],
  [/^(?:ground turkey|turkey breast|turkey)$/, 'turkey'],
  [/^(?:salmon(?: fillet)?|cod(?: fillet)?|tilapia(?: fillet)?|halibut|trout|white fish|fish(?: fillet)?)$/, 'fish'],
  [/^(?:shrimp|prawn)$/, 'shrimp'],
  [/^(?:spaghetti|penne|fettuccine|linguine|rigatoni|rotini|ziti|farfalle|macaroni|elbow macaroni|orzo|angel hair pasta|shell pasta|pasta shell|pasta|egg noodle|lasagna noodle|noodle)$/, 'pasta'],
  [/^(?:rice|white rice|brown rice|jasmine rice|basmati rice|long grain rice|long grain white rice|converted white rice|instant rice)$/, 'rice'],
  [/^(?:tortilla|flour tortilla|whole wheat tortilla)$/, 'tortilla'],
  [/^(?:bread|white bread|sandwich bread|whole wheat bread|sourdough bread|rye bread|french bread|italian bread|baguette)$/, 'bread'],
];
const familyOf = (core: string) => FAMILY.find(([re]) => re.test(core))?.[1] ?? null;

const CHEESES = /^(?:cheddar|mozzarella|parmesan|feta|ricotta|gruyere|swiss|provolone|monterey jack|pepper jack|goat|blue|american|colby|havarti|fontina|pecorino|gorgonzola|cottage|mexican|asiago|brie|gouda|muenster|queso fresco|shredded mexican)$/;

/** True when having `have` (a core name) means you have `need` (a core name) for cooking. */
export function covers(have: string, need: string): boolean {
  if (!have || !need) return false;
  if (have === need) return true;
  if (have === 'cheese' && CHEESES.test(need)) return true;
  if (need === 'cheese' && CHEESES.test(have)) return true;
  const fh = familyOf(have);
  const fn = familyOf(need);
  // A specific cut covers the generic name and the generic covers any cut, but one cut doesn't cover another
  // (chicken thighs aren't chicken breasts) except pasta/rice/bread/tortillas, which swap freely.
  if (fh && fh === fn && (have === fh || need === fh || ['pasta', 'rice', 'bread', 'tortilla'].includes(fh))) return true;
  // "onion" covers "red onion" and "red onion" covers "onion", unless it's a different food or too general.
  const [generic, specific] = have.length < need.length ? [have, need] : [need, have];
  if (specific.endsWith(' ' + generic) && !NO_GENERIC.has(generic) && !NOT_A_KIND.has(specific)) return true;
  return false;
}

// ---------------------------------------------------------------------------------------------------
// Basics most kitchens have: assumed on hand unless the shopper turns that off.

const BASIC =
  /^(?:salt|black pepper|white pepper|pepper|peppercorn|salt and pepper|salt and black pepper|salt and ground black pepper|salt and ground pepper|ground black pepper|ground pepper|water|ice|ice water|.* oil|oil|cooking spray|sugar|granulated sugar|brown sugar|light brown sugar|dark brown sugar|powdered sugar|all purpose flour|flour|unbleached all purpose flour|baking soda|baking powder|cornstarch|vanilla|vanilla extract|.* extract|.*vinegar|cream of tartar|active dry yeast|yeast)$/;
const SPICE =
  /\b(?:cumin|paprika|oregano|cinnamon|nutmeg|chili powder|garlic powder|onion powder|seasoning|bay leaf|cayenne|turmeric|coriander|allspice|cardamom|curry powder|garam masala|pepper flake|chili flake|red pepper flake|crushed red pepper|ground ginger|ground mustard|dry mustard|mustard powder|dried thyme|dried basil|dried rosemary|dried dill|clove|fennel seed|cumin seed|sesame seed|poppy seed|chipotle chile powder|ancho chile powder|pumpkin pie spice|old bay|herbes de provence|celery seed|smoked paprika|sweet paprika|onion flake|dried onion|dried garlic|everything bagel)\b/;
/** Fresh herbs and finishing touches: nice to have, never the reason you can't make it. */
const EXTRA = /^(?:parsley|cilantro|chive|dill|mint|basil|thyme|rosemary|sage|tarragon|microgreen|lemon|lime|herb|.* for serving|flat leaf parsley|italian parsley|cilantro leaf|basil leaf|mint leaf|dill sprig)$/;

const SALT_PEPPER = /^(?:salt|pepper|black|white|ground|freshly|cracked|and|\s)+$/;

export function isBasic(item: RecipeItem): boolean {
  const c = coreName(item.item);
  return !c || BASIC.test(c) || SALT_PEPPER.test(c) || SPICE.test(item.item.toLowerCase()) || SPICE.test(c);
}
export const isExtra = (item: RecipeItem) => EXTRA.test(coreName(item.item)) || /for serving|garnish|optional/i.test(`${item.amount} ${item.note ?? ''}`);

// ---------------------------------------------------------------------------------------------------
// Ranking recipes by what you have.

export type CookMatch = {
  recipe: Recipe;
  /** Recipe items you have, by the name you gave ("eggs" for "2 large eggs"). */
  have: RecipeItem[];
  /** Items you'd still need (not basics, not herbs and garnishes). */
  missing: RecipeItem[];
  /** Herbs, citrus and garnishes you don't have; the dish works without them. */
  extras: RecipeItem[];
  /** Basics assumed on hand (salt, oil, flour, spices). */
  basics: RecipeItem[];
};

export type CookOptions = { assumeBasics?: boolean; maxMissing?: number };

/** Recipes you can make (or nearly) with `have`, best first: fewest missing, then most of what you have used. */
export function whatCanIMake(recipes: Recipe[], haveNames: string[], opts: CookOptions = {}): CookMatch[] {
  const assumeBasics = opts.assumeBasics ?? true;
  const maxMissing = opts.maxMissing ?? 3;
  const have = [...new Set(haveNames.map(coreName).filter(Boolean))];
  if (!have.length) return [];
  const seen = new Set<string>();
  const out: CookMatch[] = [];
  for (const recipe of recipes) {
    const titleKey = recipe.title.toLowerCase();
    if (seen.has(titleKey)) continue;
    const m: CookMatch = { recipe, have: [], missing: [], extras: [], basics: [] };
    for (const it of recipe.items) {
      const core = coreName(it.item);
      if (!core) continue;
      if (have.some((h) => covers(h, core))) m.have.push(it);
      else if (assumeBasics && (it.pantry || isBasic(it))) m.basics.push(it);
      else if (isExtra(it)) m.extras.push(it);
      else m.missing.push(it);
    }
    // Something you have has to be a real part of the dish, not just salt.
    const real = m.have.filter((it) => !isBasic(it) && !isExtra(it));
    if (!real.length || m.missing.length > maxMissing) continue;
    // One thing in hand (garlic) isn't a dish: show it only when nothing else is needed.
    if (real.length === 1 && m.missing.length > 0) continue;
    seen.add(titleKey);
    out.push(m);
  }
  const used = (m: CookMatch) => m.have.filter((it) => !isBasic(it) && !isExtra(it)).length;
  return out.sort((a, b) => a.missing.length - b.missing.length || used(b) - used(a) || a.recipe.items.length - b.recipe.items.length);
}

// ---------------------------------------------------------------------------------------------------
// Reading a fridge / pantry photo (Apple Vision results from modules/recipe-reader findFood).

/** Apple Vision image labels that name a food, and the ingredient name to use. */
export const VISION_FOODS: Record<string, string> = {
  almond: 'almonds', apple: 'apples', apricot: 'apricots', artichoke: 'artichokes', arugula: 'arugula', asparagus: 'asparagus',
  avocado: 'avocados', bacon: 'bacon', bagel: 'bagels', banana: 'bananas', bean: 'beans', beef: 'beef', beet: 'beets',
  bell_pepper: 'bell peppers', blackberry: 'blackberries', blueberry: 'blueberries', bread: 'bread', broccoli: 'broccoli',
  butter: 'butter', cantaloupe: 'cantaloupe', carrot: 'carrots', cashew: 'cashews', cauliflower: 'cauliflower',
  celery: 'celery', cheese: 'cheese', cherry: 'cherries', chives: 'chives', chocolate: 'chocolate', cilantro: 'cilantro',
  coconut: 'coconut', corn: 'corn', cranberry: 'cranberries', croissant: 'croissants', cucumber: 'cucumbers',
  daikon: 'daikon radish', dill: 'dill', edamame: 'edamame', egg: 'eggs', eggplant: 'eggplant', fig: 'figs', fish: 'fish',
  garlic: 'garlic', grape: 'grapes', grapefruit: 'grapefruit', green_beans: 'green beans', guacamole: 'guacamole', ham: 'ham',
  honey: 'honey', honeydew: 'honeydew melon', hotdog: 'hot dogs', hummus: 'hummus', jalapeno: 'jalapenos', jelly: 'jelly',
  kiwi: 'kiwi', kohlrabi: 'kohlrabi', leek: 'leeks', lemon: 'lemons', lettuce: 'lettuce', lime: 'limes', mandarine: 'mandarin oranges',
  mango: 'mangoes', melon: 'melon', mushroom: 'mushrooms', mustard: 'mustard', naan: 'naan', nectarine: 'nectarines',
  oatmeal: 'oats', onion: 'onions', oranges: 'oranges', pasta: 'pasta', pea: 'peas', peach: 'peaches', peanut: 'peanuts',
  pear: 'pears', pecan: 'pecans', pepper_veggie: 'bell peppers', pepperoni: 'pepperoni', pickle: 'pickles', pineapple: 'pineapple',
  pistachio: 'pistachios', pita: 'pita bread', plum: 'plums', pomegranate: 'pomegranate', potato: 'potatoes', poultry: 'chicken',
  pumpkin: 'pumpkin', quinoa: 'quinoa', radish: 'radishes', raspberry: 'raspberries', rhubarb: 'rhubarb', rice: 'rice',
  rosemary: 'rosemary', salami: 'salami', salmon: 'salmon', sauerkraut: 'sauerkraut', sausage: 'sausage', seaweed: 'seaweed',
  spaghetti: 'spaghetti', spinach: 'spinach', steak: 'steak', strawberry: 'strawberries', tomato: 'tomatoes', tortilla: 'tortillas',
  tuna: 'tuna', watermelon: 'watermelon', white_bread: 'bread', yogurt: 'yogurt', zucchini: 'zucchini', cereal: 'cereal',
  cookie: 'cookies', salad: 'salad greens', shellfish: 'shrimp', bubble_tea: '', wine: 'wine', red_wine: 'red wine',
  white_wine: 'white wine', juice: '', soda: '', beer: '',
};
/** Labels Apple Vision gives to a lot of non-food things too, so they need more confidence. */
const SHAKY = new Set(['fish', 'poultry', 'beef', 'steak', 'pasta', 'rice', 'bean', 'butter', 'cheese', 'bread', 'egg', 'corn', 'jelly', 'honey', 'mustard', 'pumpkin', 'pea', 'nut', 'grape', 'melon', 'salad', 'cereal', 'cookie']);

/** How sure our food namer must be (one look), from its test photos: see tools/food-namer metrics.json. */
export const NAMER_SURE = 0.75;

/** Apple labels that say the photo shows food or a fridge/pantry; without one, the namer's guesses are skipped
 * (it was trained only on food and kitchen things, so on a wall or a yard it still names some food). */
const KITCHEN_SCENE = new Set(['food', 'fruit', 'vegetable', 'refrigerator', 'container', 'jar', 'carton', 'bottle', 'berry', 'produce', 'grocery', 'interior_shop']);

const LOOKALIKES = [['cucumber', 'zucchini'], ['oranges', 'grapefruit', 'mandarine'], ['mango', 'oranges', 'peach', 'nectarine'], ['bell_pepper', 'pepper_veggie', 'tomato']];

/** Names found on product labels that mean an ingredient (brand -> what it is). */
const BRANDS: [RegExp, string][] = [
  [/\bphiladelphia\b/, 'cream cheese'],
  [/\bheinz\b|\bketchup\b|\bcatsup\b/, 'ketchup'],
  [/\bhellmann'?s\b|\bbest foods\b|\bmiracle whip\b|\bmayo\b/, 'mayonnaise'],
  [/\bfrench'?s\b/, 'mustard'],
  [/\bsriracha\b/, 'sriracha'],
  [/\bnutella\b/, 'chocolate hazelnut spread'],
  [/\bjif\b|\bskippy\b/, 'peanut butter'],
  [/\bvelveeta\b|\bkraft singles\b/, 'american cheese'],
  [/\bcampbell'?s\b/, 'soup'],
  [/\bbarilla\b|\bronzoni\b|\bmueller'?s\b/, 'pasta'],
  [/\bprego\b|\bragu\b|\brao'?s\b/, 'marinara sauce'],
  [/\boscar mayer\b/, 'deli meat'],
  [/\bspam\b/, 'spam'],
  [/\bchobani\b|\byoplait\b|\bdannon\b|\bfage\b|\boikos\b/, 'yogurt'],
  [/\btillamook\b|\bcabot\b/, 'cheddar'],
  [/\beggo\b/, 'frozen waffles'],
];

/** Words on labels that look like ingredients but are about the label (nutrition panels, flavors). */
const LABEL_NOISE = /\b(?:nutrition|calories|sodium|protein|vitamin|ingredients|serving|daily value|total|carbohydrate|cholesterol|flavor(?:ed)?|natural|artificial|contains|allergen|best before|use by|keep refrigerated)\b/;

export type Found = { name: string; how: 'photo' | 'label'; sure: number };

/**
 * Ingredients in a fridge or pantry photo, from Apple Vision's image labels and the text on packages.
 * `vocab` is the ingredient names to look for in label text (every recipe ingredient the app knows).
 */
export function ingredientsFromScan(
  scan: { labels: { label: string; conf: number; tiles: number }[]; text: string[] },
  vocab: string[],
): Found[] {
  const out = new Map<string, Found>();
  const add = (name: string, how: Found['how'], sure: number) => {
    const key = coreName(name);
    if (!key) return;
    const cur = out.get(key);
    if (!cur || cur.sure < sure) out.set(key, { name, how, sure });
  };
  // Look-alikes Apple Vision mixes up: keep the likelier one unless the other is clearly there too.
  const conf = new Map(scan.labels.map((l) => [l.label, l.conf]));
  const beaten = (label: string, c: number) =>
    c < 0.6 && LOOKALIKES.some((grp) => grp.includes(label) && grp.some((o) => o !== label && (conf.get(o) ?? 0) > c));
  const kitchen = scan.labels.some(
    (l) => !l.label.startsWith('fn:') && l.conf >= 0.3 && (KITCHEN_SCENE.has(l.label) || !!VISION_FOODS[l.label]),
  );
  for (const l of scan.labels) {
    // Our own food namer (tools/food-namer), trained on thousands of free food photos: "fn:<ingredient>".
    if (l.label.startsWith('fn:')) {
      if (kitchen && (l.conf >= NAMER_SURE || (l.tiles >= 2 && l.conf >= NAMER_SURE - 0.15))) add(l.label.slice(3), 'photo', l.conf);
      continue;
    }
    const name = VISION_FOODS[l.label];
    if (!name || beaten(l.label, l.conf)) continue;
    const need = SHAKY.has(l.label) ? 0.6 : 0.35;
    // Seen in two tiles at a lower confidence counts too.
    if (l.conf >= need || (l.tiles >= 3 && l.conf >= need - 0.05)) add(name, 'photo', l.conf);
  }
  // Label text: whole words, longest names first, so "cream cheese" wins over "cheese".
  const terms = [...new Set(vocab.map(coreName))]
    .filter((c) => c.length >= 3 && !BASIC.test(c) && !SPICE.test(c) && !/\d/.test(c))
    .sort((a, b) => b.length - a.length);
  for (const raw of scan.text) {
    let line = ` ${coreName(raw.replace(/[^A-Za-z' ]+/g, ' '))} `;
    const lower = raw.toLowerCase();
    if (LABEL_NOISE.test(lower)) continue;
    for (const [re, name] of BRANDS) if (re.test(lower)) add(name, 'label', 0.9);
    for (const term of terms) {
      if (line.includes(` ${term} `)) {
        add(term, 'label', 0.8);
        line = line.replace(` ${term} `, '  ');
      }
    }
  }
  return [...out.values()].sort((a, b) => b.sure - a.sure);
}

/** Ingredient names worth looking for on labels: anything used in 2+ recipes, plus everyday fridge items. */
export function labelVocab(recipes: Recipe[]): string[] {
  const count = new Map<string, number>();
  for (const r of recipes) for (const it of r.items) {
    const c = coreName(it.item);
    if (c && c.split(' ').length <= 3) count.set(c, (count.get(c) ?? 0) + 1);
  }
  const everyday = ['milk', 'eggs', 'butter', 'cheese', 'yogurt', 'ketchup', 'mustard', 'mayonnaise', 'salsa', 'hummus', 'tortillas',
    'bacon', 'ham', 'hot dogs', 'sour cream', 'cream cheese', 'orange juice', 'jelly', 'peanut butter', 'bread', 'pickles', 'tofu',
    'chicken', 'beef', 'pork', 'turkey', 'salmon', 'shrimp', 'spinach', 'lettuce', 'kale', 'carrots', 'celery', 'broccoli',
    'mushrooms', 'zucchini', 'cucumber', 'tomatoes', 'potatoes', 'onions', 'garlic', 'apples', 'bananas', 'lemons', 'limes',
    'berries', 'strawberries', 'blueberries', 'grapes', 'rice', 'pasta', 'spaghetti', 'oats', 'beans', 'black beans', 'chickpeas',
    'lentils', 'tuna', 'soup', 'broth', 'tomato sauce', 'marinara sauce', 'diced tomatoes', 'salsa', 'cheddar', 'mozzarella',
    'parmesan', 'heavy cream', 'half and half', 'buttermilk', 'sausage', 'pepperoni', 'ground beef', 'ground turkey',
    'coconut milk', 'almond milk', 'soy sauce', 'barbecue sauce', 'hot sauce', 'salad dressing', 'honey', 'maple syrup', 'cereal',
    'crackers', 'quinoa', 'couscous', 'noodles', 'corn', 'peas', 'green beans'];
  return [...new Set([...everyday, ...[...count].filter(([, n]) => n >= 2).map(([c]) => c)])];
}
