/* Lantern Keep — Kingdom (2026-12-28 Barbara: "like a kingdom you have to get people and build houses and expand your
   territory using resources like a king … special heroes and altars … monsters attacking you and other AI which are also very good").
   All the numbers live here. Times are seconds, distances are tiles. */
"use strict";
const K = window.K = {};
K.TILE = 32; K.W = 80; K.H = 80;
// terrain: 0 grass, 1 forest (wood), 2 rocks (stone), 3 water, 4 mountain, 5 gold, 6 meadow (good farmland)
K.T = { GRASS: 0, FOREST: 1, ROCK: 2, WATER: 3, MOUNT: 4, GOLD: 5, MEADOW: 6 };
K.BLOCKED = t => t === 3 || t === 4;
K.DEPOSIT = { 1: 160, 2: 260, 5: 420 };   // how much a forest / rock / gold tile holds

K.RES = ["food", "wood", "stone", "gold"];
K.START = { food: 220, wood: 220, stone: 110, gold: 60 };
K.GROW_EVERY = 6;          // a new person arrives every 6 s while there is room and food
K.GROW_FOOD = 15;          // and costs this much food
K.EAT = 0.035;             // food each person eats per second
K.TAX = 0.3;               // gold per second from the castle

// buildings. size in tiles, claim = how far it spreads your land, workers = jobs, rate = per worker per second
K.B = {
  castle:   { name: "Castle", size: 3, hp: 3200, claim: 8, cap: 6, build: 0, cost: {}, range: 6.5, dmg: 22, rate: 1.2, desc: "Your home. If it falls, the kingdom is lost." },
  house:    { name: "House", size: 1, hp: 220, claim: 2, cap: 4, build: 6, cost: { wood: 30 }, desc: "4 people move in as soon as it is built." },
  farm:     { name: "Farm", size: 2, hp: 260, claim: 2, build: 8, cost: { wood: 45 }, workers: 2, res: "food", rate: 0.5, desc: "Grows food. Meadows (light green) grow 30% more." },
  lumber:   { name: "Lumber Camp", size: 1, hp: 260, claim: 2, build: 6, cost: { wood: 35 }, workers: 3, res: "wood", rate: 0.45, needs: 1, reach: 4, desc: "Chops wood. Build it next to a forest." },
  quarry:   { name: "Quarry", size: 1, hp: 300, claim: 2, build: 8, cost: { wood: 50 }, workers: 3, res: "stone", rate: 0.26, needs: 2, reach: 4, desc: "Cuts stone. Build it next to grey rocks." },
  goldmine: { name: "Gold Mine", size: 1, hp: 320, claim: 2, build: 10, cost: { wood: 60, stone: 30 }, workers: 2, res: "gold", rate: 0.22, needs: 5, reach: 2, desc: "Digs gold. Build it right next to a gold deposit." },
  barracks: { name: "Barracks", size: 2, hp: 750, claim: 2, build: 14, cost: { wood: 100, stone: 40 }, desc: "Trains your army. Upgrade it to a War Camp for riders, mages and catapults." },
  tower:    { name: "Watchtower", size: 1, hp: 650, claim: 3, build: 12, cost: { wood: 30, stone: 70 }, range: 6, dmg: 17, rate: 1, desc: "Shoots arrows at monsters and enemy soldiers." },
  outpost:  { name: "Outpost", size: 1, hp: 520, claim: 6, build: 12, cost: { wood: 70, stone: 40 }, range: 4.5, dmg: 7, rate: 0.9, edge: 4, desc: "Claims new land. Can be built up to 4 tiles past your border." },
  altar:    { name: "Altar", size: 2, hp: 650, claim: 2, build: 16, cost: { stone: 120, gold: 60 }, desc: "Pick a god. Each altar gives a blessing and a power you can call on." },
  herohall: { name: "Hero Hall", size: 2, hp: 950, claim: 2, build: 18, cost: { wood: 120, stone: 100, gold: 60 }, desc: "Recruit heroes. Fallen heroes come back here." },
  market:   { name: "Market", size: 2, hp: 380, claim: 2, build: 10, cost: { wood: 80 }, desc: "Trade 100 of one thing for 50 of another." },
};
K.BUILD_ORDER = ["house", "farm", "lumber", "quarry", "goldmine", "barracks", "tower", "outpost", "altar", "herohall", "market"];

