/* Sea Battle — hide your fleet on a 10×10 sea, then take turns firing at the other side's. */
(function () {
  const N = 10;
  const FLEET = [["Carrier", 5], ["Cruiser", 4], ["Submarine", 3], ["Patrol boat", 3], ["Speedboat", 2]];
  const COLS = "ABCDEFGHIJ";

  function cellsOf(r, c, len, vert) { const a = []; for (let k = 0; k < len; k++) a.push(vert ? [r + k, c] : [r, c + k]); return a; }
  function canPlace(ships, r, c, len, vert, skip) {
    for (const [rr, cc] of cellsOf(r, c, len, vert)) {
      if (rr >= N || cc >= N) return false;
      for (const s of ships) if (s !== skip && s.cells.some(([a, b]) => a === rr && b === cc)) return false;
    }
    return true;
  }
  function randomFleet() {
    const ships = [];
    for (const [name, len] of FLEET) {
      for (let t = 0; t < 500; t++) {
        const vert = Math.random() < 0.5, r = Math.floor(Math.random() * N), c = Math.floor(Math.random() * N);
        if (canPlace(ships, r, c, len, vert)) { ships.push({ name, len, vert, cells: cellsOf(r, c, len, vert), hits: 0 }); break; }
      }
    }
    return ships.length === FLEET.length ? ships : randomFleet();
  }
  function newSide(name) { return { name, ships: [], shots: Array.from({ length: N }, () => Array(N).fill(0)) }; }   // shots: 0 none, 1 miss, 2 hit
  const shipAt = (side, r, c) => side.ships.find((s) => s.cells.some(([a, b]) => a === r && b === c));
  const sunk = (s) => s.hits >= s.len;
  const allSunk = (side) => side.ships.every(sunk);

  // computer aim. target = the side being shot at (only its .shots and sunk ships are "known")
  function cpuAim(target, level) {
    const sh = target.shots, free = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!sh[r][c]) free.push([r, c]);
    if (level === 1) {   // random, but finishes a ship it has hit half the time
      if (Math.random() < 0.5) { const t = huntNear(target); if (t) return t; }
      return free[Math.floor(Math.random() * free.length)];
    }
    if (level === 2) { const t = huntNear(target); if (t) return t; const par = free.filter(([r, c]) => (r + c) % 2 === 0); const pool = par.length ? par : free; return pool[Math.floor(Math.random() * pool.length)]; }
    // hard: count every way the ships still afloat could lie
    const open = target.ships.filter((s) => !sunk(s)).map((s) => s.len);
    const isSunkCell = (r, c) => { const s = shipAt(target, r, c); return s && sunk(s); };
    const liveHit = (r, c) => sh[r][c] === 2 && !isSunkCell(r, c);
    const anyLive = free.length && sh.some((row, r) => row.some((v, c) => liveHit(r, c)));
    const heat = Array.from({ length: N }, () => Array(N).fill(0));
    for (const len of open) for (const vert of [false, true]) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const cs = cellsOf(r, c, len, vert);
      if (cs.some(([a, b]) => a >= N || b >= N || sh[a][b] === 1 || isSunkCell(a, b))) continue;
      const hits = cs.filter(([a, b]) => liveHit(a, b)).length;
      if (anyLive && !hits) continue;
      const w = anyLive ? 1 + hits * 30 : 1;
      for (const [a, b] of cs) if (!sh[a][b]) heat[a][b] += w;
    }
    let best = [], bv = -1;
    for (const [r, c] of free) { if (heat[r][c] > bv) { bv = heat[r][c]; best = [[r, c]]; } else if (heat[r][c] === bv) best.push([r, c]); }
    return best[Math.floor(Math.random() * best.length)];
  }
  function huntNear(target) {
    const sh = target.shots, tries = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (sh[r][c] !== 2) continue; const s = shipAt(target, r, c); if (s && sunk(s)) continue;
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= N || cc >= N || sh[rr][cc]) continue;
        const lined = sh[r - dr] && sh[r - dr][c - dc] === 2;   // keep going along a line of hits
        tries.push({ p: [rr, cc], w: lined ? 2 : 1 });
      }
    }
    if (!tries.length) return null;
    const top = Math.max(...tries.map((t) => t.w)), pool = tries.filter((t) => t.w === top);
    return pool[Math.floor(Math.random() * pool.length)].p;
  }

  BG.add({
    id: "seabattle", name: "Sea Battle", emoji: "🚢", online: true,
    short: "Hide your ships, find theirs",
    blurb: "Hide your five ships on the sea, then take turns firing at your opponent's sea. Sink every ship to win.",
    help: "<ul><li>First, hide your 5 ships: tap a ship's name, then tap the sea. <b>Turn</b> flips it, <b>Shuffle</b> places them all for you.</li><li>Then take turns firing at a square on the other sea.</li><li><b>💥 Hit</b> means you found part of a ship — you fire again! <b>• Miss</b> is empty water and the turn passes.</li><li>When every square of a ship is hit, it <b>sinks</b>.</li><li>Sink all 5 ships to win.</li><li>2 players: pass the device when it says so, and don't peek!</li></ul>",
    start(root, { mode, level, net }) {
      let alive = true, phase = "place", turn = 0, busy = false, placingIdx = 0, vert = false;
      const on = mode === "online", me = on ? net.seat : 0;   // online: each browser hides its own fleet, seat 0 fires first
      const sides = mode === "cpu" ? [newSide("You"), newSide("Computer")] : on ? [newSide(net.name(0)), newSide(net.name(1))] : [newSide("Player 1"), newSide("Player 2")];
      let placer = me;   // whose fleet is being placed
      let finished = false, seenShot = -1;

      const css = BG.el("style", { html: `
        .sb{--cz:min(8.2vw,34px);display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}
        .sb-boards{display:flex;flex-wrap:wrap;gap:22px;justify-content:center;align-items:flex-start}
        .sb-b{display:flex;flex-direction:column;align-items:center;gap:6px}
        .sb-b h3{font-size:16px}
        .sb-g{display:grid;grid-template-columns:calc(var(--cz)*.6) repeat(${N},var(--cz));grid-auto-rows:var(--cz);gap:2px;padding:6px;background:var(--sea2);border-radius:14px}
        html[data-theme=space] .sb-g{box-shadow:0 0 0 1px #22e4ff66,0 0 20px #22e4ff33}
        .sb-g.small{--cz:min(4.6vw,22px)}
        .sb-l{display:grid;place-items:center;font:600 calc(var(--cz)*.42) var(--font);color:#fff}
        html[data-theme=space] .sb-l{color:var(--soft)}
        .sb-c{border-radius:5px;background:var(--sea);display:grid;place-items:center;font-size:calc(var(--cz)*.6);line-height:1;position:relative}
        .sb-g.aim .sb-c.open{cursor:crosshair} .sb-g.aim .sb-c.open:hover{background:var(--acc)}
        .sb-c.ship{background:#7b8794} html[data-theme=space] .sb-c.ship{background:#3c5a8c}
        .sb-c.ghost{background:var(--good)} .sb-c.ghostbad{background:var(--bad)}
        .sb-c.miss::after{content:"";width:28%;height:28%;border-radius:50%;background:var(--miss);opacity:.9}
        .sb-c.hit{background:var(--hit)} .sb-c.hit::after{content:"💥"}
        .sb-c.sunk{background:#4a2a2a} html[data-theme=space] .sb-c.sunk{background:#5a1840}
        .sb-c.sunk::after{content:"✖";color:#fff;font-weight:700}
        .sb-c.boom{animation:sbboom .4s ease-out} @keyframes sbboom{from{transform:scale(1.6)}}
        .sb-fleet{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:560px}
        .sb-fleet button.done{opacity:.55}
        .sb-fleet .gone{text-decoration:line-through;opacity:.5}
        .sb-pass{padding:40px 20px;text-align:center}` });
      const box = BG.el("div", { class: "sb" });
      root.append(css, box);

      function grid(side, opts) {   // opts: {own, aim, small, onCell, onHover}
        const g = BG.el("div", { class: "sb-g" + (opts.small ? " small" : "") + (opts.aim ? " aim" : "") });
        g.append(BG.el("div", { class: "sb-l" }));
        for (let c = 0; c < N; c++) g.append(BG.el("div", { class: "sb-l", text: COLS[c] }));
        for (let r = 0; r < N; r++) {
          g.append(BG.el("div", { class: "sb-l", text: r + 1 }));
          for (let c = 0; c < N; c++) {
            const s = shipAt(side, r, c), shot = side.shots[r][c];
            let cl = "sb-c";
            if (shot === 1) cl += " miss";
            else if (shot === 2) cl += s && sunk(s) ? " sunk" : " hit";
            else { if (opts.own && s) cl += " ship"; else cl += " open"; }
            const el = BG.el("div", { class: cl, "data-r": r, "data-c": c });
            if (opts.onCell) el.addEventListener("click", () => opts.onCell(r, c));
            if (opts.onHover) el.addEventListener("pointerenter", () => opts.onHover(r, c, g));
            g.append(el);
          }
        }
        return g;
      }
      const cellEl = (g, r, c) => g.children[(N + 1) * (r + 1) + c + 1];

      // ---- placing ----
      function drawPlace() {
        const side = sides[placer];
        box.innerHTML = "";
        BG.status(mode === "local" ? `${side.name}: hide your ships` : "Hide your ships");
        const fleet = BG.el("div", { class: "sb-fleet" });
        FLEET.forEach(([name, len], i) => {
          const placed = side.ships.find((s) => s.name === name);
          fleet.append(BG.el("button", { type: "button", class: (i === placingIdx ? "sel " : "") + (placed ? "done" : ""), text: `${name} (${len})`,
            onclick: () => { placingIdx = i; BG.sound("click"); drawPlace(); } }));
        });
        const g = grid(side, { own: true, onCell: place, onHover: hover });
        g.addEventListener("pointerleave", () => drawPlaceGrid(g));
        const ready = side.ships.length === FLEET.length;
        const btns = BG.el("div", { class: "row" }, [
          BG.el("button", { type: "button", text: vert ? "↔ Turn" : "↕ Turn", onclick: () => { vert = !vert; BG.sound("click"); drawPlace(); } }),
          BG.el("button", { type: "button", text: "🔀 Shuffle", onclick: () => { side.ships = randomFleet(); placingIdx = FLEET.length; BG.sound("move"); drawPlace(); } }),
          BG.el("button", { type: "button", text: "Clear", onclick: () => { side.ships = []; placingIdx = 0; drawPlace(); } }),
          BG.el("button", { type: "button", class: "big", text: "Ready!", onclick: ready ? donePlacing : null }),
        ]);
        if (!ready) btns.lastChild.disabled = true;
        box.append(fleet, BG.el("div", { class: "sb-b" }, [g]), btns,
          BG.el("p", { class: "sub", text: placingIdx < FLEET.length ? `Tap the sea to place your ${FLEET[placingIdx][0]}.` : "All ships placed. Tap a ship's name to move it." }));
      }
      function drawPlaceGrid(g) { const side = sides[placer]; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const el = cellEl(g, r, c); el.classList.remove("ghost", "ghostbad"); el.classList.toggle("ship", !!shipAt(side, r, c)); } }
      function hover(r, c, g) {
        if (placingIdx >= FLEET.length) return;
        drawPlaceGrid(g);
        const side = sides[placer], [name, len] = FLEET[placingIdx], mine = side.ships.find((s) => s.name === name);
        const ok = canPlace(side.ships, r, c, len, vert, mine);
        for (const [a, b] of cellsOf(r, c, len, vert)) if (a < N && b < N) cellEl(g, a, b).classList.add(ok ? "ghost" : "ghostbad");
      }
      function place(r, c) {
        if (placingIdx >= FLEET.length) return;
        const side = sides[placer], [name, len] = FLEET[placingIdx], mine = side.ships.find((s) => s.name === name);
        if (!canPlace(side.ships, r, c, len, vert, mine)) { BG.sound("bad"); return; }
        side.ships = side.ships.filter((s) => s !== mine);
        side.ships.push({ name, len, vert, cells: cellsOf(r, c, len, vert), hits: 0 });
        BG.sound("move");
        placingIdx = FLEET.findIndex(([n]) => !side.ships.find((s) => s.name === n));
        if (placingIdx < 0) placingIdx = FLEET.length;
        drawPlace();
      }
      function donePlacing() {
        BG.sound("click");
        if (on) {
          if (!net.state) return;
          const mine = JSON.parse(JSON.stringify(sides[me].ships));
          waitPlace();
          net.update((st) => {
            st.fleets[me] = mine;
            if (st.fleets.every(Boolean)) { st.phase = "battle"; st.turn = 0; }
            return { state: st, next: st.phase === "battle" ? 0 : -1 };
          }).then((ok) => { if (ok) load(net.state); else BG.status("⚠️ That didn't go through — press Ready again."); });
          return;
        }
        if (mode === "cpu") { sides[1].ships = randomFleet(); startBattle(); }
        else if (placer === 0) { placer = 1; placingIdx = 0; vert = false; passScreen("Player 2", "Hand the device to Player 2 to hide their ships.", drawPlace); }
        else passScreen("Player 1", "Ready to battle! Hand the device to Player 1.", startBattle);
      }
      function passScreen(who, text, next) {
        box.innerHTML = ""; BG.status("");
        box.append(BG.el("div", { class: "panel sb-pass" }, [BG.el("h2", { text: "🙈 Pass to " + who }), BG.el("p", { class: "sub", text }),
          BG.el("button", { type: "button", class: "big", text: "I'm " + who + " — go!", onclick: () => { BG.sound("click"); next(); } })]));
      }

      // ---- battle ----
      function startBattle() { phase = "battle"; turn = 0; drawBattle(); }
      function drawBattle(flash) {
        if (on) return drawOnline(flash);
        const me = sides[turn], them = sides[1 - turn];
        box.innerHTML = "";
        const left = them.ships.filter((s) => !sunk(s)).length;
        const cpuTurn = mode === "cpu" && turn === 1;
        if (!flash) BG.status(cpuTurn ? "Computer is aiming…" : (mode === "cpu" ? "Your turn — fire at the enemy sea!" : `${me.name}: fire at ${them.name}'s sea!`));
        const shown = mode === "cpu" ? sides[1] : them, own = mode === "cpu" ? sides[0] : me;
        const tg = grid(shown, { aim: !cpuTurn && !busy, onCell: fire });
        const og = grid(own, { own: true, small: true });
        if (flash) { const g = flash.onOwn ? og : tg; cellEl(g, flash.r, flash.c).classList.add("boom"); }
        const roster = (side) => BG.el("div", { class: "sb-fleet" }, side.ships.map((s) => BG.el("small", { class: sunk(s) ? "gone" : "", text: `${s.name} (${s.len})` })));
        box.append(BG.el("div", { class: "sb-boards" }, [
          BG.el("div", { class: "sb-b" }, [BG.el("h3", { text: (mode === "cpu" ? "Enemy sea" : them.name + "'s sea") + ` — ${left} ship${left === 1 ? "" : "s"} left` }), tg, roster(shown)]),
          BG.el("div", { class: "sb-b" }, [BG.el("h3", { text: mode === "cpu" ? "Your fleet" : "Your fleet (" + me.name + ")" }), og, roster(own)]),
        ]));
      }
      function shoot(target, r, c) {   // returns {hit, sunkShip, won}
        const s = shipAt(target, r, c);
        target.shots[r][c] = s ? 2 : 1;
        if (!s) { BG.sound("miss"); return { hit: false }; }
        s.hits++; BG.sound("hit");
        return { hit: true, sunkShip: sunk(s) ? s : null, won: allSunk(target) };
      }
      // ---- online ----
      function waitPlace() {
        box.innerHTML = "";
        BG.status("Waiting for " + sides[1 - me].name + " to hide their ships…");
        box.append(BG.el("div", { class: "sb-b" }, [BG.el("h3", { text: "Your fleet is ready" }), grid(sides[me], { own: true, small: true })]));
      }
      function drawOnline(flash) {
        const them = sides[1 - me], mine = turn === me && phase === "battle";
        box.innerHTML = "";
        const left = them.ships.filter((x) => !sunk(x)).length;
        if (!flash) BG.status(mine ? `Your turn — fire at ${them.name}'s sea!` : `Waiting for ${them.name} to fire…`);
        const tg = grid(them, { aim: mine && !busy, onCell: fire }), og = grid(sides[me], { own: true, small: true });
        if (flash) cellEl(flash.onOwn ? og : tg, flash.r, flash.c).classList.add("boom");
        const roster = (side) => BG.el("div", { class: "sb-fleet" }, side.ships.map((x) => BG.el("small", { class: sunk(x) ? "gone" : "", text: `${x.name} (${x.len})` })));
        box.append(BG.el("div", { class: "sb-boards" }, [
          BG.el("div", { class: "sb-b" }, [BG.el("h3", { text: `${them.name}'s sea — ${left} ship${left === 1 ? "" : "s"} left` }), tg, roster(them)]),
          BG.el("div", { class: "sb-b" }, [BG.el("h3", { text: "Your fleet" }), og, roster(sides[me])]),
        ]));
      }
      const snap = (extra) => Object.assign({ phase: phase === "over" ? "battle" : phase, fleets: sides.map((x) => (x.ships.length ? x.ships : null)), shots: sides.map((x) => x.shots), turn, over: false, winner: -1, last: null }, extra || {});
      function load(st) {
        if (!st || !alive) return;
        if (st.phase === "place") {
          if (st.fleets[me]) waitPlace(); else if (phase !== "place") { phase = "place"; drawPlace(); }
          return;
        }
        for (const i of [0, 1]) { sides[i].ships = JSON.parse(JSON.stringify(st.fleets[i])); sides[i].shots = JSON.parse(JSON.stringify(st.shots[i])); }
        phase = "battle"; turn = st.turn;
        const L = st.last;
        if (L && L.n !== seenShot) {
          seenShot = L.n;
          if (L.by !== me) {
            const at = COLS[L.c] + (L.r + 1), who = sides[L.by].name;
            BG.sound(L.hit ? "hit" : "miss");
            BG.status(L.hit ? (L.sunk ? `💥 ${who} sank your ${L.sunk}!` : `💥 ${who} hit you at ${at}!`) : `• ${who} missed at ${at}. ${st.over ? "" : "Your turn!"}`);
            drawBattle({ r: L.r, c: L.c, onOwn: true });
          } else drawBattle({ r: L.r, c: L.c });
        } else drawBattle();
        if (st.over && !finished) finish(st.winner);
      }
      async function fireOnline(r, c) {
        if (phase !== "battle" || busy || turn !== me || finished) return;
        const them = sides[1 - me];
        if (them.shots[r][c]) { BG.sound("bad"); return; }
        const res = shoot(them, r, c), at = COLS[c] + (r + 1);
        seenShot = (net.state && net.state.last ? net.state.last.n : 0) + 1;
        BG.status(res.hit ? (res.sunkShip ? `💥 ${at}: you sank the ${res.sunkShip.name}!` : `💥 ${at}: hit! Fire again.`) : `• ${at}: miss. ${them.name}'s turn.`);
        if (!res.hit) turn = 1 - me;
        drawBattle({ r, c });
        const st = snap({ turn, over: !!res.won, winner: res.won ? me : -1, last: { n: seenShot, by: me, r, c, hit: res.hit, sunk: res.sunkShip ? res.sunkShip.name : "" } });
        busy = true; const ok = await net.send(st, res.won ? -1 : turn); busy = false;
        if (!ok) { BG.status("⚠️ That shot didn't go through."); return; }
        drawBattle(); if (res.won) finish(me);
      }
      async function fire(r, c) {
        if (on) return fireOnline(r, c);
        if (phase !== "battle" || busy || (mode === "cpu" && turn === 1)) return;
        const them = sides[1 - turn];
        if (them.shots[r][c]) { BG.sound("bad"); return; }
        const res = shoot(them, r, c);
        const at = COLS[c] + (r + 1);
        BG.status(res.hit ? (res.sunkShip ? `💥 ${at}: you sank the ${res.sunkShip.name}!` : `💥 ${at}: hit! Fire again.`) : `• ${at}: miss.`);
        drawBattle({ r, c });
        if (res.won) return finish(turn);
        if (res.hit) return;   // hit = another shot
        busy = true; await BG.sleep(900); if (!alive) return; busy = false;
        if (mode === "cpu") { turn = 1; drawBattle(); cpuTurn(); }
        else { const nx = 1 - turn; passScreen(sides[nx].name, `${sides[turn].name} missed. Hand the device to ${sides[nx].name}.`, () => { turn = nx; drawBattle(); }); }
      }
      async function cpuTurn() {
        busy = true;
        while (alive) {
          await BG.sleep(700); if (!alive) return;
          const [r, c] = cpuAim(sides[0], level);
          const res = shoot(sides[0], r, c), at = COLS[c] + (r + 1);
          BG.status(res.hit ? (res.sunkShip ? `💥 The computer sank your ${res.sunkShip.name}!` : `💥 The computer hit you at ${at}!`) : `• The computer missed at ${at}.`);
          drawBattle({ r, c, onOwn: true });
          if (res.won) { busy = false; return finish(1); }
          if (!res.hit) break;
        }
        await BG.sleep(800); if (!alive) return;
        busy = false; turn = 0; drawBattle();
      }
      function finish(w) {
        if (finished) return; finished = true;
        phase = "over";
        const shots = (s) => s.shots.flat().filter(Boolean).length;
        const youWon = on ? w === me : mode !== "cpu" || w === 0;
        box.innerHTML = "";
        box.append(BG.el("div", { class: "sb-boards" }, [0, 1].map((i) => BG.el("div", { class: "sb-b" }, [BG.el("h3", { text: sides[i].name + "'s fleet" }), grid(sides[i], { own: true, small: true })]))));
        BG.status(on && w === me ? "You win!" : sides[w].name + (sides[w].name === "You" ? " win!" : " wins!"));
        BG.over(youWon ? (mode === "local" ? sides[w].name + " wins! 🎉" : "You win! 🎉") : on ? sides[w].name + " wins" : "The computer wins",
          `Every ship sunk in ${shots(sides[1 - w])} shots.`, youWon ? "win" : "lose");
      }

      drawPlace();
      if (on) {
        net.on(load);
        if (net.state) load(net.state);
        else if (net.host) net.send(snap({ phase: "place", fleets: [null, null] }), -1);
      }
      return {
        destroy() { alive = false; },
        state: () => ({ phase, turn, sides }),
        shuffle() { sides[placer].ships = randomFleet(); placingIdx = FLEET.length; drawPlace(); },
        ready: () => donePlacing(), fire: (r, c) => fire(r, c), aim: (lv) => cpuAim(sides[0], lv || level),
        sim(lv) {   // shots the computer needs to sink a random fleet (for testing the levels)
          const t = newSide("t"); t.ships = randomFleet(); let n = 0;
          while (!allSunk(t) && n < 100) { const [r, c] = cpuAim(t, lv); const s = shipAt(t, r, c); t.shots[r][c] = s ? 2 : 1; if (s) s.hits++; n++; }
          return n;
        },
      };
    },
  });
})();
