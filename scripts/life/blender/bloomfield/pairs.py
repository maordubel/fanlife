"""python3 pairs.py <renders> <photographs> <out>: each photograph beside the model from the same camera (Pillow)."""
import sys, pathlib
from PIL import Image
r, p, o = map(pathlib.Path, sys.argv[1:4]); o.mkdir(parents=True, exist_ok=True)
for k, f in (('east', 'bloomfield-before-reno-1.webp'), ('south', 'bloomfield-before-reno-2.webp')):
    if not (r / f'model-from-{k}.png').exists(): continue
    a, b = Image.open(p / f).convert('RGB'), Image.open(r / f'model-from-{k}.png').convert('RGB'); s = Image.new('RGB', (a.width * 2 + 8, a.height), 'white'); s.paste(a, (0, 0)); s.paste(b.resize(a.size), (a.width + 8, 0)); s.save(o / f'pair-{k}.jpg', quality=88)
