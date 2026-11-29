// Makes the two example pictures for Stork View's "See example" screens with Gemini image generation.
//   node backseat-view/tools/example_art.mjs   (writes /tmp/example-art/<name>.png; skips ones already in the app)
// Run 2 (2026-11-28, after the credit top-up). Env: GEMINI_KEY. Every request is counted and the total printed, so spend can be tracked.
import fs from 'node:fs';

const KEY = process.env.GEMINI_KEY;
if (!KEY) { console.log('::error::No Gemini key'); process.exit(1); }
const MODELS = ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview'];
const A = 'backseat-view/App/Assets.xcassets';
const items = [
  { name: 'examplecrib', set: 'ExampleCrib', prompt: 'A realistic baby monitor camera frame in black-and-white infrared night vision, looking straight down from above at a newborn baby asleep on their back in a mesh-sided bassinet, wearing a plain sleeper, calm and peaceful, soft grain like a real baby monitor. Landscape 4:3. No text, no timestamp, no logos, no watermark, no borders.' },
  { name: 'examplecar', set: 'ExampleCar', prompt: 'A realistic close-up phone camera photo, daytime, point of view of the camera itself looking slightly down at the face and upper body of a baby peacefully asleep in a rear-facing infant car seat. The baby fills most of the frame, wears a simple long-sleeve cotton onesie, and is correctly buckled: snug five-point harness straps flat over both shoulders with the chest clip fastened at armpit level. Grey car seat padding around the head, soft natural window light. No camera, phone, mount, toys, stickers or labels visible. Landscape 4:3. No text, no logos, no watermark, no borders.' },
];
fs.mkdirSync('/tmp/example-art', { recursive: true });
let requests = 0, failed = 0;
for (const it of items) {
  if (fs.existsSync(`${A}/${it.set}.imageset/${it.name}.jpg`)) continue;
  let done = false, last = '';
  for (const model of MODELS) {
    requests++;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: it.prompt }] }], generationConfig: { responseModalities: ['IMAGE'] } }),
    });
    const body = await r.json().catch(() => ({}));
    const part = (body.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
    if (r.ok && part) { fs.writeFileSync(`/tmp/example-art/${it.name}.png`, Buffer.from(part.inlineData.data, 'base64')); console.log(`made ${it.name} (${model})`); done = true; break; }
    last = `${model} ${r.status} ${JSON.stringify(body).slice(0, 300)}`;
  }
  if (!done) { failed++; console.log(`::warning::${it.name}: ${last}`); }
}
console.log(`GEMINI REQUESTS THIS RUN: ${requests} (failed pictures: ${failed})`);
