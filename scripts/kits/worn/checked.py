"""The shirts read by eye: every Hapoel Tel Aviv and Panathinaikos home shirt that has an owner's drawing or a photograph on file,
written as records in metres (lib/kit/worn/record.ts). Writes content/manual/kits-worn/<club>.json, which the builder lets win.
    python3 scripts/kits/worn/catalogue.py && npm run kits:worn   (catalogue.py adds the shirts traced off the archive's drawings)
"""
import json, math, os, random
R = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
OWN, CK, MK = '/club-kits/worn/own/', '/club-kits/', '/club-kits/marks/'
W, K = '#f6f5f2', '#15161a'
from PIL import Image
def own(n):
    im = Image.open(R + 'public' + OWN + n + '.webp'); return OWN + n + '.webp', round(im.height / im.width, 3)
def m(k, f, x, y, w, ink=None, r=None, on=None):
    if f[0] == '@': r = 0  # the archive's own print of this mark: the builder fills in the file and its shape
    elif '/' not in f: f, r = own(f)
    elif r is None:
        if f.endswith('.svg'):
            import re
            t = open(R + 'public' + f).read(); h = re.search(r'<svg[^>]*>', t).group(0); b = re.search(r'viewBox="([^"]+)"', h); v = [float(q) for q in b.group(1).split()] if b else [0, 0] + [float(re.search(r'\b%s="([\d.]+)' % a, h).group(1)) for a in ('width', 'height')]; r = round(v[3] / v[2], 3)
        else: im = Image.open(R + 'public' + f); r = round(im.height / im.width, 3)
    d = {'k': k, 'f': f, 'x': x, 'y': y, 'w': w, 'r': r}
    if ink: d['ink'] = ink
    if on: d['on'] = on
    return d
def curve(c, pts, w0, w1=None, n=14):
    """a cord that swells along a quadratic curve: three points, its width at the start and at the end"""
    w1 = w0 if w1 is None else w1; (ax, ay), (bx, by), (cx, cy) = pts; A, B = [], []
    for i in range(n + 1):
        t = i / n; x = (1 - t) ** 2 * ax + 2 * t * (1 - t) * bx + t * t * cx; y = (1 - t) ** 2 * ay + 2 * t * (1 - t) * by + t * t * cy; dx = 2 * (1 - t) * (bx - ax) + 2 * t * (cx - bx); dy = 2 * (1 - t) * (by - ay) + 2 * t * (cy - by); L = math.hypot(dx, dy) or 1; w = (w0 + (w1 - w0) * t) / 2
        A.append((x - dy / L * w, y + dx / L * w)); B.append((x + dy / L * w, y - dx / L * w))
    return ['polys', c, [round(v, 3) for p in A + B[::-1] for v in p]]
def mix(a, b, k): return '#' + ''.join('%02x' % round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k) for i in (1, 3, 5))
GROW = {'crest': (1.15, .085), 'sponsor': (1.2, .29), 'maker': (1.1, .08)}  # as wide as they measure on the photographs, across a half-metre chest
def rec(ref, base, neck, collar, marks, **o):
    for q in marks:
        if isinstance(q, dict) and q['k'] in GROW and not q.get('on'): k, top = GROW[q['k']]; q['w'] = round(max(q['w'], min(top, q['w'] * k)), 3)
    return {'ref': ref, 'base': base, 'neck': neck, 'collar': collar, 'sleeve': o.pop('sleeve', base), **o, 'marks': marks}

H = {}
S = 'brand/source/kits/hapoel-owner/'
def fka(y): return f'public/kits/fka-{y}-home.webp'
C80, C80K, C54 = CK + 'hapoel-tel-aviv/crests/worker-80s-white.png', CK + 'hapoel-tel-aviv/crests/worker-80s-ink.png', CK + 'hapoel-tel-aviv/crests/worker-white.png'
def lace(c, y=.585):
    'a cord tied at the throat, its ends hanging'
    return [['polys', c, [.002, y, .022, y + .012, .03, y + .004, .02, y - .006, .002, y - .003]], ['polys', c, [.001, y, .013, y - .045, .016, y - .044, .005, y]], ['poly', c, [-.005, y - .005, .005, y - .005, .005, y + .005, -.005, y + .005]]]
C23, C27, KW = CK + 'hapoel-tel-aviv/crests/circle-1923.png', CK + 'hapoel-tel-aviv/crests/circle-1927.png', MK + 'hapoel-1999-crest-white.svg'
def crest(f, w=.066, y=.488, x=.1, ink=None): return m('crest', f, x, y, w, ink)
def sp(f, w, y=.39, ink=None, x=0): return m('sponsor', f, x, y, w, ink)
def mk(f, w, y=.497, x=-.1, ink=None): return m('maker', f, x, y, w, ink)
SW = MK + 'nike-swoosh-white.svg'
r0 = '#cf1020'
for y, i in (('1949-50', 'hta-fka-90673'), ('1951-52', 'hta-fka-90672')): H[i] = rec(fka(y), r0, 'vee', W, [crest(C80, .06)], cuff=[[W, .016]])
H['hta-fka-90671'] = rec(fka('1952-53'), r0, 'polo', W, [crest(C80, .06)], cuff=[[W, .016]])
H['hta-fka-90670'] = rec(fka('1957-58'), r0, 'vee', '#8d0f18', [m('crest', CK + 'hapoel-tel-aviv/crests/worker-hapoel.png', .1, .49, .055)], front=[['bars', W, .072, .072, 0]], arms=[['v', W, 0, .09]], cuff=[[r0, .012], [W, .008]])
H['hta-fka-90669'] = rec(fka('1958-59'), r0, 'crew', W, [crest(C80, .06)], cuff=[[W, .01]])
H['hta-fka-90668'] = rec(fka('1959-60'), r0, 'polo', r0, [crest(C80, .058, .47, .115)], front=[['polys', W, [0, .43, .175, .685, .215, .665, 0, .385]]], back=[], cuff=[[W, .008]])
H['hta-fka-90667'] = rec(fka('1962-63'), r0, 'vee', W, [crest(C80, .06)], cuff=[[W, .01]])
H['hta-fka-90666'] = rec(fka('1965-66'), W, 'vee', r0, [crest(C80, .06, ink=r0)], cuff=[[r0, .016]])
for y, i in (('1974-75', 'hta-fka-90665'), ('1975-76', 'hta-fka-90664')): H[i] = rec(fka(y), W, 'vee', r0, [crest(C80, .055, .49, .145, r0)], front=[['v', r0, 0, .2], ['v', W, -.078, .012], ['v', W, .078, .012]], back=[], cuff=[[W, .008], [r0, .012]])
R1 = '#dc0f1c'
H['hta-fka-70783'] = rec(S + 's15-1980-81', R1, 'polo', R1, [m('crest', 'worker-patch-1980', -.108, .497, .05), sp('ata', .235)], edge=[R1, W, R1, W, R1, W, R1], front=[['v', W, .165, .009], ['v', W, .181, .009], ['v', W, .197, .009], ['v', W, .213, .009]], back=[], cuff=[[R1, .009], [W, .005], [R1, .005], [W, .005], [R1, .005], [W, .005]])
visa = lambda lo, w, ink: m('sponsor', 'visa', 0, lo, w, ink)
band = [['h', '#1c449f', .462, .05], ['h', W, .39, .1], ['h', '#f2ab1f', .325, .032]]
H['hta-fka-24631'] = rec(S + 's05-1982-83', R1, 'vee', '#16255c', [m('crest', 'worker-patch-1982', -.108, .53, .05), mk('trefoil-1987', .05, .53, .108), visa(.39, .2, '#16307f')], front=[['weave', 'bars', .02, -.035]] + band, back=[['weave', 'bars', .02, -.035]], cuff=[['#16255c', .02]])
pins = ['bars', W, .0022, .056, .029]
for i, ref in (('kit-kit-1985-86-home', 's17-1985-86'), ('hta-fka-24628', 's17-1985-86')):
    H[i] = rec(S + ref, R1, 'vee', W, [m('crest', 'worker-patch-1985', .108, .53, .055), visa(.39, .2, '#1c449f')], edge=[W, R1, W], front=[pins] + band, back=[pins], arms=[['bars', W, .0022, .056, 0]], cuff=[[R1, .012], [W, .009], [R1, .007], [W, .009]])
