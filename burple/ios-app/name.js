// Puts the names from ../name.json into the copied game files. The games are written with the working names
// "Burple", "Burple Run" and "Burple Splat", so a new name only has to change in name.json.
// Usage: node name.js <run|splat> <folder>. Prints the game's title.
const fs = require('fs');
const path = require('path');

const names = JSON.parse(fs.readFileSync(path.join(__dirname, '../name.json'), 'utf8'));
const [game, dir] = process.argv.slice(2);
if (dir) {
  for (const f of fs.readdirSync(dir).filter((x) => /^(index\.html|art3d\.js|packs\.js)$/.test(x))) {
    const file = path.join(dir, f);
    const text = fs.readFileSync(file, 'utf8')
      .replace(/Burple<br>(Run|Splat)/g, (m, g) => names[g.toLowerCase()].replace(/ (?=\S+$)/, '<br>'))
      .replace(/Burple (Run|Splat)/g, (m, g) => names[g.toLowerCase()])
      .replace(/Burple/g, names.hero);
    fs.writeFileSync(file, text);
  }
}
console.log(names[game]);
