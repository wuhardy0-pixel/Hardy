// Race feel for pool races (meets, career, quick races):
// pacing against a target split, streamline underwater kicks with the 15 m rule, a timed lunge finish,
// a meet-record line on the water, TV cameras (overhead, underwater, auto-broadcast) and a slow-motion finish replay.
const RF = { buf: [], rec: 0 };
RF.on = () => race && race.kind === "pool" && race.laps && !race.wild && !race.train && race.sw;
// ---------- 15 m buoys on every lane rope ----------
{ const g = new THREE.Group(); pool.add(g); const mat = toon(0xff3a2a), geo = new THREE.SphereGeometry(0.13, 10, 8);
  for (let i = 0; i <= LANES; i++) { const x = -POOL_W / 2 + i * LANE_W; for (const z of [15, POOL_LEN - 15]) { const b = new THREE.Mesh(geo, mat); b.position.set(x, 0.12, z); g.add(b); } }
  RF.buoys = g; }
// ---------- record line ----------
{ const line = new THREE.Mesh(new THREE.BoxGeometry(POOL_W, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, toneMapped: false })); line.visible = false; pool.add(line); RF.line = line;
  RF.lblC = document.createElement("canvas"); RF.lblC.width = 256; RF.lblC.height = 48; RF.lblT = new THREE.CanvasTexture(RF.lblC);
  const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: RF.lblT, transparent: true, depthTest: false })); lbl.scale.set(3.2, 0.6, 1); line.add(lbl); lbl.position.set(-POOL_W / 2 - 1.8, 0.5, 0); }