H['kit-kit-1988-89-home'] = rec('public/club-kits/hapoel-tel-aviv/references/fka-1988-89-home.webp', '#dd1424', 'crew', '#dd1424', [mk('trefoil-1987', .042, .508, -.108), crest('hapoel-1988', .052, .505, .108), sp(MK + 'club-hotel-1988.svg', .235, .375)], front=[['bars', '#b80d1b', .0018, .03], ['shoulder', W, .011, .008]])
H['hta-fka-70780'] = rec(S + 's02-1991-92', R1, 'polo', W, [mk('diadora-1991', .07, .5, -.095), crest(C80, .06, .505), sp('tzur-shamir', .22, .385)], sleeve=W, front=[['polys', W, [.06, .74, .28, .68, .235, .59, .175, .585, .205, .53, .135, .592, .1, .65]], ['polys', W, [.3, .52, .155, .485, .185, .46, .3, .44]]], back=[], arms=[['poly', R1, [-.25, .115, .25, .115, .25, .15, 0, .165, -.25, .15]]])
H['kit-kit-1992-93-home'] = rec('public/kits/vp-1993-home.webp', '#e33a30', 'polo', '#e33a30', [mk('puma-1995', .07, .505, -.095, K), crest(C80K, .058, .505), sp(MK + 'suzuki-hebrew-shirt.svg', .215, .41), m('maker', 'puma-1995', 0, .17, .05, K, on='left'), m('maker', 'puma-1995', 0, .17, .05, K, on='right')], front=[['weave', 'diamond', .03, -.05]])
CR = '#f5ecd6'
H['kit-kit-1993-94-home'] = rec(S + 's25-1993-94', R1, 'polo', CR, [mk('diadora-1993', .07, .515, -.098, CR), crest(C80, .062, .515), sp('king', .215, .4, CR), m('maker', 'diadora-sleeve', 0, .1, .045, CR, on='right')], edge=[CR, R1, CR])
ring = [[round(r * math.sin(t), 3), round(.655 - r * math.cos(t), 3)] for r, T in ((.158, [i * math.pi / 2 / 12 for i in range(13)]), (.07, [i * math.pi / 2 / 12 for i in range(12, -1, -1)])) for t in T]
H['hta-fka-24625'] = rec(S + 's27-1994-95', R1, 'polo', R1, [mk('umbro-1994', .055, .455, -.105), crest('ball-waves-white', .066, .45, .115), sp('new-balance', .2, .35), m('maker', 'umbro-1994', 0, .125, .05, on='left'), m('maker', 'umbro-1994', 0, .125, .05, on='right')], front=[['polys', W, [v for p in ring for v in p]]] + lace(W, .56), arms=[['h', W, .068, .042]])
H['hta-fka-24624'] = rec(S + 's26-1995', W, 'polo', '#d3121f', [mk('puma-1995', .07, .505, -.06, '#d3121f'), crest(C80, .062, .505, .1, '#d3121f'), sp('suzuki-1995', .225, .405, '#d3121f'), m('maker', 'puma-1995', 0, .13, .06, '#d3121f', on='left'), m('maker', 'puma-1995', 0, .13, .06, '#d3121f', on='right')], front=[['poly', '#d3121f', [-.29, .515, -.29, .562, -.09, .725, -.06, .7]], ['poly', '#d3121f', [-.27, .455, -.27, .5, -.05, .682, -.03, .64]]], back=[])
chev = [['poly', R1, [-.017, y, 0, y + .016, .017, y, .017, y + .013, 0, y + .029, -.017, y + .013]] for y in [.012 + i * .034 for i in range(7)]]
H['hta-fka-231946'] = rec(S + 's06-1996', R1, 'polo', W, [mk('diadora-1996', .075, .5, -.098), crest('crest-1996', .05, .5), sp('moskowitz', .215, .385)], front=[['shoulder', W, .045, 0, 1]] + lace(W), arms=[['v', W, 0, .05]] + chev)
H['kit-kit-1999-00-home'] = rec('public/club-kits/hapoel-tel-aviv/references/owner-1999-00-home.png', '#c9141f', 'polo', '#c9141f', [mk(SW, .055, .52, -.085), crest(KW, .07, .512), sp(MK + 'keter-1999-hebrew.svg', .225, .39), m('patch', MK + 'hapoel-1999-nike-hem.svg', .085, .065, .06)], front=[['v', K, -.155, .024], ['v', K, .155, .024]], back=[['v', K, -.155, .024], ['v', K, .155, .024]], cuff=[[K, .008], [W, .003], [K, .004], [W, .003], [K, .008]])
H['cof-k-01'] = rec(S + 's18-2002-03', R1, 'polo', W, [mk('diadora-2002', .07, .5, -.098), crest(C80, .062, .505), sp(MK + 'keter-1999-hebrew.svg', .22, .39), m('maker', 'diadora-sleeve-red', 0, .155, .05, R1, on='left'), m('maker', 'diadora-sleeve-red', 0, .155, .05, R1, on='right')], sleeve=W, cuff=[[R1, .075]], front=[['polys', W, [.08, .74, .29, .68, .23, .44, .2, .475, .185, .55, .155, .62]], curve(W, [(.135, .6), (.18, .52), (.183, .36)], .004), curve(W, [(.183, .36), (.182, .2), (.222, 0)], .004)])
H['cof-k-03'] = rec('public/kits/fka-2005-06-home.webp', '#b41029', 'vee', '#b41029', [mk('@maker', .04, .505, -.1), crest(CK + 'hapoel-tel-aviv/crests/keter-red-onred.png', .066, .49), sp(MK + 'subaru-shirt-2006.svg', .21, .385)], front=[['armhole', '#8f0c20', .004]])
umb = 'umbro-diamond'
sub = MK + 'subaru-shirt-2006.svg'
H['cof-k-04'] = rec(S + 's07-2006-07', R1, 'polo', R1, [mk(umb, .06, .505, -.098), crest(KW, .072, .5), sp(sub, .2, .385)], front=[curve(W, [(.1, .705), (.18, .69), (.25, .655)], .004), curve(W, [(.165, .7), (.2, .62), (.19, .43)], .022, .002)], back=[], arms=[['poly', W, [-.1, .19, .1, .19, .02, .215, -.02, .215]]], cuff=[[W, .008]])
H['cof-k-06'] = rec('public/club-kits/hapoel-tel-aviv/cof/isr_hapoel_tel-aviv_1_0809.png', '#e6141f', 'crew', '#e6141f', [mk(umb, .05, .51, -.098), crest(C27, .068, .5), sp(MK + 'umbro-wordmark-2000.svg', .2, .39)], front=[['poly', W, [-.2, .72, -.165, .72, -.18, .6, -.195, .52, -.2, .6]], ['poly', W, [-.3, .61, -.3, .64, -.12, .682, -.13, .672]]], back=[], cuff=[[W, .007]])
H['kit-kit-2009-10-home'] = rec(S + 's13-2009-10', R1, 'crew', W, [crest(C27, .07, .497), sp(sub, .225, .38)], front=[['polys', W, [.285, .39, .235, .31, .222, .2, .245, .07, .24, .2, .252, .29, .285, .33]]], cuff=[[W, .014]])
H['cof-k-08'] = rec('public/kits/fka-2011-12-home.webp', '#b3101b', 'crew', W, [mk('@maker', .05, .505, -.1), crest(C27, .068, .5), sp(MK + 'boney-hatichon-white.svg', .225, .4)], arms=[['weave', 'diamond', .02, .16]], cuff=[[W, .012]])
H['cof-k-10'] = rec('public/club-kits/hapoel-tel-aviv/cof/isr_hapoel_tel-aviv_1_1213.png', '#e6141f', 'polo', W, [mk('@maker', .05, .51, -.1), crest(C27, .068, .5)], front=[['hoops', W, .0025, .05, .04]], arms=[['v', W, 0, .06]], cuff=[[W, .008]])
H['cof-k-12'] = rec('public/kits/fka-2014-15-home.webp', '#c81f2c', 'vee', '#a81522', [mk(umb, .055, .51, -.1), crest(C27, .068, .5), sp(MK + 'fujicom-shirt.svg', .22, .395)], front=[['poly', '#b31a26', [-.3, .75, .19, .75, -.02, .56, -.3, .42]], ['poly', '#e3a3a8', [.3, .27, .3, .262, .13, .09, .085, -.03, .08, -.03, .122, .092]]], back=[])
H['cof-k-14'] = rec('public/kits/fka-2015-16-home.webp', '#e0161b', 'crew', '#e0161b', [mk('@maker', .06, .51, -.1), crest(C23, .068, .5), sp(MK + 'fujitsu-shirt-israel.svg', .19, .39)], sleeve=W, front=[['sides', W, .222]], cuff=[['#e0161b', .006]])
H['cof-k-15'] = rec('public/kits/fka-2016-17-home.webp', '#cf1b18', 'vee', W, [mk(SW, .06, .51, -.1), crest(C23, .068, .5), sp(MK + 'fujicom-shirt.svg', .22, .4), m('patch', MK + 'hapoel-1999-nike-hem.svg', .19, .05, .035)], front=[['shoulder', W, .03, 0, 1]], arms=[['v', W, 0, .075]], cuff=[[W, .01]])
fade = lambda x, w: [['poly', mix('#dd1f22', '#f7dcdc', .92 * (i / 29) ** .8), [x - w / 2, round(.35 - i * .0133, 4), x + w / 2, round(.35 - i * .0133, 4), x + w / 2, round(.336 - i * .0133, 4), x - w / 2, round(.336 - i * .0133, 4)]] for i in range(30)]
H['cof-k-16-v2'] = rec('public/club-kits/hapoel-tel-aviv/cof/isr_hapoel_tel-aviv_1_1617_2.png', '#dd1f22', 'vee', K, [mk(SW, .06, .51, -.1, K), crest(C23, .068, .5), sp(MK + 'fujicom-shirt.svg', .22, .4)], front=[q for x in (-.176, -.088, 0, .088, .176) for q in fade(x, .046)], back=[])
H['cof-k-19'] = rec('public/kits/fka-2018-19-home.webp', '#e8151c', 'crew', W, [mk('@maker', .065, .51, -.1), crest(C23, .068, .5), sp(MK + 'arkia-shirt-home.svg', .16, .385)], front=[['hoops', '#c70f18', .07, .07, .105]])
mac = 'macron-man'
H['cof-k-23'] = rec('public/club-kits/hapoel-tel-aviv/cof/isr_hapoel_tel-aviv_1_1920.png', '#e8202a', 'crew', W, [mk(mac, .042, .505, -.1), crest(C23, .068, .5), sp(MK + 'arkia-shirt-home.svg', .16, .385)], front=[['weave', 'bars', .008, -.07], ['polys', W, [.17, .72, .3, .66, .3, .62, .25, .645]]], back=[['weave', 'bars', .008, -.07]], arms=[['poly', W, [-.03, .16, .03, .16, .03, .235, -.03, .235]]])
rnd = random.Random(7); web = []
for _ in range(34):
    x, y = rnd.uniform(-.2, .2), rnd.uniform(.565, .7); a = rnd.uniform(0, math.pi); L = rnd.uniform(.03, .07); dx, dy = math.cos(a) * L, math.sin(a) * L * .6; web.append(['poly', '#e8718c', [round(v, 3) for v in (x - dx, y - dy, x + dx, y + dy, x + dx + .0015, y + dy - .0025, x - dx + .0015, y - dy - .0025)]])
