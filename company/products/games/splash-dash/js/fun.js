"use strict";
// Splash Dash round 2: Wild Race, Animal Cup, diving, synchro show, daily challenges + lucky chest,
// photo finish + confetti, emotes, pets, achievements. Shares globals with game.js / world.js.

const pick = a => a[(Math.random() * a.length) | 0];
const strHash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const funBits = [];   // extra scene objects for the current race
function clearFun() { for (const o of funBits) { if (o.parent) o.parent.remove(o); } funBits.length = 0; if (typeof parkG !== "undefined") parkG.visible = false; if ($("joustMeter")) $("joustMeter").style.display = "none"; shieldMesh.visible = false; diveRig.visible = false; tidalMesh.visible = false; document.body.classList.remove("wildMode", "diving", "synchroMode"); $("judges").classList.remove("on"); }

// ---------------- achievements ----------------
const achQ = []; let achT = 0;
function award(id) {
  if (!save.ach || save.ach[id]) return; const A = ACHS.find(a => a.id === id); if (!A) return;
  save.ach[id] = Date.now(); save.coins += A.coins;
  if (id === "champion" && !save.owned.cap.includes("gold")) save.owned.cap.push("gold");
  if (id === "triple" && !save.owned.gog.includes("rocket")) save.owned.gog.push("rocket");
  if (id === "cup" && !save.owned.pet.includes("turtle")) save.owned.pet.push("turtle");
  persist(); achQ.push(A);
}
function achTick(dt) {
  const el = $("achToast"); if (achT > 0) { achT -= dt; if (achT <= 0) el.classList.remove("on"); return; }
  const A = achQ.shift(); if (!A) return;
  el.innerHTML = `<img src="art/s2_badge.webp" alt="" onerror="this.replaceWith('🏅')"><div><b>🏅 ${A.name}</b><small>${A.real || A.tip} · 🪙 +${A.coins}</small></div>`;
  el.classList.add("on"); achT = 3; try { SFX.fanfare(); } catch (e) {}
}
function renderAch() {
  const got = Object.keys(save.ach).length;
  funScreen("🏅 Achievements", `<p class="panel" style="padding:8px 12px;font-weight:700">${got} / ${ACHS.length} unlocked. Secret ones show “???” until you find them.</p><div class="achGrid">` +
    ACHS.map(A => { const ok = !!save.ach[A.id]; return `<div class="ach panel ${ok ? "" : "lock"}"><img src="art/s2_badge.webp" alt="" data-fb="🏅"><b>${ok || !A.secret ? A.name : "???"}</b><small>${ok ? (A.real || A.tip) : A.tip}</small><small>🪙 ${A.coins}</small></div>`; }).join("") + `</div>`);
}

