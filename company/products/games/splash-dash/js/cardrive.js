// Drive with Mom: a little cartoon town you drive through yourself (or let auto-drive do it), with a GPS that plans the route,
// talks you through the turns ("In 100 m turn left"), shows the distance and ETA and recalculates after a wrong turn.
// Traffic lights (stop at red for a bonus), other cars and crosswalks with people; bumping only slows you. Skip any time.
const TOWN = { N: 5, S: 44, RW: 9 };   // 5×5 crossings, 44 m apart, roads 9 m wide
TOWN.half = (TOWN.N - 1) * TOWN.S / 2;
const nodePos = (i, j) => [i * TOWN.S - TOWN.half, j * TOWN.S - TOWN.half];
const PLACES = { home: { n: [0, 0], name: "Home", emoji: "🏠", col: 0xfff0d8 }, pool: { n: [4, 3], name: "Swim Centre", emoji: "🏊", col: 0x5ab0e0 },
  beach: { n: [4, 0], name: "Beach", emoji: "🌊", col: 0xf4e0a0 }, park: { n: [1, 4], name: "Water Park", emoji: "🛝", col: 0xff6aa8 },
  aquarium: { n: [2, 4], name: "Aquarium", emoji: "🐬", col: 0x3a8ad8 }, icecream: { n: [2, 1], name: "Ice Cream", emoji: "🍦", col: 0xffb0d0 } };
