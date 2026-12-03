# Nova Blast — done and next

## 2026-09-10
- Moved into `company/products/games/nova-blast/`. No changes to the game.

## Next
-

## 2026-09-16
- Pause / continue: ⏸ button (top right, during play), P or Esc, auto-pause when the tab is hidden. Pause menu has the device choice 📱 Phone / 💻 Computer (touch controls on/off), shared with the other games through the hw_device cookie.

## 2026-09-21
- 💬 feedback button (top right under ⏸) → hardywu.com/feedback.

- 2026-11-24 Barbara: "a mute button for every game" — a 🔊/🔇 button that silences everything (sounds, music, voices) and is remembered on this device. Browser test on computer and phone size: shows, can be clicked on the start screen too, no errors.

- 2026-12-01 Barbara: "make them better so more interesting; it gets impossible when there are too many ships — add something to make it harder but not too hard". Waves now hold at most 10 ships (was up to 27; boss/summoner escorts capped at 6). New twists instead, announced on screen: gold elites (wave 2, tough, always drop a prize), divers (4, red stripe warns where they swoop), space mines (6, shoot or they burst into a slow ring), shield drones (8, shield nearby ships until shot). Combo multiplier up to x4, wave-clear bonus, PERFECT bonus +10 hull for a no-hit wave. Browser test: weaving player loses about half the hull of the old version at waves 4/6/9 (12/21/25 vs 24/40/51 in 5.6 s), no errors.
- 2026-12-01: Painted art in the style of the cover (Gemini 3 Pro / 3.1 Flash image, green-screen keyed): player ship, 4 enemy fighters, boss, 3 mini-bosses (summoner/pyro/cryo), asteroids and a nebula background, in art/ (~550 KB total, served at /play/nova/art/, ?v=1). Pictures are painted into the existing sprite canvases, so hit-boxes, hit-flash and gameplay are unchanged; if they fail to load the old drawn shapes are used. Nebula scroll is mirrored (period 2H) so it never shows a seam. Tested headless at waves 1,3,4,5,6,7,8,10,11 on 900×900 and 390×844: all art loads, no script errors; fallback with no art also has no errors. Drones, mines, power-ups and shots are still drawn shapes.

- 2026-12-02: Cozy / Space looks — follows the site's style switch (cookie hw_theme), 🚀/☕ button switches live; new Gemini clay art in art/cozy/ (ship, 4 foes, boss, 3 mini-bosses, rock, pastel sky), clay-ball shots, cream menus with Fredoka titles; space art unchanged. Tested headless both looks + phone + live toggle.
- 2026-12-02 Barbara: "the nova games should be different, or else there would be just one game". Nova Blast is now an ENDLESS ARENA (Nova Strike keeps the levels-and-worlds campaign): fly anywhere in a big walled arena (2400×1600, camera follows, arrows point at enemies off screen) with drifting thrust; auto-fire at the nearest enemy (mouse aims if you move it; phone: left thumb flies, right thumb aims); Space / 💨 dash. Enemies come from every side after a red warning ring: chasers, orbiters (circle and shoot), kamikazes (red line, then charge), splitters (burst into small ones), shielded (pop the bubble first), gold elites from wave 7. Boss every 5th wave: Mothership, Pyro Wraith, Cryo Wraith, Summoner. After every wave pick 1 of 3 upgrades (spread, fast trigger, heavy rounds, piercing, orbit drones, homing missiles, magnet, shield regen, power dash, bigger hull, engines, repair). Stars to collect, combo multiplier up to ×3, perfect-wave bonus, best score + best wave saved. Same art, both looks, mute, feedback box. Tested headless: waves 1–7 with picks, all four bosses, both looks, phone sticks, game over — no page errors.
