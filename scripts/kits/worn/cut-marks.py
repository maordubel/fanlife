"""The marks read off the owner's own drawings and the archive's photographs, as printing plates for LIFE's shirts.
A plate is a white mask (printed in the shirt's ink), or the patch itself in its own colours. Boxes are fractions of the picture.
    python3 scripts/kits/worn/cut-marks.py
"""
import glob, os
import numpy as np
from PIL import Image, ImageFilter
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
