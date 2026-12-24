"""LIFE · the way to the light, from what walk.py rendered to what the game downloads: public/life/walk/<era>-<p|l>.webp and the
club's mask beside it. It prints where the four floodlights stand in each picture (lib/life/hood/walk.ts WALK_LIGHTS), so the
page lights them one by one as the street loads. The bloom of the lamps is laid here, over everything, as an eye sees it.
  python -> pack.py <folder walk.py wrote>, from the root of the repository
"""
import json, os, sys
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], 'public/life/walk'
os.makedirs(OUT, exist_ok=True); lights = {}
for era in ('child', 'grown', 'father'):
    for sh in ('p', 'l'):
        f = os.path.join(SRC, f'walk-{era}-{sh}.png')
        if not os.path.exists(f): continue
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255; h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; T = json.load(open(os.path.join(SRC, f'towers-{era}-{sh}.json')))
        for (x, y, k) in T:
            d = np.hypot(xx - x * w, yy - y * h) / (h * k * 15); g = np.exp(-d * 2.6) * .62 + np.exp(-(d * 5.5) ** 2) * .5
            ray = np.exp(-np.abs(yy - y * h) / (h * .0035)) * np.exp(-np.abs(xx - x * w) / (h * k * 9)) * .3
            a = 1 - (1 - a) * (1 - np.clip((g + ray)[..., None] * np.array([.86, .93, 1.]), 0, .97))
        rnd = np.random.default_rng(7).normal(0, .012, (h, w, 1)); im = Image.fromarray((np.clip(a + rnd, 0, 1) * 255).astype(np.uint8)); im.save(f'{OUT}/{era}-{sh}.webp', quality=74, method=6)
        m = Image.open(os.path.join(SRC, f'club-{era}-{sh}.png')).convert('L'); m = m.resize((m.width // 2, m.height // 2), Image.LANCZOS); c = Image.new('RGBA', m.size, (255, 255, 255, 0)); c.putalpha(m); c.save(f'{OUT}/{era}-{sh}-club.webp', quality=50, method=6, alpha_quality=70)
        lights[f'{era}-{sh}'] = [[round(x * 100, 1), round(y * 100, 1)] for x, y, _ in T]
        print(era, sh, im.size, os.path.getsize(f'{OUT}/{era}-{sh}.webp') // 1024, 'KB', os.path.getsize(f'{OUT}/{era}-{sh}-club.webp') // 1024, 'KB')
print(json.dumps(lights))