// soldiers (from the barracks). Each one is a person from your kingdom.
K.U = {
  villager: { name: "Villager", hp: 40, dmg: 2, range: 0.8, rate: 1, speed: 1.6 },
  soldier: { name: "Soldier", hp: 125, dmg: 10, range: 0.85, rate: 1, speed: 1.8, cost: { food: 30, gold: 10 }, time: 6 },
  archer:  { name: "Archer", hp: 70, dmg: 8, range: 5, rate: 0.9, speed: 1.8, cost: { food: 25, wood: 25, gold: 10 }, time: 7, shoots: 1 },
  knight:  { name: "Knight", hp: 320, dmg: 18, range: 0.9, rate: 0.9, speed: 2.4, cost: { food: 60, gold: 45 }, time: 10 },
  // 2026-12-29 Barbara: "like the anime there will be soldiers more and stuff" — more kinds of troops, a War Camp upgrade, ranks and a war horn
  spear:   { name: "Spearman", hp: 140, dmg: 9, range: 1.1, rate: 1, speed: 1.8, cost: { food: 30, wood: 20 }, time: 6, vsBig: 2.5, desc: "Cheap. Hits big things (knights, trolls, golems, bosses) 2.5× as hard." },
  healer:  { name: "Healer", hp: 80, dmg: 3, range: 0.8, rate: 1, speed: 1.9, cost: { food: 35, gold: 30 }, time: 8, heals: 9, desc: "Heals hurt friends close by. Keep them behind the fighters." },
  rider:   { name: "Rider", hp: 230, dmg: 14, range: 0.9, rate: 1, speed: 3.5, cost: { food: 55, gold: 35 }, time: 9, camp: 1, desc: "Fast horse rider. First to every fight." },
  mage:    { name: "Battle Mage", hp: 90, dmg: 15, range: 4.5, rate: 0.8, speed: 1.8, cost: { food: 30, gold: 55 }, time: 10, shoots: 2, aoe: 1.1, camp: 1, desc: "Magic bolts that splash and go straight through armour." },
  catapult:{ name: "Catapult", hp: 260, dmg: 45, range: 7.5, rate: 0.3, speed: 1.1, cost: { wood: 120, stone: 60, gold: 20 }, time: 14, shoots: 3, aoe: 1.3, vsBld: 3, camp: 1, desc: "Throws big rocks very far. Smashes buildings 3× as hard." },
};
// 2026-12-29 Barbara: "make the barracks easier to train people" — for human rulers: troops cost 30% less, train 40% faster,
// up to 10 in line, and new recruits come from outside (if there is room) instead of taking your workers.
K.EASY_TRAIN = { cost: 0.7, time: 0.6, queue: 10 };
K.TROOPS = ["soldier", "spear", "archer", "healer", "knight", "rider", "mage", "catapult"];
K.EQUIP = { max: 5, step: 0.15, cost: lvl => ({ gold: 50 * lvl }) }; // soldiers' weapons (+15% damage a level) and armour (+15% health a level), levels 1–5
K.TOWER = { cost: { gold: 10 }, max: 5, dmg: [17, 50, 95, 145, 200] }; // watchtower levels 1–5: damage per arrow
K.CAMP = { cost: { wood: 150, stone: 150, gold: 100 }, time: 20, fast: 0.7 }; // barracks → War Camp: riders, mages, catapults, and 30% quicker training
K.RANKS = [0, 3, 7, 12];   // kills for ★ ★★ ★★★ — each star is +15% health and damage
K.HORN = { cd: 60, len: 12, dmg: 1.3, speed: 1.3 };  // war horn: the whole army charges
// heroes: same names as the old Lantern Keep
K.HERO = {
  knight: { name: "Captain Pip", img: "art/hero_knight_cozy.png", gold: 150, hp: 950, dmg: 28, range: 0.95, rate: 1, speed: 2.2,
    power: "Shield Bash", pdesc: "Knocks out every enemy close by for 2 seconds and hits them for 70.", cd: 12, aura: "Soldiers near Pip hit 20% harder." },
  mage: { name: "Sage Willow", img: "art/hero_mage_cozy.png", gold: 180, hp: 520, dmg: 24, range: 4.5, rate: 0.9, speed: 2, shoots: 2,
    power: "Fireball", pdesc: "A fireball that hits everything in a big circle for 160.", cd: 10, aura: "Her magic bolts burn through armour." },
  ranger: { name: "Ranger Bramble", img: "art/hero_ranger_cozy.png", gold: 160, hp: 580, dmg: 19, range: 6, rate: 1.4, speed: 2.5, shoots: 1,
    power: "Arrow Rain", pdesc: "14 arrows rain down on an area, 25 each.", cd: 14, aura: "Each monster Bramble defeats gives +3 gold." },
};
K.HERO_REVIVE = 40;
// gods for altars: a blessing that is always on, and a power with a cool-down
K.GOD = {
  sun: { name: "Altar of the Sun", col: "#f5c45c", bless: "Your units and buildings slowly heal. People arrive 20% faster.", power: "Sunburst", pdesc: "Heals every unit and building in your kingdom by 40%.", cd: 90 },
  storm: { name: "Altar of Storms", col: "#8fb8ff", bless: "Lightning strikes a monster near your land every 6 seconds.", power: "Thunderstorm", pdesc: "12 lightning bolts hit enemies around the spot you pick.", cd: 75 },
  harvest: { name: "Altar of the Harvest", col: "#7fd36b", bless: "Farms and lumber camps make 25% more.", power: "Great Harvest", pdesc: "+250 food and +150 wood right now.", cd: 100 },
};
// monsters (cute ones, like the Lantern Keep cover)
K.M = {
  slime:  { name: "Slime", hp: 60, dmg: 5, range: 0.8, rate: 1, speed: 1.3, gold: 2, col: "#7fd36b" },
  beetle: { name: "Beetle", hp: 150, dmg: 9, range: 0.8, rate: 1, speed: 1.1, armor: 0.35, gold: 4, col: "#8a5a33" },
  bat:    { name: "Bat", hp: 45, dmg: 6, range: 0.8, rate: 1.2, speed: 2.8, gold: 2, col: "#8b6fd0", fly: 1 },
  mole:   { name: "Mole Brute", hp: 420, dmg: 22, range: 0.9, rate: 0.8, speed: 1, gold: 10, col: "#7a5236", wrecker: 1 },
  golem:  { name: "Stone Golem", hp: 1300, dmg: 40, range: 1.1, rate: 0.6, speed: 0.8, gold: 60, col: "#9aa7b4", boss: 1, wrecker: 1, armor: 0.3 },
  wyrm:   { name: "Ember Wyrm", hp: 2600, dmg: 30, range: 3, rate: 0.7, speed: 1.4, gold: 120, col: "#e0603a", boss: 1, fly: 1, splash: 1.6 },
};
// 2026-12-28 Barbara: "add more monsters in the wild". They live out in the wild land (not in anyone's kingdom), wander near home,
// attack anyone who comes close and give gold when beaten. New ones keep turning up, a few more as the waves go on.
Object.assign(K.M, {
  boar:   { name: "Thornback Boar", hp: 180, dmg: 11, range: 0.8, rate: 1, speed: 1.9, gold: 8, col: "#8b5a3c", wild: 1, desc: "Lives in the grass and woods. Charges at anyone who comes close." },
  spider: { name: "Moss Spider", hp: 110, dmg: 9, range: 0.8, rate: 1.3, speed: 2.1, gold: 6, col: "#4d6b3a", wild: 1, desc: "Hides in forests and bites woodcutters." },
  crab:   { name: "Rock Crab", hp: 300, dmg: 12, range: 0.8, rate: 0.8, speed: 0.9, armor: 0.4, gold: 12, col: "#a7988a", wild: 1, desc: "Sits in the rocks and gold. Its shell blocks a lot of damage." },
  troll:  { name: "Bog Troll", hp: 900, dmg: 32, range: 1, rate: 0.6, speed: 1.1, gold: 45, col: "#6f8f6a", wild: 1, desc: "A big troll by the water. Bring an army." },
});
K.WILD = { start: 18, max: 36, every: 8, aggro: 3.2, leash: 8 };
K.LAIR_HP = 1800; K.LAIR_GOLD = 250;
K.FIRST_WAVE = 150; K.WAVE_EVERY = 90;
// 2026-12-29 Barbara: "make random monsters attack". Surprise raids at random times, at one random kingdom, from a random side.
// Kinds: a pack of wild monsters leaves home and charges, a band sneaks out of the woods, or bats swoop in.
K.RAID = { first: 100, min: 25, max: 55, quiet: 15 };
// what comes in wave n (1, 2, 3 …)
K.wave = n => {
  const list = [], add = (k, c) => { for (let i = 0; i < c; i++) list.push(k); };
  add("slime", 2 + Math.floor(n * 1.1));
  if (n >= 2) add("bat", Math.floor(n * 0.6));
  if (n >= 4) add("beetle", Math.floor((n - 2) * 0.6));
  if (n >= 7) add("mole", Math.floor((n - 5) * 0.5));
  if (n >= 6 && n % 6 === 0) add(n % 12 === 0 ? "wyrm" : "golem", 1 + Math.floor(n / 18));
  return list;
};

