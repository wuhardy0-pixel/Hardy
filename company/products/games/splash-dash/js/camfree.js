// Free camera: drag (mouse, either button) or one-finger drag on the 3D view to orbit around you, scroll / pinch to zoom,
// Q / R keys or the gamepad's right stick to rotate, C to cycle preset views while walking, and a ⟲ reset button.
// Walking is relative to the camera (up = away from the camera). Zoom is remembered per place.
const CAMF = { yaw: 0, pitch: 0, zoom: 1, place: null, ptrs: new Map(), drag: null, pinch: null, preset: 0 };
const CAM_PLACES = { house: 1, meet: 1, race: 1, drive: 0 };
const camPlace = () => state === "race" && race ? "race" : state === "ride" ? "park" : state;
function camLoadPlace() { const p = camPlace(); if (p === CAMF.place) return; CAMF.place = p; CAMF.yaw = 0; CAMF.pitch = 0; CAMF.zoom = (save.camZoom && save.camZoom[p]) || 1; }
function camSaveZoom() { save.camZoom = save.camZoom || {}; save.camZoom[CAMF.place] = +CAMF.zoom.toFixed(2); persist(); }
const camActive = () => CAM_PLACES[camPlace()] && !$("seaMsg").classList.contains("on");
const camClamp = () => { CAMF.pitch = Math.max(-0.5, Math.min(1.0, CAMF.pitch)); CAMF.zoom = Math.max(0.45, Math.min(2.4, CAMF.zoom)); };
// ---- pointer / wheel on the 3D canvas only (buttons, joystick and panels never move the camera) ----
{ const cv = renderer.domElement;
  cv.addEventListener("contextmenu", e => { if (camActive()) e.preventDefault(); });
  cv.addEventListener("pointerdown", e => { if (!camActive()) return; CAMF.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    if (CAMF.ptrs.size === 2) { const [a, b] = [...CAMF.ptrs.values()]; CAMF.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: CAMF.zoom }; CAMF.drag = null; }
    else CAMF.drag = { x: e.clientX, y: e.clientY, moved: false }; });
  cv.addEventListener("pointermove", e => { const p = CAMF.ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (CAMF.ptrs.size >= 2 && CAMF.pinch) { const [a, b] = [...CAMF.ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); CAMF.zoom = CAMF.pinch.z * CAMF.pinch.d / Math.max(20, d); CAMF.yaw -= dx * 0.003; camClamp(); return; }
    if (!CAMF.drag) return; if (!CAMF.drag.moved && Math.hypot(e.clientX - CAMF.drag.x, e.clientY - CAMF.drag.y) < 5) return; CAMF.drag.moved = true;
    CAMF.yaw -= dx * 0.006; CAMF.pitch += dy * 0.004; camClamp(); });
  const up = e => { CAMF.ptrs.delete(e.pointerId); if (CAMF.ptrs.size < 2 && CAMF.pinch) { CAMF.pinch = null; camSaveZoom(); } if (!CAMF.ptrs.size) CAMF.drag = null; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { if (!camActive()) return; e.preventDefault(); CAMF.zoom *= Math.exp(e.deltaY * 0.0012); camClamp(); clearTimeout(CAMF.zt); CAMF.zt = setTimeout(camSaveZoom, 400); }, { passive: false });
}
// Q / R rotate (E is the action key here)
addEventListener("keydown", e => { if (!camActive() || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return; const k = (e.key || "").toLowerCase();
  if (k === "q") CAMF.keyRot = 1; else if (k === "r") CAMF.keyRot = -1; });
addEventListener("keyup", e => { const k = (e.key || "").toLowerCase(); if (k === "q" || k === "r") CAMF.keyRot = 0; });
// presets while walking (C): behind, side, overhead, TV
const CAM_PRESETS = [["🎥 Behind", 0, 0, 1], ["↔️ Side", Math.PI / 2, 0.05, 1.1], ["🚁 Overhead", 0, 0.95, 1.5], ["📺 TV", -0.7, -0.12, 1.7]];
{ const _pr = press; press = function (a) {
    if (a === "cam" && (state === "house" || state === "meet")) { CAMF.preset = (CAMF.preset + 1) % CAM_PRESETS.length; const [n, y, p, z] = CAM_PRESETS[CAMF.preset]; CAMF.yaw = y; CAMF.pitch = p; CAMF.zoom = z; toast(n + " view · C to change · drag to look around"); return; }
    return _pr(a); }; }
// reset button
const camResetBtn = (() => { const b = document.createElement("button"); b.id = "camReset"; b.textContent = "⟲ camera"; b.title = "Reset camera";
  b.style.cssText = "position:fixed;right:12px;top:64px;z-index:8;display:none;padding:6px 12px;font-size:15px"; b.onclick = () => { CAMF.yaw = 0; CAMF.pitch = 0; CAMF.zoom = 1; CAMF.preset = 0; camSaveZoom(); }; document.body.appendChild(b); return b; })();
// ---- apply the orbit on top of whatever the normal camera did ----
const _camO = new THREE.Vector3(), _camF = new THREE.Vector3();
{ const _uc = updateCamera; updateCamera = function (dt) {
    _uc(dt); camLoadPlace();
    const on = camActive(), changed = Math.abs(CAMF.yaw) > 0.01 || Math.abs(CAMF.pitch) > 0.01 || Math.abs(CAMF.zoom - 1) > 0.01;
    camResetBtn.style.display = on && changed ? "" : "none";
    // gamepad right stick + keys
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = pads && [...pads].find(x => x);
    if (gp && on) { const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0; if (Math.abs(ax) > 0.2) CAMF.yaw -= ax * dt * 2.2; if (Math.abs(ay) > 0.2) CAMF.pitch += ay * dt * 1.5; camClamp(); }
    if (CAMF.keyRot && on) CAMF.yaw += CAMF.keyRot * dt * 1.8;
    if (!on || !changed || state === "park" || state === "ride") return;   // the water park camera applies the orbit itself
    // only orbit the normal camera (the racing TV / overhead / underwater shots and the replay keep their framing)
    if (state === "race" && (camera.position.distanceToSquared(camPos) > 1e-6 || (race && race.rp))) return;
    _camF.copy(camLook); _camO.copy(camPos).sub(camLook);
    const dist = _camO.length() * CAMF.zoom, yaw0 = Math.atan2(_camO.x, _camO.z), el0 = Math.asin(Math.max(-1, Math.min(1, _camO.y / Math.max(0.001, _camO.length()))));
    const el = Math.max(0.06, Math.min(1.45, el0 + CAMF.pitch)), yaw = yaw0 + CAMF.yaw;
    camera.position.set(_camF.x + Math.sin(yaw) * Math.cos(el) * dist, _camF.y + Math.sin(el) * dist, _camF.z + Math.cos(yaw) * Math.cos(el) * dist);
    camera.lookAt(_camF);
    const focus = state === "house" ? houseMe : state === "meet" ? meetMe : null;
    if (focus && focus.g && typeof clearView === "function") { const pt = new THREE.Vector3(0, 0.8, 0); focus.g.localToWorld(pt); clearView(pt); }
  }; }
// ---- walking relative to the camera: rotate the stick / arrow input by the orbit angle ----
function camRelWalk(fn, dt) {
  if (!Math.abs(CAMF.yaw)) return fn(dt);
  const jx = (held.L ? 1 : 0) - (held.R ? 1 : 0) + (joy.x || 0), jz = (held.B ? 1 : 0) - (held.duck ? 1 : 0) + (joy.z || 0);
  const save0 = { L: held.L, R: held.R, B: held.B, duck: held.duck, x: joy.x, z: joy.z }, c = Math.cos(CAMF.yaw), s = Math.sin(CAMF.yaw);
  held.L = held.R = held.B = held.duck = false; joy.x = jx * c + jz * s; joy.z = -jx * s + jz * c;
  try { return fn(dt); } finally { held.L = save0.L; held.R = save0.R; held.B = save0.B; held.duck = save0.duck; joy.x = save0.x; joy.z = save0.z; }
}
{ const _um = updateMeet; updateMeet = function (dt) { return camRelWalk(_um, dt); }; }
{ const _uh = updateHouse; updateHouse = function (dt) { return camRelWalk(_uh, dt); }; }
window.__camf = CAMF;
