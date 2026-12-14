(function () {
'use strict';
const $ = id => document.getElementById(id), D = JSON.parse($('design').textContent), E = I2P, base = {}, SHOW = { mode: 'both' };
D.sizes.forEach(s => { if (s.formula == null && s.source !== 'tbd') base[s.code] = s.value; }); let now = { ...base };
const mk = (n, a, t) => { const e = document.createElement(n); for (const k in a || {}) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
const M = D.sizes.find(s => s.code === D.master), tbd = E.tbdCodes(D), est = E.estCodes(D), SRC = { measured: 'Measured', choice: 'Your choice', formula: 'Formula', estimated: 'Estimated', tbd: '[TBD]' };
const cells = {};
D.sizes.forEach(s => { const tr = mk('tr'); tr.append(mk('td', {}, s.code), mk('td', {}, s.name), mk('td', {}, s.formula != null ? E.pretty(s.formula) : s.code === D.master ? 'master' : s.source === 'tbd' ? '–' : 'fixed'));
  const td = mk('td'); if (s.formula == null && s.source !== 'tbd' && s.code !== D.master) { const i = mk('input', { type: 'number', step: '0.1', min: '0.1', max: '2000', id: 'in-' + s.code, 'aria-label': s.name + ' in millimeters' }); i.value = s.value; i.addEventListener('change', () => { const v = parseFloat(i.value); if (v > 0 && v <= 2000) now[s.code] = v; else i.value = now[s.code]; draw(); }); td.append(i); cells[s.code] = i; } else { const b = mk('b'); td.append(b); cells[s.code] = b; }
  const k = mk('td'); k.append(mk('span', { class: 'tag ' + s.source }, SRC[s.source])); if (s.measured != null) k.append(mk('span', { class: 'why' }, ' ' + s.measured + ' mm.')); if (s.reason) k.append(mk('span', { class: 'why' }, ' ' + s.reason)); tr.append(td, k); $('rows').append(tr); });
if (M.source !== 'tbd') { const g = E.masterRange(M); Object.assign($('r'), { min: g.min, max: g.max, step: 0.5, value: M.value }); $('r').addEventListener('input', () => { now[M.code] = +$('r').value; draw(); }); } else $('bar').hidden = true;
$('rName').textContent = M.code;
function draw() { let V; try { V = E.resolve(D, now); $('sheet').innerHTML = E.drawSheet(D, now, SHOW.mode); $('err').hidden = true; } catch (e) { $('err').hidden = false; $('err').textContent = 'That size cannot be drawn: ' + e.message; return; }
  D.sizes.forEach(s => { const c = cells[s.code]; if (c.tagName === 'B') c.textContent = tbd.has(s.code) ? '[TBD]' : (est.has(s.code) ? '≈ ' : '') + E.f1(V.get(s.code)); });
  if (M.source !== 'tbd') $('rOut').textContent = E.f1(now[M.code]);
  const ul = $('checks'); ul.textContent = ''; (D.checks || []).forEach(c => { const a = E.ev(V, c.left), b = E.ev(V, c.right), ok = a >= b - 1e-9, li = mk('li'); li.append(mk('b', { class: ok ? 'good' : 'bad' }, ok ? 'OK' : 'Look'), mk('span', {}, `${c.name}: ${E.f1(a)}, needs at least ${E.f1(b)}`)); ul.append(li); });
  const ch = Object.keys(base).filter(k => now[k] !== base[k]); $('changed').hidden = !ch.length; $('say').value = ch.map(k => `${k} = ${now[k]}`).join(', '); }
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { SHOW.mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); }));
$('reset').addEventListener('click', () => { now = { ...base }; if (M.source !== 'tbd') $('r').value = M.value; Object.keys(base).forEach(k => { if (cells[k].tagName === 'INPUT') cells[k].value = base[k]; }); draw(); });
$('say').addEventListener('focus', () => $('say').select());
draw();
})();