H['cof-k-24'] = rec('public/kits/fka-2020-21-home.webp', '#d3123f', 'crew', '#a80d30', [mk(mac, .042, .505, -.1), crest(C23, .068, .495), sp(MK + 'hachshara-shirt-white.svg', .24, .395)], front=web, back=[])
sl = [['polys', W, [x - .036, y, x + .036, y - .03, x + .036, y - .03 + h, x - .036, y + h]] for x in (.088, .235) for y, h in [(.345 - i * .034, .022 - i * .0022) for i in range(9)]]
H['photo-k-02'] = rec('public/club-kits/hapoel-tel-aviv (photo-k-02)', '#b41318', 'vee', '#b41318', [mk(mac, .042, .505, -.088, '#b41318'), crest(C23, .064, .5, .088), sp(MK + 'hachshara-shirt-white.svg', .24, .4)], front=[['polys', W, [.052, .74, .124, .74, .124, .36, .052, .39]], ['polys', W, [.199, .74, .3, .74, .3, .36, .199, .39]], ['h', '#b41318', .4, .068]] + sl, back=[])
H['cof-k-27'] = rec('public/kits/fka-2022-23-home.webp', '#b00c36', 'vee', W, [mk('@maker', .05, .515, -.1), crest(C23, .064, .505), sp(MK + 'hachshara-shirt-white.svg', .24, .4)], cuff=[[W, .005]])
H['cof-k-28-v2'] = rec('public/club-kits/hapoel-tel-aviv/cof/isr_hapoel_tel-aviv_1_2223_2.png', '#ea1a24', 'vee', '#ea1a24', [mk('@maker', .05, .515, -.1), crest(C23, .064, .505), sp(MK + 'hachshara-shirt-white.svg', .24, .4)], front=[['shoulder', W, .007, .007], ['polys', W, [.3, .5, .2, .47, .225, .4, .3, .3]]], back=[['shoulder', W, .007, .007]])
def chevs(c, y0, y1, s=.055, w=.006):
    out, r, y = [], 0, y0
    while y < y1:
        for i in range(-5, 6):
            x = i * s * 2 + 0; out.append(['poly', c, [round(v, 3) for v in (x - s, y - s * .55, x, y, x + s, y - s * .55, x + s, y - s * .55 + w, x, y + w, x - s, y - s * .55 + w)]])
        y += s * .62; r += 1
    return out
