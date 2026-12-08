// Funny Folk Online — web edition (2026-12-08), ported from Hardy's Unity game
// (Assets/Scripts/FunnyFolkGame.cs). Same town, people, moves and jokes; plays with
// keyboard, mouse or touch. Saves to this browser. Map: 20x14 cells, y grows upward.
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var rnd = function (n) { return Math.floor(Math.random() * n); };   // 0..n-1
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

var TYPES = ["Snack", "Homework", "Internet", "Poop", "Ad", "Plunger"];
var PEOPLE = ["according_to_comments","angry_grandma","average_tuesday_boss","background_guard","balanced_unit","bluetooth_paladin","budget_math_goblin","canon_event_pigeon","economy_cooked","emergency_toilet_trap","final_printer","forgot_glasses","forgot_stone_cost","giant_box","grandmas_slipper","group_chat_storm","haaland_walk","homework_avalanche","ikea_wizard","lag_goblin","last_nugget","leaf_blower_dad","main_character_energy","one_hp_confidence","reverse_lawyer","royal_poop_golem","side_quest_moment","skibidi_stink_summoner","skill_issue_wizard","support_potato","suspicious_chicken","tax_collector","the_algorithm","touch_grass","unskippable_ad","wifi_router"];
var EQUIP = { "Cardboard Helmet": [0, 5, "+5 Defense"], "Grandma's Slipper": [7, 0, "+7 Attack"], "Wi-Fi Cape": [3, 3, "+3 Attack, +3 Defense"], "Golden Plunger": [10, 0, "+10 Attack"] };
var GUARDIANS = {
  grandma: { x: 5, y: 8, label: "GRANDMA", color: "#f28cb3", person: "Angry Grandma", words: "Wear a sweater. Also take this Treat before I call your mother.", type: "Ad", portrait: "angry_grandma" },
  chef: { x: 8, y: 5, label: "CHEF", color: "#ffbf33", person: "Nugget Chef", words: "The secret ingredient is that there was only one nugget left.", type: "Snack", portrait: "last_nugget" },
  router: { x: 12, y: 6, label: "ROUTER", color: "#33bfff", person: "Router Ranger", words: "Internet Woods has excellent signal unless somebody stands in front of me.", type: "Internet", portrait: "wifi_router" },
  coach: { x: 16, y: 7, label: "COACH", color: "#d9d940", person: "Homework Coach", words: "Homework types pressure Internet monsters. Due date: immediately.", type: "Homework", portrait: "homework_avalanche" },
  pete: { x: 2, y: 5, label: "PETE", color: "#40ccd9", person: "Plunger Pete", words: "Plunger beats Poop. I trained twelve years to say that.", type: "Plunger", portrait: "emergency_toilet_trap" },
  mayor: { x: 17, y: 6, label: "MAYOR", color: "#8c591f", person: "Mayor Number Two", words: "Welcome to Poop Land. Please wipe your shoes after leaving.", type: "Poop", portrait: "skibidi_stink_summoner" }
};
// Things on the map, in the order the original checks them (first match wins).
var SPOTS = [
  { id: "pc", x: 3, y: 10, label: "PC", color: "#3373ff", icon: "💻", talk: "Heal at the PC" },
  { id: "mart", x: 6, y: 10, label: "MART", color: "#1acc73", icon: "🛒", talk: "Shop at the MART" },
  { id: "rival", x: 15, y: 9, label: "RIVAL", color: "#e64040", portrait: "suspicious_chicken", talk: "Battle Rival Kevin" },
  { id: "boss", x: 11, y: 3, label: "BOSS", color: "#a640cc", portrait: "royal_poop_golem", talk: "Face the BOSS" }
];
Object.keys(GUARDIANS).forEach(function (k) { var g = GUARDIANS[k]; SPOTS.push({ id: k, x: g.x, y: g.y, label: g.label, color: g.color, portrait: g.portrait, talk: "Talk to " + g.person }); });
var BIOMES = [
  ["Poop Land", 14, 18, 1, 5, "#613d14"], ["Ad Alley", 10, 13, 8, 11, "#8c33a6"], ["Homework Hills", 14, 17, 8, 11, "#b8ad2e"],
  ["Plunger Marsh", 2, 5, 1, 4, "#1a737a"], ["Snack Springs", 6, 9, 1, 4, "#e67347"], ["Internet Woods", 10, 13, 1, 5, "#1f59bf"]
];
var BIOME_TYPE = { "Poop Land": "Poop", "Ad Alley": "Ad", "Homework Hills": "Homework", "Plunger Marsh": "Plunger", "Snack Springs": "Snack", "Internet Woods": "Internet" };
function biome(x, y) { for (var i = 0; i < BIOMES.length; i++) { var b = BIOMES[i]; if (x >= b[1] && x <= b[2] && y >= b[3] && y <= b[4]) return b[0]; } return "Giggle Path"; }
function isGrass(x, y) { return biome(x, y) !== "Giggle Path"; }
function isBlocked(x, y) { return (x === 9 && y > 5 && y < 12) || (y === 6 && x > 2 && x < 7) || (x === 13 && y > 1 && y < 6); }
function isStrong(a, b) { return (a === "Snack" && b === "Homework") || (a === "Homework" && b === "Internet") || (a === "Internet" && b === "Snack") || (a === "Poop" && b === "Ad") || (a === "Ad" && b === "Plunger") || (a === "Plunger" && b === "Poop"); }
function beats(t) { for (var i = 0; i < TYPES.length; i++) if (isStrong(TYPES[i], t)) return TYPES[i]; }
function strongVs(t) { for (var i = 0; i < TYPES.length; i++) if (isStrong(t, TYPES[i])) return TYPES[i]; }
function typeHint(t) { return "Strong vs " + strongVs(t) + " • Weak vs " + beats(t); }
var ABILITY = { Snack: "Comfort Aura", Homework: "Deadline Pressure", Internet: "Lag Dodge", Poop: "Toxic Entrance", Ad: "Pop-Up Ambush", Plunger: "Clean Sweep" };
var ABILITY_TEXT = { "Comfort Aura": "heals 5 HP after attacking", "Deadline Pressure": "drains 1 enemy Energy at the start", "Lag Dodge": "20% chance to dodge", "Toxic Entrance": "makes the enemy Stinky at the start", "Pop-Up Ambush": "Blinds the enemy at the start", "Clean Sweep": "+25% damage to anyone with a status" };
var STATUS_TEXT = { Healthy: "", Paralyzed: "may skip turns", Dizzy: "may hit itself", Burned: "loses HP each turn", Stinky: "-4 Defense", Blind: "does less damage" };
function pretty(id) { return id.split("_").map(function (w) { return w ? w[0].toUpperCase() + w.slice(1) : w; }).join(" "); }
function art(p) { return "art/" + p + ".jpg"; }

