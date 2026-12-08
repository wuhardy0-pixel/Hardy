// Quality round (2026-12-08): screens that fit phones, the 💬 feedback button kept out of the way, the game pausing while
// the feedback box is open, and a short first-race hint.
// ---------- touch screens are known from the start (not only after the first tap), so the first hints talk about buttons ----------
try { if ((matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 1) && !matchMedia("(pointer:fine)").matches) document.body.classList.add("touch"); } catch (e) {}
// ---------- phone layouts ----------
{ const st = document.createElement("style"); st.textContent = `
  #breathKey{top:-30px!important;right:auto!important;left:50%;transform:translateX(-50%);white-space:nowrap;box-shadow:0 2px 6px #0002}
  body.touch.racing.uwOn #tDuck{display:grid!important}
  @media (orientation:portrait){
    body.touch #hTL{max-width:36vw;overflow:hidden} body.touch #hTL .t2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    body.touch #hTC{padding:4px 10px} body.touch #place{font-size:20px}
    body.touch.racing #hBL{top:66px;width:132px;font-size:11px}
    body.touch #paceBox{left:auto!important;right:8px!important;top:66px!important;transform:none!important;white-space:normal!important;max-width:calc(100vw - 160px);font-size:12px!important}
    body.touch #splitBan{top:auto!important;bottom:300px;font-size:13px!important}
    body.touch #msg{top:36%;font-size:24px;padding:0 10px} body.touch #sub{top:calc(36% + 34px);font-size:13px;padding:0 14px}
    body.touch #rhythm{bottom:212px;width:min(330px,84vw)} body.touch #turnCue{bottom:318px}
    body.touch #tEmo{bottom:auto!important;right:auto!important;left:12px!important;top:232px!important}
    #hint .card{padding:12px}
    body.touch #joyPad{bottom:112px}
  }
  @media (max-height:500px){ body.touch #msg{font-size:24px;top:30%} body.touch #sub{top:calc(30% + 32px)} body.touch #paceBox{top:auto!important;bottom:104px;font-size:12px!important} }
  #hwfbBox{z-index:100000!important}
  .hwPortraitTip{position:fixed;left:50%;bottom:50%;transform:translateX(-50%);z-index:70;background:#1f3358;color:#fff;border-radius:14px;padding:10px 16px;font-weight:800;font-size:15px;text-align:center;box-shadow:0 6px 20px #0005}
`; document.head.appendChild(st); }
// ---------- the 💬 button: find a free spot on the current screen (checked twice a second) ----------
const FB_SEL = "button,a,input,select,textarea,.panel,.tb,.card,.tile,#hTL,#hTC,#hBtns,#hTR,#hBL,#rhythm,#paceBox,#splitBan,#turnCue,#msg,#sub,#toast,#joyPad,#carPads,#carPedals,#ddPads,#ddUD,#mini,#hsLabel,#camReset,#speedLines";
function fbSpotFree(x, y, w, h, btn) { const pts = [[x + 2, y + 2], [x + w - 2, y + 2], [x + 2, y + h - 2], [x + w - 2, y + h - 2], [x + w / 2, y + h / 2]];
  for (const [px, py] of pts) { if (px < 0 || py < 0 || px > innerWidth || py > innerHeight) return false; for (const el of document.elementsFromPoint(px, py)) { if (el === btn || btn.contains(el) || el.id === "hwfbBox" || (el.closest && el.closest("#hwfbBox"))) continue; if (el.id === "msg" || el.id === "sub") { if (+getComputedStyle(el).opacity < 0.1) continue; } if (el.matches && el.matches(FB_SEL)) return false; if (el.closest && el.closest(FB_SEL)) return false; } }
  return true; }
