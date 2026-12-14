// Drawn backdrops and stickers for the product videos (mock, 2026-11-01), in the same picture-book style as the
// Blue Crab Gauge video: flat bright colours, soft shadows, everything drawn, nothing photographed.
// All functions return SVG strings in a 1280×720 frame. The real 3D product is drawn on a see-through canvas between
// the backdrop (behind) and the stickers (in front).
export const OR = "#e07020", NAVY = "#14304d";
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ramp = (u, a, b) => cl((u - a) / (b - a));
export const eo = (x) => 1 - Math.pow(1 - x, 3);
export const back = (x) => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

export const T = (x, y, s, txt, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.w || 900}" fill="${o.c || NAVY}" text-anchor="${o.a || "middle"}" opacity="${o.op ?? 1}" font-family="${o.f || "Nunito"}"${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ""}>${txt}</text>`;
export const pill = (x, y, w, h, fill, txt, c = "#fff", s = 30) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>${T(x, y + s * .35, s, txt, { c })}`;
export const DEFS = `<defs>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#0b2540" flood-opacity=".28"/></filter>
  <filter id="sh2" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#3a2410" flood-opacity=".25"/></filter>
  <linearGradient id="warm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2df"/><stop offset="1" stop-color="#ffd2a8"/></linearGradient>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc8ff"/><stop offset="1" stop-color="#c9f0ff"/></linearGradient>
  <linearGradient id="deskfront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79a5e"/><stop offset="1" stop-color="#b97a43"/></linearGradient>
  <pattern id="wood" width="260" height="70" patternUnits="userSpaceOnUse"><rect width="260" height="70" fill="#e2a96d"/><path d="M0,68 H260" stroke="#c88a50" stroke-width="4"/>
    <path d="M20,24 q50,-10 100,0 t100,0" stroke="#d4975b" stroke-width="3" fill="none"/><path d="M60,46 q30,-6 60,0" stroke="#d4975b" stroke-width="2.5" fill="none"/><ellipse cx="200" cy="40" rx="9" ry="5" fill="none" stroke="#c88a50" stroke-width="2"/></pattern>
  <pattern id="woodtop" width="70" height="260" patternUnits="userSpaceOnUse"><rect width="70" height="260" fill="#e2a96d"/><path d="M68,0 V260" stroke="#c88a50" stroke-width="4"/>
    <path d="M24,20 q-10,50 0,100 t0,100" stroke="#d4975b" stroke-width="3" fill="none"/><path d="M46,60 q-6,30 0,60" stroke="#d4975b" stroke-width="2.5" fill="none"/></pattern>
  <pattern id="tiles" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#bfe6dc"/><rect width="40" height="40" fill="#cdeee5"/><rect x="40" y="40" width="40" height="40" fill="#cdeee5"/></pattern>
  <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#fffdf6"/><path d="M28,0 V28 H0" stroke="#bcd7ef" stroke-width="1.5" fill="none"/></pattern>
  <pattern id="lines" width="40" height="34" patternUnits="userSpaceOnUse"><rect width="40" height="34" fill="#fffdf6"/><path d="M0,33 H40" stroke="#a9cdee" stroke-width="2"/></pattern>
