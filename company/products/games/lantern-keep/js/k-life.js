/* Lantern Keep — the living world (2026-12-29, Barbara: "yes do the living world next", stage 4 of the Living Kingdom plan).
   Day and night (lights come on at night, fireflies), four seasons that change the land and the harvest, paths that wear into the
   grass where your people walk (and become stone roads; walking on them is faster), stone walls monsters must break through,
   fog over land nobody has explored yet, and places to discover: treasure chests, abandoned castles held by monsters, and
   independent villages that can join your kingdom. Also chimney smoke, birds and cloud shadows. */
"use strict";
const chestImg = new Image(); chestImg.src = "art/chest.png";
(function () {
  const { W, H, T, B, TILE } = K, rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
  const L = K.life = {};

  // ---------------- time of day and seasons ----------------
  L.DAY = 240; L.SEASON = 360;   // a whole day is 4 minutes, a season 6 minutes (a year = 24 minutes)
  L.SEASONS = [
    { name: "Spring", grow: 1.3, food: 1, text: "Spring: new people arrive 30% faster.", col: "#7fd36b" },
    { name: "Summer", grow: 1, food: 1.15, text: "Summer: farms grow 15% more food.", col: "#f5c45c" },
    { name: "Autumn", grow: 1, food: 1.35, wood: 1.1, text: "Autumn harvest: farms grow 35% more food. Store some for winter!", col: "#e0843a" },
    { name: "Winter", grow: 0.7, food: 0.6, text: "Winter: farms grow 40% less food and fewer people arrive.", col: "#9fc7e8" },
  ];
  L.season = S => Math.floor((S.time || 0) / L.SEASON) % 4;
  L.dayN = S => Math.floor(((S.time || 0) + 30) / L.DAY) + 1;
  L.phase = S => (((S.time || 0) + 30) % L.DAY) / L.DAY;            // 0 = sunrise
  L.dark = S => { const p = L.phase(S); return p < 0.55 ? 0 : p < 0.68 ? (p - 0.55) / 0.13 : p < 0.9 ? 1 : (1 - p) / 0.1; };
  L.isNight = S => L.dark(S) > 0.5;
  L.resMul = (S, res) => { const z = L.SEASONS[L.season(S)]; return res === "food" ? z.food : res === "wood" ? (z.wood || 1) : 1; };
  L.growMul = S => L.SEASONS[L.season(S)].grow;

  // ---------------- buildings: walls and joined villages ----------------
  Object.assign(B, {
    wall: { name: "Stone Wall", size: 1, hp: 700, claim: 0, build: 3, cost: { stone: 12 }, desc: "Monsters and enemies must break through. Your own people walk through. Drag to build a line." },
    hamlet: { name: "Village", size: 2, hp: 700, claim: 5, cap: 6, build: 0, cost: {}, desc: "A village that joined your kingdom. Room for 6 people." },
  });
  const bo = K.BUILD_ORDER.indexOf("tower"); if (!K.BUILD_ORDER.includes("wall")) K.BUILD_ORDER.splice(bo + 1, 0, "wall");
  // Kingdom Wall: one order walls every open edge tile of your land; buildings (watchtowers too) are left alone
  K.WALLALL = { cost: { gold: 30 } };
  L.wallEdge = function (S, f) { const out = [], own = S.own, T = K.T, t = S.map.t;
    for (let y = 1; y < K.H - 1; y++) for (let x = 1; x < K.W - 1; x++) { const i = K.idx(x, y); if (own[i] !== f) continue;
      let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const xx = x + dx, yy = y + dy; if (!K.inMap(xx, yy) || own[K.idx(xx, yy)] !== f) { edge = true; break; } }   // corners too, so nothing slips through diagonally
      if (!edge || K.BLOCKED(t[i]) || t[i] === T.GOLD || S.occ[i] || L.blocks(S, x, y, 1)) continue;   // water and mountains are walls already; gold, buildings (watchtowers!) and discoveries stay
      out.push([x, y]); }
    return out; };
  L.wallAll = function (S, f) { const k = S.k[f]; if (!k || !k.alive) return "";
    const spots = L.wallEdge(S, f); if (!spots.length) return "Your whole kingdom already has a wall around it.";
    if (!K.afford(k, K.WALLALL.cost)) return "The Kingdom Wall costs " + K.WALLALL.cost.gold + " gold.";
    K.pay(k, K.WALLALL.cost); for (const [x, y] of spots) { const i = K.idx(x, y); if (S.map.t[i] !== K.T.GRASS && S.map.t[i] !== K.T.MEADOW) { S.map.t[i] = K.T.GRASS; S.map.amt[i] = 0; S.dirtyTiles.push(i); } K.addB(S, f, "wall", x, y, true); }   // trees and rocks on the line are cleared K.occRefresh(S);
    if (K.human(S, f)) { K.msg(S, "A stone wall now runs around your whole kingdom (" + spots.length + " pieces). Your people walk through it; monsters must break it.", "good", f); K.sfx && K.sfx("done"); }
    return ""; };
  // walls stop anyone from another kingdom (or monsters) who walks into them; they turn and hit the wall instead
  L.wallBump = function (S, u) {
    if (u.fly || u.hp <= 0) return; const x = Math.floor(u.x), y = Math.floor(u.y); if (!K.inMap(x, y)) return; const id = S.occ[K.idx(x, y)]; if (!id) return; const w = K.get(S, id);
    if (!w || w.type !== "wall" || w.dead || w.f === u.f || (u.f < 3 && K.peace && K.peace(S, u.f, w.f))) return;
    u.x = u.px ?? u.x; u.y = u.py ?? u.y; if (u.kind !== "villager") u.tgt = w.id; };

  // ---------------- worn paths and roads ----------------
  L.PATH = 30; L.ROAD = 170;
  L.speed = (S, i) => { const v = S.trail ? S.trail[i] : 0; return v >= L.ROAD ? 1.4 : v >= L.PATH ? 1.25 : 1; };
  function trailStep(S) { const tr = S.trail || (S.trail = new Uint8Array(W * H)), t = S.map.t;
    for (const u of S.units) { if (u.f > 2 || u.hp <= 0 || u.fly || !(u.goal || (u.path && u.path.length))) continue; if (u.kind === "villager" ? !(u.carry || u.job) : !(u.order && (u.order.type === "move" || u.order.type === "attack"))) continue; /* only real trips wear paths, not people milling about */ const x = Math.floor(u.x), y = Math.floor(u.y); if (!K.inMap(x, y)) continue; const i = K.idx(x, y), v = t[i];
      if ((v === T.GRASS || v === T.MEADOW) && !S.occ[i]) tr[i] = Math.min(255, tr[i] + (u.kind === "villager" ? 3 : 1)); } }
  function trailFade(S) { const tr = S.trail; if (!tr) return; for (let i = 0; i < tr.length; i++) if (tr[i]) tr[i]--; }
  // packing a W×H byte grid into a short-ish string (for saves and for friends)
  L.pack = (a, q) => { if (!a) return undefined; q = q || 1; let s = ""; for (let i = 0; i < a.length; i++) s += String.fromCharCode(48 + Math.min(63, Math.floor(a[i] / q))); return s; };
  L.unpack = (s, q) => { const a = new Uint8Array(W * H); if (typeof s !== "string") return a; q = q || 1; for (let i = 0; i < a.length && i < s.length; i++) a[i] = Math.min(255, (s.charCodeAt(i) - 48) * q); return a; };

  // ---------------- places to discover ----------------
  const VNAMES = ["Oakhollow", "Bramblewick", "Millbrook", "Fernside", "Thistledown", "Applecross", "Willowmere", "Puddlecombe", "Hazelford", "Nettlebay"];
  const RNAMES = ["Old Greystone Keep", "Raven's Rest", "the Broken Bastion", "Duskwatch Fort", "the Sunken Tower"];
  function freeSpot(S, size, minD, used) { const castles = S.bld.filter(b => b.type === "castle").map(K.cen);
    for (let tries = 0; tries < 400; tries++) { const x = 3 + Math.floor(rnd() * (W - 6 - size)), y = 3 + Math.floor(rnd() * (H - 6 - size)); let ok = true;
      for (let yy = y - 1; yy <= y + size && ok; yy++) for (let xx = x - 1; xx <= x + size && ok; xx++) { const i = K.idx(xx, yy), v = S.map.t[i]; if ((v !== T.GRASS && v !== T.MEADOW) || S.occ[i] || S.own[i] >= 0) ok = false; }
      if (!ok || castles.some(c => Math.hypot(c.x - x, c.y - y) < minD) || used.some(o => Math.hypot(o.x - x, o.y - y) < 7) || (S.sites || []).some(o => Math.hypot(o.x - x, o.y - y) < 5)) continue;
      return { x, y }; } return null; }
  function makeSpots(S) { const out = [], v = VNAMES.slice().sort(() => rnd() - .5), rn = RNAMES.slice().sort(() => rnd() - .5); let id = 1;
    const add = (kind, size, minD, extra) => { const p = freeSpot(S, size, minD, out); if (p) out.push({ id: id++, kind, x: p.x, y: p.y, size, done: 0, ...extra }); };
    for (let i = 0; i < 3; i++) add("village", 2, 14, { name: v[i], asked: {}, trade: {}, angry: {} });
    for (let i = 0; i < 2; i++) add("ruin", 2, 16, { name: rn[i] });
    for (let i = 0; i < 6; i++) add("chest", 1, 9, {});
    S.spots = out;
    for (const z of out) if (z.kind === "ruin") { const kinds = ["troll", "crab", "boar", "spider"]; for (let i = 0; i < 4; i++) { const m = K.spawnUnit(S, 3, i === 0 ? "troll" : pick(kinds.slice(1)), { x: z.x + 1 + (rnd() - .5) * 2, y: z.y + 1 + (rnd() - .5) * 2 }); m.wild = { x: z.x + 1, y: z.y + 1 }; m.guard = z.id; } } }
  L.blocks = (S, x, y, s) => (S.spots || []).some(z => !z.done && x < z.x + z.size + 1 && x + s > z.x - 1 && y < z.y + z.size + 1 && y + s > z.y - 1);
  function discover(S) { const h = K.story && K.story.h; if (!h) return;
    for (const z of S.spots || []) { if (z.done) continue; const cx = z.x + z.size / 2, cy = z.y + z.size / 2;
      const near = S.units.filter(u => u.f < 3 && u.hp > 0 && Math.abs(u.x - cx) < 2.6 && Math.abs(u.y - cy) < 2.6 && S.k[u.f] && S.k[u.f].alive); if (!near.length) continue;
      const u = near[0], f = u.f, k = S.k[f], hum = h.human(S, f), who = u.hero ? K.HERO[u.hero].name : u.kind === "villager" ? "A villager" : "Your soldiers";
      if (z.kind === "chest") { const g = 80 + Math.floor(rnd() * 140), r2 = pick(["wood", "stone", "food"]), n2 = 60 + Math.floor(rnd() * 80); k.res.gold += g; k.res[r2] += n2; z.done = f + 1;
        S.fx.push({ kind: "txt", x: cx, y: cy, t: 0, life: 1.6, text: "+" + g + " gold", res: "gold", f }); if (hum) { h.say(S, f, who + " found a treasure chest: +" + g + " gold and " + n2 + " " + r2 + "!", "good"); if (f === 0 && !S.guest) K.sfx && K.sfx("done"); } }
      else if (z.kind === "ruin") { if (S.units.some(m => m.guard === z.id && m.hp > 0)) continue; z.done = f + 1; k.res.gold += 300; k.res.stone += 200; let art = null; if (rnd() < 0.4) { art = h.freeArt(S, f); if (art) h.giveArt(S, f, art, "found in " + z.name); }
        if (hum) { h.chron(S, f, k.name + " explored " + z.name + " and found its treasure.", "star"); h.say(S, f, "The monsters of " + z.name + " are gone! Inside: 300 gold and 200 stone" + (art ? " and the " + K.ARTS[art].name + "!" : "."), "goal"); } }
      else if (z.kind === "village") { if (!hum) continue; const s = h.st(S, f); if (z.asked[f] && S.time - z.asked[f] < 240) continue; if (s.court.some(c => c.ev === "village" && c.x.spot === z.id)) continue; z.asked[f] = S.time; villageCard(S, f, z); } }
  }
  function villageCard(S, f, z) { const h = K.story.h, s = h.st(S, f), angry = z.angry[f];
    const c = { id: S.caseN++, ev: "village", who: 0, name: "Elder of " + z.name, role: "an independent village", look: "farmer", from: -1, t: 90, x: { spot: z.id },
      text: angry ? "The elder of " + z.name + " frowns. \"You took our harvest last time. Why should we trust you now?\"" : "Your people have found " + z.name + ", a little village that belongs to no kingdom. The elder bows. \"We are only farmers. Will you protect us?\"",
      opts: [h.L("Welcome them into your kingdom", { cost: { gold: angry ? 300 : 150 }, likes: ["folk"], note: "6 people and new land join you" }), h.L("Trade with them", { likes: ["merchants"], note: "+0.4 gold every second" }), h.L("Demand a tribute", { dislikes: ["folk", "temple"], note: "200 gold now — they won't forget" })] };
    s.court.unshift(c); h.say(S, f, "You found the village of " + z.name + "! Its elder waits in your Court.", "court"); if (f === 0 && !S.guest) K.sfx && K.sfx("bell"); }
  function joinVillage(S, f, z, how) { const h = K.story.h, k = S.k[f];
    const b = K.addB(S, f, "hamlet", z.x, z.y, true); b.vname = z.name; z.done = f + 1; K.claimLand(S); K.occRefresh(S);
    for (let i = 0; i < 6; i++) { const v = K.spawnUnit(S, f, "villager", { x: z.x + 1 + (rnd() - .5) * 2, y: z.y + 2.2 }); v.x += 0; } k.pop += 6;
    h.chron(S, f, "The village of " + z.name + " joined " + k.name + (how ? " " + how : "") + ".", "crown"); }
  L.pickVillage = function (S, f, c, i) { const h = K.story.h, z = (S.spots || []).find(o => o.id === c.x.spot); if (!z || z.done) return "Too late — someone else got there first.";
    if (i === 0) { joinVillage(S, f, z); h.mood(S, f, { folk: 4 }); return "The village of " + z.name + " is now part of your kingdom! 6 people join you."; }
    if (i === 1) { z.trade[f] = 1; return z.name + " will trade with you: +0.4 gold every second."; }
    z.angry[f] = 1; delete z.trade[f]; S.k[f].res.gold += 200; return z.name + " pays 200 gold. They look at your soldiers with fear."; };
  L.autoVillage = (S, f, c) => { K.story.h.say(S, f, "The elder of " + c.name.replace("Elder of ", "") + " went home without an answer.", "warn"); };
  K.story.ext = Object.assign(K.story.ext || {}, { village: { pick: L.pickVillage, auto: L.autoVillage } });
  // rival kings take villages too, if nobody else does
  function rivalVillages(S) { for (const z of S.spots || []) { if (z.kind !== "village" || z.done) continue;
    const rivals = S.k.filter(k => k.alive && !K.story.h.human(S, k.f)); let best = null, bd = 26; for (const k of rivals) { const c = K.get(S, k.castle); if (!c) continue; const d = Math.hypot(c.x - z.x, c.y - z.y); if (d < bd) { bd = d; best = k; } }
    if (best && rnd() < 0.25) { joinVillage(S, best.f, z, "under its banner"); for (const k of S.k) if (k.alive && K.story.h.human(S, k.f)) K.story.h.say(S, k.f, "The village of " + z.name + " joined " + best.name + ".", "warn"); return; } } }

  // ---------------- every step (the host's game) ----------------
  L.step = function (S, dt) {
    if (S.over) return; if (!S.spots && S.time > 0.5) makeSpots(S);
    S.l1 = (S.l1 || 0) + dt; if (S.l1 >= 0.5) { S.l1 = 0; trailStep(S); discover(S); }
    S.l2 = (S.l2 || 0) + dt; if (S.l2 >= 12) { S.l2 = 0; trailFade(S); }
    S.l3 = (S.l3 || 0) + dt; if (S.l3 >= 1) { S.l3 = 0; for (const z of S.spots || []) for (const f in z.trade || {}) if (z.trade[f] && S.k[f] && S.k[f].alive && !z.done) S.k[f].res.gold += 0.4; }
    S.l4 = (S.l4 || 0) + dt; if (S.l4 >= 180) { S.l4 = 0; if (S.time > 720) rivalVillages(S); }
    const sz = L.season(S); if (S.lastSeason !== sz) { if (S.lastSeason !== undefined) for (const k of S.k) if (k.alive && K.story.h.human(S, k.f)) K.story.h.say(S, k.f, L.SEASONS[sz].text, sz === 3 ? "warn" : "good"); S.lastSeason = sz; }
  };

  // ---------------- fog of war (worked out on each player's own screen) ----------------
  L.fogOn = () => { try { return localStorage.getItem("lk.fog.off") !== "1"; } catch (e) { return true; } };
  let fogT = 0, fogCv = null, fogS = null;
  function fogReset(S) { S._seen = S._seen || new Uint8Array(W * H); S._vis = new Uint8Array(W * H); const c = K.get(S, S.k[0] && S.k[0].castle); if (c) mark(S, K.cen(c), 15, true); }
  function mark(S, p, r, seenOnly) { const x0 = Math.max(0, Math.floor(p.x - r)), x1 = Math.min(W - 1, Math.ceil(p.x + r)), y0 = Math.max(0, Math.floor(p.y - r)), y1 = Math.min(H - 1, Math.ceil(p.y + r)), r2 = r * r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x + .5 - p.x, dy = y + .5 - p.y; if (dx * dx + dy * dy <= r2) { const i = y * W + x; S._seen[i] = 1; if (!seenOnly) S._vis[i] = 1; } } }
  L.fogUpdate = function (S) { if (!S || !S.k || !S.k[0]) return; if (fogS !== S || !S._vis) { fogS = S; fogReset(S); }
    const vis = S._vis; vis.fill(0);
    for (let i = 0; i < W * H; i++) if (S.own[i] === 0) { vis[i] = 1; S._seen[i] = 1; }
    for (const b of S.bld) if (b.f === 0 && !b.dead) { const D = B[b.type]; mark(S, K.cen(b), (D.range || 0) + (D.claim || 1) + 3); }
    for (const u of S.units) if (u.f === 0 && u.hp > 0) mark(S, u, u.hero ? 7 : u.kind === "villager" ? 4 : 5.5);
    const g = fogCv || (fogCv = document.createElement("canvas")); g.width = W; g.height = H; const gc = g.getContext("2d"), img = gc.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const a = vis[i] ? 0 : S._seen[i] ? 110 : 238, n = ((i * 2654435761) >>> 0) % 13; img.data[i * 4] = 38 + n; img.data[i * 4 + 1] = 48 + n; img.data[i * 4 + 2] = 58 + n; img.data[i * 4 + 3] = a; }
    gc.putImageData(img, 0, 0); };
  L.shown = function (S, o) { if (!L.fogOn() || !S._vis || o.f === 0) return true; const p = o.type ? K.cen(o) : o, x = Math.floor(p.x), y = Math.floor(p.y); if (!K.inMap(x, y)) return true; const i = K.idx(x, y);
    return o.type ? !!S._seen[i] : !!S._vis[i]; };
  L.seenAt = (S, x, y) => !L.fogOn() || !S._seen || !!S._seen[K.idx(Math.max(0, Math.min(W - 1, Math.floor(x))), Math.max(0, Math.min(H - 1, Math.floor(y))))];
  L.fogTick = function (S, now) { if (now - fogT > 350 || fogS !== S) { fogT = now; L.fogUpdate(S); } };
  L.packFog = S => S._seen ? L.pack(S._seen) : undefined;
  L.loadFog = (S, str) => { if (str) { S._seen = L.unpack(str); fogS = null; } };

  // ---------------- drawing ----------------
  // season colours for the ground (used by K.drawGround)
  L.pal = function (S) { const z = L.season(S);
    return [{ grass: "#8fcf6a", meadow: "#b6e37f", tree: "#3f8f4a", water: "#5fb3e0", flowers: ["#ff8fa3", "#fff3a6", "#ffffff", "#c79bff"], fl: 0.6 },
      { grass: "#86c95c", meadow: "#c2e07a", tree: "#357f40", water: "#56ace0", flowers: ["#ff6f6f", "#fff3a6", "#ffd34d", "#ffffff"], fl: 0.5 },
      { grass: "#b5c46a", meadow: "#d9c36e", tree: null, trees: ["#d9822b", "#c9502f", "#e8b23a", "#9a6a2a"], water: "#5aa3cf", flowers: ["#e8b23a", "#c9502f"], fl: 0.25 },
      { grass: "#e3edf0", meadow: "#eef4f4", tree: "#4f7f5a", snow: 1, water: "#a9d4ea", flowers: ["#ffffff"], fl: 0.1 }][z]; };
  let groundSeason = -1;
  L.needGround = S => { const z = L.season(S); if (z !== groundSeason) { groundSeason = z; return true; } return false; };
  const roadImg = new Image(); roadImg.src = "art/road_tex.png"; let roadP = null;
  const roadPat = c => { if (roadP) return roadP; if (!roadImg.complete || !roadImg.naturalWidth) return null; roadP = c.createPattern(roadImg, "repeat"); if (roadP && roadP.setTransform) roadP.setTransform(new DOMMatrix().scale(0.55)); return roadP; };
  L.drawUnder = function (S, c, x0, y0, x1, y1, t) { // worn paths and roads, under everything else
    const tr = S.trail; if (!tr) return; const z = L.season(S), lvl = v => v >= L.ROAD ? 2 : v >= L.PATH ? 1 : 0;
    c.lineCap = "round"; c.lineJoin = "round";
    for (const pass of [1, 2]) { // dirt paths first, stone roads on top
      const pat = pass === 2 && roadPat(c);   // Barbara's paving stones
      c.strokeStyle = pat || (pass === 2 ? (z === 3 ? "#c2bcb2" : "#b3a58f") : (z === 3 ? "#d3c6b0" : "#cfae78")); c.fillStyle = c.strokeStyle; c.lineWidth = pass === 2 ? TILE * 0.5 : TILE * 0.34; c.globalAlpha = pass === 2 ? 1 : 0.8; c.beginPath();
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = lvl(tr[K.idx(x, y)]); if (a < pass) continue; const px = x * TILE + TILE / 2, py = y * TILE + TILE / 2; let link = false;
        for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const nx = x + dx, ny = y + dy; if (!K.inMap(nx, ny) || lvl(tr[K.idx(nx, ny)]) < pass) continue; if (dx && dy && (lvl(tr[K.idx(x + dx, y)]) >= pass || lvl(tr[K.idx(x, y + dy)]) >= pass)) continue; c.moveTo(px, py); c.lineTo(px + dx * TILE, py + dy * TILE); link = true; }
        if (!link) { c.moveTo(px + 0.1, py); c.lineTo(px, py); } }
      c.stroke(); c.globalAlpha = 1;
      if (pat) { if (z === 3) { c.strokeStyle = "rgba(240,246,250,.45)"; c.stroke(); } continue; }   // frost on the stones in winter
      if (pass === 2) { c.fillStyle = z === 3 ? "#d8d3ca" : "#cbbfa8"; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (lvl(tr[K.idx(x, y)]) === 2) { const h = (x * 31 + y * 17) % 7; c.beginPath(); c.arc(x * TILE + 10 + h, y * TILE + 12 + (h % 3) * 3, 3, 0, 7); c.arc(x * TILE + 20 - h / 2, y * TILE + 20, 2.6, 0, 7); c.fill(); } } } };
  const ruinImg = new Image(); ruinImg.src = "art/ruin.png";   // Barbara's ruins picture
  L.drawSpots = function (S, c, t) {
    for (const z of S.spots || []) { if (!L.seenAt(S, z.x + z.size / 2, z.y + z.size / 2)) continue; const x = z.x * TILE, y = z.y * TILE, s = z.size * TILE;
      if (z.kind === "chest") { if (z.done) continue; const bob = Math.sin(t * 3 + z.id) * 1.5; c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x + 16, y + 26, 11, 4, 0, 0, 7); c.fill();
        if (chestImg.complete && chestImg.naturalWidth) { c.drawImage(chestImg, x + 2, y + 2 + bob, 28, 28 * chestImg.naturalHeight / chestImg.naturalWidth); c.globalAlpha = 0.5 + Math.sin(t * 5 + z.id) * 0.4; c.fillStyle = "#fff6a6"; c.beginPath(); c.arc(x + 26, y + 4, 2.5, 0, 7); c.fill(); c.globalAlpha = 1; continue; }   /* Barbara's chest picture */
        c.fillStyle = "#8a5a33"; c.fillRect(x + 6, y + 12 + bob, 20, 13); c.fillStyle = "#a8703f"; c.beginPath(); c.moveTo(x + 6, y + 13 + bob); c.quadraticCurveTo(x + 16, y + 2 + bob, x + 26, y + 13 + bob); c.fill();
        c.fillStyle = "#f5c45c"; c.fillRect(x + 6, y + 14 + bob, 20, 2.5); c.fillRect(x + 14, y + 14 + bob, 4, 6); c.globalAlpha = 0.5 + Math.sin(t * 5 + z.id) * 0.4; c.fillStyle = "#fff6a6"; c.beginPath(); c.arc(x + 24, y + 6, 2.5, 0, 7); c.fill(); c.globalAlpha = 1; }
      else if (z.kind === "ruin" && ruinImg.complete && ruinImg.naturalWidth) { const w = s + 10, h = w * ruinImg.naturalHeight / ruinImg.naturalWidth; c.fillStyle = "rgba(0,0,0,.16)"; c.beginPath(); c.ellipse(x + s / 2, y + s - 4, s * .48, 6, 0, 0, 7); c.fill();
        if (z.done) c.globalAlpha = 0.75; c.drawImage(ruinImg, x + s / 2 - w / 2, y + s - h + 2, w, h); c.globalAlpha = 1; label(c, z.name, x + s / 2, y + s - h - 2, z.done ? "#5a4a35" : "#7a1f1f"); }
      else if (z.kind === "ruin") { c.fillStyle = z.done ? "#9e968c" : "#8c8379"; c.fillRect(x + 4, y + 20, 14, s - 24); c.fillRect(x + s - 22, y + 30, 16, s - 34); c.fillRect(x + 4, y + s - 12, s - 8, 8);
        c.fillStyle = "#a9a095"; for (let i = 0; i < 2; i++) c.fillRect(x + 4 + i * 8, y + 15, 5, 6); c.fillStyle = "#6f8f6a"; c.beginPath(); c.arc(x + 12, y + 22, 5, 0, 7); c.arc(x + s - 14, y + 32, 4, 0, 7); c.fill();
        label(c, (z.done ? "" : "") + z.name, x + s / 2, y + 2, z.done ? "#5a4a35" : "#7a1f1f"); }
      else if (z.kind === "village" && !z.done) { const cots = [[4, 20], [30, 8], [32, 34]]; for (const [dx, dy] of cots) { c.fillStyle = "#efe1c4"; c.fillRect(x + dx, y + dy + 8, 22, 14); c.fillStyle = "#9a7b5a"; c.beginPath(); c.moveTo(x + dx - 3, y + dy + 10); c.lineTo(x + dx + 11, y + dy); c.lineTo(x + dx + 25, y + dy + 10); c.fill(); c.fillStyle = "#6b4a2f"; c.fillRect(x + dx + 9, y + dy + 14, 5, 8); }
        c.fillStyle = "#fff"; c.fillRect(x + s - 6, y - 6, 2, 20); c.fillRect(x + s - 4, y - 6, 10, 6); label(c, "Village of " + z.name, x + s / 2, y - 10, "#3b2a10"); } } };
  L.label = (...a) => label(...a);
  function label(c, text, x, y, col) { c.font = "bold 10px system-ui, sans-serif"; c.textAlign = "center"; const w = c.measureText(text).width + 10; c.fillStyle = "#fffaf2e0"; c.fillRect(x - w / 2, y - 10, w, 13); c.fillStyle = col; c.fillText(text, x, y); }
  L.drawB = function (c, S, b, x, y, s, t) { const k = S.k[b.f] || { col: "#888", roof: "#666" };
    if (b.type === "wall") { const n = d => { const xx = b.x + d[0], yy = b.y + d[1]; if (!S.occ || !K.inMap(xx, yy)) return false; const o = K.get(S, S.occ[K.idx(xx, yy)]); return o && o.type === "wall" && o.f === b.f; };
      const im = b.done && K.bpic && K.bpic("wall"); if (im) { const w = s + 2, h = w * im.naturalHeight / im.naturalWidth; c.drawImage(im, x - 1, y + s - h + 1, w, h); c.fillStyle = k.col; c.fillRect(x + s / 2 - 2, y + s - h + 3, 4, 3); return true; }   // Barbara's stone wall picture
      const st = b.done ? "#a39482" : "#c9bba9aa", top = b.done ? "#c9bba9" : "#e0d6c8aa", m = 9; c.fillStyle = st; c.fillRect(x + m, y + m, s - 2 * m, s - 2 * m);
      if (n([1, 0])) c.fillRect(x + s / 2, y + m, s / 2, s - 2 * m); if (n([-1, 0])) c.fillRect(x, y + m, s / 2, s - 2 * m); if (n([0, 1])) c.fillRect(x + m, y + s / 2, s - 2 * m, s / 2); if (n([0, -1])) c.fillRect(x + m, y, s - 2 * m, s / 2);
      c.fillStyle = top; for (let i = 0; i < 3; i++) c.fillRect(x + m + i * 5, y + m - 4, 3.5, 4); c.fillStyle = k.col; c.fillRect(x + s / 2 - 2, y + m + 3, 4, 4); return true; }
    if (b.type === "hamlet") { const cots = [[4, 20], [30, 8], [32, 34]]; for (const [dx, dy] of cots) { c.fillStyle = "#efe1c4"; c.fillRect(x + dx, y + dy + 8, 22, 14); c.fillStyle = k.roof; c.beginPath(); c.moveTo(x + dx - 3, y + dy + 10); c.lineTo(x + dx + 11, y + dy); c.lineTo(x + dx + 25, y + dy + 10); c.fill(); c.fillStyle = "#6b4a2f"; c.fillRect(x + dx + 9, y + dy + 14, 5, 8); }
      c.fillStyle = k.col; c.fillRect(x + s - 6, y - 6, 2, 20); c.fillRect(x + s - 4, y - 6, 10, 6); if (b.vname) label(c, b.vname, x + s / 2, y - 10, "#3b2a10"); return true; }
    return false; };
  // life on top: chimney smoke, birds, cloud shadows, fireflies, falling leaves/snow
  L.drawLife = function (S, c, x0, y0, x1, y1, t) { const z = L.season(S), dk = L.dark(S);
    for (const b of S.bld) { if (b.type !== "house" || !b.done || b.dead || b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue; const sx = b.x * TILE + 22, sy = b.y * TILE + 4;
      for (let i = 0; i < 3; i++) { const p = ((t * 0.35 + i / 3 + b.id * 0.13) % 1); c.globalAlpha = (1 - p) * 0.4; c.fillStyle = "#f4f1ea"; c.beginPath(); c.arc(sx + Math.sin(p * 5 + b.id) * 4 + p * 6, sy - p * 26, 3 + p * 5, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (dk < 0.5) { for (let i = 0; i < 4; i++) { const p = ((t * 0.03 + i * 0.27) % 1), bx = (x0 + (x1 - x0) * p) * TILE, by = (y0 + (y1 - y0) * ((i * 0.37 + 0.1) % 1)) * TILE + Math.sin(t * 2 + i) * 10, w = Math.sin(t * 9 + i * 2) * 4;
      c.strokeStyle = "#3b3b4a"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx - 6, by - w); c.quadraticCurveTo(bx - 3, by - 3, bx, by); c.quadraticCurveTo(bx + 3, by - 3, bx + 6, by - w); c.stroke(); }
      c.fillStyle = "rgba(30,40,60,.07)"; for (let i = 0; i < 3; i++) { const cxp = (((t * 0.012 + i * 0.37) % 1.4) - 0.2) * (x1 - x0) + x0, cyp = y0 + (y1 - y0) * ((i * 0.41 + 0.2) % 1); c.beginPath(); c.ellipse(cxp * TILE, cyp * TILE, 130, 60, 0, 0, 7); c.ellipse(cxp * TILE + 90, cyp * TILE + 20, 90, 45, 0, 0, 7); c.fill(); } }
    if (z === 2 || z === 3) { c.fillStyle = z === 3 ? "#ffffff" : "#e0843a"; for (let i = 0; i < 30; i++) { const fx = (x0 + ((i * 0.6180339 + t * 0.02 * (z === 3 ? 1 : 0.6)) % 1) * (x1 - x0)) * TILE + Math.sin(t + i) * 12, fy = (y0 + ((i * 0.37 + t * (z === 3 ? 0.05 : 0.035)) % 1) * (y1 - y0)) * TILE;
      c.globalAlpha = 0.7; if (z === 3) { c.beginPath(); c.arc(fx, fy, 2, 0, 7); c.fill(); } else { c.save(); c.translate(fx, fy); c.rotate(t * 2 + i); c.fillRect(-3, -1.5, 6, 3); c.restore(); } } c.globalAlpha = 1; }
    if (dk > 0.4 && z !== 3) { c.fillStyle = "#fff6a6"; for (let i = 0; i < 40; i++) { const fx = x0 + ((i * 0.754877) % 1) * (x1 - x0), fy = y0 + ((i * 0.569840) % 1) * (y1 - y0), tt = S.map.t[K.idx(Math.floor(fx), Math.floor(fy))]; if (tt !== T.MEADOW && tt !== T.FOREST && tt !== T.GRASS) continue;
      c.globalAlpha = dk * (0.4 + 0.6 * Math.max(0, Math.sin(t * 3 + i * 1.7))); c.beginPath(); c.arc(fx * TILE + Math.sin(t + i) * 10, fy * TILE + Math.cos(t * 0.8 + i) * 8, 2, 0, 7); c.fill(); } c.globalAlpha = 1; } };
  L.drawFogMini = (c, size) => { if (!L.fogOn() || !fogCv) return; c.imageSmoothingEnabled = true; c.drawImage(fogCv, 0, 0, size, size); };
  L.drawFog = function (S, c) { if (!L.fogOn() || !fogCv) return; c.imageSmoothingEnabled = true; c.drawImage(fogCv, 0, 0, W * TILE, H * TILE); };
  // night: darkness with warm light around castles, houses, towers and heroes (screen space)
  let lightCv = null;
  L.drawNight = function (S, c, view, cam, t) { const dk = L.dark(S), p = L.phase(S); if (dk <= 0.01) return;
    const lc = lightCv || (lightCv = document.createElement("canvas")); if (lc.width !== Math.ceil(view.w) || lc.height !== Math.ceil(view.h)) { lc.width = Math.ceil(view.w); lc.height = Math.ceil(view.h); }
    const g = lc.getContext("2d"); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, lc.width, lc.height); g.fillStyle = "rgba(16,22,58," + (dk * 0.55) + ")"; g.fillRect(0, 0, lc.width, lc.height);
    g.globalCompositeOperation = "destination-out"; const z = cam.z, sx = wx => (wx * TILE - cam.x) * z, sy = wy => (wy * TILE - cam.y) * z;
    const hole = (wx, wy, r) => { const X = sx(wx), Y = sy(wy), R = r * TILE * z; if (X < -R || Y < -R || X > lc.width + R || Y > lc.height + R) return; const gr = g.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); };
    for (const b of S.bld) { if (b.dead || !b.done || b.f > 2) continue; const cc = K.cen(b), r = b.type === "castle" ? 5 : b.type === "tower" || b.type === "outpost" ? 3.2 : b.type === "wall" ? 0 : b.type === "house" || b.type === "hamlet" ? 2 : 1.6; if (r) hole(cc.x, cc.y, r * (0.95 + Math.sin(t * 4 + b.id) * 0.03)); }
    for (const u of S.units) if (u.hero && u.hp > 0) hole(u.x, u.y, 2.2);
    for (const s of S.shots) if (s.kind !== "arrow" && s.kind !== "rock") hole(s.x, s.y, 1.2);
    c.drawImage(lc, 0, 0, view.w, view.h);
    if (p > 0.5 && p < 0.72) { c.fillStyle = "rgba(255,130,60," + (Math.sin((p - 0.5) / 0.22 * Math.PI) * 0.13) + ")"; c.fillRect(0, 0, view.w, view.h); }
    if (dk > 0.5) { c.globalCompositeOperation = "lighter"; for (const b of S.bld) { if (b.dead || !b.done || (b.type !== "house" && b.type !== "castle" && b.type !== "hamlet")) continue; const X = sx(b.x + B[b.type].size / 2), Y = sy(b.y + B[b.type].size / 2 + 0.1);
      if (X < -40 || Y < -40 || X > view.w + 40 || Y > view.h + 40) continue; c.fillStyle = "rgba(255,190,90," + (dk * 0.18) + ")"; c.beginPath(); c.arc(X, Y, 14 * z, 0, 7); c.fill(); } c.globalCompositeOperation = "source-over"; } };

  // ---------------- top bar: day, time and season ----------------
  const sunI = '<svg viewBox="0 0 20 20" width="18" height="18"><circle cx="10" cy="10" r="4.5" fill="#f5c45c"/><g stroke="#f5c45c" stroke-width="1.8" stroke-linecap="round"><path d="M10 1.5v2.5M10 16v2.5M1.5 10H4M16 10h2.5M4 4l1.7 1.7M14.3 14.3L16 16M4 16l1.7-1.7M14.3 5.7L16 4"/></g></svg>';
  const moonI = '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M13.5 3.5a7 7 0 1 0 3 10 6 6 0 0 1-3-10z" fill="#c9cfee"/></svg>';
  const seasonI = z => ['<svg viewBox="0 0 20 20" width="16" height="16"><path d="M10 17V9" stroke="#3a8a45" stroke-width="1.8"/><path d="M10 10c-5 0-6-4-6-6 4 0 6 2 6 6zM10 9c4 0 5-3 5-5-3 0-5 1.5-5 5z" fill="#7fd36b"/></svg>',
    '<svg viewBox="0 0 20 20" width="16" height="16"><circle cx="10" cy="10" r="6" fill="#ffb02e"/></svg>',
    '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M10 2c4 4 6 7 4 11-1 2-3 3-4 3s-3-1-4-3c-2-4 0-7 4-11z" fill="#e0843a"/><path d="M10 6v12" stroke="#8a4a1a" stroke-width="1.2"/></svg>',
    '<svg viewBox="0 0 20 20" width="16" height="16"><g stroke="#6fa9d8" stroke-width="1.8" stroke-linecap="round"><path d="M10 2v16M3 6l14 8M3 14l14-8"/></g></svg>'][z];
  L.hud = function (S) { let el = document.getElementById("clock"); if (!el) { el = document.createElement("button"); el.id = "clock"; const g = document.getElementById("goal"); g.parentNode.insertBefore(el, g); el.onclick = () => { const s = K.ui.state(); if (s) K.ui.toast(L.SEASONS[L.season(s)].text + " Seasons change every 6 minutes; a day lasts 4.", "goal"); }; }
    const z = L.season(S), ph = L.phase(S), night = L.isNight(S), left = Math.ceil(L.SEASON - (S.time % L.SEASON));
    el.innerHTML = (night ? moonI : sunI) + '<span><b>Day ' + L.dayN(S) + '</b><small>' + (night ? "Night" : ph > 0.5 ? "Evening" : ph < 0.12 ? "Morning" : "Day") + '</small></span>' + seasonI(z) + '<span><b>' + L.SEASONS[z].name + '</b><small>' + Math.ceil(left / 60) + ' min left</small></span>';
    el.title = L.SEASONS[z].text; };
})();
