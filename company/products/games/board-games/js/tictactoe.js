/* Tic-Tac-Toe — three in a row on a 3×3 grid. Who goes first swaps every game. */
(function () {
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const winner = (b) => { for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return l; return null; };
  let games = 0;   // swaps the first player each game

  function minimax(b, me, turn) {
    const w = winner(b);
    if (w) return b[w[0]] === me ? 10 : -10;
    if (b.every((x) => x)) return 0;
    let best = turn === me ? -99 : 99;
    for (let i = 0; i < 9; i++) if (!b[i]) {
      b[i] = turn; const v = minimax(b, me, turn === "X" ? "O" : "X"); b[i] = "";
      best = turn === me ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  function cpuMove(b, me, level) {
    const free = b.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
    const op = me === "X" ? "O" : "X";
    for (const who of [me, op]) for (const i of free) {   // win, else block
      b[i] = who; const w = winner(b); b[i] = "";
      if (w && (who === me || level > 1 || Math.random() < 0.5)) return i;
    }
    if (level === 1 || (level === 2 && Math.random() < 0.3)) return free[Math.floor(Math.random() * free.length)];
    let best = [], bestV = -99;
    for (const i of free) {
      b[i] = me; const v = minimax(b, me, op); b[i] = "";
      if (v > bestV) { bestV = v; best = [i]; } else if (v === bestV) best.push(i);
    }
    return best[Math.floor(Math.random() * best.length)];
  }

  BG.add({
    id: "tictactoe", name: "Tic-Tac-Toe", emoji: "❌", online: true,
    short: "X and O — three in a row",
    blurb: "Take turns putting your X or O on the grid. Three in a row — across, down or corner to corner — wins.",
    help: "<ul><li>X and O take turns marking an empty square.</li><li>Get <b>three in a row</b> — across, up and down, or corner to corner — to win.</li><li>If all nine squares fill up with no winner, it's a draw.</li><li>Who goes first swaps every game.</li><li>On Hard the computer never loses — can you get a draw?</li></ul>",
    start(root, { mode, level, net }) {
      const b = Array(9).fill("");
      const on = mode === "online";
      const first = on ? (net.round % 2 ? "X" : "O") : games++ % 2 ? "O" : "X";   // online: who starts swaps every round
      let turn = first, done = false, busy = false, alive = true;
      const you = on ? (net.seat === 0 ? "X" : "O") : "X";   // online: seat 0 = X, seat 1 = O
      const seatOf = (p) => (p === "X" ? 0 : 1);
      const name = (p) => mode === "cpu" ? (p === you ? "You" : "Computer") : on ? (p === you ? "You" : net.name(seatOf(p))) : "Player " + p;
      const css = BG.el("style", { html: `
        .tt{--sz:min(27vw,22vh,150px);display:grid;grid-template-columns:repeat(3,var(--sz));gap:10px;padding:12px;background:var(--line);border-radius:22px}
        html[data-theme=space] .tt{background:#22e4ff33;box-shadow:0 0 26px #22e4ff33}
        .tt-c{width:var(--sz);height:var(--sz);border-radius:16px;background:var(--cell);border:0;box-shadow:var(--shadow);font:700 calc(var(--sz)*.62)/1 var(--font);padding:0;display:grid;place-items:center}
        .tt-c.X{color:var(--p1)} .tt-c.O{color:var(--p2)}
        html[data-theme=space] .tt-c.X,html[data-theme=space] .tt-c.O{text-shadow:0 0 14px currentColor}
        .tt-c.pop{animation:ttpop .22s ease-out} @keyframes ttpop{from{transform:scale(.4)}}
        .tt-c.win{background:var(--acc);color:#fff}
        html[data-theme=space] .tt-c.win{color:#061024}` });
      const grid = BG.el("div", { class: "tt" });
      const cells = b.map((_, i) => BG.el("button", { type: "button", class: "tt-c", "aria-label": "square " + (i + 1), onclick: () => human(i) }));
      cells.forEach((c) => grid.append(c));
      root.append(css, grid);

      const say = () => { if (!done) BG.status(on && !net.state ? "Waiting for " + net.name(0) + " to start…" : on && turn !== you ? `<b style="color:var(--${turn === "X" ? "p1" : "p2"})">${turn}</b> — waiting for ${name(turn)}…` : mode === "cpu" && turn !== you ? "Computer is thinking…" : `<b style="color:var(--${turn === "X" ? "p1" : "p2"})">${turn}</b> — ${name(turn)}${name(turn) === "You" ? "r" : "'s"} turn`); };
      function put(i) {
        b[i] = turn; cells[i].textContent = turn; cells[i].className = "tt-c pop " + turn; BG.sound("move");
        const w = winner(b);
        if (w) {
          done = true; w.forEach((k) => cells[k].classList.add("win"));
          const good = mode === "local" || turn === you;
          BG.status(name(turn) + (name(turn) === "You" ? " win!" : " wins!"));
          BG.over(good ? (mode === "local" ? name(turn) + " wins! 🎉" : "You win! 🎉") : on ? name(turn) + " wins" : "The computer wins", "Three in a row!", good ? "win" : "lose");
        } else if (b.every((x) => x)) { done = true; BG.status("It's a draw"); BG.over("It's a draw", "Nobody got three in a row.", "draw"); }
        else turn = turn === "X" ? "O" : "X";
        say();
      }
      async function cpu() {
        busy = true; say(); await BG.sleep(420); if (!alive) return;
        put(cpuMove(b, turn, level)); busy = false;
      }
      const snap = () => ({ b: b.slice(), turn, over: done });
      function load(st) {   // online: the other player's move (or the first board)
        if (!st || !alive) return;
        const changed = b.map((x, i) => (x !== st.b[i] ? i : -1)).filter((i) => i >= 0);
        if (changed.length === 1 && !b[changed[0]]) { turn = st.b[changed[0]]; put(changed[0]); return; }   // one new mark: place it here the same way
        for (let i = 0; i < 9; i++) { b[i] = st.b[i]; cells[i].textContent = b[i]; cells[i].className = "tt-c " + b[i]; }
        turn = st.turn; done = false; say();
      }
      async function human(i) {
        if (done || busy || (mode === "cpu" && turn !== you)) return;
        if (on && (turn !== you || !net.state)) { BG.sound("bad"); return; }
        if (b[i]) { BG.sound("bad"); return; }
        put(i);
        if (on) { busy = true; const ok = await net.send(snap(), done ? -1 : seatOf(turn)); busy = false; if (!ok) say(); return; }
        if (mode === "cpu" && !done) cpu();
      }
      say(); if (mode === "cpu" && turn !== you) cpu();
      if (on) { net.on(load); if (net.state) load(net.state); else if (net.host) net.send(snap(), seatOf(first)).then(say); }
      return { destroy() { alive = false; }, board: () => b.slice(), turn: () => turn, done: () => done, play: (i) => human(i), cpu: (lv) => cpuMove(b.slice(), turn, lv || level) };
    },
  });
})();
