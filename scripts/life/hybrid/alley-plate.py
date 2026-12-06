"""
LIFE · the hybrid trial — the alley's plates (docs/life/hybrid-trial.md). Run once; the outputs are committed.

    python3 scripts/life/hybrid/alley-plate.py <the owner's alley reference (refs2/3cbf55d1, 2007x783)> <out dir>

From the one picture it makes everything the place needs, so both halves (the projected far ground and the 3D near
ground) come from one light:
  · alley-plate.webp  the picture cleaned of what is rebuilt in 3D (the goal, its ball, the crates, the potted olive),
                      with ALLEY_CAM.ext rows over it: a second storey and a parapet built from the picture's own rows,
                      then sky. Projected from the picture's camera (lib/life/hood/places/alley.ts → ALLEY_CAM).
  · alley-floor.webp  the paving, rectified top-down from the picture's nearest paving (2 m x 2 m, 256 px/m); the
                      renderer mirrors it (no seam).
  · alley-wall.webp   a storey of house front, cut square-on from the right house (3.8 m x 3.3 m, window and meter box):
                      the alley's own walls are real 3D faced with it.
  · alley-props.webp  crate side, the laundry (cloths cut from the picture's own lines), a railing, leaves.
Then every output is de-yellowed (scripts/brand/deyellow.py): the place is Hapoel's (rule yellow-hapoel-only).
The numbers of the picture's camera are read from alley.ts, never repeated here.
"""
import re, sys, subprocess
from pathlib import Path
import numpy as np, cv2

ROOT = Path(__file__).resolve().parents[3]
TS = (ROOT / 'lib/life/hood/places/alley.ts').read_text()
CAM = {k: float(v) for k, v in re.findall(r'(srcW|srcH|f|cx|cy|eye|ext): (\d+(?:\.\d+)?)', TS.split('ALLEY_CAM =')[1].split('\n')[0] + TS.split('ALLEY_CAM =')[1].split('} as const')[0])}
W_OUT = int(re.search(r"ALLEY_PLATE = \{w: (\d+)", TS).group(1))
src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
im = cv2.imread(str(src), cv2.IMREAD_COLOR)
assert im.shape[1] == int(CAM['srcW']) and im.shape[0] == int(CAM['srcH']), im.shape
f, cx, cy, eye, ext = CAM['f'], CAM['cx'], CAM['cy'], CAM['eye'], int(CAM['ext'])
rng = np.random.default_rng(1985)

# ---- 1. clean what is rebuilt in 3D: the goal and ball, the crates by the olive, the olive's pot, the crates in the mouth
mask = np.zeros(im.shape[:2], np.uint8)
for (x0, y0, x1, y1) in [(200, 432, 488, 586), (16, 345, 172, 584), (736, 476, 890, 574)]:
    mask[y0:y1, x0:x1] = 255
