"""
LIFE · a place from a photograph — the kit (docs/life/place-from-photo.md). Run once per place; outputs are committed.

    python3 scripts/life/hybrid/place-kit.py <refs dir> <plate.png from alley-plate.py (cleaned, extended)> <out dir>

From the owner's references it cuts, square-on, the FACADE KIT: bays (one door or window column, one storey, 2.6 m by
3.3 m) at a common scale, ground-floor bays and upper-floor bays, each also mirrored, packed in one atlas (4 x 4 cells of
512 px; the first eight ground, the last eight upper). A bay keeps the photograph's own plaster, shutters, peel and
light. And the FOLIAGE CARDS: the trees and the bougainvillea cut from the photograph by colour (leaf green and bract
magenta against plaster and sky) inside the crown's own region, their top edge feathered where the photo's frame cut
them. Everything de-yellowed (rule yellow-hapoel-only) and written at 2048 (or the cut's size) and at 1024 for phones.

Crops are in each reference's own pixels; the alley's fronts face the lens square-on (115 px to the metre at 9.6 m),
Allenby's ground and first floor face it too (128 px to the metre). Nothing with readable lettering is taken.
"""
import sys, subprocess
from pathlib import Path
import numpy as np, cv2

REFS, PLATE, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]); OUT.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parents[3]
alley = cv2.imread(str(REFS / '3cbf55d1-image.png')); allenby = cv2.imread(str(REFS / '5b1db033-image.png'))
plate = cv2.imread(str(PLATE))
# a house number on Allenby's door is lettering: painted out before anything is cut
allenby = cv2.inpaint(allenby, cv2.rectangle(np.zeros(allenby.shape[:2], np.uint8), (570, 396), (605, 424), 255, -1), 5, cv2.INPAINT_TELEA)                         # the cleaned alley picture with its upper storey (rows offset `ext`)
K = plate.shape[1] / alley.shape[1]; EXT = 560           # alley.ts ALLEY_CAM.ext
def P(x0, y0, x1, y1):   # a crop of the cleaned plate given in the source picture's pixels
    return plate[int((y0 + EXT) * K):int((y1 + EXT) * K), int(x0 * K):int(x1 * K)]

GROUND = [P(140, 195, 440, 575), P(455, 195, 755, 575), P(1480, 200, 1780, 580), P(1700, 200, 2000, 580), allenby[250:678, 560:893]]
UPPER = [P(290, -135, 590, 245), P(450, -135, 750, 245), P(1420, -150, 1720, 230), P(1560, -150, 1860, 230), allenby[0:250, 560:893]]
CELL = 512
atlas = np.zeros((4 * CELL, 4 * CELL, 3), np.uint8)
def cells(bays):
    out = [cv2.resize(b, (CELL, CELL), interpolation=cv2.INTER_AREA) for b in bays]
    out += [o[:, ::-1] for o in out[:8 - len(out)]]       # mirrored bays fill the set to eight
    return out[:8]
for k, c in enumerate(cells(GROUND) + cells(UPPER)):
    atlas[(k // 4) * CELL:(k // 4 + 1) * CELL, (k % 4) * CELL:(k % 4 + 1) * CELL] = c
# the bays were lit differently (two photographs, two walls): level each to the kit's mean so a wall of them is one wall
mean = atlas.reshape(-1, 3).mean(0)
for k in range(16):
    y, x = (k // 4) * CELL, (k % 4) * CELL; c = atlas[y:y + CELL, x:x + CELL].astype(np.float32)
    atlas[y:y + CELL, x:x + CELL] = np.clip(c * (mean / np.maximum(c.reshape(-1, 3).mean(0), 1)) ** 0.6, 0, 255).astype(np.uint8)
cv2.imwrite(str(OUT / 'kit.png'), atlas)

def cut(name, x0, y0, x1, y1, region):
    c = alley[y0:y1, x0:x1].astype(np.float32); b, g, r = c[..., 0], c[..., 1], c[..., 2]
    v = c.max(-1); s = (v - c.min(-1)) / np.maximum(v, 1)
    leaf = ((g > r * 0.93) & (g >= b * 0.95) & (s > 0.12)) | ((r > g * 1.25) & (b > g * 1.05) & (s > 0.25))
    sky = (b > r + 8) & (v > 150)
    m = (leaf & ~sky & region(c.shape[1], c.shape[0])).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); m = cv2.medianBlur(m, 3)
    feather = np.clip(np.arange(m.shape[0]) / 24.0, 0, 1)[:, None] if y0 == 0 else 1
    m = (m * feather).astype(np.uint8)
    cv2.imwrite(str(OUT / f'{name}.png'), np.dstack([alley[y0:y1, x0:x1], m]))

def ellipse(cx, cy, ax, ay, xmin=0, xmax=10 ** 6):
    def f(w, h):
        yy, xx = np.mgrid[0:h, 0:w]; return (((xx - cx) / ax) ** 2 + ((yy - cy) / ay) ** 2 < 1) & (xx >= xmin) & (xx < xmax)
    return f
cut('tree-l', 0, 0, 400, 350, ellipse(150, 120, 240, 200, xmax=350))
cut('tree-r', 1660, 0, 2007, 280, ellipse(210, 110, 200, 150, xmin=70))
cut('bouga', 1140, 170, 1430, 600, lambda w, h: np.ones((h, w), bool))

# de-yellow, then 2048/1024 (kit) and full/half (cards) webp, encoded until no yellow pixel survives the encode
from PIL import Image
def yellow_mask(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); d = mx - mn; dd = np.maximum(d, 1e-6)
    sat = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0); hue = np.where(mx == r, 60 * (((g - b) / dd) % 6), np.where(mx == g, 60 * ((b - r) / dd + 2), 60 * ((r - g) / dd + 4)))
    return (d > 0) & (sat >= 0.35) & (mx / 255 >= 0.35) & (hue >= 38) & (hue <= 70) & (a[..., 3] >= 8)
def encode(png, stem, sizes):
    subprocess.run([sys.executable, str(ROOT / 'scripts/brand/deyellow.py'), str(png), str(png)], check=True, capture_output=True)
    src = Image.open(png).convert('RGBA')
    for suffix, w in sizes:
        im = np.asarray(src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)).copy()
        hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2HSV).astype(np.float32); band = (hsv[..., 0] >= 16) & (hsv[..., 0] <= 38)
        hsv[..., 1] = np.where(band, np.minimum(hsv[..., 1], 0.27 * 255), hsv[..., 1]); im[..., :3] = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
        dst = OUT / f'{stem}{suffix}.webp'
        for _ in range(14):
            Image.fromarray(im).save(dst, quality=84, method=6, alpha_quality=80)
            hits = yellow_mask(np.asarray(Image.open(dst).convert('RGBA')).astype(np.float32))
            if not hits.any(): break
            near = cv2.dilate(hits.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool); c = im[..., :3].astype(np.float32); gr = c.mean(-1, keepdims=True)
            c[near] = gr[near] + (c[near] - gr[near]) * 0.25; im[..., :3] = np.clip(c, 0, 255).astype(np.uint8)
        print(dst.name, im.shape[1], 'x', im.shape[0], 'yellow', int(hits.sum()), dst.stat().st_size)
encode(OUT / 'kit.png', 'alley-kit', [('', 2048), ('-1024', 1024)])
for n in ['tree-l', 'tree-r', 'bouga']:
    w = Image.open(OUT / f'{n}.png').width; encode(OUT / f'{n}.png', f'alley-{n}', [('', w), ('-1024', max(64, w // 2))])