// ---------------- daily challenges + chest ----------------
function todayKey() { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function daily() {
  const k = todayKey();
  if (!save.daily || save.daily.day !== k) {
    const r = rng(strHash(k)), poolD = DAILY.slice(), ids = [];
    while (ids.length < 3) ids.push(poolD.splice((r() * poolD.length) | 0, 1)[0].id);
    save.daily = { day: k, ids, prog: {}, done: {}, chest: 0 }; persist();
  }
  return save.daily;
}
function dailyEvent(ev, data = {}) {
  const D = daily(); let changed = false;
  for (const id of D.ids) {
    if (D.done[id]) continue; const c = DAILY.find(x => x.id === id); if (!c || c.ev !== ev) continue; let ok = false;
    if (ev === "win") ok = data.stroke === c.stroke;
    else if (c.count) { D.prog[id] = (D.prog[id] || 0) + 1; ok = D.prog[id] >= c.n; changed = true; }
    else if (ev === "wild") ok = data.n <= c.n;
    else if (c.n != null) ok = data.n >= c.n; else ok = true;
    if (ok) { D.done[id] = 1; save.coins += 40; toast("📅 Daily challenge done! 🪙 +40"); changed = true; }
  }
  if (D.ids.every(i => D.done[i]) && !D.chest) { D.chest = 1; changed = true; setTimeout(() => toast("🎁 All 3 dailies done — open your chest on the menu!"), 1900); }
  if (changed) persist();
}
function renderDaily() {
  const D = daily(), el = $("dailyBox"); if (!el) return;
  el.innerHTML = `<b>📅 Today</b>` + D.ids.map(id => { const c = DAILY.find(x => x.id === id); const pr = c.count ? ` (${Math.min(c.n, D.prog[id] || 0)}/${c.n})` : ""; return `<span class="dch ${D.done[id] ? "ok" : ""}">${D.done[id] ? "✅" : "⬜"} ${c.text}${pr}</span>`; }).join("") +
    (D.chest === 1 ? `<button class="big" id="chestBtn" style="font-size:15px;padding:6px 14px">🎁 Open chest!</button>` : D.chest === 2 ? `<span class="dch ok">🎁 Opened — new ones tomorrow</span>` : `<span class="dch">🎁 Finish all 3 for a treasure chest (+40 🪙 each)</span>`);
  const b = $("chestBtn"); if (b) b.onclick = openChest;
}
const PRIZES = [
  { t: "🪙 50", c: "#ffd23a", f: () => coinsPrize(50) }, { t: "🐾 Pet", c: "#ff8ab8", f: () => itemPrize("pet") }, { t: "🪙 100", c: "#5ad06a", f: () => coinsPrize(100) },
  { t: "👙 Silly suit", c: "#3ab0ff", f: () => itemPrize("suit") }, { t: "🪙 150", c: "#ff8a2a", f: () => coinsPrize(150) }, { t: "💪 +60 practice", c: "#9a5ae0", f: () => xpPrize() },
  { t: "🪙 250", c: "#22b8b0", f: () => coinsPrize(250) }, { t: "🦆 JACKPOT 500", c: "#e8453c", f: () => coinsPrize(500) }
];
function coinsPrize(n) { save.coins += n; return "🪙 +" + n + " coins!"; }
function itemPrize(cat) {
  const list = SHOP[cat].filter(i => !save.owned[cat].includes(i.id) && !i.secret && i.id !== "none" && (cat !== "suit" || i.silly));
  if (!list.length) return coinsPrize(120); const it = pick(list); save.owned[cat].push(it.id); return "🎉 New " + (cat === "pet" ? "pet" : "swimsuit") + ": " + it.name + "!";
}
function xpPrize() { const k = pick(["spd", "sta", "tec"]); if (save.stats[k] >= 10) return coinsPrize(120); save.xp[k] += 60; while (save.xp[k] >= 100 && save.stats[k] < 10) { save.xp[k] -= 100; save.stats[k]++; } return "💪 +60 " + STATS[k].name + " practice!"; }
let spinning = false;
function openChest() {
  const D = daily(); if (D.chest !== 1 || spinning) return;
  const wheel = $("wheel"); wheel.style.transition = "none"; wheel.style.transform = "rotate(0deg)";
  $("wheelPrizes").innerHTML = PRIZES.map((p, i) => `<span style="background:${p.c}">${p.t}</span>`).join("");
  $("spinRes").textContent = "Tap SPIN!"; $("spinGo").style.display = ""; $("spinOk").style.display = "none"; $("spinOv").classList.add("on");
}
function spin() {
  if (spinning) return; spinning = true; $("spinGo").style.display = "none";
  const k = (Math.random() * PRIZES.length) | 0, wheel = $("wheel"), deg = 360 * 5 + (360 - (k * 45 + 22.5));
  void wheel.offsetWidth; wheel.style.transition = simMode ? "none" : "transform 3.2s cubic-bezier(.15,.85,.2,1)"; wheel.style.transform = `rotate(${deg}deg)`;
  try { SFX.coin(); } catch (e) {}
  setTimeout(() => { const D = daily(); D.chest = 2; const txt = PRIZES[k].f(); award("chest"); persist(); $("spinRes").textContent = txt; $("spinOk").style.display = ""; spinning = false; refreshCoins(); confettiDom(); try { SFX.fanfare(); } catch (e) {} }, simMode ? 0 : 3300);
  return k;
}
function confettiDom() { const box = $("spinOv"); for (let i = 0; i < 40; i++) { const s = document.createElement("i"); s.className = "cfd"; s.style.left = Math.random() * 100 + "%"; s.style.background = pick(["#ff5a5a", "#ffd23a", "#3ab0ff", "#5ad06a", "#ff6ad8"]); s.style.animationDelay = Math.random() * 0.4 + "s"; box.appendChild(s); setTimeout(() => s.remove(), 2200); } }

// ---------------- emotes ----------------
const EMOTES = ["😄", "😎", "💦", "🏆"], RIVAL_EMO = ["😤", "😮", "😂", "👍", "🤩", "😅"];
const emoBubbles = [];
function emote(n, who) {
  const owner = who || (state === "results" ? stageModel : race && race.me && race.me.model); if (!owner) return;
  const d = document.createElement("div"); d.className = "emo"; d.textContent = typeof n === "number" ? EMOTES[n] : n; document.body.appendChild(d);
  emoBubbles.push({ d, m: owner, t: 1.8 });
  if (!who && race && race.sw && Math.random() < 0.7) { const others = race.sw.filter(e => !e.isMe && e.model); if (others.length) setTimeout(() => emote(pick(RIVAL_EMO), pick(others).model), 600); }
}
const _ev = new THREE.Vector3();
function emoTick(dt) {
  for (let i = emoBubbles.length - 1; i >= 0; i--) {
    const b = emoBubbles[i]; b.t -= dt; if (b.t <= 0 || !b.m.g.parent) { b.d.remove(); emoBubbles.splice(i, 1); continue; }
    b.m.g.getWorldPosition(_ev); _ev.y += 1.9; _ev.project(camera);
    b.d.style.left = ((_ev.x + 1) / 2 * innerWidth) + "px"; b.d.style.top = ((1 - _ev.y) / 2 * innerHeight - (b.t > 100 ? 0 : (1.8 - b.t) * 20)) + "px"; b.d.style.opacity = Math.min(1, b.t * 2); b.d.style.display = _ev.z > 1 ? "none" : "";
  }
}

// ---------------- pets ----------------
let petSp = null, petId = null;
function petTick(dt) {
  const id = save.eq.pet || "none";
  let owner = null, side = 0.9, behind = 1.1;
  if (state === "locker") owner = lockerModel; else if (state === "results") owner = stageModel; else if (state === "house") owner = typeof houseMe !== "undefined" ? houseMe : null;
  else if (state === "race" && race && race.me && race.me.model && (race.kind === "pool" || race.kind === "relay" || race.kind === "ocean" || race.kind === "train")) owner = race.me.model;
  if (id === "none" || !owner || !owner.g.parent) { if (petSp) petSp.visible = false; return; }
  if (!petSp || petId !== id) {
    if (petSp) scene.remove(petSp); petId = id;
    const m = new THREE.SpriteMaterial({ map: emojiTex({ duck: "🐥", octo: "🐙", star: "⭐", turtle: "🐢" }[id] || "🐾"), transparent: true, depthWrite: false });
    new THREE.TextureLoader().load("art/i_pet_" + id + ".webp", t => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; }, undefined, () => {});
    petSp = new THREE.Sprite(m); petSp.renderOrder = 4; scene.add(petSp);
  }
  petSp.visible = true; const g = owner.g, h = g.rotation.y, t = tWorld;
  if (state === "race") {
    const tx = g.position.x + Math.cos(h) * side - Math.sin(h) * behind, tz = g.position.z - Math.sin(h) * side - Math.cos(h) * behind;
    petSp.position.x += (tx - petSp.position.x) * Math.min(1, dt * 4); petSp.position.z += (tz - petSp.position.z) * Math.min(1, dt * 4);
    petSp.position.y = (race.kind === "ocean" ? waveH(petSp.position.x, petSp.position.z, t) : 0) + 0.3 + Math.sin(t * 5) * 0.08; petSp.scale.set(0.75, 0.75, 1);
  } else { petSp.position.set(g.position.x + 0.75, g.position.y + 0.35 + Math.abs(Math.sin(t * 3)) * 0.15, g.position.z + 0.1); petSp.scale.set(0.6, 0.6, 1); }
}

