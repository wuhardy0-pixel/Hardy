// Water park rides you really ride, right in the park:
//  - four slides built as real open channels on the slide tower (and a tall Speed Drop tower). You slide down the actual path,
//    lean ← → to ride the banks (the right line is fastest, too high and you scrape), grab coins, and splash into the pool.
//    Twisty Racer is a race against your friends on the same slide; Family Raft takes friends along on a big raft.
//  - diving boards (1 m and 3 m) and the cliff: time the bounce, then hold ↑ to flip, ↓ to back-flip, ← → to twist,
//    and let go to straighten for a clean entry (or SPLAT!).
//  - the splash pad has a rope you pull to tip the big bucket, the wave pool has real rolling waves, the lazy river has a float ring.
//  - the free camera (drag / right-drag to orbit, scroll or pinch to zoom, Q/R to turn) works while walking and while riding.
const PR = { slides: {}, cfg: {} };
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
// ---------- slide shapes ----------
function prHelix(r, turns, exitX, exitZ) { const cx = -24, cz = 22, end = -Math.PI / 2, a0 = end - turns * TAU, pts = [new THREE.Vector3(cx + Math.cos(a0) * 3.1, 14.25, cz + Math.sin(a0) * 3.1)];
  const N = Math.ceil(turns * 14) + 2; for (let k = 0; k <= N; k++) { const u = k / N, a = a0 + u * turns * TAU; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 13.6 - u * 12.0, cz + Math.sin(a) * r)); }
  pts.push(new THREE.Vector3((-24 + exitX) / 2 + 1.5, 1.0, (cz - r + exitZ) / 2), new THREE.Vector3(exitX, 0.45, exitZ + 1.2), new THREE.Vector3(exitX, 0.3, exitZ - 0.6));
  return new THREE.CatmullRomCurve3(pts, false, "centripetal"); }
const SLIDE_DEFS = {
  tube: { col: 0xe8453c, R: 0.95, curve: () => prHelix(5.6, 1.5, -27, 9.5), fric: 0.55, pose: "tuck", ring: 0xffd23a, lie: false },
  racer: { col: 0x3fae6a, R: 0.95, curve: () => prHelix(7.6, 1.25, -21, 9.5), fric: 0.55, pose: "tuck", ring: 0xff6a8a, lie: false, race: true },
  raft: { col: 0x9a5ae0, R: 1.45, curve: () => prHelix(9.8, 0.75, -24, 9.4), fric: 0.5, pose: "tuck", raft: true, lie: false },
  drop: { col: 0x2f8fe0, R: 0.85, curve: () => new THREE.CatmullRomCurve3([[-38, 12.4, 20.4], [-38, 12.1, 19], [-38, 9.5, 16.4], [-38, 4.2, 10.6], [-38, 1.0, 6.4], [-38, 0.45, 4.6], [-38, 0.3, 2.4]].map(a => new THREE.Vector3(...a)), false, "centripetal"), fric: 0.4, pose: "straight", lie: true, v0: 1.5 }
};
// open half-pipe along a curve (the inside you ride in), with posts down to the ground
function prChannel(curve, R, col) {
  const L = curve.getLength(), segs = Math.ceil(L * 3), ring = 14, pos = [], idx = [];
  for (let i = 0; i <= segs; i++) { const u = i / segs, c = curve.getPointAt(u), t = curve.getTangentAt(u), side = _a.copy(t).cross(_UP).normalize(), up = _b.copy(side).cross(t).normalize();
    for (let j = 0; j <= ring; j++) { const th = -1.95 + j / ring * 3.9; pos.push(c.x + side.x * Math.sin(th) * R - up.x * Math.cos(th) * R, c.y + side.y * Math.sin(th) * R - up.y * Math.cos(th) * R, c.z + side.z * Math.sin(th) * R - up.z * Math.cos(th) * R); } }
  for (let i = 0; i < segs; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon(col, { side: THREE.DoubleSide })); PARK.g.add(m);
  const post = toon(0xdddddd); for (let s = 3; s < L - 2; s += 4.5) { const c = curve.getPointAt(s / L); if (c.y < 1.4) continue; const h = c.y - R; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, h, 6), post); p.position.set(c.x, h / 2, c.z); PARK.g.add(p); }
  return { curve, L, R, mesh: m };
}
// a point inside the channel: lateral angle th (0 = bottom, + = right of travel), at radius rr from the centre line
function prAt(S, s, th, rr, out, frame) { const u = clamp(s / S.L, 0, 1), c = S.curve.getPointAt(u), t = S.curve.getTangentAt(u), side = _c.copy(t).cross(_UP).normalize(), up = _d.copy(side).cross(t).normalize();
  out.set(c.x + side.x * Math.sin(th) * rr - up.x * Math.cos(th) * rr, c.y + side.y * Math.sin(th) * rr - up.y * Math.cos(th) * rr, c.z + side.z * Math.sin(th) * rr - up.z * Math.cos(th) * rr);
  if (frame) { frame.t = t.clone(); frame.side = side.clone(); frame.up = up.clone(); } return out; }
