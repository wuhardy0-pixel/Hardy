// Big Games Week: a five-day championship of pool races, diving and open water, with an opening ceremony (a parade of teams,
// flags, the torch, fireworks), a medal table by team (fictional nations + your club), a week of energy to budget (each event
// tires you; an ice bath + nap recovers), and a closing medal ceremony. The races themselves are skill: stamina, rhythm,
// starts, turns and dive timing. Plus a co-op Group Dive in Party Mode.
const NATIONS = [{ c: "COR", n: "Coralia", f: "🪸", col: 0xff6a8a }, { c: "GLA", n: "Glacia", f: "🧊", col: 0x9ad8ff }, { c: "SUN", n: "Sunvale", f: "☀️", col: 0xffd23a }, { c: "TID", n: "Tidemoor", f: "🌊", col: 0x2f8fe0 },
  { c: "KEL", n: "Kelpshire", f: "🌿", col: 0x3fae6a }, { c: "PRL", n: "Pearl Isles", f: "🦪", col: 0xf4f0e8 }, { c: "STM", n: "Stormpeak", f: "⛈️", col: 0x6a7a8a }];
const myNation = () => { const c = typeof myClub === "function" ? myClub() : { code: "YOU", name: "Team You", c1: 0xff7a2a, logo: "⭐" }; return { c: c.code, n: c.name, f: c.logo || "⭐", col: c.c1, me: true }; };
const allNations = () => [myNation(), ...NATIONS];
const GW_EVENTS = [
  { day: 1, name: "100 m Freestyle", emoji: "🏊", kind: "pool", laps: ["free", "free", "free", "free"], cost: 25 },
  { day: 2, name: "200 m Individual Medley", emoji: "🔀", kind: "pool", laps: ["fly", "fly", "back", "back", "breast", "breast", "free", "free"], cost: 35 },
  { day: 3, name: "10 m Platform Diving", emoji: "🏢", kind: "dive", ev: "d10", cost: 15 },
  { day: 4, name: "Open Water", emoji: "🌊", kind: "ocean", ocean: "storm", cost: 30 },
  { day: 5, name: "4×25 m Medley Relay", emoji: "🤝", kind: "relay", laps: ["back", "breast", "fly", "free"], cost: 20 },
  { day: 5, name: "50 m Butterfly Final", emoji: "🦋", kind: "pool", laps: ["fly", "fly"], cost: 20 }
];
const GW_OTHER = ["Women's 400 m Free", "Men's 200 m Back", "Synchro Duet", "3 m Springboard", "Women's 100 m Breast", "Men's 1500 m Free", "Mixed 4×100 Free Relay", "Water Polo Final", "Women's 200 m Fly", "Men's 50 m Free"];
const gw = () => save.games;
function gamesHub(note) {
  if (!save.games || save.games.done) { save.games = { ev: 0, energy: 100, medals: {}, results: [], restDay: 0, opened: false, done: false }; persist(); }
  const G = gw();
  if (!G.opened) return openingCeremony();
  const table = allNations().map(N => ({ N, m: G.medals[N.c] || [0, 0, 0] })).sort((a, b) => b.m[0] - a.m[0] || b.m[1] - a.m[1] || b.m[2] - a.m[2]);
  const next = GW_EVENTS[G.ev], day = next ? next.day : 5;
  funScreen(`🏟️ Big Games Week — Day ${day}`, `<div class="panel" style="padding:10px 14px;margin-bottom:10px;font-weight:700">${note ? note + "<br>" : ""}⚡ Week energy <i class="mbar" style="display:inline-block;width:160px;vertical-align:middle"><b style="width:${G.energy}%"></b></i> ${Math.round(G.energy)} — each event tires you; low energy = less stamina in the race.</div>
    <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:260px"><h3>🏅 Medal table</h3><div class="jtable">${table.map((t, i) => `<div class="${t.N.me ? "me" : ""}"><span>${i + 1}. ${t.N.f} ${t.N.n}</span><b>🥇${t.m[0]} 🥈${t.m[1]} 🥉${t.m[2]}</b></div>`).join("")}</div></div>
    <div style="flex:1;min-width:260px"><h3>📅 Schedule</h3>${GW_EVENTS.map((e, i) => `<div class="panel" style="padding:6px 10px;margin:4px 0;font-weight:700;${i === G.ev ? "outline:3px solid var(--accent)" : ""}">Day ${e.day} · ${e.emoji} ${e.name} ${G.results[i] ? " — " + (G.results[i].place ? ["🥇", "🥈", "🥉"][G.results[i].place - 1] || ord(G.results[i].place) : "—") : i === G.ev ? " ◀ next" : ""}</div>`).join("")}</div></div>
    <div style="text-align:center;margin-top:12px">${next ? `<button class="big" id="gwGo">${next.emoji} Swim: ${next.name}!</button> <button id="gwRest" ${G.restDay === G.ev + 1 ? "disabled" : ""}>🧊 Ice bath & nap (+30 energy)</button>` : `<button class="big" id="gwClose">🎆 Closing ceremony</button>`} <button id="gwQuit">◀ Menu</button></div>`, "bgMeet");
  if ($("gwGo")) $("gwGo").onclick = () => gamesEvent(G.ev);
  if ($("gwRest")) $("gwRest").onclick = () => { G.energy = Math.min(100, G.energy + 30); G.restDay = G.ev + 1; persist(); gamesHub("🧊 Ice bath + nap — you feel fresh!"); };
  if ($("gwClose")) $("gwClose").onclick = () => closingCeremony();
  $("gwQuit").onclick = () => go("menu");
}
// ---------- events ----------
function gamesEvent(i) {
  const G = gw(), E = GW_EVENTS[i]; GAMES.cur = i; GAMES.on = true;
  const field = NATIONS.map((N, k) => ({ id: "gw_" + N.c, name: N.f + " " + pick(FIRST) + " " + pick(LAST), team: N.c, look: { suit: { c1: N.col, c2: 0xffffff, pat: "stripes" }, cap: { c1: N.col, c2: 0xffffff, pat: "solid" }, gog: SHOP.gog[k % 4], skin: SKINS[k % SKINS.length] }, lane: [4, 2, 5, 1, 6, 0, 7][k], pace: MEET_PACE[6] * CAREER_K * rnd(0.95, 1.02) * (E.laps ? E.laps.length * 25 : 100) / ((E.laps ? E.laps.length * 25 : 100)), pers: pick(["steady", "rocket", "closer", "turner"]) }));
  const title = `🏟️ ${E.name}`;
  if (E.kind === "pool") beginRace({ kind: "pool", title, laps: E.laps, field, myLane: 3, myTeam: myNation().c, meet: 6, id: "gw_" + i, gamesEv: i });
  else if (E.kind === "relay") beginRace({ kind: "relay", title, laps: E.laps, rivals: meetRivals(6), meet: 6, id: "gw_" + i, gamesEv: i });
  else if (E.kind === "dive") beginRace({ kind: "dive", ev: E.ev, title, id: "gw_" + i, gamesEv: i });
  else beginRace({ kind: "ocean", ocean: E.ocean, title, rivals: meetRivals(6).slice(0, 3), meet: 6, id: "gw_" + i, gamesEv: i });
  if (P) P.stam = clamp(G.energy / 100, 0.45, 1);   // a tired week shows in the race
  if (E.kind === "pool" && !simMode) field.forEach((f, k) => setTimeout(() => { if (state === "race") announce(`Lane ${f.lane + 1}: ${f.name.slice(3)}, ${NATIONS[k].n}!`); }, 300 + k * 600));
}
const GAMES = { on: false, cur: -1 };
function gamesAfter(place) {
  const G = gw(), i = GAMES.cur, E = GW_EVENTS[i]; GAMES.on = false; if (!E || G.results[i]) return;
  G.results[i] = { place }; G.energy = Math.max(0, G.energy - E.cost); G.ev = i + 1;
  const add = (c, k) => { const m = G.medals[c] || (G.medals[c] = [0, 0, 0]); m[k]++; };
  // medals for this event: your place, the rest go to nations by their strength
  const order = NATIONS.slice().sort(() => Math.random() - 0.5).sort((a, b) => NATIONS.indexOf(a) - NATIONS.indexOf(b) + (Math.random() - 0.5) * 6);
  let k = 0; for (let pl = 1; pl <= 3; pl++) { if (place === pl) add(myNation().c, pl - 1); else add(order[k++].c, pl - 1); }
  // other events of the day happen too
  for (let j = 0; j < 2; j++) { const o = NATIONS.slice().sort(() => Math.random() - 0.5); for (let pl = 0; pl < 3; pl++) add(o[pl].c, pl); }
  persist();
  gamesHub(place && place <= 3 ? `${["🥇 GOLD", "🥈 SILVER", "🥉 BRONZE"][place - 1]} for ${myNation().n} in the ${E.name}! The crowd goes wild! 🎉` : `${ord(place || 8)} in the ${E.name} — the experience will help!` + ` · Also today: ${pick(GW_OTHER)} and ${pick(GW_OTHER)}.`);
}
// capture results of every games event, and send you back to the Games
{ const _fr3 = funResults; funResults = function (title, place, rows, sub, extra) { if (race && race.def && race.def.gamesEv != null) GAMES.funPlace = place; _fr3(title, place, rows, sub, extra); }; }
// when a Games event's results screen appears (after any replay), point the button back to the Games
function gamesWatch() { if (state !== "results" || !race || !race.def || race.def.gamesEv == null || race._gw) return; race._gw = true; const me = race.me;
  const place = race.kind === "dive" ? GAMES.funPlace : me && !me.dq && !me.dnf ? (me.place || null) : null; GAMES.funPlace = null; gamesResults(place); }
