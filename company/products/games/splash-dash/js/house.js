"use strict";
// Splash Dash — a walkable 3D house for My Season. Walk up to things and press Space / E (or tap the label) to use them.
// The menu-style home (renderHome) stays as the "List view" fallback.

const houseG = new THREE.Group(); houseG.visible = false; scene.add(houseG);
const HOUSE = { items: [], built: false, theme: null };
let houseMe = null, houseReturn = false;
function buildHouse() {
  for (const c of [...houseG.children]) houseG.remove(c);
  HOUSE.items = []; HOUSE.solid = [];
  const sp = THEME === "space", C = sp ? { floor: 0x2a2f5a, wall: 0x3a3f7a, trim: 0x22e4ff, wood: 0x5a5a8a, rug: 0xff4fd8, grass: 0x2a2050 } : { floor: 0xd8a46a, wall: 0xfff0d8, trim: 0xffffff, wood: 0xa86a3a, rug: 0x5ab0e0, grass: 0x7ad06a };
  const box = (w, h, d, col, x, y, z, solid, opts) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(col, opts)); m.position.set(x, y, z); houseG.add(m); if (solid) HOUSE.solid.push([x - w / 2 - 0.35, x + w / 2 + 0.35, z - d / 2 - 0.35, z + d / 2 + 0.35]); return m; };
  const plane = (w, d, col, x, y, z, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(col, map ? { map } : {})); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); houseG.add(m); return m; };
  // floors: room, backyard grass, front path
  const boards = canvasTex(128, 128, (g, w, h) => { g.fillStyle = sp ? "#2a2f5a" : "#d8a46a"; g.fillRect(0, 0, w, h); g.strokeStyle = sp ? "#22e4ff55" : "#b8844a"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }, [6, 5]);
  plane(16, 12, 0xffffff, 0, 0.01, 0, boards); plane(9.5, 12, C.grass, 12.75, 0.005, 0); plane(9, 6, C.grass, 0, 0.005, -9);
  plane(5, 3.4, C.rug, 1, 0.02, 0.5);
  // walls (front wall is low so the camera can see in)
  box(16, 3.2, 0.25, C.wall, 0, 1.6, 6.1); box(0.25, 3.2, 12, C.wall, -8.1, 1.6, 0);
  box(0.25, 3.2, 5, C.wall, 8.1, 1.6, 3.5); box(0.25, 3.2, 5, C.wall, 8.1, 1.6, -3.5); box(0.25, 0.8, 2, C.wall, 8.1, 2.8, 0);
  box(6.8, 0.6, 0.25, C.wall, -4.6, 0.3, -6.1); box(6.8, 0.6, 0.25, C.wall, 4.6, 0.3, -6.1);
  for (const [x, z] of [[-1.25, -6.1], [1.25, -6.1]]) box(0.15, 2.6, 0.3, C.trim, x, 1.3, z);
  // windows with the backyard / stars
  const win = canvasTex(128, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sp ? "#0b0d26" : "#9ad8ff"); gr.addColorStop(1, sp ? "#3a2a8a" : "#dff4ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); if (sp) { g.fillStyle = "#fff"; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); g.fillStyle = "#ff6ad8"; g.beginPath(); g.arc(90, 30, 14, 0, 7); g.fill(); } else { g.fillStyle = "#fff"; g.beginPath(); g.arc(30, 25, 10, 0, 7); g.arc(44, 25, 13, 0, 7); g.fill(); } g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); });
  for (const x of [-5.5, 5.5]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: win })); m.position.set(x, 1.9, 5.96); m.rotation.y = Math.PI; houseG.add(m); }
  // posters (Gemini art)
  const poster = (file, x, y, z, ry, w = 1.2, h = 1.6) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff })); new THREE.TextureLoader().load("art/" + file, t => { t.colorSpace = THREE.SRGBColorSpace; m.material.map = t; m.material.needsUpdate = true; }, undefined, () => {}); m.position.set(x, y, z); m.rotation.y = ry; houseG.add(m); };
  poster("p_tomo.webp", -7.95, 1.9, 2.6, Math.PI / 2, 1.1, 1.1); poster("cover_" + THEME + ".jpg", -7.95, 2.0, -1.4, Math.PI / 2, 2.1, 1.2); poster("a_dolphin.webp", 7.95, 2.1, 4.2, -Math.PI / 2, 1.1, 1.1);
  // bed
  box(2.2, 0.45, 3.4, C.wood, -6.4, 0.3, 3.9, true); box(2.0, 0.25, 3.2, 0xffffff, -6.4, 0.62, 3.9); box(2.05, 0.2, 2.1, sp ? 0x6a5aff : 0x5ab0e0, -6.4, 0.78, 3.4); box(1.4, 0.22, 0.6, 0xfff6e0, -6.4, 0.85, 5.1); box(2.2, 1.0, 0.18, C.wood, -6.4, 0.75, 5.6);
  // wall calendar
  const cal = canvasTex(256, 192, drawCalendar); const calM = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.35), new THREE.MeshBasicMaterial({ map: cal })); calM.position.set(-2.4, 1.9, 5.96); calM.rotation.y = Math.PI; houseG.add(calM); HOUSE.calTex = cal;
  // trophy shelf with the real trophies
  box(3, 0.12, 0.5, C.wood, 2.6, 1.3, 5.75, false); box(3, 0.12, 0.5, C.wood, 2.6, 2.2, 5.75, false); box(0.12, 1.4, 0.5, C.wood, 1.1, 1.6, 5.75, true); box(0.12, 1.4, 0.5, C.wood, 4.1, 1.6, 5.75, true);
  (sea().trophies || []).slice(-8).forEach((t, i) => { const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("🏆"), transparent: true })); new THREE.TextureLoader().load("art/" + TROPHY_ART[t.tier] + ".webp", tx => { tx.colorSpace = THREE.SRGBColorSpace; s2.material.map = tx; s2.material.needsUpdate = true; }, undefined, () => {}); s2.scale.set(0.6, 0.6, 1); s2.position.set(1.5 + (i % 4) * 0.72, 1.68 + Math.floor(i / 4) * 0.9, 5.6); houseG.add(s2); });
  // wardrobe, TV desk, kitchen, pet bowl, table
  box(0.9, 2.6, 2.2, C.wood, -7.5, 1.3, -1.2, true); box(0.05, 2.3, 0.05, 0x333333, -7.04, 1.3, -1.2);
  box(1.0, 0.8, 2.2, C.wood, -7.4, 0.4, -4.2, true); box(0.15, 1.0, 1.7, 0x222222, -7.6, 1.45, -4.2); const scr = box(0.05, 0.85, 1.55, 0x22aaff, -7.5, 1.45, -4.2, false, { emissive: 0x1a6aa8 }); HOUSE.screen = scr;
  box(3.8, 1.0, 1.0, sp ? 0x8a8ac8 : 0xf4f4f4, 5.6, 0.5, 5.4, true); box(3.8, 0.1, 1.1, sp ? 0x22e4ff : 0x5a4a3a, 5.6, 1.05, 5.4); box(1.1, 2.4, 1.0, 0xe8f0f8, 7.3, 1.2, 3.9, true);
  for (const [x, col] of [[4.5, 0xff6a5a], [5.4, 0xffd23a], [6.2, 0x5ad06a]]) { const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), toon(col)); fruit.position.set(x, 1.2, 5.3); houseG.add(fruit); }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.18, 16), toon(0xff6aa8)); bowl.position.set(3.2, 0.1, -3.2); houseG.add(bowl);
  box(1.6, 0.7, 1.0, C.wood, 1.2, 0.35, 0.6, true);
  // front door, path and car
  const door = box(2.2, 2.6, 0.12, sp ? 0x22e4ff : 0x8a5a2a, 0, 1.3, -6.25); door.material.transparent = true; door.material.opacity = 0.35;
  box(2.2, 0.05, 5, 0xc8c8c8, 0, 0.01, -9.2);
  const car = new THREE.Group(); houseG.add(car); car.position.set(2.8, 0, -10.2);
  const cbox = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(col)); m.position.set(x, y, z); car.add(m); };
  cbox(2.2, 0.8, 4, sp ? 0x9a5ae0 : 0xe8453c, 0, 0.7, 0); cbox(1.9, 0.7, 2, sp ? 0x22e4ff : 0x9ad8ff, 0, 1.4, -0.2); for (const [x, z] of [[-1.05, 1.3], [1.05, 1.3], [-1.05, -1.3], [1.05, -1.3]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16), toon(0x222222)); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.4, z); car.add(wh); }
  HOUSE.solid.push([1.4, 4.2, -12.4, -8]);
  // backyard pool
  box(5.6, 0.3, 7.6, 0xffffff, 12.6, 0.12, 0); const water = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), M.water); water.rotation.x = -Math.PI / 2; water.position.set(12.6, 0.29, 0); houseG.add(water);
  HOUSE.solid.push([10.0, 15.2, -3.5, 3.5]);
  const lamp = new THREE.PointLight(sp ? 0x9a8aff : 0xffd8a0, 30, 16); lamp.position.set(0, 2.9, 1); houseG.add(lamp);
  const ceilLamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: sp ? 0x9a8aff : 0xfff2c8 })); ceilLamp.position.set(0, 3.0, 1); houseG.add(ceilLamp);
  // things you can use
  const S = sea(), meetDay = MEET_DAYS.includes(S.day);
  HOUSE.items = [
    { id: "bed", label: "😴 Bed — sleep (rest day)", at: [-6.4, -0.2 + 3.9 - 2.1], use: () => meetDay ? toast("It's meet day! Go out the front door to the car 🚗") : confirmSleep() },
    { id: "cal", label: "📅 Calendar", at: [-2.4, 5.0], use: () => showCalendar() },
    { id: "shelf", label: "🏆 Trophy shelf", at: [2.6, 5.0], use: () => { leaveHouse(); state = "menu"; houseReturn = true; renderShelf(); } },
    { id: "ward", label: "🎽 Wardrobe — swimwear & looks", at: [-6.6, -1.2], use: () => { houseReturn = true; go("locker"); } },
    { id: "tv", label: "📺 Computer — sticker book", at: [-6.5, -4.2], use: () => { houseReturn = true; go("stickers"); } },
    { id: "kitchen", label: "🍎 Kitchen — snacks (cheap!)", at: [5.6, 4.4], use: () => openSnack(true) },
    { id: "pet", label: "🐾 Pet bowl — feed your pet", at: [3.2, -2.4], use: () => { if ((save.eq.pet || "none") === "none") { toast("No pet yet — get one in the wardrobe's Pets tab!"); return; } petTrick(); toast("🐾 Yum! Your pet does a happy flip!"); } },
    { id: "door", label: meetDay ? "🚗 Car — GO TO THE MEET!" : "🚗 Car — drive to practice", at: [0, -8.2], use: () => meetDay ? (leaveHouse(), startMeet()) : choosePractice() },
    { id: "yard", label: "🏊 Backyard pool — have fun", at: [9.6, 0], use: () => { S.funPending = true; houseReturn = true; go("pool"); } }
  ];
  HOUSE.built = true; HOUSE.theme = THEME;
}
function drawCalendar(g, w, h) {
  const S = sea(); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8453c"; g.fillRect(0, 0, w, 34); g.fillStyle = "#fff"; g.font = "bold 22px Trebuchet MS"; g.textAlign = "center"; g.fillText("SEASON " + S.season, w / 2, 25);
  g.font = "bold 15px Trebuchet MS";
  for (let d = 1; d <= 14; d++) { const c = (d - 1) % 7, r = Math.floor((d - 1) / 7), x = 4 + c * 35.5, y = 40 + r * 74; g.strokeStyle = "#ccd"; g.strokeRect(x, y, 34, 70);
    if (d === S.day) { g.fillStyle = "#ffe14a"; g.fillRect(x + 1, y + 1, 32, 68); } g.fillStyle = d < S.day ? "#aaa" : "#1f3358"; g.fillText(d, x + 17, y + 18);
    g.font = "22px serif"; g.fillText(MEET_DAYS.includes(d) ? (d === 14 ? "🏆" : "🏊") : S.log[d] ? { practice: "🏋️", rest: "😴", fun: "🎈", meet: "✅" }[S.log[d]] || "" : "", x + 17, y + 52); g.font = "bold 15px Trebuchet MS"; }
}
function confirmSleep() { msgBox("😴 Go to sleep?", `A rest day recovers energy and tiredness. <br><button class="big" id="sleepYes">Sleep 💤</button>`); $("sleepYes").onclick = () => { $("seaMsg").classList.remove("on"); $("fade").classList.add("on"); setTimeout(() => { $("fade").classList.remove("on"); endDay("rest"); }, simMode ? 0 : 900); }; }
function choosePractice() { msgBox("🚗 Off to practice!", `Coach Splash is waiting at the pool. What do you want to work on?<br><div class="row" style="justify-content:center;margin-top:10px">${["spd", "sta", "tec"].map(k => `<button class="big" data-hp="${k}" style="font-size:15px;padding:8px 12px">${STATS[k].emoji} ${k === "tec" ? "Starts & turns" : STATS[k].name}</button>`).join("")}</div>`);
  $("seaMsgB").querySelectorAll("[data-hp]").forEach(b => b.onclick = () => { const S = sea(); $("seaMsg").classList.remove("on"); if (S.fatigue >= 85) { toast("Too tired to practise — sleep first! 😴"); return; } leaveHouse(); beginRace(Object.assign(TRAIN[b.dataset.hp](), { seasonDay: "practice" })); }); }