function rfTargets() {
  const d = race.def, total = race.total, recs = typeof sea === "function" && sea().recs;
  let target = null, tName = "";
  if (d.mySeed) { target = d.mySeed; tName = "seed"; } else if (save.best && save.best[d.id]) { target = save.best[d.id]; tName = "PB"; }
  else { const r = recordFor(race.laps, d.meet || 0); target = d.seasonMeet ? r.club / Math.max(0.4, d.ageK || 1) : r.meet; tName = d.seasonMeet ? "club record" : "meet record"; }
  let rec = null, rName = "MEET RECORD";
  if (d.seasonMeet && d.ev && recs && typeof recKey === "function") rec = recs[recKey(d.ev)];
  if (!rec) { const r = recordFor(race.laps, d.meet || 0); if (d.seasonMeet) rec = target * 0.93; else { rec = r.world; rName = "WORLD RECORD"; } }
  race.rf = { target, tName, rec, rName, total, lastSplit: 0, warnLap: -1, hintLunge: false };
  const g = RF.lblC.getContext("2d"); g.clearRect(0, 0, 256, 48); g.fillStyle = "rgba(20,20,20,.75)"; g.fillRect(0, 0, 256, 48); g.fillStyle = "#ffd23a"; g.font = "bold 22px Trebuchet MS"; g.textAlign = "center"; g.fillText(rName + " " + fmtT(rec), 128, 32); RF.lblT.needsUpdate = true;
}
const tgtAt = d => race.rf.target * d / race.rf.total;
// ---------- HUD bits ----------
function rfEl(id, css) { let e = document.getElementById(id); if (!e) { e = document.createElement("div"); e.id = id; e.style.cssText = css; document.body.appendChild(e); } return e; }
const paceBox = () => rfEl("paceBox", "position:fixed;left:50%;top:84px;transform:translateX(-50%);background:rgba(255,255,255,.88);border-radius:12px;padding:3px 12px;font-weight:800;font-size:15px;z-index:6;display:none;white-space:nowrap");
const splitBan = () => rfEl("splitBan", "position:fixed;left:50%;top:118px;transform:translateX(-50%);background:#0b1a3a;color:#ffd23a;border-radius:10px;padding:5px 14px;font:bold 17px 'Courier New',monospace;z-index:6;display:none;white-space:nowrap");
const uwTint = () => rfEl("uwTint", "position:fixed;inset:0;background:radial-gradient(ellipse at center,rgba(40,140,220,.12),rgba(10,60,140,.45));pointer-events:none;z-index:2;display:none");
const rpTag = () => rfEl("rpTag", "position:fixed;left:16px;top:16px;background:#e8453c;color:#fff;border-radius:10px;padding:6px 14px;font-weight:900;font-size:20px;z-index:9;display:none");
let splitT = 0;
function rfHUD(dt) {
  const pb = paceBox(), on = state === "race" && RF.on() && race.rf && race.me && race.T > 0.5 && race.me.time == null && !race.rp;
  pb.style.display = on ? "" : "none"; if (splitT > 0 && (splitT -= dt) <= 0) splitBan().style.display = "none";
  if (!on) return;
  const me = race.me, d = Math.max(0.1, Math.min(race.total, me.dist)), delta = race.T - tgtAt(d), left = 1 - d / race.total;
  let warn = "";
  if (P.stam < left - 0.22 && left > 0.25) warn = " · <span style='color:#e8453c'>⚠️ too fast — you'll fade!</span>";
  else if (left < 0.3 && P.stam > 0.45) warn = " · <span style='color:#2fae6a'>💨 energy left — sprint!</span>";
  pb.innerHTML = `${delta <= 0 ? "▲" : "▼"} <span style="color:${delta <= 0 ? "#2fae6a" : "#e8453c"}">${Math.abs(delta).toFixed(1)} s ${delta <= 0 ? "ahead of" : "behind"}</span> your ${race.rf.tName} pace${warn}`;
}
function rfSplit(e) {
  const n = e.splits.length, t = e.splits[n - 1], d = Math.min(race.total, n * POOL_LEN), lapT = t - (n > 1 ? e.splits[n - 2] : 0), delta = t - tgtAt(d);
  const sb = splitBan(); sb.innerHTML = `${d} m &nbsp;${fmtT(t)} &nbsp;(lap ${lapT.toFixed(2)}) &nbsp;<span style="color:${delta <= 0 ? "#7dff8a" : "#ff6a5a"}">${delta <= 0 ? "−" : "+"}${Math.abs(delta).toFixed(2)}</span> vs ${race.rf.tName}`;
  sb.style.display = ""; splitT = 2.4;
}
// ---------- underwater streamline (hold ↓ after the dive and every turn; up before the 15 m buoys) ----------
const _usp = updateSwimmerPool;
updateSwimmerPool = function (e, dt) {
  const prev = e.st, ns = e.splits ? e.splits.length : 0; _usp(e, dt); if (!RF.on()) return;
  const fresh = (prev === "dive" || prev === "flip" || prev === "touch") && e.st === "swim";
  if (e.isMe) {
    if (race.rf && e.splits && e.splits.length > ns) rfSplit(e);
    if (fresh) { P.uw = { on: !!held.duck, done: false, best: 0 }; if (!save.hintUW && !simMode) { save.hintUW = true; persist(); msg("🌊 Hold ↓ to streamline underwater!", 2.4, "Dolphin-kick fast, then let go before the red 15 m buoys"); } }
    const U = P.uw; if (!U || U.done || e.st !== "swim") return;
    const x = e.dist - e.lap * POOL_LEN;
    if (U.on && held.duck) {
      const uwV = (2.05 + save.stats.tec * 0.025) * (1 - x / 45);
      e.v += (uwV - e.v) * Math.min(1, dt * 2.5); P.pushQ = 0; P.duck = 0.08; P.air = Math.max(0, P.air - 0.05 * dt);
      if (x >= 15) { U.done = true; P.duck = 0; if (save.diff === "easy") { qual("15 m! Up you come 🫧", "#e0a020"); } else foul("Stayed underwater past 15 m"); }
    } else if (U.on) {   // let go = breakout
      U.done = true; P.duck = 0;
      if (x >= 8.5 && x < 15) { qual("PERFECT BREAKOUT!", "#2fae6a"); e.v += 0.22; SFX.perfect(); } else if (x < 4) qual("Early breakout", "#2f8fe0"); else qual("BREAKOUT!", "#2f8fe0");
    } else if (x > 3) U.done = true;
  } else {
    if (fresh) e.uwTo = e.dist + rnd(4, 10);
    if (e.uwTo && e.st === "swim" && e.dist < e.uwTo) e.model.g.position.y = -0.42;
  }
};
// ---------- input: start streamline with ↓, lunge at the finish, TV cameras ----------
const _ri = raceInput;
raceInput = function (a) {
  if (RF.on() && P && P.started && race.me.st === "swim") {
    const me = race.me;
    if (a === "duck" && P.uw && !P.uw.done && me.dist - me.lap * POOL_LEN < 3) { P.uw.on = true; return; }
    if (a === "act" && !P.lunged) { const W = wallInfo(me); if (W.end && !W.two && W.w <= 0.95 && race.kind !== "relay") { lunge(me, W.w); return; } }
  }
  return _ri(a);
};
function lunge(me, w) {
  P.lunged = true;
  if (w >= 0.22 && w <= 0.95) { qual("PERFECT LUNGE!", "#2fae6a"); me.dist += 0.2; me.v += 0.4; try { SFX.perfect(); } catch (e) {} }
  else qual("LUNGE!", "#2f8fe0");
}
const CAMS = ["chase", "tv", "over", "under", "auto"], CAM_NAME = { chase: "🎥 Chase camera", tv: "📺 TV side camera", over: "🚁 Overhead camera", under: "🤿 Underwater camera", auto: "📡 Broadcast (auto cuts)" };
const _press = press;
press = function (a) { if (a === "cam" && state === "race" && RF.on()) { camMode = CAMS[(CAMS.indexOf(camMode) + 1) % CAMS.length]; toast(CAM_NAME[camMode] + " · C to change"); return; } return _press(a); };
const _rfCam = updateCamera;
const rfV = new THREE.Vector3(), rfL = new THREE.Vector3();
updateCamera = function (dt) {
  uwTint().style.display = "none";
  if (state === "race" && race && race.rp) return rpCam(dt);
  if (!(state === "race" && RF.on() && race.me && race.T > 0 && race.phase !== "done")) return _rfCam(dt);
  let mode = camMode;
  if (mode === "auto") { const left = race.total - race.me.dist; mode = left < 7 ? "finish" : ["tv", "over", "under", "tv"][Math.floor(race.T / 6) % 4]; }
  if (mode === "chase" || mode === "tv") return _rfCam(dt);
  const p = race.me.model.g.position, f = race.me.fwd || ((race.me.lap % 2) ? -1 : 1);
  if (mode === "over") { rfV.set(0, 24, p.z - 0.5 * f); rfL.set(0, 0, p.z + 0.5 * f); }
  else if (mode === "under") { rfV.set(p.x + 1.9, -0.75, p.z - 2.4 * f); rfL.set(p.x, -0.3, p.z + 1.2 * f); uwTint().style.display = ""; }
  else { const wz = (race.laps.length % 2) ? POOL_LEN : 0; rfV.set(p.x + 4, 1.6, wz + (wz ? 3.2 : -3.2)); rfL.set(p.x, 0, p.z); }
  camera.position.lerp(rfV, 1 - Math.exp(-dt * (mode === "under" ? 6 : 3))); camera.lookAt(rfL);
};
// ---------- record line, pace HUD, replay buffer ----------
function rfTick(dt) {
  const ok = state === "race" && RF.on();
  RF.line.visible = !!(ok && race.rf && race.T > 0 && race.phase !== "done" && !race.rp);
  if (!ok) { rfHUD(dt); return; }
  if (!race.rf && race.me) rfTargets();
  if (RF.line.visible) { const d = Math.min(race.total, race.total * race.T / race.rf.rec), lap = Math.min(race.laps.length - 1, Math.floor(d / POOL_LEN)), s = d - lap * POOL_LEN; RF.line.position.set(0, 0.05, lap % 2 ? POOL_LEN - s : s); }
  rfHUD(dt);
  // ring buffer of everyone's position for the finish replay (not for relays)
  if (!race.rp && !paused && race.kind !== "relay" && !simMode) {
    const fr = { T: race.T, s: race.sw.map(e => { const g = e.model.g; return [g.position.x, g.position.y, g.position.z, g.rotation.y, e.time != null ? 1 : 0, race.laps[Math.min(e.lap, race.laps.length - 1)]]; }) };
    if (!race.rpFrozen) { RF.buf.push(fr); while (RF.buf.length && RF.buf[0].T < race.T - 5) RF.buf.shift(); }
    const first = race.sw.filter(e => e.time != null).sort((a, b) => a.time - b.time)[0];
    if (first && !race.rpFrozen) { const me = race.me, endT = Math.max(first.time, me.time != null && me.time - first.time < 1.6 ? me.time : 0) + 0.7; if (race.T >= endT || (me.time == null && race.T - first.time > 1.6)) { race.rpFrozen = true; race.rpBuf = RF.buf.filter(f => f.T >= first.time - 1.8); } }
  }
}
{ const _st = step; step = function (dt) { _st(dt); rfTick(dt); if (race && race.rp) rpTick(dt); }; }
// ---------- slow-motion finish replay before the results ----------
const _er = endRace;
endRace = function () {
  if (race && !race.ended && !simMode && RF.on() && race.rpBuf && race.rpBuf.length > 20 && !race.rpDone) {
    race.rpDone = true; race.rp = { i: 0, t: race.rpBuf[0].T }; paused = true; RF.buf = [];
    const tag = rpTag(); tag.innerHTML = "🔁 REPLAY · slow motion <button id='rpSkip' style='margin-left:10px'>Skip ▶</button>"; tag.style.display = "";
    $("rpSkip").onclick = () => rpEnd(); for (const e of race.sw) { e.model.g.visible = true; }
    return;
  }
  return _er();
};
function rpTick(dt) {
  const R = race.rp, B = race.rpBuf; R.t += dt * 0.35; while (R.i < B.length - 1 && B[R.i + 1].T <= R.t) R.i++;
  const fr = B[R.i]; race.sw.forEach((e, k) => { const s = fr.s[k], m = e.model; if (!s) return; m.g.position.set(s[0], s[1], s[2]); m.g.rotation.y = s[3]; m.phase = (m.phase || 0) + dt * 0.35 * Math.PI / STROKES[s[5]].beat; poseSwimmer(m, s[5], s[4] ? "tread" : "swim", tWorld, dt * 0.35); });
  if (R.i >= B.length - 1) rpEnd();
}
function rpEnd() { if (!race || !race.rp) return; race.rp = null; paused = false; rpTag().style.display = "none"; _er(); }
function rpCam(dt) {
  const B = race.rpBuf, fr = B[race.rp.i], wz = (race.laps.length % 2) ? POOL_LEN : 0, lead = fr.s.reduce((a, s) => (wz ? s[2] > a[2] : s[2] < a[2]) ? s : a, fr.s[0]);
  rfV.set(lead[0] + 3.5, 1.3, wz + (wz ? 2.6 : -2.6)); rfL.set(lead[0], 0.1, lead[2]); camera.position.lerp(rfV, 1 - Math.exp(-dt * 5)); camera.lookAt(rfL);
}
window.__rf = RF;
