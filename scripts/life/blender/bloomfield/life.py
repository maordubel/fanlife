"""python3 life.py <out dir>: matchday at old Bloomfield: `day.png`, the one drawn sheet its things wear, and the things themselves
(build.py writes them as matchday.glb). What stood there, and how it is known:
- hawkers in a row on HaTehiya street by the ground: Maariv / Sport 1, "Bloomfield is with us again" (sport1.maariv.co.il, Article-821199)
- sunflower seeds and their shells all over the terraces: a season-ticket holder's column (blogs.timesofisrael.com, "How Israeli soccer fans are a different species")
- the turnstiles, the ticket window, the pipe rails: the owner's pictures of the gates
- the radios, the newspapers to sit on, the drinks tub, the hand-painted sheets: the owner's direction and THE WORKER's art; no dated source was found
No company's name on anything. The lettering is the club's name, its colours and the two gates (CLUB_GATES)."""
import sys, math, random, pathlib
import numpy as np
S = (2048, 1024)
CELL = {'b1': (0, 0, 1024, 160), 'b2': (0, 170, 1024, 160), 'b3': (0, 340, 1024, 160), 'b7': (1024, 0, 512, 160), 'stripes': (1536, 0, 512, 330), 'check': (1024, 170, 512, 330), 'half': (1536, 340, 512, 160), 'wood': (0, 512, 512, 512), 'seeds': (512, 512, 256, 256), 'sack': (768, 512, 256, 256),
        'news': (512, 768, 256, 256), 'tin': (768, 768, 256, 256), 'crate': (1024, 512, 256, 256), 'radio': (1280, 512, 256, 160), 'price': (1280, 680, 256, 120), 'till': (1280, 808, 256, 96), 'litter': (1536, 512, 512, 512), 'pillow': (1024, 768, 128, 128)}
