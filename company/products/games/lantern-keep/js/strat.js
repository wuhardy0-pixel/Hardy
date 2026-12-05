// Lantern Keep — round 5 strategy (2026-12-05): doctrines, command points + orders (overcharge, fortify, mark, close a road),
// wave contracts, elite enemies with affixes, rout (panic after a burst of knock-outs), keep upgrades and tower stances.
// game.js calls into STRAT at a few hooks; everything here reads the shared G.
const DOCTRINES = {
  balanced:  { icon: "⚖️", name: "Balanced",  say: "No special rules." },
  artillery: { icon: "💥", name: "Artillery", say: "Splash towers +25% damage; single-target towers −10%." },
  swarm:     { icon: "🐝", name: "Swarm",     say: "Towers cost 20% less but do 12% less damage. Build wide." },
  elite:     { icon: "👑", name: "Elite Guard", say: "Towers cost 25% more, do 30% more damage and rank up twice as fast. Build few, build strong." },
  arcane:    { icon: "🔮", name: "Arcane",    say: "Magic, fire and frost +20%; physical −20%." },
  merchant:  { icon: "💰", name: "Merchant",  say: "Interest and its limit doubled; towers −8% damage. Save gold to grow." },
  warlord:   { icon: "🎖️", name: "Warlord",   say: "+1 extra command point every wave (up to 7); towers cost 10% more." },
};
const ORDERS = {
  over:  { icon: "🔥", name: "Overcharge", cp: 1, say: "This tower fires twice as fast for 8 s, then overheats for 3 s." },
  fort:  { icon: "🛡️", name: "Fortify",    cp: 1, say: "For 20 s: +15% range and can't be stunned (EMP, rams)." },
  mark:  { icon: "🎯", name: "Mark",       cp: 1, say: "Tap an enemy: every tower in range aims at it and it takes +25% damage for 10 s." },
  gate:  { icon: "🚧", name: "Close road", cp: 2, say: "Shut one branch of a fork for the next wave — everyone walks the other way." },
};
const CONTRACTS = [
  { id: "horde",   icon: "🐜", name: "Horde",       risk: "40% more enemies this wave", reward: "+60% gold from knock-outs and +1 🎖️" },
  { id: "swift",   icon: "💨", name: "Swift",       risk: "Enemies 20% faster this wave", reward: "🪙 when the wave is cleared", gold: 90 },
  { id: "iron",    icon: "🪨", name: "Iron",        risk: "Every enemy +3 armour this wave", reward: "🪙 when the wave is cleared", gold: 110 },
  { id: "clean",   icon: "🧹", name: "Clean Sweep", risk: "Lose 50 🪙 if anything gets through", reward: "🪙 and +1 🎖️ if nothing leaks", gold: 140 },
  { id: "captain", icon: "👑", name: "Bounty",      risk: "An elite captain joins this wave", reward: "🪙 for knocking it out", gold: 150 },
];
const AFFIXES = {
  hasty: { icon: "⚡", name: "Hasty", say: "35% faster — slow it" },
  regen: { icon: "💚", name: "Regenerating", say: "heals fast unless burning — use fire" },
  unstop: { icon: "🪨", name: "Unstoppable", say: "can't be slowed, stunned or routed" },
  ward: { icon: "🔮", name: "Spellward", say: "magic barely hurts it" },
  stone: { icon: "🗿", name: "Stoneskin", say: "physical does half" },
};
const AFFIX_ORDER = ["hasty", "regen", "ward", "unstop", "stone"];
const KEEP_UPS = [
  { id: "ballista", icon: "🏹", name: "Keep Ballista", cost: 200, say: "The keep shoots enemies near it." },
  { id: "oil", icon: "🔥", name: "Oil Cauldrons", cost: 150, say: "Enemies close to the keep catch fire." },
  { id: "treasury", icon: "💰", name: "Treasury", cost: 180, say: "Interest +1% and its limit +25." },
  { id: "bell", icon: "🔔", name: "Watch Bell", cost: 120, say: "+1 command point now and +1 max; reveals hidden enemies near the keep." },
  { id: "gate", icon: "🛡️", name: "Iron Gate", cost: 250, say: "+4 lives." },
];
const STANCES = {
  bal: { icon: "⚖️", name: "Balanced", say: "" },
  over: { icon: "🔭", name: "Overwatch", say: "+20% range, 20% slower" },
  rapid: { icon: "⚡", name: "Rapid", say: "25% faster, −20% range" },
};

