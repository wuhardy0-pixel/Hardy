# Splash Dash

An original cartoon swimming game for the browser (Three.js r158, no build step).
Swim races in a pool to a rhythm, swim open-water courses in the ocean, swim relays,
train your swimmer and buy swimsuits, caps and goggles. Cozy and Space looks, like the other games.

Not on the website yet. The coordinator posts it, using `/play/<name>/` in server.py.
The folder is self-contained.

## Controls

There are two control schemes. The default is 🕹️ **Simple**, for everyone including old saves. 🎼 **Pro** (the original rhythm notes) can be picked on the menu or before a race.

**Simple:**
- **Dive:** tap ↑ (or W) right after the BEEP. Diving before the beep is a false start, and that means disqualified 🚩. On Easy, the very first time is only a warning.
- **Swim:** tap ↑ in a steady rhythm; the ring glows when it's a good time. Holding ↑ also swims, but slower. In the pool, ← and → swim too.
  - Tapping too fast (mashing) is weaker and drains stamina.
  - The same keys work for every stroke; the game animates the right one.
- **Breathe:** press Space when the 🫧 BREATHE! sign shows. The window is wide. Running out of air only slows you, more so on Normal and Hard. Backstroke needs no breathing, and breaststroke breathes every 2 strokes.
- **At the wall (real rules):**
  - Freestyle and backstroke: press Space for a **flip turn**. Good timing gives a fast push-off; missing it is a slow bump.
  - Breaststroke and butterfly: a **two-hand touch** at every wall *and* at the finish, with Space or ← and → together.
  - A flip or a one-hand touch in breaststroke or butterfly gets you disqualified. On Easy, the first mistake in each race is only a warning.
  - Medley races and relays follow each leg's stroke.
- **Relays:** tap ↑ when your teammate touches.
- **Ocean:** ↑ swims, ← and → steer, Space breathes.
- **Other keys:** ↓ / S ducks in the Wild Race. Shift sprints. 1–4 send emotes. C switches the camera, Esc pauses and K opens the controls panel.
- **Phone:** a big 🏊 SWIM button, 🫧 (which turns into ↩ or 🙌 at the wall), ⬇ to duck or tuck, ⚡ to sprint, and ◀ ▶ to steer in the ocean.
- **Game controller:** RT or Y swims, A breathes or does the wall action, and the left stick steers.

**Rivals** sometimes false-start too, and get disqualified. Disqualifications show on the scoreboard and on the results, with the reason.

**Pro:** the rhythm notes from the first version, with per-stroke key patterns.
- Left and right arms; A+D together for breaststroke and butterfly; W to breathe.
- Space flips at the wall. L+R together near the wall makes the two-hand touch.
- The same false-start and wall rules apply.

## 🏠 My Season (the main mode)

**Age groups:**
- Pick your swimmer's age (7–12). Groups are 8 & Under, 9–10, 11–12, 13–14 and Open.
- Younger groups swim shorter races (25 m up to 200 m and the IM).
- Rivals have ages too, so you race kids in your own group.
- Each new season is a 🎂 birthday, and you move up when your age reaches the next group.

**Home hub** (bedroom with a backyard pool):
- A 14-day calendar. Each day choose:
  - **Practice** with Coach Splash (speed, stamina, or starts and turns), which grows your stats and makes you tired.
  - **Rest**, which recovers energy.
  - **Have fun**, to play the pool party games.
- Rivals improve every day. Being very tired makes you slower, and too tired to practise.
- The trophy shelf, locker and pets live at home.

**Walkable house** (`js/house.js`, the default Home):
- Walk with the arrows, WASD or the phone joystick. Walk up to something to see a floating label, then press Space or E, or tap the label.
- What's there:
  - the bed (sleep = rest day)
  - a wall calendar
  - the trophy shelf (with your real trophies)
  - a wardrobe (locker)
  - a computer (sticker book)
  - a kitchen (cheaper snacks for energy)
  - a pet bowl
  - the front door and car (practice, or the meet on meet day)
  - the backyard pool (have fun)
