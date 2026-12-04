// Lantern Keep — game data: towers, enemies, maps, waves.
// Every tower/enemy has a Cozy name and a Space name; the rules are the same in both looks.
"use strict";
const TILE = 64, COLS = 20, ROWS = 11, W = COLS * TILE, H = ROWS * TILE;

// ---- Towers -----------------------------------------------------------------
// stats: dmg, rate (seconds between shots), range (px), splash (px), slow {f,t}, air/ground,
// pierce (ignores that much armour), chain (extra jumps), multi (targets per shot), income ...
// Each tower has 3 upgrade branches; picking a branch locks the other two; each branch has 3 levels.
const TOWERS = {
  bolt: { cozy: "Acorn Slinger", space: "Laser Turret", cost: 70, role: "Fast single shots. Hits flyers.",
    base: { dmg: 14, rate: 0.6, range: 140, air: true, ground: true, proj: 520, kind: "bolt" },
    branches: [
      { name: "Rapid Fire", desc: "Shoots faster, then two at once", levels: [
        { cost: 90, say: "25% faster", m: s => { s.rate *= 0.75; } },
        { cost: 160, say: "Faster again, +4 damage", m: s => { s.rate *= 0.75; s.dmg += 4; } },
        { cost: 300, say: "Double shot", m: s => { s.multi = 2; } } ] },
      { name: "Heavy Shots", desc: "Big hits that punch through armour", levels: [
        { cost: 110, say: "+10 damage, pierces 4 armour", m: s => { s.dmg += 10; s.pierce = 4; } },
        { cost: 200, say: "+16 damage, pierces 8 armour", m: s => { s.dmg += 16; s.pierce = 8; } },
        { cost: 340, say: "+30 damage, 20% triple-damage hits", m: s => { s.dmg += 30; s.crit = 0.2; } } ] },
      { name: "Eagle Eye", desc: "Sees further, cracks shields", levels: [
        { cost: 80, say: "+25% range", m: s => { s.range *= 1.25; } },
        { cost: 150, say: "+20% range, double damage to shields", m: s => { s.range *= 1.2; s.shieldX = 2; } },
        { cost: 260, say: "+20% range, +12 damage", m: s => { s.range *= 1.2; s.dmg += 12; } } ] } ] },
  boom: { cozy: "Pumpkin Mortar", space: "Plasma Mortar", cost: 110, role: "Slow, big splash. Ground only.",
    base: { dmg: 30, rate: 1.7, range: 130, splash: 60, air: false, ground: true, proj: 300, kind: "boom", lob: true },
    branches: [
      { name: "Big Bang", desc: "Bigger, wider blasts", levels: [
        { cost: 120, say: "+15 damage, wider blast", m: s => { s.dmg += 15; s.splash *= 1.3; } },
        { cost: 220, say: "+25 damage, wider again", m: s => { s.dmg += 25; s.splash *= 1.2; } },
        { cost: 400, say: "Mega shell: +60 damage", m: s => { s.dmg += 60; } } ] },
      { name: "Fire Shells", desc: "Quicker shots that set things burning", levels: [
        { cost: 110, say: "20% faster", m: s => { s.rate *= 0.8; } },
        { cost: 200, say: "Faster, +10 damage", m: s => { s.rate *= 0.8; s.dmg += 10; } },
        { cost: 330, say: "Burns: 20 damage a second for 3 s", m: s => { s.burn = 20; } } ] },
      { name: "Shockwave", desc: "Knocks enemies back and stuns them", levels: [
        { cost: 120, say: "Pushes enemies back", m: s => { s.knock = 26; } },
        { cost: 210, say: "30% chance to stun 0.6 s", m: s => { s.stun = [0.3, 0.6]; } },
        { cost: 360, say: "50% chance to stun 1 s, bigger push", m: s => { s.stun = [0.5, 1]; s.knock = 40; } } ] } ] },
  frost: { cozy: "Frost Flower", space: "Cryo Dish", cost: 90, role: "Slows groups. Ground only.",
    base: { dmg: 4, rate: 0.9, range: 115, splash: 45, slow: { f: 0.5, t: 1.6 }, air: false, ground: true, proj: 420, kind: "frost" },
    branches: [
      { name: "Deep Freeze", desc: "Stronger slow, then freezes solid", levels: [
        { cost: 90, say: "Slows to 40%", m: s => { s.slow = { f: 0.4, t: 1.8 }; } },
        { cost: 170, say: "Slows to 30%", m: s => { s.slow = { f: 0.3, t: 2 }; } },
        { cost: 300, say: "15% chance to freeze solid 1.2 s", m: s => { s.freeze = [0.15, 1.2]; } } ] },
      { name: "Blizzard", desc: "Wider cold that reaches flyers", levels: [
        { cost: 100, say: "Wider blast", m: s => { s.splash *= 1.4; } },
        { cost: 180, say: "+20% range", m: s => { s.range *= 1.2; } },
        { cost: 280, say: "Hits flyers too, even wider", m: s => { s.air = true; s.splash *= 1.3; } } ] },
      { name: "Brittle", desc: "Cold enemies take more damage", levels: [
        { cost: 110, say: "Slowed enemies take +15% damage", m: s => { s.brittle = 0.15; } },
        { cost: 190, say: "+25%", m: s => { s.brittle = 0.25; } },
        { cost: 320, say: "+40% and strips 4 armour", m: s => { s.brittle = 0.4; s.strip = 4; } } ] } ] },
  sky: { cozy: "Honey Launcher", space: "Missile Pod", cost: 100, role: "Two missiles at flyers. Air only.",
    base: { dmg: 26, rate: 0.75, range: 175, multi: 2, air: true, ground: false, proj: 380, kind: "sky", homing: true },
    branches: [
      { name: "Swarm", desc: "More missiles each shot", levels: [
        { cost: 100, say: "3 missiles", m: s => { s.multi = 3; } },
        { cost: 180, say: "4 missiles", m: s => { s.multi = 4; } },
        { cost: 300, say: "6 missiles", m: s => { s.multi = 6; } } ] },
      { name: "Heavy Payload", desc: "Bigger missiles that splash", levels: [
        { cost: 110, say: "+20 damage", m: s => { s.dmg += 20; } },
        { cost: 200, say: "+35 damage, splash", m: s => { s.dmg += 35; s.splash = 45; } },
        { cost: 340, say: "+60 damage", m: s => { s.dmg += 60; } } ] },
      { name: "Ground Strike", desc: "Learns to hit walkers too", levels: [
        { cost: 120, say: "Hits walkers (half damage)", m: s => { s.ground = true; s.groundX = 0.5; } },
        { cost: 200, say: "Walkers 75%", m: s => { s.groundX = 0.75; } },
        { cost: 320, say: "Full damage, +20% range", m: s => { s.groundX = 1; s.range *= 1.2; } } ] } ] },
  drum: { cozy: "Banner Drum", space: "Signal Booster", cost: 120, role: "Makes nearby towers stronger.",
    base: { range: 120, buffD: 0.15, buffR: 0, buffS: 0, support: true, kind: "drum" },
    branches: [
      { name: "War Drums", desc: "More damage for neighbours", levels: [
        { cost: 120, say: "+25% damage nearby", m: s => { s.buffD = 0.25; } },
        { cost: 200, say: "+35%", m: s => { s.buffD = 0.35; } },
        { cost: 330, say: "+50%", m: s => { s.buffD = 0.5; } } ] },
      { name: "Tempo", desc: "Neighbours shoot faster", levels: [
        { cost: 130, say: "10% faster nearby", m: s => { s.buffS = 0.1; } },
        { cost: 210, say: "20% faster", m: s => { s.buffS = 0.2; } },
        { cost: 340, say: "30% faster", m: s => { s.buffS = 0.3; } } ] },
      { name: "Lookout", desc: "Neighbours see further", levels: [
        { cost: 100, say: "+10% range nearby, wider aura", m: s => { s.buffR = 0.1; s.range *= 1.2; } },
        { cost: 170, say: "+15% range", m: s => { s.buffR = 0.15; } },
        { cost: 280, say: "+25% range", m: s => { s.buffR = 0.25; s.range *= 1.2; } } ] } ] },
  farm: { cozy: "Berry Farm", space: "Crystal Drill", cost: 130, role: "Earns gold every wave.",
    base: { income: 25, range: 0, eco: true, kind: "farm" },
    branches: [
      { name: "Bigger Harvest", desc: "More gold each wave", levels: [
        { cost: 120, say: "+40 a wave", m: s => { s.income = 40; } },
        { cost: 200, say: "+60 a wave", m: s => { s.income = 60; } },
        { cost: 320, say: "+95 a wave", m: s => { s.income = 95; } } ] },
      { name: "Savings", desc: "Interest on the gold you keep", levels: [
        { cost: 120, say: "+3% of your gold each wave (max 40)", m: s => { s.interest = 0.03; } },
        { cost: 200, say: "+5%", m: s => { s.interest = 0.05; } },
        { cost: 300, say: "+7% (max 80)", m: s => { s.interest = 0.07; s.intCap = 80; } } ] },
      { name: "Coin Trickle", desc: "Coins pop out during fights", levels: [
        { cost: 100, say: "+3 gold every 6 s while enemies walk", m: s => { s.trickle = 3; } },
        { cost: 180, say: "+5", m: s => { s.trickle = 5; } },
        { cost: 280, say: "+8", m: s => { s.trickle = 8; } } ] } ] },
  owl: { cozy: "Owl Sniper", space: "Rail Cannon", cost: 160, role: "Huge range, huge hits. Aims at the toughest.",
    base: { dmg: 70, rate: 2.0, range: 300, pierce: 6, air: true, ground: true, proj: 1400, kind: "owl", target: "strong" },
    branches: [
      { name: "Headhunter", desc: "Bigger hits, then finishes off the weak", levels: [
        { cost: 150, say: "+40 damage", m: s => { s.dmg += 40; } },
        { cost: 260, say: "+70 damage", m: s => { s.dmg += 70; } },
        { cost: 420, say: "Knocks out anything under 25% (not bosses)", m: s => { s.execute = 0.25; } } ] },
      { name: "Quickdraw", desc: "Shoots more often", levels: [
        { cost: 140, say: "20% faster", m: s => { s.rate *= 0.8; } },
        { cost: 230, say: "Faster again", m: s => { s.rate *= 0.75; } },
        { cost: 360, say: "Faster again", m: s => { s.rate *= 0.7; } } ] },
      { name: "Sharpshooter", desc: "Longer range, shots go through", levels: [
        { cost: 120, say: "+80 range", m: s => { s.range += 80; } },
        { cost: 210, say: "Triple damage to shields", m: s => { s.shieldX = 3; } },
        { cost: 350, say: "Shot goes through 2 more enemies", m: s => { s.through = 2; } } ] } ] },
  zap: { cozy: "Firefly Lantern", space: "Tesla Coil", cost: 150, role: "Lightning jumps between enemies. Breaks shields.",
    base: { dmg: 22, rate: 1.1, range: 120, chain: 3, shieldX: 2, air: true, ground: true, kind: "zap" },
    branches: [
      { name: "Storm", desc: "Jumps to more enemies", levels: [
        { cost: 130, say: "+2 jumps", m: s => { s.chain += 2; } },
        { cost: 220, say: "+2 jumps", m: s => { s.chain += 2; } },
        { cost: 350, say: "+3 jumps, faster", m: s => { s.chain += 3; s.rate *= 0.85; } } ] },
      { name: "Overcharge", desc: "Stronger bolts", levels: [
        { cost: 130, say: "+12 damage", m: s => { s.dmg += 12; } },
        { cost: 220, say: "+20 damage", m: s => { s.dmg += 20; } },
        { cost: 360, say: "+35 damage", m: s => { s.dmg += 35; } } ] },
      { name: "Static Field", desc: "Slows, stuns, then hurts everything near", levels: [
        { cost: 120, say: "Hits slow enemies 15%", m: s => { s.slow = { f: 0.85, t: 1 }; } },
        { cost: 210, say: "Hits stun 0.3 s", m: s => { s.stun = [1, 0.3]; } },
        { cost: 340, say: "Hurts everything in range 15/s", m: s => { s.aura = 15; } } ] } ] },
};
const TOWER_ORDER = ["bolt", "boom", "frost", "sky", "drum", "farm", "owl", "zap"];

