// In-water feel: a closer chase camera that shows your arms (with a light shake and speed lines at top speed), a splash + sound
// and a small surge on every pull, a wake that grows with speed, kick splashes, bubbles on breaths and underwater kicks,
// and a "nice rhythm" glow when your strokes are evenly timed.
const SFX2 = { kickT: 0, wakeT: 0, glow: 0 };
const swimRace = () => state === "race" && race && race.me && (race.kind === "pool" || race.kind === "relay") && !race.train && race.me.model;
// speed lines overlay
const speedLines = (() => { const d = document.createElement("div"); d.id = "speedLines"; d.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .2s;background:repeating-conic-gradient(from 0deg at 50% 45%, rgba(255,255,255,.0) 0deg 4deg, rgba(255,255,255,.55) 4.4deg 5deg, rgba(255,255,255,0) 5.4deg 11deg);-webkit-mask:radial-gradient(circle at 50% 45%, transparent 38%, #000 75%);mask:radial-gradient(circle at 50% 45%, transparent 38%, #000 75%)"; document.body.appendChild(d); return d; })();
// every pull: splash where the hand goes in, a splashy sound, a little surge
{ const _cs = commitStroke; commitStroke = function (q, st, md, sym, mul) {
    const before = P && P.pushQ; const r = _cs.apply(this, arguments);
    if (swimRace() && P && P.pushQ > (before || 0)) { const me = race.me, p = me.model.g.position, f = me.model.g.rotation.y === 0 ? 1 : -1, side = sym === "R" ? -0.35 : sym === "L" ? 0.35 : 0;
      const good = q === "perfect"; splash(p.x + side, 0.05, p.z + f * 1.1, good ? 16 : 9, good ? 2 : 1.4, good ? 2.6 : 2); ripple(p.x + side, 0, p.z + f * 1.1, good ? 1.1 : 0.8);
      try { SFX.splash(good ? 0.9 : 0.55); } catch (e) {} SFX2.surge = 0.12; }
    return r; }; }
// bubbles when you breathe
{ const _bi = breathIn; breathIn = function () { const r = _bi.apply(this, arguments); if (swimRace()) { const p = race.me.model.g.position; for (let k = 0; k < 3; k++) splash(p.x + rnd(-0.3, 0.3), 0.15, p.z + rnd(-0.2, 0.4), 5, 0.6, 1); } return r; }; }
function swimFxTick(dt) {
  const ok = swimRace() && race.T > 0 && race.me.st === "swim" && race.me.time == null;
  const rp = document.getElementById("rhythm");
  if (!ok) { speedLines.style.opacity = 0; if (rp) rp.style.boxShadow = ""; return; }
  const me = race.me, p = me.model.g.position, f = me.model.g.rotation.y === 0 ? 1 : -1, stroke = race.laps[Math.min(me.lap, race.laps.length - 1)], vT = STROKES[stroke].vTarget * ((race.def.seasonMeet ? race.def.ageK : SPEED_K * CAREER_K) || 1), sp = me.v / Math.max(0.3, vT);
  // kick splashes behind, a wake that grows with speed, bubbles while kicking underwater
  if ((SFX2.kickT -= dt) <= 0) { SFX2.kickT = stroke === "breast" ? 0.5 : 0.13; if (P.duck > 0) splash(p.x + rnd(-0.2, 0.2), -0.2, p.z - f * 0.9, 4, 0.5, 1.2); else splash(p.x + rnd(-0.15, 0.15), 0.05, p.z - f * 1.1, stroke === "breast" ? 6 : 3, 0.8, 1.4); }
  if ((SFX2.wakeT -= dt) <= 0) { SFX2.wakeT = 0.22; ripple(p.x, 0, p.z + f * 0.6, 0.5 + Math.min(1.5, sp) * 0.7); if (sp > 0.7) splash(p.x, 0.05, p.z + f * 0.9, 3 + sp * 4, 0.9, 1.3); }
  // fast: speed lines
  speedLines.style.opacity = sp > 0.95 && camMode !== "under" ? Math.min(0.55, (sp - 0.95) * 1.6) : 0;
  // evenly timed strokes: the rhythm panel glows
  SFX2.glow += ((P.rhy || 0) > 0.88 ? 1 : 0 - SFX2.glow) * Math.min(1, dt * 4); if ((P.rhy || 0) > 0.88) SFX2.glow = Math.min(1, SFX2.glow + dt * 3);
  if (rp) rp.style.boxShadow = SFX2.glow > 0.2 ? `0 0 ${10 + SFX2.glow * 18}px rgba(255,210,58,${0.4 + SFX2.glow * 0.5})` : "";
  if ((P.rhy || 0) > 0.92 && !SFX2.told) { SFX2.told = true; qual("✨ NICE RHYTHM!", "#e0a020"); } else if ((P.rhy || 0) < 0.6) SFX2.told = false;
  SFX2.surge = Math.max(0, (SFX2.surge || 0) - dt);
}
{ const _stF = step; step = function (dt) { _stF(dt); swimFxTick(dt); }; }
// chase camera: behind and a little to the side, lower and closer so you see your arms, with a light shake when fast
const _scV = new THREE.Vector3(), _scL = new THREE.Vector3();
{ const _ucS = updateCamera; updateCamera = function (dt) {
    const free = typeof CAMF !== "undefined" && (Math.abs(CAMF.yaw) > 0.01 || Math.abs(CAMF.pitch) > 0.01 || Math.abs(CAMF.zoom - 1) > 0.01);
    if (!swimRace() || camMode !== "chase" || free || race.T <= 0 || race.phase === "done" || race.rp || !["swim", "flip", "touch", "dive"].includes(race.me.st)) { SFX2.camInit = false; return _ucS(dt); }
    const me = race.me, p = me.model.g.position, f = me.model.g.rotation.y === 0 ? 1 : -1, stroke = race.laps[Math.min(me.lap, race.laps.length - 1)], vT = STROKES[stroke].vTarget * ((race.def.seasonMeet ? race.def.ageK : SPEED_K * CAREER_K) || 1), sp = me.v / Math.max(0.3, vT);
    const surge = (SFX2.surge || 0) * 2.5, shake = sp > 1 ? (sp - 1) * 0.06 : 0;
    const bk = stroke === "back"; _scV.set(p.x + (bk ? 0.9 : 1.35) + Math.sin(tWorld * 31) * shake, (bk ? 3.0 : 1.85) + Math.sin(tWorld * 27) * shake, p.z - f * ((bk ? 2.6 : 4.0) - surge * 0.4)); _scL.set(p.x - 0.1, 0.05, p.z + f * (bk ? 1.6 : 2.6));
    if (!SFX2.camInit) { camera.position.copy(_scV); SFX2.camInit = true; } else camera.position.lerp(_scV, 1 - Math.exp(-dt * 7)); camera.lookAt(_scL);
    camPos.copy(camera.position); camLook.copy(_scL); }; }
window.__swimfx = SFX2;
