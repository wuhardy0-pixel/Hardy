// Lantern Keep — everything between maps: saving, map screen, before-map setup (hero, blessings, mode, difficulty),
// research, hero skill trees, achievements, endless leaderboard, the guide, and the look switch.
"use strict";
const META = (() => {
  const KEY = "lk.save.v2";
  const fresh = () => ({ v: 2, stars: Array(MAPS.length).fill(0), unlocked: 1, wins: 0, hint: 0, spent: 0,
    research: { arch: 0, alch: 0, arca: 0, logi: 0 }, hero: "knight", heroes: { knight: { won: 0, sk: [0, 0, 0] }, mage: { won: 0, sk: [0, 0, 0] }, ranger: { won: 0, sk: [0, 0, 0] } },
    badges: {}, ach: {}, totals: { kills: 0, built: 0, bosses: 0, powers: 0 }, diff: "normal", board: [], lastName: "", blessings: [] });
  let save = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && s.v === 2) save = Object.assign(fresh(), s);
    else { const old = JSON.parse(localStorage.getItem("lk.save.v1") || "null"); if (old && Array.isArray(old.stars)) { old.stars.forEach((v, i) => save.stars[i] = v || 0); save.unlocked = old.unlocked || 1; save.wins = old.wins || 0; save.hint = old.hint || 0; } }
    while (save.stars.length < MAPS.length) save.stars.push(0);
  } catch (e) {}
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  setInterval(write, 10000);

  const badgeCount = () => Object.values(save.badges).reduce((a, b) => a + ["noup", "iron", "limit"].filter(k => b[k]).length, 0);
  const starsTotal = () => save.stars.reduce((a, b) => a + (b || 0), 0) + badgeCount();
  const starsFree = () => starsTotal() - save.spent;
  const research = () => Object.assign({}, save.research);
  const heroPts = id => 1 + (save.heroes[id].won || 0);
  const heroSkills = id => save.heroes[id].sk.slice();
  function towersUnlocked() { const s = new Set(BASE_TOWERS); for (const m in UNLOCKS) if (save.stars[m] > 0) UNLOCKS[m].forEach(t => s.add(t)); return TOWER_ORDER.filter(t => s.has(t)); }
  function ach(id) {
    if (save.ach[id]) return; const A = ACHIEVEMENTS.find(a => a.id === id); if (!A) return;
    save.ach[id] = Date.now(); write();
    const el = document.getElementById("achToast"); el.innerHTML = `<b>${A.icon} ${A.name}</b><small>${A.say}</small>`; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 3200);
    try { tone(880, 0.12, "triangle", 0.06); setTimeout(() => tone(1320, 0.25, "triangle", 0.06), 110); } catch (e) {}
  }
  function finishMap(G, won) {
    const notes = []; let stars = 0;
    if (won && !G.endless) {
      const frac = G.lives / G.livesMax; stars = G.opts.challenge === "iron" ? 3 : frac >= 0.9 ? 3 : frac >= 0.5 ? 2 : 1;
      const before = towersUnlocked();
      if (stars > save.stars[G.mi]) { notes.push(`+${stars - save.stars[G.mi]} ⭐ to spend on research`); save.stars[G.mi] = stars; }
      save.unlocked = Math.max(save.unlocked, Math.min(MAPS.length, G.mi + 2)); save.wins++;
      save.heroes[G.opts.hero].won++; notes.push(`${nameOf(HEROES[G.opts.hero])} earned a skill point`);
      const b = save.badges[G.mi] = save.badges[G.mi] || {};
      if (G.opts.challenge !== "none" && !b[G.opts.challenge]) { b[G.opts.challenge] = 1; notes.push(`${CHALLENGES[G.opts.challenge].name} badge: +1 ⭐`); ach(G.opts.challenge); }
      if (G.opts.diff === "hard" && !b.hard) { b.hard = 1; notes.push("🔥 Hard badge"); }
      if (G.opts.diff === "hard") ach("hard");
      const now = towersUnlocked().filter(t => !before.includes(t)); if (now.length) notes.push("New towers: " + now.map(t => nameOf(TOWERS[t])).join(", ") + "!");
      ach("first"); if (stars === 3) ach("three");
      const won = save.stars.filter(s => s > 0).length; if (won >= 4) ach("half"); if (won >= MAPS.length) ach("all");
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
    MAPS.forEach((M, i) => {
      const locked = i >= save.unlocked, b = document.createElement("button"); b.className = "mapc" + (locked ? " locked" : "");
      const bd = save.badges[i] || {}, tags = [M.night && "🌙 night", M.snow && "❄️ snow", M.river != null && "⛵ river", M.castle && "🏰 siege", M.slots && "🔲 pads only", M.paths.length > 1 && (M.paths[0][0] + "" === M.paths[1][0] + "" ? "🔀 fork" : "🚪 2 gates")].filter(Boolean);
      b.innerHTML = `<div class="th" style="background-image:url(${ART.thumb(i)})"><svg viewBox="0 0 ${W} ${H}">${M.paths.map((p, k) => `<polyline class="${k === M.river ? "riv" : ""}" points="${p.map(([x, y]) => (x * TILE + 32) + "," + (y * TILE + 32)).join(" ")}" />`).join("")}</svg>${locked ? "<span class='lk'>🔒</span>" : ""}</div>
        <b>${i + 1}. ${nameOf(M)}</b><small>${M.say} · ${M.waves} waves</small><small class="tags">${tags.join(" · ")}</small>
        <span class="st">${"⭐".repeat(save.stars[i] || 0)}${"☆".repeat(3 - (save.stars[i] || 0))} <span class="bdg">${bd.hard ? "🔥" : ""}${bd.noup ? "🪵" : ""}${bd.iron ? "🛡️" : ""}${bd.limit ? "6️⃣" : ""}</span></span>`;
      b.onclick = () => { if (locked) { SND.no(); toast("Beat map " + i + " first"); return; } ac(); openPrep(i); };
      box.appendChild(b);
    });
    $("totalStars").textContent = starsFree() + " ⭐ to spend · " + starsTotal() + " earned";
    document.querySelectorAll("#diffSel button").forEach(b => b.classList.toggle("on", b.dataset.d === save.diff));
  }
  let prep = null;
  window.openPrep = mi => {
    $("end").classList.remove("on");
    prep = { mi, hero: save.hero, blessings: (save.blessings || []).slice(), mode: "campaign", challenge: "none" };
    drawPrep();
  };
  const maxBless = () => save.research.logi >= 3 ? 3 : 2;
  function drawPrep() {
    const M = MAPS[prep.mi], won = save.stars[prep.mi] > 0;
    prep.blessings = prep.blessings.slice(0, maxBless());
    modal(`<h2>${prep.mi + 1}. ${nameOf(M)}</h2><p class="dim">${M.say}</p>
      <h3>Hero</h3><div class="heroes">${Object.keys(HEROES).map(id => `<button class="hc${prep.hero === id ? " on" : ""}" onclick="prepSet('hero','${id}')"><img src="art/hero_${id}_${theme()}.png" alt=""><b>${nameOf(HEROES[id])}</b><small>${HEROES[id].role}</small></button>`).join("")}</div>
      <h3>Blessings <small>pick ${maxBless()}</small></h3><div class="bless">${BLESSINGS.map(b => `<button class="${prep.blessings.includes(b.id) ? "on" : ""}" onclick="prepBless('${b.id}')"><span>${b.icon}</span><b>${b.name}</b><small>${b.say}</small></button>`).join("")}</div>
      <h3>Mode</h3><div class="seg"><button class="${prep.mode === "campaign" ? "on" : ""}" onclick="prepSet('mode','campaign')">Campaign</button><button class="${prep.mode === "endless" ? "on" : ""}" ${won ? "" : "disabled title='Win this map first'"} onclick="prepSet('mode','endless')">♾️ Endless${won ? "" : " 🔒"}</button></div>
      ${prep.mode === "campaign" ? `<div class="seg wrap">${Object.entries(CHALLENGES).map(([k, c]) => `<button class="${prep.challenge === k ? "on" : ""}" onclick="prepSet('challenge','${k}')" title="${c.say}">${c.name}</button>`).join("")}</div><p class="dim">${CHALLENGES[prep.challenge].say}</p>` : `<p class="dim">Waves never stop. How far can you get? Scores go on this browser's leaderboard.</p>`}
      <h3>Difficulty</h3><div class="seg">${Object.entries(DIFFS).map(([k, d]) => `<button class="${save.diff === k ? "on" : ""}" onclick="prepDiff('${k}')">${d.name}</button>`).join("")}</div>
      <div class="row"><button class="big" onclick="prepGo()">Start ▶</button></div>`, "prep");
  }
  window.prepSet = (k, v) => { prep[k] = v; drawPrep(); };
  window.prepDiff = d => { save.diff = d; write(); drawPrep(); };
  window.prepBless = id => { const b = prep.blessings; const i = b.indexOf(id); if (i >= 0) b.splice(i, 1); else { if (b.length >= maxBless()) b.shift(); b.push(id); } drawPrep(); };
  window.prepGo = () => { save.hero = prep.hero; save.blessings = prep.blessings.slice(); write(); closeModal(); newGame(prep.mi, { hero: prep.hero, blessings: prep.blessings, diff: save.diff, mode: prep.mode, challenge: prep.mode === "endless" ? "none" : prep.challenge }); };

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
      <h3>Money</h3><p>Every wave you get 3% interest on gold you didn't spend (up to 30). Calling a wave early pays a bonus.</p>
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
  $("researchBtn").onclick = openResearch; $("heroesBtn").onclick = openHeroes; $("achBtn").onclick = openAchs; $("boardBtn").onclick = openBoard; $("guideBtn2").onclick = openGuide;
  addEventListener("load", () => { paintTheme(); buildMaps(); });
  paintTheme(); buildMaps();
  return { get save() { return save; }, write, research, heroSkills, towersUnlocked, ach, finishMap, addScore, boardHtml, buildMaps, openGuide, starsFree, starsTotal, makeCover };
})();
