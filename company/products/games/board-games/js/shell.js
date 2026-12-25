/* Board Games shell: menu, mode picker, status line, end banner, rules box, sounds.
   Each game file calls BG.add({...}); see README.md for the contract. */
(function () {
  const $ = (id) => document.getElementById(id);
  const games = [];
  let cur = null;        // {game, mode, level, inst}
  let pick = { mode: "cpu", level: 2 };

  // tiny sound kit (goes through the page's mute button automatically)
  let ac = null;
  function tone(f, d, type, vol, when) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  const SOUNDS = {
    click: () => tone(660, 0.06, "triangle", 0.08),
    move: () => tone(420, 0.09, "triangle", 0.12),
    drop: () => { tone(300, 0.08, "sine", 0.14); tone(200, 0.12, "sine", 0.1, 0.06); },
    hit: () => { tone(160, 0.25, "sawtooth", 0.12); tone(90, 0.3, "square", 0.08, 0.05); },
    miss: () => tone(900, 0.15, "sine", 0.06),
    coin: () => { tone(988, 0.08, "square", 0.06); tone(1319, 0.2, "square", 0.06, 0.08); },
    bad: () => tone(180, 0.3, "triangle", 0.12),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "triangle", 0.12, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.25, "triangle", 0.1, i * 0.18)),
    draw: () => [440, 440].forEach((f, i) => tone(f, 0.15, "triangle", 0.1, i * 0.2)),
  };

  const BG = {
    games,
    add(g) { games.push(g); },
    sound(name) { (SOUNDS[name] || SOUNDS.click)(); },
    status(html) { $("status").innerHTML = html; },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    theme: () => document.documentElement.dataset.theme || "cozy",
    el(tag, attrs, kids) {
      const e = document.createElement(tag);
      for (const k in attrs || {}) {
        if (k === "style" && typeof attrs[k] === "object") Object.assign(e.style, attrs[k]);
        else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
        else if (k === "html") e.innerHTML = attrs[k];
        else if (k === "text") e.textContent = attrs[k];
        else e.setAttribute(k, attrs[k]);
      }
      (kids || []).forEach((c) => c != null && e.append(c));
      return e;
    },
    // result: "win" (you beat the computer / someone won a 2-player game), "lose", "draw"
    over(title, text, result) {
      $("over-t").textContent = title; $("over-p").innerHTML = text || "";
      BG.sound(result === "lose" ? "lose" : result === "draw" ? "draw" : "win");
      setTimeout(() => $("over").classList.add("on"), 500);
    },
    get current() { return cur; },
    boot,
  };
  window.BG = BG;

  function show(id) {
    ["menu", "setup", "play"].forEach((s) => $(s).classList.toggle("on", s === id));
    $("rules").style.visibility = id === "menu" ? "hidden" : "visible";
    window.scrollTo(0, 0);
  }

  function stop() {
    if (cur && cur.inst && cur.inst.destroy) try { cur.inst.destroy(); } catch (e) {}
    if (cur) cur.net = null;
    $("stage").innerHTML = ""; BG.status(""); $("over").classList.remove("on"); $("netbar").innerHTML = "";
  }

  function toMenu() {
    leaveRoom(); stop(); cur = null; $("ttl").textContent = "Board Games"; show("menu");
    history.replaceState(null, "", location.pathname);
  }

  function openSetup(g) {
    if (room) leaveRoom();
    stop(); cur = { game: g };
    $("ttl").textContent = g.name;
    $("setup-name").textContent = g.emoji + " " + g.name;
    $("setup-blurb").textContent = g.blurb;
    const modes = (g.modes || ["cpu", "local"]).concat(g.online ? ["online"] : []);
    if (!modes.includes(pick.mode)) pick.mode = modes[0];
    const mr = $("mode-row"); mr.innerHTML = ""; mr.style.display = ""; $("level-row").style.display = "";
    const label = { cpu: "🤖 Play the computer", local: "👥 2 players, one screen", online: "🌐 Online with friends" };
    modes.forEach((m) => mr.append(BG.el("button", { type: "button", class: m === pick.mode ? "sel" : "", text: (g.modeLabels && g.modeLabels[m]) || label[m],
      onclick: () => { pick.mode = m; BG.sound("click"); openSetup(g); } })));
    const lr = $("level-row"); lr.innerHTML = "";
    if (pick.mode === "cpu" && g.levels !== false) {
      ["Easy", "Medium", "Hard"].forEach((n, i) => lr.append(BG.el("button", { type: "button", class: i + 1 === pick.level ? "sel" : "", text: n,
        onclick: () => { pick.level = i + 1; BG.sound("click"); openSetup(g); } })));
    }
    $("go").style.display = pick.mode === "online" ? "none" : "";
    $("online-box").innerHTML = ""; if (pick.mode === "online") onlineBox(g);
    history.replaceState(null, "", "#" + g.id);
    show("setup");
  }

  // ---------------- online rooms (2026-12-25, Barbara: "add online play to board games") ----------------
  // The server keeps one state per room; see README "Online". Names are hardywu.com usernames.
  let room = null, pollT = 0;
  const api = (path, body) => fetch("/api/board/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body || {}) })
    .then(async (r) => { let j = {}; try { j = await r.json(); } catch (e) {} j._code = r.status; return j; })
    .catch(() => ({ error: "Can't reach hardywu.com — check the internet.", _code: 0 }));
  const auth = (extra) => Object.assign({ seat: room.seat, token: room.token }, extra || {});
  function onlineBox(g) {
    const box = $("online-box"), msg = BG.el("p", { class: "sub", id: "ol-msg" });
    const code = BG.el("input", { id: "ol-code", maxlength: "4", placeholder: "CODE", autocomplete: "off" });
    box.append(
      BG.el("p", { class: "sub", text: (g.onlineMax || 2) > 2 ? "Make a room and send the code to up to 3 friends, or join a friend's room." : "Make a room and send the code to a friend, or join your friend's room." }),
      BG.el("div", { class: "row" }, [BG.el("button", { type: "button", class: "big", text: "➕ Make a room", onclick: () => enter(api("create", { game: g.id })) })]),
      BG.el("div", { class: "row" }, [code, BG.el("button", { type: "button", text: "Join", onclick: () => {
        const c = code.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (c.length < 4) { msg.textContent = "Type the 4-letter code from your friend."; return; }
        enter(api("join/" + c, {}));
      } })]), msg);
    code.addEventListener("keydown", (e) => { if (e.key === "Enter") box.querySelector("button:not(.big)").click(); });
  }
  async function enter(p) {
    const m = $("ol-msg"); if (m) m.textContent = "Connecting…";
    const j = await p;
    if (j.error || !j.code) { if (m) m.textContent = j.error || "That didn't work — try again."; return; }
    room = { code: j.code, seat: j.seat, token: j.token, view: j };
    BG.sound("click"); lobby(); poll();
  }
  function lobby() {
    const v = room.view, box = $("online-box"); box.innerHTML = "";
    ["mode-row", "level-row", "go"].forEach((id) => ($(id).style.display = "none"));   // in a room: only the room shows
    const host = v.seat === v.host, n = v.players.filter((p) => p.here).length;
    box.append(BG.el("p", { class: "sub", text: "Room code — send it to your friend" + (v.max > 2 ? "s" : "") + ":" }),
      BG.el("div", { class: "ol-code", text: v.code }),
      BG.el("ul", { class: "ol-players" }, v.players.map((p) => BG.el("li", { html: (p.here ? "🟢 " : "⚪ ") + esc(p.name) + (p.seat === v.seat ? " <small>(you)</small>" : "") + (p.seat === v.host ? " ⭐" : "") }))),
      host ? BG.el("button", { type: "button", class: "big", text: n >= 2 ? "Start the game" : "Waiting for a friend…", onclick: async () => {
        const j = await api(room.code + "/start", auth()); if (j.error) { $("ol-msg2").textContent = j.error; return; } room.view = j; begin(); } })
        : BG.el("p", { class: "sub", text: "Waiting for " + esc((v.players[v.host] || {}).name || "the host") + " to start…" }),
      BG.el("p", { class: "sub", id: "ol-msg2" }),
      BG.el("button", { type: "button", text: "Leave the room", onclick: () => { leaveRoom(); openSetup(cur.game); } }));
    if (!host || n < 2) { const b = box.querySelector("button.big"); if (b) b.disabled = true; }
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function leaveRoom() {
    clearTimeout(pollT);
    if (room) try { navigator.sendBeacon("/api/board/" + room.code + "/leave", new Blob([JSON.stringify(auth())], { type: "application/json" })); } catch (e) {}
    room = null; if (cur) cur.net = null;
  }
  addEventListener("pagehide", leaveRoom);
  async function poll() {
    clearTimeout(pollT); if (!room) return;
    const r0 = room, net = cur && cur.net;
    const j = await api(room.code + "/poll", auth({ ver: net ? net.ver : -1 }));
    if (room !== r0) return;
    if (j._code === 404 || j._code === 403) { BG.status("The room closed."); room = null; return; }
    if (!j.error) {
      if (j.same) { room.view.players = j.players; if (net) net.players = j.players; paintNetbar(); }
      else {
        const was = room.view; room.view = j;
        if (j.status === "lobby" && !net) lobby();
        else if (j.status === "play" && (!net || j.round !== was.round || j.round !== net.round)) begin();
        else if (net && j.ver !== net.ver) net._take(j);
        paintNetbar();
      }
    }
    pollT = setTimeout(poll, net ? 800 : 1200);
  }
  function paintNetbar() {
    const bar = $("netbar"); if (!room || !cur || !cur.net) { bar.innerHTML = ""; return; }
    const v = room.view, net = cur.net;
    bar.innerHTML = "🌐 Room <b>" + esc(room.code) + "</b> · " + v.players.map((p) => (p.here ? "🟢 " : "⚪ ") + (net.next === p.seat ? "<u>" + esc(p.name) + "</u>" : esc(p.name)) + (p.here ? "" : " (left)")).join(" · ");
  }
  function makeNet(v) {
    const net = {
      online: true, code: v.code, seat: v.seat, host: v.seat === v.host, players: v.players, round: v.round,
      ver: v.ver, next: v.next, state: v.state, _fns: [],
      name: (s) => ((net.players[s] || {}).name || "Player " + (s + 1)),
      myTurn: () => net.next === -1 || net.next === net.seat,
      on(fn) { net._fns.push(fn); },
      _take(j) {   // a newer state from the server
        net.ver = j.ver; net.next = j.next; net.players = j.players;
        const changed = JSON.stringify(j.state) !== JSON.stringify(net.state);
        net.state = j.state; paintNetbar();
        if (changed) { if (!(j.state && j.state.over)) $("over").classList.remove("on"); net._fns.forEach((f) => { try { f(j.state); } catch (e) { console.error(e); } }); }
      },
      // send(state, next): post a move. next = the seat who moves next (-1 anyone). Resolves true if it was kept.
      async send(state, next) {
        const j = await api(net.code + "/move", auth({ ver: net.ver, state, next: next == null ? -1 : next }));
        if (j.error && !j.state && j._code !== 409) { BG.status("⚠️ " + esc(j.error)); return false; }
        if (j._code === 200) { net.ver = j.ver; net.next = j.next; net.state = j.state; net.players = j.players; paintNetbar(); return true; }
        if (j.ver !== undefined) net._take(j);   // someone moved first: take theirs
        return false;
      },
      // update(fn): fn(copy of the latest state) returns {state, next} (or null to give up); retried if someone moved first
      async update(fn) {
        for (let i = 0; i < 6; i++) {
          const r = fn(JSON.parse(JSON.stringify(net.state))); if (!r) return false;
          if (await net.send(r.state, r.next)) return true;
          await BG.sleep(150 + Math.random() * 250);
        }
        return false;
      },
    };
    return net;
  }
  function begin() {
    const g = cur.game; stop(); cur.mode = "online";
    cur.net = makeNet(room.view); show("play");
    cur.inst = g.start($("stage"), { mode: "online", level: 2, net: cur.net }) || {};
    window.__bg.inst = cur.inst; window.__bg.net = cur.net; paintNetbar();
  }

  function start() {
    const g = cur.game; stop(); BG._asked = false;
    cur.mode = pick.mode; cur.level = pick.level;
    show("play");
    cur.inst = g.start($("stage"), { mode: cur.mode, level: cur.level }) || {};
    window.__bg.inst = cur.inst;
  }

  function help() {
    if (!cur) return;
    $("help-body").innerHTML = "<h2>" + cur.game.emoji + " " + cur.game.name + "</h2>" + (cur.game.help || "");
    $("help").classList.add("on");
  }

  function paintLook() { $("look").textContent = BG.theme() === "space" ? "☕" : "🚀"; $("look").title = BG.theme() === "space" ? "Switch to the Cozy look" : "Switch to the Space look"; }

  function boot() {
    const cards = $("cards");
    games.forEach((g) => cards.append(BG.el("button", { type: "button", class: "card", "data-game": g.id, onclick: () => { BG.sound("click"); openSetup(g); } },
      // drawn icons instead of emoji (Barbara, 2026-12-25: "icons need to look better"); the emoji shows if the picture can't load
      [BG.el("img", { class: "ic", src: "img/" + g.id + ".jpg", alt: "", onerror: (e) => e.target.replaceWith(BG.el("span", { class: "em", text: g.emoji })) }), BG.el("b",{ text: g.name }), BG.el("small", { text: g.short || g.blurb })])));
    $("back").onclick = () => { if ($("menu").classList.contains("on")) location.href = /hardywu\.com$/.test(location.hostname) ? "https://hardywu.com/games/" : "/games"; else toMenu(); };
    $("go").onclick = () => { BG.sound("click"); start(); };
    $("again").onclick = async () => {
      $("over").classList.remove("on");
      if (!room || !cur || cur.mode !== "online") return start();
      if (room.view.seat !== room.view.host) { BG.status("Waiting for " + esc(room.view.players[room.view.host].name) + " to start a new game…"); return; }
      const j = await api(room.code + "/start", auth()); if (j.error) { BG.status("⚠️ " + esc(j.error)); return; }
      room.view = j; begin();
    };
    $("to-menu").onclick = () => { if (room) { leaveRoom(); openSetup(cur.game); } else toMenu(); };
    $("rules").onclick = help;
    $("help-close").onclick = () => $("help").classList.remove("on");
    $("look").onclick = () => {
      const t = BG.theme() === "space" ? "cozy" : "space";
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem("hw-theme", t); } catch (e) {}
      paintLook(); if (cur && cur.inst && cur.inst.onTheme) cur.inst.onTheme(t);
    };
    paintLook();
    const want = games.find((g) => "#" + g.id === location.hash);
    if (want) openSetup(want); else show("menu");
  }

  // test hooks
  window.__bg = { BG, games, open: (id) => openSetup(games.find((g) => g.id === id)), start: (mode, level) => { pick.mode = mode || pick.mode; pick.level = level || pick.level; start(); }, menu: toMenu, inst: null, net: null, room: () => room, online: (code) => code ? enter(api("join/" + code, {})) : enter(api("create", { game: cur.game.id })), go: () => api(room.code + "/start", auth()).then((j) => { room.view = j; begin(); }) };
})();