- Coach Splash phones once a day about the next meet. Your pet follows you around.
- The Space look turns the house into space-station quarters.
- "📋 List view" keeps the older menu-style home.

**Get to meets fast** (`js/quickmeet.js`):
- **🏁 Go to the next meet** is on the main menu, the My Season screen and in the house (a button, plus the car menu).
  - It fills the days in between with practice when you're fresh and rest when you're tired, with a short summary.
  - It packs your bag and drives straight to the meet; the drive can be skipped.
- **📋 Meets** lists every meet this season; pick any upcoming one and go now.
- Every season now starts with a meet on day 1.
- A brand-new save starts a season with default name, club and age, so it's one click to a meet.

**Your choices** (`js/choices.js`):
- **Meet entry:** before every meet you pick your events (3, or 4 at big meets, 5 at the final) from your age group's list. Each card shows your best time or seed, and ⭐ marks Coach Splash's suggestion, but it's your choice.
- **Scratch:** at the meet, the heat sheet lets you scratch an upcoming event.
- **Practice:** pick the stroke you train (sprint and tempo drills).
- **Season setup:** main stroke, difficulty and home clothes, at the season start and any time from the house computer or the My Season screen.
- **Day choice:** every activity is a big card on the My Season screen (practice types, rest, fun, water park, beach, aquarium, diving, synchro, party mode, next meet) and in the house.

**The house is the hub** (`js/house2.js`, added 2026-12-05). Every main-menu activity has a place at home, and the normal menu still works.
- **TV and game console:** Quick Race, Wild Race and Relay.
- **Computer:** stickers, achievements, records and club meets, and settings.
- **Car with Mom:** the meet (meet day), practice, an ocean trip, the water park, the Animal Cup at the aquarium, club meets and training drills.
- **Backyard:**
  - Pool party: invite up to 3 friends, who walk in and chat. Then play the pool games or Party mode with their names filled in.
  - The diving board leads to Diving.
- **Music corner:** Synchro Show.
- **Fridge:** practice log, goals, and a chore (pick up 4 socks) for 12 coins of pocket money, once a day.
- **Swim bag by the door:** goggles, cap, towel, snack and water.
  - Forget your goggles and you race in Grandma's fluffy pink spares, a tiny bit slower.
  - No cap: hair in your face. No towel: −5 energy. No water: a bit tired.
- **Mom** (rigged and animated) walks around the house.
  - She chats and gives meet reminders, makes breakfast once a day (+8 energy), says goodnight, and cheers in the stands and gossips with other parents at meets.
  - The night before a meet you choose: sleep early (rests you more) or watch swim videos late (more tired). Before the final you can also pick a sleepover.
- **The drive** (`js/cardrive.js`): you drive yourself through a small cartoon town.
  - The town has houses, shops, trees, traffic lights, other cars and crosswalks with painted people.
  - Destinations: the Swim Centre, the Beach, the Water Park, the Aquarium, the Ice Cream shop and Home.
  - Controls: arrows/WASD, touch ◀ ▶ ⛽ 🛑, or a gamepad (trigger to go).
  - The GPS mini-map shows the route line, the turn arrow and "In 100 m turn left" (spoken if the browser can), plus distance and ETA. It recalculates after a wrong turn.
  - Bumps only slow you. Stopping at a red light earns ⭐ +2 coins. Mom chats and gives pep talks.
  - 🤖 Auto-drive and "Skip drive" are always there. Arriving very late to a meet means no warm-up.
  - After a meet you drive home, with an ice cream stop if you won an event.
- **Birthday party:** on day 1 of a new season, with friends, balloons and a 50-coin gift.

**Swim meets** (days 4, 8 and 11) and a season final on day 14 ("Sectionals", then "Junior Championships", then "Grand Final"):
- **Walking:** you walk around the venue (arrows or WASD, joystick on phones). There's a team tent with the coach, a warm-up pool, a snack bar, a marshalling area, a heat sheet board and chatty rivals.
- **Clock and calls:** a meet clock runs 12 events, about 8 minutes. Announcements give first, second and final calls. Coach Splash reminds you 3 events before yours, and an arrow points to marshalling when your event is near.
- **Your events:** be in the 🟩 marshalling area (or behind the blocks) when your event starts, or it's a **No show**. You get a gentle message and the meet goes on. "⏩ To my event" skips the waiting.
- **Snack bar:**
  - healthy food = steady stamina
  - a sports drink = a quick boost
  - junk food = a burst, then a crash
  - more than 3 items = a tummy ache