// ---- Enemies ----------------------------------------------------------------
const ENEMIES = {
  grunt:  { cozy: "Dust Bunny",    space: "Drone",       hp: 60,  spd: 46, gold: 7,  lives: 1, size: 44, cost: 4 },
  runner: { cozy: "Zippy Lizard",  space: "Scout Bot",   hp: 38,  spd: 88, gold: 6,  lives: 1, size: 42, cost: 4 },
  armor:  { cozy: "Shell Beetle",  space: "Walker Tank", hp: 210, spd: 33, gold: 16, lives: 2, size: 56, cost: 12, armor: 6 },
  shield: { cozy: "Shield Snail",  space: "Shield Bot",  hp: 90,  spd: 40, gold: 14, lives: 1, size: 50, cost: 10, shield: 130 },
  healer: { cozy: "Mushroom Medic",space: "Medic Drone", hp: 110, spd: 40, gold: 15, lives: 1, size: 48, cost: 10, heal: 9 },
  split:  { cozy: "Jelly Blob",    space: "Goo Blob",    hp: 130, spd: 44, gold: 9,  lives: 1, size: 52, cost: 9, splits: 2 },
  mini:   { cozy: "Jelly Drop",    space: "Goo Drop",    hp: 40,  spd: 62, gold: 2,  lives: 1, size: 30, cost: 2, img: "split" },
  flyer:  { cozy: "Night Moth",    space: "Saucer",      hp: 70,  spd: 58, gold: 10,  lives: 1, size: 48, cost: 7, fly: true },
  boss:   { cozy: "Badger King",   space: "Mothership",  hp: 2600,spd: 25, gold: 150,lives: 10,size: 96, cost: 120, armor: 4, boss: true, summon: 6 },
};

