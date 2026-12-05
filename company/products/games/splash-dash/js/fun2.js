"use strict";
// Splash Dash round 3: Water Slide, Ring Dive, Noodle Joust, Pet Race, Kraken boss, sticker book,
// night races + glow suits + fireworks, party mode (2–4 players), ragdoll wipeouts, pet tricks.

// ---------------- data ----------------
SHOP.suit.push(
  { id: "glowcyan", name: "Glow Stripes", cost: 240, c1: 0x101018, c2: 0x22f4ff, pat: "glowA", glow: true, spd: 0.02 },
  { id: "glowpink", name: "Neon Zigzag",  cost: 280, c1: 0x101018, c2: 0xff4fd8, pat: "glowB", glow: true, sta: 0.03 });
ACHS.push(
  { id: "kraken", name: "Kraken Tamer", tip: "Beat King Kraken in the boss race", coins: 120 },
  { id: "slide", name: "Slide Pro", tip: "Finish the water slide without a wipeout", coins: 40 },
  { id: "rings10", name: "Ring Master", tip: "Collect all 10 rings in Ring Dive", coins: 50 },
  { id: "joust", name: "Noodle Knight", tip: "Win a Noodle Joust 3–0", coins: 50 },
  { id: "stickers", name: "Sticker Star", tip: "Fill the whole sticker book", coins: 250 },
  { id: "party", name: "Party Champion", tip: "Win a party tournament", coins: 40 });
const STICKERS = [
  ...Object.keys(RIVALS).map(id => ({ id: "r_" + id, name: RIVALS[id].name, img: "p_" + id, page: "Swimmers" })),
  { id: "r_you", name: "You!", img: "p_you", page: "Swimmers" },
  ...TEAM.map(t => ({ id: "t_" + t.id, name: t.name, img: "p_" + t.id, page: "Swimmers" })),
  ...Object.keys(ANIMALS).map(id => ({ id: "a_" + id, name: ANIMALS[id].name, img: "a_" + id, page: "Sea friends" })),
  { id: "x_kraken", name: "King Kraken", img: "s3_kraken", page: "Sea friends" },
  ...["duck", "octo", "star", "turtle"].map(id => ({ id: "p_" + id, name: SHOP.pet.find(p => p.id === id).name, img: "i_pet_" + id, page: "Sea friends" })),
  ...JUDGES.map(J => ({ id: "j_" + J.id, name: J.name, img: "j_" + J.id, page: "Poolside" })),
  { id: "x_coach", name: "Coach Splash", img: "s3_coach", page: "Poolside" },
  ...["fin", "shield", "wave", "duck", "ball", "flamingo", "cannon"].map(id => ({ id: "w_" + id, name: WILD[id] ? WILD[id].name : "Cannonball Kid", img: "s2_" + id, page: "Poolside" }))
];
const COACH_TIPS = ["Tap steady, not fast — rhythm beats mashing!", "Breaststroke and butterfly: TWO hands on the wall!", "Wait for the BEEP… then GO!", "Lean into the slide's turns or you'll fly out!", "Hold your breath, grab the rings, come up for air!", "Swing the noodle when the bar is full!", "Cheer your pet in rhythm — not too fast or it gets dizzy!"];

// ---------------- ragdoll wipeouts ----------------
function tumble(m, power = 1, dir = 0) { m.tumble = { t: 1.1 * power, dur: 1.1 * power, vx: Math.sin(dir) * 2 * power, vy: 5 * power, vz: Math.cos(dir) * 2 * power, x: 0, y: 0, z: 0, spin: rnd(6, 10) * (Math.random() < 0.5 ? -1 : 1) }; }
function applyTumble(m, dt) {
  const T = m.tumble; if (!T) return false;
  T.t -= dt; T.vy -= 12 * dt; T.x += T.vx * dt; T.y = Math.max(-0.4, T.y + T.vy * dt); T.z += T.vz * dt;
  m.g.position.x += T.x; m.g.position.y += T.y; m.g.position.z += T.z;
  const k = 1 - T.t / T.dur; m.body.rotation.x += k * T.spin; m.body.rotation.z += k * T.spin * 0.6;
  for (const a of m.arms) a.rotation.y += Math.sin(k * 30) * 0.8; for (const l of m.legs) l.rotation.x += Math.cos(k * 25) * 0.7;
  if (m.mood) m.mood("open");
  if (T.t <= 0) { splash(m.g.position.x, 0.1, m.g.position.z, 26, 2.2, 3); ripple(m.g.position.x, 0, m.g.position.z, 1.6); SFX.bigSplash(); m.tumble = null; }
  return true;
}

// ---------------- fireworks ----------------
const FW_N = 400, fw = { pos: new Float32Array(FW_N * 3), col: new Float32Array(FW_N * 3), vel: new Float32Array(FW_N * 3), life: new Float32Array(FW_N), i: 0 };
const fwGeo = new THREE.BufferGeometry(); fwGeo.setAttribute("position", new THREE.BufferAttribute(fw.pos, 3)); fwGeo.setAttribute("color", new THREE.BufferAttribute(fw.col, 3));
const fwPts = new THREE.Points(fwGeo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: dotTex })); fwPts.frustumCulled = false; scene.add(fwPts);
for (let i = 0; i < FW_N; i++) fw.pos[i * 3 + 1] = -999;
function firework(x, y, z) {
  const c = new THREE.Color().setHSL(Math.random(), 1, 0.6), c2 = new THREE.Color().setHSL(Math.random(), 1, 0.7);
  for (let k = 0; k < 70; k++) { const i = fw.i = (fw.i + 1) % FW_N, d = new THREE.Vector3().randomDirection().multiplyScalar(5 + Math.random() * 3), cc = k % 3 ? c : c2;
    fw.pos.set([x, y, z], i * 3); fw.vel.set([d.x, d.y, d.z], i * 3); fw.col.set([cc.r, cc.g, cc.b], i * 3); fw.life[i] = 1.4 + Math.random() * 0.6; }
  fwGeo.attributes.color.needsUpdate = true; try { SFX.splash(0.2); } catch (e) {}
}
function fwTick(dt) {
  for (let i = 0; i < FW_N; i++) { if (fw.life[i] <= 0) continue; fw.life[i] -= dt; fw.vel[i * 3 + 1] -= 3 * dt;
    for (let k = 0; k < 3; k++) { fw.vel[i * 3 + k] *= 0.97; fw.pos[i * 3 + k] += fw.vel[i * 3 + k] * dt; }
    if (fw.life[i] <= 0) fw.pos[i * 3 + 1] = -999; else if (fw.life[i] < 0.4) { fw.col[i * 3] *= 0.95; fw.col[i * 3 + 1] *= 0.95; fw.col[i * 3 + 2] *= 0.95; } }
  fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
}
function fireworksShow(n = 5) { for (let k = 0; k < n; k++) setTimeout(() => firework(rnd(-8, 8), rnd(10, 16), rnd(8, 30)), simMode ? 0 : k * 350); }

