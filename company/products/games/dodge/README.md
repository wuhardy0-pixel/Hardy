# Dodge Game

Status: **building**.

An Arduino game (`Dodge_Game.ino`), played on a small board, not in the browser.

Hardware project. Wiring: LCD on pins 7-12, joystick on A0/A1 with its button on pin 2, buzzer on pin 6. Needs the LiquidCrystal library (built in to the Arduino IDE).

## Browser edition (2026-12-08)

`web/index.html` is the same game in a browser: the same 16×2 dot screen, rules and tunes, with arrow keys/WASD, an on-screen pad for phones, or swipes on the screen. To try it: run `python3 -m http.server 8815` inside `dodge/web/` and open http://127.0.0.1:8815/. It is **not on the website yet**: putting it at a /play/ address needs a route in `company/corporate/server.py`, added by whoever looks after the server.

Sign-in: games never contain sign-in code; the site's sign-in bar is borrowed with one script line, and corporate handles who is signed in.
