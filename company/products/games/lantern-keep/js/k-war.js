/* Lantern Keep — battles (Living Kingdom stage 5, 2026-12-29 Barbara: "yes do the battles next").
   Pick one soldier, a box of them or the whole army. Give them a formation (line, box, wedge, loose) and a stance
   (defensive, normal, aggressive), send them on patrol between two places, or put the archers on your walls and towers
   (longer reach, harder to hit). Catapults smash walls, towers and castles even harder. Melee fights throw sparks.
   Survival: everyone (friends and the computer kings) is on the same side against endless, ever-bigger monster waves. */
"use strict";
(function () {
  const { W, H, B, U, TILE } = K;
  const WAR = K.war = {};
  const FORT = WAR.FORT = { wall: 1, tower: 1, castle: 1, outpost: 1 };
  WAR.WALL_RANGE = 2; WAR.WALL_ARMOR = 0.6; WAR.DEF_ARMOR = 0.85; WAR.AGG_DMG = 1.1; WAR.FORT_DMG = 1.5;
  WAR.FORMS = {
    line: { name: "Line", desc: "Fighters in front, archers and mages behind, healers and catapults at the back." },
    box: { name: "Box", desc: "Fighters all round the outside, archers, mages and healers safe in the middle." },
    wedge: { name: "Wedge", desc: "A point at the front to break through the enemy." },
    loose: { name: "Loose", desc: "Spread out — splash magic, fire and boulders hit fewer of them." },
  };
  WAR.STANCES = {
    def: { name: "Defensive", desc: "Stay in place and fight only what comes close. Take 15% less damage." },
    "": { name: "Normal", desc: "Fight enemies nearby, then go back to their spot." },
    agg: { name: "Aggressive", desc: "Charge every enemy they can see, far away too. Hit 10% harder." },
  };
  // 0 = front (fighters), 1 = middle (shooters), 2 = back (healers, catapults)
  const role = u => u.hero ? (K.HERO[u.hero].shoots ? 1 : 0) : u.kind === "healer" || u.kind === "catapult" ? 2 : U[u.kind] && U[u.kind].shoots ? 1 : 0;
  const shooter = u => u.hero ? !!K.HERO[u.hero].shoots : !!(U[u.kind] && U[u.kind].shoots && U[u.kind].shoots !== 3);
  WAR.shooter = shooter;
  const troop = (u, f) => u && u.hp > 0 && u.f === f && u.kind !== "villager" && !u.type;

  // ---------------- formations ----------------
  function freeSpot(S, x, y, taken) { // the spot itself if it is open ground nobody else got, otherwise the closest one that is
    x = Math.max(1.5, Math.min(W - 1.5, x)); y = Math.max(1.5, Math.min(H - 1.5, y));
    const ok = (a, b) => { const fx = Math.floor(a), fy = Math.floor(b); if (!K.inMap(fx, fy)) return false; const i = K.idx(fx, fy); return !K.BLOCKED(S.map.t[i]) && !(S.occ && S.occ[i] && (K.get(S, S.occ[i]) || {}).type !== "wall") && !taken.some(q => Math.hypot(q.x - a, q.y - b) < 0.8); };
    let at = ok(x, y) ? { x, y } : null;
    for (let r = 0.9; r <= 6 && !at; r += 0.9) for (let a = 0, m = Math.round(r * 7); a < m && !at; a++) { const px = x + Math.cos(a * 6.283 / m) * r, py = y + Math.sin(a * 6.283 / m) * r; if (ok(px, py)) at = { x: px, y: py }; }
    at = at || { x, y }; taken.push(at); return at;
  }
  // where each unit should stand: [side, back] in rows facing the way they are going, then turned into map spots
  WAR.slots = function (S, us, tx, ty, form) {
    const n = us.length; if (!n) return [];
    let cx = 0, cy = 0; us.forEach(u => { cx += u.x; cy += u.y; }); cx /= n; cy /= n;
    let fx = tx - cx, fy = ty - cy; const d = Math.hypot(fx, fy); if (d < 0.8) { fx = 0; fy = 1; } else { fx /= d; fy /= d; }
    const px = -fy, py = fx, list = us.slice().sort((a, b) => role(a) - role(b) || a.id - b.id), loc = [];
    if (form === "wedge") { for (let r = 0; loc.length < n; r++) for (let i = 0; i <= r && loc.length < n; i++) loc.push([(i - r / 2) * 1.15, r * 0.95]); }
    else if (form === "box") { // the others in a block in the middle, fighters spread evenly round it in rings
      const g = 1.05, nf = list.filter(u => role(u) === 0).length, nb = n - nf, a = Math.ceil(Math.sqrt(nb)), inner = [];
      for (let r = 0; r < a; r++) for (let q = 0; q < a; q++) inner.push([(q - (a - 1) / 2) * g, (r - (a - 1) / 2) * g]);
      inner.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
      let left = nf, side = a ? a + 2 : Math.max(2, Math.ceil(Math.sqrt(nf)));
      while (left > 0) { const ring = [], h = (side - 1) / 2; for (let q = 0; q < side; q++) for (let r = 0; r < side; r++) if (q === 0 || r === 0 || q === side - 1 || r === side - 1) ring.push([(q - h) * g, (r - h) * g]);
        ring.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])); const take = Math.min(left, ring.length);
        for (let i = 0; i < take; i++) loc.push(ring[Math.floor(i * ring.length / take)]); left -= take; side += 2; }
      inner.slice(0, nb).forEach(c => loc.push(c)); }
    else { const gap = form === "loose" ? 1.8 : 1.0, w = n <= 6 ? n : Math.max(6, Math.ceil(Math.sqrt(n * (form === "loose" ? 2 : 3))));
      for (let i = 0; i < n; i++) { const row = Math.floor(i / w), col = i % w, len = Math.min(w, n - row * w); loc.push([(col - (len - 1) / 2) * gap, row * gap]); } }
    const depth = form === "box" ? 0 : Math.max(...loc.map(l => l[1])) / 2, taken = [];
    return list.map((u, i) => { const [sd, bk] = loc[i], b = bk - depth; return { u, ...freeSpot(S, tx + sd * px - b * fx, ty + sd * py - b * fy, taken) }; });
  };
  // spots right next to your walls and towers, closest to the castle first
  function wallSpots(S, f) {
    const home = K.get(S, S.k[f].castle), hc = home ? K.cen(home) : { x: W / 2, y: H / 2 }, out = [], seen = new Set();
    const forts = S.bld.filter(b => !b.dead && b.done && b.f === f && (b.type === "wall" || b.type === "tower")).sort((a, b) => Math.hypot(K.cen(a).x - hc.x, K.cen(a).y - hc.y) - Math.hypot(K.cen(b).x - hc.x, K.cen(b).y - hc.y));
    for (const b of forts) { const s = B[b.type].size;
      for (let y = b.y - 1; y <= b.y + s; y++) for (let x = b.x - 1; x <= b.x + s; x++) { if (!K.inMap(x, y) || seen.has(x + "," + y)) continue; seen.add(x + "," + y); const i = K.idx(x, y);
        if (K.BLOCKED(S.map.t[i]) || S.occ[i]) continue; out.push({ x: x + 0.5, y: y + 0.5, d: Math.hypot(x + 0.5 - hc.x, y + 0.5 - hc.y) }); } }
    return out;
  }
  WAR.wallSpots = wallSpots;

  // ---------------- orders (host side; friends' orders arrive here too) ----------------
  WAR.cmd = function (S, f, c) {
    const k = S.k[f];
    if (c.a === "gift") { const to = +c.to, r = String(c.r); if (!S.mp || to === f || !S.k[to] || !S.k[to].alive || !K.human(S, to) || !K.RES.includes(r)) return ""; if (k.res[r] < 100) return "You need 100 " + r + " to send.";
      k.res[r] -= 100; S.k[to].res[r] += 100; K.msg(S, k.short + " sent you 100 " + r + "!", "good", to); K.msg(S, "You sent 100 " + r + " to " + S.k[to].short + ".", "good", f); return ""; }
    const ids = Array.isArray(c.ids) ? c.ids.slice(0, 300) : null;
    let us = ids ? ids.map(i => K.get(S, +i)).filter(u => troop(u, f)) : S.units.filter(u => troop(u, f) && !u.hero);
    if (!us.length) return "Pick some troops first.";
    if (c.st !== undefined && c.st in WAR.STANCES) us.forEach(u => { u.stance = c.st; });
    const o = c.o && typeof c.o === "object" ? c.o : null; if (!o) return "";
    const form = WAR.FORMS[c.fm] ? c.fm : "line", X = v => Math.max(0, Math.min(W, +v || 0)), Y = v => Math.max(0, Math.min(H, +v || 0));
    if (o.type === "move" || o.type === "patrol") {
      for (const s of WAR.slots(S, us, X(o.x), Y(o.y), form)) s.u.order = o.type === "move" ? { type: "move", x: s.x, y: s.y } : { type: "patrol", ax: s.u.x, ay: s.u.y, bx: s.x, by: s.y, leg: 1 };
      return ""; }
    if (o.type === "attack") { const t = K.get(S, +o.tid); if (!t || t.dead || t.hp <= 0 || t.f === f) return "";
      if (t.f < 3 && S.mode === "surv") return "In survival every kingdom is on your side.";
      if (t.f < 3 && K.breakPact) K.breakPact(S, f, t.f, true); us.forEach(u => { u.order = { type: "attack", tid: t.id }; }); return ""; }
    if (o.type === "defend") { us.forEach(u => { u.order = { type: "defend" }; }); return ""; }
    if (o.type === "walls") { const sh = us.filter(shooter), spots = wallSpots(S, f);
      if (!spots.length) return "Build stone walls or towers first — archers stand next to them.";
      if (!sh.length) return "Only archers, battle mages and shooting heroes can guard the walls.";
      sh.sort((a, b) => a.id - b.id).forEach((u, i) => { const best = spots.splice(0, 1)[0] || spots[0]; if (!best) return; u.order = { type: "hold", x: best.x, y: best.y }; u.stance = "def"; });
      return ""; }
    if (o.type === "help") { // co-op: go and help the friend whose land has the most monsters in it
      let best = null, bn = 0; for (const a of S.k) { if (a.f === f || !a.alive || !(K.peace && K.peace(S, f, a.f))) continue; const cs = K.get(S, a.castle); if (!cs) continue; const cc = K.cen(cs);
        const n = S.units.filter(e => e.f === 3 && e.hp > 0 && Math.hypot(e.x - cc.x, e.y - cc.y) < 16).length + (K.human(S, a.f) ? 0.5 : 0); if (n > bn) { bn = n; best = cc; } }
      if (!best) return "No friend needs help right now.";
      for (const s of WAR.slots(S, us, best.x, best.y + 2.5, form)) { s.u.order = { type: "move", x: s.x, y: s.y }; s.u.stance = "agg"; }
      return ""; }
    return "";
  };

  // ---------------- every think (host): is this archer on a wall? ----------------
  WAR.think = function (S, u) {
    u.onWall = shooter(u) && !!K.nearestBld(S, u, b => b.f === u.f && b.done && FORT[b.type], 0.95) ? 1 : 0;
  };
  WAR.segDist = (u, o) => { const ax = o.ax, ay = o.ay, dx = o.bx - ax, dy = o.by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((u.x - ax) * dx + (u.y - ay) * dy) / L)); return Math.hypot(u.x - ax - dx * t, u.y - ay - dy * t); };

  // ---------------- survival ----------------
  WAR.survival = function (S) { S.mode = "surv"; S.waveT = 120; S.k.forEach(k => { if (k.ai) k.ai.atkCd = 1e9; }); K.msg(S, "Survival! Every kingdom is on the same side. Hold out against the monsters as long as you can.", "goal"); return S; };
  const peace0 = K.peace; K.peace = (S, a, b) => S && S.mode === "surv" && a !== b && a >= 0 && b >= 0 && a < 3 && b < 3 ? true : peace0(S, a, b);
  WAR.BEST = "lk.surv.best";
  WAR.best = () => { try { return +localStorage.getItem(WAR.BEST) || 0; } catch (e) { return 0; } };
  WAR.saveBest = n => { try { if (n > WAR.best()) { localStorage.setItem(WAR.BEST, String(n)); return true; } } catch (e) {} return false; };
  // bigger waves in survival, a boss every 5th wave, and a reward for each wave you held
  WAR.waveMul = (S, n) => S.mode === "surv" ? { many: 1 + n * 0.05, hp: 1 + n * 0.03 } : { many: 1, hp: 1 };
  WAR.waveExtra = (S, n) => S.mode === "surv" && n % 5 === 0 ? [n % 10 === 0 ? "wyrm" : "golem"] : [];
  WAR.waveDone = function (S, n) { if (S.mode !== "surv" || n < 2) return;
    const held = n - 1, gold = 40 + held * 10; S.k.forEach(k => { if (k.alive) k.res.gold += gold; });
    for (let f = 0; f < 3; f++) if (K.human(S, f) && S.k[f].alive) K.msg(S, "You held wave " + held + "! +" + gold + " gold for every kingdom." + (n % 5 === 4 ? " A boss comes with the next wave!" : ""), "good", f); };
  WAR.nextWave = (S, n) => S.mode === "surv" ? Math.max(55, 80 - n) : null;

  // ---------------- drawing ----------------
  WAR.drawU = function (c, S, u, x, y, t) {
    if (u.onWall) { c.fillStyle = "#9aa3ad"; c.strokeStyle = "#5d6670"; c.lineWidth = 1; c.beginPath(); c.rect(x - 7, y + 4, 14, 5); c.fill(); c.stroke(); c.fillStyle = "#c3cbd3"; c.fillRect(x - 7, y + 4, 4, 2); c.fillRect(x + 3, y + 4, 4, 2); }
    if (u.rank >= 3 && !u.hero) { c.strokeStyle = "rgba(255,211,77," + (0.55 + Math.sin(t * 4 + u.id) * 0.25) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 7, 10, 4, 0, 0, 7); c.stroke(); }
    if (u.f === 0 && u.stance && u.kind !== "villager") { const col = u.stance === "def" ? "#5d8fe0" : "#e0433a"; c.fillStyle = col; c.strokeStyle = "#fff"; c.lineWidth = 1.2; c.beginPath();
      if (u.stance === "def") { c.moveTo(x - 10, y - 12); c.lineTo(x - 5, y - 12); c.lineTo(x - 5, y - 8); c.lineTo(x - 7.5, y - 5.5); c.lineTo(x - 10, y - 8); } else { c.moveTo(x - 11, y - 6); c.lineTo(x - 7.5, y - 13); c.lineTo(x - 4, y - 6); } c.closePath(); c.fill(); c.stroke(); }
  };
  WAR.live = (S, ui) => { if (!ui.group || !ui.group.length) return []; const us = ui.group.map(i => K.get(S, i)).filter(u => troop(u, 0)); if (us.length !== ui.group.length) ui.group = us.map(u => u.id); return us; };
  WAR.drawSel = function (S, c, ui, t) {
    const us = WAR.live(S, ui); if (!us.length) return;
    c.lineWidth = 2;
    for (const u of us) { const o = u.order; c.strokeStyle = "#7fff8a"; c.beginPath(); c.ellipse(u.x * TILE, u.y * TILE + 7, 11, 4.5, 0, 0, 7); c.stroke();
      if (o && o.type === "patrol") { c.strokeStyle = "#ffffff99"; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(o.ax * TILE, o.ay * TILE); c.lineTo(o.bx * TILE, o.by * TILE); c.stroke(); c.setLineDash([]); }
      else if (o && (o.type === "move" || o.type === "hold") && Math.hypot(o.x - u.x, o.y - u.y) > 0.6) { c.fillStyle = "#7fff8a88"; c.beginPath(); c.arc(o.x * TILE, o.y * TILE, 3, 0, 7); c.fill(); } }
  };
  WAR.drawBox = function (c, ui, view) { const b = ui.box; if (!b) return; const d = view.d || 1; c.save(); c.setTransform(d, 0, 0, d, 0, 0);
    const x = Math.min(b.x0, b.x1), y = Math.min(b.y0, b.y1), w = Math.abs(b.x1 - b.x0), h = Math.abs(b.y1 - b.y0);
    c.fillStyle = "#7fff8a22"; c.fillRect(x, y, w, h); c.strokeStyle = "#7fff8a"; c.lineWidth = 2; c.setLineDash([6, 4]); c.strokeRect(x, y, w, h); c.restore(); };

  // ---------------- the panel for picked troops ----------------
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const fIcon = f => '<svg viewBox="0 0 24 24" width="22" height="22">' + (f === "line" ? [4, 9, 14, 19].map(x => '<circle cx="' + x + '" cy="9" r="2.2" fill="#e0433a"/><circle cx="' + x + '" cy="16" r="2.2" fill="#4f8f4a"/>').join("")
    : f === "box" ? [[5, 5], [12, 5], [19, 5], [5, 12], [19, 12], [5, 19], [12, 19], [19, 19]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#e0433a"/>').join("") + '<circle cx="12" cy="12" r="2.2" fill="#4f8f4a"/>'
    : f === "wedge" ? [[12, 4], [8, 10], [16, 10], [4, 16], [12, 16], [20, 16]].map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="' + (i < 3 ? "#e0433a" : "#4f8f4a") + '"/>').join("")
    : [[4, 5], [14, 4], [9, 12], [20, 11], [5, 19], [16, 19]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#e0433a"/>').join("")) + '</svg>';
  const sIcon = s => '<svg viewBox="0 0 24 24" width="20" height="20">' + (s === "def" ? '<path d="M5 4h14v7c0 5-4 8-7 9-3-1-7-4-7-9z" fill="#5d8fe0" stroke="#22325e" stroke-width="1.3"/>' : s === "agg" ? '<path d="M14 3h7v7l-9 9-4-4z" fill="#e0433a" stroke="#8a1f1a" stroke-width="1.2"/><path d="M4 16l4 4-2 2-4-4z" fill="#8a5a33"/>' : '<path d="M14 4l6 0 0 6-9 9-3-3z" fill="#c3cbd3" stroke="#7f8a94" stroke-width="1.2"/><path d="M5 15l4 4-2 2-4-4z" fill="#8a5a33"/>') + '</svg>';
  WAR.panel = function (S, ui) {
    const us = WAR.live(S, ui), n = us.length, kinds = {}; us.forEach(u => { const key = u.hero ? K.HERO[u.hero].name : U[u.kind].name.toLowerCase(); kinds[key] = (kinds[key] || 0) + 1; });
    const st = {}; us.forEach(u => { st[u.stance || ""] = (st[u.stance || ""] || 0) + 1; }); const cur = Object.keys(st).sort((a, b) => st[b] - st[a])[0];
    const one = n === 1 ? us[0] : null, all = S.units.filter(u => troop(u, 0) && !u.hero), sameKind = one && !one.hero ? all.filter(u => u.kind === one.kind) : [];
    let h = '<div class="grp"><h3>' + (one ? esc(one.hero ? K.HERO[one.hero].name : U[one.kind].name) + (one.rank ? ' <span class="stars">' + "★".repeat(one.rank) + '</span>' : "") : n + " troops picked") + '</h3>'
      + '<p class="sub">' + (one ? Math.round(one.hp) + " / " + Math.round(one.maxhp) + " health · hits for " + Math.round(one.dmg) + (one.rank >= 3 ? " · <b>Elite</b>" : "") + (one.onWall ? " · <b>on the wall</b> (shoots further, harder to hit)" : "") : Object.entries(kinds).map(([k2, v]) => v + " " + k2 + (v > 1 && !/s$/.test(k2) ? "s" : "")).join(", ")) + '</p>'
      + '<p class="sub tipx"><b>Tap the map</b> to march there in formation · <b>tap an enemy</b> to attack it.</p>'
      + '<h4>Formation</h4><div class="row fm">' + Object.entries(WAR.FORMS).map(([key, F]) => '<button data-act="g:fm" data-v="' + key + '" class="' + (ui.fm === key ? "on" : "") + '" title="' + esc(F.desc) + '">' + fIcon(key) + F.name + '</button>').join("") + '</div>'
      + '<h4>Stance</h4><div class="row fm">' + Object.entries(WAR.STANCES).map(([key, T2]) => '<button data-act="g:st" data-v="' + key + '" class="' + (cur === key ? "on" : "") + '" title="' + esc(T2.desc) + '">' + sIcon(key) + T2.name + '</button>').join("") + '</div><p class="sub tipx">' + esc(WAR.STANCES[cur].desc) + '</p>'
      + '<h4>Orders</h4><div class="row"><button data-act="g:patrol" title="Walk back and forth between here and a place you tap, fighting anything on the way">Patrol…</button><button data-act="g:walls" title="Archers, battle mages and shooting heroes stand next to your walls and towers: 2 tiles more reach and 40% less damage">Man the walls</button><button data-act="g:defend">Defend home</button>'
      + (S.mode === "surv" || S.mp ? '<button data-act="g:help" title="March to the friend whose land has the most monsters">Help a friend</button>' : "") + '</div>'
      + '<div class="row">' + (one && sameKind.length > 1 ? '<button data-act="g:kind">Pick all ' + sameKind.length + ' ' + esc(U[one.kind].name.toLowerCase()) + 's</button>' : "") + (all.length > n ? '<button data-act="g:all">Pick the whole army (' + all.length + ')</button>' : "") + '<button data-act="g:drop">Done</button></div>'
      + '<p class="sub tipx">Tip: drag a box with <b>Pick troops</b> (or hold Shift and drag). G picks the whole army.</p></div>';
    return h;
  };
  WAR.act = function (a, d, ui) {
    const S = K.ui.state(), run = K.ui.run, ids = WAR.live(S, ui).map(u => u.id), toast = K.ui.toast;
    const say = r => { if (r) toast(r, "bad"); };
    if (a === "fm") { ui.fm = d.v; try { localStorage.setItem("lk.fm", d.v); } catch (e) {} }
    else if (a === "st") { run({ a: "grp", ids, st: d.v }); ids.forEach(i => { const u = K.get(S, i); if (u) u.stance = d.v; }); }
    else if (a === "patrol") { ui.mode = { kind: "patrol", who: "grp" }; K.ui.hint(); }
    else if (a === "walls") { const r = run({ a: "grp", ids, o: { type: "walls" } }); say(r); if (!r && !K.net.guest) { const n = ids.map(i => K.get(S, i)).filter(u => u && shooter(u)).length; toast(n + " on the walls!", "good"); } }
    else if (a === "defend") { run({ a: "grp", ids, o: { type: "defend" } }); toast("Back home to defend.", ""); }
    else if (a === "help") { say(run({ a: "grp", ids, fm: ui.fm, o: { type: "help" } })); }
    else if (a === "kind") { const one = K.get(S, ids[0]); if (one) ui.group = S.units.filter(u => troop(u, 0) && u.kind === one.kind && !u.hero).map(u => u.id); }
    else if (a === "all") WAR.pickAll(S, ui);
    else if (a === "drop") { ui.group = []; ui.mode = null; K.ui.hint(); }
  };
  WAR.pickAll = (S, ui) => { ui.group = S.units.filter(u => troop(u, 0) && !u.hero).map(u => u.id); ui.sel = 0; return ui.group.length; };
  WAR.boxPick = function (S, ui, a, b) { // a, b: map points
    const x0 = Math.min(a.x, b.x) - 0.3, x1 = Math.max(a.x, b.x) + 0.3, y0 = Math.min(a.y, b.y) - 0.3, y1 = Math.max(a.y, b.y) + 0.6;
    ui.group = S.units.filter(u => troop(u, 0) && u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1).map(u => u.id); ui.sel = 0; return ui.group.length;
  };
  // the group was tapped somewhere: march there, attack it, or (patrol mode) walk back and forth
  WAR.tapGroup = function (S, ui, w, o) {
    const ids = WAR.live(S, ui).map(u => u.id); if (!ids.length) return false; const run = K.ui.run;
    if (ui.mode && ui.mode.kind === "patrol") { run({ a: "grp", ids, fm: ui.fm, o: { type: "patrol", x: w.x, y: w.y } }); ui.mode = null; K.ui.hint(); ui.target = { x: w.x, y: w.y, until: Date.now() + 1200 }; K.ui.toast("On patrol!", "good"); return true; }
    if (o && o.f !== 0 && (o.type || o.hp > 0)) { const r = run({ a: "grp", ids, o: { type: "attack", tid: o.id } }); if (r) { K.ui.toast(r, "bad"); return true; } ui.target = { x: o.type ? K.cen(o).x : o.x, y: o.type ? K.cen(o).y : o.y, until: Date.now() + 1500 }; K.sfx && K.sfx("click"); return true; }
    if (o) return false;   // tapped something of our own: pick it instead
    run({ a: "grp", ids, fm: ui.fm, o: { type: "move", x: w.x, y: w.y } }); ui.target = { x: w.x, y: w.y, until: Date.now() + 1200 }; K.sfx && K.sfx("click"); return true;
  };
})();
