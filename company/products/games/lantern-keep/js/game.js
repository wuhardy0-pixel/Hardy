// Lantern Keep — engine, drawing and in-game HUD. Data: data.js. Pictures: art.js. Menus, saving, research: meta.js.
"use strict";
const $ = id => document.getElementById(id);
const theme = () => (document.documentElement.dataset.theme === "space" ? "space" : "cozy");
const nameOf = o => o[theme()];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- sounds made in code ----------
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === "suspended") AC.resume(); return AC; }
const lastSnd = {};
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
  beacon: () => tone(440, 0.4, "sine", 0.04, 1.5, "beacon"),
  clang: () => { tone(1100, 0.05, "square", 0.025, 0.7, "clang"); },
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
  shatter: () => tone(2400, 0.12, "triangle", 0.03, 0.5, "shatter"),
  bash: () => { noise(0.25, 0.2, 300, "bash"); },
  no: () => tone(150, 0.12, "square", 0.04),
  lvl: () => [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.2, "triangle", 0.06), i * 90)),
};

// ---------- the board ----------
const cv = $("cv"), ctx = cv.getContext("2d");
cv.width = W; cv.height = H;
let G = null;
let pathLayer = null, pathLayerKey = "";
const night = { c: null };

function buildPath(wp) {
  const pts = wp.map(([x, y]) => ({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 }));
  const seg = []; let len = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = dist(pts[i], pts[i + 1]); seg.push({ a: pts[i], b: pts[i + 1], l, s: len }); len += l; }
  return { pts, seg, len, wp };
}
function posAt(P, d) {
  d = clamp(d, 0, P.len);
  for (const s of P.seg) if (d <= s.s + s.l || s === P.seg[P.seg.length - 1]) {
    const t = s.l ? (d - s.s) / s.l : 0;
    return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, dx: s.b.x - s.a.x, dy: s.b.y - s.a.y };
  }
  return P.pts[0];
}
function roadOf(M) {
  const road = new Set();
  M.paths.forEach(wp => { for (let i = 0; i < wp.length - 1; i++) {
    let [x, y] = wp[i]; const [x2, y2] = wp[i + 1]; const sx = Math.sign(x2 - x), sy = Math.sign(y2 - y);
    for (;;) { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) road.add(x + "," + y); if (x === x2 && y === y2) break; x += sx; y += sy; } } });
  return road;
}
const terr = (tx, ty) => (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) ? "r" : (G.M.grid[ty][tx] || ".");

// ---------- starting a map ----------
// opts: { hero, blessings:[], diff, mode:'campaign'|'endless', challenge, loadout:[], threat }
function newGame(mi, opts) {
  opts = Object.assign({ hero: "knight", blessings: [], diff: "normal", mode: "campaign", challenge: "none", loadout: null, threat: 0, relics: [], puzzle: null, exp: null, ai: null, doctrine: "balanced" }, opts || {});
  const M = MAPS[mi], D = DIFFS[opts.diff] || DIFFS.normal, B = new Set(opts.blessings), R = META.research();
  const forest = new Uint8Array(COLS * ROWS);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (M.grid[y][x] === "f") forest[y * COLS + x] = 1;
  const endless = opts.mode === "endless";
  const RL = new Set(opts.relics || []), PZ = opts.puzzle;
  let gold = Math.round(M.gold * D.gold) + (R.logi >= 1 ? 40 : 0) + (B.has("gold") ? 120 : 0);
  let lives = D.lives + (B.has("walls") ? 5 : 0);
  if (opts.challenge === "iron") lives = 1;
  if (opts.exp) { gold = Math.round(M.gold * 1.0) + 70 * (opts.exp.stage || 0) + (opts.exp.purse || 0) + (RL.has("goose") ? 120 : 0); lives = opts.exp.lives; }
  if (PZ) { gold = PZ.gold != null ? PZ.gold + Object.entries(PZ.pieces).reduce((a, [k, n]) => a + TOWERS[k].cost * n, 0) : Object.entries(PZ.pieces).reduce((a, [k, n]) => a + TOWERS[k].cost * n, 0); lives = 3; }
  const unlocked = PZ ? Object.keys(PZ.pieces).filter(k => k !== "wall") : opts.exp ? opts.exp.loadout : META.towersUnlocked().concat(M.fog ? ["lookout"] : []).concat(M.power ? ["generator"] : []);
  let loadout = PZ || opts.exp ? unlocked.slice() : (opts.loadout || unlocked).filter(t => unlocked.includes(t)).slice(0, LOADOUT_SIZE);
  if (!loadout.length) loadout = unlocked.slice(0, LOADOUT_SIZE);
  // free helpers on special maps (they don't take a loadout slot)
  if (!PZ && M.fog && !loadout.includes("lookout")) loadout.push("lookout");
  if (!PZ && M.power && !loadout.includes("generator")) loadout.push("generator");
  const waves = PZ ? [{ groups: PZ.wave.map(([t, n], i) => ({ t, n, p: i })), hpMul: PZ.hp }] : opts.exp ? opts.exp.waves : opts.mode === "versus" ? Array.from({ length: VS_WAVES }, (_, w) => { const wv = waveFor(mi, w, VS_WAVES); wv.groups = wv.groups.map(g => ({ ...g, n: Math.max(1, Math.round(g.n * 0.55)) })); return wv; }) : endless ? [] : makeWaves(mi);
  G = { mi, M, opts, D, B, R, RL, PZ, forest, road: new Set(), waves, endless, loadout, pieces: PZ ? Object.assign({}, PZ.pieces) : null,
    wave: 0, gold, lives, livesMax: lives, enemies: [], towers: [], shots: [], fx: [], units: [], traps: [],
    spawnQ: [], t: 0, speed: 1, paused: false, countdown: -1, sel: null, selHero: false, placing: null, aiming: null, hover: null, over: false,
    cds: { meteor: 0, freeze: 0, rush: 0 }, freezeT: 0, nid: 1, danger: [],
    stats: { kills: 0, leaks: 0, built: 0, syn: 0, bosses: 0, powers: 0, leakT: {}, sold: 0, loans: 0, walls: 0, early: 0, heroFell: 0, lastLeak: {} },
    shake: 0, synT: 0, hero: null, loan: null, charges: { trap: 2, bar: 1 }, planning: false, threatMul: 1 + 0.1 * (opts.threat || 0),
    shrines: [], keeps: null, caravan: null, caravanDone: false, caravanHP: 0, shrineDmg: 0, shrineGold: 0, advice: [], adviceT: 0, loseWhy: "",
    weather: "clear", explored: M.fog ? new Uint8Array(COLS * ROWS) : null, fogDirty: true, hiddenOn: false, vs: null,
    st: { dmgBy: {}, leaksByWave: [], earned: 0, spent: 0, kills: 0 } };
  G.stats.dmgByTower = G.st.dmgBy;
  STRAT.init(G);
  G.cdMul = (B.has("quick") ? 0.7 : 1) * (R.logi >= 3 ? 0.8 : 1) * (RL.has("magnet") ? 1.4 : 1);
  if (PZ) { G.D = Object.assign({}, G.D, { hp: 1, gold: 0, spd: 1 }); }
  if (opts.exp && opts.exp.curse) G.threatMul *= 1.2;
  if (opts.exp && opts.exp.mercs) { G.charges.trap += 3; G.charges.bar += 2; }
  setPaths(true);
  // depots (supply) and the keep(s)
  G.depots = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = M.grid[y][x]; if (c === "d") G.depots.push({ x: x * TILE + 32, y: y * TILE + 32 }); if (c === "x") G.shrines.push({ x: x * TILE + 32, y: y * TILE + 32, kind: ["war", "gold", "wind"][G.shrines.length % 3], prog: 0, owned: false }); }
  const ends = []; G.paths.forEach(P => { const e = P.pts[P.pts.length - 1], k = { x: clamp(e.x, 40, W - 40), y: clamp(e.y, 40, H - 40) }; let i = ends.findIndex(o => Math.hypot(o.x - k.x, o.y - k.y) < 10); if (i < 0) { ends.push(k); i = ends.length - 1; } P.keep = i; });
  G.air.forEach((P, i) => P.keep = G.paths[i].keep);
  G.keepPts = ends;
  if (M.obj === "keeps") { G.keeps = ends.map(k => ({ x: k.x, y: k.y, lives: Math.ceil(lives * 0.6), max: Math.ceil(lives * 0.6) })); G.lives = G.keeps.reduce((a, k) => a + k.lives, 0); G.livesMax = G.lives; }
  $("vsPill").style.display = "none"; $("vsBtn").style.display = "none"; $("vsPanel").classList.remove("on"); $("tipBox").classList.remove("on"); $("keepPanel").classList.remove("on");
  if (!PZ) makeHero(opts.hero);
  if (opts.mode === "versus") MODES.vsStart(G);
  if (M.fog) { for (const k of G.keepPts) reveal(k.x, k.y, 200); }
  G.planning = !!META.save.settings.plan;
  pathLayerKey = "";
  show("game"); refreshTowers(); updateHud(); buildBar(); showInfo(); preview(); advise(true); if (G.planning) showPlan(); else $("plan").classList.remove("on");
  MODES.tipsFor(G);
  if (!META.save.hint && !$("tipBox").classList.contains("on")) toast(M.maze ? "Open field! Build walls and towers to shape the path. The dotted line shows where enemies will walk." : "Pick a tower, then tap the ground to build it. Tap your hero, then tap the map to move them. Press ▶ Start when ready!", 6000);
}
// ---------- fog of war: tiles stay hidden until something of yours sees them ----------
function reveal(x, y, r) {
  if (!G.explored) return; let ch = false;
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) { const i = ty * COLS + tx; if (!G.explored[i] && Math.hypot(tx * TILE + 32 - x, ty * TILE + 32 - y) <= r) { G.explored[i] = 1; ch = true; } }
  if (ch) { G.fogDirty = true; checkHidden(); }
}
const seen = (x, y) => !G.explored || !!G.explored[clamp(Math.floor(y / TILE), 0, ROWS - 1) * COLS + clamp(Math.floor(x / TILE), 0, COLS - 1)];
function scouted() { // can you see where the next enemies come from?
  if (!G.explored) return true;
  return G.paths.every((P, i) => { if (G.M.hiddenPath === i && !G.hiddenOn) return true; for (let d = 0; d < P.len; d += 32) { const p = posAt(P, d); if (p.x >= 0 && p.y >= 0 && p.x < W && p.y < H) return seen(p.x, p.y); } return true; });
}
function checkHidden() {
  const hp = G.M.hiddenPath; if (hp == null || G.hiddenOn || !G.paths[hp]) return;
  let n = 0; for (const k of roadOf({ paths: [G.M.paths[hp]] })) { const [x, y] = k.split(",").map(Number); if (G.explored[y * COLS + x] && !roadOf({ paths: G.M.paths.filter((_, i) => i !== hp) }).has(k)) n++; }
  if (n >= 2) { G.hiddenOn = true; pathLayerKey = ""; toast("🔎 You found a hidden side path!", 3000); SND.lvl(); }
}
// ---------- paths (fixed roads, or worked out on open-field maps) ----------
function blockedSet(extra) { const b = new Set(G.towers.map(t => t.tx + "," + t.ty)); if (extra) b.add(extra); return b; }
function setPaths(first) {
  const M = G.M;
  let wps = M.paths;
  if (M.maze) wps = M.entries.map(e => mazeEntryWp(M, e, blockedSet()));
  const old = G.paths;
  G.paths = wps.map(buildPath);
  G.air = wps.map(wp => buildPath([wp[0], wp[wp.length - 1]]));
  if (old) G.paths.forEach((P, i) => { P.keep = old[i] ? old[i].keep : 0; }), G.air.forEach((P, i) => P.keep = G.paths[i].keep);
  G.road = roadOf({ paths: wps });
  G.forks = G.paths.map((P, i) => G.paths.map((Q, j) => j).filter(j => !M.maze && wps[j][0][0] === wps[i][0][0] && wps[j][0][1] === wps[i][0][1] && j !== M.river));
  G.routeLen = G.paths.reduce((a, P) => a + P.len, 0) / TILE;
  if (!first && M.maze) {
    // everyone already walking finds the new shortest way from where they stand
    for (const e of G.enemies) if (!e.fly && !e.dead) {
      const tx = clamp(Math.floor(e.x / TILE), 0, COLS - 1), ty = clamp(Math.floor(e.y / TILE), 0, ROWS - 1);
      const r = mazeRoute(M, blockedSet(), [tx, ty]); if (!r) continue;
      const here = [(e.x - 32) / TILE, (e.y - 32) / TILE], wp = [here].concat(r).concat([[M.exit[0] + 1, M.exit[1]]]);
      const P = buildPath(wp); P.keep = 0; e.P = P; e.d = 0;
    }
    for (const t of G.towers) if (t.s && t.s.barracks) { t.rally = null; setupBarracks(t); for (const u of G.units) if (u.owner === t) { const i = G.units.filter(v => v.owner === t).indexOf(u), n = t.s.soldiers, a = i / n * 6.283; u.home = { x: t.rally.x + Math.cos(a) * 14, y: t.rally.y + Math.sin(a) * 10 }; } }
    if (G.routeLen >= 60) META.ach("maze");
  }
  pathLayerKey = "";
}
function routeIf(tx, ty) { // the paths you'd get if a tile were blocked (null = no way through)
  const M = G.M, b = blockedSet(tx + "," + ty), out = [];
  for (const e of M.entries) { const wp = mazeEntryWp(M, e, b); if (!wp) return null; out.push(wp); }
  for (const en of G.enemies) if (!en.fly && !en.dead) { const ex = Math.floor(en.x / TILE), ey = Math.floor(en.y / TILE); if (ex === tx && ey === ty) return null; if (ex >= 0 && ex < COLS && ey >= 0 && ey < ROWS && !mazeRoute(M, b, [ex, ey])) return null; }
  return out;
}
function waveAt(i) {
  if (G.endless) { while (G.waves.length <= i) G.waves.push(waveFor(G.mi, G.waves.length, Infinity)); }
  return G.waves[i];
}
// what the enemy will actually send: the planned wave, plus extra enemies that resist your favourite damage type
function dmgShare() {
  const by = {}; let all = 0;
  for (const t of G.towers) { const dt = TOWERS[t.type].dt; if (!dt || !t.e || (!t.e.dmg && !t.s.barracks)) continue; const v = t.s.barracks ? t.s.soldiers * t.s.sdmg : t.e.dmg * (t.s.multi || 1) / (t.e.rate || 1); by[dt] = (by[dt] || 0) + v; all += v; }
  let top = null, share = 0; for (const k in by) if (by[k] / all > share) { share = by[k] / all; top = k; }
  return { top, share, by };
}
function wavePlan(i) {
  const wv = waveAt(i); if (!wv) return wv;
  const ds = dmgShare(), out = { groups: wv.groups.slice(), hpMul: wv.hpMul, adapt: null };
  if (i >= 3 && ds.top && ds.share > 0.6 && G.towers.length >= 4) {
    const L = G.M.lvl, pool = COUNTERS[ds.top].filter(t => !ENEMIES[t].fly || L >= 2);
    const t = pool[i % pool.length], n = Math.max(2, Math.round((10 + i * 4) / ENEMIES[t].cost * (ds.share - 0.4) * 2.2));
    out.groups.push({ t, n, p: i % Math.max(1, G.paths.length) }); out.adapt = ds.top;
  }
  return out;
}
const totalWaves = () => (G.endless ? Infinity : G.waves.length);

// ---------- heroes ----------
const heroPics = {};
function heroPic(id) { const k = id + "_" + theme(); if (!heroPics[k]) { const i = new Image(); i.src = "art/hero_" + k + ".png"; heroPics[k] = i; } const i = heroPics[k]; return i.complete && i.naturalWidth ? i : null; }
function heroStats(id, level) {
  const Hd = HEROES[id], s = Object.assign({}, Hd.base), sk = META.heroSkills(id);
  Hd.tree.forEach((br, bi) => { for (let r = 0; r < sk[bi]; r++) br.m[r](s); });
  const L = 1 + (level - 1) * 0.12; s.hp *= L; s.dmg *= L;
  if (G && G.B.has("heart")) s.hp *= 1.5;
  return s;
}
function keepPoint() { if (G.keepPts) return G.keepPts[0]; const P = G.paths[0], e = P.pts[P.pts.length - 1]; return { x: clamp(e.x, 40, W - 40), y: clamp(e.y, 40, H - 40) }; }
function heroHome() { // a good first spot: on the main road a bit before the keep
  const P = G.paths[0], p = posAt(P, P.len * 0.72); return { x: p.x, y: p.y };
}
function makeHero(id) {
  const s = heroStats(id, 1), home = heroHome();
  G.hero = { id, kind: "hero", x: home.x, y: home.y, home, s, hp: s.hp, max: s.hp, level: 1, xp: 0, cap: s.block, eng: [], cd: 0, dead: false, respawnT: 0, spinT: s.spinT || 0, trapT: 3, moving: false, face: 1, hit: 0 };
}
function heroLevelUp() {
  const h = G.hero; if (h.level >= 5) return;
  const need = [0, 60, 170, 340, 600][h.level];
  if (h.xp < need) return;
  h.level++; const s = heroStats(h.id, h.level); h.s = s; h.max = s.hp; h.hp = s.hp; h.cap = s.block;
  floatText(h.x, h.y - 50, "Level " + h.level + "!", "#ffd34d"); SND.lvl(); puff(h.x, h.y, 20, "#ffd34d");
  if (h.level >= 5) META.ach("heroL5");
  heroLevelUp();
}
function moveHero(x, y) {
  const h = G.hero; if (!h || h.dead) { toast("Your hero is resting — back soon"); return false; }
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), c = terr(tx, ty);
  if (c === "w" && !(G.road.has(tx + "," + ty))) { toast("Heroes can't swim"); SND.no(); return false; }
  if (c === "r" || c === "f") { toast("Can't stand there"); SND.no(); return false; }
  h.home = { x: clamp(x, 20, W - 20), y: clamp(y, 20, H - 20) }; h.moving = true; releaseAll(h);
  G.fx.push({ k: "ring", x: h.home.x, y: h.home.y, r: 22, life: 0, max: 0.5, c: "#ffd34d" });
  return true;
}

