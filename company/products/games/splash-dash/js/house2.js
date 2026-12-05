// The house is the hub of My Season: every main-menu activity has a place at home.
// Mom lives here too (walks around, breakfast, chores and pocket money, packs your swim bag, goodnight),
// friends come over for pool parties, and the car takes you (with Mom) on a short drive to wherever you go.
const HUB = { mom: null, friends: [], socks: [], deco: [] };
const momLook = () => ({ suit: { c1: 0x3fae9a, c2: 0x2a8a7a, pat: "solid" }, cap: { c1: 0x5a3a22, c2: 0x5a3a22, pat: "solid" }, gog: { c1: 0xbfe8ff, c2: 0x2a6ad8 }, skin: (save.look && save.look.skin) || 0xf4c6a0, head: "rogue" });
// grown-ups reuse the swimmer rig: hair-coloured cap for hair, no goggles, a skirt and a bigger build
function dressGrownUp(m, skirtCol) {
  if (m.gog) m.gog.visible = false; m.g.scale.setScalar(1.18);
  if (m.capG && m.hc) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), m.capMat); pt.position.set(m.hc.x, m.hc.y + m.hr * 0.3, m.hc.z - m.hr * 1.05); pt.scale.set(1, 1.4, 1); m.capG.add(pt); }
  const hips = m.bones && (m.bones.hips || m.bones.spine);
  if (hips && skirtCol != null) { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.55, 16, 1, true), toon(skirtCol, { side: THREE.DoubleSide })); sk.position.set(0, -0.12, 0); hips.add(sk); }
  return m;
}
const homeWho = () => (typeof meName === "function" ? meName() : "sweetie");
const MOM_LINES = () => {
  const S = sea(), next = MEET_DAYS.find(d => d >= S.day), dn = next ? next - S.day : null;
  return [
    dn === 0 ? "It's MEET DAY! Did you pack your swim bag? 🎒" : dn === 1 ? "Big meet tomorrow — early night tonight! 🌙" : dn ? `${dn} days until the ${meetNameFor(S.season, next)}!` : "Season's nearly done — so proud of you 💛",
    "Who left a wet towel on the floor? 😄", "Drink some water, champ 💧", "Hug break! 🤗", `I told Grandma about your ${pick(["dive", "turns", "breaststroke kick", "butterfly"])}!`,
    S.fatigue > 60 ? "You look tired — maybe a rest day? 😴" : "Practice makes progress! 💪", "Shoes off in the house, please 👟", "Did you feed the pet? 🐾",
    "I washed your lucky swimsuit ✨", "Dad says the backyard pool is SO cold today 🥶"];
};
// ---------- house additions ----------
const _buildHouse = buildHouse;
buildHouse = function () {
  _buildHouse();
  const S = sea(), sp = THEME === "space", today = S.season * 100 + S.day, meetDay = MEET_DAYS.includes(S.day);
  const box = (w, h, d, col, x, y, z, solid, opts) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(col, opts)); m.position.set(x, y, z); houseG.add(m); if (solid) HOUSE.solid.push([x - w / 2 - 0.35, x + w / 2 + 0.35, z - d / 2 - 0.35, z + d / 2 + 0.35]); return m; };
  const sign = (txt, x, y, z, ry, w = 1.6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(txt), transparent: true })); s.position.set(x, y, z); s.scale.set(w * 0.5, w * 0.5, 1); houseG.add(s); return s; };
  // TV + game console (living room)
  box(2.6, 0.6, 0.7, sp ? 0x5a5a8a : 0x8a5a2a, 5.6, 0.3, -5.3, true); box(2.4, 1.3, 0.1, 0x111111, 5.6, 1.35, -5.55);
  HOUSE.tv2 = box(2.2, 1.1, 0.05, 0x3a8aff, 5.6, 1.35, -5.49, false, { emissive: 0x1a4aa8 }); box(0.5, 0.12, 0.35, 0xffffff, 5.0, 0.66, -5.2); box(0.35, 0.08, 0.2, 0x222222, 6.1, 0.65, -5.1);
  box(2.2, 0.5, 0.9, sp ? 0xff4fd8 : 0x5ab0e0, 5.6, 0.25, -3.4, true);   // sofa
  // stereo / music corner
  box(0.8, 1.0, 0.6, 0x333333, 7.4, 0.5, -1.6, true); for (const y of [0.3, 0.75]) { const sp2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), toon(0x888888)); sp2.rotation.x = Math.PI / 2; sp2.position.set(7.4, y, -1.92); sp2.rotation.z = Math.PI / 2; houseG.add(sp2); }
  HUB.notes = sign("🎵", 7.4, 1.6, -1.6, 0, 1.2);
  // fridge door chore chart + goals
  sign("📝", 6.7, 1.7, 3.35, 0, 0.9);
  // swim bag by the front door
  const bag = box(0.9, 0.5, 0.5, sp ? 0x22e4ff : 0xff7a2a, -2.0, 0.25, -5.4, false); HUB.bagMesh = bag;
  // diving board in the backyard (sticks out over the pool)
  box(0.9, 0.12, 2.6, 0xf4f4f4, 12.6, 0.55, -3.9, false); box(0.6, 0.55, 0.6, 0x8a8a8a, 12.6, 0.27, -5.0, true);
  // backyard gate for friends, party table
  box(1.4, 0.7, 0.9, 0xffffff, 9.4, 0.35, 4.6, true); sign("🎉", 9.4, 1.2, 4.6, 0, 0.9);
  // birthday decorations on day 1
  if (S.day === 1 && S.season > 1) { for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), toon([0xff6a8a, 0xffd23a, 0x5ab0e0, 0x8ae06a][i % 4])); b.position.set(-6 + i * 1.6, 2.6 + Math.sin(i) * 0.2, 5.6); houseG.add(b); HUB.deco.push(b); } sign("🎂", 1.2, 1.2, 0.6, 0, 1.2); }
  // new things to use (the old ones stay: bed, calendar, shelf, wardrobe, kitchen, pet bowl, car, backyard pool)
  const I = id => HOUSE.items.find(i => i.id === id);
  I("tv").label = "💻 Computer — stickers, achievements, settings"; I("tv").use = () => computerMenu();
  I("door").label = meetDay ? "🚗 Car with Mom — GO TO THE MEET!" : "🚗 Car with Mom — where to?"; I("door").use = () => carMenu();
  I("yard").label = "🏊 Backyard pool — pool party with friends"; I("yard").use = () => partyMenu();
  const bedUse = I("bed").use; I("bed").use = () => meetDay ? toast("It's meet day! Grab your swim bag and go to the car 🚗") : bedtime(bedUse);
  const kitUse = I("kitchen").use; I("kitchen").use = () => S.bfDay !== today ? breakfast() : kitUse();
  if (S.bfDay !== today) I("kitchen").label = "🥣 Kitchen — breakfast with Mom!";
  HOUSE.items.push(
    { id: "console", label: "🎮 TV & game console — Quick Race, Wild Race, Relay", at: [5.6, -4.4], use: () => consoleMenu() },
    { id: "stereo", label: "🎵 Music corner — Synchro Show", at: [6.6, -1.6], use: () => { houseReturn = true; go("synSel"); } },
    { id: "fridge", label: "📝 Fridge — chores, goals & practice log", at: [6.4, 2.6], use: () => fridgeMenu() },
    { id: "bag", label: "🎒 Swim bag — pack for the meet", at: [-2.0, -4.6], use: () => packBag(false) },
    { id: "dive", label: "🤿 Diving board — Diving", at: [11.6, -4.4], use: () => { houseReturn = true; go("diveSel"); } },
    { id: "gate", label: "🎉 Party table — invite friends over", at: [9.4, 3.6], use: () => partyMenu() });
};
// ---------- menus at home ----------
function choiceBox(title, text, opts) {
  msgBox(title, `${text}<div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px;margin-top:10px">${opts.map((o, i) => `<button class="big" data-hc="${i}" ${o.off ? "disabled style='opacity:.5'" : ""}>${o.t}</button>`).join("")}</div>`);
  document.querySelectorAll("[data-hc]").forEach(b => b.onclick = () => { $("seaMsg").classList.remove("on"); opts[+b.dataset.hc].go(); });
}
const goFrom = id => { houseReturn = true; go(id); };
function consoleMenu() { choiceBox("🎮 Game console", "Pick a game on the big TV:", [{ t: "🏁 Quick Race", go: () => goFrom("quick") }, { t: "🎉 Wild Race", go: () => { houseReturn = true; leaveHouse(); preFrom = "menu"; openPre({ kind: "pool", wild: true, title: "🎉 Wild Race", laps: L("free", 2), rivals: meetRivals(1), meet: 1, id: "wild" }); } }, { t: "🤝 Relay", go: () => goFrom("relaySel") }]); }
function computerMenu() { choiceBox("💻 Computer", "What do you want to look at?", [{ t: "📒 Sticker book", go: () => goFrom("stickers") }, { t: "🏅 Achievements", go: () => goFrom("ach") }, { t: "🏆 Records & club meets", go: () => goFrom("career") }, { t: "⚙️ Settings", go: () => settingsBox() }]); }
function settingsBox() { msgBox("⚙️ Settings", `<div id="hsDiff" class="row" style="justify-content:center"></div><div id="hsCtrl" class="row" style="justify-content:center;margin-top:8px"></div><p style="font-size:14px">🚀 / 🔊 / 🎵 buttons are on the main menu.</p>`); diffButtons($("hsDiff")); ctrlButtons($("hsCtrl")); }
function carMenu() {
  const S = sea(), meetDay = MEET_DAYS.includes(S.day);
  const opts = [];
  if (meetDay) opts.push({ t: "🏊 THE MEET!", go: () => packBag(true) });
  else opts.push({ t: "🏋️ Practice with Coach", go: () => { HUB.afterDrive = null; choosePractice(); } });
  opts.push({ t: "🌊 Ocean trip", go: () => drive("beach", () => goFrom("oceanSel")) }, { t: "🛝 Water park", go: () => drive("park", () => { S.funPending = true; goFrom("pool"); }) },
    { t: "🐬 Animal Cup (aquarium)", go: () => drive("aquarium", () => goFrom("cup")) }, { t: "🏅 Club meets", go: () => drive("pool", () => goFrom("career")) }, { t: "🎯 Training drills", go: () => drive("pool", () => goFrom("train")) });
  choiceBox("🚗 Mom: Where are we going?", meetDay ? "It's meet day! 🎒 Swim bag first, then we go." : "Buckle up! 🚗", opts);
}
// practice drives too
const _choosePractice = choosePractice;
choosePractice = function () { _choosePractice(); document.querySelectorAll("#seaMsgB button").forEach(b => { const f = b.onclick; if (!f) return; b.onclick = () => { $("seaMsg").classList.remove("on"); drive("pool", () => f.call(b)); }; }); };
function partyMenu() {
  const S = sea(), ids = Object.keys(RIVALS).filter(id => !ANIMALS || !ANIMALS[id]).slice(0, 8);
  msgBox("🎉 Pool party at home!", `Who do you want to invite?<div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px;margin:8px 0">${ids.map((id, i) => `<label style="font-weight:700"><input type="checkbox" data-fr="${id}" ${i < 3 ? "checked" : ""}> ${RIVALS[id].name.split(" ")[0]}</label>`).join("")}</div><button class="big" id="frGo">📞 Invite!</button>`);
  $("frGo").onclick = () => { const chosen = [...document.querySelectorAll("[data-fr]")].filter(c => c.checked).map(c => c.dataset.fr).slice(0, 3); $("seaMsg").classList.remove("on"); friendsArrive(chosen); };
}
function friendsArrive(ids) {
  for (const f of HUB.friends) { scene.remove(f.m.g); const i = models.indexOf(f.m); if (i >= 0) models.splice(i, 1); } HUB.friends = [];
  try { SFX.beep(true); } catch (e) {} toast("🔔 Ding-dong! " + ids.map(id => RIVALS[id].name.split(" ")[0]).join(", ") + " came over!");
  ids.forEach((id, i) => { const m = addModel(rivalLook(id, RIVALS[id].cap)); m.g.position.set(9.4 + i * 0.8, 0, 5.2); HUB.friends.push({ id, m, tx: 10.4 + i * 1.6, tz: 1.5 - i * 1.4, say: 1 + i }); });
  if (HUB.mom) say("Snacks are on the table! 🍉", HUB.mom);
  const names = ["You"].concat(ids.map(id => RIVALS[id].name.split(" ")[0]));
  const ask = () => choiceBox("🎉 Everyone's here!", "What shall we play?", [{ t: "🛝 Pool games (slide, ring dive, joust…)", go: () => { sea().funPending = true; goFrom("pool"); } }, { t: `🎮 Party mode (${Math.min(4, names.length)} players)`, go: () => { houseReturn = true; go("party"); setTimeout(() => { const inp = document.querySelectorAll("#fun input[type=text]"); names.slice(0, 4).forEach((n, i) => { if (inp[i]) inp[i].value = n; }); }, 50); } }, { t: "🏊 Just hang out", go: () => {} }]);
  if (simMode) ask(); else setTimeout(ask, 2600);
}
function breakfast() {
  const S = sea(); S.bfDay = S.season * 100 + S.day; S.energy = Math.min(100, S.energy + 8); S.fatigue = Math.max(0, S.fatigue - 3); persist();
  const dish = pick(["porridge with banana 🍌", "eggs on toast 🍳", "yogurt and berries 🫐", "pancakes (just this once!) 🥞"]);
  msgBox("🥣 Breakfast with Mom", `Mom made <b>${dish}</b>. “Champions need fuel!” <br>⚡ Energy +8 · 😪 Tiredness −3`); if (HUB.mom) say("Eat up, " + homeWho() + "! 💛", HUB.mom);
  const k = HOUSE.items.find(i => i.id === "kitchen"); if (k) k.label = "🍎 Kitchen — snacks (cheap!)";
}
function bedtime(sleep) {
  const S = sea(), tomorrow = S.day + 1, bigMeet = MEET_DAYS.includes(tomorrow);
  if (HUB.mom) say("Goodnight, " + homeWho() + "! Sleep tight 🌙", HUB.mom);
  if (!bigMeet) return sleep();
  const opts = [{ t: "📖 Read a book & sleep early", go: () => { S.fatigue = Math.max(0, S.fatigue - 10); toast("😴 You slept really well — fresh for the meet!"); endDay("rest"); } },
    { t: "📺 Watch swim videos late", go: () => { endDay("rest"); S.fatigue = Math.min(100, S.fatigue + 10); persist(); toast("🥱 Up too late… a bit tired for the meet"); } }];
  if (tomorrow === 14) opts.push({ t: "🎒 Sleepover at a friend's", go: () => { endDay("fun"); S.fatigue = Math.min(100, S.fatigue + 14); persist(); toast("🍿 Best sleepover ever! (but SO tired…)"); } });
  choiceBox("🌙 The night before the meet", `Feeling a bit nervous? Mom says: “Slow breaths. You've practised — you're ready.” 💛`, opts);
}
function fridgeMenu() {
  const S = sea(), today = S.season * 100 + S.day, done = S.choreDay === today;
  const log = Object.entries(S.log || {}).map(([d, k]) => `Day ${d}: ${{ practice: "🏋️ practice", rest: "😴 rest", fun: "🎉 fun", meet: "🏊 meet" }[k] || k}`).join(" · ") || "Nothing yet — today is a good day to start!";
  const goals = [[`Win a meet trophy`, (S.trophies || []).length > 0], [`Practise 3 times this season`, Object.values(S.log || {}).filter(k => k === "practice").length >= 3], [`Swim at every meet (no no-shows)`, !(S.noShowCount > 0)], [`Help with chores`, (S.chores || 0) > 0]];
  msgBox("📝 On the fridge", `<b>Practice log</b><br><small>${log}</small><br><br><b>My goals</b><br>${goals.map(([g, ok]) => (ok ? "✅ " : "⬜ ") + g).join("<br>")}<br><br>${done ? "🧹 Chores done today — thanks!" : `<button class="big" id="choreGo">🧹 Do a chore for pocket money</button>`}`);
  if (!done) $("choreGo").onclick = () => { $("seaMsg").classList.remove("on"); startChore(); };
}
function startChore() {
  const spots = [[-5.5, -3], [-3.4, 3.6], [2.6, -1.5], [4.8, 2.2], [-6.2, 1.2], [0.4, 4.4]].sort(() => Math.random() - 0.5).slice(0, 4);
  for (const s of HUB.socks) houseG.remove(s.spr); HUB.socks = spots.map(([x, z]) => { const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("🧦"), transparent: true })); spr.scale.set(0.6, 0.6, 1); spr.position.set(x, 0.35, z); houseG.add(spr); return { spr, x, z }; });
  toast("🧹 Mom: Pick up the 4 stray socks! 🧦"); if (HUB.mom) say("Socks everywhere! 🧦😅", HUB.mom);
}
function choreTick() {
  if (!HUB.socks.length || !houseMe) return; const p = houseMe.g.position;
  for (const s of HUB.socks) { s.spr.position.y = 0.35 + Math.sin(tWorld * 4 + s.x) * 0.08; if (!s.got && Math.hypot(p.x - s.x, p.z - s.z) < 0.9) { s.got = true; houseG.remove(s.spr); try { SFX.good(); } catch (e) {} } }
  if (HUB.socks.every(s => s.got)) { HUB.socks = []; const S = sea(); S.choreDay = S.season * 100 + S.day; S.chores = (S.chores || 0) + 1; save.coins += 12; persist(); refreshCoins();
    msgBox("🪙 Pocket money!", `Mom: “Thanks, ${homeWho()}! Here's your pocket money.” <b>+12 coins</b>`); if (HUB.mom) say("My hero! 🦸", HUB.mom); }
}
// ---------- swim bag ----------
const BAG = [["goggles", "🥽 Goggles"], ["cap", "🧢 Swim cap"], ["towel", "🏖️ Towel"], ["snack", "🍌 Snack"], ["water", "💧 Water bottle"]];
function packBag(thenGo) {
  const S = sea(); S.bag = S.bag || {};
  msgBox("🎒 Pack your swim bag", `Mom: “Did you pack your goggles?” 😄<div style="text-align:left;display:inline-block;margin:8px 0">${BAG.map(([k, t]) => `<label style="display:block;font-weight:700;font-size:18px"><input type="checkbox" data-bag="${k}" ${S.bag[k] ? "checked" : ""}> ${t}</label>`).join("")}</div><br><button class="big" id="bagGo">${thenGo ? "🚗 Let's go!" : "✅ Done"}</button>`);
  $("bagGo").onclick = () => { document.querySelectorAll("[data-bag]").forEach(c => S.bag[c.dataset.bag] = c.checked); persist(); $("seaMsg").classList.remove("on");
    const miss = BAG.filter(([k]) => !S.bag[k]).map(([, t]) => t); if (miss.length && HUB.mom) say("Hmm, no " + miss[0].split(" ").slice(1).join(" ").toLowerCase() + "? 🤔", HUB.mom);
    if (thenGo) drive("meet", () => { startMeet(); bagAtMeet(); }); };
}
function bagAtMeet() {
  const S = sea(), b = S.bag || {}; MEET.bag = { ...b };
  setTimeout(() => {
    if (!b.towel) { S.energy = Math.max(0, S.energy - 5); toast("🥶 No towel! Mom wraps you in her jacket… brrr (−5 energy)"); }
    else if (!b.water) { S.fatigue = Math.min(100, S.fatigue + 5); toast("💧 No water bottle — you get thirsty (a bit more tired)"); }
    else if (!b.snack) toast("🍌 No snack packed — the snack bar is over there!");
    else toast("👩 Mom found a seat in the stands — look for the sign with your name! 💛");
  }, simMode ? 0 : 3500);
  S.bag = {}; persist();   // unpack for next time
}
const _smr = startMeetRace;
startMeetRace = function (ev) {
  _smr(ev); const b = MEET && MEET.bag; if (!b || !race) return;
  if (!b.goggles) { const m = race.me.model; if (m.lensMat) { m.lensMat.color.setHex(0xff66cc); m.rimMat.color.setHex(0xffe14a); } race.def.ageK = (race.def.ageK || 1) * 0.97;
    if (!MEET.toldGog) { MEET.toldGog = 1; toast("😂 Forgot your goggles! You borrowed Grandma's fluffy pink spares (a tiny bit slower)"); } }
  if (!b.cap) { race.def.ageK = (race.def.ageK || 1) * 0.99; if (!MEET.toldCap) { MEET.toldCap = 1; setTimeout(() => toast("💇 No cap — hair in your face! (a tiny bit slower)"), simMode ? 0 : 2000); } }
};
// Mom in the stands cheers your result
const _sar = seasonAfterRace;
seasonAfterRace = function (def, place, order) { const r = _sar(def, place, order); const me = race && race.me; if (me && def && def.seasonMeet) toast(me.dq ? "👩 Mom: “Hey, it happens to everyone. Next one!” 💛" : place === 1 ? "👩 Mom is jumping in the stands! “THAT'S MY KID!” 🎉" : "👩 Mom: “So proud of you! Great swim!” 💛"); return r; };
// Mom gossips with the other parents
const _gl = gossipLine;
gossipLine = function (spot) { if (Math.random() < 0.18) { const M2 = MEET, ev = M2 && M2.program.find(e => e.mine); return pick([`(your mom) I packed TWO towels this time 😅`, `(your mom) ${homeWho()} has been practising that ${ev ? evName(ev.st, ev.n) : "race"} all week!`, `(your mom) Does anyone know when the ${myClub().name} relay is?`, `(another parent) Your kid's turns are getting so good!`]); } return _gl(spot); };
// ---------- Mom at home ----------
const MOM_SPOTS = [[5.6, 4.0], [1.2, -0.6], [-3, 2.4], [4.2, -2.2], [-4.5, -2.5], [8.8, 1.6]];
function momTick(dt) {
  const m = HUB.mom; if (!m) return; const g = m.g, p = g.position;
  if (!HUB.momT || HUB.momWait > 0) { HUB.momWait = (HUB.momWait || 0) - dt; if (HUB.momWait <= 0 || !HUB.momT) { HUB.momT = pick(MOM_SPOTS); HUB.momWait = 0; } poseSwimmer(m, "free", "stand", tWorld, dt); }
  const [tx, tz] = HUB.momT, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (d > 0.2 && HUB.momWait <= 0) { const sp = 1.8, nx = p.x + dx / d * sp * dt, nz = p.z + dz / d * sp * dt; if (houseFree(nx, nz)) { p.x = nx; p.z = nz; } else { HUB.momT = pick(MOM_SPOTS); }
    g.rotation.y += angDiff(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8); m.moveSpeed = sp; poseSwimmer(m, "free", "walk", tWorld, dt); }
  else if (HUB.momWait <= 0) { HUB.momWait = rnd(3, 7); }
  if ((HUB.momSay -= dt) <= 0) { HUB.momSay = rnd(9, 16); if (houseMe && Math.hypot(houseMe.g.position.x - p.x, houseMe.g.position.z - p.z) < 6) say(pick(MOM_LINES()), m); }
  for (const f of HUB.friends) { const q = f.m.g.position, fx = f.tx - q.x, fz = f.tz - q.z, fd = Math.hypot(fx, fz); if (fd > 0.2) { q.x += fx / fd * 2 * dt; q.z += fz / fd * 2 * dt; f.m.g.rotation.y = Math.atan2(fx, fz); f.m.moveSpeed = 2; poseSwimmer(f.m, "free", "walk", tWorld, dt); } else poseSwimmer(f.m, "free", Math.sin(tWorld + f.say) > 0.6 ? "wave" : "stand", tWorld, dt);
    if ((f.say -= dt) <= 0) { f.say = rnd(6, 12); say(pick(["Cannonball! 💦", "Race you to the slide!", "Your house is SO cool", "Best party ever 🎉", "Can we play party mode?", "Your mom's snacks rock 🍉"]), f.m); } }
  for (const b of HUB.deco) b.position.y += Math.sin(tWorld * 2 + b.position.x) * 0.002;
  choreTick();
}
const _enterHouse = enterHouse;
enterHouse = function () {
  _enterHouse(); if (state !== "house") return; const S = sea();
  HUB.friends = []; HUB.socks = []; HUB.deco = HUB.deco.filter(b => b.parent);
  HUB.mom = dressGrownUp(addModel(momLook()), 0x2a6a8a); HUB.mom.g.position.set(5.2, 0, 3.6); HUB.momT = null; HUB.momSay = 2; HUB.momWait = 0;
  if (S.bfDay !== S.season * 100 + S.day) setTimeout(() => { if (HUB.mom && state === "house") say("Breakfast is ready! 🥣", HUB.mom); }, simMode ? 0 : 1800);
  if (S.day === 1 && S.season > 1 && S.bdayParty !== S.season) { S.bdayParty = S.season; save.coins += 50; persist(); refreshCoins(); setTimeout(() => { if (state === "house") { friendsArrive(Object.keys(RIVALS).filter(id => !ANIMALS[id]).slice(0, 3)); toast("🎂 Birthday party! Mom and Dad gave you 50 coins 🎁"); } }, simMode ? 0 : 4200); }
};
const _updateHouse = updateHouse;
updateHouse = function (dt) { _updateHouse(dt); momTick(dt); if (HOUSE.tv2) HOUSE.tv2.material.emissiveIntensity = 0.6 + Math.sin(tWorld * 5) * 0.25; if (HUB.notes) HUB.notes.position.y = 1.6 + Math.sin(tWorld * 3) * 0.1; };
// ---------- the drive ----------
const driveG = new THREE.Group(); driveG.visible = false; scene.add(driveG);
const DRIVE = { on: false, t: 0, dur: 13, dest: null, then: null, lines: [], li: 0 };
const DEST = {
  meet: { name: "the meet", emoji: "🏊", sign: "SWIM CENTRE", lines: ["Mom: Excited? I'm excited!", "Mom: Remember — check in at the table first ✍️", "📻 Radio: …and it's a sunny day for swimming!", "Mom: Wait for the beep. No early dives! 😄", "Mom: Whatever happens, I'm proud of you 💛"] },
  pool: { name: "the pool", emoji: "🏋️", sign: "SWIM CLUB", lines: ["Mom: What are you working on today?", "📻 Radio: Traffic is light this morning…", "Mom: Coach says your turns are getting faster!", "Mom: Don't forget to stretch 🙆"] },
  beach: { name: "the beach", emoji: "🌊", sign: "BEACH", lines: ["Mom: Sunscreen? ☀️", "Mom: Stay between the flags!", "📻 Radio: Waves are small and friendly today 🌊", "Mom: Look — seagulls! 🐦"] },
  park: { name: "the water park", emoji: "🛝", sign: "WATER PARK", lines: ["Mom: Which slide first?", "Mom: Wait for me at the bottom! 😄", "📻 Radio: Hot day — perfect for the water park!"] },
  aquarium: { name: "the aquarium", emoji: "🐬", sign: "AQUARIUM", lines: ["Mom: I heard the dolphins are SO fast", "Mom: Can you beat a turtle? 🐢", "📻 Radio: Animal Cup today at the aquarium!"] },
  home: { name: "home", emoji: "🏠", sign: "HOME", lines: ["Mom: So, how did it go?", "Mom: I was cheering SO loud 📣", "Mom: Proud of you no matter what 💛"] },
  treat: { name: "the ice cream shop", emoji: "🍦", sign: "ICE CREAM", lines: ["Mom: A winner deserves ice cream! 🍦", "Mom: What flavour? I'm getting mint choc chip!", "Mom: Then home for a big rest 😴"] }
};
function buildDrive() {
  if (driveG.children.length) return;
  const T = (w, h, d, col, x, y, z, par) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(col)); m.position.set(x, y, z); (par || driveG).add(m); return m; };
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 80), toon(0x7ad06a)); grass.rotation.x = -Math.PI / 2; driveG.add(grass);
  DRIVE.roadTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = "#555a60"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; for (let x = 0; x < w; x += 64) g.fillRect(x + 8, h / 2 - 3, 36, 6); });
  DRIVE.roadTex.wrapS = THREE.RepeatWrapping; DRIVE.roadTex.repeat.set(30, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 6), new THREE.MeshBasicMaterial({ map: DRIVE.roadTex })); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; driveG.add(road);
  // scenery that scrolls past: houses, trees, a shop, lamp posts
  DRIVE.props = new THREE.Group(); driveG.add(DRIVE.props);
  for (let i = 0; i < 26; i++) { const x = -60 + i * 6 + rnd(-1, 1), side = 1, g = new THREE.Group(); g.position.set(x, 0, i % 2 ? rnd(5, 8) : rnd(11, 17));
    const k = i % 5;
    if (k === 0 || k === 3) { T(3, 2.2, 3, pick([0xfff0d8, 0xffd8e0, 0xd8f0ff, 0xfff6a8]), 0, 1.1, 0, g); const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.4, 4), toon(pick([0xc0504a, 0x5a6a8a, 0x8a5a3a]))); roof.position.y = 2.9; roof.rotation.y = Math.PI / 4; g.add(roof); }
    else if (k === 4) { g.position.z = 4; T(0.15, 3, 0.15, 0x444444, 0, 1.5, 0, g); T(0.6, 0.15, 0.3, 0xfff6c8, 0, 3, -0.3, g); }
    else { T(0.35, 1.4, 0.35, 0x8a5a2a, 0, 0.7, 0, g); const top = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), toon(pick([0x3fae5a, 0x5ac06a, 0x2f9a4a]))); top.position.y = 2.1; g.add(top); }
    DRIVE.props.add(g); }
  // the car with Mom and you
  const car = new THREE.Group(); driveG.add(car); DRIVE.car = car;
  T(4, 0.9, 2.1, 0xe8453c, 0, 0.75, 0, car); T(2.2, 0.8, 1.9, 0x9ad8ff, -0.2, 1.55, 0, car);
  for (const [x, z] of [[-1.3, 1.05], [1.3, 1.05], [-1.3, -1.05], [1.3, -1.05]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), toon(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, z); car.add(w); (DRIVE.wheels = DRIVE.wheels || []).push(w); }
  const head = (x, col, hair) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), toon(col)); h.position.set(x, 1.65, -0.55); car.add(h); const hr = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12, 0, TAU, 0, Math.PI * 0.55), toon(hair)); hr.position.copy(h.position); hr.position.y += 0.04; car.add(hr); return h; };
  DRIVE.momHead = head(0.35, 0xf4c6a0, 0x5a3a22); DRIVE.meHead = head(-0.6, 0xf4c6a0, 0xffffff);
  // destination building that slides in at the end
  DRIVE.place = new THREE.Group(); driveG.add(DRIVE.place); T(8, 3.4, 5, 0xffffff, 0, 1.7, 0, DRIVE.place); T(8.4, 0.4, 5.4, 0x2a6ad8, 0, 3.6, 0, DRIVE.place);
  DRIVE.signTex = canvasTex(512, 96, () => {}); const sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: DRIVE.signTex })); sg.position.set(0, 2.6, -2.52); sg.rotation.y = Math.PI; DRIVE.place.add(sg); DRIVE.place.position.set(60, 0, 9);
  const chat = document.createElement("div"); chat.id = "driveChat"; chat.style.cssText = "position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#fff;border-radius:16px;padding:10px 18px;font-weight:800;font-size:18px;box-shadow:0 4px 14px rgba(0,0,0,.25);display:none;z-index:8;max-width:86vw;text-align:center";
  document.body.appendChild(chat);
  const skip = document.createElement("button"); skip.id = "driveSkip"; skip.textContent = "Skip ▶"; skip.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:9;display:none;font-size:18px;padding:8px 16px"; skip.onclick = () => endDrive(); document.body.appendChild(skip);
}
function drive(dest, then, quick) {
  const S = sea(); buildDrive(); const D = DEST[dest] || DEST.pool;
  S.drives = S.drives || {}; const seen = S.drives[dest] || 0; S.drives[dest] = seen + 1; persist();
  if (state === "house") leaveHouse(); hideScreens(); clearModels(); pool.visible = false; ocean.visible = false; if (typeof meetG !== "undefined") meetG.visible = false; houseG.visible = false;
  driveG.visible = true; scene.background = new THREE.Color(0xbfe6ff); scene.fog = null;
  Object.assign(DRIVE, { on: true, t: 0, dur: dest === "treat" ? 9 : 12, dest, then, lines: D.lines.slice(0, 4), li: -1 });
  const g = DRIVE.signTex.image.getContext("2d"); g.fillStyle = "#2a6ad8"; g.fillRect(0, 0, 512, 96); g.fillStyle = "#fff"; g.font = "bold 54px Trebuchet MS"; g.textAlign = "center"; g.fillText(D.emoji + " " + D.sign, 256, 68); DRIVE.signTex.needsUpdate = true;
  DRIVE.place.position.x = 60; state = "drive"; document.body.classList.add("driveMode");
  $("driveSkip").style.display = seen > 0 || quick ? "" : "none"; $("driveChat").style.display = "";
  try { SFX.ambient(null); } catch (e) {}
}
function endDrive() {
  if (!DRIVE.on) return; DRIVE.on = false; driveG.visible = false; $("driveChat").style.display = "none"; $("driveSkip").style.display = "none"; document.body.classList.remove("driveMode");
  state = "menu"; const f = DRIVE.then; DRIVE.then = null; if (f) f();
}
function driveTick(dt) {
  if (!DRIVE.on) return; DRIVE.t += dt; const t = DRIVE.t, k = t / DRIVE.dur;
  const speed = 14 * (k > 0.8 ? Math.max(0, (1 - k) / 0.2) : Math.min(1, t / 1.2));
  for (const p of DRIVE.props.children) { p.position.x -= speed * dt; if (p.position.x < -70) p.position.x += 156; }
  DRIVE.roadTex.offset.x += speed * dt / 400 * 30; for (const w of DRIVE.wheels) w.rotation.y += speed * dt * 2;
  DRIVE.car.position.y = Math.abs(Math.sin(t * 9)) * 0.04 * (speed > 1 ? 1 : 0); DRIVE.momHead.rotation.y = Math.sin(t * 1.7) * 0.4; DRIVE.meHead.position.y = 1.65 + Math.abs(Math.sin(t * 5)) * 0.05;
  DRIVE.place.position.x = k > 0.6 ? 60 - (k - 0.6) / 0.4 * 56 : 60;
  const li = Math.min(DRIVE.lines.length - 1, Math.floor(k * DRIVE.lines.length * 1.05)); if (li !== DRIVE.li) { DRIVE.li = li; $("driveChat").textContent = DRIVE.lines[li]; }
  if (t >= DRIVE.dur) endDrive();
}
// arriving home after a meet: drive home (with an ice cream stop if you won something)
const _endMeet = endMeet;
endMeet = function () {
  const M2 = MEET; _endMeet(); const won = M2 && M2.results.some(r => r.place === 1);
  const btn = $("meetHome"); if (!btn) return;
  btn.onclick = () => { MEET = null; const home = () => drive("home", () => endDay("meet")); if (won) drive("treat", () => { const S = sea(); S.energy = Math.min(100, S.energy + 5); persist(); toast("🍦 Mint choc chip! (+5 energy)"); home(); }); else home(); };
};
// camera, loop and keys for the drive
const _updCam = updateCamera;
updateCamera = function (dt) { if (state === "drive" && DRIVE.on) { camera.position.set(-1.5 + Math.sin(DRIVE.t * 0.3) * 0.8, 3.2, -9.5); camera.lookAt(1.2, 1.2, 0); return; } _updCam(dt); };
{ const _st2 = step; step = function (dt) { _st2(dt); if (state === "drive") driveTick(dt); }; }
// leaving to the normal menu from an activity started at home brings you back home
{ const _go = go; go = function (id) { if (id === "menu" && houseReturn) { houseReturn = false; id = "home"; } return _go(id); }; }
window.__hub = { HUB, DRIVE, drive, endDrive, packBag, carMenu, consoleMenu, computerMenu, partyMenu, fridgeMenu, startChore, bedtime, friendsArrive };