- **Warm-up pool:** 1–2 laps = warmed up; 3+ = tired.
- **Trophies:** your places score high points (9·7·6·5·4·3). The best in your age group wins the meet trophy (bronze, silver, gold, or the grand trophy at the season finals), shown on the trophy shelf.

**New art (Gemini):** home and meet backgrounds, 4 trophies and 6 snacks.

**Painted crowds** (`js/crowdsprites.js`, `art/crowd_atlas.webp`):
- Every spectator, deck helper and queue person is a Gemini-painted character, in the same style as the swimmer portraits.
  - 20 characters: families, grandparents, teens, kids, fans, deck swimmers in parkas, coaches, officials, timers, snack staff, volunteers, lifeguards and water-park visitors.
  - 6 poses each: stand, two walk steps, cheer, sit on a bench, clap.
- They are drawn as camera-facing sprites in one instanced draw call. Magenta-painted shirts are recoloured per person in team colours.
- Seated fans sit on the front edge of their step.
- Gemini role portraits (Mom, coach, official, clerk, lifeguard, announcer…) show in the speech bubbles and announcements.

**Season meets** (`js/meet3.js`):
- **Your club:**
  - 24 teammates aged 7–16, girls and boys, who age with you, swim their own events and score for the team.
  - One is your ⭐ best friend and one your 🔥 friendly team rival.
  - They cheer your name from behind the blocks and high-five you after races.
  - The team page (house computer or My Season) shows everyone's best times and the standings.
- **Meet types:**
  - Days 1, 4 and 11 are dual meets: you vs one club, 3 swimmers per team per event, 5-3-1 scoring, live "HOME 212 – AWAY 198".
  - Day 8 is an invitational; day 14 is the championships (many clubs, heats, 9-7-6-5-4-3-2-1).
  - Season standings track dual-meet wins and losses.
- **Full programs:** every age group × girls and boys × that age group's events, 40–55 events per meet. You choose girls or boys events in season setup.
- **Relays at every meet:**
  - Girls and boys medley relays open the meet and free relays close it: 4×25 m for 8U–10, 4×50 m for older groups.
  - Clubs enter A relays (and B relays at dual meets) with 4 real swimmers in the coach's best order, and every team's takeovers are judged (early = DQ).
  - Relay points count double.
  - In your relay you swim one leg while your teammates swim theirs. You can change the order (medley: back-breast-fly-free); tap when the swimmer before you touches.
  - The board shows each team with the swimmer in the water now; the announcer introduces all 4 names.
- **Meet pace:** 🏊 "Real meet" is the default.
  - Every heat of every event is swum in the pool, with a meet clock.
  - Your own age group runs at real pace, with long calls (22 s before your events) and breaks between heats, so there is time to walk around, snack, warm up and chat. Other age groups still swim, at 4×. First event ≈ 8 real minutes after arrival.
  - A ⏩ 1×/2×/4× toggle and "To my event" are there for impatient swimmers. "⚡ Fast meet" (season setup) brings back the instant mode.
  - Announcements and toasts queue so each one is readable (banner 4.6 s each).

**Deep Dive + Sea-Life Journal** (`js/deepdive.js`, `art/sea_atlas.webp`): drive to the beach → the Beach Hut.
- **The dive:** free-swim from the boat down through the Sunny Reef, the Kelp Forest and the Twilight Trench.
  - Controls: ↑ swim, ← → turn, ↓ dive, Space up, Shift scooter; on-screen buttons on phones.
  - Air is the tension: the tank drains faster the deeper you go, the bar flashes and beeps when low, and a safety float brings you up if it runs out.
