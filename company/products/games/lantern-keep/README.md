# Lantern Keep

An original strategy tower defense game by Hardy Wu, live at **/play/keep/**.

You build towers beside the road, place and move a hero, and counter each wave with the right damage type. Between maps you spend stars on research.

- **Cozy look:** a meadow village defended against mischievous critters.
- **Space look:** a star station defended against alien drones.

The game starts in the look picked on hardywu.com, and the 🚀/☕ button switches it.

Plain HTML + canvas, no build step, relative paths. Changes are live as soon as the files change, so test in a copy first, then swap.

## Files
- `index.html`: page, styles for both looks, shared mute button, feedback pop-ups, `/track.js`.
- `js/data.js`: all the numbers. **Change the balance here.** It also has the maze pathfinding (`mazeRoute`) and the world map (`WORLD`). It holds:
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
  - saving (`lk.save.v4`; older `v3`, `v2` and `v1` saves are carried over)
  - the world map and before-map setup (tower loadout, hero, blessings, mode, help toggles)
  - research, hero skills, achievements, endless leaderboard, guide
  - the look switch and title cover
- `js/strat.js`: round 5 strategy (doctrines, command points + orders, contracts, elites, rout, keep upgrades, stances). Loaded before `game.js`, which calls `STRAT.*` at a few hooks.
- `js/coach.js` (2026-12-08, loaded last): first-map coach for new players, feedback box pauses the map, "Wave cleared" + perfect-wave streak, 📅 Today's challenge (`save.daily`). Test hook `window.LKC`.
- `js/modes.js`: round 4 extra modes:
  - Versus with the rival AI
  - Expedition: run, rewards, events
  - Puzzles
  - the after-map stats screen
  - one-time tips (`save.tips`)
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

## Round 3: strategy (2026-12-04)

**Real decisions:**
- **Open-field maps:** Open Meadow / Open Deck and Shrine Labyrinth / Relic Maze have no road.
  - Your walls (🧱 10 gold) and towers make the path, and enemies walk the shortest way.
  - A dotted line shows the path. While you place something, a yellow line shows the new path before you build.
  - You can't fully block the path. Walkers re-route as you build, but flyers ignore the maze.
- **Economy:**
  - Farms only grow on fertile spots (🌾 / 💎), and there are a few per map.
  - Selling pays 90% in the wave you built, then 10% less each wave, down to 50%.
  - 🏦 Loans: 150 + 20 × wave in gold now, paid back with 30% extra over 4 waves. One loan at a time.
  - 🐷 Bank tower: raises the interest rate and limit, or pays dividends.
- **Placement:**
  - 📦 Supply: towers within about 2 tiles of a supply depot or a keep fire 12% faster.
  - 🤝 Mixed neighbours: +5% damage for each different damage type right next to a tower, up to +15%.
  - 🎖️ Veterans: towers rank up at 8, 25 and 60 knock-outs, and you pick a perk each time: Power, Reach, Haste, then Keen Eye (soldiers: Tough).
- **Planning pause** (on by default, switch it off before a map). When the field is clear, time stops and you see:
  - every enemy group in order, with health, tags, which road it takes and when
  - aim settings for each tower: First, Last, Strongest, Closest, Armoured first, Flyers first, Commanders & healers first, Shielded first, Bosses first
  - 🪤 spike traps (+1 a wave, up to 5) and 🚧 barricades (+1 every 2 waves, up to 3) to place on the road
- **Commanders:** Drummer Hare / Pulse Drone (+25% speed), Shield Sprite / Aegis Drone (shields every 6 s) and Beetle General / Fortress Bot (+4 armour) buff the enemies near them.
- **Adapting waves:** if one damage type does more than 60% of your damage, waves from wave 4 bring extra enemies that resist it. The wave preview warns you.
- **Objectives:**
  - 🏰🏰 **Twin Keeps:** two keeps, each with its own lives; lose either and you lose.
  - 🛻 **Caravan Road:** from wave 4 a caravan drives back along the road. Every walker it meets hits it once, it repairs itself when the road is clear, and losing it loses the map.
  - ⛩️ **Shrines** (Shrine Labyrinth): your hero stands on one for 4 s to claim War (+10% damage), Gold (+2 per knock-out) or Wind (faster powers).
  - 📜 **Side objectives:** 2 per map, +1 ⭐ each, once.
- **World map:** 12 regions with branching routes; winning a region opens its neighbours.
  - Regions you could have defended but didn't gain 🔥 threat (+10% enemy health each, up to 3).
  - Losing makes a region fall 💀, which adds threat to its neighbours until you win it back.
- **Loadout draft:** take 6 of your unlocked towers (up to 11) into each map. The region panel and setup screen show that map's enemy mix.
  - Unlocks by maps won: 1 win gives the Drum, Owl and Bank; 2 the Lantern and Beacon; 3 the Barracks.
- **🦉 Advisor** (switch on/off) points out, for example:
  - no anti-air for a flying wave
  - a wave that resists your main damage type
  - hidden enemies and no detector
  - commanders with nobody aiming at them
  - uncovered road and idle gold
  - what leaked
  - a caravan in trouble, unclaimed shrines, and a short maze

## Round 4: modes and depth (2026-12-04)

New systems explain themselves with a short tip the first time they appear. These tips are saved, so each shows only once.

- **⚔️ Versus** (map screen): you and a computer rival each defend and send enemies at each other.
  - Sends cost gold now but add income every wave.
  - 3 rivals:
    - 🐗 Rusher: sends early.
    - 🐢 Turtle: defends, then sends big late waves.
    - 🦊 Greedy: grows its income, then floods you.
  - 20 waves; the first keep to fall loses, otherwise more lives wins.
  - The rival's defence is worked out as numbers (it has no board of its own). It shows as ❤️ and income in the top bar, with a ⚔️ Send panel and a log.
- **🧭 Expedition:** 8 short maps of 5 waves each.
  - Lives carry over, with +3 after each map.
  - After each map pick 1 of 3 rewards: a relic with a trade-off, a new tower, or an upgrade.
  - Every other map brings a road event: merchant, cursed shrine, mercenaries or a healing spring.
  - Bosses come at maps 4 and 8.
  - If the next map has hidden enemies and you have no Beacon, a Beacon is always one of the rewards.
  - The run is saved between visits.
- **🧩 Puzzles:** 15 hand-made puzzles with fixed gold and set pieces, one fight each. Stars for winning, using par towers or fewer, and no leaks.
  - Each puzzle has a known solution (`sol` in `data.js`). Its enemy health was set to 85% of the most that solution can hold.
- **⚡ Power grid** (River Run, Misty Marsh):
  - Snipers, Lanterns and Beacons need a Windmill/Reactor within reach, which powers 3 towers.
  - Sappers and rams damage generators, and a wrecked generator cuts power.
- **🌫️ Fog** (Canyon Gate, Misty Marsh): waves stay hidden until the entrances are scouted by a 👁️ Lookout, the hero, or towers. Misty Marsh hides a side path that scouting reveals.
- **👑 Phase bosses:**
  - Turtle Titan / Bulwark: a front shield, so hit it from behind; it charges below 40%.
  - Thunder Owl / EMP Titan: shuts down towers near it, so spread out.
  - Slime King / Hydra Core: splits at 2/3 and 1/3 health.
- **🌦️ Weather** per wave: rain, cold snap, gale, fog or heatwave. It shows in the preview, the planning pause and the top bar.
- **🌟 Legendary forms:** at level 3, pay 450 to pick one of 2 forms per tower, each with its own mechanic. Examples: Gatling / Ballista, Volcano / Cluster, Glacier / Blizzard Eye, Eagle Eye / Assassin, Knight Hall / Ranger Lodge.
- **📊 Stats** after every map: damage by tower (with damage per gold), lives lost by wave, and gold earned and spent.
- **New map:** Misty Marsh / Nebula Fog, with fog, a power grid and a hidden path. That makes 13 maps.

## Round 5: command and risk (2026-12-05)

Only three new one-time tips (command points at wave 3, first elite, first rout); the other new panels explain themselves in place.

- **📜 Doctrines** (setup screen, after 2 maps won; campaign and endless only): one rule for all your towers this map.
  - ⚖️ Balanced; 💥 Artillery (splash +25%, single-target −10%); 🐝 Swarm (towers −20% cost, −12% damage); 👑 Elite Guard (+25% cost, +30% damage, rank up twice as fast); 🔮 Arcane (magic/fire/frost +20%, physical −20%); 💰 Merchant (interest and limit doubled, −8% damage); 🎖️ Warlord (+2 command points a wave, up to 7; towers +10% cost).
- **🎖️ Command points** (top bar): start with 1, +1 each wave, up to 5. Spent on orders:
  - 🔥 **Overcharge** (tower panel, 1): fires twice as fast for 8 s, then overheats for 3 s.
  - 🛡️ **Fortify** (tower panel, 1): +15% range for 20 s and can't be stunned by EMP or rams.
  - 🎯 **Mark** (bar button, key M, 1): tap an enemy; towers in range aim at it and it takes +25% damage for 10 s.
  - 🚧 **Close a road** (planning panel, fork maps, 2): one branch is shut for the next wave, everyone walks the other way. Tap again to undo.
- **⚖️ Tower stances** (tower panel): Balanced, 🔭 Overwatch (+20% range, 20% slower), ⚡ Rapid (25% faster, −20% range).
- **📜 Wave contracts** (every other wave from wave 3, campaign and endless; in the planning panel or the wave preview): optional risk for reward.
  - 🐜 Horde (+40% enemies → +60% knock-out gold, +1 🎖️), 💨 Swift (+20% speed → gold), 🪨 Iron (+3 armour → gold), 🧹 Clean Sweep (no leaks → gold + 🎖️, a leak costs 50), 👑 Bounty (an elite captain → big bounty). Paid when every enemy from that wave is gone, even if the next wave already started.
- **⭐ Elite enemies** (campaign and endless, from wave 6, not on Meadow Lane, never hidden ones): +70% health, 4× gold and one trait shown in the preview: ⚡ Hasty, 💚 Regenerating (stops while burning), 🪨 Unstoppable (no slows, stuns or rout), 🔮 Spellward (magic ×0.3), 🗿 Stoneskin (physical ×0.5). Two per wave from wave 13.
- **😱 Rout:** 5 knock-outs within 2 s close together make nearby walkers flee backwards for 1.6 s (8 s cooldown; bosses, phase bosses, flyers and Unstoppable elites don't flee).
- **🏰 Keep upgrades** (top bar, one-time each per map): 🏹 Ballista 200 (shoots near the keep), 🔥 Oil 150 (burns enemies at the gate), 💰 Treasury 180 (interest +1%, limit +25), 🔔 Watch Bell 120 (+1 🎖️ now and max, reveals hidden near the keep), 🛡️ Iron Gate 250 (+4 lives).
- Puzzles hide all of this; Versus and Expedition get orders, stances and keep upgrades but no doctrines, contracts or elites.
- The after-map stats show orders, routs, elites, contracts and keep upgrades.
- **Save fix:** a brand-new player's save was stamped version 3 under the version-4 key, so progress vanished on reload. Fixed, and such saves are now read back.
