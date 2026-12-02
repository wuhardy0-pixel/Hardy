// =============================================
// VFX.JS — a picture for every move (2026-12-02)
// battleFx(battle, moveName, fromEnemy) starts one; drawBattleFx(ctx, battle, W, H) draws them
// on top of the creatures. Purely visual: nothing here changes damage, turns or rules.
// =============================================

// which animation each move plays (by move name, so copied moves look right too)
const MOVE_FX = {
    'Laser Paws': 'laser', 'Static Charge': 'zap', 'Electro Blast': 'storm', 'CopyBara': 'copy',
    'Twirling Air': 'tornado', 'Sky Dive': 'skydive', 'Wind Slash': 'windblades',
    'Love Punch': 'lovepunch', 'Love Potion Strike': 'lovepotion', 'Heart Crush': 'heartcrush', 'Charm Wave': 'charmwave',
    'Water Hooves': 'hooves', 'Water Blast': 'waterjet', 'Aqua Slap': 'aquaslap',
    'Fire Shot': 'fireball', 'Flame Bite': 'flamebite', 'Fire Spin': 'firespin', 'Invisible Fire': 'ghostfire',
    'Hand Bubbles': 'bubbles', 'Suction Cup': 'suction', 'Ink Bubble': 'ink', 'Tentacle Slam': 'tentacle',
    'Hoove Kick': 'kick', 'Head Butt': 'headbutt', 'Stomp': 'stomp', 'Twirling Punch': 'twirlpunch',
    'Hypno Ring': 'hypnoring', 'Hypno Wave': 'hypnowave', 'Mind Crush': 'mindcrush',
    'Leaf Slash': 'leafslash', 'Vine Whip': 'vinewhip', 'Petal Storm': 'petalstorm', 'Leaf Guard': 'leafguard',
    'Cuteness': 'cuteness', 'Peck': 'peck', 'Dodge': 'dodge', 'Adorable Rampage': 'rampage',
    'Mushroom Slash': 'mushroom', 'Stone Guard': 'stoneguard', 'Summoning': 'summon',
    'Claw Swipe': 'claw', 'Tail Wrap': 'tailwrap',
};
const TYPE_FX = { fire: 'fireball', water: 'waterjet', electric: 'zap', grass: 'leafslash', air: 'windblades',
    fairy: 'charmwave', hypno: 'hypnoring', poison: 'mushroom', rock: 'stoneguard', ghost: 'summon' };
// how long each one lasts (ms)
const FX_MS = { storm: 1700, rampage: 1600, summon: 1500, petalstorm: 1400, firespin: 1300, tornado: 1300,
    mindcrush: 1300, hypnowave: 1300, laser: 1100, skydive: 1100, waterjet: 1100, lovepotion: 1300 };
const FX_SELF = { leafguard: 1, dodge: 1, copy: 1, stoneguard: 1 };   // drawn on the user, not the target

function battleFx(battle, moveName, type, fromEnemy) {
    if (!battle) return;
    const k = MOVE_FX[moveName] || TYPE_FX[type] || 'hit';
    (battle.fx = battle.fx || []).push({ k, start: performance.now(), enemy: !!fromEnemy, seed: Math.random() * 1000 });
}
function battleFxNamed(battle, k, fromEnemy) {
    if (!battle) return;
    (battle.fx = battle.fx || []).push({ k, start: performance.now(), enemy: !!fromEnemy, seed: Math.random() * 1000 });
}

// ---------- little drawing helpers ----------
const _fx = {
    c01: v => v < 0 ? 0 : v > 1 ? 1 : v,
    lerp: (a, b, t) => a + (b - a) * t,
    ease: t => t * t * (3 - 2 * t),
};
function _fxCircle(ctx, x, y, r, col) { if (r <= 0) return; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function _fxRing(ctx, x, y, r, col, w, a) { if (a <= 0 || r <= 0) return; ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.5, w); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
function _fxCover(ctx, W, H, col, a) { if (a <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H * 0.72); ctx.globalAlpha = 1; }
function _fxGlow(ctx, col, b) { ctx.shadowColor = col; ctx.shadowBlur = b; }
function _fxBolt(ctx, x1, y1, x2, y2, seg, jit, col, w, seed) {
    let s = Math.floor(seed * 9301) % 233280;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
    const pts = [[x1, y1]];
    for (let i = 1; i < seg; i++) { const t = i / seg; pts.push([_fx.lerp(x1, x2, t) + rnd() * jit, _fx.lerp(y1, y2, t) + rnd() * jit * 0.5]); }
    pts.push([x2, y2]);
    for (const [lw, c] of [[w * 2.6, col], [w, '#ffffff']]) {
        ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
    }
}
function _fxHeart(ctx, x, y, s, col) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
    ctx.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s, y - s * 0.4, x, y + s * 0.35);
    ctx.fill();
}
function _fxStar(ctx, x, y, r, col, rot) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = rot + i / 10 * Math.PI * 2; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
}
function _fxLeaf(ctx, x, y, s, rot, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,80,30,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
    ctx.restore();
}
// burst of dots from a point, worked out from time alone (no stored particles)
function _fxBurst(ctx, x, y, q, n, dist, size, cols, seed, grav) {
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + seed, d = dist * q * (0.6 + ((i * 37 + seed) % 10) / 25);
        _fxCircle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + (grav || 0) * q * q, size * (1 - q * 0.8), cols[i % cols.length]);
    }
}
// something flying from A to B along an arc; returns where it is (or null)
function _fxFly(A, B, q, arc) {
    if (q <= 0 || q >= 1) return null;
    return { x: _fx.lerp(A.x, B.x, q), y: _fx.lerp(A.y, B.y, q) - Math.sin(q * Math.PI) * (arc || 0) };
}

