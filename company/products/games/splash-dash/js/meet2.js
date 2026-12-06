"use strict";
// Splash Dash — busy, realistic meets: clubs with codes and colours, a big pool of generated swimmers who age with you,
// seeded heats with 8 lanes, check-in + marshalling checks, real lengths and turns for every heat, winners announced with
// points, live individual/team tables, coach gossip, a crowded deck, and an awards podium. Replaces the simple meet in season.js.

// ---------------- clubs + swimmers ----------------
const CLUBS = [
  { code: "LVL", name: "Lakeview Lightning", c1: 0xffd23a, c2: 0x24346e, logo: "⚡" }, { code: "CCC", name: "Coral Coast Cuda", c1: 0xff7a6a, c2: 0x22b8b0, logo: "🐟" },
  { code: "RSO", name: "Riverside Otters", c1: 0x8a5a3a, c2: 0x9ad8ff, logo: "🦦" }, { code: "SUM", name: "Summit Sharks", c1: 0x6a7a8a, c2: 0x2f5fd8, logo: "🦈" },
  { code: "SSS", name: "Space Station Stingrays", c1: 0x9a5ae0, c2: 0x22e4ff, logo: "🚀" }, { code: "DBD", name: "Dolphin Bay Divers", c1: 0x2f8fe0, c2: 0xffffff, logo: "🐬" },
  { code: "PLP", name: "Polar Penguins", c1: 0x22242c, c2: 0xf4f4f8, logo: "🐧" }, { code: "SST", name: "Seaside Stars", c1: 0xff6aa8, c2: 0xffe14a, logo: "⭐" },
  { code: "TCT", name: "Turtle Creek Tide", c1: 0x3fae5a, c2: 0xc8f04a, logo: "🐢" }, { code: "FLF", name: "Flamingo Falls", c1: 0xff8ab8, c2: 0xffffff, logo: "🦩" }
];
const FIRST = ["Ava", "Leo", "Maya", "Noah", "Zoe", "Eli", "Isla", "Kai", "Ruby", "Omar", "Lila", "Finn", "Aria", "Jude", "Mila", "Theo", "Nia", "Arlo", "Ivy", "Sami", "Hana", "Luca", "Emi", "Rafa", "Tess", "Ezra", "Lena", "Milo", "Ada", "Kofi", "Yuki", "Ines", "Dev", "Rosa", "Oli", "Amir", "Cleo", "Jin", "Priya", "Max", "Sofia", "Ben", "Lucy", "Tom", "Anya", "Sam", "Nora", "Jack", "Zara", "Ollie", "Mia", "Ravi", "Elsa", "Kian", "Leah", "Hugo", "Iris", "Mateo", "Ella", "Ade"];
const LAST = ["Brook", "Wave", "Reed", "Splash", "Marsh", "Fin", "Gale", "Rivers", "Shore", "Bay", "Lake", "Tide", "Storm", "Crest", "Ripple", "Kelp", "Coral", "Swift", "Dash", "Pike", "Cove", "Drift", "Foam", "Harbor", "Isle", "Jett", "Lagoon", "Mist", "North", "Pearl", "Quill", "Rain", "Sands", "Tern", "Vale", "Wade", "Yarrow", "Zephyr", "Bloom", "Cedar"];
function swimmerPool() {
  const S = sea(); if (S.poolV === 2 && SWIM_POOL.length) return SWIM_POOL;
  const r = rng(S.poolSeed || (S.poolSeed = (Math.random() * 1e9) | 0)); SWIM_POOL.length = 0;
  for (let i = 0; i < 130; i++) SWIM_POOL.push({ id: "g" + i, name: FIRST[(r() * FIRST.length) | 0] + " " + LAST[(r() * LAST.length) | 0], age0: 6 + ((r() * 10) | 0), club: CLUBS[(r() * CLUBS.length) | 0].code,
    skin: (r() * 6) | 0, hair: (r() * 6) | 0, head: ["knight", "rogue", "mage"][(r() * 3) | 0], lashes: r() < 0.5, skill: 0.88 + r() * 0.2, pers: ["steady", "rocket", "closer", "wild", "turner"][(r() * 5) | 0] });
  S.poolV = 2; persist(); return SWIM_POOL;
}
const SWIM_POOL = [];
const clubOf = code => CLUBS.find(c => c.code === code) || myClub();
function myClub() { const S = sea(); return S.club || { code: "YOU", name: "My Swim Club", c1: 0xff7a4a, c2: 0xffffff, logo: "⭐" }; }
const ageNow = g => g.age0 + (sea().season - 1);
function storyRivalEntry(id) { const S = sea(), R = RIVALS[id]; return { id, name: R.name, club: CLUBS[strHash(id) % CLUBS.length].code, age: S.age, story: true, skill: 0.98 + (strHash(id) % 8) / 100, pers: R.pers, cap: R.cap }; }
function lookOf(e) {
  if (e.story) return rivalLook(e.id, clubOf(e.club).c1);
  const C = clubOf(e.club); return { suit: { c1: C.c2 === 0xffffff ? C.c1 : C.c2, c2: C.c1, pat: "stripes" }, cap: { c1: C.c1, c2: C.c2, pat: "stripes" }, gog: SHOP.gog[strHash(e.id) % 4], skin: SKINS[e.skin], hair: HAIR[e.hair], head: e.head, lashes: e.lashes };
}

// ---------------- team + name at season start ----------------
const _oldAgePick = renderAgePick;
renderAgePick = function () {
  const S = sea(); const cols = [[0xff7a4a, 0xffffff], [0x2f5fd8, 0xffd23a], [0x3fae6a, 0xffffff], [0x9a5ae0, 0x22e4ff], [0xe8453c, 0x24346e], [0x22b8b0, 0xff6aa8]];
  funScreen("🏠 My Season", `<div class="panel" style="padding:18px;text-align:center"><h2>Your swimmer</h2>
    <p><label style="font-weight:800">Name <input id="spName" maxlength="14" value="${S.name || ""}" placeholder="Your name" style="font:inherit;padding:6px 8px;border-radius:8px;border:2px solid var(--edge);width:150px"></label>
    <label style="font-weight:800;margin-left:12px">Team <input id="spTeam" maxlength="20" value="${S.club ? S.club.name : "Splash Dash Swim Club"}" style="font:inherit;padding:6px 8px;border-radius:8px;border:2px solid var(--edge);width:200px"></label></p>
    <p style="font-weight:800">Team colours: ${cols.map((c, i) => `<button data-tc="${i}" style="width:44px;height:30px;padding:0;background:linear-gradient(90deg,${hex(c[0])} 50%,${hex(c[1])} 50%)"></button>`).join(" ")}</p>
    <h3>How old is your swimmer?</h3><div class="row" style="justify-content:center;gap:8px">${[7, 8, 9, 10, 11, 12].map(a => `<button class="big" data-age="${a}" style="font-size:20px;padding:10px 18px">${a}</button>`).join("")}</div>
    <p style="color:var(--soft);font-weight:700">Swimmers race kids their own age. Each new season is a birthday — you move up!</p></div>`, "bgHome");
  let tc = 0; $("funBody").querySelectorAll("[data-tc]").forEach(b => b.onclick = () => { tc = +b.dataset.tc; $("funBody").querySelectorAll("[data-tc]").forEach(x => x.style.outline = x === b ? "3px solid var(--accent)" : ""); });
  $("funBody").querySelectorAll("[data-age]").forEach(b => b.onclick = () => { const nm = ($("spName").value || "").trim().slice(0, 14) || "You", tn = ($("spTeam").value || "").trim().slice(0, 20) || "Splash Dash Swim Club";
    const code = (tn.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).map(w => w[0]).join("").toUpperCase() + "XXX").slice(0, 3);
    S.name = nm; S.club = { code: CLUBS.some(c => c.code === code) ? "MY" + code[0] : code, name: tn, c1: cols[tc][0], c2: cols[tc][1], logo: "⭐" };
    S.age = +b.dataset.age; S.started = true; persist(); go("home"); });
};
const meName = () => (sea().name || "You");