// rival kings (original). style changes how the AI plays.
K.RIVALS = [
  { name: "Queen Ilsa of Thornmere", short: "Thornmere", col: "#5d8fe0", roof: "#3a64b0", style: "builder", say: "Builds a strong, rich kingdom, then attacks with a big army." },
  { name: "Warlord Brakka of Ashfen", short: "Ashfen", col: "#d0503c", roof: "#9a3324", style: "raider", say: "Trains soldiers early and raids often." },
];
K.PLAYER_COL = { col: "#f5c45c", roof: "#d0823a" };
K.DIFF = {
  easy: { name: "Easy", eco: 0.8, army: 0.8, attackAt: 720, mon: 0.75 },
  normal: { name: "Normal", eco: 1.05, army: 1, attackAt: 480, mon: 1 },
  hard: { name: "Hard", eco: 1.3, army: 1.25, attackAt: 330, mon: 1.2 },
};
K.GOALS = [
  { id: "pop12", text: "Grow to 12 people", test: s => s.k[0].pop >= 12, gold: 40 },
  { id: "farm2", text: "Build 2 farms", test: s => s.count(0, "farm") >= 2, gold: 30 },
  { id: "outpost", text: "Build an outpost to claim new land", test: s => s.count(0, "outpost") >= 1, gold: 50 },
  { id: "wave3", text: "Survive 3 monster waves", test: s => s.waveN >= 4, gold: 60 },
  { id: "gold", text: "Build a gold mine", test: s => s.count(0, "goldmine") >= 1, gold: 40 },
  { id: "altar", text: "Build an altar", test: s => s.count(0, "altar") >= 1, gold: 60 },
  { id: "hero", text: "Recruit a hero", test: s => s.units.some(u => u.f === 0 && u.hero), gold: 80 },
  { id: "pop30", text: "Grow to 30 people", test: s => s.k[0].pop >= 30, gold: 100 },
  { id: "lair", text: "Destroy a monster lair", test: s => s.stats.lairs >= 1, gold: 150 },
  { id: "land", text: "Own the most land", test: s => s.land(0) > Math.max(s.land(1), s.land(2)), gold: 120 },
  { id: "rival", text: "Defeat a rival kingdom", test: s => !s.k[1].alive || !s.k[2].alive, gold: 300 },
  { id: "king", text: "Defeat both rivals and become High King", test: s => !s.k[1].alive && !s.k[2].alive, gold: 0 },
];

// multiplayer: quick messages friends can send (no free typing)
K.CHAT = ["Hello!", "Help me!", "Let's attack together!", "Watch out, monsters!", "Nice one!", "Thank you!", "Let's be friends!", "I'm coming for you!", "Good game!"];