- **Finds and gear:** gather shells, sea glass and treasure (a sunken ship, a dark crystal cave). Craft gear at the hut: bigger tanks, flippers, a torch (needed to see in the trench and the cave) and a sea scooter.
- **Journal:** stay close to an animal to scan it. 54 Gemini-painted creatures, each with a fun fact. Rare ones only at night (firefly squid, manta ray, giant squid, glowing plankton) or in storms (the humpback). Finishing a page unlocks a suit.
- **Calm:** no combat, soft music, and friends who dive with you and point out animals.

**Big Games Week** (`js/games.js`, main menu): a five-day championship.
- **Ceremonies:** the opening ceremony has the teams parading with flags, the torch being lit, fireworks and the crowd doing the wave. The closing ceremony shows the final medal table.
- **Events:** 100 m Free, 200 m IM, 10 m Platform diving, Open Water, Medley Relay and the 50 m Fly final.
- **Medal table:** you swim for your club against 7 fictional nations; other events of the day add medals too.
- **Week energy:** each event costs energy and a tired swimmer starts with less stamina. You can take an ice bath and nap once per event.
- **Party Mode** gains a 🤿 Co-op Group Dive.

**Dolphin Dash** (`js/dolphin.js`, from the main menu or the beach hut): a fast, flowing swim.
- **Momentum:** hold ↑ to dolphin-kick, and speed builds and fades smoothly. Steering widens when you're fast. Boost rings (pink = mega) and current streams speed you up (capped so it stays steerable).
- **Leaps and tricks:** burst out of the water into leaps. Spin (← →) and flip (Space) in the air to chain tricks for a combo multiplier, and land nose-first for a smooth-dive boost (a belly-flop loses speed).
- **Feel:** the camera trails and the field of view widens with speed.
- **Race:** three dolphins, with best score kept.

**Beach Shack** (`js/shack.js`): the evening half of the day-dive / evening-shop loop.
- **Ingredients:** dives bring back 🫐 sea grapes (reef) and 🌿 seaweed (kelp). The palm gives coconuts and the market sells mangoes.
- **The evening:** a 60-second shift with painted customers queuing (shirts in all colours) and patience bars. Tap an order to blend and serve. Four smoothies, coins plus tips for speed, and a best-evening record.
- **Upgrades** from dive finds: shell decor (+25% tips), sea-glass lanterns (a 4th customer), treasure blender (twice as fast), bigger fridge (+3 coconuts).

**The Water Park** (`js/park.js`): drive there with Mom and walk around (same controls, joystick and free camera).
- **Rides:**
  - Slides: Tube Slide, Speed Drop (steep and fast), Twisty Racer vs your friends, Family Raft (no wipeouts).
  - Lazy River: steer to grab ducks and coins, splash friends.
  - Wave Pool: tap as the wave reaches you to ride it.
  - Splash Pad: a giant bucket tips every 9 s and soaks you.
  - Cliff Jumps (splash contest), Zip Line (let go over the moving ring), Rope Swing (release at the top for distance).
  - Pirate Ship water cannons (aim and fire at targets), Obstacle Course (jump the bumps), Ring Dive and Noodle Joust.
- **Around the park:** short lines with a wait bar, ride photos to buy, snack stand, lockers, lifeguards (no running!), a map board with ride completion and records, and a wristband.
- **People:** lots of painted visitors, plus your best friend and teammates walking around and chatting.
- **Evening:** after 6 rides on the same day the park turns to evening.
- **Achievements:** "Water Park Legend" (every ride) and "Mega Splash".