// ---------------- stickers ----------------
function giveSticker(n = 1, why = "") {
  const got = [];
  for (let k = 0; k < n; k++) { const s = pick(STICKERS), shiny = Math.random() < 0.1; save.stickers[s.id] = (save.stickers[s.id] || 0) + 1; if (shiny) save.shiny[s.id] = 1; got.push({ s, shiny, isNew: save.stickers[s.id] === 1 }); }
  // page rewards
  for (const page of [...new Set(STICKERS.map(s => s.page))]) if (!save.stickerPages[page] && STICKERS.filter(s => s.page === page).every(s => save.stickers[s.id])) { save.stickerPages[page] = 1; save.coins += 150; toast("📒 Page complete: " + page + "! 🪙 +150"); }
  if (STICKERS.every(s => save.stickers[s.id])) award("stickers");
  persist(); return got;
}
function openPack() {
  if (save.coins < 40) { toast("A sticker pack costs 🪙 40"); return; }
  save.coins -= 40; const got = giveSticker(3); showPack(got); refreshCoins();
}
function showPack(got) {
  $("packCards").innerHTML = got.map((g, i) => `<div class="stk flip ${g.shiny ? "shiny" : ""}" style="animation-delay:${i * 0.25}s"><img src="art/${g.s.img}.webp" alt="" data-fb="🎴"><b>${g.s.name}</b><small>${g.isNew ? "✨ NEW!" : "Duplicate"}${g.shiny ? " · 🌟 SHINY" : ""}</small></div>`).join("");
  fixImgs($("packCards")); $("packOv").classList.add("on"); try { SFX.coin(); } catch (e) {}
}
function renderStickers() {
  const have = STICKERS.filter(s => save.stickers[s.id]).length;
  let h = `<div class="row panel" style="padding:8px 12px;margin-bottom:10px;font-weight:800"><img src="art/s3_pack.webp" alt="" style="width:54px;height:54px;object-fit:contain" data-fb="🎴"><span>${have} / ${STICKERS.length} stickers · finish a page for 🪙 150 · win gold medals to earn free stickers</span><span class="sp"></span><button class="big" id="buyPack" style="font-size:16px;padding:8px 16px">🎴 Open a pack · 🪙 40</button></div>`;
  for (const page of [...new Set(STICKERS.map(s => s.page))]) {
    const list = STICKERS.filter(s => s.page === page);
    h += `<h3>${page} ${save.stickerPages[page] ? "✅" : ""} <small style="color:var(--soft)">${list.filter(s => save.stickers[s.id]).length}/${list.length}</small></h3><div class="stkGrid">` +
      list.map(s => { const n = save.stickers[s.id] || 0; return `<div class="stk ${n ? "" : "miss"} ${save.shiny[s.id] ? "shiny" : ""}"><img src="art/${s.img}.webp" alt="" data-fb="❔"><b>${n ? s.name : "???"}</b>${n > 1 ? `<small>×${n}</small>` : ""}</div>`; }).join("") + `</div>`;
  }
  funScreen("🎴 Sticker Book", h, "bgMenu"); $("buyPack").onclick = () => { openPack(); };
}

// ---------------- pet tricks ----------------
let petTrickT = 0;
function petTrick() { if ((save.eq.pet || "none") === "none") { toast("Get a pet in the Locker first!"); return; } petTrickT = 1.2; try { SFX.dolphin(); } catch (e) {} }
function petTrickTick(dt) { if (petTrickT > 0 && typeof petSp !== "undefined" && petSp && petSp.visible) { petTrickT -= dt; const k = 1 - petTrickT / 1.2; petSp.position.y += Math.sin(k * Math.PI) * 0.9; petSp.material.rotation = k * TAU * 2; if (Math.random() < 0.3) splash(petSp.position.x, petSp.position.y, petSp.position.z, 2, 0.8, 1); } else if (typeof petSp !== "undefined" && petSp) petSp.material.rotation = 0; }