// ---- Maps -------------------------------------------------------------------
// paths are tile waypoints (x across 0..19, y down 0..10); -1 / 20 / 11 are just off the edge.
const MAPS = [
  { cozy: "Meadow Lane", space: "Station Ring", waves: 10, gold: 300, unlocks: ["drum", "owl"],
    towers: ["bolt", "boom", "frost", "sky", "farm"],
    paths: [[[-1, 2], [5, 2], [5, 8], [10, 8], [10, 3], [15, 3], [15, 8], [20, 8]]],
    say: "One winding road. Learn the towers." },
  { cozy: "Twin Brook", space: "Moon Crossing", waves: 12, gold: 320, unlocks: ["zap"],
    towers: ["bolt", "boom", "frost", "sky", "farm", "drum", "owl"],
    paths: [[[-1, 1], [7, 1], [7, 5], [13, 5], [13, 9], [20, 9]],
            [[-1, 9], [4, 9], [4, 5], [7, 5], [13, 5], [13, 9], [20, 9]]],
    say: "Two entrances that meet in the middle." },
  { cozy: "Frost Fork", space: "Ice Moon Fork", waves: 14, gold: 360, unlocks: [],
    towers: TOWER_ORDER,
    paths: [[[-1, 5], [4, 5], [4, 1], [11, 1], [11, 5], [16, 5], [16, 2], [20, 2]],
            [[-1, 5], [4, 5], [4, 9], [11, 9], [11, 5], [16, 5], [16, 2], [20, 2]]],
    say: "The road splits in two and joins again." },
  { cozy: "Canyon Gate", space: "Nebula Gate", waves: 15, gold: 400, unlocks: [],
    towers: TOWER_ORDER,
    paths: [[[3, -1], [3, 4], [9, 4], [9, 7], [17, 7], [17, 11]],
            [[-1, 9], [6, 9], [6, 7], [9, 7], [17, 7], [17, 11]]],
    say: "Two gates, a mid boss and a final boss." },
];

