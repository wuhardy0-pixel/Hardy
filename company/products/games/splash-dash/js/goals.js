// Three small extras (2026-12-08):
//  🎯 Goals path — a clear "what next" card on the menu for new swimmers (first race → first win → first meet → water park →
//     5 badges → beat your ghost), each with a Go button and a coin reward.
//  📈 My Times — every pool race you finish is kept per event; a chart shows your times getting faster, with your PB.
//  👻 Ghost — in any race you've swum before, a see-through ghost swims your best time in your lane. Beat it!
const GOALS = [
  { id: "race1", t: "Swim your first race", tip: "50 m freestyle — tap in rhythm!", done: () => save.races >= 1, go: () => goalQuick() },
  { id: "win1", t: "Win a race (come 1st)", tip: "Easy rivals at Puddle Park Pool", done: () => save.wins >= 1, go: () => goalQuick() },
  { id: "meet1", t: "Swim at your first meet", tip: "Start your season — meet day!", done: () => { const S = save.sea; return !!(S && (Object.values(S.log || {}).includes("meet") || (S.trophies || []).length)); }, go: () => { const b = $("qmNext"); if (b) b.click(); } },
  { id: "park1", t: "Ride a slide at the water park", tip: "Drive there from home", done: () => !!(save.sea && save.sea.park && Object.keys(save.sea.park.done || {}).length), go: () => { if (save.sea && save.sea.started && typeof drive === "function") drive("park"); else { const b = $("qmNext"); if (b) b.click(); } } },
  { id: "ach5", t: "Earn 5 badges", tip: "See 🏅 Achievements for ideas", done: () => Object.keys(save.ach || {}).length >= 5, go: () => go("ach") },
  { id: "ghost", t: "Beat your ghost 👻", tip: "Swim a race again, faster than last time", done: () => !!save.ghostBeat, go: () => goalQuick() }
];
const GOAL_COINS = 30;
function goalQuick() { preFrom = "menu"; openPre({ kind: "pool", title: "50 m Freestyle", laps: L("free", 2), rivals: meetRivals(0), meet: 0, id: "q_free50" }); }
function goalNow() { save.goalsDone = save.goalsDone || {}; for (const g of GOALS) { if (save.goalsDone[g.id]) continue; if (g.done()) { save.goalsDone[g.id] = 1; save.coins += GOAL_COINS; persist(); toast(`🎯 Goal done: ${g.t}! 🪙 +${GOAL_COINS}`); continue; } return g; } return null; }
function renderGoalCard() {
  const box = $("dailyBox"); if (!box) return; let card = $("goalCard"); if (!card) { card = document.createElement("div"); card.id = "goalCard"; card.className = "panel"; card.style.cssText = "padding:10px 14px;margin-bottom:8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;border:3px solid #ffb02e"; box.parentNode.insertBefore(card, box); }
  const g = goalNow(), n = Object.keys(save.goalsDone || {}).length;
  if (!g) { card.style.display = "none"; return; } card.style.display = "flex";
  const first = save.races === 0;
  card.innerHTML = `<span style="font-size:30px">🎯</span><div style="flex:1;min-width:180px"><div style="font-weight:900;font-size:18px">${first ? "Start here: " : "Next goal: "}${g.t}</div>
    <div style="font-weight:700;color:var(--soft);font-size:13px">${g.tip} · goal ${n + 1} of ${GOALS.length} · 🪙 +${GOAL_COINS}</div>
    ${first ? `<div style="font-weight:700;font-size:13px;margin-top:4px">💡 ${document.body.classList.contains("touch") ? "Tap 🏊 SWIM when the ring glows · 🫧 to breathe" : "Tap ↑ when the ring glows · Space to breathe"}</div>` : ""}</div>
    <button class="big" id="goalGo" style="font-size:18px;padding:10px 18px">${first ? "▶ Swim!" : "Go ▶"}</button>`;
  $("goalGo").onclick = () => { SFX.init(); g.go(); };
}
{ const _rm = renderMenu; renderMenu = function () { _rm(); try { renderGoalCard(); renderTimesTile(); } catch (e) {} }; }
// ---------- 📈 My Times ----------
function timesKey(def) { return def && def.laps && def.kind === "pool" && !def.wild && !def.relay ? def.laps.join(",") : null; }
function timesName(k) { const laps = k.split(","), d = laps.length * POOL_LEN; const same = laps.every(x => x === laps[0]); return same ? `${d} m ${STROKES[laps[0]].name}` : `${d} m Medley`; }
{ const _er = endRace; endRace = function () { const r0 = race; const res = _er.apply(this, arguments);
    try { const def = r0 && r0.def, me = r0 && r0.me, k = timesKey(def); if (k && me && me.time != null && !me.dq && !simMode) { save.times = save.times || {}; const L2 = save.times[k] = save.times[k] || []; L2.push([+me.time.toFixed(2), Date.now()]); if (L2.length > 40) L2.splice(0, L2.length - 40); persist(); } } catch (e) {}
    return res; }; }
