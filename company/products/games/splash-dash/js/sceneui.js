// One place decides which on-screen UI belongs where. Every frame the current place (state) turns its own HUD on and every other
// place's HUD off, so house buttons never show at the meet, meet buttons never show at home, and so on.
const SCENE_CLASSES = { houseMode: ["house"], meetMode: ["meet"], parkMode: ["park", "ride"], diveMode: ["dive", "dolphin"], driveMode: ["car"] };
const SCENE_ONLY = { hsLabel: ["house", "park", "ride"], gossip: ["meet"], ddHud: ["dive"], doHud: ["dolphin"], carHud: ["car"], cerHud: ["ceremony"],
  paceBox: ["race"], splitBan: ["race"], airWarn: ["race"], rpTag: ["race"], uwTint: ["race"], safeRace: ["meet"], driveChat: ["drive"], driveSkip: ["drive"], ledMini: ["meet", "race"], camReset: ["house", "meet", "race", "park"] };
let sceneLast = null;
function syncSceneUI() {
  const s = typeof state !== "undefined" ? state : "", B = document.body.classList;
  for (const cls in SCENE_CLASSES) { const on = SCENE_CLASSES[cls].includes(s); if (B.contains(cls) !== on) B.toggle(cls, on); }
  for (const id in SCENE_ONLY) { const el = document.getElementById(id); if (el && !SCENE_ONLY[id].includes(s) && el.style.display !== "none") el.style.display = "none"; }
  if (s !== sceneLast) { // leaving a place: its banners and prompts go with it
    const an = document.getElementById("announce"); if (an && s !== "meet" && s !== "race") an.classList.remove("on");
    sceneLast = s;
  }
}
{ const _stUI = step; step = function (dt) { _stUI(dt); syncSceneUI(); }; }
// starting a meet from anywhere: leave the house world cleanly and park the car at the Swim Centre (wraps the final startMeet)
{ const _smS = startMeet; startMeet = function () { if (state === "house" && typeof leaveHouse === "function") leaveHouse(); if (typeof PARK !== "undefined" && PARK.g) PARK.g.visible = false; if (typeof CAR !== "undefined") CAR.at = "pool"; return _smS.apply(this, arguments); }; }
window.__sceneUI = { syncSceneUI, SCENE_CLASSES, SCENE_ONLY };
