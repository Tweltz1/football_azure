import { ITEM_HINTS, KILL_HINTS } from '../data/hints.js';
import { QUESTS, QUEST } from '../data/quests.js';
import { NPCS } from '../data/world.js';
import { item } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { cap } from './state.js';

const npcName = (id) => NPCS.find((n) => n.id === id)?.name || id;

export class QuestLog {
  constructor(game) { this.g = game; }
  get q() { return this.g.player.d.quests; }
  status(id) { const s = this.q[id]; return s === 'done' ? 'done' : s === undefined ? 'new' : 'active'; }
  step(id) { const s = this.q[id]; return typeof s === 'number' ? QUEST[id].steps[s] : null; }
  doneCount() { return QUESTS.filter((q) => this.q[q.id] === 'done').length; }

  missingReqs(q) {
    const p = this.g.player; const out = [];
    for (const [s, l] of Object.entries(q.req?.skills || {})) if (p.level(s) < l) out.push(`${cap(s)} ${l}`);
    for (const id of q.req?.quests || []) if (this.q[id] !== 'done') out.push(QUEST[id].name);
    return out;
  }

  // Dialogue for an NPC: returns { lines, options? } or null to fall back to idle talk.
  talk(npcId) {
    const p = this.g.player;
    // 1. Active steps that involve this NPC.
    for (const q of QUESTS) {
      const s = this.step(q.id);
      if (!s || s.npc !== npcId) continue;
      if (s.need) {
        const missing = Object.entries(s.need).filter(([k, n]) => !p.has(k, n));
        if (missing.length) return { lines: [`Still waiting on ${missing.map(([k, n]) => `${n > 1 ? n + ' ' : ''}${item(k).name.toLowerCase()}`).join(' and ')}.`] };
        if (!s.keep) for (const [k, n] of Object.entries(s.need)) p.remove(k, n);
      }
      const lines = [...s.say];
      this.#advance(q);
      return { lines, quest: q.name };
    }
    // 2. A quest this NPC can start.
    for (const q of QUESTS) {
      if (q.start !== npcId || this.status(q.id) !== 'new') continue;
      const miss = this.missingReqs(q);
      if (miss.length) continue;
      return { lines: [q.steps[0].npc === npcId ? q.steps[0].say[0] : 'I could use some help.'], offer: q };
    }
    return null;
  }
  accept(q) {
    this.q[q.id] = 0;
    this.g.ui.message(`Quest started: ${q.name}`, 'quest');
    const s = this.step(q.id);
    const lines = s.npc === q.start && !s.need ? s.say.slice(1) : [];
    if (s.npc === q.start && !s.need) this.#advance(q);
    this.g.events.emit('quests');
    return lines;
  }
  #advance(q) {
    const s = this.step(q.id);
    if (s?.give) for (const [k, n] of Object.entries(s.give)) { if (!this.g.player.add(k, n)) this.#bankIt(k, n); }
    const next = this.q[q.id] + 1;
    if (next >= q.steps.length) return this.#complete(q);
    this.q[q.id] = next;
    this.g.player.d.flags['kills_' + q.id] = 0;
    this.g.events.emit('quests');
    this.g.ui.message(this.hint(q.id), 'quest');
    this.#autoCheck(q);
  }
  #bankIt(k, n) { const b = this.g.player.d.bank; b[k] = (b[k] || 0) + n; this.g.ui.message(`Your pack was full, so ${item(k).name.toLowerCase()} went to your hearth chest.`); }
  #complete(q) {
    this.q[q.id] = 'done';
    const p = this.g.player;
    for (const [s, x] of Object.entries(q.reward.xp || {})) p.addXp(s, x);
    if (q.reward.coins) p.add('coins', q.reward.coins);
    for (const [k, n] of Object.entries(q.reward.items || {})) if (!p.add(k, n)) this.#bankIt(k, n);
    this.g.events.emit('quests');
    this.g.ui.questComplete(q);
    if (q.unlock) this.g.ui.message(q.unlock.text, 'quest');
    this.g.save();
  }
  #autoCheck(q) {
    const s = this.step(q.id);
    if (s?.drop && this.g.player.has(s.item)) this.#advance(q);
  }
  hint(id) { const s = this.step(id); return s ? s.hint : ''; }

  // A nudge for the step you are on. It looks at what you already carry, so it moves on as you do.
  clue(id) {
    const s = this.step(id), p = this.g.player;
    if (!s) return '';
    const have = (k, n = 1) => p.count(k) >= n || (k === 'hammer' && p.hasTool?.(k));
    const ladder = (k, depth = 0) => {
      const L = ITEM_HINTS[k]; if (!L || depth > 4) return null;
      for (const rung of L) {
        if (typeof rung === 'string') return rung;
        if (!have(rung[0])) return rung[1] || ladder(rung[0], depth + 1);
      }
      return null;
    };
    if (s.need) {
      for (const [k, n] of Object.entries(s.need)) {
        const got = p.count(k); if (got >= n) continue;
        const t = ladder(k);
        const tally = n > 1 && got ? ` You have ${got} of ${n} so far.` : '';
        if (t) return t + tally;
        return `${item(k).name} is not something you can make or buy. Think back to what you were told.${tally}`;
      }
      return `You have everything. ${s.npc ? 'Take it back.' : ''}`.trim();
    }
    if (s.kill) return KILL_HINTS[s.kill] || `Ask around about where to find ${MONSTERS[s.kill]?.name?.toLowerCase() || 'them'}.`;
    if (s.npc) return 'Someone is waiting to hear from you. The gold arrow knows the way.';
    return 'Look around where the trail leads. Something there can be tapped.';
  }

  onKill(monsterId) {
    for (const q of QUESTS) {
      const s = this.step(q.id);
      if (!s) continue;
      if (s.kill === monsterId) {
        const k = 'kills_' + q.id;
        const n = (this.g.player.d.flags[k] || 0) + 1;
        this.g.player.d.flags[k] = n;
        if (n >= s.n) this.#advance(q);
        else this.g.ui.message(`${q.name}: ${n} of ${s.n}.`, 'quest');
      }
    }
  }
  // Extra drop for an active drop step.
  questDrop(monsterId) {
    for (const q of QUESTS) {
      const s = this.step(q.id);
      if (s?.drop === monsterId && !this.g.player.has(s.item) && Math.random() < s.chance) return s.item;
    }
    return null;
  }
  onGather(itemId) {
    for (const q of QUESTS) { const s = this.step(q.id); if (s?.drop && s.item === itemId) this.#autoCheck(q); }
  }
  onPickup(itemId) { this.onGather(itemId); }
  checkReach(x, z) {
    for (const q of QUESTS) {
      const s = this.step(q.id);
      if (s?.reach && Math.hypot(x - s.reach.x, z - s.reach.z) < s.reach.r) {
        this.g.ui.dialog({ name: q.name, lines: s.say });
        this.#advance(q);
      }
    }
  }
  describe(q) {
    const st = this.status(q.id);
    if (st === 'new') {
      const miss = this.missingReqs(q);
      return { st, text: `Start by talking to ${npcName(q.start)} (${q.region}).`, miss };
    }
    if (st === 'done') return { st, text: 'Completed.' };
    return { st, text: this.hint(q.id), progress: this.step(q.id)?.kill ? `${this.g.player.d.flags['kills_' + q.id] || 0} of ${this.step(q.id).n}` : null };
  }
}
