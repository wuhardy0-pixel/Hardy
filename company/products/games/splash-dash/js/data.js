"use strict";
// Splash Dash — game data: strokes, rivals, career, shop, ocean courses.

// One "beat" is the time between two notes when you swim perfectly.
// vTarget is the speed (metres a second) a perfect swimmer with no upgrades reaches.
const STROKES = {
  free:   { name: "Freestyle",    emoji: "🏊", beat: 0.42, pattern: ["L", "R"], breathEvery: 3, cost: 1.0, vTarget: 1.75,
            tip: "Left, right, left, right. Breathe when the bubble comes (every 3 strokes)." },
  back:   { name: "Backstroke",   emoji: "🙃", beat: 0.50, pattern: ["L", "R"], breathEvery: 0, cost: 0.9, vTarget: 1.62,
            tip: "Left, right on your back. Your face is out of the water, so no breathing — just keep a steady beat." },
  breast: { name: "Breaststroke", emoji: "🐸", beat: 0.45, pattern: ["LR", "B"], breathEvery: 0, cost: 0.95, vTarget: 1.42,
            tip: "Pull with BOTH arms together, then breathe-and-kick. Both, breathe, both, breathe." },
  fly:    { name: "Butterfly",    emoji: "🦋", beat: 0.55, pattern: ["LR"], breathEvery: 2, cost: 1.55, vTarget: 1.60,
            tip: "Both arms together every beat. Breathe every 2 strokes. Fast, but it tires you out!" }
};
const DRAG = 0.75, PUSH = 0.55;            // speed physics: one stroke pushes PUSH × power; water slows you by DRAG
for (const k in STROKES) { const s = STROKES[k]; s.power = s.vTarget * DRAG * s.beat / PUSH; }

// Rivals. pers: rocket = fast start then tires, closer = strong finish, steady, wild = up and down, turner = great turns
const RIVALS = {
  marlo: { name: "Marlo Finch",  cap: 0xe8453c, pers: "rocket", line: "Watch my dive!" },
  pippa: { name: "Pippa Reed",   cap: 0xffd23a, pers: "steady", line: "Slow and steady." },
  otto:  { name: "Otto Wave",    cap: 0x2f5fd8, pers: "closer", line: "See you at the wall." },
  zara:  { name: "Zara Splash",  cap: 0x9a5ae0, pers: "turner", line: "My turns are magic." },
  benny: { name: "Benny Bubbles",cap: 0x8ee04a, pers: "wild",   line: "Bloop bloop!" },
  kai:   { name: "Kai Tidewell", cap: 0x22b8b0, pers: "steady", line: "Ride the wave." },
  nori:  { name: "Nori Quinn",   cap: 0x22242c, pers: "rocket", line: "Lightning start." },
  luca:  { name: "Luca Ripple",  cap: 0xff8a2a, pers: "closer", line: "I save the best for last." },
  ivy:   { name: "Ivy Moss",     cap: 0x4aa050, pers: "wild",   line: "Hee hee!" },
  dex:   { name: "Dex Coral",    cap: 0xff7a8a, pers: "turner", line: "Flip, push, fly." },
  sunny: { name: "Sunny Park",   cap: 0xffc83a, pers: "steady", line: "Good luck!" },
  tomo:  { name: "Tomo Gale",    cap: 0xd4a62a, pers: "closer", line: "The champion is waiting." }
};
const PERS = {
  rocket: { name: "Fast starter", tip: "Flies off the blocks, then gets tired." },
  closer: { name: "Strong finisher", tip: "Starts slowly, then speeds up at the end." },
  steady: { name: "Steady", tip: "Same speed all the way." },
  wild:   { name: "Unpredictable", tip: "Speeds up and slows down at random." },
  turner: { name: "Turn expert", tip: "Gains a lot at every wall." }
};
const TEAM = [
  { id: "mia", name: "Mia", cap: 0x5ab8ff },
  { id: "leo", name: "Leo", cap: 0xf4f4f8 },
  { id: "ava", name: "Ava", cap: 0xe03aa8 }
];

