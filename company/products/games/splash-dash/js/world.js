"use strict";
// Splash Dash — the 3D world: pool, ocean, swimmers, splashes. Game rules live in game.js.

let THEME = document.documentElement.dataset.theme === "space" ? "space" : "cozy";
var themeReady = false;
const POOL_LEN = 25, LANES = 8, LANE_W = 2.5, POOL_W = LANES * LANE_W;
const laneX = i => -POOL_W / 2 + LANE_W * (i + 0.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById("game").appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 68 : 55; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();

const hemi = new THREE.HemisphereLight(0xffffff, 0x88aacc, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-20, 40, 10); scene.add(sun);
const fill = new THREE.PointLight(0x22e4ff, 0, 60); fill.position.set(0, 8, 12); scene.add(fill);

// ---------- textures: canvas versions first, Gemini pictures replace them when they load ----------
function canvasTex(w, h, draw, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
const TEX = {};
// themed texture: {cozy, space} canvases; art(name) swaps in a picture
function artTex(file, fallback, apply) {
  apply(fallback);
  new THREE.TextureLoader().load("art/" + file, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    t.repeat.copy(fallback.repeat); apply(t);
  }, undefined, () => {});
}
const tileCanvas = (bg, line, glow) => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  if (glow) { g.globalAlpha = 0.25; g.fillStyle = glow; for (let i = 0; i < 6; i++) g.fillRect(Math.random() * w, Math.random() * h, 6, 6); g.globalAlpha = 1; }
};
const causticTex = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 22; g.lineWidth = 1 + Math.random() * 2.5;
    g.beginPath(); for (let a = 0; a < 6.4; a += 0.5) { const rr = r * (0.75 + 0.5 * Math.sin(a * 3 + i)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke(); for (const [dx, dy] of [[w, 0], [-w, 0], [0, h], [0, -h]]) { g.save(); g.translate(dx, dy); g.stroke(); g.restore(); }
  }
}, [3, 5]);

// ---------- materials that change with the Cozy / Space look ----------
const LOOK = {
  cozy:  { water: 0x3cc8ec, waterOp: 0.62, floor: 0xffffff, deck: 0xffffff, wall: 0xbfeaf5, rim: 0xffffff, laneLine: 0x1f3c7a, sky: 0x9ad8ff, fog: 0xbfe6ff,
           rope: [0xe8453c, 0x2f5fd8, 0xffffff], stand: 0xf4b860, sea: 0x2fb8d8, sand: 0xe9d4a0, hemiI: 1.6, sunI: 2.2 },
  space: { water: 0x3a2ad8, waterOp: 0.58, floor: 0xb8c8ff, deck: 0xc8c8ff, wall: 0x1a1f4a, rim: 0x22e4ff, laneLine: 0x22e4ff, sky: 0x060818, fog: 0x0b0d26,
           rope: [0xff4fd8, 0x22e4ff, 0xfff6a0], stand: 0x2a2f6a, sea: 0x4a2ad0, sand: 0x3a2a6a, hemiI: 1.0, sunI: 1.2 }
};
const M = {
  water: new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.12, metalness: 0.1, depthWrite: false }),
  caustic: new THREE.MeshBasicMaterial({ map: causticTex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
  floor: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
  deck: new THREE.MeshStandardMaterial({ roughness: 0.8 }),
  wall: new THREE.MeshStandardMaterial({ roughness: 0.5 }),
  rim: new THREE.MeshStandardMaterial({ roughness: 0.4 }),
  laneLine: new THREE.MeshStandardMaterial({ roughness: 0.5 }),
  stand: new THREE.MeshStandardMaterial({ roughness: 0.8 }),
  block: new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.5 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x22283a, roughness: 0.6 }),
  sea: new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.88, roughness: 0.2, metalness: 0.05, flatShading: false }),
  sand: new THREE.MeshStandardMaterial({ roughness: 1 }),
  neon: new THREE.MeshBasicMaterial({ color: 0x22e4ff })
};
const themedTex = {};   // name -> {cozy, space} textures
function themeTexPair(name, cozyFile, spaceFile, cozyCanvas, spaceCanvas, rep) {
  const pair = themedTex[name] = { cozy: canvasTex(128, 128, cozyCanvas, rep), space: canvasTex(128, 128, spaceCanvas, rep) };
  for (const [k, file] of [["cozy", cozyFile], ["space", spaceFile]])
    new THREE.TextureLoader().load("art/" + file, t => {
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.copy(pair[k].repeat);
      pair[k] = t; if (themeReady) applyTheme();
    }, undefined, () => {});
}
themeTexPair("floor", "t_pool.jpg", "t_pool_space.jpg", tileCanvas("#bfeefa", "#8fd4ea"), tileCanvas("#141a44", "#22e4ff", "#ff4fd8"), [6, 10]);
themeTexPair("deck", "t_deck.jpg", "t_deck_space.jpg", tileCanvas("#f3dcb4", "#e2c08e"), tileCanvas("#24264e", "#3a3f7a", "#a66aff"), [10, 10]);
themeTexPair("sea", "t_sea.jpg", "t_sea_space.jpg", (g, w, h) => { g.fillStyle = "#2fb8d8"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; for (let i = 0; i < 20; i++) { g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.arc(x, y, 6 + Math.random() * 10, 3.6, 5.8); g.stroke(); } },
  (g, w, h) => { g.fillStyle = "#2a1a7a"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(34,228,255,.6)"; g.lineWidth = 2; for (let i = 0; i < 20; i++) { g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.arc(x, y, 6 + Math.random() * 10, 3.6, 5.8); g.stroke(); } }, [24, 24]);
themeTexPair("sand", "t_sand.jpg", "t_sand.jpg", tileCanvas("#e9d4a0", "#dcc48c"), tileCanvas("#3a2a6a", "#4a3a8a"), [30, 30]);

// ---------- pool venue ----------
const pool = new THREE.Group(); scene.add(pool);
const box = (w, h, d, mat, x, y, z, parent = pool) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };
const DEPTH = 2;
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(POOL_W, POOL_LEN), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -DEPTH, POOL_LEN / 2); pool.add(floor);
  const cau = new THREE.Mesh(new THREE.PlaneGeometry(POOL_W, POOL_LEN), M.caustic); cau.rotation.x = -Math.PI / 2; cau.position.set(0, -DEPTH + 0.02, POOL_LEN / 2); pool.add(cau);
  for (let i = 0; i < LANES; i++) {
    box(0.25, 0.02, POOL_LEN - 4, M.laneLine, laneX(i), -DEPTH + 0.03, POOL_LEN / 2);
    for (const z of [2.2, POOL_LEN - 2.2]) box(1.0, 0.02, 0.25, M.laneLine, laneX(i), -DEPTH + 0.03, z);
    for (const z of [0.05, POOL_LEN - 0.05]) box(0.25, 1.4, 0.02, M.laneLine, laneX(i), -1.1, z);   // target crosses on the walls
  }
  box(POOL_W, DEPTH, 0.1, M.wall, 0, -DEPTH / 2, -0.05); box(POOL_W, DEPTH, 0.1, M.wall, 0, -DEPTH / 2, POOL_LEN + 0.05);
  box(0.1, DEPTH, POOL_LEN, M.wall, -POOL_W / 2 - 0.05, -DEPTH / 2, POOL_LEN / 2); box(0.1, DEPTH, POOL_LEN, M.wall, POOL_W / 2 + 0.05, -DEPTH / 2, POOL_LEN / 2);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(POOL_W, POOL_LEN, 1, 1), M.water); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, POOL_LEN / 2); water.renderOrder = 2; pool.add(water);
  // rim + deck
  const R = 0.5, Dk = 14;
  box(POOL_W + 2 * R, 0.3, R, M.rim, 0, 0.15, -R / 2); box(POOL_W + 2 * R, 0.3, R, M.rim, 0, 0.15, POOL_LEN + R / 2);
  box(R, 0.3, POOL_LEN, M.rim, -POOL_W / 2 - R / 2, 0.15, POOL_LEN / 2); box(R, 0.3, POOL_LEN, M.rim, POOL_W / 2 + R / 2, 0.15, POOL_LEN / 2);
  box(POOL_W + 2 * (R + Dk), 0.3, Dk, M.deck, 0, 0.0, -R - Dk / 2); box(POOL_W + 2 * (R + Dk), 0.3, Dk, M.deck, 0, 0.0, POOL_LEN + R + Dk / 2);
  box(Dk, 0.3, POOL_LEN + 2 * R, M.deck, -POOL_W / 2 - R - Dk / 2, 0.0, POOL_LEN / 2); box(Dk, 0.3, POOL_LEN + 2 * R, M.deck, POOL_W / 2 + R + Dk / 2, 0.0, POOL_LEN / 2);
  // starting blocks at both ends
  for (let i = 0; i < LANES; i++) for (const [z, f] of [[-0.55, 1], [POOL_LEN + 0.55, -1]]) {
    const b = box(0.9, 0.7, 0.8, M.block, laneX(i), 0.45, z); b.rotation.x = -0.12 * f;
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#1f3c7a"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText(i + 1, 32, 50); }) }));
    n.position.set(laneX(i), 0.5, z - 0.41 * f); n.rotation.y = f > 0 ? Math.PI : 0; pool.add(n);
  }
  // backstroke flags
  const flagG = new THREE.ConeGeometry(0.18, 0.4, 3); flagG.rotateX(Math.PI);
  for (const z of [5, POOL_LEN - 5]) {
    for (const s of [-1, 1]) box(0.08, 2.2, 0.08, M.dark, s * (POOL_W / 2 + 1), 1.1, z);
    box(POOL_W + 2, 0.03, 0.03, M.dark, 0, 2.1, z);
    for (let x = -POOL_W / 2; x <= POOL_W / 2; x += 0.6) { const f = new THREE.Mesh(flagG, new THREE.MeshStandardMaterial({ color: [0xe8453c, 0xffffff, 0x2f5fd8][Math.round(x / 0.6 + 20) % 3] })); f.position.set(x, 1.9, z); pool.add(f); }
  }
}
// lane ropes (instanced floats)
const ropes = (() => {
  const g = new THREE.SphereGeometry(0.11, 8, 6); g.scale(1, 0.8, 1.6);
  const per = Math.floor(POOL_LEN / 0.32), n = (LANES + 1) * per;
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.35 }), n);
  const d = new THREE.Object3D(); let k = 0;
  for (let r = 0; r <= LANES; r++) for (let i = 0; i < per; i++) {
    const z = 0.2 + i * 0.32; d.position.set(-POOL_W / 2 + r * LANE_W + (r === 0 ? 0.15 : r === LANES ? -0.15 : 0), 0.02, z); d.updateMatrix(); m.setMatrixAt(k, d.matrix);
    m.userData[k] = (z < 5 || z > POOL_LEN - 5) ? 0 : (i % 2 ? 1 : 2); k++;
  }
  pool.add(m); return m;
})();
// stands + crowd
const crowd = (() => {
  for (let t = 0; t < 4; t++) box(3, 0.8 + t * 0.8, POOL_LEN + 10, M.stand, POOL_W / 2 + 4 + t * 3, (0.8 + t * 0.8) / 2, POOL_LEN / 2);
  const body = new THREE.CapsuleGeometry(0.28, 0.45, 3, 8), head = new THREE.SphereGeometry(0.22, 10, 8);
  const rows = 4, per = 30, n = rows * per;
  const mb = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
  const mh = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
  const seats = [], skins = [0xf6d2b0, 0xe0aa7e, 0xb7835a, 0x7a5236, 0xffe0c8];
  const shirts = [0xe8453c, 0xffd23a, 0x2f5fd8, 0x3fae6a, 0xff8a2a, 0x9a5ae0, 0xffffff, 0x22b8b0, 0xff6aa8];
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const k = r * per + i; seats.push({ x: POOL_W / 2 + 4 + r * 3 + (Math.random() - 0.5) * 0.6, y: 0.8 + r * 0.8 + 0.55, z: -3 + i * ((POOL_LEN + 6) / per) + Math.random() * 0.3, ph: Math.random() * 6 });
    mb.setColorAt(k, new THREE.Color(shirts[(Math.random() * shirts.length) | 0])); mh.setColorAt(k, new THREE.Color(skins[(Math.random() * skins.length) | 0]));
  }
  pool.add(mb, mh); return { mb, mh, seats, hype: 0 };
})();
const tmpO = new THREE.Object3D();
function animCrowd(t) {
  const { mb, mh, seats, hype } = crowd;
  for (let k = 0; k < seats.length; k++) {
    const s = seats[k], j = Math.max(0, Math.sin(t * (4 + hype * 6) + s.ph)) * (0.05 + hype * 0.35);
    tmpO.position.set(s.x, s.y + j, s.z); tmpO.rotation.set(0, 0, 0); tmpO.updateMatrix(); mb.setMatrixAt(k, tmpO.matrix);
    tmpO.position.y += 0.62; tmpO.updateMatrix(); mh.setMatrixAt(k, tmpO.matrix);
  }
  mb.instanceMatrix.needsUpdate = mh.instanceMatrix.needsUpdate = true;
}
// banners + scenery on the far side
const bannerMat = { cozy: new THREE.MeshBasicMaterial({ color: 0xffffff }), space: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
{
  const fb = { cozy: canvasTex(512, 128, (g, w, h) => { const c = ["#ff6a5a", "#ffd23a", "#3ab0ff", "#5ad06a"]; for (let i = 0; i < 16; i++) { g.fillStyle = c[i % 4]; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 60); g.fill(); } g.fillStyle = "#2a5ab0"; g.font = "bold 48px Trebuchet MS"; g.textAlign = "center"; g.fillText("🌊  🏆  🌊", w / 2, 110); }),
    space: canvasTex(512, 128, (g, w, h) => { g.fillStyle = "#0b0d26"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ff4fd8"; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#22e4ff"; g.font = "bold 48px Trebuchet MS"; g.textAlign = "center"; g.fillText("✦  🪐  ✦", w / 2, 84); }) };
  bannerMat.cozy.map = fb.cozy; bannerMat.space.map = fb.space;
  new THREE.TextureLoader().load("art/banner.jpg", t => { t.colorSpace = THREE.SRGBColorSpace; bannerMat.cozy.map = t; bannerMat.cozy.needsUpdate = true; }, undefined, () => {});
  new THREE.TextureLoader().load("art/banner_space.jpg", t => { t.colorSpace = THREE.SRGBColorSpace; bannerMat.space.map = t; bannerMat.space.needsUpdate = true; }, undefined, () => {});
}
const banners = [];
for (const z of [3, 12.5, 22]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(7, 2), bannerMat.cozy); b.position.set(-POOL_W / 2 - 6, 2.2, z); b.rotation.y = Math.PI / 2; pool.add(b); banners.push(b); box(0.15, 3.4, 0.15, M.dark, -POOL_W / 2 - 6.05, 1.7, z - 3.5); box(0.15, 3.4, 0.15, M.dark, -POOL_W / 2 - 6.05, 1.7, z + 3.5); }
const cozyDeco = new THREE.Group(), spaceDeco = new THREE.Group(); pool.add(cozyDeco, spaceDeco);
{ // palm trees + clouds (cozy)
  const trunk = new THREE.MeshStandardMaterial({ color: 0xa8743a }), leaf = new THREE.MeshStandardMaterial({ color: 0x3fae5a, flatShading: true });
  for (const [x, z] of [[-26, -8], [-30, 6], [-27, 20], [-31, 32], [-22, 40], [20, 42], [-14, -14], [24, -12]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 7, 6), trunk); t.position.set(x, 3.5, z); t.rotation.z = 0.12; cozyDeco.add(t);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4, 4), leaf); l.position.set(x + 0.4, 7.2, z); l.rotation.set(0, i, 1.9); l.translateY(1.6); cozyDeco.add(l); }
  }
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x99aabb });
  for (let i = 0; i < 9; i++) { const c = new THREE.Group(); for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 2, 10, 8), cloudM); s.position.set(j * 3.5, Math.random() * 1.5, Math.random() * 2); c.add(s); } c.position.set(-120 + i * 32, 40 + Math.random() * 20, 120 + Math.random() * 60 - (i % 2) * 220); cozyDeco.add(c); }
  // stars, planet, dome ring (space)
  const sg = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 1600; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(400); if (v.y < -40) v.y = -v.y; sp.push(v.x, v.y, v.z); }
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  spaceDeco.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));
  const pl = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), new THREE.MeshStandardMaterial({ color: 0xff6ad8, emissive: 0x6a1a8a, roughness: 0.8 })); pl.position.set(-120, 60, 160); spaceDeco.add(pl);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(48, 3, 4, 64), new THREE.MeshBasicMaterial({ color: 0x22e4ff, transparent: true, opacity: 0.55 })); ring.position.copy(pl.position); ring.rotation.set(1.2, 0.3, 0); spaceDeco.add(ring);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 14), new THREE.MeshStandardMaterial({ color: 0xbff8ff, emissive: 0x2a6a8a })); moon.position.set(140, 70, -60); spaceDeco.add(moon);
  for (const s of [-1, 1]) box(0.12, 0.12, POOL_LEN + 1, M.neon, s * (POOL_W / 2 + 0.55), 0.32, POOL_LEN / 2, spaceDeco);
  for (const z of [-0.55, POOL_LEN + 0.55]) box(POOL_W + 1.2, 0.12, 0.12, M.neon, 0, 0.32, z, spaceDeco);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(26, 0.4, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: 0x6a5aff, transparent: true, opacity: 0.5 })); arch.position.set(0, 0, POOL_LEN / 2); arch.rotation.y = Math.PI / 2; spaceDeco.add(arch);
}
// night lights
const lightPoles = new THREE.Group(); pool.add(lightPoles);
for (const [x, z] of [[-POOL_W / 2 - 4, -3], [-POOL_W / 2 - 4, POOL_LEN + 3], [POOL_W / 2 + 16, -3], [POOL_W / 2 + 16, POOL_LEN + 3]]) {
  box(0.3, 12, 0.3, M.dark, x, 6, z, lightPoles);
  box(2.4, 1, 0.6, new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), x, 12.2, z, lightPoles);
}
// scoreboard
const board = { canvas: document.createElement("canvas") }; board.canvas.width = 512; board.canvas.height = 340;
board.tex = new THREE.CanvasTexture(board.canvas); board.tex.colorSpace = THREE.SRGBColorSpace;
{ const g = new THREE.Group(); box(11.4, 6.2, 0.4, M.dark, 0, 0, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(11, 5.6), new THREE.MeshBasicMaterial({ map: board.tex, toneMapped: false })); s.position.z = -0.21; s.rotation.y = Math.PI; g.add(s);
  box(0.4, 5, 0.4, M.dark, -4, -5, 0, g); box(0.4, 5, 0.4, M.dark, 4, -5, 0, g); g.position.set(0, 7.6, POOL_LEN + 9); pool.add(g); board.g = g; }

