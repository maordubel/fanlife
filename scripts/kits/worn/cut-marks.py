"""The marks read off the owner's own drawings and the archive's photographs, as printing plates for LIFE's shirts.
A plate is a white mask (printed in the shirt's ink), or the patch itself in its own colours. Boxes are fractions of the picture.
    python3 scripts/kits/worn/cut-marks.py
"""
import os, glob, os
import numpy as np
from PIL import ImageDraw, Image, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
OWN, OUT = R + 'brand/source/kits/hapoel-owner/', R + 'public/club-kits/worn/own/'
os.makedirs(OUT, exist_ok=True)

def cut(name, src, box, how='white', lo=90, hi=185, big=5, clear=False, erase=(), turn=0):
    f = glob.glob(OWN + src + '-*.webp')[0] if src[0] == 's' and len(src) == 3 else R + 'public/' + src
    im = Image.open(f).convert('RGBA'); W, H = im.size
    if turn: im = im.rotate(turn, Image.BICUBIC, center=((box[0] + box[2]) / 2 * W, (box[1] + box[3]) / 2 * H))
    im = im.crop([round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)]); g = Image.new('RGBA', im.size, (0, 0, 0, 255)) if how == 'white' else Image.new('RGBA', im.size, (255, 255, 255, 255)); g.alpha_composite(im)
    k = max(1, min(big, round(620 / im.width))); g = g.resize((g.width * k, g.height * k), Image.LANCZOS); a = np.asarray(g).astype(float)
    if how == 'patch': out = g
    else:
        v = a[..., :3].min(2) if how == 'white' else 255 - a[..., :3].max(2) if how == 'black' else 255 - a[..., 1:3].max(2)
        for e in erase: v = v.copy(); v[round(e[1] * v.shape[0]):round(e[3] * v.shape[0]), round(e[0] * v.shape[1]):round(e[2] * v.shape[1])] = 0
        if clear:
            # a neighbour that reaches in over the edge of the box is not this mark
            q = v > (lo + hi) / 2; seen = np.zeros(q.shape, bool); hh, ww = q.shape
            stack = [(y, x) for y in range(hh) for x in (0, ww - 1) if q[y, x]] + [(y, x) for x in range(ww) for y in (0, hh - 1) if q[y, x]]
            while stack:
                y, x = stack.pop()
                if 0 <= y < hh and 0 <= x < ww and q[y, x] and not seen[y, x]: seen[y, x] = True; stack += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
            seen = np.asarray(Image.fromarray(seen.astype('uint8') * 255).filter(ImageFilter.MaxFilter(2 * k + 1))) > 0; v = np.where(seen, 0, v)
        m = Image.fromarray(np.clip((v - lo) / (hi - lo) * 255, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(k * .45)); m = m.point(lambda p: max(0, min(255, int((p - 64) * 2))))
        out = Image.new('RGBA', m.size, (255, 255, 255, 0)); out.putalpha(m); b = m.point(lambda p: 255 if p > 60 else 0).getbbox(); out = out.crop(b) if b else out
    if out.width > 700: out = out.resize((700, round(out.height * 700 / out.width)), Image.LANCZOS)
    out.save(OUT + name + '.webp', quality=90, method=6); print(name, out.size, round(out.height / out.width, 3))

def at(x0, y0, w, h, *b): return [(b[0] - x0) / w, (b[1] - y0) / h, (b[2] - x0) / w, (b[3] - y0) / h]
A = lambda *b: at(25, 2, 594, 559, *b)
cut('tzur-shamir', 's02', A(215, 203, 450, 336), clear=True); cut('diadora-1991', 's02', A(208, 153, 293, 191))
B = lambda *b: at(646, 2, 640, 558, *b)
cut('worker-patch-1982', 's05', B(846, 121, 913, 207), 'patch')
C = lambda *b: at(1290, 2, 640, 559, *b)
cut('moskowitz', 's06', C(1498, 210, 1718, 360), clear=True); cut('diadora-1996', 's06', C(1470, 152, 1556, 178)); cut('crest-1996', 's06', C(1668, 116, 1732, 203))
D = lambda *b: at(1298, 566, 624, 560, *b)
cut('ata', 's15', D(1492, 768, 1722, 845)); cut('worker-patch-1980', 's15', D(1472, 696, 1521, 758), 'patch')
F = lambda *b: at(19, 1130, 606, 560, *b)
cut('worker-patch-1985', 's17', F(392, 1242, 462, 1312), 'patch')
G = lambda *b: at(652, 1130, 628, 560, *b)
cut('diadora-2002', 's18', G(838, 1268, 926, 1306)); cut('diadora-sleeve-red', 's18', G(708, 1255, 752, 1290), 'red', 90, 170, clear=True)
P = lambda *b: at(1294, 1130, 631, 560, *b)
cut('polgat', 's20', P(1490, 1356, 1725, 1474)); cut('adidas-patch-1986', 's20', P(1485, 1285, 1542, 1341), 'patch')
K = lambda *b: at(2, 8, 640, 549, *b)
cut('club-hotels-panel', 's21', K(196, 246, 451, 466), 'patch'); cut('trefoil-1987', 's21', K(208, 142, 272, 200))
N = lambda *b: at(706, 2, 519, 560, *b)
cut('king', 's25', N(854, 190, 1082, 349)); cut('diadora-1993', 's25', N(840, 142, 925, 168)); cut('diadora-sleeve', 's25', N(724, 204, 772, 254))
Z = lambda *b: at(1349, 2, 522, 560, *b)
cut('suzuki-1995', 's26', Z(1488, 218, 1722, 294), 'red', 70, 165); cut('puma-1995', 's26', Z(1505, 132, 1584, 194), 'red', 70, 165, clear=True)
U = lambda *b: at(62, 566, 519, 560, *b)
cut('new-balance', 's27', U(215, 788, 432, 914), clear=True, erase=[(.8, 0, 1, .09)]); cut('umbro-1994', 's27', U(200, 734, 264, 779)); cut('ball-waves-white', 's27', U(366, 700, 455, 805), clear=True)
T = lambda *b: at(1298, 566, 624, 560, *b)


# the reference photograph of 1988/89
cut('hapoel-1988', 'club-kits/hapoel-tel-aviv/references/fka-1988-89-home.webp', [.612, .13, .728, .31], lo=150, hi=225)
# Panathinaikos, off the archive's photographs
V = 'kits/panathinaikos/fka-%s-home.webp'
def Q(c, r, *b): return at(486 * c + 3, 506 * r + 3, 480, 480, *b)
cut('asics-tiger', V % '1986-87', Q(2, 0, 1150, 166, 1184, 191), 'black', 110, 190)
cut('asics-1991', V % '1991-92', Q(3, 0, 1621, 141, 1653, 161), lo=130, hi=215)
cut('motor-oil', V % '1999-00', Q(3, 1, 1650, 727, 1768, 766), 'patch'); cut('winbank', V % '2000-01', Q(0, 2, 176, 1211, 317, 1251), lo=130, hi=215)
cut('opap-word', V % '2011-12', Q(2, 2, 1128, 1253, 1226, 1284), lo=130, hi=215)
man = Image.open(R + 'public/kits/marks/sponsor-opap.webp').convert('RGBA'); man = man.crop((0, 0, round(man.width * .392), man.height)); q = np.asarray(man).copy(); q[round(man.height * .3):, round(man.width * .94):, 3] = 0; man = Image.fromarray(q); man = man.crop(man.getbbox()); man = man.resize((330, round(330 * man.height / man.width)), Image.LANCZOS)
word = Image.open(OUT + 'opap-word.webp'); word = word.resize((330, round(330 * word.height / word.width)), Image.LANCZOS)
o = Image.new('RGBA', (330, man.height + 24 + word.height), (255, 255, 255, 0)); o.paste(man, (0, 0)); ww = np.asarray(word).copy(); ww[:round(word.height * .1), :, 3] = 0; o.paste(Image.fromarray(ww), (0, man.height + 24)); o.save(OUT + 'opap-2011.webp', quality=92); os.remove(OUT + 'opap-word.webp'); print('opap-2011', o.size)

cut('africa-israel', 'kits/vp-2008-home.webp', [.393, .326, .592, .53], lo=120, hi=200, clear=True); cut('keter-latin', 'kits/vp-2011-home-europe.webp', [.405, .418, .62, .515], lo=100, hi=165, clear=True, turn=-1.4)
cut('fujitsu-2013', 'kits/vp-2014-home.webp', [.405, .377, .598, .497], lo=100, hi=180, clear=True)
cut('kappa-word', 'kits/vp-2014-home.webp', [.322, .299, .422, .336], lo=95, hi=170); cut('macron-word', 'kits/vp-2018-home.webp', [.328, .247, .446, .288], lo=120, hi=200)
cut('macron-man', 'kits/fka-2020-21-home.webp', [.348, .228, .416, .316], lo=120, hi=200)
# the shamrock as it was sewn before the full roundel came back: with ΠΑΟ over it, and in a ring (read off the 1979/80 and 1991/92 shirts)
from PIL import ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
c = np.asarray(Image.open(R + 'public/club-kits/panathinaikos/crest.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS)).astype(float); yy, xx = np.mgrid[:1024, :1024]
leaf = Image.fromarray(np.where(np.hypot(xx - 511.5, yy - 511.5) < 268, np.clip((235 - c[..., 0]) * 1.4, 0, 255), 0).astype('uint8')); leaf = leaf.crop(leaf.getbbox())
def plate(name, n, sz, spots, ring=0):
    m = Image.new('L', (n, n)); t = leaf.resize((round(sz * leaf.width / leaf.height), sz), Image.LANCZOS); m.paste(t, ((n - t.width) // 2, (n - sz) // 2 + round(n * .02)), t); d = ImageDraw.Draw(m)
    for ch, x, y, h in spots: d.text((x * n, y * n), ch, fill=255, font=ImageFont.truetype(F, round(h * n)), anchor='mm')
    if ring: d.ellipse([n * .02, n * .02, n * .98, n * .98], outline=255, width=round(n * ring))
    m = m.crop(m.getbbox()); o = Image.new('RGBA', m.size, (255, 255, 255, 0)); o.putalpha(m); o.save(OUT + name + '.webp', quality=92); print(name, o.size, round(o.height / o.width, 3))
plate('pao-roundel-1979', 480, 250, [('Α', .5, .15, .11), ('Π', .2, .31, .11), ('Ο', .8, .31, .11), ('1908', .5, .88, .075)], .022)
plate('pao-1991', 480, 270, [('Α', .5, .11, .12), ('Π', .19, .26, .12), ('Ο', .81, .26, .12), ('1', .24, .8, .08), ('9', .4, .9, .08), ('0', .6, .9, .08), ('8', .76, .8, .08)])

# the sign alone, without its lettering
def top(name, src, k):
    im = Image.open(OUT + src + '.webp').convert('RGBA'); im = im.crop((0, 0, im.width, round(im.height * k))); im = im.crop(im.getchannel('A').point(lambda p: 255 if p > 60 else 0).getbbox()); im.save(OUT + name + '.webp', quality=92); print(name, im.size)
top('umbro-diamond', 'umbro-1994', .63); top('trefoil-only', 'trefoil-1987', .67)
# BX CITROEN, 1983/84: the photograph is too soft to cut, so the panel is set again as it reads there: green letters out of a white field
W2, H2 = 700, 378; m = Image.new('L', (W2, H2)); d = ImageDraw.Draw(m); d.rounded_rectangle([196, 0, 474, 200], 26, fill=255); d.rounded_rectangle([0, 176, W2 - 1, H2 - 1], 22, fill=255)
def word_(t, box, sx):
    f = ImageFont.truetype(F, 200); b = f.getbbox(t); q = Image.new('L', (b[2] - b[0], b[3] - b[1])); ImageDraw.Draw(q).text((-b[0], -b[1]), t, fill=255, font=f); q = q.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS); m.paste(0, (box[0], box[1]), q)
word_('BX', (238, 28, 432, 160), 1); word_('CITROËN', (24, 196, 676, 356), 1)
d.rounded_rectangle([6, 182, W2 - 7, H2 - 7], 17, outline=0, width=5)
o = Image.new('RGBA', (W2, H2), (255, 255, 255, 0)); o.putalpha(m); o.save(OUT + 'citroen-bx.webp', quality=92)
# VISA, 1982 to 1987: the lettering of the band, in a slanted heavy face
f = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-BoldItalic.ttf', 260); b = f.getbbox('VISA', stroke_width=7); m = Image.new('L', (b[2] - b[0], b[3] - b[1])); ImageDraw.Draw(m).text((-b[0], -b[1]), 'VISA', fill=255, font=f, stroke_width=7, stroke_fill=255); o = Image.new('RGBA', m.size, (255, 255, 255, 0)); o.putalpha(m); o.save(OUT + 'visa.webp', quality=92)

# the double chevron over the name, 1984/85: the same panel, set again from the sharp photograph (public/kits/panathinaikos/fka-1984-85-home.webp)
W2, H2 = 1100, 482; m = Image.new('L', (W2, H2)); d = ImageDraw.Draw(m); d.rounded_rectangle([372, 0, 728, 300], 34, fill=255); d.rounded_rectangle([0, 214, W2 - 1, H2 - 1], 34, fill=255)
for box in ([372, 0, 728, 300], [0, 214, W2 - 1, H2 - 1]): d.rounded_rectangle([box[0] + 14, box[1] + 14, box[2] - 14, box[3] - 14], 24, outline=0, width=6)
d.rectangle([393, 200, 707, 250], fill=255)
for y in (42, 122): d.polygon([(550, y), (652, y + 142), (550, y + 58), (448, y + 142)], fill=0)
word_('CITROËN', (40, 262, 1060, 448), 1)
o = Image.new('RGBA', (W2, H2), (255, 255, 255, 0)); o.putalpha(m); o.save(OUT + 'citroen-1984.webp', quality=92)

def key(name, src, box, how='key', lo=14, hi=34, grow=2.2, hold=False, oval=False):
    """a mark in its own colours: `key` takes away the cloth it is printed on (the colour round the box), `ink` reads print on
    white cloth as ink. `hold` keeps what the mark itself encloses, even in the cloth's colour"""
    im = Image.open(R + 'public/' + src).convert('RGBA'); g = Image.new('RGBA', im.size, (255, 255, 255, 255)); g.alpha_composite(im); W, H = im.size
    g = g.crop([round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)]).convert('RGB'); g = g.resize((round(g.width * grow), round(g.height * grow)), Image.LANCZOS); a = np.asarray(g).astype(float)
    edge = np.concatenate([a[:3].reshape(-1, 3), a[-3:].reshape(-1, 3), a[:, :3].reshape(-1, 3), a[:, -3:].reshape(-1, 3)]); bg = np.median(edge, 0)
    if how == 'ink':
        al = np.clip((bg - a).max(2) / max(bg.max(), 1) * 1.25 - .06, 0, 1); rgb = np.clip((a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .12), 0, 255)
    else:
        import cv2
        L = lambda x: cv2.cvtColor(np.float32(x) / 255, cv2.COLOR_RGB2LAB); d = np.linalg.norm(L(a) - L(bg.reshape(1, 1, 3)), axis=2); al = np.clip((d - lo) / (hi - lo), 0, 1)
        if hold:
            from scipy.ndimage import binary_fill_holes as f
            al = np.where(f(al > .6), 1, al)
        rgb = np.clip((a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .15), 0, 255)
    if oval: y, x = np.mgrid[:al.shape[0], :al.shape[1]]; al = np.where(((x / al.shape[1] - .5) / .5) ** 2 * .82 + (np.maximum(0, y / al.shape[0] - .35) / .65) ** 2 < 1 - .0, al, 0)
    out = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8'), 'RGBA'); b = out.getchannel('A').point(lambda p: 255 if p > 90 else 0).getbbox(); out = out.crop(b)
    if out.width > 620: out = out.resize((620, round(out.height * 620 / out.width)), Image.LANCZOS)
    out.save(OUT + name + '.webp', quality=90, method=6); print(name, out.size, round(out.height / out.width, 3))
PK, OK, CF = 'kits/panathinaikos/fka-', 'kits/olympiacos/fka-', 'club-kits/'
key('stoichima', PK + '2017-18-home.webp', (.297, .285, .685, .425)); key('stoiximan-gr', CF + 'olympiacos/cfs/away-2018-19.webp', (.268, .33, .66, .52), lo=20, hi=40)
key('vodafone-ball', OK + '2008-09-fourth.webp', (.43, .36, .575, .468), hold=True); cut('vodafone-word', OK + '2008-09-third.webp', (.33, .485, .68, .575), clear=True, lo=110, hi=200)
cut('little-shelter', CF + 'panathinaikos/cfs/home-2025-26.webp', (.3, .33, .7, .52), clear=True, lo=110, hi=200)
key('cosmote-globe', PK + '2004-05-away.webp', (.33, .4, .72, .53), 'ink'); key('cosmote-green', PK + '2010-11-away.webp', (.285, .4, .66, .5), 'ink')
key('fiat', OK + '1981-82-away.webp', (.29, .4, .71, .695), hold=True, oval=True);
cut('aspis', OK + '1999-00-home.webp', (.52, .27, .84, .45), 'black', lo=140, hi=215); cut('mobile-phones', OK + '2000-01-home.webp', (.349, .42, .66, .578), 'patch')
cut('phoenix', CF + 'aek-athens/shop/vintagefootballshirts-1994-95-aek-athens-champions-league-home-shirt-s.webp', (.36, .33, .64, .51), lo=110, hi=200); cut('basic', CF + 'aek-athens/shop/vintagefootballshirts-1994-95-aek-athens-champions-league-home-shirt-s.webp', (.34, .25, .43, .31), lo=110, hi=200)
# the lottery's figure on white cloth: the same print with its name in navy
o = np.asarray(Image.open(OUT + 'opap-2011.webp').convert('RGBA')).copy(); o[round(o.shape[0] * .78):, :, :3] = (39, 58, 128); Image.fromarray(o).save(OUT + 'opap-blue.webp', quality=92)
# the same sign in the colours the shirts wear it in
o = np.asarray(Image.open(OUT + 'stoichima.webp').convert('RGBA')).astype(float); v = np.clip((o[..., :3].mean(2) - 70) / 110, 0, 1)[..., None]
def sign(name, ink, rim, rima): q = np.dstack([np.array(ink) * v + np.array(rim) * (1 - v), o[..., 3:] * (v + rima * (1 - v))]); Image.fromarray(np.clip(q, 0, 255).astype('uint8')).save(OUT + name + '.webp', quality=92, method=6); print(name)
sign('stoichima-red', (218, 28, 36), (255, 255, 255), 1); sign('stoichima-white', (255, 255, 255), (255, 255, 255), 0)
def star(name, n=5):
    import math; m = Image.new('L', (200, 200)); ImageDraw.Draw(m).polygon([(100 + (96 if i % 2 == 0 else 40) * math.sin(i * math.pi / 5), 104 - (96 if i % 2 == 0 else 40) * math.cos(i * math.pi / 5)) for i in range(10)], fill=255); o = Image.new('RGBA', m.size, (255, 255, 255, 0)); o.putalpha(m); o.save(OUT + name + '.webp', quality=90)
star('star')
def set_(name, lines, ink=(255, 255, 255), rim=None, face=F, gap=.12, top=None):
    """a name set in type: the lines one under another, each as wide as the widest asks"""
    im = Image.new('RGBA', (900, 900), (0, 0, 0, 0)); d = ImageDraw.Draw(im); y = 40
    if top == 'alpha':
        for w, c in ([(30, rim)] if rim else []) + [(18, ink)]: d.ellipse([325 - (w - 18) / 2, 30 - (w - 18) / 2, 575 + (w - 18) / 2, 280 + (w - 18) / 2], outline=c, width=w); d.line([(385, 235), (450, 75), (515, 235)], fill=c, width=w + 8); d.line([(365, 235), (535, 235)], fill=c, width=w)
        y = 320
    for t, w in lines:
        f = ImageFont.truetype(face, 200); b = f.getbbox(t); f = ImageFont.truetype(face, round(200 * w / (b[2] - b[0]))); b = f.getbbox(t); d.text((450 - w / 2 - b[0], y - b[1]), t, fill=ink, font=f, stroke_width=7 if rim else 0, stroke_fill=rim); y += (b[3] - b[1]) * (1 + gap)
    im = im.crop(im.getchannel('A').getbbox()); im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS); im.save(OUT + name + '.webp', quality=92, method=6); print(name, im.size)
set_('alpha-digital', [('ALPHA', 460), ('DIGITAL', 460)], rim=(20, 20, 20), top='alpha'); set_('alpha-digital-ink', [('ALPHA', 460), ('DIGITAL', 460)], top='alpha')
set_('kino', [('KiNO', 560)], (24, 24, 24), (255, 170, 0), '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf')
t = open(R + 'public/club-kits/marks/lg-aek-period.svg').read().split('fill="#FFFFFF"'); open(OUT + 'lg-grey.svg', 'w').write('fill="#FFFFFF"'.join(t[:-2]) + 'fill="#6d6e71"' + 'fill="#6d6e71"'.join(t[-2:]))
set_('capelli', [('capelli', 560), ('SPORT', 300)], gap=.06)
V = CF + 'aek-athens/shop/vintagefootballshirts-'   # the big print of 1993/94 and of 1994/95, ink alone
def big(name, src, box, test, rubs=()):
    a = np.asarray(Image.open(R + 'public/' + src).convert('RGB').resize((1600, 1600), Image.LANCZOS)).astype(float); H_ = a.shape[0]; a = a[round(box[1] * H_):round(box[3] * H_), round(box[0] * H_):round(box[2] * H_)]
    m = Image.fromarray((np.clip(test(a), 0, 1) * 255).astype('uint8')); o = Image.new('RGBA', m.size, (255, 255, 255, 0)); 
    for q in rubs: m.paste(0, tuple(round((q[i] - box[i % 2]) * H_) for i in range(4)))
    o.putalpha(m); return o
o = big('', V + '1993-94-aek-athens-home-shirt-xl-24331.webp', (.505, .13, .75, .905), lambda a: (150 - a[..., 0]) / 60); d = np.asarray(o).copy(); print(o.size)
def rub(x0, y0, x1, y1): d[round((y0 - .13) * 1600):round((y1 - .13) * 1600), max(0, round((x0 - .505) * 1600)):max(0, round((x1 - .505) * 1600)), 3] = 0
rub(.545, .262, .605, .345); rub(.535, .39, .60, .487); rub(.505, .39, .523, .49)
Image.fromarray(d).save(OUT + 'aek-1993-print.webp', quality=88, method=6)
big('', V + '1994-95-aek-athens-champions-league-home-shirt-s.webp', (.225, .06, .783, .935), lambda a: ((a[..., 0] - a[..., 2]) - 70) / 60, ((.36, 0, .68, .28), (.55, .2, .65, .36))).save(OUT + 'aek-1994-print.webp', quality=88, method=6); print('aek-1994-print')
# the crest of 1997/98 (the owner's picture, public/club-kits/hapoel-tel-aviv/references/owner-1997-98-home.png): the club's own drawing of the ball
# crest, its letters in black, the red worker on his white disc, and the bar with the club's name where the sponsor's stood
def crest98():
    N_ = 1000; a = Image.open(R + 'public/club-kits/hapoel-tel-aviv/crests/keter-red.png').convert('RGBA'); W_, H_ = a.size; k = 640 / W_; a = a.resize((640, round(H_ * k)), Image.LANCZOS); d = np.asarray(a).astype(float).copy(); h = d.shape[0]
    man = np.zeros(d.shape[:2], bool); yy_, xx_ = np.mgrid[:h, :640]; man = (yy_ < h * .285) | ((yy_ < h * .385) & (np.abs(xx_ - 320) < 34))
    red = (d[..., 0] - d[..., 1] > 60) & ~man; d[red, :3] = 18; art = Image.fromarray(d.astype('uint8'))
    im = Image.new('RGBA', (N_, N_ + 200), (0, 0, 0, 0)); g = ImageDraw.Draw(im); cx = N_ / 2
    def hole(r, q, c): g.ellipse([cx - 420 - r, 330 - r, cx + 420 + r, 1170 + r], fill=c); g.ellipse([cx - 165 - r, 60 - r, cx + 165 + r, 390 + r], fill=c)
    hole(0, 0, (255, 255, 255, 255)); hole(-14, 0, (16, 16, 16, 255)); hole(-48, 0, (255, 255, 255, 255))
    g.rectangle([cx - 92, 330, cx + 92, 430], fill=(255, 255, 255, 255))
    m = art.crop((0, 0, 640, round(h * .285))); bb = m.getchannel('A').getbbox(); m = art.crop((bb[0], 0, bb[2], round(h * .37))); 
    body = art.copy(); q = np.asarray(body).copy(); q[man] = 0; body = Image.fromarray(q); body = body.crop(body.getbbox()); body = body.resize((700, round(body.height * 700 / body.width)), Image.LANCZOS); im.alpha_composite(body, (round(cx - 350), 455))
    mm = np.asarray(art).copy(); mm[~man] = 0; mm = Image.fromarray(mm); mm = mm.crop(mm.getbbox()); mm = mm.resize((round(mm.width * 285 / mm.height), 285), Image.LANCZOS); im.alpha_composite(mm, (round(cx - mm.width / 2), 118))
    y0 = 455 + body.height * .47; g.rounded_rectangle([cx - 352, y0 - 66, cx + 352, y0 + 66], 66, fill=(255, 255, 255, 255)); g.rounded_rectangle([cx - 340, y0 - 55, cx + 340, y0 + 55], 55, fill=(16, 16, 16, 255))
    nf = '/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf'; nf = nf if os.path.exists(nf) else F
    f = ImageFont.truetype(nf, 92); t = 'HAPOEL TEL-AVIV'; b = f.getbbox(t); w = Image.new('RGBA', (b[2] - b[0], b[3] - b[1]), (255, 255, 255, 0)); ImageDraw.Draw(w).text((-b[0], -b[1]), t, fill=(255, 255, 255, 255), font=f); w = w.resize((590, 68), Image.LANCZOS); im.alpha_composite(w, (round(cx - 295), round(y0 - 34)))
    f = ImageFont.truetype(nf, 78); g.rounded_rectangle([cx - 88, y0 + 78, cx + 88, y0 + 152], 20, fill=(16, 16, 16, 255)); g.text((cx, y0 + 114), 'F.C.', fill=(255, 255, 255, 255), font=f, anchor='mm')
    im = im.crop(im.getbbox()); im = im.resize((520, round(im.height * 520 / im.width)), Image.LANCZOS); im.save(OUT + 'hapoel-1997.webp', quality=94, method=6); print('hapoel-1997', im.size)
crest98()
Image.new('RGBA', (32, 18), (255, 255, 255, 255)).save(OUT + 'solid.webp')
set_('citizen', [('CITIZEN', 560)], face='/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf')
# Olympiacos' striped shield, 1992/93, cut round by its own outline
o = Image.open(R + 'public' + '/club-kits/olympiacos' + '/shop/vintagefootballshirts-1992-93-olympiakos-umbro-home-shirt-l.webp').convert('RGBA'); W_, H_ = o.size; o = o.crop((round(.578 * W_), round(.322 * H_), round(.682 * W_), round(.45 * H_))).resize((490, 604), Image.LANCZOS)
cut = Image.new('L', o.size, 0); ImageDraw.Draw(cut).polygon([(20, 14), (474, 14), (474, 116), (464, 120), (460, 350), (440, 430), (400, 490), (340, 540), (250, 590), (160, 545), (95, 490), (52, 430), (34, 350), (28, 120), (20, 116)], fill=255)
o.putalpha(cut); o.save(OUT + 'oly-shield.webp', quality=92)
# FIAT without the shirt's folds beside the wreath; Motor Oil without the dark cloth it was cut from; the small Vodafone mark
import numpy as np
from scipy import ndimage
a = np.array(Image.open(OUT + 'fiat.webp').convert('RGBA')); lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 60, iterations=1)); big = 1 + int(np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)))); a[lab != big] = 0
f = Image.fromarray(a); f.crop(f.getbbox()).save(OUT + 'fiat.webp', quality=92)
f = np.array(Image.open(OUT + 'motor-oil.webp').convert('RGBA')).astype(float); f[..., 3] *= np.clip((f[..., :3].max(2) - 90) / 90, 0, 1); Image.fromarray(f.astype('uint8')).save(OUT + 'motor-oil-clear.webp', quality=92)
for n, disc, drop in (('white', (255, 255, 255, 255), (214, 0, 10, 255)), ('red', (214, 0, 10, 255), (255, 255, 255, 255))):
    v = Image.new('RGBA', (400, 400), (0, 0, 0, 0)); d = ImageDraw.Draw(v); d.ellipse((4, 4, 396, 396), fill=disc); d.ellipse((92, 130, 312, 350), fill=drop); d.polygon([(94, 220), (130, 130), (205, 70), (285, 48), (240, 92), (225, 140)], fill=drop); v.resize((200, 200), Image.LANCZOS).save(OUT + f'vodafone-mini-{n}.webp', quality=92)
# Olympiacos' roundel without the four stars of today: the shirts before 2013 carry three, and before 2003 none (the archive's photographs of 1999/00, 2000/01 and 2004/05)
o = Image.open(R + 'public/club-kits/worn/marks/c-1073f5b08b.webp').convert('RGBA'); top = round(o.height - o.width * 1.0); o.crop((0, max(0, top), o.width, o.height)).save(OUT + 'oly-roundel.webp', quality=94)
set_('marfin', [('MARFIN', 560)], face='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf')