// ---------------- Wild Race ----------------
const wildMats = {};
function wildSprite(type) {
  if (!wildMats[type]) { const m = wildMats[type] = new THREE.SpriteMaterial({ map: emojiTex(type === "cannon" ? "💣" : WILD[type].emoji), transparent: true, depthWrite: false });
    new THREE.TextureLoader().load("art/s2_" + type + ".webp", t => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; }, undefined, () => {}); }
  const sp = new THREE.Sprite(wildMats[type]); sp.renderOrder = 3; scene.add(sp); funBits.push(sp); return sp;
}
const tidalMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, POOL_LEN + 2, 20, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x4ad0ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, roughness: 0.2 }));
tidalMesh.rotation.x = Math.PI / 2; tidalMesh.visible = false; scene.add(tidalMesh);
function setupWild() {
  race.wild = true; race.items = []; race.cannonT = rnd(6, 9); race.tidalT = rnd(10, 13); race.cannon = null; race.tidal = null;
  document.body.classList.add("wildMode");
  for (const e of race.sw) { let d = 6 + rnd(0, 2); while (d < race.total - 3) { const bad = Math.random() < 0.5; addItem(e, d, bad ? pick(["duck", "ball", "flamingo"]) : pick(["fin", "shield", "wave", "fin"])); d += rnd(5, 8); } }
  P.duck = 0; P.duckCd = 0; P.fin = 0; P.wave = 0; P.shield = false; P.bonks = 0;
}
function addItem(e, d, type) { const sp = wildSprite(type); const s = WILD[type].good ? 0.9 : 1.15; sp.scale.set(s, s, 1); race.items.push({ e, d, type, sp, used: false, ph: Math.random() * 6 }); }
function zAt(d) { const lap = Math.floor(d / POOL_LEN), s = d - lap * POOL_LEN; return lap % 2 === 0 ? s : POOL_LEN - s; }
function duckIn() { if (!race || !race.wild || P.duckCd > 0) return; P.duck = 0.75; P.duckCd = 1.0; const p = race.me.model.g.position; splash(p.x, 0, p.z, 10, 1.4, 1.6); SFX.splash(0.4); qual("⬇ DUCK!", "#2f8fe0"); }
function wildHit(e, what) {
  if (e.isMe) {
    if (P.duck > 0) { qual("DUCKED UNDER! 🙌", "#2fae6a"); return; }
    if (P.shield) { P.shield = false; msg("🫧 Shield popped!", 0.8, ""); SFX.good(); return; }
    e.v *= 0.35; P.bonks++; P.stam = Math.max(0, P.stam - 0.06); if (typeof tumble === "function") tumble(e.model, 0.45); msg("BONK! " + what, 0.9, "Duck under with S / ↓ next time"); SFX.bad();
  } else { if (Math.random() < 0.5 || (e.duckT || 0) > 0) return; e.v *= 0.4; }
  const p = e.model.g.position; splash(p.x, 0.2, p.z, 16, 2, 2.5);
}
function wildTick(dt) {
  $("tDuck").textContent = "⬇ DUCK";
  const T = race.T, me = race.me;
  P.duck = Math.max(0, P.duck - dt); P.duckCd = Math.max(0, P.duckCd - dt);
  for (const it of race.items) {
    const e = it.e, lap = Math.floor(it.d / POOL_LEN); it.sp.visible = !it.used && e.lap === lap && e.st !== "fin";
    if (!it.sp.visible) continue;
    let x = e.x; if (it.type === "ball") x += Math.sin(tWorld * 2 + it.ph) * 0.5;
    it.sp.position.set(x, 0.3 + Math.abs(Math.sin(tWorld * (it.type === "ball" ? 4 : 2) + it.ph)) * (it.type === "ball" ? 0.5 : 0.12), zAt(it.d));
    if (WILD[it.type].good) it.sp.material.rotation = Math.sin(tWorld * 3 + it.ph) * 0.2;
    if (e.st === "swim" && Math.abs(e.dist - it.d) < 0.55) {
      it.used = true; const W = WILD[it.type];
      if (W.good) {
        if (e.isMe) { if (it.type === "fin") P.fin = 3; if (it.type === "shield") P.shield = true; if (it.type === "wave") P.wave = 3; msg(W.emoji + " " + W.name + "!", 0.9, W.tip); SFX.ring(); }
        else e.boost = 3;
      } else wildHit(e, W.emoji);
    }
  }
  // cannonball jumper
  if (!race.cannon && (race.cannonT -= dt) <= 0 && T > 2) {
    const lanes = race.sw.filter(e => e.st === "swim" && race.total - e.dist > 8); const e = Math.random() < 0.5 && lanes.includes(me) ? me : lanes.length ? pick(lanes) : null;
    if (e) { const d = e.dist + 5 + e.v * 1.2; race.cannon = { e, d, t: 1.3, sp: wildSprite("cannon") }; race.cannon.sp.scale.set(1.3, 1.3, 1); if (e === me) msg("💣 CANNONBALL!", 1, "Duck (S / ↓) when it lands!"); else toast("💣 Cannonball into " + e.name + "'s lane!"); }
    race.cannonT = rnd(8, 12);
  }
  if (race.cannon) {
    const c = race.cannon; c.t -= dt; const z = zAt(Math.min(c.d, race.total - 0.5)); c.sp.position.set(c.e.x + 1.6 * Math.max(0, c.t), 0.4 + Math.max(0, c.t) * 5, z);
    if (c.t <= 0) { splash(c.e.x, 0.2, z, 60, 3.2, 5); ripple(c.e.x, 0, z, 2.6); SFX.bigSplash(); c.sp.visible = false;
      for (const e of race.sw) if (e.x === c.e.x && e.st === "swim" && Math.abs(e.dist - c.d) < 2.2) wildHit(e, "💦 SPLOOSH!");
      race.cannon = null; }
  }
  // tidal wave sweeping across the pool
  if (!race.tidal && (race.tidalT -= dt) <= 0) { race.tidal = { t: 1.6 }; msg("🌊 TIDAL WAVE!", 1.2, "Duck now (S / ↓)!"); for (const e of race.sw) if (!e.isMe) e.duckT = Math.random() < 0.5 ? 2 : 0; }
  if (race.tidal) {
    const w = race.tidal; w.t -= dt; const k = 1 - w.t / 1.6; tidalMesh.visible = true; tidalMesh.position.set(-POOL_W / 2 - 2 + k * (POOL_W + 4), 0, POOL_LEN / 2); tidalMesh.rotation.z = 0;
    if (Math.random() < 0.6) splash(tidalMesh.position.x, 0.6, rnd(0, POOL_LEN), 4, 1.5, 3);
    for (const e of race.sw) { if (e.tidalHit === w || e.st !== "swim") continue; if (Math.abs(e.x - tidalMesh.position.x) < 0.8) { e.tidalHit = w; wildHit(e, "🌊"); } }
    if (w.t <= 0) { race.tidal = null; tidalMesh.visible = false; race.tidalT = rnd(11, 15); }
  }
  for (const e of race.sw) { if (e.duckT > 0) e.duckT -= dt; if (e.boost > 0) e.boost -= dt; }
  shieldMesh.visible = !!P.shield; if (P.shield) { shieldMesh.position.copy(me.model.g.position); shieldMesh.position.y += 0.1; shieldMesh.scale.setScalar(1 + Math.sin(tWorld * 6) * 0.05); }
}
function wildPlayerPhys(e, dt) {
  if (P.fin > 0) { P.fin -= dt; e.v = Math.min(e.v + 2.4 * dt, 3.1); if (Math.random() < dt * 20) splash(e.model.g.position.x, 0.1, e.model.g.position.z - e.fwd * 0.9, 3, 0.8, 1.2); }
  if (P.wave > 0) { P.wave -= dt; e.v = Math.max(e.v, 2.6); if (Math.random() < dt * 25) splash(e.model.g.position.x + rnd(-0.6, 0.6), 0.3, e.model.g.position.z - e.fwd * 0.4, 3, 1.2, 2.2); }
}