</defs>`;

// ---------- stickers ----------
export const qmark = (x, y, s, k) => `<g transform="translate(${x},${y}) scale(${back(k)})" opacity="${cl(k * 3)}"><circle r="${s}" fill="#fff" filter="url(#sh)"/>${T(0, s * .38, s * 1.1, "?", { c: OR })}</g>`;
export const check = (x, y, r, c = "#1f9d55") => `<g transform="translate(${x},${y})"><circle r="${r}" fill="${c}" filter="url(#sh)"/><path d="M${-r * .45},0 L${-r * .1},${r * .35} L${r * .5},${-r * .35}" stroke="#fff" stroke-width="${r * .22}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
export const heart = (x, y, s, c = "#ff5d8f", rot = 0) => `<path transform="translate(${x},${y}) rotate(${rot}) scale(${s / 20})" d="M0,6 C-4,-2 -16,-2 -16,8 C-16,16 -6,22 0,28 C6,22 16,16 16,8 C16,-2 4,-2 0,6Z" fill="${c}"/>`;
export const sparkle = (x, y, s, c = "#ffd23f", rot = 0) => `<path transform="translate(${x},${y}) rotate(${rot}) scale(${s / 20})" d="M0,-20 Q3,-3 20,0 Q3,3 0,20 Q-3,3 -20,0 Q-3,-3 0,-20Z" fill="${c}"/>`;
export const bubble = (x, y, w, h, txt, k, tail = "left", s = 34) => {             // speech bubble, k = 0..1 pop
  const tx = tail === "left" ? -w / 2 + 40 : w / 2 - 40;
  return `<g transform="translate(${x},${y}) scale(${back(k)})" opacity="${cl(k * 3)}" filter="url(#sh)"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2.4}" fill="#fff"/>
    <path d="M${tx - 16},${h / 2 - 4} L${tx + (tail === "left" ? -14 : 14)},${h / 2 + 30} L${tx + 18},${h / 2 - 4}Z" fill="#fff"/>${T(0, s * .36, s, txt)}</g>`;
};
export const confetti = (cx, cy, u, a = .3, b = 2.6, n = 28) => Array.from({ length: n }, (_, i) => {
  const ang = i * 2.39, sp = 240 + (i % 5) * 60, p = ramp(u, a, b), x = cx + Math.cos(ang) * sp * p, y = cy + Math.sin(ang) * sp * p * .7 + p * p * 180;
  const c = ["#e07020", "#2b6cb0", "#7c4dbc", "#1f9d55", "#ffd23f", "#ff5d8f"][i % 6];
  return `<rect x="${x}" y="${y}" width="16" height="10" rx="3" fill="${c}" transform="rotate(${i * 40 + u * 200} ${x} ${y})" opacity="${(1 - ramp(u, b - .2, b + .6)) * (p > 0 ? 1 : 0)}"/>`; }).join("");
export const dots = (cols, ci, y = 600, cx = 640) => cols.map((c, k) => `<circle cx="${cx + (k - (cols.length - 1) / 2) * 70}" cy="${y}" r="${k === ci ? 26 : 18}" fill="${c}" stroke="#fff" stroke-width="5" filter="url(#sh2)"/>`).join("");
export const endCard = (x, y, name, price, line2, url, k) => `<g opacity="${k}" transform="translate(${(1 - k) * 60},0)"><g filter="url(#sh)"><rect x="${x - 250}" y="${y - 200}" width="500" height="400" rx="40" fill="#fff"/></g>
  ${T(x, y - 110, 50, name)}${T(x, y - 10, 92, price, { c: OR })}${T(x, y + 45, 28, line2, { w: 800, c: "#3b556f" })}${pill(x, y + 125, 380, 70, NAVY, url, "#fff", 30)}</g>`;
