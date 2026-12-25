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
    $("stage").innerHTML = ""; BG.status(""); $("over").classList.remove("on");
  }

  function toMenu() {
    stop(); cur = null; $("ttl").textContent = "Board Games"; show("menu");
    history.replaceState(null, "", location.pathname);
  }

  function openSetup(g) {
    stop(); cur = { game: g };
    $("ttl").textContent = g.name;
    $("setup-name").textContent = g.emoji + " " + g.name;
    $("setup-blurb").textContent = g.blurb;
    const modes = g.modes || ["cpu", "local"];
    if (!modes.includes(pick.mode)) pick.mode = modes[0];
    const mr = $("mode-row"); mr.innerHTML = "";
    const label = { cpu: "🤖 Play the computer", local: "👥 2 players, one screen" };
    modes.forEach((m) => mr.append(BG.el("button", { type: "button", class: m === pick.mode ? "sel" : "", text: (g.modeLabels && g.modeLabels[m]) || label[m],
      onclick: () => { pick.mode = m; BG.sound("click"); openSetup(g); } })));
    const lr = $("level-row"); lr.innerHTML = "";
    if (pick.mode === "cpu" && g.levels !== false) {
      ["Easy", "Medium", "Hard"].forEach((n, i) => lr.append(BG.el("button", { type: "button", class: i + 1 === pick.level ? "sel" : "", text: n,
        onclick: () => { pick.level = i + 1; BG.sound("click"); openSetup(g); } })));
    }
    history.replaceState(null, "", "#" + g.id);
    show("setup");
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
      [BG.el("img", { class: "ic", src: "img/" + g.id + ".jpg", alt: "", onerror: (e) => e.target.replaceWith(BG.el("span", { class: "em", text: g.emoji })) }), BG.el("b", { text: g.name }), BG.el("small", { text: g.short || g.blurb })])));
    $("back").onclick = () => { if ($("menu").classList.contains("on")) location.href = /hardywu\.com$/.test(location.hostname) ? "https://hardywu.com/games/" : "/games"; else toMenu(); };
    $("go").onclick = () => { BG.sound("click"); start(); };
    $("again").onclick = () => { $("over").classList.remove("on"); start(); };
    $("to-menu").onclick = toMenu;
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
  window.__bg = { BG, games, open: (id) => openSetup(games.find((g) => g.id === id)), start: (mode, level) => { pick.mode = mode || pick.mode; pick.level = level || pick.level; start(); }, menu: toMenu, inst: null };
})();