// curvature to the right (+) or left (-) at distance s
function prBend(S, s) { const u1 = clamp((s - 0.8) / S.L, 0, 1), u2 = clamp((s + 0.8) / S.L, 0, 1), t1 = S.curve.getTangentAt(u1), t2 = S.curve.getTangentAt(u2), side = _e.copy(t1).cross(_UP).normalize();
  const dt = t2.clone().sub(t1); dt.y = 0; return dt.dot(side) / 1.6; }
// ---------- build: replace the old ring-stack slides with real channels, add the drop tower, the diving pool and the bucket rope ----------
{ const _bp = buildPark; buildPark = function () { if (PARK.built) return; _bp(); const G = PARK.g;
    const mk = (geo, col, x, y, z) => { const m = new THREE.Mesh(geo, toon(col)); m.position.set(x, y, z); G.add(m); return m; };
    for (const [id, D] of Object.entries(SLIDE_DEFS)) PR.slides[id] = prChannel(D.curve(), D.R, D.col);
    // Speed Drop tower + runout pool
    mk(new THREE.BoxGeometry(3, 12, 3), 0xffd23a, -38, 6, 21.6); mk(new THREE.BoxGeometry(3.6, 0.4, 3.6), 0xff6aa8, -38, 12.2, 21.6);
    { const w = new THREE.Mesh(new THREE.PlaneGeometry(5, 7.5), M.water); w.rotation.x = -Math.PI / 2; w.position.set(-38, 0.05, 2.6); G.add(w); }
    PARK.solid.push([-39.6, -36.4, 20, 23.2], [-40.5, -35.5, -1.2, 6.4]);
    // diving pool with a 1 m and a 3 m springboard
    { const w = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), M.water); w.rotation.x = -Math.PI / 2; w.position.set(-38, 0.05, 36); G.add(w); }
    mk(new THREE.BoxGeometry(1.2, 0.9, 1.2), 0x5ab0e0, -41, 0.45, 29.6); PR.b1 = mk(new THREE.BoxGeometry(0.6, 0.12, 3.6), 0xffffff, -41, 0.95, 31.4);
    mk(new THREE.BoxGeometry(1.8, 2.9, 1.8), 0x5ab0e0, -35, 1.45, 29.4); PR.b3 = mk(new THREE.BoxGeometry(0.6, 0.12, 3.6), 0xffffff, -35, 2.95, 31.4);
    PARK.solid.push([-43, -33, 32, 40], [-41.7, -40.3, 29, 30.3], [-36, -34, 28.5, 30.4]);
    { const t = canvasTex(512, 128, g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#2f8fe0"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118); g.fillStyle = "#1f3358"; g.font = "bold 58px Trebuchet MS"; g.textAlign = "center"; g.fillText("🤸 DIVING BOARDS", 256, 86); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); s.scale.set(7, 1.75, 1); s.position.set(-38, 6.5, 30); G.add(s); }
    // bucket rope
    PR.rope = mk(new THREE.CylinderGeometry(0.05, 0.05, 6.5, 6), 0xf4e0a0, -5.2, 3.9, -25.6);
    // the wave pool gets a surface that really rolls
    PR.wave = G.children.find(m => m.geometry && m.geometry.type === "PlaneGeometry" && m.position.x === 26 && m.position.z === -26);
    if (PR.wave) { PR.wave.geometry = new THREE.PlaneGeometry(22, 16, 44, 32); PR.wave.position.y = 0.12; } if (PARK.waveMesh) { PARK.waveMesh.material.color.set(0xffffff); PARK.waveMesh.material.opacity = 0.55; PARK.waveMesh.scale.set(1, 0.25, 0.5); }
    // things to use (move the slide entries to the stairs of the right tower)
    const item = id => PARK.items.find(i => i.id === id); if (item("drop")) item("drop").at = [-38, 24.4];
    const it = (id, label, x, z, use) => PARK.items.push({ id, label, at: [x, z], use });
    it("board1", "🤸 1 m springboard", -41, 28, () => rideStart("board1")); it("board3", "🤸 3 m springboard", -35, 27.6, () => rideStart("board3"));
    it("bucketPull", "🪣 Pull the rope — tip the bucket!", -5.2, -25, () => prPull());
  }; }