const DEST_PLACE = { meet: "pool", pool: "pool", beach: "beach", park: "park", aquarium: "aquarium", treat: "icecream", home: "home" };
const CAR = { g: new THREE.Group(), on: false, built: false, at: "home", lights: [], cars: [], walkers: [], route: [], t: 0 };
CAR.g.visible = false; scene.add(CAR.g);
function buildTown() {
  if (CAR.built) return; CAR.built = true; const G = CAR.g, H = TOWN.half, L = TOWN.half * 2 + 60;
  const mk = (geo, col, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, toon(col)); m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m; };
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(L + 120, L + 120), toon(0x8ad06a)); grass.rotation.x = -Math.PI / 2; G.add(grass);
  const sea2 = new THREE.Mesh(new THREE.PlaneGeometry(80, L + 120), new THREE.MeshBasicMaterial({ color: 0x3ab0e0 })); sea2.rotation.x = -Math.PI / 2; sea2.position.set(H + 70, 0.02, 0); G.add(sea2);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(26, L + 120), toon(0xf4e0a0)); sand.rotation.x = -Math.PI / 2; sand.position.set(H + 22, 0.015, 0); G.add(sand);
  const roadTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = "#5a5f66"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 2, y + 8, 4, 32); g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); });
  roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, (H * 2 + 20) / 16);
  for (let k = 0; k < TOWN.N; k++) { const c = k * TOWN.S - H;
    for (const vert of [true, false]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(TOWN.RW, H * 2 + TOWN.RW), new THREE.MeshBasicMaterial({ map: roadTex })); r.rotation.x = -Math.PI / 2; if (!vert) r.rotation.z = Math.PI / 2; r.position.set(vert ? c : 0, vert ? 0.03 : 0.035, vert ? 0 : c); G.add(r); } }
  // blocks: houses, shops, trees; destination buildings with big signs
  const rnd2 = rng(4242); const used = {};
  for (const k in PLACES) { const P = PLACES[k], [x, z] = nodePos(...P.n); const bx = x + (P.n[0] < TOWN.N - 1 ? 1 : -1) * TOWN.S / 2, bz = z + (P.n[1] < TOWN.N - 1 ? 1 : -1) * TOWN.S / 2; used[Math.round(bx) + "," + Math.round(bz)] = 1;
    P.target = [x + (bx > x ? 1 : -1) * 13, z + (bz > z ? 1 : -1) * 2.2]; P.bx = bx; P.bz = bz;   // on the road right beside the building
    if (k !== "beach") { mk(new THREE.BoxGeometry(22, k === "pool" ? 9 : 7, 22), P.col, bx, k === "pool" ? 4.5 : 3.5, bz); mk(new THREE.BoxGeometry(23, 0.8, 23), 0xffffff, bx, k === "pool" ? 9.4 : 7.4, bz); }
    const sg = canvasTex(512, 128, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1f3358"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = "#1f3358"; g.font = "bold 64px Trebuchet MS"; g.textAlign = "center"; g.fillText(P.emoji + " " + P.name, w / 2, 86); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sg })); s.scale.set(16, 4, 1); s.position.set(bx, 14, bz); G.add(s); }
  for (let i = 0; i < TOWN.N - 1; i++) for (let j = 0; j < TOWN.N - 1; j++) { const [x, z] = nodePos(i, j), bx = x + TOWN.S / 2, bz = z + TOWN.S / 2; if (used[Math.round(bx) + "," + Math.round(bz)]) continue;
    for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { const kind = rnd2();
      if (kind < 0.62) { const h = 4 + rnd2() * 4; mk(new THREE.BoxGeometry(9, h, 9), [0xfff0d8, 0xffd8e0, 0xd8f0ff, 0xfff6a8, 0xe0ffd8][(rnd2() * 5) | 0], bx + dx, h / 2, bz + dz); const roof = mk(new THREE.ConeGeometry(7.2, 3.2, 4), [0xc0504a, 0x5a6a8a, 0x8a5a3a][(rnd2() * 3) | 0], bx + dx, h + 1.6, bz + dz); roof.rotation.y = Math.PI / 4; }
      else { mk(new THREE.CylinderGeometry(0.5, 0.6, 3), 0x8a5a2a, bx + dx, 1.5, bz + dz); mk(new THREE.SphereGeometry(2.6, 10, 8), 0x3fae5a, bx + dx, 4.4, bz + dz); } } }
  // traffic lights on some crossings
  for (const [i, j] of [[1, 1], [2, 2], [3, 1], [1, 3], [3, 3], [2, 0], [0, 2]]) { const [x, z] = nodePos(i, j), pole = new THREE.Group(); pole.position.set(x + 5.6, 0, z + 5.6); G.add(pole);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5), toon(0x333333)); p.position.y = 2.5; pole.add(p); const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.9), toon(0x222222)); box2.position.y = 5.4; pole.add(box2);
    const bulbs = [0xe8453c, 0xffd23a, 0x3fd07a].map((c, k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0x333333 })); b.position.set(0, 6.2 - k * 0.75, 0.5); pole.add(b); return { b, c }; });
    CAR.lights.push({ i, j, x, z, bulbs, ph: (i + j) * 3.1 }); }
  // crosswalks with people (painted crowd characters)
  const zebra = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#5a5f66"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; for (let x = 0; x < w; x += 16) g.fillRect(x + 2, 0, 9, h); });
  for (const [i, j, vert] of [[1, 0, true], [2, 3, false], [0, 1, false], [3, 2, true]]) { const [x, z] = nodePos(i, j), cx = vert ? x : x + TOWN.S / 2, cz = vert ? z + TOWN.S / 2 : z;
    const zc = new THREE.Mesh(new THREE.PlaneGeometry(TOWN.RW, 4), new THREE.MeshBasicMaterial({ map: zebra })); zc.rotation.x = -Math.PI / 2; if (!vert) zc.rotation.z = Math.PI / 2; zc.position.set(cx, 0.05, cz); G.add(zc);
    const tex = new THREE.TextureLoader().load("art/crowd_atlas.webp?v=1"); tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set(1 / 16, 1 / 8);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.5 })); sp.scale.set(0.9, 1.8, 1); G.add(sp);
    const ch = [1, 6, 7, 2][CAR.walkers.length % 4]; CAR.walkers.push({ sp, tex, ch, cx, cz, vert, t: CAR.walkers.length * 4 }); }
  // other cars driving around the blocks
  for (let k = 0; k < 5; k++) { const c = carMesh([0x2f5fd8, 0xffd23a, 0x3fae6a, 0x9a5ae0, 0xff8a2a][k]); G.add(c); CAR.cars.push({ g: c, from: [k % TOWN.N, (k * 2) % TOWN.N], to: null, k: 0, v: 7 + k }); }
  CAR.me = carMesh(0xe8453c, true); G.add(CAR.me);
}
function carMesh(col, mine) {
  const g = new THREE.Group(), b = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(c)); m.position.set(x, y, z); g.add(m); };
  b(2.2, 0.9, 4.2, col, 0, 0.8, 0); b(1.9, 0.75, 2.2, 0x9ad8ff, 0, 1.6, -0.2); b(1.95, 0.12, 2.25, col, 0, 2.0, -0.2);
  for (const [x, z] of [[-1.1, 1.35], [1.1, 1.35], [-1.1, -1.35], [1.1, -1.35]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 14), toon(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); g.add(w); }
  if (mine) { for (const [x, hc] of [[-0.45, 0xffffff], [0.45, 0x5a3a22]]) { const hd = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), toon(0xf4c6a0)); hd.position.set(x, 1.75, 0.2); g.add(hd); const hr = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10, 0, TAU, 0, Math.PI * 0.55), toon(hc)); hr.position.copy(hd.position); hr.position.y += 0.04; g.add(hr); } }
  return g;
}
const lightState = (L, t) => { const c = (t + L.ph) % 12; return c < 5 ? "ns" : c < 6 ? "nsY" : c < 11 ? "ew" : "ewY"; };   // which direction has green
// ---------- route planning on the road grid ----------
function nearestNode(x, z) { return [Math.max(0, Math.min(TOWN.N - 1, Math.round((x + TOWN.half) / TOWN.S))), Math.max(0, Math.min(TOWN.N - 1, Math.round((z + TOWN.half) / TOWN.S)))]; }
function planRoute(from, to) {
  const key = n => n[0] + "," + n[1], prev = {}, q = [from]; prev[key(from)] = null;
  while (q.length) { const n = q.shift(); if (n[0] === to[0] && n[1] === to[1]) break; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = [n[0] + dx, n[1] + dz]; if (m[0] < 0 || m[1] < 0 || m[0] >= TOWN.N || m[1] >= TOWN.N || key(m) in prev) continue; prev[key(m)] = n; q.push(m); } }
  const out = []; for (let n = to; n; n = prev[key(n)]) out.unshift(n); return out;
}
function routePoints() { const pts = CAR.route.map(n => nodePos(...n)); pts.push(CAR.dest.target); return pts; }
function reroute(silent) { CAR.rStart = nearestNode(CAR.x, CAR.z); CAR.route = planRoute(CAR.rStart, CAR.dest.n); CAR.ri = 0; CAR.awayT = 0; CAR.lastTd = null;
  // don't send you back to a crossing you've already passed
  if (CAR.route.length > 1) { const [ax, az] = nodePos(...CAR.route[0]), [bx, bz] = nodePos(...CAR.route[1]); if (Math.hypot(bx - CAR.x, bz - CAR.z) < Math.hypot(bx - ax, bz - az) && Math.hypot(ax - CAR.x, az - CAR.z) > 3) CAR.route.shift(); } CAR.said = {}; if (!silent) { gpsSay("Recalculating… 🔄"); CAR.reroutes++; } }
