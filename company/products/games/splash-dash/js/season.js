"use strict";
// Splash Dash — My Season: home hub with a calendar, age groups, walkable swim meets (clock, heat sheet, announcements,
// marshalling, snack bar, warm-up pool, coach), meet trophies and a trophy shelf. Quick Race etc. stay on the menu.

// ---------------- age groups ----------------
const AGE_GROUPS = [
  { id: "8U",    name: "8 & Under", min: 0,  max: 8,  pace: 1.12, events: [["free", 1], ["back", 1], ["breast", 1], ["fly", 1], ["free", 2]] },
  { id: "9-10",  name: "9–10",      min: 9,  max: 10, pace: 1.27, events: [["free", 2], ["back", 2], ["breast", 2], ["fly", 2], ["free", 4], ["im", 4]] },
  { id: "11-12", name: "11–12",     min: 11, max: 12, pace: 1.42, events: [["free", 2], ["free", 4], ["back", 4], ["breast", 4], ["fly", 2], ["im", 4]] },
  { id: "13-14", name: "13–14",     min: 13, max: 14, pace: 1.57, events: [["free", 4], ["free", 8], ["back", 4], ["breast", 4], ["fly", 4], ["im", 8]] },
  { id: "open",  name: "Open (15+)",min: 15, max: 99, pace: 1.7,  events: [["free", 2], ["free", 4], ["free", 8], ["fly", 4], ["im", 8]] }
];
const groupOf = age => AGE_GROUPS.find(g => age >= g.min && age <= g.max) || AGE_GROUPS[0];
const evLaps = (st, n) => st === "im" ? (n === 4 ? ["fly", "back", "breast", "free"] : ["fly", "fly", "back", "back", "breast", "breast", "free", "free"]) : L(st, n);
const evName = (st, n) => (n * 25) + " m " + (st === "im" ? "Individual Medley" : STROKES[st].name);
// every rival has an age, so they race in their own age group
const RIVAL_AGE = id => 7 + (strHash(id) % 9);
const SEASON_FINALS = ["Sectionals", "Junior Championships", "Grand Final"];
const MEET_NAMES = ["Splashville Invitational", "Dolphin Club Open", "Seaside Sprint Meet", "Lakeview Classic", "Coral Bay Cup", "Riverside Relays", "Sunshine Splash", "Harbour Heats"];
const MEET_DAYS = [4, 8, 11, 14];
const FOODS = {
  water:   { name: "Water", cost: 2, kind: "steady", sta: 0.05, tip: "Steady: a little extra stamina" },
  banana:  { name: "Banana", cost: 4, kind: "steady", sta: 0.1, tip: "Steady energy for the whole race" },
  sports:  { name: "Sports drink", cost: 6, kind: "burst", spd: 0.04, sta: 0.05, tip: "A quick boost at the start" },
  pizza:   { name: "Pizza slice", cost: 8, kind: "junk", spd: 0.06, tip: "Big burst… then a crash!" },
  icecream:{ name: "Ice cream", cost: 6, kind: "junk", spd: 0.05, tip: "Yum! Burst, then sleepy" },
  chips:   { name: "Hot chips", cost: 5, kind: "junk", spd: 0.05, tip: "Burst, then a crash" }
};
const TROPHY_ART = { bronze: "s4_t_bronze", silver: "s4_t_silver", gold: "s4_t_gold", grand: "s4_t_grand" };

// ---------------- save ----------------
function sea() { if (!save.sea || typeof save.sea !== "object") save.sea = {}; const S = save.sea; if (S.day == null) Object.assign(S, { started: false, age: 9, season: 1, day: 1, energy: 90, fatigue: 10, trophies: [], log: {}, boost: 0, meetsWon: 0 }); return S; }
const seasonFinalName = s => SEASON_FINALS[Math.min(s - 1, SEASON_FINALS.length - 1)];
const meetNameFor = (season, day) => day === 14 ? seasonFinalName(season) : MEET_NAMES[(season * 3 + MEET_DAYS.indexOf(day)) % MEET_NAMES.length];

