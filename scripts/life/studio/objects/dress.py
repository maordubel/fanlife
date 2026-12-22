"""LIFE · studio: a refined vehicle, step two: refine.py's raw maps made into the three the game reads.

  python3 dress.py <recipe.json> <id> [--size 1024]

albedo   sRGB; paint is left near white so the car's own colour is laid on in the game; alpha = 1 - tail lens (the second paint)
orm      R how much of the texel is the car's paint (dust, trim and glass take none), G roughness, B metal
normal   tangent relief, OpenGL
Sun fade on what faces up, dust that settles on sills and in corners, road dirt low on the flanks, a dark cabin behind the
panes, occlusion under everything. All of it is in metres on the car, so nothing breaks at a map seam.
"""
import json, os, re, sys
import numpy as np
from PIL import Image
A = sys.argv[1:]; R = next(r for r in json.load(open(A[0]))['vehicles'] if r['id'] == A[1]); OUT = os.environ['OUT']
SIZE = int(A[A.index('--size') + 1]) if '--size' in A else 1024
raw = np.load(f"{OUT}/{R['id']}-raw.npz"); PX = raw['colour'].shape[0]; big = lambda a: np.repeat(np.repeat(a, PX // a.shape[0], 0), PX // a.shape[0], 1)
g = {k: big(raw[k])[::-1].astype(np.float32) / (1 if raw[k].dtype != np.uint8 or k == 'klass' else 255) for k in raw.files}
g['colour'] **= 2.2; hit = g['hit'] > .5
CLASS = ['trim', 'paint', 'glass', 'tyre', 'chrome', 'lamp', 'tail', 'amber', 'cabin', 'second', 'print']
kl = np.where(hit, np.clip(g['klass'].astype(int), 0, len(CLASS) - 1), 0); on = lambda n: kl == CLASS.index(n)
lum = lambda c: c[..., 0] * .2126 + c[..., 1] * .7152 + c[..., 2] * .0722
lin = lambda h: np.array([(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)], np.float32) ** 2.2
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
P = (g['pos'][..., :3] - .5) * 16; N = g['facing'][..., :3] * 2 - 1; H = P[..., 2]
seed = sum(map(ord, R['id']))


def noise(f, s=0, oct=4):
    """value noise in the car's own metres"""
    out, amp, tot = 0, 1, 0
    for o in range(oct):
        q = P * f * 2 ** o + (seed + s) * 7.31 + o * 19.7; i = np.floor(q).astype(np.int64); u = q - i; u = u * u * (3 - 2 * u); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    h = np.sin((i[..., 0] + dx) * 127.1 + (i[..., 1] + dy) * 311.7 + (i[..., 2] + dz) * 74.7) * 43758.5453
                    w = (u[..., 0] if dx else 1 - u[..., 0]) * (u[..., 1] if dy else 1 - u[..., 1]) * (u[..., 2] if dz else 1 - u[..., 2]); v = v + (h - np.floor(h)) * w
        out = out + v * amp; tot += amp; amp *= .55
    return (out / tot).astype(np.float32)


C = np.clip(g['colour'][..., :3], 0, 1); rough = np.clip(g['rm'][..., 0], .04, 1); metal = np.clip(g['rm'][..., 1], 0, 1); ao = np.clip(g['ao'], 0, 1)
# panes a source only painted dark: above the waist and black
if R.get('panes'): kl = np.where((H > R['panes']['z']) & (H < R['panes'].get('top', 9)) & (np.abs(N[..., 2]) < .85) & (lum(C) < R['panes']['lum']) & np.logical_or.reduce([on(c) for c in R['panes'].get('of', ['trim', 'paint'])]), CLASS.index('glass'), kl)
# a source whose tyres are the colour of its rims: rubber beyond the rim's radius
if R.get('rim'):
    w = on('tyre')
    for e in (-1, 1):
        q = w & (P[..., 1] * e > 0); c = [(P[q][:, i].min() + P[q][:, i].max()) / 2 for i in (1, 2)]
        o = q & (np.hypot(P[..., 1] - c[0], P[..., 2] - c[1]) > R['rim']); C[o] = lin('#262422') * (.6 + .8 * lum(C[o]) / max(np.median(lum(C[o])), 1e-3))[:, None]; rough[o] = .92; metal[o] = 0
# lettering and emblems in the source's map: that patch is bare paint, and flat
for lo, up in R.get('wipe', []):
    w = hit & (np.abs(P[..., 0]) >= lo[0]) & (np.abs(P[..., 0]) <= up[0]) & (P[..., 1] >= lo[1]) & (P[..., 1] <= up[1]) & (H >= lo[2]) & (H <= up[2]) & on('paint')
    if w.any(): C[w] = np.percentile(C[w], 60, axis=0); g['normal'][w, :3] = (.5, .5, 1); metal[w] = 0
# which texels are the body's paint: its class, and where a source paints everything in one map, the ones near its paint's hue
paint = on('paint').astype(np.float32)
p = R.get('paint', {}); sec = np.zeros_like(paint)
if p.get('key') or R.get('band'):
    def hue(c):
        hi, lo = c.max(-1), c.min(-1); d = np.maximum(hi - lo, 1e-5); r, gg, b = c[..., 0], c[..., 1], c[..., 2]
        return np.where(hi == r, (gg - b) / d % 6, np.where(hi == gg, (b - r) / d + 2, (r - gg) / d + 4)) * 60, d / np.maximum(hi, 1e-4)
    def like(p):
        k, _ = hue(lin(p['key'])[None, :]); h, sat = hue(C); d = np.abs((h - k + 180) % 360 - 180)
        return (1 - step(p.get('near', 18), p.get('far', 32), d)) * step(p.get('sat', .4) * .8, p.get('sat', .4) * 1.2, sat)
    if R.get('band'): sec = like(R['band']) * paint; paint = paint - sec
    if p.get('key'): paint *= like(p)
    if p.get('rest'):
        pk = p.get('key') or R['band']['key']  # where the source's paint is worn to a tint of itself, the primer shows: no hue of the old paint is left
        w = on('paint') & (paint + sec < .6); h, sat = hue(C); w &= (np.abs((h - hue(lin(pk)[None, :])[0] + 180) % 360 - 180) < 75) & (sat > .08); C[w] = lum(C[w])[:, None] * np.array([1.12, 1, .86])
if p.get('lum'):  # a grey source: the paint is what is light and has no colour of its own
    _hi, _lo = C.max(-1), C.min(-1); paint *= step(p['lum'][0] * .7, p['lum'][0], lum(C)) * (1 - step(p.get('satmax', .3), p.get('satmax', .3) + .15, (_hi - _lo) / np.maximum(_hi, 1e-4)))
if p.get('dark'): paint *= step(p['dark'] * .5, p['dark'], lum(C))
if p.get('metal') is not None: paint *= 1 - step(p['metal'], p['metal'] + .2, metal)
if R.get('brown'):  # a plastic handle in a loud warm colour becomes the wooden one of the years
    hi, lo = C.max(-1), C.min(-1); w = (hi > .3) & ((hi - lo) / np.maximum(hi, 1e-4) > .72) & (C[..., 0] >= C[..., 1]) & (C[..., 1] > C[..., 0] * .22) & (C[..., 1] > C[..., 2]); C[w] = lum(C[w])[:, None] * np.array([1.45, .95, .55]) * .7
if R.get('mute'):  # stickers and coloured fittings the source has on its trim
    w = on('trim') | on('chrome'); hi, lo = C.max(-1), C.min(-1); w &= (hi - lo) / np.maximum(hi, 1e-4) > R['mute']; C[w] = lum(C[w])[:, None] * np.array([1.06, 1, .92])
y = lum(C); ref = np.median(y[paint > .8]) if (paint > .8).any() else .5
shade = np.clip(y / max(ref, 1e-3), .35, 1.25) ** p.get('keep', .6)
body = (np.clip(shade, 0, 1.12) * .88)[..., None] * np.ones(3, np.float32)
# flat-coloured sources: what the class looks like, in the light of the reference
T = {'tyre': ('#23211f', .93, 0), 'chrome': ('#b9b6ae', .3, .85), 'lamp': ('#cfc9b8', .16, .1), 'tail': ('#c9c2bd', .22, 0), 'amber': ('#a8562a', .25, 0), 'trim': (None, None, None), 'second': ('#dcd6c8', .5, 0)}
T.update({k: tuple(v) for k, v in R.get('look', {}).items()})
col = C.copy()
for c, (h, r, m) in T.items():
    w = on(c)
    if h is not None and (R.get('flat') or c in R.get('look', {})):
        col[w] = lin(h) * (np.clip(y[w] / max(np.median(y[w]), 1e-3), .4, 1.6)[:, None] ** .5 if w.any() and not R.get('flat') else 1)
    if r is not None and (R.get('flat') or c in R.get('look', {})): rough[w] = r; metal[w] = m
if R.get('flat'): rough[on('trim')] = .62
if sec.any(): col = col * (1 - sec[..., None]) + (np.clip(y / max(np.median(y[sec > .5]), 1e-3), .4, 1.3) ** .6 * .8)[..., None] * sec[..., None]
tail = on('tail').astype(np.float32)
if tail.any() and not R.get('look', {}).get('tail'): col[tail > 0] = (np.clip(y[tail > 0] / max(np.median(y[tail > 0]), 1e-3), .3, 1.5) * .62)[:, None]
albedo = col * (1 - paint[..., None]) + body * paint[..., None]
rough = np.where(paint > .5, np.clip(rough * .45 + .22, .28, .7), rough); metal = metal * (1 - paint)
# the pane: the cabin through it, dark, bluish at the top where the sky sits; the source's own dirt on the glass
gl = on('glass').astype(np.float32); cabin = np.clip(C * R.get('cabin', .3), 0, .12) + np.array([.006, .008, .009])
albedo = albedo * (1 - gl[..., None]) + cabin * gl[..., None]; rough = np.where(gl > 0, .07, rough); metal = np.where(gl > 0, 0, metal)
W = R.get('wear', 1); top = H[hit].max()
n1, n2, n3 = noise(1.3, 1), noise(9, 2), noise(34, 3, 3)
up = np.clip(N[..., 2], 0, 1); low = 1 - step(R.get('low', .78) * .23, R.get('low', .78), H); cor = np.clip(1 - ao, 0, 1)
fade = paint * step(.45, .95, up) * (.25 + .75 * step(.35, .7, n1)) * .2 * W
dust = np.clip(up * .10 * step(.3, .75, n1) + low * (.25 + .9 * step(.35, .72, n2 * .6 + n1 * .4)) * .5 + cor ** 2 * .22, 0, .8) * W * (1 - gl * .55) * (.75 + .5 * n3)
dust = np.clip(dust * (1 - .55 * on('tyre')), 0, .82) * hit; rain = step(.52, .8, noise(5, 4)) * (1 - up) * .12 * W * paint
DUST = lin(R.get('dust', '#8d7b64')); occ = (.22 + .78 * ao ** 1.25) * (1 - rain)
# the game draws albedo * mix(1, paint, R): split every texel into what takes the paint and what does not, and R is exact
takes = body[..., 0] * paint * (1 - fade * .45) * (1 - dust) * occ
other = (albedo * (1 - paint[..., None]) + np.array([.8, .79, .76]) * (paint * fade * .28)[..., None]) * (1 - dust[..., None]) + DUST * (.75 + .5 * n2[..., None]) * dust[..., None]
other = other * occ[..., None]; albedo = other + takes[..., None]; mask = np.clip(takes / np.maximum(lum(albedo), 1e-4), 0, 1)
rough = np.clip(rough + (.95 - rough) * dust + fade * .25 + (n3 - .5) * .08 * (1 - gl), .05, 1); metal = metal * (1 - dust)
second = (tail + sec + on('second')) * (1 - dust * .8)
nrm = g['normal'][..., :3] * 2 - 1; bump = (n3 - .5)
nrm[..., :2] *= R.get('relief', 1.0); nrm[..., 0] += np.gradient(bump, axis=1) * .25 * (1 - gl); nrm[..., 1] -= np.gradient(bump, axis=0) * .25 * (1 - gl)
nrm[~hit] = (0, 0, 1); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-6


def small(a, sharp=False):
    """down to size over the texels that are the car, then grown past the seams so no mip bleeds black"""
    k = PX // SIZE; h = hit.astype(np.float32)[..., None]; a = a if a.ndim == 3 else a[..., None]
    if k > 1: r = lambda x: x.reshape(SIZE, k, SIZE, k, -1).mean((1, 3)); w = r(h); a = r(a * h) / np.maximum(w, 1e-4)
    else: w = h
    ok = w[..., 0] > .01; a = a.copy()
    for _ in range(12):
        if ok.all(): break
        s, c = np.zeros_like(a), np.zeros(ok.shape + (1,), np.float32)
        for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): m = np.roll(ok, d, ax)[..., None]; s += np.roll(a, d, ax) * m; c += m
        new = (~ok) & (c[..., 0] > 0); a[new] = (s / np.maximum(c, 1))[new]; ok |= new
    a[~ok] = np.array([.05] if a.shape[-1] == 1 else np.median(a[ok], axis=0)); return a


srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
alb = np.concatenate([srgb(np.clip(small(albedo), 0, 1)), 1 - small(second)], -1); img(alb).save(f"{OUT}/{R['id']}-albedo.png")
img(np.concatenate([small(mask), small(rough), small(metal)], -1)).save(f"{OUT}/{R['id']}-orm.png")
n = small(nrm); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6; img(n * .5 + .5).save(f"{OUT}/{R['id']}-normal.png")
print(R['id'], 'dressed', SIZE, 'paint %.2f glass %.2f of the map' % (paint[hit].mean(), gl[hit].mean()))
