import sys, wave
from piper import PiperVoice
from piper.config import SynthesisConfig
T = "Caught a blue crab? Nice! But is it big enough to keep? Lay the gauge across its back, and look at the two long side spikes. If they reach both points, it's a keeper!"
for v in sys.argv[1:]:
    voice = PiperVoice.load(f"models/{v}.onnx", espeak_data_dir="/opt/homebrew/share/espeak-ng-data")
    with wave.open(f"out/piper_{v}.wav", "wb") as w:
        voice.synthesize_wav(T, w, syn_config=SynthesisConfig(length_scale=1.08))
    print("ok", v)