// ---------------- home hub ----------------
function renderHome() {
  const S = sea();
  if (!S.started) return renderAgePick();
  const G = groupOf(S.age), meetToday = MEET_DAYS.includes(S.day);
  const cal = Array.from({ length: 14 }, (_, i) => { const d = i + 1, isMeet = MEET_DAYS.includes(d), did = S.log[d];
    return `<div class="cal ${d === S.day ? "today" : ""} ${d < S.day ? "past" : ""}"><small>Day ${d}</small><b>${did ? { practice: "🏋️", rest: "😴", fun: "🎈", meet: "🏊", skip: "–" }[did] : isMeet ? (d === 14 ? "🏆" : "🏊") : d === S.day ? "❓" : "·"}</b><small>${isMeet ? (d === 14 ? seasonFinalName(S.season) : "Meet") : ""}</small></div>`; }).join("");
  const tired = S.fatigue >= 60;
  funScreen("🏠 Home", `<div class="row panel" style="padding:10px 12px;margin-bottom:10px;font-weight:800;gap:14px;flex-wrap:wrap">
      <span>🎂 Age ${S.age} · ${G.name} group</span><span>📅 Season ${S.season} · Day ${S.day}/14</span>
      <span>⚡ Energy <i class="mbar"><b style="width:${S.energy}%"></b></i></span><span>😪 Tiredness <i class="mbar red"><b style="width:${S.fatigue}%"></b></i></span>
      ${["spd", "sta", "tec"].map(k => `<span>${STATS[k].emoji} ${save.stats[k]}</span>`).join("")}</div>
    <div class="calRow">${cal}</div>
    <div class="row panel" style="padding:8px 12px;margin:10px 0;font-weight:700"><img class="por" src="art/s3_coach.webp" data-fbc="#ff8a5a" data-fbt="🦭" style="width:50px;height:50px"><span>Coach Splash: “${meetToday ? "It's MEET DAY! Grab your cap and goggles — let's go!" : tired ? "You look worn out. A rest day will make you faster!" : S.energy < 40 ? "Low energy… maybe rest or have fun today." : "Practice makes you faster — but rest days matter too. Rivals train every day!"}”</span></div>
    <div class="tiles">${meetToday ? `<button class="tile panel" id="hMeet"><span class="e">🏊</span><b>Go to the meet!</b><span>${meetNameFor(S.season, S.day)} — ${G.name} events</span></button>` :
      `<button class="tile panel" data-pr="spd"><span class="e">💨</span><b>Practice: speed</b><span>Sprint 15 m with Coach · +stats, tiring</span></button>
       <button class="tile panel" data-pr="sta"><span class="e">❤️</span><b>Practice: stamina</b><span>Kickboard sets · +stats, tiring</span></button>
       <button class="tile panel" data-pr="tec"><span class="e">🎯</span><b>Practice: starts & turns</b><span>Tempo drill · +technique, tiring</span></button>
       <button class="tile panel" id="hRest"><span class="e">😴</span><b>Rest day</b><span>Recover energy. Rivals keep training though!</span></button>
       <button class="tile panel" id="hFun"><span class="e">🎈</span><b>Have fun</b><span>Free swim and party games</span></button>`}
      <button class="tile panel" id="hShelf"><span class="e">🏆</span><b>Trophy shelf</b><span>${S.trophies.length} trophies</span></button>
      <button class="tile panel" id="hLocker"><span class="e">🎽</span><b>Locker & pets</b><span>Swimwear, faces, pets</span></button></div>`, "bgHome");
  if (meetToday) $("hMeet").onclick = () => startMeet();
  else {
    $("funBody").querySelectorAll("[data-pr]").forEach(b => b.onclick = () => { if (S.fatigue >= 85) { toast("Too tired to practise — rest first! 😴"); return; } beginRace(Object.assign(TRAIN[b.dataset.pr](), { seasonDay: "practice" })); });
    $("hRest").onclick = () => endDay("rest"); $("hFun").onclick = () => { S.funPending = true; go("pool"); };
  }
  $("hShelf").onclick = () => renderShelf(); $("hLocker").onclick = () => go("locker");
  $("funBody").insertAdjacentHTML("afterbegin", `<button class="big" id="hWalk" style="margin-bottom:8px">🚶 Walk around my house</button>`); $("hWalk").onclick = () => enterHouse();
}
function renderAgePick() {
  funScreen("🏠 My Season", `<div class="panel" style="padding:18px;text-align:center"><h2>How old is your swimmer?</h2><p style="font-weight:700">Swimmers race against kids their own age. Younger groups swim shorter races. Each new season is a birthday — you move up!</p>
    <div class="row" style="justify-content:center;gap:8px">${[7, 8, 9, 10, 11, 12].map(a => `<button class="big" data-age="${a}" style="font-size:20px;padding:10px 18px">${a}</button>`).join("")}</div>
    <p style="color:var(--soft);font-weight:700">7–8: 8 & Under · 9–10 · 11–12 · then 13–14 and Open</p></div>`, "bgHome");
  $("funBody").querySelectorAll("[data-age]").forEach(b => b.onclick = () => { const S = sea(); S.age = +b.dataset.age; S.started = true; persist(); renderHome(); });
}
function renderShelf() {
  const S = sea();
  funScreen("🏆 Trophy shelf", `<div class="shelf">${S.trophies.length ? S.trophies.map(t => `<div class="tro"><img src="art/${TROPHY_ART[t.tier]}.webp" alt="" data-fb="🏆"><b>${t.name}</b><small>Season ${t.season} · age ${t.age}</small></div>`).join("") :
    `<p style="font-weight:700;padding:20px">No trophies yet — win a meet (most points in your age group) to fill this shelf!</p>`}</div><div class="row" style="margin-top:10px"><button class="big" id="shelfHome">🏠 Back home</button></div>`, "bgHome");
  $("shelfHome").onclick = () => go("home");
}
function endDay(kind) {
  const S = sea(); S.log[S.day] = kind;
  if (kind === "practice") { S.fatigue = Math.min(100, S.fatigue + 22); S.energy = Math.max(0, S.energy - 18); }
  if (kind === "rest") { S.fatigue = Math.max(0, S.fatigue - 40); S.energy = Math.min(100, S.energy + 40); }
  if (kind === "fun") { S.fatigue = Math.max(0, S.fatigue - 12); S.energy = Math.max(0, S.energy - 6); }
  if (kind === "meet") { S.fatigue = Math.min(100, S.fatigue + 15); S.energy = Math.max(0, S.energy - 25); }
  S.boost = +(S.boost + 0.004).toFixed(4);   // rivals train every day
  S.day++;
  if (S.day > 14) { S.season++; S.age++; S.day = 1; S.log = {}; S.boost = 0; S.energy = 90; S.fatigue = 10; persist(); leaveRace(); go("home"); birthday(); return; }
  persist(); leaveRace(); go("home");
}
function birthday() { const S = sea(), G = groupOf(S.age); msgBox("🎂 Happy birthday!", `You're ${S.age} now! New season ${S.season} — you swim in the <b>${G.name}</b> age group${S.age === G.min ? " with longer races" : ""}. Rivals got older too!`); confettiDom2(); }
function msgBox(title, html) { $("seaMsgT").innerHTML = title; $("seaMsgB").innerHTML = html; $("seaMsg").classList.add("on"); }

