"use strict";
// Splash Dash — rules, races, menus. World/3D helpers are in world.js, data in data.js.
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const fmt = t => t == null ? "—" : t.toFixed(2);
const ord = n => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || "th");
const hex = n => "#" + n.toString(16).padStart(6, "0");
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

// ---------------- save ----------------
const SAVE_KEY = "splashdash.save";
const save = { v: 1, coins: 0, stats: { spd: 0, sta: 0, tec: 0 }, xp: { spd: 0, sta: 0, tec: 0 }, owned: { suit: ["navy"], cap: ["white"], gog: ["basic"], pet: ["none"] },
  eq: { suit: "navy", cap: "white", gog: "basic", pet: "none" }, skin: 0, hair: 0, diff: "easy", ctrl: "simple", ach: {}, daily: {}, cup: {}, season: {}, records: {}, stickers: {}, shiny: {}, stickerPages: {}, synBest: {}, wonStrokes: {}, hintD: false, hintS: false, hintW: false, medals: {}, best: {}, hint: false, hintO: false, hintK: false, races: 0, wins: 0 };
try {
  const s = JSON.parse(localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_KEY + ".bak") || "null");
  if (s && typeof s === "object") { for (const k in save) if (s[k] !== undefined && s[k] !== null) {
    if (typeof save[k] === "object" && !Array.isArray(save[k]) && typeof s[k] === "object") Object.assign(save[k], s[k]); else if (typeof s[k] === typeof save[k]) save[k] = s[k];
  }
  // keep everything else that was saved too (season setup, team, dives, Big Games, clothes…) — these were dropped before
  for (const k in s) if (!(k in save) && s[k] !== undefined) save[k] = s[k]; }
} catch (e) {}
// difficulty: win = timing window size, q = how far sloppy strokes still push, air/sta = how fast they drain, rival = rival speed, catchup = help when behind
const DIFFS = {
  easy:   { name: "Easy",   emoji: "🐣", win: 2.0, beat: 1.1, q: { perfect: 1, good: 0.75, sloppy: 0.4, fast: 0.38, wrong: 0.3, half: 0.4 }, air: 0.5, gasp: 0.75, sta: 0.6, rival: 0.86, ramp: 0.014, catchup: 0.15, falseT: 0.3 },
  normal: { name: "Normal", emoji: "🏊", win: 1.3, beat: 1.0, q: { perfect: 1, good: 0.7, sloppy: 0.35, fast: 0.33, wrong: 0.25, half: 0.35 }, air: 0.75, gasp: 0.6, sta: 0.8, rival: 0.975, ramp: 0.005, catchup: 0.05, falseT: 0.5 },
  hard:   { name: "Hard",   emoji: "🦈", win: 1.0, beat: 1.0, q: { perfect: 1, good: 0.65, sloppy: 0.3, fast: 0.28, wrong: 0.2, half: 0.3 }, air: 1, gasp: 0.45, sta: 1, rival: 1.0, ramp: 0, catchup: 0, falseT: 0.6 }
};
const DF = () => DIFFS[save.diff] || DIFFS.easy;
const SIMPLE = () => save.ctrl !== "pro";
const breathN = st => SIMPLE() && st === STROKES.breast ? 2 : st.breathEvery;   // strokes between breaths   // Simple controls: tap or hold ↑ to swim; breathing, dives and turns happen by themselves
const rivalScale = meet => DF().rival + DF().ramp * Math.min(meet || 0, 7) + DF().ramp * 0.4 * Math.max(0, (meet || 0) - 7);
function persist() { try { const j = JSON.stringify(save); localStorage.setItem(SAVE_KEY, j); localStorage.setItem(SAVE_KEY + ".bak", j); } catch (e) {} }
const item = (cat, id) => SHOP[cat].find(i => i.id === id) || SHOP[cat][0];
// gear is just for looks: the only way to get permanently faster is training
function gear() { return { spd: 0, sta: 0, tec: 0 }; }
const myLook = () => ({ suit: item("suit", save.eq.suit), cap: item("cap", save.eq.cap), gog: item("gog", save.eq.gog), skin: SKINS[save.skin] || SKINS[0], hair: HAIR[save.hair] != null ? HAIR[save.hair] : HAIR[0], lashes: !!save.lashes, head: save.face || "knight" });
function mods() {
  const g = gear(), s = save.stats;
  return { spd: 1 + 0.03 * s.spd, cost: 1 - 0.05 * s.sta, regen: 0.03 + 0.004 * s.sta,
    winP: (0.065 + 0.0035 * s.tec) * (1 + g.tec) * DF().win, winG: (0.15 + 0.005 * s.tec) * (1 + g.tec) * DF().win, turn: 1 + 0.02 * s.tec + g.tec };
}
const RIVAL_SKIN = { rio: 2, maya: 4, felix: 5, luna: 0, kenji: 0, amara: 4, marlo: 0, pippa: 4, otto: 2, zara: 1, benny: 5, kai: 2, nori: 0, luca: 1, ivy: 0, dex: 4, sunny: 1, tomo: 3, mia: 1, leo: 3, ava: 2 };
const RIVAL_HAIR = { rio: 1, maya: 1, felix: 3, luna: 4, kenji: 5, amara: 1, marlo: 3, pippa: 1, otto: 1, zara: 0, benny: 2, kai: 1, nori: 5, luca: 1, ivy: 3, dex: 5, sunny: 0, tomo: 5, mia: 0, leo: 1, ava: 0 };
const RIVAL_CAPPAT = { zara: "dots", nori: "stripes", luca: "stripes", sunny: "dots", ivy: "dots" };
function rivalLook(id, cap) { const r = rng(id.length * 97 + id.charCodeAt(0)); return { suit: SHOP.suit[(r() * 4) | 0], cap: { c1: cap, c2: RIVAL_CAPPAT[id] ? 0xffffff : cap, pat: RIVAL_CAPPAT[id] || "solid" }, gog: SHOP.gog[(r() * 4) | 0], skin: SKINS[RIVAL_SKIN[id] || 0], hair: HAIR[RIVAL_HAIR[id] != null ? RIVAL_HAIR[id] : (r() * 6) | 0], lashes: LASHES.has(id), head: LASHES.has(id) ? (id.length % 2 ? "rogue" : "mage") : "knight" }; }
const unlocked = i => i === 0 || !!save.medals[CAREER[i - 1].id];
const topMeet = () => { let m = 0; CAREER.forEach((c, i) => { if (unlocked(i)) m = Math.max(m, c.meet); }); return m; };
const oceanOpen = id => id === "coral" || (id === "kelp" && save.medals.c4) || (id === "storm" && save.medals.c8) || (id === "lake" && save.medals.c21);

// ---------------- state ----------------
let state = "title", paused = false, simMode = false, camMode = "chase", race = null, P = null, frameStamp = performance.now(), tWorld = 0;
const models = [];   // swimmer models in the scene for this race
function clearModels() { for (const m of models) scene.remove(m.g); models.length = 0; }
function addModel(look) { const m = makeSwimmer(look); scene.add(m.g); models.push(m); return m; }
const oceanBits = [];
function clearOcean() { for (const o of oceanBits) ocean.remove(o); oceanBits.length = 0; }
function oAdd(o) { ocean.add(o); oceanBits.push(o); return o; }
function showWorld(w) { pool.visible = w === "pool"; ocean.visible = w === "ocean"; fxPts.visible = true; applyMood(); }

// ---------------- input ----------------
const ACT = { L: ["a", "arrowleft"], R: ["d", "arrowright"], B: ["w", "arrowup"], act: [" ", "e"], spr: ["shift"], cam: ["c"], pause: ["escape", "p"], ctrl: ["k"], sheet: ["h"], duck: ["s", "arrowdown"], e1: ["1"], e2: ["2"], e3: ["3"], e4: ["4"] };
const held = {};
const keyAct = k => { for (const a in ACT) if (ACT[a].includes(k)) return a; return null; };
addEventListener("keydown", e => {
  if (e.target && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)) return;   // typing feedback must not swim
  const k = (e.key || "").toLowerCase(), a = keyAct(k); if (!a) return;
  if (state === "race" && [" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
  if (e.repeat) return; held[a] = true; press(a);
});
addEventListener("keyup", e => { const a = keyAct((e.key || "").toLowerCase()); if (a) held[a] = false; });
addEventListener("blur", () => { for (const a in held) held[a] = false; });
let emoI = 0; $("tEmo").addEventListener("pointerdown", e => { e.preventDefault(); emote(emoI++ % 4); });
// in Simple controls the big button swims (↑) and the bubble button breathes (Space); dive and synchro keep their own meaning
const simpleSwap = () => SIMPLE() && !(race && (race.kind === "dive" || race.kind === "synchro"));
for (const [id, a0] of [["tL", "L"], ["tR", "R"], ["tB", "B"], ["tAct", "act"], ["tSpr", "spr"], ["tDuck", "duck"]]) {
  const el = $(id); let cur = a0;
  el.addEventListener("pointerdown", e => { e.preventDefault(); cur = simpleSwap() && a0 === "act" ? "B" : simpleSwap() && a0 === "B" ? "act" : a0; el.classList.add("down"); held[cur] = true; SFX.init(); press(cur); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(ev, () => { el.classList.remove("down"); held[cur] = false; });
}
addEventListener("touchstart", () => document.body.classList.add("touch"), { passive: true, once: true });
const padPrev = {};
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && [...pads].find(x => x); if (!p) return;
  const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4));
  const map = SIMPLE() ? { L: b(4) || b(6), R: b(5), act: b(0), B: b(3) || b(7), spr: b(2), cam: b(1), pause: b(9), duck: b(13) } : { L: b(4) || b(6), R: b(5) || b(7), act: b(0), B: b(3), spr: b(2), cam: b(1), pause: b(9) };
  const sx = p.axes[0] || 0;
  if (race && race.kind === "ocean") { map.L = map.L || sx < -0.4; map.R = map.R || sx > 0.4; }
  for (const a in map) { if (map[a] && !padPrev[a]) { held[a] = true; press(a); } if (!map[a] && padPrev[a]) held[a] = false; padPrev[a] = map[a]; }
}
function press(a) {
  SFX.init(); Music.start();
  if (a === "ctrl") { $("ctrl").classList.contains("on") ? closeCtrl() : openCtrl(); return; }
  if (a === "pause") { if ($("ctrl").classList.contains("on")) { closeCtrl(); return; } if (state === "race" && !$("hint").classList.contains("on")) setPause(!paused); return; }
  if (a[0] === "e" && a.length === 2) { if (state === "race" || state === "results") emote(+a[1] - 1); return; }
  if (state === "meet") { if (a === "sheet") openHeatSheet(); else meetInput(a); return; }
  if (state === "house") { if (a === "act") houseUse(); return; }
  if (a === "cam") { camMode = camMode === "chase" ? "tv" : "chase"; toast(camMode === "tv" ? "📺 TV camera" : "🎥 Chase camera"); return; }
  if (state === "race" && !paused && race && !$("hint").classList.contains("on")) raceInput(a);
}
const inputT = () => race.T + (simMode ? 0 : Math.min(0.04, (performance.now() - frameStamp) / 1000));

// ---------------- messages ----------------
let msgT = 0, subT = 0, qualT = 0, toastT = 0;
function msg(t, dur = 1.4, sub) { if (typeof Music !== "undefined") Music.duck(Math.min(1.2, dur)); $("msg").textContent = t; $("msg").style.opacity = 1; msgT = dur; if (sub !== undefined) { $("sub").textContent = sub; $("sub").style.opacity = sub ? 1 : 0; subT = dur; } }
function qual(t, col) { const q = $("qual"); q.textContent = t; q.style.color = col; q.style.opacity = 1; qualT = 0.5; }
function toast(t) { const el = $("toast"); el.textContent = t; el.style.display = "block"; toastT = 1.8; }

// ---------------- player swim state ----------------
function newP() {
  return { lastT: null, idx: 0, strokes: 0, breathDue: false, air: 1, stam: 1, flow: 0, pushQ: 0, combo: null, started: false, falseStart: false,
    early: false, phaseT: 0, perfect: 0, good: 0, sloppy: 0, kicks: 0, lastKick: null, steer: 0, invul: 0, boost: 0, shells: 0, turnTry: 0 };
}
const QMUL = { perfect: 1, good: 0.78, sloppy: 0.45, fast: 0.35, wrong: 0.2, half: 0.35 };
const QTXT = { perfect: ["PERFECT!", "#2fae6a"], good: ["GOOD", "#2f8fe0"], sloppy: ["SLOPPY", "#e0a020"], fast: ["TOO FAST!", "#e0574a"], wrong: ["WRONG ARM!", "#e0574a"], half: ["USE BOTH ARMS!", "#e0574a"] };
function curStroke() { if (!race) return "free"; if (race.kind === "ocean") return "free"; const me = race.me; return race.laps[Math.min(me.lap, race.laps.length - 1)]; }
function pattern() { return race.kind === "ocean" ? ["S"] : STROKES[curStroke()].pattern; }
function beatLen() { return STROKES[curStroke()].beat * DF().beat * (held.spr ? 0.78 : 1); }
function strokeIn(sym, t) {
  const me = race.me; if (me.st !== "swim") return;
  const st = STROKES[curStroke()], pat = pattern(), want = pat[P.idx % pat.length], bt = beatLen(), md = mods();
  const rr = P.lastT == null ? 1 : (t - P.lastT) / bt; let q;
  if (want !== sym) q = "wrong";
  else if (P.lastT == null) q = "good";
  else {
    const e = t - (P.lastT + bt);
    if (e < -bt * 0.55) q = "fast"; else if (Math.abs(e) <= md.winP) q = "perfect"; else if (Math.abs(e) <= md.winG) q = "good"; else if (e > bt * 1.6) { q = "good"; P.flow *= 0.5; } else q = "sloppy";
  }
  if (q === "perfect") { P.flow = Math.min(1, P.flow + 0.15); P.maxFlow = Math.max(P.maxFlow || 0, P.flow); P.perfect++; SFX.perfect(); } else if (q === "good") { P.flow = Math.max(0, P.flow - 0.05); P.good++; SFX.good(); } else { P.flow *= 0.5; P.sloppy++; SFX.bad(); }
  qual(...QTXT[q]);
  if (q !== "wrong") { P.idx++; P.lastT = t; }
  commitStroke(q, st, md, sym, Math.min(1, rr));
}
const FLOW_BONUS = 0.4;
// realistic clocks: SPEED_K tunes career/quick races (fully trained + max Flow ≈ world-class 50 free ~21.5 s), AGE_K tunes age-group meets
let SPEED_K = 0.68, AGE_K = 0.57;
// career / quick races are swum by kids too: you and your rivals both go at CAREER_K, so clocks read like real age-group times and the balance is unchanged
const CAREER_K = 0.68;
const careerRace = () => race && !race.def.seasonMeet && (race.kind === "pool" || race.kind === "relay") && !race.train;   // max Flow = +40% stroke power
function commitStroke(q, st, md, sym, mul = 1) {
  if (race && race.kind === "relay" && aiLeg(race.me)) return;   // a teammate is swimming this leg
  { const mdl = race && race.me && race.me.model, stn = curStroke(); if (mdl) { const AT = mdl.armT || (mdl.armT = { L: 0, R: 0 });
    if (stn === "fly" || stn === "breast") { if (!(stn === "breast" && sym === "B")) { const m2 = Math.max(AT.L, AT.R) + TAU; AT.L = AT.R = m2; } }
    else if (sym === "L" || sym === "R") AT[sym] += TAU; else { const k = P.nextArm === "R" ? "R" : "L"; AT[k] += TAU; P.nextArm = k === "L" ? "R" : "L"; } } }
  const me = race.me, sprint = !!held.spr, oc = race.kind === "ocean";
  const stamMul = P.stam < 0.3 ? 0.5 + P.stam / 0.3 * 0.5 : 1, be = breathN(st), airMul = (be && P.air <= 0) ? DF().gasp : 1, df = DF();
  let catchup = 1; if (false) { const lead = Math.max(...race.sw.filter(e => !e.isMe).map(e => e.dist)); const gap = lead - race.me.dist; if (gap > 1.5) catchup = 1 + df.catchup * clamp((gap - 1.5) / 6, 0, 1); }
  P.pushQ += PUSH * st.power * df.q[q] * mul * df.beat * catchup * (race.def.seasonMeet ? seasonSpeedMul(race.T) * (race.def.ageK || 1) : (race.kind === "ocean" || race.train || race.wild ? 1 : SPEED_K) * (careerRace() ? CAREER_K : 1)) * (1 + FLOW_BONUS * Math.pow(P.flow, 1.3)) * md.spd * stamMul * airMul * (oc ? OCEAN_K : 1);
  P.stam = Math.max(0, P.stam - 0.0105 * df.sta * st.cost * (sprint ? 2.6 : 1) * (q === "sloppy" || q === "fast" ? 1.5 : 1) * md.cost);
  if (q !== "wrong" && sym !== "B") {
    if (be) {
      if (P.breathDue && !SIMPLE()) { P.breathDue = false; if (!oc || P.strokes > 2) qual("MISSED BREATH", "#e0a020"); }
      P.air = Math.max(0, P.air - 1 / (be * ({ easy: 3.3, normal: 2.4, hard: 1.8 }[save.diff] || 2.4))); P.strokes++;
      if (P.strokes % be === 0) P.breathDue = true;
    } else P.strokes++;
  }
  // animation + splash
  const m = me.model; m.phase = m.phase || 0;
  P.phaseT += curStroke() === "fly" ? TAU : Math.PI;
  const p = m.g.position, f = me.fwd || 1;
  splash(p.x + rnd(-0.3, 0.3), 0.05, p.z + f * 0.8, 10, 1.6, 2.4); ripple(p.x, 0, p.z + f * 0.6, 0.8); SFX.splash(0.6);
}
function breathIn() {
  if (race && race.me && race.me.model) race.me.model.breathT = 0.45;
  const st = STROKES[curStroke()];
  if (!SIMPLE() && curStroke() === "breast" && race.kind !== "ocean") { strokeIn("B", inputT()); return; }
  if (!breathN(st) || race.me.st !== "swim") return;
  if (SIMPLE()) { if (P.breathDue) { P.breathDue = false; P.air = 1; qual("🫧 BREATH!", "#2fb8a0"); } else { P.air = Math.min(1, P.air + 0.35); qual("🫧", "#2fb8a0"); } SFX.breath(); return; }
  if (P.breathDue) { P.breathDue = false; P.air = 1; qual("🫧 BREATH", "#2fb8a0"); SFX.breath(); }
  else { P.air = Math.min(1, P.air + 0.35); race.me.v *= 0.88; qual("EXTRA BREATH (slows you)", "#e0a020"); SFX.breath(); }
}

