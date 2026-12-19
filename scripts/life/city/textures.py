"""LIFE · the city — the district's photographic surfaces (owner, 17.12.2026: realistic textures, CC0). Poly Haven
textures (CC0, polyhaven.com), cut to 512 px WebP. Walls are made neutral (grey, bright) so each building's own plaster
colour tints them. Input: the 1k diffuse JPGs in a folder; output: public/life/city/tex/*.webp.
Run: python3 scripts/life/city/textures.py <folder>"""
import sys
from pathlib import Path
from urllib.request import urlopen
from io import BytesIO
from PIL import Image, ImageOps, ImageStat
src = sys.argv[1]
SET = {  # out name: (Poly Haven id, mode)
    'asphalt': ('asphalt_04', 'keep'), 'sidewalk-tlv': ('floor_tiles_09', 'keep'), 'sidewalk-ath': ('granite_tile_04', 'keep'),
    'promenade': ('concrete_pavers_02', 'warm'), 'cobble': ('floor_pattern_02', 'keep'), 'plaster-a': ('painted_plaster_wall', 'wall'),
    'plaster-b': ('white_plaster_02', 'wall'), 'concrete': ('concrete_wall_007', 'keep'), 'shutter': ('painted_metal_shutter', 'keep'),
}
# Optional production round. Existing builds still work from their original nine local files.
# python scripts/life/city/textures.py <cache> --extra [--fetch]
if '--extra' in sys.argv:
    SET = {'terrazzo': ('terrazzo_tiles', 'keep'), 'mosaic': ('old_mosaic_floor', 'keep'),
           'weathered': ('plastered_wall', 'wall')}
    Path(src).mkdir(parents=True, exist_ok=True)
    for pid, _ in SET.values():
        dest = Path(src) / (pid + '.jpg')
        if not dest.exists() and '--fetch' in sys.argv:
            url = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{pid}/{pid}_diff_1k.jpg'
            with urlopen(url, timeout=30) as response:
                data = response.read(8_000_001)
            with Image.open(BytesIO(data)) as check:
                if len(data) > 8_000_000 or check.format != 'JPEG' or check.size != (1024, 1024):
                    raise ValueError(url)
                check.verify()
            dest.write_bytes(data)
        if not dest.exists():
            raise FileNotFoundError(f'{dest} required from https://polyhaven.com/a/{pid}')
for out, (pid, mode) in SET.items():
    im = Image.open(f'{src}/{pid}.jpg').convert('RGB').resize((512, 512), Image.LANCZOS)
    if mode == 'wall':
        g = ImageOps.grayscale(im); m = ImageStat.Stat(g).mean[0]; k = 215 / max(1, m)
        im = Image.merge('RGB', [g.point(lambda v: min(255, int(v * k)))] * 3)
    elif mode == 'warm':
        r, g, b = im.split(); m = ImageStat.Stat(im).mean
        im = Image.merge('RGB', [r.point(lambda v: min(255, int(v * 200 / m[0]))), g.point(lambda v: min(255, int(v * 183 / m[1]))), b.point(lambda v: min(255, int(v * 150 / m[2])))])
    im.save(f'public/life/city/tex/{out}.webp', quality=80, method=6)
print('ok')