**Busy meets** (`js/meet2.js`, `js/people.js`, added 2026-12-05):
- **Clubs:** 10 clubs, each with a name, a 3-letter code, colours and a logo, plus your own club (name and colours picked at season start). The team code shows next to every racer: scoreboard, heat sheet, lane intros, race sidebar, results, announcements, awards and points tables.
- **Swimmers:** about 130 generated swimmers who keep their looks and age with you. Each meet brings a different mix of clubs; story rivals turn up only sometimes.
- **Heats:** seeded from entry times, split evenly into heats of up to 8, slowest heat first. Your race is a full 8-lane heat.
- **The deck:** club tents with banners, swimmers on towels and stretching, coaches with clipboards and stopwatches, officials in white, a starter on a podium, a timer behind every lane, a queue behind the blocks, snack-bar workers with a queue, an info and merch table, and entrance volunteers.
- **Stands:** instanced spectators with team-coloured clothes, signs, foam fingers, phone flashes, waving, clapping and the wave. They stand up at the finish, and parents hold signs with your name.
- **Check-in:** check in at the ✍️ table first and your events, heats and lanes are written on your hand. Forget it and you're scratched (one coach reminder first).
- **Marshalling:** an official checks your name, heat and lane before you go to the blocks.
- **Gossip:** coaches, swimmers and parents chat about real names, events, results and the points table. Walk near to overhear, or press E to listen in.
- **Points:** 9-7-6-5-4-3-2-1 for each event across all heats. The winner is announced and shown on the board. There are live high-point and team tables, then an awards podium at the end.
- **Real distances:**
  - Every swimmer swims every 25 m length, turns at every wall (a flip, or a two-hand touch in breaststroke and butterfly) and finishes at the right wall.
  - The IM order is fly-back-breast-free; the medley relay is back-breast-fly-free.
  - Every heat of every event is swum. Heats you don't watch are swum length by length without being drawn.
  - When you touch, the others still finish their lengths, sped up so you don't wait.
- **Lap counter and splits:** a lap counter, a "LAP n/N" on the board, and every lane's split as they touch, with your splits along the bottom.
- **Real-meet scoreboard** (`js/board.js`, at every venue): a black LED dot panel with amber and white text.
  - Before each heat: "EVENT 4  MIXED 9–10 100 FREE · HEAT 2 OF 3", with every lane's name, team code and seed time.
  - During the heat: a running clock, "LAP n/N", and each lane's split as they touch.
  - After the heat: places and final times, with flags for NEW REC, DQ and NS (no show). Then the next heat's line-up.
  - After the event: final results with points.
  - A scrolling "NEXT UP" ticker sits under the board (next events, heat counts, team scores).
  - A small copy of the board shows on screen at the meet, and before and after your own race.
  - Other swimmers sometimes don't show up (NS) or get DQ'd. Meet records are kept per age group and event.
- **Fast-forward:**
  - ⏩ 1×/2×/4× in races of 100 m or more lets an autopilot swim for you, while the clock still shows real race time.
  - The meet clock goes up to 8×.

## Getting faster (2026-12-05)
- **Training is the only way to get permanently faster.** Each Speed level adds +3% stroke power (shown after practice as "Speed 3 → 4 · your 50 m free ≈ 25.9 → 25.2 s"). Stamina levels make you tire 5% slower; Technique levels widen the timing window and speed up turns.
- **In the race, skill counts:** on-beat strokes give full power and Flow adds up to +40%. Breakouts and lunges help a little.
- **Removed:** gear speed bonuses (gear is just for looks), snack speed boosts (snacks only top up energy), warm-up speed, catch-up help, and treasure-chest XP. Power-ups stay only in Wild Race. Tiredness still slows you.
- **Realistic clocks:**
  - In career races a fully trained swimmer with perfect rhythm swims about 21.7 s for 50 m freestyle; untrained about 27.6 s.
  - At age-group meets, untrained finishes at the back of a realistic field, and fully trained wins with times like 35 s (8U, 50 m free), 67 s (11–12, 100 m back) and 1:56 (Open, 200 m IM).

## Career (expanded)

**Meets:** 16 meets in 4 tiers (🏘️ Local, 🗺️ Regional, 🏟️ National, 🌍 World & Space) with 34 events.
- The first 16 events are the original ones, so old progress still counts.
- The new events unlock after the Grand Final.

**Venues:**
- outdoor day, sunset and night pools
- 🏢 an indoor club pool (walls, windows, roof lights)
- 🏖️ an outdoor lido
- 🏔️ a mountain lake open-water swim (snowy mountains, no jellyfish)
- 🎆 a night stadium
- 🚀 a space-station pool (uses the Space look)

