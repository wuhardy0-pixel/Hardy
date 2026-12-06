// Clothes on the shared rigged character: t-shirts, hoodies, polos, aprons, pyjamas, shorts, jeans, skirts, shoes, hair styles,
// hats, glasses and props (clipboard, whistle, stopwatch, mic). Grown-ups are taller with smaller heads.
// Used for Mom and family, home clothes (pyjamas in the morning, day clothes after breakfast, swimsuit in the backyard pool),
// and your team t-shirt at meets that comes off at the blocks.
const CL = {};
CL.cap = (r, len, off) => { const g = new THREE.CapsuleGeometry(r, len, 5, 12); g.translate(0, off, 0); return g; };
CL.G = { tee: CL.cap(0.108, 0.07, 0.06), longUp: CL.cap(0.104, 0.17, 0.12), longLo: CL.cap(0.098, 0.2, 0.13), shorts: CL.cap(0.138, 0.07, 0.07), legUp: CL.cap(0.134, 0.12, 0.11), legLo: CL.cap(0.12, 0.08, 0.08), shoe: CL.cap(0.1, 0.13, 0.07) };
const clothTex = (c1, c2, pat) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#" + new THREE.Color(c1).getHexString(); g.fillRect(0, 0, w, h);
  if (!pat || pat === "solid") return; g.fillStyle = "#" + new THREE.Color(c2 != null ? c2 : 0xffffff).getHexString();
  if (pat === "stripes") for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 7);
  else if (pat === "stars") for (let i = 0; i < 9; i++) { g.font = "14px serif"; g.fillText("★", (i % 3) * 22 + 3, Math.floor(i / 3) * 22 + 16); }
  else if (pat === "check") for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) g.fillRect(x, y, 16, 16);
  else if (pat === "logo") { g.beginPath(); g.arc(w / 2, h * 0.42, 12, 0, 7); g.fill(); } });
