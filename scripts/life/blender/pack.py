"""LIFE · the grounds' Blender kit, packed for the phone: the baked PNGs of ground_kit.py into WebP (1024 px for the desk,
512 px for the phone), the floodlight GLBs copied, and public/life/blender/manifest.json written with every file's size
and every CC0 source's page and licence (tests/life-blender-kit.test.ts reads it).

The albedo has the baked occlusion multiplied in, and is brought to a neutral light grey of a set brightness, because the
game tints each wall with its own colour (the ground's era and the club's rules choose that colour, not the texture).

Run: python3 scripts/life/blender/pack.py <bake folder> [<bake folder> ...]   (a later folder wins for a tile in both)
"""
import hashlib
import json
import shutil
import struct
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageStat

SRCS = [Path(a) for a in sys.argv[1:]]


def src_of(name):
    """the newest bake of a file: the last folder on the command line that has it"""
    for d in reversed(SRCS):
        if (d / name).exists():
            return d / name
    return SRCS[-1] / name

root = Path(__file__).resolve().parents[3]
out = root / 'public/life/blender/ground'
out.mkdir(parents=True, exist_ok=True)

CC0 = {'licence': 'CC0 1.0', 'licenceUrl': 'https://creativecommons.org/publicdomain/zero/1.0/'}
SOURCES = {aid: {'id': aid, 'site': 'ambientCG', 'url': f'https://ambientcg.com/view?id={aid}',
                 'download': f'https://ambientcg.com/get?file={aid}_1K-JPG.zip', **CC0}
           for aid in ('Metal049A', 'Concrete034', 'Concrete044B', 'Plaster003', 'PaintedPlaster017')}

# tile: (period in metres, brightness of the albedo's mean, saturation kept, CC0 sets, what it is)
TILES = {  # tile: (period in metres, albedo mean, saturation kept, CC0 sets, what it is, px desk/lite, the phone's own bake)
    'bloom-skin': (6, 238, 0.5, ['Metal049A', 'Concrete034'], "Bloomfield from 2020: the punched light cladding on its rails, round holes on a staggered grid graded by size from the foot of each panel to its top, the stand in shade behind; the phone gets a wider pitch (less shimmer at a distance)", (1024, 512), 'bloom-skin-coarse'),
    'bloom-frame': (6, 200, 0.5, ['Concrete034'], 'Bloomfield 2019: the rebuilt frame in bare formed concrete, panel joints and tie holes', (1024, 512), None),
    'terrace-soffit': (6, 196, 0.35, ['Concrete044B'], "a concrete terrace's underside from the pavement: the steps, the raker, the drip grooves", (1024, 512), None),
    'tlv-wall': ([16, 6.2], 214, 0.3, ['PaintedPlaster017', 'Plaster003'], "Tel Aviv's International Style block: lime plaster, the slab band and sill course of every storey; four different 4 m bays (pipes, a patch where a unit hung, a repaired plinth, a vent), the rain's streaks", (1024, 512), None),
    'tlv-wall-old': ([16, 6.2], 204, 0.3, ['PaintedPlaster017', 'Plaster003'], 'the same block before 2000, the plaster further gone', (1024, 512), None),
    'ath-wall': ([16, 6.2], 206, 0.3, ['Plaster003', 'Concrete034'], 'the Athens polykatoikia: the slab edges and columns of its concrete frame, the render between; four different bays (soil and gas pipes, an electricity box, a conduit), drips under each slab', (1024, 512), None),
    'ath-wall-old': ([16, 6.2], 196, 0.3, ['Plaster003', 'Concrete034'], 'the same block before 2000, more stained', (1024, 512), None),
    'leoforos-wall': (12, 214, 0.35, ['Concrete044B'], "Leoforos Alexandras: the 1960s stand's back on the avenue, board-marked concrete, pilasters every 4 m, a band course, rain stains; the spalls repeat every 12 m", (1024, 512), None),
    'ac-unit': ([0.8, 0.55], 200, 0.15, ['PaintedPlaster017'], "a split unit's outdoor box, the front of the box the game hangs beside some of its windows (look/groundKit.ts facadeUnits)", (256, 128), None),
}


