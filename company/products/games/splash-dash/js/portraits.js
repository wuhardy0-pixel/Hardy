// Portraits for every generated swimmer (shared pool, your teammates, every club's squad): 36 Gemini faces (girl/boy × 6 skin
// tones × 3 face styles) in art/faces_atlas.webp, all wearing a magenta cap that is recoloured to the swimmer's club colour, so the
// picture matches their 3D look. Used in race results, heat sheets, points tables, the team page and the end-of-meet tables.
// If a face is missing: an initials badge in team colours.
const FACES = { img: new Image(), ok: false, cache: {}, byId: null, byName: null };
FACES.img.onload = () => { FACES.ok = true; }; FACES.img.src = "art/faces_atlas.webp?v=1";
const HEADS3 = ["knight", "rogue", "mage"];
function allGenerated() {
  const out = []; try { if (typeof swimmerPool === "function") out.push(...swimmerPool()); if (typeof myRoster === "function" && sea().started) out.push(...myRoster());
    if (typeof clubSquad === "function") for (const c of CLUBS) out.push(...clubSquad(c.code)); } catch (e) {} return out;
}
function swimmerById(id) {
  if (!id || typeof id !== "string" || id === "you") return null;
  if (!FACES.byId || FACES.byIdSeed !== (sea().poolSeed || 0) + ":" + ((sea().roster || []).length)) { FACES.byId = {}; FACES.byName = {}; for (const p of allGenerated()) { FACES.byId[p.id] = p; FACES.byName[p.name] = p; } FACES.byIdSeed = (sea().poolSeed || 0) + ":" + ((sea().roster || []).length); }
  return FACES.byId[id] || null;
}
const swimmerByName = n => { swimmerById("_"); return FACES.byName[n] || null; };
const faceIndex = p => ((p.sex || (p.lashes ? "F" : "M")) === "F" ? 0 : 18) + ((p.skin || 0) % 6) * 3 + Math.max(0, HEADS3.indexOf(p.head || "rogue"));
function portraitURL(p) {
  if (!FACES.ok || !p) return null; const club = typeof clubOf === "function" ? clubOf(p.club) : null, col = club ? club.c1 : 0xff7a2a, idx = faceIndex(p), key = idx + ":" + col;
  if (FACES.cache[key]) return FACES.cache[key];
  const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d"); g.drawImage(FACES.img, (idx % 6) * 128, Math.floor(idx / 6) * 128, 128, 128, 0, 0, 96, 96);
  const d = g.getImageData(0, 0, 96, 96), px = d.data, tint = new THREE.Color(col);
  for (let k = 0; k < px.length; k += 4) { const r = px[k] / 255, gg = px[k + 1] / 255, b = px[k + 2] / 255; if (r > 0.3 && b > 0.3 && gg < 0.55 * Math.min(r, b)) { const l = Math.min(1.25, 0.25 + (r + b) / 2 * 1.05); px[k] = Math.min(255, tint.r * l * 255); px[k + 1] = Math.min(255, tint.g * l * 255); px[k + 2] = Math.min(255, tint.b * l * 255); } }
  g.putImageData(d, 0, 0); return FACES.cache[key] = c.toDataURL();
}
function initialsBadge(p, size = 34) { const club = typeof clubOf === "function" ? clubOf(p.club) : { c1: 0x888888 }; return `<span class="por" style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${hex(club.c1)};color:#fff;font-weight:900;font-size:${size * 0.4}px">${p.name.split(" ").map(w => w[0]).join("")}</span>`; }
function genPortrait(p, size) { const u = portraitURL(p); return u ? `<img class="por" src="${u}" alt="" style="${size ? `width:${size}px;height:${size}px;` : ""}border-radius:50%">` : initialsBadge(p, size || 34); }
// race results, sidebars and anywhere else that asks por(id)
{ const _por = por; por = function (id) { const p = swimmerById(id); return p ? genPortrait(p) : _por(id); }; }
// put a small face next to names in tables (heat sheet high point, end-of-meet tables, awards)
function decorateNames(root) {
  if (!root) return; root.querySelectorAll(".jtable > div > span:first-child, .hs span:nth-child(2)").forEach(sp => { if (sp.dataset.face) return; sp.dataset.face = 1;
    const m = sp.textContent.match(/^\s*\d+\.\s+(.+?)\s+([A-Z]{2,4})?\s*$/) || sp.textContent.match(/🥇\s+([A-Z][a-z]+ [A-Z][a-z]+)/); const nm = m && m[1] && m[1].replace(/\s+[A-Z]{2,4}$/, "");
    const p = nm && swimmerByName(nm.trim()); if (p) sp.insertAdjacentHTML("afterbegin", genPortrait(p, 22) + " "); });
}
if (typeof openHeatSheet === "function") { const _oh = openHeatSheet; openHeatSheet = function () { _oh(); decorateNames($("heatList")); }; }
if (typeof endMeet === "function") { const _em = endMeet; endMeet = function () { _em(); decorateNames($("funBody")); }; }
if (typeof teamPage === "function") { const _tp = teamPage; teamPage = function () { _tp(); const R = myRoster(); document.querySelectorAll("#funBody .row.panel").forEach((row, i) => { const t = R.slice().sort((a, b) => ageNow(a) - ageNow(b))[i], first = row.firstElementChild; if (t && first) first.outerHTML = genPortrait(t, 40); }); }; }
window.__faces = { FACES, swimmerById, portraitURL, faceIndex };
