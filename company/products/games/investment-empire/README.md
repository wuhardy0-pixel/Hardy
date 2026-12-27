# Investment Empire

Status: **live** at /play/invest/ (added 2026-12-27).

A money-and-maths game for Hardy. He starts a property company with $300,000: buy and haggle over buildings, choose bank loans, refinance, renovate, manage tenants, raise money from investors (and see his ownership shrink), handle year-end surprises, and sell. Every big decision makes him build the formula himself (tap quantities and + − × ÷ ( )), then calculate it. Academy has the 8 original practice missions (percentages and algebra); Progress shows how independently he is reasoning.

One file: `index.html`. Made in a ChatGPT chat (Barbara downloaded it 2026-12-27); we added a "← Games" link, `/track.js`, and account saving.

Saving (2026-12-27): the game still uses localStorage (`investment-tycoon-v1`, `investment-empire-v1`). The two game scripts are `type="text/plain" class="game-code"`; a small loader at the bottom first fetches `GET /api/saves/invest` (corporate's `game_saves` table, one row per account and game), copies a newer account save into localStorage, then starts the game. Changes go back with `POST /api/saves/invest` every 4 s and when the page is hidden. `investment-synced-at` records the last account save this device has. If the website doesn't answer within 4 s, the game plays from the device's copy. To give another game account saves, add its name to `SAVE_GAMES` in server.py.

Sign-in: games never contain sign-in code; corporate handles who is signed in.