H['photo-k-05'] = rec('public/club-kits/hapoel-tel-aviv (photo-k-05)', '#cc2527', 'vee', '#b51d20', [mk('@maker', .05, .515, -.1), crest(C23, .064, .505), sp(MK + 'hachshara-shirt-white.svg', .24, .4)], front=[['shoulder', W, .006, .006]] + chevs('#a3181b', .02, .3), back=[['shoulder', W, .006, .006]])
H['hta-fka-274751'] = rec('public/kits/fka-2024-25-home.webp', '#c5101b', 'crew', '#c5101b', [mk(SW, .058, .515, -.1), crest(C23, .07, .495)], edge=[W], front=chevs('#ae0c16', .02, .66, .045, .007) + [['poly', W, [.225, -.03, .3, -.03, .3, .4, .25, .4, .235, .2]]], back=[])
def camo(c, seed, n):
    q = random.Random(seed); out = []
    for _ in range(n):
        x, y, a0, L = q.uniform(-.28, .28), q.uniform(0, .7), q.uniform(-.9, .9), q.uniform(.02, .06); pts = []
        for i in range(9): t = i / 9 * math.tau; r = L * q.uniform(.5, 1.15); u, v = math.cos(t) * r, math.sin(t) * r * .42; pts += [round(x + u * math.cos(a0) - v * math.sin(a0), 3), round(y + u * math.sin(a0) + v * math.cos(a0), 3)]
        out.append(['poly', c, pts])
    return out