def webp(im, path, q):
    im.save(path, 'WEBP', quality=q, method=6)
    return path.stat().st_size


def albedo(tile, mean, sat):
    a = Image.open(src_of(f'{tile}-albedo.png')).convert('RGB')
    ao = Image.open(src_of(f'{tile}-ao.png')).convert('L')
    # the occlusion lifted off black (a hole is dark, never a void), then multiplied in
    ao = ao.point(lambda v: int(70 + v * (255 - 70) / 255))
    a = ImageChops.multiply(a, Image.merge('RGB', [ao] * 3))
    a = ImageEnhance.Color(a).enhance(sat)
    m = sum(ImageStat.Stat(a).mean) / 3
    return a.point(lambda v: min(255, int(v * mean / max(1, m))))


def glb_triangles(path):
    """triangles in a GLB, read from its own JSON chunk (indices accessor counts / 3)"""
    b = path.read_bytes()
    n = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + n])
    return sum(j['accessors'][p['indices']]['count'] // 3 for m in j['meshes'] for p in m['primitives'])


assets = []
SEEN = {}  # sha-256 of a written file -> its path: a byte-identical file (an -old tile's normal map) is kept once


def write_once(im, path, q):
    webp(im, path, q)
    h = hashlib.sha256(path.read_bytes()).hexdigest()
    if h in SEEN and SEEN[h] != path:
        path.unlink()
        return SEEN[h]
    SEEN[h] = path
    return path


for old in out.glob('*.webp'):
    old.unlink()
for tile, (metres, mean, sat, sets, what, (pd, pl), phone) in TILES.items():
    if not src_of(f'{tile}-albedo.png').exists():
        continue
    files = {}
    for tier, px in (('desk', pd), ('lite', pl)):
        t = phone if tier == 'lite' and phone else tile
        a = albedo(t, mean, sat)
        n = Image.open(src_of(f'{t}-normal.png')).convert('RGB')
        fm = write_once(a.resize((px, px), Image.LANCZOS), out / f'{tile}-{px}.webp', 82)
        fn = write_once(n.resize((px, px), Image.LANCZOS), out / f'{tile}-normal-{px}.webp', 90)
        files[tier] = {'map': f'/life/blender/ground/{fm.name}', 'normal': f'/life/blender/ground/{fn.name}', 'px': px}
    assets.append({'id': tile, 'kind': 'surface', 'metres': metres, 'what': what, 'sources': sets, 'files': files})

for lod, tier in ((0, 'desk'), (1, 'lite')):
    f = src_of(f'floodlight-head-lod{lod}.glb')
    if f.exists():
        shutil.copy(f, out / f.name)
head = {'id': 'floodlight-head', 'kind': 'model', 'what': 'a floodlight head: a bank of lamps in its frame, lamps on +z, a unit box', 'sources': [], 'files': {}}
for lod, tier in ((0, 'desk'), (1, 'lite')):
    f = out / f'floodlight-head-lod{lod}.glb'
    if f.exists():
        head['files'][tier] = {'model': f'/life/blender/ground/{f.name}', 'triangles': glb_triangles(f)}
if head['files']:
    assets.append(head)

for a in assets:
    for tier in a['files'].values():
        tier['bytes'] = sum((root / 'public' / v.lstrip('/')).stat().st_size for k, v in tier.items() if k in ('map', 'normal', 'model'))

manifest = {
    'note': 'LIFE · the grounds, built and baked in Blender 4.2 (scripts/life/blender/ground_kit.py, pack.py). CC0 sources only; '
            'the baked albedo carries ambient occlusion (sky occlusion, no sun), the normal map is tangent space, OpenGL.',
    'tool': 'Blender 4.2.9 LTS, Cycles CPU bake',
    'sources': [SOURCES[k] for k in sorted({s for a in assets for s in a['sources']})],
    'assets': assets,
}
(root / 'public/life/blender/manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')
total = sum(t['bytes'] for a in assets for t in a['files'].values())
print(f'{len(assets)} assets, {total // 1024} KB in all')
