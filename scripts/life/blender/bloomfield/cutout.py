"""python3 cutout.py <out dir>: the two small sheets with alpha (Pillow; all drawn here, no source).
cutout.png, 1024: four sprigs of eucalyptus (lower left), torn posters, the paper left on a wall, the gates' number plates
(the numbers are CLUB_GATES's). No words, no emblem of a real company, no yellow. mesh.png: one metre of wire mesh."""
import sys, math, random, pathlib
from PIL import Image, ImageDraw, ImageFilter
R = random.Random(7); S = 2048; im = Image.new('RGBA', (S, S), (92, 104, 62, 0)); H = S // 2
for i in range(4):                                                                           # a hanging bunch: thin twigs that droop from one point, long narrow leaves turned edge-down off them, air between
    c = Image.new('RGBA', (H, H), (92, 104, 62, 0)); d = ImageDraw.Draw(c)
    for b in range(26):
        lay = b / 25; x, y = H / 2 + R.gauss(0, H * .10), H * R.uniform(.03, .16); a = math.pi / 2 + R.uniform(-1.25, 1.25); n = R.randint(9, 15); st = H * R.uniform(.045, .062)
        for k in range(n):
            a += (math.pi / 2 - a) * .17 + R.gauss(0, .05); x1, y1 = x + math.cos(a) * st, y + math.sin(a) * st
            if not (H * .05 < x1 < H * .95 and y1 < H * .90): break
            d.line((x, y, x1, y1), fill=(118, 96, 70, 255), width=5); x, y = x1, y1
            for e in (-1, 1) if k else ():
                if R.random() < .14: continue
                L = H * R.uniform(.10, .175); q = a + e * R.uniform(.25, .75); q += (math.pi / 2 - q) * .45; w = L * R.uniform(.048, .072); nx, ny = -math.sin(q) * w, math.cos(q) * w; bend = R.uniform(-.16, .16) * L; m = lambda t: (x + math.cos(q) * L * t - math.sin(q) * math.sin(math.pi * t) * bend, y + math.sin(q) * L * t + math.cos(q) * math.sin(math.pi * t) * bend); f = lambda t: math.sin(math.pi * t ** .62)
                g = (.62 + .42 * lay) * R.uniform(.82, 1.14); col = tuple(int(min(255, v * g)) for v in R.choice([(112, 128, 88), (100, 120, 82), (122, 134, 98), (108, 126, 96)])); ts = [j / 9 for j in range(10)]
                d.polygon([(m(t)[0] + nx * f(t), m(t)[1] + ny * f(t)) for t in ts] + [(m(t)[0] - nx * f(t), m(t)[1] - ny * f(t)) for t in reversed(ts)], fill=(*col, 255)); d.line([m(t) for t in ts[1:9]], fill=tuple(int(v * 1.16) for v in col) + (255,), width=2)
    im.paste(c, ((i % 2) * H, (1 - i // 2) * H))
O = pathlib.Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True); A = Image.new('RGBA', (1024, 1024), (128, 60, 50, 0)); A.paste(im.resize((512, 512), Image.LANCZOS), (0, 512))
from PIL import ImageFont
font = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)


def torn(img, bite, n):
    """paper with ragged edges and pieces gone"""
    w, h = img.size; m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m); e = 6; pts = [(e + R.random() * bite, y) for y in range(e, h - e, 7)] + [(x, h - e - R.random() * bite) for x in range(e, w - e, 7)] + [(w - e - R.random() * bite, y) for y in range(h - e, e, -7)] + [(x, e + R.random() * bite) for x in range(w - e, e, -7)]; d.polygon(pts, fill=255)
    for _ in range(n):
        cx, cy, r = R.random() * w, R.random() * h, R.uniform(.05, .16) * w; d.polygon([(cx + math.cos(t * .7) * r * R.uniform(.5, 1.6), cy + math.sin(t * .7) * r * R.uniform(.5, 1.6)) for t in range(9)], fill=0)
    img.putalpha(m); return img


RED, WHITE_, INK = (150, 30, 26), (214, 206, 190), (44, 42, 44)
for col0 in (512, 768):                                                                      # two of the pilasters' faces, papered over for years: whole bills, one over the other, sun-bleached, torn at the corners
  c = Image.new('RGBA', (512, 1024), (0, 0, 0, 0))
  for k in range(34):
    w = R.randint(170, 250); h = int(w * R.uniform(1.3, 1.5)); fade = 1 - (k / 34) * .25 * R.random(); paper = R.choice([(206, 198, 182), (196, 190, 176), (212, 206, 194), (176, 170, 160), (148, 52, 46)]); ink = (62, 58, 58) if paper[1] > 90 else (210, 200, 184); acc = R.choice([(142, 48, 42), (142, 48, 42), (84, 92, 104), ink])
    p = Image.new('RGBA', (w, h), (*tuple(int(v * fade) for v in paper), 255)); d = ImageDraw.Draw(p); kind = R.random(); m_ = w // 12
    if kind < .45: d.rectangle((m_, m_, w - m_, h * .22), fill=acc); d.rectangle((m_, h * .27, w - m_, h * .62), fill=tuple(int(v * .72) for v in paper)); d.ellipse((w * .3, h * .31, w * .7, h * .58), fill=tuple(int(v * .86) for v in paper))
    elif kind < .8: d.rectangle((m_, h * .1, w - m_, h * .3), fill=ink); d.rectangle((m_, h * .34, w * .6, h * .4), fill=acc)
    else: d.rectangle((0, 0, w, h * .5), fill=acc)
    y = h * .67
    while y < h * .93: d.line((m_, y, w - m_ - R.random() * w * .3, y), fill=ink, width=3); y += 11
    from PIL import ImageFilter as IF
    p = p.filter(IF.GaussianBlur(.7)); p = torn(p, 5, 0 if k > 26 else 1).rotate(R.gauss(0, 2.2), expand=True, resample=Image.BICUBIC); c.alpha_composite(p, (int(max(0, min(512 - p.width, (k % 2) * 250 + R.gauss(5, 18)))), int(R.random() * max(1, 1024 - p.height))))
  px = c.load()
  for _ in range(260):                                                                       # strips pulled off, paste and rain left behind
    x, y, L, w = R.random() * 512, R.random() * 1024, R.uniform(10, 90), R.uniform(2, 7); ImageDraw.Draw(c).polygon([(x, y), (x + w, y + 4), (x + w * R.uniform(-1, 2), y + L)], fill=(188, 182, 170, 255) if R.random() < .8 else (0, 0, 0, 0))
  A.paste(c.resize((256, 512), Image.LANCZOS), (col0, 0))
