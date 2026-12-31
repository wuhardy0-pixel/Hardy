/* Lantern Keep — fun extras (2026-12-30, Barbara: "add more stuff to make it more fun").
   Shooting stars that fall on the map (first to tap one wins a surprise), a travelling merchant who visits
   your castle with special deals, royal pets that follow the king and dig up treasure, and rainbows that
   make gold mines dig extra gold. All of it runs on the host and is shared with friends. */
(function () {
  const F = K.fun = {}, TILE = K.TILE, rnd = Math.random, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const human = (S, f) => K.human(S, f), msg = (S, t, kind, f) => K.msg(S, t, kind, f);

  F.STAR = { every: [80, 140], life: 50, first: 50 };
  F.MERCH = { first: 200, every: [300, 420], stay: 90 };
  F.RAIN = { every: [420, 600], first: 360, len: 40, perMine: 1 };
  F.PET_COST = { gold: 50 };
  F.PETS = {
    puppy: { name: "Puppy", names: ["Biscuit", "Pepper", "Muffin", "Scout"], col: "#b07a4a" },
    kitten: { name: "Kitten", names: ["Mittens", "Pumpkin", "Sooty", "Whiskers"], col: "#9aa0a8" },
    owl: { name: "Owl", names: ["Hoot", "Professor", "Feathers", "Luna"], col: "#a7845c" },
    fox: { name: "Fox", names: ["Rusty", "Ember", "Sly", "Maple"], col: "#e07a2e" }
  };
  F.DEALS = {
    box: { name: "Mystery box", cost: { gold: 40 }, desc: "Something good is inside. Nobody knows what!" },
    luck: { name: "Lucky horseshoe", cost: { gold: 60 }, desc: "+2 gold every second for 2 minutes." },
    seeds: { name: "Magic seeds", cost: { gold: 35 }, desc: "+2 food every second for 2 minutes." },
    potion: { name: "Healing potion", cost: { gold: 45 }, desc: "Heals every one of your soldiers and heroes fully." },
    stone: { name: "Cart of stone", cost: { gold: 30 }, desc: "90 stone, delivered to your castle." },
    fire: { name: "Box of fireworks", cost: { gold: 20 }, desc: "A fireworks show over your castle. Your people love it!" }
  };
  const between = a => a[0] + rnd() * (a[1] - a[0]);
  const castleC = (S, f) => { const k = S.k[f], b = k && K.get(S, k.castle); return b ? K.cen(b) : null; };
  const kingOf = (S, f) => S.units.find(u => u.hero === "king" && u.f === f && u.hp > 0);

  // ---------------- host: what happens over time ----------------
  F.step = function (S, dt) {
    if (S.starT == null) { S.starT = S.time + F.STAR.first; S.rainT = S.time + F.RAIN.first; S.stars = S.stars || []; }
    // shooting stars
    if (S.time > S.starT) { S.starT = S.time + between(F.STAR.every); dropStar(S); }
    S.stars = (S.stars || []).filter(z => S.time < z.t + F.STAR.life);
    for (const z of S.stars) if (S.time > z.t + 20 && !z.ai) { z.ai = 1; const o = S.own && S.own[K.idx(Math.floor(z.x), Math.floor(z.y))]; if (o >= 0 && o < 3 && S.k[o].alive && !human(S, o) && rnd() < 0.6) claim(S, o, z.id); }
    // rainbow
    if (S.time > S.rainT) { S.rainT = S.time + between(F.RAIN.every); S.rainbow = S.time + F.RAIN.len; msg(S, "A rainbow! While it lasts, every gold mine digs +" + F.RAIN.perMine + " extra gold a second.", "good"); K.sfx && K.sfx("done"); }
    if (S.rainbow && S.time > S.rainbow) S.rainbow = 0;
    S.k.forEach((k, f) => { if (!k || !k.alive) return;
      if (S.rainbow) { const mines = S.bld.filter(b => b.f === f && b.type === "goldmine" && b.done && !b.dead).length; k.res.gold += mines * F.RAIN.perMine * dt; }
      if (k.luckT > S.time) k.res.gold += 2 * dt;
      if (k.seedT > S.time) k.res.food += 2 * dt;
      // the travelling merchant visits players
      if (human(S, f)) { if (k.merchAt == null) k.merchAt = S.time + F.MERCH.first + rnd() * 60;
        if (!k.merch && S.time > k.merchAt) { const ids = Object.keys(F.DEALS).sort(() => rnd() - 0.5).slice(0, 3); k.merch = { until: S.time + F.MERCH.stay, deals: ids, sold: [] }; msg(S, "A travelling merchant has come to your castle! Tap the cart (or the Merchant button) to see the deals.", "good", f); K.sfx && K.sfx("done"); }
        if (k.merch && S.time > k.merch.until) { k.merch = null; k.merchAt = S.time + between(F.MERCH.every); msg(S, "The merchant packed up the cart and rolled away.", "", f); } }
      // royal pet: digs up a little treasure now and then
      if (k.pet) { if (k.pet.dig == null) k.pet.dig = S.time + 70; if (S.time > k.pet.dig) { k.pet.dig = S.time + 70 + rnd() * 40; const r = rnd(), P = F.PETS[k.pet.kind];
        const found = r < 0.5 ? ["gold", 10 + Math.floor(rnd() * 21)] : r < 0.75 ? ["food", 20 + Math.floor(rnd() * 31)] : r < 0.9 ? ["wood", 20 + Math.floor(rnd() * 31)] : ["gold", 75];
        k.res[found[0]] += found[1]; if (human(S, f)) msg(S, k.pet.name + " the " + P.name.toLowerCase() + (found[1] === 75 ? " found a buried treasure: +75 gold!" : " dug up " + found[1] + " " + found[0] + "!"), "good", f); } }
    });
  };
  function dropStar(S) {
    for (let tries = 0; tries < 60; tries++) { const x = 3 + Math.floor(rnd() * (K.W - 6)), y = 3 + Math.floor(rnd() * (K.H - 6)), i = K.idx(x, y);
      if (K.BLOCKED(S.map.t[i]) || S.occ[i]) continue;
      // prefer somewhere near a kingdom, so someone can see it
      if (!S.k.some((k, f) => k && k.alive && f < 3 && (() => { const c = castleC(S, f); return c && Math.hypot(c.x - x, c.y - y) < 18; })())) continue;
      S.starN = (S.starN || 0) + 1; S.stars.push({ id: S.starN, x: x + .5, y: y + .5, t: S.time }); msg(S, "A shooting star fell! Tap it first to win a surprise.", ""); return; }
  }
  function claim(S, f, id) { const z = (S.stars || []).find(s => s.id === id); if (!z) return "Someone was quicker!"; const k = S.k[f];
    S.stars = S.stars.filter(s => s !== z); const r = rnd(); let what;
    if (r < 0.35) { k.res.gold += 80; what = "80 gold"; } else if (r < 0.6) { k.res.food += 100; k.res.wood += 60; what = "100 food and 60 wood"; }
    else if (r < 0.8) { k.res.stone += 70; what = "70 stone"; } else { k.luckT = Math.max(k.luckT || 0, S.time) + 60; what = "a lucky star: +2 gold a second for a minute"; }
    S.fx.push({ kind: "starpop", x: z.x, y: z.y, t: 0, life: 0.8 });
    S.k.forEach((o, g) => { if (o && human(S, g)) msg(S, g === f ? "You caught the shooting star: " + what + "!" : k.name + " caught the shooting star.", g === f ? "good" : "", g); });
    if (human(S, f)) K.sfx && K.sfx("done"); return ""; }

  // ---------------- orders (from the player or a friend) ----------------
  F.cmd = function (S, f, c) { const k = S.k[f]; if (!k || !k.alive) return "";
    if (c.w === "star") return claim(S, f, +c.id);
    if (c.w === "buy") { const m = k.merch, id = String(c.d), D = F.DEALS[id]; if (!m || !D || !m.deals.includes(id)) return "The merchant isn't selling that."; if (m.sold.includes(id)) return "You already bought that one.";
      if (!K.afford(k, D.cost)) return "Not enough gold."; K.pay(k, D.cost); m.sold.push(id); let r = "";
      if (id === "box") { const p = [["gold", 100], ["food", 150], ["wood", 150], ["stone", 110]][Math.floor(rnd() * 4)]; k.res[p[0]] += p[1]; r = "The mystery box had " + p[1] + " " + p[0] + " inside!"; }
      else if (id === "luck") { k.luckT = Math.max(k.luckT || 0, S.time) + 120; r = "Lucky horseshoe! +2 gold a second for 2 minutes."; }
      else if (id === "seeds") { k.seedT = Math.max(k.seedT || 0, S.time) + 120; r = "Magic seeds! +2 food a second for 2 minutes."; }
      else if (id === "potion") { let n = 0; S.units.forEach(u => { if (u.f === f && u.kind !== "villager" && u.hp > 0 && u.hp < u.maxhp) { u.hp = u.maxhp; n++; } }); r = "Healing potion! " + n + " soldiers healed."; }
      else if (id === "stone") { k.res.stone += 90; r = "90 stone delivered."; }
      else if (id === "fire") { const cc = castleC(S, f); if (cc) for (let i = 0; i < 10; i++) S.fx.push({ kind: "firework", x: cc.x + (rnd() - .5) * 6, y: cc.y - 1 - rnd() * 3, t: -i * 0.25, life: 1.2, col: ["#ff6b6b", "#f5c45c", "#7fd3ff", "#b48cff", "#7fe08a"][i % 5] }); r = "Fireworks over the castle!"; if (K.story && K.story.mood) K.story.mood(S, f, { folk: 3 }); }
      msg(S, r, "good", f); return ""; }
    if (c.w === "pet") { const id = String(c.p), P = F.PETS[id]; if (!P) return ""; if (k.pet) return "You already have a royal pet.";
      if (!K.afford(k, F.PET_COST)) return "A royal pet costs " + F.PET_COST.gold + " gold."; K.pay(k, F.PET_COST);
      k.pet = { kind: id, name: P.names[Math.floor(rnd() * P.names.length)] }; msg(S, "Meet " + k.pet.name + " the " + P.name.toLowerCase() + "! Your new pet follows the king and digs up treasure.", "good", f); return ""; }
    return ""; };

  // ---------------- drawing (world) ----------------
  const petPos = {};
  F.drawWorld = function (S, c, t) {
    // rainbow over each castle
    if (S.rainbow) { const left = S.rainbow - S.time, a = Math.min(1, left / 5, (F.RAIN.len - left) / 3) * 0.45;
      if (a > 0) S.k.forEach((k, f) => { const cc = castleC(S, f); if (!cc) return; const cols = ["#ff6b6b", "#ffa94d", "#ffe066", "#8ce99a", "#74c0fc", "#b197fc"]; c.save(); c.globalAlpha = a; c.lineWidth = 7;
        cols.forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(cc.x * TILE, (cc.y + 4) * TILE, (10 - i * 0.28) * TILE, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }); c.restore(); }); }
    // shooting stars: a streak while falling, then a glowing star waiting to be caught
    for (const z of S.stars || []) { const age = S.time - z.t, x = z.x * TILE, y = z.y * TILE;
      if (age < 0.9) { const p = age / 0.9, sx = x - 220 * (1 - p), sy = y - 260 * (1 - p); const g = c.createLinearGradient(sx - 60, sy - 70, sx, sy); g.addColorStop(0, "rgba(255,240,180,0)"); g.addColorStop(1, "rgba(255,240,180,.9)"); c.strokeStyle = g; c.lineWidth = 4; c.beginPath(); c.moveTo(sx - 60, sy - 70); c.lineTo(sx, sy); c.stroke(); star(c, sx, sy, 7, t); continue; }
      const pulse = 1 + Math.sin(t * 5 + z.id) * 0.15, fade = Math.min(1, (F.STAR.life - age) / 6);
      c.save(); c.globalAlpha = fade; const gl = c.createRadialGradient(x, y, 0, x, y, 22 * pulse); gl.addColorStop(0, "rgba(255,236,150,.85)"); gl.addColorStop(1, "rgba(255,236,150,0)"); c.fillStyle = gl; c.beginPath(); c.arc(x, y, 22 * pulse, 0, 7); c.fill();
      star(c, x, y - 2 + Math.sin(t * 3 + z.id) * 2, 9 * pulse, t); c.restore(); }
    // the merchant's cart next to the castle
    S.k.forEach((k, f) => { if (!k || !k.merch) return; const cc = castleC(S, f); if (!cc) return; cart(c, (cc.x + 2.6) * TILE, (cc.y + 2.2) * TILE, t, f === 0); });
    // royal pets follow their king (or sit by the castle)
    S.k.forEach((k, f) => { if (!k || !k.pet) return; const kg = kingOf(S, f), cc = castleC(S, f), tgt = kg ? { x: kg.x - (kg.face < 0 ? -0.9 : 0.9), y: kg.y + 0.35 } : cc ? { x: cc.x + 1.8, y: cc.y + 1.9 } : null; if (!tgt) return;
      const p = petPos[f] || (petPos[f] = { x: tgt.x, y: tgt.y, face: 1 }), d = Math.hypot(tgt.x - p.x, tgt.y - p.y), moving = d > 0.15;
      if (d > 8) { p.x = tgt.x; p.y = tgt.y; } else if (moving) { const sp = Math.min(1, 0.06 + d * 0.02); p.face = tgt.x > p.x ? 1 : tgt.x < p.x - 0.05 ? -1 : p.face; p.x += (tgt.x - p.x) * sp; p.y += (tgt.y - p.y) * sp; }
      pet(c, k.pet.kind, p.x * TILE, p.y * TILE, p.face, moving, t, k.col); });
  };
  function star(c, x, y, r, t) { c.fillStyle = "#ffe066"; c.strokeStyle = "#c9962e"; c.lineWidth = 1.5; c.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? r * 0.45 : r, a = -Math.PI / 2 + j * Math.PI / 5 + Math.sin(t * 2) * 0.1; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); }
  function cart(c, x, y, t, mine) { // a little covered wagon with a striped top and a donkey
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 10, 24, 5, 0, 0, 7); c.fill();
    c.fillStyle = "#8a8f96"; c.beginPath(); c.ellipse(x + 22, y + 1, 7, 4.5, 0, 0, 7); c.fill(); c.fillRect(x + 25, y - 6, 4, 7); c.beginPath(); c.ellipse(x + 29, y - 7, 4, 3, 0.3, 0, 7); c.fill();   // donkey
    c.fillStyle = "#6c7077"; c.fillRect(x + 26, y - 12, 1.6, 5); c.fillRect(x + 28.5, y - 12, 1.6, 5); c.fillRect(x + 17, y + 4, 2, 6); c.fillRect(x + 25, y + 4, 2, 6);
    c.fillStyle = "#9a6a3a"; c.fillRect(x - 16, y - 2, 30, 9);   // wagon
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#fff6e0" : "#e0433a"; c.beginPath(); c.moveTo(x - 16 + i * 6, y - 2); c.lineTo(x - 16 + i * 6, y - 11 - Math.sin(i / 4 * Math.PI) * 6); c.lineTo(x - 10 + i * 6, y - 11 - Math.sin((i + 1) / 4 * Math.PI) * 6); c.lineTo(x - 10 + i * 6, y - 2); c.fill(); }
    c.fillStyle = "#4a3220"; for (const wx of [x - 10, x + 8]) { c.beginPath(); c.arc(wx, y + 8, 4.5, 0, 7); c.fill(); }
    c.fillStyle = "#f5c45c"; c.beginPath(); c.arc(x - 2, y + 2.5, 2.4, 0, 7); c.fill();   // a gold coin sign
    if (mine) { const b = Math.sin(t * 4) * 2; c.fillStyle = "#fff"; c.strokeStyle = "#c9962e"; c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(x - 13, y - 36 + b, 26, 15, 6) : c.rect(x - 13, y - 36 + b, 26, 15); c.fill(); c.stroke();
      c.fillStyle = "#c9962e"; c.beginPath(); c.arc(x, y - 28.5 + b, 4, 0, 7); c.fill(); c.fillStyle = "#fff"; c.font = "bold 7px system-ui"; c.textAlign = "center"; c.fillText("$", x, y - 26 + b); c.textAlign = "left"; }
  }
  function pet(c, kind, x, y, face, moving, t, col) {
    const P = F.PETS[kind], hop = moving ? Math.abs(Math.sin(t * 10)) * 2.5 : 0; c.save(); c.translate(x, y - hop); c.scale(face, 1);
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(0, 5 + hop, 7, 2.5, 0, 0, 7); c.fill();
    if (kind === "owl") { const fl = Math.sin(t * 12) * 3; c.translate(0, -8 + Math.sin(t * 3) * 2); c.fillStyle = P.col; c.beginPath(); c.ellipse(0, 0, 5.5, 7, 0, 0, 7); c.fill();
      c.fillStyle = "#8a6a44"; c.beginPath(); c.moveTo(-5, -1); c.lineTo(-10, -2 + fl); c.lineTo(-5, 4); c.fill(); c.beginPath(); c.moveTo(5, -1); c.lineTo(10, -2 + fl); c.lineTo(5, 4); c.fill();
      c.fillStyle = "#f6efe2"; c.beginPath(); c.arc(-2.2, -3, 2.4, 0, 7); c.arc(2.2, -3, 2.4, 0, 7); c.fill(); c.fillStyle = "#222"; c.beginPath(); c.arc(-2, -3, 1.2, 0, 7); c.arc(2.4, -3, 1.2, 0, 7); c.fill();
      c.fillStyle = "#f5a623"; c.beginPath(); c.moveTo(-1, -1); c.lineTo(1, -1); c.lineTo(0, 1); c.fill(); }
    else { const tail = Math.sin(t * (moving ? 14 : 5)) * 0.5;
      c.fillStyle = P.col; c.beginPath(); c.ellipse(0, 0, 7, 4.5, 0, 0, 7); c.fill();   // body
      c.save(); c.translate(-6.5, -1); c.rotate(-0.6 + tail); c.fillStyle = P.col; c.beginPath(); c.ellipse(-3, 0, kind === "fox" ? 5 : 3.5, kind === "fox" ? 2.6 : 1.4, 0, 0, 7); c.fill(); if (kind === "fox") { c.fillStyle = "#fff"; c.beginPath(); c.arc(-7, 0, 1.6, 0, 7); c.fill(); } c.restore();
      c.fillStyle = P.col; c.fillRect(-5, 2.5, 2, 3.5); c.fillRect(3, 2.5, 2, 3.5);   // legs
      c.beginPath(); c.arc(6, -4, 4.2, 0, 7); c.fill();   // head
      if (kind === "puppy") { c.fillStyle = "#7a4f2a"; c.beginPath(); c.ellipse(4, -3.5, 1.8, 3.4, 0.3, 0, 7); c.fill(); }
      else { c.beginPath(); c.moveTo(3.5, -6.5); c.lineTo(4.5, -10.5); c.lineTo(6.5, -7); c.fill(); c.beginPath(); c.moveTo(6.5, -7); c.lineTo(8.5, -10.5); c.lineTo(9, -6); c.fill(); }
      if (kind === "fox") { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(8.5, -2.6, 2.2, 1.6, 0, 0, 7); c.fill(); }
      c.fillStyle = "#222"; c.beginPath(); c.arc(7.2, -4.6, 0.9, 0, 7); c.fill(); c.beginPath(); c.arc(10, -3.4, 0.9, 0, 7); c.fill(); }
    c.restore(); c.fillStyle = col; c.beginPath(); c.arc(x, y + 7, 1.6, 0, 7); c.fill();
  }
  F.drawFx = function (c, e, x, y, p) { if (e.kind !== "starpop") return false; c.globalAlpha = 1 - p; c.strokeStyle = "#ffe066"; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 6 + p * 30, 0, 7); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; star(c, x + Math.cos(a) * p * 34, y + Math.sin(a) * p * 34, 4 * (1 - p) + 1, 0); } c.globalAlpha = 1; return true; };

  // ---------------- taps and windows (this player) ----------------
  F.tap = function (S, ui, w) {
    const z = (S.stars || []).find(s => S.time - s.t > 0.9 && Math.hypot(s.x - w.x, s.y - w.y) < 1.1);
    if (z) { const r = K.ui.run({ a: "fun", w: "star", id: z.id }); if (r) K.ui.toast(r, "bad"); return true; }
    const k = S.k[0], cc = castleC(S, 0); if (k && k.merch && cc && Math.hypot(cc.x + 2.6 - w.x, cc.y + 2.1 - w.y) < 1.3) { F.shop(); return true; }
    return false; };
  F.shop = function () { const S = K.ui.state(); if (!S) return; const k = S.k[0], m = k.merch; if (!m) { K.ui.toast("The merchant has gone. Another will come by later.", "bad"); return; }
    const left = Math.max(0, Math.ceil(m.until - S.time));
    const rows = m.deals.map(id => { const D = F.DEALS[id], sold = m.sold.includes(id), can = K.afford(k, D.cost);
      return '<div class="deal' + (sold ? " sold" : "") + '"><div><b>' + esc(D.name) + '</b><small>' + esc(D.desc) + '</small></div><button data-deal="' + id + '" ' + (sold || !can ? "disabled" : "") + '>' + (sold ? "Bought" : D.cost.gold + " gold") + '</button></div>'; }).join("");
    F._sig = shopSig(k); K.ui.modal('<h2>The travelling merchant</h2><p class="sub">"Fine things from far away, Your Majesty!" · leaves in ' + left + ' s · you have ' + Math.floor(k.res.gold) + ' gold</p><div class="deals">' + rows + '</div>', [["Close", () => K.ui.close()]]);
    document.querySelectorAll("[data-deal]").forEach(b => b.onclick = () => { K.sfx && K.sfx("click"); const r = K.ui.run({ a: "fun", w: "buy", d: b.dataset.deal }); if (r) K.ui.toast(r, "bad"); setTimeout(F.shop, 30); }); };
  const shopSig = k => k.merch ? k.merch.sold.join(",") + "|" + k.merch.deals.map(id => K.afford(k, F.DEALS[id].cost) ? 1 : 0).join("") : "gone";
  F.petBox = function (S, k) {
    if (k.pet) { const P = F.PETS[k.pet.kind]; return '<h4>Royal pet</h4><p class="sub">' + esc(k.pet.name) + ' the ' + P.name.toLowerCase() + ' follows the king and digs up treasure every minute or so.</p>'; }
    return '<h4>Adopt a royal pet</h4><div class="row pets">' + Object.entries(F.PETS).map(([id, P]) => '<button data-act="pet" data-p="' + id + '" ' + (K.afford(k, F.PET_COST) ? "" : "disabled") + '><img src="' + petIcon(id) + '" alt=""><b>' + P.name + '</b></button>').join("") + '</div><p class="sub">' + F.PET_COST.gold + ' gold. Your pet follows the king and digs up treasure.</p>'; };
  const icons = {}; function petIcon(id) { if (icons[id]) return icons[id]; try { const cv = document.createElement("canvas"); cv.width = 40; cv.height = 34; const c = cv.getContext("2d"); c.translate(17, 24); c.scale(1.6, 1.6); pet(c, id, 0, 0, 1, false, 0, "#0000"); icons[id] = cv.toDataURL(); } catch (e) { icons[id] = ""; } return icons[id]; }
  // the Merchant button shows while the cart is at your castle
  F.frame = function (S) { const b = $("merchBtn"); if (!b) return;
    if (F._sig && S && S.k[0]) { const m = $("modal"); if (!m.classList.contains("on") || !m.querySelector("[data-deal]")) F._sig = null; else if (shopSig(S.k[0]) !== F._sig) { if (S.k[0].merch) F.shop(); else { F._sig = null; K.ui.close(); } } }   // keep the open shop up to date (friends get changes a moment later)
    const on =!!(S && S.k[0] && S.k[0].merch && !S.over); if (b.hidden === on) b.hidden = !on;
    if (on) { const left = Math.max(0, Math.ceil(S.k[0].merch.until - S.time)), txt = "Merchant · " + left + "s"; const sp = b.querySelector("span"); if (sp.textContent !== txt) sp.textContent = txt; } };
  addEventListener("DOMContentLoaded", () => { const b = $("merchBtn"); if (b) b.onclick = () => { K.sfx && K.sfx("click"); F.shop(); }; });

  // ---------------- friends: what the host shares ----------------
  F.pack = S => ({ st: S.stars || [], rb: S.rainbow ? +(S.rainbow - S.time).toFixed(1) : 0 });
  F.unpack = (S, o) => { if (!o) return; S.stars = o.st || []; S.rainbow = o.rb ? S.time + o.rb : 0; };
})();