function showCalendar() { const S = sea(), next = MEET_DAYS.find(d => d >= S.day); msgBox("📅 Season " + S.season + " calendar", `<div class="calRow" style="margin:8px 0">${Array.from({ length: 14 }, (_, i) => { const d = i + 1; return `<div class="cal ${d === S.day ? "today" : ""} ${d < S.day ? "past" : ""}"><small>${d}</small><b>${MEET_DAYS.includes(d) ? (d === 14 ? "🏆" : "🏊") : S.log[d] ? { practice: "🏋️", rest: "😴", fun: "🎈", meet: "✅" }[S.log[d]] || "·" : "·"}</b></div>`; }).join("")}</div>${next ? `Next meet: <b>${meetNameFor(S.season, next)}</b> — ${next === S.day ? "TODAY!" : "in " + (next - S.day) + " day" + (next - S.day > 1 ? "s" : "")}` : ""}`); }
function enterHouse() {
  const S = sea(); if (!S.started) { renderAgePick(); return; }
  hideScreens(); clearModels(); clearOcean(); clearFun(); pool.visible = false; ocean.visible = false; if (typeof meetG !== "undefined") meetG.visible = false;
  buildHouse(); houseG.visible = true; applyMood(); scene.background = new THREE.Color(THEME === "space" ? 0x0b0d26 : 0xbfe6ff); scene.fog = null;
  state = "house"; document.body.classList.add("houseMode"); houseReturn = false;
  houseMe = addModel(myLook()); houseMe.g.position.set(HOUSE.spawn ? HOUSE.spawn[0] : -3, 0, HOUSE.spawn ? HOUSE.spawn[1] : 1); houseMe.h = 0; HOUSE.spawn = null; camInit = false;
  if (S.calledDay !== S.season * 100 + S.day) { S.calledDay = S.season * 100 + S.day; persist(); const next = MEET_DAYS.find(d => d >= S.day);
    setTimeout(() => { try { SFX.beep(true); } catch (e) {} toast(next === S.day ? "📞 Coach: It's MEET DAY! Grab your cap — the car is out front! 🚗" : "📞 Coach: The " + meetNameFor(S.season, next) + " is in " + (next - S.day) + " day" + (next - S.day > 1 ? "s" : "") + ". " + (S.fatigue > 55 ? "Get some rest!" : "Keep practising!")); }, simMode ? 0 : 900); }
  $("hsInfo").innerHTML = `🎂 Age ${S.age} · ${groupOf(S.age).name} · 📅 Season ${S.season}, day ${S.day}/14 · ⚡ ${Math.round(S.energy)} · 😪 ${Math.round(S.fatigue)}`;
  SFX.ambient(null);
}
function leaveHouse() { houseG.visible = false; document.body.classList.remove("houseMode"); $("hsLabel").style.display = "none"; houseMe = null; }
function houseFree(x, z) {
  const R = [[-7.6, 7.6, -5.6, 5.6], [7.2, 8.9, -0.9, 0.9], [8.4, 16.8, -5.6, 5.6], [-1.0, 1.0, -7.2, -5.2], [-4.2, 4.2, -12.6, -6.7]];
  if (!R.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)) return false;
  return !HOUSE.solid.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
}
let houseNear = null;
function updateHouse(dt) {
  if (!houseMe) return;
  const jx = (held.L ? 1 : 0) - (held.R ? 1 : 0) + (joy.x || 0), jz = (held.B ? 1 : 0) - (held.duck ? 1 : 0) + (joy.z || 0), len = Math.hypot(jx, jz), g = houseMe.g, p = g.position;
  let mode = "stand"; const run = held.spr || len > 1.6;
  if (len > 0.1 && !$("seaMsg").classList.contains("on") && !$("snackOv").classList.contains("on")) {
    const sp = (run ? 4.2 : 2.3) * Math.min(1, len), nx = p.x + jx / len * sp * dt, nz = p.z + jz / len * sp * dt;
    if (houseFree(nx, nz)) { p.x = nx; p.z = nz; } else if (houseFree(nx, p.z)) p.x = nx; else if (houseFree(p.x, nz)) p.z = nz;
    houseMe.h = Math.atan2(jx, jz); mode = run ? "run" : "walk"; houseMe.moveSpeed = sp;
  }
  g.rotation.y += angDiff(g.rotation.y, houseMe.h) * Math.min(1, dt * 10); p.y = 0;
  poseSwimmer(houseMe, "free", mode, tWorld, dt);
  // nearest thing to use
  let best = null, bd = 1.7; for (const it of HOUSE.items) { const d = Math.hypot(it.at[0] - p.x, it.at[1] - p.z); if (d < bd) { bd = d; best = it; } }
  houseNear = best; const lab = $("hsLabel");
  if (best) { _v.set(best.at[0], 2.2, best.at[1]).project(camera); lab.style.display = "block"; lab.style.left = ((_v.x + 1) / 2 * innerWidth) + "px"; lab.style.top = ((1 - _v.y) / 2 * innerHeight) + "px"; lab.innerHTML = best.label + `<small>${document.body.classList.contains("touch") ? "tap here" : "press Space / E"}</small>`; }
  else lab.style.display = "none";
  if (HOUSE.screen) HOUSE.screen.material.emissiveIntensity = 0.7 + Math.sin(tWorld * 3) * 0.2;
}
function houseUse() { if (!houseMe) return; if (houseNear && !$("seaMsg").classList.contains("on")) { const it = houseNear; HOUSE.spawn = [houseMe.g.position.x, houseMe.g.position.z]; it.use(); } }
$("hsLabel").addEventListener("pointerdown", e => { e.preventDefault(); houseUse(); });
$("hsList").onclick = () => { leaveHouse(); state = "menu"; renderHome(); };
$("hsMenu").onclick = () => { leaveHouse(); go("menu"); };
