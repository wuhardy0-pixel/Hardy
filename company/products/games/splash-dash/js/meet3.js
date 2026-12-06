// Real season meets:
// - your club has a ROSTER of teammates (ages 7–16, girls and boys) who age with you, swim their own events and score for the team;
//   one is your best friend, one a friendly rival on your own team
// - DUAL MEETS most weeks (your club vs one club, 3 swimmers per team per event, 5-3-1 scoring, "HOME 212 – AWAY 198"),
//   an invitational and the championships at the end (many clubs, heats, 9-7-6-5-4-3-2-1)
// - full programs: every age group × girls and boys × the age group's strokes and distances (40+ events)
// - events away from your age group are run quickly (results flash on the board) so the meet stays fast; watch-all is an option
// - season standings (dual-meet wins and losses) and a team page with everybody's best times
const MEET_TYPES = { 1: "dual", 4: "dual", 8: "invitational", 11: "dual", 14: "champs" };
const meetType = day => MEET_TYPES[day] || "dual";
// names that match girls/boys events, the same for each swimmer every time
const GIRL_NAMES = ["Ava", "Maya", "Zoe", "Isla", "Ruby", "Lila", "Aria", "Mila", "Nia", "Ivy", "Hana", "Emi", "Tess", "Lena", "Ada", "Yuki", "Ines", "Rosa", "Cleo", "Priya", "Sofia", "Zara", "Elsa", "Iris", "Nora", "Luna", "Mia", "Pippa", "Amara", "Leah", "Ella"];
const BOY_NAMES = ["Leo", "Noah", "Eli", "Kai", "Omar", "Finn", "Jude", "Theo", "Arlo", "Sami", "Luca", "Rafa", "Ezra", "Milo", "Kofi", "Dev", "Oli", "Amir", "Jin", "Max", "Ben", "Ade", "Sam", "Kian", "Ollie", "Otto", "Felix", "Dex", "Tomo", "Mateo", "Hugo"];
function fixName(p) { if (!p || p.me || p.story || !p.name) return p; const [first, ...rest] = p.name.split(" "), girl = (p.sex || (p.lashes ? "F" : "M")) === "F", L = girl ? GIRL_NAMES : BOY_NAMES;
  if (!L.includes(first)) p.name = L[strHash(p.id + "n") % L.length] + " " + (rest.join(" ") || LAST[strHash(p.id) % LAST.length]); return p; }
{ const _sp = swimmerPool; swimmerPool = function () { const P = _sp(); if (!P._named) { P.forEach(fixName); P._named = true; } return P; }; }
const sexOf = p => p.sex || (p.lashes ? "F" : "M");
const mySex = () => { const S = sea(); return S.sex || (save.lashes ? "F" : "M"); };
// ---------- your teammates ----------
function myRoster() {
  const S = sea(), code = myClub().code;
  if (S.roster && S.rosterClub === code && S.roster.length >= 44) { if (!S.rosterNamed) { S.roster.forEach(fixName); S.rosterNamed = true; persist(); } return S.roster; }
  const r = rng((S.poolSeed || 7) * 31 + 77), roster = [], me0 = S.age - (S.season - 1), sx = mySex();
  for (let i = 0; i < 44; i++) {   // about 4 per age group and sex, enough for relays
    const sex = i % 2 ? "M" : "F", age0 = 6 + (i % 11);
    roster.push({ id: "t" + i, name: FIRST[(r() * FIRST.length) | 0] + " " + LAST[(r() * LAST.length) | 0], age0, sex, lashes: sex === "F", club: code, skin: (r() * 6) | 0, hair: (r() * 6) | 0, head: ["knight", "rogue", "mage"][(r() * 3) | 0], skill: 0.92 + r() * 0.12, pers: ["steady", "rocket", "closer", "turner"][(r() * 4) | 0] });
  }
  // best friend and friendly team rival: your age, your events
  Object.assign(roster[0], { age0: me0, sex: sx, lashes: sx === "F", bf: true, skill: 0.97, name: (sx === "F" ? "Maya" : "Leo") + " " + LAST[(r() * LAST.length) | 0] });
  Object.assign(roster[1], { age0: me0, sex: sx, lashes: sx === "F", rival: true, skill: 1.03, name: (sx === "F" ? "Zara" : "Kai") + " " + LAST[(r() * LAST.length) | 0] });
  roster.forEach(fixName); S.roster = roster; S.rosterClub = code; S.teamBest = S.teamBest || {}; persist(); return roster;
}
// every other club has a full squad too (the same kids every time, seeded by your save) so dual meets are close
const CLUB_SQUADS = {};
function clubSquad(code) {
  const S = sea(), key = code + ":" + (S.poolSeed || 7); if (CLUB_SQUADS[key]) return CLUB_SQUADS[key];
  const r = rng(strHash(key)), out = [];
  for (let i = 0; i < 30; i++) { const sex = i % 2 ? "M" : "F"; out.push({ id: code + "_" + i, name: FIRST[(r() * FIRST.length) | 0] + " " + LAST[(r() * LAST.length) | 0], age0: 6 + (i % 11), sex, lashes: sex === "F", club: code, skin: (r() * 6) | 0, hair: (r() * 6) | 0, head: ["knight", "rogue", "mage"][(r() * 3) | 0], skill: 0.92 + r() * 0.12, pers: ["steady", "rocket", "closer", "wild", "turner"][(r() * 5) | 0] }); }
  out.forEach(fixName); return CLUB_SQUADS[key] = out;
}
const bestFriend = () => myRoster().find(t => t.bf), teamRival = () => myRoster().find(t => t.rival);
function dualOpponent(S) { const i = [1, 4, 8, 11, 14].indexOf(S.day); return CLUBS[(S.season * 3 + i * 2) % CLUBS.length]; }
// ---------- the program ----------
startMeet = function () {
  const S = sea(), G = groupOf(S.age), type = meetType(S.day), final = type === "champs", big = type !== "dual", k = S.season * 5 + S.day, r = rng(k * 7919 + (S.poolSeed || 1));
  const roster = myRoster(), sx = mySex();
  const clubs = type === "dual" ? [myClub(), dualOpponent(S)] : [myClub(), ...CLUBS.slice().sort(() => r() - 0.5).slice(0, final ? 10 : 6)];
  const pool = swimmerPool().concat(roster, ...clubs.filter(c => c.code !== myClub().code).map(c => clubSquad(c.code)));
  const codes = new Set(clubs.map(c => c.code)), mine = myEvents(G, k), cap = type === "dual" ? 3 : 2, counts = {};
  const evs = [], maxE = Math.max(...AGE_GROUPS.map(g => g.events.length));
  for (let s = 0; s < maxE; s++) for (const g of AGE_GROUPS) { const e = g.events[s]; if (e) for (const sex of ["F", "M"]) evs.push({ g, sex, st: e[0], n: e[1] }); }
  const program = [];
  for (const E of evs) {
    const isMine = E.g === G && E.sex === sx && mine.some(m => m.st === E.st && m.n === E.n);
    let ents = [];
    for (const c of clubs) {
      const team = pool.filter(p => p.club === c.code && groupOf(ageNow(p)) === E.g && sexOf(p) === E.sex && (counts[p.id] || 0) < 4)
        .map(p => ({ ...p, age: ageNow(p), entry: entryTime(p, E.st, E.n, E.g.pace) * (0.97 + r() * 0.06) })).sort((a, b) => a.entry - b.entry);
      const slots = c.code === myClub().code && isMine ? cap - 1 : cap;
      for (const p of team.slice(0, slots)) { counts[p.id] = (counts[p.id] || 0) + 1; ents.push(p); }
    }
    if (big && E.g === G && E.sex === sx) { const story = Object.keys(RIVALS).filter(id => r() < 0.15).slice(0, 1).map(storyRivalEntry); ents = ents.concat(story); }
    if (isMine) ents.push({ id: "you", name: meName(), club: myClub().code, me: true, entry: myEntryTime(E.st, E.n, G), age: S.age, sex: sx });
    if (ents.length < 2 && !isMine) continue;
    ents.sort((a, b) => a.entry - b.entry); const nH = Math.max(1, Math.ceil(ents.length / 8)), size = Math.ceil(ents.length / nH), heats = [];
    for (let i = 0; i < ents.length; i += size) heats.push(ents.slice(i, i + size)); heats.reverse();
    heats.forEach(h => h.sort((a, b) => a.entry - b.entry).forEach((e, i) => { e.lane = LANE_ORDER[i]; }));
    const myHeat = isMine ? heats.findIndex(h => h.some(e => e.me)) : -1, num = program.length + 1, sexWord = E.sex === "F" ? "Girls" : "Boys";
    program.push({ num, group: E.g, sex: E.sex, sexWord, st: E.st, n: E.n, mine: isMine, heats, myHeat, heat: myHeat + 1, lane: isMine ? heats[myHeat].find(e => e.me).lane + 1 : 0, name: `Event ${num} · ${E.g.name} ${sexWord} ${evName(E.st, E.n)}` });
  }
  // relays: medley relays open the meet, free relays close it
  const relays = buildRelays(clubs, pool, G, sx, r, type), allEv = [...relays.filter(e => e.st === "mrelay"), ...program, ...relays.filter(e => e.st === "frelay")];
  allEv.forEach((e, i) => { e.num = i + 1; e.name = `Event ${e.num} · ${e.group.name} ${e.sexWord} ${evName(e.st, e.n)}`; }); program.length = 0; program.push(...allEv);
  const name = type === "champs" ? meetNameFor(S.season, S.day) : type === "dual" ? `${myClub().code} vs ${clubs[1].code} Dual Meet` : meetNameFor(S.season, S.day) + " Invitational";
  MEET = { name, type, final, big, G, program, clubs, cur: 0, phase: "walk", ep: "calls", et: 0, t: 0, speed: 2, checked: false, calls: {}, pts: {}, teamPts: {}, food: [], warm: 0, reminded: {}, results: [], noShows: 0, sim: null, lines: new Set(), lastWinner: null, story: [],
    ptsTable: type === "dual" ? [5, 3, 1] : [9, 7, 6, 5, 4, 3, 2, 1], home: myClub().code, away: type === "dual" ? clubs[1].code : null, quick: true };
  for (const c of clubs) MEET.teamPts[c.code] = 0;
  enterMeetWorld(true);
  const mineL = program.filter(e => e.mine).map(e => "Event " + e.num + " – " + evName(e.st, e.n)).join(", ");
  msgBox("🏊 " + MEET.name, (type === "dual" ? `<b>${myClub().name}</b> vs <b>${clubs[1].logo} ${clubs[1].name}</b> — every event scores <b>5-3-1</b> for the team. ` : `<b>${clubs.length} clubs</b> are here. `) +
    `${program.length} events today. First, walk to the <b>✍️ CHECK-IN table</b> — swimmers who don't check in are scratched! Your events (${G.name} ${sx === "F" ? "Girls" : "Boys"}): <b>${mineL || "none — enjoy the meet!"}</b>.`);
};
// ---------- keep it fast: events away from your age group are run quickly (results flash on the board) ----------
{ const _um3 = updateMeet; updateMeet = function (dt) {
    const M2 = MEET;
    if (M2 && M2.phase === "walk" && M2.ep === "calls" && M2.quick && M2.program) { const ev = M2.program[M2.cur];
      if (ev && !ev.mine && (ev.group !== M2.G || ev.sex !== mySex()) && M2.et > 1.2) { finishEvent(ev, null); M2.ep = "results"; M2.et = 3.6; } }
    // in your own age group you watch the fastest heat; earlier heats are swum without drawing
    if (M2 && M2.phase === "walk" && M2.ep === "racing" && M2.quick && M2.sim) { const ev = M2.program[M2.cur], last = ev.heats.length - 1;
      if (!ev.mine && M2.sim.hn - 1 < last) { clearHeatSim(); M2.hi = last; startHeatSim(ev, ev.heats[last], last + 1); } }
    return _um3(dt); }; }
