"""LIFE · the city's real signs, redrawn (rule life-real-signs): each after its photograph or its firm's own mark, in the house's faces.
  python -I paint.py PUBLIC CELLS   (writes PUBLIC/signs.webp, signs-m.webp and the cells' places, CELLS.json)
No photograph is in the picture. Where the original is yellow it is cream here (rule yellow-hapoel-only)."""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/fonts/'); S = 2048
F = {'heb': 'heebo-hebrew-800', 'heb5': 'heebo-hebrew-500', 'lat': 'heebo-latin-800', 'frank': 'frank-ruhl-libre-hebrew-900', 'frankL': 'frank-ruhl-libre-latin-900', 'mir': 'miriam-libre-hebrew-400', 'mirB': 'miriam-libre-hebrew-700', 'kar': 'karantina-hebrew-700', 'cond': 'noto-sans-hebrew-condensed-hebrew-800', 'osw': 'oswald-latin-500', 'arab': 'cairo-arabic-800', 'mirL': 'miriam-libre-latin-700'}
font = lambda k, s: ImageFont.truetype(f'{R}{F[k]}-normal.woff2', s, layout_engine=ImageFont.Layout.BASIC)
CREAM, RED, INK = '#f1ead9', '#b3202a', '#1d1c1b'
atlas = Image.new('RGBA', (S, S), (0, 0, 0, 0)); cells = {}
def word(g, t, x, y, k, s, fill, gap=0, anchor='m', back=True):
    """a word, its letters one by one (Hebrew from its last letter, so it reads from the right); x: its middle"""
    f = font(k, s); t = t[::-1] if any('\u0590' <= c <= '\u05ff' for c in t) and back else t; dots = '·.'; wide = lambda c: s * .42 if c in dots else f.getlength(c); w = sum(wide(c) + gap for c in t) - gap; q = x - w / 2 if anchor == 'm' else x if anchor == 'l' else x - w
    for c in t:
        # (the house's Hebrew faces carry no stop and no middle dot: a small square, as the letters are cut)
        if c in dots: b = y - (s * .3 if c == '·' else s * .06); u = s * .07; g.rectangle((q + s * .21 - u, b - u, q + s * .21 + u, b + u), fill=fill)
        else: g.text((q, y), c, font=f, fill=fill, anchor='ls')
        q += wide(c) + gap
    return w
def cell(n, x, y, w, h, ground=None):
    im = Image.new('RGBA', (w, h), ground or (0, 0, 0, 0)); cells[n] = [x, y, w, h]; return im, ImageDraw.Draw(im)
def put(n, im): atlas.paste(im, tuple(cells[n][:2]))
def lean(im, k): return im.transform(im.size, Image.Transform.AFFINE, (1, k, -k * im.size[1] / 2, 0, 1, 0), Image.Resampling.BICUBIC)
def kissed(g, x, y, k, fill):
    """a pair of lips, the mark they leave"""
    up = [(-1, 0), (-.62, -.34), (-.26, -.52), (0, -.36), (.26, -.52), (.62, -.34), (1, 0), (.5, -.05), (0, .02), (-.5, -.05)]; lo = [(-1, .03), (-.5, .08), (0, .13), (.5, .08), (1, .03), (.66, .4), (.3, .58), (0, .62), (-.3, .58), (-.66, .4)]
    for p in (up, lo): g.polygon([(x + a * k, y + b * k) for a, b in p], fill=fill)

# the French Kiss, Sheerit Israel 31: the name and what it baked are known, the look of its board is ours
im, g = cell('kiss', 0, 0, 1024, 224, CREAM); g.rectangle((0, 0, 1024, 16), fill='#23407a'); g.rectangle((0, 208, 1024, 224), fill=RED)
L = Image.new('RGBA', im.size, (0, 0, 0, 0)); word(ImageDraw.Draw(L), 'הנשיקה הצרפתית', 600, 138, 'frank', 110, RED, 2); im.alpha_composite(lean(L, .1)); kissed(g, 104, 108, 66, RED); word(g, 'מאפייה · בורקס · פיצה', 600, 192, 'heb5', 36, '#23407a', 3); put('kiss', im)
im, g = cell('kissBlade', 0, 1536, 256, 256); g.ellipse((3, 3, 253, 253), fill=RED); g.ellipse((14, 14, 242, 242), fill=CREAM); kissed(g, 128, 96, 62, RED); word(g, 'מאפייה', 128, 192, 'frank', 58, '#23407a'); put('kissBlade', im)

