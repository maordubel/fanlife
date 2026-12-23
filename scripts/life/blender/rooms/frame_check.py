"""LIFE · rooms: the game frames of a baked set are not near black (frames run 51072705378 drew both sets black).

  python3 scripts/life/blender/rooms/frame_check.py <frames folder> [name prefix ...]

Reads each PNG whose name starts with a prefix (default: shop- and home-), measures the mean luminance of the frame's
middle two-thirds (where the room is, away from the HUD) and the share of its pixels that are near black (a baked
part drawn black: lost UVs, an empty atlas, a metal with no world), prints both, and exits 1 if the mean is below 0.14 or above 0.68
more than 1% of the pixels are near black, or more than 20% are burnt white (the bake lit twice, run 51080113938).
"""
import sys
from pathlib import Path

from PIL import Image, ImageStat

DIR = Path(sys.argv[1])
PRE = tuple(sys.argv[2:]) or ('shop-', 'home-')
LOW, HIGH = 0.14, 0.68  # HIGH: washed out (every interior frame of run 51080113938 read 0.71 to 0.80)
bad = []
for p in sorted(DIR.glob('*.png')):
    if not p.name.startswith(PRE):
        continue
    im = Image.open(p).convert('L')
    w, h = im.size
    mid = im.crop((w // 6, h // 6, w - w // 6, h - h // 6))
    mean = ImageStat.Stat(mid).mean[0] / 255
    hist = mid.histogram()
    black, burnt = sum(hist[:14]) / max(1, sum(hist)), sum(hist[246:]) / max(1, sum(hist))
    print(f'{p.name}: mean {mean:.3f}, near black {black:.1%}, burnt {burnt:.1%}')
    if mean < LOW or mean > HIGH or black > 0.01 or burnt > 0.2:
        bad.append(p.name)
if bad:
    print('failed:', ', '.join(bad))
    sys.exit(1)
