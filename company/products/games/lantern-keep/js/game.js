// Lantern Keep — engine, drawing and screens. Data lives in data.js.
"use strict";
const $ = id => document.getElementById(id);
const theme = () => (document.documentElement.dataset.theme === "space" ? "space" : "cozy");
const nameOf = o => o[theme()];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- save (stars per map, best lives) ----------
const SAVE_KEY = "lk.save.v1";
let save = { stars: [0, 0, 0, 0], unlocked: 1, wins: 0, hint: 0 };
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); if (s && Array.isArray(s.stars)) save = Object.assign(save, s); } catch (e) {} }
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
loadSave();

// ---------- pictures: drawn in code by art.js; the title cover is a little scene built from them ----------
const coverCache = {};
function makeCover() {
  const t = theme(); if (coverCache[t]) return coverCache[t];
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), cozy = t === "cozy";
  x.drawImage(ART.ground(0), 0, 0);
  const pts = MAPS[0].paths[0].map(([a, b]) => [a * TILE + 32, b * TILE + 32]);
  const line = (w, col, blur) => { x.save(); x.lineWidth = w; x.strokeStyle = col; x.lineJoin = x.lineCap = "round"; if (blur) { x.shadowColor = col; x.shadowBlur = blur; } x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); x.restore(); };
  if (cozy) { line(60, "#8a6440cc"); line(50, "#d9b07a"); line(40, "#e7c592"); } else { line(60, "#22e4ff", 18); line(54, "#0a1430"); line(46, "#101d44"); }
  const tw = [["bolt", 6, 4], ["boom", 7, 7], ["zap", 9, 5], ["frost", 11, 5], ["owl", 13, 6], ["sky", 12, 2], ["drum", 8, 3], ["farm", 3, 5]];
  const ens = [["grunt", 5, 3.5], ["runner", 5, 5.5], ["armor", 5, 7.2], ["shield", 8, 8], ["flyer", 9.5, 6.2], ["healer", 10, 6.5], ["split", 10, 4.6], ["boss", 13.2, 3]];
  const items = tw.map(([k, a, b]) => ({ y: b * TILE + 32, f: () => { const im = ART.tower(k), s = 0.8; x.drawImage(im, a * TILE + 32 - 64 * s, b * TILE + 56 - 132 * s, 128 * s, 150 * s); } }))
    .concat(ens.map(([k, a, b]) => ({ y: b * TILE + 32, f: () => { const E = ENEMIES[k], s = E.size * 1.15, im = ART.enemy(k), kk = s / 78; x.drawImage(im, a * TILE + 32 - 64 * kk, b * TILE + 32 + s * 0.35 - 112 * kk - (E.fly ? 30 : 0), 128 * kk, 128 * kk); } })));
  items.sort((p, q) => p.y - q.y).forEach(i => i.f());
  x.font = "62px system-ui"; x.textAlign = "center"; x.fillText(cozy ? "🏮" : "🛰️", 19 * TILE + 10, 8 * TILE + 40);
  return (coverCache[t] = c.toDataURL("image/jpeg", 0.85));
}

// ---------- sounds made in code ----------
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === "suspended") AC.resume(); return AC; }
let lastSnd = {};
function tone(f, d, type, vol, slide, key) {
  const a = ac(); if (!a) return; const now = a.currentTime;
  if (key) { if (lastSnd[key] && now - lastSnd[key] < 0.05) return; lastSnd[key] = now; }
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || "sine"; o.frequency.setValueAtTime(f, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), now + d);
  g.gain.setValueAtTime(vol || 0.08, now); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + d + 0.02);
}
function noise(d, vol, hp, key) {
  const a = ac(); if (!a) return; const now = a.currentTime;
  if (key) { if (lastSnd[key] && now - lastSnd[key] < 0.06) return; lastSnd[key] = now; }
  const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = hp || 900; s.buffer = b; g.gain.value = vol || 0.15;
  s.connect(f); f.connect(g); g.connect(a.destination); s.start(now);
}
const SND = {
  bolt: () => tone(theme() === "space" ? 880 : 520, 0.08, theme() === "space" ? "square" : "triangle", 0.035, 0.6, "bolt"),
  boom: () => { noise(0.35, 0.22, 500, "boom"); tone(90, 0.3, "sine", 0.12, 0.5); },
  frost: () => tone(1320, 0.18, "sine", 0.03, 1.4, "frost"),
  sky: () => tone(300, 0.2, "sawtooth", 0.025, 2.2, "sky"),
  owl: () => { tone(1800, 0.06, "square", 0.03, 0.3, "owl"); noise(0.1, 0.06, 3000); },
  zap: () => { noise(0.12, 0.08, 6000, "zap"); tone(1500, 0.1, "sawtooth", 0.02, 0.4); },
  coin: () => tone(1250, 0.09, "triangle", 0.04, 1.5, "coin"),
  place: () => { tone(220, 0.12, "triangle", 0.08, 0.7); noise(0.08, 0.08, 800); },
  leak: () => { tone(160, 0.35, "sawtooth", 0.07, 0.5); },
  wave: () => { tone(392, 0.18, "triangle", 0.07); setTimeout(() => tone(523, 0.3, "triangle", 0.07), 150); },
  up: () => { tone(660, 0.1, "triangle", 0.06); setTimeout(() => tone(990, 0.16, "triangle", 0.06), 90); },
  sell: () => tone(700, 0.16, "triangle", 0.05, 0.6),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.08), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, "sawtooth", 0.05), i * 180)),
  meteor: () => { noise(0.7, 0.3, 400); tone(70, 0.6, "sine", 0.15, 0.5); },
  bell: () => [1568, 2093].forEach((f, i) => setTimeout(() => tone(f, 0.8, "sine", 0.06), i * 120)),
  no: () => tone(150, 0.12, "square", 0.04),
};

// ---------- the board ----------
const cv = $("cv"), ctx = cv.getContext("2d");
cv.width = W; cv.height = H;
let G = null; // the game being played
let pathLayer = null, pathLayerKey = "";

function buildPath(wp) {
  const pts = wp.map(([x, y]) => ({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 }));
  const seg = []; let len = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = dist(pts[i], pts[i + 1]); seg.push({ a: pts[i], b: pts[i + 1], l, s: len }); len += l; }
  return { pts, seg, len };
}
function posAt(P, d) {
  d = clamp(d, 0, P.len);
  for (const s of P.seg) if (d <= s.s + s.l || s === P.seg[P.seg.length - 1]) {
    const t = s.l ? (d - s.s) / s.l : 0;
    return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, dx: s.b.x - s.a.x, dy: s.b.y - s.a.y };
  }
  return P.pts[0];
}

