// What may be printed on champion gear. Team and league names are typed by players, and we sell the shirt, so:
//   - no pro league, team or big brand names, and no football players' names (they belong to somebody)
//   - no slurs, hate or strong swearing
// checkText returns { text } (tidied) or { error } with a sentence for the buyer.
import FONT from './gear-font.mjs';
import PLAYERS from './gear-players.mjs';

export const NAME_MAX = 28, LEAGUE_MAX = 32;

// Whole words, or neighbouring words run together ("super bowl", "green bay").
const MARKS = new Set(`nfl nfls superbowl superbowls superbowlchampion superbowlchampions lombardi lombarditrophy redzone nflpa probowl
 afc nfc cardinals falcons ravens buffalobills panthers chicagobears dabears bengals clevelandbrowns cowboys broncos detroitlions packers packer
 texans colts jaguars jags chiefs raiders chargers rams miamidolphins dolphins vikings patriots neworleanssaints newyorkgiants nygiants
 jets eagles steelers fortyniners niners 49ers seahawks buccaneers bucs titans commanders redskins cheesehead cheeseheads whodat
 billsmafia greenbay arizonacardinals steelcurtain legionofboom terribletowel gopackgo skol packernation raidernation chiefskingdom
 ncaa cfp marchmadness heisman badgers buckeyes wolverines crimsontide espn nike adidas underarmour yahoo sleeper draftkings
 fanduel disney marvel pokemon starwars starbucks cocacola budweiser budlight millerlite coorslight nba mlb nhl ufc wwe`.split(/\s+/));
// Surnames people know from football and nowhere else, plus a few legends. Full names come from gear-players.mjs.
const STARS = new Set(`mahomes kelce mccaffrey gronkowski gronk burrow tuatagailovoa tagovailoa purdy jefferson4 etienne roethlisberger favre
 brady tombrady tb12 aaronrodgers peytonmanning elimanning drewbrees jerryrice waltpayton walterpayton emmittsmith barrysanders lamarjackson
 joshallen joeburrow justinjefferson jamarrchase ceedeelamb saquon saquonbarkley bijan bijanrobinson jahmyrgibbs amonrastbrown nacua
 pukanacua ceedee kittle deebo jalenhurts dakprescott prescott stroud cjstroud jaydendaniels calebwilliams goff herbert justinherbert
 lamar achane devonachane bowers brockbowers laporta samlaporta diggs stefondiggs wattjj jjwatt tjwatt lynch marshawnlynch beastmode
 kaepernick odell odellbeckham belichick lombardi madden johnmadden ochocinco megatron primetime ojsimpson aaronhernandez`.split(/\s+/));
PLAYERS.forEach((p) => STARS.add(p));
const RUDE_WORDS = new Set(`ass-hole asshole assholes arsehole cock cocks cum cums cumming dick dicks dickhead tit tits titties boob boobs clit
 clits dildo dildos jizz penis vagina anal anus rape raped raper rapist rapists rapey molester molest pedo pedos pedophile incest
 fag fags dyke dykes homo homos tranny trannies spic spics chink chinks gook gooks kike kikes coon coons wetback wetbacks beaner beaners
 towelhead raghead gypsy paki pakis jap japs negro negros darkie retard retards spaz nazi nazis hitler heil heilhitler siegheil
 kkk kukluxklan whitepower whitepride isis alqaeda holocaust lynching 1488 88hh hh88 shit shits shitty twat twats wank wanker wankers
 whore whores hoe hoes slut sluts milf milfs porn porno pornhub onlyfans blowjob blowjobs handjob rimjob bj bjs gangbang epstein diddy
 suicide killyourself kys`.split(/\s+/));
// Bad anywhere inside a word.
const RUDE_INSIDE = ['fuck', 'fuk', 'phuck', 'fvck', 'nigg', 'niqq', 'faggot', 'cunt', 'bitch', 'biatch', 'bullshit', 'shithead', 'shitshow', 'dipshit', 'motherf', 'pussy', 'pussies', 'retarded', 'jackoff', 'cocksuck', 'blowjob', 'buttsex', 'molest', 'hitler'];

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't' };
const plain = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Neighbouring words run together, one to three at a time; single letters spelled out ("f u c k") count as one word. */
function runs(t) {
  const words = [];
  for (const w of t.split(' ').filter(Boolean)) {
    const prev = words[words.length - 1];
    if (w.length === 1 && prev && prev.single) prev.w += w;
    else words.push({ w, single: w.length === 1 });
  }
  const list = words.map((x) => x.w), out = [];
  for (let i = 0; i < list.length; i++) for (let n = 1; n <= 3 && i + n <= list.length; n++) out.push(list.slice(i, i + n).join(''));
  return { list, out };
}
function views(text) {
  const base = plain(text).replace(/['’‘`.]/g, '');
  const straight = base.replace(/[^a-z0-9]+/g, ' ');
  const leet = base.replace(/[013457@$!|+]/g, (c) => LEET[c]).replace(/[^a-z0-9]+/g, ' ');
  // "fuuuck" and "n.f.l." style dodges
  const long = leet.replace(/(.)\1{2,}/g, '$1'), short = leet.replace(/(.)\1+/g, '$1');
  return [...new Set([straight, leet, long, short])].map((v) => runs(v.trim()));
}

export function checkText(raw, max, what) {
  let text = String(raw == null ? '' : raw).normalize('NFC').replace(/[\u2018\u2019`´]/g, '’').replace(/'/g, '’').replace(/\s+/g, ' ').trim();
  if (!text) return { text: '' };
  const odd = [...new Set([...text].filter((c) => !(c in FONT.slab.g) || !(c.toUpperCase() in FONT.slab.g) || !(c.toUpperCase() in FONT.cond.g)))];
  if (odd.length) return { error: 'We can’t print ' + odd.slice(0, 3).join(' ') + ' in the ' + what + '. Letters, numbers and simple punctuation work.' };
  if ([...text].length > max) return { error: 'That ' + what + ' is too long to print. Keep it to ' + max + ' characters.' };
  if (!/[\p{L}\p{N}]/u.test(text)) return { error: 'Type a ' + what + ' with at least one letter or number.' };
  const all = views(text);
  if (all.some((v) => v.out.some((w) => RUDE_WORDS.has(w)) || v.list.some((w) => RUDE_INSIDE.some((r) => w.includes(r))))) {
    return { error: 'We can’t print that ' + what + '. Try a cleaner version.' };
  }
  if (all.some((v) => v.out.some((w) => MARKS.has(w)))) {
    return { error: 'That ' + what + ' uses a pro team, league or brand name we don’t have the rights to print. Change it for the shirt.' };
  }
  if (all.some((v) => v.out.some((w) => STARS.has(w) || (w.endsWith('s') && STARS.has(w.slice(0, -1)))))) {
    return { error: 'That ' + what + ' uses a real player’s name, which we don’t have the rights to print. Change it for the shirt.' };
  }
  return { text };
}
