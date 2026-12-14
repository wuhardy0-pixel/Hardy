# Unicorn + violin lid (5050 lunch box by Luke)

Made 2026-10-25 through the Fusion 360 MCP bridge. The base lid is the
downloaded `obj_20_5050 top.obj.stl` (188 x 224 x 18 mm), NOT Barbara's own
hinged-box cap, so it does not go through Make_Lunchbox_Lid.command.

## What is in this folder

- `preview.png` — the picture as it will print (look at this first).
- `Lid_Body.stl` — the lid with a 1.2 mm pocket carved into the OUTSIDE face.
  Print it in the customer's lid color.
- `Inlay_White.stl`, `Inlay_Black.stl`, `Inlay_Purple.stl`, `Inlay_Blue.stl`,
  `Inlay_Orange.stl` — the picture pieces, one file per filament color. They
  sit flush in the pocket.
- `Unicorn_Violin_Lid.f3d` — the Fusion design (sketch "Unicorn violin art",
  one extrude per color, "Pocket for inlays" cut) in case you want to edit it.

## Printing

1. In Bambu Studio / Orca, import ALL six STL files together and answer
   **Yes** to "load as a single object with multiple parts".
2. Assign a filament to each part: lid color for Lid_Body, then White, Black,
   Purple, Blue, Orange for the inlays.
3. The picture is on the flat outside of the lid. Print with that face DOWN
   on the plate (the lid's rim and hinge knuckles point up). The picture is
   then in the first 1.2 mm and comes out smooth from the build plate.
4. No supports needed for the plate. The hinge knuckles are as in the
   original model.

## Notes

- Picture area is 200 x 150 mm, centered on the lid, with the top of the
  picture toward the hinge side so it reads upright when the box is opened.
- Five inlay colors plus the lid color = six filaments. Mapping used:
  pink hair -> Purple, lavender/pale blue hair -> Blue, horn/violin -> Orange,
  face -> White, outlines/notes/staff -> Black. Re-run with Red for the pink
  if a six-color picture is OK.
- If the lid is printed in White the unicorn's face only shows by its black
  outline, which still reads fine.