// ---------- ocean ----------
const ocean = new THREE.Group(); ocean.visible = false; scene.add(ocean);
const SEA_SIZE = 260, SEA_SEG = 64;
const seaGeo = new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE, SEA_SEG, SEA_SEG); seaGeo.rotateX(-Math.PI / 2);
const seaMesh = new THREE.Mesh(seaGeo, M.sea); seaMesh.renderOrder = 2; ocean.add(seaMesh);
const sandMesh = new THREE.Mesh(new THREE.PlaneGeometry(SEA_SIZE * 2, SEA_SIZE * 2), M.sand); sandMesh.rotation.x = -Math.PI / 2; sandMesh.position.y = -7; ocean.add(sandMesh);
let seaWave = 0.2;
function waveH(x, z, t) { return (Math.sin(x * 0.16 + t * 1.1) * 0.6 + Math.sin(z * 0.21 + t * 1.4) * 0.5 + Math.sin((x + z) * 0.09 + t * 0.7) * 0.5) * seaWave; }
let seaTick = 0;
function updateSea(cx, cz, t) {
  const step = SEA_SIZE / SEA_SEG; const ox = Math.round(cx / step) * step, oz = Math.round(cz / step) * step;
  seaMesh.position.set(ox, 0, oz);
  const p = seaGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, waveH(p.getX(i) + ox, p.getZ(i) + oz, t));
  p.needsUpdate = true; if ((seaTick++ & 1) === 0) seaGeo.computeVertexNormals();
  const tx = M.sea.map; if (tx) { tx.offset.set(ox / SEA_SIZE * tx.repeat.x, -oz / SEA_SIZE * tx.repeat.y); }
  sandMesh.position.x = ox; sandMesh.position.z = oz; const ts = M.sand.map; if (ts) ts.offset.set(ox / (SEA_SIZE * 2) * ts.repeat.x, -oz / (SEA_SIZE * 2) * ts.repeat.y);
}