// ---------- scores on the HUD and the board ticker ----------
{ const _mh = meetHUD; meetHUD = function (ev, nm) { _mh(ev, nm); const M2 = MEET; if (!M2 || !M2.program) return; const top = $("mtTop");
    const sc = M2.type === "dual" ? `<b style="margin-left:8px">🏆 ${M2.home} ${M2.teamPts[M2.home] || 0} – ${M2.teamPts[M2.away] || 0} ${M2.away}</b>` : "";
    const q = `<button id="mtQuick" style="padding:2px 8px;margin-left:6px">${M2.quick ? "⚡ quick" : "👀 watch all"}</button>`;
    if (top && !top.querySelector("#mtQuick")) { top.insertAdjacentHTML("beforeend", q + sc); $("mtQuick").onclick = () => { M2.quick = !M2.quick; }; } }; }
if (typeof tickerText === "function") { const _tt = tickerText; tickerText = function () { const M2 = typeof MEET !== "undefined" && MEET; const t = _tt(); return M2 && M2.type === "dual" && state === "meet" ? `DUAL MEET  ${M2.home} ${M2.teamPts[M2.home] || 0} – ${M2.teamPts[M2.away] || 0} ${M2.away}   ★ ` + t : t; }; }
// ---------- teammates: best times, cheering from behind the blocks, high-fives ----------
{ const _fe = finishEvent; finishEvent = function (ev, myResult) { const all = _fe(ev, myResult); const S = sea(); S.teamBest = S.teamBest || {};
    for (const x of all || []) { if (x.e.club !== myClub().code || x.e.me) continue; const k = ev.st + ":" + ev.n, b = S.teamBest[x.e.id] || (S.teamBest[x.e.id] = {}); if (!b[k] || x.time < b[k]) b[k] = +x.time.toFixed(2); }
    return all; }; }
{ const _smr3 = startMeetRace; startMeetRace = function (ev) { _smr3(ev); if (state !== "race" || !race) return; const S = sea(), lane = (ev.lane || 4) - 1, bf = bestFriend();
    for (let k = 0; k < 3; k++) { const p = addPerson({ x: laneX(lane) + (k - 1) * 0.9, y: 0.15, z: -3.2 - (k % 2) * 0.6, ry: 0, kid: true, pose: "cheer", shirt: myClub().c1 }); if (k === 1) signFor(p, "GO " + meName().toUpperCase() + "!", hex(myClub().c1)); }
    if (bf && !simMode) setTimeout(() => toast(`📣 ${bf.name.split(" ")[0]}: “Go ${meName()}! You've got this!” 💪`), 1200); }; }
{ const _sar3 = seasonAfterRace; seasonAfterRace = function (def, place, order) { const r = _sar3(def, place, order); const bf = bestFriend(), rv = teamRival(); if (bf && def && def.seasonMeet && !simMode) setTimeout(() => toast(place === 1 ? `🙌 High-five from ${bf.name.split(" ")[0]}! ${rv ? rv.name.split(" ")[0] + ": “Next time I'm getting you!” 😄" : ""}` : `🙌 ${bf.name.split(" ")[0]} gives you a high-five — great swim!`), 2600); return r; }; }
if (typeof deckChat === "function") { const _dc = deckChat; deckChat = function (n) { const bf = bestFriend(), rv = teamRival(); if (Math.random() < 0.25 && bf) return pick([`${bf.name.split(" ")[0]}: Good luck, ${meName()}! 🍀`, `${rv ? rv.name.split(" ")[0] : "Kai"}: Race you in the ${pick(["fly", "free", "back"])}! 😄`, `Go ${myClub().code}! We're winning! 💪`]); return _dc(n); }; }
// ---------- results: dual meet winner, season standings ----------
function updateStandings(M2) {
  const S = sea(); S.standings = S.standings || {}; const st = code => S.standings[code] || (S.standings[code] = { w: 0, l: 0 });
  if (M2.type !== "dual" || M2.counted) return; M2.counted = true;
  const h = M2.teamPts[M2.home] || 0, a = M2.teamPts[M2.away] || 0; (h >= a ? st(M2.home) : st(M2.away)).w++; (h >= a ? st(M2.away) : st(M2.home)).l++;
  const others = CLUBS.filter(c => c.code !== M2.away).map(c => c.code).sort(() => Math.random() - 0.5);
  for (let i = 0; i + 1 < others.length; i += 2) { const win = Math.random() < 0.5 ? others[i] : others[i + 1], lose = win === others[i] ? others[i + 1] : others[i]; st(win).w++; st(lose).l++; }
  persist();
}
function standingsHTML() { const S = sea(), rows = Object.entries(S.standings || {}).sort((a, b) => (b[1].w - b[1].l) - (a[1].w - a[1].l) || b[1].w - a[1].w);
  if (!rows.length) return ""; return `<h3>📊 Season standings (dual meets)</h3><div class="jtable" style="max-width:380px;margin:0 auto">${rows.map(([c, r], i) => `<div class="${c === myClub().code ? "me" : ""}"><span>${i + 1}. ${clubOf(c).logo} ${clubOf(c).name}</span><b>${r.w}–${r.l}</b></div>`).join("")}</div>`; }
{ const _em3 = endMeet; endMeet = function () { const M2 = MEET; if (M2) updateStandings(M2); _em3(); if (!M2 || !M2.program) return; const body = $("funBody"), panel = body && body.querySelector(".panel"); if (!panel) return;
    if (M2.type === "dual") { const h = M2.teamPts[M2.home] || 0, a = M2.teamPts[M2.away] || 0, win = h >= a;
      panel.insertAdjacentHTML("afterbegin", `<div style="font-size:26px;font-weight:900;margin-bottom:8px">${win ? "🎉 " + myClub().name + " WINS!" : "😮 " + clubOf(M2.away).name + " wins this time"}<br><span style="font-size:34px">${M2.home} ${h} – ${a} ${M2.away}</span></div>`); }
    const btn = $("meetHome"); if (btn) btn.insertAdjacentHTML("beforebegin", standingsHTML()); }; }
