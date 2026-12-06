// The Water Park: a place you walk around (same controls and joystick as the house and meets) with rides you can play:
// four slides (tube slide, speed drop, twisty racer vs friends, family raft), lazy river, wave pool surfing, splash pad with a
// tipping bucket, cliff jumps (diving), zip line, rope swing, pirate-ship water cannons, inflatable obstacle course, ring dive
// and noodle joust. Lines with a short wait, food stands, lockers, lifeguards, ride photos, a wristband and a map board.
// Lots of painted visitors, your best friend and teammates to bump into, day turning to evening, records and achievements.
const PARK = { g: new THREE.Group(), built: false, items: [], solid: [], me: null, friends: [], ret: false, mini: null };
PARK.g.visible = false; scene.add(PARK.g);
const RIDES = {
  tube: { name: "Tube Slide", emoji: "🛝", kind: "slide", def: { fric: 1.0 } }, drop: { name: "Speed Drop", emoji: "⚡", kind: "slide", def: { fric: 0.82, v0: 4.5 } },
  racer: { name: "Twisty Racer", emoji: "🌀", kind: "slide", def: { fric: 1.0, friends: true } }, raft: { name: "Family Raft", emoji: "🛟", kind: "slide", def: { fric: 1.08, raft: true } },
  river: { name: "Lazy River", emoji: "🍩", kind: "mini" }, waves: { name: "Wave Pool", emoji: "🌊", kind: "mini" }, zip: { name: "Zip Line", emoji: "🪂", kind: "mini" },
  swing: { name: "Rope Swing", emoji: "🐒", kind: "mini" }, pirate: { name: "Pirate Ship", emoji: "🏴‍☠️", kind: "mini" }, course: { name: "Obstacle Course", emoji: "🎈", kind: "mini" },
  rings: { name: "Ring Dive", emoji: "💍", kind: "game" }, joust: { name: "Noodle Joust", emoji: "🥊", kind: "game" }, cliff: { name: "Cliff Jumps", emoji: "🧗", kind: "dive" }, bucket: { name: "Splash Pad", emoji: "🪣", kind: "pad" }
};
if (typeof ACHS !== "undefined") ACHS.push({ id: "park_all", name: "Water Park Legend", tip: "Try every ride at the water park", coins: 120 }, { id: "park_splash", name: "Mega Splash", tip: "Make a splash of 90+ at the water park", coins: 40 });
const parkSave = () => { const S = sea(); S.park = S.park || { done: {}, rec: {}, photos: 0 }; return S.park; };
// ---------- the place ----------
function buildPark() {
  if (PARK.built) return; PARK.built = true; const G = PARK.g;
  const mk = (geo, col, x, y, z, ry = 0, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m; };
  const water = (w, d, x, z, y = 0.05) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.water); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.add(m); return m; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), toon(0xf0dcb0)); ground.rotation.x = -Math.PI / 2; G.add(ground);
  const sign = (txt, x, y, z, w = 6) => { const t = canvasTex(512, 128, g => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#ff6aa8"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118); g.fillStyle = "#1f3358"; g.font = "bold 60px Trebuchet MS"; g.textAlign = "center"; g.fillText(txt, 256, 86); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); s.scale.set(w, w / 4, 1); s.position.set(x, y, z); G.add(s); return s; };
  // slide tower with four coloured tubes
  mk(new THREE.BoxGeometry(6, 14, 6), 0xffd23a, -24, 7, 22); mk(new THREE.BoxGeometry(7, 0.6, 7), 0xff6aa8, -24, 14.3, 22);
  [[0xe8453c, 0], [0x2f8fe0, 1.6], [0x3fae6a, 3.2], [0x9a5ae0, 4.7]].forEach(([c, a]) => { for (let k = 0; k < 9; k++) { const t = k / 9, r = 6 + t * 5, ang = a + t * 4; const seg = mk(new THREE.TorusGeometry(1.1, 0.35, 8, 12), c, -24 + Math.cos(ang) * r, 13 - t * 12.5, 22 + Math.sin(ang) * r); seg.rotation.x = Math.PI / 2; } });
  water(10, 8, -24, 10); sign("🛝 SLIDES", -24, 17, 22, 8);
  PARK.solid.push([-27.5, -20.5, 18.5, 25.5], [-29, -19, 6, 14]);
  // lazy river ring around a palm island
  const river = new THREE.Mesh(new THREE.RingGeometry(10, 14, 48), M.water); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.06, 0); G.add(river);
  mk(new THREE.CylinderGeometry(10, 10, 0.4, 32), 0x8ad06a, 0, 0.2, 0); mk(new THREE.CylinderGeometry(0.4, 0.5, 6), 0x8a5a2a, 0, 3, 0); mk(new THREE.ConeGeometry(3, 2, 6), 0x3fae5a, 0, 6.5, 0);
  PARK.tubes = []; for (let k = 0; k < 6; k++) { const t = mk(new THREE.TorusGeometry(0.8, 0.32, 8, 16), [0xff6a8a, 0xffd23a, 0x5ab0e0][k % 3], 0, 0.3, 0); t.rotation.x = Math.PI / 2; PARK.tubes.push(t); }
  sign("🍩 LAZY RIVER", 16, 5, 0, 7);
  // wave pool with a beach edge
  water(22, 16, 26, -26); mk(new THREE.BoxGeometry(22, 0.1, 3), 0xf4e0a0, 26, 0.05, -17); sign("🌊 WAVE POOL", 26, 6, -15, 7); PARK.solid.push([15, 37, -34, -18.5]);
  PARK.waveMesh = mk(new THREE.BoxGeometry(22, 0.6, 1.2), 0x9ad8ff, 26, 0.3, -34); PARK.waveMesh.material.transparent = true; PARK.waveMesh.material.opacity = 0.7;
  // splash pad with the big tipping bucket
  mk(new THREE.CylinderGeometry(5, 5, 0.1, 24), 0x5ab0e0, -6, 0.06, -26); mk(new THREE.CylinderGeometry(0.3, 0.3, 7), 0xff8a2a, -6, 3.5, -26);
  PARK.bucket = mk(new THREE.CylinderGeometry(1.4, 1.0, 1.6, 16), 0xffd23a, -6, 7.5, -26); sign("🪣 SPLASH PAD", -6, 10.5, -26, 6);
  // cliff jumps
  mk(new THREE.DodecahedronGeometry(5), 0x8a7a6a, -38, 3, -6); water(10, 10, -30, -6); sign("🧗 CLIFF JUMPS", -36, 10, -6, 7); PARK.solid.push([-43, -25, -11, -1]);
  // zip line over its own pool
  mk(new THREE.BoxGeometry(2.5, 9, 2.5), 0x8a5a2a, 30, 4.5, 8); mk(new THREE.BoxGeometry(2, 5, 2), 0x8a5a2a, 46, 2.5, 8);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 16.5), toon(0x222222)); cab.rotation.z = Math.PI / 2 + Math.atan2(4, 16); cab.position.set(38, 7, 8); G.add(cab); water(14, 8, 38, 8); sign("🪂 ZIP LINE", 30, 11, 8, 6); PARK.solid.push([31.5, 45, 4, 12]);
  // rope swing
  mk(new THREE.BoxGeometry(0.4, 9, 0.4), 0x8a5a2a, 32, 4.5, 22); mk(new THREE.BoxGeometry(7, 0.4, 0.4), 0x8a5a2a, 35, 9, 22); water(10, 8, 40, 22); sign("🐒 ROPE SWING", 33, 11, 24, 6); PARK.solid.push([35, 45, 18, 26]);
  // pirate ship splash zone
  mk(new THREE.BoxGeometry(10, 3, 4), 0x8a5a2a, -26, 1.5, -20); mk(new THREE.CylinderGeometry(0.2, 0.2, 8), 0x5a3a22, -30, 6, -20); mk(new THREE.PlaneGeometry(3, 3), 0x222222, -30, 7, -20, Math.PI / 2, { side: THREE.DoubleSide });
  sign("🏴‍☠️ PIRATE SHIP", -26, 11, -20, 7); PARK.solid.push([-31.5, -20.5, -22.5, -17.5]);
  // inflatable obstacle course
  water(26, 7, 6, 34); for (let k = 0; k < 6; k++) mk(new THREE.BoxGeometry(1.6, 1 + (k % 2), 5), [0xff6a8a, 0xffd23a, 0x5ab0e0][k % 3], -4 + k * 4, 0.6, 34); sign("🎈 OBSTACLE COURSE", 6, 6, 30, 8); PARK.solid.push([-7, 19, 30.5, 37.5]);
  // activity pool: ring dive + noodle joust
  water(12, 8, 22, 26); sign("💍 RINGS · 🥊 JOUST", 22, 5, 22, 8); PARK.solid.push([16, 28, 22, 30]);
  // food, lockers, lifeguard chairs, entrance + map board
  mk(new THREE.BoxGeometry(5, 2.4, 3), 0xff6aa8, -12, 1.2, 36); sign("🍦 SNACKS", -12, 4, 36, 5); PARK.solid.push([-15, -9, 34, 38]);
  for (let k = 0; k < 5; k++) mk(new THREE.BoxGeometry(1, 2.2, 0.8), [0x2f5fd8, 0xe8453c, 0x3fae6a][k % 3], -16 + k * 1.1, 1.1, -38); sign("🔒 LOCKERS", -14, 3.6, -38, 4);
  for (const [x, z] of [[-18, 10], [14, -14], [26, 16], [-20, -14]]) { mk(new THREE.BoxGeometry(1.2, 2.5, 1.2), 0xffffff, x, 1.25, z); mk(new THREE.BoxGeometry(1.4, 0.2, 1.4), 0xe8453c, x, 2.6, z); }
  mk(new THREE.BoxGeometry(4, 3, 0.3), 0x2f5fd8, 0, 1.5, -44); sign("🗺️ PARK MAP", 0, 4, -44, 5); sign("🎟️ SPLASH DASH WATER PARK", 0, 8, -48, 14);
  // things to use
  const it = (id, label, x, z, use) => PARK.items.push({ id, label, at: [x, z], use });
  it("tube", "🛝 Tube Slide", -20, 18, () => rideStart("tube")); it("drop", "⚡ Speed Drop", -28, 18, () => rideStart("drop")); it("racer", "🌀 Twisty Racer vs friends", -20, 26, () => rideStart("racer")); it("raft", "🛟 Family Raft", -28, 26, () => rideStart("raft"));
  it("river", "🍩 Lazy River", 15.5, 0, () => rideStart("river")); it("waves", "🌊 Wave Pool", 26, -16, () => rideStart("waves")); it("zip", "🪂 Zip Line", 28, 8, () => rideStart("zip"));
  it("swing", "🐒 Rope Swing", 32, 20, () => rideStart("swing")); it("pirate", "🏴‍☠️ Pirate Ship cannons", -26, -16, () => rideStart("pirate")); it("course", "🎈 Obstacle Course", -8, 34, () => rideStart("course"));
  it("rings", "💍 Ring Dive", 16, 26, () => rideStart("rings")); it("joust", "🥊 Noodle Joust", 28, 26, () => rideStart("joust")); it("cliff", "🧗 Cliff Jumps", -24, -6, () => rideStart("cliff"));
  it("food", "🍦 Snack stand", -12, 33.5, () => parkFood()); it("locker", "🔒 Lockers", -14, -36.5, () => toast("🔒 Your bag is safe in locker #" + (10 + (sea().season % 80)) + "!"));
  it("map", "🗺️ Park map & records", 0, -42.5, () => parkMap()); it("exit", "🚗 Leave the park", 0, -46, () => parkLeave());
}
// ---------- enter / leave ----------
function enterPark(again) {
  buildPark(); const S = sea(), PK = parkSave();
  hideScreens(); clearModels(); clearOcean(); clearFun(); pool.visible = false; ocean.visible = false; if (typeof houseG !== "undefined") houseG.visible = false; if (typeof meetG !== "undefined") meetG.visible = false;
  if (typeof parkG !== "undefined") parkG.visible = false; PARK.g.visible = true; state = "park"; document.body.classList.add("parkMode"); PARK.ret = true;
  PARK.evening = Object.keys(PK.done).length >= 6 && PK.visitDay === S.season * 100 + S.day; venueMood = PARK.evening ? 1 : 0; applyMood(); scene.background = new THREE.Color(PARK.evening ? 0xffb88a : 0xbfe6ff); scene.fog = null;
  PARK.me = addModel(myLook()); const p0 = PARK.pos || [0, -40]; PARK.me.g.position.set(p0[0], 0, p0[1]); PARK.me.h = 0; PARK.camInit = false;
  // visitors (painted crowd), lifeguards on their chairs, people in the lines
  clearPeople(); const kinds = ["park_kid", "park_adult", "kid_girl", "kid_boy", "teen_girl", "teen_boy", "mom", "dad", "grandpa", "swim_girl", "swim_boy"];
  for (let k = 0; k < 46; k++) { const p = addPerson({ x: rnd(-40, 40), y: 0, z: rnd(-40, 40), ry: rnd(0, TAU), pose: "stand", kid: Math.random() < 0.5, shirt: pick(SHIRTS) }); p.char = pick(kinds); p.wander = true; if (parkBlocked(p.x, p.z)) { p.x = rnd(-6, 6); p.z = rnd(-40, -30); } }
  for (const [x, z] of [[-18, 10], [14, -14], [26, 16], [-20, -14]]) { const p = addPerson({ x, y: 2.7, z, ry: rnd(0, TAU), pose: "stand" }); p.char = "lifeguard"; }
  for (const id of ["tube", "drop", "river", "zip", "course", "pirate"]) { const R = PARK.items.find(i => i.id === id); for (let k = 0; k < 3; k++) { const p = addPerson({ x: R.at[0] + 0.9 * (k + 1), y: 0, z: R.at[1] - 0.6 * k, ry: rnd(0, TAU), pose: "stand", kid: Math.random() < 0.6, shirt: pick(SHIRTS) }); p.char = pick(kinds); } }
  setPeopleVisible(true);
  // your best friend and two teammates are here too
  PARK.friends = []; const R = typeof myRoster === "function" ? myRoster().filter(t => Math.abs(ageNow(t) - S.age) <= 1).slice(0, 3) : [];
  for (const t of R) { const m = addModel(lookOf(t)); m.g.position.set(rnd(-15, 15), 0, rnd(-30, 30)); if (parkBlocked(m.g.position.x, m.g.position.z)) m.g.position.set(rnd(-4, 4), 0, -34); PARK.friends.push({ t, m, to: null, said: 0 }); }
  if (!again) { PK.visitDay = S.season * 100 + S.day; persist(); msgBox("🎟️ Splash Dash Water Park!", `Your wristband is on! 🎟️ Walk around and try the rides — each has a short line. Check the 🗺️ map for your records. Friends: <b>${R.map(t => t.name.split(" ")[0]).join(", ") || "lots of visitors"}</b> are here today!`); }
  try { Music.set("park"); } catch (e) {}
}
function parkLeave() { PARK.ret = false; PARK.g.visible = false; document.body.classList.remove("parkMode"); clearPeople(); setPeopleVisible(false); PARK.pos = null; const S = sea(); if (S.started) drive("home", () => go("home")); else go("menu"); }
function parkBlocked(x, z) { if (Math.abs(x) > 50 || Math.abs(z) > 50) return true; if (Math.hypot(x, z) < 14.5) return true; return PARK.solid.some(([a, b, c, d]) => x > a && x < b && z > c && z < d); }
// ---------- walking around ----------
let parkNear = null;
function updatePark(dt) {
  const me = PARK.me; if (!me) return; const g = me.g, p = g.position;
  const jx = (held.L ? 1 : 0) - (held.R ? 1 : 0) + (joy.x || 0), jz = (held.B ? 1 : 0) - (held.duck ? 1 : 0) + (joy.z || 0), len = Math.hypot(jx, jz); let mode = "stand"; const run = held.spr || len > 1.6;
  if (len > 0.1 && !$("seaMsg").classList.contains("on")) { const sp = (run ? 6.2 : 3.0) * Math.min(1, len), nx = p.x + jx / len * sp * dt, nz = p.z + jz / len * sp * dt;
    if (!parkBlocked(nx, nz)) { p.x = nx; p.z = nz; } else if (!parkBlocked(nx, p.z)) p.x = nx; else if (!parkBlocked(p.x, nz)) p.z = nz; me.h = Math.atan2(jx, jz); mode = run ? "run" : "walk"; me.moveSpeed = sp;
    if (run && (PARK.whistleT = (PARK.whistleT || 0) - dt) <= 0 && Math.random() < dt * 0.6) { PARK.whistleT = 12; try { SFX.whistle(); } catch (e) {} toast("🛟 Lifeguard: Walk, don't run! 😄"); } }
  g.rotation.y += angDiff(g.rotation.y, me.h) * Math.min(1, dt * 10); poseSwimmer(me, "free", mode, tWorld, dt);
  // nearest thing to use
  let best = null, bd = 2.6; for (const it of PARK.items) { const d = Math.hypot(it.at[0] - p.x, it.at[1] - p.z); if (d < bd) { bd = d; best = it; } }
  parkNear = best; const lab = $("hsLabel");
  if (best) { _v.set(best.at[0], 2.4, best.at[1]).project(camera); lab.style.display = "block"; lab.style.left = ((_v.x + 1) / 2 * innerWidth) + "px"; lab.style.top = ((1 - _v.y) / 2 * innerHeight) + "px"; const R = RIDES[best.id], rec = R && parkSave().rec[best.id]; lab.innerHTML = best.label + (rec != null ? ` <small>record ${rec}</small>` : "") + `<small>${document.body.classList.contains("touch") ? "tap here" : "Space / E"}</small>`; }
  else lab.style.display = "none";
  parkWorldTick(dt);
}
function parkWorldTick(dt) {
  const t = tWorld;
  PARK.tubes.forEach((tb, k) => { const a = t * 0.12 + k * TAU / 6; tb.position.set(Math.cos(a) * 12, 0.3, Math.sin(a) * 12); });
  PARK.waveMesh.position.z = -34 + ((t * 3) % 16);
  // tipping bucket: every 9 s it tips and soaks whoever is under it
  const c = t % 9, tip = c > 7.6 ? Math.sin((c - 7.6) / 1.4 * Math.PI) : 0; PARK.bucket.rotation.z = tip * 1.6;
  if (c > 8.2 && !PARK.tipped) { PARK.tipped = true; splash(-6, 5, -26, 80, 4, 5); try { SFX.bigSplash(); } catch (e) {} const p = PARK.me && PARK.me.g.position; if (p && Math.hypot(p.x + 6, p.z + 26) < 3.2) { const PK = parkSave(); PK.done.bucket = 1; PK.soaks = (PK.soaks || 0) + 1; persist(); msg("🪣 SOAKED!", 1.2, `That's ${PK.soaks} soak${PK.soaks > 1 ? "s" : ""}!`); SFX.cheer(); parkCheckAll(); } }
  if (c < 1) PARK.tipped = false;
  // visitors wander, friends come over to say hi
  for (const p of PEOPLE.list) if (p.wander && !p.walkTo && Math.random() < dt * 0.15) { const x = rnd(-40, 40), z = rnd(-40, 40); if (!parkBlocked(x, z)) { p.walkTo = [x, z]; p.after = "stand"; } }
  for (const f of PARK.friends) { const q = f.m.g.position, me = PARK.me.g.position, d = Math.hypot(me.x - q.x, me.z - q.z);
    if (!f.to || Math.hypot(f.to[0] - q.x, f.to[1] - q.z) < 0.5) f.to = d < 12 && Math.random() < 0.5 ? [me.x + rnd(-2, 2), me.z + rnd(-2, 2)] : [rnd(-35, 35), rnd(-35, 35)];
    const dx = f.to[0] - q.x, dz = f.to[1] - q.z, L = Math.hypot(dx, dz); if (L > 0.5 && !parkBlocked(q.x + dx / L * 0.1, q.z + dz / L * 0.1)) { q.x += dx / L * 2.2 * dt; q.z += dz / L * 2.2 * dt; f.m.g.rotation.y = Math.atan2(dx, dz); f.m.moveSpeed = 2.2; poseSwimmer(f.m, "free", "walk", tWorld, dt); } else { f.to = null; poseSwimmer(f.m, "free", "wave", tWorld, dt); }
    if (d < 2.2 && tWorld - f.said > 14) { f.said = tWorld; say(pick([`Hi ${meName()}! 👋`, "Did you try the Speed Drop?! 😱", "Race you on the Twisty Racer!", "The wave pool is SO fun 🌊", "Ice cream after? 🍦"]), f.m); } }
  setPeopleVisible(true); updatePeople(t, 0.3);
}
// ---------- rides ----------
function rideStart(id) {
  const R = RIDES[id], ahead = 2 + ((tWorld * 7) | 0) % 3; PARK.pos = [PARK.me.g.position.x, PARK.me.g.position.z];
  const go2 = () => { const PK = parkSave(); PK.done[id] = 1; persist(); PARK.cur = id;
    if (R.kind === "slide") { const lvl = Math.min(typeof topMeet === "function" ? topMeet() : 0, 4); beginRace(Object.assign({ kind: "slide", lvl, title: R.emoji + " " + R.name, id: "park_" + id, parkRide: id }, R.def)); }
    else if (R.kind === "game") beginRace({ kind: id, lvl: 1, title: R.emoji + " " + R.name, id: "park_" + id, parkRide: id });
    else if (R.kind === "dive") beginRace({ kind: "dive", ev: "dsplash", title: "🧗 Cliff Jumps", id: "park_cliff", parkRide: id });
    else if (R.kind === "mini") miniStart(id);
    parkCheckAll(); };
  if (R.kind === "pad") return toast("🪣 Stand under the big bucket and wait for it to tip!");
  if (simMode) return go2();
  msgBox(`${R.emoji} ${R.name}`, `🧍🧍🧍 Waiting in line… <b>${ahead}</b> people ahead of you<div class="meter" style="margin:10px auto;max-width:260px"><i id="lineBar" style="width:0%"></i></div>`); $("seaMsgOk").style.display = "none";
  let k = 0; const iv = setInterval(() => { k++; const b = $("lineBar"); if (b) b.style.width = (k / (ahead * 4) * 100) + "%"; if (k >= ahead * 4) { clearInterval(iv); $("seaMsgOk").style.display = ""; $("seaMsg").classList.remove("on"); leavePark(); go2(); } }, 150);
}
function leavePark() { PARK.g.visible = false; document.body.classList.remove("parkMode"); $("hsLabel").style.display = "none"; }
function parkCheckAll() { const PK = parkSave(), all = Object.keys(RIDES).every(k => PK.done[k]); if (all) award("park_all"); }
function parkRecord(id, val, higher, unit) { const PK = parkSave(), old = PK.rec[id]; const better = old == null || (higher ? val > old : val < old); if (better) { PK.rec[id] = +(+val).toFixed(2); persist(); } return better && old != null ? `🏅 NEW PARK RECORD! (was ${old}${unit})` : better ? "🏅 First record set!" : `Record: ${old}${unit}`; }
// slide variants: speed drop is steep and fast, the racer has friends as ghosts, the family raft is wide and never wipes out
{ const _ss = setupSlide; setupSlide = function (def) { _ss(def); if (!def.parkRide) return; const st = race.st; if (def.fric) st.fric = def.fric; if (def.v0) st.v = def.v0;
    if (def.friends && typeof myRoster === "function") { const fr = myRoster().filter(t => Math.abs(ageNow(t) - sea().age) <= 1).slice(0, 3); race.ghosts.forEach((g, i) => { if (fr[i]) { g.name = fr[i].name; g.id = fr[i].id; } }); }
    if (def.raft) race.raft = true; }; }
{ const _us = updateSlide; updateSlide = function (dt) { if (race && race.raft && race.st) race.st.a = clamp(race.st.a, -1.3, 1.3); return _us(dt); }; }
// results of park rides: record + photo + back to the park
{ const _fr = funResults; funResults = function (title, place, rows, sub, extra) { _fr(title, place, rows, sub, extra);
    const id = race && race.def && race.def.parkRide; if (!id) return;
    const R = RIDES[id]; let rec = "";
    if (R.kind === "slide" && race.st) { const t = +race.T.toFixed(2); rec = parkRecord(id, t, false, " s"); }
    else if (race.def.kind === "rings") rec = parkRecord(id, race.got || 0, true, " rings");
    $("resSub").textContent = sub + (rec ? "  ·  " + rec : "");
    $("resMenu").textContent = "🛝 Back to the park"; $("resMenu").onclick = () => { leaveRace(); enterPark(true); };
    if (R.kind === "slide") parkPhoto(id); }; }
