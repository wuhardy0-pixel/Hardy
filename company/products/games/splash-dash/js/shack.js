// Beach Shack: the evening half of the day-dive / evening-shop loop. What you find on dives (sea grapes, seaweed) plus the
// coconuts from the palm and mangoes from the market become smoothies; customers queue with orders and patience; serve them
// in time for coins and tips. Shells, sea glass and treasure upgrade the shack (decor = tips, lanterns = more customers,
// treasure blender = faster, bigger fridge = more coconuts). 60-second evenings with a best-evening record.
const SMOOTHIES = {
  grape: { name: "Sea Grape Fizz", emoji: "🫐", needs: { grapes: 2 }, price: 6 }, kelp: { name: "Green Kelp Shake", emoji: "🥬", needs: { seaweed: 2, mango: 1 }, price: 8 },
  coco: { name: "Coconut Cooler", emoji: "🥥", needs: { coconut: 1 }, price: 5 }, sunset: { name: "Sunset Splash", emoji: "🍹", needs: { mango: 1, grapes: 1, coconut: 1 }, price: 10 }
};
const SHACK_UP = { decor: { name: "Shell decor", emoji: "🐚", cost: { shell: 10 }, tip: "+25% tips" }, lanterns: { name: "Sea-glass lanterns", emoji: "🏮", cost: { glass: 8 }, tip: "Room for a 4th customer" },
  blender: { name: "Treasure blender", emoji: "⚡", cost: { lost: 2 }, tip: "Blends twice as fast" }, fridge: { name: "Bigger fridge", emoji: "🧊", cost: { shell: 15, glass: 5 }, tip: "+3 coconuts every evening" } };