Object.assign(RIDES, { board1: { name: "1 m Springboard", emoji: "🤸", kind: "mini" }, board3: { name: "3 m Springboard", emoji: "🤸", kind: "mini" } });
for (const id of ["tube", "drop", "racer", "raft", "cliff"]) RIDES[id].kind = "mini";
PR.cfg = { board1: { h: 1.0, at: [-41, 1.05, 32.9], yaw: 0, spring: true, fwd: 1.4 }, board3: { h: 3.0, at: [-35, 3.05, 32.9], yaw: 0, spring: true, fwd: 1.4 }, cliff: { h: 7.4, at: [-35.2, 7.2, -6], yaw: Math.PI / 2, spring: false, fwd: 2.8 } };
// ---------- the splash pad rope ----------
function prPull() { if (PARK.pull) return toast("🪣 It's already tipping — stay underneath!"); PARK.pull = { t: 0 }; try { SFX.whistle(); } catch (e) {} toast("🪣 You pulled the rope! It tips in 2 seconds…"); }
function prWaveH(x, z) { const zc = PARK.waveMesh ? PARK.waveMesh.position.z : -30; return 0.95 * Math.exp(-((z - zc) * (z - zc)) / 1.8) + 0.06 * Math.sin(x * 0.9 + tWorld * 2.2) + 0.04 * Math.sin(z * 1.3 - tWorld * 1.7); }
{ const _pwt = parkWorldTick; parkWorldTick = function (dt) { _pwt(dt);
    if (PARK.pull) { const P2 = PARK.pull; P2.t += dt; const k = clamp((P2.t - 1.2) / 0.8, 0, 1) * (P2.t < 3.4 ? 1 : clamp(1 - (P2.t - 3.4) / 0.8, 0, 1)); PARK.bucket.rotation.z = Math.sin(k * Math.PI / 2) * 1.7; if (PR.rope) PR.rope.position.y = 3.9 - Math.min(1, P2.t * 3) * 0.4 * (P2.t < 1 ? 1 : 0);
      if (P2.t > 2 && !P2.done) { P2.done = true; splash(-6, 5, -26, 110, 4.5, 5); ripple(-6, 0.05, -26, 3); try { SFX.bigSplash(); } catch (e) {} const p = PARK.me && PARK.me.g.position;
        if (p && state === "park" && Math.hypot(p.x + 6, p.z + 26) < 3.4) { const PK = parkSave(); PK.done.bucket = 1; PK.soaks = (PK.soaks || 0) + 1; persist(); msg("🪣 SOAKED!", 1.2, `That's ${PK.soaks} soak${PK.soaks > 1 ? "s" : ""}!`); try { SFX.cheer(); } catch (e) {} parkCheckAll(); } else toast("🪣 SPLOOSH! (stand under it next time 😄)"); }
      if (P2.t > 4.3) PARK.pull = null; }
    if (PR.wave && PR.wave.visible !== false && PARK.g.visible) { const a = PR.wave.geometry.attributes.position, arr = a.array; for (let i = 0; i < arr.length; i += 3) arr[i + 2] = prWaveH(26 + arr[i], -26 - arr[i + 1]); a.needsUpdate = true; if (PARK.waveMesh) PARK.waveMesh.position.y = 0.12 + prWaveH(26, PARK.waveMesh.position.z) * 0.95; if ((PR.wf = (PR.wf || 0) + 1) % 3 === 0) PR.wave.geometry.computeVertexNormals(); }
  }; }
