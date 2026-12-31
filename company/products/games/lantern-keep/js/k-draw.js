/* Lantern Keep — Kingdom: drawing (all in code, cozy clay colours like the Lantern Keep cover). */
"use strict";
(function () {
  const { W, H, T, B, TILE } = K;
  /* 2026-12-29 Barbara's own pictures for the people: soldier, archer, rider, spearman, villager (height on the map in px) */
  /* Barbara's building pictures: extra width over the footprint, flag spot (fraction of picture width), flat = lies on the ground */
  const BPIC = { lumber: { w: 10, fx: .8 }, house: { w: 8, fx: .78 }, quarry: { w: 10, fx: .8 }, outpost: { w: 10, fx: .75 }, goldmine: { w: 8, fx: .8 }, altar: { w: -8, fx: .88 }, market: { w: 4, fx: .85 }, lair: { w: 14 }, herohall: { w: 4, fx: .5 }, wall: { w: 2 }, barracks: { w: 10, fx: .8 }, tower: { w: 10, fx: .5 }, castle: { w: 16, fx: .5, big: 1 }, farm: { w: 6, flat: 1 } };
  const BIMG = {}; for (const t in BPIC) { const i = new Image(); i.src = "art/" + t + ".png"; BIMG[t] = i; }
  const LOOKF = { sunstone: "sepia(.45) saturate(1.5) brightness(1.08)", frost: "saturate(.35) brightness(1.25) hue-rotate(160deg)", rose: "hue-rotate(-25deg) saturate(1.2) brightness(1.06)", starlight: "hue-rotate(190deg) saturate(1.15)" };
  K.bpic = t => { const i = BIMG[t]; return i && i.complete && i.naturalWidth ? i : null; };
  function pennant(c, px, py, col, big) { const h = big ? 16 : 9, w = big ? 13 : 7; c.fillStyle = "#5a4630"; c.fillRect(px - .75, py, 1.5, h + 4); c.fillStyle = col; c.beginPath(); c.moveTo(px + .75, py); c.lineTo(px + w, py + h * .3); c.lineTo(px + .75, py + h * .6); c.fill(); }
  /* draws the picture bottom-aligned on the footprint; returns the top y, or null if the picture isn't loaded */
  function bpicDraw(c, S, b, x, y, s, col) { const im = K.bpic(b.type); if (!im) return null; const P = BPIC[b.type], k = S.k && S.k[b.f];
    const grow = P.big && k ? 1 + Math.min(4, k.stage || 0) * 0.04 : 1, w = (s + P.w) * grow, h = w * im.naturalHeight / im.naturalWidth, left = x + s / 2 - w / 2, top = y + s - h + (P.flat ? 1 : 3);
    const lf = P.big && k && k.look && LOOKF[k.look.castle]; if (lf) c.filter = lf; c.drawImage(im, left, top, w, h); if (lf) c.filter = "none";
    if (P.fx) pennant(c, left + w * P.fx, top - (P.big ? 14 : 8), col, P.big); else if (P.flat) pennant(c, x + s - 7, y + s - 20, col);
    return top; }
  const TIMG = {}, TH = { soldier: 30, archer: 30, rider: 36, spear: 31, villager: 23, mage: 31, catapult: 30, knight: 32, healer: 30 };
  for (const [kd, f] of [["soldier", "troop_soldier"], ["archer", "troop_archer"], ["rider", "troop_rider"], ["spear", "troop_spear"], ["villager", "villager"], ["mage", "troop_mage"], ["catapult", "troop_catapult"], ["knight", "troop_knight"], ["healer", "troop_healer"]]) { const i = new Image(); i.src = "art/" + f + ".png"; TIMG[kd] = i; }
  const timg = kd => { const i = TIMG[kd]; return i && i.complete && i.naturalWidth ? i : null; };
  K.unitImg = kd => TIMG[kd] ? TIMG[kd].src : null;
  const heroImg = {}; Object.entries(K.HERO).forEach(([k, h]) => { const i = new Image(); i.src = h.img; heroImg[k] = i; });
  let ground = null, gctx = null;
  /* Barbara's landscape pictures (2026-12-30): trees, rocks, gold rocks and mountains are drawn live with the buildings so they
     stay sharp and people can walk behind them; flowers and bushes are painted into the ground. Each live picture gets season
     versions made once: autumn leaves for leafy trees, frosty tops in winter. */
  const ALLPICS = [], pic = (f, w, leafy) => { const i = new Image(); const P = { img: i, w, leafy, ver: null }; ALLPICS.push(P); i.onload = () => { if (picsOn()) ground = null; }; i.src = "art/" + f + ".png"; return P; };   // repaint the ground once everything is in
  const picsOn = () => ALLPICS.every(P => P.img.complete && P.img.naturalWidth);
  const TREES = [pic("tree_pine", 1.2, 0), pic("tree_oak", 1.25, 1), pic("tree_leafy", 1.25, 1)];
  const ROCKP = pic("rock", 0.82, 0), GOLDP = pic("goldrock", 0.78, 0), MOUNTP = pic("mountain", 1.6, 0), FLOWERP = pic("flower", 0, 0), BUSHP = pic("bush", 0, 0), GRASSTEX = pic("grass_tex", 0, 0);   // grass_tex: a seamless pattern made from Barbara's grass patch
  function treeVers(T) { if (T.ver) return T.ver; const im = T.img; if (!im.complete || !im.naturalWidth) return null; const h = 96, w = Math.round(h * im.naturalWidth / im.naturalHeight);
    const mk = (filter, snow) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"); if (filter) c.filter = filter; c.drawImage(im, 0, 0, w, h); c.filter = "none";
      if (snow) { c.globalCompositeOperation = "source-atop"; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(.55, "rgba(240,248,255,.45)"); g.addColorStop(.8, "rgba(240,248,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "source-over"; }
      return cv; };
    const base = mk(null); T.ver = [base, base, T.leafy ? mk("hue-rotate(-42deg) saturate(1.6) brightness(1.04)") : base, mk(T === GOLDP ? null : "saturate(.45) brightness(1.08)", 1)]; return T.ver; }   // gold stays golden in winter
  const picOf = (v, x, y) => v === T.FOREST ? TREES[Math.floor(hash(x, y, 77) * 3)] : v === T.ROCK ? ROCKP : v === T.GOLD ? GOLDP : v === T.MOUNT ? MOUNTP : null;
  K.treeAt = (S, x, y) => { const P = picOf(S.map.t[K.idx(x, y)], x, y), v = P && treeVers(P); return v ? v[K.life ? K.life.season(S) : 0] : null; };
  function drawTree(c, S, x, y) { const v = S.map.t[K.idx(x, y)], P = picOf(v, x, y), vs = P && treeVers(P); if (!vs) return false; const im = vs[K.life ? K.life.season(S) : 0];
    const sc = 0.92 + hash(x, y, 78) * 0.22, w = TILE * P.w * sc, h = w * im.height / im.width, mnt = v === T.MOUNT;
    const bx = x * TILE + TILE / 2 + (hash(x, y, 79) - .5) * (mnt ? 4 : 8), by = y * TILE + TILE * (mnt ? 1.05 : 0.9) + (hash(x, y, 80) - .5) * (mnt ? 3 : 5);
    if (!mnt) { c.fillStyle = "rgba(0,0,0,.16)"; c.beginPath(); c.ellipse(bx, by - 1, w * 0.32, 4, 0, 0, 7); c.fill(); }
    if (mnt && hash(x, y, 81) < 0.5) { c.save(); c.translate(bx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, by - h, w, h); c.restore(); } else c.drawImage(im, bx - w / 2, by - h, w, h); return true; }
  const FLVER = []; function flowerVers() { if (FLVER.length || !FLOWERP.img.complete || !FLOWERP.img.naturalWidth) return FLVER; for (const f of ["none", "hue-rotate(-35deg) saturate(1.2)", "hue-rotate(250deg)", "hue-rotate(20deg) brightness(1.15)", "saturate(0) brightness(1.6)"]) { const cv = document.createElement("canvas"); cv.width = cv.height = 24; const c = cv.getContext("2d"); c.filter = f; c.drawImage(FLOWERP.img, 0, 0, 24, 24); FLVER.push(cv); } return FLVER; }
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const shade = (hex, p) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.max(0, Math.min(255, r + p)); g = Math.max(0, Math.min(255, g + p)); b = Math.max(0, Math.min(255, b + p)); return "rgb(" + r + "," + g + "," + b + ")"; };

  function tile(c, S, x, y) {
    const v = S.map.t[K.idx(x, y)], px = x * TILE, py = y * TILE, r = n => hash(x, y, n), P = (K.life && K.life.pal(S)) || { grass: "#8fcf6a", meadow: "#b6e37f", tree: "#3f8f4a", water: "#5fb3e0", flowers: ["#ff8fa3", "#fff3a6", "#ffffff", "#c79bff"], fl: 0.5 };
    const grass = shade(P.grass, Math.round((r(1) - .5) * 14));
    const on = picsOn();
    c.fillStyle = v === T.WATER ? P.water : v === T.MEADOW ? shade(P.meadow, Math.round((r(1) - .5) * 10)) : v === T.MOUNT ? (on ? shade(P.grass, -34) : "#a79a8c") : grass; c.fillRect(px, py, TILE, TILE);
    if (on && v !== T.WATER && !P.snow) { c.save(); c.globalCompositeOperation = "overlay"; c.globalAlpha = 0.42; c.drawImage(GRASSTEX.img, Math.floor(r(17) * 96), Math.floor(r(18) * 96), TILE, TILE, px, py, TILE, TILE); c.restore(); }   // grass blades from Barbara's grass picture
    if (P.snow && v !== T.WATER && v !== T.MOUNT && r(7) < 0.2) { c.fillStyle = "#c9dbc6"; c.beginPath(); c.ellipse(px + r(8) * TILE, py + r(9) * TILE, 4, 2, 0, 0, 7); c.fill(); }
    if (v === T.GRASS && r(2) < 0.25 && !P.snow) { c.fillStyle = shade(P.grass, -18); c.beginPath(); c.ellipse(px + r(3) * TILE, py + r(4) * TILE, 3, 1.5, 0, 0, 7); c.fill(); }
    if (on && (v === T.GRASS || v === T.MEADOW) && r(11) < (P.snow ? 0.02 : 0.07)) { const w = 13 + r(12) * 5; c.drawImage(BUSHP.img, px + 4 + r(13) * (TILE - 8 - w), py + 4 + r(14) * (TILE - 8 - w * .9), w, w * .89); }   // Barbara's spiky bush
    if (on && v === T.MEADOW && r(2) < P.fl) { const fv = flowerVers(), n = 1 + Math.floor(r(15) * 3); for (let i = 0; i < n; i++) { const im = fv[P.snow ? 4 : Math.floor(r(5 + i * 7) * 4)], sz = 8 + r(16 + i) * 4; c.drawImage(im, px + 3 + r(3 + i * 5) * (TILE - 6 - sz), py + 3 + r(4 + i * 5) * (TILE - 6 - sz), sz, sz); } }   // Barbara's flower in four colours
    else if (v === T.MEADOW && r(2) < P.fl) { c.fillStyle = P.flowers[Math.floor(r(5) * P.flowers.length)]; c.beginPath(); c.arc(px + 6 + r(3) * 20, py + 6 + r(4) * 20, 2.2, 0, 7); c.fill(); }
    if (v === T.WATER) { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; c.beginPath(); const yy = py + 10 + r(3) * 12; c.moveTo(px + 6, yy); c.quadraticCurveTo(px + 12, yy - 3, px + 18, yy); c.stroke(); }
    if (v === T.MOUNT && !on) { c.fillStyle = "#8c7f72"; c.beginPath(); c.moveTo(px - 2, py + TILE); c.lineTo(px + TILE / 2 + (r(3) - .5) * 6, py + 2); c.lineTo(px + TILE + 2, py + TILE); c.fill();
      c.fillStyle = "#f4f1ea"; c.beginPath(); const tx = px + TILE / 2 + (r(3) - .5) * 6; c.moveTo(tx, py + 2); c.lineTo(tx - 5, py + 10); c.lineTo(tx + 5, py + 10); c.fill(); }
    if (v === T.FOREST && on) { c.fillStyle = "rgba(0,0,0,.07)"; c.fillRect(px, py, TILE, TILE); }
    else if (v === T.FOREST) for (let i = 0; i < 2; i++) { const tx = px + 8 + r(10 + i) * 16, ty = py + 9 + r(20 + i) * 14; c.fillStyle = "#7a5236"; c.fillRect(tx - 1.5, ty + 3, 3, 6);
      c.fillStyle = shade(P.tree || P.trees[Math.floor(r(40 + i) * P.trees.length)], Math.round((r(30 + i) - .5) * 20)); c.beginPath(); c.arc(tx, ty, 7, 0, 7); c.fill(); if (P.snow) { c.fillStyle = "#f4f8fa"; c.beginPath(); c.arc(tx, ty - 2.5, 5, Math.PI, 0); c.fill(); } c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.arc(tx - 2, ty - 2.5, 3, 0, 7); c.fill(); }
    if ((v === T.ROCK || v === T.GOLD) && !on) for (let i = 0; i < 2; i++) { const tx = px + 9 + r(10 + i) * 14, ty = py + 11 + r(20 + i) * 12; c.fillStyle = "#9aa3ad"; c.beginPath(); c.ellipse(tx, ty, 7, 5.5, 0, 0, 7); c.fill(); c.fillStyle = "#c3cbd3"; c.beginPath(); c.ellipse(tx - 2, ty - 2, 3, 2, 0, 0, 7); c.fill();
      if (v === T.GOLD) { c.fillStyle = "#f5c45c"; c.beginPath(); c.arc(tx + 2, ty + 1, 2.2, 0, 7); c.arc(tx - 3, ty + 2, 1.6, 0, 7); c.fill(); } }
  }
  K.drawGround = function (S) { ground = document.createElement("canvas"); ground.width = W * TILE; ground.height = H * TILE; gctx = ground.getContext("2d"); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tile(gctx, S, x, y); };
  function fixTiles(S) { while (S.dirtyTiles.length) { const i = S.dirtyTiles.pop(); tile(gctx, S, i % W, (i / W) | 0); } }

  // ---------- buildings ----------
  function roofHouse(c, x, y, w, h, wall, roof) { c.fillStyle = wall; c.fillRect(x, y + h * .4, w, h * .6); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 3, y + h * .45); c.lineTo(x + w / 2, y); c.lineTo(x + w + 3, y + h * .45); c.closePath(); c.fill(); c.fillStyle = "#6b4a2f"; c.fillRect(x + w / 2 - 3, y + h * .68, 6, h * .32); }
  function stars(c, cx, cy, n) { c.fillStyle = "#ffd24a"; c.strokeStyle = "#7a5a10"; c.lineWidth = 0.8; for (let i = 0; i < n; i++) { const px = cx - (n - 1) * 3.5 + i * 7; c.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 1.4 : 3.2, a = -Math.PI / 2 + j * Math.PI / 5; c.lineTo(px + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); } }
  function drawB(c, S, b, t) {
    const D = B[b.type], s = D.size * TILE, x = b.x * TILE, y = b.y * TILE, k = S.k[b.f] || { col: "#666", roof: "#444" }, roof = k.roof, col = k.col;
    if (b.type !== "wall") { c.fillStyle = "rgba(0,0,0,.16)"; c.beginPath(); c.ellipse(x + s / 2, y + s - 3, s * .48, 6, 0, 0, 7); c.fill(); }
    if (!b.done) { c.strokeStyle = "#8a5a33"; c.lineWidth = 3; c.strokeRect(x + 4, y + 6, s - 8, s - 10); c.beginPath(); c.moveTo(x + 4, y + 6); c.lineTo(x + s - 4, y + s - 4); c.moveTo(x + s - 4, y + 6); c.lineTo(x + 4, y + s - 4); c.stroke();
      c.fillStyle = "#0006"; c.fillRect(x + 4, y - 6, s - 8, 5); c.fillStyle = "#f5c45c"; c.fillRect(x + 4, y - 6, (s - 8) * Math.min(1, b.prog / D.build), 5); return; }
    switch (b.type) {
      case "hamlet": { const im = K.bpic("house"); if (im) { for (const [dx, dy] of [[-2, 4], [26, -6], [28, 22]]) { const w = 34, h = w * im.naturalHeight / im.naturalWidth; c.drawImage(im, x + dx, y + dy, w, h); } pennant(c, x + s - 4, y - 8, col); if (b.vname && K.life && K.life.label) K.life.label(c, b.vname, x + s / 2, y - 12, "#3b2a10"); break; } }
      // falls through to the drawn village
      case "wall": K.life && K.life.drawB(c, S, b, x, y, s, t); break;
      case "castle": { const top = bpicDraw(c, S, b, x, y, s, col); if (top !== null) { const n = (S.k && S.k[b.f] && S.k[b.f].stage) || 0; if (n >= 1) { c.fillStyle = col; for (const bx of [x + 10, x + s - 18]) { c.fillRect(bx, y + s - 44, 8, 16); c.beginPath(); c.moveTo(bx, y + s - 28); c.lineTo(bx + 4, y + s - 32); c.lineTo(bx + 8, y + s - 28); c.fillStyle = "#fff4"; c.fill(); c.fillStyle = col; } }
          if (n >= 4) { c.fillStyle = "#f5c45c"; const cx = x + s / 2, cy = top - 18; c.beginPath(); c.moveTo(cx - 10, cy + 10); c.lineTo(cx - 10, cy); c.lineTo(cx - 5, cy + 5); c.lineTo(cx, cy - 3); c.lineTo(cx + 5, cy + 5); c.lineTo(cx + 10, cy); c.lineTo(cx + 10, cy + 10); c.fill(); } break; }
        const P = (K.castlePal && K.castlePal(S, b)) || ["#b9ab9a", "#a39482", "#c9bba9"]; c.fillStyle = P[0]; c.fillRect(x + 10, y + 26, s - 20, s - 30); c.fillStyle = P[1];
        [[x + 4, y + 18], [x + s - 24, y + 18]].forEach(([tx, ty]) => { c.fillRect(tx, ty, 20, s - 22); c.fillStyle = P[2]; for (let i = 0; i < 3; i++) c.fillRect(tx + i * 7, ty - 5, 5, 6); c.fillStyle = P[1]; });
        c.fillStyle = P[2]; c.fillRect(x + s / 2 - 13, y + 8, 26, 40); for (let i = 0; i < 4; i++) c.fillRect(x + s / 2 - 13 + i * 7, y + 3, 5, 6);
        c.fillStyle = "#6b4a2f"; c.beginPath(); c.arc(x + s / 2, y + s - 16, 9, Math.PI, 0); c.fill(); c.fillRect(x + s / 2 - 9, y + s - 16, 18, 12);
        c.fillStyle = col; c.fillRect(x + s / 2 - 1, y - 18, 2, 18); c.beginPath(); c.moveTo(x + s / 2 + 1, y - 18); c.lineTo(x + s / 2 + 14, y - 13); c.lineTo(x + s / 2 + 1, y - 8); c.fill();
        const gl = 0.55 + Math.sin(t * 3) * 0.15; c.fillStyle = "rgba(255,200,90," + gl * .35 + ")"; c.beginPath(); c.arc(x + s / 2, y + 22, 14, 0, 7); c.fill(); c.fillStyle = "#ffd27a"; c.fillRect(x + s / 2 - 4, y + 17, 8, 10); K.story && K.story.castleExtra(c, S, b, x, y, s, t); K.adv && K.adv.decor(c, S, b, x, y, s, t); break; }
      case "house": if (bpicDraw(c, S, b, x, y, s, col) !== null) break; roofHouse(c, x + 5, y + 4, s - 10, s - 6, "#f1e2c8", roof); c.fillStyle = "#bfe3f5"; c.fillRect(x + s - 13, y + 17, 5, 5); break;
      case "farm": { if (bpicDraw(c, S, b, x, y, s, col) !== null) break; c.fillStyle = "#c98f5a"; c.fillRect(x + 3, y + 3, s - 6, s - 6); c.strokeStyle = "#a4703f"; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + 4, y + 3 + i * (s - 6) / 6); c.lineTo(x + s - 4, y + 3 + i * (s - 6) / 6); c.stroke(); }
        c.fillStyle = b.workers ? "#e8c84a" : "#9bbf5a"; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(x + 10 + j * 9, y + 8 + i * 11, 2.6, 0, 7); c.fill(); }
        roofHouse(c, x + s - 24, y + s - 26, 18, 20, "#e8d6b6", roof); break; }
      case "lumber": if (bpicDraw(c, S, b, x, y, s, col) !== null) break;
        roofHouse(c, x + 4, y + 6, s - 8, s - 8, "#c9a27a", roof); c.fillStyle = "#8a5a33"; c.fillRect(x + 1, y + s - 9, 12, 4); c.fillRect(x + 3, y + s - 13, 10, 4); break;
      case "quarry": if (bpicDraw(c, S, b, x, y, s, col) !== null) break; c.fillStyle = "#9aa3ad"; c.beginPath(); c.moveTo(x + 2, y + s - 3); c.lineTo(x + s / 2, y + 6); c.lineTo(x + s - 2, y + s - 3); c.fill(); c.fillStyle = "#6b4a2f"; c.fillRect(x + s / 2 - 5, y + s - 13, 10, 10); c.fillStyle = roof; c.fillRect(x + 4, y + s - 6, s - 8, 3); break;
      case "goldmine": if (bpicDraw(c, S, b, x, y, s, col) !== null) break; c.fillStyle = "#8c7f72"; c.beginPath(); c.arc(x + s / 2, y + s - 4, s / 2 - 2, Math.PI, 0); c.fill(); c.fillStyle = "#2a1e14"; c.beginPath(); c.arc(x + s / 2, y + s - 4, 7, Math.PI, 0); c.fill(); c.fillStyle = "#f5c45c"; c.fillRect(x + 3, y + s - 9, 7, 5); c.fillStyle = roof; c.fillRect(x + s / 2 - 9, y + s - 13, 18, 3); break;
      case "barracks": if (bpicDraw(c, S, b, x, y, s, col) !== null) { if (b.lvl) { c.fillStyle = "#3a2a1a"; c.fillRect(x + 1, y + s - 18, 18, 12); c.fillStyle = "#f5c45c"; c.font = "bold 9px system-ui"; c.textAlign = "center"; c.fillText("WAR", x + 10, y + s - 9); c.textAlign = "left"; } if (b.up) { c.fillStyle = "#0006"; c.fillRect(x + 4, y - 8, s - 8, 5); c.fillStyle = "#c79bff"; c.fillRect(x + 4, y - 8, (s - 8) * (1 - b.up / K.CAMP.time), 5); } break; } roofHouse(c, x + 4, y + 6, s - 8, s - 10, "#d9c8ad", roof); c.strokeStyle = "#555"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 10, y + s - 6); c.lineTo(x + 20, y + s - 18); c.moveTo(x + 20, y + s - 6); c.lineTo(x + 10, y + s - 18); c.stroke(); c.fillStyle = col; c.fillRect(x + s - 14, y + 2, 2, 16); c.fillRect(x + s - 12, y + 2, 9, 6);
        if (b.lvl) { c.fillStyle = "#8a7a6a"; c.fillRect(x + 2, y + s - 16, 7, 14); c.fillRect(x + 1, y + s - 19, 3, 4); c.fillRect(x + 7, y + s - 19, 3, 4); c.fillStyle = col; c.fillRect(x + 4, y - 4, 2, 14); c.beginPath(); c.moveTo(x + 6, y - 4); c.lineTo(x + 16, y); c.lineTo(x + 6, y + 4); c.fill(); }
        if (b.up) { c.fillStyle = "#0006"; c.fillRect(x + 4, y - 8, s - 8, 5); c.fillStyle = "#c79bff"; c.fillRect(x + 4, y - 8, (s - 8) * (1 - b.up / K.CAMP.time), 5); } break;
      case "tower": case "outpost": { const big = b.type === "tower"; if (bpicDraw(c, S, b, x, y, s, col) !== null) { if (big && b.lvl > 1) stars(c, x + s / 2, y + s - 2, b.lvl - 1); break; } c.fillStyle = "#b9ab9a"; c.fillRect(x + 8, y + (big ? 4 : 10), s - 16, s - (big ? 6 : 12)); c.fillStyle = "#c9bba9"; for (let i = 0; i < 3; i++) c.fillRect(x + 7 + i * 7, y + (big ? 0 : 6), 5, 5);
        c.fillStyle = "#3a3150"; c.fillRect(x + s / 2 - 2, y + 12, 4, 6); c.fillStyle = col; c.fillRect(x + s / 2 - 1, y - 10, 2, 12); c.fillRect(x + s / 2 + 1, y - 10, 8, 5);
        if (big && b.lvl > 1) stars(c, x + s / 2, y + s - 5, b.lvl - 1);
        break; }
      case "altar": { const g = b.god ? K.GOD[b.god].col : "#ddd"; const top = bpicDraw(c, S, b, x, y, s, col); if (top !== null) { const gl = 0.5 + Math.sin(t * 2.5 + b.id) * 0.3, oy = top - 6 + Math.sin(t * 2 + b.id) * 2; c.fillStyle = g; c.globalAlpha = 0.3 * gl + 0.15; c.beginPath(); c.arc(x + s / 2, oy, 14, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(x + s / 2, oy, 5, 0, 7); c.fill(); c.fillStyle = "#fff8"; c.beginPath(); c.arc(x + s / 2 - 1.5, oy - 1.5, 1.8, 0, 7); c.fill(); break; } c.fillStyle = "#d9d2c5"; c.fillRect(x + 8, y + s - 20, s - 16, 14); c.fillRect(x + 14, y + s - 26, s - 28, 6);
        c.fillStyle = "#c9bba9"; c.fillRect(x + 6, y + 10, 8, s - 16); c.fillRect(x + s - 14, y + 10, 8, s - 16);
        const gl = 0.5 + Math.sin(t * 2.5 + b.id) * 0.3; c.fillStyle = g; c.globalAlpha = 0.35 * gl + 0.2; c.beginPath(); c.arc(x + s / 2, y + s / 2 - 4, 16, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(x + s / 2, y + s / 2 - 6, 6, 0, 7); c.fill(); break; }
      case "herohall": if (bpicDraw(c, S, b, x, y, s, col) !== null) break; roofHouse(c, x + 3, y + 4, s - 6, s - 6, "#e9dcc4", roof); c.fillStyle = "#f5c45c"; c.beginPath(); c.moveTo(x + s / 2, y + 22); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 3 : 7; c.lineTo(x + s / 2 + Math.cos(a) * rr, y + 28 + Math.sin(a) * rr); } c.fill(); break;
      case "market": if (bpicDraw(c, S, b, x, y, s, col) !== null) break; c.fillStyle = "#e9dcc4"; c.fillRect(x + 6, y + 22, s - 12, s - 26); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#fff" : roof; c.fillRect(x + 4 + i * (s - 8) / 6, y + 12, (s - 8) / 6, 12); } c.fillStyle = "#f5c45c"; c.beginPath(); c.arc(x + 18, y + s - 12, 4, 0, 7); c.fill(); c.fillStyle = "#7fd36b"; c.beginPath(); c.arc(x + 30, y + s - 12, 4, 0, 7); c.fill(); break;
      case "lair": { const top = bpicDraw(c, S, b, x, y, s, col); if (top !== null) { const h = y + s + 3 - top, my = top + h * 0.5, bl = Math.sin(t * 2 + b.id) > 0.9 ? 0 : 1; c.fillStyle = "rgba(255,70,70,.25)"; c.beginPath(); c.arc(x + s / 2, my, 9, 0, 7); c.fill(); if (bl) { c.fillStyle = "#ff5b5b"; c.fillRect(x + s / 2 - 7, my - 2, 4, 3); c.fillRect(x + s / 2 + 3, my - 2, 4, 3); } break; }   // Barbara's cave with glowing eyes inside
 c.fillStyle = "#4a3b4f"; c.beginPath(); c.ellipse(x + s / 2, y + s - 10, s / 2, s / 2 - 4, 0, Math.PI, 0); c.fill(); c.fillStyle = "#17111c"; c.beginPath(); c.ellipse(x + s / 2, y + s - 10, 12, 14, 0, Math.PI, 0); c.fill();
        const bl = Math.sin(t * 2 + b.id) > 0.9 ? 0 : 1; c.fillStyle = "#ff5b5b"; if (bl) { c.fillRect(x + s / 2 - 6, y + s - 19, 3, 3); c.fillRect(x + s / 2 + 3, y + s - 19, 3, 3); }
        c.fillStyle = "#6b5a70"; c.beginPath(); c.arc(x + 10, y + s - 8, 5, 0, 7); c.arc(x + s - 10, y + s - 6, 6, 0, 7); c.fill(); break; }
    }
    if (b.hp < b.maxhp * 0.98) { c.fillStyle = "#0007"; c.fillRect(x + 4, y - 7, s - 8, 5); c.fillStyle = b.hp / b.maxhp > .5 ? "#7fd36b" : b.hp / b.maxhp > .25 ? "#f5c45c" : "#e0433a"; c.fillRect(x + 4, y - 7, (s - 8) * b.hp / b.maxhp, 5); }
    if (b.noRes > 3 && b.f === 0) { c.fillStyle = "#e0433a"; c.font = "bold 16px system-ui"; c.fillText("!", x + s - 8, y + 8); }
  }

  // ---------- units ----------
  function drawU(c, S, u, t) {
    const x = u.x * TILE, y = u.y * TILE, k = S.k[u.f], bob = Math.sin(t * 8 + u.id) * (u.goal || u.path ? 1.5 : 0.4);
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 7, u.boss ? 14 : 6, u.boss ? 5 : 2.5, 0, 0, 7); c.fill();
    if (u.hitT) c.globalAlpha = 0.6;
    if (u.f === 3) drawMon(c, u, x, y + bob, t);
    else if (u.hero === "king" && K.walk) { c.fillStyle = k.col; c.globalAlpha = .5; c.beginPath(); c.ellipse(x, y + 7, 11, 4, 0, 0, 7); c.fill(); c.globalAlpha = u.hitT ? .6 : 1; K.walk.drawKing(c, x, y + bob, k.col, u, t); }
    else if (u.hero) { const img = heroImg[u.hero]; c.fillStyle = k.col; c.globalAlpha = .5; c.beginPath(); c.ellipse(x, y + 7, 11, 4, 0, 0, 7); c.fill(); c.globalAlpha = u.hitT ? .6 : 1;
      if (img.complete && img.naturalWidth) { const h = 34, w = h * img.naturalWidth / img.naturalHeight; c.save(); c.translate(x, 0); if (u.face < 0) c.scale(-1, 1); c.drawImage(img, -w / 2, y - h + 8 + bob, w, h); c.restore(); }
      else { c.fillStyle = k.col; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } }
    else if (u.kind !== "villager" && timg(u.kind)) { const im = timg(u.kind), h = TH[u.kind], w = h * im.naturalWidth / im.naturalHeight; c.fillStyle = k.col; c.globalAlpha = .6; c.beginPath(); c.ellipse(x, y + 7, u.kind === "rider" ? 13 : 9, 3.5, 0, 0, 7); c.fill(); c.globalAlpha = u.hitT ? .6 : 1;
      c.save(); c.translate(x, y + 8 + bob); if (u.face < 0) c.scale(-1, 1); if (u.swing) c.rotate(-0.18); if (u.kind === "catapult" && u.cd > 1 / u.rate - 0.35) c.rotate(-0.1); if (u.kind === "mage" && u.cd > 1 / u.rate - 0.25) c.rotate(-0.08); c.drawImage(im, -w / 2, -h, w, h); c.restore();   /* a little kick when they shoot */
      c.fillStyle = k.col; c.strokeStyle = "#fff"; c.lineWidth = 1; c.beginPath(); c.arc(x + (u.kind === "rider" ? -3 * (u.face < 0 ? -1 : 1) : 0), y - h + 9 + bob, 2.6, 0, 7); c.fill(); c.stroke(); }   /* a dot in the kingdom's colour on the head */
    else if (u.kind === "villager" && timg("villager")) { const im = timg("villager"), h = TH.villager, w = h * im.naturalWidth / im.naturalHeight, fc = u.face < 0 ? -1 : 1, work = u.working ? Math.sin(t * 11 + u.id) * 0.25 : 0, jump = u.dance ? -Math.abs(Math.sin(t * 7 + u.id)) * 5 : 0;
      c.fillStyle = k.col; c.globalAlpha = .45; c.beginPath(); c.ellipse(x, y + 7, 7, 2.6, 0, 0, 7); c.fill(); c.globalAlpha = u.hitT ? .6 : 1;
      c.save(); c.translate(x, y + 8 + bob + jump); if (fc < 0) c.scale(-1, 1); c.rotate(work); c.drawImage(im, -w / 2, -h, w, h); c.restore();
      if (u.working && (t * 11 + u.id) % 6.28 < 0.6) { const jb = u.job ? K.get(S, u.job) : null, ty = jb && jb.type; c.fillStyle = ty === "lumber" ? "#c9a36a" : ty === "farm" ? "#a7d36b" : ty === "goldmine" ? "#f5c45c" : "#b9c0c6"; for (let i = 0; i < 3; i++) c.fillRect(x + fc * (8 + i * 2), y - 6 - i * 2, 2, 2); }
      if (u.carry) { const cy = y - h + 4 + bob;   /* the load goes home on the head */
        if (u.carry === "wood") { c.fillStyle = "#8a5a33"; c.fillRect(x - 6, cy - 1, 12, 3); c.fillRect(x - 5, cy - 4, 10, 3); }
        else if (u.carry === "stone") { c.fillStyle = "#9aa7b4"; c.beginPath(); c.arc(x - 2, cy, 3.2, 0, 7); c.arc(x + 2.5, cy - 1, 2.8, 0, 7); c.fill(); }
        else if (u.carry === "gold") { c.fillStyle = "#f5c45c"; c.beginPath(); c.arc(x, cy, 3.4, 0, 7); c.fill(); c.fillStyle = "#fff3a6"; c.fillRect(x - 1, cy - 2, 2, 2); }
        else { c.fillStyle = "#c98a3d"; c.beginPath(); c.ellipse(x, cy + 1, 5.5, 3, 0, 0, 7); c.fill(); c.fillStyle = "#e9c75b"; for (let i = -1; i <= 1; i++) c.fillRect(x + i * 3 - 1, cy - 4, 2, 4); } } }
    else if (u.kind === "catapult") { const fc = u.face < 0 ? -1 : 1, arm = u.cd > 1 / u.rate - 0.5 ? -0.2 : 0.9; // wooden thrower on wheels
      c.fillStyle = "#8a5a33"; c.fillRect(x - 11, y - 4, 22, 6); c.fillStyle = "#5a3d24"; c.beginPath(); c.arc(x - 7, y + 3, 4, 0, 7); c.arc(x + 7, y + 3, 4, 0, 7); c.fill(); c.fillStyle = "#c9a36a"; c.beginPath(); c.arc(x - 7, y + 3, 1.5, 0, 7); c.arc(x + 7, y + 3, 1.5, 0, 7); c.fill();
      c.fillStyle = k.col; c.fillRect(x - 3, y - 10, 6, 7); c.save(); c.translate(x, y - 8); c.rotate(-fc * arm); c.strokeStyle = "#6b4626"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -14); c.stroke(); c.fillStyle = "#7f8a94"; c.beginPath(); c.arc(0, -15, 3, 0, 7); c.fill(); c.restore(); }
    else { const v = u.kind === "villager", sz = u.kind === "knight" ? 7.5 : v ? 5 : u.kind === "healer" || u.kind === "mage" ? 5.8 : 6.2;
      if (u.kind === "rider") { const fc = u.face < 0 ? -1 : 1, gal = Math.sin(t * 14 + u.id) * (u.goal || u.path ? 2 : 0); c.fillStyle = "#8b5a3c"; c.beginPath(); c.ellipse(x, y + 4, 11, 5.5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + fc * 11, y - 1, 4.5, 3.5, fc * -0.5, 0, 7); c.fill();
        c.strokeStyle = "#6b4626"; c.lineWidth = 2.5; c.beginPath(); for (const lx of [-7, -3, 4, 8]) { c.moveTo(x + lx, y + 7); c.lineTo(x + lx + (lx % 2 ? gal : -gal), y + 13); } c.stroke(); c.fillStyle = "#3b2a1c"; c.fillRect(x - fc * 12, y + 1, fc * -3, 6); }
      if (u.kind !== "rider") { c.fillStyle = v ? shade(k.col, 30) : k.col; c.beginPath(); c.ellipse(x, y + bob, sz, sz * 1.15, 0, 0, 7); c.fill();
      c.fillStyle = "#f3d2b3"; c.beginPath(); c.arc(x, y - sz + bob, sz * .62, 0, 7); c.fill(); }
      if (u.kind === "soldier" || u.kind === "knight") { c.fillStyle = "#9aa7b4"; c.beginPath(); c.arc(x, y - sz - 1 + bob, sz * .66, Math.PI, 0); c.fill(); c.strokeStyle = "#e6eef5"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + sz, y + bob); c.lineTo(x + sz + 4, y - 7 + bob - (u.swing ? 4 : 0)); c.stroke(); }
      if (u.kind === "knight") { c.fillStyle = "#e0433a"; c.fillRect(x - 1, y - sz * 2 - 2 + bob, 2, 5); }
      const yb = y + bob - (u.kind === "rider" ? 7 : 0);
      if (u.kind === "rider") { c.fillStyle = k.col; c.beginPath(); c.ellipse(x, yb, sz, sz * 1.1, 0, 0, 7); c.fill(); c.fillStyle = "#f3d2b3"; c.beginPath(); c.arc(x, yb - sz, sz * .62, 0, 7); c.fill(); c.fillStyle = "#9aa7b4"; c.beginPath(); c.arc(x, yb - sz - 1, sz * .66, Math.PI, 0); c.fill();
        c.strokeStyle = "#e6eef5"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + sz, yb + 2); c.lineTo(x + sz + 9, yb - 6 - (u.swing ? 3 : 0)); c.stroke(); c.fillStyle = k.col; c.beginPath(); c.moveTo(x + sz + 9, yb - 6); c.lineTo(x + sz + 4, yb - 9); c.lineTo(x + sz + 5, yb - 4); c.fill(); }
      if (u.kind === "spear") { c.fillStyle = "#c98a3d"; c.beginPath(); c.arc(x, y - sz - 1 + bob, sz * .66, Math.PI, 0); c.fill(); c.strokeStyle = "#8a5a33"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + sz + 1, y + 6 + bob); c.lineTo(x + sz + 1, y - sz * 2 - 6 + bob - (u.swing ? 3 : 0)); c.stroke(); c.fillStyle = "#e6eef5"; c.beginPath(); c.moveTo(x + sz - 2, y - sz * 2 - 5 + bob); c.lineTo(x + sz + 1, y - sz * 2 - 11 + bob); c.lineTo(x + sz + 4, y - sz * 2 - 5 + bob); c.fill(); }
      if (u.kind === "healer") { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y - sz - 1 + bob, sz * .7, Math.PI, 0); c.fill(); c.fillStyle = "#e0433a"; c.fillRect(x - 1, y - 2 + bob, 2, 6); c.fillRect(x - 3, y + bob, 6, 2); c.strokeStyle = "#8a5a33"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + sz + 1, y + 6 + bob); c.lineTo(x + sz + 1, y - sz - 4 + bob); c.stroke(); c.fillStyle = "#7fd36b"; c.beginPath(); c.arc(x + sz + 1, y - sz - 5 + bob, 2.4, 0, 7); c.fill(); }
      if (u.kind === "mage") { c.fillStyle = "#6a4fb0"; c.beginPath(); c.moveTo(x - sz, y - sz + bob); c.lineTo(x, y - sz * 2.6 + bob); c.lineTo(x + sz, y - sz + bob); c.fill(); c.fillStyle = "#f5c45c"; c.fillRect(x - 1, y - sz * 1.9 + bob, 2, 2); c.strokeStyle = "#8a5a33"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + sz + 1, y + 6 + bob); c.lineTo(x + sz + 1, y - sz - 3 + bob); c.stroke(); c.fillStyle = "#c79bff"; c.beginPath(); c.arc(x + sz + 1, y - sz - 4 + bob, 2.8 + Math.sin(t * 6) * 0.6, 0, 7); c.fill(); }
      if (u.kind === "archer") { c.fillStyle = "#4f8f4a"; c.beginPath(); c.arc(x, y - sz - 1 + bob, sz * .66, Math.PI, 0); c.fill(); c.strokeStyle = "#8a5a33"; c.lineWidth = 1.6; c.beginPath(); c.arc(x + sz, y + bob, 5, -1.2, 1.2); c.stroke(); }
      if (v) { const fc = u.face < 0 ? -1 : 1, jb = u.job ? K.get(S, u.job) : null, ty = jb && jb.type;
        if (u.working) { // swing the tool: axe at trees, pick at rocks and gold, hoe in the field
          const sw = Math.sin(t * 11 + u.id) * 0.9 - 0.3, hx = x + fc * 3, hy = y - 3; c.save(); c.translate(hx, hy); c.rotate(fc * sw); c.strokeStyle = "#8a5a33"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(fc * 7, -6); c.stroke();
            c.fillStyle = ty === "lumber" ? "#cfd6dc" : ty === "farm" ? "#9aa7b4" : "#7f8a94"; if (ty === "lumber") { c.fillRect(fc * 6 - 2, -9, 4, 5); } else if (ty === "farm") { c.fillRect(fc * 6 - 1, -7, fc * 4, 2); } else { c.beginPath(); c.moveTo(fc * 7 - 4, -8); c.quadraticCurveTo(fc * 7, -4, fc * 7 + 4, -8); c.lineWidth = 2; c.strokeStyle = "#7f8a94"; c.stroke(); }
            c.restore();
          if ((t * 11 + u.id) % 6.28 < 0.5) { c.fillStyle = ty === "lumber" ? "#c9a36a" : ty === "farm" ? "#a7d36b" : ty === "goldmine" ? "#f5c45c" : "#b9c0c6"; for (let i = 0; i < 3; i++) c.fillRect(x + fc * (9 + i * 2), y - 6 - i * 2, 2, 2); } }
        else if (u.carry) { const cy = y - sz * 2 - 3 + bob; // carry the load home on the head
          if (u.carry === "wood") { c.fillStyle = "#8a5a33"; c.fillRect(x - 6, cy - 1, 12, 3); c.fillRect(x - 5, cy - 4, 10, 3); c.fillStyle = "#c9a36a"; c.fillRect(x + 5, cy - 4, 1.5, 6); }
          else if (u.carry === "stone") { c.fillStyle = "#9aa7b4"; c.beginPath(); c.arc(x - 2, cy, 3.2, 0, 7); c.arc(x + 2.5, cy - 1, 2.8, 0, 7); c.fill(); }
          else if (u.carry === "gold") { c.fillStyle = "#f5c45c"; c.beginPath(); c.arc(x, cy, 3.4, 0, 7); c.fill(); c.fillStyle = "#fff3a6"; c.fillRect(x - 1, cy - 2, 2, 2); }
          else { c.fillStyle = "#c98a3d"; c.beginPath(); c.ellipse(x, cy + 1, 5.5, 3, 0, 0, 7); c.fill(); c.fillStyle = "#e9c75b"; for (let i = -1; i <= 1; i++) c.fillRect(x + i * 3 - 1, cy - 4, 2, 4); } }
        else if (u.job) { c.fillStyle = "#8a5a33"; c.fillRect(x + 4, y - 2 + bob, 2, 7); } } }
    c.globalAlpha = 1;
    K.war && S.units && K.war.drawU(c, S, u, x, y, t);
    if (u.rank) { c.font = "bold 9px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = "#ffd34d"; c.strokeStyle = "#0008"; c.lineWidth = 2; const st = "★".repeat(u.rank); c.strokeText(st, x, y - 19); c.fillText(st, x, y - 19); }
    if (u.f < 3 && k.hornT > 0 && u.kind !== "villager") { c.strokeStyle = "rgba(255,120,60," + (0.35 + Math.sin(t * 10) * 0.2) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 7, 9, 3.5, 0, 0, 7); c.stroke(); }
    if (u.hp < u.maxhp && u.kind !== "villager") { const w = u.boss ? 34 : u.hero ? 24 : 14; c.fillStyle = "#0007"; c.fillRect(x - w / 2, y - (u.boss ? 34 : u.hero ? 34 : 16), w, 3); c.fillStyle = u.f === 3 ? "#e0433a" : "#7fd36b"; c.fillRect(x - w / 2, y - (u.boss ? 34 : u.hero ? 34 : 16), w * u.hp / u.maxhp, 3); }
    if (u.stun > 0) { c.fillStyle = "#fff3a6"; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; c.beginPath(); c.arc(x + Math.cos(a) * 8, y - 14 + Math.sin(a) * 3, 2, 0, 7); c.fill(); } }
  }
  function eyes(c, x, y, gap, r) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x - gap, y, r, 0, 7); c.arc(x + gap, y, r, 0, 7); c.fill(); c.fillStyle = "#222"; c.beginPath(); c.arc(x - gap, y, r * .5, 0, 7); c.arc(x + gap, y, r * .5, 0, 7); c.fill(); }
  function drawMon(c, u, x, y, t) {
    const D = K.M[u.kind];
    if (K.story && K.story.drawMon(c, u, x, y, t)) return;
    if (u.kind === "slime") { const sq = 1 + Math.sin(t * 6 + u.id) * .08; c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y + 2, 8 * sq, 7 / sq, 0, Math.PI, 0); c.lineTo(x + 8 * sq, y + 4); c.lineTo(x - 8 * sq, y + 4); c.fill(); eyes(c, x, y - 1, 3, 1.8); }
    else if (u.kind === "beetle") { c.fillStyle = "#3a2a1a"; for (let i = -1; i <= 1; i++) { c.fillRect(x - 11, y + i * 4, 22, 1.5); } c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y, 8, 9, 0, 0, 7); c.fill(); c.strokeStyle = "#5e3c20"; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x, y + 9); c.stroke(); c.fillStyle = "#2a1e14"; c.beginPath(); c.arc(x, y - 9, 4, 0, 7); c.fill(); }
    else if (u.kind === "bat") { const f = Math.sin(t * 18 + u.id) * 5; c.fillStyle = D.col; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x - 13, y - 12 + f); c.lineTo(x - 5, y - 4); c.lineTo(x + 5, y - 4); c.lineTo(x + 13, y - 12 + f); c.closePath(); c.fill(); c.beginPath(); c.arc(x, y - 7, 5, 0, 7); c.fill(); eyes(c, x, y - 8, 2, 1.3); }
    else if (u.kind === "mole") { c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y - 4, 11, 13, 0, 0, 7); c.fill(); c.fillStyle = "#ffb3a8"; c.beginPath(); c.ellipse(x, y - 6, 4, 3, 0, 0, 7); c.fill(); c.fillStyle = "#222"; c.fillRect(x - 6, y - 12, 3, 2); c.fillRect(x + 3, y - 12, 3, 2); c.fillStyle = "#c08a3e"; c.beginPath(); c.arc(x, y - 16, 7, Math.PI, 0); c.fill(); }
    else if (u.kind === "golem") { c.fillStyle = D.col; c.fillRect(x - 14, y - 26, 28, 26); c.fillRect(x - 22, y - 22, 8, 18); c.fillRect(x + 14, y - 22, 8, 18); c.fillStyle = "#7d8794"; c.fillRect(x - 10, y - 36, 20, 12); c.fillStyle = "#5bd9c0"; c.fillRect(x - 7, y - 32, 4, 3); c.fillRect(x + 3, y - 32, 4, 3); }
    else if (u.kind === "wyrm") { const f = Math.sin(t * 9) * 6; c.fillStyle = "#b8442a"; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x - 26, y - 26 + f); c.lineTo(x - 8, y - 6); c.lineTo(x + 8, y - 6); c.lineTo(x + 26, y - 26 + f); c.fill(); c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y - 10, 12, 9, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 12, y - 18, 7, 0, 7); c.fill(); c.fillStyle = "#ffd27a"; c.fillRect(x + 13, y - 21, 3, 3); }
    else if (u.kind === "boar") { const run = Math.sin(t * 14 + u.id) * 1.5, fc = u.face < 0 ? -1 : 1;
      c.fillStyle = "#3a2a1a"; c.fillRect(x - 7, y + 2 + run, 2.5, 5); c.fillRect(x + 4, y + 2 - run, 2.5, 5);
      c.fillStyle = "#5e3c20"; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 3 - 2, y - 6); c.lineTo(x + k * 3, y - 11); c.lineTo(x + k * 3 + 2, y - 6); c.fill(); }
      c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y - 1, 10, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + fc * 9, y, 5, 0, 7); c.fill();
      c.fillStyle = "#e6b8a0"; c.beginPath(); c.ellipse(x + fc * 13, y + 1, 2.4, 2, 0, 0, 7); c.fill(); c.fillStyle = "#fff8e8"; c.beginPath(); c.moveTo(x + fc * 11, y + 3); c.lineTo(x + fc * 14, y - 1); c.lineTo(x + fc * 12, y + 4); c.fill();
      c.fillStyle = "#222"; c.beginPath(); c.arc(x + fc * 10, y - 2, 1.2, 0, 7); c.fill(); }
    else if (u.kind === "spider") { c.strokeStyle = "#2b3a22"; c.lineWidth = 1.6; for (let k = 0; k < 4; k++) { const w = Math.sin(t * 16 + k + u.id) * 1.5; for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s2 * (6 + k), y - 5 + k * 3 + w); c.lineTo(x + s2 * (10 + k), y + k * 2 + 2 - w); c.stroke(); } }
      c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y + 1, 6.5, 5.5, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x, y - 4, 4, 0, 7); c.fill();
      c.fillStyle = "#9fe36b"; c.fillRect(x - 2, y - 1, 4, 3); c.fillStyle = "#ffdd55"; for (const s2 of [-1.6, 0, 1.6]) { c.beginPath(); c.arc(x + s2, y - 5, 0.9, 0, 7); c.fill(); } }
    else if (u.kind === "crab") { const sn = Math.sin(t * 9 + u.id) * 2;
      c.strokeStyle = "#6b5d50"; c.lineWidth = 1.6; for (let k = 0; k < 3; k++) for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(x + s2 * 5, y + k * 2); c.lineTo(x + s2 * (11 + k), y + 3 + k * 2); c.stroke(); }
      c.fillStyle = "#8a7b6c"; for (const s2 of [-1, 1]) { c.beginPath(); c.arc(x + s2 * 12, y - 6 + (s2 > 0 ? sn : -sn), 4.2, 0, 7); c.fill(); c.fillStyle = "#6b5d50"; c.fillRect(x + s2 * 12 - 0.5, y - 9 + (s2 > 0 ? sn : -sn), 1, 4); c.fillStyle = "#8a7b6c"; }
      c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y, 10, 7, 0, Math.PI, 0); c.lineTo(x + 10, y + 3); c.lineTo(x - 10, y + 3); c.fill(); c.fillStyle = "#c9bcae"; c.fillRect(x - 5, y - 5, 3, 3); c.fillRect(x + 1, y - 4, 4, 2);
      c.strokeStyle = "#6b5d50"; c.beginPath(); c.moveTo(x - 3, y - 6); c.lineTo(x - 4, y - 11); c.moveTo(x + 3, y - 6); c.lineTo(x + 4, y - 11); c.stroke(); eyes(c, x, y - 11, 4, 1.6); }
    else if (u.kind === "troll") { const sw = u.swing ? -0.9 : Math.sin(t * 2 + u.id) * 0.15, fc = u.face < 0 ? -1 : 1;
      c.fillStyle = "#4d6b48"; c.fillRect(x - 9, y + 2, 6, 9); c.fillRect(x + 3, y + 2, 6, 9);
      c.fillStyle = D.col; c.beginPath(); c.ellipse(x, y - 8, 14, 15, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x, y - 25, 8, 0, 7); c.fill();
      c.fillStyle = "#8a6b4a"; c.fillRect(x - 10, y - 4, 20, 6);
      c.save(); c.translate(x + fc * 13, y - 12); c.rotate(fc * (0.5 + sw)); c.fillStyle = "#6b4a2e"; c.fillRect(-2, -16, 5, 20); c.beginPath(); c.arc(0.5, -17, 5, 0, 7); c.fill(); c.restore();
      c.fillStyle = "#fff8e8"; c.beginPath(); c.moveTo(x - 4, y - 21); c.lineTo(x - 3, y - 26); c.lineTo(x - 2, y - 21); c.moveTo(x + 2, y - 21); c.lineTo(x + 3, y - 26); c.lineTo(x + 4, y - 21); c.fill();
      c.fillStyle = "#3f5a3b"; c.beginPath(); c.arc(x - 7, y - 30, 3, 0, 7); c.arc(x + 7, y - 30, 3, 0, 7); c.fill(); eyes(c, x, y - 27, 3, 1.8); }
  }

  K.render = function (S, c, cam, view, ui, t) {
    if (!ground || (K.life && K.life.needGround(S))) K.drawGround(S); if (S.dirtyTiles.length) fixTiles(S); K.life && K.life.fogTick(S, t * 1000);
    const z = cam.z, vw = view.w, vh = view.h;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = K.life ? shade(K.life.pal(S).grass, -40) : "#6f9f55"; c.fillRect(0, 0, vw, vh);
    c.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
    c.imageSmoothingEnabled = true; c.drawImage(ground, 0, 0);
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1), y0 = Math.max(0, Math.floor(cam.y / TILE) - 1), x1 = Math.min(W - 1, Math.ceil((cam.x + vw / z) / TILE) + 1), y1 = Math.min(H - 1, Math.ceil((cam.y + vh / z) / TILE) + 1);
    K.life && K.life.drawUnder(S, c, x0, y0, x1, y1, t);
    // land colours and borders
    const own = S.own;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = own[K.idx(x, y)]; if (o < 0) continue; const col = S.k[o].col;
      c.fillStyle = col; c.globalAlpha = 0.1; c.fillRect(x * TILE, y * TILE, TILE, TILE); c.globalAlpha = 0.85; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath();
      if (y === 0 || own[K.idx(x, y - 1)] !== o) { c.moveTo(x * TILE, y * TILE + 1); c.lineTo((x + 1) * TILE, y * TILE + 1); }
      if (y === H - 1 || own[K.idx(x, y + 1)] !== o) { c.moveTo(x * TILE, (y + 1) * TILE - 1); c.lineTo((x + 1) * TILE, (y + 1) * TILE - 1); }
      if (x === 0 || own[K.idx(x - 1, y)] !== o) { c.moveTo(x * TILE + 1, y * TILE); c.lineTo(x * TILE + 1, (y + 1) * TILE); }
      if (x === W - 1 || own[K.idx(x + 1, y)] !== o) { c.moveTo((x + 1) * TILE - 1, y * TILE); c.lineTo((x + 1) * TILE - 1, (y + 1) * TILE); }
      c.stroke(); c.globalAlpha = 1; }
    // placing: show where the building would go
    if (ui.ghost) { const g = ui.ghost, D = B[g.type], ok = g.ok; c.globalAlpha = 0.55; c.fillStyle = ok ? "#7fd36b" : "#e0433a"; c.fillRect(g.x * TILE, g.y * TILE, D.size * TILE, D.size * TILE); c.globalAlpha = 1;
      if (D.claim) { c.strokeStyle = ok ? "#ffffffaa" : "#e0433a88"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc((g.x + D.size / 2) * TILE, (g.y + D.size / 2) * TILE, D.claim * TILE, 0, 7); c.stroke(); c.setLineDash([]); }
      if (D.reach) { c.strokeStyle = "#ffffff66"; c.beginPath(); c.arc((g.x + D.size / 2) * TILE, (g.y + D.size / 2) * TILE, D.reach * TILE, 0, 7); c.stroke(); } }
    // things, back to front
    const inView = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
    const draw = [];
    const sh = K.life ? o => K.life.shown(S, o) : () => true;
    for (const b of S.bld) if (inView(b.x, b.y, 3) && sh(b)) draw.push([b.y + B[b.type].size, 0, b]);
    for (const u of S.units) if (inView(u.x, u.y, 2) && sh(u)) draw.push([u.y, 1, u]);
    if (picsOn()) for (let y = y0; y <= Math.min(H - 1, y1 + 2); y++) for (let x = x0; x <= x1; x++) { const v = S.map.t[K.idx(x, y)]; if (v === T.FOREST || v === T.ROCK || v === T.GOLD || v === T.MOUNT) draw.push([y + (v === T.MOUNT ? 0.5 : 0.9), -1, x, y]); }
    draw.sort((a, b) => a[0] - b[0]);
    K.adv && K.adv.draw(S, c, t); K.life && K.life.drawSpots(S, c, t);
    for (const [, kind, o, ty] of draw) kind === -1 ? drawTree(c, S, o, ty) : kind ? drawU(c, S, o, t) : drawB(c, S, o, t);
    if (ui.sel) { const o = K.get(S, ui.sel); if (o && !o.dead && (o.hp > 0)) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath();
      if (o.type) { const s = B[o.type].size * TILE; c.rect(o.x * TILE - 2, o.y * TILE - 2, s + 4, s + 4); if (B[o.type].range) { c.moveTo((o.x + B[o.type].size / 2 + B[o.type].range) * TILE, (o.y + B[o.type].size / 2) * TILE); c.arc((o.x + B[o.type].size / 2) * TILE, (o.y + B[o.type].size / 2) * TILE, B[o.type].range * TILE, 0, 7); } }
      else c.ellipse(o.x * TILE, o.y * TILE + 6, 14, 6, 0, 0, 7); c.stroke(); c.setLineDash([]); } }
    K.war && K.war.drawSel(S, c, ui, t); K.walk && K.walk.drawWorld(S, c, t, ui); K.fun && K.fun.drawWorld(S, c, t);
    if (ui.target) { c.strokeStyle = "#e0433a"; c.lineWidth = 3; c.beginPath(); c.arc(ui.target.x * TILE, ui.target.y * TILE, 14 + Math.sin(t * 8) * 3, 0, 7); c.stroke(); }
    // shots
    for (const s of S.shots) { const x = s.x * TILE, y = s.y * TILE;
      if (s.kind === "arrow") { const a = Math.atan2(s.ty - s.y, s.tx - s.x); c.strokeStyle = "#5a3d24"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); c.stroke(); }
      else if (s.kind === "rock") { c.fillStyle = "#7f8a94"; c.beginPath(); c.arc(x, y - Math.sin(Math.min(1, Math.hypot(s.tx - s.x, s.ty - s.y) / 7) * Math.PI) * 30, 5, 0, 7); c.fill(); }
      else { c.fillStyle = s.kind === "bolt" ? "#c79bff" : "#ff8a3d"; c.beginPath(); c.arc(x, y, s.kind === "fireball" ? 8 : 4.5, 0, 7); c.fill(); c.fillStyle = "#fff8"; c.beginPath(); c.arc(x, y, s.kind === "fireball" ? 4 : 2, 0, 7); c.fill(); } }
    K.story && K.story.drawWorld(S, c, t);
    // effects
    for (const e of S.fx) { const p = e.t / e.life, x = e.x * TILE, y = e.y * TILE; c.globalAlpha = 1 - p;
      if (e.kind === "bolt") { c.strokeStyle = "#e8f4ff"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, y - 120); for (let i = 1; i <= 6; i++) c.lineTo(x + (i % 2 ? -8 : 8) * (1 - i / 6), y - 120 + i * 20); c.stroke(); c.fillStyle = "#bfe3ff"; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); }
      else if (e.kind === "boom") { c.fillStyle = "#ff8a3d"; c.beginPath(); c.arc(x, y, (e.r || 1.5) * TILE * (0.4 + p * 0.6), 0, 7); c.fill(); }
      else if (e.kind === "ring") { c.strokeStyle = "#fff3a6"; c.lineWidth = 4; c.beginPath(); c.arc(x, y, e.r * TILE * p, 0, 7); c.stroke(); }
      else if (e.kind === "sun") { c.fillStyle = "#f5c45c"; c.beginPath(); c.arc(x, y, 60 + p * 260, 0, 7); c.fill(); }
      else if (e.kind === "dust") { c.fillStyle = "#b9ab9a"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.cos(i) * p * 30 * e.r, y + Math.sin(i * 2) * p * 18, 10 * (1 - p) + 4, 0, 7); c.fill(); } }
      else if (e.kind === "txt") { c.font = "bold 13px system-ui, sans-serif"; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "#0008"; c.fillStyle = { food: "#ffe08a", wood: "#e7c28f", stone: "#e3e9ee", gold: "#ffd34d" }[e.res] || "#fff"; c.strokeText(e.text, x, y - p * 22); c.fillText(e.text, x, y - p * 22); }
      else if (e.kind === "shout") { c.font = "bold 11px system-ui, sans-serif"; c.textAlign = "center"; const w = c.measureText(e.text).width + 8, yy = y - 26 - p * 10; c.globalAlpha = Math.min(1, (1 - p) * 2); c.fillStyle = "#fff"; c.strokeStyle = "#22325e"; c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, yy - 10, w, 14, 6) : c.rect(x - w / 2, yy - 10, w, 14); c.fill(); c.stroke(); c.fillStyle = "#22325e"; c.fillText(e.text, x, yy + 1); }
      else if (e.kind === "heal") { c.fillStyle = "#7fd36b"; c.fillRect(x - 1.5, y - 14 - p * 10, 3, 8); c.fillRect(x - 4, y - 11.5 - p * 10, 8, 3); }
      else if (e.kind === "alarm") { c.globalAlpha = 1 - p * 0.6; const pu = (e.t * 3) % 1; c.strokeStyle = "#ff4d4d"; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 14 + pu * 40, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fillStyle = "#c62828"; c.fill(); c.strokeStyle = "#fff"; c.stroke(); c.fillStyle = "#fff"; c.font = "bold 20px system-ui, sans-serif"; c.textAlign = "center"; c.fillText("!", x, y + 7); }
      else if (K.walk && K.walk.drawFx(c, e, x, y, p)) { }
      else if (K.fun && K.fun.drawFx(c, e, x, y, p)) { }
      else if (e.kind === "spark") { c.strokeStyle = "#fff3a6"; c.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = i * 1.26 + e.x * 7, r1 = 2 + p * 4, r2 = 5 + p * 9; c.beginPath(); c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); c.stroke(); } c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 3 * (1 - p), 0, 7); c.fill(); }
      else if (e.kind === "poof") { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 4 + p * 10, 0, 7); c.fill(); }
      c.globalAlpha = 1; }
    K.life && K.life.drawLife(S, c, x0, y0, x1, y1, t); K.life && K.life.drawFog(S, c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    K.life && K.life.drawNight(S, c, view, cam, t);
    K.story && K.story.drawSky(S, c, view, t);
    K.war && K.war.drawBox(c, ui, view);
  };

  K.iconB = function (type) { if (BPIC[type]) return "art/" + type + ".png"; const D = B[type], s = D.size * TILE, cv = document.createElement("canvas"); cv.width = s + 28; cv.height = s + 30; const c = cv.getContext("2d"); c.translate(14, 22);
    drawB(c, { k: [K.PLAYER_COL] }, { type, x: 0, y: 0, done: true, hp: 1, maxhp: 1, f: 0, god: type === "altar" ? "sun" : null, id: 1, workers: 1, q: [] }, 0.5); return cv.toDataURL(); };
  const uIcons = {}; K.iconU = function (kind) { if (TIMG[kind]) return TIMG[kind].src; if (uIcons[kind]) return uIcons[kind]; const cv = document.createElement("canvas"); cv.width = 40; cv.height = 40; const c = cv.getContext("2d"); c.translate(20, 24); c.scale(1.25, 1.25);
    drawU(c, { k: [K.PLAYER_COL] }, { kind, x: 0, y: 0, f: 0, id: 0, hp: 1, maxhp: 1, face: 1, cd: 9, rate: 1 }, 0); return (uIcons[kind] = cv.toDataURL()); };
  K.drawMini = function (S, c, size, cam, view) {
    const s = size / W; c.clearRect(0, 0, size, size);
    const col = { 0: "#8fcf6a", 1: "#3f8f4a", 2: "#9aa3ad", 3: "#5fb3e0", 4: "#8c7f72", 5: "#f5c45c", 6: "#b6e37f" };
    if (!K._mini || K._miniVer !== S.landVer + ":" + S.dirtyN) { const m = K._mini || (K._mini = document.createElement("canvas")); m.width = W; m.height = H; const mc = m.getContext("2d"), img = mc.createImageData(W, H);
      for (let i = 0; i < W * H; i++) { let h = col[S.map.t[i]]; const o = S.own[i]; let n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
        if (o >= 0) { const q = parseInt(S.k[o].col.slice(1), 16); r = (r + (q >> 16) * 2) / 3; g = (g + ((q >> 8) & 255) * 2) / 3; b = (b + (q & 255) * 2) / 3; }
        img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
      mc.putImageData(img, 0, 0); K._miniVer = S.landVer + ":" + S.dirtyN; }
    c.imageSmoothingEnabled = false; c.drawImage(K._mini, 0, 0, size, size); K.life && K.life.drawFogMini(c, size);
    for (const u of S.units) { if (u.kind === "villager" || (K.life && !K.life.shown(S, u))) continue; c.fillStyle = u.f === 3 ? "#e0433a" : u.f === 0 ? "#fff" : S.k[u.f].roof; c.fillRect(u.x * s - 1, u.y * s - 1, u.boss ? 4 : 2, u.boss ? 4 : 2); }
    for (const b of S.bld) if ((b.type === "castle" || b.type === "lair") && (!K.life || K.life.shown(S, b))) { c.fillStyle = b.type === "lair" ? "#4a3b4f" : S.k[b.f].roof; c.fillRect(b.x * s, b.y * s, 3 * s + 1, 3 * s + 1); }
    c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.strokeRect(cam.x / K.TILE * s, cam.y / K.TILE * s, view.w / cam.z / K.TILE * s, view.h / cam.z / K.TILE * s);
  };
})();
