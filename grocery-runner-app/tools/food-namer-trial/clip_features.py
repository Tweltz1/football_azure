#!/usr/bin/env python3
"""Food namer trial: the same training crops as tools/food-namer, but with TinyCLIP image embeddings (MIT
license, github.com/wkcn/TinyCLIP; ToteTrack's namer already ships one on the phone) instead of Apple's
feature print. Writes the same files as features.swift so fit.py trains on them unchanged:
<out>/features.f32 (float32 rows) and <out>/index.json ([split, label, key] per row).

The phone would squash each part of the photo to 224x224 the same way, so training does too.
Usage: python clip_features.py <crops dir> <out dir> [--model wkcn/TinyCLIP-ViT-61M-32-Text-29M-LAION400M]
"""
import argparse
import json
import os
import time

import numpy as np
import torch
from PIL import Image
from transformers import CLIPModel

MEAN = torch.tensor([0.48145466, 0.4578275, 0.40821073]).view(1, 3, 1, 1)
STD = torch.tensor([0.26862954, 0.26130258, 0.27577711]).view(1, 3, 1, 1)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('crops')
    p.add_argument('out')
    p.add_argument('--model', default='wkcn/TinyCLIP-ViT-61M-32-Text-29M-LAION400M')
    p.add_argument('--batch', type=int, default=64)
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True)
    torch.set_num_threads(os.cpu_count() or 4)
    model = CLIPModel.from_pretrained(a.model).eval()

    files = []
    for split in ('train', 'test'):
        d = os.path.join(a.crops, split)
        for label in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            if label.startswith('.'):
                continue
            for f in sorted(os.listdir(os.path.join(d, label))):
                if f.endswith('.jpg'):
                    files.append((split, label, os.path.join(d, label, f)))
    print(f'pictures: {len(files)}, model {a.model}', flush=True)

    rows, index, started = [], [], time.time()
    for i in range(0, len(files), a.batch):
        chunk, ims = files[i:i + a.batch], []
        ok = []
        for split, label, path in chunk:
            try:
                im = Image.open(path).convert('RGB').resize((224, 224), Image.BICUBIC)
            except Exception:  # noqa: BLE001
                continue
            ims.append(torch.from_numpy(np.asarray(im, dtype=np.float32) / 255).permute(2, 0, 1))
            ok.append((split, label, path))
        if not ims:
            continue
        with torch.no_grad():
            x = (torch.stack(ims) - MEAN) / STD
            f = model.visual_projection(model.vision_model(pixel_values=x).pooler_output)
        rows.append(f.numpy().astype('<f4'))
        index += [[s, l, f'{s}/{l}/{os.path.basename(pth)}'] for s, l, pth in ok]
        if (i // a.batch) % 50 == 0:
            print(f'  {len(index)}/{len(files)} ({int(time.time() - started)}s)', flush=True)
    np.concatenate(rows).tofile(os.path.join(a.out, 'features.f32'))
    json.dump(index, open(os.path.join(a.out, 'index.json'), 'w'))
    print(f'embeddings: {len(index)} x {rows[0].shape[1]} in {int(time.time() - started)}s', flush=True)


if __name__ == '__main__':
    main()
