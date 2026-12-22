"""
LIFE · the city kit's tileable ground and wall maps (numpy, no Blender): real CC0 photographs (Poly Haven) composed into
surfaces that carry a street without a visible repeat.

  python3 tiles.py <src folder of fetch.py> <out folder> [px]

  wall-a   4 x 4 m  the plaster that still holds: near white (the building's own colour multiplies it), hairline cracks,
                    rain streaks, small chips
  wall-b   4 x 4 m  the plaster that has gone: flaked paint over grey render, cracked
  pave     4 x 4 m  the pavement: 40 cm slabs, worn, some sunk and some replaced
  road     6 x 6 m  asphalt with its cracks and patches
Each comes as <name>-col (sRGB) and <name>-nr: red/green the relief's normal (OpenGL), blue the roughness; wall-b's blue is
the peeling height the game's wall shader cuts the two plasters along (look/cityKit.ts).
"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
N = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
os.makedirs(OUT, exist_ok=True)


def load(asset, kind, size=None, rep=1, shift=(0, 0)):
    """a source map as float, tiled `rep` times across the N pixels"""
    f = sorted(glob.glob(f'{SRC}/{asset}/**/*_{kind}_*.jpg', recursive=True))[0]
    s = N // rep
    a = np.asarray(Image.open(f).convert('RGB').resize((s, s), Image.LANCZOS), dtype=np.float32) / 255
    a = np.roll(a, (int(shift[0] * s), int(shift[1] * s)), (0, 1))
    return np.tile(a, (rep, rep, 1))[:N, :N]


def noise(freq, seed, octaves=5, stretch=(1, 1)):
    """tileable value noise, 0..1, mean .5"""
    r = np.random.RandomState(seed); out = np.zeros((N, N), np.float32); amp, tot = 1.0, 0
    for o in range(octaves):
        fy, fx = max(1, int(freq * stretch[0] * 2 ** o)), max(1, int(freq * stretch[1] * 2 ** o))
        if fx > N // 2 or fy > N // 2: break
        g = r.rand(fy, fx).astype(np.float32); g = np.pad(g, ((2, 2), (2, 2)), 'wrap')
        im = Image.fromarray(g).resize(((fx + 4) * max(1, N // fx), (fy + 4) * max(1, N // fy)), Image.BICUBIC)
        px, py = max(1, N // fx) * 2, max(1, N // fy) * 2
        a = np.asarray(im)[py:py + fy * (N // fy), px:px + fx * (N // fx)]
        if a.shape != (N, N): a = np.asarray(Image.fromarray(a).resize((N, N), Image.BILINEAR))
        out += a * amp; tot += amp; amp *= 0.5
    out /= tot
    return np.clip((out - out.mean()) / (out.std() * 5 + 1e-6) + 0.5, 0, 1)


def blur(a, r):
    if a.ndim == 3: return np.dstack([blur(a[..., i], r) for i in range(a.shape[2])])
    p = int(r * 3) + 1; q = np.pad(a, p, 'wrap')
    return np.asarray(Image.fromarray(q.astype(np.float32)).filter(ImageFilter.GaussianBlur(r)) if False else gauss(q, r))[p:-p, p:-p]


def gauss(q, r):
    x = np.arange(-int(3 * r) - 1, int(3 * r) + 2); k = np.exp(-x * x / (2 * r * r)); k /= k.sum()
    K = np.fft.rfft2(q); fy, fx = np.fft.fftfreq(q.shape[0])[:, None], np.fft.rfftfreq(q.shape[1])[None]
    return np.fft.irfft2(K * np.exp(-2 * np.pi ** 2 * r * r * (fx * fx + fy * fy)), s=q.shape).astype(np.float32)


lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722], np.float32)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if a.ndim == 3 and t.ndim == 2 else t)
flat = lambda c, r=60: c / (blur(c, r) + 1e-3) * c.mean((0, 1))   # evened lighting: no blotch gives the repeat away


def normal_of(h, k):
    """relief from height (OpenGL: green up the picture)"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    return np.dstack([-dx, dy])


def nxy(a): return a[..., :2] * 2 - 1