// ---------- ride starts ----------
{ const _ms = miniStart; miniStart = function (id) { _ms(id); const MI = PARK.mini; if (!MI) return; MI.cam = null;
    if (SLIDE_DEFS[id]) prSlideStart(MI, id); else if (PR.cfg[id]) prJumpStart(MI, id);
    else if (id === "waves") MI.cam = (pos, look) => { pos.set(34, 2.6, -19.5); look.set(25, 0.4, -27); };
    else if (id === "river") { const r = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.3, 8, 16), toon(0xffd23a)); r.rotation.x = Math.PI / 2; PARK.g.add(r); MI.items.push(r); MI.ring = r; }
  }; }
function prSlideStart(MI, id) {
  const D = SLIDE_DEFS[id], S = PR.slides[id]; Object.assign(MI, { slide: S, D, s: 0.6, v: D.v0 || 2, th: 0, thV: 0, top: 0, coins: 0, scrapes: 0, end: 99, fin: 0 });
  if (D.ring || D.raft) { const r = new THREE.Mesh(D.raft ? new THREE.CylinderGeometry(1.15, 1.15, 0.3, 20) : new THREE.TorusGeometry(0.62, 0.26, 8, 16), toon(D.raft ? 0xffd23a : D.ring)); PARK.g.add(r); MI.items.push(r); MI.ring = r; }
  for (let k = 0; k < 10; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("🪙"), transparent: true })); sp.scale.set(0.7, 0.7, 1); sp.userData = { s: S.L * (0.12 + k * 0.08), th: rnd(-0.95, 0.95) }; prAt(S, sp.userData.s, sp.userData.th, S.R - 0.45, sp.position); PARK.g.add(sp); MI.items.push(sp); }
  // friends: racers on the same slide, or sitting with you on the raft
  MI.others = []; const R = (PARK.friends || []).map(f => f.t).slice(0, 2);
  if (D.race) R.forEach((t, k) => MI.others.push({ m: addModel(lookOf(t)), name: t.name.split(" ")[0], s: 0.6, v: 2, th: 0, thV: 0, scrapes: 0, off: k ? 0.35 : -0.35, skill: rnd(0.93, 1.05), time: null }));
  if (D.raft) R.forEach((t, k) => MI.others.push({ m: addModel(lookOf(t)), raftSeat: k ? 1 : -1 }));
  if (D.race && !R.length) for (let k = 0; k < 2; k++) MI.others.push({ m: addModel(myLook()), name: ["Kai", "Ivy"][k], s: 0.6, v: 2, th: 0, thV: 0, scrapes: 0, off: k ? 0.35 : -0.35, skill: rnd(0.93, 1.05), time: null });
  MI.cam = (pos, look) => { const S2 = MI.slide, sb = Math.max(0, MI.s - 4.2); prAt(S2, sb, 0, 0, pos); const fr = {}; prAt(S2, MI.s, 0, 0, _a, fr); pos.addScaledVector(fr.up, 1.8); if (MI.fin) { pos.copy(MI.me.g.position).add(new THREE.Vector3(4, 3.5, 5)); } look.copy(MI.me.g.position).addScaledVector(fr.t, MI.fin ? 0 : 2.5); look.y += 0.4; if (!MI.fin && !MI.D.lie) { const rp = MI.me.g.position, rr = Math.hypot(rp.x + 24, rp.z - 22), dx = pos.x + 24, dz = pos.z - 22, cr = Math.hypot(dx, dz) || 1, want = Math.max(cr, rr + 3); pos.x = -24 + dx / cr * want; pos.z = 22 + dz / cr * want; pos.y = Math.max(pos.y, rp.y + 2.2); } };
  msg(RIDES[id].emoji + " " + RIDES[id].name, 1.6, D.race ? "← → lean into the banks · race your friends to the pool!" : D.raft ? "← → steer the raft · grab coins!" : "← → lean into the banks (fastest line) · grab the coins!");
}
// rider pose: sitting in a ring (facing downhill) or lying feet-first; tilted with the bank
function prOrient(g, fr, th, lie) { const inward = _a.copy(fr.up).multiplyScalar(Math.cos(th)).addScaledVector(fr.side, -Math.sin(th)).normalize();
  let Y, Z; if (lie) { Y = _b.copy(fr.t).negate(); Z = _c.copy(inward).addScaledVector(Y, -inward.dot(Y)).normalize(); } else { Y = _b.copy(inward); Z = _c.copy(fr.t).addScaledVector(Y, -fr.t.dot(Y)).normalize(); }
  const X = _d.copy(Y).cross(Z); _m4.makeBasis(X, Y, Z); g.quaternion.setFromRotationMatrix(_m4); }
