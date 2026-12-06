"use strict";
// Splash Dash — cheap crowds: every person is a few instanced body parts (one draw call per part for hundreds of people),
// posed in code: sit, stand, cheer, clap, wave, phone (photo flashes), sign (team signs), walk, stretch, clipboard, stopwatch.
const PEOPLE_MAX = 420;
const PEOPLE = (() => {
  const mk = (geo, n = PEOPLE_MAX) => { const m = new THREE.InstancedMesh(geo, toon(0xffffff), n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const torsoG = new THREE.CapsuleGeometry(0.2, 0.32, 4, 10), headG = new THREE.SphereGeometry(0.2, 14, 10), hairG = new THREE.SphereGeometry(0.212, 14, 8, 0, TAU, 0, Math.PI * 0.55);
  const armG = new THREE.CapsuleGeometry(0.06, 0.34, 3, 6); armG.translate(0, -0.2, 0);    // hangs down from the shoulder
  const legG = new THREE.CapsuleGeometry(0.075, 0.38, 3, 6); legG.translate(0, -0.22, 0);
  const hatG = new THREE.CylinderGeometry(0.17, 0.24, 0.14, 12), propG = new THREE.BoxGeometry(0.12, 0.2, 0.03);
  const parts = { torso: mk(torsoG), head: mk(headG), hair: mk(hairG), armL: mk(armG), armR: mk(armG), legL: mk(legG), legR: mk(legG), hat: mk(hatG), prop: mk(propG) };
  return { list: [], parts, signs: [], flashes: [] };
})();
const _po = new THREE.Object3D(), _pm = new THREE.Matrix4(), _pb = new THREE.Matrix4(), _pc = new THREE.Color();
const SHIRTS = [0xe8453c, 0xffd23a, 0x2f5fd8, 0x3fae6a, 0xff8a2a, 0x9a5ae0, 0xffffff, 0x22b8b0, 0xff6aa8, 0x24346e, 0x8a5a3a, 0x5a8ab8];
const SKIN_T = [0xf6d2b0, 0xe8b48a, 0xc98e62, 0x8d5a3a, 0x6a4028, 0xffe0c8], HAIR_T = [0x2a1c14, 0x5a3a22, 0x8a5a2a, 0xc8602a, 0xe8c070, 0xbababa, 0x1a1a22];
// add a person; o: {x,y,z,ry,pose,shirt,skin,hair,hat,kid,team}
function addPerson(o) { const p = Object.assign({ ry: 0, pose: "stand", shirt: pick(SHIRTS), skin: pick(SKIN_T), hair: pick(HAIR_T), hat: Math.random() < 0.18 ? pick([0xffffff, 0xe8453c, 0x2f5fd8, 0xffd23a]) : null, s: o.kid ? 0.72 : rnd(0.95, 1.1), ph: Math.random() * 10 }, o); PEOPLE.list.push(p); return p; }
function clearPeople() { PEOPLE.list.length = 0; for (const s of PEOPLE.signs) scene.remove(s); PEOPLE.signs.length = 0; for (const k in PEOPLE.parts) PEOPLE.parts[k].count = 0; }
function signFor(p, text, bg) { const t = canvasTex(256, 96, (g, w, h) => { g.fillStyle = bg || "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1f3358"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = bg && bg !== "#fff" ? "#fff" : "#e8453c"; g.font = "bold 40px Trebuchet MS"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text.slice(0, 12), w / 2, h / 2 + 2); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); scene.add(m); PEOPLE.signs.push(m); p.sign = m; p.pose = "sign"; }
// pose: returns angles for arms (x = forward swing, z = out to the side), legs, body height
function poseOf(p, t, hype) {
  const ph = p.ph + t; let aL = 0.1, aR = 0.1, zL = 0.15, zR = -0.15, legX = 0, sit = false, bob = 0;
  switch (p.pose) {
    case "sit": sit = true; aL = aR = 0.5 + Math.sin(ph * 0.7) * 0.05; break;
    case "cheer": aL = aR = 2.9 + Math.sin(ph * 9) * 0.25; zL = 0.35; zR = -0.35; bob = Math.abs(Math.sin(ph * 6)) * 0.12; break;
    case "clap": aL = aR = 1.2; zL = -0.3 + Math.abs(Math.sin(ph * 10)) * 0.4; zR = -zL; break;
    case "wave": aR = 2.7; zR = -0.5 + Math.sin(ph * 8) * 0.4; break;
    case "phone": aL = aR = 1.5; zL = -0.25; zR = 0.25; break;
    case "sign": aL = aR = 2.9; zL = 0.15; zR = -0.15; bob = Math.abs(Math.sin(ph * 4)) * 0.1 * (1 + hype); break;
    case "walk": aL = Math.sin(ph * 6) * 0.5; aR = -aL; legX = Math.sin(ph * 6) * 0.5; bob = Math.abs(Math.cos(ph * 6)) * 0.05; break;
    case "stretch": aL = aR = 3.0; zL = 0.4 + Math.sin(ph * 2) * 0.3; zR = -zL; break;
    case "clipboard": aL = 1.0; aR = 0.8; zL = -0.3; zR = 0.25; break;
    case "stopwatch": aR = 1.3; zR = 0.2; aL = 0.2; break;
    case "eat": aR = 1.6 + Math.sin(ph * 3) * 0.4; zR = 0.3; break;
  }
  // crowd standing up and cheering at exciting moments
  if (p.fan && hype > 0.55 && p.pose !== "sign") { sit = false; aL = aR = 2.9 + Math.sin(ph * 9) * 0.25; zL = 0.35; zR = -0.35; bob = Math.abs(Math.sin(ph * 6)) * 0.12; }
  if (p.fan && PEOPLE.wave != null) { const d = Math.abs(p.z - PEOPLE.wave); if (d < 2.5) { sit = false; aL = aR = 3; zL = 0.3; zR = -0.3; bob = 0.25 * (1 - d / 2.5); } }
  return { aL, aR, zL, zR, legX, sit, bob };
}
function updatePeople(t, hype) {
  const P = PEOPLE.parts, L = PEOPLE.list, n = L.length; for (const k in P) P[k].count = n;
  let hats = 0, props = 0;
  for (let i = 0; i < n; i++) {
    const p = L[i], q = poseOf(p, t, hype), s = p.s;
    if (p.walkTo) { const dx = p.walkTo[0] - p.x, dz = p.walkTo[1] - p.z, d = Math.hypot(dx, dz); if (d > 0.2) { p.x += dx / d * 1.2 * 0.016; p.z += dz / d * 1.2 * 0.016; p.ry = Math.atan2(dx, dz); } else { p.walkTo = null; p.pose = p.after || "stand"; } }
    _pb.compose(_po.position.set(p.x, p.y + q.bob, p.z), _po.quaternion.setFromEuler(_po.rotation.set(0, p.ry, 0)), _po.scale.set(s, s, s));
    const hip = q.sit ? 0.48 : 0.62;
    const put = (mesh, idx, x, y, z, rx, rz, col) => { _po.position.set(x, y, z); _po.rotation.set(rx, 0, rz); _po.scale.set(1, 1, 1); _po.updateMatrix(); _pm.multiplyMatrices(_pb, _po.matrix); mesh.setMatrixAt(idx, _pm); if (col != null) mesh.setColorAt(idx, _pc.setHex(col)); };
    put(P.torso, i, 0, hip + 0.32, 0, 0, 0, p.shirt);
    put(P.head, i, 0, hip + 0.82, 0, 0, 0, p.skin);
    put(P.hair, i, 0, hip + 0.84, -0.01, -0.35, 0, p.hair);
    put(P.armL, i, 0.27, hip + 0.55, 0, -q.aL, q.zL, p.skin); put(P.armR, i, -0.27, hip + 0.55, 0, -q.aR, q.zR, p.skin);
    if (q.sit) { put(P.legL, i, 0.1, hip, 0, -1.45, 0, p.pants || 0x34405a); put(P.legR, i, -0.1, hip, 0, -1.45, 0, p.pants || 0x34405a); }
    else { put(P.legL, i, 0.1, hip, 0, q.legX, 0, p.pants || 0x34405a); put(P.legR, i, -0.1, hip, 0, -q.legX, 0, p.pants || 0x34405a); }
    if (p.hat != null) put(P.hat, hats++, 0, hip + 1.02, 0, 0, 0, p.hat);
    if (p.pose === "phone" || p.pose === "clipboard" || p.pose === "stopwatch" || p.pose === "eat") put(P.prop, props++, 0, hip + 0.62, 0.3, -0.3, 0, p.pose === "clipboard" ? 0xc8a46a : p.pose === "eat" ? 0xffd23a : 0x222222);
    if (p.sign) { p.sign.position.set(p.x + Math.sin(p.ry) * 0.1, p.y + (hip + 1.45) * s + q.bob, p.z + Math.cos(p.ry) * 0.1); p.sign.rotation.y = p.ry; }
    if (p.pose === "phone" && Math.random() < 0.004 && PEOPLE.flashes.length < 8) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); f.scale.set(1.2, 1.2, 1); f.position.set(p.x, p.y + (hip + 0.7) * s, p.z); f.userData.t = 0.18; scene.add(f); PEOPLE.flashes.push(f); }
  }
  P.hat.count = hats; P.prop.count = props;
  for (const k in P) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  for (let i = PEOPLE.flashes.length - 1; i >= 0; i--) { const f = PEOPLE.flashes[i]; f.userData.t -= 0.016; f.material.opacity = Math.max(0, f.userData.t / 0.18); if (f.userData.t <= 0) { scene.remove(f); PEOPLE.flashes.splice(i, 1); } }
  if (PEOPLE.wave != null) { PEOPLE.wave += 0.3; if (PEOPLE.wave > 34) PEOPLE.wave = null; }
}
function setPeopleVisible(v) { for (const k in PEOPLE.parts) PEOPLE.parts[k].visible = v; for (const s of PEOPLE.signs) s.visible = v; }
// fill the stands with fans (parents, grandparents, kids) — some in team colours with signs, phones, snacks
function fillStands(teams, cheerName) {
  const rows = 4, per = 34, x0 = POOL_W / 2 + 4;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    if (Math.random() < 0.08) continue;
    const team = teams && teams.length && Math.random() < 0.45 ? pick(teams) : null, kid = Math.random() < 0.22;
    const p = addPerson({ x: x0 + r * 3 - 0.85 + rnd(-0.06, 0.06), y: 0.8 + r * 0.8, z: -3 + i * (31 / per) + rnd(-0.1, 0.1), ry: -Math.PI / 2, pose: pick(["sit", "sit", "sit", "sit", "clap", "phone", "wave", "eat"]), kid, fan: true, shirt: team ? team.c1 : undefined, hair: Math.random() < 0.15 ? 0xd8d8d8 : undefined });
    if (team && Math.random() < 0.13) signFor(p, "GO " + team.code + "!", "#" + team.c1.toString(16).padStart(6, "0"));
  }
  if (cheerName) { const p = addPerson({ x: x0 - 0.85, y: 0.8, z: 4, ry: -Math.PI / 2, fan: true, shirt: 0xff6aa8 }); signFor(p, "GO " + cheerName.toUpperCase() + "!", "#ff6aa8"); const p2 = addPerson({ x: x0 + 3 - 0.85, y: 1.6, z: 4.6, ry: -Math.PI / 2, fan: true, pose: "wave" }); p2.cheersYou = true; }
}
