/* Chess — full rules (castling, en passant, promotion, check/mate, stalemate, 50-move, threefold, bare kings)
   and a computer opponent (Easy: random-ish, Medium: depth 2, Hard: iterative deepening + quiescence, ~0.8 s cap).
   Board is a DOM grid drawn with the page's CSS variables. See README.md for the game contract. */
(function () {
  "use strict";
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, BL = 8;
  const VAL = [0, 100, 320, 330, 500, 900, 20000];
  const N_OFF = [33, 31, 18, 14, -33, -31, -18, -14];
  const B_OFF = [17, 15, -17, -15], R_OFF = [16, 1, -16, -1], K_OFF = [17, 16, 15, 1, -1, -15, -16, -17];
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const MATE = 100000, INF = 1e9;
  const sqName = (s) => "abcdefgh"[s & 7] + ((s >> 4) + 1);
  const parseSq = (n) => (n.charCodeAt(1) - 49) * 16 + (n.charCodeAt(0) - 97);
  // castling-rights mask: moving from/to these squares clears rights (1 WK, 2 WQ, 4 BK, 8 BQ)
  const CR = new Array(128).fill(15);
  CR[0] = 13; CR[7] = 14; CR[4] = 12; CR[112] = 7; CR[119] = 11; CR[116] = 3;

  // piece-square tables (white's view, a8 first)
  const PST = {
    1: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    2: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    3: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    4: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    5: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    6: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
    7: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50],
  };

  class Pos {
    constructor(fen) { this.b = new Int8Array(128); this.king = [4, 116]; this.stack = []; this.load(fen || START); }
    load(fen) {
      const f = fen.trim().split(/\s+/);
      this.b.fill(0); this.stack = [];
      let r = 7, c = 0;
      for (const ch of f[0]) {
        if (ch === "/") { r--; c = 0; }
        else if (ch >= "1" && ch <= "8") c += +ch;
        else {
          const t = "pnbrqk".indexOf(ch.toLowerCase()) + 1, col = ch === ch.toLowerCase() ? BL : 0;
          this.b[r * 16 + c] = t | col;
          if (t === K) this.king[col ? 1 : 0] = r * 16 + c;
          c++;
        }
      }
      this.side = f[1] === "b" ? 1 : 0;
      const cs = f[2] || "-"; this.castle = 0;
      if (cs.includes("K")) this.castle |= 1; if (cs.includes("Q")) this.castle |= 2;
      if (cs.includes("k")) this.castle |= 4; if (cs.includes("q")) this.castle |= 8;
      this.ep = f[3] && f[3] !== "-" ? parseSq(f[3]) : -1;
      this.half = +(f[4] || 0); this.full = +(f[5] || 1);
    }
    fen() {
      let s = "";
      for (let r = 7; r >= 0; r--) {
        let e = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.b[r * 16 + c];
          if (!p) { e++; continue; }
          if (e) { s += e; e = 0; }
          const ch = " pnbrqk"[p & 7]; s += p & BL ? ch : ch.toUpperCase();
        }
        if (e) s += e; if (r) s += "/";
      }
      let cs = (this.castle & 1 ? "K" : "") + (this.castle & 2 ? "Q" : "") + (this.castle & 4 ? "k" : "") + (this.castle & 8 ? "q" : "");
      return s + " " + (this.side ? "b" : "w") + " " + (cs || "-") + " " + (this.ep >= 0 ? sqName(this.ep) : "-") + " " + this.half + " " + this.full;
    }
    // position key for repetition (en passant counted only when a capture there is possible)
    key() {
      let s = ""; for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } s += String.fromCharCode(65 + this.b[sq]); }
      let ep = -1;
      if (this.ep >= 0) {
        const pawn = P | (this.side ? BL : 0), from = this.ep + (this.side ? 16 : -16);
        for (const d of [-1, 1]) { const s2 = from + d; if (!(s2 & 0x88) && this.b[s2] === pawn) ep = this.ep; }
      }
      return s + this.side + this.castle + "," + ep;
    }
    attacked(sq, by) {
      const b = this.b, col = by ? BL : 0;
      let s;
      if (by === 0) { s = sq - 15; if (!(s & 0x88) && b[s] === P) return true; s = sq - 17; if (!(s & 0x88) && b[s] === P) return true; }
      else { s = sq + 15; if (!(s & 0x88) && b[s] === (P | BL)) return true; s = sq + 17; if (!(s & 0x88) && b[s] === (P | BL)) return true; }
      for (let i = 0; i < 8; i++) { s = sq + N_OFF[i]; if (!(s & 0x88) && b[s] === (N | col)) return true; }
      for (let i = 0; i < 8; i++) { s = sq + K_OFF[i]; if (!(s & 0x88) && b[s] === (K | col)) return true; }
      for (let i = 0; i < 4; i++) {
        const o = B_OFF[i]; s = sq + o;
        while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === (B | col) || p === (Q | col)) return true; break; } s += o; }
      }
      for (let i = 0; i < 4; i++) {
        const o = R_OFF[i]; s = sq + o;
        while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === (R | col) || p === (Q | col)) return true; break; } s += o; }
      }
      return false;
    }
    inCheck(side) { side = side == null ? this.side : side; return this.attacked(this.king[side], side ^ 1); }
    gen(capsOnly) {
      const out = [], b = this.b, us = this.side, col = us ? BL : 0, them = us ? 0 : BL;
      const addP = (f, t, pc, cap) => {
        if ((t >> 4) === (us ? 0 : 7)) for (const pr of [Q, R, B, N]) out.push({ f, t, pc, cap, pr: pr | col, fl: 0 });
        else out.push({ f, t, pc, cap, pr: 0, fl: 0 });
      };
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = b[sq];
        if (!p || (p & BL) !== col) continue;
        const t = p & 7;
        if (t === P) {
          const dir = us ? -16 : 16;
          let to = sq + dir;
          if (!(to & 0x88) && !b[to]) {
            if (!capsOnly || (to >> 4) === (us ? 0 : 7)) addP(sq, to, p, 0);
            if (!capsOnly && (sq >> 4) === (us ? 6 : 1) && !b[to + dir]) out.push({ f: sq, t: to + dir, pc: p, cap: 0, pr: 0, fl: 3 });
          }
          for (const d of [dir - 1, dir + 1]) {
            to = sq + d; if (to & 0x88) continue;
            const q = b[to];
            if (q && (q & BL) !== col) addP(sq, to, p, q);
            else if (to === this.ep) out.push({ f: sq, t: to, pc: p, cap: P | them, pr: 0, fl: 1 });
          }
        } else if (t === N || t === K) {
          const offs = t === N ? N_OFF : K_OFF;
          for (let i = 0; i < 8; i++) {
            const to = sq + offs[i]; if (to & 0x88) continue;
            const q = b[to];
            if (!q) { if (!capsOnly) out.push({ f: sq, t: to, pc: p, cap: 0, pr: 0, fl: 0 }); }
            else if ((q & BL) !== col) out.push({ f: sq, t: to, pc: p, cap: q, pr: 0, fl: 0 });
          }
        } else {
          const offs = t === B ? B_OFF : t === R ? R_OFF : K_OFF;
          for (let i = 0; i < offs.length; i++) {
            const o = offs[i]; let to = sq + o;
            while (!(to & 0x88)) {
              const q = b[to];
              if (!q) { if (!capsOnly) out.push({ f: sq, t: to, pc: p, cap: 0, pr: 0, fl: 0 }); }
              else { if ((q & BL) !== col) out.push({ f: sq, t: to, pc: p, cap: q, pr: 0, fl: 0 }); break; }
              to += o;
            }
          }
        }
      }
      if (!capsOnly) {
        const e = us ? 116 : 4, kp = K | col, rp = R | col, opp = us ^ 1;
        if (b[e] === kp) {
          if ((this.castle & (us ? 4 : 1)) && b[e + 3] === rp && !b[e + 1] && !b[e + 2] &&
              !this.attacked(e, opp) && !this.attacked(e + 1, opp)) out.push({ f: e, t: e + 2, pc: kp, cap: 0, pr: 0, fl: 2 });
          if ((this.castle & (us ? 8 : 2)) && b[e - 4] === rp && !b[e - 1] && !b[e - 2] && !b[e - 3] &&
              !this.attacked(e, opp) && !this.attacked(e - 1, opp)) out.push({ f: e, t: e - 2, pc: kp, cap: 0, pr: 0, fl: 2 });
        }
      }
      return out;
    }
    make(m) {
      const b = this.b;
      this.stack.push({ castle: this.castle, ep: this.ep, half: this.half });
      b[m.t] = m.pr || m.pc; b[m.f] = 0;
      if (m.fl === 1) b[m.t + (this.side ? 16 : -16)] = 0;
      else if (m.fl === 2) {
        if (m.t > m.f) { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = 0; } else { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = 0; }
      }
      if ((m.pc & 7) === K) this.king[this.side] = m.t;
      this.castle &= CR[m.f] & CR[m.t];
      this.ep = m.fl === 3 ? (m.f + m.t) >> 1 : -1;
      this.half = m.cap || (m.pc & 7) === P ? 0 : this.half + 1;
      if (this.side) this.full++;
      this.side ^= 1;
    }
    unmake(m) {
      const b = this.b, u = this.stack.pop();
      this.side ^= 1; if (this.side) this.full--;
      b[m.f] = m.pc;
      if (m.fl === 1) { b[m.t] = 0; b[m.t + (this.side ? 16 : -16)] = m.cap; }
      else b[m.t] = m.cap;
      if (m.fl === 2) {
        if (m.t > m.f) { b[m.t + 1] = b[m.t - 1]; b[m.t - 1] = 0; } else { b[m.t - 2] = b[m.t + 1]; b[m.t + 1] = 0; }
      }
      if ((m.pc & 7) === K) this.king[this.side] = m.f;
      this.castle = u.castle; this.ep = u.ep; this.half = u.half;
    }
    legal() {
      const out = [], us = this.side;
      for (const m of this.gen()) { this.make(m); if (!this.attacked(this.king[us], us ^ 1)) out.push(m); this.unmake(m); }
      return out;
    }
    perft(d) {
      if (d === 0) return 1;
      let n = 0; const us = this.side;
      for (const m of this.gen()) { this.make(m); if (!this.attacked(this.king[us], us ^ 1)) n += this.perft(d - 1); this.unmake(m); }
      return n;
    }
    insufficient() {
      const minors = [];
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const t = this.b[sq] & 7;
        if (!t || t === K) continue;
        if (t === P || t === R || t === Q) return false;
        minors.push({ t, c: ((sq >> 4) + (sq & 7)) & 1 });
      }
      if (minors.length <= 1) return true;
      return minors.every((m) => m.t === B && m.c === minors[0].c);
    }
    eval() {
      let s = 0, mat = 0;
      const b = this.b;
      for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } const t = b[sq] & 7; if (t && t !== K && t !== P) mat += VAL[t]; }
      const endgame = mat <= 2600;
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = b[sq]; if (!p) continue;
        const t = p & 7, r = sq >> 4, f = sq & 7, tbl = PST[t === K && endgame ? 7 : t];
        if (p & BL) s -= VAL[t] + tbl[r * 8 + f]; else s += VAL[t] + tbl[(7 - r) * 8 + f];
      }
      return this.side ? -s : s;
    }
  }

  const uci = (m) => sqName(m.f) + sqName(m.t) + (m.pr ? " pnbrqk"[m.pr & 7] : "");

  // ---------- computer ----------
  const ABORT = {};
  function orderMoves(ms, first) {
    for (const m of ms) {
      m.o = (m.cap ? 10000 + 10 * VAL[m.cap & 7] - VAL[m.pc & 7] : 0) + (m.pr ? 9000 + VAL[m.pr & 7] : 0);
      if (first && m.f === first.f && m.t === first.t && m.pr === first.pr) m.o = 1e7;
    }
    ms.sort((a, b) => b.o - a.o);
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function think(game, level, keys) {
    const legal = game.legal().filter((m) => !m.pr || (m.pr & 7) === Q); // computer always makes a queen
    if (legal.length === 1) return legal[0];
    // a mate in one is always taken
    for (const m of legal) { game.make(m); const mate = game.legal().length === 0 && game.inCheck(); game.unmake(m); if (mate) return m; }
    if (level <= 1) {
      const caps = legal.filter((m) => m.cap);
      if (caps.length && Math.random() < 0.7) {
        const best = Math.max(...caps.map((m) => VAL[m.cap & 7]));
        return shuffle(caps.filter((m) => VAL[m.cap & 7] === best))[0];
      }
      return legal[Math.floor(Math.random() * legal.length)];
    }
    const pos = new Pos(game.fen()); // search on a copy so an abort can't damage the real game
    const hard = level >= 3;
    const t0 = Date.now(), deadline = t0 + (hard ? 800 : 1000);
    let nodes = 0;
    const seen = new Map(); keys.forEach((k) => seen.set(k, (seen.get(k) || 0) + 1));

    function qs(alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) throw ABORT;
      const stand = pos.eval();
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      if (ply > 24) return stand;
      const ms = pos.gen(true), us = pos.side; orderMoves(ms);
      for (const m of ms) {
        pos.make(m);
        if (pos.attacked(pos.king[us], us ^ 1)) { pos.unmake(m); continue; }
        const sc = -qs(-beta, -alpha, ply + 1);
        pos.unmake(m);
        if (sc >= beta) return sc;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function search(depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) throw ABORT;
      if (depth <= 0) return hard ? qs(alpha, beta, ply) : pos.eval();
      if (pos.half >= 100) return 0;
      const ms = pos.gen(), us = pos.side; orderMoves(ms);
      let legalN = 0, best = -INF;
      for (const m of ms) {
        pos.make(m);
        if (pos.attacked(pos.king[us], us ^ 1)) { pos.unmake(m); continue; }
        legalN++;
        const sc = -search(depth - 1, -beta, -alpha, ply + 1);
        pos.unmake(m);
        if (sc > best) best = sc;
        if (sc > alpha) alpha = sc;
        if (alpha >= beta) break;
      }
      if (!legalN) return pos.inCheck() ? -MATE + ply : 0;
      return best;
    }
    function root(depth, first) {
      const ms = shuffle(legal.slice()); orderMoves(ms, first);
      let alpha = -INF, bestM = ms[0];
      for (const m of ms) {
        const mm = { f: m.f, t: m.t, pc: m.pc, cap: m.cap, pr: m.pr, fl: m.fl };
        pos.make(mm);
        let sc;
        if ((seen.get(pos.key()) || 0) >= 2) sc = 0; // would be threefold repetition
        else sc = -search(depth - 1, -INF, -alpha, 1);
        pos.unmake(mm);
        if (sc > alpha) { alpha = sc; bestM = m; }
      }
      return bestM;
    }
    if (!hard) {
      try { return root(2); } catch (e) { if (e !== ABORT) throw e; return legal[0]; }
    }
    let best = null;
    for (let d = 1; d <= 6; d++) {
      try { best = root(d, best); } catch (e) { if (e !== ABORT) throw e; pos.load(game.fen()); break; }
      if (Date.now() - t0 > 250) break; // next depth would likely run past the cap
    }
    return best || legal[0];
  }

  // ---------- look ----------
  const GLYPH = { 1: "♟", 2: "♞", 3: "♝", 4: "♜", 5: "♛", 6: "♚" };
  const g = (p) => GLYPH[p & 7] + "︎";
  const CSS = `
.ch-wrap{display:flex;flex-direction:column;align-items:center;gap:8px;--S:min(92vw,70vh,560px)}
.ch-caps{width:var(--S);min-height:calc(var(--S)/16 + 6px);display:flex;align-items:center;flex-wrap:wrap;gap:0 1px;font-size:calc(var(--S)/16);line-height:1;color:var(--soft)}
.ch-caps .adv{font:600 14px var(--font);margin-left:6px;color:var(--soft)}
.ch-board{position:relative;width:var(--S);height:var(--S);display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:10px;overflow:hidden;border:3px solid var(--line);box-shadow:var(--shadow)}
.ch-sq{position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ch-sq.l{background:var(--light)}.ch-sq.d{background:var(--dark)}
.ch-sq.last::before,.ch-sq.sel::before{content:"";position:absolute;inset:0;background:var(--acc);opacity:.35;pointer-events:none}
.ch-sq.sel::before{opacity:.6}
.ch-sq.chk{background-image:radial-gradient(circle,var(--bad) 0%,var(--bad) 30%,transparent 75%)}
.ch-sq.chk .ch-pc{filter:drop-shadow(0 0 6px var(--bad))}
.ch-pc{position:relative;font-size:calc(var(--S)/8*.8);line-height:1;font-family:"Segoe UI Symbol","Apple Symbols","DejaVu Sans",system-ui,sans-serif;pointer-events:none;transform:translateY(-2%)}
.ch-pc.w{color:#fffdf7;text-shadow:-1.5px -1.5px 0 #2a2238,1.5px -1.5px 0 #2a2238,-1.5px 1.5px 0 #2a2238,1.5px 1.5px 0 #2a2238,0 2px 3px #0006}
.ch-pc.b{color:#231c2e;text-shadow:0 0 1px #fff8,0 2px 2px #0004}
html[data-theme=space] .ch-pc.w{color:#f2feff;text-shadow:-1.5px -1.5px 0 #061024,1.5px -1.5px 0 #061024,-1.5px 1.5px 0 #061024,1.5px 1.5px 0 #061024,0 0 8px #22e4ff}
html[data-theme=space] .ch-pc.b{color:#0a0716;text-shadow:-1px -1px 0 #ff7be3,1px -1px 0 #ff7be3,-1px 1px 0 #ff7be3,1px 1px 0 #ff7be3,0 0 8px #ff4fd8}
.ch-caps .ch-pc{font-size:inherit}
.ch-dot{position:absolute;width:30%;height:30%;border-radius:50%;background:var(--good);opacity:.85;pointer-events:none;z-index:1}
.ch-ring{position:absolute;inset:6%;border-radius:50%;border:calc(var(--S)/110) solid var(--good);opacity:.9;pointer-events:none;z-index:1}
.ch-co{position:absolute;font:600 calc(var(--S)/50 + 3px) system-ui,sans-serif;opacity:.7;pointer-events:none}
.ch-sq.l .ch-co{color:var(--dark)}.ch-sq.d .ch-co{color:var(--light)}
.ch-co.f{right:3px;bottom:1px}.ch-co.r{left:3px;top:1px}
html[data-theme=space] .ch-co{opacity:1}html[data-theme=space] .ch-sq.l .ch-co{color:#8fb3c9}
.ch-promo{position:absolute;inset:0;background:#0007;display:flex;align-items:center;justify-content:center;z-index:5}
.ch-promo .panel{margin:0;padding:14px}
.ch-promo .row{margin:8px 0 0}
.ch-promo button{font-size:calc(var(--S)/10);line-height:1;padding:6px 10px;background:var(--light)}
.ch-ctl{display:flex;gap:8px;justify-content:center}
`;

  const HELP = `<ul>
<li><b>Goal:</b> trap the other king so it can't escape. That's <b>checkmate</b> and you win!</li>
<li>White moves first. Click a piece, then click one of the green dots.</li>
<li>♚ <b>King</b> — one square any way.</li>
<li>♛ <b>Queen</b> — as far as she likes in any straight line or diagonal.</li>
<li>♜ <b>Rook</b> — as far as it likes up, down, left or right.</li>
<li>♝ <b>Bishop</b> — as far as it likes on a diagonal.</li>
<li>♞ <b>Knight</b> — an L-shape (2 one way, 1 to the side). It can jump over pieces.</li>
<li>♟ <b>Pawn</b> — one square forward (two on its very first move). It captures one square diagonally forward.</li>
<li>Pieces can't jump (except the knight). Land on an enemy piece to capture it.</li>
<li><b>Check</b> — the king is under attack (it glows red). You must get out of check right away.</li>
<li><b>Castling</b> — once per game, if the king and a rook haven't moved and nothing is between them, the king slides two squares toward the rook and the rook hops over. Not allowed while in check, or through a square that's attacked.</li>
<li><b>En passant</b> — if an enemy pawn jumps two squares and lands right beside your pawn, you may capture it as if it had moved one, but only on your very next move.</li>
<li><b>Promotion</b> — a pawn that reaches the far side becomes a queen, rook, bishop or knight (you pick).</li>
<li><b>Draws:</b> stalemate (no legal move but not in check), the same position three times, 50 moves each with no capture or pawn move, or not enough pieces left to checkmate.</li>
<li>↶ Undo takes back your last move (and the computer's answer).</li>
</ul>`;

  BG.add({
    id: "chess", name: "Chess", emoji: "♟️",
    short: "The classic battle of kings",
    blurb: "Every real chess rule — castling, en passant, promotion. Checkmate the other king to win.",
    modes: ["cpu", "local"], levels: true, help: HELP, online: true,
    start(root, { mode, level, net }) {
      if (!document.getElementById("chess-css")) document.head.append(BG.el("style", { id: "chess-css", text: CSS }));
      const pos = new Pos();
      const hist = [];            // moves played
      const keys = [pos.key()];   // position keys for repetition
      let endInfo = null, sel = -1, targets = [], over = false, token = 0, busy = false, dead = false, promo = null, lastThink = 0, maxThink = 0;
      // online (2026-12-25): seat 0 = White, seat 1 = Black; Black sees the board flipped
      const online = mode === "online" && !!net;
      const me = online ? (net.seat === 0 ? 0 : 1) : 0, flip = online && me === 1;
      let state = null, ended = false, sending = false;
      const human = () => online ? !!state && !state.over && !sending && pos.side === me && net.myTurn() : mode === "local" || pos.side === 0;
      const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

      const wrap = BG.el("div", { class: "ch-wrap" });
      const capTop = BG.el("div", { class: "ch-caps" }), capBot = BG.el("div", { class: "ch-caps" });
      const board = BG.el("div", { class: "ch-board" });
      const undoBtn = BG.el("button", { type: "button", text: "↶ Undo", onclick: undo });
      const cells = [];
      for (let i = 0; i < 64; i++) {
        const row = i >> 3, col = i & 7, sq = flip ? row * 16 + (7 - col) : (7 - row) * 16 + col;
        const cell = BG.el("div", { class: "ch-sq " + ((row + col) % 2 ? "d" : "l"), "data-sq": sqName(sq) });
        cell.addEventListener("click", () => clickSq(sq));
        cells[sq] = cell; board.append(cell);
      }
      wrap.append(capTop, board, capBot);
      if (!online) wrap.append(BG.el("div", { class: "ch-ctl" }, [undoBtn]));
      root.append(wrap);

      function render() {
        const last = hist[hist.length - 1];
        const chk = pos.inCheck() ? pos.king[pos.side] : -1;
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) { sq += 7; continue; }
          const cell = cells[sq], p = pos.b[sq];
          cell.classList.toggle("last", !!last && (last.f === sq || last.t === sq));
          cell.classList.toggle("sel", sq === sel);
          cell.classList.toggle("chk", sq === chk);
          cell.innerHTML = "";
          if ((sq >> 4) === (flip ? 7 : 0)) cell.append(BG.el("span", { class: "ch-co f", text: "abcdefgh"[sq & 7] }));
          if ((sq & 7) === (flip ? 7 : 0)) cell.append(BG.el("span", { class: "ch-co r", text: String((sq >> 4) + 1) }));
          if (p) cell.append(BG.el("span", { class: "ch-pc " + (p & BL ? "b" : "w"), text: g(p) }));
          if (targets.some((m) => m.t === sq)) cell.append(BG.el("span", { class: p || targets.some((m) => m.t === sq && m.fl === 1) ? "ch-ring" : "ch-dot" }));
        }
        // captured pieces: what each side has taken
        const took = [[], []];
        for (const m of hist) if (m.cap) took[m.pc & BL ? 1 : 0].push(m.cap);
        const score = (arr) => arr.reduce((s, p) => s + [0, 1, 3, 3, 5, 9, 0][p & 7], 0);
        const fill = (el, arr, diff) => {
          el.innerHTML = "";
          arr.sort((a, b) => VAL[b & 7] - VAL[a & 7]).forEach((p) => el.append(BG.el("span", { class: "ch-pc " + (p & BL ? "b" : "w"), text: g(p) })));
          if (diff > 0) el.append(BG.el("span", { class: "adv", text: "+" + diff }));
        };
        const dw = score(took[0]) - score(took[1]);
        if (flip) { fill(capTop, took[0], dw); fill(capBot, took[1], -dw); }
        else { fill(capTop, took[1], -dw); fill(capBot, took[0], dw); }
        undoBtn.disabled = hist.length === 0;
        if (!over) {
          const who = pos.side ? "Black" : "White";
          const dot = '<span class="ch-pc ' + (pos.side ? "b" : "w") + '" style="font-size:1.1em">' + g(K | (pos.side ? BL : 0)) + "</span> ";
          let txt = online ? (!state ? "Waiting for " + esc(net.name(0)) + "…"
              : dot + (pos.side === me ? "Your turn (" + who + ")" : esc(net.name(pos.side)) + " is thinking… (" + who + ")"))
            : mode === "cpu" ? (pos.side ? "🤖 Computer is thinking…" : dot + "Your move (White)") : dot + who + "'s turn";
          if (chk >= 0) txt += ' — <b style="color:var(--bad)">Check!</b>';
          BG.status(txt);
        }
      }

      function clickSq(sq) {
        if (dead || over || busy || promo || !human()) { if (!over && !promo) BG.sound("bad"); return; }
        const p = pos.b[sq], mine = p && ((p & BL) ? 1 : 0) === pos.side;
        if (sel >= 0) {
          const ms = targets.filter((m) => m.t === sq);
          if (ms.length > 1) return askPromo(ms);
          if (ms.length === 1) return doMove(ms[0]);
        }
        if (mine && sq !== sel) {
          sel = sq; targets = pos.legal().filter((m) => m.f === sq);
          BG.sound(targets.length ? "click" : "bad");
        } else {
          if (sel < 0 || sq !== sel) BG.sound("bad");
          sel = -1; targets = [];
        }
        render();
      }

      function askPromo(ms) {
        const col = pos.side ? BL : 0;
        promo = BG.el("div", { class: "ch-promo" }, [BG.el("div", { class: "panel" }, [
          BG.el("b", { text: "Turn your pawn into…" }),
          BG.el("div", { class: "row" }, [Q, R, B, N].map((t) => BG.el("button", { type: "button", "data-pr": " pnbrqk"[t], title: ["", "", "Knight", "Bishop", "Rook", "Queen"][t],
            onclick: (e) => { e.stopPropagation(); closePromo(); doMove(ms.find((m) => (m.pr & 7) === t)); } }, [BG.el("span", { class: "ch-pc " + (col ? "b" : "w"), text: g(t | col) })]))),
        ])]);
        promo.addEventListener("click", () => { closePromo(); sel = -1; targets = []; render(); });
        board.append(promo);
      }
      function closePromo() { if (promo) { promo.remove(); promo = null; } }

      function doMove(m) {
        pos.make(m); hist.push(m); keys.push(pos.key());
        sel = -1; targets = [];
        BG.sound(m.cap ? "hit" : "move");
        render(); checkEnd();
        if (!over && mode === "cpu" && pos.side === 1) cpuTurn();
        if (online) sendMove();
      }

      // ---------- online ----------
      const snapshot = () => ({ fen: pos.fen(), hist: keys.slice(), moves: hist.map(uci), last: hist.length ? uci(hist[hist.length - 1]) : null,
        over, result: over ? endInfo : null });
      async function sendMove() {
        const s = snapshot(); state = s; sending = true;
        const ok = await net.send(s, me ^ 1);
        sending = false;
        if (dead) return;
        if (ok) { if (s.over) finishOnline(s); render(); }
        else if (net.state && net.state !== s) loadState(net.state, false);   // theirs arrived first
      }
      function loadState(s, fromThem) {
        state = s; closePromo(); sel = -1; targets = [];
        pos.load(START); hist.length = 0; keys.length = 0; keys.push(pos.key());
        for (const u of s.moves || []) {
          const m = pos.legal().find((x) => uci(x) === u);
          if (!m) { console.error("chess: bad move in state", u); break; }
          pos.make(m); hist.push(m); keys.push(pos.key());
        }
        if (s.fen && pos.fen() !== s.fen) console.error("chess: fen mismatch", pos.fen(), s.fen);
        over = !!s.over; endInfo = s.result || null;
        if (fromThem && hist.length) BG.sound(hist[hist.length - 1].cap ? "hit" : "move");
        render();
        if (s.over) finishOnline(s);
      }
      function finishOnline(s) {
        if (ended || !s.result) return;
        ended = true;
        const r = s.result, mine = r.winner === me;
        const res = r.winner < 0 ? "draw" : mine ? "win" : "lose";
        const x = r.winner < 0 ? r.x : (r.winner ? "Black" : "White") + " wins — " + (mine ? "you beat " + esc(net.name(me ^ 1)) + "!" : esc(net.name(r.winner)) + " got you this time.");
        BG.status(r.t + " " + x);
        BG.over(r.t, x, res);
      }

      function checkEnd() {
        const legal = pos.legal();
        let t = null, x = "", res = "draw", winner = -1;
        if (!legal.length) {
          if (pos.inCheck()) {
            winner = pos.side ^ 1;
            t = "Checkmate!"; x = (winner ? "Black" : "White") + " wins";
            if (mode === "cpu") { res = winner === 0 ? "win" : "lose"; x = winner === 0 ? "White wins — you beat the computer!" : "Black wins — the computer got you this time."; }
            else res = "win";
          } else { t = "Stalemate!"; x = "No legal move, but not in check — it's a draw."; }
        } else if (pos.half >= 100) { t = "Draw"; x = "50 moves each with no capture and no pawn move."; }
        else if (keys.filter((k) => k === keys[keys.length - 1]).length >= 3) { t = "Draw"; x = "The same position came up three times."; }
        else if (pos.insufficient()) { t = "Draw"; x = "Not enough pieces left for anyone to checkmate."; }
        if (t) {
          over = true; endInfo = { t, x, winner };
          if (online) return;   // finishOnline() runs once the move is kept by the server
          BG.status(t + " " + x);
          BG.over(t, x, res);
        }
      }

      async function cpuTurn() {
        const my = ++token; busy = true; render();
        await BG.sleep(250);
        if (dead || my !== token) return;
        const t0 = performance.now();
        const m = think(pos, level, keys);
        lastThink = performance.now() - t0; maxThink = Math.max(maxThink, lastThink);
        if (dead || my !== token) return;
        busy = false;
        doMove(m);
      }

      function undo() {
        if (!hist.length || dead || online) return;
        token++; busy = false; closePromo();
        const back = () => { pos.unmake(hist.pop()); keys.pop(); };
        back();
        if (mode === "cpu" && pos.side === 1 && hist.length) back();
        over = false; sel = -1; targets = [];
        BG.sound("click"); render();
        if (mode === "cpu" && pos.side === 1) cpuTurn(); // computer had moved first (shouldn't happen, but keep it going)
      }

      render();
      if (online) {
        net.on((s) => {
          if (dead || !s) return;
          if (state && JSON.stringify(s.moves) === JSON.stringify(state.moves)) { state = s; if (s.over) finishOnline(s); return; }   // our own move echoed back
          loadState(s, true);
        });
        if (net.state) loadState(net.state, false);
        else if (net.host) { state = snapshot(); render(); net.send(state, 0).then((ok) => { if (!ok && !dead && net.state) loadState(net.state, false); }); }
      }

      return {
        destroy() { dead = true; token++; closePromo(); },
        onTheme() {},
        fen: () => pos.fen(),
        moves: () => pos.legal().map(uci),
        play(u) {
          if (dead || over || busy || !human()) return false;
          const m = pos.legal().find((x) => uci(x) === u) || pos.legal().find((x) => uci(x) === u + "q");
          if (!m) { BG.sound("bad"); return false; }
          closePromo(); doMove(m); return true;
        },
        undo,
        get flipped() { return flip; },
        get state() { return state; },
        get busy() { return busy; },
        get over() { return over; },
        get lastThink() { return lastThink; },
        get maxThink() { return maxThink; },
        _perft: (depth, fen) => new Pos(fen || START).perft(depth),
        _think: (fen, lvl) => { const p = new Pos(fen); const t0 = performance.now(); const m = think(p, lvl || 3, [p.key()]); return { move: uci(m), ms: performance.now() - t0 }; },
      };
    },
  });
})();
