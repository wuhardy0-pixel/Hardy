# Lantern Keep

An original real-time kingdom game by Hardy Wu, live at **/play/keep/**. (It replaced the old tower defense game on 2026-12-28; the old game is still in git history.)

You are the ruler. Build houses and farms so people move in, put them to work at lumber camps, quarries and gold mines, claim land with outposts, train an army at the barracks, recruit heroes at the Hero Hall, and pick gods at altars. Monster waves come out of lairs and attack every kingdom. Two rival kings build, grow and attack too:
- **Queen Ilsa of Thornmere**, the builder: big economy, lots of towers, attacks later.
- **Warlord Brakka of Ashfen**, the raider: bigger army, attacks sooner.

Win by defeating both rivals (High King), or by a Golden Age, wealth, 4 artifacts, peace with everyone, or uniting the kings to slay the dragon (see the Court's "Ways to win"). Lose if your castle falls.

Plain HTML + canvas, no build step, relative paths. Changes are live as soon as the files change.

## Files
- `index.html`: page, styles, title screen, the shared mute button, feedback pop-ups, music (`music/epic.mp3`, Pixabay, with an on/off button), `/track.js`.
- `js/k-data.js`: all the numbers. **Change the balance here.** It has the buildings, soldiers, heroes, gods, monsters, the wave maker, rivals, difficulty and goals.
- `js/k-world.js`: the 80×80 map maker (forests, rocks, gold, meadows, water, mountains, lairs), land claiming and path finding.
- `js/k-sim.js`: the simulation: jobs, resources, building, people growing and leaving, fighting, monsters, heroes, powers, saving.
- `js/k-story.js`: the living kingdom (2026-12-29): the Royal Court (visitors with choices, `EV`), the four groups and loyalty, taxes, named characters who remember you (`S.chars`), kingdom stages (`K.STAGES`), world crises (`CR`), treaties/trade routes (`S.pact`, `S.routes`, `K.peace`), artifacts (`K.ARTS`), the Chronicle (`S.chron`), extra ways to win (`K.WINS`) and their screens. Choices go through `K.cmd` (`court`, `tax`).
- `js/k-spy.js`: spies and the economy (2026-12-29): spy network and missions (`K.OPS`), rival spies, market prices (`S.prices`), businesses (`K.BIZ`) incl. the Royal Bank, loans, lending to rivals, guild contracts; adds the Spies and Economy tabs to the Court (`K.story.tabs`). Orders: `hireSpy`, `spy`, `recall`, `biz`, `loan`, `repay`, `deliver`, `mkt`.
- `js/k-adv.js`: hero adventures (2026-12-29): places on the map (`K.SITES`, `S.sites`), expeditions (`st.exps`, cards with `ev: "adv"` answered via `K.adv.pick`), skill trees (`K.SKILLS`, `k.heroes[h].skills`), equipment (`st.items`, `k.heroes[h].gear`), four more artifacts, achievements and looks (`K.ACH`, `K.LOOKS`, localStorage `lk.ach.v1` / `lk.look.v1`). Orders: `adv`, `advHome`, `skill`, `equip`, `unequip`, `look`.
- `js/k-life.js`: the living world (2026-12-29): day/night (`K.life.dark`), seasons (`K.life.season`, production via `resMul`/`growMul`), worn paths (`S.trail`, packed in saves/snapshots), walls (`K.B.wall`, `K.life.wallBump`), joined villages (`K.B.hamlet`), fog (`S._seen`/`S._vis`, per screen, localStorage `lk.fog.off`), discoveries (`S.spots`), court card `ev: "village"` through `K.story.ext`.
- `js/k-war.js`: battles (2026-12-29): picked troops are client-side `ui.group`; every group order is `K.cmd {a:"grp", ids, fm, st, o}` (move/patrol in formation via `K.war.slots`, attack, defend, walls, help) so friends' orders run on the host. Unit fields `stance` ("def"/""/"agg") and `onWall` are in snapshots (`sn`, `ow`). Survival is `S.mode = "surv"` (`K.peace` is wrapped so every kingdom is at peace; bigger waves via `K.war.waveMul`; game over only when no player castle is left, `S.over.surv` = waves held; best in localStorage `lk.surv.best`). `{a:"gift"}` sends 100 of a resource to a friend.
- `js/k-walk.js`: walk as the king (2026-12-29): the king is hero `"king"` in `K.HERO` (hidden: not recruitable; has `K.SKILLS.king`; falls → back at the castle via `K.walk.step`). Walking: `{a:"king", act:"dir", dx, dy}` (re-sent every 350 ms while a key is held; stale after 1.2 s) moves him in `K.walk.move` from `unitsStep`. Interactions are `{a:"king", act: talk|do|visit|explore}`; dialogue lines and room pictures are drawn on each player's own screen, results come back as messages. Per-kingdom `kcd` (daily cooldowns), `fest`, `wq` (villager request) are in snapshots. Soldiers are drawn with `art/troop_soldier.png` (Barbara's picture).
- `js/k-ai.js`: the rival kings' brains: what to build next, saving up, training the army, using powers, attacking and retreating, raiding lairs.
- `js/k-draw.js`: draws the map, buildings, units and minimap.
- `js/k-ui.js`: title, HUD, build bar, info panel, modals, mouse/touch input, the game loop and the `window.__lkk` test hook.
- `art/`: cover and hero pictures.

## Saving
The kingdom saves to `localStorage` key `lk.kingdom.v1` every few seconds; "Continue your kingdom" on the title loads it.

## Testing
Use `__lkk.state()` and `__lkk.K.step(S, 0.05)` to fast-forward. A 20-minute idle run should show both rivals growing to 50+ people with towers, altars, a Hero Hall and heroes.