def save(name, col, n, blue):
    Image.fromarray((np.clip(col, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}-col.png')
    n = np.clip(n, -.98, .98)
    Image.fromarray((np.clip(np.dstack([n * .5 + .5, blue]), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}-nr.png')


def walls():
    fine, finen = load('beige_wall_001', 'diff', rep=2), nxy(load('beige_wall_001', 'nor_gl', rep=2))
    crack, crackn = load('peeling_painted_wall', 'diff', rep=2, shift=(.3, .1)), nxy(load('peeling_painted_wall', 'nor_gl', rep=2, shift=(.3, .1)))
    chip, chipn = load('white_rough_plaster', 'diff', rep=2), nxy(load('white_rough_plaster', 'nor_gl', rep=2))
    d = lum(fine); d = d / blur(d, 40)
    base = np.array([.83, .815, .78], np.float32) * (0.35 + 0.65 * d)[..., None]
    # hairline cracks: where the photographed paint is split, kept in some places only
    c = lum(crack); c = np.clip(1 - c / (blur(c, 24) + 1e-3), 0, 1) * 3
    where = step(.45, .62, noise(3, 5)); ck = np.clip(c, 0, 1) * where
    base = mix(base, base * np.array([.55, .5, .45], np.float32), ck)
    # chips down to the grey
    L = lum(chip); cm = step(.62, .5, L) * step(.5, .66, noise(4, 9))
    base = mix(base, chip * np.array([1.0, .97, .92], np.float32), cm)
    # the years: broad stains, rain streaks, a warm bloom
    st = noise(3, 21); streak = noise(26, 33, 4, (.06, 1)); s2 = noise(9, 44, 5, (.35, 1))
    base = base * (1 - .13 * step(.42, .8, st))[..., None] * (1 - .14 * step(.56, .86, streak) * step(.35, .7, s2))[..., None]
    base = mix(base, base * np.array([1.0, .93, .82], np.float32), step(.5, .85, noise(5, 77)) * .55)
    base *= (.955 + .09 * noise(40, 3, 3))[..., None]
    h = noise(14, 60, 5)
    n = finen * .8 + crackn * where[..., None] * .9 + chipn * cm[..., None] * .8 + normal_of(h, 9)
    save('wall-a', base, n, .92 - .1 * cm + .04 * (noise(20, 8) - .5))
    # b: two lays of the same broken wall, cut into each other along noise so the 2 m repeat does not show
    A, An = load('cracked_concrete_wall', 'diff', rep=2), nxy(load('cracked_concrete_wall', 'nor_gl', rep=2))
    B, Bn = np.roll(A[:, ::-1], (N // 5, N // 3), (0, 1)), np.roll(An[:, ::-1] * np.array([-1, 1], np.float32), (N // 5, N // 3), (0, 1))
    m = step(.47, .53, noise(5, 101)); col, nb = mix(A, B, m), mix(An, Bn, m)
    # render laid bare in patches (the grey of the white wall's own undercoat)
    g, gn = load('rough_plaster_broken', 'diff', rep=2, shift=(.2, .4)), nxy(load('rough_plaster_broken', 'nor_gl', rep=2, shift=(.2, .4)))
    gl = lum(g); g = np.dstack([gl * 1.06, gl, gl * .89]) * 1.02 + .05
    k = step(.60, .64, noise(4, 131)); col, nb = mix(col, g, k), mix(nb, gn, k)
    edge = np.clip(blur(k, 3) - blur(k, 9), -1, 1); col *= (1 + np.clip(edge, -.3, .12) * 1.1)[..., None]; nb += normal_of(blur(1 - k, 2), 5)
    peel = np.clip(.55 * noise(6, 200, 6) + .45 * noise(18, 201, 5), 0, 1)
    save('wall-b', np.clip(col * 1.04, 0, 1), nb * 1.15, peel)


def ground():
    """slabs: each one its own cut of worn concrete, its own tone and tilt; joints with dirt; a few cracked through"""
    c1, n1 = load('concrete_wall_008', 'diff', rep=2), nxy(load('concrete_wall_008', 'nor_gl', rep=2))
    c2, n2 = load('granular_concrete', 'diff', rep=2), nxy(load('granular_concrete', 'nor_gl', rep=2))
    c3, n3 = load('cracked_concrete', 'diff', rep=2), nxy(load('cracked_concrete', 'nor_gl', rep=2))
    c1, c2, c3 = [(lambda f, l: (f * .3 + l[..., None] * .7) / l.mean())(flat(c), lum(flat(c))) for c in (c1, c2, c3)]
    S = 10; s = N / S; r = np.random.RandomState(4)
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    wob = (noise(24, 301, 4) - .5) * s * .05
    row = np.floor((yy + wob) / s).astype(int) % S; off = np.where(row % 2 == 0, 0, 0)
    cx = np.floor((xx + wob + off) / s).astype(int) % S; idx = row * S + cx
    fx, fy = ((xx + wob) / s) % 1, ((yy + wob) / s) % 1; e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * s / N * 4000  # mm to the joint
    chipe = (noise(60, 303, 3) - .5) * 14; joint = 1 - step(2.5, 6.5, e + chipe * step(.4, .7, noise(8, 305)))
    tone = (.94 + .22 * (r.rand(S * S) - .5))[idx]; warm = (r.rand(S * S) - .5)[idx]
    kind = r.rand(S * S)[idx]
    col = np.where((kind < .62)[..., None], c2, np.where((kind < .84)[..., None], c1, c3)); nn = np.where((kind < .62)[..., None], n2, np.where((kind < .84)[..., None], n1, n3 * 1.4))
    base = np.array([.505, .492, .468], np.float32)
    col = col * base * tone[..., None] * (1 + warm[..., None] * np.array([.05, 0, -.07], np.float32))
    grime = step(.4, .85, noise(5, 310)); col *= (1 - .22 * grime)[..., None]
    near = np.exp(-e / 26) * .28 * noise(30, 311); col *= (1 - near)[..., None]
    gum = step(.975, .985, noise(90, 320, 2)); col *= (1 - .3 * gum)[..., None]
    dirt = np.array([.17, .15, .125], np.float32); col = mix(col, np.broadcast_to(dirt, col.shape) * (.7 + .6 * noise(80, 312, 2))[..., None], joint)
    tilt = np.dstack([(r.rand(S * S) - .5)[idx], (r.rand(S * S) - .5)[idx]]) * .09
    h = -joint
    n = nn * .9 * (1 - joint)[..., None] + tilt * (1 - joint)[..., None] + normal_of(blur(h, 1.2), 1.6)
    save('pave', col, n, .86 - .12 * step(.5, .9, noise(12, 330)) + .1 * joint)
    a, an = load('asphalt_02', 'diff', rep=2), nxy(load('asphalt_02', 'nor_gl', rep=2)); b, bn = load('asphalt_04', 'diff', rep=3) if N % 3 == 0 else load('asphalt_04', 'diff', rep=4), nxy(load('asphalt_04', 'nor_gl', rep=4))
    b = b[:N, :N]
    a = a / lum(a).mean() * .20; b = flat(b) / lum(b).mean() * .245
    # the utilities' cuts: straight-sided patches of a newer, darker mix over the worn grey
    pm = np.zeros((N, N), np.float32); w2 = (noise(30, 402, 3) - .5) * N * .012
    for px, py, pw, ph in ((.08, .1, .13, .62), (.42, .55, .5, .11), (.66, .08, .2, .2)):
        pm = np.maximum(pm, (step(0, 6, xx + w2 - px * N) * step(0, 6, (px + pw) * N - xx - w2) * step(0, 6, yy + w2 - py * N) * step(0, 6, (py + ph) * N - yy - w2)))
    lay = step(.44, .62, noise(4, 401, 5)); b, bn = mix(b, a * 1.12, lay * .8), mix(bn, an, lay * .8)
    col, n = mix(b, a * .95, pm), mix(bn, an, pm)
    ed = np.clip(blur(pm, 2) * (1 - blur(pm, 2)) * 4, 0, 1); col *= (1 - .3 * ed)[..., None]
    oil = step(.62, .9, noise(6, 410)); col *= (1 - .25 * oil)[..., None]; col *= (.9 + .2 * noise(10, 411))[..., None]
    save('road', col, n * 1.1, .9 - .18 * oil)


if __name__ == '__main__':
    walls()
    if 'only-walls' not in sys.argv: ground()