# Home Center: the firm's own mark, the thick house of the first word and the thin second one, its blue roof
im, g = cell('homeCenter', 1024, 0, 768, 224, '#fbfaf7'); O, B = '#f4600d', '#0b5a98'; y0, y1 = 74, 164
g.polygon([(608, 66), (661, 10), (714, 66), (686, 66), (661, 40), (636, 66)], fill=B)
g.rectangle((608, y0, 716, y1), fill=O); g.rectangle((608, y0 + 33, 654, y0 + 43), fill='#fbfaf7'); g.rectangle((654, y0 + 33, 664, y1), fill='#fbfaf7')
g.rectangle((554, y0, 598, y1), fill=O); g.rounded_rectangle((434, y0, 544, y1), 10, fill=O); g.rectangle((470, y0 + 31, 505, y0 + 60), fill='#fbfaf7')
w = 15
g.rounded_rectangle((330, y0, 424, y1 + 2), 26, outline=O, width=w)
g.line([(276, y0 + 7), (300, y0 + 7)], fill=O, width=w); g.rounded_rectangle((250, y0, 315, y1), 16, outline=O, width=w); g.rectangle((250, y0 + w, 300, y1 - w), fill='#fbfaf7'); g.rectangle((250, y0, 272, y0 + w), fill='#fbfaf7')
g.rounded_rectangle((146, y0 - 24, 238, y1 + 2), 26, outline=O, width=w); g.rectangle((140, y0 - 26, 240, y0), fill='#fbfaf7'); g.rectangle((186, y0, 224, y0 + w), fill=O)
g.rounded_rectangle((60, y0, 132, y1 + 40), 20, outline=O, width=w); g.rectangle((56, y0 + w, 132 - w, y1 + 44), fill='#fbfaf7'); g.rectangle((56, y1, 134, y1 + 44), fill='#fbfaf7'); g.rectangle((44, y0, 80, y0 + w), fill=O)
word(g, 'הבית שלכם.הפתרון שלנו.', 382, 210, 'cond', 42, B, 1); put('homeCenter', im)

# Abouelafia, Yefet 7: the green awnings with their white lettering (photograph c. 2011) and the dark board behind them (its third line, in Arabic, cannot be read in the photograph and is left out)
def awning(n, x, y, paint):
    im, g = cell(n, x, y, 1024, 224); g.rectangle((0, 0, 1024, 190), fill='#12705a'); g.rectangle((0, 0, 1024, 20), fill='#e9e8e2')
    for i in range(16): g.pieslice((i * 64, 160, i * 64 + 64, 218), 0, 180, fill='#0f6250')
    g.rectangle((0, 172, 1024, 189), fill='#0f6250'); paint(im); put(n, im)
def hebrew(im):
    L = Image.new('RGBA', im.size, (0, 0, 0, 0)); g = ImageDraw.Draw(L); word(g, 'אבולעפיה', 640, 138, 'frank', 118, '#f4f3ee', -2); word(g, 'מאז', 338, 134, 'frank', 74, '#f4f3ee'); word(g, '1879', 190, 134, 'frankL', 66, '#f4f3ee')
    # the lamed is drawn high, and the ayin's tail runs on under the word
    g.line([(655, 66), (672, 24)], fill='#f4f3ee', width=9); g.arc((520, 88, 690, 166), 25, 150, fill='#f4f3ee', width=8); im.alpha_composite(lean(L, .16))
awning('abuHe', 0, 224, hebrew)
def english(im): word(ImageDraw.Draw(im), 'ABOUELAFIA since 1879', 512, 132, 'frankL', 66, '#f4f3ee', 1)
awning('abuEn', 1024, 224, english)
im, g = cell('abuBoard', 0, 448, 1024, 128, '#2a2320'); word(g, 'מאפית סעיד אבולעפיה ובניו', 770, 82, 'frank', 44, '#d8cdb8'); word(g, 'BAKERY SAID ABOUELAFIA & SONS', 270, 80, 'frankL', 28, '#d8cdb8'); put('abuBoard', im)

