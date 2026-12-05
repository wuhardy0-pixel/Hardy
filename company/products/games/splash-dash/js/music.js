"use strict";
// Splash Dash background music: original tunes generated with WebAudio (no audio files).
// Each theme is a tiny step sequencer (drums, bass, chords, a catchy lead). Themes crossfade; music ducks under announcements.
const Music = (() => {
  let ac = null, bus = null, cur = null, timer = null, want = null, intensity = 0, duckT = 0, stingerUntil = 0, noiseBuf = null;
  const cfg = { on: true, vol: 0.55 };
  try { const s = JSON.parse(localStorage.getItem("splashdash.music") || "null"); if (s) Object.assign(cfg, s); } catch (e) {}
  const persistCfg = () => { try { localStorage.setItem("splashdash.music", JSON.stringify(cfg)); } catch (e) {} };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  // themes: bpm, key (midi), scale, chord roots per bar (scale degrees), drum patterns over 16 steps, bass + lead patterns (scale degrees, null = rest)
  const _ = null;
  const THEMES = {
    menu:   { bpm: 104, key: 60, sc: MAJ, prog: [0, 4, 5, 3], lead: "triangle", leadOct: 12, pad: "sine", swing: 0.12,
              kick: [0, 8], snare: [], hat: [2, 6, 10, 14], shaker: true, bass: [0, _, _, 0, _, _, 4, _, 0, _, _, 0, _, _, 2, _],
              mel: [4, _, 2, _, 4, _, 5, 4, _, 2, _, 0, _, _, _, _, 2, _, 4, _, 7, _, 6, 4, _, 2, 4, _, _, _, _, _] },
    race:   { bpm: 136, key: 62, sc: MAJ, prog: [0, 5, 3, 4], lead: "square", leadOct: 12, pad: null, swing: 0,
              kick: [0, 4, 8, 12], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, _, 0, 7, 0, _, 0, 7, 0, _, 0, 7, 0, _, 4, 5],
              mel: [7, _, 7, 9, 11, _, 9, 7, 4, _, 4, 5, 7, _, _, _, 9, _, 9, 11, 12, _, 11, 9, 7, _, 5, 4, 2, _, _, _] },
    ocean:  { bpm: 84, key: 57, sc: MAJ, prog: [0, 3, 5, 4], lead: "sine", leadOct: 24, pad: "sine", swing: 0,
              kick: [0], snare: [], hat: [], bubble: true, bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _],
              mel: [_, _, 4, _, _, 7, _, _, 9, _, _, 7, _, _, _, _, _, _, 2, _, _, 4, _, _, 7, _, 4, _, _, _, _, _] },
    locker: { bpm: 116, key: 65, sc: MAJ, prog: [0, 3, 4, 0], lead: "triangle", leadOct: 12, pad: null, swing: 0.2,
              kick: [0, 6, 8], snare: [4, 12], hat: [2, 10], bass: [0, _, 4, _, 0, _, 4, _, 3, _, 5, _, 4, _, 2, _],
              mel: [0, 2, 4, _, 4, _, 2, 4, 5, _, 4, _, 2, _, _, _, 4, 5, 7, _, 7, _, 5, 4, 2, _, 4, _, 0, _, _, _] },
    wild:   { bpm: 148, key: 60, sc: MAJ, prog: [0, 0, 4, 4], lead: "square", leadOct: 12, pad: null, swing: 0,
              kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14], bass: [0, _, 4, _, 0, _, 4, _, 0, _, 4, _, 0, 2, 3, 4],
              mel: [7, 6, 7, _, 4, _, 7, _, 9, 8, 9, _, 7, _, _, _, 11, 10, 11, _, 9, _, 7, _, 4, 5, 6, 7, _, _, _, _] },
    dive:   { bpm: 96, key: 57, sc: MIN, prog: [0, 5, 3, 4], lead: "triangle", leadOct: 12, pad: "sine", swing: 0,
              kick: [0, 10], snare: [8], hat: [4, 12], bass: [0, _, _, 0, _, _, 0, _, 0, _, _, 0, _, 4, _, _],
              mel: [0, _, _, 2, 3, _, _, _, 4, _, 3, _, 2, _, _, _, 0, _, _, 2, 3, _, 4, _, 7, _, _, _, 6, _, _, _] },
    park:   { bpm: 124, key: 64, sc: MAJ, prog: [0, 4, 5, 3], lead: "triangle", leadOct: 12, pad: null, swing: 0.1,
              kick: [0, 8, 11], snare: [4, 12], hat: [2, 6, 10, 14], bass: [0, _, 0, _, 4, _, 4, _, 5, _, 5, _, 3, _, 4, _],
              mel: [4, 4, 5, 7, _, 7, 5, 4, 2, _, 0, _, 2, 4, _, _, 4, 4, 5, 7, _, 9, 7, 5, 4, _, 2, _, 0, _, _, _] }
  };
  function ensure() {
    if (ac) return true; if (typeof SFX === "undefined" || !SFX.ctx) return false; ac = SFX.ctx; if (!ac) return false;
    bus = ac.createGain(); bus.gain.value = cfg.on ? cfg.vol : 0; bus.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 60); return true;
  }
  function note(dest, type, f, t, dur, g, att = 0.006) {
    const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + att); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(e); e.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function hit(dest, t, dur, g, freq, q = 1) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    const e = ac.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(e); e.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function kick(dest, t, g) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(e); e.connect(dest); o.start(t); o.stop(t + 0.18); }
  const deg = (T, d, bar) => { const root = T.prog[bar % T.prog.length], dd = d + root, oct = Math.floor(dd / 7); return T.key + T.sc[((dd % 7) + 7) % 7] + 12 * oct; };
  function playStep(c, t) {
    const T = c.T, s = c.step % 16, bar = Math.floor(c.step / 16), half = Math.floor(c.step / 16) % 2, I = c.name === "race" ? intensity : 0, d = c.g;
    if (T.kick.includes(s)) kick(d, t, 0.5);
    if (T.snare.includes(s)) hit(d, t, 0.12, 0.22, 1800, 0.7);
    if (T.hat.includes(s) || (I > 0.5 && s % 2 === 1)) hit(d, t, 0.035, 0.07 + I * 0.04, 8000, 1.2);
    if (T.shaker && s % 2 === 1) hit(d, t, 0.05, 0.05, 6000, 0.8);
    const b = T.bass[s]; if (b != null) note(d, "triangle", hz(deg(T, b, bar) - 24), t, 0.22, 0.22);
    if (T.pad && s === 0) for (const k of [0, 2, 4]) note(d, T.pad, hz(deg(T, k, bar) - 12), t, (60 / T.bpm) * 3.8, 0.05, 0.25);
    if (!T.pad && s % 4 === 2) for (const k of [0, 2, 4]) note(d, "triangle", hz(deg(T, k, bar)), t, 0.09, 0.035);   // little chord stabs
    const m = T.mel[(half * 16 + s) % T.mel.length]; if (m != null) note(d, T.lead, hz(deg(T, m, 0) + T.leadOct - 12 + (I > 0.5 ? 12 : 0)), t, 0.18, T.lead === "square" ? 0.045 : 0.09);
    if (T.bubble && s % 3 === 0 && Math.random() < 0.5) note(d, "sine", hz(deg(T, (Math.random() * 7) | 0, bar) + 24), t, 0.12, 0.03);
  }
  function tick() {
    if (!ac) return; const now = ac.currentTime;
    if (duckT > 0) { duckT -= 0.06; } bus.gain.setTargetAtTime(cfg.on ? cfg.vol * (duckT > 0 ? 0.4 : 1) : 0, now, 0.12);
    if (performance.now() < stingerUntil) return;
    if ((cur && cur.name) !== want) swap(want);
    if (!cur) return;
    const T = cur.T, stepDur = 60 / (T.bpm * (1 + 0.14 * (cur.name === "race" ? intensity : 0))) / 4;
    while (cur.next < now + 0.25) { const sw = cur.step % 2 ? T.swing * stepDur : 0; playStep(cur, cur.next + sw); cur.next += stepDur; cur.step++; }
  }
  function swap(name) {
    const now = ac.currentTime;
    if (cur) { const old = cur.g; old.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 1500); cur = null; }
    if (!name || !THEMES[name]) return;
    const g = ac.createGain(); g.gain.value = 0; g.connect(bus); g.gain.setTargetAtTime(1, now, 0.35);
    cur = { name, T: THEMES[name], g, step: 0, next: now + 0.05 };
  }
  function stinger(kind) {
    if (!ensure()) return; const now = ac.currentTime + 0.05, g = ac.createGain(); g.gain.value = 1; g.connect(bus);
    if (cur) { cur.g.gain.setTargetAtTime(0, now, 0.1); const old = cur.g; setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 800); cur = null; }
    const seq = kind === "win" ? [[72, 0, 0.15], [76, 0.15, 0.15], [79, 0.3, 0.15], [84, 0.45, 0.5], [79, 0.95, 0.12], [84, 1.08, 0.7]] : [[67, 0, 0.3], [66, 0.32, 0.3], [65, 0.64, 0.3], [64, 0.96, 0.8]];
    for (const [m, at, du] of seq) { note(g, "square", hz(m), now + at, du, 0.06); note(g, "triangle", hz(m - 12), now + at, du, 0.12); }
    if (kind === "win") for (const at of [0, 0.45, 1.08]) kick(g, now + at, 0.4);
    stingerUntil = performance.now() + (kind === "win" ? 2100 : 1900);
  }
  return {
    start() { ensure(); },
    set(name) { want = name; if (ac && !timer) timer = setInterval(tick, 60); },
    intensity(x) { intensity = Math.max(0, Math.min(1, x)); },
    duck(sec = 0.9) { duckT = Math.max(duckT, sec); },
    stinger,
    get on() { return cfg.on; }, get vol() { return cfg.vol; },
    toggle() { cfg.on = !cfg.on; persistCfg(); return cfg.on; },
    setVol(v) { cfg.vol = v; persistCfg(); },
    get current() { return cur ? cur.name : null; }
  };
})();
