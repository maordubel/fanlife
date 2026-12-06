"""
LIFE · the alley, built in Blender — its tiling materials (docs/life/hybrid-trial.md, round 2).

    python3 scripts/life/hybrid/alley-tex.py <the owner's alley reference> <out dir>

Seamless (everything wraps), in the reference's own colours (measured off it), no word, no yellow pixel:
  · ground.png   worn grey concrete with old patches, cracks and stains, 3 m to the tile
  · plaster.png  lime plaster: mottled, peeling to a grey-brown coat with a dark rim, damp streaks; 4 m to the tile
  · wood.png     shutters and doors: louvres in worn grey-green paint over grey wood (one half), plank doors (other half)
  · leaves.png   olive and ficus leaves on a transparent card; bouga.png the same with magenta bracts
"""
import sys
from pathlib import Path
import numpy as np, cv2

ref, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
im = cv2.imread(str(ref))
rng = np.random.default_rng(1985)

def octave(n, sigma, seed):
    r = np.random.default_rng(seed); z = r.normal(0, 1, (n, n)).astype(np.float32)
    z = np.tile(z, (3, 3)); z = cv2.GaussianBlur(z, (0, 0), sigma); z = z[n:2 * n, n:2 * n]; return (z - z.mean()) / max(z.std(), 1e-6)

def fbm(n, sigmas, seed):
    return sum(octave(n, s, seed + i) * w for i, (s, w) in enumerate(sigmas))

def wrap_line(img, pts, colour, width):
    n = img.shape[0]
    for dx in (-n, 0, n):
        for dy in (-n, 0, n):
            cv2.polylines(img, [np.int32(pts + [dx, dy])], False, colour, width, cv2.LINE_AA)

N = 1024
# ---- ground: the reference's paving colour (its sunlit half, measured), concrete grain, patches, cracks, stains
paving = im[600:783, 600:1700].reshape(-1, 3).astype(np.float32)
lum = paving.mean(1); base = paving[(lum > np.percentile(lum, 55)) & (lum < np.percentile(lum, 90))].mean(0)
grain = fbm(N, [(0.8, 0.5), (2.5, 0.35), (9, 0.3), (40, 0.45), (140, 0.5)], 11)
g = np.ones((N, N, 3), np.float32) * base
g *= (1 + grain * 0.075)[..., None]
# old repair patches: lighter or darker slabs of cement with a soft edge
for k in range(9):
    m = np.zeros((N, N), np.float32); cx, cy = rng.integers(0, N, 2); w, h = rng.integers(90, 320, 2)
    for dx in (-N, 0, N):
        for dy in (-N, 0, N): cv2.rectangle(m, (int(cx + dx), int(cy + dy)), (int(cx + w + dx), int(cy + h + dy)), 1, -1)
    m = cv2.GaussianBlur(m, (0, 0), 3) * (0.7 + 0.3 * (octave(N, 6, 100 + k) > -0.3))
    g *= (1 + m * rng.choice([-0.12, -0.07, 0.06, 0.1]))[..., None]
# cracks: wandering lines, dark, thin
cr = np.zeros((N, N, 3), np.float32)
for k in range(14):
    p = rng.integers(0, N, 2).astype(np.float32); a = rng.uniform(0, 6.28); pts = [p.copy()]
    for s in range(int(rng.integers(20, 60))):
        a += rng.normal(0, 0.35); p = p + np.array([np.cos(a), np.sin(a)]) * rng.uniform(5, 12); pts.append(p.copy())
    wrap_line(cr, np.array(pts), (1, 1, 1), int(rng.integers(1, 3)))
cr = cv2.GaussianBlur(cr, (0, 0), 0.7)
g *= 1 - cr * 0.55
# oil and water stains, and the grime the rain leaves in low places
st = np.clip(octave(N, 60, 7) * 0.8 + octave(N, 14, 8) * 0.4 - 0.9, 0, 1)
g *= (1 - st * 0.22)[..., None]
cv2.imwrite(str(out / 'ground.png'), np.clip(g, 0, 255).astype(np.uint8))