// ---------------- WATER SLIDE ----------------
const parkG = new THREE.Group(); parkG.visible = false; scene.add(parkG);
const SLIDE_PTS = [[0, 16, 0], [6, 15.2, 4], [10, 14, 12], [6, 12.8, 20], [-2, 11.6, 22], [-8, 10.2, 16], [-7, 9, 8], [1, 7.6, 4], [9, 6.4, 8], [12, 5, 16], [8, 3.6, 24], [2, 2.4, 29], [-4, 1.6, 33], [-2, 1.0, 39], [0, 0.6, 44]];
const slideCurve = new THREE.CatmullRomCurve3(SLIDE_PTS.map(p => new THREE.Vector3(...p)));
const SLIDE_LEN = slideCurve.getLength(), SLIDE_R = 1.3;
{
  const stripe = canvasTex(64, 16, (g, w, h) => { const c = ["#ff6a5a", "#ffd23a", "#3ab0ff", "#5ad06a"]; for (let i = 0; i < 4; i++) { g.fillStyle = c[i]; g.fillRect(i * 16, 0, 16, h); } }, [60, 1]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(slideCurve, 400, SLIDE_R, 18, false), new THREE.MeshStandardMaterial({ map: stripe, side: THREE.DoubleSide, roughness: 0.3, transparent: true, opacity: 0.6, depthWrite: false }));
  parkG.add(tube);
  const water = new THREE.Mesh(new THREE.TubeGeometry(slideCurve, 400, SLIDE_R * 0.92, 18, false), new THREE.MeshBasicMaterial({ color: 0x8ae4ff, transparent: true, opacity: 0.25, side: THREE.BackSide, depthWrite: false })); parkG.add(water);
  for (let u = 0.04; u < 0.96; u += 0.07) { const p = slideCurve.getPointAt(u); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, p.y - SLIDE_R + 0.2, 8), M.dark); c.position.set(p.x, (p.y - SLIDE_R) / 2, p.z); parkG.add(c); }
  const tw = new THREE.Mesh(new THREE.BoxGeometry(4, 16, 4), new THREE.MeshStandardMaterial({ color: 0xffc070 })); tw.position.set(0, 8, -3); parkG.add(tw);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 5), new THREE.MeshStandardMaterial({ color: 0x3a8ae0 })); plat.position.set(0, 16.2, -2); parkG.add(plat);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), M.deck); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.05, 20); parkG.add(ground);
  const sp = new THREE.Mesh(new THREE.CircleGeometry(7, 32), M.water); sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.05, 48); parkG.add(sp);
  for (const [x, z] of [[-14, 0], [16, 4], [-16, 30], [18, 34], [-10, 46], [12, 52]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 7, 6), new THREE.MeshStandardMaterial({ color: 0xa8743a })); t.position.set(x, 3.5, z); parkG.add(t); const l = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3fae5a, flatShading: true })); l.position.set(x, 7.6, z); l.scale.y = 0.5; parkG.add(l); }
}
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _r = new THREE.Vector3();
function slideStep(st, dt, steer, paddle) {
  const u = clamp(st.d / SLIDE_LEN, 0, 0.999), du = 0.004;
  const y1 = slideCurve.getPointAt(u).y, y2 = slideCurve.getPointAt(Math.min(0.999, u + du)).y, slope = (y2 - y1) / (du * SLIDE_LEN);
  slideCurve.getTangentAt(u, _t1); slideCurve.getTangentAt(Math.min(0.999, u + 0.01), _t2);
  const turn = Math.atan2(_t1.x * _t2.z - _t1.z * _t2.x, _t1.x * _t2.x + _t1.z * _t2.z) / (0.01 * SLIDE_LEN);   // + = turning one way
  st.v += (-9.8 * slope * 0.9 - 0.3 - 0.012 * st.v * st.v) * dt * (st.fric || 1); if (paddle) st.v += paddle;
  st.v = Math.max(1, st.v);
  st.a += (0.3 * st.v * st.v * turn - st.a * 1.6 + steer * 1.9) * dt;
  st.d += st.v * dt;
  return turn;
}
function slidePos(st, out) {
  const u = clamp(st.d / SLIDE_LEN, 0, 0.999), p = slideCurve.getPointAt(u); slideCurve.getTangentAt(u, _t1);
  _r.crossVectors(_t1, _up).normalize(); const R = SLIDE_R - 0.35;
  out.copy(p).addScaledVector(_r, Math.sin(st.a) * R).addScaledVector(_up, -Math.cos(st.a) * R + 0.05); return _t1;
}
function simSlideTime(fric, steerSkill) { const st = { d: 0, v: 3.2, a: 0, fric }; let t = 0; while (st.d < SLIDE_LEN && t < 120) { slideStep(st, 1 / 30, -clamp(st.a * steerSkill, -1, 1), 0); t += 1 / 30; if (Math.abs(st.a) > 1.45) { st.a = 0; st.v *= 0.35; t += 0.6; } } return t; }
function setupSlide(def) {
  clearModels(); clearOcean(); clearFun(); pool.visible = false; ocean.visible = false; parkG.visible = true; venueMood = 0; applyMood();
  race = { def, kind: "slide", T: -2.2, phase: "marks", sw: [], st: { d: 0, v: 1, a: 0 }, wipes: 0, paddles: 0 };
  P = newP(); const m = addModel(myLook()); race.me = { model: m, isMe: true, id: "you", name: "You", st: "swim" };
  const lvl = def.lvl || 0;
  race.ghosts = ["marlo", "zara", "kai"].map((id, i) => ({ id, name: RIVALS[id].name, time: +(simSlideTime(1.06 - lvl * 0.03 + i * 0.03, 2.5) + rnd(0.2, 1.2)).toFixed(2) }));
  SFX.ambient("crowd");
}
function updateSlide(dt) {
  const T0 = race.T; race.T += dt; const T = race.T, st = race.st, m = race.me.model;
  if (T0 < -1.2 && T >= -1.2) msg("🛝 Ready…", 1, "Tap ↑ to push off, then ← → to stay in the tube!");
  if (T0 < 0 && T >= 0) { SFX.beep(true); msg("GO!", 0.7, ""); }
  if (race.phase === "done") { poseSwimmer(m, "free", "tread", tWorld, dt); return; }
  const pos = new THREE.Vector3();
  if (T < 0) { slidePos(st, pos); m.g.position.copy(pos); poseSwimmer(m, "free", "stand", tWorld, dt); return; }
  if (race.flying) { m.g.position.copy(race.flyPos); applyTumble(m, dt); if (!m.tumble) { race.flying = false; st.a = 0; st.v *= 0.35; } return; }
  const steer = (held.R ? 1 : 0) - (held.L ? 1 : 0);
  const paddle = race.padQ || 0; race.padQ = 0;
  slideStep(st, dt, steer, paddle);
  if (Math.abs(st.a) > 1.45 && !race.flying) { race.wipes++; race.flying = true; slidePos(st, pos); race.flyPos = pos.clone(); tumble(m, 1.2, Math.sign(st.a) * 1.4); msg("WIPEOUT! 🤸", 1.1, "Steer into the turns with ← →"); SFX.bad(); return; }
  const tan = slidePos(st, pos); m.g.position.copy(pos); m.g.lookAt(pos.clone().add(tan)); m.g.rotateZ(-st.a);
  poseSwimmer(m, "back", "swim", tWorld, dt); m.body.rotation.z = Math.PI; m.body.rotation.x = -0.3;
  if (Math.random() < dt * 20) splash(pos.x, pos.y + 0.2, pos.z, 2, 0.8, 1.2);
  if (st.d >= SLIDE_LEN) {
    race.phase = "done"; const time = +T.toFixed(2); m.g.position.set(0, 0, 48); splash(0, 0.2, 48, 60, 3, 4); SFX.bigSplash();
    if (!race.wipes) award("slide");
    const rows = [{ id: "you", name: "You", t: time, isMe: true }, ...race.ghosts.map(g => ({ id: g.id, name: g.name, t: g.time }))].sort((a, b) => a.t - b.t);
    const place = rows.findIndex(r => r.isMe) + 1;
    miniDone(time, false, place, rows.map(r => ({ id: r.id, name: r.name, val: r.t.toFixed(2) + " s", isMe: r.isMe })), `${time.toFixed(2)} s · ${race.wipes ? race.wipes + " wipeout" + (race.wipes > 1 ? "s" : "") : "no wipeouts! 🌟"}`);
  }
}
function slideInput(a) {
  if (race.T < 0 || race.phase === "done") return;
  if ((a === "B" || a === "act") && race.st.d < 8) { race.padQ = (race.padQ || 0) + 0.55; race.paddles++; qual("PUSH!", "#2fae6a"); SFX.splash(0.3); }
}