// ---------- towers ----------
function statsFor(t) {
  const D = TOWERS[t.type], s = JSON.parse(JSON.stringify(D.base));
  if (t.branch >= 0) for (let i = 0; i < t.level; i++) D.branches[t.branch].levels[i].m(s);
  if (!s.target) s.target = "first";
  const R = G.R, dt = D.dt;
  // research + blessings + terrain
  let dm = 1, rm = 1;
  if (dt === "phys" && R.arch >= 1) dm += 0.1;
  if ((dt === "fire" || dt === "frost") && R.alch >= 1) dm += 0.1;
  if (dt === "magic" && R.arca >= 1) dm += 0.1;
  if (G.B.has("sharp")) dm += 0.08;
  if (G.shrineDmg) dm += G.shrineDmg;
  if (G.RL.has("glass")) dm += 0.25; if (G.RL.has("lens")) { dm -= 0.1; rm *= 1.15; } if (G.RL.has("trigger")) rm *= 0.9;
  if (G.opts.exp && G.opts.exp.sharp) dm += 0.1 * G.opts.exp.sharp;
  if (dt === "frost" && G.RL.has("frostH")) dm += 0.4; if (dt === "fire" && G.RL.has("frostH")) dm -= 0.25;
  if (dt === "fire" && G.RL.has("ember")) dm += 0.4; if (dt === "frost" && G.RL.has("ember")) dm -= 0.25;
  for (const pk of t.perks || []) { if (pk === "power") dm += 0.15; if (pk === "reach") rm *= 1.12; }
  if (R.arch >= 2 && ["bolt", "owl", "sky"].includes(t.type)) rm *= 1.1;
  if (G.B.has("sight")) rm *= 1.08;
  if ("hS".includes(terr(t.tx, t.ty))) rm *= 1.2;
  if (G.M.snow && t.type === "frost") rm *= 1.15;
  if (s.dmg) s.dmg *= dm; if (s.sdmg) s.sdmg *= dm; if (s.range) s.range *= rm;
  if (s.slow && R.alch >= 2) s.slow.t *= 1.3;
  if (dt === "fire" && R.alch >= 3 && s.splash) s.splash *= 1.2;
  if (dt === "phys" && R.arch >= 3) s.pierce = (s.pierce || 0) + 3;
  if (t.type === "owl" && R.arch >= 3) s.detect = true;
  if (t.type === "zap" && R.arca >= 2) s.chain += 1;
  if (t.type === "beacon" && R.arca >= 2) s.rate *= 0.85;
  if (s.barracks && R.logi >= 2) s.shp *= 1.25;
  if (t.legend != null && LEGENDS[t.type]) LEGENDS[t.type][t.legend].m(s);
  STRAT.stats(t, s);
  if (G.RL.has("trigger") && s.rate) s.rate *= 0.87;
  for (const pk of t.perks || []) { if (pk === "haste" && s.rate) s.rate *= 0.87; if (pk === "haste" && s.srate) s.srate *= 0.87; if (pk === "eye") s.detect = true; if (pk === "tough" && s.shp) s.shp *= 1.3; }
  return s;
}
function refreshTowers() {
  for (const t of G.towers) t.s = statsFor(t);
  for (const t of G.towers) { t.buffD = 0; t.buffS = 0; t.buffR = 0; t.lit = false; t.syn = ""; t.calm = false; t.powered = true; }
  // power grid: Snipers, Lanterns and Beacons need a generator nearby on power maps
  if (G.M.power) { const gens = G.towers.filter(g => g.type === "generator").map(g => ({ g, used: 0 }));
    for (const t of G.towers) if (POWERED.includes(t.type)) { t.powered = false; const opts = gens.filter(o => o.used < o.g.s.cap && dist(o.g, t) <= o.g.s.range).sort((a, b) => dist(a.g, t) - dist(b.g, t)); if (opts[0]) { opts[0].used++; t.powered = true; t.gen = opts[0].g; } } }
  for (const l of G.towers) if (l.s.spot) for (const t of G.towers) if (t !== l && dist(l, t) <= l.s.range * 0.6) t.buffR = Math.max(t.buffR, l.s.spot);
  for (const d of G.towers) if (d.s.calm) for (const t of G.towers) if (dist(d, t) <= d.s.range) t.calm = true;
  for (const d of G.towers) {
    if (d.s.support) for (const t of G.towers) if (t !== d && !t.s.support && !t.s.eco && dist(d, t) <= d.s.range) {
      t.buffD = Math.max(t.buffD, d.s.buffD || 0); t.buffS = Math.max(t.buffS, d.s.buffS || 0); t.buffR = Math.max(t.buffR, d.s.buffR || 0); }
    if (d.type === "beacon") for (const t of G.towers) if (dist(d, t) <= d.s.range) { t.lit = true; if (d.s.lightBuff && t !== d) t.buffR = Math.max(t.buffR, d.s.lightBuff); }
  }
  for (const t of G.towers) {
    const s = t.s; let rng = (s.range || 0) * (1 + t.buffR);
    if (G.M.night && !t.lit && !s.barracks) rng *= 0.85;
    if (WEATHER[G.weather].range && !t.calm && !s.scout && !s.gen) rng *= WEATHER[G.weather].range;
    // supply lines: towers close to a depot or a keep fire faster
    t.supplied = !s.eco && !s.wall && !s.scout && !s.gen && (G.depots.concat(G.keepPts || []).some(d => Math.hypot(d.x - t.x, d.y - t.y) <= 150));
    // combined arms: neighbours that deal a different damage type
    const dt = TOWERS[t.type].dt, kinds = new Set();
    if (dt) for (const o of G.towers) if (o !== t && Math.abs(o.tx - t.tx) <= 1 && Math.abs(o.ty - t.ty) <= 1) { const od = TOWERS[o.type].dt; if (od && od !== dt) kinds.add(od); }
    t.adj = Math.min(0.15, kinds.size * 0.05);
    t.e = { dmg: (s.dmg || 0) * (1 + t.buffD) * (1 + t.adj), rate: (s.rate || 1) * (1 - t.buffS) * (t.supplied ? 0.88 : 1), range: rng };
    STRAT.eff(t);
    if (s.barracks) { s.sdmg *= 1 + t.adj; }
    // synergy: a sniper in a drum's beat spots weak points
    if (t.type === "owl" && t.buffD > 0) { s.crit = Math.max(s.crit || 0, 0.15); t.syn = "Overwatch"; }
    if (s.barracks) setupBarracks(t);
  }
  // how dangerous each road is (enemies that can choose avoid the worst one)
  G.danger = G.paths.map(P => {
    let d = 0;
    for (const t of G.towers) { if (t.s.support || t.s.eco || !t.e.range) continue;
      let cov = 0, n = 0; for (let k = 0; k < P.len; k += 32) { n++; if (dist(posAt(P, k), t) <= t.e.range) cov++; }
      const dps = t.s.barracks ? t.s.soldiers * t.s.sdmg * 1.5 : (t.e.dmg * (t.s.multi || 1) * (t.s.chain ? 1 + t.s.chain * 0.5 : 1)) / t.e.rate * (t.s.splash ? 1.6 : 1) + (t.s.slow ? 10 : 0);
      d += dps * cov / Math.max(1, n) * 10; }
    return d;
  });
}
function canBuild(type, tx, ty, quiet) {
  const say = m => { if (!quiet) toast(m); return false; };
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
  const D = TOWERS[type], M = G.M, c = terr(tx, ty);
  if (!M.maze && G.road.has(tx + "," + ty)) return say("That's the road");
  if (G.towers.some(t => t.tx === tx && t.ty === ty)) return false;
  if (D.wall && !M.maze) return say("Walls are for open-field maps");
  if (c === "f") return say(theme() === "cozy" ? "Trees are in the way" : "Crystals are in the way");
  if (c === "r") return say("Too rocky to build");
  if (c === "e" || c === "k") return say("Keep the gate clear");
  if (c === "x") return say("That's a shrine — send your hero to claim it");
  if (c === "d") return say("That's a supply depot — build next to it for faster shooting");
  if (D.ore && c !== "o") return say(theme() === "cozy" ? "Farms need a fertile spot (🌾)" : "Drills need a crystal vein (💎)");
  if (M.slots && !"sSo".includes(c)) return say("On this map you can only build on the pads");
  if (c === "w" && !D.water) return say("Only Frost, Launcher and Beacon towers float on water");
  if (M.maze && !routeIf(tx, ty)) return say("That would block the path — enemies must have a way through");
  return true;
}
function towerCost(type) { return Math.round(TOWERS[type].cost * (G.B.has("cheap") ? 0.9 : 1) * (G.RL.has("miser") ? 1.15 : 1) * STRAT.costMul()); }
function inLoadout(type) { if (G.pieces) return (G.pieces[type] || 0) > 0; return G.loadout.includes(type) || (type === "wall" && G.M.maze); }
function place(type, tx, ty) {
  if (!G || G.over || !inLoadout(type)) return false;
  if (TOWERS[type].base.gen && !G.M.power) { toast("Generators are only needed on power maps"); return false; }
  if (!canBuild(type, tx, ty)) { SND.no(); return false; }
  if (G.opts.challenge === "limit" && !TOWERS[type].wall && G.towers.filter(t => t.type !== "wall").length >= 6) { SND.no(); toast("Six Towers challenge: sell one first"); return false; }
  const cost = towerCost(type);
  if (G.gold < cost) { SND.no(); toast("Not enough gold"); return false; }
  G.gold -= cost; G.st.spent += cost; if (G.pieces) G.pieces[type]--;
  const t = { id: G.nid++, type, tx, ty, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, branch: -1, level: 0, spent: cost, cd: 0.2, ang: 0, kills: 0, dmg: 0, trick: 6, mode: null, pop: 0.35, stunT: 0, builtWave: G.wave, rank: 0, perkReady: 0, perks: [] };
  G.towers.push(t); if (TOWERS[type].wall) G.stats.walls++;
  if (TOWERS[type].base.gen) { t.ghp = TOWERS[type].base.ghp; }
  if (G.opts.exp && G.opts.exp.vets && !TOWERS[type].wall && !TOWERS[type].gen && !TOWERS[type].base.scout) { t.rank = 1; t.perkReady = 1; t.kills = 8; }
  if (G.explored) reveal(t.x, t.y, TOWERS[type].base.scout ? TOWERS[type].base.range : 110);
  if (G.M.maze) setPaths(false);
  refreshTowers(); t.mode = t.s.target; if (!G.planning) preview(); else showPlan();
  G.stats.built++; META.save.totals.built++; META.save.hint = 1;
  if (META.save.totals.built >= 100) META.ach("b100");
  SND.place(); puff(t.x, t.y, 14, theme() === "cozy" ? "#e8d3a8" : "#22e4ff");
  updateHud(); return t;
}
function upgrade(t, b) {
  if (G.opts.challenge === "noup") { toast("No Upgrades challenge"); SND.no(); return false; }
  if (TOWERS[t.type].wall) return false;
  const D = TOWERS[t.type];
  if (t.branch >= 0 && t.branch !== b) return false;
  const L = D.branches[b].levels[t.branch < 0 ? 0 : t.level]; if (!L) return false;
  if (G.gold < L.cost) { SND.no(); toast("Not enough gold"); return false; }
  if (G.PZ && !G.PZ.up) { toast("No upgrades in this puzzle"); SND.no(); return false; }
  G.gold -= L.cost; G.st.spent += L.cost; t.spent += L.cost; t.branch = b; t.level++;
  const mode = t.mode; refreshTowers(); t.mode = mode;
  SND.up(); puff(t.x, t.y, 18, "#ffd34d"); t.pop = 0.35; updateHud(); showInfo(); return true;
}
function buyLegend(t, i) {
  if (!LEGENDS[t.type] || t.level < 3 || t.legend != null) return false;
  if (G.PZ && !G.PZ.up) return false;
  if (G.gold < LEGEND_COST) { toast("Not enough gold"); SND.no(); return false; }
  G.gold -= LEGEND_COST; G.st.spent += LEGEND_COST; t.spent += LEGEND_COST; t.legend = i;
  const mode = t.mode; refreshTowers(); t.mode = mode; SND.lvl(); puff(t.x, t.y, 30, "#ffd34d"); t.pop = 0.5;
  floatText(t.x, t.y - 50, "🌟 " + LEGENDS[t.type][i].name + "!", "#ffd34d"); META.ach("legend"); showInfo(); updateHud(); return true;
}
function sellRate(t) { return TOWERS[t.type].wall ? 1 : Math.max(0.5, 0.9 - 0.1 * Math.max(0, G.wave - t.builtWave)); }
function sellValue(t) { return Math.floor(t.spent * sellRate(t)); }
function sell(t) {
  G.gold += sellValue(t); G.towers = G.towers.filter(o => o !== t); if (G.sel === t) G.sel = null;
  for (const u of G.units) if (u.owner === t) { releaseAll(u); u.gone = true; }
  G.units = G.units.filter(u => !u.gone);
  if (!TOWERS[t.type].wall) G.stats.sold++;
  if (G.pieces) G.pieces[t.type] = (G.pieces[t.type] || 0) + 1;
  if (G.M.maze) setPaths(false);
  refreshTowers(); if (G.planning) showPlan(); else preview(); SND.sell(); puff(t.x, t.y, 12, "#ffd34d"); floatText(t.x, t.y - 20, "+" + sellValue(t), "#ffd34d"); updateHud(); showInfo();
}

// ---------- soldiers ----------
function nearestRoad(x, y, maxD) {
  let best = null, bd = maxD;
  G.paths.forEach((P, i) => { if (i === G.M.river) return; for (let d = 0; d < P.len; d += 16) { const p = posAt(P, d); const dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = { x: p.x, y: p.y }; } } });
  return best;
}
function setupBarracks(t) {
  const s = t.s;
  if (!t.rally) t.rally = nearestRoad(t.x, t.y, s.range) || { x: t.x, y: t.y + 40 };
  const mine = G.units.filter(u => u.owner === t);
  for (const u of mine) { u.max = s.shp; u.dmg = s.sdmg; u.rate = s.srate; u.armor = s.sarmor; u.heal = s.sheal || 0; u.respawn = s.respawn; if (!u.dead) u.hp = Math.min(u.hp, u.max); }
  for (let i = mine.length; i < s.soldiers; i++) {
    const a = i / s.soldiers * 6.283, home = { x: t.rally.x + Math.cos(a) * 14, y: t.rally.y + Math.sin(a) * 10 };
    G.units.push({ kind: "soldier", owner: t, x: t.x, y: t.y, home, hp: s.shp, max: s.shp, dmg: s.sdmg, rate: s.srate, armor: s.sarmor, heal: s.sheal || 0, respawn: s.respawn, cap: 1, eng: [], cd: 0, dead: false, respawnT: 0, face: 1, hit: 0 });
  }
}
function releaseAll(u) { for (const e of u.eng) if (e.blk === u) e.blk = null; u.eng = []; }

