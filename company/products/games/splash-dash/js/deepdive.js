// Deep Dive + Sea-Life Journal. From the beach you swim down from the boat: sunny reef (0–10 m) → kelp forest (10–20 m) →
// twilight trench (20–40 m). Air is the tension: the tank drains faster the deeper you go; the bar flashes and beeps when low;
// if it runs out you are floated safely back up. Gather shells, sea glass and lost treasure; craft better gear at the beach hut
// (bigger tank, flippers, a torch for the dark trench, a sea scooter). Swim close to creatures to photo-scan them into your
// journal (54 cute creatures with fun facts; rare ones only at night or in a storm); finishing a page unlocks a suit.
// Calm and kind: no combat. Friends can dive with you and point things out.
const SEA_LIFE = [
  // [name, zone, emoji, fact, rare]  (order = Gemini sheet order: 9 per sheet)
  ["Clownfish", "reef", "🐠", "Lives safely inside stinging sea anemones."], ["Blue Tang", "reef", "🐟", "Can change its colour from bright blue to purple."], ["Sea Turtle", "reef", "🐢", "Can hold its breath for hours while it sleeps."],
  ["Starfish", "reef", "⭐", "Can grow back an arm if it loses one!"], ["Seahorse", "reef", "🦄", "The dads carry the babies in a pouch."], ["Parrotfish", "reef", "🐟", "Chomps coral and poops out white sand."],
  ["Pufferfish", "reef", "🐡", "Puffs up like a balloon when it's scared."], ["Red Crab", "reef", "🦀", "Walks sideways because of how its legs bend."], ["Moon Jellyfish", "reef", "🪼", "Has no brain, no heart and no bones."],
  ["Octopus", "reef", "🐙", "Has three hearts and blue blood."], ["Angelfish", "reef", "🐠", "Pairs often stay together for life."], ["Butterflyfish", "reef", "🐠", "Has a fake eye spot near its tail to trick others."],
  ["Moray Eel", "reef", "🐍", "Opens and shuts its mouth to breathe — it's not angry!"], ["Stingray", "reef", "🐟", "Flaps its fins like wings to 'fly' underwater."], ["Sea Urchin", "reef", "🦔", "Walks on hundreds of tiny tube feet."],
  ["Cleaner Shrimp", "reef", "🦐", "Runs a cleaning station where big fish get their teeth cleaned."], ["Lionfish", "reef", "🐟", "Its frilly fins look like a lion's mane."], ["Hermit Crab", "reef", "🐚", "Moves into a bigger shell when it grows."],
  ["Sea Otter", "kelp", "🦦", "Holds hands with friends while sleeping so they don't drift."], ["Garibaldi", "kelp", "🐠", "A bright orange fish that guards its little garden."], ["Leopard Shark", "kelp", "🦈", "A gentle shark that loves shallow kelp forests."],
  ["Harbor Seal", "kelp", "🦭", "Can sleep underwater and bob up to breathe."], ["Sea Lion", "kelp", "🦭", "Can walk on land using its big front flippers."], ["Giant Sea Bass", "kelp", "🐟", "Can live for over 70 years!"],
  ["Sea Slug", "kelp", "🐌", "Comes in amazing rainbow colours."], ["Spiny Lobster", "kelp", "🦞", "Squeaks by rubbing its antennae."], ["Kelp Crab", "kelp", "🦀", "Its shell is the same colour as the kelp it hides in."],
  ["Wolf Eel", "kelp", "🐍", "Not really an eel — it's a fish with a friendly face."], ["Rockfish", "kelp", "🐟", "Some kinds can live for 200 years!"], ["Bat Star", "kelp", "⭐", "A sea star with webbed arms like a bat."],
  ["Abalone", "kelp", "🐚", "Its shell is lined with shiny rainbow mother-of-pearl."], ["Decorator Crab", "kelp", "🦀", "Sticks seaweed on its back as a disguise."], ["Sheephead", "kelp", "🐟", "Starts life as a girl fish and can become a boy fish."],
  ["Trumpetfish", "kelp", "🐟", "Swims upright to hide among sea fans."], ["Sea Cucumber", "kelp", "🥒", "Breathes through its bottom!"], ["Kelp Bass", "kelp", "🐟", "Hangs around in the kelp like it's a forest."],
  ["Anglerfish", "trench", "🎣", "Has a glowing lure on its head like a fishing rod."], ["Lanternfish", "trench", "✨", "Glows with tiny lights along its body."], ["Dumbo Octopus", "trench", "🐙", "Flaps ear-like fins to swim, like Dumbo the elephant."],
  ["Comb Jelly", "trench", "🌈", "Flashes rainbow colours as it swims."], ["Hatchetfish", "trench", "🔦", "Shaped like an axe and glows from its belly."], ["Barreleye", "trench", "👀", "Has a see-through head!"],
  ["Sea Pig", "trench", "🐷", "A sea cucumber that walks along the deep seafloor."], ["Yeti Crab", "trench", "🦀", "Has furry arms where it grows its own food."], ["Giant Isopod", "trench", "🪲", "Can go years without eating."],
  ["Vampire Squid", "trench", "🦑", "Turns itself inside-out like a cape — but it's harmless."], ["Gulper Eel", "trench", "🐍", "Its mouth is bigger than its body!"], ["Glass Squid", "trench", "🦑", "Almost completely see-through."],
  ["Firefly Squid", "trench", "🦑", "Lights up the sea blue at night.", "night"], ["Whale Shark", "reef", "🦈", "The biggest fish in the world — and it only eats tiny plankton.", "rare"], ["Manta Ray", "reef", "🐟", "Does flips and loops at night to feed.", "night"],
  ["Humpback Whale", "kelp", "🐋", "Sings songs that travel for miles — listen in a storm!", "storm"], ["Giant Squid", "trench", "🦑", "Has eyes as big as dinner plates.", "night"], ["Glowing Plankton", "trench", "✨", "Billions of tiny lights that sparkle when you swim through.", "night"],
];
const ZONES = { reef: { name: "Sunny Reef", depth: [0, 10], col: 0x3ab8e8, fog: 60 }, kelp: { name: "Kelp Forest", depth: [10, 20], col: 0x1f7a7a, fog: 36 }, trench: { name: "Twilight Trench", depth: [20, 40], col: 0x0b2246, fog: 16 } };
const GEAR = {
  tank1: { name: "Bigger air tank", emoji: "🫧", cost: { shell: 8, glass: 3 }, tip: "+30 s of air" }, tank2: { name: "Huge air tank", emoji: "🫧", cost: { shell: 12, glass: 6, lost: 1 }, need: "tank1", tip: "+30 s more air" },
  flippers: { name: "Flippers", emoji: "🦶", cost: { shell: 10, glass: 2 }, tip: "Swim 35% faster" }, torch: { name: "Diving torch", emoji: "🔦", cost: { glass: 6, lost: 1 }, tip: "See in the dark trench and caves" },
  scooter: { name: "Sea scooter", emoji: "🛵", cost: { shell: 14, glass: 8, lost: 3 }, tip: "Hold Shift to zoom" }
};
const DD = { g: new THREE.Group(), on: false, built: false, items: [], life: [], friends: [] };
DD.g.visible = false; scene.add(DD.g);
const diveSave = () => { const D = save.dive || (save.dive = { gear: {}, inv: { shell: 0, glass: 0, lost: 0 }, journal: {}, dives: 0 }); for (const k of ["shell", "glass", "lost", "grapes", "seaweed"]) D.inv[k] = D.inv[k] || 0; return D; };
const seabedY = (x, z) => { const zz = Math.max(0, z); const base = zz < 50 ? -4 - zz * 0.12 : zz < 100 ? -10 - (zz - 50) * 0.18 : -19 - Math.min(21, (zz - 100) * 0.5); return base + Math.sin(x * 0.15) * 0.8 + Math.cos(z * 0.11 + x * 0.05) * 0.6; };
const zoneAt = (y) => -y < 10 ? "reef" : -y < 20 ? "kelp" : "trench";
// ---------- the sea ----------
function buildSea() {
  if (DD.built) return; DD.built = true; const G = DD.g;
  const geo = new THREE.PlaneGeometry(160, 260, 64, 104); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position, col = [];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) + 110; P.setZ(i, z); const y = seabedY(x, z); P.setY(i, y); const c = new THREE.Color(-y < 10 ? 0xf4e0a0 : -y < 20 ? 0x8a9a6a : 0x2a3a5a); col.push(c.r, c.g, c.b); }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  G.add(new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true })));
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(160, 260), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); surf.rotation.x = -Math.PI / 2; surf.position.set(0, 0, 110); G.add(surf);
  const boat = new THREE.Group(); G.add(boat); const bm = (w, h, d, c, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(c)); m.position.y = y; boat.add(m); }; bm(3, 0.8, 6, 0xffffff, 0.3); bm(2.6, 0.2, 5.6, 0x2f8fe0, 0.75); boat.position.set(0, 0, -2); DD.boat = boat;
  const r = rng(99);
  // reef: coral in many colours; kelp forest: swaying strands; trench: rocks, a dark cave with crystals; a sunken ship
  for (let k = 0; k < 90; k++) { const x = (r() - 0.5) * 120, z = r() * 48, y = seabedY(x, z), c = [0xff6a8a, 0xffb03a, 0xb06aff, 0xff8ad8, 0x5ad0ff][(r() * 5) | 0];
    const m = new THREE.Mesh(r() < 0.5 ? new THREE.ConeGeometry(0.5 + r(), 1.5 + r() * 2, 6) : new THREE.SphereGeometry(0.6 + r() * 0.8, 8, 6), toon(c)); m.position.set(x, y + 0.6, z); G.add(m); }
  DD.kelp = []; for (let k = 0; k < 120; k++) { const x = (r() - 0.5) * 120, z = 50 + r() * 50, y = seabedY(x, z), h = 6 + r() * 8; const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, 0.6), toon(0x3a8a3a)); m.geometry.translate(0, h / 2, 0); m.position.set(x, y, z); G.add(m); DD.kelp.push(m); }
  for (let k = 0; k < 40; k++) { const x = (r() - 0.5) * 120, z = 100 + r() * 50, y = seabedY(x, z); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + r() * 2.5), toon(0x3a4a6a)); m.position.set(x, y + 1, z); G.add(m); }
  const cave = new THREE.Mesh(new THREE.TorusGeometry(5, 2.5, 8, 16, Math.PI), toon(0x2a2a3a)); cave.position.set(-20, seabedY(-20, 130), 130); G.add(cave); DD.cave = cave.position.clone();
  for (let k = 0; k < 8; k++) { const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshBasicMaterial({ color: 0x9a8aff })); cr.position.set(-20 + (r() - 0.5) * 6, cave.position.y + 0.5 + r() * 2, 130 + (r() - 0.5) * 2); G.add(cr); }
  const ship = new THREE.Group(); G.add(ship); const sx = 18, sz = 96, sy = seabedY(sx, sz); ship.position.set(sx, sy + 1, sz); ship.rotation.z = 0.35; ship.rotation.y = 0.6;
  const sm = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(c)); m.position.set(x, y, z); ship.add(m); }; sm(4, 2.4, 12, 0x5a3a22, 0, 0, 0); sm(0.4, 6, 0.4, 0x4a2a12, 0, 3, 1); sm(3, 2, 0.2, 0xd8d0b0, 0, 4, 1.2); DD.ship = ship.position.clone();
  // sunlight shafts near the surface
  for (let k = 0; k < 12; k++) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2, 18, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false })); sh.position.set((r() - 0.5) * 60, -9, r() * 40); G.add(sh); }
}
// creature pictures: the Gemini sea atlas (9×6) if present, emoji until then
const SEA_TEX = { tex: null };
new THREE.TextureLoader().load("art/sea_atlas.webp?v=1", t => { t.colorSpace = THREE.SRGBColorSpace; SEA_TEX.tex = t; }, undefined, () => {});
function creatureMat(i) {
  if (SEA_TEX.tex) { const t = SEA_TEX.tex.clone(); t.needsUpdate = true; t.repeat.set(1 / 9, 1 / 6); t.offset.set((i % 9) / 9, 1 - (Math.floor(i / 9) + 1) / 6); return new THREE.SpriteMaterial({ map: t, transparent: true }); }
  return new THREE.SpriteMaterial({ map: emojiTex(SEA_LIFE[i][2]), transparent: true });
}
const seaPic = i => `<span style="display:inline-block;width:72px;height:72px;background:url(art/sea_atlas.webp?v=1) ${-(i % 9) * 72}px ${-Math.floor(i / 9) * 72}px / ${9 * 72}px ${6 * 72}px no-repeat;border-radius:12px;font-size:48px;line-height:72px;text-align:center">${SEA_TEX.tex ? "" : SEA_LIFE[i][2]}</span>`;
// ---------- a dive ----------
function startDive(opts = {}) {
  buildSea(); const D = diveSave(), r = rng((Date.now() / 1000) | 0);
  hideScreens(); clearModels(); clearOcean(); clearFun(); pool.visible = false; ocean.visible = false; if (typeof PARK !== "undefined") PARK.g.visible = false; if (typeof houseG !== "undefined") houseG.visible = false;
  DD.g.visible = true; state = "dive"; document.body.classList.add("diveMode"); DD.on = true; DD.night = !!opts.night; DD.storm = !!opts.storm || Math.random() < 0.15;
  DD.me = addModel(myLook()); DD.p = new THREE.Vector3(0, -0.5, 2); DD.h = 0; DD.v = 0; DD.vy = 0; DD.air = DD.maxAir = 60 + (D.gear.tank1 ? 30 : 0) + (D.gear.tank2 ? 30 : 0); DD.t = 0; DD.found = { shell: 0, glass: 0, lost: 0, grapes: 0, seaweed: 0 }; DD.newScans = 0; DD.scanT = 0; DD.scanI = -1; DD.popping = 0;
  // treasures for this dive
  for (const it of DD.items) DD.g.remove(it.sp); DD.items = [];
  const put = (kind, emoji, n, zmin, zmax) => { for (let k = 0; k < n; k++) { const x = (r() - 0.5) * 100, z = zmin + r() * (zmax - zmin), y = seabedY(x, z) + 0.5; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(emoji), transparent: true })); sp.scale.set(0.9, 0.9, 1); sp.position.set(x, y, z); DD.g.add(sp); DD.items.push({ sp, kind }); } };
  put("shell", "🐚", 16, 2, 50); put("glass", "💎", 10, 40, 140); put("grapes", "🫐", 10, 2, 48); put("seaweed", "🌿", 10, 52, 98);   // smoothie ingredients for the Beach Shack put("lost", pick(["🪙", "💍", "🧸", "⌚"]), 2, 95, 140);
  for (let k = 0; k < 2; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(pick(["🪙", "👑", "💍"])), transparent: true })); sp.scale.set(1, 1, 1); sp.position.copy(DD.ship).add(new THREE.Vector3(rnd(-1, 1), 0.5, rnd(-3, 3))); DD.g.add(sp); DD.items.push({ sp, kind: "lost" }); }
  { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("👑"), transparent: true })); sp.position.copy(DD.cave).add(new THREE.Vector3(0, 1, 0)); DD.g.add(sp); DD.items.push({ sp, kind: "lost", cave: true }); }
  // sea life: everyone in their zone; rare ones only at night / in a storm / sometimes
  for (const c of DD.life) DD.g.remove(c.sp); DD.life = [];
  SEA_LIFE.forEach((L, i) => { const rare = L[4]; if (rare === "night" && !DD.night) return; if (rare === "storm" && !DD.storm) return; if (rare === "rare" && Math.random() > 0.35) return;
    const Z = ZONES[L[1]], n = rare ? 1 : 2; for (let k = 0; k < n; k++) { const zr = L[1] === "reef" ? [4, 48] : L[1] === "kelp" ? [52, 98] : [102, 145]; const x = (r() - 0.5) * 90, z = zr[0] + r() * (zr[1] - zr[0]), y = Math.max(seabedY(x, z) + 1.5, -Z.depth[1] + 1) + r() * 3;
      const sp = new THREE.Sprite(creatureMat(i)); const big = /Whale|Shark|Manta|Giant Squid|Humpback/.test(L[0]); sp.scale.setScalar(big ? 6 : 1.6); sp.position.set(x, Math.min(-1, y), z); DD.g.add(sp); DD.life.push({ sp, i, home: sp.position.clone(), ph: r() * 10 }); } });
  // friends dive with you
  for (const f of DD.friends) { scene.remove(f.m.g); } DD.friends = [];
  if (opts.friends && typeof myRoster === "function") for (const t of myRoster().filter(t => Math.abs(ageNow(t) - sea().age) <= 1).slice(0, 2)) { const m = addModel(lookOf(t)); DD.friends.push({ t, m, p: DD.p.clone().add(new THREE.Vector3(rnd(-2, 2), 0, -2)), said: 0 }); }
  ddHUD().style.display = ""; try { Music.set("ocean"); } catch (e) {}
  msg("🤿 " + (DD.night ? "Night dive" : "Deep Dive"), 2, (DD.storm ? "⛈️ Stormy today — the whales might sing! " : "") + "↑ swim · ← → turn · ↓ dive down · Space up · stay close to animals to scan them");
}
function ddHUD() {
  let h = document.getElementById("ddHud"); if (h) return h;
  h = document.createElement("div"); h.id = "ddHud"; h.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:7;display:none";
  h.innerHTML = `<div style="position:absolute;left:12px;top:12px;background:#fffd;border-radius:14px;padding:8px 12px;font-weight:800;min-width:220px"><div id="ddZone"></div><div style="margin:4px 0">🫧 Air <span id="ddAirT"></span></div><div style="height:12px;background:#0002;border-radius:6px;overflow:hidden"><i id="ddAir" style="display:block;height:100%;width:100%;background:linear-gradient(90deg,#9ad8ff,#2f8fe0)"></i></div><div id="ddInv" style="margin-top:6px;font-size:14px"></div></div>
    <div id="ddScan" style="position:absolute;left:50%;top:22%;transform:translateX(-50%);background:#0b1a3acc;color:#fff;border-radius:14px;padding:6px 14px;font-weight:800;display:none"></div>
    <div id="ddWarn" style="position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);font-weight:900;font-size:34px;color:#fff;text-shadow:0 3px 0 #e8453c;display:none">⬆️ Head up for air!</div>
    <div style="position:absolute;right:12px;top:12px;display:flex;gap:8px;pointer-events:auto"><button id="ddJournal">📔 Journal</button><button id="ddEnd">🛥️ End dive</button></div>
    <div id="ddPads" style="position:absolute;left:12px;bottom:12px;display:none;gap:8px;pointer-events:auto"><button data-dp="L" style="width:58px;height:58px;font-size:22px">◀</button><button data-dp="B" style="width:58px;height:58px;font-size:22px">⬆</button><button data-dp="R" style="width:58px;height:58px;font-size:22px">▶</button></div>
    <div id="ddUD" style="position:absolute;right:12px;bottom:12px;display:none;flex-direction:column;gap:8px;pointer-events:auto"><button data-dp="act" style="width:62px;height:54px;font-size:20px">⤒ up</button><button data-dp="duck" style="width:62px;height:54px;font-size:20px">⤓ down</button></div>`;
  document.body.appendChild(h);
  $("ddEnd").onclick = () => endDive(false); $("ddJournal").onclick = () => { DD.paused = true; journalPage(true); };
  h.querySelectorAll("[data-dp]").forEach(b => { const a = b.dataset.dp; b.addEventListener("pointerdown", e => { e.preventDefault(); held[a] = true; }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => { held[a] = false; }); });
  return h;
}
function diveTick(dt) {
  if (!DD.on || DD.paused) return; DD.t += dt; const D = diveSave(), p = DD.p, m = DD.me;
  const touch = document.body.classList.contains("touch"); $("ddPads").style.display = $("ddUD").style.display = touch ? "flex" : "none";
  // swimming with momentum
  if (DD.popping > 0) { DD.popping -= dt; p.y = Math.min(-0.4, p.y + dt * 8); DD.v *= 0.9; if (DD.popping <= 0) { DD.air = DD.maxAir; toast("🫧 Phew! Air refilled — go explore again!"); } }
  else { const speed = 3.2 * (D.gear.flippers ? 1.35 : 1) * (held.spr && D.gear.scooter ? 1.8 : 1), turn = (held.L ? 1 : 0) - (held.R ? 1 : 0);
    DD.h += turn * dt * 1.8; DD.v += ((held.B ? speed : 0) - DD.v) * Math.min(1, dt * 2); const up = (held.act ? 1 : 0) - (held.duck ? 1 : 0); DD.vy += (up * 2.6 - DD.vy) * Math.min(1, dt * 2.5); }
  p.x += Math.sin(DD.h) * DD.v * dt; p.z += Math.cos(DD.h) * DD.v * dt; p.y += DD.vy * dt;
  p.x = clamp(p.x, -70, 70); p.z = clamp(p.z, -6, 148); p.y = clamp(p.y, seabedY(p.x, p.z) + 0.6, -0.3);
  const depth = -p.y, zone = zoneAt(p.y), Z = ZONES[zone];
  // air: drains faster when deeper, refills at the surface
  if (depth < 0.8) DD.air = Math.min(DD.maxAir, DD.air + dt * 25); else DD.air -= dt * (1 + depth / 20);
  if (DD.air <= 0 && DD.popping <= 0) { DD.popping = 2.2; DD.air = 0; msg("🫧 Out of air!", 2, "A safety float pulls you gently up — keep an eye on the air bar!"); try { SFX.bad(); } catch (e) {} }
  const low = DD.air / DD.maxAir < 0.3 && depth > 0.8; $("ddWarn").style.display = low && Math.sin(DD.t * 8) > 0 ? "" : "none"; $("ddAir").style.width = Math.max(0, DD.air / DD.maxAir * 100) + "%"; $("ddAir").style.background = low ? "#e8453c" : "linear-gradient(90deg,#9ad8ff,#2f8fe0)";
  if (low && (DD.beepT = (DD.beepT || 0) - dt) <= 0) { DD.beepT = 1.4; try { SFX.beep(false); } catch (e) {} }
  $("ddAirT").textContent = Math.max(0, DD.air).toFixed(0) + " s"; $("ddZone").textContent = `${Z.name} · ${depth.toFixed(1)} m${DD.night ? " · 🌙" : ""}${DD.storm ? " · ⛈️" : ""}`;
  $("ddInv").textContent = `🐚 ${D.inv.shell + DD.found.shell} · 💎 ${D.inv.glass + DD.found.glass} · 🪙 ${D.inv.lost + DD.found.lost} · 🫐 ${D.inv.grapes + DD.found.grapes} · 🌿 ${D.inv.seaweed + DD.found.seaweed} · 📔 ${Object.keys(D.journal).length}/${SEA_LIFE.length}`;
  // light and fog by depth (the torch lets you see in the trench and the cave)
  const dark = zone === "trench" && !D.gear.torch, fogFar = dark ? 7 : Z.fog * (DD.night ? 0.55 : 1) * (DD.storm ? 0.8 : 1);
  scene.fog = new THREE.Fog(Z.col, 1, fogFar); scene.background = new THREE.Color(Z.col); if (dark && (DD.darkT = (DD.darkT || 0) - dt) <= 0) { DD.darkT = 8; toast("🔦 It's too dark down here — craft a torch at the beach hut!"); }
  // pick things up
  for (const it of DD.items) if (it.sp.visible && it.sp.position.distanceTo(p) < 1.4) { if (it.cave && !D.gear.torch) continue; it.sp.visible = false; DD.found[it.kind]++; try { SFX.coin(); } catch (e) {} qual(`+1 ${{ shell: "🐚", glass: "💎", lost: "🪙 treasure!", grapes: "🫐 sea grapes", seaweed: "🌿 seaweed" }[it.kind]}`, "#2fae6a"); }
  // creatures drift; staying close scans them (calm, no button needed)
  let near = null, nd = 4.2; for (const c of DD.life) { c.ph += dt; c.sp.position.set(c.home.x + Math.sin(c.ph * 0.3) * 2, c.home.y + Math.sin(c.ph * 0.8) * 0.3, c.home.z + Math.cos(c.ph * 0.25) * 2);
    const d = c.sp.position.distanceTo(p) / (c.sp.scale.x > 3 ? 2.5 : 1); if (d < nd && !D.journal[c.i] && !(zone === "trench" && dark)) { nd = d; near = c; } }
  const sc = $("ddScan");
  if (near) { if (DD.scanI !== near.i) { DD.scanI = near.i; DD.scanT = 0; } DD.scanT += dt; sc.style.display = ""; sc.textContent = `📷 Scanning ${SEA_LIFE[near.i][0]}… ${Math.min(100, DD.scanT / 1.5 * 100).toFixed(0)}%`;
    if (DD.scanT >= 1.5) { D.journal[near.i] = Date.now(); DD.newScans++; persist(); sc.style.display = "none"; msg(`📔 ${SEA_LIFE[near.i][0]}!`, 2.4, SEA_LIFE[near.i][3]); try { SFX.perfect(); } catch (e) {} checkPages(); } }
  else { sc.style.display = "none"; DD.scanI = -1; }
  // friends follow and point at animals you haven't scanned
  for (const f of DD.friends) { const want = p.clone().add(new THREE.Vector3(Math.sin(DD.h + 2) * 2.5, 0.6, Math.cos(DD.h + 2) * 2.5)); f.p.lerp(want, Math.min(1, dt * 1.5)); f.m.g.position.copy(f.p); f.m.g.rotation.set(0, DD.h, 0); f.m.body.rotation.x = 1.3; poseSwimmer(f.m, "free", "swim", tWorld, dt); f.m.body.rotation.x = 1.3;
    if (DD.t - f.said > 12) { const c = DD.life.find(c => !D.journal[c.i] && c.sp.position.distanceTo(p) < 18); if (c) { f.said = DD.t; say(`Look! ${SEA_LIFE[c.i][2]} ${SEA_LIFE[c.i][0]} over there!`, f.m); } } }
  for (const k of DD.kelp) k.rotation.z = Math.sin(tWorld * 0.8 + k.position.x) * 0.12;
  // you
  m.g.position.copy(p); m.g.rotation.set(0, DD.h, 0); poseSwimmer(m, "free", DD.v > 0.4 ? "swim" : "tread", tWorld, dt); if (DD.v > 0.4) m.body.rotation.x = Math.PI / 2 - DD.vy * 0.15;
  m.phase = (m.phase || 0) + dt * DD.v * 1.4;
  // back at the boat?
  if (depth < 0.8 && Math.hypot(p.x, p.z + 2) < 5 && DD.t > 3 && DD.v < 0.5 && !DD.boatTold) { DD.boatTold = true; toast("🛥️ At the boat — tap 'End dive' to go to the beach hut"); }
}
function endDive(quiet) {
  if (!DD.on) return; DD.on = false; const D = diveSave(); for (const k in DD.found) D.inv[k] += DD.found[k]; D.dives++; persist();
  DD.g.visible = false; ddHUD().style.display = "none"; document.body.classList.remove("diveMode"); scene.fog = null; state = "menu";
  if (!quiet) beachHut(`Dive done! You found 🐚 ${DD.found.shell} · 💎 ${DD.found.glass} · 🪙 ${DD.found.lost} · 🫐 ${DD.found.grapes} · 🌿 ${DD.found.seaweed} and scanned ${DD.newScans} new creature${DD.newScans === 1 ? "" : "s"}.`);
}
// ---------- beach hut: crafting, journal, and the way home ----------
function beachHut(note) {
  const D = diveSave(), canMake = g => { const G2 = GEAR[g]; if (D.gear[g] || (G2.need && !D.gear[G2.need])) return false; return Object.entries(G2.cost).every(([k, v]) => D.inv[k] >= v); };
  const gearRows = Object.entries(GEAR).map(([k, G2]) => `<button class="tile panel" data-gear="${k}" ${D.gear[k] || !canMake(k) ? "disabled" : ""} style="${D.gear[k] ? "outline:3px solid #2fae6a" : ""}"><span class="e">${G2.emoji}</span><b>${G2.name}${D.gear[k] ? " ✅" : ""}</b><span>${G2.tip} · ${Object.entries(G2.cost).map(([a, b]) => b + " " + { shell: "🐚", glass: "💎", lost: "🪙" }[a]).join(" ")}${G2.need && !D.gear[G2.need] ? " · needs " + GEAR[G2.need].name : ""}</span></button>`).join("");
  funScreen("🏖️ Beach Hut", `<div class="panel" style="padding:10px 14px;margin-bottom:10px;font-weight:700">${note ? note + "<br>" : ""}You have 🐚 ${D.inv.shell} shells · 💎 ${D.inv.glass} sea glass · 🪙 ${D.inv.lost} treasures · 📔 ${Object.keys(D.journal).length}/${SEA_LIFE.length} creatures</div>
    <h3>🛠️ Craft gear</h3><div class="tiles">${gearRows}</div>
    <h3>🤿 Go diving</h3><div class="tiles"><button class="tile panel" id="hutDive"><span class="e">🤿</span><b>Deep Dive</b><span>Reef → kelp → trench</span></button><button class="tile panel" id="hutNight"><span class="e">🌙</span><b>Night dive</b><span>Rare glowing creatures come out</span></button><button class="tile panel" id="hutFriends"><span class="e">🤝</span><b>Dive with friends</b><span>Your best friend points out animals</span></button><button class="tile panel" id="hutJournal"><span class="e">📔</span><b>Sea-Life Journal</b><span>Your scanned creatures and fun facts</span></button>
    <button class="tile panel" id="hutOcean"><span class="e">🌊</span><b>Ocean swim races</b><span>Rings, jellies and dolphins</span></button>${typeof shackEvening === "function" ? `<button class="tile panel" id="hutShack"><span class="e">🥤</span><b>Beach Shack (evening)</b><span>Sell smoothies made from your finds</span></button>` : ""}<button class="tile panel" id="hutHome"><span class="e">🚗</span><b>Drive home</b><span>With Mom</span></button></div>`, "bgPark");
  document.querySelectorAll("[data-gear]").forEach(b => b.onclick = () => { const k = b.dataset.gear; if (!canMake(k)) return; for (const [a, v] of Object.entries(GEAR[k].cost)) D.inv[a] -= v; D.gear[k] = Date.now(); persist(); try { SFX.fanfare(); } catch (e) {} beachHut(`🛠️ You made: ${GEAR[k].emoji} ${GEAR[k].name}!`); });
  $("hutDive").onclick = () => startDive(); $("hutNight").onclick = () => startDive({ night: true }); $("hutFriends").onclick = () => startDive({ friends: true }); $("hutJournal").onclick = () => journalPage(false);
  $("hutOcean").onclick = () => { houseReturn = true; go("oceanSel"); }; if ($("hutShack")) $("hutShack").onclick = () => shackEvening();
  $("hutHome").onclick = () => { if (sea().started) drive("home", () => go("home")); else go("menu"); };
}
function checkPages() {
  const D = diveSave(); for (const z of Object.keys(ZONES)) { const all = SEA_LIFE.map((L, i) => [L, i]).filter(([L]) => L[1] === z && !L[4]); const done = all.every(([, i]) => D.journal[i]);
    const suit = { reef: "coralDiver", kelp: "kelpRanger", trench: "glowDiver" }[z]; if (done && !save.owned.suit.includes(suit)) { save.owned.suit.push(suit); persist(); setTimeout(() => toast(`🎉 ${ZONES[z].name} page complete! New suit unlocked in the locker 🩱`), 2600); } }
}
if (typeof SHOP !== "undefined" && SHOP.suit) SHOP.suit.push({ id: "coralDiver", name: "Coral Diver", cost: 0, secret: "Finish the Sunny Reef journal page", c1: 0xff6a8a, c2: 0xffb03a, pat: "scales" },
  { id: "kelpRanger", name: "Kelp Ranger", cost: 0, secret: "Finish the Kelp Forest journal page", c1: 0x2f8a4a, c2: 0x9ad06a, pat: "stripes" }, { id: "glowDiver", name: "Glow Diver", cost: 0, secret: "Finish the Twilight Trench journal page", c1: 0x1a1a4a, c2: 0x22e4ff, pat: "dots", glow: true });