# texture-preserving fill: Telea for the structure, then the plaster's own grain laid back over it
clean = cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA)
grain = im.astype(np.float32) - cv2.GaussianBlur(im, (0, 0), 3).astype(np.float32)
# grain borrowed from the plaster beside the goal (the same wall), tiled into the hole
patch = grain[250:420, 300:560]
tile = np.tile(patch, (im.shape[0] // patch.shape[0] + 1, im.shape[1] // patch.shape[1] + 1, 1))[:im.shape[0], :im.shape[1]]
m3 = (cv2.GaussianBlur(mask, (0, 0), 4).astype(np.float32) / 255)[..., None]
clean = np.clip(clean.astype(np.float32) + tile * m3 * 0.9, 0, 255).astype(np.uint8)

# ---- 2. the rows over the picture: a second storey and a parapet from the picture's own rows, then the sky
H = im.shape[0] + ext
big = np.zeros((H, im.shape[1], 3), np.uint8)
storey = int(round(3.2 * f / 9.6))            # a storey at the fronts, in pixels (3.2 m at 9.6 m)
band = clean[0:250]                           # the first floor's balconies and laundry as the picture has them
under = clean[250:storey]                     # the plaster between that floor's slab and the doors' heads
top_of_band = ext - storey                    # the band again, one storey up
# the joins: each pasted run overlaps the run under it by 24 rows and fades into it, so no row is a line
def fade_into(dst_y, rows):
    n = rows.shape[0]; ov = 24
    w = np.linspace(1, 0, ov)[:, None, None]
    big[dst_y:dst_y + n - ov] = rows[:n - ov]
    big[dst_y + n - ov:dst_y + n] = np.clip(rows[n - ov:] * w + big[dst_y + n - ov:dst_y + n] * (1 - w), 0, 255)
big[ext:] = clean
seg = np.concatenate([band, under[:ext - top_of_band - 250], clean[:24]]).astype(np.float32)
fade_into(top_of_band, seg)
# the parapet: a plain course of the right house's stained plaster (no door, no stair), tiled along, at the line the
# proxies end (alley.ts ALLEY.height), with a dark coping on top
height = float(re.search(r'height: (\d+(?:\.\d+)?)', TS.split('export const ALLEY =')[1]).group(1))
parapet = int(round(cy + ext - f * (height - eye) / 9.6))
plain = clean[420:560, 1400:1560].astype(np.float32)
course_h = top_of_band + 24 - parapet
course = np.tile(np.concatenate([plain, plain[:, ::-1]], 1), (course_h // plain.shape[0] + 1, im.shape[1] // (2 * plain.shape[1]) + 1, 1))[:course_h, :im.shape[1]]
fade_into(parapet, course)
big[parapet:parapet + 7] = (big[parapet:parapet + 7].astype(np.float32) * 0.5).astype(np.uint8)
big[parapet + 7:parapet + 12] = (big[parapet + 7:parapet + 12].astype(np.float32) * 0.8).astype(np.uint8)
# the sky: over the parapet everywhere, and over the whole alley's column (its walls are real 3D; only the far end is
# projected, and over the far houses there is only sky). The picture's own sky (its top middle), bluer upward.
sky0 = clean[0:30, 1000:1150].reshape(-1, 3).mean(0)
alley0, alley1 = 745, 1235
for y in range(ext):
    t = 1 - y / ext
    c = np.clip(sky0 * (1 - 0.14 * t) + np.array([34, 6, -16]) * t, 0, 255)
    row = np.clip(c + rng.normal(0, 1.0, (im.shape[1], 3)), 0, 255)
    if y < parapet: big[y] = row
    else: big[y, alley0:alley1] = row[alley0:alley1]
# the alley's column: the picture's own top rows fade into that sky (the palm and the far roofs keep their tops)
w = np.linspace(0, 1, 40)[:, None, None]
big[ext:ext + 40, alley0:alley1] = np.clip(big[ext:ext + 40, alley0:alley1] * w + big[ext - 1:ext, alley0:alley1].astype(np.float32) * (1 - w), 0, 255)

# ---- the sky's key (the plate's alpha): everything over the parapet, the alley's column over the picture, and in the
# picture the sky over the far houses (bright, blue over red, smooth): the street's own sky stands behind it
alpha = np.full(big.shape[:2], 255, np.uint8)
alpha[:parapet] = 0
alpha[:ext, alley0:alley1] = 0
col = big[ext:, alley0:alley1].astype(np.float32)
smooth = cv2.blur(cv2.cvtColor(big[ext:, alley0:alley1], cv2.COLOR_BGR2GRAY).astype(np.float32) ** 2, (7, 7)) - cv2.blur(cv2.cvtColor(big[ext:, alley0:alley1], cv2.COLOR_BGR2GRAY).astype(np.float32), (7, 7)) ** 2
sky = (col[..., 0] > col[..., 2] + 4) & (col.mean(-1) > 150) & (smooth < 60)
sky[400:] = False
# keep only sky connected to the top row (no window pane is sky)
n, lab = cv2.connectedComponents(sky.astype(np.uint8))
top = set(np.unique(lab[0][sky[0]]))
keyed = np.isin(lab, list(top)) & sky
keyed = cv2.dilate(keyed.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
alpha[ext:, alley0:alley1][keyed] = 0
scale = W_OUT / big.shape[1]
plate = cv2.resize(big, (W_OUT, int(round(H * scale))), interpolation=cv2.INTER_AREA)
alpha_out = cv2.resize(alpha, (W_OUT, int(round(H * scale))), interpolation=cv2.INTER_NEAREST)
cv2.imwrite(str(out / 'alley-plate.png'), plate)

# ---- 3. the paving. The picture's own paving near the lens is soft and under leaf shade (rectified it is mush), so the
# tile is LAID: worn flagstones 25..60 cm in the picture's own sunlit stone colours (measured off its brightest paving),
# their joints, chips and grain, 2 m x 2 m at 256 px/m, seamless (it wraps); the renderer lays the shade over it
N = 512
near = clean[600:783, 900:1800].reshape(-1, 3).astype(np.float32)
lum = near.mean(1); sun = near[lum > np.percentile(lum, 75)]
base, spread = sun.mean(0), sun.std(0)
floor = np.zeros((N, N, 3), np.float32)
def octave(n, sigma):
    z = rng.normal(0, 1, (n, n)).astype(np.float32); z = np.tile(z, (3, 3)); z = cv2.GaussianBlur(z, (0, 0), sigma); return z[n:2 * n, n:2 * n] / max(z.std(), 1e-6)
grain = octave(N, 1.2) * 0.5 + octave(N, 4) * 0.35 + octave(N, 16) * 0.5
joint = np.zeros((N, N), np.float32)
# rows of slabs of varying depth, each row cut into slabs of varying width (a laid courtyard, not a grid)
y = 0
rows = []
while y < N:
    h = int(rng.integers(70, 140)); h = min(h, N - y) if N - y - h < 60 else h; rows.append((y, h)); y += h
for (y0, h) in rows:
    x = int(rng.integers(0, 90))
    while x < N + 90:
        w = int(rng.integers(80, 160)); k = rng.normal(0, 1); tint = k * spread.mean() * 0.22 + np.array([1.0, 0.0, -1.0]) * rng.normal(0, 2.5)
        xs = np.arange(x, x + w) % N
        floor[y0:y0 + h][:, xs] += tint
        joint[y0:y0 + h, xs[0]] = 1; joint[y0, xs] = 1
        x += w
joint = cv2.dilate(joint, np.ones((3, 3), np.uint8)); joint = cv2.GaussianBlur(joint, (0, 0), 1.0)
floor += base + grain[..., None] * spread.mean() * 0.5
floor *= (1 - 0.45 * joint)[..., None]
# chips and dark weathering at random, wrapped
for _ in range(60):
    cx, cy2, r = int(rng.integers(0, N)), int(rng.integers(0, N)), int(rng.integers(3, 14))
    m = np.zeros((N, N), np.float32); cv2.circle(m, (cx, cy2), r, 1, -1); m = cv2.GaussianBlur(m, (0, 0), r * 0.6)
    floor *= (1 - 0.16 * m)[..., None]
floor = np.clip(floor, 0, 255).astype(np.uint8)
cv2.imwrite(str(out / 'alley-floor.png'), floor)

# ---- 4. a storey of house front, square-on (the right house: 3.8 m x 3.3 m at 115 px/m)
wall = cv2.resize(clean[180:560, 1350:1790], (768, 672), interpolation=cv2.INTER_AREA)
cv2.imwrite(str(out / 'alley-wall.png'), wall)

# ---- 5. props: crate side (0..256), cloths (256..768), a railing (768..1024) on the top row; leaves on the bottom
props = np.zeros((512, 1024, 4), np.uint8)
def put(crop, x, y, w, h, alpha=None):
    c = cv2.resize(crop, (w, h), interpolation=cv2.INTER_CUBIC); props[y:y + h, x:x + w, :3] = c; props[y:y + h, x:x + w, 3] = 255 if alpha is None else alpha
put(im[484:566, 744:820], 0, 0, 256, 256)                  # the crate stack's side (wood)
for k, (x0, y0, x1, y1) in enumerate([(405, 52, 480, 128), (535, 66, 585, 146), (415, 120, 500, 200), (1590, 22, 1650, 142), (1650, 30, 1730, 146), (1085, 205, 1130, 275), (1185, 200, 1225, 268), (980, 165, 1030, 235)]):
    put(im[y0:y1, x0:x1], 256 + (k % 4) * 128, (k // 4) * 128, 128, 128)
rail = np.zeros((256, 256, 4), np.uint8); rail[..., :3] = (38, 40, 44)
for x in range(4, 256, 21): rail[:, x:x + 4, 3] = 255
rail[0:10, :, 3] = 255; rail[120:128, :, 3] = 255; rail[246:256, :, 3] = 255
props[0:256, 768:1024] = rail
leaves = im[350:470, 28:150]
put(leaves, 0, 256, 512, 256)
put(im[0:120, 0:240], 512, 256, 512, 256)                  # the tree's own crown (the left edge of the picture)
cv2.imwrite(str(out / 'alley-props.png'), props)

def yellow_mask(rgba):
    # lib/isYellow.ts: hue 38..70 deg, saturation >= .35, value >= .35; transparent pixels are not drawn
    r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); d = mx - mn
    sat = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0); val = mx / 255
    hue = np.zeros_like(r); dd = np.maximum(d, 1e-6)
    hue = np.where(mx == r, 60 * (((g - b) / dd) % 6), np.where(mx == g, 60 * ((b - r) / dd + 2), 60 * ((r - g) / dd + 4)))
    return (d > 0) & (sat >= 0.35) & (val >= 0.35) & (hue >= 38) & (hue <= 70) & (rgba[..., 3] >= 8)

# ---- 6. de-yellow and encode
for name, q in [('alley-plate', 84), ('alley-floor', 84), ('alley-wall', 84), ('alley-props', 90)]:
    png = out / f'{name}.png'
    subprocess.run([sys.executable, str(ROOT / 'scripts/brand/deyellow.py'), str(png), str(png)], check=True)
    if name == 'alley-plate':
        rgb = cv2.imread(str(png)); cv2.imwrite(str(png), np.dstack([rgb, alpha_out]))
    # a lossy encode can invent yellow where it averages chroma (4:2:0): decode, find what lib/isYellow.ts would call
    # yellow, take saturation out round those pixels in the source and encode again, until the decoded bytes are clean
    from PIL import Image
    # first a margin: in and round the yellow band (32..76 deg) no pixel keeps a saturation over .27, so the encoder's
    # chroma averaging has room to wander without reaching .35
    im0 = np.asarray(Image.open(png)).copy(); hsv = cv2.cvtColor(im0[..., :3], cv2.COLOR_RGB2HSV).astype(np.float32)
    band = (hsv[..., 0] >= 16) & (hsv[..., 0] <= 38)
    hsv[..., 1] = np.where(band, np.minimum(hsv[..., 1], 0.27 * 255), hsv[..., 1])
    im0[..., :3] = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB); Image.fromarray(im0).save(png)
    for attempt in range(14):
        Image.open(png).save(out / (name + '.webp'), quality=q, method=6, alpha_quality=60)
        dec = np.asarray(Image.open(out / (name + '.webp')).convert('RGBA')).astype(np.float32)
        hits = yellow_mask(dec)
        if not hits.any(): break
        src_im = np.asarray(Image.open(png)).copy()
        near = cv2.dilate(hits.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
        rgb = src_im[..., :3].astype(np.float32); grey = rgb.mean(-1, keepdims=True)
        rgb[near] = grey[near] + (rgb[near] - grey[near]) * 0.25
        src_im[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8); Image.fromarray(src_im).save(png)
    print(name, 'yellow after encode:', int(hits.sum()), 'attempts', attempt + 1)
    png.unlink()
print('plate', plate.shape, 'parapet px (src+ext)', parapet, 'storey', storey)