// sprites made from Gemini pictures (with drawn stand-ins until they load)
const spriteMats = {};
function spriteMat(name, draw) {
  if (spriteMats[name]) return spriteMats[name];
  const m = new THREE.SpriteMaterial({ map: canvasTex(128, 128, draw), transparent: true, depthWrite: false });
  new THREE.TextureLoader().load("art/" + name + ".webp", t => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; }, undefined, () => {});
  return spriteMats[name] = m;
}
const DRAW = {
  jelly: (g) => { g.fillStyle = "rgba(255,140,200,.85)"; g.beginPath(); g.arc(64, 54, 36, Math.PI, 0); g.fill(); g.strokeStyle = "rgba(255,140,200,.8)"; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(36 + i * 14, 56); g.quadraticCurveTo(28 + i * 14, 84, 40 + i * 14, 116); g.stroke(); } g.fillStyle = "#3a2040"; g.beginPath(); g.arc(52, 42, 4, 0, 7); g.arc(76, 42, 4, 0, 7); g.fill(); },
  jelly_space: (g) => { g.fillStyle = "rgba(34,228,255,.8)"; g.beginPath(); g.arc(64, 54, 36, Math.PI, 0); g.fill(); g.strokeStyle = "rgba(255,79,216,.85)"; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(36 + i * 14, 56); g.quadraticCurveTo(28 + i * 14, 84, 40 + i * 14, 116); g.stroke(); } },
  dolphin: (g) => { g.fillStyle = "#5a8ab8"; g.beginPath(); g.ellipse(64, 70, 50, 20, -0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(60, 52); g.lineTo(76, 28); g.lineTo(82, 56); g.fill(); g.beginPath(); g.moveTo(16, 84); g.lineTo(2, 70); g.lineTo(6, 100); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(98, 62, 4, 0, 7); g.fill(); },
  dolphin_space: (g) => { DRAW.dolphin(g); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(255,79,216,.5)"; g.fillRect(0, 0, 128, 128); },
  shell: (g) => { g.fillStyle = "#ffc0c8"; g.beginPath(); g.moveTo(64, 110); for (let a = 0; a <= 1; a += 0.1) g.lineTo(64 + Math.cos(Math.PI * (1 + a)) * 50, 80 + Math.sin(Math.PI * (1 + a)) * 54); g.fill(); g.strokeStyle = "#e08a98"; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(64, 108); g.lineTo(18 + i * 15, 36 + Math.abs(i - 3) * 8); g.stroke(); } },
  coral: (g) => { g.strokeStyle = "#ff6a8a"; g.lineWidth = 10; g.lineCap = "round"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(64, 124); g.quadraticCurveTo(30 + i * 18, 80, 20 + i * 22, 20 + (i % 2) * 20); g.stroke(); } },
  coral_space: (g) => { g.fillStyle = "#22e4ff"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(40 + i * 12, 124); g.lineTo(50 + i * 12, 20 + (i % 3) * 20); g.lineTo(60 + i * 12, 124); g.fill(); } },
  palm: (g) => { g.fillStyle = "#e9d4a0"; g.beginPath(); g.ellipse(64, 112, 60, 14, 0, 0, 7); g.fill(); g.strokeStyle = "#a8743a"; g.lineWidth = 8; g.beginPath(); g.moveTo(60, 110); g.quadraticCurveTo(50, 60, 70, 30); g.stroke(); g.fillStyle = "#3fae5a"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(70, 30, 34, 9, i * 1.05, 0, 7); g.fill(); } },
  buoy: (g) => { g.lineWidth = 18; g.strokeStyle = "#ff7a2a"; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); g.strokeStyle = "#fff"; for (let a = 0; a < 4; a++) { g.beginPath(); g.arc(64, 64, 40, a * 1.57, a * 1.57 + 0.4); g.stroke(); } },
  rock_space: (g) => { g.fillStyle = "#4a3a8a"; g.beginPath(); g.ellipse(64, 80, 56, 30, 0, 0, 7); g.fill(); g.fillStyle = "#22e4ff"; g.beginPath(); g.moveTo(50, 60); g.lineTo(58, 22); g.lineTo(66, 60); g.fill(); }
};
const sprite = (name, s, theme) => { const key = theme === "space" && DRAW[name + "_space"] ? name + "_space" : name; const sp = new THREE.Sprite(spriteMat("s_" + key, DRAW[key])); sp.scale.set(s, s, 1); return sp; };

// buoy rings, arrow, current patches
const ringMat = new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.4, emissive: 0x000000 });
const ringNextMat = new THREE.MeshStandardMaterial({ color: 0xffe14a, roughness: 0.3, emissive: 0xffa020, emissiveIntensity: 0.6 });
const ringDoneMat = new THREE.MeshStandardMaterial({ color: 0x7ad08a, roughness: 0.5, transparent: true, opacity: 0.5 });
const ringGeo = new THREE.TorusGeometry(2.4, 0.3, 10, 28);
const arrowShape = new THREE.Shape(); arrowShape.moveTo(0, 0.9); arrowShape.lineTo(0.75, 0); arrowShape.lineTo(0.28, 0); arrowShape.lineTo(0.28, -0.8); arrowShape.lineTo(-0.28, -0.8); arrowShape.lineTo(-0.28, 0); arrowShape.lineTo(-0.75, 0); arrowShape.closePath();
const arrowGeo = new THREE.ShapeGeometry(arrowShape); arrowGeo.rotateX(Math.PI / 2);   // lies flat, tip towards +z
const arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xffe14a, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthTest: false })); arrow.renderOrder = 5; ocean.add(arrow);
const currentTex = canvasTex(64, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.55)"; for (const y of [10, 74]) { g.beginPath(); g.moveTo(32, y); g.lineTo(56, y + 30); g.lineTo(42, y + 30); g.lineTo(42, y + 50); g.lineTo(22, y + 50); g.lineTo(22, y + 30); g.lineTo(8, y + 30); g.fill(); } });