// ---------------- meet setup: attending clubs, entries, seeded heats ----------------
const LANE_ORDER = [3, 4, 2, 5, 1, 6, 0, 7];   // fastest seed in the middle lanes
function entryTime(e, st, n, pace) { const laps = evLaps(st, n), mix = laps.reduce((a, s) => a + STROKE_PACE[s], 0) / laps.length; return n * 25 / (pace * e.skill * mix) + 1.2; }
function myEntryTime(st, n, G) { const k = "sea_" + G.id + st + n; if (save.best[k]) return save.best[k] + 0.3; const s = save.stats; return entryTime({ skill: 0.95 + (s.spd + s.sta + s.tec) * 0.006 }, st, n, G.pace); }
startMeet = function () {
  const S = sea(), G = groupOf(S.age), final = S.day === 14, big = final || S.day === 11, k = S.season * 5 + S.day, r = rng(k * 7919 + (S.poolSeed || 1));
  const pool = swimmerPool();
  // which clubs come (local meets: a few; finals: everyone) — always yours
  const order = CLUBS.slice().sort(() => r() - 0.5), clubs = [myClub(), ...order.slice(0, final ? 10 : big ? 6 : 4)];
  const codes = new Set(clubs.map(c => c.code));
  const mine = myEvents(G, k), program = [];
  const nEv = 10; let mi = 0;
  for (let n = 1; n <= nEv; n++) {
    const SL = ({ 1: [6], 2: [4, 8], 3: [3, 6, 9], 4: [2, 4, 7, 9], 5: [2, 4, 6, 8, 10] })[Math.min(5, mine.length)] || [3, 6, 9];
    const isMine = SL.includes(n) && mi < mine.length;
    const grp = isMine ? G : AGE_GROUPS[(n + k) % AGE_GROUPS.length];
    const ev = isMine ? mine[mi++] : (() => { const e = grp.events[(n + k) % grp.events.length]; return { st: e[0], n: e[1] }; })();
    // entries: generated swimmers of this age group from the clubs that came, plus sometimes your story rivals
    let ents = pool.filter(g => codes.has(g.club) && groupOf(ageNow(g)) === grp).map(g => ({ ...g, age: ageNow(g) }));
    if (grp === G) { const story = Object.keys(RIVALS).filter(id => r() < 0.22).slice(0, 2).map(storyRivalEntry); ents = ents.concat(story); }
    ents = ents.sort(() => r() - 0.5).slice(0, big ? 22 : 14);
    for (const e of ents) e.entry = entryTime(e, ev.st, ev.n, grp.pace) * (0.97 + r() * 0.06);
    if (isMine) ents.push({ id: "you", name: meName(), club: myClub().code, me: true, entry: myEntryTime(ev.st, ev.n, G), age: S.age });
    // seed by entry time: split evenly into heats of up to 8, slowest heat swims first, fastest heat last
    ents.sort((a, b) => a.entry - b.entry); const nH = Math.max(1, Math.ceil(ents.length / 8)), size = Math.ceil(ents.length / nH), heats = [];
    for (let i = 0; i < ents.length; i += size) heats.push(ents.slice(i, i + size)); heats.reverse();
    heats.forEach(h => h.sort((a, b) => a.entry - b.entry).forEach((e, i) => { e.lane = LANE_ORDER[i]; }));
    const myHeat = isMine ? heats.findIndex(h => h.some(e => e.me)) : -1;
    program.push({ num: n, group: grp, st: ev.st, n: ev.n, mine: isMine, heats, myHeat, heat: myHeat + 1, lane: isMine ? heats[myHeat].find(e => e.me).lane + 1 : 0, name: `Event ${n} · ${grp.name} Mixed ${evName(ev.st, ev.n)}` });
  }
  MEET = { name: meetNameFor(S.season, S.day), final, big, G, program, clubs, cur: 0, phase: "walk", ep: "calls", et: 0, t: 0, speed: 2, checked: false, calls: {}, pts: {}, teamPts: {}, food: [], warm: 0, reminded: {}, results: [], noShows: 0, sim: null, lines: new Set(), lastWinner: null, story: [] };
  for (const c of clubs) MEET.teamPts[c.code] = 0;
  enterMeetWorld(true);
  msgBox("🏊 " + MEET.name, `Welcome! <b>${clubs.length} clubs</b> are here. First, walk to the <b>✍️ CHECK-IN table</b> by the entrance — swimmers who don't check in are scratched! Then listen for your calls and go to the <b>🟩 Marshalling area</b>. Your events (${G.name}): <b>${program.filter(e => e.mine).map(e => "Event " + e.num + " – " + evName(e.st, e.n)).join(", ")}</b>.`);
};