// ---------------- RING DIVE ----------------
const ringBits = [];
function setupRings(def) {
  clearModels(); clearOcean(); clearFun(); showWorld("pool"); venueMood = 0; applyMood();
  race = { def, kind: "rings", T: -2, phase: "marks", sw: [], rings: [], got: 0, air: 1, surf: 0, x: 0, z: 2, h: 0, end: 35 };
  P = newP(); const m = addModel(myLook()); race.me = { model: m, isMe: true, id: "you", name: "You", st: "swim" };
  const r = rng((Date.now() / 1000) | 0), cols = [0xff5a5a, 0xffd23a, 0x3ab0ff, 0x5ad06a, 0xff6ad8];
  for (let i = 0; i < 10; i++) { const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 20), new THREE.MeshStandardMaterial({ color: cols[i % 5], emissive: cols[i % 5], emissiveIntensity: 0.35 }));
    const x = -6 + r() * 12, z = 4 + r() * 19; mesh.position.set(x, -1.9, z); mesh.rotation.x = Math.PI / 2; scene.add(mesh); funBits.push(mesh); race.rings.push({ x, z, mesh, got: false }); }
  race.rival = { name: pick(["Ivy Moss", "Benny Bubbles", "Sunny Park"]), n: Math.min(9, 4 + (def.lvl || 0) + ((Math.random() * 3) | 0)) };
}
function updateRingDive(dt) {
  const T0 = race.T; race.T += dt; const T = race.T, m = race.me.model;
  if (T0 < -1 && T >= -1) msg("💍 Ring Dive!", 1.1, "Arrows to swim · Space to go up for air");
  if (T0 < 0 && T >= 0) { SFX.beep(true); msg("DIVE!", 0.7, ""); }
  if (race.phase === "done") return;
  if (T >= 0) {
    if (race.surf > 0) { race.surf -= dt; race.air = Math.min(1, race.air + dt * 0.9); }
    else { race.air -= dt / 11; if (race.air <= 0) { race.surf = 2; msg("Out of air! 😮‍💨", 1, "Press Space to come up before it runs out"); SFX.bad(); } }
    const ix = (held.L ? 1 : 0) - (held.R ? 1 : 0), iz = (held.B ? 1 : 0) - (held.duck ? 1 : 0), len = Math.hypot(ix, iz);
    if (len && race.surf <= 0) { const sp = 3.4 * (1 + save.stats.spd * 0.02); race.x = clamp(race.x + ix / len * sp * dt, -7, 7); race.z = clamp(race.z + iz / len * sp * dt, 0.5, 24.5); race.h = Math.atan2(ix, iz); }
    if (race.surf <= 0) for (const R of race.rings) if (!R.got && Math.hypot(R.x - race.x, R.z - race.z) < 0.75) { R.got = true; R.mesh.visible = false; race.got++; SFX.ring(); qual("💍 " + race.got + " / 10", "#2fae6a"); }
  }
  for (const R of race.rings) if (!R.got) R.mesh.rotation.z += dt * 2;
  const y = race.surf > 0 ? -0.05 : -1.5; m.g.position.set(race.x, m.g.position.y + (y - m.g.position.y) * Math.min(1, dt * 5), race.z); m.g.rotation.set(0, race.h, 0);
  m.phase += dt * 6; poseSwimmer(m, "breast", race.surf > 0 ? "tread" : "swim", tWorld, dt); if (race.surf <= 0) m.body.rotation.x = 0.35;
  if (race.surf <= 0 && Math.random() < dt * 4) splash(race.x, -1.2, race.z, 2, 0.3, 0, true);
  if (T >= race.end || race.got >= 10) {
    race.phase = "done"; const bonus = race.got >= 10 ? Math.round((race.end - T) / 3) : 0, score = race.got + bonus;
    if (race.got >= 10) award("rings10");
    const rows = [{ id: "you", name: "You", n: score, isMe: true }, { id: RIVALS[Object.keys(RIVALS).find(k => RIVALS[k].name === race.rival.name)] ? Object.keys(RIVALS).find(k => RIVALS[k].name === race.rival.name) : "ivy", name: race.rival.name, n: race.rival.n }].sort((a, b) => b.n - a.n);
    const place = score > race.rival.n ? 1 : null;
    miniDone(score, true, place, rows.map(r => ({ id: r.id, name: r.name, val: r.n + " pts", isMe: r.isMe })), `${race.got} rings${bonus ? " + " + bonus + " speed bonus" : ""}`, score ? race.rival.name + " got more rings this time!" : "No rings this time — use the arrows to swim to them!");
  }
}
function ringsInput(a) { if (a === "act" && race.T >= 0 && race.surf <= 0 && race.air < 0.98) { race.surf = 0.9; SFX.breath(); qual("🫧 Breath!", "#2fb8a0"); } }
function ringsHUD() {
  $("place").textContent = "💍 " + race.got + " / 10"; $("clock").textContent = Math.max(0, race.end - Math.max(0, race.T)).toFixed(1) + " s";
  $("hLap").textContent = "Arrows swim · Space = air · " + race.rival.name + " got " + race.rival.n;
  $("mAir").firstElementChild.style.width = race.air * 100 + "%"; $("airLbl").style.display = $("mAir").style.display = ""; $("rhythm").style.display = "none";
}