// ---------- moves (data only, so a save can rebuild them) ----------
function movesFor(f) {
  var t = f.type;
  var special = { Poop: "Stink Cloud", Ad: "Unskippable Flash", Plunger: "Plunger Spin", Snack: "Mystery Fridge", Homework: "Pop Quiz Fog", Internet: "Blue Screen Blast" }[t];
  var effect = (t === "Poop" || t === "Snack") ? "Stinky" : (t === "Ad" || t === "Homework") ? "Blind" : t === "Plunger" ? "Dizzy" : "Paralyzed";
  var list = [
    { name: "Wi-Fi Headbutt", joke: "Buffering... BONK! Paralyze!", power: 15, cost: 1, type: "Internet", fx: "Paralyzed" },
    { name: "Homework Beam", joke: "Due yesterday. Now everybody is dizzy.", power: 11, cost: 1, type: "Homework", fx: "beam" },
    { name: "Spicy Emergency Snack", joke: "Heals you. Burns them. Nutrition!", power: 5, cost: 2, type: "Snack", fx: "snack" },
    { name: special, joke: "Inflicts " + effect + ". Very professional.", power: 25, cost: 3, type: t, fx: effect }
  ];
  for (var s = 1; s <= (f.evolutionStage || 0); s++) list.push({ name: t + " Evolution Blast", joke: "Evolution has no indoor voice.", power: 32 + s * 5, cost: 3, type: t });
  return list;
}

// ---------- state ----------
var SAVE_KEY = "funnyfolk_web_v1";
var S, mode = "title", enemy = null, battle = null, muted = false;
function fresh() {
  return { coins: 300, balls: 5, treats: 3, wins: 0, badges: [], met: [], party: [], active: 0, px: 7, py: 7,
    equipment: ["Cardboard Helmet", "Grandma's Slipper", "Wi-Fi Cape"], ach: {}, seen: {}, caught: {}, buys: 0, battles: 0, grassSteps: 0,
    msg: "Welcome to Funny Folk Online!" };
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { var j = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); if (j && j.party && j.party.length) return j; } catch (e) {} return null; }
try { muted = localStorage.getItem("funnyfolk_mute") === "1"; } catch (e) {}
function act() { return S.party[S.active]; }

function createFighter(name, type, portrait, level) {
  var f = { name: name, type: type, portrait: portrait, level: 1, xp: 0, evolutionStage: 0, energy: 5,
    maxHp: 70 + rnd(25), attack: 12 + rnd(6), defense: 8 + rnd(6), speed: 8 + rnd(7),
    equipment: "Nothing", equipAttack: 0, equipDefense: 0, status: "Healthy", statusTurns: 0, ability: ABILITY[type] };
  // Fix: in the Unity version a "level 9" enemy had level-1 stats. Now each level adds a little.
  for (var l = 2; l <= (level || 1); l++) { f.maxHp += 6; f.attack += 2; f.defense += 1; }
  f.level = level || 1; f.hp = f.maxHp; return f;
}

// ---------- sound (tiny WebAudio synth, nothing to download) ----------
var AC = null;
function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    var t0 = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type || "square"; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.06, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) {}
}
function seq(notes, step, type, vol) { notes.forEach(function (n, i) { if (n) tone(n, step * 0.9, type, vol, null, i * step); }); }
var SFX = {
  bump: function () { tone(110, 0.08, "square", 0.04); },
  talk: function () { seq([660, 880], 0.07, "square", 0.04); },
  encounter: function () { seq([392, 523, 659, 784, 1047], 0.07, "square", 0.05); },
  hit: function () { tone(220, 0.15, "sawtooth", 0.07, 80); },
  crit: function () { tone(880, 0.25, "sawtooth", 0.07, 110); },
  heal: function () { seq([523, 784, 1047], 0.08, "triangle", 0.08); },
  miss: function () { tone(500, 0.2, "triangle", 0.05, 900); },
  ok: function () { seq([523, 659, 784, 1047, 1319], 0.09, "square", 0.05); },
  fail: function () { seq([392, 330, 262, 196], 0.1, "square", 0.05); },
  level: function () { seq([523, 659, 784, 1047, 784, 1047, 1319], 0.08, "triangle", 0.09); },
  badge: function () { seq([523, 523, 784, 784, 1047, 0, 988, 1047], 0.12, "square", 0.05); },
  coin: function () { seq([988, 1319], 0.06, "square", 0.04); },
  faint: function () { tone(400, 0.6, "triangle", 0.08, 60); },
  ach: function () { seq([784, 988, 1175, 1568], 0.07, "triangle", 0.08); }
};

// ---------- achievements (new in the web edition) ----------
var ACH = [
  ["friend", "First Friend", "Recruit a wild funny person"], ["squad", "Squad Goals", "Have 4 funny people in your team"],
  ["super", "Super Effective", "Hit a type it is weak to"], ["crit", "Critical Comedy", "Land a critical hit"],
  ["glow", "Glow Up", "Evolve a funny person"], ["badge1", "First Badge", "Beat a Land Guardian"],
  ["badge6", "All Six Lands", "Win all six land badges"], ["chicken", "Chicken Tamer", "Beat Rival Kevin"],
  ["golden", "Golden Plunger", "Beat the Royal Poop Golem"], ["dex10", "People Watcher", "Meet 10 different funny people"],
  ["dexall", "Everybody's Here", "Meet all 36 funny people"], ["shop", "Big Spender", "Buy 5 things at the Mart"],
  ["clutch", "One HP Confidence", "Win a battle with 10% HP or less"]
];
function award(id) {
  if (S.ach[id]) return; S.ach[id] = Date.now();
  var a = ACH.filter(function (x) { return x[0] === id; })[0];
  toast("🏆 " + a[1] + " — " + a[2]); SFX.ach(); save();
}
var toastT;
function toast(t) { var el = $("toast"); el.textContent = t; el.className = "on"; clearTimeout(toastT); toastT = setTimeout(function () { el.className = ""; }, 2200); }
function landBadges() { return S.badges.filter(function (b) { return / Badge$/.test(b) && TYPES.indexOf(b.split(" ")[0]) >= 0; }).length; }

// ---------- screens ----------
function show(id) { ["title", "starter", "explore", "battle", "panel"].forEach(function (s) { $(s).classList.toggle("on", s === id); }); }
function setMode(m) { mode = m; render(); }
function render() {
  if (mode === "title") { show("title"); drawTitle(); }
  else if (mode === "starter") { show("starter"); drawStarter(); }
  else if (mode === "explore") { show("explore"); drawExplore(); }
  else if (/^battle|^bag|^moves|^switch/.test(mode)) { show("battle"); drawBattle(); }
  else { show("panel"); drawPanel(); }
  $("btnMute").textContent = $("btnMute2").textContent = muted ? "🔇" : "🔊";
}

function drawTitle() {
  var has = !!load(), h = "";
  if (has) h += '<button class="gold" data-t="continue">Continue adventure</button>';
  h += '<button class="go" data-t="new">' + (has ? "New adventure" : "Start adventure") + '</button>';
  $("titleBtns").innerHTML = h;
}
$("titleBtns").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.t === "continue") { S = load(); S.msg = "Welcome back to Giggle Town!"; SFX.talk(); setMode("explore"); }
  else {
    if (load() && !confirm("Start over? Your saved adventure will be replaced.")) return;
    S = fresh(); SFX.talk(); setMode("starter");
  }
});