H['cof-k-31'] = rec('public/kits/fka-2025-26-home.webp', '#b81d2c', 'crew', '#b81d2c', [mk(SW, .058, .515, -.1), crest(C23, .064, .5), sp('/kits/marks/sponsor-ibi.svg', .2, .385)], front=camo('#8c1220', 3, 70) + camo('#d2394a', 5, 26), arms=camo('#8c1220', 9, 40))
H['hta-fka-496705'] = rec('public/kits/fka-2026-27-home.webp', '#bb1c2c', 'crew', W, [mk(SW, .058, .515, -.1), crest(C23, .064, .5), sp('/kits/marks/sponsor-ibi.svg', .21, .385)], cuff=[[W, .012]])
# the shirts themselves, photographed (public/kits/vp-<the year the season ended>)
def vp(n): return f'public/kits/vp-{n}.webp'
KH, both = MK + 'keter-1999-hebrew.svg', ('left', 'right')
under = lambda x, lo=-.03: [['poly', W, [s * x, lo, s * .27, lo, s * .27, .27, s * x, .27]] for s in (1, -1)]
H['hta-fka-24616'] = rec(vp('2001-home'), '#dc1310', 'polo', K, [mk('diadora-2002', .07, .5, -.09), crest(KW, .068, .5, .095), sp(KH, .215, .385)] + [m('maker', 'diadora-sleeve-red', 0, .045, .045, '#b00f1d', on=o) for o in both], edge=[W, K, K, K], front=[['shoulder', W, .035, 0, 1], ['h', W, .582, .005], ['h', K, .576, .007]], back=[['shoulder', W, .035, 0, 1]], arms=[['v', W, 0, .085], ['v', W, .118, .005], ['v', K, .125, .008], ['v', W, -.118, .005], ['v', K, -.125, .008], ['poly', K, [-.0425, .01, .0425, .01, .0425, .032, -.0425, .032]]])
H['hta-fka-231945'] = rec(vp('2002-home'), '#dd0f18', 'crew', '#b30d17', [mk('diadora-2002', .07, .515, -.095), crest(KW, .068, .515), sp(KH, .21, .37)] + [m('maker', 'diadora-sleeve', 0, .1, .05, W, on=o) for o in both], front=[['h', W, .466, .004]], back=[], arms=under(.13))
H['hta-fka-24607'] = rec(vp('2008-home'), '#cf1420', 'polo', '#cf1420', [mk(umb, .066, .505, -.093), crest(KW, .07, .5), sp('africa-israel', .165, .335)], front=[['polys', W, [.09, .568, .206, .548, .21, .492, .186, .515, .182, .536]], ['polys', K, [.198, .478, .186, .465, .181, .35]]], back=[], cuff=[[W, .004]])
H['hta-fka-24606'] = rec(vp('2008-away'), W, 'polo', W, [mk(umb, .066, .505, -.093, '#c8102e'), crest(CK + 'hapoel-tel-aviv/crests/keter-red.png', .07, .5), sp('africa-israel', .165, .335, K)], front=[['polys', '#c8102e', [.15, .552, .206, .54, .21, .492, .19, .515, .182, .536]], ['polys', K, [.198, .478, .186, .465, .181, .35]]], back=[])
H['hta-fka-20115'] = rec(vp('2011-home-europe') + ' (the European shirt)', '#d5201c', 'vee', W, [mk(umb, .058, .5, -.1), crest(C27, .066, .505), sp('keter-latin', .172, .37)], edge=[W, '#d5201c', W], front=[['hoops', '#c41a18', .038, .077, .02], ['hoops', '#f0a79c', .002, .077, .04], ['polys', W, [.3, .49, .23, .46, .19, .42, .172, .36, .17, .28, .185, .21, .215, .19, .204, .28, .208, .35, .23, .4, .3, .43]]], back=[], cuff=[[W, .008], ['#d5201c', .005], [W, .006]])
H['hta-fka-90663'] = rec(vp('2014-home'), '#d3101a', 'crew', '#d3101a', [mk('kappa-word', .08, .505, -.12), crest(C27, .068, .5, .11), sp('fujitsu-2013', .165, .385)] + [m('maker', MK + 'maker-kappa-omini.png', 0, .17, .05, W, on=o) for o in both], front=[['polys', W, [.155, .588, .222, .602, .222, .555]], ['poly', W, [-.03, .63, .03, .63, 0, .562]]], back=[], cuff=[[W, .014]])
H['hta-fka-90662'] = rec(vp('2018-home'), '#c0132a', 'crew', W, [mk('macron-word', .1, .52, -.1), crest(C23, .068, .5), sp(MK + 'arkia-shirt-home.svg', .2, .36)] + [m('maker', 'macron-man', 0, .17, .055, W, on=o) for o in both], front=[['weave', 'bars', .008, -.05], ['sides', W, .232], ['poly', W, [.07, .715, .15, .665, .08, .63]]], back=[['weave', 'bars', .008, -.05], ['sides', W, .232]], arms=under(.14), cuff=[['#c0132a', .008]])
kt = sp(KH, .225, .39)
PART = {'hta-fka-24613': [mk('@maker', .05, .5), crest(CK + 'hapoel-tel-aviv/crests/keter-red-patch.png', .066, .49), kt],
        'cof-k-29': [mk('@maker', .05, .515), crest(C23, .064, .505), '@sponsor'], 'cof-k-30': [mk('@maker', .05, .515), crest(C23, .064, .505), '@sponsor'],
        'kit-kit-1978-79-home': [crest(C80, .06), sp('ata', .235)], 'kit-kit-1984-85-home': [mk('trefoil-1987', .045, .505), crest(C80, .06), '@sponsor']}

# drawn by the owner for seasons the archive has no card of: the drawing is the card
def add(i, season, slot, src, maker, sponsor, design, **o): H[i] = {'add': {'season': season, 'slot': slot, 'maker': maker, 'sponsor': sponsor, 'design': design, 'svg': f'/club-kits/hapoel-tel-aviv/art/{i}.webp'}, **rec(S + src, **o)}; Image.open(__import__('glob').glob(R + S + src + '*.webp')[0]).save(R + f'public/club-kits/hapoel-tel-aviv/art/{i}.webp', quality=88, method=6)
add('own-1971-72', '1971/72', 'home', 's24-1971-72', None, None, 'plain', base='#d21a14', neck='crew', collar='#efe6d6', cuff=[['#efe6d6', .02]], marks=[crest('hapoel-1988', .056, .5, .11, K)])
LB, DB = '#8fb0f2', '#13255a'
add('own-1981-82', '1981/82', 'away', 's12-1981-82', 'adidas', 'VISA', 'raglan', base=LB, neck='crew', collar=DB, sleeve=DB, cuff=[[DB, .006], [LB, .003]], marks=[crest('hapoel-1988', .046, .52, .105, DB), visa(.39, .2, DB)], front=[['polys', DB, [.09, .74, .3, .74, .3, .43, .205, .47]], ['shoulder', LB, .007, .007], ['h', DB, .455, .032], ['h', W, .39, .098], ['h', '#f47a20', .325, .032]])
add('own-1987-88', '1987/88', 'home', 's21-1987-88', 'adidas', 'Club Hotels', 'plain', base=R1, neck='vee', collar=W, cuff=[[W, .014]], marks=[mk('trefoil-1987', .048, .52, -.095), crest(C80, .062, .515, .08), sp('club-hotels-panel', .215, .33)], front=[['polys', W, [.135, .74, .215, .74, .235, .56, .2, .43, .185, .455, .165, .5]], curve(R1, [(.172, .73), (.195, .6), (.186, .47)], .003), curve(R1, [(-.172, .73), (-.195, .6), (-.186, .47)], .003)], back=[])
add('own-1987-polgat', '1987', 'home', 's20-1987', 'adidas', 'Polgat', 'plain', base=R1, neck='vee', collar=K, cuff=[[R1, .012], [K, .018]], marks=[mk('adidas-patch-1986', .046, .505, -.1), crest(C80, .062, .505), sp('polgat', .19, .385)])
half = [['poly', W, [round(x, 4), -.03, round(x + .0045, 4), -.03, round(x + .0045, 4), .76, round(x, 4), .76]] for x in [i * .0095 for i in range(33)]]
add('own-1988-89', '1988/89', 'home', 's11-1988-89', 'adidas', None, 'halves', base='#e31b1b', neck='vee', collar=W, edge=[W, '#e31b1b', W], marks=[mk('trefoil-1987', .05, .505, -.1, K), crest(C80K, .066, .505)], front=half, back=[])

