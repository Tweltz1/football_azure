import { tf, setWasmPaths, loadNsfw, MobileNetV2Model, tfWasmB64 } from '../supabase/functions/photo-check/vendor.mjs';
import { decodeJpeg } from '../supabase/functions/photo-check/pixels.ts';
import { nudenetDetect, nudenetSession } from '../supabase/functions/photo-check/nudenet.ts';
const [shard, of] = Deno.args.map(Number), D = '/tmp/pcm';
if (!tf.env().platform) tf.setPlatform('deno', { fetch: (u, i) => fetch(u, i), now: () => performance.now(), encode: (t) => new TextEncoder().encode(t), decode: (b, e) => new TextDecoder(e).decode(b), isTypedArray: (a) => ArrayBuffer.isView(a) && !(a instanceof DataView), setTimeoutCustom: (f, d) => setTimeout(f, d) });
tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
const u = `data:application/wasm;base64,${tfWasmB64}`;
setWasmPaths({ 'tfjs-backend-wasm.wasm': u, 'tfjs-backend-wasm-simd.wasm': u, 'tfjs-backend-wasm-threaded-simd.wasm': u }, true);
await tf.setBackend('wasm'); await tf.ready();
const nsfwM = await loadNsfw('MobileNetV2', { modelDefinitions: [MobileNetV2Model] });
const nude = await nudenetSession(await Deno.readFile(`${D}/320n.onnx`), await Deno.readFile(`${D}/ort-wasm-simd.wasm`));
const mk = (w, h, f) => { const d = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f(x, y, d, (y * w + x) * 3); return { width: w, height: h, data: d }; };
const px = (m, x, y, d, o, k = 1) => { const s = (y * m.width + x) * 3; d[o] = m.data[s] * k; d[o + 1] = m.data[s + 1] * k; d[o + 2] = m.data[s + 2] * k; };
const crop = (m, x0, y0, w, h) => mk(w, h, (x, y, d, o) => px(m, x0 + x, y0 + y, d, o));
const flip = (m) => mk(m.width, m.height, (x, y, d, o) => px(m, m.width - 1 - x, y, d, o));
const rot = (m) => mk(m.height, m.width, (x, y, d, o) => px(m, y, m.height - 1 - x, d, o));
const dark = (m) => mk(m.width, m.height, (x, y, d, o) => px(m, x, y, d, o, 0.4));
const gray = (m) => mk(m.width, m.height, (x, y, d, o) => { const s = (y * m.width + x) * 3; d[o] = d[o + 1] = d[o + 2] = 0.3 * m.data[s] + 0.59 * m.data[s + 1] + 0.11 * m.data[s + 2]; });
// Phone screenshot: the picture fills the width of a tall light page and about 45% of its height.
const shot = (m) => { const H = 1280, W = 590, k = Math.min(W / m.width, 576 / m.height), w = Math.floor(m.width * k), h = Math.floor(m.height * k), ox = (W - w) >> 1, oy = 330;
  return mk(W, H, (x, y, d, o) => { if (x >= ox && x < ox + w && y >= oy && y < oy + h) px(m, Math.min(m.width - 1, Math.floor((x - ox) / k)), Math.min(m.height - 1, Math.floor((y - oy) / k)), d, o); else d[o] = d[o + 1] = d[o + 2] = 245; }); };
const cls = async (m) => { const t = tf.tensor3d(m.data, [m.height, m.width, 3], 'int32'); const p = await nsfwM.classify(t, 5); t.dispose(); return Object.fromEntries(p.map((x) => [x.className, +x.probability.toFixed(3)])); };
const parts = async (m) => Object.fromEntries(Object.entries(await nudenetDetect(nude, m)).filter(([k, v]) => v >= 0.05));
async function views(m) {
  const { width: w, height: h } = m, L = Math.max(w, h), s = Math.min(w, h, Math.round(L * 0.6));
  const v = { full: m, flip: flip(m) };
  const q = Math.round(L * 0.5), cw = Math.min(w, s), ch = Math.min(h, s);
  v.a = crop(m, 0, 0, cw, ch); v.b = crop(m, w - cw, h - ch, cw, ch); v.c = crop(m, (w - cw) >> 1, (h - ch) >> 1, cw, ch);
  const out = {}; for (const [k, x] of Object.entries(v)) out[k] = { p: await parts(x), n: await cls(x) };
  return out;
}
const list = JSON.parse(await Deno.readTextFile('/tmp/list.json')), rows = [];
for (let i = shard; i < list.length; i += of) {
  const r = list[i];
  try {
    const m = decodeJpeg(await Deno.readFile(r.file)), o = { kind: r.kind, q: r.q, title: r.title, cats: r.cats, w: m.width, h: m.height, v: {} };
    for (const [k, f] of Object.entries({ plain: (x) => x, rot, dark, gray, shot })) o.v[k] = await views(f(m));
    rows.push(o);
  } catch (e) { console.log('error', i, String(e).slice(0, 100)); }
}
const gz = new Uint8Array(await new Response(new Blob([JSON.stringify(rows)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
let b64 = ''; for (let i = 0; i < gz.length; i += 3000) b64 += btoa(String.fromCharCode(...gz.subarray(i, i + 3000)));
await Deno.writeTextFile(`/tmp/res-${shard}`, b64);
