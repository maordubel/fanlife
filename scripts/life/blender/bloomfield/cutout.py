"""python3 cutout.py <out dir>: the two small sheets with alpha (Pillow; all drawn here, no source).
cutout.png, 1024: four sprigs of eucalyptus (lower left), torn posters, the paper left on a wall, the gates' number plates
(the numbers are CLUB_GATES's). No words, no emblem of a real company, no yellow. mesh.png: one metre of wire mesh."""
import sys, math, random, pathlib
from PIL import Image, ImageDraw, ImageFilter
R = random.Random(7); S = 2048; im = Image.new('RGBA', (S, S), (92, 104, 62, 0)); H = S // 2
for i in range(4):
    c = Image.new('RGBA', (H, H), (92, 104, 62, 0)); d = ImageDraw.Draw(c)
    for lay in range(3):
        for b in range(64):
            x = H / 2 + R.gauss(0, H * .24); y = H * .06 + R.random() * H * .74; r = math.hypot(x - H / 2, y - H * .42) / H
            if r > .47: continue
            for k in range(9):
                L = H * R.uniform(.07, .125); a = math.pi / 2 + R.gauss(0, .55); x0, y0 = x + R.gauss(0, 34), y + k * H * .014 - 40; x1, y1 = x0 + math.cos(a) * L, y0 + math.sin(a) * L; w = L * R.uniform(.09, .13); nx, ny = -math.sin(a) * w, math.cos(a) * w; bend = R.uniform(-.12, .12) * L
                if not (6 < min(x0, x1) and max(x0, x1) < H - 6 and 6 < min(y0, y1) and max(y0, y1) < H - 6): continue
                m = lambda t: (x0 + (x1 - x0) * t + math.sin(math.pi * t) * bend * -math.sin(a), y0 + (y1 - y0) * t + math.sin(math.pi * t) * bend * math.cos(a)); f = lambda t: math.sin(math.pi * t ** .7)
                g = (.52 + .24 * lay) * R.uniform(.8, 1.15); col = tuple(int(min(255, v * g)) for v in R.choice([(118, 132, 84), (104, 122, 78), (132, 138, 92), (112, 126, 92)])); ts = [j / 8 for j in range(9)]
                d.polygon([(m(t)[0] + nx * f(t), m(t)[1] + ny * f(t)) for t in ts] + [(m(t)[0] - nx * f(t), m(t)[1] - ny * f(t)) for t in reversed(ts)], fill=(*col, 255)); d.line([m(.05), m(.95)], fill=tuple(int(v * 1.2) for v in col) + (255,), width=2)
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
for col0 in (512, 768):                                                                      # two of the pilasters' faces, papered over for years
  c = Image.new('RGBA', (256, 512), (0, 0, 0, 0))
  for _ in range(170):
    w, h = R.randint(44, 96), R.randint(56, 124); col = R.choice([WHITE_, WHITE_, (190, 186, 176), RED, (86, 104, 128), (136, 150, 164), (168, 160, 146)]); g0 = R.uniform(.75, 1.05); p = Image.new('RGBA', (w, h), (*tuple(int(v * g0) for v in col), 255)); d = ImageDraw.Draw(p); g = R.choice([RED, INK, (60, 86, 120), WHITE_])
    if R.random() < .7: d.rectangle((8, h * .2, w - 10, h * .45), fill=g)
    for k in range(3): d.line((9, h * (.58 + k * .12), w - R.randint(10, 24), h * (.58 + k * .12)), fill=g, width=2)
    p = torn(p, 9, 2).rotate(R.uniform(-7, 7), expand=True); c.alpha_composite(p, (R.randint(0, max(1, 256 - p.width)), R.randint(0, max(1, 512 - p.height))))
  A.paste(c, (col0, 0))
for i, n in enumerate('75'):
    c = Image.new('RGBA', (128, 128), (158, 28, 26, 255)); d = ImageDraw.Draw(c); d.text((64, 62), n, font=font(98), fill=(230, 226, 216), anchor='mm')
    for _ in range(26): x, y, r = R.random() * 128, R.random() * 128, R.uniform(1, 5); d.ellipse((x, y, x + r * 1.6, y + r), fill=R.choice([(120, 84, 74, 255), (176, 172, 160, 255)]))
    A.paste(c.resize((128, 256)), (512 + i * 128, 512))
c = Image.new('RGBA', (512, 512), (90, 84, 76, 0)); d = ImageDraw.Draw(c); d.ellipse((4, 4, 508, 508), fill=(74, 70, 64, 255)); d.ellipse((30, 30, 482, 482), fill=(104, 98, 90, 255))      # a manhole's iron cover
for k in range(-8, 9): d.line((256 + k * 28 - 190, 256 - 190, 256 + k * 28 + 190, 256 + 190), fill=(70, 66, 61, 255), width=7); d.line((256 + k * 28 + 190, 256 - 190, 256 + k * 28 - 190, 256 + 190), fill=(70, 66, 61, 255), width=7)
d.ellipse((4, 4, 508, 508), outline=(60, 56, 52, 255), width=18); m0 = Image.new('L', (512, 512), 0); ImageDraw.Draw(m0).ellipse((4, 4, 508, 508), fill=255); c.putalpha(m0); A.paste(c.resize((256, 256), Image.LANCZOS), (768, 512))
for i in range(4):                                                                           # the supporters' stickers: a red square, a pale ring with a runner's strokes; worn, no word on them
    c = Image.new('RGBA', (256, 384), (226, 220, 206, 255)); d = ImageDraw.Draw(c); d.rectangle((14, 14, 242, 270 if i < 3 else 130), fill=(164, 28, 26, 255)); w = (232, 226, 214, 255)
    if i < 3: d.ellipse((52, 44, 204, 196), outline=w, width=13); d.ellipse((117, 66, 141, 90), fill=w); d.line((128, 92, 122, 134, 96, 172), fill=w, width=13, joint='curve'); d.line((122, 134, 152, 150, 158, 180), fill=w, width=13, joint='curve'); d.line((92, 122, 128, 100, 162, 116), fill=w, width=11, joint='curve'); d.rectangle((60, 222, 196, 236), fill=w); d.rectangle((84, 248, 172, 256), fill=w)
    for _ in range(70 + 60 * i): x, y, r = R.random() * 256, R.random() * 384, R.uniform(1, 7); d.ellipse((x, y, x + r * 2, y + r), fill=R.choice([(196, 188, 174, 255), (150, 146, 138, 255)]))
    c = torn(c, 16 + 26 * i, 2 + 3 * i); A.paste(c.resize((128, 192), Image.LANCZOS), (512 + i * 128, 832))
A.save(O / 'cutout.png')
m = Image.new('RGBA', (512, 512), (255, 255, 255, 0)); d = ImageDraw.Draw(m)
for k in range(-9, 19): d.line((k * 512 / 9, 0, k * 512 / 9 + 512, 512), fill=(235, 235, 235, 255), width=6); d.line((k * 512 / 9 + 512, 0, k * 512 / 9, 512), fill=(255, 255, 255, 255), width=6)
m.resize((128, 128), Image.LANCZOS).save(O / 'mesh.png')