function newGame(mi) {
  const M = MAPS[mi];
  const paths = M.paths.map(buildPath);
  const air = paths.map(P => buildPath([M.paths[paths.indexOf(P)][0], M.paths[paths.indexOf(P)][M.paths[paths.indexOf(P)].length - 1]]));
  const road = new Set();
  M.paths.forEach(wp => { for (let i = 0; i < wp.length - 1; i++) {
    let [x, y] = wp[i]; const [x2, y2] = wp[i + 1]; const sx = Math.sign(x2 - x), sy = Math.sign(y2 - y);
    while (true) { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) road.add(x + "," + y); if (x === x2 && y === y2) break; x += sx; y += sy; } } });
  G = { mi, M, paths, air, road, waves: makeWaves(mi), wave: 0, gold: M.gold, lives: 20, enemies: [], towers: [], shots: [], fx: [],
    spawnQ: [], t: 0, speed: 1, paused: false, countdown: -1, sel: null, placing: null, aiming: null, hover: null, over: false,
    cds: { meteor: 0, freeze: 0, rush: 0 }, freezeT: 0, nid: 1, stats: { kills: 0, leaks: 0, built: 0 }, shake: 0 };
  pathLayerKey = "";
  show("game"); updateHud(); buildBar(); showInfo(); preview();
  if (!save.hint) toast(theme() === "cozy" ? "Pick a tower, then tap the grass to build it. Press ▶ Start when ready!" : "Pick a tower, then tap the deck to build it. Press ▶ Start when ready!", 5000);
}

// ---------- towers ----------
function statsFor(t) {
  const D = TOWERS[t.type], s = JSON.parse(JSON.stringify(D.base));
  if (t.branch >= 0) for (let i = 0; i < t.level; i++) D.branches[t.branch].levels[i].m(s);
  if (!s.target) s.target = "first";
  return s;
}
function refreshTowers() {
  for (const t of G.towers) t.s = statsFor(t);
  for (const t of G.towers) { t.buffD = 0; t.buffS = 0; t.buffR = 0; }
  for (const d of G.towers) if (d.s.support) for (const t of G.towers) if (t !== d && !t.s.support && !t.s.eco && dist(d, t) <= d.s.range) {
    t.buffD = Math.max(t.buffD, d.s.buffD || 0); t.buffS = Math.max(t.buffS, d.s.buffS || 0); t.buffR = Math.max(t.buffR, d.s.buffR || 0); }
  for (const t of G.towers) { const s = t.s; t.e = { dmg: (s.dmg || 0) * (1 + t.buffD), rate: (s.rate || 1) * (1 - t.buffS), range: (s.range || 0) * (1 + t.buffR) }; }
}
function canBuild(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
  if (G.road.has(tx + "," + ty)) return false;
  return !G.towers.some(t => t.tx === tx && t.ty === ty);
}
function place(type, tx, ty) {
  const D = TOWERS[type];
  if (!G || G.over || !G.M.towers.includes(type)) return false;
  if (!canBuild(tx, ty)) { SND.no(); return false; }
  if (G.gold < D.cost) { SND.no(); toast("Not enough gold"); return false; }
  G.gold -= D.cost;
  const t = { id: G.nid++, type, tx, ty, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, branch: -1, level: 0, spent: D.cost, cd: 0.2, ang: 0, kills: 0, dmg: 0, trick: 6, mode: null, pop: 0.35 };
  G.towers.push(t); refreshTowers(); t.mode = t.s.target;
  G.stats.built++; save.hint = 1; writeSave();
  SND.place(); puff(t.x, t.y, 14, theme() === "cozy" ? "#e8d3a8" : "#22e4ff");
  updateHud(); return t;
}
function upgrade(t, b) {
  const D = TOWERS[t.type];
  if (t.branch >= 0 && t.branch !== b) return false;
  const L = D.branches[b].levels[t.branch < 0 ? 0 : t.level]; if (!L) return false;
  if (G.gold < L.cost) { SND.no(); toast("Not enough gold"); return false; }
  G.gold -= L.cost; t.spent += L.cost; t.branch = b; t.level++;
  const mode = t.mode; refreshTowers(); t.mode = mode;
  SND.up(); puff(t.x, t.y, 18, "#ffd34d"); t.pop = 0.35; updateHud(); showInfo(); return true;
}
function sellValue(t) { return Math.floor(t.spent * 0.7); }
function sell(t) {
  G.gold += sellValue(t); G.towers = G.towers.filter(o => o !== t); if (G.sel === t) G.sel = null;
  refreshTowers(); SND.sell(); puff(t.x, t.y, 12, "#ffd34d"); floatText(t.x, t.y - 20, "+" + sellValue(t), "#ffd34d"); updateHud(); showInfo();
}

// ---------- enemies ----------
function spawn(type, pi, hpMul, d) {
  const E = ENEMIES[type], fly = !!E.fly;
  const P = fly ? G.air[pi % G.air.length] : G.paths[pi % G.paths.length];
  const hp = Math.round(E.hp * (E.boss ? Math.pow(hpMul, 0.75) : hpMul) * (E.boss ? [0.45, 0.7, 0.9, 1.05][G.mi] : 1));
  const e = { id: G.nid++, type, E, P, d: d || 0, hp, max: hp, sh: Math.round((E.shield || 0) * hpMul), shMax: Math.round((E.shield || 0) * hpMul),
    armor: E.armor || 0, fly, slowF: 1, slowT: 0, stunT: 0, burnT: 0, burnD: 0, brittle: 0, x: 0, y: 0, dir: 1, sumT: E.summon || 0, hit: 0, wob: Math.random() * 6 };
  const p = posAt(P, e.d); e.x = p.x; e.y = p.y;
  G.enemies.push(e); return e;
}
function hurt(e, amt, o) {
  if (e.dead || amt <= 0) return;
  o = o || {};
  if (e.slowT > 0 && e.brittle) amt *= 1 + e.brittle;
  if (e.sh > 0) { const x = o.shieldX || 1, s = amt * x, took = Math.min(e.sh, s); e.sh -= took; amt = (s - took) / x; if (amt <= 0) { e.hit = 0.1; return; } }
  const ar = Math.max(0, e.armor - (o.pierce || 0));
  amt = Math.max(amt * 0.25, amt - ar);
  e.hp -= amt; e.hit = 0.1;
  if (o.tower) o.tower.dmg += amt;
  if (e.hp <= 0) kill(e, o.tower);
}
function kill(e, by) {
  if (e.dead) return; e.dead = true;
  G.gold += e.E.gold; G.stats.kills++; if (by) by.kills++;
  floatText(e.x, e.y - 24, "+" + e.E.gold, "#ffd34d"); SND.coin();
  puff(e.x, e.y, e.E.boss ? 40 : 10, theme() === "cozy" ? "#fff3d6" : "#ff4fd8");
  if (e.E.boss) { G.shake = 0.6; SND.boom(); }
  if (e.E.splits) for (let i = 0; i < e.E.splits; i++) { const m = spawn("mini", 0, e.max / ENEMIES.split.hp, Math.max(0, e.d - 14 * i)); m.P = e.P; const p = posAt(m.P, m.d); m.x = p.x + (i ? 8 : -8); m.y = p.y; }
  updateHud();
}

