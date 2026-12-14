import torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS
dev = "mps" if torch.backends.mps.is_available() else "cpu"
try: m = ChatterboxTTS.from_pretrained(device=dev)
except Exception as e: print("mps failed", e); dev = "cpu"; m = ChatterboxTTS.from_pretrained(device=dev)
T = "Caught a blue crab? Nice! But is it big enough to keep? Lay the gauge across its back, and look at the two long side spikes. If they reach both points, it's a keeper!"
for name, ex, cfg in [("calm", .5, .5), ("warm", .65, .4), ("lively", .85, .3)]:
    torch.manual_seed(7)
    w = m.generate(T, exaggeration=ex, cfg_weight=cfg)
    ta.save(f"out/chatterbox_{name}.wav", w.cpu(), m.sr); print("ok", name, dev, round(w.shape[-1] / m.sr, 1))
