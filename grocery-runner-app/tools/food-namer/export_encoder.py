#!/usr/bin/env python3
"""Food namer, last step: the TinyCLIP image encoder (MIT license) as a Core ML model for the phone.

Input: a 224x224 RGB picture (Vision squashes each part of the photo to fit, like clip_features.py does).
Output "embedding": the raw image embedding; the app L2-normalizes it and runs the namer head from fit.py
(hidden.f32 + namer.f32) on it. Weights are stored as 8-bit, like ToteTrack's namer.
Usage: python export_encoder.py OUT_DIR [--model wkcn/TinyCLIP-ViT-61M-32-Text-29M-LAION400M]
"""
import argparse
import os

import coremltools as ct
import torch
from transformers import CLIPModel

MEAN = [0.48145466, 0.4578275, 0.40821073]
STD = [0.26862954, 0.26130258, 0.27577711]


class Encoder(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model
        self.register_buffer('mean', torch.tensor(MEAN).view(1, 3, 1, 1))
        self.register_buffer('std', torch.tensor(STD).view(1, 3, 1, 1))

    def forward(self, image):
        x = (image - self.mean) / self.std
        return self.model.visual_projection(self.model.vision_model(pixel_values=x).pooler_output)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('out')
    p.add_argument('--model', default='wkcn/TinyCLIP-ViT-61M-32-Text-29M-LAION400M')
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True)
    enc = Encoder(CLIPModel.from_pretrained(a.model).eval()).eval()
    example = torch.rand(1, 3, 224, 224)
    with torch.no_grad():
        traced = torch.jit.trace(enc, example)
    ml = ct.convert(
        traced,
        inputs=[ct.ImageType(name='image', shape=example.shape, scale=1 / 255.0, color_layout=ct.colorlayout.RGB)],
        outputs=[ct.TensorType(name='embedding')],
        convert_to='mlprogram',
        minimum_deployment_target=ct.target.iOS16,
        compute_precision=ct.precision.FLOAT16,
    )
    ml = ct.optimize.coreml.linear_quantize_weights(ml, ct.optimize.coreml.OptimizationConfig(
        global_config=ct.optimize.coreml.OpLinearQuantizerConfig(mode='linear_symmetric', weight_threshold=2048)))
    ml.short_description = f'Shop Stride food namer image encoder ({a.model}, MIT license)'
    ml.save(os.path.join(a.out, 'FoodEncoder.mlpackage'))
    print('saved FoodEncoder.mlpackage')


if __name__ == '__main__':
    main()