// ---------------- the meet world: props, team tents, crowd, officials, gossip ----------------
const meet2G = new THREE.Group(); meet2G.visible = false; pool.add(meet2G);
let gossipSpots = [];
function buildMeetDeck() {
  for (const c of [...meet2G.children]) meet2G.remove(c);
  const M2 = MEET, clubs = M2.clubs, m = (geo, col, x, y, z, ry = 0, parent = meet2G) => { const o = new THREE.Mesh(geo, toon(col)); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
  const banner = (txt, bg, x, y, z, ry, w = 2.4) => { const t = canvasTex(256, 64, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.font = "bold 30px Trebuchet MS"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, W / 2, H / 2); });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); o.position.set(x, y, z); o.rotation.y = ry; meet2G.add(o); };
  // team tents along the west deck, one per club
  clubs.forEach((C, i) => { const x = -21, z = -6 + i * (34 / clubs.length);
    m(new THREE.ConeGeometry(1.9, 1.2, 4), C.c1, x, 2.7, z, Math.PI / 4); for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) m(new THREE.CylinderGeometry(0.05, 0.05, 2.1), 0x888888, x + dx, 1.2, z + dz);
    banner(C.logo + " " + C.code, hex(C.c2 === 0xffffff ? C.c1 : C.c2), x + 1.35, 2.0, z, Math.PI / 2, 1.8);
    // swimmers of that team on towels, stretching, chatting
    for (let k = 0; k < 6; k++) { const p = addPerson({ x: x + rnd(-1, 1.5), y: 0.15, z: z + rnd(-1.2, 1.2), ry: rnd(0, TAU), kid: true, pose: pick(["sit", "sit", "stretch", "stand", "clap", "wave"]), shirt: C.c1, pants: C.c2 }); if (p.pose === "sit") { const towel = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), toon(pick([0xff6aa8, 0x5ab0e0, 0xffd23a, 0x5ad06a]))); towel.rotation.x = -Math.PI / 2; towel.position.set(p.x, 0.17, p.z); meet2G.add(towel); } }
    addPerson({ x: x + 1.6, y: 0.15, z: z + 0.8, ry: Math.PI / 2, pose: "clipboard", shirt: C.c1, coach: C.code });
  });
  // officials in white at both ends, timers behind every lane, a starter on a podium
  for (let i = 0; i < LANES; i++) addPerson({ x: laneX(i), y: 0.15, z: -1.6, ry: 0, pose: "stopwatch", shirt: 0xffffff, pants: 0x24346e });
  for (const [x, z] of [[-POOL_W / 2 - 1, -1], [POOL_W / 2 + 1, -1], [-POOL_W / 2 - 1, 26], [POOL_W / 2 + 1, 26]]) addPerson({ x, y: 0.15, z, ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, pose: "clipboard", shirt: 0xffffff, pants: 0xffffff });
  m(new THREE.BoxGeometry(1, 0.7, 1), 0x24346e, POOL_W / 2 + 1.8, 0.5, -2.6); addPerson({ x: POOL_W / 2 + 1.8, y: 0.85, z: -2.6, ry: -Math.PI / 2, pose: "stand", shirt: 0xffffff, hat: 0xe8453c });
  // swimmers queuing behind the blocks
  for (let i = 0; i < LANES; i++) for (let k = 0; k < 2; k++) addPerson({ x: laneX(i) + rnd(-0.2, 0.2), y: 0.15, z: -2.6 - k * 0.9, ry: 0, kid: true, pose: pick(["stand", "wave", "stand"]), shirt: pick(clubs).c1 });
  // snack stand workers and a queue; info table + volunteer; check-in table with volunteers and a queue
  const [sx, , sz] = SPOTS.snack; for (const dx of [-0.8, 0.8]) addPerson({ x: sx + dx, y: 0.15, z: sz + 0.9, ry: Math.PI, pose: pick(["clipboard", "eat"]), shirt: 0xff6aa8, hat: 0xffffff });
  for (let k = 0; k < 4; k++) addPerson({ x: sx + rnd(-0.3, 0.3), y: 0.15, z: sz - 1.2 - k * 0.8, ry: Math.PI, pose: k ? "stand" : "phone", kid: k % 2 === 0, shirt: pick(clubs).c1 });
  const [cx, , cz] = SPOTS.checkin; m(new THREE.BoxGeometry(3.2, 0.8, 0.9), 0xffffff, cx, 0.55, cz); banner("✍️ CHECK-IN", "#2f5fd8", cx, 1.6, cz - 0.55, Math.PI, 2.6);
  for (const dx of [-0.8, 0.8]) addPerson({ x: cx + dx, y: 0.15, z: cz + 0.75, ry: Math.PI, pose: "clipboard", shirt: 0xffd23a });
  for (let k = 0; k < 3; k++) addPerson({ x: cx + 2.4 + k * 0.8, y: 0.15, z: cz - 1.2, ry: Math.PI / 2, kid: true, pose: "stand", shirt: pick(clubs).c1 });
  m(new THREE.BoxGeometry(2.2, 0.8, 0.8), 0x5ad06a, -2, 0.55, -12.6); banner("ℹ️ INFO · MERCH", "#3fae6a", -2, 1.55, -12.15, Math.PI, 2.2); addPerson({ x: -2, y: 0.15, z: -13.3, ry: 0, pose: "wave", shirt: 0x3fae6a });
  // gossip: coaches from different clubs chatting in little groups
  gossipSpots = [[-11, 12], [-9, -5], [11.6, 18]].map(([x, z], i) => { const a = clubs[(i * 2 + 1) % clubs.length], b = clubs[(i * 2 + 2) % clubs.length];
    addPerson({ x, y: 0.15, z, ry: Math.PI / 2, pose: "clipboard", shirt: a.c1 }); addPerson({ x: x + 1, y: 0.15, z, ry: -Math.PI / 2, pose: pick(["stand", "stopwatch"]), shirt: b.c1 });
    return { x: x + 0.5, z, a, b, said: [], t: 0, line: null }; });
}
enterMeetWorld = function (fresh) {
  hideScreens(); clearModels(); clearOcean(); clearFun(); showWorld("pool"); setVenue(MEET.final ? 2 : 0); meetG.visible = true; meet2G.visible = true;
  state = "meet"; document.body.classList.add("meetMode"); document.body.classList.remove("racing");
  clearPeople(); fillStands(MEET.clubs, meName()); buildMeetDeck();
  meetMe = addModel(myLook()); meetMe.g.position.set(MEET.pos ? MEET.pos[0] : -8, 0.15, MEET.pos ? MEET.pos[1] : -12.6); meetMe.h = 0;
  meetNPCs = [];
  const coach = makeAnimal("dolphin"); coach.size = 1.5; new THREE.TextureLoader().load("art/s3_coach.webp", t => { t.colorSpace = THREE.SRGBColorSpace; coach.sprite.material.map = t; coach.sprite.material.needsUpdate = true; }, undefined, () => {});
  coach.noFlip = true; scene.add(coach.g); models.push(coach); coach.g.position.set(...SPOTS.coach); meetNPCs.push({ m: coach, coach: true });
  // a few animated swimmers walking around (real rigs), from the clubs that came
  const walkers = swimmerPool().filter(g => MEET.clubs.some(c => c.code === g.club)).slice(0, 7);
  walkers.forEach((g, i) => { const n = addModel(lookOf(g)); n.g.position.set(-13 + (i % 4) * 2.2, 0.15, -2.5 - (i % 2) * 2.5); meetNPCs.push({ m: n, id: g.id, g, say: rnd(3, 12), runner: i === 0 }); });
  camInit = false; SFX.ambient("crowd");
};
const _oldLeaveMeet = leaveMeetWorld;
leaveMeetWorld = function () { _oldLeaveMeet(); meet2G.visible = false; $("gossip").style.display = "none"; };

