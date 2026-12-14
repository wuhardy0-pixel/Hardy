# Sophia's unicorn + violin lid — FINAL (5050 lunch box by Luke)

Made 2026-10-25 through the Fusion 360 MCP bridge, reworked 2026-10-27.
The picture is INLAID: a 1.2 mm pocket is cut into the flat outside of the
lid and the coloured pieces sit flush in it, so the lid top stays flat.

2026-10-27 changes:
- Redrawn on a 0.2 mm grid with smoothed edges, so outlines are clean curves
  instead of stair-steps. Thinnest lines are 1.0–1.2 mm so they print.
- The name "Sophia" is one solid piece with no outline.
- The picture is turned so it reads upright when the box is CARRIED by its
  handle (handle/latch edge on top, hinge at the bottom).

## Colours — four in total, WHITE lid (chosen 2026-10-27)
| File | What | Colour |
|---|---|---|
| `Lid_Body.stl` | the lid with the pocket; the unicorn's face is lid white | White |
| `Relief_Purple.stl` | unicorn hair and the name "Sophia" | Purple |
| `Relief_Orange.stl` | horn, star, violin, bow | Orange |
| `Relief_Black.stl` | outlines, eye, music staff and notes, fingerboard | Black |
`Relief_All.stl` holds every picture piece in one file for a one-colour print.

## Printing (picture face on the plate)
All STLs are saved already turned the right way: the picture face sits flat
on the plate (z = 0), the rim and hinge point up, centred on the plate.
1. Import `Lid_Body.stl` and the three colour files (Purple, Orange, Black;
   not Relief_All) together and answer **Yes** to "load as a single object
   with multiple parts". Do not rotate it.
2. Assign White, Purple, Orange, Black.
3. Supports: **On build plate only** (tree supports are best). Only the
   hinge knuckles along one edge need a little support underneath; the big
   flat lid, the picture and the 45-degree rim edge print without any.
4. The picture is the first 1.2 mm, so it comes out smooth and flat from the
   plate. Use a smooth plate if you have one, and a slow first layer.

## Pictures
- `render_as_carried.png` — the lid as Sophia sees it carrying the box, in
  the final colours (look at this first).
- `render_closeup_unicorn.png`, `render_merged_angle.png`.
- `Sophia_Unicorn_Violin_final.f3d` — the Fusion design.