// ---------------- NOODLE JOUST ----------------
function addNoodle(m, color) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 10), toon(color)); n.geometry.rotateX(Math.PI / 2); n.position.set(0, 0, 1.15); if (m.isRig) { n.scale.setScalar(1 / RIG_S); n.position.set(0, 0.12, 0.9 / RIG_S * 0.7); m.bones.wristr.add(n); } else m.arms[1].add(n); const fl = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 10, 22), toon(color)); fl.rotation.x = Math.PI / 2; m.g.add(fl); fl.position.y = 0.05; return n; }
function setupJoust(def) {
  clearModels(); clearOcean(); clearFun(); showWorld("pool"); venueMood = 1; applyMood();
  race = { def, kind: "joust", T: -1.5, phase: "marks", sw: [], me: null, you: 0, them: 0, bout: 0, b: null, lvl: def.lvl || 0 };
  P = newP();
  const me = addModel(myLook()), oppId = pick(["otto", "marlo", "dex", "nori"]), op = addModel(rivalLook(oppId, RIVALS[oppId].cap));
  addNoodle(me, 0xff6ad8); addNoodle(op, 0x5ad06a);
  me.g.position.set(-1.25, -0.35, 12.5); me.g.rotation.y = Math.PI / 2; op.g.position.set(1.25, -0.35, 12.5); op.g.rotation.y = -Math.PI / 2;
  race.me = { model: me, isMe: true, id: "you", name: "You", st: "swim" }; race.opp = { model: op, id: oppId, name: RIVALS[oppId].name };
  newBout(); SFX.ambient("crowd");
}
function newBout() { race.b = { t: 0, phase: "ready", q: null, qo: null, oppAt: rnd(1.1, 2.6), dodge: false, warn: false }; }
function joustMeter(t) { return (Math.sin(t * (3.2 + race.bout * 0.35) - Math.PI / 2) + 1) / 2; }
function updateJoust(dt) {
  race.T += dt; const b = race.b, me = race.me.model, op = race.opp.model;
  for (const [m, x] of [[me, -1.25], [op, 1.25]]) { if (applyTumble(m, 0)) {} m.g.position.set(x, -0.35 + Math.sin(tWorld * 2 + x) * 0.05, 12.5); }
  if (race.phase === "done") { poseSwimmer(me, "free", race.you > race.them ? "celebrate" : "sad", tWorld, dt); poseSwimmer(op, "free", race.you > race.them ? "sad" : "celebrate", tWorld, dt); me.g.position.y -= 0.35; op.g.position.y -= 0.35; return; }
  if (race.T < 0) { poseSwimmer(me, "free", "stand", tWorld, dt); poseSwimmer(op, "free", "stand", tWorld, dt); return; }
  b.t += dt;
  const swingPose = (m, k) => { poseSwimmer(m, "free", "stand", tWorld, dt); if (m.isRig) { m.mixer.update(0); m.aim(m.bones.upperarmr, -0.4, -0.3 + 1.3 * k, 1); } else { m.arms[1].rotation.x = Math.PI * (0.55 - 0.45 * k); m.arms[1].rotation.y = 0.4 * k; } };
  if (b.phase === "ready") { swingPose(me, 0); swingPose(op, 0); if (b.t > 0.8) { b.phase = "aim"; b.t = 0; msg("Bout " + (race.bout + 1), 0.7, "↑ to SWING when the bar is full · ↓ to dodge when you see ❗"); } }
  else if (b.phase === "aim") {
    $("joustBar").style.width = joustMeter(b.t) * 100 + "%";
    swingPose(me, b.q != null ? 1 : joustMeter(b.t) * 0.3); swingPose(op, b.t > b.oppAt - 0.45 ? 0.6 : 0.1);
    if (!b.warn && b.t > b.oppAt - 0.45) { b.warn = true; emote("❗", op); }
    if (b.qo == null && b.t >= b.oppAt) b.qo = b.dodge ? 0 : clamp(rnd(0.55, 0.95) + race.lvl * 0.03, 0, 1);
    if (b.t > 3.2 && b.q == null) b.q = 0;
    if (b.q != null && b.qo != null) {
      const win = b.q > b.qo; if (win) race.you++; else race.them++;
      const loser = win ? op : me; tumble(loser, 0.9, win ? Math.PI / 2 : -Math.PI / 2);
      msg(win ? "BONK! You win the bout! 🎉" : b.dodge && b.q === 0 ? "Missed!" : "SPLASH! You fell in! 💦", 1.1, `You ${race.you} – ${race.them} ${race.opp.name}`); if (win) SFX.good(); else SFX.bad();
      b.phase = "fall"; b.t = 0;
    }
  } else if (b.phase === "fall") {
    poseSwimmer(me, "free", "stand", tWorld, dt); poseSwimmer(op, "free", "stand", tWorld, dt);
    applyTumble(me, dt); applyTumble(op, dt);
    if (b.t > 1.4) { race.bout++; if (race.you >= 3 || race.them >= 3) endJoust(); else newBout(); }
  }
}
function joustInput(a) {
  const b = race.b; if (!b || b.phase !== "aim") return;
  if ((a === "B" || a === "act") && b.q == null) { b.q = joustMeter(b.t); qual(b.q > 0.9 ? "MEGA SWING!" : b.q > 0.6 ? "SWING!" : "weak swing…", b.q > 0.9 ? "#2fae6a" : "#e0a020"); SFX.splash(0.5); }
  if (a === "duck" && b.qo == null && b.t > b.oppAt - 0.45) { b.dodge = true; qual("DODGE! 🙃", "#2f8fe0"); }
}
function endJoust() {
  race.phase = "done"; const won = race.you > race.them; if (won && race.them === 0) award("joust");
  $("joustMeter").style.display = "none";
  miniDone(race.you, true, won ? 1 : null, [{ id: "you", name: "You", val: race.you + " bouts", isMe: true }, { id: race.opp.id, name: race.opp.name, val: race.them + " bouts" }].sort((a, b) => parseInt(b.val) - parseInt(a.val)), `You ${race.you} – ${race.them} ${race.opp.name}`, won ? "" : "You fell in the pool! 💦");
}
function joustHUD() { $("place").textContent = race.you + " – " + race.them; $("clock").textContent = "vs " + race.opp.name; $("hLap").textContent = "↑ swing at the top of the bar · ↓ dodge on ❗"; $("rhythm").style.display = "none"; $("joustMeter").style.display = race.b && race.b.phase === "aim" ? "" : "none"; }

