// Air and rhythm matter:
// - run out of air and you STOP: pop up gasping, hold on for a moment, then carry on (Easy: shorter stop). Careless rivals sometimes do it too.
// - a clear warning first: the air bar flashes, a gasp sound, and a BREATHE! prompt that grows as the air runs out.
// - a rhythm meter shows how on-beat your last strokes were (on the beat 1.0 · close 0.7 · off 0.35).
const GASP_T = { easy: 1.2, normal: 2.0, hard: 2.6 };
const AR = {};
const airWarn = () => { let e = document.getElementById("airWarn"); if (!e) { e = document.createElement("div"); e.id = "airWarn"; e.style.cssText = "position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);font-weight:900;color:#fff;text-shadow:0 3px 0 #1a6ad8,0 0 18px #2f8fe0;z-index:7;pointer-events:none;display:none;white-space:nowrap"; document.body.appendChild(e); } return e; };
const rhyMeter = () => { let e = document.getElementById("rhyMeter"); if (!e) { e = document.createElement("div"); e.id = "rhyMeter"; e.style.cssText = "position:absolute;left:8px;right:8px;bottom:3px;height:7px;border-radius:4px;background:#0002;overflow:hidden"; e.innerHTML = "<i style='display:block;height:100%;width:0;background:linear-gradient(90deg,#e8453c,#ffd23a,#3fd07a);transition:width .2s'></i>"; const r = document.getElementById("rhythm"); if (r) r.appendChild(e); } return e; };
const breathes = stroke => !!STROKES[stroke] && breathN(STROKES[stroke]) > 0;
// strokes don't count while you're gasping; every stroke feeds the rhythm meter
const _cs = commitStroke;
commitStroke = function (q, st, md, sym, mul) {
  if (P && P.gaspT > 0) return;
  if (P) { const v = q === "perfect" ? 1 : q === "good" ? 0.7 : 0.35; P.rhy = P.rhy == null ? v : P.rhy * 0.7 + v * 0.3; }
  return _cs.apply(this, arguments);
};
const _usp2 = updateSwimmerPool;
updateSwimmerPool = function (e, dt) {
  const prev = e.st, swimRace = race && (race.kind === "pool" || race.kind === "relay") && !race.train;
  // already gasping: no forward drive
  if (e.isMe && P && P.gaspT > 0) { e.v *= Math.exp(-dt * 5); P.pushQ = 0; }
  if (!e.isMe && e.gaspT > 0) e.v *= Math.exp(-dt * 5);
  _usp2(e, dt);
  if (!swimRace || e.st !== "swim") return;
  const stroke = race.laps[Math.min(e.lap, race.laps.length - 1)], m = e.model;
  if (e.isMe) {
    if (P.gaspT > 0) { P.gaspT -= dt; e.v = Math.min(e.v, 0.15); poseSwimmer(m, stroke, "tread", tWorld, dt); m.g.position.y = 0.05 + Math.sin(tWorld * 6) * 0.04;
      if (P.gaspT <= 0) { P.air = 0.75; P.breathDue = false; msg("🫧 OK — go!", 0.7, ""); } return; }
    if (breathes(stroke) && P.air <= 0 && P.started) {
      P.gaspT = GASP_T[save.diff] || 2; P.gasps = (P.gasps || 0) + 1; if (P.uw) { P.uw.done = true; P.duck = 0; }
      msg("😮‍💨 OUT OF AIR!", 1.6, "You have to stop and catch your breath — breathe earlier next time!"); try { SFX.bad(); SFX.breath(); } catch (x) {}
    }
  } else {
    if (e.gaspT > 0) { e.gaspT -= dt; e.v = Math.min(e.v, 0.15); poseSwimmer(m, stroke, "tread", tWorld, dt); m.g.position.y = 0.05; return; }
    const fresh = prev !== "swim";
    if (fresh) e.gaspAt = breathes(stroke) && Math.random() < 0.02 * (CARELESS[e.pers] || 1) ? e.dist + rnd(6, 20) : null;
    if (e.gaspAt && e.dist >= e.gaspAt) { e.gaspAt = null; e.gaspT = rnd(1.2, 2.2); e.gasps = (e.gasps || 0) + 1; if (typeof emote === "function") { emote("😮‍💨", m); } }
  }
};
// warnings + meter, every frame in a race
function arTick(dt) {
  const w = airWarn(); if (state !== "race" || !race || !P || !race.me || !race.laps || paused || !(race.kind === "pool" || race.kind === "relay") || race.train) { w.style.display = "none"; return; }
  const me = race.me, stroke = race.laps[Math.min(me.lap, race.laps.length - 1)], swim = me.st === "swim" && P.started && me.time == null;
  const low = swim && breathes(stroke) && P.air < 0.32 && !(P.gaspT > 0);
  const bar = document.getElementById("mAir"); if (bar) bar.style.opacity = low ? (Math.sin(tWorld * 14) > 0 ? 1 : 0.35) : 1;
  if (low) { const k = 1 - P.air / 0.32; w.style.display = ""; w.style.fontSize = (26 + k * 30) + "px"; w.textContent = "🫧 BREATHE!" + (document.body.classList.contains("touch") ? "" : " (Space)");
    if (!AR.warned && P.air < 0.2) { AR.warned = true; try { SFX.breath(); } catch (x) {} } }
  else { w.style.display = P.gaspT > 0 ? "" : "none"; if (P.gaspT > 0) { w.style.fontSize = "34px"; w.textContent = "😮‍💨 catching your breath… " + P.gaspT.toFixed(1); } if (P.air > 0.5) AR.warned = false; }
  // Flow you can see: glowing bar, bubble trail behind you, and a FLOW! cue
  const fl = document.getElementById("mFlow"), f = P.flow || 0; if (fl) fl.style.boxShadow = f > 0.6 ? `0 0 ${6 + f * 14}px rgba(255,79,216,${0.4 + f * 0.5})` : "";
  if (swim && f > 0.55 && race.me.model && Math.random() < f * dt * 26) { const p = race.me.model.g.position, bk = race.me.fwd || ((race.me.lap % 2) ? -1 : 1); splash(p.x + rnd(-0.25, 0.25), 0.05, p.z - bk * rnd(0.8, 1.6), 3, 0.8, 1.2); }
  if (f > 0.85 && !AR.flowOn) { AR.flowOn = true; msg("🔥 FLOW!", 0.9, "you're flying — keep the rhythm!"); try { SFX.perfect(); } catch (x) {} } else if (f < 0.5) AR.flowOn = false;
  const rm = rhyMeter(); rm.firstElementChild.style.width = ((P.rhy == null ? 0 : P.rhy) * 100) + "%"; rm.title = "Rhythm";
}
{ const _st3 = step; step = function (dt) { _st3(dt); arTick(dt); }; }
window.__ar = AR;
// the breath key is always on screen while you swim a stroke that needs air; it pulses when a breath is due
function breathKeyTick() {
  let el = document.getElementById("breathKey"); const r = document.getElementById("rhythm"); if (!r) return;
  if (!el) { el = document.createElement("div"); el.id = "breathKey"; el.style.cssText = "position:absolute;right:8px;top:6px;font-weight:900;font-size:14px;background:#e8f7ff;border-radius:10px;padding:3px 8px;color:#1a6ad8"; r.appendChild(el); }
  const ok = state === "race" && race && race.me && race.laps && P && (race.kind === "pool" || race.kind === "relay" || race.kind === "train") && breathes(race.laps[Math.min(race.me.lap, race.laps.length - 1)]);
  el.style.display = ok ? "" : "none"; if (!ok) return;
  el.textContent = document.body.classList.contains("touch") ? "🫧 tap 🫧 to breathe" : "🫧 Space = breathe";
  el.style.transform = P.breathDue ? `scale(${1.1 + Math.sin(tWorld * 10) * 0.08})` : "scale(1)"; el.style.background = P.breathDue ? "#2fb8a0" : "#e8f7ff"; el.style.color = P.breathDue ? "#fff" : "#1a6ad8";
}
{ const _stBK = step; step = function (dt) { _stBK(dt); breathKeyTick(); }; }
