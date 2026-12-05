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
