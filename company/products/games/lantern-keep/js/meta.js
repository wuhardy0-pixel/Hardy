// Lantern Keep — everything between maps: saving, map screen, before-map setup (hero, blessings, mode, difficulty),
// research, hero skill trees, achievements, endless leaderboard, the guide, and the look switch.
"use strict";
const META = (() => {
  const KEY = "lk.save.v4";
  const fresh = () => ({ v: 4, stars: Array(MAPS.length).fill(0), unlocked: 1, wins: 0, hint: 0, spent: 0,
    research: { arch: 0, alch: 0, arca: 0, logi: 0 }, hero: "knight", heroes: { knight: { won: 0, sk: [0, 0, 0] }, mage: { won: 0, sk: [0, 0, 0] }, ranger: { won: 0, sk: [0, 0, 0] } },
    badges: {}, ach: {}, totals: { kills: 0, built: 0, bosses: 0, powers: 0 }, diff: "normal", board: [], lastName: "", blessings: [],
    settings: { plan: true, advisor: true }, world: { threat: {}, fallen: {} }, side: {}, loadout: {}, sel: 0, tips: {}, puzzles: {}, exp: null, expBest: 0, expWins: 0, vs: {} });
  let save = fresh();
  try {
    const s4 = JSON.parse(localStorage.getItem(KEY) || "null"), s3 = JSON.parse(localStorage.getItem("lk.save.v3") || "null"), s2 = JSON.parse(localStorage.getItem("lk.save.v2") || "null"), s1 = JSON.parse(localStorage.getItem("lk.save.v1") || "null");
    if (s4 && (s4.v === 4 || s4.v === 3)) save = Object.assign(fresh(), s4, { v: 4 }); // v:3 here = a new player's save from before 2026-12-05 (fresh() was stamped 3)
    else if (s3 && s3.v === 3) save = Object.assign(fresh(), s3, { v: 4 });
    else if (s2 && s2.v === 2) save = Object.assign(fresh(), s2, { v: 4, settings: { plan: true, advisor: true }, world: { threat: {}, fallen: {} }, side: {}, loadout: {} });
    else if (s1 && Array.isArray(s1.stars)) { s1.stars.forEach((v, i) => save.stars[i] = v || 0); save.wins = s1.wins || 0; save.hint = s1.hint || 0; }
    while (save.stars.length < MAPS.length) save.stars.push(0);
    save.settings = Object.assign({ plan: true, advisor: true }, save.settings || {}); save.world = Object.assign({ threat: {}, fallen: {} }, save.world || {});
  } catch (e) {}
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  setInterval(write, 10000);

  const badgeCount = () => Object.values(save.badges).reduce((a, b) => a + ["noup", "iron", "limit"].filter(k => b[k]).length, 0);
  const sideCount = () => Object.values(save.side).reduce((a, b) => a + Object.keys(b).length, 0);
  const starsTotal = () => save.stars.reduce((a, b) => a + (b || 0), 0) + badgeCount() + sideCount();
  const wonCount = () => save.stars.filter(x => x > 0).length;
  const neigh = mi => WORLD.edges.filter(e => e.includes(mi)).map(e => e[0] === mi ? e[1] : e[0]);
  const avail = mi => mi === 0 || save.stars[mi] > 0 || neigh(mi).some(n => save.stars[n] > 0);
  const threatOf = mi => Math.min(4, (save.world.threat[mi] || 0) + neigh(mi).filter(n => save.world.fallen[n]).length);
  const starsFree = () => starsTotal() - save.spent;
  const research = () => Object.assign({}, save.research);
  const heroPts = id => 1 + (save.heroes[id].won || 0);
  const heroSkills = id => save.heroes[id].sk.slice();
  function towersUnlocked() { const s = new Set(BASE_TOWERS), n = wonCount(); for (const [k, list] of UNLOCK_BY_WINS) if (n >= k) list.forEach(t => s.add(t)); return TOWER_ORDER.filter(t => s.has(t)); }
  function ach(id) {
    if (save.ach[id]) return; const A = ACHIEVEMENTS.find(a => a.id === id); if (!A) return;
    save.ach[id] = Date.now(); write();
    const el = document.getElementById("achToast"); el.innerHTML = `<b>${A.icon} ${A.name}</b><small>${A.say}</small>`; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 3200);
    try { tone(880, 0.12, "triangle", 0.06); setTimeout(() => tone(1320, 0.25, "triangle", 0.06), 110); } catch (e) {}
  }
  function finishMap(G, won, side) {
    const notes = []; let stars = 0;
    if (!G.endless && G.opts.mode !== "endless") {
      if (won) {
        const frac = G.keeps ? Math.min(...G.keeps.map(k => k.lives / k.max)) : G.lives / G.livesMax;
        stars = G.opts.challenge === "iron" ? 3 : frac >= 0.9 ? 3 : frac >= 0.5 ? 2 : 1;
        const before = towersUnlocked();
        if (stars > save.stars[G.mi]) { notes.push(`+${stars - save.stars[G.mi]} ⭐ to spend on research`); save.stars[G.mi] = stars; }
        save.wins++;
        save.heroes[G.opts.hero].won++; notes.push(`${nameOf(HEROES[G.opts.hero])} earned a skill point`);
        const b = save.badges[G.mi] = save.badges[G.mi] || {};
        if (G.opts.challenge !== "none" && !b[G.opts.challenge]) { b[G.opts.challenge] = 1; notes.push(`${CHALLENGES[G.opts.challenge].name} badge: +1 ⭐`); ach(G.opts.challenge); }
        if (G.opts.diff === "hard" && !b.hard) { b.hard = 1; notes.push("🔥 Hard badge"); }
        if (G.opts.diff === "hard") ach("hard");
        const sd = save.side[G.mi] = save.side[G.mi] || {};
        for (const id in side || {}) if (side[id] && !sd[id]) { sd[id] = 1; notes.push(`📜 ${SIDE[id]}: +1 ⭐`); }
        if (sideCount() >= 10) ach("side");
        // the world map: this region is safe again; regions you didn't defend get more dangerous
        const wasFallen = save.world.fallen[G.mi]; save.world.fallen[G.mi] = false; save.world.threat[G.mi] = 0;
        if (wasFallen) notes.push("🏳️ Region taken back!");
        for (const k of Object.keys(WORLD.pos).map(Number)) if (k !== G.mi && avail(k) && !(save.stars[k] > 0)) save.world.threat[k] = Math.min(3, (save.world.threat[k] || 0) + 1);
        const now = towersUnlocked().filter(t => !before.includes(t)); if (now.length) notes.push("New towers: " + now.map(t => nameOf(TOWERS[t])).join(", ") + "!");
        ach("first"); if (stars === 3) ach("three");
        const n = wonCount(); if (n >= 4) ach("half"); if (n >= 8) ach("all"); if (n >= MAPS.length) ach("world");
      } else {
        save.world.fallen[G.mi] = true;
        for (const k of neigh(G.mi)) if (!(save.stars[k] > 0)) save.world.threat[k] = Math.min(3, (save.world.threat[k] || 0) + 1);
        notes.push("💀 This region has fallen — the regions next to it get more dangerous until you win it back.");
      }
    }
    write(); return { stars, notes };
  }
  // ---- endless leaderboard (kept in this browser) ----
  function addScore(G, name) { save.lastName = name; save.board.push({ name, map: G.mi, wave: G.wave, diff: G.opts.diff, hero: G.opts.hero, date: new Date().toISOString().slice(0, 10) }); save.board.sort((a, b) => b.wave - a.wave); save.board = save.board.slice(0, 50); write(); }
  function boardHtml(mi) {
    const rows = save.board.filter(r => mi == null || r.map === mi).slice(0, 10);
    if (!rows.length) return "<p class='dim'>No scores yet.</p>";
    return `<ol class="board">${rows.map(r => `<li><b>${r.name.replace(/</g, "")}</b> — wave ${r.wave} <small>${nameOf(MAPS[r.map])} · ${DIFFS[r.diff].name} · ${nameOf(HEROES[r.hero])} · ${r.date}</small></li>`).join("")}</ol>`;
  }

  // ---- screens ----
  const modal = (html, cls) => { const m = $("modal"); m.innerHTML = `<div class="card ${cls || ""}"><button class="x mx" onclick="closeModal()">×</button>${html}</div>`; m.classList.add("on"); };
  window.closeModal = () => $("modal").classList.remove("on");
  function buildMaps() {
    const box = $("mapList"); box.innerHTML = "";
    const world = document.createElement("div"); world.id = "world";
    const P = WORLD.pos;
    let svg = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">`;
    for (const [a, b] of WORLD.edges) { const open = save.stars[a] > 0 || save.stars[b] > 0; svg += `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" class="${open ? "open" : ""}"/>`; }
    world.innerHTML = svg + "</svg>";
    for (const k of Object.keys(P).map(Number)) {
      const M = MAPS[k], ok = avail(k), won = save.stars[k] > 0, th = threatOf(k), b = document.createElement("button");
      b.className = "node mapc" + (ok ? "" : " locked") + (won ? " won" : "") + (save.world.fallen[k] ? " fallen" : "") + (save.sel === k ? " on" : "");
      b.style.left = P[k][0] + "%"; b.style.top = P[k][1] + "%"; b.dataset.m = k;
      b.innerHTML = `<span class="th" style="background-image:url(${ART.thumb(k)})">${ok ? "" : "🔒"}${save.world.fallen[k] ? "💀" : ""}</span><b>${nameOf(M)}</b><span class="st">${"⭐".repeat(save.stars[k] || 0)}${"☆".repeat(3 - (save.stars[k] || 0))}${th ? " " + "🔥".repeat(th) : ""}</span>`;
      b.onclick = () => { save.sel = k; write(); buildMaps(); };
      world.appendChild(b);
    }
    box.appendChild(world);
    const info = document.createElement("div"); info.id = "nodeInfo"; box.appendChild(info);
    nodeInfo(save.sel || 0);
    $("totalStars").textContent = starsFree() + " ⭐ to spend · " + starsTotal() + " earned";
    document.querySelectorAll("#diffSel button").forEach(b => b.classList.toggle("on", b.dataset.d === save.diff));
  }
  function mixHtml(mi) {
    const { c, n } = enemyMix(mi), top = Object.entries(c).filter(([k]) => k !== "mini").sort((a, b) => b[1] - a[1]);
    const flags = [];
    const share = ks => ks.reduce((a, k) => a + (c[k] || 0), 0) / n;
    if (share(["flyer", "carrier"]) > 0.08) flags.push("✈️ many flyers"); if (share(["armor", "ram", "general"]) > 0.08) flags.push("🛡️ armour");
    if (c.stealth) flags.push("👻 hidden"); if (share(["drummer", "aegis", "general", "healer"]) > 0.06) flags.push("👑 commanders/healers"); if (c.burrow) flags.push("🕳️ diggers"); if (c.ram) flags.push("🪵 rams");
    return `<div class="mix">${top.slice(0, 7).map(([k, v]) => `<span title="${nameOf(ENEMIES[k])}"><img src="${ART.icon("e", k)}" alt="">${Math.round(v / n * 100)}%</span>`).join("")}</div><small>${flags.join(" · ")}</small>`;
  }
  function nodeInfo(k) {
    const M = MAPS[k], ok = avail(k), th = threatOf(k), sd = save.side[k] || {}, el = $("nodeInfo");
    const objective = M.obj === "keeps" ? "🏰🏰 Hold both keeps" : M.obj === "caravan" ? "🛻 Protect the caravan" : M.obj === "shrines" ? "⛩️ Claim shrines with your hero" : M.maze ? "🧱 Build the path yourself" : "🛡️ Survive";
    el.innerHTML = `<h3>${nameOf(M)} ${"⭐".repeat(save.stars[k] || 0)}</h3><p class="dim">${M.say} · ${M.waves} waves</p>
      <p>${objective}${th ? ` · <b class="warn">${"🔥".repeat(th)} threat: enemies +${th * 10}% health</b>` : ""}${save.world.fallen[k] ? " · <b class='warn'>💀 fallen</b>" : ""}</p>
      <p><b>Enemy mix</b></p>${mixHtml(k)}
      <p><b>Side objectives</b> ${(M.side || []).map(id => `<span class="side">${sd[id] ? "⭐" : "☆"} ${SIDE[id]}</span>`).join("")}</p>
      ${ok ? `<button class="big" onclick="openPrep(${k})">Defend ▶</button>` : `<p class="dim">🔒 Win a region next to it first.</p>`}`;
  }
  let prep = null;
  window.openPrep = mi => {
    $("end").classList.remove("on");
    const un = towersUnlocked();
    prep = { mi, hero: save.hero, blessings: (save.blessings || []).slice(), mode: "campaign", challenge: "none", loadout: (save.loadout[mi] || save.loadout.last || un).filter(t => un.includes(t)).slice(0, LOADOUT_SIZE) };
    if (!prep.loadout.length) prep.loadout = un.slice(0, LOADOUT_SIZE);
    drawPrep();
  };
  const maxBless = () => save.research.logi >= 3 ? 3 : 2;
  function drawPrep() {
    const M = MAPS[prep.mi], won = save.stars[prep.mi] > 0;
    prep.blessings = prep.blessings.slice(0, maxBless());
    const un = towersUnlocked(), th = threatOf(prep.mi);
    modal(`<h2>${nameOf(M)}</h2><p class="dim">${M.say}${th ? ` · <b class="warn">${"🔥".repeat(th)} enemies +${th * 10}% health</b>` : ""}</p>
      <h3>Enemy mix</h3>${mixHtml(prep.mi)}
      <h3>Towers <small>pick up to ${LOADOUT_SIZE} of ${un.length} — ${prep.loadout.length} chosen</small></h3><div class="cards">${un.map(t => `<button class="card2${prep.loadout.includes(t) ? " on" : ""}" onclick="prepTower('${t}')" title="${TOWERS[t].role}"><img src="${ART.icon("t", t)}" alt=""><b>${nameOf(TOWERS[t])}</b><small>${TOWERS[t].dt ? DTYPES[TOWERS[t].dt].icon + " " : ""}${TOWERS[t].role}</small></button>`).join("")}</div>
      <h3>Hero</h3><div class="heroes">${Object.keys(HEROES).map(id => `<button class="hc${prep.hero === id ? " on" : ""}" onclick="prepSet('hero','${id}')"><img src="art/hero_${id}_${theme()}.png" alt=""><b>${nameOf(HEROES[id])}</b><small>${HEROES[id].role}</small></button>`).join("")}</div>
      ${docOk() ? `<h3>Doctrine <small>one rule for all your towers this map</small></h3><div class="bless doc">${Object.entries(DOCTRINES).map(([k, d]) => `<button class="${(save.doctrine || "balanced") === k ? "on" : ""}" onclick="prepDoc('${k}')"><span>${d.icon}</span><b>${d.name}</b><small>${d.say}</small></button>`).join("")}</div>` : ""}
      <h3>Blessings <small>pick ${maxBless()}</small></h3><div class="bless">${BLESSINGS.map(b => `<button class="${prep.blessings.includes(b.id) ? "on" : ""}" onclick="prepBless('${b.id}')"><span>${b.icon}</span><b>${b.name}</b><small>${b.say}</small></button>`).join("")}</div>
      <h3>Mode</h3><div class="seg"><button class="${prep.mode === "campaign" ? "on" : ""}" onclick="prepSet('mode','campaign')">Campaign</button><button class="${prep.mode === "endless" ? "on" : ""}" ${won ? "" : "disabled title='Win this map first'"} onclick="prepSet('mode','endless')">♾️ Endless${won ? "" : " 🔒"}</button></div>
      ${prep.mode === "campaign" ? `<div class="seg wrap">${Object.entries(CHALLENGES).map(([k, c]) => `<button class="${prep.challenge === k ? "on" : ""}" onclick="prepSet('challenge','${k}')" title="${c.say}">${c.name}</button>`).join("")}</div><p class="dim">${CHALLENGES[prep.challenge].say}</p>` : `<p class="dim">Waves never stop. How far can you get? Scores go on this browser's leaderboard.</p>`}
      <h3>Difficulty</h3><div class="seg">${Object.entries(DIFFS).map(([k, d]) => `<button class="${save.diff === k ? "on" : ""}" onclick="prepDiff('${k}')">${d.name}</button>`).join("")}</div>
      <h3>Help</h3><div class="seg wrap"><button class="${save.settings.plan ? "on" : ""}" onclick="prepToggle('plan')">🧭 Planning pause between waves</button><button class="${save.settings.advisor ? "on" : ""}" onclick="prepToggle('advisor')">🦉 Advisor tips</button></div>
      <div class="row"><button class="big" onclick="prepGo()">Start ▶</button></div>`, "prep wide");
  }
  window.prepSet = (k, v) => { prep[k] = v; drawPrep(); };
  window.prepTower = t => { const l = prep.loadout, i = l.indexOf(t); if (i >= 0) l.splice(i, 1); else { if (l.length >= LOADOUT_SIZE) { toast("Loadout is full — tap one to remove it"); SND.no(); return; } l.push(t); } drawPrep(); };
  const docOk = () => (save.stars || []).filter(x => x > 0).length >= 2;
  window.prepDoc = k => { save.doctrine = k; write(); drawPrep(); };
  window.prepToggle = k => { save.settings[k] = !save.settings[k]; write(); drawPrep(); };
  window.prepDiff = d => { save.diff = d; write(); drawPrep(); };
  window.prepBless = id => { const b = prep.blessings; const i = b.indexOf(id); if (i >= 0) b.splice(i, 1); else { if (b.length >= maxBless()) b.shift(); b.push(id); } drawPrep(); };
  window.prepGo = () => { if (!prep.loadout.length) { toast("Pick at least one tower"); return; } save.hero = prep.hero; save.blessings = prep.blessings.slice(); save.loadout[prep.mi] = prep.loadout.slice(); save.loadout.last = prep.loadout.slice(); write(); closeModal(); newGame(prep.mi, { hero: prep.hero, blessings: prep.blessings, diff: save.diff, mode: prep.mode, challenge: prep.mode === "endless" ? "none" : prep.challenge, loadout: prep.loadout.slice(), threat: prep.mode === "endless" ? 0 : threatOf(prep.mi), doctrine: docOk() ? save.doctrine || "balanced" : "balanced" }); };

  function openResearch() {
    modal(`<h2>🔬 Research</h2><p class="dim">Spend stars from your wins. You have <b>${starsFree()} ⭐</b>. Earn more with 3-star wins and challenge badges.</p>
      <div class="tree">${RESEARCH.map(b => `<div class="col"><h3>${b.icon} ${b.name}</h3>${b.ranks.map((r, i) => { const have = save.research[b.id] > i, next = save.research[b.id] === i; return `<button class="node${have ? " have" : ""}" ${next ? "" : "disabled"} onclick="buyResearch('${b.id}')"><b>${["I", "II", "III"][i]}</b> ${r.say}<small>${have ? "✔ learned" : r.cost + " ⭐"}</small></button>`; }).join("")}</div>`).join("")}</div>
      <div class="row"><button onclick="resetResearch()">↺ Take back all research</button></div>`, "wide");
  }
  window.buyResearch = id => { const b = RESEARCH.find(r => r.id === id), lv = save.research[id], r = b.ranks[lv]; if (!r) return; if (starsFree() < r.cost) { toast("Not enough stars"); SND.no(); return; } save.spent += r.cost; save.research[id]++; if (save.research[id] === 3) ach("research"); write(); SND.up(); openResearch(); buildMaps(); };
  window.resetResearch = () => { save.spent = 0; for (const k in save.research) save.research[k] = 0; write(); openResearch(); buildMaps(); };
  function openHeroes() {
    modal(`<h2>🦸 Heroes</h2><p class="dim">Each hero gets 1 skill point to start, plus 1 for every map won with them.</p>
      <div class="hrow">${Object.entries(HEROES).map(([id, Hd]) => { const sk = save.heroes[id].sk, used = sk.reduce((a, b) => a + b, 0), pts = heroPts(id) - used; return `<div class="hcol"><img src="art/hero_${id}_${theme()}.png" alt=""><h3>${nameOf(Hd)}</h3><small>${Hd.role} · ${DTYPES[Hd.dt].icon}</small><p><b>${pts}</b> point${pts === 1 ? "" : "s"} free</p>
        ${Hd.tree.map((br, bi) => `<div class="node2"><b>${br.name}</b> ${br.ranks.map((r, ri) => `<button class="${sk[bi] > ri ? "have" : ""}" ${sk[bi] === ri && pts > 0 ? "" : "disabled"} onclick="learn('${id}',${bi})" title="${r}">${["I", "II", "III"][ri]}</button>`).join("")}<small>${sk[bi] ? br.ranks[sk[bi] - 1] : br.ranks[0]}</small></div>`).join("")}
        <button onclick="unlearn('${id}')">↺ Reset</button></div>`; }).join("")}</div>`, "wide");
  }
  window.learn = (id, bi) => { const h = save.heroes[id], used = h.sk.reduce((a, b) => a + b, 0); if (used >= heroPts(id) || h.sk[bi] >= 3) return; h.sk[bi]++; write(); SND.up(); openHeroes(); };
  window.unlearn = id => { save.heroes[id].sk = [0, 0, 0]; write(); openHeroes(); };
  function openAchs() {
    const got = ACHIEVEMENTS.filter(a => save.ach[a.id]).length;
    modal(`<h2>🏆 Achievements <small>${got}/${ACHIEVEMENTS.length}</small></h2><div class="achs">${ACHIEVEMENTS.map(a => `<div class="ach${save.ach[a.id] ? " got" : ""}"><span>${a.icon}</span><b>${a.name}</b><small>${a.say}</small></div>`).join("")}</div>
      <p class="dim">Totals: ${save.totals.kills} knocked out · ${save.totals.built} towers built · ${save.totals.bosses || 0} bosses · ${save.totals.powers || 0} powers used</p>`, "wide");
  }
  function openBoard() { modal(`<h2>♾️ Endless leaderboard</h2><p class="dim">Best runs in this browser.</p>${boardHtml(null)}`); }
  function openGuide() {
    const ttl = Object.entries(TOWERS).filter(([k]) => towersUnlocked().includes(k)).map(([k, t]) => `<li><img src="${ART.icon("t", k)}" alt=""> <b>${nameOf(t)}</b> ${t.dt ? DTYPES[t.dt].icon : ""} — ${t.role}</li>`).join("");
    const en = Object.entries(ENEMIES).filter(([k]) => k !== "mini").map(([k, e]) => `<li><img src="${ART.icon("e", k)}" alt=""> <b>${nameOf(e)}</b>${e.res ? " · resists " + e.res.map(d => DTYPES[d].icon).join("") : ""}${e.weak ? " · weak to " + e.weak.map(d => DTYPES[d].icon).join("") : ""}${e.fly ? " · flies" : ""}${e.stealth ? " · hidden" : ""}${e.burrow ? " · digs under" : ""}${e.ram ? " · smashes towers" : ""}${e.drops ? " · drops walkers" : ""}${e.heal ? " · heals friends" : ""}${e.shield ? " · shield" : ""}</li>`).join("");
    modal(`<h2>📖 Guide</h2>
      <h3>Damage types</h3><p>${Object.values(DTYPES).map(d => d.icon + " " + d.name).join(" · ")}. Enemies take ×1.5 from what they're weak to and ×½ from what they resist — the wave preview shows it (−🗡️ resists, +✨ weak).</p>
      <h3>Synergies</h3><ul><li>💎 <b>Shatter</b>: magic (lightning, beacon, sage) on a slowed or frozen enemy does +40% (+70% with Arcana III).</li><li>🫠 <b>Melt</b>: fire on an armoured enemy melts 3 armour for 4 s — then everything hits harder.</li><li>♨️ <b>Steam</b>: frost on a burning enemy puts it out with a 30-damage burst.</li><li>🦉 <b>Overwatch</b>: a sniper inside a drum's beat lands 15% triple-damage hits.</li><li>🛡️ <b>Rally</b>: towers near Captain Pip / Nova (with Rally) hit harder.</li></ul>
      <h3>Terrain</h3><ul><li>⛰️ High ground: +20% range.</li><li>💧 Water: only Frost, Launcher and Beacon float.</li><li>🌲 Forest: can't build; it blocks low shots (mortars and shots at flyers go over).</li><li>🔲 Pads: some maps only let you build on pads.</li><li>🌙 Night: towers −15% range unless a Beacon lights them.</li><li>🔀 Forks: enemies pick the road with weaker towers.</li></ul>
      <h3>Money</h3><ul><li>Every wave you get 3% interest on gold you didn't spend (up to 30). 🐷 Banks raise the rate and the limit.</li><li>🌾 Farms only grow on fertile spots — there are just a few per map.</li><li>Selling pays 90% in the wave you built, then 10% less each wave (down to 50%).</li><li>🏦 Loans: gold now, paid back with 30% extra over 4 waves.</li><li>Calling a wave early pays a bonus.</li></ul>
      <h3>Placement</h3><ul><li>📦 Supply: towers near a depot or your keep fire 12% faster.</li><li>🤝 Mixed neighbours: each different damage type right next to a tower gives it +5% (max +15%).</li><li>🎖️ Veterans: towers rank up after 8, 25 and 60 knock-outs — pick a perk each time.</li><li>🧱 Open fields: walls and towers make the path; the dotted line shows the way, the yellow one shows the new way before you build.</li></ul>
      <h3>Between waves</h3><ul><li>🧭 Planning pause: see every enemy coming, which road, when — then set aims, place 🪤 traps and 🚧 barricades.</li><li>👑 Commanders speed up, shield or armour the enemies near them — aim at them first.</li><li>⚠️ If most of your damage is one type, the enemy sends more that resist it.</li><li>🦉 The advisor points out holes in your defence.</li></ul>
      <h3>Round 4</h3><ul><li>🌦️ Weather changes per wave (see the planning pause).</li><li>⚡ Power maps: Snipers, Lanterns and Beacons need a generator nearby; sappers and rams attack generators.</li><li>🌫️ Fog maps: scout with Lookouts or your hero to see waves and hidden paths.</li><li>👑 Phase bosses: read their phases in the preview.</li><li>🌟 Max-level towers can take one of two legendary forms.</li><li>📊 After each map, open the stats to see what worked.</li></ul>
      <h3>World map</h3><p>Win a region to open its neighbours. Regions you leave undefended gain 🔥 threat (+10% enemy health each). Losing makes a region fall 💀 and its neighbours harder until you win it back.</p>
      <h3>Towers</h3><ul class="gl">${ttl}</ul><h3>Enemies</h3><ul class="gl">${en}</ul>`, "wide");
  }

  // ---- look switch + title cover ----
  const coverCache = {};
  function makeCover() {
    const t = theme(); if (coverCache[t]) return coverCache[t];
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), cozy = t === "cozy";
    x.drawImage(ART.ground(0), 0, 0);
    const pts = MAPS[0].paths[0].map(([a, b]) => [a * TILE + 32, b * TILE + 32]);
    const line = (w, col, blur) => { x.save(); x.lineWidth = w; x.strokeStyle = col; x.lineJoin = x.lineCap = "round"; if (blur) { x.shadowColor = col; x.shadowBlur = blur; } x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); x.restore(); };
    if (cozy) { line(60, "#8a6440cc"); line(50, "#d9b07a"); line(40, "#e7c592"); } else { line(60, "#22e4ff", 18); line(54, "#0a1430"); line(46, "#101d44"); }
    const tw = [["bolt", 6, 4], ["boom", 7, 7], ["zap", 9, 5], ["frost", 11, 5], ["owl", 13, 6], ["sky", 12, 2], ["drum", 8, 3], ["farm", 3, 5]];
    const ens = [["grunt", 5, 3.5], ["runner", 5, 5.5], ["armor", 5, 7.2], ["shield", 8, 8], ["flyer", 9.5, 6.2], ["healer", 10, 6.5], ["split", 10, 4.6], ["boss", 13.2, 3]];
    const items = tw.map(([k, a, b]) => ({ y: b * TILE + 32, f: () => { const im = ART.tower(k), s = 0.8; x.drawImage(im, a * TILE + 32 - 64 * s, b * TILE + 56 - 132 * s, 128 * s, 150 * s); } }))
      .concat(ens.map(([k, a, b]) => ({ y: b * TILE + 32, f: () => { const E = ENEMIES[k], s = E.size * 1.15, im = ART.enemy(k), kk = s / 78; x.drawImage(im, a * TILE + 32 - 64 * kk, b * TILE + 32 + s * 0.35 - 112 * kk - (E.fly ? 30 : 0), 128 * kk, 128 * kk); } })));
    items.sort((p, q) => p.y - q.y).forEach(i => i.f());
    return (coverCache[t] = c.toDataURL("image/jpeg", 0.85));
  }
  function paintTheme() {
    const cozy = theme() === "cozy";
    document.querySelectorAll(".themeBtn").forEach(b => { b.textContent = cozy ? "🚀" : "☕"; b.title = cozy ? "Switch to the Space look" : "Switch to the Cozy look"; });
    { const cvr = $("cover"); cvr.onerror = () => { cvr.onerror = null; cvr.src = makeCover(); }; cvr.src = "art/cover_" + theme() + ".jpg"; }   // painted Gemini cover; drawn scene if it fails
    $("tagline").textContent = cozy ? "Guard the meadow village from mischievous critters" : "Guard the star station from alien drones";
  }
  window.toggleTheme = () => {
    const v = theme() === "cozy" ? "space" : "cozy"; document.documentElement.dataset.theme = v;
    const dom = location.hostname.endsWith("hardywu.com") ? ";domain=.hardywu.com" : "";
    try { document.cookie = "hw_theme=" + v + ";path=/;max-age=31536000;SameSite=Lax" + dom; localStorage.setItem("hw-theme", v); } catch (e) {}
    paintTheme(); pathLayerKey = "";
    if (G) { buildBar(); showInfo(); preview(); updateHud(); } else buildMaps();
    if ($("modal").classList.contains("on")) closeModal();
  };
  window.setDiff = d => { save.diff = d; write(); buildMaps(); };

  $("playBtn").onclick = () => { ac(); buildMaps(); show("maps"); };
  $("backBtn").onclick = () => show("title");
  $("vsModeBtn").onclick = () => openVersus(); $("expModeBtn").onclick = () => startExpedition(); $("puzModeBtn").onclick = () => openPuzzles();
  $("researchBtn").onclick = openResearch; $("heroesBtn").onclick = openHeroes; $("achBtn").onclick = openAchs; $("boardBtn").onclick = openBoard; $("guideBtn2").onclick = openGuide;
  addEventListener("load", () => { paintTheme(); buildMaps(); });
  paintTheme(); buildMaps();
  return { get save() { return save; }, write, avail, threatOf, research, heroSkills, towersUnlocked, ach, finishMap, addScore, boardHtml, buildMaps, openGuide, starsFree, starsTotal, makeCover };
})();