// Ocean courses. currents: [x, z, radius, dirX, dirZ, strength]
const OCEANS = {
  coral: { name: "Coral Cove",  rings: 8,  jellies: 6,  turn: 30, seed: 11, currents: 0, waves: 0.18, tip: "Calm water, a few jellyfish. Find the rings!" },
  kelp:  { name: "Kelp Bay",    rings: 9,  jellies: 10, turn: 40, seed: 23, currents: 4, waves: 0.25, tip: "Currents push you around — use the helpful ones." },
  storm: { name: "Storm Point", rings: 10, jellies: 16, turn: 45, seed: 37, currents: 6, waves: 0.42, tip: "Big waves, lots of jellyfish, strong currents." }
};

// Career: 8 meets, 2 events each. kind: pool (laps = stroke for each 25 m length), relay, ocean.
const MEETS = [
  { name: "Puddle Park Pool", venue: 0 },
  { name: "Willow Town Gala", venue: 0 },
  { name: "County Cup", venue: 1 },
  { name: "Seaside Open", venue: 1 },
  { name: "Regional Champs", venue: 2 },
  { name: "National Trials", venue: 2 },
  { name: "Island Classic", venue: 1 },
  { name: "Grand Championship", venue: 2 }
];
const L = (s, n) => Array(n).fill(s);
const CAREER = [
  { id: "c1",  meet: 0, kind: "pool",  title: "50 m Freestyle",   laps: L("free", 2),   rivals: ["pippa", "benny", "sunny", "kai", "ivy"] },
  { id: "c2",  meet: 0, kind: "pool",  title: "50 m Backstroke",  laps: L("back", 2),   rivals: ["marlo", "pippa", "benny", "sunny", "kai"] },
  { id: "c3",  meet: 1, kind: "pool",  title: "50 m Breaststroke",laps: L("breast", 2), rivals: ["otto", "ivy", "benny", "sunny", "kai"] },
  { id: "c4",  meet: 1, kind: "ocean", title: "Coral Cove Swim",  ocean: "coral",       rivals: ["marlo", "pippa", "kai"] },
  { id: "c5",  meet: 2, kind: "pool",  title: "50 m Butterfly",   laps: L("fly", 2),    rivals: ["zara", "otto", "marlo", "ivy", "pippa"] },
  { id: "c6",  meet: 2, kind: "relay", title: "4×25 m Medley Relay", laps: ["back", "breast", "fly", "free"], rivals: ["zara", "otto", "marlo", "benny", "kai"] },
  { id: "c7",  meet: 3, kind: "pool",  title: "100 m Freestyle",  laps: L("free", 4),   rivals: ["dex", "zara", "otto", "kai", "luca"] },
  { id: "c8",  meet: 3, kind: "ocean", title: "Kelp Bay Swim",    ocean: "kelp",        rivals: ["dex", "luca", "zara"] },
  { id: "c9",  meet: 4, kind: "pool",  title: "100 m Backstroke", laps: L("back", 4),   rivals: ["nori", "dex", "luca", "zara", "sunny"] },
  { id: "c10", meet: 4, kind: "pool",  title: "100 m Breaststroke", laps: L("breast", 4), rivals: ["nori", "luca", "dex", "otto", "pippa"] },
  { id: "c11", meet: 5, kind: "pool",  title: "100 m Butterfly",  laps: L("fly", 4),    rivals: ["nori", "luca", "dex", "zara", "marlo"] },
  { id: "c12", meet: 5, kind: "relay", title: "4×25 m Free Relay", laps: L("free", 4),  rivals: ["nori", "luca", "dex", "zara", "otto"] },
  { id: "c13", meet: 6, kind: "ocean", title: "Storm Point Swim", ocean: "storm",       rivals: ["nori", "luca", "dex"] },
  { id: "c14", meet: 6, kind: "pool",  title: "100 m Individual Medley", laps: ["fly", "back", "breast", "free"], rivals: ["nori", "luca", "dex", "zara", "kai"] },
  { id: "c15", meet: 7, kind: "relay", title: "Final: Medley Relay", laps: ["back", "breast", "fly", "free"], rivals: ["tomo", "nori", "luca", "dex", "zara"] },
  { id: "c16", meet: 7, kind: "pool",  title: "Grand Final: 100 m Free", laps: L("free", 4), rivals: ["tomo", "nori", "luca", "dex", "zara"] }
];
// rival pace (m/s, freestyle) for each meet; each stroke scales it
const MEET_PACE = [1.35, 1.48, 1.6, 1.72, 1.83, 1.93, 2.02, 2.1];
const STROKE_PACE = { free: 1, back: 0.925, breast: 0.81, fly: 0.93 };
const PRIZE = [60, 35, 20, 8];   // coins for 1st, 2nd, 3rd, other (× meet bonus)