const STRAT = (() => {
  const on = () => G && !G.PZ;
  const campaignish = () => G && !G.PZ && !G.vs && !G.opts.exp && G.opts.mode !== "versus";
  const D = () => (G && G.doctrine) || "balanced";
  function init(G) {
    G.doctrine = campaignish() && DOCTRINES[G.opts.doctrine] ? G.opts.doctrine : "balanced";
    G.cp = G.PZ ? 0 : 1; G.cpMax = G.doctrine === "warlord" ? 7 : 5;
    G.keepUp = {}; G.contract = null; G.mark = null; G.gate = null; G.killLog = []; G.routCd = 0; G.ballT = 0;
    G.st.r5 = { orders: 0, routs: 0, elites: 0, contracts: 0, keep: 0 };
  }
  // ---------- numbers ----------
  function costMul() { const d = D(); return d === "swarm" ? 0.8 : d === "elite" ? 1.25 : d === "warlord" ? 1.1 : 1; }
  function stats(t, s) { // doctrine damage rules (applied inside statsFor)
    const d = D(), dt = TOWERS[t.type].dt; let m = 1;
    if (d === "artillery" && (s.dmg || s.sdmg)) m = s.splash ? 1.25 : 0.9;
    if (d === "swarm") m = 0.88; if (d === "elite") m = 1.3; if (d === "merchant") m = 0.92;
    if (d === "arcane" && dt) m = dt === "phys" ? 0.8 : 1.2;
    if (s.dmg) s.dmg *= m; if (s.sdmg) s.sdmg *= m; if (s.aura) s.aura *= m; if (s.airAura) s.airAura *= m;
  }
  const stanceOk = t => t.s && t.s.dmg && !t.s.barracks && !t.s.support && !t.s.eco && !t.s.wall && !t.s.gen && !t.s.scout;
  function eff(t) { // stance + orders on the tower's live numbers (inside refreshTowers)
    const st = stanceOk(t) ? t.stance || "bal" : "bal";
    if (st === "over") { t.e.range *= 1.2; t.e.rate *= 1.25; } else if (st === "rapid") { t.e.range *= 0.8; t.e.rate *= 0.8; }
    if (t.ocT > 0) t.e.rate *= 0.5;
    if (t.fortT > 0) t.e.range *= 1.15;
  }
  function vetMul() { return D() === "elite" ? 0.5 : 1; }
  function interest(rate, cap) {
    if (G.keepUp.treasury) { rate += 0.01; cap += 25; }
    if (D() === "merchant") { rate *= 2; cap *= 2; }
    return [rate, cap];
  }
  const cw = c => c && !c.done ? c.idx : -1; // contract wave: enemies are tagged with the wave they came in
  function hurtMul(e, dt) {
    let m = 1;
    if (G.mark && G.mark.e === e) m *= 1.25;
    if (e.elite === "ward" && dt === "magic") m *= 0.3;
    if (e.elite === "stone" && dt === "phys") m *= 0.5;
    return m;
  }
  function spdMul(e) { let m = 1; if (e.elite === "hasty") m *= 1.35; if (e.swift) m *= 1.2; return m; }
  function killGold(e, g) {
    if (e.elite) g *= 4; if (e.captain) g += Math.round(CONTRACTS[4].gold * (1 + 0.08 * G.wave));
    if (e.horde) g *= 1.6;
    return Math.round(g);
  }
  // ---------- elites ----------
  function elitesFor(idx) {
    if (!campaignish() || idx < 5 || G.M.lvl < 1) return [];
    const n = idx >= 12 ? 2 : 1, out = [];
    for (let i = 0; i < n; i++) out.push(AFFIX_ORDER[(idx + G.mi + i * 2) % AFFIX_ORDER.length]);
    return out;
  }
  function makeElite(e, a) {
    e.elite = a; e.hp = e.max = Math.round(e.max * 1.7); e.sh = e.shMax = Math.round(e.shMax * 1.3); G.st.r5.elites++;
  }
  function onSpawn(e, q) {
    if (q && q.elite) makeElite(e, q.elite);
    if (q && q.captain) { makeElite(e, q.captain); e.captain = true; }
    if (q && q.cw != null) e.cw = q.cw;
    if (q && q.cw != null && q.cw === cw(G.contract)) { const c = G.contract.id; if (c === "iron") e.armor += 3; if (c === "swift") e.swift = true; if (c === "horde") e.horde = true; }
  }
  // decorate this wave's queue: contract extras and elites (called from startWave, before G.wave++)
  function decorate(newQ, wv) {
    const idx = G.wave, c = G.contract && G.contract.idx === idx ? G.contract.id : null;
    for (const q of newQ) q.cw = idx;
    if (c === "horde") { const add = []; for (const q of newQ) if (!ENEMIES[q.t].boss && Math.random() < 0.4) add.push(Object.assign({}, q, { at: q.at + 0.35 })); newQ.push(...add); G.spawnQ.push(...add); G.spawnQ.sort((a, b) => a.at - b.at); }
    if (c === "captain") { const last = G.spawnQ.length ? G.spawnQ[G.spawnQ.length - 1].at : G.t; const q = { t: G.M.lvl >= 3 ? "armor" : "grunt", at: last + 1.5, p: 0, hp: wv.hpMul, captain: "unstop", cw: idx }; G.spawnQ.push(q); }
    const el = elitesFor(idx); if (!el.length) return;
    const pool = newQ.filter(q => !ENEMIES[q.t].boss && !q.mini && !ENEMIES[q.t].phases && !ENEMIES[q.t].stealth);
    el.forEach((a, i) => { const q = pool[Math.floor(pool.length * (0.35 + 0.4 * i))]; if (q) q.elite = a; });
    MODES.tip("elite");
  }
  // ---------- contracts ----------
  function offerFor(idx) {
    if (!campaignish() || idx < 2 || idx % 2 || idx >= totalWaves() - 1) return null;
    return CONTRACTS[(idx * 3 + G.mi) % CONTRACTS.length];
  }
  const goldOf = c => Math.round((c.gold || 0) * (1 + 0.08 * G.wave));
  function accept() {
    const c = offerFor(G.wave); if (!c || (G.contract && G.contract.idx === G.wave)) return false;
    G.contract = { id: c.id, idx: G.wave, done: false }; G.st.r5.contracts++; SND.coin(); toast(c.icon + " Contract signed: " + c.name);
    if (G.planning) showPlan(); preview(); return true;
  }
  function settle() {
    const k = cw(G.contract); if (k < 0 || k >= G.wave || G.spawnQ.some(q => q.cw === k) || G.enemies.some(e => e.cw === k && !e.dead)) return;
    const c = CONTRACTS.find(x => x.id === G.contract.id), leaks = G.st.leaksByWave[k] || 0; G.contract.done = true;
    let g = 0, cp = 0, msg = "";
    if (c.id === "horde") { cp = 1; msg = "Horde beaten"; }
    else if (c.id === "swift" || c.id === "iron") { g = goldOf(c); msg = c.name + " contract paid"; }
    else if (c.id === "clean") { if (leaks) { g = -50; msg = "Contract broken: something leaked"; } else { g = goldOf(c); cp = 1; msg = "Clean sweep!"; } }
    else return;
    G.gold += g; if (g > 0) G.st.earned += g; addCp(cp);
    floatText(W / 2, 140, c.icon + " " + msg + (g ? (g > 0 ? " +" : " ") + g + "🪙" : "") + (cp ? " +1🎖️" : ""), g < 0 ? "#ff8a5a" : "#ffd34d"); SND[g < 0 ? "no" : "coin"](); updateHud();
  }
  // ---------- command points + orders ----------
  function addCp(n) { G.cp = Math.min(G.cpMax, G.cp + n); }
  function onWave() { if (G.PZ) return; if (G.wave > 0) addCp(D() === "warlord" ? 2 : 1); if (G.wave === 3) MODES.tip("orders"); }
  function spend(n) { if (G.cp < n) { toast("Not enough 🎖️ command points — you get 1 each wave"); SND.no(); return false; } G.cp -= n; G.st.r5.orders++; return true; }
  function order(t, id) {
    if (!t || G.over) return false;
    if (id === "over") { if (t.ocT > 0 || !spend(1)) return false; t.ocT = 8; floatText(t.x, t.y - 50, "🔥 Overcharge!", "#ff9a3c"); }
    else if (id === "fort") { if (t.fortT > 0 || !spend(1)) return false; t.fortT = 20; t.stunT = 0; floatText(t.x, t.y - 50, "🛡️ Fortified", "#9fd6ff"); }
    else return false;
    SND.up(); refreshTowers(); if (G.sel === t) showInfo(); updateHud(); return true;
  }
  function markAt(x, y) {
    let best = null, bd = 70; for (const e of G.enemies) if (!e.dead && e.seen) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
    G.aiming = null; buildBar();
    if (!best) { toast("No enemy there — tap right on one"); SND.no(); return false; }
    if (!spend(1)) return false;
    G.mark = { e: best, t: 10 }; floatText(best.x, best.y - 50, "🎯 Marked!", "#ff5a5a"); SND.zap(); updateHud(); return true;
  }
  function forks() { return G.M.maze ? null : G.forks.find(f => f.length > 1) || null; }
  function closeRoad(p) {
    const f = forks(); if (!f || !f.includes(p)) return false;
    if (G.gate && G.gate.idx === G.wave) { G.cp += ORDERS.gate.cp; G.gate = null; if (G.planning) showPlan(); updateHud(); return true; } // tap again to undo
    if (!spend(ORDERS.gate.cp)) return false;
    G.gate = { p, idx: G.wave }; SND.place(); toast("🚧 Road " + "ABC"[f.indexOf(p)] + " closed for the next wave"); if (G.planning) showPlan(); updateHud(); return true;
  }
  function gateFilter(choices) {
    if (!G.gate || G.gate.idx !== G.wave - 1) return choices;
    const c = choices.filter(i => i !== G.gate.p); return c.length ? c : choices;
  }
  // ---------- keep upgrades ----------
  function buyKeep(id) {
    const K = KEEP_UPS.find(k => k.id === id); if (!K || G.keepUp[id] || G.PZ || G.over) return false;
    if (G.gold < K.cost) { toast("Not enough gold"); SND.no(); return false; }
    G.gold -= K.cost; G.st.spent += K.cost; G.keepUp[id] = 1; G.st.r5.keep++;
    if (id === "bell") { G.cpMax++; addCp(1); }
    if (id === "gate") { if (G.keeps) { for (const k of G.keeps) { k.lives += 2; k.max += 2; } G.lives = G.keeps.reduce((a, k) => a + k.lives, 0); } else G.lives += 4; G.livesMax += 4; }
    SND.up(); for (const k of G.keepPts) puff(k.x, k.y, 20, "#ffd34d"); floatText(G.keepPts[0].x, G.keepPts[0].y - 40, K.icon + " " + K.name, "#ffd34d");
    keepPanel(true); updateHud(); return true;
  }
  function keepPanel(stay) {
    const box = $("keepPanel"); if (!box) return;
    if (!stay && box.classList.contains("on")) { box.classList.remove("on"); return; }
    box.innerHTML = `<div class="hd"><b>🏰 Keep upgrades</b><button class="x" onclick="keepPanel()">×</button></div><p class="dim">One-time buys for this map, paid with gold you could spend on towers. Ballista and oil are a last line; the treasury pays off on long maps; the bell gives command points.</p>
      <div class="kups">${KEEP_UPS.map(k => `<button class="${G.keepUp[k.id] ? "own" : G.gold < k.cost ? "poor" : ""}" ${G.keepUp[k.id] ? "disabled" : ""} onclick="buyKeep('${k.id}')"><span>${k.icon}</span><b>${k.name}</b><small>${k.say}</small><i>${G.keepUp[k.id] ? "✔ built" : "🪙" + k.cost}</i></button>`).join("")}</div>`;
    box.classList.add("on");
  }
  // ---------- rout: a burst of knock-outs scares the enemies nearby ----------
  function onKill(e) {
    const now = G.t; G.killLog.push({ t: now, x: e.x, y: e.y }); G.killLog = G.killLog.filter(k => now - k.t < 2);
    if (G.mark && G.mark.e === e) G.mark = null;
    if (G.PZ || G.routCd > 0) return;
    const near = G.killLog.filter(k => Math.hypot(k.x - e.x, k.y - e.y) < 200).length;
    if (near < 5) return;
    let n = 0; for (const o of G.enemies) if (!o.dead && !o.E.boss && !o.mini && o.elite !== "unstop" && !o.E.phases && !o.fly && Math.hypot(o.x - e.x, o.y - e.y) < 170) { o.routT = 1.6; n++; }
    if (!n) return;
    G.routCd = 8; G.killLog = []; G.st.r5.routs++;
    floatText(e.x, e.y - 60, "😱 Rout! " + n + " flee", "#ffd34d"); G.fx.push({ k: "ring", x: e.x, y: e.y, r: 170, life: 0, max: 0.5, c: "#ffd34d" }); MODES.tip("rout");
  }
  function rout(e, dt) { // returns true when the enemy is fleeing this frame (game.js skips normal walking)
    if (!(e.routT > 0)) return false;
    e.routT -= dt; e.d = Math.max(0, e.d - e.E.spd * 0.5 * dt);
    const p = posAt(e.P, e.d); e.x = p.x; e.y = p.y; e.dir = -(p.dx > 0 ? 1 : -1); return true;
  }
  // ---------- per-frame ----------
  function tick(dt) {
    if (!G || G.PZ) return;
    G.routCd = Math.max(0, G.routCd - dt);
    let ref = false;
    for (const t of G.towers) {
      if (t.ocT > 0) { t.ocT -= dt; if (t.ocT <= 0) { t.stunT = Math.max(t.stunT, 3); floatText(t.x, t.y - 46, "💨 Overheated", "#bbb"); ref = true; } }
      if (t.fortT > 0) { t.fortT -= dt; t.stunT = 0; if (t.fortT <= 0) ref = true; }
    }
    if (ref) { refreshTowers(); if (G.sel) showInfo(); }
    if (G.mark) { G.mark.t -= dt; if (G.mark.t <= 0 || G.mark.e.dead) G.mark = null; }
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.elite === "regen" && e.burnT <= 0 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * 0.03 * dt);
      if (e.elite === "unstop") { e.slowT = 0; e.slowF = 1; e.stunT = 0; e.routT = 0; }
    }
    if (G.keepUp.bell) for (const e of G.enemies) if (e.E.stealth && G.keepPts.some(k => Math.hypot(k.x - e.x, k.y - e.y) < 220)) e.seen = true;
    if (G.keepUp.oil) for (const e of G.enemies) if (!e.dead && !e.fly && !e.under && G.keepPts.some(k => Math.hypot(k.x - e.x, k.y - e.y) < 130)) { e.burnT = Math.max(e.burnT, 0.6); e.burnD = Math.max(e.burnD, 22); }
    if (G.keepUp.ballista && (G.ballT -= dt) <= 0) {
      G.ballT = 0.8;
      for (const k of G.keepPts) {
        let tg = null, bd = 210; for (const e of G.enemies) if (!e.dead && e.seen && !e.under) { const d = Math.hypot(k.x - e.x, k.y - e.y); if (d < bd) { bd = d; tg = e; } }
        if (tg) { G.shots.push({ k: "bolt", x: k.x, y: k.y - 20, tg, tx: tg.x, ty: tg.y, v: 700, life: 0, a: 0, dmg: 30 + G.wave * 2.5, dtype: "phys" }); }
      }
    }
    settle();
  }
  // ---------- drawing (after the sorted sprites) ----------
  function draw(ctx) {
    if (!G) return;
    ctx.save(); ctx.font = "18px system-ui, sans-serif"; ctx.textAlign = "center";
    for (const e of G.enemies) if (!e.dead && e.elite) { ctx.fillText(e.captain ? "👑" : AFFIXES[e.elite].icon, e.x, e.y - e.E.size * 0.6 - 26); }
    for (const e of G.enemies) if (!e.dead && e.routT > 0) ctx.fillText("😱", e.x + 14, e.y - e.E.size * 0.5 - 10);
    if (G.mark && !G.mark.e.dead) { const e = G.mark.e, r = e.E.size * 0.5 + 10; ctx.strokeStyle = "#ff3b3b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 6.283); ctx.moveTo(e.x - r - 6, e.y); ctx.lineTo(e.x - r + 6, e.y); ctx.moveTo(e.x + r - 6, e.y); ctx.lineTo(e.x + r + 6, e.y); ctx.stroke(); }
    for (const t of G.towers) { if (t.ocT > 0) ctx.fillText("🔥", t.x + 20, t.y - 36); if (t.fortT > 0) ctx.fillText("🛡️", t.x - 20, t.y - 36); }
    const ups = KEEP_UPS.filter(k => G.keepUp[k.id]).map(k => k.icon).join("");
    if (ups) { ctx.font = "14px system-ui, sans-serif"; for (const k of G.keepPts) ctx.fillText(ups, k.x, k.y - 44); }
    if (G.gate && G.gate.idx >= G.wave - 1 && G.paths[G.gate.p]) { const P = G.paths[G.gate.p], f = forks(), d = f ? Math.min(P.len * 0.25, 140) : 80, p = posAt(P, d); ctx.font = "26px system-ui, sans-serif"; ctx.fillText("🚧", p.x, p.y + 8); }
    ctx.restore();
  }
  // ---------- UI bits for the info panel, plan and preview ----------
  function towerHtml(t) {
    if (G.PZ) return "";
    let h = "";
    if (stanceOk(t)) h += `<div class="seg stance">${Object.entries(STANCES).map(([k, s]) => `<button class="${(t.stance || "bal") === k ? "on" : ""}" title="${s.say}" onclick="setStance('${k}')">${s.icon} ${s.name}</button>`).join("")}</div>`;
    if (!t.s.wall && !t.s.eco && !t.s.scout) h += `<div class="seg orders"><span class="cpv">🎖️${G.cp}</span>${["over", "fort"].map(k => { const O = ORDERS[k], busy = k === "over" ? t.ocT > 0 : t.fortT > 0; return `<button class="${busy ? "on" : G.cp < O.cp ? "poor" : ""}" title="${O.say}" onclick="doOrder('${k}')">${O.icon} ${O.name} <small>${busy ? Math.ceil(k === "over" ? t.ocT : t.fortT) + "s" : O.cp + "🎖️"}</small></button>`; }).join("")}</div>`;
    return h;
  }
  function stanceLine(t) { const s = t.stance && t.stance !== "bal" && stanceOk(t) ? STANCES[t.stance] : null; return s ? s.icon + " " + s.name + ": " + s.say : ""; }
  function planHtml() {
    if (G.PZ) return "";
    let h = "";
    const c = offerFor(G.wave);
    if (c) { const took = G.contract && G.contract.idx === G.wave;
      h += `<div class="contract${took ? " on" : ""}"><b>${c.icon} Contract: ${c.name}</b><small>Risk: ${c.risk} · Reward: ${c.gold ? goldOf(c) + " " : ""}${c.reward}. Optional — only sign what your defence can handle.</small>${took ? "<i>✔ Signed</i>" : `<button onclick="acceptContract()">Sign</button>`}</div>`; }
    const f = forks();
    if (f) h += `<div class="seg gates"><span>🚧 Close a road (${ORDERS.gate.cp}🎖️, you have ${G.cp}):</span>${f.map((p, i) => `<button class="${G.gate && G.gate.idx === G.wave && G.gate.p === p ? "on" : ""}" onclick="closeRoad(${p})">Road ${"ABC"[i]}</button>`).join("")}</div>`;
    const el = elitesFor(G.wave); if (el.length) h += `<p class="warn">⭐ Elite${el.length > 1 ? "s" : ""}: ${el.map(a => AFFIXES[a].icon + " " + AFFIXES[a].name + " (" + AFFIXES[a].say + ")").join(", ")} — tougher (+70% health), 4× gold</p>`;
    return h;
  }
  function previewWarn() {
    if (G.PZ) return [];
    const w = []; const el = elitesFor(G.wave); if (el.length) w.push("⭐ Elite: " + el.map(a => AFFIXES[a].icon + " " + AFFIXES[a].name + " — " + AFFIXES[a].say).join("; "));
    const c = offerFor(G.wave); if (c && !G.planning) w.push(G.contract && G.contract.idx === G.wave ? `${c.icon} Contract signed: ${c.name}` : `${c.icon} Contract: ${c.risk} → ${c.gold ? goldOf(c) + " " : ""}${c.reward} <button class="mini" onclick="acceptContract()">Sign</button>`);
    if (G.gate && G.gate.idx === G.wave) w.push("🚧 Road " + "ABC"[(forks() || [0]).indexOf(G.gate.p)] + " is closed for this wave");
    return w;
  }
  return { init, costMul, stats, eff, vetMul, interest, hurtMul, spdMul, killGold, onSpawn, decorate, offerFor, accept, onWave, order, markAt, closeRoad, gateFilter, buyKeep, keepPanel, onKill, rout, tick, draw, towerHtml, stanceLine, planHtml, previewWarn, elitesFor, forks, stanceOk };
})();
window.setStance = k => { const t = G && G.sel; if (!t || !STRAT.stanceOk(t)) return; t.stance = k; refreshTowers(); SND.coin(); showInfo(); };
window.doOrder = k => STRAT.order(G && G.sel, k);
window.acceptContract = () => STRAT.accept();
window.closeRoad = p => STRAT.closeRoad(p);
window.buyKeep = id => STRAT.buyKeep(id);
window.keepPanel = () => STRAT.keepPanel();
