// Get to meets fast: "🏁 Go to the next meet" (main menu, My Season screen, house) skips the days in between
// with a sensible practice/rest mix, packs your bag and drives straight there; a Meets list lets you pick any upcoming meet.
// Every season now opens with a small welcome meet on day 1.
if (!MEET_DAYS.includes(1)) MEET_DAYS.unshift(1);
function qmStartIfNew() {
  const S = sea(); if (S.started) return;
  S.name = S.name || "You"; S.club = S.club || { code: "SDX", name: "Splash Dash Swim Club", c1: 0xff7a2a, c2: 0xffffff, logo: "⭐" };
  S.age = S.age || 9; S.started = true; persist();
}
// fill the days up to a meet day: practise when fresh, rest when tired
function qmSkipTo(day) {
  const S = sea(), did = { practice: 0, rest: 0 };
  while (S.day < day) {
    const last = S.log[S.day - 1], kind = S.fatigue > 50 || (last === "practice" && S.log[S.day - 2] === "practice") ? "rest" : "practice";
    if (MEET_DAYS.includes(S.day)) { S.log[S.day] = "skip"; S.day++; continue; }   // a meet you chose to skip
    S.log[S.day] = kind; did[kind]++;
    if (kind === "practice") { S.fatigue = Math.min(100, S.fatigue + 22); S.energy = Math.max(0, S.energy - 18); S.autoPr = (S.autoPr || 0) + 1;
      if (S.autoPr % 3 === 0) { const k = ["spd", "sta", "tec"].sort((a, b) => save.stats[a] - save.stats[b])[0]; if (save.stats[k] < 10) save.stats[k]++; } }
    else { S.fatigue = Math.max(0, S.fatigue - 40); S.energy = Math.min(100, S.energy + 40); }
    S.boost = +((S.boost || 0) + 0.004).toFixed(4); S.day++;
  }
  persist(); return did;
}
function qmGo(day) {
  qmStartIfNew(); const S = sea();
  const target = day || MEET_DAYS.find(d => d >= S.day) || 14;
  const did = target > S.day ? qmSkipTo(target) : null;
  S.bag = { goggles: true, cap: true, towel: true, snack: true, water: true }; persist();
  $("seaMsg").classList.remove("on");
  const arrive = () => { startMeet(); if (typeof bagAtMeet === "function") bagAtMeet();
    if (did && (did.practice || did.rest)) setTimeout(() => toast(`📅 Skipped to day ${S.day}: 🏋️ practice ×${did.practice}, 😴 rest ×${did.rest} · ⚡ ${Math.round(S.energy)} · 😪 ${Math.round(S.fatigue)}`), simMode ? 0 : 600); };
  if (typeof drive === "function") drive("meet", arrive, true); else arrive();
}
function qmList() {
  qmStartIfNew(); const S = sea();
  const rows = MEET_DAYS.map(d => { const done = d < S.day, now = d === S.day;
    return `<div class="row" style="justify-content:space-between;gap:10px;padding:6px 4px;border-bottom:1px solid #0001;font-weight:700"><span>${d === 14 ? "🏆" : "🏊"} Day ${d} · ${meetNameFor(S.season, d)}</span>${done ? `<span>${S.log[d] === "meet" ? "✅ swum" : "– missed"}</span>` : `<button class="big" data-qm="${d}" style="padding:6px 14px;font-size:16px">${now ? "Go now!" : "Skip ahead & go"}</button>`}</div>`; }).join("");
  msgBox(`🏊 Season ${S.season} meets`, `<div style="text-align:left;max-width:460px;margin:0 auto">${rows}</div><small>Skipping ahead fills the days with practice and rest for you.</small>`);
  document.querySelectorAll("[data-qm]").forEach(b => b.onclick = () => qmGo(+b.dataset.qm));
}
const qmNextLabel = () => { const S = sea(); if (!S.started) return "Start a season — first meet today!"; const d = MEET_DAYS.find(x => x >= S.day); return d === S.day ? meetNameFor(S.season, d) + " — today!" : meetNameFor(S.season, d) + ` — day ${d} (in ${d - S.day} day${d - S.day > 1 ? "s" : ""})`; };
// main menu tiles
{ const home = document.querySelector('#menu [data-go="home"]');
  if (home) { const mk = (id, e, b, s) => { const t = document.createElement("button"); t.className = "tile panel"; t.id = id; t.style.outline = "3px solid #2fae6a"; t.innerHTML = `<span class="e">${e}</span><b>${b}</b><span>${s}</span>`; home.parentNode.insertBefore(t, home); return t; };
    const a = mk("qmNext", "🏁", "Go to the next meet", ""), l = mk("qmList", "📋", "Meets", "Pick any meet this season");
    a.onclick = () => { SFX.init(); qmGo(); }; l.onclick = () => { SFX.init(); qmList(); }; } }
const _rm = renderMenu; renderMenu = function () { _rm(); const t = $("qmNext"); if (t) t.lastElementChild.textContent = qmNextLabel(); };
// My Season (list view) screen
const _rh = renderHome; renderHome = function () { _rh(); const S = sea(); if (!S.started || state === "house") return; const tiles = document.querySelector("#funBody .tiles"); if (!tiles) return;
  const b = document.createElement("button"); b.className = "tile panel"; b.id = "hNextMeet"; b.style.outline = "3px solid #2fae6a"; b.innerHTML = `<span class="e">🏁</span><b>Go to the next meet</b><span>${qmNextLabel()}</span>`; b.onclick = () => qmGo(); tiles.prepend(b);
  const l = document.createElement("button"); l.className = "tile panel"; l.innerHTML = `<span class="e">📋</span><b>Meets</b><span>Pick any meet this season</span>`; l.onclick = () => qmList(); b.after(l); };
// the house: a button on screen and in the car menu
{ const hl = $("hsList"); if (hl) { const b = document.createElement("button"); b.id = "hsNextMeet"; b.textContent = "🏁 Next meet"; b.style.cssText = "background:#2fae6a;color:#fff"; b.onclick = () => { leaveHouse(); qmGo(); }; hl.parentNode.insertBefore(b, hl);
  const l = document.createElement("button"); l.id = "hsMeets"; l.textContent = "📋 Meets"; l.onclick = () => qmList(); hl.parentNode.insertBefore(l, hl); } }
if (typeof carMenu === "function") { const _cm = carMenu; carMenu = function () { _cm(); const S = sea(); if (MEET_DAYS.includes(S.day)) return; const row = document.querySelector("#seaMsgB .row"); if (!row) return;
  const b = document.createElement("button"); b.className = "big"; b.textContent = "🏁 Skip to the next meet"; b.onclick = () => { $("seaMsg").classList.remove("on"); leaveHouse(); qmGo(); }; row.prepend(b); }; }
window.__qm = { go: qmGo, list: qmList, skipTo: qmSkipTo };
// starting a meet from anywhere always leaves the house cleanly (no house buttons at the pool)
{ const _sm = startMeet; startMeet = function () { if (state === "house" && typeof leaveHouse === "function") leaveHouse(); document.body.classList.remove("houseMode"); return _sm.apply(this, arguments); }; }
