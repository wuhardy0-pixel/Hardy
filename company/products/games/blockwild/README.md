# Blockwild

Status: **live** at play.hardywu.com/play/blocks/ (sign-in: logblocks.hardywu.com).

Hardy's own block-building game. It is in the same family as other block-building sandbox games, but everything is drawn in code: block pictures, world and sounds. Nothing is copied from another game.

- An endless world, made as you walk: hills, beaches, oceans, snowy mountains, winding caves, trees, and coal, iron and gold ores.
- **Survival:** dig blocks (hold the mouse), collect them and build with what you have. Press E to open your bag and to make planks, glass, bricks, lamps, wool, bookshelves and metal blocks.
- **Creative:** every block is yours. Tap Space twice to fly.
- Day and night, clouds, and swimming.
- The world is saved on the player's own computer (localStorage `blockwild.world`).

Files: `index.html` (the page, the mute button, the feedback pop-ups), `game.js` (the whole game), `three.min.js` (its own copy of the 3D library, because products are independent).

Served by `corporate/server.py` (`/play/blocks/` routes, `PORTFOLIO["games"]["items"]["blockwild"]`).