// ---------------- Animal Cup ----------------
function addAnimal(kind) { const m = makeAnimal(kind); scene.add(m.g); models.push(m); return m; }
function cupDef(i) { const c = CUP[i]; const others = Object.keys(ANIMALS).filter(k => k !== c.star); return { kind: "pool", cup: true, id: c.id, title: c.title, laps: c.laps, rivals: [c.star, ...others], star: c.star, meet: c.meet, meetName: "🐬 Animal Cup" }; }
const cupOpen = i => i === 0 || !!save.cup[CUP[i - 1].id];
function renderCup() {
  funScreen("🐬 Animal Cup", `<p class="panel" style="padding:8px 12px;font-weight:700">Race against 5 animals! Each race has a star animal with a special trick. Finish top 3 to unlock the next race. Win the Dolphin Final for a secret pet.</p><div class="evs">` +
    CUP.map((c, i) => { const md = save.cup[c.id], open = cupOpen(i), A = ANIMALS[c.star];
      return `<button class="ev panel ${open ? "" : "lock"}" data-cup="${i}" ${open ? "" : "disabled"}><img class="por" src="art/a_${c.star}.webp" data-fbc="${hex(A.cap)}" data-fbt="${A.emoji}"><span><b>${c.title}</b><small>${A.name}: ${A.tip}${md ? " · " + ["🥇", "🥈", "🥉"][md - 1] : ""}</small></span></button>`; }).join("") + `</div>`);
  $("funBody").querySelectorAll("[data-cup]").forEach(b => b.onclick = () => { preFrom = "cup"; openPre(cupDef(+b.dataset.cup)); });
}

// ---------------- photo finish ----------------
function photoTick(dt, realDt) {
  const me = race.me;
  if (!race.photoDone && !race.slow && me.st === "swim" && race.total - me.dist < 1.4 && race.kind !== "train") {
    const close = race.sw.find(e => !e.isMe && (e.st === "swim" || (e.st === "fin" && race.T - e.time < 0.25)) && Math.abs(e.dist - me.dist) < 0.6);
    if (close) { race.slow = 2.4; race.photoDone = true; race.photoRival = close; $("photoFx").classList.add("on"); }
  }
  if (race.slow > 0) { race.slow -= realDt; if (race.slow <= 0 || (me.st === "fin" && race.photoRival.st === "fin" && race.slow < 1.6)) { race.slow = 0; $("photoFx").classList.remove("on"); if (me.time != null && race.photoRival.time != null) { const m = Math.abs(me.time - race.photoRival.time); flashPhoto(me.time < race.photoRival.time ? `📸 You win by ${m.toFixed(2)} s!` : `📸 ${race.photoRival.name} wins by ${m.toFixed(2)} s!`); if (me.time < race.photoRival.time) race.photoWin = m; } } }
}
function flashPhoto(txt) { const f = $("photoFlash"); f.textContent = txt; f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); try { SFX.beep(true); } catch (e) {} }
function photoCam(v, l) { const me = race.me, p = me.model.g.position, last = race.laps.length - 1, fz = last % 2 === 0 ? POOL_LEN : 0, f = last % 2 === 0 ? 1 : -1; v.set(p.x + 3.2, 0.9, fz - f * 0.6); l.set(p.x - 0.5, 0.1, fz - f * 2.2); }

