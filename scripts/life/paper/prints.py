"""LIFE · the paper films: the faded prints (public/life/paper/*.webp) made from the house's own pictures (public/life/art).
A print is a crop, taken down to grey, lifted in the shadows like old newsprint and screened with a fine dot, so a place reads as
"a photograph somebody cut out" and never as a real, named place. Cut-outs keep their own edge. Run: python3 scripts/life/paper/prints.py"""
from PIL import Image, ImageFilter, ImageOps
import numpy as np, pathlib
SRC, OUT = pathlib.Path('public/life/art'), pathlib.Path('public/life/paper')
# name: (picture, crop as parts of its width and height)
PRINTS = {'kitchen': ('kitchen', (.2, .02, .86, .86)), 'classroom': ('classroom98', (.0, .0, .82, .95)), 'room': ('bedroom', (.3, .04, 1, .96)),
  'hall': ('hallNew', (.2, .0, 1, .9)), 'home': ('homeAdult', (.14, .02, .86, .88)), 'airport': ('portEurope', (.2, .0, 1, .96)),
  'bus': ('busStation', (.0, .1, .72, 1)), 'store': ('storeroom', (.1, .0, .9, .94))}
CUTS = {'passport': 'propPassport', 'basketball': 'propBasketball'}
def faded(im: Image.Image) -> Image.Image:
    g = np.asarray(ImageOps.autocontrast(im.convert('L'), cutoff=1), float) / 255
    h, w = g.shape; y, x = np.mgrid[0:h, 0:w]
    dot = (np.sin((x + y) * np.pi / 2.6) * np.sin((x - y) * np.pi / 2.6)) * .085
    g = np.clip(.13 + g ** .86 * .8 + dot * (1 - abs(g - .5)), 0, 1)[..., None]
    ink, paper = np.array([38, 35, 40.]), np.array([240, 232, 220.])
    return Image.fromarray((ink + (paper - ink) * g).astype('uint8'))
for name, (src, (a, b, c, d)) in PRINTS.items():
    im = Image.open(SRC / f'{src}.webp').convert('RGB'); w, h = im.size
    im = ImageOps.fit(im.crop((int(a * w), int(b * h), int(c * w), int(d * h))), (560, 420), Image.LANCZOS)
    faded(im).save(OUT / f'{name}.webp', quality=58, method=6)
for name, src in CUTS.items():
    im = Image.open(SRC / f'{src}.webp').convert('RGBA'); im = im.crop(im.getchannel('A').getbbox()); im.thumbnail((360, 360), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', quality=74, method=6)
# the open palm of the game's own street (public/life/games/hands.webp), a photograph like the rest: grey, on a paper edge
sheet = Image.open('public/life/games/hands.webp').convert('RGBA'); q = sheet.width / 1024
hand = sheet.crop((0, 0, int(130 * q), int(305 * q))); hand = hand.crop(hand.getchannel('A').getbbox()); hand.thumbnail((420, 640), Image.LANCZOS)
pad = Image.new('RGBA', (hand.width + 28, hand.height + 14)); pad.alpha_composite(hand, (14, 14)); al = pad.getchannel('A')
edge = al.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1)); out = Image.new('RGBA', pad.size, (246, 240, 230, 255)); out.putalpha(edge)
grey = faded(Image.alpha_composite(Image.new('RGBA', pad.size, (128, 128, 128, 255)), pad)).convert('RGBA'); grey.putalpha(al); out.alpha_composite(grey)
out.save(OUT / 'hand.webp', quality=74, method=6)
# the sheet everything lies on: newsprint, crumpled, with the columns of an old page showing through; it repeats without a seam
rng = np.random.default_rng(7); N = 512
def field(cells: int) -> np.ndarray:
    a = rng.random((cells, cells)); big = np.tile(a, (3, 3))
    im = Image.fromarray((big * 255).astype('uint8')).resize((N * 3, N * 3), Image.BICUBIC).crop((N, N, 2 * N, 2 * N)); return np.asarray(im, float) / 255
h = field(4) * .5 + field(9) * .32 + field(21) * .18; ridge = 1 - abs(field(5) - .5) * 2; ridge = np.clip((ridge - .9) * 9, 0, 1)
gx = np.roll(h, -2, 1) - np.roll(h, 2, 1); gy = np.roll(h, -2, 0) - np.roll(h, 2, 0); light = 1 + (gx + gy) * 1.5 + ridge * .035 + (rng.random((N, N)) - .5) * .045
ink = np.zeros((N, N))
for c in range(4):
    x0 = 8 + c * 128
    for row in range(0, N, 8):
        if (row // 8) % 16 in (0, 1): continue
        ink[row:row + 3, x0:x0 + int(112 * (1 if (row // 8) % 5 else .6))] = .085
for x, y, w, hh in ((8, 0, 240, 11), (264, 256, 240, 11)): ink[y:y + hh, x:x + w] = .15
base = np.array([226, 217, 203.]); im = np.clip(base * (light * (1 - ink))[..., None], 0, 255).astype('uint8')
Image.fromarray(im).filter(ImageFilter.GaussianBlur(.5)).save(OUT / 'sheet.webp', quality=62, method=6)