// ---------- waves ----------
function startWave() {
  if (!G || G.over || G.wave >= G.waves.length) return;
  if (G.countdown > 0 && G.wave > 0) { const bonus = Math.round(G.countdown * 1.5); if (bonus > 0) { G.gold += bonus; floatText(W - 120, 40, "+" + bonus + " early!", "#ffd34d"); SND.coin(); } }
  const wv = G.waves[G.wave]; let at = G.t + 0.5;
  const groups = wv.groups.filter(g => g.t !== "boss").concat(wv.groups.filter(g => g.t === "boss"));
  for (const g of groups) {
    for (let i = 0; i < g.n; i++) { G.spawnQ.push({ t: g.t, at, p: (g.p + (G.paths.length > 1 && g.n > 5 ? i : 0)) % 2, hp: wv.hpMul }); at += GAP[g.t] || 1; }
    at += 1.4;
  }
  // farms pay at the start of every wave after the first
  if (G.wave > 0) for (const t of G.towers) if (t.s.eco) {
    let g = t.s.income || 0; if (t.s.interest) g += Math.min(t.s.intCap || 40, Math.floor(G.gold * t.s.interest));
    G.gold += g; floatText(t.x, t.y - 30, "+" + g, "#ffd34d");
  }
  G.wave++; G.countdown = -1; SND.wave(); save.hint = 1;
  updateHud(); preview();
}
function update(dt) {
  if (!G || G.over || G.paused) return;
  G.t += dt;
  for (const k in G.cds) G.cds[k] = Math.max(0, G.cds[k] - dt);
  if (G.freezeT > 0) G.freezeT -= dt;
  // spawn
  while (G.spawnQ.length && G.spawnQ[0].at <= G.t) { const q = G.spawnQ.shift(); spawn(q.t, q.p, q.hp); }
  if (!G.spawnQ.length && G.wave > 0 && G.wave < G.waves.length && G.countdown < 0) G.countdown = 22;
  if (G.countdown > 0) { G.countdown -= dt; if (G.countdown <= 0) { G.countdown = 0; startWave(); } }
  // enemies
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.hit = Math.max(0, e.hit - dt); e.wob += dt * 8;
    if (e.stunT > 0) e.stunT -= dt;
    if (e.slowT > 0) e.slowT -= dt; else { e.slowF = 1; }
    if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burnD * dt, {}); if (e.dead) continue; }
    let f = e.stunT > 0 ? 0 : (e.slowT > 0 ? e.slowF : 1);
    if (G.freezeT > 0) f *= 0.35;
    e.d += e.E.spd * f * dt;
    const p = posAt(e.P, e.d); if (Math.abs(p.dx) > 1) e.dir = p.dx > 0 ? 1 : -1; e.x = p.x; e.y = p.y;
    if (e.E.heal) for (const o of G.enemies) if (o !== e && !o.dead && o.hp < o.max && dist(o, e) < 95) o.hp = Math.min(o.max, o.hp + e.E.heal * dt);
    if (e.E.summon) { e.sumT -= dt; if (e.sumT <= 0) { e.sumT = e.E.summon + [3, 1.5, 0, 0][G.mi]; for (let i = 0; i < (G.mi ? 2 : 1); i++) { const m = spawn("grunt", 0, G.waves[Math.max(0, G.wave - 1)].hpMul, Math.max(0, e.d - 30 - i * 26)); m.P = e.P; } puff(e.x, e.y, 16, "#b98cff"); } }
    if (e.d >= e.P.len) {
      e.dead = true; G.lives -= e.E.lives; G.stats.leaks += e.E.lives; G.stats.leakT = G.stats.leakT || {}; G.stats.leakT[e.type] = (G.stats.leakT[e.type] || 0) + 1; G.shake = 0.3; SND.leak();
      floatText(e.x - 30, e.y, "-" + e.E.lives + " ❤", "#ff5a5a"); updateHud();
      if (G.lives <= 0) { G.lives = 0; return endGame(false); }
    }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  // towers
  for (const t of G.towers) {
    t.pop = Math.max(0, t.pop - dt);
    if (t.s.support) continue;
    if (t.s.eco) { if (t.s.trickle && G.enemies.length) { t.trick -= dt; if (t.trick <= 0) { t.trick = 6; G.gold += t.s.trickle; floatText(t.x, t.y - 30, "+" + t.s.trickle, "#ffd34d"); SND.coin(); updateHud(); } } continue; }
    if (t.s.aura) for (const e of G.enemies) if (!e.dead && dist(t, e) <= t.e.range) hurt(e, t.s.aura * dt, { tower: t });
    t.cd -= dt; if (t.cd > 0) continue;
    const tg = targets(t, t.s.multi || 1); if (!tg.length) continue;
    t.cd = t.e.rate; t.ang = Math.atan2(tg[0].y - t.y, tg[0].x - t.x); t.recoil = 0.12;
    fire(t, tg);
  }
  // shots
  for (const s of G.shots) {
    s.life += dt;
    if (s.lob) { if (s.life >= s.T) { land(s); s.done = true; } continue; }
    const tg = s.tg; if (tg && !tg.dead) { s.tx = tg.x; s.ty = tg.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), step = s.v * dt;
    if (d <= step + 6) { s.x = s.tx; s.y = s.ty; land(s); s.done = true; } else { s.x += dx / d * step; s.y += dy / d * step; s.a = Math.atan2(dy, dx); }
    if (s.life > 3) s.done = true;
  }
  G.shots = G.shots.filter(s => !s.done);
  for (const f of G.fx) f.life += dt;
  G.fx = G.fx.filter(f => f.life < f.max);
  G.shake = Math.max(0, G.shake - dt);
  // win?
  if (G.wave >= G.waves.length && !G.spawnQ.length && !G.enemies.length) endGame(true);
}
function hits(t, e) { return e.fly ? t.s.air : t.s.ground; }
function targets(t, n) {
  const r = t.e.range, c = [];
  for (const e of G.enemies) if (!e.dead && hits(t, e) && dist(t, e) <= r + e.E.size * 0.3) c.push(e);
  if (!c.length) return c;
  const m = t.mode || "first";
  const key = m === "first" ? e => -(e.d / e.P.len) : m === "last" ? e => e.d / e.P.len : m === "strong" ? e => -(e.hp + e.sh) : e => dist(t, e);
  c.sort((a, b) => key(a) - key(b));
  return c.slice(0, n);
}
function fire(t, tg) {
  const s = t.s, k = s.kind;
  (SND[k] || SND.bolt)();
  if (k === "zap") return chain(t, tg[0]);
  for (const e of tg) {
    const shot = { k, t, x: t.x, y: t.y - 18, tg: e, tx: e.x, ty: e.y, v: s.proj || 500, life: 0, a: t.ang };
    if (s.lob) { shot.lob = true; shot.sx = t.x; shot.sy = t.y - 18; shot.T = clamp(dist(t, e) / s.proj, 0.35, 0.9);
      const ahead = posAt(e.P, e.d + e.E.spd * (e.slowT > 0 ? e.slowF : 1) * shot.T * (G.freezeT > 0 ? 0.35 : 1)); shot.tx = ahead.x; shot.ty = ahead.y; }
    G.shots.push(shot);
  }
}
function land(s) {
  const t = s.t, st = t.s, e = s.tg;
  const dmg = t.e.dmg;
  if (s.k === "boom" || (st.splash && s.k !== "frost")) {
    const R = st.splash || 40;
    G.fx.push({ k: "ring", x: s.tx, y: s.ty, r: R, life: 0, max: 0.4, c: theme() === "cozy" ? "#ff9a3c" : "#ff4fd8" });
    if (s.k === "boom") { SND.boom(); G.shake = Math.max(G.shake, 0.12); puff(s.tx, s.ty, 10, theme() === "cozy" ? "#ffb35c" : "#ff7ae6"); }
    for (const o of G.enemies) if (!o.dead && (s.k === "sky" ? true : !o.fly) && Math.hypot(o.x - s.tx, o.y - s.ty) <= R + o.E.size * 0.25) {
      const m = (s.k === "sky" && !o.fly) ? (st.groundX || 0) : 1; if (!m) continue;
      hurt(o, dmg * m, { tower: t, pierce: st.pierce, shieldX: st.shieldX });
      if (o.dead) continue;
      if (st.burn) { o.burnT = 3; o.burnD = Math.max(o.burnD, st.burn); }
      if (st.knock && !o.E.boss) o.d = Math.max(0, o.d - st.knock);
      if (st.stun && Math.random() < st.stun[0] && !o.E.boss) o.stunT = Math.max(o.stunT, st.stun[1]);
    }
    return;
  }
  if (s.k === "frost") {
    const R = st.splash || 40;
    G.fx.push({ k: "ring", x: s.tx, y: s.ty, r: R, life: 0, max: 0.45, c: "#9fe8ff" });
    for (const o of G.enemies) if (!o.dead && (!o.fly || st.air) && Math.hypot(o.x - s.tx, o.y - s.ty) <= R + o.E.size * 0.25) {
      hurt(o, dmg, { tower: t }); if (o.dead) continue;
      const f = o.E.boss ? Math.min(1, st.slow.f + 0.25) : st.slow.f;
      if (o.slowT <= 0 || f <= o.slowF) { o.slowF = f; } o.slowT = Math.max(o.slowT, st.slow.t);
      if (st.brittle) o.brittle = Math.max(o.brittle, st.brittle);
      if (st.strip) o.armor = Math.max(0, (o.E.armor || 0) - st.strip);
      if (st.freeze && !o.E.boss && Math.random() < st.freeze[0]) o.stunT = Math.max(o.stunT, st.freeze[1]);
    }
    return;
  }
  if (!e || e.dead) return;
  let d = dmg;
  if (s.k === "sky" && !e.fly) d *= st.groundX || 0;
  if (st.crit && Math.random() < st.crit) { d *= 3; floatText(e.x, e.y - 34, "CRIT", "#ff8a3d"); }
  if (st.execute && !e.E.boss && e.hp - d < e.max * st.execute && e.sh <= 0) { hurt(e, e.hp + 999, { tower: t, pierce: 99 }); floatText(e.x, e.y - 34, "KO!", "#ff5a5a"); return; }
  hurt(e, d, { tower: t, pierce: st.pierce, shieldX: st.shieldX });
  if (st.through) { let n = st.through; for (const o of G.enemies) { if (!n) break; if (o !== e && !o.dead && hits(t, o) && dist(o, e) < 90) { hurt(o, d * 0.7, { tower: t, pierce: st.pierce }); G.fx.push({ k: "line", x: e.x, y: e.y, x2: o.x, y2: o.y, life: 0, max: 0.15, c: "#fff" }); n--; } } }
  puff(e.x, e.y, 3, s.k === "owl" ? "#ffffff" : (theme() === "cozy" ? "#c58b4a" : "#22e4ff"));
}
function chain(t, first) {
  const st = t.s, hit = new Set(); let cur = first, from = { x: t.x, y: t.y - 26 }, d = t.e.dmg;
  for (let j = 0; j <= st.chain && cur; j++) {
    G.fx.push({ k: "bolt", x: from.x, y: from.y, x2: cur.x, y2: cur.y, life: 0, max: 0.18, c: theme() === "cozy" ? "#ffe066" : "#ff4fd8" });
    hit.add(cur); hurt(cur, d, { tower: t, shieldX: st.shieldX });
    if (!cur.dead) { if (st.slow) { cur.slowF = Math.min(cur.slowF, st.slow.f); cur.slowT = Math.max(cur.slowT, st.slow.t); } if (st.stun && !cur.E.boss) cur.stunT = Math.max(cur.stunT, st.stun[1]); }
    from = cur; d *= 0.9;
    let best = null, bd = 100;
    for (const o of G.enemies) if (!o.dead && !hit.has(o) && hits(t, o)) { const dd = dist(o, cur); if (dd < bd) { bd = dd; best = o; } }
    cur = best;
  }
}

