// Makes public/models/person.glb from Quaternius' free Universal Animation Library 1 + 2 (CC0).
// node tools/person.mjs UAL1_Standard.glb UAL2_Standard.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, dedup, quantize, weld, simplify } from '@gltf-transform/functions';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const a = await io.read(process.argv[2]), b = await io.read(process.argv[3]);
const KEEP_A = ['Idle_Loop', 'Jog_Fwd_Loop', 'Walk_Loop', 'Dance_Loop'], KEEP_B = ['Idle_Lantern_Loop', 'Idle_FoldArms_Loop'];
for (const x of a.getRoot().listAnimations()) if (!KEEP_A.includes(x.getName())) { x.listChannels().forEach((c) => c.dispose()); x.listSamplers().forEach((q) => q.dispose()); x.dispose(); }
const nodes = new Map(a.getRoot().listNodes().map((n) => [n.getName(), n])), buf = a.getRoot().listBuffers()[0];
const copy = (acc) => a.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buf);
for (const x of b.getRoot().listAnimations()) {
  if (!KEEP_B.includes(x.getName())) continue;
  const y = a.createAnimation(x.getName());
  for (const c of x.listChannels()) {
    const s = c.getSampler(), t = a.createAnimationSampler().setInput(copy(s.getInput())).setOutput(copy(s.getOutput())).setInterpolation(s.getInterpolation());
    y.addSampler(t).addChannel(a.createAnimationChannel().setSampler(t).setTargetNode(nodes.get(c.getTargetNode().getName())).setTargetPath(c.getTargetPath()));
  }
}
// Scale never changes, and fingers only need their first pose.
for (const x of a.getRoot().listAnimations()) for (const c of x.listChannels()) if (c.getTargetPath() === 'scale' || (c.getTargetPath() === 'translation' && c.getTargetNode().getName() !== 'pelvis')) { const q = c.getSampler(); c.dispose(); q.dispose(); }
await a.transform(resample(), dedup(), prune(), quantize({ pattern: /^(NORMAL|WEIGHTS|JOINTS)/, quantizeWeight: 8 }));
await io.write('public/models/person.glb', a);