// ---------------- diving ----------------
let diverWrap = null;
const DIVE_TOP = { d3: [3.24, 1.0], d10: [10.15, 0.4], dsplash: [5.13, 0.3] };
function setupDive(def) {
  clearModels(); clearOcean(); clearFun(); showWorld("pool"); venueMood = 0; applyMood();
  diveRig.visible = true; for (const k in diveParts) diveParts[k].visible = k === def.ev;
  document.body.classList.add("diving");
  const D = DIVES[def.ev];
  race = { def, kind: "dive", T: 0, phase: "dive", round: 0, rounds: 3, sw: [], penalty: 0, you: [], rivals: D.rivals.map(id => ({ id, name: RIVALS[id].name, scores: [] })), dv: null };
  P = newP();
  const m = addModel(myLook()); diverWrap = new THREE.Group(); scene.add(diverWrap); funBits.push(diverWrap); scene.remove(m.g); diverWrap.add(m.g); m.g.position.y = -0.75;
  race.me = { model: m, isMe: true, id: "you", name: "You", st: "dive" };
  newDive(); SFX.ambient("crowd");
}
function newDive() {
  const [top, edge] = DIVE_TOP[race.def.ev];
  race.dv = { phase: "ready", t: 0, y: top + 0.75, z: edge - 0.35, vy: 0, vz: 0, th: 0, tw: 0, twT: 0, auto: false, pressed: false, tuckAtEntry: false };
  diverWrap.position.set(0, race.dv.y, race.dv.z); diverWrap.rotation.set(0, 0, 0); race.me.model.g.rotation.set(0, 0, 0); race.me.model.g.visible = true;
  $("judges").classList.remove("on"); $("diveMeter").style.display = "";
  msg("Dive " + (race.round + 1) + " of 3", 1.2, "Press Space (↩ GO) when the bar is at the TOP");
}
function diveInput(a) {
  const dv = race.dv; if (!dv) return;
  if ((a === "act" || a === "B") && dv.phase === "ready") jump(false);
  else if ((a === "L" || a === "R") && dv.phase === "air") { dv.twT += 0.5; qual("TWIST ½", "#9a5ae0"); }
}
function meterVal(t) { return (Math.sin(t * 2.6 - Math.PI / 2) + 1) / 2; }
function jump(auto) {
  const dv = race.dv, q = auto ? 0.15 : meterVal(dv.t), D = race.def.ev;
  dv.phase = "air"; dv.auto = auto; dv.q = q; dv.vy = 2.4 + 3.2 * q + (D === "d3" ? 1.0 : 0); dv.vz = 1.1;
  $("diveMeter").style.display = "none";
  qual(auto ? "SLIPPED! 😱" : q > 0.85 ? "GREAT JUMP!" : q > 0.55 ? "OK JUMP" : "WEAK JUMP", q > 0.85 ? "#2fae6a" : "#e0a020");
  if (D === "d3") SFX.good();
}
function updateDive(dt) {
  const dv = race.dv, m = race.me.model; race.T += dt; dv.t += dt;
  const tuck = !!held.duck;
  if (dv.phase === "ready") {
    const v = meterVal(dv.t); $("diveBar").style.bottom = (v * 100) + "%";
    poseSwimmer(m, "free", "ready", tWorld, dt); m.body.position.y -= 0.1;
    if (dv.t > 5) jump(true);
  } else if (dv.phase === "air") {
    dv.vy -= 9.8 * dt; dv.y += dv.vy * dt; dv.z += dv.vz * dt;
    const rate = dv.auto ? 0.25 : tuck ? 2.0 : 0.42; dv.th += rate * dt;
    dv.tw += Math.sign(dv.twT - dv.tw) * Math.min(Math.abs(dv.twT - dv.tw), 2.2 * dt);
    poseSwimmer(m, "free", tuck ? "tuck" : "straight", tWorld, dt);
    if (!m.isRig) m.body.position.y -= 0.72; // keep the centre of the body on the spin point
    diverWrap.position.set(0, dv.y, dv.z); diverWrap.rotation.x = dv.th * TAU; m.g.rotation.y = dv.tw * TAU;
    if (dv.y <= 0.35) { dv.tuckAtEntry = tuck; enterWater(); }
  } else if (dv.phase === "under") {
    dv.y -= dt * 2; diverWrap.position.y = dv.y; if (dv.t > 1.0) { m.g.visible = false; showJudges(); }
  } else if (dv.phase === "judge") {
    if (dv.t > (simMode ? 0.1 : 3.4)) nextRound();
  }
}
function enterWater() {
  const dv = race.dv, D = DIVES[race.def.ev], f = ((dv.th % 1) + 1) % 1, headErr = Math.abs(f - 0.5), feetErr = Math.min(f, 1 - f);
  const twistOk = Math.abs(dv.tw - dv.twT) < 0.05, halfS = Math.max(0, Math.round(dv.th * 2 - 1)), halfT = twistOk ? Math.round(dv.twT * 2) : 0;
  let kind, exec, splashSz;
  if (dv.tuckAtEntry) { kind = "cannon"; exec = 3; splashSz = 3.2; }
  else if (headErr < 0.13) { kind = headErr < 0.04 ? "rip" : "head"; exec = 10 - headErr * 40; splashSz = 0.3 + headErr * 8; }
  else if (feetErr < 0.12) { kind = "feet"; exec = 5.5 - feetErr * 20; splashSz = 1; }
  else { kind = "flop"; exec = 1; splashSz = 2.6; }
  if (!twistOk) exec -= 2;
  let dd = 1 + 0.35 * (kind === "head" || kind === "rip" ? halfS : Math.floor(halfS / 2) * 2 * 0.5) + 0.25 * halfT;
  if (D.splash) { dd = 1; exec = kind === "cannon" ? 6.6 + D.H * 0.3 + Math.min(1, Math.abs(dv.vy) / 12) : kind === "flop" ? 6 : kind === "feet" ? 3.5 : 1.5; }
  const z = dv.z; splash(0, 0.1, z, Math.round(20 + splashSz * 40), 1.2 + splashSz, 2 + splashSz * 2.2); ripple(0, 0, z, 1 + splashSz);
  splashSz > 2 ? SFX.bigSplash() : SFX.splash(0.5 + splashSz);
  dv.phase = "under"; dv.t = 0;
  const cards = JUDGES.map(J => clamp(Math.round((exec + J.mood + rnd(-0.6, 0.6)) * 2) / 2, 0, 10));
  const total = +(cards.reduce((a, b) => a + b, 0) * dd).toFixed(1);
  dv.result = { kind, cards, dd, total, halfS, halfT };
  const words = { rip: "RIP ENTRY! Barely a splash ✨", head: "Nice head-first entry!", feet: "Feet first — a pencil dive", flop: "BELLY FLOP! 💥 Ouch!", cannon: "CANNONBALL! 💣" };
  const soms = (halfS + 1) / 2, somTxt = (kind === "head" || kind === "rip") ? (Math.floor(soms) || "") + (soms % 1 ? "½" : "") + " somersault" + (soms > 1 ? "s" : "") : (halfS ? Math.round(halfS / 2) + " somersaults" : "No somersault");
  msg(words[kind], 1.6, somTxt + (halfT ? " · " + (halfT / 2) + " twists" : ""));
  if (kind === "rip") award("rip"); if (kind === "flop") award("belly"); if (kind === "cannon") { dailyEvent("cannon"); if (D.splash || splashSz > 3) award("cannon"); }
  if ((kind === "head" || kind === "rip") && halfS >= 6) award("triple");
  dailyEvent("dive", { n: total });
}
function showJudges() {
  const dv = race.dv, r = dv.result; dv.phase = "judge"; dv.t = 0;
  race.you.push(r.total);
  for (const R of race.rivals) { const avg = DIVES[race.def.ev].avg * rivalScale(3); R.scores.push(+(avg * rnd(0.78, 1.2)).toFixed(1)); }
  const sum = a => a.reduce((x, y) => x + y, 0).toFixed(1);
  const rows = [{ name: "You", id: "you", s: race.you }, ...race.rivals.map(R => ({ name: R.name, id: R.id, s: R.scores }))].sort((a, b) => sum(b.s) - sum(a.s));
  $("judges").innerHTML = `<div class="jrow">${JUDGES.map((J, i) => `<div class="jcard"><img src="art/j_${J.id}.webp" alt="" data-fbc="#ff8a5a" data-fbt="${["🦀", "🐦", "🦭"][i]}" class="por"><b>${r.cards[i]}</b><small>${J.name}</small></div>`).join("")}</div>
    <div class="jtot">${r.cards.join(" + ")} × ${r.dd.toFixed(2)} difficulty = <b>${r.total}</b></div>
    <div class="jtable">${rows.map((x, i) => `<div class="${x.id === "you" ? "me" : ""}"><span>${i + 1}. ${x.name}</span><span>${x.s.map(v => v.toFixed(1)).join(" · ")}</span><b>${sum(x.s)}</b></div>`).join("")}</div>`;
  fixImgs($("judges")); $("judges").classList.add("on");
}
function nextRound() {
  race.round++;
  if (race.round < race.rounds) { newDive(); return; }
  const sum = a => a.reduce((x, y) => x + y, 0);
  const rows = [{ id: "you", name: "You", t: sum(race.you), isMe: true }, ...race.rivals.map(R => ({ id: R.id, name: R.name, t: sum(R.scores) }))].sort((a, b) => b.t - a.t);
  const place = rows.findIndex(r => r.isMe) + 1;
  funResults(race.def.title, place, rows.map(r => ({ id: r.id, name: r.name, val: r.t.toFixed(1) + " pts", isMe: r.isMe })), sum(race.you).toFixed(1) + " points");
}

