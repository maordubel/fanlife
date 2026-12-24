"""LIFE · pack the FAN LIFE store's baked set (shop_export.py's output, from the studio) for the game.

  python3 scripts/life/blender/rooms/shop_pack.py <folder with shop-fanlife-*.png, *.glb, shop-fanlife.json> [tag]
  (tag home-flat packs the family flat's set, groups shell/furniture/dressing, the same way)

Writes into public/life/blender/rooms/:
  shop-fanlife-lod0.glb, shop-fanlife-lod1.glb     meshopt by gltfpack (float UVs kept), what look/shopSet.ts loads
  shop-fanlife-<group>-<map>-1024.webp / -512.webp  the 2048 bakes downsized (desk / phone)
  shop-fanlife.json                                 triangles per group and level, the files, their sizes
Fails if any colour map leans yellow (rule 8: no yellow on Hapoel's surfaces).
"""
import colorsys
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image
from denoise import den

SRC = Path(sys.argv[1])
root = Path(__file__).resolve().parents[4]
out = root / 'public/life/blender/rooms'
out.mkdir(parents=True, exist_ok=True)
GLTFPACK = os.environ.get('GLTFPACK', '/home/user/tools/gltf/node_modules/.bin/gltfpack')
TAG = sys.argv[2] if len(sys.argv) > 2 else 'shop-fanlife'
GROUPS = {'shop-fanlife': ('shell', 'fixtures', 'goods'), 'home-flat': ('shell', 'furniture', 'dressing')}[TAG]
if (SRC / f'{TAG}-floor-light.png').exists():
    GROUPS = GROUPS + ('floor',)
MAPS = ('albedo', 'light', 'normal', 'rough')
meta = json.loads((SRC / f'{TAG}.json').read_text())
files = []


def rec(p):
    files.append({'file': p.name, 'bytes': p.stat().st_size, 'sha1': hashlib.sha1(p.read_bytes()).hexdigest()[:16]})


def bleed(im, steps=24):
    """grow each island's edge pixels outward over the empty atlas (alpha 0, or pure black when there is no alpha)"""
    import numpy as np
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    full = (al > 0) if (al < 255).any() else (rgb.sum(-1) > 3)
    for _ in range(steps):
        if full.all():
            break
        acc, cnt = np.zeros_like(rgb), np.zeros(full.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            sh = np.roll(np.roll(full, dy, 0), dx, 1)
            acc += np.roll(np.roll(rgb * full[..., None], dy, 0), dx, 1)
            cnt += sh
        grow = (~full) & (cnt > 0)
        rgb[grow] = acc[grow] / cnt[grow][:, None]
        full = full | grow
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB')


def yellow(im):
    small, n = im.convert('RGB').resize((96, 96)), 0
    for r, g, b in small.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        n += 45 / 360 <= h <= 65 / 360 and s > 0.35 and v > 0.45
    return n / (96 * 96)


for lod in (0, 1):
    p = out / f'{TAG}-lod{lod}.glb'
    subprocess.run([GLTFPACK, '-i', str(SRC / p.name), '-o', str(p), '-cc', '-kn', '-km', '-kv', '-vtf'], check=True, stdout=subprocess.DEVNULL)
    rec(p)
for g in GROUPS:
    for m in MAPS:
        src = Image.open(SRC / f'{TAG}-{g}-{m}.png')
        im = bleed(src)
        im = im.convert('L') if m in ('light', 'rough') else im.convert('RGB')
        if m == 'albedo':
            y = yellow(im)
            assert y < 0.002, f'{g} albedo leans yellow: {y:.4f}'
        if m == 'light':  # the path tracer's grain read as dirt on every wall (denoise.py)
            im = im.resize((1024, 1024), Image.LANCZOS)
            fine = g in ('goods', 'fixtures', 'dressing', 'furniture')
            im = Image.fromarray(den(np.asarray(im), R=4 if fine else 6, ss=2.2 if fine else 3.2)[0])
        for px in (1024, 512):
            p = out / f'{TAG}-{g}-{m}-{px}.webp'
            im.resize((px, px), Image.LANCZOS).save(p, 'WEBP', quality=90 if m == 'normal' else 84, method=6)
            rec(p)
WHAT = {'shop-fanlife': 'the FAN LIFE store (shop_set.py', 'home-flat': 'the family flat (home_set.py'}[TAG]
manifest = {'note': f'LIFE · {WHAT}, shop_export.py) as one Blender set, baked '
                    f"at {meta['bake']} px on the studio and packed by shop_pack.py. The light maps are grey (rule 8).",
            'triangles': meta['lods'], 'bake': meta['bake'], 'samples': meta['samples'], 'files': files}
(out / f'{TAG}.json').write_text(json.dumps(manifest, indent=1) + '\n')
print('packed', len(files), 'files', sum(f['bytes'] for f in files) // 1024, 'KB', json.dumps(meta['lods']))
