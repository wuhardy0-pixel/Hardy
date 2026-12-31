/* Lantern Keep — Kingdom: screens, buttons, mouse/touch, saving, sounds and the game loop. */
"use strict";
(function () {
  const { B, TILE, W, H } = K, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SAVE = "lk.kingdom.v1";
  let S = null, cv, cx, mini, mcx, last = 0, acc = 0, hudT = 0, panelSig = "", panelHold = 0, saveT = 0;
  const cam = { x: 0, y: 0, z: 1 }, view = { w: 0, h: 0 }, ui = { sel: 0, place: null, ghost: null, mode: null, target: null, group: [], fm: (() => { try { return localStorage.getItem("lk.fm") || "line"; } catch (e) { return "line"; } })(), box: null, boxMode: false };
  window.__lkk = { state: () => S, ui, cam, K };   // test hook
  // every order goes through here: on your own game (or as host) it happens now; as a friend in someone's game it is sent to the host
  const run = c => { if (K.net && K.net.guest) { K.net.send(c); if (c.a === "want" || c.a === "wantAuto") { K.quiet = true; K.cmd(S, 0, c); K.quiet = false; } return ""; } return K.cmd(S, 0, c); };

  // ---------- sounds (made in code; the page mute button covers them) ----------
  let AC = null; const ac = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC && AC.state === "suspended") AC.resume(); return AC; };
  function tone(f, d, type, vol, slide, at) { const a = ac(); if (!a) return; const n = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, n); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, n + d); g.gain.setValueAtTime(vol || .06, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(a.destination); o.start(n); o.stop(n + d + .02); }
  K.sfx = k => { try { if (k === "build") tone(220, .12, "square", .04, .7); else if (k === "done") { tone(523, .12, "triangle", .06); tone(784, .18, "triangle", .06, 0, .1); } else if (k === "horn") { tone(196, .5, "sawtooth", .045, 1.01); tone(147, .6, "sawtooth", .04, 1, .25); }
    else if (k === "power") { tone(392, .3, "triangle", .07, 2); tone(784, .4, "sine", .05, 1.5, .1); } else if (k === "zap") tone(900, .12, "square", .035, .3); else if (k === "goal") { [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, "triangle", .06, 0, i * .09)); } else if (k === "click") tone(660, .05, "triangle", .04); else if (k === "bell") { tone(880, .5, "sine", .05, 1, 0); tone(1320, .7, "sine", .03, 1, .02); } } catch (e) {} };

  // ---------- icons ----------
  const ICON = {
    food: '<svg viewBox="0 0 24 24"><path d="M12 21V8" stroke="#a4703f" stroke-width="2"/><path d="M12 9c-3-1-4-4-3-6 3 1 4 3 3 6zm0 4c-3-1-5-3-4-6 3 0 4 3 4 6zm0 0c3-1 5-3 4-6-3 0-4 3-4 6zm0-4c3-1 4-4 3-6-3 1-4 3-3 6z" fill="#e8c84a"/></svg>',
    wood: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="9" rx="4.5" fill="#a4703f"/><ellipse cx="19" cy="12.5" rx="3" ry="4.5" fill="#e0b27a"/><ellipse cx="19" cy="12.5" rx="1.2" ry="2" fill="#a4703f"/></svg>',
    stone: '<svg viewBox="0 0 24 24"><path d="M4 18l3-8 6-3 6 4 1 7z" fill="#9aa3ad"/><path d="M7 10l6-3 2 4-5 2z" fill="#c3cbd3"/></svg>',
    gold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#f5c45c" stroke="#c9962e" stroke-width="2"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4" stroke="#a06d10" stroke-width="1.6" fill="none"/></svg>',
    people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2" fill="#f3d2b3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6z" fill="#ef8a5a"/><circle cx="16.5" cy="9" r="2.6" fill="#f3d2b3"/><path d="M13 20c.3-3 2-5 4-5s4 2 4 5z" fill="#5d8fe0"/></svg>',
    sword: '<svg viewBox="0 0 24 24"><path d="M14 4l6 0 0 6-9 9-3-3z" fill="#c3cbd3"/><path d="M5 15l4 4-2 2-4-4z" fill="#8a5a33"/></svg>',
    monster: '<svg viewBox="0 0 24 24"><path d="M3 18c0-7 4-12 9-12s9 5 9 12z" fill="#7fd36b"/><circle cx="9" cy="13" r="2" fill="#fff"/><circle cx="15" cy="13" r="2" fill="#fff"/><circle cx="9" cy="13" r="1" fill="#222"/><circle cx="15" cy="13" r="1" fill="#222"/></svg>',
    crown: '<svg viewBox="0 0 24 24"><path d="M3 18l2-11 5 5 2-7 2 7 5-5 2 11z" fill="#f5c45c" stroke="#c9962e" stroke-width="1.2"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M6 21V3" stroke="#6b4a2f" stroke-width="2.4"/><path d="M7 4h11l-3 4 3 4H7z" fill="#e0433a"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>',
    scroll: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="2" fill="#f1e2c8" stroke="#a4703f" stroke-width="1.5"/><path d="M8 9h8M8 12h8M8 15h5" stroke="#a4703f" stroke-width="1.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  };
  const cost = c => Object.entries(c || {}).map(([r, n]) => '<span class="c">' + ICON[r] + n + '</span>').join("");
  const fmt = n => Math.floor(n).toLocaleString("en-US");
  const godIcon = g => '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="' + K.GOD[g].col + '"/>' + (g === "sun" ? '<circle cx="12" cy="12" r="4" fill="#fff8"/>' : g === "storm" ? '<path d="M13 4l-5 9h4l-2 7 6-10h-4z" fill="#fff"/>' : '<path d="M12 18V9M12 11c-3-1-4-3-3-5 3 1 4 3 3 5zm0 0c3-1 4-3 3-5-3 1-4 3-3 5z" stroke="#fff" fill="#fff"/>') + '</svg>';
  const heroIcon = h => '<img src="' + K.HERO[h].img + '" alt="">';

  // ---------- title ----------
  function title() {
    $("title").classList.add("on"); $("game").classList.remove("on");
    let saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || "null"); } catch (e) {}
    const ok = saved && !saved.over;
    $("titleBtns").innerHTML = (ok ? '<button class="big" id="tCont">Continue your kingdom</button>' : "") + '<div class="diffs">' + Object.entries(K.DIFF).map(([k, d]) => '<button class="' + (ok ? "" : "big") + '" data-diff="' + k + '">New kingdom · ' + d.name + '</button>').join("") + '</div><button id="tSurv" title="Every kingdom on the same side against endless, ever-bigger monster waves">Survive the monsters' + (K.war && K.war.best() ? ' · best: wave ' + K.war.best() : "") + '</button><button id="tHow">How to play</button><button id="tAch">Achievements</button><button class="big friends" id="tFriends">Play with friends</button>';
    if (ok) $("tCont").onclick = () => start(K.load(saved));
    document.querySelectorAll("[data-diff]").forEach(b => b.onclick = () => { if (ok && !confirm("Start a new kingdom? Your saved kingdom will be replaced.")) return; start(K.newGame(b.dataset.diff)); });
    $("tSurv").onclick = () => { if (ok && !confirm("Start a survival game? Your saved kingdom will be replaced.")) return; start(K.war.survival(K.newGame("normal"))); };
    $("tHow").onclick = howTo; if ($("tAch")) $("tAch").onclick = () => K.ach.screen(close); $("tFriends").onclick = () => K.net.menu();
    if (K.net && (K.net.host || K.net.guest)) K.net.leave();
  }
  function howTo() { modal('<h2>How to rule Lantern Keep</h2><ul class="how">'
    + '<li>' + ICON.people + '<span><b>Day, night and seasons</b> A day lasts 4 minutes; each season 6. Autumn brings the biggest harvest, winter the smallest — save food. Paths wear in where your people walk, and they walk faster on them. <b>Stone walls</b>: drag along the ground to build a line; monsters must break through. Dark land is unexplored — send people out to find <b>treasure chests</b>, <b>abandoned castles</b> and <b>villages</b> that can join you.</span></li>'
    + '<li>' + ICON.people + '<span><b>People</b> arrive at your castle when there is room and food. Every new <b>house</b> brings <b>4 people</b> right away; after that more arrive when there is room and food. Build <b>farms</b> — everyone eats!</span></li>'
    + '<li>' + ICON.people + '<span><b>Jobs:</b> tap the people count (or the pick button, or press J) to choose how many work at farms, camps, quarries and mines. Tap one building to use its − and + buttons.</span></li>'
    + '<li>' + ICON.wood + '<span><b>Villagers work by themselves.</b> Build a <b>lumber camp</b> next to trees, a <b>quarry</b> next to grey rocks and a <b>gold mine</b> next to gold. Empty jobs fill up as your kingdom grows.</span></li>'
    + '<li>' + ICON.flag + '<span><b>Grow your land.</b> You can only build inside your border. An <b>outpost</b> can be built just past it and claims new land.</span></li>'
    + '<li>' + ICON.sword + '<span><b>Barracks</b> turn villagers into soldiers, spearmen, archers, healers and knights. Upgrade one to a <b>War Camp</b> for riders, battle mages and catapults. Soldiers who win fights earn <b>★ ranks</b>, and the <b>War Horn</b> (press H) makes the whole army charge. Tap your castle to tell the army to <b>defend</b> or to <b>attack</b> something.</span></li>'
    + '<li>' + ICON.sword + '<span><b>Battles:</b> tap a soldier to pick it, press <b>Pick troops</b> and drag a box (or hold Shift and drag), or press G for the whole army. Then tap the map to march in a <b>formation</b> (line, box, wedge, loose) or tap an enemy to attack. Choose a <b>stance</b> (defensive, normal, aggressive), send them on <b>patrol</b>, or press <b>Man the walls</b> so archers stand by your walls and towers (they shoot further and are harder to hit). Catapults smash walls, towers and castles. <b>Survive the monsters</b> (title screen, or tick it when hosting friends) puts every kingdom on the same side against endless waves.</span></li>'
    + '<li>' + ICON.crown + '<span><b>Walk as the king:</b> press K (or the crown button) and walk with W A S D, the arrows, or by tapping. Press E next to people to talk (they tell you how they feel and sometimes ask for help), next to your buildings to go inside (help with the harvest, inspire the troops, pray, hold a <b>festival</b>…), next to another castle to visit that king (gifts, feasts, duels), or at an adventure place to explore it yourself. Soldiers near the king fight harder; his power is the Royal Rally. If he is hurt he is back at the castle soon.</span></li>'
    + '<li>' + godIcon("sun") + '<span><b>Altars</b>: pick the Sun, the Storm or the Harvest. Each gives a blessing that is always on and a power button.</span></li>'
    + '<li>' + heroIcon("knight") + '<span><b>Heroes</b> from the Hero Hall are very strong and have a special power. Tap a hero, then tap the map to send them.</span></li>'
    + '<li>' + ICON.monster + '<span><b>Monsters</b> come out of their lairs every minute or so and attack every kingdom. Destroy a lair for gold — destroy every lair and the monster waves and surprise raids stop for good. Upgrade your soldiers\' weapons and armour in the Barracks.</span></li>'
    + '<li>' + ICON.monster + '<span><b>Wild monsters</b> live out in the wild: boars and spiders in the woods, rock crabs in the rocks, bog trolls by the water. They bite anyone who comes close, so guard your woodcutters. Beat them for gold.</span></li>'
    + '<li>' + ICON.monster + '<span><b>Surprise attacks</b> come with no countdown: a pack of wild monsters gets angry, a band sneaks out of the woods, or bats swoop in, at a random kingdom from a random side. A red ! shows where they come from. Keep some soldiers or towers at home.</span></li>'
    + '<li>' + K.story.icon('court', 22) + '<span><b>The Royal Court</b> (button at the top, or press C): visitors bring hard choices — starving families, feuding lords, spies, envoys, wizards. Your <b>Common folk, Nobles, Merchants and Temple</b> each like different things. High loyalty makes your kingdom grow; very low loyalty brings rebellions. People remember how you treated them.</span></li>'
    + '<li>' + K.story.icon('snow', 22) + '<span><b>World crises</b> — a Great Winter, a Flood, a Famine, a Dragon, a Monster Invasion, a Civil War — change everything for a while. Each one asks you to choose.</span></li>'
    + '<li>' + K.story.icon('star', 22) + '<span><b>Many ways to win:</b> conquer both rivals, reach a Golden Age, get rich with a trading company, collect 4 legendary artifacts, make peace with everyone, or unite the kings to slay the dragon. Your kingdom grows from Settlement to Village, Town, Kingdom and Empire, and the <b>Chronicle</b> remembers it all.</span></li>'
    + '<li>' + ICON.crown + '<span><b>Two rival kingdoms</b> grow, build and attack too. Defeat both castles to become <b>High King</b>. If your castle falls, you lose.</span></li>'
    + '<li>' + ICON.crown + '<span><b>Play with friends:</b> on the title screen one player hosts and gets a 4-letter code. Friends type it in and each rules a rival kingdom (the computer plays the rest). Tap the code button at the top for quick messages.</span></li>'
    + '</ul><p class="sub">Drag to move the map, scroll or pinch to zoom, Space to pause.</p>', [["Got it", close]]); }

  // ---------- start ----------
  function start(state) {
    S = state; K.drawGround(S); K._mini = null; $("title").classList.remove("on"); $("game").classList.add("on"); resize();
    const c = K.cen(K.get(S, S.k[0].castle)); cam.z = innerWidth < 700 ? 0.8 : 1; cam.x = c.x * TILE - view.w / cam.z / 2; cam.y = c.y * TILE - view.h / cam.z / 2; clampCam();
    ui.sel = 0; ui.place = null; ui.ghost = null; ui.mode = null; K.ach && K.ach.apply(S); buildBar(); panel(true); save();
    if (!S.time) setTimeout(() => toast("Welcome, Your Majesty! Build houses and farms so people come to live here.", "goal"), 600);
  }
  // games with friends are not saved
  function save() { if (!S || S.mp) return; try { localStorage.setItem(SAVE, K.saveable(S)); } catch (e) {} }
  addEventListener("pagehide", save); document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

  // ---------- layout ----------
  function resize() { const r = $("stage").getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); view.w = r.width; view.h = r.height; cv.width = r.width * d; cv.height = r.height * d; cv.style.width = r.width + "px"; cv.style.height = r.height + "px"; cx.setTransform(d, 0, 0, d, 0, 0); view.d = d; if (S) clampCam(); }
  function clampCam() { const z = cam.z; cam.x = Math.max(-80 / z, Math.min(W * TILE - view.w / z + 80 / z, cam.x)); cam.y = Math.max(-80 / z, Math.min(H * TILE - view.h / z + 80 / z, cam.y)); }
  const toWorld = (sx, sy) => ({ x: (cam.x + sx / cam.z) / TILE, y: (cam.y + sy / cam.z) / TILE });

  // ---------- build bar ----------
  function buildBar() {
    $("build").innerHTML = K.BUILD_ORDER.map(t => '<button class="bb" data-b="' + t + '" title="' + esc(B[t].desc) + '"><img src="' + K.iconB(t) + '" alt=""><b>' + B[t].name + '</b><span class="cost">' + cost(B[t].cost) + '</span></button>').join("")
      + (K.WALLALL ? '<button class="bb" id="wallAll" title="Puts a stone wall on every open edge of your land at once. Watchtowers and other buildings stay as they are. Press again after your land grows."><img src="' + K.iconB("wall") + '" alt=""><b>Kingdom Wall</b><span class="cost">' + cost(K.WALLALL.cost) + '</span></button>' : "");
    if ($("wallAll")) $("wallAll").onclick = () => { K.sfx("click"); stopPlacing(); const r = run({ a: "wallall" }); if (r) toast(r, "bad"); };
    document.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { K.sfx("click"); ui.mode = null; if (ui.place === b.dataset.b) { stopPlacing(); return; } ui.place = b.dataset.b; ui.ghost = null; ui.sel = 0; hint(); panel(true); paintBuild(); });
  }
  function paintBuild() { if (!S) return; const k = S.k[0]; document.querySelectorAll("[data-b]").forEach(b => { const t = b.dataset.b; b.classList.toggle("on", ui.place === t); b.classList.toggle("poor", !K.afford(k, B[t].cost)); }); if ($("wallAll")) $("wallAll").classList.toggle("poor", !K.afford(k, K.WALLALL.cost)); }
  function stopPlacing() { ui.place = null; ui.ghost = null; hint(); paintBuild(); }
  function hint() { const h = $("hint");
    if (ui.place) { h.innerHTML = '<b>' + B[ui.place].name + ':</b> ' + esc(B[ui.place].desc) + ' ' + (matchMedia("(pointer:coarse)").matches ? "Tap where it goes, then tap again to build." : "Click where it goes.") + (ui.ghost && !ui.ghost.ok ? ' <em>' + esc(ui.ghost.why) + '</em>' : "") + ' <button id="hintX">Done</button>'; h.hidden = false; $("hintX").onclick = stopPlacing; }
    else if (ui.boxMode) { h.innerHTML = 'Drag a box around the troops you want. <button id="hintX">Cancel</button>'; h.hidden = false; $("hintX").onclick = () => { ui.boxMode = false; hint(); hud(); }; }
    else if (ui.mode) { h.innerHTML = (ui.mode.kind === "attack" ? "Tap an enemy building, a monster lair or a monster to attack." : ui.mode.kind === "patrol" ? "Tap the other end of the patrol route." : "Tap where to go.") + ' <button id="hintX">Cancel</button>'; h.hidden = false; $("hintX").onclick = () => { ui.mode = null; hint(); }; }
    else if (S && K.war && K.war.live(S, ui).length && !ui.sel && innerWidth > 700) { const n = ui.group.length; h.innerHTML = '<b>' + n + (n === 1 ? " troop" : " troops") + ' picked.</b> Tap the map to march there (' + K.war.FORMS[ui.fm].name.toLowerCase() + '), tap an enemy to attack. <button id="hintX">Done</button>'; h.hidden = false; $("hintX").onclick = () => { ui.group = []; hint(); panel(true); }; }
    else h.hidden = true; }

  // ---------- HUD ----------
  const rv = v => Math.abs(v || 0) < 0.05 ? 0 : v; // no "-0.0"
  function hud() {
    const k = S.k[0], r = k.real || k.rate || {};
    $("res").innerHTML = K.RES.map(x => '<span class="r" title="' + x + '">' + ICON[x] + '<b>' + fmt(k.res[x]) + '</b><small class="' + (rv(r[x]) < 0 ? "neg" : "") + '">' + (rv(r[x]) >= 0 ? "+" : "") + rv(r[x]).toFixed(1) + '/s</small></span>').join("")
      + '<span class="r jobs" id="peopleBtn" title="People — tap to choose jobs">' + ICON.people + '<b>' + k.pop + '/' + k.cap + '</b><small>' + (k.idle ? k.idle + " idle" : "all busy") + '</small></span>';
    const wt = Math.max(0, Math.ceil(S.waveT)); if (S.calm) { $("wave").innerHTML = ICON.monster + '<span>All lairs destroyed · <b>no more waves</b></span>'; $("wave").classList.remove("soon"); } else $("wave").innerHTML = ICON.monster + '<span>' + (S.mode === "surv" ? "Survival · held " + (S.waveN - 1) + " · next" : "Wave " + S.waveN + " in") + ' <b>' + Math.floor(wt / 60) + ':' + String(wt % 60).padStart(2, "0") + '</b></span>'; if (!S.calm) $("wave").classList.toggle("soon", wt <= 15);
    $("pause").innerHTML = S.paused ? ICON.play : ICON.pause; $("speed").textContent = S.speed + "×";
    const g = K.GOALS.find(x => !S.goals[x.id]); $("goal").innerHTML = g ? ICON.scroll + '<span>' + esc(g.text) + '</span>' : ICON.crown + '<span>High King!</span>';
    // powers: altar gods + heroes
    const gods = Object.keys(K.GOD).filter(gg => K.hasGod(S, 0, gg)), heroes = S.units.filter(u => u.f === 0 && u.hero);
    $("powers").innerHTML = gods.map(gg => { const cd = Math.ceil(k.pcd[gg] || 0); return '<button class="pw' + (cd > 0 ? " cd" : "") + '" data-god="' + gg + '" title="' + esc(K.GOD[gg].power + ": " + K.GOD[gg].pdesc) + '">' + godIcon(gg) + '<span>' + (cd > 0 ? cd + "s" : K.GOD[gg].power) + '</span></button>'; }).join("")
      + heroes.map(u => { const cd = Math.ceil(u.pcd || 0); return '<button class="pw hero' + (ui.sel === u.id ? " on" : "") + '" data-hero="' + u.id + '" title="' + esc(K.HERO[u.hero].name) + '">' + heroIcon(u.hero) + '<i style="width:' + (u.hp / u.maxhp * 100) + '%"></i><span>' + (cd > 0 ? cd + "s" : "Power") + '</span></button>'; }).join("")
      + (k.fallen || []).map(h => '<button class="pw hero dead" disabled>' + heroIcon(h.hero) + '<span>' + Math.ceil(h.t) + 's</span></button>').join("")
      + ((k.st && k.st.exps) || []).map(e => '<button class="pw hero away" data-away="1" title="' + esc(K.HERO[e.hero].name) + ' is on an adventure">' + heroIcon(e.hero) + '<span>away</span></button>').join("");
    document.querySelectorAll("[data-away]").forEach(b => b.onclick = () => K.story.court("heroes"));
    document.querySelectorAll("[data-god]").forEach(b => b.onclick = () => { const r2 = run({ a: "power", g: b.dataset.god }); if (r2) toast(r2, "bad"); hud(); });
    document.querySelectorAll("[data-hero]").forEach(b => b.onclick = () => { const u = K.get(S, +b.dataset.hero); if (!u) return; if (ui.sel === u.id) { const r2 = run({ a: "hpower", u: u.id }); if (r2) toast(r2, "bad"); } else { ui.sel = u.id; centerOn(u.x, u.y); panel(true); } hud(); });
    K.story && K.story.hud(S); K.life && K.life.hud(S);
    const tb = $("troopBtn"); if (tb) { const n = S.units.filter(u => u.f === 0 && u.kind !== "villager" && !u.hero && u.hp > 0).length; tb.hidden = !n; tb.classList.toggle("on", !!ui.boxMode); tb.querySelector("span").textContent = ui.boxMode ? "Drag a box" : "Pick troops"; }
    paintBuild();
  }
  function centerOn(x, y) { cam.x = x * TILE - view.w / cam.z / 2; cam.y = y * TILE - view.h / cam.z / 2; clampCam(); }

  // ---------- selection panel ----------
  function panel(force) {
    if (!S) return; const o = ui.sel ? K.get(S, ui.sel) : null; const p = $("panel");
    const grp = !o && K.war ? K.war.live(S, ui) : [];
    if ((!o || o.dead || o.hp <= 0) && !grp.length) { ui.sel = 0; p.hidden = true; panelSig = ""; return; }
    if (!force && (Date.now() < panelHold)) return;
    const k = S.k[0], html = grp.length ? K.war.panel(S, ui) : o.type ? bldPanel(o, k) : unitPanel(o, k); if (!force && html === panelSig) return; panelSig = html;
    p.hidden = false; p.style.top = innerWidth > 700 ? Math.round($("top").getBoundingClientRect().bottom + 6) + "px" : ""; p.style.maxHeight = innerWidth > 700 ? "calc(100% - " + Math.round($("top").getBoundingClientRect().bottom + 130) + "px)" : "";   /* never cover the top buttons */
    p.innerHTML = '<button class="x" id="pX" aria-label="Close">×</button>' + html; $("pX").onclick = () => { ui.sel = 0; ui.group = []; ui.mode = null; hint(); panel(true); };
    p.querySelectorAll("[data-act]").forEach(b => b.onclick = () => act(b.dataset.act, o, b.dataset));
  }
  const bar = (v, m, col) => '<div class="hpb"><i style="width:' + Math.max(0, Math.min(100, v / m * 100)) + '%;background:' + (col || "#7fd36b") + '"></i></div>';
  function armyBox(k) { const army = S.units.filter(u => u.f === 0 && u.kind !== "villager" && !u.hero), o = k.armyOrder;
    return '<h4>' + ICON.sword + ' Your army: ' + army.length + (army.length ? ' (' + K.TROOPS.filter(t => army.some(u => u.kind === t)).map(t => army.filter(u => u.kind === t).length + " " + K.U[t].name.toLowerCase() + (army.filter(u => u.kind === t).length > 1 ? "s" : "")).join(", ") + ')' : "") + '</h4><p class="sub">Now: ' + (o.type === "attack" ? "attacking" : o.type === "hold" ? "holding a spot" : "defending home") + '</p>'
      + '<div class="row"><button data-act="pickArmy" class="primary">Pick the army</button><button data-act="defend">Defend home</button><button data-act="attackMode">Attack…</button><button data-act="moveMode">Move to…</button><button data-act="horn" class="horn" ' + ((k.hornCd || 0) > 0 || !army.length ? "disabled" : "") + '>' + ((k.hornCd || 0) > 0 ? (k.hornT > 0 ? "Charging! " + Math.ceil(k.hornT) + "s" : "Horn in " + Math.ceil(k.hornCd) + "s") : '<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px"><path d="M3 14c6 0 10-3 13-8l3 1-1 13-3 1c-2-3-6-5-12-5z" fill="#f5c45c" stroke="#c9962e" stroke-width="1.3"/><path d="M3 13v3" stroke="#8a5a33" stroke-width="2.4" stroke-linecap="round"/></svg> War Horn') + '</button></div>'
      + (army.some(u => u.rank) ? '<p class="sub">Veterans: ' + [3, 2, 1].map(r => { const n = army.filter(u => u.rank === r).length; return n ? n + " " + "★".repeat(r) : ""; }).filter(Boolean).join(" · ") + '</p>' : ""); }
  function eqBox(k) { const E = K.EQUIP, one = (w, name, what) => { const lv = K.eqLvl(k, w), pct = Math.round((K.eqMul(k, w) - 1) * 100), c = E.cost(lv);
      return '<div class="eq"><span><b>' + name + ' ' + lv + '/' + E.max + '</b><small>' + (pct ? '+' + pct + '% ' + what : 'basic') + '</small></span>' + (lv < E.max ? '<button data-act="eq" data-w="' + w + '" ' + (K.afford(k, c) ? "" : "disabled") + '>Upgrade to +' + Math.round(lv * E.step * 100) + '%<span class="cost">' + cost(c) + '</span></button>' : '<small>The best there is!</small>') + '</div>'; };
    return '<h4>Armoury</h4><div class="eqs">' + one("w", "Weapons", "damage") + one("a", "Armour", "health") + '</div><p class="sub">Upgrades every soldier you have and every one you train.</p>'; }
  function bldPanel(b, k) {
    const D = B[b.type], mine = b.f === 0, who = b.f < 3 ? S.k[b.f].name : "Monsters";
    let h = '<h3>' + (b.type === "altar" && b.god ? K.GOD[b.god].name : D.name) + '</h3><p class="sub">' + esc(who) + (b.done ? "" : " · being built " + Math.floor(b.prog / D.build * 100) + "%") + '</p>' + bar(b.hp, b.maxhp) + '<p class="sub">' + fmt(b.hp) + ' / ' + fmt(b.maxhp) + ' health</p>';
    if (!mine) { h += '<p>' + esc(b.type === "lair" ? "Monsters come out of here. Destroy it for " + K.LAIR_GOLD + " gold and fewer monsters." : b.type === "castle" ? "Destroy this castle and the whole kingdom falls." : D.desc) + '</p>';
      if (b.f !== 0) h += '<div class="row"><button class="primary" data-act="attackThis">Send the army to attack it</button>' + S.units.filter(u => u.f === 0 && u.hero).map(u => '<button data-act="heroAttack" data-u="' + u.id + '">Send ' + esc(K.HERO[u.hero].name) + '</button>').join("") + '</div>';
      return h; }
    h += '<p>' + esc(D.desc) + '</p>';
    if (!b.done) return h + '<div class="row"><button data-act="demolish">Cancel (get 80% back)</button></div>';
    if (D.workers) { const rate = b.workers ? D.rate * b.workers : 0; const want = b.want !== undefined ? Math.min(b.want, D.workers) : D.workers; h += '<div class="jobrow">' + ICON.people + ' Workers: <b>' + b.workers + ' / ' + want + '</b><button data-act="wless" ' + (want > 0 ? "" : "disabled") + ' aria-label="Fewer workers">−</button><button data-act="wmore" ' + (want < D.workers ? "" : "disabled") + ' aria-label="More workers">+</button>' + (b.want !== undefined ? '<button class="auto" data-act="wauto">Auto</button>' : "") + '</div>' + (b.workers < want ? '<p class="sub">Needs ' + (want - b.workers) + ' more ' + (want - b.workers > 1 ? "people" : "person") + (S.k[0].idle ? " (coming now)" : " — no one is free. Open Jobs (tap the people count) or build houses.") + '</p>' : "") + '<p><p>' + ICON[D.res] + ' Makes about <b>' + rate.toFixed(1) + '</b> ' + D.res + ' a second</p>' + (b.noRes > 3 ? '<p class="bad">Nothing left to gather here! Build a new one next to more ' + (D.needs === 1 ? "trees" : D.needs === 2 ? "rocks" : "gold") + '.</p>' : ""); }
    if (b.type === "tower") { const lv = b.lvl || 1, T = K.TOWER; h += '<p class="camp">' + ICON.sword + ' <b>Level ' + lv + ' of ' + T.max + '</b> · ' + T.dmg[lv - 1] + ' damage per arrow</p>' + (lv < T.max ? '<div class="row"><button class="primary" data-act="tup" ' + (K.afford(k, T.cost) ? "" : "disabled") + '><b>Upgrade to level ' + (lv + 1) + '</b><span class="cost">' + cost(T.cost) + '</span></button></div><p class="sub">Level ' + (lv + 1) + ' does ' + T.dmg[lv] + ' damage per arrow.</p>' : '<p class="sub">Fully upgraded!</p>'); }
    if (b.type === "castle") { h += '<p>' + ICON.people + ' ' + k.pop + ' people · room for ' + k.cap + ' · land: ' + S.landN[0] + ' tiles</p>' + armyBox(k) + (K.fun ? K.fun.petBox(S, k) : ""); }
    if (b.type === "barracks") { h += (b.lvl ? '<p class="camp">' + ICON.sword + ' <b>War Camp</b> · trains 30% faster</p>' : "") + '<h4>Train soldiers <button data-act="many" class="many' + (ui.many ? " on" : "") + '" title="Train one at a time, or five with one tap">' + (ui.many ? "×5 at a time" : "×1 at a time") + '</button></h4><div class="row troops">' + K.TROOPS.map(t => { const T2 = K.U[t], locked = T2.camp && !b.lvl, tc = K.trainCost(S, 0, t), qm = K.queueMax(S, 0);
        return '<button data-act="train" data-k="' + t + '" title="' + esc(T2.desc || "") + '" ' + (!locked && !b.up && K.afford(k, tc) && b.q.length < qm ? "" : "disabled") + '><img src="' + K.iconU(t) + '" alt=""><b>' + T2.name + '</b><span class="cost">' + (locked ? "War Camp" : cost(tc)) + '</span></button>'; }).join("") + '</div>'
      + '<p class="sub">' + (k.idle ? "Next soldier: one of your " + k.idle + " resting villagers." : k.pop < k.cap ? "Next soldier: a new recruit walks in from outside — your workers keep working." : "<span class=\"bad\">No room for recruits, so a worker will be taken. Build houses!</span>") + ' Up to ' + K.queueMax(S, 0) + ' in line.</p>'
      + (!b.lvl ? (b.up ? '<p class="sub">Upgrading to a War Camp… ' + Math.ceil(b.up) + 's</p>' : '<div class="row"><button class="primary" data-act="camp" ' + (K.afford(k, K.CAMP.cost) ? "" : "disabled") + '><b>Upgrade to War Camp</b><span class="cost">' + cost(K.CAMP.cost) + '</span></button></div><p class="sub">Unlocks riders, battle mages and catapults.</p>') : "")
      + eqBox(k)
      + (b.q.length ? '<p class="sub">Training: ' + b.q.map((q, i) => K.U[q.kind].name + (i ? "" : " (" + Math.ceil(q.t) + "s)")).join(", ") + '</p>' : "") + armyBox(k); }
    if (b.type === "herohall") { h += '<h4>Heroes</h4><div class="heroes">' + Object.entries(K.HERO).filter(([, H2]) => !H2.hidden).map(([key, H2]) => { const have = S.units.find(u => u.f === 0 && u.hero === key), fallen = (k.fallen || []).find(x => x.hero === key), away = ((k.st && k.st.exps) || []).find(x => x.hero === key);
        return '<div class="hero">' + heroIcon(key) + '<div><b>' + H2.name + '</b><span>' + esc(H2.power) + ': ' + esc(H2.pdesc) + '</span><span>' + esc(H2.aura) + '</span>' + (have ? '<em>In your kingdom · level ' + have.lvl + '</em>' : away ? '<em>On an adventure</em>' : fallen ? '<em>Back in ' + Math.ceil(fallen.t) + 's</em>' : '<button data-act="recruit" data-h="' + key + '" ' + (k.res.gold >= H2.gold ? "" : "disabled") + '>Recruit · ' + ICON.gold + H2.gold + '</button>') + '</div></div>'; }).join("") + '</div>'; }
    if (b.type === "altar") { if (!b.god) h += '<h4>Choose a god</h4>' + godPick(b); else { const G = K.GOD[b.god], cd = Math.ceil(k.pcd[b.god] || 0); h += '<p>' + godIcon(b.god) + ' <b>Blessing:</b> ' + esc(G.bless) + '</p><p><b>' + G.power + ':</b> ' + esc(G.pdesc) + '</p><div class="row"><button class="primary" data-act="power" data-g="' + b.god + '" ' + (cd > 0 ? "disabled" : "") + '>' + (cd > 0 ? "Ready in " + cd + "s" : "Call " + G.power) + '</button></div>'; } }
    if (b.type === "market") { if (K.econ) h += K.econ.marketHtml(S, k); h += '<h4>Swap 100 for 50</h4><div class="trade">' + K.RES.map(a => K.RES.filter(c => c !== a).map(c => '<button data-act="trade" data-a="' + a + '" data-c="' + c + '" ' + (k.res[a] >= 100 ? "" : "disabled") + '>' + ICON[a] + '100 → ' + ICON[c] + '50</button>').join("")).join("") + '</div>'; }
    if (b.type !== "castle") h += '<div class="row"><button data-act="demolish">Knock down (get 30% back)</button></div>';
    return h;
  }
  function godPick(b) { return '<div class="gods">' + Object.entries(K.GOD).map(([g, G]) => { const taken = S.bld.some(x => !x.dead && x.f === 0 && x.type === "altar" && x.god === g);
      return '<button data-act="god" data-g="' + g + '" ' + (taken ? "disabled" : "") + '>' + godIcon(g) + '<b>' + G.name + '</b><span>' + esc(G.bless) + '</span><span><b>' + G.power + ':</b> ' + esc(G.pdesc) + '</span>' + (taken ? "<em>You already have this one</em>" : "") + '</button>'; }).join("") + '</div>'; }
  function unitPanel(u, k) {
    const name = u.hero ? K.HERO[u.hero].name : u.f === 3 ? K.M[u.kind].name : K.U[u.kind].name, who = u.f === 3 ? "Monster" : S.k[u.f].name;
    let h = (u.hero ? '<div class="hero big">' + heroIcon(u.hero) + '<div>' : "") + '<h3>' + esc(name) + (u.hero ? " · level " + u.lvl : "") + '</h3><p class="sub">' + esc(who) + '</p>' + bar(u.hp, u.maxhp, u.f === 3 ? "#e0433a" : null) + '<p class="sub">' + fmt(u.hp) + ' / ' + fmt(u.maxhp) + ' health · hits for ' + Math.round(u.dmg) + '</p>' + (u.hero ? '</div></div>' : "");
    if (u.f !== 0) { if (u.f !== 0) h += '<div class="row"><button class="primary" data-act="attackThis">Send the army after it</button></div>'; return h; }
    if (u.hero) { const H2 = K.HERO[u.hero], cd = Math.ceil(u.pcd || 0); h += bar(u.xp, u.lvl * 100, "#8fb8ff") + '<p class="sub">Experience ' + Math.floor(u.xp) + ' / ' + u.lvl * 100 + '</p><p><b>' + H2.power + ':</b> ' + esc(H2.pdesc) + '</p><p class="sub">' + esc(H2.aura) + '</p>'
      + '<div class="row"><button class="primary" data-act="hpower" ' + (cd > 0 ? "disabled" : "") + '>' + (cd > 0 ? H2.power + " in " + cd + "s" : "Use " + H2.power) + '</button><button data-act="uMove">Move…</button><button data-act="uAttack">Attack…</button><button data-act="uDefend">Guard home</button></div><p class="sub">Tip: with a hero picked, tap the map to send them there.</p>'; }
    else if (u.kind === "villager") h += '<p>' + (u.job ? "Working at the " + B[K.get(S, u.job)?.type || "house"].name.toLowerCase() + "." : "Looking for a job. Build workplaces!") + '</p>';
    else h += armyBox(k);
    return h;
  }
  function act(a, o, d) {
    const k = S.k[0]; K.sfx("click");
    if (a.startsWith("g:")) { K.war.act(a.slice(2), d, ui); hint(); panel(true); hud(); return; }
    if (a === "pickArmy") { if (K.war.pickAll(S, ui)) { hint(); panel(true); } else toast("You have no soldiers yet. Build barracks and train some!", "bad"); return; }
    if (a === "train") run({ a: "queue", b: o.id, k: d.k, n: ui.many ? 5 : 1 });
    else if (a === "many") ui.many = !ui.many;
    else if (a === "recruit") { run({ a: "recruit", h: d.h }); const u = S.units.find(u => u.f === 0 && u.hero === d.h); if (u) ui.sel = u.id; }
    else if (a === "god") { run({ a: "god", b: o.id, g: d.g }); toast(K.GOD[d.g].name + " is blessing your kingdom!", "good"); }
    else if (a === "power") { const r = run({ a: "power", g: d.g }); if (r) toast(r, "bad"); }
    else if (a === "trade") run({ a: "trade", from: d.a, to: d.c });
    else if (a === "mkt") { const r = run({ a: "mkt", r: d.r, buy: d.buy === "1" ? 1 : 0 }); if (r) toast(r, "bad"); }
    else if (a === "demolish") { if (confirm("Knock down this " + B[o.type].name.toLowerCase() + "?")) { run({ a: "demolish", b: o.id }); ui.sel = 0; } }
    else if (a === "defend") { run({ a: "army", o: { type: "defend" } }); toast("The army is defending home.", ""); }
    else if (a === "attackMode") { ui.mode = { kind: "attack", who: "army" }; hint(); }
    else if (a === "moveMode") { ui.mode = { kind: "move", who: "army" }; hint(); }
    else if (a === "attackThis") orderAttack("army", o);
    else if (a === "heroAttack") orderAttack(+d.u, o);
    else if (a === "hpower") { const r = run({ a: "hpower", u: o.id }); if (r) toast(r, "bad"); }
    else if (a === "uMove") { ui.mode = { kind: "move", who: o.id }; hint(); }
    else if (a === "uAttack") { ui.mode = { kind: "attack", who: o.id }; hint(); }
    else if (a === "uDefend") run({ a: "unit", u: o.id, o: { type: "defend" } });
    else if (a === "pet") { const r = run({ a: "fun", w: "pet", p: d.p }); if (r) toast(r, "bad"); }
    else if (a === "eq") { const r = run({ a: "eq", w: d.w }); if (r) toast(r, "bad"); }
    else if (a === "tup") { const r = run({ a: "tup", b: o.id }); if (r) toast(r, "bad"); }
    else if (a === "camp") { const r = run({ a: "camp", b: o.id }); if (r) toast(r, "bad"); }
    else if (a === "horn") { const r = run({ a: "horn" }); if (r) toast(r, "bad"); }
    else if (a === "wless" || a === "wmore") { setWant(o, a === "wmore" ? 1 : -1); }
    else if (a === "wauto") run({ a: "want", b: o.id, v: null });
    panel(true); hud();
  }
  function orderAttack(who, t) {
    const ord = { type: "attack", tid: t.id }; ui.target = { x: t.type ? K.cen(t).x : t.x, y: t.type ? K.cen(t).y : t.y, until: Date.now() + 1500 };
    if (who === "army") { const army = S.units.filter(u => u.f === 0 && u.kind !== "villager" && !u.hero); if (!army.length) { toast("You have no soldiers yet. Build barracks and train some!", "bad"); return; }
      run({ a: "army", o: ord }); toast("Your army of " + army.length + " is marching!", "good"); }
    else run({ a: "unit", u: who, o: ord });
    ui.mode = null; hint();
  }

  // ---------- messages, modals ----------
  function toast(text, kind) { const box = $("msgs"), d = document.createElement("div"); d.className = "msg " + (kind || ""); d.textContent = text; box.prepend(d); while (box.children.length > 4) box.lastChild.remove(); setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 500); }, kind === "bad" || kind === "warn" ? 6000 : 4200); }
  K.onMsg = (t, k) => toast(t, k);
  K.onAltar = b => { ui.sel = b.id; panel(true); toast("Your altar is ready. Choose a god!", "goal"); };
  function modal(html, btns) { const m = $("modal"); m.innerHTML = '<div class="mbox">' + html + '<div class="row end">' + btns.map((b, i) => '<button class="' + (i === btns.length - 1 ? "big" : "") + '" data-m="' + i + '">' + b[0] + '</button>').join("") + '</div></div>'; m.classList.add("on");
    m.querySelectorAll("[data-m]").forEach(b => b.onclick = () => btns[+b.dataset.m][1]()); if (S && !S.mp) S.paused = true; }   // with friends the game never stops for one player's window
  function close() { $("modal").classList.remove("on"); if (S && !S.over && !S.mp) S.paused = false; }
  function kingdoms() { const rows = S.k.map(k => { const army = S.units.filter(u => u.f === k.f && u.kind !== "villager").length;
      return '<tr class="' + (k.f === 0 ? "me" : "") + '"><td><i class="dot" style="background:' + k.col + '"></i>' + esc(k.name) + (k.alive ? "" : " <em>(fallen)</em>") + (k.style !== "player" && !k.human && K.RIVALS[k.f - 1] ? '<small>' + esc(K.RIVALS[k.f - 1].say) + '</small>' : "") + '</td><td>' + (k.alive ? k.pop : 0) + '</td><td>' + (k.alive ? S.landN[k.f] : 0) + '</td><td>' + (k.alive ? army : 0) + '</td><td>' + (k.alive ? S.bld.filter(b => b.f === k.f).length : 0) + '</td></tr>'; }).join("");
    const gifts = S.mp ? S.k.filter(k => k.f !== 0 && k.alive && k.human) : [];
    const giftHtml = gifts.length ? '<h4>Send a gift</h4>' + gifts.map(k => '<div class="row gift"><b>' + esc(k.short) + '</b>' + K.RES.map(r => '<button data-gift="' + k.f + '" data-r="' + r + '" ' + (S.k[0].res[r] >= 100 ? "" : "disabled") + '>' + ICON[r] + '100</button>').join("") + '</div>').join("") : "";
    modal('<h2>The kingdoms</h2>' + (S.mode === "surv" ? '<p class="sub">Survival: every kingdom is on the same side.</p>' : "") + '<table class="kt"><thead><tr><th>Kingdom</th><th>People</th><th>Land</th><th>Army</th><th>Buildings</th></tr></thead><tbody>' + rows + '</tbody></table><p class="sub">Monster lairs left: ' + S.bld.filter(b => b.type === "lair").length + ' · waves survived: ' + (S.waveN - 1) + '</p>' + giftHtml, [["Close", close]]);
    document.querySelectorAll("[data-gift]").forEach(b => b.onclick = () => { const r = run({ a: "gift", to: +b.dataset.gift, r: b.dataset.r }); toast(r || "Sent 100 " + b.dataset.r + " to " + S.k[+b.dataset.gift].short + "!", r ? "bad" : "good"); kingdoms(); }); }
  // ---------- jobs: the king chooses how many people work where (2026-12-28) ----------
  function setWant(b, d) { const D = B[b.type], cur = b.want !== undefined ? Math.min(b.want, D.workers) : D.workers; run({ a: "want", b: b.id, v: Math.max(0, Math.min(D.workers, cur + d)) }); }
  const JOBS = ["farm", "lumber", "quarry", "goldmine"];
  function jobs() {
    const k = S.k[0], mine = S.bld.filter(b => b.f === 0 && b.done && B[b.type].workers), vill = S.units.filter(u => u.f === 0 && u.kind === "villager").length;
    const wantOf = b => b.want !== undefined ? Math.min(b.want, B[b.type].workers) : B[b.type].workers;
    const types = JOBS.filter(t => mine.some(b => b.type === t)).concat([...new Set(mine.map(b => b.type))].filter(t => !JOBS.includes(t)));
    const rows = types.map(t => { const list = mine.filter(b => b.type === t), D = B[t], want = list.reduce((n, b) => n + wantOf(b), 0), now = list.reduce((n, b) => n + b.workers, 0), max = list.length * D.workers;
      return '<tr><td><img src="' + K.iconB(t) + '" alt=""><b>' + (list.length !== 1 ? D.name.replace(/y$/, "ie") + "s" : D.name) + '</b><small>' + list.length + ' built · ' + ICON[D.res] + ' ' + D.res + '</small></td><td class="n">' + now + '<small>working</small></td><td class="ctl"><button data-j="' + t + '" data-d="-1" ' + (want > 0 ? "" : "disabled") + ' aria-label="Fewer">−</button><b>' + want + '</b><small>of ' + max + '</small><button data-j="' + t + '" data-d="1" ' + (want < max ? "" : "disabled") + ' aria-label="More">+</button></td></tr>'; }).join("");
    const wanted = mine.reduce((n, b) => n + wantOf(b), 0), manual = mine.some(b => b.want !== undefined);
    modal('<h2>Jobs</h2><p class="sub">Choose how many villagers work at each kind of place. Soldiers you train come from villagers too.</p>'
      + (types.length ? '<table class="jt"><thead><tr><th>Workplace</th><th>Now</th><th>Wanted</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p>You have no farms, camps, quarries or mines yet. Build some first!</p>')
      + '<p>' + ICON.people + ' Villagers: <b>' + vill + '</b> · jobs wanted: <b>' + wanted + '</b> · ' + (vill > wanted ? '<b>' + (vill - wanted) + '</b> resting at home' : vill < wanted ? '<em>' + (wanted - vill) + ' jobs will stay empty — build houses and farms for more people</em>' : "everyone has a job") + '</p>'
      + '<p class="sub">Tip: tap one building to change only that one.' + (manual ? "" : " Right now your people choose for themselves (food first when it runs low).") + '</p>',
      (manual ? [["Let them choose", () => { run({ a: "wantAuto" }); jobs(); }]] : []).concat([["Done", close]]));
    $("modal").querySelectorAll("[data-j]").forEach(btn => btn.onclick = () => { K.sfx("click"); const t = btn.dataset.j, d = +btn.dataset.d, list = mine.filter(b => b.type === t);
      list.forEach(b => { if (b.want === undefined) run({ a: "want", b: b.id, v: B[t].workers }); }); // first change: take the current plan as the starting point
      const pick = d > 0 ? list.filter(b => b.want < B[t].workers).sort((p, q) => p.want - q.want)[0] : list.filter(b => b.want > 0).sort((p, q) => q.want - p.want)[0];
      if (pick) setWant(pick, d); jobs(); });
  }
  function goals() { modal('<h2>Goals</h2><ul class="goals">' + K.GOALS.map(g => '<li class="' + (S.goals[g.id] ? "done" : "") + '">' + (S.goals[g.id] ? "✓" : "○") + ' ' + esc(g.text) + (g.gold ? ' <small>+' + g.gold + ' gold</small>' : "") + '</li>').join("") + '</ul>', [["Close", close]]); }
  function menu() { modal('<h2>Lantern Keep</h2><p class="sub">Your kingdom saves by itself.</p>', [["How to play", howTo], ["Achievements", () => K.ach.screen(menu)], ["Fog over unexplored land: " + (K.life && K.life.fogOn() ? "on" : "off"), () => { try { if (K.life.fogOn()) localStorage.setItem("lk.fog.off", "1"); else localStorage.removeItem("lk.fog.off"); } catch (e) {} menu(); }], ["Title screen", () => { close(); save(); title(); }], ["Keep playing", close]]); }
  function ending() { const w = S.over.win; save();
    if (S.over.surv !== undefined) { const n = S.over.surv, rec = K.war.saveBest(n); modal('<h2>The monsters broke through</h2><p>You held out for <b>' + n + ' wave' + (n === 1 ? "" : "s") + '</b>' + (rec ? " — a new best!" : " (best: " + K.war.best() + ")") + '</p><p class="sub">Time: ' + Math.floor(S.time / 60) + ' min · monsters defeated: ' + S.stats.kills + '</p>', [["Title screen", () => { close(); if (S.mp) K.net.leave(); else try { localStorage.removeItem(SAVE); } catch (e) {} title(); }]]); return; }
    const HOW = S.over.how && K.WINS[S.over.how];
    if (HOW) { const wk = S.k[S.over.winner]; modal('<h2>' + (w ? 'Victory: ' + HOW.name + '!' : 'The game is over') + '</h2><p>' + (w ? esc(HOW.text) : esc(wk ? wk.name : 'Someone') + ' won: ' + HOW.name + '.') + '</p><p class="sub">Time: ' + Math.floor(S.time / 60) + ' min · waves survived: ' + (S.waveN - 1) + '</p>', [['Read the chronicle', () => { close(); K.story.court('chron'); }], ['Title screen', () => { close(); if (S.mp) K.net.leave(); else try { localStorage.removeItem(SAVE); } catch (e) {} title(); }]]); return; }
    if (S.mp) { const wk = S.over.winner >= 0 && S.k[S.over.winner]; modal('<h2>' + (w ? "You are the High King!" : "The game is over") + '</h2><p>' + (w ? "Every other kingdom has fallen. The land is yours!" : wk ? esc(wk.name) + " is the last kingdom standing." : "No kingdom is left standing.") + '</p>', [["Title screen", () => { close(); K.net.leave(); title(); }]]); return; }
    modal('<h2>' + (w ? "You are the High King!" : "Your castle has fallen") + '</h2><p>' + (w ? "Both rival kingdoms have fallen and the land is yours." : "Monsters or a rival kingdom broke through. Try building more towers, an army and an altar earlier.") + '</p><p class="sub">Time: ' + Math.floor(S.time / 60) + ' min · waves survived: ' + (S.waveN - 1) + ' · monsters defeated: ' + S.stats.kills + ' · lairs destroyed: ' + S.stats.lairs + '</p>',
      [["Title screen", () => { close(); try { localStorage.removeItem(SAVE); } catch (e) {} title(); }], ["New kingdom", () => { close(); start(K.newGame(S.diff)); }]]); }

  // ---------- input ----------
  const ptrs = new Map(); let drag = null, pinch = null;
  function pick(w) {
    let best = null, bd = 0.9; for (const u of S.units) { if (u.hp <= 0) continue; const d = Math.hypot(u.x - w.x, u.y - w.y - (u.hero ? 0.4 : 0)) - (u.hero ? 0.3 : 0) - (u.kind === "villager" ? -0.2 : 0); if (d < bd) { bd = d; best = u; } }
    if (best) return best;
    const i = K.idx(Math.floor(w.x), Math.floor(w.y)); return K.inMap(Math.floor(w.x), Math.floor(w.y)) && S.occ[i] ? K.get(S, S.occ[i]) : null;
  }
  function tap(sx, sy, touch) {
    const w = toWorld(sx, sy);
    if (ui.place) { const D = B[ui.place], x = Math.floor(w.x - D.size / 2 + 0.5), y = Math.floor(w.y - D.size / 2 + 0.5), c = K.canPlace(S, 0, ui.place, x, y);
      if (touch && (!ui.ghost || ui.ghost.x !== x || ui.ghost.y !== y)) { ui.ghost = { type: ui.place, x, y, ok: c.ok, why: c.why }; hint(); return; }
      if (!c.ok) { toast(c.why, "bad"); return; } if (!K.afford(S.k[0], D.cost)) { toast("Not enough " + Object.keys(D.cost).find(r => S.k[0].res[r] < D.cost[r]) + "!", "bad"); return; }
      const r = run({ a: "place", t: ui.place, x, y }); if (!r) { ui.ghost = touch ? null : ui.ghost; if (!K.afford(S.k[0], D.cost) || ui.place === "altar" || ui.place === "herohall" || ui.place === "castle") stopPlacing(); else hint(); } return; }
    const o = pick(w);
    if (!ui.place && K.fun && K.fun.tap(S, ui, w)) return;
    if (ui.walk && K.walk.tap(S, ui, w, o)) return;
    if (ui.mode) { const m = ui.mode;
      if (m.kind === "attack") { if (o && o.f !== 0 && (o.type || o.hp > 0)) orderAttack(m.who, o); else toast("Tap an enemy or a monster lair.", "bad"); return; }
      if (m.kind === "patrol") { if (K.war.tapGroup(S, ui, w, null)) return; }
      if (m.kind === "move") { const ord = { type: "move", x: w.x, y: w.y }; ui.target = { x: w.x, y: w.y, until: Date.now() + 1200 };
        if (m.who === "army") run({ a: "army", o: ord }); else run({ a: "unit", u: m.who, o: ord });
        ui.mode = null; hint(); return; } }
    // stage 5: troops are picked — tap the ground to march in formation, an enemy to attack; your own soldier picks that one instead
    if (!ui.sel && K.war && K.war.live(S, ui).length && K.war.tapGroup(S, ui, w, o)) { hint(); panel(true); return; }
    if (o && !o.type && o.f === 0 && o.kind !== "villager" && !o.hero && o.hp > 0) { ui.group = [o.id]; ui.sel = 0; ui.mode = null; K.sfx("click"); hint(); panel(true); hud(); return; }
    ui.group = [];
    // a hero is picked: tapping the ground sends them, tapping an enemy attacks
    const cur = ui.sel ? K.get(S, ui.sel) : null;
    if (cur && cur.hero && cur.f === 0 && cur.hp > 0 && (!o || o.f !== 0)) { if (o && o.f !== 0) { run({ a: "unit", u: cur.id, o: { type: "attack", tid: o.id } }); ui.target = { x: o.type ? K.cen(o).x : o.x, y: o.type ? K.cen(o).y : o.y, until: Date.now() + 1200 }; } else { run({ a: "unit", u: cur.id, o: { type: "move", x: w.x, y: w.y } }); ui.target = { x: w.x, y: w.y, until: Date.now() + 1200 }; } return; }
    ui.sel = o ? o.id : 0; K.sfx("click"); hint(); panel(true); hud();
  }
  function bindInput() {
    cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY, sx: e.offsetX, sy: e.offsetY, t: Date.now() });
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; drag = null; } else drag = { x: e.offsetX, y: e.offsetY, moved: false, wall: ui.place === "wall", box: !ui.place && (ui.boxMode || e.shiftKey) }; ac(); });
    cv.addEventListener("pointermove", e => { const p = ptrs.get(e.pointerId);
      if (!p) { if (ui.place && e.pointerType === "mouse" && S) { const w = toWorld(e.offsetX, e.offsetY), D = B[ui.place], x = Math.floor(w.x - D.size / 2 + 0.5), y = Math.floor(w.y - D.size / 2 + 0.5); if (!ui.ghost || ui.ghost.x !== x || ui.ghost.y !== y) { const c = K.canPlace(S, 0, ui.place, x, y); ui.ghost = { type: ui.place, x, y, ok: c.ok, why: c.why }; hint(); } } return; }
      p.x = e.offsetX; p.y = e.offsetY;
      if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; zoomAt(mx, my, pinch.z * d / pinch.d); return; }
      if (drag && drag.box && S) { if (!drag.moved && Math.hypot(e.offsetX - p.sx, e.offsetY - p.sy) > 8) drag.moved = true; if (drag.moved) ui.box = { x0: p.sx, y0: p.sy, x1: e.offsetX, y1: e.offsetY }; return; }
      if (drag && drag.wall && ui.place === "wall" && S) { if (!drag.moved && Math.hypot(e.offsetX - p.sx, e.offsetY - p.sy) > 8) drag.moved = true; if (drag.moved) { const w = toWorld(e.offsetX, e.offsetY), x = Math.floor(w.x), y = Math.floor(w.y), key = x + ',' + y;
          if (drag.last !== key) { drag.last = key; if (K.canPlace(S, 0, 'wall', x, y).ok && K.afford(S.k[0], B.wall.cost)) run({ a: 'place', t: 'wall', x, y }); } } return; }
      if (drag) { const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (!drag.moved && Math.hypot(e.offsetX - p.sx, e.offsetY - p.sy) > 8) drag.moved = true; if (drag.moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); } drag.x = e.offsetX; drag.y = e.offsetY; } });
    const up = e => { const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
      if (p && drag && drag.box && drag.moved && S) { const n = K.war.boxPick(S, ui, toWorld(p.sx, p.sy), toWorld(e.offsetX, e.offsetY)); ui.box = null; ui.boxMode = false; ui.mode = null; if (!n) toast("No soldiers in that box.", "bad"); else K.sfx("click"); hint(); panel(true); hud(); }
      else if (p && drag && !drag.moved && Date.now() - p.t < 600 && S) tap(e.offsetX, e.offsetY, e.pointerType !== "mouse"); if (!ptrs.size) drag = null; };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", e => { ptrs.delete(e.pointerId); drag = null; pinch = null; ui.box = null; });
    cv.addEventListener("wheel", e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)); }, { passive: false });
    cv.addEventListener("contextmenu", e => e.preventDefault());
    const keys = new Set(); addEventListener("keydown", e => { if (!S || !$("game").classList.contains("on")) return; if (e.target.tagName === "INPUT") return;
      if ((e.key === "h" || e.key === "H") && !e.ctrlKey && !e.metaKey && !$("modal").classList.contains("on")) { const r = run({ a: "horn" }); if (r) toast(r, "bad"); hud(); panel(true); return; }
      if ((e.key === "j" || e.key === "J") && !e.ctrlKey && !e.metaKey) { if ($("modal").classList.contains("on")) close(); else jobs(); return; }
      if ((e.key === "k" || e.key === "K") && !e.ctrlKey && !e.metaKey && !$("modal").classList.contains("on")) { K.walk.toggle(); return; }
      if ((e.key === "e" || e.key === "E" || e.key === "r" || e.key === "R") && ui.walk && !$("modal").classList.contains("on")) { K.walk.act(e.key === "r" || e.key === "R"); return; }
      if ((e.key === "g" || e.key === "G") && !e.ctrlKey && !e.metaKey && !$("modal").classList.contains("on")) { if (K.war.pickAll(S, ui)) { K.sfx("click"); hint(); panel(true); } else toast("You have no soldiers yet.", "bad"); return; }
      if (e.key === "Escape") { if (ui.place) stopPlacing(); else if (ui.boxMode) { ui.boxMode = false; hint(); } else if (ui.mode) { ui.mode = null; hint(); } else { ui.sel = 0; ui.group = []; hint(); panel(true); } }
      else if (e.key === " ") { e.preventDefault(); S.paused = !S.paused; hud(); } else if (e.key === "+" || e.key === "=") zoomAt(view.w / 2, view.h / 2, cam.z * 1.15); else if (e.key === "-") zoomAt(view.w / 2, view.h / 2, cam.z / 1.15);
      else keys.add(e.key.toLowerCase()); }); addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
    K._keys = keys;
    $("mini").addEventListener("pointerdown", e => { const r = $("mini").getBoundingClientRect(); const go = ev => { centerOn((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H); }; go(e); const mv = ev => go(ev); const end = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", end); }; addEventListener("pointermove", mv); addEventListener("pointerup", end); });
    $("panel").addEventListener("pointerdown", () => { panelHold = Date.now() + 700; }); $("panel").addEventListener("pointermove", () => { panelHold = Math.max(panelHold, Date.now() + 350); });
    $("troopBtn").onclick = () => { K.sfx("click"); ui.boxMode = !ui.boxMode; ui.place = null; ui.ghost = null; ui.mode = null; paintBuild(); hint(); hud(); };
    $("pause").onclick = () => { S.paused = !S.paused; hud(); }; $("speed").onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1; hud(); };
    $("kBtn").onclick = kingdoms; $("jobsBtn").onclick = jobs; $("res").onclick = e => { if (e.target.closest("#peopleBtn")) { K.sfx("click"); jobs(); } }; $("goal").onclick = goals; $("menuBtn").onclick = menu; $("homeBtn").onclick = () => { if (!K.get(S, S.k[0].castle)) return; const c = K.cen(K.get(S, S.k[0].castle)); centerOn(c.x, c.y); ui.sel = S.k[0].castle; panel(true); };
    addEventListener("resize", resize);
  }
  function zoomAt(sx, sy, z) { z = Math.max(0.45, Math.min(2.2, z)); const w = toWorld(sx, sy); cam.z = z; cam.x = w.x * TILE - sx / z; cam.y = w.y * TILE - sy / z; clampCam(); }

  // ---------- loop ----------
  function frame(ts) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts; if (!S || !$("game").classList.contains("on")) return;
    const ks = K._keys; if (ks && ks.size && !ui.walk) { const v = 600 * dt / cam.z; if (ks.has("a") || ks.has("arrowleft")) cam.x -= v; if (ks.has("d") || ks.has("arrowright")) cam.x += v; if (ks.has("w") || ks.has("arrowup")) cam.y -= v; if (ks.has("s") || ks.has("arrowdown")) cam.y += v; clampCam(); }
    if (K.net && K.net.guest) K.net.step(S, dt);   // a friend's screen: the host's game moves things, we only glide them
    else if (!S.paused && !S.over) { acc += dt * S.speed; let n = 0; while (acc >= 0.05 && n++ < 12) { K.step(S, 0.05); acc -= 0.05; } if (n >= 12) acc = 0; }
    if (S.over && !S.endShown) { S.endShown = true; ending(); }
    if (ui.target && Date.now() > ui.target.until) ui.target = null;
    K.render(S, cx, cam, view, ui, ts / 1000);
    if ((K._achT = (K._achT || 0) + dt) > 2) { K._achT = 0; K.ach && K.ach.check(S); }
    K.walk && K.walk.frame(S, dt, ui, cam, view, K._keys); K.fun && K.fun.frame(S);
    if ((hudT += dt) > 0.25) { hudT = 0; hud(); panel(false); K.drawMini(S, mcx, mini.width, cam, view); $("paused").hidden = !S.paused || $("modal").classList.contains("on"); }
    if ((saveT += dt) > 15) { saveT = 0; save(); }
  }
  addEventListener("DOMContentLoaded", () => {
    cv = $("cv"); cx = cv.getContext("2d"); mini = $("mini"); mcx = mini.getContext("2d");
    bindInput(); resize(); title(); requestAnimationFrame(frame);
  });
  K.ui = { start, title, toast, tap, panel, hud, hint, ui, cam, view, toWorld, save, SAVE, modal, close, run, state: () => S };
})();
