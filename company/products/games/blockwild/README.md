# Blockwild

Status: **live** at play.hardywu.com/play/blocks/ (sign-in: logblocks.hardywu.com).

Hardy's own block-building game. It is in the same family as other block-building sandbox games, but everything is drawn in code: block pictures, world and sounds. Nothing is copied from another game.

- An endless world, made as you walk: hills, beaches, oceans, snowy mountains, winding caves, trees, and coal, iron and gold ores.
- **Survival:** dig blocks (hold the mouse), collect them and build with what you have. Press E to open your bag and to make planks, glass, bricks, lamps, wool, bookshelves and metal blocks.
- **Creative:** every block is yours. Tap Space twice to fly.
- **Phones and tablets** (2026-12-08): thumb stick, drag to look, buttons to dig, place, jump, crouch, open the bag and pause. New Survival worlds start with a 5-step guide; 14 badges and a daily challenge to collect.
- Farming (hoe, seeds, bone meal), doors, stairs, slabs, fences, ladders, glass panes, lava and buckets, bow and arrows, TNT, the Fizzler (a monster that explodes), and rain.
- Villager trading (emeralds), tame wolves, rabbits, foxes, goats, fish; jungle, savanna, swamp, badlands and cherry lands; big caverns, ravines, dripstone and mossy caves, amethyst geodes, copper; spyglass, compass, clock, cake, lanterns, coloured glass.
- Horses to tame and ride (with a saddle), boats to row, and fishing with a rod.
- The Underworld through obsidian portals; minecarts and rails; cats, parrots and a jukebox.
- Squid, dolphins, turtles, polar bears, pandas, frogs, bees and beehives, bats, iron and snow golems, Gloops and Shadow walkers; slime blocks, Shadow pearls, snowballs, honey.
- Experience and enchanting, brewing potions, shields, signs, thunderstorms and lightning rods.
- The Starfall sky world and the Void Wyrm boss, gliders, fireworks, campfires and animal babies.
- Redstone: levers, buttons, pressure plates, torches, wire, lamps, note blocks, pistons and sticky pistons.
- Desert pyramids, mineshafts, shipwrecks and buried treasure; maps; Hex witches, Soggy shamblers and tridents; carpets, fence gates, trapdoors, iron bars, polished stones.
- Dungeons with monster cages, bandit towers with Bandits and crossbows, desert wells; the anvil and enchanted books; camels; brushing suspicious sand for pottery sherds and decorated pots; redstone repeaters.
- Embersteel (Ember debris in the Underworld, smithing table upgrades), Lava striders to ride on lava, dispensers, jungle temples with an arrow trap, igloos with a secret basement, snow blocks.
- The deep dark (hush moss, hush sensors) and the Listener, echo shards and the recovery compass; lush caves with glow berries and glimmer newts; hoppers; beacons; C to creep.
- Shears, copper that turns green (wax and scrape), scaffolding, composters, cauldrons, observers, the grindstone and stonecutter; Gloom wings when you skip sleep (Slow Falling potion); the Bandit captain and the Life charm.
- Barrels, the smoker and blast furnace (twice as fast), village bells that show monsters through walls, the Star chest (shared everywhere); wind vaults deep underground with Gusts, a wind cage, Vault keys and vaults; wind charges and the Smasher; Shellbacks, shell scutes and wolf armour.
- Sunken sea temples with Spineeyes, sponges and gold; leads and name tags; the Stillwood of forest nights (resin); bowls and mushroom stew.
- Shell boxes (keep their contents), armour stands, item frames, copper bulbs, honey blocks; the Snuffler (hatched from an egg) and its old seeds (torchbloom, jar plant); fireflies.
- Village raids (Bandit's grudge, three waves, the Gorehorn, Hero of the village); Starshells, Levitation and skyfruit in the Starfall; carved pumpkins and pumpkin lanterns.
- Day and night, clouds, and swimming.
- The world is saved on the player's own computer (localStorage `blockwild.world`).

Files: `index.html` (the page, the mute button, the feedback pop-ups), `game.js` (the whole game), `three.min.js` (its own copy of the 3D library, because products are independent).

Served by `corporate/server.py` (`/play/blocks/` routes, `PORTFOLIO["games"]["items"]["blockwild"]`).
