import { SMITH_QUEST } from '../data/questRewards.js';
import { item, FISH, LOGS, BARS, TIERS, GEMS, BOWS, HIDES, HIDE_PIECES, STAVES, ROBES, ROBE_PIECES } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { RES } from './resources.js';
import { cap } from './state.js';

// Chance helper: low level ~ 25-40%, rising toward ~90%.
const chance = (lvl, req, tool = 1) => Math.min(0.92, 0.28 + (lvl - req) * 0.012 + tool * 0.06);

// Recipes for the station menus.
export function smeltOptions(p) {
  const out = BARS.map((b) => ({ id: b.id + '_bar', lvl: b.lvl, xp: b.xp, needs: b.needs, skill: 'smithing', quest: SMITH_QUEST[b.id] }));
  for (const g of GEMS) out.push({ id: g.id + '_ring', lvl: g.lvl, xp: g.xp * 1.5, needs: { gold_bar: 1, [g.id]: 1 }, skill: 'crafting' });
  return out;
}
const SMITH = [
  ['dagger', 1, 0], ['axe', 1, 1], ['arrowheads', 1, 3, 15], ['pickaxe', 2, 4], ['sword', 2, 6], ['helm', 2, 8],
  ['shield', 3, 11], ['legs', 3, 14], ['greatsword', 3, 16], ['body', 5, 18],
];
export function smithOptions() {
  const out = [];
  for (const t of TIERS) for (const [kind, bars, off, qty] of SMITH) {
    const id = `${t.id}_${kind}`;
    if (!item(id)) continue;
    const lvl = Math.min(100, (BARS.find((b) => b.id === t.id)?.lvl || t.lvl) + off);
    out.push({ id, qty: qty || 1, lvl, xp: (12 + (BARS.find((b) => b.id === t.id)?.lvl || t.lvl) * 0.9) * bars, needs: { [`${t.id}_bar`]: bars }, skill: 'smithing', tool: 'hammer', quest: SMITH_QUEST[t.id] });
  }
  out.push({ id: 'dragonscale_shield', lvl: 88, xp: 500, needs: { starmetal_bar: 2, dragon_scale: 3 }, skill: 'smithing', tool: 'hammer', quest: 'star_fell' });
  return out;
}
export function craftOptions(p, withItem) {
  const out = [];
  if (withItem === 'knife') {
    out.push({ id: 'arrow_shafts', qty: 15, lvl: 1, xp: 5, needs: { pine_logs: 1 }, skill: 'crafting' });
    for (const st of STAVES) out.push({ id: st.id + '_staff', lvl: st.lvl, xp: 30 + st.lvl * 2.2, needs: { [st.logs]: 1, sparks: 5 + Math.floor(st.lvl / 5) }, skill: 'crafting' });
    for (const b of BOWS) out.push({ id: b.id + '_bow', lvl: b.lvl, xp: 25 + b.lvl * 2, needs: { [b.logs]: 1, bowstring: 1 }, skill: 'crafting' });
  }
  if (withItem === 'needle') {
    for (const hd of HIDES) for (const [pc, , , n, off] of HIDE_PIECES) {
      const needs = { [hd.mat]: n, thread: 1 };
      if (hd.extra) needs[hd.extra] = 1;
      out.push({ id: `${hd.id}_${pc}`, lvl: hd.lvl + off, xp: Math.round((14 + hd.lvl * 1.6) * n), needs, skill: 'crafting' });
    }
  }
  if (withItem === 'needle') for (const r of ROBES) for (const [pc, , , n, off] of ROBE_PIECES) {
    const needs = { cloth: n, thread: 1 }; if (r.extra) needs[r.extra] = 1;
    out.push({ id: `${r.id}_${pc}`, lvl: r.lvl + off, xp: Math.round((16 + r.lvl * 1.5) * n), needs, skill: 'crafting' });
  }
  if (withItem === 'chisel') out.push({ id: 'sparks', qty: 8, lvl: 1, xp: 8, needs: { glimmer_shard: 1 }, skill: 'crafting' });
  if (withItem === 'chisel') for (const g of GEMS) out.push({ id: g.id, lvl: g.lvl, xp: g.xp, needs: { ['uncut_' + g.id]: 1 }, skill: 'crafting' });
  if (withItem === 'arrows') for (const t of TIERS.slice(0, 5)) out.push({ id: t.id + '_arrows', qty: 15, lvl: t.lvl, xp: 15 + t.lvl, needs: { arrow_shafts: 15, feathers: 15, [t.id + '_arrowheads']: 15 }, skill: 'crafting' });
  return out;
}
export function cookOptions(p) {
  const out = [];
  for (const f of FISH) if (p.has('raw_' + f.id)) out.push({ id: f.id, lvl: f.cookLvl, xp: f.cookXp, needs: { ['raw_' + f.id]: 1 }, skill: 'cooking', burn: true });
  if (p.has('raw_meat')) out.push({ id: 'meat', lvl: 1, xp: 30, needs: { raw_meat: 1 }, skill: 'cooking', burn: true });
  if (p.has('flour') && p.has('water_jug')) out.push({ id: 'bread', lvl: 1, xp: 40, needs: { flour: 1, water_jug: 1 }, gives: { jug: 1 }, skill: 'cooking' });
  if (p.has('flour') && p.has('berries', 3)) out.push({ id: 'berry_pie', lvl: 20, xp: 80, needs: { flour: 1, berries: 3 }, skill: 'cooking' });
  return out;
}
export function canMake(p, r) {
  if (r.quest && p.d.quests[r.quest] !== 'done') return false;
  if (p.level(r.skill) < r.lvl) return false;
  if (r.tool && !p.hasTool(r.tool)) return false;
  return Object.entries(r.needs).every(([k, n]) => p.has(k, n));
}

