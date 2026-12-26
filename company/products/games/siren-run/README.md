# Siren Run

## Midnight Dash with friends · December 25, 2026

Choose **Race friends** from the title screen or a city drive. The host chooses any city, creates a private room and shares its six-character code. Friends enter the code in Race friends and choose Join race. Start with two to four drivers. The room shares a four-second countdown and ranks racers by gates cleared, then distance to the next gate. The server times the finish. Drift for nitro and take every gate. Each racer has a pursuing patrol. Staying within 6.5 metres for 0.55 seconds costs nitro, momentum and streak progress. The patrol then holds back for 4.5 seconds. Traffic follows 22 synchronized routes per round. Passing close recharges nitro while impacts slow the driver. Friends can pass through each other. Gate skips and personal ghosts remain solo features. The host can start a rematch once everyone has seen results.

Run corporate/check_midnight_dash.py with the corporate virtual environment to test the rooms. Keep COURSES in corporate/midnight_dash.py aligned with layout and dashCourse when streets change.

## Midnight Dash · December 25, 2026

Choose Explore 12 cities, pick a city and press B or Midnight Dash. Follow the mint route through the gates before time runs out. High-speed near misses and sustained drifts recharge nitro and increase the finish payout. A collision breaks your streak. Spend a streak of two or more with G or Skip gate to bypass one intermediate gate. R restarts and B quits. Your fastest run per city is saved locally as a purple ghost for the next race.

## Mission cities and the museum · December 21, 2026

Choose a city beside the mode on the title screen for jobs, races and solo challenges. Competitive hosts can choose the map in the lobby before Start or a rematch. Everyone receives the same city and junction coordinates. Chapter getaways use the story location automatically, including London for Northstar. All twelve chapters now have a four-gate relay. When changing streets, keep the gate coordinates in corporate/meridian.py aligned with the road graph.

In the Midnight Museum, inspect the harbor painting, wind the orrery and decipher the courier’s knocks. Each discovery illuminates a socket above the bookcase. Listen for a sliding shelf and look behind the compass. In co-op, the evidence and the archive opening are shared, so teammates can split up.

## City drives · December 20, 2026

Choose **Explore 12 cities** on the title screen. These solo districts use original, compressed street networks inspired by each chapter city. Campaign relays and multiplayer use the same layouts. Follow the mint line or click the destination to cycle through six sights per city. Discoveries save locally and pay $75 each, with $400 for the sixth.

Drive or walk with WASD or arrows. Shift boosts or sprints, Space drifts and Enter gets out or back in near the car. M opens the city map. Click a road to route to a junction. V changes camera, L changes lighting, R recovers the car and Esc opens the city picker during title-screen drives.

## Midnight Museum co-op · December 19, 2026
On the title screen choose **01 Museum · 1–4** (the gold **01 Museum** button stays solo, unchanged). Create a private room or join with a friend's ten-character invite: it is chapter 1 of the same Meridian room system as Northstar (`/api/siren/meridian/*`, `meridian.py`, chapter 1). The crew starts at the ORBIT door; press **E** to go in. Everyone sees each other walking in the museum. Any exhibit a teammate examines, the "connect the exhibits" step and the compass rings count for the whole crew (`m_clue`, `m_link`, `m_solve`, `m_take`). Taking the compass starts a crew vote, Inez or Seven (earliest connected seat breaks a tie). Then everyone drives the same four-gate relay as Northstar; any driver can take the next gate. Completing it marks the solo case done (`save.eclipse`) and pays $650 / $500 once, and the lead can take the crew straight on to **Northstar** together.

## World chapters · December 19, 2026

From the title, choose **03–12 World** and a destination. Create a private room for one to four investigators or enter a friend's invite. You can also continue from the end of Northstar. The first connected investigator can move the group to the next city from the completion screen or **Case**. The existing room code, team and notebook travel with you. New locations reset the local evidence board and votes.

Florence opens at Piazza del Sole. Find the gold circles, search the chest, then approach the central doorway and press **E** to move on. Each destination has three linked 3D spaces. Collect the assigned reports and publish them to your team. The final location has two locks, an artifact and a vote. Florence, Venice, Cairo, Vienna and Tokyo also have team getaways on the shared Siren Run street grid.

