import sys, json, soundfile as sf, numpy as np
from kokoro_onnx import Kokoro
k = Kokoro('/tmp/w/kokoro-v1.0.onnx', '/tmp/w/voices-v1.0.bin')
lines = json.load(open(sys.argv[1]))
for name, voice, speed, text in lines:
    s, sr = k.create(text, voice=voice, speed=speed, lang='en-us')
    sf.write(f'/home/user/ad/vo/{name}.wav', s, sr)
    print(name, round(len(s)/sr, 2))