function gamesResults(place) { GAMES.lastPlace = place; const b = $("resMenu"); if (!b) return; b.style.display = ""; b.textContent = "🏟️ Back to the Games"; b.onclick = () => { leaveRace(); gamesAfter(GAMES.lastPlace); }; $("resRetry").style.display = "none"; $("resNext").style.display = "none"; }
// ---------- ceremonies ----------
function ceremony(kind, done) {
  hideScreens(); clearModels(); clearOcean(); clearFun(); showWorld("pool"); setVenue(2); state = "ceremony"; const C = CER; C.t = 0; C.kind = kind; C.done = done;
  clearPeople(); fillStands(NATIONS.map(N => ({ code: N.c, c1: N.col, c2: 0xffffff })), meName());
  C.groups = allNations().map((N, k) => { const ppl = []; for (let j = 0; j < 3; j++) { const p = addPerson({ x: -POOL_W / 2 - 2.5 - j * 0.9, y: 0.15, z: -6 - k * 3, ry: 0, kid: true, pose: "walk", shirt: N.col }); p.char = j % 2 ? "swim_girl" : "swim_boy"; ppl.push(p); } signFor(ppl[1], N.f + " " + N.n.toUpperCase(), "#" + new THREE.Color(N.col).getHexString()); return ppl; });
  if (!C.torch) { C.torch = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 8, 12), toon(0xd8d8d8)); pole.position.y = 4; C.torch.add(pole); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.8, 1, 16), toon(0xffd23a)); bowl.position.y = 8.4; C.torch.add(bowl);
    C.flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("🔥"), transparent: true })); C.flame.position.y = 10; C.flame.scale.setScalar(0.01); C.torch.add(C.flame); C.torch.position.set(0, 0, POOL_LEN + 6); scene.add(C.torch); }
  C.torch.visible = true; C.flame.scale.setScalar(0.01);
  cerHUD().style.display = ""; $("cerTxt").textContent = kind === "open" ? "🎺 Opening ceremony — the teams parade in!" : "🎆 Closing ceremony"; try { SFX.fanfare(); } catch (e) {}
}
const CER = { t: 0 };
function cerHUD() { let h = document.getElementById("cerHud"); if (h) return h; h = document.createElement("div"); h.id = "cerHud"; h.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:8;background:#fffe;border-radius:14px;padding:8px 16px;font-weight:900;font-size:18px;display:none;text-align:center";
  h.innerHTML = `<span id="cerTxt"></span> <button id="cerSkip" style="margin-left:10px">Skip ▶</button>`; document.body.appendChild(h); $("cerSkip").onclick = () => cerEnd(); return h; }