Choose any chapter directly for a replay. The host's saved case history seeds earlier choices. A short restoration record lets a new group attempt the final puzzle. Geneva has five outcomes determined by the vote, trust and evidence. New completions award cash and XP once per chapter per browser. The collection shows the active case history. Replaying a chapter can change the saved decision for future rooms.
## The Meridian Conspiracy · Northstar Express · December 18, 2026

Choose **02 Northstar** to host or enter the ten-character invite shown on a friend's screen. Use one browser profile per investigator. You can play solo, start from a duplicate ticket, or carry your museum contact forward. Invite friends before taking the shutter. **Resume** uses a private credential on the original browser. Hosting another room replaces that browser's saved seat.

Walk to a gold marker with WASD or the arrow keys. Use E or tap the prompt. Walk through the cars using the end doors. Open **Case** for your role, private reports, shared notebook and draggable board. Tap two published cards to draw or remove a connection. The team must publish both reports for each vault lock. The optional rubbing changes what you learn. The crew vote uses the earliest active seat to resolve a tie.

**Talk** is room text. **Mic off** offers opt-in team audio relayed through the room server between consenting peers. Audio frames are briefly buffered in memory. Use trusted rooms and headphones. A dropped seat's field work is reassigned after 22 seconds. The room, chat, evidence and notebook live in server memory for up to two hours of inactivity or until the server restarts. The completed chapter, first payout, contact and collectible are local to each browser. Investigators share the four relay gates and can repair a nearby player on foot from Case. Traffic and patrols are simulated locally.

