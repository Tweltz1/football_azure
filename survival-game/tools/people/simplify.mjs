// node simplify.mjs <dir>  — reads job files (pos f32, idx u32, ratio) and writes simplified indices.
import { MeshoptSimplifier } from '/home/user/sculpt/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptSimplifier.ready;
const dir = process.argv[2];
const rd = (f) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const jobs = JSON.parse(fs.readFileSync(dir + '/jobs.json'));
for (const j of jobs) {
  const pos = new Float32Array(rd(`${dir}/${j.id}.pos`));
  const idx = new Uint32Array(rd(`${dir}/${j.id}.idx`));
  const target = Math.floor(idx.length * j.ratio / 3) * 3;
  let out;
  try { [out] = MeshoptSimplifier.simplify(idx, pos, 3, target, j.err ?? 0.02, ['LockBorder']); }
  catch (e) { console.error('simplify failed', j.id, idx.length, pos.length / 3, target, Math.max(...idx)); out = idx; }
  fs.writeFileSync(`${dir}/${j.id}.out`, Buffer.from(out.buffer, out.byteOffset, out.byteLength));
}