function prSlidePhys(o, S, D, dt, steer, isMe) {
  const fr = {}; prAt(S, o.s, 0, 0, _e, fr); const bend = prBend(S, o.s), ideal = clamp(-Math.atan(o.v * o.v * bend / 9.8), -1.3, 1.3);
  // gravity along the slide, friction, air drag; leaning away from the ideal line costs speed
  const off = Math.abs(o.th - ideal); o.v += (9.8 * -fr.t.y - D.fric - 0.018 * o.v * o.v - Math.max(0, off - 0.25) * 0.7) * dt; o.v = Math.max(fr.t.y < -0.05 ? 3 : 1.2, o.v);
  o.thV += ((ideal - o.th) * 5 + steer * 4 - o.thV * 2.2) * dt; o.th += o.thV * dt; if (Math.abs(o.th) > 1.75) { o.th = Math.sign(o.th) * 1.75; o.thV *= -0.3; if (isMe && (o.scrT = (o.scrT || 0) - dt) <= 0) { o.scrT = 0.8; o.scrapes++; qual("Too high! 😬", "#e0a020"); } o.v *= 1 - dt * 0.5; }
  o.s += o.v * dt; return { fr, ideal, off };
}
function prSlideTick(MI, dt) {
  const S = MI.slide, D = MI.D, m = MI.me, g = m.g, t = MI.t;
  if (MI.fin) { MI.fin += dt; MI.vy -= 9.8 * dt; g.position.addScaledVector(MI.vel, dt); g.position.y = Math.max(-0.2, g.position.y + MI.vy * dt); if (g.position.y <= 0) { MI.vel.multiplyScalar(Math.max(0, 1 - dt * 4)); } poseSwimmer(m, "free", g.position.y > 0.1 ? "tuck" : "tread", tWorld, dt);
    if (MI.ring) MI.ring.position.set(g.position.x, 0.15, g.position.z);
    prOthers(MI, dt, false); if (MI.fin > 1.8) prSlideEnd(MI); MI.hud = "💦 SPLASH!"; return; }
  if (t < 0) { prAt(S, MI.s, 0, D.R - 0.35, g.position); const fr = {}; prAt(S, MI.s, 0, 0, _e, fr); prOrient(g, fr, 0, D.lie); poseSwimmer(m, "free", D.pose, tWorld, dt); prRing(MI, fr); prOthers(MI, dt, true); MI.hud = `${RIDES[MI.id].emoji} get ready… ${Math.ceil(-t)}`; return; }
  const steer = (held.R ? 1 : 0) - (held.L ? 1 : 0) + (joy.x ? -joy.x : 0), ph = prSlidePhys(MI, S, D, dt, steer, true); MI.top = Math.max(MI.top, MI.v);
  prAt(S, MI.s, MI.th, D.R - (D.lie ? 0.3 : 0.38), g.position); prOrient(g, ph.fr, MI.th, D.lie); poseSwimmer(m, "free", D.pose, tWorld, dt); prRing(MI, ph.fr);
  if (Math.random() < dt * MI.v * 0.8) splash(g.position.x, g.position.y - 0.1, g.position.z, 3, 0.6, 0.8);
  for (const it of MI.items) if (it.isSprite && it.visible && Math.abs(it.userData.s - MI.s) < 1.0 && Math.abs(it.userData.th - MI.th) < 0.42) { it.visible = false; MI.coins++; try { SFX.coin(); } catch (e) {} qual("+🪙", "#e0a020"); }
  if (ph.off < 0.18 && MI.v > 6 && (MI.goodT = (MI.goodT || 0) + dt) > 1.2) { MI.goodT = -2; qual("Perfect line! 🚀", "#2fae6a"); } else if (ph.off > 0.5) MI.goodT = 0;
  prOthers(MI, dt, false);
  if (MI.s >= S.L - 0.05) { MI.fin = 0.001; MI.time = +t.toFixed(2); const fr = {}; prAt(S, S.L, 0, 0, _e, fr); MI.vel = fr.t.clone().setY(0).normalize().multiplyScalar(Math.min(3.5, MI.v)); MI.vy = 1.5;
    const p = g.position; splash(p.x, 0.3, p.z, 50 + MI.v * 8, 3.5, 4 + MI.v * 0.2); ripple(p.x, 0.05, p.z, 2.4); try { SFX.bigSplash(); } catch (e) {} g.quaternion.identity(); g.rotation.y = Math.atan2(MI.vel.x, MI.vel.z); }
  MI.hud = `${RIDES[MI.id].emoji} ${(MI.v * 3.6).toFixed(0)} km/h · 🪙 ${MI.coins} · ⏱ ${t.toFixed(1)} s` + (D.race ? ` · ${prPlace(MI)}` : "");
}
function prRing(MI, fr) { if (!MI.ring) return; const g = MI.me.g; MI.ring.position.copy(g.position); MI.ring.quaternion.copy(g.quaternion); if (!MI.D.raft) MI.ring.rotateX(Math.PI / 2); MI.ring.translateY(MI.D.raft ? -0.25 : 0); }
function prOthers(MI, dt, wait) { const S = MI.slide, D = MI.D;
  for (const o of MI.others) { const g = o.m.g;
    if (o.raftSeat) { g.position.copy(MI.me.g.position); g.quaternion.copy(MI.me.g.quaternion); g.translateX(o.raftSeat * 0.75); g.translateZ(-0.5); if (MI.fin) g.position.y = Math.max(0, g.position.y); poseSwimmer(o.m, "free", MI.fin && MI.fin > 0.6 ? "celebrate" : "tuck", tWorld, dt); continue; }
    if (o.time != null) { o.vel && g.position.addScaledVector(o.vel, dt); o.vel && o.vel.multiplyScalar(1 - dt * 2); g.position.y = 0; poseSwimmer(o.m, "free", "tread", tWorld, dt); continue; }
    if (!wait) { prSlidePhys(o, S, D, dt * o.skill, 0, false); if (o.s >= S.L) { o.time = +MI.t.toFixed(2); const fr = {}; prAt(S, S.L, 0, 0, _e, fr); o.vel = fr.t.clone().setY(0).normalize().multiplyScalar(4); splash(g.position.x, 0.3, g.position.z, 40, 3, 4); } }
    const fr = {}; prAt(S, o.s, o.th + o.off, D.R - 0.38, g.position, fr); prOrient(g, fr, o.th + o.off, false); poseSwimmer(o.m, "free", "tuck", tWorld, dt); }
}
function prPlace(MI) { const ahead = MI.others.filter(o => (o.time != null && (MI.time == null || o.time < MI.time)) || (o.time == null && MI.time == null && o.s > MI.s)).length; return ["1st 🥇", "2nd 🥈", "3rd 🥉"][ahead] || "4th"; }
function prSlideEnd(MI) { if (MI.done) return; const D = MI.D; let line = `⏱ ${MI.time.toFixed(2)} s · top speed ${(MI.top * 3.6).toFixed(0)} km/h · 🪙 ${MI.coins}/10`;
  if (D.race) { MI.others.forEach(o => { if (o.time == null) o.time = +(MI.time + rnd(0.4, 1.6)).toFixed(2); }); const pl = prPlace(MI); line = `${pl} · ` + line + `<div style="font-size:16px;font-weight:600">${MI.others.map(o => `${o.name} ${o.time.toFixed(2)} s`).join(" · ")}</div>`; }
  if (MI.scrapes) line += `<div style="font-size:15px;font-weight:600">😬 Too high ${MI.scrapes}×</div>`;
  if (typeof save !== "undefined" && MI.coins) { save.coins = (save.coins || 0) + MI.coins; persist(); }
  miniEnd(MI, MI.time, line, false); }
