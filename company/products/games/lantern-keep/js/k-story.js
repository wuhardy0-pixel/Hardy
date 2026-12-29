/* Lantern Keep — the living kingdom (2026-12-29, Barbara's "Living Kingdom" plan, stage 1).
   The royal court (visitors with hard choices), four groups of people and their loyalty, taxes, named characters who remember
   how you treated them, kingdom stages (Settlement → Empire), world crises, treaties and trade routes, artifacts, the royal
   chronicle and new ways to win. Everything lives in the game state S and every choice goes through K.cmd, so a friend in a
   shared game gets their own court too. The screens for it are at the bottom of this file. */
"use strict";
(function () {
  const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const human = (S, f) => f === 0 || !!(S.k[f] && S.k[f].human);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------------- data ----------------
  const GROUPS = K.GROUPS = { folk: "Common folk", nobles: "Nobles", merchants: "Merchants", temple: "Temple" };
  K.STAGES = [
    { name: "Settlement" },
    { name: "Village", pop: 15, bld: 8 },
    { name: "Town", pop: 35, bld: 18 },
    { name: "Kingdom", pop: 60, bld: 30 },
    { name: "Empire", pop: 100, bld: 45 },
  ];
  K.ARTS = {
    lantern: { name: "Lantern of Dawn", desc: "Your towers hit 25% harder." },
    seed: { name: "Everbloom Seed", desc: "Your farms grow 25% more food." },
    crown: { name: "Crown of the First King", desc: "Every group of your people likes you more." },
    horn: { name: "Horn of the Old Guard", desc: "The War Horn is ready twice as fast." },
    heart: { name: "Dragon Heart", desc: "Your heroes hit 30% harder." },
    starmap: { name: "Star Map of Elder Days", desc: "+1 gold a second from faraway traders." },
  };
  K.WINS = {
    conquest: { name: "Conqueror", text: "Defeat both rival castles." },
    golden: { name: "Golden Age", text: "Become an Empire and keep your people's loyalty at 75 or more for 90 seconds." },
    wealth: { name: "Merchant Monarch", text: "Run a trading company or a bank, and hold 6,000 gold at once." },
    legend: { name: "Keeper of Legends", text: "Own 4 legendary artifacts." },
    peace: { name: "Peacemaker", text: "Have peace treaties with every rival kingdom at the same time, with fame of 80 or more." },
    unite: { name: "Uniter of the Realm", text: "Call the kings together against the Ancient Dragon, then defeat it." },
  };
  Object.assign(K.M, {
    rebel: { name: "Rebel", hp: 170, dmg: 10, range: 0.9, rate: 1, speed: 1.9, gold: 4, col: "#b5523b" },
    dragon: { name: "Ancient Dragon", hp: 9000, dmg: 55, range: 3.2, rate: 0.6, speed: 1.5, gold: 400, col: "#6a4aa0", boss: 1, fly: 1, splash: 2, wrecker: 1 },
  });
  const FIRST = ["Tam", "Wren", "Mira", "Odo", "Hessa", "Bram", "Lio", "Nell", "Elsa", "Garrick", "Pell", "Ysolde", "Fenn", "Rowan", "Ada", "Bertram", "Juna", "Kasimir", "Liesel", "Marek", "Orla", "Piet", "Runa", "Sable", "Tobin", "Una", "Vesna", "Wilmot", "Cora", "Dunstan", "Ivo", "Maud", "Osric", "Tilda", "Hugo", "Agnes"];
  const LAST = { farmer: ["Miller", "Barley", "Furrow", "Haybright", "Meadows"], merchant: ["Goldwater", "Cask", "Silverpenny", "Ledger", "Saltmarsh"], noble: ["of Highmoor", "of Ravensgate", "of Elmshire", "of Stonebrook", "of Wintervale", "of Ashby"],
    priest: ["of the Dawn", "the Kind", "of the Quiet Hill"], soldier: ["Ironhand", "Shieldbrook", "Oakheart", "Stonefist"], thief: ["Quickfingers", "the Fox", "Shadowstep"], wizard: ["the Grey", "Starweaver", "the Wanderer"],
    advisor: ["Vale", "Thorne", "Ashcombe"], envoy: ["Swiftriver", "Larkspur", "Greymantle"], miner: ["Deepdelve", "Pickworth", "Coalby"], knight: ["Blackwood", "Redmane", "Ironvale"], steward: ["Goodbody", "Ladle"], spy: ["Nightshade", "Whisper", "Ashveil", "Quietfoot", "Grey"], guild: ["Coinwright", "Brassbuckle", "Tallyman"], lender: ["Goldfinch", "Ledgerby"] };
  const TITLE = { farmer: "Farmer", merchant: "Merchant", noble: "Lord", priest: "Sister", soldier: "Sergeant", thief: "", wizard: "", advisor: "Lord", envoy: "Envoy", miner: "Miner", knight: "Sir", steward: "Steward", spy: "", guild: "Guildmaster", lender: "Banker" };
  const ROLE = { farmer: "a farmer", merchant: "a merchant", noble: "a noble", priest: "a priestess of the temple", soldier: "a soldier", thief: "a thief", wizard: "a wandering wizard", advisor: "your royal advisor", envoy: "an envoy", miner: "a miner", knight: "a captured knight", steward: "your steward", spy: "one of your spies", guild: "a guild master", lender: "a moneylender" };

  // ---------------- state helpers ----------------
  function init(S) {
    if (S.chron) return;
    S.chron = []; S.chars = []; S.charN = 1; S.caseN = 1; S.pact = {}; S.routes = {}; S.truceT = 0; S.crisis = null; S.crisisT = 520 + rnd() * 120; S.crisesDone = [];
    chron(S, undefined, "The reign begins. Three kingdoms share the land: " + S.k.map(k => k.name).join(", ") + ".", "crown");
  }
  function st(S, f) { const k = S.k[f];
    if (!k.st) { k.st = { mood: { folk: 60, nobles: 55, merchants: 55, temple: 55 }, rep: 50, tax: 1, court: [], later: [], next: 35 + rnd() * 20, flags: {}, asked: {}, goldenT: 0, low: {} };
      newChar(S, f, "advisor", { secret: rnd() < 0.45 ? "traitor" : "" }); }
    return k.st; }
  K.storyState = st;
  function chron(S, f, text, icon) { if (!S.chron) S.chron = []; S.chron.push({ t: Math.round(S.time), f, text, icon: icon || "scroll" }); if (S.chron.length > 220) S.chron.shift(); }
  function newChar(S, f, role, extra) { const used = new Set(S.chars.map(c => c.first)); let first = pick(FIRST); for (let i = 0; i < 8 && used.has(first); i++) first = pick(FIRST);
    const last = pick(LAST[role] || [""]), t = TITLE[role]; const c = Object.assign({ id: S.charN++, f, role, first, name: (t ? t + " " : "") + first + (last ? " " + last : ""), opinion: 0, notes: [], alive: true }, extra || {});
    S.chars.push(c); if (S.chars.length > 80) S.chars.splice(S.chars.findIndex(x => !x.alive || x.role !== "advisor"), 1); return c; }
  const charOf = (S, id) => S.chars.find(c => c.id === id);
  function remember(ch, d, note) { if (!ch) return; ch.opinion = clamp(ch.opinion + d, -100, 100); if (note) { ch.notes.push(note); if (ch.notes.length > 4) ch.notes.shift(); } }
  function mood(S, f, ch) { const m = st(S, f).mood; for (const g in ch) m[g] = clamp(m[g] + ch[g], 0, 100); }
  const loyalty = s => Math.round((s.mood.folk * 1.3 + s.mood.nobles + s.mood.merchants + s.mood.temple * 0.7) / 4);
  K.loyalty = (S, f) => loyalty(st(S, f));
  const castleC = (S, f) => { const c = K.get(S, S.k[f].castle); return c ? K.cen(c) : { x: 40, y: 40 }; };
  const say = (S, f, text, kind) => K.msg(S, text, kind || "", f);
  const pay = (k, cost) => { for (const r in cost) k.res[r] -= cost[r]; };
  const rivals = (S, f, ai) => S.k.filter(k => k.f !== f && k.alive && (!ai || !human(S, k.f)));
  const pkey = (a, b) => a < b ? a + "-" + b : b + "-" + a;
  K.peace = (S, a, b) => { if (a === b || a > 2 || b > 2 || a < 0 || b < 0) return false; if (S.truceT > S.time) return true; return !!(S.pact && S.pact[pkey(a, b)] > S.time); };
  function makePact(S, a, b, secs, why) { S.pact[pkey(a, b)] = Math.max(S.pact[pkey(a, b)] || 0, S.time + secs); chron(S, undefined, S.k[a].name + " and " + S.k[b].name + " " + (why || "signed a peace treaty") + ".", "dove"); }
  function breakPact(S, by, other, loud) { const key = pkey(by, other); if (!(S.pact[key] > S.time)) return false; delete S.pact[key]; const kb = S.k[by];
    chron(S, undefined, "Betrayal! " + kb.name + " broke the peace treaty with " + S.k[other].name + ".", "dagger");
    if (human(S, other)) say(S, other, kb.name + " broke the peace treaty and is coming for you!", "bad");
    if (human(S, by)) { const s = st(S, by); s.rep = clamp(s.rep - 20, 0, 100); if (loud) say(S, by, "You broke your peace treaty with " + S.k[other].short + ". The other kings trust you less (fame −20).", "warn"); }
    if (S.k[by].ai) S.k[by].ai.grudge = other; return true; }
  K.breakPact = breakPact;
  // the AI decides to betray a treaty once in a while (the raider, when much stronger)
  K.betray = (S, f, other) => rnd() < 0.04 && breakPact(S, f, other);
  const hasArt = (S, f, a) => (S.k[f].arts || []).includes(a);
  K.hasArt = hasArt;
  function giveArt(S, f, a, how) { const k = S.k[f]; if (!k.arts) k.arts = []; if (k.arts.includes(a)) return false; k.arts.push(a);
    chron(S, f, k.name + " gained the " + K.ARTS[a].name + (how ? " " + how : "") + ".", "gem"); if (human(S, f)) say(S, f, "Legendary artifact: the " + K.ARTS[a].name + "! " + K.ARTS[a].desc, "goal"); K.sfx && f === 0 && K.sfx("goal"); return true; }
  function freeArt(S, f) { const have = new Set(S.k.flatMap(k => k.arts || [])); const a = Object.keys(K.ARTS).filter(x => x !== "heart" && !have.has(x)); return a.length ? pick(a) : null; }
  function addVillagers(S, f, n) { const c = castleC(S, f); for (let i = 0; i < n; i++) K.spawnUnit(S, f, "villager", c); }
  function spawnRebels(S, f, n, near) { const k = S.k[f], houses = S.bld.filter(b => b.f === f && b.type === "house"); const at = near || (houses.length ? K.cen(pick(houses)) : castleC(S, f));
    for (let i = 0; i < n; i++) { const u = K.spawnUnit(S, 3, "rebel", { x: at.x + (rnd() - .5) * 2, y: at.y + (rnd() - .5) * 2 }); u.home = f; u.rebel = 1; } S.fx.push({ kind: "alarm", x: at.x, y: at.y, t: 0, life: 6, f }); return at; }
  function hero(S, f) { return S.units.filter(u => u.f === f && u.hero && u.hp > 0).sort((a, b) => b.lvl - a.lvl)[0]; }

  // ---------------- the visitors (each one is a hard choice) ----------------
  // make() returns the words and the answers; pick() does what the answer means and returns what happened.
  const L = (label, o) => Object.assign({ label }, o || {});
  const EV = {
    hungry: { role: "farmer", w: 3, can: () => true,
      make: (S, f, x, ch) => ({ text: ch.first + " kneels before the throne. \"Your Majesty, my family has not eaten in three days. The harvest failed in our valley.\"",
        opts: [L("Give them food", { cost: { food: 60 }, likes: ["folk", "temple"] }), L("Give them a home and work", { likes: ["folk"], note: "They join your kingdom" }), L("Send them away", { dislikes: ["folk", "temple"] })] }),
      pick: (S, f, i, x, ch) => { const s = st(S, f);
        if (i === 0) { mood(S, f, { folk: 7, temple: 4 }); remember(ch, 45, "You fed the family when they were starving."); s.later.push({ ev: "thanks", at: S.time + 260 + rnd() * 200, who: ch.id }); return ch.first + "'s family eats tonight. The people heard of your kindness."; }
        if (i === 1) { addVillagers(S, f, 3); mood(S, f, { folk: 5 }); remember(ch, 35, "You gave the family a home and work."); s.later.push({ ev: "thanks", at: S.time + 300 + rnd() * 200, who: ch.id }); return ch.first + " and two children moved into your kingdom (+3 people)."; }
        mood(S, f, { folk: -7, temple: -4 }); remember(ch, -50, "You turned the starving family away."); if (rnd() < 0.5) s.later.push({ ev: "angry", at: S.time + 200 + rnd() * 160, who: ch.id }); return ch.first + " walks away in silence. The people whisper about it."; } },
    thanks: { w: 0, make: (S, f, x, ch) => ch.opinion <= 0 ? null : ({ text: ch.name + " is back — now a rich grain trader! \"You saved my family when nobody else would. Let me repay you.\"",
        opts: [L("Accept a gift of food and gold"), L("Make " + ch.first + " the Royal Grain Master", { likes: ["folk"], note: "Your farms make 10% more food" })] }),
      pick: (S, f, i, x, ch) => { const k = S.k[f]; ch.role = "merchant"; ch.name = "Merchant " + ch.first + " " + pick(LAST.merchant);
        if (i === 0) { k.res.food += 220; k.res.gold += 120; remember(ch, 10); chron(S, f, ch.name + ", once starving, came back rich and repaid the crown.", "heart"); return "+220 food and +120 gold from " + ch.first + "."; }
        st(S, f).flags.grain = 1; mood(S, f, { folk: 4 }); remember(ch, 20, "You made them Royal Grain Master."); chron(S, f, ch.first + ", whose family once starved, became the Royal Grain Master.", "star"); return ch.first + " is the Royal Grain Master. Farms grow 10% more food."; } },
    angry: { w: 0, make: (S, f, x, ch) => ({ text: "Guards report that " + ch.first + ", the farmer you sent away, is stirring up the poor quarter. \"The king let my children starve!\"",
        opts: [L("Pay " + ch.first + " to stay quiet", { cost: { gold: 100 } }), L("Apologise in the square", { likes: ["folk", "temple"], dislikes: ["nobles"] }), L("Arrest " + ch.first, { likes: ["nobles"], dislikes: ["folk"], note: "Risky" })] }),
      pick: (S, f, i, x, ch) => { if (i === 0) { remember(ch, 20); return ch.first + " takes the gold and goes quiet — for now."; }
        if (i === 1) { mood(S, f, { folk: 8, temple: 4, nobles: -5 }); remember(ch, 40, "You said sorry in front of everyone."); return "The crowd cheers. " + ch.first + " shakes your hand."; }
        mood(S, f, { folk: -8, nobles: 4 }); if (rnd() < 0.5) { spawnRebels(S, f, 4); chron(S, f, ch.first + "'s friends rose up in anger.", "fire"); return "Friends of " + ch.first + " grab pitchforks! Rebels are attacking!"; } ch.alive = false; return ch.first + " is in the dungeon."; } },
    company: { role: "merchant", w: 2, can: (S, f, s, k) => k.stage >= 1 && !s.flags.company && !s.flags.noCompany,
      make: (S, f, x, ch) => ({ text: ch.name + " unrolls a map of the seas. \"Let me found the Lantern Trading Company. We will bring goods from faraway lands — and pay the crown a share.\"",
        opts: [L("Grant a royal charter", { likes: ["merchants"], dislikes: ["nobles"], note: "+0.5 gold a second" }), L("Agree, but the crown owns half", { note: "+150 gold now, +0.3 a second" }), L("Refuse", { dislikes: ["merchants"] })] }),
      pick: (S, f, i, x, ch) => { const s = st(S, f), k = S.k[f];
        if (i === 2) { mood(S, f, { merchants: -10 }); remember(ch, -40, "You refused the trading company."); s.flags.noCompany = 1; return ch.first + " takes the idea elsewhere."; }
        s.flags.company = i === 0 ? 0.5 : 0.3; s.flags.companyBy = ch.id; if (i === 0) mood(S, f, { merchants: 10, nobles: -5 }); else k.res.gold += 150; remember(ch, i === 0 ? 40 : 15, "You chartered the trading company.");
        chron(S, f, "The Lantern Trading Company was founded by " + ch.name + ".", "coin"); s.later.push({ ev: "route", at: S.time + 200 + rnd() * 120, who: ch.id }); s.later.push({ ev: "greedy", at: S.time + 560 + rnd() * 200, who: ch.id }); return "The Lantern Trading Company is open for business!"; } },
    route: { w: 0, make: (S, f, x, ch) => { const r = rivals(S, f).filter(k => !(S.routes[pkey(f, k.f)])); if (!r.length || !st(S, f).flags.company) return null; x.opts = r.map(k => k.f);
        return { text: ch.name + " is back. \"Our ships are ready. Let us open a trade route — gold flows both ways, and kings who trade rarely go to war.\"",
          opts: r.map(k => L("A route to " + k.short, { likes: ["merchants"], note: "+0.4 gold a second for both" })).concat([L("Not now")]) }; },
      pick: (S, f, i, x, ch) => { const rf = x.opts[i]; if (rf === undefined) return "The ships stay in the harbour."; S.routes[pkey(f, rf)] = 1; mood(S, f, { merchants: 6 }); st(S, f).rep = clamp(st(S, f).rep + 8, 0, 100);
        chron(S, undefined, "A trade route opened between " + S.k[f].name + " and " + S.k[rf].name + ".", "coin"); return "Trade route to " + S.k[rf].short + " opened (+0.4 gold a second). They are less likely to attack you now."; } },
    greedy: { w: 0, make: (S, f, x, ch) => !st(S, f).flags.company ? null : ({ text: "The Trading Company has grown very rich. " + ch.name + " asks for a seat on your royal council. The nobles are furious.",
        opts: [L("Give the company a seat", { likes: ["merchants"], dislikes: ["nobles"], note: "Company pays more" }), L("Tax the company heavily", { likes: ["nobles"], dislikes: ["merchants"], note: "+400 gold, risky" }), L("Refuse politely", { dislikes: ["merchants"] })] }),
      pick: (S, f, i, x, ch) => { const s = st(S, f), k = S.k[f];
        if (i === 0) { s.flags.company += 0.3; mood(S, f, { merchants: 14, nobles: -12 }); remember(ch, 25, "You gave the company a council seat."); chron(S, f, ch.name + " took a seat on the royal council.", "coin"); return "The company now pays the crown more."; }
        if (i === 1) { k.res.gold += 400; mood(S, f, { merchants: -14, nobles: 6 }); remember(ch, -45, "You taxed the company heavily.");
          if (rnd() < 0.35) { const r = rivals(S, f, true); s.flags.company = 0; s.flags.noCompany = 1; chron(S, f, "The Lantern Trading Company left " + S.k[f].name + (r.length ? " for " + r[0].name : "") + ".", "coin"); return "+400 gold — but the angry company packed up and left your kingdom!"; } return "+400 gold. The merchants grumble."; }
        mood(S, f, { merchants: -5 }); remember(ch, -10); return ch.first + " bows stiffly and leaves."; } },
    feud: { role: "noble", w: 2, can: (S, f, s, k) => S.time > 150,
      make: (S, f, x, ch) => { const b = newChar(S, f, "noble"); x.b = b.id; return { text: ch.name + " and " + b.name + " both claim the Elmwood valley. Their men have already drawn swords in the hall.",
        opts: [L("Give it to " + ch.first, { note: ch.first + " is proud and short-tempered" }), L("Give it to " + b.first, { note: b.first + " is quiet and clever" }), L("Split the valley", { cost: { gold: 50 }, dislikes: ["nobles"] }), L("Take it for the crown", { likes: ["folk"], dislikes: ["nobles"], note: "+150 gold" })] }; },
      pick: (S, f, i, x, ch) => { const b = charOf(S, x.b), s = st(S, f), win = i === 0 ? ch : b, lose = i === 0 ? b : ch;
        if (i <= 1) { remember(win, 40, "You gave them the Elmwood valley."); remember(lose, -55, "You gave their valley to a rival."); mood(S, f, { nobles: 2 }); s.later.push({ ev: "plot", at: S.time + 240 + rnd() * 200, who: lose.id }); return "The valley belongs to " + win.name + ". " + lose.first + " storms out of the hall."; }
        if (i === 2) { remember(ch, -10); remember(b, -10); mood(S, f, { nobles: -3 }); return "Both lords take half and both are a little unhappy."; }
        S.k[f].res.gold += 150; remember(ch, -35); remember(b, -35); mood(S, f, { nobles: -12, folk: 5 }); return "+150 gold. The nobles think you are greedy."; } },
    plot: { w: 0, make: (S, f, x, ch) => { const r = rivals(S, f)[0]; if (!r || ch.opinion > -20) return null; x.rf = r.f;
        return { name: "Captain of the Guard", look: "soldier", role: "the captain of your guard", text: "\"Your Majesty, " + ch.name + " has been meeting envoys from " + r.name + " in secret. Since you gave away the valley, " + ch.first + " talks of a new king.\"",
          opts: [L("Arrest " + ch.first, { likes: ["folk"], dislikes: ["nobles"], note: "Risky" }), L("Win " + ch.first + " back with gold", { cost: { gold: 200 } }), L("It's only talk — ignore it")] }; },
      pick: (S, f, i, x, ch) => { const s = st(S, f);
        if (i === 0) { mood(S, f, { nobles: -6, folk: 3 }); if (rnd() < 0.3) { spawnRebels(S, f, 5); chron(S, f, ch.name + "'s soldiers fought the arrest.", "fire"); return ch.first + "'s soldiers fight back! Rebels are attacking!"; } ch.alive = false; chron(S, f, "A plot by " + ch.name + " was crushed.", "dagger"); return ch.first + " is locked in the tower."; }
        if (i === 1) { remember(ch, 70, "You forgave them and paid them."); return ch.first + " swears loyalty again. For now."; }
        s.later.push({ ev: "betrayal", at: S.time + 90 + rnd() * 90, who: ch.id, rf: x.rf }); return "You ignore the rumours."; } },
    betrayal: { w: 0, auto: true },
    prisoner: { role: "knight", w: 2, can: (S, f, s, k) => S.time > 240 && rivals(S, f, true).length,
      make: (S, f, x, ch) => { const r = pick(rivals(S, f, true)); x.rf = r.f; ch.from = r.f;
        return { text: "Your guards captured " + ch.name + ", a knight of " + r.name + ". \"Spare me, and I will tell you what my ruler is planning.\"",
          opts: [L("Listen to the knight"), L("Ask " + r.short + " for a ransom", { note: "+200 gold" }), L("Ask the knight to join you", { note: "Can you trust them?" }), L("Let the knight go free", { likes: ["temple"], note: "+fame" })] }; },
      pick: (S, f, i, x, ch) => { const r = S.k[x.rf], s = st(S, f); if (!r || !r.alive) return "The knight has nothing left to say.";
        if (i === 0) { const army = S.units.filter(u => u.f === r.f && u.kind !== "villager" && u.hp > 0).length, ai = r.ai || {}, soon = ai.attacking ? "Their army is marching right now!" : ai.grudge === f ? "They are angry with you and want to attack you next." : (ai.atkCd || 0) < 30 && army > 8 ? "They will attack someone very soon." : "They are not ready to attack yet.";
          if (r.ai) r.ai.atkCd = Math.max(r.ai.atkCd || 0, 0) + 45; remember(ch, 10); return "The knight talks: " + r.short + " has " + army + " soldiers and " + r.pop + " people. " + soon + " (Knowing their plans slows them down.)"; }
        if (i === 1) { const g = Math.min(200, Math.floor(r.res.gold)); r.res.gold -= g; S.k[f].res.gold += g; s.rep = clamp(s.rep + 4, 0, 100); return r.short + " paid " + g + " gold for their knight."; }
        if (i === 2) { const u = K.spawnUnit(S, f, "knight", castleC(S, f)); u.named = ch.first; u.order = { type: "defend" }; ch.unit = u.id; ch.f = f; if (rnd() < 0.35) st(S, f).later.push({ ev: "turncoat", at: S.time + 160 + rnd() * 160, who: ch.id, rf: x.rf }); remember(ch, 20, "You gave them a place in your army."); return ch.name + " joins your army as a knight."; }
        s.rep = clamp(s.rep + 12, 0, 100); mood(S, f, { temple: 5 }); remember(ch, 60, "You set them free."); chron(S, f, S.k[f].name + " freed " + ch.name + " of " + r.short + " without a ransom.", "dove"); return "The knight bows deeply and rides home. The other kingdoms hear of your mercy (+fame)."; } },
    turncoat: { w: 0, auto: true },
    wizard: { role: "wizard", w: 1.5, can: (S, f, s, k) => S.time > 200 && freeArt(S, f) && (s.asked.wizard || 0) < 2,
      make: (S, f, x, ch) => { const a = freeArt(S, f); x.a = a; st(S, f).asked.wizard = (st(S, f).asked.wizard || 0) + 1; const p = 260 + Object.keys(S.k[f].arts || {}).length * 60; x.p = p;
        return { text: "A traveller in a starry cloak sets a glowing " + K.ARTS[a].name + " before you. \"" + K.ARTS[a].desc + " Yours for " + p + " gold.\"", opts: [L("Buy it", { cost: { gold: p } }), L("Offer half the price", { note: "The wizard might say no" }), L("Send the wizard away")] }; },
      pick: (S, f, i, x, ch) => { if (i === 0) { giveArt(S, f, x.a, "from " + ch.name); return "The " + K.ARTS[x.a].name + " is yours."; }
        if (i === 1) { const half = Math.floor(x.p / 2); if (S.k[f].res.gold >= half && rnd() < 0.45) { S.k[f].res.gold -= half; giveArt(S, f, x.a, "from " + ch.name); return "The wizard laughs. \"You drive a hard bargain!\" Sold for " + half + " gold."; } remember(ch, -30); return "The wizard vanishes in a puff of smoke, insulted."; }
        return "The wizard shrugs and walks into the fog."; } },
    refugees: { role: "farmer", w: 1.5, can: (S, f) => S.time > 180,
      make: (S, f, x, ch) => { x.n = 4 + Math.floor(rnd() * 4); return { text: ch.name + " leads " + x.n + " refugees from a burned village. \"Monsters took everything. Please — let us live in your kingdom.\"",
        opts: [L("Welcome them all", { cost: { food: 70 }, likes: ["folk", "temple"], dislikes: ["nobles"] }), L("Take only the strong workers", { note: "+2 people" }), L("Turn them away", { dislikes: ["temple", "folk"], note: "−fame" })] }; },
      pick: (S, f, i, x, ch) => { const s = st(S, f);
        if (i === 0) { addVillagers(S, f, x.n); mood(S, f, { folk: 4, temple: 5, nobles: -3 }); remember(ch, 50, "You welcomed the refugees."); if (rnd() < 0.3) s.flags.spyIn = 1; return x.n + " new people join your kingdom."; }
        if (i === 1) { addVillagers(S, f, 2); mood(S, f, { folk: -2 }); remember(ch, -10); return "Two strong workers join. The rest walk on."; }
        mood(S, f, { temple: -8, folk: -4 }); s.rep = clamp(s.rep - 6, 0, 100); remember(ch, -60, "You turned the refugees away."); return "The refugees walk on toward " + (rivals(S, f)[0] || { short: "the hills" }).short + "."; } },
    shrine: { role: "priest", w: 1.2, can: (S, f, s) => S.time > 200 && !s.flags.shrine,
      make: (S, f, x, ch) => ({ text: ch.name + " asks for a shrine of light in the town square. \"The people need hope in these dark times.\"",
        opts: [L("Build the shrine", { cost: { gold: 150 }, likes: ["temple", "folk"] }), L("Next year, maybe", { dislikes: ["temple"] }), L("Prayers are free", { dislikes: ["temple"], likes: ["merchants"] })] }),
      pick: (S, f, i, x, ch) => { if (i === 0) { st(S, f).flags.shrine = 1; mood(S, f, { temple: 15, folk: 3 }); remember(ch, 50, "You built the shrine of light."); chron(S, f, "A shrine of light was raised in " + S.k[f].name + ".", "sun"); return "The shrine glows in the square. The temple loves you for it."; }
        if (i === 1) { mood(S, f, { temple: -4 }); remember(ch, -10); return ch.first + " sighs and leaves."; } mood(S, f, { temple: -10, merchants: 3 }); remember(ch, -40); return ch.first + " leaves, very upset."; } },
    festival: { role: "steward", w: 1.2, can: (S, f, s, k) => k.stage >= 1 && k.res.food >= 120 && !(s.happyT > 0),
      make: (S, f, x, ch) => ({ text: ch.name + " bows. \"The people have worked so hard this year, Your Majesty. Shall we hold the Lantern Festival?\"",
        opts: [L("A great festival!", { cost: { food: 120, gold: 80 }, likes: ["folk", "nobles", "merchants", "temple"], note: "Happy people grow faster for 90 s" }), L("A small feast", { cost: { food: 50 }, likes: ["folk"] }), L("No time for parties", { dislikes: ["folk"] })] }),
      pick: (S, f, i, x, ch) => { const s = st(S, f); if (i === 0) { mood(S, f, { folk: 9, nobles: 7, merchants: 7, temple: 5 }); s.happyT = 90; chron(S, f, S.k[f].name + " held a great Lantern Festival.", "star"); const c = castleC(S, f); for (let j = 0; j < 6; j++) S.fx.push({ kind: "shout", x: c.x + (rnd() - .5) * 8, y: c.y + (rnd() - .5) * 6, t: 0, life: 2, text: pick(["Hooray!", "Long live the crown!", "Dance!", "What a party!"]) }); return "Lanterns fill the sky! Everyone is happy."; }
        if (i === 1) { mood(S, f, { folk: 4 }); return "A nice little feast."; } mood(S, f, { folk: -3 }); return "Back to work, everyone."; } },
    thief: { role: "thief", w: 1.2, can: () => true,
      make: (S, f, x, ch) => ({ text: "The guards drag in " + ch.first + " " + ch.name.split(" ").slice(1).join(" ") + ", caught stealing bread from the royal kitchen. \"I was hungry. I'm sorry.\"",
        opts: [L("Pardon " + ch.first, { likes: ["folk"], dislikes: ["nobles"] }), L("Make " + ch.first + " work in the mines", { note: "+1 worker" }), L("Throw " + ch.first + " in jail", { likes: ["nobles"], dislikes: ["folk"] })] }),
      pick: (S, f, i, x, ch) => { const s = st(S, f);
        if (i === 0) { mood(S, f, { folk: 5, nobles: -3 }); remember(ch, 50, "You pardoned them."); s.later.push({ ev: "tip", at: S.time + 240 + rnd() * 200, who: ch.id }); return ch.first + " runs off with a grin and a wave."; }
        if (i === 1) { addVillagers(S, f, 1); remember(ch, -15, "You sent them to the mines."); return ch.first + " now works for the kingdom."; }
        mood(S, f, { nobles: 4, folk: -3 }); remember(ch, -50, "You jailed them."); return ch.first + " is in jail."; } },
    tip: { w: 0, make: (S, f, x, ch) => ch.opinion <= 0 ? null : ({ text: ch.first + " the thief, whom you pardoned, sneaks into the throne room. \"I found a hidden cave full of old treasure. I owe you — want to know where?\"",
        opts: [L("Send soldiers to dig it up"), L("Let " + ch.first + " keep it")] }),
      pick: (S, f, i, x, ch) => { if (i === 0) { const g = 250 + Math.floor(rnd() * 250); S.k[f].res.gold += g; chron(S, f, "A thief's tip led " + S.k[f].name + " to a hidden treasure cave (" + g + " gold).", "gem"); if (rnd() < 0.25) { const a = freeArt(S, f); if (a) giveArt(S, f, a, "in a treasure cave"); } return "Your soldiers dig up " + g + " gold!"; }
        remember(ch, 40, "You let them keep the treasure."); st(S, f).flags.thiefFriend = ch.id; chron(S, f, ch.name + " the thief became a friend of the crown.", "heart"); return ch.first + " is now your friend — and knows all the secret paths."; } },
    veteran: { w: 2, can: (S, f) => S.units.some(u => u.f === f && u.rank >= 2 && !u.general && !u.vetAsked && u.hp > 0),
      make: (S, f, x) => { const u = S.units.find(v => v.f === f && v.rank >= 2 && !v.general && !v.vetAsked && v.hp > 0); if (!u) return null; u.vetAsked = 1; const ch = newChar(S, f, "soldier", { unit: u.id }); x.u = u.id; x.who = ch.id; u.named = ch.first;
        return { who: ch, text: ch.name + ", a " + K.U[u.kind].name.toLowerCase() + " with " + (u.kills || 0) + " victories, has saved many lives. The whole army is cheering " + ch.first + "'s name.",
          opts: [L("Make " + ch.first + " a General", { cost: { gold: 100 }, likes: ["nobles"], note: "Much stronger, leads your army" }), L("Give " + ch.first + " a farm to retire", { likes: ["folk"] }), L("A medal will do", { cost: { gold: 20 } })] }; },
      pick: (S, f, i, x, ch) => { const u = K.get(S, x.u); if (!u || u.hp <= 0) return "Sadly, the soldier has fallen.";
        if (i === 0) { u.general = ch.first; u.maxhp *= 1.6; u.hp = u.maxhp; u.dmg *= 1.5; mood(S, f, { nobles: 4 }); remember(ch, 60, "You made them a General."); ch.name = "General " + ch.first; chron(S, f, ch.first + " rose from the ranks to become a General of " + S.k[f].name + ".", "sword"); return "All hail General " + ch.first + "!"; }
        if (i === 1) { u.kind = "villager"; Object.assign(u, { hp: 40, maxhp: 40, dmg: 2, range: 0.8, order: null, rank: 0 }); mood(S, f, { folk: 5 }); remember(ch, 40, "You gave them a farm."); return ch.first + " hangs up the sword and becomes a farmer."; }
        remember(ch, 10); return ch.first + " pins the medal on proudly."; } },
    envoy: { role: "envoy", w: 2, can: (S, f, s) => S.time > 280 && rivals(S, f, true).some(k => !K.peace(S, f, k.f)),
      make: (S, f, x, ch) => { const r = pick(rivals(S, f, true).filter(k => !K.peace(S, f, k.f))); x.rf = r.f; ch.from = r.f; const raider = r.style === "raider";
        x.raider = raider;
        if (raider) return { text: ch.name + " of " + r.name + " throws a glove at your feet. \"My ruler demands 200 gold. Pay — or our army marches on you.\"",
          opts: [L("Pay the 200 gold", { cost: { gold: 200 }, dislikes: ["nobles"], note: "Peace for 3 minutes" }), L("Refuse", { likes: ["nobles"], note: "They will want to attack you" }), L("Laugh at the envoy", { likes: ["nobles", "folk"], note: "−fame, they get angry" })] };
        return { text: ch.name + " of " + r.name + " bows politely. \"My ruler offers peace between our kingdoms, if you send 150 gold as a sign of friendship.\"",
          opts: [L("Accept the peace", { cost: { gold: 150 }, note: "Peace for 5 minutes" }), L("Accept, but pay nothing", { note: "Only works if your fame is high" }), L("Refuse")] }; },
      pick: (S, f, i, x, ch) => { const r = S.k[x.rf], s = st(S, f); if (!r || !r.alive) return "The envoy's kingdom is gone.";
        if (x.raider) { if (i === 0) { makePact(S, f, r.f, 180, "agreed to a truce, for a price"); return "You paid. " + r.short + " will leave you alone for now."; }
          if (r.ai) r.ai.grudge = f; if (i === 1) { mood(S, f, { nobles: 4 }); return r.short + " will remember this. Get your army ready!"; }
          mood(S, f, { nobles: 7, folk: 3 }); s.rep = clamp(s.rep - 6, 0, 100); if (r.ai) r.ai.atkCd = Math.min(r.ai.atkCd, 10); chron(S, f, S.k[f].name + " laughed at the envoy of " + r.name + ".", "sword"); return "The envoy storms out. " + r.short + " is coming for you!"; }
        if (i === 0) { makePact(S, f, r.f, 300); s.rep = clamp(s.rep + 5, 0, 100); return "Peace with " + r.short + " for 5 minutes. Their armies will not attack you."; }
        if (i === 1) { if (s.rep >= 60) { makePact(S, f, r.f, 240); return "Your fame is so great that " + r.short + " agrees anyway! Peace for 4 minutes."; } if (r.ai) r.ai.grudge = f; return r.short + " feels insulted. No peace."; }
        return "The envoy leaves. No treaty today."; } },
    shortage: { role: "envoy", w: 1.5, can: (S, f) => rivals(S, f, true).some(k => k.need && k.need.until > S.time),
      make: (S, f, x, ch) => { const r = rivals(S, f, true).find(k => k.need && k.need.until > S.time); if (!r) return null; x.rf = r.f; x.res = r.need.res; ch.from = r.f;
        return { text: ch.name + " of " + r.name + " looks worried. \"Our " + x.res + " stores are empty. We will pay well for 150 " + x.res + ".\"",
          opts: [L("Sell at a high price", { cost: { [x.res]: 150 }, likes: ["merchants"], note: "+330 gold" }), L("Sell at a fair price", { cost: { [x.res]: 150 }, note: "+160 gold, +fame" }), L("Let them suffer", { note: "They get weaker" })] }; },
      pick: (S, f, i, x, ch) => { const r = S.k[x.rf], s = st(S, f); if (!r) return "";
        if (i < 2) { S.k[f].res.gold += i ? 160 : 330; r.res[x.res] += 150; r.need = null; if (i) { s.rep = clamp(s.rep + 12, 0, 100); remember(ch, 30); } mood(S, f, { merchants: i ? 2 : 6 }); return "Sold! +" + (i ? 160 : 330) + " gold."; }
        return r.short + " will have a hard time."; } },
    buyart: { role: "envoy", w: 1, can: (S, f) => (S.k[f].arts || []).length > 0 && rivals(S, f, true).length && S.time > 400,
      make: (S, f, x, ch) => { const r = pick(rivals(S, f, true)), a = pick(S.k[f].arts); x.rf = r.f; x.a = a; x.p = 700 + Math.floor(rnd() * 6) * 100; ch.from = r.f;
        return { text: ch.name + " of " + r.name + " opens a chest full of gold. \"My ruler wants your " + K.ARTS[a].name + ". " + x.p.toLocaleString("en-US") + " gold — today only.\"", opts: [L("Sell the " + K.ARTS[a].name, { note: "+" + x.p + " gold, they get its power" }), L("It is not for sale")] }; },
      pick: (S, f, i, x) => { if (i) return "The envoy closes the chest."; const k = S.k[f], r = S.k[x.rf]; if (!r || !k.arts.includes(x.a)) return ""; k.arts = k.arts.filter(a => a !== x.a); (r.arts || (r.arts = [])).push(x.a); k.res.gold += x.p;
        chron(S, undefined, k.name + " sold the " + K.ARTS[x.a].name + " to " + r.name + " for " + x.p + " gold.", "coin"); return "+" + x.p + " gold. " + r.short + " now has the " + K.ARTS[x.a].name + "."; } },
    letters: { who: "advisor", w: 1.5, can: (S, f, s) => S.time > 400 && !s.flags.letters,
      make: (S, f, x, ch) => { st(S, f).flags.letters = 1; const r = rivals(S, f)[0]; if (!r) return null; x.rf = r.f;
        return { name: "Captain of the Guard", look: "soldier", role: "the captain of your guard", text: "\"Your Majesty, we found letters with a broken seal in the rooms of " + ch.name + ", your royal advisor. They seem to be written to " + r.name + ".\"",
          opts: [L("Investigate quietly", { cost: { gold: 60 } }), L("Arrest " + ch.first + " at once", { note: "What if they are innocent?" }), L("Ignore it — " + ch.first + " is loyal")] }; },
      pick: (S, f, i, x, ch) => { const traitor = ch.secret === "traitor", r = S.k[x.rf];
        if (i === 0) { if (!traitor) { remember(ch, -5); return "The letters were only poems to a cousin. " + ch.first + " is loyal after all."; }
          st(S, f).later.push({ ev: "spyChoice", at: S.time + 1, who: ch.id, rf: x.rf }); return "It's true: " + ch.first + " has been spying for " + (r ? r.short : "a rival") + "!"; }
        if (i === 1) { if (traitor) { ch.alive = false; ch.secret = ""; mood(S, f, { nobles: 2 }); chron(S, f, "Royal advisor " + ch.name + " was unmasked as a spy.", "dagger"); return "Caught! " + ch.first + " confesses to spying."; }
          mood(S, f, { nobles: -10 }); remember(ch, -70, "You arrested them for nothing."); ch.alive = false; return "The letters were innocent poems. " + ch.first + " leaves your court forever, and the nobles are angry."; }
        if (traitor) st(S, f).later.push({ ev: "betrayal", at: S.time + 120 + rnd() * 120, who: ch.id, rf: x.rf }); remember(ch, 15); return "You trust " + ch.first + "."; } },
    spyChoice: { w: 0, make: (S, f, x, ch) => ({ name: ch.name, look: "advisor", role: "the spy in your court", text: ch.first + " stands before you in chains. \"Spare me, and I will send " + (S.k[x.rf] ? S.k[x.rf].short : "them") + " whatever lies you want.\"",
        opts: [L("Banish " + ch.first), L("Make " + ch.first + " a double agent", { note: "Feed them lies" })] }),
      pick: (S, f, i, x, ch) => { const r = S.k[x.rf]; ch.secret = "";
        if (i === 0) { ch.alive = false; chron(S, f, "The spy " + ch.name + " was banished from " + S.k[f].name + ".", "dagger"); return ch.first + " is banished."; }
        remember(ch, 20, "You spared them and made them a double agent."); if (r && r.ai) { r.ai.atkCd = (r.ai.atkCd || 0) + 150; if (r.ai.grudge === f) r.ai.grudge = null; } chron(S, f, ch.name + " became a double agent, feeding lies to " + (r ? r.name : "the enemy") + ".", "mask"); return (r ? r.short : "The enemy") + " now believes your castle is far too strong to attack."; } },
    protect: { role: "farmer", w: 0, can: (S, f, s) => s.hurtT > S.time - 60 && S.time - (s.asked.protect || -999) > 240,
      make: (S, f, x, ch) => { st(S, f).asked.protect = S.time; return { text: ch.name + " and a crowd of angry villagers fill the hall. \"Monsters burned our homes! What will you do to protect us?\"",
        opts: [L("Promise a new watchtower soon", { note: "Build one in 2 minutes, or they will be furious" }), L("Pay for the repairs", { cost: { gold: 120 }, likes: ["folk"] }), L("Tell them to be brave", { dislikes: ["folk"] })] }; },
      pick: (S, f, i, x, ch) => { const s = st(S, f);
        if (i === 0) { s.promise = { until: S.time + 120, towers: K.count(S, f, "tower"), who: ch.id }; return "The people will be watching. Build a watchtower within 2 minutes!"; }
        if (i === 1) { mood(S, f, { folk: 7 }); remember(ch, 30); return "The villagers rebuild their homes."; } mood(S, f, { folk: -8 }); remember(ch, -30, "You told them to be brave."); return "The villagers go home, grumbling."; } },
    fever: { role: "priest", w: 1, can: (S, f, s, k) => k.pop >= 20 && S.time > 300,
      make: (S, f, x, ch) => ({ text: ch.name + " brings bad news. \"A fever is spreading in the poor quarter. Many are sick.\"",
        opts: [L("Pay healers", { cost: { gold: 100 }, likes: ["folk"] }), L("Close off the quarter", { dislikes: ["folk"], note: "Some will not make it" }), L("Pray for them", { likes: ["temple"], note: "Maybe it passes, maybe not" })] }),
      pick: (S, f, i, x, ch) => { const vill = S.units.filter(u => u.f === f && u.kind === "villager" && u.hp > 0);
        const lose = n => { for (let j = 0; j < n && vill[j]; j++) { vill[j].hp = 0; vill[j].killedBy = -1; } };
        if (i === 0) { mood(S, f, { folk: 5 }); return "The healers save everyone."; }
        if (i === 1) { lose(2); mood(S, f, { folk: -6 }); return "The fever is stopped, but 2 people were lost."; }
        mood(S, f, { temple: 5 }); if (rnd() < 0.5) return "The fever passes. The temple says the gods listened."; lose(5); mood(S, f, { folk: -8 }); chron(S, f, "A fever took five lives in " + S.k[f].name + ".", "skull"); return "The fever spreads. 5 people were lost."; } },
    tunnel: { role: "miner", w: 1, can: (S, f) => K.count(S, f, "goldmine") > 0 && S.time > 240,
      make: (S, f, x, ch) => ({ text: ch.name + " is covered in dust. \"We broke into an old tunnel under the gold mine! There are strange carvings... and noises.\"",
        opts: [L("Explore the tunnel", { note: "Treasure — or monsters?" }), L("Seal it up")] }),
      pick: (S, f, i, x, ch) => { if (i) return "The tunnel is bricked up. The noises stop."; const r = rnd(), mine = S.bld.find(b => b.f === f && b.type === "goldmine"), at = mine ? K.cen(mine) : castleC(S, f);
        if (r < 0.45) { S.k[f].res.gold += 320; return "Ancient gold coins! +320 gold."; }
        if (r < 0.7) { const a = freeArt(S, f); if (a) { giveArt(S, f, a, "deep under the gold mine"); return "Deep inside, your miners found the " + K.ARTS[a].name + "!"; } S.k[f].res.gold += 200; return "Old treasure: +200 gold."; }
        for (let j = 0; j < 4; j++) { const u = K.spawnUnit(S, 3, j < 1 ? "mole" : "beetle", at); u.home = f; } S.fx.push({ kind: "alarm", x: at.x, y: at.y, t: 0, life: 6, f }); return "Monsters pour out of the tunnel!"; } },
    taxes: { role: "farmer", w: 0, can: (S, f, s) => s.tax === 2 && s.mood.folk < 45 && S.time - (s.asked.taxes || -999) > 200,
      make: (S, f, x, ch) => { st(S, f).asked.taxes = S.time; return { text: ch.name + " speaks for the villages. \"Your taxes are crushing us! We can't feed our children.\"",
        opts: [L("Lower the taxes", { likes: ["folk"] }), L("Keep them as they are", { dislikes: ["folk"] }), L("Raise them even more", { dislikes: ["folk"], note: "+100 gold now" })] }; },
      pick: (S, f, i, x, ch) => { const s = st(S, f); if (i === 0) { s.tax = 1; mood(S, f, { folk: 6 }); return "Taxes are back to normal."; } if (i === 1) { mood(S, f, { folk: -5 }); return "The taxes stay high."; } S.k[f].res.gold += 100; mood(S, f, { folk: -12 }); remember(ch, -40); return "+100 gold. The villages are furious."; } },
    duke: { role: "noble", w: 0.6, can: (S, f, s) => S.time > 800 && !s.flags.duke,
      make: (S, f, x, ch) => { st(S, f).flags.duke = 1; ch.name = "Duke " + ch.first + " " + ch.name.split(" ").slice(-2).join(" ");
        return { text: "A succession crisis! " + ch.name + ", a distant cousin of the old king, says the crown should be theirs. Half the nobles listen.",
          opts: [L("Give the duke lands to keep quiet", { cost: { gold: 200 }, likes: ["nobles"] }), L("Arrest the duke", { likes: ["folk"], dislikes: ["nobles"], note: "The duke may escape" }), L("Let the nobles vote", { note: "Win if the nobles like you" })] }; },
      pick: (S, f, i, x, ch) => { const s = st(S, f);
        if (i === 0) { mood(S, f, { nobles: 10 }); remember(ch, 30); return "The duke takes the lands and bows to you."; }
        if (i === 1) { mood(S, f, { nobles: -12, folk: 4 }); if (rnd() < 0.4) { const r = rivals(S, f, true)[0]; if (r) { for (let j = 0; j < 5; j++) K.spawnUnit(S, r.f, "soldier", castleC(S, r.f)).order = { type: "defend" }; ch.f = r.f; } chron(S, f, ch.name + " escaped to " + (r ? r.name : "the wild") + " with loyal soldiers.", "dagger"); return "The duke escaped to " + (r ? r.short : "the hills") + " with soldiers!"; } ch.alive = false; return "The duke is in the tower."; }
        if (s.mood.nobles >= 55) { mood(S, f, { nobles: 10 }); chron(S, f, "The nobles voted for their ruler in the succession crisis.", "crown"); remember(ch, -20); return "The nobles vote for you! Your crown is safer than ever."; }
        const g = Math.floor(S.k[f].res.gold * 0.25); S.k[f].res.gold -= g; mood(S, f, { nobles: -8 }); chron(S, f, "The nobles sided with " + ch.name + "; the crown paid " + g + " gold to keep the throne.", "crown"); return "The nobles vote for the duke! You keep the throne only by paying " + g + " gold."; } },
  };

  // crises: big events for the whole world, every human ruler gets a choice
  const CR = {
    winter: { idle: 2, name: "The Great Winter", len: 110, start: S => { chron(S, undefined, "The Great Winter came. Snow covered the land.", "snow"); },
      card: { look: "steward", name: "The Great Winter", role: "a crisis for the whole world", text: "Snow is falling and will not stop. The fields are frozen: farms grow less than half the food, and everyone is hungry.",
        opts: [L("Open the royal granary", { cost: { food: 80 }, likes: ["folk", "temple"], note: "Your people eat normally" }), L("Buy grain from merchants", { cost: { gold: 250 }, likes: ["merchants"], note: "+260 food" }), L("Ration the food", { dislikes: ["folk"], note: "Everyone eats less" })] },
      pick: (S, f, i) => { const s = st(S, f); if (i === 0) { s.cr = { eat: 1 }; mood(S, f, { folk: 10, temple: 4 }); return "Bread for everyone from the royal granary."; } if (i === 1) { S.k[f].res.food += 260; mood(S, f, { merchants: 4 }); return "Wagons of grain arrive (+260 food)."; } s.cr = { eat: 0.65 }; mood(S, f, { folk: -10 }); return "Smaller meals for everyone."; },
      ai: (S, f) => { S.k[f].res.food += 120; } },
    flood: { idle: 2, name: "The Great Flood", len: 80, start: S => { chron(S, undefined, "The rivers burst their banks in the Great Flood.", "wave");
        for (const b of S.bld) if ((b.type === "farm" || b.type === "lumber" || b.type === "house") && b.f < 3 && nearWater(S, b)) b.wet = 1; },
      card: { look: "farmer", name: "The Great Flood", role: "a crisis for the whole world", text: "The rivers are rising fast! Farms, camps and houses near water will be flooded.",
        opts: [L("Build dikes", { cost: { wood: 140, stone: 90 }, note: "Your buildings stay dry" }), L("Move everyone to high ground", { note: "No damage, but less work gets done" }), L("Pray to the river", { likes: ["temple"], note: "50% chance the flood spares you" })] },
      pick: (S, f, i) => { const s = st(S, f); if (i === 0) { s.cr = { dry: 1 }; return "Your dikes hold back the water."; } if (i === 1) { s.cr = { dry: 1, slow: 0.75 }; return "Your people climb to the hills with their things."; } mood(S, f, { temple: 6 }); if (rnd() < 0.5) { s.cr = { dry: 1 }; return "The water turns away from your land!"; } s.cr = {}; return "The water keeps coming…"; },
      ai: (S, f) => { st0(S, f).cr = { dry: rnd() < 0.5 ? 1 : 0 }; } },
    dragon: { idle: 0, name: "The Dragon Awakening", len: 420, start: S => { const at = dragonSpot(S); const u = K.spawnUnit(S, 3, "dragon", at); u.x = at.x; u.y = at.y; u.dragon = 1; S.crisis.dragon = u.id; retarget(S, u);
        chron(S, undefined, "The Ancient Dragon woke up in the mountains!", "dragon"); S.fx.push({ kind: "alarm", x: at.x, y: at.y, t: 0, life: 8 }); },
      card: { look: "wizard", name: "The Dragon Awakening", role: "a crisis for the whole world", text: "An Ancient Dragon has woken in the mountains. It burns whole towns, and it is looking for its next meal.",
        opts: [L("Fight it with everything", { likes: ["nobles"], note: "Huge reward if your army kills it" }), L("Pay it 400 gold to leave you alone", { cost: { gold: 400 }, dislikes: ["nobles"] }), L("Call all the kings together", { note: "All kingdoms make peace until it dies — if they trust you" })] },
      pick: (S, f, i) => { const s = st(S, f); if (i === 0) { mood(S, f, { nobles: 5 }); return "Sharpen the spears! The dragon will meet your army."; }
        if (i === 1) { s.flags.tribute = 1; const d = K.get(S, S.crisis && S.crisis.dragon); if (d && d.home === f) retarget(S, d); return "The dragon takes the gold and looks somewhere else."; }
        if (s.rep >= 35) { S.truceT = S.time + 9999; s.flags.council = 1; chron(S, undefined, S.k[f].name + " called the kings together: every kingdom stands united against the dragon.", "dove"); return "The kings agree! No kingdom will attack another while the dragon lives."; }
        return "The other kings don't trust you enough (fame below 35). You stand alone."; } },
    invasion: { idle: -1, name: "The Monster Invasion", len: 60, can: S => !S.calm, start: S => { S.bigWave = 2.4; S.waveT = Math.min(S.waveT, 28); S.warned = false; chron(S, undefined, "A monster invasion swept out of the lairs.", "fire"); },
      card: { look: "soldier", name: "The Monster Invasion", role: "a crisis for the whole world", text: "Scouts are screaming: the biggest monster horde ever seen is coming out of the lairs in less than 30 seconds!",
        opts: [L("Offer every king a truce", { note: "Kingdoms stop fighting each other for 3 minutes, if they trust you" }), L("Hire mercenaries", { cost: { gold: 280 }, note: "+6 soldiers now" }), L("Strengthen the walls", { cost: { stone: 150 }, note: "Castle and towers fully repaired" })] },
      pick: (S, f, i) => { const s = st(S, f); if (i === 0) { if (s.rep >= 30) { S.truceT = Math.max(S.truceT, S.time + 180); chron(S, undefined, S.k[f].name + " united the kings against the monster horde.", "dove"); return "All kings agree to fight the monsters together!"; } return "The kings don't trust you enough (fame below 30)."; }
        if (i === 1) { const c = castleC(S, f); for (let j = 0; j < 6; j++) K.spawnUnit(S, f, j < 4 ? "soldier" : "archer", c).order = { type: "defend" }; return "Six mercenaries join your army."; }
        S.bld.forEach(b => { if (b.f === f && (b.type === "castle" || b.type === "tower" || b.type === "outpost")) b.hp = b.maxhp; }); return "Your walls are strong again."; } },
    famine: { idle: 0, name: "The Great Famine", len: 150, start: S => { chron(S, undefined, "A great famine spread across the land.", "skull"); S.k.forEach(k => { if (!human(S, k.f) && k.alive && rnd() < 0.7) k.need = { res: "food", until: S.time + 150 }; }); },
      card: { look: "priest", name: "The Great Famine", role: "a crisis for the whole world", text: "The crops are sick in every kingdom. Farms make much less food for a while. Rival kingdoms may beg you for food — or attack for it.",
        opts: [L("Ration the food", { dislikes: ["folk"], note: "Everyone eats less" }), L("Buy food from faraway lands", { cost: { gold: 250 }, note: "+220 food" }), L("Feed the poor first", { cost: { food: 100 }, likes: ["folk", "temple"] })] },
      pick: (S, f, i) => { const s = st(S, f); if (i === 0) { s.cr = { eat: 0.7 }; mood(S, f, { folk: -8 }); return "Smaller meals for everyone."; } if (i === 1) { S.k[f].res.food += 220; return "Ships of grain arrive (+220 food)."; } mood(S, f, { folk: 12, temple: 8 }); return "The poor are fed. The people love you for it."; },
      ai: (S, f) => { S.k[f].res.food += 80; } },
    civilwar: { idle: 2, name: "Civil War", len: 120, can: S => S.k.some(k => k.alive && !human(S, k.f)),
      start: S => { const r = pick(S.k.filter(k => k.alive && !human(S, k.f))); S.crisis.rf = r.f; r.res.gold *= 0.7; spawnRebels(S, r.f, Math.min(9, 4 + (r.stage || 0) * 1.5) | 0); chron(S, undefined, "Civil war broke out in " + r.name + ".", "fire"); },
      card: S => { const r = S.k[S.crisis.rf]; return { look: "envoy", name: "Civil War in " + r.short, role: "a crisis for the whole world", text: "Rebels have risen against " + r.name + "! Their army is fighting its own people. Their envoy begs for help — but their weakness is also your chance.",
        opts: [L("Invade while they are weak", { likes: ["nobles"], dislikes: ["temple"], note: "Your army marches on their castle, −fame" }), L("Send help", { cost: { gold: 150, food: 120 }, likes: ["temple"], note: "Peace with them for 6 minutes, +fame" }), L("Stay out of it")] }; },
      pick: (S, f, i) => { const s = st(S, f), r = S.k[S.crisis.rf]; if (!r || !r.alive) return "";
        if (i === 0) { breakPact(S, f, r.f, true); const c = K.get(S, r.castle); if (c) S.units.forEach(u => { if (u.f === f && u.kind !== "villager" && !u.hero) u.order = { type: "attack", tid: c.id }; }); s.rep = clamp(s.rep - 10, 0, 100); mood(S, f, { nobles: 5, temple: -4 }); return "Your army marches on " + r.short + "!"; }
        if (i === 1) { makePact(S, f, r.f, 360, "made peace after " + S.k[f].name + " sent help in the civil war"); s.rep = clamp(s.rep + 15, 0, 100); mood(S, f, { temple: 5 }); return r.short + " will never forget this. Peace for 6 minutes."; }
        return "You watch from a safe distance."; } },
  };
  function st0(S, f) { const k = S.k[f]; if (!k.st) k.st = { mood: { folk: 60, nobles: 55, merchants: 55, temple: 55 }, rep: 50, tax: 1, court: [], later: [], next: 99999, flags: {}, asked: {}, low: {}, ai: 1 }; return k.st; }
  function nearWater(S, b) { const c = K.cen(b); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = Math.floor(c.x + dx), y = Math.floor(c.y + dy); if (K.inMap(x, y) && S.map.t[K.idx(x, y)] === K.T.WATER) return true; } return false; }
  function dragonSpot(S) { const cs = S.k.filter(k => k.alive).map(k => castleC(S, k.f)); let best = { x: 40, y: 40 }, bd = -1;
    for (let i = 0; i < 60; i++) { const x = 3 + rnd() * (K.W - 6), y = 3 + rnd() * (K.H - 6), d = Math.min(...cs.map(c => Math.hypot(c.x - x, c.y - y))); if (d > bd) { bd = d; best = { x, y }; } } return best; }
  function retarget(S, u) { const ok = S.k.filter(k => k.alive && !(k.st && k.st.flags && k.st.flags.tribute)), list = ok.length ? ok : S.k.filter(k => k.alive); if (!list.length) return;
    const w = list.map(k => 1 + k.pop / 20), sum = w.reduce((a, b) => a + b, 0); let r = rnd() * sum, t = list[0]; for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) { t = list[i]; break; } }
    u.home = t.f; u.tb = 0; u.retT = 75; if (human(S, t.f)) K.msg(S, "The Ancient Dragon is flying toward your kingdom!", "warn", t.f); }

  // ---------------- cases (a visitor waiting in the throne room) ----------------
  function open(S, f, evId, x, whoId) {
    const E = EV[evId] || null, s = st(S, f); x = x || {}; if (!E) return null;
    let ch = whoId ? charOf(S, whoId) : null; if (whoId && (!ch || !ch.alive)) return null;
    if (!ch && E.who === "advisor") ch = S.chars.find(c => c.f === f && c.role === "advisor" && c.alive); if (E.who === "advisor" && !ch) return null;
    const temp = !ch && E.role ? newChar(S, f, E.role) : null; if (temp) ch = temp;
    if (!ch && evId !== "veteran") return null; // follow-up visits need the person they are about
    const m = E.make(S, f, x, ch); if (!m) { if (temp) S.chars.splice(S.chars.indexOf(temp), 1); return null; }
    if (m.who) ch = m.who;
    const c = { id: S.caseN++, ev: evId, who: ch ? ch.id : 0, name: m.name || ch.name, role: m.role || ROLE[ch.role] || "", look: m.look || (ch ? ch.role : "steward"), from: ch && ch.from !== undefined ? ch.from : -1,
      text: m.text, opts: m.opts, t: m.t || 120, x };
    s.court.push(c); if (s.court.length === 1) say(S, f, c.name + " is waiting in your throne room.", "court"); if (f === 0 && !S.guest) K.sfx && K.sfx("bell"); return c;
  }
  function openCrisis(S, f, id) { const C = CR[id], s = st(S, f), card = typeof C.card === "function" ? C.card(S) : C.card;
    const c = { id: S.caseN++, ev: "crisis:" + id, who: 0, name: card.name, role: card.role, look: card.look, from: -1, text: card.text, opts: card.opts, t: 45, x: {}, crisis: 1 };
    s.court.unshift(c); say(S, f, C.name + "! You must decide what to do — open the Court.", "warn"); return c; }
  K.decide = function (S, f, id, i) {
    const s = st(S, f), c = s.court.find(z => z.id === id); if (!c) return ""; const o = c.opts[i]; if (!o) return ""; const k = S.k[f];
    if (o.cost && !K.afford(k, o.cost)) return "Not enough " + Object.keys(o.cost).find(r => k.res[r] < o.cost[r]) + " for that.";
    pay(k, o.cost || {}); s.court = s.court.filter(z => z !== c);
    let res;
    const X = K.story.ext && K.story.ext[c.ev];
    if (X) res = X.pick(S, f, c, i);
    else if (c.ev === "adv") res = K.adv.pick(S, f, c, i);
    else if (c.ev.startsWith("crisis:")) { const C = CR[c.ev.slice(7)]; res = C.pick(S, f, i); }
    else { const E = EV[c.ev], ch = charOf(S, c.who) || { first: c.name, name: c.name, notes: [], opinion: 0 }; res = E.pick(S, f, i, c.x, ch); }
    for (const g of o.likes || []) mood(S, f, { [g]: 3 }); for (const g of o.dislikes || []) mood(S, f, { [g]: -3 });
    if (res) say(S, f, res, "court");
    return "";
  };
  function ignored(S, f, c) { const ch = charOf(S, c.who);
    if (c.ev === "adv") { K.adv.auto(S, f, c); return; } if (K.story.ext && K.story.ext[c.ev]) { K.story.ext[c.ev].auto(S, f, c); return; }
    if (c.crisis) { const C = CR[c.ev.slice(7)], i = C.idle; const r = i >= 0 ? C.pick(S, f, i) : ""; say(S, f, "You did not answer in time. " + (r || "Your people face it on their own."), "warn"); return; }
    remember(ch, -20, "You never answered them."); const g = { farmer: "folk", thief: "folk", merchant: "merchants", noble: "nobles", priest: "temple", miner: "folk", steward: "folk" }[ch && ch.role] || "nobles";
    mood(S, f, { [g]: -4 }); say(S, f, c.name + " left the throne room without an answer.", "warn"); }
  // things that happen by themselves later (a betrayal, a deserting knight)
  function happen(S, f, L2) {
    const ch = charOf(S, L2.who); if (!ch || !ch.alive) return;
    if (L2.ev === "betrayal") { const c = K.get(S, S.k[f].castle), r = S.k[L2.rf], k = S.k[f]; if (c) { c.hp = Math.max(c.maxhp * 0.15, c.hp - c.maxhp * 0.35); }
      const g = Math.floor(k.res.gold * 0.25); k.res.gold -= g; if (r && r.alive) r.res.gold += g; ch.alive = false; ch.f = r ? r.f : -1;
      chron(S, f, "Betrayal! " + ch.name + " opened a secret gate and fled to " + (r ? r.name : "the enemy") + " with " + g + " gold.", "dagger"); say(S, f, "Betrayal! " + ch.name + " sabotaged your castle and ran off with " + g + " gold!", "bad");
      if (r && r.ai) { r.ai.grudge = f; r.ai.atkCd = Math.min(r.ai.atkCd, 5); } return; }
    if (L2.ev === "turncoat") { const u = K.get(S, ch.unit); const r = S.k[L2.rf]; if (!u || u.hp <= 0 || !r || !r.alive) return; u.f = r.f; u.order = { type: "defend" }; S.idMap = null; ch.f = r.f;
      chron(S, f, ch.name + " deserted " + S.k[f].name + " and went back to " + r.name + ".", "dagger"); say(S, f, ch.name + " was a spy all along and has gone back to " + r.short + "!", "bad"); return; }
    open(S, f, L2.ev, { rf: L2.rf }, L2.who);
  }

  // ---------------- every step ----------------
  const TAX = [{ gold: 0.45, folk: 8, merchants: 4, nobles: -4 }, { gold: 1, folk: 0, merchants: 0, nobles: 0 }, { gold: 1.8, folk: -16, merchants: -8, nobles: 5 }];
  K.TAXES = [{ name: "Low", desc: "Less gold. The people and merchants are happier." }, { name: "Normal", desc: "" }, { name: "High", desc: "Much more gold. The people get angry." }];
  K.story = {};
  K.story.step = function (S, dt) {
    init(S); if (S.over) return;
    // crises
    if (S.crisis) { const C = CR[S.crisis.id]; S.crisis.t -= dt; crisisStep(S, dt);
      if (S.crisis.t <= 0) { endCrisis(S); } }
    else if (S.time > S.crisisT) { const left = Object.keys(CR).filter(id => !S.crisesDone.includes(id) && (!CR[id].can || CR[id].can(S))); S.crisisT = S.time + 330 + rnd() * 200;
      if (left.length) { const id = pick(left); S.crisesDone.push(id); S.crisis = { id, t: CR[id].len }; CR[id].start(S); for (const k of S.k) if (k.alive) { if (human(S, k.f)) openCrisis(S, k.f, id); else if (CR[id].ai) CR[id].ai(S, k.f); } K.sfx && K.sfx("horn"); } }
    if (S.truceT > S.time && S.truceT < S.time + 5000) { /* a timed truce */ } else if (S.truceT > S.time && !(S.crisis && S.crisis.id === "dragon")) S.truceT = 0;
    S.tick2 = (S.tick2 || 0) + dt; const slow = S.tick2 >= 2; if (slow) S.tick2 = 0;
    for (const k of S.k) {
      if (!k.alive) continue; const f = k.f, hum = human(S, f);
      if (slow) { stage(S, k); effects(S, k, hum); }
      // a rival may run short of something (a trade chance for the others)
      if (!hum && slow && (!k.need || k.need.until < S.time) && rnd() < 0.006) k.need = { res: pick(["food", "wood", "stone"]), until: S.time + 120 };
      if (!hum) continue;
      const s = st(S, f);
      s.court.forEach(c => { c.t -= dt; }); const gone = s.court.filter(c => c.t <= 0); if (gone.length) { s.court = s.court.filter(c => c.t > 0); gone.forEach(c => ignored(S, f, c)); }
      const due = s.later.filter(L2 => L2.at <= S.time); if (due.length) { s.later = s.later.filter(L2 => L2.at > S.time); due.forEach(L2 => happen(S, f, L2)); }
      s.next -= dt; if (s.next <= 0) { s.next = (40 + rnd() * 35) * (s.biz && s.biz.inn ? 0.75 : 1); if (s.court.length < 3) visitor(S, f, s, k); }
      if (s.happyT > 0) s.happyT -= dt;
      if (s.promise && S.time > s.promise.until) { const ok = K.count(S, f, "tower") > s.promise.towers, ch = charOf(S, s.promise.who); mood(S, f, { folk: ok ? 10 : -14 }); remember(ch, ok ? 30 : -40, ok ? "You kept your promise." : "You broke your promise.");
        say(S, f, ok ? "You kept your promise! The villagers cheer for their new watchtower." : "You broke your promise to build a watchtower. The people are furious.", ok ? "good" : "bad"); s.promise = null; }
      else if (s.promise && K.count(S, f, "tower") > s.promise.towers) s.promise.until = Math.min(s.promise.until, S.time);
    }
  };
  function visitor(S, f, s, k) {
    const urgent = ["protect", "taxes"].filter(id => EV[id].can(S, f, s, k)); if (urgent.length) { open(S, f, urgent[0]); return; }
    const list = Object.keys(EV).filter(id => EV[id].w > 0 && (!EV[id].can || EV[id].can(S, f, s, k)) && !s.court.some(c => c.ev === id) && S.time - (s.asked["e_" + id] || -999) > 150);
    if (!list.length) return; let r = rnd() * list.reduce((n, id) => n + EV[id].w, 0), id = list[0]; for (const e of list) { r -= EV[e].w; if (r <= 0) { id = e; break; } }
    s.asked["e_" + id] = S.time; open(S, f, id);
  }
  function stage(S, k) {
    const pop = k.pop, bld = S.bld.filter(b => b.f === k.f && b.done && b.type !== "wall").length; let n = k.stage || 0;
    while (n < 4 && pop >= K.STAGES[n + 1].pop && bld >= K.STAGES[n + 1].bld) n++;
    if (n > (k.stage || 0)) { k.stage = n; const c = K.get(S, k.castle); if (c) { c.maxhp = Math.round(c.maxhp * 1.18); c.hp = Math.min(c.maxhp, c.hp + c.maxhp * 0.3); }
      chron(S, k.f, k.name + " grew into " + (n === 4 ? "an " : "a ") + K.STAGES[n].name + ".", "crown");
      if (human(S, k.f)) { k.res.gold += 80 * n; say(S, k.f, "Your kingdom is now " + (n === 4 ? "an " : "a ") + K.STAGES[n].name + "! The castle grows bigger and stronger (+" + 80 * n + " gold).", "goal"); if (k.f === 0) K.sfx && K.sfx("goal"); if (k.st) mood(S, k.f, { nobles: 5, folk: 3 }); } }
  }
  function effects(S, k, hum) {
    const f = k.f, cr = S.crisis, s = hum ? st(S, f) : (k.st || null), crs = (s && s.cr) || {};
    let prod = 1, grow = 1, tax = 1, eat = 1; const resMul = {};
    if (hum) { // the four groups drift toward what they think of you
      const m = s.mood, T = TAX[s.tax], army = S.units.filter(u => u.f === f && u.kind !== "villager" && !u.hero && u.hp > 0).length, crown = hasArt(S, f, "crown") ? 10 : 0, starving = k.res.food < 5;
      const want = { folk: 55 + (k.res.food > k.pop * 4 ? 8 : -6) + T.folk + (starving ? -20 : 0) + (s.happyT > 0 ? 10 : 0) + crown,
        nobles: 45 + (k.stage || 0) * 5 + (army >= k.pop * 0.2 ? 8 : -6) + T.nobles + crown,
        merchants: 45 + (K.count(S, f, "market") ? 12 : 0) + (s.flags.company ? 8 : 0) + Object.keys(S.routes).filter(r => r.split("-").includes(String(f))).length * 4 + T.merchants + crown,
        temple: 45 + (K.count(S, f, "altar") ? 15 : 0) + (s.flags.shrine ? 12 : 0) + crown };
      for (const g in m) m[g] = clamp(m[g] + Math.sign(want[g] - m[g]) * Math.min(Math.abs(want[g] - m[g]), 0.5), 0, 100);
      const loy = loyalty(s); s.loy = loy;
      if (loy >= 70) { prod *= 1.1; grow *= 1.3; } else if (loy < 35) { prod *= 0.8; grow *= 0.6; }
      tax *= T.gold * (m.merchants < 20 ? 0.5 : 1);
      if (s.flags.grain) resMul.food = (resMul.food || 1) * 1.1;
      // very unhappy groups make trouble
      for (const g in m) { if (m[g] < 18) s.low[g] = (s.low[g] || 0) + 2; else s.low[g] = 0; }
      if (s.low.folk >= 30) { s.low.folk = 0; const n = 3 + (k.stage || 0) * 2; spawnRebels(S, f, n); mood(S, f, { folk: 18 }); chron(S, f, "The common folk of " + k.name + " rose up in rebellion.", "fire"); say(S, f, "Rebellion! " + n + " angry villagers have taken up pitchforks. Raise their loyalty or face more!", "bad"); }
      if (s.low.nobles >= 30) { s.low.nobles = 0; const g = Math.floor(k.res.gold * 0.15), r = rivals(S, f)[0]; k.res.gold -= g; if (r) r.res.gold += g; mood(S, f, { nobles: 12 }); const ch = newChar(S, f, "noble"); ch.alive = false; chron(S, f, ch.name + " left " + k.name + (r ? " for " + r.name : "") + " with " + g + " gold.", "dagger"); say(S, f, "An unhappy noble, " + ch.name + ", fled your kingdom with " + g + " gold!", "bad"); }
      if (s.low.merchants >= 30) { s.low.merchants = 0; say(S, f, "The merchants are on strike! Your gold income is cut in half until they are happier.", "bad"); }
      if (s.low.temple >= 30) { s.low.temple = 0; for (const g in k.pcd) k.pcd[g] = (k.pcd[g] || 0) + 30; say(S, f, "The temple refuses to pray for you. Your altar powers are delayed.", "bad"); }
      // victories
      if (k.stage === 4 && loy >= 75) { s.goldenT = (s.goldenT || 0) + 2; if (s.goldenT >= 90) win(S, f, "golden"); } else s.goldenT = 0;
      if ((s.flags.company || (s.biz && s.biz.bank)) && k.res.gold >= 6000) win(S, f, "wealth");
      if ((k.arts || []).length >= 4) win(S, f, "legend");
      const others = S.k.filter(o => o.f !== f && o.alive); if (others.length && others.every(o => !human(S, o.f) && S.pact[pkey(f, o.f)] > S.time) && s.rep >= 80) win(S, f, "peace");
    }
    // crises
    if (cr) { if (cr.id === "winter") { resMul.food = (resMul.food || 1) * 0.45; eat *= crs.eat || 1.2; }
      if (cr.id === "famine") { resMul.food = (resMul.food || 1) * 0.6; eat *= crs.eat || 1; }
      if (cr.id === "flood" && crs.slow) prod *= crs.slow; }
    if (hasArt(S, f, "seed")) resMul.food = (resMul.food || 1) * 1.25;
    k.prodMul = prod; k.growMul = grow; k.taxMul = tax; k.eatMul = eat; k.resMul = resMul;
    k.bonusGold = (s && s.flags.company ? s.flags.company : 0) + Object.keys(S.routes).filter(r => r.split("-").includes(String(f))).length * 0.4 + (hasArt(S, f, "starmap") ? 1 : 0);
    if (hasArt(S, f, "heart")) S.units.forEach(u => { if (u.f === f && u.hero && !u.heart) { u.heart = 1; u.dmg *= 1.3; } });
    if (hasArt(S, f, "horn") && k.hornCd > 0) k.hornCd -= 2;
  }
  function crisisStep(S, dt) {
    const cr = S.crisis;
    if (cr.id === "flood") { cr.hit = (cr.hit || 0) + dt; for (const b of S.bld) if (b.wet && b.f < 3) { const kk = S.k[b.f], s = kk && kk.st; const dry = s && s.cr && s.cr.dry; b.flooded = !dry;
        if (!dry && cr.hit > 25 && !b.wetHit) { b.wetHit = 1; b.hp = Math.max(b.maxhp * 0.2, b.hp - b.maxhp * 0.5); } } }
    if (cr.id === "dragon") { const d = K.get(S, cr.dragon);
      if (!d || d.hp <= 0) { const by = d ? d.killedBy : -1; dragonDown(S, by); cr.t = 0; }
      else { d.retT = (d.retT || 75) - dt; if (d.retT <= 0 || !S.k[d.home] || !S.k[d.home].alive) retarget(S, d); } }
  }
  function dragonDown(S, by) {
    S.truceT = 0; if (by < 0 || by > 2 || !S.k[by]) { chron(S, undefined, "The Ancient Dragon fell.", "dragon"); return; }
    const k = S.k[by]; k.res.gold += 800; chron(S, by, k.name + " slew the Ancient Dragon!", "dragon"); giveArt(S, by, "heart", "from the slain dragon");
    for (const o of S.k) if (o.alive && human(S, o.f)) say(S, o.f, o.f === by ? "You slew the Ancient Dragon! +800 gold and the Dragon Heart!" : k.name + " slew the Ancient Dragon.", o.f === by ? "goal" : "", o.f);
    if (human(S, by) && k.st && k.st.flags.council) win(S, by, "unite");
  }
  function endCrisis(S) { const cr = S.crisis; S.crisis = null; const C = CR[cr.id];
    if (cr.id === "dragon") { const d = K.get(S, cr.dragon); if (d && d.hp > 0) { d.hp = 0; d.killedBy = -1; chron(S, undefined, "The Ancient Dragon flew back to sleep in the mountains.", "dragon"); } S.truceT = 0; }
    if (cr.id === "flood") S.bld.forEach(b => { b.wet = 0; b.flooded = 0; b.wetHit = 0; });
    S.k.forEach(k => { if (k.st) { k.st.cr = null; if (k.st.flags) k.st.flags.tribute = 0; } });
    for (const k of S.k) if (k.alive && human(S, k.f)) say(S, k.f, C.name + " is over.", "good", k.f);
    chron(S, undefined, C.name + " came to an end.", "scroll"); }
  function win(S, f, how) { if (S.over || S.mode === "surv") return;   /* survival only ends when the players' castles fall */ S.over = { win: f === 0, winner: f, how }; chron(S, f, S.k[f].name + " won: " + K.WINS[how].name + "!", "crown"); }
  // test hooks
  K.story.open = (S, f, id) => { init(S); return open(S, f, id); };
  K.story.startCrisis = (S, id) => { init(S); if (S.crisis) endCrisis(S); S.crisesDone.push(id); S.crisis = { id, t: CR[id].len }; CR[id].start(S); for (const k of S.k) if (k.alive) { if (human(S, k.f)) openCrisis(S, k.f, id); else if (CR[id].ai) CR[id].ai(S, k.f); } };
  K.story.EV = EV; K.story.CR = CR;
  K.story.h = { st, mood, remember, chron, newChar, charOf, say, giveArt, freeArt, spawnRebels, makePact, breakPact, rivals, human, pkey, open, clamp, pick, esc, castleC, addVillagers, L };
  K.story.chron = chron; K.story.win = win; K.story.makePact = makePact;
  // called by the simulation
  K.story.lostBuilding = (S, b) => { if (b.f < 3 && human(S, b.f) && S.k[b.f].st) S.k[b.f].st.hurtT = S.time; };
  K.story.castleFell = (S, f, by) => { chron(S, f, S.k[f].name + " fell" + (by >= 0 && by < 3 && by !== f ? " to " + S.k[by].name : by === 3 ? " to the monsters" : "") + ".", "skull"); };
  K.story.lair = (S, by) => { if (by >= 0 && by < 3) chron(S, by, S.k[by].name + " destroyed a monster lair.", "sword"); };
  K.story.progress = function (S, f) { const k = S.k[f], s = st(S, f), others = S.k.filter(o => o.f !== f && o.alive);
    return { conquest: (2 - others.length) + " of 2 rivals defeated", golden: K.STAGES[k.stage || 0].name + " · loyalty " + (s.loy || loyalty(s)) + (s.goldenT ? " · " + Math.floor(s.goldenT) + " of 90 s" : ""),
      wealth: (s.flags.company ? "Company: yes" : s.biz && s.biz.bank ? "Bank: yes" : "Company or bank: not yet") + " · " + Math.floor(k.res.gold).toLocaleString("en-US") + " / 6,000 gold", legend: (k.arts || []).length + " of 4 artifacts",
      peace: others.filter(o => S.pact[pkey(f, o.f)] > S.time).length + " of " + others.length + " treaties · fame " + Math.round(s.rep), unite: S.crisis && S.crisis.id === "dragon" ? (s.flags.council ? "The kings are united — now slay the dragon!" : "The dragon is awake!") : S.crisesDone && S.crisesDone.includes("dragon") ? "The dragon has come and gone" : "The dragon still sleeps…" }; };

  // ---------------- drawing ----------------
  K.story.castleExtra = function (c, S, b, x, y, s, t) {
    const k = S.k[b.f] || {}, n = k.stage || 0, col = k.col || "#888", roof = k.roof || "#555";
    if (n >= 3) { for (const tx of [x - 8, x + s - 6]) { c.fillStyle = "#b3a593"; c.fillRect(tx, y + 6, 14, s - 14); c.fillStyle = roof; c.beginPath(); c.moveTo(tx - 3, y + 8); c.lineTo(tx + 7, y - 12); c.lineTo(tx + 17, y + 8); c.fill(); } }
    if (n >= 1) { c.fillStyle = col; for (const bx of [x + 8, x + s - 20]) { c.fillRect(bx, y + 24, 8, 14); c.beginPath(); c.moveTo(bx, y + 38); c.lineTo(bx + 4, y + 34); c.lineTo(bx + 8, y + 38); c.fillStyle = "#fff4"; c.fill(); c.fillStyle = col; } }
    if (n >= 2) { c.fillStyle = "#a89884"; c.fillRect(x - 6, y + s - 9, s + 12, 9); c.fillStyle = "#c9bba9"; for (let i = 0; i < 9; i++) c.fillRect(x - 6 + i * ((s + 8) / 8), y + s - 13, 5, 5);
      c.fillStyle = "#6b4a2f"; c.fillRect(x + s / 2 - 7, y + s - 9, 14, 9); }
    if (n >= 4) { c.fillStyle = "#f5c45c"; c.beginPath(); c.moveTo(x + s / 2 - 10, y + 2); c.lineTo(x + s / 2 - 10, y - 8); c.lineTo(x + s / 2 - 5, y - 3); c.lineTo(x + s / 2, y - 11); c.lineTo(x + s / 2 + 5, y - 3); c.lineTo(x + s / 2 + 10, y - 8); c.lineTo(x + s / 2 + 10, y + 2); c.fill();
      c.fillStyle = "rgba(255,220,120," + (0.15 + Math.sin(t * 2) * 0.08) + ")"; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.8, 0, 7); c.fill(); }
  };
  K.story.drawWorld = function (S, c, t) {
    const TILE = K.TILE;
    for (const b of S.bld) if (b.flooded) { const s = K.B[b.type].size * TILE; c.fillStyle = "rgba(70,130,220,0.45)"; c.fillRect(b.x * TILE - 4, b.y * TILE + s * 0.45, s + 8, s * 0.6); c.strokeStyle = "#d9ecff"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 3; i++) { const yy = b.y * TILE + s * 0.6 + i * 7, o = Math.sin(t * 3 + i) * 3; c.moveTo(b.x * TILE + o, yy); c.quadraticCurveTo(b.x * TILE + s / 2 + o, yy - 4, b.x * TILE + s + o, yy); } c.stroke(); }
    c.font = "bold 10px system-ui, sans-serif"; c.textAlign = "center";
    for (const u of S.units) if ((u.general || u.named) && u.hp > 0) { const x = u.x * TILE, y = u.y * TILE - 26; const txt = (u.general ? "General " + u.general : u.named); const w = c.measureText(txt).width + 8; c.fillStyle = u.general ? "#f5c45ce0" : "#ffffffc0"; c.fillRect(x - w / 2, y - 9, w, 12); c.fillStyle = "#3b2a10"; c.fillText(txt, x, y); }
  };
  K.story.drawSky = function (S, c, view, t) {
    const cr = S.crisis; if (!cr) return;
    if (cr.id === "winter") { c.fillStyle = "rgba(225,238,255,0.22)"; c.fillRect(0, 0, view.w, view.h); c.fillStyle = "#fff"; for (let i = 0; i < 90; i++) { const x = (i * 97.3 + t * (18 + i % 7 * 4)) % view.w, y = (i * 61.7 + t * (40 + i % 5 * 9)) % view.h; c.globalAlpha = 0.5 + (i % 3) * 0.2; c.beginPath(); c.arc(x, y, 1.2 + i % 3, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (cr.id === "famine") { c.fillStyle = "rgba(160,120,60,0.12)"; c.fillRect(0, 0, view.w, view.h); }
    if (cr.id === "flood") { c.fillStyle = "rgba(60,110,190,0.08)"; c.fillRect(0, 0, view.w, view.h); c.strokeStyle = "rgba(200,220,255,0.35)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 131.7 + t * 60) % view.w, y = (i * 47.3 + t * 420) % view.h; c.moveTo(x, y); c.lineTo(x - 3, y + 12); } c.stroke(); }
    if (cr.id === "dragon") { c.fillStyle = "rgba(120,40,30," + (0.06 + Math.sin(t * 1.5) * 0.03) + ")"; c.fillRect(0, 0, view.w, view.h); }
  };
  K.story.drawMon = function (c, u, x, y, t) {
    if (u.kind === "rebel") { const sw = Math.sin(t * 10 + u.id) * 1.5; c.fillStyle = "#6b4a2f"; c.fillRect(x - 4, y + 2 + sw, 3, 6); c.fillRect(x + 1, y + 2 - sw, 3, 6); c.fillStyle = "#8a6a4a"; c.fillRect(x - 6, y - 9, 12, 12); c.fillStyle = "#f3d2b3"; c.beginPath(); c.arc(x, y - 13, 5, 0, 7); c.fill();
      c.fillStyle = "#c62828"; c.beginPath(); c.arc(x, y - 15, 5, Math.PI, 0); c.fill(); c.fillStyle = "#222"; c.fillRect(x - 2.5, y - 14, 1.5, 1.5); c.fillRect(x + 1, y - 14, 1.5, 1.5); c.strokeStyle = "#6b4a2f"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 8, y + 6); c.lineTo(x + 8, y - 20); c.stroke();
      c.strokeStyle = "#9aa7b4"; c.beginPath(); c.moveTo(x + 5, y - 24); c.lineTo(x + 5, y - 19); c.lineTo(x + 11, y - 19); c.lineTo(x + 11, y - 24); c.moveTo(x + 8, y - 24); c.lineTo(x + 8, y - 19); c.stroke(); return true; }
    if (u.kind === "dragon") { const f = Math.sin(t * 5) * 12, sc = 1.7; c.save(); c.translate(x, y - 20); c.scale(sc, sc);
      c.fillStyle = "#4a3278"; c.beginPath(); c.moveTo(0, -6); c.lineTo(-30, -24 + f); c.lineTo(-22, -4); c.lineTo(-12, 0); c.fill(); c.beginPath(); c.moveTo(0, -6); c.lineTo(30, -24 + f); c.lineTo(22, -4); c.lineTo(12, 0); c.fill();
      c.fillStyle = "#6a4aa0"; c.beginPath(); c.ellipse(0, 0, 13, 9, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-8, 4); c.quadraticCurveTo(-22, 14, -28, 6); c.lineTo(-24, 3); c.quadraticCurveTo(-18, 8, -8, 0); c.fill();
      const fc = u.face < 0 ? -1 : 1; c.beginPath(); c.ellipse(fc * 15, -6, 7, 5.5, 0, 0, 7); c.fill(); c.fillStyle = "#f5c45c"; c.beginPath(); c.moveTo(fc * 12, -11); c.lineTo(fc * 10, -17); c.lineTo(fc * 15, -11); c.fill();
      c.fillStyle = "#ffcf4d"; c.beginPath(); c.arc(fc * 17, -7, 1.8, 0, 7); c.fill(); c.fillStyle = "#b9a3e0"; c.beginPath(); c.ellipse(0, 3, 8, 4, 0, 0, Math.PI); c.fill(); c.restore(); return true; }
    return false;
  };

  // ---------------- screens ----------------
  const ic = {
    crown: '<path d="M3 18l2-11 5 5 2-7 2 7 5-5 2 11z" fill="#f5c45c" stroke="#c9962e" stroke-width="1.2"/>',
    scroll: '<rect x="5" y="4" width="14" height="16" rx="2" fill="#f1e2c8" stroke="#a4703f" stroke-width="1.5"/><path d="M8 9h8M8 12h8M8 15h5" stroke="#a4703f" stroke-width="1.5"/>',
    sword: '<path d="M14 4l6 0 0 6-9 9-3-3z" fill="#c3cbd3"/><path d="M5 15l4 4-2 2-4-4z" fill="#8a5a33"/>',
    heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z" fill="#e0607a"/>',
    coin: '<circle cx="12" cy="12" r="8" fill="#f5c45c" stroke="#c9962e" stroke-width="2"/><path d="M12 8v8" stroke="#a06d10" stroke-width="1.8"/>',
    gem: '<path d="M6 9l3-4h6l3 4-6 11z" fill="#8fd3ff" stroke="#4a8fc0" stroke-width="1.2"/><path d="M6 9h12" stroke="#4a8fc0"/>',
    dagger: '<path d="M12 3l2 10h-4z" fill="#c3cbd3"/><path d="M8 13h8v2H8z" fill="#8a5a33"/><path d="M11 15h2v5h-2z" fill="#6b4a2f"/>',
    dove: '<path d="M4 14c4 0 6-3 8-6 1 3 4 5 8 5-3 2-6 4-11 4-2 0-4-1-5-3z" fill="#fff" stroke="#9aa7b4"/>',
    fire: '<path d="M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-5 1-8z" fill="#ff8a3d"/>',
    skull: '<circle cx="12" cy="10" r="6" fill="#eee"/><rect x="9" y="14" width="6" height="5" fill="#eee"/><circle cx="10" cy="10" r="1.5" fill="#333"/><circle cx="14" cy="10" r="1.5" fill="#333"/>',
    star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#f5c45c" stroke="#c9962e"/>',
    snow: '<path d="M12 3v18M4 7.5l16 9M4 16.5l16-9" stroke="#8fb8ff" stroke-width="2" stroke-linecap="round"/>',
    wave: '<path d="M3 14c3-3 5 3 9 0s6 3 9 0M3 9c3-3 5 3 9 0s6 3 9 0" stroke="#4a8fc0" stroke-width="2" fill="none"/>',
    dragon: '<path d="M4 14c3-6 8-8 12-6l4-3-1 5c1 2 0 5-3 6l-2 4-2-3c-3 1-6 0-8-3z" fill="#6a4aa0"/>',
    mask: '<path d="M3 9c3-2 15-2 18 0 0 4-2 7-5 7-2 0-3-2-4-2s-2 2-4 2c-3 0-5-3-5-7z" fill="#333"/><circle cx="8" cy="11" r="1.6" fill="#fff"/><circle cx="16" cy="11" r="1.6" fill="#fff"/>',
    sun: '<circle cx="12" cy="12" r="5" fill="#f5c45c"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" stroke="#f5c45c" stroke-width="2"/>',
    court: '<path d="M6 21V9l6-5 6 5v12" fill="#c9a27a" stroke="#8a5a33" stroke-width="1.3"/><rect x="9" y="12" width="6" height="9" rx="1" fill="#e0433a"/><path d="M9 12l3-3 3 3" fill="#f5c45c"/>',
  };
  const svg = (k, sz) => '<svg viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" aria-hidden="true">' + (ic[k] || ic.scroll) + '</svg>';
  K.story.icon = svg; K.story.face = (look, seed, col) => face(look, seed, col);
  const RES_COL = { food: "#e8c84a", wood: "#a4703f", stone: "#9aa3ad", gold: "#f5c45c" };
  // a drawn portrait for each kind of visitor
  function face(look, seed, col) {
    if (String(look).startsWith("hero:")) { const HD = K.HERO[look.slice(5)]; return '<img class="face" src="' + (HD ? HD.img : "") + '" alt="">'; }
    const skin = ["#f3d2b3", "#e8b88f", "#c98f68", "#a46c4a", "#f6dcc4"][seed % 5], hair = ["#4a3020", "#2b2b2b", "#c98f3a", "#8a4a2a", "#ddd"][(seed >> 2) % 5];
    const body = { farmer: "#8a6a4a", merchant: "#3a7a5a", noble: "#6a3a8a", priest: "#f1f1f1", soldier: "#7d8794", thief: "#3a3a4a", spy: "#2f3550", wizard: "#3a4a9a", advisor: "#5a2a3a", envoy: col || "#5d8fe0", miner: "#6b5d50", knight: "#9aa7b4", steward: "#a0522d" }[look] || "#777";
    let hat = "";
    if (look === "noble" || look === "advisor") hat = '<path d="M26 22l4-8 5 6 5-8 5 8 5-6 4 8z" fill="#f5c45c" stroke="#c9962e"/>';
    else if (look === "wizard") hat = '<path d="M22 26L40 0l18 26z" fill="#3a4a9a"/><circle cx="36" cy="14" r="1.5" fill="#ffe08a"/><circle cx="44" cy="20" r="1.2" fill="#ffe08a"/>';
    else if (look === "priest") hat = '<path d="M22 34c0-16 8-22 18-22s18 6 18 22v20H22z" fill="#fff" stroke="#ddd"/>';
    else if (look === "soldier" || look === "knight") hat = '<path d="M24 30c0-12 7-18 16-18s16 6 16 18z" fill="#9aa7b4" stroke="#6b7684"/><rect x="38" y="10" width="4" height="8" fill="#e0433a"/>';
    else if (look === "farmer" || look === "miner") hat = '<ellipse cx="40" cy="20" rx="20" ry="5" fill="' + (look === "miner" ? "#c9962e" : "#d8b45a") + '"/><path d="M28 20c0-8 5-11 12-11s12 3 12 11z" fill="' + (look === "miner" ? "#c9962e" : "#d8b45a") + '"/>' + (look === "miner" ? '<circle cx="40" cy="14" r="3" fill="#fff6a6"/>' : "");
    else if (look === "merchant" || look === "envoy") hat = '<path d="M24 22c2-9 9-12 16-12s14 3 16 12z" fill="' + (look === "envoy" ? (col || "#5d8fe0") : "#2f5a44") + '"/><path d="M52 14c6-6 10-4 12-2-5 0-8 3-10 6z" fill="#e0433a"/>';
    else if (look === "spy") hat = '<path d="M22 24c4-10 10-13 18-13s14 3 18 13z" fill="#2b2b3a"/><rect x="20" y="22" width="40" height="4" rx="2" fill="#2b2b3a"/>';
    else if (look === "thief") hat = '<path d="M22 34c0-16 8-22 18-22s18 6 18 22v20H22z" fill="#3a3a4a"/>';
    else if (look === "steward") hat = '<path d="M28 18c2-6 7-8 12-8s10 2 12 8z" fill="' + hair + '"/>';
    const mask = look === "thief" ? '<rect x="28" y="27" width="24" height="6" rx="3" fill="#222"/>' : "";
    return '<svg viewBox="0 0 80 80" class="face" aria-hidden="true"><rect width="80" height="80" rx="14" fill="#f6ecd9"/><path d="M14 80c2-18 12-26 26-26s24 8 26 26z" fill="' + body + '"/>'
      + '<path d="M26 32c0-12 6-18 14-18s14 6 14 18" fill="' + hair + '"/><circle cx="40" cy="34" r="13" fill="' + skin + '"/><circle cx="35" cy="33" r="1.8" fill="#2b2b2b"/><circle cx="45" cy="33" r="1.8" fill="#2b2b2b"/>'
      + '<path d="M35 40c3 2 7 2 10 0" stroke="#8a4a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>' + mask + hat + '</svg>'; }
  const opinionWord = o => o >= 60 ? "Devoted" : o >= 25 ? "Friendly" : o > -25 ? "Neutral" : o > -60 ? "Bitter" : "Hateful";
  let tab = "visitors";
  function court(which) {
    const ui = K.ui, S = ui.state(); if (!S || !S.k[0]) return; init(S); const k = S.k[0], s = S.guest ? (k.st || { mood: {}, court: [], flags: {} }) : st(S, 0); if (which) tab = which;
    const n = (s.court || []).length;
    const ext = K.story.tabs || [], ex = ext.find(e => e.id === tab);
    const tabs = '<div class="ctabs">' + [["visitors", "Visitors" + (n ? " (" + n + ")" : "")], ["people", "Your people"]].concat(ext.map(e => [e.id, e.label(S, s)])).concat([["chron", "Chronicle"], ["wins", "Ways to win"]]).map(([id, t]) => '<button data-tab="' + id + '" class="' + (tab === id ? "on" : "") + '">' + t + '</button>').join("") + '</div>';
    let body = "";
    if (ex) body = ex.body(S, k, s);
    else if (tab === "visitors") {
      const c = (s.court || [])[0];
      if (!c) body = '<div class="cempty">' + svg("court", 48) + '<p>The throne room is quiet. Visitors come every minute or so — you will hear a bell.</p></div>';
      else { const rk = c.from >= 0 && S.k[c.from] ? S.k[c.from] : null;
        body = '<div class="case' + (c.crisis ? " crisis" : "") + '">' + face(c.look, c.who * 7 + (c.name || "").length, rk && rk.col) + '<div><h3>' + esc(c.name) + '</h3><p class="sub">' + esc(c.role) + (rk ? " · from " + esc(rk.name) : "") + ' · leaves in ' + Math.ceil(c.t) + ' s</p><p class="ctext">' + esc(c.text) + '</p></div></div>'
          + '<div class="copts">' + c.opts.map((o, i) => { const can = !o.cost || K.afford(k, o.cost);
            return '<button data-opt="' + i + '" ' + (can ? "" : "disabled") + '><b>' + esc(o.label) + '</b>' + (o.cost ? '<span class="cc">' + Object.entries(o.cost).map(([r, v]) => '<i style="background:' + RES_COL[r] + '"></i>' + v + " " + r).join(" · ") + '</span>' : "")
              + ((o.likes || []).length ? '<span class="lk">Pleases: ' + o.likes.map(g => GROUPS[g]).join(", ") + '</span>' : "") + ((o.dislikes || []).length ? '<span class="dl">Angers: ' + o.dislikes.map(g => GROUPS[g]).join(", ") + '</span>' : "") + (o.note ? '<span class="nt">' + esc(o.note) + '</span>' : "") + '</button>'; }).join("") + '</div>'
          + (n > 1 ? '<p class="sub">Also waiting: ' + s.court.slice(1).map(z => esc(z.name)).join(", ") + '</p>' : ""); }
    } else if (tab === "people") {
      const st0 = k.stage || 0, nx = K.STAGES[st0 + 1], bld = S.bld.filter(b => b.f === 0 && b.done && b.type !== "wall").length, loy = s.loy || (s.mood.folk ? loyalty(s) : 0);
      body = '<p class="stage">' + svg("crown", 22) + ' <b>' + (st0 === 4 ? "An " : "A ") + K.STAGES[st0].name + '</b>' + (nx ? ' · next: <b>' + nx.name + '</b> at ' + k.pop + '/' + nx.pop + ' people and ' + bld + '/' + nx.bld + ' buildings' : " · the greatest a kingdom can be") + '</p>'
        + '<div class="moods"><div class="mrow big"><span>Loyalty</span><div class="mb"><i style="width:' + loy + '%;background:' + (loy >= 70 ? "#7fd36b" : loy < 35 ? "#e0433a" : "#f5c45c") + '"></i></div><b>' + loy + '</b></div>'
        + Object.entries(GROUPS).map(([g, nm]) => { const v = Math.round(s.mood[g] || 0); return '<div class="mrow"><span>' + nm + '</span><div class="mb"><i style="width:' + v + '%;background:' + (v >= 60 ? "#7fd36b" : v < 30 ? "#e0433a" : "#f5c45c") + '"></i></div><b>' + v + '</b></div>'; }).join("") + '</div>'
        + '<p class="sub">' + (loy >= 70 ? "Your people love you: more people arrive and they work harder." : loy < 35 ? "Unrest! Work is slower and fewer people come. Below 18, a group makes real trouble." : "Loyalty above 70 makes your kingdom grow faster. Below 35 brings unrest.") + '</p>'
        + '<h4>Taxes</h4><div class="row taxes">' + K.TAXES.map((T, i) => '<button data-tax="' + i + '" class="' + (s.tax === i ? "on" : "") + '"><b>' + T.name + '</b>' + (T.desc ? '<span>' + T.desc + '</span>' : "") + '</button>').join("") + '</div>'
        + '<h4>Fame with other kings: ' + Math.round(s.rep || 0) + '</h4>'
        + '<h4>Treaties and trade</h4><p>' + (S.k.filter(o => o.f && o.alive).map(o => { const p = S.pact && S.pact[pkey(0, o.f)], tr = S.routes && S.routes[pkey(0, o.f)]; return '<i class="dot" style="background:' + o.col + '"></i>' + esc(o.short) + ': ' + (S.truceT > S.time ? "united truce" : p > S.time ? "peace for " + Math.ceil((p - S.time) / 60) + " min" : "no treaty") + (tr ? " · trade route" : ""); }).join("<br>") || "No other kingdoms left.") + '</p>'
        + '<h4>Legendary artifacts</h4><p>' + ((k.arts || []).map(a => svg("gem", 16) + ' <b>' + K.ARTS[a].name + '</b> — ' + K.ARTS[a].desc).join("<br>") || "None yet. Wizards, tunnels, treasure caves and dragons may bring them.") + '</p>'
        + '<h4>People who remember you</h4><div class="chars">' + ((S.chars || []).filter(c => c.f === 0 && (c.notes.length || c.role === "advisor")).slice(-10).reverse().map(c => '<div class="char">' + face(c.role, c.id * 7 + c.name.length) + '<div><b>' + esc(c.name) + '</b><span>' + esc(ROLE[c.role] || c.role) + (c.alive ? "" : " · gone") + ' · <em class="op' + (c.opinion >= 25 ? " good" : c.opinion <= -25 ? " bad" : "") + '">' + opinionWord(c.opinion) + '</em></span>' + (c.notes.length ? '<small>' + esc(c.notes[c.notes.length - 1]) + '</small>' : "") + '</div></div>').join("") || "<p>Nobody yet.</p>") + '</div>';
    } else if (tab === "chron") {
      const list = (S.chron || []).filter(e => e.f === undefined || e.f === null || e.f === 0 || /fell|slew|won|treaty|trade route|Betrayal|sold/.test(e.text)).slice().reverse();
      body = '<div class="chron">' + list.map(e => '<div class="ce">' + svg(e.icon, 18) + '<span class="tm">' + (e.t < 60 ? "Start" : "Minute " + Math.floor(e.t / 60)) + '</span><span>' + esc(e.text) + '</span></div>').join("") + '</div>';
    } else {
      const p = K.story.progress(S, 0);
      body = '<p class="sub">There is more than one way to rule the land. The first ruler to reach any of these wins.</p><div class="wins">' + Object.entries(K.WINS).map(([id, W2]) => '<div class="win"><b>' + W2.name + '</b><span>' + esc(W2.text) + '</span><em>' + esc(p[id] || "") + '</em></div>').join("") + '</div>';
    }
    ui.modal('<h2>' + svg("court", 26) + ' The Royal Court</h2>' + tabs + '<div class="cbody">' + body + '</div>', [["Close", ui.close]]);
    const m = document.getElementById("modal"); m.querySelector(".mbox").classList.add("courtbox");
    m.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { K.sfx && K.sfx("click"); court(b.dataset.tab); });
    if (ex && ex.bind) ex.bind(m, S, s, () => court());
    m.querySelectorAll("[data-tax]").forEach(b => b.onclick = () => { K.sfx && K.sfx("click"); ui.run({ a: "tax", v: +b.dataset.tax }); if (S.guest) setTimeout(() => court(), 450); else court(); });
    m.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => { const c = s.court[0]; if (!c) return; K.sfx && K.sfx("click"); const r = ui.run({ a: "court", id: c.id, i: +b.dataset.opt }); if (r) ui.toast(r, "bad");
      if (S.guest) { m.querySelectorAll("[data-opt]").forEach(x => x.disabled = true); setTimeout(() => court(), 600); } else court(); });
  }
  K.story.court = court;
  K.story.hud = function (S) {
    const k = S && S.k[0]; if (!k) return; const s = k.st; const n = s && s.court ? s.court.length : 0, crisis = s && s.court && s.court.some(c => c.crisis);
    const b = document.getElementById("courtBtn"); if (b) { b.querySelector("i").textContent = n || ""; b.classList.toggle("ring", n > 0); b.classList.toggle("crisis", !!crisis); }
    const l = document.getElementById("loyal"); if (l && s) { const v = s.loy || 0; l.innerHTML = svg("heart", 18) + '<span>' + v + '</span>' + (S.crisis ? '<em>' + esc(CR[S.crisis.id].name) + '</em>' : ""); l.className = v >= 70 ? "good" : v < 35 ? "bad" : ""; l.title = "Loyalty of your people: " + v + " (tap for the Court)"; }
  };
  addEventListener("DOMContentLoaded", () => {
    const b = document.getElementById("courtBtn"); if (b) b.onclick = () => { K.sfx && K.sfx("click"); court("visitors"); };
    const l = document.getElementById("loyal"); if (l) l.onclick = () => { K.sfx && K.sfx("click"); court("people"); };
    addEventListener("keydown", e => { if ((e.key === "c" || e.key === "C") && !e.ctrlKey && !e.metaKey && e.target.tagName !== "INPUT" && document.getElementById("game").classList.contains("on")) { if (document.getElementById("modal").classList.contains("on")) K.ui.close(); else court("visitors"); } });
  });
})();
