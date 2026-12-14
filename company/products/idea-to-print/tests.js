/* node tests.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), E = require('./engine/engine.js');
let n = 0, bad = 0; const ok = (name, c) => { n++; if (!c) { bad++; console.log('FAIL ' + name); } }, no = (name, f) => { let t = false; try { f(); } catch (e) { t = e instanceof E.DesignError; } ok(name, t); };
const load = s => JSON.parse(fs.readFileSync(path.join(__dirname, 'samples', s, 'design.json'))), copy = o => JSON.parse(JSON.stringify(o)), size = (d, c) => d.sizes.find(s => s.code === c);
const words = (d, o, m) => [...E.drawSheet(d, o, m).matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(q => q[1]);
const V = new Map([['r', 10], ['T', 3]]);
ok('math', E.ev(V, '2*r + T/2 - (1+1)') === 19.5); ok('minus', E.ev(V, '-r*-2') === 20); ok('functions', Math.abs(E.ev(V, 'sqrt(r*r) + sin(30)') - 10.5) < 1e-9); ok('order', E.ev(V, '12/2/3') === 2);
['alert(1)', 'constructor', '__proto__', 'r.constructor', 'r[0]', 'this', 'process', 'require("fs")', 'r;T', 'r=3', '`r`', '"a"', 'r**2', 'r^2', '2r', '(r', 'r)', '', '1/0', 'sqrt(0-1)', 'min(1)', 'toString', 'r,T', '1e9', '()=>1'].forEach(x => no('refuses ' + x, () => E.ev(V, x)));
no('refuses deep nesting', () => E.ev(V, '('.repeat(60) + 'r' + ')'.repeat(60))); no('refuses long', () => E.ev(V, '1+'.repeat(200) + '1'));
const S = load('scissors'), a = E.resolve(S), b = E.resolve(S, { r: 16 });
ok('scales with r', a.get('L1') === 78 && b.get('L1') === 96 && Math.abs(b.get('W1') - 19.2) < 1e-9); ok('fixed stays', ['T', 'B', 'P', 'C', 'G'].every(c => a.get(c) === b.get(c))); ok('built sizes follow', b.get('L') === 96 + 80 + 16 + 5);
ok('r cannot override a formula', E.resolve(S, { L1: 5 }).get('L1') === 78); ok('drawing changes with r', words(S, { r: 16 }, 'mm').includes('96.0') && E.drawSheet(S, null, 'code') !== E.drawSheet(S, { r: 16 }, 'code')); ok('drawing changes with T', E.drawSheet(S, null, 'mm') !== E.drawSheet(S, { T: 4 }, 'mm'));
ok('typed sizes shown exactly', ['2× R 13.0', 'B', '5.0', '3.0', '161.0', 'Ø 5.3', '15.6'].every(t => words(S, null, 'mm').includes(t)));
let d = copy(S); size(d, 'L1').formula = '6.2*r'; ok('over 2% must be estimated', E.validate(d).errors.some(e => /estimated/.test(e))); size(d, 'L1').source = 'estimated'; ok('4% allowed as estimated', !E.validate(d).errors.length);
size(d, 'L1').formula = '7*r'; ok('over 5% refused', E.validate(d).errors.some(e => /Use the measured number/.test(e)));
d = copy(S); delete size(d, 'L1').reason; ok('a formula needs a reason', E.validate(d).errors.length > 0); d = copy(S); size(d, 'L1').formula = 'L - 83'; ok('circular refused', E.validate(d).errors.some(e => /circle/.test(e)));
d = copy(S); size(d, 'E1').formula = 'zz'; ok('unknown code refused', E.validate(d).errors.length > 0); d = copy(S); size(d, 'T').value = -1; ok('negative refused', E.validate(d).errors.length > 0); d = copy(S); d.sizes.push(copy(d.sizes[0])); ok('duplicate refused', E.validate(d).errors.length > 0);
ok('[TBD] blocks approval', !E.validate(S).ready && E.validate(S).blocking[0] === 'K1'); d = copy(S); size(d, 'K1').important = false; ok('unimportant [TBD] does not block', E.validate(d).ready); ok('[TBD] is never shown as a number', !words(S, null, 'both').some(t => /30\.0/.test(t)) && words(S, null, 'mm').includes('[TBD]'));
d = copy(S); size(d, 'K1').value = 30; ok('[TBD] cannot hide a value', E.validate(d).errors.length > 0);
const P = load('protractor'); ok('protractor ready', E.validate(P).ready); ok('estimate marked on drawing', words(P, null, 'mm').includes('R ≈ 40.0')); ok('size built on an estimate is marked', words(P, null, 'mm').includes('≈ 20.0'));
d = copy(P); Object.assign(size(d, 'H1'), { source: 'estimated', value: 7, px: [[570, 470.7], [570, 498.6]] }); ok('tiny estimates refused', E.validate(d).errors.some(e => /too small/.test(e)));
d = copy(P); Object.assign(size(d, 'R2'), { formula: 'r*0.8' }); ok('estimate must match picture', E.validate(d).errors.some(e => /picture says/.test(e)));
d = copy(P); d.sizes.push({ code: 'Z9', name: 'extra', source: 'measured', value: 400, px: [[406, 497], [893.9, 497]] }, { code: 'Z8', name: 'extra2', source: 'measured', value: 120, px: [[406, 498], [893.9, 498]] }); ok('400 for 120 noticed', E.validate(d).warnings.some(e => /Z9 is 400/.test(e)));
// hostile text must come out as plain text
const evil = '</script><img src=x onerror=alert(1)>"\'&'; d = copy(S); d.title = evil; d.purpose = evil; d.notes = [evil]; d.id = evil; size(d, 'T').name = evil.slice(0, 39); size(d, 'T').reason = evil; size(d, 'K1').ask = evil; size(d, 'B').said = evil; d.views[1].title = evil; d.views[1].dims[0].mark = evil;
const svg = E.drawSheet(d, null, 'both'); ok('drawing has no injected tags', !/<(img|script)/i.test(svg));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'i2p-')); const go = (c, dir) => { try { return [0, execFileSync('node', [path.join(__dirname, 'make.js'), c, dir], { encoding: 'utf8', stdio: 'pipe' })]; } catch (e) { return [1, String(e.stdout) + e.stderr]; } };
fs.writeFileSync(path.join(tmp, 'design.json'), JSON.stringify(d)); ok('hostile design still builds', go('sheet', tmp)[0] === 0); const html = fs.readFileSync(path.join(tmp, 'sheet.html'), 'utf8');
ok('page has no injected tags', !/<img/i.test(html) && (html.match(/<script/g) || []).length === 3 && (html.match(/<\/script>/g) || []).length === 3); ok('page contacts nobody', !/(src|href|action)\s*=\s*["']?https?:/i.test(html) && !/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(html) && /default-src 'none'/.test(html)); ok('no eval in our code', !/\beval\(|new Function/.test(fs.readFileSync(path.join(__dirname, 'engine/engine.js'), 'utf8') + fs.readFileSync(path.join(__dirname, 'engine/page.js'), 'utf8')));
d.picture = { file: '../secret.png', width: 10, height: 10 }; fs.writeFileSync(path.join(tmp, 'design.json'), JSON.stringify(d)); ok('picture must stay in its folder', go('sheet', tmp)[0] === 1);
fs.rmSync(tmp, { recursive: true });
['protractor', 'bunny-hook', 'scissors'].forEach(s => { const q = load(s); ok(s + ' has no errors', !E.validate(q).errors.length); const m = size(q, q.master), g = E.masterRange(m); if (m.source !== 'tbd') [g.min, g.max].forEach(r => { const t = E.drawSheet(q, { [m.code]: r }, 'both'); ok(`${s} draws at ${r}`, !/NaN|Infinity|undefined/.test(t)); }); ok(s + ' clean numbers', !/NaN|Infinity|undefined/.test(E.drawSheet(q, null, 'both'))); });
// 3D
const N = new Map([['r', 'S_r'], ['T', 'S_T']]), fx = e => E.fusionExpr(e, N).s;
ok('3D formula', fx('2*r') === '(2 * S_r)'); ok('3D adds units', fx('r + 5') === '(S_r + (5 * 1 mm))'); ok('3D plain number', fx('3') === '(3 * 1 mm)'); ok('3D root', fx('sqrt(r*r - T*T)') === 'sqrt(((S_r * S_r) - (S_T * S_T)))');
no('3D refuses area', () => fx('r*T')); no('3D refuses mixed units', () => fx('r*r + T')); no('3D refuses unknown', () => fx('zz'));
ok('protractor volume', Math.abs(E.volumes(P).get('Protractor') - 9402.26) < 9402 * .002); ok('scissors halves are equal', Math.abs(E.volumes(S).get('Half A') - E.volumes(S).get('Half B')) < 1); ok('pin volume', Math.abs(E.volumes(S).get('Pivot pin') - Math.PI * 6.25 * 6.3) < .2);
d = copy(P); d.solids[0].body = 'x"; import os #'; no('3D refuses odd names', () => E.plan3d(d)); d = copy(P); d.solids[0].op = 'run'; no('3D refuses odd steps', () => E.plan3d(d)); d = copy(P); delete d.solids; no('3D needs solids', () => E.plan3d(d));
d = copy(P); d.title = evil; size(d, 'T').name = evil.slice(0, 39); ok('3D title is plain', /^[A-Za-z0-9 -]*$/.test(E.plan3d(d).title)); ok('3D formulas are plain', JSON.stringify(E.plan3d(P)).match(/"e":"([^"]*)"/g).every(q => /^"e":"[A-Za-z0-9_ .+\-*\/();]*"$/.test(q)));
const g3 = dir => { try { execFileSync('node', [path.join(__dirname, 'make3d.js'), dir], { encoding: 'utf8', stdio: 'pipe' }); return ''; } catch (e) { return String(e.stderr); } }, t3 = fs.mkdtempSync(path.join(os.tmpdir(), 'i2p-')), w3 = q => fs.writeFileSync(path.join(t3, 'design.json'), JSON.stringify(q));
w3({ ...copy(P), picture: undefined }); ok('no 3D before approval', /has not been approved/.test(g3(t3))); w3(S); ok('no 3D with [TBD]', /Still \[TBD\]: K1/.test(g3(t3))); fs.rmSync(t3, { recursive: true });
{ const sp = (shapes, solids) => ({ id: 'T', title: 't', master: 'R', sizes: [{ code: 'R', name: 'r', source: 'choice', value: 10, said: 'x' }], views: [{ place: 'front', title: 'F', shapes, dims: [] }], solids });
  const v = E.volumes(sp([{ type: 'rect', style: 'solid', x: 'R', y: 0, w: 10, h: 10 }, { type: 'path', style: 'solid', d: [['M', 0, 0], ['L', 20, 0], ['L', 0, 30], ['Z']] }], [{ body: 'A', op: 'new', view: 'front', n: 0, spin: true }, { body: 'B', op: 'new', view: 'front', n: 1, spin: true }, { body: 'A', op: 'join', shape: { type: 'rect', x: -2, y: -2, w: 4, h: 4 }, depth: 5 }]));
  ok('spun ring volume', Math.abs(v.get('A') - (Math.PI * 3000 + 80)) / v.get('A') < 0.002); ok('spun cone volume', Math.abs(v.get('B') - Math.PI * 4000) / v.get('B') < 0.002);
  no('spin takes no depth', () => E.plan3d(sp([{ type: 'rect', style: 'solid', x: 'R', y: 0, w: 10, h: 10 }], [{ body: 'A', op: 'new', view: 'front', n: 0, spin: true, depth: 5 }])));
  no('spin needs an outline', () => E.plan3d(sp([{ type: 'circle', style: 'solid', x: 20, y: 5, r: 3 }], [{ body: 'A', op: 'new', view: 'front', n: 0, spin: true }])));
  ok('spun outline is drawn upright', E.plan3d(sp([{ type: 'rect', style: 'solid', x: 'R', y: 0, w: 10, h: 10 }], [{ body: 'A', op: 'new', view: 'front', n: 0, spin: true }])).feats[0].loops[0].pts.some(p => p.y.v === -10)); }
console.log(`${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
