// Lantern Keep — all pictures are drawn here in code (Cozy and Space versions), once, into cached canvases.
// (Gemini pictures were planned, but its quota was used up on 2026-12-03; drop PNGs into art/ later and pic() can prefer them.)
"use strict";
const ART = (() => {
  const cache = {};
  const th = () => (document.documentElement.dataset.theme === "space" ? "space" : "cozy");
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const rnd = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

  // ---- little drawing helpers ----
  function blob(c, x, y, rx, ry, col, hi, lo) {
    const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.max(1, rx * 0.1), x, y, Math.max(rx, ry) * 1.1);
    g.addColorStop(0, hi || col); g.addColorStop(0.55, col); g.addColorStop(1, lo || col);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fill();
  }
  function rr(c, x, y, w, h, r, fill, stroke, lw) {
    c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = lw || 3; c.strokeStyle = stroke; c.stroke(); }
  }
  function body(c, x, y, w, h, col, dark, light) { // shaded rounded column
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, dark); g.addColorStop(0.35, light || col); g.addColorStop(1, dark);
    rr(c, x - w / 2, y - h, w, h, Math.min(14, w / 3), g);
  }
  function glow(c, col, b) { c.shadowColor = col; c.shadowBlur = b; }
  function eyes(c, x, y, s, look) {
    for (const dx of [-s, s]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x + dx, y, s * 0.75, 0, 6.283); c.fill(); c.fillStyle = "#1d1a2b"; c.beginPath(); c.arc(x + dx + (look || 0.2) * s, y + 0.1 * s, s * 0.42, 0, 6.283); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + dx + 0.05 * s, y - 0.2 * s, s * 0.14, 0, 6.283); c.fill(); }
  }
  function cheeks(c, x, y, s) { c.fillStyle = "#ff8fa366"; for (const dx of [-s, s]) { c.beginPath(); c.ellipse(x + dx, y, s * 0.35, s * 0.22, 0, 0, 6.283); c.fill(); } }
  function star(c, x, y, r, n, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }

  // ---- towers (128 x 150 canvas, base centre at 64,132) ----
  function tower(type) {
    const c = mk(128, 150).getContext("2d"), S = th() === "space", X = 64, B = 128;
    // pedestal
    if (S) { glow(c, "#22e4ff", 14); blob(c, X, B, 46, 16, "#1b2a5c", "#3a56a8", "#0b1230"); c.shadowBlur = 0; c.strokeStyle = "#22e4ff"; c.lineWidth = 3; c.beginPath(); c.ellipse(X, B - 2, 42, 13, 0, 0, 6.283); c.stroke(); }
    else { blob(c, X, B + 2, 46, 15, "#8b6a4a", "#b08d68", "#5e4430"); blob(c, X, B - 3, 42, 12, "#a9cf7e", "#cfe9a6", "#7fae58"); }
    const W = S ? "#eef4ff" : null, NV = "#1d2a5e", CY = "#22e4ff", MG = "#ff4fd8";
    switch (type) {
      case "bolt":
        if (S) { body(c, X, B - 6, 46, 44, W, "#9fb0d6", "#fff"); c.save(); c.translate(X, B - 58); c.rotate(-0.35); rr(c, -6, -10, 52, 20, 8, NV); glow(c, CY, 16); rr(c, 38, -7, 10, 14, 4, CY); c.restore(); blob(c, X, B - 56, 24, 20, "#f4f8ff", "#fff", "#aebde0"); glow(c, CY, 12); c.fillStyle = CY; c.beginPath(); c.arc(X + 6, B - 58, 7, 0, 6.283); c.fill(); }
        else { body(c, X, B - 6, 42, 58, "#b77b45", "#7a4c26", "#d69a5e"); c.strokeStyle = "#6b4122"; c.lineWidth = 2; for (let y = B - 50; y < B - 8; y += 11) { c.beginPath(); c.moveTo(X - 20, y); c.lineTo(X + 20, y); c.stroke(); }
          rr(c, X - 28, B - 74, 56, 12, 5, "#8c5a2e"); c.strokeStyle = "#5a3a1c"; c.lineWidth = 5; c.beginPath(); c.moveTo(X + 6, B - 74); c.lineTo(X + 14, B - 98); c.moveTo(X + 22, B - 74); c.lineTo(X + 14, B - 98); c.stroke();
          blob(c, X - 10, B - 86, 13, 13, "#c98a4e", "#e9b27a", "#94592b"); c.fillStyle = "#6b4122"; c.beginPath(); c.ellipse(X - 10, B - 96, 13, 6, 0, 0, 6.283); c.fill(); eyes(c, X - 10, B - 86, 4); }
        break;
      case "boom":
        if (S) { body(c, X, B - 6, 56, 40, W, "#9fb0d6", "#fff"); c.save(); c.translate(X, B - 56); c.rotate(-0.6); rr(c, -14, -16, 50, 32, 14, NV); glow(c, MG, 18); c.fillStyle = MG; c.beginPath(); c.ellipse(36, 0, 6, 13, 0, 0, 6.283); c.fill(); c.restore(); }
        else { body(c, X, B - 6, 56, 42, "#9a9aa3", "#6b6b75", "#c4c4cc"); c.fillStyle = "#7a7a84"; for (let i = 0; i < 4; i++) rr(c, X - 26 + i * 14, B - 58, 10, 10, 2, "#8a8a94");
          c.save(); c.translate(X, B - 60); c.rotate(-0.5); rr(c, 0, -10, 40, 20, 8, "#3b3b44"); c.restore(); blob(c, X - 4, B - 62, 24, 20, "#f08a24", "#ffc06a", "#b8580d"); c.strokeStyle = "#b8580d"; c.lineWidth = 2; for (const dx of [-10, 0, 10]) { c.beginPath(); c.ellipse(X - 4 + dx, B - 62, 4, 19, 0, 0, 6.283); c.stroke(); } c.fillStyle = "#3f7d2a"; rr(c, X - 7, B - 88, 6, 10, 2, "#3f7d2a"); }
        break;
      case "frost":
        if (S) { body(c, X, B - 6, 40, 50, W, "#9fb0d6", "#fff"); c.save(); glow(c, "#7fe0ff", 22); blob(c, X, B - 74, 30, 14, "#bff3ff", "#fff", "#5fc8ff"); c.restore(); c.strokeStyle = NV; c.lineWidth = 4; c.beginPath(); c.moveTo(X, B - 56); c.lineTo(X, B - 72); c.stroke(); }
        else { body(c, X, B - 6, 44, 54, "#cfeeff", "#8cc6e8", "#f2fbff"); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(X, B - 60, 26, 9, 0, 0, 6.283); c.fill(); }
        c.save(); c.translate(X, S ? B - 74 : B - 82); glow(c, "#9fe8ff", 12); c.strokeStyle = S ? "#e9fbff" : "#6cc7f0"; c.lineWidth = 4; c.lineCap = "round";
        for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -20); c.moveTo(0, -12); c.lineTo(-6, -17); c.moveTo(0, -12); c.lineTo(6, -17); c.stroke(); } c.restore();
        break;
      case "sky":
        if (S) { body(c, X, B - 6, 60, 26, W, "#9fb0d6", "#fff"); for (const dx of [-18, -6, 6, 18]) { rr(c, X + dx - 5, B - 70, 10, 40, 5, "#f4f8ff", NV, 2); c.fillStyle = MG; c.beginPath(); c.moveTo(X + dx - 5, B - 68); c.lineTo(X + dx, B - 80); c.lineTo(X + dx + 5, B - 68); c.fill(); } glow(c, CY, 10); rr(c, X - 30, B - 34, 60, 6, 3, CY); }
        else { for (let i = 0; i < 5; i++) blob(c, X, B - 14 - i * 15, 30 - i * 4, 11, "#f2b630", "#ffd76a", "#c98a12"); rr(c, X - 7, B - 30, 14, 12, 6, "#5a3a10");
          for (const [dx, dy] of [[-30, -70], [28, -84], [22, -50]]) { blob(c, X + dx, B + dy, 6, 5, "#ffcc33", "#ffe58a", "#d49a10"); c.fillStyle = "#222"; c.fillRect(X + dx - 2, B + dy - 4, 2, 8); c.fillStyle = "#ffffffcc"; c.beginPath(); c.ellipse(X + dx, B + dy - 7, 5, 3, 0, 0, 6.283); c.fill(); } }
        break;
      case "drum":
        if (S) { body(c, X, B - 6, 34, 50, W, "#9fb0d6", "#fff"); c.save(); glow(c, CY, 14); c.strokeStyle = CY; c.lineWidth = 3; for (const r of [16, 26, 36]) { c.beginPath(); c.arc(X, B - 70, r, -2.4, -0.7); c.stroke(); } c.restore(); blob(c, X, B - 64, 12, 12, MG, "#ffb3f0", "#a0208a"); }
        else { blob(c, X, B - 22, 34, 12, "#c0392b", "#e86a5a", "#8e1f14"); c.fillStyle = "#c0392b"; c.fillRect(X - 34, B - 50, 68, 28); blob(c, X, B - 50, 34, 12, "#f8ecd4", "#fff", "#d6c6a6"); c.strokeStyle = "#f2c14e"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) { c.lineTo(X - 34 + i * 13.6, B - (i % 2 ? 24 : 46)); } c.stroke();
          for (const [dx, col] of [[-26, "#4fa3e0"], [26, "#7fd36b"]]) { c.strokeStyle = "#6b4122"; c.lineWidth = 3; c.beginPath(); c.moveTo(X + dx, B - 50); c.lineTo(X + dx, B - 104); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(X + dx, B - 104); c.lineTo(X + dx + (dx < 0 ? -22 : 22), B - 96); c.lineTo(X + dx, B - 86); c.fill(); } }
        break;
      case "farm":
        if (S) { body(c, X, B - 6, 50, 34, W, "#9fb0d6", "#fff"); c.strokeStyle = NV; c.lineWidth = 5; c.beginPath(); c.moveTo(X - 22, B - 40); c.lineTo(X, B - 96); c.lineTo(X + 22, B - 40); c.stroke(); c.save(); glow(c, MG, 18); c.fillStyle = MG; c.beginPath(); c.moveTo(X, B - 76); c.lineTo(X + 12, B - 58); c.lineTo(X, B - 40); c.lineTo(X - 12, B - 58); c.fill(); c.restore(); }
        else { rr(c, X - 30, B - 50, 60, 42, 6, "#f3dcb4", "#b98d5a", 2); c.fillStyle = "#c0392b"; c.beginPath(); c.moveTo(X - 38, B - 48); c.lineTo(X, B - 82); c.lineTo(X + 38, B - 48); c.fill(); rr(c, X - 8, B - 30, 16, 22, 4, "#8c5a2e"); rr(c, X + 12, B - 44, 12, 11, 2, "#9fd6ff");
          for (const [dx, dy] of [[-30, -10], [-22, -4], [30, -8]]) { blob(c, X + dx, B + dy, 9, 8, "#4c8f3a", "#6fb556", "#2f6b22"); c.fillStyle = "#d6336c"; c.beginPath(); c.arc(X + dx + 2, B + dy - 2, 2.5, 0, 6.283); c.fill(); } }
        c.save(); glow(c, "#ffd34d", 10); blob(c, X + (S ? 26 : -22), S ? B - 34 : B - 62, 10, 10, "#ffd34d", "#fff2b0", "#d49a10"); c.restore(); c.fillStyle = "#a8740a"; c.font = "bold 12px system-ui"; c.textAlign = "center"; c.fillText("$", X + (S ? 26 : -22), (S ? B - 34 : B - 62) + 4);
        break;
      case "owl":
        if (S) { body(c, X, B - 6, 30, 70, W, "#9fb0d6", "#fff"); c.save(); c.translate(X, B - 80); c.rotate(-0.5); rr(c, -6, -5, 62, 10, 4, NV); glow(c, CY, 14); rr(c, 4, -2, 54, 4, 2, CY); c.restore(); blob(c, X, B - 80, 14, 14, "#f4f8ff", "#fff", "#aebde0"); }
        else { body(c, X, B - 6, 26, 66, "#a8743f", "#6e4520", "#c99260"); rr(c, X - 22, B - 80, 44, 10, 4, "#8c5a2e"); blob(c, X, B - 98, 20, 20, "#9a6b44", "#c4946a", "#6b4526"); c.fillStyle = "#e9d2b0"; c.beginPath(); c.ellipse(X, B - 92, 12, 12, 0, 0, 6.283); c.fill(); eyes(c, X, B - 102, 6, 0); c.fillStyle = "#f0a030"; c.beginPath(); c.moveTo(X - 3, B - 96); c.lineTo(X + 3, B - 96); c.lineTo(X, B - 91); c.fill(); c.fillStyle = "#6b4526"; c.beginPath(); c.moveTo(X - 18, B - 114); c.lineTo(X - 10, B - 108); c.lineTo(X - 20, B - 104); c.fill(); c.beginPath(); c.moveTo(X + 18, B - 114); c.lineTo(X + 10, B - 108); c.lineTo(X + 20, B - 104); c.fill(); c.strokeStyle = "#5a3a1c"; c.lineWidth = 4; c.beginPath(); c.moveTo(X + 14, B - 86); c.lineTo(X + 44, B - 98); c.stroke(); }
        break;
      case "zap":
        if (S) { body(c, X, B - 6, 30, 40, W, "#9fb0d6", "#fff"); for (let i = 0; i < 4; i++) blob(c, X, B - 50 - i * 12, 22 - i * 3, 6, "#c9d6f0", "#fff", "#7f8fb8"); c.save(); glow(c, MG, 22); blob(c, X, B - 104, 13, 13, MG, "#ffd6f7", "#b0209a"); c.strokeStyle = "#ffb3f0"; c.lineWidth = 2; for (const a of [-2.5, -1.6, -0.6]) { c.beginPath(); c.moveTo(X, B - 104); c.lineTo(X + Math.cos(a) * 18 + 4, B - 104 + Math.sin(a) * 18); c.lineTo(X + Math.cos(a) * 28, B - 104 + Math.sin(a) * 28); c.stroke(); } c.restore(); }
        else { rr(c, X - 6, B - 40, 12, 32, 3, "#5a3a1c"); c.save(); glow(c, "#ffd84a", 26); rr(c, X - 22, B - 96, 44, 54, 10, "#fff3b0cc", "#6b4122", 4); c.restore(); rr(c, X - 26, B - 104, 52, 10, 4, "#6b4122"); c.strokeStyle = "#6b4122"; c.lineWidth = 3; c.beginPath(); c.arc(X, B - 108, 8, Math.PI, 0); c.stroke();
          for (const [dx, dy] of [[-10, -82], [8, -70], [-4, -56], [12, -88]]) { c.save(); glow(c, "#ffe066", 10); c.fillStyle = "#ffe066"; c.beginPath(); c.arc(X + dx, B + dy, 4, 0, 6.283); c.fill(); c.restore(); } }
        break;
      case "barracks":
        if (S) { rr(c, X - 36, B - 46, 72, 40, 10, "#e6ecf8", "#1d2a5e", 3); c.fillStyle = "#1d2a5e"; c.beginPath(); c.arc(X, B - 46, 30, Math.PI, 0); c.fill(); c.save(); glow(c, CY, 14); rr(c, X - 12, B - 30, 24, 24, 4, "#0b1230", CY, 2); c.restore(); c.save(); glow(c, MG, 10); c.fillStyle = MG; c.fillRect(X - 24, B - 66, 48, 4); c.restore(); }
        else { rr(c, X - 36, B - 44, 72, 38, 6, "#c9a37a", "#8a6440", 3); c.fillStyle = "#7a5230"; for (let i = 0; i < 6; i++) c.fillRect(X - 34 + i * 12, B - 44, 3, 38); c.fillStyle = "#b0522d"; c.beginPath(); c.moveTo(X - 42, B - 42); c.lineTo(X, B - 76); c.lineTo(X + 42, B - 42); c.fill(); rr(c, X - 10, B - 28, 20, 22, 8, "#5a3a1c");
          blob(c, X + 26, B - 82, 12, 10, "#8a6a4a", "#b08d68", "#5e4430"); c.fillStyle = "#5e4430"; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(X + 18 + i * 3, B - 90); c.lineTo(X + 16 + i * 3, B - 98); c.lineTo(X + 22 + i * 3, B - 90); c.fill(); } eyes(c, X + 30, B - 82, 3); c.strokeStyle = "#6b4122"; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 26, B - 70); c.lineTo(X - 26, B - 100); c.stroke(); c.fillStyle = "#e0453a"; c.beginPath(); c.moveTo(X - 26, B - 100); c.lineTo(X - 6, B - 94); c.lineTo(X - 26, B - 88); c.fill(); }
        break;
      case "beacon":
        if (S) { body(c, X, B - 6, 26, 56, W, "#9fb0d6", "#fff"); c.save(); glow(c, CY, 26); c.strokeStyle = CY; c.lineWidth = 3; for (const r of [10, 18]) { c.beginPath(); c.ellipse(X, B - 80, r * 1.6, r * 0.6, 0, 0, 6.283); c.stroke(); } blob(c, X, B - 80, 12, 12, CY, "#e9fbff", "#0aa6c0"); c.restore(); }
        else { body(c, X, B - 6, 30, 58, "#d8d4e8", "#9a94b4", "#f4f2fb"); c.fillStyle = "#6a6290"; rr(c, X - 22, B - 70, 44, 10, 4, "#6a6290"); c.save(); glow(c, "#b9d7ff", 30); blob(c, X, B - 88, 16, 16, "#cfe3ff", "#ffffff", "#7fa6e0"); c.restore(); c.fillStyle = "#f2c94c"; c.beginPath(); c.arc(X + 4, B - 92, 9, 0.6, 5.6); c.lineTo(X + 8, B - 92); c.fill(); }
        break;
      case "bank":
        if (S) { rr(c, X - 30, B - 56, 60, 50, 10, "#e6ecf8", "#1d2a5e", 3); c.save(); glow(c, CY, 14); c.strokeStyle = CY; c.lineWidth = 4; c.beginPath(); c.arc(X, B - 31, 14, 0, 6.283); c.stroke(); c.restore(); c.strokeStyle = "#1d2a5e"; c.lineWidth = 3; for (let a = 0; a < 6.28; a += 1.05) { c.beginPath(); c.moveTo(X, B - 31); c.lineTo(X + Math.cos(a) * 10, B - 31 + Math.sin(a) * 10); c.stroke(); } c.save(); glow(c, MG, 10); c.fillStyle = MG; c.fillRect(X - 22, B - 64, 44, 5); c.restore(); }
        else { blob(c, X, B - 36, 34, 28, "#f4a6b8", "#ffd0dc", "#c96a84"); blob(c, X + 30, B - 38, 10, 9, "#f4a6b8", "#ffd0dc", "#c96a84"); c.fillStyle = "#a04a64"; c.beginPath(); c.arc(X + 28, B - 38, 2.2, 0, 6.283); c.arc(X + 33, B - 38, 2.2, 0, 6.283); c.fill(); eyes(c, X + 14, B - 46, 4); c.fillStyle = "#c96a84"; for (const d of [-18, -4, 10, 22]) c.fillRect(X + d - 4, B - 14, 8, 10); c.fillStyle = "#6b2a3c"; c.fillRect(X - 10, B - 66, 20, 5); c.save(); glow(c, "#ffd34d", 10); blob(c, X, B - 78, 9, 9, "#ffd34d", "#fff2b0", "#d49a10"); c.restore(); }
        break;
      case "wall":
        if (S) { rr(c, X - 30, B - 44, 60, 40, 6, "#c9d2e8", "#1d2a5e", 3); c.save(); glow(c, CY, 10); c.fillStyle = CY; c.fillRect(X - 24, B - 30, 48, 4); c.restore(); }
        else { for (const [dx, dy, r] of [[-18, -24, 18], [0, -34, 20], [18, -24, 18], [-8, -16, 16], [10, -16, 16]]) blob(c, X + dx, B + dy, r, r * 0.9, "#4c8f3a", "#6fb556", "#2f6b22"); c.fillStyle = "#e05a6a"; for (const [dx, dy] of [[-14, -36], [8, -44], [20, -22]]) { c.beginPath(); c.arc(X + dx, B + dy, 3, 0, 6.283); c.fill(); } }
        break;
      case "lookout":
        if (S) { c.strokeStyle = "#c9d6f0"; c.lineWidth = 5; c.beginPath(); c.moveTo(X - 14, B - 4); c.lineTo(X, B - 80); c.lineTo(X + 14, B - 4); c.stroke(); c.save(); glow(c, CY, 16); c.strokeStyle = CY; c.lineWidth = 3; c.beginPath(); c.arc(X, B - 84, 16, -2.6, -0.5); c.stroke(); c.beginPath(); c.arc(X, B - 84, 26, -2.4, -0.7); c.stroke(); c.restore(); blob(c, X, B - 82, 7, 7, MG, "#ffd6f7", "#a0208a"); }
        else { c.strokeStyle = "#8c5a2e"; c.lineWidth = 5; c.beginPath(); c.moveTo(X - 18, B - 4); c.lineTo(X - 10, B - 70); c.moveTo(X + 18, B - 4); c.lineTo(X + 10, B - 70); c.moveTo(X - 15, B - 30); c.lineTo(X + 15, B - 30); c.stroke(); rr(c, X - 18, B - 86, 36, 18, 4, "#b07a48", "#6b4122", 2); c.fillStyle = "#c0392b"; c.beginPath(); c.moveTo(X - 22, B - 86); c.lineTo(X, B - 104); c.lineTo(X + 22, B - 86); c.fill(); blob(c, X, B - 78, 6, 6, "#e9d2b0", "#fff2dc", "#c9a880"); eyes(c, X, B - 79, 2.2); }
        break;
      case "generator":
        if (S) { rr(c, X - 26, B - 50, 52, 46, 12, "#e6ecf8", "#1d2a5e", 3); c.save(); glow(c, "#ffd34d", 20); blob(c, X, B - 30, 14, 14, "#ffd34d", "#fff6c0", "#d49a10"); c.restore(); c.strokeStyle = "#1d2a5e"; c.lineWidth = 2; c.beginPath(); c.moveTo(X - 4, B - 40); c.lineTo(X + 4, B - 30); c.lineTo(X - 4, B - 30); c.lineTo(X + 4, B - 20); c.stroke(); }
        else { body(c, X, B - 6, 26, 62, "#f4ecd8", "#c9b8a0", "#fffaf0"); c.save(); c.translate(X, B - 70); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); rr(c, -4, -42, 8, 38, 3, "#c0392b", "#7a1f14", 1); } c.restore(); blob(c, X, B - 70, 6, 6, "#6b4122", "#8c5a2e", "#3a2a1a"); rr(c, X - 6, B - 26, 12, 20, 5, "#6b4122"); }
        break;
    }
    return c.canvas;
  }
  // ---- soldier (128 x 128, feet at 112) ----
  function soldier() {
    const c = mk(128, 128).getContext("2d"), S = th() === "space", X = 64, F = 112;
    if (S) { c.fillStyle = "#1d2a5e"; c.fillRect(X - 14, F - 22, 10, 22); c.fillRect(X + 4, F - 22, 10, 22); blob(c, X, F - 44, 24, 26, "#eef4ff", "#fff", "#8fa0c8"); rr(c, X - 4, F - 66, 26, 14, 6, "#1d2a5e"); c.save(); glow(c, "#22e4ff", 12); c.fillStyle = "#22e4ff"; c.fillRect(X + 4, F - 62, 14, 5); c.restore(); c.save(); glow(c, "#22e4ff", 10); c.fillStyle = "#22e4ff88"; c.beginPath(); c.ellipse(X + 28, F - 40, 9, 22, 0, 0, 6.283); c.fill(); c.restore(); }
    else { c.fillStyle = "#6b4122"; c.fillRect(X - 12, F - 18, 9, 18); c.fillRect(X + 3, F - 18, 9, 18); blob(c, X, F - 40, 26, 26, "#8a6a4a", "#b08d68", "#5e4430"); c.fillStyle = "#5e4430"; for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; c.beginPath(); c.moveTo(X + Math.cos(a) * 22, F - 40 + Math.sin(a) * 22); c.lineTo(X + Math.cos(a) * 34, F - 40 + Math.sin(a) * 34); c.lineTo(X + Math.cos(a + 0.3) * 22, F - 40 + Math.sin(a + 0.3) * 22); c.fill(); }
      blob(c, X + 10, F - 36, 14, 12, "#e9d2b0", "#fff2dc", "#c9a880"); eyes(c, X + 12, F - 40, 3.5, 0.4); c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(X + 24, F - 36, 3, 0, 6.283); c.fill(); blob(c, X + 26, F - 30, 12, 14, "#b0522d", "#d47a50", "#7a3418"); c.strokeStyle = "#f2c94c"; c.lineWidth = 2; c.beginPath(); c.arc(X + 26, F - 30, 6, 0, 6.283); c.stroke(); }
    return c.canvas;
  }

  // ---- enemies (128 x 128, feet at y 112, facing right) ----
  function enemy(type) {
    const c = mk(128, 128).getContext("2d"), S = th() === "space", X = 64, F = 112, CY = "#22e4ff", MG = "#ff4fd8";
    const feet = (col, dx) => { c.fillStyle = col; for (const d of [-dx, dx]) { c.beginPath(); c.ellipse(X + d, F - 4, 9, 5, 0, 0, 6.283); c.fill(); } };
    const bot = (r, col, eyeCol) => { blob(c, X, F - r - 6, r, r * 0.95, col || "#eef4ff", "#fff", "#8fa0c8"); rr(c, X - r * 0.15, F - r * 1.35, r * 0.95, r * 0.55, r * 0.25, "#1d2a5e"); c.save(); glow(c, eyeCol || CY, 12); c.fillStyle = eyeCol || CY; c.beginPath(); c.arc(X + r * 0.45, F - r * 1.08, r * 0.17, 0, 6.283); c.fill(); c.restore(); };
    switch (type) {
      case "grunt":
        if (S) { feet("#1d2a5e", 14); bot(30); }
        else { feet("#6d6478", 14); c.fillStyle = "#b8b0c4"; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; c.beginPath(); c.arc(X + Math.cos(a) * 28, F - 36 + Math.sin(a) * 26, 9, 0, 6.283); c.fill(); } blob(c, X, F - 36, 30, 28, "#a79fb4", "#d4cede", "#7d7590");
          c.fillStyle = "#a79fb4"; c.beginPath(); c.ellipse(X - 14, F - 70, 7, 16, -0.3, 0, 6.283); c.ellipse(X + 10, F - 72, 7, 16, 0.3, 0, 6.283); c.fill(); eyes(c, X + 6, F - 40, 6); c.strokeStyle = "#4a3f5c"; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 6, F - 52); c.lineTo(X + 4, F - 48); c.moveTo(X + 22, F - 52); c.lineTo(X + 12, F - 48); c.stroke(); }
        break;
      case "runner":
        if (S) { c.save(); glow(c, CY, 10); c.strokeStyle = CY; c.lineWidth = 4; c.beginPath(); c.arc(X - 6, F - 12, 12, 0, 6.283); c.stroke(); c.restore(); c.fillStyle = "#eef4ff"; c.beginPath(); c.moveTo(X - 30, F - 22); c.lineTo(X + 36, F - 34); c.lineTo(X - 14, F - 50); c.closePath(); c.fill(); c.fillStyle = MG; c.fillRect(X - 6, F - 36, 18, 4); c.save(); glow(c, CY, 10); c.fillStyle = CY; c.beginPath(); c.arc(X + 18, F - 34, 4, 0, 6.283); c.fill(); c.restore(); }
        else { c.strokeStyle = "#4e9a3c"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(X - 24, F - 26); c.quadraticCurveTo(X - 44, F - 30, X - 50, F - 14); c.stroke(); blob(c, X, F - 26, 28, 13, "#6cc24a", "#a6e57e", "#3f8a2c"); blob(c, X + 28, F - 34, 14, 11, "#6cc24a", "#a6e57e", "#3f8a2c"); c.strokeStyle = "#3f8a2c"; c.lineWidth = 5; for (const d of [-14, 10]) { c.beginPath(); c.moveTo(X + d, F - 16); c.lineTo(X + d - 8, F - 2); c.stroke(); } eyes(c, X + 30, F - 40, 4.5, 0.4); }
        break;
      case "armor":
        if (S) { c.strokeStyle = "#1d2a5e"; c.lineWidth = 7; for (const d of [-24, -8, 8, 24]) { c.beginPath(); c.moveTo(X + d, F - 26); c.lineTo(X + d * 1.3, F - 2); c.stroke(); } rr(c, X - 40, F - 66, 80, 44, 14, "#d5ddf0", "#1d2a5e", 3); rr(c, X - 30, F - 76, 46, 16, 6, "#1d2a5e"); c.save(); glow(c, MG, 12); rr(c, X + 4, F - 72, 10, 8, 3, MG); c.restore(); }
        else { c.strokeStyle = "#2b2233"; c.lineWidth = 5; for (const d of [-22, -6, 10]) { c.beginPath(); c.moveTo(X + d, F - 20); c.lineTo(X + d - 8, F - 2); c.stroke(); } blob(c, X - 4, F - 34, 42, 30, "#2f6e8f", "#6fb8d8", "#173a4e"); c.strokeStyle = "#173a4e"; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 4, F - 64); c.lineTo(X - 4, F - 6); c.stroke(); c.fillStyle = "#ffffff55"; c.beginPath(); c.ellipse(X - 18, F - 48, 10, 5, -0.5, 0, 6.283); c.fill(); blob(c, X + 38, F - 28, 14, 12, "#2b2233", "#4b3f56", "#15101c"); eyes(c, X + 40, F - 32, 4, 0.4); }
        break;
      case "shield":
        if (S) { feet("#1d2a5e", 12); bot(26, "#eef4ff", MG); c.save(); glow(c, CY, 16); c.fillStyle = "#22e4ff44"; c.strokeStyle = CY; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(X + 34 + Math.cos(a) * 22, F - 40 + Math.sin(a) * 26); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
        else { blob(c, X - 6, F - 14, 40, 12, "#c8b48a", "#e9dcbc", "#9c8660"); blob(c, X - 10, F - 44, 28, 28, "#d88a3a", "#f6b56a", "#a05a1a"); c.strokeStyle = "#8a4a14"; c.lineWidth = 3; c.beginPath(); for (let a = 0; a < 12; a += 0.3) c.lineTo(X - 10 + Math.cos(a) * a * 2.2, F - 44 + Math.sin(a) * a * 2.2); c.stroke(); eyes(c, X + 22, F - 36, 4); blob(c, X + 40, F - 34, 16, 22, "#a0703a", "#c99560", "#6b4520"); c.strokeStyle = "#6b4520"; c.lineWidth = 3; c.beginPath(); c.arc(X + 40, F - 34, 10, 0, 6.283); c.stroke(); }
        break;
      case "healer":
        if (S) { c.save(); glow(c, "#5cff8a", 18); c.strokeStyle = "#5cff8a"; c.lineWidth = 3; c.beginPath(); c.arc(X, F - 44, 36, 0, 6.283); c.stroke(); c.restore(); bot(26); c.fillStyle = "#5cff8a"; c.fillRect(X - 18, F - 48, 14, 5); c.fillRect(X - 13.5, F - 53, 5, 14); }
        else { feet("#e9dcc6", 10); rr(c, X - 14, F - 44, 28, 34, 10, "#f6ecd8", "#c8b89a", 2); eyes(c, X + 2, F - 30, 4); cheeks(c, X + 2, F - 22, 7); blob(c, X, F - 54, 36, 20, "#e0453a", "#ff7a6a", "#a02a20"); c.fillStyle = "#fff"; for (const [dx, dy, r] of [[-16, -58, 5], [4, -66, 4], [18, -54, 5], [-2, -52, 3]]) { c.beginPath(); c.arc(X + dx, F + dy, r, 0, 6.283); c.fill(); }
          c.save(); glow(c, "#5cff8a", 14); c.strokeStyle = "#5cff8a"; c.lineWidth = 2; c.beginPath(); c.arc(X, F - 40, 46, 0, 6.283); c.stroke(); c.restore(); }
        break;
      case "split":
        c.save(); if (S) glow(c, "#b04fff", 18);
        c.globalAlpha = 0.9; blob(c, X, F - 30, 40, 32, S ? "#8a3dff" : "#a05ad8", S ? "#d6a6ff" : "#e0b8ff", S ? "#4a1aa0" : "#6a2c9e"); c.restore();
        c.fillStyle = "#ffffff66"; c.beginPath(); c.ellipse(X - 14, F - 46, 10, 6, -0.5, 0, 6.283); c.fill(); c.beginPath(); c.arc(X + 20, F - 52, 4, 0, 6.283); c.fill(); eyes(c, X + 6, F - 32, 6); c.strokeStyle = "#3a1060"; c.lineWidth = 3; c.beginPath(); c.arc(X + 8, F - 20, 7, 0.2, 2.9); c.stroke();
        break;
      case "flyer":
        if (S) { c.save(); glow(c, CY, 14); blob(c, X, F - 48, 48, 14, "#d5ddf0", "#fff", "#7f8fb8"); c.restore(); blob(c, X, F - 58, 22, 16, "#9fe8ff", "#e9fbff", "#3aa6d0"); c.fillStyle = MG; for (const d of [-30, -10, 10, 30]) { c.beginPath(); c.arc(X + d, F - 46, 3.5, 0, 6.283); c.fill(); } eyes(c, X + 4, F - 60, 4); }
        else { c.fillStyle = "#c9b8e8"; c.globalAlpha = 0.95; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X - 6, F - 58 + s * 4, 38, 18, s * 0.5 - 0.2, 0, 6.283); c.fill(); } c.globalAlpha = 1; c.fillStyle = "#f2c94c"; c.beginPath(); c.arc(X - 22, F - 62, 6, 0, 6.283); c.arc(X + 4, F - 54, 5, 0, 6.283); c.fill(); blob(c, X + 10, F - 56, 18, 12, "#8d7a5e", "#b9a584", "#5e4e38"); eyes(c, X + 18, F - 60, 4.5, 0.4); c.strokeStyle = "#5e4e38"; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 20, F - 68); c.quadraticCurveTo(X + 26, F - 84, X + 34, F - 82); c.moveTo(X + 14, F - 68); c.quadraticCurveTo(X + 14, F - 86, X + 22, F - 88); c.stroke(); }
        break;
      case "boss":
        if (S) { c.save(); glow(c, MG, 20); blob(c, X, F - 40, 60, 22, "#d5ddf0", "#fff", "#6f7fa8"); c.restore(); blob(c, X, F - 58, 34, 26, "#1d2a5e", "#3a56a8", "#0b1230"); c.save(); glow(c, MG, 16); c.fillStyle = MG; c.beginPath(); c.arc(X - 10, F - 62, 6, 0, 6.283); c.arc(X + 14, F - 62, 6, 0, 6.283); c.fill(); c.restore(); c.strokeStyle = "#1d2a5e"; c.lineWidth = 6; for (const d of [-40, -14, 14, 40]) { c.beginPath(); c.moveTo(X + d, F - 26); c.lineTo(X + d * 1.2, F - 2); c.stroke(); } star(c, X, F - 92, 12, 5, "#ffd34d"); }
        else { feet("#3b3340", 22); blob(c, X - 2, F - 40, 46, 38, "#6d6474", "#9a909f", "#463e4c"); c.fillStyle = "#f4f0ea"; c.beginPath(); c.ellipse(X + 18, F - 58, 16, 22, 0.2, 0, 6.283); c.fill(); c.fillStyle = "#2b2530"; c.beginPath(); c.ellipse(X + 18, F - 64, 7, 15, 0.2, 0, 6.283); c.fill(); eyes(c, X + 18, F - 58, 5, 0.3);
          c.strokeStyle = "#2b2530"; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 8, F - 70); c.lineTo(X + 16, F - 66); c.moveTo(X + 30, F - 70); c.lineTo(X + 22, F - 66); c.stroke();
          c.fillStyle = "#ffd34d"; c.beginPath(); c.moveTo(X - 6, F - 80); c.lineTo(X - 2, F - 98); c.lineTo(X + 8, F - 86); c.lineTo(X + 16, F - 102); c.lineTo(X + 24, F - 86); c.lineTo(X + 34, F - 98); c.lineTo(X + 36, F - 80); c.fill(); c.fillStyle = "#e0453a"; c.beginPath(); c.arc(X + 16, F - 88, 3, 0, 6.283); c.fill();
          c.strokeStyle = "#7a4c26"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(X + 36, F - 34); c.lineTo(X + 54, F - 66); c.stroke(); blob(c, X + 56, F - 70, 9, 9, "#8c5a2e", "#b07a48", "#5e3a1a"); }
        break;
      case "burrow":
        if (S) { feet("#1d2a5e", 16); blob(c, X - 6, F - 32, 30, 24, "#9fb0d6", "#e6ecf8", "#5a6a98"); c.fillStyle = "#f2c94c"; c.beginPath(); c.moveTo(X + 22, F - 46); c.lineTo(X + 50, F - 32); c.lineTo(X + 22, F - 18); c.fill(); c.strokeStyle = "#a8740a"; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(X + 26 + i * 7, F - 42 + i * 3); c.lineTo(X + 26 + i * 7, F - 22 - i * 3); c.stroke(); } c.save(); glow(c, "#22e4ff", 10); c.fillStyle = "#22e4ff"; c.beginPath(); c.arc(X + 6, F - 40, 4, 0, 6.283); c.fill(); c.restore(); }
        else { feet("#4a3a4a", 14); blob(c, X, F - 30, 32, 26, "#5e4e5e", "#8a7a8a", "#3a2e3a"); blob(c, X + 28, F - 30, 10, 8, "#ffb3c0", "#ffd6dc", "#e08a9a"); c.fillStyle = "#f4f0ea"; for (const d of [-8, 8]) { c.beginPath(); c.ellipse(X - 14, F - 8, 7, 4, 0, 0, 6.283); c.ellipse(X + 18, F - 8, 7, 4, 0, 0, 6.283); c.fill(); } c.fillStyle = "#1d1a2b"; c.beginPath(); c.arc(X + 14, F - 40, 3, 0, 6.283); c.fill(); c.fillStyle = "#f2c94c"; c.beginPath(); c.moveTo(X - 10, F - 56); c.lineTo(X + 14, F - 56); c.lineTo(X + 2, F - 66); c.fill(); }
        break;
      case "stealth":
        if (S) { c.save(); glow(c, "#9a7aff", 18); c.fillStyle = "#3a2a6e"; c.beginPath(); c.moveTo(X - 24, F - 4); c.quadraticCurveTo(X - 30, F - 60, X, F - 66); c.quadraticCurveTo(X + 30, F - 60, X + 24, F - 4); c.lineTo(X + 12, F - 14); c.lineTo(X, F - 4); c.lineTo(X - 12, F - 14); c.closePath(); c.fill(); c.restore(); c.save(); glow(c, "#ff4fd8", 12); c.fillStyle = "#ff4fd8"; c.fillRect(X - 2, F - 48, 8, 4); c.fillRect(X + 12, F - 48, 8, 4); c.restore(); }
        else { c.strokeStyle = "#3a3048"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(X - 22, F - 30); c.quadraticCurveTo(X - 46, F - 30, X - 44, F - 54); c.stroke(); c.fillStyle = "#e8e0f0"; c.beginPath(); c.arc(X - 44, F - 56, 5, 0, 6.283); c.fill(); blob(c, X, F - 30, 26, 16, "#4a3e5e", "#6e6290", "#2a2238"); c.strokeStyle = "#2a2238"; c.lineWidth = 5; for (const d of [-14, 12]) { c.beginPath(); c.moveTo(X + d, F - 18); c.lineTo(X + d, F - 2); c.stroke(); } blob(c, X + 26, F - 40, 14, 12, "#4a3e5e", "#6e6290", "#2a2238"); c.fillStyle = "#4a3e5e"; c.beginPath(); c.moveTo(X + 18, F - 50); c.lineTo(X + 20, F - 64); c.lineTo(X + 28, F - 52); c.moveTo(X + 30, F - 50); c.lineTo(X + 36, F - 62); c.lineTo(X + 38, F - 48); c.fill(); c.fillStyle = "#ffe066"; c.beginPath(); c.ellipse(X + 30, F - 42, 3.5, 2, 0, 0, 6.283); c.fill(); }
        break;
      case "carrier":
        if (S) { c.save(); glow(c, "#22e4ff", 14); rr(c, X - 46, F - 70, 92, 30, 14, "#d5ddf0", "#1d2a5e", 3); c.restore(); rr(c, X - 30, F - 44, 60, 16, 6, "#1d2a5e"); c.fillStyle = "#ff4fd8"; for (const d of [-20, 0, 20]) { c.beginPath(); c.arc(X + d, F - 36, 4, 0, 6.283); c.fill(); } c.save(); glow(c, "#22e4ff", 12); c.fillStyle = "#22e4ff"; c.fillRect(X - 50, F - 60, 6, 10); c.restore(); }
        else { blob(c, X, F - 74, 40, 30, "#e0453a", "#ff8a7a", "#a02a20"); c.strokeStyle = "#f2c94c"; c.lineWidth = 3; for (const d of [-20, 0, 20]) { c.beginPath(); c.ellipse(X + d * 0.8, F - 74, 6, 29, 0, 0, 6.283); c.stroke(); } c.strokeStyle = "#6b4122"; c.lineWidth = 2; for (const d of [-22, 22]) { c.beginPath(); c.moveTo(X + d, F - 50); c.lineTo(X + d * 0.8, F - 30); c.stroke(); } rr(c, X - 30, F - 32, 60, 20, 6, "#8c5a2e", "#5a3a1c", 2); c.fillStyle = "#a79fb4"; for (const d of [-14, 0, 14]) { c.beginPath(); c.arc(X + d, F - 34, 7, 0, 6.283); c.fill(); } }
        break;
      case "ram":
        if (S) { c.fillStyle = "#1d2a5e"; for (const d of [-30, -10, 10, 30]) { c.beginPath(); c.arc(X + d, F - 8, 9, 0, 6.283); c.fill(); } rr(c, X - 44, F - 50, 80, 36, 10, "#c9d2e8", "#1d2a5e", 3); c.fillStyle = "#1d2a5e"; c.beginPath(); c.moveTo(X + 36, F - 48); c.lineTo(X + 58, F - 32); c.lineTo(X + 36, F - 16); c.fill(); c.save(); glow(c, "#ff4fd8", 12); c.fillStyle = "#ff4fd8"; c.fillRect(X - 30, F - 40, 40, 5); c.restore(); }
        else { c.fillStyle = "#5a3a1c"; for (const d of [-28, 24]) { c.beginPath(); c.arc(X + d, F - 10, 11, 0, 6.283); c.fill(); c.fillStyle = "#8c5a2e"; c.beginPath(); c.arc(X + d, F - 10, 5, 0, 6.283); c.fill(); c.fillStyle = "#5a3a1c"; } c.fillStyle = "#b0522d"; c.beginPath(); c.moveTo(X - 40, F - 22); c.lineTo(X - 30, F - 62); c.lineTo(X + 26, F - 62); c.lineTo(X + 36, F - 22); c.fill(); c.strokeStyle = "#7a3418"; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(X - 34 + i * 18, F - 22); c.lineTo(X - 28 + i * 16, F - 60); c.stroke(); }
          c.save(); c.translate(X, F - 38); rr(c, -40, -8, 96, 16, 8, "#8c5a2e", "#5a3a1c", 2); c.restore(); blob(c, X + 58, F - 38, 11, 11, "#9a9aa3", "#c4c4cc", "#6b6b75"); eyes(c, X - 6, F - 50, 4, 0.4); }
        break;
      case "drummer":
        if (S) { feet("#1d2a5e", 12); bot(26, "#eef4ff", "#ffd34d"); c.save(); glow(c, "#ffd34d", 14); c.strokeStyle = "#ffd34d"; c.lineWidth = 3; for (const r of [12, 20]) { c.beginPath(); c.arc(X, F - 70, r, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.restore(); }
        else { feet("#c9b8a8", 12); blob(c, X, F - 34, 24, 26, "#e9dccb", "#fff6ea", "#b8a890"); c.fillStyle = "#e9dccb"; c.beginPath(); c.ellipse(X - 8, F - 72, 6, 18, -0.2, 0, 6.283); c.ellipse(X + 8, F - 72, 6, 18, 0.2, 0, 6.283); c.fill(); eyes(c, X + 4, F - 42, 5); blob(c, X + 18, F - 24, 14, 10, "#c0392b", "#e86a5a", "#8e1f14"); c.strokeStyle = "#f2c94c"; c.lineWidth = 2; c.beginPath(); c.ellipse(X + 18, F - 30, 14, 4, 0, 0, 6.283); c.stroke(); c.strokeStyle = "#6b4122"; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 6, F - 46); c.lineTo(X + 20, F - 36); c.stroke(); }
        break;
      case "aegis":
        if (S) { c.save(); glow(c, "#5fc8ff", 18); blob(c, X, F - 48, 22, 22, "#eef4ff", "#fff", "#8fa0c8"); c.strokeStyle = "#5fc8ff"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(X + Math.cos(a) * 34, F - 48 + Math.sin(a) * 34); } c.closePath(); c.stroke(); c.restore(); c.save(); glow(c, "#5fc8ff", 10); c.fillStyle = "#5fc8ff"; c.beginPath(); c.arc(X + 6, F - 50, 5, 0, 6.283); c.fill(); c.restore(); }
        else { c.save(); glow(c, "#9fe8ff", 16); c.fillStyle = "#cdefff99"; for (const s2 of [-1, 1]) { c.beginPath(); c.ellipse(X + s2 * 16, F - 56, 16, 9, s2 * 0.5, 0, 6.283); c.fill(); } c.restore(); blob(c, X, F - 46, 16, 18, "#9fd6ff", "#e9f7ff", "#4fa3e0"); eyes(c, X + 3, F - 50, 4); cheeks(c, X + 3, F - 42, 6); c.strokeStyle = "#5fc8ff"; c.lineWidth = 3; c.beginPath(); c.arc(X, F - 46, 30, 0, 6.283); c.stroke(); }
        break;
      case "general":
        if (S) { c.strokeStyle = "#1d2a5e"; c.lineWidth = 7; for (const d of [-22, -6, 10, 26]) { c.beginPath(); c.moveTo(X + d, F - 26); c.lineTo(X + d * 1.2, F - 2); c.stroke(); } rr(c, X - 36, F - 66, 72, 42, 12, "#c0c8dc", "#1d2a5e", 3); rr(c, X - 26, F - 82, 52, 18, 6, "#1d2a5e"); star(c, X, F - 90, 9, 5, "#ffd34d"); c.save(); glow(c, "#ff4fd8", 10); rr(c, X + 4, F - 78, 14, 8, 3, "#ff4fd8"); c.restore(); }
        else { c.strokeStyle = "#2b2233"; c.lineWidth = 5; for (const d of [-20, -4, 12]) { c.beginPath(); c.moveTo(X + d, F - 20); c.lineTo(X + d - 8, F - 2); c.stroke(); } blob(c, X - 4, F - 36, 40, 30, "#8a8a94", "#c4c4cc", "#4a4a54"); c.strokeStyle = "#ffd34d"; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 4, F - 66); c.lineTo(X - 4, F - 6); c.stroke(); blob(c, X + 36, F - 30, 14, 12, "#2b2233", "#4b3f56", "#15101c"); eyes(c, X + 38, F - 34, 4, 0.4); star(c, X + 36, F - 50, 8, 5, "#ffd34d"); c.fillStyle = "#e0453a"; c.beginPath(); c.moveTo(X - 30, F - 60); c.lineTo(X - 30, F - 90); c.lineTo(X - 10, F - 82); c.lineTo(X - 30, F - 74); c.fill(); c.strokeStyle = "#6b4122"; c.lineWidth = 2; c.beginPath(); c.moveTo(X - 30, F - 56); c.lineTo(X - 30, F - 92); c.stroke(); }
        break;
      case "sapper":
        if (S) { feet("#1d2a5e", 10); bot(20, "#ffcf9a", "#ff4fd8"); c.save(); glow(c, "#ff8a3d", 12); c.fillStyle = "#ff8a3d"; c.beginPath(); c.arc(X - 18, F - 50, 8, 0, 6.283); c.fill(); c.restore(); }
        else { feet("#4a3a4a", 10); blob(c, X, F - 26, 22, 20, "#7a6a5a", "#a08a78", "#4e3e30"); eyes(c, X + 8, F - 32, 3.5); c.fillStyle = "#e0453a"; rr(c, X - 30, F - 44, 16, 22, 4, "#e0453a", "#8e1f14", 2); c.strokeStyle = "#3a2a1a"; c.lineWidth = 2; c.beginPath(); c.moveTo(X - 22, F - 44); c.quadraticCurveTo(X - 18, F - 56, X - 10, F - 54); c.stroke(); c.save(); glow(c, "#ffd34d", 10); c.fillStyle = "#ffd34d"; c.beginPath(); c.arc(X - 10, F - 54, 3, 0, 6.283); c.fill(); c.restore(); }
        break;
    }
    return c.canvas;
  }

  // ---- map ground (1280 x 704), decorated only off the road ----
  const LOOK = {
    cozy: [{ base: ["#9fd07e", "#87bf68"], dots: ["#b9e39a", "#7fb85e"], deco: "flower" }, { base: ["#93c97a", "#7cb565"], dots: ["#b0dc94", "#6aa456"], deco: "reed", water: true },
           { base: ["#eef5fb", "#d9e8f2"], dots: ["#ffffff", "#c9dcea"], deco: "pine" }, { base: ["#e2a35c", "#cf8a45"], dots: ["#f0bd7a", "#b8703a"], deco: "leaf" },
           { base: ["#3f6a5a", "#2a4a40"], dots: ["#4f7f6a", "#22403a"], deco: "glow" }, { base: ["#f4f8fc", "#dde9f2"], dots: ["#ffffff", "#cddff0"], deco: "pine" },
           { base: ["#a3d17e", "#8cbf68"], dots: ["#bde39a", "#7cae58"], deco: "flower" }, { base: ["#b9b0a0", "#9e9484"], dots: ["#c9c0b0", "#8a8070"], deco: "cobble" },
           { base: ["#a9d88a", "#8cc470"], dots: ["#c4e8a6", "#7cb460"], deco: "flower" }, { base: ["#9fd07e", "#87bf68"], dots: ["#b9e39a", "#7fb85e"], deco: "flower" },
           { base: ["#d9c08a", "#c4a870"], dots: ["#e8d4a6", "#b09460"], deco: "leaf" }, { base: ["#8fbf9a", "#76a884"], dots: ["#a6d4b0", "#5e8f6c"], deco: "reed" }, { base: ["#a8c4a0", "#8aa884"], dots: ["#c0d8b8", "#6e8c68"], deco: "reed" }],
    space: [{ base: ["#121c44", "#0b1230"], dots: ["#1c2a5c", "#0a1028"], deco: "panel" }, { base: ["#4a4f5e", "#373b48"], dots: ["#5d6274", "#2e313c"], deco: "crater" },
            { base: ["#1d4f74", "#123756"], dots: ["#2a6a96", "#0e2c46"], deco: "crystal" }, { base: ["#2a1450", "#1a0c36"], dots: ["#3c1f6e", "#140828"], deco: "nebula" },
            { base: ["#1a1d26", "#0c0e14"], dots: ["#262a36", "#08090e"], deco: "crater" }, { base: ["#2a5a80", "#1a3d5c"], dots: ["#3a72a0", "#14324c"], deco: "crystal" },
            { base: ["#141f4a", "#0b1230"], dots: ["#1c2a5c", "#0a1028"], deco: "panel" }, { base: ["#2e3550", "#1c2238"], dots: ["#3a4466", "#161b2e"], deco: "panel" },
            { base: ["#141f4a", "#0b1230"], dots: ["#1c2a5c", "#0a1028"], deco: "panel" }, { base: ["#22264a", "#141634"], dots: ["#2e335c", "#0e1026"], deco: "crater" },
            { base: ["#3a2a1a", "#241a10"], dots: ["#4a3a2a", "#1a120a"], deco: "crater" }, { base: ["#1d3f4a", "#102a33"], dots: ["#2a5260", "#0a1e26"], deco: "crystal" }, { base: ["#2a1d4a", "#180f33"], dots: ["#3a2a60", "#100a26"], deco: "nebula" }],
  };
  function roadSet(mi) {
    const road = new Set();
    for (const wp of MAPS[mi].paths) for (let i = 0; i < wp.length - 1; i++) { let [x, y] = wp[i]; const [x2, y2] = wp[i + 1]; const sx = Math.sign(x2 - x), sy = Math.sign(y2 - y);
      for (;;) { road.add(x + "," + y); if (x === x2 && y === y2) break; x += sx; y += sy; } }
    return road;
  }
  function ground(mi) {
    const t = th(), L = LOOK[t][mi], cv = mk(W, H), c = cv.getContext("2d"), R = rnd(mi * 97 + (t === "space" ? 7 : 3)), road = roadSet(mi);
    const g = c.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * 0.7); g.addColorStop(0, L.base[0]); g.addColorStop(1, L.base[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = L.dots[i % 2]; c.globalAlpha = 0.35; c.beginPath(); c.arc(R() * W, R() * H, 3 + R() * 14, 0, 6.283); c.fill(); } c.globalAlpha = 1;
    if (t === "space") for (let i = 0; i < 260; i++) { c.fillStyle = R() < 0.2 ? "#ff9ff0" : "#cfefff"; c.globalAlpha = 0.3 + R() * 0.6; c.fillRect(R() * W, R() * H, 1.6, 1.6); } c.globalAlpha = 1;
    if (L.deco === "panel") { c.strokeStyle = "#22e4ff22"; c.lineWidth = 2; for (let x = 0; x <= W; x += TILE) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += TILE) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }
    if (L.water) { c.fillStyle = "#6fc3ea"; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 40) c.lineTo(x, H - 26 - Math.sin(x / 90) * 10); c.lineTo(W, H); c.fill(); c.strokeStyle = "#ffffffaa"; c.lineWidth = 2; for (let x = 40; x < W; x += 160) { c.beginPath(); c.moveTo(x, H - 12); c.lineTo(x + 30, H - 12); c.stroke(); } }
    const G0 = MAPS[mi].grid, cz = t === "cozy";
    const free = (x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); return !road.has(tx + "," + ty) && (G0[ty] || "")[tx] === "."; };
    // terrain tiles from the map grid
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const ch = G0[ty][tx], x = tx * TILE, y = ty * TILE, cx = x + 32, cy = y + 32; if (road.has(tx + "," + ty)) continue;
      if (ch === "h" || ch === "S") { c.fillStyle = "#0000002a"; rr(c, x + 3, y + 7, 60, 58, 12, "#0000002a"); rr(c, x + 2, y + 2, 60, 56, 12, cz ? "#c9b58a" : "#3a4a7a"); rr(c, x + 6, y + 4, 52, 48, 10, cz ? (mi === 5 ? "#ffffff" : "#b5d98f") : "#25336a"); if (!cz) { c.strokeStyle = "#22e4ff55"; c.lineWidth = 2; c.strokeRect(x + 8, y + 6, 48, 44); } }
      if (ch === "w") { rr(c, x, y, 64, 64, 6, cz ? "#5fb3e0" : "#4a1a8a"); c.strokeStyle = cz ? "#ffffff88" : "#ff4fd888"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 10, y + 22); c.quadraticCurveTo(x + 20, y + 16, x + 30, y + 22); c.moveTo(x + 30, y + 44); c.quadraticCurveTo(x + 40, y + 38, x + 52, y + 44); c.stroke(); }
      if (ch === "f") { const R2 = rnd(tx * 31 + ty * 7 + 1); for (let k = 0; k < 3; k++) { const px = x + 14 + R2() * 36, py = y + 20 + R2() * 34;
          if (cz) { if (mi === 5 || mi === 2) { c.fillStyle = "#3f7a52"; c.beginPath(); c.moveTo(px, py - 30); c.lineTo(px - 14, py); c.lineTo(px + 14, py); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(px, py - 30); c.lineTo(px - 6, py - 18); c.lineTo(px + 6, py - 18); c.fill(); } else { c.fillStyle = "#6b4122"; c.fillRect(px - 2, py - 4, 4, 10); blob(c, px, py - 12, 15, 14, mi === 3 ? "#d0632a" : mi === 4 ? "#2f5a48" : "#4c8f3a", mi === 3 ? "#f0a050" : "#6fb556", mi === 3 ? "#8a3410" : "#2f6b22"); } }
          else { c.save(); glow(c, mi === 3 ? "#c04fff" : "#22e4ff", 10); c.fillStyle = mi === 3 ? "#8a3dff" : "#5fc8ff"; c.beginPath(); c.moveTo(px, py - 30); c.lineTo(px + 8, py); c.lineTo(px - 8, py); c.fill(); c.restore(); } } }
      if (ch === "r") { if (MAPS[mi].castle) { rr(c, x, y, 64, 64, 2, cz ? "#a89c8c" : "#3a4466"); c.strokeStyle = cz ? "#7a6e60" : "#22e4ff44"; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x, y + k * 16); c.lineTo(x + 64, y + k * 16); c.stroke(); c.beginPath(); c.moveTo(x + (k % 2) * 16 + 8, y + k * 16); c.lineTo(x + (k % 2) * 16 + 8, y + k * 16 + 16); c.moveTo(x + (k % 2) * 16 + 40, y + k * 16); c.lineTo(x + (k % 2) * 16 + 40, y + k * 16 + 16); c.stroke(); } }
        else { blob(c, cx - 8, cy + 4, 20, 16, cz ? "#9a8e80" : "#3a3f5a", cz ? "#c4b8a8" : "#5a6080", cz ? "#6a6056" : "#22263a"); blob(c, cx + 12, cy - 6, 14, 12, cz ? "#8a7e70" : "#3a3f5a", cz ? "#b4a898" : "#5a6080", cz ? "#5a5046" : "#22263a"); } }
      if (ch === "o") { if (cz) { c.fillStyle = "#6b4a2e"; c.beginPath(); c.ellipse(cx, cy + 4, 28, 22, 0, 0, 6.283); c.fill(); c.strokeStyle = "#4e3320"; c.lineWidth = 3; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(cx - 20, cy + 4 + k * 10); c.lineTo(cx + 20, cy + 4 + k * 10); c.stroke(); }
          for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) { const px = cx + j * 13, py = cy + 1 + k * 10; c.strokeStyle = "#5fae45"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px, py + 3); c.lineTo(px, py - 6); c.stroke(); c.fillStyle = "#7fd36b"; c.beginPath(); c.ellipse(px - 3, py - 6, 3.5, 2, -0.6, 0, 6.283); c.ellipse(px + 3, py - 6, 3.5, 2, 0.6, 0, 6.283); c.fill(); } }
        else { c.save(); glow(c, "#ff4fd8", 14); c.fillStyle = "#3a1060"; c.beginPath(); c.ellipse(cx, cy + 6, 26, 14, 0, 0, 6.283); c.fill(); c.fillStyle = "#ff4fd8"; for (const [dx, h] of [[-10, 18], [2, 26], [12, 16]]) { c.beginPath(); c.moveTo(cx + dx, cy + 6 - h); c.lineTo(cx + dx + 5, cy + 6); c.lineTo(cx + dx - 5, cy + 6); c.fill(); } c.restore(); } }
      if (ch === "d") { if (cz) { rr(c, x + 8, y + 18, 26, 26, 3, "#b07a48", "#6b4122", 2); rr(c, x + 30, y + 26, 24, 22, 3, "#c98a4e", "#6b4122", 2); rr(c, x + 18, y + 6, 22, 18, 3, "#a0703a", "#6b4122", 2); c.fillStyle = "#e0453a"; c.fillRect(x + 6, y + 2, 4, 20); c.beginPath(); c.moveTo(x + 10, y + 2); c.lineTo(x + 22, y + 7); c.lineTo(x + 10, y + 12); c.fill(); }
        else { rr(c, x + 8, y + 14, 48, 36, 6, "#1d2a5e", "#22e4ff", 2); c.save(); glow(c, "#22e4ff", 10); c.fillStyle = "#22e4ff"; c.font = "bold 18px system-ui"; c.textAlign = "center"; c.fillText("⬢", cx, cy + 6); c.restore(); } }
      if (ch === "s" || ch === "S") { const py = ch === "S" ? cy - 4 : cy; c.save(); if (!cz) glow(c, "#22e4ff", 10); c.fillStyle = cz ? "#d8ccb4" : "#16224c"; c.beginPath(); c.ellipse(cx, py + 6, 26, 14, 0, 0, 6.283); c.fill(); c.strokeStyle = cz ? "#9a8a6a" : "#22e4ff"; c.lineWidth = 3; c.stroke(); c.restore(); }
    }
    for (let i = 0; i < 70; i++) {
      const x = 20 + R() * (W - 40), y = 20 + R() * (H - 40); if (!free(x, y)) continue;
      const edge = Math.min(x, y, W - x, H - y) < 70;
      switch (L.deco) {
        case "flower": { const col = ["#ff8fa3", "#fff3a0", "#b9a6ff", "#ffffff"][i % 4]; c.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * 1.257; c.beginPath(); c.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 0, 6.283); c.fill(); } c.fillStyle = "#f2b630"; c.beginPath(); c.arc(x, y, 2.6, 0, 6.283); c.fill(); if (edge && i % 3 === 0) { blob(c, x, y, 26, 20, "#5f9e45", "#86c467", "#3d7a2c"); } break; }
        case "reed": c.strokeStyle = "#4f8a36"; c.lineWidth = 3; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * 5, y + 10); c.quadraticCurveTo(x + k * 8, y - 6, x + k * 10, y - 16); c.stroke(); } if (i % 4 === 0) { c.fillStyle = "#8a7a6a"; c.beginPath(); c.ellipse(x + 14, y + 8, 8, 5, 0, 0, 6.283); c.fill(); } break;
        case "pine": if (edge || i % 5 === 0) { c.fillStyle = "#3f7a52"; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, y - 34 + k * 12); c.lineTo(x - 16 + k * 2, y - 8 + k * 10); c.lineTo(x + 16 - k * 2, y - 8 + k * 10); c.fill(); } c.fillStyle = "#fff"; c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x - 7, y - 22); c.lineTo(x + 7, y - 22); c.fill(); } else { c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(x, y, 18, 7, 0, 0, 6.283); c.fill(); } break;
        case "leaf": c.fillStyle = ["#e0602e", "#f2b630", "#b8452a"][i % 3]; c.beginPath(); c.ellipse(x, y, 7, 4, R() * 3, 0, 6.283); c.fill(); if (edge && i % 3 === 0) { blob(c, x, y, 24, 16, "#a0522d", "#c97a4a", "#6e3418"); } break;
        case "panel": if (i % 3 === 0) { c.save(); glow(c, i % 2 ? "#22e4ff" : "#ff4fd8", 10); c.fillStyle = i % 2 ? "#22e4ff" : "#ff4fd8"; c.fillRect(x, y, 6, 6); c.restore(); } else { rr(c, x - 12, y - 8, 24, 16, 3, "#1a2a62", "#22e4ff33", 1); } break;
        case "glow": c.save(); glow(c, "#ffe066", 10); c.fillStyle = "#ffe066"; c.beginPath(); c.arc(x, y, 2.2, 0, 6.283); c.fill(); c.restore(); if (edge && i % 3 === 0) { blob(c, x, y, 24, 18, "#2f5a48", "#4a7a62", "#1a3a2c"); } break;
        case "cobble": c.fillStyle = i % 2 ? "#a89c8c" : "#c4b8a8"; c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, 6.283); c.fill(); break;
        case "crater": c.fillStyle = "#2e313c"; c.beginPath(); c.ellipse(x, y, 10 + (i % 4) * 5, 6 + (i % 4) * 3, 0, 0, 6.283); c.fill(); c.strokeStyle = "#6a7082"; c.lineWidth = 2; c.stroke(); break;
        case "crystal": c.save(); glow(c, "#7fe0ff", 12); c.fillStyle = i % 2 ? "#9fe8ff" : "#5fc8ff"; c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 7, y); c.lineTo(x, y + 6); c.lineTo(x - 7, y); c.fill(); c.restore(); break;
        case "nebula": c.save(); glow(c, "#c04fff", 16); c.fillStyle = i % 2 ? "#8a3dff" : "#c04fff"; c.beginPath(); c.ellipse(x, y, 9, 6, R() * 3, 0, 6.283); c.fill(); c.restore(); break;
      }
    }
    return cv;
  }

  function get(key, make) { const k = key + "|" + th(); return cache[k] || (cache[k] = make()); }
  return {
    tower: t => get("t" + t, () => tower(t)),
    enemy: t => get("e" + t, () => enemy(t)),
    soldier: () => get("soldier", () => soldier()),
    ground: mi => get("m" + mi, () => ground(mi)),
    icon: (kind, t) => get("i" + kind + t, () => (kind === "t" ? tower(t) : enemy(t)).toDataURL()),
    thumb: mi => get("th" + mi, () => { const s = mk(320, 176), c = s.getContext("2d"); c.drawImage(ground(mi), 0, 0, 320, 176); return s.toDataURL("image/jpeg", 0.8); }),
  };
})();