// Locker. bonus: spd = faster strokes, sta = less tiring, tec = bigger timing window
const SHOP = {
  suit: [
    { id: "navy",    name: "Classic Navy",   cost: 0,   c1: 0x24346e, c2: 0x3a5ab0, pat: "solid" },
    { id: "sunset",  name: "Sunset Stripes", cost: 80,  c1: 0xff7a4a, c2: 0xffd23a, pat: "stripes", spd: 0.01 },
    { id: "rainbow", name: "Rainbow Ripple", cost: 150, c1: 0xff5a8a, c2: 0x5ad0ff, pat: "rainbow", spd: 0.02 },
    { id: "shark",   name: "Shark Skin",     cost: 250, c1: 0x6a7a8a, c2: 0x9aaaba, pat: "scales",  spd: 0.04 },
    { id: "lava",    name: "Lava Flow",      cost: 320, c1: 0x22181c, c2: 0xff6a1a, pat: "cracks",  spd: 0.05 },
    { id: "star",    name: "Starlight",      cost: 420, c1: 0x3a1a6a, c2: 0xfff0a0, pat: "dots",    spd: 0.06 }
  ],
  cap: [
    { id: "white",  name: "Plain White",   cost: 0,   c1: 0xf6f6fa, c2: 0xdcdce6, pat: "solid" },
    { id: "lemon",  name: "Lemon",         cost: 40,  c1: 0xffe14a, c2: 0x8ad04a, pat: "dots",    sta: 0.02 },
    { id: "duck",   name: "Rubber Duck",   cost: 120, c1: 0xffd83a, c2: 0xff8a1a, pat: "duck",    sta: 0.05 },
    { id: "melon",  name: "Watermelon",    cost: 90,  c1: 0xff4a5a, c2: 0x3ab04a, pat: "melon",   sta: 0.04 },
    { id: "galaxy", name: "Galaxy",        cost: 220, c1: 0x3a2a8a, c2: 0xff8af0, pat: "dots",    sta: 0.08 }
  ],
  gog: [
    { id: "basic",  name: "Basic Clear",   cost: 0,   c1: 0xbfe8ff, c2: 0x2a6ad8 },
    { id: "heart",  name: "Heart Lenses",  cost: 70,  c1: 0xff6aa8, c2: 0xff3a8a, tec: 0.03 },
    { id: "mirror", name: "Mirror Racer",  cost: 100, c1: 0x8ab8ff, c2: 0x2a3a5a, tec: 0.06 },
    { id: "pro",    name: "Pro Gold",      cost: 260, c1: 0xff9a2a, c2: 0xd4a62a, tec: 0.12 }
  ]
};
const SHOP_CATS = [["suit", "👙 Swimsuits"], ["cap", "🧢 Caps"], ["gog", "🥽 Goggles"]];

const STATS = {
  spd: { name: "Speed",     emoji: "💨", train: "Sprint 15 m",   tip: "Each stroke pushes you further." },
  sta: { name: "Stamina",   emoji: "❤️", train: "Kickboard Blast", tip: "You tire out more slowly." },
  tec: { name: "Technique", emoji: "🎯", train: "Tempo Drill",   tip: "Bigger PERFECT window and better turns." }
};