// ---------- abilities ----------
function ability(id, x, y) {
  if (!G || G.over || G.cds[id] > 0) { SND.no(); return false; }
  const A = ABILITIES.find(a => a.id === id);
  if (A.aim && x == null) { G.aiming = G.aiming === id ? null : id; G.placing = null; buildBar(); return true; }
  if (id === "meteor") {
    const dmg = 140 + G.wave * 12;
    G.fx.push({ k: "meteor", x, y, life: 0, max: 0.9, r: 95 });
    setTimeout(() => { if (!G) return; for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) <= 95 + e.E.size * 0.3) hurt(e, dmg, { pierce: 6 }); G.shake = 0.5; puff(x, y, 30, theme() === "cozy" ? "#ff9a3c" : "#ff4fd8"); }, 420);
    SND.meteor();
  } else if (id === "freeze") { G.freezeT = 4; SND.bell(); G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: W, life: 0, max: 0.7, c: "#bff3ff" }); }
  else if (id === "rush") { G.gold += 70; floatText(W / 2, H / 2, "+70 gold", "#ffd34d"); SND.coin(); }
  G.cds[id] = A.cd; G.aiming = null; buildBar(); updateHud(); return true;
}

// ---------- effects ----------
function puff(x, y, n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 30 + Math.random() * 90; G.fx.push({ k: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 2 + Math.random() * 4, life: 0, max: 0.4 + Math.random() * 0.4, c }); } }
function floatText(x, y, s, c) { G.fx.push({ k: "text", x, y, s, c, life: 0, max: 1.1 }); }