// ---------- diving boards and the cliff ----------
function prJumpStart(MI, id) { const C = PR.cfg[id]; Object.assign(MI, { jump: C, ph: "ready", flip: 0, twist: 0, end: 99, vy: 0, vf: 0, pw: 0 }); MI.me.g.position.set(...C.at); MI.me.g.rotation.set(0, C.yaw, 0);
  MI.cam = (pos, look) => { const p = MI.me.g.position, sx = Math.cos(C.yaw), sz = -Math.sin(C.yaw); pos.set(p.x + sx * 7.5 + Math.sin(C.yaw) * 1.5, Math.max(1.6, p.y + 1.2), p.z + sz * 7.5 + Math.cos(C.yaw) * 1.5); look.set(p.x + Math.sin(C.yaw) * 1.2, Math.max(0.4, p.y), p.z + Math.cos(C.yaw) * 1.2); };
  msg(RIDES[id].emoji + " " + RIDES[id].name, 1.8, (C.spring ? "Space when the bar is full to jump high · " : "Space to jump · ") + "in the air hold ↑ to flip, ↓ back-flip, ← → twist · let go to straighten!"); }
function prJumpTick(MI, dt) { const C = MI.jump, m = MI.me, g = m.g, t = MI.t;
  if (MI.ph === "ready") { MI.pw = C.spring ? (Math.sin(Math.max(0, t) * 3.2 - Math.PI / 2) + 1) / 2 : 0.6; g.position.set(C.at[0], C.at[1] + (C.spring ? MI.pw * 0.18 : 0), C.at[2]); poseSwimmer(m, "free", "ready", tWorld, dt); const b = C.h > 2 ? PR.b3 : C.h > 0.5 && C.spring ? PR.b1 : null; if (b) b.rotation.x = MI.pw * 0.04;
    MI.hud = C.spring ? `🤸 bounce ${"▮".repeat(Math.round(MI.pw * 8))}${"▯".repeat(8 - Math.round(MI.pw * 8))} — Space!` : "🧗 Space to jump!"; if (t > 12) prJumpGo(MI); return; }
  if (MI.ph === "air") { const tuck = held.B || held.duck; MI.flipV = held.B ? 9 : held.duck ? -8 : MI.flipV * Math.pow(0.15, dt) + 0.5 * dt; MI.flip += MI.flipV * dt;
    if (held.L || held.R) MI.twist += (held.L ? 1 : -1) * 8 * dt; MI.vy -= 9.8 * dt; g.position.y += MI.vy * dt; g.position.x += Math.sin(C.yaw) * MI.vf * dt; g.position.z += Math.cos(C.yaw) * MI.vf * dt;
    _q1.setFromAxisAngle(_UP, C.yaw); _q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), MI.flip); _q1.multiply(_q2); _q2.setFromAxisAngle(_UP, MI.twist); _q1.multiply(_q2); g.quaternion.copy(_q1);
    poseSwimmer(m, "free", tuck ? "tuck" : "straight", tWorld, dt); g.position.y += 0;
    const som = Math.floor((Math.abs(MI.flip) + 0.6) / TAU), tw = Math.floor((Math.abs(MI.twist) + 0.6) / TAU); MI.hud = `🤸 ${som ? som + " flip" + (som > 1 ? "s" : "") : ""}${tw ? " · " + tw + " twist" + (tw > 1 ? "s" : "") : ""}` || "🤸";
    if (g.position.y <= 0.15) prEntry(MI); return; }
  if (MI.ph === "water") { MI.wt += dt; g.position.y = MI.wt < 0.5 ? -MI.wt * 1.4 : Math.min(0, -0.7 + (MI.wt - 0.5) * 1.2); if (MI.wt > 0.4) { g.quaternion.identity(); g.rotation.y = C.yaw + Math.PI; } poseSwimmer(m, "free", MI.wt > 0.9 ? (MI.clean ? "celebrate" : "tread") : "tuck", tWorld, dt); if (MI.wt > 2.2) prJumpEnd(MI); }
}
function prJumpGo(MI) { const C = MI.jump; MI.ph = "air"; MI.vy = C.spring ? 2.4 + MI.pw * 4.2 : 3.2; MI.vf = C.fwd; MI.flipV = 0; MI.pwUsed = MI.pw; try { SFX.splash(0.3); } catch (e) {} if (C.spring) qual(MI.pw > 0.85 ? "BIG BOUNCE! 💪" : MI.pw > 0.5 ? "Good bounce" : "Small bounce", MI.pw > 0.85 ? "#2fae6a" : "#e0a020"); }
function prEntry(MI) { const g = MI.me.g, p = g.position, up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion);
  const head = up.y < -0.72, feet = up.y > 0.72; MI.clean = head || feet; MI.ph = "water"; MI.wt = 0;
  const som = Math.floor((Math.abs(MI.flip) + 0.6) / TAU), tw = Math.floor((Math.abs(MI.twist) + 0.6) / TAU), H = MI.jump.h + Math.max(0, MI.vy * MI.vy / 20);
  const q = head ? 1 : feet ? 0.7 : 0.25, pts = Math.round((10 + som * 18 + tw * 12) * q * (1 + MI.jump.h * 0.12) + (MI.pwUsed || 0) * 6);
  const big = !MI.clean ? 110 : head ? 18 : 45; splash(p.x, 0.2, p.z, big, MI.clean ? 2.4 : 4.5, MI.clean ? 3 : 6); ripple(p.x, 0.05, p.z, MI.clean ? 1.2 : 3.2); try { MI.clean ? SFX.splash(0.5) : SFX.bigSplash(); } catch (e) {}
  MI.score = pts; MI.line = `${head ? "🎯 Clean head-first entry!" : feet ? "✏️ Pencil jump (feet first)" : "💥 SPLAT! Belly flop"} · ${som} flip${som === 1 ? "" : "s"} · ${tw} twist${tw === 1 ? "" : "s"}`;
  msg(head ? "CLEAN ENTRY! 🎯" : feet ? "FEET FIRST ✏️" : "SPLAT! 💥", 1.1, `${pts} points`); if (!MI.clean) { const PK = parkSave(); PK.flops = (PK.flops || 0) + 1; persist(); } if (!MI.clean && H > 4) award("park_splash"); }