// ---------- swimmers ----------
const SKINS = [0xf4c6a0, 0xe6ac80, 0xc98e62, 0x8d5a3a, 0x6a4028, 0xffdcc0];
function patternTex(c1, c2, pat) {
  const h = n => "#" + n.toString(16).padStart(6, "0");
  return canvasTex(64, 64, (g, w, hh) => {
    g.fillStyle = h(c1); g.fillRect(0, 0, w, hh); g.fillStyle = h(c2);
    if (pat === "stripes") for (let i = 0; i < 4; i++) g.fillRect(0, i * 16, w, 7);
    else if (pat === "rainbow") { const cs = ["#ff5a5a", "#ffb03a", "#ffe14a", "#5ad06a", "#3ab0ff", "#9a5ae0"]; cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 11, w, 11); }); }
    else if (pat === "dots") for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 23) % 64, (i * 37) % 64, 3, 0, 7); g.fill(); }
    else if (pat === "scales") for (let y = 0; y < 64; y += 8) for (let x = (y / 8 % 2) * 4; x < 64; x += 8) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI); g.fill(); }
    else if (pat === "cracks") { g.strokeStyle = h(c2); g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); let x = Math.random() * 64, y = 0; g.moveTo(x, y); while (y < 64) { x += (Math.random() - 0.5) * 14; y += 8; g.lineTo(x, y); } g.stroke(); } }
    else if (pat === "melon") { g.fillRect(0, 44, w, 20); g.fillStyle = "#222"; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse((i * 17) % 60 + 4, 10 + (i * 11) % 28, 2, 3, 0, 0, 7); g.fill(); } }
    else if (pat === "glowA") { g.fillStyle = "#101018"; g.fillRect(0, 0, w, 64); g.fillStyle = "#22f4ff"; for (let i = 0; i < 4; i++) g.fillRect(0, 6 + i * 16, w, 5); }
    else if (pat === "glowB") { g.fillStyle = "#101018"; g.fillRect(0, 0, w, 64); g.lineWidth = 5; for (const [c, y] of [["#ff4fd8", 18], ["#ffe14a", 42]]) { g.strokeStyle = c; g.beginPath(); for (let x = 0; x <= 64; x += 8) g.lineTo(x, y + ((x / 8) % 2 ? 8 : -8)); g.stroke(); } }
    else if (pat === "duckSuit") { g.beginPath(); g.moveTo(22, 20); g.lineTo(42, 20); g.lineTo(32, 32); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(24, 12, 5, 0, 7); g.arc(40, 12, 5, 0, 7); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.arc(24, 12, 2.4, 0, 7); g.arc(40, 12, 2.4, 0, 7); g.fill(); }
    else if (pat === "sharkSuit") { g.fillRect(0, 32, w, 32); g.fillStyle = "#c83a4a"; g.fillRect(8, 36, 48, 12); g.fillStyle = "#fff"; for (let x = 8; x < 56; x += 8) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x + 4, 43); g.lineTo(x + 8, 36); g.fill(); g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 4, 41); g.lineTo(x + 8, 48); g.fill(); } }
    else if (pat === "astro") { g.fillRect(0, 26, w, 6); g.fillStyle = "#e8453c"; g.fillRect(6, 8, 12, 9); g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(46, 13, 6, 0, 7); g.fill(); g.fillStyle = "#9aa"; g.fillRect(24, 40, 16, 12); }
    else if (pat === "pizza") { g.fillStyle = "#d8402a"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 23) % 56 + 4, (i * 31) % 56 + 4, 5, 0, 7); g.fill(); } g.fillStyle = "#4aa04a"; for (let i = 0; i < 6; i++) g.fillRect((i * 19) % 60, (i * 41) % 60, 4, 2); }
    else if (pat === "duck") { g.fillRect(0, 40, w, 6); g.fillStyle = "#222"; g.beginPath(); g.arc(22, 24, 3, 0, 7); g.arc(42, 24, 3, 0, 7); g.fill(); }
  });
}
const TAU = Math.PI * 2;
// ---------- chibi characters: big round head, eyes, cheeks, hair under the cap, goggles, hands and feet, toon shading + outline ----------
const toonGrad = (() => { const d = new Uint8Array([165, 215, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
// toon material with a soft warm rim light (like the Gemini portraits)
function toon(color, extra) {
  const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonGrad }, extra || {}));
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n gl_FragColor.rgb += vec3(1.0, 0.96, 0.9) * pow(rimF, 2.6) * 0.32;"); };
  return m;
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x2a2440, side: THREE.BackSide });
const HEAD_R = 0.31, HEAD_Z = 0.5;
// smooth bean-shaped body (one mesh, no seams): built round the y axis then laid along z
const TORSO_PROFILE = [[0.001, -0.33], [0.09, -0.325], [0.155, -0.29], [0.19, -0.2], [0.2, -0.09], [0.195, 0.02], [0.2, 0.12], [0.205, 0.19], [0.18, 0.25], [0.12, 0.3], [0.06, 0.325], [0.001, 0.33]];
const torsoGeo = new THREE.LatheGeometry(TORSO_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 28); torsoGeo.scale(1.12, 1, 0.86); torsoGeo.rotateX(Math.PI / 2); torsoGeo.computeVertexNormals();
const geo = {
  torso: torsoGeo, neck: new THREE.CylinderGeometry(0.085, 0.1, 0.14, 14), head: new THREE.SphereGeometry(HEAD_R, 32, 24),
  cap: new THREE.SphereGeometry(HEAD_R + 0.02, 32, 16, 0, TAU, 0, Math.PI * 0.56), capRim: new THREE.TorusGeometry((HEAD_R + 0.02) * Math.sin(Math.PI * 0.56), 0.018, 8, 40),
  logo: new THREE.CircleGeometry(0.06, 20),
  arm: new THREE.LatheGeometry([[0.001, 0], [0.055, 0.008], [0.076, 0.04], [0.074, 0.12], [0.066, 0.22], [0.06, 0.29], [0.04, 0.315], [0.001, 0.32]].map(([r, y]) => new THREE.Vector2(r, y)), 16), hand: new THREE.SphereGeometry(0.088, 16, 12), thumb: new THREE.SphereGeometry(0.038, 10, 8),
  leg: new THREE.LatheGeometry([[0.001, 0], [0.07, 0.01], [0.1, 0.05], [0.102, 0.11], [0.09, 0.2], [0.078, 0.27], [0.05, 0.31], [0.001, 0.32]].map(([r, y]) => new THREE.Vector2(r, y)), 16), foot: new THREE.CapsuleGeometry(0.072, 0.08, 6, 10),
  eye: new THREE.SphereGeometry(0.076, 18, 14), pupil: new THREE.SphereGeometry(0.032, 14, 10), iris: new THREE.SphereGeometry(0.054, 16, 12), shine: new THREE.SphereGeometry(0.019, 8, 6),
  cheek: new THREE.SphereGeometry(0.048, 14, 10), ear: new THREE.SphereGeometry(0.062, 14, 10), nose: new THREE.SphereGeometry(0.03, 12, 10),
  smile: new THREE.CircleGeometry(0.07, 24, Math.PI, Math.PI), teeth: new THREE.PlaneGeometry(0.12, 0.022), mouthO: new THREE.SphereGeometry(0.05, 14, 10), oface: new THREE.TorusGeometry(0.026, 0.011, 8, 16), tongue: new THREE.SphereGeometry(0.026, 10, 8),
  brow: new THREE.TorusGeometry(0.048, 0.011, 6, 12, Math.PI * 0.75), lash: new THREE.CylinderGeometry(0.006, 0.004, 0.04, 4),
  rim: new THREE.TorusGeometry(0.092, 0.016, 10, 26), lens: new THREE.CircleGeometry(0.088, 24), glint: new THREE.CircleGeometry(0.022, 12), strap: new THREE.TorusGeometry(HEAD_R + 0.016, 0.017, 6, 36, Math.PI),
  bridge: new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), tuft: new THREE.SphereGeometry(0.055, 12, 10), board: new THREE.BoxGeometry(0.5, 0.05, 0.7)
};
geo.arm.translate(0, -0.02, 0); geo.arm.rotateX(Math.PI / 2); geo.arm.computeVertexNormals();     // arm points along +z from its pivot
geo.leg.translate(0, -0.3, 0); geo.leg.rotateX(Math.PI / 2); geo.leg.computeVertexNormals();     // leg points along -z
geo.foot.rotateZ(Math.PI / 2); geo.foot.rotateY(Math.PI / 2);      // foot points along the face direction (-y)
geo.brow.rotateX(-Math.PI / 2); geo.brow.rotateY(Math.PI); 
const HAIR = [0x5a3a22, 0x2a1c14, 0x8a5a2a, 0xc8602a, 0xe8c070, 0x1a1a22];
// a point on the face: u = right/left, v = up (towards the crown); the face looks along -y when swimming
function onHead(u, v, out = 0) { const y = -Math.sqrt(Math.max(0, HEAD_R * HEAD_R - u * u - v * v)); const n = new THREE.Vector3(u, y, v).normalize(); return { p: n.clone().multiplyScalar(HEAD_R + out), n }; }
// swimsuit texture on the body: suit pattern below, skin + two straps + scoop neck on top, a soft shine stripe
function suitTex(su, skin) {
  const h = n => "#" + n.toString(16).padStart(6, "0");
  const base = patternTex(su.c1, su.c2, su.pat).image;
  return canvasTex(256, 256, (g, w, hh) => {
    for (let x = 0; x < w; x += 64) for (let y = 0; y < hh; y += 64) g.drawImage(base, x, y, 64, 64);
    const sheen = g.createLinearGradient(0, 0, w, 0); sheen.addColorStop(0, "rgba(255,255,255,0)"); sheen.addColorStop(0.08, "rgba(255,255,255,.22)"); sheen.addColorStop(0.16, "rgba(255,255,255,0)"); sheen.addColorStop(0.92, "rgba(255,255,255,0)"); sheen.addColorStop(0.96, "rgba(255,255,255,.16)"); sheen.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = sheen; g.fillRect(0, 0, w, hh);
    g.fillStyle = h(skin); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, 112);
    for (let x = w; x >= 0; x -= 4) { const u = x / w, front = Math.cos(u * TAU); g.lineTo(x, 112 + Math.max(0, front) * 34 + Math.max(0, -front) * 14); }
    g.closePath(); g.fill();
    g.fillStyle = h(su.c1); for (const cu of [0.25, 0.75]) g.fillRect(cu * w - 10, 0, 20, 124);
    g.fillStyle = "rgba(255,255,255,.25)"; for (const cu of [0.25, 0.75]) g.fillRect(cu * w - 3, 0, 4, 120);
  });
}
const LASHES = new Set(["pippa", "zara", "nori", "ivy", "sunny", "mia", "ava", "maya", "luna", "amara"]);
function makeCodeSwimmer(look) {
  const sw = { g: new THREE.Group(), body: new THREE.Group(), head: new THREE.Group(), eyes: [], seed: Math.random() * 10 }; sw.g.add(sw.body);
  sw.skinMat = toon(0xf6d2b0); sw.suitMat = toon(0xffffff); sw.capMat = toon(0xffffff); sw.hairMat = toon(0x5a3a22); sw.capRimMat = toon(0xffffff);
  sw.rimMat = toon(0x2a6ad8); sw.lensMat = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.05, metalness: 0.35 });
  const add = (parent, g, m, x, y, z, sx = 1, sy = 1, sz = 1, outline = 0) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); parent.add(me);
    if (outline) { const o = new THREE.Mesh(g, OUTLINE); o.position.copy(me.position); o.scale.set(sx * outline, sy * outline, sz * outline); parent.add(o); } return me; };
  add(sw.body, geo.torso, sw.suitMat, 0, 0, 0, 1, 1, 1, 1.06);
  const nk = add(sw.body, geo.neck, sw.skinMat, 0, 0, 0.33); nk.rotation.x = Math.PI / 2;
  sw.head.position.set(0, 0, HEAD_Z); sw.body.add(sw.head);
  const H = sw.head;
  add(H, geo.head, sw.skinMat, 0, 0, 0, 1, 1, 1, 1.05);
  const pole = new THREE.Vector3(0, 0.51, 0.86).normalize();
  const cap = add(H, geo.cap, sw.capMat, 0, 0, 0); cap.rotation.x = 1.035;
  const rim = add(H, geo.capRim, sw.capRimMat, 0, 0, 0); rim.position.copy(pole).multiplyScalar((HEAD_R + 0.02) * Math.cos(Math.PI * 0.56)); rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pole);
  const lg = new THREE.Vector3(0.9, 0.25, 0.42).normalize(); sw.logo = add(H, geo.logo, sw.capRimMat, lg.x * (HEAD_R + 0.024), lg.y * (HEAD_R + 0.024), lg.z * (HEAD_R + 0.024)); sw.logo.lookAt(lg.clone().multiplyScalar(2));
  for (const s of [-1, 1]) add(H, geo.ear, sw.skinMat, s * HEAD_R * 0.97, 0.02, -0.03, 0.45, 1, 1.15);
  const ax = new THREE.Vector3(1, 0, 0), bx = new THREE.Vector3().crossVectors(pole, ax);
  const rimPt = (phi, alpha) => pole.clone().multiplyScalar(Math.cos(alpha)).add(ax.clone().multiplyScalar(Math.cos(phi) * Math.sin(alpha))).add(bx.clone().multiplyScalar(Math.sin(phi) * Math.sin(alpha)));
  const tufts = [[-1.57, 1.69, 1.1], [-1.3, 1.70, 1], [-1.84, 1.70, 1], [-1.05, 1.73, 0.85], [-2.09, 1.73, 0.85]];
  for (let k = 0; k < 7; k++) { const ph = -0.45 + k * (4.05 / 6); tufts.push([ph, 1.8, 0.95]); }
  for (const [phi, al, sc] of tufts) { const d = rimPt(phi, al); add(H, geo.tuft, sw.hairMat, d.x * HEAD_R * 0.98, d.y * HEAD_R * 0.98, d.z * HEAD_R * 0.98, sc, sc, sc); }
  const black = new THREE.MeshBasicMaterial({ color: 0x2a1a14 });
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); const e = onHead(s * 0.105, -0.03, -0.035); eg.up.set(0, 0, 1); eg.position.copy(e.p); eg.lookAt(e.p.clone().add(e.n)); H.add(eg); sw.eyes.push(eg);
    add(eg, geo.eye, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0, 1, 1.18, 0.5);
    sw.irisMats = sw.irisMats || []; const im = new THREE.MeshBasicMaterial({ color: 0x6a4022 }); sw.irisMats.push(im); add(eg, geo.iris, im, 0, -0.006, 0.026, 1, 1.12, 0.45);
    add(eg, geo.pupil, black, 0, -0.006, 0.042, 1, 1.12, 0.4);
    add(eg, geo.shine, new THREE.MeshBasicMaterial({ color: 0xffffff }), s * -0.018, 0.02, 0.06);
    sw.lashes = sw.lashes || []; for (let k = 0; k < 3; k++) { const l = add(eg, geo.lash, black, s * (0.035 + k * 0.016), 0.075 - k * 0.012, 0.03); l.rotation.z = -s * (0.5 + k * 0.35); sw.lashes.push(l); }
    if (!sw.gog) { sw.gog = new THREE.Group(); H.add(sw.gog); }
    const r = onHead(s * 0.105, -0.03, 0.006); const rm = new THREE.Mesh(geo.rim, sw.rimMat); rm.position.copy(r.p); rm.lookAt(r.p.clone().add(r.n)); sw.gog.add(rm);
    const ln = new THREE.Mesh(geo.lens, sw.lensMat); ln.position.copy(r.p).addScaledVector(r.n, 0.004); ln.lookAt(r.p.clone().add(r.n)); ln.renderOrder = 4; sw.gog.add(ln);
    const gl = new THREE.Mesh(geo.glint, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })); gl.position.copy(ln.position).addScaledVector(r.n, 0.004); gl.quaternion.copy(ln.quaternion); gl.translateX(-s * 0.035); gl.translateY(0.035); gl.scale.set(1.3, 0.7, 1); gl.renderOrder = 5; sw.gog.add(gl);
    const bw = onHead(s * 0.105, 0.088, 0.004); const brow = add(H, geo.brow, sw.hairMat, bw.p.x, bw.p.y, bw.p.z); brow.rotation.y = s * 0.12; (sw.brows = sw.brows || []).push(brow);
    const ck = onHead(s * 0.18, -0.115, -0.02); add(H, geo.cheek, toon(0xff98a8), ck.p.x, ck.p.y, ck.p.z, 1, 0.4, 0.7);
  }
  add(sw.gog, geo.strap, sw.rimMat, 0, 0, -0.03);
  const br = onHead(0, -0.025, 0.006); const bridge = add(sw.gog, geo.bridge, sw.rimMat, br.p.x, br.p.y, br.p.z); bridge.rotation.z = Math.PI / 2;
  sw.gogUp = (up) => { sw.gog.rotation.x = up ? -0.78 : 0; sw.gog.scale.setScalar(up ? 1.09 : 1); };
  const no = onHead(0, -0.085, -0.01); add(H, geo.nose, sw.skinMat, no.p.x, no.p.y, no.p.z);
  const mo = onHead(0, -0.135, 0.003); const mg = new THREE.Group(); mg.up.set(0, 0, 1); mg.position.copy(mo.p); mg.lookAt(mo.p.clone().add(mo.n)); H.add(mg); sw.mouth = mg;
  sw.smile = add(mg, geo.smile, new THREE.MeshBasicMaterial({ color: 0x6a1a2a, side: THREE.DoubleSide }), 0, 0, 0);
  sw.teeth = add(mg, geo.teeth, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -0.012, 0.001);
  sw.tongue = add(mg, geo.tongue, new THREE.MeshBasicMaterial({ color: 0xff7a8a }), 0, -0.05, 0.001, 1.4, 0.7, 0.2);
  sw.oface = add(mg, geo.oface, black, 0, -0.01, 0.002); sw.oface.visible = false; sw.mouthO = sw.smile;
  sw.arms = []; sw.legs = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.235, 0.01, 0.2); a.rotation.order = "YXZ"; sw.body.add(a); sw.arms.push(a);
    add(a, geo.arm, sw.skinMat, 0, 0, 0); add(a, geo.hand, sw.skinMat, 0, 0, 0.34, 1, 0.78, 1.1); add(a, geo.thumb, sw.skinMat, -s * 0.065, -0.035, 0.31, 1, 1, 1.2);
    const l = new THREE.Group(); l.position.set(s * 0.1, 0, -0.25); l.rotation.order = "YXZ"; sw.body.add(l); sw.legs.push(l);
    add(l, geo.leg, sw.skinMat, 0, 0, 0); add(l, geo.foot, sw.skinMat, 0, -0.055, -0.33, 1.05, 0.95, 0.8);
  }
  sw.board = new THREE.Mesh(geo.board, toon(0xffd23a)); sw.board.position.set(0, 0.02, 1.15); sw.board.visible = false; sw.body.add(sw.board);
  sw.setLook = (lk) => {
    const skin = lk.skin != null ? lk.skin : 0xf6d2b0; sw.skinMat.color.setHex(skin);
    sw.hairMat.color.setHex(lk.hair != null ? lk.hair : HAIR[0]);
    const su = lk.suit || { c1: 0x24346e, c2: 0x3a5ab0, pat: "solid" }; sw.suitMat.map = suitTex(su, skin); sw.suitMat.needsUpdate = true;
    sw.suitMat.emissive.setHex(su.glow ? 0xffffff : 0x000000); sw.suitMat.emissiveMap = su.glow ? sw.suitMat.map : null; sw.suitMat.emissiveIntensity = su.glow ? 0.6 : 1;
    const cp = lk.cap || { c1: 0xffffff, c2: 0xdddddd, pat: "solid" }; sw.capMat.map = patternTex(cp.c1, cp.c2, cp.pat); sw.capMat.needsUpdate = true;
    const dk = new THREE.Color(cp.c1).multiplyScalar(0.8); sw.capRimMat.color.copy(cp.c2 !== cp.c1 ? new THREE.Color(cp.c2) : dk);
    const gg = lk.gog || { c1: 0xbfe8ff, c2: 0x2a6ad8 }; sw.lensMat.color.setHex(gg.c1); sw.rimMat.color.setHex(gg.c2 != null ? gg.c2 : 0x2a6ad8);
    for (const l of sw.lashes) l.visible = !!lk.lashes;
  };
  sw.mood = (m) => { sw.smile.visible = m !== "o"; sw.teeth.visible = m === "smile" || m === "open"; sw.tongue.visible = m === "open"; sw.oface.visible = m === "o";
    sw.mouth.rotation.z = m === "sad" ? Math.PI : 0; sw.mouth.scale.set(m === "sad" ? 0.55 : 1, m === "open" ? 1.5 : m === "sad" ? 0.45 : 0.85, 1);
    for (const [i, b] of (sw.brows || []).entries()) { b.rotation.z = m === "sad" ? (i ? -0.35 : 0.35) : m === "open" ? (i ? 0.15 : -0.15) : 0; } };
  sw.setLook(look); sw.phase = 0; sw.kick = 0; return sw;
}
// pose a swimmer. mode: swim | stand | ready | dive | flip | tread | board | wave | celebrate | sad | tuck | straight
function poseSwimmer(sw, stroke, mode, t, dt, extra = 0) {
  if (sw.isAnimal) return poseAnimal(sw, stroke, mode, t, dt, extra);
  if (sw.isRig) return poseRig(sw, stroke, mode, t, dt, extra);
  const b = sw.body, [aL, aR] = sw.arms, [lL, lR] = sw.legs, ph = sw.phase;
  b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); b.scale.set(1, 1, 1); sw.board.visible = false; sw.head.rotation.set(0, 0, 0); if (!sw.gogUp) return;
  for (const a of sw.arms) a.rotation.set(0, 0, 0); for (const l of sw.legs) l.rotation.set(0, 0, 0);
  // blink now and then
  const bl = ((t * 0.9 + sw.seed) % 3.3) < 0.12 ? 0.12 : 1; for (const e of sw.eyes) e.scale.y = bl;
  sw.gogUp(mode === "stand" || mode === "wave" || mode === "celebrate" || mode === "sad" || mode === "tread" || mode === "ready" && t < 0);
  sw.mood(mode === "celebrate" ? "open" : mode === "sad" ? "sad" : mode === "dive" || mode === "flip" || mode === "tuck" ? "o" : "smile");
  if (mode === "walk" || mode === "run") mode = "stand";
  if (mode === "stand" || mode === "ready" || mode === "wave" || mode === "celebrate" || mode === "sad") {
    b.rotation.x = -Math.PI / 2 + (mode === "ready" ? 0.85 : mode === "sad" ? 0.18 : 0); b.position.y = mode === "ready" ? 0.56 : 0.72;
    aL.rotation.x = aR.rotation.x = mode === "ready" ? Math.PI * 0.6 : Math.PI * 0.97; aL.rotation.y = 0.16; aR.rotation.y = -0.16;
    if (mode === "ready") { lL.rotation.x = lR.rotation.x = -0.85; b.position.z = -0.12; sw.head.rotation.x = -0.5; }
    if (mode === "stand") { b.position.y += Math.sin(t * 2.2 + sw.seed) * 0.012; b.rotation.y = Math.sin(t * 0.8 + sw.seed) * 0.08; sw.head.rotation.y = Math.sin(t * 0.6 + sw.seed) * 0.12; sw.head.rotation.x = Math.sin(t * 1.1) * 0.06; aL.rotation.x += Math.sin(t * 1.4) * 0.05; aR.rotation.x -= Math.sin(t * 1.4) * 0.05; }
    if (mode === "wave") { aR.rotation.x = 0.15; aR.rotation.y = 0.6 + Math.sin(t * 9) * 0.35; sw.head.rotation.y = 0.15; }
    if (mode === "celebrate") { const j = Math.abs(Math.sin(t * 5.5)), pump = Math.sin(t * 11); b.position.y += j * 0.28; aR.rotation.x = 0.05 + pump * 0.25; aR.rotation.y = 0.35; aL.rotation.x = Math.PI * 0.62; aL.rotation.y = -0.9; aL.rotation.z = 0.6; lL.rotation.x = -j * 0.6; lR.rotation.x = -j * 0.3; sw.head.rotation.x = 0.25; sw.head.rotation.y = Math.sin(t * 3) * 0.15; b.rotation.z = Math.sin(t * 5.5) * 0.08; }
    if (mode === "sad") { b.rotation.x = -Math.PI / 2 + 0.32; b.position.y -= 0.05; sw.head.rotation.x = -0.45; aL.rotation.x = aR.rotation.x = Math.PI * 0.82; aL.rotation.y = 0.02; aR.rotation.y = -0.02; b.rotation.y = Math.sin(t * 0.9) * 0.05; }
    return;
  }
  if (mode === "tuck") { b.rotation.x = -Math.PI / 2; b.position.y = 0.5; lL.rotation.x = lR.rotation.x = -2.2; aL.rotation.x = aR.rotation.x = Math.PI * 0.72; aL.rotation.y = 0.5; aR.rotation.y = -0.5; sw.head.rotation.x = -0.4; return; }
  if (mode === "straight") { b.rotation.x = -Math.PI / 2; b.position.y = 0.84; aL.rotation.x = aR.rotation.x = 0.05; return; }
  if (mode === "dive") { b.rotation.x = -0.7 + extra * 0.9; aL.rotation.x = aR.rotation.x = 0; aL.rotation.y = 0.14; aR.rotation.y = -0.14; lL.rotation.x = lR.rotation.x = 0; sw.head.rotation.x = 0.2; return; }
  if (mode === "flip") { b.rotation.x = extra * TAU; aL.rotation.x = aR.rotation.x = Math.PI; lL.rotation.x = lR.rotation.x = -1.2 * Math.sin(extra * Math.PI); return; }
  if (mode === "tread") { b.rotation.x = -1.1; b.position.y = 0.1 + Math.sin(t * 3) * 0.04; aL.rotation.x = aR.rotation.x = Math.PI * 0.5; aL.rotation.y = Math.sin(t * 4) * 0.6; aR.rotation.y = -Math.sin(t * 4) * 0.6; lL.rotation.x = Math.sin(t * 5) * 0.4; lR.rotation.x = -Math.sin(t * 5) * 0.4; return; }
  if (mode === "board") { sw.board.visible = true; aL.rotation.x = aR.rotation.x = 0.12; aL.rotation.y = 0.12; aR.rotation.y = -0.12; const k = Math.sin(sw.kick); lL.rotation.x = k * 0.5; lR.rotation.x = -k * 0.5; b.position.y = -0.02; return; }
  b.position.y = -0.06;
  if (stroke === "free") {
    b.rotation.z = Math.sin(ph) * 0.4; aL.rotation.x = ph; aR.rotation.x = ph + Math.PI; sw.head.rotation.y = Math.max(0, Math.sin(ph / 3)) > 0.85 ? -0.9 : 0;
    const k = Math.sin(t * 13); lL.rotation.x = k * 0.32; lR.rotation.x = -k * 0.32;
  } else if (stroke === "back") {
    b.rotation.z = Math.PI + Math.sin(ph) * 0.35; aL.rotation.x = -ph; aR.rotation.x = -ph - Math.PI;
    const k = Math.sin(t * 12); lL.rotation.x = k * 0.3; lR.rotation.x = -k * 0.3; b.position.y = -0.02;
  } else if (stroke === "breast") {
    const c = ((sw.armPh ? sw.armPh.L : ph) / TAU) % 1, pull = c < 0.45 ? Math.sin(c / 0.45 * Math.PI) : 0, kick = c >= 0.45 ? Math.sin((c - 0.45) / 0.55 * Math.PI) : 0;
    aL.rotation.y = -pull * 1.1; aR.rotation.y = pull * 1.1; aL.rotation.x = aR.rotation.x = pull * 0.7;
    lL.rotation.y = kick * 0.8; lR.rotation.y = -kick * 0.8; lL.rotation.x = lR.rotation.x = -kick * 0.5;
    b.position.y = -0.08 + pull * 0.16; b.rotation.x = -pull * 0.25;
  } else if (stroke === "fly") {
    aL.rotation.x = aR.rotation.x = ph; aL.rotation.y = -0.25; aR.rotation.y = 0.25;
    b.rotation.x = Math.sin(ph + 0.6) * 0.22; b.position.y = -0.08 + Math.sin(ph) * 0.1;
    const k = Math.sin(ph * 2); lL.rotation.x = lR.rotation.x = k * 0.45;
  }
}