// ---------- drawing ----------
function makePathLayer() {
  const key = G.mi + theme(); if (pathLayerKey === key) return; pathLayerKey = key;
  pathLayer = document.createElement("canvas"); pathLayer.width = W; pathLayer.height = H;
  const c = pathLayer.getContext("2d"), cozy = theme() === "cozy";
  const line = (w, col, blur, dash) => {
    c.save(); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = "round"; c.lineCap = "round";
    if (blur) { c.shadowColor = col; c.shadowBlur = blur; } if (dash) c.setLineDash(dash);
    for (const P of G.paths) { c.beginPath(); P.pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); }
    c.restore();
  };
  if (cozy) { line(60, "#8a6440cc"); line(50, "#d9b07a"); line(40, "#e7c592"); line(4, "#f6dfb5", 0, [6, 22]); }
  else { line(60, "#22e4ff", 18); line(54, "#0a1430"); line(46, "#101d44"); line(3, "#ff4fd8", 10, [14, 18]); }
  // entrances and the keep
  for (const P of G.paths) { const a = P.pts[0], b = P.pts[1], ex = clamp(a.x, 26, W - 26), ey = clamp(a.y, 26, H - 26);
    c.font = "30px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(cozy ? "🕳️" : "🌀", ex + Math.sign(b.x - a.x) * 4, ey + Math.sign(b.y - a.y) * 4); }
  const end = G.paths[0].pts[G.paths[0].pts.length - 1], kx = clamp(end.x, 34, W - 34), ky = clamp(end.y, 34, H - 34);
  c.font = "46px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(cozy ? "🏮" : "🛰️", kx, ky);
}
function draw() {
  if (!G) return;
  const cozy = theme() === "cozy";
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake * 18, (Math.random() - 0.5) * G.shake * 18);
  ctx.drawImage(ART.ground(G.mi), 0, 0);
  makePathLayer(); ctx.drawImage(pathLayer, 0, 0);
  // build grid while placing
  if (G.placing) {
    ctx.save(); ctx.strokeStyle = cozy ? "#ffffff55" : "#22e4ff44"; ctx.lineWidth = 1;
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (canBuild(x, y)) ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    ctx.restore();
  }
  // range of selected / placing
  const ring = (x, y, r, ok) => { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = ok ? (cozy ? "#fff6dc33" : "#22e4ff1f") : "#ff3b3b26"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ok ? (cozy ? "#fff6dcaa" : "#22e4ffaa") : "#ff5a5aaa"; ctx.stroke(); ctx.restore(); };
  if (G.sel && G.sel.e.range) ring(G.sel.x, G.sel.y, G.sel.e.range, true);
  // towers (back to front)
  const items = [];
  for (const t of G.towers) items.push({ y: t.y, f: () => drawTower(t) });
  for (const e of G.enemies) items.push({ y: e.y + (e.fly ? 60 : 0), f: () => drawEnemy(e) });
  items.sort((a, b) => a.y - b.y); items.forEach(i => i.f());
  // placing ghost
  if (G.placing && G.hover) {
    const [tx, ty] = G.hover, ok = canBuild(tx, ty) && G.gold >= TOWERS[G.placing].cost, x = tx * TILE + TILE / 2, y = ty * TILE + TILE / 2;
    const b = TOWERS[G.placing].base; if (b.range) ring(x, y, b.range, ok);
    ctx.globalAlpha = 0.65; drawTowerSprite(G.placing, x, y, 1, 0); ctx.globalAlpha = 1;
  }
  // shots
  for (const s of G.shots) drawShot(s);
  // effects
  for (const f of G.fx) drawFx(f);
  // aiming circle
  if (G.aiming && G.hover) { const [x, y] = G.hoverPx; ctx.save(); ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.strokeStyle = "#ff8a3d"; ctx.beginPath(); ctx.arc(x, y, 95, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (G.freezeT > 0) { ctx.fillStyle = "rgba(160,230,255," + Math.min(0.18, G.freezeT * 0.06) + ")"; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function drawTowerSprite(type, x, y, sc, lvl) {
  const im = ART.tower(type), k = 0.74 * sc;
  ctx.drawImage(im, x - 64 * k, y + 24 - 132 * k, 128 * k, 150 * k);
}
function drawTower(t) {
  const sc = 1 + (t.pop > 0 ? Math.sin(t.pop / 0.35 * Math.PI) * 0.15 : 0);
  if (t.s.support) { const pulse = (G.t * 0.8) % 1; ctx.save(); ctx.strokeStyle = theme() === "cozy" ? "#ffcf6b" : "#22e4ff"; ctx.globalAlpha = (1 - pulse) * 0.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y, t.e.range * pulse, 0, 6.283); ctx.stroke(); ctx.restore(); }
  drawTowerSprite(t.type, t.x, t.y, sc, t.level);
  if (t.buffD || t.buffS || t.buffR) { ctx.font = "14px system-ui"; ctx.textAlign = "center"; ctx.fillText("✨", t.x + 24, t.y - 30); }
  // level pips
  for (let i = 0; i < t.level; i++) { ctx.fillStyle = ["#7fd36b", "#4fb3ff", "#ffb02e"][t.branch] || "#fff"; ctx.strokeStyle = "#0008"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(t.x - 12 + i * 12, t.y + 28, 4.5, 0, 6.283); ctx.fill(); ctx.stroke(); }
  if (G.sel === t) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.ellipse(t.x, t.y + 22, 32, 12, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
}
function drawEnemy(e) {
  const E = e.E, s = E.size, im = ART.enemy(E.img || e.type), cozy = theme() === "cozy";
  const bob = e.fly ? Math.sin(e.wob * 0.6) * 5 - 26 : Math.abs(Math.sin(e.wob)) * -3;
  ctx.save(); ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(e.x, e.y + s * 0.32, s * 0.36, s * 0.12, 0, 0, 6.283); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(e.x, e.y + bob); if (e.dir < 0) ctx.scale(-1, 1);
  { const k = s / 78; ctx.drawImage(im, -64 * k, s * 0.35 - 112 * k, 128 * k, 128 * k); }
  if (e.hit > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = e.hit * 4; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.38, 0, 6.283); ctx.fill(); }
  ctx.restore();
  const top = e.y + bob - s * 0.72;
  if (e.slowT > 0 || G.freezeT > 0) { ctx.font = "13px system-ui"; ctx.textAlign = "center"; ctx.fillText("❄️", e.x - s * 0.4, top + 4); }
  if (e.stunT > 0) { ctx.font = "13px system-ui"; ctx.textAlign = "center"; ctx.fillText("💫", e.x + s * 0.4, top + 4); }
  if (e.burnT > 0) { ctx.font = "13px system-ui"; ctx.textAlign = "center"; ctx.fillText("🔥", e.x, top - 6); }
  if (e.hp < e.max || e.sh > 0 || E.boss) {
    const bw = E.boss ? 80 : 36; ctx.fillStyle = "#0009"; ctx.fillRect(e.x - bw / 2 - 1, top - 1, bw + 2, 7);
    ctx.fillStyle = e.hp / e.max > 0.5 ? "#6ee06e" : e.hp / e.max > 0.25 ? "#ffcc33" : "#ff4d4d"; ctx.fillRect(e.x - bw / 2, top, bw * Math.max(0, e.hp / e.max), 5);
    if (e.shMax) { ctx.fillStyle = "#5fc8ff"; ctx.fillRect(e.x - bw / 2, top - 5, bw * Math.max(0, e.sh / e.shMax), 3); }
  }
  if (e.E.heal) { ctx.save(); ctx.globalAlpha = 0.18 + Math.sin(e.wob * 0.5) * 0.06; ctx.strokeStyle = "#5cff8a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 95, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (e.sh > 0) { ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = "#5fc8ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y + bob - s * 0.1, s * 0.5, 0, 6.283); ctx.stroke(); ctx.restore(); }
}
function drawShot(s) {
  const cozy = theme() === "cozy";
  let x = s.x, y = s.y;
  if (s.lob) { const p = Math.min(1, s.life / s.T); x = s.sx + (s.tx - s.sx) * p; y = s.sy + (s.ty - s.sy) * p - Math.sin(p * Math.PI) * 90; }
  ctx.save();
  if (s.k === "boom") { ctx.fillStyle = cozy ? "#ff8c1a" : "#ff4fd8"; if (!cozy) { ctx.shadowColor = "#ff4fd8"; ctx.shadowBlur = 14; } ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill(); if (cozy) { ctx.fillStyle = "#3a7d2a"; ctx.fillRect(x - 1.5, y - 12, 3, 5); } }
  else if (s.k === "frost") { ctx.fillStyle = "#c8f4ff"; ctx.shadowColor = "#7fe0ff"; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283); ctx.fill(); }
  else if (s.k === "sky") { ctx.translate(x, y); ctx.rotate(s.a || 0); ctx.fillStyle = cozy ? "#ffc83d" : "#e8f4ff"; ctx.fillRect(-7, -3, 14, 6); ctx.fillStyle = "#ff7a2e"; ctx.fillRect(-11, -2, 4, 4); }
  else if (s.k === "owl") { ctx.strokeStyle = cozy ? "#fff2c4" : "#9ff8ff"; ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(x - Math.cos(s.a) * 22, y - Math.sin(s.a) * 22); ctx.lineTo(x, y); ctx.stroke(); }
  else { if (cozy) { ctx.fillStyle = "#8a5a2b"; ctx.beginPath(); ctx.ellipse(x, y, 5, 4, 0, 0, 6.283); ctx.fill(); } else { ctx.strokeStyle = "#22e4ff"; ctx.lineWidth = 3; ctx.shadowColor = "#22e4ff"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(x - Math.cos(s.a) * 12, y - Math.sin(s.a) * 12); ctx.lineTo(x, y); ctx.stroke(); } }
  ctx.restore();
}
function drawFx(f) {
  const p = f.life / f.max;
  ctx.save();
  if (f.k === "dot") { ctx.globalAlpha = 1 - p; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x + f.vx * f.life, f.y + f.vy * f.life + 60 * f.life * f.life, f.r, 0, 6.283); ctx.fill(); }
  else if (f.k === "ring") { ctx.globalAlpha = (1 - p) * 0.8; ctx.strokeStyle = f.c; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(1, f.r * (0.3 + p * 0.7)), 0, 6.283); ctx.stroke(); }
  else if (f.k === "text") { ctx.globalAlpha = 1 - p; ctx.font = "bold 18px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#0008"; ctx.strokeText(f.s, f.x, f.y - p * 30); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y - p * 30); }
  else if (f.k === "bolt" || f.k === "line") {
    ctx.globalAlpha = 1 - p; ctx.strokeStyle = f.c; ctx.lineWidth = f.k === "bolt" ? 3 : 2; ctx.shadowColor = f.c; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(f.x, f.y);
    if (f.k === "bolt") for (let i = 1; i < 6; i++) { const q = i / 6; ctx.lineTo(f.x + (f.x2 - f.x) * q + (Math.random() - 0.5) * 16, f.y + (f.y2 - f.y) * q + (Math.random() - 0.5) * 16); }
    ctx.lineTo(f.x2, f.y2); ctx.stroke(); }
  else if (f.k === "meteor") {
    const fall = Math.min(1, p / 0.47);
    if (fall < 1) { const x = f.x - 260 * (1 - fall), y = f.y - 420 * (1 - fall); ctx.fillStyle = theme() === "cozy" ? "#a0622d" : "#ff4fd8"; ctx.shadowColor = "#ff8a3d"; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(x, y, 22, 0, 6.283); ctx.fill(); }
    else { ctx.globalAlpha = 1 - (p - 0.47) / 0.53; ctx.fillStyle = "#ffb35c66"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); }
  }
  ctx.restore();
}

