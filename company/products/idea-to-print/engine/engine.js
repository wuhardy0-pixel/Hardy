/* idea-to-print: one size list in, one parametric 2D sheet out. No network, no eval.
   Runs in the page and in Node. Coordinates are mm, y up.
   Drawing-sheet conventions and the size-line / callout / note / table helpers are adapted from
   dimensional-drawing, (c) 2026 Enes Ozturk, MIT. See ../THIRD_PARTY_LICENSES.md */
(function (root) {
'use strict';
class DesignError extends Error {}
const fail = m => { throw new DesignError(m); };

/* ---------- formulas: numbers, known codes, + - * / ( ) and a few functions. Nothing else. ---------- */
const rad = d => d * Math.PI / 180;
const FN = new Map([['sqrt', [1, Math.sqrt]], ['abs', [1, Math.abs]], ['sin', [1, a => Math.sin(rad(a))]], ['cos', [1, a => Math.cos(rad(a))]],
  ['tan', [1, a => Math.tan(rad(a))]], ['min', [2, Math.min]], ['max', [2, Math.max]]]);
function parse(src) {
  if (typeof src === 'number') { if (!Number.isFinite(src)) fail('A size is not a number.'); return { t: 'n', v: src }; }
  if (typeof src !== 'string') fail('A formula must be text or a number.');
  if (src.length > 160) fail('A formula is too long: ' + src.slice(0, 30));
  const tok = []; const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-z][A-Za-z0-9]*)|([-+*\/(),]))/y;
  let i = 0; while (i < src.length) { if (/^\s*$/.test(src.slice(i))) break; re.lastIndex = i; const m = re.exec(src); if (!m) fail(`"${src}" has something a formula cannot use.`); i = re.lastIndex; tok.push(m[1] != null ? ['n', +m[1]] : m[2] != null ? ['id', m[2]] : ['op', m[3]]); }
  let p = 0, depth = 0; const peek = v => tok[p] && tok[p][0] === 'op' && tok[p][1] === v, eat = v => peek(v) && ++p;
  const sum = () => { if (++depth > 40) fail('A formula is nested too deeply.'); let a = prod(); for (;;) { if (eat('+')) a = { t: '+', a, b: prod() }; else if (eat('-')) a = { t: '-', a, b: prod() }; else { depth--; return a; } } };
  const prod = () => { let a = un(); for (;;) { if (eat('*')) a = { t: '*', a, b: un() }; else if (eat('/')) a = { t: '/', a, b: un() }; else return a; } };
  const un = () => { let neg = false; while (peek('-') || peek('+')) { if (tok[p][1] === '-') neg = !neg; p++; } const a = atom(); return neg ? { t: 'neg', a } : a; };
  const atom = () => { const k = tok[p++]; if (!k) fail(`"${src}" is not finished.`);
    if (k[0] === 'n') return { t: 'n', v: k[1] };
    if (k[0] === 'id') { if (peek('(')) { p++; const f = FN.get(k[1]); if (!f) fail(`"${k[1]}" is not a function formulas can use.`); const args = [sum()]; while (eat(',')) args.push(sum()); if (!eat(')') || args.length !== f[0]) fail(`"${src}" is not written correctly.`); return { t: 'f', f: f[1], args }; } return { t: 'id', v: k[1] }; }
    if (k[1] === '(') { const a = sum(); if (!eat(')')) fail(`"${src}" is missing a closing bracket.`); return a; }
    fail(`"${src}" is not written correctly.`); };
  const ast = sum(); if (p !== tok.length) fail(`"${src}" is not written correctly.`); return ast;
}
function names(a, out = new Set()) { if (a.t === 'id') out.add(a.v); for (const k of ['a', 'b']) if (a[k]) names(a[k], out); (a.args || []).forEach(x => names(x, out)); return out; }
function run(a, get) { switch (a.t) { case 'n': return a.v; case 'id': return a.v === 'pi' ? Math.PI : get(a.v); case 'neg': return -run(a.a, get); case '+': return run(a.a, get) + run(a.b, get); case '-': return run(a.a, get) - run(a.b, get); case '*': return run(a.a, get) * run(a.b, get); case '/': return run(a.a, get) / run(a.b, get); case 'f': return a.f(...a.args.map(x => run(x, get))); } }
const cache = new Map(); const ast = s => { if (!cache.has(s)) cache.set(s, parse(s)); return cache.get(s); };

/* ---------- size list ---------- */
const SOURCES = ['measured', 'choice', 'formula', 'estimated', 'tbd'];
function resolve(design, over) {
  const P = new Map(design.sizes.map(s => [s.code, s])), V = new Map(), busy = new Set();
  const get = c => { if (V.has(c)) return V.get(c); const s = P.get(c); if (!s) fail(`"${c}" is not in the size list.`); if (busy.has(c)) fail(`The formulas go in a circle at ${c}.`); busy.add(c);
    let v = over && over[c] != null && s.formula == null ? +over[c] : s.formula != null ? run(ast(s.formula), get) : s.value != null ? s.value : s.sketchOnly;
    if (!Number.isFinite(v)) fail(`${c} does not come out to a number.`); busy.delete(c); V.set(c, v); return v; };
  P.forEach((_, c) => get(c)); return V;
}
const ev = (V, e) => { const v = run(ast(e), c => V.has(c) ? V.get(c) : fail(`"${c}" is not in the size list.`)); if (!Number.isFinite(v)) fail(`"${e}" does not come out to a number.`); return v; };
const isTbd = s => s.source === 'tbd';
function tbdCodes(design) { const bad = new Set(design.sizes.filter(isTbd).map(s => s.code)); for (let more = true; more;) { more = false; design.sizes.forEach(s => { if (!bad.has(s.code) && s.formula != null && [...names(ast(s.formula))].some(n => bad.has(n))) { bad.add(s.code); more = true; } }); } return bad; }
function estCodes(design) { const bad = new Set(design.sizes.filter(s => s.source === 'estimated').map(s => s.code)); for (let more = true; more;) { more = false; design.sizes.forEach(s => { if (!bad.has(s.code) && s.formula != null && s.measured == null && [...names(ast(s.formula))].some(n => bad.has(n))) { bad.add(s.code); more = true; } }); } return bad; }