// ---------------- race input ----------------
function raceInput(a) {
  if (race.kind === "dive") { diveInput(a); return; }
  if (race.kind === "synchro") { synchroInput(a); return; }
  if (race.kind === "slide") { slideInput(a); return; } if (race.kind === "rings") { ringsInput(a); return; } if (race.kind === "joust") { joustInput(a); return; } if (race.kind === "petrace") { petRaceInput(a); return; }
  if (a === "duck") { duckIn(); return; }
  const me = race.me, t = inputT();
  if (race.kind === "train" && race.train === "sta") { if (a === "L" || a === "R") kickIn(a, t); else if (SIMPLE() && (a === "B" || a === "act")) kickIn(P.lastKick === "L" ? "R" : "L", t); return; }
  if (SIMPLE()) { simpleInput(a, t); return; }
  if (race.kind === "ocean") {
    if (a === "act") { if (!P.started) startPress(t); else strokeIn("S", t); }
    else if (a === "B") breathIn();
    return;
  }
  if (a === "act") {
    if (!P.started) { startPress(t); return; }
    if (race.kind === "relay" && (me.st === "xchg" || me.st === "swim")) { relayPress(t); return; }
    if (me.st === "swim") turnPress(); return;
  }
  if (a === "B") { breathIn(); return; }
  if ((a === "L" || a === "R") && race.kind !== "ocean" && me.st === "swim" && wallInfo(me).w < 2.2) { if (P.lr && P.lr.k !== a && t - P.lr.t < 0.3) { P.lr = null; twoHandTouch(); } else P.lr = { k: a, t }; }
  if (a === "L" || a === "R") {
    const pat = pattern(), want = pat[P.idx % pat.length];
    if (want === "LR") {
      if (P.combo && P.combo.k !== a && t - P.combo.t <= 0.16) { const t0 = P.combo.t; P.combo = null; strokeIn("LR", (t0 + t) / 2); }
      else P.combo = { k: a, t };
    } else strokeIn(a, t);
  }
}
// ---------------- real swimming rules: false starts, flip turns, two-hand touches ----------------
const TWO_HAND = st => st === "breast" || st === "fly";
function wallInfo(e) {
  const lapStroke = race.laps[Math.min(e.lap, race.laps.length - 1)], w = (e.lap + 1) * POOL_LEN - e.dist;
  const end = e.lap >= race.laps.length - 1 || legEndLap(e) || (race.def.dist && race.def.dist - e.dist < 3);
  return { w: race.def.dist ? Math.min(w, race.def.dist - e.dist) : w, end, two: TWO_HAND(lapStroke), stroke: lapStroke, win: { easy: 1.8, normal: 1.25, hard: 0.9 }[save.diff] || 1.25 };
}
function foul(reason) {
  const me = race.me; if (me.dq || race.kind === "train") return;
  if (save.diff === "easy" && !P.warned) { P.warned = true; msg("⚠️ WARNING", 2.2, reason + " — next time that's a DQ!"); SFX.bad(); return; }
  me.dq = reason; msg("🚩 DISQUALIFIED", 2.4, reason); SFX.sad();
}
function falseStart() {
  const me = race.me;
  if (race.kind === "train") { msg("Wait for the BEEP!", 1.2, ""); return true; }
  if (save.diff === "easy" && !save.fsWarned) { save.fsWarned = true; persist(); P.falseStart = true; msg("⚠️ FALSE START!", 2.4, "Wait for the BEEP — next time diving early is a DQ!"); SFX.bad(); return true; }
  me.dq = "False start: you dived before the beep"; msg("🚩 FALSE START!", 2.4, "Diving before the BEEP = disqualified"); SFX.sad();
  P.started = true; if (race.kind !== "ocean") startSwimmer(me, 0); else { me.st = "swim"; me.v = 3; }
  return false;
}
// two-hand touch (breaststroke / butterfly turns and finishes; also allowed as a slow open turn in the other strokes)
function twoHandTouch() {
  const me = race.me, W = wallInfo(me);
  if (P.wallDone === me.lap || me.st !== "swim") return;
  if (W.w > W.win + 0.5) { qual("TOO EARLY — touch the wall!", "#e0a020"); return; }
  P.wallDone = me.lap; qual("🙌 TWO-HAND TOUCH!", "#2fae6a"); SFX.good();
  if (!W.end) { markSplit(me); me.dist = (me.lap + 1) * POOL_LEN - 0.05; me.st = "touch"; me.stT = 0.25; me.legal = true; }
}
function flipPress() {
  const me = race.me, W = wallInfo(me), md = mods();
  if (me.st !== "swim" || W.end) return;
  if (W.w > 2.7) { if (P.turnTry++ < 3) { qual("TOO EARLY!", "#e0574a"); me.v *= 0.94; } return; }
  if (W.two) { foul(STROKES[W.stroke].name + " needs a TWO-HAND touch — no flip turns"); beginTurn(me, 1.7); P.wallDone = me.lap; return; }
  const top = save.diff === "easy" ? 2.0 : 1.5, perfect = W.w >= 0.3 && W.w <= top;
  qual(perfect ? "PERFECT FLIP!" : "FLIP!", perfect ? "#2fae6a" : "#2f8fe0"); if (perfect) { SFX.perfect(); P.pturns = (P.pturns || 0) + 1; } else SFX.good();
  P.wallDone = me.lap; beginTurn(me, (perfect ? 2.35 : 1.95) * md.turn);
}
function simpleInput(a, t) {
  const me = race.me, oc = race.kind === "ocean";
  if (!P.started) { if (a === "B" || a === "act") { if (race.T < 0) { if (!P.falseStart) falseStart(); return; } P.started = true; P.react = race.T; if (!oc) startSwimmer(me, race.T); } return; }
  if (!oc && me.st === "swim") {
    const W = wallInfo(me);
    if ((a === "L" || a === "R") && W.w < 2.6) { if (P.lr && P.lr.k !== a && t - P.lr.t < 0.3) { P.lr = null; twoHandTouch(); } else P.lr = { k: a, t }; return; }
    if (a === "act" && P.wallDone !== me.lap && W.w < (W.two ? W.win + 0.5 : W.end ? -1 : 2.7)) { if (W.two) twoHandTouch(); else flipPress(); return; }
  }
  if (a === "act" && P.started && me.st === "swim") { breathIn(); return; }
  if (!(a === "B" || (!oc && (a === "L" || a === "R")))) return;
  if (race.kind === "relay" && me.st === "xchg") { startSwimmer(me, race.T - me.touchT); return; }
  if (me.st !== "swim") return;
  if (false) { if (0) { qual("SUPER TURN!", "#2fae6a"); SFX.perfect(); P.pturns = (P.pturns || 0) + 1; beginTurn(me, 2.35 * mods().turn); return; } }
  simpleStroke(t, false);
}
// one swim stroke in Simple controls: tapping near the swimmer's natural beat is best; mashing is weaker and tiring
function simpleStroke(t, hold) {
  // power per stroke: on the beat 1.0 · close 0.7 · off-beat 0.35 — and strokes quicker than the beat are scaled down, so mashing never beats rhythm
  const st = STROKES[curStroke()], bt = beatLen(), md = mods(), w = Math.min(2, DF().win), df = DF();
  let q = "good", mul = 0.7 / df.q.good;
  if (P.lastT != null) {
    const r = (t - P.lastT) / bt; if (r < 0.15) return;
    const e = Math.abs(r - 1), pw = 0.15 * w, cw = 0.38 * w;
    if (hold) { q = "good"; mul = 0.7 / df.q.good; }
    else if (e <= pw) { q = "perfect"; mul = 1; }
    else if (e <= cw) { q = "good"; mul = 0.7 / df.q.good; }
    else { q = r < 1 ? "fast" : "sloppy"; mul = 0.35 / df.q[q]; if (r > 1.9) P.flow *= 0.5; }
    mul *= Math.min(1, r);
  }
  if (q === "perfect") { P.flow = Math.min(1, P.flow + 0.15); P.maxFlow = Math.max(P.maxFlow || 0, P.flow); P.perfect++; if (P.flow > 0.25 && P.perfect % 4 === 0) qual("GREAT RHYTHM! 🔥", "#2fae6a"); }
  else if (q === "fast") { P.flow *= 0.6; P.sloppy++; if (P.sloppy % 3 === 1) qual("TOO FAST — tap with the ring!", "#e0a020"); }
  else if (q === "sloppy") { P.flow = Math.max(0, P.flow - 0.08); P.sloppy++; if (P.sloppy % 3 === 1) qual("OFF THE BEAT — tap when the ring glows", "#e0a020"); }
  else { P.good++; P.flow = Math.max(0, P.flow - 0.04); }
  P.lastT = t; P.idx++;
  commitStroke(q, st, md, "S", mul);
}
function startPress(t) {
  if (race.T < 0) { if (!P.falseStart) falseStart(); return; }
  P.started = true; if (race.kind === "ocean") return; startSwimmer(race.me, race.T);
}
function turnPress() {
  if (P.wallDone === race.me.lap) return; return flipPress();
  const me = race.me; if (me.lap >= race.laps.length - 1) return;
  const w = (me.lap + 1) * POOL_LEN - me.dist, md = mods();
  if (w > 2.7) { if (P.turnTry++ < 3) { qual("TOO EARLY!", "#e0574a"); me.v *= 0.94; } return; }
  const perfect = w >= 0.35 && w <= 1.5;
  qual(perfect ? "PERFECT TURN!" : "GOOD TURN", perfect ? "#2fae6a" : "#2f8fe0"); if (perfect) SFX.perfect(); else SFX.good();
  if (perfect) P.pturns = (P.pturns || 0) + 1;
  beginTurn(me, (perfect ? 2.35 : 1.95) * md.turn);
}
function relayPress(t) {
  const me = race.me;
  if (me.st === "xchg") { const r = race.T - me.touchT; startSwimmer(me, r); return; }
  // pressed while the teammate is still swimming in
  const w = (me.lap + 1) * POOL_LEN - me.dist;
  if (me.lap < race.laps.length - 1 && w < 5 && !P.early) { P.early = true; msg("TOO EARLY!", 1.2, "+1 second penalty"); SFX.bad(); }
}
function kickIn(a, t) {
  if (race.T < 0 || race.phase === "done") return;
  if (P.lastKick === a) return; P.lastKick = a; P.kicks++; race.me.model.kick += 1.3;
  const p = race.me.model.g.position; splash(p.x, 0.05, p.z - 1, 4, 1.2, 2); SFX.splash(0.3);
}