// ---------- screens and HUD ----------
function show(id) { for (const s of ["title", "maps", "game"]) $(s).classList.toggle("on", s === id); $("corner").style.display = id === "game" ? "none" : ""; if (id !== "game") { $("end").classList.remove("on"); } }
function updateHud() {
  if (!G) return;
  $("lives").textContent = G.lives; $("gold").textContent = Math.floor(G.gold);
  $("waveN").textContent = G.wave + "/" + G.waves.length;
  $("mapName").textContent = nameOf(G.M);
  const nb = $("nextBtn");
  if (G.wave >= G.waves.length) { nb.disabled = true; nb.textContent = "Last wave!"; }
  else if (G.wave === 0) { nb.disabled = false; nb.textContent = "▶ Start"; }
  else if (G.countdown > 0) { nb.disabled = false; nb.textContent = "Next wave ▶ +" + Math.round(G.countdown * 1.5) + "🪙"; }
  else { nb.disabled = true; nb.textContent = "Wave coming…"; }
  $("speedBtn").textContent = G.speed + "×"; $("pauseBtn").textContent = G.paused ? "▶" : "⏸";
  for (const b of document.querySelectorAll("#bar .tw")) b.classList.toggle("poor", G.gold < TOWERS[b.dataset.t].cost);
  for (const b of document.querySelectorAll("#bar .ab")) { const cd = G.cds[b.dataset.a], A = ABILITIES.find(a => a.id === b.dataset.a); b.classList.toggle("cool", cd > 0); b.style.setProperty("--p", cd > 0 ? (cd / A.cd) * 100 + "%" : "0%"); b.querySelector("i").textContent = cd > 0 ? Math.ceil(cd) : ""; }
  if (G.sel) { const u = document.querySelectorAll("#info .up"); u.forEach(b => b.classList.toggle("poor", G.gold < +b.dataset.cost)); }
}
function buildBar() {
  const bar = $("bar"); bar.innerHTML = "";
  G.M.towers.forEach((k, i) => {
    const D = TOWERS[k], b = document.createElement("button"); b.className = "tw" + (G.placing === k ? " on" : ""); b.dataset.t = k;
    b.title = nameOf(D) + " — " + D.role + " (key " + (i + 1) + ")";
    b.innerHTML = `<img src="${ART.icon("t", k)}" alt=""><span class="nm">${nameOf(D)}</span><span class="c">🪙${D.cost}</span>`;
    b.onclick = () => { G.placing = G.placing === k ? null : k; G.aiming = null; G.sel = null; showInfo(); buildBar(); };
    bar.appendChild(b);
  });
  const sp = document.createElement("div"); sp.className = "gap"; bar.appendChild(sp);
  ABILITIES.forEach((A, i) => {
    const b = document.createElement("button"); b.className = "ab" + (G.aiming === A.id ? " on" : ""); b.dataset.a = A.id;
    b.title = nameOf(A) + " — " + A.say + " (key " + "QWE"[i] + ")";
    b.innerHTML = `<span class="ic">${A.icon}</span><span class="nm">${nameOf(A)}</span><i></i>`;
    b.onclick = () => ability(A.id); bar.appendChild(b);
  });
  updateHud();
}
const MODES = ["first", "last", "strong", "close"], MODE_SAY = { first: "First", last: "Last", strong: "Strongest", close: "Closest" };
function showInfo() {
  const box = $("info"), t = G && G.sel;
  if (!t) { box.classList.remove("on"); return; }
  const D = TOWERS[t.type], s = t.s;
  let st = [];
  if (s.dmg) st.push("Damage " + Math.round(t.e.dmg)); if (s.rate && !s.support && !s.eco) st.push((1 / t.e.rate).toFixed(1) + " shots/s");
  if (s.range && !s.eco) st.push("Range " + Math.round(t.e.range)); if (s.splash) st.push("Splash " + Math.round(s.splash));
  if (s.multi > 1) st.push(s.multi + " at once"); if (s.chain) st.push(s.chain + " jumps"); if (s.slow) st.push("Slows to " + Math.round(s.slow.f * 100) + "%");
  if (s.support) st.push("+" + Math.round(s.buffD * 100) + "% dmg" + (s.buffS ? ", +" + Math.round(s.buffS * 100) + "% speed" : "") + (s.buffR ? ", +" + Math.round(s.buffR * 100) + "% range" : ""));
  if (s.eco) st.push("+" + s.income + " gold a wave" + (s.interest ? ", " + Math.round(s.interest * 100) + "% interest" : "") + (s.trickle ? ", +" + s.trickle + " every 6 s" : ""));
  st.push(s.air && s.ground ? "Hits walkers + flyers" : s.air ? "Flyers only" : s.ground ? "Walkers only" : "");
  let html = `<div class="hd"><img src="${ART.icon("t", t.type)}" alt=""><div><b>${nameOf(D)}</b><small>${D.role}</small></div><button class="x" onclick="deselect()">×</button></div>
  <div class="st">${st.filter(Boolean).map(x => "<span>" + x + "</span>").join("")}${t.kills ? "<span>⚔️ " + t.kills + " knocked out</span>" : ""}${t.buffD || t.buffS || t.buffR ? "<span>✨ boosted</span>" : ""}</div>`;
  if (!s.support && !s.eco) html += `<button class="mode" onclick="cycleMode()">🎯 Aim: <b>${MODE_SAY[t.mode]}</b></button>`;
  html += `<div class="ups">`;
  D.branches.forEach((B, bi) => {
    const locked = t.branch >= 0 && t.branch !== bi, lv = t.branch === bi ? t.level : 0, L = B.levels[lv];
    html += `<div class="br b${bi}${locked ? " locked" : ""}"><div class="bn">${B.name} <span>${"●".repeat(lv)}${"○".repeat(3 - lv)}</span></div><div class="bd">${locked ? "Locked — this tower took another path" : B.desc}</div>`;
    if (!locked && L) html += `<button class="up" data-cost="${L.cost}" onclick="doUp(${bi})">${L.say} — 🪙${L.cost}</button>`;
    else if (!locked) html += `<div class="max">Fully upgraded ⭐</div>`;
    html += `</div>`;
  });
  html += `</div><button class="sell" onclick="doSell()">Sell for 🪙${sellValue(t)}</button>`;
  box.innerHTML = html; box.classList.add("on"); updateHud();
}
window.deselect = () => { if (G) { G.sel = null; showInfo(); } };
window.cycleMode = () => { const t = G.sel; t.mode = MODES[(MODES.indexOf(t.mode) + 1) % 4]; SND.coin(); showInfo(); };
window.doUp = b => upgrade(G.sel, b);
window.doSell = () => sell(G.sel);
function preview() {
  const box = $("preview");
  if (!G || G.wave >= G.waves.length) { box.innerHTML = G && G.wave ? "<b>Final wave!</b>" : ""; return; }
  const wv = G.waves[G.wave], cnt = {};
  for (const g of wv.groups) cnt[g.t] = (cnt[g.t] || 0) + g.n;
  const warn = [];
  if (cnt.flyer) warn.push("✈️ flyers — need towers that hit the air");
  if (cnt.armor) warn.push("🛡️ armour — big hits work best");
  if (cnt.shield) warn.push("🔵 shields — lightning and sharp shots crack them");
  if (cnt.healer) warn.push("💚 healers — knock them out first");
  if (cnt.boss) warn.push("👑 BOSS!");
  box.innerHTML = `<b>Next: wave ${G.wave + 1}</b><div class="ic">${Object.entries(cnt).map(([k, n]) => `<span title="${nameOf(ENEMIES[k])}"><img src="${ART.icon("e", k)}" alt="">×${n}</span>`).join("")}</div>${warn.length ? "<small>" + warn.join("<br>") + "</small>" : ""}`;
}
function endGame(won) {
  if (G.over) return; G.over = true; G.placing = null; G.aiming = null;
  let stars = 0;
  if (won) {
    stars = G.lives >= 18 ? 3 : G.lives >= 10 ? 2 : 1;
    save.stars[G.mi] = Math.max(save.stars[G.mi] || 0, stars); save.unlocked = Math.max(save.unlocked, Math.min(MAPS.length, G.mi + 2)); save.wins++; writeSave();
    SND.win(); if (window.hwAsk) setTimeout(() => window.hwAsk("💬 You won! How was it?", "Which tower was your favourite? Was it too easy or too hard?", "won " + nameOf(G.M), "won", 6), 2500);
  } else SND.lose();
  const un = won && G.M.unlocks.length ? "<p class='new'>New towers unlocked: " + G.M.unlocks.map(k => nameOf(TOWERS[k])).join(", ") + "!</p>" : "";
  const nextOk = won && G.mi + 1 < MAPS.length;
  $("end").innerHTML = `<div class="card"><h2>${won ? (theme() === "cozy" ? "The village is safe!" : "Station secured!") : (theme() === "cozy" ? "The critters got through…" : "The station fell…")}</h2>
    <div class="stars">${won ? "⭐".repeat(stars) + "☆".repeat(3 - stars) : "💔"}</div>
    <p>${won ? "Lives left: " + G.lives + " of 20" : "You reached wave " + G.wave + " of " + G.waves.length}. Knocked out: ${G.stats.kills}.</p>${un}
    <div class="row"><button onclick="replay()">↻ Play again</button>${nextOk ? `<button class="go" onclick="startMap(${G.mi + 1})">Next map ▶</button>` : ""}<button onclick="openMaps()">🗺️ Maps</button></div></div>`;
  $("end").classList.add("on"); updateHud();
}
window.replay = () => startMap(G.mi);
window.startMap = mi => { $("end").classList.remove("on"); newGame(mi); };
window.openMaps = () => { G = null; buildMaps(); show("maps"); };
function buildMaps() {
  const box = $("mapList"); box.innerHTML = "";
  MAPS.forEach((M, i) => {
    const locked = i >= save.unlocked, b = document.createElement("button"); b.className = "mapc" + (locked ? " locked" : "");
    b.innerHTML = `<div class="th" style="background-image:url(${ART.thumb(i)})"><svg viewBox="0 0 ${W} ${H}">${M.paths.map(p => `<polyline points="${p.map(([x, y]) => (x * TILE + 32) + "," + (y * TILE + 32)).join(" ")}" />`).join("")}</svg>${locked ? "<span class='lk'>🔒</span>" : ""}</div>
      <b>${i + 1}. ${nameOf(M)}</b><small>${M.say} · ${M.waves} waves</small><span class="st">${"⭐".repeat(save.stars[i] || 0)}${"☆".repeat(3 - (save.stars[i] || 0))}</span>`;
    b.onclick = () => { if (locked) { SND.no(); toast("Beat map " + i + " first"); return; } ac(); startMap(i); };
    box.appendChild(b);
  });
  $("totalStars").textContent = save.stars.reduce((a, b) => a + (b || 0), 0) + " / " + MAPS.length * 3 + " ⭐";
}
let toastT = 0;
function toast(m, ms) { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms || 1800); }

