// Chat filter for player messages. Swear words and slurs are masked with stars, links and
// phone numbers are dropped, and long runs of one letter are shortened. It runs on both the
// sender and the reader, so an old or altered client still shows clean text to everyone else.

const ROOTS = [
  'fuck', 'shit', 'cunt', 'bitch', 'bastard', 'dick', 'cock', 'pussy', 'whore', 'slut', 'twat', 'wank',
  'asshole', 'arsehole', 'motherf', 'bollock', 'prick', 'douche', 'jizz', 'cum', 'porn', 'rape', 'nazi',
  'nigg', 'nigga', 'fag', 'faggot', 'retard', 'tranny', 'spic', 'chink', 'kike', 'wetback', 'gook', 'coon',
  'dyke', 'kys', 'killyourself',
];
// Short roots only count as whole words, so "Scunthorpe", "cocktail" and "dickens" stay readable.
const WHOLE = new Set(['cum', 'cock', 'dick', 'prick', 'coon', 'spic', 'fag', 'kys', 'rape', 'twat', 'gook', 'dyke']);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

const norm = (w) => w.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c]).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');

function bad(word) {
  const n = norm(word);
  if (!n) return false;
  for (const r of ROOTS) {
    const rr = r.replace(/(.)\1+/g, '$1');
    if (WHOLE.has(r) ? n === rr || n === rr + 's' : n.includes(rr)) return true;
  }
  return false;
}

export function cleanChat(text) {
  let t = String(text || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 120);
  t = t.replace(/\b(https?:\/\/|www\.)\S+/gi, '[link]').replace(/\b\S+\.(com|net|org|gg|io|ly|xyz|co)\b\S*/gi, '[link]');
  t = t.replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]');
  t = t.replace(/(.)\1{4,}/g, '$1$1$1');
  // Check word by word, and also the whole line with the spaces taken out ("f u c k").
  t = t.split(/(\s+)/).map((w) => (/\s/.test(w) || !bad(w) ? w : '*'.repeat(Math.min(6, w.length)))).join('');
  const squeezed = t.split(/\s+/);
  if (squeezed.length > 2 && squeezed.every((w) => w.length <= 2) && bad(squeezed.join(''))) t = '****';
  return t;
}