// ---------------- gossip lines (templates with real names, no repeats in a meet) ----------------
function gossipLine(spot) {
  const M2 = MEET, ents = M2.program.flatMap(e => e.heats.flat()).filter(e => !e.me), r = pick(ents.length ? ents : [{ name: "Zara Splash", club: "CCC" }]), r2 = pick(ents.length ? ents : [{ name: "Kai Tidewell", club: "LVL" }]);
  const lead = Object.entries(M2.teamPts).sort((a, b) => b[1] - a[1])[0], leadC = clubOf(lead ? lead[0] : spot.a.code), myC = myClub();
  const nextEv = M2.program[Math.min(M2.cur + 1, M2.program.length - 1)];
  const T = [
    `Did you see ${r.name}'s dive? Fastest reaction all season!`, `Our relay's been practising takeovers all week.`, `I heard the ${pick(CLUBS).name} have a new 8-and-under who's lightning ⚡`,
    `${r.name} from ${clubOf(r.club).name} is tapering for this one, apparently.`, `Rumour is ${r2.name} went under ${(20 + Math.random() * 30).toFixed(1)} in practice!`,
    `${leadC.name} are leading the team points with ${lead ? lead[1] : 0}. Plenty of meet left though!`, `Coffee's terrible today but the swimming's great ☕`, `Event ${nextEv.num} is the one to watch — ${nextEv.group.name} ${evName(nextEv.st, nextEv.n)}.`,
    `My swimmers keep forgetting two hands on breaststroke. We'll get there! 🙌`, `${spot.a.code} versus ${spot.b.code} in the relay… friendly rivalry 😄`, `Who brought the giant foam finger? Love it.`,
    `Nice to see ${myC.name} here — they've got a keen one called ${meName()}.`, `I timed ${r2.name}'s splits — so even, like a metronome.`, `Ask ${clubOf(r.club).code}'s coach about their secret warm-up!`
  ];
  const st = M2.story[M2.story.length - 1];
  if (st) T.push(st.won ? `${meName()} from ${myC.name} just won Event ${st.ev}! Watch out for that one 👀` : st.dq ? `Tough DQ for ${meName()} — happens to everyone. They'll bounce back.` : `${meName()} swam a ${ord(st.place || 6)} place in Event ${st.ev}. Getting faster every meet!`);
  if (M2.lastWinner) T.push(`${M2.lastWinner.name} (${M2.lastWinner.club}) took Event ${M2.lastWinner.ev} in ${fmtT(M2.lastWinner.time)}. Nine big points!`);
  const fresh = T.filter(l => !M2.lines.has(l)); const l = pick(fresh.length ? fresh : T); M2.lines.add(l); spot.said.push(l); return l;
}
const fmtT = t => t >= 60 ? Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0") : t.toFixed(2);
function gossipTick(dt) {
  if (!meetMe || !gossipSpots.length) return; const p = meetMe.g.position, el = $("gossip");
  let near = null; for (const s of gossipSpots) if (Math.hypot(s.x - p.x, s.z - p.z) < 5) near = s;
  MEET.nearGossip = near;
  if (!near) { el.style.display = "none"; return; }
  if ((near.t -= dt) <= 0) { near.t = 4.5; near.line = gossipLine(near); near.who = near.who === near.a ? near.b : near.a; }
  _v.set(near.x, 2.6, near.z).project(camera); el.style.display = "block"; el.style.left = ((_v.x + 1) / 2 * innerWidth) + "px"; el.style.top = ((1 - _v.y) / 2 * innerHeight) + "px";
  el.innerHTML = `<small>${near.who.logo} ${near.who.code} coach:</small> ${near.line || "…"}<small>press E / tap to listen in</small>`;
}
function listenIn() { const s = MEET.nearGossip; if (!s) return; for (let i = s.said.length; i < 5; i++) gossipLine(s); msgBox("👂 Overheard", s.said.slice(-6).map((l, i) => `<p style="text-align:left"><b>${(i % 2 ? s.b : s.a).logo} ${(i % 2 ? s.b : s.a).code} coach:</b> ${l}</p>`).join("")); }