// ---------------- round 2: fun stuff ----------------
// Animal Cup rivals. pers: turtle = slow start, never tires; tricky = fastest but stops to show off tricks
const ANIMALS = {
  otter:   { name: "Ollie the Otter",   emoji: "🦦", cap: 0xff8ab8, pers: "otter",  line: "I was born doing backstroke!", tip: "Super fast on its back." },
  turtle:  { name: "Shelly the Turtle", emoji: "🐢", cap: 0x5ab04a, pers: "turtle", line: "Slow and steady…", tip: "Starts slow, never gets tired." },
  penguin: { name: "Pingo the Penguin", emoji: "🐧", cap: 0x2f5fd8, pers: "rocket", line: "Wheee!", tip: "Rockets off the start." },
  shark:   { name: "Chomp the Shark",   emoji: "🦈", cap: 0xffd23a, pers: "closer", line: "Nom nom… I mean, good luck!", tip: "Gets faster and faster." },
  dolphin: { name: "Flip the Dolphin",  emoji: "🐬", cap: 0xe8453c, pers: "tricky", line: "Watch this trick!", tip: "The fastest — but stops to show off." }
};
const CUP = [
  { id: "a1", title: "Otter Splash · 50 m Backstroke",  laps: L("back", 2),   star: "otter",   meet: 1 },
  { id: "a2", title: "Turtle Trek · 100 m Breaststroke", laps: L("breast", 4), star: "turtle",  meet: 2 },
  { id: "a3", title: "Penguin Dash · 50 m Butterfly",   laps: L("fly", 2),    star: "penguin", meet: 3 },
  { id: "a4", title: "Shark Sprint · 100 m Freestyle",  laps: L("free", 4),   star: "shark",   meet: 4 },
  { id: "a5", title: "Dolphin Final · 100 m Medley",    laps: ["fly", "back", "breast", "free"], star: "dolphin", meet: 5 }
];
// Wild Race pickups and hazards
const WILD = {
  fin:      { emoji: "🦈", name: "Shark Fin",   good: true,  tip: "Zoom! Extra speed for 3 seconds" },
  shield:   { emoji: "🫧", name: "Bubble Shield", good: true, tip: "Bounces off the next thing that hits you" },
  wave:     { emoji: "🏄", name: "Wave Rider",  good: true,  tip: "Surf a wave for 3 seconds" },
  duck:     { emoji: "🦆", name: "Rubber Duck", good: false },
  ball:     { emoji: "🏐", name: "Beach Ball",  good: false },
  flamingo: { emoji: "🦩", name: "Flamingo Float", good: false }
};
// more locker items (secret ones are won, not bought)
SHOP.suit.push(
  { id: "duck",   name: "Rubber Ducky", cost: 180, c1: 0xffd83a, c2: 0xff8a1a, pat: "duckSuit", silly: true },
  { id: "sharky", name: "Shark Attack", cost: 220, c1: 0x7a8a9a, c2: 0xffffff, pat: "sharkSuit", silly: true, spd: 0.02 },
  { id: "astro",  name: "Astronaut",    cost: 260, c1: 0xf4f4f8, c2: 0x2f5fd8, pat: "astro", silly: true, sta: 0.02 },
  { id: "pizza",  name: "Pizza Party",  cost: 150, c1: 0xffc84a, c2: 0xd8402a, pat: "pizza", silly: true });