function undressRig(m) {
  if (!m || !m.clothes) return;
  for (const c of m.clothes) if (c.parent) c.parent.remove(c);
  m.clothes = null; if (m.gog) m.gog.visible = true; if (m.bones && m.bones.head) m.bones.head.scale.setScalar(1);
  if (m.capG) m.capG.children.forEach(c => { if (c.userData.hiddenByClothes) { c.visible = true; c.userData.hiddenByClothes = false; } });
  if (m._look && m.setLook) m.setLook(m._look); if (m._baseScale) m.g.scale.setScalar(m._baseScale);
}
// o: { top: tee|polo|hoodie|pj|apron|tank|dress, tc, tc2, pat, bottom: shorts|jeans|pants|pj|skirt|none, bc, shoes, hair, hairStyle: short|pony|bun|curly|bald|long, hat: cap|sun|paper|flat|beanie, hatC, glasses, sunglasses, adult, prop }
function dressRig(m, o) {
  if (!m || !m.isRig || !m.bones) return m;
  undressRig(m); m.clothes = []; const B = m.bones;
  m._baseScale = m._baseScale || m.g.scale.x;
  const add = (bone, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { if (!bone) return null; const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); k.scale.set(sx, sy, sz); bone.add(k); m.clothes.push(k); return k; };
  const topM = toon(0xffffff, { map: clothTex(o.tc != null ? o.tc : 0x3fae9a, o.tc2, o.pat) }), botM = toon(o.bc != null ? o.bc : 0x2a4a8a), shoeM = toon(o.shoes != null ? o.shoes : 0xf4f4f4);
  // torso: recolour the suit body as the shirt
  m._clMats = { top: topM, bot: botM, shoe: shoeM };
  if (o.top) { m.suitMat.map = topM.map; m.suitMat.color.setHex(0xffffff); m.suitMat.emissive.setHex(0); m.suitMat.emissiveMap = null; m.suitMat.needsUpdate = true; }
  for (const s of ["l", "r"]) {
    if (o.top === "tee" || o.top === "polo" || o.top === "apron" || o.top === "dress") add(B["upperarm" + s], CL.G.tee, topM);
    if (o.top === "hoodie" || o.top === "pj") { add(B["upperarm" + s], CL.G.longUp, topM); add(B["lowerarm" + s], CL.G.longLo, topM); }
    if (o.bottom === "shorts") add(B["upperleg" + s], CL.G.shorts, botM);
    if (o.bottom === "jeans" || o.bottom === "pants" || o.bottom === "pj") { const lm = o.bottom === "pj" ? topM : botM; add(B["upperleg" + s], CL.G.legUp, lm); add(B["lowerleg" + s], CL.G.legLo, lm); }
    if (o.shoes !== false && o.shoes !== undefined) add(B["foot" + s], CL.G.shoe, shoeM, 0, -0.01, 0.01, 1.08, 1.05, 0.85);
  }
  const hips = B.hips || B.spine, spine = B.spine || hips, chest = B.chest || spine;
  if (o.bottom === "skirt" || o.top === "dress") { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.42, 18, 1, true), o.top === "dress" ? topM : botM); sk.material.side = THREE.DoubleSide; sk.position.set(0, -0.1, 0); hips.add(sk); m.clothes.push(sk); }
  if (o.top === "polo") add(chest, new THREE.TorusGeometry(0.12, 0.03, 6, 18), topM, 0, 0.22, 0.02, 1, 1, 0.8).rotation.x = Math.PI / 2;
  if (o.top === "hoodie") add(chest, new THREE.SphereGeometry(0.2, 12, 10), topM, 0, 0.25, -0.17, 1.2, 0.8, 0.7);
  if (o.top === "apron") add(spine, new THREE.BoxGeometry(0.42, 0.5, 0.03), toon(0xffffff, { map: clothTex(0xffffff, 0xe8453c, "stripes") }), 0, 0.1, 0.2);
  // head: hair, hats, glasses (goggles off)
  if (m.gog) m.gog.visible = false;
  const hc = m.hc, hr = m.hr, H = m.capG;
  if (H && hc) {
    const hairC = o.keepCap ? null : o.hair != null ? o.hair : (m._look && m._look.hair) || 0x4a3020;
    if (hairC != null) { m.capMat.map = null; m.capMat.color.setHex(hairC); m.capMat.needsUpdate = true;
      H.children.forEach(c => { if (c.isMesh && c.material === m.capMat && c.geometry.type === "TorusGeometry" && c.visible) { c.visible = false; c.userData.hiddenByClothes = true; } }); }
    const hairM = m.capMat, st = o.hairStyle || "short";
    if (st === "bald") H.children.forEach(c => { if (c.material === m.capMat && c.visible) { c.visible = false; c.userData.hiddenByClothes = true; } });
    if (st === "pony") { add(H, new THREE.SphereGeometry(0.16, 12, 10), hairM, hc.x, hc.y + hr * 0.25, hc.z - hr * 1.02, 1, 1.5, 1); }
    if (st === "bun") add(H, new THREE.SphereGeometry(0.18, 12, 10), hairM, hc.x, hc.y + hr * 1.0, hc.z - hr * 0.35);
    if (st === "long") add(H, new THREE.CylinderGeometry(hr * 0.95, hr * 1.02, hr * 1.2, 16, 1, true, Math.PI * 0.15, Math.PI * 1.7), hairM, hc.x, hc.y - hr * 0.45, hc.z - hr * 0.08).rotation.y = Math.PI;
    if (st === "curly") for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; add(H, new THREE.SphereGeometry(0.11, 8, 6), hairM, hc.x + Math.cos(a) * hr * 0.85, hc.y + hr * 0.45, hc.z + Math.sin(a) * hr * 0.8); }
    const hatM = toon(o.hatC != null ? o.hatC : 0xe8453c); m._clMats.hat = hatM;
    if (o.hat === "cap" || o.hat === "beanie") { add(H, new THREE.SphereGeometry(hr * 1.1, 18, 10, 0, TAU, 0, Math.PI / 2), hatM, hc.x, hc.y + hr * 0.15, hc.z - hr * 0.04); if (o.hat === "cap") add(H, new THREE.BoxGeometry(hr * 1.2, 0.03, hr * 0.8), hatM, hc.x, hc.y + hr * 0.2, hc.z + hr * 1.1); }
    if (o.hat === "sun") { add(H, new THREE.CylinderGeometry(hr * 1.9, hr * 1.9, 0.03, 22), hatM, hc.x, hc.y + hr * 0.4, hc.z); add(H, new THREE.SphereGeometry(hr * 1.05, 16, 8, 0, TAU, 0, Math.PI / 2), hatM, hc.x, hc.y + hr * 0.38, hc.z); }
    if (o.hat === "paper") add(H, new THREE.BoxGeometry(hr * 1.6, hr * 0.5, hr * 0.9), toon(0xffffff), hc.x, hc.y + hr * 0.95, hc.z);
    if (o.hat === "flat") add(H, new THREE.CylinderGeometry(hr * 1.05, hr * 1.1, hr * 0.3, 16), hatM, hc.x, hc.y + hr * 0.75, hc.z + hr * 0.1);
    if (o.glasses || o.sunglasses) { const gm = toon(o.sunglasses ? 0x222222 : 0x444466), lm = new THREE.MeshBasicMaterial({ color: o.sunglasses ? 0x101820 : 0xdff4ff, transparent: true, opacity: o.sunglasses ? 0.9 : 0.35 });
      for (const sx of [-1, 1]) { add(H, new THREE.TorusGeometry(0.12, 0.02, 6, 18), gm, hc.x + sx * 0.18, hc.y + hr * 0.02, hc.z + hr * 0.95); add(H, new THREE.CircleGeometry(0.115, 16), lm, hc.x + sx * 0.18, hc.y + hr * 0.02, hc.z + hr * 0.96); } }
  }
  // props
  const hand = B.wristr || B.lowerarmr;
  if (o.prop === "clipboard") add(hand, new THREE.BoxGeometry(0.28, 0.36, 0.03), toon(0x8a5a2a), 0, 0.14, 0.08);
  if (o.prop === "stopwatch") add(hand, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 14), toon(0xd8d8d8), 0, 0.12, 0.06).rotation.x = Math.PI / 2;
  if (o.prop === "mic") add(hand, new THREE.CylinderGeometry(0.035, 0.025, 0.24, 10), toon(0x222222), 0, 0.12, 0.05);
  if (o.prop === "whistle" || o.whistle) { add(chest, new THREE.TorusGeometry(0.17, 0.012, 5, 20), toon(0x2a6ad8), 0, 0.12, 0.05).rotation.x = Math.PI / 2.4; add(chest, new THREE.BoxGeometry(0.07, 0.05, 0.05), toon(0xd8d8d8), 0, -0.02, 0.2); }
  // grown-ups: taller, smaller head
  if (o.adult) { m.g.scale.setScalar(m._baseScale * 1.28); if (B.head) B.head.scale.setScalar(0.84); }
  m.dressed = o; return m;
}
// remember the swimsuit look so we can change back
{ const _mk = makeRigSwimmer; makeRigSwimmer = function (look) { const m = _mk(look); m._look = look; const sl = m.setLook; m.setLook = lk => { m._look = lk; return sl(lk); }; return m; }; }
// ---------- outfits ----------
const OUTFITS = {
  mom: { top: "tee", tc: 0x3fae9a, bottom: "jeans", bc: 0x5a7ab8, shoes: 0xffffff, hair: 0x5a3a22, hairStyle: "pony", adult: true },
  dad: { top: "hoodie", tc: 0xff8a3a, bottom: "jeans", bc: 0x3a4a6a, shoes: 0x333333, hair: 0x2a1a10, hairStyle: "short", sunglasses: false, adult: true },
  grandma: { top: "tee", tc: 0xb8a0e0, bottom: "skirt", bc: 0x6a5a8a, shoes: 0x8a5a3a, hair: 0xd8d8e0, hairStyle: "curly", glasses: true, adult: true },
  coach: { top: "polo", tc: 0x24346e, bottom: "shorts", bc: 0x24346e, shoes: 0xffffff, hair: 0xc8a060, hat: "cap", hatC: 0x24346e, prop: "clipboard", whistle: true, adult: true },
  official: { top: "polo", tc: 0xf8f8f8, bottom: "pants", bc: 0xf0f0f0, shoes: 0xffffff, hair: 0x8a8a8a, hat: "cap", hatC: 0xffffff, prop: "clipboard", adult: true },
  lifeguard: { top: "tee", tc: 0xe8453c, bottom: "shorts", bc: 0xe8453c, shoes: 0xffd23a, hair: 0xe8c860, hairStyle: "short", sunglasses: true, whistle: true, adult: true },
  snack: { top: "apron", tc: 0xffffff, bottom: "jeans", bc: 0x3a5a8a, shoes: 0x333333, hair: 0x1a1a1a, hairStyle: "curly", hat: "paper", adult: true },
};
const HOME_OUTFITS = [
  { name: "👕 T-shirt & shorts", o: { top: "tee", tc: 0x5ab0e0, bottom: "shorts", bc: 0x3a4a6a, shoes: 0xffffff } },
  { name: "🧥 Hoodie & jeans", o: { top: "hoodie", tc: 0xff6a8a, bottom: "jeans", bc: 0x4a6aa8, shoes: 0xffffff } },
  { name: "⭐ Star tee & skirt", o: { top: "tee", tc: 0xffd23a, tc2: 0xffffff, pat: "stars", bottom: "skirt", bc: 0x9a5ae0, shoes: 0xff6aa8 } },
  { name: "🦖 Dino tee & joggers", o: { top: "tee", tc: 0x5ad06a, tc2: 0x2a8a3a, pat: "check", bottom: "pants", bc: 0x555a66, shoes: 0xff8a3a } },
];
const PJ = { top: "pj", tc: 0x9ad8ff, tc2: 0xffffff, pat: "stars", bottom: "pj", shoes: false };
const homeOutfit = () => (HOME_OUTFITS[save.homeOutfit || 0] || HOME_OUTFITS[0]).o;
const teamShirt = () => { const c = typeof myClub === "function" ? myClub() : null; return { top: "hoodie", tc: c ? c.c1 : 0xff7a2a, tc2: c ? c.c2 : 0xffffff, pat: "logo", bottom: "none", shoes: 0xffffff, keepCap: true }; };
// ---------- Mom, house clothes ----------
if (typeof dressGrownUp === "function") dressGrownUp = function (m) { return dressRig(m, OUTFITS.mom); };
function houseClothesTick() {
  if (state !== "house" || !houseMe || !houseMe.isRig) return;
  const S = sea(), p = houseMe.g.position, inYard = p.x > 9.2, morning = S.bfDay !== S.season * 100 + S.day;
  const want = inYard ? "suit" : morning ? "pj" : "home" + (save.homeOutfit || 0);
  if (houseMe._wear === want) return; houseMe._wear = want;
  if (want === "suit") { undressRig(houseMe); toast("🩱 Changed into your swimsuit!"); } else dressRig(houseMe, want === "pj" ? PJ : homeOutfit());
}
{ const _st4 = step; step = function (dt) { _st4(dt); houseClothesTick(); meetShirtTick(); }; }
// wardrobe: swimwear (locker) or home clothes
if (typeof HOUSE !== "undefined") { const _bh = buildHouse; buildHouse = function () { _bh(); const w = HOUSE.items.find(i => i.id === "ward"); if (!w) return; const sw = w.use; w.label = "🎽 Wardrobe — swimwear & home clothes";
  w.use = () => { msgBox("🎽 Wardrobe", `Home clothes:<div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px;margin:8px 0">${HOME_OUTFITS.map((h, i) => `<button class="big" data-ho="${i}" style="font-size:15px;${(save.homeOutfit || 0) === i ? "outline:3px solid var(--accent)" : ""}">${h.name}</button>`).join("")}</div><button id="hoSwim">🩱 Swimwear, caps & goggles (locker)</button>`);
    document.querySelectorAll("[data-ho]").forEach(b => b.onclick = () => { save.homeOutfit = +b.dataset.ho; persist(); if (houseMe) houseMe._wear = null; $("seaMsg").classList.remove("on"); toast("👕 Looking good!"); });
    $("hoSwim").onclick = () => { $("seaMsg").classList.remove("on"); sw(); }; }; }; }
// ---------- meets: team t-shirt over the suit on deck; it comes off at the blocks ----------
function meetShirtTick() {
  if (state === "meet" && meetMe && meetMe.isRig && !meetMe._shirt) { meetMe._shirt = true; dressRig(meetMe, teamShirt()); }
  if (state === "race" && race && race.def && race.def.seasonMeet && race.me && race.me.model && race.me.model.isRig) {
    const m = race.me.model;
    if (!race._shirtOn && race.T < -1.6) { race._shirtOn = true; race.T = Math.min(race.T, -4.5); dressRig(m, teamShirt()); }
    if (race._shirtOn && !race._shirtOff && race.T >= -1.6) { race._shirtOff = true; undressRig(m); if (typeof emote === "function") emote("👕", m); if (!simMode) toast("👕 Team shirt off — swim time!"); }
  }
}
window.__cl = { dressRig, undressRig, OUTFITS, HOME_OUTFITS };
