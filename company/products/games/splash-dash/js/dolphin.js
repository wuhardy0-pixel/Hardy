// Dolphin Dash: a fast, flowing swim. Build momentum with dolphin kicks, sweep through boost rings, ride currents, burst out of
// the waves into big leaps, spin and flip in the air to chain tricks, and land nose-first to keep your speed. The camera trails
// gently and pulls back as you speed up. Race three dolphins to the end of the course.
const DO = { on: false };
function dolphinCourse() {
  if (DO.curve) return; const pts = []; for (let k = 0; k <= 14; k++) { const z = 4 + k * 16; pts.push(new THREE.Vector3(Math.sin(k * 0.9) * 14, -2.5 - Math.abs(Math.sin(k * 1.7)) * 2.5, z)); }
  DO.curve = new THREE.CatmullRomCurve3(pts); DO.len = DO.curve.getLength(); DO.g = new THREE.Group(); DD.g.add(DO.g);
  DO.rings = []; for (let k = 1; k < 34; k++) { const t = k / 34, p = DO.curve.getPointAt(t), tan = DO.curve.getTangentAt(t); const r = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 8, 24), new THREE.MeshBasicMaterial({ color: k % 5 === 0 ? 0xff4fd8 : 0xffd23a })); r.position.copy(p); r.lookAt(p.clone().add(tan)); DO.g.add(r); DO.rings.push({ r, t, got: false, big: k % 5 === 0 }); }
  DO.currents = []; for (const t0 of [0.12, 0.33, 0.55, 0.78]) { const pts2 = []; for (let k = 0; k <= 8; k++) pts2.push(DO.curve.getPointAt(Math.min(1, t0 + k * 0.012))); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 24, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.22, depthWrite: false })); DO.g.add(tube); DO.currents.push([t0, t0 + 0.096]); }
}
function startDolphinDash() {
  buildSea(); dolphinCourse(); const S = sea();
  hideScreens(); clearModels(); clearOcean(); clearFun(); pool.visible = false; ocean.visible = false; DD.g.visible = true; DO.g.visible = true; for (const c of DD.life) c.sp.visible = false; for (const it of DD.items) it.sp.visible = false;
  state = "dolphin"; document.body.classList.add("diveMode"); scene.fog = new THREE.Fog(0x3ab8e8, 2, 90); scene.background = new THREE.Color(0x3ab8e8);
  for (const R of DO.rings) { R.got = false; R.r.visible = true; R.r.scale.setScalar(1); }
  DO.me = addModel(myLook()); DO.p = DO.curve.getPointAt(0).clone(); DO.yaw = 0; DO.pitch = 0; DO.speed = 3; DO.boost = 0; DO.vy = 0; DO.air = false; DO.t = -2; DO.score = 0; DO.combo = 1; DO.rings = DO.rings; DO.got = 0; DO.tricks = 0; DO.spin = 0; DO.flip = 0; DO.on = true; DO.prog = 0;
  DO.dolphins = [0.9, 0.82, 0.74].map((k, i) => { const m = typeof makeAnimal === "function" ? makeAnimal("dolphin") : addModel(myLook()); if (m.g && !m.g.parent) scene.add(m.g); return { m, k, u: 0, name: ["Splashy", "Fin", "Bubbles"][i], time: null }; });
  doHUD().style.display = ""; try { Music.set("race"); } catch (e) {}
  msg("🐬 Dolphin Dash", 2, "Hold ↑ to kick · ← → steer · Space up / ↓ down · leap out of the waves and spin!");
}
function doHUD() { let h = document.getElementById("doHud"); if (h) return h; h = document.createElement("div"); h.id = "doHud"; h.style.cssText = "position:fixed;left:12px;top:12px;z-index:7;background:#fffd;border-radius:14px;padding:8px 14px;font-weight:900;display:none;font-size:17px"; document.body.appendChild(h); return h; }
function dolphinTick(dt) {
  if (!DO.on) return; DO.t += dt; const p = DO.p, m = DO.me, steer = (held.L ? 1 : 0) - (held.R ? 1 : 0), updown = (held.act ? 1 : 0) - (held.duck ? 1 : 0);
  if (DO.t < 0) { m.g.position.copy(p); poseSwimmer(m, "fly", "tread", tWorld, dt); return; }
  // momentum: kicks build speed slowly, rings and currents add boost that fades; steering is smooth and gets wider when fast
  const inCurrent = DO.currents.some(([a, b]) => DO.prog > a && DO.prog < b);
  if (!DO.air) { DO.speed += ((held.B ? 13 : 5) * (inCurrent ? 1.35 : 1) - DO.speed) * Math.min(1, dt * (held.B ? 0.9 : 0.5));
    DO.yaw += steer * dt * (1.6 - Math.min(0.7, DO.speed * 0.03)); DO.pitch += (updown * 0.7 - DO.pitch) * Math.min(1, dt * 2.5); }
  DO.boost = clamp(DO.boost - dt * 3, 0, 8); const v = Math.min(21, DO.speed + DO.boost);   // boosts never stack past a fast-but-steerable top speed
  if (!DO.air) { p.x += Math.sin(DO.yaw) * Math.cos(DO.pitch) * v * dt; p.z += Math.cos(DO.yaw) * Math.cos(DO.pitch) * v * dt; p.y += Math.sin(DO.pitch) * v * dt;
    // burst out of a wave into a leap
    if (p.y > -0.15 && DO.pitch > 0.25 && v > 8) { DO.air = true; DO.vy = Math.sin(DO.pitch) * v * 0.9 + 3; DO.spin = 0; DO.flip = 0; DO.airTricks = 0; splash(p.x, 0.2, p.z, 40, 3, 4); try { SFX.splash(1.2); } catch (e) {} }
    p.y = Math.min(-0.15, Math.max(seabedY(p.x, p.z) + 0.8, p.y)); }
  else { p.x += Math.sin(DO.yaw) * v * 0.9 * dt; p.z += Math.cos(DO.yaw) * v * 0.9 * dt; DO.vy -= 14 * dt; p.y += DO.vy * dt;
    if (held.L || held.R) DO.spin += steer * dt * 9; if (held.act) DO.flip += dt * 8;
    if (p.y <= 0 && DO.vy < 0) { DO.air = false; const tricks = Math.floor(Math.abs(DO.spin) / TAU) + Math.floor(DO.flip / TAU); const smooth = (DO.flip % TAU) < 1.2 || (DO.flip % TAU) > TAU - 1.2;
      if (tricks > 0) { DO.tricks += tricks; DO.combo = Math.min(8, DO.combo + tricks); DO.score += 150 * tricks * DO.combo; msg(`🐬 ${tricks > 1 ? tricks + "× " : ""}TRICK! x${DO.combo}`, 0.9, ""); try { SFX.perfect(); } catch (e) {} }
      if (smooth) { DO.boost += 3; qual("SMOOTH DIVE! 💨", "#2fae6a"); } else { DO.speed *= 0.7; DO.combo = 1; qual("SPLAT! belly-flop 😅", "#e0a020"); }
      DO.pitch = -0.35; splash(p.x, 0.2, p.z, 50, 3, 4); } }
  p.x = clamp(p.x, -60, 60);
  // where are you along the course? (for currents, rings and the finish)
  let best = DO.prog, bd = 1e9; for (let k = 0; k <= 20; k++) { const t = Math.min(1, Math.max(0, DO.prog - 0.02 + k * 0.004)), q = DO.curve.getPointAt(t), d = q.distanceToSquared(p); if (d < bd) { bd = d; best = t; } } DO.prog = Math.max(DO.prog, best);
  for (const R of DO.rings) if (!R.got && R.r.position.distanceTo(p) < 2.1) { R.got = true; R.r.visible = false; DO.got++; DO.boost += R.big ? 7 : 4; DO.combo = Math.min(8, DO.combo + (R.big ? 1 : 0)); DO.score += (R.big ? 300 : 100) * DO.combo; qual(R.big ? "MEGA BOOST! 💖" : "BOOST! ⭐", "#2fae6a"); try { SFX.coin(); } catch (e) {} }
  // the dolphins you race
  for (const D2 of DO.dolphins) { if (D2.time == null) { D2.u += dt * 13 * D2.k / DO.len; if (D2.u >= 1) { D2.u = 1; D2.time = +DO.t.toFixed(2); } } const q = DO.curve.getPointAt(Math.min(1, D2.u)); const g2 = D2.m.g; g2.position.set(q.x + 2.5, q.y + Math.sin(DO.t * 3 + D2.k * 9) * 0.6, q.z); if (D2.m.isAnimal) poseAnimal(D2.m, "free", "swim", tWorld, dt); g2.rotation.y = 0; }
  // you: a dolphin kick underwater, tucked spins and flips in the air
  m.g.position.copy(p); m.g.rotation.set(0, DO.yaw, 0);
  if (DO.air) { poseSwimmer(m, "fly", "tuck", tWorld, dt); m.g.rotation.y = DO.yaw + DO.spin; m.body.rotation.x = DO.flip; }
  else { m.phase = (m.phase || 0) + dt * (2 + v * 0.5); poseSwimmer(m, "fly", "swim", tWorld, dt); m.body.rotation.x = Math.PI / 2 - DO.pitch; if (Math.random() < dt * v) splash(p.x, Math.min(0, p.y + 0.3), p.z - Math.cos(DO.yaw), 2, 0.6, 1); }
  doHUD().innerHTML = `🐬 ${Math.round(v * 3.6)} km/h · ⭐ ${DO.got}/${DO.rings.length} · combo x${DO.combo} · 🏆 ${DO.score} · ⏱ ${Math.max(0, DO.t).toFixed(1)} s`;
  if (DO.prog >= 0.995) dolphinFinish();
}
function dolphinFinish() {
  DO.on = false; doHUD().style.display = "none"; document.body.classList.remove("diveMode"); DD.g.visible = false; for (const c of DD.life) c.sp.visible = true; for (const it of DD.items) it.sp.visible = true; const time = +DO.t.toFixed(2);
  for (const D2 of DO.dolphins) if (D2.time == null) D2.time = +(DO.len / (13 * D2.k)).toFixed(2);
  const rows = [{ id: "you", name: "You", t: time, isMe: true }, ...DO.dolphins.map(D2 => ({ id: "dolphin", name: "🐬 " + D2.name, t: D2.time }))].sort((a, b) => a.t - b.t), place = rows.findIndex(r => r.isMe) + 1;
  const best = save.dolphinBest || {}; const newBest = !best.score || DO.score > best.score; if (newBest) save.dolphinBest = { score: DO.score, time }; persist();
  race = { def: { title: "🐬 Dolphin Dash", id: "dolphin_dash", kind: "dolphin" }, kind: "dolphin", sw: [] }; scene.fog = null;
  funResults("🐬 Dolphin Dash", place, rows.map(r => ({ id: r.id, name: r.name, val: r.t.toFixed(2) + " s", isMe: r.isMe })), `${time.toFixed(2)} s · ${DO.score} points · ${DO.tricks} tricks · ${DO.got} rings${newBest ? " · 🏅 best score!" : ""}`);
  $("resRetry").onclick = () => startDolphinDash(); $("resMenu").onclick = () => { leaveRace(); for (const D2 of DO.dolphins) scene.remove(D2.m.g); if (typeof beachHut === "function") beachHut(); else go("menu"); };
}
{ const _stDo = step; step = function (dt) { _stDo(dt); if (state === "dolphin") dolphinTick(dt); }; }
{ const _prDo = press; press = function (a) { if (state === "dolphin") return; return _prDo(a); }; }
{ const _ucDo = updateCamera; updateCamera = function (dt) { if (state === "dolphin" && DO.me) { const p = DO.p, v = DO.speed + DO.boost, back = 5 + v * 0.12; _v.set(p.x - Math.sin(DO.yaw) * back, p.y + 2.2 + (DO.air ? 1 : 0), p.z - Math.cos(DO.yaw) * back);
      camera.position.lerp(_v, 1 - Math.exp(-dt * 6)); camera.lookAt(p.x + Math.sin(DO.yaw) * 4, p.y, p.z + Math.cos(DO.yaw) * 4); const fov = 60 + Math.min(22, v * 1.1); if (Math.abs(camera.fov - fov) > 0.2) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 2); camera.updateProjectionMatrix(); } return; }
    if (camera.fov !== 60 && state !== "dolphin" && DO.me) { camera.fov = 60; camera.updateProjectionMatrix(); } _ucDo(dt); }; }
// on the beach hut and the main menu
if (typeof beachHut === "function") { const _bh2 = beachHut; beachHut = function (note) { _bh2(note); const tiles = document.querySelectorAll("#funBody .tiles")[1]; if (!tiles) return; const b = document.createElement("button"); b.className = "tile panel"; b.innerHTML = `<span class="e">🐬</span><b>Dolphin Dash</b><span>Leaps, rings, tricks — race the dolphins!</span>`; b.onclick = () => startDolphinDash(); tiles.prepend(b); }; }
{ const home = document.querySelector('#menu [data-go="oceanSel"]'); if (home) { const t = document.createElement("button"); t.className = "tile panel"; t.innerHTML = `<span class="e">🐬</span><b>Dolphin Dash</b><span>Fast flowing swim: leaps, rings and tricks.</span>`; t.onclick = () => { SFX.init(); startDolphinDash(); }; home.parentNode.insertBefore(t, home.nextSibling); } }
window.__do = { DO, startDolphinDash };
