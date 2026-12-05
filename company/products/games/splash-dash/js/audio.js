"use strict";
// Splash Dash — little sound effects made with WebAudio (no sound files).
const SFX = (() => {
  let ac = null, master = null, noiseBuf = null, muted = false, amb = null, vol = 0.7;
  try { const v = parseFloat(localStorage.getItem("splashdash.sfxvol")); if (!isNaN(v)) vol = v; } catch (e) {}
  try { muted = localStorage.getItem("splashdash.mute") === "1"; } catch (e) {}
  function init() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = muted ? 0 : vol; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  function tone(f, dur, type = "sine", vol = 0.12, f2 = null, when = 0) {
    if (!ac) return; const t = ac.currentTime + when;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, lo, hi, vol, attack = 0.005) {
    if (!ac) return; const t = ac.currentTime;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = (lo + hi) / 2; f.Q.value = (lo + hi) / 2 / Math.max(50, hi - lo);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function loop(lo, hi, vol) {
    if (!ac) return null;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = hi;
    const g = ac.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(master); s.start();
    g.gain.linearRampToValueAtTime(vol, ac.currentTime + 1);
    return { s, g };
  }
  return {
    init, get ctx() { return ac; }, get vol() { return vol; },
    setVol(v) { vol = v; try { localStorage.setItem("splashdash.sfxvol", v); } catch (e) {} if (master) master.gain.value = muted ? 0 : vol; },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem("splashdash.mute", muted ? "1" : "0"); } catch (e) {} if (master) master.gain.value = muted ? 0 : vol; return muted; },
    splash(v = 1) { noise(0.22 + 0.15 * v, 700, 2600, 0.08 + 0.1 * v); },
    bigSplash() { noise(0.6, 300, 2200, 0.3, 0.01); },
    beep(high) { tone(high ? 1046 : 660, high ? 0.5 : 0.18, "square", 0.08); },
    whistle() { tone(2200, 0.25, "sine", 0.1, 2600); tone(2600, 0.3, "sine", 0.08, 2300, 0.25); },
    perfect() { tone(1320, 0.09, "sine", 0.06); },
    good() { tone(880, 0.07, "sine", 0.04); },
    bad() { tone(220, 0.12, "triangle", 0.06); },
    breath() { noise(0.25, 300, 900, 0.06, 0.05); },
    coin() { tone(988, 0.08, "square", 0.05); tone(1319, 0.2, "square", 0.05, null, 0.08); },
    sting() { tone(520, 0.35, "sawtooth", 0.07, 140); },
    ring() { tone(784, 0.1, "triangle", 0.08); tone(1175, 0.25, "triangle", 0.08, null, 0.1); },
    dolphin() { tone(1800, 0.12, "sine", 0.05, 2600); tone(2400, 0.15, "sine", 0.05, 1600, 0.13); },
    beat(i) { const sc = [523, 587, 659, 784, 880, 784, 659, 587]; tone(110, 0.14, "sine", 0.12, 45); if (i % 2) noise(0.05, 6000, 9000, 0.04); tone(sc[i % 8] * (i % 16 < 8 ? 1 : 1.122), 0.2, "triangle", 0.05); },
    cheer() { noise(1.8, 400, 3000, 0.18, 0.3); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.08, null, i * 0.13)); },
    sad() { [392, 349, 294].forEach((f, i) => tone(f, 0.35, "triangle", 0.06, null, i * 0.22)); },
    ambient(kind) {
      if (amb) { try { amb.g.gain.value = 0; amb.s.stop(); } catch (e) {} amb = null; }
      if (kind === "crowd") amb = loop(200, 700, 0.035);
      else if (kind === "sea") amb = loop(100, 450, 0.06);
    },
    crowdLevel(x) { if (amb && ac) amb.g.gain.setTargetAtTime(0.03 + x * 0.09, ac.currentTime, 0.3); }
  };
})();
