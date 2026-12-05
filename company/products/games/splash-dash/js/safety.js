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
window.__safe = SAFE;