var STARTERS = [["Emotional Support Potato", "Snack", "support_potato", "Snack • Healer"], ["Leaf-Blower Dad", "Homework", "leaf_blower_dad", "Homework • Pusher"], ["Lag Goblin", "Internet", "lag_goblin", "Internet • Energy thief"]];
function drawStarter() {
  $("starterCards").innerHTML = STARTERS.map(function (s, i) {
    return '<div class="card"><img src="' + art(s[2]) + '" alt=""><h3>' + s[0] + '</h3><p>' + s[3] + '<br><span style="font-size:12px">' + typeHint(s[1]) + '</span></p><button class="go" data-i="' + i + '">PICK ME</button></div>';
  }).join("");
}
$("starterCards").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  var s = STARTERS[+b.dataset.i], f = createFighter(s[0], s[1], s[2], 1);
  S.party.push(f); S.active = 0; S.seen[s[2]] = 1; S.caught[s[2]] = 1;
  S.msg = f.name + " joined because nobody else answered the group chat.";
  SFX.ok(); save(); setMode("explore");
});

// ---------- explore ----------
var cell = 30;
function nearSpot() {
  for (var i = 0; i < SPOTS.length; i++) { var s = SPOTS[i]; if (Math.abs(S.px - s.x) + Math.abs(S.py - s.y) <= 1) return s; }
  return null;
}
function goalText() {
  var a = act(), n = landBadges();
  if (!S.battles) return "🎯 Walk into the coloured grass to meet a wild funny person. The tan path is safe.";
  if (S.party.length < 2) return "🎯 In a battle, weaken a wild person, then BAG → Snack Ball to recruit them.";
  if (S.met.indexOf("Angry Grandma") < 0) return "🎯 Walk next to GRANDMA (pink) and press A to talk. She gives a free Level Treat!";
  if (n < 6) {
    var best = null;
    Object.keys(GUARDIANS).forEach(function (k) { var g = GUARDIANS[k]; if (S.badges.indexOf(g.type + " Badge") < 0 && (!best || isStrong(a.type, g.type))) best = g; });
    return "🎯 Badges " + n + "/6. Talk to a guardian twice to battle. Try " + best.person + " (" + best.type + ")" + (isStrong(a.type, best.type) ? " — your " + a.type + " partner is strong against them!" : ".");
  }
  if (S.badges.indexOf("Chicken Badge") < 0) return "🎯 All six land badges! Now beat Rival Kevin (red, top right).";
  if (S.badges.indexOf("Golden Plunger Badge") < 0) return "🎯 Face the Royal Poop Golem BOSS (purple). A Plunger type helps!";
  return "🏆 You beat Giggle Town! Folkdex: " + Object.keys(S.seen).length + "/36 met. Can you meet them all?";
}
function hpClass(f) { var r = f.hp / f.maxHp; return r <= 0.25 ? "bar low" : r <= 0.5 ? "bar mid" : "bar"; }
function drawExplore() {
  var a = act();
  $("hud").innerHTML = '<div class="row"><span>🪙 <b>' + S.coins + '</b></span><span>🍙 Balls <b>' + S.balls + '</b></span><span>🍬 Treats <b>' + S.treats + '</b></span><span>🏅 <b>' + S.badges.length + '</b></span><span>Wins <b>' + S.wins + '</b></span></div>' +
    '<div class="partner"><img src="' + art(a.portrait) + '" alt=""><div style="flex:1;min-width:0"><b>' + esc(a.name) + '</b> Lv.' + a.level + ' · ' + a.type + '<div class="' + hpClass(a) + '"><i style="width:' + Math.max(0, 100 * a.hp / a.maxHp) + '%"></i></div><span style="font-size:12px;color:var(--dim)">HP ' + Math.max(0, a.hp) + '/' + a.maxHp + ' · XP ' + a.xp + '/' + a.level * 50 + '</span></div></div>';
  $("goal").textContent = goalText();
  $("emsg").textContent = S.msg;
  var n = nearSpot();
  $("btnA").textContent = n ? "A · " + n.talk : "A · Talk";
  sizeMap(); drawMap();
}
var imgs = {};
function img(p) { if (!imgs[p]) { imgs[p] = new Image(); imgs[p].onload = function () { if (mode === "explore") drawMap(); }; imgs[p].src = p.indexOf(".") > 0 ? "art/" + p : art(p); } return imgs[p]; }
var view = { cols: 20, rows: 14, cx: 0, cr: 0 };
function sizeMap() {
  var box = $("mapBox"), c = $("map"), wide = innerWidth > 900;
  var w = wide ? box.clientWidth : innerWidth - 12, h = wide ? box.clientHeight : innerHeight - 420;
  cell = Math.floor(Math.min(w / 20, h / 14));
  // Small screens: zoom in and follow the player instead of shrinking the whole town.
  if (cell < 30) { cell = Math.min(36, Math.floor(w / 11)); }
  view.cols = Math.min(20, Math.floor(w / cell)); view.rows = Math.max(6, Math.min(14, Math.floor(h / cell)));
  var dpr = window.devicePixelRatio || 1;
  c.width = cell * view.cols * dpr; c.height = cell * view.rows * dpr; c.style.width = cell * view.cols + "px"; c.style.height = cell * view.rows + "px";
  c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
}
function camera() {
  view.cx = Math.max(0, Math.min(20 - view.cols, S.px - Math.floor(view.cols / 2)));
  view.cr = Math.max(0, Math.min(14 - view.rows, (13 - S.py) - Math.floor(view.rows / 2)));
}
function drawMap() {
  var c = $("map"), g = c.getContext("2d"), x, y, dpr = window.devicePixelRatio || 1;
  camera(); g.setTransform(dpr, 0, 0, dpr, -view.cx * cell * dpr, -view.cr * cell * dpr);
  g.fillStyle = "#060b1a"; g.fillRect(0, 0, 20 * cell, 14 * cell);
  var Y = function (yy) { return (13 - yy) * cell; };
  for (y = 0; y < 14; y++) for (x = 0; x < 20; x++) {
    var edge = x === 0 || y === 0 || x === 19 || y === 13 || isBlocked(x, y), b = biome(x, y);
    g.fillStyle = edge ? "#0f401c" : b === "Giggle Path" ? "#b8945a" : BIOMES.filter(function (q) { return q[0] === b; })[0][5];
    g.fillRect(x * cell, Y(y), cell - 1, cell - 1);
    if (!edge && b !== "Giggle Path" && (x + y) % 2 === 0) { g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x * cell + cell * .25, Y(y) + cell * .3, cell * .12, cell * .35); g.fillRect(x * cell + cell * .6, Y(y) + cell * .45, cell * .12, cell * .3); }
    if (edge && !(x === 0 || y === 0 || x === 19 || y === 13)) { g.fillStyle = "#1e6b33"; g.beginPath(); g.arc(x * cell + cell / 2, Y(y) + cell / 2, cell * .38, 0, 7); g.fill(); }
  }
  g.textAlign = "center"; g.textBaseline = "middle";
  var fs = Math.max(8, Math.round(cell * .32));
  g.font = "800 " + fs + "px sans-serif";
  [["POOP LAND", 16.5, 5], ["AD ALLEY", 11.5, 11], ["HOMEWORK HILLS", 15.5, 11], ["PLUNGER MARSH", 3.5, 4], ["SNACK SPRINGS", 7.5, 4], ["INTERNET WOODS", 11.5, 5]].forEach(function (l) {
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillText(l[0], l[1] * cell + 1, Y(l[2]) + cell * .5 + 1); g.fillStyle = "#fff"; g.fillText(l[0], l[1] * cell, Y(l[2]) + cell * .5);
  });
  var near = nearSpot();
  SPOTS.forEach(function (s) {
    var px = s.x * cell, py = Y(s.y);
    g.fillStyle = s.color; g.fillRect(px, py, cell - 1, cell - 1);
    if (s.portrait) { var im = img(s.portrait); if (im.complete && im.naturalWidth) g.drawImage(im, px + 2, py + 2, cell - 5, cell - 5); }
    else { g.font = Math.round(cell * .6) + "px sans-serif"; g.fillText(s.icon, px + cell / 2, py + cell / 2 + 1); }
    var gd = GUARDIANS[s.id], done = (gd && S.badges.indexOf(gd.type + " Badge") >= 0) || (s.id === "rival" && S.badges.indexOf("Chicken Badge") >= 0) || (s.id === "boss" && S.badges.indexOf("Golden Plunger Badge") >= 0);
    if (done) { g.font = Math.round(cell * .42) + "px sans-serif"; g.fillText("🏅", px + cell * .8, py + cell * .2); }
    g.font = "800 " + Math.max(8, Math.round(cell * .28)) + "px sans-serif";
    g.fillStyle = "rgba(0,0,0,.75)"; g.fillRect(px - cell * .3, py + cell * .98, cell * 1.6, fs + 2);
    g.fillStyle = "#fff"; g.fillText(s.label, px + cell / 2, py + cell * .98 + (fs + 2) / 2);
    if (s === near) { g.strokeStyle = "#ffd12e"; g.lineWidth = 3; g.strokeRect(px - 1, py - 1, cell + 1, cell + 1); }
  });
  var pi = img("player_commander.png");
  if (pi.complete && pi.naturalWidth) { var ph = cell * 1.6, pw = ph * pi.naturalWidth / pi.naturalHeight; g.drawImage(pi, S.px * cell + cell / 2 - pw / 2, Y(S.py) + cell - ph, pw, ph); }
  else { g.fillStyle = "#fff"; g.beginPath(); g.arc(S.px * cell + cell / 2, Y(S.py) + cell / 2, cell * .4, 0, 7); g.fill(); }
}
function move(dx, dy) {
  if (mode !== "explore" || fbOpen()) return;
  var nx = Math.min(18, Math.max(1, S.px + dx)), ny = Math.min(12, Math.max(1, S.py + dy));
  if (isBlocked(nx, ny) || (nx === S.px && ny === S.py)) { SFX.bump(); return; }
  S.px = nx; S.py = ny;
  if (isGrass(nx, ny)) {
    S.grassSteps++;
    // First wild meeting is guaranteed within a few grass steps, so a new player isn't left wandering.
    var forced = !S.battles && S.grassSteps >= 3;
    if (forced || Math.random() < 0.18) { if (startWild()) return; }
  }
  var n = nearSpot();
  if (n && S.msg.indexOf("Press A") < 0 && n.id !== (move.lastNear || "")) S.msg = "Press A (Space) — " + n.talk + ".";
  move.lastNear = n ? n.id : "";
  drawExplore();
}
function healthyIndex() { for (var i = 0; i < S.party.length; i++) if (S.party[i].hp > 0) return i; return -1; }
function ensureHealthyActive() {
  if (act().hp > 0) return true;
  var i = healthyIndex(); if (i < 0) return false; S.active = i; return true;
}
function interact() {
  if (mode !== "explore" || fbOpen()) return;
  var s = nearSpot();
  if (!s) { S.msg = "There is nothing here, but you interacted with it extremely well."; SFX.bump(); return drawExplore(); }
  if (s.id === "pc") {
    S.party.forEach(function (f) { f.hp = f.maxHp; f.status = "Healthy"; f.statusTurns = 0; f.energy = 5; });
    S.msg = "The PC healed everyone, sorted 900 screenshots, and judged your desktop."; SFX.heal(); save(); return drawExplore();
  }
  if (s.id === "mart") { SFX.talk(); return setMode("shop"); }
  if (!ensureHealthyActive()) { S.msg = "Your whole team is too tired to battle. Visit the PC to heal."; SFX.bump(); return drawExplore(); }
  var a = act();
  if (s.id === "rival") {
    enemy = createFighter("Rival Kevin's Suspicious Chicken", "Ad", "suspicious_chicken", a.level + 1); enemy.maxHp += 25; enemy.hp = enemy.maxHp; enemy.kind = "rival";
    return beginBattle(true, "Rival Kevin challenges your whole squad! His Ad-type chicken keeps interrupting the battle.");
  }
  if (s.id === "boss") {
    enemy = createFighter("Royal Poop Golem", "Poop", "royal_poop_golem", a.level + 3); enemy.maxHp += 60; enemy.hp = enemy.maxHp; enemy.kind = "boss";
    return beginBattle(true, "SQUAD BOSS! Your collected monsters will assist against the Royal Poop Golem!");
  }
  var g = GUARDIANS[s.id];
  if (S.met.indexOf(g.person) < 0) {
    S.met.push(g.person); S.treats++; SFX.talk(); save();
    S.msg = g.person + ": “" + g.words + "” You received a Level Treat! Talk again to challenge this Land Guardian.";
    return drawExplore();
  }
  enemy = createFighter(g.person + "'s " + g.type + " Guardian", g.type, g.portrait, a.level + 2); enemy.maxHp += 35; enemy.hp = enemy.maxHp; enemy.kind = "guardian";
  beginBattle(true, g.person + " starts a Land Guardian squad battle! Win to earn the " + g.type + " Badge.");
}
function startWild() {
  if (!ensureHealthyActive()) { S.msg = "Something rustles in the grass, but your team is too tired. Heal at the PC!"; return false; }
  var b = biome(S.px, S.py), fav = BIOME_TYPE[b] || TYPES[rnd(6)], t = Math.random() < 0.7 ? fav : TYPES[rnd(6)];
  var p = PEOPLE[rnd(PEOPLE.length)];
  enemy = createFighter(pretty(p), t, p, Math.max(1, act().level + rnd(3) - 1)); enemy.kind = "wild";
  beginBattle(false, "A wild " + enemy.name + " appeared in " + b + "! It is " + t + " type.");
  return true;
}