**Events:**
- 25 m sprints, 50/100/200 m races in every stroke, and 100 m and 200 m individual medleys
- 4×25 m relays

**Rounds:** at National meets you swim a heat, then a final. At World & Space meets it's heat → semi-final → final. The top 3 go through each round, the rivals get faster each round, and medals only come from finals.

**Season and records:**
- 📅 Season standings: every final gives points (10·8·6·5·4·3) to you and the rivals.
- ⏱ Records: club, meet and world record times. Breaking a meet record is worth 40 coins; breaking a world record is worth 200 coins plus an achievement.

**New rivals:** 6 of them with Gemini portraits: Rio Torrent, Maya Stormfin, Felix Fathom, Luna Starstroke, Kenji Wake and Amara Tide.

**Balance (test player, Normal):**
- Fully trained with decent timing: wins the National tier and medals at the World Championships.
- Untrained: doesn't get through the World heats.

## Round 3 fun

- 🎈 **Pool Party** (menu tile):
  - 🛝 **Water Slide:** a twisty tube. Steer ← → to stay in; take a fast turn without steering and you fly out in a ragdoll wipeout. You race 3 rivals' times.
  - 💍 **Ring Dive:** swim with the arrows, grab 10 rings off the pool floor in 35 s, and press Space to come up for air.
  - 🥊 **Noodle Joust:** best-of-5 on floats. Press ↑ to swing when the bar is full, and ↓ to dodge when the rival shows ❗. The loser tumbles into the pool.
  - 🐾 **Pet Race:** cheer your pet by tapping ↑ steadily. Tapping too fast makes it dizzy.
  - 🎊 **Party Mode:** 2–4 players take turns on one device through Slide, Ring Dive, Joust and Kickboard, scoring 3/2/1 points, then a podium.
  - 🎪 **Pet tricks** from the Locker.
- 🐙 **Kraken Boss** (Ocean Swim): race King Kraken. From ring 4 tentacles rise ahead of you (a hit slaps you to a slow crawl), and from ring 7 a whirlpool pulls you in.
- 🎴 **Sticker book:** 43 stickers (swimmers, animals, pets, judges, coach, power-ups).
  - Get them from gold medals and packs (40 coins each); 10% are shiny.
  - A full page pays 150 coins, and the whole book earns an achievement.
- 🌙 **Night races** (Quick Race toggle) with fireworks. Night and stadium meets have fireworks at the finish.
- **Glow-in-the-dark suits:** Glow Stripes and Neon Zigzag.
- **Ragdoll wipeouts:** in the slide, the Wild Race and the joust.
- **New achievements:** Kraken Tamer, Slide Pro, Ring Master, Noodle Knight, Sticker Star and Party Champion.

## Fun modes (round 2)

- 🎉 **Wild Race:** pool races with things to grab and dodge.
  - Power-ups: 🦈 shark fin (speed), 🫧 bubble shield and 🏄 wave rider.
  - Hazards to duck under: 🦆 rubber ducks, 🏐 beach balls, 🦩 flamingo floats, 💣 cannonball jumpers and 🌊 tidal waves.
- 🐬 **Animal Cup:** 5 races against a dolphin, turtle, penguin, shark and otter (Gemini art). Each star animal has a trick: the otter is a backstroke ace, the turtle never tires, the penguin rockets off the start, the shark finishes strong, and the dolphin stops to show off. Winning the final unlocks a secret pet.
- 🤸 **Diving:** a 3 m springboard, a 10 m platform and a cannonball splash contest.
  - Jump at the top of the bar, hold ↓ to tuck and flip, tap ← → to twist, and let go so you go in head-first.
  - Rip entries, pencil dives, belly flops and cannonballs all count.
  - Three Gemini judges (crab, seagull, walrus) give scores, multiplied by how hard the dive was.
