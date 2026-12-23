"""LIFE · fetch Poly Haven CC0 assets by id (the technique of kevinbadi/blender-skills `polyhaven-texture-apply` and
`polyhaven-studio-setup`, approved by the owner on 22.12.2026): ask api.polyhaven.com/files/<id> for the file list, take
the 1k JPGs of a texture (diffuse, OpenGL normal, roughness) or the 1k HDR of an HDRI.

  python3 scripts/life/blender/rooms/fetch_polyhaven.py <out dir> <id> [<id> ...]
"""
import json
import sys
import urllib.request
from pathlib import Path

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
UA = {'User-Agent': 'life-rooms-kit'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


for aid in sys.argv[2:]:
    files = json.loads(get(f'https://api.polyhaven.com/files/{aid}'))
    urls = [files['hdri']['1k']['hdr']['url']] if 'hdri' in files else [files[k]['1k']['jpg']['url'] for k in ('Diffuse', 'nor_gl', 'Rough')]
    for u in urls:
        (out / u.rsplit('/', 1)[1]).write_bytes(get(u))
        print('got', u)
