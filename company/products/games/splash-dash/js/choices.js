// Your choices, everywhere:
// - meet entry: before each meet pick which events to swim (up to the meet's limit), with your best times; the coach only suggests
// - scratch an event at the meet from the heat sheet
// - day choice: every activity on the My Season screen and in the house
// - practice: pick the stroke you train
// - season setup: main stroke, difficulty and home outfit (changeable any time)
const ST_EMO = { free: "🏊", back: "🙃", breast: "🐸", fly: "🦋", im: "🔀" };
const entryLimit = day => day === 14 ? 5 : day === 11 ? 4 : 3;
const entryKey = S => S.season * 100 + S.day;
function coachPicks(G, lim) {
  const S = sea(), evs = G.events.map(([st, n]) => ({ st, n }));
  const score = e => (e.st === S.specialty ? -10 : 0) + (save.best["sea_" + G.id + e.st + e.n] ? -1 : 0) + e.n * 0.1;
  return evs.slice().sort((a, b) => score(a) - score(b)).slice(0, lim);
}
function meetEntry(then) {
  const S = sea(); if (!S.started && typeof qmStartIfNew === "function") qmStartIfNew();
  if (S.entryFor === entryKey(S) && S.entries && S.entries.length) return then();
  const G = groupOf(S.age), lim = entryLimit(S.day), evs = G.events.map(([st, n]) => ({ st, n })), sug = coachPicks(G, lim);
  let picked = sug.map(e => e.st + e.n);
  const draw = () => {
    funScreen(`📝 Enter the ${meetNameFor(S.season, S.day)}`, `<div class="panel" style="padding:12px 14px;margin-bottom:10px;font-weight:700">Pick up to <b>${lim}</b> events in the ${G.name} age group. <span style="color:var(--soft)">⭐ = Coach Splash's suggestion — but it's your choice!</span> <b id="enCount"></b></div>
      <div class="tiles">${evs.map(e => { const k = e.st + e.n, best = save.best["sea_" + G.id + e.st + e.n], seed = typeof myEntryTime === "function" ? myEntryTime(e.st, e.n, G) : null, on = picked.includes(k);
        return `<button class="tile panel" data-en="${k}" style="${on ? "outline:4px solid var(--accent);" : ""}"><span class="e">${ST_EMO[e.st] || "🏊"}${sug.some(x => x.st + x.n === k) ? "⭐" : ""}</span><b>${evName(e.st, e.n)}</b><span>${best ? "Your best: " + fmtT(best) : "Seed: ~" + (seed ? fmtT(seed) : "NT")}${on ? " · ✅ entered" : ""}</span></button>`; }).join("")}</div>
      <div class="row" style="justify-content:center;gap:10px;margin-top:12px"><button class="big" id="enGo">✅ Enter these events</button><button id="enCoach">⭐ Let Coach pick</button></div>`, "bgMeet");
    $("enCount").textContent = ` · ${picked.length}/${lim} picked`;
    document.querySelectorAll("[data-en]").forEach(b => b.onclick = () => { const k = b.dataset.en; if (picked.includes(k)) picked = picked.filter(x => x !== k); else if (picked.length < lim) picked.push(k); else { toast(`Max ${lim} events at this meet — un-pick one first`); return; } draw(); });
    $("enCoach").onclick = () => { picked = sug.map(e => e.st + e.n); draw(); };
    $("enGo").onclick = () => { if (!picked.length) { toast("Pick at least one event 🏊"); return; } S.entries = evs.filter(e => picked.includes(e.st + e.n)); S.entryFor = entryKey(S); persist(); then(); };
  };
  state = "menu"; draw();
}
// your entries are the events you swim (the meet places them through the program)
{ const _me = myEvents; myEvents = function (G, k) { const S = sea(); if (S.entries && S.entryFor === entryKey(S) && S.entries.length) return S.entries.map(e => ({ st: e.st, n: e.n })); return _me(G, k); }; }
// entry comes before the drive to the meet (car, "next meet", meets list) and before the list-view "Go to the meet"
if (typeof drive === "function") { const _dr = drive; drive = function (dest, then, quick) { if (dest === "meet") return meetEntry(() => _dr(dest, then, quick)); return _dr(dest, then, quick); }; }
// scratch an event at the meet
{ const _oh = openHeatSheet; openHeatSheet = function () { _oh(); const M2 = MEET; if (!M2) return; const up = M2.program.slice(M2.cur + (M2.ep === "calls" ? 1 : 1)).filter(e => e.mine);
    if (!up.length) return; const box = document.createElement("div"); box.className = "panel"; box.style.cssText = "padding:8px 10px;margin-top:8px;font-weight:700";
    box.innerHTML = "Change your mind? " + up.map(e => `<button data-scr="${e.num}" style="margin:3px">❌ Scratch Event ${e.num} (${evName(e.st, e.n)})</button>`).join(""); $("heatList").appendChild(box);
    box.querySelectorAll("[data-scr]").forEach(b => b.onclick = () => { const ev = M2.program.find(e => e.num === +b.dataset.scr); if (!ev) return; scratchMine(ev); b.remove(); toast(`❌ Scratched from Event ${ev.num} — your lane will be empty`); }); }; }
