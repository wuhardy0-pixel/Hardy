// Lantern Keep — game data: towers, enemies, heroes, maps (with terrain), waves, research, blessings, achievements.
// Every tower/enemy/hero/map has a Cozy name and a Space name; the rules are the same in both looks.
"use strict";
const TILE = 64, COLS = 20, ROWS = 11, W = COLS * TILE, H = ROWS * TILE;

// ---- damage types (towers deal one; enemies resist or are weak to some) ----
const DTYPES = { phys: { icon: "🗡️", name: "Physical" }, magic: { icon: "✨", name: "Magic" }, fire: { icon: "🔥", name: "Fire" }, frost: { icon: "❄️", name: "Frost" } };

// ---- towers -----------------------------------------------------------------
// stats: dmg, rate (s between shots), range (px), splash, slow {f,t}, air/ground, pierce, chain, multi, income ...
// dt = damage type. water: may stand on water tiles. lob/air shots ignore forests (line of sight).
const TOWERS = {
  bolt: { cozy: "Acorn Slinger", space: "Laser Turret", cost: 70, role: "Fast single shots. Hits flyers.", dt: "phys",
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
  boom: { cozy: "Pumpkin Mortar", space: "Plasma Mortar", cost: 110, role: "Slow, big fire splash. Ground only. Shoots over forests.", dt: "fire",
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
  frost: { cozy: "Frost Flower", space: "Cryo Dish", cost: 90, role: "Slows groups. Ground only. Can stand on water.", dt: "frost", water: true,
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
  sky: { cozy: "Honey Launcher", space: "Missile Pod", cost: 100, role: "Missiles at flyers. Air only. Can stand on water.", dt: "phys", water: true,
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
  drum: { cozy: "Banner Drum", space: "Signal Booster", cost: 120, role: "Makes nearby towers stronger.", dt: null,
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
  farm: { cozy: "Berry Farm", space: "Crystal Drill", cost: 130, role: "Earns gold every wave. Only on fertile spots (🌾 / 💎).", dt: null, ore: true,
    base: { income: 25, range: 0, eco: true, kind: "farm" },
    branches: [
      { name: "Bigger Harvest", desc: "More gold each wave", levels: [
        { cost: 120, say: "+40 a wave", m: s => { s.income = 40; } },
        { cost: 200, say: "+60 a wave", m: s => { s.income = 60; } },
        { cost: 320, say: "+95 a wave", m: s => { s.income = 95; } } ] },
      { name: "Savings", desc: "Extra interest on the gold you keep", levels: [
        { cost: 120, say: "+3% of your gold each wave (max 40)", m: s => { s.interest = 0.03; } },
        { cost: 200, say: "+5%", m: s => { s.interest = 0.05; } },
        { cost: 300, say: "+7% (max 80)", m: s => { s.interest = 0.07; s.intCap = 80; } } ] },
      { name: "Coin Trickle", desc: "Coins pop out during fights", levels: [
        { cost: 100, say: "+3 gold every 6 s while enemies walk", m: s => { s.trickle = 3; } },
        { cost: 180, say: "+5", m: s => { s.trickle = 5; } },
        { cost: 280, say: "+8", m: s => { s.trickle = 8; } } ] } ] },
  owl: { cozy: "Owl Sniper", space: "Rail Cannon", cost: 160, role: "Huge range, huge hits. Aims at the toughest.", dt: "phys",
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
  zap: { cozy: "Firefly Lantern", space: "Tesla Coil", cost: 150, role: "Magic lightning jumps between enemies. Breaks shields.", dt: "magic",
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
  barracks: { cozy: "Hedgehog Hall", space: "Droid Bay", cost: 120, role: "Sends soldiers to block the road. Not for flyers.", dt: "phys",
    base: { range: 150, soldiers: 3, shp: 90, sdmg: 9, srate: 1, respawn: 10, sarmor: 0, kind: "barracks", barracks: true },
    branches: [
      { name: "Shield Wall", desc: "Tougher soldiers", levels: [
        { cost: 100, say: "+60% soldier health", m: s => { s.shp *= 1.6; } },
        { cost: 180, say: "+60% again", m: s => { s.shp *= 1.6; } },
        { cost: 300, say: "Soldiers take 40% less damage", m: s => { s.sarmor = 0.4; } } ] },
      { name: "Spears", desc: "Soldiers hit harder", levels: [
        { cost: 110, say: "+7 damage", m: s => { s.sdmg += 7; } },
        { cost: 190, say: "+9 damage, faster", m: s => { s.sdmg += 9; s.srate *= 0.8; } },
        { cost: 320, say: "+14 damage", m: s => { s.sdmg += 14; } } ] },
      { name: "Muster", desc: "More soldiers, quicker", levels: [
        { cost: 120, say: "4 soldiers", m: s => { s.soldiers = 4; } },
        { cost: 200, say: "Back in 6 s", m: s => { s.respawn = 6; } },
        { cost: 320, say: "5 soldiers that heal", m: s => { s.soldiers = 5; s.sheal = 6; } } ] } ] },
  beacon: { cozy: "Moon Beacon", space: "Tesla Beacon", cost: 140, role: "Magic pulse hits everything near. Reveals hidden enemies. Lights the night. Can stand on water.", dt: "magic", water: true,
    base: { dmg: 16, rate: 1.4, range: 125, air: true, ground: true, pulse: true, detect: true, kind: "beacon" },
    branches: [
      { name: "Bright Pulse", desc: "Stronger pulses", levels: [
        { cost: 110, say: "+10 damage", m: s => { s.dmg += 10; } },
        { cost: 200, say: "+16 damage, faster", m: s => { s.dmg += 16; s.rate *= 0.85; } },
        { cost: 330, say: "+26 damage", m: s => { s.dmg += 26; } } ] },
      { name: "Far Light", desc: "Wider light and reveal", levels: [
        { cost: 90, say: "+25% range", m: s => { s.range *= 1.25; } },
        { cost: 160, say: "+20% range", m: s => { s.range *= 1.2; } },
        { cost: 260, say: "Towers in its light +15% range", m: s => { s.lightBuff = 0.15; } } ] },
      { name: "Gravity", desc: "Pulses slow and pull", levels: [
        { cost: 110, say: "Pulses slow 30%", m: s => { s.slow = { f: 0.7, t: 1.2 }; } },
        { cost: 190, say: "Slow 45%", m: s => { s.slow = { f: 0.55, t: 1.4 }; } },
        { cost: 300, say: "Pulls enemies back", m: s => { s.knock = 18; } } ] } ] },
};
TOWERS.bank = { cozy: "Piggy Bank", space: "Credit Vault", cost: 150, role: "Raises the interest you earn on saved gold.", dt: null,
  base: { bank: true, eco: true, irate: 0.02, icap: 25, range: 0, kind: "bank" },
  branches: [
    { name: "Compound", desc: "Higher interest rate", levels: [
      { cost: 110, say: "+1% interest", m: s => { s.irate += 0.01; } },
      { cost: 190, say: "+1% more", m: s => { s.irate += 0.01; } },
      { cost: 300, say: "+2% more", m: s => { s.irate += 0.02; } } ] },
    { name: "Vault", desc: "Higher interest limit", levels: [
      { cost: 90, say: "+25 limit", m: s => { s.icap += 25; } },
      { cost: 160, say: "+40 limit", m: s => { s.icap += 40; } },
      { cost: 260, say: "+60 limit", m: s => { s.icap += 60; } } ] },
    { name: "Dividends", desc: "Flat gold every wave", levels: [
      { cost: 100, say: "+10 a wave", m: s => { s.div = 10; } },
      { cost: 180, say: "+20 a wave", m: s => { s.div = 20; } },
      { cost: 280, say: "+35 a wave", m: s => { s.div = 35; } } ] } ] };
TOWERS.wall = { cozy: "Hedge Wall", space: "Barrier Block", cost: 10, role: "Blocks the way on open-field maps. Enemies walk around it.", dt: null, wall: true,
  base: { wall: true, range: 0, kind: "wall" }, branches: [] };
const TOWER_ORDER = ["bolt", "boom", "frost", "sky", "drum", "farm", "owl", "zap", "barracks", "beacon", "bank"];
const BASE_TOWERS = ["bolt", "boom", "frost", "sky", "farm"];
// unlocked by how many different maps you have won
const UNLOCK_BY_WINS = [[1, ["drum", "owl", "bank"]], [2, ["zap", "beacon"]], [3, ["barracks"]]];
const LOADOUT_SIZE = 6;

// ---- enemies ----------------------------------------------------------------
// weak/res: damage types that do ×1.5 / ×0.5. atk: damage per second to soldiers/heroes blocking them.
const ENEMIES = {
  grunt:  { cozy: "Dust Bunny",    space: "Drone",        hp: 60,  spd: 46, gold: 7,  lives: 1, size: 44, cost: 4, atk: 6 },
  runner: { cozy: "Zippy Lizard",  space: "Scout Bot",    hp: 38,  spd: 88, gold: 6,  lives: 1, size: 42, cost: 4, atk: 4, weak: ["frost"], smart: true },
  armor:  { cozy: "Shell Beetle",  space: "Walker Tank",  hp: 210, spd: 33, gold: 16, lives: 2, size: 56, cost: 12, armor: 6, atk: 12, res: ["phys"], weak: ["magic"] },
  shield: { cozy: "Shield Snail",  space: "Shield Bot",   hp: 90,  spd: 40, gold: 14, lives: 1, size: 50, cost: 10, shield: 130, atk: 8, weak: ["magic"] },
  healer: { cozy: "Mushroom Medic",space: "Medic Drone",  hp: 110, spd: 40, gold: 15, lives: 1, size: 48, cost: 10, heal: 9, atk: 5, weak: ["fire"] },
  split:  { cozy: "Jelly Blob",    space: "Goo Blob",     hp: 130, spd: 44, gold: 9,  lives: 1, size: 52, cost: 9, splits: 2, atk: 7, res: ["phys"], weak: ["fire"] },
  mini:   { cozy: "Jelly Drop",    space: "Goo Drop",     hp: 40,  spd: 62, gold: 2,  lives: 1, size: 30, cost: 2, img: "split", atk: 3, res: ["phys"], weak: ["fire"] },
  flyer:  { cozy: "Night Moth",    space: "Saucer",       hp: 70,  spd: 58, gold: 10, lives: 1, size: 48, cost: 7, fly: true, weak: ["phys"] },
  boss:   { cozy: "Badger King",   space: "Mothership",   hp: 2600,spd: 25, gold: 150,lives: 10,size: 96, cost: 120, armor: 4, boss: true, summon: 6, atk: 40, res: ["frost"] },
  // new in round 2
  burrow: { cozy: "Mole Digger",   space: "Borer",        hp: 120, spd: 42, gold: 12, lives: 1, size: 48, cost: 9, burrow: true, atk: 8, res: ["fire"], weak: ["frost"] },
  stealth:{ cozy: "Shadow Fox",    space: "Phantom",      hp: 90,  spd: 60, gold: 14, lives: 1, size: 46, cost: 9, stealth: true, atk: 8, weak: ["magic"], smart: true },
  carrier:{ cozy: "Balloon Barge", space: "Carrier",      hp: 250, spd: 32, gold: 24, lives: 2, size: 70, cost: 20, fly: true, drops: 2, res: ["magic"], weak: ["phys"] },
  ram:    { cozy: "Battering Ram", space: "Siege Crawler",hp: 420, spd: 30, gold: 26, lives: 3, size: 66, cost: 20, armor: 8, ram: true, atk: 20, res: ["phys"], weak: ["fire"] },
  // round 3: commanders buff the enemies around them — knock them out first
  drummer:{ cozy: "Drummer Hare",  space: "Pulse Drone",  hp: 150, spd: 44, gold: 16, lives: 1, size: 50, cost: 11, cmd: "speed", atk: 6, res: ["fire"], weak: ["phys"] },
  aegis:  { cozy: "Shield Sprite", space: "Aegis Drone",  hp: 130, spd: 40, gold: 16, lives: 1, size: 48, cost: 11, cmd: "shield", atk: 5, res: ["magic"], weak: ["fire"] },
  general:{ cozy: "Beetle General",space: "Fortress Bot", hp: 280, spd: 34, gold: 22, lives: 2, size: 58, cost: 15, armor: 3, cmd: "armor", atk: 12, res: ["frost"], weak: ["magic"] },
};
const CMD_SAY = { speed: "+30% speed to enemies near it", shield: "gives shields to enemies near it", armor: "+5 armour to enemies near it" };

// ---- heroes (pick one before a map; skill points come from maps won with that hero) ----
const HEROES = {
  knight: { cozy: "Captain Pip", space: "Captain Nova", role: "Tough fighter that holds the road", dt: "phys",
    base: { hp: 420, dmg: 18, rate: 0.8, range: 46, speed: 85, block: 2, regen: 6 },
    tree: [
      { name: "Guard", ranks: ["+25% health", "+25% health, blocks 3", "+40% health, takes 25% less"], m: [s => { s.hp *= 1.25; }, s => { s.hp *= 1.25; s.block = 3; }, s => { s.hp *= 1.4; s.tough = 0.25; }] },
      { name: "Rally", ranks: ["Towers near the hero +8% damage", "+14%", "+20%"], m: [s => { s.rally = 0.08; }, s => { s.rally = 0.14; }, s => { s.rally = 0.2; }] },
      { name: "Whirlwind", ranks: ["Spin every 5 s: 30 damage around", "50 damage", "80 damage, every 4 s"], m: [s => { s.spin = 30; s.spinT = 5; }, s => { s.spin = 50; }, s => { s.spin = 80; s.spinT = 4; }] } ] },
  mage: { cozy: "Sage Willow", space: "Oracle Lumen", role: "Magic from range; sees hidden enemies", dt: "magic",
    base: { hp: 230, dmg: 26, rate: 1.1, range: 150, speed: 70, block: 1, regen: 4, detect: 0, air: true },
    tree: [
      { name: "Frost Nova", ranks: ["Enemies near slowed 20%", "30%", "40%"], m: [s => { s.nova = 0.8; }, s => { s.nova = 0.7; }, s => { s.nova = 0.6; }] },
      { name: "Arcane", ranks: ["+30% damage", "+30% again", "Bolts jump to 2 more"], m: [s => { s.dmg *= 1.3; }, s => { s.dmg *= 1.3; }, s => { s.chain = 2; }] },
      { name: "Seer", ranks: ["Reveals hidden enemies nearby", "Wider reveal, +15% range", "Huge reveal"], m: [s => { s.detect = 170; }, s => { s.detect = 230; s.range *= 1.15; }, s => { s.detect = 320; }] } ] },
  ranger: { cozy: "Ranger Bramble", space: "Scout Vex", role: "Fast arrows from far away; earns extra gold", dt: "phys",
    base: { hp: 260, dmg: 14, rate: 0.45, range: 190, speed: 110, block: 1, regen: 5, air: true },
    tree: [
      { name: "Volley", ranks: ["2 arrows", "3 arrows", "4 arrows"], m: [s => { s.multi = 2; }, s => { s.multi = 3; }, s => { s.multi = 4; }] },
      { name: "Snare", ranks: ["Every 8 s a trap slows 50%", "Traps also hit for 60", "Traps hold enemies 1 s"], m: [s => { s.trap = 1; }, s => { s.trap = 2; }, s => { s.trap = 3; }] },
      { name: "Bounty", ranks: ["+1 gold per hero knock-out", "+2", "+3, and +10% gold near the hero"], m: [s => { s.bounty = 1; }, s => { s.bounty = 2; }, s => { s.bounty = 3; s.bountyAura = 0.1; }] } ] },
};

// ---- maps -------------------------------------------------------------------
// grid rows: . grass  h high ground (+20% range)  w water (only water towers)  f forest (blocks shots, no building)
//            r rock (no building)  s build pad  S pad on high ground   # road (must match the paths)
// slots: true = you may only build on pads. night/snow/river/castle change how the map plays.
const MAPS = [
  { cozy: "Meadow Lane", lvl: 0, ore: [[1, 9], [13, 0], [17, 5]], depot: [[8, 6]], side: ["clean5", "nosell"], space: "Station Ring", waves: 10, gold: 300, say: "One winding road. Learn the towers.",
    paths: [[[-1, 2], [5, 2], [5, 8], [10, 8], [10, 3], [15, 3], [15, 8], [20, 8]]],
    grid: ["ff......hh.......ff.", "f.......hh..........", "######..............", ".....#....######....", ".....#.hh.#....#....", "..w..#.hh.#.hh.#....",
           ".ww..#....#.hh.#..f.", ".....#....#....#..ff", ".....######....#####", "...........ff.......", "ff.........ff....ww."] },
  { cozy: "Twin Brook", lvl: 1, ore: [[2, 7], [17, 2], [14, 10]], depot: [[10, 6]], side: ["noloan", "few"], space: "Moon Crossing", waves: 12, gold: 320, say: "Two entrances that meet in the middle.",
    paths: [[[-1, 1], [7, 1], [7, 5], [13, 5], [13, 9], [20, 9]], [[-1, 9], [4, 9], [4, 5], [7, 5], [13, 5], [13, 9], [20, 9]]],
    grid: ["...ff....hh....ff...", "########.hh.........", ".......#..........ff", ".ww....#...hh.......", ".ww....#...hh..ww...", "....##########..ww..",
           "....#........#.ww...", "....#..ff....#......", "....#..ff....#..hh..", "#####........#######", "..........ww........"] },
  { cozy: "Frost Fork", lvl: 2.5, ore: [[1, 0], [18, 7], [7, 7]], depot: [[14, 3]], side: ["nopower", "clean5"], space: "Ice Moon Fork", waves: 14, gold: 360, say: "The road splits: enemies pick the safer side.",
    paths: [[[-1, 5], [4, 5], [4, 1], [11, 1], [11, 5], [16, 5], [16, 2], [20, 2]], [[-1, 5], [4, 5], [4, 9], [11, 9], [11, 5], [16, 5], [16, 2], [20, 2]]],
    grid: ["..ff........ff......", "....########.....ff.", "....#......#....####", ".hh.#..ww..#....#...", ".hh.#..ww..#....#.ff", "#####..ff..######...",
           "....#..ff..#..hh....", "....#......#..hh....", ".ww.#......#........", "....########...ff...", "ff.............ff..."] },
  { cozy: "Canyon Gate", lvl: 4, ore: [[0, 3], [14, 2], [13, 9]], depot: [[11, 6]], side: ["hero", "few"], space: "Nebula Gate", waves: 15, gold: 400, say: "Two gates, a mid boss and a final boss.",
    paths: [[[3, -1], [3, 4], [9, 4], [9, 7], [17, 7], [17, 11]], [[-1, 9], [6, 9], [6, 7], [9, 7], [17, 7], [17, 11]]],
    grid: ["rr.#......hhh....rrr", "r..#..ff..hhh.....rr", "...#..ff...........r", ".hh#........ww......", ".hh#######..ww..hh..", "rr.......#......hh..",
           "r........#..ff......", "......############..", "..ff..#..........#.r", "#######..hh......#rr", "rr......ww.......#rr"] },
  { cozy: "Moonlit Hollow", lvl: 2.5, ore: [[3, 9], [11, 8], [9, 5]], depot: [[16, 3]], side: ["nosell", "noloan"], space: "Dark Side Hollow", waves: 15, gold: 420, night: true, say: "Night: towers see less unless a Beacon lights them. Hidden foxes!",
    paths: [[[-1, 3], [6, 3], [6, 1], [13, 1], [13, 5], [20, 5]], [[-1, 3], [6, 3], [6, 7], [13, 7], [13, 5], [20, 5]]],
    grid: ["ff....ff.....ff.....", "......########......", ".hh...#......#...ff.", "#######..ff..#......", "......#..ff..#..hh..", ".ww...#......#######",
           ".ww...#..hh..#......", "......########...ff.", "..ff..........ff....", "......hh............", "ff........ff......ff"] },
  { cozy: "Snowdrift Pass", lvl: 4, ore: [[3, 9], [13, 9]], depot: [[12, 4]], side: ["few", "nopower"], space: "Cryo Pass", waves: 16, gold: 520, snow: true, slots: true, say: "Build pads only. Snow slows everyone; frost towers reach further.",
    paths: [[[-1, 8], [4, 8], [4, 2], [9, 2], [9, 8], [14, 8], [14, 2], [20, 2]], [[9, -1], [9, 2], [9, 8], [14, 8], [14, 2], [20, 2]]],
    grid: ["...ff....#.....ff...", ".....s...#.s.....s..", "....######....######", "..s.#.s..#.s..#.s...", "....#....#....#.....", ".S..#.S..#.S..#.S...",
           "....#....#....#..ff.", "..s.#.s..#.s..#.s...", "#####....######.....", "...s....s....s...s..", "ff........ff.....ff."] },
  { cozy: "River Run", lvl: 5.5, ore: [[6, 4], [17, 8], [1, 1]], depot: [[13, 8]], side: ["hero", "clean5"], space: "Plasma River", waves: 16, gold: 480, river: 1, say: "Boats sail down the river. Water towers shine here.",
    paths: [[[-1, 2], [8, 2], [8, 9], [15, 9], [15, 3], [20, 3]], [[-1, 6], [20, 6]]],
    grid: ["ff......ff.......ff.", "...hh..........hh...", "#########......hh...", "..ff....#......#####", "........#..hh..#....", ".ww.ww..#.ww...#.ww.",
           "####################", ".ww..ww.#..ww..#ww..", "........#..hh..#....", "..ff....########..ff", "....hh........ff...."] },
  { cozy: "Castle Siege", lvl: 7, ore: [[2, 2], [9, 9]], depot: [[13, 8]], side: ["noloan", "hero"], space: "Citadel Siege", waves: 18, gold: 600, slots: true, castle: true, say: "Defend the walls from pads. Rams smash towers!",
    paths: [[[-1, 1], [5, 1], [5, 4], [12, 4], [12, 6], [20, 6]], [[-1, 9], [5, 9], [5, 7], [12, 7], [12, 6], [20, 6]]],
    grid: ["......s.....s...rrrr", "######..s.......rSSr", "..s..#.s..s.s...rrrr", ".....#.........s.SSr", "..s..########...rrrr", "s.........s.#.s..SSr",
           "....s.......########", "..s..########...rSSr", ".....#..s..s..s.rrrr", "######...s......rSSr", "..s......s...s..rrrr"] },
  // ---- round 3 ----
  { cozy: "Open Meadow", space: "Open Deck", lvl: 0.5, waves: 12, gold: 400, maze: true, side: ["walls", "clean5"], say: "No road! Build walls and towers to make the path — enemies walk the shortest way.",
    entries: [[0, 5]], exit: [19, 5], paths: [],
    grid: ["....................", "..r.......o.....r...", "....................", "......r.......r.....", "....o...............", "e..................k",
           "....................", ".....r.......r......", "........d..o........", "..r.............r...", "...................."] },
  { cozy: "Twin Keeps", space: "Twin Stations", lvl: 4, waves: 15, gold: 460, obj: "keeps", side: ["bothkeeps", "nosell"], say: "Two keeps to guard — if either falls, you lose.",
    paths: [[[-1, 5], [5, 5], [5, 2], [20, 2]], [[-1, 5], [5, 5], [5, 8], [20, 8]], [[12, -1], [12, 2], [20, 2]]],
    grid: ["...ff.......#....ff.", ".o..........#.......", ".....###############", "..hh.#..ww..d...hh..", "..hh.#..ww......o...", "######......ff......",
           ".....#..hh......ff..", "..o..#..hh..d.......", ".....###############", "...ff........o..ff..", "...................."] },
  { cozy: "Caravan Road", space: "Convoy Run", lvl: 2.5, waves: 14, gold: 380, obj: "caravan", caravanWave: 4, side: ["caravanHP", "noloan"], say: "From wave 4 a caravan drives back along the road. Keep it alive!",
    paths: [[[-1, 8], [4, 8], [4, 2], [10, 2], [10, 8], [16, 8], [16, 3], [20, 3]]],
    grid: ["..ff......o....ff...", ".hh...........hh....", "....#######......o..", "..o.#..ww.#.....####", "....#..ww.#..hh.#...", ".ff.#.....#.....#.ff",
           "....#..d..#..ff.#...", "....#.....#.....#...", "#####.....#######...", "...hh..o.......ff...", "ff.........ww......."] },
  { cozy: "Shrine Labyrinth", space: "Relic Maze", lvl: 5, waves: 16, gold: 520, maze: true, obj: "shrines", side: ["shrines", "walls"], say: "Open field with 3 shrines. Send your hero to claim them for big bonuses.",
    entries: [[0, 2], [0, 8]], exit: [19, 5], paths: [],
    grid: ["....................", ".......r....r.......", "e.....x.............", "...r.......o....r...", "..........r.........", "....o.........x....k",
           "..........r.........", "...r....d.......r...", "e.....x.........o...", ".......r....r.......", "...................."] },
];
// ore / depot spots are written onto the grids
for (const M of MAPS) {
  const put = (list, ch) => (list || []).forEach(([x, y]) => { const r = M.grid[y]; M.grid[y] = r.slice(0, x) + ch + r.slice(x + 1); });
  put(M.ore, "o"); put(M.depot, "d");
}
// ---- open-field (maze) maps: the path is worked out from what you build ----
const WALK = ch => !"rwfxd".includes(ch);
function mazeRoute(M, blocked, from) { // shortest walk (4 directions) from a tile to the exit; null if blocked
  const [ex, ey] = M.exit, key = (x, y) => y * COLS + x, prev = new Int16Array(COLS * ROWS).fill(-1);
  const ok = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && WALK(M.grid[y][x]) && !(blocked && blocked.has(x + "," + y));
  const [sx, sy] = from; if (!ok(sx, sy) && !(blocked && blocked.has(sx + "," + sy) && false)) { if (!(sx >= 0 && sy >= 0 && sx < COLS && sy < ROWS)) return null; }
  const q = [[sx, sy]]; prev[key(sx, sy)] = key(sx, sy);
  while (q.length) { const [x, y] = q.shift(); if (x === ex && y === ey) break;
    for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) { const nx = x + dx, ny = y + dy; if (ok(nx, ny) && prev[key(nx, ny)] < 0) { prev[key(nx, ny)] = key(x, y); q.push([nx, ny]); } } }
  if (prev[key(ex, ey)] < 0) return null;
  const tiles = []; let k = key(ex, ey); while (true) { tiles.push([k % COLS, Math.floor(k / COLS)]); if (k === key(sx, sy)) break; k = prev[k]; }
  tiles.reverse();
  const wp = [tiles[0]]; for (let i = 1; i < tiles.length - 1; i++) { const a = tiles[i - 1], b = tiles[i], c = tiles[i + 1]; if ((b[0] - a[0]) !== (c[0] - b[0]) || (b[1] - a[1]) !== (c[1] - b[1])) wp.push(b); }
  if (tiles.length > 1) wp.push(tiles[tiles.length - 1]);
  return wp;
}
function mazeEntryWp(M, e, blocked) { const r = mazeRoute(M, blocked, e); if (!r) return null; const off = e[0] === 0 ? [-1, e[1]] : e[0] === COLS - 1 ? [COLS, e[1]] : e[1] === 0 ? [e[0], -1] : [e[0], ROWS]; return [off].concat(r).concat([[M.exit[0] + (M.exit[0] === COLS - 1 ? 1 : 0), M.exit[1]]]); }
for (const M of MAPS) if (M.maze) M.paths = M.entries.map(e => mazeEntryWp(M, e, null));
// ---- world map (campaign): nodes, routes between them ----
const WORLD = {
  pos: { 0: [7, 50], 1: [24, 26], 8: [24, 74], 2: [42, 13], 10: [42, 50], 4: [42, 87], 3: [60, 22], 9: [60, 50], 5: [60, 80], 6: [77, 32], 11: [77, 70], 7: [93, 50] },
  edges: [[0, 1], [0, 8], [1, 2], [1, 10], [8, 10], [8, 4], [2, 3], [2, 9], [10, 9], [4, 9], [4, 5], [3, 6], [9, 6], [9, 11], [5, 11], [6, 7], [11, 7]],
};
const SIDE = {
  clean5: "No leaks in the first 5 waves", nosell: "Don't sell any tower", noloan: "Never take a loan", few: "Win with 8 or fewer towers (walls don't count)",
  nopower: "Don't use powers", hero: "Your hero never falls", walls: "Use 12 walls or fewer", bothkeeps: "Neither keep drops below half",
  caravanHP: "The caravan arrives with over half its health", shrines: "Claim all 3 shrines",
};

// ---- waves ------------------------------------------------------------------
function rngFor(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const JOIN = { grunt: 0, runner: 1, armor: 3, flyer: 4, shield: 5, healer: 6, split: 7 };
const JOINMAP = { drummer: [1, 4], stealth: [2.5, 2], aegis: [2.5, 3], burrow: [4, 2], general: [4, 3], carrier: [5, 3], ram: [5.5, 3] }; // [first map level, first wave there]
const GAP = { drummer: 1.3, aegis: 1.3, general: 1.6, grunt: 0.85, runner: 0.5, armor: 1.5, shield: 1.1, healer: 1.3, split: 1.1, flyer: 0.9, boss: 0, burrow: 1.1, stealth: 0.9, carrier: 2.2, ram: 2.6 };
function waveFor(mi, w, total) {
  const r = rngFor(mi * 1000 + w * 17 + 5), L = MAPS[mi].lvl;
  const hpMul = 1 + w * 0.11 + Math.min(L, 3) * 0.1 + Math.max(0, L - 3) * 0.04 + (w > 9 ? (w - 9) * 0.08 : 0) + (w > 20 ? (w - 20) * 0.12 : 0);
  let budget = 30 + w * 17 * (1 + Math.min(L, 3) * 0.1 + Math.max(0, L - 3) * 0.03);
  const types = Object.keys(JOIN).filter(t => JOIN[t] <= w + L);
  for (const t in JOINMAP) if (L >= JOINMAP[t][0] && w >= (L < JOINMAP[t][0] + 1 ? JOINMAP[t][1] : 1)) types.push(t);
  if (MAPS[mi].night && w >= 2 && !types.includes("stealth")) types.push("stealth");
  // endless: everything joins over time
  if (total === Infinity) for (const t in JOINMAP) if (w >= 6 + JOINMAP[t][0] && !types.includes(t)) types.push(t);
  const groups = [];
  const last = w === total - 1, mid = L >= 2 && w === Math.floor(total / 2), endlessBoss = total === Infinity && w > 0 && w % 10 === 9;
  if (last || mid || endlessBoss) { groups.push({ t: "boss", n: endlessBoss ? 1 + Math.floor(w / 30) : 1, p: 0, mini: mid && !last }); budget *= mid ? 0.4 : 0.55; }
  const fresh = types.filter(t => (JOIN[t] === w + L) || (JOINMAP[t] && L >= JOINMAP[t][0] && L < JOINMAP[t][0] + 1 && w === JOINMAP[t][1]));
  const pick = fresh.length ? [fresh[0]] : [];
  while (pick.length < Math.min(3, types.length)) { const t = types[Math.floor(r() * types.length)]; if (!pick.includes(t)) pick.push(t); }
  pick.forEach((t, i) => groups.push({ t, n: Math.max(2, Math.round(budget / pick.length / ENEMIES[t].cost * (MAPS[mi].maze && ENEMIES[t].fly ? 0.55 : 1))), p: i }));
  return { groups, hpMul };
}
function makeWaves(mi) { const out = []; for (let w = 0; w < MAPS[mi].waves; w++) out.push(waveFor(mi, w, MAPS[mi].waves)); return out; }

const ABILITIES = [
  { id: "meteor", cozy: "Acorn Storm", space: "Star Strike", icon: "☄️", cd: 35, say: "Tap the map: 140 damage in a circle", aim: true },
  { id: "freeze", cozy: "Frost Bell",  space: "Stasis Pulse", icon: "🔔", cd: 45, say: "Every enemy slows down a lot for 4 s" },
  { id: "rush",   cozy: "Harvest Moon",space: "Gold Rush",    icon: "💰", cd: 60, say: "+70 gold right now" },
];

// ---- between maps: research (costs stars), blessings, difficulty, challenges, achievements ----
const RESEARCH = [
  { id: "arch", name: "Archery", icon: "🏹", ranks: [
    { cost: 1, say: "Physical towers +10% damage" }, { cost: 2, say: "Slinger, Launcher and Sniper +10% range" }, { cost: 3, say: "Physical shots pierce 3 armour; Snipers reveal hidden enemies" } ] },
  { id: "alch", name: "Alchemy", icon: "⚗️", ranks: [
    { cost: 1, say: "Fire and frost towers +10% damage" }, { cost: 2, say: "Slows last 30% longer" }, { cost: 3, say: "Fire splash 20% wider; burning lasts longer" } ] },
  { id: "arca", name: "Arcana", icon: "🔮", ranks: [
    { cost: 1, say: "Magic towers +10% damage" }, { cost: 2, say: "Lightning +1 jump; Beacons pulse faster" }, { cost: 3, say: "Shatter bonus 40% → 70%" } ] },
  { id: "logi", name: "Logistics", icon: "📦", ranks: [
    { cost: 1, say: "+40 starting gold" }, { cost: 2, say: "Interest 4% (max 40) and soldiers +25% health" }, { cost: 3, say: "Pick 3 blessings; powers recharge 20% faster" } ] },
];
const BLESSINGS = [
  { id: "gold", icon: "🪙", name: "Golden Start", say: "+120 starting gold" },
  { id: "walls", icon: "🧱", name: "Thick Walls", say: "+5 lives" },
  { id: "quick", icon: "⚡", name: "Quick Powers", say: "Powers recharge 30% faster" },
  { id: "cheap", icon: "🏷️", name: "Cheap Builds", say: "Towers cost 10% less" },
  { id: "heart", icon: "❤️‍🔥", name: "Hero's Heart", say: "Hero +50% health, back in 6 s" },
  { id: "soil", icon: "🌱", name: "Rich Soil", say: "Farms +50%, interest limit +15" },
  { id: "sharp", icon: "🎯", name: "Sharp Aim", say: "All towers +8% damage" },
  { id: "sight", icon: "🔭", name: "Long Sight", say: "All towers +8% range" },
];
const DIFFS = {
  easy:   { name: "Easy",   hp: 0.75, gold: 1.2, lives: 25, spd: 0.95 },
  normal: { name: "Normal", hp: 1,    gold: 1,   lives: 20, spd: 1 },
  hard:   { name: "Hard",   hp: 1.35, gold: 0.9, lives: 15, spd: 1.08 },
};
const CHALLENGES = {
  none:  { name: "Normal rules", say: "" },
  noup:  { name: "No Upgrades", say: "Towers can't be upgraded. Badge: +1 ⭐" },
  iron:  { name: "Iron Keep", say: "One life. One leak and it's over. Badge: +1 ⭐" },
  limit: { name: "Six Towers", say: "At most 6 towers at once. Badge: +1 ⭐" },
};
// which enemies resist each damage type (waves bring more of these if one type does most of your damage)
const COUNTERS = { phys: ["armor", "split", "ram"], magic: ["aegis", "carrier"], fire: ["burrow", "drummer"], frost: ["general"] };
function enemyMix(mi) { const c = {}; let n = 0; for (const wv of makeWaves(mi)) for (const g of wv.groups) { c[g.t] = (c[g.t] || 0) + g.n; n += g.n; } return { c, n }; }
const ACHIEVEMENTS = [
  { id: "first", icon: "🏁", name: "First Victory", say: "Win any map" },
  { id: "three", icon: "⭐", name: "Flawless", say: "Win a map with 3 stars" },
  { id: "half", icon: "🗺️", name: "Explorer", say: "Win 4 different maps" },
  { id: "all", icon: "👑", name: "Keeper of All", say: "Win 8 different maps" },
  { id: "hard", icon: "🔥", name: "Hardened", say: "Win a map on Hard" },
  { id: "iron", icon: "🛡️", name: "Iron Will", say: "Win an Iron Keep challenge" },
  { id: "noup", icon: "🪵", name: "Keep It Simple", say: "Win a No Upgrades challenge" },
  { id: "limit", icon: "6️⃣", name: "Six Is Enough", say: "Win a Six Towers challenge" },
  { id: "e20", icon: "♾️", name: "Endurance", say: "Reach wave 20 in Endless" },
  { id: "e35", icon: "🌌", name: "Unbreakable", say: "Reach wave 35 in Endless" },
  { id: "boss", icon: "🦡", name: "Boss Breaker", say: "Knock out 5 bosses" },
  { id: "k1000", icon: "💥", name: "Thousand Knock-outs", say: "Knock out 1000 enemies in total" },
  { id: "b100", icon: "🏗️", name: "Master Builder", say: "Build 100 towers in total" },
  { id: "heroL5", icon: "🦸", name: "Legend", say: "Get a hero to level 5 in one map" },
  { id: "research", icon: "🔬", name: "Scholar", say: "Finish a whole research branch" },
  { id: "synergy", icon: "💎", name: "Perfect Pair", say: "Trigger 100 tower synergies in one map" },
  { id: "powers", icon: "☄️", name: "Power Player", say: "Use powers 50 times" },
  { id: "rich", icon: "💰", name: "Treasure Keeper", say: "Hold 2000 gold at once" },
  { id: "maze", icon: "🧱", name: "Maze Maker", say: "Make the enemies walk 60 tiles on an open-field map" },
  { id: "vet", icon: "🎖️", name: "Veteran", say: "Get a tower to rank 3" },
  { id: "side", icon: "📜", name: "Overachiever", say: "Complete 10 side objectives" },
  { id: "world", icon: "🌍", name: "Liberator", say: "Win every region on the world map" },
  { id: "caravan", icon: "🛻", name: "Safe Passage", say: "Bring the caravan home" },
  { id: "shrine", icon: "⛩️", name: "Pilgrim", say: "Claim all 3 shrines" },
];

// ======================= round 4 =======================
// ---- new buildables: lookout (scouting) and generator (power grid) ----
TOWERS.lookout = { cozy: "Lookout Post", space: "Radar Mast", cost: 50, role: "Clears the fog far around it so you can see what's coming. Doesn't shoot.", dt: null,
  base: { scout: true, range: 260, kind: "lookout" },
  branches: [
    { name: "Far Sight", desc: "Sees further", levels: [{ cost: 40, say: "+25% sight", m: s => { s.range *= 1.25; } }, { cost: 70, say: "+25% more", m: s => { s.range *= 1.25; } }, { cost: 110, say: "Reveals hidden enemies in sight", m: s => { s.detect = true; } }] },
    { name: "Spotter", desc: "Helps towers aim", levels: [{ cost: 60, say: "Towers near it +8% range", m: s => { s.spot = 0.08; } }, { cost: 100, say: "+12%", m: s => { s.spot = 0.12; } }, { cost: 160, say: "+16%", m: s => { s.spot = 0.16; } }] } ] };
TOWERS.generator = { cozy: "Windmill", space: "Reactor", cost: 60, role: "Powers up to 3 Snipers, Lanterns or Beacons near it (on power maps). Rams and sappers attack it!", dt: null,
  base: { gen: true, range: 170, cap: 3, ghp: 320, kind: "generator" },
  branches: [
    { name: "Capacity", desc: "Powers more towers", levels: [{ cost: 60, say: "Powers 4", m: s => { s.cap = 4; } }, { cost: 100, say: "Powers 5", m: s => { s.cap = 5; } }, { cost: 160, say: "Powers 7", m: s => { s.cap = 7; } }] },
    { name: "Bunker", desc: "Harder to wreck", levels: [{ cost: 50, say: "+60% health", m: s => { s.ghp *= 1.6; } }, { cost: 90, say: "+60% more", m: s => { s.ghp *= 1.6; } }, { cost: 140, say: "Repairs itself", m: s => { s.grepair = 12; } }] },
    { name: "Long Lines", desc: "Reaches further", levels: [{ cost: 50, say: "+25% reach", m: s => { s.range *= 1.25; } }, { cost: 90, say: "+25% more", m: s => { s.range *= 1.25; } }, { cost: 140, say: "+25% more", m: s => { s.range *= 1.25; } }] } ] };
TOWER_ORDER.push("lookout", "generator");
const POWERED = ["owl", "zap", "beacon"];
// ---- legendary forms: after level 3, pick one of two ----
const LEGEND_COST = 450;
const LEGENDS = {
  bolt: [{ name: "Gatling", say: "Fires twice as fast, a bit weaker", m: s => { s.rate *= 0.45; s.dmg *= 0.75; } }, { name: "Ballista", say: "Huge bolts that pass through 4 enemies", m: s => { s.dmg *= 2.2; s.rate *= 1.6; s.through = 4; } }],
  boom: [{ name: "Volcano", say: "Blasts leave enemies burning hard", m: s => { s.burn = Math.max(s.burn || 0, 35); s.splash *= 1.2; } }, { name: "Cluster", say: "Each blast throws 3 smaller blasts", m: s => { s.cluster = true; } }],
  frost: [{ name: "Glacier", say: "Every 6 s freezes everything in range", m: s => { s.glacier = 6; } }, { name: "Blizzard Eye", say: "Everything in range is always slowed 40%", m: s => { s.chill = 0.6; } }],
  sky: [{ name: "Hornet Nest", say: "Twice as many missiles", m: s => { s.multi *= 2; } }, { name: "Skyfall", say: "Hurts every flyer in range 45/s", m: s => { s.airAura = 45; } }],
  drum: [{ name: "War Banner", say: "+25% more damage, wider", m: s => { s.buffD += 0.25; s.range *= 1.3; } }, { name: "Metronome", say: "Towers near it shoot 15% faster and ignore weather", m: s => { s.buffS += 0.15; s.calm = true; } }],
  farm: [{ name: "Golden Orchard", say: "Double harvest", m: s => { s.income *= 2; } }, { name: "Market", say: "+5% interest on your gold (max 60)", m: s => { s.interest = (s.interest || 0) + 0.05; s.intCap = Math.max(s.intCap || 40, 60); } }],
  owl: [{ name: "Eagle Eye", say: "Can hit anything on the whole map", m: s => { s.range = 2000; } }, { name: "Assassin", say: "Knocks out non-bosses under 50%; 30% crits", m: s => { s.execute = 0.5; s.crit = Math.max(s.crit || 0, 0.3); } }],
  zap: [{ name: "Storm Spire", say: "+5 jumps and a hurting aura", m: s => { s.chain += 5; s.aura = Math.max(s.aura || 0, 25); } }, { name: "Overload", say: "Every hit stuns 0.6 s; 4× vs shields", m: s => { s.stun = [1, 0.6]; s.shieldX = 4; } }],
  barracks: [{ name: "Knight Hall", say: "Soldiers twice as tough, take half damage", m: s => { s.shp *= 2; s.sarmor = 0.5; } }, { name: "Ranger Lodge", say: "Soldiers shoot from range, even at flyers", m: s => { s.sranged = true; } }],
  beacon: [{ name: "Lighthouse", say: "Much wider; towers in its light +25% range", m: s => { s.range *= 1.6; s.lightBuff = 0.25; } }, { name: "Singularity", say: "Pulses pull enemies back and slow them a lot", m: s => { s.knock = 35; s.slow = { f: 0.4, t: 1.5 }; } }],
  bank: [{ name: "Treasury", say: "Interest limit +100", m: s => { s.icap += 100; } }, { name: "Investor", say: "+60 gold every wave", m: s => { s.div = (s.div || 0) + 60; } }],
};
// ---- new enemies: sapper + 3 phase bosses ----
Object.assign(ENEMIES, {
  sapper:   { cozy: "Sapper Mole", space: "Saboteur Drone", hp: 75, spd: 70, gold: 10, lives: 1, size: 40, cost: 6, sapper: true, atk: 4, weak: ["phys"] },
  bossShield: { cozy: "Turtle Titan", space: "Bulwark", hp: 2600, spd: 24, gold: 160, lives: 10, size: 100, cost: 120, armor: 3, boss: true, front: true, img: "boss",
    phases: "Front shield blocks 80% — hit it from behind (towers it has already passed). Below 40% the shield breaks and it charges." },
  bossEmp: { cozy: "Thunder Owl", space: "EMP Titan", hp: 2400, spd: 25, gold: 160, lives: 10, size: 96, cost: 120, armor: 2, boss: true, emp: true, img: "boss",
    phases: "Every 9 s it shuts down towers near it for 3 s — spread your towers out. Below 50% it pulses every 6 s." },
  bossSplit: { cozy: "Slime King", space: "Hydra Core", hp: 2200, spd: 25, gold: 160, lives: 10, size: 96, cost: 120, boss: true, splitter: true, img: "split",
    phases: "At 2/3 and 1/3 health it splits off two big spawn — be ready for three fights." },
  spawnling: { cozy: "Slime Prince", space: "Hydra Bud", hp: 600, spd: 34, gold: 30, lives: 3, size: 66, cost: 30, img: "split", res: ["phys"] },
});
GAP.sapper = 0.8;
ENEMIES.boss.phases = "Calls little helpers every few seconds.";
// per-map final boss, power grid, fog
Object.assign(MAPS[3], { bossType: "bossEmp", fog: true });
Object.assign(MAPS[5], { bossType: "bossSplit" });
Object.assign(MAPS[6], { bossType: "bossSplit", power: true });
Object.assign(MAPS[7], {});
Object.assign(MAPS[9], { bossType: "bossSplit" });
Object.assign(MAPS[11], { bossType: "bossShield" });
MAPS.push({ cozy: "Misty Marsh", space: "Nebula Fog", lvl: 4.5, waves: 15, gold: 440, fog: true, power: true, hiddenPath: 2, bossType: "bossShield", side: ["clean5", "nosell"],
  say: "Thick fog and a power grid. Scout to see the waves and find the hidden side path; keep your generators safe.",
  paths: [[[-1, 2], [6, 2], [6, 6], [13, 6], [13, 2], [20, 2]], [[-1, 8], [9, 8], [9, 6], [13, 6], [13, 2], [20, 2]], [[4, 11], [4, 9], [9, 9], [9, 8], [9, 6], [13, 6], [13, 2], [20, 2]]],
  ore: [[1, 5], [17, 8]], depot: [[16, 5]],
  grid: ["..ff....ww....ff....", "..ff....ww..........", "#######......#######", "......#..hh..#......", ".hh...#..hh..#..ww..", ".hh...#......#..ww..",
         "......########......", "..ww.....#..........", "##########.ff...hh..", "....######.ff...hh..", "....#..............."] });
for (const [x, y] of MAPS[12].ore) { const r = MAPS[12].grid[y]; MAPS[12].grid[y] = r.slice(0, x) + "o" + r.slice(x + 1); }
for (const [x, y] of MAPS[12].depot) { const r = MAPS[12].grid[y]; MAPS[12].grid[y] = r.slice(0, x) + "d" + r.slice(x + 1); }
WORLD.pos[12] = [69, 93]; WORLD.edges.push([5, 12], [12, 11]);
// final-boss type in waves
const _waveFor = waveFor;
waveFor = function (mi, w, total) { const wv = _waveFor(mi, w, total); const bt = MAPS[mi].bossType; if (bt && w === total - 1) for (const g of wv.groups) if (g.t === "boss" && !g.mini) g.t = bt;
  if (MAPS[mi].power && w >= 3 && w % 2 === 1) wv.groups.push({ t: "sapper", n: 1 + Math.floor(w / 6), p: w % (MAPS[mi].paths.length || 1) });
  return wv; };
// ---- weather (per wave) ----
const WEATHER = {
  clear: { icon: "☀️", name: "Clear", say: "" },
  rain:  { icon: "🌧️", name: "Rain", say: "Fire −30%", dmg: { fire: 0.7 } },
  snap:  { icon: "🥶", name: "Cold snap", say: "Frost +40%, enemies 5% slower", dmg: { frost: 1.4 }, spd: 0.95 },
  wind:  { icon: "🌬️", name: "Gale", say: "Flyers 40% faster", fly: 1.4 },
  fog:   { icon: "🌫️", name: "Fog", say: "All towers −15% range", range: 0.85 },
  heat:  { icon: "🔥", name: "Heatwave", say: "Fire +30%, frost −30%", dmg: { fire: 1.3, frost: 0.7 } },
};
function weatherFor(mi, w) { if (w < 2) return "clear"; const x = Math.sin(mi * 127.1 + w * 311.7) * 43758.5453, r = x - Math.floor(x); if (r < 0.55) return "clear"; return ["rain", "snap", "wind", "fog", "heat"][Math.floor((r - 0.55) / 0.45 * 5) % 5]; }
// ---- expedition (roguelite run) ----
const RELICS = {
  glass: { icon: "🔮", name: "Glass Cannon", say: "Towers +25% damage, but −5 lives now" },
  miser: { icon: "👛", name: "Miser's Purse", say: "+30% gold from knock-outs, towers cost 15% more" },
  trigger: { icon: "⚡", name: "Hair Trigger", say: "Towers 15% faster, −10% range" },
  stone: { icon: "🪨", name: "Stone Heart", say: "+6 lives now, −15% gold from knock-outs" },
  frostH: { icon: "❄️", name: "Frozen Heart", say: "Frost +40%, fire −25%" },
  ember: { icon: "🔥", name: "Ember Crown", say: "Fire +40%, frost −25%" },
  goose: { icon: "🪿", name: "Golden Goose", say: "+120 gold at the start of each map, no interest" },
  lens: { icon: "🔭", name: "Long Lens", say: "+15% range, −10% damage" },
  thorn: { icon: "🌵", name: "Thorn Gate", say: "1 in 4 leaks costs no life; enemies 8% faster" },
  magnet: { icon: "🧲", name: "Coin Magnet", say: "+2 gold per knock-out, powers recharge 40% slower" },
};
const EXP_LEN = 8, EXP_POOL = [0, 1, 2, 3, 4, 5, 6, 12];
const EXP_UPGRADES = {
  sharp: { icon: "🗡️", name: "Sharper Ammo", say: "All towers +10% damage (stacks)" },
  purse: { icon: "💰", name: "Bigger Purse", say: "+60 starting gold on every map (stacks)" },
  vets: { icon: "🎖️", name: "Veteran Crews", say: "New towers start at rank 1 with a perk" },
  medic: { icon: "❤️", name: "Field Medic", say: "+4 lives now" },
};
const EXP_EVENTS = {
  merchant: { icon: "🧳", name: "Travelling merchant", say: "Buy a relic for 120 coins." },
  cursed: { icon: "🗿", name: "Cursed shrine", say: "Take a strong relic for free — but the next 2 maps' enemies have +20% health." },
  mercs: { icon: "🛡️", name: "Mercenaries", say: "Pay 80 coins: +3 traps and +2 barricades on the next map." },
  spring: { icon: "⛲", name: "Healing spring", say: "+3 lives, free." },
};
// ---- versus (against a computer rival) ----
const SENDS = [
  { t: "grunt", cost: 12, inc: 1 }, { t: "runner", cost: 15, inc: 1 }, { t: "flyer", cost: 24, inc: 2 }, { t: "armor", cost: 36, inc: 3 }, { t: "healer", cost: 30, inc: 2 }, { t: "boss", cost: 320, inc: 25 },
];
const AIS = {
  rusher: { icon: "🐗", name: "Rusher", say: "Sends lots of enemies early, builds a thin defence." },
  turtle: { icon: "🐢", name: "Turtle", say: "Builds a big defence, then sends huge late waves." },
  greedy: { icon: "🦊", name: "Greedy", say: "Grows its income first, then floods you." },
};
const VS_WAVES = 20;
// ---- puzzles: fixed gold, fixed pieces, one fixed fight. "sol" is a known solution (used by the tests). ----
const PUZZLES = [
  { id: 1, name: "First Steps", map: 0, pieces: { bolt: 2 }, wave: [["grunt", 10]], par: 2, hp: 0.8, say: "Two slingers. Ten dust bunnies. Hold the road.", sol: [["bolt", 6, 4], ["bolt", 9, 5]] },
  { id: 2, name: "Wings", map: 0, pieces: { bolt: 1, sky: 1 }, wave: [["flyer", 7], ["grunt", 4]], par: 2, hp: 0.6, say: "Flyers go straight for the keep.", sol: [["sky", 13, 5], ["bolt", 6, 4]] },
  { id: 3, name: "Hard Shell", map: 0, pieces: { zap: 1, bolt: 1 }, wave: [["armor", 5]], par: 2, hp: 0.66, say: "Beetles shrug off arrows. Magic melts them.", sol: [["zap", 6, 4], ["bolt", 9, 5]] },
  { id: 4, name: "Shield Wall", map: 1, pieces: { zap: 1, bolt: 2 }, wave: [["shield", 7]], par: 3, hp: 1.7, say: "Lightning cracks shields.", sol: [["zap", 8, 4], ["bolt", 6, 6], ["bolt", 12, 6]] },
  { id: 5, name: "Medic!", map: 0, pieces: { owl: 1, bolt: 2 }, wave: [["grunt", 10], ["healer", 4]], par: 3, hp: 1.4, say: "Knock out the healers first — set the aim.", sol: [["owl", 9, 5, "commander"], ["bolt", 6, 4], ["bolt", 11, 7]] },
  { id: 6, name: "Fork", map: 2, pieces: { frost: 1, bolt: 2, boom: 1 }, wave: [["runner", 14]], par: 4, hp: 2.29, say: "Runners choose the weaker road.", sol: [["frost", 3, 4], ["bolt", 3, 6], ["boom", 2, 4], ["bolt", 12, 4]] },
  { id: 7, name: "Ghosts", map: 4, pieces: { beacon: 1, bolt: 2 }, wave: [["stealth", 6]], par: 3, hp: 0.99, say: "You can't hit what you can't see.", sol: [["beacon", 5, 4], ["bolt", 7, 4], ["bolt", 5, 2]] },
  { id: 8, name: "Jelly Jam", map: 0, pieces: { boom: 2 }, wave: [["split", 6]], par: 2, hp: 0.96, say: "They split when popped. Fire works best.", sol: [["boom", 6, 4], ["boom", 9, 5]] },
  { id: 9, name: "Maze Runner", map: 8, pieces: { wall: 12, bolt: 3 }, wave: [["grunt", 14]], par: 3, hp: 0.8, say: "Twelve walls, three slingers. Squeeze them through a gap.", sol: [["wall", 9, 0], ["wall", 9, 1], ["wall", 9, 2], ["wall", 9, 3], ["wall", 9, 4], ["wall", 9, 5], ["wall", 9, 6], ["wall", 9, 7], ["wall", 9, 8], ["wall", 9, 9], ["bolt", 8, 7], ["bolt", 10, 7], ["bolt", 10, 9]] },
  { id: 10, name: "Commander", map: 1, pieces: { owl: 1, boom: 1, bolt: 1 }, wave: [["drummer", 2], ["grunt", 14]], par: 3, hp: 1.65, say: "The drummer makes everyone faster.", sol: [["owl", 8, 4, "commander"], ["boom", 8, 6], ["bolt", 12, 6]] },
  { id: 11, name: "Speedsters", map: 0, pieces: { frost: 1, bolt: 2 }, wave: [["runner", 16]], par: 3, hp: 1.04, say: "Too fast to catch — unless they're cold.", sol: [["frost", 6, 4], ["bolt", 6, 6], ["bolt", 9, 5]] },
  { id: 12, name: "Diggers", map: 0, pieces: { frost: 1, boom: 1, bolt: 1 }, wave: [["burrow", 6]], par: 3, hp: 0.68, say: "They hide underground — slow them so they surface near you.", sol: [["frost", 6, 4], ["boom", 9, 5], ["bolt", 6, 6]] },
  { id: 13, name: "Big Badger", map: 0, pieces: { bolt: 3, frost: 1 }, wave: [["boss", 1]], par: 4, hp: 0.51, up: true, gold: 400, say: "One boss. Upgrades allowed.", sol: [["bolt", 6, 4, 1], ["bolt", 9, 5, 1], ["frost", 6, 6], ["bolt", 11, 7, 1]] },
  { id: 14, name: "Mixed Bag", map: 1, pieces: { bolt: 2, sky: 1, zap: 1 }, wave: [["grunt", 8], ["flyer", 4], ["armor", 3]], par: 4, hp: 1.31, say: "A bit of everything.", sol: [["zap", 8, 4], ["bolt", 6, 6], ["sky", 9, 8], ["bolt", 12, 6]] },
  { id: 15, name: "Grand Defence", map: 3, pieces: { bolt: 3, boom: 2, frost: 1, sky: 1, zap: 1 }, wave: [["grunt", 12], ["armor", 4], ["flyer", 6], ["shield", 4], ["boss", 1]], par: 8, hp: 0.66, up: true, gold: 300, say: "Everything you've learned.", sol: [["frost", 8, 5], ["zap", 10, 5], ["boom", 8, 6], ["boom", 10, 6], ["bolt", 7, 3], ["bolt", 10, 3], ["sky", 15, 9], ["bolt", 13, 8]] },
];
ACHIEVEMENTS.push(
  { id: "vsWin", icon: "⚔️", name: "Rivalry", say: "Beat a computer rival in Versus" },
  { id: "vsAll", icon: "🏅", name: "Unbeatable", say: "Beat all 3 rival personalities" },
  { id: "expWin", icon: "🧭", name: "Expedition Leader", say: "Finish an expedition" },
  { id: "puz5", icon: "🧩", name: "Puzzler", say: "Solve 5 puzzles" },
  { id: "puzAll", icon: "🧠", name: "Mastermind", say: "Solve all 15 puzzles" },
  { id: "legend", icon: "🌟", name: "Legendary", say: "Raise a tower to a legendary form" },
  { id: "bossPh", icon: "🐢", name: "Titan Slayer", say: "Defeat a phase boss" });
