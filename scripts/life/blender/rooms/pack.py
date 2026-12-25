"""LIFE · the rooms' kit, packed for the game: public/life/blender/rooms/ and its manifest.json.

  python3 scripts/life/blender/rooms/pack.py <bake folder> <ambientCG folder> <Poly Haven folder>
  python3 scripts/life/blender/rooms/pack.py - <ambientCG folder> <Poly Haven folder> <set> [<set>...]   only these sets, added to what is there

- the GLBs from shop.py, flat.py and tunnel.py, as they are (a few hundred KB, no texture inside);
- each bake as a grey WebP (`<asset>-light.webp`: 1024 for LOD0, 512 for LOD1);
- the CC0 sets the game lays by surface name, WebP at 1024 (desk: colour, normal, roughness) and 512 (phone: colour and
  roughness). The colour maps are brought to a set mean brightness and their saturation held down, because the game
  tints each surface with the decade's or the club's colour; a set whose hue sits in the yellow band is refused (rule 8).
- manifest.json: every source's page, download and licence, every file's size and hash, every asset's triangles and draws.
"""
import colorsys
import hashlib
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageStat

sys.path.insert(0, str(Path(__file__).resolve().parent))
from denoise import den  # noqa: E402

BAKE, ACG, PH = (Path(a) for a in sys.argv[1:4])
root = Path(__file__).resolve().parents[4]
out = root / 'public/life/blender/rooms'
out.mkdir(parents=True, exist_ok=True)

GLTFPACK = os.environ.get('GLTFPACK', '/home/user/tools/gltf/node_modules/.bin/gltfpack')
CC0 = {'licence': 'CC0 1.0', 'licenceUrl': 'https://creativecommons.org/publicdomain/zero/1.0/'}
SETS = {
    # name: (site, id, maps {kind: file}, metres per tile, target mean, saturation)
    'terrazzo-il': ('ambientCG', 'Tiles040', {'color': 'Tiles040_1K-JPG_Color.jpg', 'normal': 'Tiles040_1K-JPG_NormalGL.jpg', 'rough': 'Tiles040_1K-JPG_Roughness.jpg'}, 1.6, 0.6, 0.5),
    'terrazzo-gr': ('ambientCG', 'Terrazzo005', {'color': 'Terrazzo005_1K-JPG_Color.jpg', 'normal': 'Terrazzo005_1K-JPG_NormalGL.jpg', 'rough': 'Terrazzo005_1K-JPG_Roughness.jpg'}, 0.8, 0.6, 0.6),
    'tile': ('ambientCG', 'Tiles107', {'color': 'Tiles107_1K-JPG_Color.jpg', 'normal': 'Tiles107_1K-JPG_NormalGL.jpg', 'rough': 'Tiles107_1K-JPG_Roughness.jpg'}, 1.05, 0.85, 0.2),
    'concrete': ('ambientCG', 'Concrete031', {'color': 'Concrete031_1K-JPG_Color.jpg', 'normal': 'Concrete031_1K-JPG_NormalGL.jpg', 'rough': 'Concrete031_1K-JPG_Roughness.jpg'}, 2.0, 0.42, 0.3),
    'paint': ('ambientCG', 'Concrete034', {'color': 'Concrete034_1K-JPG_Color.jpg', 'normal': 'Concrete034_1K-JPG_NormalGL.jpg', 'rough': 'Concrete034_1K-JPG_Roughness.jpg'}, 2.0, 0.8, 0.1),
    'brick': ('ambientCG', 'Bricks059', {'color': 'Bricks059_1K-JPG_Color.jpg', 'normal': 'Bricks059_1K-JPG_NormalGL.jpg', 'rough': 'Bricks059_1K-JPG_Roughness.jpg'}, 1.3, 0.4, 0.8),
    'wood': ('Poly Haven', 'wood_cabinet_worn_long', {'color': 'wood_cabinet_worn_long_diff_1k.jpg', 'normal': 'wood_cabinet_worn_long_nor_gl_1k.jpg', 'rough': 'wood_cabinet_worn_long_rough_1k.jpg'}, 1.0, 0.42, 0.9),
    'parquet': ('Poly Haven', 'herringbone_parquet', {'color': 'herringbone_parquet_diff_1k.jpg', 'normal': 'herringbone_parquet_nor_gl_1k.jpg', 'rough': 'herringbone_parquet_rough_1k.jpg'}, 2.4, 0.42, 0.75),
    'oak': ('Poly Haven', 'wood_floor', {'color': 'wood_floor_diff_1k.jpg', 'normal': 'wood_floor_nor_gl_1k.jpg', 'rough': 'wood_floor_rough_1k.jpg'}, 1.7, 0.52, 0.7),
}


def src(site, aid):
    if site == 'ambientCG':
        return {'id': aid, 'site': site, 'url': f'https://ambientcg.com/view?id={aid}', 'download': f'https://ambientcg.com/get?file={aid}_1K-JPG.zip', **CC0}
    return {'id': aid, 'site': site, 'url': f'https://polyhaven.com/a/{aid}', 'download': f'https://api.polyhaven.com/files/{aid}', **CC0}


def save(im, name, q=82, lossless=False):
    p = out / name
    im.save(p, 'WEBP', quality=q, method=6, lossless=lossless)
    return {'file': name, 'bytes': p.stat().st_size, 'px': im.size[0], 'sha1': hashlib.sha1(p.read_bytes()).hexdigest()[:16]}