function parkPhoto(id) { if (simMode) return; setTimeout(() => { if (state !== "results") return; const R = RIDES[id]; msgBox("📸 Ride photo!", `A camera snapped you on the <b>${R.name}</b> — ${pick(["mouth wide open 😱", "huge grin 😁", "eyes closed 🙈", "arms up 🙌"])}! Buy it for <b>10 🪙</b>?<div class="row" style="justify-content:center;gap:8px;margin-top:8px"><button class="big" id="phBuy">📸 Buy (10)</button><button id="phNo">No thanks</button></div>`); $("seaMsgOk").style.display = "none";
    $("phBuy").onclick = () => { if (save.coins >= 10) { save.coins -= 10; parkSave().photos++; persist(); refreshCoins(); toast("📸 Photo saved to your sticker book wall!"); } else toast("Not enough coins 🪙"); $("seaMsgOk").style.display = ""; $("seaMsg").classList.remove("on"); };
    $("phNo").onclick = () => { $("seaMsgOk").style.display = ""; $("seaMsg").classList.remove("on"); }; }, 1200); }
// leaving any other mode while at the park brings you back to the park
{ const _go2 = go; go = function (id) { if ((id === "menu" || id === "diveSel") && PARK.ret && state !== "park") { leaveRace && race && leaveRace(); return enterPark(true); } return _go2(id); }; }
function parkFood() { msgBox("🍦 Snack stand", `<div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px">${[["🍦", "Ice cream", 6], ["🍕", "Pizza", 8], ["🥤", "Slushie", 5], ["🍉", "Watermelon", 4]].map(([e, n, c]) => `<button class="big" data-fd="${c}" data-nm="${e} ${n}">${e} ${n} · ${c}🪙</button>`).join("")}</div>`);
  document.querySelectorAll("[data-fd]").forEach(b => b.onclick = () => { const c = +b.dataset.fd; if (save.coins < c) { toast("Not enough coins 🪙"); return; } save.coins -= c; const S = sea(); S.energy = Math.min(100, (S.energy || 80) + 4); persist(); refreshCoins(); $("seaMsg").classList.remove("on"); toast(`${b.dataset.nm} — yum! (+4 energy)`); if (PARK.me) say("Yum! 😋", PARK.me); }); }