function scratchMine(ev) { ev.mine = false; ev.scratched = true; const h = ev.heats[ev.myHeat]; if (h) { const i = h.findIndex(e => e.me); if (i >= 0) h.splice(i, 1); } }
// practice: choose the stroke (sprint and tempo drill use it)
for (const k of ["spd", "tec"]) { const _t = TRAIN[k]; TRAIN[k] = () => { const d = _t(); if (save.prStroke && save.prStroke !== "free") { d.laps = (d.laps || ["free"]).map(() => save.prStroke); d.title = (d.title || "") + " · " + STROKES[save.prStroke].name; } return d; }; }
{ const _cp = choosePractice; choosePractice = function () { _cp(); const b = $("seaMsgB"); if (!b) return; const row = document.createElement("div"); row.style.cssText = "margin-top:10px;font-weight:700";
    row.innerHTML = "Stroke: " + ["free", "back", "breast", "fly"].map(s => `<button data-ps="${s}" style="margin:2px;${(save.prStroke || "free") === s ? "outline:3px solid var(--accent)" : ""}">${ST_EMO[s]} ${STROKES[s].name}</button>`).join(""); b.appendChild(row);
    row.querySelectorAll("[data-ps]").forEach(x => x.onclick = () => { save.prStroke = x.dataset.ps; persist(); row.querySelectorAll("[data-ps]").forEach(y => y.style.outline = y === x ? "3px solid var(--accent)" : ""); }); }; }
// season setup: main stroke, difficulty, home outfit — at the start and any time later
function setupRows(S) {
  return `<p style="font-weight:800;margin:10px 0 4px">My main stroke</p><div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px">${["free", "back", "breast", "fly", "im"].map(s => `<button data-sp="${s}" style="font-size:16px;padding:8px 12px;${S.specialty === s ? "outline:3px solid var(--accent)" : ""}">${ST_EMO[s]} ${s === "im" ? "Medley (IM)" : STROKES[s].name}</button>`).join("")}</div>
    <p style="font-weight:800;margin:10px 0 4px">Difficulty</p><div id="suDiff" class="row" style="justify-content:center"></div>
    <p style="font-weight:800;margin:10px 0 4px">Home clothes</p><div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px">${(typeof HOME_OUTFITS !== "undefined" ? HOME_OUTFITS : []).map((h, i) => `<button data-su="${i}" style="font-size:15px;${(save.homeOutfit || 0) === i ? "outline:3px solid var(--accent)" : ""}">${h.name}</button>`).join("")}</div>`;
}
function wireSetup(root, S) {
  root.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.specialty = b.dataset.sp; persist(); root.querySelectorAll("[data-sp]").forEach(x => x.style.outline = x === b ? "3px solid var(--accent)" : ""); });
  root.querySelectorAll("[data-su]").forEach(b => b.onclick = () => { save.homeOutfit = +b.dataset.su; persist(); if (typeof houseMe !== "undefined" && houseMe) houseMe._wear = null; root.querySelectorAll("[data-su]").forEach(x => x.style.outline = x === b ? "3px solid var(--accent)" : ""); });
  const d = root.querySelector("#suDiff"); if (d) diffButtons(d);
}
{ const _ap = renderAgePick; renderAgePick = function () { _ap(); const S = sea(), body = $("funBody"), panel = body && body.querySelector(".panel"); if (!panel) return; const box = document.createElement("div"); box.innerHTML = setupRows(S); panel.appendChild(box); wireSetup(box, S); }; }
function seasonSetup() { const S = sea(); msgBox("⚙️ Season setup", setupRows(S) + `<p style="font-size:14px;color:var(--soft)">Your name, team and colours are set at the start of a season.</p>`); wireSetup($("seaMsgB"), S); }
if (typeof computerMenu === "function") { const _cm2 = computerMenu; computerMenu = function () { _cm2(); const row = document.querySelector("#seaMsgB .row"); if (!row) return; const b = document.createElement("button"); b.className = "big"; b.textContent = "🧢 Season setup"; b.onclick = () => seasonSetup(); row.appendChild(b); }; }
// My Season list view: every activity as a big card
{ const _rh2 = renderHome; renderHome = function () { _rh2(); const S = sea(); if (!S.started || state === "house") return; const tiles = document.querySelector("#funBody .tiles"); if (!tiles) return;
    const hm = $("hMeet"); if (hm) hm.onclick = () => meetEntry(() => startMeet());
    const add = (e, t, s, fn) => { const b = document.createElement("button"); b.className = "tile panel"; b.innerHTML = `<span class="e">${e}</span><b>${t}</b><span>${s}</span>`; b.onclick = fn; tiles.appendChild(b); };
    const fun = id => () => { S.funPending = true; houseReturn = true; go(id); };
    add("🛝", "Water park", "Slides, rings and noodle jousts", fun("pool"));
    add("🌊", "Beach & ocean", "Open-water swims", () => { houseReturn = true; go("oceanSel"); });
    add("🐬", "Aquarium", "Animal Cup races", () => { houseReturn = true; go("cup"); });
    add("🤸", "Diving", "Flips and twists", () => { houseReturn = true; go("diveSel"); });
    add("💃", "Synchro Show", "Water dance to the beat", () => { houseReturn = true; go("synSel"); });
    add("🎮", "Party mode", "2–4 players", () => { houseReturn = true; go("party"); });
    add("🧢", "Season setup", "Main stroke, difficulty, clothes", () => seasonSetup()); }; }
window.__ch = { meetEntry, seasonSetup, coachPicks };