// ---------- enemies ----------
function pickPath(type, p) {
  const E = ENEMIES[type];
  let pi = p % G.paths.length;
  if (E.fly) return pi;
  const choices = STRAT.gateFilter(G.forks[pi] || [pi]);
  if (choices.length < 2) return choices.length ? choices[0] : pi;
  const dg = choices.map(i => G.danger[i]), mx = Math.max(...dg);
  if (mx <= 0) return choices[Math.floor(Math.random() * choices.length)];
  if (E.smart) return choices[dg.indexOf(Math.min(...dg))];
  const w = dg.map(d => Math.exp(-1.6 * d / mx)), sum = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum; for (let i = 0; i < choices.length; i++) { r -= w[i]; if (r <= 0) return choices[i]; }
  return choices[0];
}
function splitShare() { // share of walkers expected on each road (shown in the wave preview)
  if (!G.forks.some(f => f.length > 1)) return null;
  const choices = G.forks.find(f => f.length > 1), dg = choices.map(i => G.danger[i]), mx = Math.max(...dg);
  if (mx <= 0) return choices.map(() => 1 / choices.length);
  const w = dg.map(d => Math.exp(-1.6 * d / mx)), sum = w.reduce((a, b) => a + b, 0); return w.map(x => x / sum);
}
function spawn(type, pi, hpMul, d, P) {
  const E = ENEMIES[type], fly = !!E.fly;
  if (!P) { pi = pickPath(type, pi); P = fly ? G.air[pi % G.air.length] : G.paths[pi % G.paths.length]; }
  const L = G.M.lvl, boss = E.boss ? (L < 1 ? 0.45 : L < 2 ? 0.7 : L < 3 ? 0.85 : L < 5 ? 0.95 : L < 6.5 ? 1 : 1.05) : 1;
  const hp = Math.round(E.hp * (E.boss ? Math.pow(hpMul, 0.75) : hpMul) * boss * G.D.hp * G.threatMul);
  const e = { id: G.nid++, type, E, P, d: d || 0, hp, max: hp, sh: Math.round((E.shield || 0) * hpMul * G.D.hp), shMax: Math.round((E.shield || 0) * hpMul * G.D.hp), aSpd: 1, aArm: 0, aegT: 2, hpMul, empT: 6, splitAt: 2,
    armor: E.armor || 0, fly, slowF: 1, slowT: 0, stunT: 0, burnT: 0, burnD: 0, brittle: 0, meltT: 0, x: 0, y: 0, dir: 1, sumT: E.summon || 0, hit: 0, wob: Math.random() * 6,
    boat: G.M.river != null && P === G.paths[G.M.river], under: false, burT: 2 + Math.random() * 2, seen: !E.stealth, blk: null, bashT: 1.5, pause: 0, synT: 0 };
  const p = posAt(P, e.d); e.x = p.x; e.y = p.y;
  G.enemies.push(e); return e;
}
const DM = (e, dt) => (e.E.weak && e.E.weak.includes(dt) ? 1.5 : 1) * (e.E.res && e.E.res.includes(dt) ? 0.5 : 1);
function hurt(e, amt, o) {
  if (e.dead || amt <= 0 || e.under) return;
  o = o || {};
  const dt = o.dt;
  if (dt) amt *= DM(e, dt);
  amt *= STRAT.hurtMul(e, dt);
  const Wd = WEATHER[G.weather].dmg; if (dt && Wd && Wd[dt] && !(o.tower && o.tower.calm)) amt *= Wd[dt];
  if (e.E.front && !e.enraged && o.tower) { const p = posAt(e.P, e.d), fx = p.dx, fy = p.dy; if (fx * (o.tower.x - e.x) + fy * (o.tower.y - e.y) > 0) { amt *= 0.2; if (e.synT <= 0) { e.synT = 1.5; floatText(e.x, e.y - 60, "🛡️ Blocked — hit it from behind!", "#9fd6ff"); } } }
  if (e.slowT > 0 && e.brittle) amt *= 1 + e.brittle;
  // synergies
  if (dt === "magic" && (e.slowT > 0 || G.freezeT > 0 || e.stunT > 0)) { amt *= G.R.arca >= 3 ? 1.7 : 1.4; synergy(e, "Shatter!", "#bff3ff"); }
  if (dt === "fire" && e.armor > 0) { if (e.meltT <= 0) synergy(e, "Melt!", "#ff9a3c"); e.meltT = 4; }
  if (e.sh > 0) { const x = o.shieldX || 1, s = amt * x, took = Math.min(e.sh, s); e.sh -= took; amt = (s - took) / x; if (amt <= 0) { e.hit = 0.1; return; } }
  const ar = Math.max(0, e.armor + (e.aArm || 0) - (o.pierce || 0) - (e.meltT > 0 ? 3 : 0));
  amt = Math.max(amt * 0.25, amt - ar);
  e.hp -= amt; e.hit = 0.1;
  if (o.tower) { o.tower.dmg += amt; G.st.dmgBy[o.tower.id] = (G.st.dmgBy[o.tower.id] || 0) + amt; } else { const k = o.hero ? "hero" : "other"; G.st.dmgBy[k] = (G.st.dmgBy[k] || 0) + amt; }
  if (e.E.boss && e.E.front && !e.enraged && e.hp < e.max * 0.4) { e.enraged = true; floatText(e.x, e.y - 70, "Shield broken — it charges!", "#ff8a5a"); SND.bash(); }
  if (e.E.splitter && e.hp > 0 && e.splitAt > 0 && e.hp < e.max * e.splitAt / 3) { e.splitAt--; for (let i = 0; i < 2; i++) { const m = spawn("spawnling", 0, e.hpMul, Math.max(0, e.d - 20 - i * 30), e.P); m.hp = m.max = Math.round(e.max * 0.2); } floatText(e.x, e.y - 70, "It split!", "#c9a6ff"); puff(e.x, e.y, 26, "#b04fff"); }
  if (e.hp <= 0) kill(e, o.tower, o.hero);
}
function synergy(e, text, col) {
  G.stats.syn++; if (G.stats.syn === 100) META.ach("synergy");
  if (e.synT <= 0) { e.synT = 1.2; floatText(e.x, e.y - 40, text, col); if (text[0] === "S") SND.shatter(); }
}
function kill(e, by, hero) {
  if (e.dead) return; e.dead = true;
  if (e.blk) { const u = e.blk; u.eng = u.eng.filter(x => x !== e); e.blk = null; }
  const h = G.hero;
  let g = Math.round(e.E.gold * G.D.gold);
  if (h && !h.dead) {
    if (hero && h.s.bounty) g += h.s.bounty;
    if (h.s.bountyAura && dist(h, e) < 150) g = Math.round(g * 1.1);
    if (hero || dist(h, e) < 150) { h.xp += e.E.gold; heroLevelUp(); }
  }
  g += G.shrineGold;
  if (G.RL.has("miser")) g = Math.round(g * 1.3); if (G.RL.has("stone")) g = Math.round(g * 0.85); if (G.RL.has("magnet")) g += 2;
  g = STRAT.killGold(e, g);
  if (G.PZ) g = 0;
  if (e.E.phases && e.E.boss && e.type !== "boss") META.ach("bossPh");
  G.st.earned += g; G.st.kills++;
  G.gold += g; G.stats.kills++; META.save.totals.kills++;
  if (by) { by.kills++; const need = [8, 25, 60][by.rank] * STRAT.vetMul(); if (need && by.kills >= need && !TOWERS[by.type].wall) { by.rank++; by.perkReady++; floatText(by.x, by.y - 54, "Rank " + by.rank + "! Pick a perk", "#ffd34d"); SND.lvl(); if (by.rank >= 3) META.ach("vet"); if (G.sel === by) showInfo(); } }
  if (META.save.totals.kills >= 1000) META.ach("k1000");
  if (G.gold >= 2000) META.ach("rich");
  floatText(e.x, e.y - 24, "+" + g, "#ffd34d"); SND.coin();
  STRAT.onKill(e);
  puff(e.x, e.y, e.E.boss ? 40 : 10, theme() === "cozy" ? "#fff3d6" : "#ff4fd8");
  if (e.E.boss) { G.shake = 0.6; SND.boom(); G.stats.bosses++; META.save.totals.bosses = (META.save.totals.bosses || 0) + 1; if (META.save.totals.bosses >= 5) META.ach("boss"); }
  if (e.E.splits) for (let i = 0; i < e.E.splits; i++) { const m = spawn("mini", 0, e.max / ENEMIES.split.hp / G.D.hp, Math.max(0, e.d - 14 * i), e.P); m.boat = e.boat; m.x += i ? 8 : -8; }
  if (e.E.drops) { const P = G.paths[e.P.keep && G.paths.find(q => q.keep === e.P.keep) ? G.paths.indexOf(G.paths.find(q => q.keep === e.P.keep)) : 0], frac = e.d / e.P.len; for (let i = 0; i < e.E.drops; i++) spawn("grunt", 0, waveAt(Math.max(0, G.wave - 1)).hpMul, Math.max(0, frac * P.len - i * 22), P); puff(e.x, e.y, 18, "#c9b8e8"); }
  updateHud();
}

