# Siren Run

**Local only — not on hardywu.com.** (Barbara, 2026-12-02: "don't post on the website, only localhost".) It is not in server.py, the site, the portfolio or www/.

An original cartoon getaway-driving game (inspired by the kind of play in police-chase games, but our own name, town, cars, characters and look):
pick up a raccoon bandit at the 🟡 yellow light, the police come after you (★ heat goes up over time and with crashes), lose them — break their line of sight, take alleys, jump ramps — and drive into the 🟢 hideout when no police car is watching to get paid. If police box you in while you're stopped (or your car breaks down) you're busted and that bandit's loot is gone. Spend cash in the 🔧 Garage on cars (Bubble, Zippy, Bulldog truck that shoves police, Thunder, Comet) and upgrades (engine, tyres, armour, nitro). Saved in the browser (localStorage `sirenrun.save`).

## How to play it on this Mac
Double-click `index.html` (it opens in the browser straight from the file — no server needed). Or from this folder: `python3 -m http.server 8765` and open http://localhost:8765/.

Keys: ↑/W drive · ↓/S brake & reverse · ←→ steer · Space drift · Shift nitro · B look back · R reset · G garage · M mute. Phones/tablets get on-screen buttons.

Looks: Cozy (sunny pastel clay town) and Space (neon night town), picked from the same `hw_theme` setting as hardywu.com; the 🚀/☕ button switches live.

## Files
- `index.html` — page, HUD, menus, touch buttons, styles for both looks
- `game.js` — everything else (Three.js town built in code, driving physics, police and traffic AI, sounds made in code, minimap, garage)
- `three.min.js` — local copy (r158) so it works offline
- Test hook for automatic tests: `window.__sr`