// ---------- splashes, ripples, bubbles ----------
const FX_N = 600;
const fx = { pos: new Float32Array(FX_N * 3), vel: new Float32Array(FX_N * 3), life: new Float32Array(FX_N), i: 0 };
const fxGeo = new THREE.BufferGeometry(); fxGeo.setAttribute("position", new THREE.BufferAttribute(fx.pos, 3));
const dotTex = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 2, 16, 16, 15); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const fxMat = new THREE.PointsMaterial({ size: 0.22, map: dotTex, transparent: true, depthWrite: false, color: 0xffffff });
const fxPts = new THREE.Points(fxGeo, fxMat); fxPts.frustumCulled = false; fxPts.renderOrder = 3; scene.add(fxPts);
for (let i = 0; i < FX_N; i++) fx.pos[i * 3 + 1] = -999;
function splash(x, y, z, n, spd = 2.2, up = 3, bubble = false) {
  for (let k = 0; k < n; k++) {
    const i = fx.i = (fx.i + 1) % FX_N; fx.pos[i * 3] = x + (Math.random() - 0.5) * 0.4; fx.pos[i * 3 + 1] = y; fx.pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
    const a = Math.random() * TAU, s = Math.random() * spd;
    fx.vel[i * 3] = Math.cos(a) * s; fx.vel[i * 3 + 1] = bubble ? 0.6 + Math.random() : up * (0.4 + Math.random()); fx.vel[i * 3 + 2] = Math.sin(a) * s;
    fx.life[i] = bubble ? -(0.8 + Math.random()) : 0.5 + Math.random() * 0.5;
  }
}
const ripples = []; const ripGeo = new THREE.RingGeometry(0.85, 1, 28); ripGeo.rotateX(-Math.PI / 2);
for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(ripGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 3; scene.add(m); ripples.push({ m, t: 9 }); }
let ripI = 0;
function ripple(x, y, z, size = 1) { const r = ripples[ripI = (ripI + 1) % ripples.length]; r.t = 0; r.size = size; r.m.position.set(x, y + 0.03, z); r.m.visible = true; }
function updateFx(dt) {
  for (let i = 0; i < FX_N; i++) {
    if (fx.life[i] > 0) { fx.life[i] -= dt; fx.vel[i * 3 + 1] -= 9 * dt; }
    else if (fx.life[i] < 0) { fx.life[i] += dt; if (fx.life[i] >= 0) fx.life[i] = 0.0001; }
    else continue;
    fx.pos[i * 3] += fx.vel[i * 3] * dt; fx.pos[i * 3 + 1] += fx.vel[i * 3 + 1] * dt; fx.pos[i * 3 + 2] += fx.vel[i * 3 + 2] * dt;
    if (Math.abs(fx.life[i]) < 0.001 || (fx.life[i] > 0 && fx.pos[i * 3 + 1] < -0.3)) { fx.life[i] = 0; fx.pos[i * 3 + 1] = -999; }
  }
  fxGeo.attributes.position.needsUpdate = true;
  for (const r of ripples) { if (!r.m.visible) continue; r.t += dt; const k = r.t / 1.2; if (k >= 1) { r.m.visible = false; continue; } const s = r.size * (0.4 + k * 2.2); r.m.scale.set(s, 1, s); r.m.material.opacity = 0.55 * (1 - k); }
  causticTex.offset.x += dt * 0.03; causticTex.offset.y += dt * 0.017;
}