// ---------- waves ----------
function startWave() {
  if (!G || G.over || G.wave >= totalWaves()) return;
  if (G.countdown > 0 && G.wave > 0) { const bonus = Math.round(G.countdown * 1.5); if (bonus > 0) { G.gold += bonus; floatText(W - 120, 40, "+" + bonus + " early!", "#ffd34d"); SND.coin(); } }
  G.planning = false; $("plan").classList.remove("on");
  if (G.wave > 0) {
    // interest on unspent gold (banks raise it)
    let rate = G.RL.has("goose") ? 0 : G.R.logi >= 2 ? 0.04 : 0.03, cap = (G.R.logi >= 2 ? 40 : 30) + (G.B.has("soil") ? 15 : 0), div = 0;
    for (const t of G.towers) if (t.s.bank) { rate += t.s.irate; cap += t.s.icap; div += t.s.div || 0; }
    if (rate > 0) [rate, cap] = STRAT.interest(rate, cap);
    const it = G.gold > 0 && rate > 0 ? Math.min(cap, Math.floor(G.gold * rate)) : 0; if (it + div > 0) { G.gold += it + div; G.st.earned += it + div; floatText(160, 40, "+" + (it + div) + " interest", "#ffd34d"); }
    for (const t of G.towers) if (t.s.eco && !t.s.bank) {
      let g = Math.round((t.s.income || 0) * (G.B.has("soil") ? 1.5 : 1)); if (t.s.interest) g += Math.min(t.s.intCap || 40, Math.floor(Math.max(0, G.gold) * t.s.interest));
      G.gold += g; floatText(t.x, t.y - 30, "+" + g, "#ffd34d");
    }
    // loan payments
    if (G.loan) { G.gold -= G.loan.per; G.loan.left--; floatText(160, 66, "-" + G.loan.per + " loan", "#ff8a5a"); if (G.loan.left <= 0) { G.loan = null; toast("Loan paid off!"); } }
    // traps and barricades to place
    G.charges.trap = Math.min(5, G.charges.trap + 1); if (G.wave % 2 === 0) G.charges.bar = Math.min(3, G.charges.bar + 1);
  }
  G.weather = G.PZ ? "clear" : weatherFor(G.mi, G.wave + (G.opts.exp ? G.opts.exp.stage * 3 : 0)); refreshTowers();
  if (G.weather !== "clear") { floatText(W / 2, 110, WEATHER[G.weather].icon + " " + WEATHER[G.weather].name + ": " + WEATHER[G.weather].say, "#bff3ff"); MODES.tip("weather"); }
  if (G.vs) MODES.vsTurn(G);
  const wv = wavePlan(G.wave); let at = G.t + 0.5;
  if (G.vs && G.vs.incoming.length) { wv.groups = wv.groups.concat(G.vs.incoming.map((g, i) => ({ t: g.t, n: g.n, p: i, rival: true }))); G.vs.incoming = []; }
  const groups = wv.groups.filter(g => g.t !== "boss").concat(wv.groups.filter(g => g.t === "boss"));
  const q0 = G.spawnQ.length;
  for (const g of groups) {
    for (let i = 0; i < g.n; i++) { G.spawnQ.push({ t: g.t, at, p: g.p + (G.paths.length > 1 && g.n > 5 ? i : 0), hp: wv.hpMul, mini: g.mini }); at += (GAP[g.t] || 1) * (G.endless && G.wave > 20 ? 0.8 : 1); }
    at += 1.4;
  }
  STRAT.decorate(G.spawnQ.slice(q0), wv);
  if (wv.adapt) floatText(W / 2, 80, "They adapted to your " + DTYPES[wv.adapt].name.toLowerCase() + " towers!", "#ff8a5a");
  if (wv.groups.some(g => ENEMIES[g.t].phases && g.t !== "boss")) MODES.tip("boss");
  G.wave++; STRAT.onWave(); G.countdown = -1; SND.wave(); META.save.hint = 1; G.st.leaksByWave[G.wave - 1] = G.st.leaksByWave[G.wave - 1] || 0;
  if (G.M.obj === "caravan" && G.wave === G.M.caravanWave && !G.caravan) startCaravan();
  if (G.endless) { if (G.wave >= 20) META.ach("e20"); if (G.wave >= 35) META.ach("e35"); }
  updateHud(); preview(); buildBar(); advise(true);
}
function takeLoan() {
  if (!G || G.over) return false;
  if (G.loan) { toast("Pay off your loan first (" + G.loan.left + " waves left)"); SND.no(); return false; }
  const amt = 150 + 20 * G.wave, total = Math.round(amt * 1.3), per = Math.ceil(total / 4);
  G.loan = { amt, per, left: 4 }; G.gold += amt; G.stats.loans++; SND.coin();
  floatText(W / 2, H / 2, "+" + amt + " loan (repay " + per + " × 4 waves)", "#ffd34d"); updateHud(); return true;
}
function startCaravan() {
  const wp = G.M.paths[0].slice().reverse(), P = buildPath(wp), hp = Math.round(1000 * G.D.hp);
  G.caravan = { kind: "caravan", P, d: 50, x: 0, y: 0, hp, max: hp, cap: 0, eng: [], dead: false, face: -1, hit: 0, home: { x: 0, y: 0 }, armor: 0.35 };
  const p = posAt(P, 50); G.caravan.x = p.x; G.caravan.y = p.y;
  G.units.push(G.caravan); toast(theme() === "cozy" ? "🛻 The caravan sets off — protect it!" : "🛻 The convoy is moving — protect it!", 3000);
}
function updateCaravan(c, dt) {
  c.calm = (c.calm || 0) - dt; if (c.calm <= 0) c.hp = Math.min(c.max, c.hp + 10 * dt);
  c.d += 30 * dt; const p = posAt(c.P, c.d); c.face = p.dx > 0 ? 1 : -1; c.x = p.x; c.y = p.y; c.home = { x: c.x, y: c.y };
  if (c.d >= c.P.len) { G.caravanDone = true; G.caravanHP = c.hp / c.max; c.gone = true; G.units = G.units.filter(u => u !== c); G.gold += 200; floatText(c.x, c.y - 40, "Caravan safe! +200", "#ffd34d"); SND.win(); META.ach("caravan"); }
}
function updateShrines(dt) {
  const h = G.hero;
  for (const sh of G.shrines) {
    if (sh.owned) continue;
    if (h && !h.dead && Math.hypot(h.x - sh.x, h.y - sh.y) < 60) { sh.prog += dt / 4; if (sh.prog >= 1) claimShrine(sh); } else sh.prog = Math.max(0, sh.prog - dt / 12);
  }
}
function claimShrine(sh) {
  sh.owned = true; sh.prog = 1; SND.lvl(); puff(sh.x, sh.y, 24, "#ffd34d");
  if (sh.kind === "war") { G.shrineDmg = 0.1; refreshTowers(); floatText(sh.x, sh.y - 40, "Shrine of War: towers +10% damage", "#ffd34d"); }
  if (sh.kind === "gold") { G.shrineGold = 2; floatText(sh.x, sh.y - 40, "Shrine of Gold: +2 gold per knock-out", "#ffd34d"); }
  if (sh.kind === "wind") { G.cdMul *= 0.7; floatText(sh.x, sh.y - 40, "Shrine of Wind: powers recharge faster", "#ffd34d"); }
  if (G.shrines.every(s => s.owned)) META.ach("shrine");
}
function update(dt) {
  if (!G || G.over || G.paused || G.planning) return;
  G.t += dt;
  for (const k in G.cds) G.cds[k] = Math.max(0, G.cds[k] - dt);
  if (G.freezeT > 0) G.freezeT -= dt;
  while (G.spawnQ.length && G.spawnQ[0].at <= G.t) { const q = G.spawnQ.shift(); const e = spawn(q.t, q.p, q.hp); if (q.mini) { e.hp = e.max = Math.round(e.max * 0.55); e.mini = true; } STRAT.onSpawn(e, q); }
  if (!G.spawnQ.length && G.wave > 0 && G.wave < totalWaves() && G.countdown < 0) G.countdown = 22;
  if (META.save.settings.plan && G.countdown > 0 && !G.enemies.length && !G.spawnQ.length) { G.planning = true; showPlan(); advise(true); return; }
  if (G.shrines.length) updateShrines(dt);
  if (G.explored && G.hero && !G.hero.dead && (G.visT = (G.visT || 0) - dt) <= 0) { G.visT = 0.5; reveal(G.hero.x, G.hero.y, 150); }
  G.adviceT -= dt; if (G.adviceT <= 0) advise();
  if (G.countdown > 0) { G.countdown -= dt; if (G.countdown <= 0) { G.countdown = 0; startWave(); } }
  updateDetect();
  updateEnemies(dt); if (G.over) return;
  updateUnits(dt);
  updateTowers(dt);
  STRAT.tick(dt);
  updateShots(dt);
  for (const f of G.fx) f.life += dt;
  G.fx = G.fx.filter(f => f.life < f.max);
  G.shake = Math.max(0, G.shake - dt);
  if (G.wave >= totalWaves() && !G.spawnQ.length && !G.enemies.length) endGame(true);
}
function updateDetect() {
  const det = [];
  for (const t of G.towers) if (t.s.detect && t.stunT <= 0) det.push([t.x, t.y, t.e.range]);
  const h = G.hero; if (h && !h.dead && h.s.detect) det.push([h.x, h.y, h.s.detect]);
  for (const e of G.enemies) if (e.E.stealth) e.seen = det.some(([x, y, r]) => Math.hypot(e.x - x, e.y - y) <= r) || e.hit > 0.05;
}
function updateEnemies(dt) {
  const h = G.hero;
  // commanders buff the enemies around them
  for (const e of G.enemies) { e.aSpd = 1; e.aArm = 0; }
  for (const c of G.enemies) if (c.E.cmd && !c.dead && !c.under) {
    if (c.E.cmd === "shield") { c.aegT -= dt; }
    for (const o of G.enemies) if (o !== c && !o.dead && Math.hypot(o.x - c.x, o.y - c.y) < 110) {
      if (c.E.cmd === "speed") o.aSpd = 1.25; else if (c.E.cmd === "armor") o.aArm = 4;
      else if (c.E.cmd === "shield" && c.aegT <= 0) { const add = Math.round(35 * c.hpMul); o.shMax = Math.max(o.shMax, add); o.sh = Math.min(o.shMax, o.sh + add); }
    }
    if (c.E.cmd === "shield" && c.aegT <= 0) { c.aegT = 6; G.fx.push({ k: "ring", x: c.x, y: c.y, r: 110, life: 0, max: 0.5, c: "#5fc8ff" }); }
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.hit = Math.max(0, e.hit - dt); e.wob += dt * 8; e.synT -= dt; e.meltT -= dt;
    if (e.stunT > 0) e.stunT -= dt;
    if (e.slowT > 0) e.slowT -= dt; else e.slowF = 1;
    if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burnD * dt, { dt: "fire" }); if (e.dead) continue; }
    if (e.E.burrow) { e.burT -= dt; if (e.burT <= 0) { e.under = !e.under; e.burT = e.under ? 1.8 : 4; if (e.under && e.blk) { const u = e.blk; u.eng = u.eng.filter(x => x !== e); e.blk = null; } puff(e.x, e.y + 10, 8, "#8a6a4a"); } }
    // traps
    for (const tr of G.traps) if (!tr.used && !e.fly && !e.under && Math.hypot(e.x - tr.x, e.y - tr.y) < 26) { tr.used = true; e.slowF = Math.min(e.slowF, 0.5); e.slowT = Math.max(e.slowT, 3); if (tr.lv >= 2) hurt(e, tr.dmg || 60, { dt: "phys", hero: !tr.player }); if (tr.lv >= 3 && !e.E.boss) e.stunT = Math.max(e.stunT, 1); puff(tr.x, tr.y, 8, "#c58b4a"); }
    // blocked by a soldier / hero?
    if (e.blk && (e.blk.dead || e.blk.gone)) e.blk = null;
    if (!e.blk && !e.fly && !e.E.boss && !e.under && e.seen) {
      for (const u of G.units) if (!u.dead && u.kind !== "caravan" && u.eng.length < u.cap && Math.hypot(u.x - e.x, u.y - e.y) < 30) { e.blk = u; u.eng.push(e); break; }
      if (!e.blk && h && !h.dead && !h.moving && h.eng.length < h.cap && Math.hypot(h.x - e.x, h.y - e.y) < 34) { e.blk = h; h.eng.push(e); }
    }
    const cv = G.caravan; if (cv && !cv.dead && !cv.gone && !e.carHit && !e.fly && !e.under && Math.hypot(cv.x - e.x, cv.y - e.y) < 42) { e.carHit = true; cv.hp -= (e.E.atk || 6) * 2.5 * (1 - cv.armor); cv.hit = 0.15; cv.calm = 2; if (cv.hp <= 0) { unitDies(cv); return; } }
    if (e.blk) { const u = e.blk; const dmg = (e.E.atk || 6) * dt * (u.kind === "hero" ? 1 - (u.s.tough || 0) : 1 - (u.armor || 0)); u.hp -= dmg; u.hit = 0.1; if (u.hp <= 0) unitDies(u); e.dir = u.x > e.x ? 1 : -1; continue; }
    // rams smash towers they pass
    if (e.E.emp) { e.empT -= dt; if (e.empT <= 0) { e.empT = e.hp < e.max * 0.5 ? 6 : 9; let n = 0; for (const t of G.towers) if (!t.s.wall && dist(t, e) < 150) { t.stunT = Math.max(t.stunT, 3); n++; } G.fx.push({ k: "ring", x: e.x, y: e.y, r: 150, life: 0, max: 0.6, c: "#7fe0ff" }); if (n) { floatText(e.x, e.y - 70, "⚡ EMP — " + n + " towers down!", "#7fe0ff"); SND.zap(); } } }
    if (e.E.sapper) { const g = G.towers.find(t => t.type === "generator" && dist(t, e) < 100); if (g) { g.ghp -= 140; G.fx.push({ k: "ring", x: g.x, y: g.y, r: 60, life: 0, max: 0.4, c: "#ff8a3d" }); SND.boom(); floatText(g.x, g.y - 40, "💥 Sapped!", "#ff8a5a"); e.dead = true; if (g.ghp <= 0) wreckGen(g); continue; } }
    if (e.E.ram && e.stunT <= 0) { e.bashT -= dt; if (e.bashT <= 0) { const t = G.towers.find(t => !t.s.eco && dist(t, e) < 74 && t.stunT <= 0); if (t) { t.stunT = 3; if (t.type === "generator") { t.ghp -= 100; if (t.ghp <= 0) wreckGen(t); } e.bashT = 2.6; e.pause = 0.7; SND.bash(); G.shake = Math.max(G.shake, 0.15); puff(t.x, t.y, 12, "#b0a090"); floatText(t.x, t.y - 40, "Smashed!", "#ff8a5a"); } else e.bashT = 0.3; } }
    if (e.pause > 0) { e.pause -= dt; continue; }
    if (STRAT.rout(e, dt)) continue;
    let f = e.stunT > 0 ? 0 : (e.slowT > 0 ? e.slowF : 1);
    if (G.freezeT > 0) f *= 0.35;
    if (h && !h.dead && h.s.nova && !e.fly && dist(h, e) < 110) f *= h.s.nova;
    if (e.under) f *= 1.3;
    if (e.boat) f *= 1.15;
    f *= e.aSpd * STRAT.spdMul(e);
    const Wx = WEATHER[G.weather]; if (Wx.spd) f *= Wx.spd; if (Wx.fly && e.fly) f *= Wx.fly;
    if (G.RL.has("thorn")) f *= 1.08;
    if (e.enraged) f *= 1.4;
    if (G.M.snow) f *= 0.9;
    e.d += e.E.spd * f * G.D.spd * dt;
    const p = posAt(e.P, e.d); if (Math.abs(p.dx) > 1) e.dir = p.dx > 0 ? 1 : -1; e.x = p.x; e.y = p.y;
    if (e.E.heal) for (const o of G.enemies) if (o !== e && !o.dead && o.hp < o.max && dist(o, e) < 95) o.hp = Math.min(o.max, o.hp + e.E.heal * dt);
    if (e.E.summon) { e.sumT -= dt; if (e.sumT <= 0) { e.sumT = e.E.summon + [3, 1.5, 0, 0, 0, 0, 0, 0][G.mi]; for (let i = 0; i < (G.mi ? 2 : 1); i++) spawn("grunt", 0, waveAt(Math.max(0, G.wave - 1)).hpMul, Math.max(0, e.d - 30 - i * 26), e.P); puff(e.x, e.y, 16, "#b98cff"); } }
    if (e.d >= e.P.len) {
      let lv = e.mini ? 5 : e.E.lives; if (G.RL.has("thorn") && Math.random() < 0.25) { lv = 0; floatText(e.x - 30, e.y - 20, "🌵 blocked!", "#7fd36b"); }
      e.dead = true; G.stats.leaks += lv; G.st.leaksByWave[Math.max(0, G.wave - 1)] = (G.st.leaksByWave[Math.max(0, G.wave - 1)] || 0) + lv; G.stats.lastLeak[e.type] = (G.stats.lastLeak[e.type] || 0) + 1;
      if (G.wave <= 5) G.stats.early += lv;
      if (G.keeps) { const k = G.keeps[e.P.keep || 0] || G.keeps[0]; k.lives -= lv; G.lives = G.keeps.reduce((a, q) => a + Math.max(0, q.lives), 0); if (k.lives <= 0) { G.lives = 0; G.loseWhy = "A keep fell."; } }
      else G.lives -= lv; G.stats.leakT[e.type] = (G.stats.leakT[e.type] || 0) + 1; G.shake = 0.3; SND.leak();
      floatText(e.x - 30, e.y, "-" + lv + " ❤", "#ff5a5a"); updateHud();
      if (G.lives <= 0 || (G.keeps && G.keeps.some(k => k.lives <= 0))) { G.lives = Math.max(0, G.lives); return endGame(false); }
    }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  G.traps = G.traps.filter(t => !t.used && (t.life -= dt) > 0);
}
function wreckGen(g) {
  G.towers = G.towers.filter(t => t !== g); if (G.sel === g) G.sel = null; puff(g.x, g.y, 30, "#ff8a3d"); G.shake = 0.4;
  floatText(g.x, g.y - 40, "Generator wrecked! Towers lost power", "#ff5a5a"); refreshTowers(); showInfo(); MODES.tip("power");
}
function unitDies(u) {
  releaseAll(u); u.dead = true; u.hp = 0;
  if (u.kind === "barricade") { u.gone = true; puff(u.x, u.y, 16, "#a0703a"); return; }
  if (u.kind === "caravan") { G.loseWhy = theme() === "cozy" ? "The caravan was lost." : "The convoy was lost."; puff(u.x, u.y, 30, "#ff8a5a"); endGame(false); return; }
  if (u.kind === "hero") G.stats.heroFell++;
  u.respawnT = u.kind === "hero" ? (G.B.has("heart") ? 6 : 12) : u.respawn;
  puff(u.x, u.y, 12, "#ffffff");
  if (u.kind === "hero") { floatText(u.x, u.y - 40, "Hero down!", "#ff5a5a"); SND.leak(); }
}
function unitAttack(u, dt, range, dmg, rate, dtype, multi, chain) {
  u.cd -= dt; if (u.cd > 0) return;
  let targets = u.eng.filter(e => !e.dead);
  if (!targets.length) { targets = []; for (const e of G.enemies) if (!e.dead && !e.under && e.seen && (!e.fly || (u.s && u.s.air) || u.air) && dist(u, e) <= range) targets.push(e); targets.sort((a, b) => b.d / b.P.len - a.d / a.P.len); }
  if (!targets.length) return;
  u.cd = rate;
  const isHero = u.kind === "hero";
  for (const e of targets.slice(0, multi || 1)) {
    const d = dmg;
    if (range > 60) { G.shots.push({ k: isHero ? "hero" + u.id : "bolt", t: null, x: u.x, y: u.y - 20, tg: e, tx: e.x, ty: e.y, v: 600, life: 0, a: 0, dmg: d, dtype, hero: isHero, chain }); }
    else { hurt(e, d, { dt: dtype, hero: isHero }); SND.clang(); }
    u.face = e.x > u.x ? 1 : -1;
  }
}
function updateUnits(dt) {
  const h = G.hero;
  G.units = G.units.filter(u => !u.gone);
  for (const u of G.units.concat(h ? [h] : [])) {
    u.hit = Math.max(0, u.hit - dt);
    if (u.kind === "barricade") { if (u.eng.length) u.eng = u.eng.filter(e => !e.dead && e.blk === u); continue; }
    if (u.kind === "caravan") { if (u.eng.length) u.eng = u.eng.filter(e => !e.dead && e.blk === u); updateCaravan(u, dt); continue; }
    if (u.eng.length) u.eng = u.eng.filter(e => !e.dead && e.blk === u);
    if (u.dead) { u.respawnT -= dt; if (u.respawnT <= 0) { u.dead = false; u.hp = u.max; if (u.kind === "hero") { const k = keepPoint(); u.x = k.x; u.y = k.y; u.moving = true; } else { u.x = u.owner.x; u.y = u.owner.y; } } continue; }
    // walk home (or toward the enemy it is holding)
    const tgt = u.eng.length ? { x: u.eng[0].x - 16 * (u.eng[0].dir || 1), y: u.eng[0].y } : u.home;
    const dx = tgt.x - u.x, dy = tgt.y - u.y, dd = Math.hypot(dx, dy), sp = (u.kind === "hero" ? u.s.speed : 70) * dt;
    if (dd > 3) { u.x += dx / dd * Math.min(sp, dd); u.y += dy / dd * Math.min(sp, dd); if (Math.abs(dx) > 2) u.face = dx > 0 ? 1 : -1; } else if (u.kind === "hero") u.moving = false;
    if (u.kind === "hero" && u.moving && Math.hypot(u.home.x - u.x, u.home.y - u.y) < 4) u.moving = false;
    if (!u.eng.length) u.hp = Math.min(u.max, u.hp + (u.kind === "hero" ? u.s.regen : u.heal) * dt);
    if (u.kind === "hero") {
      const s = u.s;
      if (!u.moving) unitAttack(u, dt, s.range, s.dmg, s.rate, HEROES[u.id].dt, s.multi, s.chain);
      if (s.spin) { u.spinT -= dt; if (u.spinT <= 0) { let n = 0; for (const e of G.enemies) if (!e.dead && !e.fly && !e.under && dist(u, e) < 70) { hurt(e, s.spin, { dt: "phys", hero: true }); n++; } u.spinT = n ? s.spinT || 5 : 0.5; if (n) G.fx.push({ k: "ring", x: u.x, y: u.y, r: 70, life: 0, max: 0.35, c: "#ffd34d" }); } }
      if (s.trap) { u.trapT -= dt; if (u.trapT <= 0) { u.trapT = 8; const r = nearestRoadAhead(u, s.range); if (r) G.traps.push({ x: r.x, y: r.y, lv: s.trap, life: 14 }); } }
    } else if (u.owner && u.owner.s.sranged) { u.air = true; unitAttack(u, dt, 150, u.dmg * 0.8, u.rate, "phys", 1); }
    else unitAttack(u, dt, 40, u.dmg, u.rate, "phys", 1);
  }
}
function nearestRoadAhead(u, range) { // a road spot near the hero, a bit toward where enemies come from
  let best = null, bd = 1e9;
  for (const e of G.enemies) if (!e.fly && dist(e, u) < range) { const p = posAt(e.P, e.d + 50); const d = Math.hypot(p.x - u.x, p.y - u.y); if (d < bd) { bd = d; best = p; } }
  return best || nearestRoad(u.x, u.y, range);
}
function updateTowers(dt) {
  const h = G.hero;
  for (const t of G.towers) {
    t.pop = Math.max(0, t.pop - dt);
    if (t.stunT > 0) { t.stunT -= dt; continue; }
    if (t.s.gen) { if (t.s.grepair) t.ghp = Math.min(t.s.ghp, t.ghp + t.s.grepair * dt); continue; }
    if (t.s.scout || t.s.wall) continue;
    if (!t.powered) continue;
    if (t.s.chill) for (const e of G.enemies) if (!e.dead && !e.fly && dist(t, e) <= t.e.range) { e.slowF = Math.min(e.slowF, t.s.chill); e.slowT = Math.max(e.slowT, 0.2); }
    if (t.s.airAura) for (const e of G.enemies) if (!e.dead && e.fly && dist(t, e) <= t.e.range) hurt(e, t.s.airAura * dt, { tower: t, dt: "phys" });
    if (t.s.glacier) { t.glT = (t.glT || t.s.glacier) - dt; if (t.glT <= 0) { t.glT = t.s.glacier; let n = 0; for (const e of G.enemies) if (!e.dead && !e.fly && !e.E.boss && dist(t, e) <= t.e.range) { e.stunT = Math.max(e.stunT, 1.5); n++; } if (n) G.fx.push({ k: "ring", x: t.x, y: t.y, r: t.e.range, life: 0, max: 0.5, c: "#bff3ff" }); } }
    if (t.s.support || t.s.barracks) continue;
    if (t.s.eco) { if (t.s.trickle && G.enemies.length) { t.trick -= dt; if (t.trick <= 0) { t.trick = 6; G.gold += t.s.trickle; floatText(t.x, t.y - 30, "+" + t.s.trickle, "#ffd34d"); SND.coin(); updateHud(); } } continue; }
    const rally = h && !h.dead && h.s.rally && dist(h, t) < 140 ? 1 + h.s.rally : 1;
    if (t.s.aura) for (const e of G.enemies) if (!e.dead && e.seen && dist(t, e) <= t.e.range) hurt(e, t.s.aura * dt, { tower: t, dt: "magic" });
    t.cd -= dt; if (t.cd > 0) continue;
    if (t.s.pulse) {
      const inR = G.enemies.filter(e => !e.dead && !e.under && dist(t, e) <= t.e.range && (e.fly ? t.s.air : t.s.ground));
      if (!inR.length) continue;
      t.cd = t.e.rate; SND.beacon(); G.fx.push({ k: "ring", x: t.x, y: t.y, r: t.e.range, life: 0, max: 0.5, c: theme() === "cozy" ? "#b9d7ff" : "#ff4fd8" });
      for (const e of inR) { hurt(e, t.e.dmg * rally, { tower: t, dt: "magic" }); if (e.dead) continue; if (t.s.slow) { e.slowF = Math.min(e.slowF, t.s.slow.f); e.slowT = Math.max(e.slowT, t.s.slow.t); } if (t.s.knock && !e.E.boss) e.d = Math.max(0, e.d - t.s.knock); }
      continue;
    }
    const tg = targets(t, t.s.multi || 1); if (!tg.length) continue;
    t.cd = t.e.rate; t.ang = Math.atan2(tg[0].y - t.y, tg[0].x - t.x);
    fire(t, tg, rally);
  }
}
function updateShots(dt) {
  for (const s of G.shots) {
    s.life += dt;
    if (s.lob) { if (s.life >= s.T) { land(s); s.done = true; } continue; }
    const tg = s.tg; if (tg && !tg.dead) { s.tx = tg.x; s.ty = tg.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), step = s.v * dt;
    if (d <= step + 6) { s.x = s.tx; s.y = s.ty; land(s); s.done = true; } else { s.x += dx / d * step; s.y += dy / d * step; s.a = Math.atan2(dy, dx); }
    if (s.life > 3) s.done = true;
  }
  G.shots = G.shots.filter(s => !s.done);
}
function hits(t, e) { return e.fly ? t.s.air : t.s.ground; }
function lineClear(a, b) { // forests block shots that fly low
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), n = Math.floor(L / 18);
  for (let i = 2; i < n; i++) { const x = a.x + dx * i / n, y = a.y + dy * i / n, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && G.forest[ty * COLS + tx]) return false; }
  return true;
}
function targets(t, n) {
  const r = t.e.range, c = [];
  for (const e of G.enemies) if (!e.dead && !e.under && e.seen && hits(t, e) && dist(t, e) <= r + e.E.size * 0.3) c.push(e);
  if (!c.length) return c;
  const m = t.mode || "first", first = e => -(e.d / e.P.len);
  const pri = { armored: e => e.armor > 0 || (e.E.res || []).includes("phys"), flying: e => e.fly, commander: e => !!(e.E.cmd || e.E.heal), shielded: e => e.sh > 0, boss: e => e.E.boss || e.mini }[m];
  const key = pri ? e => (pri(e) ? -10 : 0) + first(e) : m === "first" ? first : m === "last" ? e => e.d / e.P.len : m === "strong" ? e => -(e.hp + e.sh) : e => dist(t, e);
  const mk = G.mark && G.mark.e; c.sort((a, b) => (a === mk ? -1e3 : 0) + key(a) - (b === mk ? -1e3 : 0) - key(b));
  const out = [];
  for (const e of c) { if (t.s.lob || e.fly || lineClear(t, e)) out.push(e); if (out.length >= n) break; }
  return out;
}
function fire(t, tg, rally) {
  const s = t.s, k = s.kind;
  (SND[k] || SND.bolt)();
  if (k === "zap") return chain(t, tg[0], rally);
  for (const e of tg) {
    const shot = { k, t, x: t.x, y: t.y - 18, tg: e, tx: e.x, ty: e.y, v: s.proj || 500, life: 0, a: t.ang, rally };
    if (s.lob) { shot.lob = true; shot.sx = t.x; shot.sy = t.y - 18; shot.T = clamp(dist(t, e) / s.proj, 0.35, 0.9);
      const ahead = e.blk ? e : posAt(e.P, e.d + e.E.spd * (e.slowT > 0 ? e.slowF : 1) * shot.T * (G.freezeT > 0 ? 0.35 : 1)); shot.tx = ahead.x; shot.ty = ahead.y; }
    G.shots.push(shot);
  }
}
function land(s) {
  if (s.dmg != null) { // hero / soldier shots
    const e = s.tg; if (!e || e.dead) return;
    hurt(e, s.dmg, { dt: s.dtype, hero: s.hero });
    if (s.chain) { let cur = e, left = s.chain; const hit = new Set([e]); while (left-- > 0) { let best = null, bd = 90; for (const o of G.enemies) if (!o.dead && !hit.has(o) && o.seen && !o.under) { const d = dist(o, cur); if (d < bd) { bd = d; best = o; } } if (!best) break; G.fx.push({ k: "bolt", x: cur.x, y: cur.y, x2: best.x, y2: best.y, life: 0, max: 0.15, c: "#c9a6ff" }); hit.add(best); hurt(best, s.dmg * 0.7, { dt: s.dtype, hero: true }); cur = best; } }
    return;
  }
  const t = s.t, st = t.s, e = s.tg, dt = TOWERS[t.type].dt;
  const dmg = t.e.dmg * (s.rally || 1) * (s.dmgMul || 1);
  if (s.k === "boom" || (st.splash && s.k !== "frost")) {
    const R = st.splash || 40;
    G.fx.push({ k: "ring", x: s.tx, y: s.ty, r: R, life: 0, max: 0.4, c: theme() === "cozy" ? "#ff9a3c" : "#ff4fd8" });
    if (s.k === "boom") { SND.boom(); G.shake = Math.max(G.shake, 0.12); puff(s.tx, s.ty, 10, theme() === "cozy" ? "#ffb35c" : "#ff7ae6"); }
    for (const o of G.enemies) if (!o.dead && !o.under && (s.k === "sky" ? true : !o.fly) && Math.hypot(o.x - s.tx, o.y - s.ty) <= R + o.E.size * 0.25) {
      const m = (s.k === "sky" && !o.fly) ? (st.groundX || 0) : 1; if (!m) continue;
      hurt(o, dmg * m, { tower: t, pierce: st.pierce, shieldX: st.shieldX, dt });
      if (o.dead) continue;
      if (st.burn) { o.burnT = G.R.alch >= 3 ? 4.5 : 3; o.burnD = Math.max(o.burnD, st.burn); }
      if (st.knock && !o.E.boss) o.d = Math.max(0, o.d - st.knock);
      if (st.stun && Math.random() < st.stun[0] && !o.E.boss) o.stunT = Math.max(o.stunT, st.stun[1]);
    }
    if (st.cluster && !s.mini) for (let i = 0; i < 3; i++) { const a = i * 2.09 + Math.random(); const cx = s.tx + Math.cos(a) * 55, cy = s.ty + Math.sin(a) * 40; setTimeout(() => { if (!G || G.over) return; land({ ...s, tx: cx, ty: cy, mini: true, dmgMul: 0.5 }); }, 150 + i * 90); }
    return;
  }
  if (s.k === "frost") {
    const R = st.splash || 40;
    G.fx.push({ k: "ring", x: s.tx, y: s.ty, r: R, life: 0, max: 0.45, c: "#9fe8ff" });
    for (const o of G.enemies) if (!o.dead && !o.under && (!o.fly || st.air) && Math.hypot(o.x - s.tx, o.y - s.ty) <= R + o.E.size * 0.25) {
      hurt(o, dmg, { tower: t, dt }); if (o.dead) continue;
      const f = o.E.boss ? Math.min(1, st.slow.f + 0.25) : st.slow.f;
      if (o.slowT <= 0 || f <= o.slowF) o.slowF = f; o.slowT = Math.max(o.slowT, st.slow.t);
      if (st.brittle) o.brittle = Math.max(o.brittle, st.brittle);
      if (st.strip) o.armor = Math.max(0, (o.E.armor || 0) - st.strip);
      if (st.freeze && !o.E.boss && Math.random() < st.freeze[0]) o.stunT = Math.max(o.stunT, st.freeze[1]);
      if (o.burnT > 0) { o.burnT = 0; hurt(o, 30, { tower: t }); synergy(o, "Steam!", "#e8f4ff"); }
    }
    return;
  }
  if (!e || e.dead) return;
  let d = dmg;
  if (s.k === "sky" && !e.fly) d *= st.groundX || 0;
  if (st.crit && Math.random() < st.crit) { d *= 3; floatText(e.x, e.y - 34, "CRIT", "#ff8a3d"); }
  if (st.execute && !e.E.boss && e.hp - d < e.max * st.execute && e.sh <= 0) { hurt(e, e.hp + 999, { tower: t, pierce: 99 }); floatText(e.x, e.y - 34, "KO!", "#ff5a5a"); return; }
  hurt(e, d, { tower: t, pierce: st.pierce, shieldX: st.shieldX, dt });
  if (st.through) { let n = st.through; for (const o of G.enemies) { if (!n) break; if (o !== e && !o.dead && !o.under && o.seen && hits(t, o) && dist(o, e) < 90) { hurt(o, d * 0.7, { tower: t, pierce: st.pierce, dt }); G.fx.push({ k: "line", x: e.x, y: e.y, x2: o.x, y2: o.y, life: 0, max: 0.15, c: "#fff" }); n--; } } }
  puff(e.x, e.y, 3, s.k === "owl" ? "#ffffff" : (theme() === "cozy" ? "#c58b4a" : "#22e4ff"));
}
function chain(t, first, rally) {
  const st = t.s, hit = new Set(); let cur = first, from = { x: t.x, y: t.y - 26 }, d = t.e.dmg * (rally || 1);
  for (let j = 0; j <= st.chain && cur; j++) {
    G.fx.push({ k: "bolt", x: from.x, y: from.y, x2: cur.x, y2: cur.y, life: 0, max: 0.18, c: theme() === "cozy" ? "#ffe066" : "#ff4fd8" });
    hit.add(cur); hurt(cur, d, { tower: t, shieldX: st.shieldX, dt: "magic" });
    if (!cur.dead) { if (st.slow) { cur.slowF = Math.min(cur.slowF, st.slow.f); cur.slowT = Math.max(cur.slowT, st.slow.t); } if (st.stun && !cur.E.boss) cur.stunT = Math.max(cur.stunT, st.stun[1]); }
    from = cur; d *= 0.9;
    let best = null, bd = 100;
    for (const o of G.enemies) if (!o.dead && !o.under && o.seen && !hit.has(o) && hits(t, o)) { const dd = dist(o, cur); if (dd < bd) { bd = dd; best = o; } }
    cur = best;
  }
}

