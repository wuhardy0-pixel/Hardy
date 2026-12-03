# Siren Run

**Local only — not on hardywu.com.** (Barbara, 2026-12-02: "don't post on the website, only localhost".) It is not in server.py, the site, the portfolio or www/.

An original cartoon getaway-driving game (inspired by the kind of play in police-chase games, but our own name, town, cars, characters and look):
pick up a raccoon bandit at the 🟡 yellow light, the police come after you (★ heat goes up over time and with crashes), lose them — break their line of sight, take alleys, jump ramps — and drive into the 🟢 hideout when no police car is watching to get paid. If police box you in while you're stopped (or your car breaks down) you're busted and that bandit's loot is gone. Spend cash in the 🔧 Garage on 8 cars (Bubble, Scoop the ice-cream van, Zippy, Dash the delivery van, Bulldog truck that shoves police, Thunder, Brute the monster truck that squashes small cars, Comet), upgrades (engine, tyres, armour, nitro) and free paint colours. Saved in the browser (localStorage `sirenrun.save`).

## The chase (2026-12-02)
- **More police as the stars go up:** 1★ patrol cars · 2★ fast interceptors · 3★ ramming SUVs and 🚧 roadblocks (two parked police cars + a barrier across a crossing ahead; squeeze past the cones or smash through — the parked cars wake up when you're close) · 4★ spike strips laid ahead (💥 flat tyres: slower and wobbly until a 🔧 wrench or the garage) and a big armoured van · 5★ a 🚁 helicopter whose searchlight finds you unless you're under cover.
- **Hiding:** the highway tunnel (north edge), the covered parking garage (middle of town) and the park trees hide you from the helicopter; inside the tunnel/garage police outside can't see you. Stay out of sight 6 s and you "lose them" (−1★, police go back to searching). The 🎨 paint shop gives your car a new colour and wipes the chase (costs $60 per star, only when nobody can see you).
- **Jobs:** normal · 👯 two bandits on one trip (×1.6) · 🔥 hot loot (beat the timer for ×1.6) · 💎 rare big heist (stop at the armoured truck to crack it: ×3 and instant 3★).
- **Tricks pay:** 🌀 drifts, 🛫 big air, 💨 near misses, 🦶 squashes. While you carry a bandit the money goes into the loot bag (lost if busted).
- **Road pickups:** 💰 cash bags, ⚡ nitro cans, 🔧 wrenches (repair + fix flat tyres).
- **Town:** 36 town cars (sedans, taxis, buses, delivery vans, ice-cream vans…) that stop at traffic lights on the inner crossings, honk when you block them and jump aside when you come at them fast. Dents and smoke show damage. H = horn.

## How to play it on this Mac
Double-click `index.html` (it opens in the browser straight from the file — no server needed). Or from this folder: `python3 -m http.server 8765` and open http://localhost:8765/.

Keys: ↑/W drive · ↓/S brake & reverse · ←→ steer · Space drift · Shift nitro · B look back · R reset · G garage · H horn · M mute. Phones/tablets get on-screen buttons.

Looks: Cozy (sunny pastel clay town) and Space (neon night town), picked from the same `hw_theme` setting as hardywu.com; the 🚀/☕ button switches live.

## Files
- `index.html` — page, HUD, menus, touch buttons, styles for both looks
- `game.js` — everything else (Three.js town built in code, driving physics, police and traffic AI, sounds made in code, minimap, garage)
- `three.min.js` — local copy (r158) so it works offline
- Test hook for automatic tests: `window.__sr` (also `newJob(type)`, `spawnCop(type)`, `placeRoadblock()`, `placeSpikes()`, `heli`, `pickups`, `traffic`, `lights`…)
