"""Make a safe working copy of a picture: upright, at most 1600 px, with location and camera details removed.
usage: python3 prep_picture.py original.(jpg|png|webp|heic) designs/<name>/picture.jpg"""
import subprocess, sys, tempfile, os
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = 80_000_000

def prep(src, dst):
    with tempfile.TemporaryDirectory() as tmp:
        if src.lower().endswith((".heic", ".heif")):      # iPhone format: convert with the Mac's own tool
            t = os.path.join(tmp, "a.jpg"); subprocess.run(["/usr/bin/sips", "-s", "format", "jpeg", src, "--out", t], check=True, capture_output=True); src = t
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        im.thumbnail((1600, 1600), Image.LANCZOS)
        clean = Image.new("RGB", im.size); clean.paste(im)  # a fresh image carries no metadata
        clean.save(dst, quality=88); print(f"{dst}  {im.size[0]} x {im.size[1]} px, details removed")

if __name__ == "__main__":
    if len(sys.argv) != 3: sys.exit(__doc__)
    prep(sys.argv[1], sys.argv[2])
