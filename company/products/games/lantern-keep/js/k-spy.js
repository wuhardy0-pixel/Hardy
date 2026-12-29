/* Lantern Keep — spies and the economy (2026-12-29, Barbara: "do spies and the economy next", stage 2 of the Living Kingdom plan).
   Spies: hire agents, send them on missions with uncertain outcomes (scout plans, steal letters, steal gold, sabotage, spread
   rumours, rescue a captured agent, hunt traitors at home, investigate disappearances), guard the castle against rival spies.
   Economy: market prices that move (crises and shortages push them), businesses you own and upgrade, a bank, loans, lending to
   rivals, supply contracts. Everything is in S and goes through K.cmd, so friends in a shared game have their own. */
"use strict";
(function () {
  const rnd = Math.random;
  const H = () => K.story.h;

  // ---------------- data ----------------
  K.OPS = {
    scout: { name: "Scout their plans", time: 30, chance: 0.85, foe: 1, desc: "Learn their army, gold and plans for 4 minutes." },
    letters: { name: "Steal secret letters", time: 35, chance: 0.65, foe: 1, desc: "Find their secrets: gold to keep quiet, or they agree to peace." },
    steal: { name: "Steal gold", time: 40, chance: 0.55, foe: 1, desc: "Take a fifth of their treasury." },
    sabotage: { name: "Sabotage", time: 45, chance: 0.5, foe: 1, desc: "Burn a building and stop their barracks." },
    rumours: { name: "Spread rumours", time: 40, chance: 0.55, foe: 1, desc: "Turn their people against them. Rebels may rise." },
    rescue: { name: "Rescue a captured spy", time: 45, chance: 0.5, foe: 1, need: "captured", desc: "Break your agent out of their dungeon." },
    hunt: { name: "Hunt for traitors at home", time: 30, chance: 0.8, home: 1, desc: "Search your own castle for spies and traitors." },
    investigate: { name: "Investigate the disappearances", time: 40, chance: 0.75, home: 1, need: "mystery", desc: "Find out where the missing villagers went." },
    guard: { name: "Guard the castle", time: 0, chance: 1, home: 1, desc: "Stay home and catch enemy spies. Stays until you call them back." },
  };
  K.SPY = { cost: { gold: 90 }, max: st => Math.min(5, 1 + (st || 0)) };
  K.BIZ = {
    bakery: { name: "Bakery", cost: { gold: 220, wood: 80 }, needs: "farm", gold: 0.35, desc: "Bread for the town. Earns gold, and the common folk like it.", likes: { folk: 4 } },
    sawmill: { name: "Sawmill", cost: { gold: 200, stone: 60 }, needs: "lumber", gold: 0, desc: "Turns wood into planks and sells them. Earns more when wood is expensive.", saw: 0.5 },
    inn: { name: "Inn", cost: { gold: 280, wood: 120 }, gold: 0.3, desc: "Travellers stay and spend. Merchants like it, and more visitors come to court.", likes: { merchants: 5 } },
    jeweller: { name: "Jeweller", cost: { gold: 380 }, needs: "goldmine", gold: 0.55, desc: "Makes rings and crowns. The nobles love it.", likes: { nobles: 6 } },
    bank: { name: "Royal Bank", cost: { gold: 600, stone: 200 }, stage: 2, gold: 0, desc: "Earns interest on the gold you keep, gives better loans, and counts for the Merchant Monarch win.", bank: 1 },
  };
  K.PRICE0 = { food: 0.8, wood: 1, stone: 1.4 };
  const LOT = 50;
  const LOANS = [{ n: 400, back: 520, secs: 240 }, { n: 900, back: 1150, secs: 300 }];

  // ---------------- helpers ----------------
  function es(S, f) { const s = H().st(S, f); if (!s.spies) { s.spies = []; s.ops = []; s.captured = []; s.intel = {}; s.biz = {}; s.loan = null; s.lent = []; s.contracts = []; s.spyN = 1; } return s; }
  const spyOf = (s, id) => s.spies.find(x => x.id === id);
  const defense = (S, f) => { const k = S.k[f]; if (!k.st || !k.st.spies) return 0.05 * (k.stage || 0); return 0.05 * (k.stage || 0) + k.st.spies.filter(x => x.op === "guard").length * 0.22; };
  function price(S, r) { if (!S.prices) S.prices = { ...K.PRICE0 }; return S.prices[r]; }
  K.price = price;
  const sellP = (S, r) => Math.max(5, Math.round(price(S, r) * LOT * 0.8)), buyP = (S, r) => Math.round(price(S, r) * LOT * 1.25);

  // ---------------- every step ----------------
  K.econ = {};
  K.econ.step = function (S, dt) {
    if (S.over || !S.chron) return; const h = H();
    // prices drift every 10 s; crises and shortages push them
    S.pT = (S.pT || 0) + dt; if (S.pT >= 10) { S.pT = 0; if (!S.prices) S.prices = { ...K.PRICE0 }; const cr = S.crisis && S.crisis.id;
      for (const r in K.PRICE0) { let want = K.PRICE0[r]; if (r === "food" && (cr === "winter" || cr === "famine")) want *= 2.2; if (r === "wood" && cr === "winter") want *= 1.5; if (r === "stone" && cr === "flood") want *= 1.6;
        if (S.k.some(k => k.alive && k.need && k.need.res === r && k.need.until > S.time)) want *= 1.4;
        const p = S.prices[r]; S.prices[r] = Math.max(0.3, Math.min(4, p + (want - p) * 0.12 + p * (rnd() - 0.5) * 0.12)); }
      // a gold rush or a timber boom now and then
      if (rnd() < 0.02) { const r = pick(["food", "wood", "stone"]), up = rnd() < 0.5; S.prices[r] *= up ? 1.7 : 0.6; for (const k of S.k) if (k.alive && h.human(S, k.f)) h.say(S, k.f, (up ? "Prices jump! " : "Prices crash! ") + r[0].toUpperCase() + r.slice(1) + " is " + (up ? "worth a lot" : "cheap") + " at the market right now.", "court"); } }
    // rival spies come after human rulers
    S.rsT = (S.rsT || 0) + dt; if (S.rsT >= 30) { S.rsT = 0; if (S.time > 360 && rnd() < 0.25) rivalSpy(S); }
    S.e2 = (S.e2 || 0) + dt; const slow = S.e2 >= 1; if (slow) S.e2 = 0;
    for (const k of S.k) {
      if (!k.alive || !h.human(S, k.f) || !k.st) continue; const f = k.f, s = es(S, f);
      // missions
      for (const o of s.ops) { o.t -= dt; } const done = s.ops.filter(o => o.t <= 0); if (done.length) { s.ops = s.ops.filter(o => o.t > 0); done.forEach(o => finish(S, f, s, o)); }
      if (!slow) continue;
      // intel reports stay fresh while they last
      for (const tf in s.intel) { const it = s.intel[tf], r = S.k[tf]; if (it.until < S.time || !r || !r.alive) { delete s.intel[tf]; continue; } it.rep = report(S, r, f); }
      // businesses
      let g = 0; for (const id in s.biz) { const B = K.BIZ[id], lv = s.biz[id]; if (!B) continue; const m = Math.pow(1.7, lv - 1);
        if (B.needs && !K.count(S, f, B.needs)) continue;
        if (id === "bakery" && S.crisis && S.crisis.id === "famine") continue;
        g += B.gold * m; if (B.saw && k.res.wood >= B.saw * m) { k.res.wood -= B.saw * m; g += B.saw * m * price(S, "wood") * 1.4; }
        if (B.bank) g += Math.min(1 * m, k.res.gold * 0.001 * m); }
      k.res.gold += g; s.bizGold = g; k.bizGold = g;
      // loans
      if (s.loan && S.time >= s.loan.due) { const L = s.loan; s.loan = null;
        if (k.res.gold >= L.back) { k.res.gold -= L.back; h.say(S, f, "You paid back your loan of " + L.back + " gold. The bankers trust you more.", "good"); h.mood(S, f, { merchants: 3 }); }
        else { const paid = Math.floor(k.res.gold); k.res.gold = 0; s.rep = h.clamp(s.rep - 15, 0, 100); h.mood(S, f, { merchants: -15, nobles: -5 }); const take = S.bld.filter(b => b.f === f && b.done && b.type === "market")[0];
          h.chron(S, f, k.name + " could not repay a loan and lost the trust of the bankers.", "coin"); h.say(S, f, "You couldn't repay the loan! The bankers took all " + paid + " gold you had, and everyone trusts you less.", "bad"); } }
      // money you lent to a rival
      for (const L of s.lent.slice()) if (S.time >= L.due) { s.lent = s.lent.filter(x => x !== L); const r = S.k[L.to];
        if (r && r.alive && r.res.gold >= L.back * 0.6 && rnd() < 0.8) { const got = Math.min(L.back, Math.floor(r.res.gold)); r.res.gold -= got; k.res.gold += got; h.say(S, f, r.short + " paid back " + got + " gold. Nice profit!", "good"); }
        else if (r && r.alive) { s.rep = h.clamp(s.rep + 5, 0, 100); if (r.ai) r.ai.grudge = null; h.makePact(S, f, r.f, 200, "made peace because " + r.name + " could not repay its debt"); h.say(S, f, r.short + " can't pay you back! To make up for it they promise not to attack you for a while.", "warn"); } }
      // contracts
      for (const C of s.contracts.slice()) if (S.time >= C.until) { s.contracts = s.contracts.filter(x => x !== C); const fine = Math.round(C.pay * 0.25); k.res.gold = Math.max(0, k.res.gold - fine); s.rep = h.clamp(s.rep - 8, 0, 100); h.mood(S, f, { merchants: -6 });
        h.say(S, f, "You broke your contract to deliver " + C.n + " " + C.res + "! Fine: " + fine + " gold.", "bad"); }
      // the missing villagers
      if (s.mystery && S.time > s.mystery.next) { s.mystery.next = S.time + 45; s.mystery.left--; const v = S.units.find(u => u.f === f && u.kind === "villager" && u.hp > 0 && !u.job); if (v) { v.hp = 0; v.killedBy = -1; s.mystery.lost = (s.mystery.lost || 0) + 1; h.say(S, f, "Another villager has vanished in the night…", "warn"); } if (s.mystery.left <= 0) { s.mystery = null; h.mood(S, f, { folk: -6 }); } }
    }
  };
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function report(S, r, me) { const army = S.units.filter(u => u.f === r.f && u.kind !== "villager" && u.hp > 0 && !u.hero).length, ai = r.ai || {}, heroes = S.units.filter(u => u.f === r.f && u.hero && u.hp > 0).length;
    const tgt = ai.attacking ? (ai.attacking.f === me ? "MARCHING ON YOU NOW!" : ai.attacking.f === 3 ? "attacking a monster lair" : "attacking " + (S.k[ai.attacking.f] || {}).short) : null;
    const plan = H().human(S, r.f) ? "a real player — nobody can read their mind" : tgt ? tgt : ai.grudge === me ? "angry with you — wants to attack you next" : (ai.atkCd || 0) < 20 && army >= 8 ? "ready to attack someone soon" : "building and growing";
    return { army, heroes, gold: Math.floor(r.res.gold), food: Math.floor(r.res.food), pop: r.pop, stage: r.stage || 0, plan, arts: (r.arts || []).length, betray: r.style === "raider" && K.peace(S, me, r.f) ? "might break your treaty if they get much stronger" : "" }; }

  // ---------------- missions ----------------
  function start(S, f, spyId, kind, tf) {
    const s = es(S, f), k = S.k[f], sp = spyOf(s, spyId), O = K.OPS[kind], h = H(); if (!sp || sp.op || !O) return "That spy is busy.";
    if (O.foe) { const r = S.k[tf]; if (!r || !r.alive || tf === f) return "Pick a rival kingdom."; if (O.need === "captured" && !s.captured.some(c => c.by === tf)) return "None of your spies are held there."; }
    else tf = f;
    if (O.need === "mystery" && !s.mystery) return "Nothing to investigate right now.";
    if (kind === "guard") { sp.op = "guard"; return ""; }
    sp.op = kind; sp.tf = tf; s.ops.push({ id: s.spyN++, spy: sp.id, kind, tf, t: O.time, total: O.time }); return "";
  }
  function finish(S, f, s, o) {
    const sp = spyOf(s, o.spy), O = K.OPS[o.kind], k = S.k[f], r = S.k[o.tf], h = H(); if (!sp) return; sp.op = null;
    const ch = h.charOf(S, sp.ch), nm = ch ? ch.first : "Your spy";
    const odds = Math.max(0.1, Math.min(0.97, O.chance + (sp.lvl - 1) * 0.1 - (O.foe ? defense(S, o.tf) : 0)));
    if (O.foe && (!r || !r.alive)) { h.say(S, f, nm + " came home: that kingdom is gone.", ""); return; }
    if (rnd() > odds) { // failed
      if (O.foe && rnd() < 0.45) { s.spies = s.spies.filter(x => x !== sp); s.captured.push({ id: sp.id, ch: sp.ch, lvl: sp.lvl, by: o.tf, t: S.time }); s.rep = h.clamp(s.rep - 5, 0, 100); if (r.ai) r.ai.grudge = f;
        h.chron(S, f, nm + ", a spy of " + k.name + ", was caught by " + r.name + ".", "mask"); h.say(S, f, nm + " was caught by " + r.short + " and thrown in their dungeon! (Send another spy to rescue them.)", "bad");
        if (h.human(S, o.tf)) h.say(S, o.tf, "Your guards caught a spy from " + k.short + "!", "good"); return; }
      h.say(S, f, nm + " came back empty-handed from \"" + O.name.toLowerCase() + "\".", "warn"); return; }
    s.spyWins = (s.spyWins || 0) + 1; sp.xp = (sp.xp || 0) + 1; if (sp.xp >= sp.lvl * 3 && sp.lvl < 3) { sp.lvl++; sp.xp = 0; h.say(S, f, nm + " is now a level " + sp.lvl + " spy!", "good"); }
    let msg = "";
    if (o.kind === "scout") { s.intel[o.tf] = { until: S.time + 240, rep: report(S, r, f) }; msg = nm + " is inside " + r.short + "! Their plans are in the Spies tab for 4 minutes."; }
    else if (o.kind === "letters") { if (rnd() < 0.5) { const g = Math.min(300, Math.floor(r.res.gold * 0.3)) + 60; r.res.gold = Math.max(0, r.res.gold - g + 60); k.res.gold += g; msg = nm + " found embarrassing letters. " + r.short + " paid " + g + " gold to keep them secret!"; }
      else { h.makePact(S, f, r.f, 200, "made peace after " + k.name + " found their secret letters"); if (r.ai) r.ai.grudge = null; msg = nm + " found " + r.short + "'s secret plans. To keep them quiet, they agreed to peace for 3 minutes!"; }
      h.chron(S, f, nm + " stole secret letters from " + r.name + ".", "mask"); }
    else if (o.kind === "steal") { const g = Math.min(600, Math.floor(r.res.gold * 0.2)); r.res.gold -= g; k.res.gold += g; msg = nm + " stole " + g + " gold from " + r.short + "'s treasury!"; if (h.human(S, o.tf)) h.say(S, o.tf, "Someone stole " + g + " gold from your treasury!", "bad"); }
    else if (o.kind === "sabotage") { const list = S.bld.filter(b => b.f === r.f && b.done && b.type !== "castle"), b = list.find(x => x.type === "barracks") || pick(list);
      if (b) { b.hp = Math.max(b.maxhp * 0.15, b.hp - b.maxhp * 0.6); if (b.q) b.q.length = 0; S.fx.push({ kind: "boom", x: K.cen(b).x, y: K.cen(b).y, t: 0, life: 0.8, r: 1.5 }); }
      msg = nm + " set fire to " + r.short + "'s " + (b ? K.B[b.type].name.toLowerCase() : "stores") + "!"; if (h.human(S, o.tf)) h.say(S, o.tf, "Saboteurs set fire to your " + (b ? K.B[b.type].name.toLowerCase() : "stores") + "!", "bad"); }
    else if (o.kind === "rumours") { r.res.gold *= 0.9; const n = 3 + (r.stage || 0); h.spawnRebels(S, r.f, n); msg = nm + "'s rumours worked: " + n + " angry rebels rose up in " + r.short + "!"; h.chron(S, o.tf, "Rumours stirred up rebels in " + r.name + ".", "fire"); }
    else if (o.kind === "rescue") { const c = s.captured.find(x => x.by === o.tf); if (c) { s.captured = s.captured.filter(x => x !== c); s.spies.push({ id: c.id, ch: c.ch, lvl: c.lvl, xp: 0, op: null }); const cc = h.charOf(S, c.ch); h.remember(cc, 50, "You rescued them from a dungeon."); h.chron(S, f, nm + " broke " + (cc ? cc.first : "a spy") + " out of " + r.name + "'s dungeon.", "mask"); msg = nm + " rescued " + (cc ? cc.first : "your spy") + "! They are back home."; } }
    else if (o.kind === "hunt") { const adv = S.chars.find(c => c.f === f && c.role === "advisor" && c.alive && c.secret === "traitor"); let found = [];
      if (adv) { found.push("your advisor " + adv.name + " is a traitor"); h.open(S, f, "spyChoice", { rf: (h.rivals(S, f)[0] || {}).f }, adv.id); }
      if (s.flags.spyIn) { s.flags.spyIn = 0; found.push("one of the refugees was a spy"); s.rep = h.clamp(s.rep + 4, 0, 100); }
      for (const o2 of S.k) if (o2.plant && o2.plant[f]) { delete o2.plant[f]; found.push("an agent of " + o2.short + " was hiding in the kitchens"); }
      msg = found.length ? nm + " found out that " + found.join(", and ") + "!" : nm + " searched everywhere. Your castle is clean."; }
    else if (o.kind === "investigate") { const m = s.mystery; s.mystery = null; const roll = rnd();
      if (roll < 0.4) { const at = H().castleC(S, f); for (let j = 0; j < 4; j++) { const u = K.spawnUnit(S, 3, "spider", { x: at.x + 9, y: at.y + 6 }); u.home = f; } h.addVillagers(S, f, (m && m.lost) || 2); msg = nm + " found a giant spider nest in the woods — and the missing villagers alive in its webs! They're home. Kill the spiders!"; }
      else if (roll < 0.7 && h.rivals(S, f).length) { const r2 = pick(h.rivals(S, f)); r = r2; const g = Math.min(250, Math.floor(r.res.gold)); r.res.gold -= g; k.res.gold += g; h.addVillagers(S, f, (m && m.lost) || 2); s.rep = h.clamp(s.rep + 5, 0, 100); msg = nm + " caught kidnappers working for " + r.short + "! The villagers are free and " + r.short + " paid " + g + " gold to make it go away."; h.chron(S, f, nm + " uncovered kidnappers from " + r.name + ".", "mask"); }
      else { k.res.gold += 200; h.mood(S, f, { temple: -5 }); h.addVillagers(S, f, (m && m.lost) || 2); msg = nm + " found a secret cult under the old well. The villagers are rescued, and the cult's hidden gold (+200) is yours."; }
      h.mood(S, f, { folk: 6 }); }
    if (msg) h.say(S, f, msg, "good");
  }
  // rival kings spy on you too
  function rivalSpy(S) { const h = H(), ai = S.k.filter(k => k.alive && !h.human(S, k.f)), hum = S.k.filter(k => k.alive && h.human(S, k.f) && k.st); if (!ai.length || !hum.length) return;
    const r = pick(ai), t = pick(hum), f = t.f, s = es(S, f), catchP = 0.15 + defense(S, f);
    if (rnd() < catchP) { const c = h.open(S, f, "caughtSpy", { rf: r.f }); if (!c) h.say(S, f, "Your guards caught a spy from " + r.short + "!", "good"); return; }
    const kind = pick(["steal", "steal", "sabotage", "plant"]);
    if (kind === "steal") { const g = Math.min(250, Math.floor(t.res.gold * 0.1)); if (g < 10) return; t.res.gold -= g; r.res.gold += g; h.say(S, f, "Someone stole " + g + " gold from your treasury! (Spies guarding the castle help.)", "bad"); }
    else if (kind === "sabotage") { const b = pick(S.bld.filter(x => x.f === f && x.done && x.type !== "castle")); if (!b) return; b.hp = Math.max(b.maxhp * 0.2, b.hp - b.maxhp * 0.45); S.fx.push({ kind: "boom", x: K.cen(b).x, y: K.cen(b).y, t: 0, life: 0.8, r: 1.5 }); h.say(S, f, "A fire broke out in your " + K.B[b.type].name.toLowerCase() + "! People say a stranger was seen running away.", "bad"); }
    else { (r.plant || (r.plant = {}))[f] = 1; } // a hidden agent: makes their surprise attacks on you hit harder until you hunt it down
  }

  // visitors for this stage
  Object.assign(K.story.EV, {
    caughtSpy: { role: "spy", w: 0, make: (S, f, x, ch) => { const r = S.k[x.rf]; if (!r) return null; ch.from = r.f; ch.name = ch.first + " the spy";
        return { look: "spy", role: "a spy from " + r.name + ", caught by your guards", text: "Your guards caught " + ch.first + " sneaking around the treasury with a map of your castle. \"I work for " + r.short + ". What will you do with me?\"",
          opts: [H().L("Lock " + ch.first + " in the dungeon", { likes: ["nobles"] }), H().L("Make " + ch.first + " work for you", { note: "A free spy — if they stay loyal" }), H().L("Send " + ch.first + " home for a ransom", { note: "+150 gold" })] }; },
      pick: (S, f, i, x, ch) => { const r = S.k[x.rf], s = es(S, f), h = H(); if (i === 0) { h.mood(S, f, { nobles: 3 }); ch.alive = false; return ch.first + " is in the dungeon."; }
        if (i === 1) { if (rnd() < 0.7) { ch.f = f; ch.role = "spy"; s.spies.push({ id: s.spyN++, ch: ch.id, lvl: 2, xp: 0, op: null }); h.remember(ch, 30, "You gave them a second chance."); return ch.first + " now spies for you — and knows " + (r ? r.short : "their") + "'s secrets (level 2 spy)."; } ch.alive = false; return ch.first + " escaped in the night and ran home!"; }
        const g = r ? Math.min(150, Math.floor(r.res.gold)) : 0; if (r) r.res.gold -= g; S.k[f].res.gold += g; return (r ? r.short : "They") + " paid " + g + " gold to get their spy back."; } },
    vanish: { role: "farmer", w: 1, can: (S, f, s) => S.time > 300 && !s.mystery && S.time - (s.asked.vanish || -999) > 600,
      make: (S, f, x, ch) => { es(S, f).asked.vanish = S.time; return { text: ch.name + " is pale. \"Three villagers have vanished near the old well this week. No tracks, no screams. Everyone is scared.\"",
        opts: [H().L("Send a spy to investigate", { note: "Open the Spies tab and pick a spy" }), H().L("Post soldiers at the well", { cost: { gold: 40 }, note: "It may stop — or not" }), H().L("It's just a story", { dislikes: ["folk"] })] }; },
      pick: (S, f, i, x, ch) => { const s = es(S, f), h = H();
        if (i === 0) { s.mystery = { next: S.time + 60, left: 3, lost: 3 }; return "The disappearances go on until someone finds out why. Send a spy from the Spies tab!"; }
        if (i === 1) { if (rnd() < 0.5) { h.mood(S, f, { folk: 4 }); return "No more villagers vanish. Whatever it was has gone."; } s.mystery = { next: S.time + 50, left: 3, lost: 3 }; return "The soldiers saw nothing… and yet people still vanish. Maybe a spy could find out more."; }
        s.mystery = { next: S.time + 40, left: 4, lost: 3 }; h.mood(S, f, { folk: -5 }); return "The people are scared. They whisper that the crown doesn't care."; } },
    contract: { role: "guild", w: 1.8, can: (S, f, s, k) => S.time > 200 && (es(S, f).contracts.length < 2),
      make: (S, f, x, ch) => { const res = pick(["food", "wood", "stone"]), n = pick([100, 150, 200, 250]), pay = Math.round(n * price(S, res) * (1.6 + rnd() * 0.6) / 10) * 10, secs = pick([150, 180, 240]); Object.assign(x, { res, n, pay, secs });
        return { look: "merchant", text: ch.name + " unrolls a contract. \"The Builders' Guild needs " + n + " " + res + " within " + Math.round(secs / 60) + " minutes. We pay " + pay + " gold on delivery. Sign here, Your Majesty — but if you fail, there's a fine.\"",
          opts: [H().L("Sign the contract", { likes: ["merchants"], note: "Deliver it from the Economy tab" }), H().L("Ask for more gold", { note: "They might walk away" }), H().L("No, thank you")] }; },
      pick: (S, f, i, x, ch) => { const s = es(S, f), h = H(); if (i === 2) return ch.first + " rolls the contract back up.";
        if (i === 1) { if (rnd() < 0.5) { x.pay = Math.round(x.pay * 1.3); } else { h.remember(ch, -15); return ch.first + " walks away: \"Too greedy!\""; } }
        s.contracts.push({ id: s.spyN++, res: x.res, n: x.n, pay: x.pay, until: S.time + x.secs, who: ch.name }); h.remember(ch, 20, "You signed a contract with the guild.");
        return "Contract signed: deliver " + x.n + " " + x.res + " for " + x.pay + " gold (Court → Economy)."; } },
    borrow: { role: "envoy", w: 1.2, can: (S, f, s, k) => S.time > 360 && k.res.gold >= 400 && H().rivals(S, f, true).length && es(S, f).lent.length === 0,
      make: (S, f, x, ch) => { const r = pick(H().rivals(S, f, true)); x.rf = r.f; ch.from = r.f; x.n = pick([300, 400, 500]); x.back = Math.round(x.n * 1.4);
        return { text: ch.name + " of " + r.name + " looks embarrassed. \"Our treasury is empty. Lend us " + x.n + " gold and we'll pay back " + x.back + " in four minutes. You have the word of " + r.short + ".\"",
          opts: [H().L("Lend the gold", { cost: { gold: x.n }, likes: ["merchants"], note: "+" + (x.back - x.n) + " profit — if they pay" }), H().L("Refuse")] }; },
      pick: (S, f, i, x, ch) => { if (i) return "The envoy leaves empty-handed."; const s = es(S, f), r = S.k[x.rf]; if (r) r.res.gold += x.n; s.lent.push({ to: x.rf, back: x.back, due: S.time + 240 }); H().chron(S, f, S.k[f].name + " lent " + x.n + " gold to " + (r ? r.name : "a rival") + ".", "coin"); return "You lent " + x.n + " gold to " + (r ? r.short : "them") + ". They owe you " + x.back + "."; } },
  });

  // ---------------- orders ----------------
  K.econ.cmd = function (S, f, c) {
    const k = S.k[f], h = H(); if (!k || !h.human(S, f)) return ""; const s = es(S, f);
    switch (c.a) {
      case "hireSpy": { if (s.spies.length + s.captured.length >= K.SPY.max(k.stage)) return "You can't have more spies yet — grow your kingdom."; if (!K.afford(k, K.SPY.cost)) return "Not enough gold.";
        K.pay(k, K.SPY.cost); const ch = h.newChar(S, f, "spy"); ch.notes.push("Joined your spy network."); s.spies.push({ id: s.spyN++, ch: ch.id, lvl: 1, xp: 0, op: null }); h.say(S, f, ch.first + " joins your spy network.", "good"); return ""; }
      case "spy": return start(S, f, +c.s, String(c.k), +c.t);
      case "recall": { const sp = spyOf(s, +c.s); if (sp && sp.op === "guard") sp.op = null; return ""; }
      case "biz": { const B = K.BIZ[c.id]; if (!B) return ""; const lv = s.biz[c.id] || 0; if (lv >= 3) return ""; if (B.stage && (k.stage || 0) < B.stage) return "Your kingdom must be a " + K.STAGES[B.stage].name + " first.";
        if (B.needs && !K.count(S, f, B.needs)) return "You need a " + K.B[B.needs].name.toLowerCase() + " first."; const cost = bizCost(c.id, lv); if (!K.afford(k, cost)) return "Not enough to pay for it.";
        K.pay(k, cost); s.biz[c.id] = lv + 1; if (B.likes) h.mood(S, f, B.likes); if (!lv) h.chron(S, f, "The " + B.name + " opened in " + k.name + ".", "coin"); return ""; }
      case "loan": { const L = LOANS[s.biz.bank ? 1 : 0]; if (s.loan) return "Pay back your first loan before taking another."; k.res.gold += L.n; s.loan = { n: L.n, back: L.back, due: S.time + L.secs }; return ""; }
      case "repay": { if (!s.loan) return ""; if (k.res.gold < s.loan.back) return "Not enough gold to pay it all back yet."; k.res.gold -= s.loan.back; s.loan = null; h.mood(S, f, { merchants: 3 }); return ""; }
      case "deliver": { const C = s.contracts.find(x => x.id === +c.id); if (!C) return ""; if (k.res[C.res] < C.n) return "You don't have " + C.n + " " + C.res + " yet."; k.res[C.res] -= C.n; k.res.gold += C.pay; s.contracts = s.contracts.filter(x => x !== C); s.rep = h.clamp(s.rep + 4, 0, 100); h.mood(S, f, { merchants: 4 });
        h.say(S, f, "Delivered! +" + C.pay + " gold from the guild.", "good"); return ""; }
      case "mkt": { const r = String(c.r); if (!K.PRICE0[r]) return ""; if (!K.count(S, f, "market")) return "Build a market first.";
        if (c.buy) { const p = buyP(S, r); if (k.res.gold < p) return "Not enough gold."; k.res.gold -= p; k.res[r] += LOT; S.prices[r] *= 1.03; }
        else { if (k.res[r] < LOT) return "Not enough " + r + "."; k.res[r] -= LOT; k.res.gold += sellP(S, r); S.prices[r] *= 0.97; } return ""; }
    }
    return "";
  };
  const bizCost = (id, lv) => { const o = {}, c = K.BIZ[id].cost; for (const r in c) o[r] = Math.round(c[r] * Math.pow(1.6, lv) / 10) * 10; return o; };
  K.econ.sellP = sellP; K.econ.buyP = buyP; K.econ.bizCost = bizCost;

  // ---------------- screens ----------------
  const RESC = { food: "#e8c84a", wood: "#a4703f", stone: "#9aa3ad", gold: "#f5c45c" };
  const costH = c => Object.entries(c).map(([r, v]) => '<i class="rd" style="background:' + RESC[r] + '"></i>' + v + " " + r).join(" · ");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mmss = t => Math.max(0, Math.ceil(t)) + " s";
  let pickSpy = 0;
  K.story.tabs = (K.story.tabs || []).concat([
    { id: "spies", label: (S, s) => "Spies" + ((s.ops || []).length ? " (" + s.ops.length + " out)" : ""),
      body: (S, k, s) => { if (!s.spies) return '<p>Your spy network starts as soon as the court is open.</p>'; const max = K.SPY.max(k.stage), rv = S.k.filter(o => o.f !== 0 && o.alive), chars = S.chars || [];
        let h = '<p class="sub">Spies go on dangerous missions. Nothing is certain: they may succeed, come back empty-handed, or get caught. Each success makes them better.</p>';
        h += '<div class="spies">' + s.spies.map(sp => { const ch = chars.find(c => c.id === sp.ch) || { first: "Spy", name: "Spy", id: sp.id }, op = (s.ops || []).find(o => o.spy === sp.id);
          return '<div class="spy' + (pickSpy === sp.id ? " on" : "") + '" data-spy="' + sp.id + '">' + K.story.face("spy", ch.id * 7 + 3) + '<div><b>' + esc(ch.name) + '</b><span>Level ' + sp.lvl + ' ' + "★".repeat(sp.lvl) + '</span><em>' + (op ? esc(K.OPS[op.kind].name) + (K.OPS[op.kind].foe ? " in " + esc(S.k[op.tf].short) : "") + " · back in " + mmss(op.t) : sp.op === "guard" ? 'Guarding the castle <button data-recall="' + sp.id + '">Call back</button>' : "Ready for a mission") + '</em></div></div>'; }).join("")
          + (s.captured || []).map(c => { const ch = chars.find(x => x.id === c.ch) || { name: "Spy", id: c.id }; return '<div class="spy caught">' + K.story.face("spy", ch.id * 7 + 3) + '<div><b>' + esc(ch.name) + '</b><span>Caught!</span><em>In the dungeon of ' + esc(S.k[c.by].short) + '</em></div></div>'; }).join("") + '</div>';
        h += '<div class="row"><button data-hire="1" ' + (s.spies.length + s.captured.length < max && K.afford(k, K.SPY.cost) ? "" : "disabled") + '><b>Hire a spy</b><span>90 gold · ' + (s.spies.length + s.captured.length) + ' of ' + max + '</span></button></div><p class="sub">Your kingdom can have more spies as it grows.</p>';
        const sp = s.spies.find(x => x.id === pickSpy && !x.op) || null;
        if (sp) { h += '<h4>Send ' + esc((chars.find(c => c.id === sp.ch) || { first: "the spy" }).first) + ' on a mission</h4><div class="ops">' + Object.entries(K.OPS).map(([id, O]) => {
            if (O.need === "mystery" && !s.mystery) return ""; if (O.need === "captured" && !(s.captured || []).length) return "";
            const targets = O.foe ? rv.filter(r => O.need !== "captured" || s.captured.some(c => c.by === r.f)) : [null]; if (!targets.length) return "";
            return '<div class="op"><b>' + esc(O.name) + '</b><span>' + esc(O.desc) + (O.time ? " (" + O.time + " s)" : "") + '</span><div>' + targets.map(r => '<button data-op="' + id + '" data-t="' + (r ? r.f : 0) + '">' + (r ? '<i class="dot" style="background:' + r.col + '"></i>' + esc(r.short) + ' · ' + Math.round(Math.max(0.1, Math.min(0.97, O.chance + (sp.lvl - 1) * 0.1 - (r.stage || 0) * 0.05)) * 100) + '%' : "Go") + '</button>').join("") + '</div></div>'; }).join("") + '</div>'; }
        else if (s.spies.some(x => !x.op)) h += '<p><b>Tap a spy</b> to send them on a mission.</p>';
        if (s.mystery) h += '<p class="bad">Villagers keep vanishing! Send a spy to investigate.</p>';
        const intel = Object.entries(s.intel || {}); h += '<h4>What your spies know</h4>' + (intel.length ? intel.map(([tf, it]) => { const r = S.k[tf], R = it.rep || {}; return '<div class="intel"><b><i class="dot" style="background:' + r.col + '"></i>' + esc(r.name) + '</b> <small>(' + mmss(it.until - S.time) + ' left)</small><br>Army: <b>' + R.army + '</b> soldiers, ' + R.heroes + ' heroes · People: ' + R.pop + ' · Gold: ' + R.gold + ' · Food: ' + R.food + '<br>Plans: <b>' + esc(R.plan) + '</b>' + (R.betray ? '<br><span class="bad">Warning: they ' + esc(R.betray) + '.</span>' : "") + '</div>'; }).join("") : '<p class="sub">Nothing yet. Send a spy to scout a kingdom.</p>');
        return h; },
      bind: (m, S, s, again) => { const run = K.ui.run, wait = f => { if (S.guest) setTimeout(again, 500); else again(); };
        m.querySelectorAll("[data-spy]").forEach(b => b.onclick = e => { if (e.target.closest("button")) return; pickSpy = +b.dataset.spy; K.sfx && K.sfx("click"); again(); });
        m.querySelectorAll("[data-hire]").forEach(b => b.onclick = () => { const r = run({ a: "hireSpy" }); if (r) K.ui.toast(r, "bad"); K.sfx && K.sfx("click"); wait(); });
        m.querySelectorAll("[data-recall]").forEach(b => b.onclick = () => { run({ a: "recall", s: +b.dataset.recall }); wait(); });
        m.querySelectorAll("[data-op]").forEach(b => b.onclick = () => { const r = run({ a: "spy", s: pickSpy, k: b.dataset.op, t: +b.dataset.t }); if (r) K.ui.toast(r, "bad"); else K.ui.toast("Your spy slips out into the night…", "court"); pickSpy = 0; K.sfx && K.sfx("click"); wait(); }); } },
    { id: "econ", label: () => "Economy",
      body: (S, k, s) => { if (!s.spies) return ""; const mk = K.count(S, 0, "market") > 0; let h = '';
        h += '<h4>Market prices <small class="sub">(for ' + LOT + ' at a time — they change all the time)</small></h4>' + (mk ? '' : '<p class="sub">Build a <b>Market</b> to buy and sell here.</p>') + '<div class="prices">' + Object.keys(K.PRICE0).map(r => { const p = price(S, r), base = K.PRICE0[r], tr = p > base * 1.25 ? '<em class="up">expensive</em>' : p < base * 0.8 ? '<em class="dn">cheap</em>' : '';
          return '<div class="pr"><b><i class="rd" style="background:' + RESC[r] + '"></i>' + r[0].toUpperCase() + r.slice(1) + '</b> ' + tr + '<button data-mkt="' + r + '" data-buy="0" ' + (mk && k.res[r] >= LOT ? "" : "disabled") + '>Sell ' + LOT + ' → ' + sellP(S, r) + ' gold</button><button data-mkt="' + r + '" data-buy="1" ' + (mk && k.res.gold >= buyP(S, r) ? "" : "disabled") + '>Buy ' + LOT + ' ← ' + buyP(S, r) + ' gold</button></div>'; }).join("") + '</div>';
        h += '<h4>Your businesses <small class="sub">earning ' + (s.bizGold || 0).toFixed(1) + ' gold a second</small></h4><div class="biz">' + Object.entries(K.BIZ).map(([id, B]) => { const lv = (s.biz || {})[id] || 0, cost = bizCost(id, lv), lockS = B.stage && (k.stage || 0) < B.stage, lockN = B.needs && !K.count(S, 0, B.needs);
          return '<div class="bz"><b>' + B.name + (lv ? ' <span class="lv">level ' + lv + '</span>' : "") + '</b><span>' + esc(B.desc) + '</span>' + (lv >= 3 ? '<em>Fully upgraded</em>' : '<button data-biz="' + id + '" ' + (lockS || lockN || !K.afford(k, cost) ? "disabled" : "") + '>' + (lv ? "Upgrade" : "Open it") + ' · ' + costH(cost) + '</button>') + (lockS ? '<small>Needs a ' + K.STAGES[B.stage].name + '</small>' : lockN ? '<small>Needs a ' + K.B[B.needs].name.toLowerCase() + '</small>' : "") + '</div>'; }).join("") + '</div>';
        const L = LOANS[(s.biz || {}).bank ? 1 : 0];
        h += '<h4>Loans</h4>' + (s.loan ? '<p>You owe <b>' + s.loan.back + ' gold</b>, due in ' + mmss(s.loan.due - S.time) + '. If you can\'t pay, the bankers take everything and nobody trusts you. <button data-repay="1" ' + (k.res.gold >= s.loan.back ? "" : "disabled") + '>Pay it back now</button></p>'
          : '<p>' + ((s.biz || {}).bank ? "Your Royal Bank" : "A moneylender") + ' will lend you <b>' + L.n + ' gold</b>. You pay back <b>' + L.back + '</b> in ' + Math.round(L.secs / 60) + ' minutes. <button data-loan="1">Borrow ' + L.n + '</button></p>');
        if ((s.lent || []).length) h += '<p>' + s.lent.map(x => esc(S.k[x.to].short) + ' owes you <b>' + x.back + ' gold</b> in ' + mmss(x.due - S.time)).join("<br>") + '</p>';
        h += '<h4>Contracts</h4>' + ((s.contracts || []).length ? s.contracts.map(C => '<div class="ct">Deliver <b>' + C.n + ' ' + C.res + '</b> for <b>' + C.pay + ' gold</b> · ' + mmss(C.until - S.time) + ' left <button data-deliver="' + C.id + '" ' + (k.res[C.res] >= C.n ? "" : "disabled") + '>Deliver</button></div>').join("") : '<p class="sub">No contracts. Guild masters come to court with offers.</p>');
        const routes = Object.keys(S.routes || {}).filter(r => r.split("-").includes("0")).length; h += '<p class="sub">Trading company: ' + (s.flags.company ? "yes" : "no") + ' · trade routes: ' + routes + ' · taxes: ' + K.TAXES[s.tax].name + ' (change them in Your people).</p>';
        return h; },
      bind: (m, S, s, again) => { const run = K.ui.run, go = c => { const r = run(c); if (r) K.ui.toast(r, "bad"); K.sfx && K.sfx("click"); if (S.guest) setTimeout(again, 500); else again(); };
        m.querySelectorAll("[data-mkt]").forEach(b => b.onclick = () => go({ a: "mkt", r: b.dataset.mkt, buy: b.dataset.buy === "1" ? 1 : 0 }));
        m.querySelectorAll("[data-biz]").forEach(b => b.onclick = () => go({ a: "biz", id: b.dataset.biz }));
        m.querySelectorAll("[data-loan]").forEach(b => b.onclick = () => go({ a: "loan" }));
        m.querySelectorAll("[data-repay]").forEach(b => b.onclick = () => go({ a: "repay" }));
        m.querySelectorAll("[data-deliver]").forEach(b => b.onclick = () => go({ a: "deliver", id: +b.dataset.deliver })); } },
  ]);
  // the market building shows today's prices too
  K.econ.marketHtml = (S, k) => '<h4>Today\'s prices (50 at a time)</h4><div class="trade">' + Object.keys(K.PRICE0).map(r => '<button data-act="mkt" data-r="' + r + '" data-buy="0" ' + (k.res[r] >= LOT ? "" : "disabled") + '>Sell 50 ' + r + ' → ' + sellP(S, r) + ' gold</button><button data-act="mkt" data-r="' + r + '" data-buy="1" ' + (k.res.gold >= buyP(S, r) ? "" : "disabled") + '>Buy 50 ' + r + ' ← ' + buyP(S, r) + ' gold</button>').join("") + '</div><p class="sub">More in the Court → Economy: businesses, loans and contracts.</p>';
  // a hidden enemy agent makes surprise raids on you worse
  K.econ.plantMul = (S, f) => S.k.some(k => k.plant && k.plant[f]) ? 1.35 : 1;
})();
