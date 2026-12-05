"""Compare two folders of parity shots. Prints the share of pixels that differ noticeably per shot,
and writes a side by side (baseline | new | diff) for any shot over the limit.
py tools/parity/compare.py <baseline dir> <new dir> [limit %]"""
import sys, os
from PIL import Image, ImageChops
base, new = sys.argv[1], sys.argv[2]
limit = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
bad = 0
for f in sorted(os.listdir(base)):
    if not f.endswith(".png"): continue
    a = Image.open(os.path.join(base, f)).convert("RGB")
    try: b = Image.open(os.path.join(new, f)).convert("RGB")
    except FileNotFoundError: print(f"{f}: MISSING"); bad += 1; continue
    if a.size != b.size: print(f"{f}: size {a.size} vs {b.size}"); bad += 1; continue
    d = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 24 else 0)
    pct = 100 * sum(d.histogram()[255:]) / (a.size[0] * a.size[1])
    flag = "" if pct <= limit else "  <-- over"
    print(f"{f}: {pct:.2f}%{flag}")
    if pct > limit:
        bad += 1
        s = Image.new("RGB", (a.size[0] * 3, a.size[1])); s.paste(a, (0, 0)); s.paste(b, (a.size[0], 0)); s.paste(d.convert("RGB"), (a.size[0] * 2, 0))
        s.resize((s.size[0] // 2, s.size[1] // 2)).save(os.path.join(new, "DIFF-" + f))
print(f"{bad} over the limit" if bad else "all within the limit")
