// Football player names the champion gear shop won't print (a player's name on a product needs the player's OK).
//   node scripts/gear-players.mjs <path to playoffPlayers.ts from the live branch>  -> weltzcraft-site/gear-players.mjs
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2], 'utf8');
const squash = (t) => t.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, '');
const names = [...src.matchAll(/name: "([^"]+)", team: "[A-Z]+", position: "(\w+)"/g)].filter((m) => m[2] !== 'DEF')
  .map((m) => squash(m[1].replace(/\s+(Jr\.?|Sr\.?|II|III|IV|V)$/i, '')));
const out = [...new Set(names)].sort();
fs.writeFileSync('weltzcraft-site/gear-players.mjs', `// Made by scripts/gear-players.mjs.\nexport default '${out.join(' ')}'.split(' ');\n`);
console.log(out.length, 'names');