// ---------- team page ----------
function teamPage() {
  const S = sea(), R = myRoster(), best = S.teamBest || {};
  const rows = R.slice().sort((a, b) => ageNow(a) - ageNow(b)).map(t => { const b = best[t.id] || {}, bt = Object.entries(b).filter(([k]) => k.includes(":")).slice(0, 3).map(([k, v]) => { const [st, n] = k.split(":"); return `${evName(st, +n)} ${fmtT(v)}`; }).join(" · ");
    return `<div class="row panel" style="padding:6px 10px;margin:4px 0;gap:10px;font-weight:700;${t.bf || t.rival ? "outline:2px solid var(--accent)" : ""}"><span style="width:34px;height:34px;border-radius:50%;background:${hex(myClub().c1)};color:#fff;display:inline-flex;align-items:center;justify-content:center">${t.name.split(" ").map(w => w[0]).join("")}</span><span style="flex:1">${t.name} ${t.sex === "F" ? "👧" : "👦"} ${ageNow(t)} · ${groupOf(ageNow(t)).name}${t.bf ? " · ⭐ best friend" : t.rival ? " · 🔥 team rival" : ""}</span><small>${bt || "no times yet"}</small></div>`; }).join("");
  funScreen(`🏊 ${myClub().logo} ${myClub().name}`, `<div class="panel" style="padding:10px 14px;margin-bottom:8px;font-weight:700">Your teammates come to every meet, swim their own events and score for the team. You swim in ${groupOf(S.age).name} ${mySex() === "F" ? "Girls" : "Boys"}.</div>${rows}<div style="text-align:center;margin-top:10px">${standingsHTML()}</div>`, "bgMeet");
}
if (typeof computerMenu === "function") { const _cm3 = computerMenu; computerMenu = function () { _cm3(); const row = document.querySelector("#seaMsgB .row"); if (!row) return; const b = document.createElement("button"); b.className = "big"; b.textContent = "🏊 My team"; b.onclick = () => { $("seaMsg").classList.remove("on"); houseReturn = true; leaveHouse(); state = "menu"; teamPage(); }; row.prepend(b); }; }
{ const _rh3 = renderHome; renderHome = function () { _rh3(); const S = sea(); if (!S.started || state === "house") return; const tiles = document.querySelector("#funBody .tiles"); if (!tiles) return; const b = document.createElement("button"); b.className = "tile panel"; b.innerHTML = `<span class="e">🏊</span><b>My team</b><span>Teammates, best times, standings</span>`; b.onclick = () => teamPage(); tiles.appendChild(b); }; }
// girls or boys events: part of season setup
if (typeof setupRows === "function") { const _sr = setupRows; setupRows = function (S) { return `<p style="font-weight:800;margin:10px 0 4px">I swim in</p><div class="row" style="justify-content:center;gap:6px"><button data-sx="F" style="font-size:16px;padding:8px 12px;${mySex() === "F" ? "outline:3px solid var(--accent)" : ""}">👧 Girls events</button><button data-sx="M" style="font-size:16px;padding:8px 12px;${mySex() === "M" ? "outline:3px solid var(--accent)" : ""}">👦 Boys events</button></div>` + _sr(S); };
  const _ws = wireSetup; wireSetup = function (root, S) { _ws(root, S); root.querySelectorAll("[data-sx]").forEach(b => b.onclick = () => { S.sex = b.dataset.sx; S.roster = null; persist(); root.querySelectorAll("[data-sx]").forEach(x => x.style.outline = x === b ? "3px solid var(--accent)" : ""); }); }; }
