/* Lantern Keep — Kingdom: how the rival kings think (once a second).
   They plan their economy (houses before they run out of room, enough farms to feed everyone, camps next to forest and rock,
   gold mines on gold), grab land toward the best resources with outposts, guard their borders with towers, train an army
   that grows with time and with the monster waves, recruit heroes, use their altar powers, and attack the weakest kingdom
   when their army is clearly stronger — and they pull back when an attack is going badly. */
"use strict";
(function () {
  const { W, H, T, B, U } = K;
  const rnd = Math.random;
  const strength = us => us.reduce((n, u) => n + (u.hp * u.dmg) / 10 * (u.range > 2 ? 1.2 : 1), 0);

  function ownTiles(S, f) { const out = []; for (let i = 0; i < W * H; i++) if (S.own[i] === f) out.push(i); return out; }
  function spot(S, f, type, score, tiles) {
    let best = null, bs = -1e9; const D = B[type], s = D.size;
    const cand = [];
    if (type === "outpost") { // anywhere up to 4 tiles past the border
      for (let n = 0; n < 500; n++) { const i = tiles[Math.floor(rnd() * tiles.length)]; const x = i % W + Math.round((rnd() - .5) * 10), y = ((i / W) | 0) + Math.round((rnd() - .5) * 10); cand.push([x, y]); }
    } else for (let n = 0; n < Math.min(500, tiles.length); n++) { const i = tiles[Math.floor(rnd() * tiles.length)]; cand.push([i % W, (i / W) | 0]); }
    for (const [x, y] of cand) { if (!K.canPlace(S, f, type, x, y).ok) continue; const sc = score(x + s / 2, y + s / 2); if (sc > bs) { bs = sc; best = [x, y]; } }
    return best;
  }
  function unclaimedValue(S, cx, cy, r) { const t = S.map.t; let v = 0;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { if (!K.inMap(x, y)) continue; const i = K.idx(x, y); if (S.own[i] >= 0) continue; const q = t[i];
      v += q === T.GOLD ? 6 : q === T.ROCK ? 2 : q === T.FOREST ? 1 : q === T.MEADOW ? 1.2 : q === T.GRASS ? 0.3 : 0; }
    return v; }

  K.think = function (S, k, D) {
    const f = k.f, ai = k.ai, t = S.time, raider = k.style === "raider", home = K.get(S, k.castle); if (!home) return;
    const hc = K.cen(home), mine = S.bld.filter(b => b.f === f), cnt = ty => mine.filter(b => b.type === ty).length, building = mine.filter(b => !b.done).length;
    const tiles = ownTiles(S, f), dHome = (x, y) => Math.hypot(x - hc.x, y - hc.y);
    const units = S.units.filter(u => u.f === f && u.hp > 0), army = units.filter(u => u.kind !== "villager"), vill = units.filter(u => u.kind === "villager");
    const try_ = (type, score) => { if (!K.afford(k, B[type].cost)) return false; const p = spot(S, f, type, score, tiles); return p ? !!K.place(S, f, type, p[0], p[1]) : false; };
    const maxBuild = S.diff === "hard" ? 3 : 2;

    // ---- economy: rank what is needed most; save up for the top need instead of spending on small things ----
    if (building < maxBuild) {
      const fr = k.rate ? k.rate.food : 0, pend = ty => mine.some(b => b.type === ty && !b.done), goldNear = K.depositNear(S, T.GOLD, hc.x, hc.y, 30) > 0;
      const lumbers = mine.filter(b => b.type === "lumber"), deadLumber = lumbers.length && lumbers.every(b => b.done && b.noRes > 5);
      const threat = S.waveN >= 2 || t > 200;
      const wants = [
        // [priority, type, where]
        [cnt("lumber") === 0 ? 95 : (cnt("lumber") < Math.min(5, 2 + Math.floor(k.pop / 10)) || deadLumber) && !pend("lumber") ? 58 : 0, "lumber", (x, y) => K.depositNear(S, T.FOREST, x, y, 4) - dHome(x, y) * 0.2],
        [pend("farm") || cnt("farm") >= Math.min(16, 1 + Math.floor(k.pop / 4)) ? 0 : fr < 0 ? 92 : fr < 0.8 || k.res.food < 60 ? 70 : 0, "farm", (x, y) => K.depositNear(S, T.MEADOW, x, y, 1.5) * 2 - dHome(x, y) * 0.3 + rnd()],
        [cnt("barracks") === 0 && k.pop >= (raider ? 7 : 9) ? 90 : cnt("barracks") === 1 && k.pop >= 30 ? 50 : 0, "barracks", (x, y) => -Math.abs(dHome(x, y) - 5) + rnd()],
        [k.pop >= k.cap - 1 && !pend("house") && cnt("house") < 24 ? (k.pop >= k.cap ? 75 : 62) : 0, "house", (x, y) => -Math.abs(dHome(x, y) - 4.5) + rnd()],
        [threat && cnt("tower") < Math.min(9, 1 + Math.floor(t / (raider ? 220 : 140))) && !pend("tower") ? 72 : 0, "tower", (x, y) => { const L = K.nearestBld(S, { x, y }, b => b.f !== f, 60); const c = L ? K.cen(L) : hc; return -Math.abs(dHome(x, y) - 6) - Math.hypot(x - c.x, y - c.y) * 0.1 + rnd(); }],
        [t > 40 && cnt("quarry") < Math.min(3, 1 + Math.floor(k.pop / 15)) && !pend("quarry") ? (cnt("quarry") ? 52 : 80) : 0, "quarry", (x, y) => K.depositNear(S, T.ROCK, x, y, 4) * 2 - dHome(x, y) * 0.2],
        [goldNear && cnt("goldmine") < Math.min(4, 1 + Math.floor(k.pop / 18)) && !pend("goldmine") ? (cnt("goldmine") ? 48 : 60) : 0, "goldmine", (x, y) => K.depositNear(S, T.GOLD, x, y, 2) * 3 - dHome(x, y) * 0.1],
        [cnt("outpost") < Math.min(8, Math.floor(t / (raider ? 150 : 110))) && !pend("outpost") ? 55 : 0, "outpost", (x, y) => unclaimedValue(S, x, y, 5) - dHome(x, y) * 0.15 + rnd()],
        [k.pop >= 16 && cnt("altar") < (k.pop >= 30 ? 2 : 1) && !pend("altar") ? 57 : 0, "altar", (x, y) => -Math.abs(dHome(x, y) - 4) + rnd()],
        [k.pop >= 20 && cnt("herohall") < 1 && cnt("altar") > 0 ? 56 : 0, "herohall", (x, y) => -Math.abs(dHome(x, y) - 5) + rnd()],
        [k.pop >= (raider ? 22 : 26) && t > 300 && cnt("barracks") && !mine.some(b => b.type === "barracks" && (b.lvl || b.up)) ? 71 : 0, "camp", null],   // War Camp upgrade
      ].filter(w => w[0] > 0).sort((a, b) => b[0] - a[0]);
      ai.saving = null;
      for (const [pri, type, score] of wants) {
        if (type === "camp") { const bk = mine.find(b => b.type === "barracks" && b.done); if (bk && K.upgradeCamp(S, bk)) break; ai.saving = "camp"; break; }
        if (!K.afford(k, B[type].cost)) { if (pri >= 70) { ai.saving = type; break; } continue; }   // save up for an important building
        if (try_(type, score)) { const nb = S.bld[S.bld.length - 1];
          if (type === "altar") { const order = raider ? ["storm", "harvest", "sun"] : ["sun", "harvest", "storm"]; for (const g of order) if (K.setGod(S, nb, g)) break; } break; }
      }
    }
    // swap extra stock for what is short (like a market)
    const rich = K.RES.find(r => k.res[r] > 300), poor = K.RES.find(r => k.res[r] < 60); if (rich && poor) { k.res[rich] -= 100; k.res[poor] += 50; }
    // heroes
    const hall = mine.find(b => b.type === "herohall" && b.done);
    if (hall) for (const h of raider ? ["knight", "ranger", "mage"] : ["mage", "knight", "ranger"]) if (K.recruit(S, f, h)) break;
    // powers
    if (K.hasGod(S, f, "sun") && (home.hp < home.maxhp * 0.6 || (army.length && army.reduce((n, u) => n + u.hp / u.maxhp, 0) / army.length < 0.5))) K.usePower(S, f, "sun");
    if (K.hasGod(S, f, "storm") && K.enemyClusterNear(S, f, 6)) K.usePower(S, f, "storm");
    if (K.hasGod(S, f, "harvest") && k.res.food < 120) K.usePower(S, f, "harvest");

    // ---- army ----
    const target = Math.floor((t / 60) * 1.1 * D.army * (raider ? 1.4 : 1) + S.waveN * 0.8), cap = Math.floor(k.pop * (raider ? 0.5 : 0.4));
    const queued = mine.reduce((n, b) => n + (b.q ? b.q.length : 0), 0), bars = mine.filter(b => b.type === "barracks" && b.done);
    if (bars.length && army.length + queued < Math.min(target, cap) && vill.length > 4 && !(ai.saving === "farm" || ai.saving === "house")) {
      const camp = bars.some(b => b.lvl);
      const mix = camp ? (raider ? [["soldier", .2], ["rider", .25], ["spear", .15], ["archer", .15], ["knight", .1], ["healer", .05], ["catapult", .1]] : [["archer", .25], ["mage", .2], ["spear", .15], ["soldier", .1], ["healer", .1], ["knight", .1], ["catapult", .1]])
        : raider ? [["soldier", .4], ["spear", .2], ["archer", .25], ["knight", .15]] : [["archer", .4], ["soldier", .25], ["spear", .15], ["healer", .1], ["knight", .1]];
      let r = rnd(), kind = mix[0][0]; for (const [kk, p] of mix) { if (r < p) { kind = kk; break; } r -= p; }
      if (!K.afford(k, U[kind].cost)) kind = ["soldier", "spear", "archer", "knight"].find(x => K.afford(k, U[x].cost));
      const b = bars.filter(b => !b.up).sort((a, c) => (c.lvl || 0) - (a.lvl || 0) || a.q.length - c.q.length)[0]; if (kind && b && b.q.length < 2) K.queue(S, b, kind);
    }
    // the War Camp upgrade once the kingdom is doing well, and the war horn when the army is in a big fight
    if (bars.length && !bars.some(b => b.lvl || b.up) && k.pop >= 18 && t > 240 && K.afford(k, { wood: K.CAMP.cost.wood + 30, stone: K.CAMP.cost.stone + 10, gold: K.CAMP.cost.gold + 10 })) K.upgradeCamp(S, bars[0]);
    { const tw = mine.filter(b => b.type === "tower" && b.done && (b.lvl || 1) < K.TOWER.max); if (tw.length && k.res.gold >= 80 && Math.random() < 0.1) K.upgradeTower(S, tw[0]); }
    if (k.res.gold >= 200 && army.length >= 6 && Math.random() < 0.05) K.upgradeEq(S, f, Math.random() < 0.5 ? "w" : "a");
    if (!(k.hornCd > 0) && army.filter(u => u.tgt && K.get(S, u.tgt) && !K.get(S, u.tgt).type).length >= Math.max(4, army.length * 0.4)) K.warHorn(S, f);
    {
    }
    k.rally = { x: hc.x, y: hc.y + 2 };
    // ---- attacking ----
    ai.atkCd -= 1;
    if (ai.attacking) {
      const tgt = K.get(S, ai.attacking.tid), left = army.filter(u => u.order && u.order.type === "attack");
      if (!tgt || tgt.dead || !left.length || strength(left) < ai.attacking.str * 0.35 || (ai.attacking.f < 3 && K.peace && K.peace(S, f, ai.attacking.f))) {
        army.forEach(u => { u.order = { type: "defend" }; u.stance = ""; }); if (tgt && !tgt.dead && ai.attacking.f === 0 && left.length) K.msg(S, k.short + "'s army is retreating!", "good");
        ai.attacking = null; ai.atkCd = raider ? 60 : 100;
      }
      return;
    }
    if (ai.atkCd > 0 || army.length < 6 || (S.waveT < 30 && S.waveN > 1)) return;   // stay home when monsters are about to come
    const mineStr = strength(army.filter(u => !u.hero || true));
    if (t >= D.attackAt * (raider ? 0.7 : 1.15)) {
      let best = null, bestR = 0;
      for (const e of S.k) { if (e.f === f || !e.alive) continue; const ec = K.get(S, e.castle); if (!ec) continue; const c = K.cen(ec);
        const def = strength(S.units.filter(u => u.f === e.f && u.kind !== "villager" && u.hp > 0 && Math.hypot(u.x - c.x, u.y - c.y) < 16)) + S.bld.filter(b => b.f === e.f && (b.type === "tower" || b.type === "outpost") && Math.hypot(b.x - c.x, b.y - c.y) < 14).length * 140 + 450;
        let ratio = mineStr / def * (raider && Math.hypot(c.x - hc.x, c.y - hc.y) < 60 ? 1.15 : 1) * (ai.grudge === e.f ? 1.4 : 1) * (S.routes && S.routes[f < e.f ? f + "-" + e.f : e.f + "-" + f] ? 0.75 : 1);
        if (K.peace && K.peace(S, f, e.f) && !(raider && ratio > 2.6 && !(S.truceT > S.time) && K.betray(S, f, e.f))) continue;
        if (ratio > bestR) { bestR = ratio; best = { e, ec }; } }
      const need = S.diff === "hard" ? 1.15 : S.diff === "easy" ? 1.6 : 1.3;
      if (best && bestR > need) {
        const go = raider ? army : army.filter((u, i) => i % 4 !== 0); // the builder keeps a quarter at home
        go.forEach(u => { u.order = { type: "attack", tid: best.ec.id }; u.stance = "agg"; });   /* stage 5: attackers charge */ ai.attacking = { tid: best.ec.id, f: best.e.f, str: strength(go) };
        if (best.e.f === 0) { K.msg(S, k.name + " is marching on your kingdom with " + go.length + " soldiers!", "bad"); K.sfx && K.sfx("horn"); }
        else K.msg(S, k.short + " is attacking " + best.e.short + "!");
        return;
      }
    }
    // clear a monster lair for gold when strong and no wave is near
    if (mineStr > 1600 && S.waveT > 40) { const L = K.nearestBld(S, hc, b => b.type === "lair", 45);
      if (L) { const go = army.filter((u, i) => i % 3 !== 0); go.forEach(u => { u.order = { type: "attack", tid: L.id }; }); ai.attacking = { tid: L.id, f: 3, str: strength(go) }; } }
  };
})();
