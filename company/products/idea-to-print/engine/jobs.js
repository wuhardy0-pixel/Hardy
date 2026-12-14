/* The locked checklist. Progress is worked out from proof every time, never just marked done.
   job.json is a chain: each entry carries the fingerprint of the one before, so edits show. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), E = require('./engine.js');
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const STEPS = [['picture', 'Picture', 'Claude'], ['sizes', 'Sizes', 'you'], ['sheet', '2D sheet', 'Claude'], ['ok2d', '2D approved', 'you'], ['model', '3D model', 'Claude'], ['ok3d', '3D approved', 'you'], ['print', 'Print file', 'Claude'], ['real', 'Printed and measured', 'you']];
class JobError extends Error {}
const no = m => { throw new JobError(m); };
const file = (dir, f) => path.join(dir, f), has = (dir, f) => fs.existsSync(file(dir, f)), json = (dir, f) => { try { return JSON.parse(fs.readFileSync(file(dir, f), 'utf8')); } catch (e) { return null; } };
function design(dir) { if (!has(dir, 'design.json')) return null; try { return JSON.parse(fs.readFileSync(file(dir, 'design.json'), 'utf8')); } catch (e) { no('design.json cannot be read: ' + e.message); } }
/* the fingerprint of everything the person is approving: the numbers, the shapes and the finished drawing */
function fingerprint(D) { return sha(JSON.stringify([D.sizes, D.views, D.master, D.checks, D.notes, D.solids, D.title]) + E.drawSheet(D, null, 'both')); }
const body = e => JSON.stringify([e.step, e.date, e.proof, e.words, e.prev]);
function load(dir) { const j = json(dir, 'job.json'); if (!j) no('There is no job here yet. Start one with: node job.js new <name>'); let prev = 'start'; for (const e of j.entries) { if (e.prev !== prev || e.hash !== sha(body(e))) no('The job record was changed by hand. Nothing more will be done with it until a person looks at it.'); prev = e.hash; } return j; }
function add(dir, step, proof, words) { const j = load(dir), last = j.entries[j.entries.length - 1], e = { step, date: new Date().toISOString(), proof, words: words || null, prev: last ? last.hash : 'start' }; e.hash = sha(body(e)); j.entries.push(e); fs.writeFileSync(file(dir, 'job.json'), JSON.stringify(j, null, 1) + '\n'); return e; }
const last = (j, s) => [...j.entries].reverse().find(e => e.step === s);
function jpegClean(b) { // no camera or location block, no comment, nothing after the end
  if (b[0] !== 0xff || b[1] !== 0xd8) return false; let i = 2; while (i < b.length - 4) { if (b[i] !== 0xff) return false; const m = b[i + 1]; if (m === 0xda) break; if ((m >= 0xe1 && m <= 0xef) || m === 0xfe) return false; i += 2 + b.readUInt16BE(i + 2); } return b.lastIndexOf(Buffer.from([0xff, 0xd9])) === b.length - 2; }
/* which steps are really done, and what is needed next */
function state(dir) {
  const j = load(dir), D = design(dir), done = {}, why = {}; let R = null, fp = null;
  const p = last(j, 'picture'); if (!p) why.picture = 'Send a picture, or say there is none.'; else if (p.proof.none) done.picture = true; else if (!has(dir, 'picture.jpg')) why.picture = 'The picture is missing.'; else { const b = fs.readFileSync(file(dir, 'picture.jpg')); if (sha(b) !== p.proof.picture) why.picture = 'The picture changed since it was checked.'; else if (!jpegClean(b)) why.picture = 'The picture still has hidden details.'; else done.picture = true; }
  if (done.picture) { if (!D) why.sizes = 'Claude has not labeled the parts yet.'; else { R = E.validate(D); const quiet = R.errors.length ? [] : D.sizes.filter(s => ['measured', 'choice'].includes(s.source) && !s.said);
    if (R.errors.length) why.sizes = R.errors[0]; else if (R.blocking.length) why.sizes = 'Please measure: ' + R.blocking.map(c => { const s = D.sizes.find(q => q.code === c); return (s.letter ? s.letter + ', ' : '') + s.name; }).join('; '); else if (quiet.length) why.sizes = 'No record of you giving: ' + quiet.map(s => s.name).join(', ');
    else if (!p.proof.none && (!D.picture || D.picture.file !== 'picture.jpg')) why.sizes = 'The design is not using the checked picture.';
    else { let plan = null; try { plan = E.plan3d(D); } catch (e) { why.sizes = 'It cannot become 3D yet: ' + e.message; } if (plan) { done.sizes = true; fp = fingerprint(D); } } } }
  const seen = (s, k) => { const e = last(j, s); return e && e.proof.design === fp && (!k || k(e)) ? e : null; }, shot = f => has(dir, f) ? sha(fs.readFileSync(file(dir, f))) : null;
  if (done.sizes) { const e = seen('sheet'); if (!e) why.sheet = last(j, 'sheet') ? 'The design changed, so the sheet must be drawn and looked at again.' : 'The sheet must be drawn and looked at.'; else if (shot('sheet.png') !== e.proof.image) why.sheet = 'The sheet picture changed since it was looked at.'; else done.sheet = true; }
  if (done.sheet) { if (seen('ok2d', e => e.proof.sheet === last(j, 'sheet').hash)) done.ok2d = true; else why.ok2d = last(j, 'ok2d') ? 'It changed since you approved it. Please look again.' : 'Look at the 2D sheet and approve it, or say what to change.'; }
  if (done.ok2d) { const e = seen('model'), c = json(dir, '3d-check.json'); if (!e) why.model = 'Build it in Fusion and look at it.'; else if (!c || sha(JSON.stringify(c)) !== e.proof.check || !c.good || c.trial || c.design !== fp) why.model = 'The 3D check is missing or did not pass.'; else if (shot('3d-angled.png') !== e.proof.image) why.model = 'The 3D picture changed since it was looked at.'; else done.model = true; }
  if (done.model) { if (seen('ok3d', e => e.proof.model === last(j, 'model').hash)) done.ok3d = true; else why.ok3d = last(j, 'ok3d') ? 'The 3D changed since you approved it. Please look again.' : 'Look at the 3D model and approve it, or say what to change.'; }
  if (done.ok3d) { const e = seen('print', q => q.proof.ok3d === last(j, 'ok3d').hash); if (!e) why.print = 'Make the print file.'; else if (!Object.entries(e.proof.files).every(([f, h]) => shot(f) === h)) why.print = 'A print file changed since it was checked.'; else done.print = true; }
  if (done.print) { if (seen('real', q => q.proof.print === last(j, 'print').hash)) done.real = true; else why.real = 'Print one, measure it, and tell Claude a size.'; }
  const next = STEPS.find(s => !done[s[0]]); return { j, D, R, fp, done, why, next: next ? next[0] : null, last: s => last(j, s) };
}
function need(dir, step) { const s = state(dir); for (const [k, n] of STEPS) { if (k === step) return s; if (!s.done[k]) no(`Locked. First finish "${n}": ${s.why[k]}`); } }
module.exports = { STEPS, JobError, no, sha, load, add, state, need, fingerprint, jpegClean, design, json };