// ---------- battle ----------
function applyStatus(f, st, turns) { f.status = st; f.statusTurns = turns; }
function beginBattle(team, intro) {
  var a = act();
  battle = { team: team, log: intro, lowWin: false };
  S.battles++; S.seen[enemy.portrait] = 1;
  if (Object.keys(S.seen).length >= 10) award("dex10");
  if (Object.keys(S.seen).length >= 36) award("dexall");
  a.status = "Healthy"; a.statusTurns = 0; a.energy = Math.max(a.energy, 3);
  if (a.ability === "Deadline Pressure") enemy.energy = Math.max(0, enemy.energy - 1);
  if (enemy.ability === "Deadline Pressure") a.energy = Math.max(0, a.energy - 1);
  if (a.ability === "Toxic Entrance") applyStatus(enemy, "Stinky", 2);
  if (enemy.ability === "Toxic Entrance") applyStatus(a, "Stinky", 2);
  if (a.ability === "Pop-Up Ambush") applyStatus(enemy, "Blind", 2);
  if (enemy.ability === "Pop-Up Ambush") applyStatus(a, "Blind", 2);
  SFX.encounter(); setMode("battle");
}
var fxQueue = [];
function pop(who, txt, heal) { fxQueue.push([who, txt, heal]); }
function canAct(f) {
  var pre = f === enemy ? battle.log + "  " : "";
  if (f.status === "Paralyzed" && Math.random() < 0.45) { battle.log = pre + f.name + " is paralyzed and cannot move!"; tick(f); return false; }
  if (f.status === "Dizzy" && Math.random() < 0.35) { var bump = Math.max(2, Math.floor(f.maxHp / 12)); f.hp -= bump; pop(f === enemy ? "e" : "y", "-" + bump); battle.log = pre + f.name + " got dizzy, walked into itself, and took " + bump + " damage!"; tick(f); return false; }
  return true;
}
function tick(f) {
  if (f.status === "Burned") { var burn = Math.max(3, Math.floor(f.maxHp / 12)); f.hp -= burn; pop(f === enemy ? "e" : "y", "-" + burn); battle.log += " " + f.name + " took " + burn + " burn damage!"; }
  if (f.statusTurns > 0) f.statusTurns--;
  if (f.statusTurns <= 0) { f.status = "Healthy"; f.statusTurns = 0; }
}
function dodged(f) { return f.ability === "Lag Dodge" && Math.random() < 0.2; }
function runFx(m, a, b) {
  if (m.fx === "beam") { b.energy = Math.max(0, b.energy - 2); applyStatus(b, "Dizzy", 2); }
  else if (m.fx === "snack") { var h = Math.min(a.maxHp - a.hp, 22); a.hp += h; if (h > 0) pop(a === enemy ? "e" : "y", "+" + h, true); applyStatus(b, "Burned", 3); }
  else if (m.fx === "Paralyzed") applyStatus(b, "Paralyzed", m.name === "Wi-Fi Headbutt" ? 2 : 3);
  else if (m.fx) applyStatus(b, m.fx, 3);
}
function useMove(m) {
  var a = act();
  if (a.energy < m.cost) { battle.log = "Not enough Energy. Your fighter checked the couch cushions. (Try REST.)"; SFX.bump(); return drawBattle(); }
  mode = "battle";
  if (!canAct(a)) { endOrEnemy(true); return; }
  if (dodged(enemy)) { battle.log = enemy.name + " used Lag Dodge! The attack is still loading."; SFX.miss(); endOrEnemy(true); return; }
  a.energy -= m.cost;
  var def = enemy.defense + (enemy.status === "Stinky" ? -4 : 0);
  var dmg = Math.max(1, m.power + a.attack + a.equipAttack - def);
  if (a.status === "Blind") dmg = Math.max(1, Math.floor(dmg * 0.6));
  if (a.ability === "Clean Sweep" && enemy.status !== "Healthy") dmg = Math.floor(dmg * 1.25);
  var strong = isStrong(m.type, enemy.type); if (strong) { dmg = Math.floor(dmg * 1.5); award("super"); }
  var crit = Math.random() < 0.12; if (crit) { dmg = Math.floor(dmg * 1.5); award("crit"); }
  enemy.hp -= dmg; pop("e", "-" + dmg); runFx(m, a, enemy);
  battle.log = a.name + " used " + m.name + " for " + dmg + " damage! " + (crit ? "CRITICAL COMEDY! " : "") + (strong ? "SUPER EFFECTIVE! " : "") + m.joke;
  (crit ? SFX.crit : SFX.hit)();
  if (battle.team) teamAssist();
  if (a.ability === "Comfort Aura" && a.hp > 0) { var h = Math.min(5, a.maxHp - a.hp); a.hp += h; if (h) battle.log += " Comfort Aura healed " + h + " HP."; }
  tick(a);
  endOrEnemy(true);
}
function teamAssist() {
  var total = 0, count = 0, a = act();
  S.party.forEach(function (al) { if (count >= 2 || al === a || al.hp <= 0) return; var hit = Math.max(2, Math.floor((al.attack + al.equipAttack) / 4)); if (isStrong(al.type, enemy.type)) hit = Math.floor(hit * 1.5); total += hit; count++; });
  if (total > 0) { enemy.hp -= total; battle.log += " Your squad jumped in for " + total + " assist damage!"; }
}
// Fix: the Unity version never checked for a knock-out from burns or dizziness, so a fighter
// could keep going below 0 HP. Every turn now ends here.
function endOrEnemy(enemyGoes) {
  if (enemy.hp <= 0) return win();
  if (act().hp <= 0) return faint();
  if (enemyGoes) enemyTurn();
  if (enemy.hp <= 0) return win();
  if (act().hp <= 0) return faint();
  drawBattle();
}
function enemyTurn() {
  var a = act();
  // Fix: the Unity version ticked statuses twice when the enemy was stuck.
  if (!canAct(enemy)) { a.energy = Math.min(5, a.energy + 1); enemy.energy = Math.min(5, enemy.energy + 1); return; }
  if (dodged(a)) { battle.log += " " + a.name + " used Lag Dodge!"; SFX.miss(); a.energy = Math.min(5, a.energy + 1); enemy.energy = Math.min(5, enemy.energy + 1); return; }
  // Fix: enemies now pay Energy for their moves like you do.
  var mv = movesFor(enemy).filter(function (m) { return m.cost <= enemy.energy; });
  if (!mv.length) { battle.log += "  " + enemy.name + " is out of Energy and catches its breath."; enemy.energy = Math.min(5, enemy.energy + 2); a.energy = Math.min(5, a.energy + 1); tick(enemy); return; }
  var m = mv[rnd(mv.length)];
  var def = a.defense + a.equipDefense + (a.status === "Stinky" ? -4 : 0);
  var dmg = Math.max(1, m.power + enemy.attack - def);
  if (enemy.status === "Blind") dmg = Math.max(1, Math.floor(dmg * 0.6));
  if (enemy.ability === "Clean Sweep" && a.status !== "Healthy") dmg = Math.floor(dmg * 1.25);
  a.hp -= dmg; pop("y", "-" + dmg); runFx(m, enemy, a);
  enemy.energy = Math.min(5, enemy.energy - m.cost + 1); a.energy = Math.min(5, a.energy + 1);
  battle.log += "  " + enemy.name + " replied with " + m.name + " for " + dmg + "!";
  setTimeout(SFX.hit, 250);
  if (enemy.ability === "Comfort Aura" && enemy.hp > 0) enemy.hp = Math.min(enemy.maxHp, enemy.hp + 5);
  tick(enemy);
}
function faint() {
  var a = act(); a.hp = 0; SFX.faint();
  var i = healthyIndex();
  if (i >= 0) {
    fxQueue.length = 0; S.active = i; var n = act(); n.status = "Healthy"; n.statusTurns = 0;
    battle.log = a.name + " fainted dramatically! Go, " + n.name + "!"; mode = "battle"; drawBattle(); return;
  }
  // Whole team down: wake up at the PC (the Unity version healed only the partner and left you in the grass).
  S.party.forEach(function (f) { f.hp = f.maxHp; f.status = "Healthy"; f.statusTurns = 0; f.energy = 5; });
  S.coins = Math.max(0, S.coins - 30); S.px = 3; S.py = 9; S.active = 0;
  S.msg = "You woke up at the Snack Center. Someone charged a 30-coin inconvenience fee.";
  enemy = null; save(); setMode("explore");
}
function win() {
  var a = act(), k = enemy.kind;
  S.wins++;
  var reward = k === "boss" ? 200 : k === "rival" ? 100 : k === "guardian" ? 75 : 40;
  S.coins += reward; S.treats++; a.xp += 25; a.energy = 5;
  S.party.forEach(function (f) { if (f !== a && f.hp > 0) f.xp += 8; });   // the squad learns by watching
  var msg = " You found a Level Treat!", big = false;
  if (k === "guardian") { var badge = enemy.type + " Badge"; if (S.badges.indexOf(badge) < 0) { S.badges.push(badge); msg += " NEW " + badge + "!"; big = true; award("badge1"); if (landBadges() >= 6) award("badge6"); } }
  if (k === "rival" && S.badges.indexOf("Chicken Badge") < 0) { S.badges.push("Chicken Badge"); msg += " You earned the Chicken Badge!"; big = true; award("chicken"); }
  if (k === "boss" && S.badges.indexOf("Golden Plunger Badge") < 0) { S.badges.push("Golden Plunger Badge"); S.equipment.push("Golden Plunger"); msg += " You earned the Golden Plunger Badge and equipment!"; big = true; award("golden"); }
  if (a.hp <= a.maxHp * 0.1) award("clutch");
  S.msg = "Victory! +" + reward + " coins." + msg;
  S.party.forEach(function (f) { var before = f.level; S.msg += levelUp(f); if (f.level > before && f !== a) S.msg += " (" + f.name + ")"; });
  (big ? SFX.badge : SFX.ok)();
  enemy = null; save(); setMode("explore");
}
function levelUp(f) {
  var out = "";
  while (f.xp >= f.level * 50) { f.xp -= f.level * 50; f.level++; f.maxHp += 10; f.hp = f.maxHp; f.attack += 3; f.defense += 2; out += " LEVEL UP!"; setTimeout(SFX.level, 500); }
  // Fix: jumping several levels at once can now trigger both evolutions.
  while ((f.level >= 5 && f.evolutionStage === 0) || (f.level >= 10 && f.evolutionStage === 1)) {
    f.evolutionStage++; f.name = (f.evolutionStage === 1 ? "Mega " : "Ultra ") + f.name.replace(/^Mega /, "");
    f.maxHp += 20; f.hp = f.maxHp; f.attack += 5; f.defense += 5;
    out += " EVOLUTION! " + f.name + " reached Form " + (f.evolutionStage + 1) + "!"; award("glow");
  }
  return out;
}
function tryRecruit() {
  if (enemy.kind !== "wild") { battle.log = "Guardians, rivals and bosses have jobs. They politely refuse the Snack Ball."; SFX.bump(); mode = "battle"; return drawBattle(); }
  if (S.balls <= 0) { battle.log = "No Snack Balls left. The Mart sells more."; SFX.bump(); return drawBattle(); }
  S.balls--;
  var chance = 0.25 + 0.55 * (1 - enemy.hp / enemy.maxHp);
  if (Math.random() < chance) {
    enemy.status = "Healthy"; enemy.statusTurns = 0; enemy.energy = 5; delete enemy.kind;
    S.party.push(enemy); S.caught[enemy.portrait] = 1; S.coins += 20;
    S.msg = enemy.name + " joined your party after seeing the dental plan!";
    award("friend"); if (S.party.length >= 4) award("squad");
    SFX.ok(); enemy = null; save(); setMode("explore");
  } else { battle.log = "It escaped because the snack was the wrong flavor."; SFX.fail(); mode = "battle"; endOrEnemy(true); }
}
function fighterCard(f, isEnemy) {
  var stat = f.status !== "Healthy" ? '<span class="chip" style="background:#5a2333">' + f.status + " · " + STATUS_TEXT[f.status] + "</span>" : "";
  return '<img src="' + art(f.portrait) + '" alt=""><div class="info"><div class="nm">' + esc(f.name) + ' <span style="color:var(--dim);font-weight:700">Lv.' + f.level + '</span></div>' +
    '<div class="' + hpClass(f) + '"><i style="width:' + Math.max(0, 100 * f.hp / f.maxHp) + '%"></i></div>' +
    '<div>HP ' + Math.max(0, f.hp) + '/' + f.maxHp + ' · <span class="pips" title="Energy">' + "●".repeat(Math.max(0, f.energy)) + "○".repeat(Math.max(0, 5 - f.energy)) + '</span></div>' +
    '<div><span class="chip">' + f.type + '</span><span style="font-size:12px;color:var(--dim)">' + typeHint(f.type) + '</span></div>' + stat +
    '<div class="ab" style="font-size:12px;color:var(--dim)">' + f.ability + ': ' + ABILITY_TEXT[f.ability] + (!isEnemy && f.equipment !== "Nothing" ? " · " + f.equipment : "") + '</div></div>';
}
function drawBattle() {
  var a = act();
  $("btitle").textContent = battle.team ? (enemy.kind === "boss" ? "BOSS BATTLE" : "SQUAD BATTLE — YOUR TEAM ASSISTS") : "RIDICULOUS BATTLE";
  $("fEnemy").innerHTML = fighterCard(enemy, true); $("fYou").innerHTML = fighterCard(a, false);
  $("bmsg").textContent = battle.log;
  var tip = "";
  if (S.wins < 2) tip = mode === "moves" ? "Tip: each move costs Energy (●). A move whose type beats " + enemy.type + " (" + beats(enemy.type) + ") does 1.5× damage." :
    enemy.kind === "wild" ? "Tip: ATTACK to weaken them. Low on HP? BAG → Snack Ball to recruit them!" : "Tip: in squad battles your other team members help with every attack.";
  $("btip").hidden = !tip; $("btip").textContent = tip;
  var h = "";
  if (mode === "battle") {
    h = '<button class="go" data-a="moves">ATTACK<small>choose a joke move</small></button><button data-a="bag">BAG<small>balls, juice, treats, switch</small></button>' +
      '<button data-a="rest">REST<small>+2 Energy</small></button><button data-a="run">RUN<small>' + (battle.team ? "leave the challenge" : "escape") + '</small></button>';
  } else if (mode === "moves") {
    movesFor(a).forEach(function (m, i) {
      var se = isStrong(m.type, enemy.type);
      h += '<button data-m="' + i + '"' + (a.energy < m.cost ? " disabled" : "") + (se ? ' style="border-color:#3ddc84"' : "") + '>' + esc(m.name) + ' [' + m.cost + 'E]' + (se ? " ⚡" : "") + '<small>' + esc(m.joke) + '</small></button>';
    });
    h += '<button class="wide" data-a="battle">BACK</button>';
  } else if (mode === "bag") {
    h = '<button data-a="ball"' + (enemy.kind !== "wild" ? " disabled" : "") + '>SNACK BALL (' + S.balls + ')<small>' + (enemy.kind === "wild" ? "try to recruit" : "only for wild people") + '</small></button>' +
      '<button data-a="juice">EMERGENCY JUICE<small>heal 25 HP</small></button>' +
      '<button data-a="treat"' + (S.treats ? "" : " disabled") + '>LEVEL TREAT (' + S.treats + ')<small>+30 XP</small></button>' +
      '<button data-a="switch"' + (S.party.length > 1 ? "" : " disabled") + '>SWITCH<small>send someone else</small></button>' +
      '<button class="wide" data-a="battle">BACK</button>';
  } else if (mode === "switch") {
    S.party.forEach(function (f, i) { h += '<button data-s="' + i + '"' + (f.hp <= 0 || i === S.active ? " disabled" : "") + '>' + esc(f.name) + '<small>Lv.' + f.level + ' ' + f.type + ' · HP ' + Math.max(0, f.hp) + '/' + f.maxHp + '</small></button>'; });
    h += '<button class="wide" data-a="bag">BACK</button>';
  }
  $("bact").innerHTML = h;
  while (fxQueue.length) {
    var q = fxQueue.shift(), card = $(q[0] === "e" ? "fEnemy" : "fYou"), d = document.createElement("div");
    d.className = "float" + (q[2] ? " heal" : ""); d.textContent = q[1]; d.style.left = (30 + rnd(40)) + "%"; card.appendChild(d);
    if (!q[2]) { card.classList.remove("hit", "flash"); void card.offsetWidth; card.classList.add("hit", "flash"); }
  }
}
$("bact").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b || b.disabled || !enemy) return;
  var a = act();
  if (b.dataset.m) return useMove(movesFor(a)[+b.dataset.m]);
  if (b.dataset.s) { S.active = +b.dataset.s; battle.log = a.name + " tags out. Go, " + act().name + "!"; SFX.talk(); mode = "battle"; return endOrEnemy(true); }
  var x = b.dataset.a;
  if (x === "moves" || x === "bag" || x === "battle" || x === "switch") { mode = x; return drawBattle(); }
  if (x === "run") { S.msg = "You escaped using the ancient technique of leaving."; enemy = null; SFX.miss(); save(); return setMode("explore"); }
  if (x === "rest") { mode = "battle"; a.energy = Math.min(5, a.energy + 2); battle.log = a.name + " took a dramatic nap. +2 Energy."; return endOrEnemy(true); }
  if (x === "ball") return tryRecruit();
  if (x === "juice") { mode = "battle"; var h = Math.min(25, a.maxHp - a.hp); a.hp += h; pop("y", "+" + h, true); SFX.heal(); battle.log = "Emergency Juice tastes like orange homework."; return endOrEnemy(true); }
  if (x === "treat") { mode = "battle"; S.treats--; a.xp += 30; battle.log = a.name + " ate a Level Treat and gained 30 XP!" + levelUp(a); return endOrEnemy(true); }
});