// ---------- HUD ----------
function carHUD() {
  let h = document.getElementById("carHud"); if (h) return h;
  h = document.createElement("div"); h.id = "carHud"; h.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:7;display:none";
  h.innerHTML = `<div id="gpsBox" style="position:absolute;right:12px;bottom:12px;width:210px;background:#0b1a3a;border-radius:16px;padding:8px;box-shadow:0 4px 14px rgba(0,0,0,.35);color:#fff;font-weight:800">
      <div id="gpsTurn" style="font-size:17px;min-height:44px;display:flex;gap:8px;align-items:center"><span id="gpsArrow" style="font-size:30px">⬆️</span><span id="gpsTxt"></span></div>
      <canvas id="gpsMap" width="194" height="150" style="width:194px;height:150px;border-radius:10px;background:#8ad06a;display:block"></canvas><div id="gpsEta" style="font-size:14px;margin-top:4px"></div></div>
    <div id="carChat" style="position:absolute;left:50%;top:14px;transform:translateX(-50%);background:#fff;border-radius:16px;padding:8px 16px;font-weight:800;font-size:17px;box-shadow:0 4px 14px rgba(0,0,0,.2);max-width:70vw;text-align:center"></div>
    <div style="position:absolute;left:12px;top:12px;display:flex;gap:8px;pointer-events:auto"><button id="carAuto">🤖 Auto-drive</button><button id="carSkip">Skip drive ▶</button></div>
    <div id="carSpeed" style="position:absolute;left:12px;bottom:12px;background:#fff;border-radius:12px;padding:6px 12px;font-weight:900;font-size:20px"></div>
    <div id="carPads" style="position:absolute;left:12px;bottom:60px;display:none;gap:10px;pointer-events:auto"><button data-cp="L" style="width:64px;height:64px;font-size:26px">◀</button><button data-cp="R" style="width:64px;height:64px;font-size:26px">▶</button></div>
    <div id="carPedals" style="position:absolute;right:236px;bottom:12px;display:none;flex-direction:column;gap:10px;pointer-events:auto"><button data-cp="B" style="width:70px;height:64px;font-size:24px">⛽</button><button data-cp="duck" style="width:70px;height:54px;font-size:22px">🛑</button></div>`;
  document.body.appendChild(h);
  $("carAuto").onclick = () => { CAR.auto = !CAR.auto; $("carAuto").textContent = CAR.auto ? "🕹️ I'll drive" : "🤖 Auto-drive"; };
  $("carSkip").onclick = () => carArrive(true);
  h.querySelectorAll("[data-cp]").forEach(b => { const a = b.dataset.cp; b.addEventListener("pointerdown", e => { e.preventDefault(); held[a] = true; }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => { held[a] = false; }); });
  return h;
}
function gpsSay(t) { $("gpsTxt").textContent = t; try { if (!simMode && window.speechSynthesis && !save.muteGps) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[^\w\s.,'!?-]/g, "")); u.rate = 1.05; u.pitch = 1.1; speechSynthesis.speak(u); } } catch (e) {} }
function drawGPS() {
  const c = $("gpsMap"), g = c.getContext("2d"), W = c.width, Hh = c.height, sc = 0.62, cx = W / 2, cy = Hh / 2, tx = x => cx + (x - CAR.x) * sc, tz = z => cy + (z - CAR.z) * sc;
  g.fillStyle = "#8ad06a"; g.fillRect(0, 0, W, Hh); g.strokeStyle = "#5a5f66"; g.lineWidth = TOWN.RW * sc;
  for (let k = 0; k < TOWN.N; k++) { const v = k * TOWN.S - TOWN.half; g.beginPath(); g.moveTo(tx(v), tz(-TOWN.half)); g.lineTo(tx(v), tz(TOWN.half)); g.moveTo(tx(-TOWN.half), tz(v)); g.lineTo(tx(TOWN.half), tz(v)); g.stroke(); }
  const pts = routePoints().slice(CAR.ri); g.strokeStyle = "#2f8fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); for (const [x, z] of pts) g.lineTo(tx(x), tz(z)); g.stroke();
  const [dx, dz] = CAR.dest.target; g.font = "18px serif"; g.textAlign = "center"; g.fillText("📍", tx(dx), tz(dz));
  g.save(); g.translate(cx, cy); g.rotate(-CAR.h); g.fillStyle = "#e8453c"; g.beginPath(); g.moveTo(0, 7); g.lineTo(-5, -5); g.lineTo(5, -5); g.closePath(); g.fill(); g.restore();
}
// ---------- start / end ----------
function carDrive(dest, then) {
  buildTown(); const S = sea(); const P = PLACES[DEST_PLACE[dest] || "pool"], from = PLACES[CAR.at] || PLACES.home;
  if (state === "house" && typeof leaveHouse === "function") leaveHouse(); hideScreens(); clearModels(); pool.visible = false; ocean.visible = false; if (typeof meetG !== "undefined") meetG.visible = false; if (typeof houseG !== "undefined") houseG.visible = false;
  CAR.g.visible = true; scene.background = new THREE.Color(0xbfe6ff); scene.fog = null; state = "car"; document.body.classList.add("driveMode");
  Object.assign(CAR, { on: true, dest: P, destKey: DEST_PLACE[dest] || "pool", kind: dest, then, t: 0, v: 0, auto: false, reroutes: 0, bumps: 0, redStops: 0, ranRed: 0, said: {}, chatT: 2, li: 0, lines: (typeof DEST !== "undefined" && DEST[dest] ? DEST[dest].lines : ["Mom: Off we go! 🚗"]).concat(["Mom: You're a great co-pilot 😄", "📻 Radio: …and now some swimming tunes!", "Mom: Whatever happens today, I'm proud of you 💛"]) });
  const [sx, sz] = from.target; CAR.x = sx; CAR.z = sz; const nn = nearestNode(sx, sz), [nx, nz] = nodePos(...nn); CAR.h = Math.atan2(nx - sx, nz - sz) || 0;
  reroute(true); const h = carHUD(); h.style.display = ""; $("carAuto").textContent = "🤖 Auto-drive";
  const touch = document.body.classList.contains("touch"); $("carPads").style.display = $("carPedals").style.display = touch ? "flex" : "none"; $("carChat").style.top = touch || innerWidth < 900 ? "62px" : "14px";
  $("carChat").textContent = `Mom: Let's go to the ${P.name}! ${touch ? "Hold ⛽ to drive, ◀ ▶ to steer" : "↑ drive · ↓ brake · ← → steer"} — follow the blue GPS line! 🗺️`;
  try { if (typeof Music !== "undefined") Music.set("menu"); } catch (e) {}
}
function carArrive(skipped) {
  if (!CAR.on) return; CAR.on = false; CAR.g.visible = false; carHUD().style.display = "none"; document.body.classList.remove("driveMode"); try { speechSynthesis.cancel(); } catch (e) {}
  for (const k of ["L", "R", "B", "duck"]) held[k] = false;
  CAR.at = CAR.destKey; const S = sea(); state = "menu";
  if (!skipped) { const bonus = CAR.redStops * 2; if (bonus) { save.coins += bonus; persist(); } toast(`🅿️ Arrived at the ${CAR.dest.name}!${CAR.redStops ? ` ⭐ ${CAR.redStops} safe stop${CAR.redStops > 1 ? "s" : ""} at red lights (+${bonus} 🪙)` : ""}`); }
  CAR.late = CAR.kind === "meet" && !skipped && CAR.t > 120;
  const f = CAR.then; CAR.then = null; if (f) f();
  if (CAR.late && typeof MEET !== "undefined" && MEET) { MEET.noWarm = true; setTimeout(() => toast("⏰ We're a bit late — no time for a warm-up today!"), simMode ? 0 : 1500); }
}
// ---------- driving ----------
function carTick(dt) {
  if (!CAR.on) return; CAR.t += dt; const P = CAR.dest;
  const pts = routePoints(); let tgt = pts[Math.min(CAR.ri, pts.length - 1)];
  while (CAR.ri < pts.length - 1 && Math.hypot(tgt[0] - CAR.x, tgt[1] - CAR.z) < 7) { CAR.ri++; tgt = pts[CAR.ri]; }
  // controls (auto-drive steers along the route and stops at red lights)
  let gas = held.B ? 1 : 0, brake = held.duck ? 1 : 0, steer = (held.L ? 1 : 0) - (held.R ? 1 : 0);
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = pads && [...pads].find(x => x); if (gp) { steer -= Math.abs(gp.axes[0]) > 0.2 ? gp.axes[0] : 0; if (gp.buttons[7] && gp.buttons[7].value > 0.1) gas = Math.max(gas, gp.buttons[7].value); if (gp.buttons[6] && gp.buttons[6].value > 0.1) brake = 1; if (gp.buttons[0] && gp.buttons[0].pressed) gas = 1; }
  const redAhead = carRedAhead();
  if (CAR.auto) { const prevP = pts[Math.max(0, CAR.ri - 1)], sx = Math.sign(tgt[0] - prevP[0]), sz = Math.sign(tgt[1] - prevP[1]), lane = CAR.ri < pts.length - 1 && CAR.ri > 0 ? 2.2 : 0, aim = [tgt[0] + sz * lane, tgt[1] - sx * lane];
    const want = Math.atan2(aim[0] - CAR.x, aim[1] - CAR.z), d = angDiff(CAR.h, want); steer = Math.max(-1, Math.min(1, d * 2.2)); const near = Math.hypot(P.target[0] - CAR.x, P.target[1] - CAR.z);
    gas = redAhead && redAhead.d < 16 ? 0 : Math.abs(d) > 0.6 ? 0.45 : 1; brake = redAhead && redAhead.d < 16 && CAR.v > 0.5 ? 1 : near < 14 && CAR.v > 5 ? 1 : 0;
    if (gas > 0 && Math.abs(CAR.v) < 0.4) CAR.stuckT = (CAR.stuckT || 0) + dt; else CAR.stuckT = 0;
    if (CAR.stuckT > 0.8) CAR.backT = 1.2; if (CAR.backT > 0) { CAR.backT -= dt; gas = 0; brake = 1; steer = -steer; } }
  CAR.v += (gas * 7 - brake * (CAR.v > 0 ? 12 : 4) - CAR.v * 0.35) * dt; CAR.v = Math.max(-3, Math.min(14, CAR.v));
  CAR.h += steer * dt * 1.9 * Math.max(-1, Math.min(1, CAR.v / 5));
  let nx = CAR.x + Math.sin(CAR.h) * CAR.v * dt, nz = CAR.z + Math.cos(CAR.h) * CAR.v * dt;
  // stay on the roads: a bump only slows you
  if (!onRoad(nx, nz)) { if (Math.abs(CAR.v) > 2 && !CAR.bumpT) { CAR.bumps++; CAR.bumpT = 1; carChat(pick(["Mom: Oopsie! Bumpy! 😅", "Mom: Back on the road, champ 🛣️", "Mom: Careful of the curb!"])); } CAR.v *= -0.25; nx = CAR.x; nz = CAR.z; }
  CAR.bumpT = Math.max(0, (CAR.bumpT || 0) - dt);
  // other cars: bumping one just slows you
  for (const o of CAR.cars) if (Math.hypot(o.g.position.x - nx, o.g.position.z - nz) < 2.4) { CAR.v *= 0.5; nx = CAR.x; nz = CAR.z; if (!o.honk) { o.honk = 1.5; carChat("📯 Beep beep! Mom: Let them go first 🙂"); } }
  // crosswalk people: stop for them
  for (const w of CAR.walkers) if (w.crossing && Math.hypot(w.sp.position.x - nx, w.sp.position.z - nz) < 6 && CAR.v > 1) { CAR.v *= Math.exp(-dt * 6); if (!w.told) { w.told = true; carChat("Mom: Stop for the walkers! 🚸"); } }
  CAR.x = nx; CAR.z = nz;
  // traffic lights: stopping at red earns a star; running one gets a gentle word
  if (redAhead && redAhead.d < 14 && Math.abs(CAR.v) < 0.6 && !redAhead.L.stopped) { redAhead.L.stopped = true; CAR.redStops++; carChat("Mom: Great stop at the red light! ⭐"); }
  for (const L of CAR.lights) { const d = Math.hypot(L.x - CAR.x, L.z - CAR.z); if (d < 4 && !L.passed) { L.passed = true; const st = lightState(L, CAR.t), ns = Math.abs(Math.cos(CAR.h)) > 0.7; if (ns ? st.startsWith("ew") : st.startsWith("ns")) { CAR.ranRed++; carChat("Mom: Whoa — that light was red! 🚦 Let's be careful."); } } if (d > 20) { L.passed = false; L.stopped = false; } }
  // GPS: off the route → recalculate; turn-by-turn ahead
  const off = distToRoute(), tdNow = Math.hypot(tgt[0] - CAR.x, tgt[1] - CAR.z);
  if (CAR.lastTd != null && tdNow > CAR.lastTd + 0.01 && Math.abs(CAR.v) > 2) CAR.awayT = (CAR.awayT || 0) + dt; else CAR.awayT = Math.max(0, (CAR.awayT || 0) - dt * 2); CAR.lastTd = tdNow;
  const nn = nearestNode(CAR.x, CAR.z), [nnx, nnz] = nodePos(...nn), atNode = Math.hypot(nnx - CAR.x, nnz - CAR.z) < 5, onRouteNode = CAR.route.slice(Math.max(0, CAR.ri - 1)).some(n => n[0] === nn[0] && n[1] === nn[1]);
  CAR.rrT = Math.max(0, (CAR.rrT || 0) - dt); const startNode = CAR.rStart && CAR.rStart[0] === nn[0] && CAR.rStart[1] === nn[1];
  if (!CAR.auto && !CAR.rrT && (off > 16 || CAR.awayT > 3 || (atNode && !onRouteNode && !startNode))) { reroute(false); CAR.rrT = 2; }
  gpsInstruction();
  if (Math.hypot(P.target[0] - CAR.x, P.target[1] - CAR.z) < 8 && Math.abs(CAR.v) < 6) { carArrive(false); return; }
  carWorld(dt);
  if ((CAR.chatT -= dt) <= 0) { CAR.chatT = rnd(7, 11); carChat(CAR.lines[CAR.li++ % CAR.lines.length]); }
  $("carSpeed").textContent = `🚗 ${Math.round(Math.abs(CAR.v) * 3.6)} km/h`;
  drawGPS();
}
function carChat(t) { const c = $("carChat"); if (c) c.textContent = t; }
function onRoad(x, z) {
  const H = TOWN.half + TOWN.RW / 2, w = TOWN.RW / 2 - 0.6; if (Math.abs(x) > H + 3 || Math.abs(z) > H + 3) return false;
  const gx = Math.abs(((x + TOWN.half) % TOWN.S + TOWN.S) % TOWN.S), gz = Math.abs(((z + TOWN.half) % TOWN.S + TOWN.S) % TOWN.S);
  const nearV = Math.min(gx, TOWN.S - gx) < w, nearH = Math.min(gz, TOWN.S - gz) < w;
  if (nearV || nearH) return true;
  const T = CAR.dest && CAR.dest.target; return !!T && Math.hypot(T[0] - x, T[1] - z) < 6;   // the driveway at your destination
}
function carRedAhead() {
  let best = null; const fx = Math.sin(CAR.h), fz = Math.cos(CAR.h), ns = Math.abs(fz) > 0.7;
  for (const L of CAR.lights) { const dx = L.x - CAR.x, dz = L.z - CAR.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (along < 2 || along > 26 || side > 6) continue;
    const st = lightState(L, CAR.t), red = ns ? st.startsWith("ew") || st === "nsY" : st.startsWith("ns") || st === "ewY"; if (red && (!best || along < best.d)) best = { L, d: along }; }
  return best;
}
function distToRoute() { const pts = routePoints(); let best = 1e9; for (let i = Math.max(0, CAR.ri - 1); i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1, k = Math.max(0, Math.min(1, ((CAR.x - ax) * vx + (CAR.z - az) * vz) / L2)); best = Math.min(best, Math.hypot(CAR.x - (ax + vx * k), CAR.z - (az + vz * k))); } return best; }
function gpsInstruction() {
  const pts = routePoints(); const i = CAR.ri; let remain = Math.hypot(pts[i][0] - CAR.x, pts[i][1] - CAR.z); for (let k = i; k < pts.length - 1; k++) remain += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
  $("gpsEta").textContent = `📍 ${CAR.dest.emoji} ${CAR.dest.name} · ${Math.round(remain)} m · ETA ${Math.ceil(remain / 10)} s${CAR.reroutes ? " · 🔄 " + CAR.reroutes : ""}`;
  if (i >= pts.length - 1) { setTurn("📍", `Arriving at the ${CAR.dest.name}`, "arr"); return; }
  const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dIn = Math.hypot(ax - CAR.x, az - CAR.z), hIn = Math.atan2(ax - CAR.x, az - CAR.z), hOut = Math.atan2(bx - ax, bz - az), turn = angDiff(hIn, hOut);
  const dir = Math.abs(turn) < 0.4 ? "straight" : turn > 0 ? "left" : "right", arrow = { straight: "⬆️", left: "⬅️", right: "➡️" }[dir];
  const step = dIn > 70 ? 100 : dIn > 25 ? 50 : 0;
  const text = dir === "straight" ? `Go straight for ${Math.round(dIn / 10) * 10 || 10} m` : step ? `In ${Math.round(dIn / 10) * 10} m turn ${dir}` : `Turn ${dir} now`;
  setTurn(arrow, text, i + ":" + dir + ":" + step);
}
function setTurn(arrow, text, sayKey) { $("gpsArrow").textContent = arrow; $("gpsTxt").textContent = text; if (!CAR.said[sayKey]) { CAR.said[sayKey] = 1; gpsSay(text); } }
function carWorld(dt) {
  CAR.me.position.set(CAR.x, 0, CAR.z); CAR.me.rotation.y = CAR.h;
  for (const L of CAR.lights) { const st = lightState(L, CAR.t), mine = Math.abs(Math.cos(CAR.h)) > 0.7 ? "ns" : "ew"; const c = st === mine ? 2 : st === mine + "Y" ? 1 : 0; L.bulbs.forEach((b, k) => b.b.material.color.setHex(k === c ? b.c : 0x333333)); }
  for (const o of CAR.cars) { if (!o.to) { const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [o.from[0] + a, o.from[1] + b]).filter(n => n[0] >= 0 && n[1] >= 0 && n[0] < TOWN.N && n[1] < TOWN.N); o.to = pick(opts); o.k = 0; }
    o.honk = Math.max(0, (o.honk || 0) - dt); const ox = CAR.x - o.g.position.x, oz = CAR.z - o.g.position.z, fwd = ox * Math.sin(o.g.rotation.y) + oz * Math.cos(o.g.rotation.y), near = fwd > 0 && fwd < 7 && Math.abs(ox * Math.cos(o.g.rotation.y) - oz * Math.sin(o.g.rotation.y)) < 2.2;
    if (!near) o.k += o.v * dt / TOWN.S; const [ax, az] = nodePos(...o.from), [bx, bz] = nodePos(...o.to), side = 2.2, hx = Math.sign(bx - ax), hz = Math.sign(bz - az);
    o.g.position.set(ax + (bx - ax) * o.k + hz * side, 0, az + (bz - az) * o.k - hx * side); o.g.rotation.y = Math.atan2(bx - ax, bz - az); if (o.k >= 1) { o.from = o.to; o.to = null; } }
  for (const w of CAR.walkers) { w.t += dt; const c = w.t % 14, crossing = c < 6, k = crossing ? c / 6 : 1, off = (k - 0.5) * (TOWN.RW + 3);
    w.crossing = crossing; w.sp.position.set(w.cx + (w.vert ? off : 0), 0.9, w.cz + (w.vert ? 0 : off)); const fr = crossing ? (Math.sin(w.t * 8) > 0 ? 1 : 2) : 0, cell = w.ch * 6 + fr; w.tex.offset.set((cell % 16) / 16, 1 - (Math.floor(cell / 16) + 1) / 8); }
}
// ---------- hook into the game ----------
{ const _st = step; step = function (dt) { _st(dt); if (state === "car") carTick(dt); }; }
{ const _uc = updateCamera; updateCamera = function (dt) { if (state === "car" && CAR.on) { const fx = Math.sin(CAR.h), fz = Math.cos(CAR.h); _v.set(CAR.x - fx * 11, 6, CAR.z - fz * 11); camera.position.lerp(_v, 1 - Math.exp(-dt * 4)); camera.lookAt(CAR.x + fx * 8, 1, CAR.z + fz * 8); return; } _uc(dt); }; }
// every trip (meet, practice, beach, water park, aquarium, ice cream, home) is now a drive in the town
if (typeof drive === "function") drive = function (dest, then, quick) { carDrive(dest, then); };
window.__car = CAR;
