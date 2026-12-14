# Promise Lab (local only)

Say what you need -> exact promises -> shape built from bricks -> model measured -> drawing -> print -> real print measured.
Runs on this Mac only: `./start.sh`, then open http://localhost:8770. Not part of the website.

- `bricks.py`  bricks (plate, spacer, trash can, box, printer test strip, fit test); sizes that follow (`derived`),
  fits with worst-case and statistical stack-up (`fits`), test pieces, OpenSCAD text (`scad`), and `measure()`, which reads only the mesh.
- `drawing.py` engineering drawing (SVG); returns the promise codes on it so "fully defined" is checked.
- `server.py`  AI step (Gemini on Vertex; it may only copy sizes the person said: every quote is checked against their text,
  screw names map to ISO clearance holes), build, resize test at 50% and 150%, printer learning (`printer.json`), real-print judging.
- `designs/<id>/` design.json, print STL, test piece STL, .scad, drawing .svg. Not committed.

Rules: fixed promises never scale; nothing is guessed (unknown sizes are asked); a print passes only when every promised size is measured within its allowance.
