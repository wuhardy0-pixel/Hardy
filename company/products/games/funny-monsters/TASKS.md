# Funny Monsters Online — done and next

## 2026-09-10
- Moved into `company/products/games/funny-monsters/`. No changes to the game.

## 2026-12-08
- Built a browser edition in `web/` (phone + computer, keyboard/mouse/touch) that keeps Hardy's town, people, moves and jokes.
- Fixed while porting: knock-outs from burns/dizziness were never noticed; a fainted partner now hands over to the next team member (and only a full team wipe sends you to the PC, with everyone healed); statuses no longer tick twice when the enemy is stuck; enemies pay Energy for moves; higher-level enemies are actually stronger; guardians/rival/boss can't be recruited with Snack Balls; big level jumps can trigger both evolutions; the Multiplayer button that went nowhere is replaced by an honest note.
- New: guided goal line for the first minutes (guaranteed first wild meeting, tips in the first battles), REST button and in-battle SWITCH, Level Treats from the team screen, Folkdex of all 36 funny people + 13 trophies, sound effects, hit shakes and damage numbers, save/continue.
- Same small logic fixes applied to `Assets/Scripts/FunnyFolkGame.cs` (not rebuilt).

## Next
- Host the web edition: add a /play/ route in corporate server.py.
- 
