"""
LIFE · a person's picture (front, A-pose, plain background) cut into what each part of the body wears: skin, hair, top,
trim, trousers, shoes. Each part gets a full picture of its own: its pixels where the photo shows it, and everywhere else
the nearest of them, so a body whose outline is a little off the photo's still takes the right colour (a shirt never
takes the jeans' blue at its hem). Also the silhouette and the landmarks the build fits the body to.

  python3 scripts/life/blender/characters/photo_classes.py <photo.jpg> <out-dir>
"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

src, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
h, w, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-4); val = mx
# the background: light, nearly grey, and joined to the picture's border
bg0 = (sat < 0.10) & (val > 0.62)
lab, _ = ndimage.label(bg0); border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
bg = np.isin(lab, list(border))
fig = ndimage.binary_fill_holes(~bg)
hue = np.zeros_like(val)
d = np.maximum(mx - mn, 1e-4)
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
rows = np.where(fig.any(1))[0]; top, bot = rows.min(), rows.max(); H = bot - top
yr = (np.arange(h)[:, None] - top) / H * np.ones((1, w))  # 0 at the top of the hair, 1 at the soles
cls = {}
skin0 = fig & (hue > 8) & (hue < 45) & (sat > 0.18) & (sat < 0.75) & (val > 0.25)
# the face: an ellipse round the skin of the head (eyes, brows and lips are in it, as the photo has them)
fy, fx = np.where(skin0 & (yr < 0.21) & (yr > 0.04))
fy, fx = fy[(fx > np.percentile(fx, 3)) & (fx < np.percentile(fx, 97))], fx[(fx > np.percentile(fx, 3)) & (fx < np.percentile(fx, 97))]
cy, cx, ry, rx = (fy.min() + fy.max()) / 2, (fx.min() + fx.max()) / 2, (fy.max() - fy.min()) / 2, (fx.max() - fx.min()) / 2
Y, X = np.mgrid[0:h, 0:w]
face = fig & (((Y - cy) / ry) ** 2 + ((X - cx) / rx) ** 2 < 1.0)
cls['face'] = face & ~((val < 0.33) & (((Y - cy) / ry) ** 2 + ((X - cx) / rx) ** 2 > 0.8))  # hair at the ellipse's rim is hair
cls['hair'] = fig & (val < 0.33) & (yr < 0.24) & ~cls['face']
cls['top'] = fig & (sat > 0.45) & ((hue < 15) | (hue > 340)) & (val > 0.30) & (yr > 0.18) & (yr < 0.56)
cls['trousers'] = fig & (hue > 190) & (hue < 250) & (sat > 0.18) & (yr > 0.45) & (yr < 0.93)
cls['skin'] = skin0 & ~cls['top'] & ~cls['hair'] & (yr > 0.04)
for k in ('hair', 'top', 'trousers', 'skin'): cls[k] = ndimage.binary_opening(cls[k], iterations=1)
# the arms' skin away from its outline and the sleeve's shadow (a nearest-pixel fill there spread dark smudges up the arm)
cls['skin'] = ndimage.binary_erosion(cls['skin'], iterations=3) & (val > 0.42)
meta_face = {'centre': [float(cx), float(cy)], 'radii': [float(rx), float(ry)]}

def filled(mask):
    """the photo where `mask`, elsewhere the colour of the nearest masked pixel (then softened beyond the mask)"""
    if not mask.any(): return np.zeros_like(im)
    idx = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    f = im[idx[0], idx[1]]
    blur = np.stack([ndimage.gaussian_filter(f[..., c], 6) for c in range(3)], -1)
    dist = ndimage.distance_transform_edt(~mask); k = np.clip(dist / 12, 0, 1)[..., None]
    return f * (1 - k) + blur * k
meta = {'size': [w, h], 'top': int(top), 'bottom': int(bot), 'classes': {}, 'face': meta_face}
# what the photo cannot tell from its background (cream shoes on a pale floor) or shows too thin (the white ringer trim):
# flat colours sampled where they surely are
meta['flat'] = {'trim': [0.92, 0.91, 0.89], 'shoes': [0.86, 0.85, 0.80]}
for k, m in cls.items():
    Image.fromarray((filled(m) * 255).astype(np.uint8)).save(out / f'{k}.png')
    ys, xs = np.where(m); meta['classes'][k] = {'pixels': int(m.sum()), 'y': [int(ys.min()), int(ys.max())] if len(ys) else None}
Image.fromarray((fig * 255).astype(np.uint8)).save(out / 'silhouette.png')
seg = np.zeros((h, w, 3), np.uint8)
pal = {'hair': (40, 25, 15), 'top': (200, 30, 30), 'trousers': (40, 70, 160), 'skin': (230, 170, 120), 'face': (250, 200, 160)}
for k, c in pal.items(): seg[cls[k]] = c
Image.fromarray(seg).save(out / 'classes.png')
# landmarks for the fit: hem line, waist (top of trousers), shoulders, the arms' angle, the hands
hem = meta['classes']['top']['y'][1]; meta['hem'] = hem
rowsw = fig.sum(1)
meta['shoulder_y'] = int(top + 0.205 * H)
left = np.where(fig[:, : w // 2].any(0))[0].min(); right = w // 2 + np.where(fig[:, w // 2:].any(0))[0].max()
meta['span'] = [int(left), int(right)]
hand_l = np.argwhere(fig[:, : left + 6]); meta['hand_left'] = [int(left), int(hand_l[:, 0].mean())]
hand_r = np.argwhere(fig[:, right - 6:]); meta['hand_right'] = [int(right), int(hand_r[:, 0].mean())]
# the eye line: inside the face, the lower of the two dark bands (brows above, eyes below)
inner = face & (((Y - cy) / ry) ** 2 + ((X - cx) / rx) ** 2 < 0.6)
dark = (inner & (val < 0.32)).sum(1).astype(float); band = dark[int(cy - ry * 0.7): int(cy)]
from scipy.signal import find_peaks
pk, _ = find_peaks(ndimage.gaussian_filter1d(band, 2), distance=6)
pk = sorted(pk, key=lambda i: -band[i])[:2]
meta['eye_y'] = int(cy - ry * 0.7 + (max(pk) if pk else band.argmax()))
meta['red'] = [float(np.median(im[cls['top']][:, c])) for c in range(3)]  # the shirt's one red (hero_photo.py paints it as one cloth)
json.dump(meta, open(out / 'meta.json', 'w'), indent=1)
print(json.dumps(meta))
