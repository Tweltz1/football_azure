// Records the game's sound to files, faster than real time, and measures it. Also takes an old copy of audio.js to compare.
// node tools/listen.cjs <folder> [seconds] [audio.js]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const [dir, secs = '120', file = path.join(__dirname, '../src/audio.js')] = process.argv.slice(2);
const NAMES = 'tap take win lost wrong hello rewind minute gate shut plate lamp jig bell whistle tick chime midnight'.split(' ');
const wav = (L, R, sr) => { const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767, 44 + i * 4); b.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767, 46 + i * 4); } return b; };
(async () => {
  const s = http.createServer((q, r) => { const js = q.url.startsWith('/audio.js'); r.writeHead(200, { 'Content-Type': js ? 'text/javascript' : 'text/html' }); r.end(js ? fs.readFileSync(file) : '<title>x</title>'); }).listen(0), b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => { console.log('ERR', e.message); process.exitCode = 1; }); await p.goto(`http://localhost:${s.address().port}/`);
  // An offline recorder dressed up as the live one: it stops every tenth of a second so the waltz can write its next notes.
  const record = (len, play, music) => p.evaluate(async ([len, play, music]) => {
    const SR = 44100, O = new OfflineAudioContext(2, SR * len, SR); Object.defineProperty(O, 'state', { value: 'running' }); let tick; const real = window.setInterval; window.AudioContext = function () { return O; }; window.setInterval = (f) => { tick = f; return 0; }; const m = await import('/audio.js?' + Math.random()); m.wake(); window.setInterval = real;
    if (play) m.sfx(play, 1); if (music) { tick(); for (let t = 0.1; t < len; t += 0.1) O.suspend(t).then(() => { tick(); OfflineAudioContext.prototype.resume.call(O); }); }
    const a = await O.startRendering(), str = (x) => { const u = new Uint8Array(x.buffer); let q = ''; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(q); }; return [0, 1].map((c) => str(a.getChannelData(c)));
  }, [len, play, music]);
  const save = async (name, len, play, music) => { const [L, R] = (await record(len, play, music)).map((x) => { const u = Buffer.from(x, 'base64'); return new Float32Array(u.buffer, u.byteOffset, u.length / 4); }); let peak = 0, sum = 0; for (const x of L) { peak = Math.max(peak, Math.abs(x)); sum += x * x; } let top = 0; for (let i = 0; i + 13230 < L.length; i += 4410) { let q = 0; for (let j = 0; j < 13230; j++) q += L[i + j] ** 2; top = Math.max(top, q / 13230); } const dB = (x) => (20 * Math.log10(x || 1e-9)).toFixed(1).padStart(6); console.log(name.padEnd(10), 'peak', dB(peak), ' average', dB(Math.sqrt(sum / L.length)), ' loudest 0.3 s', dB(Math.sqrt(top))); fs.writeFileSync(path.join(dir, name + '.wav'), wav(L, R, 44100)); };
  await save('music', +secs, null, true); for (const n of NAMES) await save(n, n === 'jig' || n === 'chime' || n === 'midnight' ? 4 : 2, n, false);
  await b.close(); s.close();
})();