SW = {'white': (222, 217, 205), 'red': (168, 30, 28), 'black': (38, 38, 40), 'steel': (142, 145, 148), 'glass': (92, 128, 104), 'cola': (62, 34, 26), 'ice': (206, 220, 228), 'post': (112, 110, 106), 'skin': (170, 128, 100), 'cream': (206, 196, 176), 'rust': (104, 66, 50), 'orange': (188, 92, 48)}
for i, k in enumerate(SW): CELL[k] = (1024 + (i % 8) * 32, 904 + (i // 8) * 32, 32, 32)


def sheet(out):
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    R = random.Random(1986); rng = np.random.default_rng(1986); A = Image.new('RGBA', S, (120, 100, 90, 0)); F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
    def shade(c, a, b): k = R.uniform(a, b); return [int(min(255, v * k)) for v in c]
    def grain(im, k=.10, soft=6):
        a = np.asarray(im.convert('RGBA')).astype('f4'); h, w = a.shape[:2]; n = np.asarray(Image.fromarray((rng.random((max(2, h // soft), max(2, w // soft))) * 255).astype('u1')).resize((w, h), Image.BICUBIC)) / 255. + rng.random((h, w)) * .5 - .25; a[..., :3] *= (1 - k + 2 * k * n)[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype('u1'))
    def put(im, k): x, y, w, h = CELL[k]; A.paste(im.resize((w, h), Image.LANCZOS), (x, y))
    def cloth(k, ground, ink, text=None, border=None, n=96):
        """a bed sheet painted by hand: letters a little uneven, thin paint, drips"""
        _, _, w, h = CELL[k]; im = Image.new('RGBA', (w * 2, h * 2), (*ground, 255)); d = ImageDraw.Draw(im)
        if border: d.rectangle((0, 0, w * 2, 26), fill=border); d.rectangle((0, h * 2 - 26, w * 2, h * 2), fill=border)
        if text:
            t = text[::-1] if not any(c.isdigit() for c in text) else ' '.join(p if p.isdigit() else p[::-1] for p in reversed(text.split(' '))); f = F(n * 2); L = d.textlength(t, font=f); x = w - L / 2                     # right to left, by hand
            for c in t:
                g = Image.new('L', (n * 3, n * 4), 0); ImageDraw.Draw(g).text((n // 2, n // 2), c, font=f, fill=255); g = g.rotate(R.uniform(-4, 4), resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(3)); m = np.asarray(g).astype('f4') / 255; nz = np.asarray(Image.fromarray((rng.random((n // 4, n // 5)) * 255).astype('u1')).resize(g.size, Image.BICUBIC)) / 255.
                m = np.clip((m + (nz - .5) * .35 - .42) * 9, 0, 1) * (.80 + .2 * nz); im.paste(Image.new('RGBA', g.size, (*ink, 255)), (int(x) - n // 2, int(h - n * 1.75 + R.uniform(-7, 7))), Image.fromarray((m * 255).astype('u1')))
                if c != ' ' and R.random() < .5: q = x + R.uniform(.2, .7) * n; d.line((q, h + n * .55, q + 2, h + n * .55 + R.uniform(20, 60)), fill=(*ink, 255), width=6)
                x += d.textlength(c, font=f)
        put(grain(im, .05, 70), k)
    RED, WHT = (168, 26, 26), (226, 220, 206)
    cloth('b1', RED, WHT, 'הפועל תל אביב'); cloth('b2', WHT, RED, 'אדומים לנצח', RED); cloth('b3', RED, WHT, 'שער 5', WHT, 100); cloth('b7', WHT, RED, 'שער 7', None, 92)
    for k, f in (('stripes', lambda x, y: (y * 5 // 330) % 2), ('check', lambda x, y: (x * 6 // 512 + y * 4 // 330) % 2), ('half', lambda x, y: x > 256)):
        _, _, w, h = CELL[k]; yy, xx = np.mgrid[0:h, 0:w]; m = np.asarray(f(xx, yy)).astype(bool); a = np.where(m[..., None], WHT, RED).astype('u1'); put(grain(Image.fromarray(np.dstack([a, np.full((h, w), 255, 'u1')])), .05, 60), k)
    im = Image.new('RGBA', (512, 512), (148, 112, 80, 255)); d = ImageDraw.Draw(im)
    for i in range(6): d.rectangle((0, i * 85, 512, i * 85 + 85), fill=(*shade((146, 110, 80), .8, 1.1), 255)); [d.line((0, y := i * 85 + R.uniform(4, 80), 512, y + R.uniform(-5, 5)), fill=(108, 78, 56, 255), width=1) for _ in range(14)]; d.line((0, i * 85, 512, i * 85), fill=(52, 38, 30, 255), width=5); [d.ellipse((x, i * 85 + 38, x + 7, i * 85 + 45), fill=(70, 62, 58, 255)) for x in (16, 488)]
    put(grain(im, .14, 9), 'wood')
    def heap(col, n, size, shapes, alpha=0):
        im = Image.new('RGBA', (512, 512), (*col, 255) if not alpha else (*col, 0)); d = ImageDraw.Draw(im)
        for _ in range(n):
            x, y, a, L = R.random() * 512, R.random() * 512, R.random() * 6.3, R.uniform(.7, 1.3) * size; c, w = R.choice(shapes); ux, uy = math.cos(a), math.sin(a); d.polygon([(x + ux * L, y + uy * L), (x - uy * L * w, y + ux * L * w), (x - ux * L * .8, y - uy * L * .8), (x + uy * L * w, y - ux * L * w)], fill=(*shade(c, .75, 1.15), 255))
        return im
    put(heap((58, 54, 50), 2600, 15, [((64, 60, 58), .42), ((196, 188, 172), .16), ((40, 38, 38), .42), ((150, 142, 130), .3)]), 'seeds')
    im = Image.new('RGBA', (256, 256), (168, 142, 112, 255)); d = ImageDraw.Draw(im); [d.line((i * 4, 0, i * 4, 256), fill=(142, 118, 92, 255)) for i in range(64)]; [d.line((0, i * 4, 256, i * 4), fill=(182, 156, 126, 255)) for i in range(64)]; put(grain(im, .16, 14), 'sack')
    im = Image.new('RGBA', (512, 512), (204, 198, 184, 255)); d = ImageDraw.Draw(im); d.rectangle((24, 20, 488, 62), fill=(52, 50, 50, 255)); d.rectangle((264, 84, 488, 250), fill=(112, 108, 104, 255)); d.ellipse((330, 110, 420, 220), fill=(160, 154, 146, 255))
    for c in range(4):
        for y in range(84 if c < 2 else 266, 490, 9): d.line((24 + c * 118, y, 24 + c * 118 + R.uniform(74, 104), y), fill=(118, 114, 110, 255), width=3)
    put(grain(im, .06, 60), 'news'); im = Image.new('RGBA', (256, 256), (158, 162, 164, 255)); d = ImageDraw.Draw(im); [d.line((R.random() * 256, 0, R.random() * 256, 256), fill=(176, 179, 180, 255), width=1) for _ in range(90)]; put(grain(im, .15, 20), 'tin')
    im = Image.new('RGBA', (256, 256), (156, 34, 30, 255)); d = ImageDraw.Draw(im); [d.rounded_rectangle((22 + i * 76, 40, 82 + i * 76, 150), 12, fill=(60, 22, 20, 255)) for i in range(3)]; d.rounded_rectangle((70, 176, 186, 216), 16, fill=(44, 18, 18, 255)); put(grain(im, .12, 18), 'crate')
    im = Image.new('RGBA', (512, 320), (46, 44, 46, 255)); d = ImageDraw.Draw(im); d.rectangle((14, 14, 498, 306), outline=(150, 150, 150, 255), width=6); [d.ellipse((40 + x * 17, 60 + y * 17, 50 + x * 17, 70 + y * 17), fill=(16, 16, 18, 255)) for x in range(14) for y in range(13)]; d.rectangle((300, 50, 470, 110), fill=(206, 198, 180, 255)); [d.line((312 + i * 15, 60, 312 + i * 15, 84), fill=(60, 50, 50, 255), width=2) for i in range(10)]; d.line((372, 52, 372, 108), fill=(176, 30, 28, 255), width=4); [d.ellipse((x, 160, x + 64, 224), fill=(150, 150, 152, 255)) for x in (306, 398)]; put(im, 'radio')
    for k, t, n in (('price', 'גרעינים', 58), ('till', 'קופה', 62)):
        _, _, w, h = CELL[k]; im = Image.new('RGBA', (w * 2, h * 2), (182, 150, 114, 255) if k == 'price' else (222, 216, 202, 255)); d = ImageDraw.Draw(im); f = F(n * 2 - 20); x = w + d.textlength(t, font=f) / 2
        for c in t: x -= d.textlength(c, font=f); d.text((x, h), c, font=f, fill=(150, 26, 24, 255), anchor='lm'); put(grain(im, .1, 12), k)
    im = heap((150, 140, 125), 520, 7, [((66, 62, 60), .4), ((206, 200, 186), .35), ((206, 200, 186), .35), ((120, 112, 100), .5)], 1); d = ImageDraw.Draw(im)
    for _ in range(9): x, y, a, w = R.uniform(40, 440), R.uniform(40, 440), R.random() * 3, R.uniform(14, 30); c = R.choice([(214, 208, 194), (206, 198, 182), (214, 208, 194), (196, 190, 178), (150, 60, 54)]); d.polygon([(x + math.cos(a + k * 1.57) * w * (1.3 if k % 2 else .9), y + math.sin(a + k * 1.57) * w) for k in range(4)], fill=(*c, 255)); d.line((x - w * .5, y, x + w * .5, y + 4), fill=(*[int(v * .7) for v in c], 255), width=2)
    put(im, 'litter'); im = Image.new('RGBA', (128, 128), (150, 40, 36, 255)); d = ImageDraw.Draw(im); [d.line((0, i * 18, 128, i * 18), fill=(208, 200, 186, 255), width=3) for i in range(8)]; [d.line((i * 18, 0, i * 18, 128), fill=(60, 64, 84, 255), width=2) for i in range(8)]; put(grain(im, .1, 9), 'pillow')
    for k, c in SW.items(): x, y, w, h = CELL[k]; ImageDraw.Draw(A).rectangle((x, y, x + w, y + h), fill=(*c, 255))
    p = pathlib.Path(out); p.mkdir(parents=True, exist_ok=True); A.save(p / 'day.png')


# ---- the things. A quad here wears a cell of the sheet; `col` shades it
from bowl import v3, norm, PLAN
UP = v3((0, 1, 0))


class Kit:
    def __init__(self, M): self.M, self.r = M, np.random.default_rng(5)
    def q(self, a, b, c, d, cell, n, col=(1, 1, 1), part=(0, 0, 1, 1), nor=None):
        x, y, w, h = CELL[cell]; e = 2 if w > 40 else 8; f = lambda u, v: ((x + e + (w - 2 * e) * (part[0] + part[2] * u)) / S[0], 1 - (y + e + (h - 2 * e) * (1 - part[1] - part[3] * v)) / S[1]); self.M.quad(a, b, c, d, 'day', col, n, uv=[f(0, 0), f(1, 0), f(1, 1), f(0, 1)], nor=nor)
    def box(self, c, half, ax, cell, col=(1, 1, 1), skip=()):
        X, Y, Z = (norm(v3(a)) * h for a, h in zip(ax, half))
        for i, (n, s, t) in enumerate(((X, -Z, Y), (-X, Z, Y), (Y, X, -Z), (-Y, X, Z), (Z, X, Y), (-Z, -X, Y))):
            if i not in skip: self.q(c + n - s - t, c + n + s - t, c + n + s + t, c + n - s + t, cell, n, tuple(v * (1.0 if i == 2 else .9) for v in col))
    def tube(self, pts, r, cell, k=6, col=(1, 1, 1), cap=False):
        pts = [v3(p) for p in pts]; rs = r if isinstance(r, (list, tuple)) else [r] * len(pts); rings = []
        for i, p in enumerate(pts):
            t = norm(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); s = norm(np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (1, 0, 0))); m = np.cross(s, t); e = [s * math.cos(2 * math.pi * j / k) + m * math.sin(2 * math.pi * j / k) for j in range(k)]; rings.append(([p + x * rs[i] for x in e], e))
        for (A, a), (B, b) in zip(rings, rings[1:]):
            for j in range(k): g = (j + 1) % k; self.q(A[j], A[g], B[g], B[j], cell, a[j] + a[g], col, (j / k, 0, 1 / k, 1), nor=[a[j], a[g], b[g], b[j]])
        if cap: P = rings[-1][0]; n = norm(pts[-1] - pts[-2]); c = pts[-1]; [self.q(c, P[j], P[(j + 1) % k], c + (P[(j + 1) % k] - c) * .02, cell, n, col) for j in range(k)]
    def ring(self, c, r, t, a, b, cell, n=14, w=5): self.tube([c + (a * math.cos(2 * math.pi * i / n) + b * math.sin(2 * math.pi * i / n)) * r for i in range(n + 1)], t, cell, w)
    def cloth(self, a, b, h, cell, out, sag=.10, nx=10, ny=3, wave=.05, part=(0, 0, 1, 1)):
        """hung from a to b, dropping h: sags between its ties and folds a little"""
        L = np.linalg.norm(b - a); p = lambda i, j: a + (b - a) * (i / nx) - UP * (j / ny * h + sag * math.sin(math.pi * i / nx) * (1 - .3 * j / ny)) + out * (wave * math.sin(i * 1.9 + j * .8) * (.35 + j / ny) + .03); nn = lambda i, j: norm(np.cross(p(min(i + 1, nx), j) - p(max(i - 1, 0), j), p(i, max(j - 1, 0)) - p(i, min(j + 1, ny)))) * (1 if np.dot(np.cross(b - a, UP), out) > 0 else -1)
        flip = np.dot(np.cross(b - a, UP), out) < 0                                                   # read from the side it faces
        for i in range(nx):
            for j in range(ny):
                u = (nx - i - 1) / nx if flip else i / nx; c = (p(i + 1, j + 1), p(i, j + 1), p(i, j), p(i + 1, j)) if flip else (p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); k = ((i + 1, j + 1), (i, j + 1), (i, j), (i + 1, j)) if flip else ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))
                self.q(*c, cell, out, part=(part[0] + part[2] * u, part[1] + part[3] * (1 - (j + 1) / ny), part[2] / nx, part[3] / ny), nor=[nn(*x) for x in k])
    def flag(self, foot, h, w, cell, d):
        top = foot + UP * h; keep = self.M.layer; self.M.layer = keep.replace('.cloth', '.set'); self.tube([foot, top], .022, 'steel', 5); self.M.layer = keep; H = w * .62; nx, ny = 7, 3; side = norm(np.cross(d, UP)); p = lambda i, j: top - UP * (.04 + H * j / ny + .22 * w * (i / nx) ** 2) + d * w * i / nx * .94 + side * (.13 * math.sin(i * 1.15 + j * .5) * i / nx * 1.6)
        for i in range(nx):
            for j in range(ny): self.q(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), cell, side, part=(i / nx, 1 - (j + 1) / ny, 1 / nx, 1 / ny))
    def bottle(self, c, col='cola'): self.tube([c, c + UP * .15, c + UP * .19, c + UP * .24], [.031, .031, .014, .013], col, 6, cap=True)


def seeds_cart(K, c, r, o):
    """the seed seller's barrow: planks, two spoked wheels, three open sacks, paper cones, a pair of scales, a striped awning, a bulb"""
    at = lambda x, y, z: c + r * x + UP * y + o * z
    K.box(at(0, .82, 0), (.86, .025, .42), (r, UP, o), 'wood'); [K.box(at(0, .93, z), (.86, .10, .016), (r, UP, o), 'wood') for z in (-.42, .42)]; [K.box(at(x, .93, 0), (.016, .10, .42), (r, UP, o), 'wood') for x in (-.86, .86)]
    for z in (-.5, .5):
        K.ring(at(-.36, .43, z), .42, .024, r, UP, 'black', 18, 5); K.ring(at(-.36, .43, z), .39, .016, r, UP, 'red', 18, 4); [K.tube([at(-.36, .43, z), at(-.36 + .39 * math.cos(a), .43 + .39 * math.sin(a), z)], .012, 'red', 4) for a in np.arange(8) * math.pi / 4]
    K.tube([at(-.36, .43, -.54), at(-.36, .43, .54)], .02, 'steel'); [K.tube([at(.7, 0, z), at(.7, .8, z)], .028, 'wood', 5) for z in (-.36, .36)]; [K.tube([at(.5, .84, z), at(1.4, .9, z)], .02, 'wood', 6) for z in (-.34, .34)]
    for i, (x, cell) in enumerate(((-.52, 'seeds'), (0, 'seeds'), (.5, 'seeds'))):
        n = 10; col = ((1, 1, 1), (2.3, 2.1, 1.8), (1.5, 1.2, .95))[i]; K.tube([at(x, .85, 0), at(x, 1.02, 0), at(x, 1.14, 0)], [.21, .25, .22], 'sack', n); K.ring(at(x, 1.14, 0), .22, .03, r, o, 'sack', 12, 5); top = at(x, 1.24, 0)
        for j in range(n): a, b = 2 * math.pi * j / n, 2 * math.pi * (j + 1) / n; p = at(x + .21 * math.cos(a), 1.14, .21 * math.sin(a)); q = at(x + .21 * math.cos(b), 1.14, .21 * math.sin(b)); K.q(p, q, top + (q - top) * .05, top + (p - top) * .05, cell, UP, col, (.5 + .35 * math.cos(a) - .1, .5 + .35 * math.sin(a) - .1, .2, .2))
    for i in range(9): x, z = -.78 + (i % 3) * .07, .22 - (i // 3) * .09; K.tube([at(x, .86, z), at(x, 1.06, z)], [.008, .042], 'news', 6)                                                 # cones of newspaper
    K.box(at(.27, .9, -.24), (.13, .035, .09), (r, UP, o), 'tin'); K.tube([at(.27, .93, -.24), at(.27, 1.2, -.24)], .012, 'steel'); K.tube([at(.09, 1.19, -.24), at(.45, 1.21, -.24)], .009, 'steel')
    for x, y in ((.09, 1.04), (.45, 1.06)): K.tube([at(x, y, -.24), at(x, y + .025, -.24)], [.05, .085], 'tin', 9); [K.tube([at(x + .07 * math.cos(a), y + .03, -.24 + .07 * math.sin(a)), at(x, y + .15, -.24)], .003, 'steel', 3) for a in (0, 2.1, 4.2)]
    for x in (-.82, .82): [K.tube([at(x, .84, z), at(x, 2.15, z)], .018, 'steel', 5) for z in (-.4, .4)]
    for i in range(8):
        x0, x1 = -.98 + i * .245, -.98 + (i + 1) * .245; cell = 'red' if i % 2 else 'white'; K.q(at(x0, 2.05, .72), at(x1, 2.05, .72), at(x1, 2.34, 0), at(x0, 2.34, 0), cell, UP + o * .4); K.q(at(x0, 2.05, -.72), at(x1, 2.05, -.72), at(x1, 2.34, 0), at(x0, 2.34, 0), cell, UP - o * .4)
        for z, s in ((.72, 1), (-.72, -1)): m = (x0 + x1) / 2; K.q(at(x0 + .03, 1.86, z), at(x1 - .03, 1.86, z), at(x1, 2.05, z), at(x0, 2.05, z), cell, o * s, (.9, .9, .9))
    for s in (1, -1): K.box(at(-.1, 1.66, s * .74), (.30, .12, .006), (r, UP, o), 'price')
    keep = K.M.layer; K.M.layer = keep.split('.')[0] + '.bulb'; b = at(.2, 1.92, 0); [K.M.quad(b + r * .05 * x + o * .05 * z, b + r * .05 * z - o * .05 * x, b - UP * .07, b - UP * .072, 'lamp', (1, .93, .84), r * (x + z) + o * (z - x)) for x, z in ((1, 0), (0, 1), (-1, 0), (0, -1))]; K.M.layer = keep


def drinks(K, c, r, o):
    """a tin tub of ice and bottles, the crates it came in, an umbrella in the club's colours, a stool, a rag"""
    at = lambda x, y, z: c + r * x + UP * y + o * z; n = 14
    K.box(at(0, .24, 0), (.36, .24, .30), (r, UP, o), 'wood'); K.tube([at(0, .48, 0), at(0, .82, 0)], [.34, .42], 'tin', n); K.ring(at(0, .82, 0), .42, .016, r, o, 'steel', n, 4); [K.q(at(0, .77, 0), at(.4 * math.cos(a), .77, .4 * math.sin(a)), at(.4 * math.cos(a + .449), .77, .4 * math.sin(a + .449)), at(.01, .77, 0), 'ice', UP) for a in np.arange(14) * .4488]
    for i in range(16): a = i * 2.4; q = .33 * math.sqrt((i + .5) / 16); K.bottle(at(q * math.cos(a), .70 + K.r.random() * .04, q * math.sin(a)), ('cola', 'orange', 'glass')[i % 3])
    for y, x in ((0, .85), (.27, .87), (0, 1.32)): K.box(at(x, y + .13, .05), (.22, .13, .17), (r, UP, o), 'crate'); [K.bottle(at(x - .13 + .13 * i, y + .06, -.03 + .16 * j), 'cola') for i in range(3) for j in range(2) if (y, x) != (0, .85)]
    K.tube([at(-.55, 0, -.2), at(-.55, 2.3, -.2)], .022, 'steel'); top = at(-.55, 2.42, -.2)
    for i in range(8): a, b = i * math.pi / 4, (i + 1) * math.pi / 4; p, q = (at(-.55 + 1.15 * math.cos(t), 2.02, -.2 + 1.15 * math.sin(t)) for t in (a, b)); f = lambda x: x + (top - x) * .985; cell = 'red' if i % 2 else 'white'; K.q(p, q, f(q), f(p), cell, UP + norm(p + q - 2 * top) * .4); K.q(p - UP * .13, q - UP * .13, q, p, cell, norm((p + q) / 2 - top), (.9, .9, .9))
    s = at(-.95, 0, .35); K.box(s + UP * .44, (.17, .015, .15), (r, UP, o), 'post'); [K.tube([s + r * a * .16 + o * z, s - r * a * .16 + o * z + UP * .43], .011, 'steel', 4) for a in (-1, 1) for z in (-.14, .14)]


def turnstile(K, c, r, o):
    """a waist-high iron turnstile between its rails: a post, a head, three arms"""
    at = lambda x, y, z: c + r * x + UP * y + o * z
    K.box(at(-.42, .5, 0), (.09, .5, .20), (r, UP, o), 'post'); K.box(at(-.42, 1.03, 0), (.12, .035, .23), (r, UP, o), 'steel'); h = at(-.30, .88, 0); ax = norm(r * .7 + UP * -.3)
    for a in (0, 2.094, 4.189): d = norm(r * .8 * (1 if a == 0 else .15) + UP * (0 if a == 0 else -.6) + o * (0 if a == 0 else math.copysign(.7, 3 - a))); K.tube([h, h + d * .5], .02, 'steel', 6, cap=True)
    for z in (-.62, .62): K.tube([at(.45, 0, z), at(.45, 1.05, z)], .025, 'post')
    for y in (1.05, .55): K.tube([at(.45, y, -.62), at(.45, y, .62)], .022, 'post')


def booth(K, c, r, o):
    """the ticket window: a painted tin hut with a flap held up, a counter, a grille, a list on the wall"""
    at = lambda x, y, z: c + r * x + UP * y + o * z; ax = (r, UP, o); B = (1, 1, 1)
    K.box(at(0, .5, 0), (.75, .5, .55), ax, 'tin', (.72, .78, .88)); K.box(at(0, 2.2, 0), (.75, .16, .55), ax, 'tin', (.72, .78, .88)); K.box(at(0, 2.4, .06), (.88, .035, .72), ax, 'tin', B); [K.box(at(x, 1.52, 0), (.13, .53, .55), ax, 'tin', (.72, .78, .88)) for x in (-.62, .62)]; K.box(at(0, 1.52, -.5), (.5, .53, .03), ax, 'black')
    K.box(at(0, 1.03, .62), (.62, .02, .16), ax, 'wood'); [K.tube([at(x, 1.05, .52), at(x, 2.04, .52)], .008, 'steel', 4) for x in np.linspace(-.42, .42, 8)]; K.q(at(-.5, 2.02, .56), at(.5, 2.02, .56), at(.5, 2.16, 1.0), at(-.5, 2.16, 1.0), 'tin', UP, (.8, .86, .95)); K.box(at(0, 2.58, .5), (.5, .14, .02), ax, 'till'); K.q(at(.5, 1.25, .56), at(.74, 1.25, .56), at(.74, 1.6, .56), at(.5, 1.6, .56), 'news', o); K.box(at(.2, 1.08, .6), (.10, .03, .07), ax, 'red')


def radio(K, c, r, o):
    at = lambda x, y, z: c + r * x + UP * y + o * z; K.box(at(0, .085, 0), (.14, .085, .035), (r, UP, o), 'black', skip=(4,)); K.q(at(-.14, 0, .036), at(.14, 0, .036), at(.14, .17, .036), at(-.14, .17, .036), 'radio', o); K.tube([at(.12, .17, 0), at(.22, .52, -.05)], .004, 'steel', 3); K.tube([at(-.11, .17, 0), at(-.10, .215, 0), at(.10, .215, 0), at(.11, .17, 0)], .008, 'black', 4)


def litter(K, c, r, o, w, d, n=UP): K.q(c - r * w / 2 - o * d / 2, c + r * w / 2 - o * d / 2, c + r * w / 2 + o * d / 2, c - r * w / 2 + o * d / 2, 'litter', n, tuple([.86 + K.r.random() * .14] * 3), (K.r.random() * .4, K.r.random() * .4, min(.6, w / 2.6), min(.6, d / 2.6)))


def street(M, l, gates):
    """round the two gates, in the street model's frame, bay by bay between the piers. The barrow and the tub are built once and
    stood by the game (`put`); returns where, and the places for people: sellers, queues, fathers with a child up"""
    import under
    K = Kit(M); who = {'sellers': [], 'queue': [], 'shoulders': [], 'guard': []}; put = {'cart': [], 'tub': []}; P = l.pt; st = sorted(under.stations(l)); lean = under.U['lean']
    M.layer = 'cart.set'; seeds_cart(K, v3((0, 0, 0)), v3((1, 0, 0)), v3((0, 0, 1))); M.layer = 'tub.set'; drinks(K, v3((0, 0, 0)), v3((1, 0, 0)), v3((0, 0, 1)))
    for g, (gx, gz) in gates.items():
        sg = l.near(gx, gz); i = min(range(len(st)), key=lambda k: abs((st[k] + st[(k + 1) % len(st)]) / 2 - sg)); s = (st[i] + st[i + 1]) / 2; bay = (st[i + 1] - st[i])
        f = lambda t, d: P(s + t, l.at(s + t)[4] + d, .035); X = lambda t: (lambda v: (v3((v[3], 0, -v[2])), v3((v[2], 0, v[3]))))(l.at(s + t)); yaw = lambda o_: round(math.atan2(o_[0], o_[2]), 3); say = lambda k, p, o_: who[k].append([round(float(p[0]), 2), round(float(p[2]), 2), yaw(o_)])
        for k, what in ((1, 'cart'), (-1, 'tub'), (2, 'tub'), (-2, 'cart'), (4, 'cart')):
            t = k * bay; r, o = X(t); q = f(t, 1.95)
            if any(math.hypot(q[0] - v[0], q[2] - v[1]) < 3 for a_ in put.values() for v in a_): continue         # the two gates' rows meet at the corner: one stall a bay
            put[what].append([round(float(q[0]), 2), round(float(q[2]), 2), yaw(o)]); say('sellers', f(t, .95), o)
        M.layer = 'gate.set'; r, o = X(-2.1); booth(K, f(-2.1, -3.2), r, o); say('queue', f(-2.1, -1.7), -o)
        for t in (-.4, .6, 1.6): r, o = X(t); turnstile(K, f(t, -5.0), r, o)
        for i_ in range(12): t = -.4 + i_ % 3; d = -4.0 + (i_ // 3) * 1.05 + K.r.random() * .4; r, o = X(t); say('queue', f(t + K.r.uniform(-.2, .2), d), -o)
        for t, d in ((2.9, 1.2), (-3.6, 2.4), (9.5, 2.9)): say('shoulders', f(t, d), -X(t)[1])
        say('guard', f(2.6, -4.4), X(2.6)[1])
        for i_ in range(34): t = K.r.uniform(-15, 28); d = K.r.uniform(-5, 3.0); r, o = X(t); a = K.r.uniform(0, 3); litter(K, f(t, d) + UP * (.004 + .0006 * i_), norm(r * math.cos(a) + o * math.sin(a)), norm(o * math.cos(a) - r * math.sin(a)), 1.5, 1.5)
        M.layer = 'gate.cloth'                                                                       # sheets tied across the piers' faces on both sides of the way in, flags up on the rim
        for k, cell in ((1, 'b1' if g == '7' else 'b3'), (-1, 'b2' if g == '7' else 'b1')): a, b = (P(s + t, l.at(s + t)[4] + under.face(4.9) + .10, 4.9) for t in (k * bay - bay / 2, k * bay + bay / 2)); K.cloth(a, b, 1.05, cell, X(k * bay)[1], sag=.14, nx=14)
        for i_, t in enumerate((-2, -1, 0, 1, 2)): t *= bay; D = l.at(s + t)[4]; r, o = X(t); K.flag(P(s + t, D + .1, 0) + UP * (__import__('bowl').rim_y(D) + .6), 3.9, 2.1, ('stripes', 'check', 'half')[i_ % 3], r)
    return {'put': put, 'people': who}


def inside(M, G):
    """in the bowl: sheets on the wall at the grass, flags along the rim (not over the visitors' end); on his own steps what
    people brought and what they dropped. Kept off the three stairs, so the way down is clear"""
    K = Kit(M); l = G.l; R = K.r; P = l.pt; rim_y = __import__('bowl').rim_y; M.layer = 'inside.cloth'; cells = ['b1', 'stripes', 'b2', 'check', 'b7', 'half']; n = 0; st = l.L / 34
    for i in range(34):
        s = i * st + 2; x, z, nx, nz, D, F = l.at(s); side = G.side(s); o = -v3((nx, 0, nz)); r = v3((-nz, 0, nx))
        if side != 'south' and not (G.on(s, G.voms) or G.on(s, [G.notch]) or G.on(s, [G.tun])) and i % 2 == 0:
            c = cells[n % 6] if side != 'north' else 'b3'; n += 1; w = 6.0 if c in ('b1', 'b2', 'b3') else 3.0; h = w * .156 if w > 4 else 1.0; a, b = P(s - w / 2, -F - .16, 0), P(s + w / 2, -F - .16, 0); y = 1.16 + h * .45; K.cloth(a + UP * y, b + UP * y, h, c, norm(v3((-nx, 0, -nz))), sag=.05, nx=8)
        if side != 'south' and i % 2: K.flag(P(s, D + .1, 0) + UP * (rim_y(D) + .5), 4.0, 2.3, ('stripes', 'check', 'half')[i % 3], r)
    own = __import__('json').loads((__import__('bowl').HERE.parents[3] / 'lib/life/hood/away/plan.json').read_text())['own']; rows, ris, dep, X, ax = own['rows'], own['riser'], own['depth'], own['x'], own['aisle']; GR = PLAN['own']['y']
    for which in ('family', 'ultras'):
        X0, Z0 = PLAN['own'][which]['at']; W = (lambda x, y, z: v3((X0 + z, GR + y, -x))) if which == 'family' else (lambda x, y, z: v3((-x, GR + y, Z0 - z))); r = W(1, 0, 0) - W(0, 0, 0); f = W(0, 0, -1) - W(0, 0, 0); M.layer = f'{which}.set'; free = lambda x: abs(x) > 1.0 and abs(abs(x) - ax) > 1.1
        for i in range(210 if which == 'ultras' else 190):
            row = int(R.integers(0, rows)); x = R.uniform(-X, X) * (.55 if i % 2 else 1); y = -(row + 1) * ris + .012; z = -(row + .5) * dep; a = R.uniform(-.5, .5); rr, ff = norm(r * math.cos(a) + f * math.sin(a)), norm(f * math.cos(a) - r * math.sin(a)); c = W(x, y, z)
            if i % 2 or not free(x): litter(K, c + UP * .0006 * (i % 9), rr, ff, .9, .72); continue
            k = (i // 2) % 5; q = W(x, y, z + .28)
            if k == 0: K.box(q, (.17, .008, .13), (rr, UP, ff), 'news')
            elif k == 1: radio(K, q, -rr, -ff)
            elif k == 2: K.box(q + UP * .03, (.19, .035, .17), (rr, UP, ff), 'pillow')
            elif k == 3: K.tube([q, q + UP * .20, q + UP * .22, q + UP * .27], [.045, .045, .03, .03], 'red', 8, cap=True); K.box(q + rr * .2 + UP * .05, (.09, .05, .06), (rr, UP, ff), 'news', (.8, .74, .62))
            else: K.bottle(q, 'cola'); K.bottle(q + rr * .12, 'glass'); K.tube([q + rr * -.15, q + rr * -.15 + UP * .16], [.01, .05], 'news', 6)
        if which == 'ultras':
            M.layer = 'ultras.cloth'
            for x in (-14.5, 14.5): K.cloth(W(x + 3.4, 2.7, own['walk'] - .06), W(x - 3.4, 2.7, own['walk'] - .06), 1.05, 'b3', f, sag=.08)
        else: M.layer = 'family.cloth'; [K.cloth(W(x + 1.7, 2.7, own['walk'] - .06), W(x - 1.7, 2.7, own['walk'] - .06), 1.06, 'b7', f, sag=.06) for x in (-13, 13)]


if __name__ == '__main__': sheet(sys.argv[1])
