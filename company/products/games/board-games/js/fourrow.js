/* Four in a Row — drop discs into a 7×6 board; four in a line wins. */
(function () {
  const W = 7, H = 6, ORDER = [3, 2, 4, 1, 5, 0, 6];

  function winLine(b, who) {   // b[r][c], r=0 is the top row
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (b[r][c] !== who) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (rr < 0 || rr >= H || cc < 0 || cc >= W || b[rr][cc] !== who) break;
          line.push([rr, cc]);
        }
        if (line.length === 4) return line;
      }
    }
    return null;
  }
  const lowest = (b, c) => { for (let r = H - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; };
  const full = (b) => b[0].every((x) => x);

  // computer: alpha-beta over windows of four
  function score(b, me) {
    const op = 3 - me; let s = 0;
    for (let r = 0; r < H; r++) if (b[r][3] === me) s += 3;
    const win = (cells) => {
      let m = 0, o = 0;
      for (const v of cells) { if (v === me) m++; else if (v === op) o++; }
      if (m && o) return 0;
      if (m === 3) return 5; if (m === 2) return 2;
      if (o === 3) return -4; if (o === 2) return -1;
      return 0;
    };
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (c + 3 < W) s += win([b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]]);
      if (r + 3 < H) s += win([b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]]);
      if (r + 3 < H && c + 3 < W) s += win([b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]]);
      if (r + 3 < H && c - 3 >= 0) s += win([b[r][c], b[r + 1][c - 1], b[r + 2][c - 2], b[r + 3][c - 3]]);
    }
    return s;
  }
  function search(b, depth, alpha, beta, me, turn, budget) {
    budget.n++;
    const op = 3 - me;
    if (winLine(b, me)) return 100000 + depth;
    if (winLine(b, op)) return -100000 - depth;
    if (full(b)) return 0;
    if (depth === 0 || budget.n > budget.max) return score(b, me);
    let best = turn === me ? -Infinity : Infinity;
    for (const c of ORDER) {
      const r = lowest(b, c); if (r < 0) continue;
      b[r][c] = turn;
      const v = search(b, depth - 1, alpha, beta, me, 3 - turn, budget);
      b[r][c] = 0;
      if (turn === me) { if (v > best) best = v; if (best > alpha) alpha = best; }
      else { if (v < best) best = v; if (best < beta) beta = best; }
      if (alpha >= beta) break;
    }
    return best;
  }
  function cpuMove(b, me, level) {
    const legal = ORDER.filter((c) => lowest(b, c) >= 0);
    // always take a win / block a loss, even on Easy
    for (const who of [me, 3 - me]) for (const c of legal) {
      const r = lowest(b, c); b[r][c] = who; const w = winLine(b, who); b[r][c] = 0;
      if (w && (who === me || level > 1 || Math.random() < 0.6)) return c;
    }
    if (level === 1 && Math.random() < 0.55) return legal[Math.floor(Math.random() * legal.length)];
    const depth = level === 1 ? 2 : level === 2 ? 4 : 7;
    const budget = { n: 0, max: level === 3 ? 600000 : 80000 };
    let best = legal[0], bestV = -Infinity;
    for (const c of legal) {
      const r = lowest(b, c); b[r][c] = me;
      let v = search(b, depth - 1, -Infinity, Infinity, me, 3 - me, budget);
      b[r][c] = 0;
      if (level < 3) v += Math.random() * 3;
      if (v > bestV) { bestV = v; best = c; }
    }
    return best;
  }

  BG.add({
    id: "fourrow", name: "Four in a Row", emoji: "🔴", online: true,
    short: "Drop discs — get four in a line",
    blurb: "Take turns dropping discs into the board. First to line up four — across, up and down, or on a slant — wins.",
    help: "<ul><li>Tap a column to drop your disc. It falls to the lowest empty spot.</li><li>Get <b>four of your discs in a line</b> — across, up and down, or diagonal — to win.</li><li>Block your opponent when they have three in a line!</li><li>If the board fills up with no four in a line, it's a draw.</li></ul>",
    start(root, { mode, level, net }) {
      const b = Array.from({ length: H }, () => Array(W).fill(0));
      let turn = 1, done = false, busy = false, alive = true, history = [];
      const on = mode === "online", mine = on ? net.seat + 1 : 0;   // online: seat 0 = red (goes first), seat 1 = yellow
      const names = mode === "cpu" ? { 1: "You", 2: "Computer" } : on ? { 1: mine === 1 ? "You" : net.name(0), 2: mine === 2 ? "You" : net.name(1) } : { 1: "Player 1", 2: "Player 2" };
      const dot = (p) => `<span class="dot" style="background:var(--p${p})"></span>`;

      const css = BG.el("style", { html: `
        .fr{--sz:min(12.4vw,9.6vh,70px);display:flex;flex-direction:column;align-items:center;gap:10px}
        .fr-grid{display:grid;grid-template-columns:repeat(${W},var(--sz));gap:calc(var(--sz)*.1);padding:calc(var(--sz)*.15);background:var(--board);border-radius:18px;box-shadow:0 6px 0 #0003}
        html[data-theme=space] .fr-grid{box-shadow:0 0 0 2px #22e4ff66,0 0 26px #22e4ff44}
        .fr-col{display:grid;grid-template-rows:repeat(${H},var(--sz));gap:calc(var(--sz)*.1);cursor:pointer;border-radius:12px}
        .fr-col:hover{background:#ffffff22}
        .fr-cell{width:var(--sz);height:var(--sz);border-radius:50%;background:var(--hole);box-shadow:inset 0 3px 6px #0004;position:relative;overflow:visible}
        .fr-disc{position:absolute;inset:6%;border-radius:50%;box-shadow:inset 0 -4px 0 #0003,inset 0 3px 0 #fff6}
        html[data-theme=space] .fr-disc{box-shadow:0 0 12px currentColor,inset 0 -3px 0 #0005}
        .fr-disc.p1{background:var(--p1);color:var(--p1)} .fr-disc.p2{background:var(--p2);color:var(--p2)}
        .fr-disc.fall{animation:frfall .32s cubic-bezier(.5,0,1,1)}
        @keyframes frfall{from{transform:translateY(var(--from))}to{transform:translateY(0)}}
        .fr-disc.win{animation:frwin .6s ease-in-out infinite alternate}
        @keyframes frwin{to{transform:scale(.78)}}
        .fr-row{display:flex;gap:8px}` });
      const grid = BG.el("div", { class: "fr-grid" });
      const cols = [];
      for (let c = 0; c < W; c++) {
        const col = BG.el("div", { class: "fr-col", "data-col": c, onclick: () => human(c) });
        for (let r = 0; r < H; r++) col.append(BG.el("div", { class: "fr-cell", "data-r": r }));
        cols.push(col); grid.append(col);
      }
      const undoBtn = BG.el("button", { type: "button", text: "↶ Undo", onclick: undo, style: on ? { display: "none" } : {} });
      root.append(css, BG.el("div", { class: "fr" }, [grid, BG.el("div", { class: "fr-row" }, [undoBtn])]));

      function cell(r, c) { return cols[c].children[r]; }
      function paint(lastR, lastC) {
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
          const el = cell(r, c); el.innerHTML = "";
          if (b[r][c]) {
            const d = BG.el("div", { class: "fr-disc p" + b[r][c] });
            if (r === lastR && c === lastC) { d.classList.add("fall"); d.style.setProperty("--from", `calc(${-(r + 1)} * var(--sz) * 1.1)`); }
            el.append(d);
          }
        }
      }
      function say() {
        if (done) return;
        if (on && !net.state) { BG.status("Waiting for " + net.name(0) + " to start…"); return; }
        BG.status(mode === "cpu" && turn === 2 ? `${dot(2)} Computer is thinking…` : on && turn !== mine ? `${dot(turn)} Waiting for ${names[turn]}…` : `${dot(turn)} ${names[turn]}${names[turn] === "You" ? "r" : "'s"} turn`);
        undoBtn.disabled = !history.length || busy;
      }
      function drop(c) {
        const r = lowest(b, c); if (r < 0) return false;
        b[r][c] = turn; history.push(c); paint(r, c); BG.sound("drop");
        const w = winLine(b, turn);
        if (w) {
          done = true; w.forEach(([rr, cc]) => cell(rr, cc).firstChild.classList.add("win"));
          const youWon = on ? turn === mine : mode !== "cpu" || turn === 1;
          BG.status(`${dot(turn)} ${names[turn]} ${names[turn] === "You" ? "win" : "wins"}!`);
          BG.over(youWon ? (mode === "local" ? names[turn] + " wins! 🎉" : "You win! 🎉") : on ? names[turn] + " wins" : "The computer wins", "Four in a row!", youWon ? "win" : "lose");
        } else if (full(b)) {
          done = true; BG.status("It's a draw"); BG.over("It's a draw", "The board is full.", "draw");
        } else turn = 3 - turn;
        say(); return true;
      }
      const snap = () => ({ b: b.map((r) => r.slice()), turn, hist: history.slice(), over: done });
      function load(st) {   // online: someone else's move (or the first board)
        if (!st || !alive) return;
        const prev = history.length;
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) b[r][c] = st.b[r][c];
        history = st.hist.slice(); turn = st.turn; done = false;
        if (history.length === prev + 1) {   // one new disc: take it off and drop it again, so it falls, sounds and ends the game here too
          const c = history.pop(), r = lowest(b, c) + 1;
          turn = b[r][c]; b[r][c] = 0;   // whoever owns that disc moved
          drop(c);
        } else { paint(); done = !!st.over; say(); }
      }
      async function human(c) {
        if (done || busy || (mode === "cpu" && turn === 2)) return;
        if (on && (turn !== mine || !net.state)) { BG.sound("bad"); return; }
        if (lowest(b, c) < 0) { BG.sound("bad"); return; }
        drop(c);
        if (on) { busy = true; const ok = await net.send(snap(), done ? -1 : turn - 1); busy = false; if (!ok) say(); return; }
        if (mode === "cpu" && !done) {
          busy = true; say(); await BG.sleep(450); if (!alive) return;
          drop(cpuMove(b, 2, level)); busy = false; say();
        }
      }
      function undo() {
        if (busy || !history.length) return;
        const pop = () => { const c = history.pop(); b[lowest(b, c) + 1][c] = 0; };
        pop();
        if (mode === "cpu" && history.length % 2) pop();   // back to your own turn
        done = false; turn = history.length % 2 ? 2 : 1;
        paint(); say(); BG.sound("click");
      }
      paint(); say();
      if (on) {
        net.on(load);
        if (net.state) load(net.state);
        else if (net.host) net.send(snap(), 0).then(() => say());
      }
      return {
        destroy() { alive = false; },
        board: () => b.map((r) => r.slice()), turn: () => turn, done: () => done,
        play: (c) => human(c), cpu: (lv) => cpuMove(b, 2, lv || level),
      };
    },
  });
})();
