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
