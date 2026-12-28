/* Football Sim — menu music (2026-12-28, Barbara: "make football sim yourself, no good options").
   Our own stadium anthem, made note by note in the browser (no files, no licences): a brass chant over drums, bass and claps.
   It plays while the teams walk out, in the menus, when the game is paused, at half time and at full time, and fades out while the ball is in play so you
   hear the crowd and the commentary. The note button (next to the speaker button) turns only the music off; it is remembered. */
(function () {
  var KEY = 'fs-music', on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  var A = null, master = null, bus = null, noise = null, timer = 0, next = 0, step = 0, level = 0;
  var VOL = 0.6, BPM = 120, E8 = 60 / BPM / 2;     // eighth notes
  var hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  var H = '-';   // hold the note before
  // 16 bars, 8 eighths each. Part A: the chant. Part B: the big "oh" part everyone sings.
  var CH = [[62, 'M'], [69, 'M'], [71, 'm'], [67, 'M'], [62, 'M'], [69, 'M'], [67, 'M'], [69, 'M'],
            [67, 'M'], [69, 'M'], [66, 'm'], [71, 'm'], [67, 'M'], [69, 'M'], [62, 'M'], [62, 'M']];
  var MEL = [
    [74, H, 74, 76, 78, H, 76, 74], [73, H, 71, 73, 76, H, H, H], [74, H, 74, 76, 78, H, 81, 78], [79, H, 78, 76, 74, H, H, H],
    [78, H, 78, 79, 81, H, 78, 74], [76, H, 73, 76, 81, H, H, H], [79, 78, 76, 74, 71, H, 74, 76], [76, H, H, H, 73, H, H, 0],
    [71, H, H, H, 74, H, H, H], [76, H, H, H, 73, H, H, H], [78, H, H, H, 76, H, 74, H], [74, H, H, H, H, H, H, 0],
    [71, H, 74, H, 79, H, 78, H], [76, H, 78, H, 81, H, H, H], [78, H, 76, H, 74, H, H, H], [74, H, H, H, H, H, 0, 0]];
  var TRI = { M: [0, 4, 7], m: [0, 3, 7] };

  function ctx() {
    if (A) return A;
    try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    master = A.createGain(); master.gain.value = 0; master.connect(A.destination);
    bus = A.createGain(); bus.gain.value = 1; var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000; bus.connect(lp); lp.connect(master);
    var len = A.sampleRate, b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; noise = b;
    return A;
  }
  function osc(type, f, t, len, v, cut, det) {
    var o = A.createOscillator(), g = A.createGain(), last = o; o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
    if (cut) { var fl = A.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); last = fl; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + Math.max(0.03, len - 0.06)); g.gain.linearRampToValueAtTime(0, t + len);
    last.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.05);
  }
  function hit(t, kind) {
    if (kind === 'kick') { var o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.25); return; }
    var s = A.createBufferSource(), f = A.createBiquadFilter(), g2 = A.createGain(); s.buffer = noise;
    var p = { snare: ['bandpass', 1800, 0.16, 0.14], hat: ['highpass', 7500, 0.035, 0.04], clap: ['bandpass', 1200, 0.2, 0.12] }[kind];
    f.type = p[0]; f.frequency.value = p[1]; g2.gain.setValueAtTime(p[2], t); g2.gain.exponentialRampToValueAtTime(0.001, t + p[3]);
    s.connect(f); f.connect(g2); g2.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + p[3] + 0.02);
    if (kind === 'clap') { var s2 = A.createBufferSource(), g3 = A.createGain(); s2.buffer = noise; g3.gain.setValueAtTime(0.12, t + 0.012); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.1); s2.connect(f); f.connect(g3); g3.connect(bus); s2.start(t + 0.012, Math.random() * 0.5); s2.stop(t + 0.12); }
  }
  function play(s, t) {
    var bar = Math.floor(s / 8) % 16, e = s % 8, root = CH[bar][0], tri = TRI[CH[bar][1]], partB = bar >= 8;
    // brass chant: two slightly detuned saws, a held note lasts until the next one
    var n = MEL[bar][e];
    if (n && n !== H) { var len = 1; for (var k = e + 1; k < 8 && MEL[bar][k] === H; k++) len++;
      osc('sawtooth', hz(n), t, len * E8 * 0.95, 0.035, 2400, -7); osc('sawtooth', hz(n), t, len * E8 * 0.95, 0.035, 2400, 7);
      if (partB) osc('square', hz(n - 12), t, len * E8 * 0.95, 0.018, 1500); }
    // chords: stabs on the off-beats in part A, long pads in part B
    if (partB ? e === 0 : e % 2 === 1) tri.forEach(function (x) { osc('triangle', hz(root - 12 + x), t, partB ? 8 * E8 : E8 * 0.6, partB ? 0.03 : 0.035, 3000); });
    // bass on every eighth, jumping an octave on the "and"
    osc('sawtooth', hz(root - 24 + (e % 2 ? 12 : 0)), t, E8 * 0.8, 0.06, 500);
    // drums: kick on the beats, snare (part A) or a big clap (part B) on 2 and 4, hats in between
    if (e % 2 === 0) hit(t, 'kick');
    if (e === 2 || e === 6) hit(t, partB ? 'clap' : 'snare');
    hit(t, 'hat');
    if (bar === 7 && e >= 4) hit(t, 'snare');   // little drum fill into the big part
  }
  // when should it play? in the menus, paused, half time, full time — not while the ball is live
  function wanted() {
    try {
      var mp = document.getElementById('menu-panel'); if (mp && mp.style.display === 'block') return true;
      var m = window.__fsDebug && window.__fsDebug.api && window.__fsDebug.api.getMatch && window.__fsDebug.api.getMatch();
      if (!m || !m.state) return true;
      if (m.paused) return true;
      if (m.walkout) return true;   // the teams walking out: the anthem's big moment
      return m.state === 'halftime' || m.state === 'fulltime' || m.state === 'pendone';
    } catch (e) { return true; }
  }
  function tick() {
    if (!A || A.state !== 'running') return;
    var want = on && !document.hidden && wanted() ? VOL : 0;
    if (want !== level) { level = want; master.gain.cancelScheduledValues(A.currentTime); master.gain.setTargetAtTime(want, A.currentTime, want ? 0.6 : 0.35); }
    if (!want && master.gain.value < 0.003) { next = 0; return; }   // quiet: stop making notes; start again from the top next time
    if (!next) { if (!want) return; next = A.currentTime + 0.05; step = 0; }   // starting: from the top
    else if (next < A.currentTime) next = A.currentTime + 0.05;            // the page was busy: carry on from where the tune was
    while (next < A.currentTime + 0.25) { play(step, next); step++; next += E8; }
  }
  function start() { if (!ctx()) return; if (A.state === 'suspended') A.resume(); if (!timer) timer = setInterval(tick, 80); }
  // the button: a drawn note (crossed out when off), beside the speaker button wherever the game puts it
  var b = document.createElement('button'); b.id = 'fsMusic'; b.type = 'button';
  b.style.cssText = 'position:fixed;left:10px;top:calc(46% + 48px);z-index:90;width:40px;height:40px;padding:0;margin:0;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(20,20,24,.62);color:#fff;cursor:pointer;display:grid;place-items:center';
  function paint() { b.title = on ? 'Music on (tap to turn it off)' : 'Music off (tap to turn it on)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="17.5" cy="16" r="3" fill="currentColor"/>' + (on ? '' : '<path d="M3 3l18 18" stroke="#ff7a6e" stroke-width="2.6" stroke-linecap="round"/>') + '</svg>'; }
  b.addEventListener('click', function (e) { e.stopPropagation(); on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (err) {} paint(); start(); b.blur(); });
  ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); }); });
  paint(); document.body.appendChild(b);
  setInterval(function () { var m = document.getElementById('hwMute'); if (!m) return; var r = m.getBoundingClientRect(); if (!r.width) { b.style.display = 'none'; return; } b.style.display = 'grid';
    var t = Math.round(r.top) + 'px', l = Math.round(r.left > innerWidth / 2 ? r.left - 48 : r.right + 8) + 'px'; if (b.style.top !== t || b.style.left !== l) { b.style.top = t; b.style.left = l; } }, 300);
  // browsers only allow sound after a tap or a key
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (k) { addEventListener(k, start, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!A) return; if (document.hidden) A.suspend(); else A.resume(); });
  window.__fsMusic = function () { return { on: on, wanted: wanted(), level: master ? +master.gain.value.toFixed(2) : 0, ctx: A && A.state, step: step }; };
  // for checking: record a few seconds into memory and say how loud it was
  window.__fsMusic.render = function (secs) { var keep = [A, bus, noise], O = new OfflineAudioContext(1, 44100 * secs, 44100); A = O; bus = O.createGain(); bus.connect(O.destination);
    var len = O.sampleRate, nb = O.createBuffer(1, len, O.sampleRate), d = nb.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; noise = nb;
    for (var s = 0, t = 0; t < secs - 0.3; s++, t += E8) play(s, t); A = keep[0]; bus = keep[1]; noise = keep[2];
    return O.startRendering().then(function (buf) { var c = buf.getChannelData(0), q = 0, pk = 0; for (var j = 0; j < c.length; j++) { q += c[j] * c[j]; pk = Math.max(pk, Math.abs(c[j])); } return { rms: +Math.sqrt(q / c.length).toFixed(3), peak: +pk.toFixed(2) }; }); };
})();