// ---------------- the meet loop: calls → racing (a real heat, or your race) → results ----------------
updateMeet = function (dt) {
  if (!MEET || !meetMe) return;
  const M2 = MEET, ev = M2.program[M2.cur];
  // you walking around
  const jx = (held.L ? 1 : 0) - (held.R ? 1 : 0) + (joy.x || 0), jz = (held.B ? 1 : 0) - (held.duck ? 1 : 0) + (joy.z || 0), len = Math.hypot(jx, jz), run = held.spr || len > 1.6;
  const g = meetMe.g; let mode = "stand"; const p = g.position;
  if (len > 0.1 && M2.phase === "walk" && !$("seaMsg").classList.contains("on")) { const sp = (run ? 6.2 : 3.0) * Math.min(1, len); p.x += jx / len * sp * dt; p.z += jz / len * sp * dt; meetMe.h = Math.atan2(jx, jz); mode = run ? "run" : "walk"; meetMe.moveSpeed = sp; }
  deckClamp(p); g.rotation.y += angDiff(g.rotation.y, meetMe.h) * Math.min(1, dt * 10); p.y = 0.15; poseSwimmer(meetMe, "free", mode, tWorld, dt);
  if (M2.warmT > 0) { M2.warmT -= dt; if (Math.random() < 0.3) splash(SPOTS.warm[0] + rnd(-2, 2), 0.3, SPOTS.warm[2] + rnd(-3, 3), 3, 1, 1.5); }
  for (const n of meetNPCs) { if (n.coach) { poseAnimal(n.m, "free", "stand", tWorld, dt); continue; } npcLife(n, dt); if ((n.say -= dt) <= 0) { n.say = rnd(9, 18); say(deckChat(n), n.m); } }
  gossipTick(dt);
  // check-in
  if (!M2.checked && Math.hypot(p.x - SPOTS.checkin[0], p.z - (SPOTS.checkin[2] - 1.2)) < 2.2) checkIn();
  if (!M2.checked && !M2.reminded.checkin && M2.t > 20) { M2.reminded.checkin = 1; toast("🦭 Coach: Have you checked in? Go to the ✍️ CHECK-IN table by the entrance!"); say("Check in first! ✍️", meetNPCs[0].m); }
  if (M2.phase !== "walk") return;
  const sdt = dt * M2.speed; M2.t += sdt; M2.et += sdt;
  if (M2.ep === "calls") {
    if (!M2.calls[ev.num]) { M2.calls[ev.num] = 1; heatPreBoard(ev, ev.mine ? ev.myHeat : 0); const nx = M2.program[M2.cur + 1], nx2 = M2.program[M2.cur + 2];
      announce(`Event ${ev.num}, ${ev.group.name} ${(ev.sexWord || "mixed").toLowerCase()} ${evName(ev.st, ev.n)} — final call, swimmers behind the blocks!`);
      if (nx) setTimeout(() => announce(`Event ${nx.num}, ${nx.group.name} ${evName(nx.st, nx.n)}, second call${nx2 ? ` · Event ${nx2.num}, first call` : ""}`), simMode ? 0 : 2400);
      const nm = M2.program.slice(M2.cur).find(e => e.mine); if (nm && nm.num - ev.num === 2 && !M2.reminded[nm.num]) { M2.reminded[nm.num] = 1; say("Your " + evName(nm.st, nm.n) + " is in 2 events! 🏊", meetNPCs[0].m); toast("🦭 Coach: your " + evName(nm.st, nm.n) + " is coming up — Event " + nm.num + "!"); } }
    if (M2.et >= (M2.callLen || 8)) {
      M2.et = 0;
      if (ev.mine) {
        if (!M2.checked) { scratch(ev, "You forgot to check in, so the clerk scratched you from this event."); return; }
        if (nearSpot("marshal", 3) || atBlocks()) { M2.phase = "race"; M2.pos = [p.x, p.z]; marshalCheck(ev); return; }
        scratch(ev, "The swimmers were already behind the blocks. Listen for the calls and walk to the 🟩 Marshalling area next time.");
        return;
      }
      M2.ep = "racing"; M2.hi = 0; startHeatSim(ev, ev.heats[0], 1);
    }
  } else if (M2.ep === "racing") { if (simHeatTick(sdt)) { const H = ev.heats, nx = (M2.hi || 0) + 1, show = H.findIndex((h, i) => i >= nx && !(ev.mine && i === ev.myHeat));
      if (show >= 0) { M2.hi = show; const hn = show + 1; if (simMode) startHeatSim(ev, H[show], hn); else { M2.ep = "between"; M2.et = 0; M2.nextHeat = show; M2.preShown = false; } }
      else { finishEvent(ev, null); clearHeatSim(); M2.ep = "results"; M2.et = 0; } } }
  else if (M2.ep === "between" && M2.et > (M2.gapA || 4) && !M2.preShown) { M2.preShown = true; clearHeatSim(); heatPreBoard(ev, M2.nextHeat); }
  else if (M2.ep === "between" && M2.et > (M2.gapB || 8)) { M2.ep = "racing"; startHeatSim(ev, ev.heats[M2.nextHeat], M2.nextHeat + 1); }
  else if (M2.ep === "results" && M2.et > (M2.resLen || 6)) { M2.cur++; M2.ep = "calls"; M2.et = 0; if (M2.cur >= M2.program.length) { awards(); return; } }
  meetHUD(ev, nearestMine());
};
const nearestMine = () => MEET.program.slice(MEET.cur).find(e => e.mine);
function deckChat(n) { const g = n.g || {}, ev = MEET.program[MEET.cur]; return pick([`Which heat are you in?`, `I'm so nervous for Event ${ev.num} 😬`, `Go ${clubOf(g.club || "LVL").code}! 💪`, `My goggles keep fogging 😅`, `Did you see the scoreboard?`, `I got a PB! 🎉`, `Snack bar has pizza 🍕`, `Coach said two hands on breaststroke!`, `High five! ✋`, `${pick(["Ava", "Leo", "Maya", "Kai"])} is SO fast today`]); }
function checkIn() {
  const M2 = MEET; M2.checked = true; try { SFX.good(); } catch (e) {}
  const mine = M2.program.filter(e => e.mine);
  msgBox("✍️ Checked in!", `The volunteer ticks <b>${meName()}</b> off the ${myClub().name} list and writes your events on your hand like real meets do:<div class="hand">🖐️ ${mine.map(e => `E${e.num} · H${e.heat} · L${e.lane}`).join("<br>")}</div>Now listen for your calls!`);
}
function scratch(ev, why) { const M2 = MEET; M2.noShows++; ev.noShow = true; M2.results.push({ ev, place: null, noShow: true }); msgBox("😢 Scratched — no show", `You missed <b>Event ${ev.num} – ${evName(ev.st, ev.n)}</b>. ${why} The meet goes on…`); M2.story.push({ ev: ev.num, place: null }); M2.ep = "racing"; M2.hi = ev.myHeat; startHeatSim(ev, ev.heats[ev.myHeat], ev.myHeat + 1, true); }
function marshalCheck(ev) {
  const M2 = MEET; toast(`📋 Official: “${meName()}, ${myClub().code} — Event ${ev.num}, Heat ${ev.heat}, Lane ${ev.lane}… ✓ Go to block ${ev.lane}!”`);
  if (simMode) startMeetRace(ev); else setTimeout(() => startMeetRace(ev), 1400);
}
// a heat swum properly: every length, real turns per stroke (flip or two-hand touch), finishing at the right wall
function simRunner(e, laps) { const two = laps.some(s => TWO_HAND(s)); return { ns: Math.random() < 0.03, dq: Math.random() < (two ? 0.03 : 0.012), e, lane: e.lane, d: 0, lap: 0, turn: 0, v: 0, target: (laps.length * 25) / Math.max(5, e.entry * (0.97 + Math.random() * 0.06) - 1.2), time: null, touches: 0, splits: [] }; }
// one swimmer's physics for one tick — shared by the heats you watch and the ones swum while you are away
function simStep(r, laps, dt, T) {
  const L2 = laps.length, stroke = laps[Math.min(r.lap, L2 - 1)];
  if (r.time != null || r.ns) return true;
  if (r.turn > 0) { r.turn -= dt; if (r.turn <= 0) { r.lap++; r.d = r.lap * 25 + 0.05; r.v = r.target * 1.1; } return false; }
  r.v += (r.target * STROKE_PACE[stroke] / (laps.reduce((a, s) => a + STROKE_PACE[s], 0) / L2) - r.v) * Math.min(1, dt * 1.5); if (T < 0.6) r.v = r.target * 1.3; r.d += r.v * dt;
  const wall = (r.lap + 1) * 25;
  if (r.d >= wall) { r.touches++; r.d = wall; r.splits.push(T); if (r.lap >= L2 - 1) { r.time = T + 0.15; return true; } r.turn = r.e.relay && (r.lap + 1) % (r.e.legLen || 1) === 0 ? 0.7 : TWO_HAND(stroke) ? 0.55 : 0.4; }   // relays: the next swimmer takes over
  return false;
}
// a heat nobody is watching (you skipped ahead or were racing) is still swum length by length, just without drawing it
function headlessHeat(ev, heat) {
  const laps = evLaps(ev.st, ev.n), rs = heat.filter(e => !e.me && e.simTime == null).map(e => simRunner(e, laps)); let T = 0;
  while (rs.some(r => r.time == null) && T < 900) { T += 0.05; for (const r of rs) simStep(r, laps, 0.05, T); }
  for (const r of rs) { r.e.simTime = r.time; r.e.splits = r.splits; r.e.touches = r.touches; r.e.simNS = r.ns; r.e.simDQ = r.dq; }
  return rs;
}
// a heat swum properly in front of you: every length, real turns per stroke (flip or two-hand touch), finishing at the right wall
function startHeatSim(ev, heat, hn, missed) {
  const M2 = MEET; clearHeatSim();
  const laps = evLaps(ev.st, ev.n), sw = [];
  for (const e of heat) { if (e.me) continue;
    const m = makeSwimmer(lookOf(e)); scene.add(m.g); models.push(m); const r = simRunner(e, laps); r.m = m; sw.push(r); }
  M2.sim = { ev, sw, laps, t: -2.5, hn, dist: laps.length * 25, bt: 0 };
  announce(`Event ${ev.num}, heat ${hn} of ${ev.heats.length}: ` + heat.filter(e => !e.me).slice(0, 3).map(e => `lane ${e.lane + 1}, ${e.name} (${e.club})`).join(", ") + "…");
}
function clearHeatSim() { const M2 = MEET; if (M2 && M2.sim) for (const r of M2.sim.sw) { scene.remove(r.m.g); const i = models.indexOf(r.m); if (i >= 0) models.splice(i, 1); } if (M2) M2.sim = null; }
function simHeatTick(dt) {
  const S2 = MEET.sim; if (!S2) return true; S2.t += dt; const T = S2.t;
  if (T < 0) { for (const r of S2.sw) { r.m.g.position.set(laneX(r.lane), 0.82, -0.55); r.m.g.rotation.y = 0; poseSwimmer(r.m, "free", T > -1.4 ? "ready" : "stand", tWorld, dt); } return false; }
  let done = true; const L2 = S2.laps.length;
  for (const r of S2.sw) {
    const was = r.touches; if (!simStep(r, S2.laps, dt, T)) done = false;
    if (r.e.relay && r.m && r.m.setLook && r.e.members) { const li = Math.min(3, Math.floor(r.lap / (r.e.legLen || 1))); if (li !== r.li) { r.li = li; r.m.setLook(r.e.members[li].me ? myLook() : lookOf(r.e.members[li])); } }
    if (r.ns) { r.m.g.visible = false; r.e.simNS = true; continue; }
    if (r.touches > was) { r.e.simTime = r.time; r.e.splits = r.splits; r.e.touches = r.touches; r.e.simDQ = r.dq; if (r.time != null && !r.dq) { const rk = recKey(S2.ev), best = sea().recs && sea().recs[rk]; if (best && r.time < best) r.rec = true; } splash(laneX(r.lane), 0.1, r.lap % 2 ? 0.3 : 24.7, r.time != null ? 18 : 8, 2, 2.5); }
    const stroke = S2.laps[Math.min(r.lap, L2 - 1)], lap = Math.min(r.lap, L2 - 1), sd = r.d - lap * 25, z = lap % 2 ? 25 - sd : sd;
    r.m.g.position.set(laneX(r.lane), 0, clamp(z, 0.3, 24.7)); r.m.g.rotation.y = lap % 2 ? Math.PI : 0;
    if (r.time != null) poseSwimmer(r.m, "free", "tread", tWorld, dt);
    else if (r.turn > 0) poseSwimmer(r.m, stroke, TWO_HAND(stroke) ? "tread" : "flip", tWorld, dt, 1 - r.turn / 0.4);
    else { r.m.phase += dt * (stroke === "fly" ? 2 * Math.PI : Math.PI) / STROKES[stroke].beat * 0.95; poseSwimmer(r.m, stroke, "swim", tWorld, dt);
      const n2 = Math.floor(r.m.phase / Math.PI); if (n2 !== r.sp) { r.sp = n2; splash(laneX(r.lane) + rnd(-0.3, 0.3), 0.05, r.m.g.position.z + (lap % 2 ? -0.7 : 0.7), 5, 1.2, 1.8); } }
  }
  if ((S2.bt -= dt) <= 0) { S2.bt = 0.4; heatBoard(S2); }
  if (done) { crowd.hype = 1; if (!S2.finalDrawn) { S2.finalDrawn = true; heatBoard(S2); } }
  return done && T > 1;
}
// live scoreboard while a heat swims: lap counter, every lane's last split, finish times
function heatBoard(S2) {
  const c = board.canvas, g = c.getContext("2d"), ev = S2.ev, L2 = S2.laps.length; g.fillStyle = "#0b1a3a"; g.fillRect(0, 0, 512, 340); g.textAlign = "left";
  g.fillStyle = "#ffd23a"; g.font = "bold 22px Trebuchet MS"; g.fillText(`E${ev.num} H${S2.hn}/${ev.heats.length} ${ev.group.name} ${evName(ev.st, ev.n).replace("Individual Medley", "IM")}`.toUpperCase().slice(0, 30), 14, 30);
  const lead = S2.sw.reduce((a, r) => Math.max(a, r.time != null ? L2 : r.lap + 1), 1); g.textAlign = "right"; g.fillStyle = "#22e4ff"; g.font = "bold 18px Trebuchet MS"; g.fillText(Math.max(0, S2.t).toFixed(1) + "s  LAP " + Math.min(lead, L2) + "/" + L2, 498, 56); g.textAlign = "left";
  const rows = S2.sw.slice().sort((a, b) => a.lane - b.lane); g.font = "bold 19px Trebuchet MS";
  rows.forEach((r, i) => { const y = 84 + i * 31; g.fillStyle = r.time != null ? "#9dffb0" : "#e8f4ff"; g.fillText(`L${r.lane + 1} ${r.e.name.toUpperCase().slice(0, 14)} ${r.e.club}`, 14, y); g.textAlign = "right";
    g.fillText(r.time != null ? fmtT(r.time) : r.splits.length ? "⏱" + fmtT(r.splits[r.splits.length - 1]) : "", 498, y); g.textAlign = "left"; });
  board.tex.needsUpdate = true;
}
// work out every heat's results for an event, give points, announce the winner
const recKey = ev => ev.group.id + "_" + ev.st + ev.n;
function finishEvent(ev, myResult) {
  const M2 = MEET, all = [];
  for (const h of ev.heats) if (h.some(e => !e.me && e.simTime == null)) headlessHeat(ev, h);
  for (const h of ev.heats) for (const e of h) {
    if (e.me) { if (myResult && myResult.time != null && !myResult.dq) all.push({ e, time: myResult.time }); continue; }
    if (e.simNS || e.simDQ || e.simTime == null) continue; all.push({ e, time: e.simTime });
  }
  all.sort((a, b) => a.time - b.time); const pts = (MEET && MEET.ptsTable) || [9, 7, 6, 5, 4, 3, 2, 1];
  { const S = sea(), rk = recKey(ev); S.recs = S.recs || {}; const best = S.recs[rk]; if (all[0] && (best == null || all[0].time < best)) { if (best != null) { all[0].rec = true; setTimeout(() => announce(`⭐ NEW MEET RECORD! ${all[0].e.me ? meName() : all[0].e.name} (${all[0].e.club}) — ${fmtT(all[0].time)}`), simMode ? 0 : 3000); } S.recs[rk] = all[0].time; } }
  // relays score double for the team and don't count for individual high point
  all.forEach((x, i) => { const p = (pts[i] || 0) * (ev.relay ? 2 : 1); if (!p) return; if (!ev.relay) { const key = x.e.me ? "you" : x.e.id; M2.pts[key] = M2.pts[key] || { name: x.e.name, club: x.e.club, group: ev.group.id, pts: 0 }; M2.pts[key].pts += p; } M2.teamPts[x.e.club] = (M2.teamPts[x.e.club] || 0) + p; });
  ev.results = all; const w = all[0];
  if (w) { M2.lastWinner = { name: w.e.name, club: w.e.club, time: w.time, ev: ev.num }; announce(`Winner of Event ${ev.num}, ${ev.group.name} ${evName(ev.st, ev.n)}: ${w.e.name} (${w.e.club}), ${fmtT(w.time)} — 9 points!`); }
  meetBoard(ev);
  return all;
}
function meetBoard(ev) {
  const c = board.canvas, g = c.getContext("2d"); g.fillStyle = "#0b1a3a"; g.fillRect(0, 0, 512, 340); g.textAlign = "left";
  g.fillStyle = "#ffd23a"; g.font = "bold 24px Trebuchet MS"; g.fillText(`EVENT ${ev.num} RESULTS`, 16, 32);
  g.font = "bold 20px Trebuchet MS";
  (ev.results || []).slice(0, 6).forEach((x, i) => { const y = 64 + i * 30; g.fillStyle = x.e.me ? "#ff9a5a" : "#e8f4ff"; g.fillText(`${i + 1}. ${x.e.name.toUpperCase().slice(0, 16)} ${x.e.club}`, 16, y); g.textAlign = "right"; g.fillText(fmtT(x.time) + "  " + ([9, 7, 6, 5, 4, 3][i]) + "pt", 496, y); g.textAlign = "left"; });
  const teams = Object.entries(MEET.teamPts).sort((a, b) => b[1] - a[1]).slice(0, 3); g.fillStyle = "#22e4ff"; g.fillText("TEAMS: " + teams.map(([k, v]) => k + " " + v).join("  "), 16, 320);
  board.tex.needsUpdate = true;
}
const _oldMeetHUD = meetHUD;
meetHUD = function (ev, nextMine) {
  const M2 = MEET;
  $("mtTop").innerHTML = `<b>${M2.name}</b> · ${M2.ep === "racing" ? "🏊 Racing heat " + ((M2.sim && M2.sim.hn) || 1) + "/" + ev.heats.length : M2.ep === "between" ? "🔁 Next heat" : M2.ep === "results" ? "🏁 Results" : "📢 Calls"}: Event ${ev.num} — ${ev.group.name} ${evName(ev.st, ev.n)}${ev.mine ? " ⭐ YOURS" : ""} <button id="mtSpeed" style="padding:2px 8px">⏩ ${M2.speed}×</button>`;
  $("mtSpeed").onclick = () => { M2.speed = M2.speed >= 8 ? 1 : M2.speed * 2; };
  const p = meetMe.g.position;
  const near = !M2.checked && Math.hypot(p.x - SPOTS.checkin[0], p.z - SPOTS.checkin[2]) < 4 ? "Walk up to the table to check in" : nearSpot("snack") ? "Space: 🍌 buy a snack" : nearSpot("warm", 4) ? "Space: 🌊 warm-up lap" : nearSpot("board") ? "Space: 📋 heat sheet & points" : M2.nearGossip ? "E: 👂 listen in" : nearSpot("marshal", 3) ? "✅ Marshalling area" : atBlocks() ? "✅ Behind the blocks" : "";
  const nm = !M2.checked ? `<span class='hot'>1️⃣ Check in first at ✍️ CHECK-IN (by the entrance)!</span>` : nextMine ? `Your next: <b>Event ${nextMine.num}</b> (${evName(nextMine.st, nextMine.n)}, heat ${nextMine.heat}, lane ${nextMine.lane}) — ${nextMine.num === ev.num ? "<span class='hot'>NOW! Go to marshalling!</span>" : "in " + (nextMine.num - ev.num) + " event" + (nextMine.num - ev.num > 1 ? "s" : "")}` : "No more events for you — enjoy the meet!";
  $("mtNext").innerHTML = nm + (near ? `<br><span class="hint">${near}</span>` : "");
  const arrowTo = !M2.checked ? SPOTS.checkin : nextMine && nextMine.num - ev.num <= 1 ? SPOTS.marshal : null; $("mtArrow").style.display = arrowTo ? "" : "none";
  if (arrowTo) { const a = Math.atan2(arrowTo[0] - p.x, arrowTo[2] - p.z); $("mtArrow").style.transform = `rotate(${-a * 180 / Math.PI + 180}deg)`; }
};
const _oldMeetInput = meetInput;
meetInput = function (a) { if (a === "act" && MEET && MEET.nearGossip && !nearSpot("snack") && !nearSpot("board") && !nearSpot("warm", 4)) { listenIn(); return; } _oldMeetInput(a); };
openHeatSheet = function () {
  const M2 = MEET, G = M2.G;
  const indiv = Object.entries(M2.pts).filter(([k, v]) => v.group === G.id).sort((a, b) => b[1].pts - a[1].pts).slice(0, 8);
  const teams = Object.entries(M2.teamPts).sort((a, b) => b[1] - a[1]);
  $("heatList").innerHTML = `<div class="row" style="align-items:flex-start;gap:10px;flex-wrap:wrap"><div style="flex:2;min-width:260px">` + M2.program.map((e, i) => `<div class="hs ${e.mine ? "mine" : ""} ${i < M2.cur ? "done" : ""} ${i === M2.cur ? "now" : ""}"><b>${e.num}</b><span>${e.group.name} ${e.sexWord || "Mixed"} ${evName(e.st, e.n)} · ${e.heats.length} heat${e.heats.length > 1 ? "s" : ""}${e.results ? " · 🥇 " + e.results[0].e.name + " " + e.results[0].e.club : ""}</span><span>${e.mine ? "⭐ YOU · H" + e.heat + " L" + e.lane : ""}${e.noShow ? " · ❌" : ""}${i === M2.cur ? " ◀" : ""}</span></div>`).join("") +
    `</div><div style="flex:1;min-width:200px"><h3>🏅 ${G.name} high point</h3>${indiv.map(([k, v], i) => `<div class="hs ${k === "you" ? "mine" : ""}"><b>${i + 1}</b><span>${v.name} ${v.club}</span><span>${v.pts}</span></div>`).join("") || "<p>No points yet</p>"}
     <h3>🏆 Team scores</h3>${teams.map(([k, v], i) => `<div class="hs ${k === myClub().code ? "mine" : ""}"><b>${i + 1}</b><span>${clubOf(k).logo} ${clubOf(k).name}</span><span>${v}</span></div>`).join("")}</div></div>`;
  $("heatOv").classList.add("on");
};

