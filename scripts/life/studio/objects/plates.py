"""LIFE · studio: the number plates of the years, forty on one map: 1024 x 1024, 4 across, 10 down (256 x 102 each, a plate's
own 520 x 110 mm on its lower part is not wasted: every cell holds the plate to its edge). Rows by style:
 0-1 Israel to about 1980, white on black · 2-5 Israel from 1980, black on a sun-bleached pale ground · 6 Israel from 2017, eight
 figures with the band · 7-8 Greece, black on white · 9 Greece from 2004 with the band.
The figures are drawn by a seeded stream: no plate is copied from a car. python3 plates.py <out.png>"""
import random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H, C, N = 1024, 1024, 4, 10; rnd = random.Random(1961); K = 3
font = lambda px: ImageFont.truetype(sys.argv[2] if len(sys.argv) > 2 else __file__.rsplit('/scripts/', 1)[0] + '/lib/og/fonts/heebo-latin-800.ttf', px)
PALE, INK = (206, 192, 158), (24, 23, 22)   # after 1980 the ground of the plate is the pale one years of sun leave
d = lambda n: ''.join(rnd.choice('0123456789') for _ in range(n)); cw, ch = W // C, H // N
im = Image.new('RGB', (W, ch * N), (60, 58, 54)); relief = Image.new('L', (W, ch * N), 128)
for r in range(N):
    for c in range(C):
        if r < 2: bg, fg, t, band = (28, 28, 29), (214, 210, 200), f'{d(3)}-{d(3)}', None
        elif r < 6: bg, fg, t, band = PALE, INK, f'{rnd.randint(10, 98)}-{d(3)}-{rnd.randint(10, 98)}', None
        elif r < 7: bg, fg, t, band = PALE, INK, f'{d(3)}-{d(2)}-{d(3)}', (38, 62, 120)
        elif r < 9: bg, fg, t, band = (212, 209, 200), INK, f"{rnd.choice('ABEHIKMNOPTXYZ')}{rnd.choice('ABEHIKMNOPTXYZ')}{rnd.choice(['', rnd.choice('ABEHIKMNOPTXYZ')])}-{rnd.randint(1000, 9899)}", None
        else: bg, fg, t, band = (212, 209, 200), INK, f"{''.join(rnd.choice('ABEHIKMNOPTXYZ') for _ in range(3))}-{rnd.randint(1000, 9899)}", (38, 62, 120)
        p = Image.new('RGB', (cw * K, ch * K), bg); q = ImageDraw.Draw(p); h = Image.new('L', p.size, 128); j = ImageDraw.Draw(h); x0 = 0
        if band: x0 = int(cw * K * .085); q.rectangle((0, 0, x0, ch * K), fill=band)
        box = (x0 + 14 * K, 17 * K, cw * K - 14 * K, ch * K - 17 * K); big = Image.new('L', (2400, 420), 0); f = font(400); b = f.getbbox(t); big = Image.new('L', (b[2] - b[0], b[3] - b[1]), 0); ImageDraw.Draw(big).text((-b[0], -b[1]), t, fill=255, font=f)
        big = big.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS); p.paste(fg, box[:2], big); h.paste(210, box[:2], big)
        for g, v in ((q, tuple(int(k * .55) for k in bg)), (j, 190)): g.rectangle((0, 0, cw * K - 1, ch * K - 1), outline=v, width=3 * K)
        im.paste(p.resize((cw, ch), Image.LANCZOS), (c * cw, r * ch)); relief.paste(h.resize((cw, ch), Image.LANCZOS), (c * cw, r * ch))
a = np.asarray(im, np.float32); ng = np.random.default_rng(4); dirt = sum(np.asarray(Image.fromarray((ng.random((s, s)) * 255).astype(np.uint8)).resize((W, ch * N), Image.BICUBIC), np.float32) * w for s, w in ((40, .5), (160, .3), (512, .2))) / 255
g = np.clip((dirt - .42) * 1.6, 0, .55)[..., None]; a = a * (1 - g * .55) + np.array([112, 98, 80]) * g * .55
out = Image.new('RGB', (W, H), (90, 84, 74)); out.paste(Image.fromarray(a.clip(0, 255).astype(np.uint8)), (0, 0)); out.save(sys.argv[1])
z = np.asarray(relief.filter(ImageFilter.GaussianBlur(1)), np.float32) / 255; n = np.dstack([-np.gradient(z, axis=1) * 3, np.gradient(z, axis=0) * 3, np.ones_like(z)]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
o = Image.new('RGB', (W, H), (128, 128, 255)); o.paste(Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)), (0, 0)); o.save(sys.argv[1].replace('.png', '-normal.png'))