function parkMap() { const PK = parkSave(), n = Object.keys(RIDES).filter(k => PK.done[k]).length;
  msgBox("🗺️ Splash Dash Water Park", `<b>${n} / ${Object.keys(RIDES).length}</b> rides tried${n === Object.keys(RIDES).length ? " — LEGEND! 🏆" : ""}<div style="text-align:left;display:inline-block;margin-top:6px">${Object.entries(RIDES).map(([k, R]) => `<div>${PK.done[k] ? "✅" : "⬜"} ${R.emoji} ${R.name}${PK.rec[k] != null ? ` — record <b>${PK.rec[k]}</b>` : ""}</div>`).join("")}<div>🪣 Soaks: <b>${PK.soaks || 0}</b> · 📸 Photos: <b>${PK.photos || 0}</b></div></div>`); }
// ---------- small rides of our own (lazy river, wave pool, zip line, rope swing, pirate cannons, obstacle course) ----------
function miniStart(id) {
  clearModels(); PARK.g.visible = true; state = "ride"; document.body.classList.add("parkMode"); const me = addModel(myLook());
  const MI = PARK.mini = { id, t: -1.5, score: 0, me, items: [], done: false, hud: "" };
  if (id === "river") { MI.a = 0; MI.r = 12; MI.end = 40; for (let k = 0; k < 14; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(pick(["🦆", "🪙", "🐚", "⭐"])), transparent: true })); sp.scale.set(1, 1, 1); const a = k / 14 * TAU + 0.4; sp.position.set(Math.cos(a) * rnd(10.6, 13.4), 0.6, Math.sin(a) * rnd(10.6, 13.4)); PARK.g.add(sp); MI.items.push(sp); } MI.splashes = 0; }
  if (id === "waves") { MI.end = 32; MI.rides = 0; MI.next = 1.5; }
  if (id === "zip") { MI.end = 99; MI.u = 0; MI.target = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a, side: THREE.DoubleSide })); MI.target.rotation.x = -Math.PI / 2; PARK.g.add(MI.target); MI.items.push(MI.target); }
  if (id === "swing") { MI.end = 99; MI.th = -1.2; MI.w = 0; }
  if (id === "pirate") { MI.end = 30; MI.aim = 0; MI.cool = 0; MI.hits = 0; for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(pick(["🏴‍☠️", "🦜", "🪣", "🦈"])), transparent: true })); sp.scale.set(1.4, 1.4, 1); PARK.g.add(sp); MI.items.push(sp); sp.userData.a = k * 1.2; } }
  if (id === "course") { MI.end = 99; MI.x = -6; MI.jump = 0; MI.falls = 0; MI.hitT = 0; }
  msg(RIDES[id].emoji + " " + RIDES[id].name, 1.4, { river: "← → to grab ducks and coins · Space to splash friends", waves: "Tap ↑ when the wave reaches you to ride it!", zip: "Space to let go over the yellow ring!", swing: "Space to let go at the top of the swing!", pirate: "← → aim · ↑ or Space to fire water!", course: "Tap ↑ to jump each bump — don't wipe out!" }[id]);
}
function miniTick(dt) {
  const MI = PARK.mini; if (!MI || MI.done) return; MI.t += dt; const t = MI.t, m = MI.me, p = m.g.position, steer = (held.L ? 1 : 0) - (held.R ? 1 : 0);
  if (MI.id === "river") { if (t > 0) { MI.a += dt * 0.16; MI.r = clamp(MI.r - steer * dt * 2.5, 10.5, 13.5); } p.set(Math.cos(MI.a) * MI.r, 0.1, Math.sin(MI.a) * MI.r); m.g.rotation.y = -MI.a; poseSwimmer(m, "free", "sit", tWorld, dt);
    for (const it of MI.items) if (it.visible && it.position.distanceTo(p) < 1.2) { it.visible = false; MI.score++; SFX.coin(); qual("+1", "#2fae6a"); }
    MI.hud = `🦆 ${MI.score} · 💦 ${MI.splashes} · ⏱ ${Math.max(0, MI.end - t).toFixed(0)} s`; }
  if (MI.id === "waves") { p.set(26, 0.15, -24); poseSwimmer(m, "free", "board", tWorld, dt); m.g.rotation.y = Math.PI; MI.waveZ = -34 + ((Math.max(0, t) * 4) % 16); PARK.waveMesh.position.z = MI.waveZ;
    MI.hud = `🌊 rides ${MI.rides} · score ${MI.score} · ⏱ ${Math.max(0, MI.end - t).toFixed(0)} s`; }
  if (MI.id === "zip") { const u = MI.u = Math.min(1, Math.max(0, t) / 7); if (!MI.drop) { p.set(30 + u * 16, 8.6 - u * 4, 8); m.g.rotation.y = Math.PI / 2; poseSwimmer(m, "free", "stand", tWorld, dt); MI.target.position.set(38 + Math.sin(t * 1.3) * 5, 0.1, 8); if (u >= 1) zipDrop(MI, p); }
    else { MI.vy -= 9.8 * dt; p.y += MI.vy * dt; p.x += MI.vx * dt; poseSwimmer(m, "free", "tuck", tWorld, dt); if (p.y <= 0.1) miniEnd(MI, zipScore(MI, p)); }
    MI.hud = MI.drop ? "💦" : "🪂 let go over the ring! (Space)"; }
  if (MI.id === "swing") { if (!MI.flying) { MI.w += -Math.sin(MI.th) * 2.6 * dt; MI.th += MI.w * dt * 1.6; if (t < 0) { MI.th = -1.2; MI.w = 0; } p.set(35 + Math.sin(MI.th) * 7, 9 - Math.cos(MI.th) * 7, 22); m.g.rotation.y = Math.PI / 2; poseSwimmer(m, "free", "stand", tWorld, dt); }
    else { MI.vy -= 9.8 * dt; p.y += MI.vy * dt; p.x += MI.vx * dt; poseSwimmer(m, "free", "tuck", tWorld, dt); if (p.y <= 0.1) { const dist = Math.max(0, +(p.x - 35).toFixed(1)); splash(p.x, 0.2, 22, 60, 3, 4); SFX.bigSplash(); miniEnd(MI, dist, `${dist} m from the rope`); } }
    MI.hud = MI.flying ? "🐒 wheee!" : "🐒 let go at the top! (Space)"; }
  if (MI.id === "pirate") { p.set(-26, 3.2, -20); MI.aim = clamp(MI.aim + steer * dt * 1.6, -1.2, 1.2); m.g.rotation.y = MI.aim + Math.PI; poseSwimmer(m, "free", "stand", tWorld, dt); MI.cool -= dt;
    MI.items.forEach((sp, k) => { sp.userData.a += dt * (0.4 + k * 0.08); const a = sp.userData.a; sp.position.set(-26 + Math.sin(a) * 9, 0.8 + Math.abs(Math.sin(a * 2)) * 0.6, -28 + Math.cos(a * 0.7) * 3); });
    MI.hud = `🏴‍☠️ hits ${MI.hits} · ⏱ ${Math.max(0, MI.end - t).toFixed(0)} s`; }
  if (MI.id === "course") { if (t > 0 && MI.hitT <= 0) MI.x += dt * 4.2; MI.hitT -= dt; if (MI.jump > 0) MI.jump -= dt; const jy = MI.jump > 0 ? Math.sin((0.6 - MI.jump) / 0.6 * Math.PI) * 1.8 : 0;
    p.set(MI.x, 0.9 + jy, 34); m.g.rotation.y = Math.PI / 2; poseSwimmer(m, "free", MI.hitT > 0 ? "tread" : "run", tWorld, dt); m.moveSpeed = 4.2;
    for (let k = 0; k < 6; k++) { const ox = -4 + k * 4; if (Math.abs(MI.x - ox) < 0.5 && jy < 0.8 && MI.hitT <= 0 && MI.lastHit !== k) { MI.lastHit = k; MI.falls++; MI.hitT = 1.6; splash(ox, 0.3, 34, 40, 3, 3); SFX.bad(); msg("WIPEOUT! 🤸", 0.8, ""); } }
    if (MI.x > 20) miniEnd(MI, +t.toFixed(2), `${t.toFixed(2)} s · ${MI.falls} wipeout${MI.falls === 1 ? "" : "s"}`, false);
    MI.hud = `🎈 ${Math.max(0, t).toFixed(1)} s · wipeouts ${MI.falls}`; }
  if (MI.end < 99 && t >= MI.end) miniEnd(MI, MI.id === "river" ? MI.score + MI.splashes : MI.id === "pirate" ? MI.hits : MI.score);
  $("hsLabel").style.display = "block"; $("hsLabel").style.left = "50%"; $("hsLabel").style.top = "70px"; $("hsLabel").innerHTML = MI.hud;
  parkWorldTick(dt);
}
function zipDrop(MI, p) { MI.drop = true; MI.vy = 0; MI.vx = 3.5; }
function zipScore(MI, p) { const d = Math.hypot(p.x - MI.target.position.x, p.z - MI.target.position.z), sc = Math.max(0, Math.round(100 - d * 22)); splash(p.x, 0.2, p.z, 40 + sc, 3, 4); SFX.bigSplash(); if (sc >= 90) award("park_splash"); return sc; }
function miniInput(a) {
  const MI = PARK.mini; if (!MI || MI.done || MI.t < 0) return; const p = MI.me.g.position;
  if (MI.id === "river" && (a === "act" || a === "B") && (MI.splT || -9) + 1.5 < MI.t) { MI.splT = MI.t; MI.splashes++; splash(p.x, 0.4, p.z, 20, 2, 2); SFX.splash(0.6); qual("💦 SPLASH!", "#2fb8a0"); }
  if (MI.id === "waves" && (a === "B" || a === "act")) { const d = Math.abs(MI.waveZ - p.z); if (d < 1.2) { MI.rides++; const s = d < 0.5 ? 10 : 5; MI.score += s; qual(d < 0.5 ? "PERFECT RIDE! 🏄" : "RIDE! 🏄", "#2fae6a"); splash(p.x, 0.3, p.z, 30, 2.5, 3); SFX.perfect(); } else { qual("Too early/late 🌊", "#e0a020"); } }
  if (MI.id === "zip" && (a === "act" || a === "B") && !MI.drop) zipDrop(MI, p);
  if (MI.id === "swing" && (a === "act" || a === "B") && !MI.flying) { MI.flying = true; MI.vx = Math.cos(MI.th) * MI.w * 7 * 1.6; MI.vy = Math.sin(MI.th) * MI.w * 7 * 1.6 + 1; }
  if (MI.id === "pirate" && (a === "B" || a === "act") && MI.cool <= 0) { MI.cool = 0.35; const dir = new THREE.Vector3(-Math.sin(MI.aim), 0, -Math.cos(MI.aim)); splash(p.x + dir.x * 4, 1.5, p.z + dir.z * 4, 12, 2, 3); SFX.splash(0.8);
    for (const sp of MI.items) { const to = sp.position.clone().sub(p); to.y = 0; const along = to.dot(dir), side = to.clone().sub(dir.clone().multiplyScalar(along)).length(); if (along > 0 && side < 1.4) { MI.hits++; qual("HIT! 🎯", "#2fae6a"); splash(sp.position.x, 1, sp.position.z, 25, 2, 3); sp.userData.a += Math.PI; } } }
  if (MI.id === "course" && (a === "B" || a === "act") && MI.jump <= 0 && MI.hitT <= 0) MI.jump = 0.6;
}
function miniEnd(MI, score, line, higher = true) {
  if (MI.done) return; MI.done = true; const R = RIDES[MI.id], rec = parkRecord(MI.id, score, higher, "");
  for (const it of MI.items) PARK.g.remove(it); $("hsLabel").style.display = "none";
  msgBox(`${R.emoji} ${R.name}`, `<div style="font-size:30px;font-weight:900">${line || "Score: " + score}</div><p>${rec}</p><button class="big" id="miniBack">🛝 Back to the park</button>`); $("seaMsgOk").style.display = "none";
  $("miniBack").onclick = () => { $("seaMsgOk").style.display = ""; $("seaMsg").classList.remove("on"); PARK.mini = null; enterPark(true); };
  if (simMode) { $("seaMsgOk").style.display = ""; }
}
// ---------- hooks ----------
{ const _stP = step; step = function (dt) { _stP(dt); if (state === "park") (typeof camRelWalk === "function" ? camRelWalk(updatePark, dt) : updatePark(dt)); if (state === "ride") miniTick(dt); }; }
{ const _prP = press; press = function (a) { if (state === "park") { if (a === "act" && parkNear && !$("seaMsg").classList.contains("on")) parkNear.use(); else if (a === "cam") return _prP(a); return; } if (state === "ride") { miniInput(a); return; } return _prP(a); }; }
$("hsLabel").addEventListener("pointerdown", e => { if (state === "park" && parkNear) { e.preventDefault(); parkNear.use(); } });
if (typeof CAM_PLACES !== "undefined") CAM_PLACES.park = 1;
const _pkV = new THREE.Vector3(), _pkL = new THREE.Vector3();
{ const _ucP = updateCamera; updateCamera = function (dt) {
    if ((state === "park" && PARK.me) || (state === "ride" && PARK.mini)) { const p = (state === "ride" ? PARK.mini.me : PARK.me).g.position, C = typeof CAMF !== "undefined" ? CAMF : { yaw: 0, pitch: 0, zoom: 1 };
      const rider = state === "ride" ? PARK.mini.me : null, dist = (state === "ride" ? 11 : 9) * C.zoom, el = clamp((rider ? 0.5 : 0.62) + C.pitch, 0.1, 1.4), yaw = (rider ? rider.g.rotation.y : 0) + Math.PI + C.yaw;
      _pkV.set(p.x + Math.sin(yaw) * Math.cos(el) * dist, p.y + Math.sin(el) * dist, p.z + Math.cos(yaw) * Math.cos(el) * dist); _pkL.set(p.x, p.y + 1, p.z);
      if (!PARK.camInit) { camera.position.copy(_pkV); PARK.camInit = true; } camera.position.lerp(_pkV, 1 - Math.exp(-dt * 5)); camera.lookAt(_pkL); return; }
    _ucP(dt); }; }
// every way into the water park leads here (car, My Season card)
if (typeof drive === "function") { const _drP = drive; drive = function (dest, then, quick) { if (dest === "park") return _drP(dest, () => enterPark(), quick); return _drP(dest, then, quick); }; }
window.__park = { PARK, RIDES, enterPark, rideStart, miniStart, parkSave };
// phone joystick at the park, and the My Season "Water park" card drives you there
{ const st = document.createElement("style"); st.textContent = "body.touch.parkMode #joyPad{display:block}"; document.head.appendChild(st); }
{ const _rhP = renderHome; renderHome = function () { _rhP(); document.querySelectorAll("#funBody .tiles .tile").forEach(b => { if (/Water park/.test(b.textContent)) b.onclick = () => drive("park"); }); }; }