// One repeated activity (gathering, making). Returns { tick(): 'continue'|'stop', anim }.
export function makeActivity(game, target, opt) {
  const p = game.player;
  const msg = (t) => game.ui.message(t);
  const d = target?.def;
  if (target?.kind === 'node' && d.type === 'tree') {
    const power = p.toolPower('wc');
    if (!power) return msg('You need an axe to chop this tree.');
    if (p.level('woodcutting') < d.lvl) return msg(`You need Woodcutting level ${d.lvl} to chop ${/^[aeiou]/i.test(target.name || d.name) ? 'an' : 'a'} ${(target.name || d.name).toLowerCase()}.`);
    if (target.depleted) return msg('There is only a stump left.');
    msg('You swing your axe at the tree.');
    return { anim: 'chop', every: 4, tick() {
      if (target.depleted) return 'stop';
      if (!p.canAdd(d.item)) { msg('Your pack is full.'); return 'stop'; }
      if (Math.random() < chance(p.level('woodcutting'), d.lvl, power)) {
        p.add(d.item); p.addXp('woodcutting', d.xp); game.quests.onGather(d.item);
        msg(`You get some ${item(d.item).name.toLowerCase()}.`);
        game.sfx?.('chop');
        if (Math.random() < d.deplete) { game.entities.deplete(target); return 'stop'; }
      }
      return 'continue';
    } };
  }
  if (target?.kind === 'node' && d.type === 'rock') {
    const power = p.toolPower('mine');
    if (!power) return msg('You need a pickaxe to mine this rock.');
    if (p.level('mining') < d.lvl) return msg(`You need Mining level ${d.lvl} to mine this rock.`);
    if (target.depleted) return msg('There is no ore left in this rock right now.');
    msg('You swing your pickaxe at the rock.');
    return { anim: 'mine', every: 4, tick() {
      if (target.depleted) return 'stop';
      if (p.freeSlots() === 0) { msg('Your pack is full.'); return 'stop'; }
      if (Math.random() < chance(p.level('mining'), d.lvl, power)) {
        let got = d.item;
        if (got === 'gems') { const pool = GEMS.filter((g) => Math.random() < 0.6 || g === GEMS[0]); got = 'uncut_' + pool[Math.floor(Math.random() * pool.length)].id; }
        p.add(got); p.addXp('mining', d.xp);
        msg(`You mine some ${item(got).name.toLowerCase()}.`);
        game.entities.deplete(target); return 'stop';
      }
      return 'continue';
    } };
  }
  if (target?.kind === 'node' && d.type === 'fish') {
    if (!p.hasTool(d.tool)) return msg(`You need a ${item(d.tool).name.toLowerCase()} to fish here.`);
    const catches = FISH.filter((f) => d.catches.includes(f.id));
    const minLvl = Math.min(...catches.map((f) => f.lvl));
    if (p.level('fishing') < minLvl) return msg(`You need Fishing level ${minLvl} to fish here.`);
    if (d.bait && !p.has(d.bait)) return msg(`You have no ${item(d.bait).name.toLowerCase()} to use as bait.`);
    msg(d.tool === 'net' ? 'You cast out your net.' : 'You cast out your line.');
    return { anim: 'fish', every: 5, tick() {
      if (!p.canAdd('raw_minnow')) { msg('Your pack is full.'); return 'stop'; }
      if (d.bait && !p.has(d.bait)) { msg('You have run out of bait.'); return 'stop'; }
      const ok = catches.filter((f) => p.level('fishing') >= f.lvl).sort((a, b) => b.lvl - a.lvl);
      for (const f of ok) {
        if (Math.random() < chance(p.level('fishing'), f.lvl) * 0.75) {
          if (d.bait) p.remove(d.bait, 1);
          p.add('raw_' + f.id); p.addXp('fishing', f.xp); game.quests.onGather('raw_' + f.id);
          msg(`You catch ${f.id === 'minnow' ? 'some minnows' : 'a ' + f.name.toLowerCase()}.`);
          break;
        }
      }
      return 'continue';
    } };
  }
  if (target?.kind === 'node' && d.type === 'pick') {
    if (target.depleted) return msg('Nothing left to pick right now.');
    return { anim: 'pick', every: 2, tick() {
      if (!p.canAdd(d.item)) { msg('Your pack is full.'); return 'stop'; }
      p.add(d.item); game.quests.onGather(d.item);
      msg(`You pick some ${item(d.item).name.toLowerCase()}.`);
      target.picks--;
      if (target.picks <= 0) { game.entities.deplete(target); return 'stop'; }
      return 'continue';
    } };
  }
  // Making things from a recipe: opt.recipe, opt.count
  if (opt?.recipe) {
    const r = opt.recipe; let left = opt.count || 1;
    return { anim: r.skill === 'cooking' ? 'cook' : target?.res === 'furnace' || r.id.endsWith('_bar') ? 'smelt' : r.skill === 'smithing' ? 'smith' : 'craft', every: r.skill === 'smithing' ? 5 : 4, tick() {
      if (left <= 0) return 'stop';
      if (!canMake(p, r)) { if (p.level(r.skill) < r.lvl) msg(`You need ${cap(r.skill)} level ${r.lvl}.`); return 'stop'; }
      for (const [k, n] of Object.entries(r.needs)) p.remove(k, n);
      for (const [k, n] of Object.entries(r.gives || {})) p.add(k, n);
      left--;
      if (r.burn) {
        const burnChance = Math.max(0, 0.38 - (p.level('cooking') - r.lvl) * 0.03) * (target?.res === 'range' ? 0.7 : 1);
        if (Math.random() < burnChance) { p.add('burnt_fish'); msg('You accidentally burn it.'); return left > 0 ? 'continue' : 'stop'; }
      }
      if (r.id === 'iron_bar' && Math.random() < Math.max(0, 0.35 - p.level('smithing') * 0.01)) { p.addXp('smithing', 1); msg('The iron is too impure and crumbles.'); return left > 0 ? 'continue' : 'stop'; }
      p.add(r.id, r.qty || 1); p.addXp(r.skill, r.xp); game.quests.onGather(r.id);
      const verb = r.skill === 'cooking' ? 'cook' : r.id.endsWith('_bar') ? 'smelt' : 'make';
      msg(`You ${verb} ${(r.qty || 1) > 1 ? (r.qty + ' ') : (item(r.id).stack || /s$/.test(item(r.id).name) ? '' : 'a ')}${item(r.id).name.toLowerCase()}.`);
      return left > 0 ? 'continue' : 'stop';
    } };
  }
  return null;
}

// Hit roll + damage for one swing.
export function swing(att, def) {
  const acc = Math.min(0.95, Math.max(0.1, 0.55 + (att.atk - def.def) * 0.012 + (att.atkB - def.defB) * 0.006));
  if (Math.random() > acc) return 0;
  const max = Math.max(1, Math.floor(1 + (att.str + att.strB * 0.8) / 5.5));
  return 1 + Math.floor(Math.random() * max);
}

export function monsterStats(id) {
  const m = MONSTERS[id];
  return { atk: m.atk, str: m.str, def: m.def, atkB: m.level * 0.5, strB: m.level * 0.35, defB: m.level * 0.6 };
}

export { RES };