// ---------------- synchro show ----------------
let synT = 0;
function setupSynchro(def) {
  clearModels(); clearOcean(); clearFun(); showWorld("pool"); venueMood = 2; applyMood();
  document.body.classList.add("synchroMode");
  const S = SYNCHRO[def.routine], r = rng(strHash(def.routine)), bt = S.beat * (save.diff === "easy" ? 1.12 : 1);
  const notesL = []; let t = 2.4, prev = "";
  for (let i = 0; i < S.n; i++) { let k; do k = S.keys[(r() * S.keys.length) | 0]; while (k === prev && (k === "A" || k === "D")); prev = k; notesL.push({ t, k, res: null }); t += bt * ((i % 8 === 7) ? 2 : 1); }
  race = { def, kind: "synchro", T: -1.2, phase: "swim", sw: [], notes: notesL, beat: bt, end: t + 1.2, score: 0, combo: 0, maxCombo: 0, hits: 0, beatI: -1, team: [] };
  P = newP();
  const looks = [myLook(), ...TEAM.map(T => rivalLook(T.id, T.cap))];
  looks.forEach((lk, i) => { const m = addModel(lk); m.g.position.set(-2.4 + i * 1.6, -0.45, 12.5); m.g.rotation.y = Math.PI; race.team.push({ m, mv: null, q: [] }); });
  race.me = { model: race.team[0].m, isMe: true, id: "you", name: "You", st: "swim" };
  SFX.ambient("crowd");
}
const SYN_TXT = { L: "L", R: "R", B: "🙌", A: "🌀", D: "⬇" };
function synchroInput(a) {
  const map = { L: "L", R: "R", B: "B", act: "A", duck: "D" }, k = map[a]; if (!k) return;
  const t = inputT(), wP = 0.075 * DF().win, wG = 0.17 * DF().win;
  let best = null; for (const n of race.notes) { if (n.res) continue; const d = Math.abs(n.t - t); if (d <= wG && (!best || d < Math.abs(best.t - t))) best = n; }
  if (!best || best.k !== k) { race.combo = 0; qual("OOPS!", "#e0574a"); SFX.bad(); if (best && best.k !== k) { best.res = "miss"; teamOops(); } return; }
  const d = Math.abs(best.t - t); best.res = d <= wP ? "perfect" : "good";
  race.combo++; race.maxCombo = Math.max(race.maxCombo, race.combo); race.hits++;
  race.score += (best.res === "perfect" ? 100 : 60) + Math.min(50, race.combo * 2);
  qual(best.res === "perfect" ? "PERFECT! ✨" : "GOOD", best.res === "perfect" ? "#2fae6a" : "#2f8fe0"); if (best.res === "perfect") SFX.perfect(); else SFX.good();
  race.team.forEach((tm, i) => { tm.mv = { k, t0: race.T + i * 0.07 }; });
  crowd.hype = Math.min(1, crowd.hype + 0.08);
}
function teamOops() { const tm = pick(race.team.slice(1)); tm.mv = { k: "oops", t0: race.T }; const p = tm.m.g.position; splash(p.x, 0.1, p.z, 16, 1.6, 2.4); }
function updateSynchro(dt) {
  const T0 = race.T; race.T += dt; const T = race.T;
  if (T0 < 0 && T >= 0) msg("🎵 Showtime!", 1.2, "Press each move when it reaches the ring");
  const bi = Math.floor((T - 2.4) / race.beat); if (bi !== race.beatI && T >= 2.4 - 0.01 && T < race.end) { race.beatI = bi; SFX.beat(bi); }
  for (const n of race.notes) if (!n.res && T - n.t > 0.17 * DF().win) { n.res = "miss"; race.combo = 0; qual("MISS", "#e0574a"); teamOops(); }
  race.team.forEach((tm, i) => {
    const m = tm.m; poseSwimmer(m, "free", "stand", tWorld + i, dt); m.g.position.y = -0.45 + Math.sin(tWorld * 2 + i) * 0.04;
    const mv = tm.mv; if (!mv) return; const age = T - mv.t0; if (age < 0) return; if (age > 0.55) { tm.mv = null; return; }
    const k = age / 0.55, up = Math.sin(k * Math.PI), [aL, aR] = m.arms;
    if (m.isRig) { if (mv.k === "L" || mv.k === "B") m.armUp(-1, up); if (mv.k === "R" || mv.k === "B") m.armUp(1, up); }
    else { if (mv.k === "L" || mv.k === "B") { aL.rotation.x = Math.PI * 0.97 * (1 - up) + 0.1 * up; aL.rotation.y = -0.5 * up; }
    if (mv.k === "R" || mv.k === "B") { aR.rotation.x = Math.PI * 0.97 * (1 - up) + 0.1 * up; aR.rotation.y = 0.5 * up; } }
    if (mv.k === "A") m.body.rotation.y = k * TAU;
    if (mv.k === "D") { m.g.position.y -= up * 1.1; if (age > 0.5 && !mv.sp) { mv.sp = 1; splash(m.g.position.x, 0.1, m.g.position.z, 14, 1.4, 3); } }
    if (mv.k === "oops") { m.body.rotation.z = up * 0.9; m.mood("sad"); }
  });
  crowd.hype = Math.max(0, crowd.hype - dt * 0.15); SFX.crowdLevel(crowd.hype);
  if (T > race.end && race.phase !== "done") {
    race.phase = "done"; const maxS = race.notes.length * 100 + race.notes.reduce((a, n, i) => a + Math.min(50, (i + 1) * 2), 0);
    const pct = race.score / maxS, stars = pct >= 0.8 ? 3 : pct >= 0.6 ? 2 : pct >= 0.35 ? 1 : 0;
    dailyEvent("synchro", { n: stars }); if (stars === 3) award("synchro");
    const k = "s_" + race.def.routine; if (!save.synBest[k] || race.score > save.synBest[k]) save.synBest[k] = race.score; persist();
    funResults(race.def.title, stars ? 4 - stars : null, [], `${"⭐".repeat(stars)}${"☆".repeat(3 - stars)} · ${race.score} points · best combo ${race.maxCombo}`, stars ? "" : "The crowd fell asleep 😴 — try pressing the moves!");
  }
}
function synchroHUD() {
  $("tDuck").textContent = "⬇ DIVE"; $("rhythm").style.display = "";
  const T = race.T, W = $("track").clientWidth, PX = 200, tx = 46; let ni = 0;
  for (const n of race.notes) { if (n.res || ni >= notes.length) continue; const x = tx + (n.t - T) * PX; if (x > W + 40) break; const d = notes[ni++]; d.className = "note " + (n.k === "A" ? "S" : n.k === "D" ? "LR" : n.k); d.textContent = SYN_TXT[n.k]; d.style.display = ""; d.style.transform = `translateX(${x - 25}px)`; }
  for (; ni < notes.length; ni++) notes[ni].style.display = "none";
  $("place").textContent = race.score; $("clock").textContent = race.combo > 1 ? "🔥 combo ×" + race.combo : "🎵";
  $("hLap").textContent = "L / R arm up · W both · Space spin" + (SYNCHRO[race.def.routine].keys.includes("D") ? " · S dive" : "");
}
function diveHUD() {
  const dv = race.dv; $("place").textContent = "Dive " + Math.min(3, race.round + 1) + "/3"; $("clock").textContent = race.you.length ? "Total " + race.you.reduce((a, b) => a + b, 0).toFixed(1) : "🤸";
  $("hLap").textContent = dv && dv.phase === "air" ? "Hold S / ↓ = TUCK (flip faster) · A / D = twist · let go to straighten" : "Space at the top of the bar to jump";
  $("rhythm").style.display = "none"; $("tDuck").textContent = "⬇ TUCK";
}

