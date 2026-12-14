// Shared drawings for the Blue Crab Gauge pictures and video (mock, 2026-10-31).
// Units are millimetres for the gauge: 127 mm (5.00 in) tip to tip, 68 mm tall, traced from the real model.
window.ART = (() => {
  const GW = 127, GH = 68;
  const GAUGE = "M0,0 L11.2,17.6 Q69,46.5 114.9,18.2 L127,0 L127,64.6 Q127,68 123.6,68 L3.4,68 Q0,68 0,64.6 Z";
  const HOLE = { x: 11, y: 54, r: 3.2 };
  const COLORS = [
    { name: "Orange", hex: "#e07020" }, { name: "Red", hex: "#c53030" }, { name: "Purple", hex: "#7c4dbc" },
    { name: "Blue", hex: "#2b6cb0" }, { name: "Black", hex: "#2b2b2e" }, { name: "White", hex: "#f5f5f5" },
    { name: "Clear", hex: "#dbe9ee", clear: true },
  ];
  const shade = (hex, k) => {           // k<0 darker, k>0 lighter
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return "#" + [f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, "0")).join("");
  };
  let uid = 0;
  // The gauge in its own mm space. opts: color, marks (true), thick (side depth in mm), id
  function gauge(color = "#e07020", o = {}) {
    const id = "g" + (++uid), dark = shade(color, -0.35), light = shade(color, 0.35);
    const ink = (color === "#f5f5f5" || color === "#dbe9ee") ? "#5a6470" : shade(color, -0.45);
    const t = o.thick ?? 2.2;
    let marks = "";
    if (o.marks !== false) {
      for (let i = 0; i <= 20; i++) {              // quarter-inch ticks along the bottom edge
        const x = 1.2 + i * (124.6 / 20), L = i % 4 === 0 ? 9 : i % 2 === 0 ? 6 : 3.6;
        marks += `<line x1="${x}" y1="${66 - L}" x2="${x}" y2="66" stroke="${ink}" stroke-width="${i % 4 ? .7 : 1.1}" stroke-linecap="round"/>`;
        if (i % 4 === 0 && i > 0 && i < 20) marks += `<text x="${x}" y="${53.5}" font-size="6" text-anchor="middle" fill="${ink}" font-family="Nunito" font-weight="900">${i / 4}</text>`;
      }
      marks += `<text x="63.5" y="41" font-size="6.4" text-anchor="middle" fill="${ink}" font-family="Nunito" font-weight="900" letter-spacing=".4">BLUE CRAB</text>
        <text x="63.5" y="47.5" font-size="4.6" text-anchor="middle" fill="${ink}" font-family="Nunito" font-weight="800">5 in tip to tip = KEEP</text>`;
    }
    return `<g class="gauge">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -0.12)}"/></linearGradient>
      <mask id="${id}m"><path d="${GAUGE}" fill="#fff"/><circle cx="${HOLE.x}" cy="${HOLE.y}" r="${HOLE.r}" fill="#000"/></mask></defs>
      <g transform="translate(${t * .6},${t})" opacity=".9"><path d="${GAUGE}" fill="${dark}" mask="url(#${id}m)"/></g>
      <g mask="url(#${id}m)"><path d="${GAUGE}" fill="url(#${id})" ${o.clear ? 'fill-opacity=".72"' : ""}/>
        <path d="M4,6 L10,15.5" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M3,62 L124,62" stroke="#fff" stroke-opacity=".0"/>${marks}</g>
      <circle cx="${HOLE.x}" cy="${HOLE.y}" r="${HOLE.r}" fill="none" stroke="${dark}" stroke-width=".8"/>
    </g>`;
  }
  // A cartoon blue crab seen from above. Spine tip to spine tip = w (same units as where it is drawn).
  // Centre of the shell at (0,0); spine tips at (±w/2, 0). o: pose (0..1 claw wave), color
  function crab(w = 140, o = {}) {
    const s = w / 2, shell = o.shell || "#5d8f7b", shellD = shade(shell, -0.3), claw = o.claw || "#3d86d6", tip = o.tip || "#e5483b";
    const P = (x, y) => `${(x * s).toFixed(1)},${(y * s).toFixed(1)}`;
    const wave = o.pose || 0;
    // front edge with little teeth
    const front = [[-1, 0], [-.66, -.13], [-.62, -.17], [-.55, -.18], [-.5, -.23], [-.43, -.24], [-.38, -.29], [-.3, -.3], [-.25, -.34], [-.16, -.35], [-.12, -.38], [-.05, -.36], [0, -.39]];
    const right = front.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
    let d = "M" + front.map(([x, y]) => P(x, y)).join(" L") + " L" + right.map(([x, y]) => P(x, y)).join(" L");
    d += ` L${P(.64, .1)} Q${P(.5, .42)} ${P(0, .46)} Q${P(-.5, .42)} ${P(-.64, .1)} Z`;
    const leg = (side, k) => {          // walking legs stick out sideways from under the shell, k = 0..2
      const x0 = side * (.5 - k * .08), y0 = .1 + k * .1, x1 = side * (1.02 + k * .03), y1 = -.02 + k * .16, x2 = side * (1.16 + k * .02), y2 = .26 + k * .2;
      return `<path d="M${P(x0, y0)} L${P(x1, y1)} L${P(x2, y2)}" stroke="${claw}" stroke-width="${s * .07}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    };
    const paddle = (side) => `<path d="M${P(side * .3, .38)} Q${P(side * .55, .5)} ${P(side * .62, .7)}" stroke="${claw}" stroke-width="${s * .07}" fill="none" stroke-linecap="round"/>
      <ellipse cx="${(side * .7 * s).toFixed(1)}" cy="${(.74 * s).toFixed(1)}" rx="${(s * .13).toFixed(1)}" ry="${(s * .08).toFixed(1)}" fill="${claw}" transform="rotate(${side * 25} ${(side * .7 * s).toFixed(1)} ${(.74 * s).toFixed(1)})"/>`;
    const arm = (side) => {
      const r = side * (wave * 10);
      return `<g transform="rotate(${r} ${(side * .3 * s).toFixed(1)} ${(-.25 * s).toFixed(1)})">
        <path d="M${P(side * .3, -.25)} Q${P(side * .62, -.42)} ${P(side * .55, -.62)}" stroke="${claw}" stroke-width="${s * .11}" fill="none" stroke-linecap="round"/>
        <path d="M${P(side * .55, -.62)} q${(side * -.1 * s).toFixed(1)},${(-.22 * s).toFixed(1)} ${(side * -.36 * s).toFixed(1)},${(-.24 * s).toFixed(1)} q${(side * .22 * s).toFixed(1)},${(.1 * s).toFixed(1)} ${(side * .3 * s).toFixed(1)},${(.34 * s).toFixed(1)} Z" fill="${claw}" stroke="${claw}" stroke-width="${s * .1}" stroke-linejoin="round"/>
        <path d="M${P(side * .25, -.86)} l${(side * -.07 * s).toFixed(1)},${(.02 * s).toFixed(1)}" stroke="${tip}" stroke-width="${s * .06}" stroke-linecap="round"/>
        <path d="M${P(side * .48, -.72)} q${(side * -.12 * s).toFixed(1)},${(-.04 * s).toFixed(1)} ${(side * -.2 * s).toFixed(1)},${(-.02 * s).toFixed(1)}" stroke="${shade(claw, -.35)}" stroke-width="${s * .025}" fill="none" stroke-linecap="round"/>
      </g>`;
    };
    const eye = (side) => `<line x1="${(side * .07 * s).toFixed(1)}" y1="${(-.36 * s).toFixed(1)}" x2="${(side * .1 * s).toFixed(1)}" y2="${(-.47 * s).toFixed(1)}" stroke="${shellD}" stroke-width="${s * .04}" stroke-linecap="round"/>
      <circle cx="${(side * .1 * s).toFixed(1)}" cy="${(-.49 * s).toFixed(1)}" r="${(s * .045).toFixed(1)}" fill="#1d232b"/><circle cx="${(side * .09 * s).toFixed(1)}" cy="${(-.505 * s).toFixed(1)}" r="${(s * .015).toFixed(1)}" fill="#fff"/>`;
    return `<g class="crab">
      ${[0, 1, 2].map((k) => leg(-1, k) + leg(1, k)).join("")}${paddle(-1)}${paddle(1)}${arm(-1)}${arm(1)}
      <path d="${d}" fill="${shell}" stroke="${shellD}" stroke-width="${s * .025}" stroke-linejoin="round"/>
      <path d="M${P(-.55, -.06)} Q${P(0, -.2)} ${P(.55, -.06)}" stroke="${shade(shell, .25)}" stroke-width="${s * .03}" fill="none" stroke-linecap="round" opacity=".7"/>
      <path d="M${P(-.3, .12)} Q${P(0, .3)} ${P(.3, .12)}" stroke="${shellD}" stroke-width="${s * .02}" fill="none" opacity=".45"/>
      <ellipse cx="${(-.28 * s).toFixed(1)}" cy="${(-.14 * s).toFixed(1)}" rx="${(.14 * s).toFixed(1)}" ry="${(.05 * s).toFixed(1)}" fill="#fff" opacity=".22" transform="rotate(-12 ${(-.28 * s).toFixed(1)} ${(-.14 * s).toFixed(1)})"/>
      ${eye(-1)}${eye(1)}
    </g>`;
  }
  // Places the gauge (mm space) so its two points sit on the given spine tips: width in drawing units.
  // The gauge sits over the crab: its tips at (±tipW/2, 0) relative to the crab centre, curved notch up over the shell.
  function gaugeOn(tipW, color, o = {}) {
    const k = tipW / GW;
    return `<g transform="translate(${-tipW / 2},${o.lift || 0}) scale(${k})">${gauge(color, { marks: false, ...o })}</g>`;
  }
  const check = (x, y, r, c = "#1f9d55") => `<g transform="translate(${x},${y})"><circle r="${r}" fill="${c}"/><path d="M${-r * .45},0 L${-r * .1},${r * .35} L${r * .5},${-r * .35}" stroke="#fff" stroke-width="${r * .22}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const cross = (x, y, r, c = "#e5483b") => `<g transform="translate(${x},${y})"><circle r="${r}" fill="${c}"/><path d="M${-r * .38},${-r * .38} L${r * .38},${r * .38} M${r * .38},${-r * .38} L${-r * .38},${r * .38}" stroke="#fff" stroke-width="${r * .22}" stroke-linecap="round"/></g>`;
  const waves = (w, y, c, amp = 10, len = 80, ph = 0) => {
    let d = `M0,${y}`;
    for (let x = 0; x <= w + len; x += len / 2) d += ` Q${x - ph + len / 4},${y + ((x / (len / 2)) % 2 ? amp : -amp)} ${x - ph + len / 2},${y}`;
    return `<path d="${d} L${w + len},${y + 2000} L0,${y + 2000} Z" fill="${c}"/>`;
  };
  return { GW, GH, GAUGE, HOLE, COLORS, shade, gauge, crab, gaugeOn, check, cross, waves };
})();