// ---------- look switch ----------
function paintTheme() {
  const cozy = theme() === "cozy";
  document.querySelectorAll(".themeBtn").forEach(b => { b.textContent = cozy ? "🚀" : "☕"; b.title = cozy ? "Switch to the Space look" : "Switch to the Cozy look"; });
  { const cv = $("cover"); cv.onerror = () => { cv.onerror = null; cv.src = makeCover(); }; cv.src = "art/cover_" + theme() + ".jpg"; }   // painted Gemini cover; drawn scene if it fails
  $("tagline").textContent = cozy ? "Guard the meadow village from mischievous critters" : "Guard the star station from alien drones";
}
window.toggleTheme = () => {
  const v = theme() === "cozy" ? "space" : "cozy"; document.documentElement.dataset.theme = v;
  const dom = location.hostname.endsWith("hardywu.com") ? ";domain=.hardywu.com" : "";
  try { document.cookie = "hw_theme=" + v + ";path=/;max-age=31536000;SameSite=Lax" + dom; localStorage.setItem("hw-theme", v); } catch (e) {}
  paintTheme(); pathLayerKey = "";
  if (G) { buildBar(); showInfo(); preview(); updateHud(); } else buildMaps();
};

// ---------- input ----------
function boardXY(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; }
cv.addEventListener("pointermove", ev => { if (!G) return; const [x, y] = boardXY(ev); G.hover = [Math.floor(x / TILE), Math.floor(y / TILE)]; G.hoverPx = [x, y]; });
cv.addEventListener("pointerleave", () => { if (G && ev_isMouse) G.hover = null; });
let ev_isMouse = true;
cv.addEventListener("pointerdown", ev => {
  if (!G || G.over) return; ac(); ev_isMouse = ev.pointerType === "mouse";
  const [x, y] = boardXY(ev), tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  G.hover = [tx, ty]; G.hoverPx = [x, y];
  if (ev.button === 2) { G.placing = null; G.aiming = null; buildBar(); return; }
  if (G.aiming) { ability(G.aiming, x, y); return; }
  const there = G.towers.find(t => t.tx === tx && t.ty === ty);
  if (G.placing) {
    if (there) { G.placing = null; G.sel = there; buildBar(); showInfo(); return; }
    const k = G.placing;
    if (place(k, tx, ty) && (G.gold < TOWERS[k].cost || !ev.shiftKey)) { G.placing = null; buildBar(); }
    return;
  }
  G.sel = there || null; showInfo();
});
cv.addEventListener("contextmenu", e => e.preventDefault());
addEventListener("keydown", e => {
  if (!G || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "8") { const t = G.M.towers[+k - 1]; if (t) { G.placing = G.placing === t ? null : t; G.aiming = null; G.sel = null; showInfo(); buildBar(); } }
  else if ("qwe".includes(k) && k) { ability(ABILITIES["qwe".indexOf(k)].id); }
  else if (k === " ") { e.preventDefault(); if (!$("nextBtn").disabled) startWave(); }
  else if (k === "f") toggleSpeed();
  else if (k === "p") togglePause();
  else if (k === "escape") { G.placing = null; G.aiming = null; G.sel = null; showInfo(); buildBar(); }
  else if ((k === "delete" || k === "backspace") && G.sel) sell(G.sel);
  else if (k === "t" && G.sel && !G.sel.s.support && !G.sel.s.eco) cycleMode();
});
function toggleSpeed() { G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1; updateHud(); }
function togglePause() { G.paused = !G.paused; updateHud(); $("paused").classList.toggle("on", G.paused); }
$("nextBtn").onclick = () => { ac(); startWave(); };
$("speedBtn").onclick = toggleSpeed;
$("pauseBtn").onclick = togglePause;
$("menuBtn").onclick = () => { if (G && !G.over && G.wave > 0 && !confirm("Leave this map? Progress on it will be lost.")) return; openMaps(); };
$("playBtn").onclick = () => { ac(); buildMaps(); show("maps"); };
$("backBtn").onclick = () => show("title");

