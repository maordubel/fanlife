"""LIFE · the city kit's printed things: shop signs and house numbers (real Hebrew and Greek words) and record sleeves / tins'
labels as abstract prints (no lettering, no badge). PIL only. python3 signs.py <repo root> <out>"""
import sys, random, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import regions as R

ROOT, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
HE = f'{ROOT}/lib/og/fonts/heebo-hebrew-800.ttf'
def greek():
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'):
        if os.path.exists(f): return f
    raise SystemExit('no Greek face')
PX = 640


def sign(i, text, ground, ink):
    w, h = [int(v * PX) for v in R.TRIM[f'sign{i}']]
    im = Image.new('RGB', (w, h), ground); d = ImageDraw.Draw(im); he = any('\u0590' <= c <= '\u05ff' for c in text)
    s = text[::-1] if he else text   # Hebrew is drawn right to left, letter by letter
    size = int(h * (.80 if he else .60))
    while True:   # BASIC layout: no bidi of its own, the reversal above is the only one
        f = ImageFont.truetype(HE if he else greek(), size, layout_engine=ImageFont.Layout.BASIC); b = d.textbbox((0, 0), s, font=f)
        if b[2] - b[0] < w * .86: break
        size -= 4
    d.text(((w - b[2] - b[0]) / 2, (h - b[3] - b[1]) / 2), s, font=f, fill=ink)
    d.rectangle((8, 8, w - 9, h - 9), outline=ink, width=4)
    im.save(f'{OUT}/sign{i}.png')


def number(i, t):
    n = int(R.TRIM[f'num{i}'][0] * PX * 2); im = Image.new('RGB', (n, n), '#27476f'); d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 8, n - 9, n - 9), 16, outline='#e8e6df', width=6); f = ImageFont.truetype(greek(), int(n * .5)); b = d.textbbox((0, 0), t, font=f)
    d.text(((n - b[2] - b[0]) / 2, (n - b[3] - b[1]) / 2), t, font=f, fill='#f1efe8'); im.save(f'{OUT}/num{i}.png')


def prints():
    """64 abstract sleeves on one sheet, 8 x 8"""
    r = random.Random(3); S = 256; sheet = Image.new('RGB', (S * 8, S * 8))
    pal = ['#2b3a55', '#8a2f2c', '#d9c7a0', '#3f5f55', '#1f1f22', '#b86a3a', '#7e8ea0', '#5a4632', '#c9cdd0', '#6b2f4a', '#2f6b78', '#a59a82']
    for k in range(64):
        im = Image.new('RGB', (S, S), r.choice(pal)); d = ImageDraw.Draw(im); a, b = r.sample(pal, 2); t = r.randrange(6)
        if t == 0: d.ellipse((40, 40, 216, 216), fill=a); d.ellipse((96, 96, 160, 160), fill=b)
        elif t == 1: [d.rectangle((0, y, S, y + 18), fill=a if (y // 36) % 2 else b) for y in range(30, 230, 36)]
        elif t == 2: d.polygon([(0, S), (S, S), (S, 70), (120, 150)], fill=a); d.ellipse((150, 30, 210, 90), fill=b)
        elif t == 3:   # a head and shoulders in two tones
            d.rectangle((0, 0, S, S), fill=b); d.ellipse((86, 50, 170, 160), fill=a); d.pieslice((40, 150, 216, 340), 180, 360, fill=a)
        elif t == 4: [d.line((r.randrange(S), 0, r.randrange(S), S), fill=r.choice([a, b]), width=r.randrange(6, 30)) for _ in range(7)]
        else: d.rectangle((20, 20, 236, 170), fill=a); d.rectangle((20, 185, 170, 196), fill=b); d.rectangle((20, 206, 120, 214), fill=b)
        d.rectangle((0, 0, S - 1, S - 1), outline='#d8d2c4', width=3)
        sheet.paste(im.filter(ImageFilter.GaussianBlur(.8)), ((k % 8) * S, (k // 8) * S))
    sheet.save(f'{OUT}/prints.png')


for i, s in enumerate(R.SIGNS): sign(i, *s)
for i, t in enumerate(R.NUMBERS): number(i, t)
prints()