def clean(im):
    """the path tracer's grain out of a light map (denoise.py)"""
    return Image.fromarray(den(np.asarray(im))[0])


def yellowish(im):
    """the share of pixels in the yellow band (hue 45-65 deg, saturated, light): rule 8's question"""
    small = im.convert('RGB').resize((64, 64))
    n = 0
    for r, g, b in small.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if 45 / 360 <= h <= 65 / 360 and s > 0.35 and v > 0.45:
            n += 1
    return n / (64 * 64)


# `--assets`: the models in BAKE alone go in beside what is there (the ways in to the stand); the CC0 sets are not touched
NOTE = ('LIFE rooms kit: the two shops, the flat (Tel Aviv / Athens) and the three ways in to a stand, modelled and baked in Blender by '
        'scripts/life/blender/rooms/ (shop.py, flat.py, wayin.py, kit.py), packed by pack.py. Bakes are light only, grey.')
ADD = '--assets' in sys.argv
ONLY = [x for x in sys.argv[4:] if x != '--assets']
files, sources, sets = [], {}, {}
for name, (site, aid, maps, metres, mean, sat) in SETS.items():
    if ADD or (ONLY and name not in ONLY):
        continue
    base = ACG / aid if site == 'ambientCG' else PH
    sources[aid] = src(site, aid)
    entry = {'source': aid, 'metres': metres, 'maps': {}}
    for kind, fn in maps.items():
        im = Image.open(base / fn)
        if kind == 'color':
            im = ImageEnhance.Color(im.convert('RGB')).enhance(sat)
            m = sum(ImageStat.Stat(im.convert('L')).mean) / 255
            im = ImageEnhance.Brightness(im).enhance(mean / max(m, 1e-3))
            y = yellowish(im)
            assert y < 0.02, f'{name}: {y:.1%} of it is yellow'
            entry['yellow'] = round(y, 4)
        else:
            im = im.convert('RGB') if kind == 'normal' else im.convert('L')
        for px in (1024, 512):
            if px == 512 and kind == 'normal':
                continue
            f = save(im.resize((px, px), Image.LANCZOS), f'{name}-{kind}-{px}.webp', 80 if kind == 'color' else 85)
            entry['maps'].setdefault(kind, {})[px] = f['file']
            files.append(f)
    sets[name] = entry

if ONLY and not ADD:
    m = json.loads((out / 'manifest.json').read_text())
    new = {f['file'] for f in files}
    m['sources'].update(sources), m['sets'].update(sets)
    m['files'] = [f for f in m['files'] if f['file'] not in new] + files
    (out / 'manifest.json').write_text(json.dumps(m, indent=1) + '\n')
    print('packed', len(files), 'files', sum(f['bytes'] for f in files) // 1024, 'KB')
    sys.exit()

assets = {}
for meta in sorted(BAKE.glob('*.json')):
    a = json.loads(meta.read_text())
    tag = a['asset']
    # meshopt by gltfpack (MIT, a build tool only; the game decodes with the MeshoptDecoder it already ships), names,
    # materials and the vertex colours kept
    subprocess.run([GLTFPACK, '-i', str(BAKE / f'{tag}.glb'), '-o', str(out / f'{tag}.glb'), '-cc', '-kn', '-km', '-kv', '-vtf'], check=True,
                   stdout=subprocess.DEVNULL)
    p = out / f'{tag}.glb'
    files.append({'file': p.name, 'bytes': p.stat().st_size, 'sha1': hashlib.sha1(p.read_bytes()).hexdigest()[:16]})
    light = clean(Image.open(BAKE / f'{tag}-light.png').convert('L'))
    files.append(save(light, f'{tag}-light.webp', 88))
    assets[tag] = {'glb': f'{tag}.glb', 'light': f'{tag}-light.webp', 'lightPx': light.size[0], 'triangles': a['triangles'],
                   'parts': a['parts'], 'samples': a['samples']}
    for g in a.get('extraLights', []):  # a group baked on a map of its own (the shop's shell)
        files.append(save(clean(Image.open(BAKE / f'{tag}-{g}-light.png').convert('L')), f'{tag}-{g}-light.webp', 88))
        assets[tag].setdefault('groupLights', {})[g] = f'{tag}-{g}-light.webp'

if ADD:
    m = json.loads((out / 'manifest.json').read_text())
    m['assets'].update(assets)
    new = {f['file'] for f in files}
    m['files'] = [f for f in m['files'] if f['file'] not in new] + files
    m['files'] = [f for f in m['files'] if (out / f['file']).exists()]
    m['assets'] = {k: v for k, v in m['assets'].items() if (out / v['glb']).exists()}
    m['note'] = NOTE
    (out / 'manifest.json').write_text(json.dumps(m, indent=1) + '\n')
    print('packed', len(files), 'files', sum(f['bytes'] for f in files) // 1024, 'KB')
    sys.exit()

manifest = {
    'note': NOTE,
    'hdri': {'id': 'kloofendal_48d_partly_cloudy_puresky', 'site': 'Poly Haven', 'url': 'https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky',
             'use': 'the sky light in the bake only; not shipped', **CC0},
    'sources': sources, 'sets': sets, 'assets': assets, 'files': files,
}
(out / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
print('packed', len(files), 'files', sum(f['bytes'] for f in files) // 1024, 'KB')