// ---------- the effects ----------
function drawBattleFx(ctx, battle, W, H) {
    if (!battle || !battle.fx || !battle.fx.length) return;
    const now = performance.now();
    const P = { x: W * 0.3, y: H * 0.5 + 12 }, E = { x: W * 0.65, y: H * 0.28 + 10 };
    const { c01, lerp, ease } = _fx;
    battle.fx = battle.fx.filter(f => {
        const D = FX_MS[f.k] || 900, el = now - f.start, p = c01(el / D);
        const A = f.enemy ? E : P, T = f.enemy ? P : E, B = FX_SELF[f.k] ? A : T;
        const dx = B.x - A.x, dy = B.y - A.y, ang = Math.atan2(dy, dx), fr = el / 16.7, sd = f.seed;
        ctx.save();
        switch (f.k) {
        case 'hit': { const s = ease(c01(p * 2.2)); ctx.globalAlpha = 1 - p; _fxGlow(ctx, '#fff', 12); _fxStar(ctx, B.x, B.y, 40 * s, '#ffffff', sd); break; }
        case 'miss': { ctx.globalAlpha = 1 - p; ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px "Press Start 2P", monospace'; ctx.textAlign = 'center';
            ctx.fillText('MISS', B.x + 30, B.y - 40 - p * 30); for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(226,232,240,.7)'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(B.x - 50 + p * 80, B.y - 20 + i * 18); ctx.lineTo(B.x - 10 + p * 80, B.y - 20 + i * 18); ctx.stroke(); } break; }
        // ---- electric ----
        case 'zap': { _fxGlow(ctx, '#facc15', 18);
            if (p < 0.85) { ctx.globalAlpha = Math.floor(fr) % 6 < 4 ? 1 : 0.55; _fxBolt(ctx, A.x, A.y - 10, B.x, B.y, 9, 40, '#facc15', 3, Math.floor(fr / 3) + sd); _fxBolt(ctx, A.x, A.y - 10, B.x, B.y, 7, 55, '#fde047', 2, Math.floor(fr / 3) + sd + 7); }
            if (p > 0.3) _fxRing(ctx, B.x, B.y, 26 + (fr * 4) % 36, '#fef08a', 3, 0.8 * (1 - p));
            if (el < 90) _fxCover(ctx, W, H, '#fef9c3', 0.25);
            break; }
        case 'laser': { _fxGlow(ctx, '#38bdf8', 26);
            if (p < 0.25) { const q = p / 0.25; _fxCircle(ctx, A.x, A.y - 6, 6 + q * 16, '#e0f2fe'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + fr * 0.25, r = 60 * (1 - q); _fxCircle(ctx, A.x + Math.cos(a) * r, A.y - 6 + Math.sin(a) * r, 3, '#7dd3fc'); } }
            else { const q = (p - 0.25) / 0.75, a = q > 0.75 ? (1 - q) / 0.25 : 1, w = 9 + Math.sin(fr * 0.9) * 3; ctx.globalAlpha = a;
                for (const [lw, c] of [[w * 2.4, '#0ea5e9'], [w, '#e0f2fe']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round';
                    ctx.beginPath(); ctx.moveTo(A.x + 8, A.y - 18); ctx.lineTo(B.x - 4, B.y - 8); ctx.moveTo(A.x - 4, A.y - 10); ctx.lineTo(B.x + 6, B.y + 4); ctx.stroke(); }
                _fxBurst(ctx, B.x, B.y, (fr * 0.05) % 1, 10, 60, 5, ['#7dd3fc', '#ffffff'], sd); _fxCover(ctx, W, H, '#38bdf8', 0.12 * a); }
            break; }
        case 'storm': { const dark = Math.sin(Math.PI * c01(p * 1.12)) * 0.6; _fxCover(ctx, W, H, '#020617', dark);
            ctx.strokeStyle = `rgba(186,230,253,${dark * 0.9})`; ctx.lineWidth = 2; ctx.beginPath();
            for (let i = 0; i < 60; i++) { const rx = ((i * 97 + sd) % (W + 160)) - 80 + (fr * 6) % 40, ry = ((i * 53 + fr * 16) % (H * 0.72 + 200)) - 160; ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22); } ctx.stroke();
            const cy = Math.max(30, B.y - 120), ca = c01(p * 4) * (p > 0.9 ? (1 - p) / 0.1 : 1); ctx.globalAlpha = ca;
            for (let i = 0; i < 7; i++) _fxCircle(ctx, B.x + (i - 3) * 28, cy + Math.sin(i * 1.7) * 10, 28 + (i * 13) % 12, i % 2 ? '#334155' : '#1e293b');
            _fxCircle(ctx, B.x, cy - 10, 26, '#475569'); ctx.globalAlpha = 1;
            for (const [s, e] of [[0.28, 0.38], [0.48, 0.58], [0.66, 0.8]]) { if (p < s || p > e) continue;
                _fxGlow(ctx, '#fde047', 28); _fxBolt(ctx, B.x + (sd % 30) - 15, cy + 16, B.x, B.y - 6, 8, 40, '#fde047', 3.5, Math.floor(fr / 2) + s * 100);
                if (p < s + 0.03) _fxCover(ctx, W, H, '#ffffff', 0.55); _fxRing(ctx, B.x, B.y, 24 + (p - s) / (e - s) * 60, '#fef08a', 5, 1 - (p - s) / (e - s)); }
            break; }
        // ---- air ----
        case 'tornado': { const a = p < 0.15 ? p / 0.15 : p > 0.85 ? (1 - p) / 0.15 : 1; ctx.globalAlpha = a;
            for (let i = 0; i < 12; i++) { const t = i / 12, rr = 10 + t * 52, yy = B.y + 40 - t * 140, ox = Math.sin(fr * 0.35 + t * 5) * 10 * (1 - t * 0.3);
                ctx.strokeStyle = i % 2 ? 'rgba(226,232,240,.85)' : 'rgba(165,243,252,.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(B.x + ox, yy, rr, rr * 0.28, 0, 0, Math.PI * 2); ctx.stroke(); }
            for (let i = 0; i < 8; i++) { const an = fr * 0.25 + i * 0.8, t = (i / 8 + p) % 1; _fxCircle(ctx, B.x + Math.cos(an) * (16 + t * 46), B.y + 40 - t * 130, 3, '#f1f5f9'); }
            break; }
        case 'skydive': { if (p < 0.45) { const q = p / 0.45; ctx.globalAlpha = 1 - q; _fxCircle(ctx, A.x, A.y - q * 120, 18, 'rgba(226,232,240,.5)');
                ctx.strokeStyle = 'rgba(226,232,240,.8)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(A.x - 20 + i * 13, A.y - q * 120 + 20); ctx.lineTo(A.x - 20 + i * 13, A.y - q * 120 + 60); ctx.stroke(); } }
            else { const q = (p - 0.45) / 0.55, sx = B.x + 70 - q * 70, sy = lerp(-30, B.y, c01(q * 1.6));
                _fxGlow(ctx, '#e0f2fe', 16); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx + 30, sy - 90); ctx.lineTo(sx, sy); ctx.stroke();
                _fxCircle(ctx, sx, sy, 10, '#ffffff'); if (q > 0.6) { const r = (q - 0.6) / 0.4; _fxRing(ctx, B.x, B.y + 10, 20 + r * 70, '#e2e8f0', 6 * (1 - r), 1 - r); _fxBurst(ctx, B.x, B.y + 20, r, 12, 70, 5, ['#e2e8f0', '#cbd5e1'], sd, 30); } }
            break; }
        case 'windblades': { _fxGlow(ctx, '#e0f2fe', 10);
            for (let i = 0; i < 3; i++) { const q = c01(p * 1.6 - i * 0.22), pos = _fxFly(A, B, q, 0); if (!pos) continue;
                ctx.save(); ctx.translate(pos.x, pos.y + (i - 1) * 22); ctx.rotate(ang); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-8, 0, 22, -1.1, 1.1); ctx.stroke();
                ctx.strokeStyle = 'rgba(125,211,252,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-18, 0, 18, -1, 1); ctx.stroke(); ctx.restore(); }
            if (p > 0.6) { const q = (p - 0.6) / 0.4; ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(B.x - 40, B.y - 30 + i * 22); ctx.lineTo(B.x + 40, B.y - 40 + i * 22); ctx.stroke(); } }
            break; }
        // ---- fairy ----
        case 'lovepunch': { if (p < 0.5) { const pos = _fxFly(A, B, p / 0.5, 30); if (pos) { _fxGlow(ctx, '#f472b6', 18); _fxHeart(ctx, pos.x, pos.y, 18, '#f472b6'); _fxCircle(ctx, pos.x, pos.y - 6, 4, '#fff'); } }
            else { const q = (p - 0.5) / 0.5; _fxGlow(ctx, '#f9a8d4', 20); ctx.globalAlpha = 1 - q; _fxHeart(ctx, B.x, B.y, 20 + q * 50, '#f472b6');
                _fxStar(ctx, B.x, B.y, 46 * (1 - q * 0.5), '#ffffff', sd); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; _fxHeart(ctx, B.x + Math.cos(a) * q * 80, B.y + Math.sin(a) * q * 60, 7, '#fbcfe8'); } }
            break; }
        case 'lovepotion': { if (p < 0.4) { const pos = _fxFly(A, B, p / 0.4, 90); if (pos) { ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(fr * 0.3);
                    ctx.fillStyle = '#f9a8d4'; ctx.beginPath(); ctx.arc(0, 4, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-4, -12, 8, 9); ctx.restore(); } }
            else { const q = (p - 0.4) / 0.6; _fxCover(ctx, W, H, '#f472b6', 0.15 * Math.sin(Math.PI * q)); _fxCircle(ctx, B.x, B.y, 50 * Math.sin(Math.PI * q), 'rgba(249,168,212,.35)');
                for (let i = 0; i < 12; i++) { const t = (q * 1.5 + i / 12) % 1, xx = B.x + Math.sin(i * 2.1 + fr * 0.05) * 50; ctx.globalAlpha = Math.sin(Math.PI * t) * (1 - q * 0.5); _fxHeart(ctx, xx, B.y + 30 - t * 110, 6 + (i % 3) * 3, i % 2 ? '#f472b6' : '#fbcfe8'); } }
            break; }
        case 'heartcrush': { const q = c01(p * 1.15); _fxGlow(ctx, '#f472b6', 16);
            if (q < 0.55) { const s = ease(q / 0.55); _fxHeart(ctx, B.x, B.y, 16 + s * 36, '#db2777'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(B.x, B.y - 30 * s); ctx.lineTo(B.x - 6, B.y - 12); ctx.lineTo(B.x + 5, B.y); ctx.lineTo(B.x - 2, B.y + 10); ctx.stroke(); }
            else { const r = (q - 0.55) / 0.45; ctx.globalAlpha = 1 - r; for (const s of [-1, 1]) { ctx.save(); ctx.translate(B.x + s * r * 40, B.y + r * r * 40); ctx.rotate(s * r * 0.8); _fxHeart(ctx, 0, 0, 44, '#db2777'); ctx.restore(); }
                _fxBurst(ctx, B.x, B.y, r, 16, 80, 6, ['#fbcfe8', '#f472b6', '#ffffff'], sd); }
            break; }
        case 'charmwave': { _fxGlow(ctx, '#f9a8d4', 12);
            for (let i = 0; i < 4; i++) { const q = c01(p * 1.6 - i * 0.18); if (q <= 0 || q >= 1) continue; const cx = lerp(A.x, B.x, q), cy = lerp(A.y, B.y, q);
                _fxRing(ctx, cx, cy, 14 + q * 20, i % 2 ? '#f9a8d4' : '#c4b5fd', 4, 1 - q * 0.6); _fxHeart(ctx, cx, cy, 6, '#fce7f3'); }
            if (p > 0.6) _fxBurst(ctx, B.x, B.y, (p - 0.6) / 0.4, 10, 60, 4, ['#f9a8d4', '#ffffff'], sd);
            break; }
        case 'cuteness': { const a = Math.sin(Math.PI * p); _fxCover(ctx, W, H, '#fbcfe8', 0.25 * a); _fxGlow(ctx, '#fff', 14);
            for (let i = 0; i < 14; i++) { const an = i / 14 * 6.283 + fr * 0.04, r = 50 + Math.sin(fr * 0.1 + i) * 10; ctx.globalAlpha = a;
                (i % 2 ? _fxHeart(ctx, A.x + Math.cos(an) * r, A.y + Math.sin(an) * r * 0.7, 7, '#f472b6') : _fxStar(ctx, A.x + Math.cos(an) * r, A.y + Math.sin(an) * r * 0.7, 7, '#fef08a', fr * 0.1)); }
            ctx.globalAlpha = a; for (let i = 0; i < 3; i++) _fxStar(ctx, B.x - 24 + i * 24, B.y - 60 + Math.sin(fr * 0.2 + i) * 6, 8, '#fde047', fr * 0.2 + i);   // dizzy stars over the target
            break; }
        case 'rampage': { const a = Math.sin(Math.PI * p); _fxCover(ctx, W, H, '#be185d', 0.22 * a); if (el < 60) battle.shake = { who: f.enemy ? 'player' : 'enemy', t: 40 };
            _fxGlow(ctx, '#f472b6', 18); for (let i = 0; i < 26; i++) { const t = (p * 2 + i / 26) % 1, xx = lerp(A.x, B.x, t) + Math.sin(i * 1.9) * 60, yy = lerp(A.y, B.y, t) + Math.cos(i * 2.7) * 40;
                ctx.globalAlpha = a; _fxHeart(ctx, xx, yy, 8 + (i % 4) * 3, i % 3 ? '#f472b6' : '#fde68a'); }
            if (p > 0.5) _fxStar(ctx, B.x, B.y, 60 * (1 - p), '#ffffff', fr * 0.1);
            break; }
        // ---- water ----
        case 'waterjet': { _fxGlow(ctx, '#38bdf8', 10); const head = c01(p * 2);
            for (let i = 0; i < 36; i++) { const q = i / 36 * head, wv = Math.sin(q * 16 - fr * 0.5) * 7, px = lerp(A.x, B.x, q) + Math.cos(ang + 1.57) * wv, py = lerp(A.y, B.y, q) + Math.sin(ang + 1.57) * wv;
                ctx.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 1; _fxCircle(ctx, px, py, 6 + Math.sin(i + fr * 0.3) * 2, i % 3 ? '#38bdf8' : '#e0f2fe'); }
            if (p > 0.45) { const q = (p - 0.45) / 0.55; for (let i = 0; i < 14; i++) { const a = -Math.PI * (i / 13); _fxCircle(ctx, B.x + Math.cos(a) * q * 60, B.y + Math.sin(a) * q * 70 + q * q * 50, 5 * (1 - q) + 1, '#bae6fd'); } }
            break; }
        case 'aquaslap': { if (p < 0.4) { const pos = _fxFly(A, B, p / 0.4, 20); if (pos) _fxCircle(ctx, pos.x, pos.y, 14, '#38bdf8'); }
            else { const q = (p - 0.4) / 0.6; _fxGlow(ctx, '#7dd3fc', 12); ctx.globalAlpha = 1 - q;
                ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.ellipse(B.x, B.y, 40 + q * 30, 18 + q * 10, -0.4, 0, Math.PI * 2); ctx.fill();
                for (let i = 0; i < 16; i++) { const a = -Math.PI * (i / 15) - 0.1; _fxCircle(ctx, B.x + Math.cos(a) * q * 80, B.y + Math.sin(a) * q * 80 + q * q * 60, 5, '#e0f2fe'); } }
            break; }
        case 'hooves': { if (p < 0.4) { const pos = _fxFly(A, B, p / 0.4, 80); if (pos) { _fxCircle(ctx, pos.x, pos.y, 12, '#0ea5e9'); _fxCircle(ctx, pos.x - 4, pos.y - 4, 4, '#e0f2fe'); } }
            else { const q = (p - 0.4) / 0.6, gy = B.y + 34; _fxRing(ctx, B.x, gy, 20 + q * 80, '#7dd3fc', 6 * (1 - q), 1 - q);
                for (let i = 0; i < 10; i++) { const x = B.x - 60 + i * 13, h = Math.sin(Math.min(1, q * 1.6) * Math.PI * 0.5 + (q > 0.6 ? (q - 0.6) * 4 : 0)) * (46 + (i % 3) * 20) * (q > 0.75 ? (1 - q) / 0.25 : 1); ctx.globalAlpha = 1;
                    ctx.fillStyle = i % 2 ? '#38bdf8' : '#bae6fd'; ctx.beginPath(); ctx.moveTo(x - 6, gy); ctx.quadraticCurveTo(x, gy - h, x + 6, gy); ctx.fill(); } }
            break; }
        case 'bubbles': { for (let i = 0; i < 9; i++) { const q = c01(p * 1.5 - i * 0.06), pos = _fxFly(A, B, q, 25 + (i % 3) * 20); if (pos) { const r = 6 + (i % 3) * 3;
                    _fxRing(ctx, pos.x, pos.y + Math.sin(fr * 0.3 + i) * 6, r, '#bae6fd', 2, 0.9); _fxCircle(ctx, pos.x - r * 0.35, pos.y - r * 0.35 + Math.sin(fr * 0.3 + i) * 6, 2, '#fff'); } }
            if (p > 0.7) { const q = (p - 0.7) / 0.3; for (let i = 0; i < 6; i++) _fxRing(ctx, B.x - 30 + i * 12, B.y - 10 + (i % 2) * 20, 6 + q * 10, '#e0f2fe', 2, 1 - q); }
            break; }
        case 'suction': { _fxGlow(ctx, '#22d3ee', 10);
            if (p < 0.4) { const q = p / 0.4; ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo((A.x + B.x) / 2, A.y - 60, lerp(A.x, B.x, q), lerp(A.y, B.y, q)); ctx.stroke(); }
            else { const q = (p - 0.4) / 0.6; _fxRing(ctx, B.x, B.y, 18, '#22d3ee', 5, 1 - q); for (let i = 0; i < 8; i++) { const t = (q * 1.5 + i / 8) % 1; _fxCircle(ctx, lerp(B.x, A.x, t), lerp(B.y, A.y, t) - Math.sin(t * Math.PI) * 40, 4, '#86efac'); } }
            break; }
        case 'ink': { for (let i = 0; i < 4; i++) { const q = c01(p * 1.7 - i * 0.12), pos = _fxFly(A, B, q, 50); if (pos) _fxCircle(ctx, pos.x, pos.y, 10 - i, '#1e1b4b'); }
            if (p > 0.55) { const q = (p - 0.55) / 0.45; ctx.globalAlpha = 1 - q * 0.7; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + sd; _fxCircle(ctx, B.x + Math.cos(a) * (14 + q * 26), B.y + Math.sin(a) * (10 + q * 20), 12 * (1 - q * 0.4), '#1e1b4b'); }
                _fxCircle(ctx, B.x, B.y, 26 * (1 - q * 0.3), '#312e81'); }
            break; }
        case 'tentacle': { const grow = c01(p * 2), a = p > 0.75 ? (1 - p) / 0.25 : 1; ctx.globalAlpha = a;
            for (const s of [-1, 1]) { ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 12 - grow * 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(A.x + s * 14, A.y + 20);
                for (let i = 1; i <= 20; i++) { const t = i / 20 * grow; ctx.lineTo(lerp(A.x, B.x, t) + Math.sin(t * 9 + fr * 0.2) * 16 * s, lerp(A.y, B.y, t) - Math.sin(t * Math.PI) * 60); } ctx.stroke(); }
            if (p > 0.45) { const q = (p - 0.45) / 0.55; _fxStar(ctx, B.x, B.y, 38 * (1 - q), '#f5d0fe', sd); }
            break; }
        // ---- fire ----
        case 'fireball': { _fxGlow(ctx, '#f97316', 22);
            if (p < 0.55) { const pos = _fxFly(A, B, p / 0.55, 50); if (pos) { for (let j = 5; j >= 0; j--) { const qq = Math.max(0, p / 0.55 - j * 0.04), pp = _fxFly(A, B, Math.max(0.001, qq), 50) || pos; _fxCircle(ctx, pp.x, pp.y, 16 - j * 2.4, j ? 'rgba(249,115,22,.5)' : '#fb923c'); } _fxCircle(ctx, pos.x, pos.y, 7, '#fef3c7'); } }
            else { const q = (p - 0.55) / 0.45; _fxCover(ctx, W, H, '#f97316', 0.25 * (1 - q)); _fxRing(ctx, B.x, B.y, 20 + q * 90, '#fbbf24', 14 * (1 - q), 1 - q); _fxCircle(ctx, B.x, B.y, 40 * (1 - q), 'rgba(254,243,199,.9)');
                _fxBurst(ctx, B.x, B.y, q, 14, 80, 7, ['#f97316', '#fbbf24', '#ef4444'], sd, -40); }
            break; }
        case 'flamebite': { _fxGlow(ctx, '#f97316', 16); const q = c01(p * 1.6), close = ease(c01(q * 2)), off = 46 * (1 - close);
            ctx.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 1;
            for (const s of [-1, 1]) { ctx.fillStyle = '#fff7ed'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const x = B.x - 40 + i * 20; ctx.moveTo(x, B.y + s * off); ctx.lineTo(x + 10, B.y + s * (off - 22)); ctx.lineTo(x + 20, B.y + s * off); } ctx.fill(); }
            if (q > 0.5) for (let i = 0; i < 10; i++) { const t = ((p * 3 + i / 10) % 1); _fxCircle(ctx, B.x - 40 + i * 9, B.y - t * 60, 7 * (1 - t), i % 2 ? '#f97316' : '#fbbf24'); }
            break; }
        case 'firespin': { const a = p < 0.15 ? p / 0.15 : p > 0.85 ? (1 - p) / 0.15 : 1; ctx.globalAlpha = a; _fxGlow(ctx, '#f97316', 16);
            for (let i = 0; i < 26; i++) { const t = i / 26, an = fr * 0.25 + t * 12, r = 26 + t * 30, y = B.y + 36 - t * 110;
                _fxCircle(ctx, B.x + Math.cos(an) * r, y + Math.sin(an) * r * 0.25, 9 - t * 4, i % 3 === 0 ? '#fde68a' : i % 2 ? '#f97316' : '#ef4444'); }
            break; }
        case 'ghostfire': { const a = Math.sin(Math.PI * p); ctx.globalAlpha = 0.85 * a; _fxGlow(ctx, '#a5f3fc', 22); _fxCircle(ctx, B.x, B.y, 46 * a, 'rgba(165,243,252,.18)');
            for (let i = 0; i < 12; i++) { const t = ((p * 2 + i / 12) % 1), x = B.x - 40 + (i * 23) % 80; ctx.fillStyle = i % 2 ? '#a5f3fc' : '#e0e7ff';
                ctx.beginPath(); ctx.moveTo(x - 10, B.y + 30 - t * 60); ctx.quadraticCurveTo(x, B.y + 30 - t * 60 - 36, x + 10, B.y + 30 - t * 60); ctx.fill(); }
            break; }
        // ---- normal / physical ----
        case 'kick': case 'headbutt': case 'peck': case 'twirlpunch': {
            const q = c01(p * 1.25), dash = f.k === 'twirlpunch' ? 3 : 1;
            if (q < 0.6) { const pos = _fxFly(A, B, q / 0.6, f.k === 'kick' ? 40 : 0); if (pos) { ctx.globalAlpha = 0.8; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
                    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(pos.x - Math.cos(ang) * (30 + i * 8), pos.y - Math.sin(ang) * (30 + i * 8) + (i - 1) * 8); ctx.lineTo(pos.x, pos.y + (i - 1) * 8); ctx.stroke(); }
                    if (f.k === 'twirlpunch') for (let i = 0; i < 3; i++) _fxRing(ctx, pos.x, pos.y, 12 + i * 6, '#e2e8f0', 2, 0.7); } }
            else { const r = (q - 0.6) / 0.4; for (let i = 0; i < dash; i++) { ctx.globalAlpha = 1 - r * r; _fxGlow(ctx, '#fff', 16); _fxRing(ctx, B.x, B.y, 20 + r * 50, '#ffffff', 5 * (1 - r), 1 - r); _fxStar(ctx, B.x + (i - (dash - 1) / 2) * 26, B.y - i * 6, 42 * (1 - r * 0.3), f.k === 'peck' ? '#fde68a' : '#ffffff', sd + i); } }
            if (f.k === 'headbutt' && q > 0.6) { ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) _fxStar(ctx, B.x - 20 + i * 20, B.y - 52 + Math.sin(fr * 0.3 + i) * 4, 6, '#fde047', fr * 0.2); }
            break; }
        case 'stomp': { if (el < 60) battle.shake = { who: f.enemy ? 'player' : 'enemy', t: 30 }; const gy = B.y + 36, a = p > 0.8 ? (1 - p) / 0.2 : 1; ctx.globalAlpha = a;
            if (p < 0.35) { const q = p / 0.35; ctx.fillStyle = '#57534e'; ctx.beginPath(); ctx.ellipse(B.x, lerp(B.y - 140, gy - 20, q * q), 26, 14, 0, 0, Math.PI * 2); ctx.fill(); }
            else { const q = (p - 0.35) / 0.65; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 3;
                for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + sd, len = c01(q * 2.5) * 80; ctx.beginPath(); ctx.moveTo(B.x, gy); ctx.lineTo(B.x + Math.cos(an) * len, gy + Math.sin(an) * len * 0.3); ctx.stroke(); }
                _fxBurst(ctx, B.x, gy, q, 12, 70, 8, ['rgba(168,162,158,.7)', 'rgba(214,211,209,.6)'], sd, -30); }
            break; }
        case 'claw': { _fxGlow(ctx, '#fca5a5', 16);
            for (let i = 0; i < 3; i++) { const q = c01((p - i * 0.15) * 3.2); if (q <= 0) continue; const fade = c01(1 - (p - i * 0.15 - 0.35) * 2.5);
                ctx.globalAlpha = fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; const ox = (i - 1) * 20;
                ctx.beginPath(); ctx.moveTo(B.x - 44 + ox, B.y - 46); ctx.lineTo(lerp(B.x - 44 + ox, B.x + 30 + ox, q), lerp(B.y - 46, B.y + 44, q)); ctx.stroke();
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.stroke(); }
            break; }
        case 'tailwrap': { const a = p > 0.8 ? (1 - p) / 0.2 : 1, grow = c01(p * 2); ctx.globalAlpha = a; ctx.strokeStyle = '#a16207'; ctx.lineWidth = 9; ctx.lineCap = 'round';
            ctx.beginPath(); for (let i = 0; i <= 50; i++) { const t = i / 50 * grow * 3 * Math.PI; const x = B.x + Math.cos(t + fr * 0.05) * 46, y = B.y + 30 - t * 9 + Math.sin(t + fr * 0.05) * 10; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
            ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3; ctx.stroke();
            if (p > 0.55) { const q = (p - 0.55) / 0.45; ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.globalAlpha = Math.sin(Math.PI * q); ctx.fillText('SQUEEZE!', B.x, B.y - 66); }
            break; }
        case 'copy': { _fxGlow(ctx, '#c4b5fd', 14); const a = Math.sin(Math.PI * p);
            for (let i = 0; i < 3; i++) { const q = c01(p * 1.5 - i * 0.15); _fxRing(ctx, lerp(T.x, A.x, q), lerp(T.y, A.y, q), 18 + i * 4, '#c4b5fd', 3, a); }
            ctx.globalAlpha = a; ctx.fillStyle = '#ede9fe'; ctx.font = 'bold 11px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillText('COPY!', A.x, A.y - 70 - p * 10);
            _fxCover(ctx, W, H, '#1e1b4b', 0.25 * a); _fxCircle(ctx, T.x, T.y - 6, 30 * a, 'rgba(30,27,75,.5)');   // the foe is blinded
            break; }
        case 'dodge': { const a = Math.sin(Math.PI * p); ctx.globalAlpha = a * 0.6;
            for (let i = 1; i <= 3; i++) { _fxRing(ctx, A.x - i * 18 * a, A.y, 30, '#bae6fd', 3, a * (0.8 - i * 0.2)); _fxRing(ctx, A.x + i * 18 * a, A.y, 30, '#bae6fd', 3, a * (0.8 - i * 0.2)); }
            ctx.globalAlpha = a; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(A.x - 60, A.y - 30 + i * 18); ctx.lineTo(A.x - 30, A.y - 30 + i * 18); ctx.stroke(); }
            break; }
        // ---- hypno ----
        case 'hypnoring': { _fxGlow(ctx, '#c084fc', 14);
            for (let i = 0; i < 4; i++) { const q = c01(p * 1.4 - i * 0.12); if (q <= 0 || q >= 1) continue; const cx = lerp(A.x, B.x, q), cy = lerp(A.y, B.y, q);
                ctx.globalAlpha = 1 - q * 0.4; ctx.strokeStyle = i % 2 ? '#c084fc' : '#f0abfc'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, 22 - i * 2, 9, fr * 0.1, 0, Math.PI * 2); ctx.stroke(); }
            if (p > 0.6) { const q = (p - 0.6) / 0.4; ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 3; ctx.beginPath();
                for (let i = 0; i < 60; i++) { const t = i / 60 * 4 * Math.PI, r = t * 4 * (0.5 + q); ctx.lineTo(B.x + Math.cos(t + fr * 0.2) * r, B.y + Math.sin(t + fr * 0.2) * r * 0.8); } ctx.stroke(); }
            break; }
        case 'hypnowave': { const a = Math.sin(Math.PI * p); _fxCover(ctx, W, H, '#4c1d95', 0.25 * a); _fxGlow(ctx, '#c084fc', 12);
            for (let i = 0; i < 5; i++) { const q = ((p * 1.6 + i / 5) % 1); ctx.globalAlpha = a * (1 - q); ctx.strokeStyle = '#d8b4fe'; ctx.lineWidth = 3; ctx.beginPath();
                for (let j = 0; j <= 30; j++) { const t = j / 30, r = 20 + q * 120; const an = ang - 0.6 + t * 1.2; ctx.lineTo(A.x + Math.cos(an) * r + Math.sin(t * 20 + fr * 0.3) * 3, A.y + Math.sin(an) * r); } ctx.stroke(); }
            ctx.globalAlpha = a; ctx.fillStyle = '#e9d5ff'; ctx.font = 'bold 13px "Press Start 2P", monospace'; ctx.textAlign = 'center';
            for (let i = 0; i < 3; i++) { const t = ((p * 1.5 + i / 3) % 1); ctx.globalAlpha = a * Math.sin(Math.PI * t); ctx.fillText('z', B.x + 26 + i * 10, B.y - 40 - t * 40); }
            break; }
        case 'mindcrush': { const a = Math.sin(Math.PI * p); _fxCover(ctx, W, H, '#581c87', 0.35 * a); _fxGlow(ctx, '#e879f9', 20);
            const sq = ease(c01(p * 1.5)); for (let i = 0; i < 3; i++) _fxRing(ctx, B.x, B.y, (90 - i * 18) * (1 - sq) + 20, '#e879f9', 4, a);
            if (p > 0.55) { const q = (p - 0.55) / 0.45; ctx.globalAlpha = 1 - q; _fxStar(ctx, B.x, B.y, 50 * q + 10, '#fdf4ff', sd); }
            if (p > 0.55 && el < D * 0.6) battle.shake = { who: f.enemy ? 'player' : 'enemy', t: 25 };
            break; }
        // ---- grass ----
        case 'leafslash': { for (let i = 0; i < 6; i++) { const q = c01(p * 1.6 - i * 0.07), pos = _fxFly(A, B, q, 30 + i * 6); if (pos) _fxLeaf(ctx, pos.x, pos.y + (i - 3) * 6, 10, fr * 0.4 + i, i % 2 ? '#22c55e' : '#86efac'); }
            if (p > 0.6) { const q = (p - 0.6) / 0.4; _fxGlow(ctx, '#86efac', 14); ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#dcfce7'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(B.x - 50, B.y - 30); ctx.lineTo(B.x + 50, B.y + 30); ctx.moveTo(B.x + 50, B.y - 30); ctx.lineTo(B.x - 50, B.y + 30); ctx.stroke(); }
            break; }
        case 'vinewhip': { const grow = c01(p * 1.5), a = p > 0.8 ? (1 - p) / 0.2 : 1; ctx.globalAlpha = a;
            for (const side of [-1, 1]) { const c1 = { x: lerp(A.x, B.x, 0.35) + side * 50, y: lerp(A.y, B.y, 0.35) - side * 30 }, c2 = { x: lerp(A.x, B.x, 0.7) - side * 40, y: lerp(A.y, B.y, 0.7) + side * 40 };
                const pt = t => { const u = 1 - t; return [u * u * u * A.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * B.x, u * u * u * A.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * B.y]; };
                ctx.strokeStyle = '#15803d'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 26; i++) { const q = pt(i / 26 * grow); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke();
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5; ctx.stroke();
                for (let i = 3; i < 26; i += 5) { if (i / 26 > grow) break; const q = pt(i / 26 * grow); _fxLeaf(ctx, q[0] + side * 7, q[1] - 5, 7, side * 0.7, '#22c55e'); } }
            if (p > 0.55) { const q = (p - 0.55) / 0.45; _fxStar(ctx, B.x, B.y, 30 * (1 - q), '#dcfce7', sd); }
            break; }
        case 'petalstorm': { const a = Math.sin(Math.PI * p); _fxCover(ctx, W, H, '#831843', 0.12 * a);
            for (let i = 0; i < 40; i++) { const sp = 3 + (i % 4), x = ((i * 71 + sd + fr * sp * 1.4) % (W + 100)) - 50, y = ((i * 37 + fr * sp * 0.6) % (H * 0.72)) ;
                ctx.globalAlpha = a; ctx.save(); ctx.translate(x, y); ctx.rotate(fr * 0.1 + i); ctx.fillStyle = i % 3 ? '#f9a8d4' : '#fdf2f8'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            ctx.globalAlpha = a; for (let i = 0; i < 12; i++) { const an = fr * 0.15 + i * 0.52, r = 30 + (i % 4) * 10; _fxLeaf(ctx, B.x + Math.cos(an) * r, B.y + Math.sin(an) * r * 0.6, 6, an, '#f472b6'); }
            break; }
        case 'leafguard': { const a = Math.sin(Math.PI * p); _fxGlow(ctx, '#4ade80', 14);
            for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + fr * 0.06; ctx.globalAlpha = a; _fxLeaf(ctx, A.x + Math.cos(an) * 52, A.y + Math.sin(an) * 40, 11, an + 1.57, i % 2 ? '#22c55e' : '#86efac'); }
            _fxRing(ctx, A.x, A.y, 58, '#86efac', 3, a * 0.8); ctx.globalAlpha = a; ctx.fillStyle = '#dcfce7'; ctx.font = 'bold 11px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillText('DEF ▲', A.x, A.y - 70);
            break; }
        // ---- poison / rock / ghost ----
        case 'mushroom': { _fxGlow(ctx, '#a3e635', 14);
            if (p < 0.5) { const q = c01(p * 3.2), s = ease(q); ctx.strokeStyle = '#bef264'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(B.x - 50, B.y - 40); ctx.lineTo(lerp(B.x - 50, B.x + 44, s), lerp(B.y - 40, B.y + 40, s)); ctx.stroke(); }
            for (let i = 0; i < 9; i++) { const t = ((p * 1.4 + i / 9) % 1); ctx.globalAlpha = Math.sin(Math.PI * t) * (p > 0.3 ? 1 : 0); _fxCircle(ctx, B.x - 36 + (i * 19) % 72, B.y + 20 - t * 70, 4 + (i % 3) * 2, i % 2 ? '#a3e635' : '#a855f7'); }
            break; }
        case 'stoneguard': { const a = p > 0.8 ? (1 - p) / 0.2 : 1; ctx.globalAlpha = a;
            for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283, rise = ease(c01(p * 2.2 - i * 0.08)), x = A.x + Math.cos(an) * 56, y = A.y + 30 + Math.sin(an) * 16;
                ctx.fillStyle = i % 2 ? '#78716c' : '#a8a29e'; ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x - 8, y - 40 * rise); ctx.lineTo(x + 8, y - 46 * rise); ctx.lineTo(x + 13, y); ctx.closePath(); ctx.fill(); }
            if (p > 0.4) { const q = (p - 0.4) / 0.6; for (let i = 0; i < 3; i++) { const pos = _fxFly(A, T, c01(q * 1.5 - i * 0.15), 70); if (pos) _fxCircle(ctx, pos.x, pos.y, 9, '#a8a29e'); } }
            break; }
        case 'summon': { const a = Math.sin(Math.PI * p); _fxCover(ctx, W, H, '#0b0217', 0.5 * a); _fxGlow(ctx, '#a855f7', 24);
            const gx = lerp(A.x, B.x, 0.35), gy = A.y + 30; ctx.globalAlpha = a; ctx.fillStyle = '#1e0b3a'; ctx.beginPath(); ctx.ellipse(gx, gy, 60 * a, 16 * a, 0, 0, Math.PI * 2); ctx.fill();
            _fxRing(ctx, gx, gy, 60 * a, '#a855f7', 3, a);
            if (p > 0.3) { const q = c01((p - 0.3) / 0.4); ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#c4b5fd'; ctx.beginPath(); ctx.ellipse(gx, gy - q * 60, 26, 34 * q + 1, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#1e0b3a'; _fxCircle(ctx, gx - 9, gy - q * 70, 4 * q, '#1e0b3a'); _fxCircle(ctx, gx + 9, gy - q * 70, 4 * q, '#1e0b3a'); }
            break; }
        // ---- catching and fainting ----
        case 'catchflash': { ctx.globalAlpha = 1 - p * p; _fxGlow(ctx, '#7df9ff', 24); _fxCircle(ctx, B.x, B.y, 60 * (1 - p) + 14, 'rgba(255,255,255,.85)'); _fxRing(ctx, B.x, B.y, 30 + p * 80, '#7df9ff', 6, 1 - p);
            _fxBurst(ctx, B.x, B.y, p, 18, 100, 7, ['#fde047', '#ffffff', '#f87171'], sd); break; }
        case 'caught': { _fxGlow(ctx, '#fde047', 16); for (let i = 0; i < 3; i++) { const q = c01(p * 1.5 - i * 0.12); ctx.globalAlpha = 1 - q; _fxStar(ctx, B.x - 30 + i * 30, B.y + 30 - q * 70, 10, '#fde047', q * 4); }
            ctx.globalAlpha = Math.sin(Math.PI * p); ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 14px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillText('GOTCHA!', B.x, B.y - 60); break; }
        case 'faint': { ctx.globalAlpha = 1 - p * p; for (let i = 0; i < 9; i++) { const q = c01(p * 1.3 - i * 0.03); _fxCircle(ctx, B.x - 48 + i * 12, B.y + 40 - q * 40, 20 * (1 - q * 0.4), 'rgba(203,213,225,.6)'); }
            for (let i = 0; i < 3; i++) _fxStar(ctx, B.x - 20 + i * 20 + Math.cos(fr * 0.15 + i * 2) * 18, B.y - 56 + Math.sin(fr * 0.15 + i * 2) * 6, 9, '#fde047', fr * 0.2); break; }
        }
        ctx.restore();
        return el < D;
    });
}
