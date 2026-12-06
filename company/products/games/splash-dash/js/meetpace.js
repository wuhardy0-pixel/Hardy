// Meet pace. "Real meet" (default): every event and heat is swum in the pool; your own age group at real pace with long calls
// and breaks between heats (time to walk around, buy snacks, warm up, chat, get nervous); other age groups swim too, sped up.
// A 1×/2×/4× toggle and "To my event" for impatient swimmers; "Fast meet" (season setup) brings back the old quick mode.
// Announcements and toasts queue so each stays up long enough to read.
const PACE = { userSpeed: 1 };
const fastMeet = () => !!sea().fastMeet;
{ const _sm = startMeet; startMeet = function () { const r = _sm.apply(this, arguments); if (MEET) { MEET.quick = fastMeet(); PACE.userSpeed = fastMeet() ? 2 : 1; MEET.speed = PACE.userSpeed; } return r; }; }
function nearMine(M2, i) { const nx = M2.program.findIndex((e, k) => k >= M2.cur && e.mine); return nx >= 0 && nx - i <= 2 && nx >= i; }
{ const _umP = updateMeet; updateMeet = function (dt) {
    const M2 = MEET;
    if (M2 && M2.program && !M2.quick) { const ev = M2.program[M2.cur];
      if (ev) { const own = ev.group === M2.G && ev.sex === (typeof mySex === "function" ? mySex() : ev.sex), close = nearMine(M2, M2.cur), watch = own || close || ev.mine;
        const auto = watch ? 1 : 4; M2.speed = PACE.userSpeed * auto; M2.autoK = auto;
        M2.callLen = ev.mine ? 22 : own ? 16 : 10; M2.gapA = watch ? 8 : 4; M2.gapB = watch ? 22 : 8; M2.resLen = watch ? 9 : 5; } }
    else if (M2) { M2.callLen = 8; M2.gapA = 4; M2.gapB = 8; M2.resLen = 6; }
    return _umP(dt); }; }
{ const _mhP = meetHUD; meetHUD = function (ev, nm) { _mhP(ev, nm); const M2 = MEET, b = $("mtSpeed"); if (!M2 || !b) return;
    b.textContent = `⏩ ${PACE.userSpeed}×${M2.autoK > 1 ? " (other age group: faster)" : ""}`; b.onclick = () => { PACE.userSpeed = PACE.userSpeed >= 4 ? 1 : PACE.userSpeed * 2; };
    const q = $("mtQuick"); if (q) { q.textContent = M2.quick ? "⚡ fast meet" : "🏊 real meet"; q.onclick = () => { M2.quick = !M2.quick; }; }
    const top = $("mtTop"); if (top && !top.querySelector(".mclock")) top.insertAdjacentHTML("afterbegin", `<span class="mclock" style="margin-right:6px">🕒 ${meetClock(M2.t)}</span>`); }; }
const meetClock = t => { const m = 9 * 60 + Math.floor(t / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} am`; };
// "Fast meet" choice in season setup
if (typeof setupRows === "function") { const _sr = setupRows; setupRows = function (S) { return _sr(S) + `<p style="font-weight:800;margin:10px 0 4px">Meet pace</p><div class="row" style="justify-content:center;gap:6px"><button data-mp="0" style="font-size:15px;${!S.fastMeet ? "outline:3px solid var(--accent)" : ""}">🏊 Real meet (time to explore)</button><button data-mp="1" style="font-size:15px;${S.fastMeet ? "outline:3px solid var(--accent)" : ""}">⚡ Fast meet</button></div>`; };
  const _ws = wireSetup; wireSetup = function (root, S) { _ws(root, S); root.querySelectorAll("[data-mp]").forEach(b => b.onclick = () => { S.fastMeet = b.dataset.mp === "1"; persist(); root.querySelectorAll("[data-mp]").forEach(x => x.style.outline = x === b ? "3px solid var(--accent)" : ""); }); }; }
// readable announcements: queued, each shown for its whole 4.5 s banner
const ANNQ = { q: [], t: 0, last: "" };
{ const _an = announce; announce = function (txt) { if (simMode) return _an(txt); if (txt === ANNQ.last || ANNQ.q.includes(txt)) return; ANNQ.q.push(txt); if (ANNQ.q.length > 4) ANNQ.q.splice(0, ANNQ.q.length - 4); ANNQ.show = _an; }; }
// toasts queue too (each at least 2.8 s)
const TOASTQ = { q: [], t: 0 };
{ const _to = toast; toast = function (t) { if (simMode) return _to(t); if (TOASTQ.q.includes(t)) return; TOASTQ.q.push(t); if (TOASTQ.q.length > 4) TOASTQ.q.shift(); TOASTQ.show = _to; }; }
function queuesTick(dt) {
  ANNQ.t -= dt; if (ANNQ.t <= 0 && ANNQ.q.length && ANNQ.show) { const t = ANNQ.q.shift(); ANNQ.last = t; ANNQ.show(t); ANNQ.t = 4.6; } else if (ANNQ.t <= -2) ANNQ.last = "";
  TOASTQ.t -= dt; if (TOASTQ.t <= 0 && TOASTQ.q.length && TOASTQ.show) { const t = TOASTQ.q.shift(); TOASTQ.show(t); toastT = 2.8; TOASTQ.t = 2.8; }
}
{ const _stQ = step; step = function (dt) { _stQ(dt); queuesTick(dt); }; }
window.__pace = { PACE, ANNQ, TOASTQ };