// ---------------- shared results for dive + synchro ----------------
function funResults(title, place, rows, sub, extra) {
  document.body.classList.remove("racing", "diving", "synchroMode", "wildMode"); SFX.ambient(null); state = "results"; $("judges").classList.remove("on");
  const prize = place ? [60, 35, 20][place - 1] || 8 : 0; save.coins += prize; persist();
  const medal = place && place <= 3 ? ["gold", "silver", "bronze"][place - 1] : null;
  $("resImg").src = medal ? "art/m_" + medal + ".webp" : "art/p_you.webp"; $("resImg").style.display = "";
  $("resTitle").textContent = !place ? (extra || "No medal this time") : place === 1 ? "🥇 Gold!" : place === 2 ? "🥈 Silver!" : place === 3 ? "🥉 Bronze!" : ord(place) + " place";
  $("resSub").textContent = sub; $("resCoins").textContent = prize ? "🪙 +" + prize + " coins" : "No coins this time";
  $("resList").innerHTML = rows.map((r, i) => `<div class="res panel ${r.isMe ? "me" : ""}"><span class="pl">${i < 3 ? `<img class="md" src="art/m_${["gold", "silver", "bronze"][i]}.webp" data-fb="${["🥇", "🥈", "🥉"][i]}">` : i + 1}</span>${por(r.id)}<span class="nm">${r.name}</span><span>${r.val}</span></div>`).join("");
  fixImgs($("resList")); const def = race.def;
  $("resNext").style.display = "none"; $("resRetry").style.display = $("resMenu").style.display = ""; $("resRetry").onclick = () => beginRace(def); $("resMenu").textContent = "🏠 Menu"; $("resMenu").onclick = () => { leaveRace(); go("menu"); };
  if (save.sea && save.sea.funPending) { $("resMenu").textContent = "🏠 Home"; $("resMenu").onclick = () => { save.sea.funPending = false; endDay("fun"); }; }
  if (place === 1) SFX.fanfare(); else if (!place) SFX.sad();
  showStage(place && place <= 3 ? "celebrate" : "sad"); if (place === 1) confetti(-1.2, 2.4, -2.2, 140); showScreen("results");
}

