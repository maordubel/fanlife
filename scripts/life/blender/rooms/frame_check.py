"""LIFE · rooms: the game frames of a baked set are not near black (frames run 51072705378 drew both sets black).

  python3 scripts/life/blender/rooms/frame_check.py <frames folder> [name prefix ...]

Reads each PNG whose name starts with a prefix (default: shop- and home-), measures the mean luminance of the frame's
middle two-thirds (where the room is, away from the HUD), prints it, and exits 1 if any is below 0.14 (0..1).
"""
import sys
from pathlib import Path

from PIL import Image, ImageStat

DIR = Path(sys.argv[1])
PRE = tuple(sys.argv[2:]) or ('shop-', 'home-')
LOW = 0.14
bad = []
for p in sorted(DIR.glob('*.png')):
    if not p.name.startswith(PRE):
        continue
    im = Image.open(p).convert('L')
    w, h = im.size
    mean = ImageStat.Stat(im.crop((w // 6, h // 6, w - w // 6, h - h // 6))).mean[0] / 255
    print(f'{p.name}: {mean:.3f}')
    if mean < LOW:
        bad.append(p.name)
if bad:
    print('near black:', ', '.join(bad))
    sys.exit(1)