// ---------------- PET RACE ----------------
const PET_IDS = ["duck", "octo", "star", "turtle"];
function setupPetRace(def) {
  clearModels(); clearOcean(); clearFun(); showWorld("pool"); venueMood = 0; applyMood();
  const mine = (save.eq.pet && save.eq.pet !== "none") ? save.eq.pet : "duck";
  race = { def, kind: "petrace", T: -2.2, phase: "marks", sw: [], pets: [], lastTap: null, dizzy: 0 };
  P = newP();
  const ids = [mine, ...PET_IDS.filter(p => p !== mine)];
  ids.forEach((id, i) => { const a = makeAnimal(id); a.size = 1.1; new THREE.TextureLoader().load("art/i_pet_" + id + ".webp", t => { t.colorSpace = THREE.SRGBColorSpace; a.sprite.material.map = t; a.sprite.material.needsUpdate = true; }, undefined, () => {});
    scene.add(a.g); models.push(a); race.pets.push({ id, name: SHOP.pet.find(p => p.id === id).name, mine: i === 0, a, x: laneX([2, 1, 3, 4][i]), d: 0, v: 0, speed: i ? rnd(1.75, 2.05) + (def.lvl || 0) * 0.05 : 0, time: null }); });
  race.me = { model: race.pets[0].a, isMe: true, id: "you", name: "You", st: "swim" };
}
function updatePetRace(dt) {
  const T0 = race.T; race.T += dt; const T = race.T;
  if (T0 < -1.2 && T >= -1.2) msg("🐾 Pet Race!", 1, "Tap ↑ in a steady rhythm to cheer your pet on!");
  if (T0 < 0 && T >= 0) { SFX.beep(true); msg("GO!", 0.7, ""); }
  race.dizzy = Math.max(0, race.dizzy - dt);
  for (const p of race.pets) {
    if (T > 0 && p.time == null) {
      if (p.mine) { p.v += ((race.boost || 0) - p.v * 0.6) * dt * 2; race.boost = Math.max(0, (race.boost || 0) - dt * 1.4); p.v = Math.max(race.dizzy > 0 ? 0.2 : 0.9, p.v); }
      else p.v = p.speed + Math.sin(T * 1.3 + p.x) * 0.25;
      p.d += p.v * dt; if (p.d >= POOL_LEN) { p.time = T; splash(p.x, 0.2, POOL_LEN - 0.5, 20, 2, 3); }
    }
    p.a.g.position.set(p.x, 0, Math.min(p.d, POOL_LEN - 0.3) + 0.4); p.a.g.rotation.y = 0;
    p.a.trick = p.time != null && p.mine ? Math.max(0, 1.1 - ((T - p.time) % 1.4)) : 0;
    poseAnimal(p.a, "free", "swim", tWorld + p.x, dt);
    if (p.time == null && T > 0 && Math.random() < dt * 6) ripple(p.x, 0, p.a.g.position.z, 0.5);
  }
  const mine = race.pets[0];
  if (race.phase !== "done" && (mine.time != null || T > 40)) {
    race.phase = "done";
    for (const p of race.pets) if (p.time == null) p.time = T + (POOL_LEN - p.d) / Math.max(0.5, p.v);
    const rows = race.pets.slice().sort((a, b) => a.time - b.time), place = rows.indexOf(mine) + 1;
    miniDone(mine.time, false, place, rows.map(p => ({ id: "pet_" + p.id, name: (p.mine ? "⭐ " : "") + p.name, val: p.time.toFixed(2) + " s", isMe: p.mine })), mine.time.toFixed(2) + " s");
  }
}
function petRaceInput(a) {
  if (!(a === "B" || a === "act") || race.T < 0) return;
  const t = race.T, gap = race.lastTap == null ? 1 : t - race.lastTap; race.lastTap = t;
  if (gap < 0.18) { race.dizzy = 0.6; qual("Too fast — your pet is dizzy! 😵", "#e0574a"); return; }
  const good = gap > 0.3 && gap < 0.6; race.boost = Math.min(3.2, (race.boost || 0) + (good ? 0.9 : 0.5)); if (good) qual("GO GO GO! 📣", "#2fae6a"); SFX.good();
}
function petHUD() { const mine = race.pets[0]; $("place").textContent = "🐾 " + mine.name; $("clock").textContent = Math.min(POOL_LEN, mine.d).toFixed(0) + " / 25 m"; $("hLap").textContent = "Tap ↑ steadily to cheer (not too fast!)"; $("rhythm").style.display = "none"; }

