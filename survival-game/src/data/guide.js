// Per-skill level guide: what unlocks at each level, the XP it gives, and where to find it.
import { item, FISH, LOGS, BARS, TIERS, GEMS, BOWS, HIDES, HIDE_PIECES, SPELLS } from './items.js';
import { MONSTERS } from './monsters.js';
import { RESOURCES, SPAWNS } from './world.js';
import { RES } from '../game/resources.js';
import { regionAt } from '../world/heightfield.js';
import { smithOptions, craftOptions, smeltOptions } from '../game/actions.js';

const where = (list, key, id) => {
  const names = new Set();
  for (const r of list) if (r[key] === id) { const g = regionAt(r.x, r.z); if (g) names.add(g.name); }
  return [...names].join(', ');
};
const resWhere = (pred) => {
  const names = new Set();
  for (const r of RESOURCES) if (pred(RES[r.kind] || {}, r.kind)) { const g = regionAt(r.x, r.z); if (g) names.add(g.name); }
  return [...names].join(', ');
};
const gear = (stat) => {
  const out = [];
  for (const it of Object.values(item.all())) if (it.req?.[stat] && it.equip) out.push({ lvl: it.req[stat], id: it.id, text: `Wear ${it.name.toLowerCase()}` });
  return out;
};

export const HOW = {
  attack: 'Fight monsters with Accurate style. Higher Attack lets you hit more often and wield stronger weapons.',
  strength: 'Fight with Aggressive style. Higher Strength raises your biggest hit.',
  defence: 'Fight with Defensive style. Higher Defence makes you harder to hit and lets you wear heavier armour.',
  hitpoints: 'Rises by itself with every hit you land in any fight. Each level is one more point of health.',
  magic: 'Hold a staff, carry sparks and attack. Mine Glimmerstone and cut the shards with a chisel to make sparks. Pick your spell in the Gear tab.',
  archery: 'Equip a bow and arrows, then attack from range. Better bows need higher Archery.',
  woodcutting: 'Tap a tree with an axe in your pack. Better trees give more XP but need higher levels and fall slower.',
  firemaking: 'Use a tinderbox on logs in your pack. Better logs burn hotter and give more XP.',
  fishing: 'Tap a fishing spot with the right gear: a net, a rod with bait or feathers, or a harpoon.',
  cooking: 'Use raw food on a campfire or range. You burn less as your level rises.',
  mining: 'Tap a rock with a pickaxe in your pack. Rarer rocks take longer to come back.',
  smithing: 'Smelt ore into bars at a furnace, then hammer bars into gear at an anvil.',
  crafting: 'Use a needle, knife or chisel on materials to make armour, bows, arrows and jewellery.',
};

export function guideFor(skill) {
  let rows = [];
  const add = (lvl, id, text, xp, at) => rows.push({ lvl, id, text, xp, at });
  if (skill === 'woodcutting') {
    for (const [k, d] of Object.entries(RES)) if (d.type === 'tree') add(d.lvl, d.item, `Chop ${d.name.toLowerCase()} trees`, d.xp, resWhere((_, kk) => kk === k));
    for (const t of TIERS) add(t.lvl, t.id + '_axe', `Use a ${t.name.toLowerCase()} axe (chops faster)`);
  } else if (skill === 'mining') {
    for (const [k, d] of Object.entries(RES)) if (d.type === 'rock') add(d.lvl, d.item === 'gems' ? 'uncut_jade' : d.item, `Mine ${d.name.toLowerCase()}`, d.xp, resWhere((_, kk) => kk === k));
    for (const t of TIERS) add(t.lvl, t.id + '_pickaxe', `Use a ${t.name.toLowerCase()} pickaxe`);
  } else if (skill === 'fishing') {
    for (const f of FISH) add(f.lvl, 'raw_' + f.id, `Catch ${f.name.toLowerCase()} (${f.tool})`, f.xp, resWhere((d) => d.catches?.includes(f.id)));
  } else if (skill === 'cooking') {
    add(1, 'meat', 'Cook meat', 30); add(1, 'bread', 'Bake bread', 40); add(20, 'berry_pie', 'Bake berry pie', 80);
    for (const f of FISH) add(f.cookLvl, f.id, `Cook ${f.name.toLowerCase()} (heals ${f.heal})`, f.cookXp);
  } else if (skill === 'firemaking') {
    for (const l of LOGS) add(l.lvl, l.id, `Light ${l.name.toLowerCase()}`, l.fire);
  } else if (skill === 'smithing') {
    for (const r of smeltOptions()) if (r.skill === 'smithing') add(r.lvl, r.id, `Smelt ${item(r.id).name.toLowerCase()}`, r.xp);
    for (const r of smithOptions()) add(r.lvl, r.id, `Smith ${item(r.id).name.toLowerCase()}`, Math.round(r.xp));
  } else if (skill === 'crafting') {
    for (const w of ['needle', 'knife', 'chisel', 'arrows']) for (const r of craftOptions(null, w)) add(r.lvl, r.id, `Make ${item(r.id).name.toLowerCase()}`, Math.round(r.xp));
    for (const r of smeltOptions()) if (r.skill === 'crafting') add(r.lvl, r.id, `Make ${item(r.id).name.toLowerCase()}`, Math.round(r.xp));
  } else if (skill === 'archery') {
    rows = gear('archery');
  } else if (skill === 'magic') {
    rows = gear('magic');
    for (const sp of SPELLS) add(sp.lvl, 'sparks', `Cast ${sp.name.toLowerCase()} (${sp.cost} sparks, hits up to ${sp.max})`, sp.xp);
  } else if (skill === 'attack' || skill === 'strength' || skill === 'defence') {
    rows = gear(skill);
  }
  if (['attack', 'strength', 'defence', 'hitpoints', 'archery', 'magic'].includes(skill)) {
    for (const [id, m] of Object.entries(MONSTERS)) add(Math.max(1, Math.round(m.level * 0.8)), null, `Fight ${m.name.toLowerCase()} (level ${m.level}${m.boss ? ', boss' : ''})`, null, where(SPAWNS, 'm', id));
  }
  const seen = new Set();
  return rows.filter((r) => { const k = r.lvl + r.text; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.lvl - b.lvl);
}
