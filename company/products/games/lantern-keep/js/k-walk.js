/* Lantern Keep — walk as the king (Living Kingdom stage 6, 2026-12-29 Barbara: "yes do walk as the king next").
   Every player has a King on the map: a special hero who can't be recruited and comes back at the castle if he falls.
   Press K (or the crown button) to walk him yourself: WASD / arrows, or tap where to go. E (or the action button) talks to
   villagers (they tell you how the kingdom feels and sometimes ask for help), goes inside buildings (help with the harvest,
   inspire the troops, pray, hold a festival…), visits other kings (gifts, feasts, duels) and explores adventure sites yourself. */
"use strict";
(function () {
  const { W, H, B, TILE } = K, rnd = Math.random;
  const WK = K.walk = {};
  const DAY = 240, SEASON = 360;
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  // ---------------- the king: a special hero ----------------
  K.HERO.king = { name: "The King", img: "", hidden: 1, gold: 0, hp: 800, dmg: 22, range: 0.95, rate: 1.1, speed: 2.6,
    power: "Royal Rally", pdesc: "Every soldier close by is healed by a third and hits 25% harder for 10 seconds.", cd: 25, aura: "Soldiers near the king fight 15% harder." };
  K.SKILLS.king = { paths: ["Sword", "Crown", "Explorer"], list: [
    { id: "r1", p: 0, name: "Royal Blade", desc: "+15% damage", eff: { dmg: 0.15 } }, { id: "r2", p: 0, name: "Old Armour", desc: "+25% health", eff: { hp: 0.25 } }, { id: "r3", p: 0, name: "Champion King", desc: "+30% damage, better at fights on adventures and duels", eff: { dmg: 0.3, fight: 15 } },
    { id: "r4", p: 1, name: "Kind Words", desc: "Talking to people makes them like you twice as much", eff: { talk: 1 } }, { id: "r5", p: 1, name: "Rally Cry", desc: "Royal Rally is ready 25% sooner", eff: { cd: 0.25 } }, { id: "r6", p: 1, name: "Beloved", desc: "Every adventure makes your people like you more", eff: { fame: 1 } },
    { id: "r7", p: 2, name: "Light Feet", desc: "Walks 20% faster", eff: { speed: 0.2 } }, { id: "r8", p: 2, name: "Map Reader", desc: "Better at sneaking and tricks on adventures", eff: { sneak: 15 } }, { id: "r9", p: 2, name: "Riddle Master", desc: "Removes a wrong answer from riddles", eff: { wisdom: 1 } } ] };
  const kingOf = (S, f) => S.units.find(u => u.f === f && u.hero === "king" && u.hp > 0);
  WK.kingOf = kingOf;
  const H2 = () => K.story.h;
  const eff = (S, f) => K.heroEff ? K.heroEff(S, f, "king") : {};

  WK.rally = function (S, u) {
    const near = S.units.filter(v => v.f === u.f && v.hp > 0 && v.kind !== "villager" && v !== u && Math.hypot(v.x - u.x, v.y - u.y) < 4.5);
    if (!near.length) return "No soldiers close to the king";
    near.forEach(v => { v.hp = Math.min(v.maxhp, v.hp + v.maxhp / 3); v.rallyT = S.time + 10; S.fx.push({ kind: "heal", x: v.x, y: v.y, t: 0, life: 0.7 }); });
    S.fx.push({ kind: "ring", x: u.x, y: u.y, t: 0, life: 0.6, r: 4.5 }); S.fx.push({ kind: "shout", x: u.x, y: u.y, t: 0, life: 1.6, text: "For the kingdom!" });
    u.pcd = K.HERO.king.cd; if (u.f === 0 && !S.guest) K.sfx && K.sfx("power"); return "";
  };
  // walking with the keys (the host moves him; a friend's keys arrive as orders)
  WK.move = function (S, u, dt) {
    const w = u.walk; if (!w || !(w.dx || w.dy) || S.time - w.t > 1.2) { u.walking = 0; return false; }
    const L = Math.hypot(w.dx, w.dy), i0 = K.idx(Math.floor(u.x), Math.floor(u.y));
    let sp = u.speed * 1.1 * dt * (S.trail && K.life ? K.life.speed(S, i0) : 1); if (S.map.t[i0] === K.T.FOREST) sp *= 0.75;
    const here = S.occ[i0];
    const free = (x, y) => { const fx = Math.floor(x), fy = Math.floor(y); if (!K.inMap(fx, fy) || fx < 1 || fy < 1 || fx > W - 2 || fy > H - 2) return false; const i = K.idx(fx, fy); if (K.BLOCKED(S.map.t[i])) return false;
      const o = S.occ[i]; if (!o || o === here) return true; const b = K.get(S, o); return !b || (b.type === "wall" && b.f === u.f); };
    const nx = u.x + w.dx / L * sp, ny = u.y + w.dy / L * sp;
    if (free(nx, u.y)) u.x = nx; if (free(u.x, ny)) u.y = ny;
    if (w.dx) u.face = w.dx < 0 ? -1 : 1;
    u.tgt = 0; u.goal = null; u.path = null; u.order = { type: "hold", x: u.x, y: u.y }; u.think = 0.3; u.px = u.x; u.py = u.y; u.walking = 1;
    return true;
  };

  // ---------------- villagers: names and what they say ----------------
  const FIRST = ["Mira", "Tam", "Odo", "Bess", "Wil", "Nell", "Rory", "Ada", "Finn", "Greta", "Hob", "Ivy", "Jory", "Kit", "Lotte", "Ned", "Pip", "Rosa", "Sam", "Tilly", "Wren", "Bram", "Cora", "Dell"];
  const LAST = ["Thatch", "Furrow", "Millward", "Brook", "Oakes", "Pebble", "Barley", "Hollow", "Fenn", "Cobble", "Ashby", "Reed", "Marsh", "Hayward", "Stone", "Applegate"];
  WK.vname = id => FIRST[id % FIRST.length] + " " + LAST[(id * 7 + 3) % LAST.length];
  WK.line = function (S, u) {
    const k = S.k[0], s = k.st || {}, m = s.mood || {}, season = K.life ? K.life.season(S) : 0, night = K.life && K.life.isNight && K.life.isNight(S);
    const job = u.job && K.get(S, u.job), ty = job && job.type, pool = [];
    const add = (w, ...l) => l.forEach(x => pool.push([w, x]));
    if (k.fest > S.time) add(6, "What a party! Long live the king!", "I haven't danced like this in years!", "Best festival ever, Your Majesty!");
    if (k.res.food < 60) add(5, "My belly rumbles, Your Majesty. Are more farms coming?", "There's hardly any bread left…");
    if (k.pop >= k.cap) add(2, "My cousin wants to move here, but there's no room. Could you build a house?");
    if (m.folk !== undefined && m.folk < 35) add(4, s.tax === 2 ? "The taxes are too high, Your Majesty. We can barely pay." : "People are grumbling in the streets…", "Some say the nobles get everything and we get nothing.");
    if (m.folk >= 70) add(2, "We're proud to live in your kingdom!", "Everyone says you're a good ruler.");
    if (S.waveT < 25) add(4, "The monsters are coming soon! Are the soldiers ready?", "I've hidden my chickens under the bed.");
    if (S.crisis) add(4, "Did you hear the news? Everyone is worried about the " + (S.crisis.id === "dragon" ? "dragon" : S.crisis.id === "winter" ? "great winter" : "troubles") + ".");
    if (night) add(3, "Shouldn't you be in bed, Your Majesty?", "Look at all the stars tonight.");
    add(2, ["Spring at last! Everything is growing.", "Hot day! Good for the wheat.", "What a harvest this year!", "Brr! Good thing we stored grain for winter."][season] || "Nice weather today.");
    if (ty === "farm") add(3, "The wheat is coming up nicely.", "My cow likes you, Your Majesty.");
    if (ty === "lumber") add(3, "These oaks are tough, but so am I!", "Mind the falling branches!");
    if (ty === "quarry") add(3, "My back aches from all this stone.", "Good stone here. Strong walls!");
    if (ty === "goldmine") add(3, "I saw something glitter today!", "Deeper and deeper we dig…");
    if (!u.job) add(2, "I'm looking for work. Any jobs going?");
    add(1, "You're the king? In person? Wow!", "My grandma says the lanterns keep the monsters away.", "Can I touch the crown? Just once?", "Good day, Your Majesty!", "My little one wants to be a knight one day.");
    let r = rnd() * pool.reduce((n, p) => n + p[0], 0); for (const [w, l] of pool) { r -= w; if (r <= 0) return l; } return pool[0][1];
  };

  // ---------------- inside buildings ----------------
  // [key, button, what it does, cost]
  WK.ACTS = {
    castle: [["court", "Hold court", "Hear the visitors in the throne room."], ["fest", "Hold a festival", "A big party for 1 minute: everyone likes you more, people arrive faster, music and fireworks. Once a season.", { food: 150, gold: 100 }]],
    house: [["meal", "Share a meal with the family", "The common folk like you more.", { food: 10 }]],
    hamlet: [["elder", "Visit the village elder", "The elder gives you food from the village. The common folk like you more."]],
    farm: [["harvest", "Help with the harvest", "Bring in food with your own hands."]],
    lumber: [["chop", "Chop wood with them", "Bring in wood with your own hands."]],
    quarry: [["rocks", "Break rocks", "Bring in stone with your own hands."]],
    goldmine: [["dig", "Dig for gold", "Some gold — and maybe a gem."]],
    barracks: [["inspire", "Inspire the troops", "Your whole army hits 15% harder for a minute."], ["spar", "Train with the soldiers", "The king gains experience."]],
    tower: [["repair", "Check the defences", "Every wall, tower and outpost is repaired by a fifth."]],
    outpost: [["repair", "Check the defences", "Every wall, tower and outpost is repaired by a fifth."]],
    altar: [["pray", "Pray", "Your god powers are ready sooner and the temple likes you more."]],
    herohall: [["spar2", "Spar with your heroes", "The king and every hero gain experience."]],
    market: [["haggle", "Haggle with the merchants", "A good deal: some gold, and the merchants like you more."]],
  };
  function doAct(S, f, b, key) {
    const k = S.k[f], h = H2(), act = (WK.ACTS[b.type] || []).find(a => a[0] === key); if (!act) return "";
    const kcd = k.kcd || (k.kcd = {}), ck = b.type + ":" + key, king = kingOf(S, f);
    if (key === "court") return "";
    if (key === "fest") { const sn = Math.floor(S.time / SEASON); if (k.festS === sn) return "You already held a festival this season."; if (!K.afford(k, act[3])) return "A festival needs 150 food and 100 gold.";
      K.pay(k, act[3]); k.festS = sn; k.fest = S.time + 60; k.festN = 0; h.mood(S, f, { folk: 6, nobles: 3, merchants: 4, temple: 3 }); h.chron(S, f, S.k[f].name + " held a great festival.", "star");
      K.msg(S, "The festival begins! Stay near the castle to join the fun.", "good", f); return ""; }
    if (kcd[ck] > S.time) return "You did that today already. Again in " + Math.ceil((kcd[ck] - S.time)) + " s.";
    if (act[3] && !K.afford(k, act[3])) return "Not enough food.";
    if (act[3]) K.pay(k, act[3]);
    kcd[ck] = S.time + DAY;
    const sm = K.life ? K.life.resMul(S, "food") : 1, xp = n => { if (!king) return; king.xp += n; while (king.xp >= king.lvl * 100) { king.xp -= king.lvl * 100; king.lvl++; king.maxhp *= 1.12; king.dmg *= 1.12; king.hp = king.maxhp; K.msg(S, "The King reached level " + king.lvl + "!", "good", f); } };
    let r = "";
    if (key === "meal") { h.mood(S, f, { folk: 3 }); r = "The family is so proud: the king ate supper with them! (common folk +3)"; }
    else if (key === "elder") { h.mood(S, f, { folk: 3 }); k.res.food += 50; r = "The elder gives you 50 food and tells old stories. (common folk +3)"; }
    else if (key === "harvest") { const n = Math.round(40 * sm); k.res.food += n; h.mood(S, f, { folk: 1 }); r = "You help bring in the harvest: +" + n + " food."; }
    else if (key === "chop") { k.res.wood += 40; h.mood(S, f, { folk: 1 }); r = "Timber! +40 wood."; }
    else if (key === "rocks") { k.res.stone += 30; h.mood(S, f, { folk: 1 }); r = "Crack! +30 stone."; }
    else if (key === "dig") { const gem = rnd() < 0.2; k.res.gold += gem ? 125 : 25; r = gem ? "You found a gem! +125 gold." : "+25 gold."; }
    else if (key === "inspire") { k.inspT = S.time + 60; h.mood(S, f, { nobles: 1 }); S.units.filter(u => u.f === f && u.kind !== "villager" && !u.hero && u.hp > 0).filter((u, i) => i % 3 === 0).forEach(u => S.fx.push({ kind: "shout", x: u.x, y: u.y, t: 0, life: 1.4, text: ["Hooray!", "For the king!", "We won't let you down!"][u.id % 3] })); r = "The troops cheer! Your army hits 15% harder for a minute."; }
    else if (key === "spar") { xp(40); r = "A good fight in the yard. The king gains 40 experience."; }
    else if (key === "spar2") { xp(40); S.units.filter(u => u.f === f && u.hero && u.hero !== "king" && u.hp > 0).forEach(u => { u.xp += 40; while (u.xp >= u.lvl * 100) { u.xp -= u.lvl * 100; u.lvl++; u.maxhp *= 1.12; u.dmg *= 1.12; u.hp = u.maxhp; } }); r = "Everyone gains 40 experience."; }
    else if (key === "repair") { S.bld.filter(x => x.f === f && x.done && (x.type === "wall" || x.type === "tower" || x.type === "outpost")).forEach(x => { x.hp = Math.min(x.maxhp, x.hp + x.maxhp * 0.2); }); r = "Walls, towers and outposts repaired."; }
    else if (key === "pray") { for (const g in k.pcd) k.pcd[g] = (k.pcd[g] || 0) / 2; h.mood(S, f, { temple: 3 }); r = "The gods hear you. Powers are ready sooner. (temple +3)"; }
    else if (key === "haggle") { k.res.gold += 60; h.mood(S, f, { merchants: 3 }); r = "A fair deal: +60 gold. (merchants +3)"; }
    K.msg(S, r, "good", f); return "";
  }

  // ---------------- visiting other kings ----------------
  function visit(S, f, t, w) {
    const k = S.k[f], o = S.k[t], h = H2(), king = kingOf(S, f); if (!o || !o.alive || t === f || t > 2) return "";
    const oc = K.get(S, o.castle); if (!king || !oc || Math.hypot(K.cen(oc).x - king.x, K.cen(oc).y - king.y) > 4.5) return "Walk the king up to their castle first.";
    const s = h.st(S, f), kcd = k.kcd || (k.kcd = {}), friend = K.human(S, t), at = K.peace(S, f, t);
    if (w === "gift") { if (k.res.gold < 150) return "A royal gift is 150 gold."; k.res.gold -= 150;
      if (friend) { o.res.gold += 150; K.msg(S, k.short + "'s king came to visit and brought you 150 gold!", "good", t); K.msg(S, "You gave " + o.short + " 150 gold.", "good", f); return ""; }
      o.res.gold += 150; s.rep = h.clamp(s.rep + 4, 0, 100); if (o.ai && o.ai.grudge === f) o.ai.grudge = null;
      if (!at && s.rep >= 15) { h.makePact(S, f, t, 300, "made peace after a royal visit"); K.msg(S, o.name + " accepts your gift and agrees to 5 minutes of peace!", "good", f); }
      else if (at) { S.pact[h.pkey(f, t)] = Math.max(S.pact[h.pkey(f, t)] || 0, S.time) + 180; K.msg(S, o.name + " is pleased. Your peace lasts 3 minutes longer.", "good", f); }
      else K.msg(S, o.name + " takes your gift but doesn't trust you yet. (fame +4)", "", f); return ""; }
    if (w === "feast") { const key = "feast" + t; if (kcd[key] > S.time) return "You feasted with them not long ago. Again in " + Math.ceil(kcd[key] - S.time) + " s.";
      if (!at && !friend) return o.short + " won't feast with someone they are not at peace with.";
      kcd[key] = S.time + 300; k.res.gold += 60; o.res.gold += 60; h.mood(S, f, { nobles: 3, folk: 2 }); if (friend && o.st) h.mood(S, t, { nobles: 3, folk: 2 });
      K.msg(S, "A royal feast with " + o.short + "! Both kingdoms get 60 gold.", "good", f); if (friend) K.msg(S, "A royal feast with " + k.short + "'s king! Both kingdoms get 60 gold.", "good", t); return ""; }
    if (w === "duel") { if (friend) return "Duels are only with the computer kings."; if (kcd.duel > S.time) return "The king needs rest before another duel. " + Math.ceil(kcd.duel - S.time) + " s.";
      kcd.duel = S.time + DAY; const fx = eff(S, f), p = Math.max(0.15, Math.min(0.85, 0.3 + king.lvl * 0.07 + (fx.fight || 0) / 100 + (fx.dmg || 0) * 0.2 + (king.hp / king.maxhp - 1) * 0.3));
      if (rnd() < p) { const g = Math.min(200, Math.floor(o.res.gold)); o.res.gold -= g; k.res.gold += g; s.rep = h.clamp(s.rep + 8, 0, 100); h.mood(S, f, { nobles: 4, folk: 2 }); king.xp += 60;
        h.chron(S, f, "The King of " + k.name + " beat " + o.short + "'s champion in a duel.", "sword"); K.msg(S, "You win the duel against " + o.short + "'s champion! +" + g + " gold, fame +8.", "good", f); }
      else { king.hp = Math.max(1, king.hp - king.maxhp * 0.5); s.rep = h.clamp(s.rep - 3, 0, 100); K.msg(S, o.short + "'s champion wins the duel. The king limps home. (fame −3)", "bad", f); }
      return ""; }
    return "";
  }

  // ---------------- orders ----------------
  WK.cmd = function (S, f, c) {
    const k = S.k[f], king = kingOf(S, f); if (!K.human(S, f)) return "";
    if (c.act === "dir") { if (!king) return ""; const dx = Math.max(-1, Math.min(1, +c.dx || 0)), dy = Math.max(-1, Math.min(1, +c.dy || 0)); king.walk = { dx, dy, t: S.time }; if (!dx && !dy) king.walking = 0; return ""; }
    if (!king) return "The king isn't here right now.";
    if (c.act === "talk") { const v = K.get(S, +c.u); if (!v || v.f !== f || v.kind !== "villager" || Math.hypot(v.x - king.x, v.y - king.y) > 2.5) return "";
      v.face = king.x < v.x ? -1 : 1; v.goal = null; v.listen = S.time + 3; const day = Math.floor(S.time / DAY); if (k.talkD !== day) { k.talkD = day; k.talkN = 0; }
      if (!(v.talkT > S.time)) { v.talkT = S.time + 120; if (k.talkN < 8) { k.talkN++; H2().mood(S, f, { folk: eff(S, f).talk ? 2 : 1 }); } }
      if (!k.wq && rnd() < 0.3) quest(S, f, v); return ""; }
    if (c.act === "do") { const b = K.get(S, +c.b); if (!b || b.dead || b.f !== f || !b.done) return ""; const cc = K.cen(b); if (Math.hypot(cc.x - king.x, cc.y - king.y) > B[b.type].size / 2 + 2.5) return "Walk the king to the door first."; return doAct(S, f, b, String(c.w)); }
    if (c.act === "visit") return visit(S, f, +c.t, String(c.w));
    if (c.act === "explore") { const z = (S.sites || []).find(q => q.id === String(c.site)); if (!z) return ""; if (Math.hypot(z.x - king.x, z.y - king.y) > 3.5) return "Walk the king to " + z.name + " first.";
      return K.adv ? K.adv.cmd(S, f, { a: "adv", h: "king", site: z.id }) : ""; }
    return "";
  };
  // a villager asks for help with a wild monster
  function quest(S, f, v) {
    let best = null, bd = 30; for (const m of S.units) { if (m.f !== 3 || !m.wild || m.hp <= 0) continue; const d = Math.hypot(m.x - v.x, m.y - v.y); if (d < bd) { bd = d; best = m; } }
    if (!best) return; const k = S.k[f], name = WK.vname(v.id), M = K.M[best.kind], dx = best.x - v.x, dy = best.y - v.y, dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : (dy > 0 ? "south" : "north");
    k.wq = { tid: best.id, giver: name, what: M.name, reward: 60 + (M.gold || 5) * 3, t: S.time + 600 };
    K.msg(S, name + ": \"A " + M.name + " keeps scaring us out to the " + dir + ". Could you deal with it?\" (+" + k.wq.reward + " gold — it has a gold star over it)", "goal", f);
  }

  // ---------------- every step (host) ----------------
  WK.step = function (S, dt) {
    S.wkT = (S.wkT || 0) + dt; const slow = S.wkT >= 1; if (slow) S.wkT = 0;
    for (const k of S.k) { if (!k.alive || !K.human(S, k.f)) continue; const f = k.f, king = kingOf(S, f), cas = K.get(S, k.castle); if (!cas) continue; const cc = K.cen(cas);
      // quest: the monster was beaten?
      if (k.wq) { const m = S.units.find(u => u.id === k.wq.tid);
        if (!m || S.time > k.wq.t) { K.msg(S, k.wq.giver + " says the " + k.wq.what + " is gone now. Never mind!", "", f); k.wq = null; }
        else if (m.hp <= 0) { if (m.killedBy === f) { k.res.gold += k.wq.reward; H2().mood(S, f, { folk: 4 }); K.msg(S, k.wq.giver + " is so happy! The " + k.wq.what + " is gone. +" + k.wq.reward + " gold, common folk +4.", "good", f); } else K.msg(S, "Someone else got the " + k.wq.what + ". Never mind!", "", f); k.wq = null; } }
      // festival
      if (k.fest > S.time) { k.growT += dt * 0.5; if (slow && king && Math.hypot(king.x - cc.x, king.y - cc.y) < 7 && (k.festN || 0) < 6 && Math.floor(S.time) % 10 === 0) { k.festN = (k.festN || 0) + 1; H2().mood(S, f, { folk: 1 }); }
        if (slow && rnd() < 0.5) S.fx.push({ kind: "note", x: cc.x + (rnd() - .5) * 6, y: cc.y + 1 + (rnd() - .5) * 4, t: 0, life: 1.6 });
        if (slow && K.life && K.life.dark(S) > 0.3) S.fx.push({ kind: "firework", x: cc.x + (rnd() - .5) * 8, y: cc.y - 3 - rnd() * 3, t: 0, life: 1.3, col: ["#ff6b6b", "#ffd34d", "#7fd3ff", "#b6ff8a", "#ff9ff3"][Math.floor(rnd() * 5)] }); }
      if (!slow) continue;
      // the king comes back
      const fl = (k.fallen || []).find(x => x.hero === "king"), away = (k.st && k.st.exps || []).some(e => e.hero === "king");
      if (fl && fl.t <= 0) { k.fallen = k.fallen.filter(x => x !== fl); const u = K.spawnUnit(S, f, "hero", { x: cc.x, y: cc.y + 2.2 }, "king"); for (let i = 1; i < fl.lvl; i++) { u.maxhp *= 1.12; u.dmg *= 1.12; } u.lvl = fl.lvl; u.xp = fl.xp; u.hp = u.maxhp; u.order = { type: "hold", x: u.x, y: u.y }; K.msg(S, "The King is back on his feet!", "good", f); }
      else if (!king && !fl && !away) { const u = K.spawnUnit(S, f, "hero", { x: cc.x, y: cc.y + 2.2 }, "king"); u.x = cc.x; u.y = cc.y + 2.2; u.order = { type: "hold", x: u.x, y: u.y }; }
    }
  };
  // during a festival, people without a job (and every third worker) dance round the castle
  WK.danceSpot = function (S, u) { const k = S.k[u.f]; if (!(k.fest > S.time) || (u.job && u.id % 3)) return null; const c = K.get(S, k.castle); if (!c) return null; const cc = K.cen(c), a = S.time * 0.6 + u.id * 0.9, r = 3.2 + (u.id % 3) * 0.7; return { x: cc.x + Math.cos(a) * r, y: cc.y + 0.6 + Math.sin(a) * r * 0.7 }; };

  // ---------------- drawing ----------------
  const kingImg = new Image(); kingImg.src = "art/king.png";   // Barbara's king picture
  function crown(c, x, y) { c.fillStyle = "#f5c45c"; c.strokeStyle = "#a06d10"; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 5.5, y); c.lineTo(x - 5.5, y - 5.5); c.lineTo(x - 2.5, y - 2.5); c.lineTo(x, y - 7); c.lineTo(x + 2.5, y - 2.5); c.lineTo(x + 5.5, y - 5.5); c.lineTo(x + 5.5, y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#e0433a"; c.beginPath(); c.arc(x, y - 1.6, 1.3, 0, 7); c.fill(); }
  WK.drawKing = function (c, x, y, col, u, t) {
    const fc = u.face < 0 ? -1 : 1, sw = u.swing ? 1 : 0;
    if (kingImg.complete && kingImg.naturalWidth) { const h = 40, w = h * kingImg.naturalWidth / kingImg.naturalHeight; c.save(); c.translate(x, y + 8); if (fc < 0) c.scale(-1, 1); if (sw) c.rotate(-0.12); c.drawImage(kingImg, -w / 2, -h, w, h); c.restore(); crown(c, x + fc * 1.5, y - 27.5 + Math.sin((t || 0) * 3) * 0.6); return; }
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 6, y - 12); c.lineTo(x + 6, y - 12); c.lineTo(x + 9, y + 7); c.lineTo(x - 9, y + 7); c.closePath(); c.fill();   // cape
    c.fillStyle = "#f6efe2"; c.beginPath(); c.ellipse(x, y - 1, 6.5, 8.5, 0, 0, 7); c.fill();   // robe
    c.fillStyle = "#fff"; c.fillRect(x - 6.5, y + 5, 13, 2.6); c.fillStyle = "#222"; for (let i = -4; i <= 4; i += 4) c.fillRect(x + i - 0.6, y + 5.6, 1.2, 1.2);   // ermine hem
    c.fillStyle = "#e0a800"; c.fillRect(x - 6, y - 1, 12, 2);   // belt
    c.fillStyle = "#f3d2b3"; c.beginPath(); c.arc(x, y - 14, 5.5, 0, 7); c.fill();   // head
    c.fillStyle = "#8a5a33"; c.beginPath(); c.arc(x, y - 11.5, 3.6, 0.1, Math.PI - 0.1); c.fill();   // beard
    c.fillStyle = "#222"; c.fillRect(x - 2.4 + fc, y - 15, 1.3, 1.6); c.fillRect(x + 1.2 + fc, y - 15, 1.3, 1.6);
    c.fillStyle = "#f5c45c"; c.strokeStyle = "#a06d10"; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 5.5, y - 17.5); c.lineTo(x - 5.5, y - 23); c.lineTo(x - 2.5, y - 20); c.lineTo(x, y - 24.5); c.lineTo(x + 2.5, y - 20); c.lineTo(x + 5.5, y - 23); c.lineTo(x + 5.5, y - 17.5); c.closePath(); c.fill(); c.stroke();   // crown
    c.fillStyle = "#e0433a"; c.beginPath(); c.arc(x, y - 19, 1.3, 0, 7); c.fill();
    c.save(); c.translate(x + fc * 7, y - 2); c.rotate(fc * (sw ? -1.1 : 0.35)); c.strokeStyle = "#e6eef5"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -13); c.stroke(); c.strokeStyle = "#a06d10"; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.stroke(); c.restore();   // sword
  };
  // a little card picture of the king for the Court and the hero buttons
  kingImg.onload = () => { K.HERO.king.img = "art/king.png"; };
  try { const cv = document.createElement("canvas"); cv.width = 64; cv.height = 64; const c = cv.getContext("2d"); c.fillStyle = "#f1e2c8"; c.fillRect(0, 0, 64, 64); c.translate(32, 44); c.scale(1.7, 1.7); WK.drawKing(c, 0, 0, K.PLAYER_COL.col, { face: 1 }, 0); K.HERO.king.img = cv.toDataURL(); } catch (e) {}

  const bubbles = []; WK.say = (u, text) => { for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].id === u.id) bubbles.splice(i, 1); bubbles.push({ id: u.id, text, t: 0, life: 4.5 }); };
  WK.drawWorld = function (S, c, t, ui) {
    const k0 = S.k[0];
    // festival: bunting and lanterns round every kingdom that is celebrating
    for (const k of S.k) { if (!(k.fest > S.time)) continue; const cas = K.get(S, k.castle); if (!cas) continue; const cc = K.cen(cas), R = 4.2 * TILE;
      c.strokeStyle = "#8a5a33"; c.lineWidth = 1.2; c.beginPath(); c.ellipse(cc.x * TILE, (cc.y + 0.6) * TILE, R, R * 0.7, 0, 0, 7); c.stroke();
      for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, px = cc.x * TILE + Math.cos(a) * R, py = (cc.y + 0.6) * TILE + Math.sin(a) * R * 0.7; c.fillStyle = ["#e0433a", "#f5c45c", "#5d8fe0", "#7fd36b"][i % 4]; c.beginPath(); c.moveTo(px - 3, py); c.lineTo(px + 3, py); c.lineTo(px, py + 6); c.fill();
        if (i % 7 === 0) { c.fillStyle = "#ffd34d"; c.globalAlpha = 0.6 + Math.sin(t * 3 + i) * 0.3; c.beginPath(); c.arc(px, py - 4, 3.5, 0, 7); c.fill(); c.globalAlpha = 1; } } }
    // the quest monster
    const wq = k0 && k0.wq; if (wq) { const m = S.units.find(u => u.id === wq.tid); if (m && (!K.life || K.life.shown(S, m))) { const x = m.x * TILE, y = m.y * TILE - 30 - Math.abs(Math.sin(t * 3)) * 6; star(c, x, y, 8, "#ffd34d", "#a06d10"); } }
    // speech bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t += 1 / 60; if (b.t > b.life) { bubbles.splice(i, 1); continue; } const u = K.get(S, b.id); if (!u) continue;
      c.font = "600 12px system-ui, sans-serif"; const words = b.text.split(" "), lines = []; let line = ""; for (const w of words) { const tt = line ? line + " " + w : w; if (c.measureText(tt).width > 170 && line) { lines.push(line); line = w; } else line = tt; } lines.push(line);
      const wd = Math.max(...lines.map(l => c.measureText(l).width)) + 14, ht = lines.length * 15 + 8, x = u.x * TILE, y = u.y * TILE - 26;
      c.globalAlpha = Math.min(1, (b.life - b.t) * 2); c.fillStyle = "#fffaf2"; c.strokeStyle = "#22325e"; c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(x - wd / 2, y - ht - 6, wd, ht, 8) : c.rect(x - wd / 2, y - ht - 6, wd, ht); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 5, y - 6.5); c.lineTo(x, y); c.lineTo(x + 5, y - 6.5); c.fill(); c.fillStyle = "#22325e"; c.textAlign = "center"; lines.forEach((l, j) => c.fillText(l, x, y - ht + 9 + j * 15)); c.globalAlpha = 1; }
    // what the king can do right here
    if (ui && ui.walk && ui.near) { const n = ui.near, p = n.at; c.strokeStyle = "#ffd34d"; c.lineWidth = 2.5; c.setLineDash([4, 4]); c.beginPath(); c.arc(p.x * TILE, p.y * TILE, n.r * TILE, 0, 7); c.stroke(); c.setLineDash([]); }
  };
  function star(c, x, y, r, fill, line) { c.fillStyle = fill; c.strokeStyle = line; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); }
  WK.drawFx = function (c, e, x, y, p) {
    if (e.kind === "note") { c.fillStyle = "#22325e"; c.beginPath(); c.ellipse(x, y - p * 26, 3.4, 2.6, -0.4, 0, 7); c.fill(); c.fillRect(x + 2.6, y - p * 26 - 11, 1.4, 11); c.fillRect(x + 2.6, y - p * 26 - 11, 5, 1.6); return true; }
    if (e.kind === "firework") { const r = 6 + p * 40; c.fillStyle = e.col || "#ffd34d"; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 18, 2.4 * (1 - p) + 0.8, 0, 7); c.fill(); } return true; }
    return false;
  };

  // ---------------- what is near the king (on this screen) ----------------
  WK.near = function (S, all) {   /* the closest thing; with all: [closest person, closest place] (either can be missing) */
    const kg = kingOf(S, 0); if (!kg) return null; let best = null, bd = 9, bp = null, bpd = 9, bq = null, bqd = 9;
    const take = (d, o) => { if (d < bd) { bd = d; best = o; } if (o.kind === "talk") { if (d < bpd) { bpd = d; bp = o; } } else if (d < bqd) { bqd = d; bq = o; } };
    for (const v of S.units) if (v.f === 0 && v.kind === "villager" && v.hp > 0) { const d = Math.hypot(v.x - kg.x, v.y - kg.y); if (d < 1.6) take(d, { kind: "talk", u: v, at: v, r: 0.7, label: "Talk to " + WK.vname(v.id) }); }
    for (const b of S.bld) { if (b.dead || b.type === "wall" || b.type === "lair") continue; const cc = K.cen(b), s = B[b.type].size, d = Math.hypot(cc.x - kg.x, cc.y - kg.y) - s / 2;
      if (b.f === 0 && b.done && WK.ACTS[b.type] && d < 1.1) take(d + 0.2, { kind: "enter", b, at: cc, r: s / 2 + 0.4, label: "Go into the " + (b.type === "castle" ? "throne room" : B[b.type].name.toLowerCase()) });
      else if (b.type === "castle" && b.f !== 0 && b.f < 3 && S.k[b.f].alive && d < 1.8) take(d, { kind: "visit", b, t: b.f, at: cc, r: s / 2 + 0.4, label: "Visit " + S.k[b.f].name }); }
    for (const z of S.sites || []) { const d = Math.hypot(z.x - kg.x, z.y - kg.y); if (d < 2.2) take(d, { kind: "explore", z, at: z, r: 1.2, label: "Explore " + z.name }); }
    if (all) return best ? (best === bp ? [bp, bq] : [bq, bp]) : [null, null];
    return best;
  };

  // ---------------- the screens ----------------
  function room(type, S) {
    const night = K.life && K.life.dark(S) > 0.5, sky = night ? "#22325e" : "#9fd3f2", god = type === "altar" ? (S.bld.find(b => b.f === 0 && b.type === "altar" && b.god) || {}).god : null;
    const wall = { castle: "#c9b8a6", house: "#e8c79f", hamlet: "#d9b98f", farm: "#c79a64", lumber: "#b88a5a", quarry: "#a7a19a", goldmine: "#5c4a3d", barracks: "#b9a58e", tower: "#a9a39b", outpost: "#a9a39b", altar: "#d8d0e8", herohall: "#c9a77d", market: "#efd3a3" }[type] || "#d6c2a8";
    const floor = type === "goldmine" || type === "quarry" ? "#6d6157" : type === "farm" ? "#d8b56a" : "#a8754a";
    let s = '<svg viewBox="0 0 360 170" class="room"><rect width="360" height="120" fill="' + wall + '"/><rect y="120" width="360" height="50" fill="' + floor + '"/>' + [0, 1, 2, 3, 4, 5].map(i => '<path d="M' + i * 70 + ' 120l-20 50" stroke="#0002"/>').join("")
      + (type !== "goldmine" ? '<rect x="40" y="26" width="46" height="40" rx="22" fill="' + sky + '" stroke="#6b4a2f" stroke-width="4"/>' + (night ? '<circle cx="72" cy="40" r="5" fill="#fff8d0"/>' : '<circle cx="54" cy="40" r="6" fill="#ffe27a"/>') : "");
    const P = { // the things in each room
      castle: '<rect x="150" y="120" width="60" height="50" fill="#c0392b"/><path d="M160 118V62l20-14 20 14v56z" fill="#f5c45c" stroke="#a06d10" stroke-width="3"/><rect x="167" y="80" width="26" height="38" fill="#c0392b"/><rect x="110" y="20" width="22" height="70" fill="#5d8fe0"/><rect x="228" y="20" width="22" height="70" fill="#5d8fe0"/><path d="M110 90l11 10 11-10M228 90l11 10 11-10" fill="#5d8fe0"/>',
      house: '<rect x="250" y="50" width="70" height="70" fill="#8a5a33"/><rect x="262" y="78" width="46" height="42" fill="#3a2a1f"/><path d="M274 112c4-12 18-12 22 0" fill="#ff8a3d"/><rect x="120" y="100" width="100" height="10" fill="#8a5a33"/><rect x="128" y="110" width="8" height="30" fill="#6b4626"/><rect x="204" y="110" width="8" height="30" fill="#6b4626"/><ellipse cx="150" cy="98" rx="12" ry="4" fill="#fff"/><ellipse cx="190" cy="98" rx="12" ry="4" fill="#fff"/><circle cx="170" cy="94" r="7" fill="#c98a3d"/>',
      hamlet: '<rect x="120" y="100" width="100" height="10" fill="#8a5a33"/><circle cx="160" cy="94" r="8" fill="#e8c84a"/><circle cx="182" cy="95" r="6" fill="#e0433a"/><rect x="260" y="70" width="40" height="50" fill="#a4703f"/><path d="M255 72l25-22 25 22z" fill="#c0392b"/>',
      farm: [0, 1, 2].map(i => '<rect x="' + (200 + i * 44) + '" y="' + (96 - (i % 2) * 14) + '" width="40" height="28" rx="6" fill="#e8c84a" stroke="#b8942c" stroke-width="2"/>').join("") + '<path d="M120 120c0-20 30-20 30 0z" fill="#c98a3d"/><path d="M128 102h14" stroke="#8a5a33" stroke-width="3"/>',
      lumber: [0, 1, 2].map(i => '<rect x="200" y="' + (92 + i * 10) + '" width="110" height="10" rx="5" fill="#a4703f" stroke="#6b4626"/><circle cx="310" cy="' + (97 + i * 10) + '" r="5" fill="#e0b27a"/>').join("") + '<path d="M130 120l20-50" stroke="#6b4626" stroke-width="5"/><path d="M145 66l14 4-4 12z" fill="#cfd6dc"/>',
      quarry: '<rect x="200" y="86" width="40" height="34" fill="#9aa3ad" stroke="#5d6670" stroke-width="2"/><rect x="244" y="96" width="34" height="24" fill="#b8c0c8" stroke="#5d6670" stroke-width="2"/><rect x="222" y="62" width="34" height="24" fill="#c3cbd3" stroke="#5d6670" stroke-width="2"/><path d="M120 120l26-46" stroke="#6b4626" stroke-width="5"/><path d="M132 70c8-8 22-6 28 4" stroke="#7f8a94" stroke-width="5" fill="none"/>',
      goldmine: '<path d="M0 0h360v120H0z" fill="#3a2e26"/><path d="M60 120V60c0-30 50-30 50 0v60" fill="#1d1712"/><path d="M60 60h50M66 40l40 0" stroke="#8a5a33" stroke-width="6"/>' + [[180, 50], [230, 80], [290, 40], [320, 95], [150, 90]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="#f5c45c"/>').join("") + '<rect x="220" y="112" width="70" height="26" rx="4" fill="#6b4626"/><circle cx="235" cy="140" r="7" fill="#333"/><circle cx="275" cy="140" r="7" fill="#333"/><circle cx="245" cy="110" r="8" fill="#f5c45c"/><circle cx="262" cy="108" r="7" fill="#f5c45c"/>',
      barracks: '<rect x="230" y="40" width="80" height="8" fill="#6b4626"/>' + [0, 1, 2, 3].map(i => '<path d="M' + (242 + i * 18) + ' 48v62" stroke="#c3cbd3" stroke-width="4"/>').join("") + '<path d="M130 120v-46" stroke="#8a5a33" stroke-width="6"/><circle cx="130" cy="66" r="12" fill="#e8c79f" stroke="#8a5a33" stroke-width="3"/><path d="M112 86h36" stroke="#8a5a33" stroke-width="6"/>',
      tower: '<path d="M200 120l30-30h30l30-30h30" stroke="#6d6157" stroke-width="12" fill="none"/><rect x="140" y="30" width="10" height="40" fill="#22325e"/><rect x="170" y="30" width="10" height="40" fill="#22325e"/>',
      outpost: '<path d="M200 120l30-30h30l30-30h30" stroke="#6d6157" stroke-width="12" fill="none"/><rect x="140" y="30" width="10" height="40" fill="#22325e"/>',
      altar: '<rect x="150" y="80" width="60" height="40" fill="#e8e2f2" stroke="#8f86a8" stroke-width="3"/><circle cx="180" cy="64" r="16" fill="' + (god ? K.GOD[god].col : "#f5c45c") + '"/><circle cx="180" cy="64" r="24" fill="' + (god ? K.GOD[god].col : "#f5c45c") + '" opacity=".25"/>' + [120, 240].map(x => '<rect x="' + x + '" y="90" width="8" height="30" fill="#fff"/><path d="M' + (x + 4) + ' 80c-4 5 4 7 0 10" fill="#ffb347"/>').join(""),
      herohall: [0, 1, 2].map(i => '<path d="M' + (140 + i * 50) + ' 30h30v24c0 14-15 20-15 20s-15-6-15-20z" fill="' + ["#e0433a", "#5d8fe0", "#4f8f4a"][i] + '" stroke="#f5c45c" stroke-width="3"/>').join("") + '<rect x="250" y="96" width="50" height="24" fill="#8a5a33"/><path d="M256 96l38-30" stroke="#c3cbd3" stroke-width="4"/>',
      market: [0, 1].map(i => '<rect x="' + (130 + i * 110) + '" y="90" width="90" height="30" fill="#8a5a33"/><path d="M' + (126 + i * 110) + ' 90l8-30h82l8 30z" fill="' + (i ? "#5d8fe0" : "#e0433a") + '"/>' + [0, 1, 2, 3].map(j => '<circle cx="' + (145 + i * 110 + j * 20) + '" cy="84" r="7" fill="' + ["#e0433a", "#f5c45c", "#7fd36b", "#ff8a3d"][j] + '"/>').join("")).join(""),
    }[type] || "";
    const person = (x, col, crown) => '<g transform="translate(' + x + ' 150)"><ellipse cx="0" cy="8" rx="12" ry="3" fill="#0003"/><path d="M-11 6c0-18 22-18 22 0z" fill="' + col + '"/><circle cx="0" cy="-16" r="10" fill="#f3d2b3"/><circle cx="-3" cy="-17" r="1.5" fill="#222"/><circle cx="3" cy="-17" r="1.5" fill="#222"/>' + (crown ? '<path d="M-9 -24v-9l4.5 4 4.5-6 4.5 6 4.5-4v9z" fill="#f5c45c" stroke="#a06d10"/><path d="M-12 -6h24l2 12h-28z" fill="' + K.PLAYER_COL.col + '" opacity=".0"/>' : '<path d="M-10 -20c2-8 18-8 20 0" fill="#8a5a33"/>') + '</g>';
    return s + P + person(70, K.PLAYER_COL.col, 1) + person(300, "#ef8a5a") + (type === "castle" || type === "market" || type === "barracks" ? person(250, "#7fd36b") : "") + '</svg>';
  }
  const ui = () => K.ui.ui, S_ = () => K.ui.state();
  function cdText(S, key) { const k = S.k[0], t = (k.kcd || {})[key]; return t > S.time ? "again in " + Math.ceil(t - S.time) + " s" : ""; }
  function inside(b) {
    const S = S_(), acts = WK.ACTS[b.type] || [], k = S.k[0], name = b.type === "castle" ? "The throne room" : B[b.type].name;
    const rows = acts.map(([key, label, desc, cost]) => { const cd = key === "fest" ? (k.festS === Math.floor(S.time / SEASON) ? "once a season — held already" : "") : key === "court" ? "" : cdText(S, b.type + ":" + key);
      return '<div class="iact"><button data-w="' + key + '" ' + (cd ? "disabled" : "") + '><b>' + esc(label) + '</b>' + (cost ? '<span class="cost">' + Object.entries(cost).map(([r, n]) => n + " " + r).join(", ") + '</span>' : "") + '</button><span>' + esc(desc) + (cd ? ' <em>(' + cd + ')</em>' : "") + '</span></div>'; }).join("");
    K.ui.modal('<h2>' + esc(name) + '</h2>' + room(b.type, S) + '<div class="iacts">' + rows + '</div>', [["Go back outside", K.ui.close]]);
    document.querySelectorAll("#modal [data-w]").forEach(bt => bt.onclick = () => { const w = bt.dataset.w; K.sfx && K.sfx("click");
      if (w === "court") { K.ui.close(); K.story.court("visitors"); return; }
      const r = K.ui.run({ a: "king", act: "do", b: b.id, w }); K.ui.close(); if (r) K.ui.toast(r, "bad"); });
  }
  function visitScreen(t) {
    const S = S_(), o = S.k[t], friend = o.human, at = K.peace(S, 0, t);
    const opts = [["gift", "Bring a royal gift", friend ? "150 gold for your friend's kingdom." : at ? "150 gold: the peace lasts 3 minutes longer." : "150 gold: if your fame is 15 or more they agree to 5 minutes of peace."],
      ["feast", "Hold a royal feast", friend || at ? "Both kingdoms get 60 gold and your nobles are pleased. Every 5 minutes." : "Only with kings you are at peace with."]];
    if (!friend) opts.push(["duel", "Challenge their champion to a duel", "Win: up to 200 of their gold and fame. Lose: the king is badly hurt. Stronger kings win more often."]);
    K.ui.modal('<h2>A visit to ' + esc(o.name) + '</h2><div class="visit"><i class="dot" style="background:' + o.col + '"></i><p>' + (friend ? esc(o.short) + " welcomes you to their castle." : at ? "The guards bow. You are at peace with this kingdom." : "The guards watch you closely. You are not at peace with this kingdom.") + '</p></div><div class="iacts">'
      + opts.map(([w, l, d]) => '<div class="iact"><button data-v="' + w + '"><b>' + esc(l) + '</b></button><span>' + esc(d) + '</span></div>').join("") + '</div>', [["Leave", K.ui.close]]);
    document.querySelectorAll("#modal [data-v]").forEach(bt => bt.onclick = () => { K.sfx && K.sfx("click"); const r = K.ui.run({ a: "king", act: "visit", t, w: bt.dataset.v }); K.ui.close(); if (r) K.ui.toast(r, "bad"); });
  }
  function exploreScreen(z) {
    const S = S_(), kg = kingOf(S, 0);
    K.ui.modal('<h2>' + esc(z.name) + '</h2><p>' + "Danger: " + "●".repeat(z.diff) + " · " + (z.diff + 2) + ' rooms · ' + (z.cleared ? "someone already took the great treasure" : "guarded treasure: the " + esc(K.ARTS[z.art].name)) + '</p><p class="sub">The king goes in himself. While he is inside, he isn\'t on the map. Each room asks you to choose in the Court, like a hero\'s adventure. If it goes badly he comes home hurt.' + (kg ? " The king is level " + kg.lvl + "." : "") + '</p>',
      [["Not now", K.ui.close], ["Go in!", () => { K.ui.close(); const r = K.ui.run({ a: "king", act: "explore", site: z.id }); if (r) K.ui.toast(r, "bad"); else { WK.toggle(false); K.ui.toast("The king steps into " + z.name + "…", "goal"); } }]]);
  }
  WK.act = function (second) {
    const S = S_(), n = second ? ui().near2 : ui().near; if (!S || !n) return;
    if (n.kind === "talk") { const line = WK.line(S, n.u); WK.say(n.u, line); K.ui.run({ a: "king", act: "talk", u: n.u.id }); K.sfx && K.sfx("click"); }
    else if (n.kind === "enter") inside(n.b);
    else if (n.kind === "visit") visitScreen(n.t);
    else if (n.kind === "explore") exploreScreen(n.z);
  };
  WK.toggle = function (on) {
    const u = ui(), S = S_(); if (!S) return; on = on === undefined ? !u.walk : on;
    if (on) { const kg = kingOf(S, 0); if (!kg) { const k = S.k[0]; const fl = (k.fallen || []).find(x => x.hero === "king"); K.ui.toast(fl ? "The king is resting. Back in " + Math.ceil(fl.t) + " s." : (k.st && k.st.exps || []).some(e => e.hero === "king") ? "The king is on an adventure." : "The king will arrive at the castle in a moment.", "bad"); return; }
      u.walk = true; u.sel = 0; u.group = []; u.place = null; u.ghost = null; u.mode = null; u.boxMode = false; if (!u.walkTip) { u.walkTip = 1; K.ui.toast("Walk with W A S D or the arrows (or tap where to go). Press E next to people, buildings and other castles.", "goal"); } }
    else { u.walk = false; u.near = u.near2 = null; u.pend = null; WK.dir(0, 0, true); }
    K.ui.hint(); K.ui.panel(true); K.ui.hud();
  };
  let lastDir = "0,0", lastSent = 0;
  WK.dir = function (dx, dy, force) { const key = dx + "," + dy, now = Date.now(); if (!force && key === lastDir && (key === "0,0" || now - lastSent < 350)) return; lastDir = key; lastSent = now; K.ui.run({ a: "king", act: "dir", dx, dy }); };
  // every frame on this screen: keys, camera, what is near
  WK.frame = function (S, dt, u, cam, view, keys) {
    const kb = $("kingBtn"), ab = $("actBtn"), ab2 = $("actBtn2"), kg = kingOf(S, 0);
    if (kb) { kb.hidden = !S.k[0] || !S.k[0].alive || !(kg || (S.k[0].fallen || []).some(x => x.hero === "king") || (S.k[0].st && S.k[0].st.exps || []).some(e => e.hero === "king")); kb.classList.toggle("on", !!u.walk); kb.querySelector("span").textContent = u.walk ? "Back to the map" : "Walk as the king"; }
    if (!u.walk) { if (ab) ab.hidden = true; if (ab2) ab2.hidden = true; return; }
    if (!kg) { WK.toggle(false); return; }
    let dx = 0, dy = 0; if (keys) { if (keys.has("a") || keys.has("arrowleft")) dx--; if (keys.has("d") || keys.has("arrowright")) dx++; if (keys.has("w") || keys.has("arrowup")) dy--; if (keys.has("s") || keys.has("arrowdown")) dy++; }
    if (dx || dy) u.pend = null; WK.dir(dx, dy);
    const z = cam.z, tx = kg.x * TILE - view.w / z / 2, ty = kg.y * TILE - view.h / z / 2, a = Math.min(1, dt * 6); cam.x += (tx - cam.x) * a; cam.y += (ty - cam.y) * a;
    [u.near, u.near2] = WK.near(S, true) || [null, null];
    for (const [n, second] of [[u.near, 0], [u.near2, 1]]) if (u.pend && n && ((u.pend.u && n.u === u.pend.u) || (u.pend.b && n.b === u.pend.b) || (u.pend.z && n.z === u.pend.z))) { u.pend = null; WK.act(second); break; }
    if (ab) { ab.hidden = !u.near; if (u.near) ab.querySelector("span").textContent = u.near.label; }
    if (ab2) { ab2.hidden = !u.near2; if (u.near2) ab2.querySelector("span").textContent = u.near2.label; }
  };
  // tapping the map while walking: walk there; tap a person / building / castle / place to walk up and use it
  WK.tap = function (S, u, w, o) {
    if (!u.walk) return false; const kg = kingOf(S, 0); if (!kg) return false; const run = K.ui.run;
    let at = w; u.pend = null;
    if (o && o.f !== 0 && o.f !== undefined && (o.f === 3 || !K.peace(S, 0, o.f)) && !(o.type === "castle")) { run({ a: "unit", u: kg.id, o: { type: "attack", tid: o.id } }); return true; }
    if (o && !o.type && o.f === 0 && o.kind === "villager") { u.pend = { u: o }; at = o; }
    else if (o && o.type && (o.f === 0 || o.type === "castle")) { u.pend = { b: o }; const cc = K.cen(o), s = B[o.type].size / 2 + 0.7, d = Math.hypot(kg.x - cc.x, kg.y - cc.y) || 1; at = { x: cc.x + (kg.x - cc.x) / d * s, y: cc.y + (kg.y - cc.y) / d * s }; }
    else { const z = (S.sites || []).find(q => Math.hypot(q.x - w.x, q.y - w.y) < 1.5); if (z) { u.pend = { z }; at = z; } }
    WK.dir(0, 0, true); run({ a: "unit", u: kg.id, o: { type: "move", x: at.x, y: at.y } }); u.target = { x: at.x, y: at.y, until: Date.now() + 1000 }; return true;
  };
  const $ = id => document.getElementById(id);
  addEventListener("DOMContentLoaded", () => { const kb = $("kingBtn"), ab = $("actBtn"); if (kb) kb.onclick = () => { K.sfx && K.sfx("click"); WK.toggle(); }; if (ab) ab.onclick = () => WK.act(); const ab2 = $("actBtn2"); if (ab2) ab2.onclick = () => WK.act(true); });
})();
