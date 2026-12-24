# games

One folder per game. Live ones are served by corporate at play.hardywu.com today (Cloudflare later).

| Folder | Status | Where it runs |
|---|---|---|
| nova-blast | live | play.hardywu.com/play/nova |
| critter-quest | live | play.hardywu.com/play/quest |
| football-sim | live | play.hardywu.com/play/fifa/ |
| zheng-shang-you | live | play.hardywu.com/play/zsy |
| elemental-latin | live | play.hardywu.com/play/latin |
| blockwild | live | play.hardywu.com/play/blocks/ |
| nova-strike | live | play.hardywu.com/play/strike/ |
| pokemon-adventure | live | play.hardywu.com/play/pokemon/ |
| cmind-freecell | live | play.hardywu.com/play/freecell/ |
| board-games | live | play.hardywu.com/play/board/ — Four in a Row, Tic-Tac-Toe, Chess, Sea Battle, Town Tycoon (2026-12-24) |
| funny-monsters | building | Unity project, not online |
| dodge, math-game | building | Arduino boards |

**Controls guides (2026-12-02):** every live game shows a "🎮 Controls" button (bottom-left; a small 🎮 at the top on phones) and opens the guide once on the first visit; `?` opens it any time. All ten guides live in one file, `_shared/controls.js` (the `G` list: title, goal, sections, tip, and an optional button spot). The game server adds the script to each game page (`GAME_GUIDES` in `corporate/server.py`), so the games' own files don't change. **When a game's keys change, update its entry there.** A new game needs an entry in both places.

Nova Strike, Pokémon Adventure and C-Mind FreeCell moved here from itch.io on 2026-12-02 (FreeCell's code was copied from Hardy's own itch.io build — there was no other copy). These folders are now the copies that go live.