function cerTick(dt) {
  const C = CER; C.t += dt; const t = C.t;
  C.groups.forEach((ppl, k) => ppl.forEach((p, j) => { const z = -6 - k * 3 + Math.min(t * 2.2, 30 + k * 0); p.z = Math.min(z, POOL_LEN + 2 - k * 2.6 - j * 0.2); p.walkTo = null; p.pose = p.z < POOL_LEN + 1 - k * 2.6 ? "walk" : "wave"; }));
  if (t > 7 && !C.lit) { C.lit = true; $("cerTxt").textContent = C.kind === "open" ? "🔥 The torch is lit — let the Games begin!" : "🏅 Thank you, champions!"; try { SFX.cheer(); } catch (e) {} fireworksShow(10); crowd.hype = 1; PEOPLE.wave = -3; }
  if (C.lit) C.flame.scale.setScalar(Math.min(4, (t - 7) * 3) * (1 + Math.sin(t * 12) * 0.06));
  if (t > 12) cerEnd();
}
function cerEnd() { if (state !== "ceremony") return; cerHUD().style.display = "none"; if (CER.torch) CER.torch.visible = false; CER.lit = false; clearPeople(); state = "menu"; const f = CER.done; CER.done = null; if (f) f(); }
function openingCeremony() { ceremony("open", () => { gw().opened = true; persist(); gamesHub("🔥 The Games are open! Your first event is the 100 m Freestyle."); }); }
function closingCeremony() { ceremony("close", () => { const G = gw(), table = allNations().map(N => ({ N, m: G.medals[N.c] || [0, 0, 0] })).sort((a, b) => b.m[0] - a.m[0] || b.m[1] - a.m[1] || b.m[2] - a.m[2]), mine = table.findIndex(t => t.N.me) + 1, my = (G.medals[myNation().c] || [0, 0, 0]);
    G.done = true; if (mine === 1) { award("champion"); } save.coins += my[0] * 50 + my[1] * 30 + my[2] * 15; persist(); refreshCoins();
    funScreen("🎆 Big Games Week — final medal table", `<div class="panel" style="padding:16px;text-align:center"><h2>${mine === 1 ? "🏆 " + myNation().n + " TOPS THE MEDAL TABLE!" : myNation().n + " finished " + ord(mine)}</h2><p style="font-weight:800">Your medals: 🥇${my[0]} 🥈${my[1]} 🥉${my[2]} · 🪙 +${my[0] * 50 + my[1] * 30 + my[2] * 15}</p>
      <div class="jtable" style="max-width:420px;margin:0 auto">${table.map((t, i) => `<div class="${t.N.me ? "me" : ""}"><span>${i + 1}. ${t.N.f} ${t.N.n}</span><b>🥇${t.m[0]} 🥈${t.m[1]} 🥉${t.m[2]}</b></div>`).join("")}</div><button class="big" id="gwEnd" style="margin-top:12px">🏠 Menu</button></div>`, "bgMeet");
    if (mine === 1) confettiDom2 && confettiDom2(); $("gwEnd").onclick = () => go("menu"); }); }
{ const _stG = step; step = function (dt) { _stG(dt); if (state === "ceremony") cerTick(dt); gamesWatch(); }; }
{ const _ucG = updateCamera; updateCamera = function (dt) { if (state === "ceremony") { const a = CER.t * 0.12; camera.position.set(Math.sin(a) * 30, 11, POOL_LEN / 2 + Math.cos(a) * 30); camera.lookAt(0, 2, POOL_LEN / 2); return; } _ucG(dt); }; }
// main menu tile, and a co-op Group Dive in Party Mode
{ const t0 = document.querySelector('#menu [data-go="cup"]'); if (t0) { const t = document.createElement("button"); t.className = "tile panel"; t.innerHTML = `<span class="e">🏟️</span><b>Big Games Week</b><span>5 days of races, diving and open water — win medals for your team!</span>`; t.onclick = () => { SFX.init(); gamesHub(); }; t0.parentNode.insertBefore(t, t0); } }
if (typeof renderParty === "function") { const _rp = renderParty; renderParty = function () { _rp(); const host = document.querySelector("#funBody .panel:last-child"); if (!host || typeof startDive !== "function") return; const b = document.createElement("button"); b.className = "big"; b.style.marginLeft = "8px"; b.textContent = "🤿 Co-op Group Dive";
    b.onclick = () => { const names = [...document.querySelectorAll("#pNames input")].map(i => i.value.trim()).filter(Boolean); startDive({ friends: true }); const D = DD; D.friends.forEach((f, k) => { if (names[k + 1]) f.t = Object.assign({}, f.t, { name: names[k + 1] }); }); toast(`🤿 Team dive! ${names.join(", ") || "Everyone"} — scan as many creatures as you can together!`); };
    const row = host.querySelector(".row:last-child") || host; row.appendChild(b); }; }
window.__gw = { gamesHub, gamesEvent, gamesAfter, GAMES, CER };
