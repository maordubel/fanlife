"""
LIFE · the city kit's pictures for the game, in two sizes: a phone's and a desk's.   python3 pack.py <atlases> <tiles> <kit> <public dir>
A trim's paint mask rides in its colour's alpha (1 - paint / 2, so no browser ever has a transparent pixel to throw away).
"""
import sys, os, shutil
import numpy as np
from PIL import Image
AT, TI, KIT, OUT = sys.argv[1:5]; os.makedirs(OUT, exist_ok=True)
rd = lambda d, n, m='RGB': Image.open(f'{d}/{n}.png').convert(m)
def save(im, name, size, q, **k):
    # band by band: a picture with alpha would lose the colour behind its clear pixels, and leaves would wear a dark rim
    if im.width != size: im = Image.merge(im.mode, [b.resize((size, size), Image.LANCZOS) for b in im.split()])
    im.save(f'{OUT}/{name}.webp', quality=q, method=6, **k); print(f'{name}.webp', size, round(os.path.getsize(f'{OUT}/{name}.webp') / 1024), 'KB')
trim = rd(AT, 'trim-col'); paint = np.asarray(rd(AT, 'trim-paint').convert('L')); trim.putalpha(Image.fromarray((255 - paint.astype(np.float32) / 2).round().astype(np.uint8)))
for tier, tile, atlas in (('m', 1024, 1536), ('d', 2048, 2048)):
    for n in ('wall-a', 'wall-b', 'pave', 'road'): save(rd(TI, n + '-col'), f'{n}-col-{tier}', tile, 80); save(rd(TI, n + '-nr'), f'{n}-nr-{tier}', tile, 80)
    save(trim, f'trim-col-{tier}', atlas, 84, alpha_quality=90); save(rd(AT, 'trim-nr'), f'trim-nr-{tier}', atlas, 82)
    save(rd(AT, 'leaf-col', 'RGBA'), f'leaf-col-{tier}', 1024 if tier == 'm' else 2048, 82, exact=True, alpha_quality=90); save(rd(AT, 'leaf-nr'), f'leaf-nr-{tier}', 1024, 78)
save(rd(KIT, 'kit-ao').convert('L').convert('RGB'), 'kit-ao', 512, 88); save(rd(KIT, 'far-col'), 'far-col', 1024, 84); save(rd(KIT, 'far-mask'), 'far-mask', 1024, 88)
for f in ('kit.glb', 'kit.json'): shutil.copy(f'{KIT}/{f}', OUT)
print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if '-d.' not in f) // 1024, 'KB on a phone')