function validate(design) {
  const errors = [], warnings = [], info = new Map(), E = m => errors.push(m), W = m => warnings.push(m);
  const bail = () => ({ errors, warnings, info, ready: false, values: null });
  if (!design || !Array.isArray(design.sizes) || !design.sizes.length || design.sizes.length > 80) { E('The size list is missing or too long.'); return bail(); }
  if (!Array.isArray(design.views) || !design.views.length) { E('There are no views to draw.'); return bail(); }
  const seen = new Set();
  for (const s of design.sizes) {
    if (!/^[A-Za-z][A-Za-z0-9]{0,4}$/.test(s.code || '') || s.code === 'pi' || FN.has(s.code)) { E(`"${s.code}" cannot be used as a code.`); continue; }
    if (seen.has(s.code)) E(`${s.code} is in the list twice.`); seen.add(s.code);
    if (!s.name || s.name.length > 40) E(`${s.code} needs a short name.`);
    if (!SOURCES.includes(s.source)) E(`${s.code} does not say where its size came from.`);
    const has = ['value', 'formula'].filter(k => s[k] != null).length;
    if (isTbd(s) ? (has || !Number.isFinite(s.sketchOnly)) : has !== 1) E(isTbd(s) ? `${s.code} is [TBD], so it may only have a sketchOnly number.` : `${s.code} needs either a number or a formula.`);
    if (s.value != null && !(Number.isFinite(s.value) && s.value > 0 && s.value <= 2000)) E(`${s.code} must be between 0 and 2000 mm.`);
    if (s.formula != null && s.source === 'measured' && !(s.measured > 0)) E(`${s.code} says measured, but the measurement is missing.`);
    if (s.source === 'formula' && s.formula == null) E(`${s.code} says formula, but has none.`);
    if (s.formula != null && s.measured != null && !s.reason) E(`${s.code} needs a reason for its formula.`);
  }
  if (!seen.has(design.master)) E('The master size is not in the list.');
  else { const m = design.sizes.find(s => s.code === design.master); if (m.formula != null) E('The master size must be a number, not a formula.'); if (isTbd(m) && m.important === false) E('The master size is always important.'); }
  if (errors.length) return bail();
  let V; try { V = resolve(design); } catch (e) { E(e.message); return bail(); }
  for (const s of design.sizes) if (V.get(s.code) <= 0) E(`${s.code} comes out to zero or less.`);
  // does each formula agree with what was measured?
  for (const s of design.sizes) if (s.formula != null && s.measured != null) {
    const off = Math.abs(V.get(s.code) - s.measured) / s.measured * 100; info.set(s.code, { off });
    if (off > 5) E(`${s.code}: the formula gives ${V.get(s.code).toFixed(1)} but you measured ${s.measured}. Use the measured number instead.`);
    else if (off > 2 && s.source !== 'estimated') E(`${s.code}: the formula is ${off.toFixed(1)}% off, so it must be marked estimated.`);
  }
  // does each number agree with the picture? sizes on the same flat face share one scale
  const px = s => Math.hypot(s.px[1][0] - s.px[0][0], s.px[1][1] - s.px[0][1]), real = s => s.measured != null ? s.measured : s.value, planes = new Map();
  design.sizes.filter(s => s.px && !isTbd(s)).forEach(s => { const k = s.face || 'front'; if (!planes.has(k)) planes.set(k, []); planes.get(k).push(s); });
  planes.forEach((list, face) => { const ref = list.filter(s => s.source === 'measured'); if (!ref.length) { if (list.length) W(`Nothing on the ${face} face is measured, so its estimates have no scale.`); return; }
    const k = ref.map(s => real(s) / px(s)).sort((a, b) => a - b), mid = k[k.length >> 1];
    list.forEach(s => { const pic = px(s) * mid, v = s.source === 'estimated' ? V.get(s.code) : real(s), off = Math.abs(v - pic) / pic * 100; info.set(s.code, { ...(info.get(s.code) || {}), pic, picOff: off });
      if (s.source === 'measured' && ref.length > 1 && off > 15) W(`${s.code} is ${v}, but in the picture it looks like ${pic.toFixed(1)}. Please measure it again.`);
      if (s.source === 'estimated' && px(s) < 40) E(`${s.code} is too small in the picture to estimate. Ask for a caliper size.`);
      else if (s.source === 'estimated' && off > 5) E(`${s.code} is estimated at ${v.toFixed(1)}, but the picture says ${pic.toFixed(1)}.`); }); });
  // every code on the sheet is in the list, every shape can be drawn
  const used = new Set(); try { design.views.forEach(v => { geometry(v, V); (v.dims || []).forEach(d => { if (d.size != null) { ev(V, d.size); names(ast(d.size)).forEach(n => used.add(n)); } }); }); } catch (e) { E(e.message); }
  design.sizes.forEach(s => { if (!used.has(s.code)) W(`${s.code} is not shown on the drawing.`); });
  for (const c of design.checks || []) { try { const a = ev(V, c.left), b = ev(V, c.right); if (!(a >= b - 1e-9)) W(`${c.say} It is ${a.toFixed(1)} and needs at least ${b.toFixed(1)}.`); } catch (e) { E(e.message); } }
  const open = [...tbdCodes(design)].filter(c => { const s = design.sizes.find(x => x.code === c); return isTbd(s); });
  const blocking = open.filter(c => design.sizes.find(x => x.code === c).important !== false);
  return { errors, warnings, info, open, blocking, values: V, ready: !errors.length && !blocking.length };
}

