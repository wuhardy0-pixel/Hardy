# Splash Dash

An original cartoon swimming game for the browser (Three.js r158, no build step).
Swim races in a pool to a rhythm, swim open-water courses in the ocean, swim relays,
train your swimmer and buy swimsuits, caps and goggles. Cozy and Space looks, like the other games.

Not on the website yet. The coordinator posts it, using `/play/<name>/` in server.py.
The folder is self-contained.

## How to play

**Pool races:**
- **Start:** press **Space** right after the BEEP to dive. Pressing it before the beep is a false start, so you start late.
- **Strokes:** press the arm keys when each note reaches the ring on the rhythm bar.
  - **Freestyle:** A/D or ←/→ in turn. Breathe with W/↑ when the 🫧 bubble comes, every 3 strokes.
  - **Backstroke:** A/D in turn. No breathing needed.
  - **Breaststroke:** A+D together, then W/↑ to breathe and kick.
  - **Butterfly:** A+D together on every beat. Breathe every 2 strokes. It tires you out fast.
- **Timing:** PERFECT, GOOD or SLOPPY sets how far each stroke pushes you. PERFECT strokes in a row build 🔥 FLOW, which gives up to +15% speed.
- **Stamina:** goes down with every stroke and refills slowly. When it is low you swim weaker.
- **Air:** if it runs out, you swim at half power until you breathe.
- **Sprint:** hold **Shift**. The beat gets faster, but stamina drains about 2.6× quicker. Save it for the end.
- **Turns:** press **Space** just before the wall when the cue says TURN NOW, for a flip turn. If you miss it, you do a slow touch turn.

**Relay (4×25 m):** you swim every leg. Press **Space** when your teammate touches the wall. Going too early adds a 1-second penalty.

**Ocean:**
- **Start and strokes:** Space starts you, then tap Space on the beat to stroke.
- **Steering:** A/D or ←/→. Breathe with W/↑.
- **Rings:** swim through every ring in order. The yellow arrow and the round map point to the next one.
- **Things in the water:** jellyfish sting (you slow down and lose stamina), shells are worth 3 coins each, and swimming beside a dolphin gives a boost. Currents push you around in Kelp Bay and Storm Point.

**Other controls:**
- C switches the camera, Esc or P pauses, and K opens the controls panel.
- Phone: on-screen ✋L / R✋, 🫧, ↩ GO and ⚡ buttons (◀ ▶ steer in the ocean).
- Game controller: LB/RB for the arms, A to dive, turn or stroke, Y to breathe, X to sprint, B for the camera. The left stick steers in the ocean.

## Progress

- **Career:** 8 meets with 16 events, from Puddle Park Pool to the Grand Championship. They include pool races in all 4 strokes, the 100 m individual medley, relays and 3 ocean swims. Finishing in the top 3 wins a medal and unlocks the next event.
- **Rivals:** 12 named rivals, each with a personality: fast starter, strong finisher, steady, unpredictable or turn expert. Tomo Gale is the champion.
- **Training:**
  - Sprint 15 m trains Speed.
  - Kickboard Blast (left-right as fast as you can for 10 s) trains Stamina.
  - Tempo Drill (20 strokes on the beat) trains Technique.
  - Each session gives 0–100 points, and every 100 points is one level, up to 10.
- **Locker:** 6 swimsuits, 5 caps and 4 goggles, bought with coins. Some give small boosts. You can also choose your skin tone.
- **Saving:** everything is saved in the browser's localStorage under `splashdash.save`. The look uses the shared `hw_theme` cookie and `hw-theme` storage key.

## Difficulty: Easy / Normal / Hard

New and old saves start on 🐣 Easy. You can change it on the menu or on the screen before a race.

- **Easy:**
  - about twice the timing window
  - a slightly slower beat
  - off-beat strokes still push well
  - air and stamina drain slowly
  - running out of air only slows you a little
  - a false start costs only a little time
  - rivals are about 14% slower, getting a bit faster each meet
  - when you fall behind you get up to 15% more push
- **Normal:** a 1.3× timing window and rivals at about full speed, with a little catch-up help.
- **Hard:** the original tuning.

A slow swimmer always gets to finish. Only someone who stops swimming gets "Did not finish".

### Checked with the test player

Each player type was run through all 8 meets and the Coral Cove ocean swim. "Timing" is how far off the beat the player presses, on average.

**Easy:**
- Careless (~140 ms off the beat) and untrained: wins meets 1–7 and Coral Cove, bronze in the final.

**Normal:**
- Careless and untrained: wins meets 1–3.
- Skilled (~70 ms) and untrained: wins up to meet 6, but not the final.
- Decent (~100 ms) or skilled, and fully trained: wins everything.

Doing nothing never finishes.

## Files

- `index.html`: the page, layout, menus and HUD.
- `js/data.js`: strokes, rivals, career, shop and ocean courses (tuning lives here: `MEET_PACE`, `STROKE_PACE`, `vTarget`).
- `js/audio.js`: WebAudio sound effects (no sound files).
- `js/world.js`: the 3D pool, stands, crowd, scoreboard, ocean waves, sprites, swimmer model and poses, splashes and ripples.
- `js/game.js`: race rules, the ocean, training, results, menus, camera, HUD and the test hooks (`window.__sd`).
- `art/`: Gemini pictures, with prompts in `art/prompts.json`:
  - covers
  - menu, career and locker backgrounds
  - portraits for all rivals, teammates and you
  - shop icons
  - medals and coin
  - ocean sprites
  - pool, deck, sea and sand textures
  - banners

  Every picture has a code-drawn stand-in, so the game works if a file is missing.

## Testing

Serve `company/products/games` with `python3 -m http.server` and open `/splash-dash/`.
- `__sd.sim(seconds, true, noiseSeconds)` runs the race without drawing, with a test player. `noiseSeconds` makes its timing human-like.
- `__sd.quick('fly', 50, meetIndex)`, `__sd.ocean('kelp')`, `__sd.relay(true)` and `__sd.train('sta')` start races.
