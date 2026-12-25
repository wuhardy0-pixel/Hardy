# Board Games

Five classic-style board games in one page, live at **/play/board/** (Barbara, 2026-12-24: "add connect four as a game. So board games so like connect four tic tac toe chess battleship monoply").

| Game | File | Notes |
|---|---|---|
| Four in a Row | `js/fourrow.js` | drop discs, four in a line wins |
| Tic-Tac-Toe | `js/tictactoe.js` | |
| Chess | `js/chess.js` | full rules + computer opponent |
| Sea Battle | `js/seabattle.js` | hide ships, take turns firing |
| Town Tycoon | `js/tycoon.js` | our own property-trading board game |

Names, boards and art are our own — no trademarked game names (Connect Four, Battleship and Monopoly are brand names), no copied boards.

Each game: **play the computer** (Easy / Medium / Hard) or **2 players on one screen**. Nothing online, nothing saved to the server. Plain HTML/JS, no build step, relative paths. `#chess` etc. in the address opens a game directly.

## Files
- `index.html` — page, shared mute button and site-look scripts, `/track.js` (feedback 💬).
- `style.css` — both looks (Cozy / Space) as CSS variables. **Games draw with DOM/SVG using these variables** (`--p1 --p2 --board --hole --cell --light --dark --sea --sea2 --hit --miss --acc --acc2 --ink --soft --panel --line --good --bad --font`), so switching look needs no redraw.
- `js/shell.js` — menu, mode picker, status line, end banner, rules box, sounds.

## Game contract
A game file is one IIFE that calls:
```js
BG.add({
  id: "chess", name: "Chess", emoji: "♟️",
  short: "one line for the menu card", blurb: "two lines for the setup screen",
  modes: ["cpu", "local"],          // optional; default both
  modeLabels: { local: "👥 2–4 players, one screen" }, // optional
  levels: true,                      // false hides Easy/Medium/Hard
  help: "<ul><li>rules as HTML</li></ul>",
  start(root, { mode, level }) {     // root = empty #stage div; level 1..3
    // build the board inside root
    return { destroy() {}, onTheme(t) {} , /* + test hooks */ };
  },
});
```
Shell helpers: `BG.status(html)` (line above the board), `BG.over(title, text, "win"|"lose"|"draw")` (end banner with Play again / Other games), `BG.sound("click"|"move"|"drop"|"hit"|"miss"|"coin"|"bad"|"win"|"lose"|"draw")`, `BG.sleep(ms)`, `BG.el(tag, attrs, children)`, `BG.theme()`.
`destroy()` must stop every timer and pending computer move. The computer must never freeze the page (keep each think under ~1 s; yield with `await BG.sleep(…)`).

## Test hooks
`window.__bg` — `open(id)`, `start(mode, level)`, `menu()`, `inst` (the running game's returned object; each game adds its own helpers there).

## Online (2026-12-25, Barbara: "add online play to board games")
A game with `online: true` (and `onlineMax: 4` for more than 2 players) gets a third choice, **🌐 Online with friends**. The shell does the room: make a room (4-letter code) or join one, the lobby, Start (host only), the 🌐 bar with who's here and whose turn it is (underlined), "Play again" (the host starts a new round; the shell restarts every player's game), leaving. Server: `/api/board/*` in `corporate/server.py` (rooms in memory; names are hardywu.com usernames).

The game gets `start(root, { mode: "online", net })`:
- `net.seat` (0-based), `net.players[i].name`, `net.name(i)`, `net.host` (true for seat 0, who makes the first state), `net.state` (latest state or `null`), `net.next`, `net.myTurn()`.
- **State** = one plain JSON object describing the whole game, including `over` (bool). Every move sends the full new state.
- **First state:** if `net.host && !net.state`, the game builds it (shuffle, place, roll…) and calls `net.send(state, firstSeat)`. Everyone else shows "Waiting for …" until it arrives.
- **A move:** `await net.send(newState, nextSeat)` → `true` if kept. `false` means someone moved first; their state has already arrived through `net.on`. If two players may act at the same time (e.g. both hiding ships), use `net.update(s => ({ state: changed(s), next }))`, which retries on the newest state.
- **Other players' moves:** `net.on(state => …)` is called with every newer state (not with your own successful sends — draw those yourself straight away).
- Only take input when it's this seat's turn. No Undo, no computer seats, no levels online.
- **End:** each browser calls `BG.over(...)` itself when it sees `state.over` — `"win"` for the winner's seat, `"lose"` for the others, `"draw"`.
- Hidden things (Sea Battle ships) are in the state both browsers get; just don't draw what this player mustn't see.
- Test hooks: `__bg.online()` makes a room, `__bg.online(code)` joins, `__bg.go()` starts (host), `__bg.net`.
