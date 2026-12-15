// Small talk: what people say when you simply ask how they are. Each kind of person
// has their own worries, so the same question gets a different answer in every doorway.

const POOLS = {
  king: ['Heavy is the head, they say. Mostly it is the neck that complains.', 'I signed forty decrees this morning. One of them was about geese. I do not remember which way I ruled.', 'Between us, I would trade the throne for a chair with a cushion.'],
  queen: ['I am well. The King is also well, he simply has not been told yet.', 'I have read every letter in this keep, including the ones not addressed to me.', 'Stand up straight. There. Now you look like someone I might remember.'],
  fool: ['I am paid to be a fool. Everyone else here does it for free. Ha!', 'I told the King a joke about taxes. He laughed. Then he raised them.', 'Why did the knight cross the road? His horse had opinions. Heh.'],
  guard: ['My feet hurt and nothing has happened. A perfect shift.', 'I once stood here so long a bird built a nest on my helm. I let it finish.', 'If you see trouble, tell it I am on my break.'],
  steward: ['I am fine. The accounts are fine. Do not look at the accounts.', 'Someone moved a candlestick. I will find out who.', 'The keep has two hundred doors and I have one key that fits none of them.'],
  inn: ['Busy enough. The stew is yesterday, the bread is today, and the ale is a matter of opinion.', 'A man slept here three nights and paid in riddles. I am still working on the second one.', 'Mind the third stair. It is not broken, it just likes to be noticed.'],
  shop: ['Trade is slow, so everything is a bargain. Trade is brisk, so everything is a bargain.', 'I counted the stock twice and got two answers. I am going with the larger.', 'If you break it you have bought it. If you fix it, come and see me about a job.'],
  coach: ['The horse and I have an understanding. She decides the speed and I pretend otherwise.', 'Roads are dry, wheels are round. Could not ask for more.', 'I have driven this road a thousand times and the same pothole gets me every one of them.'],
  brambling: ['Good. Day is good. Pot is hot, feet are dry, nobody is chasing me.', 'Tall folk always ask this. Then they do not listen. I am fine!', 'I found a button today. Best day this year.'],
  patron: ['Better now that I am sitting down.', 'I came in for one drink in the spring. What season is it?', 'Do not tell my wife you saw me. Do not tell my wife you did not see me, either. Just nod.'],
  // the other rulers, each worried about their own corner of the realm
  thane_brunna: ['Tired. The east seam caved again and the golems are walking. Good iron always comes with a fight.', 'I could eat a whole goat. I may. Do not tell Hask.', 'Better than yesterday. Yesterday I had to be polite to a man from Harlow.'],
  admiral_saffi: ['The wind is west, the tide is turning and my fleet colours are on a pirate mast. So, middling.', 'Sharp as a gull. Ask me again when the colours are back on the tower.', 'I have not been seasick in thirty years. Land makes me queasy, though.'],
  mother_sedge: ['Old. Older than the boardwalks. Not as old as the fen. Nothing is.', 'My knees creak, my hall creaks, my frog creaks. We get by.', 'I am listening for the bell. You may help by being quiet.'],
  warden_azhar: ['The well is high, the caravans are late and the raiders are early. Ordinary.', 'Well enough. Have you drunk today? Drink. I will wait.', 'A dry wind from the east. I do not like it. It smells of raiders.'],
  lady_zaila: ['I have three caravan masters waiting and all of them are lying to me. It is a good day.', 'My brother worries. I watch. Between us the well stays safe.', 'Bored, honestly. Tell me something I have not heard.'],
  folk: ['Cannot complain. Well, I can, but who has the time?', 'The weather holds, the hens lay, and my knee says rain. One of us is wrong.', 'Same as yesterday, which was the same as the day before. I like it that way.', 'Ask me again after supper.'],
};

function kindOf(ent) {
  const d = ent.def || {}, id = d.id || '', name = (ent.name || '').toLowerCase();
  if (POOLS[id]) return id;
  if (id.startsWith('king')) return 'king';
  if (id.startsWith('queen')) return 'queen';
  if (id.startsWith('jester')) return 'fool';
  if (/guard|vault_keeper/.test(id) || /guard/.test(name)) return 'guard';
  if (/steward|scribe/.test(id)) return 'steward';
  if (d.coach) return 'coach';
  if (d.inn || /_keep$/.test(id)) return 'inn';
  if (d.shop) return 'shop';
  if (d.look?.ears) return 'brambling';
  if (/_p\d+$/.test(id)) return 'patron';
  return 'folk';
}
// The same person gives their lines in turn, so asking twice does not repeat.
export function smallTalk(ent) {
  const pool = POOLS[kindOf(ent)];
  ent.chatN = ((ent.chatN ?? Math.floor(Math.random() * pool.length)) + 1) % pool.length;
  return pool[ent.chatN];
}