// ---------------- after every pool / ocean race ----------------
function funRaceEnd(def, place, me) {
  const won = place === 1, oc = def.kind === "ocean";
  if (won) { award("first_win"); if (!oc) { const ss = [...new Set(def.laps)]; for (const s of ss) { save.wonStrokes[s] = 1; dailyEvent("win", { stroke: s }); } if (["free", "back", "breast", "fly"].every(s => save.wonStrokes[s])) award("all_strokes"); } else dailyEvent("win", { stroke: "free" }); }
  dailyEvent("perfects", { n: P.perfect });
  if (P.maxFlow >= 1) award("flow"); if (P.react != null && P.react < 0.15) award("lightning"); if ((P.pturns || 0) >= 3) award("turns3");
  if (oc) { dailyEvent("shells", { n: P.shells }); if (race.shells && P.shells >= race.shells.length) award("shells_all"); if ((P.dolphins || 0) >= 3) award("dolphin3"); }
  if (def.wild) { dailyEvent("wild", { n: place || 99 }); if (won) { award("wild_win"); if (!P.bonks) award("no_bonk"); } }
  if (def.cup) {
    const star = race.sw.find(e => e.id === def.star); if (me.time != null && star && (star.time == null || me.time < star.time)) { dailyEvent("animal"); if (def.star === "dolphin") award("beat_dolphin"); }
    if (place && place <= 3) { const old = save.cup[def.id]; if (!old || place < old) save.cup[def.id] = place; }
    if (def.id === "a5" && won) award("cup");
  }
  if (won && race.photoWin != null && race.photoWin < 0.2) award("photo");
  if (won && def.career && def.id === "c16") award("champion");
  if (won && def.boss) award("kraken");
  if (won && typeof giveSticker === "function") { const g = giveSticker(1); setTimeout(() => toast("🎴 New sticker: " + g[0].s.name + (g[0].shiny ? " 🌟" : "")), 1200); }
  if (won) confetti(-1.2, 2.4, -2.2, 140);
  persist();
}

// ---------------- menus for the new modes ----------------
function funScreen(title, html, cls) { $("fun").className = "screen on " + (cls || "bgMenu"); $("funTitle").textContent = title; $("funBody").innerHTML = html; fixImgs($("funBody")); }
function renderDiveSel() {
  funScreen("🤸 Diving", `<p class="panel" style="padding:8px 12px;font-weight:700">Space at the top of the bar to jump. <b>Hold S / ↓ to tuck</b> and flip faster, tap A / D to twist, then let go so you go in head-first. Three funny judges score every dive!</p><div class="tiles">` +
    Object.keys(DIVES).map(k => { const D = DIVES[k]; return `<button class="tile panel" data-dv="${k}"><span class="e">${D.emoji}</span><b>${D.name}</b><span>${D.tip}</span></button>`; }).join("") + `</div>`, "bgDive");
  $("funBody").querySelectorAll("[data-dv]").forEach(b => b.onclick = () => beginRace({ kind: "dive", ev: b.dataset.dv, title: DIVES[b.dataset.dv].name, id: "dv_" + b.dataset.dv }));
}
function renderSynSel() {
  funScreen("💃 Synchro Show", `<p class="panel" style="padding:8px 12px;font-weight:700">Lead your team in a water dance! Press each move as its note reaches the ring: <kbd>A</kbd>/<kbd>D</kbd> arm up, <kbd>W</kbd> both arms, <kbd>Space</kbd> spin, <kbd>S</kbd> dive. Your teammates copy you — miss one and someone goes splat!</p><div class="tiles">` +
    Object.keys(SYNCHRO).map(k => { const S = SYNCHRO[k]; return `<button class="tile panel" data-sy="${k}"><span class="e">${S.emoji}</span><b>${S.name}</b><span>${S.n} moves${save.synBest["s_" + k] ? " · best " + save.synBest["s_" + k] : ""}</span></button>`; }).join("") + `</div>`, "bgSyn");
  $("funBody").querySelectorAll("[data-sy]").forEach(b => b.onclick = () => beginRace({ kind: "synchro", routine: b.dataset.sy, title: SYNCHRO[b.dataset.sy].name, id: "sy_" + b.dataset.sy }));
}
function funTick(dt, realDt) {
  achTick(realDt); emoTick(realDt); petTick(dt); updateConfetti(dt);
}
$("spinGo").onclick = () => spin();
$("spinOk").onclick = () => { $("spinOv").classList.remove("on"); renderMenu(); refreshCoins(); };