// ---------- powers ----------
function ability(id, x, y) {
  if (!G || G.over || G.cds[id] > 0) { SND.no(); return false; }
  const A = ABILITIES.find(a => a.id === id);
  if (A.aim && x == null) { G.aiming = G.aiming === id ? null : id; G.placing = null; G.selHero = false; buildBar(); return true; }
  if (id === "meteor") {
    const dmg = 140 + G.wave * 12;
    G.fx.push({ k: "meteor", x, y, life: 0, max: 0.9, r: 95 });
    setTimeout(() => { if (!G) return; for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) <= 95 + e.E.size * 0.3) { const u = e.under; e.under = false; hurt(e, dmg, { pierce: 6, dt: "fire" }); e.under = u && !e.dead; } G.shake = 0.5; puff(x, y, 30, theme() === "cozy" ? "#ff9a3c" : "#ff4fd8"); }, 420);
    SND.meteor();
  } else if (id === "freeze") { G.freezeT = 4; SND.bell(); G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: W, life: 0, max: 0.7, c: "#bff3ff" }); }
  else if (id === "rush") { G.gold += 70; floatText(W / 2, H / 2, "+70 gold", "#ffd34d"); SND.coin(); }
  G.cds[id] = A.cd * G.cdMul; G.aiming = null; G.stats.powers++;
  META.save.totals.powers = (META.save.totals.powers || 0) + 1; if (META.save.totals.powers >= 50) META.ach("powers");
  buildBar(); updateHud(); return true;
}

// ---------- effects ----------
function puff(x, y, n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 30 + Math.random() * 90; G.fx.push({ k: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 2 + Math.random() * 4, life: 0, max: 0.4 + Math.random() * 0.4, c }); } }
function floatText(x, y, s, c) { G.fx.push({ k: "text", x, y, s, c, life: 0, max: 1.1 }); }