SHOP.cap.push({ id: "gold", name: "Champion Gold", cost: 0, secret: "Win the Grand Final", c1: 0xf2c43a, c2: 0xfff0a0, pat: "dots", sta: 0.1, spd: 0.02 });
SHOP.gog.push({ id: "rocket", name: "Rocket Goggles", cost: 0, secret: "Land a 3½ somersault dive", c1: 0xff5a3a, c2: 0xd8202a, tec: 0.15 });
SHOP.pet = [
  { id: "none",   name: "No pet",        cost: 0 },
  { id: "duck",   name: "Ducky",         cost: 60 },
  { id: "octo",   name: "Inky the Octopus", cost: 140 },
  { id: "star",   name: "Twinkle Starfish", cost: 160 },
  { id: "turtle", name: "Baby Shelly",   cost: 0, secret: "Win the Animal Cup" }
];
SHOP_CATS.push(["pet", "🐾 Pets"]);
const ACHS = [
  { id: "first_win", name: "First Gold", tip: "Win any race", coins: 30 },
  { id: "all_strokes", name: "Four-Stroke Star", tip: "Win a race in every stroke", coins: 80 },
  { id: "flow", name: "In the Flow", tip: "Fill the FLOW bar to the top", coins: 30 },
  { id: "lightning", name: "Lightning Start", tip: "React to the beep in under 0.15 s", coins: 40 },
  { id: "turns3", name: "Flip Master", tip: "3 perfect turns in one race", coins: 40 },
  { id: "shells_all", name: "Shell Collector", tip: "Collect every shell on an ocean course", coins: 60 },
  { id: "dolphin3", name: "Dolphin Friend", tip: "Get 3 dolphin boosts in one ocean swim", coins: 50 },
  { id: "wild_win", name: "Party Animal", tip: "Win a Wild Race", coins: 50 },
  { id: "no_bonk", name: "Untouchable", tip: "Win a Wild Race without one bonk", coins: 80 },
  { id: "beat_dolphin", name: "Faster than Flip", tip: "Beat Flip the Dolphin", coins: 60 },
  { id: "cup", name: "Animal Cup Champion", tip: "Win the Dolphin Final (unlocks a secret pet)", coins: 150 },
  { id: "rip", name: "Rip Entry", tip: "A perfect, splash-free dive", coins: 40 },
  { id: "belly", name: "Ouch!", tip: "???", real: "Do a belly flop", coins: 20, secret: true },
  { id: "cannon", name: "Cannonball!", tip: "Make a monster cannonball splash", coins: 30 },
  { id: "triple", name: "Triple Flipper", tip: "???", real: "Land 3½ somersaults (unlocks secret goggles)", coins: 100, secret: true },
  { id: "synchro", name: "Show Stopper", tip: "Get 3 stars in a Synchro Show", coins: 60 },
  { id: "photo", name: "Photo Finish", tip: "Win by less than 0.2 s", coins: 50 },
  { id: "chest", name: "Lucky Day", tip: "Open a daily treasure chest", coins: 30 },
  { id: "silly", name: "Fashion Splash", tip: "Wear a silly swimsuit", coins: 20 },
  { id: "world_record", name: "World Record!", tip: "Break a world record in any race", coins: 150 },
  { id: "champion", name: "Grand Champion", tip: "???", real: "Win the Grand Final (unlocks a secret cap)", coins: 200, secret: true }
];
const DAILY = [
  { id: "win_free", text: "Win a freestyle race", ev: "win", stroke: "free" },
  { id: "win_back", text: "Win a backstroke race", ev: "win", stroke: "back" },
  { id: "win_breast", text: "Win a breaststroke race", ev: "win", stroke: "breast" },
  { id: "win_fly", text: "Win a butterfly race", ev: "win", stroke: "fly" },
  { id: "perfect40", text: "Get 40 PERFECT strokes in one race", ev: "perfects", n: 40 },
  { id: "shells8", text: "Collect 8 shells in one ocean swim", ev: "shells", n: 8 },
  { id: "dive60", text: "Score 60+ on one dive", ev: "dive", n: 60 },
  { id: "synchro2", text: "Get 2+ stars in a Synchro Show", ev: "synchro", n: 2 },
  { id: "wild3", text: "Finish top 3 in a Wild Race", ev: "wild", n: 3 },
  { id: "animal", text: "Beat the star animal in an Animal Cup race", ev: "animal" },
  { id: "train2", text: "Do 2 training sessions", ev: "train", n: 2, count: true },
  { id: "cannon", text: "Do a cannonball", ev: "cannon" }
];
const DIVES = {
  d3:     { name: "Springboard 3 m", emoji: "🤸", H: 3.2, rivals: ["zara", "dex", "sunny"], avg: 42, tip: "Bounce, tuck for flips, open up head-first." },
  d10:    { name: "Platform 10 m",   emoji: "🏢", H: 10, rivals: ["nori", "luca", "zara"], avg: 62, tip: "Higher = more time for flips. Don't belly flop!" },
  dsplash:{ name: "Cannonball Splash Contest", emoji: "💥", H: 5, rivals: ["benny", "otto", "marlo"], avg: 21, splash: true, tip: "The BIGGEST splash wins. Stay tucked into the water!" }
};
const JUDGES = [{ id: "crab", name: "Judge Crab", mood: -0.7 }, { id: "gull", name: "Judge Gull", mood: 0 }, { id: "walrus", name: "Judge Walrus", mood: 0.6 }];
const SYNCHRO = {
  sunny:  { name: "Sunny Splash",   emoji: "☀️", beat: 0.62, n: 24, keys: ["L", "R", "B"] },
  star:   { name: "Starfish Spin",  emoji: "⭐", beat: 0.52, n: 32, keys: ["L", "R", "B", "A"] },
  galaxy: { name: "Galaxy Twirl",   emoji: "🌌", beat: 0.45, n: 40, keys: ["L", "R", "B", "A", "D"] }
};

