/* Lantern Keep — playing with friends (2026-12-29 Barbara: "also make lantern keep multiplayer").
   One player HOSTS: their browser runs the whole game. Up to two friends JOIN with a 4-letter code and each takes over
   one of the rival kingdoms (the computer plays any empty one, and takes it back if a friend leaves).
   The host sends a picture of the game (a snapshot) about 5 times a second through the website (/api/saves/keep/room/…);
   friends draw it and send their orders back (build here, train that…), which the host's game carries out with K.cmd.
   A friend sees the world turned round so that their own kingdom is "number 0" — then all the normal buttons just work. */
"use strict";
(function () {
  const API = "/api/saves/keep/room/", $ = id => document.getElementById(id), B = K.B;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NAME = "lk.name", SEAT = "lk.seat";
  const post = async (path, body, opts) => { const r = await fetch(API + path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", ...(opts && opts.headers || {}) }, body: opts && opts.raw ? body : JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok) { const er = new Error(j.error || "Could not reach the game server."); er.gone = j.gone; er.status = r.status; throw er; } return j; };
  const N = K.net = { host: false, guest: false, code: "", token: "", seat: 0, seats: [], out: [], name: "" };
  const myName = () => { try { return localStorage.getItem(NAME) || ""; } catch (e) { return ""; } };

  // ---------------- menu on the title screen ----------------
  N.menu = function () {
    const ui = K.ui; const params = new URLSearchParams(location.search); const code = (params.get("join") || "").toUpperCase();
    ui.modal('<h2>Play with friends</h2><p class="sub">One person hosts the game. Friends join with the code and each rules one of the rival kingdoms. The computer plays any kingdom nobody takes.</p>'
      + '<label class="fld">Your name <input id="nmIn" maxlength="16" value="' + esc(myName()) + '" placeholder="e.g. Hardy"></label>'
      + '<h4>Host a game</h4><label class="fld chk"><input type="checkbox" id="survIn"> <b>Survive together</b> — everyone on the same side against endless monsters</label><div class="row">' + Object.entries(K.DIFF).map(([k, d]) => '<button data-host="' + k + '">' + d.name + '</button>').join("") + '</div>'
      + '<h4>Join a friend</h4><div class="row"><input id="codeIn" maxlength="4" placeholder="CODE" value="' + esc(code) + '" style="text-transform:uppercase;width:7em;font-size:20px;letter-spacing:3px;text-align:center"><button class="primary" id="joinGo">Join</button></div><p class="sub" id="netErr"></p>',
      [["Back", ui.close]]);
    const nm = () => { const v = ($("nmIn").value || "").trim().slice(0, 16); try { localStorage.setItem(NAME, v); } catch (e) {} return v; };
    document.querySelectorAll("[data-host]").forEach(b => b.onclick = () => hostGame(b.dataset.host, nm(), $("survIn") && $("survIn").checked).catch(e => { $("netErr").textContent = e.message; }));
    $("joinGo").onclick = () => joinGame($("codeIn").value, nm()).catch(e => { $("netErr").textContent = e.message; });
    $("codeIn").onkeydown = e => { if (e.key === "Enter") $("joinGo").click(); };
  };

  // ---------------- host ----------------
  async function hostGame(diff, name, surv) {
    const r = await post("new", { name }); N.host = true; N.guest = false; N.code = r.code; N.token = r.token; N.name = r.name; N.seats = []; N.known = {};
    const S = K.newGame(diff); S.mp = true; if (surv && K.war) K.war.survival(S); S.k[0].name = r.name + "'s kingdom"; S.k[0].short = r.name;
    K.ui.close(); K.ui.start(S); S.paused = true; roomBar(); hostLoop(); lobby(true);
  }
  function hostLoop() {
    clearTimeout(N.timer); if (!N.host) return;
    const S = K.ui.state(); if (!S || !S.mp) return;
    N.timer = setTimeout(hostLoop, 200);
    if (N.busy) return; N.busy = true;
    const json = JSON.stringify(snapshot(S));
    pack(json).then(([body, gz]) => fetch(API + "host?code=" + N.code + "&token=" + encodeURIComponent(N.token), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/octet-stream", "X-Gz": gz ? "1" : "0" }, body }))
      .then(r => r.json().then(j => [r.ok, j])).then(([ok, j]) => { N.busy = false; N.fails = 0; if (!ok) { if (j.error) gone(j.error); return; }
        seatsChanged(S, j.seats || []); for (const it of j.cmds || []) { const k = S.k[it.seat]; if (k && k.human) { const err = K.cmd(S, it.seat, it.c); if (err && it.c.a !== "chat") K.msg(S, err, "bad", it.seat); } } })
      .catch(() => { N.busy = false; if (++N.fails === 25) K.ui.toast("Can't reach the game server — your friends may not see the game. Still trying…", "warn"); });
  }
  async function pack(json) { // gzip the snapshot (much smaller) when the browser can
    if (typeof CompressionStream === "undefined") return [json, false];
    try { const s = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip")); return [await new Response(s).arrayBuffer(), true]; } catch (e) { return [json, false]; }
  }
  function seatsChanged(S, seats) {
    N.seats = seats;
    for (const f of [1, 2]) { const st = seats.find(x => x.seat === f && x.online), k = S.k[f];
      if (st && !k.human) { k.human = st.name; k.name = st.name + "'s kingdom"; k.short = st.name; k.armyOrder = k.armyOrder || { type: "defend" };
        K.msg(S, st.name + " joined and now rules the " + (f === 1 ? "blue" : "red") + " kingdom!", "good"); }
      else if (!st && k.human) { K.msg(S, k.human + " left. The computer rules their kingdom again.", "warn"); k.human = null; const R = K.RIVALS[f - 1]; k.name = R.name; k.short = R.short; }
    }
    if ($("modal").classList.contains("on") && $("lobbyList")) lobbyList();
  }
  // what friends need to draw the game and use the buttons
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  function snapshot(S) {
    const fx = S.fx.filter(e => !e.sent && e.t < 0.3); fx.forEach(e => { e.sent = 1; });
    let map = ""; const t = S.map.t; if (!N.mapStr || N.mapN !== (S.dirtyN || 0)) { N.mapStr = Array.from(t).join(""); N.mapN = S.dirtyN || 0; } map = N.mapStr;
    return { t: r1(S.time), calm: !!S.calm, wn: S.waveN, wt: r1(S.waveT), sp: S.speed, pz: !!S.paused, over: S.over, diff: S.diff, nid: S.nextId, map, landN: S.landN, lairs: S.stats.lairs, kills: S.stats.kills,
      k: S.k.map(k => ({ f: k.f, name: k.name, short: k.short, col: k.col, roof: k.roof, style: k.human || k.f === 0 ? "player" : k.style, alive: k.alive, human: !!k.human || k.f === 0, res: Object.fromEntries(Object.entries(k.res).map(([a, b]) => [a, r1(b)])),
        rate: (k.real || k.rate) && Object.fromEntries(Object.entries(k.real || k.rate).map(([a, b]) => [a, r2(b)])), pop: k.pop, cap: k.cap, idle: k.idle, pcd: k.pcd, hornT: r1(k.hornT || 0), hornCd: r1(k.hornCd || 0), castle: k.castle, armyOrder: k.armyOrder, fallen: k.fallen, stage: k.stage || 0, arts: k.arts, heroes: k.heroes, look: k.look, bossKills: k.bossKills, kcd: k.kcd, eq: k.eq, merch: k.merch, pet: k.pet, luckT: k.luckT, seedT: k.seedT, fest: k.fest, festS: k.festS, wq: k.wq,
        st: k.st && (k.human || k.f === 0) ? { mood: k.st.mood, rep: k.st.rep, tax: k.st.tax, loy: k.st.loy, court: k.st.court.map(c => ({ ...c, x: undefined })), flags: { company: k.st.flags.company, shrine: k.st.flags.shrine, council: k.st.flags.council }, spies: k.st.spies, ops: k.st.ops, captured: k.st.captured, intel: k.st.intel, biz: k.st.biz, bizGold: k.st.bizGold, loan: k.st.loan, lent: k.st.lent, contracts: k.st.contracts, mystery: k.st.mystery ? 1 : 0, exps: k.st.exps, items: k.st.items, spyWins: k.st.spyWins } : undefined })),
      prices: S.prices, mode: S.mode, fun: K.fun && K.fun.pack(S), sites: S.sites, spots: S.spots, trail: (!N.trailT || Date.now() - N.trailT > 3000) && K.life ? (N.trailT = Date.now(), K.life.pack(S.trail, 4)) : undefined,
      chron: (S.chron || []).slice(-60), chars: (S.chars || []).filter(c => c.f < 3 && c.f >= 0 && (c.notes.length || c.role === "advisor")).slice(-40).map(c => ({ id: c.id, f: c.f, role: c.role, name: c.name, opinion: c.opinion, notes: c.notes.slice(-1), alive: c.alive })),
      crisis: S.crisis ? { id: S.crisis.id, t: r1(S.crisis.t) } : null, pact: S.pact, routes: S.routes, truceT: S.truceT, crisesDone: S.crisesDone,
      b: S.bld.map(b => ({ id: b.id, f: b.f, type: b.type, x: b.x, y: b.y, hp: Math.round(b.hp), maxhp: Math.round(b.maxhp), done: b.done, prog: r1(b.prog), q: b.q.map(q => ({ kind: q.kind, t: r1(q.t) })), workers: b.workers, want: b.want, lvl: b.lvl, up: b.up ? r1(b.up) : 0, god: b.god, vname: b.vname, noRes: b.noRes ? r1(b.noRes) : 0, fl: b.flooded ? 1 : 0 })),
      u: S.units.filter(u => u.hp > 0).map(u => { const o = { i: u.id, f: u.f, k: u.kind, x: r2(u.x), y: r2(u.y), h: Math.round(u.hp), m: Math.round(u.maxhp) };
        if (u.hero) { o.hero = u.hero; o.lvl = u.lvl; o.xp = Math.round(u.xp); o.pcd = r1(u.pcd); } if (u.rank) o.r = u.rank; if (u.working) o.w = 1; if (u.carry) o.c = u.carry; if (u.job) o.j = u.job;
        if (u.face < 0) o.fc = -1; if (u.goal || u.path || u.walking) o.mv = 1; if (u.swing > 0) o.s = 1; if (u.hitT > 0) o.ht = 1; if (u.boss) o.boss = 1; if (u.fly) o.fly = 1; if (u.order && u.f < 3) o.o = u.order; if (u.cd) o.cd = r1(u.cd); if (u.stun > 0) o.st = 1; if (u.stance) o.sn = u.stance; if (u.onWall) o.ow = 1; if (u.general) o.gen = u.general; else if (u.named) o.nm = u.named; return o; }),
      s: S.shots.map(s => [s.kind, r2(s.x), r2(s.y), r2(s.tx), r2(s.ty)]),
      fx: fx.map(e => ({ kind: e.kind, x: r2(e.x), y: r2(e.y), life: e.life, r: e.r, text: e.text, res: e.res, f: e.f })),
      msgs: S.msgs.slice(-20).map(m => ({ n: m.n, text: m.text, kind: m.kind, f: m.f })) };
  }

  // ---------------- friend (guest) ----------------
  async function joinGame(code, name) {
    code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4); if (code.length !== 4) throw new Error("Type the 4-letter code from your friend.");
    let old = ""; try { const s = JSON.parse(sessionStorage.getItem(SEAT) || "null"); if (s && s.code === code) old = s.token; } catch (e) {}
    const r = await post("join", { code, name, token: old });
    N.guest = true; N.host = false; N.code = code; N.token = r.token; N.seat = r.seat; N.name = r.name; N.v = 0; N.seen = 0; N.S = null; N.out = []; N.started = false;
    try { sessionStorage.setItem(SEAT, JSON.stringify({ code, token: r.token })); } catch (e) {}
    $("netErr") && ($("netErr").textContent = "Joining " + r.host + "'s game…"); guestLoop();
  }
  N.send = c => { const me = N.seat, sw = t => t === me ? 0 : t === 0 ? me : t; if (c && c.a === "spy" && c.t !== undefined) c = { ...c, t: sw(+c.t) }; if (c && c.a === "gift") c = { ...c, to: sw(+c.to) }; if (c && c.a === "king" && c.t !== undefined) c = { ...c, t: sw(+c.t) }; N.out.push(c); }; // kingdom numbers are turned round on a friend's screen
  function guestLoop() {
    clearTimeout(N.timer); if (!N.guest) return; N.timer = setTimeout(guestLoop, 200);
    if (N.busy) return; N.busy = true; const cmds = N.out.splice(0, 40);
    post("guest", { code: N.code, token: N.token, v: N.v || 0, cmds }).then(j => { N.busy = false; N.fails = 0; N.seats = j.seats || []; N.hostName = j.host; N.hostOn = j.host_online;
        if (j.snap) { N.v = j.v; apply(j.snap); } if ($("lobbyList")) lobbyList(); })
      .catch(e => { N.busy = false; N.out.unshift(...cmds.filter(c => c.a !== "chat")); if (e.gone) return gone(e.message); if (++N.fails === 25) K.ui.toast("Can't reach the game server. Still trying…", "warn"); });
  }
  // turn the host's world round so this friend's kingdom is number 0
  function apply(sn) {
    const me = N.seat, m = f => f === me ? 0 : f === 0 ? me : f;
    let S = N.S; const first = !S;
    if (first) { S = N.S = { v: 1, mp: true, guest: true, map: { t: new Uint8Array(K.W * K.H), amt: new Float32Array(K.W * K.H) }, bld: [], units: [], shots: [], fx: [], msgs: [], goals: {}, stats: { lairs: 0, kills: 0, waves: 0, lost: 0 }, dirtyTiles: [], k: [] }; }
    // map: tiles that changed get redrawn
    const t = S.map.t, a = S.map.amt; for (let i = 0; i < t.length; i++) { const v = sn.map.charCodeAt(i) - 48; if (t[i] !== v) { t[i] = v; a[i] = K.DEPOSIT[v] ? 1 : 0; if (!first) S.dirtyTiles.push(i); } }
    S.time = sn.t; S.calm = !!sn.calm; S.waveN = sn.wn; S.waveT = sn.wt; S.speed = sn.sp; S.paused = sn.pz; S.diff = sn.diff; S.nextId = sn.nid; S.stats.lairs = sn.lairs; S.stats.kills = sn.kills; S.stats.waves = sn.wn - 1;
    S.over = sn.over ? { ...sn.over, win: sn.over.winner === me } : null;
    S.k = []; for (const k of sn.k) S.k[m(k.f)] = { ...k, f: m(k.f), rate: k.rate || {}, pcd: k.pcd || {}, starve: 0, growT: 0 };
    S.landN = [0, 1, 2, 3].map(f => (sn.landN || [])[m(f)] || 0);
    S.bld = sn.b.map(b => ({ ...b, f: b.f >= 0 && b.f < 3 ? m(b.f) : b.f, cd: 0, flooded: b.fl }));
    const mf = f => f === undefined || f === null || f < 0 || f > 2 ? f : m(f);
    K.fun && K.fun.unpack(S, sn.fun); S.prices = sn.prices; S.mode = sn.mode; if (sn.trail && K.life) S.trail = K.life.unpack(sn.trail, 4); S.spots = (sn.spots || []).map(z => ({ ...z, done: z.done ? m(z.done - 1) + 1 : 0 })); S.sites = (sn.sites || []).map(z => ({ ...z, cleared: z.cleared ? m(z.cleared - 1) + 1 : 0 })); const st0 = S.k[0] && S.k[0].st; if (st0) { // kingdom numbers inside the friend's court info are turned round too
      if (st0.intel) { const o = {}; for (const key in st0.intel) o[mf(+key)] = st0.intel[key]; st0.intel = o; } (st0.ops || []).forEach(o => { o.tf = mf(o.tf); }); (st0.captured || []).forEach(c => { c.by = mf(c.by); }); (st0.lent || []).forEach(l => { l.to = mf(l.to); }); (st0.spies || []).forEach(sp => { if (sp.tf !== undefined) sp.tf = mf(sp.tf); }); }
    S.chron = (sn.chron || []).map(e => ({ ...e, f: mf(e.f) })); S.chars = (sn.chars || []).map(c => ({ ...c, f: mf(c.f) })); S.crisis = sn.crisis; S.truceT = sn.truceT; S.crisesDone = sn.crisesDone || [];
    const rk = o => { const r = {}; for (const key in o || {}) { const [a, b] = key.split("-").map(Number), x = mf(a), y = mf(b); r[x < y ? x + "-" + y : y + "-" + x] = o[key]; } return r; }; S.pact = rk(sn.pact); S.routes = rk(sn.routes);
    const old = new Map(S.units.map(u => [u.id, u]));
    S.units = sn.u.map(o => { const p = old.get(o.i), u = { id: o.i, f: o.f >= 0 && o.f < 3 ? m(o.f) : o.f, kind: o.k, hp: o.h, maxhp: o.m, hero: o.hero, lvl: o.lvl, xp: o.xp, pcd: o.pcd, rank: o.r || 0, working: !!o.w, carry: o.c || null, job: o.j || 0,
        face: o.fc || 1, goal: o.mv ? {} : null, path: null, swing: o.s ? 0.2 : 0, hitT: o.ht ? 0.15 : 0, boss: o.boss, fly: o.fly, order: o.o, cd: o.cd || 0, rate: 1, stun: o.st ? 1 : 0, general: o.gen, named: o.nm, stance: o.sn || "", onWall: o.ow || 0 };
      const D = (u.hero ? K.HERO[u.hero] : K.U[u.kind] || K.M[u.kind]) || {}; u.dmg = D.dmg; u.range = D.range; u.speed = D.speed; u.armor = D.armor;
      if (p) { u.x = p.x; u.y = p.y; } else { u.x = o.x; u.y = o.y; } u.nx = o.x; u.ny = o.y; u.lerp = 0; return u; });
    S.shots = sn.s.map(([kind, x, y, tx, ty]) => ({ kind, x, y, tx, ty, sp: kind === "rock" ? 7 : kind === "fire" ? 8 : 12 }));
    for (const e of sn.fx) { if (e.kind === "txt" && m(e.f) !== 0) continue; S.fx.push({ ...e, f: e.f >= 0 ? m(e.f) : e.f, t: 0 }); }
    for (const g of sn.msgs) { if (g.n <= (N.seen || 0)) continue; N.seen = g.n; if (first) continue; if (g.f === undefined || g.f === null || g.f === me) { K.ui.toast(g.text, g.kind); if (g.kind === "warn") K.sfx && K.sfx("horn"); } }
    S.idMap = null; K.claimLand(S); K.occRefresh(S);
    if (first) { K.ui.close(); K.ui.start(S); roomBar(); K.ui.toast("You joined " + (N.hostName || "your friend") + "'s game! You rule the " + (me === 1 ? "blue" : "red") + " kingdom.", "goal"); }
  }
  N.step = function (S, dt) { // between snapshots: glide the units and shots, age the effects
    for (const u of S.units) { if (u.nx === undefined) continue; u.lerp = Math.min(1, u.lerp + dt / 0.2); u.x += (u.nx - u.x) * u.lerp; u.y += (u.ny - u.y) * u.lerp; if (u.hitT) u.hitT = Math.max(0, u.hitT - dt); if (u.swing) u.swing = Math.max(0, u.swing - dt); }
    for (const s of S.shots) { const d = Math.hypot(s.tx - s.x, s.ty - s.y), mv = s.sp * dt; if (d > mv) { s.x += (s.tx - s.x) / d * mv; s.y += (s.ty - s.y) / d * mv; } }
    S.fx = S.fx.filter(e => (e.t += dt) < e.life);
  };

  // ---------------- room bar, lobby, chat ----------------
  function roomBar() {
    let b = $("roomBtn"); if (!b) { b = document.createElement("button"); b.id = "roomBtn"; b.title = "Friends in this game"; const tb = document.querySelector(".tb"); tb.insertBefore(b, tb.firstChild); b.onclick = () => lobby(false); }
    b.hidden = false; b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-4px"><circle cx="8" cy="8" r="3.4" fill="#f5c45c"/><circle cx="16.5" cy="9" r="3" fill="#8fb8ff"/><path d="M2 20c0-4 3-6.5 6-6.5s6 2.5 6 6.5z" fill="#f5c45c"/><path d="M11 20c.4-3.6 2.8-5.6 5.5-5.6S22 16.4 22 20z" fill="#8fb8ff"/></svg> ' + N.code;
    document.body.classList.toggle("lk-guest", N.guest);
  }
  function lobbyList() {
    const S = K.ui.state(), el = $("lobbyList"); if (!el || !S) return;
    const rows = [0, 1, 2].map(f => { const k = S.k[f], who = N.host ? (f === 0 ? N.name + " (you, host)" : k.human ? k.human : "Computer") : (f === 0 ? N.name + " (you)" : f === N.seat ? (N.hostName || k.short) + " (host)" : k.human ? k.short : "Computer");
      return '<li><i class="dot" style="background:' + k.col + '"></i><b>' + esc(who) + '</b>' + (k.alive ? "" : " <em>(fallen)</em>") + '</li>'; }).join("");
    el.innerHTML = rows;
  }
  function lobby(starting) {
    const ui = K.ui, link = location.origin + location.pathname + "?join=" + N.code;
    ui.modal('<h2>' + (starting ? "Your game is ready!" : "Playing with friends") + '</h2>'
      + '<p>Game code: <b class="code">' + N.code + '</b></p><p class="sub">Friends open Lantern Keep, press <b>Play with friends</b> and type the code — or send them this link: <input class="lnk" readonly value="' + esc(link) + '" onclick="this.select()"></p>'
      + '<h4>Kings in this game</h4><ul class="kings" id="lobbyList"></ul>'
      + '<h4>Quick messages</h4><div class="chat">' + K.CHAT.map((t, i) => '<button data-chat="' + i + '">' + esc(t) + '</button>').join("") + '</div>',
      (starting ? [] : [["Leave the game", () => { if (confirm(N.host ? "Stop hosting? The game ends for your friends too." : "Leave this game?")) { N.leave(); ui.close(); ui.title(); } }]]).concat([[starting ? "Start playing!" : "Back to the game", () => { ui.close(); const S = ui.state(); if (N.host && S) S.paused = false; }]]));
    lobbyList();
    document.querySelectorAll("[data-chat]").forEach(b => b.onclick = () => { const c = { a: "chat", i: +b.dataset.chat }; if (N.guest) N.send(c); else K.cmd(ui.state(), 0, c); K.sfx && K.sfx("click"); });
  }
  function gone(text) { const was = N.guest || N.host; N.leave(true); if (!was) return; K.ui.modal('<h2>The game has ended</h2><p>' + esc(text) + '</p>', [["Title screen", () => { K.ui.close(); K.ui.title(); }]]); }
  N.leave = function (quiet) {
    clearTimeout(N.timer); if ((N.host || N.guest) && !quiet) post("leave", { code: N.code, token: N.token }).catch(() => {});
    if (N.guest) try { sessionStorage.removeItem(SEAT); } catch (e) {}
    N.host = N.guest = false; N.code = ""; N.S = null; const b = $("roomBtn"); if (b) b.hidden = true; document.body.classList.remove("lk-guest");
  };
  addEventListener("pagehide", () => { if (N.host || N.guest) { const body = JSON.stringify({ code: N.code, token: N.token }); if (N.host && navigator.sendBeacon) navigator.sendBeacon(API + "leave", new Blob([body], { type: "application/json" })); } });
  // a ?join=CODE link opens the join box straight away
  addEventListener("DOMContentLoaded", () => { if (new URLSearchParams(location.search).get("join")) setTimeout(() => N.menu(), 300); });
})();