// ---------- look switching ----------
let venueMood = 0;   // 0 day, 1 sunset, 2 night
function applyTheme() {
  const L = LOOK[THEME], cz = THEME === "cozy";
  M.water.color.setHex(L.water); M.water.opacity = L.waterOp; M.water.emissive.setHex(cz ? 0x000000 : 0x1a0a5a);
  M.floor.color.setHex(L.floor); M.floor.map = themedTex.floor[THEME]; M.floor.emissive.setHex(cz ? 0 : 0x0a0a2a); M.floor.needsUpdate = true;
  M.deck.color.setHex(L.deck); M.deck.map = themedTex.deck[THEME]; M.deck.needsUpdate = true;
  M.wall.color.setHex(L.wall); M.rim.color.setHex(L.rim); M.rim.emissive.setHex(cz ? 0 : 0x0a6a8a);
  M.laneLine.color.setHex(L.laneLine); M.laneLine.emissive.setHex(cz ? 0 : 0x22a4cf); M.stand.color.setHex(L.stand);
  M.sea.color.setHex(cz ? 0xffffff : 0xb8a8ff); M.sea.map = themedTex.sea[THEME]; M.sea.emissive.setHex(cz ? 0x000000 : 0x1a0a4a); M.sea.needsUpdate = true;
  M.sand.color.setHex(cz ? 0xffffff : 0x8a7aff); M.sand.map = themedTex.sand[THEME]; M.sand.needsUpdate = true;
  M.caustic.color.setHex(cz ? 0xffffff : 0x22e4ff);
  fxMat.color.setHex(cz ? 0xffffff : 0x9ff4ff);
  for (const b of banners) b.material = bannerMat[THEME];
  cozyDeco.visible = cz; spaceDeco.visible = !cz;
  for (let k = 0; k < ropes.count; k++) ropes.setColorAt(k, new THREE.Color(L.rope[ropes.userData[k]])); ropes.instanceColor.needsUpdate = true;
  applyMood();
}
function applyMood() {
  const L = LOOK[THEME], cz = THEME === "cozy", night = venueMood === 2 && !ocean.visible, dusk = venueMood === 1 && !ocean.visible;
  let sky = L.sky; if (cz && dusk) sky = 0xffb48a; if (cz && night) sky = 0x1a2350;
  scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(cz ? (night ? 0x1a2350 : dusk ? 0xffc8a0 : L.fog) : L.fog, ocean.visible ? 40 : 60, ocean.visible ? 190 : 260);
  hemi.intensity = L.hemiI * (night ? 0.55 : 1); sun.intensity = L.sunI * (night ? 0.3 : dusk ? 0.8 : 1);
  sun.color.setHex(dusk ? 0xffc890 : 0xffffff); fill.intensity = cz ? (night ? 60 : 0) : 90; fill.color.setHex(cz ? 0xfff0c8 : 0x22e4ff);
  lightPoles.visible = cz && (night || dusk);
}
themeReady = true; applyTheme();