const shackSave = () => { const D = diveSave(); D.shack = D.shack || { up: {}, best: 0, evenings: 0, mango: 0 }; return D.shack; };
const SH = { on: false };
function shackEvening(note) {
  const D = diveSave(), K = shackSave(), coconuts = 4 + (K.up.fridge ? 3 : 0);
  const canUp = k => !K.up[k] && Object.entries(SHACK_UP[k].cost).every(([a, v]) => D.inv[a] >= v);
  funScreen("🥤 Beach Shack", `<div class="panel" style="padding:10px 14px;margin-bottom:10px;font-weight:700">${note ? note + "<br>" : ""}Tonight's stock: 🫐 ${D.inv.grapes} sea grapes · 🌿 ${D.inv.seaweed} seaweed (from your dives) · 🥥 ${coconuts} coconuts (from the palm) · 🥭 ${K.mango} mangoes. Best evening: 🪙 ${K.best}</div>
    <h3>🥭 Market</h3><div class="row" style="gap:8px"><button class="big" id="shMango">Buy 2 mangoes · 4🪙</button><span style="font-weight:700">You have 🪙 ${save.coins}</span></div>
    <h3>🛠️ Upgrade the shack</h3><div class="tiles">${Object.entries(SHACK_UP).map(([k, U]) => `<button class="tile panel" data-sup="${k}" ${K.up[k] || !canUp(k) ? "disabled" : ""} style="${K.up[k] ? "outline:3px solid #2fae6a" : ""}"><span class="e">${U.emoji}</span><b>${U.name}${K.up[k] ? " ✅" : ""}</b><span>${U.tip} · ${Object.entries(U.cost).map(([a, b]) => b + " " + { shell: "🐚", glass: "💎", lost: "🪙" }[a]).join(" ")}</span></button>`).join("")}</div>
    <h3>📋 Menu</h3><div class="row" style="flex-wrap:wrap;gap:8px">${Object.values(SMOOTHIES).map(S2 => `<span class="panel" style="padding:6px 10px;font-weight:700">${S2.emoji} ${S2.name} — ${Object.entries(S2.needs).map(([a, b]) => b + " " + { grapes: "🫐", seaweed: "🌿", coconut: "🥥", mango: "🥭" }[a]).join(" ")} · ${S2.price}🪙</span>`).join("")}</div>
    <div style="text-align:center;margin-top:12px"><button class="big" id="shOpen">🌅 Open the shack!</button> <button id="shBack">🏖️ Beach hut</button></div>`, "bgPark");
  $("shMango").onclick = () => { if (save.coins < 4) { toast("Not enough coins 🪙"); return; } save.coins -= 4; K.mango += 2; persist(); refreshCoins(); shackEvening("🥭 +2 mangoes"); };
  document.querySelectorAll("[data-sup]").forEach(b => b.onclick = () => { const k = b.dataset.sup; if (!canUp(k)) return; for (const [a, v] of Object.entries(SHACK_UP[k].cost)) D.inv[a] -= v; K.up[k] = 1; persist(); shackEvening(`🛠️ ${SHACK_UP[k].emoji} ${SHACK_UP[k].name} added!`); });
  $("shOpen").onclick = () => shackRun(coconuts); $("shBack").onclick = () => beachHut();
}
function shackRun(coconuts) {
  const D = diveSave(), K = shackSave();
  Object.assign(SH, { on: true, t: 60, coins: 0, tips: 0, served: 0, lost: 0, slots: K.up.lanterns ? 4 : 3, cust: [], stock: { grapes: D.inv.grapes, seaweed: D.inv.seaweed, coconut: coconuts, mango: K.mango }, blend: null, spawnT: 1 });
  funScreen("🌅 Beach Shack — open!", `<div class="row panel" style="padding:8px 12px;font-weight:800;gap:14px;flex-wrap:wrap"><span id="shTime"></span><span id="shCoins"></span><span id="shStock"></span></div>
    <div id="shCounter" class="row" style="gap:10px;justify-content:center;margin:14px 0;min-height:230px;flex-wrap:wrap"></div>
    <div id="shBlend" class="panel" style="padding:8px 12px;font-weight:800;text-align:center;min-height:24px"></div>
    <p style="text-align:center;color:var(--soft);font-weight:700">Tap a customer's order to blend it and serve them before their patience runs out!</p>`, "bgPark");
  state = "shack"; SH.last = performance.now(); try { Music.set("park"); } catch (e) {}
  shackDraw();
}
// customers are the painted crowd characters, with their magenta shirts recoloured (like the 3D crowd shader)
const CROWD_IMG = new Image(); CROWD_IMG.src = "art/crowd_atlas.webp?v=1"; const FACE_CACHE = {};
function crowdFace(i) {
  const key = i, cell = (i % 20) * 6, col = cell % 16, row = Math.floor(cell / 16);
  if (!FACE_CACHE[key] && CROWD_IMG.complete && CROWD_IMG.naturalWidth) { const c = document.createElement("canvas"); c.width = 64; c.height = 128; const g = c.getContext("2d"); g.drawImage(CROWD_IMG, col * 128, row * 256, 128, 256, 0, 0, 64, 128);
    const d = g.getImageData(0, 0, 64, 128), px = d.data, tint = new THREE.Color(SHIRTS[i % SHIRTS.length]);
    for (let k = 0; k < px.length; k += 4) { const r = px[k] / 255, gg = px[k + 1] / 255, b = px[k + 2] / 255; if (r > 0.3 && b > 0.3 && gg < 0.55 * Math.min(r, b)) { const l = Math.min(1.25, 0.25 + (r + b) / 2 * 1.05); px[k] = Math.min(255, tint.r * l * 255); px[k + 1] = Math.min(255, tint.g * l * 255); px[k + 2] = Math.min(255, tint.b * l * 255); } }
    g.putImageData(d, 0, 0); FACE_CACHE[key] = c.toDataURL(); }
  return FACE_CACHE[key] ? `<img src="${FACE_CACHE[key]}" alt="" style="display:block;width:64px;height:128px;margin:0 auto">` : `<span style="display:block;width:64px;height:128px;margin:0 auto;font-size:56px;line-height:128px">🧑</span>`;
}
function shackDraw() {
  const C = $("shCounter"); if (!C) return; $("shTime").textContent = `⏱ ${Math.max(0, SH.t).toFixed(0)} s`; $("shCoins").textContent = `🪙 ${SH.coins + SH.tips} (${SH.served} served)`;
  $("shStock").textContent = `🫐 ${SH.stock.grapes} · 🌿 ${SH.stock.seaweed} · 🥥 ${SH.stock.coconut} · 🥭 ${SH.stock.mango}`;
  C.innerHTML = SH.cust.map((c, k) => { const S2 = SMOOTHIES[c.want], ok = Object.entries(S2.needs).every(([a, v]) => SH.stock[a] >= v);
    return `<div class="panel" style="width:150px;padding:8px;text-align:center">${crowdFace(c.face)}<button class="big" data-cust="${k}" ${ok ? "" : "disabled"} style="font-size:15px;padding:6px 8px;margin-top:4px">${S2.emoji} ${S2.name}</button><div style="height:8px;background:#0002;border-radius:4px;margin-top:6px;overflow:hidden"><i style="display:block;height:100%;width:${c.pat / c.max * 100}%;background:${c.pat / c.max < 0.3 ? "#e8453c" : "#3fd07a"}"></i></div>${ok ? "" : "<small>out of ingredients!</small>"}</div>`; }).join("");
  C.querySelectorAll("[data-cust]").forEach(b => b.onclick = () => shackServe(+b.dataset.cust));
  $("shBlend").textContent = SH.blend ? `🌀 Blending ${SMOOTHIES[SH.blend.want].emoji}… ${Math.round(SH.blend.k * 100)}%` : "";
}
function shackServe(k) {
  const c = SH.cust[k]; if (!c || SH.blend) return; const S2 = SMOOTHIES[c.want];
  if (!Object.entries(S2.needs).every(([a, v]) => SH.stock[a] >= v)) { toast("Not enough ingredients — dive for more tomorrow! 🤿"); return; }
  for (const [a, v] of Object.entries(S2.needs)) SH.stock[a] -= v; SH.blend = { c, want: c.want, k: 0 }; try { SFX.splash(0.4); } catch (e) {}
}
function shackTick(dt) {
  if (!SH.on) return; const K = shackSave(); SH.t -= dt;
  if ((SH.spawnT -= dt) <= 0 && SH.cust.length < SH.slots && SH.t > 4) { SH.spawnT = rnd(2.5, 5); const keys = Object.keys(SMOOTHIES); SH.cust.push({ want: pick(keys), face: (Math.random() * 20) | 0, pat: 16, max: 16 }); }
  for (const c of SH.cust) c.pat -= dt;
  const gone = SH.cust.filter(c => c.pat <= 0 && (!SH.blend || SH.blend.c !== c)); if (gone.length) { SH.lost += gone.length; SH.cust = SH.cust.filter(c => !gone.includes(c)); toast("😕 A customer got tired of waiting"); }
  if (SH.blend) { SH.blend.k += dt / (K.up.blender ? 0.7 : 1.4); if (SH.blend.k >= 1) { const c = SH.blend.c, S2 = SMOOTHIES[SH.blend.want], tip = Math.round((c.pat / c.max) * 4 * (K.up.decor ? 1.25 : 1));
      SH.coins += S2.price; SH.tips += tip; SH.served++; SH.cust = SH.cust.filter(x => x !== c); SH.blend = null; try { SFX.coin(); } catch (e) {} toast(`${S2.emoji} Served! +${S2.price} 🪙${tip ? " +" + tip + " tip" : ""}`); } }
  if (SH.t <= 0) return shackClose();
  if ((SH.drawT = (SH.drawT || 0) - dt) <= 0) { SH.drawT = 0.15; shackDraw(); }
}
function shackClose() {
  SH.on = false; const D = diveSave(), K = shackSave(), total = SH.coins + SH.tips;
  D.inv.grapes = SH.stock.grapes; D.inv.seaweed = SH.stock.seaweed; K.mango = SH.stock.mango; save.coins += total; K.evenings++; const best = total > K.best; if (best) K.best = total; persist(); refreshCoins(); state = "menu";
  funScreen("🌙 Shack closed!", `<div class="panel" style="padding:18px;text-align:center"><h2>🪙 ${total} coins tonight</h2><p style="font-weight:700">${SH.served} smoothies served · ${SH.tips} in tips · ${SH.lost} customers left${best ? "<br>🏅 Best evening ever!" : ""}</p><p>Dive tomorrow for more 🫐 sea grapes and 🌿 seaweed!</p><button class="big" id="shDone">🏖️ Beach hut</button></div>`, "bgPark");
  $("shDone").onclick = () => beachHut();
}
{ const _stS = step; step = function (dt) { _stS(dt); if (state === "shack") shackTick(dt); }; }
window.__shack = { SH, shackEvening, shackRun, shackServe, shackSave };