for i, n in enumerate('75'):
    c = Image.new('RGBA', (128, 128), (158, 28, 26, 255)); d = ImageDraw.Draw(c); d.text((64, 62), n, font=font(98), fill=(230, 226, 216), anchor='mm')
    for _ in range(26): x, y, r = R.random() * 128, R.random() * 128, R.uniform(1, 5); d.ellipse((x, y, x + r * 1.6, y + r), fill=R.choice([(120, 84, 74, 255), (176, 172, 160, 255)]))
    A.paste(c.resize((128, 256)), (512 + i * 128, 512))
c = Image.new('RGBA', (512, 512), (90, 84, 76, 0)); d = ImageDraw.Draw(c); d.ellipse((4, 4, 508, 508), fill=(74, 70, 64, 255)); d.ellipse((30, 30, 482, 482), fill=(104, 98, 90, 255))      # a manhole's iron cover
for k in range(-8, 9): d.line((256 + k * 28 - 190, 256 - 190, 256 + k * 28 + 190, 256 + 190), fill=(70, 66, 61, 255), width=7); d.line((256 + k * 28 + 190, 256 - 190, 256 + k * 28 - 190, 256 + 190), fill=(70, 66, 61, 255), width=7)
d.ellipse((4, 4, 508, 508), outline=(60, 56, 52, 255), width=18); m0 = Image.new('L', (512, 512), 0); ImageDraw.Draw(m0).ellipse((4, 4, 508, 508), fill=255); c.putalpha(m0); A.paste(c.resize((256, 256), Image.LANCZOS), (768, 512))
for i in range(4):                                                                           # the supporters' stickers: the club's two colours in bars, worn; no mark and no word
    c = Image.new('RGBA', (256, 384), (222, 215, 200, 255)); d = ImageDraw.Draw(c); r_ = (156, 34, 30, 255)
    if i % 2 == 0: [d.rectangle((16 + k * 48, 16, 40 + k * 48, 368), fill=r_) for k in range(5)]
    else: d.rectangle((14, 14, 242, 190), fill=r_); d.rectangle((14, 300, 242, 370), fill=r_)
    for _ in range(70 + 60 * i): x, y, r = R.random() * 256, R.random() * 384, R.uniform(1, 7); d.ellipse((x, y, x + r * 2, y + r), fill=R.choice([(196, 188, 174, 255), (150, 146, 138, 255)]))
    c = torn(c, 16 + 26 * i, 2 + 3 * i); A.paste(c.resize((128, 192), Image.LANCZOS), (512 + i * 128, 832))
for i, n in enumerate(('1', '2', '4', '8', '10', '11', '13')):                                  # the other gates' plates, in the empty quarter (docs/life/bloomfield-reference.md, "The gates")
    c = Image.new('RGBA', (128, 128), (158, 28, 26, 255)); d = ImageDraw.Draw(c); d.text((64, 62), n, font=font(98 if len(n) == 1 else 74), fill=(230, 226, 216), anchor='mm')
    for _ in range(26): x, y, r = R.random() * 128, R.random() * 128, R.uniform(1, 5); d.ellipse((x, y, x + r * 1.6, y + r), fill=R.choice([(120, 84, 74, 255), (176, 172, 160, 255)]))
    A.paste(c.resize((128, 256)), (i % 4 * 128, i // 4 * 256))
c = Image.new('RGBA', (512, 256), (158, 28, 26, 0)); d = ImageDraw.Draw(c); d.text((256, 124), 'שער', font=font(190), fill=(158, 28, 26, 255), anchor='mm')   # the word beside each number ("gate"), painted on the plate's own white
A.paste(c.resize((128, 256), Image.LANCZOS), (384, 256))
A.save(O / 'cutout.png')
m = Image.new('RGBA', (512, 512), (255, 255, 255, 0)); d = ImageDraw.Draw(m)
for k in range(-9, 19): d.line((k * 512 / 9, 0, k * 512 / 9 + 512, 512), fill=(235, 235, 235, 255), width=6); d.line((k * 512 / 9 + 512, 0, k * 512 / 9, 512), fill=(255, 255, 255, 255), width=6)
m.resize((128, 128), Image.LANCZOS).save(O / 'mesh.png')