// ---------- drawing ----------
function makePathLayer() {
  const key = G.mi + theme() + G.hiddenOn; if (pathLayerKey === key) return; pathLayerKey = key;
  pathLayer = document.createElement("canvas"); pathLayer.width = W; pathLayer.height = H;
  const c = pathLayer.getContext("2d"), cozy = theme() === "cozy";
  const line = (P, w, col, blur, dash) => {
    c.save(); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = "round"; c.lineCap = "round";
    if (blur) { c.shadowColor = col; c.shadowBlur = blur; } if (dash) c.setLineDash(dash);
    c.beginPath(); P.pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.restore();
  };
  const roads = G.M.maze ? [] : G.paths.filter((P, i) => i !== G.M.river && (i !== G.M.hiddenPath || G.hiddenOn)), river = G.M.river != null ? G.paths[G.M.river] : null;
  if (river) { if (cozy) { line(river, 66, "#3f8fc0"); line(river, 56, "#5fb3e0"); line(river, 3, "#ffffffaa", 0, [10, 30]); } else { line(river, 66, "#ff4fd8", 18); line(river, 58, "#3a1060"); line(river, 46, "#6a20b0"); line(river, 3, "#ffb3f0", 8, [10, 30]); } }
  const night = G.M.night;
  for (const P of roads) {
    if (cozy) { line(P, 60, night ? "#3a3048cc" : "#8a6440cc"); line(P, 50, night ? "#6e6478" : "#d9b07a"); line(P, 40, night ? "#7d7488" : "#e7c592"); line(P, 4, night ? "#9a90a8" : "#f6dfb5", 0, [6, 22]); }
    else { line(P, 60, "#22e4ff", 18); line(P, 54, "#0a1430"); line(P, 46, "#101d44"); line(P, 3, "#ff4fd8", 10, [14, 18]); }
  }
  // bridges where roads cross the river
  if (river) for (const P of roads) for (const s of P.seg) if (s.a.x === s.b.x) { const y = river.pts[0].y; if ((s.a.y - y) * (s.b.y - y) < 0) { c.fillStyle = cozy ? "#9c6a3a" : "#c9d6f0"; c.fillRect(s.a.x - 34, y - 36, 68, 72); c.strokeStyle = cozy ? "#6b4122" : "#22e4ff"; c.lineWidth = 4; c.strokeRect(s.a.x - 34, y - 36, 68, 72); c.fillStyle = cozy ? "#b07a48" : "#0b1230"; for (let k = -30; k < 34; k += 12) c.fillRect(s.a.x - 30, y + k, 60, 6); } }
  for (const P of G.paths) { if (G.paths.indexOf(P) === G.M.hiddenPath && !G.hiddenOn) continue; const a = P.pts[0], b = P.pts[1], ex = clamp(a.x, 26, W - 26), ey = clamp(a.y, 26, H - 26);
    c.font = "30px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(P === river ? "⛵" : (cozy ? "🕳️" : "🌀"), ex + Math.sign(b.x - a.x) * 4, ey + Math.sign(b.y - a.y) * 4); }
  c.font = "46px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; for (const k of G.keepPts) c.fillText(G.M.castle ? "🏰" : cozy ? "🏮" : "🛰️", k.x, k.y);
}
function draw() {
  if (!G) return;
  const cozy = theme() === "cozy";
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake * 18, (Math.random() - 0.5) * G.shake * 18);
  ctx.drawImage(ART.ground(G.mi), 0, 0);
  makePathLayer(); ctx.drawImage(pathLayer, 0, 0);
  const dotted = (P, col, w, dash) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || [10, 12]); ctx.lineDashOffset = -G.t * 30 - performance.now() / 60; ctx.lineJoin = ctx.lineCap = "round"; ctx.beginPath(); P.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); ctx.restore(); };
  if (G.M.maze) for (const P of G.paths) { dotted(P, cozy ? "#8a6440aa" : "#22e4ff88", 26, [2, 0]); dotted(P, cozy ? "#f6dfb5" : "#ff4fd8", 4); }
  if (G.M.maze && G.placing && G.hover && TOWERS[G.placing]) { const [tx, ty] = G.hover; const k = tx + "," + ty; if (G.ghostKey !== k) { G.ghostKey = k; G.ghost = canBuild(G.placing, tx, ty, true) ? routeIf(tx, ty) : null; } if (G.ghost) for (const wp of G.ghost) dotted(buildPath(wp), "#ffd34d", 4, [6, 8]); }
  if (G.planning) for (const P of G.paths) dotted(P, "#ffffffaa", 6, [4, 16]);
  for (const sh of G.shrines) drawShrine(sh);
  if (G.M.power) { ctx.save(); ctx.setLineDash([4, 6]); ctx.lineWidth = 2; for (const t of G.towers) if (t.gen && t.powered && POWERED.includes(t.type)) { ctx.strokeStyle = cozy ? "#f2c94caa" : "#22e4ffaa"; ctx.beginPath(); ctx.moveTo(t.gen.x, t.gen.y - 20); ctx.lineTo(t.x, t.y - 20); ctx.stroke(); } ctx.restore(); }
  if (G.placing === "trap" || G.placing === "bar") {
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffd34daa";
    for (const k of G.road) { const [x, y] = k.split(",").map(Number); if (G.M.river != null && y === G.paths[G.M.river].wp[0][1]) continue; ctx.strokeRect(x * TILE + 6, y * TILE + 6, TILE - 12, TILE - 12); }
    ctx.restore();
  } else if (G.placing) {
    ctx.save(); ctx.lineWidth = 2;
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (G.M.maze ? (!G.towers.some(t => t.tx === x && t.ty === y) && WALK(terr(x, y)) && !"ek".includes(terr(x, y)) && (!TOWERS[G.placing].ore || terr(x, y) === "o")) : canBuild(G.placing, x, y, true)) { ctx.strokeStyle = terr(x, y) === "w" ? "#7fe0ffaa" : "hS".includes(terr(x, y)) ? "#ffd34daa" : (cozy ? "#ffffff66" : "#22e4ff55"); ctx.strokeRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8); }
    ctx.restore();
  }
  const ring = (x, y, r, ok, col) => { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = ok ? (col || (cozy ? "#fff6dc33" : "#22e4ff1f")) : "#ff3b3b26"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ok ? (cozy ? "#fff6dcaa" : "#22e4ffaa") : "#ff5a5aaa"; ctx.stroke(); ctx.restore(); };
  if (G.sel && G.sel.e.range) ring(G.sel.x, G.sel.y, G.sel.e.range, true);
  if (G.sel && G.sel.rally) { ctx.save(); ctx.strokeStyle = "#ffd34d"; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.sel.x, G.sel.y); ctx.lineTo(G.sel.rally.x, G.sel.rally.y); ctx.stroke(); ctx.restore(); }
  if (G.selHero && G.hero) ring(G.hero.x, G.hero.y, G.hero.s.range, true, "#ffd34d22");
  for (const tr of G.traps) { ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = cozy ? "#7a4c26" : "#22e4ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tr.x, tr.y, 12, 0, 6.283); ctx.stroke(); for (let a = 0; a < 6.28; a += 0.9) { ctx.beginPath(); ctx.moveTo(tr.x + Math.cos(a) * 12, tr.y + Math.sin(a) * 12); ctx.lineTo(tr.x + Math.cos(a) * 18, tr.y + Math.sin(a) * 18); ctx.stroke(); } ctx.restore(); }
  const items = [];
  for (const t of G.towers) items.push({ y: t.y, f: () => drawTower(t) });
  for (const e of G.enemies) items.push({ y: e.y + (e.fly ? 60 : 0), f: () => drawEnemy(e) });
  for (const u of G.units) if (!u.dead) items.push({ y: u.y, f: () => u.kind === "barricade" ? drawBarricade(u) : u.kind === "caravan" ? drawCaravan(u) : drawSoldier(u) });
  if (G.hero && !G.hero.dead) items.push({ y: G.hero.y, f: () => drawHero(G.hero) });
  items.sort((a, b) => a.y - b.y); items.forEach(i => i.f());
  if (G.placing && G.hover && TOWERS[G.placing]) {
    const [tx, ty] = G.hover, ok = (G.M.maze ? !!G.ghost : canBuild(G.placing, tx, ty, true)) && G.gold >= towerCost(G.placing), x = tx * TILE + TILE / 2, y = ty * TILE + TILE / 2;
    if (G.M.maze && !ok) { ctx.save(); ctx.strokeStyle = "#ff5a5a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 16, y - 16); ctx.lineTo(x + 16, y + 16); ctx.moveTo(x + 16, y - 16); ctx.lineTo(x - 16, y + 16); ctx.stroke(); ctx.restore(); }
    const b = TOWERS[G.placing].base; if (b.range) ring(x, y, b.range * ("hS".includes(terr(tx, ty)) ? 1.2 : 1), ok);
    ctx.globalAlpha = 0.65; drawTowerSprite(G.placing, x, y, 1); ctx.globalAlpha = 1;
  }
  STRAT.draw(ctx);
  for (const s of G.shots) drawShot(s);
  for (const f of G.fx) drawFx(f);
  if (G.M.night) drawNight();
  if (G.explored) drawFog();
  drawWeather();
  if (G.aiming && G.hover) { const [x, y] = G.hoverPx; ctx.save(); ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.strokeStyle = "#ff8a3d"; ctx.beginPath(); ctx.arc(x, y, G.aiming === "mark" ? 30 : 95, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (G.freezeT > 0) { ctx.fillStyle = "rgba(160,230,255," + Math.min(0.18, G.freezeT * 0.06) + ")"; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
const fogC = { c: null };
function drawFog() {
  if (G.fogDirty || !fogC.c) {
    G.fogDirty = false; if (!fogC.c) { fogC.c = document.createElement("canvas"); fogC.c.width = W; fogC.c.height = H; }
    const c = fogC.c.getContext("2d"), cozy = theme() === "cozy"; c.clearRect(0, 0, W, H);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!G.explored[y * COLS + x]) {
      const g = c.createRadialGradient(x * TILE + 32, y * TILE + 32, 10, x * TILE + 32, y * TILE + 32, 60);
      g.addColorStop(0, cozy ? "rgba(225,228,236,0.97)" : "rgba(40,30,80,0.97)"); g.addColorStop(1, cozy ? "rgba(225,228,236,0)" : "rgba(40,30,80,0)");
      c.fillStyle = g; c.fillRect(x * TILE - 28, y * TILE - 28, TILE + 56, TILE + 56);
      c.fillStyle = cozy ? "rgba(225,228,236,0.85)" : "rgba(40,30,80,0.85)"; c.fillRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8);
    }
  }
  ctx.drawImage(fogC.c, 0, 0);
}
function drawWeather() {
  const w = G.weather; if (w === "clear") return;
  ctx.save();
  if (w === "rain") { ctx.strokeStyle = "rgba(160,190,255,0.35)"; ctx.lineWidth = 1.5; const t = performance.now() / 6; for (let i = 0; i < 80; i++) { const x = (i * 97 + t) % W, y = (i * 53 + t * 2.2) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke(); } }
  else if (w === "snap") { ctx.fillStyle = "rgba(255,255,255,0.7)"; const t = performance.now() / 30; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc((i * 131 + Math.sin(t / 20 + i) * 20) % W, (i * 71 + t) % H, 2, 0, 6.283); ctx.fill(); } ctx.fillStyle = "rgba(190,230,255,0.08)"; ctx.fillRect(0, 0, W, H); }
  else if (w === "wind") { ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 2; const t = performance.now() / 3; for (let i = 0; i < 18; i++) { const x = (i * 211 + t) % (W + 200) - 100, y = (i * 67) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 8, x + 90, y); ctx.stroke(); } }
  else if (w === "fog") { ctx.fillStyle = "rgba(220,225,235,0.22)"; ctx.fillRect(0, 0, W, H); }
  else if (w === "heat") { ctx.fillStyle = "rgba(255,150,60,0.08)"; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function drawNight() {
  if (!night.c) { night.c = document.createElement("canvas"); night.c.width = W; night.c.height = H; }
  const c = night.c.getContext("2d");
  c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H);
  c.fillStyle = theme() === "cozy" ? "rgba(10,14,40,0.62)" : "rgba(2,3,12,0.7)"; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "destination-out";
  const hole = (x, y, r) => { const g = c.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); };
  for (const t of G.towers) hole(t.x, t.y, t.type === "beacon" ? t.e.range * 1.1 : 70);
  if (G.hero && !G.hero.dead) hole(G.hero.x, G.hero.y, 100);
  for (const s of G.shots) hole(s.x, s.y, 26);
  for (const f of G.fx) if (f.k === "ring" || f.k === "meteor") hole(f.x, f.y, 80);
  const k = keepPoint(); hole(k.x, k.y, 90);
  ctx.drawImage(night.c, 0, 0);
  // the moon
  ctx.save(); ctx.globalAlpha = 0.9; ctx.font = "40px system-ui"; ctx.fillText(theme() === "cozy" ? "🌙" : "🪐", W - 70, 50); ctx.restore();
}
function drawTowerSprite(type, x, y, sc) {
  const im = ART.tower(type), k = 0.74 * sc;
  ctx.drawImage(im, x - 64 * k, y + 24 - 132 * k, 128 * k, 150 * k);
}
function drawTower(t) {
  const sc = 1 + (t.pop > 0 ? Math.sin(t.pop / 0.35 * Math.PI) * 0.15 : 0);
  if (t.s.support) { const pulse = (G.t * 0.8) % 1; ctx.save(); ctx.strokeStyle = theme() === "cozy" ? "#ffcf6b" : "#22e4ff"; ctx.globalAlpha = (1 - pulse) * 0.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y, t.e.range * pulse, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (t.stunT > 0) ctx.globalAlpha = 0.6;
  drawTowerSprite(t.type, t.x, t.y, sc); ctx.globalAlpha = 1;
  if (t.stunT > 0) { ctx.font = "18px system-ui"; ctx.textAlign = "center"; ctx.fillText("💫", t.x, t.y - 44); }
  if (!t.powered) { ctx.font = "18px system-ui"; ctx.textAlign = "center"; ctx.globalAlpha = 0.6 + Math.sin(performance.now() / 200) * 0.4; ctx.fillText("🔌", t.x, t.y - 44); ctx.globalAlpha = 1; }
  if (t.type === "generator") bars(t.x, t.y + 34, 40, t.ghp / t.s.ghp, "#f2c94c");
  if (t.legend != null) { ctx.save(); ctx.strokeStyle = "#ffd34d"; ctx.shadowColor = "#ffd34d"; ctx.shadowBlur = 14; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(t.x, t.y + 22, 30, 11, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
  ctx.font = "13px system-ui"; ctx.textAlign = "center";
  if (t.buffD || t.buffS || t.buffR) ctx.fillText("✨", t.x + 24, t.y - 30);
  if (t.supplied) ctx.fillText("📦", t.x - 24, t.y - 30);
  if (t.rank) ctx.fillText("🎖️".repeat(1) + t.rank, t.x, t.y - 50);
  if (t.perkReady) { ctx.save(); ctx.globalAlpha = 0.6 + Math.sin(performance.now() / 150) * 0.4; ctx.font = "18px system-ui"; ctx.fillText("⭐", t.x + 22, t.y - 50); ctx.restore(); }
  for (let i = 0; i < t.level; i++) { ctx.fillStyle = ["#7fd36b", "#4fb3ff", "#ffb02e"][t.branch] || "#fff"; ctx.strokeStyle = "#0008"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(t.x - 12 + i * 12, t.y + 28, 4.5, 0, 6.283); ctx.fill(); ctx.stroke(); }
  if (G.sel === t) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.ellipse(t.x, t.y + 22, 32, 12, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
}
function bars(x, y, w, f, col) { ctx.fillStyle = "#0009"; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = col || (f > 0.5 ? "#6ee06e" : f > 0.25 ? "#ffcc33" : "#ff4d4d"); ctx.fillRect(x - w / 2, y, w * Math.max(0, f), 4); }
function drawShrine(sh) {
  const cozy = theme() === "cozy", col = { war: "#ff6b5a", gold: "#ffd34d", wind: "#7fe0ff" }[sh.kind];
  ctx.save(); ctx.fillStyle = cozy ? "#d8ccb4" : "#2a3a6e"; ctx.beginPath(); ctx.ellipse(sh.x, sh.y + 16, 26, 10, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = cozy ? "#b8a888" : "#c9d6f0"; ctx.fillRect(sh.x - 8, sh.y - 30, 16, 46);
  ctx.shadowColor = col; ctx.shadowBlur = sh.owned ? 24 : 6; ctx.fillStyle = sh.owned ? col : "#888"; ctx.beginPath(); ctx.arc(sh.x, sh.y - 36, 10, 0, 6.283); ctx.fill(); ctx.restore();
  ctx.font = "16px system-ui"; ctx.textAlign = "center"; ctx.fillText({ war: "⚔️", gold: "🪙", wind: "🌀" }[sh.kind], sh.x, sh.y - 52);
  if (!sh.owned && sh.prog > 0) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(sh.x, sh.y - 6, 34, -1.57, -1.57 + sh.prog * 6.283); ctx.stroke(); ctx.restore(); }
}
function drawBarricade(u) {
  const cozy = theme() === "cozy"; ctx.save();
  ctx.fillStyle = cozy ? "#8c5a2e" : "#c9d2e8"; ctx.strokeStyle = cozy ? "#5a3a1c" : "#1d2a5e"; ctx.lineWidth = 3;
  for (const dx of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(u.x + dx - 6, u.y + 12); ctx.lineTo(u.x + dx, u.y - 22); ctx.lineTo(u.x + dx + 6, u.y + 12); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillRect(u.x - 26, u.y - 6, 52, 8); ctx.strokeRect(u.x - 26, u.y - 6, 52, 8); ctx.restore();
  bars(u.x, u.y - 34, 40, u.hp / u.max, "#c58b4a");
}
function drawCaravan(u) {
  const cozy = theme() === "cozy"; ctx.save(); ctx.translate(u.x, u.y); if (u.face < 0) ctx.scale(-1, 1);
  ctx.fillStyle = "#0003"; ctx.beginPath(); ctx.ellipse(0, 14, 34, 8, 0, 0, 6.283); ctx.fill();
  if (cozy) { ctx.fillStyle = "#c98a4e"; ctx.fillRect(-30, -20, 50, 28); ctx.fillStyle = "#f4ecd8"; ctx.beginPath(); ctx.arc(-5, -20, 26, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#6b4122"; for (const x of [-20, 12]) { ctx.beginPath(); ctx.arc(x, 10, 9, 0, 6.283); ctx.fill(); } ctx.fillStyle = "#a07850"; ctx.beginPath(); ctx.ellipse(32, -6, 12, 10, 0, 0, 6.283); ctx.fill(); }
  else { ctx.fillStyle = "#d5ddf0"; ctx.fillRect(-34, -22, 64, 26); ctx.fillStyle = "#1d2a5e"; ctx.fillRect(14, -18, 14, 12); ctx.shadowColor = "#22e4ff"; ctx.shadowBlur = 14; ctx.fillStyle = "#22e4ff"; ctx.fillRect(-34, 6, 64, 5); }
  ctx.restore(); bars(u.x, u.y - 52, 56, u.hp / u.max, "#7fd36b");
}
function drawSoldier(u) {
  const im = ART.soldier(), k = 0.42;
  ctx.save(); ctx.translate(u.x, u.y); if (u.face < 0) ctx.scale(-1, 1); ctx.drawImage(im, -64 * k, -112 * k, 128 * k, 128 * k);
  if (u.hit > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = u.hit * 4; ctx.fillStyle = "#f88"; ctx.beginPath(); ctx.arc(0, -22, 14, 0, 6.283); ctx.fill(); }
  ctx.restore();
  if (u.hp < u.max) bars(u.x, u.y - 52, 26, u.hp / u.max);
}
function drawHero(h) {
  const im = heroPic(h.id), s = 62;
  ctx.save(); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 4, 20, 7, 0, 0, 6.283); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(h.x, h.y); if (h.face < 0) ctx.scale(-1, 1);
  const bob = h.moving ? Math.abs(Math.sin(G.t * 10)) * -4 : 0;
  if (im) { const r = im.naturalHeight / im.naturalWidth; ctx.drawImage(im, -s / 2, 6 - s * r + bob, s, s * r); }
  else { ctx.fillStyle = "#ffd34d"; ctx.beginPath(); ctx.arc(0, -24, 20, 0, 6.283); ctx.fill(); }
  if (h.hit > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = h.hit * 3; ctx.fillStyle = "#f66"; ctx.beginPath(); ctx.arc(0, -28, 24, 0, 6.283); ctx.fill(); }
  ctx.restore();
  bars(h.x, h.y - 66, 40, h.hp / h.max, "#ffd34d");
  ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#000a"; ctx.strokeText("Lv " + h.level, h.x, h.y - 70); ctx.fillStyle = "#fff"; ctx.fillText("Lv " + h.level, h.x, h.y - 70);
  if (G.selHero) { ctx.save(); ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.ellipse(h.x, h.y + 4, 28, 10, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (h.moving) { ctx.save(); ctx.strokeStyle = "#ffd34daa"; ctx.setLineDash([5, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.home.x, h.home.y); ctx.stroke(); ctx.restore(); }
}
function drawEnemy(e) {
  const E = e.E, s = E.size, im = ART.enemy(E.img || e.type), cozy = theme() === "cozy";
  if (G.explored && !seen(e.x, e.y)) return;
  if (E.front && !e.enraged) { const p = posAt(e.P, e.d), a = Math.atan2(p.dy, p.dx); ctx.save(); ctx.strokeStyle = "#9fd6ff"; ctx.shadowColor = "#9fd6ff"; ctx.shadowBlur = 12; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(e.x, e.y - s * 0.2, s * 0.62, a - 1.2, a + 1.2); ctx.stroke(); ctx.restore(); }
  if (E.emp) { ctx.save(); ctx.globalAlpha = 0.15 + 0.1 * Math.sin(performance.now() / 150); ctx.strokeStyle = "#7fe0ff"; ctx.lineWidth = 3; ctx.setLineDash([5, 8]); ctx.beginPath(); ctx.arc(e.x, e.y, 150, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (e.under) { ctx.save(); ctx.fillStyle = cozy ? "#7a5a3a" : "#3a3f5a"; ctx.beginPath(); ctx.ellipse(e.x, e.y + 8, 22, 9, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = cozy ? "#9a7a5a" : "#5a6080"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(e.x - 14 + i * 9, e.y + 3 + Math.sin(e.wob + i) * 2, 4, 0, 6.283); ctx.fill(); } ctx.restore(); return; }
  const bob = e.fly ? Math.sin(e.wob * 0.6) * 5 - 26 : Math.abs(Math.sin(e.wob)) * -3;
  if (e.boat) { ctx.save(); ctx.fillStyle = cozy ? "#8c5a2e" : "#c9d6f0"; ctx.beginPath(); ctx.moveTo(e.x - 30, e.y + 2); ctx.lineTo(e.x + 30, e.y + 2); ctx.lineTo(e.x + 22, e.y + 16); ctx.lineTo(e.x - 22, e.y + 16); ctx.closePath(); ctx.fill(); ctx.restore(); }
  else { ctx.save(); ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(e.x, e.y + s * 0.32, s * 0.36, s * 0.12, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.translate(e.x, e.y + bob - (e.boat ? 8 : 0)); if (e.dir < 0) ctx.scale(-1, 1);
  if (E.stealth && !e.seen) ctx.globalAlpha = 0.22 + Math.sin(e.wob) * 0.06;
  { const k = s / 78; ctx.drawImage(im, -64 * k, s * 0.35 - 112 * k, 128 * k, 128 * k); }
  if (e.hit > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = e.hit * 4; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.38, 0, 6.283); ctx.fill(); }
  ctx.restore();
  if (E.stealth && !e.seen) return;
  const top = e.y + bob - s * 0.72;
  ctx.font = "13px system-ui"; ctx.textAlign = "center";
  if (e.slowT > 0 || G.freezeT > 0) ctx.fillText("❄️", e.x - s * 0.4, top + 4);
  if (e.stunT > 0) ctx.fillText("💫", e.x + s * 0.4, top + 4);
  if (e.burnT > 0) ctx.fillText("🔥", e.x, top - 6);
  if (e.meltT > 0) ctx.fillText("🫠", e.x + s * 0.45, top - 8);
  if (e.hp < e.max || e.sh > 0 || E.boss) {
    const bw = E.boss ? 80 : 36; bars(e.x, top, bw, e.hp / e.max);
    if (e.shMax) { ctx.fillStyle = "#5fc8ff"; ctx.fillRect(e.x - bw / 2, top - 5, bw * Math.max(0, e.sh / e.shMax), 3); }
  }
  if (E.cmd) { const col = { speed: "#ffd34d", shield: "#5fc8ff", armor: "#c0c0c0" }[E.cmd]; ctx.save(); ctx.globalAlpha = 0.25 + Math.sin(e.wob * 0.5) * 0.08; ctx.strokeStyle = col; ctx.setLineDash([6, 6]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 110, 0, 6.283); ctx.stroke(); ctx.restore(); ctx.font = "16px system-ui"; ctx.fillText("👑", e.x, top - 14); }
  if (e.aSpd > 1) ctx.fillText("💨", e.x - s * 0.45, top - 8);
  if (e.aArm) ctx.fillText("🛡️", e.x + s * 0.45, top + 4);
  if (E.heal) { ctx.save(); ctx.globalAlpha = 0.18 + Math.sin(e.wob * 0.5) * 0.06; ctx.strokeStyle = "#5cff8a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 95, 0, 6.283); ctx.stroke(); ctx.restore(); }
  if (e.sh > 0) { ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = "#5fc8ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y + bob - s * 0.1, s * 0.5, 0, 6.283); ctx.stroke(); ctx.restore(); }
}
function drawShot(s) {
  const cozy = theme() === "cozy";
  let x = s.x, y = s.y;
  if (s.lob) { const p = Math.min(1, s.life / s.T); x = s.sx + (s.tx - s.sx) * p; y = s.sy + (s.ty - s.sy) * p - Math.sin(p * Math.PI) * 90; }
  ctx.save();
  if (s.dmg != null) { const col = s.dtype === "magic" ? (cozy ? "#7fb3ff" : "#ff4fd8") : (cozy ? "#6b4122" : "#22e4ff"); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = s.dtype === "magic" ? 12 : 0; ctx.beginPath(); ctx.arc(x, y, s.dtype === "magic" ? 6 : 3.5, 0, 6.283); ctx.fill(); }
  else if (s.k === "boom") { ctx.fillStyle = cozy ? "#ff8c1a" : "#ff4fd8"; if (!cozy) { ctx.shadowColor = "#ff4fd8"; ctx.shadowBlur = 14; } ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill(); if (cozy) { ctx.fillStyle = "#3a7d2a"; ctx.fillRect(x - 1.5, y - 12, 3, 5); } }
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

// ---------- HUD ----------
function updateHud() {
  if (!G) return;
  $("lives").textContent = G.keeps ? G.keeps.map(k => Math.max(0, k.lives)).join(" · ") : G.lives; $("gold").textContent = Math.floor(G.gold);
  $("loanBtn").textContent = G.loan ? "🏦 owe " + G.loan.per + "×" + G.loan.left : "🏦 Loan";
  $("advBtn").classList.toggle("on", !!META.save.settings.advisor);
  for (const b of document.querySelectorAll("#bar .chg")) { const k = b.dataset.c; b.querySelector(".c").textContent = "×" + G.charges[k]; b.classList.toggle("poor", !G.charges[k]); }
  $("waveN").textContent = G.wave + "/" + (G.endless ? "∞" : G.waves.length) + (G.weather !== "clear" ? " " + WEATHER[G.weather].icon : "");
  if (G.pieces) for (const b of document.querySelectorAll("#bar .tw")) { const c = b.querySelector(".c"); if (c) c.textContent = "×" + (G.pieces[b.dataset.t] || 0); b.classList.toggle("poor", !(G.pieces[b.dataset.t] > 0)); }
  if (G.vs) MODES.vsHud(G);
  $("mapName").textContent = nameOf(G.M) + (G.endless ? " · Endless" : "") + (G.opts.challenge !== "none" ? " · " + CHALLENGES[G.opts.challenge].name : "");
  const nb = $("nextBtn");
  if (G.wave >= totalWaves()) { nb.disabled = true; nb.textContent = "Last wave!"; }
  else if (G.wave === 0) { nb.disabled = false; nb.textContent = "▶ Start"; }
  else if (G.planning) { nb.disabled = false; nb.textContent = "▶ Start wave +" + Math.round(G.countdown * 1.5) + "🪙"; }
  else if (G.countdown > 0) { nb.disabled = false; nb.textContent = "Next wave ▶ +" + Math.round(G.countdown * 1.5) + "🪙"; }
  else { nb.disabled = true; nb.textContent = "Wave coming…"; }
  $("speedBtn").textContent = G.speed + "×"; $("pauseBtn").textContent = G.paused ? "▶" : "⏸";
  for (const b of document.querySelectorAll("#bar .tw")) b.classList.toggle("poor", G.gold < towerCost(b.dataset.t));
  if (G.selObj) showObjectives();
  $("cpPill").style.display = G.PZ ? "none" : ""; $("cpN").textContent = G.cp + "/" + G.cpMax; $("keepBtn").style.display = G.PZ ? "none" : "";
  for (const b of document.querySelectorAll("#bar .ab[data-o]")) b.classList.toggle("poor", G.cp < 1);
  $("loanBtn").style.display = G.PZ ? "none" : ""; $("objBtn").style.display = G.PZ || G.vs ? "none" : "";
  for (const b of document.querySelectorAll("#bar .ab[data-a]")) { const cd = G.cds[b.dataset.a], A = ABILITIES.find(a => a.id === b.dataset.a); b.classList.toggle("cool", cd > 0); b.style.setProperty("--p", cd > 0 ? (cd / (A.cd * G.cdMul)) * 100 + "%" : "0%"); b.querySelector("i").textContent = cd > 0 ? Math.ceil(cd) : ""; }
  const hb = $("heroBtn"); if (hb && G.hero) { const h = G.hero; hb.querySelector(".hp").style.width = (h.dead ? 0 : h.hp / h.max * 100) + "%"; hb.querySelector("i").textContent = h.dead ? Math.ceil(h.respawnT) : ""; hb.querySelector(".lv").textContent = "Lv " + h.level; hb.classList.toggle("on", G.selHero); }
  if (G.sel) { const u = document.querySelectorAll("#info .up"); u.forEach(b => b.classList.toggle("poor", G.gold < +b.dataset.cost)); }
}
function buildBar() {
  const bar = $("bar"); bar.innerHTML = "";
  (G.pieces ? Object.keys(G.pieces) : G.loadout.concat(G.M.maze ? ["wall"] : [])).forEach((k, i) => {
    const D = TOWERS[k], b = document.createElement("button"); b.className = "tw" + (G.placing === k ? " on" : ""); b.dataset.t = k;
    b.title = nameOf(D) + " — " + D.role + (D.dt ? " (" + DTYPES[D.dt].name + ")" : "") + " (key " + ((i + 1) % 10) + ")";
    b.innerHTML = `<img src="${ART.icon("t", k)}" alt=""><span class="nm">${nameOf(D)}</span><span class="c">${D.dt ? DTYPES[D.dt].icon : "⭐"}🪙${towerCost(k)}</span>`;
    b.onclick = () => { G.placing = G.placing === k ? null : k; G.aiming = null; G.sel = null; G.selHero = false; showInfo(); buildBar(); };
    bar.appendChild(b);
  });
  for (const [k, ic, nm] of G.PZ ? [] : [["trap", "🪤", "Trap"], ["bar", "🚧", "Barricade"]]) {
    const b = document.createElement("button"); b.className = "ab chg" + (G.placing === k ? " on" : ""); b.dataset.c = k;
    b.title = k === "trap" ? "Spike trap: put it on the road; hits the first walker for 90 and slows it. +1 every wave." : "Barricade: put it on the road; holds up to 4 walkers until they break it. +1 every 2 waves.";
    b.innerHTML = `<span class="ic">${ic}</span><span class="nm">${nm}</span><span class="c">×${G.charges[k]}</span>`;
    b.onclick = () => { if (!G.charges[k]) { toast("None left — you get more as waves pass"); SND.no(); return; } G.placing = G.placing === k ? null : k; G.aiming = null; G.sel = null; G.selHero = false; showInfo(); buildBar(); };
    bar.appendChild(b);
  }
  const sp = document.createElement("div"); sp.className = "gap"; bar.appendChild(sp);
  if (G.hero) {
    const h = G.hero, b = document.createElement("button"); b.id = "heroBtn"; b.className = "ab hero" + (G.selHero ? " on" : "");
    b.title = nameOf(HEROES[h.id]) + " — tap, then tap the map to move (key H)";
    b.innerHTML = `<img src="art/hero_${h.id}_${theme()}.png" alt=""><span class="nm lv">Lv 1</span><span class="hpbar"><span class="hp"></span></span><i></i>`;
    b.onclick = () => selectHero(); bar.appendChild(b);
  }
  if (!G.PZ) ABILITIES.forEach((A, i) => {
    const b = document.createElement("button"); b.className = "ab" + (G.aiming === A.id ? " on" : ""); b.dataset.a = A.id;
    b.title = nameOf(A) + " — " + A.say + " (key " + "QWE"[i] + ")";
    b.innerHTML = `<span class="ic">${A.icon}</span><span class="nm">${nameOf(A)}</span><i></i>`;
    b.onclick = () => ability(A.id); bar.appendChild(b);
  });
  if (!G.PZ) { const O = ORDERS.mark, b = document.createElement("button"); b.className = "ab" + (G.aiming === "mark" ? " on" : ""); b.dataset.o = "mark"; b.title = O.name + " — " + O.say + " (1 🎖️, key M)"; b.innerHTML = `<span class="ic">${O.icon}</span><span class="nm">${O.name}</span>`; b.onclick = () => { if (G.cp < 1 && G.aiming !== "mark") { toast("Not enough 🎖️ command points — you get 1 each wave"); SND.no(); return; } G.aiming = G.aiming === "mark" ? null : "mark"; G.placing = null; G.selHero = false; buildBar(); if (G.aiming) toast("Tap an enemy to mark it"); }; bar.appendChild(b); }
  updateHud();
}
function selectHero() { G.selHero = !G.selHero; G.sel = null; G.placing = null; G.aiming = null; showInfo(); buildBar(); if (G.selHero) toast("Tap the map to send your hero there"); }
const AIMS = ["first", "last", "strong", "close", "armored", "flying", "commander", "shielded", "boss"], MODE_SAY = { first: "First", last: "Last", strong: "Strongest", close: "Closest", armored: "Armoured first", flying: "Flyers first", commander: "Commanders & healers first", shielded: "Shielded first", boss: "Bosses first" };
const PERKS = { power: ["💪 Power", "+15% damage"], reach: ["🔭 Reach", "+12% range"], haste: ["⚡ Haste", "13% faster"], eye: ["👁️ Keen Eye", "Reveals hidden enemies in range"], tough: ["🛡️ Tough", "Soldiers +30% health"] };
function showInfo() {
  const box = $("info");
  if (G && G.selHero && G.hero) return showHeroInfo();
  const t = G && G.sel;
  if (!t) { box.classList.remove("on"); return; }
  const D = TOWERS[t.type], s = t.s;
  const st = [];
  if (D.dt) st.push(DTYPES[D.dt].icon + " " + DTYPES[D.dt].name);
  if (s.dmg) st.push("Damage " + Math.round(t.e.dmg)); if (s.rate && !s.support && !s.eco && !s.barracks) st.push((1 / t.e.rate).toFixed(1) + " shots/s");
  if (s.range && !s.eco) st.push("Range " + Math.round(t.e.range)); if (s.splash) st.push("Splash " + Math.round(s.splash));
  if (s.multi > 1) st.push(s.multi + " at once"); if (s.chain) st.push(s.chain + " jumps"); if (s.slow) st.push("Slows to " + Math.round(s.slow.f * 100) + "%");
  if (s.barracks) st.push(s.soldiers + " soldiers · " + Math.round(s.shp) + " health · " + Math.round(s.sdmg) + " damage");
  if (s.detect) st.push("👁️ reveals hidden");
  if (s.support) st.push("+" + Math.round(s.buffD * 100) + "% dmg" + (s.buffS ? ", +" + Math.round(s.buffS * 100) + "% speed" : "") + (s.buffR ? ", +" + Math.round(s.buffR * 100) + "% range" : ""));
  if (s.eco) st.push("+" + s.income + " gold a wave" + (s.interest ? ", " + Math.round(s.interest * 100) + "% interest" : "") + (s.trickle ? ", +" + s.trickle + " every 6 s" : ""));
  st.push(s.barracks ? "Blocks walkers" : s.air && s.ground ? "Hits walkers + flyers" : s.air ? "Flyers only" : s.ground ? "Walkers only" : "");
  if ("hS".includes(terr(t.tx, t.ty))) st.push("⛰️ high ground +20% range");
  if (G.M.night && !t.lit && !s.barracks) st.push("🌙 in the dark −15% range");
  if (t.syn) st.push("💎 " + t.syn);
  if (!t.powered) st.push("🔌 no power — build a Generator within reach");
  if (t.type === "generator") st.push("❤️ " + Math.round(t.ghp) + "/" + Math.round(s.ghp) + " · powers " + s.cap + " · reach " + Math.round(s.range));
  if (s.scout) st.push("👁️ clears fog " + Math.round(s.range) + (s.detect ? " · reveals hidden" : ""));
  if (t.legend != null) st.push("🌟 " + LEGENDS[t.type][t.legend].name + ": " + LEGENDS[t.type][t.legend].say);
  if (t.supplied) st.push("📦 supplied: 12% faster");
  st.push(STRAT.stanceLine(t));
  if (t.adj) st.push("🤝 mixed neighbours +" + Math.round(t.adj * 100) + "% damage");
  if (t.rank) st.push("🎖️ rank " + t.rank + (t.perks.length ? ": " + t.perks.map(p => PERKS[p][0]).join(", ") : ""));
  if (s.bank) st.push("+" + Math.round(s.irate * 100) + "% interest, limit +" + s.icap + (s.div ? ", +" + s.div + " a wave" : ""));
  let html = `<div class="hd"><img src="${ART.icon("t", t.type)}" alt=""><div><b>${nameOf(D)}</b><small>${D.role}</small></div><button class="x" onclick="deselect()">×</button></div>
  <div class="st">${st.filter(Boolean).map(x => "<span>" + x + "</span>").join("")}${t.kills ? "<span>⚔️ " + t.kills + " knocked out</span>" : ""}${t.buffD || t.buffS || t.buffR ? "<span>✨ boosted</span>" : ""}</div>`;
  if (t.perkReady) { const opts = s.barracks ? ["power", "haste", "tough"] : ["power", "reach", "haste"].concat(t.rank >= 3 && !s.detect ? ["eye"] : []); html += `<div class="perks"><b>⭐ Rank ${t.rank}! Pick a perk:</b>${opts.map(k => `<button onclick="pickPerk('${k}')">${PERKS[k][0]}<small>${PERKS[k][1]}</small></button>`).join("")}</div>`; }
  if (!s.support && !s.eco && !s.barracks && !s.pulse && !s.wall) html += `<label class="mode">🎯 Aim: <select onchange="setMode(this.value)">${AIMS.map(m => `<option value="${m}"${t.mode === m ? " selected" : ""}>${MODE_SAY[m]}</option>`).join("")}</select></label>`;
  html += STRAT.towerHtml(t);
  html += `<div class="ups">`;
  D.branches.forEach((B, bi) => {
    const locked = t.branch >= 0 && t.branch !== bi, lv = t.branch === bi ? t.level : 0, L = B.levels[lv], noup = G.opts.challenge === "noup";
    html += `<div class="br b${bi}${locked || noup ? " locked" : ""}"><div class="bn">${B.name} <span>${"●".repeat(lv)}${"○".repeat(3 - lv)}</span></div><div class="bd">${noup ? "No Upgrades challenge" : locked ? "Locked — this tower took another path" : B.desc}</div>`;
    if (!locked && !noup && L) html += `<button class="up" data-cost="${L.cost}" onclick="doUp(${bi})">${L.say} — 🪙${L.cost}</button>`;
    else if (!locked && !noup) html += `<div class="max">Fully upgraded ⭐</div>`;
    html += `</div>`;
  });
  html += `</div>`;
  if (t.level >= 3 && t.legend == null && LEGENDS[t.type] && !(G.PZ && !G.PZ.up)) { MODES.tip("legend"); html += `<div class="perks legend"><b>🌟 Legendary form — pick one (🪙${LEGEND_COST}):</b>${LEGENDS[t.type].map((L, i) => `<button onclick="doLegend(${i})">${L.name}<small>${L.say}</small></button>`).join("")}</div>`; }
  html += `<button class="sell" onclick="doSell()">Sell for 🪙${sellValue(t)} (${Math.round(sellRate(t) * 100)}%${TOWERS[t.type].wall ? "" : " — drops 10% a wave, min 50%"})</button>`;
  box.innerHTML = html; box.classList.add("on"); updateHud();
}
function showHeroInfo() {
  const h = G.hero, Hd = HEROES[h.id], s = h.s, box = $("info"), sk = META.heroSkills(h.id);
  const need = [0, 60, 170, 340, 600][h.level] || 0;
  box.innerHTML = `<div class="hd"><img src="art/hero_${h.id}_${theme()}.png" alt=""><div><b>${nameOf(Hd)} · Lv ${h.level}</b><small>${Hd.role}</small></div><button class="x" onclick="deselect()">×</button></div>
   <div class="st"><span>${DTYPES[Hd.dt].icon} ${DTYPES[Hd.dt].name}</span><span>❤️ ${Math.round(h.hp)}/${Math.round(h.max)}</span><span>Damage ${Math.round(s.dmg)}</span><span>Range ${Math.round(s.range)}</span><span>Holds ${s.block}</span>${h.level < 5 ? `<span>XP ${h.xp}/${need}</span>` : "<span>Max level</span>"}${s.detect ? "<span>👁️ reveals hidden</span>" : ""}</div>
   <p class="tip">${h.dead ? "Resting… back in " + Math.ceil(h.respawnT) + " s" : "Tap anywhere on the map to send your hero there."}</p>
   <div class="ups">${Hd.tree.map((b, i) => `<div class="br b${i}"><div class="bn">${b.name} <span>${"●".repeat(sk[i])}${"○".repeat(3 - sk[i])}</span></div><div class="bd">${sk[i] ? b.ranks[sk[i] - 1] : "Learn it on the map screen (🦸 Heroes)"}</div></div>`).join("")}</div>`;
  box.classList.add("on");
}
window.deselect = () => { if (G) { G.sel = null; G.selHero = false; showInfo(); buildBar(); } };
window.cycleMode = () => { const t = G.sel; t.mode = AIMS[(AIMS.indexOf(t.mode) + 1) % AIMS.length]; SND.coin(); showInfo(); };
window.setMode = m => { if (G.sel) { G.sel.mode = m; SND.coin(); } };
window.pickPerk = k => { const t = G.sel; if (!t || !t.perkReady) return; t.perks.push(k); t.perkReady--; const mode = t.mode; refreshTowers(); t.mode = mode; SND.up(); puff(t.x, t.y, 14, "#ffd34d"); showInfo(); };
window.doUp = b => upgrade(G.sel, b);
window.doSell = () => sell(G.sel);
window.doLegend = i => buyLegend(G.sel, i);
function preview() {
  const box = $("preview");
  if (!G || G.wave >= totalWaves()) { box.innerHTML = G && G.wave ? "<b>Final wave!</b>" : ""; return; }
  if (!scouted()) { box.innerHTML = `<b>Next: wave ${G.wave + 1}</b><small>❓ Hidden in the fog — build a Lookout or send your hero to see where they come from.</small>`; return; }
  const wv = wavePlan(G.wave), cnt = {};
  const nw = G.PZ ? "clear" : weatherFor(G.mi, G.wave + (G.opts.exp ? G.opts.exp.stage * 3 : 0));
  for (const g of wv.groups) cnt[g.t] = (cnt[g.t] || 0) + g.n;
  const warn = [];
  if (cnt.flyer || cnt.carrier) warn.push("✈️ flyers — need towers that hit the air");
  if (cnt.armor || cnt.ram) warn.push("🛡️ armour — magic or fire melts it");
  if (cnt.shield) warn.push("🔵 shields — lightning cracks them");
  if (cnt.healer) warn.push("💚 healers — knock them out first");
  if (cnt.stealth) warn.push("👻 hidden — a Beacon (or the Sage) reveals them");
  if (cnt.burrow) warn.push("🕳️ diggers hide underground — slow them");
  if (cnt.ram) warn.push("🪵 rams smash towers near the road");
  if (cnt.drummer || cnt.aegis || cnt.general) warn.push("👑 commanders buff others — aim at them first");
  if (cnt.boss) warn.push("👑 BOSS!");
  if (nw !== "clear") warn.unshift(WEATHER[nw].icon + " " + WEATHER[nw].name + ": " + WEATHER[nw].say);
  for (const k in cnt) if (ENEMIES[k].phases && k !== "boss") warn.push("👑 " + nameOf(ENEMIES[k]) + ": " + ENEMIES[k].phases);
  if (cnt.sapper) warn.push("💣 sappers blow up Generators they pass — guard them");
  warn.push(...STRAT.previewWarn());
  if (wv.adapt) warn.push("⚠️ They adapted: extra enemies that resist " + DTYPES[wv.adapt].icon + " (most of your damage is " + DTYPES[wv.adapt].name.toLowerCase() + ")");
  const sh = splitShare();
  const res = k => { const E = ENEMIES[k], a = []; (E.res || []).forEach(d => a.push("−" + DTYPES[d].icon)); (E.weak || []).forEach(d => a.push("+" + DTYPES[d].icon)); return a.length ? `<em>${a.join(" ")}</em>` : ""; };
  box.innerHTML = `<b>Next: wave ${G.wave + 1}</b><div class="ic">${Object.entries(cnt).map(([k, n]) => `<span title="${nameOf(ENEMIES[k])}${ENEMIES[k].res ? " — resists " + ENEMIES[k].res.map(d => DTYPES[d].name).join(", ") : ""}${ENEMIES[k].weak ? " — weak to " + ENEMIES[k].weak.map(d => DTYPES[d].name).join(", ") : ""}"><img src="${ART.icon("e", k)}" alt="">×${n}${res(k)}</span>`).join("")}</div>${warn.length ? "<small>" + warn.join("<br>") + "</small>" : ""}${sh ? `<small class="split">🔀 Road split: ${sh.map((x, i) => ["top", "bottom", "third"][i] + " " + Math.round(x * 100) + "%").join(" · ")} (they avoid strong towers)</small>` : ""}`;
}
// ---------- planning pause: the exact next wave, roads, and your traps ----------
function showPlan() {
  const box = $("plan"); if (!G || !G.planning || G.over) { box.classList.remove("on"); return; }
  const wv = wavePlan(G.wave); if (!wv) return;
  if (!scouted()) { box.innerHTML = `<div class="hd"><b>🧭 Plan wave ${G.wave + 1}</b><button class="x" onclick="hidePlan()">–</button></div><p>❓ The fog hides this wave. Build a 👁️ Lookout near the entrances or send your hero to scout.</p><button class="go" onclick="startWave()">▶ Start wave</button>`; box.classList.add("on"); return; }
  const nw = G.PZ ? "clear" : weatherFor(G.mi, G.wave + (G.opts.exp ? G.opts.exp.stage * 3 : 0));
  const roadName = p => G.M.maze ? "your maze" : G.paths.length > 1 ? ["A", "B", "C"][p % G.paths.length] : "the road";
  let rows = "", t = 0;
  for (const g of wv.groups.filter(g => g.t !== "boss").concat(wv.groups.filter(g => g.t === "boss"))) {
    const E = ENEMIES[g.t], hp = Math.round(E.hp * wv.hpMul * G.D.hp * G.threatMul * (E.boss ? 0.8 : 1)), tags = [];
    if (E.fly) tags.push("flies"); if (E.armor) tags.push("armour " + E.armor); if (E.shield) tags.push("shield"); if (E.stealth) tags.push("hidden"); if (E.cmd) tags.push(CMD_SAY[E.cmd]); if (E.heal) tags.push("heals"); if (E.burrow) tags.push("digs"); if (E.ram) tags.push("smashes towers");
    (E.res || []).forEach(d => tags.push("resists " + DTYPES[d].icon)); (E.weak || []).forEach(d => tags.push("weak to " + DTYPES[d].icon));
    rows += `<tr><td><img src="${ART.icon("e", g.t)}" alt=""></td><td><b>${g.n}× ${nameOf(E)}${g.rival ? " ⚔️" : ""}</b><small>${tags.join(" · ")}</small></td><td>❤️${hp}</td><td>${E.fly ? "✈️ straight" : roadName(g.p)}</td><td>${Math.round(t)}s</td></tr>`;
    t += g.n * (GAP[g.t] || 1) + 1.4;
  }
  box.innerHTML = `<div class="hd"><b>🧭 Plan wave ${G.wave + 1}</b><button class="x" onclick="hidePlan()">–</button></div>
    ${nw !== "clear" ? `<p class="warn">${WEATHER[nw].icon} ${WEATHER[nw].name}: ${WEATHER[nw].say}</p>` : ""}<table>${rows}</table>${wv.groups.filter(g => ENEMIES[g.t].phases && g.t !== "boss").map(g => `<p class="warn">👑 ${nameOf(ENEMIES[g.t])}: ${ENEMIES[g.t].phases}</p>`).join("")}${wv.adapt ? `<p class="warn">⚠️ They adapted to your ${DTYPES[wv.adapt].name.toLowerCase()} towers.</p>` : ""}
    ${STRAT.planHtml()}<p class="dim">Set each tower's aim, place 🪤 traps (${G.charges.trap}) and 🚧 barricades (${G.charges.bar}) on the road, then start.</p>
    <button class="go" onclick="startWave()">▶ Start wave${G.wave ? " +" + Math.round(G.countdown * 1.5) + "🪙" : ""}</button>`;
  box.classList.add("on");
}
window.hidePlan = () => $("plan").classList.remove("on");
// ---------- advisor: notices holes in your defence ----------
function covered(P, pred) { let n = 0, c = 0; for (let d = 0; d < P.len; d += 32) { n++; const p = posAt(P, d); if (G.towers.some(t => pred(t) && t.e && t.e.range && Math.hypot(p.x - t.x, p.y - t.y) <= t.e.range)) c++; } return n ? c / n : 0; }
function advise(force) {
  if (!G) return; G.adviceT = 6;
  const box = $("advisor");
  if (!META.save.settings.advisor || G.over) { box.classList.remove("on"); return; }
  const tips = [], i = G.wave - (G.planning || G.wave === 0 ? 0 : 1), wv = wavePlan(Math.max(0, Math.min(i, totalWaves() - 1))), n = wv ? i + 1 : 0, cnt = {};
  if (wv) for (const g of wv.groups) cnt[g.t] = (cnt[g.t] || 0) + g.n;
  const dmgT = t => t.e && t.e.dmg && !t.s.eco && !t.s.support;
  if ((cnt.flyer || cnt.carrier) && !G.towers.some(t => t.s.air && dmgT(t) && covered(G.air[0], q => q === t) > 0.15)) tips.push(`✈️ No anti-air covers the flight line for wave ${n} — build a Launcher or Slinger near it.`);
  const ds = dmgShare(), resisters = Object.keys(cnt).filter(k => (ENEMIES[k].res || []).includes(ds.top));
  if (ds.top && ds.share > 0.65 && resisters.length) tips.push(`🛡️ Wave ${n} has ${resisters.map(k => nameOf(ENEMIES[k])).join(", ")}, which resist ${DTYPES[ds.top].icon} — and ${Math.round(ds.share * 100)}% of your damage is ${DTYPES[ds.top].name.toLowerCase()}. Mix in another type.`);
  if (cnt.stealth && !G.towers.some(t => t.s.detect) && !(G.hero && G.hero.s.detect)) tips.push(`👻 Hidden enemies in wave ${n} and nothing can see them — you need a Beacon (or the Sage with Seer).`);
  if ((cnt.drummer || cnt.aegis || cnt.general || cnt.healer) && !G.towers.some(t => ["commander"].includes(t.mode))) tips.push(`👑 Wave ${n} has commanders/healers — set a strong tower to aim "Commanders & healers first".`);
  if (G.paths.length && G.towers.length >= 3) { const c = Math.min(...G.paths.filter((P, k) => k !== G.M.river).map(P => covered(P, dmgT))); if (c < 0.35) tips.push(`🗺️ Most of ${G.paths.length > 1 ? "one road" : "the road"} is out of reach of your towers (${Math.round(c * 100)}% covered).`); }
  if (G.gold > 450 && G.wave > 1) tips.push(`💰 ${Math.floor(G.gold)} gold is sitting idle — spend it, or build a Bank so it earns more.`);
  if (G.wave <= 3 && !G.towers.some(t => t.s.eco) && G.loadout.includes("farm") && G.M.grid.some(r => r.includes("o"))) tips.push(`🌾 A farm on a fertile spot early pays for itself in a few waves.`);
  const lk = Object.entries(G.stats.lastLeak).sort((a, b) => b[1] - a[1])[0];
  if (lk) tips.push(`💔 ${nameOf(ENEMIES[lk[0]])} got through ${lk[1]}× — ${ENEMIES[lk[0]].fly ? "add anti-air" : ENEMIES[lk[0]].spd > 60 ? "slow them with Frost" : "add damage where they leak"}.`);
  if (G.loan && G.gold < G.loan.per) tips.push(`🏦 Your next loan payment (${G.loan.per}) is more than you have.`);
  if (G.M.maze && G.routeLen < 30) tips.push(`🧱 Make the enemies walk further: line walls so the path zig-zags past your towers.`);
  if (G.caravan && !G.caravan.dead && !G.caravanDone && G.caravan.hp < G.caravan.max * 0.6) tips.unshift(`🛻 The caravan is getting hurt (❤️ ${Math.round(G.caravan.hp)}) — thin out the enemies on the road ahead of it.`);
  if (G.shrines.some(s => !s.owned)) tips.push(`⛩️ Send your hero to stand on a shrine to claim its bonus.`);
  G.advice = tips.slice(0, 3);
  box.innerHTML = G.advice.length ? `<b>🦉 Advisor</b>${G.advice.map(t => `<p>${t}</p>`).join("")}` : `<b>🦉 Advisor</b><p>Looks solid. 👍</p>`;
  box.classList.add("on");
}
window.toggleAdvisor = () => { META.save.settings.advisor = !META.save.settings.advisor; META.write(); advise(true); updateHud(); };
// ---------- objectives ----------
function sideResults(won) {
  const r = {}, nonWall = G.towers.filter(t => t.type !== "wall").length;
  for (const id of G.M.side || []) r[id] = won && ({
    clean5: G.stats.early === 0, nosell: G.stats.sold === 0, noloan: G.stats.loans === 0, few: nonWall <= 8, nopower: G.stats.powers === 0,
    hero: G.stats.heroFell === 0, walls: G.stats.walls <= 12, bothkeeps: !!G.keeps && G.keeps.every(k => k.lives >= k.max / 2),
    caravanHP: G.caravanDone && G.caravanHP > 0.5, shrines: G.shrines.length > 0 && G.shrines.every(s => s.owned) }[id]);
  return r;
}
function showObjectives() {
  const box = $("objs"); if (!G.selObj) { box.classList.remove("on"); return; }
  const main = G.M.obj === "keeps" ? "Keep both keeps standing" : G.M.obj === "caravan" ? (G.caravanDone ? "✔ Caravan safe" : G.caravan ? `Protect the caravan (❤️ ${Math.round(G.caravan.hp)}/${G.caravan.max})` : `Protect the caravan when it sets off (wave ${G.M.caravanWave})`) : G.M.obj === "shrines" ? `Survive · shrines ${G.shrines.filter(s => s.owned).length}/3` : "Survive every wave";
  const done = META.save.side[G.mi] || {}, live = sideResults(true);
  box.innerHTML = `<b>📜 Objectives</b><p>🎯 ${main}</p>${(G.M.side || []).map(id => `<p>${done[id] ? "⭐" : live[id] ? "✔️" : "✖️"} ${SIDE[id]}</p>`).join("")}<small>Side objectives give +1 ⭐ each (once).</small>`;
  box.classList.add("on");
}
window.toggleObjectives = () => { G.selObj = !G.selObj; showObjectives(); };
function endGame(won) {
  if (G.over) return; G.over = true; G.placing = null; G.aiming = null;
  G.planning = false; $("plan").classList.remove("on"); $("advisor").classList.remove("on");
  if (G.PZ || G.opts.exp || G.vs) { SND[won ? "win" : "lose"](); MODES.end(G, won); updateHud(); return; }
  const r = META.finishMap(G, won, sideResults(won));
  if (won) SND.win(); else SND.lose();
  if (won && window.hwAsk) { const mapName = nameOf(G.M); setTimeout(() => window.hwAsk("💬 You won! How was it?", "Which tower or hero was your favourite? Was it too easy or too hard?", "won " + mapName, "won", 6), 2500); }   // name taken now: G is gone if Maps is tapped quickly
  const nextOk = won && !G.endless && G.mi + 1 < MAPS.length;
  let body;
  if (G.endless) body = `<h2>${theme() === "cozy" ? "The keep finally fell" : "The station finally fell"}</h2><div class="stars">♾️ ${G.wave}</div><p>You held out to wave ${G.wave}. Knocked out: ${G.stats.kills}.</p>
    <p><input id="boardName" maxlength="14" placeholder="Your name" value="${(META.save.lastName || "").replace(/"/g, "")}"> <button class="go" onclick="saveScore()">Save score</button></p><div id="boardList">${META.boardHtml(G.mi)}</div>`;
  else body = `<h2>${won ? (theme() === "cozy" ? "The village is safe!" : "Station secured!") : (theme() === "cozy" ? "The critters got through…" : "The station fell…")}</h2>
    <div class="stars">${won ? "⭐".repeat(r.stars) + "☆".repeat(3 - r.stars) : "💔"}</div>
    <p>${won ? "Lives left: " + G.lives + " of " + G.livesMax : (G.loseWhy ? G.loseWhy + " " : "") + "You reached wave " + G.wave + " of " + G.waves.length}. Knocked out: ${G.stats.kills}.${G.stats.syn ? " Synergies: " + G.stats.syn + "." : ""}</p>${r.notes.map(n => `<p class="new">${n}</p>`).join("")}`;
  $("end").innerHTML = `<div class="card">${body}${MODES.statsHtml(G)}<div class="row"><button onclick="replay()">↻ Play again</button>${nextOk ? `<button class="go" onclick="openPrep(${G.mi + 1})">Next map ▶</button>` : ""}<button onclick="openMaps()">🗺️ Maps</button></div></div>`;
  $("end").classList.add("on"); updateHud();
}
window.saveScore = () => { const n = ($("boardName").value || "Keeper").trim().slice(0, 14) || "Keeper"; META.addScore(G, n); $("boardList").innerHTML = META.boardHtml(G.mi); const b = document.querySelector("#end .go[onclick='saveScore()']"); if (b) b.disabled = true; };
window.replay = () => { $("end").classList.remove("on"); newGame(G.mi, Object.assign({}, G.opts)); };
window.openMaps = () => { G = null; META.buildMaps(); show("maps"); };
let toastT = 0;
function toast(m, ms) { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms || 1800); }
function show(id) { for (const s of ["title", "maps", "game"]) $(s).classList.toggle("on", s === id); $("corner").style.display = id === "game" ? "none" : ""; if (id !== "game") $("end").classList.remove("on"); }

// ---------- input ----------
function boardXY(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; }
cv.addEventListener("pointermove", ev => { if (!G) return; const [x, y] = boardXY(ev); G.hover = [Math.floor(x / TILE), Math.floor(y / TILE)]; G.hoverPx = [x, y]; });
cv.addEventListener("pointerdown", ev => {
  if (!G || G.over) return; ac();
  const [x, y] = boardXY(ev), tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  G.hover = [tx, ty]; G.hoverPx = [x, y];
  if (ev.button === 2) { G.placing = null; G.aiming = null; G.selHero = false; buildBar(); showInfo(); return; }
  if (G.aiming === "mark") { STRAT.markAt(x, y); return; }
  if (G.aiming) { ability(G.aiming, x, y); return; }
  const there = G.towers.find(t => t.tx === tx && t.ty === ty);
  const h = G.hero;
  if (G.placing === "trap" || G.placing === "bar") { placeCharge(G.placing, tx, ty, x, y); return; }
  if (G.placing) {
    if (there) { G.placing = null; G.sel = there; buildBar(); showInfo(); return; }
    const k = G.placing;
    if (place(k, tx, ty) && (G.gold < towerCost(k) || !ev.shiftKey)) { G.placing = null; buildBar(); }
    return;
  }
  if (h && !h.dead && Math.hypot(h.x - x, h.y + 24 - y) < 34 && !G.selHero) { selectHero(); return; }
  if (G.selHero) { if (there) { G.selHero = false; G.sel = there; showInfo(); buildBar(); return; } moveHero(x, y); return; }
  G.sel = there || null; showInfo();
});
cv.addEventListener("contextmenu", e => e.preventDefault());
addEventListener("keydown", e => {
  if (!G || e.repeat || (e.target && e.target.tagName === "INPUT")) return;
  const k = e.key.toLowerCase(), list = META.towersUnlocked();
  if (k >= "0" && k <= "9") { const t = G.loadout.concat(G.M.maze ? ["wall"] : [])[(+k + 9) % 10]; if (t) { G.placing = G.placing === t ? null : t; G.aiming = null; G.sel = null; G.selHero = false; showInfo(); buildBar(); } }
  else if (k && "qwe".includes(k)) ability(ABILITIES["qwe".indexOf(k)].id);
  else if (k === "h") selectHero();
  else if (k === "m" && !G.PZ) { const b = document.querySelector('#bar .ab[data-o="mark"]'); if (b) b.click(); }
  else if (k === "r") { G.placing = G.placing === "trap" ? null : "trap"; buildBar(); }
  else if (k === "b") { G.placing = G.placing === "bar" ? null : "bar"; buildBar(); }
  else if (k === " ") { e.preventDefault(); if (!$("nextBtn").disabled) startWave(); }
  else if (k === "f") toggleSpeed();
  else if (k === "p") togglePause();
  else if (k === "escape") { G.placing = null; G.aiming = null; G.sel = null; G.selHero = false; showInfo(); buildBar(); }
  else if ((k === "delete" || k === "backspace") && G.sel) sell(G.sel);
  else if (k === "t" && G.sel && !G.sel.s.support && !G.sel.s.eco) cycleMode();
});
function placeCharge(k, tx, ty, x, y) {
  if (!G.charges[k]) { G.placing = null; buildBar(); return false; }
  if (!G.road.has(tx + "," + ty) || (G.M.river != null && ty === G.paths[G.M.river].wp[0][1])) { toast("Traps and barricades go on the road"); SND.no(); return false; }
  const cx = tx * TILE + 32, cy = ty * TILE + 32;
  if (G.traps.some(t => Math.hypot(t.x - cx, t.y - cy) < 20) || G.units.some(u => u.kind === "barricade" && Math.hypot(u.x - cx, u.y - cy) < 20)) { toast("Something is already there"); return false; }
  if (k === "trap") G.traps.push({ x: cx, y: cy, lv: 2, dmg: 90, life: 1e9, player: true });
  else G.units.push({ kind: "barricade", x: cx, y: cy, home: { x: cx, y: cy }, hp: 350, max: 350, cap: 4, eng: [], dead: false, armor: 0, face: 1, hit: 0 });
  G.charges[k]--; SND.place(); if (!G.charges[k]) G.placing = null; buildBar(); if (G.planning) showPlan(); return true;
}
function toggleSpeed() { G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1; updateHud(); }
function togglePause() { G.paused = !G.paused; updateHud(); $("paused").classList.toggle("on", G.paused); }
$("nextBtn").onclick = () => { ac(); startWave(); };
$("speedBtn").onclick = toggleSpeed;
$("pauseBtn").onclick = togglePause;
$("menuBtn").onclick = () => { if (G && !G.over && G.wave > 0 && !confirm("Leave this map? Progress on it will be lost.")) return; openMaps(); };
$("guideBtn").onclick = () => META.openGuide();
$("loanBtn").onclick = () => takeLoan();
$("advBtn").onclick = () => toggleAdvisor();
$("objBtn").onclick = () => toggleObjectives();
$("keepBtn").onclick = () => STRAT.keepPanel();

// ---------- main loop ----------
// 2026-12-08: floating texts also fade during the planning pause (they used to hang there until the next wave)
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G && !G.over) { for (let i = 0; i < G.speed; i++) update(dt); if (G.planning) { for (const f of G.fx) f.life += dt; G.fx = G.fx.filter(f => f.life < f.max); } hudT += dt; if (hudT > 0.2) { hudT = 0; updateHud(); if (G.selHero) showHeroInfo(); } }
  else if (G) { for (const f of G.fx) f.life += dt; G.fx = G.fx.filter(f => f.life < f.max); }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- test hooks (used by the automated tests; harmless for players) ----------
window.__lk = {
  get G() { return G; }, get save() { return META.save; }, TOWERS, ENEMIES, MAPS, HEROES, get META() { return META; },
  start: (mi, opts) => { $("end").classList.remove("on"); newGame(mi, opts); }, place: (k, x, y) => !!place(k, x, y),
  up: (x, y, b) => { const t = G.towers.find(t => t.tx === x && t.ty === y); return t ? upgrade(t, b) : false; },
  sell: (x, y) => { const t = G.towers.find(t => t.tx === x && t.ty === y); if (t) sell(t); return !!t; },
  select: (x, y) => { G.sel = G.towers.find(t => t.tx === x && t.ty === y) || null; showInfo(); },
  can: (k, x, y) => canBuild(k, x, y, true), los: (a, b) => lineClear(a, b), hurt: (e, a, dt) => hurt(e, a, { dt }), pick: (t, p) => pickPath(t, p), hero: (x, y) => moveHero(x, y), spawn: (t, p) => spawn(t, p || 0, 1),
  tg: (x, y) => { const t = G.towers.find(t => t.tx === x && t.ty === y); const r = targets(t, 1)[0]; return r ? r.type : null; }, refresh: () => refreshTowers(), legend: (x, y, i) => { const t = G.towers.find(t => t.tx === x && t.ty === y); return t ? buyLegend(t, i) : false; }, reveal: (x, y, r) => reveal(x, y, r), scouted: () => scouted(), loan: () => takeLoan(), charge: (k, x, y) => placeCharge(k, x, y), perk: (x, y, k) => { G.sel = G.towers.find(t => t.tx === x && t.ty === y); window.pickPerk(k); }, plan: () => wavePlan(G.wave), routeIf: (x, y) => routeIf(x, y), advise: () => { advise(true); return G.advice; }, side: w => sideResults(w), claim: i => claimShrine(G.shrines[i]),
  strat: STRAT, order: (x, y, k) => STRAT.order(G.towers.find(t => t.tx === x && t.ty === y), k), stance: (x, y, k) => { G.sel = G.towers.find(t => t.tx === x && t.ty === y); window.setStance(k); },
  next: () => startWave(), ability: (id, x, y) => ability(id, x, y), gold: g => { G.gold = g; updateHud(); },
  sim(sec, autoNext) { const dt = 1 / 30; for (let i = 0; i < sec * 30 && G && !G.over; i++) { update(dt); if (autoNext && (G.planning || (G.countdown > 0 && G.countdown < 21.9 && (autoNext === 2 || !G.enemies.length)))) startWave(); } updateHud(); return { wave: G.wave, lives: G.lives, gold: Math.floor(G.gold), over: G.over, enemies: G.enemies.length }; },
};
