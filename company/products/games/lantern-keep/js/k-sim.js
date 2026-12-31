/* Lantern Keep — Kingdom: the simulation (people, jobs, building, fighting, monsters, altars, heroes) and the rival kings' AI. */
"use strict";
(function () {
  const { W, H, T, B, U, M } = K;
  B.lair = { name: "Monster Lair", size: 2, hp: K.LAIR_HP, claim: 0 };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cen = b => { const s = B[b.type].size; return { x: b.x + s / 2, y: b.y + s / 2 }; };
  K.cen = cen;
  const rnd = Math.random;

  // ---------------- new game ----------------
  K.newGame = function (diff, seed) {
    seed = seed || Math.floor(rnd() * 1e9);
    const S = { v: 1, seed, diff: diff || "normal", time: 0, speed: 1, paused: false, map: K.makeMap(seed), bld: [], units: [], shots: [], fx: [], msgs: [],
      nextId: 1, waveN: 1, waveT: K.FIRST_WAVE, warned: false, stats: { lairs: 0, kills: 0, waves: 0, lost: 0 }, goals: {}, over: null, dirtyTiles: [] };
    const kings = [{ name: "Your kingdom", short: "You", col: K.PLAYER_COL.col, roof: K.PLAYER_COL.roof }, ...K.RIVALS];
    S.k = kings.map((r, f) => ({ f, name: r.name, short: r.short, col: r.col, roof: r.roof, style: r.style || "player", res: { ...K.START }, pop: 0, cap: 0, alive: true,
      growT: 0, starve: 0, pcd: {}, ai: f ? { t: rnd(), atkCd: 0, attacking: null, launch: 0 } : null, castle: 0, armyOrder: { type: "defend" } }));
    K.HOMES.forEach(([x, y], f) => { const b = addB(S, f, "castle", x - 1, y - 1, true); S.k[f].castle = b.id; });
    K.LAIRS.forEach(([x, y]) => addB(S, 3, "lair", x - 1, y - 1, true));
    K.claimLand(S); occ(S); for (let i = 0; i < K.WILD.start; i++) spawnWild(S);
    S.k.forEach(k => { for (let i = 0; i < 4; i++) spawnUnit(S, k.f, "villager", cen(get(S, k.castle))); });
    return S;
  };
  K.load = function (S) { // after JSON: typed arrays back, paths cleared
    S.map.t = Uint8Array.from(S.map.t); S.map.amt = Float32Array.from(S.map.amt);
    S.units.forEach(u => { u.path = null; }); S.shots = []; S.fx = []; S.dirtyTiles = []; S.paused = false;
    if (K.life) { S.trail = S.trail ? K.life.unpack(S.trail, 4) : null; K.life.loadFog(S, S.fog); delete S.fog; }
    K.claimLand(S); occ(S); return S;
  };
  K.saveable = S => JSON.stringify({ ...S, own: undefined, occ: undefined, idMap: undefined, map: { t: Array.from(S.map.t), amt: Array.from(S.map.amt, v => Math.round(v * 10) / 10) }, shots: [], fx: [], dirtyTiles: [], trail: K.life ? K.life.pack(S.trail, 4) : undefined, fog: K.life ? K.life.packFog(S) : undefined, _seen: undefined, _vis: undefined,
    units: S.units.map(u => ({ ...u, path: null })) });

  function get(S, id) { if (!S.idMap || S.idMapVer !== S.nextId + ":" + S.bld.length + ":" + S.units.length) { S.idMap = new Map(); S.bld.forEach(b => S.idMap.set(b.id, b)); S.units.forEach(u => S.idMap.set(u.id, u)); S.idMapVer = S.nextId + ":" + S.bld.length + ":" + S.units.length; } return S.idMap.get(id); }
  K.get = get;
  function addB(S, f, type, x, y, done) {
    const D = B[type], b = { id: S.nextId++, f, type, x, y, hp: done ? D.hp : D.hp * 0.15, maxhp: D.hp, done: !!done, prog: done ? D.build || 0 : 0, q: [], cd: 0, workers: 0 };
    S.bld.push(b); return b;
  }
  function occ(S) { const o = S.occ || (S.occ = new Int32Array(W * H)); o.fill(0); for (const b of S.bld) { if (b.dead) continue; const s = B[b.type].size; for (let y = b.y; y < b.y + s; y++) for (let x = b.x; x < b.x + s; x++) if (K.inMap(x, y)) o[K.idx(x, y)] = b.id; } }
  function spawnUnit(S, f, kind, at, hero) {
    const D = hero ? K.HERO[hero] : (U[kind] || M[kind]);
    const u = { id: S.nextId++, f, kind, x: at.x + (rnd() - 0.5) * 1.5, y: at.y + (rnd() - 0.5) * 1.5, hp: D.hp, maxhp: D.hp, dmg: D.dmg, range: D.range, rate: D.rate, speed: D.speed, cd: rnd(), path: null, job: 0, stun: 0 };
    if (hero) { u.hero = hero; u.lvl = 1; u.xp = 0; u.pcd = 3; }
    if (f < 3 && !hero && U[kind] && kind !== "villager" && S.k[f]) { const a = K.eqMul(S.k[f], "a"); u.hp *= a; u.maxhp *= a; }
    if (f === 3) { u.armor = D.armor || 0; u.fly = D.fly || 0; u.boss = D.boss || 0; }
    S.units.push(u); return u;
  }
  K.count = (S, f, type) => S.bld.filter(b => !b.dead && b.f === f && b.type === type).length;
  K.afford = (k, cost) => Object.entries(cost || {}).every(([r, n]) => k.res[r] >= n);
  K.pay = (k, cost) => Object.entries(cost || {}).forEach(([r, n]) => { k.res[r] -= n; });

  // ---------------- placing buildings ----------------
  K.canPlace = function (S, f, type, x, y) {
    const D = B[type], s = D.size, t = S.map.t;
    let ownAll = true, any = false;
    for (let yy = y; yy < y + s; yy++) for (let xx = x; xx < x + s; xx++) {
      if (!K.inMap(xx, yy) || xx < 1 || yy < 1 || xx >= W - 1 || yy >= H - 1) return { ok: false, why: "Off the map" };
      const i = K.idx(xx, yy), v = t[i];
      if (v !== T.GRASS && v !== T.MEADOW) return { ok: false, why: v === T.FOREST ? "Trees are in the way" : v === T.ROCK || v === T.GOLD ? "Rocks are in the way" : "You can't build on water or mountains" };
      if (S.occ[i]) return { ok: false, why: "Something is already there" };
      if (K.life && K.life.blocks(S, xx, yy, 1)) return { ok: false, why: "A village or treasure is there — send someone to explore it" };
      if (S.own[i] !== f) ownAll = false; if (S.own[i] >= 0 && S.own[i] !== f) return { ok: false, why: "That is another kingdom's land" };
    }
    if (type === "outpost") {
      if (!ownAll) { const e = D.edge; for (let yy = y - e; yy <= y + e && !any; yy++) for (let xx = x - e; xx <= x + e; xx++) if (K.inMap(xx, yy) && S.own[K.idx(xx, yy)] === f && Math.hypot(xx - x, yy - y) <= e) { any = true; break; } if (!any) return { ok: false, why: "Too far from your land (4 tiles at most)" }; }
      for (const b of S.bld) if (!b.dead && b.f !== f && Math.hypot(b.x - x, b.y - y) < 4) return { ok: false, why: "Too close to someone else's building" };
    } else if (!ownAll) return { ok: false, why: "Build inside your own land (or use an outpost)" };
    if (D.needs) { if (!depositNear(S, D.needs, x + s / 2, y + s / 2, D.reach)) return { ok: false, why: D.needs === T.FOREST ? "No trees close enough" : D.needs === T.ROCK ? "No grey rocks close enough" : "Must be right next to gold" }; }
    if (type === "castle" || type === "lair") return { ok: false, why: "" };
    return { ok: true };
  };
  function depositNear(S, kind, cx, cy, reach) { const t = S.map.t, a = S.map.amt; let n = 0;
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++) for (let x = Math.floor(cx - reach); x <= cx + reach; x++) if (K.inMap(x, y) && t[K.idx(x, y)] === kind && a[K.idx(x, y)] > 0 && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= reach) n++;
    return n; }
  K.depositNear = depositNear;
  K.place = function (S, f, type, x, y) {
    const k = S.k[f], D = B[type]; if (!K.canPlace(S, f, type, x, y).ok || !K.afford(k, D.cost)) return null;
    if (type === "altar" && K.count(S, f, "altar") >= 3) return null;
    if (type === "herohall" && K.count(S, f, "herohall") >= 1) return null;
    K.pay(k, D.cost); const b = addB(S, f, type, x, y, false); K.claimLand(S); occ(S); if (f === 0) K.sfx && K.sfx("build"); return b;
  };
  K.demolish = function (S, b) { if (b.type === "castle") return; const D = B[b.type]; Object.entries(D.cost).forEach(([r, n]) => { S.k[b.f].res[r] += Math.floor(n * (b.done ? 0.3 : 0.8)); }); kill(S, b, true); };
  // what a troop costs this kingdom (players get the easy-training discount)
  K.trainCost = (S, f, kind) => { const D = U[kind]; if (!D || !D.cost) return {}; if (!human(S, f)) return D.cost; const o = {}; for (const r in D.cost) o[r] = Math.max(5, Math.round(D.cost[r] * K.EASY_TRAIN.cost / 5) * 5); return o; };
  K.queueMax = (S, f) => human(S, f) ? K.EASY_TRAIN.queue : 5;
  K.queue = function (S, b, kind) { // barracks training
    const k = S.k[b.f], D = U[kind], cost = K.trainCost(S, b.f, kind); if (!D || !b.done || b.up || b.q.length >= K.queueMax(S, b.f) || !K.afford(k, cost) || (D.camp && !b.lvl)) return false;
    K.pay(k, cost); b.q.push({ kind, t: D.time * (b.lvl ? K.CAMP.fast : 1) * (human(S, b.f) ? K.EASY_TRAIN.time : 1) }); return true;
  };
  K.eqLvl = (k, w) => (k.eq && k.eq[w]) || 1;
  K.eqMul = (k, w) => 1 + (K.eqLvl(k, w) - 1) * K.EQUIP.step;
  K.upgradeEq = function (S, f, w) { const k = S.k[f]; if (!k || (w !== "w" && w !== "a")) return "";
    const lv = K.eqLvl(k, w); if (lv >= K.EQUIP.max) return "Already the best there is."; const cost = K.EQUIP.cost(lv); if (!K.afford(k, cost)) return "Not enough gold yet.";
    if (!S.bld.some(b => b.f === f && b.type === "barracks" && b.done && !b.dead)) return "You need a Barracks first.";
    K.pay(k, cost); const before = K.eqMul(k, w); k.eq = Object.assign({}, k.eq, { [w]: lv + 1 });
    if (w === "a") { const r = K.eqMul(k, "a") / before; S.units.forEach(u => { if (u.f === f && !u.hero && U[u.kind] && u.kind !== "villager" && u.hp > 0) { u.maxhp *= r; u.hp *= r; } }); }
    if (human(S, f)) { msg(S, (w === "w" ? "Sharper weapons! Your soldiers now do +" : "Stronger armour! Your soldiers now have +") + Math.round((K.eqMul(k, w) - 1) * 100) + "% " + (w === "w" ? "damage" : "health") + ".", "good", f); K.sfx && K.sfx("done"); }
    return ""; };
  K.upgradeTower = function (S, b) { const k = S.k[b.f]; if (b.type !== "tower" || !b.done || (b.lvl || 1) >= K.TOWER.max || !K.afford(k, K.TOWER.cost)) return false; K.pay(k, K.TOWER.cost); b.lvl = (b.lvl || 1) + 1; b.maxhp = Math.round(B.tower.hp * (1 + (b.lvl - 1) * 0.1)); b.hp = Math.min(b.maxhp, b.hp + B.tower.hp * 0.1); S.fx.push({ kind: "ring", x: b.x + 0.5, y: b.y + 0.5, t: 0, life: 0.5, r: 1.4 }); if (human(S, b.f)) { msg(S, "Watchtower is now level " + b.lvl + ": " + K.TOWER.dmg[b.lvl - 1] + " damage per arrow!", "good", b.f); K.sfx && K.sfx("done"); } return true; };
  K.upgradeCamp = function (S, b) { const k = S.k[b.f]; if (b.type !== "barracks" || !b.done || b.lvl || b.up || !K.afford(k, K.CAMP.cost)) return false; K.pay(k, K.CAMP.cost); b.up = K.CAMP.time; return true; };
  K.warHorn = function (S, f) { const k = S.k[f]; if ((k.hornCd || 0) > 0) return "The horn is ready in " + Math.ceil(k.hornCd) + "s";
    const army = S.units.filter(u => u.f === f && u.hp > 0 && u.kind !== "villager"); if (!army.length) return "You have no army yet";
    k.hornT = K.HORN.len; k.hornCd = K.HORN.cd; army.filter((u, i) => i % 3 === 0).forEach(u => S.fx.push({ kind: "shout", x: u.x, y: u.y, t: 0, life: 1.4, text: ["Charge!", "Hyaa!", "For the king!", "Go go go!"][u.id % 4] }));
    if (f === 0) K.sfx && K.sfx("horn"); if (human(S, f)) msg(S, "The war horn sounds! Your army charges!", "good", f); return ""; };
  K.recruit = function (S, f, hero) {
    const k = S.k[f], hall = S.bld.find(b => !b.dead && b.f === f && b.type === "herohall" && b.done), D = K.HERO[hero]; if (!D || D.hidden) return false;
    if (!hall || k.res.gold < D.gold || S.units.some(u => u.f === f && u.hero === hero) || (k.fallen || []).some(x => x.hero === hero) || (k.st && k.st.exps || []).some(x => x.hero === hero)) return false;
    k.res.gold -= D.gold; const u = spawnUnit(S, f, "hero", cen(hall), hero); u.order = { type: "defend" }; if (human(S, f)) msg(S, D.name + " joins your kingdom!", "good", f); return u;
  };
  K.setGod = (S, b, god) => { if (b.type !== "altar" || b.god) return false; if (S.bld.some(x => !x.dead && x.f === b.f && x.type === "altar" && x.god === god)) return false; b.god = god; return true; };
  K.hasGod = (S, f, god) => S.bld.some(b => !b.dead && b.f === f && b.type === "altar" && b.done && b.god === god);
  K.trade = function (S, f, from, to) { const k = S.k[f]; if (!K.count(S, f, "market") && f === 0) return false; if (k.res[from] < 100) return false; k.res[from] -= 100; k.res[to] += 50; return true; };

  // f: only that kingdom's player sees it (undefined = everyone). 2026-12-29 multiplayer: friends' kingdoms get their own messages.
  function msg(S, text, kind, f) { S.msgN = (S.msgN || 0) + 1; S.msgs.push({ text, kind: kind || "", t: S.time, f, n: S.msgN }); if (S.msgs.length > 30) S.msgs.shift(); if ((f === undefined || f === 0) && !K.quiet && !S.guest) K.onMsg && K.onMsg(text, kind); }
  const human = (S, f) => f === 0 || !!(S.k[f] && S.k[f].human); K.human = human;
  K.msg = msg;

  // ---------------- powers ----------------
  function enemyClusterNear(S, f, maxOut) {
    let best = null, bestN = 0; const foes = S.units.filter(u => u.f !== f && u.hp > 0 && u.kind !== "villager");
    for (const a of foes) { const i = K.idx(Math.floor(a.x), Math.floor(a.y)); if (!(S.own[i] === f || nearOwn(S, f, a.x, a.y, maxOut))) continue;
      let n = 0; for (const b of foes) if (Math.abs(a.x - b.x) < 3 && Math.abs(a.y - b.y) < 3) n += b.boss ? 4 : 1; if (n > bestN) { bestN = n; best = a; } }
    return best ? { x: best.x, y: best.y, n: bestN } : null;
  }
  function nearOwn(S, f, x, y, r) { for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) if (K.inMap(xx, yy) && S.own[K.idx(xx, yy)] === f) return true; return false; }
  K.usePower = function (S, f, god) {
    const k = S.k[f]; if (!K.hasGod(S, f, god) || (k.pcd[god] || 0) > 0) return "Not ready";
    if (god === "sun") { S.units.forEach(u => { if (u.f === f) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.4); }); S.bld.forEach(b => { if (b.f === f && !b.dead) b.hp = Math.min(b.maxhp, b.hp + b.maxhp * 0.4); });
      const c = cen(get(S, k.castle)); S.fx.push({ kind: "sun", x: c.x, y: c.y, t: 0, life: 1.4 }); }
    else if (god === "storm") { const at = enemyClusterNear(S, f, 8); if (!at) return "No enemies near your land";
      for (let i = 0; i < 12; i++) setTimeout(() => { const foes = S.units.filter(u => u.f !== f && u.hp > 0 && Math.hypot(u.x - at.x, u.y - at.y) < 4.5); const v = foes[Math.floor(rnd() * foes.length)]; const p = v ? { x: v.x, y: v.y } : { x: at.x + (rnd() - .5) * 6, y: at.y + (rnd() - .5) * 6 };
        S.fx.push({ kind: "bolt", x: p.x, y: p.y, t: 0, life: 0.4 }); S.units.forEach(u => { if (u.f !== f && Math.hypot(u.x - p.x, u.y - p.y) < 1.4) hurt(S, u, 90, f, null); }); K.sfx && f === 0 && K.sfx("zap"); }, i * 160); }
    else if (god === "harvest") { k.res.food += 250; k.res.wood += 150; }
    k.pcd[god] = K.GOD[god].cd; if (f === 0) K.sfx && K.sfx("power"); return "";
  };
  K.heroPower = function (S, u) {
    if (!u.hero || u.pcd > 0 || u.hp <= 0) return "Not ready";
    if (u.hero === "king") return K.walk ? K.walk.rally(S, u) : "";
    const foes = S.units.filter(v => v.f !== u.f && v.hp > 0 && v.kind !== "villager");
    if (u.hero === "knight") { const near = foes.filter(v => dist(u, v) < 2.2); if (!near.length) return "No enemies close to Captain Pip";
      near.forEach(v => { v.stun = 2; hurt(S, v, 70 * (1 + (u.lvl - 1) * 0.12), u.f, u); }); S.fx.push({ kind: "ring", x: u.x, y: u.y, t: 0, life: 0.5, r: 2.2 }); }
    else { const R = u.hero === "mage" ? 7 : 8; let best = null, bn = 0; for (const a of foes) { if (dist(u, a) > R) continue; let n = 0; for (const b of foes) if (dist(a, b) < 2) n++; if (n > bn) { bn = n; best = a; } }
      if (!best) return "No enemies in range";
      const at = { x: best.x, y: best.y }, mul = 1 + (u.lvl - 1) * 0.12;
      if (u.hero === "mage") { S.shots.push({ kind: "fireball", x: u.x, y: u.y, tx: at.x, ty: at.y, sp: 9, f: u.f, src: u.id, aoe: 2.2, dmg: 160 * mul });
      } else { for (let i = 0; i < 14; i++) { const px = at.x + (rnd() - .5) * 4, py = at.y + (rnd() - .5) * 4; S.shots.push({ kind: "arrow", x: px, y: py - 6, tx: px, ty: py, sp: 10 + rnd() * 4, f: u.f, src: u.id, aoe: 0.9, dmg: 25 * mul }); } } }
    u.pcd = K.HERO[u.hero].cd; if (u.f === 0) K.sfx && K.sfx("power"); return "";
  };

  // ---------------- damage, death ----------------
  function hurt(S, v, dmg, byF, by) {
    if (v.hp <= 0 || v.dead) return; let d = dmg; if (by && !by.hero && !by.type && by.f < 3 && U[by.kind] && by.kind !== "villager" && S.k[by.f]) d *= K.eqMul(S.k[by.f], "w"); if (v.armor && !(by && (by.hero === "mage" || by.kind === "mage"))) d *= 1 - v.armor;
    if (!v.type && K.war) { if (v.onWall) d *= K.war.WALL_ARMOR; if (v.stance === "def") d *= K.war.DEF_ARMOR; }
    v.hp -= d; v.hitT = 0.15; if (v.type) v.lastHitBy = byF; else v.lastHitBy = byF;
    if (v.hp <= 0) { if (v.type) kill(S, v); else { v.hp = 0; v.killedBy = byF; if (v.boss && byF >= 0 && byF < 3 && S.k[byF]) S.k[byF].bossKills = (S.k[byF].bossKills || 0) + 1; if (by && by.hero) { by.xp += (v.boss ? 120 : v.f === 3 ? 10 : 15) * (K.adv ? K.adv.xpMul(S, by) : 1); levelCheck(S, by); if (by.hero === "ranger" && v.f === 3) S.k[by.f].res.gold += 3; } else if (by && U[by.kind] && by.kind !== "villager" && by.hp > 0) rankUp(S, by); } }
  }
  K.hurt = hurt;
  function levelCheck(S, u) { while (u.xp >= u.lvl * 100) { u.xp -= u.lvl * 100; u.lvl++; u.maxhp *= 1.12; u.dmg *= 1.12; u.hp = u.maxhp; if (human(S, u.f)) msg(S, K.HERO[u.hero].name + " reached level " + u.lvl + "!", "good", u.f); } }
  function rankUp(S, u) { u.kills = (u.kills || 0) + 1; const r = K.RANKS.filter(n => u.kills >= n).length - 1; if (r > (u.rank || 0)) { u.rank = r; u.maxhp *= 1.15; u.dmg *= 1.15; u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.3);
      S.fx.push({ kind: "shout", x: u.x, y: u.y, t: 0, life: 1.6, text: "★".repeat(r) + " Rank up!" }); if (human(S, u.f) && r === 3) msg(S, "A " + U[u.kind].name.toLowerCase() + " became a ★★★ hero of the army!", "good", u.f); } }
  function kill(S, b, quiet) {
    if (b.dead) return; b.dead = true; b.hp = 0; const k = b.f < 3 ? S.k[b.f] : null;
    const c = cen(b); S.fx.push({ kind: "dust", x: c.x, y: c.y, t: 0, life: 0.9, r: B[b.type].size });
    if (b.type === "lair") { const by = b.lastHitBy; if (by >= 0 && by < 3) { S.k[by].res.gold += K.LAIR_GOLD; if (by === 0) S.stats.lairs++; K.story && K.story.lair(S, by); if (human(S, by)) msg(S, "You destroyed a monster lair! +" + K.LAIR_GOLD + " gold", "good", by);
      for (let o = 0; o < 3; o++) if (o !== by && human(S, o)) msg(S, S.k[by].short + " destroyed a monster lair.", "", o); } }
    else if (b.type === "castle") {
      K.story && K.story.castleFell(S, b.f, b.lastHitBy); k.alive = false; S.bld.forEach(x => { if (x.f === b.f && !x.dead) { x.dead = true; } }); S.units.forEach(u => { if (u.f === b.f) u.hp = 0; });
      const by = b.lastHitBy, who = by === 3 ? " to the monsters!" : by >= 0 && by < 3 ? " to " + S.k[by].short + "!" : "!";
      for (let o = 0; o < 3; o++) if (human(S, o)) msg(S, o === b.f ? "Your castle has fallen…" : k.name + " has fallen" + (o === by ? " to your army!" : who), o === b.f ? "bad" : o === by ? "good" : "", o);
      if (by >= 0 && by < 3 && by !== b.f && S.k[by].alive) { K.RES.forEach(r => { S.k[by].res[r] += Math.floor(k.res[r] * 0.5); }); }
      if (S.mode === "surv") { if (![0, 1, 2].some(f => S.k[f].alive && human(S, f))) S.over = { win: false, winner: -1, surv: S.waveN - 1 }; }
      else if (!S.mp) { if (b.f === 0) S.over = { win: false, winner: -1 }; else if (S.k[0].alive && !S.k[1].alive && !S.k[2].alive) S.over = { win: true, winner: 0 }; }
      else { const alive = S.k.filter(x => x.alive), hum = alive.filter(x => human(S, x.f)); // multiplayer: the game goes on until one kingdom is left (or no player is)
        if (alive.length === 1) S.over = { win: alive[0].f === 0, winner: alive[0].f }; else if (!hum.length) S.over = { win: false, winner: -1 }; }
    } else if (!quiet && b.type !== "wall" && human(S, b.f) && (K.story && K.story.lostBuilding(S, b), true)) msg(S, "Your " + B[b.type].name.toLowerCase() + " was destroyed!", "bad", b.f);
    S.bld = S.bld.filter(x => !x.dead); K.claimLand(S); occ(S);
  }

  // ---------------- main step ----------------
  K.step = function (S, dt) {
    if (S.over || S.guest) return; S.time += dt;   // a friend's copy of a shared game never runs by itself
    const D = K.DIFF[S.diff];
    // spatial buckets of units (4×4 tiles)
    const BW = Math.ceil(W / 4), buckets = new Array(BW * Math.ceil(H / 4)); for (let i = 0; i < buckets.length; i++) buckets[i] = [];
    for (const u of S.units) if (u.hp > 0) buckets[Math.floor(u.y / 4) * BW + Math.floor(u.x / 4)]?.push(u);
    S.near = (x, y, r, pred) => { const out = []; for (let by = Math.floor((y - r) / 4); by <= Math.floor((y + r) / 4); by++) for (let bx = Math.floor((x - r) / 4); bx <= Math.floor((x + r) / 4); bx++) { if (bx < 0 || by < 0 || bx >= BW || by * BW + bx >= buckets.length) continue; for (const u of buckets[by * BW + bx]) if (Math.hypot(u.x - x, u.y - y) <= r && (!pred || pred(u))) out.push(u); } return out; };

    economy(S, dt, D);
    buildingsStep(S, dt);
    unitsStep(S, dt);
    shotsStep(S, dt);
    wavesStep(S, dt, D);
    raidStep(S, dt, D);
    K.story && K.story.step(S, dt);
    K.econ && K.econ.step(S, dt);
    K.adv && K.adv.step(S, dt);
    K.life && K.life.step(S, dt);
    K.walk && K.walk.step(S, dt);
    K.fun && K.fun.step(S, dt);
    // 2026-12-29 Barbara: the "+0.6/s" next to food went down anyway. The old number left out food still being carried home and the
    // food each new person costs. Now we measure what really happened each second (smoothed) and show that.
    S.realT = (S.realT || 0) + dt; if (S.realT >= 1) { const w = S.realT; S.realT = 0;
      for (const k of S.k) { if (!k.alive) continue; const last = k.lastRes || { ...k.res }, real = k.real || {}; for (const r of K.RES) { const d = (k.res[r] - last[r]) / w; real[r] = k.real ? real[r] * 0.8 + d * 0.2 : d; } k.real = real; k.lastRes = { ...k.res }; } }
    S.wildT = (S.wildT || 0) + dt; if (S.wildT >= K.WILD.every) { S.wildT = 0; const n = S.units.filter(u => u.wild && u.hp > 0).length; if (n < Math.min(K.WILD.max, K.WILD.start + S.waveN * 1.5)) spawnWild(S); }
    for (const k of S.k) { for (const g in k.pcd) if (k.pcd[g] > 0) k.pcd[g] -= dt; if (k.hornT > 0) k.hornT -= dt; if (k.hornCd > 0) k.hornCd -= dt; if (k.ai && k.alive && !k.human) { k.ai.t -= dt; if (k.ai.t <= 0) { k.ai.t = 1; K.think(S, k, D); } } }
    // dead units leave
    const before = S.units.length; S.units = S.units.filter(u => { if (u.hp > 0) return true; if (u.hero && S.k[u.f] && S.k[u.f].alive) { const k = S.k[u.f]; (k.fallen || (k.fallen = [])).push({ hero: u.hero, t: K.HERO_REVIVE, lvl: u.lvl, xp: u.xp }); if (human(S, u.f)) msg(S, u.hero === "king" ? "The King is hurt and carried home! Back at the castle in " + K.HERO_REVIVE + " s." : K.HERO[u.hero].name + " has fallen! Back at the Hero Hall in " + K.HERO_REVIVE + " s.", "bad", u.f); }
      if (u.f === 0 && u.kind !== "villager" && !u.hero) S.stats.lost++; if (u.f === 3 && u.killedBy >= 0 && u.killedBy < 3) { S.k[u.killedBy].res.gold += M[u.kind].gold; if (u.killedBy === 0) S.stats.kills++; }
      S.fx.push({ kind: "poof", x: u.x, y: u.y, t: 0, life: 0.5 }); return false; });
    if (before !== S.units.length) S.idMap = null;
    S.fx = S.fx.filter(e => (e.t += dt) < e.life);
    // goals
    if (!S.goalT || S.time - S.goalT > 1) { S.goalT = S.time; const api = { k: S.k, units: S.units, stats: S.stats, waveN: S.waveN, count: (f, t) => K.count(S, f, t), land: f => S.landN[f] };
      for (const g of K.GOALS) if (!S.goals[g.id] && g.test(api)) { S.goals[g.id] = 1; if (g.gold) S.k[0].res.gold += g.gold; msg(S, "Goal done: " + g.text + (g.gold ? " (+" + g.gold + " gold)" : ""), "goal", 0); K.sfx && K.sfx("goal"); } }
  };

  function economy(S, dt, D) {
    for (const k of S.k) {
      if (!k.alive) continue; const f = k.f, mine = S.units.filter(u => u.f === f && u.hp > 0), vill = mine.filter(u => u.kind === "villager");
      k.pop = mine.filter(u => !u.hero).length; k.cap = S.bld.filter(b => b.f === f && b.done && B[b.type].cap).reduce((n, b) => n + B[b.type].cap, 0);
      const eco = f ? D.eco : 1, sun = K.hasGod(S, f, "sun"), harv = K.hasGod(S, f, "harvest");
      const taxM = k.taxMul ?? 1; k.res.gold += (K.TAX * eco * taxM + (k.bonusGold || 0)) * dt;
      // jobs: fill workplaces with villagers (closest first)
      const need = b => B[b.type].res === "food" && k.res.food < 120 + k.pop * 4 ? -1 : k.res[B[b.type].res];
      if (!k.jobT || S.time - k.jobT > 1) { k.jobT = S.time; const places = S.bld.filter(b => b.f === f && b.done && B[b.type].workers).sort((p, q) => (q.want !== undefined) - (p.want !== undefined) || need(p) - need(q)); // places the king set by hand come first // the thing we have least of gets workers first (food first when it runs low)
        const slots = new Map(places.map(b => { const BD = B[b.type], c = cen(b); return [b.id, BD.needs && !depositNear(S, BD.needs, c.x, c.y, BD.reach) ? 0 : b.want !== undefined ? Math.min(b.want, BD.workers) : BD.workers]; })); // nothing left to dig: workers leave
        vill.forEach(v => { if (v.job && slots.has(v.job) && slots.get(v.job) > 0) slots.set(v.job, slots.get(v.job) - 1); else v.job = 0; });
        if (k.idle === 0 && places.length) { const lo = places[0], hi = places[places.length - 1]; if (hi.want === undefined && (need(lo) < 0 && slots.get(lo.id) > 0 || k.res[B[lo.type].res] < 50) && k.res[B[hi.type].res] > k.res[B[lo.type].res] + 120 && B[hi.type].res !== B[lo.type].res) { const v = vill.find(v => v.job === hi.id); if (v) { v.job = 0; slots.set(hi.id, slots.get(hi.id) + 1); } } } // move a worker from a full store to an empty one
        for (const b of places) { let free = slots.get(b.id); while (free > 0) { const c = cen(b); let best = null, bd = 1e9; for (const v of vill) if (!v.job) { const d = Math.hypot(v.x - c.x, v.y - c.y); if (d < bd) { bd = d; best = v; } } if (!best) break; best.job = b.id; free--; } }
        places.forEach(b => { b.workers = vill.filter(v => v.job === b.id).length; }); k.idle = vill.filter(v => !v.job).length; }
      // production
      k.rate = { food: 0, wood: 0, stone: 0, gold: K.TAX * eco * taxM + (k.bonusGold || 0) };
      for (const b of S.bld) { if (b.f !== f || !b.done) continue; const BD = B[b.type]; if (!BD.workers || !b.workers) { b.noRes = 0; continue; }
        let r = BD.rate * b.workers * eco; if (b.type === "farm") { if (b.meadow === undefined) b.meadow = depositNear(S, T.MEADOW, b.x + 1, b.y + 1, 1.5) >= 2; if (b.meadow) r *= 1.3; }
        if (harv && (b.type === "farm" || b.type === "lumber")) r *= 1.25;
        r *= (k.prodMul ?? 1) * (k.resMul && k.resMul[BD.res] != null ? k.resMul[BD.res] : 1) * (K.life ? K.life.resMul(S, BD.res) : 1); if (b.flooded) r = 0;
        if (BD.needs) { const c = cen(b), any = depositNear(S, BD.needs, c.x, c.y, BD.reach) > 0; b.noRes = any ? 0 : (b.noRes || 0) + dt; if (!any) r = 0; }
        b.rpw = r / b.workers; k.rate[BD.res] += r; }   // 2026-12-28 the villagers now carry it home themselves (see gather)
      // eating and growing
      const eat = k.pop * K.EAT * (k.eatMul ?? 1); k.res.food -= eat * dt; k.rate.food -= eat;
      if (k.res.food < 0) { k.res.food = 0; k.starve += dt; if (k.starve > 10) { k.starve = 0; const v = vill[0]; if (v) { v.hp = 0; v.killedBy = -1; if (human(S, f)) msg(S, "Not enough food! A villager left your kingdom.", "bad", f); } } } else k.starve = 0;
      if (k.pop < k.cap && k.res.food >= K.GROW_FOOD) { k.growT += dt * (sun ? 1.2 : 1) * (f ? D.eco : 1) * (k.growMul ?? 1) * (K.life ? K.life.growMul(S) : 1); if (k.growT >= K.GROW_EVERY) { k.growT = 0; k.res.food -= K.GROW_FOOD; const c = get(S, k.castle); if (c) spawnUnit(S, f, "villager", cen(c)); } } else k.growT = Math.min(k.growT, K.GROW_EVERY - 0.5);
      if (sun) { for (const u of mine) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.006 * dt); for (const b of S.bld) if (b.f === f && b.done) b.hp = Math.min(b.maxhp, b.hp + b.maxhp * 0.004 * dt); }
      if (K.hasGod(S, f, "storm")) { k.stormT = (k.stormT || 0) + dt; if (k.stormT >= 6) { k.stormT = 0; const foes = S.units.filter(u => u.f === 3 && u.hp > 0 && (S.own[K.idx(Math.floor(u.x), Math.floor(u.y))] === f || nearOwn(S, f, u.x, u.y, 3)));
        const v = foes[Math.floor(rnd() * foes.length)]; if (v) { S.fx.push({ kind: "bolt", x: v.x, y: v.y, t: 0, life: 0.4 }); hurt(S, v, 70, f, null); } } }
      // fallen heroes come back
      (k.fallen || []).forEach(h => { h.t -= dt; }); const back = (k.fallen || []).filter(h => h.t <= 0 && h.hero !== "king"); if (back.length) { k.fallen = k.fallen.filter(h => h.t > 0 || h.hero === "king");   /* the king comes back at the castle (k-walk) */ const hall = S.bld.find(b => b.f === f && b.type === "herohall" && b.done);
        if (hall) back.forEach(h => { const u = spawnUnit(S, f, "hero", cen(hall), h.hero); for (let i = 1; i < h.lvl; i++) { u.maxhp *= 1.12; u.dmg *= 1.12; } u.lvl = h.lvl; u.xp = h.xp; u.hp = u.maxhp; u.order = { type: "defend" }; if (human(S, f)) msg(S, K.HERO[h.hero].name + " is back!", "good", f); }); }
    }
  }
  function takeDeposit(S, kind, c, reach, want) {
    const t = S.map.t, a = S.map.amt; let best = -1, bd = 1e9;
    for (let y = Math.floor(c.y - reach); y <= c.y + reach; y++) for (let x = Math.floor(c.x - reach); x <= c.x + reach; x++) { if (!K.inMap(x, y)) continue; const i = K.idx(x, y); if (t[i] !== kind || !a[i]) continue; const d = Math.hypot(x + .5 - c.x, y + .5 - c.y); if (d <= reach && d < bd) { bd = d; best = i; } }
    if (best < 0) return 0; const got = Math.min(a[best], want); a[best] = a[best] - got < 0.01 ? 0 : a[best] - got;
    if (a[best] === 0) { t[best] = T.GRASS; S.dirtyTiles.push(best); S.dirtyN = (S.dirtyN || 0) + 1; } return got;
  }

  function buildingsStep(S, dt) {
    for (const b of S.bld) {
      const D = B[b.type];
      if (!b.done) { b.prog += dt; b.hp = Math.min(b.maxhp, b.hp + D.hp * 0.85 * dt / D.build); if (b.prog >= D.build) { b.done = true; b.hp = Math.max(b.hp, D.hp * 0.95);
        if (b.type === "house" && human(S, b.f) && !b.movedIn) { b.movedIn = 1; const kk = S.k[b.f], n = D.cap; /* the house brings its own room for exactly these 4 */ for (let i = 0; i < n; i++) { const v = spawnUnit(S, b.f, "villager", cen(b)); v.x += (i % 2 - 0.5) * 0.6; v.y += 0.8; } kk.pop += n; msg(S, n + " people moved into your new house!", "good", b.f); } if (b.f === 0) { K.sfx && K.sfx("done"); if (b.type === "altar" && !b.god) K.onAltar && K.onAltar(b); } } continue; }
      if (b.up) { b.up -= dt; if (b.up <= 0) { b.up = 0; b.lvl = 1; b.maxhp = Math.round(D.hp * 1.4); b.hp = Math.min(b.maxhp, b.hp + D.hp * 0.4); if (human(S, b.f)) { msg(S, "Your War Camp is ready: riders, battle mages and catapults!", "good", b.f); K.sfx && K.sfx("done"); } } }
      if (b.type === "barracks" && b.q.length && !b.up) { const it = b.q[0]; it.t -= dt; if (it.t <= 0) {
          let v = S.units.filter(u => u.f === b.f && u.kind === "villager" && u.hp > 0).sort((p, q) => (!!p.job - !!q.job))[0];
          const kk = S.k[b.f]; if (human(S, b.f) && (!v || v.job) && kk.pop < kk.cap) { v = spawnUnit(S, b.f, "villager", cen(b)); kk.pop++; } // a new recruit walks in from outside, so your workers keep working
          if (v) { b.q.shift(); const c = cen(b), Ud = U[it.kind]; Object.assign(v, { kind: it.kind, kills: 0, rank: 0, carry: null, g: null, working: false, hp: Ud.hp, maxhp: Ud.hp, dmg: Ud.dmg, range: Ud.range, rate: Ud.rate, speed: Ud.speed, job: 0, x: c.x, y: c.y + 1.2, path: null, order: { ...S.k[b.f].armyOrder } }); S.idMap = null; }
          else it.t = 0.5; } }
      if (D.dmg) { b.cd -= dt; if (b.cd <= 0) { const c = cen(b), foes = S.near(c.x, c.y, D.range, u => (u.f !== b.f && u.kind !== "villager" || (u.f === 3)) && !(u.f < 3 && K.peace && K.peace(S, b.f, u.f))); let v = null, bd = 1e9; for (const u of foes) { const d = Math.hypot(u.x - c.x, u.y - c.y); if (d < bd) { bd = d; v = u; } }
        if (v) { b.cd = 1 / D.rate; S.shots.push({ kind: "arrow", x: c.x, y: c.y - 0.6, tx: v.x, ty: v.y, tid: v.id, sp: 14, f: b.f, dmg: (b.type === "tower" ? K.TOWER.dmg[(b.lvl || 1) - 1] : D.dmg) * (K.hasArt && K.hasArt(S, b.f, "lantern") ? 1.25 : 1) }); } else b.cd = 0.3; } }
    }
  }

  // which enemy should this unit go after?
  function pickTarget(S, u, R) {
    const foes = S.near(u.x, u.y, R, v => v.f !== u.f && v.hp > 0 && !(v.f < 3 && u.f < 3 && K.peace && K.peace(S, u.f, v.f)));
    let best = null, bs = 1e9; for (const v of foes) { const s = Math.hypot(v.x - u.x, v.y - u.y) + (v.kind === "villager" ? 2.5 : 0) - (v.hero ? 0.5 : 0); if (s < bs) { bs = s; best = v; } }
    return best;
  }
  function nearestBld(S, u, pred, R) { let best = null, bd = R || 1e9; for (const b of S.bld) { if (b.dead || !pred(b)) continue; const c = cen(b), d = Math.hypot(c.x - u.x, c.y - u.y) - B[b.type].size / 2; if (d < bd) { bd = d; best = b; } } return best; }

  function unitsStep(S, dt) {
    for (const u of S.units) {
      if (u.hp <= 0) continue; if (u.hitT) u.hitT = Math.max(0, u.hitT - dt); u.cd -= dt; if (u.pcd > 0) u.pcd -= dt;
      if (u.stun > 0) { u.stun -= dt; continue; }
      if (u.hero === "king" && K.walk && K.walk.move(S, u, dt)) continue;   /* stage 6: the player walks the king */
      const k = S.k[u.f];
      if (u.kind === "villager") { villager(S, u, dt); continue; }
      const UD = U[u.kind];
      if (UD && UD.heals) { u.healT = (u.healT || 0) - dt; if (u.healT <= 0) { u.healT = 1; let n = 0; for (const a of S.near(u.x, u.y, 3, a => a.f === u.f && a.hp > 0 && a.hp < a.maxhp && a.kind !== "villager")) { if (n++ >= 4) break; a.hp = Math.min(a.maxhp, a.hp + UD.heals * (1 + (u.rank || 0) * 0.15)); S.fx.push({ kind: "heal", x: a.x, y: a.y, t: 0, life: 0.7 }); } } }
      // choose a target every half second
      u.think = (u.think || 0) - dt;
      if (u.think <= 0) { u.think = 0.4 + rnd() * 0.2; u.goal = null; const o = u.order || (u.order = { type: "defend" });
        if (u.wild) { // wild monsters: stay near home, bite whoever comes close, go back home if they wander too far
          const h = u.wild, far = Math.hypot(u.x - h.x, u.y - h.y); u.calm = Math.max(0, (u.calm || 0) - 0.5);
          if (far > K.WILD.leash) { u.tgt = 0; u.calm = 4; u.goal = { x: h.x, y: h.y }; }
          else if (u.calm > 0) { u.tgt = 0; u.goal = { x: h.x, y: h.y }; }
          else { const v = pickTarget(S, u, K.WILD.aggro); if (v) u.tgt = v.id; else { u.tgt = 0; if (rnd() < 0.25) u.wgoal = { x: h.x + (rnd() - .5) * 7, y: h.y + (rnd() - .5) * 7 }; if (u.wgoal && Math.hypot(u.wgoal.x - u.x, u.wgoal.y - u.y) > 0.4) u.goal = u.wgoal; } }
        } else if (u.f === 3) { // monsters: fight what is close, otherwise march at their kingdom
          const tgtU = pickTarget(S, u, u.boss ? 3 : 4); const tb = get(S, u.tb);
          let near = nearestBld(S, u, b => b.f < 3 && b.f !== u.f, M[u.kind].wrecker ? 6 : 2.5);
          if (tgtU && !(M[u.kind].wrecker && near)) u.tgt = tgtU.id; else if (near) u.tgt = near.id;
          else { if (!tb || tb.dead) { const kk = S.k[u.home] && S.k[u.home].alive ? u.home : [0, 1, 2].find(i => S.k[i].alive); const nb = kk === undefined ? null : nearestBld(S, u, b => b.f === kk); u.tb = nb ? nb.id : 0; }
            u.tgt = u.tb; }
        } else {
          const home = get(S, k.castle), hc = home ? cen(home) : { x: u.x, y: u.y }, st = u.stance || "";
          if (K.war) K.war.think(S, u);   /* stage 5: archers next to walls and towers */
          const at = o.type === "attack" ? get(S, o.tid) : null; if (o.type === "attack" && (!at || at.dead || at.hp <= 0)) { u.order = { type: "defend" }; }
          const rng = u.range + (u.onWall ? K.war.WALL_RANGE : 0), R = o.type === "move" ? 2.5 : st === "def" ? 3.2 : st === "agg" ? 9 : 6; let v = pickTarget(S, u, rng > 2 ? Math.max(R, rng + 0.5) : R);
          /* holding a spot or on patrol: only chase enemies close to the spot / the route (defensive: very close, aggressive: far) */
          if (v && (u.order.type === "hold" || u.order.type === "patrol")) { const leash = (st === "def" ? 2.5 : st === "agg" ? 12 : 6) + (rng > 2 ? rng : 0), dd = u.order.type === "hold" ? Math.hypot(v.x - u.order.x, v.y - u.order.y) : K.war.segDist(v, u.order); if (dd > leash) v = null; }
          const inLand = v && (S.own[K.idx(Math.floor(v.x), Math.floor(v.y))] === u.f || Math.hypot(v.x - hc.x, v.y - hc.y) < 12);
          if (v && (u.order.type !== "defend" || inLand || st === "agg" || dist(u, v) < 3)) u.tgt = v.id;
          else if (u.order.type === "defend") { // go to threats in our land, otherwise stand near the rally point
            const threat = S.units.find(e => e.f !== u.f && e.hp > 0 && e.kind !== "villager" && !(e.f < 3 && K.peace && K.peace(S, u.f, e.f)) && S.own[K.idx(Math.floor(e.x), Math.floor(e.y))] === u.f);
            if (threat) u.tgt = threat.id; else { u.tgt = 0; const rp = k.rally || hc; if (Math.hypot(u.x - rp.x, u.y - rp.y) > 3.5) u.goal = { x: rp.x + (rnd() - .5) * 4, y: rp.y + 2 + (rnd() - .5) * 3 }; }
          } else if (u.order.type === "attack") { const t2 = get(S, u.order.tid); if (t2) { const nb = t2.type ? null : null; u.tgt = t2.id; const eb = nearestBld(S, u, b => b.f !== u.f && b.f < 4 && b.f !== -1 && (b.f === t2.f), 3); if (eb && t2.type) u.tgt = eb.id; } }
          else if (u.order.type === "move") { u.tgt = 0; if (Math.hypot(u.x - o.x, u.y - o.y) > 1.2) u.goal = { x: o.x, y: o.y }; else u.order = { type: "hold", x: o.x, y: o.y }; }
          else if (u.order.type === "hold") { u.tgt = 0; if (Math.hypot(u.x - o.x, u.y - o.y) > (u.onWall || st === "def" ? 0.5 : 2)) u.goal = { x: o.x, y: o.y }; }
          else if (u.order.type === "patrol") { u.tgt = 0; const px = o.leg ? o.bx : o.ax, py = o.leg ? o.by : o.ay; if (Math.hypot(u.x - px, u.y - py) < 0.9) o.leg = o.leg ? 0 : 1; u.goal = o.leg ? { x: o.bx, y: o.by } : { x: o.ax, y: o.ay }; }
        }
        // AI heroes use their power by themselves
        if (u.hero && u.hero !== "king" && u.f !== 0 && u.pcd <= 0) K.heroPower(S, u);
      }
      const t = u.tgt ? get(S, u.tgt) : null;
      if (t && !t.dead && t.hp > 0) {
        const tc = t.type ? cen(t) : t, reach = u.range + (u.onWall ? K.war.WALL_RANGE : 0) + (t.type ? B[t.type].size / 2 : 0.3), d = Math.hypot(tc.x - u.x, tc.y - u.y);
        if (d <= reach) { u.path = null; if (u.cd <= 0) { u.cd = 1 / u.rate; let dm = u.dmg; if (!u.hero && u.f !== 3 && S.units.some(h => h.hero === "knight" && h.f === u.f && Math.abs(h.x - u.x) < 3 && Math.abs(h.y - u.y) < 3)) dm *= 1.2;
            if (u.f < 3 && S.k[u.f].hornT > 0) dm *= K.HORN.dmg;
            if (u.rallyT > S.time) dm *= 1.25; if (!u.hero && u.f < 3 && S.k[u.f].inspT > S.time) dm *= 1.15;
            if (!u.hero && u.f < 3 && S.units.some(h => h.hero === "king" && h.f === u.f && Math.abs(h.x - u.x) < 3 && Math.abs(h.y - u.y) < 3)) dm *= 1.15;   /* the king's aura */
            if (UD && UD.vsBig && !t.type && (t.boss || t.kind === "knight" || t.kind === "rider" || t.kind === "catapult" || t.hero || t.maxhp >= 400)) dm *= UD.vsBig;
            if (UD && UD.vsBld && t.type) dm *= UD.vsBld * (K.war && K.war.FORT[t.type] ? K.war.FORT_DMG : 1);   /* catapults: walls, towers and castles even more */
            if (u.stance === "agg") dm *= K.war.AGG_DMG;
            const shoot = u.hero ? K.HERO[u.hero].shoots : (U[u.kind] || {}).shoots || (M[u.kind] && M[u.kind].splash);
            if (shoot) S.shots.push({ kind: u.hero === "mage" || u.kind === "mage" ? "bolt" : u.kind === "catapult" ? "rock" : u.kind === "wyrm" || u.kind === "dragon" ? "fire" : "arrow", x: u.x, y: u.y - 0.3, tx: tc.x, ty: tc.y, tid: u.kind === "catapult" ? 0 : t.id, sp: u.kind === "wyrm" ? 8 : u.kind === "catapult" ? 7 : 12, f: u.f, src: u.id, dmg: dm, aoe: (M[u.kind] && M[u.kind].splash) || (UD && UD.aoe), bldMul: UD && UD.vsBld });
            else { hurt(S, t, dm, u.f, u); u.swing = 0.2; if (!t.type && rnd() < 0.4) S.fx.push({ kind: "spark", x: (u.x + tc.x) / 2, y: (u.y + tc.y) / 2 - 0.35, t: 0, life: 0.35 }); } } }
        else moveTo(S, u, tc.x, tc.y, dt);
      } else if (u.goal) moveTo(S, u, u.goal.x, u.goal.y, dt);
      if (u.swing) u.swing = Math.max(0, u.swing - dt);
    }
    // keep units from standing on top of each other
    for (const u of S.units) { if (u.hp <= 0) continue; const ns = S.near(u.x, u.y, 0.6); for (const v of ns) { if (v === u) continue; const dx = u.x - v.x, dy = u.y - v.y, d = Math.hypot(dx, dy) || 0.01; if (d < 0.55) { const p = (0.55 - d) * 0.5; u.x += dx / d * p; u.y += dy / d * p; } }
      if (!u.fly) { const i = K.idx(Math.floor(u.x), Math.floor(u.y)); if (K.BLOCKED(S.map.t[i])) { u.x = u.px ?? u.x; u.y = u.py ?? u.y; } } K.life && K.life.wallBump(S, u); u.px = u.x; u.py = u.y; }
  }
  function villager(S, u, dt) {
    // run home if a monster or enemy soldier is close; otherwise go and work (or walk around the castle if there is no job)
    u.think = (u.think || 0) - dt; const k = S.k[u.f], home = get(S, k.castle);
    if (u.think <= 0) { u.think = 0.8 + rnd() * 0.6; const danger = S.near(u.x, u.y, 3.5, v => v.f !== u.f && v.hp > 0 && v.kind !== "villager")[0];
      if (danger && home) { const c = cen(home); u.goal = { x: c.x + (rnd() - .5) * 2, y: c.y + 1.8 }; u.flee = 1; u.working = false; }
      else if (u.flee) { u.flee = 0; u.goal = null; } }
    if (u.listen > S.time) { u.working = false; return; }   /* the king is talking to them */
    const dg = !u.flee && K.walk && K.walk.danceSpot(S, u); if (dg) { u.working = false; u.dance = 1; if (Math.hypot(dg.x - u.x, dg.y - u.y) > 0.2) moveTo(S, u, dg.x, dg.y, dt, 1); return; } u.dance = 0;
    const w = u.job ? get(S, u.job) : null;
    if (!u.flee && w && w.done && B[w.type].workers) return gather(S, u, w, dt);
    u.working = false; if (u.g) { u.g = null; u.carry = null; }
    if (!u.flee && !u.goal && rnd() < dt * 0.6) { const c = home ? cen(home) : u; u.goal = { x: c.x + (rnd() - .5) * 6, y: c.y + (rnd() - .5) * 6 }; }
    if (u.goal) { if (Math.hypot(u.goal.x - u.x, u.goal.y - u.y) < 0.3) u.goal = null; else moveTo(S, u, u.goal.x, u.goal.y, dt, u.flee ? 1.5 : 0.7); }
  }
  // 2026-12-28 Barbara: "the peasants need to get resources". Each worker walks to a tree / rock / gold / a spot in the field, works there
  // (chop, dig, hoe), carries the load back to their building and only then does it count. Same speed of earning as before on average.
  K.WORK_T = 3.2;
  function workSpot(S, b, BD, c) {
    if (!BD.needs) { const n = B[b.type].size; return { x: b.x + 0.35 + rnd() * (n - 0.7), y: b.y + 0.35 + rnd() * (n - 0.7), ti: -1 }; }
    const t = S.map.t, a = S.map.amt, list = [];
    for (let y = Math.floor(c.y - BD.reach); y <= c.y + BD.reach; y++) for (let x = Math.floor(c.x - BD.reach); x <= c.x + BD.reach; x++) {
      if (!K.inMap(x, y)) continue; const i = K.idx(x, y); if (t[i] !== BD.needs || !a[i]) continue; const d = Math.hypot(x + .5 - c.x, y + .5 - c.y); if (d <= BD.reach) list.push([d, x, y, i]); }
    if (!list.length) return null; list.sort((p, q) => p[0] - q[0]); const [d, x, y, i] = list[Math.floor(rnd() * Math.min(4, list.length))];
    const pull = Math.min(0.55, d) / (d || 1);   // stand at the near edge of the tile, facing it
    return { x: x + .5 + (c.x - x - .5) * pull, y: y + .5 + (c.y - y - .5) * pull, ti: i, tx: x + .5, ty: y + .5 };
  }
  function gather(S, u, b, dt) {
    const BD = B[b.type], c = cen(b), k = S.k[u.f];
    let g = u.g; if (!g || g.b !== b.id) { g = u.g = { b: b.id, ph: "go", t0: S.time, spot: null }; u.carry = null; }
    if (g.ph === "go") {
      if (!g.spot || (g.spot.ti >= 0 && !S.map.amt[g.spot.ti])) { g.spot = workSpot(S, b, BD, c); if (!g.spot) { u.working = false; return; } }
      if (Math.hypot(g.spot.x - u.x, g.spot.y - u.y) < 0.4) { g.ph = "work"; g.wt = K.WORK_T * (0.8 + rnd() * 0.4); } else moveTo(S, u, g.spot.x, g.spot.y, dt, 0.8);
    } else if (g.ph === "work") {
      u.working = true; if (g.spot.tx !== undefined) u.face = g.spot.tx >= u.x ? 1 : -1;
      g.wt -= dt; if (g.wt <= 0) { u.working = false; g.ph = "back"; u.carry = BD.res; }
    } else {
      const dx = c.x, dy = c.y + BD.size / 2 + 0.15;
      if (Math.hypot(dx - u.x, dy - u.y) < 0.5) {
        let load = Math.min((b.rpw || 0) * (S.time - g.t0), (b.rpw || 0) * 40), got = load;
        if (BD.needs) { const i = g.spot.ti, a = S.map.amt; if (i >= 0 && S.map.t[i] === BD.needs && a[i] > 0) { got = Math.min(a[i], load); a[i] = a[i] - got < 0.01 ? 0 : a[i] - got; if (!a[i]) { S.map.t[i] = T.GRASS; S.dirtyTiles.push(i); S.dirtyN = (S.dirtyN || 0) + 1; } }
          else got = takeDeposit(S, BD.needs, c, BD.reach, load); }
        k.res[BD.res] += got; if (got >= 0.5 && human(S, u.f)) S.fx.push({ kind: "txt", f: u.f, x: dx, y: dy - 0.6, t: 0, life: 1.1, text: "+" + Math.round(got), res: BD.res });
        u.g = null; u.carry = null;
      } else moveTo(S, u, dx, dy, dt, 0.8);
    }
  }
  function moveTo(S, u, tx, ty, dt, mul) {
    let sp = u.speed * (mul || 1) * dt * (u.f < 3 && u.kind !== "villager" && S.k[u.f].hornT > 0 ? K.HORN.speed : 1); const i = K.idx(Math.floor(u.x), Math.floor(u.y)); if (!u.fly && S.map.t[i] === T.FOREST) sp *= 0.7; if (!u.fly && S.trail && K.life) sp *= K.life.speed(S, i);
    let wx = tx, wy = ty; const far = Math.hypot(tx - u.x, ty - u.y);
    if (!u.fly && far > 1.5) {
      if (!u.path || !u.pathTo || Math.hypot(u.pathTo.x - tx, u.pathTo.y - ty) > 1.5 || (u.pathAge = (u.pathAge || 0) + dt) > 4) { u.path = K.path(S, u.x, u.y, tx, ty); u.pathTo = { x: tx, y: ty }; u.pathAge = 0; }
      while (u.path.length && Math.hypot(u.path[0][0] - u.x, u.path[0][1] - u.y) < 0.4) u.path.shift();
      if (u.path.length) { wx = u.path[0][0]; wy = u.path[0][1]; }
    }
    const d = Math.hypot(wx - u.x, wy - u.y); if (d < 0.01) return; const s = Math.min(sp, d); u.x += (wx - u.x) / d * s; u.y += (wy - u.y) / d * s; u.face = wx < u.x ? -1 : 1;
  }

  function shotsStep(S, dt) {
    for (const s of S.shots) {
      const t = s.tid ? get(S, s.tid) : null; if (t && !t.dead && t.hp > 0) { const c = t.type ? cen(t) : t; s.tx = c.x; s.ty = c.y; }
      const d = Math.hypot(s.tx - s.x, s.ty - s.y), m = s.sp * dt;
      if (d <= m) { s.done = true;
        const ally = f2 => f2 < 3 && s.f < 3 && K.peace && K.peace(S, s.f, f2);   /* splash never hurts friends at peace */
        if (s.aoe) { S.units.forEach(v => { if (v.f !== s.f && !ally(v.f) && v.hp > 0 && Math.hypot(v.x - s.tx, v.y - s.ty) <= s.aoe) hurt(S, v, s.dmg, s.f, get(S, s.src)); });
          if (s.kind !== "arrow") S.bld.forEach(b => { if (b.f !== s.f && !ally(b.f) && !b.dead) { const c = cen(b); if (Math.hypot(c.x - s.tx, c.y - s.ty) <= s.aoe + B[b.type].size / 2) hurt(S, b, s.bldMul ? s.dmg : s.dmg * 0.6, s.f, null); } });
          if (s.kind === "fireball" || s.kind === "fire" || s.kind === "rock") S.fx.push({ kind: "boom", x: s.tx, y: s.ty, t: 0, life: 0.5, r: s.aoe }); }
        else if (t && !t.dead && t.hp > 0) hurt(S, t, s.dmg, s.f, get(S, s.src));
      } else { s.x += (s.tx - s.x) / d * m; s.y += (s.ty - s.y) / d * m; }
    }
    S.shots = S.shots.filter(s => !s.done);
  }

  // ---------------- monster waves ----------------
  function wavesStep(S, dt, D) {
    if (S.mode !== "surv" && !S.bld.some(b => b.type === "lair" && !b.dead)) { if (!S.calm) { S.calm = true; msg(S, "Every monster lair is destroyed! No more monster waves or surprise raids.", "good"); K.sfx && K.sfx("done"); } return; }
    S.waveT -= dt;
    if (S.waveT <= 15 && !S.warned) { S.warned = true; msg(S, "Monsters are coming in 15 seconds! (wave " + S.waveN + ")", "warn"); K.sfx && K.sfx("horn"); }
    if (S.waveT > 0) return;
    const n = S.waveN, list = K.wave(n), lairs = S.bld.filter(b => b.type === "lair" && !b.dead);
    S.k.forEach(k => { if (!k.alive) return; const home = get(S, k.castle); if (!home) return; const hc = cen(home);
      let from; if (lairs.length) { const L = lairs.slice().sort((a, b) => Math.hypot(cen(a).x - hc.x, cen(a).y - hc.y) - Math.hypot(cen(b).x - hc.x, cen(b).y - hc.y))[0]; from = cen(L); }
      else { const e = [[2, hc.y], [W - 3, hc.y], [hc.x, 2], [hc.x, H - 3]].sort((a, b) => Math.hypot(a[0] - hc.x, a[1] - hc.y) - Math.hypot(b[0] - hc.x, b[1] - hc.y))[1]; from = { x: e[0], y: e[1] }; }
      const wm = K.war ? K.war.waveMul(S, n) : { many: 1, hp: 1 }, extra = K.war ? K.war.waveExtra(S, n) : [];
      const many = Math.max(1, Math.round(list.length * D.mon * (lairs.length ? 1 : 0.8) * (S.bigWave || 1) * wm.many));
      for (let i = 0; i < many + extra.length; i++) { const m = spawnUnit(S, 3, i < many ? list[i % list.length] : extra[i - many], { x: from.x + (rnd() - .5) * 2, y: from.y + (rnd() - .5) * 2 }); m.home = k.f;
        const hpMul = (1 + Math.max(0, n - 6) * 0.06) * wm.hp; m.hp *= hpMul; m.maxhp *= hpMul; }
    });
    K.war && K.war.waveDone(S, n);
    msg(S, "Wave " + n + ": monsters are attacking every kingdom!", "warn"); K.sfx && K.sfx("horn");
    S.bigWave = 0; S.stats.waves = n; S.waveN++; S.waveT = (K.war && K.war.nextWave(S, n)) || Math.max(55, K.WAVE_EVERY - n * 1.5); S.warned = false;
  }
  // surprise raids: no countdown, a random kingdom, a random side
  function raidStep(S, dt, D) {
    if (S.calm) return;
    if (S.raidT == null) S.raidT = K.RAID.first + rnd() * 30;
    S.raidT -= dt; if (S.raidT > 0) return;
    S.raidT = K.RAID.min + rnd() * (K.RAID.max - K.RAID.min);
    if (S.waveT < K.RAID.quiet || S.waveT > K.WAVE_EVERY - 10) { S.raidT = 12 + rnd() * 10; return; } // not right next to a big wave
    raid(S, D);
  }
  function raid(S, D, f) {
    const alive = [0, 1, 2].filter(i => S.k[i].alive && get(S, S.k[i].castle)); if (!alive.length) return null;
    if (f === undefined || !alive.includes(f)) { const w = alive.map(i => human(S, i) ? 3 : 1); let r = rnd() * w.reduce((x, y) => x + y, 0); f = alive[0]; for (let j = 0; j < alive.length; j++) { r -= w[j]; if (r <= 0) { f = alive[j]; break; } } } // players are picked more often; the computer kings defend badly
    const k = S.k[f], hc = cen(get(S, k.castle)), n = S.waveN, mul = (D ? D.mon : 1) * (human(S, f) ? 1 : 0.6) * (K.econ ? K.econ.plantMul(S, f) : 1);
    let side = ["north", "east", "south", "west"][Math.floor(rnd() * 4)]; const dir = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[side];
    // a spot outside their land, on that side
    let at = null; for (let r = 9; r < 30 && !at; r += 1.5) for (let tries = 0; tries < 6 && !at; tries++) {
      const x = Math.round(hc.x + dir[0] * r + (dir[0] ? 0 : (rnd() - .5) * r)), y = Math.round(hc.y + dir[1] * r + (dir[1] ? 0 : (rnd() - .5) * r));
      if (!K.inMap(x, y) || x < 1 || y < 1 || x > W - 2 || y > H - 2) continue; const i = K.idx(x, y); if (K.BLOCKED(S.map.t[i]) || S.own[i] === f) continue; at = { x: x + .5, y: y + .5 }; }
    if (!at) return null;
    const pick = rnd(), out = [];
    const wild = S.units.filter(u => u.wild && u.hp > 0).sort((a, b) => Math.hypot(a.x - hc.x, a.y - hc.y) - Math.hypot(b.x - hc.x, b.y - hc.y));
    let what;
    const lead = wild[0], pack = lead ? wild.filter(u => Math.hypot(u.x - lead.x, u.y - lead.y) < 10).slice(0, 3 + Math.floor(n / 3)) : [];
    if (pick < 0.35 && pack.length >= 2) { // a wild pack gets angry and charges
      pack.forEach(u => { delete u.wild; u.home = f; u.tb = 0; out.push(u); }); at = { x: lead.x, y: lead.y };
      const dx = lead.x - hc.x, dy = lead.y - hc.y; side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : (dy > 0 ? "south" : "north");
      what = "A pack of " + M[lead.kind].name + "s left the wild";
    } else if (pick < 0.55 && n >= 2) { // bats swoop in
      const c = Math.max(2, Math.round((3 + n * 0.8) * mul)); for (let i = 0; i < c; i++) out.push(spawnUnit(S, 3, "bat", { x: at.x + (rnd() - .5) * 2, y: at.y + (rnd() - .5) * 2 }));
      what = "A flock of Bats is swooping in";
    } else { // a band sneaks out of the woods
      const kinds = ["slime", "spider", "boar"].concat(n >= 3 ? ["beetle", "crab"] : []).concat(n >= 6 ? ["mole", "troll"] : []);
      const c = Math.max(2, Math.round((2 + n * 0.7) * mul)); for (let i = 0; i < c; i++) { const kind = kinds[Math.floor(rnd() * kinds.length)]; if ((kind === "troll" || kind === "mole") && out.some(u => u.kind === kind)) { i--; kinds.splice(kinds.indexOf(kind), 1); continue; }
        out.push(spawnUnit(S, 3, kind, { x: at.x + (rnd() - .5) * 2.5, y: at.y + (rnd() - .5) * 2.5 })); }
      what = "Monsters are sneaking in";
    }
    const hpMul = 1 + n * 0.04; out.forEach(u => { if (!u.raid) { u.raid = 1; u.home = f; if (!u.hpUp) { u.hpUp = 1; u.hp *= hpMul; u.maxhp *= hpMul; } } });
    S.fx.push({ kind: "alarm", x: at.x, y: at.y, t: 0, life: 7, f });
    if (human(S, f)) { msg(S, "Surprise attack! " + what + " from the " + side + "!", "warn", f); if (f === 0) K.sfx && K.sfx("horn"); }
    S.stats.raids = (S.stats.raids || 0) + 1;
    return { f, side, n: out.length, at };
  }
  K.raid = raid;
  function spawnWild(S) {
    const t = S.map.t, castles = S.bld.filter(b => b.type === "castle" && !b.dead).map(cen);
    for (let tries = 0; tries < 80; tries++) {
      const x = 2 + Math.floor(rnd() * (W - 4)), y = 2 + Math.floor(rnd() * (H - 4)), i = K.idx(x, y), ty = t[i]; if (K.BLOCKED(ty) || S.occ[i]) continue;
      let wild = true; for (let dy = -3; dy <= 3 && wild; dy++) for (let dx = -3; dx <= 3; dx++) { const j = K.idx(Math.max(0, Math.min(W - 1, x + dx)), Math.max(0, Math.min(H - 1, y + dy))); if (S.own[j] >= 0) { wild = false; break; } }
      if (!wild || castles.some(c => Math.hypot(c.x - x, c.y - y) < 13)) continue;
      let water = false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (K.inMap(x + dx, y + dy) && t[K.idx(x + dx, y + dy)] === T.WATER) water = true;
      const kind = water && S.time > 200 && rnd() < 0.4 ? "troll" : ty === T.FOREST ? (rnd() < 0.6 ? "spider" : "boar") : ty === T.ROCK || ty === T.GOLD ? "crab" : rnd() < 0.55 ? "boar" : "slime";
      const u = spawnUnit(S, 3, kind, { x: x + .5, y: y + .5 }); u.x = x + .5; u.y = y + .5; u.wild = { x: x + .5, y: y + .5 };
      const m = 1 + S.waveN * 0.04; u.hp *= m; u.maxhp *= m; return u;
    }
    return null;
  }
  K.spawnWild = spawnWild;
  // 2026-12-29 multiplayer: everything a king can order, as one command object. The UI on the host and the friends' orders both come here.
  K.cmd = function (S, f, c) {
    if (!c || typeof c !== "object" || !S.k[f] || !S.k[f].alive) return "";
    const k = S.k[f], b = c.b ? get(S, +c.b) : null, mineB = b && !b.dead && b.f === f, u = c.u ? get(S, +c.u) : null, mineU = u && u.hp > 0 && u.f === f;
    const ord = o => { if (!o || typeof o !== "object") return null; if (o.type === "attack") { const t = get(S, +o.tid); return t ? { type: "attack", tid: t.id } : null; }
      if (o.type === "move" || o.type === "hold") return { type: o.type, x: Math.max(0, Math.min(W, +o.x || 0)), y: Math.max(0, Math.min(H, +o.y || 0)) }; return { type: "defend" }; };
    switch (c.a) {
      case "place": return K.place(S, f, String(c.t), Math.floor(+c.x), Math.floor(+c.y)) ? "" : "Can't build there";
      case "queue": { const n = Math.max(1, Math.min(5, +c.n || 1)); let ok = 0; for (let j = 0; j < n; j++) if (mineB && K.queue(S, b, String(c.k))) ok++; return ok ? "" : "Can't train that now"; }
      case "recruit": return K.recruit(S, f, String(c.h)) ? "" : "Can't recruit now";
      case "god": return mineB && K.setGod(S, b, String(c.g)) ? "" : "";
      case "power": return K.usePower(S, f, String(c.g));
      case "hpower": return mineU ? K.heroPower(S, u) : "";
      case "trade": return K.trade(S, f, String(c.from), String(c.to)) ? "" : "";
      case "demolish": if (mineB) K.demolish(S, b); return "";
      case "eq": return K.upgradeEq(S, f, String(c.w));
      case "wallall": return K.life ? K.life.wallAll(S, f) : "";
      case "tup": return mineB && K.upgradeTower(S, b) ? "" : b && b.type === "tower" && (b.lvl || 1) >= K.TOWER.max ? "This watchtower is fully upgraded." : "Not enough gold to upgrade yet.";
      case "camp": return mineB && K.upgradeCamp(S, b) ? "" : "Not enough to upgrade yet.";
      case "horn": return K.warHorn(S, f);
      case "want": if (mineB && B[b.type].workers) { if (c.v === null || c.v === undefined) delete b.want; else b.want = Math.max(0, Math.min(B[b.type].workers, Math.round(+c.v) || 0)); k.jobT = 0; } return "";
      case "wantAuto": S.bld.forEach(x => { if (x.f === f) delete x.want; }); k.jobT = 0; return "";
      case "army": { const o = ord(c.o); if (!o) return ""; if (S.mode === "surv" && o.type === "attack" && (get(S, o.tid) || {}).f < 3) return "In survival every kingdom is on your side."; if (o.type === "attack") { const t = get(S, o.tid); if (t && t.f < 3 && t.f !== f && K.breakPact) K.breakPact(S, f, t.f, true); } k.armyOrder = o.type === "move" ? { type: "hold", x: o.x, y: o.y } : { type: "defend" };
        S.units.forEach(v => { if (v.f === f && v.kind !== "villager" && !v.hero) v.order = { ...o }; }); return ""; }
      case "unit": { const o = ord(c.o); if (S.mode === "surv" && o && o.type === "attack" && (get(S, o.tid) || {}).f < 3) return "In survival every kingdom is on your side."; if (mineU && o) { u.order = o; if (o.type === "attack") { const t = get(S, o.tid); if (t && t.f < 3 && t.f !== f && K.breakPact) K.breakPact(S, f, t.f, true); } } return ""; }
      case "hireSpy": case "spy": case "recall": case "biz": case "loan": case "repay": case "deliver": case "mkt": return K.econ ? K.econ.cmd(S, f, c) : "";
      case "king": return K.walk ? K.walk.cmd(S, f, c) : "";
      case "fun": return K.fun ? K.fun.cmd(S, f, c) : "";
      case "grp": case "gift": return K.war ? K.war.cmd(S, f, c) : "";
      case "adv": case "advHome": case "skill": case "equip": case "unequip": case "look": return K.adv ? K.adv.cmd(S, f, c) : "";
      case "court": return K.decide ? K.decide(S, f, +c.id, +c.i) : "";
      case "tax": if (k.st && [0, 1, 2].includes(+c.v)) { k.st.tax = +c.v; } return "";
      case "chat": { const t = K.CHAT[+c.i]; if (t) msg(S, k.short + ": " + t, "chat"); return ""; }   // ready-made lines only, no typing
    }
    return "";
  };
  K.spawnUnit = spawnUnit; K.addB = addB; K.occRefresh = occ; K.killB = kill; K.nearestBld = nearestBld; K.enemyClusterNear = enemyClusterNear; K.nearOwn = nearOwn;
})();