/* ---------- shapes ---------- */
function arcPts(x0, y0, r, large, ccw, x, y) { // circular arc, y up
  const dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy); if (d < 1e-9) return []; if (d > 2 * r + 1e-6) fail('An arc is too small to reach its end point.');
  const h = Math.sqrt(Math.max(0, r * r - d * d / 4));
  // two candidate centres: pick the one whose sweep matches
  const pick = [[(x0 + x) / 2 - h * dy / d, (y0 + y) / 2 + h * dx / d], [(x0 + x) / 2 + h * dy / d, (y0 + y) / 2 - h * dx / d]];
  for (const [a, b] of pick) { let t0 = Math.atan2(y0 - b, x0 - a), t1 = Math.atan2(y - b, x - a), sw = t1 - t0; if (ccw && sw < 0) sw += 2 * Math.PI; if (!ccw && sw > 0) sw -= 2 * Math.PI;
    if ((Math.abs(sw) > Math.PI + 1e-6) === !!large || h < 1e-6) { const out = []; for (let i = 1; i <= 24; i++) out.push([a + r * Math.cos(t0 + sw * i / 24), b + r * Math.sin(t0 + sw * i / 24)]); return out; } }
  fail('An arc could not be drawn.');
}
/* every shape becomes an svg path string plus the points that bound it; tf maps mm to sheet px */
function outline(sh, V, tf) {
  const e = x => ev(V, x), k = sh.flip ? -1 : 1, pts = [], T = (x, y) => { y *= k; pts.push([x, y]); return tf ? tf(x, y) : [x, y]; }, f = a => a.map(n => +n.toFixed(2)).join(','), S = tf ? tf.s : 1;
  let d = '', cur = [0, 0];
  const circ = (x, y, r) => { if (!(r > 0)) fail('A circle has no size.'); pts.push([x - r, (y - r)], [x + r, (y + r)]); const [X, Y] = tf ? tf(x, y) : [x, y], R = +(r * S).toFixed(2); return `M${+(X - R).toFixed(2)},${+Y.toFixed(2)}a${R},${R} 0 1 0 ${2 * R},0a${R},${R} 0 1 0 ${-2 * R},0Z`; };
  if (sh.type === 'circle') d = circ(e(sh.x), e(sh.y) * k, e(sh.r));
  else if (sh.type === 'ring') d = circ(e(sh.x), e(sh.y) * k, e(sh.r)) + circ(e(sh.x), e(sh.y) * k, e(sh.hole));
  else if (sh.type === 'rect') { const x = e(sh.x), y = e(sh.y), w = e(sh.w), h = e(sh.h), r = Math.min(sh.round != null ? e(sh.round) : 0, w / 2, h / 2); if (!(w > 0 && h > 0)) fail('A rectangle has no size.');
    const seg = [['M', x + r, y], ['L', x + w - r, y], ['a', x + w, y + r], ['L', x + w, y + h - r], ['a', x + w - r, y + h], ['L', x + r, y + h], ['a', x, y + h - r], ['L', x, y + r], ['a', x + r, y]];
    for (const q of seg) { if (q[0] === 'a') { if (r > 0) d += `A${(r * S).toFixed(2)},${(r * S).toFixed(2)} 0 0 ${k > 0 ? 0 : 1} ${f(T(q[1], q[2]))}`; } else d += q[0] + f(T(q[1], q[2])); } d += 'Z'; }
  else if (sh.type === 'line') d = 'M' + f(T(e(sh.x1), e(sh.y1))) + 'L' + f(T(e(sh.x2), e(sh.y2)));
  else if (sh.type === 'path') { if (!Array.isArray(sh.d) || sh.d.length > 800) fail('A path is missing or too long.');
    for (const q of sh.d) { const c = q[0], n = q.slice(1).map(e);
      if (c === 'M' || c === 'L') { d += c + f(T(n[0], n[1])); cur = n; }
      else if (c === 'Q') { d += 'Q' + f(T(n[0], n[1])) + ' ' + f(T(n[2], n[3])); cur = n.slice(2); }
      else if (c === 'C') { d += 'C' + f(T(n[0], n[1])) + ' ' + f(T(n[2], n[3])) + ' ' + f(T(n[4], n[5])); cur = n.slice(4); }
      else if (c === 'A') { const [r, lg, ccw, x, y] = n; arcPts(cur[0], cur[1], r, lg, ccw, x, y).forEach(p => pts.push([p[0], p[1] * k])); d += `A${(r * S).toFixed(2)},${(r * S).toFixed(2)} 0 ${lg ? 1 : 0} ${(!!ccw) === (k > 0) ? 0 : 1} ${f(tf ? tf(x, y * k) : [x, y * k])}`; cur = [x, y]; }
      else if (c === 'Z') d += 'Z'; else fail(`"${c}" is not a path step.`); } }
  else fail(`"${sh.type}" is not a shape.`);
  return { d, pts };
}
function geometry(view, V) { const p = []; for (const sh of view.shapes) if (sh.style !== 'center') p.push(...outline(sh, V).pts); if (!p.length) fail(`The ${view.title} view is empty.`);
  const X = p.map(a => a[0]), Y = p.map(a => a[1]); return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) }; }

