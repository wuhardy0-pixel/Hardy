/* Lantern Keep — hero adventures (2026-12-29, Barbara: "yes do hero adventures next", stage 3 of the Living Kingdom plan).
   Heroes leave the kingdom on expeditions to six places on the map (crypt, mines, ice caves, ember halls, the underground city of
   the Lumen folk, a star tower). Each expedition is a row of rooms; at each room you choose what the hero does (fight, sneak,
   use magic, answer a riddle, free prisoners, trade with the Lumen folk…). They come back with gold, equipment, rescued people
   and legendary artifacts — but while they are away, the kingdom is less protected. Heroes have skill trees and equipment, and
   remember their deeds. Also here: achievements that unlock banners, castle styles and decorations (kept in this browser). */
"use strict";
(function () {
  const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], H = () => K.story.h;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------------- data ----------------
  Object.assign(K.ARTS, {
    lumen: { name: "Lumen Crystal", desc: "Your buildings slowly repair themselves." },
    boots: { name: "Seven-League Boots", desc: "Your heroes move 30% faster." },
    tome: { name: "Tome of Ages", desc: "Your heroes learn 50% faster." },
    aegis: { name: "Aegis of Dawn", desc: "Your castle is 50% tougher." },
  });
  K.SITES = [
    { kind: "crypt", name: "The Sunken Crypt", diff: 1, foe: "a Bone Knight", boss: "the Crypt King", art: "aegis", col: "#7a7f8f" },
    { kind: "mine", name: "The Whispering Mines", diff: 1, foe: "a Tunnel Worm", boss: "the Mole Queen", art: "boots", col: "#8a6a4a" },
    { kind: "frost", name: "Frostfang Caves", diff: 2, foe: "an Ice Troll", boss: "the Frost Wyrmling", art: "seed", col: "#8fb8e0" },
    { kind: "ember", name: "The Ember Halls", diff: 2, foe: "a Lava Hound", boss: "the Ember Giant", art: "lantern", col: "#d0603a" },
    { kind: "lumen", name: "The Lost City of Lumen", diff: 3, foe: "a Crystal Sentinel", boss: "the Shadow in the Deep", art: "lumen", col: "#7fd3c0" },
    { kind: "tower", name: "Tower of the Star Sage", diff: 3, foe: "a Living Statue", boss: "the Star Sage's Golem", art: "tome", col: "#9b8fd6" },
  ];
  // skill trees: 3 paths of 3 steps for each hero; one point every level
  K.SKILLS = {
    knight: { paths: ["Shield", "Sword", "Leader"], list: [
      { id: "k1", p: 0, name: "Iron Skin", desc: "+20% health", eff: { hp: 0.2 } }, { id: "k2", p: 0, name: "Stand Firm", desc: "Heals 1% a second", eff: { regen: 0.01 } }, { id: "k3", p: 0, name: "Unbreakable", desc: "+40% health", eff: { hp: 0.4 } },
      { id: "k4", p: 1, name: "Sharp Blade", desc: "+15% damage", eff: { dmg: 0.15 } }, { id: "k5", p: 1, name: "Quick Bash", desc: "Shield Bash is ready 25% sooner", eff: { cd: 0.25 } }, { id: "k6", p: 1, name: "Champion", desc: "+30% damage, better at fights on adventures", eff: { dmg: 0.3, fight: 15 } },
      { id: "k7", p: 2, name: "Brave Heart", desc: "Better at fights on adventures", eff: { fight: 15 } }, { id: "k8", p: 2, name: "Quartermaster", desc: "Brings home 25% more gold", eff: { loot: 0.25 } }, { id: "k9", p: 2, name: "Hero of the People", desc: "Every adventure makes your people like you more", eff: { fame: 1 } } ] },
    mage: { paths: ["Fire", "Frost", "Wisdom"], list: [
      { id: "m1", p: 0, name: "Hot Hands", desc: "+15% damage", eff: { dmg: 0.15 } }, { id: "m2", p: 0, name: "Inferno", desc: "+25% damage", eff: { dmg: 0.25 } }, { id: "m3", p: 0, name: "Living Flame", desc: "+35% damage, magic is stronger on adventures", eff: { dmg: 0.35, magic: 15 } },
      { id: "m4", p: 1, name: "Ice Armour", desc: "+20% health", eff: { hp: 0.2 } }, { id: "m5", p: 1, name: "Quick Spells", desc: "Fireball is ready 25% sooner", eff: { cd: 0.25 } }, { id: "m6", p: 1, name: "Winter's Calm", desc: "Heals 1% a second", eff: { regen: 0.01 } },
      { id: "m7", p: 2, name: "Old Books", desc: "Removes a wrong answer from riddles", eff: { wisdom: 1 } }, { id: "m8", p: 2, name: "Arcane Eye", desc: "Magic is stronger on adventures", eff: { magic: 20 } }, { id: "m9", p: 2, name: "Scholar", desc: "Learns 30% faster", eff: { xp: 0.3 } } ] },
    ranger: { paths: ["Bow", "Shadows", "Wild"], list: [
      { id: "r1", p: 0, name: "Steady Aim", desc: "+15% damage", eff: { dmg: 0.15 } }, { id: "r2", p: 0, name: "Twin Arrows", desc: "+25% damage", eff: { dmg: 0.25 } }, { id: "r3", p: 0, name: "Rain of Arrows", desc: "Arrow Rain is ready 30% sooner", eff: { cd: 0.3 } },
      { id: "r4", p: 1, name: "Soft Steps", desc: "Better at sneaking on adventures", eff: { sneak: 15 } }, { id: "r5", p: 1, name: "Swift", desc: "Moves 20% faster", eff: { speed: 0.2 } }, { id: "r6", p: 1, name: "Ghost", desc: "Much better at sneaking, spots traps", eff: { sneak: 20, traps: 1 } },
      { id: "r7", p: 2, name: "Forager", desc: "Heals 1% a second", eff: { regen: 0.01 } }, { id: "r8", p: 2, name: "Treasure Nose", desc: "Brings home 30% more gold", eff: { loot: 0.3 } }, { id: "r9", p: 2, name: "Beast Friend", desc: "+20% health, better at fights on adventures", eff: { hp: 0.2, fight: 10 } } ] },
  };
  const GEAR = {
    weapon: [["Sunsteel Sword", { dmg: 0.1 }], ["Oak Longbow", { dmg: 0.12 }], ["Ember Staff", { dmg: 0.15 }], ["Moonblade", { dmg: 0.25 }], ["Dragonbone Axe", { dmg: 0.35 }]],
    armor: [["Mossweave Cloak", { hp: 0.12, sneak: 5 }], ["Bronze Mail", { hp: 0.18 }], ["Frost-Silk Robe", { hp: 0.15, magic: 5 }], ["Knight's Plate", { hp: 0.3 }], ["Starlight Mail", { hp: 0.4 }]],
    charm: [["Lucky Acorn", { loot: 0.2 }], ["Owl Feather", { wisdom: 1 }], ["Shadow Ring", { sneak: 15 }], ["Phoenix Pin", { regen: 0.008 }], ["Lion Badge", { fight: 12 }], ["Hourglass Charm", { cd: 0.2 }]],
  };
  const RIDDLES = [
    ["What has keys but can't open a single door?", "A piano", ["A jailer", "A treasure chest"]],
    ["The more of them you take, the more you leave behind. What are they?", "Footsteps", ["Coins", "Apples"]],
    ["What has hands but can never clap?", "A clock", ["A statue", "A glove"]],
    ["What gets wetter the more it dries?", "A towel", ["The sea", "A sponge cake"]],
    ["What runs but never walks, and has a mouth but never talks?", "A river", ["A wolf", "The wind"]],
    ["What can you catch but never throw?", "A cold", ["A ball", "A fish"]],
    ["What has one eye but cannot see?", "A needle", ["A cyclops", "A potato"]],
    ["What has a neck but no head?", "A bottle", ["A giraffe", "A snake"]],
    ["The door has number stones: 4, 8, 12, … Which stone comes next?", "16", ["14", "20"]],
    ["A rune lock says: 7 + 5 × 2 = ?", "17", ["24", "19"]],
    ["What goes up but never comes down?", "Your age", ["A balloon", "Smoke"]],
    ["I'm tall when I'm young and short when I'm old. What am I?", "A candle", ["A tree", "A wizard"]],
    ["A lever puzzle: 3 rows of 4 gems. How many gems in all?", "12", ["7", "16"]],
    ["What has many teeth but never bites?", "A comb", ["A shark", "A saw"]],
  ];
  K.ACH = [
    { id: "pop100", name: "A Hundred Hearts", desc: "Have 100 people in your kingdom.", reward: ["banner", "purple"] },
    { id: "slayer", name: "Monster Slayer", desc: "Defeat a legendary monster (a golem, a wyrm or the dragon).", reward: ["decor", "statue"] },
    { id: "vault", name: "Treasure Vault", desc: "Hold 5,000 gold at once.", reward: ["castle", "sunstone"] },
    { id: "waves10", name: "Ten Waves Strong", desc: "Survive 10 monster waves.", reward: ["decor", "lanterns"] },
    { id: "conquer", name: "Conqueror", desc: "Live to see a rival kingdom fall.", reward: ["banner", "pink"] },
    { id: "empire", name: "Magnificent Castle", desc: "Grow your kingdom into an Empire.", reward: ["castle", "frost"] },
    { id: "adventure", name: "Into the Unknown", desc: "Bring a hero home from an adventure.", reward: ["decor", "flowers"] },
    { id: "relics", name: "Relic Hunter", desc: "Own 3 legendary artifacts.", reward: ["castle", "rose"] },
    { id: "spies", name: "Master of Whispers", desc: "Finish 5 spy missions successfully.", reward: ["banner", "teal"] },
    { id: "loved", name: "Beloved Ruler", desc: "Reach a loyalty of 85.", reward: ["decor", "fountain"] },
    { id: "peace", name: "Friend of Kings", desc: "Sign a peace treaty.", reward: ["banner", "green"] },
    { id: "legend", name: "Living Legend", desc: "Raise a hero to level 8.", reward: ["decor", "garden"] },
    { id: "victor", name: "Ruler of the Realm", desc: "Win a game in any way.", reward: ["castle", "starlight"] },
  ];
  K.LOOKS = {
    banner: { gold: { name: "Royal Gold", col: "#f5c45c", roof: "#d0823a" }, purple: { name: "Amethyst", col: "#a07ad8", roof: "#6a46a8" }, pink: { name: "Rose", col: "#e57aa8", roof: "#b04a7a" }, teal: { name: "Sea Glass", col: "#3fb8b0", roof: "#2a8580" }, green: { name: "Forest", col: "#6fc36a", roof: "#3a8a45" } },
    castle: { classic: { name: "Classic stone", pal: ["#b9ab9a", "#a39482", "#c9bba9"] }, sunstone: { name: "Sunstone", pal: ["#e6c67a", "#d0ac5a", "#f2d999"] }, frost: { name: "Frost", pal: ["#cfe0ee", "#b2c8dc", "#e6f0f8"] }, rose: { name: "Rosewood", pal: ["#d9a7a7", "#c48f8f", "#ecc4c0"] }, starlight: { name: "Starlight", pal: ["#7f86c9", "#6870b5", "#a3a9e0"] } },
    decor: { statue: "Hero statue", lanterns: "Lantern posts", flowers: "Flower beds", fountain: "Fountain", garden: "Royal garden" },
  };

  // ---------------- state ----------------
  function as(S, f) { const s = H().st(S, f), k = S.k[f]; if (!s.exps) { s.exps = []; s.items = []; s.itemN = 1; } if (!k.heroes) k.heroes = {}; return s; }
  function hd(k, h) { if (!k.heroes) k.heroes = {}; return k.heroes[h] || (k.heroes[h] = { skills: [], gear: {}, deeds: [], exps: 0 }); }
  function eff(S, f, h) { const k = S.k[f], d = hd(k, h), s = k.st || {}, o = { hp: 0, dmg: 0, cd: 0, regen: 0, speed: 0, fight: 0, sneak: 0, magic: 0, wisdom: 0, loot: 0, xp: 0, traps: 0, fame: 0 };
    const add = e => { for (const x in e) o[x] = (o[x] || 0) + e[x]; };
    for (const id of d.skills) { const sk = K.SKILLS[h].list.find(z => z.id === id); if (sk) add(sk.eff); }
    for (const sl in d.gear) { const it = (s.items || []).find(z => z.id === d.gear[sl]); if (it) add(it.eff); }
    if (K.hasArt(S, f, "boots")) o.speed += 0.3; if (K.hasArt(S, f, "tome")) o.xp += 0.5; if (K.hasArt(S, f, "heart")) o.dmg += 0; return o; }
  K.heroEff = eff;
  function sites(S) { if (S.sites) return S.sites; if (S.guest) return []; const cs = S.k.map(k => K.cen(K.get(S, k.castle) || { type: "castle", x: 40, y: 40 })), out = [];
    for (const D of K.SITES) { let best = null, bd = -1; for (let i = 0; i < 80; i++) { const x = 4 + Math.floor(rnd() * (K.W - 8)), y = 4 + Math.floor(rnd() * (K.H - 8)), t = S.map.t[K.idx(x, y)]; if (K.BLOCKED(t) || S.own[K.idx(x, y)] >= 0) continue;
        const d = Math.min(...cs.map(c => Math.hypot(c.x - x, c.y - y)), ...out.map(o => Math.hypot(o.x - x, o.y - y) * 1.4)); const want = 14 + D.diff * 6; const score = -Math.abs(d - want); if (score > bd || bd < 0 && best === null) { bd = score; best = { x, y }; } }
      out.push({ ...D, id: D.kind, x: (best || { x: 40 }).x + .5, y: (best || { y: 40 }).y + .5, cleared: 0 }); }
    return (S.sites = out); }
  const siteOf = (S, id) => sites(S).find(z => z.id === id);

  // ---------------- the adventure itself ----------------
  K.adv = {};
  function send(S, f, h, siteId) {
    const k = S.k[f], s = as(S, f), u = S.units.find(z => z.f === f && z.hero === h && z.hp > 0), site = siteOf(S, siteId); if (!u) return "That hero isn't in your kingdom right now."; if (!site) return "";
    if (s.exps.some(e => e.hero === h)) return "Already on an adventure.";
    const n = site.diff + 2, pool = ["fight", "riddle", "trap", "prison", "fork", "fight", "riddle"], rooms = [];
    for (let i = 0; i < n - 1; i++) rooms.push(i === 1 && site.kind === "lumen" ? "civ" : pick(pool.filter(r => r !== rooms[rooms.length - 1])));
    rooms.push("boss");
    const e = { id: s.itemN++, hero: h, site: site.id, lvl: u.lvl, xp: u.xp, hp: u.hp / u.maxhp, room: 0, rooms, t: 15, state: "go", loot: { gold: 0, items: [], arts: [], people: 0, xp: 0 }, log: ["Set out for " + site.name + "."] };
    S.fx.push({ kind: "ring", x: u.x, y: u.y, t: 0, life: 0.8, r: 2 }); S.units = S.units.filter(z => z !== u); S.idMap = null; // leaves the map
    s.exps.push(e); H().chron(S, f, K.HERO[h].name + " set out for " + site.name + ".", "star"); return ""; }
  function card(S, f, e) {
    const s = as(S, f), site = siteOf(S, e.site), hn = K.HERO[e.hero].name, first = hn.split(" ").pop(), type = e.rooms[e.room], fx = eff(S, f, e.hero), x = { exp: e.id, type };
    const odds = v => v >= 0.75 ? "Good odds" : v >= 0.5 ? "Risky" : "Very risky";
    let text = "", opts = [];
    if (type === "fight") { x.foe = site.foe; text = first + " meets " + site.foe + " guarding the next hall. It hasn't noticed " + first + " yet.";
      opts = [["Fight it", "fight"], ["Sneak past", "sneak"], ["Use magic", "magic"]].map(([l, how]) => H().L(l, { note: odds(chance(S, f, e, how)), act: how })); }
    else if (type === "riddle") { const R = pick(RIDDLES); x.ans = R[1]; let ans = shuffle([R[1]].concat(R[2])); if (fx.wisdom) { const wrong = ans.filter(a => a !== R[1]); ans = ans.filter(a => a !== wrong[0]); }
      text = "A stone door with a carved face. It speaks: \"" + R[0] + "\"" + (fx.wisdom ? " (" + first + "'s wisdom rules out one answer.)" : ""); opts = ans.map(a => H().L(a, { act: "ans" })); x.opts = ans; }
    else if (type === "trap") { text = first + " finds a room full of gold coins and old crowns. The floor tiles look… a little loose.";
      opts = [H().L("Grab everything", { note: "Double treasure — or a trap", act: "grab" }), H().L("Take only one chest", { act: "chest" }), H().L("Check for traps first", { note: fx.traps || e.hero === "ranger" ? "Safe and thorough" : "Takes time", act: "check" })]; }
    else if (type === "prison") { text = first + " hears voices behind iron bars: a merchant, a young knight and a family of villagers, held by " + site.foe + "s.";
      opts = [H().L("Free everyone", { note: "A hard fight", act: "free" }), H().L("Free only the knight", { note: "The knight can help in the next fight", act: "knight" }), H().L("Leave them", { dislikes: ["temple"], act: "leave" })]; }
    else if (type === "fork") { text = "The tunnel splits in two. From the left comes warm air and a smell of smoke. The right is silent and very cold.";
      opts = [H().L("Take the left tunnel", { act: "left" }), H().L("Take the right tunnel", { act: "right" })]; x.good = rnd() < 0.5 ? "left" : "right"; }
    else if (type === "civ") { text = first + " walks into a glowing city under the earth! Small people with lantern eyes — the Lumen folk — gather around, curious and a little afraid.";
      opts = [H().L("Trade gifts with them", { cost: { gold: 150 }, note: "Paid from your treasury", act: "trade" }), H().L("Ask them to be allies", { note: "Crystal guards for your kingdom", act: "ally" }), H().L("Steal their great crystal", { note: "Lots of gold — they won't forget", dislikes: ["temple"], act: "steal" })]; }
    else { text = first + " reaches the heart of " + site.name + ". " + site.boss[0].toUpperCase() + site.boss.slice(1) + " rises, guarding " + (site.cleared ? "an empty treasure room" : "the legendary " + K.ARTS[site.art].name) + "!";
      opts = [H().L("Fight with everything", { note: odds(chance(S, f, e, "boss")), act: "boss" }), H().L("Trick it", { note: odds(chance(S, f, e, "trick")), act: "trick" }), H().L("Give it half the treasure", { note: "Safe, but you lose half", act: "bribe" })]; }
    const c = { id: S.caseN++, ev: "adv", who: 0, name: hn + " — " + site.name, role: "an adventure · room " + (e.room + 1) + " of " + e.rooms.length + " · health " + Math.round(e.hp * 100) + "%", look: "hero:" + e.hero, from: -1, text, opts, t: 60, x, adv: 1 };
    s.court.unshift(c); e.state = "wait"; H().say(S, f, hn + " needs your decision! Open the Court.", "court"); if (f === 0 && !S.guest) K.sfx && K.sfx("bell"); }
  function chance(S, f, e, how) { const fx = eff(S, f, e.hero), site = siteOf(S, e.site), h = e.hero;
    const pow = e.lvl * 9 + (how === "fight" || how === "boss" ? fx.fight + (h === "knight" ? 18 : 0) : how === "sneak" || how === "trick" ? fx.sneak + (h === "ranger" ? 22 : 0) + (how === "trick" ? fx.wisdom * 10 + (h === "mage" ? 10 : 0) : 0) : how === "magic" ? fx.magic + (h === "mage" ? 25 : -10) : 0) + (e.helper ? 12 : 0);
    const danger = site.diff * 13 + e.room * 2 + (how === "boss" ? 10 : how === "trick" ? 6 : 0);
    return Math.max(0.15, Math.min(0.95, 0.55 + (pow - danger) / 50 + e.hp * 0.1 - 0.05)); }
  function hurt(e, n) { e.hp = Math.max(0, e.hp - n); }
  function gold(S, f, e, n) { const g = Math.round(n * (1 + eff(S, f, e.hero).loot)); e.loot.gold += g; return g; }
  function item(S, f, e, best) { const slot = pick(["weapon", "armor", "charm"]), list = GEAR[slot], i = Math.min(list.length - 1, Math.floor(rnd() * (list.length - 1.5)) + (best ? 2 : 0)), [name, ef] = list[Math.max(0, i)];
    const it = { id: as(S, f).itemN++, slot, name, eff: ef, rar: i >= 3 ? "legendary" : i >= 2 ? "rare" : "common" }; e.loot.items.push(it); return it; }
  K.adv.pick = function (S, f, c, i) {
    const s = as(S, f), e = s.exps.find(z => z.id === c.x.exp); if (!e) return ""; const o = c.opts[i] || c.opts[0], act = o.act, site = siteOf(S, e.site), first = K.HERO[e.hero].name.split(" ").pop(), h = H(); let r = "";
    const roll = how => rnd() < chance(S, f, e, how);
    if (c.x.type === "fight") { if (roll(act)) { const g = gold(S, f, e, 40 * site.diff); e.loot.xp += 30 * site.diff; r = first + (act === "fight" ? " beats " : act === "sneak" ? " sneaks past " : " puts a spell on ") + site.foe + "! (+" + g + " gold)"; if (rnd() < 0.3) { const it = item(S, f, e); r += " Found: " + it.name + "."; } }
      else { hurt(e, act === "sneak" ? 0.2 : 0.3); e.loot.xp += 15; r = first + (act === "sneak" ? " was spotted" : act === "magic" ? "'s spell fizzled" : " was knocked back") + " — hurt, but pushes on."; } }
    else if (c.x.type === "riddle") { if (c.opts[i] && c.opts[i].label === c.x.ans) { const g = gold(S, f, e, 55 * site.diff); e.loot.xp += 25; r = "\"Correct,\" says the door, and swings open. Behind it: " + g + " gold!"; if (rnd() < 0.4) r += " And " + item(S, f, e).name + "!"; } else { hurt(e, 0.2); r = "Wrong! The answer was \"" + c.x.ans + "\". Darts shoot from the walls."; } }
    else if (c.x.type === "trap") { if (act === "grab") { if (rnd() < 0.45) { hurt(e, 0.35); const g = gold(S, f, e, 30 * site.diff); r = "The floor gives way! " + first + " climbs out hurt, holding only " + g + " gold."; } else { const g = gold(S, f, e, 130 * site.diff); r = first + " fills every pocket: " + g + " gold!"; } }
      else if (act === "chest") { const g = gold(S, f, e, 60 * site.diff); r = "One heavy chest: " + g + " gold."; }
      else { const fx = eff(S, f, e.hero); if (fx.traps || e.hero === "ranger" || rnd() < 0.5) { const g = gold(S, f, e, 100 * site.diff); r = first + " finds the trap and takes everything safely: " + g + " gold!"; if (rnd() < 0.35) r += " Also " + item(S, f, e).name + "."; } else { e.t += 15; const g = gold(S, f, e, 60 * site.diff); r = "Checking takes ages, but it's safe: " + g + " gold."; } } }
    else if (c.x.type === "prison") { if (act === "free") { if (roll("fight")) { e.loot.people += 4; e.loot.merchant = 1; e.helper = 1; h.mood(S, f, { temple: 4, folk: 3 }); r = first + " breaks the locks! Four villagers, a merchant and a young knight follow " + first + " — the knight wants to help."; } else { hurt(e, 0.3); e.loot.people += 2; r = "A hard fight. " + first + " gets hurt but frees two villagers."; } }
      else if (act === "knight") { e.helper = 1; r = "The young knight joins " + first + " for the rest of the adventure."; }
      else r = first + " walks on. The voices fade behind."; }
    else if (c.x.type === "fork") { if (act === c.x.good) { const it = item(S, f, e, rnd() < 0.3); r = "A hidden stash! " + first + " finds " + it.name + "."; if (e.room < e.rooms.length - 2 && rnd() < 0.5) { e.rooms.splice(e.room + 1, 1); r += " And a shortcut deeper in!"; } } else { hurt(e, 0.2); r = "An ambush in the dark! " + first + " fights free, but is hurt."; } }
    else if (c.x.type === "civ") { const k = S.k[f];
      if (act === "trade") { if (rnd() < 0.6) { const a = h.freeArt(S, f); if (a) { e.loot.arts.push(a); r = "The Lumen folk love the gifts and give back the " + K.ARTS[a].name + "!"; } else { gold(S, f, e, 350); r = "The Lumen folk give a bag of glowing gems."; } } else { const it = item(S, f, e, true); r = "The Lumen folk give " + first + " a " + it.name + "."; } s.flags.lumenFriend = 1; }
      else if (act === "ally") { if (s.rep >= 40 || rnd() < 0.5) { e.loot.guards = 4; s.flags.lumenFriend = 1; r = "The Lumen folk agree! Four crystal guards will march home with " + first + "."; } else r = "The Lumen folk are too shy to make friends with strangers. Maybe if you were more famous…"; }
      else { const g = gold(S, f, e, 600); s.flags.lumenFoe = 1; hurt(e, 0.25); h.mood(S, f, { temple: -6 }); s.rep = h.clamp(s.rep - 10, 0, 100); r = first + " grabs the great crystal and runs! (+" + g + " gold) The Lumen folk will remember this."; } }
    else if (c.x.type === "boss") {
      if (act === "bribe") { e.loot.gold = Math.floor(e.loot.gold / 2); e.loot.items = e.loot.items.slice(0, Math.ceil(e.loot.items.length / 2)); r = site.boss[0].toUpperCase() + site.boss.slice(1) + " takes the treasure and lets " + first + " go home."; }
      else if (roll(act)) { e.loot.xp += 120 * site.diff; const g = gold(S, f, e, 150 * site.diff); r = first + " defeats " + site.boss + "! +" + g + " gold.";
        if (!site.cleared) { site.cleared = f + 1; const a = !S.k.some(k => (k.arts || []).includes(site.art)) ? site.art : h.freeArt(S, f); if (a) { e.loot.arts.push(a); r += " The " + K.ARTS[a].name + " is " + first + "'s!"; } h.chron(S, f, K.HERO[e.hero].name + " defeated " + site.boss + " in " + site.name + ".", "sword"); }
        r += " Also " + item(S, f, e, true).name + "."; }
      else { hurt(e, 0.55); e.loot.xp += 40 * site.diff; r = site.boss[0].toUpperCase() + site.boss.slice(1) + " is too strong! " + first + " barely escapes."; }
      e.done = 1; }
    e.log.push(r); if (e.log.length > 12) e.log.shift();
    if (e.hp <= 0) { e.loot.gold = Math.floor(e.loot.gold / 2); e.state = "home"; e.t = 25; r += " " + first + " is badly hurt and must turn back, dropping half the gold."; e.log.push("Badly hurt — heading home."); }
    else if (e.done || e.room >= e.rooms.length - 1) { e.state = "home"; e.t = 20; } else { e.room++; e.state = "go"; e.t = 18; }
    return r; };
  K.adv.auto = (S, f, c) => { const r = K.adv.pick(S, f, c, c.x.type === "riddle" ? Math.floor(rnd() * c.opts.length) : c.x.type === "civ" ? 1 : 0); H().say(S, f, "You didn't answer, so " + c.name.split(" — ")[0] + " decided alone. " + r, "warn"); };
  function comeHome(S, f, e) {
    const k = S.k[f], s = as(S, f), d = hd(k, e.hero), h = H(), fx = eff(S, f, e.hero), site = siteOf(S, e.site); s.exps = s.exps.filter(z => z !== e);
    const hall = S.bld.find(b => b.f === f && b.type === "herohall" && b.done && !b.dead), at = hall ? K.cen(hall) : h.castleC(S, f);
    const u = K.spawnUnit(S, f, "hero", at, e.hero); let lvl = e.lvl, xp = e.xp + e.loot.xp * (1 + fx.xp); const old = lvl; while (xp >= lvl * 100) { xp -= lvl * 100; lvl++; }
    for (let i = 1; i < lvl; i++) { u.maxhp *= 1.12; u.dmg *= 1.12; } u.lvl = lvl; u.xp = xp; u.hp = u.maxhp * Math.max(0.25, e.hp); u.order = { type: "defend" };
    k.res.gold += e.loot.gold; e.loot.items.forEach(it => s.items.push(it)); e.loot.arts.forEach(a => h.giveArt(S, f, a, "from " + (site ? site.name : "an adventure"))); if (e.loot.people) h.addVillagers(S, f, e.loot.people);
    if (e.loot.guards) for (let i = 0; i < e.loot.guards; i++) { const g = K.spawnUnit(S, f, "knight", at); g.named = "Lumen Guard"; g.order = { type: "defend" }; }
    if (e.loot.merchant) { const ch = h.newChar(S, f, "merchant"); h.remember(ch, 70, "Your hero freed them from a dungeon."); s.later.push({ ev: "thanks", at: S.time + 200 + rnd() * 200, who: ch.id }); }
    d.exps++; if (fx.fame) { h.mood(S, f, { folk: 5, nobles: 3 }); s.rep = h.clamp(s.rep + 5, 0, 100); }
    const what = [e.loot.gold ? e.loot.gold + " gold" : "", e.loot.items.length ? e.loot.items.map(z => z.name).join(", ") : "", e.loot.arts.length ? "the " + e.loot.arts.map(a => K.ARTS[a].name).join(" and the ") : "", e.loot.people ? e.loot.people + " rescued people" : "", e.loot.guards ? "4 Lumen guards" : ""].filter(Boolean);
    const deed = (site ? site.name : "An adventure") + ": " + (what.length ? what.join(", ") : "came back empty-handed"); d.deeds.push(deed); if (d.deeds.length > 8) d.deeds.shift();
    h.chron(S, f, K.HERO[e.hero].name + " came home from " + (site ? site.name : "an adventure") + (what.length ? " with " + what.join(", ") : "") + ".", "star");
    h.say(S, f, K.HERO[e.hero].name + " is home! " + (what.length ? "Brought back: " + what.join(", ") + "." : "Nothing found this time.") + (lvl > old ? " Now level " + lvl + "!" : ""), "goal"); if (f === 0 && !S.guest) K.sfx && K.sfx("goal"); }
  K.adv.step = function (S, dt) {
    if (!S.chron || S.over) return; sites(S); const h = H();
    S.a1 = (S.a1 || 0) + dt; const slow = S.a1 >= 1; if (slow) S.a1 = 0;
    for (const k of S.k) { if (!k.alive || !h.human(S, k.f) || !k.st) continue; const f = k.f, s = as(S, f);
      for (const e of s.exps.slice()) { if (e.state === "wait") continue; e.t -= dt; if (e.t > 0) continue; if (e.state === "home") comeHome(S, f, e); else card(S, f, e); }
      if (!slow) continue;
      // skills and equipment on the heroes in the kingdom
      for (const u of S.units) { if (u.f !== f || !u.hero || u.hp <= 0) continue; const fx = eff(S, f, u.hero), g = u.gm || { hp: 1, dmg: 1, speed: 1 }, n = { hp: 1 + fx.hp, dmg: 1 + fx.dmg, speed: 1 + fx.speed };
        if (n.hp !== g.hp) { u.maxhp *= n.hp / g.hp; u.hp *= n.hp / g.hp; } if (n.dmg !== g.dmg) u.dmg *= n.dmg / g.dmg; if (n.speed !== g.speed) u.speed *= n.speed / g.speed; u.gm = n;
        if (fx.regen) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * fx.regen); if (fx.cd && u.pcd > 0) u.pcd -= fx.cd / (1 - Math.min(0.6, fx.cd)); }
      if (K.hasArt(S, f, "lumen")) S.bld.forEach(b => { if (b.f === f && b.done) b.hp = Math.min(b.maxhp, b.hp + b.maxhp * 0.003); });
      if (K.hasArt(S, f, "aegis")) { const c = K.get(S, k.castle); if (c && !c.aegis) { c.aegis = 1; c.maxhp *= 1.5; c.hp *= 1.5; } }
    }
  };
  // a hero gained experience in a fight: the Tome of Ages and skills make it faster
  K.adv.xpMul = (S, u) => 1 + (u && u.f < 3 && S.k[u.f] && S.k[u.f].heroes ? eff(S, u.f, u.hero).xp : 0);

  // ---------------- orders ----------------
  K.adv.cmd = function (S, f, c) { const k = S.k[f], h = H(); if (!k || !h.human(S, f)) return ""; const s = as(S, f);
    switch (c.a) {
      case "adv": return send(S, f, String(c.h), String(c.site));
      case "advHome": { const e = s.exps.find(z => z.hero === String(c.h)); if (!e || e.state === "home") return ""; s.court = s.court.filter(z => !(z.ev === "adv" && z.x.exp === e.id)); e.state = "home"; e.t = 20; e.log.push("Called home."); return ""; }
      case "skill": { const hk = String(c.h), T = K.SKILLS[hk]; if (!T) return ""; const sk = T.list.find(z => z.id === c.id); if (!sk) return ""; const d = hd(k, hk), lvl = heroLvl(S, f, hk);
        if (d.skills.includes(sk.id)) return ""; if (d.skills.length >= lvl - 1) return "Not enough skill points — level up first."; const before = T.list.filter(z => z.p === sk.p), ix = before.indexOf(sk); if (ix > 0 && !d.skills.includes(before[ix - 1].id)) return "Learn the step before it first.";
        d.skills.push(sk.id); return ""; }
      case "equip": { const hk = String(c.h); if (!K.HERO[hk]) return ""; const it = s.items.find(z => z.id === +c.it); if (!it) return ""; const d = hd(k, hk);
        for (const o in k.heroes) if (k.heroes[o].gear[it.slot] === it.id) delete k.heroes[o].gear[it.slot]; d.gear[it.slot] = it.id; return ""; }
      case "unequip": { const d = hd(k, String(c.h)); delete d.gear[String(c.slot)]; return ""; }
      case "look": { const L = c.look || {}; k.look = { castle: K.LOOKS.castle[L.castle] ? L.castle : "classic", decor: (Array.isArray(L.decor) ? L.decor : []).filter(x => K.LOOKS.decor[x]).slice(0, 5) }; return ""; }
    }
    return ""; };
  function heroLvl(S, f, hk) { const u = S.units.find(z => z.f === f && z.hero === hk && z.hp > 0); if (u) return u.lvl; const k = S.k[f], e = (k.st && k.st.exps || []).find(z => z.hero === hk); if (e) return e.lvl; const fl = (k.fallen || []).find(z => z.hero === hk); return fl ? fl.lvl : 1; }
  K.adv.heroLvl = heroLvl;

  // ---------------- drawing: the adventure places on the map, castle looks ----------------
  const caveImg = new Image(); caveImg.src = "art/lair.png";   // Barbara's cave, with the place's own colour glowing inside
  K.adv.draw = function (S, c, t) {
    const TILE = K.TILE; for (const z of S.sites || []) { const x = z.x * TILE, y = z.y * TILE;
      c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 12, 22, 7, 0, 0, 7); c.fill();
      if (caveImg.complete && caveImg.naturalWidth) { const w = 50, h = w * caveImg.naturalHeight / caveImg.naturalWidth; if (z.cleared) c.globalAlpha = 0.75; c.drawImage(caveImg, x - w / 2, y + 15 - h, w, h); c.globalAlpha = 1;
        if (!z.cleared) { c.fillStyle = z.col; c.globalAlpha = 0.45 + Math.sin(t * 2 + z.diff) * 0.2; c.beginPath(); c.arc(x, y + 15 - h * 0.48, 7, 0, 7); c.fill(); c.globalAlpha = 1; }
        c.font = "bold 10px system-ui, sans-serif"; c.textAlign = "center"; const lw = c.measureText(z.name).width + 10, ly = y + 15 - h - 6; c.fillStyle = "#fffaf2e0"; c.fillRect(x - lw / 2, ly - 10, lw, 13); c.fillStyle = "#3b2a10"; c.fillText(z.name + (z.cleared ? " ✓" : ""), x, ly); c.textAlign = "left";
        c.fillStyle = "#c62828"; for (let i = 0; i < z.diff; i++) { c.beginPath(); c.arc(x - (z.diff - 1) * 5 + i * 10, ly - 16, 3, 0, 7); c.fill(); } continue; }
      c.fillStyle = "#7d7366"; c.beginPath(); c.moveTo(x - 22, y + 12); c.lineTo(x - 14, y - 14); c.lineTo(x, y - 22); c.lineTo(x + 15, y - 13); c.lineTo(x + 22, y + 12); c.fill();
      c.fillStyle = z.cleared ? "#4a4038" : "#1f1a16"; c.beginPath(); c.arc(x, y + 8, 9, Math.PI, 0); c.lineTo(x + 9, y + 12); c.lineTo(x - 9, y + 12); c.fill();
      c.fillStyle = z.col; c.globalAlpha = 0.5 + Math.sin(t * 2 + z.diff) * 0.2; c.beginPath(); c.arc(x, y + 6, 4, 0, 7); c.fill(); c.globalAlpha = 1;
      c.font = "bold 10px system-ui, sans-serif"; c.textAlign = "center"; const w = c.measureText(z.name).width + 10; c.fillStyle = "#fffaf2e0"; c.fillRect(x - w / 2, y - 36, w, 13); c.fillStyle = "#3b2a10"; c.fillText(z.name + (z.cleared ? " ✓" : ""), x, y - 26);
      c.fillStyle = "#c62828"; for (let i = 0; i < z.diff; i++) { c.beginPath(); c.arc(x - (z.diff - 1) * 5 + i * 10, y - 42, 3, 0, 7); c.fill(); } } };
  K.castlePal = (S, b) => { const k = S.k[b.f]; const L = k && k.look && K.LOOKS.castle[k.look.castle]; return L ? L.pal : null; };
  K.adv.decor = function (c, S, b, x, y, s, t) { const k = S.k[b.f], d = k && k.look && k.look.decor; if (!d || !d.length) return;
    if (d.includes("flowers")) for (let i = 0; i < 7; i++) { c.fillStyle = ["#e57aa8", "#f5c45c", "#a07ad8", "#ffffff"][i % 4]; c.beginPath(); c.arc(x - 4 + i * (s + 8) / 6, y + s + 6, 2.6, 0, 7); c.fill(); }
    if (d.includes("lanterns")) for (const lx of [x - 14, x + s + 14]) { c.fillStyle = "#5a4a35"; c.fillRect(lx - 1, y + s - 22, 2, 22); c.fillStyle = "rgba(255,210,120," + (0.5 + Math.sin(t * 3 + lx) * 0.2) + ")"; c.beginPath(); c.arc(lx, y + s - 24, 7, 0, 7); c.fill(); c.fillStyle = "#ffd27a"; c.fillRect(lx - 3, y + s - 27, 6, 6); }
    if (d.includes("statue")) { const sx = x - 26, sy = y + s - 4; c.fillStyle = "#9aa3ad"; c.fillRect(sx - 7, sy - 6, 14, 6); c.fillStyle = "#c3cbd3"; c.fillRect(sx - 3, sy - 22, 6, 16); c.beginPath(); c.arc(sx, sy - 25, 4, 0, 7); c.fill(); c.fillRect(sx + 3, sy - 30, 2, 14); }
    if (d.includes("fountain")) { const fx2 = x + s + 26, fy = y + s - 6; c.fillStyle = "#b9ab9a"; c.beginPath(); c.ellipse(fx2, fy, 12, 5, 0, 0, 7); c.fill(); c.fillStyle = "#8fc8ff"; c.beginPath(); c.ellipse(fx2, fy - 1, 9, 3.5, 0, 0, 7); c.fill(); c.strokeStyle = "#cfe8ff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx2, fy - 2); c.quadraticCurveTo(fx2 - 6, fy - 16 - Math.sin(t * 5) * 2, fx2 - 9, fy - 2); c.moveTo(fx2, fy - 2); c.quadraticCurveTo(fx2 + 6, fy - 16 - Math.cos(t * 5) * 2, fx2 + 9, fy - 2); c.stroke(); }
    if (d.includes("garden")) { c.fillStyle = "#4f8f3f"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + 4 + i * (s - 8) / 4, y - 4, 5, 0, 7); c.fill(); } c.fillStyle = "#ff8fb0"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + 5 + i * (s - 8) / 4, y - 6, 1.8, 0, 7); c.fill(); } } };

  // ---------------- achievements and rewards (kept in this browser) ----------------
  const AKEY = "lk.ach.v1", LKEY = "lk.look.v1";
  const loadJ = (key, d) => { try { return JSON.parse(localStorage.getItem(key) || "null") || d; } catch (e) { return d; } };
  K.ach = { done: () => loadJ(AKEY, {}), look: () => loadJ(LKEY, { banner: "gold", castle: "classic", decor: [] }) };
  K.ach.unlocked = (type, id) => { if (type === "banner" && id === "gold" || type === "castle" && id === "classic") return true; const d = K.ach.done(); return K.ACH.some(a => d[a.id] && a.reward[0] === type && a.reward[1] === id); };
  K.ach.check = function (S) {
    // a friend's look is sent again until the host's game has it (the host may start a fresh game after we joined)
    if (S && S.guest && S.k && S.k[0] && Date.now() - (K._lookT || 0) > 8000) { const L = K.ach.look(), want = K.ach.unlocked("castle", L.castle) ? L.castle : "classic", have = S.k[0].look;
      if (!have || have.castle !== want || (have.decor || []).length !== (L.decor || []).filter(x => K.ach.unlocked("decor", x)).length) { K._lookT = Date.now(); K.ach.apply(S); } }
    if (!S || !S.k || !S.k[0] || !S.k[0].st) return; const k = S.k[0], s = k.st, d = K.ach.done(); let got = null;
    const test = { pop100: () => k.pop >= 100, slayer: () => (k.bossKills || 0) > 0, vault: () => k.res.gold >= 5000, waves10: () => S.waveN >= 11 && k.alive, conquer: () => k.alive && S.k.some(o => o.f !== 0 && !o.alive),
      empire: () => (k.stage || 0) >= 4, adventure: () => Object.values(k.heroes || {}).some(x => x.exps > 0), relics: () => (k.arts || []).length >= 3, spies: () => (s.spyWins || 0) >= 5, loved: () => (s.loy || 0) >= 85,
      peace: () => Object.keys(S.pact || {}).some(key => key.split("-").includes("0") && S.pact[key] > S.time), legend: () => S.units.some(u => u.f === 0 && u.hero && u.lvl >= 8), victor: () => S.over && S.over.winner === 0 };
    for (const a of K.ACH) if (!d[a.id] && test[a.id] && test[a.id]()) { d[a.id] = Date.now(); got = a; }
    if (got) { try { localStorage.setItem(AKEY, JSON.stringify(d)); } catch (e) {} const R = got.reward, nm = R[0] === "decor" ? K.LOOKS.decor[R[1]] : K.LOOKS[R[0]][R[1]].name;
      K.ui.toast("Achievement: " + got.name + "! Reward unlocked: " + nm + " (" + (R[0] === "banner" ? "banner colour" : R[0] === "castle" ? "castle style" : "decoration") + "). Choose it in Achievements.", "goal"); K.sfx && K.sfx("goal"); } };
  // the player's chosen look goes on their kingdom when a game starts
  K.ach.apply = function (S) { if (!S || !S.k || !S.k[0]) return; const L = K.ach.look(), B = K.LOOKS.banner[L.banner] && K.ach.unlocked("banner", L.banner) ? K.LOOKS.banner[L.banner] : K.LOOKS.banner.gold;
    const look = { castle: K.ach.unlocked("castle", L.castle) ? L.castle : "classic", decor: (L.decor || []).filter(x => K.ach.unlocked("decor", x)) };
    if (S.guest) { K.net && K.net.send && K.net.send({ a: "look", look }); return; }
    S.k[0].look = look; S.k[0].col = B.col; S.k[0].roof = B.roof; };
  K.ach.screen = function (back) {
    const d = K.ach.done(), L = K.ach.look(), esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const n = K.ACH.filter(a => d[a.id]).length;
    const list = '<div class="achs">' + K.ACH.map(a => { const R = a.reward, nm = R[0] === "decor" ? K.LOOKS.decor[R[1]] : K.LOOKS[R[0]][R[1]].name;
      return '<div class="ach' + (d[a.id] ? " got" : "") + '">' + K.story.icon(d[a.id] ? "star" : "scroll", 22) + '<div><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span><em>Reward: ' + esc(nm) + '</em></div></div>'; }).join("") + '</div>';
    const pickRow = (type, label) => '<h4>' + label + '</h4><div class="looks">' + Object.entries(K.LOOKS[type]).map(([id, v]) => { const ok = K.ach.unlocked(type, id), on = type === "decor" ? (L.decor || []).includes(id) : L[type] === id;
      return '<button data-look="' + type + '" data-id="' + id + '" class="' + (on ? "on" : "") + '" ' + (ok ? "" : "disabled") + '>' + (type === "banner" ? '<i class="sw" style="background:' + v.col + '"></i>' : type === "castle" ? '<i class="sw" style="background:' + v.pal[0] + '"></i>' : "") + esc(type === "decor" ? v : v.name) + (ok ? "" : " (locked)") + '</button>'; }).join("") + '</div>';
    K.ui.modal('<h2>' + K.story.icon("star", 24) + ' Achievements <small class="sub">' + n + ' of ' + K.ACH.length + '</small></h2>' + list + pickRow("banner", "Banner colour") + pickRow("castle", "Castle style") + pickRow("decor", "Decorations (pick any)") + '<p class="sub">Your choices show on your castle in every new game (and right away in this one).</p>', [["Close", back || K.ui.close]]);
    document.querySelectorAll("[data-look]").forEach(b => b.onclick = () => { const t = b.dataset.look, id = b.dataset.id, l = K.ach.look();
      if (t === "decor") { l.decor = l.decor || []; l.decor = l.decor.includes(id) ? l.decor.filter(x => x !== id) : l.decor.concat(id); } else l[t] = id;
      try { localStorage.setItem(LKEY, JSON.stringify(l)); } catch (e) {} const S = K.ui.state(); if (S && document.getElementById("game").classList.contains("on")) K.ach.apply(S); K.sfx && K.sfx("click"); K.ach.screen(back); }); };

  // ---------------- the Heroes tab in the Court ----------------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let pickH = null;
  K.story.tabs = (K.story.tabs || []).concat([{ id: "heroes", label: (S, s) => "Heroes" + ((s.exps || []).length ? " (" + s.exps.length + " away)" : ""),
    body: (S, k, s) => { if (!s.exps) return '<p>Heroes are getting ready…</p>'; const here = Object.keys(K.HERO).filter(hk => S.units.some(u => u.f === 0 && u.hero === hk && u.hp > 0) || s.exps.some(e => e.hero === hk) || (k.fallen || []).some(x => x.hero === hk));
      if (!here.length) return '<div class="cempty">' + K.story.icon("star", 44) + '<p>You have no heroes yet. Build a <b>Hero Hall</b> and recruit Captain Pip, Sage Willow or Ranger Bramble. Then send them on adventures!</p></div>';
      if (!pickH || !here.includes(pickH)) pickH = here[0];
      const hk = pickH, HD = K.HERO[hk], u = S.units.find(z => z.f === 0 && z.hero === hk && z.hp > 0), e = s.exps.find(z => z.hero === hk), fl = (k.fallen || []).find(z => z.hero === hk), d = hd(k, hk), lvl = heroLvl(S, 0, hk), pts = Math.max(0, lvl - 1 - d.skills.length);
      let h = '<div class="hpick">' + here.map(x => '<button data-hero2="' + x + '" class="' + (x === hk ? "on" : "") + '"><img src="' + K.HERO[x].img + '" alt="">' + esc(K.HERO[x].name) + '</button>').join("") + '</div>';
      h += '<div class="hcard"><img src="' + HD.img + '" alt=""><div><h3>' + esc(HD.name) + ' · level ' + lvl + '</h3><p class="sub">' + (u ? "In your kingdom · health " + Math.round(u.hp / u.maxhp * 100) + "%" : e ? "On an adventure in " + esc(siteOf(S, e.site).name) : fl ? "Recovering at the Hero Hall · back in " + Math.ceil(fl.t) + " s" : "") + ' · adventures: ' + d.exps + '</p></div></div>';
      if (e) { h += '<div class="exp"><b>' + esc(siteOf(S, e.site).name) + '</b> · room ' + (e.room + 1) + ' of ' + e.rooms.length + ' · health ' + Math.round(e.hp * 100) + '% · carrying ' + e.loot.gold + ' gold' + (e.loot.items.length ? ", " + e.loot.items.length + " items" : "") + (e.loot.arts.length ? ", an artifact!" : "") + '<br><small>' + (e.state === "wait" ? "Waiting for your decision (see Visitors)." : e.state === "home" ? "Coming home in " + Math.ceil(e.t) + " s." : "Next room in " + Math.ceil(e.t) + " s.") + '</small><ul>' + e.log.slice(-4).map(l => '<li>' + esc(l) + '</li>').join("") + '</ul>' + (e.state !== "home" ? '<button data-home="' + hk + '">Call ' + esc(HD.name.split(" ").pop()) + ' home</button>' : "") + '</div>'; }
      else if (u) { h += '<h4>Send ' + esc(HD.name.split(" ").pop()) + ' on an adventure</h4><p class="sub">While away, ' + esc(HD.name.split(" ").pop()) + ' can\'t defend your kingdom. Red dots = danger. Places are marked on the map.</p><div class="sites">' + sites(S).map(z => '<button data-site="' + z.id + '"><b>' + esc(z.name) + '</b><span class="dng">' + "●".repeat(z.diff) + '</span><span>' + (z.diff + 2) + ' rooms · ' + (z.cleared ? (z.cleared === 1 ? "you cleared it — smaller treasure now" : "someone cleared it") : "guarded treasure: the " + esc(K.ARTS[z.art].name)) + '</span></button>').join("") + '</div>'; }
      h += '<h4>Skills <small class="sub">' + pts + ' point' + (pts === 1 ? "" : "s") + ' to spend · one more each level</small></h4><div class="tree">' + K.SKILLS[hk].paths.map((pn, p) => '<div class="path"><b>' + pn + '</b>' + K.SKILLS[hk].list.filter(z => z.p === p).map((sk, i, arr) => { const has = d.skills.includes(sk.id), can = !has && pts > 0 && (i === 0 || d.skills.includes(arr[i - 1].id));
        return '<button data-skill="' + sk.id + '" class="' + (has ? "on" : "") + '" ' + (can ? "" : "disabled") + '><b>' + esc(sk.name) + '</b><span>' + esc(sk.desc) + '</span></button>'; }).join("") + '</div>').join("") + '</div>';
      h += '<h4>Equipment</h4><div class="gear">' + ["weapon", "armor", "charm"].map(sl => { const it = s.items.find(z => z.id === d.gear[sl]); return '<div class="slot"><small>' + sl + '</small>' + (it ? '<b class="' + it.rar + '">' + esc(it.name) + '</b><span>' + effTxt(it.eff) + '</span><button data-unequip="' + sl + '">Take off</button>' : '<em>empty</em>') + '</div>'; }).join("") + '</div>';
      const bag = s.items.filter(it => !Object.values(k.heroes || {}).some(x => Object.values(x.gear).includes(it.id)));
      h += '<h4>Treasure bag</h4>' + (bag.length ? '<div class="bag">' + bag.map(it => '<button data-equip="' + it.id + '"><b class="' + it.rar + '">' + esc(it.name) + '</b><span>' + it.slot + ' · ' + effTxt(it.eff) + '</span></button>').join("") + '</div><p class="sub">Tap an item to give it to ' + esc(HD.name) + '.</p>' : '<p class="sub">Empty. Adventures bring back weapons, armour and charms.</p>');
      if (d.deeds.length) h += '<h4>Deeds</h4><ul class="deeds">' + d.deeds.slice().reverse().map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>';
      return h; },
    bind: (m, S, s, again) => { const run = K.ui.run, go = c => { const r = run(c); if (r) K.ui.toast(r, "bad"); K.sfx && K.sfx("click"); if (S.guest) setTimeout(again, 500); else again(); };
      m.querySelectorAll("[data-hero2]").forEach(b => b.onclick = () => { pickH = b.dataset.hero2; again(); });
      m.querySelectorAll("[data-site]").forEach(b => b.onclick = () => go({ a: "adv", h: pickH, site: b.dataset.site }));
      m.querySelectorAll("[data-home]").forEach(b => b.onclick = () => go({ a: "advHome", h: b.dataset.home }));
      m.querySelectorAll("[data-skill]").forEach(b => b.onclick = () => go({ a: "skill", h: pickH, id: b.dataset.skill }));
      m.querySelectorAll("[data-equip]").forEach(b => b.onclick = () => go({ a: "equip", h: pickH, it: +b.dataset.equip }));
      m.querySelectorAll("[data-unequip]").forEach(b => b.onclick = () => go({ a: "unequip", h: pickH, slot: b.dataset.unequip })); } }]);
  const effTxt = e => Object.entries(e).map(([x, v]) => ({ hp: "+" + Math.round(v * 100) + "% health", dmg: "+" + Math.round(v * 100) + "% damage", cd: "power " + Math.round(v * 100) + "% sooner", regen: "heals over time", speed: "+" + Math.round(v * 100) + "% speed", fight: "better fighter", sneak: "sneakier", magic: "stronger magic", wisdom: "helps with riddles", loot: "+" + Math.round(v * 100) + "% gold found", xp: "learns faster" }[x] || x)).join(", ");
})();