// ---------------- KRAKEN BOSS (an ocean race) ----------------
function setupKraken(def) {
  setupOcean(def); const R = race;
  const a = makeAnimal("kraken"); a.size = 5.5; a.noFlip = true; new THREE.TextureLoader().load("art/s3_kraken.webp", t => { t.colorSpace = THREE.SRGBColorSpace; a.sprite.material.map = t; a.sprite.material.needsUpdate = true; }, undefined, () => {});
  scene.add(a.g); models.push(a);
  const boss = { id: "kraken", name: "King Kraken", isMe: false, model: a, mods: [a], x: -4, z: -3, h: Math.atan2(R.rings[0].x + 4, R.rings[0].z + 3), v: 0, ring: 0, st: "wall", time: null, wild: 1, wildT: 0, pers: "steady", react: 0.2, boss: true,
    pace: MEET_PACE[Math.min(7, def.meet + 1)] * OCEAN_K * rivalScale(def.meet) * 1.02 };
  R.sw.push(boss); R.boss = boss; R.tentacles = []; R.tentT = 4; R.whirl = null; R.bossPhase = 1;
}
function krakenTick(dt) {
  const R = race, me = R.me, boss = R.boss; if (!boss) return;
  const ph = me.ring < 3 ? 1 : me.ring < 6 ? 2 : 3;
  if (ph !== R.bossPhase) { R.bossPhase = ph; msg(ph === 2 ? "🐙 TENTACLE TIME!" : "🌀 WHIRLPOOL!", 1.4, ph === 2 ? "Steer around the tentacles!" : "Swim around the whirlpool's pull!"); }
  boss.model.g.position.y = 0.8 + Math.sin(tWorld * 2) * 0.3;
  if (boss.pause > 0) { boss.pause -= dt; boss.v *= 1 - dt * 3; }
  if (ph >= 2 && me.st === "swim" && (R.tentT -= dt) <= 0) {
    R.tentT = ph === 2 ? 2.6 : 3.6; const ahead = 7 + Math.random() * 3, side = rnd(-1.4, 1.4);
    const x = me.x + Math.sin(me.h) * ahead + Math.cos(me.h) * side, z = me.z + Math.cos(me.h) * ahead - Math.sin(me.h) * side;
    const sp = oAdd(new THREE.Sprite(spriteMat("s3_tentacle", DRAW.coral))); sp.scale.set(2.6, 3.4, 1); sp.position.set(x, -2, z);
    new THREE.TextureLoader().load("art/s3_tentacle.webp", t => { t.colorSpace = THREE.SRGBColorSpace; sp.material.map = t; sp.material.needsUpdate = true; }, undefined, () => {});
    R.tentacles.push({ x, z, t: 0, sp }); boss.pause = 0.8; splash(x, 0.3, z, 20, 2, 3);
  }
  for (const T of R.tentacles) {
    T.t += dt; const up = T.t < 0.4 ? T.t / 0.4 : T.t > 2.6 ? Math.max(0, 1 - (T.t - 2.6) / 0.4) : 1; T.sp.position.y = -1.6 + up * 3.2; T.sp.material.rotation = Math.sin(tWorld * 3 + T.x) * 0.15;
    if (up > 0.6 && !T.hit && me.st === "swim" && P.invul <= 0 && Math.hypot(T.x - me.x, T.z - me.z) < 1.5) { T.hit = true; P.invul = 1.5; me.v *= 0.3; msg("SLAP! 🐙", 0.9, "Steer around the tentacles"); SFX.sting(); splash(me.x, 0.4, me.z, 20, 2, 3); }
  }
  if (ph === 3 && !R.whirl) {
    const ring = R.rings[Math.min(me.ring, R.rings.length - 1)], x = (me.x + ring.x) / 2 + rnd(-2, 2), z = (me.z + ring.z) / 2 + rnd(-2, 2);
    const sp = oAdd(new THREE.Sprite(spriteMat("s3_whirl", DRAW.shell))); sp.scale.set(9, 9, 1); sp.position.set(x, 0.4, z);
    new THREE.TextureLoader().load("art/s3_whirl.webp", t => { t.colorSpace = THREE.SRGBColorSpace; sp.material.map = t; sp.material.needsUpdate = true; }, undefined, () => {});
    R.whirl = { x, z, sp, life: 9 };
  }
  if (R.whirl) { const W = R.whirl; W.life -= dt; W.sp.material.rotation += dt * 2; const d = Math.hypot(W.x - me.x, W.z - me.z);
    if (d < 6 && me.st === "swim") { const pull = 2.4 * (1 - d / 6); me.x += (W.x - me.x) / Math.max(d, 0.1) * pull * dt; me.z += (W.z - me.z) / Math.max(d, 0.1) * pull * dt; }
    if (W.life <= 0) { W.sp.visible = false; R.whirl = null; } }
}

// ---------------- results routing (normal vs party) ----------------
function miniDone(score, higher, place, rows, sub, extra) {
  if (party && race.def.party) return partyRecord(score, higher, sub);
  if (place === 1) { const g = giveSticker(1); toast("🎴 New sticker: " + g[0].s.name + (g[0].shiny ? " 🌟" : "")); }
  funResults(race.def.title, place, rows, sub, extra);
}