/* ---------- sheet ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tag = (n, a, kids) => '<' + n + Object.entries(a || {}).filter(q => q[1] != null).map(([k, v]) => ` ${k}="${esc(v)}"`).join('') + (kids == null ? '/>' : `>${kids}</${n}>`);
const INK = '#111', GREY = '#666';
const f1 = n => (r => Math.abs(r) < 1 && Math.abs(r * 10 - Math.round(r * 10)) > 1e-9 ? r.toFixed(2) : r.toFixed(1))(Math.round(n * 100) / 100), pretty = s => String(s).replace(/\*/g, '·');
function fit(design, V) { // one scale for the main views, fixed at the largest master size so growth is visible
  const m = design.sizes.find(s => s.code === design.master), big = resolve(design, { [design.master]: Math.max(V.get(design.master), masterRange(m).max) });
  const main = design.views.filter(v => v.place !== 'detail'), get = p => main.find(v => v.place === p), det = design.views.length > main.length;
  const at = W => { const G = Object.fromEntries(main.map(v => [v.place, geometry(v, W)])), F = G.front; const x0 = Math.min(F.x0, G.top ? G.top.x0 : F.x0), x1 = Math.max(F.x1, G.top ? G.top.x1 : F.x1), y0 = Math.min(F.y0, G.right ? G.right.y0 : F.y0), y1 = Math.max(F.y1, G.right ? G.right.y1 : F.y1); return { G, x0, x1, y0, y1 }; };
  if (!get('front')) fail('There must be a front view.');
  const a = at(big), w = a.x1 - a.x0, h = a.y1 - a.y0, rw = a.G.right ? a.G.right.x1 - a.G.right.x0 : 0, th = a.G.top ? a.G.top.y1 - a.G.top.y0 : 0;
  const rows = side => Math.max(0, ...main.flatMap(v => (v.dims || []).filter(d => d.side === side).map(d => d.row || 1)));
  const W0 = 920 - 2 * 60 - rows('left') * 34 - rows('right') * 34 - (rw ? 120 : 0), H0 = (det ? 640 : 940) - 110 - rows('top') * 34 - rows('bottom') * 34 - (th ? 100 : 0);
  return { S: Math.min(W0 / (w + rw), H0 / (h + th), 14), at, det, big: a, rows };
}
function masterRange(m) { const v = m.value != null ? m.value : m.sketchOnly; return { min: m.min != null ? m.min : v * 0.7, max: m.max != null ? m.max : v * 1.4 }; }
function drawSheet(design, over, mode) {
  const V = resolve(design, over), tbd = tbdCodes(design), est = estCodes(design), L = fit(design, V), S = L.S, byCode = new Map(design.sizes.map(s => [s.code, s]));
  const ln = (x1, y1, x2, y2, w, o) => tag('path', { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, stroke: INK, 'stroke-width': w || .8, fill: 'none', ...(o || {}) });
  const tx = (x, y, t, o) => { o = o || {}; return tag('text', { x: x.toFixed(1), y: y.toFixed(1), 'font-size': o.s || 14, 'text-anchor': o.a || 'middle', 'font-weight': o.w, transform: o.r ? `rotate(${o.r} ${x.toFixed(1)} ${y.toFixed(1)})` : null, fill: o.f || INK, stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke', 'letter-spacing': o.l }, esc(t)); };
  const AR = { 'marker-start': 'url(#ar)', 'marker-end': 'url(#ar)' }, CL = { 'stroke-dasharray': '14 4 3 4' };
  const label = (d) => { const n = [...names(ast(d.size))], un = n.some(c => tbd.has(c)), e = n.some(c => est.has(c)), v = (d.mark || '') + (un ? '[TBD]' : (e ? '≈ ' : '') + f1(ev(V, d.size))), c = (d.mark || '') + pretty(d.size), x = d.count ? d.count + '× ' : ''; return x + (mode === 'code' ? c : mode === 'mm' ? v : `${c} ${un ? '= [TBD]' : (e ? '≈ ' : '= ') + f1(ev(V, d.size))}`); };
  const nb = (x, y, n) => tag('rect', { x: x - 10, y: y - 11, width: 20, height: 20, fill: '#fff', stroke: INK }) + tx(x, y + 4, n, { s: 13 });
  function drawView(v, ox, oy, s, box) { // ox,oy = sheet position of mm 0,0
    const tf = (x, y) => [ox + x * s, oy - y * s]; tf.s = s; let o = ''; const done = new Set();
    v.shapes.forEach((sh, i) => { if (done.has(i)) return; const st = sh.style || 'solid', grp = sh.body ? v.shapes.map((q, j) => [q, j]).filter(([q]) => q.body === sh.body) : [[sh, i]]; grp.forEach(([, j]) => done.add(j));
      const ds = grp.map(([q]) => outline(q, V, tf).d), each = a => ds.map(d => tag('path', { d, 'fill-rule': 'evenodd', ...a })).join('');
      if (st === 'center') o += each({ fill: 'none', stroke: GREY, 'stroke-width': .8, ...CL });
      else if (st === 'hidden') o += each({ fill: 'none', stroke: INK, 'stroke-width': .9, 'stroke-dasharray': '6 4' });
      else if (st === 'line') o += each({ fill: 'none', stroke: INK, 'stroke-width': 1.2 });
      else { const fill = st === 'shade' ? '#e9e9e9' : st === 'dark' ? '#cfcfcf' : st === 'cut' ? 'url(#hat)' : st === 'cut2' ? 'url(#hat2)' : st === 'solid' || st === 'hole' ? '#fff' : fail(`"${st}" is not a drawing style.`);
        if (grp.length > 1) o += each({ fill: INK, stroke: INK, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }) + each({ fill: '#fff' }) + (fill !== '#fff' ? each({ fill }) : ''); else o += (fill[0] === 'u' ? each({ fill: '#fff' }) : '') + each({ fill, stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }); } });
    const X0 = ox + box.x0 * s, X1 = ox + box.x1 * s, Y0 = oy - box.y1 * s, Y1 = oy - box.y0 * s;
    for (const d of v.dims || []) { const e = q => ev(V, q);
      if (d.type === 'h') { const a = ox + e(d.x1) * s, b = ox + e(d.x2) * s, ya = oy - e(d.y1 == null ? 0 : d.y1) * s, yb = oy - e(d.y2 == null ? (d.y1 == null ? 0 : d.y1) : d.y2) * s, up = d.side !== 'bottom', y = up ? Y0 - 6 - 34 * (d.row || 1) : Y1 + 6 + 34 * (d.row || 1), k = up ? -5 : 5, lo = Math.min(a, b), hi = Math.max(a, b), t = label(d), tight = hi - lo < t.length * 7.4 + 26;
        o += ln(a, ya + k, a, y + k, .6) + ln(b, yb + k, b, y + k, .6);
        o += hi - lo >= 28 ? ln(lo, y, hi, y, .8, AR) : ln(lo - 18, y, lo, y, .8, { 'marker-end': 'url(#ar)' }) + ln(hi + 18, y, hi, y, .8, { 'marker-end': 'url(#ar)' });
        o += tight ? tx(hi + (hi - lo >= 28 ? 8 : 24), y + 5, t, { a: 'start' }) : tx((lo + hi) / 2, y + 5, t); }
      else if (d.type === 'v') { const a = oy - e(d.y1) * s, b = oy - e(d.y2) * s, xa = ox + e(d.x1 == null ? 0 : d.x1) * s, xb = ox + e(d.x2 == null ? (d.x1 == null ? 0 : d.x1) : d.x2) * s, lf = d.side !== 'right', x = lf ? X0 - 6 - 34 * (d.row || 1) : X1 + 6 + 34 * (d.row || 1), k = lf ? -5 : 5, lo = Math.min(a, b), hi = Math.max(a, b), t = label(d), tight = hi - lo < t.length * 7.4 + 26;
        o += ln(xa + k, a, x + k, a, .6) + ln(xb + k, b, x + k, b, .6);
        o += hi - lo >= 28 ? ln(x, lo, x, hi, .8, AR) : ln(x, lo - 18, x, lo, .8, { 'marker-end': 'url(#ar)' }) + ln(x, hi + 18, x, hi, .8, { 'marker-end': 'url(#ar)' });
        o += tight ? tx(x + (lf ? -9 : 9), (lo + hi) / 2 + 5, t, { a: lf ? 'end' : 'start' }) : tx(x + 5, (lo + hi) / 2, t, { r: -90 }); }
      else if (d.type === 'round') { const a = rad(d.angle || 45), r = e(d.r) * s, cx = ox + e(d.x) * s, cy = oy - e(d.y) * s, px = cx + r * Math.cos(a), py = cy - r * Math.sin(a), g = d.out || 34, qx = px + g * Math.cos(a), qy = py - g * Math.sin(a), sd = Math.cos(a) >= 0 ? 1 : -1; o += ln(qx, qy, px, py, .8, { 'marker-end': 'url(#ar)' }) + ln(qx, qy, qx + 14 * sd, qy) + tx(qx + 20 * sd, qy + 5, label(d), { a: sd > 0 ? 'start' : 'end' }); }
      else if (d.type === 'point') { const px = ox + e(d.x) * s, py = oy - e(d.y) * s, qx = px + (d.dx || 40), qy = py + (d.dy || -40), sd = qx >= px ? 1 : -1; o += tag('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 3, fill: INK }) + ln(px, py, qx, qy) + ln(qx, qy, qx + 12 * sd, qy) + tx(qx + 18 * sd, qy + 5, label(d), { a: sd > 0 ? 'start' : 'end' }); }
      else if (d.type === 'note') o += nb(ox + e(d.x) * s, oy - e(d.y) * s, d.n);
      else fail(`"${d.type}" is not a kind of size mark.`); }
    return o; }
  let out = tag('defs', {}, tag('marker', { id: 'ar', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 10, markerHeight: 10, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, tag('path', { d: 'M0 2L10 5L0 8z' })) + [['hat', 45], ['hat2', -45]].map(([id, r]) => tag('pattern', { id, width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${r})` }, tag('path', { d: 'M0 0V8', stroke: INK, 'stroke-width': 1.2 }))).join(''));
  out += tag('rect', { width: 1700, height: 1060, fill: '#fff' }) + tag('rect', { x: 14, y: 14, width: 1672, height: 1032, rx: 16, fill: 'none', stroke: INK, 'stroke-width': 1.6 });
  // notes
  let g = tx(40, 56, 'NOTES (UNLESS OTHERWISE SPECIFIED)', { a: 'start', s: 15, w: 700 }), ny = 90;
  const auto = [['', 'UNITS: MM. DO NOT MEASURE FROM THE SHEET.'], ['', 'CODES ARE DEFINED IN THE TABLES.']]; if (est.size) auto.push(['', '≈ MEANS ESTIMATED.']); if (tbd.size) auto.push(['', '[TBD] PARTS ARE DRAWN FOR SHAPE ONLY.']);
  (design.notes || []).forEach((t, i) => auto.push([i + 1, String(t).toUpperCase()]));
  auto.forEach(([n, t]) => { if (n) g += nb(50, ny - 4, n); const words = t.split(' '); let line = ''; const lines = []; words.forEach(w => { if ((line + ' ' + w).length > 38) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w; }); lines.push(line); lines.forEach(q => { g += tx(n ? 70 : 40, ny, q, { a: 'start', s: 13 }); ny += 21; }); ny += 8; });
  // main views, third-angle: top above front, right to its right
  const main = design.views.filter(v => v.place !== 'detail'), now = L.at(V), A = L.big, G = now.G, left = 400 + 60 + L.rows('left') * 34, topDim = 34 * L.rows('top'), th = A.G.top ? (A.G.top.y1 - A.G.top.y0) * S : 0;
  const cw = (A.x1 - A.x0) * S, ox = left + cw / 2 - (now.x0 + now.x1) / 2 * S, rowTop = 60 + (th ? th + 100 + topDim : topDim + 20), ch = (A.y1 - A.y0) * S, oy = rowTop + ch / 2 + (now.y0 + now.y1) / 2 * S;
  main.forEach(v => { const b = G[v.place]; let X = ox, Y = oy; if (v.place === 'top') Y = 70 + th / 2 + topDim * .6 + (b.y0 + b.y1) / 2 * S; else if (v.place === 'right') X = left + cw + 120 + (A.G.right.x1 - A.G.right.x0) * S / 2 - (b.x0 + b.x1) / 2 * S; else if (v.place !== 'front') fail(`"${v.place}" is not a place for a view.`);
    const bot = (v.dims || []).filter(d => d.side === 'bottom').reduce((m, d) => Math.max(m, d.row || 1), 0);
    g += drawView(v, X, Y, S, b) + tx(X + (b.x0 + b.x1) / 2 * S, v.place === 'top' ? 48 : Y - b.y0 * S + 36 + 34 * bot, v.title.toUpperCase(), { s: 15, w: 700, l: 1.5 }); });
  const det = design.views.filter(v => v.place === 'detail'); det.forEach((v, i) => { const cell = 1290 / det.length, cx = 50 + cell * (i + .5), b = geometry(v, V), s = Math.min((cell - 190) / (b.x1 - b.x0), 150 / (b.y1 - b.y0), 18), X = cx - (b.x0 + b.x1) / 2 * s, up = Math.max(0, ...(v.dims || []).filter(d => d.side === 'top').map(d => d.row || 1)), dn = Math.max(0, ...(v.dims || []).filter(d => d.side === 'bottom').map(d => d.row || 1)), Y = 862 + (up - dn) * 17 + (b.y0 + b.y1) / 2 * s; g += drawView(v, X, Y, s, b) + tx(cx, 1006, v.title.toUpperCase(), { s: 15, w: 700, l: 1.5 }) + tx(cx, 1024, 'ENLARGED', { s: 12, f: GREY }); });
  // tables
  let y = 56; const table = (t, rows) => { if (!rows.length) return; g += tx(1368, y, t, { a: 'start', s: 14, w: 700, l: 1.2 }); const rh = design.sizes.length > 20 ? 22 : 27; y += 11; rows.forEach(r => { g += ln(1368, y, 1662, y) + tx(1373, y + rh - 8, r[0], { a: 'start', s: 13, w: 700 }) + tx(1412, y + rh - 8, r[1], { a: 'start', s: 12 }) + tx(1657, y + rh - 8, r[2], { a: 'end', s: 12 }); y += rh; }); g += ln(1368, y, 1662, y); y += 36; };
  const val = s => tbd.has(s.code) ? '[TBD]' : (est.has(s.code) ? '≈ ' : '') + f1(V.get(s.code)), scales = s => s.formula != null && dependsOn(design, s.code, design.master);
  const M = design.sizes, row = s => [s.code, s.name, s.formula != null ? pretty(s.formula) + (tbd.has(s.code) || !est.has(s.code) ? ' = ' : ' ') + val(s) : val(s)];
  table('MASTER SIZE', M.filter(s => s.code === design.master).map(row)); table('SCALE WITH ' + design.master, M.filter(scales).map(row));
  table('BUILT FROM OTHERS', M.filter(s => s.formula != null && !scales(s)).map(row)); table('FIXED', M.filter(s => s.formula == null && s.code !== design.master && !isTbd(s)).map(row)); table('STILL OPEN', M.filter(s => isTbd(s) && s.code !== design.master).map(row));
  g += tx(1368, 1022, `DWG ${String(design.id || 'PART').toUpperCase()}   REV ${design.rev || 1}   SHEET 1 OF 1`, { a: 'start', s: 12 });
  return tag('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 1700 1060', role: 'img', 'aria-label': 'Dimensional drawing of ' + design.title }, out + tag('g', { 'font-family': 'Arimo,Helvetica,Arial,sans-serif' }, g));
}
function dependsOn(design, code, target) { const s = design.sizes.find(x => x.code === code); if (!s || s.formula == null) return false; return [...names(ast(s.formula))].some(n => n === target || dependsOn(design, n, target)); }
/* ---------- 3D: the same shapes and formulas, written for Fusion ---------- */
// dim: 0 = plain number, 1 = length, 2 = area. Fusion needs units on plain numbers that are added to lengths.
function fusionExpr(src, nm) {
  const un = a => { switch (a.t) {
    case 'n': return { s: String(a.v), d: 0, lit: true }; case 'id': return a.v === 'pi' ? { s: 'PI', d: 0 } : { s: nm.get(a.v) || fail(`"${a.v}" is not in the size list.`), d: 1 };
    case 'neg': { const x = un(a.a); return { s: `(-${x.s})`, d: x.d, lit: x.lit }; }
    case '*': { const x = un(a.a), y = un(a.b); return { s: `(${x.s} * ${y.s})`, d: x.d + y.d }; }
    case '/': { const x = un(a.a), y = un(a.b); return { s: `(${x.s} / ${y.s})`, d: x.d - y.d }; }
    case '+': case '-': { const x = un(a.a), y = un(a.b); same(x, y); return { s: `(${x.s} ${a.t} ${y.s})`, d: x.d }; }
    case 'f': { const x = a.args.map(un), n = [...FN].find(q => q[1][1] === a.f)[0]; if (n === 'min' || n === 'max') { same(x[0], x[1]); return { s: `${n}(${x[0].s}; ${x[1].s})`, d: x[0].d }; } if (n === 'sqrt') { if (x[0].d % 2) fail('A square root in a size does not make sense.'); return { s: `sqrt(${x[0].s})`, d: x[0].d / 2 }; } if (n === 'abs') return { s: `abs(${x[0].s})`, d: x[0].d }; if (x[0].d) fail('An angle cannot be a length.'); return { s: `${n}(${x[0].s} * 1 deg)`, d: 0 }; } } };
  const same = (x, y) => { if (x.d === y.d) return; const z = x.d === 0 ? x : y, o = x.d === 0 ? y : x; if (z.d !== 0 || o.d !== 1) fail(`"${src}" mixes lengths and areas.`); z.s = `(${z.s} * 1 mm)`; z.d = 1; };
  const r = un(ast(src)); if (r.d === 0) return { s: `(${r.s} * 1 mm)` }; if (r.d !== 1) fail(`"${src}" does not come out to a length.`); return r;
}
const neg = e => typeof e === 'number' ? -e : `-(${e})`;
function loops(sh) { // any shape as closed loops of steps, or circles
  const y = e => sh.flip ? neg(e) : e;
  if (sh.type === 'circle') return [{ circle: [sh.x, y(sh.y), sh.r] }];
  if (sh.type === 'ring') return [{ circle: [sh.x, y(sh.y), sh.r] }, { circle: [sh.x, y(sh.y), sh.hole], hole: true }];
  if (sh.type === 'rect') { const R = sh.round != null && sh.round !== 0, x0 = `(${sh.x})`, x1 = `(${sh.x})+(${sh.w})`, a = `(${sh.y})`, b = `(${sh.y})+(${sh.h})`; if (R) fail('Rounded rectangles are drawn as a path in 3D.'); return [{ d: [['M', x0, y(a)], ['L', x1, y(a)], ['L', x1, y(b)], ['L', x0, y(b)], ['Z']] }]; }
  if (sh.type !== 'path') fail(`A ${sh.type} cannot become solid.`);
  return [{ d: sh.d.map(q => { const c = q[0], o = [c]; if (c === 'A') return ['A', q[1], q[2], sh.flip ? (q[3] ? 0 : 1) : q[3], q[4], y(q[5])]; for (let i = 1; i < q.length; i += 2) o.push(q[i], y(q[i + 1])); return o; }) }];
}
function flat(loop, V, n) { const e = x => ev(V, x), out = []; n = n || 200; if (loop.circle) { const [x, y, r] = loop.circle.map(e); for (let i = 0; i < n * 4; i++) out.push([x + r * Math.cos(i * Math.PI / n / 2), y + r * Math.sin(i * Math.PI / n / 2)]); return out; }
  let c = [0, 0]; for (const q of loop.d) { const k = q[0], v = q.slice(1).map(e); if (k === 'M' || k === 'L') { out.push(v); c = v; } else if (k === 'A') { let [r, lg, ccw, x, y] = v; const p = arcPts(c[0], c[1], r, lg, ccw, x, y), O = circle3(c, p[11], p[23]); let t0 = Math.atan2(c[1] - O[1], c[0] - O[0]), sw = Math.atan2(y - O[1], x - O[0]) - t0; if (ccw && sw <= 0) sw += 2 * Math.PI; if (!ccw && sw >= 0) sw -= 2 * Math.PI; for (let i = 1; i <= n; i++) out.push([O[0] + r * Math.cos(t0 + sw * i / n), O[1] + r * Math.sin(t0 + sw * i / n)]); c = [x, y]; }
    else if (k === 'Q' || k === 'C') { const P = k === 'C' ? [c, v.slice(0, 2), v.slice(2, 4), v.slice(4)] : cubic(c, v); for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; out.push([0, 1].map(j => u * u * u * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t * t * t * P[3][j])); } c = P[3]; } } return out; }
const cubic = (c, v) => [c, [0, 1].map(j => c[j] + 2 / 3 * (v[j] - c[j])), [0, 1].map(j => v[2 + j] + 2 / 3 * (v[j] - v[2 + j])), v.slice(2)];
function circle3(a, b, c) { const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), s = p => p[0] * p[0] + p[1] * p[1]; return [(s(a) * (b[1] - c[1]) + s(b) * (c[1] - a[1]) + s(c) * (a[1] - b[1])) / d, (s(a) * (c[0] - b[0]) + s(b) * (a[0] - c[0]) + s(c) * (b[0] - a[0])) / d]; }
const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
function solids(design) { if (!Array.isArray(design.solids) || !design.solids.length || design.solids.length > 150) fail('This design does not say how it becomes solid yet.');
  return design.solids.map(q => { const v = design.views.find(x => x.place === (q.view || 'front')), sh = q.shape || (v && v.shapes[q.n]); if (!sh) fail('A solid points to a shape that is not there.'); if (!['new', 'join', 'cut'].includes(q.op)) fail('A solid must be new, join or cut.'); if (!/^[A-Za-z][A-Za-z0-9 ]{0,30}$/.test(q.body || '')) fail('A solid needs a body name.'); if (sh.type === 'path' && sh.d.length > 200) fail('A solid path is too long for Fusion; draw one piece and repeat it.'); if (q.about != null && !(Array.isArray(q.about) && q.about.length === 2)) fail('A repeat center is [x, y].'); if (q.repeat != null && !(Number.isInteger(q.repeat) && q.repeat >= 2 && q.repeat <= 400)) fail('A repeat is a whole number of copies around the center, 2 to 400.'); if (q.spin) { if (q.spin !== true) fail('spin is true or left out.'); if (q.repeat != null || q.from != null || q.depth != null) fail('A spun solid takes its heights from its outline: no from, depth or repeat.'); if (!['path', 'rect'].includes(sh.type) || sh.flip) fail('A spun solid is one closed outline: a path or a square-cornered rectangle.'); }
    return { ...q, loops: loops(sh), from: q.from == null ? 0 : q.from }; }); }
function plan3d(design) { // everything Fusion needs, already checked
  const V = resolve(design), nm = new Map(design.sizes.map(s => [s.code, 'S_' + s.code])), lo = masterRange(design.sizes.find(s => s.code === design.master)), V2 = resolve(design, { [design.master]: V.get(design.master) === lo.max ? lo.min : lo.max });
  const X = e => { const a = ev(V, e), z = Math.abs(a) < 1e-9 && Math.abs(ev(V2, e)) < 1e-9; return { v: a, e: z ? null : fusionExpr(a < 0 ? neg(e) : e, nm).s }; }, order = [], done = new Set();
  const put = c => { if (done.has(c)) return; done.add(c); const s = design.sizes.find(q => q.code === c); if (s.formula != null) names(ast(s.formula)).forEach(n => n !== 'pi' && put(n)); order.push({ code: c, name: nm.get(c), note: s.name, e: s.formula != null ? fusionExpr(s.formula, nm).s : `${s.value} mm` }); }; design.sizes.filter(s => !isTbd(s) && !tbdCodes(design).has(s.code)).forEach(s => put(s.code));
  const feats = solids(design).map(q => q.spin ? { ...q, depth: 0, loops: q.loops.map(L => (L.d ? { ...L, d: loops({ type: 'path', d: L.d, flip: true })[0].d } : L)) } : q).map((q, i) => ({ id: i + 1, body: q.body, op: q.op, spin: !!q.spin, repeat: q.repeat || 0, about: q.repeat && q.about ? q.about.map(X) : null, from: X(q.from), depth: X(q.depth), loops: q.loops.map(L => { if (L.circle) { const [x, y, r] = L.circle.map(X); return { circle: { x, y, r }, hole: !!L.hole }; }
    let c = [0, 0], start = null; const pts = [], segs = []; const pt = (x, y) => { const a = X(x), b = X(y), k = pts.findIndex(p => Math.hypot(p.x.v - a.v, p.y.v - b.v) < 1e-7); if (k >= 0) return k; pts.push({ x: a, y: b }); return pts.length - 1; };
    let cur; for (const s of L.d) { const k = s[0]; if (k === 'M') { start = cur = pt(s[1], s[2]); } else if (k === 'L') { const t = pt(s[1], s[2]); if (t !== cur) segs.push({ t: 'L', a: cur, b: t }); cur = t; } else if (k === 'A') { const t = pt(s[4], s[5]), n = s.slice(1, 4).map(z => ev(V, z)), p = arcPts(pts[cur].x.v, pts[cur].y.v, n[0], n[1], n[2], pts[t].x.v, pts[t].y.v); segs.push({ t: 'A', a: cur, b: t, mid: p[11], r: X(s[1]) }); cur = t; }
      else if (k === 'C') { const p = pt(s[1], s[2]), q2 = pt(s[3], s[4]), t = pt(s[5], s[6]); segs.push({ t: 'C', a: cur, p, q: q2, b: t }); cur = t; }
      else if (k === 'Q') { const A0 = L.d, i0 = A0.indexOf(s), prev = A0[i0 - 1], px = prev[prev.length - 2], py = prev[prev.length - 1], mix = (u, w) => `((${u}) + 2*(${w}))/3`; const p = pt(mix(px, s[1]), mix(py, s[2])), q2 = pt(mix(s[3], s[1]), mix(s[4], s[2])), t = pt(s[3], s[4]); segs.push({ t: 'C', a: cur, p, q: q2, b: t }); cur = t; }
      else if (k === 'Z') { if (cur !== start) segs.push({ t: 'L', a: cur, b: start }); cur = start; } } return { pts, segs, hole: false }; }) }));
  const bodies = new Set(feats.map(f => f.body)), layout = (design.printLayout || []).map(l => { if (!bodies.has(l.body)) throw new DesignError(`The print layout names "${l.body}", which is not a part.`); return { body: l.body, flip: !!l.flip, x: ev(V, l.x), y: ev(V, l.y) }; });
  return { title: String(design.title).replace(/[^A-Za-z0-9 -]/g, '').slice(0, 40) || 'Design', params: order, feats, layout, master: { name: nm.get(design.master), value: V.get(design.master), min: lo.min, max: lo.max } };
}
/* independent volume: count a fine grid of columns, layer by layer, per body */
function volumes(design, over) { const V = resolve(design, over), out = new Map(), F = solids(design).map(q => q.spin ? (p => ({ body: q.body, op: q.op, spin: true, z0: Math.min(...p.map(a => a[1])), z1: Math.max(...p.map(a => a[1])), prof: p, polys: [{ p: (r => [[-r, -r], [r, -r], [r, r], [-r, r]])(Math.max(...p.map(a => a[0]))) }] }))(flat(q.loops[0], V, 200)) : ({ body: q.body, op: q.op, z0: ev(V, q.from), z1: ev(V, q.from) + ev(V, q.depth), polys: q.loops.flatMap(L => { const p = flat(L, V, 60), n = q.repeat || 1, [ox, oy] = q.about ? q.about.map(e => ev(V, e)) : [0, 0]; return Array.from({ length: n }, (_, k) => { const a = 2 * Math.PI * k / n, c = Math.cos(a), s = Math.sin(a); return { hole: L.hole, p: k ? p.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]) : p }; }); }) }));
  for (const body of new Set(F.map(f => f.body))) { const f = F.filter(x => x.body === body), P = f.flatMap(x => x.polys.flatMap(q => q.p)), bx = [0, 1].map(j => [P.reduce((m, p) => Math.min(m, p[j]), 1e9), P.reduce((m, p) => Math.max(m, p[j]), -1e9)]), N = Math.min(6000, Math.max(900, Math.ceil((bx[1][1] - bx[1][0]) / 0.04))), hy = (bx[1][1] - bx[1][0]) / N, zs0 = [...new Set(f.flatMap(x => [x.z0, x.z1]))].sort((a, b) => a - b), zs = f.some(x => x.spin) ? zs0.flatMap((z, k) => { const n = k + 1 < zs0.length ? Math.max(1, Math.ceil((zs0[k + 1] - z) / ((zs0[zs0.length - 1] - zs0[0]) / 600))) : 1; return Array.from({ length: n }, (_, i) => k + 1 < zs0.length ? z + (zs0[k + 1] - z) * i / n : z); }) : zs0; let vol = 0;
    const ringX = (prof, z, y) => { const r = spans(prof, z), x = []; for (let i = 0; i + 1 < r.length; i += 2) { const a = Math.max(0, r[i]), b = r[i + 1]; if (b * b <= y * y) continue; const xb = Math.sqrt(b * b - y * y), xa = a * a > y * y ? Math.sqrt(a * a - y * y) : 0; x.push(-xb, -xa, xa, xb); } return x.sort((p, q) => p - q); };
    const spans = (poly, y) => { const x = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if ((a[1] > y) !== (b[1] > y)) x.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } return x.sort((a, b) => a - b); };
    for (let k = 0; k + 1 < zs.length; k++) { const zm = (zs[k] + zs[k + 1]) / 2, L = f.filter(x => x.z0 < zm && x.z1 > zm); let A = 0;
      for (let i = 0; i < N; i++) { const y = bx[1][0] + (i + .5) * hy, ev2 = L.map(x => ({ op: x.op, s: x.spin ? [{ h: false, x: ringX(x.prof, zm, y) }] : x.polys.map(q => ({ h: q.hole, x: spans(q.p, y) })) })), cuts = [...new Set(ev2.flatMap(e => e.s.flatMap(q => q.x)))].sort((a, b) => a - b); const inside = (xs, x) => xs.filter(v => v < x).length % 2 === 1;
        for (let j = 0; j + 1 < cuts.length; j++) { const x = (cuts[j] + cuts[j + 1]) / 2; let on = false; ev2.forEach(e => { const hit = e.s.some(q => !q.h && inside(q.x, x)) && !e.s.some(q => q.h && inside(q.x, x)); if (hit) on = e.op !== 'cut'; }); if (on) A += (cuts[j + 1] - cuts[j]) * hy; } }
      vol += A * (zs[k + 1] - zs[k]); } out.set(body, vol); } return out; }
root.I2P = { plan3d, volumes, solids, fusionExpr, area, flat,  parse, resolve, validate, drawSheet, masterRange, dependsOn, tbdCodes, estCodes, esc, f1, pretty, ev, DesignError };
if (typeof module !== 'undefined') module.exports = root.I2P;
})(typeof globalThis !== 'undefined' ? globalThis : this);