// ---------------- bigger career: 16 meets in 4 tiers, heats/semis/finals, new venues, records ----------------
Object.assign(RIVALS, {
  rio:   { name: "Rio Torrent",    cap: 0x22b8b0, pers: "closer", line: "Feel the current!" },
  maya:  { name: "Maya Stormfin",  cap: 0xffd23a, pers: "rocket", line: "Faster than lightning!" },
  felix: { name: "Felix Fathom",   cap: 0x24346e, pers: "turner", line: "Every wall is a springboard." },
  luna:  { name: "Luna Starstroke",cap: 0xc8d0e0, pers: "steady", line: "See you among the stars." },
  kenji: { name: "Kenji Wake",     cap: 0xf4f4f8, pers: "steady", line: "Calm water, fast water." },
  amara: { name: "Amara Tide",     cap: 0xff7a4a, pers: "wild",   line: "Let's make waves!" }
});
const TIERS = [{ name: "Local", emoji: "🏘️", from: 0 }, { name: "Regional", emoji: "🗺️", from: 4 }, { name: "National", emoji: "🏟️", from: 8 }, { name: "World & Space", emoji: "🌍", from: 12 }];
const VENUES = { 0: { name: "Outdoor pool", emoji: "☀️" }, 1: { name: "Sunset pool", emoji: "🌇" }, 2: { name: "Night pool", emoji: "🌙" }, indoor: { name: "Indoor club pool", emoji: "🏢" }, lido: { name: "Outdoor lido", emoji: "🏖️" }, lake: { name: "Mountain lake", emoji: "🏔️" }, stadium: { name: "Night stadium", emoji: "🎆" }, space: { name: "Space station pool", emoji: "🚀" } };
MEETS.push(
  { name: "City Indoor Classic", venue: "indoor" }, { name: "Lido Summer Splash", venue: "lido" }, { name: "Mountain Lake Open", venue: "lake" }, { name: "National Championships", venue: "stadium" },
  { name: "Continental Cup", venue: "indoor" }, { name: "Night Stadium Showdown", venue: "stadium" }, { name: "Space Station Invitational", venue: "space" }, { name: "World Championships", venue: "stadium" });
