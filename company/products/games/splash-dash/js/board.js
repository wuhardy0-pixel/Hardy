// Real-meet LED scoreboard: black dot-matrix panel with amber/white text, used at every venue.
// Before a heat: event, heat n of N, every lane with name, team code and seed time.
// During: running clock, lap counter, each lane's split as they touch, place + time as they finish.
// After: places, final times and flags (NEW REC, DQ, NS), then the next heat. A smaller "next up" ticker scrolls underneath.
const LED = { W: 1024, H: 522, amber: "#ffb21c", white: "#f6f2e6", red: "#ff4a3a", green: "#7dff8a", dim: "#3a2a10" };
board.canvas.width = LED.W; board.canvas.height = LED.H; board.tex.dispose(); board.tex.needsUpdate = true;
board.g.scale.setScalar(1.35); board.g.position.y = 8.6;
LED.src = document.createElement("canvas"); LED.src.width = LED.W; LED.src.height = LED.H;
// panel = unlit dots; mask = black sheet with round holes, so text only shows through the LED dots
function ledSheets(w, h, pitch) {
  const panel = document.createElement("canvas"), mask = document.createElement("canvas"); panel.width = mask.width = w; panel.height = mask.height = h;
  const p = panel.getContext("2d"), m = mask.getContext("2d"); p.fillStyle = "#050505"; p.fillRect(0, 0, w, h); p.fillStyle = "#1b1812";
  m.fillStyle = "#000"; m.fillRect(0, 0, w, h); m.globalCompositeOperation = "destination-out";
  for (let y = pitch / 2; y < h; y += pitch) for (let x = pitch / 2; x < w; x += pitch) { p.beginPath(); p.arc(x, y, pitch * 0.36, 0, 7); p.fill(); m.beginPath(); m.arc(x, y, pitch * 0.42, 0, 7); m.fill(); }
  return { panel, mask };
}
Object.assign(LED, ledSheets(LED.W, LED.H, 4));
const ledFont = (px) => `bold ${px}px "Courier New", Courier, monospace`;
function ledText(g, txt, x, y, col, px, align) { g.font = ledFont(px); g.fillStyle = col; g.textAlign = align || "left"; g.fillText(txt, x, y); }
function ledFlush(src, dst, sheets) {
  const g = dst.getContext("2d"); g.globalCompositeOperation = "source-over"; g.drawImage(sheets.panel, 0, 0);
  g.save(); g.shadowColor = "rgba(255,190,80,.55)"; g.shadowBlur = 6; g.drawImage(src, 0, 0); g.restore(); g.drawImage(sheets.mask, 0, 0);
}
const ledTime = t => t == null ? "" : t >= 60 ? Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0") : t.toFixed(2);
const ledEv = (st, n) => st === "mrelay" || st === "frelay" ? `4X${n / 4 * 25} ${st === "mrelay" ? "MEDLEY" : "FREE"} RELAY` : (n * 25) + " " + ({ free: "FREE", back: "BACK", breast: "BREAST", fly: "FLY", im: "IM" }[st] || String(st).toUpperCase());
// draw one board state. b = { top, sub, clock, lap, mode: "pre"|"race"|"final"|"event", rows: [{ lane, name, code, seed, split, time, place, flag, me, pts }] }
function ledDraw(b) {
  if (simMode && !LED.force) return;
  const g = LED.src.getContext("2d"); g.clearRect(0, 0, LED.W, LED.H);
  ledText(g, (b.top || "").toUpperCase().slice(0, 40), 18, 46, LED.amber, 38);
  ledText(g, (b.sub || "").toUpperCase().slice(0, 26), 18, 92, LED.white, 32);
  if (b.clock != null) ledText(g, ledTime(Math.max(0, b.clock)), LED.W - 18, 92, LED.amber, 40, "right");
  if (b.lap) ledText(g, b.lap, LED.W - 18, 46, LED.white, 30, "right");
  g.fillStyle = LED.dim; g.fillRect(14, 106, LED.W - 28, 4);
  const head = b.mode === "pre" ? ["LN", "NAME", "TEAM", "SEED"] : b.mode === "event" ? ["PL", "NAME", "TEAM", "TIME   PTS"] : ["LN PL", "NAME", "TEAM", b.mode === "race" ? "SPLIT" : "TIME"];
  ledText(g, head[0], 18, 140, LED.amber, 24); ledText(g, head[1], b.mode === "event" ? 78 : 124, 140, LED.amber, 24); ledText(g, head[2], 640, 140, LED.amber, 24); ledText(g, head[3], LED.W - 18, 140, LED.amber, 24, "right");
  const rows = b.rows || [], rh = Math.min(46, 360 / Math.max(8, rows.length));
  rows.forEach((r, i) => {
    const y = 182 + i * rh, col = r.flag === "DQ" || r.flag === "NS" ? LED.red : r.me ? LED.amber : LED.white, px = Math.round(rh * 0.74);
    if (b.mode === "event") { ledText(g, String(i + 1), 18, y, col, px); ledText(g, (r.name || "").toUpperCase().slice(0, 21), 78, y, col, px); }
    else { if (r.place && b.mode !== "pre") ledText(g, String(r.place), 72, y, LED.green, px, "right"); ledText(g, String(r.lane), 18, y, LED.amber, px); ledText(g, (r.name || "").toUpperCase().slice(0, 19), 124, y, col, px); }
    if (r.code) ledText(g, r.code, 640, y, LED.amber, px);
    let right = b.mode === "pre" ? (r.name ? (r.seed ? ledTime(r.seed) : "NT") : "") : r.flag === "DQ" ? "DQ" : r.flag === "NS" ? "NS" : r.time != null ? ledTime(r.time) : r.split != null ? ledTime(r.split) : "";
    if (b.mode === "event" && r.pts) right += "  " + String(r.pts).padStart(2);
    if (r.flag === "REC") ledText(g, "NEW REC", 820, y - px * 0.55, LED.green, 16, "right");
    ledText(g, right, LED.W - 18, y, r.flag === "DQ" || r.flag === "NS" ? LED.red : r.time != null && b.mode === "race" ? LED.green : col, px, "right");
  });
  ledFlush(LED.src, board.canvas, LED); board.tex.needsUpdate = true; ledMiniDraw();
}
// small copy of the board on screen, so it is readable from the deck and around your race
function ledMiniWanted() {
  if (state === "meet" && typeof MEET !== "undefined" && MEET && MEET.phase === "walk") return MEET.ep !== "calls" || MEET.et > 1;
  if (state === "race" && race && race.kind === "pool" && race.laps) return race.T < 0 || race.me.time != null;
  return false;
}
function ledMiniDraw() { const c = $("ledMini"); if (c.style.display === "none") return; c.getContext("2d").drawImage(board.canvas, 0, 0, 512, 261); }
// ---- "next up" ticker under the main board ----
const TICK = { W: 1024, H: 64, x: 0, text: "SPLASH DASH" };
TICK.canvas = document.createElement("canvas"); TICK.canvas.width = TICK.W; TICK.canvas.height = TICK.H; TICK.src = document.createElement("canvas"); TICK.src.width = TICK.W; TICK.src.height = TICK.H;
Object.assign(TICK, ledSheets(TICK.W, TICK.H, 4));
TICK.tex = new THREE.CanvasTexture(TICK.canvas); TICK.tex.colorSpace = THREE.SRGBColorSpace;
{ const g = new THREE.Group(); box(11.4, 0.85, 0.3, M.dark, 0, 0, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.68), new THREE.MeshBasicMaterial({ map: TICK.tex, toneMapped: false })); s.position.z = -0.16; s.rotation.y = Math.PI; g.add(s); g.position.set(0, -3.65, 0); board.g.add(g); }
function tickerText() {
  const M2 = typeof MEET !== "undefined" && MEET && state === "meet" ? MEET : null;
  if (M2 && M2.program) { const next = M2.program.slice(M2.cur, M2.cur + 4).map((e, i) => (i ? "" : "NOW: ") + `EVENT ${e.num} ${e.group.name} ${ledEv(e.st, e.n)} · ${e.heats.length} HEAT${e.heats.length > 1 ? "S" : ""}`);
    const top = Object.entries(M2.teamPts || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + " " + v).join("  ");
    return "NEXT UP » " + next.join("   »   ") + (top ? "   ★ TEAM SCORES: " + top : "") + "   ★ " + M2.name; }
  if (race && race.def) { const d = race.def; return `NOW SWIMMING: ${d.title}   ★ ${race.laps ? race.laps.length + " × 25 M POOL" : "OPEN WATER"}   ★ SPLASH DASH SWIM CENTRE`; }
  return "WELCOME TO THE SPLASH DASH SWIM CENTRE   ★ CHECK IN AT THE TABLE   ★ SNACK BAR OPEN";
}
let tickT = 0;
function tickerUpdate(dt) {
  if (!pool.visible) return; if ((tickT -= dt) > 0) return; tickT = 0.05;
  const g = TICK.src.getContext("2d"); g.clearRect(0, 0, TICK.W, TICK.H); g.font = ledFont(40);
  const t = tickerText().toUpperCase(); if (t !== TICK.text) { TICK.text = t; }
  const w = g.measureText(TICK.text).width + 120; TICK.x = (TICK.x - 3) % w; if (TICK.x > 0) TICK.x -= w;
  for (let x = TICK.x; x < TICK.W; x += w) ledText(g, TICK.text, x, 46, LED.amber, 40);
  ledFlush(TICK.src, TICK.canvas, TICK); TICK.tex.needsUpdate = true;
}
// ---- your own races: the same board, fed from the race ----
updateBoard = function () {
  if (!race || race.kind === "ocean" || !race.sw || !race.laps) { ledDraw({ top: race && race.def ? race.def.title : "SPLASH DASH SWIM CENTRE", sub: race && race.kind === "ocean" ? "OPEN WATER" : "WELCOME", rows: [] }); return; }
  const d = race.def, ev = d.ev, L2 = race.laps.length, done = race.sw.every(e => e.time != null || e.dq || e.dnf);
  const lead = race.sw.reduce((a, e) => Math.max(a, e.time != null ? L2 : Math.min(L2, (e.lap || 0) + 1)), 1);
  const fin = race.sw.filter(e => e.time != null && !e.dq).sort((a, b) => a.time - b.time);
  const top = ev ? `EVENT ${ev.num}  ${(ev.sexWord || "Mixed").toUpperCase()} ${MEET && MEET.G ? MEET.G.name : ""} ${ledEv(ev.st, ev.n)}` : d.title || "RACE";
  const sub = ev ? `HEAT ${ev.heat} OF ${ev.heats.length}` : race.kind === "relay" ? "RELAY · HEAT 1 OF 1" : "HEAT 1 OF 1";
  const mode = race.T < 0 ? "pre" : done ? "final" : "race";
  const rows = race.sw.slice().sort((a, b) => a.lane - b.lane).map(e => ({ lane: e.lane + 1, name: race.kind === "relay" && e.names && d.seasonMeet ? `${e.team || (e.isMe ? d.myTeam : "")} ${e.isMe ? "A" : (e.name.split(" ")[1] || "")} · ${e.names[Math.min(e.leg, e.names.length - 1)]}` : e.isMe ? (typeof meName === "function" && d.seasonMeet ? meName() : e.name) : e.name, code: e.team || "", seed: e.seed, me: e.isMe,
    split: e.splits && e.splits.length ? e.splits[e.splits.length - 1] : null, time: e.dq ? null : e.time, place: e.dq ? null : fin.indexOf(e) + 1 || null, flag: e.dq ? "DQ" : e.isMe && race.newRec ? "REC" : null }));
  ledDraw({ top, sub, mode, rows, clock: race.T >= 0 ? (done ? fin.length && fin[fin.length - 1].time : race.T) : null, lap: L2 > 1 ? `LAP ${lead}/${L2}` : "" });
};
// ---- meet heats you watch from the deck ----
const LANES_N = () => (typeof LANES === "number" ? LANES : 8);
function heatRows(ev, heat, S2, mode) {
  const byLane = {}; for (const e of heat) byLane[e.lane] = e;
  const runs = S2 ? S2.sw : []; const fin = runs.filter(r => r.time != null && !r.dq).sort((a, b) => a.time - b.time);
  const rows = [];
  for (let l = 0; l < LANES_N(); l++) { const e = byLane[l]; if (!e) { rows.push({ lane: l + 1 }); continue; }
    const r = runs.find(x => x.e === e), me = !!e.me;
    const ns = (r && r.ns) || (me && ev.noShow) || (!r && S2 && !me);
    rows.push({ lane: l + 1, name: e.relay ? e.name + " · " + (e.legNames || []).map(n => n[0]).join(" ") : me ? meName() : e.name, code: e.club, seed: e.entry, me, split: r && r.splits.length ? r.splits[r.splits.length - 1] : null, time: r && !r.dq ? r.time : null,
      place: r && r.time != null && !r.dq ? fin.indexOf(r) + 1 : null, flag: mode === "pre" ? null : ns ? "NS" : r && r.dq && r.time != null ? "DQ" : r && r.rec ? "REC" : null }); }
  return rows;
}
function heatHeader(ev, hn) { return { top: `EVENT ${ev.num}  ${(ev.sexWord || "Mixed").toUpperCase()} ${ev.group.name} ${ledEv(ev.st, ev.n)}`, sub: `HEAT ${hn} OF ${ev.heats.length}` }; }
function heatPreBoard(ev, hi) { ledDraw(Object.assign(heatHeader(ev, hi + 1), { mode: "pre", rows: heatRows(ev, ev.heats[hi], null, "pre") })); }
heatBoard = function (S2) {
  const ev = S2.ev, L2 = S2.laps.length, done = S2.sw.every(r => r.time != null || r.ns), heat = ev.heats[S2.hn - 1];
  const lead = S2.sw.reduce((a, r) => Math.max(a, r.time != null ? L2 : r.lap + 1), 1);
  const last = S2.sw.filter(r => r.time != null).reduce((a, r) => Math.max(a, r.time), 0);
  ledDraw(Object.assign(heatHeader(ev, S2.hn), { mode: S2.t < 0 ? "pre" : done ? "final" : "race", rows: heatRows(ev, heat, S2, S2.t < 0 ? "pre" : "race"), clock: S2.t < 0 ? null : done ? last : S2.t, lap: L2 > 1 ? `LAP ${Math.min(lead, L2)}/${L2}` : "" }));
};
meetBoard = function (ev) {
  const pts = ((MEET && MEET.ptsTable) || [9, 7, 6, 5, 4, 3, 2, 1]).map(p => p * (ev.relay ? 2 : 1));
  ledDraw({ top: `EVENT ${ev.num}  ${(ev.sexWord || "Mixed").toUpperCase()} ${ev.group.name} ${ledEv(ev.st, ev.n)}`, sub: "FINAL RESULTS", mode: "event",
    rows: (ev.results || []).slice(0, 8).map((x, i) => ({ name: x.e.relay ? x.e.name : x.e.me ? meName() : x.e.name, code: x.e.club, time: x.time, pts: pts[i], me: !!x.e.me, flag: x.rec ? "REC" : null })) });
};
// at a meet the big board always shows the current heat (calls, racing, between heats, results) — refreshed every second
let ledMeetT = 0;
function ledMeetRefresh(dt) {
  if (state !== "meet" || typeof MEET === "undefined" || !MEET || !MEET.program || (ledMeetT -= dt) > 0) return; ledMeetT = 1;
  const M2 = MEET, ev = M2.program[M2.cur]; if (!ev) return;
  if (M2.ep === "racing" && M2.sim) heatBoard(M2.sim); else if (M2.ep === "results" && ev.results) meetBoard(ev);
  else heatPreBoard(ev, M2.ep === "between" && M2.preShown ? M2.nextHeat : M2.ep === "between" ? (M2.hi || 0) : ev.mine ? ev.myHeat : 0);
}
{ const _st = step; step = function (dt) { _st(dt); if (!simMode) { tickerUpdate(dt); ledMeetRefresh(dt); const c = $("ledMini"), w = ledMiniWanted(), was = c.style.display !== "none"; if (w !== was) { c.style.display = w ? "" : "none"; if (w) { const r = state === "race"; c.style.top = r ? "96px" : ""; c.style.bottom = r ? "" : "10px"; ledMiniDraw(); } } } }; }
updateBoard();
