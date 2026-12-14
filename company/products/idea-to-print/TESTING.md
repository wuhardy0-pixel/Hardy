# Testing
1. `node tests.js` and `node tests_jobs.js` (add `--fusion` with Fusion open): every check must pass.
2. `node make.js sheet samples/protractor`, open `samples/protractor/sheet.html`: move `r`, change `T`, switch Codes / Millimeters / Both. The drawing follows; `T` stays when `r` moves; the copy box lists the changes.
3. Do the same with scissors. Bunny Hook must say "Waiting for 6 sizes".
4. With Fusion open and the bridge running: `node make3d.js samples/protractor --trial --discard` must end with 3D MATCHES THE 2D. It opens and closes its own document only.
5. For a new real part: compare at least one size that was not given to Claude with calipers.
