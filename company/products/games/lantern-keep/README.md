# Lantern Keep

An original strategy tower defense game by Hardy Wu. Build towers beside the road and upgrade each one down one of three paths. Stop every wave before it reaches your keep.

- **Cozy look:** a meadow village defended against mischievous critters.
- **Space look:** a star station defended against alien drones.

The rules are the same in both looks. The game starts in the look the visitor picked on hardywu.com, and the 🚀/☕ button switches it.

Plain HTML + canvas, no build step. Open `index.html` through any web server (paths are relative). The plan is to serve it at `/play/keep/`.

## Files
- `index.html` — page, styles for both looks, the shared mute button, feedback pop-ups and `/track.js`.
- `js/data.js` — towers, upgrade paths, enemies, maps and the wave maker. **Change the balance here.**
- `js/game.js` — the game itself, drawing, screens and sounds (made in code). It also holds the `window.__lk` hooks used by the automated tests.
- `js/art.js`: draws every picture in code, in Cozy and Space versions, and caches it: towers, enemies, map ground with flowers, reeds, pines, leaves, panels, craters, crystals and nebula, plus icons and map thumbnails. Gemini art was planned, but Gemini's picture quota ran out on 2026-12-03, so the art is drawn instead.
- `art/cover_cozy.jpg`, `art/cover_space.jpg`: covers for the Games page (1280×720), exported from the title-screen scene.

## How it plays
- **4 maps:**
  - Meadow Lane / Station Ring: one road, 10 waves.
  - Twin Brook / Moon Crossing: two entrances that join, 12 waves.
  - Frost Fork / Ice Moon Fork: the road splits and rejoins, 14 waves, with a mid boss.
  - Canyon Gate / Nebula Gate: two gates, 15 waves, with a mid boss and a final boss.
  - Each map opens when the one before it is beaten.
  - Stars: 3 for 18 or more lives left, 2 for 10 or more, 1 for a win.
  - Stars and unlocks are saved in the browser (`lk.save.v1`).
- **8 towers.** Each has 3 upgrade paths with 3 levels; choosing a path locks the other two.
  - Acorn Slinger / Laser Turret: fast single shots that hit flyers.
  - Pumpkin Mortar / Plasma Mortar: slow splash, ground only.
  - Frost Flower / Cryo Dish: slows groups.
  - Honey Launcher / Missile Pod: anti-air missiles.
  - Banner Drum / Signal Booster: boosts towers near it.
  - Berry Farm / Crystal Drill: earns gold every wave.
  - Owl Sniper / Rail Cannon: very long range, big hits.
  - Firefly Lantern / Tesla Coil: chain lightning that breaks shields.
  - Unlocks: maps 1–2 hand out the Drum and Owl, and map 2 hands out the Lantern.
- **Aim mode** for each tower: First, Last, Strongest or Closest. Selling pays back 70%.
- **Enemies:**
  - walker, fast runner
  - armoured (big hits punch through)
  - shielded (shield bar first; lightning and sharp shots crack it)
  - healer
  - splitter (splits into 2 drops)
  - flyer (flies straight across, so only towers that hit the air can stop it)
  - boss (armoured, calls helpers, costs 10 lives)
- **Wave preview** shows what's coming, with warnings.
- **Calling the next wave early** pays bonus gold. You can play at 1×, 2× or 3× speed, and pause.
- **3 powers with cooldowns:**
  - Acorn Storm / Star Strike: tap the map.
  - Frost Bell / Stasis Pulse: slows everything.
  - Harvest Moon / Gold Rush: +70 gold.
- **Keys:** 1–8 towers · Q W E powers · Space next wave · F speed · P pause · T aim · Delete sell · Esc cancel · Shift-click to build several.

## Testing
The automated tests use Playwright, serving this folder with `python3 -m http.server`:
- Scripted build plans play whole maps through `__lk.sim(seconds, autoNext)`.
- Further checks: the look switch, phone size, saving, upgrades and selling.

See TASKS.md for the results.