P = {}
B = 'public/kits/panathinaikos/fka-%s-home.webp'
LF, RB, INT, AD = CK + 'panathinaikos/marks/shamrock-from-crest.svg', CK + 'panathinaikos/crests/roundel-black.png', CK + 'panathinaikos/marks/interamerican-1995.png', MK + 'adidas-wordmark-white.svg'
RG = CK + 'panathinaikos/crest.png'
def leaf(x=.1, y=.5, w=.06, ink=W): return m('crest', LF, x, y, w, ink)
P['fka-k-379958'] = rec(B % '1933-34', '#0f8a4c', 'polo', '#0f8a4c', [leaf(.07, .40, .12)], front=[['h', W, y, h] for y, h in ((.05, .008), (.075, .03), (.12, .008), (.17, .008), (.2, .03), (.245, .008), (.3, .008), (.33, .034), (.375, .008), (.435, .01), (.47, .034), (.515, .01), (.57, .01), (.6, .03), (.645, .01))] + lace(W), arms=[['h', W, .15, .02], ['h', W, .185, .008]])
P['fka-k-322952'] = rec(B % '1957-58' + ' (sepia: the green is the club\'s)', '#0c6b3d', 'polo', W, [leaf(.095, .5, .075)], sleeve=W)
P['fka-k-208371'] = rec(B % '1969-70', '#0a7f52', 'crew', W, [leaf(.1, .5, .07)], cuff=[[W, .018]])
P['fka-k-214563'] = rec(B % '1970-71', '#23662b', 'crew', W, [leaf(.1, .5, .06)], cuff=[[W, .006]])
P['fka-k-459867'] = rec(B % '1971-72', '#1c5a41', 'crew', '#dfe3dc', [leaf(.095, .49, .065)])
P['fka-k-140744'] = rec(B % '1976-77', '#0d6a33', 'crew', W, [leaf(.09, .46, .085)])
P['fka-k-459865'] = rec(B % '1979-80', '#14934f', 'crew', W, [mk('trefoil-only', .035, .505, -.1), crest('pao-roundel-1979', .062, .495)], front=[['shoulder', W, .011, .009], ['fade', '#14934f', '#0b5a30', .33, .02], ['shoulder', W, .011, .009]])
P['fka-k-140741'] = rec(B % '1981-82', '#155638', 'polo', W, ['@maker', crest('pao-roundel-1979', .066, .49)])
P['fka-k-140735'] = rec(B % '1982-83', '#1f8a5a', 'polo', W, [mk('asics-tiger', .055, .505, -.1, W), crest('pao-roundel-1979', .07, .495)], arms=[['v', W, 0, .05]], cuff=[[W, .02]], front=[['shoulder', W, .045, 0, 1]])
P['fka-k-140742'] = rec(B % '1983-84', '#0f4c35', 'polo', W, [crest('pao-roundel-1979', .066, .478, -.115), mk('asics-tiger', .052, .478, .115, W), sp('citroen-bx', .27, .4)], edge=[W, '#0f4c35', W, '#0f4c35'], sleeve=W, front=[['poly', W, [-.32, .535, .32, .535, .32, .78, -.32, .78]]])
P['fka-k-140757'] = rec(B % '1984-85', '#137a52', 'vee', W, [mk('asics-tiger', .055, .505, -.105, W), crest('pao-roundel-1979', .066, .5), sp('citroen-1984', .22, .385)], front=[['weave', 'bars', .036, .1], ['shoulder', W, .007, .007]], back=[['weave', 'bars', .036, .1], ['shoulder', W, .007, .007]])
P['fka-k-140778'] = rec(B % '1986-87', '#0c5232', 'polo', '#0c5232', [mk('asics-tiger', .055, .487, -.105, '#0c5232'), m('crest', 'pao-1991', .105, .5, .06, '#0c5232'), sp(INT, .26, .385, W)], front=[['poly', W, [-.32, .445, .32, .445, .32, .78, -.32, .78]], ['h', W, .362, .006]], arms=[['poly', W, [-.3, .14, .3, .14, .3, .26, -.3, .26]]], back=[['poly', W, [-.32, .445, .32, .445, .32, .78, -.32, .78]]])
P['fka-k-140752'] = rec(B % '1987-88', '#188a58', 'vee', W, [mk('asics-tiger', .055, .505, -.105, W), crest('pao-1991', .06, .5), sp(INT, .26, .395, W)], edge=[W, '#188a58', W], front=[['weave', 'diamond', .024, .09]], cuff=[[W, .007], ['#188a58', .005], [W, .007]])
dash = [['poly', '#bfe0d3', [round(v, 3) for v in (x, y, x + .004, y, x + .009, y + .016, x + .005, y + .016)]] for r, y in enumerate([.02 + i * .052 for i in range(13)]) for x in [-.26 + (r % 2) * .03 + i * .06 for i in range(9)]]
P['fka-k-420754'] = rec(B % '1988-89', '#11805a', 'polo', W, [mk('asics-tiger', .055, .505, -.105, W), crest('pao-1991', .06, .5), sp(INT, .26, .395, W)], front=dash, cuff=[[W, .008], ['#11805a', .005], [W, .008]])
P['fka-k-140731'] = rec(B % '1989-90', '#0c9a68', 'vee', W, [mk('asics-tiger', .055, .505, -.105, W), crest('pao-1991', .062, .5), sp(INT, .27, .395, W)], edge=[W, '#0c9a68', W], cuff=[[W, .007], ['#0c9a68', .005], [W, .007]])
NV = '#14213f'
P['fka-k-55661'] = rec(B % '1991-92', '#0f8a55', 'vee', W, [mk('asics-1991', .05, .505, -.1), crest('pao-1991', .06, .5), sp(INT, .26, .405, W)], edge=[W, '#0f3d2c', W], front=[['weave', 'hoops', .02, -.04], ['sides', W, .245, .3]], back=[], cuff=[[W, .007], ['#0f3d2c', .006], [W, .007]])
P['fka-k-140761'] = rec(B % '1992-93', '#12a56c', 'vee', W, [mk('asics-1991', .05, .505, -.1), crest('pao-1991', .06, .5), sp(INT, .26, .405, W)], edge=[W, NV, W], cuff=[[NV, .008], [W, .006], [NV, .006]])
P['fka-k-55660'] = rec(B % '1993-94' + ' (the cloth between the white stripes)', '#128054', 'polo', '#128054', [mk('@maker', .045, .5, -.1, '#128054'), '@crest', sp(INT, .27, .43, K)], front=[['v', W, -.14, .14], ['v', W, .14, .14]])
P['photo-k-01'] = rec('public/club-kits/panathinaikos (photo-k-01)', '#0a6a4b', 'vee', W, [m('maker', AD, 0, .515, .06, W), crest(RB, .062, .462, 0), sp(INT, .27, .392, W)], edge=[W, '#0a6a4b', W, '#0a6a4b', W], front=[['fade', '#0a6a4b', '#064a45', .4, 0], ['polys', W, [.115, .74, .2, .72, .235, .56, .205, .4, .185, .4, .19, .54]]], back=[['fade', '#0a6a4b', '#064a45', .4, 0]], arms=[['h', W, .165, .012], ['h', W, .185, .012], ['h', W, .205, .012]], cuff=[[W, .016]])
P['fka-k-22905'] = rec(B % '1997-98', '#0f8c5a', 'polo', W, [m('maker', AD, .01, .515, .066, W), crest(RB, .06, .462, .01), sp(INT, .25, .395, W, .022)], edge=[W, '#0f8c5a', W, '#0f8c5a', W], front=[['weave', 'bars', .006, -.05], ['v', W, -.165, .034], ['v', NV, -.13, .034], ['shoulder', W, .009, .008]], back=[['weave', 'bars', .006, -.05], ['shoulder', W, .009, .008]], cuff=[[W, .008], ['#0f8c5a', .004], [W, .004], ['#0f8c5a', .004], [W, .004]])
P['fka-k-55653'] = rec(B % '1998-99', '#12905a', 'vee', NV, [crest(RB, .068, .5, .115)], edge=[NV, NV, W], front=[['poly', W, [-.055, .74, .055, .74, .03, -.03, -.03, -.03]], ['armhole', W, .006], ['shoulder', W, .008, 0, 1]], back=[['shoulder', W, .008, 0, 1]], arms=[['v', W, -.05, .009], ['v', W, .05, .009]])
P['photo-k-02'] = rec(B % '1999-00', '#0c6e3c', 'polo', W, [mk('@maker', .045, .515, -.1), crest(RB, .064, .515), sp('motor-oil', .23, .4)], edge=[W, K, W, K], front=[['h', '#0f1a24', .4, .095], ['h', '#0f1a24', .458, .006], ['h', '#0f1a24', .342, .006], ['shoulder', W, .008, .008]], arms=[['h', '#0f1a24', .1, .075], ['h', '#0f1a24', .15, .005], ['h', '#0f1a24', .05, .005]])
P['fka-k-30950'] = rec(B % '2000-01', '#12a070', 'polo', W, [mk('@maker', .05, .505, -.1), crest(RB, .064, .505), sp('winbank', .235, .375)], edge=[W, NV], front=[['h', NV, .455, .014], ['v', W, 0, .0], ['shoulder', W, .007, .007]], back=[['shoulder', W, .007, .007]])
cof = lambda y: f'public/club-kits/panathinaikos/cof/gre_panathinaikos_1_{y}.png'
OTE = sp(MK + 'ote-oval.svg', .17, .385); COS = sp(MK + 'cosmote-home.svg', .235, .385); SH3 = ['shoulder', W, .007, .007]
adi = mk('@maker', .046, .505, -.1)
BL = '#1d4fa3'
P['cof-k-01'] = rec(cof('0102'), '#2f9a72', 'polo', W, [adi, crest(RG, .06, .505), OTE], front=[['h', BL, .462, .013], ['polys', BL, [.004, .74, .008, .74, .008, .46, .004, .46]], SH3], back=[SH3])
P['cof-k-03'] = rec(cof('0203'), '#0b7c49', 'polo', W, [mk('@maker', .042, .505, -.085), crest(RG, .056, .505, .085), OTE], front=[['polys', W, [.09, .74, .3, .74, .3, -.03, .2, -.03, .155, .2, .142, .42]], SH3], back=[SH3])
P['cof-k-06'] = rec(cof('0304'), '#1f7a50', 'polo', W, [adi, crest(RG, .06, .505), OTE], front=[['polys', W, [.13, .7, .19, .64, .3, .53, .3, .6, .23, .67]], ['polys', W, [.27, .3, .235, .16, .3, .16]], SH3], back=[SH3])
P['cof-k-08'] = rec(cof('0405'), '#1f7a50', 'vee', W, [adi, crest(RG, .06, .505), OTE], front=[['polys', W, [.15, .625, .3, .66, .3, .52, .215, .54]], SH3], back=[SH3])
P['cof-k-10'] = rec(cof('0506'), '#1f7547', 'polo', '#1f7547', [adi, crest(RG, .06, .505), COS], front=[['polys', W, [.11, .74, .16, .72, .3, .6, .3, .45, .2, .5, .17, .6]], curve(W, [(.19, .3), (.14, .12), (.165, -.02)], .004), SH3], back=[SH3], arms=[['poly', W, [-.25, .07, -.08, .16, -.08, .25, -.25, .25]], ['poly', W, [.25, .07, .08, .16, .08, .25, .25, .25]]])
P['cof-k-12'] = rec(cof('0607'), '#1c6b45', 'polo', W, [m('maker', '@maker', 0, .525, .046), crest(RG, .06, .505), COS], front=[curve(W, [(.215, .4), (.15, .25), (.215, .02)], .003, .014), curve(W, [(.1, .66), (.19, .62), (.21, .46)], .004), SH3], back=[SH3])
P['cof-k-14'] = rec(cof('0708'), '#1a6a42', 'polo', W, [adi, crest(RG, .06, .505), COS], sleeve=W, front=[['polys', W, [.21, .74, .3, .74, .3, .43, .2, .47]], ['shoulder', '#1a6a42', .007, .007]], back=[], cuff=[['#1a6a42', .012]])
P['cof-k-16'] = rec(cof('0809'), '#227a4d', 'polo', '#227a4d', [adi, leaf(.1, .505, .052), COS], front=[SH3])
P['cof-k-18'] = rec(cof('0910'), '#0a9a63', 'crew', W, [m('maker', '@maker', 0, .525, .046), leaf(.1, .505, .056), COS], front=[SH3])
P['cof-k-20'] = rec(cof('1011'), '#0a9468', 'polo', '#0a9468', [adi, leaf(.1, .505, .052), COS], front=[SH3])
P['fka-k-40946'] = rec(B % '2010-11', '#12743f', 'polo', '#12743f', [adi, leaf(.1, .515, .06), sp(MK + 'cosmote-home.svg', .2, .42)], front=[SH3])
P['fka-k-22937'] = rec(B % '2011-12', '#2b6b41', 'vee', W, [mk('@maker', .046, .505, -.095), leaf(.095, .515, .075), sp('opap-2011', .13, .37)], front=[curve(W, [(.17, .42), (.19, .28), (.165, .16)], .003), SH3], back=[SH3])
P['cof-k-22'] = rec(cof('1213'), '#12664f', 'polo', '#12664f', [adi, leaf(.1, .515, .056), sp('opap-2011', .12, .38)], front=[SH3], cuff=[[W, .016]])
P['fka-k-22943'] = rec(B % '2013-14', '#0c7a45', 'vee', W, [mk('@maker', .052, .52, -.1, '#0c7a45'), leaf(.1, .52, .065, '#0c6a3c'), sp('opap-2011', .125, .386)], front=[['h', W, y, .075] for y in (.525, .375, .225, .07)] + [SH3], back=[['h', W, y, .075] for y in (.525, .375, .225, .07)] + [SH3], cuff=[[W, .018]])
GL = '#cdbfa0'
PAME = MK + 'pame-stoixima.svg'
P['cof-k-25'] = rec(cof('1415'), '#0f7660', 'vee', '#efe3d0', [mk('@maker', .046, .52, -.1, GL), leaf(.1, .52, .056, GL), '@sponsor'], front=[['h', '#efe3d0', .462, .007], ['h', '#efe3d0', .448, .003], ['shoulder', '#efe3d0', .006, .006]], back=[['shoulder', '#efe3d0', .006, .006]], cuff=[[W, .012]])
P['cof-k-28'] = rec(cof('1516'), '#1f8248', 'vee', '#1f8248', [mk('@maker', .06, .515, -.1), leaf(.1, .52, .056)], front=[['h', '#155f35', y, .01] for y in (.02, .12, .22, .32, .43, .54)] + [['shoulder', W, .05, 0, 1]], back=[['shoulder', W, .05, 0, 1]], arms=[['v', W, 0, .1]])
P['cof-k-31'] = rec(cof('1617'), '#0d7d48', 'polo', '#0d7d48', [mk('@maker', .06, .52, -.1, '#0d7d48'), leaf(.1, .52, .056, '#0d7d48'), '@sponsor'], front=[['h', W, y, .058] for y in (.52, .285, .165, .03)] + [['shoulder', W, .05, 0, 1]], back=[['h', W, y, .058] for y in (.52, .285, .165, .03)], arms=[['v', W, 0, .1]])
P['cof-k-34'] = rec(cof('1718'), '#0f8a56', 'crew', W, [mk(SW, .055, .515, -.1), leaf(.1, .515, .056), '@sponsor'], sleeve='#6fb390', front=[['polys', '#6fb390', [.1, .74, .3, .74, .3, .44, .205, .47]]])
P['cof-k-37'] = rec('public/kits/panathinaikos/fka-2018-19-home.webp', '#0f7a40', 'crew', '#0f7a40', [mk(SW, .06, .51, -.1), leaf(.1, .515, .06), sp(PAME, .2, .4)], edge=['#0b5c30', W], front=[['armhole', '#0b5c30', .004]])
P['cof-k-40'] = rec(cof('1920'), '#148c52', 'vee', '#148c52', [mk('@maker', .05, .515, -.1), leaf(.1, .515, .056), sp(PAME, .2, .41)], front=chevs('#1a7a48', .02, .66, .022, .003), back=[], cuff=[[W, .024]])
P['cof-k-41-v2'] = rec(cof('1920') + ' (the second home shirt)', '#148c52', 'vee', '#148c52', [mk('@maker', .045, .52, -.093, K), crest(RG, .055, .52, .093), sp(PAME, .2, .41)], front=[['v', W, -.1, .1], ['v', W, .1, .1]], cuff=[[W, .024]])
P['cof-k-44'] = rec(cof('2021'), '#238048', 'crew', W, [mk('@maker', .05, .515, -.1), leaf(.1, .52, .056), sp(PAME, .2, .41)], front=[['bars', '#1c6a3b', .062, .062, 0], ['bars', '#a7cdb5', .0022, .06, .031]], cuff=[[W, .04]])
P['cof-k-47'] = rec(cof('2122'), '#1f7444', 'polo', W, [mk('@maker', .045, .52, -.088, K), leaf(.088, .52, .054, '#0c6a3c'), sp(PAME, .2, .4)], sleeve=W, front=[['bars', W, .058, .058, 0]], arms=[['v', '#1f7444', 0, .05]], cuff=[[K, .008]])
P['cof-k-50'] = rec(cof('2223'), '#1f7046', 'crew', W, [mk('@maker', .045, .52, -.085, '#1f7046'), leaf(.085, .52, .054, '#1f7046'), sp('/kits/marks/sponsor-stoiximan.webp', .22, .42, W)], front=[['v', W, -.085, .085], ['v', W, .085, .085], ['h', '#1f7046', .42, .07], ['h', W, .012, .024]], cuff=[[W, .024]])
P['cof-k-53'] = rec(cof('2324'), '#164f38', 'crew', '#12382c', [mk('@maker', .05, .515, -.1), leaf(.1, .515, .056), sp('/kits/marks/sponsor-stoiximan.webp', .22, .41, W)], sleeve='#12382c', edge=[W], front=[['weave', 'diamond', .045, -.12], ['polys', W, [.23, -.03, .3, -.03, .3, .3, .25, .3]], ['h', W, .006, .012], SH3], back=[SH3])
P['cof-k-56'] = rec(cof('2425'), '#0c4f45', 'crew', W, [mk('@maker', .05, .515, -.052, K), leaf(.085, .52, .056, '#1f8a4c'), sp(CK + 'panathinaikos/marks/stoiximan-2024.svg', .235, .41)], front=[['v', W, 0, .2], SH3], back=[SH3])
P['cof-k-59'] = rec(cof('2526'), '#0b5a6c', 'crew', '#0b5a6c', [mk('@maker', .05, .515, -.1), leaf(.1, .52, .056), '@sponsor'], sleeve=W, edge=[W], front=[['polys', W, [.12, .74, .3, .74, .3, .44, .205, .47]], ['shoulder', '#0b5a6c', .006, .006], curve(W, [(.225, .3), (.2, .12), (.235, -.02)], .003)], back=[])
P['fka-k-495731'] = rec(B % '2026-27', '#0b4f3c', 'crew', W, [mk('@maker', .055, .51, -.1), leaf(.1, .51, .058), sp(MK + 'superbet.svg', .225, .41)], edge=[W, '#0b4f3c', W], front=[['weave', 'bars', .012, -.09], SH3], back=[['weave', 'bars', .012, -.09], SH3], cuff=[['#0b4f3c', .008], ['#9fb8ae', .012]])

NOTE = 'Shirts read by eye off the owner\'s own drawings, a photograph or the archive\'s catalogue drawing (`ref`); they win over the converted drawing. `part`: only the printed marks are sourced, the cut is the archive\'s. Metres on a grown man\'s shirt. Written by scripts/kits/worn/catalogue.py.'
def write(club, book, part={}):
    f = R + f'content/manual/kits-worn/{club}.json'; keep = json.load(open(f))['kits'] if os.path.exists(f) else {}
    kits = {**{k: v for k, v in keep.items() if k in ('hta-fka-24619', 'fka-k-348537')}, **book, **{i: {'part': True, 'marks': mm} for i, mm in part.items() if i not in book}}
    json.dump({'_note': NOTE, 'kits': kits}, open(f, 'w'), ensure_ascii=False, separators=(',', ':')); print(club, len(kits))
