// Prints what "What can I make?" would find in each probe photo (photos/vision.json from probe.swift),
// using the app's own matcher (src/lib/pantry.ts). Run from grocery-runner-app: npx tsx tools/fridge/score.mts
import { ingredientsFromScan, labelVocab } from '../../src/lib/pantry';
import { LIBRARY } from '../../src/lib/library';
import { SUGGESTED } from '../../src/lib/recipes';

const fs = await import('node:fs' as string);
const dir = process.argv[2] ?? 'tools/fridge/photos';
const scans = JSON.parse(String(fs.readFileSync(`${dir}/vision.json`, 'utf8'))) as { file: string; labels: never[]; text: string[] }[];
const vocab = labelVocab([...SUGGESTED, ...LIBRARY]);
const lines = scans.map((s) => `${s.file}\t${ingredientsFromScan(s, vocab).map((f) => `${f.name} (${f.how} ${f.sure.toFixed(2)})`).join(', ') || '-'}`);
fs.writeFileSync(`${dir}/found.txt`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
