"""
LIFE · the alley — pack what Blender baked and the tiling materials for the game (docs/life/hybrid-trial.md, round 2).

    python3 scripts/life/hybrid/alley-pack.py <blender out dir> <textures dir> <public/life/hybrid>

  · alley-light.webp  the baked light (lm.npy, linear), denoised inside its islands, scaled so the sunlit plaster sits
                      where the reference's does, stored sRGB-encoded at 1/LIGHT_SCALE (hood/places/alley.ts)
  · alley.glb         copied as Blender wrote it
  · plaster, ground, wood, leaves, bouga (.webp)  de-yellowed, and encoded until the decoded bytes hold no yellow pixel
"""
import sys, re, shutil, subprocess
from pathlib import Path
import numpy as np, cv2
from PIL import Image

BL, TEX, PUB = map(Path, sys.argv[1:4]); PUB.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parents[3]
SCALE = float(re.search(r'LIGHT_SCALE = (\d+(?:\.\d+)?)', (ROOT / 'lib/life/hood/places/alley.ts').read_text()).group(1))

def yellow_mask(rgba):
    r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); d = mx - mn
    sat = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0); val = mx / 255; dd = np.maximum(d, 1e-6)
    hue = np.where(mx == r, 60 * (((g - b) / dd) % 6), np.where(mx == g, 60 * ((b - r) / dd + 2), 60 * ((r - g) / dd + 4)))
    return (d > 0) & (sat >= 0.35) & (val >= 0.35) & (hue >= 38) & (hue <= 70) & (rgba[..., 3] >= 8)

def encode(src_png: Path, dst: Path, q: int):
    subprocess.run([sys.executable, str(ROOT / 'scripts/brand/deyellow.py'), str(src_png), str(src_png)], check=True, capture_output=True)
    im0 = np.asarray(Image.open(src_png)).copy(); rgb = im0[..., :3]
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32); band = (hsv[..., 0] >= 16) & (hsv[..., 0] <= 38)
    hsv[..., 1] = np.where(band, np.minimum(hsv[..., 1], 0.27 * 255), hsv[..., 1]); im0[..., :3] = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    for attempt in range(14):
        Image.fromarray(im0).save(dst, quality=q, method=6)
        dec = np.asarray(Image.open(dst).convert('RGBA')).astype(np.float32); hits = yellow_mask(dec)
        if not hits.any(): break
        near = cv2.dilate(hits.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
        c = im0[..., :3].astype(np.float32); grey = c.mean(-1, keepdims=True); c[near] = grey[near] + (c[near] - grey[near]) * 0.25; im0[..., :3] = np.clip(c, 0, 255).astype(np.uint8)
    print(dst.name, 'yellow', int(hits.sum()), dst.stat().st_size)

# the light
lm = np.load(BL / 'lm.npy').astype(np.float32)
filled = lm.max(-1) > 1e-5
# denoise: a joint bilateral inside the baked islands (the empty margin is left to the bake's own padding)
lo = cv2.GaussianBlur(lm, (0, 0), 1.2)
lm = np.where(filled[..., None], cv2.bilateralFilter(lm, 7, 0.25, 3) * 0.6 + lo * 0.4, lm)
lum = lm.mean(-1)[filled]
# a narrow alley throws a lot of light about (the reference's shaded walls are mid-tones, never black): the bake's
# range is compressed toward its shadows (a power under one, keeping each pixel's hue), then the sunlit plaster is set
# at ~1.3 before the material (measured against the reference's sunlit and shaded walls)
L = np.maximum(lm.mean(-1, keepdims=True), 1e-6); lm = lm / L * np.power(L, 0.75)
# white balance: the bake's sky is a cool blue and fills most of a narrow alley; the reference's shade is a warm grey.
# The light is balanced to a warm white over the place (the plaster's own colour then carries the warmth, no yellow)
avg = lm[filled].mean(0); lm = lm * (np.array([1.0, 0.95, 0.88]) / (avg / avg.mean()))[None, None, :]
lum = lm.mean(-1)[filled]
k = 1.3 / max(float(np.percentile(lum, 97)), 1e-4)
lm = lm * k / SCALE
enc = np.where(lm <= 0.0031308, lm * 12.92, 1.055 * np.power(np.clip(lm, 0, None), 1 / 2.4) - 0.055)
out = (np.clip(enc, 0, 1) * 255 + 0.5).astype(np.uint8)
Image.fromarray(out).save(PUB / 'alley-light.webp', quality=88, method=6)
print('light', out.shape, (PUB / 'alley-light.webp').stat().st_size, 'scale k', round(k, 3))
shutil.copy(BL / 'alley.glb', PUB / 'alley.glb'); print('glb', (PUB / 'alley.glb').stat().st_size)
for name, q in [('plaster', 84), ('ground', 84), ('wood', 84), ('leaves', 88), ('bouga', 88)]:
    src = TEX / f'{name}.png'; tmp = Path('/tmp') / f'pack-{name}.png'; shutil.copy(src, tmp)
    encode(tmp, PUB / f'{name}.webp', q)