function fbPlace() {
  const btn = document.getElementById("hwfb"); if (!btn) return; const r = btn.getBoundingClientRect(), w = Math.max(36, r.width || 44), h = Math.max(36, r.height || 44), m = 10;
  const hb = document.getElementById("hBtns"), hbr = hb && getComputedStyle(hb).display !== "none" && hb.getBoundingClientRect();
  const C = [];
  if (hbr && hbr.width) C.push([hbr.left - w - 8, hbr.top]);   // next to 🎮 ⏸ in races
  C.push([innerWidth - w - m, m], [innerWidth - w - m, m + 54], [innerWidth - w - m, innerHeight * 0.36], [m, innerHeight * 0.36], [innerWidth - w - m, innerHeight * 0.5], [m, innerHeight * 0.5], [innerWidth / 2 - w / 2, innerHeight - h - m], [m, innerHeight - h - m], [innerWidth - w - m, innerHeight - h - m]);
  // keep the current spot while it is still free (no hopping around)
  if (FBP.cur && fbSpotFree(FBP.cur[0], FBP.cur[1], w, h, btn)) return;
  for (const c of C) if (fbSpotFree(c[0], c[1], w, h, btn)) { FBP.cur = c; break; }
  if (!FBP.cur) FBP.cur = C[1];
  const s = btn.style; s.setProperty("left", Math.round(FBP.cur[0]) + "px", "important"); s.setProperty("top", Math.round(FBP.cur[1]) + "px", "important"); s.setProperty("right", "auto", "important"); s.setProperty("bottom", "auto", "important");
}
const FBP = { cur: null, last: "" };
setInterval(() => { try { const key = state + "|" + innerWidth + "x" + innerHeight + "|" + document.body.className; if (key !== FBP.last) { FBP.last = key; FBP.cur = null; } fbPlace(); } catch (e) {} }, 500);
// ---------- while the feedback box is open the game waits ----------
const fbOpen = () => { const b = document.getElementById("hwfbBox"); return !!(b && b.classList.contains("on")); };
{ const _stH = step; step = function (dt) {
    if (fbOpen()) { for (const a in held) held[a] = false;
      if (state === "race" && race && !race.ended && !paused) setPause(true);   // races open the pause menu; Resume when you're done
      if (state !== "race" && state !== "results" && state !== "menu" && state !== "title" && state !== "locker") return;   // walking, rides, drives, meets freeze
    }
    _stH(dt); }; }
// ---------- a short first-race hint (Simple controls), with button names on phones ----------
{ const _sh = showHint; showHint = function (def) { _sh(def);
    const plain = !def.wild && !["ocean", "dive", "synchro", "train", "slide", "rings", "joust", "petrace"].includes(def.kind) && def.laps;
    if (!plain || !SIMPLE()) return; const touch = document.body.classList.contains("touch"), st = def.laps[0], two = st === "breast" || st === "fly";
    const K = (key, btn) => touch ? `<b style="white-space:nowrap">${btn}</b>` : `<kbd>${key}</kbd>`;
    const rows = [["1️⃣", `Wait for the <b>BEEP</b>, then ${K("↑", "🏊 SWIM")} to dive in.`], ["2️⃣", `${touch ? "Tap" : "Tap"} ${K("↑", "🏊 SWIM")} each time the <b>ring glows</b> — on the beat is fastest.`]];
    if (st !== "back") rows.push(["3️⃣", `When it says <b>BREATHE</b>, ${touch ? "tap" : "press"} ${K("Space", "🫧")}.`]);
    rows.push([st !== "back" ? "4️⃣" : "3️⃣", two ? `At each wall touch with <b>both hands</b>: ${K("Space", "🫧")}.` : `Near the wall, ${K("Space", "🫧")} to flip-turn.`]);
    $("hintBody").innerHTML = `<p style="margin:0 0 8px;font-weight:800">🎯 Goal: get to the end first!</p>` + rows.map(r => `<div class="hrow" style="gap:8px"><span style="min-width:28px;font-size:20px">${r[0]}</span><span>${r[1]}</span></div>`).join("") + `<p style="font-weight:700;color:var(--soft);margin:8px 0 0">All controls: ${touch ? "🎮" : "<kbd>K</kbd> or 🎮"}</p>`;
  }; }
// ---------- streamline on phones: a 🌊 button while you can glide underwater ----------
{ const _stU = step; step = function (dt) { _stU(dt); const U = typeof P !== "undefined" && P && P.uw, me = state === "race" && race && !paused && race.me && race.laps && !race.def.wild ? race.me : null, on = !!me && (me.st === "dive" || me.st === "flip" || (U && !U.done && me.st === "swim"));
    if (document.body.classList.contains("uwOn") !== !!on) { document.body.classList.toggle("uwOn", !!on); const d = $("tDuck"); if (d && on) d.textContent = "🌊 HOLD"; } }; }
{ const _msg = msg; msg = function (t, dur, sub) { if (document.body.classList.contains("touch") && /Hold ↓ to streamline/.test(t)) { t = "🌊 Hold the 🌊 HOLD button to glide!"; sub = "Fast dolphin kicks — let go before the red 15 m buoys"; } return _msg(t, dur, sub); }; }
// ---------- phones held upright: a one-time tip to turn sideways ----------
{ const _br = beginRace; beginRace = function (def) { const r = _br.apply(this, arguments);
    try { if (document.body.classList.contains("touch") && innerHeight > innerWidth * 1.2 && !save.tipRotate && !simMode) { save.tipRotate = true; persist(); const show = () => { if ($("hint").classList.contains("on")) return setTimeout(show, 400); const d = document.createElement("div"); d.className = "hwPortraitTip"; d.innerHTML = "📱↻ Turn your phone sideways<br>for a bigger pool view"; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }; setTimeout(show, 300); } } catch (e) {}
    return r; }; }
window.__hud = { fbPlace, FBP, fbOpen };