// ---------- panels: shop, team, equipment, folkdex ----------
var panelFrom = "explore";
function drawPanel() {
  var a = act(), h = "";
  if (mode === "shop") {
    $("ptitle").textContent = "The Questionable Mart";
    h = '<p>🪙 Coins: <b>' + S.coins + '</b> — Everything is fresh-ish and definitely fell off no truck.</p><div class="list">' +
      [["ball", "Snack Ball", 60, "Recruit wild people. Smells like cheese.", S.balls], ["treat", "Level Treat", 45, "+30 XP for your partner.", S.treats], ["heal", "Heal party", 35, "A motivational juice box for everyone.", ""]].map(function (it) {
        return '<div class="item"><div class="grow"><b>' + it[1] + '</b> — ' + it[2] + ' coins' + (it[4] !== "" ? ' · you have ' + it[4] : "") + '<br><span style="color:var(--dim)">' + it[3] + '</span></div><div class="btns"><button class="go" data-buy="' + it[0] + '"' + (S.coins < it[2] ? " disabled" : "") + '>Buy</button></div></div>';
      }).join("") + '</div><p id="shopMsg" style="color:#9fe3ff">' + esc(panelMsg) + '</p>';
  } else if (mode === "team") {
    $("ptitle").textContent = "Your Funny Monsters";
    h = '<p>Your partner leads in battle. In squad battles two others jump in to help. 🍬 Treats: <b>' + S.treats + '</b></p><div class="list">' + S.party.map(function (f, i) {
      return '<div class="item' + (f.hp <= 0 ? " faint" : "") + '"><img src="' + art(f.portrait) + '" alt=""><div class="grow"><b>' + esc(f.name) + '</b> Lv.' + f.level + ' · ' + f.type + ' · Form ' + (f.evolutionStage + 1) +
        '<div class="' + hpClass(f) + '"><i style="width:' + Math.max(0, 100 * f.hp / f.maxHp) + '%"></i></div><span style="font-size:12px;color:var(--dim)">HP ' + Math.max(0, f.hp) + '/' + f.maxHp + ' · XP ' + f.xp + '/' + f.level * 50 + ' · ATK ' + (f.attack + f.equipAttack) + ' DEF ' + (f.defense + f.equipDefense) + '<br>' + f.ability + ' · ' + f.equipment + '</span></div>' +
        '<div class="btns"><button data-lead="' + i + '"' + (i === S.active ? " disabled" : "") + '>' + (i === S.active ? "PARTNER" : "CHOOSE") + '</button><button data-eq="' + i + '">EQUIP</button><button data-feed="' + i + '"' + (S.treats ? "" : " disabled") + '>TREAT</button></div></div>';
    }).join("") + '</div><p style="color:#9fe3ff">' + esc(panelMsg) + '</p>';
  } else if (mode === "equip") {
    a = S.party[panelEquipFor] || act();
    $("ptitle").textContent = "Equipment Closet";
    h = '<p>Equipping: <b>' + esc(a.name) + '</b> · Current: ' + a.equipment + '</p><div class="list">' + S.equipment.map(function (it, i) {
      return '<div class="item"><div class="grow"><b>' + it + '</b> — ' + EQUIP[it][2] + '</div><div class="btns"><button class="go" data-wear="' + i + '"' + (a.equipment === it ? " disabled" : "") + '>' + (a.equipment === it ? "WEARING" : "EQUIP") + '</button></div></div>';
    }).join("") + '</div><p style="color:#9fe3ff">' + esc(panelMsg) + '</p>';
  } else if (mode === "dex") {
    $("ptitle").textContent = "Folkdex & Trophies";
    var seen = Object.keys(S.seen).length, got = Object.keys(S.caught).length;
    h = '<p>Met <b>' + seen + '</b>/36 funny people · Recruited <b>' + got + '</b>. Wild ones hide in the coloured grass.</p><div class="dex">' +
      PEOPLE.map(function (p) { var s = S.seen[p]; return s ? '<div><img src="' + art(p) + '" alt="">' + pretty(p) + (S.caught[p] ? " ⭐" : "") + '</div>' : '<div class="unseen"><span>?</span>???</div>'; }).join("") +
      '</div><h2 style="margin-top:18px">Trophies ' + Object.keys(S.ach).length + '/' + ACH.length + '</h2><div class="ach">' +
      ACH.map(function (x) { return '<div class="' + (S.ach[x[0]] ? "got" : "") + '"><b>' + (S.ach[x[0]] ? "🏆 " : "🔒 ") + x[1] + '</b>' + x[2] + '</div>'; }).join("") + '</div>';
  }
  $("pbody").innerHTML = h;
}
var panelMsg = "";
function openPanel(m) { panelMsg = ""; panelFrom = mode; setMode(m); }
function closePanel() {
  if (mode === "equip" && panelFrom !== "battle") { panelMsg = ""; return setMode("team"); }
  save(); setMode("explore");
}
$("pback").addEventListener("click", closePanel);
$("pbody").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b || b.disabled) return;
  var d = b.dataset;
  if (d.buy) {
    var cost = { ball: 60, treat: 45, heal: 35 }[d.buy]; if (S.coins < cost) return;
    S.coins -= cost; S.buys++; if (S.buys >= 5) award("shop"); SFX.coin();
    if (d.buy === "ball") { S.balls++; panelMsg = "Purchased one Snack Ball. It smells like cheese."; }
    if (d.buy === "treat") { S.treats++; panelMsg = "Purchased a Level Treat. The wrapper says probably edible."; }
    if (d.buy === "heal") { S.party.forEach(function (f) { f.hp = f.maxHp; f.status = "Healthy"; }); panelMsg = "Your party was healed with a motivational juice box."; }
  }
  if (d.lead) {
    var f = S.party[+d.lead];
    if (f.hp <= 0) { panelMsg = f.name + " is too tired to lead. Heal at the PC first."; SFX.bump(); }
    else { S.active = +d.lead; panelMsg = f.name + " is now leading the comedy expedition."; SFX.talk(); }
  }
  if (d.eq) { panelEquipFor = +d.eq; panelMsg = ""; mode = "equip"; }
  if (d.feed) { var g = S.party[+d.feed]; S.treats--; g.xp += 30; panelMsg = g.name + " ate a Level Treat and gained 30 XP!" + levelUp(g); SFX.heal(); }
  if (d.wear) {
    var who = S.party[panelEquipFor] || act(), it = S.equipment[+d.wear];
    who.equipment = it; who.equipAttack = EQUIP[it][0]; who.equipDefense = EQUIP[it][1];
    panelMsg = who.name + " equipped " + it + ". Fashion experts have left the server."; SFX.coin();
  }
  save(); render();
});
var panelEquipFor = 0;

