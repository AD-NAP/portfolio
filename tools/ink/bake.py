# Bakes the paintings printed inside VISION and RESULTS: the colour filters the desktop once ran live as SVG filters,
# applied once here (light and dark). Run from the repo root: py tools/ink/bake.py tools/ink public/img
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
def grey(p): return np.clip(p[..., 0] * .2126 + p[..., 1] * .7152 + p[..., 2] * .0722, 0, 1)  # feColorMatrix saturate 0 / grayscale(1)
def table(c, vals): return np.interp(c, np.linspace(0, 1, len(vals)), vals)
def lin(c, s, i): return np.clip(c * s + i, 0, 1)
def save(rgb, name): Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{out}/{name}.webp", quality=86, method=6)
eye = np.asarray(Image.open(f"{src}/eye.webp").convert("RGB")) / 255
zeus = np.asarray(Image.open(f"{src}/zeus.webp").convert("RGB")) / 255
g = grey(eye)  # light: grayscale(1) contrast(1.45) brightness(.95)
c = np.clip((np.clip((g - .5) * 1.45 + .5, 0, 1)) * .95, 0, 1); save(np.dstack([c] * 3), "eye-ink")
c = lin(g, 1.7, -.3)  # dark: liftInk
save(np.dstack([table(c, [.25, .55, .97]), table(c, [.26, .54, .95]), table(c, [.3, .53, .91])]), "eye-ink-dark")
g = grey(zeus)  # light: redInk
save(np.dstack([table(g, [.063, .28, .85, 1, .97]), table(g, [.075, .08, .2, .3, .94]), table(g, [.11, .1, .15, .2, .9])]), "zeus-ink")
c = lin(g, 1.9, -.45)  # dark: redInkDark
save(np.dstack([table(c, [.3, .8, 1, 1, .95]), table(c, [.05, .12, .23, .55, .92]), table(c, [.05, .09, .16, .47, .88])]), "zeus-ink-dark")