// ---------------- your race in the meet: a real 8-lane heat ----------------
startMeetRace = function (ev) {
  clearHeatSim();
  const M2 = MEET, S = sea(); leaveMeetWorld();
  const heat = ev.heats[ev.myHeat], field = heat.filter(e => !e.me).map(e => ({ id: e.id, name: e.name, team: e.club, look: lookOf(e), lane: e.lane, seed: e.entry, pace: (ev.n * 25) / Math.max(5, e.entry - 1.2), pers: e.pers || "steady", story: e.story }));
  const me = heat.find(e => e.me);
  const def = { kind: "pool", seasonMeet: true, ageK: AGE_K * M2.G.pace / 1.7, laps: evLaps(ev.st, ev.n), title: `Event ${ev.num} · Heat ${ev.heat} · ${M2.G.name} ${evName(ev.st, ev.n)}`, field, myLane: me.lane, mySeed: me.entry, myTeam: myClub().code, meet: 0, id: "sea_" + M2.G.id + ev.st + ev.n, night: M2.final, ev };
  beginRace(def);
  // the announcer introduces every lane
  const intro = [{ lane: me.lane, name: meName(), team: myClub().name }].concat(field.map(f => ({ lane: f.lane, name: f.name, team: clubOf(f.team).name }))).sort((a, b) => a.lane - b.lane);
  intro.forEach((x, i) => setTimeout(() => { if (state === "race") announce(`Lane ${x.lane + 1}: ${x.name}, ${x.team}!`); }, simMode ? 0 : i * 750));
  clearPeople(); fillStands(M2.clubs, meName());
};
seasonAfterRace = function (def, place, order) {
  const M2 = MEET; if (!M2) return; const me = order.find(e => e.isMe), ev = def.ev;
  const all = finishEvent(ev, { time: me && me.time, dq: me && me.dq });
  const evPlace = me && me.time != null && !me.dq ? all.findIndex(x => x.e.me) + 1 : null;
  M2.results.push({ ev, place: evPlace, heatPlace: place }); M2.story.push({ ev: ev.num, place: evPlace, won: evPlace === 1, dq: !!(me && me.dq) });
  $("resCoins").textContent += evPlace ? `  ·  Event place (all heats): ${ord(evPlace)}` + ((M2.ptsTable || [9, 7, 6, 5, 4, 3, 2, 1])[evPlace - 1] ? ` — ${(M2.ptsTable || [9, 7, 6, 5, 4, 3, 2, 1])[evPlace - 1] * (ev.relay ? 2 : 1)} points` : "") : "";
  $("resNext").style.display = ""; $("resNext").textContent = "↩ Back to the meet";
  $("resNext").onclick = () => { M2.phase = "walk"; M2.ep = "results"; M2.et = 0; enterMeetWorld(false); };
  $("resRetry").style.display = "none"; $("resMenu").style.display = "none";
};

