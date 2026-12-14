#!/usr/bin/env node
/* node make3d.js <folder> [--trial]    build the approved 2D sheet as 3D in a new Fusion document (jobs use: node job.js model)
   --trial builds before approval, only to look at; a trial is never a print file
   --discard closes the new document again after checking (for tests) */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), E = require('./engine/engine.js'), J = require('./engine/jobs.js');
const stop = m => { console.error(m); process.exit(1); }, folder = path.resolve(process.argv[2] || ''), trial = process.argv.includes('--trial');
if (!process.argv[2] || !fs.existsSync(path.join(folder, 'design.json'))) stop('Which design folder?');
const D = JSON.parse(fs.readFileSync(path.join(folder, 'design.json'))), R = E.validate(D); if (R.errors.length) stop('Fix the 2D first: ' + R.errors[0]); if (R.blocking.length) stop('Still [TBD]: ' + R.blocking.join(', '));
const iP = process.argv.indexOf('--print'), printName = iP > 0 ? process.argv[iP + 1] : null; if (printName != null && (trial || !/^[a-z0-9-]+$/.test(printName))) stop('A trial is never a print file.');
const fp = J.fingerprint(D); if (!trial) { try { J.need(folder, printName ? 'print' : 'model'); } catch (e) { stop((e.message.startsWith('Locked') ? '' : 'The 2D sheet has not been approved. ') + e.message); } }
let plan; try { plan = E.plan3d(D); } catch (e) { stop(e.message); }
const okExpr = /^[A-Za-z0-9_ .+\-*/();]*$/; (function walk(o) { if (o && typeof o === 'object') { if (typeof o.e === 'string' && !okExpr.test(o.e)) stop('A formula has something unexpected.'); Object.values(o).forEach(walk); } })(plan);
const ask = (method, p, body, headers) => new Promise((yes, no) => { const q = http.request({ host: '127.0.0.1', port: 7654, path: p, method, headers: { 'Content-Type': 'application/json', 'Content-Length': body ? Buffer.byteLength(body) : 0, ...headers }, timeout: p === "/execute" ? 600000 : 60000 }, r => { let t = ''; r.on('data', c => t += c); r.on('end', () => yes({ code: r.statusCode, text: t })); }); q.on('error', no); q.on('timeout', () => q.destroy(new Error('Fusion took too long.'))); if (body) q.write(body); q.end(); });
(async () => {
  let secret = ''; try { secret = fs.readFileSync(path.join(os.homedir(), '.fusion-mcp-secret'), 'utf8').trim(); } catch (e) { /* none */ } if (!secret) stop('The Fusion password file is missing, so nothing was sent.');
  const open = await ask('GET', '/health').catch(() => stop('Fusion is not answering. Open Fusion and start the bridge add-in.')); if (open.code !== 401) stop('The Fusion bridge is unlocked, so nothing was sent.');
  const asc = s => JSON.stringify(s).replace(/[\u007f-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), py = `import json\nPLAN = json.loads(${asc(JSON.stringify(plan))})\nOUT = ${asc(folder)}\nPRINT = ${printName ? asc(printName) : 'None'}\nDISCARD = ${process.argv.includes('--discard') ? 'True' : 'False'}\n` + fs.readFileSync(path.join(__dirname, 'fusion/template.py'), 'utf8');
  const r = await ask('POST', '/execute', JSON.stringify({ script: py }), { Authorization: 'Bearer ' + secret }), t = (JSON.parse(r.text).result || JSON.parse(r.text).error || ''), m = /RESULT (.*)/.exec(t); if (!m) stop(t);
  const g = JSON.parse(m[1]); let good = !g.problems.length && !g.overlaps.length && g.sketches_fully_set.every(Boolean); console.log('Sketches fully set by sizes: ' + g.sketches_fully_set.filter(Boolean).length + ' of ' + g.sketches_fully_set.length + (g.problems.length ? '   problems: ' + g.problems.join(', ') : ''));
  for (const [k, o] of [['now', null], ['min', { [D.master]: plan.master.min }], ['max', { [D.master]: plan.master.max }], ['back', null]]) E.volumes(D, o).forEach((v, b) => { const q = g[k][b], off = q ? Math.abs(q.volume - v) / v * 100 : 100; if (!q || off > 0.5 || !q.solid) good = false; console.log(`${k.padEnd(5)} ${b}: Fusion ${q ? q.volume.toFixed(1) : 'missing'} mm3, expected ${v.toFixed(1)} (${off.toFixed(2)}% off)   size ${q ? q.size.map(x => x.toFixed(2)).join(' x ') : ''}`); });
  if (g.overlaps.length) console.log('Parts run into each other: ' + g.overlaps.join(', '));
  const extra = Object.keys(g.now).length - E.volumes(D).size; if (extra) { good = false; console.log('Unexpected loose pieces: ' + extra); }
  if (!printName) fs.writeFileSync(path.join(folder, '3d-check.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), design: fp, trial, good, ...g }, null, 1) + '\n'); console.log(good ? '3D MATCHES THE 2D' : '3D DOES NOT MATCH YET'); process.exit(good ? 0 : 1);
})().catch(e => stop(e.message));
