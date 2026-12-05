// Lantern Keep — extra modes (round 4): Versus vs a computer rival, Expedition (roguelite run), Puzzles,
// the after-map stats screen, and one-time "how this works" tips.
"use strict";
const MODES = (() => {
  const S = () => META.save;
  const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

  // ---------- one-time tips ----------
  const TIPS = {
    power: "⚡ Power map: Snipers, Lanterns and Beacons need a Windmill/Reactor (free in your bar) within reach. Sappers and rams try to wreck them — guard your generators.",
    fog: "🌫️ Fog map: you can't see waves until you scout. Build a 👁️ Lookout (free in your bar) or walk your hero around. Some maps hide a side path in the fog.",
    weather: "🌦️ Weather changes each wave: rain weakens fire, cold snaps boost frost, gales speed up flyers, fog cuts range. The planning pause shows the next wave's weather.",
    boss: "👑 Phase boss! Read its phases in the wave preview: some need towers behind them, some shut down towers that are bunched up, some split.",
    legend: "🌟 This tower is at max level: pick one of two legendary forms. Each changes how the tower works — choose what your defence is missing.",
    versus: "⚔️ Versus: both of you defend AND attack. Tap ⚔️ Send to buy enemies for your rival — each one also raises your income every wave. Spend on defence (now) or sends (later). First keep to fall loses.",
    expedition: "🧭 Expedition: 8 short maps in a row. Your lives carry over. After each map pick 1 of 3 rewards. Relics are strong but have a catch!",
    puzzle: "🧩 Puzzle: fixed gold and set pieces, one fight. Plan carefully — there's no extra gold. Fewer towers and no leaks earn more stars.",
    orders: "🎖️ Command points (top bar): +1 each wave. Spend them on orders — tap a tower for 🔥 Overcharge or 🛡️ Fortify, use 🎯 Mark in your bar on a tough enemy, or 🚧 close a road on fork maps. 🏰 upgrades your keep, and each tower can switch stance (Overwatch = longer reach, Rapid = faster).",
    contract: "📜 Contract offered! Sign it in the planning panel for extra gold or command points — but the wave gets harder. Only sign what your defence can handle.",
    elite: "⭐ Elite enemy coming: double health, 4× gold, and a special trait shown in the wave preview (e.g. 💚 heals unless burning, 🔮 shrugs off magic). Pick towers that answer the trait.",
    rout: "😱 Rout! Knocking out 5 enemies close together in 2 seconds makes the others nearby turn and flee for a moment. Bunch your damage to chain routs (bosses and elites are brave).",
    keep: "🏰 Keep upgrades cost gold you could spend on towers. A ballista or oil helps as a last line; the treasury pays off on long maps; the bell gives command points.",
    stance: "⚖️ Stances: Overwatch reaches further but fires slower — good on high ground or behind others. Rapid fires faster but closer — good at chokepoints.",
    stats: "📊 After each map you can open the stats: damage by tower, leaks by wave and gold spent — great for spotting your weak spots.",
  };
  function tip(id) {
    if (!TIPS[id] || (S().tips || {})[id]) return; S().tips = S().tips || {}; S().tips[id] = 1; META.write();
    const box = $("tipBox"); box.innerHTML = `<p>${TIPS[id]}</p><button onclick="this.parentNode.classList.remove('on')">Got it</button>`; box.classList.add("on");
  }
  function tipsFor(G) { if (G.M.power) tip("power"); if (G.M.fog) tip("fog"); if (G.opts.mode === "versus") tip("versus"); if (G.opts.exp) tip("expedition"); if (G.PZ) tip("puzzle"); }

  // ---------- after-map stats ----------
  function statsHtml(G) {
    tip("stats");
    const rows = G.towers.filter(t => !TOWERS[t.type].wall && !t.s.eco && !t.s.scout && !t.s.gen && !t.s.support).map(t => ({ t, d: G.st.dmgBy[t.id] || 0 })).sort((a, b) => b.d - a.d).slice(0, 8);
    const mx = Math.max(1, ...rows.map(r => r.d)), total = Object.values(G.st.dmgBy).reduce((a, b) => a + b, 0) || 1;
    const lw = G.st.leaksByWave, lmx = Math.max(1, ...lw.map(x => x || 0));
    const eff = G.st.spent ? Math.round(total / G.st.spent) : 0;
    return `<details class="stats"><summary>📊 Stats</summary>
      <h4>Damage by tower</h4>${rows.map(r => `<div class="bar"><img src="${ART.icon("t", r.t.type)}" alt=""><span>${nameOf(TOWERS[r.t.type])}${r.t.level ? " L" + r.t.level : ""}</span><i style="width:${Math.round(r.d / mx * 100)}%"></i><b>${Math.round(r.d / total * 100)}%</b><small>${Math.round(r.d / Math.max(1, r.t.spent))} dmg/gold</small></div>`).join("") || "<p class='dim'>No towers.</p>"}
      ${G.st.r5 && (G.st.r5.orders || G.st.r5.routs || G.st.r5.elites || G.st.r5.contracts || G.st.r5.keep) ? `<p class="dim">${G.doctrine && G.doctrine !== "balanced" ? DOCTRINES[G.doctrine].icon + " " + DOCTRINES[G.doctrine].name + " · " : ""}🎖️ ${G.st.r5.orders} orders · 😱 ${G.st.r5.routs} routs · ⭐ ${G.st.r5.elites} elites · 📜 ${G.st.r5.contracts} contracts · 🏰 ${G.st.r5.keep} keep upgrades</p>` : ""}
      ${G.st.dmgBy.hero ? `<p class="dim">Hero: ${Math.round(G.st.dmgBy.hero / total * 100)}% of all damage.</p>` : ""}
      <h4>Lives lost by wave</h4><div class="lw">${lw.map((x, i) => `<span title="wave ${i + 1}: ${x || 0}"><i style="height:${Math.round((x || 0) / lmx * 100)}%"></i><small>${i + 1}</small></span>`).join("")}</div>
      <h4>Gold</h4><p>Earned ${Math.round(G.st.earned)} · spent ${Math.round(G.st.spent)} · ${eff} damage per gold spent · ${G.st.kills} knocked out</p></details>`;
  }

  // ---------- VERSUS ----------
  function vsStart(G) {
    G.vs = { ai: G.opts.ai || "rusher", income: 45, queued: [], incoming: [], log: [], rival: { lives: 20, gold: 220, income: 45, D: 700 } };
    const pill = $("vsPill"); pill.style.display = ""; $("vsBtn").style.display = "";
  }
  function vsHud(G) {
    const v = G.vs, r = v.rival;
    $("vsPill").innerHTML = `${AIS[v.ai].icon} ❤️ ${Math.max(0, r.lives)} · you +${v.income}/wave`;
    const box = $("vsPanel"); if (!box.classList.contains("on")) return;
    box.querySelectorAll("button[data-i]").forEach(b => { const s = SENDS[+b.dataset.i]; b.classList.toggle("poor", G.gold < s.cost); });
    const q = {}; v.queued.forEach(x => q[x.t] = (q[x.t] || 0) + 1); $("vsQueue").textContent = Object.keys(q).length ? "Ready to send: " + Object.entries(q).map(([t, n]) => n + "× " + nameOf(ENEMIES[t])).join(", ") : "Nothing queued — sends go out when the next wave starts.";
  }
  function vsPanel() {
    const G = window.__lk && __lk.G; if (!G || !G.vs) return;
    const box = $("vsPanel"); if (box.classList.contains("on")) { box.classList.remove("on"); return; }
    const v = G.vs, r = v.rival; $("plan").classList.remove("on");
    box.innerHTML = `<div class="hd"><b>⚔️ Send to ${AIS[v.ai].icon} ${AIS[v.ai].name}</b><button class="x" onclick="vsPanel()">×</button></div>
      <p class="dim">Each send costs gold now and adds to your income every wave.</p>
      <div class="sends">${SENDS.map((s, i) => `<button data-i="${i}" onclick="vsSend(${i})"><img src="${ART.icon("e", s.t)}" alt=""><b>${nameOf(ENEMIES[s.t])}</b><small>🪙${s.cost} · +${s.inc}/wave</small></button>`).join("")}</div>
      <p id="vsQueue"></p><div class="vlog">${v.log.slice(-4).map(l => `<p>${l}</p>`).join("")}</div>`;
    box.classList.add("on"); vsHud(G);
  }
  window.vsPanel = vsPanel;
  window.vsSend = i => { const G = __lk.G, s = SENDS[i]; if (!G || !G.vs || G.over) return; if (G.gold < s.cost) { toast("Not enough gold"); SND.no(); return; } G.gold -= s.cost; G.st.spent += s.cost; G.vs.queued.push({ t: s.t }); G.vs.income += s.inc; SND.coin(); updateHud(); vsHud(G); };
  const hpOf = (t, hpMul) => ENEMIES[t].hp * (ENEMIES[t].boss ? Math.pow(hpMul, 0.75) : hpMul);
  function vsTurn(G) {
    const v = G.vs, r = v.rival, w = G.wave, wv = waveAt(w) || { groups: [], hpMul: 1 };
    if (w > 0) { G.gold += v.income; G.st.earned += v.income; floatText(160, 92, "+" + v.income + " income", "#ffd34d"); }
    // the rival earns, then spends by personality
    r.gold += r.income + 30 + w * 6;
    const late = w >= ({ rusher: 0, turtle: 9, greedy: 7 })[v.ai];
    const share = v.ai === "rusher" ? { def: 0.4, send: 0.6, eco: 0 } : v.ai === "turtle" ? (late ? { def: 0.45, send: 0.55, eco: 0 } : { def: 0.9, send: 0.1, eco: 0 }) : (late ? { def: 0.4, send: 0.6, eco: 0 } : { def: 0.35, send: 0.05, eco: 0.6 });
    const budget = r.gold; r.D += budget * share.def * 9; r.income += Math.round(budget * share.eco * 0.12);
    let sendGold = budget * share.send; const sent = {};
    const pool = SENDS.filter(s => s.t !== "boss" || (late && w >= 8));
    while (sendGold >= 12) { const opts = pool.filter(s => s.cost <= sendGold); if (!opts.length) break; const s = opts[Math.floor(((w * 7 + sendGold) % 97) / 97 * opts.length)] || opts[0]; sendGold -= s.cost; sent[s.t] = (sent[s.t] || 0) + 1; r.income += s.inc; }
    r.gold = sendGold;
    for (const t in sent) v.incoming.push({ t, n: sent[t] });
    if (Object.keys(sent).length) v.log.push(`${AIS[v.ai].icon} sent ${Object.entries(sent).map(([t, n]) => n + "× " + nameOf(ENEMIES[t])).join(", ")}`);
    // your sends + the neutral wave hit the rival's defence
    let hp = wv.groups.reduce((a, g) => a + g.n * hpOf(g.t, wv.hpMul), 0);
    hp += v.queued.reduce((a, q) => a + hpOf(q.t, wv.hpMul) * 1.15, 0);
    const leak = Math.max(0, hp - r.D * (1 + 0.04 * w)), lost = Math.min(10, Math.ceil(leak / 180));
    if (v.queued.length || lost) v.log.push(lost ? `💥 ${lost} got through the rival's defence!` : "🛡️ The rival held.");
    r.lives -= lost; v.queued = [];
    if (lost) floatText(W - 160, 92, "Rival −" + lost + " ❤", "#7fd36b");
    if ($("vsPanel").classList.contains("on")) { $("vsPanel").classList.remove("on"); vsPanel(); }
    if (r.lives <= 0) setTimeout(() => { if (G === __lk.G && !G.over) endGame(true); }, 50);
  }

  // ---------- EXPEDITION ----------
  function expNew(hero, fixedSeed) {
    const seed = fixedSeed || Date.now() % 100000, R = rnd(seed), used = new Set(), maps = [];
    for (let i = 0; i < EXP_LEN; i++) {
      const want = i * 0.65, c = EXP_POOL.filter(m => !used.has(m)).sort((a, b) => Math.abs(MAPS[a].lvl - want) - Math.abs(MAPS[b].lvl - want)).slice(0, 3);
      const m = c[Math.floor(R() * c.length)]; used.add(m); maps.push(m);
    }
    S().exp = { stage: 0, lives: 25, loadout: ["bolt", "boom", "frost", "sky"], relics: [], coins: 60, seed, maps, hero: hero || "knight", purse: 0, sharp: 0, vets: false, curse: 0, mercs: false };
    META.write(); expGo();
  }
  function expStageWaves(mi, stage) {
    const off = Math.round(stage * 0.6), out = [], bossStage = stage === 3 || stage === EXP_LEN - 1;
    for (let w = 0; w < 5; w++) {
      const wv = waveFor(mi, off + w, 99); wv.groups = wv.groups.filter(g => !ENEMIES[g.t].boss);
      if (w === 4 && bossStage) wv.groups.push({ t: stage === EXP_LEN - 1 ? (MAPS[mi].bossType || "boss") : "boss", n: 1, p: 0 });
      out.push(wv);
    }
    return out;
  }
  function expGo() {
    const e = S().exp; if (!e) return; closeModal();
    const mi = e.maps[e.stage];
    newGame(mi, { mode: "expedition", hero: e.hero, relics: e.relics, exp: Object.assign({}, e, { waves: expStageWaves(mi, e.stage) }), diff: "normal" });
    e.mercs = false; META.write();
  }
  function expOverview(title, body) {
    const e = S().exp;
    return `<h2>${title}</h2><p class="dim">Map ${Math.min(e.stage + 1, EXP_LEN)} of ${EXP_LEN} · ❤️ ${e.lives} · 🪙 ${e.coins} coins</p>
      <div class="trail">${e.maps.map((m, i) => `<span class="${i < e.stage ? "done" : i === e.stage ? "now" : ""}">${i < e.stage ? "✔" : i + 1}<small>${nameOf(MAPS[m])}</small></span>`).join("")}</div>
      ${e.relics.length ? `<p>${e.relics.map(r => `<span class="side" title="${RELICS[r].say}">${RELICS[r].icon} ${RELICS[r].name}</span>`).join("")}</p>` : ""}${body}`;
  }
  function expRewards() {
    const e = S().exp, R = rnd(e.seed + e.stage * 31), opts = [];
    const relics = Object.keys(RELICS).filter(r => !e.relics.includes(r)), towers = TOWER_ORDER.filter(t => !e.loadout.includes(t) && !["lookout", "generator"].includes(t)), ups = Object.keys(EXP_UPGRADES).filter(u => !(u === "vets" && e.vets));
    const pick = a => a.splice(Math.floor(R() * a.length), 1)[0];
    if (relics.length) opts.push({ k: "relic", v: pick(relics) });
    const nextMi = e.maps[e.stage], needEye = nextMi != null && expStageWaves(nextMi, e.stage).some(wv => wv.groups.some(g => ENEMIES[g.t].stealth));
    if (needEye && !e.loadout.includes("beacon") && towers.includes("beacon")) { towers.splice(towers.indexOf("beacon"), 1); opts.push({ k: "tower", v: "beacon", hint: "You'll need it: hidden enemies ahead!" }); }
    else if (towers.length) opts.push({ k: "tower", v: pick(towers) });
    if (ups.length) opts.push({ k: "up", v: pick(ups) });
    while (opts.length < 3 && relics.length) opts.push({ k: "relic", v: pick(relics) });
    return opts;
  }
  function expAfterWin(G) {
    const e = S().exp; e.lives = G.lives + 3; e.coins += 40 + Math.floor(Math.max(0, G.gold) * 0.1); e.stage++; if (e.curse > 0) e.curse--;
    if (e.stage >= EXP_LEN) { S().expBest = Math.max(S().expBest || 0, EXP_LEN); S().expWins = (S().expWins || 0) + 1; META.ach("expWin"); const done = e; S().exp = null; META.write();
      return modal(`<h2>🧭 Expedition complete!</h2><p>You crossed all ${EXP_LEN} maps with ❤️ ${done.lives} left and ${done.relics.length} relics.</p><div class="row"><button class="big" onclick="closeModal();openMaps()">🗺️ World map</button></div>`); }
    S().expBest = Math.max(S().expBest || 0, e.stage); META.write();
    const opts = expRewards(); S().expOpts = opts; META.write();
    modal(expOverview("🏆 Map cleared — pick a reward", `<div class="rewards">${opts.map((o, i) => { const d = o.k === "relic" ? RELICS[o.v] : o.k === "up" ? EXP_UPGRADES[o.v] : { icon: "", name: "New tower: " + nameOf(TOWERS[o.v]), say: TOWERS[o.v].role }; return `<button onclick="expPick(${i})">${o.k === "tower" ? `<img src="${ART.icon("t", o.v)}" alt="">` : `<span class="ic">${d.icon}</span>`}<b>${d.name}</b><small>${d.say}${o.hint ? " <b>" + o.hint + "</b>" : ""}</small><em>${o.k === "relic" ? "Relic" : o.k === "up" ? "Upgrade" : "Tower"}</em></button>`; }).join("")}</div>`), "wide");
  }
  window.expPick = i => {
    const e = S().exp, o = (S().expOpts || [])[i]; if (!e || !o) return;
    if (o.k === "relic") { e.relics.push(o.v); if (o.v === "glass") e.lives = Math.max(1, e.lives - 5); if (o.v === "stone") e.lives += 6; }
    if (o.k === "tower") e.loadout.push(o.v);
    if (o.k === "up") { if (o.v === "sharp") e.sharp++; if (o.v === "purse") e.purse += 60; if (o.v === "vets") e.vets = true; if (o.v === "medic") e.lives += 4; }
    S().expOpts = null; META.write(); SND.up();
    if (e.stage % 2 === 0) return expEvent();
    expNext();
  };
  function expNext() { modal(expOverview("🧭 Onward", `<p>Next: <b>${nameOf(MAPS[S().exp.maps[S().exp.stage]])}</b> — ${MAPS[S().exp.maps[S().exp.stage]].say}</p><div class="row"><button class="big" onclick="expGo()">Go ▶</button></div>`)); }
  window.expGo = expGo;
  function expEvent() {
    const e = S().exp, R = rnd(e.seed + e.stage * 97), keys = Object.keys(EXP_EVENTS), k = keys[Math.floor(R() * keys.length)], ev = EXP_EVENTS[k];
    const relicsLeft = Object.keys(RELICS).filter(r => !e.relics.includes(r)); S().expEv = { k, relic: relicsLeft[Math.floor(R() * relicsLeft.length)] }; META.write();
    const rl = S().expEv.relic ? RELICS[S().expEv.relic] : null;
    modal(expOverview(`${ev.icon} ${ev.name}`, `<p>${ev.say}</p>${rl && (k === "merchant" || k === "cursed") ? `<p class="side">${rl.icon} <b>${rl.name}</b>: ${rl.say}</p>` : ""}
      <div class="row"><button class="big" onclick="expEvt(1)">${k === "merchant" ? "Buy (120 coins)" : k === "cursed" ? "Take it" : k === "mercs" ? "Hire (80 coins)" : "Drink"}</button><button onclick="expEvt(0)">Walk on</button></div>`));
  }
  window.expEvt = yes => {
    const e = S().exp, ev = S().expEv;
    if (yes && ev) {
      if (ev.k === "merchant") { if (e.coins < 120) { toast("Not enough coins"); return; } e.coins -= 120; if (ev.relic) e.relics.push(ev.relic); }
      if (ev.k === "cursed") { if (ev.relic) e.relics.push(ev.relic); e.curse = 2; }
      if (ev.k === "mercs") { if (e.coins < 80) { toast("Not enough coins"); return; } e.coins -= 80; e.mercs = true; }
      if (ev.k === "spring") e.lives += 3;
      if (ev.relic && (ev.k === "merchant" || ev.k === "cursed")) { if (ev.relic === "glass") e.lives = Math.max(1, e.lives - 5); if (ev.relic === "stone") e.lives += 6; }
    }
    S().expEv = null; META.write(); expNext();
  };
  function expLost(G) {
    const e = S().exp || G.opts.exp; if (!e.maps || !e.maps.length) e.maps = [G.mi]; S().expBest = Math.max(S().expBest || 0, e.stage); S().exp = null; META.write();
    modal(`<h2>💀 Expedition over</h2><p>You fell on map ${e.stage + 1} of ${EXP_LEN} (${nameOf(MAPS[e.maps[e.stage]])}). Best run: ${S().expBest} maps.</p>${statsHtml(G)}<div class="row"><button class="big" onclick="startExpedition()">🧭 New expedition</button><button onclick="closeModal();openMaps()">🗺️ World map</button></div>`, "wide");
  }
  window.startExpedition = () => {
    if (S().exp && S().exp.stage > 0) return modal(expOverview("🧭 Expedition", `<p>You have a run in progress.</p><div class="row"><button class="big" onclick="expResume()">Continue ▶</button><button onclick="expAbandon()">Start over</button></div>`));
    modal(`<h2>🧭 Expedition</h2><p class="dim">8 short maps (5 waves each). Lives carry over (+3 after each map). After each map pick a reward; sometimes something happens on the road. Best run: ${S().expBest || 0} maps.</p>
      <h3>Hero</h3><div class="heroes">${Object.keys(HEROES).map(id => `<button class="hc" onclick="expNewGo('${id}')"><img src="art/hero_${id}_${theme()}.png" alt=""><b>${nameOf(HEROES[id])}</b><small>${HEROES[id].role}</small></button>`).join("")}</div>`, "wide");
  };
  window.expResume = () => { if (S().expOpts) { const G = { lives: S().exp.lives, gold: 0 }; return expAfterWinShowOnly(); } expNext(); };
  function expAfterWinShowOnly() { const opts = S().expOpts; modal(expOverview("🏆 Pick a reward", `<div class="rewards">${opts.map((o, i) => { const d = o.k === "relic" ? RELICS[o.v] : o.k === "up" ? EXP_UPGRADES[o.v] : { icon: "🗼", name: "New tower: " + nameOf(TOWERS[o.v]), say: TOWERS[o.v].role }; return `<button onclick="expPick(${i})"><span class="ic">${d.icon}</span><b>${d.name}</b><small>${d.say}</small></button>`; }).join("")}</div>`), "wide"); }
  window.expAbandon = () => { S().exp = null; META.write(); window.startExpedition(); };
  window.expNewGo = id => expNew(id);

  // ---------- PUZZLES ----------
  window.openPuzzles = () => {
    const got = S().puzzles || {};
    modal(`<h2>🧩 Puzzles <small>${Object.keys(got).length}/${PUZZLES.length} solved</small></h2><p class="dim">Fixed gold, fixed pieces, one fight. ⭐ win · ⭐ use ${"≤"} par towers · ⭐ no leaks.</p>
      <div class="puz">${PUZZLES.map(p => `<button onclick="startPuzzle(${p.id})"><b>${p.id}. ${p.name}</b><small>${p.say}</small><span>${"⭐".repeat(got[p.id] || 0)}${"☆".repeat(3 - (got[p.id] || 0))}</span><em>${Object.entries(p.pieces).map(([k, n]) => n + "× " + nameOf(TOWERS[k])).join(" · ")}</em></button>`).join("")}</div>`, "wide");
  };
  window.startPuzzle = id => { const p = PUZZLES.find(q => q.id === id); closeModal(); newGame(p.map, { mode: "puzzle", puzzle: p }); };
  function puzzleEnd(G, won) {
    const used = G.towers.filter(t => !TOWERS[t.type].wall).length, p = G.PZ;
    let stars = 0; if (won) stars = 1 + (used <= p.par ? 1 : 0) + (G.lives >= 3 ? 1 : 0);
    S().puzzles = S().puzzles || {}; if (stars > (S().puzzles[p.id] || 0)) S().puzzles[p.id] = stars;
    const n = Object.keys(S().puzzles).length; if (n >= 5) META.ach("puz5"); if (n >= PUZZLES.length) META.ach("puzAll"); META.write();
    const nxt = PUZZLES.find(q => q.id === p.id + 1);
    $("end").innerHTML = `<div class="card"><h2>${won ? "🧩 Solved!" : "Not quite…"}</h2><div class="stars">${won ? "⭐".repeat(stars) + "☆".repeat(3 - stars) : "💔"}</div>
      <p>${won ? `Towers used: ${used} (par ${p.par}) · lives ${G.lives}/3` : "Try a different layout — or a different aim."}</p>${statsHtml(G)}
      <div class="row"><button onclick="startPuzzle(${p.id})">↻ Retry</button>${won && nxt ? `<button class="go" onclick="startPuzzle(${nxt.id})">Next puzzle ▶</button>` : ""}<button onclick="openMaps();openPuzzles()">🧩 All puzzles</button></div></div>`;
    $("end").classList.add("on");
  }

  // ---------- VERSUS start screen ----------
  window.openVersus = () => {
    const maps = MAPS.map((M, i) => i).filter(i => !MAPS[i].maze && !MAPS[i].obj && (S().stars[i] > 0 || i === 0)), vs = S().vs || {};
    modal(`<h2>⚔️ Versus</h2><p class="dim">You and a computer rival each defend — and send enemies at each other. Sends cost gold now but raise your income for the rest of the game. ${VS_WAVES} waves; if both keeps stand, more lives wins.</p>
      <h3>Rival</h3><div class="heroes">${Object.entries(AIS).map(([k, a]) => `<button class="hc vsai" data-ai="${k}" onclick="vsPick('${k}')"><span class="ic">${a.icon}</span><b>${a.name}</b><small>${a.say}</small><small>${vs[k] ? "✔ beaten " + vs[k] + "×" : ""}</small></button>`).join("")}</div>
      <h3>Map</h3><select id="vsMap">${maps.map(i => `<option value="${i}">${nameOf(MAPS[i])}</option>`).join("")}</select>`);
  };
  window.vsPick = (ai, m) => { const mi = m != null ? m : +$("vsMap").value; closeModal(); newGame(mi, { mode: "versus", ai, hero: S().hero || "knight", loadout: (S().loadout.last || null) }); };
  function vsEnd(G, survived) {
    const r = G.vs.rival, win = r.lives <= 0 || (survived && G.lives >= r.lives);
    if (win) { S().vs = S().vs || {}; S().vs[G.vs.ai] = (S().vs[G.vs.ai] || 0) + 1; META.ach("vsWin"); if (Object.keys(AIS).every(k => S().vs[k])) META.ach("vsAll"); META.write(); }
    $("end").innerHTML = `<div class="card"><h2>${win ? "⚔️ You beat the " + AIS[G.vs.ai].name + "!" : "⚔️ The " + AIS[G.vs.ai].name + " won"}</h2>
      <p>Your lives ${G.lives} · rival lives ${Math.max(0, r.lives)} · your income ${G.vs.income}/wave</p>${statsHtml(G)}
      <div class="row"><button onclick="vsPick('${G.vs.ai}', ${G.mi})">↻ Rematch</button><button onclick="openMaps();openVersus()">⚔️ Versus</button><button onclick="openMaps()">🗺️ Maps</button></div></div>`;
    $("end").classList.add("on"); G.vs.result = win ? "win" : "lose";
  }
  function end(G, won) {
    $("vsPanel").classList.remove("on");
    if (G.PZ) return puzzleEnd(G, won);
    if (G.vs) return vsEnd(G, won);
    if (G.opts.exp) { if (won) return expAfterWin(G); return expLost(G); }
  }
  const modal = (html, cls) => { const m = $("modal"); m.innerHTML = `<div class="card ${cls || ""}"><button class="x mx" onclick="closeModal()">×</button>${html}</div>`; m.classList.add("on"); };
  $("vsBtn").onclick = () => vsPanel();
  return { tip, tipsFor, statsHtml, vsStart, vsHud, vsTurn, end, expNew };
})();