function renderTimesTile() { const tiles = document.querySelector("#menu .tiles"); if (!tiles || $("timesTile")) return; const b = document.createElement("button"); b.className = "tile panel"; b.id = "timesTile"; b.innerHTML = `<span class="e">📈</span><b>My Times</b><span>Your race times over time, and your best.</span>`; b.onclick = () => { SFX.init(); openTimes(); }; tiles.appendChild(b); }
function timesChart(arr) { const W = 520, H = 150, pad = 30, ts = arr.map(a => a[0]), lo = Math.min(...ts), hi = Math.max(...ts), span = Math.max(0.5, hi - lo), n = arr.length;
  const X = i => pad + (n === 1 ? (W - 2 * pad) / 2 : i / (n - 1) * (W - 2 * pad));   // faster times are drawn higher up
  const Yf = t => H - 26 - (hi - t) / span * (H - 44);
  const pbI = ts.indexOf(lo), pts = arr.map((a, i) => `${X(i).toFixed(1)},${Yf(a[0]).toFixed(1)}`).join(" ");
  let best = Infinity; const pbs = arr.map((a, i) => a[0] < best ? (best = a[0], i) : -1).filter(i => i >= 0);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto;background:#f4fbff;border-radius:12px">
    <text x="8" y="16" font-size="11" fill="#5a6a85" font-weight="700">faster ↑</text>
    <line x1="${pad}" x2="${W - pad}" y1="${Yf(lo)}" y2="${Yf(lo)}" stroke="#ffb02e" stroke-dasharray="4 4"/>
    <polyline points="${pts}" fill="none" stroke="#2f8fe0" stroke-width="3" stroke-linejoin="round"/>
    ${arr.map((a, i) => `<circle cx="${X(i)}" cy="${Yf(a[0])}" r="${pbs.includes(i) ? 6 : 4}" fill="${i === pbI ? "#ffb02e" : pbs.includes(i) ? "#2fae6a" : "#2f8fe0"}"><title>${a[0].toFixed(2)} s</title></circle>`).join("")}
    <text x="${X(pbI)}" y="${Yf(lo) - 10}" font-size="12" text-anchor="middle" font-weight="900" fill="#c07a00">⭐ ${lo.toFixed(2)} s</text>
    <text x="${pad}" y="${H - 6}" font-size="11" fill="#5a6a85">first: ${arr[0][0].toFixed(2)} s</text><text x="${W - pad}" y="${H - 6}" font-size="11" fill="#5a6a85" text-anchor="end">latest: ${arr[n - 1][0].toFixed(2)} s</text></svg>`; }
function openTimes() { const T = save.times || {}, keys = Object.keys(T).filter(k => T[k].length).sort((a, b) => T[b].length - T[a].length);
  const html = keys.length ? keys.map(k => { const a = T[k], first = a[0][0], best = Math.min(...a.map(x => x[0])), better = first - best;
      return `<div class="panel" style="padding:10px 12px;margin:8px 0"><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:18px">${timesName(k)}</b><span style="color:var(--soft);font-weight:700">${a.length} race${a.length > 1 ? "s" : ""} · best <b style="color:#c07a00">${best.toFixed(2)} s</b>${better > 0.05 ? ` · <span style="color:#2fae6a">${better.toFixed(2)} s faster than your first!</span>` : ""}</span></div>${timesChart(a)}</div>`; }).join("")
    : `<div class="panel" style="padding:16px;text-align:center;font-weight:800">No times yet — finish a pool race and it shows up here! 🏊</div>`;
  funScreen("📈 My Times", `<p style="font-weight:700;color:var(--soft);margin:4px 0">Each dot is a race. Green dots were new bests, the gold one is your best ever.</p>${html}`);
}
// ---------- 👻 Ghost of your best time ----------
const GHOST = { g: null };
function ghostMake() { if (GHOST.g) return GHOST.g; const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.35), new THREE.MeshBasicMaterial({ color: 0x9ff3ff, transparent: true, opacity: 0.55, depthWrite: false })); bar.position.y = 0.06; g.add(bar);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("👻"), transparent: true, opacity: 0.85, depthWrite: false })); sp.scale.set(1.3, 1.3, 1); sp.position.y = 1.1; g.add(sp); GHOST.sp = sp;
  g.visible = false; scene.add(g); return GHOST.g = g; }
{ const _br = beginRace; beginRace = function (def) { const r = _br.apply(this, arguments);
    try { const k = timesKey(def), arr = k && save.times && save.times[k]; GHOST.best = arr && arr.length ? Math.min(...arr.map(a => a[0])) : null; GHOST.key = k; GHOST.told = false; ghostMake().visible = false; } catch (e) { GHOST.best = null; }
    return r; }; }
{ const _stG = step; step = function (dt) { _stG(dt);
    const g = GHOST.g; if (!g) return; const on = state === "race" && race && GHOST.best && race.me && race.me.model && race.laps && timesKey(race.def) === GHOST.key && race.T > 0 && !race.rp;
    if (!on) { g.visible = false; return; }
    const total = race.laps.length * POOL_LEN, d = Math.min(total, race.T / GHOST.best * total), lap = Math.min(race.laps.length - 1, Math.floor(d / POOL_LEN)), x = d - lap * POOL_LEN;
    g.visible = race.me.time == null || race.T < GHOST.best + 2; g.position.set(race.me.model.g.position.x, 0.02, lap % 2 ? POOL_LEN - x : x); GHOST.sp.material.opacity = 0.55 + Math.sin(tWorld * 4) * 0.2;
    if (!GHOST.told && race.T > 1.2 && race.T < 2.5) { GHOST.told = true; toast(`👻 Your ghost swims your best: ${GHOST.best.toFixed(2)} s — beat it!`); }
    if (race.me.time != null && GHOST.best && !race.me.dq && race.me.time < GHOST.best && !GHOST.beat) { GHOST.beat = true; save.ghostBeat = (save.ghostBeat || 0) + 1; persist(); toast(`👻 You beat your ghost by ${(GHOST.best - race.me.time).toFixed(2)} s!`); }
    if (race.T < 0.5) GHOST.beat = false; }; }
window.__goals = { GOALS, goalNow, openTimes, GHOST };
