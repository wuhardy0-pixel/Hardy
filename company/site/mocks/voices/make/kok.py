import sys, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
print([v for v in k.get_voices() if v[:2] in ("af","am","bf","bm")])
TEXT = "Caught a blue crab? Nice! But is it big enough to keep? Lay the gauge across its back, and look at the two long side spikes. If they reach both points, it's a keeper!"
import os; os.makedirs("out", exist_ok=True)
for v in sys.argv[1:]:
    a, sr = k.create(TEXT, voice=v, speed=0.95, lang="en-gb" if v[0]=="b" else "en-us")
    sf.write(f"out/kokoro_{v}.wav", a, sr); print("ok", v, round(len(a)/sr,1))
