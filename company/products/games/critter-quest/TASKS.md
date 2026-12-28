# Critter Quest — done and next

## 2026-09-10
- Moved into `company/products/games/critter-quest/`. No changes to the game.

## Next
-

## 2026-09-16
- Pause / continue: ⏸ button (after picking a critter), P or Esc, auto-pause when hidden. World, menus and shop freeze; a battle simply waits. Pause menu has the 📱 Phone / 💻 Computer choice (D-pad on/off).

## 2026-09-21
- 💬 feedback button (top right under ⏸) → hardywu.com/feedback.

- 2026-11-24 Barbara: "a mute button for every game" — a 🔊/🔇 button that silences everything (sounds, music, voices) and is remembered on this device. Browser test on computer and phone size: shows, can be clicked on the start screen too, no errors.

## 2026-11-30
- Barbara: "the character is glitching". Walking used the keyboard's own repeat (one step, a long stop, then a rush), ran faster on fast screens, and the character shook 2.5 px every few frames. Now holding an arrow/WASD key or a pad button walks smoothly, one tile every 170 ms on every screen; a tap is one tile; the bob follows each step. Browser test: steady 12 px per 50 ms, walks through exits, no errors.

## 2026-12-01
- Barbara: "get graphics … make it look like the cover images". New 16-bit pixel art made with Gemini in the cover's style, in `art/` (served at /play/quest/art/, about 300 KB in all): all 32 critters (one sheet, in SPECIES order; `FACES_RIGHT` lists the ones drawn facing right), the hero (4 directions × stand/step), 8 villagers (shopkeeper, healers, townsfolk, miner, fisher…), map objects (trees, pines, tall grass, boulders, ice spikes, cave pillars, healing pad, flower bushes), a ground texture per kind (grass, forest floor, sand, water, cave, snow, shore) that covers the whole map so there are no seams, a battle background per region, and the cover as the start-screen backdrop. Anything not loaded falls back to the old shape drawing. Gameplay and the smooth walking are unchanged. Browser test (computer + phone size): every region, a battle in town and at the lake, party menu, title; no errors; walking still steady ~4 px a frame.
- 2026-12-02: Town has buildings (shop, healing centre, two cottages; Gemini pixel art in art/b_*.png, solid tile 10, 3x3 each). Every move has its own battle animation (playMove/drawVfx: e.g. Storm Call darkens the sky, rain, cloud, 3 lightning strikes; Tidal Crash wave; Quake cracks + rock spikes; Eclipse black sun). Tested: all 19 effects screenshotted, buildings block walking, no page errors.
- 2026-12-02: Cozy / Space looks like the site (cookie hw_theme, 🚀/☕ button by the mute button). Space = the night pictures; Cozy = sunny clay pictures from the Cozy cover (title_cozy, bg_*_cozy, b_*_cozy buildings, objects_cozy sheet with 96 px cells, tex_cozy = the pixel ground softened to pastels), cream start screen with chunky navy title, warm cocoa panels. AR(name) picks the picture, PAL() the colours; Space map gets a light night tint.

## 2026-12-08
- Barbara: "make the games all better". Quality round. Fixes: the 💬 box (track.js, top right here) pauses the game while open and typing in it never moves the hero (held keys let go); running away no longer throws a page error; HP/MP numbers no longer drawn on top of the bars; talk boxes sit inside the map instead of over the HUD; phones: round buttons in one row at the top (🚀 left, 💬 ⏸ 🔊 right), bigger HUD (name, HP/MP, coins, items, book, badges, goal), bigger battle panel and menu text, foe plate below the buttons on short phones, two starter cards per row; the old 5-minute "so far" pop-up removed (track.js asks after 2 min). First minutes: start screen says the goal in one line; a ★ Goal line in the HUD walks new players through grass → win → catch → shop → forest → Guardians → catch all 32, each step pays a small reward, with a bouncing ▼ marker on the target; battle tips (Fight, then Catch when weak); messages show as a banner at the top of the map. New: a ★ Guardian stone in Forest/Lake/Cave/Peak (strong critter ×1.4 HP, can't be caught, run always works; win = badge + coins/orbs/potion), badges ★☆☆☆ in the HUD; progress saved on this device (localStorage cq_save_v1, every 4 s + after battles/area changes) with a ▶ Continue button (Space/Enter) on the start screen, "Start a new adventure" clears it; small sound effects (hit, super-effective, miss, catch, level-up, goal, coin, Guardian) on the same mute button. Tested headless at 1280×800, 390×844 and 375×667: keyboard play from start to the catch goal, taps on Fight/Catch, Guardian dialog/battle/badge, save → reload → Continue, feedback auto-open at 2 min (pauses, typing ignored, Cancel resumes; also mid-battle) — no page errors.
- 2026-12-28: "Happy Funny Adventure (Happy Place)" by BombinSound (Pixabay, free for commercial use) plays while walking around; battles keep the built-in tune.