The telescope report uses NASA’s [Jupiter Moons](https://science.nasa.gov/jupiter/jupiter-moons/). Guilds, dispatches and the memory technology are fictional.
## The Eclipse Conspiracy · December 18, 2026

Choose **Story** to start or resume Chapter 1, *The Midnight Museum*. Follow the mint beam to the marked Orbit door. Stop and press Enter to step out. Use E by the door and near the lit exhibit markers. Drag the view or hold Q or R to look around. Open the Journal to compare clues, then operate the rings at the central display.

The choice of contact sets the getaway route, starting vehicle, payout and final transmission. Follow four mint gates before the countdown ends. The case remembers clues, the handoff and the first completion in the existing local save. A failed escape restarts from the handoff. After completion, Story opens the case archive and the recovered compass appears at owned properties. The next chapter is teased in the ending.

## City adventures · December 16, 2026

Pick a solo mode above **Drive**. Classic jobs remain the default. Free Roam leaves the clock off. Endless Chase pays every 30 seconds. Getaway Challenge and Scooter Madness give you 100 seconds for five gates. In Treasure Hunt, collect the five markers on foot. Vehicle Survival starts with a damaged car and restores health at each gate. Stunt Master alternates jumps and drifts. City Explorer guides you to the 16 types of gold rings. Reload to return to the mode selector.

Pink markers signal temporary street events. Purple minimap dots mark owned properties. Walk behind the entry point on the left in garages or residences and press **E** at the property desk. Apartments cost $300 and garages cost $450. A furniture and lighting package costs $85. A personal garage displays one selected car from the collection. Swapping cars also changes the car parked outside. Progress is stored in the current browser profile.

Walk up to mint floor markers and press **E** or tap the prompt. In timing games, hit the center bars. **Esc** cancels the current choice or exits the room. Try the hotel lift, Nova food court, Orbit office terminals, Metro express, or the loose panel in Freight. Press **Space** to jump onto the glowing terrace pads. Metro travel leaves your car at the departure station.

## Walk-in interiors · December 15, 2026

In solo play, stop and press **Enter** to get out. Look for a teal strip at the doorway or a teal dot on the minimap. Walk up and press **E** or tap the entry prompt. Dismount scooters first.

Rooms open in first person. Walk with WASD or the arrows, drag to look around, or hold Q and R to turn left and right respectively. V switches to an over-the-shoulder camera that moves to eye level in tight spaces. On phones, use the movement buttons and swipe the scene to look around.

Collect the gold ring for $50 once per location type. There are 16 types, and multiple doors can share one type. The outdoor simulation pauses while you explore. Walk through the glowing EXIT, use the Exit button or press Esc to return to the same street.

## Night Shift · December 14, 2026

Choose **90s Pursuit** for a rolling start with a passenger and police already in pursuit. Survive until the hideout opens, then follow the green arrow to collect the job payout and a $500 bonus. **Drive** starts at the garage with regular jobs and free exploration.

New drivers start in the black Noir GT. Existing drivers keep their current selection and can switch to the free coupe in the garage. The Ridge pickup costs $2,100. Wrenches and garage service refill fuel. Reserve power keeps the car moving at reduced speed. On foot, face a low barrier and press J to vault.

Open **Graphics & audio** on the title screen to set effects and music volume separately. Low disables planar reflections and shadows. Medium, High and Ultra increase reflection resolution and the display pixel ratio cap. Night and rain hold while the menu is open, then the weather and clock resume when you play.

**On hardywu.com at /play/siren/** (Barbara, 2026-12-03: "post on website"; it was local only before). Served from this folder by server.py like the other hosted games, so use relative paths only.

An original cartoon getaway-driving game (inspired by the kind of play in police-chase games, but our own name, town, cars, characters and look):
pick up a masked bandit (cartoon people since 2026-12-07; they were raccoons before) at the 🟡 yellow light, the police come after you (★ heat goes up over time and with crashes), lose them — break their line of sight, take alleys, jump ramps — and drive into the 🟢 hideout when no police car is watching to get paid. If police box you in while you're stopped (or your car breaks down) you're busted and that bandit's loot is gone. Spend cash in the 🔧 Garage on 14 cars, from Pip the $400 bubble car to Skyglide the $16,000 hover car (also Scoop the ice-cream van, Zippy, Dash, Bulldog that shoves police, Mudlark the rally car that keeps its grip in rain, Thunder, Duke the getaway limo, Brute the monster truck, Hot Rod, Viper, Comet), plus the free gold Starlight for finding all 20 gold stars. Some cars and gadgets need a rank first. Upgrades (engine, tyres, armour, nitro), gadgets and free paint colours too. Saved in the browser (localStorage `sirenrun.save`).

## On foot, rentals, outfits and toy guns · December 7–14, 2026
When your car breaks down (or you stop and press **Enter** / 🚪 to hop out) you carry on **on foot**. A smoke cloud gives you a head start, and police officers jump out of their cars to chase you. They grab you if they stay right next to you for 3 seconds.

- **Moves:** Shift sprints, Space dives, J hops or vaults, E does whatever is in front of you.
- **Get your car back:** pay a 🔧 garage (5 around town), call a 📞 tow truck (T), or pick up 2 🔧 wrenches and fix it yourself. You can also borrow a parked or passing car.
- **Hide:** 154 hiding spots in 13 kinds (bins, bushes, phone boxes, manholes that pop you out somewhere else…) and 33 places to hide a car (car washes, barns, under bridges). An officer who saw you go in will open the door.
- **On-foot jobs:** grab a package, pickpocket a briefcase, sneak in a back door. Rob a 🏧 for quick cash (the alarm rings).
- **Rides:** skateboards, pogo sticks, scooters, shopping carts and a farm horse to hop on; bike racks with bikes, e-bikes and e-scooters to steal or buy.
- **Rental bikes and scooters** stand around town with **auto-pay**. Pay and ride clean, or ride off without paying: the alarm rings, +1 ★ and police come faster. Extras: a 🎟️ $40 day pass (every rental free that run), 🎁 golden free rides, 🅿️ rental parking (+$3 back for a paid ride parked there), real battery levels, and a ⭐ $10 good-rider bonus for every 3 paid rides in a row.
- **🛒 Street gear stall** (pink dot on the map, press E there). Cartoon gear that only stuns or slows the police, used with **Q** and switched with **X**: water blaster, net launcher, foam glue gun, banana peels, stink bomb, disguise hat, roller skates (keep forever), cardboard box, EMP keychain.
- **Toy guns** at the same stall: 🔫 paintball pistol (12 shots, $70), 🎯 foam dart rifle (10, $90), 🫧 bubble blaster (6 shots of 3 bubbles, $110). The runner holds the chosen gun; hits stun officers for 3–5 s and stall police cars. Hitting police starts a 1 ★ chase if none is going.
- **👕 Outfits for the runner**, also at the stall: Classic robber and Skater kid (free), Getaway granny, Runaway chef, Tin robot, Space cadet, Banana suit, Dino onesie, Bedsheet ghost, and a dad-and-son pair with a special move on **V** (12 s wait between uses):
  - 🛋️ **Couch Dad**: bathrobe, curly hair and beard, fluffy slippers, TV remote. **Nap**: he lies down for 3 s and officers close by nod off for 4 s.
  - 😜 **Prank Kid**: backwards cap, purple hoodie, freckles, slingshot. **Raspberry**: officers nearby stamp their feet for 2½ s.
- Outfits and toy guns are solo only for now; friends online don't see your outfit.

## 🌐 Online chase (2026-12-06)
Cops and robbers with friends, from the title screen. Quick play or a private room (4-letter code / `?room=CODE`), host starts. Robbers (own car) grab 💰 cash bags and try to last 3 minutes; police bust a robber by staying within 9 m for 2 s; busted robbers join the police. Empty places up to 6 cars are computer cars run by the host's browser. Server side: `/api/siren/...` in corporate/server.py (memory only; it decides busts, cash, clock, winner). Client: the "ONLINE CHASE" block near the end of game.js (`net`, `netUpdate`, `netBots`, `netPanel`); `update()` hands over to `netUpdate` while a round is live. Test hook: `__sr.net`.
Round 2 (2026-12-06): modes (Classic / Heist / Infection / Last robber standing), 🎁 power-ups, jail + jailbreak, heist vault, combo points, awards, rematch with sides swapped, emotes, lobby colours, countdown fly-in, BUSTED! replay. Smarter computer police live in `netKnow` (what police can see), `netRoles` (tail / cut / flank / box / guard / search), `netCopGoal`, `netDrive` (wall and car avoidance) and send radio lines through the host's tick.

## The chase (2026-12-02)
- **More police as the stars go up:** 1★ patrol cars · 2★ fast interceptors · 3★ ramming SUVs and 🚧 roadblocks (two parked police cars + a barrier across a crossing ahead; squeeze past the cones or smash through — the parked cars wake up when you're close) · 4★ spike strips laid ahead (💥 flat tyres: slower and wobbly until a 🔧 wrench or the garage) and a big armoured van · 5★ a 🚁 helicopter whose searchlight finds you unless you're under cover.
- **Hiding:** the highway tunnel (north edge), the covered parking garage (middle of town) and the park trees hide you from the helicopter; inside the tunnel/garage police outside can't see you. Stay out of sight 6 s and you "lose them" (−1★, police go back to searching). The 🎨 paint shop gives your car a new colour and wipes the chase (costs $60 per star, only when nobody can see you).
- **Jobs:** normal · 👯 two bandits on one trip (×1.6) · 🔥 hot loot (beat the timer for ×1.6) · 💎 rare big heist (stop at the armoured truck to crack it: ×3 and instant 3★).
- **Tricks pay:** 🌀 drifts, 🛫 big air, 💨 near misses, 🦶 squashes. While you carry a bandit the money goes into the loot bag (lost if busted).
- **Road pickups:** 💰 cash bags, ⚡ nitro cans, 🔧 wrenches (repair + fix flat tyres).
- **Town:** 36 town cars (sedans, taxis, buses, delivery vans, ice-cream vans…) that stop at traffic lights on the inner crossings, honk when you block them and jump aside when you come at them fast. Dents and smoke show damage. H = horn.

## 2026-12-03 round
- **Bigger town:** 12×12 blocks (was 8×8) in districts: glass-tower downtown, docks with container stacks and gantry cranes, factories with smoking chimneys and tanks, a suburb of little houses with hump-back streets you can launch off, a covered warehouse (another hiding spot). Outside the highway a **desert loop road** with cacti, fields, a windmill and a **barn hideout**, crossing the **bay** east of town on three bridges (the middle one has tall towers). Drive into the bay and you splash and get put back on shore.
- **Speed:** all fixed scenery is merged into one mesh per material per 128 m chunk; far chunks, far props and far town cars are hidden. Traffic lights are two instanced meshes.
- **Gadgets** (garage, keys 1–4 or the buttons at the bottom): 🛢️ oil slick (police spin out), 💨 smoke screen (police can't see through it), 📌 spike drop (police get flat tyres and spin), 🔵 EMP (stalls police within 50 m for 3 s). Each has a cooldown shown on its button.
- **Day and night:** a 5-minute day with sunset, night (lit windows, lamp pools, headlight beams; police see less far) and rain now and then (slippery roads, shiny streets, rain streaks; police see a bit less).
- **New jobs:** ⭕ checkpoint getaway (drive through 5 rings in time for double loot), 🎬 stunt jobs (jump 18–20 m off a marked plaza ramp, or smash 4 billboards in 75 s), 🎩 VIP bandits (×2.2 loot, start at 2★, stars rise twice as fast).
- **New police:** 🏍️ motorbikes from 2★ (fast, fall over when you hit them) and a 🐕 K-9 van that sniffs your trail for ~14 s after you lose them (if it gets within 22 m you're found).
- **⭐ 20 hidden gold stars** (6 float over plaza ramps — jump for them; alleys, ponds, hideout yards, the parking garage, the warehouse, the docks, the tunnel, the barn, the big bridge). All 20 unlock the Starlight car.
- **Rank & XP** (jobs, tricks, stars, wrecking police) with titles from Rookie to Living Legend; ranks unlock gadgets and some cars. **🏆 Progress panel** (P): rank, stars, stats (fastest delivery, longest chase, longest jump, police wrecked…) and 16 achievements with pop-up toasts.

## 2026-12-03 round 3 ("keep adding ideas")
- **Smarter police:** they follow a road map of the town *and* the desert loop (shortest way), go round the bay by the bridges, and re-route when the drawbridge is up — no more beelining across the sand.
- **Train:** a railway west of town, between the highway and the desert loop, with 3 level crossings (barrier arms, flashing lights, bells). Police stop at a closed crossing; you can dash across in front of the train (🚂 bonus) — but it hurts if it hits you. **Drawbridge:** the middle bay bridge rises every ~1.5 min (warning lights); half-up it's a jump, fully up it's closed and police re-route.
- **Shortcuts:** the covered **storm drain** straight through a row of blocks (also a hiding spot), wooden **fences** you can smash across alleys and the drain, and a **rooftop run** downtown (ramp up, jump three roofs over two streets, ramp down; needs ~100 km/h).
- **Street races** at three chequered flags (Harbour Sprint, Factory Dash, Desert Loop): 3 AI racers, 8 rings, $700/$300/$120. **Speed cameras** (6, pay for every km/h over 90) and **drift zones** (4 big orange rings) that score.
- **🦨 Skunk Gang** rivals turn up sometimes while you carry a bandit: get close twice and they snatch half the loot — ram them to get it back.
- **🪝 Tow truck** from 4★ hooks you from behind (nitro snaps the cable); at 5★ a named **👮 boss car** joins — lose the police with it chasing and you get $500.
- **✨ Custom shop** in the garage: spoiler, neon underglow (5 colours), racing stripes, rims, horns (trumpet, duck, tune, train). Pay once per part per car, switch freely after.
- **📻 Radio** (N or the 📻 button): Siren FM (chase), Chill 88.4, Retro 8-bit — all made in code; a DJ news line at 3★+. (R stays "reset car".)
- **📅 Daily challenges:** 3 a day picked from 15, new every date, with cash rewards; shown in the 🏆 panel.
- **Weather:** fog (police see much less) and snow (white ground and trees, slippery; the Mudlark rally car keeps its grip) as well as rain. 5 new achievements (21 total).

## 2026-12-03 controls
- **🎮 Controls panel** (🎮 button on the title screen and in the top bar, or K; Esc closes): every action grouped as Driving / Gadgets / Other with key-cap pictures. Click a key, press a new one; two keys per action; saved in the browser (`sirenrun.keys`); "Reset to default". If the key was already used, a yellow warning says which action lost it (and if that action now has no key). H stays the horn, so the panel is on K.
- **Game controller** (standard layout): left stick steers (up/down drive/brake), RT or A drive, LT brake, B or RB drift, X nitro, Y look back, LB horn, D-pad gadgets 1–4, Back reset, Start starts the game / opens the panel, stick clicks = radio / progress. A "Controller connected" toast pops up, and the panel lists the buttons.
- **First-time hint card** with the main controls (keyboard or phone version) the first time you press Drive.
- **Phones:** choose ◀ ▶ buttons or a 🕹️ left/right joystick in the panel (saved).
- Letters and digits are read by keyboard position, so Shift (nitro) + 1 still fires gadget 1.

## How to play it on this Mac
Double-click `index.html` (it opens in the browser straight from the file — no server needed; the 3D billboard pictures only appear when served over http, the drawn ones show instead). Or from this folder: `python3 -m http.server 8765` and open http://localhost:8765/.

Keys (all can be changed in 🎮 Controls): ↑/W drive · ↓/S brake & reverse · ←→ steer · Space drift · Shift nitro · 1–4 gadgets · N radio · B look back · R reset · G garage · P progress · H horn · M mute · K controls. Game controllers work too. Phones/tablets get on-screen buttons.

Looks: Cozy (sunny pastel clay town) and Space (neon night town), picked from the same `hw_theme` setting as hardywu.com; the 🚀/☕ button switches live.

## Files
- `index.html` — page, HUD, menus, touch buttons, styles for both looks
- `game.js` — everything else (Three.js town built in code, driving physics, police and traffic AI, sounds made in code, minimap, garage)
- `three.min.js` — local copy (r158) so it works offline
- `cover_cozy.jpg`, `cover_space.jpg` — Gemini covers (1280×720): the title-screen background and the Games-page card
- `art/` — Gemini pictures (2026-12-03): `cars/<id>.webp` garage portraits, `ad_*.jpg` made-up adverts (rooftop billboards + stunt boards), `bandit*.webp` job portraits, `police.webp` busted badge, `gad_*.webp` gadget icons. Every one has a fallback (emoji / drawn texture) if it fails to load. Prompts are in `art/prompts.json` (file, prompt, aspect); made with company/products/games/elementum/tools/gemini_image.py (gemini-3-pro-image), cut out on #00FF00.
- `art/tex/` — Gemini painted surfaces for the Cozy look (2026-12-05): grass, park grass, sand, asphalt (lane lines are drawn on top in code), stone paving (sidewalks + plazas), water (slowly drifts), roof gravel, house shingles, tree leaves, `facade.jpg` (plaster + a shuttered window with a flower box, window lined up with the night-glow windows) and `office.jpg` (downtown towers). `cozyArt()` in game.js swaps each one in only after it loads; flat ground uses world-space UVs (`WUV`, one picture every few metres) so blocks line up. Space keeps its neon look. Snow on painted ground is shown with a little white glow (colour can't go whiter than the picture).
- Test hook for automatic tests: `window.__sr` (also `newJob(type)`, `spawnCop(type)`, `placeRoadblock()`, `placeSpikes()`, `heli`, `pickups`, `traffic`, `lights`…; 2026-12-03: `useGadget(k)`, `giveGadgets()`, `setDay(t)`, `setRain(v)`, `stars`, `addXP(n)`, `spawnK9()`, `openProg()`, `setStuntRamp(r)`, `BAY`; round 3: `setWeather(type,v)`, `TRAIN`, `CROSS`, `setDB(phase,ang)`, `startRace(i)`, `spawnRival()`, `spawnBoss()`, `hooked`, `modsOf(id)`, `setRadio(i)`, `daily()`, `stat(k,v,max)`, `routeTo`, `GN`, `ROOFS`). `window.__srR()` gives draw calls and triangles for speed checks.