// ---------- main loop ----------
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G && !G.over) { const steps = G.speed; for (let i = 0; i < steps; i++) update(dt); hudT += dt; if (hudT > 0.2) { hudT = 0; updateHud(); } }
  else if (G) { for (const f of G.fx) f.life += dt; G.fx = G.fx.filter(f => f.life < f.max); }
  draw();
  requestAnimationFrame(frame);
}
paintTheme(); buildMaps(); requestAnimationFrame(frame);

// ---------- test hooks (used by the automated tests; harmless for players) ----------
window.__lk = {
  get G() { return G; }, get save() { return save; }, TOWERS, ENEMIES, MAPS,
  start: mi => startMap(mi), place: (k, x, y) => !!place(k, x, y), up: (x, y, b) => { const t = G.towers.find(t => t.tx === x && t.ty === y); return t ? upgrade(t, b) : false; },
  sell: (x, y) => { const t = G.towers.find(t => t.tx === x && t.ty === y); if (t) sell(t); return !!t; },
  select: (x, y) => { G.sel = G.towers.find(t => t.tx === x && t.ty === y) || null; showInfo(); },
  next: () => startWave(), ability: (id, x, y) => ability(id, x, y), gold: g => { G.gold = g; updateHud(); },
  sim(sec, autoNext) { const dt = 1 / 30; for (let i = 0; i < sec * 30 && G && !G.over; i++) { update(dt); if (autoNext && G.countdown > 0 && G.countdown < 21.9 && (autoNext === 2 || !G.enemies.length)) startWave(); } updateHud(); return { wave: G.wave, lives: G.lives, gold: Math.floor(G.gold), over: G.over, enemies: G.enemies.length }; },
};
