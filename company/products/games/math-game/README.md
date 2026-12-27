# Math Game

Status: **building** (not on the website: taken down 2026-12-27).

An Arduino game with an LCD screen (`Math_Game/Math_Game.ino`).

Hardware project. Needs the LiquidCrystal and Keypad libraries. Keys: numbers type, # checks, * deletes, A skips, B changes the kind of sum (times / plus / minus / mix), C starts a 60-second race, D shows stats.

## Browser edition (2026-12-08)

`web/index.html` is the same game in a browser: the same 16×2 dot screen, the same keypad layout on screen (tap it or use the keyboard), the same happy tune and fart noise, plus trophies. To try it: run `python3 -m http.server 8816` inside `math-game/web/` and open http://127.0.0.1:8816/. It is **on the website** since 2026-12-27 at /play/math/ (Games page card, covers `site/images/item_math-game_{cozy,space}.jpg`). Files are served straight from `web/`, so edits are live at once.

Sign-in: games never contain sign-in code; the site's sign-in bar is borrowed with one script line, and corporate handles who is signed in.
