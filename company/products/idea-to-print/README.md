# idea-to-print

Status: **steps 1 and 2 work on this Mac (picture to parametric 2D sheet, then 3D in Fusion 360)**. A locked checklist (`job.js`) runs each object through picture, sizes, 2D, approval, 3D, approval, print file, real measurement. Printing itself is done by a person.

Turns a picture plus a few caliper sizes into a clean 2D drawing where every size is a code or a formula (`L1 = 6*r`). Changing `r` redraws the sheet. Used by asking Claude: the `picture-to-sketch` skill (`Hardy/.claude/skills/picture-to-sketch/`) runs the steps. It is separate from the website; the site may call it later.

- `engine/engine.js` the size list, formulas, checks and drawing. Runs in the page and in Node. No add-ons, no network, no eval.
- `engine/page.js`, `engine/page.css` the review page. `make.js` draws a sheet.
- `job.js`, `engine/jobs.js` the locked checklist: progress is worked out from proof every time, approvals keep the person's exact words, and `job.json` is a fingerprint chain so edits show. Status page: `designs/index.html`.
- `tools/check_mesh.py` proves the print file is a closed solid with the right volume.
- `make3d.js`, `fusion/template.py` build the approved sheet in a new Fusion document and prove it matches: every sketch fully locked, and volumes compared at three sizes of `r`. Only checked numbers and formulas go into one fixed script; nothing is sent if the Fusion bridge is unlocked.
- `tools/prep_picture.py` removes location and camera details. `tools/measure.py` finds edges in a picture.
- `samples/` protractor (real picture, checked against the original), bunny-hook (waiting for sizes), scissors (example numbers).
- `designs/` real work, one folder each, never committed.

Rules: the size list is the master copy. Every size says where it came from. No 3D until the 2D is approved, and no approval while an important size is [TBD]. See PRD.md and TESTING.md.