// ---- Waves ------------------------------------------------------------------
// Waves are built from a budget that grows each wave; new enemy kinds join as waves go on.
function rngFor(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const JOIN = { grunt: 0, runner: 1, armor: 3, flyer: 4, shield: 5, healer: 6, split: 7 };
const GAP = { grunt: 0.85, runner: 0.5, armor: 1.5, shield: 1.1, healer: 1.3, split: 1.1, flyer: 0.9, boss: 0 };
function makeWaves(mi) {
  const M = MAPS[mi], out = [];
  for (let w = 0; w < M.waves; w++) {
    const r = rngFor(mi * 1000 + w * 17 + 5);
    const hpMul = 1 + w * 0.11 + mi * 0.1 + (w > 9 ? (w - 9) * 0.08 : 0);
    let budget = 30 + w * 17 * (1 + mi * 0.1);
    const types = Object.keys(JOIN).filter(t => JOIN[t] <= w + mi);
    const groups = [];
    const last = w === M.waves - 1, mid = mi >= 2 && w === Math.floor(M.waves / 2);
    if (last || mid) { groups.push({ t: "boss", n: 1, p: 0 }); budget *= mid ? 0.4 : 0.55; }
    // the newest kind gets a spotlight group so players notice it
    const fresh = types.filter(t => JOIN[t] === w + mi);
    const pick = fresh.length ? [fresh[0]] : [];
    while (pick.length < Math.min(3, types.length)) { const t = types[Math.floor(r() * types.length)]; if (!pick.includes(t)) pick.push(t); }
    pick.forEach((t, i) => {
      const share = budget / pick.length;
      const n = Math.max(2, Math.round(share / ENEMIES[t].cost));
      groups.push({ t, n, p: i });
    });
    out.push({ groups, hpMul });
  }
  return out;
}
const ABILITIES = [
  { id: "meteor", cozy: "Acorn Storm", space: "Star Strike", icon: "☄️", cd: 35, say: "Tap the map: 140 damage in a circle" , aim: true },
  { id: "freeze", cozy: "Frost Bell",  space: "Stasis Pulse", icon: "🔔", cd: 45, say: "Every enemy slows down a lot for 4 s" },
  { id: "rush",   cozy: "Harvest Moon",space: "Gold Rush",    icon: "💰", cd: 60, say: "+70 gold right now" },
];