// ---------------- awards ceremony on the podium ----------------
function awards() { clearHeatSim();
  const M2 = MEET, S = sea(), G = M2.G; M2.phase = "awards";
  const indiv = Object.entries(M2.pts).filter(([k, v]) => v.group === G.id).sort((a, b) => b[1].pts - a[1].pts);
  const teams = Object.entries(M2.teamPts).sort((a, b) => b[1] - a[1]);
  const top3 = indiv.slice(0, 3);
  // podium
  const pod = new THREE.Group(); meet2G.add(pod); pod.position.set(-4, 0.15, -9.5);
  [[0, 1.0, 0xffd23a], [-1.6, 0.7, 0xd8d8e8], [1.6, 0.45, 0xd8955a]].forEach(([x, h, c], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.3), toon(c)); b.position.set(x, h / 2, 0); pod.add(b);
    const who = top3[i]; if (!who) return; const isMe = who[0] === "you", gen = SWIM_POOL.find(g => g.id === who[0]);
    const m = addModel(isMe ? myLook() : gen ? lookOf(gen) : rivalLook(who[0], RIVALS[who[0]] ? RIVALS[who[0]].cap : 0xffffff)); m.g.position.set(pod.position.x + x, 0.15 + h, pod.position.z); m.g.rotation.y = Math.PI; M2.podium = (M2.podium || []).concat(m); });
  if (meetMe) meetMe.g.position.set(top3.some(t => t[0] === "you") ? 99 : -9, 0.15, -12);
  if (top3.some(t => t[0] === "you")) meetMe.g.visible = false;
  crowd.hype = 1; PEOPLE.wave = -3; try { SFX.fanfare(); SFX.cheer(); } catch (e) {}
  announce(`Awards! ${G.name} high point: ${top3.map((t, i) => `${["🥇", "🥈", "🥉"][i]} ${t[1].name} (${t[1].club}) ${t[1].pts}`).join(", ")} · Team champions: ${clubOf(teams[0][0]).name} with ${teams[0][1]} points!`);
  M2.awardsCam = [pod.position.x, pod.position.z];
  const finish = () => { if (MEET && MEET.phase === "awards") { MEET.phase = "done"; MEET.pts.you = MEET.pts.you || { name: meName(), club: myClub().code, group: G.id, pts: 0 }; endMeet(); } };
  if (simMode) finish(); else setTimeout(finish, 6500);
}
endMeet = function () {
  const M2 = MEET, S = sea(); if (!M2) return; const G = M2.G;
  const indiv = Object.entries(M2.pts).filter(([k, v]) => v.group === G.id).sort((a, b) => b[1].pts - a[1].pts);
  const teams = Object.entries(M2.teamPts).sort((a, b) => b[1] - a[1]);
  const won = indiv[0] && indiv[0][0] === "you";
  let trophy = null;
  if (won) { const tier = M2.final ? (S.season >= 3 ? "grand" : "gold") : S.season >= 2 ? "silver" : "bronze"; trophy = { name: (M2.final ? "🏆 " : "") + M2.name + " — " + G.name + " High Point", tier, season: S.season, age: S.age }; S.trophies.push(trophy); S.meetsWon++; save.coins += M2.final ? 150 : 60; }
  if (teams[0] && teams[0][0] === myClub().code) save.coins += 40;
  persist(); leaveMeetWorld(); clearModels(); clearPeople(); fillStands(null); state = "menu"; $("announce").classList.remove("on");
  const myPos = indiv.findIndex(t => t[0] === "you") + 1;
  funScreen("🏁 " + M2.name + " results", `<div class="panel" style="padding:16px;text-align:center">${trophy ? `<img src="art/${TROPHY_ART[trophy.tier]}.webp" alt="" data-fb="🏆" style="width:130px;height:130px;object-fit:contain"><h2>You won the ${G.name} high-point award! 🎉</h2><p style="font-weight:800">${trophy.name} trophy goes on your shelf · 🪙 +${M2.final ? 150 : 60}</p>` : `<h2>Meet finished!</h2><p style="font-weight:700">${indiv[0] ? indiv[0][1].name + " (" + indiv[0][1].club + ")" : "Nobody"} won the ${G.name} high-point award. You were ${myPos ? ord(myPos) : "not placed"}.</p>`}
    <div class="row" style="justify-content:center;align-items:flex-start;gap:16px;flex-wrap:wrap"><div class="jtable" style="min-width:240px"><h3>🏅 ${G.name} high point</h3>${indiv.slice(0, 8).map(([k, v], i) => `<div class="${k === "you" ? "me" : ""}"><span>${i + 1}. ${v.name} <small>${v.club}</small></span><b>${v.pts}</b></div>`).join("")}</div>
    <div class="jtable" style="min-width:240px"><h3>🏆 Team scores</h3>${teams.map(([k, v], i) => `<div class="${k === myClub().code ? "me" : ""}"><span>${i + 1}. ${clubOf(k).logo} ${clubOf(k).name}</span><b>${v}</b></div>`).join("")}</div></div>
    <p style="font-weight:700;color:var(--soft)">${M2.results.map(r => `Event ${r.ev.num}: ${r.noShow ? "❌ no show" : r.place ? ord(r.place) : "DQ/DNF"}`).join(" · ")}</p>
    <button class="big" id="meetHome">🏠 Go home</button></div>`, "bgMeet");
  if (trophy) confettiDom2();
  $("meetHome").onclick = () => { MEET = null; endDay("meet"); };
};
$("gossip").addEventListener("pointerdown", e => { e.preventDefault(); listenIn(); });
fillStands(null);