- 💃 **Synchro Show:** a rhythm water dance in 3 routines with generated music. Your team copies your moves, and someone goes splat when you miss.
- 📅 **Daily challenges:** 3 a day, worth 40 coins each. Doing all 3 opens a 🎁 treasure chest with a prize wheel.
- 📸 **Photo finish:** close finishes go slow-motion, with a finish-line camera and the winning margin. There's confetti when you win.
- 😄 **Emotes:** keys 1–4 or the 😄 button. Rivals reply.
- 🐾 **Pets** follow you: Ducky, Inky the octopus, Twinkle the starfish, and a secret Baby Shelly.
- **New swimsuits:** Rubber Ducky, Shark Attack, Astronaut and Pizza Party.
- **Secret items:** the Champion Gold cap (win the Grand Final) and Rocket Goggles (land a 3½ somersault dive).
- 🏅 **20 achievements**, some secret, each paying coins.
- **New-look characters:** chibi swimmers with faces, hair under the cap, goggles, hands and feet, toon shading and an outline. They blink, idle, celebrate and look sad, and the results screen shows yours. Each rival's hair, skin and cap match their portrait.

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

## In-water feel (2026-12-06)
- js/swimfx.js adds the chase camera that shows your arms, a light shake and speed lines at top speed, splashes and sound on each pull, kick splashes, a speed-scaled wake, breath/underwater bubbles and the "nice rhythm" glow.
- The swimmer pose (world.js poseRig) has the arm recovery above the water, body roll, the head turn on breaths, the butterfly wave and the frog kick.

## Water park rides (2026-12-06)
- js/parkrides.js has the real slide channels (ridden in the park with steering, coins, speed and a splash landing), the Speed Drop tower, the diving boards and in-park cliff jump with tricks, the bucket rope, the rolling wave pool and the park/ride camera orbit.
- The camera: drag or right-drag to orbit, scroll or pinch to zoom, Q/R to turn. CAM_PLACES.park is set in parkrides.js, which loads after camfree.js.

## Quality round (2026-12-08)
- js/hudfix.js covers the phone layouts, the 💬 feedback button finding a free spot, pausing/freezing while #hwfbBox.on, the short first-race hint, the 🌊 HOLD glide button and the portrait tip.
- js/goals.js has the goals path card on the menu (save.goalsDone), 📈 My Times (save.times per event, an SVG chart) and the 👻 PB ghost in your lane (save.ghostBeat).

## Characters (3D models)

- **Body and animations:** swimmers use the **KayKit "Adventurers" character pack by Kay Lousberg** (CC0 / public domain). The skeleton and animations come from the "Rogue" model, trimmed to 15 clips (Idle, Walking, Running, Cheer, Sit, Jump and more) in `models/swimmer.glb`.
- **Heads:** the Knight and Mage heads are in `models/head_knight.glb` and `models/head_mage.glb` (about 50 KB each).
- **Swimwear and limbs:** the pack's clothes, sleeves and boots are hidden. A smooth swimsuit body with straps (pattern from the locker) and rounded arms, mitten hands, legs and feet are attached to the bones.
- **Added on top:** a fitted swim cap, goggles (up on the cap out of the water, over the eyes when swimming), a smile and cheeks.
- **Animation:** land poses play the pack's animations; the swim strokes, dives, flips and tucks aim the arm and leg bones in code.
- **Fallback:** if the model can't load, the older code-built chibi swimmer is used (add `?norig` to the URL to force it).
- **Size:** the models are about 0.8 MB in total.
- **Licence:** KayKit Character Pack: Adventurers 1.0 — Creative Commons Zero (CC0), www.kaylousberg.com.

## Files

- `index.html`: the page, layout, menus and HUD.
- `js/data.js`: strokes, rivals, career, shop and ocean courses (tuning lives here: `MEET_PACE`, `STROKE_PACE`, `vTarget`).
- `js/audio.js`: WebAudio sound effects (no sound files).
- `js/world.js`: the 3D pool, stands, crowd, scoreboard, ocean waves, sprites, swimmer model and poses, splashes and ripples.
- `js/people.js`: the instanced crowd (spectators and deck people).
- `js/season.js`, `js/house.js`, `js/meet2.js`: My Season, the walkable house, and the busy meet (clubs, swimmer pool, heats, check-in, gossip, points, awards).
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