// ---------- animal racers: a Gemini picture on a billboard that swims, bobs and flips to face its direction ----------
const ANIMAL_EMOJI = { otter: "🦦", turtle: "🐢", penguin: "🐧", shark: "🦈", dolphin: "🐬", kraken: "🐙", duck: "🐥", octo: "🐙", star: "⭐" };
function emojiTex(e) { return canvasTex(128, 128, (g) => { g.font = "96px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 70); }); }
function makeAnimal(kind) {
  const m = new THREE.SpriteMaterial({ map: emojiTex(ANIMAL_EMOJI[kind] || "🐟"), transparent: true, depthWrite: false });
  new THREE.TextureLoader().load("art/a_" + kind + ".webp", t => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; }, undefined, () => {});
  const sp = new THREE.Sprite(m); sp.scale.set(1.6, 1.6, 1); sp.renderOrder = 3;
  const g = new THREE.Group(); g.add(sp);
  return { g, sprite: sp, isAnimal: true, phase: 0, kick: 0, board: { visible: false }, trick: 0 };
}
const _camRight = new THREE.Vector3();
function poseAnimal(a, stroke, mode, t, dt, extra) {
  const sp = a.sprite; _camRight.setFromMatrixColumn(camera.matrixWorld, 0);
  const h = a.g.rotation.y, face = Math.sin(h) * _camRight.x + Math.cos(h) * _camRight.z;
  const back = stroke === "back" && mode === "swim";
  const S = a.size || 1.6; sp.scale.set((face >= 0 ? 1 : -1) * S, S, 1); sp.material.rotation = 0; if (a.noFlip) sp.scale.x = S;
  if (mode === "stand" || mode === "walk" || mode === "run" || mode === "ready" || mode === "wave" || mode === "celebrate" || mode === "sad") { sp.position.y = 0.85 + (mode === "celebrate" ? Math.abs(Math.sin(t * 6)) * 0.3 : 0); return; }
  if (mode === "dive") { sp.position.y = 0.3; sp.material.rotation = -0.6 * (face >= 0 ? 1 : -1); return; }
  if (mode === "flip") { sp.position.y = 0.1; sp.material.rotation = extra * TAU; return; }
  if (a.trick > 0) { const k = 1 - a.trick / 1.1; sp.position.y = 0.2 + Math.sin(k * Math.PI) * 2.2; sp.material.rotation = k * TAU * (face >= 0 ? -1 : 1); return; }
  sp.position.y = 0.12 + Math.sin(t * 7 + a.phase) * 0.06; sp.material.rotation = Math.sin(t * 7) * 0.08;
}

// ---------- diving board + tower ----------
const diveRig = new THREE.Group(); diveRig.visible = false; pool.add(diveRig);
const diveParts = {};
{
  const board = new THREE.MeshStandardMaterial({ color: 0x3a8ae0, roughness: 0.5 }), con = new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.8 });
  const sb = new THREE.Group(); diveRig.add(sb); diveParts.d3 = sb;
  box(0.7, 0.08, 4.4, board, 0, 3.2, -1.2, sb); box(0.9, 3.2, 0.9, con, 0, 1.6, -3.2, sb); box(0.25, 3.0, 0.25, M.dark, 0, 1.6, -1.2, sb);
  const pf = new THREE.Group(); diveRig.add(pf); diveParts.d10 = pf;
  box(2.2, 10.2, 2.6, con, 0, 5.1, -3.4, pf); box(2.2, 0.3, 3.6, con, 0, 10, -1.4, pf); box(1.6, 0.3, 3, con, 0, 5, -1.6, pf);
  const mid = new THREE.Group(); diveRig.add(mid); diveParts.dsplash = mid;
  box(1.8, 5.1, 2.4, con, 0, 2.55, -3.2, mid); box(1.6, 0.25, 3.4, con, 0, 5, -1.4, mid);
}
// ---------- confetti ----------
const CF_N = 220, cf = { pos: new Float32Array(CF_N * 3), col: new Float32Array(CF_N * 3), vel: new Float32Array(CF_N * 3), life: new Float32Array(CF_N), i: 0 };
const cfGeo = new THREE.BufferGeometry(); cfGeo.setAttribute("position", new THREE.BufferAttribute(cf.pos, 3)); cfGeo.setAttribute("color", new THREE.BufferAttribute(cf.col, 3));
const cfPts = new THREE.Points(cfGeo, new THREE.PointsMaterial({ size: 0.14, vertexColors: true })); cfPts.frustumCulled = false; scene.add(cfPts);
for (let i = 0; i < CF_N; i++) cf.pos[i * 3 + 1] = -999;
const CF_COLS = [0xff5a5a, 0xffd23a, 0x3ab0ff, 0x5ad06a, 0xff6ad8, 0xffffff].map(c => new THREE.Color(c));
function confetti(x, y, z, n = 120) {
  for (let k = 0; k < n; k++) { const i = cf.i = (cf.i + 1) % CF_N, c = CF_COLS[k % CF_COLS.length];
    cf.pos.set([x + rnd0(1), y, z + rnd0(1)], i * 3); cf.vel.set([rnd0(3), 3 + Math.random() * 4, rnd0(3)], i * 3); cf.col.set([c.r, c.g, c.b], i * 3); cf.life[i] = 2.5 + Math.random(); }
  cfGeo.attributes.color.needsUpdate = true;
}
const rnd0 = s => (Math.random() * 2 - 1) * s;
function updateConfetti(dt) {
  for (let i = 0; i < CF_N; i++) { if (cf.life[i] <= 0) continue; cf.life[i] -= dt; cf.vel[i * 3 + 1] -= 4 * dt; cf.vel[i * 3] *= 0.98; cf.vel[i * 3 + 2] *= 0.98;
    for (let k = 0; k < 3; k++) cf.pos[i * 3 + k] += cf.vel[i * 3 + k] * dt + (k !== 1 ? Math.sin(cf.life[i] * 9 + i) * 0.01 : 0);
    if (cf.life[i] <= 0) cf.pos[i * 3 + 1] = -999; }
  cfGeo.attributes.position.needsUpdate = true;
}
const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.28, depthWrite: false }));
shieldMesh.visible = false; shieldMesh.renderOrder = 4; scene.add(shieldMesh);

