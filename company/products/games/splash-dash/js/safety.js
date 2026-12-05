// Safety net: one bad frame must never freeze the game. Errors are caught per frame and logged once;
// at a meet, if the world fails or your swimmer is missing, a friendly "Go straight to your race" button appears.
const SAFE = { errs: 0, last: "", shown: false, meetT: 0 };
function safeNote(e) { SAFE.errs++; const m = (e && e.message) || String(e); if (m !== SAFE.last) { SAFE.last = m; console.error("[Splash Dash]", e); } }
{ const _s = step; step = function (dt) { try { _s(dt); } catch (e) { safeNote(e); if (typeof state !== "undefined" && state === "meet") SAFE.meetBad = true; } safeMeetWatch(dt); }; }
{ const _c = updateCamera; updateCamera = function (dt) { try { _c(dt); } catch (e) { safeNote(e); } }; }
function safeBtn() {
  let b = document.getElementById("safeRace"); if (b) return b;
  b = document.createElement("button"); b.id = "safeRace"; b.className = "big"; b.textContent = "🏊 Go straight to your race";
  b.style.cssText = "position:fixed;left:50%;top:40%;transform:translateX(-50%);z-index:50;display:none;font-size:22px;padding:14px 26px";
  b.onclick = () => { b.style.display = "none"; safeGoRace(); }; document.body.appendChild(b); return b;
}
function safeGoRace() {
  try {
    if (typeof MEET === "undefined" || !MEET || !MEET.program) { startMeet(); }
    const M2 = MEET; M2.checked = true; const ev = M2.program.slice(M2.cur).find(e => e.mine && !e.noShow);
    if (!ev) { endMeet(); return; }
    while (M2.program[M2.cur] !== ev) { try { finishEvent(M2.program[M2.cur], null); } catch (e) {} M2.cur++; }
    M2.phase = "race"; M2.ep = "calls"; M2.et = 0; startMeetRace(ev);
  } catch (e) { safeNote(e); try { go("home"); } catch (x) { location.reload(); } }
}
function safeMeetWatch(dt) {
  if (typeof state === "undefined" || state !== "meet" || typeof MEET === "undefined" || !MEET) { SAFE.meetT = 0; SAFE.meetBad = false; const b = document.getElementById("safeRace"); if (b) b.style.display = "none"; return; }
  SAFE.meetT += dt;
  const missing = typeof meetMe === "undefined" || !meetMe || !meetMe.g || !meetMe.g.parent;
  if ((SAFE.meetBad || (missing && MEET.phase === "walk")) && SAFE.meetT > 3 && !(MEET.phase === "awards")) { const b = safeBtn(); if (b.style.display === "none") b.style.display = ""; }
}
// ---- nobody swims on dry land, nobody is left frozen in the raw rig pose ----
let poseFrame = 0;
const LAND_STATES = { meet: 1, house: 1 }, WATER_MODES = { swim: 1, flip: 1, board: 1 };
// every pose name the rig understands; anything else would fall through to the horizontal swimming body, so it becomes "stand"
const KNOWN_MODES = { stand: 1, wave: 1, celebrate: 1, sad: 1, sit: 1, stretch: 1, look: 1, tread: 1, walk: 1, run: 1, ready: 1, swim: 1, flip: 1, dive: 1, tuck: 1, straight: 1, board: 1 };
const poolRace = () => state === "race" && race && (race.kind === "pool" || race.kind === "relay");
function inWaterAt(m) {
  const p = m.g.position; if (p.y > 0.35) return false;
  if (state === "house") return p.x > 9.8 && p.x < 15.4 && Math.abs(p.z) < 3.7;
  if (Math.abs(p.x) < POOL_W / 2 + 0.1 && p.z > -0.1 && p.z < POOL_LEN + 0.1) return true;
  return typeof SPOTS !== "undefined" && SPOTS.warm && Math.hypot(p.x - SPOTS.warm[0], p.z - SPOTS.warm[2]) < 4.5;
}
{ const _ps = poseSwimmer; poseSwimmer = function (m, stroke, mode, t, dt, extra) {
    if (m) { m._posedAt = poseFrame; if (m.isRig && !KNOWN_MODES[mode]) mode = "stand"; if ((LAND_STATES[state] || poolRace()) && WATER_MODES[mode] && m.g && !inWaterAt(m)) mode = "stand"; }
    return _ps.call(this, m, stroke, mode, t, dt, extra); }; }
{ const _pa = poseAnimal; poseAnimal = function (m) { if (m) m._posedAt = poseFrame; return _pa.apply(this, arguments); }; }
function poseLeftovers(dt) {
  if (!LAND_STATES[state] || typeof models === "undefined") return;
  const pod = typeof MEET !== "undefined" && MEET && MEET.podium || [];
  for (const m of models) { if (!m || !m.g || !m.g.visible || m._posedAt === poseFrame || !m.g.parent || !(m.isRig || m.arms)) continue;
    const i = pod.indexOf(m); try { poseSwimmer(m, "free", i === 0 ? "celebrate" : i > 0 ? "wave" : inWaterAt(m) ? "tread" : "stand", tWorld + i, dt); } catch (e) {} }
}
{ const _s2 = step; step = function (dt) { poseFrame++; _s2(dt); poseLeftovers(dt); }; }
window.__safe = SAFE;