function journalPage(fromDive) {
  const D = diveSave(), n = Object.keys(D.journal).length;
  const zoneBlock = z => `<h3>${{ reef: "🐠", kelp: "🌿", trench: "🔦" }[z]} ${ZONES[z].name}</h3><div class="row" style="flex-wrap:wrap;gap:8px">${SEA_LIFE.map((L, i) => [L, i]).filter(([L]) => L[1] === z).map(([L, i]) => D.journal[i]
    ? `<div class="panel" style="width:150px;padding:6px;text-align:center">${seaPic(i)}<b style="display:block">${L[0]}${L[4] ? " ⭐" : ""}</b><small>${L[3]}</small></div>`
    : `<div class="panel" style="width:150px;padding:6px;text-align:center;opacity:.6"><span style="font-size:48px">❓</span><b style="display:block">???</b><small>${L[4] === "night" ? "Comes out at night 🌙" : L[4] === "storm" ? "Sings in stormy weather ⛈️" : L[4] === "rare" ? "Very rare visitor" : "Somewhere in the " + ZONES[z].name}</small></div>`).join("")}</div>`;
  funScreen(`📔 Sea-Life Journal · ${n}/${SEA_LIFE.length}`, `<div class="panel" style="padding:8px 12px;font-weight:700">Swim close to an animal and stay near it to scan it. Finish a page to unlock a special suit!</div>${["reef", "kelp", "trench"].map(zoneBlock).join("")}
    <div style="text-align:center;margin-top:10px"><button class="big" id="jBack">${fromDive ? "🤿 Back to the dive" : "🏖️ Beach hut"}</button></div>`, "bgPark");
  if (fromDive) { $("fun").classList.add("on"); }
  $("jBack").onclick = () => { if (fromDive) { hideScreens(); DD.paused = false; state = "dive"; } else beachHut(); };
}
// ---------- hooks ----------
{ const _stD = step; step = function (dt) { _stD(dt); if (state === "dive") diveTick(dt); }; }
{ const _ucD = updateCamera; updateCamera = function (dt) { if (state === "dive" && DD.me) { const p = DD.p, C = typeof CAMF !== "undefined" ? CAMF : { yaw: 0, pitch: 0, zoom: 1 }, yaw = DD.h + Math.PI + C.yaw, dist = 6 * C.zoom, el = clamp(0.3 + C.pitch, -0.3, 1.2);
      _v.set(p.x + Math.sin(yaw) * Math.cos(el) * dist, p.y + Math.sin(el) * dist, p.z + Math.cos(yaw) * Math.cos(el) * dist); _v.y = Math.min(_v.y, -0.2); camera.position.lerp(_v, 1 - Math.exp(-dt * 4)); camera.lookAt(p.x, p.y + 0.4, p.z); return; } _ucD(dt); }; }
{ const _prD = press; press = function (a) { if (state === "dive") return; return _prD(a); }; }
if (typeof CAM_PLACES !== "undefined") CAM_PLACES.dive = 1;
// the beach leads to the beach hut (deep dive, journal, ocean races, shack)
if (typeof drive === "function") { const _drD = drive; drive = function (dest, then, quick) { if (dest === "beach") return _drD(dest, () => beachHut("🏖️ Welcome to the beach! The boat is ready for diving.")); return _drD(dest, then, quick); }; }
{ const _rhD = renderHome; renderHome = function () { _rhD(); const tiles = document.querySelector("#funBody .tiles"); if (!tiles || state === "house" || !sea().started) return; tiles.querySelectorAll(".tile").forEach(b => { if (/Beach & ocean/.test(b.textContent)) { b.onclick = () => drive("beach"); b.lastElementChild.textContent = "Deep dive, sea-life journal, ocean races"; } }); }; }
window.__dd = { DD, SEA_LIFE, startDive, endDive, beachHut, journalPage, diveSave, GEAR };