# ---- plaster: the reference's wall colour (its plain plaster), mottling, peeling to the coat under it
wall = np.concatenate([im[420:560, 1400:1560].reshape(-1, 3), im[430:540, 300:520].reshape(-1, 3)]).astype(np.float32)
wl = wall.mean(1); top = wall[(wl > np.percentile(wl, 70)) & (wl < np.percentile(wl, 96))].mean(0); top = top / top.mean() * 178  # the picture's hue at a lime plaster's albedo (the picture's walls are its lighting, not its paint)
under = top * np.array([0.86, 0.87, 0.9])
mott = fbm(N, [(1.0, 0.4), (4, 0.4), (16, 0.5), (60, 0.6), (180, 0.5)], 21)
p = np.ones((N, N, 3), np.float32) * top * (1 + mott * 0.1)[..., None]
peel = fbm(N, [(10, 0.35), (35, 0.6), (120, 0.6)], 31)
mask = (peel > 0.8).astype(np.float32); edge = cv2.GaussianBlur(mask, (0, 0), 1.6) - cv2.GaussianBlur(mask, (0, 0), 0.6)
coat = np.ones((N, N, 3), np.float32) * under * (1 + octave(N, 2, 41) * 0.08)[..., None]
p = p * (1 - mask[..., None]) + coat * mask[..., None]
p *= (1 - np.clip(edge, 0, 1) * 0.6)[..., None]
p *= (1 - np.clip(-edge, 0, 1) * 0.25)[..., None]
# damp streaks running down (vertical blur of a sparse noise), darker toward the bottom of the tile's storey
streak = cv2.GaussianBlur(np.clip(octave(N, 3, 51), 1.2, 9) - 1.2, (0, 0), sigmaX=2, sigmaY=40)
p *= (1 - np.clip(streak * 1.2, 0, 0.14))[..., None]
cv2.imwrite(str(out / 'plaster.png'), np.clip(p, 0, 255).astype(np.uint8))

# ---- wood: left half louvred shutter (grey-green paint, worn), right half plank door (the same paint, darker)
w = np.zeros((N, N, 3), np.float32)
paint = np.array([92, 104, 88], np.float32)   # BGR: a muted grey-green, no yellow
wood = np.array([70, 82, 96], np.float32)
wear = np.clip(fbm(N, [(2, 0.4), (10, 0.6), (40, 0.5)], 61) * 0.5 + 0.2, 0, 1)
for y in range(N):
    t = (y % 32) / 32; shade = 0.62 + 0.5 * t if t < 0.8 else 0.45
    w[y, :N // 2] = paint * shade
w[:, N // 2:] = paint * 0.82
for x in range(N // 2, N, 64): w[:, x:x + 3] *= 0.45
w = w * (1 - wear[..., None] * 0.55) + wood * wear[..., None] * 0.55
w *= (1 + octave(N, 1.2, 71) * 0.05)[..., None]
cv2.imwrite(str(out / 'wood.png'), np.clip(w, 0, 255).astype(np.uint8))

# ---- leaves: many small leaves on a transparent card (greens kept bluish, out of the yellow band); bracts for the bougainvillea
def card(name, flowers):
    S = 512; c = np.zeros((S, S, 4), np.uint8)
    r = np.random.default_rng(7 if not flowers else 9)
    for k in range(2600):
        x, y = r.integers(0, S, 2); d = np.hypot(x - S / 2, (y - S / 2) * 1.2)
        if d > S * 0.47 * (0.75 + 0.25 * r.random()): continue
        L = int(r.integers(7, 15)); a = r.uniform(0, 180)
        if flowers and r.random() < 0.35: col = (int(r.integers(110, 150)), int(r.integers(30, 60)), int(r.integers(150, 200))); L = int(L * 0.8)
        else: v = r.uniform(0.45, 1.0); col = (int(70 * v), int(115 * v), int(60 * v))
        cv2.ellipse(c, (int(x), int(y)), (L, max(2, L // 3)), a, 0, 360, (*col, 255), -1, cv2.LINE_AA)
    # shade toward the inside of the clump
    yy, xx = np.mgrid[0:S, 0:S]; d = np.hypot(xx - S / 2, yy - S / 2) / (S / 2)
    c[..., :3] = (c[..., :3] * (0.6 + 0.4 * np.clip(d, 0, 1))[..., None]).astype(np.uint8)
    cv2.imwrite(str(out / name), c)
card('leaves.png', False); card('bouga.png', True)
print('textures in', out)