// ---------------- pool races ----------------
const OCEAN_K = 2.1;
function persFactor(e, frac) {
  switch (e.pers) { case "rocket": return frac < 0.5 ? 1.07 : 0.95; case "closer": return frac < 0.62 ? 0.965 : 1.075; case "wild": return e.wild; case "turner": return 0.99; case "otter": return race.laps[Math.min(e.lap, race.laps.length - 1)] === "back" ? 1.06 : 0.96; case "turtle": return frac < 0.4 ? 0.9 : 1.05; case "tricky": return 1.09; }
  return 1;
}
// ---------------- venues: outdoor (0/1/2 = day/sunset/night), indoor club, lido, night stadium, space station, mountain lake ----------------
let themeSaved = null, hall = null;
function buildHall() {
  hall = new THREE.Group(); const wall = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.9 }), roof = new THREE.MeshStandardMaterial({ color: 0xc8d4e0, side: THREE.DoubleSide }), glass = new THREE.MeshBasicMaterial({ color: 0xbfe8ff }), lamp = new THREE.MeshBasicMaterial({ color: 0xfff8e0 });
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); hall.add(o); return o; };
  b(70, 16, 0.5, wall, 0, 8, -16); b(70, 16, 0.5, wall, 0, 8, 42); b(0.5, 16, 58, wall, -28, 8, 13); b(0.5, 16, 58, wall, 30, 8, 13);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(60, 58), roof); r.rotation.x = Math.PI / 2; r.position.set(1, 16, 13); hall.add(r);
  for (let z = -8; z < 40; z += 8) b(0.2, 5, 5, glass, -27.7, 9, z);
  for (let z = 0; z < 30; z += 6) for (const x of [-6, 6]) b(3, 0.2, 0.6, lamp, x, 15.8, z);
  hall.visible = false; pool.add(hall);
}
function setVenue(v) {
  if (!hall) buildHall();
  const space = v === "space";
  if (space && THEME !== "space") { themeSaved = THEME; THEME = "space"; applyTheme(); }
  else if (!space && themeSaved) { THEME = themeSaved; themeSaved = null; applyTheme(); }
  venueMood = typeof v === "number" ? v : v === "lido" ? 1 : v === "stadium" || v === "space" ? 2 : 0;
  hall.visible = v === "indoor"; applyMood();
  if (v === "indoor") { cozyDeco.visible = false; scene.background = new THREE.Color(0xd8e4ee); scene.fog = new THREE.Fog(0xd8e4ee, 50, 120); hemi.intensity = 1.5; }
}
function setupPool(def) {
  clearModels(); clearOcean(); clearFun(); showWorld("pool");
  setVenue(def.night ? 2 : def.meet != null ? MEETS[def.meet].venue : 0);
  race = { def, kind: def.kind, train: def.train, laps: def.laps, total: def.dist || def.laps.length * POOL_LEN, T: -rnd(1.8, 2.7), phase: "marks", sw: [], penalty: 0, finished: 0, startShown: false, lastAI: null };
  P = newP();
  const relay = def.kind === "relay", myLane = def.myLane != null ? def.myLane : 3, rivalLanes = [4, 2, 5, 1, 6, 0, 7];
  const mkEnt = (id, name, lane, isMe, looks) => {
    const e = { id, name, lane, isMe, mods: looks.map(l => addModel(l)), lap: 0, leg: 0, dist: 0, v: 0, st: "", stT: 0, time: null, fwd: 1, x: laneX(lane), wild: 1, wildT: 0, phaseRate: 0, lastSplash: 0 };
    e.model = e.mods[0]; for (let i = 1; i < e.mods.length; i++) e.mods[i].g.visible = false; return e;
  };
  const RM = def.relayMe, meLooks = RM ? RM.looks : relay ? [myLook(), ...TEAM.map(t => rivalLook(t.id, t.cap))] : [myLook()];
  const me = race.me = mkEnt("you", "You", myLane, true, meLooks); me.names = RM ? RM.names : relay ? ["You", ...TEAM.map(t => t.name)] : ["You"];
  if (RM) { me.pace = RM.pace; me.pers = "steady"; me.react = rnd(0.15, 0.3); }
  me.team = def.myTeam || null; race.sw.push(me);
  const pace = MEET_PACE[def.meet || 0] * (!def.seasonMeet && !def.train && (def.kind === "pool" || def.kind === "relay") ? CAREER_K : 1);
  if (def.field) { const mix = def.laps.reduce((a, s) => a + STROKE_PACE[s], 0) / def.laps.length;
    for (const f of def.field) { const e = mkEnt(f.id, f.name, f.lane, false, f.looks || [f.look]); if (f.names) e.names = f.names; e.team = f.team; e.seed = f.seed; e.pers = f.pers; e.pace = f.pace / mix * DF().rival; e.react = rnd(0.14, 0.32); race.sw.push(e); } }
  (def.field ? [] : def.rivals || []).forEach((rid, i) => {
    const R = RIVALS[rid] || ANIMALS[rid]; const looks = [rivalLook(rid, R.cap)];
    if (ANIMALS[rid]) { const e = { id: rid, name: R.name, lane: rivalLanes[i], isMe: false, mods: [addAnimal(rid)], lap: 0, leg: 0, dist: 0, v: 0, st: "", stT: 0, time: null, fwd: 1, x: laneX(rivalLanes[i]), wild: 1, wildT: 0, lastSplash: 0, animal: true, trickT: rnd(4, 7) };
      e.model = e.mods[0]; e.pers = R.pers; e.pace = pace * rivalScale(def.meet) * (rid === def.star ? 1.03 : rnd(0.93, 0.97)); e.react = R.pers === "rocket" ? 0.08 : rnd(0.15, 0.3); race.sw.push(e); return; }
    if (relay) for (let k = 1; k < 4; k++) looks.push(rivalLook(rid + k, [0xffffff, 0x222222, R.cap][k - 1]));
    const e = mkEnt(rid, R.name, rivalLanes[i], false, looks); e.pers = R.pers; e.pace = (def.agePace || pace) * rivalScale(def.meet) * (def.stageMul || 1) * [1.02, 1.0, 0.98, 0.96, 0.94][i] * rnd(0.985, 1.015); e.react = e.pers === "rocket" ? rnd(0.1, 0.18) : rnd(0.15, 0.32);
    if (def.kind !== "relay" && (window.__fsChance != null ? Math.random() < window.__fsChance : (window.__dqForce === "fs" ? i === 0 : Math.random() < FOUL_BASE.fs * (CARELESS[e.pers] || 1) * ({ easy: 1, normal: 0.8, hard: 0.6 }[save.diff] || 1)))) { e.react = -rnd(0.15, 0.35); e.dq = FOUL_TXT.fs; e.fsPending = true; }
    race.sw.push(e);
  });
  for (const e of race.sw) resetLeg(e, 0);
  if (RM && def.myLeg > 0) P.started = true;   // a teammate swims first
  if (def.seasonMeet) seasonPrep(P, def);
  if (def.wild) setupWild();
  SFX.ambient("crowd");
  updateBoard(true);
}
// relays: legs can be several lengths (4×50), and at meets you swim one leg while teammates swim the others
const relLL = () => (race && race.def.legLen) || 1;
const relLegs = () => race.laps.length / relLL();
const legEndLap = e => race.kind === "relay" && (e.lap + 1) % relLL() === 0;
const aiLeg = e => !e.isMe || (race.kind === "relay" && race.def.myLeg != null && e.leg !== race.def.myLeg);
function resetLeg(e, leg) {
  e.leg = leg; e.lap = leg * relLL(); e.model.g.visible = false; e.model = e.mods[Math.min(leg, e.mods.length - 1)]; e.model.g.visible = true;
  e.fwd = e.lap % 2 ? -1 : 1; const backStart = race.laps[e.lap] === "back";
  e.st = backStart ? "wall" : "block"; e.stT = 0; e.dist = e.lap * POOL_LEN + (backStart ? 0.4 : 0); e.v = 0; e.model.phase = 0;
  if (e.isMe && !aiLeg(e)) { P.idx = 0; P.lastT = null; P.strokes = 0; P.breathDue = false; P.combo = null; P.phaseT = 0; P.pushQ = 0; }
}
function startSwimmer(e, react) {
  if (e.st !== "block" && e.st !== "wall" && e.st !== "xchg") return;
  react = Math.max(0, react);
  const v0 = clamp(2.7 - react * 2.2, 1.3, 2.7) * (e.isMe ? (1 + save.stats.tec * 0.01) : 1);
  if (e.st === "xchg") { e.st = "block"; }
  if (race.laps[e.lap] === "back" && e.st === "wall") { e.st = "swim"; e.v = v0 * 0.8; e.dist = e.lap * POOL_LEN + 0.4; const p = e.model.g.position; splash(p.x, 0, p.z, 18, 2, 2.5); SFX.splash(1); }
  else { e.st = "dive"; e.stT = 0; e.v0 = v0; }
  if (e.isMe) { P.started = true; if (P.react == null) P.react = react; if (react < 0.25) toast("⚡ Lightning start! (" + react.toFixed(2) + " s)"); }
}
// ---------------- rivals follow the same rules: rare fouls, more for careless rivals and under pressure ----------------
const CARELESS = { wild: 2, rocket: 1.5, steady: 0.45, closer: 1, turner: 0.8, otter: 1, turtle: 0.45, tricky: 1.5 };
const FOUL_BASE = { fs: 0.015, wall: 0.012, finish: 0.015, relay: 0.02, ring: 0.015, team: 0.006 };
const FOUL_TXT = { fs: "False start — dived before the beep", wall: "Breaststroke/butterfly turn without a two-hand touch", finish: "One-hand finish in breaststroke/butterfly", relay: "Early relay takeover", ring: "Missed a buoy", team: "Early relay takeover" };
function underPressure(e) { if (!race || !race.sw) return false; const lastLen = race.laps && e.lap >= race.laps.length - 1; const close = race.sw.some(o => o !== e && o.st === "swim" && Math.abs((o.dist || 0) - (e.dist || 0)) < 1); return lastLen || close; }
function rivalFoul(e, kind, pressure) {
  if (!e || e.dq || (e.isMe && kind !== "team")) return false;
  let p = FOUL_BASE[kind] * (CARELESS[e.pers] || 1) * (pressure ? 1.8 : 1) * ({ easy: 1, normal: 0.8, hard: 0.6 }[save.diff] || 1);
  if (window.__dqForce === kind) p = 1; else if (window.__dqForce === "none") p = 0;
  if (Math.random() >= p) return false;
  e.dq = FOUL_TXT[kind]; dqShow(e); return true;
}
function dqShow(e) {
  try { SFX.whistle(); } catch (x) {}
  if (e.isMe) { msg("🚩 DISQUALIFIED", 2.2, e.dq); return; }
  toast("🚩 " + e.name + " — DQ: " + e.dq);
  if (typeof emote === "function" && e.model) { emote("🚩", e.model); const b = emoBubbles[emoBubbles.length - 1]; if (b) { b.t = 9999; b.d.textContent = "🚩 DQ"; b.d.classList.add("dqTag"); } }
}
function markSplit(e) { (e.splits || (e.splits = [])).push(race.T); }
function beginTurn(e, pushV) { e.st = "flip"; e.stT = 0; e.flipFrom = e.dist; e.pushV = pushV; }
function finishLeg(e) {
  markSplit(e); const T = race.T, last = race.kind !== "relay" || e.leg >= relLegs() - 1;
  if (last) {
    e.st = "fin"; e.time = T + (e.isMe ? race.penalty : 0); race.finished++; e.place = race.finished; e.dist = race.total;
    const p = e.model.g.position; splash(p.x, 0.1, p.z, 30, 2.5, 3); ripple(p.x, 0, p.z, 1.6); SFX.splash(1);
    if (e.isMe) { msg(e.place <= 3 ? ["🥇 1st!", "🥈 2nd!", "🥉 3rd!"][e.place - 1] : ord(e.place), 2.2, fmt(e.time) + " s"); SFX.cheer(); crowd.hype = 1; if (venueMood === 2 || race.def.night) fireworksShow(e.place === 1 ? 8 : 4); }
    if (!e.isMe) { race.lastAI = T; if (TWO_HAND(race.laps[Math.min(e.lap, race.laps.length - 1)])) rivalFoul(e, "finish", underPressure(e)); }
    return;
  }
  // relay exchange
  e.touchT = T; const nextLeg = e.leg + 1; const prev = e.model; prev.restAt = { x: prev.g.position.x, z: prev.g.position.z, until: T + 2.5 };
  resetLeg(e, nextLeg); e.st = "xchg";
  if (e.isMe && !aiLeg(e)) {
    if (P.early) { P.early = false; race.penalty += 1; startSwimmer(e, 0); }
    else msg("↩ GO!", 0.8, e.names[nextLeg] + " — dive now!");
    if (Math.random() < (window.__dqForce === "team" ? 1 : FOUL_BASE.team * ({ easy: 0.5, normal: 1, hard: 1 }[save.diff] || 1)) && !e.dq && window.__dqForce !== "none") { e.dq = FOUL_TXT.team + " by " + e.names[nextLeg]; dqShow(e); }
  } else { e.xReact = T + rnd(0.12, 0.4); if (e.isMe) { if (Math.random() < FOUL_BASE.relay * 0.5 && window.__dqForce !== "none" && !e.dq) { e.dq = FOUL_TXT.relay + " by " + e.names[nextLeg]; dqShow(e); } } else if (rivalFoul(e, "relay", underPressure(e))) e.xReact = T - 0.1; }
}
function poolPos(e) {
  const lap = clamp(Math.floor(e.dist / POOL_LEN), 0, race.laps.length - 1), s = e.dist - lap * POOL_LEN;
  return lap % 2 === 0 ? s : POOL_LEN - s;
}
function updateSwimmerPool(e, dt) {
  const T = race.T, m = e.model, g = m.g, stroke = race.laps[Math.min(e.lap, race.laps.length - 1)], ST = STROKES[stroke];
  e.stT += dt;
  // --- AI decisions ---
  if (aiLeg(e)) {
    if ((e.st === "block" || e.st === "wall") && T >= e.react) { if (e.fsPending) { e.fsPending = false; dqShow(e); } startSwimmer(e, e.react); }
    if (e.st === "xchg" && T >= e.xReact) startSwimmer(e, T - e.touchT);
    if (e.st === "swim") {
      if (e.pers === "wild" && (e.wildT -= dt) <= 0) { e.wild = rnd(0.92, 1.08); e.wildT = rnd(1.2, 2.5); }
      const target = e.pace * STROKE_PACE[stroke] * persFactor(e, e.dist / race.total) * (e.boost > 0 ? 1.25 : 1);
      e.v += (target - e.v) * Math.min(1, dt * 0.9);
      if (e.pers === "tricky") { if (m.trick > 0) { m.trick -= dt; e.v *= 1 - dt * 2.2; if (m.trick <= 0) splash(e.x, 0.2, g.position.z, 20, 2, 3); } else if ((e.trickT -= dt) <= 0 && race.total - e.dist > 6) { m.trick = 1.1; e.trickT = rnd(5, 8); } }
      const wall = (e.lap + 1) * POOL_LEN;
      if (e.lap < race.laps.length - 1 && !legEndLap(e) && wall - e.dist < 1.0) { if (TWO_HAND(stroke) && (!window.__dqForce || window.__dqForce === "wall" ? true : true)) rivalFoul(e, "wall", underPressure(e)); beginTurn(e, 1.95 + (e.pers === "turner" ? 0.4 : 0) + rnd(-0.1, 0.1)); }
    }
  } else if (e.st === "swim") {
    const md = mods(); P.stam = Math.min(1, P.stam + md.regen * dt);
    const dv = Math.min(P.pushQ, P.pushQ * dt / 0.1 + 0.0001); e.v += dv; P.pushQ -= dv;
    if (!race.slow) e.v -= e.v * DRAG * dt;
    if (race.wild) wildPlayerPhys(e, dt);
    if (SIMPLE()) { if (held.B && (P.lastT == null || T - P.lastT >= beatLen() * 1.0)) simpleStroke(T, true); }
    if (P.combo && T - P.combo.t > 0.16) { P.combo = null; strokeInHalf(); }
  }
  // --- movement by state ---
  const lane = e.x; let z, y = 0, mode = "swim", extra = 0, heading;
  if (e.st === "block" || e.st === "xchg") {
    const atEnd = e.fwd > 0 ? -0.55 : POOL_LEN + 0.55; z = atEnd; y = 0.82; mode = T > -1.5 || e.st === "xchg" ? "ready" : "stand"; heading = e.fwd > 0 ? 0 : Math.PI;
  } else if (e.st === "wall") {
    z = e.fwd > 0 ? 0.45 : POOL_LEN - 0.45; mode = "swim"; heading = e.fwd > 0 ? 0 : Math.PI; m.phase = 0;
  } else if (e.st === "dive") {
    const k = Math.min(1, e.stT / 0.5); const z0 = e.fwd > 0 ? -0.3 : POOL_LEN + 0.3, z1 = e.fwd > 0 ? 3.4 : POOL_LEN - 3.4;
    z = z0 + (z1 - z0) * k; y = 1.0 + Math.sin(k * Math.PI) * 0.7 - k * 1.25; mode = "dive"; extra = k; heading = e.fwd > 0 ? 0 : Math.PI;
    if (k >= 1) { e.st = "swim"; e.dist = e.lap * POOL_LEN + 3.4; e.v = e.v0; const p = g.position; splash(p.x, 0, p.z, 26, 2.4, 3); ripple(p.x, 0, p.z, 1.4); SFX.splash(1.2); }
  } else if (e.st === "flip") {
    const k = Math.min(1, e.stT / 0.42); const wall = (e.lap + 1) * POOL_LEN; e.dist = e.flipFrom + (wall - 0.05 - e.flipFrom) * k;
    mode = "flip"; extra = k; z = poolPos(e); heading = (e.lap % 2 === 0) ? 0 : Math.PI;
    if (k >= 1) { markSplit(e); e.lap++; e.dist = wall + 0.05; e.v = e.pushV; e.st = "swim"; const p = g.position; splash(p.x, 0, p.z, 14, 1.8, 2); ripple(p.x, 0, p.z, 1.2); if (e.isMe) { P.idx = 0; P.lastT = null; P.combo = null; P.turnTry = 0; P.breathDue = false; if (race.laps[e.lap] !== race.laps[e.lap - 1]) msg(STROKES[race.laps[e.lap]].emoji + " " + STROKES[race.laps[e.lap]].name + "!", 1.1, STROKES[race.laps[e.lap]].tip); } }
  } else if (e.st === "touch") {
    z = poolPos(e); mode = "tread";
    if (e.stT > 0.8) { e.lap++; e.dist = e.lap * POOL_LEN + 0.05; e.v = e.legal ? 1.95 * mods().turn : 1.25; e.legal = false; e.st = "swim"; if (e.isMe) { P.idx = 0; P.lastT = null; P.breathDue = false; } }
  } else if (e.st === "fin") { z = poolPos(e); mode = "tread"; heading = (e.lap % 2 === 0) ? Math.PI : 0; }
  if (e.st === "swim") {
    e.dist += e.v * dt;
    const wall = (e.lap + 1) * POOL_LEN;
    if (e.dist >= wall) {
      const W = e.isMe ? wallInfo(e) : null;
      if (e.isMe && W.two && P.wallDone !== e.lap) foul(W.end ? "Finish " + STROKES[W.stroke].name.toLowerCase() + " with a TWO-HAND touch" : "One-hand touch — " + STROKES[W.stroke].name.toLowerCase() + " turns need TWO hands");
      if (e.lap >= race.laps.length - 1 || legEndLap(e)) { e.dist = wall; finishLeg(e); }
      else if (e.isMe && !aiLeg(e)) { markSplit(e); e.dist = wall - 0.02; e.st = "touch"; e.stT = 0; if (!W.two) { qual("BUMP! Flip a bit earlier", "#e0574a"); SFX.bad(); } }
      else beginTurn(e, 1.9);
    }
    if (race.def.dist && e.dist >= race.def.dist && e.st === "swim") finishLeg(e);
    z = z == null ? poolPos(e) : z; heading = (e.lap % 2 === 0) ? 0 : Math.PI;
    // stroke animation
    // your arms move continuously at the stroke's tempo: each tap's pull is spread over the time to the next stroke (faster taps = faster arms)
    // your arms: each press sweeps an arm (or both, in fly and breast) through one stroke; no press = glide with a kick
    if (e.isMe && !aiLeg(e)) { const AP = m.armPh || (m.armPh = { L: 0, R: 0 }), AT = m.armT || (m.armT = { L: 0, R: 0 }), both = stroke === "fly" || stroke === "breast", rate = TAU / Math.max(0.2, beatLen() * (both ? 1 : 2)) * 1.3;
      for (const k of ["L", "R"]) AP[k] += Math.min(Math.max(0, AT[k] - AP[k]), rate * dt); m.phase = AP.L; }
    else { if (m.armPh) m.armPh = null; const rate = (stroke === "fly" ? TAU : Math.PI) / ST.beat * (0.9 + ((e.lane || 0) % 3) * 0.06); m.phase += rate * dt;
      const n = Math.floor(m.phase / Math.PI); if (n !== e.lastSplash) { e.lastSplash = n; splash(lane + rnd(-0.3, 0.3), 0.05, (z == null ? 0 : z) + (heading ? -0.7 : 0.7), 6, 1.4, 2); } }
    if (Math.random() < dt * 6) ripple(lane, 0, z, 0.6);
  }
  if (z == null) z = poolPos(e);
  if (heading == null) heading = e.fwd > 0 ? 0 : Math.PI;
  g.position.set(lane, y - (e.isMe && P.duck > 0 ? 0.45 : (e.duckT || 0) > 0 && race.tidal ? 0.45 : 0), z); g.rotation.set(0, heading, 0);
  if (m.tumble) { poseSwimmer(m, stroke, "swim", tWorld + e.lane, dt); applyTumble(m, dt); return; }
  poseSwimmer(m, stroke, mode, tWorld + e.lane, dt, extra);
  // swimmers who finished a relay leg rest at the wall, then leave
  for (const o of e.mods) if (o !== m && o.restAt) {
    if (T < o.restAt.until) { o.g.visible = true; o.g.position.set(o.restAt.x, 0, o.restAt.z); poseSwimmer(o, "free", "tread", tWorld, dt); }
    else { o.g.visible = false; o.restAt = null; }
  }
  // the next relay swimmer waits on the block
  if (race.kind === "relay" && e.leg < relLegs() - 1) {
    const nx = e.mods[e.leg + 1]; if (nx && !nx.restAt) { nx.g.visible = true; const f = ((e.leg + 1) * relLL()) % 2 ? -1 : 1; nx.g.position.set(lane, 0.82, f > 0 ? -0.55 : POOL_LEN + 0.55); nx.g.rotation.set(0, f > 0 ? 0 : Math.PI, 0); poseSwimmer(nx, "free", (e.leg + 1) * relLL() * POOL_LEN - e.dist < 6 ? "ready" : "stand", tWorld + e.lane, dt); }
  }
}
function strokeInHalf() { const st = STROKES[curStroke()]; P.flow *= 0.6; P.sloppy++; qual(...QTXT.half); SFX.bad(); P.idx++; P.lastT = race.T; commitStroke("half", st, mods(), "LR"); }
function updatePool(dt) {
  const T0 = race.T; race.T += dt; const T = race.T;
  if (T0 < -1.4 && T >= -1.4 && race.kind !== "train") msg("Take your marks…", 1.2, "");
  if (T0 < 0 && T >= 0) { SFX.beep(true); msg(race.train === "sta" ? "KICK!" : "GO!", 0.8, ""); race.phase = "swim"; if (race.train === "sta") race.kickEnd = 10; }
  if (race.train === "sta") { updateKick(dt); return; }
  // player auto-starts if they wait too long (or false-started)
  const me = race.me;
  if (!P.started && T >= 0) {
    if (P.falseStart && T >= DF().falseT) { P.started = true; startSwimmer(me, DF().falseT + 0.2); }
    else if (T >= 1.6) { P.started = true; startSwimmer(me, 1.6); msg("Late start!", 0.9, SIMPLE() ? "Tap ↑ right after the BEEP to dive" : "Press Space (↩ GO) right after the beep"); }
  }
  if (race.kind === "relay" && me.st === "xchg" && !aiLeg(me) && T - me.touchT > (SIMPLE() ? 0.35 : 1.5)) startSwimmer(me, SIMPLE() ? 0.35 : 1.5);
  for (const e of race.sw) updateSwimmerPool(e, dt);
  if (race.wild) wildTick(dt);
  photoTick(dt, race.slow > 0 ? dt / 0.3 : dt);
  // tempo drill ends after 20 strokes
  if (race.train === "tec" && race.phase !== "done" && (P.perfect + P.good + P.sloppy >= 20 || me.dist > 23.5)) { me.st = "fin"; me.time = T; race.phase = "done"; endRace(); return; }
  const anyAI = race.sw.some(e => !e.isMe);
  const allAIdone = race.sw.every(e => e.isMe || e.st === "fin");
  if (race.phase !== "done") {
    // everyone swims their whole distance: after you touch, the others still finish their lengths (sped up so you don't wait long)
    if (me.st === "fin" && !allAIdone && T - me.time > 1.5 && (race.ff || 1) < 4 && race.kind === "pool") { race.ff = 4; if (!race.waitMsg) { race.waitMsg = 1; msg("⏩ Waiting for the others…", 1.6, "everyone swims every length"); } }
    if (me.st === "fin" && (allAIdone || T - me.time > 240)) { race.phase = "done"; setTimeout(() => { if (race && race.phase === "done") endRace(); }, simMode ? 0 : 1600); if (simMode) endRace(); }
    else if (anyAI && allAIdone && me.st !== "fin" && T - race.lastAI > 6 && (me.v < 0.35 || T - race.lastAI > 90)) { race.phase = "done"; me.dnf = true; endRace(); }
    else if (!anyAI && me.st !== "fin" && T > 40) { race.phase = "done"; me.dnf = true; endRace(); }
  }
  crowd.hype = Math.max(0, crowd.hype - dt * 0.3) + (race.phase === "swim" ? dt * 0.08 : 0) + (race.total - me.dist < 10 && me.st === "swim" ? dt * 0.6 : 0); crowd.hype = Math.min(1, crowd.hype);
  SFX.crowdLevel(crowd.hype);
  if ((race.boardT = (race.boardT || 0) - dt) <= 0) { race.boardT = 0.25; updateBoard(); }
}
function updateKick(dt) {
  const me = race.me, m = me.model, T = race.T;
  m.kick += dt * 2; me.v += (P.kicks / Math.max(0.5, T) * 0.12 - me.v) * dt * 2;
  if (T > 0) me.dist += Math.max(0, me.v) * dt;
  m.g.position.set(me.x, 0, 1 + me.dist); m.g.rotation.set(0, 0, 0); poseSwimmer(m, "free", "board", tWorld, dt);
  if (T >= 0 && T < race.kickEnd) $("clock").textContent = (race.kickEnd - T).toFixed(1) + " s";
  if (T >= race.kickEnd && race.phase !== "done") { race.phase = "done"; me.st = "fin"; me.time = T; SFX.whistle(); endRace(); }
}
function updateBoard(clear) {
  const c = board.canvas, g = c.getContext("2d"), cz = THEME === "cozy";
  g.fillStyle = cz ? "#0b1a3a" : "#050818"; g.fillRect(0, 0, 512, 340);
  g.font = "bold 26px Trebuchet MS"; g.fillStyle = cz ? "#ffd23a" : "#22e4ff"; g.textAlign = "left";
  const lapsOn = race && race.laps && race.kind !== "ocean" && race.laps.length > 1;
  g.fillText((race && race.def.title || "SPLASH DASH").toUpperCase().slice(0, lapsOn ? 22 : 30), 16, 32);
  if (lapsOn) { const lead = race.sw.reduce((a, e) => Math.max(a, e.time != null ? race.laps.length : Math.min(race.laps.length, (e.lap || 0) + 1)), 1); g.textAlign = "right"; g.font = "bold 20px Trebuchet MS"; g.fillText("LAP " + lead + "/" + race.laps.length, 496, 32); g.textAlign = "left"; }
  if (race && race.kind !== "ocean") {
    const list = race.sw.slice().sort((a, b) => (!!a.dq - !!b.dq) || ((a.time != null) - (b.time != null) ? (b.time != null) - (a.time != null) : a.time != null ? a.time - b.time : b.dist - a.dist));
    g.font = "bold 22px Trebuchet MS";
    list.forEach((e, i) => { const y = 62 + i * 33; g.fillStyle = e.dq ? "#ff5a5a" : e.isMe ? (cz ? "#ff9a5a" : "#ff4fd8") : "#e8f4ff";
      g.fillText((i + 1) + " L" + (e.lane + 1) + " " + e.name.toUpperCase().slice(0, 15) + (e.team ? " " + e.team : ""), 16, y); g.textAlign = "right"; const sp = e.splits && e.splits.length ? e.splits[e.splits.length - 1] : null; g.fillText(e.dq ? "DQ" : e.time != null ? fmt(e.time) : sp != null ? "⏱" + fmt(sp) : race.T > 0 ? race.T.toFixed(1) : "", 496, y); g.textAlign = "left"; });
    const me = race.me; if (me && me.splits && me.splits.length && race.laps && race.laps.length > 1) { g.font = "bold 17px Trebuchet MS"; g.fillStyle = cz ? "#ff9a5a" : "#ff4fd8"; g.fillText("SPLITS: " + me.splits.slice(0, 8).map((s, i) => fmt(s - (i ? me.splits[i - 1] : 0))).join(" · "), 16, 330); }
  }
  board.tex.needsUpdate = true;
}

