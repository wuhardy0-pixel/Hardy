// Joining a new team means training starts fresh: when your club changes, Speed / Stamina / Technique levels go back to 0.
// (Saves made before this rule just remember their current team quietly — nobody loses training because of the update.)
const teamKeyOf = () => { const S = sea(); return S.club ? S.club.code + "|" + S.club.name : null; };
function teamFreshTick() {
  const key = teamKeyOf(); if (!key) return;
  if (!("teamKey" in save)) { save.teamKey = key; persist(); return; }
  if (save.teamKey === key) return;
  const had = save.stats.spd + save.stats.sta + save.stats.tec;
  save.teamKey = key; save.stats = { spd: 0, sta: 0, tec: 0 }; save.xp = { spd: 0, sta: 0, tec: 0 }; persist();
  setTimeout(() => toast(`🆕 New team — training starts fresh! ${had ? "(Speed, Stamina and Technique are back to 0)" : ""}`), simMode ? 0 : 800);
}
{ const _stT = step; step = function (dt) { _stT(dt); teamFreshTick(); }; }
// the season start screen says so before you pick
if (typeof renderAgePick === "function") { const _ap = renderAgePick; renderAgePick = function () { _ap(); const p = document.querySelector("#funBody .panel"); if (p && save.teamKey && (save.stats.spd + save.stats.sta + save.stats.tec) > 0) p.insertAdjacentHTML("afterbegin", `<div style="background:#fff3c8;border-radius:10px;padding:6px 10px;margin-bottom:8px;font-weight:800">🆕 Joining a <b>different</b> team? Your training starts fresh (levels back to 0). Keep the same team name to keep your training.</div>`); }; }
window.__team = { teamKeyOf };