// ---------- rigged swimmers: KayKit "Rogue" (Kay Lousberg, CC0) re-dressed as a swimmer; code-built swimmer is the fallback ----------
let RIG = null;
const HEADS = {}, HEAD_FIT = { rogue: { c: new THREE.Vector3(0.01, 1.68, 0.01), r: 0.55 } };
if (THREE.GLTFLoader && !/norig/.test(location.search)) {
  new THREE.GLTFLoader().load("models/swimmer.glb", g => { RIG = g; if (typeof onRigReady === "function") onRigReady(); }, undefined, e => console.warn("swimmer model", e));
  for (const k of ["knight", "mage"]) new THREE.GLTFLoader().load("models/head_" + k + ".glb", g => { g.scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g.scene, true); HEAD_FIT[k] = { c: bb.getCenter(new THREE.Vector3()), r: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 }; g.scene.traverse(o => { if (o.isSkinnedMesh) HEADS[k] = o; }); }, undefined, () => {});
}
// smooth body parts that replace the pack's tunic, sleeves and boots (sizes in model units; each bone points along +y)
const RP = (() => {
  const torso = new THREE.LatheGeometry(TORSO_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 28); torso.scale(2.2, 1.34, 1.8); torso.computeVertexNormals();
  const cap = (r, len, off) => { const g = new THREE.CapsuleGeometry(r, len, 6, 12); g.translate(0, off, 0); return g; };
  return { torso, upArm: cap(0.088, 0.17, 0.12), loArm: cap(0.082, 0.2, 0.13), hand: new THREE.SphereGeometry(0.105, 14, 10), thumb: new THREE.SphereGeometry(0.045, 10, 8),
    upLeg: cap(0.115, 0.12, 0.11), loLeg: cap(0.105, 0.06, 0.07), foot: cap(0.088, 0.12, 0.07) };
})();
function makeSwimmer(look) { return RIG && !window.__noRig ? makeRigSwimmer(look) : makeCodeSwimmer(look); }
function cloneSkinned(src) {
  const clone = src.clone(true), cb = {}; clone.traverse(o => { if (o.isBone) cb[o.name] = o; });
  const sm = [], cm = []; src.traverse(o => { if (o.isSkinnedMesh) sm.push(o); }); clone.traverse(o => { if (o.isSkinnedMesh) cm.push(o); });
  cm.forEach((m, i) => { const s = sm[i]; m.bind(new THREE.Skeleton(s.skeleton.bones.map(b => cb[b.name]), s.skeleton.boneInverses), s.bindMatrix); m.frustumCulled = false; });
  return clone;
}
const RIG_S = 0.7, RIG_CHEST = 0.95;   // model scale; height of the chest (model units) used as the body pivot
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
function makeRigSwimmer(look) {
  const sw = { g: new THREE.Group(), body: new THREE.Group(), isRig: true, eyes: [], seed: Math.random() * 10, phase: 0, kick: 0 };
  sw.g.add(sw.body); const inner = new THREE.Group(); inner.position.y = -RIG_CHEST * RIG_S; sw.body.add(inner);
  const model = cloneSkinned(RIG.scene); model.scale.setScalar(RIG_S); inner.add(model); sw.model = model;
  const bones = {}; model.traverse(o => { if (o.isBone) { bones[o.name] = o; o.userData.rest = o.quaternion.clone(); } }); sw.bones = bones;
  sw.head = bones.head; sw.arms = [bones.upperarml, bones.upperarmr]; sw.legs = [bones.upperlegl, bones.upperlegr];
  sw.skinMat = toon(0xf4c6a0); sw.suitMat = toon(0x24346e); sw.capMat = toon(0xffffff); sw.rimMat = toon(0x2a6ad8);
  sw.lensMat = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.35, depthWrite: false });
  let headMesh = null;
  model.traverse(o => { if (!o.isMesh) return; if (/Head/.test(o.name)) headMesh = o; else o.visible = false; });
  const want = look.head || "rogue", alt = HEADS[want];
  if (alt && want !== "rogue" && headMesh) {   // swap in another KayKit head, bound to this swimmer's bones (same skeleton names)
    const m = new THREE.SkinnedMesh(alt.geometry, alt.material); m.bind(new THREE.Skeleton(alt.skeleton.bones.map(b => bones[b.name]), alt.skeleton.boneInverses), alt.bindMatrix);
    m.frustumCulled = false; headMesh.parent.add(m); headMesh.visible = false; headMesh = m;
  }
  if (headMesh) { sw.headMat = toon(0xffffff, { map: headMesh.material.map }); headMesh.material = sw.headMat; }
  const part = (bone, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { if (!bone) return; const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); bone.add(m); return m; };
  part(bones.spine, RP.torso, sw.suitMat, 0, 0.21, 0.01);
  for (const s of ["l", "r"]) {
    part(bones["upperarm" + s], RP.upArm, sw.skinMat); part(bones["lowerarm" + s], RP.loArm, sw.skinMat);
    part(bones["wrist" + s], RP.hand, sw.skinMat, 0, 0.09, 0, 1, 1.1, 0.75); part(bones["wrist" + s], RP.thumb, sw.skinMat, s === "l" ? -0.07 : 0.07, 0.06, 0.06);
    part(bones["upperleg" + s], RP.upLeg, sw.skinMat); part(bones["lowerleg" + s], RP.loLeg, sw.skinMat); part(bones["foot" + s], RP.foot, sw.skinMat, 0, 0, 0, 1, 1, 0.75);
  }
  // swim cap, goggles and strap on the head bone (head bone sits at the neck; the head is about 1 unit wide)
  const H = bones.head, hg = new THREE.Group(); H.add(hg); sw.capG = hg;
  // fit the cap to this head's size (heads differ a little)
  const hk = alt && want !== "rogue" ? want : "rogue", fit = HEAD_FIT[hk] || HEAD_FIT.rogue, hc = fit.c.clone(), hr = fit.r; hc.y -= 1.24;
  const tweak = { rogue: [0, 1], knight: [0.03, 1.09], mage: [-0.03, 1.07] }[hk];
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, TAU, 0, Math.PI * 0.5), sw.capMat); cap.position.set(hc.x, hc.y + hr * 0.12 + tweak[0], hc.z - hr * 0.04); cap.rotation.x = -0.3; cap.scale.set(hr * 1.05 * tweak[1], hr * 1.02 * tweak[1], hr * 1.04 * tweak[1]); hg.add(cap);
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 8, 40), sw.capMat); rimT.position.copy(cap.position); rimT.rotation.x = Math.PI / 2 - 0.3; rimT.scale.set(hr * 1.05 * tweak[1], hr * 1.04 * tweak[1], hr * tweak[1]); hg.add(rimT);
  // a friendly smile with teeth and rosy cheeks on the painted face
  const smile = new THREE.Group(); smile.position.set(hc.x, hc.y - hr * 0.36, hc.z + hr * 0.93); hg.add(smile); sw.smileG = smile;
  smile.add(new THREE.Mesh(new THREE.CircleGeometry(0.1, 20, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x6a1a2a })));
  const tt = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff })); tt.position.set(0, -0.016, 0.002); smile.add(tt);
  for (const s2 of [-1, 1]) { const ck = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: 0xff8a9a, transparent: true, opacity: 0.55 })); ck.position.set(hc.x + s2 * hr * 0.55, hc.y - hr * 0.22, hc.z + hr * 0.8); ck.rotation.y = s2 * 0.5; hg.add(ck); }
  sw.hc = hc; sw.hr = hr;
  sw.gog = new THREE.Group(); hg.add(sw.gog);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 22), sw.rimMat); r.position.set(s * 0.19, 0, 0); sw.gog.add(r);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.125, 22), sw.lensMat); l.position.set(s * 0.19, 0, 0.005); sw.gog.add(l);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); gl.position.set(s * 0.19 - 0.05, 0.05, 0.012); sw.gog.add(gl); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.06, 0.025, 6, 36, Math.PI), sw.rimMat); strap.rotation.x = Math.PI / 2; strap.rotation.z = Math.PI; strap.position.z = -hr * 0.95; sw.gog.add(strap);
  sw.gogUp = up => { if (up) { const R2 = hr * tweak[1]; sw.gog.position.set(hc.x, hc.y + tweak[0] + R2 * 0.8, hc.z + R2 * 0.66); sw.gog.rotation.x = -0.8; } else { sw.gog.position.set(hc.x, hc.y + hr * 0.02, hc.z + hr * 0.93); sw.gog.rotation.x = 0; } };
  sw.board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.7), toon(0xffd23a)); sw.board.position.set(0, 0, 1.2); sw.board.visible = false; sw.body.add(sw.board);
  sw.mixer = new THREE.AnimationMixer(model); sw.acts = {}; sw.cur = null; sw.manual = false;
  sw.play = (name, o = {}) => {
    if (sw.manual) { sw.manual = false; }
    if (sw.cur === name) return; const clip = RIG.animations.find(c => c.name === name); if (!clip) return;
    const a = sw.acts[name] || (sw.acts[name] = sw.mixer.clipAction(clip)); a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; a.play();
    const prev = sw.cur && sw.acts[sw.cur]; if (prev) prev.crossFadeTo(a, 0.25, false); sw.cur = name;
  };
  sw.toManual = () => { if (sw.manual) return; sw.mixer.stopAllAction(); sw.cur = null; sw.manual = true; for (const k in bones) bones[k].quaternion.copy(bones[k].userData.rest); };
  // point a bone (its +y axis) along a direction given in the swimmer's own frame (x right, y up/head, z front)
  sw.aim = (bone, dx, dy, dz) => { if (!bone) return; model.updateMatrixWorld(true); _v.set(dx, dy, dz).normalize();
    model.getWorldQuaternion(_q); _v.applyQuaternion(_q); bone.parent.getWorldQuaternion(_q); _v.applyQuaternion(_q.invert()); bone.quaternion.setFromUnitVectors(_Y, _v); };
  sw.armUp = (side, k) => { const b = side < 0 ? bones.upperarml : bones.upperarmr; sw.toManualArms = true; const sx = side < 0 ? 1 : -1; sw.aim(b, sx * (1 - k) * 0.9 + sx * 0.25 * k, -0.6 * (1 - k) + 1.0 * k, 0.2); };
  sw.setLook = lk => {
    const skin = lk.skin != null ? lk.skin : 0xf4c6a0; sw.skinMat.color.setHex(skin);
    const base = new THREE.Color(0xf4c6a0), sc = new THREE.Color(skin); sw.headMat.color.setRGB(Math.min(1.25, sc.r / base.r), Math.min(1.25, sc.g / base.g), Math.min(1.25, sc.b / base.b));
    const su = lk.suit || { c1: 0x24346e, c2: 0x3a5ab0, pat: "solid" }; sw.suitMat.color.setHex(0xffffff); sw.suitMat.map = suitTex(su, skin); sw.suitMat.needsUpdate = true;
    sw.suitMat.emissive.setHex(su.glow ? 0xffffff : 0x000000); sw.suitMat.emissiveMap = su.glow ? sw.suitMat.map : null; sw.suitMat.emissiveIntensity = su.glow ? 0.6 : 1;
    const cp = lk.cap || { c1: 0xffffff, c2: 0xdddddd, pat: "solid" }; sw.capMat.map = patternTex(cp.c1, cp.c2, cp.pat); sw.capMat.needsUpdate = true;
    const gg = lk.gog || { c1: 0xbfe8ff, c2: 0x2a6ad8 }; sw.lensMat.color.setHex(gg.c1); sw.rimMat.color.setHex(gg.c2 != null ? gg.c2 : 0x2a6ad8);
  };
  sw.mood = m => { sw.smileG.scale.set(m === "sad" ? 0.6 : 1, m === "open" ? 1.6 : m === "sad" ? 0.5 : 1, 1); sw.smileG.rotation.z = m === "sad" ? Math.PI : 0; sw.smileG.visible = m !== "o"; };
  sw.setLook(look); return sw;
}
function poseRig(sw, stroke, mode, t, dt, extra) {
  const b = sw.body, B = sw.bones, ph = sw.phase; b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); sw.board.visible = false;
  const land = { stand: "Idle", wave: "Cheer", celebrate: "Cheer", sad: "Sit_Floor_Idle", sit: "Sit_Floor_Idle", stretch: "Spellcast_Raise", look: "Interact", tread: "Unarmed_Idle", walk: "Walking_A", run: "Running_A" }[mode];
  sw.gogUp(!!land || mode === "ready"); sw.mood(mode === "celebrate" ? "open" : mode === "sad" ? "sad" : "smile");
  if (land) { sw.play(land); b.position.y = RIG_CHEST * RIG_S + (mode === "tread" ? -0.95 : 0);
    // walk/run cycles are sped up or slowed down to match how fast the swimmer really moves, so feet don't slide
    if ((mode === "walk" || mode === "run") && sw.acts[land]) sw.acts[land].timeScale = clamp((sw.moveSpeed || (mode === "run" ? 4 : 2.2)) / ((mode === "run" ? 3.9 : 2.0) * (sw.g.scale.x || 1)), 0.4, 1.8);   // bigger people take longer strides
    sw.mixer.update(dt || 0); return; }
  if (mode === "ready") { sw.play("PickUp", { once: true, speed: 0.001 }); const a = sw.acts.PickUp; if (a) a.time = 0.42; b.position.y = RIG_CHEST * RIG_S; sw.mixer.update(0); return; }
  sw.toManual();
  for (const k in B) B[k].quaternion.copy(B[k].userData.rest);
  const leg = (side, kx, ky, kz) => sw.aim(side < 0 ? B.upperlegl : B.upperlegr, kx, ky, kz), arm = (side, x, y, z) => sw.aim(side < 0 ? B.upperarml : B.upperarmr, x, y, z);
  const L = 1, R = -1;   // model's left arm is at +x
  if (mode === "dive" || mode === "straight") { if (mode === "dive") b.rotation.x = Math.PI / 2 - 0.7 + extra * 0.9; arm(L, -0.12, 1, 0.1); arm(R, 0.12, 1, 0.1); return; }
  if (mode === "flip") { b.rotation.x = Math.PI / 2 + extra * TAU; arm(L, 0.2, -1, 0.3); arm(R, -0.2, -1, 0.3); leg(L, 0.1, -0.2, 1); leg(R, -0.1, -0.2, 1); return; }
  if (mode === "tuck") { arm(L, 0.3, -0.4, 1); arm(R, -0.3, -0.4, 1); leg(L, 0.15, 0.1, 1); leg(R, -0.15, 0.1, 1); if (B.lowerlegl) { sw.aim(B.lowerlegl, 0, -1, -0.2); sw.aim(B.lowerlegr, 0, -1, -0.2); } return; }
  if (mode === "board") { b.rotation.x = Math.PI / 2; sw.board.visible = true; arm(L, 0.15, 1, 0.3); arm(R, -0.15, 1, 0.3); const k = Math.sin(sw.kick); leg(L, 0.05, -1, k * 0.4); leg(R, -0.05, -1, -k * 0.4); return; }
  // swimming: lie in the water (face down, or face up for backstroke) with the head leading
  if (stroke === "back") { b.rotation.set(Math.PI / 2, 0, Math.PI); b.rotation.order = "XZY"; } else { b.rotation.x = Math.PI / 2; b.rotation.order = "XYZ"; }
  b.position.y = 0.05;   // ride a little higher: back, shoulders and recovering arms clear the water
  // a breath: head (and shoulders) turn to the side only when the swimmer actually breathes
  if (sw.breathT > 0) { sw.breathT -= dt || 0.016; const k = Math.sin(Math.min(1, (0.45 - sw.breathT) / 0.45) * Math.PI); b.rotation.y += k * (stroke === "fly" ? 0 : 0.55); if (B.head && B.head.userData.rest) { B.head.quaternion.copy(B.head.userData.rest); B.head.rotateY(k * 0.9); if (stroke === "fly" || stroke === "breast") B.head.rotateX(-k * 0.5); } }
  if (stroke === "free" || stroke === "back") {
    // the player's arms each have their own stroke (sw.armPh, driven by key presses); rivals alternate on their own tempo
    const AP = sw.armPh, s = stroke === "back" ? -1 : 1, aL = s * (AP ? AP.R : ph), aR = s * (AP ? AP.L : ph + Math.PI);   // rig's L slot is the swimmer's right arm (seen from behind)
    const up = a => Math.sin(a) < 0 ? Math.sin(a) * 1.45 : Math.sin(a);   // over-water recovery reaches high
    arm(L, 0.25 + Math.max(0, -Math.sin(aL)) * 0.25, Math.cos(aL), up(aL)); arm(R, -0.25 - Math.max(0, -Math.sin(aR)) * 0.25, Math.cos(aR), up(aR));
    b.rotation.y += AP ? (Math.sin(AP.R) - Math.sin(AP.L)) * 0.42 : Math.sin(ph) * 0.4;   // body roll (adds to a breath turn) const k = Math.sin(t * 13); leg(L, 0.05, -1, k * 0.35); leg(R, -0.05, -1, -k * 0.35);
  } else if (stroke === "breast") {
    const c = ((sw.armPh ? sw.armPh.L : ph) / TAU) % 1, pull = c < 0.45 ? Math.sin(c / 0.45 * Math.PI) : 0, kick = c >= 0.45 ? Math.sin((c - 0.45) / 0.55 * Math.PI) : 0;
    arm(L, 0.15 + pull * 1.1, 1 - pull * 0.8, 0.2 + pull * 0.6); arm(R, -0.15 - pull * 1.1, 1 - pull * 0.8, 0.2 + pull * 0.6);
    leg(L, 0.1 + kick * 1.0, -1, -kick * 0.75); leg(R, -0.1 - kick * 1.0, -1, -kick * 0.75); b.position.y = -0.02 + pull * 0.22;   // a frog kick that reads
  } else {
    const fp = sw.armPh ? sw.armPh.L : ph; arm(L, 0.3, Math.cos(fp), Math.sin(fp)); arm(R, -0.3, Math.cos(fp), Math.sin(fp));
    const k = sw.armPh ? Math.sin(t * 9) * 0.7 : Math.sin(ph * 2); leg(L, 0.05, -1, k * 0.55); leg(R, -0.05, -1, k * 0.55); b.rotation.x += Math.sin(fp + 0.6) * 0.32; b.position.y += Math.sin(fp) * 0.1;
  }
}
