# Lantern Keep

An original strategy tower defense game by Hardy Wu, live at **/play/keep/**.

You build towers beside the road, place and move a hero, and counter each wave with the right damage type. Between maps you spend stars on research.

- **Cozy look:** a meadow village defended against mischievous critters.
- **Space look:** a star station defended against alien drones.

The game starts in the look picked on hardywu.com, and the 🚀/☕ button switches it.

Plain HTML + canvas, no build step, relative paths. Changes are live as soon as the files change, so test in a copy first, then swap.

## Files
- `index.html`: page, styles for both looks, shared mute button, feedback pop-ups, `/track.js`.
- `js/data.js`: all the numbers. **Change the balance here.** It holds:
  - towers and upgrade paths, enemies, heroes and skill trees
  - the 8 maps (tile grids with terrain) and the wave maker
  - research, blessings, difficulty, challenges and achievements
- `js/art.js`: draws towers, enemies, soldiers and map ground (terrain tiles) in code for both looks, cached.
- `js/game.js`: the game itself. It covers:
  - placing, terrain and line of sight
  - damage types and synergies
  - hero, soldiers, enemy specials, road choice, night
  - drawing and the in-game HUD
  - the `window.__lk` test hooks
- `js/meta.js`: everything between maps:
  - saving (`lk.save.v2`; older `v1` saves are carried over)
  - the map screen and before-map setup
  - research, hero skills, achievements, endless leaderboard, guide
  - the look switch and title cover
- `art/`:
  - `cover_<look>.jpg`: painted Gemini covers
  - `hero_<knight|mage|ranger>_<look>.png`: Gemini hero portraits, also used as the hero on the map

## How it plays

### Maps
There are 8 maps, each opened by beating the one before:

| # | Cozy / Space | What's special |
|---|---|---|
| 1 | Meadow Lane / Station Ring | One road |
| 2 | Twin Brook / Moon Crossing | Two gates |
| 3 | Frost Fork / Ice Moon Fork | A fork in the road; enemies pick the weaker side |
| 4 | Canyon Gate / Nebula Gate | Mini boss and boss |
| 5 | Moonlit Hollow / Dark Side Hollow | **Night**: towers −15% range unless a Beacon lights them; hidden enemies |
| 6 | Snowdrift Pass / Cryo Pass | **Snow**, pads only, frost towers reach further |
| 7 | River Run / Plasma River | **Boats** on the river; lots of water spots |
| 8 | Castle Siege / Citadel Siege | Pads on the walls; rams |

### Terrain
- High ground: +20% range.
- Water: only Frost, Launcher and Beacon towers can stand there.
- Forest: blocks low shots. Mortars and shots at flyers go over it.
- Rock: nothing can be built there.
- Pads only: some maps only allow building on pads.

### Damage types
There are four: 🗡️ physical, ✨ magic, 🔥 fire and ❄️ frost. Each enemy takes ×1.5 from what it's weak to and ×½ from what it resists. The wave preview shows this.

### Synergies
- **Shatter:** magic on a slowed or frozen enemy does +40%.
- **Melt:** fire takes 3 armour off for 4 s.
- **Steam:** frost on a burning enemy causes a burst.
- **Overwatch:** a sniper in a drum's beat lands 15% crits.
- **Rally:** a hero skill.

### Towers
There are 10 towers, each with 3 upgrade paths of 3 levels. New in round 2:
- Hedgehog Hall / Droid Bay: soldiers that block the road.
- Moon Beacon / Tesla Beacon: a magic pulse that reveals hidden enemies and lights the night.

Unlocks: map 1 gives the Drum and Owl, map 2 the Lantern, map 3 the Barracks, map 4 the Beacon.

### Enemies
There are 13 kinds, new ones in **bold**:
- walker, runner, armoured, shielded, healer, splitter, flyer, boss
- **digger:** goes underground
- **hidden fox / phantom:** needs a Beacon or the Sage's Seer skill to be seen
- **carrier:** a flyer that drops walkers when downed
- **siege ram:** smashes towers it passes

### Heroes
There are 3 heroes, picked before each map. Tap the hero, then tap the map to move them. Heroes block enemies, level up to 5 during a map, and come back 12 s after falling.
- Captain Pip / Nova: Guard, Rally, Whirlwind.
- Sage Willow / Oracle Lumen: Frost Nova, Arcane, Seer.
- Ranger Bramble / Scout Vex: Volley, Snare traps, Bounty.

Each hero gets skill points: 1 to start, plus 1 for every map won with them.

### Between maps
- **Research:** spend stars in 4 branches (Archery, Alchemy, Arcana, Logistics), 3 levels each. Stars come from map stars and challenge badges, and research can be refunded.
- **Blessings:** pick 2 before a map, or 3 with Logistics III.
- **Difficulty:** Easy, Normal or Hard.
- **Challenges:** No Upgrades, Iron Keep (one life) or Six Towers. Each badge is worth +1 star.
- **Endless mode:** opens on any map you've won. Scores go on a leaderboard in this browser.
- **Achievements:** 18, with a pop-up when you earn one.

### Money
- Interest of 3% on unspent gold every wave (up to 30).
- A bonus for calling a wave early.
- Farms.

### Keys
1–0 towers · H hero · Q W E powers · Space next wave · F speed · P pause · T aim · Delete sell · Esc cancel.

## Testing
The automated tests use Playwright on a copy served with `python3 -m http.server`. See TASKS.md for what was checked.
