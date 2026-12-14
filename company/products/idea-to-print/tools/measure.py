"""Find edges in a picture so sizes are measured, not judged by eye.
usage: python3 measure.py picture.png x1 y1 x2 y2
Walks the line from (x1,y1) to (x2,y2) and prints each place the brightness changes sharply, in pixels."""
import sys
import numpy as np
from PIL import Image

def edges(path, x1, y1, x2, y2, half=2):
    im = np.asarray(Image.open(path).convert("L"), float)
    n = int(max(abs(x2 - x1), abs(y2 - y1))) * 4
    t = np.linspace(0, 1, n + 1)
    L = np.hypot(x2 - x1, y2 - y1)
    nx, ny = -(y2 - y1) / L, (x2 - x1) / L
    prof = np.zeros(n + 1)
    for k in range(-half, half + 1):          # average a thin band to beat noise
        X = np.clip(x1 + (x2 - x1) * t + nx * k, 0, im.shape[1] - 1.001)
        Y = np.clip(y1 + (y2 - y1) * t + ny * k, 0, im.shape[0] - 1.001)
        xi, yi = X.astype(int), Y.astype(int); fx, fy = X - xi, Y - yi
        prof += (im[yi, xi] * (1 - fx) * (1 - fy) + im[yi, xi + 1] * fx * (1 - fy) + im[yi + 1, xi] * (1 - fx) * fy + im[yi + 1, xi + 1] * fx * fy)
    prof /= 2 * half + 1
    w = 8; g = np.zeros_like(prof); g[w:-w] = prof[2 * w:] - prof[:-2 * w]
    lim = max(12, np.abs(g).max() * 0.35); out = []; i = 0
    while i < len(g):
        if abs(g[i]) > lim:
            j = i
            while j < len(g) and abs(g[j]) > lim and np.sign(g[j]) == np.sign(g[i]): j += 1
            seg = np.abs(g[i:j]); c = (np.arange(i, j) * seg).sum() / seg.sum() / n
            out.append((x1 + (x2 - x1) * c, y1 + (y2 - y1) * c, "darker" if g[i] < 0 else "lighter")); i = j
        else: i += 1
    return out

if __name__ == "__main__":
    if len(sys.argv) != 6: sys.exit(__doc__)
    a = list(map(float, sys.argv[2:6])); prev = None
    for x, y, k in edges(sys.argv[1], *a):
        print(f"({x:.1f}, {y:.1f})  gets {k}" + (f"   {np.hypot(x-prev[0], y-prev[1]):.1f} px from the one before" if prev else "")); prev = (x, y)