function prJumpEnd(MI) { if (MI.done) return; miniEnd(MI, MI.score, `${MI.score} points<div style="font-size:16px;font-weight:600">${MI.line}</div>`, true); }
// ---------- ticks, input, camera ----------
{ const _mt = miniTick; miniTick = function (dt) { _mt(dt); const MI = PARK.mini; if (!MI || MI.done) return;
    if (MI.slide) prSlideTick(MI, dt); else if (MI.jump) prJumpTick(MI, dt);
    else if (MI.id === "waves") MI.me.g.position.y = 0.1 + prWaveH(MI.me.g.position.x, MI.me.g.position.z);
    else if (MI.id === "river" && MI.ring) { const p = MI.me.g.position; p.y = 0.12 + Math.sin(tWorld * 1.6) * 0.05; MI.ring.position.set(p.x, 0.18 + Math.sin(tWorld * 1.6) * 0.05, p.z); } }; }
{ const _mi = miniInput; miniInput = function (a) { const MI = PARK.mini; if (MI && (MI.slide || MI.jump)) { if (MI.jump && MI.ph === "ready" && MI.t >= 0 && (a === "act" || a === "B")) prJumpGo(MI); return; } return _mi(a); }; }
// camera: the park follows you while walking and riding; drag / scroll / pinch move it (same controls as everywhere else)
if (typeof CAM_PLACES !== "undefined") CAM_PLACES.park = 1;
const _prV = new THREE.Vector3(), _prL = new THREE.Vector3(), _prT = new THREE.Vector3();
{ const _uc = updateCamera; updateCamera = function (dt) {
    const MI = state === "ride" && PARK.mini; if (!MI || !MI.cam || MI.done) { PR.camInit = false; return _uc(dt); }
    MI.cam(_prV, _prL); const C = CAMF; if (C.keyRot && !$("seaMsg").classList.contains("on")) C.yaw += C.keyRot * dt * 1.8;
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = pads && [...pads].find(x => x); if (gp) { const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0; if (Math.abs(ax) > 0.2) C.yaw -= ax * dt * 2.2; if (Math.abs(ay) > 0.2) C.pitch += ay * dt * 1.5; camClamp(); }
    _prT.copy(_prV).sub(_prL); const len = Math.max(0.5, _prT.length()), dist = len * C.zoom, yaw = Math.atan2(_prT.x, _prT.z) + C.yaw, el = clamp(Math.asin(clamp(_prT.y / len, -1, 1)) + C.pitch, 0.02, 1.45);
    _prV.set(_prL.x + Math.sin(yaw) * Math.cos(el) * dist, _prL.y + Math.sin(el) * dist, _prL.z + Math.cos(yaw) * Math.cos(el) * dist);
    if (!PR.camInit) { camera.position.copy(_prV); PR.camInit = true; } else camera.position.lerp(_prV, 1 - Math.exp(-dt * 6)); camera.lookAt(_prL);
    const changed = Math.abs(C.yaw) > 0.01 || Math.abs(C.pitch) > 0.01 || Math.abs(C.zoom - 1) > 0.01; if (typeof camResetBtn !== "undefined") camResetBtn.style.display = changed ? "" : "none"; }; }
window.__pr = PR;
