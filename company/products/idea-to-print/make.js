#!/usr/bin/env node
/* node make.js check <folder>     check a design
   node make.js sheet <folder>     check it, then write sheet.html and sheet.svg */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), E = require('./engine/engine.js');
const [, , cmd, dir] = process.argv, here = f => path.join(__dirname, f), read = f => fs.readFileSync(f, 'utf8');
const stop = m => { console.error(m); process.exit(1); };
if (!['check', 'sheet'].includes(cmd) || !dir) stop(read(__filename).split('*/')[0].split('/*')[1]);
const folder = path.resolve(dir), file = path.join(folder, 'design.json'); if (!fs.existsSync(file)) stop('There is no design.json in ' + folder);
let D; try { D = JSON.parse(read(file)); } catch (e) { stop('design.json cannot be read: ' + e.message); }
const R = E.validate(D);
R.errors.forEach(m => console.log('ERROR    ' + m)); R.warnings.forEach(m => console.log('LOOK     ' + m)); (R.blocking || []).forEach(c => console.log('ASK      ' + c + ': ' + D.sizes.find(s => s.code === c).name));
R.info.forEach((v, c) => { if (v.off != null) console.log(`FORMULA  ${c} is ${v.off.toFixed(1)}% from the measurement`); if (v.picOff != null) console.log(`PICTURE  ${c} is ${v.picOff.toFixed(1)}% from the picture`); });
if (R.errors.length) stop('Not drawn. Fix the errors first.');
let approved = null; try { const J = require('./engine/jobs.js'), st = J.state(folder); if (st.done.ok2d) approved = st.last('ok2d').date.slice(0, 10); } catch (e) { /* a sample, not a job */ }
const state = approved ? 'Approved ' + approved : R.ready ? 'Ready for your approval' : `Waiting for ${R.blocking.length} size${R.blocking.length > 1 ? 's' : ''}`;
console.log('STATUS   ' + state);
if (cmd === 'check') process.exit(0);
const X = E.esc; let pic = '';
if (D.picture) { const p = path.resolve(folder, D.picture.file); if (path.dirname(p) !== folder) stop('The picture must be inside the design folder.'); const ext = path.extname(p).slice(1).toLowerCase().replace('jpg', 'jpeg'); if (!['png', 'jpeg', 'webp'].includes(ext)) stop('The picture must be PNG, JPG or WebP.'); const b = fs.readFileSync(p); if (b.length > 12e6) stop('The picture is too large. Run tools/prep_picture.py first.');
  const w = +D.picture.width, h = +D.picture.height, q = Math.max(w, h) / 46; if (!(w > 0 && h > 0)) stop('The picture needs its width and height.');
  const marks = D.sizes.filter(s => s.letter && s.at).map(s => { const [x, y] = s.at.map(Number), [bx, by] = (s.tagAt || [x + q * 2.2, y - q * 2.2]).map(Number); return `<path d="M${x} ${y}L${bx} ${by}" stroke="#fff" stroke-width="${q / 3.2}"/><path d="M${x} ${y}L${bx} ${by}" stroke="#02848d" stroke-width="${q / 6}"/><circle cx="${x}" cy="${y}" r="${q / 3.5}" fill="#02848d" stroke="#fff" stroke-width="${q / 10}"/><circle cx="${bx}" cy="${by}" r="${q}" fill="#032859" stroke="#fff" stroke-width="${q / 8}"/><text x="${bx}" y="${by + q * .38}" text-anchor="middle" font-family="Avenir Next,sans-serif" font-weight="800" font-size="${q * 1.1}" fill="#fff">${X(s.letter)}</text>`; }).join('');
  pic = `<div class="pic"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Your picture with the parts labeled"><image href="data:image/${ext};base64,${b.toString('base64')}" width="${w}" height="${h}"/>${marks}</svg></div>`; }
const asks = D.sizes.filter(s => s.source === 'tbd'), given = D.sizes.filter(s => s.letter && s.source !== 'tbd');
const ask = asks.length ? `<h3>Please measure</h3><ol class="ask">${asks.map(s => `<li><b>${X(s.letter || s.code)}. ${X(s.name)}</b>${s.ask ? ': ' + X(s.ask) : ''}${s.important === false ? ' (can wait)' : ''}</li>`).join('')}</ol><p class="muted">Type the answers in the chat. "I don't know" is fine.</p>` : '';
const got = given.length ? `<h3>What you told me</h3><ul class="plain">${given.map(s => `<li><b>${X(s.letter)}.</b> ${X(s.name)}${s.said != null ? ': ' + X(s.said) : ''}</li>`).join('')}</ul>` : '';
const look = R.warnings.length ? `<h3>Please look at</h3><ul class="plain">${R.warnings.map(w => `<li>${X(w)}</li>`).join('')}</ul>` : '';
const engine = read(here('engine/engine.js')), pageJs = read(here('engine/page.js')), sha = t => `'sha256-${crypto.createHash('sha256').update(t).digest('base64')}'`;
const json = JSON.stringify(D).replace(/[<\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src ${sha(engine)} ${sha(pageJs)}; base-uri 'none'; form-action 'none'">
<title>${X(D.title)} 2D sheet</title><style>${read(here('engine/page.css'))}</style></head><body>
<header><h1>${X(D.title)}</h1><p class="muted">${X(D.purpose || '')}</p><span class="status ${R.ready ? 'ready' : ''}">${X(state)}</span></header>
<div class="bar" id="bar"><div><label for="r"><span id="rName"></span> = <output id="rOut" for="r"></output> mm</label><input type="range" id="r"><button type="button" id="reset">Reset sizes</button></div></div>
<main><section><h2>1. Picture and sizes</h2><div class="${pic ? 'two' : ''}">${pic}<div>${ask}${got}${look}</div></div>
<div class="tbl"><table><thead><tr><th>Code</th><th>Part</th><th>Formula</th><th>Size (mm)</th><th>Where it came from</th></tr></thead><tbody id="rows"></tbody></table></div>
<div id="changed" hidden><label for="say">To keep these changes, copy this into the chat:</label><input id="say" readonly></div></section>
<section><div class="head"><h2>2. Parametric 2D sheet</h2><div class="seg" role="group" aria-label="Show sizes as"><button type="button" data-mode="code" aria-pressed="false">Codes</button><button type="button" data-mode="mm" aria-pressed="false">Millimeters</button><button type="button" data-mode="both" aria-pressed="true">Both</button></div></div><p id="err" hidden></p><div class="sheet" id="sheet" tabindex="0" aria-label="Drawing sheet, scrolls sideways"></div></section>
${(D.checks || []).length ? '<section><h2>Checks</h2><ul class="checks" id="checks"></ul></section>' : '<ul id="checks" hidden></ul>'}
<footer>Drawing format adapted from dimensional-drawing by Enes Ozturk (MIT). This page works offline and sends nothing.</footer></main>
<script type="application/json" id="design">${json}</script><script>${engine}</script><script>${pageJs}</script></body></html>`;
fs.writeFileSync(path.join(folder, 'sheet.html'), html); fs.writeFileSync(path.join(folder, 'sheet.svg'), E.drawSheet(D, null, 'both'));
console.log('WROTE    ' + path.join(folder, 'sheet.html'));
