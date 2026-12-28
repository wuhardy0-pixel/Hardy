/* Lantern Keep — Kingdom: the map, land ownership and path finding. */
"use strict";
(function () {
  const { W, H, T } = K;
  K.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const idx = (x, y) => y * W + x; K.idx = idx;
  K.inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  function noise(r, cell) {
    const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, g = [];
    for (let i = 0; i < gw * gh; i++) g.push(r());
    const sm = t => t * t * (3 - 2 * t);
    return (x, y) => { const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const v = (i, j) => g[(y0 + j) * gw + (x0 + i)];
      return (v(0, 0) * (1 - tx) + v(1, 0) * tx) * (1 - ty) + (v(0, 1) * (1 - tx) + v(1, 1) * tx) * ty; };
  }
  // the three kingdoms: you in the south-west, rivals in the north-west and north-east; rich wild land in the south-east
  K.HOMES = [[13, 66], [13, 13], [66, 13]];
  K.LAIRS = [[40, 40], [65, 65], [40, 9], [9, 40]];

  K.makeMap = function (seed) {
    const r = K.rng(seed), e1 = noise(r, 11), e2 = noise(r, 5), m1 = noise(r, 9), m2 = noise(r, 4);
    const t = new Uint8Array(W * H), amt = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = e1(x, y) * 0.7 + e2(x, y) * 0.3, m = m1(x, y) * 0.65 + m2(x, y) * 0.35;
      let v = T.GRASS;
      if (e > 0.74) v = T.MOUNT; else if (e < 0.2) v = T.WATER;
      else if (m > 0.6) v = T.FOREST; else if (m < 0.3 && r() < 0.5) v = T.MEADOW;
      else if (e > 0.64 && r() < 0.45) v = T.ROCK;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) v = T.MOUNT;
      t[idx(x, y)] = v;
    }
    const set = (x, y, v) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) t[idx(x, y)] = v; };
    const blob = (cx, cy, rad, v, p) => { for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad && r() < (p || 1)) set(x, y, v); };
    // scattered gold and rock in the wild
    for (let i = 0; i < 26; i++) { const x = 4 + Math.floor(r() * (W - 8)), y = 4 + Math.floor(r() * (H - 8)); blob(x, y, 1, r() < 0.35 ? T.GOLD : T.ROCK, 0.8); }
    // paths so everyone can reach everyone: castles ↔ centre, castles ↔ each other, lairs ↔ centre
    const carve = (a, b) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); let wob = 0;
      for (let i = 0; i <= n; i++) { wob += (r() - 0.5) * 0.6; wob *= 0.9; const x = Math.round(a[0] + (b[0] - a[0]) * i / n + wob), y = Math.round(a[1] + (b[1] - a[1]) * i / n - wob);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = idx(Math.max(1, Math.min(W - 2, x + dx)), Math.max(1, Math.min(H - 2, y + dy))); if (K.BLOCKED(t[k])) t[k] = T.GRASS; } } };
    K.HOMES.forEach(h => { carve(h, [40, 40]); }); carve(K.HOMES[0], K.HOMES[1]); carve(K.HOMES[1], K.HOMES[2]); carve(K.HOMES[0], [65, 65]); carve(K.HOMES[2], [65, 65]);
    K.LAIRS.forEach(l => carve(l, [40, 40]));
    // every home gets the same good start: clear ground, a forest, rocks, a meadow and gold close by
    K.HOMES.forEach(([hx, hy], k) => {
      blob(hx, hy, 5, T.GRASS);
      const ang = r() * Math.PI * 2, at = (a, d) => [Math.round(hx + Math.cos(ang + a) * d), Math.round(hy + Math.sin(ang + a) * d)];
      let p = at(0, 8); blob(p[0], p[1], 3, T.FOREST, 0.85); p = at(1.4, 9); blob(p[0], p[1], 2, T.FOREST, 0.9);
      p = at(2.6, 8); blob(p[0], p[1], 2, T.ROCK, 0.85);
      p = at(3.8, 7); blob(p[0], p[1], 2, T.MEADOW, 1);
      p = at(5, 9); blob(p[0], p[1], 1, T.GOLD, 1);
      blob(hx, hy, 3, T.GRASS);
    });
    // the rich south-east: lots of gold to fight over
    for (let i = 0; i < 5; i++) blob(52 + Math.floor(r() * 22), 52 + Math.floor(r() * 22), 1, T.GOLD, 0.9);
    K.LAIRS.forEach(([x, y]) => blob(x, y, 2, T.GRASS));
    for (let i = 0; i < W * H; i++) amt[i] = K.DEPOSIT[t[i]] || 0;
    return { t, amt };
  };

  // ---- land: each tile belongs to the kingdom whose building claims it most strongly ----
  K.claimLand = function (S) {
    const own = S.own || (S.own = new Int8Array(W * H)), best = new Float32Array(W * H);
    own.fill(-1); best.fill(9);
    for (const b of S.bld) {
      if (b.dead || b.f > 2 || !S.k[b.f].alive) continue;
      const D = K.B[b.type], rad = D.claim, cx = b.x + D.size / 2, cy = b.y + D.size / 2;
      for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
        if (!K.inMap(x, y)) continue; const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rad; if (d > 1) continue;
        const i = idx(x, y); if (d < best[i]) { best[i] = d; own[i] = b.f; }
      }
    }
    S.landN = [0, 0, 0]; for (let i = 0; i < W * H; i++) if (own[i] >= 0) S.landN[own[i]]++;
    S.landVer = (S.landVer || 0) + 1;
  };

  // ---- path finding (A*, 8 directions, no corner cutting) ----
  const g = new Float32Array(W * H), came = new Int32Array(W * H), seen = new Int32Array(W * H); let stamp = 0;
  K.path = function (S, sx, sy, tx, ty) {
    sx = Math.max(0, Math.min(W - 1, Math.floor(sx))); sy = Math.max(0, Math.min(H - 1, Math.floor(sy)));
    tx = Math.max(0, Math.min(W - 1, Math.floor(tx))); ty = Math.max(0, Math.min(H - 1, Math.floor(ty)));
    const t = S.map.t, start = idx(sx, sy), goal = idx(tx, ty); stamp++;
    const heap = [], push = (i, f) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, rr = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top[1]; };
    const h = i => { const dx = Math.abs(i % W - tx), dy = Math.abs(((i / W) | 0) - ty); return dx + dy - 0.59 * Math.min(dx, dy); };
    g[start] = 0; seen[start] = stamp; came[start] = -1; push(start, h(start));
    let best = start, bestH = h(start), steps = 0;
    while (heap.length && steps++ < 6000) {
      const c = pop(); if (c === goal) { best = c; break; }
      const cx = c % W, cy = (c / W) | 0, hc = h(c); if (hc < bestH) { bestH = hc; best = c; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (!K.inMap(nx, ny)) continue;
        const n = idx(nx, ny); if (K.BLOCKED(t[n]) && n !== goal) continue;
        if (dx && dy && (K.BLOCKED(t[idx(cx + dx, cy)]) || K.BLOCKED(t[idx(cx, cy + dy)]))) continue;
        const ng = g[c] + (dx && dy ? 1.414 : 1) * (t[n] === T.FOREST ? 1.3 : 1);
        if (seen[n] !== stamp || ng < g[n]) { seen[n] = stamp; g[n] = ng; came[n] = c; push(n, ng + h(n)); }
      }
    }
    const out = []; let c = best; while (c !== -1 && c !== start) { out.push([c % W + 0.5, ((c / W) | 0) + 0.5]); c = came[c]; }
    out.reverse(); return out;
  };
})();
