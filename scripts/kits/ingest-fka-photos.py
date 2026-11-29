#!/usr/bin/env python3 -I
"""Football Kit Archive shirt photographs → public/club-kits/<club>/photos/fka-<id>.webp (29.11.2026).

Input: the zip the owner's Chrome saved from the club's FKA page (fka-photos-<club>.zip: fka-<id>.jpg, the full picture of every
outfield kit the page lists). Each picture is kept as published — no redraw, no crop — resized to a 640 px long edge, WebP q80.
Approved under the owner's standing decision of 8.10.2026 (all kit photos approved). Then `npm run kits:svgs -- --club <club>`
links each picture to its drawing (index `image`), so the archive card shows the real shirt beside our drawing.

  python3 scripts/kits/ingest-fka-photos.py <club> <zip>
"""
import io, os, re, sys, zipfile
from PIL import Image

club, path = sys.argv[1:3]
out = f'public/club-kits/{club}/photos'
os.makedirs(out, exist_ok=True)
n = 0
with zipfile.ZipFile(path) as z:
    for name in z.namelist():
        m = re.fullmatch(r'fka-(\d+)\.jpg', os.path.basename(name))
        if not m:
            continue
        im = Image.open(io.BytesIO(z.read(name))).convert('RGB')
        im.thumbnail((640, 640))
        im.save(f'{out}/fka-{m[1]}.webp', 'WEBP', quality=80, method=6)
        n += 1
print(f'{club}: {n} photos')