export const caption = (txt, op) => {                     // one line, or two when it is long
  let rows = [txt];
  if (txt.length > 64) { const mid = txt.length / 2; let cut = -1;
    for (let i = 0; i < txt.length; i++) if (txt[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
    rows = [txt.slice(0, cut), txt.slice(cut + 1)]; }
  const w = Math.min(1180, Math.max(...rows.map((r) => r.length)) * 15.5 + 60), h = rows.length * 38 + 12, y = 702 - h;
  return `<g opacity="${op}"><rect x="${640 - w / 2}" y="${y}" width="${w}" height="${h}" rx="25" fill="#0b2033" opacity=".78"/>${rows.map((r, i) => T(640, y + 35 + i * 38, 27, r, { c: "#fff", w: 800 })).join("")}</g>`; };

// ---------- props (drawn flat, as if seen from above) ----------
export const pencil = (x, y, rot, len = 300, body = "#f4c20d") => `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#sh2)">
  <path d="M0,0 L34,-11 L34,11Z" fill="#f1d3a8"/><path d="M0,0 L11,-3.6 L11,3.6Z" fill="#333"/>
  <rect x="34" y="-11" width="${len - 70}" height="22" fill="${body}"/><rect x="34" y="-11" width="${len - 70}" height="7" fill="#fff" opacity=".25"/>
  <rect x="${len - 36}" y="-12" width="16" height="24" fill="#c9ccd1"/><rect x="${len - 20}" y="-11" width="20" height="22" rx="7" fill="#f29aa5"/></g>`;
export const crayon = (x, y, rot, c) => `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#sh2)"><path d="M0,0 L24,-9 L24,9Z" fill="${c}"/>
  <rect x="24" y="-10" width="120" height="20" rx="4" fill="${c}"/><rect x="44" y="-10" width="70" height="20" fill="#fff" opacity=".35"/></g>`;
export const eraser = (x, y, rot, s = 1) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})" filter="url(#sh2)"><rect x="-55" y="-26" width="110" height="52" rx="10" fill="#ff8fa3"/>
  <rect x="-55" y="-26" width="46" height="52" rx="10" fill="#4f8fd6"/><rect x="-14" y="-26" width="6" height="52" fill="#4f8fd6"/><rect x="-55" y="-26" width="110" height="14" rx="8" fill="#fff" opacity=".25"/></g>`;
export const apple = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" filter="url(#sh2)"><path d="M0,-30 C-38,-48 -64,-10 -50,22 C-38,52 -14,56 0,46 C14,56 38,52 50,22 C64,-10 38,-48 0,-30Z" fill="#e5483b"/>
  <path d="M-30,-14 q-8,14 -4,30" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35" fill="none"/><path d="M0,-30 q2,-18 10,-24" stroke="#6b4423" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M8,-46 q22,-16 36,-4 q-18,14 -36,4Z" fill="#3fae5a"/></g>`;
export const paper = (x, y, w, h, rot, fill = "url(#lines)", extra = "") => `<g transform="translate(${x},${y}) rotate(${rot})"><g filter="url(#sh2)"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="${fill}"/></g>${extra}</g>`;
export const sandwich = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" filter="url(#sh2)"><path d="M-50,30 L50,30 L0,-46Z" fill="#f3d39b" stroke="#c98d48" stroke-width="7" stroke-linejoin="round"/>
  <path d="M-36,18 L36,18" stroke="#7cc46a" stroke-width="9" stroke-linecap="round"/><path d="M-26,6 L26,6" stroke="#e5483b" stroke-width="7" stroke-linecap="round"/></g>`;
export const carrot = (x, y, s = 1, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})" filter="url(#sh2)"><path d="M-12,-30 Q0,-36 12,-30 L2,44 Q0,48 -2,44Z" fill="#f28c28"/>
  <path d="M-6,-14 h8 M-4,4 h7 M-3,20 h6" stroke="#c96a12" stroke-width="3" stroke-linecap="round"/><path d="M0,-32 q-14,-18 -8,-30 M0,-32 q2,-22 10,-28 M0,-32 q12,-14 20,-16" stroke="#3fae5a" stroke-width="6" stroke-linecap="round" fill="none"/></g>`;
export const cookie = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" filter="url(#sh2)"><circle r="34" fill="#d9a05b"/><circle r="34" fill="none" stroke="#b97c3a" stroke-width="5"/>
  ${[[-12, -10], [10, -16], [14, 8], [-8, 14], [0, -2]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#5a3418"/>`).join("")}</g>`;

// ---------- backdrops ----------
// A classroom wall with a chalkboard and a window; the desk top starts at y = horizon.
export function classroom(horizon = 330, o = {}) {
  const pan = o.pan || 0, h = horizon, bh = Math.max(110, Math.min(230, h - 130));
  return `<rect width="1280" height="${h}" fill="#bfe3f2"/><rect y="${h - 26}" width="1280" height="26" fill="#9fd0e6"/>
    <g transform="translate(${-pan},0)">
      <g transform="translate(140,90)"><rect width="560" height="${bh}" rx="14" fill="#8a5a32"/><rect x="14" y="14" width="532" height="${bh - 28}" rx="6" fill="#2f5d4e"/>
        ${T(150, bh * .48, Math.min(64, bh * .34), "cm ?", { c: "#f4f1e8", f: "Chalkboard SE, Comic Sans MS, Nunito", w: 700, rot: -4 })}${T(390, bh * .72, Math.min(64, bh * .34), "in ?", { c: "#ffe9a8", f: "Chalkboard SE, Comic Sans MS, Nunito", w: 700, rot: 3 })}
        <rect x="200" y="${bh - 2}" width="160" height="12" rx="4" fill="#6e4524"/><rect x="220" y="${bh - 12}" width="40" height="12" rx="3" fill="#fff"/></g>
      <g transform="translate(860,90)"><rect width="260" height="${bh}" rx="12" fill="#fff"/><rect x="12" y="12" width="236" height="${bh - 24}" rx="6" fill="url(#sky)"/>
        <circle cx="190" cy="${bh * .3}" r="24" fill="#ffd23f"/><path d="M40,${bh * .62} q20,-26 46,-8 q20,-16 38,4 q22,0 22,18 h-112 q-14,-14 6,-14Z" fill="#fff"/><path d="M130,12 v${bh - 24} M12,${bh / 2} h236" stroke="#fff" stroke-width="8"/></g>
      ${Array.from({ length: 13 }, (_, i) => `<path d="M${-20 + i * 110},30 l55,0 l-27,46Z" fill="${["#e07020", "#2b6cb0", "#ffd23f", "#7c4dbc", "#1f9d55"][i % 5]}"/>`).join("")}<path d="M-20,30 Q620,46 1400,30" stroke="#5a6f84" stroke-width="3" fill="none"/>
    </g>
    <rect y="${h}" width="1280" height="${720 - h}" fill="url(#wood)"/><rect y="${h}" width="1280" height="10" fill="#c88a50" opacity=".6"/>`;
}
// A school lunch room: tiled wall, windows, a LUNCH banner, a long table top from y = horizon.
export function lunchroom(horizon = 300, o = {}) {
  const h = horizon, pan = o.pan || 0;
  return `<rect width="1280" height="${h}" fill="url(#tiles)"/>
    <g transform="translate(${-pan},0)">
      ${[60, 900].map((x) => `<g transform="translate(${x},${h - 250})"><rect width="300" height="190" rx="12" fill="#fff"/><rect x="12" y="12" width="276" height="166" rx="6" fill="url(#sky)"/>
        <circle cx="${x > 500 ? 220 : 70}" cy="56" r="26" fill="#ffd23f"/><path d="M60,130 q20,-24 44,-8 q20,-16 38,4 q22,0 22,18 h-110 q-14,-14 6,-14Z" fill="#fff"/><path d="M150,12 v166" stroke="#fff" stroke-width="8"/>
        <path d="M12,178 h276" stroke="#3fae5a" stroke-width="22"/></g>`).join("")}
      <g transform="translate(640,${h - 190})"><rect x="-200" y="-50" width="400" height="100" rx="22" fill="${OR}" filter="url(#sh2)"/>${T(0, 22, 62, "LUNCH", { c: "#fff" })}</g>
      ${Array.from({ length: 13 }, (_, i) => `<path d="M${-20 + i * 110},18 l55,0 l-27,46Z" fill="${["#ff5d8f", "#2b6cb0", "#ffd23f", "#7c4dbc", "#1f9d55"][i % 5]}"/>`).join("")}<path d="M-20,18 Q620,34 1400,18" stroke="#5a6f84" stroke-width="3" fill="none"/>
    </g>
    <rect y="${h - 14}" width="1280" height="14" fill="#2f8f88"/><rect y="${h}" width="1280" height="${720 - h}" fill="#5fc7bd"/>
    <path d="M0,${h + 40} H1280 M0,${h + 120} H1280 M0,${h + 230} H1280" stroke="#54b8ae" stroke-width="3"/>`;
}
// The desk seen from straight above, with school things round the edge (o.items = false to leave it bare).
export function desktop(o = {}) {
  const it = o.items !== false;
  return `<rect width="1280" height="720" fill="url(#woodtop)"/>
    ${it ? `${pencil(70, 610, -20, 280, "#2b6cb0")}${crayon(1040, 90, 160, "#7c4dbc")}${crayon(1090, 130, 175, "#1f9d55")}${crayon(980, 60, 150, "#e5483b")}
      ${apple(1150, 600, .95)}${eraser(160, 110, 18)}` : ""}${o.extra || ""}`;
}
// Warm card background with a soft coloured disc (as in the crab video's colour and end scenes).
export const warm = (disc = null, r = 300) => `<rect width="1280" height="720" fill="url(#warm)"/><circle cx="1180" cy="80" r="220" fill="#ffd9a6" opacity=".6"/><circle cx="80" cy="700" r="240" fill="#bfe6ff" opacity=".6"/>
  ${disc ? `<circle cx="640" cy="350" r="${r}" fill="${disc}" opacity=".2"/>` : ""}`;
// A sunny kitchen: wall with a window, a shelf (plant, mugs) and Hardy's little printer, wooden table top from y = horizon.
export function kitchen(horizon = 250, o = {}) {
  const h = horizon, pan = o.pan || 0;
  return `<rect width="1280" height="${h}" fill="#ffe6cc"/>${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i % 10) * 140 + (Math.floor(i / 10) % 2) * 70 - pan * .5}" cy="${30 + Math.floor(i / 10) * 60}" r="6" fill="#ffd2a8"/>`).join("")}
    <g transform="translate(${-pan},0)">
      <g transform="translate(760,${h - 210})"><rect width="300" height="170" rx="12" fill="#fff"/><rect x="12" y="12" width="276" height="146" rx="6" fill="url(#sky)"/>
        <circle cx="220" cy="54" r="24" fill="#ffd23f"/><path d="M50,110 q20,-24 44,-8 q20,-16 38,4 q22,0 22,18 h-110 q-14,-14 6,-14Z" fill="#fff"/><path d="M150,12 v146" stroke="#fff" stroke-width="8"/>
        <path d="M-14,-6 h328" stroke="#ff8fa3" stroke-width="14" stroke-linecap="round"/></g>
      <g transform="translate(120,${h - 120})"><rect x="0" y="0" width="420" height="16" rx="6" fill="#b97a43"/>
        <g transform="translate(40,-92)"><rect width="110" height="92" rx="10" fill="#3b4652"/><rect x="10" y="10" width="90" height="62" rx="4" fill="#cfe3ea"/><rect x="30" y="56" width="50" height="8" fill="#e07020"/>
          <rect x="20" y="16" width="70" height="8" rx="3" fill="#7c4dbc"/><circle cx="55" cy="82" r="4" fill="#1f9d55"/></g>
        <g transform="translate(200,-60)"><path d="M0,0 h46 l-6,60 h-34Z" fill="#e5483b"/><path d="M22,0 q-30,-40 -6,-56 M22,0 q10,-50 30,-52 M22,0 q30,-26 40,-20" stroke="#3fae5a" stroke-width="9" fill="none" stroke-linecap="round"/></g>
        <g transform="translate(290,-46)"><rect width="40" height="46" rx="8" fill="#2b6cb0"/><path d="M40,12 q16,0 16,14 q0,14 -16,14" stroke="#2b6cb0" stroke-width="7" fill="none"/></g>
        <g transform="translate(350,-46)"><rect width="40" height="46" rx="8" fill="#ffd23f"/><path d="M40,12 q16,0 16,14 q0,14 -16,14" stroke="#ffd23f" stroke-width="7" fill="none"/></g></g>
    </g>
    <rect y="${h - 12}" width="1280" height="12" fill="#c88a50"/><rect y="${h}" width="1280" height="${720 - h}" fill="url(#wood)"/>`;
}