// ---------------- PARTY MODE (2–4 players take turns) ----------------
let party = null;
const PARTY_GAMES = [
  { k: "slide", name: "🛝 Water Slide", higher: false, def: () => ({ kind: "slide", title: "Water Slide", id: "pt_slide" }) },
  { k: "rings", name: "💍 Ring Dive", higher: true, def: () => ({ kind: "rings", title: "Ring Dive", id: "pt_rings" }) },
  { k: "joust", name: "🥊 Noodle Joust", higher: true, def: () => ({ kind: "joust", title: "Noodle Joust", id: "pt_joust" }) },
  { k: "kick", name: "🦵 Kickboard Blast", higher: true, def: () => Object.assign(TRAIN.sta(), { title: "Kickboard Blast" }) }
];
function renderParty() {
  funScreen("🎊 Party Mode", `<div class="row panel" style="padding:8px 12px;margin-bottom:10px;font-weight:700"><img class="por" src="art/s3_coach.webp" data-fbc="#ff8a5a" data-fbt="🦭" style="width:54px;height:54px"><span>Coach Splash: “2 to 4 players take turns on one device. Four pool games — Water Slide, Ring Dive, Noodle Joust and Kickboard Blast. Winner of each game gets 3 points!”</span></div>
    <div class="panel" style="padding:12px"><h3>How many players?</h3><div class="row" id="pCount">${[2, 3, 4].map(n => `<button data-n="${n}">${n} players</button>`).join("")}</div><div id="pNames" style="margin-top:10px"></div>
    <div class="row" style="margin-top:12px"><button class="big" id="partyGo">🎊 Start the party!</button></div></div>`, "bgParty");
  let n = 2; const draw = () => { $("pCount").querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.n === n)); $("pNames").innerHTML = Array.from({ length: n }, (_, i) => `<label style="display:inline-flex;gap:6px;align-items:center;margin:4px 10px 4px 0;font-weight:800">${["🔴", "🔵", "🟢", "🟡"][i]} <input class="pname" maxlength="12" value="Player ${i + 1}" style="font:inherit;padding:6px 8px;border-radius:8px;border:2px solid var(--edge);width:120px"></label>`).join(""); };
  $("pCount").querySelectorAll("button").forEach(b => b.onclick = () => { n = +b.dataset.n; draw(); }); draw();
  $("partyGo").onclick = () => startParty([...document.querySelectorAll(".pname")].map((e, i) => (e.value || "").trim().slice(0, 12) || "Player " + (i + 1)));
}
function startParty(names) { party = { players: names.map((n, i) => ({ name: n, pts: 0, col: ["🔴", "🔵", "🟢", "🟡"][i] })), gi: 0, pi: 0, scores: [] }; partyTurn(); }
function partyTurn() {
  const G = PARTY_GAMES[party.gi], pl = party.players[party.pi];
  leaveRace(); funScreen("🎊 Party Mode", `<div class="panel" style="padding:18px;text-align:center"><h2>${pl.col} ${pl.name}'s turn!</h2><h3>Game ${party.gi + 1} of ${PARTY_GAMES.length}: ${G.name}</h3><p style="font-weight:700">Pass the device to ${pl.name}. ${["Steer with ← → to stay in the tube!", "Arrows to swim, Space for air, grab the rings!", "↑ to swing at the top of the bar, ↓ to dodge!", "Tap ← → (or ↑) as fast as you can!"][party.gi]}</p><button class="big" id="turnGo">Go! ▶</button>
    <div style="margin-top:12px">${partyTable()}</div></div>`, "bgParty");
  $("turnGo").onclick = () => beginRace(Object.assign(G.def(), { party: true }));
}
function partyTable() { return `<div class="jtable" style="max-width:420px;margin:0 auto">${party.players.slice().sort((a, b) => b.pts - a.pts).map(p => `<div><span>${p.col} ${p.name}</span><b>${p.pts} pts</b></div>`).join("")}</div>`; }
function partyRecord(score, higher, sub) {
  if (!party || party.gi >= PARTY_GAMES.length) return;
  document.body.classList.remove("racing", "diving", "synchroMode", "wildMode"); SFX.ambient(null); state = "menu";
  party.scores[party.pi] = { score, sub };
  party.pi++;
  if (party.pi < party.players.length) { if (simMode) partyTurn(); else setTimeout(partyTurn, 900); return; }
  // score the game: 3 / 2 / 1 / 0 points
  const G = PARTY_GAMES[party.gi], order = party.players.map((p, i) => ({ p, s: party.scores[i].score, sub: party.scores[i].sub })).sort((a, b) => G.higher ? b.s - a.s : a.s - b.s);
  order.forEach((o, i) => { o.p.pts += [3, 2, 1, 0][i]; });
  party.gi++; party.pi = 0; party.scores = [];
  const last = party.gi >= PARTY_GAMES.length;
  const show = () => { leaveRace(); funScreen("🎊 Party Mode", `<div class="panel" style="padding:18px;text-align:center"><h2>${G.name} results</h2><div class="jtable" style="max-width:460px;margin:0 auto">${order.map((o, i) => `<div><span>${["🥇", "🥈", "🥉", "4."][i]} ${o.p.col} ${o.p.name}</span><span>${o.sub}</span><b>+${[3, 2, 1, 0][i]}</b></div>`).join("")}</div>
      <h3 style="margin-top:12px">${last ? "🏆 Final standings" : "Standings"}</h3>${partyTable()}<div class="row" style="justify-content:center;margin-top:12px"><button class="big" id="partyNext">${last ? "🎉 Celebrate!" : "Next game ▶"}</button></div></div>`, "bgParty");
    $("partyNext").onclick = () => { if (!last) partyTurn(); else partyEnd(); }; };
  if (simMode) show(); else setTimeout(show, 900);
}
function partyEnd() {
  const ranked = party.players.slice().sort((a, b) => b.pts - a.pts), win = ranked[0];
  funScreen("🎊 Party Champion!", `<div class="panel" style="padding:22px;text-align:center"><img src="art/m_trophy.webp" alt="" style="width:120px;height:120px;object-fit:contain" data-fb="🏆"><h2>${win.col} ${win.name} wins the party!</h2>${partyTable()}<div class="row" style="justify-content:center;margin-top:12px"><button class="big" id="partyAgain">🎊 Play again</button><button id="partyMenu">🏠 Menu</button></div></div>`, "bgParty");
  confettiDom2(); award("party"); save.coins += 30; persist();
  $("partyAgain").onclick = () => startParty(party.players.map(p => p.name)); $("partyMenu").onclick = () => { party = null; go("menu"); };
}
function confettiDom2() { const box = $("fun"); for (let i = 0; i < 50; i++) { const s = document.createElement("i"); s.className = "cfd"; s.style.left = Math.random() * 100 + "%"; s.style.background = pick(["#ff5a5a", "#ffd23a", "#3ab0ff", "#5ad06a", "#ff6ad8"]); s.style.animationDelay = Math.random() * 0.6 + "s"; box.appendChild(s); setTimeout(() => s.remove(), 2600); } }

// ---------------- Pool Party menu ----------------
function renderPoolParty() {
  const tip = pick(COACH_TIPS);
  funScreen("🎈 Pool Party", `<div class="row panel" style="padding:8px 12px;margin-bottom:10px;font-weight:700"><img class="por" src="art/s3_coach.webp" data-fbc="#ff8a5a" data-fbt="🦭" style="width:54px;height:54px"><span>Coach Splash says: “${tip}”</span></div><div class="tiles">
    <button class="tile panel" data-pp="slide"><span class="e">🛝</span><b>Water Slide</b><span>Zoom down a twisty tube. Steer ← → or WIPE OUT!</span></button>
    <button class="tile panel" data-pp="rings"><span class="e">💍</span><b>Ring Dive</b><span>Hold your breath and grab rings off the pool floor.</span></button>
    <button class="tile panel" data-pp="joust"><span class="e">🥊</span><b>Noodle Joust</b><span>Bonk your rival off their float with a pool noodle!</span></button>
    <button class="tile panel" data-pp="petrace"><span class="e">🐾</span><b>Pet Race</b><span>Cheer your pet to victory against the other pets.</span></button>
    <button class="tile panel" data-pp="party"><span class="e">🎊</span><b>Party Mode</b><span>2–4 players take turns. Who's the party champion?</span></button>
    <button class="tile panel" data-pp="trick"><span class="e">🎪</span><b>Pet Trick</b><span>Make your pet do a flip in the Locker!</span></button></div>`, "bgPark");
  $("funBody").querySelectorAll("[data-pp]").forEach(b => b.onclick = () => { const k = b.dataset.pp, lvl = Math.min(topMeet(), 4);
    if (k === "party") return go("party"); if (k === "trick") { go("locker"); setTimeout(petTrick, 400); return; }
    beginRace({ kind: k, lvl, title: { slide: "Water Slide", rings: "Ring Dive", joust: "Noodle Joust", petrace: "Pet Race" }[k], id: "pp_" + k }); });
}
function fun2Tick(dt) { fwTick(dt); petTrickTick(dt); if (race && race.def && race.def.night && state === "race" && Math.random() < dt * 0.4) firework(rnd(-10, 10), rnd(11, 16), rnd(5, 30)); }
$("packOk").onclick = () => { $("packOv").classList.remove("on"); if ($("fun").classList.contains("on") && $("funTitle").textContent.includes("Sticker")) renderStickers(); };