// skip ahead / leave, for the new meet loop
$("mtSkip").onclick = () => { const M2 = MEET; if (!M2 || M2.phase !== "walk") return; clearHeatSim(); const nm = nearestMine(); if (!nm) { toast("No more events for you — enjoy the meet!"); return; }
  while (M2.program[M2.cur].num < nm.num) { finishEvent(M2.program[M2.cur], null); M2.cur++; } M2.ep = "calls"; M2.et = 0;
  // walk past the check-in table if you haven't been, then straight to the blocks
  const p = meetMe.g.position; if (!M2.checked) { p.set(SPOTS.checkin[0], p.y, SPOTS.checkin[2] - 1.2); checkIn(); $("seaMsg").classList.remove("on"); toast("✍️ Checked in on the way!"); }
  p.set(SPOTS.marshal[0], p.y, SPOTS.marshal[2]); M2.phase = "race"; M2.pos = [p.x, p.z]; marshalCheck(nm); };
$("mtHome").onclick = () => { const M2 = MEET; if (!M2) return; clearHeatSim(); for (const e of M2.program.slice(M2.cur)) { if (e.mine) { e.noShow = true; M2.results.push({ ev: e, noShow: true }); } else finishEvent(e, null); } M2.cur = M2.program.length; endMeet(); };