# Dr Shakshuka, Beit Eshel 3: the name and the red and green of its doorway are the place's, the board is ours
im, g = cell('shakshuka', 1024, 448, 1024, 224, '#8d2622'); g.rectangle((10, 10, 1014, 214), outline='#2f6a4b', width=12); word(g, 'ד״ר שקשוקה', 600, 156, 'kar', 170, CREAM, 6)
g.ellipse((72, 34, 230, 192), fill='#22201f'); g.rectangle((12, 104, 76, 122), fill='#22201f'); g.ellipse((86, 48, 216, 178), fill='#c8391f')
for a, b in ((126, 90), (178, 104), (140, 144)): g.ellipse((a - 25, b - 21, a + 25, b + 21), fill='#f3ece0'); g.ellipse((a - 10, b - 10, a + 10, b + 10), fill='#e2722a')
put('shakshuka', im)

# Dizengoff Square: Esther's name in iron letters (ours), the hotel's as they stand (photograph 2010), and the Chen's letters with its halls' numbers (photograph 2017)
im, g = cell('esther', 0, 576, 768, 192); word(g, 'אסתר', 384, 164, 'heb', 200, '#9c2a2c', 14); put('esther', im)
im, g = cell('hotelCinema', 0, 768, 1024, 128); word(g, 'HOTEL  CINEMA', 512, 108, 'osw', 118, INK, 14, back=False); put('hotelCinema', im)
im, g = cell('chen', 1024, 1152, 512, 640); c, d = '#ece3d0', '#b9ae98'
def bar(x0, y0, x1, y1):
    g.rectangle((x0, y0, x1, y1), fill=c); g.rectangle((x1 - 16, y0, x1, y1), fill=d)
g.rounded_rectangle((180, 20, 500, 420), 110, fill=c); g.rectangle((180, 20, 300, 420), fill=c); g.rectangle((180, 300, 500, 440), fill=c); g.rounded_rectangle((264, 108, 412, 640), 52, fill=(0, 0, 0, 0)); g.rectangle((264, 108, 330, 640), fill=(0, 0, 0, 0)); g.rectangle((248, 108, 264, 440), fill=d); g.rectangle((484, 130, 500, 440), fill=d)
bar(20, 20, 116, 620); put('chen', im)
im, g = cell('halls', 1536, 1152, 128, 640)
for x in (22, 48, 76, 102): g.line([(x, 0), (x, 640)], fill='#8d8778', width=5)
for i, q in enumerate(('#b3262f', '#cf4b2a', '#26436f', '#2c7048')): word(g, str(i + 1), 64, 140 + i * 160, 'lat', 150, q)
put('halls', im)

# the Mugrabi: the letters over its doors, as cinemas had them there (the hall burned in 1986); the letters are ours
im, g = cell('mugrabi', 1024, 672, 1024, 224); word(g, 'מוגרבי', 512, 176, 'mirB', 210, '#a5282b', 22); put('mugrabi', im)

# the Photo House, Allenby 30: the copper board, its square eye and the two names (photograph 2010)
im, g = cell('photoHouse', 0, 896, 1024, 192, '#a9623c'); g.rectangle((0, 0, 1023, 191), outline='#241a15', width=12)
for y in (52, 142): g.line([(12, y), (1012, y)], fill='#241a15', width=4)
g.rectangle((432, 8, 592, 184), fill='#a9623c', outline='#241a15', width=5); g.rectangle((444, 14, 580, 132), fill='#241a15')
for i in range(4): g.rectangle((456 + i * 13, 24 + i * 11, 568 - i * 13, 122 - i * 11), outline='#a9623c', width=4)
word(g, 'PRIOR', 512, 174, 'mirL', 40, '#241a15'); word(g, 'צלמניה', 800, 126, 'mir', 96, '#241a15', 6); word(g, 'PHOTO HOUSE', 222, 118, 'mirL', 52, '#241a15', 2); put('photoHouse', im)

