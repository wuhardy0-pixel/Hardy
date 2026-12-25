/* Town Tycoon — our own property-trading board game (Barbara, 2026-12-24).
   28-space loop board, 6 colour groups, transit stops, utilities, Lucky Break / Town News cards,
   houses + hotels, mortgages, trading, Time Out. Play the computer, 2–4 people on one screen, or 2–4 online.
   Online (2026-12-25): the whole game G travels as the room state; only the browser whose turn it is acts and
   sends G (dice, cards and shuffles happen there); watchers replay the hop from G.anim. Trade offers go in G.offer
   with next = the player asked. See README "Online".
   Contract: see ../README.md. Test hooks on the returned object: state(), autoplay(on), setDice(a,b), begin(opts). */
(function () {
  "use strict";
  const ROUNDS = 20;
  let GONE_MS = 60000;   // online: skip a player's turn after they've been gone this long
  let onlineQuick = null; // online: the host's last Quick/Full pick, so "Play again" starts straight away
  const GROUPS = {
    A: { name: "Sweet Street", color: "#ff6fae", house: 50 },
    B: { name: "Robot Town", color: "#ff9636", house: 50 },
    C: { name: "Space Port", color: "#e8b81e", house: 100 },
    D: { name: "Magic Hills", color: "#2fb45f", house: 100 },
    E: { name: "Seaside", color: "#2f9cf0", house: 150 },
    F: { name: "Sky High", color: "#9461ff", house: 200 },
  };
  const SPACES = [
    { t: "start", name: "Start", em: "🚩" },
    { t: "street", g: "A", name: "Cupcake Lane", em: "🧁", price: 60, rent: [2, 10, 30, 90, 160, 250] },
    { t: "lucky", name: "Lucky Break", em: "🍀" },
    { t: "street", g: "A", name: "Gumdrop Alley", em: "🍬", price: 60, rent: [4, 20, 60, 180, 320, 450] },
    { t: "transit", name: "Bus Depot", em: "🚌", price: 200 },
    { t: "tax", name: "Town Tax", em: "🧾", amount: 100 },
    { t: "street", g: "B", name: "Robot Road", em: "🤖", price: 100, rent: [6, 30, 90, 270, 400, 550] },
    { t: "timeout", name: "Time Out", em: "⏳" },
    { t: "street", g: "B", name: "Gadget Grove", em: "⚙️", price: 100, rent: [6, 30, 90, 270, 400, 550] },
    { t: "util", name: "Power Plant", em: "⚡", price: 150 },
    { t: "street", g: "B", name: "Laser Lane", em: "🔦", price: 120, rent: [8, 40, 100, 300, 450, 600] },
    { t: "transit", name: "Train Station", em: "🚂", price: 200 },
    { t: "street", g: "C", name: "Comet Court", em: "☄️", price: 140, rent: [10, 50, 150, 450, 625, 750] },
    { t: "news", name: "Town News", em: "📰" },
    { t: "park", name: "Town Park", em: "🌳" },
    { t: "street", g: "C", name: "Rocket Row", em: "🚀", price: 160, rent: [12, 60, 180, 500, 700, 900] },
    { t: "lucky", name: "Lucky Break", em: "🍀" },
    { t: "street", g: "D", name: "Dragon Drive", em: "🐉", price: 180, rent: [14, 70, 200, 550, 750, 950] },
    { t: "transit", name: "Ferry Dock", em: "⛴️", price: 200 },
    { t: "street", g: "D", name: "Wizard Way", em: "🧙", price: 180, rent: [14, 70, 200, 550, 750, 950] },
    { t: "street", g: "D", name: "Unicorn Hill", em: "🦄", price: 200, rent: [16, 80, 220, 600, 800, 1000] },
    { t: "gotimeout", name: "Go to Time Out", em: "🚨" },
    { t: "street", g: "E", name: "Parrot Pier", em: "🦜", price: 220, rent: [18, 90, 250, 700, 875, 1050] },
    { t: "street", g: "E", name: "Treasure Trail", em: "💎", price: 240, rent: [20, 100, 300, 750, 925, 1100] },
    { t: "util", name: "Water Works", em: "💧", price: 150 },
    { t: "transit", name: "Airship Port", em: "🎈", price: 200 },
    { t: "street", g: "F", name: "Starlight Street", em: "⭐", price: 300, rent: [26, 130, 390, 900, 1100, 1275] },
    { t: "street", g: "F", name: "Moonbeam Manor", em: "🌙", price: 350, rent: [35, 175, 500, 1100, 1300, 1500] },
  ];
  const GIDX = {};
  SPACES.forEach((s, i) => { if (s.g) (GIDX[s.g] = GIDX[s.g] || []).push(i); });
  const TRANSIT = [4, 11, 18, 25], UTILS = [9, 24];
  const CARDS = {
    lucky: { title: "🍀 Lucky Break", list: [
      { txt: "Your lemonade stand sold out! Collect $100.", f: "get", n: 100 },
      { txt: "You found $20 in your coat pocket.", f: "get", n: 20 },
      { txt: "It's your birthday! Every player gives you $10.", f: "bday", n: 10 },
      { txt: "Hop on the airship! Move to Airship Port.", f: "to", n: 25 },
      { txt: "Zoom to Start and collect $200.", f: "to", n: 0 },
      { txt: "Time Out Pass! Keep this card until you need it.", f: "pass" },
      { txt: "You won the town art contest! Collect $50.", f: "get", n: 50 },
      { txt: "Oops, wrong way! Go back 3 spaces.", f: "back", n: 3 },
      { txt: "Fly over to Dragon Drive.", f: "to", n: 17 },
    ] },
    news: { title: "📰 Town News", list: [
      { txt: "The town fixes the roads: pay $25 per house and $100 per hotel.", f: "repairs", n: 25, h: 100 },
      { txt: "Overdue library book! Pay $15.", f: "pay", n: 15 },
      { txt: "School trip! Pay $50.", f: "pay", n: 50 },
      { txt: "Caught running in the hallway. Go to Time Out!", f: "timeout" },
      { txt: "Parade day! Move to Train Station.", f: "to", n: 11 },
      { txt: "Your bake sale was a hit. Collect $40.", f: "get", n: 40 },
      { txt: "Time Out Pass! Keep this card until you need it.", f: "pass" },
      { txt: "Mayor for a day! Pay every player $20.", f: "payeach", n: 20 },
      { txt: "Best garden in town! Collect $75.", f: "get", n: 75 },
      { txt: "Ice cream for the whole team. Pay $40.", f: "pay", n: 40 },
    ] },
  };
  const TOKENS = ["🐱", "🐶", "🦊", "🐼", "🐸", "🚀", "🦄", "🐙"];
  // 2026-12-25 (Barbara: "fix these icons"): painted clay icons (img/t/, same style as the menu) instead of emoji on the board,
  // the player list, the space card and the token picker. Text (log, messages) keeps the emoji.
  const TOKIMG = { "🐱": "cat", "🐶": "dog", "🦊": "fox", "🐼": "panda", "🐸": "frog", "🚀": "rocket", "🦄": "unicorn", "🐙": "octopus" };
  const spIcon = (i) => `<img class="tti" src="img/t/${SPACES[i].name.toLowerCase().replace(/[^a-z]+/g, "-")}.jpg" alt="${SPACES[i].em}" draggable="false">`;
  const tokIcon = (e) => (TOKIMG[e] ? `<img class="tti" src="img/t/tok-${TOKIMG[e]}.jpg" alt="${e}" draggable="false">` : e);
  const COLORS = ["#e2574c", "#3d6fd1", "#2fa36b", "#e8961c"];
  const CPU_NAMES = ["Robo Rosie", "Captain Byte", "Professor Bolt"];
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

  const CSS = `
.tt{width:100%;max-width:1060px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center;align-items:flex-start;color:var(--ink)}
.tt-setup{width:100%;max-width:560px}
.tt-setup .lbl{font:600 15px var(--font);color:var(--acc2);margin-top:14px}
html[data-theme=space] .tt-setup .lbl{color:#aefbff}
.tt-prow{display:flex;flex-direction:column;align-items:center;gap:6px;margin:10px 0;padding:10px;border:2px dashed var(--line);border-radius:14px}
.tt-prow input{font:600 16px var(--font);padding:6px 10px;border-radius:10px;border:2px solid var(--line);background:var(--btn);color:var(--ink);width:min(220px,100%);text-align:center}
.tt-toks{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}
.tt-toks button{font-size:20px;padding:3px 6px;border-radius:10px;box-shadow:none}
.tt-bw{position:relative;width:min(100%,max(320px,min(640px,calc(100vh - 150px))));aspect-ratio:1/1;container-type:inline-size;flex:0 0 auto}
.tt-board{position:absolute;inset:0;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));gap:max(1px,.3cqw);padding:max(2px,.6cqw);background:var(--board);border-radius:2cqw;box-shadow:var(--shadow)}
.tt-c{position:relative;background:var(--cell);border-radius:.8cqw;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25cqw;cursor:pointer;color:var(--ink);text-align:center;min-width:0;min-height:0}
.tt-c.sb{padding-top:2.4cqw}.tt-c.st{padding-bottom:2.4cqw}.tt-c.sl{padding-right:2.4cqw}.tt-c.sr{padding-left:2.4cqw}
.tt-bd{position:absolute;display:flex;align-items:center;justify-content:center;gap:.35cqw;line-height:1}.tt-bd i{display:block;width:max(4px,1.1cqw);height:max(4px,1.1cqw);border-radius:1px;background:#fff;box-shadow:0 0 0 1px #0004}.tt-bd b{font-size:max(7px,1.9cqw)}
.sb .tt-bd{top:0;left:0;right:0;height:2.4cqw}.st .tt-bd{bottom:0;left:0;right:0;height:2.4cqw}
.sl .tt-bd{right:0;top:0;bottom:0;width:2.4cqw;writing-mode:vertical-rl}.sr .tt-bd{left:0;top:0;bottom:0;width:2.4cqw;writing-mode:vertical-rl}
.tt-c .em{font-size:4.4cqw;line-height:1}
.tt-c .nm{font:600 1.5cqw/1.05 system-ui,sans-serif;padding:0 .3cqw}
.tt-c .pr{font-size:max(8px,1.6cqw);font-weight:700;color:var(--soft);line-height:1;white-space:nowrap}
.tt-c.k .em{font-size:5.6cqw}.tt-c.k .nm{font:600 1.7cqw/1.05 var(--font)}
.tt-c.own{box-shadow:inset 0 0 0 max(2px,.5cqw) var(--oc)}
.tt-c.mort .em{opacity:.35;filter:grayscale(1)}
.tt-c.hi{outline:max(2px,.5cqw) solid var(--acc);outline-offset:calc(-1 * max(2px,.5cqw))}
.tt-tks{position:absolute;left:0;right:0;bottom:3%;display:flex;flex-wrap:wrap;justify-content:center;gap:1px;pointer-events:none}
.tt-tk{width:5.2cqw;height:5.2cqw;border-radius:50%;background:#fff;border:max(2px,.45cqw) solid var(--pc);display:grid;place-items:center;font-size:3.1cqw;line-height:1;box-shadow:0 1px 3px #0007}
.tt-tk.me{transform:scale(1.18);z-index:2}
.tt-mid{grid-area:2/2/8/8;background:var(--panel);border-radius:1.5cqw;display:flex;flex-direction:column;align-items:center;gap:1.1cqw;padding:1.8cqw;min-height:0;min-width:0;overflow:hidden;font-size:max(11px,2.1cqw);text-align:center}
.tt-logo{font:800 3.4cqw var(--font);color:var(--acc2);letter-spacing:.5px}
html[data-theme=space] .tt-logo{color:#aefbff;text-shadow:0 0 8px #22e4ff}
.tt-turn{font:700 max(12px,2.3cqw) var(--font)}
.tt-dice{display:flex;gap:2cqw;align-items:center}
.tt-die{width:max(28px,7.5cqw);height:max(28px,7.5cqw);background:#fffdf8;border-radius:22%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:13%;box-shadow:0 2px 0 #0003,inset 0 0 0 1px #0002}
.tt-die i{display:block;border-radius:50%;width:76%;height:76%;place-self:center}.tt-die i.on{background:#2b2340}
.tt-msg{min-height:2.5em;line-height:1.3;max-width:100%}
.tt-card{background:var(--cell);border:2px solid var(--acc);border-radius:10px;padding:3px 8px;display:inline-block}
.tt-btns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:max(4px,.9cqw);width:100%}
.tt-btns button{padding:max(5px,.9cqw) 2px;font-size:max(11px,2cqw);border-radius:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:none}
.tt-btns button.go:not(:disabled){background:var(--acc);color:#fff;border-color:transparent}
html[data-theme=space] .tt-btns button.go:not(:disabled){color:#061024}
.tt-log{width:100%;flex:1;min-height:0;overflow:hidden;text-align:left;font-size:max(10px,1.75cqw);color:var(--soft);line-height:1.3;border-top:1px dashed var(--line);padding-top:.6cqw}
.tt-log div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tt-log div:first-child{color:var(--ink)}
@container (max-width:520px){.tt-c .nm{display:none}.tt-c .em{font-size:5.4cqw}.tt-c .em .tti,.tt-c.k .em .tti{width:8.4cqw;height:8.4cqw}.tt-c.k .nm{display:block;font-size:max(7px,1.7cqw)}.tt-c.k .em{font-size:5.4cqw}.tt-logo{display:none}}
.tt-side{flex:1 1 260px;max-width:380px;display:flex;flex-direction:column;gap:8px}
.tt-pl{display:flex;align-items:center;gap:8px;background:var(--panel);border:2px solid var(--line);border-left:7px solid var(--pc);border-radius:14px;padding:6px 10px;min-width:0}
.tt-pl.cur{border-color:var(--acc);border-left-color:var(--pc);box-shadow:var(--shadow)}
.tt-pl.out{opacity:.45}
.tt-pl .tok{font-size:24px;line-height:1}
.tt-c .em .tti{width:6.4cqw;height:6.4cqw;border-radius:1.3cqw;display:block;box-shadow:0 1px 3px #0003}.tt-c.k .em .tti{width:8cqw;height:8cqw}
.tt-c .pr .tti{width:max(10px,2.4cqw);height:max(10px,2.4cqw);border-radius:50%;vertical-align:middle;display:inline-block}
.tt-tk .tti{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}.tt-tk{overflow:hidden;padding:0}
.tt-pl .tok .tti{width:36px;height:36px;border-radius:50%;display:block}
.tt-ich .tti{width:34px;height:34px;border-radius:8px;vertical-align:middle;margin-right:4px}
.tt-toks .tti{width:28px;height:28px;border-radius:50%;display:block}
.tt-pl .who{flex:1;min-width:0}
.tt-pl .who b{font-family:var(--font);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tt-pl .cash{font:700 17px var(--font)}
.tt-pl small{color:var(--soft)}
.tt-chips{display:flex;flex-wrap:wrap;gap:2px;margin-top:2px}
.tt-chips span{width:10px;height:10px;border-radius:3px}
@media (max-width:700px){.tt-side{max-width:none;width:100%;display:grid;grid-template-columns:1fr 1fr}.tt-pl{padding:5px 7px;gap:6px}.tt-pl .cash{font-size:14px}.tt-pl .tok{font-size:20px}.tt-pl .who b{font-size:13px}.tt-pl small{font-size:11px}}
.tt-sheet{position:absolute;inset:2.5%;z-index:6;background:var(--panel);border:2px solid var(--acc);border-radius:16px;padding:12px 14px;overflow:auto;box-shadow:0 10px 30px #0006;font-size:14px;color:var(--ink);text-align:left}
html[data-theme=space] .tt-sheet{background:#0b1530}
.tt-x{float:right;padding:2px 10px;box-shadow:none;margin:0 0 6px 6px}
.tt-sheet h3{margin:0 0 8px;font-size:18px}
.tt-tbl{width:100%;border-collapse:collapse}.tt-tbl td{padding:3px 4px;border-bottom:1px solid var(--line)}.tt-tbl td:last-child{text-align:right;font-weight:700}
.tt-ich{color:#fff;font:700 18px var(--font);padding:10px;border-radius:10px;text-align:center;margin-bottom:8px;text-shadow:0 1px 2px #0007}
.tt-li{display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}
.tt-li .n{flex:1;min-width:130px}
.tt-li button,.tt-sheet .sm{padding:4px 9px;font-size:13px;box-shadow:none}
.tt-sw{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:4px}
.tt-tr{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tt-tr h4{margin:6px 0 2px;font:600 14px var(--font)}
.tt-tr label{display:flex;gap:4px;align-items:center;padding:3px 0;font-size:13px;line-height:1.2}
.tt-sheet input[type=number]{width:90px;font:600 14px system-ui;padding:4px 6px;border-radius:8px;border:2px solid var(--line);background:var(--btn);color:var(--ink)}
.tt-ask{background:var(--cell);border:2px solid var(--acc);border-radius:12px;padding:10px;margin-top:10px;text-align:center}
`;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function rc(i) {
    if (i <= 7) return [8, 8 - i];
    if (i <= 14) return [8 - (i - 7), 1];
    if (i <= 21) return [1, 1 + (i - 14)];
    return [1 + (i - 21), 8];
  }
  const side = (i) => (i % 7 === 0 ? "k" : i < 7 ? "sb" : i < 14 ? "sl" : i < 21 ? "st" : "sr");
  const isProp = (i) => !!SPACES[i].price;
  const colorOf = (i) => { const s = SPACES[i]; return s.g ? GROUPS[s.g].color : s.t === "transit" ? "#6b7a90" : s.t === "util" ? "#7d8796" : "var(--acc)"; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  BG.add({
    id: "tycoon", name: "Town Tycoon", emoji: "🏙️",
    short: "Buy streets, build houses, collect rent",
    blurb: "Roll the dice, buy streets in our own little town, build houses and hotels, and become the richest tycoon.",
    modes: ["cpu", "local"],
    online: true, onlineMax: 4,
    modeLabels: { cpu: "🤖 You vs the computer", local: "👥 2–4 players, one screen" },
    levels: true,
    help: `<ul>
<li>🎲 <b>Roll</b> the two dice and move your token around the town.</li>
<li>🛒 Land on a street nobody owns? You can <b>buy</b> it. If someone else owns it, you pay them <b>rent</b>.</li>
<li>🌈 Own <b>every street of one colour</b> and the rent doubles. Then you can <b>build</b> houses 🏠 (up to 4) and then a hotel 🏨 — build evenly, one house on each street before the next.</li>
<li>🚌 Bus, train, ferry and airship stops: the more you own, the higher the rent. ⚡💧 Power Plant and Water Works: rent is the dice roll × 4 (× 10 if you own both).</li>
<li>🍀 <b>Lucky Break</b> and 📰 <b>Town News</b> spaces give you a card — money, a trip, or a Time Out Pass.</li>
<li>🚩 Pass <b>Start</b> to collect $200.</li>
<li>🎲🎲 Rolled doubles? Roll again! But three doubles in a row sends you to <b>Time Out</b>.</li>
<li>⏳ In Time Out you can pay $50, use a pass, or try to roll doubles. After 3 tries you pay $50 and go.</li>
<li>💰 Short of money? <b>Mortgage</b> a property to the bank for half its price (no rent while mortgaged), and pay it back later with a little extra.</li>
<li>🤝 <b>Trade</b> streets and money with other players.</li>
<li>💥 Can't pay? Your buildings are sold and properties mortgaged. Still can't pay? You're out.</li>
<li>🏆 <b>Quick</b> game: after ${ROUNDS} rounds the richest player wins. <b>Full</b> game: the last player left wins.</li>
<li>👆 Tap any space to see its price and rents.</li>
<li>🌐 <b>Online</b>: 2–4 friends, each on their own screen. You can only move on your turn; trade offers pop up on the other player's screen.</li></ul>`,

    start(root, { mode, level, net }) {
      const lvl = level || 2;
      const online = mode === "online" && !!net, me = online ? net.seat : -1;
      let anim = false, disp = null, shake = null, announced = false, sheetKind = null, poller = 0;
      let alive = true, auto = false, fast = false, looping = false, forced = null, ycount = 0, lastPaint = 0;
      let G = null, cells = [], mid = null, sideEl = null, bw = null, sheet = null, answer = null, hiCell = -1;
      const timers = new Set();
      const wait = (ms) => new Promise((res) => { if (!alive) return; const id = setTimeout(() => { timers.delete(id); if (alive) res(); }, ms); timers.add(id); });
      async function pause(ms) { if (fast) { if (++ycount % 25 === 0) await wait(0); return; } await wait(ms); }
      const snd = (n) => { if (!fast) BG.sound(n); };

      root.append(BG.el("style", { text: CSS }));
      const wrap = BG.el("div", { class: "tt" });
      root.append(wrap);

      // ---------- setup ----------
      const cfg = { comps: 1, n: 2, quick: true, names: [], toks: [] };
      const humans = () => (mode === "cpu" ? 1 : cfg.n);
      function fixToks() {
        for (let i = 0; i < humans(); i++) {
          if (!cfg.toks[i] || cfg.toks.slice(0, i).includes(cfg.toks[i])) cfg.toks[i] = TOKENS.find((t) => !cfg.toks.slice(0, i).includes(t));
          if (cfg.names[i] == null) cfg.names[i] = "Player " + (i + 1);
        }
      }
      function setupScreen() {
        fixToks();
        wrap.innerHTML = "";
        BG.status("Set up your game");
        const p = BG.el("div", { class: "panel tt-setup" });
        p.append(BG.el("h2", { text: "🏙️ Town Tycoon" }));
        p.append(BG.el("div", { class: "lbl", text: mode === "cpu" ? "How many computer players?" : "How many players?" }));
        const nr = BG.el("div", { class: "row" });
        (mode === "cpu" ? [1, 2, 3] : [2, 3, 4]).forEach((k) => {
          const sel = mode === "cpu" ? cfg.comps === k : cfg.n === k;
          nr.append(BG.el("button", { type: "button", class: sel ? "sel" : "", "data-n": k, text: mode === "cpu" ? "🤖".repeat(k) + " " + k : "👤 " + k,
            onclick: () => { BG.sound("click"); if (mode === "cpu") cfg.comps = k; else cfg.n = k; setupScreen(); } }));
        });
        p.append(nr);
        for (let i = 0; i < humans(); i++) {
          const pr = BG.el("div", { class: "tt-prow", style: { borderColor: COLORS[i] } });
          pr.append(BG.el("input", { type: "text", maxlength: "14", value: cfg.names[i], "aria-label": "Name of player " + (i + 1), "data-name": i,
            oninput: (e) => { cfg.names[i] = e.target.value; } }));
          const tr = BG.el("div", { class: "tt-toks" });
          TOKENS.forEach((t) => {
            const taken = cfg.toks.some((x, j) => j !== i && j < humans() && x === t);
            const b = BG.el("button", { type: "button", class: cfg.toks[i] === t ? "sel" : "", html: tokIcon(t), "aria-label": "Token " + t,
              onclick: () => { BG.sound("click"); cfg.toks[i] = t; setupScreen(); } });
            if (taken) b.disabled = true;
            tr.append(b);
          });
          pr.append(tr);
          p.append(pr);
        }
        p.append(BG.el("div", { class: "lbl", text: "How long?" }));
        const lr = BG.el("div", { class: "row" });
        lr.append(BG.el("button", { type: "button", class: cfg.quick ? "sel" : "", "data-len": "quick", text: `⏱️ Quick (${ROUNDS} rounds — richest wins)`, onclick: () => { BG.sound("click"); cfg.quick = true; setupScreen(); } }));
        lr.append(BG.el("button", { type: "button", class: cfg.quick ? "" : "sel", "data-len": "full", text: "🏁 Full (until one player is left)", onclick: () => { BG.sound("click"); cfg.quick = false; setupScreen(); } }));
        p.append(lr);
        p.append(BG.el("button", { class: "big", type: "button", id: "tt-begin", text: "Start!", onclick: () => { BG.sound("click"); begin(); } }));
        wrap.append(p);
      }

      // ---------- game ----------
      function begin(opts) {
        if (opts) Object.assign(cfg, opts);
        const players = [];
        if (online) net.players.forEach((q, i) => players.push({ name: net.name(i), emoji: TOKENS[i], cpu: false }));
        else fixToks();
        for (let i = 0; i < (online ? 0 : humans()); i++) players.push({ name: (cfg.names[i] || "").trim() || "Player " + (i + 1), emoji: cfg.toks[i], cpu: false });
        if (mode === "cpu") {
          const free = TOKENS.filter((t) => !cfg.toks.slice(0, 1).includes(t));
          for (let k = 0; k < cfg.comps; k++) players.push({ name: CPU_NAMES[k], emoji: free[[3, 1, 6][k]] || free[k], cpu: true });
        }
        players.forEach((p, i) => Object.assign(p, { color: COLORS[i], money: 1500, pos: 0, jail: 0, passes: [], out: online ? !(net.players[i].here || i === me) : false }));
        G = {
          players, own: SPACES.map(() => ({ o: -1, h: 0, m: false })), turn: 0, round: 1, dbl: 0, phase: "roll",
          dice: [3, 4], lastRoll: 7, canBuy: -1, msg: "", log: [], quick: cfg.quick, over: false, winner: -1, tried: {},
          decks: { lucky: shuffle(CARDS.lucky.list.map((_, i) => i)), news: shuffle(CARDS.news.list.map((_, i) => i)) },
          anim: { n: 0, pi: 0, path: [], roll: false }, offer: null,
        };
        buildBoard();
        startTurn();
        log("🏙️ Welcome to Town Tycoon! Everyone starts with $1500.");
        paint(true);
        if (online) sync(); else { runTurns(); clearInterval(poller); poller = setInterval(kick, 3000); }
      }

      const cur = () => G.players[G.turn];
      const nm = (p) => p.emoji + " " + esc(p.name);
      const human = (pi) => (online ? pi === me : !auto && !G.players[pi].cpu);
      // online: may this browser act right now?
      const mine = () => !online || (G && !G.over && G.turn === me && !G.offer && !anim && net.myTurn());
      const log = (s) => { G.log.unshift(s); if (G.log.length > 40) G.log.pop(); };
      const hasSet = (pi, g) => GIDX[g].every((j) => G.own[j].o === pi);
      const groupHouses = (g) => GIDX[g].map((j) => G.own[j].h);
      function rentFor(i, roll) {
        const s = SPACES[i], o = G.own[i];
        if (s.t === "street") return o.h > 0 ? s.rent[o.h] : s.rent[0] * (hasSet(o.o, s.g) ? 2 : 1);
        if (s.t === "transit") return 25 * 2 ** (TRANSIT.filter((j) => G.own[j].o === o.o).length - 1);
        if (s.t === "util") return roll * (UTILS.every((j) => G.own[j].o === o.o) ? 10 : 4);
        return 0;
      }
      const unmortCost = (i) => Math.ceil((SPACES[i].price / 2) * 1.1);
      function worth(p) {
        const pi = G.players.indexOf(p);
        let w = p.money;
        G.own.forEach((o, i) => { if (o.o === pi) { w += o.m ? SPACES[i].price / 2 : SPACES[i].price; if (o.h) w += o.h * GROUPS[SPACES[i].g].house; } });
        return Math.round(w);
      }
      const canBuild = (pi, i) => { const s = SPACES[i], o = G.own[i]; return s.t === "street" && o.o === pi && hasSet(pi, s.g) && GIDX[s.g].every((j) => !G.own[j].m) && o.h < 5 && o.h === Math.min(...groupHouses(s.g)) && G.players[pi].money >= GROUPS[s.g].house; };
      const canSell = (pi, i) => { const s = SPACES[i], o = G.own[i]; return s.t === "street" && o.o === pi && o.h > 0 && o.h === Math.max(...groupHouses(s.g)); };
      const canMortgage = (pi, i) => { const s = SPACES[i], o = G.own[i]; return isProp(i) && o.o === pi && !o.m && (!s.g || GIDX[s.g].every((j) => G.own[j].h === 0)); };
      const canUnmortgage = (pi, i) => G.own[i].o === pi && G.own[i].m && G.players[pi].money >= unmortCost(i);
      const tradable = (i) => isProp(i) && G.own[i].o >= 0 && (!SPACES[i].g || GIDX[SPACES[i].g].every((j) => G.own[j].h === 0));

      function gain(pi, n) { G.players[pi].money += n; if (n > 0 && human(pi)) snd("coin"); }
      function sellHouse(pi, i) { const o = G.own[i]; o.h--; G.players[pi].money += GROUPS[SPACES[i].g].house / 2; }
      function mortgage(pi, i) { G.own[i].m = true; G.players[pi].money += SPACES[i].price / 2; }
      function raise(pi, need) {
        const p = G.players[pi];
        while (p.money < need) {
          let best = -1;
          G.own.forEach((o, i) => { if (canSell(pi, i) && (best < 0 || GROUPS[SPACES[i].g].house > GROUPS[SPACES[best].g].house)) best = i; });
          if (best >= 0) { sellHouse(pi, best); log(`🔨 ${nm(p)} sells a ${G.own[best].h === 4 ? "hotel" : "house"} on ${SPACES[best].name}`); continue; }
          let m = -1;
          G.own.forEach((o, i) => { if (canMortgage(pi, i) && (m < 0 || SPACES[i].price < SPACES[m].price)) m = i; });
          if (m >= 0) { mortgage(pi, m); log(`💰 ${nm(p)} mortgages ${SPACES[m].name}`); continue; }
          break;
        }
      }
      function pay(pi, n, to) {
        n = Math.round(n);
        const p = G.players[pi];
        if (n <= 0 || p.out) return true;
        if (p.money < n) raise(pi, n);
        if (p.money < n) { bankrupt(pi, to); return false; }
        p.money -= n;
        if (to >= 0) G.players[to].money += n;
        if (human(pi) && n >= 100) snd("bad"); else if (to >= 0 && human(to)) snd("coin");
        return true;
      }
      function bankrupt(pi, to) {
        const p = G.players[pi];
        const cred = to >= 0 ? G.players[to] : null;
        log(`💥 ${nm(p)} can't pay and is out of the game!` + (cred ? ` Everything goes to ${nm(cred)}.` : ""));
        G.own.forEach((o, i) => {
          if (o.o !== pi) return;
          if (cred) { o.o = to; o.h = 0; } else { o.o = -1; o.h = 0; o.m = false; }
        });
        if (cred) { cred.money += p.money; cred.passes.push(...p.passes); }
        else p.passes.forEach((c) => G.decks[c.kind].push(c.ci));
        p.money = 0; p.passes = []; p.out = true; p.jail = 0;
        if (G.players.indexOf(p) === G.turn) G.canBuy = -1;
        snd("bad");
        checkEnd();
      }
      function checkEnd() {
        const left = G.players.filter((p) => !p.out);
        if (left.length <= 1 || (mode === "cpu" && G.players[0].out)) finish();
      }
      // the end as seen from this screen: cpu = player 0's view, online = this seat's view, local = neutral
      function endInfo() {
        const left = G.players.filter((p) => !p.out);
        const ranked = left.slice().sort((a, b) => worth(b) - worth(a));
        const w = G.players[G.winner] || ranked[0];
        const tie = ranked.length > 1 && worth(ranked[1]) === worth(w);
        const you = mode === "cpu" ? G.players[0] : online ? G.players[me] : null;
        let res = "win";
        if (you) {
          if (you.out) res = "lose";
          else if (tie && worth(you) === worth(w)) res = "draw";
          else res = w === you ? "win" : "lose";
        } else if (tie) res = "draw";
        const title = res === "draw" ? "It's a tie! 🤝" : res === "win" ? (you ? "You win! 🏆" : `${w.emoji} ${w.name} wins! 🏆`) : `${w.emoji} ${w.name} wins`;
        const lines = ranked.map((p) => `${nm(p)}: $${worth(p)}`).join("<br>");
        const why = left.length > 1 ? `After ${ROUNDS} rounds the richest player wins.<br><small>Net worth = cash + properties + buildings</small><br>` : (you && you.out ? "You ran out of money.<br>" : "Everyone else ran out of money!<br>");
        const neutral = tie ? "It's a tie! 🤝" : `${w.emoji} ${w.name} wins! 🏆`;
        return { res, title, text: why + lines, neutral };
      }
      function announce() {
        if (announced || !G || !G.over) return;
        announced = true;
        const e = endInfo();
        BG.status(esc(e.title));
        BG.over(e.title, e.text, e.res);
      }
      function finish() {
        if (G.over) return;
        G.over = true; G.phase = "over"; G.canBuy = -1; G.offer = null;
        closeSheet();
        if (answer) { const a = answer; answer = null; a(false); }
        const left = G.players.filter((p) => !p.out);
        G.winner = G.players.indexOf(left.slice().sort((a, b) => worth(b) - worth(a))[0]);
        const e = endInfo(), t = online ? e.neutral : e.title;
        log(`🏆 ${t}`);
        G.msg = `<b>${esc(t)}</b>`;
        paint(true);
        announce();
      }

      function startTurn() {
        const p = cur();
        G.dbl = 0; G.canBuy = -1; G.phase = p.jail ? "jail" : "roll";
        G.msg = `${nm(p)}'s turn` + (p.jail ? " — in Time Out ⏳" : "");
      }
      function nextTurn() {
        if (G.over) return;
        const n = G.players.length;
        let j = G.turn, wrapped = false;
        for (let k = 0; k < n; k++) { j++; if (j >= n) { j = 0; wrapped = true; } if (!G.players[j].out) break; }
        if (wrapped) {
          G.round++;
          if (G.quick && G.round > ROUNDS) { G.round = ROUNDS; finish(); return; }
        }
        G.turn = j;
        closeSheet();
        startTurn();
        paint();
      }

      function rollDice() {
        let a, b;
        if (forced) { [a, b] = forced; forced = null; } else { a = 1 + Math.floor(Math.random() * 6); b = 1 + Math.floor(Math.random() * 6); }
        return [a, b];
      }
      async function moveBy(pi, n) {
        const p = G.players[pi], dir = n < 0 ? -1 : 1;
        for (let k = 0; k < Math.abs(n); k++) {
          p.pos = (p.pos + dir + 28) % 28;
          if (G.anim && G.anim.pi === pi) G.anim.path.push(p.pos);
          if (dir > 0 && p.pos === 0) { gain(pi, 200); log(`🚩 ${nm(p)} passes Start: +$200`); }
          if (!fast) { paintTokens(); BG.sound("move"); }
          await pause(120);
          if (!alive || G.over) return;
        }
      }
      function sendTimeOut(pi) {
        const p = G.players[pi];
        p.pos = 7; p.jail = 1; G.dbl = 0;
        if (G.anim && G.anim.pi === pi) G.anim.path.push(7);
        log(`⏳ ${nm(p)} goes to Time Out`);
        G.msg = `⏳ ${nm(p)} goes to <b>Time Out</b>!`;
        snd("bad");
      }
      async function land(pi) {
        const p = G.players[pi], i = p.pos, s = SPACES[i];
        hiCell = i;
        G.msg = `${p.emoji} landed on <b>${s.em} ${esc(s.name)}</b>`;
        if (isProp(i)) {
          const o = G.own[i];
          if (o.o < 0) { G.canBuy = i; G.msg += ` — for sale, $${s.price}`; }
          else if (o.o === pi) G.msg += " (yours)";
          else if (o.m) G.msg += " — mortgaged, no rent";
          else {
            const r = rentFor(i, G.lastRoll), ow = G.players[o.o];
            log(`🏠 ${nm(p)} pays $${r} rent to ${nm(ow)}`);
            G.msg += ` — pays <b>$${r}</b> rent to ${ow.emoji}`;
            pay(pi, r, o.o);
          }
        } else if (s.t === "tax") {
          log(`🧾 ${nm(p)} pays $${s.amount} Town Tax`);
          G.msg += ` — pay $${s.amount}`;
          pay(pi, s.amount, -1);
        } else if (s.t === "lucky" || s.t === "news") {
          await drawCard(pi, s.t);
        } else if (s.t === "gotimeout") {
          sendTimeOut(pi);
        } else if (s.t === "timeout") G.msg += " — just visiting";
        paint();
      }
      async function drawCard(pi, kind) {
        const p = G.players[pi], deck = G.decks[kind], ci = deck.shift(), c = CARDS[kind].list[ci];
        G.msg = `<span class="tt-card"><b>${CARDS[kind].title}</b><br>${c.txt}</span>`;
        log(`${CARDS[kind].title} for ${p.emoji}: ${c.txt}`);
        paint();
        await pause(900);
        if (!alive || G.over) return;
        if (c.f !== "pass") deck.push(ci);
        const others = G.players.map((_, j) => j).filter((j) => j !== pi && !G.players[j].out);
        switch (c.f) {
          case "get": gain(pi, c.n); break;
          case "pay": pay(pi, c.n, -1); break;
          case "bday": others.forEach((j) => pay(j, c.n, pi)); break;
          case "payeach": for (const j of others) if (!pay(pi, c.n, j)) break; break;
          case "repairs": {
            let t = 0;
            G.own.forEach((o) => { if (o.o === pi && o.h) t += o.h === 5 ? c.h : o.h * c.n; });
            if (t) { log(`🔧 ${nm(p)} pays $${t} for repairs`); pay(pi, t, -1); }
            break;
          }
          case "to": await moveBy(pi, (c.n - p.pos + 28) % 28); if (alive && !G.over) await land(pi); break;
          case "back": await moveBy(pi, -c.n); if (alive && !G.over) await land(pi); break;
          case "timeout": sendTimeOut(pi); break;
          case "pass": p.passes.push({ kind, ci }); break;
        }
      }

      async function doRoll() {
        const pi = G.turn, p = cur();
        if (G.phase !== "roll" && G.phase !== "jail") return;
        const inJail = G.phase === "jail";
        G.canBuy = -1; G.phase = "moving"; hiCell = -1;
        G.anim = { n: ((G.anim && G.anim.n) || 0) + 1, pi, path: [], roll: true };
        if (!fast) {
          for (let k = 0; k < 4; k++) { G.dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]; paintMid(); await wait(70); }
        }
        const [a, b] = rollDice();
        G.dice = [a, b]; G.lastRoll = a + b;
        const d = a === b;
        snd("drop");
        log(`🎲 ${nm(p)} rolls ${a} + ${b}${d ? " — doubles!" : ""}`);
        paint();
        await pause(250);
        if (!alive || G.over) return;
        if (inJail) {
          if (d) { p.jail = 0; log(`🎉 ${nm(p)} rolls doubles and leaves Time Out`); }
          else if (p.jail >= 3) {
            log(`⏳ ${nm(p)} pays $50 after 3 tries`);
            if (!pay(pi, 50, -1)) { G.phase = "act"; paint(); return; }
            p.jail = 0;
          } else {
            p.jail++;
            G.msg = `No doubles — ${p.emoji} stays in Time Out`;
            G.phase = "act"; paint(); return;
          }
          await moveBy(pi, a + b);
          if (!alive || G.over) return;
          await land(pi);
          if (!alive || G.over) return;
          G.phase = "act";
        } else {
          if (d) {
            G.dbl++;
            if (G.dbl === 3) { log(`😵 Three doubles in a row!`); sendTimeOut(pi); G.phase = "act"; paint(); return; }
          }
          await moveBy(pi, a + b);
          if (!alive || G.over) return;
          await land(pi);
          if (!alive || G.over) return;
          G.phase = d && !p.jail && !p.out ? "roll" : "act";
          if (G.phase === "roll") G.msg += "<br>🎲🎲 Doubles — roll again!";
        }
        paint();
      }
      function buy(pi, i) {
        const p = G.players[pi], s = SPACES[i];
        if (i < 0 || !s || G.canBuy !== i || p.money < s.price) return false;
        p.money -= s.price; G.own[i].o = pi; G.canBuy = -1;
        log(`🛒 ${nm(p)} buys ${s.em} ${s.name} for $${s.price}`);
        G.msg = `${nm(p)} bought <b>${s.em} ${esc(s.name)}</b>!`;
        snd("drop");
        return true;
      }
      function build(pi, i) {
        if (!canBuild(pi, i)) return false;
        G.players[pi].money -= GROUPS[SPACES[i].g].house; G.own[i].h++;
        log(`🔨 ${nm(G.players[pi])} builds a ${G.own[i].h === 5 ? "hotel 🏨" : "house 🏠"} on ${SPACES[i].name}`);
        snd("drop");
        return true;
      }
      function payOut(pi) { const p = G.players[pi]; if (G.phase !== "jail" || p.money < 50) return; pay(pi, 50, -1); p.jail = 0; G.phase = "roll"; log(`💵 ${nm(p)} pays $50 to leave Time Out`); G.msg = `${nm(p)} is free — now roll!`; }
      function usePass(pi) { const p = G.players[pi]; if (G.phase !== "jail" || !p.passes.length) return; const c = p.passes.pop(); G.decks[c.kind].push(c.ci); p.jail = 0; G.phase = "roll"; log(`🎟️ ${nm(p)} uses a Time Out Pass`); G.msg = `${nm(p)} is free — now roll!`; }

      // trading: t = { a, b, give:[props a gives], get:[props b gives], cashA (a pays b), cashB (b pays a) }
      function execTrade(t) {
        const A = G.players[t.a], B = G.players[t.b];
        if (!t.give.every((i) => G.own[i].o === t.a && tradable(i)) || !t.get.every((i) => G.own[i].o === t.b && tradable(i))) return false;
        if (A.money < t.cashA || B.money < t.cashB) return false;
        t.give.forEach((i) => (G.own[i].o = t.b));
        t.get.forEach((i) => (G.own[i].o = t.a));
        A.money += t.cashB - t.cashA; B.money += t.cashA - t.cashB;
        log(`🤝 ${nm(A)} and ${nm(B)} make a trade`);
        snd("coin");
        return true;
      }
      function describe(t) {
        const side = (props, cash) => [...props.map((i) => SPACES[i].em + " " + esc(SPACES[i].name)), cash ? "$" + cash : ""].filter(Boolean).join(", ") || "nothing";
        return `${nm(G.players[t.a])} gives <b>${side(t.give, t.cashA)}</b><br>for <b>${side(t.get, t.cashB)}</b>`;
      }
      const setVal = (g) => GIDX[g].reduce((s, j) => s + SPACES[j].price, 0);
      function tradeScore(q, t) {
        // value of trade t for player q (q is t.b)
        const other = t.a, gets = t.give, gives = t.get;
        const after = G.own.map((o) => o.o);
        gets.forEach((i) => (after[i] = q)); gives.forEach((i) => (after[i] = other));
        const pv = (i) => SPACES[i].price * (G.own[i].m ? 0.45 : 1);
        let v = t.cashA - t.cashB;
        gets.forEach((i) => (v += pv(i))); gives.forEach((i) => (v -= pv(i)));
        if (lvl >= 2) {
          const groups = new Set([...gets, ...gives].map((i) => SPACES[i].g).filter(Boolean));
          groups.forEach((g) => {
            const before = (who) => GIDX[g].every((j) => G.own[j].o === who), aft = (who) => GIDX[g].every((j) => after[j] === who);
            if (!before(q) && aft(q)) v += setVal(g);
            if (before(q) && !aft(q)) v -= setVal(g);
            if (lvl >= 3 && !before(other) && aft(other)) v -= setVal(g) * 0.8;
          });
        }
        return v;
      }
      const cpuAccepts = (q, t) => tradeScore(q, t) >= [0, -30, 0, 25][lvl];

      function ask(pi, html) {
        // ask a human player a yes/no question in the sheet; resolves true/false
        return new Promise((res) => {
          answer = res;
          const box = BG.el("div", {}, [
            BG.el("h3", { html: `${nm(G.players[pi])}, a trade offer!` }),
            BG.el("p", { html }),
            BG.el("div", { class: "row" }, [
              BG.el("button", { type: "button", class: "sel", "data-act": "accept", text: "✅ Accept", onclick: () => done(true) }),
              BG.el("button", { type: "button", "data-act": "decline", text: "❌ No thanks", onclick: () => done(false) }),
            ]),
          ]);
          function done(v) { BG.sound("click"); if (answer !== res) return; answer = null; closeSheet(); res(v); }
          openSheet(box, true);
        });
      }

      // ---------- computer ----------
      function keyProp(pi, i) {
        const s = SPACES[i];
        if (!s.g) return s.t === "transit" && TRANSIT.some((j) => G.own[j].o === pi);
        const owners = GIDX[s.g].filter((j) => j !== i).map((j) => G.own[j].o);
        return owners.every((o) => o === pi) || (owners.length > 1 && owners.every((o) => o >= 0 && o === owners[0]));
      }
      async function cpuBuy(pi) {
        const i = G.canBuy, p = G.players[pi], s = SPACES[i];
        if (i < 0) return;
        const left = p.money - s.price;
        const want = lvl === 1 ? left >= 0 && Math.random() < 0.7 : left >= (lvl === 2 ? 60 : keyProp(pi, i) ? 0 : 100);
        await pause(600);
        if (!alive || G.over || G.canBuy !== i) return;
        if (!(want && buy(pi, i))) { log(`🙅 ${nm(p)} doesn't buy ${s.name}`); G.canBuy = -1; }
        paint();
      }
      async function cpuManage(pi) {
        const p = G.players[pi];
        const [unRes, bRes] = [[0, 600, 400, 300], [0, 350, 200, 120]].map((a) => a[lvl]);
        for (let i = 0; i < 28; i++) {
          if (G.own[i].o === pi && G.own[i].m && p.money - unmortCost(i) >= unRes) {
            p.money -= unmortCost(i); G.own[i].m = false;
            log(`💵 ${nm(p)} pays back the mortgage on ${SPACES[i].name}`);
            paint(); await pause(600); if (!alive || G.over) return;
          }
        }
        for (let n = 0; n < 10; n++) {
          if (lvl === 1 && Math.random() < 0.5) break;
          const opts = [];
          for (let i = 0; i < 28; i++) if (canBuild(pi, i) && p.money - GROUPS[SPACES[i].g].house >= bRes) opts.push(i);
          if (!opts.length) break;
          opts.sort((x, y) => (SPACES[y].rent[G.own[y].h + 1] - SPACES[y].rent[G.own[y].h]) / GROUPS[SPACES[y].g].house - (SPACES[x].rent[G.own[x].h + 1] - SPACES[x].rent[G.own[x].h]) / GROUPS[SPACES[x].g].house);
          build(pi, opts[0]);
          paint(); await pause(600); if (!alive || G.over) return;
        }
      }
      async function cpuOffer(pi) {
        if (lvl < 2 || (lvl === 2 && Math.random() < 0.5)) return;
        const p = G.players[pi];
        for (const g in GIDX) {
          const miss = GIDX[g].filter((j) => G.own[j].o !== pi);
          if (miss.length !== 1) continue;
          const j = miss[0], o = G.own[j].o;
          if (o < 0 || G.players[o].out || !tradable(j)) continue;
          const key = pi + "-" + j;
          if (G.tried[key] && G.round - G.tried[key] < 5) continue;
          const price = SPACES[j].price;
          let offer = lvl === 3 ? price + setVal(g) * 0.85 + 30 : price * 1.3;
          offer = Math.min(Math.round(offer / 10) * 10, Math.floor((p.money - 80) / 10) * 10);
          if (offer < price) continue;
          G.tried[key] = G.round;
          const t = { a: pi, b: o, give: [], get: [j], cashA: offer, cashB: 0 };
          G.msg = `🤝 ${describe(t)}`;
          log(`🤝 ${nm(p)} offers $${offer} to ${nm(G.players[o])} for ${SPACES[j].name}`);
          paint(); await pause(700); if (!alive || G.over) return;
          const ok = human(o) ? await ask(o, describe(t)) : cpuAccepts(o, t);
          if (!alive || G.over) return;
          if (ok && execTrade(t)) G.msg = `🤝 Deal! ${nm(p)} gets ${SPACES[j].em} ${esc(SPACES[j].name)}`;
          else { G.msg = `${nm(G.players[o])} says no thanks.`; log(`🙅 ${nm(G.players[o])} says no`); }
          paint(); await pause(700);
          return;
        }
      }
      async function cpuJail(pi) {
        const p = G.players[pi];
        await pause(600); if (!alive || G.over) return;
        const late = G.own.reduce((s, o) => s + (o.o >= 0 && o.o !== pi ? o.h : 0), 0) >= 6;
        const stay = lvl === 3 && late;
        if (p.passes.length && !stay) usePass(pi);
        else if (!stay && p.money >= 50 + (lvl === 1 ? 0 : 100)) payOut(pi);
        else await doRoll();
        paint();
      }
      async function cpuTurn(pi) {
        let guard = 0;
        while (alive && !G.over && G.turn === pi && !G.players[pi].out && guard++ < 60) {
          if (G.phase === "moving") { await wait(fast ? 1 : 100); continue; }
          if (G.phase === "jail") { await cpuJail(pi); if (alive && !G.over && G.canBuy >= 0) await cpuBuy(pi); continue; }
          if (G.phase === "roll") { await pause(600); if (!alive || G.over) return; await doRoll(); if (alive && !G.over && G.canBuy >= 0) await cpuBuy(pi); continue; }
          if (G.phase === "act") {
            if (G.canBuy >= 0) await cpuBuy(pi);
            if (!alive || G.over) return;
            await cpuManage(pi); if (!alive || G.over) return;
            await cpuOffer(pi); if (!alive || G.over) return;
            await pause(500);
            return;
          }
          return;
        }
      }
      async function runTurns() {
        if (looping || !G || online) return;
        looping = true;
        try {
          while (alive && !G.over) {
            if (human(G.turn) && !cur().out) break;
            await cpuTurn(G.turn);
            if (!alive || G.over) break;
            nextTurn();
          }
        } catch (e) {
          // never freeze: a surprise error on a computer's turn just ends that turn
          console.error("tycoon:", e);
          if (alive && G && !G.over) { if (G.phase === "moving") G.phase = "act"; looping = false; nextTurn(); setTimeout(runTurns, 400); return; }
        }
        looping = false;
        if (alive) paint(true);
      }
      // watchdog (computer / one-screen games): if it's a computer's turn and nothing is running, get it going again
      function kick() {
        if (online || !alive || !G || G.over || looping || answer) return;
        if (!human(G.turn) || cur().out) { if (cur().out) nextTurn(); runTurns(); }
        else if (G.phase === "moving" && !rolling) { G.phase = "act"; paint(true); }
      }

      // ---------- human buttons ----------
      function act(fn) {
        return () => {
          if (!G || G.over || !human(G.turn) || G.phase === "moving" || answer || !mine()) return;
          BG.sound("click");
          const r = fn(G.turn);
          Promise.resolve(r).then(() => { paint(true); if (online) sync(); });
        };
      }
      let rolling = false;
      async function humanRoll() {
        closeSheet();
        rolling = true;
        try { await doRoll(); } catch (e) { console.error("tycoon:", e); if (G && !G.over) { G.phase = "act"; paint(true); } }
        rolling = false;
        if (!alive || !G || G.over) return;
        paint(true);
        if (cur().out) { nextTurn(); runTurns(); }
      }
      function endTurn() { if (G.phase !== "act") return; nextTurn(); runTurns(); }

      // ---------- drawing ----------
      function buildBoard() {
        wrap.innerHTML = "";
        bw = BG.el("div", { class: "tt-bw" });
        const board = BG.el("div", { class: "tt-board" });
        cells = SPACES.map((s, i) => {
          const [r, c] = rc(i);
          const cell = BG.el("div", { class: "tt-c " + side(i), "data-sp": i, role: "button", "aria-label": s.name, title: s.name, style: { gridArea: `${r}/${c}` }, onclick: () => { BG.sound("click"); showSpace(i); } });
          board.append(cell);
          return cell;
        });
        mid = BG.el("div", { class: "tt-mid" });
        board.append(mid);
        bw.append(board);
        sideEl = BG.el("div", { class: "tt-side" });
        wrap.append(bw, sideEl);
      }
      function paint(force) {
        if (!G || !alive) return;
        if (fast && !force) { const t = performance.now(); if (t - lastPaint < 250) return; lastPaint = t; }
        paintCells(); paintMid(); paintSide();
        if (!G.over) {
          const p = cur(), rd = ` · Round ${G.round}${G.quick ? " of " + ROUNDS : ""}`;
          if (online && G.offer) BG.status(G.offer.b === me ? "🤝 You have a trade offer!" : `🤝 Waiting for ${nm(G.players[G.offer.b])} to answer a trade…`);
          else BG.status((online && G.turn === me ? "🎯 Your turn!" : `${nm(p)}'s turn`) + rd);
        }
      }
      function paintCells() {
        SPACES.forEach((s, i) => {
          const o = G.own[i], cell = cells[i];
          let h = "";
          if (s.g) h += `<div class="tt-bd" style="background:${GROUPS[s.g].color}">${o.h === 5 ? "<b>🏨</b>" : "<i></i>".repeat(o.h)}</div>`;
          h += `<div class="em">${spIcon(i)}</div><div class="nm">${esc(s.name)}</div>`;
          if (isProp(i)) h += `<div class="pr">${o.o >= 0 ? tokIcon(G.players[o.o].emoji) + (o.m ? "💤" : "") : "$" + s.price}</div>`;
          else if (s.t === "tax") h += `<div class="pr">$${s.amount}</div>`;
          cell.innerHTML = h;
          cell.classList.toggle("own", o.o >= 0);
          cell.classList.toggle("mort", o.m);
          cell.classList.toggle("hi", i === hiCell);
          if (o.o >= 0) cell.style.setProperty("--oc", G.players[o.o].color);
        });
        paintTokens();
      }
      function paintTokens() {
        cells.forEach((c) => { const t = c.querySelector(".tt-tks"); if (t) t.remove(); });
        const at = {};
        G.players.forEach((p, pi) => { const ps = disp && disp.pi === pi ? disp.pos : p.pos; if (!p.out) (at[ps] = at[ps] || []).push(pi); });
        for (const pos in at) {
          const box = BG.el("div", { class: "tt-tks" });
          at[pos].forEach((pi) => {
            const p = G.players[pi];
            box.append(BG.el("div", { class: "tt-tk" + (pi === G.turn ? " me" : ""), style: { "--pc": p.color }, html: tokIcon(p.emoji), title: p.name }));
          });
          cells[pos].append(box);
        }
      }
      function die(v) { return `<div class="tt-die">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<i class="${PIPS[v].includes(k) ? "on" : ""}"></i>`).join("")}</div>`; }
      function paintMid() {
        const p = cur(), pi = G.turn, me = human(pi) && !G.over;
        const free = me && G.phase !== "moving" && !answer && mine();
        const dv = shake || G.dice;
        mid.innerHTML = `<div class="tt-logo">🏙️ TOWN TYCOON</div>
          <div class="tt-turn" style="color:${p.color}">${G.over ? "Game over" : nm(p) + (online ? (me ? " — your turn!" : "") : me ? "" : " 🤖")}</div>
          <div class="tt-dice">${die(dv[0])}${die(dv[1])}</div>
          <div class="tt-msg">${G.msg || ""}</div>`;
        const btns = BG.el("div", { class: "tt-btns" });
        const B = (id, label, ok, fn, go) => { const b = BG.el("button", { type: "button", "data-act": id, class: go && ok ? "go" : "", html: label, onclick: act(fn) }); b.disabled = !ok; btns.append(b); };
        if (G.phase === "jail" && !G.over) {
          B("roll", "🎲 Try doubles", free, humanRoll, true);
          B("payout", "💵 Pay $50", free && p.money >= 50, (x) => { payOut(x); paint(); }, false);
          B("pass", `🎟️ Pass (${p.passes.length})`, free && p.passes.length > 0, (x) => { usePass(x); paint(); }, false);
        } else {
          B("roll", "🎲 Roll", free && G.phase === "roll", humanRoll, true);
          const bi = G.canBuy;
          B("buy", bi >= 0 ? `🛒 Buy $${SPACES[bi].price}` : "🛒 Buy", free && bi >= 0 && p.money >= SPACES[bi].price, (x) => { buy(x, G.canBuy); paint(); }, true);
          B("end", "✅ End turn", free && G.phase === "act", endTurn, G.canBuy < 0);
        }
        B("build", "🔨 Build", free, () => openBuild(), false);
        B("trade", "🤝 Trade", free && G.players.filter((q) => !q.out).length > 1, () => openTrade(), false);
        B("mortgage", "💰 Mortgage", free, () => openMortgage(), false);
        mid.append(btns);
        mid.append(BG.el("div", { class: "tt-log", html: G.log.slice(0, 6).map((l) => `<div>${l}</div>`).join("") }));
      }
      function paintSide() {
        sideEl.innerHTML = "";
        G.players.forEach((p, pi) => {
          const chips = G.own.map((o, i) => (o.o === pi ? `<span style="background:${colorOf(i)};${o.m ? "opacity:.35" : ""}" title="${esc(SPACES[i].name)}"></span>` : "")).join("");
          sideEl.append(BG.el("div", { class: "tt-pl" + (pi === G.turn && !G.over ? " cur" : "") + (p.out ? " out" : ""), style: { "--pc": p.color }, "data-pl": pi, html:
            `<span class="tok">${tokIcon(p.emoji)}</span><div class="who"><b>${esc(p.name)}</b>` +
            `<small>${p.out ? "💥 out" : p.jail ? "⏳ Time Out" : p.cpu ? "🤖 computer" : online ? (pi === me ? "👤 you" : here(pi) ? "🌐 online" : "⚪ left") : "👤 player"}${p.passes.length ? " · 🎟️" + p.passes.length : ""}</small>` +
            `<div class="tt-chips">${chips}</div></div><span class="cash">$${p.money}</span>` }));
        });
      }

      // ---------- sheets ----------
      function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } sheetKind = null; }
      function openSheet(content, noClose, kind) {
        closeSheet();
        sheetKind = kind || null;
        sheet = BG.el("div", { class: "tt-sheet", role: "dialog" });
        if (!noClose) sheet.append(BG.el("button", { type: "button", class: "tt-x", "data-act": "close", text: "✕", "aria-label": "Close", onclick: () => { BG.sound("click"); closeSheet(); } }));
        if (typeof content === "string") sheet.insertAdjacentHTML("beforeend", content); else sheet.append(content);
        bw.append(sheet);
      }
      function showSpace(i) {
        if (!G || answer || sheetKind === "ask") return;
        const s = SPACES[i], o = G.own[i];
        let h = `<div class="tt-ich" style="background:${colorOf(i)}">${spIcon(i)} ${esc(s.name)}</div>`;
        const tr = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
        if (s.t === "street") {
          const hc = GROUPS[s.g].house;
          h += `<p>Part of <b>${GROUPS[s.g].name}</b> (${GIDX[s.g].map((j) => esc(SPACES[j].name)).join(", ")}).</p><table class="tt-tbl">` +
            tr("Price", "$" + s.price) + tr("Rent", "$" + s.rent[0]) + tr("Rent with the whole colour set", "$" + s.rent[0] * 2) +
            [1, 2, 3, 4].map((k) => tr(`With ${k} house${k > 1 ? "s" : ""} ${"🏠".repeat(k)}`, "$" + s.rent[k])).join("") +
            tr("With a hotel 🏨", "$" + s.rent[5]) + tr("Each house costs", "$" + hc) + tr("Mortgage value", "$" + s.price / 2) + "</table>";
        } else if (s.t === "transit") {
          h += `<p>A transit stop. The more stops one player owns, the higher the rent.</p><table class="tt-tbl">` + tr("Price", "$" + s.price) +
            [1, 2, 3, 4].map((k) => tr(`Owner has ${k} stop${k > 1 ? "s" : ""}`, "$" + 25 * 2 ** (k - 1))).join("") + tr("Mortgage value", "$" + s.price / 2) + "</table>";
        } else if (s.t === "util") {
          h += `<p>Rent is the <b>dice roll × 4</b>. If the owner has both Power Plant and Water Works: <b>dice roll × 10</b>.</p><table class="tt-tbl">` + tr("Price", "$" + s.price) + tr("Mortgage value", "$" + s.price / 2) + "</table>";
        } else {
          h += "<p>" + ({ start: "Every time you pass or land here, collect <b>$200</b>.", timeout: "If you're just landing here, you're only visiting. Players sent to Time Out wait here: pay $50, use a pass, or roll doubles (3 tries).",
            park: "A nice quiet park. Nothing happens — have a rest! 🌳", gotimeout: "Go straight to Time Out ⏳ — don't pass Start, no $200.",
            tax: `Pay <b>$${s.amount}</b> to the town.`, lucky: "Draw a Lucky Break card 🍀 — usually something good!", news: "Draw a Town News card 📰 — could be good or bad." }[s.t]) + "</p>";
        }
        if (isProp(i)) {
          h += `<p>Owner: <b>${o.o >= 0 ? nm(G.players[o.o]) : "nobody yet — for sale"}</b>` + (o.h ? ` · ${o.h === 5 ? "🏨 hotel" : "🏠".repeat(o.h)}` : "") + (o.m ? " · 💤 mortgaged (no rent)" : "") + "</p>";
          if (o.o >= 0 && !o.m) h += `<p>Rent right now: <b>${s.t === "util" ? "dice × " + (UTILS.every((j) => G.own[j].o === o.o) ? 10 : 4) : "$" + rentFor(i, 7)}</b></p>`;
        }
        const here = G.players.filter((p) => !p.out && p.pos === i);
        if (here.length) h += `<p>Here now: ${here.map(nm).join(", ")}</p>`;
        openSheet(h);
      }
      function propLine(i) { return `<span class="tt-sw" style="background:${colorOf(i)}"></span>${SPACES[i].em} ${esc(SPACES[i].name)}`; }
      function openBuild() {
        const pi = G.turn, p = cur();
        const box = BG.el("div", {}, [BG.el("h3", { text: "🔨 Build houses" }), BG.el("p", { html: `You have <b>$${p.money}</b>. Own every street of a colour to build. Build evenly. 4 houses → hotel.` })]);
        let any = false;
        for (const g in GIDX) {
          if (!hasSet(pi, g)) continue;
          any = true;
          GIDX[g].forEach((i) => {
            const o = G.own[i], hc = GROUPS[g].house;
            const row = BG.el("div", { class: "tt-li" }, [BG.el("span", { class: "n", html: propLine(i) + ` <b>${o.h === 5 ? "🏨" : "🏠".repeat(o.h) || "—"}</b>` })]);
            const b1 = BG.el("button", { type: "button", "data-build": i, text: `+ ${o.h === 4 ? "hotel" : "house"} $${hc}`, onclick: () => { BG.sound("click"); if (!mine()) return; build(pi, i); paint(); openBuild(); sync(); } });
            b1.disabled = !canBuild(pi, i);
            const b2 = BG.el("button", { type: "button", "data-sell": i, text: `sell +$${hc / 2}`, onclick: () => { BG.sound("click"); if (!mine()) return; if (canSell(pi, i)) { sellHouse(pi, i); log(`🔨 ${nm(p)} sells a building on ${SPACES[i].name}`); } paint(); openBuild(); sync(); } });
            b2.disabled = !canSell(pi, i);
            row.append(b1, b2);
            box.append(row);
          });
        }
        if (!any) box.append(BG.el("p", { html: "<b>You don't own a whole colour set yet.</b> Buy or trade for all the streets of one colour first!" }));
        openSheet(box);
      }
      function openMortgage() {
        const pi = G.turn, p = cur();
        const box = BG.el("div", {}, [BG.el("h3", { text: "💰 Mortgage" }), BG.el("p", { html: `You have <b>$${p.money}</b>. Mortgage = the bank gives you half the price, but nobody pays you rent there until you pay it back (+10%). Sell houses on a colour first.` })]);
        let any = false;
        G.own.forEach((o, i) => {
          if (o.o !== pi) return;
          any = true;
          const row = BG.el("div", { class: "tt-li" }, [BG.el("span", { class: "n", html: propLine(i) + (o.m ? " 💤" : "") })]);
          if (o.m) {
            const b = BG.el("button", { type: "button", "data-unmort": i, text: `Pay back $${unmortCost(i)}`, onclick: () => { BG.sound("click"); if (!mine()) return; if (canUnmortgage(pi, i)) { p.money -= unmortCost(i); o.m = false; log(`💵 ${nm(p)} pays back ${SPACES[i].name}`); } paint(); openMortgage(); sync(); } });
            b.disabled = !canUnmortgage(pi, i); row.append(b);
          } else {
            const b = BG.el("button", { type: "button", "data-mort": i, text: `Mortgage +$${SPACES[i].price / 2}`, onclick: () => { BG.sound("coin"); if (!mine()) return; if (canMortgage(pi, i)) { mortgage(pi, i); log(`💰 ${nm(p)} mortgages ${SPACES[i].name}`); } paint(); openMortgage(); sync(); } });
            b.disabled = !canMortgage(pi, i); row.append(b);
          }
          box.append(row);
        });
        if (!any) box.append(BG.el("p", { text: "You don't own any properties yet." }));
        openSheet(box);
      }
      let tr = null;
      function openTrade(reset) {
        const pi = G.turn, others = G.players.map((_, j) => j).filter((j) => j !== pi && !G.players[j].out);
        if (!tr || reset !== false || tr.a !== pi || !others.includes(tr.b)) tr = { a: pi, b: others[0], give: new Set(), get: new Set(), cashA: 0, cashB: 0 };
        const box = BG.el("div", {}, [BG.el("h3", { text: "🤝 Trade" })]);
        const pr = BG.el("div", { class: "row", style: { justifyContent: "flex-start", margin: "4px 0" } }, [BG.el("span", { text: "Trade with:" })]);
        others.forEach((j) => pr.append(BG.el("button", { type: "button", class: "sm" + (j === tr.b ? " sel" : ""), "data-partner": j, text: G.players[j].emoji + " " + G.players[j].name,
          onclick: () => { BG.sound("click"); tr = { a: pi, b: j, give: new Set(), get: new Set(), cashA: 0, cashB: 0 }; openTrade(false); } })));
        box.append(pr);
        const col = (who, set, title, cashKey) => {
          const c = BG.el("div", {}, [BG.el("h4", { html: title })]);
          let n = 0;
          G.own.forEach((o, i) => {
            if (o.o !== who || !tradable(i)) return;
            n++;
            const cb = BG.el("input", { type: "checkbox", "data-tp": i, onchange: (e) => { if (e.target.checked) set.add(i); else set.delete(i); } });
            cb.checked = set.has(i);
            c.append(BG.el("label", {}, [cb, BG.el("span", { html: propLine(i) + (o.m ? " 💤" : "") })]));
          });
          if (!n) c.append(BG.el("p", { class: "sub", text: "No properties to trade" }));
          const inp = BG.el("input", { type: "number", min: "0", step: "10", max: String(G.players[who].money), value: String(tr[cashKey]), "data-cash": cashKey,
            oninput: (e) => { tr[cashKey] = Math.max(0, Math.min(G.players[who].money, Math.floor(+e.target.value || 0))); } });
          c.append(BG.el("label", {}, [BG.el("span", { text: "+ cash $" }), inp]));
          return c;
        };
        box.append(BG.el("div", { class: "tt-tr" }, [col(pi, tr.give, `${nm(G.players[pi])} gives`, "cashA"), col(tr.b, tr.get, `${nm(G.players[tr.b])} gives`, "cashB")]));
        const out = BG.el("div", {});
        box.append(BG.el("div", { class: "row" }, [BG.el("button", { type: "button", class: "big", "data-act": "offer", text: "Offer trade", onclick: () => offer(out) })]), out);
        openSheet(box);
      }
      function offer(out) {
        BG.sound("click");
        const t = { a: tr.a, b: tr.b, give: [...tr.give], get: [...tr.get], cashA: tr.cashA, cashB: tr.cashB };
        if (!t.give.length && !t.get.length && !t.cashA && !t.cashB) { out.innerHTML = `<div class="tt-ask">Pick something to trade first!</div>`; return; }
        if (G.players[t.a].money < t.cashA || G.players[t.b].money < t.cashB) { out.innerHTML = `<div class="tt-ask">Not enough cash for that.</div>`; return; }
        const B = G.players[t.b];
        if (online) {
          if (!mine()) return;
          G.offer = t; tr = null;
          G.msg = `🤝 ${nm(G.players[t.a])} offers ${nm(B)} a trade — waiting for an answer…`;
          log(`🤝 ${nm(G.players[t.a])} offers ${nm(B)} a trade`);
          openSheet(`<h3>🤝 Offer sent</h3><p>${describe(t)}</p><div class="tt-ask">Waiting for ${nm(B)} to answer…</div>`, true, "wait");
          paint(); sync();
          return;
        }
        if (!human(t.b)) {
          const ok = cpuAccepts(t.b, t);
          if (ok && execTrade(t)) { G.msg = `🤝 ${nm(B)} said yes! Deal done.`; paint(); tr = null; openSheet(`<h3>🤝 Deal!</h3><p>${nm(B)} said <b>yes</b>.</p><p>${describe(t)}</p>`); }
          else { out.innerHTML = `<div class="tt-ask">${nm(B)} says <b>no thanks</b> 🙅 — try a better offer.</div>`; snd("bad"); }
          return;
        }
        out.innerHTML = "";
        out.append(BG.el("div", { class: "tt-ask" }, [
          BG.el("p", { html: `Pass the screen to <b>${nm(B)}</b>.<br>${describe(t)}<br>Do you accept?` }),
          BG.el("div", { class: "row" }, [
            BG.el("button", { type: "button", class: "sel", "data-act": "accept", text: "✅ Accept", onclick: () => { BG.sound("click"); if (execTrade(t)) { G.msg = "🤝 Deal done!"; tr = null; paint(); openSheet(`<h3>🤝 Deal!</h3><p>${describe(t)}</p>`); } } }),
            BG.el("button", { type: "button", "data-act": "decline", text: "❌ No thanks", onclick: () => { BG.sound("click"); out.innerHTML = `<div class="tt-ask">${nm(B)} said no.</div>`; } }),
          ]),
        ]));
      }

      // ---------- online ----------
      const clone = (x) => JSON.parse(JSON.stringify(x));
      const stable = (x) => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, kk) => ((o[kk] = v[kk]), o), {}) : v));
      function presence() {   // who's here: the shell's latest poll (net.players only changes with new states)
        try { const r = window.__bg && window.__bg.room && window.__bg.room(); if (r && r.view && r.view.players && r.code === net.code) return r.view.players; } catch (e) {}
        return net.players || [];
      }
      function here(s) { const q = presence()[s]; return !q || q.here !== false; }
      function nextSeat() {
        if (!G || G.over) return -1;
        const s = G.offer ? G.offer.b : G.turn;
        return here(s) ? s : -1;   // someone who has gone: let anyone move, so the turn can be skipped
      }
      let sending = false, dirty = false, sendP = Promise.resolve(true);
      function sync() {
        if (!online || !G || !alive) return sendP;
        dirty = true;
        if (sending) return sendP;
        sending = true;
        sendP = (async () => {
          let ok = true;
          try {
            while (dirty && alive) {
              dirty = false;
              const st = clone(G);
              if (net.state && stable(st) === stable(net.state)) continue;   // nothing changed (the server sorts keys)
              ok = await net.send(st, nextSeat());
              if (!ok) {   // refused or someone moved first: go back to the room's state
                dirty = false;
                if (alive && net.state && net.state.players) { G = clean(clone(net.state)); closeSheet(); paint(true); checkOffer(); }
                break;
              }
            }
          } catch (e) { console.error("tycoon:", e); }
          sending = false;
          return ok;
        })();
        return sendP;
      }
      // states from other browsers are only data: keep their HTML to the few tags we write ourselves
      function cleanHtml(h) {
        return String(h == null ? "" : h).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))
          .replace(/&lt;(\/?)(b|br|small)&gt;/g, "<$1$2>").replace(/&lt;span class="tt-card"&gt;/g, '<span class="tt-card">').replace(/&lt;\/span&gt;/g, "</span>")
          .replace(/&amp;(amp|lt|gt|quot|#39);/g, "&$1;");
      }
      function clean(s) {
        s.players.forEach((p, i) => { if (!TOKENS.includes(p.emoji)) p.emoji = TOKENS[i % TOKENS.length]; if (!/^#[0-9a-f]{6}$/i.test(p.color)) p.color = COLORS[i % 4]; p.name = String(p.name || "Player " + (i + 1)).slice(0, 20); });
        s.msg = cleanHtml(s.msg); s.log = (s.log || []).map(cleanHtml);
        return s;
      }
      let rq = Promise.resolve();
      function onRemote(st) { rq = rq.then(() => applyRemote(st)).catch((e) => console.error("tycoon:", e)); }
      async function applyRemote(st) {
        if (!alive || !st || !Array.isArray(st.players)) return;
        const old = G;
        G = clean(clone(st));
        if (!old || !cells.length || !wrap.contains(bw)) buildBoard();
        const a = G.anim, oa = old && old.anim;
        if (old && a && (!oa || a.n !== oa.n) && (a.path.length || a.roll) && old.players[a.pi]) {
          anim = true;
          if (sheetKind !== "ask") closeSheet();
          disp = { pi: a.pi, pos: old.players[a.pi].pos };
          hiCell = -1;
          if (a.roll) {
            for (let k = 0; k < 4; k++) { shake = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]; paint(true); await wait(70); }
            shake = null; BG.sound("drop");
          }
          paint(true);
          await wait(250);
          for (const pos of a.path) { disp.pos = pos; paintTokens(); BG.sound("move"); await wait(120); }
          disp = null; anim = false;
          if (a.path.length) hiCell = a.path[a.path.length - 1];
        }
        if (old && old.players[me] && G.players[me]) {
          const d = G.players[me].money - old.players[me].money;
          if (d > 0) BG.sound("coin"); else if (d <= -100) BG.sound("bad");
        }
        if (G.turn !== (old && old.turn)) hiCell = -1;
        if (sheetKind === "wait" && !G.offer) closeSheet();
        paint(true);
        checkOffer();
        if (G.over) announce(); else announced = false;
      }
      function checkOffer() {
        if (!online || !G) return;
        if (G.offer && G.offer.b === me && !G.over) {
          if (sheetKind === "ask") return;
          const box = BG.el("div", {}, [
            BG.el("h3", { html: `${nm(G.players[me])}, a trade offer!` }),
            BG.el("p", { html: describe(G.offer) }),
            BG.el("div", { class: "row" }, [
              BG.el("button", { type: "button", class: "sel", "data-act": "accept", text: "✅ Accept", onclick: () => answerOffer(true) }),
              BG.el("button", { type: "button", "data-act": "decline", text: "❌ No thanks", onclick: () => answerOffer(false) }),
            ]),
          ]);
          openSheet(box, true, "ask");
          BG.sound("coin");
        } else if (sheetKind === "ask") closeSheet();
      }
      function answerOffer(yes) {
        BG.sound("click");
        if (!G || !G.offer || G.offer.b !== me || G.over || anim) return;
        const t = G.offer, A = G.players[t.a], B = G.players[t.b];
        G.offer = null;
        if (yes && execTrade(t)) G.msg = `🤝 Deal! ${nm(B)} said yes.<br>${describe(t)}`;
        else { G.msg = yes ? "That trade doesn't work any more." : `${nm(B)} said no thanks to ${nm(A)}'s trade.`; log(`🙅 ${nm(B)} says no to ${nm(A)}'s trade`); }
        closeSheet(); paint(true); sync();
      }
      // someone gone for a long time on their turn: the next player who is here skips it
      const gone = {};
      function checkGone() {
        if (!alive || !G || G.over || anim || sending) return;
        const ps = presence(), now = Date.now();
        ps.forEach((q, i) => { if (q.here === false) gone[i] = gone[i] || now; else delete gone[i]; });
        const s = G.offer ? G.offer.b : G.turn, n = G.players.length;
        if (s === me || !gone[s] || now - gone[s] < GONE_MS) return;
        let j = s;
        for (let k = 0; k < n; k++) { j = (j + 1) % n; if (j === s || (!G.players[j].out && here(j))) break; }
        if (j !== me || (net.next !== -1 && net.next !== me)) return;   // the room still waits for them
        if (G.offer) { G.offer = null; G.msg = `${nm(G.players[s])} left — the trade is off.`; }
        else { log(`⏭️ ${nm(G.players[s])} has left — skipping their turn`); nextTurn(); }
        paint(true); sync();
      }
      function onlineStart() {
        net.on(onRemote);
        poller = setInterval(checkGone, 2000);
        if (net.state) { onRemote(net.state); return; }
        if (!net.host) {
          wrap.innerHTML = "";
          wrap.append(BG.el("div", { class: "panel tt-setup" }, [BG.el("h2", { text: "🏙️ Town Tycoon" }), BG.el("p", { class: "sub", html: `Waiting for <b>${esc(net.name(0))}</b> to start the game…` })]));
          BG.status(`Waiting for ${esc(net.name(0))}…`);
          return;
        }
        // host: quick or full, then go ("Play again" keeps the last pick)
        if (net.round > 1 && onlineQuick != null) { cfg.quick = onlineQuick; begin(); return; }
        const paintLen = () => {
          wrap.innerHTML = "";
          BG.status("Pick how long to play");
          const p = BG.el("div", { class: "panel tt-setup" }, [BG.el("h2", { text: "🏙️ Town Tycoon" })]);
          p.append(BG.el("div", { class: "lbl", text: "Players" }));
          p.append(BG.el("p", { html: net.players.map((q, i) => `${TOKENS[i]} ${esc(net.name(i))}${i === me ? " <small>(you)</small>" : ""}`).join(" &nbsp; ") }));
          p.append(BG.el("div", { class: "lbl", text: "How long?" }));
          const lr = BG.el("div", { class: "row" });
          lr.append(BG.el("button", { type: "button", class: cfg.quick ? "sel" : "", "data-len": "quick", text: `⏱️ Quick (${ROUNDS} rounds — richest wins)`, onclick: () => { BG.sound("click"); cfg.quick = true; paintLen(); } }));
          lr.append(BG.el("button", { type: "button", class: cfg.quick ? "" : "sel", "data-len": "full", text: "🏁 Full (until one player is left)", onclick: () => { BG.sound("click"); cfg.quick = false; paintLen(); } }));
          p.append(lr);
          p.append(BG.el("button", { class: "big", type: "button", id: "tt-begin", text: "Start!", onclick: () => { BG.sound("click"); onlineQuick = cfg.quick; if (!G) begin(); } }));
          wrap.append(p);
        };
        paintLen();
      }

      if (online) onlineStart(); else setupScreen();

      return {
        destroy() {
          alive = false;
          clearInterval(poller);
          timers.forEach(clearTimeout); timers.clear();
          if (answer) { const a = answer; answer = null; a(false); }
        },
        onTheme() { paint(true); },
        state() {
          if (!G) return { setup: true, cfg: JSON.parse(JSON.stringify(cfg)) };
          return {
            phase: G.phase, turn: G.turn, round: G.round, quick: G.quick, over: G.over, winner: G.winner, dice: G.dice.slice(), canBuy: G.canBuy,
            players: G.players.map((p) => ({ name: p.name, emoji: p.emoji, cpu: p.cpu, money: p.money, pos: p.pos, jail: p.jail, passes: p.passes.length, out: p.out, worth: worth(p) })),
            positions: G.players.map((p) => p.pos), money: G.players.map((p) => p.money),
            owners: G.own.map((o) => o.o), houses: G.own.map((o) => o.h), mortgaged: G.own.map((o) => o.m), log: G.log.slice(0, 10),
            offer: G.offer ? clone(G.offer) : null, me, anim: !!anim, sending, msg: G.msg,
          };
        },
        autoplay(on) {
          if (online) return;
          auto = !!on; fast = !!on;
          if (!G) begin();
          if (auto) { closeSheet(); if (answer) { const a = answer; answer = null; a(false); } }
          paint(true);
          runTurns();
        },
        setDice(a, b) { forced = [a, b]; },
        _fast(on) { fast = !!on; },
        begin(opts) { if (online && (!net.host || G)) return; begin(opts); },
        // test-only: give a player properties / cash directly (online: sent to the room if it's this screen's turn)
        _cheat(fn) { fn(G, { paint: () => paint(true), SPACES, GIDX, nextTurn, finish }); paint(true); return online ? sync() : null; },
        _goneMs(ms) { GONE_MS = ms; },
        sync: () => sendP,
      };
    },
  });
})();