MEET_PACE.push(1.98, 2.0, 2.02, 2.04, 2.06, 2.08, 2.1, 2.12);
OCEANS.lake = { name: "Mountain Lake", rings: 9, jellies: 0, turn: 35, seed: 51, currents: 2, waves: 0.08, lake: true, tip: "Cold, clear mountain water — no jellyfish, but sneaky currents." };
const HF = ["heat", "final"], HSF = ["heat", "semi", "final"];
CAREER.push(
  { id: "c17", meet: 8,  kind: "pool",  title: "25 m Freestyle Sprint", laps: L("free", 1), rounds: HF, rivals: ["kenji", "felix", "rio", "zara", "dex"] },
  { id: "c18", meet: 8,  kind: "pool",  title: "200 m Freestyle", laps: L("free", 8), rounds: HF, rivals: ["kenji", "rio", "luca", "felix", "nori"] },
  { id: "c19", meet: 9,  kind: "pool",  title: "50 m Butterfly", laps: L("fly", 2), rounds: HF, rivals: ["maya", "amara", "zara", "nori", "dex"] },
  { id: "c20", meet: 9,  kind: "relay", title: "4×25 m Medley Relay", laps: ["back", "breast", "fly", "free"], rivals: ["maya", "amara", "rio", "felix", "kenji"] },
  { id: "c21", meet: 10, kind: "ocean", title: "Mountain Lake Swim", ocean: "lake", rivals: ["rio", "kenji", "amara"] },
  { id: "c22", meet: 10, kind: "pool",  title: "100 m Backstroke", laps: L("back", 4), rounds: HF, rivals: ["felix", "kenji", "amara", "luca", "nori"] },
  { id: "c23", meet: 11, kind: "pool",  title: "National 100 m Breaststroke", laps: L("breast", 4), rounds: HF, rivals: ["rio", "felix", "maya", "luca", "otto"] },
  { id: "c24", meet: 11, kind: "pool",  title: "National 100 m Free Final", laps: L("free", 4), rounds: HF, rivals: ["maya", "rio", "kenji", "nori", "tomo"] },
  { id: "c25", meet: 12, kind: "pool",  title: "200 m Individual Medley", laps: ["fly", "fly", "back", "back", "breast", "breast", "free", "free"], rounds: HSF, rivals: ["amara", "felix", "luna", "rio", "kenji"] },
  { id: "c26", meet: 12, kind: "pool",  title: "25 m Butterfly Sprint", laps: L("fly", 1), rounds: HSF, rivals: ["maya", "luna", "amara", "nori", "dex"] },
  { id: "c27", meet: 13, kind: "pool",  title: "200 m Backstroke", laps: L("back", 8), rounds: HSF, rivals: ["felix", "luna", "kenji", "rio", "tomo"] },
  { id: "c28", meet: 13, kind: "relay", title: "4×25 m Free Relay", laps: L("free", 4), rivals: ["maya", "luna", "rio", "kenji", "tomo"] },
  { id: "c29", meet: 14, kind: "pool",  title: "Zero-G 50 m Freestyle", laps: L("free", 2), rounds: HSF, rivals: ["luna", "maya", "kenji", "rio", "tomo"] },
  { id: "c30", meet: 14, kind: "pool",  title: "Orbit 100 m Medley", laps: ["fly", "back", "breast", "free"], rounds: HSF, rivals: ["luna", "amara", "felix", "tomo", "maya"] },
  { id: "c31", meet: 15, kind: "pool",  title: "World 200 m Freestyle", laps: L("free", 8), rounds: HSF, rivals: ["tomo", "luna", "maya", "rio", "kenji"] },
  { id: "c32", meet: 15, kind: "pool",  title: "World 100 m Butterfly", laps: L("fly", 4), rounds: HSF, rivals: ["tomo", "maya", "amara", "luna", "felix"] },
  { id: "c33", meet: 15, kind: "relay", title: "World Medley Relay", laps: ["back", "breast", "fly", "free"], rivals: ["tomo", "luna", "maya", "felix", "rio"] },
  { id: "c34", meet: 15, kind: "pool",  title: "World 50 m Freestyle Final", laps: L("free", 2), rounds: HSF, rivals: ["tomo", "luna", "maya", "kenji", "rio"] }
);
// record times (seconds) for each stroke + distance: world, meet (scaled by the meet's speed), club
function recordFor(laps, meet) {
  const dist = laps.length * 25, mix = laps.reduce((a, s) => a + STROKE_PACE[s], 0) / laps.length;
  const world = +(dist / (2.5 * mix) + 0.6).toFixed(2);
  const meetRec = +(dist / (MEET_PACE[meet] * 1.05 * mix) + 0.3).toFixed(2);
  const club = +(dist / (MEET_PACE[0] * 1.08 * mix) + 0.5).toFixed(2);
  return { world, meet: meetRec, club };
}