// ---------------- the meet ----------------
let MEET = null;
const meetG = new THREE.Group(); meetG.visible = false; pool.add(meetG);
const SPOTS = { tent: [-15, 0, 6], warm: [-18, 0, 17], snack: [-14.5, 0, -7], marshal: [6.5, 0, -6], board: [-3.5, 0, -7.5], coach: [-13.1, 0, 4.2], checkin: [-8, 0, -10] };
{
  const m = (geo, color, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, toon(color)); o.position.set(x, y, z); o.rotation.y = ry; meetG.add(o); return o; };
  const sign = (txt, x, y, z, ry, bg = "#1f4fa8") => { const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 30px Trebuchet MS"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2); });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); o.position.set(x, y, z); o.rotation.y = ry; meetG.add(o); return o; };
  // team tent
  const [tx, , tz] = SPOTS.tent; m(new THREE.ConeGeometry(2.6, 1.6, 4), 0xff6a5a, tx, 3.3, tz, Math.PI / 4); for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) m(new THREE.CylinderGeometry(0.06, 0.06, 2.5), 0x888888, tx + dx, 1.4, tz + dz);
  m(new THREE.BoxGeometry(3, 0.25, 0.6), 0x3a8ae0, tx, 0.55, tz + 1); sign("TEAM SPLASH", tx, 2.75, tz - 1.85, Math.PI, "#ff6a5a");
  // warm-up pool
  const [wx, , wz] = SPOTS.warm; m(new THREE.BoxGeometry(5.4, 0.2, 7.4), 0xffffff, wx, 0.12, wz); const wp = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), M.water); wp.rotation.x = -Math.PI / 2; wp.position.set(wx, 0.24, wz); meetG.add(wp); sign("WARM-UP POOL", wx, 1.6, wz - 3.9, 0, "#22a0c8");
  // snack bar
  const [sx, , sz] = SPOTS.snack; m(new THREE.BoxGeometry(3.6, 1.2, 1.2), 0xffd23a, sx, 0.75, sz); m(new THREE.BoxGeometry(3.8, 0.15, 1.6), 0xff6aa8, sx, 2.6, sz - 0.2); for (const dx of [-1.7, 1.7]) m(new THREE.CylinderGeometry(0.05, 0.05, 1.3), 0x888888, dx + sx, 1.95, sz + 0.4);
  sign("🍌 SNACK BAR 🍕", sx, 3.05, sz + 0.5, Math.PI, "#ff6aa8");
  // marshalling area (clerk of course)
  const [mx, , mz] = SPOTS.marshal; m(new THREE.BoxGeometry(4, 0.08, 3), 0x5ad06a, mx, 0.2, mz); m(new THREE.BoxGeometry(2.4, 0.5, 0.5), 0xf4f4f8, mx, 0.4, mz - 1.2); sign("MARSHALLING", mx, 1.6, mz - 1.55, Math.PI, "#2fae6a");
  for (let i = 0; i < 4; i++) m(new THREE.BoxGeometry(0.5, 0.45, 0.5), 0x3a8ae0, mx - 1.5 + i, 0.4, mz + 0.9);
  // heat sheet board
  const [bx, , bz] = SPOTS.board; m(new THREE.BoxGeometry(2.6, 1.8, 0.12), 0xf4f4f8, bx, 1.5, bz); m(new THREE.BoxGeometry(0.1, 1.4, 0.1), 0x555555, bx - 1.1, 0.7, bz); m(new THREE.BoxGeometry(0.1, 1.4, 0.1), 0x555555, bx + 1.1, 0.7, bz); sign("📋 HEAT SHEET", bx, 2.6, bz + 0.08, Math.PI, "#9a5ae0");
  for (let i = 0; i < 6; i++) m(new THREE.BoxGeometry(1.8, 0.08, 0.02), 0x9aaaba, bx, 2.0 - i * 0.2, bz - 0.07);
}
function myEvents(G, k) { const evs = G.events.map(([st, n]) => ({ st, n })); const out = []; for (let i = 0; i < 3; i++) out.push(evs[(k + i * 2) % evs.length]); return out.filter((e, i, a) => a.findIndex(x => x.st === e.st && x.n === e.n) === i); }
function startMeet() {
  const S = sea(), G = groupOf(S.age), final = S.day === 14, k = S.season * 5 + S.day;
  // program: 12 events across age groups; yours are marked
  const mine = myEvents(G, k), program = []; let gi = 0, mi = 0;
  for (let n = 1; n <= 12; n++) {
    const isMine = (n === 3 || n === 7 || n === 11) && mi < mine.length;
    const grp = isMine ? G : AGE_GROUPS[(gi++) % AGE_GROUPS.length]; const ev = isMine ? mine[mi++] : (() => { const e = grp.events[(n + k) % grp.events.length]; return { st: e[0], n: e[1] }; })();
    program.push({ num: n, group: grp, st: ev.st, n: ev.n, mine: isMine && grp === G, heat: 1 + (n % 3), lane: 3, name: `Event ${n} · ${grp.name} Mixed ${evName(ev.st, ev.n)}` });
  }
  const pool6 = Object.keys(RIVALS).filter(id => groupOf(RIVAL_AGE(id)) === G); while (pool6.length < 5) pool6.push(pick(Object.keys(RIVALS).filter(id => !pool6.includes(id))));
  MEET = { name: meetNameFor(S.season, S.day), final, G, program, cur: 0, t: 0, evLen: 42, calls: {}, pts: { you: 0 }, rivals: pool6.slice(0, 5), food: [], warm: 0, reminded: {}, results: [], noShows: 0, phase: "walk", sim: null };
  for (const id of MEET.rivals) MEET.pts[id] = 0;
  enterMeetWorld(true);
  msgBox("🏊 " + MEET.name, `Welcome to the meet! Your events (${G.name}): <b>${program.filter(e => e.mine).map(e => "Event " + e.num + " – " + evName(e.st, e.n)).join(", ")}</b>.<br>Listen for the calls and walk to the <b>🟩 Marshalling area</b> before your event — or you'll miss it! Visit the snack bar 🍌 and warm-up pool 🌊. Press <kbd>H</kbd> or 📋 for the heat sheet.`);
}
let meetMe = null, meetNPCs = [];
function enterMeetWorld(fresh) {
  hideScreens(); clearModels(); clearOcean(); clearFun(); showWorld("pool"); setVenue(MEET.final ? 2 : 0); meetG.visible = true;
  state = "meet"; document.body.classList.add("meetMode"); document.body.classList.remove("racing");
  meetMe = addModel(myLook()); meetMe.g.position.set(MEET.pos ? MEET.pos[0] : -8, 0.15, MEET.pos ? MEET.pos[1] : -12.5); meetMe.h = 0;
  meetNPCs = [];
  const coach = makeAnimal("dolphin"); coach.size = 1.5; new THREE.TextureLoader().load("art/s3_coach.webp", t => { t.colorSpace = THREE.SRGBColorSpace; coach.sprite.material.map = t; coach.sprite.material.needsUpdate = true; }, undefined, () => {});
  coach.noFlip = true; scene.add(coach.g); models.push(coach); coach.g.position.set(...SPOTS.coach); meetNPCs.push({ m: coach, coach: true });
  MEET.rivals.slice(0, 4).forEach((id, i) => { const R = RIVALS[id]; const n = addModel(rivalLook(id, R.cap)); n.g.position.set(-13 + i * 2.2, 0.15, -2.5 - (i % 2) * 2.5); n.g.rotation.y = rnd(0, TAU); meetNPCs.push({ m: n, id, say: rnd(3, 12) }); });
  camInit = false; SFX.ambient("crowd");
  if (fresh) MEET.cur = 0;
}
function leaveMeetWorld() { meetG.visible = false; document.body.classList.remove("meetMode"); meetMe = null; meetNPCs = []; }
const nearSpot = (k, r = 2.6) => meetMe && Math.hypot(meetMe.g.position.x - SPOTS[k][0], meetMe.g.position.z - SPOTS[k][2]) < r;
const atBlocks = () => meetMe && meetMe.g.position.z < -0.4 && meetMe.g.position.z > -3.2 && Math.abs(meetMe.g.position.x) < POOL_W / 2;
function announce(txt) { const el = $("announce"); el.textContent = "📢 " + txt; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); try { SFX.beep(false); } catch (e) {} if (typeof Music !== "undefined") Music.duck(2.5); }
function updateMeet(dt) {
  if (!MEET || !meetMe) return;
  const M2 = MEET, ev = M2.program[M2.cur];
  // walking
  const jx = (held.L ? 1 : 0) - (held.R ? 1 : 0) + (joy.x || 0), jz = (held.B ? 1 : 0) - (held.duck ? 1 : 0) + (joy.z || 0), len = Math.hypot(jx, jz);
  const g = meetMe.g; let mode = "stand";
  const run = held.spr || len > 1.6;
  if (len > 0.1 && M2.phase === "walk") { const sp = (run ? 4.4 : 2.4) * Math.min(1, len); g.position.x += jx / len * sp * dt; g.position.z += jz / len * sp * dt; meetMe.h = Math.atan2(jx, jz); mode = run ? "run" : "walk"; meetMe.moveSpeed = sp; }
  const p = g.position; deckClamp(p);
  g.rotation.y += angDiff(g.rotation.y, meetMe.h) * Math.min(1, dt * 10); p.y = 0.15;
  poseSwimmer(meetMe, "free", mode, tWorld, dt);
  if (M2.warmT > 0) { M2.warmT -= dt; if (Math.random() < 0.3) splash(SPOTS.warm[0] + rnd(-2, 2), 0.3, SPOTS.warm[2] + rnd(-3, 3), 3, 1, 1.5); }
  for (const n of meetNPCs) { if (n.coach) { poseAnimal(n.m, "free", "stand", tWorld, dt); continue; } npcLife(n, dt); if (n.say != null && (n.say -= dt) <= 0) { n.say = rnd(8, 16); say(pick(["Good luck! 🍀", "I'm so nervous 😬", "Did you hear the call?", "Snack bar has pizza 🍕", "My goggles keep fogging 😅", "Let's goooo! 💪", "Is it my event yet?", "Coach said: two hands on breaststroke!"]), n.m); } }
  // meet clock
  if (M2.phase === "walk") M2.t += dt;
  const T = M2.t, evT = T - M2.cur * M2.evLen;   // time inside the current event slot
  // calls for upcoming events
  for (let k = 0; k < 3; k++) { const e = M2.program[M2.cur + k]; if (!e) continue; const key = e.num + ":" + k; if (!M2.calls[key] && evT > 4) { M2.calls[key] = 1; if (k > 0 || evT < M2.evLen) announce(`Event ${e.num}, ${e.group.name} mixed ${evName(e.st, e.n)}, ${["final call — swimmers behind the blocks!", "second call", "first call"][k]}`); } }
  // coach reminder: 3 events before yours
  const nextMine = M2.program.slice(M2.cur).find(e => e.mine);
  if (nextMine && nextMine.num - ev.num === 3 && !M2.reminded[nextMine.num]) { M2.reminded[nextMine.num] = 1; say("Your " + evName(nextMine.st, nextMine.n) + " is in 3 events! 🏊", meetNPCs[0].m); toast("🦭 Coach: your " + evName(nextMine.st, nextMine.n) + " is in 3 events!"); }
  // the current event starts after its calls
  if (evT >= M2.evLen - 6 && !M2.started && M2.phase === "walk") {
    M2.started = true;
    if (ev.mine) {
      if (nearSpot("marshal", 3) || atBlocks()) { M2.phase = "race"; M2.pos = [p.x, p.z]; startMeetRace(ev); return; }
      M2.noShows++; ev.noShow = true; M2.results.push({ ev, place: null, noShow: true });
      msgBox("😢 No show", `You missed <b>Event ${ev.num} – ${evName(ev.st, ev.n)}</b>. The swimmers were already behind the blocks! Listen for the calls and walk to the <b>🟩 Marshalling area</b> next time. The meet goes on…`);
      simulateOther(ev, true);
    } else simulateOther(ev, false);
  }
  if (evT >= M2.evLen && M2.phase === "walk") { M2.cur++; M2.started = false; if (M2.cur >= M2.program.length) { endMeet(); return; } }
  // background races: simple swimmers in the pool
  if (M2.sim) { const s2 = M2.sim; s2.t += dt; for (const r of s2.sw) { r.d += r.v * dt; const lap = Math.floor(r.d / 25), sd = r.d - lap * 25; const z = lap % 2 ? 25 - sd : sd;
      r.m.g.position.set(laneX(r.lane), 0, clamp(z, 0.3, 24.7)); r.m.g.rotation.y = lap % 2 ? Math.PI : 0; r.m.phase += dt * 7; poseSwimmer(r.m, s2.st === "im" ? "free" : s2.st, r.d >= s2.dist ? "tread" : "swim", tWorld, dt); if (r.d >= s2.dist) r.v = 0;
      else { const n2 = Math.floor(r.m.phase / Math.PI); if (n2 !== r.sp) { r.sp = n2; splash(laneX(r.lane) + rnd(-0.3, 0.3), 0.05, r.m.g.position.z + (lap % 2 ? -0.7 : 0.7), 5, 1.2, 1.8); } if (Math.random() < dt * 4) ripple(laneX(r.lane), 0, r.m.g.position.z, 0.6); } }
    if (s2.sw.every(r => r.v === 0) && !s2.done) { s2.done = true; } }
  meetHUD(ev, evT, nextMine);
}
// keep walkers on the deck and out of the competition pool
function deckClamp(p) {
  p.x = clamp(p.x, -24, 12.5); p.z = clamp(p.z, -13.5, 32);
  const PW = POOL_W / 2 + 0.6; if (Math.abs(p.x) < PW && p.z > -0.35 && p.z < 25.4) { const dx = Math.abs(p.x) - PW, dz1 = p.z + 0.35, dz2 = 25.4 - p.z; if (-dx < Math.min(dz1, dz2)) p.x = Math.sign(p.x || 1) * PW; else if (dz1 < dz2) p.z = -0.35; else p.z = 25.4; }
}
// other swimmers have a little life: walk somewhere, then cheer, sit, stretch or look around, then walk again
const NPC_SPOTS = [[-14.5, -4.5], [-15, 3.5], [-18, 13.2], [-3.5, -5.6], [5, -4.2], [-7, -2], [11.6, 4], [11.6, 14], [-20, 8], [-12, 22], [1, -9], [-20, -9], [-8, -8.6]];
function npcLife(n, dt) {
  const g = n.m.g, p = g.position;
  if (!n.path || (!n.path.length && (n.act -= dt) <= 0)) {
    n.act = rnd(3, 8); n.doing = pick(["stand", "stand", "celebrate", "sit", "stretch", "look"]);
    const to = pick(NPC_SPOTS), tx = to[0] + rnd(-1, 1), tz = to[1] + rnd(-1, 1);
    const PW = POOL_W / 2 + 0.6; n.path = []; if ((p.x < -PW && tx > PW) || (p.x > PW && tx < -PW) || (Math.abs(p.x) < PW && Math.abs(tx) < PW)) { n.path.push([p.x < 0 ? -PW - 1 : PW + 1, -2.4]); n.path.push([tx < 0 ? -PW - 1 : PW + 1, -2.4]); }
    n.path.push([tx, tz]); n.speed = n.runner ? 3.8 : rnd(1.2, 2);
  }
  let mode = n.doing || "stand";
  if (n.path.length) {
    const [tx, tz] = n.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.3) n.path.shift(); else { const sp = n.speed; p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; n.h = Math.atan2(dx, dz); mode = sp > 3 ? "run" : "walk"; n.m.moveSpeed = sp; }
  }
  deckClamp(p); p.y = 0.15; g.rotation.y += angDiff(g.rotation.y, n.h || 0) * Math.min(1, dt * 8);
  poseSwimmer(n.m, "free", mode, tWorld + p.x, dt);
}
function simulateOther(ev, mineMissed) {
  const M2 = MEET; if (M2.sim) for (const r of M2.sim.sw) { scene.remove(r.m.g); const i = models.indexOf(r.m); if (i >= 0) models.splice(i, 1); }
  const pace = ev.group.pace * 0.9, dist = ev.n * 25, sw = [];
  for (let i = 0; i < 6; i++) { const m = makeSwimmer(rivalLook("x" + ev.num + i, [0xe8453c, 0xffd23a, 0x2f5fd8, 0x5ad06a, 0xff8a2a, 0x9a5ae0][i])); scene.add(m.g); models.push(m); sw.push({ m, lane: i, d: 0, v: pace * rnd(0.9, 1.05) * (dist / Math.max(dist, M2.evLen * pace * 0.8)) * 2.2 }); }
  M2.sim = { sw, st: ev.st, dist, t: 0 };
  if (mineMissed) { const pts = [9, 7, 6, 5, 4]; M2.rivals.forEach((id, i) => { M2.pts[id] += pts[i] || 2; }); }
}
function say(txt, m) { if (typeof emote !== "function" || !m) return; emote(txt, m); const b = emoBubbles[emoBubbles.length - 1]; if (b) { b.d.classList.add("say"); b.t = 3.2; } }
function meetHUD(ev, evT, nextMine) {
  const M2 = MEET, clock = 9 * 60 + Math.floor(M2.t / M2.evLen * 9 + M2.t * 0.0), hh = Math.floor((9 * 60 + M2.cur * 9 + Math.floor(evT / M2.evLen * 9)) / 60), mm = (M2.cur * 9 + Math.floor(evT / M2.evLen * 9)) % 60;
  $("mtTop").innerHTML = `<b>${M2.name}</b> · 🕘 ${hh}:${String(mm).padStart(2, "0")} · Now: Event ${ev.num} — ${ev.group.name} ${evName(ev.st, ev.n)}${ev.mine ? " ⭐ YOURS" : ""}`;
  const near = nearSpot("snack") ? "Space: 🍌 buy a snack" : nearSpot("warm", 4) ? "Space: 🌊 warm-up lap" : nearSpot("board") ? "Space: 📋 read the heat sheet" : nearSpot("marshal", 3) ? "✅ You're in the marshalling area" : atBlocks() ? "✅ You're behind the blocks" : "";
  const nm = nextMine ? `Your next: <b>Event ${nextMine.num}</b> (${evName(nextMine.st, nextMine.n)}) — ${nextMine.num === ev.num ? "<span class='hot'>NOW! Go to marshalling!</span>" : "in " + (nextMine.num - ev.num) + " event" + (nextMine.num - ev.num > 1 ? "s" : "")}` : "No more events for you — enjoy the meet!";
  $("mtNext").innerHTML = nm + (near ? `<br><span class="hint">${near}</span>` : "");
  const arrowTo = nextMine && nextMine.num - ev.num <= 1 ? SPOTS.marshal : null; $("mtArrow").style.display = arrowTo ? "" : "none";
  if (arrowTo && meetMe) { const a = Math.atan2(arrowTo[0] - meetMe.g.position.x, arrowTo[2] - meetMe.g.position.z); $("mtArrow").style.transform = `rotate(${-a * 180 / Math.PI + 180}deg)`; }
}
function meetInput(a) {
  if (!MEET || MEET.phase !== "walk") return;
  if (a === "act") { if (nearSpot("snack")) openSnack(); else if (nearSpot("warm", 4)) warmUp(); else if (nearSpot("board")) openHeatSheet(); }
}
function warmUp() { const M2 = MEET; M2.warm++; M2.warmT = 2.5; try { SFX.splash(1); } catch (e) {} toast(M2.warm <= 2 ? "🌊 Warm-up lap " + M2.warm + " — your muscles feel ready!" : "😮‍💨 Lap " + M2.warm + " — careful, you're getting tired!"); }
function openSnack(home) {
  const price = F => home ? Math.max(1, Math.ceil(F.cost / 2)) : F.cost;
  $("snackList").innerHTML = Object.keys(FOODS).map(k => { const F = FOODS[k]; return `<button class="snack panel" data-f="${k}"><img src="art/f_${k}.webp" alt="" data-fb="🍽️"><b>${F.name}</b><small>${home ? (F.kind === "junk" ? "Tasty! A bit of energy, but too much = tummy ache" : "Gives you energy") : F.tip}</small><span>🪙 ${price(F)}</span></button>`; }).join("");
  fixImgs($("snackList")); $("snackOv").classList.add("on");
  $("snackList").querySelectorAll("[data-f]").forEach(b => b.onclick = () => { const F = FOODS[b.dataset.f]; if (save.coins < price(F)) { toast("Not enough coins 🪙"); return; } save.coins -= price(F); persist(); refreshCoins();
    if (home) { const S = sea(); S.ate = (S.ateDay === S.day ? S.ate || 0 : 0) + 1; S.ateDay = S.day; if (S.ate > 3) { S.energy = Math.max(0, S.energy - 10); toast("🤢 Tummy ache… too many snacks today!"); } else { S.energy = Math.min(100, S.energy + (F.kind === "junk" ? 6 : F.kind === "burst" ? 8 : 10)); toast("😋 " + F.name + " — energy up!"); } persist(); try { SFX.coin(); } catch (e) {} return; }
    MEET.food.push(b.dataset.f);
    toast(MEET.food.length > 3 ? "🤢 Uh oh… that's a lot of food. Tummy ache coming!" : "😋 Yum! " + F.name); try { SFX.coin(); } catch (e) {} });
}
function openHeatSheet() {
  const M2 = MEET;
  $("heatList").innerHTML = M2.program.map((e, i) => `<div class="hs ${e.mine ? "mine" : ""} ${i < M2.cur ? "done" : ""} ${i === M2.cur ? "now" : ""}"><b>${e.num}</b><span>${e.group.name} Mixed ${evName(e.st, e.n)}</span><span>${e.mine ? "⭐ YOU · Heat " + e.heat + " · Lane " + e.lane : ""}${e.noShow ? " · ❌ no show" : ""}${i === M2.cur ? " ◀ now" : ""}</span></div>`).join("");
  $("heatOv").classList.add("on");
}
// effects of food, warm-ups and tiredness on the next race
function seasonPrep(P2, def) {
  const S = sea(), M2 = MEET, f = (M2 && M2.food) || [];
  P2.stam = clamp(0.55 + S.energy / 220, 0.6, 1); P2.seaSpd = 1 - (S.fatigue >= 60 ? 0.05 : 0);
  let note = [];
  for (const k of f) { const F = FOODS[k]; if (F.sta) P2.stam = Math.min(1, P2.stam + F.sta); if (F.kind === "burst" || F.kind === "junk") { P2.burst = (P2.burst || 0) + F.spd; P2.crash = (P2.crash || 0) + (F.kind === "junk" ? F.spd * 1.3 : 0); } }
  if (f.length > 3) { P2.seaSpd *= 0.9; note.push("🤢 tummy ache"); }
  if (M2) { if (M2.warm >= 1 && M2.warm <= 2) { P2.seaSpd *= 1.03; note.push("🔥 warmed up"); } if (M2.warm >= 3) { P2.stam *= 0.9; note.push("😮‍💨 tired from warm-ups"); } M2.food = []; M2.warm = 0; }
  if (S.fatigue >= 60) note.push("😪 tired");
  if (P2.burst) note.push(P2.crash ? "🍕 sugar rush (then a crash!)" : "⚡ sports drink");
  if (note.length) setTimeout(() => toast(note.join(" · ")), 300);
}
function seasonSpeedMul(T) { if (!P || !P.seaSpd) return 1; let m = P.seaSpd; if (P.burst && T < 8) m *= 1 + P.burst; if (P.crash && T >= 8) m *= 1 - P.crash; return m; }
function startMeetRace(ev) {
  const M2 = MEET, S = sea();
  leaveMeetWorld();
  const def = { kind: "pool", seasonMeet: true, laps: evLaps(ev.st, ev.n), title: `Event ${ev.num} · ${M2.G.name} ${evName(ev.st, ev.n)}`, rivals: M2.rivals, meet: 0, agePace: M2.G.pace * (1 + S.boost) * (M2.final ? 1.04 : 1), id: "sea_" + M2.G.id + ev.st + ev.n, night: M2.final, ev };
  beginRace(def);
}
function seasonAfterRace(def, place, order) {
  const M2 = MEET; if (!M2) return; const pts = [9, 7, 6, 5, 4, 3];
  order.filter(e => e.time != null && !e.dq).forEach((e, i) => { if (M2.pts[e.id] != null) M2.pts[e.id] += pts[i] || 1; });
  M2.results.push({ ev: def.ev, place });
  $("resNext").style.display = ""; $("resNext").textContent = "↩ Back to the meet";
  $("resNext").onclick = () => { M2.phase = "walk"; M2.cur++; M2.started = false; if (M2.cur >= M2.program.length) { endMeet(); return; } enterMeetWorld(false); };
  $("resRetry").style.display = "none"; $("resMenu").style.display = "none";
}
function endMeet() {
  const M2 = MEET, S = sea(); if (!M2) return;
  const table = Object.keys(M2.pts).map(id => ({ id, name: id === "you" ? "You" : RIVALS[id].name, pts: M2.pts[id] })).sort((a, b) => b.pts - a.pts);
  const won = table[0].id === "you";
  let trophy = null;
  if (won) { const tier = M2.final ? (S.season >= 3 ? "grand" : "gold") : S.season >= 2 ? "silver" : "bronze"; trophy = { name: (M2.final ? "🏆 " : "") + M2.name + " — " + M2.G.name + " High Point", tier, season: S.season, age: S.age }; S.trophies.push(trophy); S.meetsWon++; save.coins += M2.final ? 150 : 60; }
  persist(); leaveMeetWorld(); clearModels(); state = "menu"; $("announce").classList.remove("on");
  funScreen("🏁 " + M2.name + " results", `<div class="panel" style="padding:16px;text-align:center">${trophy ? `<img src="art/${TROPHY_ART[trophy.tier]}.webp" alt="" data-fb="🏆" style="width:130px;height:130px;object-fit:contain"><h2>You won the meet! 🎉</h2><p style="font-weight:800">${trophy.name} trophy goes on your shelf · 🪙 +${M2.final ? 150 : 60}</p>` : `<h2>Meet finished!</h2><p style="font-weight:700">${table[0].name} won the ${M2.G.name} high-point award. You were ${ord(table.findIndex(t => t.id === "you") + 1)}.</p>`}
    <div class="jtable" style="max-width:420px;margin:0 auto">${table.map((t, i) => `<div class="${t.id === "you" ? "me" : ""}"><span>${i + 1}. ${t.name}</span><b>${t.pts} pts</b></div>`).join("")}</div>
    <p style="font-weight:700;color:var(--soft)">${M2.results.map(r => `Event ${r.ev.num}: ${r.noShow ? "❌ no show" : r.place ? ord(r.place) : "DQ/DNF"}`).join(" · ")}</p>
    <button class="big" id="meetHome">🏠 Go home</button></div>`, "bgMeet");
  if (trophy) confettiDom2();
  $("meetHome").onclick = () => { MEET = null; endDay("meet"); };
}
// phone joystick for walking around the meet
const joy = { x: 0, z: 0 };
{ const pad = $("joyPad"), knob = $("joyKnob"); let id = null, cx = 0, cy = 0;
  pad.addEventListener("pointerdown", e => { id = e.pointerId; const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; pad.setPointerCapture(id); move(e); });
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), max = 45; if (d > max) { dx = dx / d * max; dy = dy / d * max; } knob.style.transform = `translate(${dx}px,${dy}px)`; joy.x = -dx / max; joy.z = -dy / max; };
  pad.addEventListener("pointermove", move);
  const end = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.z = 0; knob.style.transform = ""; };
  pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end); }
$("seaMsgOk").onclick = () => $("seaMsg").classList.remove("on");
$("snackOk").onclick = () => $("snackOv").classList.remove("on");
$("heatOk").onclick = () => $("heatOv").classList.remove("on");
$("mtSheet").onclick = () => openHeatSheet();
$("mtSkip").onclick = () => { if (!MEET) return; const nm = MEET.program.slice(MEET.cur).find(e => e.mine); if (!nm) { MEET.t = MEET.program.length * MEET.evLen - 1; return; } const target = (nm.num - 1) * MEET.evLen - MEET.evLen + 3; if (target > MEET.t) { for (let c = MEET.cur; c < nm.num - 2; c++) simulateOther(MEET.program[c], false); MEET.t = target; MEET.cur = nm.num - 2; MEET.started = false; toast("⏩ Skipped ahead — your event is next! Head to marshalling."); } };
$("mtHome").onclick = () => { if (confirm && !confirm("Leave the meet? Your remaining events will be no-shows.")) return; MEET.t = MEET.program.length * MEET.evLen; for (const e of MEET.program.slice(MEET.cur)) if (e.mine) { e.noShow = true; MEET.results.push({ ev: e, noShow: true }); } endMeet(); };
