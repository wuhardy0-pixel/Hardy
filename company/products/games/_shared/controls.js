// Controls guide for every Hardy game (2026-12-02, Barbara: "add control guides to every game").
// The game server adds <script src="/play/_controls.js" data-game="…"> to each game page, so no game needs its own copy.
// It shows a small "🎮 Controls" button; clicking it (or pressing ?) opens the guide. The first visit to a game opens it once.
// While the guide is open, keys and clicks go to the guide only, not to the game.
(function () {
  "use strict";
  var me = document.currentScript || document.querySelector('script[src*="_controls.js"]');
  var game = (me && me.getAttribute("data-game")) || "";

  // each guide: title, goal, sections of [keys, what it does]; pos = where the button sits so it doesn't cover the game's own buttons
  var G = {
    blocks: { title: "Blockwild", goal: "Explore an endless block world, dig, build, craft and survive the night.",
      sections: [["Moving", [["Click the game", "start playing (the mouse then steers your view — [Esc] frees it)"], ["Move the mouse", "look around"], ["[W] [A] [S] [D]", "walk"], ["[Space]", "jump · tap twice in Creative to fly (then [Space] up, [Shift] down)"], ["[Shift]", "run · get off a horse, boat or minecart"], ["[C]", "crouch: creep slowly and quietly and fit through one-block gaps (the deep dark's Listener can't hear you) · climb down scaffolding · on a phone tap 🧎"]]],
        ["Doing things", [["Left click", "dig a block · hit a creature (hold to keep digging)"], ["Right click or [F]", "place a block · use, eat, open, ride, trade"], ["[R]", "change the Sunsteel blade's Form (on a phone it changes by itself after each use)"], ["Hold right click", "pull a bow · raise a shield · zoom a spyglass · brush sand · load a crossbow · throw a trident"], ["[Shift] + right click", "place a block against a chest or furnace instead of opening it"], ["[1]–[9] or mouse wheel", "choose a hotbar slot"], ["[E]", "inventory and crafting (click to pick up, right-click for half, shift-click to send across)"], ["[Esc]", "close a window · pause"]]]],
      tip: "Torches keep monsters away, and a bed lets you skip the night (skip it 3 nights running and Gloom wings come). Keep a Life charm in your hotbar to be saved once. Ring a bell to spot monsters through walls; throw a wind charge at your feet to jump high. Keep your eyes on a Stillwood — it only moves when you look away. Right-click an armour stand with nothing in hand to swap outfits. Beat a Bandit captain, then visit a village, for a raid. Left-click a Wailer's fireball to punch it back; blow a ram horn to make monsters run. A grappling hook pulls you up walls (Space to climb on, Shift to let go). Look out for little Moss gnomes hiding in the grass! In a hot-air balloon: Space rises, C sinks, Shift gets out. Climb a beanstalk with W or Space. Ride a zip line by right-clicking its post; Shift lets go. Rainbow boots: hold C to drop down. On a sled or a Cloud wailer, Shift gets off. Shift + right-click with the bubble wand blows a big bubble to float in. With a jetpack on, jump and hold Space to fly (bring coal). Hold a pogo stick to bounce; a watering can helps crops grow. A magic mirror takes you home to your bed. Keep a cloud in a bottle to jump twice. Feed sea turtles kelp for scutes. A pet whistle calls your pets. Don't hit llamas — they spit! Wear leather boots in powder snow. A conduit in water lets you breathe. Tap trees for maple syrup. Soul sand under water makes a bubble lift. Pop gift balloons with arrows or snowballs. Toss an emerald into a wishing well to make a wish. Hold an umbrella to float down safely. Chalk draws arrows on the ground. A treehouse kit builds a treehouse around a tree trunk. Feed a hedgehog an apple and it looks after your crops. Plant carrots and potatoes on farmland. Every pocket chest holds the same things. Check your mailbox every game day for a letter and a present. To play with a friend, pick 👫 Play with a friend in the pause menu; press T to chat. Press [Esc] for 🧩 Mods (moon jump, super speed, rainbow trail…) and 🛡️ Admin tools in your own world. Break a lucky block for a surprise! Press [M] to turn the sound off or on. Turn on the 🔥 Elemental mod, then beat elemental monsters at night for their cores and craft elemental blasters (right-click to fire). Watch out for raptors and the Rex in the jungle at night!" },
    nova: { title: "Nova Blast", goal: "Fly your ship, shoot down every wave of enemies and grab power-ups.",
      sections: [["Computer", [["Arrow keys or [W] [A] [S] [D]", "fly the ship"], ["[Space]", "shoot — hold it to keep firing"], ["[B] or [Shift]", "drop a bomb"], ["Hold the mouse and drag", "fly and shoot"], ["[Space] / [Enter] / click", "start, or play again"], ["[P] or [Esc] or ⏸", "pause"]]],
        ["Phone or tablet", [["Drag your finger", "fly — the ship stays just above your finger and fires"], ["Hold 🔥", "fire"], ["Tap 💣", "bomb"]]]],
      tip: "Bombs clear the whole screen — save them for big waves." },
    quest: { title: "Critter Quest", goal: "Explore four regions, battle wild critters and catch all 32.",
      sections: [["Exploring", [["Arrow keys or [W] [A] [S] [D]", "walk (hold to keep walking)"], ["[Space] or [Enter]", "talk · OK · close a message"], ["[M]", "your menu — items, team, selling ([Esc] closes it)"], ["[P] or [Esc] or ⏸", "pause"]]],
        ["Battles", [["[1]", "fight"], ["[2]", "special moves"], ["[3]", "items"], ["[4]", "catch the critter"], ["[5]", "run away"], ["Arrow keys + [Space]", "pick from a list · ◀ goes back"]]],
        ["Shop", [["▲ ▼ then [Space]", "pick and buy"], ["◀", "leave"]]],
        ["Phone or tablet", [["▲ ◀ ▶ ▼ pad", "walk"], ["●", "talk / OK"], ["MENU", "your menu"], ["Tap", "menu rows, battle buttons and shop items"]]]] },
    zsy: { title: "Zheng Shang You", goal: "Be the first to get rid of all your cards.",
      sections: [["Your turn", [["Click or tap a card", "pick it (tap again to put it back)"], ["Play or [Enter]", "play the cards you picked"], ["Pass or [Space]", "pass when you can't beat the table"], ["Hint", "get help choosing cards"]]],
        ["Starting", [["📱 One phone / 🌐 Online room", "play together on one device, or online with a 4-letter room code"], ["Seats", "choose 2–5 players, each a 🧑 person or 🤖 computer, then Deal the cards"], ["Show my cards", "tap after the phone is passed to you"]]],
        ["Any time", [["[P] or [Esc] or ☰", "pause (New game is in there too)"]]]] },
    latin: { title: "Elemental Latin", goal: "Walk the world, tame familiars and win duels by building Latin spells.",
      sections: [["Walking", [["Arrow keys", "walk one tile"], ["[Space] or Go", "do the action where you stand"], ["Click or tap a tile", "step towards it"], ["Arrow pad", "walk on a phone"]]],
        ["Duels", [["Tap a word, then its ending", "build the spell — then a verb and its ending"], ["Cast ✦ or [Enter]", "throw the spell"], ["Hint", "get a tip"], ["＋ keep this as a skill", "save a spell to reuse with one tap"]]],
        ["Any time", [["⛺ Camp", "choose your familiar, outfit and hat"], ["📖", "the grammar book"], ["[P] or [Esc] or ☰", "pause"]]]] },
    elementum: { title: "Elementum", goal: "Explore the town and the wilds, build, trade, do jobs and play with pets and friends.",
      sections: [["Moving", [["Click the game", "lock the mouse, then move it to look around"], ["[W] [A] [S] [D] or arrows", "walk"], ["[Shift]", "run"], ["[Space]", "jump (in a car: brake)"]]],
        ["Doing things", [["Left click or [F]", "punch, or use what you hold"], ["[T]", "talk, use, sit, pick up — whatever the yellow Use button says (also shoots the soccer ball)"], ["[1]–[9] or mouse wheel", "choose a hotbar slot"], ["[Q] / [R]", "change crystal / reload"], ["[E], [I] or [Tab]", "bag and forge"], ["[G]", "drop what you hold (or money)"], ["[X]", "throw a snowball (in the snow)"], ["[V]", "pass the soccer ball"]]],
        ["Menus", [["[P]", "orders"], ["[M]", "rooms — play online with friends"], ["[B]", "robot jobs"], ["[C]", "call your pets"], ["[H]", "the game's own list of keys"], ["[Esc]", "close · pause"]]],
        ["Phone or tablet", [["Joystick + drag", "walk and look"], ["JUMP, RUN, FIRE, 🎒", "jump, run on/off, use, bag"], ["⇄", "swap the camera side"]]]] },
    fifa: { title: "Football Sim", goal: "Win the league and run your squad, tactics and transfers.", pos: { top: "62px", left: "12px" }, mpos: { top: "62px", left: "8px" },
      sections: [["Attacking", [["[W] [A] [S] [D] or arrows", "run"], ["[Shift]", "sprint"], ["[Space]", "pass (hold longer = longer pass; a tap out wide near goal = cross)"], ["Hold [K], let go in the green", "shoot ([E] curled · [1] low · [2] high)"], ["[K] then [Space]", "fake shot"], ["[L]", "through ball"], ["[Q]", "skill move"]]],
        ["Defending", [["[Space] near the ball", "tackle"], ["[J]", "sliding tackle"], ["[E]", "jockey — stay between the attacker and your goal"], ["Hold [X]", "a team-mate presses"], ["[C]", "switch to the player nearest the ball"]]],
        ["Penalties and free kicks", [["Arrows to aim, hold [K]", "let go in the green to shoot (the computer moves your keeper)"]]],
        ["Menus", [["[P] or [Esc] or ⏸", "pause"], ["[M]", "team menu and subs"], ["[T]", "league table"], ["[V]", "camera"], ["[N]", "commentary on/off"], ["[H]", "hide the controls box"], ["[R] or [6]", "next match (at full time)"]]],
        ["Phone or gamepad", [["Joystick + buttons", "SHOOT, PASS, THRU, SKILL, CURL, SLIDE, TACKLE, SWITCH, JOCKEY, PRESS, RUN"], ["Gamepad", "works too"]]]] },
    strike: { title: "Nova Strike", goal: "Blast the enemies and get through all 4 worlds — with a friend on the same keyboard if you like.",
      sections: [["Player 1", [["Arrow keys", "fly"], ["[Space]", "shoot"]]], ["Player 2", [["[W] [A] [S] [D]", "fly"], ["[1]", "shoot"]]],
        ["Math power-up", [["Type the answer + [Enter]", "or click SUBMIT — you can't shoot while the question is open"]]],
        ["Buttons", [["START MISSION / RETRY / PLAY AGAIN", "start or try again"]]]],
      tip: "There is no pause button in this game." },
    pokemon: { title: "Pokémon Adventure", goal: "Explore, battle trainers and win 3 badges.",
      sections: [["Walking", [["Arrow keys or [W] [A] [S] [D]", "walk"], ["[Enter], [Space] or [Z]", "talk · next line"], ["[Esc] or [M]", "menu — Pokémon, Bag, Save, New Game"]]],
        ["Battles", [["Arrow keys", "move the cursor"], ["[Enter] or [Space]", "choose Fight, Bag or Run"], ["[Esc] or [B]", "go back (on the first menu: run away)"]]],
        ["Your team", [["[Enter] or [Space]", "treat a Pokémon"], ["[S]", "swap order (press on two Pokémon)"], ["[E]", "equip a weapon"], ["[X]", "sell"], ["[Esc] or [B]", "close"]]],
        ["Title and shop", [["Arrows + [Enter]", "choose · buy"], ["[N]", "new game (title screen)"], ["[Esc] or [B]", "leave the shop"]]]],
      tip: "This one is played with the keyboard." },
    freecell: { title: "C·Mind FreeCell", goal: "Move all 52 cards to the four home piles, one suit each, Ace up to King.",
      sections: [["Moving cards", [["Click a card", "pick it up (lower in a column = that card and all on top)"], ["Click where it goes", "a column, a free cell, an empty column or a home pile"], ["Click it again", "put it back down"], ["Double-click a top card", "send it straight home"]]],
        ["Rules", [["Columns", "go down by one and change colour: red, black, red…"], ["Free cells", "hold one card each — more empty cells and columns let you move bigger stacks"]]],
        ["Buttons", [["Hint", "show a good move (again for the next)"], ["Undo", "take back your last move"], ["Restart", "same deal again"], ["New game", "new cards"]]]],
      tip: "Safe cards fly home by themselves." }
  };

  var g = G[game];
  if (!g) return;

  var css = document.createElement("style");
  css.textContent =
    "#hwcBtn{position:fixed;z-index:2147483000;font:700 13px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#fff;background:rgba(18,22,40,.72);" +
    "border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:8px 12px;cursor:pointer;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);" +
    "box-shadow:0 2px 10px rgba(0,0,0,.3);user-select:none;-webkit-user-select:none}" +
    "#hwcBtn:hover{background:rgba(40,48,86,.9)}#hwcBtn:focus-visible{outline:2px solid #ffd34d;outline-offset:2px}" +
    "#hwcBtn.pulse{animation:hwcPulse 1.4s ease-in-out 3}@keyframes hwcPulse{50%{box-shadow:0 0 0 6px rgba(255,211,77,.45)}}" +
    "#hwcBack{position:fixed;inset:0;z-index:2147483001;background:rgba(4,6,16,.62);display:flex;align-items:center;justify-content:center;padding:16px}" +
    "#hwcBack[hidden]{display:none}" +
    "#hwcCard{background:#161b30;color:#eef1fb;border:1px solid rgba(255,255,255,.16);border-radius:16px;max-width:560px;width:100%;max-height:86vh;overflow:auto;" +
    "padding:20px 22px 18px;font:15px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.5);position:relative}" +
    "#hwcCard h2{margin:0 34px 4px 0;font-size:21px;line-height:1.25}#hwcCard .goal{margin:0 0 12px;color:#b9c2e0}" +
    "#hwcCard h3{margin:14px 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#ffd34d}" +
    "#hwcCard table{border-collapse:collapse;width:100%}#hwcCard td{padding:5px 0;vertical-align:top;border-top:1px solid rgba(255,255,255,.07)}" +
    "#hwcCard td.k{white-space:nowrap;padding-right:14px;width:1%}" +
    "#hwcCard kbd{display:inline-block;min-width:22px;text-align:center;font:700 12px/1 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:#2b3358;" +
    "border:1px solid #4a5590;border-bottom-width:3px;border-radius:6px;padding:4px 6px;margin:1px 2px 1px 0}" +
    "#hwcCard .tip{margin:14px 0 0;padding:9px 12px;border-radius:10px;background:rgba(255,211,77,.1);color:#ffe9a6;font-size:14px}" +
    "#hwcX{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:#2b3358;color:#fff;font:700 18px/1 system-ui;cursor:pointer}" +
    "#hwcX:hover{background:#3b4578}#hwcCard .foot{margin:12px 0 0;font-size:12px;color:#8e97b8}" +
    "@media (max-width:480px){#hwcCard{padding:16px 14px}#hwcCard td.k{white-space:normal;width:38%}}";
  document.head.appendChild(css);

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  // "[W] [A] [S] [D]" style: words in square brackets become key caps
  var keysHtml = function (s) { return esc(s).replace(/\[([^\]]+)\]/g, "<kbd>$1</kbd>"); };

  var html = '<button id="hwcX" aria-label="Close the controls guide">✕</button><h2>🎮 ' + esc(g.title) + " — controls</h2>";
  if (g.goal) html += '<p class="goal">' + esc(g.goal) + "</p>";
  g.sections.forEach(function (sec) {
    html += "<h3>" + esc(sec[0]) + "</h3><table>";
    sec[1].forEach(function (r) { html += '<tr><td class="k">' + keysHtml(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; });
    html += "</table>";
  });
  if (g.tip) html += '<p class="tip">💡 ' + esc(g.tip) + "</p>";
  html += '<p class="foot">Press <kbd>?</kbd> or the 🎮 button any time to see this again.</p>';

  var btn = document.createElement("button");
  btn.id = "hwcBtn"; btn.type = "button"; btn.textContent = "🎮 Controls"; btn.title = "How to play (press ?)";
  // computer: bottom-left (or the game's own spot); phones and tablets: a small 🎮 at the top centre, clear of the on-screen pads
  var touch = window.matchMedia && matchMedia("(pointer:coarse)").matches;
  if (touch) { btn.textContent = "🎮"; btn.setAttribute("aria-label", "Controls"); btn.style.padding = "7px 10px"; }
  var pos = touch ? (g.mpos || { top: "6px", left: "50%", transform: "translateX(-50%)" }) : (g.pos || { bottom: "12px", left: "12px" });
  for (var k in pos) btn.style[k] = pos[k];
  var back = document.createElement("div");
  back.id = "hwcBack"; back.hidden = true;
  back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", g.title + " controls");
  back.innerHTML = '<div id="hwcCard">' + html + "</div>";

  var isOpen = function () { return !back.hidden; };
  function open() { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); back.hidden = false; btn.classList.remove("pulse"); var x = document.getElementById("hwcX"); if (x) x.focus(); }
  function close() { back.hidden = true; btn.blur(); }

  // the game must not see clicks, taps or keys meant for the guide
  ["pointerdown", "mousedown", "mouseup", "click", "touchstart", "touchend", "wheel", "contextmenu"].forEach(function (t) {
    btn.addEventListener(t, function (e) { e.stopPropagation(); }, false);
    back.addEventListener(t, function (e) { e.stopPropagation(); }, false);
  });
  btn.addEventListener("click", function (e) { e.preventDefault(); isOpen() ? close() : open(); });
  back.addEventListener("click", function (e) { if (e.target === back || e.target.id === "hwcX") close(); });
  addEventListener("keydown", function (e) {
    var typing = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable);
    if (isOpen()) {
      if (e.key === "Escape" || e.key === "?" || e.key === "Enter" || e.key === " ") close();
      if (e.key !== "Tab") { e.preventDefault(); }
      e.stopImmediatePropagation(); return;
    }
    if (e.key === "?" && !typing) { e.preventDefault(); e.stopImmediatePropagation(); open(); }
  }, true);
  addEventListener("keyup", function (e) { if (isOpen()) e.stopImmediatePropagation(); }, true);

  function mount() {
    document.body.appendChild(btn); document.body.appendChild(back);
    var seen = null; try { seen = localStorage.getItem("hw.controls.seen." + game); localStorage.setItem("hw.controls.seen." + game, "1"); } catch (e) {}
    if (!seen) { open(); btn.classList.add("pulse"); }
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
  window.__hwControls = { open: open, close: close, game: game };
})();
