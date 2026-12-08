# Funny Monsters Online

Status: **building**.

Hardy's Unity card game (moved from `Card game/FunnyMonstersOnline`). Open the folder in Unity; `Library/`, `Builds/`, `Logs/` are ignored and regenerate.

Not online yet. Old build zips remain in `Hardy/Card game/`.

## Web edition (2026-12-08)

`web/` is a browser version of the same game (same Giggle Town, people, moves, badges and jokes), built so it works on phones as well as computers. No Unity needed.

- Open it: from this folder run `python3 -m http.server 8814` and visit http://127.0.0.1:8814/web/
- Files: `web/index.html` (layout), `web/game.js` (the whole game), `web/art/` (small copies of the portraits in `Assets/Resources`).
- Controls: arrows/WASD or the on-screen pad (hold to keep walking, or tap a square on the map), A / Space to talk, Tab team, F Folkdex; numbers 1-9 pick battle buttons.
- Saves in the player's browser (Continue on the title screen).
- It is **not on the website yet**: putting it at e.g. /play/funny-folk/ needs a route added in `company/corporate/server.py` by whoever looks after the server. It already loads `/track.js` (💬 feedback) like the other games.
- Online multiplayer is not in the web edition; the title screen says so honestly.

Sign-in: games never contain sign-in code; the site's sign-in bar is borrowed with one script line, and corporate handles who is signed in.
