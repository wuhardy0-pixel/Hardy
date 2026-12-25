# Board Games — tasks

- 2026-12-24 Built and published (Barbara: "add connect four as a game. So board games so like connect four tic tac toe chess battleship monoply"). Own names instead of brand names: Four in a Row, Sea Battle, Town Tycoon (own board, streets and cards). Each game: vs computer (Easy/Medium/Hard) or 2 players on one screen (Town Tycoon: 2–4). Covers painted with Gemini (site/images/item_board-games_*.jpg). Tested in Chromium at 1200×800 and 390×844, both looks; chess move generator checked with standard perft counts.
- Not done: online play between two devices; Easy computers in Town Tycoon rarely build, so a Full game against them can run long (Quick 20-round game is the default).
- 2026-12-25 Online play for all five games (rooms with a 4-letter code, usernames; /api/board/* in corporate/server.py); Town Tycoon: never stalls at $0 (tested), painted clay icons for every space and player piece (img/t/, Barbara: "fix these icons").
