// Lantern Keep — 2026-12-08 quality round ("make the games all better").
// Loaded last. Adds, without changing the balance:
//  - the 💬 feedback box (it opens by itself after a while) pauses the map, and closing it carries on
//  - a first-map coach for brand-new players: the goal, then pick a tower → build it → start the wave
//  - "Wave cleared!" with a ✨ perfect-wave streak (no leaks), counted on the end card
//  - 📅 Today's challenge on the world map: one map + one challenge per day, with a day streak
"use strict";
(() => {
  const S = () => META.save, $id = id => document.getElementById(id);
  const tips = () => (S().tips = S().tips || {});
  const dayKey = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  // ---------- pause while the feedback box is open ----------
  let fbPaused = false;
  setInterval(() => {
    const box = $id("hwfbBox"); if (!box) return;
    const on = box.classList.contains("on"), G = window.__lk && __lk.G;
    if (on && G && !G.over && !G.paused && $id("game").classList.contains("on")) { togglePause(); fbPaused = true; }
    else if (!on && fbPaused) { fbPaused = false; if (G && G.paused && !G.over) togglePause(); }
  }, 250);

  // ---------- first-map coach ----------
  let C = null;   // {G, step}
  function coachBox(html, btn) {
    const box = $id("tipBox");
    box.innerHTML = `<p class="lkc">${html}</p>${btn ? `<button onclick="LKC.coachNext()">${btn}</button>` : `<button onclick="LKC.coachSkip()" style="opacity:.75">Skip tips</button>`}`;
    box.classList.add("on");
  }
  function pulse(el) { document.querySelectorAll(".lkPulse").forEach(e => e.classList.remove("lkPulse")); if (el) el.classList.add("lkPulse"); }
  function coachStep(n) {
    if (!C) return; C.step = n; const G = C.G, box = $id("tipBox");
    const other = box.classList.contains("on") && !box.querySelector(".lkc");   // a game tip (weather, boss…) is showing: let it be
    if (other && n >= 4) n = C.step = 99;
    if (n === 0) { coachBox(`🎯 <b>Your goal:</b> stop every wave before it reaches your ${theme() === "cozy" ? "keep" : "station"}. Each enemy that gets through costs ❤️ lives. Survive all ${G.waves.length} waves to win!`, "Show me ▶"); pulse(null); }
    else if (n === 1) { coachBox(`👇 Tap <b>${nameOf(TOWERS[G.loadout[0]])}</b> in your bar to pick it.`); pulse(document.querySelector('#bar button.tw')); }
    else if (n === 2) { coachBox(`Now tap the ground <b>right beside the road</b> to build it. Towers shoot enemies that walk past.`); pulse(null); }
    else if (n === 3) { coachBox(`Nice! Build one or two more if you like, then press <b>▶ Start wave</b>.`); pulse($id("plan").classList.contains("on") ? document.querySelector("#plan .go") : $id("nextBtn")); }
    else if (n === 4) { coachBox(`Here they come! Knock-outs give 🪙 gold. Tap a tower to <b>upgrade</b> it, and press <b>1×</b> to speed up. Good luck, keeper!`, "Got it"); pulse(null); }
    else { if (!other) box.classList.remove("on"); pulse(null); tips().coach = 1; META.write(); C = null; }
  }
  function coachTick(G) {
    if (!C || C.G !== G) return;
    if (C.step === 1 && G.placing) coachStep(2);
    else if (C.step === 2 && !G.placing && !G.towers.length) coachStep(1);
    else if ((C.step === 1 || C.step === 2) && G.towers.length) coachStep(3);
    else if (C.step === 3) { if (G.wave >= 1) coachStep(4); else pulse($id("plan").classList.contains("on") ? document.querySelector("#plan .go") : $id("nextBtn")); }
    else if (C.step === 4 && G.wave >= 2) coachStep(5);
  }
  window.LKC = {
    coachNext: () => coachStep((C ? C.step : 4) + 1),
    coachSkip: () => coachStep(99),
    get coach() { return C && C.step; },
  };

  // ---------- wave cleared + perfect streak ----------
  function waveTick(G) {
    const L = G._lkc || (G._lkc = { seen: 0, streak: 0 });
    if (G.wave > L.seen && !G.enemies.length && !G.spawnQ.length && !G.over) {
      L.seen = G.wave; const lw = (G.st && G.st.leaksByWave) || [], leaks = lw[G.wave - 1] || 0;
      L.streak = 0; for (let w = G.wave - 1; w >= 0 && !lw[w]; w--) L.streak++;
      if (G.wave >= G.waves.length && !G.endless) return;   // the win card says the rest
      floatText(W / 2, H / 2 - 30, `Wave ${G.wave} cleared!`, "#ffffff");
      if (leaks === 0) { floatText(W / 2, H / 2 + 6, L.streak > 1 ? `✨ Perfect ×${L.streak}` : "✨ Perfect wave", "#ffd34d"); if (L.streak >= 3) SND.lvl(); else SND.up(); }
    }
  }

  // ---------- today's challenge ----------
  function daily() {
    const k = dayKey(); let h = 2166136261; for (const ch of "keep" + k) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    h >>>= 0;
    const open = Object.keys(WORLD.pos).map(Number).filter(i => i === 0 || (S().stars[i] > 0) || WORLD.edges.some(([a, b]) => (a === i && S().stars[b] > 0) || (b === i && S().stars[a] > 0)));
    const won = open.filter(i => S().stars[i] > 0), pool = won.length ? won : [0];
    const chs = ["noup", "limit", "iron"].filter(c => CHALLENGES[c]);
    return { day: k, mi: pool[h % pool.length], challenge: chs[(h >>> 8) % chs.length] };
  }
  function dailyBtn() {
    const nav = document.querySelector("#maps nav.tools"); if (!nav) return;
    let b = $id("dailyBtn"); if (!b) { b = document.createElement("button"); b.id = "dailyBtn"; b.className = "mode2"; nav.insertBefore(b, nav.firstChild); b.onclick = startDaily; }
    b.style.display = S().wins > 0 ? "" : "none";   // after the first win
    const d = daily(), dd = S().daily || {};
    b.innerHTML = dd.last === d.day ? `📅 Today ✔${dd.streak > 1 ? " 🔥" + dd.streak : ""}` : `📅 Today's challenge`;
    b.title = `${nameOf(MAPS[d.mi])} with ${CHALLENGES[d.challenge].name}. A new one every day.`;
  }
  function startDaily() {
    const d = daily(); openPrep(d.mi); prepSet("challenge", d.challenge);
    const card = document.querySelector("#modal .card"); if (card) { const p = document.createElement("p"); p.className = "new"; p.style.cssText = "margin:2px 0 6px;font-weight:700;color:var(--acc)";
      p.textContent = `📅 Today's challenge: ${nameOf(MAPS[d.mi])} with ${CHALLENGES[d.challenge].name}. Win it to grow your day streak!`; card.insertBefore(p, card.children[1]); }
  }
  // wrap the map result to add perfect waves and the daily result to the win card
  const finish = META.finishMap;
  META.finishMap = (G, won, side) => {
    const d = daily(), isDaily = G.mi === d.mi && G.opts.challenge === d.challenge && G.opts.mode === "campaign";
    const world = isDaily && !won ? JSON.stringify(S().world) : null;
    const r = finish(G, won, side), lw = (G.st && G.st.leaksByWave) || [], done = won ? G.wave : Math.max(0, G.wave - 1);
    let perfect = 0; for (let w = 0; w < done; w++) if (!lw[w]) perfect++;
    if (world) {   // losing today's challenge never hurts the world map
      S().world = JSON.parse(world); META.write();
      r.notes = r.notes.filter(n => !/^💀/.test(n)); r.notes.push("📅 Today's challenge wasn't won this time — no harm done to your world map. Try again!");
    }
    if (perfect && !G.endless) r.notes.push(`✨ Perfect waves (no leaks): ${perfect} of ${done}`);
    if (won && isDaily) {
      const dd = S().daily || (S().daily = {});
      if (dd.last !== d.day) { const y = dayKey(new Date(Date.now() - 864e5)); dd.streak = dd.last === y ? (dd.streak || 0) + 1 : 1; dd.last = d.day; dd.total = (dd.total || 0) + 1; META.write(); }
      r.notes.push(`📅 Today's challenge done!${dd.streak > 1 ? ` 🔥 ${dd.streak} days in a row` : ""}`);
    }
    return r;
  };
  const build = META.buildMaps;
  META.buildMaps = (...a) => { const r = build(...a); dailyBtn(); return r; };

  // ---------- watch the running map ----------
  let lastG = null, mapsTick = 0;
  setInterval(() => {
    const G = window.__lk && __lk.G; if (!G) { lastG = null; if (C) { C = null; pulse(null); } if ($id("maps").classList.contains("on") && ++mapsTick % 4 === 1) dailyBtn(); return; }
    if (G !== lastG) {
      lastG = G; C = null; pulse(null);
      if (!tips().coach && !(S().wins > 0) && G.mi === 0 && !G.PZ && !G.opts.exp && !G.vs && G.opts.mode === "campaign") {
        C = { G, step: 0 }; $id("toast").classList.remove("on"); coachStep(0);
      }
    }
    coachTick(G); waveTick(G);
  }, 250);
  if ($id("maps").classList.contains("on")) dailyBtn();
})();