// the calendar shows what kind of meet each one is
{ const _ql = typeof qmList === "function" ? qmList : null; if (_ql) qmList = function () { _ql(); document.querySelectorAll("#seaMsgB [data-qm]").forEach(b => { const d = +b.dataset.qm, t = meetType(d); b.insertAdjacentHTML("beforebegin", `<small style="margin-right:6px">${t === "dual" ? "⚔️ dual vs " + dualOpponent(Object.assign({}, sea(), { day: d })).code : t === "champs" ? "🏆 championships" : "🎪 invitational"}</small>`); }); }; }
// ---------- relays ----------
const lookMember = m => m.me ? myLook() : lookOf(m);
{ const _lo = lookOf; lookOf = function (e) { return e && e.relay && e.members ? lookMember(e.members[0]) : _lo(e); }; }
const PERMS4 = (() => { const out = [], a = [0, 1, 2, 3], rec = (k) => { if (k === 4) { out.push(a.slice()); return; } for (let i = k; i < 4; i++) { [a[k], a[i]] = [a[i], a[k]]; rec(k + 1); [a[k], a[i]] = [a[i], a[k]]; } }; rec(0); return out; })();
function relayLegTime(m, stroke, LL, G) { return m.me ? myEntryTime(stroke, LL, G) * 0.98 : entryTime(m, stroke, LL, G.pace); }
// coach's order: the fastest medley order (best stroke per leg), free relay with the fastest swimmer anchoring
function coachOrder(members, kind, LL, G) {
  if (kind === "mrelay") { const ST = ["back", "breast", "fly", "free"]; let best = null, bt = 1e9;
    for (const p of PERMS4) { const t = p.reduce((a, mi, leg) => a + relayLegTime(members[mi], ST[leg], LL, G), 0); if (t < bt) { bt = t; best = p; } } return best.map(i => members[i]); }
  const s = members.slice().sort((a, b) => relayLegTime(a, "free", LL, G) - relayLegTime(b, "free", LL, G)); return [s[1], s[2], s[3], s[0]];
}
function relayTeamEntry(code, tag, members, kind, LL, G) {
  const ST = kind === "mrelay" ? ["back", "breast", "fly", "free"] : ["free", "free", "free", "free"];
  const entry = members.reduce((a, m, leg) => a + relayLegTime(m, ST[leg], LL, G), 0) - 0.4 * 3;
  return { id: code + "_" + kind + tag, name: code + " " + tag, club: code, relay: true, legLen: LL, kind, members, legNames: members.map(m => m.me ? meName() : m.name.split(" ")[0]), entry, me: members.some(m => m.me), skin: members[0].skin, head: members[0].head };
}
function buildRelays(clubs, pool, G, sx, r, type) {
  const out = [], mine = myClub().code;
  for (const g of AGE_GROUPS) for (const sex of ["F", "M"]) { const LL = g.id === "8U" || g.id === "9-10" ? 1 : 2;
    for (const kind of ["mrelay", "frelay"]) {
      const ents = [];
      for (const c of clubs) {
        let sw = pool.filter(p => p.club === c.code && groupOf(ageNow(p)) === g && sexOf(p) === sex).map(p => ({ ...p, age: ageNow(p) }));
        const withMe = c.code === mine && g === G && sex === sx;
        if (withMe) sw.push({ id: "you", name: meName(), club: mine, me: true, sex, skill: 1 });
        sw.sort((a, b) => relayLegTime(a, "free", LL, g) - relayLegTime(b, "free", LL, g));
        if (sw.length < 4) continue;
        let A = sw.slice(0, 4); if (withMe && !A.some(m => m.me)) A = [...sw.slice(0, 3), sw.find(m => m.me)];
        const rest = sw.filter(m => !A.includes(m));
        ents.push(relayTeamEntry(c.code, "A", coachOrder(A, kind, LL, g), kind, LL, g));
        if (type === "dual" && rest.length >= 4) ents.push(relayTeamEntry(c.code, "B", coachOrder(rest.slice(0, 4), kind, LL, g), kind, LL, g));
      }
      if (ents.length < 2) continue;
      ents.sort((a, b) => a.entry - b.entry); const nH = Math.max(1, Math.ceil(ents.length / 8)), size = Math.ceil(ents.length / nH), heats = [];
      for (let i = 0; i < ents.length; i += size) heats.push(ents.slice(i, i + size)); heats.reverse();
      heats.forEach(h => h.sort((a, b) => a.entry - b.entry).forEach((e, i) => { e.lane = LANE_ORDER[i]; }));
      const myHeat = heats.findIndex(h => h.some(e => e.me)), isMine = myHeat >= 0;
      out.push({ num: 0, group: g, sex, sexWord: sex === "F" ? "Girls" : "Boys", st: kind, n: 4 * LL, relay: true, legLen: LL, mine: isMine, heats, myHeat, heat: myHeat + 1, lane: isMine ? heats[myHeat].find(e => e.me).lane + 1 : 0 });
    } }
  return out;
}
// your relay: choose the order, then swim your leg while your teammates swim theirs
function relayOrder(ev, go) {
  const team = ev.heats[ev.myHeat].find(e => e.me), G = ev.group, ST = ev.st === "mrelay" ? ["back", "breast", "fly", "free"] : ["free", "free", "free", "free"];
  if (simMode) return go();
  const draw = () => {
    msgBox(`🤝 ${evName(ev.st, ev.n)} — your order`, `<div style="text-align:left;display:inline-block">${team.members.map((m, i) => `<div style="font-weight:800;margin:4px 0">${["1st", "2nd", "3rd", "4th"][i]} · ${ST_EMO[ST[i]]} ${STROKES[ST[i]].name}: <b>${m.me ? "You" : m.name}</b> <small>(~${fmtT(relayLegTime(m, ST[i], ev.legLen, G))})</small> ${i ? `<button data-up="${i}">⬆</button>` : ""}${i < 3 ? `<button data-dn="${i}">⬇</button>` : ""}</div>`).join("")}</div>
      <div class="row" style="justify-content:center;gap:8px;margin-top:8px"><button id="roCoach">⭐ Coach's order</button><button class="big" id="roGo">🏊 To the blocks!</button></div>`);
    const sw = (a, b) => { [team.members[a], team.members[b]] = [team.members[b], team.members[a]]; team.legNames = team.members.map(m => m.me ? meName() : m.name.split(" ")[0]); draw(); };
    document.querySelectorAll("[data-up]").forEach(b => b.onclick = () => sw(+b.dataset.up, +b.dataset.up - 1));
    document.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => sw(+b.dataset.dn, +b.dataset.dn + 1));
    $("roCoach").onclick = () => { team.members = coachOrder(team.members, ev.st, ev.legLen, G); team.legNames = team.members.map(m => m.me ? meName() : m.name.split(" ")[0]); draw(); };
    $("seaMsgOk").style.display = "none";
    $("roGo").onclick = () => { $("seaMsgOk").style.display = ""; $("seaMsg").classList.remove("on"); const ST2 = ST; team.entry = team.members.reduce((a, m, leg) => a + relayLegTime(m, ST2[leg], ev.legLen, G), 0) - 1.2; go(); };
  };
  draw();
}
function startRelayRace(ev) {
  clearHeatSim(); const M2 = MEET, G = ev.group; leaveMeetWorld();
  const heat = ev.heats[ev.myHeat], mine = heat.find(e => e.me), laps = evLaps(ev.st, ev.n), dist = laps.length * 25, mix = laps.reduce((a, s) => a + STROKE_PACE[s], 0) / laps.length;
  const pace = e => dist / Math.max(5, e.entry - 1.2), myLeg = mine.members.findIndex(m => m.me);
  const field = heat.filter(e => !e.me).map(e => ({ id: e.id, name: clubOf(e.club).name.split(" ")[0] + " " + e.name.split(" ")[1], team: e.club, looks: e.members.map(lookMember), names: e.legNames, lane: e.lane, pace: pace(e), seed: e.entry, pers: "steady" }));
  const def = { kind: "relay", seasonMeet: true, ageK: AGE_K * G.pace / 1.7, laps, legLen: ev.legLen, title: `Event ${ev.num} · ${G.name} ${ev.sexWord} ${evName(ev.st, ev.n)}`, field, myLane: mine.lane, myTeam: myClub().code, myLeg,
    relayMe: { looks: mine.members.map(lookMember), names: mine.legNames.map((n, i) => i === myLeg ? "You" : n), pace: pace(mine) / mix * DF().rival }, meet: 0, id: "sea_" + G.id + ev.st + ev.n, night: M2.final, ev, mySeed: mine.entry };
  beginRace(def);
  const intro = heat.slice().sort((a, b) => a.lane - b.lane);
  intro.forEach((x, i) => setTimeout(() => { if (state === "race") announce(`Lane ${x.lane + 1}: ${clubOf(x.club).name} ${x.name.split(" ")[1]} — ${x.legNames.join(", ")}!`); }, simMode ? 0 : i * 800));
  if (!simMode) setTimeout(() => toast(myLeg > 0 ? `🤝 You swim leg ${myLeg + 1} — tap when ${mine.legNames[myLeg - 1]} touches the wall!` : "🤝 You lead off — dive on the beep!"), 1500);
  clearPeople(); fillStands(M2.clubs, meName());
}
{ const _smrR = startMeetRace; startMeetRace = function (ev) { if (ev && ev.relay) return relayOrder(ev, () => startRelayRace(ev)); return _smrR(ev); }; }
window.__m3 = { myRoster, teamPage, meetType, dualOpponent };