# Burgeranch: red, the bull in its disc (photograph 2009; the disc and the letters are yellow there and cream here)
def bull(g, x, y, k, q):
    at = lambda l: [(x + a * k, y + b * k) for a, b in l]
    g.polygon(at([(-.72, -.1), (-.5, -.34), (-.1, -.5), (.28, -.42), (.5, -.2), (.62, .02), (.72, .3), (.56, .42), (.4, .34), (.3, .12), (.12, .2), (-.2, .16), (-.42, .2), (-.6, .3), (-.74, .18)]), fill=q)
    for l in ([(-.66, .1), (-.5, .16), (-.62, .44), (-.5, .64), (-.64, .66), (-.8, .44)], [(-.4, .14), (-.22, .14), (-.28, .42), (-.16, .62), (-.3, .64), (-.44, .42)], [(.06, .14), (.26, .1), (.2, .4), (.36, .58), (.22, .62), (.04, .42)]): g.polygon(at(l), fill=q)
    g.line(at([(.44, .1), (.3, .02), (.32, -.12)]), fill=CREAM, width=max(3, int(k * .07))); g.line(at([(.62, .06), (.78, 0), (.8, -.16)]), fill=q, width=max(3, int(k * .08)))
    g.line(at([(-.7, -.08), (-.86, -.3), (-.76, -.56), (-.5, -.6), (-.44, -.74), (-.62, -.8)]), fill=q, width=max(3, int(k * .07)), joint='curve')
im, g = cell('ranchPost', 256, 1536, 256, 448); g.rounded_rectangle((0, 0, 255, 330), 126, fill='#b7222b'); g.rectangle((0, 130, 255, 447), fill='#b7222b'); g.ellipse((14, 14, 242, 262), fill=CREAM); bull(g, 126, 142, 104, '#b7222b'); word(g, 'בורגראנץ׳', 128, 340, 'heb', 50, CREAM); put('ranchPost', im)
im, g = cell('ranch', 0, 1088, 1024, 176, '#b7222b'); g.ellipse((840, 10, 996, 166), fill=CREAM); bull(g, 917, 90, 64, '#b7222b'); word(g, 'בורגראנץ׳', 420, 132, 'heb', 132, CREAM, 3); put('ranch', im)

# Aroma: the black board, the name in white and the espresso bar in red (photograph 2009)
im, g = cell('aroma', 0, 1264, 1024, 176, '#1c1a1a'); word(g, 'ארומה', 762, 130, 'heb', 132, '#f4f1ea', 2); word(g, 'אספרסו בר', 290, 128, 'cond', 116, '#c42a30', 2); put('aroma', im)

# plain paint for the boards' edges and backs, the awnings' sides, the brackets
for i, (n, q) in enumerate((('iron', '#26262a'), ('white', '#e4e0d6'), ('red', '#8f1c24'), ('green', '#0e5c4b'), ('copper', '#5d3521'))): im, g = cell(n, 512 + i * 64, 1536, 64, 64, q); put(n, im)

# a sheet of weather over all of it: a little dirt runs down, nothing is new
import random; rnd = random.Random(7); L = Image.new('L', (S, S), 0); q = ImageDraw.Draw(L)
for _ in range(1500): x, y = rnd.randrange(S), rnd.randrange(S); q.line([(x, y), (x + rnd.randint(-2, 2), y + rnd.randint(10, 70))], fill=rnd.randint(8, 30), width=rnd.choice((1, 1, 2, 3)))
a = atlas.getchannel('A'); atlas = Image.composite(Image.new('RGBA', (S, S), '#4b4238'), atlas, L.filter(ImageFilter.GaussianBlur(1.6)))
# under the letters' edges the colour runs on, so that a small copy of them has no dark rim
rgb = atlas.convert('RGB'); solid = Image.composite(rgb, Image.new('RGB', (S, S)), a.point(lambda v: 255 if v > 200 else 0)); m = a.point(lambda v: 255 if v > 200 else 0); out = Image.new('RGB', (S, S), '#8b8478')
for r in (24, 10, 4, 2):
    import PIL.ImageChops as C; b, k = solid.filter(ImageFilter.BoxBlur(r)), m.filter(ImageFilter.BoxBlur(r)); kk = Image.merge('RGB', (k,) * 3)
    import numpy as np; bb, w = np.asarray(b, float), np.asarray(k, float)[..., None] / 255; ok = (w > .02); out = Image.fromarray(np.where(ok, np.clip(bb / np.maximum(w, .02), 0, 255), np.asarray(out, float)).astype('uint8'))
rgb = Image.composite(rgb, out, m); rgb.putalpha(a)
for n, w, k in (('signs', 2048, 88), ('signs-m', 1024, 86)): rgb.resize((w, w), Image.Resampling.LANCZOS).save(f'{sys.argv[1]}/{n}.webp', quality=k, method=6, exact=True)
json.dump({'size': S, 'cells': cells}, open(sys.argv[2], 'w'), separators=(',', ':')); print({n: os.path.getsize(f'{sys.argv[1]}/{n}.webp') // 1024 for n in ('signs', 'signs-m')})
