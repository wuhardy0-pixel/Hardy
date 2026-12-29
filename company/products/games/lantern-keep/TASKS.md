# Lantern Keep tasks

## Done
- 2026-12-28: Replaced the tower defense with a real-time kingdom game (Barbara: "like a kingdom you have to get people and build houses and expand your territory using resources like a king … special heroes and altars … monsters attacking you and other AI which are also very good").
- 2026-12-28: Epic medieval music (Pixabay) with an on/off button.

## Ideas (not asked for yet)
- More gods and heroes.
- Peace deals / trading with rival kings.
- 2026-12-28: villagers really gather: walk to a tree / rock / gold / field, chop or dig, carry the load home (log, stones, gold, basket on the head), +N pops up when it counts (Barbara: "the peasants need to get resources").
- 2026-12-28: wild monsters (boar, moss spider, rock crab, bog troll + slimes) live out in the wild, bite anyone close, give gold; more turn up over time. Fixed job handing (farms got no workers, kingdoms starved).
- 2026-12-28: Jobs — the king picks how many villagers work at each place (Jobs window from the people count / pick button / J, − + Auto on each workplace); hand-set places are filled first and never robbed by the auto rebalance. Saved with the kingdom.
- 2026-12-29: More troops (Barbara: "like the anime … soldiers more and stuff"): Spearman (2.5× vs big things), Healer, and with the War Camp barracks upgrade Rider, Battle Mage (splash, ignores armour) and Catapult (3× vs buildings); ★ ranks from kills (+15% each); War Horn (H) army charge with shout bubbles. Rivals use all of it.
- 2026-12-29: Play with friends (Barbara: "make lantern keep multiplayer"): host + up to 2 friends by 4-letter code or ?join= link; friends take over the rival kingdoms (computer plays empty ones / takes back on leave). Host browser runs the game and sends gzip snapshots ~5/s via corporate/keep_rooms.py (/api/saves/keep/room/*, memory only); friends send orders → K.cmd. Friend's view is remapped so their kingdom is #0. Quick messages only (no typing). Not saved. Tested with two browsers through a local proxy.
- 2026-12-29: Surprise raids (Barbara: "make random monsters attack"): every 25–55 s (first ~100 s, never right by a wave) a random kingdom is hit from a random side — a wild pack turns hostile, a mixed band appears outside the border, or a bat flock; size grows with the wave number. Red ! marker (fx "alarm") + "Surprise attack!" message to that king. K.RAID in k-data, raid()/K.raid in k-sim.