// ---------- input ----------
function fbOpen() { var b = document.getElementById("hwfbBox"); return !!(b && b.classList.contains("on")); }
var DIRS = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
var lastStep = 0;
document.addEventListener("keydown", function (e) {
  var t = e.target;
  if (fbOpen() || (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable))) return;
  if (mode === "explore") {
    var d = DIRS[e.code];
    if (d) { e.preventDefault(); var now = Date.now(); if (now - lastStep < 110) return; lastStep = now; return move(d[0], d[1]); }
    if (e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter") { e.preventDefault(); return interact(); }
    if (e.code === "Tab") { e.preventDefault(); return openPanel("team"); }
    if (e.code === "KeyF") return openPanel("dex");
  } else if (/^(battle|moves|bag|switch)$/.test(mode)) {
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9) { var bs = $("bact").querySelectorAll("button"); if (bs[n - 1]) bs[n - 1].click(); }
    if (e.code === "Escape" || e.code === "Backspace") { if (mode !== "battle") { mode = mode === "switch" ? "bag" : "battle"; drawBattle(); } }
  } else if (/^(shop|team|equip|dex)$/.test(mode)) {
    if (e.code === "Escape" || e.code === "Tab") { e.preventDefault(); closePanel(); }
  }
});
// d-pad: tap = one step, hold = keep walking
var holdT = null;
function stopHold() { clearInterval(holdT); holdT = null; }
$("dpad").addEventListener("pointerdown", function (e) {
  var b = e.target.closest("button"); if (!b) return; e.preventDefault();
  var d = b.dataset.d.split(",").map(Number); move(d[0], d[1]); stopHold();
  holdT = setInterval(function () { if (mode !== "explore" || fbOpen()) return stopHold(); move(d[0], d[1]); }, 190);
});
["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { $("dpad").addEventListener(ev, stopHold); });
window.addEventListener("blur", stopHold);
// tapping the map takes one step toward the tapped square (tap a person to walk to them)
$("map").addEventListener("pointerdown", function (e) {
  if (mode !== "explore") return;
  var r = this.getBoundingClientRect(), cx = Math.floor((e.clientX - r.left) / cell) + view.cx, cy = 13 - (Math.floor((e.clientY - r.top) / cell) + view.cr);
  var dx = cx - S.px, dy = cy - S.py;
  if (!dx && !dy) return interact();
  var spot = SPOTS.filter(function (s) { return s.x === cx && s.y === cy; })[0];
  if (spot && Math.abs(dx) + Math.abs(dy) <= 1) return interact();
  stopHold();
  var stepToward = function () {
    if (mode !== "explore" || fbOpen()) return stopHold();
    var ddx = cx - S.px, ddy = cy - S.py; if (!ddx && !ddy) return stopHold();
    if (spot && Math.abs(ddx) + Math.abs(ddy) <= 1) { stopHold(); return interact(); }
    var ox = S.px, oy = S.py;
    if (Math.abs(ddx) >= Math.abs(ddy)) move(Math.sign(ddx), 0); else move(0, Math.sign(ddy));
    if (S.px === ox && S.py === oy && mode === "explore") { if (Math.abs(ddx) < Math.abs(ddy) || !ddy) move(Math.sign(ddx), 0); else move(0, Math.sign(ddy)); }
    if (S.px === ox && S.py === oy) stopHold();
  };
  stepToward(); holdT = setInterval(stepToward, 200);
});
$("btnA").addEventListener("click", interact);
$("btnTeam").addEventListener("click", function () { openPanel("team"); });
$("btnDex").addEventListener("click", function () { openPanel("dex"); });
$("btnMenu").addEventListener("click", function () { save(); setMode("title"); });
function toggleMute() { muted = !muted; try { localStorage.setItem("funnyfolk_mute", muted ? "1" : "0"); } catch (e) {} render(); }
$("btnMute").addEventListener("click", toggleMute); $("btnMute2").addEventListener("click", toggleMute);
window.addEventListener("resize", function () { if (mode === "explore") { sizeMap(); drawMap(); } });
window.__ff = { get S() { return S; }, get mode() { return mode; }, get enemy() { return enemy; }, startWild: startWild, move: move, interact: interact };
render();
})();