// ---------------- ocean ----------------
function setupOcean(def) {
  clearModels(); clearOcean(); showWorld("ocean");
  const C = OCEANS[def.ocean], r = rng(C.seed), cz = THEME === "cozy"; seaWave = C.waves;
  race = { def, kind: "ocean", laps: ["free"], T: -rnd(1.8, 2.6), phase: "marks", sw: [], rings: [], jellies: [], shells: [], dolphins: [], currents: [], penalty: 0, finished: 0, dolT: 6, lastAI: null };
  P = newP();
  let x = 0, z = 0, h = 0;
  for (let i = 0; i < C.rings; i++) {
    h += (r() * 2 - 1) * C.turn * Math.PI / 180; const step = 20 + r() * 6; x += Math.sin(h) * step; z += Math.cos(h) * step;
    const last = i === C.rings - 1, mesh = oAdd(new THREE.Mesh(ringGeo, ringMat)); mesh.position.set(x, 0.7, z); mesh.rotation.y = h; if (last) mesh.scale.setScalar(1.35);
    if (last) { const flag = oAdd(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(64, 32, (g) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 4; b++) { g.fillStyle = (a + b) % 2 ? "#222" : "#fff"; g.fillRect(a * 8, b * 8, 8, 8); } }) })));
      flag.position.set(x, 4.6, z); flag.rotation.y = h; const pole = oAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4), M.dark)); pole.position.set(x - Math.cos(h) * 1.3, 2.2, z + Math.sin(h) * 1.3); flag.position.x = pole.position.x - Math.cos(h) * 1.2; flag.position.z = pole.position.z + Math.sin(h) * 1.2; }
    race.rings.push({ x, z, h, mesh });
  }
  const seg = i => { const a = i ? race.rings[i - 1] : { x: 0, z: 0 }, b = race.rings[i]; return { a, b }; };
  const nearRing = (px, pz) => race.rings.some(R => Math.hypot(R.x - px, R.z - pz) < 5) || Math.hypot(px, pz) < 6;
  for (let i = 0; i < C.jellies; i++) {
    let px, pz, tries = 0; do { const s = seg(1 + ((r() * (C.rings - 1)) | 0)), k = r(); const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, L = Math.hypot(dx, dz), off = (r() * 2 - 1) * 5; px = s.a.x + dx * k - dz / L * off; pz = s.a.z + dz * k + dx / L * off; } while (nearRing(px, pz) && ++tries < 12);
    const sp = oAdd(sprite("jelly", 2.2, THEME)); sp.position.set(px, 0.6, pz); race.jellies.push({ ax: px, az: pz, x: px, z: pz, ph: r() * 6, sp });
  }
  for (let i = 0; i < C.rings; i++) for (let j = 0; j < 2; j++) {
    const s = seg(i), k = 0.25 + j * 0.45, dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, L = Math.hypot(dx, dz), off = (r() * 2 - 1) * 4;
    const px = s.a.x + dx * k - dz / L * off, pz = s.a.z + dz * k + dx / L * off; const sp = oAdd(sprite("shell", 1.1, THEME)); sp.position.set(px, 0.45, pz); race.shells.push({ x: px, z: pz, sp, got: false });
  }
  for (let i = 0; i < 40; i++) { const s = seg((r() * C.rings) | 0), k = r(), off = (r() < 0.5 ? -1 : 1) * (6 + r() * 14); const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, L = Math.hypot(dx, dz) || 1; const sp = oAdd(sprite("coral", 4 + r() * 3, THEME)); sp.position.set(s.a.x + dx * k - dz / L * off, -4.6, s.a.z + dz * k + dx / L * off); sp.material.opacity = 0.75; }
  const cx = race.rings.reduce((a, R) => a + R.x, 0) / C.rings, czz = race.rings.reduce((a, R) => a + R.z, 0) / C.rings;
  if (C.lake) { const rock = new THREE.MeshStandardMaterial({ color: 0x7a8a9a, flatShading: true }), snow = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r() * 0.3, d = 120 + r() * 40, h = 40 + r() * 35; const mt = oAdd(new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 7), rock)); mt.position.set(cx + Math.sin(a) * d, h / 2 - 6, czz + Math.cos(a) * d); const cap = oAdd(new THREE.Mesh(new THREE.ConeGeometry(h * 0.27, h * 0.33, 7), snow)); cap.position.set(mt.position.x, h - 6 - h * 0.165, mt.position.z); }
    M.sea.color.setHex(0x9ae8d8); }
  else for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + r(), d = 110 + r() * 40; const sp = oAdd(sprite(cz ? "palm" : "rock", 26 + r() * 10, THEME)); sp.position.set(cx + Math.sin(a) * d, cz ? 8 : 18, czz + Math.cos(a) * d); }
  for (let i = 0; i < C.currents; i++) {
    const s = seg(1 + ((r() * (C.rings - 1)) | 0)), dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, L = Math.hypot(dx, dz);
    const off = (r() * 2 - 1) * 4, px = (s.a.x + s.b.x) / 2 - dz / L * off, pz = (s.a.z + s.b.z) / 2 + dx / L * off;
    const along = Math.atan2(dx, dz) + (r() < 0.5 ? 0 : Math.PI) + (r() * 2 - 1) * 1.0, rad = 6 + r() * 3, str = (1.2 + r() * 0.9) * (def.ocean === "storm" ? 1.3 : 1);
    const tex = currentTex.clone(); tex.needsUpdate = true; tex.repeat.set(2, 2);
    const mesh = oAdd(new THREE.Mesh(new THREE.CircleGeometry(rad, 28), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false, color: cz ? 0xbff4ff : 0x22e4ff })));
    mesh.rotation.set(-Math.PI / 2, 0, along + Math.PI); mesh.position.set(px, 0.35, pz); mesh.renderOrder = 3;
    race.currents.push({ x: px, z: pz, r: rad, dx: Math.sin(along) * str, dz: Math.cos(along) * str, tex, mesh });
  }
  // swimmers
  const mk = (id, name, x0, isMe, look) => { const m = addModel(look); return { id, name, isMe, model: m, mods: [m], x: x0, z: -2, h: Math.atan2(race.rings[0].x - x0, race.rings[0].z + 2), v: 0, ring: 0, st: "wall", time: null, wild: 1, wildT: 0 }; };
  const me = race.me = mk("you", "You", 0, true, myLook()); race.sw.push(me);
  const pace = MEET_PACE[def.meet || 0] * OCEAN_K * (C.lake ? 0.86 : 1);
  (def.rivals || []).forEach((rid, i) => { const R = RIVALS[rid]; const e = mk(rid, R.name, [-2.6, 2.6, 5.2][i], false, rivalLook(rid, R.cap)); e.pers = R.pers; e.pace = pace * rivalScale(def.meet) * [1.0, 0.97, 0.94][i] * rnd(0.98, 1.02); e.react = rnd(0.15, 0.35); race.sw.push(e); });
  for (const bx of [-8, 8]) { const sp = oAdd(sprite("buoy", 1.8, THEME)); sp.position.set(bx, 0.7, -1.5); }
  arrow.visible = true; SFX.ambient("sea"); updateRings();
}
function updateRings() { race.rings.forEach((R, i) => { R.mesh.material = i < race.me.ring ? ringDoneMat : i === race.me.ring ? ringNextMat : ringMat; }); }
function updateOcean(dt) {
  const T0 = race.T; race.T += dt; const T = race.T, me = race.me;
  if (T0 < -1.4 && T >= -1.4) msg("Ready…", 1.2, "");
  if (T0 < 0 && T >= 0) { SFX.beep(true); msg("GO!", 0.8, ""); race.phase = "swim"; }
  if (!P.started && T >= 0 && SIMPLE() && (T >= 1.6 || (P.falseStart && T >= 0.3))) { P.started = true; P.react = T; }
  if (!P.started && T >= 0 && !SIMPLE()) { if (P.falseStart && T >= DF().falseT) { P.started = true; me.st = "swim"; me.v = 2; } else if (T >= 1.6) { P.started = true; me.st = "swim"; me.v = 1.5; msg("Late start!", 0.9, "Press Space (↩ GO) right after the beep"); } }
  if (P.started && me.st === "wall") { me.st = "swim"; me.v = clamp(2.7 - T * 2.2, 1.3, 2.7) * 1.4; splash(me.x, 0, me.z, 18, 2, 2.5); SFX.splash(1); }
  const md = mods();
  for (const e of race.sw) {
    const m = e.model;
    if (e.st === "fin") { poseSwimmer(m, "free", "tread", tWorld, dt); m.g.position.y = waveH(e.x, e.z, tWorld) - 0.1; continue; }
    if (!e.isMe && e.st === "wall" && T >= e.react) { e.st = "swim"; e.v = 3; }
    if (e.st === "swim") {
      const R = race.rings[e.ring];
      if (e.isMe) {
        const steer = (held.L ? -1 : 0) + (held.R ? 1 : 0); e.h -= steer * 1.7 * dt;   // left key turns left (towards -x when facing +z)
        P.stam = Math.min(1, P.stam + md.regen * dt);
        if (SIMPLE() && held.B && (P.lastT == null || T - P.lastT >= beatLen() * 1.25)) simpleStroke(T, true);
        const dv = Math.min(P.pushQ, P.pushQ * dt / 0.1 + 0.0001); e.v += dv; P.pushQ -= dv; e.v -= e.v * DRAG * dt;
        if (P.boost > 0) { P.boost -= dt; e.v = Math.min(e.v + 4 * dt, 6.2); }
        P.invul -= dt;
      } else {
        if (e.pers === "wild" && (e.wildT -= dt) <= 0) { e.wild = rnd(0.92, 1.08); e.wildT = rnd(1.2, 2.5); }
        // aim at the ring, leaning into any current like a real swimmer (skill depends on personality)
        let want = Math.atan2(R.x - e.x, R.z - e.z); const skill = e.boss ? 0.9 : ({ steady: 0.9, turner: 0.75, closer: 0.7, rocket: 0.5, wild: 0.3 }[e.pers] || 0.6);
        for (const c of race.currents) if (Math.hypot(e.x - c.x, e.z - c.z) < c.r + 2) { const sp = Math.max(1, e.v), dx = Math.sin(want) * sp - c.dx * skill, dz = Math.cos(want) * sp - c.dz * skill; want = Math.atan2(dx, dz); }
        e.h += clamp(angDiff(e.h, want), -1.6 * dt, 1.6 * dt);
        const target = e.pace * persFactor(e, e.ring / race.rings.length); e.v += (target - e.v) * Math.min(1, dt * 0.8);
        m.phase += Math.PI / STROKES.free.beat * clamp(e.v / (STROKES.free.vTarget * OCEAN_K * 0.85), 0.55, 1.3) * dt;
      }
      e.x += Math.sin(e.h) * e.v * dt; e.z += Math.cos(e.h) * e.v * dt;
      for (const c of race.currents) if (Math.hypot(e.x - c.x, e.z - c.z) < c.r) { e.x += c.dx * dt; e.z += c.dz * dt; e.inCurrent = true; }
      if (Math.hypot(R.x - e.x, R.z - e.z) < 2.7) {
        if (!e.isMe && !e.boss) rivalFoul(e, "ring", e.ring >= race.rings.length - 2);
        e.ring++;
        if (e.isMe) { SFX.ring(); splash(R.x, 0.5, R.z, 20, 2, 3); updateRings(); if (e.ring < race.rings.length) toast("⭕ Ring " + e.ring + " / " + race.rings.length); }
        if (e.ring >= race.rings.length) { e.st = "fin"; e.time = T + (e.isMe ? race.penalty : 0); race.finished++; e.place = race.finished; if (!e.isMe) race.lastAI = T; else { msg(e.place <= 3 ? ["🥇 1st!", "🥈 2nd!", "🥉 3rd!"][e.place - 1] : ord(e.place), 2.2, fmt(e.time) + " s"); SFX.cheer(); } }
      }
      if (e.isMe) { m.phase += (P.phaseT - m.phase) * Math.min(1, dt * 9) + dt * 0.6; P.phaseT = Math.max(P.phaseT, m.phase); }
      if (Math.random() < dt * 5) ripple(e.x, waveH(e.x, e.z, tWorld), e.z, 0.6);
    }
    m.g.position.set(e.x, waveH(e.x, e.z, tWorld) - 0.02, e.z); m.g.rotation.set(0, e.h, 0);
    poseSwimmer(m, "free", e.st === "wall" ? "tread" : "swim", tWorld, dt);
  }
  // jellyfish, shells, dolphins
  for (const j of race.jellies) {
    j.x = j.ax + Math.sin(tWorld * 0.35 + j.ph) * 2.2; j.z = j.az + Math.cos(tWorld * 0.27 + j.ph) * 1.6;
    j.sp.position.set(j.x, 0.7 + waveH(j.x, j.z, tWorld) + Math.sin(tWorld * 2 + j.ph) * 0.15, j.z);
    if (me.st === "swim" && P.invul <= 0 && Math.hypot(j.x - me.x, j.z - me.z) < 1.4) { P.invul = 1.6; me.v *= 0.3; P.stam = Math.max(0, P.stam - 0.15); msg("OUCH! Jellyfish!", 1, "Steer around them"); SFX.sting(); splash(me.x, 0.3, me.z, 12, 1.5, 2); }
  }
  for (const s of race.shells) if (!s.got) {
    s.sp.position.y = 0.45 + waveH(s.x, s.z, tWorld) + Math.sin(tWorld * 3 + s.x) * 0.1; s.sp.material.rotation = Math.sin(tWorld * 2 + s.z) * 0.2;
    if (me.st === "swim" && Math.hypot(s.x - me.x, s.z - me.z) < 1.7) { s.got = true; s.sp.visible = false; P.shells++; P.stam = Math.min(1, P.stam + 0.05); SFX.coin(); toast("🐚 Shell! +3 coins"); }
  }
  if (me.st === "swim" && (race.dolT -= dt) <= 0) {
    race.dolT = rnd(13, 19); const R = race.rings[Math.min(me.ring, race.rings.length - 1)], dir = Math.atan2(R.x - me.x, R.z - me.z), side = Math.random() < 0.5 ? -1 : 1;
    const sp = oAdd(sprite("dolphin", 3.2, THEME)); const d = { x: me.x + Math.sin(dir) * 14 + Math.cos(dir) * side * 3, z: me.z + Math.cos(dir) * 14 - Math.sin(dir) * side * 3, h: dir, t: 0, sp, used: false };
    race.dolphins.push(d); toast("🐬 Dolphins! Swim next to them for a boost");
  }
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  for (const d of race.dolphins) {
    d.t += dt; d.x += Math.sin(d.h) * 4.2 * dt; d.z += Math.cos(d.h) * 4.2 * dt; const leap = Math.max(0, Math.sin(d.t * 2.6));
    d.sp.position.set(d.x, waveH(d.x, d.z, tWorld) + leap * 1.8 + 0.6, d.z); d.sp.material.rotation = Math.cos(d.t * 2.6) * 0.5 * (leap > 0 ? 1 : 0);
    const face = Math.sin(d.h) * right.x + Math.cos(d.h) * right.z; d.sp.scale.x = (face >= 0 ? 1 : -1) * 3.2;
    if (leap > 0.9 && Math.random() < 0.3) splash(d.x, 0.2, d.z, 3, 1, 1.5);
    if (!d.used && me.st === "swim" && Math.hypot(d.x - me.x, d.z - me.z) < 3.8) { d.used = true; P.boost = 2.2; P.dolphins = (P.dolphins || 0) + 1; msg("🐬 DOLPHIN BOOST!", 1); SFX.dolphin(); }
    if (d.t > 10) { d.sp.visible = false; }
  }
  for (const c of race.currents) { c.tex.offset.y -= dt * 0.6; }
  // arrow to next ring
  const R = race.rings[Math.min(me.ring, race.rings.length - 1)]; arrow.position.set(me.x + Math.sin(me.h) * 2.6, 1.6 + Math.sin(tWorld * 4) * 0.12, me.z + Math.cos(me.h) * 2.6); arrow.rotation.set(0, Math.atan2(R.x - arrow.position.x, R.z - arrow.position.z), 0); arrow.visible = me.st !== "fin";
  if (race.boss) krakenTick(dt);
  updateSea(me.x, me.z, tWorld);
  // end conditions
  const allAI = race.sw.every(e => e.isMe || e.st === "fin");
  if (race.phase !== "done") {
    if (me.st === "fin" && (allAI || T - me.time > 4)) { race.phase = "done"; if (simMode) endRace(); else setTimeout(() => { if (race && race.phase === "done") endRace(); }, 1600); }
    else if (allAI && me.st !== "fin" && T - race.lastAI > 6 && (me.v < 0.6 || T - race.lastAI > 120)) { race.phase = "done"; me.dnf = true; endRace(); }
  }
  drawMini();
}
function drawMini() {
  const c = $("miniC"), g = c.getContext("2d"), me = race.me, S = 2.4, cz = THEME === "cozy";
  g.clearRect(0, 0, 300, 300); g.fillStyle = cz ? "#2fb8d8" : "#1a1050"; g.beginPath(); g.arc(150, 150, 150, 0, TAU); g.fill();
  g.save(); g.translate(150, 150);   // heading-up: forward is up, screen-right is right
  const fx = Math.sin(me.h), fz = Math.cos(me.h), rx = -Math.cos(me.h), rz = Math.sin(me.h);
  const pt = (x, z) => { const dx = x - me.x, dz = z - me.z; return [(dx * rx + dz * rz) * S, -(dx * fx + dz * fz) * S]; };
  for (const c2 of race.currents) { const [x, y] = pt(c2.x, c2.z); g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.arc(x, y, c2.r * S, 0, TAU); g.fill(); }
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 3; g.beginPath(); race.rings.forEach((R, i) => { const [x, y] = pt(R.x, R.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  race.rings.forEach((R, i) => { const [x, y] = pt(R.x, R.z); g.fillStyle = i < me.ring ? "#7ad08a" : i === me.ring ? "#ffe14a" : "#ff8a2a"; g.beginPath(); g.arc(x, y, i === me.ring ? 9 : 6, 0, TAU); g.fill(); });
  for (const j of race.jellies) { const [x, y] = pt(j.x, j.z); g.fillStyle = "#ff6ad0"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  for (const e of race.sw) if (!e.isMe) { const [x, y] = pt(e.x, e.z); g.fillStyle = hex((RIVALS[e.id] || ANIMALS[e.id] || { cap: 0x9a5ae0 }).cap); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.stroke(); }
  g.restore(); g.fillStyle = "#fff"; g.strokeStyle = "#1f3c7a"; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 134); g.lineTo(140, 160); g.lineTo(160, 160); g.closePath(); g.fill(); g.stroke();
}

// ---------------- race flow ----------------
function currentDef() { return race && race.def; }
function beginRace(def) {
  hideScreens(); document.activeElement && document.activeElement.blur && document.activeElement.blur();
  clearFun(); if (def.kind === "ocean" && def.boss) setupKraken(def); else if (def.kind === "slide") setupSlide(def); else if (def.kind === "rings") setupRings(def); else if (def.kind === "joust") setupJoust(def); else if (def.kind === "petrace") setupPetRace(def); else if (def.kind === "ocean") setupOcean(def); else if (def.kind === "dive") setupDive(def); else if (def.kind === "synchro") setupSynchro(def); else setupPool(def);
  state = "race"; paused = false; document.body.classList.add("racing"); document.body.classList.toggle("oceanMode", def.kind === "ocean");
  $("hEvent").textContent = def.title; $("airLbl").style.display = $("mAir").style.display = "";
  camInit = false;
  document.body.classList.toggle("mini", ["slide", "rings", "joust", "petrace", "dive", "synchro"].includes(def.kind));
  if (def.kind === "dive" || def.kind === "synchro") { $("airLbl").style.display = $("mAir").style.display = "none"; }
  const key = def.kind === "ocean" ? "hintO" : def.kind === "dive" ? "hintD" : def.kind === "synchro" ? "hintS" : def.wild ? "hintW" : def.train === "sta" ? "hintK" : "hint";
  if (!save[key] && !simMode) { showHint(def); }
}
function showHint(def) {
  paused = true; const touch = document.body.classList.contains("touch");
  const k = (a, t) => touch ? `<b>${t}</b>` : `<b>${a}</b>`;
  let rows;
  if (def.kind === "ocean") rows = [[k("<kbd>Space</kbd>", "↩ GO"), "start, then STROKE on every beat (when the green note hits the ring)"], [k("<kbd>A</kbd> <kbd>D</kbd> / <kbd>←</kbd> <kbd>→</kbd>", "✋L  R✋"), "steer left and right"], [k("<kbd>W</kbd> / <kbd>↑</kbd>", "🫧"), "breathe when the bubble comes"], ["⭕", "swim through the rings in order — follow the yellow arrow"], ["🪼 🐚 🐬", "dodge jellyfish, grab shells, swim beside dolphins"]];
  else if (def.train === "sta") rows = [[k("<kbd>←</kbd> <kbd>→</kbd> or <kbd>↑</kbd>", "🏊 SWIM"), "kick! Tap left, right, left, right (or just ↑) as fast as you can for 10 seconds"]];
  else rows = [[k("<kbd>Space</kbd>", "↩ GO"), "dive right after the BEEP (not before!)"], [k("<kbd>A</kbd> <kbd>D</kbd> / <kbd>←</kbd> <kbd>→</kbd>", "✋L  R✋"), "left arm, right arm — press when each note reaches the ring"], [k("<kbd>W</kbd> / <kbd>↑</kbd>", "🫧"), "breathe when a bubble comes (breaststroke: kick)"], [k("<kbd>Space</kbd>", "↩ GO"), "flip turn just before the wall (when it says TURN NOW)"], [k("<kbd>Shift</kbd> (hold)", "⚡"), "sprint: faster beat, but tires you out"]];
  if (SIMPLE() && def.kind !== "dive" && def.kind !== "synchro" && def.train !== "sta") {
    rows = [[k("<kbd>↑</kbd> after the BEEP", "🏊 SWIM"), "dive in! Diving BEFORE the beep is a false start = disqualified 🚩"], [k("tap <kbd>↑</kbd> (or <kbd>W</kbd>)", "🏊 SWIM"), "swim! Tap in RHYTHM — when the ring glows. On the beat = full speed · close = 70% · off the beat or mashing = only 35%. Holding ↑ swims at 70%."], [k("<kbd>Space</kbd>", "🫧"), "breathe when the 🫧 BREATHE! sign shows — if your air runs out you must STOP and gasp for a few seconds!"]];
    if (def.kind === "ocean") rows.push([k("<kbd>←</kbd> <kbd>→</kbd>", "◀ ▶"), "steer · swim through the rings · dodge jellyfish · grab shells · swim beside dolphins"]);
    else rows.push([k("<kbd>Space</kbd> at the wall", "↩ / 🙌"), "freestyle & backstroke: FLIP turn. Breaststroke & butterfly: TWO-HAND touch (or <kbd>←</kbd>+<kbd>→</kbd> together) — at every wall AND the finish, or you're disqualified"], [k("<kbd>←</kbd> <kbd>→</kbd>", "🏊"), "also swim (tap them in turn if you like)"], [k("hold <kbd>Shift</kbd>", "⚡"), "sprint (tires you out)"]);
    if (def.wild) rows.push([k("<kbd>S</kbd> / <kbd>↓</kbd>", "⬇ DUCK"), "duck under ducks, beach balls, cannonballs and tidal waves"]);
  }
  $("hintBody").innerHTML = rows.map(r => `<div class="hrow">${r[0]}<span>${r[1]}</span></div>`).join("") + `<p style="font-weight:700;color:var(--soft)">Press <kbd>K</kbd> or 🎮 any time to see all controls.</p>`;
  if (def.kind === "dive") rows = [[k("<kbd>Space</kbd>", "↩ GO"), "jump when the bar is at the TOP"], [k("hold <kbd>S</kbd> / <kbd>↓</kbd>", "⬇ hold"), "TUCK: you flip much faster"], [k("<kbd>A</kbd> <kbd>D</kbd>", "✋L R✋"), "add a half twist"], ["🌊", "let go before the water so you go in head-first (pointing down)"], ["💥", "stay tucked into the water for a CANNONBALL (great in the splash contest!)"]];
  if (def.kind === "synchro") rows = [[k("<kbd>A</kbd> / <kbd>D</kbd>", "✋L R✋"), "left / right arm up"], [k("<kbd>W</kbd>", "🫧"), "both arms up 🙌"], [k("<kbd>Space</kbd>", "↩ GO"), "spin 🌀"], [k("<kbd>S</kbd>", "⬇"), "dive under"], ["🎵", "press each move when its note reaches the ring"]];
  if (def.wild) rows = rows.concat([[k("<kbd>S</kbd> / <kbd>↓</kbd>", "⬇ DUCK"), "duck under ducks, beach balls, cannonballs and tidal waves"], ["🦈 🫧 🏄", "swim into power-ups: speed fin, bubble shield, wave rider"]]);
  $("hintBody").innerHTML = rows.map(r => `<div class="hrow">${r[0]}<span>${r[1]}</span></div>`).join("") + `<p style="font-weight:700;color:var(--soft)">Press <kbd>K</kbd> or 🎮 any time to see all controls. Keys <kbd>1</kbd>–<kbd>4</kbd> send emotes!</p>`;
  $("hint").classList.add("on"); $("hint").dataset.key = def.kind === "ocean" ? "hintO" : def.kind === "dive" ? "hintD" : def.kind === "synchro" ? "hintS" : def.wild ? "hintW" : def.train === "sta" ? "hintK" : "hint";
}
$("hintOk").onclick = () => { const k = $("hint").dataset.key; save[k] = true; persist(); $("hint").classList.remove("on"); paused = false; };
function setPause(v) { paused = v; $("pause").classList.toggle("on", v); }
$("pResume").onclick = () => setPause(false);
$("pRestart").onclick = () => { setPause(false); beginRace(race.def); };
$("pQuit").onclick = () => { setPause(false); leaveRace(); go("menu"); };
$("hPause").onclick = () => setPause(true);
$("hCtrl").onclick = () => openCtrl();
let stageModel = null, stageMood = "stand";
function showStage(mood) { Music.stinger(mood === "celebrate" ? "win" : "lose"); clearOcean(); for (const m of models) m.g.visible = false; if (typeof diveRig !== "undefined") diveRig.visible = false; if (typeof parkG !== "undefined") parkG.visible = false; showWorld("pool"); applyMood(); stageModel = addModel(myLook()); stageModel.g.position.set(-1.2, 0.15, -2.2); stageModel.g.rotation.y = Math.PI; stageMood = mood; camInit = false; }
function leaveRace() { clearFun(); if (hall) hall.visible = false; if (themeSaved) { THEME = themeSaved; themeSaved = null; } applyTheme(); stageModel = null; state = "menu"; race = null; document.body.classList.remove("racing", "oceanMode"); SFX.ambient(null); clearModels(); }
function endRace() {
  if (!race || race.ended) return; race.ended = true;
  const def = race.def, me = race.me, sw = race.sw;
  document.body.classList.remove("racing", "oceanMode"); SFX.ambient(null); state = "results";
  // rivals still swimming when the race closes get the time they were on course for
  for (const e of sw) if (!e.isMe && e.time == null && e.st !== "block" && e.st !== "wall") {
    let left;
    if (def.kind === "ocean") { left = 0; let px = e.x, pz = e.z; for (let i = e.ring; i < race.rings.length; i++) { left += Math.hypot(race.rings[i].x - px, race.rings[i].z - pz); px = race.rings[i].x; pz = race.rings[i].z; } }
    else left = race.total - e.dist;
    e.time = race.T + left / Math.max(0.6, e.v || e.pace || 1); e.est = true;
    if (def.laps && def.kind !== "ocean" && TWO_HAND(def.laps[def.laps.length - 1]) && typeof rivalFoul === "function") rivalFoul(e, "finish", false);
  }
  if (def.kind === "train") return trainResults();
  const rank = e => e.time == null ? 2 : e.dq ? 1 : 0;
  const order = sw.slice().sort((a, b) => rank(a) - rank(b) || (a.time != null && b.time != null ? a.time - b.time : 0));
  const place = me.time != null && !me.dq ? order.indexOf(me) + 1 : null;
  const meet = def.meet || 0, career = def.career;
  let coins = place ? Math.round(PRIZE[Math.min(place, 4) - 1] * (1 + meet * 0.25) * (career ? 1 : 0.5)) : 0;
  coins += (P.shells || 0) * 3;
  save.coins += coins; save.races++; if (place === 1) save.wins++;
  let pb = false; if (me.time != null && !me.dq) { const k = def.id; if (!save.best[k] || me.time < save.best[k]) { pb = !!save.best[k]; save.best[k] = +me.time.toFixed(2); } }
  let unlockedNew = false; const stageName = def.stages ? def.stages[def.stage] : "final", isFinal = stageName === "final";
  // records
  let recTxt = "";
  if (def.laps && def.kind !== "ocean" && def.kind !== "train" && !def.wild && me.time != null && !me.dq) { const R = recordFor(def.laps, def.meet || 0), rk = def.laps.join("") + "@" + (def.meet || 0);
    if (me.time < R.world && !save.records["w" + def.laps.join("")]) { save.records["w" + def.laps.join("")] = me.time; recTxt = "  ·  🌍 NEW WORLD RECORD!"; save.coins += 200; if (typeof award === "function") award("world_record"); }
    else if (me.time < R.meet && !(save.records[rk] && save.records[rk] <= me.time)) { save.records[rk] = me.time; recTxt = "  ·  🏅 New meet record!"; save.coins += 40; } }
  // season points (finals of career events)
  if (career && isFinal) { const pts = [10, 8, 6, 5, 4, 3]; order.filter(e => e.time != null && !e.dq).forEach((e, i) => { save.season[e.id] = (save.season[e.id] || 0) + (pts[i] || 1); }); }
  if (career && !isFinal) {
    persist(); const q = place && place <= 3, nextStage = def.stages[def.stage + 1];
    $("resImg").src = q ? "art/p_you.webp" : "art/p_you.webp"; $("resImg").style.display = "";
    $("resTitle").textContent = me.dq ? "🚩 Disqualified" : q ? "✅ Qualified for the " + STAGE_NAMES[nextStage] + "!" : "❌ Not qualified this time";
    $("resSub").textContent = me.dq ? "Rule: " + me.dq : (me.time != null ? fmt(me.time) + " s · " + ord(place || 6) + " in your " + STAGE_NAMES[stageName].toLowerCase() : "You stopped swimming!") + recTxt;
    $("resCoins").textContent = q ? "Top 3 go through. The rivals will be faster in the " + STAGE_NAMES[nextStage].toLowerCase() + "!" : "You need a top-3 place to go through. Try the " + STAGE_NAMES[stageName].toLowerCase() + " again!";
    $("resList").innerHTML = order.map((e, i) => `<div class="res panel ${e.isMe ? "me" : ""}"><span class="pl">${e.dq ? "🚩" : i < 3 ? "✅" : i + 1}</span>${por(e.id)}<span class="nm">${e.name}${e.team ? `<span class="tc">${e.team}</span>` : ""}</span><span>${e.dq ? "DQ" : e.time != null ? fmt(e.time) + " s" : "DNF"}</span></div>`).join(""); fixImgs($("resList"));
    const base = CAREER.find(c => c.id === def.id);
    $("resNext").style.display = q ? "" : "none"; $("resNext").textContent = "➡ " + (nextStage ? STAGE_NAMES[nextStage] : "") + " ▶"; $("resNext").onclick = () => openPre(careerDef(base, def.stage + 1));
    $("resRetry").onclick = () => openPre(careerDef(base, def.stage)); $("resMenu").onclick = () => { leaveRace(); go("career"); };
    showStage(q ? "celebrate" : "sad"); showScreen("results"); state = "results"; return;
  }
  $("resNext").textContent = "Next ▶";
  if (career && place && place <= 3) { const old = save.medals[def.id]; if (!old || place < old) save.medals[def.id] = place; const i = CAREER.findIndex(c => c.id === def.id); if (!old && CAREER[i + 1]) unlockedNew = true; }
  persist();
  const medal = place && place <= 3 ? ["gold", "silver", "bronze"][place - 1] : null;
  const finalWin = career && def.id === "c16" && place === 1;
  $("resImg").src = finalWin ? "art/m_trophy.webp" : medal ? "art/m_" + medal + ".webp" : "art/p_you.webp";
  $("resImg").onerror = () => { $("resImg").style.display = "none"; }; $("resImg").style.display = "";
  $("resTitle").textContent = me.dq ? "🚩 Disqualified" : me.dnf || !place ? "Did not finish" : place === 1 ? (finalWin ? "🏆 CHAMPION!" : "🥇 You won!") : place <= 3 ? (place === 2 ? "🥈 Silver!" : "🥉 Bronze!") : ord(place) + " place";
  $("resSub").textContent = me.dq ? "Rule: " + me.dq + ". Real swimmers get disqualified for this too — you'll get it next time!" : (me.time != null ? fmt(me.time) + " s" : "You stopped swimming!") + (pb ? "  ·  ⭐ New personal best!" : "") + recTxt + (race.penalty ? "  ·  (+" + race.penalty + " s penalty)" : "");
  $("resCoins").textContent = (coins ? "🪙 +" + coins + " coins" : "No coins this time") + (P.shells ? "  (🐚 " + P.shells + " shells)" : "") + (unlockedNew ? "  ·  🔓 Next event unlocked!" : "") + (career && place > 3 ? "  ·  Finish in the top 3 to unlock the next event" : "");
  $("resList").innerHTML = order.map((e, i) => `<div class="res panel ${e.isMe ? "me" : ""}"><span class="pl">${e.dq ? "🚩" : e.time != null ? (i < 3 ? `<img class="md" src="art/m_${["gold", "silver", "bronze"][i]}.webp" data-fb="${["🥇", "🥈", "🥉"][i]}">` : i + 1) : "–"}</span>${por(e.id)}<span class="nm">${e.name}${e.team ? `<span class="tc">${e.team}</span>` : ""}</span><span>${e.dq ? "DQ · " + e.dq : e.time != null ? fmt(e.time) + " s" : "DNF"}</span></div>`).join("");
  fixImgs($("resList"));
  const nextI = career ? CAREER.findIndex(c => c.id === def.id) + 1 : -1;
  $("resNext").style.display = career && CAREER[nextI] && unlocked(nextI) ? "" : "none";
  $("resNext").onclick = () => openPre(careerDef(CAREER[nextI]));
  $("resRetry").onclick = () => openPre(def); $("resMenu").onclick = () => { leaveRace(); go(career ? "career" : "menu"); };
  $("resRetry").style.display = $("resMenu").style.display = "";
  funRaceEnd(def, place, me);
  if (def.seasonMeet) seasonAfterRace(def, place, order);
  if (place === 1) { SFX.fanfare(); } else if (!place) SFX.sad();
  showStage(place && place <= 3 ? "celebrate" : "sad"); showScreen("results"); state = "results";
}

// ---------------- training ----------------
const TRAIN = {
  spd: () => ({ kind: "train", train: "spd", title: "Sprint 15 m", laps: ["free"], dist: 15, rivals: [], id: "t_spd" }),
  sta: () => ({ kind: "train", train: "sta", title: "Kickboard Blast", laps: ["free"], rivals: [], id: "t_sta" }),
  tec: () => ({ kind: "train", train: "tec", title: "Tempo Drill", laps: ["free"], rivals: [], id: "t_tec" })
};
// what a training level-up means, in plain numbers
function trainGainText(t, a, b) {
  if (t === "spd") { const est = s => 21.7 * 1.3 / (1 + 0.03 * s); return `· your 50 m free ≈ ${est(a).toFixed(1)} → ${est(b).toFixed(1)} s`; }
  if (t === "sta") return `· you tire ${Math.round(5 * (b - a))}% slower`;
  return "· wider timing window and faster turns";
}
function trainResults() {
  const t = race.train, me = race.me; let score = 0, line = "";
  if (t === "spd") { score = me.time != null ? clamp((14 - me.time) / 6 * 100, 0, 100) : 0; line = me.time != null ? "15 m in " + fmt(me.time) + " s" : "You stopped!"; }
  if (t === "sta") { score = clamp(P.kicks / 60 * 100, 0, 100); line = P.kicks + " kicks in 10 seconds"; }
  if (t === "tec") { score = clamp(P.perfect * 5 + P.good * 2.5, 0, 100); line = P.perfect + " perfect, " + P.good + " good, " + P.sloppy + " off-beat"; }
  score = Math.round(score);
  const before = save.stats[t]; let gained = 0;
  if (save.stats[t] < 10) { save.xp[t] += score; while (save.xp[t] >= 100 && save.stats[t] < 10) { save.xp[t] -= 100; save.stats[t]++; gained++; } }
  if (save.stats[t] >= 10) save.xp[t] = 0;
  if (race.def.party) return partyRecord(P.kicks, true, P.kicks + " kicks");
  save.coins += 5; persist(); dailyEvent("train");
  $("resImg").src = gained ? "art/m_trophy.webp" : "art/p_you.webp"; $("resImg").style.display = "";
  $("resTitle").textContent = STATS[t].emoji + " " + STATS[t].train + ": " + score + " points";
  $("resSub").textContent = line;
  $("resCoins").textContent = gained ? `⬆️ ${STATS[t].name} ${before} → ${save.stats[t]}!  ${trainGainText(t, before, save.stats[t])}  ·  🪙 +5` : save.stats[t] >= 10 ? `${STATS[t].name} is already maxed (10)!  ·  🪙 +5` : `${STATS[t].name} practice: ${save.xp[t]} / 100 to the next level  ·  🪙 +5`;
  $("resList").innerHTML = ""; $("resNext").style.display = "none";
  $("resRetry").onclick = () => beginRace(TRAIN[t]()); $("resMenu").onclick = () => { leaveRace(); go("train"); };
  $("resRetry").style.display = $("resMenu").style.display = ""; $("resMenu").textContent = "🏠 Menu";
  if (race.def.seasonDay) { $("resRetry").style.display = "none"; $("resMenu").textContent = "🏠 Home"; $("resMenu").onclick = () => endDay("practice"); }
  if (gained) SFX.fanfare(); showStage(score >= 50 ? "celebrate" : "stand"); showScreen("results"); state = "results";
}

// ---------------- camera ----------------
let camInit = false; const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpL = new THREE.Vector3();
// keep the view clear: anything solid between the camera and the swimmer is hidden until the view changes
const camRay = new THREE.Raycaster(), hiddenProps = new Set(), _cv = new THREE.Vector3();
function clearView(target) {
  for (const o of hiddenProps) o.visible = true; hiddenProps.clear();
  if (!target) return;
  _cv.copy(target).sub(camera.position); const dist = _cv.length(); camRay.set(camera.position, _cv.normalize()); camRay.far = dist - 0.25; camRay.camera = camera;
  const roots = [pool]; if (typeof houseG !== "undefined" && houseG.visible) roots.push(houseG); if (typeof diveRig !== "undefined" && diveRig.visible) roots.push(diveRig); if (typeof parkG !== "undefined" && parkG.visible) roots.push(parkG);
  for (const h of camRay.intersectObjects(roots, true)) { const o = h.object; if (!o.isMesh || o.geometry.type === "PlaneGeometry" || o === undefined) continue; if (o.material && o.material.transparent && o.material.depthWrite === false) continue; o.visible = false; hiddenProps.add(o); }
}
function updateCamera(dt) {
  if (state === "meet" && MEET && MEET.phase === "awards" && MEET.awardsCam) { tmpV.set(MEET.awardsCam[0] + 1, 2.6, MEET.awardsCam[1] - 6); tmpL.set(MEET.awardsCam[0], 1.4, MEET.awardsCam[1]); }
  else if (state === "house" && houseMe) { const p = houseMe.g.position; tmpV.set(p.x, p.y + 6.2, p.z - 6.6); tmpL.set(p.x, p.y + 0.8, p.z + 0.8); }
  else if (state === "meet" && meetMe && !(MEET && MEET.phase === "awards")) { const p = meetMe.g.position; tmpV.set(p.x, p.y + 4.6, p.z - 6.2); tmpL.set(p.x, p.y + 0.9, p.z + 1.5); }
  else if (state === "locker" || (state === "results" && stageModel)) { const narrow = innerWidth < 900; tmpV.set(0.3, 1.2, narrow ? -5.6 : -5.0); tmpL.set(narrow ? (state === "results" ? -3.4 : -2.6) : -1.75, 0.95, -2.2); }
  else if (race && race.kind === "dive") { const H = DIVES[race.def.ev].H, dv = race.dv, y = dv ? Math.max(2.6, dv.y) : H, z = dv ? dv.z : 1; tmpV.set(6.5 + H * 0.25, y * 0.8 + 1.6, z + 3.2); tmpL.set(0, y * 0.85, z + 0.6); }
  else if (race && race.kind === "slide") { const st = race.st, u = clamp(st.d / SLIDE_LEN, 0, 0.999), ub = clamp((st.d - 2.6) / SLIDE_LEN, 0, 0.999), p = new THREE.Vector3(); slidePos(st, p); if (race.flying && race.flyPos) p.copy(race.flyPos);
    const back = slideCurve.getPointAt(ub); tmpV.copy(back).add(new THREE.Vector3(0, 0.45, 0)); tmpL.copy(slideCurve.getPointAt(Math.min(0.999, u + 0.03))); if (race.flying || race.phase === "done") { tmpV.copy(p).add(new THREE.Vector3(5, 4, -5)); tmpL.copy(p); } camInit = camInit && !race.snapCam; race.snapCam = false; }
  else if (race && race.kind === "rings") { tmpV.set(race.x, 6.5, race.z - 6); tmpL.set(race.x, -1.6, race.z + 1); }
  else if (race && race.kind === "joust") { tmpV.set(0, 2.2, 7.2); tmpL.set(0, 0.6, 12.5); }
  else if (race && race.kind === "petrace") { const d = race.pets[0].d; tmpV.set(-9, 6, Math.min(d, 25) + 1); tmpL.set(1, 0, Math.min(d, 25) + 3); }
  else if (race && race.kind === "synchro") { tmpV.set(Math.sin(tWorld * 0.2) * 2, 2.6, 6.2); tmpL.set(0, 0.2, 12.5); }
  else if (race && race.slow > 0) photoCam(tmpV, tmpL);
  else if (race && race.kind === "ocean") { const me = race.me; tmpV.set(me.x - Math.sin(me.h) * 7.2, 3.6, me.z - Math.cos(me.h) * 7.2); tmpL.set(me.x + Math.sin(me.h) * 6, 0, me.z + Math.cos(me.h) * 6); }
  else if (race) {
    const me = race.me, p = me.model.g.position, f = me.model.g.rotation.y === 0 ? 1 : -1;
    if (race.T < -0.2 && me.st !== "swim") { tmpV.set(p.x + 4, 3.6, -7); tmpL.set(p.x - 1, 0.4, 6); }
    else if (camMode === "tv" || race.train === "sta") { tmpV.set(-POOL_W / 2 - 9, 6.5, p.z + (race.train === "sta" ? 0 : f * 2)); tmpL.set(p.x + 1, 0, p.z + f * 1.5); }
    else if (race.phase === "done" || me.st === "fin") { tmpV.set(p.x + 5, 4, p.z - f * 7); tmpL.set(p.x, 0, p.z); }
    else { tmpV.set(p.x + 2.6, 3.4, p.z - f * 6.5); tmpL.set(p.x, 0, p.z + f * 5); }
  } else { const a = tWorld * 0.08; tmpV.set(Math.sin(a) * 26, 12, 12.5 + Math.cos(a) * 26); tmpL.set(0, 0, 12.5); }
  if (window.__cam) { tmpV.fromArray(window.__cam[0]); tmpL.fromArray(window.__cam[1]); }
  if (!camInit) { camPos.copy(tmpV); camLook.copy(tmpL); camInit = true; }
  const k = Math.min(1, dt * 3); camPos.lerp(tmpV, k); camLook.lerp(tmpL, k);
  camera.position.copy(camPos); camera.lookAt(camLook);
  const focus = (state === "house" && houseMe) || (state === "locker" && lockerModel) || (state === "results" && stageModel) || (state === "race" && race && race.me && race.me.model && race.T < 0 && race.kind !== "dive" && race.kind !== "slide" ? (lockerModel && state === "locker" ? lockerModel : race && race.me && race.me.model) : null);
  if (focus && focus.g) { _cv.set(0, 0.8, 0); focus.g.localToWorld(_cv); clearView(_cv.clone()); } else if (hiddenProps.size) clearView(null);
}

// ---------------- HUD ----------------
const notes = []; for (let i = 0; i < 7; i++) { const d = document.createElement("div"); d.className = "note"; d.style.display = "none"; $("track").appendChild(d); notes.push(d); }
const NOTE_TXT = { L: "L", R: "R", LR: "L+R", B: "🫧", S: "●" };
// Simple controls HUD: a ring that glows when it is a good time for the next tap, a 🫧 prompt when it is time to breathe
function updateCue(me, T, swimming) {
  const cue = $("turnCue"); let ct = "", ok = false, oc = race.kind === "ocean", simple = SIMPLE();
  if (!oc && race.train !== "sta") {
    if (swimming) { const W = wallInfo(me);
      if (W.w < 4 && P.wallDone !== me.lap && !(race.kind === "relay" && !W.two && W.end)) {
        ok = W.w <= W.win + (W.two ? 0.3 : 0.5);
        const tch = document.body.classList.contains("touch");
        if (W.two) ct = (W.end ? "🙌 FINISH WITH TWO HANDS! " : "🙌 TWO HANDS! ") + (tch ? "tap 🙌" : simple ? "Space or ← + →" : "← + → together");
        else if (!W.end) ct = ok ? "↩ FLIP NOW! " + (tch ? "tap ↩" : "Space") : "↩ Flip turn coming…";
        else { ok = W.w < 0.95; ct = ok ? "👋 LUNGE FOR THE WALL! " + (tch ? "tap 🫧" : "Space") : "🏁 Finish coming — lunge at the wall!"; }
      }
      if (race.kind === "relay" && W.end && W.w < 5 && !ct) ct = "Teammate coming — tap when they touch!";
    }
    if (me.st === "xchg") { ct = simple ? "↑ Dive in now!" : "↩ GO! Dive now!"; ok = true; }
  }
  if (T < 0 && T > -1.6) ct = "Wait for the BEEP… (diving early = DQ!)";
  if (P && !P.started && T >= 0) { ct = simple ? "↑ DIVE!" : "↩ DIVE!"; ok = true; }
  cue.style.display = ct ? "block" : "none"; cue.textContent = ct; cue.classList.toggle("ok", ok);
  if (simple && document.body.classList.contains("touch")) { const W = swimming && !oc ? wallInfo(me) : null; $("tB").textContent = W && W.w < 3.2 && P.wallDone !== me.lap ? (W.two ? "🙌" : !W.end ? "↩" : "🫧") : "🫧"; }
}
function simpleHUD(me, T, swimming) {
  for (const n of notes) n.style.display = "none";
  const tip = $("simpleTip"); tip.style.display = "";
  const bt = beatLen(), k = P.lastT == null ? 1 : (T - P.lastT) / bt, w = Math.min(1.6, DF().win), ready = k >= 1 - 0.15 * w;
  $("target").style.transform = `scale(${ready ? 1.18 : 0.8 + 0.3 * Math.min(1, k)})`; $("target").classList.toggle("go", ready && swimming);
  const oc = race.kind === "ocean";
  const tch = document.body.classList.contains("touch"), up = tch ? "SWIM" : "↑";
  let t = !P.started ? (T < 0 ? "Get ready… tap " + up + " after the BEEP" : "Tap " + up + " to dive!") : !swimming ? "" : P.breathDue ? "🫧 BREATHE! — " + (tch ? "tap 🫧" : "press Space") : held.B ? "Holding " + up + " — tap in rhythm to go faster!" : ready ? "Tap " + up + " now!" : up + " … wait for the glow";
  tip.textContent = t; tip.classList.toggle("bub", !!(P.breathDue && swimming));
  if (oc) tip.textContent += "  ·  ← → steer";
  updateCue(me, T, swimming);
}
function updateHUD() {
  if (!race) return; if (race.kind === "dive") return diveHUD(); if (race.kind === "synchro") return synchroHUD(); if (race.kind === "rings") return ringsHUD(); if (race.kind === "joust") return joustHUD(); if (race.kind === "petrace") return petHUD();
  if (race.kind === "slide") { $("place").textContent = race.T < 0 ? "🛝" : race.T.toFixed(2) + " s"; $("clock").textContent = race.st.v.toFixed(1) + " m/s"; $("hLap").textContent = "← → stay in the tube · ↑ push at the start" + (race.ghosts ? " · Best: " + race.ghosts.slice().sort((a, b) => a.time - b.time)[0].time + " s" : ""); $("rhythm").style.display = "none"; $("hTR").style.display = "none"; return; }
  const me = race.me, T = race.T;
  const oc = race.kind === "ocean", kick = race.train === "sta";
  // place
  let place = 1;
  if (oc) for (const e of race.sw) { if (e === me) continue; const a = e.st === "fin" ? 1e9 - (e.time || 0) : e.ring * 1000 - Math.hypot(race.rings[Math.min(e.ring, race.rings.length - 1)].x - e.x, race.rings[Math.min(e.ring, race.rings.length - 1)].z - e.z);
    const b = me.st === "fin" ? 1e9 - (me.time || 0) : me.ring * 1000 - Math.hypot(race.rings[Math.min(me.ring, race.rings.length - 1)].x - me.x, race.rings[Math.min(me.ring, race.rings.length - 1)].z - me.z); if (a > b) place++; }
  else for (const e of race.sw) { if (e === me) continue; if (e.time != null && (me.time == null || e.time < me.time)) place++; else if (e.time == null && me.time == null && e.dist > me.dist) place++; }
  $("place").textContent = race.sw.length > 1 ? ord(place) : kick ? "🦵 " + P.kicks : race.train === "tec" ? "🎯 " + P.perfect : "⏱";
  if (!kick) $("clock").textContent = T < 0 ? "Ready" : (me.time != null ? me.time : T).toFixed(2) + " s";
  $("hLap").textContent = oc ? `⭕ Ring ${Math.min(me.ring + 1, race.rings.length)} / ${race.rings.length}  ·  🐚 ${P.shells}` : kick ? "Kick left, right, left, right!" :
    `${STROKES[curStroke()].emoji} ${STROKES[curStroke()].name} · ${Math.max(0, Math.min(race.total, me.dist)).toFixed(0)} / ${race.total} m` + (race.kind === "relay" ? ` · ${me.names[me.leg]}` : race.laps.length > 1 ? ` · Length ${Math.min(me.lap + 1, race.laps.length)}/${race.laps.length} (25 m pool)` : "") + (race.ff > 1 ? ` · ⏩ ${race.ff}× autopilot` : "");
  { const ffOk = race.kind === "pool" && race.total >= 100 && !race.wild && !race.train; $("hFF").style.display = ffOk ? "" : "none"; $("hFF").textContent = "⏩ " + (race.ff || 1) + "×"; }
  $("speed").textContent = (oc ? me.v / OCEAN_K : me.v).toFixed(1);
  $("mSta").firstElementChild.style.width = (P.stam * 100) + "%"; $("mFlow").firstElementChild.style.width = (P.flow * 100) + "%";
  const showAir = !kick && (oc || breathN(STROKES[curStroke()]) > 0);
  $("airLbl").style.display = $("mAir").style.display = showAir ? "" : "none"; $("mAir").firstElementChild.style.width = (P.air * 100) + "%";
  document.body.classList.toggle("sprint", !!held.spr && !kick);
  // lane panel
  if (!oc && race.sw.length > 1) {
    $("hTR").style.display = "";
    $("hTR").innerHTML = race.sw.slice().sort((a, b) => (b.time != null) - (a.time != null) || (a.time != null ? a.time - b.time : b.dist - a.dist)).map(e =>
      `<div class="lp ${e.isMe ? "me" : ""}"><span style="width:76px;overflow:hidden;white-space:nowrap">${e.isMe ? "⭐ You" : e.name.split(" ")[0]}${e.team ? " " + e.team : ""}</span><span class="bar"><i style="width:${clamp(e.dist / race.total, 0, 1) * 100}%;background:${e.isMe ? "var(--accent)" : hex(RIVALS[e.id] ? RIVALS[e.id].cap : 0x888888)}"></i></span></div>`).join("");
  } else if (oc) { $("hTR").style.display = ""; $("hTR").innerHTML = race.sw.map(e => `<div class="lp ${e.isMe ? "me" : ""}"><span style="width:76px">${e.isMe ? "⭐ You" : e.name.split(" ")[0]}</span><span class="bar"><i style="width:${(e.ring / race.rings.length) * 100}%;background:${e.isMe ? "var(--accent)" : hex((RIVALS[e.id] || ANIMALS[e.id] || { cap: 0x9a5ae0 }).cap)}"></i></span></div>`).join(""); }
  else $("hTR").style.display = "none";
  // touch labels
  const simple = SIMPLE(); document.body.classList.toggle("simple", simple);
  $("tAct").textContent = simple ? "🏊 SWIM" : oc && P.started ? "● STROKE" : "↩ GO"; $("tL").textContent = oc ? "◀" : simple ? "🏊" : "✋L"; $("tR").textContent = oc ? "▶" : simple ? "🏊" : "R✋";
  // rhythm notes
  const swimming = me.st === "swim" && !kick;
  $("rhythm").style.display = kick ? "none" : "";
  if (SIMPLE() && !kick) { simpleHUD(me, T, swimming); return; }
  $("simpleTip").style.display = "none";
  const W = $("track").clientWidth, PX = 230, tx = 18 + 28;
  let ni = 0;
  if (swimming) {
    const pat = pattern(), bt = beatLen(), st = STROKES[curStroke()], md = mods();
    let next = P.lastT == null ? T : P.lastT + bt; if (T > next + md.winG) next = T;
    for (let i = 0; i < 5 && ni < notes.length; i++) {
      const tt = next + i * bt, x = tx + (tt - T) * PX; if (x > W + 40) break;
      const sym = pat[(P.idx + i) % pat.length]; const d = notes[ni++]; d.className = "note " + sym; d.textContent = NOTE_TXT[sym]; d.style.display = "";
      d.style.transform = `translateX(${x - (sym === "LR" ? 31 : 25)}px)`;
      if (st.breathEvery && ni < notes.length) {
        const n = P.strokes + i + 1, due = i === 0 && P.breathDue;
        if (due || n % st.breathEvery === 0) { const bt2 = due ? Math.max(T, (P.lastT || T) + bt * 0.5) : tt + bt * 0.5; const bx = tx + (bt2 - T) * PX; const b = notes[ni++]; b.className = "note bub"; b.textContent = "🫧"; b.style.display = ""; b.style.transform = `translateX(${bx - 17}px)`; }
      }
    }
  }
  for (; ni < notes.length; ni++) notes[ni].style.display = "none";
  updateCue(me, T, swimming);
}

// ---------------- screens ----------------
const SCREENS = ["title", "menu", "career", "quick", "oceanSel", "relaySel", "train", "locker", "pre", "results", "fun"];
function hideScreens() { for (const s of SCREENS) $(s).classList.remove("on"); }
function showScreen(id) { hideScreens(); $(id).classList.add("on"); }
function por(id) { if (ANIMALS[id]) return `<img class="por" src="art/a_${id}.webp" alt="" data-fbc="${hex(ANIMALS[id].cap)}" data-fbt="${ANIMALS[id].emoji}">`; const R = RIVALS[id] || TEAM.find(t => t.id === id); const c = id === "you" ? 0xff7a4a : R ? R.cap : 0x888888; const nm = id === "you" ? "★" : (R ? R.name[0] : "?"); return `<img class="por" src="art/p_${id}.webp" alt="" data-fbc="${hex(c)}" data-fbt="${nm}">`; }
function fixImgs(root) {
  root.querySelectorAll("img[data-fbc]").forEach(im => im.addEventListener("error", () => { const d = document.createElement("div"); d.className = "por fb"; d.style.background = im.dataset.fbc; d.textContent = im.dataset.fbt; im.replaceWith(d); }, { once: true }));
  root.querySelectorAll("img[data-fb]").forEach(im => im.addEventListener("error", () => { const s = document.createElement("span"); s.textContent = im.dataset.fb; s.style.fontSize = "28px"; im.replaceWith(s); }, { once: true }));
}
const FUN_SCREENS = { home: () => enterHouse(), pool: () => renderPoolParty(), stickers: () => renderStickers(), party: () => renderParty(), season: () => renderSeason(), cup: () => renderCup(), diveSel: () => renderDiveSel(), synSel: () => renderSynSel(), ach: () => renderAch() };
function go(id) {
  if (race && state === "race") leaveRace();
  if (state === "house" && typeof leaveHouse === "function") leaveHouse();
  if (FUN_SCREENS[id]) { state = "menu"; showScreen("fun"); refreshCoins(); FUN_SCREENS[id](); return; }
  state = id === "locker" ? "locker" : "menu"; showScreen(id); refreshCoins(); camInit = false;
  if (id === "menu") renderMenu(); if (id === "career") renderCareer(); if (id === "quick") renderQuick(); if (id === "oceanSel") renderOceanSel(); if (id === "relaySel") renderRelay(); if (id === "train") renderTrain(); if (id === "locker") renderLocker();
}
function refreshCoins() { document.querySelectorAll(".cn").forEach(e => e.textContent = save.coins); }
function statBar(k) { return `<span class="stat">${STATS[k].emoji} ${STATS[k].name} ${save.stats[k]}<i><b style="width:${save.stats[k] * 10}%"></b></i></span>`; }
const DIFF_TIP = { easy: "Big timing windows and slower rivals.", normal: "Tighter timing and faster rivals.", hard: "Exact timing, the fastest rivals, no help." };
function diffButtons(el) { el.innerHTML = Object.keys(DIFFS).map(k => `<button data-df="${k}" class="${save.diff === k ? "on" : ""}">${DIFFS[k].emoji} ${DIFFS[k].name}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { save.diff = b.dataset.df; persist(); diffButtons(el); if ($("diffTip")) $("diffTip").textContent = DIFF_TIP[save.diff]; }); }
function ctrlButtons(el) { el.innerHTML = [["simple", "🕹️ Simple"], ["pro", "🎼 Pro"]].map(([k, n]) => `<button data-ct="${k}" class="${(save.ctrl || "simple") === k ? "on" : ""}" title="${k === "simple" ? "Tap or hold ↑ to swim, Space to breathe" : "Rhythm notes: left/right arms, breathing and turns by hand"}">${n}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => { save.ctrl = b.dataset.ct; persist(); ctrlButtons(el); }); }
function renderMenu() {
  diffButtons($("menuDiff")); ctrlButtons($("menuCtrl")); $("diffTip").textContent = DIFF_TIP[save.diff] || ""; renderDaily();
  const medals = Object.values(save.medals); const g = medals.filter(m => m === 1).length;
  $("statRow").innerHTML = ["spd", "sta", "tec"].map(statBar).join("") + `<span class="sp"></span><span class="stat">🥇 ${g} · 🏅 ${medals.length} / ${CAREER.length}</span>`;
}
document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { SFX.init(); if (b.dataset.go === "wild") { preFrom = "menu"; openPre({ kind: "pool", wild: true, title: "🎉 Wild Race · 50 m Freestyle", laps: L("free", 2), rivals: meetRivals(Math.min(topMeet(), 2)), meet: Math.min(topMeet(), 2), id: "w_free50" }); return; } go(b.dataset.go); });
document.querySelectorAll(".back").forEach(b => b.onclick = () => { if (typeof houseReturn !== "undefined" && houseReturn) { houseReturn = false; go("home"); return; } const s = b.closest(".screen"); if (s && s.id === "pre" && preFrom) go(preFrom); else go("menu"); });
const STAGE_NAMES = { heat: "Heat", semi: "Semi-final", final: "Final" };
function renderSeason() {
  const ids = ["you", ...Object.keys(RIVALS)], rows = ids.map(id => ({ id, name: id === "you" ? "You" : RIVALS[id].name, pts: save.season[id] || 0 })).sort((a, b) => b.pts - a.pts);
  const done = CAREER.filter(c => save.medals[c.id]).length;
  let h = `<div class="panel" style="padding:10px 14px;margin-bottom:10px;font-weight:700">Every career final gives season points: 10 · 8 · 6 · 5 · 4 · 3. You've won medals in ${done} of ${CAREER.length} events.</div><div class="row" style="align-items:flex-start;gap:12px;flex-wrap:wrap">`;
  h += `<div class="panel" style="padding:10px;flex:1;min-width:260px"><h3>🏆 Season standings</h3>${rows.slice(0, 12).map((r, i) => `<div class="res panel ${r.id === "you" ? "me" : ""}" style="margin:3px 0;padding:3px 8px"><span class="pl">${i + 1}</span>${por(r.id)}<span class="nm">${r.name}</span><b>${r.pts}</b></div>`).join("")}</div>`;
  const evs = [["free", 1], ["free", 2], ["free", 4], ["free", 8], ["back", 4], ["breast", 4], ["fly", 2], ["fly", 4]];
  h += `<div class="panel" style="padding:10px;flex:1;min-width:260px"><h3>⏱ Records</h3><table class="ctab"><tr><td></td><td>Club</td><td>🌍 World</td><td>⭐ You</td></tr>${evs.map(([st, n]) => { const laps = L(st, n), R = recordFor(laps, 0), mine = Object.keys(save.best).filter(k => k === "q_" + st + n * 25).map(k => save.best[k])[0];
    return `<tr><td>${n * 25} m ${STROKES[st].emoji}</td><td>${R.club.toFixed(2)}</td><td>${R.world.toFixed(2)}${save.records["w" + laps.join("")] ? " ✅" : ""}</td><td>${mine ? mine.toFixed(2) : "—"}</td></tr>`; }).join("")}</table><p style="font-size:13px;color:var(--soft);font-weight:700">Beat a meet record for 🪙 40 — or the world record for 🪙 200!</p></div></div>`;
  funScreen("📅 Season", h);
}
function careerDef(c, stage = 0) { const stages = c.rounds || ["final"], st = stages[stage]; return Object.assign({}, c, { career: true, stage, stages, stageMul: { heat: 0.955, semi: 0.985, final: 1 }[st], title: (stages.length > 1 ? STAGE_NAMES[st] + " · " : "") + c.title, meetName: MEETS[c.meet].name }); }
function renderCareer() {
  let h = "";
  h += `<div class="row" style="margin-bottom:10px"><button class="big" id="seasonBtn" style="font-size:16px;padding:8px 16px">📅 Season standings & records</button></div>`;
  MEETS.forEach((M, mi) => {
    const tier = TIERS.find(t => t.from === mi); if (tier) h += `<h2 style="margin:14px 0 6px">${tier.emoji} ${tier.name}</h2>`;
    const evs = CAREER.map((c, i) => [c, i]).filter(([c]) => c.meet === mi), V = VENUES[M.venue] || VENUES[0];
    h += `<div class="meet panel"><h3>${V.emoji} ${M.name} <small style="color:var(--soft);font-size:13px">· ${V.name} · rivals ${Math.round(MEET_PACE[mi] * 100) / 100} m/s</small></h3><div class="evs">` +
      evs.map(([c, i]) => { const md = save.medals[c.id], open = unlocked(i);
        const icon = md ? `<img class="medal" src="art/m_${["gold", "silver", "bronze"][md - 1]}.webp" data-fb="${["🥇", "🥈", "🥉"][md - 1]}">` : `<span class="m0">${open ? (c.kind === "ocean" ? "🌊" : c.kind === "relay" ? "🤝" : STROKES[c.laps[0]].emoji) : "🔒"}</span>`;
        return `<button class="ev panel ${open ? "" : "lock"}" data-ev="${i}" ${open ? "" : "disabled"}>${icon}<span><b>${c.title}</b><small>${c.rounds ? c.rounds.map(r => STAGE_NAMES[r]).join(" → ") + " · " : ""}${open ? (save.best[c.id] ? "Best " + fmt(save.best[c.id]) + " s" : "Not swum yet") : "Get a medal in the event before"}</small></span></button>`; }).join("") + `</div></div>`;
  });
  $("careerList").innerHTML = h; fixImgs($("careerList"));
  $("careerList").querySelectorAll("[data-ev]").forEach(b => b.onclick = () => { preFrom = "career"; openPre(careerDef(CAREER[+b.dataset.ev])); });
  $("seasonBtn").onclick = () => go("season");
}
let qPick = { stroke: "free", dist: 50, lvl: 0 };
function lvlButtons(el, cur, set) { el.innerHTML = MEETS.slice(0, topMeet() + 1).map((M, i) => `<button data-l="${i}" style="${i === cur ? "background:var(--accent);color:#fff" : ""}">${M.name}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.onclick = () => set(+b.dataset.l)); }
function renderQuick() {
  qPick.lvl = Math.min(qPick.lvl, topMeet());
  $("qStroke").innerHTML = Object.keys(STROKES).map(k => `<button data-s="${k}" style="${k === qPick.stroke ? "background:var(--accent);color:#fff" : ""}">${STROKES[k].emoji} ${STROKES[k].name}</button>`).join("");
  $("qStroke").querySelectorAll("button").forEach(b => b.onclick = () => { qPick.stroke = b.dataset.s; renderQuick(); });
  $("qDist").innerHTML = [50, 100].map(d => `<button data-d="${d}" style="${d === qPick.dist ? "background:var(--accent);color:#fff" : ""}">${d} m</button>`).join("");
  $("qDist").querySelectorAll("button").forEach(b => b.onclick = () => { qPick.dist = +b.dataset.d; renderQuick(); });
  lvlButtons($("qLevel"), qPick.lvl, l => { qPick.lvl = l; renderQuick(); });
  $("qLevel").insertAdjacentHTML("afterend", `<div class="row" id="qNightRow" style="margin-top:10px"><button id="qNight" style="${qPick.night ? "background:var(--accent);color:#fff" : ""}">🌙 Night race with fireworks ${qPick.night ? "ON" : "off"}</button><small style="font-weight:700;color:var(--soft)">Glow-in-the-dark suits shine at night!</small></div>`); const old = document.querySelectorAll("#qNightRow"); if (old.length > 1) old[0].remove(); $("qNight").onclick = () => { qPick.night = !qPick.night; renderQuick(); };
}
const meetRivals = lvl => (CAREER.find(c => c.meet === lvl && c.kind !== "ocean") || CAREER[0]).rivals;
$("qGo").onclick = () => { const s = qPick.stroke; preFrom = "quick"; openPre({ kind: "pool", night: qPick.night, title: (qPick.night ? "🌙 " : "") + `${qPick.dist} m ${STROKES[s].name}`, laps: L(s, qPick.dist / 25), rivals: meetRivals(qPick.lvl), meet: qPick.lvl, id: `q_${s}${qPick.dist}` }); };
function renderOceanSel() {
  const ev = { coral: "c4", kelp: "c8", storm: "c13" };
  $("oList").innerHTML = Object.keys(OCEANS).map(k => { const C = OCEANS[k], open = oceanOpen(k);
    return `<button class="tile panel ${open ? "" : "lock"}" data-o="${k}" ${open ? "" : "disabled"}><span class="e">${open ? ["🐠", "🌿", "⛈️"][Object.keys(OCEANS).indexOf(k)] : "🔒"}</span><b>${C.name}</b><span>${open ? C.tip + (save.best["o_" + k] ? " · Best " + fmt(save.best["o_" + k]) + " s" : "") : "Win a medal in the career's " + C.name + " first"}</span></button>`; }).join("");
  $("oList").insertAdjacentHTML("beforeend", `<button class="tile panel" data-boss="1"><span class="e"><img src="art/s3_kraken.webp" alt="" style="width:46px;height:46px;object-fit:contain" data-fb="🐙"></span><b>🐙 Kraken Boss</b><span>Race King Kraken across the sea: tentacles, then a whirlpool! ${save.ach && save.ach.kraken ? "· 👑 Tamed!" : ""}</span></button>`); fixImgs($("oList"));
  $("oList").querySelector("[data-boss]").onclick = () => { preFrom = "oceanSel"; const lvl = Math.min(topMeet(), 6); openPre({ kind: "ocean", ocean: "storm", boss: true, title: "🐙 Kraken Boss Race", rivals: [], meet: lvl, id: "boss_kraken" }); };
  $("oList").querySelectorAll("[data-o]").forEach(b => b.onclick = () => { const k = b.dataset.o; const c = CAREER.find(c => c.ocean === k); preFrom = "oceanSel"; openPre({ kind: "ocean", ocean: k, title: OCEANS[k].name + " Swim", rivals: c.rivals, meet: c.meet, id: "o_" + k }); });
}
let rLvl = 0;
function renderRelay() { rLvl = Math.min(rLvl, topMeet()); lvlButtons($("rLevel"), rLvl, l => { rLvl = l; renderRelay(); }); }
document.querySelectorAll("[data-relay]").forEach(b => b.onclick = () => { const md = b.dataset.relay === "medley"; preFrom = "relaySel"; openPre({ kind: "relay", title: md ? "4×25 m Medley Relay" : "4×25 m Free Relay", laps: md ? ["back", "breast", "fly", "free"] : L("free", 4), rivals: meetRivals(rLvl), meet: rLvl, id: "r_" + (md ? "medley" : "free") }); });
function renderTrain() {
  $("trainList").innerHTML = ["spd", "sta", "tec"].map(k => `<div class="train panel"><h3>${STATS[k].emoji} ${STATS[k].train}</h3><div style="font-weight:700">${STATS[k].name} level <b>${save.stats[k]}</b> / 10</div>
    <div class="meter"><i style="width:${save.stats[k] >= 10 ? 100 : save.xp[k]}%;background:var(--accent2)"></i></div><p style="font-size:13px;color:var(--soft);font-weight:600;margin:4px 0 8px">${STATS[k].tip} ${{ spd: "Dive and sprint 15 m as fast as you can.", sta: "Tap left, right, left, right for 10 seconds.", tec: "Swim 20 strokes right on the beat." }[k]}</p>
    <button class="big" data-t="${k}" style="font-size:17px;padding:8px 18px">Train ▶</button></div>`).join("");
  $("trainList").querySelectorAll("[data-t]").forEach(b => b.onclick = () => beginRace(TRAIN[b.dataset.t]()));
}
let preFrom = null;
function openPre(def) {
  leaveRace(); showScreen("pre"); state = "menu"; preDef = def;
  $("preTitle").textContent = (def.kind === "ocean" ? "🌊 " : def.kind === "relay" ? "🤝 " : "🏊 ") + def.title;
  $("preSub").textContent = (def.meetName ? def.meetName + " · " : "") + (def.kind === "ocean" ? OCEANS[def.ocean].tip : def.kind === "relay" ? "4 legs, 25 m each — you swim them all" : (def.laps.length * 25) + " m · " + def.laps.length + " lengths of a 25 m pool");
  const strokes = def.kind === "ocean" ? [] : [...new Set(def.laps)];
  $("preTips").innerHTML = SIMPLE() ? `<div class="tipRow panel"><b>🕹️ Simple</b><span>Tap <kbd>↑</kbd> in rhythm to swim, <kbd>Space</kbd> to breathe when you see 🫧${def.kind === "ocean" ? ", <kbd>←</kbd> <kbd>→</kbd> to steer" : ". Wait for the BEEP before diving (early = DQ)"}.</span></div>` + (def.laps && def.kind !== "ocean" ? [...new Set(def.laps)].map(st => `<div class="tipRow panel"><b>${STROKES[st].emoji} ${STROKES[st].name}</b><span>${TWO_HAND(st) ? "🙌 TWO-HAND touch at every wall and the finish: <kbd>Space</kbd> or <kbd>←</kbd>+<kbd>→</kbd>. A flip or one hand = DQ!" : st === "back" ? "↩ Flip turn at the wall with <kbd>Space</kbd>. No breathing needed — your face is out of the water!" : "↩ Flip turn at the wall with <kbd>Space</kbd>, just before you reach it."}</span></div>`).join("") : "") + (def.wild ? `<div class="tipRow panel"><b>🎉 Wild</b><span>Swim into 🦈 🫧 🏄 power-ups. Duck (<kbd>↓</kbd>) under 🦆 🏐 🦩, cannonballs and tidal waves!</span></div>` : "") : (def.kind === "ocean" ? [`<div class="tipRow panel"><b>🌊 Ocean</b><span>Tap Space (● STROKE) on the beat, steer with ← → or A D. Swim through every ring in order.</span></div>`]
    : strokes.map(s => `<div class="tipRow panel"><b>${STROKES[s].emoji} ${STROKES[s].name}</b><span>${STROKES[s].tip}</span></div>`)).join("") + (def.laps && def.laps.length > 1 && def.kind !== "relay" ? `<div class="tipRow panel"><b>↩ Turns</b><span>Press Space just before the wall (when it says TURN NOW) for a flip turn.</span></div>` : "");
  const lanesHTML = [`<div class="lane panel me">${por("you")}<span><b>You</b><small>${["spd", "sta", "tec"].map(k => STATS[k].emoji + save.stats[k]).join(" ")}</small></span></div>`]
    .concat((def.rivals || []).map(id => { const R = RIVALS[id] || ANIMALS[id]; return `<div class="lane panel">${por(id)}<span><b>${R.name}${id === def.star ? " ⭐" : ""}</b><small>${ANIMALS[id] ? R.tip : PERS[R.pers].name} — “${R.line}”</small></span></div>`; }));
  $("preLanes").innerHTML = lanesHTML.join(""); fixImgs($("preLanes"));
  diffButtons($("preDiff")); ctrlButtons($("preCtrl"));
  if (def.laps && def.kind !== "ocean" && def.kind !== "train") { const R = recordFor(def.laps, def.meet || 0); $("preSub").textContent += `  ·  🏅 Meet record ${R.meet.toFixed(2)} s · 🌍 World record ${R.world.toFixed(2)} s`; }
  if (def.stages && def.stages.length > 1) $("preSub").textContent += "  ·  " + def.stages.map((r, i) => (i === def.stage ? "▶ " : "") + STAGE_NAMES[r]).join(" → ") + " (top 3 go through)";
  $("preHint").textContent = def.career ? "Top 3 wins a medal and unlocks the next event." : "";
}
let preDef = null;
$("preGo").onclick = () => beginRace(preDef);
// locker
let lCat = "suit", lockerModel = null;
let lockerBg = null;
function renderLocker() {
  clearModels(); clearOcean(); showWorld("locker"); venueMood = 0; applyMood();
  const f = "art/bg_locker_" + THEME + ".jpg";
  if (!lockerBg || lockerBg.f !== f) { lockerBg = { f }; new THREE.TextureLoader().load(f, t => { t.colorSpace = THREE.SRGBColorSpace; lockerBg.t = t; if (state === "locker") scene.background = t; }, undefined, () => {}); }
  if (lockerBg.t) scene.background = lockerBg.t; scene.fog = null;
  lockerModel = addModel(myLook()); lockerModel.g.position.set(-1.2, 0.15, -2.2); lockerModel.g.rotation.y = Math.PI;
  $("lTabs").innerHTML = SHOP_CATS.map(([k, n]) => `<button data-c="${k}" class="${k === lCat ? "on" : ""}">${n}</button>`).join("");
  $("lTabs").querySelectorAll("button").forEach(b => b.onclick = () => { lCat = b.dataset.c; renderLocker(); });
  $("lItems").innerHTML = SHOP[lCat].map(it => { const own = save.owned[lCat].includes(it.id), eq = save.eq[lCat] === it.id;
    const bonus = "✨ just for looks";
    return `<div class="item panel ${eq ? "eq" : ""}"><img src="art/i_${lCat}_${it.id}.webp" alt="" data-sw="${hex(it.c1 || 0xdde8f0)},${hex(it.c2 || 0xbfd8e8)}"><b>${it.name}</b><small>${bonus}</small>
      ${eq ? "<small>✅ Wearing</small>" : own ? `<button data-eq="${it.id}">Wear</button>` : it.secret ? `<small>🔒 Secret: ${it.secret}</small>` : `<button data-buy="${it.id}" ${save.coins < it.cost ? "disabled" : ""}>🪙 ${it.cost}</button>`}</div>`; }).join("");
  $("lItems").querySelectorAll("img[data-sw]").forEach(im => im.addEventListener("error", () => { const [a, b] = im.dataset.sw.split(","); const d = document.createElement("div"); d.className = "sw"; d.style.background = `linear-gradient(135deg,${a} 50%,${b} 50%)`; im.replaceWith(d); }, { once: true }));
  $("lItems").querySelectorAll("[data-eq]").forEach(b => b.onclick = () => { save.eq[lCat] = b.dataset.eq; persist(); if (lCat === "suit" && item("suit", b.dataset.eq).silly) award("silly"); renderLocker(); });
  $("lItems").querySelectorAll("[data-buy]").forEach(b => b.onclick = () => { const it = item(lCat, b.dataset.buy); if (save.coins < it.cost) return; save.coins -= it.cost; save.owned[lCat].push(it.id); save.eq[lCat] = it.id; persist(); SFX.coin(); toast("🛍️ " + it.name + "!"); renderLocker(); refreshCoins(); });
  $("lSkins").innerHTML = SKINS.map((c, i) => `<button data-sk="${i}" style="background:${hex(c)};${i === save.skin ? "outline:3px solid var(--accent)" : ""}"></button>`).join("");
  $("lSkins").querySelectorAll("button").forEach(b => b.onclick = () => { save.skin = +b.dataset.sk; persist(); renderLocker(); });
  $("lHair").innerHTML = HAIR.map((c, i) => `<button data-hr="${i}" style="background:${hex(c)};${i === save.hair ? "outline:3px solid var(--accent)" : ""}"></button>`).join("");
  $("lHair").querySelectorAll("button").forEach(b => b.onclick = () => { save.hair = +b.dataset.hr; persist(); renderLocker(); });
  $("lHair").insertAdjacentHTML("afterend", `<div class="skins" id="lFace">${[["knight", "😀 Short hair"], ["rogue", "👧 Long hair"], ["mage", "🙂 Bob"]].map(([k, n]) => `<button data-fc="${k}" style="width:auto;padding:0 10px;border-radius:12px;${(save.face || "knight") === k ? "outline:3px solid var(--accent)" : ""}">${n}</button>`).join("")}</div>`); document.querySelectorAll("#lFace").forEach((e, i, all) => { if (i < all.length - 1) e.remove(); }); $("lFace").querySelectorAll("button").forEach(b => b.onclick = () => { save.face = b.dataset.fc; persist(); renderLocker(); });
  $("lHair").insertAdjacentHTML("beforeend", `<button title="Eyelashes" style="width:auto;padding:0 10px;border-radius:12px;${save.lashes ? "outline:3px solid var(--accent)" : ""}" id="lashBtn">👁️ lashes</button>`); $("lashBtn").onclick = () => { save.lashes = !save.lashes; persist(); renderLocker(); };
  if (lCat === "pet" && save.eq.pet && save.eq.pet !== "none") { $("lItems").insertAdjacentHTML("afterbegin", `<button class="big" id="trickBtn" style="grid-column:1/-1;font-size:16px;padding:8px">🎪 Do a trick!</button>`); $("trickBtn").onclick = () => petTrick(); }
  const g = gear(); $("lBonus").textContent = "Gear is just for looks — you get faster by training! 💪";
  refreshCoins();
}
// controls panel
function openCtrl() {
  const simpleRows = [["🕹️ Simple controls", "(change on the menu)"], ["<kbd>↑</kbd> / <kbd>W</kbd> tap", "Swim — tap in rhythm when the ring glows; hold to keep swimming slowly"], ["<kbd>Space</kbd>", "Breathe when the 🫧 sign shows"], ["<kbd>←</kbd> <kbd>→</kbd>", "Pool: swim too · Ocean: steer"], ["<kbd>S</kbd> / <kbd>↓</kbd>", "Wild Race: duck · Diving: tuck · Synchro: dive"], ["<kbd>↑</kbd> after the BEEP", "Dive in (before the beep = false start, disqualified)"], ["<kbd>Space</kbd> at the wall", "Freestyle/backstroke: flip turn · Breaststroke/butterfly: two-hand touch (also <kbd>←</kbd>+<kbd>→</kbd>) — needed at the finish too"], ["Relays", "Tap ↑ when your teammate touches"], ["<kbd>Shift</kbd> hold", "Sprint (tires you out)"], ["<kbd>1</kbd>–<kbd>4</kbd>", "Emotes 😄 😎 💦 🏆"], ["<kbd>C</kbd> · <kbd>Esc</kbd> · <kbd>K</kbd>", "Camera · pause · this panel"], ["📱 Touch", "Big 🏊 SWIM button, 🫧 breathe, ⬇ duck/tuck, ⚡ sprint, ◀ ▶ steer in the ocean"], ["🎮 Controller", "RT or Y swim, A breathe, left stick steers, D-pad ↓ duck"]];
  const rows0 = [["🎼 Pro controls", "(change on the menu)"], ["<kbd>Space</kbd>", "Dive after the beep · flip turn · relay take-off · ocean: stroke"], ["<kbd>A</kbd> / <kbd>←</kbd>", "Left arm · ocean: steer left"], ["<kbd>D</kbd> / <kbd>→</kbd>", "Right arm · ocean: steer right"],
    ["<kbd>A</kbd>+<kbd>D</kbd> together", "Both arms (breaststroke and butterfly)"], ["<kbd>W</kbd> / <kbd>↑</kbd>", "Breathe (breaststroke: kick)"], ["<kbd>Shift</kbd> hold", "Sprint: faster beat, tires you out"],
    ["<kbd>C</kbd>", "Switch camera (chase / TV)"], ["<kbd>Esc</kbd> / <kbd>P</kbd>", "Pause"], ["<kbd>K</kbd>", "This panel"],
    ["📱 Touch", "✋L and R✋ arms (◀ ▶ steer in the ocean), 🫧 breathe, ↩ GO dive/turn/stroke, ⚡ sprint"], ["🎮 Controller", "LB / RB arms, A dive/turn/stroke, Y breathe, X sprint, B camera, left stick steers in the ocean"],
    ["⭐ Tip", "Press each arm when its note reaches the ring. PERFECT timing in a row builds 🔥 FLOW for extra speed."]];
  const rows = SIMPLE() ? simpleRows : rows0;
  $("ctrlBody").innerHTML = `<div class="row panel" style="padding:8px 12px;margin-bottom:8px;font-weight:800;gap:14px"><label>🎵 Music <input type="range" id="volM" min="0" max="1" step="0.05" value="${Music.vol}"></label><label>🔊 Sounds <input type="range" id="volS" min="0" max="1" step="0.05" value="${SFX.vol}"></label><button class="musicBtn" id="ctrlMusic">${Music.on ? "🎵 On" : "🔇 Off"}</button></div><table class="ctab">${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table>`;
  $("volM").oninput = e => Music.setVol(+e.target.value); $("volS").oninput = e => SFX.setVol(+e.target.value);
  $("ctrlMusic").onclick = () => { SFX.init(); Music.start(); Music.toggle(); $("ctrlMusic").textContent = Music.on ? "🎵 On" : "🔇 Off"; paintThemeBtns(); };
  $("ctrl").classList.add("on"); if (state === "race") paused = true;
}
function closeCtrl() { $("ctrl").classList.remove("on"); if (state === "race" && !$("pause").classList.contains("on") && !$("hint").classList.contains("on")) paused = false; }
$("ctrlClose").onclick = closeCtrl;
document.querySelectorAll(".ctrlBtn").forEach(b => b.onclick = openCtrl);
// theme + sound
function paintThemeBtns() { document.querySelectorAll(".musicBtn").forEach(b => { b.textContent = Music.on ? "🎵" : "🔇🎵"; b.title = Music.on ? "Music on" : "Music off"; }); document.querySelectorAll(".themeBtn,#titleTheme").forEach(b => { b.textContent = THEME === "cozy" ? "🚀" : "☕"; b.title = THEME === "cozy" ? "Switch to the Space look" : "Switch to the Cozy look"; }); document.querySelectorAll(".soundBtn,#titleSound").forEach(b => b.textContent = SFX.muted ? "🔇" : "🔊"); }
function setTheme(v) {
  THEME = v; document.documentElement.dataset.theme = v; const dom = location.hostname.endsWith("hardywu.com") ? ";domain=.hardywu.com" : "";
  try { document.cookie = "hw_theme=" + v + ";path=/;max-age=31536000;SameSite=Lax" + dom; localStorage.setItem("hw-theme", v); } catch (e) {}
  applyTheme(); paintThemeBtns(); updateBoard(); checkCover(); if (state === "locker") renderLocker();
}
document.querySelectorAll(".themeBtn,#titleTheme").forEach(b => b.onclick = () => setTheme(THEME === "cozy" ? "space" : "cozy"));
document.querySelectorAll(".soundBtn,#titleSound").forEach(b => b.onclick = () => { SFX.init(); SFX.toggle(); paintThemeBtns(); });
document.querySelectorAll(".musicBtn").forEach(b => b.onclick = () => { SFX.init(); Music.start(); Music.toggle(); paintThemeBtns(); });
$("playBtn").onclick = () => { SFX.init(); Music.start(); go("menu"); };
function checkCover() { const im = new Image(); im.onload = () => $("title").classList.remove("noart"); im.onerror = () => $("title").classList.add("noart"); im.src = "art/cover_" + THEME + ".jpg"; }
checkCover(); paintThemeBtns(); refreshCoins();

// ---------------- main loop ----------------
let last = performance.now();
function step(dt) {
  const realDt = dt; if (state === "race" && race && race.slow > 0) dt *= 0.3;
  tWorld += dt;
  if (state === "race" && race && !paused) { if (race.kind === "ocean") updateOcean(dt); else if (race.kind === "dive") updateDive(dt); else if (race.kind === "synchro") updateSynchro(dt); else if (race.kind === "slide") updateSlide(dt); else if (race.kind === "rings") updateRingDive(dt); else if (race.kind === "joust") updateJoust(dt); else if (race.kind === "petrace") updatePetRace(dt); else { const ff = race.ff > 1 && race.kind === "pool" && race.phase !== "done" ? race.ff : 1; for (let i = 0; i < ff && race; i++) { if (ff > 1 && P.started) botTick(); updatePool(dt); if (state !== "race") break; } } }
  funTick(dt, realDt); fun2Tick(dt); if (state === "meet") updateMeet(dt); if (state === "house") updateHouse(dt);
  if (state === "results" && stageModel) poseSwimmer(stageModel, "free", stageMood, tWorld, dt);
  if (state === "locker" && lockerModel) { poseSwimmer(lockerModel, "free", "stand", tWorld, dt); }
  if (!paused || state !== "race") updateFx(dt);
  if (pool.visible) { updatePeople(tWorld, crowd.hype); if (crowd.hype > 0.85 && Math.random() < 0.002 && PEOPLE.wave == null) PEOPLE.wave = -3; } setPeopleVisible(pool.visible); crowd.mb.visible = crowd.mh.visible = false;
  if (msgT > 0 && (msgT -= dt) <= 0) $("msg").style.opacity = 0; if (subT > 0 && (subT -= dt) <= 0) $("sub").style.opacity = 0;
  if (qualT > 0 && (qualT -= dt) <= 0) $("qual").style.opacity = 0; if (toastT > 0 && (toastT -= dt) <= 0) $("toast").style.display = "none";
}
// which music fits the current screen
let musicT = 0;
function musicTick(dt) {
  if ((musicT -= dt) > 0) return; musicT = 0.4;
  let th = "menu", I = 0;
  if (state === "race" && race) {
    const k = race.kind; th = k === "ocean" ? "ocean" : k === "dive" ? "dive" : k === "synchro" ? null : race.def && race.def.wild ? "wild" : (k === "slide" || k === "rings" || k === "joust" || k === "petrace") ? "park" : "race";
    if (th === "race" && race.me && race.laps) { const me = race.me; if (me.lap >= race.laps.length - 1 && race.kind !== "relay") I = 0.6; if (race.sw && race.sw.some(e => !e.isMe && Math.abs(e.dist - me.dist) < 1.2 && me.st === "swim")) I = 1; if (race.kind === "relay" && me.leg >= 3) I = 0.8; }
  } else if (state === "locker" || state === "house") th = "locker";
  else if ($("fun").classList.contains("on") && /Party|Pool/.test($("funTitle").textContent)) th = "park";
  Music.set(th); Music.intensity(I);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; frameStamp = now;
  pollPad();
  if (!simMode) step(dt);
  musicTick(dt);
  const covered = ["title", "menu", "career", "quick", "oceanSel", "relaySel", "train", "pre", "fun"].some(s => $(s).classList.contains("on"));
  if (!covered || state === "locker" || state === "results") { updateCamera(dt); if (state === "race") updateHUD(); renderer.render(scene, camera); }
}
requestAnimationFrame(frame);

// ---------------- test hooks (used by the automatic tests) ----------------
let botNoise = 0;
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
function botDive() {
  const dv = race.dv; if (!dv) return;
  if (dv.phase === "ready") { if (meterVal(dv.t) > 0.985 && dv.t > 0.5) press("act"); held.duck = false; return; }
  if (dv.phase !== "air") { held.duck = false; return; }
  if (!dv.twisted && race.def.ev !== "dsplash") { dv.twisted = true; press("L"); }
  const tRem = (dv.vy + Math.sqrt(Math.max(0, dv.vy * dv.vy + 2 * 9.8 * (dv.y - 0.35)))) / 9.8;
  if (race.def.ev === "dsplash") { held.duck = true; return; }
  const maxTh = dv.th + 2.0 * tRem, target = Math.floor(maxTh - 0.5) + 0.5;
  held.duck = dv.th + 0.42 * tRem < target - 0.01;
}
function botSimple() {
  const me = race.me, T = race.T;
  if (!P.started) { if (window.__earlyDive && T >= -0.4 && !P.falseStart) press("B"); if (T >= 0.06 + (botNoise ? Math.abs(botNoise) : 0)) press("B"); return; }
  if (race.kind === "relay" && me.st === "xchg") { if (T >= me.touchT + 0.1) press("B"); return; }
  if (me.st !== "swim") return;
  if (race.kind === "ocean") { const R = race.rings[Math.min(me.ring, race.rings.length - 1)]; let want = Math.atan2(R.x - me.x, R.z - me.z);
    for (const j of race.jellies) { const d = Math.hypot(j.x - me.x, j.z - me.z); if (d < 5) { const a = Math.atan2(j.x - me.x, j.z - me.z), dd = angDiff(me.h, a); if (Math.abs(dd) < 0.6) want += dd > 0 ? -0.7 : 0.7; } }
    const d = angDiff(me.h, want); held.L = d > 0.05; held.R = d < -0.05; }
  if (P.breathDue && breathN(STROKES[curStroke()]) && P.lastT != null && T - P.lastT > 0.15) { press("act"); return; }
  if (race.kind !== "ocean") { const W = wallInfo(me); if (W.w <= 0.9 && P.wallDone !== me.lap && (W.two || !W.end)) { press("act"); return; } }
  if (P._ji !== P.idx) { P._ji = P.idx; P._j = botNoise ? gauss() * botNoise : 0; }
  if (P.lastT == null || T >= P.lastT + beatLen() * 1.02 + P._j) press("B");
  held.spr = race.kind !== "ocean" && race.total - me.dist < 10 && P.stam > 0.35;
}
function botTick() {
  if (!race || race.phase === "done") return; const me = race.me, T = race.T;
  if (race.kind === "dive") return botDive();
  if (race.kind === "slide") { const st = race.st; held.L = st.a > 0.08; held.R = st.a < -0.08; if (T > 0 && st.d < 7 && (race._bt = (race._bt || 0) + 1) % 12 === 0) press("B"); return; }
  if (race.kind === "rings") { held.L = held.R = held.B = held.duck = false; if (T < 0 || race.surf > 0) return; if (race.air < 0.18) { press("act"); return; }
    const tgt = race.rings.filter(r => !r.got).sort((a, b) => Math.hypot(a.x - race.x, a.z - race.z) - Math.hypot(b.x - race.x, b.z - race.z))[0]; if (!tgt) return;
    const dx = tgt.x - race.x, dz = tgt.z - race.z; held.L = dx > 0.2; held.R = dx < -0.2; held.B = dz > 0.2; held.duck = dz < -0.2; return; }
  if (race.kind === "joust") { const b = race.b; if (!b || b.phase !== "aim") return; if (b.warn && b.qo == null && !b.dodge && b.t > b.oppAt - 0.2) press("duck"); if (b.q == null && joustMeter(b.t) > 0.94) press("B"); return; }
  if (race.kind === "petrace") { if (T > 0 && (race.lastTap == null || T - race.lastTap > 0.42)) press("B"); return; }
  if (race.kind === "synchro") { for (const n of race.notes) if (!n.res && T >= n.t + (botNoise ? (n.j = n.j != null ? n.j : gauss() * botNoise) : 0)) { press({ L: "L", R: "R", B: "B", A: "act", D: "duck" }[n.k]); break; } return; }
  if (race.wild && me.st === "swim") { const dangerAhead = race.items.some(it => it.e === me && !it.used && !WILD[it.type].good && it.d - me.dist > 0 && it.d - me.dist < 0.9) || (race.tidal && race.tidal.t < 0.6) || (race.cannon && race.cannon.e === me && race.cannon.t < 0.35); if (dangerAhead && P.duck <= 0) press("duck"); }
  if (race.train === "sta") { if (T > 0 && (race._bk = (race._bk || 0) + 1) % 5 === 0) press(SIMPLE() ? "B" : P.lastKick === "L" ? "R" : "L"); return; }
  if (SIMPLE()) return botSimple();
  if (!P.started) { if (window.__earlyDive && T >= -0.4 && !P.falseStart) press("act"); if (T >= 0.06) press("act"); return; }
  if (race.kind === "relay" && me.st === "xchg" && T >= me.touchT + 0.05) { press("act"); return; }
  if (me.st !== "swim") return;
  if (race.kind === "ocean") {
    const R = race.rings[Math.min(me.ring, race.rings.length - 1)]; let want = Math.atan2(R.x - me.x, R.z - me.z);
    for (const j of race.jellies) { const d = Math.hypot(j.x - me.x, j.z - me.z); if (d < 5) { const a = Math.atan2(j.x - me.x, j.z - me.z), dd = angDiff(me.h, a); if (Math.abs(dd) < 0.6) want += dd > 0 ? -0.7 : 0.7; } }
    const d = angDiff(me.h, want); held.L = d > 0.05; held.R = d < -0.05;   // L turns towards bigger h
  }
  const bt = beatLen(), next = P.lastT == null ? T : P.lastT + bt;
  if (STROKES[curStroke()].breathEvery && P.breathDue && P.lastT != null && T >= P.lastT + bt * 0.45 && T < next - 0.03) { press("B"); return; }
  if (race.kind !== "ocean") { const W = wallInfo(me); if (P.wallDone !== me.lap) {
    if (W.two && !window.__badFlip && W.w <= 0.9) { press("L"); press("R"); return; }
    if ((!W.two || window.__badFlip) && !W.end && W.w <= 1.2 && W.w >= 0.4) { press("act"); return; } } }
  if (P._ji !== P.idx + P.strokes * 1000) { P._ji = P.idx + P.strokes * 1000; P._j = botNoise ? gauss() * botNoise : 0; }
  if (T >= next + (P.lastT == null ? 0 : P._j)) { const sym = pattern()[P.idx % pattern().length]; if (sym === "LR") { press("L"); press("R"); } else if (sym === "S") press("act"); else press(sym); }
  held.spr = race.kind !== "ocean" && race.total - me.dist < 12 && P.stam > 0.3;
}
$("hFF").onclick = () => { if (!race) return; race.ff = (race.ff || 1) >= 4 ? 1 : (race.ff || 1) * 2; if (race.ff > 1) toast("⏩ " + race.ff + "× — autopilot swims for you; the clock still shows real race time"); };
window.__sd = {
  get state() { return state; }, get race() { return race; }, get P() { return P; }, save, CAREER,
  career(i, stage = 0) { beginRace(careerDef(CAREER[i], stage)); }, quick(stroke, dist, lvl = 0) { beginRace({ kind: "pool", title: dist + " m " + STROKES[stroke].name, laps: L(stroke, dist / 25), rivals: meetRivals(lvl), meet: lvl, id: "q_" + stroke + dist }); },
  ocean(k) { const c = CAREER.find(c => c.ocean === k); beginRace({ kind: "ocean", ocean: k, title: OCEANS[k].name, rivals: c.rivals, meet: c.meet, id: "o_" + k }); },
  relay(md, lvl = 0) { beginRace({ kind: "relay", title: "Relay", laps: md ? ["back", "breast", "fly", "free"] : L("free", 4), rivals: meetRivals(lvl), meet: lvl, id: "r_test" }); },
  train(k) { beginRace(TRAIN[k]()); }, mini(k, lvl = 0, extra) { beginRace(Object.assign({ kind: k, lvl, title: k, id: "t_" + k }, extra || {})); }, kraken(lvl = 3) { beginRace({ kind: "ocean", ocean: "storm", boss: true, title: "Kraken", rivals: [], meet: lvl, id: "boss_kraken" }); }, party: names => startParty(names), get partyState() { return party; }, openPack: () => openPack(), cup(i) { beginRace(cupDef(i)); }, dive(ev) { beginRace({ kind: "dive", ev, title: DIVES[ev].name, id: "dv_" + ev }); }, synchro(r) { beginRace({ kind: "synchro", routine: r, title: SYNCHRO[r].name, id: "sy_" + r }); },
  wild(stroke = "free", dist = 50, lvl = 0) { beginRace({ kind: "pool", wild: true, title: "Wild", laps: L(stroke, dist / 25), rivals: meetRivals(lvl), meet: lvl, id: "w_" + stroke + dist }); }, daily: () => daily(), openChest: () => openChest(), spin: () => spin(), award: id => award(id), go, setTheme, press, held, openPre,
  sim(sec, bot, noise = 0) { simMode = true; botNoise = noise; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { if (bot === "mash" || bot === "hold") { if (race && P) { if (!P.started && race.T > 0.05) press("B"); if (bot === "mash" && i % 5 === 0) press("B"); if (bot === "hold") held.B = true; if (P.breathDue && i % 7 === 0) press("act"); } } else if (bot) botTick(); step(1 / 60); if (state !== "race") break; } simMode = false; held.L = held.R = held.spr = held.B = false;
    return { state, place: race && race.me.place, time: race && race.me.time, dnf: race && !!race.me.dnf, perfect: P && P.perfect, res: $("resTitle").textContent }; },
  simAny(sec, fn) { simMode = true; const n = Math.round(sec * 60); let i = 0; for (; i < n; i++) { if (fn && fn() === false) break; step(1 / 60); } simMode = false; held.L = held.R = held.B = held.duck = held.spr = false; return i / 60; },
  sea: () => sea(), meet: () => MEET, meetMe: () => meetMe, startMeet: () => startMeet(), endDay: k => endDay(k), botTick: () => botTick(),
  hint(off) { save.hint = save.hintO = save.hintK = save.hintD = save.hintS = save.hintW = !!off; persist(); }
};
// the rigged swimmer model finished loading: refresh any swimmer already on screen
function onRigReady() { if (state === "locker") renderLocker(); }
